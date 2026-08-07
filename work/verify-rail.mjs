import { chromium } from '/Users/fractalos/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';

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

const testUrl = process.env.RAIL_TEST_URL ?? 'http://127.0.0.1:5173/#poor-charlies-almanack';
await page.goto(testUrl, { waitUntil: 'networkidle' });
const marks = page.locator('.rail-mark');
await marks.first().waitFor({ state: 'visible' });
await page.waitForTimeout(500);

const titles = await marks.evaluateAll((items) => items.map((item) => item.getAttribute('aria-label')));
const back = page.locator('.rail-back');
const backIsInteractive = await back.evaluate((element) => getComputedStyle(element).pointerEvents !== 'none');
let arrowState = { skipped: true };
if (backIsInteractive) {
  await back.hover();
  await page.waitForTimeout(200);
  arrowState = await page.evaluate(() => {
    const backButton = document.querySelector('.rail-back');
    const arrow = backButton.querySelector('span').getBoundingClientRect();
    const backLabel = getComputedStyle(backButton, '::after');
    return {
      width: Math.round(arrow.width),
      label: backLabel.content.replaceAll('"', ''),
      labelOpacity: Number(backLabel.opacity),
      titleOpacity: Number(getComputedStyle(document.querySelector('.rail-label')).opacity),
    };
  });
}
await page.screenshot({ path: 'work/rail-return-label.png', fullPage: true });
await page.mouse.move(400, 100);
await page.waitForTimeout(180);

const restingLengths = await marks.evaluateAll((items) => items.map((item) => {
  const style = getComputedStyle(item, '::before');
  return Math.round(Number.parseFloat(style.width) * new DOMMatrixReadOnly(style.transform).a);
}));

const firstMark = await marks.first().boundingBox();
await page.mouse.move(firstMark.x + 4, firstMark.y + firstMark.height / 2);
await page.waitForTimeout(180);
const expandedLengths = await marks.evaluateAll((items) => items.map((item) => {
  const style = getComputedStyle(item, '::before');
  return Math.round(Number.parseFloat(style.width) * new DOMMatrixReadOnly(style.transform).a);
}));

const sampleIndex = 12;
const sampleMark = await marks.nth(sampleIndex).boundingBox();
await page.mouse.move(sampleMark.x + 4, sampleMark.y + sampleMark.height / 2);
await page.waitForTimeout(180);
const hoveredLabel = await page.locator('.rail-label').textContent();
const alignment = await page.evaluate((index) => {
  const mark = document.querySelectorAll('.rail-mark')[index].getBoundingClientRect();
  const markElement = document.querySelectorAll('.rail-mark')[index];
  const label = document.querySelector('.rail-label').getBoundingClientRect();
  const lineStyle = getComputedStyle(markElement, '::before');
  const expandedLineWidth = Number.parseFloat(lineStyle.width) * new DOMMatrixReadOnly(lineStyle.transform).a;
  return {
    verticalDelta: Math.round(Math.abs(mark.top + mark.height / 2 - (label.top + label.height / 2))),
    horizontalGap: Math.round(label.left - (mark.left + expandedLineWidth)),
  };
}, sampleIndex);
await page.screenshot({ path: 'work/rail-titles.png', fullPage: true });

const clickChecks = [];
for (const index of [1, 6, 12, 17]) {
  const mark = marks.nth(index);
  const box = await mark.boundingBox();
  const expectedId = await mark.getAttribute('data-book-id');
  const expectedTitle = await mark.getAttribute('aria-label');
  await page.mouse.move(box.x + 4, box.y + box.height / 2);
  await page.waitForTimeout(120);
  const previewTitle = await page.locator('.rail-label').textContent();
  assert.equal(previewTitle, expectedTitle, `Hover preview missed rail row ${index}`);
  await page.mouse.click(box.x + 4, box.y + box.height / 2);
  await page.waitForFunction((id) => location.hash === `#${id}`, expectedId);
  assert.equal(await page.evaluate(() => location.hash), `#${expectedId}`, `Click missed rail row ${index}`);
  clickChecks.push({
    index,
    expectedId,
    expectedTitle,
    previewTitle,
    hash: await page.evaluate(() => location.hash),
  });
}

await marks.nth(8).focus();
await page.keyboard.press('ArrowUp');
const keyboardLabel = await page.locator('.rail-label').textContent();
const focusedTitle = await page.locator(':focus').getAttribute('aria-label');
await page.mouse.move(400, 100);
await page.waitForTimeout(220);
const focusedAlignment = await page.evaluate(() => {
  const mark = document.activeElement;
  const label = document.querySelector('.rail-label').getBoundingClientRect();
  const lineStyle = getComputedStyle(mark, '::before');
  const expandedLineWidth = Number.parseFloat(lineStyle.width) * new DOMMatrixReadOnly(lineStyle.transform).a;
  return {
    horizontalGap: Math.round(label.left - (mark.getBoundingClientRect().left + expandedLineWidth)),
    labelOpacity: Number(getComputedStyle(document.querySelector('.rail-label')).opacity),
  };
});

console.log(JSON.stringify({
  count: titles.length,
  first: titles[0],
  active: titles[0],
  last: titles.at(-1),
  arrowState,
  restingLengths: [...new Set(restingLengths)],
  expandedLengths,
  maximumLength: Math.max(...expandedLengths),
  untouchedCount: [...expandedLengths].reverse().findIndex((length) => length !== restingLengths[0]),
  untouchedTail: expandedLengths.slice(-3),
  hoveredLabel,
  clickChecks,
  alignment,
  keyboardLabel,
  focusedTitle,
  focusedAlignment,
  overflow: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  errors,
}, null, 2));

await browser.close();
