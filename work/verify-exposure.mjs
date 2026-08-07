import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import { access, mkdir } from 'node:fs/promises';

const catalogSamples = [
  'poor-charlies-almanack',
  'maintenance-part-one',
  'origins-of-efficiency',
  'scaling',
  'boom',
  'scaling-people',
  'pieces-of-the-action',
  'where-is-my-flying-car',
  'the-big-score',
  'scientific-freedom',
  'working-in-public',
  'the-art-of-doing-science-and-engineering',
  'the-making-of-prince-of-persia',
  'get-together',
  'an-elegant-puzzle',
  'the-revolt-of-the-public',
  'stubborn-attachments',
  'the-dream-machine',
  'high-growth-handbook',
];
const samples = process.env.CAPTURE_IDS
  ? process.env.CAPTURE_IDS.split(',').map((id) => id.trim()).filter(Boolean)
  : catalogSamples;

const captureDirectory = process.env.CAPTURE_DIR ?? 'work/aaa';
await mkdir(captureDirectory, { recursive: true });
const exists = (path) => access(path).then(() => true, () => false);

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
  const frontPath = `${captureDirectory}/${id}-front.png`;
  const obliquePath = `${captureDirectory}/${id}-oblique.png`;
  if (await exists(frontPath) && await exists(obliquePath)) continue;
  await page.goto(`http://127.0.0.1:5173/#${id}`, { waitUntil: 'networkidle' });
  await page.locator('.webgl-mount canvas').waitFor({ state: 'visible' });
  await page.waitForFunction(() => !document.querySelector('.site-shell')?.hasAttribute('data-loading-book'));
  await page.waitForTimeout(450);

  const target = page.locator('.book-hit-target');
  await target.focus();
  await target.press('r');
  await page.waitForTimeout(500);
  await target.evaluate((element) => element.blur());
  await page.screenshot({ path: frontPath, fullPage: true });

  await target.focus();
  for (let index = 0; index < 2; index += 1) await target.press('ArrowUp');
  for (let index = 0; index < 2; index += 1) await target.press('ArrowRight');
  await page.waitForTimeout(650);
  await target.evaluate((element) => element.blur());
  await page.screenshot({ path: obliquePath, fullPage: true });
}

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.waitForFunction(() => document.querySelector('.site-shell')?.dataset.shelfReady === 'true');
await page.waitForTimeout(750);
await page.screenshot({ path: `${captureDirectory}/shelf.png`, fullPage: true });

console.log(JSON.stringify({ samples, errors, failedRequests }, null, 2));
await browser.close();
