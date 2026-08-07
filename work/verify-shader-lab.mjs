import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(error.message));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await page.goto('http://127.0.0.1:5173/#maintenance-part-one', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__shaderLab?.snapshot().materials.length > 0);

const toggle = page.getByRole('button', { name: 'Material lab', exact: true });
await toggle.click();
const panel = page.getByRole('complementary', { name: 'Book material controls' });
await panel.waitFor({ state: 'visible' });
assert(await toggle.getAttribute('aria-expanded') === 'true', 'Material lab toggle did not open the panel');

await page.locator('[data-lab-setting="ambientStrength"]').fill('1.08');
await page.locator('[data-lab-setting="exposure"]').fill('1.17');
let snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.global.ambientStrength === 1.08, 'Ambient state did not update');
assert(snapshot.global.exposure === 1.17, 'Renderer exposure did not update');
assert(snapshot.materials.every((material) => material.ambientStrength === 1.08), 'Ambient uniform did not update');

await page.locator('[data-lab-book]').selectOption('high-growth-handbook');
await page.waitForFunction(() => window.__shaderLab.snapshot().book === 'high-growth-handbook');
await page.waitForFunction(() => window.__shaderLab.snapshot().materials.length > 0);
snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.materials.every((material) => material.ambientStrength === 1.08), 'Newly selected book did not inherit global lighting');

await page.locator('[data-lab-book]').selectOption('poor-charlies-almanack');
await page.waitForFunction(() => window.__shaderLab.snapshot().book === 'poor-charlies-almanack');
await page.waitForFunction(() => window.__shaderLab.snapshot().materials.length > 0);
await page.locator('[data-lab-setting="foilSpecular"]').fill('1.33');
snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.surface.foilSpecular === 1.33, 'Active book finish did not update');
assert(snapshot.materials.every((material) => material.foilSpecular === 1.33), 'Foil uniform did not update');

await page.getByText('Diagnostics', { exact: true }).click();
await page.locator('[data-lab-debug]').selectOption('2');
snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.global.debugMode === 2, 'Debug view state did not update');
assert(snapshot.materials.every((material) => material.debugMode === 2), 'Debug uniform did not update');

await page.locator('[data-lab-reset-book]').click();
snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.surface.foilSpecular === 0.65, 'Reset book did not restore catalog finish');

await page.locator('[data-lab-preset="rescue"]').click();
snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.global.exposure === 1.08 && snapshot.global.shadowLift === 0.05, 'Lift darks preset did not apply');

await page.locator('[data-lab-reset-all]').click();
snapshot = await page.evaluate(() => window.__shaderLab.snapshot());
assert(snapshot.global.exposure === 1 && snapshot.global.ambientStrength === 0.93, 'Reset all did not restore lighting');
assert(snapshot.global.debugMode === 0, 'Reset all did not restore final render view');

await panel.evaluate((element) => { element.scrollTop = 0; });
await page.screenshot({ path: 'work/shader-lab-desktop.png', fullPage: true });

await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
await panel.evaluate((element) => { element.scrollTop = 0; });
const panelBox = await panel.boundingBox();
const mobileMetrics = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth,
  panelScrollHeight: document.querySelector('.shader-lab-panel').scrollHeight,
  panelClientHeight: document.querySelector('.shader-lab-panel').clientHeight,
}));
assert(panelBox.x >= 0 && panelBox.x + panelBox.width <= 390, 'Mobile panel overflows the viewport');
assert(mobileMetrics.scrollWidth === mobileMetrics.innerWidth, 'Material lab creates horizontal page overflow');
await page.screenshot({ path: 'work/shader-lab-mobile.png', fullPage: true });

await page.getByRole('button', { name: 'Close material lab' }).click();
assert((await page.evaluate(() => window.__shaderLab.snapshot())).open === false, 'Close button did not close the lab');
await page.keyboard.press('g');
assert((await page.evaluate(() => window.__shaderLab.snapshot())).open === true, 'G shortcut did not reopen the lab');

console.log(JSON.stringify({
  book: snapshot.book,
  global: snapshot.global,
  surface: snapshot.surface,
  materialCount: snapshot.materials.length,
  panelBox,
  mobileMetrics,
  errors,
}, null, 2));

assert(errors.length === 0, `Browser errors: ${errors.join('; ')}`);
await browser.close();
