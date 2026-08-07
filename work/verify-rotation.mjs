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

await page.goto('http://127.0.0.1:5173/#poor-charlies-almanack', { waitUntil: 'networkidle' });
await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
await page.waitForTimeout(1100);
await page.screenshot({ path: 'work/book-front-upgraded.png', fullPage: true });

const railMetrics = await page.locator('.rail-mark').evaluateAll((elements) => {
  const rects = elements.map((element) => element.getBoundingClientRect());
  return {
    heights: rects.map((rect) => rect.height),
    centerDeltas: rects.slice(1).map((rect, index) =>
      Number((rect.top + rect.height / 2 - (rects[index].top + rects[index].height / 2)).toFixed(2)),
    ),
  };
});

const hitBounds = await page.locator('.book-hit-target').boundingBox();
const start = {
  x: hitBounds.x + hitBounds.width * 0.28,
  y: hitBounds.y + hitBounds.height * 0.5,
};
const end = {
  x: start.x + Math.min(300, hitBounds.width * 0.55),
  y: start.y,
};

await page.mouse.move(start.x, start.y);
await page.mouse.down();
await page.mouse.move(end.x, end.y, { steps: 30 });
const grabbingCursor = await page.locator('.book-hit-target').evaluate((element) => getComputedStyle(element).cursor);
await page.waitForTimeout(150);
await page.screenshot({ path: 'work/book-back-upgraded.png', fullPage: true });
await page.mouse.up();

await page.locator('.book-hit-target').dblclick({ position: { x: hitBounds.width * 0.5, y: hitBounds.height * 0.5 } });
await page.waitForTimeout(900);

await page.locator('.book-hit-target').focus();
for (let turn = 0; turn < 6; turn += 1) await page.keyboard.press('ArrowLeft');
await page.waitForTimeout(700);
await page.mouse.click(hitBounds.x + hitBounds.width * 0.5, hitBounds.y + hitBounds.height * 0.5);
await page.screenshot({ path: 'work/book-fore-edge-upgraded.png', fullPage: true });
await page.keyboard.press('r');
await page.waitForTimeout(700);

const verticalStart = {
  x: hitBounds.x + hitBounds.width * 0.5,
  y: hitBounds.y + hitBounds.height * 0.62,
};
await page.mouse.move(verticalStart.x, verticalStart.y);
await page.mouse.down();
await page.mouse.move(verticalStart.x, verticalStart.y - 165, { steps: 24 });
await page.waitForTimeout(120);
await page.screenshot({ path: 'work/book-pages-upgraded.png', fullPage: true });
await page.mouse.up();

await page.locator('.book-hit-target').focus();
await page.keyboard.press('r');
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(300);
const keyboardLabel = await page.locator('.book-hit-target').getAttribute('aria-label');
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

console.log(JSON.stringify({
  railMetrics,
  grabbingCursor,
  keyboardLabel,
  overflow,
  consoleErrors,
}, null, 2));

await browser.close();
