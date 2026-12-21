import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, readFile, readdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { chromium } from 'playwright';

const run = promisify(execFile);
const forbidden = /\.(png|jpe?g|gif|webp|avif|woff2?|ttf|otf|eot)$/i;
const storybookFont = /\/nunito-sans-[a-z-]+\.woff2$/;
const repository = fileURLToPath(new URL('../..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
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

// Puts Releases on a new GitHub Pages site the way the release workflow does, and checks that site out into site/.
async function publishSite(releases) {
  const origin = join(root, 'origin.git');
  const clone = join(root, 'clone');
  await run('git', ['init', '-q', '--bare', origin]);
  await run('git', ['init', '-q', clone]);
  await run('git', ['remote', 'add', 'origin', origin], { cwd: clone });
  const env = { ...process.env, GIT_AUTHOR_NAME: 'test', GIT_AUTHOR_EMAIL: 'test@example.com', GIT_COMMITTER_NAME: 'test', GIT_COMMITTER_EMAIL: 'test@example.com' };
  for (const [version, folder] of releases) {
    await run(process.execPath, [join(repository, 'scripts/publish-pages.mjs'), 'deploy', `v/${version}`, folder], { cwd: clone, env });
  }
  await run('git', ['clone', '-q', '-b', 'gh-pages', origin, join(root, 'site')]);
}

// A small page in place of a built catalog, for Releases whose contents do not matter to the index.
async function stubRelease(version, designVersion) {
  const folder = join(root, 'stubs', version);
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, 'index.html'), `<!doctype html><title>Stub</title><p>Stub of ${version}</p>`);
  await writeFile(join(folder, 'release.json'), JSON.stringify({ version, designVersion, date: '2026-12-18' }));
  return [version, folder];
}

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
  await build('0.0.1', next, '--previous', previous);
  // A Figma pull request's preview compares with main, as figma-pull.yml builds it.
  await run(process.execPath, ['scripts/build-catalog.ts', '--config', next, '--previous', previous, '--preview', 'pr-7',
    '--design-version', '4', '--out', join(root, 'preview/pr-7')], { cwd: repository });
  // Last, so packages/web/generated keeps the BBL theme.
  await build('0.0.0-test', 'configs/design-system.bbl.json');
  // Not in version order, and the newest Release is a prerelease.
  await publishSite([
    await stubRelease('0.0.0-rc.10', 2),
    ['0.0.1', join(root, 'v/0.0.1')],
    await stubRelease('0.1.0-rc.1', 4),
    await stubRelease('0.0.0-rc.9', 2),
    await stubRelease('0.0.0', 3),
  ]);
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

test('the built catalog contains no Figma image, and no font files besides the interface font of Storybook', async () => {
  const built = await files(join(root, 'v/0.0.0-test'));
  assert.ok(built.some((file) => file.endsWith('index.html')));
  assert.deepEqual(built.filter((file) => forbidden.test(file) && !storybookFont.test(file)), []);
});

test('the catalog opens under a sub-path and shows Tokens, Button states and the notes', async () => {
  const page = await browser.newPage({ colorScheme: 'light' });
  page.setDefaultTimeout(10_000);
  const requests = [];
  const failures = [];
  page.on('request', (request) => requests.push(request));
  page.on('response', (response) => { if (response.status() >= 400) failures.push(response.url()); });
  try {
    await page.goto(url);
    await page.getByText('Release 0.0.0-test · Design Version 3').waitFor();
    const story = page.frameLocator('#storybook-preview-iframe');
    await story.getByRole('heading', { name: 'BBL Design System for Web' }).waitFor();

    await page.getByText('Tokens', { exact: true }).click();
    await story.getByText(/uses a fallback font/).waitFor();
    const row = story.getByRole('row', { name: /^content\.action\.actionPrimary / });
    await row.getByText('rgb(0 100 255)').waitFor();
    await row.getByText('rgb(53 126 248)').waitFor();

    await page.getByText('Figma variants', { exact: true }).click();
    await story.getByText('Where Native differs').waitFor();
    const variant = story.locator('#MainButton tr', { has: page.locator('th', { hasText: /^primary filled md$/ }) });
    const button = variant.getByRole('button', { name: 'Button' });
    assert.equal(await button.count(), 5);
    assert.equal(await button.first().evaluate((element) => getComputedStyle(element).backgroundColor), 'rgb(0, 100, 255)');

    assert.deepEqual(failures, []);
    // The stories draw their icons as inline SVG and Storybook only loads its own files, so anything else is a leak.
    const leaks = requests.map((request) => new URL(request.url())).filter(({ protocol, origin, pathname }) => protocol.startsWith('http')
      && (origin !== new URL(url).origin || (forbidden.test(pathname) && !storybookFont.test(pathname))));
    assert.deepEqual(leaks.map(String), []);
  } finally {
    await page.close();
  }
});

async function changeLines(folder, heading = 'Changes since the previous Release') {
  const page = await browser.newPage();
  page.setDefaultTimeout(10_000);
  try {
    // The link in the Figma pull request and the Release notes.
    await page.goto(new URL(`/${folder}/?path=/story/changes--changes`, url).href);
    const section = page.frameLocator('#storybook-preview-iframe').locator('#storybook-root');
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
  const { text, items, code } = await changeLines('v/0.0.1');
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

test('the index groups the Releases by Design Version, newest first, and labels the prereleases', async () => {
  const page = await browser.newPage();
  try {
    await page.goto(new URL('/site/', url).href);
    const nav = page.getByRole('navigation', { name: 'Releases' });
    assert.deepEqual(await nav.getByRole('heading', { level: 2 }).allInnerTexts(), ['Design Version 4', 'Design Version 3', 'Design Version 2']);
    const group = async (name) => (await nav.getByRole('list', { name }).getByRole('listitem').allInnerTexts()).map((text) => text.replace(/\s+\d{4}-\d{2}-\d{2}$/, ''));
    assert.deepEqual(await group('Design Version 4'), ['0.1.0-rc.1 prerelease']);
    assert.deepEqual(await group('Design Version 3'), ['0.0.1 latest stable', '0.0.0']);
    assert.deepEqual(await group('Design Version 2'), ['0.0.0-rc.10 prerelease', '0.0.0-rc.9 prerelease']);
    assert.deepEqual(await nav.getByRole('link').evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
      ['v/0.1.0-rc.1/', 'v/0.0.1/', 'v/0.0.0/', 'v/0.0.0-rc.10/', 'v/0.0.0-rc.9/']);
  } finally {
    await page.close();
  }
});

test('the index opens on the latest stable Release and each link opens its Release', async () => {
  const page = await browser.newPage();
  const failures = [];
  page.on('response', (response) => { if (response.status() >= 400) failures.push(response.url()); });
  try {
    await page.goto(new URL('/site/', url).href);
    const catalog = page.frameLocator('iframe');
    await catalog.getByText('Release 0.0.1 · Design Version 3').waitFor();
    await catalog.getByText('Changes', { exact: true }).click();
    await catalog.frameLocator('#storybook-preview-iframe').getByRole('heading', { name: 'Changes since the previous Release' }).waitFor();
    for (const version of ['0.1.0-rc.1', '0.0.0-rc.9', '0.0.0']) {
      await page.getByRole('link', { name: version, exact: true }).click();
      await catalog.getByText(`Stub of ${version}`).waitFor();
    }
    assert.deepEqual(failures.filter((failure) => !failure.endsWith('/favicon.ico')), []);
  } finally {
    await page.close();
  }
});
