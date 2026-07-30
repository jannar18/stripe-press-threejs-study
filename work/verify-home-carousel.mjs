import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
const page = await browser.newPage({ viewport: { width: 1971, height: 1076 }, deviceScaleFactor: 1 });
const errors = [];
const failedRequests = [];
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', (error) => errors.push(error.message));
page.on('requestfailed', (request) => failedRequests.push(`${request.failure()?.errorText}: ${request.url()}`));

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
await page.waitForFunction(() => document.querySelector('.site-shell')?.dataset.shelfReady === 'true');
await page.waitForTimeout(900);
await page.screenshot({ path: 'work/home-carousel-start.png', fullPage: true });

const canvas = page.locator('.webgl-mount canvas');
await canvas.hover({ position: { x: 980, y: 560 } });
await page.mouse.wheel(0, 1180);
await page.waitForTimeout(1000);
await page.screenshot({ path: 'work/home-carousel-scrolled.png', fullPage: true });

const afterWheel = await page.evaluate(() => ({
  view: document.querySelector('.site-shell')?.dataset.view,
  index: document.querySelector('.site-shell')?.dataset.shelfIndex,
  selected: document.querySelector('.rail-mark.is-current')?.getAttribute('aria-label'),
}));

await canvas.focus();
await page.keyboard.press('ArrowDown');
await page.waitForTimeout(650);
const afterKeyboard = await page.evaluate(() => ({
  index: document.querySelector('.site-shell')?.dataset.shelfIndex,
  selected: document.querySelector('.rail-mark.is-current')?.getAttribute('aria-label'),
}));
await page.keyboard.press('Enter');
await page.waitForTimeout(900);
const detail = await page.evaluate(() => ({
  view: document.querySelector('.site-shell')?.dataset.view,
  hash: location.hash,
  title: document.querySelector('#book-title')?.textContent,
}));
await page.screenshot({ path: 'work/home-carousel-detail.png', fullPage: true });

await page.locator('.rail-back').click();
await page.waitForTimeout(800);
const bounds = await canvas.boundingBox();
if (bounds) {
  await page.mouse.click(bounds.x + bounds.width * 0.54, bounds.y + bounds.height * 0.53);
  await page.waitForTimeout(850);
}
const pointerDetail = await page.evaluate(() => ({
  view: document.querySelector('.site-shell')?.dataset.view,
  hash: location.hash,
}));

console.log(JSON.stringify({ afterWheel, afterKeyboard, detail, pointerDetail, errors, failedRequests }, null, 2));
await browser.close();
