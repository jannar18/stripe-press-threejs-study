import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';

const browser = await chromium.launch({
  headless: true,
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
});
const page = await browser.newPage({ viewport: { width: 1971, height: 1076 }, deviceScaleFactor: 1 });
const errors = [];

page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('pageerror', (error) => errors.push(error.message));

await page.goto('http://127.0.0.1:5173/#systems-of-wonder', { waitUntil: 'networkidle' });
await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
await page.waitForTimeout(1100);
await page.screenshot({ path: 'work/layout-reference-viewport.png', fullPage: true });

const metrics = await page.evaluate((browserErrors) => {
  const rect = (selector) => {
    const bounds = document.querySelector(selector).getBoundingClientRect();
    return Object.fromEntries(['x', 'y', 'width', 'height', 'right', 'bottom'].map((key) => [key, Math.round(bounds[key])]));
  };
  const brandMark = document.querySelector('.brand-mark').getBoundingClientRect();
  const brandGlyph = document.querySelector('.brand-glyph').getBoundingClientRect();
  const leftEdges = ['.brand-mark', '.book-rail', '.rail-back', '.rail-mark'].map((selector) => rect(selector).x);
  return {
    stage: rect('.book-stage'),
    details: rect('.book-details'),
    rail: rect('.book-rail'),
    title: rect('.book-details h1'),
    description: rect('.description'),
    leftEdges,
    leftEdgeSpread: Math.max(...leftEdges) - Math.min(...leftEdges),
    glyphCenterDelta: {
      x: Math.round((brandGlyph.left + brandGlyph.width / 2 - (brandMark.left + brandMark.width / 2)) * 10) / 10,
      y: Math.round((brandGlyph.top + brandGlyph.height / 2 - (brandMark.top + brandMark.height / 2)) * 10) / 10,
    },
    questionMarkControls: document.querySelectorAll('.help-button, .about-card').length,
    visibleInteractionHint: Boolean(document.querySelector('.interaction-hint')),
    overflow: document.documentElement.scrollWidth - innerWidth,
    errors: browserErrors,
  };
}, errors);

console.log(JSON.stringify(metrics, null, 2));
await browser.close();
