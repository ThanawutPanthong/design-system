import assert from 'node:assert/strict';
import { join } from 'node:path';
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
  await page.route('http://storybook.test/**', (route) => route.fulfill({ path: join(site, new URL(route.request().url()).pathname) }));
  await page.goto(`http://storybook.test/iframe.html?viewMode=story&id=${id}`);
  return page;
}

const colorOf = (locator) => locator.evaluate((element) => getComputedStyle(element).color);
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

for (const [name, story, spinner] of [
  ['Button', 'button--loading-and-disabled', '.MuiButton-loadingIndicator'],
  ['IconButton', 'iconbutton--loading-and-disabled', '.MuiIconButton-loadingIndicator'],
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
  const page = await openStory('textfield--variants');
  const label = page.locator('#storybook-root label', { hasText: 'Standard' });
  await label.waitFor();
  assert.equal(await label.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return document.elementFromPoint(left + width / 2, top + height / 2) === element;
  }), true);
});
