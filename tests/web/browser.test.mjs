import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import visualFixtures from '../../packages/visual-fixtures/fixtures.json' with { type: 'json' };

const viteUrl = 'http://127.0.0.1:4510/';
const nextUrl = 'http://127.0.0.1:4511/';
const servers = [];
let browser;

async function start(project, server, url) {
  const { port } = new URL(url);
  const child = spawn('pnpm', ['--filter', project, 'exec', ...server, '--port', port], {
    detached: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  servers.push(child);
  let log = '';
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => { log = (log + chunk).slice(-4096); });
  }
  for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(1000) })).ok) return;
    } catch {
      // The listener may still be starting.
    }
    await delay(150);
  }
  assert.fail(`${project} did not start.\n${log}`);
}

before(async () => {
  await Promise.all([
    start('playground-web', ['vite', 'preview', '--host', '127.0.0.1', '--strictPort'], viteUrl),
    start('playground-next', ['next', 'start', '--hostname', '127.0.0.1'], nextUrl),
  ]);
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  await Promise.all(servers.filter((child) => child.exitCode === null).map(async (child) => {
    const finished = once(child, 'exit');
    process.kill(-child.pid, 'SIGTERM');
    await finished;
  }));
});

async function css(page, selector, property, value) {
  await page.waitForFunction(({ selector, property, value }) => {
    const element = document.querySelector(selector);
    return element && getComputedStyle(element).getPropertyValue(property) === value;
  }, { selector, property, value }, { timeout: 3000 });
}

test('direct MUI components use generated recipes, tokens, states and consumer overrides', async () => {
  const page = await browser.newPage({ colorScheme: 'light', viewport: { width: 900, height: 800 } });
  try {
    await page.goto(viteUrl);
    await page.getByRole('heading', { name: 'Design system Web playground' }).waitFor();
    const save = page.getByRole('button', { name: 'Save', exact: true });
    const selector = 'button.MuiButton-contained.MuiButton-colorPrimary';
    await css(page, selector, 'background-color', 'rgb(27, 66, 166)');
    await css(page, selector, 'min-height', '44px');
    await css(page, selector, 'padding-inline-start', '24px');
    const atNarrow = { width: 450, height: 800 };
    await page.setViewportSize(atNarrow);
    await css(page, selector, 'padding-inline-start', '16px');
    const target = await save.boundingBox();
    assert.ok(target);
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
    await page.mouse.down();
    await css(page, selector, 'background-color', 'rgb(20, 48, 128)');
    await page.mouse.up();
    assert.equal(await page.getByLabel('Save count').textContent(), '1');

    const field = page.getByRole('textbox', { name: 'Email', exact: true });
    assert.equal(await field.getAttribute('type'), 'email');
    await field.focus();
    await css(page, '.MuiOutlinedInput-notchedOutline', 'border-top-color', 'rgb(166, 20, 41)');
    await css(page, '.MuiOutlinedInput-notchedOutline', 'border-top-width', '2px');
    await page.keyboard.press('Tab');
    assert.ok(await save.evaluate((button) => button === document.activeElement));
    await css(page, selector, 'outline-width', '2px');
    await css(page, selector, 'outline-style', 'solid');
    await css(page, 'button.MuiButton-outlined', 'border-top-left-radius', '20px');
    assert.ok(await page.getByRole('button', { name: 'Saving' }).isDisabled());
    assert.notEqual(await page.getByRole('button', { name: 'Secondary' }).evaluate((button) =>
      getComputedStyle(button).backgroundColor), 'rgb(27, 66, 166)');
    assert.match(await page.getByLabel('Theme token access').textContent(), /16px.*tokens available/);
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('studioLight');
    await css(page, selector, 'background-color', 'rgb(84, 46, 163)');
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('dark');
    await css(page, 'body', 'background-color', 'rgb(18, 23, 41)');
  } finally {
    await page.close();
  }
});

test('Next.js emits dark first paint, hydrates without mismatch and responds to mode changes', async () => {
  const server = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
  try {
    const initial = await server.newPage();
    await initial.goto(nextUrl);
    await initial.getByRole('heading', { name: 'Design system Next.js playground' }).waitFor();
    assert.ok(await initial.locator('head style[data-emotion]').count());
    await css(initial, 'body', 'background-color', 'rgb(18, 23, 41)');
    await css(initial, '.MuiOutlinedInput-notchedOutline', 'border-top-color', 'rgb(255, 143, 156)');
  } finally {
    await server.close();
  }
  const page = await browser.newPage({ colorScheme: 'dark' });
  try {
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (event) => {
      if (event.type() === 'error' && /hydration|server rendered/i.test(event.text())) errors.push(event.text());
    });
    await page.goto(nextUrl);
    await page.waitForFunction(() => document.querySelector('[aria-label="Active theme"]')?.textContent === 'dark');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    assert.equal(await page.getByLabel('Save count').textContent(), '1');
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('light');
    await css(page, 'body', 'background-color', 'rgb(255, 255, 255)');
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('system');
    await page.emulateMedia({ colorScheme: 'light' });
    await page.waitForFunction(() => document.querySelector('[aria-label="Active theme"]')?.textContent === 'light');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

const rgb = (channels) => `rgb(${channels.join(', ')})`;
const screenshotDirectory = process.env.DESIGN_SYSTEM_SCREENSHOTS;

async function capture(page, name, samples) {
  if (screenshotDirectory) await mkdir(screenshotDirectory, { recursive: true });
  const screenshot = await page.screenshot({
    path: screenshotDirectory ? join(screenshotDirectory, `${name}.png`) : undefined,
    scale: 'css',
    animations: 'disabled',
    style: '.MuiTouchRipple-root { visibility: hidden; }',
  });
  const actual = await page.evaluate(async ({ encoded, positions }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${encoded}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0);
    return positions.map(({ x, y }) => Array.from(context.getImageData(x, y, 1, 1).data));
  }, { encoded: screenshot.toString('base64'), positions: samples });
  for (const [index, { expected }] of samples.entries()) {
    const pixel = actual[index];
    assert.ok(expected.every((channel, component) => Math.abs(pixel[component] - channel) <= 2) && pixel[3] === 255,
      `${name} sample ${index + 1} had color ${pixel}; expected opaque ${expected} ±2 per channel`);
  }
}

async function leftBorder(page, selector, expected) {
  const box = await page.locator(selector).boundingBox();
  assert.ok(box);
  return { x: Math.ceil(box.x), y: Math.floor(box.y + box.height / 2), expected };
}

for (const [app, url] of [['vite', viteUrl], ['next', nextUrl]]) {
  for (const mode of ['light', 'dark']) {
    for (const [size, width] of [['compact', 390], ['wide', 1024]]) {
      test(`${app} visual fixtures in ${mode} at ${size} width`, async () => {
        const { ids, expected } = visualFixtures;
        const page = await browser.newPage({
          colorScheme: mode, viewport: { width, height: 800 }, deviceScaleFactor: 1, reducedMotion: 'reduce',
        });
        const screenshotName = `${app}-${mode}-${size}`;
        try {
          await page.goto(url);
          const primary = page.getByTestId(ids.primaryButton);
          const box = await primary.boundingBox();
          assert.ok(box);
          const buttonSample = { x: Math.ceil(box.x + 8), y: Math.floor(box.y + box.height / 2) };
          const surface = { x: 4, y: 4, expected: expected[mode].surface };
          const button = `[data-testid="${ids.primaryButton}"]`;
          const outline = (id) => `[data-testid="${id}"] .MuiOutlinedInput-notchedOutline`;
          await css(page, button, 'background-color', rgb(expected.button.action));
          await css(page, button, 'min-height', `${expected.button.minHeight}px`);
          await css(page, button, 'border-top-left-radius', `${expected.button.borderRadius}px`);
          await css(page, button, 'font-size', `${expected.button.fontSize}px`);
          await css(page, button, 'padding-inline-start', `${expected.button.inlinePadding[size]}px`);
          await css(page, `[data-testid="${ids.focusInput}"] .MuiOutlinedInput-root`, 'min-height', `${expected.input.webHeight}px`);
          const outlined = `[data-testid="${ids.outlinedButton}"]`;
          await css(page, outlined, 'border-top-style', 'solid');
          await css(page, outlined, 'border-top-color', rgb(expected[mode].border));
          await css(page, outlined, 'background-color', 'rgba(0, 0, 0, 0)');
          const disabled = page.getByTestId(ids.disabledButton);
          assert.ok(await disabled.isDisabled());
          await css(page, `[data-testid="${ids.disabledButton}"]`, 'opacity', String(expected.button.disabledOpacity));
          await capture(page, `${screenshotName}-default`, [surface, { ...buttonSample, expected: expected.button.action }]);

          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.mouse.down();
          await css(page, button, 'background-color', rgb(expected.button.pressed));
          await capture(page, `${screenshotName}-pressed`, [surface, { ...buttonSample, expected: expected.button.pressed }]);
          await page.mouse.up();

          await page.getByTestId(ids.focusInput).getByRole('textbox').focus();
          await css(page, outline(ids.focusInput), 'border-top-color', rgb(expected[mode].focus));
          await capture(page, `${screenshotName}-focused`, [surface, await leftBorder(page, outline(ids.focusInput), expected[mode].focus)]);

          await page.getByTestId(ids.invalidInput).getByRole('textbox').focus();
          await css(page, outline(ids.invalidInput), 'border-top-color', rgb(expected[mode].error));
          await css(page, outline(ids.invalidInput), 'border-top-width', `${expected.input.focusedInvalidBorderWidth}px`);
          await capture(page, `${screenshotName}-focused-invalid`, [surface, await leftBorder(page, outline(ids.invalidInput), expected[mode].error)]);
        } finally {
          await page.close();
        }
      });
    }
  }
}
