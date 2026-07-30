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

await page.goto('http://127.0.0.1:5173/#boom', { waitUntil: 'networkidle' });
await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
await page.waitForFunction(() => !document.querySelector('.site-shell')?.hasAttribute('data-loading-book'));
await page.waitForTimeout(500);

const target = page.locator('.book-hit-target');
await target.focus();

async function reset() {
  await target.press('r');
  await page.waitForTimeout(700);
}

async function rotate(keys) {
  for (const [key, count] of keys) {
    for (let index = 0; index < count; index += 1) await target.press(key);
  }
  await page.waitForTimeout(900);
}

await page.screenshot({ path: 'work/mapping-front.png', fullPage: true });

await rotate([['ArrowRight', 6]]);
await page.screenshot({ path: 'work/mapping-side.png', fullPage: true });

await rotate([['ArrowRight', 6]]);
await page.screenshot({ path: 'work/mapping-back.png', fullPage: true });

await reset();
await rotate([['ArrowUp', 3], ['ArrowRight', 2]]);
await page.screenshot({ path: 'work/mapping-top.png', fullPage: true });

await reset();
await rotate([['ArrowRight', 4], ['ArrowDown', 2]]);
await page.screenshot({ path: 'work/mapping-oblique.png', fullPage: true });

console.log(JSON.stringify({ errors, failedRequests }, null, 2));
await browser.close();
