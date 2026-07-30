import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
const page = await browser.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 4 });
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(error.message));

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.locator('.brand-mark').waitFor({ state: 'visible' });
await page.screenshot({ path: 'work/brand-page.png' });
await page.locator('.brand-mark').screenshot({ path: 'work/brand-mark.png', scale: 'device' });
console.log(JSON.stringify({ errors }, null, 2));
await browser.close();
