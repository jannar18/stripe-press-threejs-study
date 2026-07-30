import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
const consoleErrors = [];

page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => consoleErrors.push(error.message));

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
await page.waitForTimeout(900);

const shelfState = await page.locator('.site-shell').getAttribute('data-view');
const shelfOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
await page.screenshot({ path: 'work/shelf-desktop.png', fullPage: true });

await page.locator('.book-hit-target').hover({ position: { x: 420, y: 300 } });
await page.waitForTimeout(350);
await page.locator('.book-hit-target').click();
await page.waitForTimeout(1200);

const detailState = await page.locator('.site-shell').getAttribute('data-view');
const detailTitle = await page.locator('#book-title').innerText();
const detailVisible = await page.locator('.book-details').isVisible();
await page.screenshot({ path: 'work/detail-desktop.png', fullPage: true });

await page.locator('.book-rail').hover();
await page.waitForTimeout(300);
const railLabelOpacity = await page.locator('.rail-label').evaluate((element) => getComputedStyle(element).opacity);
await page.locator('.rail-back').click();
await page.waitForTimeout(900);
const returnedState = await page.locator('.site-shell').getAttribute('data-view');

await page.mouse.move(1200, 80);
await page.locator('.book-hit-target').focus();
await page.keyboard.press('Enter');
await page.waitForTimeout(700);
const keyboardOpenState = await page.locator('.site-shell').getAttribute('data-view');
await page.locator('.rail-back').click();
await page.locator('.help-button').click();
const helpOpened = await page.locator('.about-card').getAttribute('aria-hidden');
await page.keyboard.press('Escape');
const helpClosed = await page.locator('.about-card').getAttribute('aria-hidden');

await page.setViewportSize({ width: 884, height: 900 });
await page.goto('http://127.0.0.1:5173/#systems-of-wonder', { waitUntil: 'networkidle' });
await page.waitForTimeout(700);
const belowBreakpointOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const belowBreakpointColumns = await page.locator('.book-layout').evaluate((element) => getComputedStyle(element).gridTemplateColumns);

await page.setViewportSize({ width: 900, height: 900 });
await page.waitForTimeout(300);
const aboveBreakpointOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const aboveBreakpointColumns = await page.locator('.book-layout').evaluate((element) => getComputedStyle(element).gridTemplateColumns);

await page.setViewportSize({ width: 390, height: 844 });
await page.goto('http://127.0.0.1:5173/#systems-of-wonder', { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const mobileTitleVisible = await page.locator('#book-title').isVisible();
await page.screenshot({ path: 'work/detail-mobile.png', fullPage: true });

console.log(JSON.stringify({
  shelfState,
  shelfOverflow,
  detailState,
  detailTitle,
  detailVisible,
  railLabelOpacity,
  returnedState,
  keyboardOpenState,
  helpOpened,
  helpClosed,
  belowBreakpointOverflow,
  belowBreakpointColumns,
  aboveBreakpointOverflow,
  aboveBreakpointColumns,
  mobileOverflow,
  mobileTitleVisible,
  consoleErrors,
}, null, 2));

await browser.close();
