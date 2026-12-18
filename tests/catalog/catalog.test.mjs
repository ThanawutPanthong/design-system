import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile, readdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright';

const run = promisify(execFile);
const forbidden = /\.(png|jpe?g|gif|webp|avif|woff2?|ttf|otf|eot)$/i;
const repository = fileURLToPath(new URL('../..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
let root;
let server;
let browser;
let url;

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
}

// A plain static file server, like GitHub Pages: no rewrites, so a wrong base path shows up as a 404.
function serve(directory) {
  return createServer(async (request, response) => {
    const path = normalize(join(directory, decodeURIComponent(new URL(request.url, 'http://x').pathname)));
    try {
      if (!path.startsWith(directory)) throw new Error('Outside the served folder.');
      const file = (await stat(path)).isDirectory() ? join(path, 'index.html') : path;
      response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
      response.end(await readFile(file));
    } catch {
      response.writeHead(404).end();
    }
  });
}

const build = (release, config, ...options) => run(process.execPath, ['scripts/build-catalog.ts', '--config', config,
  '--release', release, '--design-version', '3', '--out', join(root, 'v', release), ...options], { cwd: repository });

// Two made-up Releases from the BBL configuration with pinned values, so a Figma pull cannot change the expected list:
// the previous one had a darker Dark actionPrimary and less Button padding.
async function changedConfigs() {
  const bbl = await readFile(join(repository, 'configs/design-system.bbl.json'), 'utf8');
  const write = async (name, color, padding) => {
    const config = JSON.parse(bbl);
    config.themes.modes.dark.overrides['semantic.semanticColor.surface.action.actionPrimary'].$value.components = color;
    config.components.button.base.root.paddingInline = padding;
    const file = join(root, `${name}.json`);
    await writeFile(file, JSON.stringify(config));
    return file;
  };
  return {
    previous: await write('previous', [0, 0.3333, 0.8667], '{semantic.spacing.general.space3}'),
    next: await write('next', [0.2078, 0.4941, 0.9725], '{semantic.spacing.general.space4}'),
  };
}

before(async () => {
  root = await mkdtemp(join(tmpdir(), 'catalog-'));
  const { previous, next } = await changedConfigs();
  await build('0.0.1-test', next, '--previous', previous);
  // A Figma pull request's preview compares with main, as figma-pull.yml builds it.
  await run(process.execPath, ['scripts/build-catalog.ts', '--config', next, '--previous', previous, '--preview', 'pr-7',
    '--design-version', '4', '--out', join(root, 'preview/pr-7')], { cwd: repository });
  // Last, so packages/web/generated keeps the BBL theme.
  await build('0.0.0-test', 'configs/design-system.bbl.json');
  server = serve(root).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  url = `http://127.0.0.1:${server.address().port}/v/0.0.0-test/`;
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  server?.close();
  if (root) await rm(root, { recursive: true, force: true });
});

test('the built catalog contains no Figma image or font files', async () => {
  const built = await files(join(root, 'v/0.0.0-test'));
  assert.ok(built.some((file) => file.endsWith('index.html')));
  assert.deepEqual(built.filter((file) => forbidden.test(file)), []);
});

test('the catalog opens under a sub-path and shows Tokens, Button states and the notes', async () => {
  const page = await browser.newPage({ colorScheme: 'light' });
  const requests = [];
  const failures = [];
  page.on('request', (request) => requests.push(request));
  page.on('response', (response) => { if (response.status() >= 400) failures.push(response.url()); });
  try {
    await page.goto(url);
    await page.getByRole('heading', { name: 'BBL Design Catalog' }).waitFor();
    await page.getByText('Release 0.0.0-test · Design Version 3').waitFor();
    await page.getByText(/uses a fallback font/).waitFor();

    await page.getByRole('link', { name: 'Tokens' }).click();
    const row = page.getByRole('row', { name: /^content\.action\.actionPrimary / });
    await row.getByText('rgb(0 100 255)').waitFor();
    await row.getByText('rgb(53 126 248)').waitFor();

    await page.getByRole('link', { name: 'Components' }).click();
    await page.getByText(/Native/).first().waitFor();
    const variant = page.locator('#MainButton tr', { has: page.locator('th', { hasText: /^primary filled md$/ }) });
    const button = variant.getByRole('button', { name: 'Button' });
    assert.equal(await button.count(), 5);
    assert.equal(await button.first().evaluate((element) => getComputedStyle(element).backgroundColor), 'rgb(0, 100, 255)');
    assert.ok(await button.last().isDisabled());
    assert.equal(await page.locator('#MainButton th', { hasText: /^Figma$/ }).count(), 0);

    assert.deepEqual(failures, []);
    // The catalog draws its icons as inline SVG, so any image or font request is a leak.
    const leaks = requests.filter((request) => ['image', 'font'].includes(request.resourceType())
      || forbidden.test(new URL(request.url()).pathname) || new URL(request.url()).hostname.endsWith('figma.com'));
    assert.deepEqual(leaks.map((request) => request.url()), []);
  } finally {
    await page.close();
  }
});

async function changeLines(folder, heading = 'Changes since the previous Release') {
  const page = await browser.newPage();
  try {
    await page.goto(new URL(`/${folder}/#changes`, url).href);
    const section = page.locator('#changes');
    await section.getByRole('heading', { name: heading }).waitFor();
    return { text: await section.innerText(), items: await section.getByRole('listitem').allInnerTexts(), code: await section.locator('li code').allInnerTexts() };
  } finally {
    await page.close();
  }
}

test('without a previous configuration the change page says it is the first Release', async () => {
  const { text, items } = await changeLines('v/0.0.0-test');
  assert.match(text, /First Release: there is no earlier configuration to compare\./);
  assert.deepEqual(items, []);
});

test('with a previous configuration the change page lists the Token and recipe changes', async () => {
  const { text, items, code } = await changeLines('v/0.0.1-test');
  assert.match(text, /Tokens[\s\S]*Component recipes/);
  assert.deepEqual(items, [
    'semantic.semanticColor.surface.action.actionPrimary (dark): #0055dd → #357ef8',
    'button root · paddingInline: {semantic.spacing.general.space3} → {semantic.spacing.general.space4}',
  ]);
  // Names and values from Figma show as code, as in the Figma pull request body.
  assert.deepEqual(code, [
    'semantic.semanticColor.surface.action.actionPrimary', '#0055dd', '#357ef8',
    'button', '{semantic.spacing.general.space3}', '{semantic.spacing.general.space4}',
  ]);
});

test('a preview says its changes are from main', async () => {
  const { items } = await changeLines('preview/pr-7', 'Changes from main');
  assert.equal(items.length, 2);
  const page = await browser.newPage();
  try {
    await page.goto(new URL('/preview/pr-7/', url).href);
    await page.getByText('Preview pr-7 · Design Version 4').waitFor();
  } finally {
    await page.close();
  }
});
