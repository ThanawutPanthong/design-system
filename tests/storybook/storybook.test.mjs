import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const site = fileURLToPath(new URL('../../apps/storybook/dist', import.meta.url));
let browser;

before(async () => { browser = await chromium.launch(); });
after(() => browser?.close());

// Opens a story of the static build with the BBL theme.
async function openStory(id) {
  const page = await browser.newPage();
  page.setDefaultTimeout(10_000);
  await page.route('http://storybook.test/**', (route) => route.fulfill({ path: join(site, new URL(route.request().url()).pathname) }));
  await page.goto(`http://storybook.test/iframe.html?viewMode=story&id=${id}`);
  return page;
}

const colorOf = (locator) => locator.evaluate((element) => getComputedStyle(element).color);
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

for (const [name, story, spinner] of [
  ['Button', 'components-button--loading-and-disabled', '.MuiButton-loadingIndicator'],
  ['IconButton', 'components-iconbutton--loading-and-disabled', '.MuiIconButton-loadingIndicator'],
]) {
  test(`a loading ${name} hides its content and shows only the spinner`, async () => {
    const page = await openStory(story);
    const buttons = page.locator('#storybook-root button');
    await buttons.first().waitFor();
    assert.equal(await colorOf(buttons.first()), TRANSPARENT);
    // The next button is disabled, so it shows its content in the color the spinner should have.
    const contentColor = await colorOf(buttons.nth(1));
    assert.notEqual(contentColor, TRANSPARENT);
    assert.equal(await colorOf(page.locator(spinner)), contentColor);
  });
}

test('an empty standard TextField shows its label above the container background', async () => {
  const page = await openStory('components-textfield--variants');
  const label = page.locator('#storybook-root label', { hasText: 'Standard' });
  await label.waitFor();
  assert.equal(await label.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2) === element;
  }), true);
});

test('the sidebar starts with the guide and keeps the pages in order', async () => {
  const { entries } = JSON.parse(await readFile(join(site, 'index.json'), 'utf8'));
  const groups = new Set(Object.values(entries).map(({ title }) => title.split('/')[0]));
  assert.deepEqual([...groups], ['Getting started', 'Tokens', 'Components', 'Figma variants', 'Changes']);
});

test('the Tokens page shows each Token in Light and Dark', async () => {
  const page = await openStory('tokens--tokens');
  const row = page.getByRole('row', { name: /^content\.action\.actionPrimary / });
  await row.waitFor();
  assert.equal(await row.getByText(/^rgb\(/).count(), 2);
  // A plain table header takes its font from the page, which has the theme's font only with CssBaseline.
  assert.match(await page.getByRole('columnheader', { name: 'Token' }).first().evaluate((element) => getComputedStyle(element).fontFamily), /BBL Sans/);
});

test('the Figma variants page renders each state with the SDK and no Figma image', async () => {
  const page = await openStory('figma-variants--figma-variants');
  const row = page.locator('#MainButton tr', { has: page.locator('th', { hasText: /^primary filled md$/ }) });
  const buttons = row.getByRole('button', { name: 'Button' });
  await buttons.first().waitFor();
  assert.equal(await buttons.count(), 5);
  assert.ok(await buttons.last().isDisabled());
  assert.equal(await page.locator('#MainButton th', { hasText: /^Figma$/ }).count(), 0);
});

test('a link to a Figma component scrolls to it and stays in Storybook', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(10_000);
  await page.route('http://storybook.test/**', (route) => route.fulfill({ path: join(site, new URL(route.request().url()).pathname) }));
  await page.goto('http://storybook.test/index.html?path=/story/figma-variants--figma-variants');
  const story = page.frameLocator('#storybook-preview-iframe');
  await story.getByRole('link', { name: 'StatusBadge', exact: true }).click();
  await page.waitForFunction(() => {
    const section = document.querySelector('#storybook-preview-iframe')?.contentDocument?.getElementById('StatusBadge');
    return section && section.getBoundingClientRect().top < window.innerHeight;
  });
});

test('sx overrides the theme, as in an app set up like the guide', async () => {
  const page = await openStory('figma-variants--figma-variants');
  assert.equal(await page.getByText(/^Each row is a Figma variant/).evaluate((element) => getComputedStyle(element).marginBottom), '16px');
});

test('the Changes page of a build without a change list says where to find one', async () => {
  const page = await openStory('changes--changes');
  await page.getByRole('heading', { name: 'Changes' }).waitFor();
  await page.getByText('This build has no change list.').waitFor();
});

test('the site has no Figma image or font files besides the fonts of Storybook itself', async () => {
  const files = await readdir(site, { recursive: true });
  const found = files.filter((file) => /\.(png|jpe?g|gif|webp|avif|woff2?|ttf|otf|eot)$/i.test(file));
  assert.deepEqual(found.filter((file) => !/^nunito-sans-[a-z-]+\.woff2$/.test(basename(file))), []);
});
