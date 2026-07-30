import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const errors = [];
const failedRequests = [];
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', (error) => errors.push(error.message));
page.on('requestfailed', (request) => failedRequests.push(`${request.failure()?.errorText}: ${request.url()}`));

async function waitForBook() {
  await page.waitForFunction(() => !document.querySelector('.site-shell')?.hasAttribute('data-loading-book'));
  await page.waitForTimeout(350);
}

await page.goto('http://127.0.0.1:5173/#poor-charlies-almanack', { waitUntil: 'networkidle' });
await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
await waitForBook();
await page.screenshot({ path: 'work/catalog-poor-charlie.png', fullPage: true });

await page.locator('.rail-mark').nth(1).evaluate((element) => element.click());
await waitForBook();
await page.screenshot({ path: 'work/catalog-maintenance.png', fullPage: true });

const target = page.locator('.book-hit-target');
const bounds = await target.boundingBox();
if (bounds) {
  const x = bounds.x + bounds.width * 0.48;
  const y = bounds.y + bounds.height * 0.5;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 250, y - 70, { steps: 18 });
  await page.mouse.up();
  await page.waitForTimeout(500);
}
await page.screenshot({ path: 'work/catalog-maintenance-rotated.png', fullPage: true });

await page.locator('.rail-mark').nth(10).evaluate((element) => element.click());
await waitForBook();
await page.screenshot({ path: 'work/catalog-working-in-public.png', fullPage: true });

const mismatches = [];
for (let index = 0; index < 19; index += 1) {
  const expected = await page.locator('.rail-mark').nth(index).getAttribute('aria-label');
  await page.locator('.rail-mark').nth(index).evaluate((element) => element.click());
  await waitForBook();
  const selected = await page.locator('.rail-mark.is-current').getAttribute('aria-label');
  if (selected !== expected) mismatches.push({ index, expected, selected });
}

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await waitForBook();
await page.screenshot({ path: 'work/catalog-shelf.png', fullPage: true });

const browserState = await page.evaluate(() => ({
  markCount: document.querySelectorAll('.rail-mark').length,
  selected: document.querySelector('.rail-mark.is-current')?.getAttribute('aria-label'),
  title: document.querySelector('#book-title')?.textContent,
  hash: location.hash,
  view: document.querySelector('.site-shell')?.dataset.view,
  loading: document.querySelector('.site-shell')?.hasAttribute('data-loading-book'),
  canvas: {
    width: document.querySelector('canvas')?.width,
    height: document.querySelector('canvas')?.height,
  },
}));
const result = { ...browserState, errors, failedRequests, mismatches };

console.log(JSON.stringify(result, null, 2));
await browser.close();
