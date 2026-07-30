import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const samples = [
  'poor-charlies-almanack',
  'maintenance-part-one',
  'origins-of-efficiency',
  'boom',
  'scaling-people',
  'scientific-freedom',
];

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

for (const id of samples) {
  await page.goto(`http://127.0.0.1:5173/#${id}`, { waitUntil: 'networkidle' });
  await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.site-shell')?.hasAttribute('data-loading-book'));
  await page.waitForTimeout(450);

  const target = page.locator('.book-hit-target');
  await target.focus();
  await target.press('r');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `work/exposure-${id}-front.png`, fullPage: true });

  for (let index = 0; index < 2; index += 1) await target.press('ArrowUp');
  for (let index = 0; index < 2; index += 1) await target.press('ArrowRight');
  await page.waitForTimeout(650);
  await page.screenshot({ path: `work/exposure-${id}-oblique.png`, fullPage: true });
}

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => document.querySelector('.site-shell')?.dataset.shelfReady === 'true');
await page.waitForTimeout(750);
await page.screenshot({ path: 'work/exposure-shelf.png', fullPage: true });

console.log(JSON.stringify({ samples, errors, failedRequests }, null, 2));
await browser.close();
