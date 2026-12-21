import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, ...widths] = process.argv.slice(2);
if (!base || !output) throw new Error('Usage: node nara-browser.mjs LANDING_URL OUTPUT_DIR [320 375 667 768 1440]');
const landing = new URL(base);
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const heights = { 320: 568, 375: 812, 667: 375, 768: 1024, 1440: 900 };
const selectedWidths = widths.length ? widths.map(Number) : [375, 768, 1440];
for (const width of selectedWidths) assert.ok(heights[width], 'Unsupported viewport: ' + width);
const fallback = process.env.SAPA_NARA_FALLBACK === '1';
const worldState = fallback ? 'poster' : 'ready';

const poses = ['wave', 'peak', 'map', 'stamp'];
const sections = ['panorama', 'permukaan', 'tujuan', 'perjalanan'];
const preference = 'sapa-asia:nara-tour:v1';

await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: fallback ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const results = [];

async function checkWidth(width) {
  const viewport = { width, height: heights[width] };
  const touch = width <= 768;
  const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: fallback ? 'reduce' : 'no-preference' });
  const report = {
    viewport, url: landing.href, browser: browser.version(), touch, fallback, status: 'FAILED',
    checks: {}, errors: [], expectedWebGLErrors: [], failedRequests: [],
  };
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const line = message.text();
    if (fallback && /^THREE\.WebGLRenderer: (A WebGL context could not be created|Error creating WebGL context)/.test(line)) {
      report.expectedWebGLErrors.push(line);
    } else {
      report.errors.push(line);
    }
  });
  page.on('response', response => {
    if (!response.ok() && response.status() >= 400) report.failedRequests.push({ url: response.url(), status: response.status() });
  });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.setDefaultTimeout(20000);

  const guide = page.locator('#nara-tour');
  const activate = locator => touch ? locator.tap() : locator.click();
  const shot = label => page.screenshot({ path: join(output, width + '-' + label + '.jpg'), type: 'jpeg', quality: 88, animations: 'disabled' });

  async function ready() {
    await page.locator('#cloud-opening').waitFor({ state: 'hidden' });
    await page.locator('#world-stage[data-world-state="' + worldState + '"]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    report.checks.worldState = worldState;
  }

  async function settled(sectionId) {
    await page.waitForFunction(id => {
      const section = document.getElementById(id);
      const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop);
      return Math.abs(section.getBoundingClientRect().top - margin) <= 3;
    }, sectionId);
    await page.waitForFunction(() => !document.getAnimations().some(animation =>
      animation.playState === 'running' && Number.isFinite(animation.effect?.getComputedTiming().endTime)));
  }

  async function portraitLayout(image, bubble, pose, label) {
    const metrics = await page.evaluate(async ({ image, bubble }) => {
      const portrait = document.querySelector(image);
      await portrait.decode();
      const img = portrait.getBoundingClientRect();
      const dialog = document.querySelector(bubble).getBoundingClientRect();
      const sample = document.createElement('canvas');
      sample.width = 64;
      sample.height = 64;
      const ctx = sample.getContext('2d');
      ctx.drawImage(portrait, 0, 0, 64, 64);
      const pixels = ctx.getImageData(0, 0, 64, 64).data;
      let first = 64;
      let last = -1;
      for (let row = 0; row < 64; row++) {
        if (!pixels.subarray(row * 256 + 3, (row + 1) * 256).some((alpha, index) => index % 4 === 0 && alpha >= 60)) continue;
        first = Math.min(first, row);
        last = row;
      }
      return {
        src: new URL(portrait.currentSrc).pathname,
        width: img.width,
        paintedTop: img.top + img.height * first / 64,
        paintedBottom: img.top + img.height * (last + 1) / 64,
        bubbleTop: dialog.top,
        bubbleBottom: dialog.bottom,
        viewportHeight: innerHeight,
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: innerWidth,
      };
    }, { image, bubble });
    report.checks[label] = metrics;
    assert.equal(metrics.src, '/landing/media/nara-' + pose + '.webp');
    assert.ok(metrics.width >= 55 && metrics.paintedBottom > metrics.paintedTop, 'Nara must be visibly rendered');
    assert.equal(metrics.documentWidth, metrics.viewportWidth, 'Page has horizontal overflow');
    assert.ok(metrics.paintedTop >= 0 && metrics.paintedBottom <= metrics.viewportHeight + 1, 'Nara extends beyond the viewport');
    assert.ok(metrics.bubbleTop >= 0 && metrics.bubbleBottom <= metrics.viewportHeight + 1, 'Dialog extends beyond the viewport');
    if (width !== 667) assert.ok(metrics.bubbleTop - metrics.paintedTop >= 35, 'Nara must visibly emerge above the bubble');
  }

  async function step(index, capture = false) {
    const pose = poses[index];
    await page.locator('#nara-tour[data-nara-scene="' + index + '"]:not([hidden])').waitFor();
    await page.waitForFunction(expected => {
      const image = document.querySelector('#nara-tour .nara-guide-avatar');
      return image?.complete && image.naturalWidth > 0 && image.currentSrc.endsWith('/nara-' + expected + '.webp');
    }, pose);
    assert.equal(await page.locator('#nara-step').innerText(), 'Tahap ' + (index + 1) + ' dari 4');
    if (fallback && index === 0) assert.equal(await page.locator('#nara-next').innerText(), 'Kenali Himalaya');
    if (fallback && index === 1) {
      assert.equal(await page.locator('#nara-title').innerText(), 'Kenali Himalaya');
      assert.equal(await page.locator('#nara-next').innerText(), 'Pilih tujuan');
      report.checks.fallbackHimalaya = await page.locator('#nara-copy').innerText();
    }
    if (fallback && index === 2) {
      const copy = await page.locator('#nara-copy').innerText();
      assert.match(copy, /^Pakai tombol Cari negara di atas\./);
      assert.doesNotMatch(copy, /di peta|atlas 3D/i);
      report.checks.fallbackCountryChoice = copy;
    }
    await page.locator('#nara-next:enabled').waitFor();
    assert.equal(await page.locator('#nara-back').isEnabled(), index > 0);
    assert.equal(await page.locator('#nara-try').isVisible(), index === 2);
    await settled(sections[index]);
    if (capture) {
      const label = 'step' + (index + 1);
      await shot(label);
      await portraitLayout('#nara-tour .nara-guide-avatar', '#nara-tour .nara-guide-bubble', pose, label);
    }
  }

  try {
    const response = await page.goto(landing.href, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    await ready();
    const greeter = page.locator('#nara-greeter-open:enabled');
    await greeter.waitFor();
    await settled('panorama');
    await shot('hero');
    await portraitLayout('#nara-greeter-open img', '#nara-greeter-open', 'wave', 'hero');
    await activate(greeter.locator('img.nara-greeter-avatar'));
    await step(0, true);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'nara-next');
    report.checks.portraitOpensTour = true;
    const tourBody = guide.locator('.nara-guide-body');
    assert.equal(await tourBody.getAttribute('aria-live'), 'polite');
    assert.equal(await tourBody.getAttribute('aria-atomic'), 'true');
    report.checks.liveTourBody = 'polite, atomic';

    await activate(page.locator('#nara-next'));
    await step(1, true);
    await activate(page.locator('#nara-back'));
    await step(0);
    await page.keyboard.press('Escape');
    await guide.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement.id), 'nara-greeter-open');
    await activate(greeter);
    await step(0);
    report.checks.bubbleReopensTour = true;
    await activate(page.locator('#nara-next'));
    await step(1);
    await activate(page.locator('#nara-next'));
    await step(2, true);

    const search = page.locator('.site-header [data-country-open].nara-spotlight:enabled');
    await activate(search);
    await page.locator('#world-country-search[open]').waitFor();
    await page.locator('#world-country-input:enabled').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#world-country-search').waitFor({ state: 'hidden' });
    await step(2);
    await page.waitForFunction(() => document.activeElement.matches('.site-header [data-country-open]'));
    report.checks.nestedCountrySearch = 'The highlighted search opens and returns focus without closing the tour';

    await activate(page.locator('#nara-try:enabled'));
    await page.locator('#country-preview[open]').waitFor();
    assert.equal(await page.locator('#country-preview-name').innerText(), 'Indonesia');
    assert.equal(await page.locator('#country-preview-profile').getAttribute('href'), '/profil/indonesia');
    await page.locator('#country-preview-photo img').waitFor();
    await shot('indonesia');
    await page.keyboard.press('Escape');
    await page.locator('#country-preview').waitFor({ state: 'hidden' });
    await step(2);
    await page.waitForFunction(() => document.activeElement.id === 'nara-try');
    report.checks.nestedCountryPreview = 'Indonesia opens and returns focus to the tour on Escape';

    await activate(page.locator('#nara-next'));
    await step(3, true);
    await activate(page.locator('#nara-next'));
    await guide.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => document.activeElement.id), 'perjalanan');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), preference), 'complete');
    report.checks.completed = 'Focus moves to the expedition and completion is stored';

    await page.goto(new URL('#panorama', landing).href, { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await ready();
    await guide.waitFor({ state: 'hidden' });
    await greeter.waitFor({ state: 'hidden' });
    const replay = page.locator('#nara-greeter-pill:enabled');
    await replay.waitFor();
    await activate(replay);
    await step(0);
    report.checks.replay = 'Completed state survives reload and manual replay opens stage 1';
    assert.deepEqual(report.errors, [], 'Console or page errors');
    assert.deepEqual(report.failedRequests, [], 'Failed network requests');
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.stack;
    await shot('failure').catch(failure => { report.screenshotError = failure.message; });
  } finally {
    await page.close();
  }
  await writeFile(join(output, width + '-nara.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(width, report.status, report.failure ?? '');
  return report;
}

try {
  for (const width of selectedWidths) results.push(await checkWidth(width));
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(results, null, 2) + '\n');
if (results.some(result => result.status !== 'PASS')) process.exitCode = 1;

