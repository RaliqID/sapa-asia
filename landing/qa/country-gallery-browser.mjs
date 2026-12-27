import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, ...widths] = process.argv.slice(2);
if (!base || !output) throw new Error('Usage: node country-gallery-browser.mjs LANDING_URL EVIDENCE_DIR [375 768 1440]');

const landing = new URL(base);
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const viewports = [
  { width: 375, height: 812 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
].filter(viewport => !widths.length || widths.includes(String(viewport.width)));
assert.ok(viewports.length, 'No supported viewports selected');

const photoSlot = '#country-preview-photo';
const nextButton = '#country-gallery-next';
const prevButton = '#country-gallery-prev';

async function readEditorial(page, id) {
  const response = await page.request.get(new URL('/landing/profile/data/' + id + '.json', landing).href);
  assert.equal(response.status(), 200);
  const editorial = await response.json();
  assert.equal(editorial.id, id);
  assert.equal(editorial.photos.length, 4, id + ' editorial photo count');
  assert.equal(new Set(editorial.photos.map(photo => photo.src)).size, 4, id + ' unique photo paths');
  return editorial.photos;
}

async function selectCountry(page, id, name) {
  await page.locator('.site-header [data-country-open]').click();
  const search = page.locator('#world-country-search[open]');
  await search.locator('#world-country-input').fill(name);
  const result = search.locator('[data-country-id="' + id + '"]');
  await result.click();
  const panel = page.locator('#country-preview[open]');
  await panel.getByRole('heading', { name, exact: true }).waitFor();
  return panel;
}

async function expectPhoto(page, photos, index) {
  const photo = photos[index];
  const count = (index + 1) + ' / ' + photos.length;
  await page.waitForFunction(({ photo, count }) => {
    const slot = document.querySelector('#country-preview-photo');
    const image = slot?.querySelector('img');
    const caption = document.querySelector('#country-gallery-caption');
    const indicator = document.querySelector('#country-gallery-count');
    const credit = document.querySelector('#country-preview-credit');
    const source = document.querySelector('#country-preview-photo-source');
    const license = document.querySelector('#country-preview-photo-license');
    const modification = document.querySelector('#country-gallery-modification');
    return Boolean(image?.getClientRects().length && image.naturalWidth)
      && new URL(image.currentSrc).pathname === photo.src
      && image.alt === photo.alt
      && caption?.getClientRects().length > 0 && caption.textContent.trim() === photo.caption
      && indicator?.getClientRects().length > 0 && indicator.textContent.trim() === count
      && credit?.getClientRects().length > 0
      && source?.getAttribute('href') === photo.sourceUrl && source.textContent.trim() === photo.author
      && license?.getAttribute('href') === photo.licenseUrl && license.textContent.trim() === photo.license
      && (!photo.modification || modification?.textContent.includes(photo.modification));
  }, { photo, count });
  assert.equal(await page.locator(photoSlot + ' img').count(), 1);
  return { count, ...photo };
}

async function swipeLeft(page) {
  const bounds = await page.locator(photoSlot).boundingBox();
  assert.ok(bounds, 'Gallery photo must be visible for swipe');
  const session = await page.context().newCDPSession(page);
  const y = Math.round(bounds.y + bounds.height * 0.42);
  const startX = Math.round(bounds.x + bounds.width * 0.76);
  const distance = Math.round(bounds.width * 0.5);
  const touch = (type, x) => session.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  });

  try {
    await touch('touchStart', startX);
    for (let step = 1; step <= 8; step++) {
      await touch('touchMove', startX - Math.round(distance * step / 8));
    }
    await touch('touchEnd');
  } finally {
    await session.detach();
  }
}

async function verifyDelayedPhoto(page, next, photos) {
  const delayed = new URL(photos[2].src, landing).href;
  const gate = Promise.withResolvers();
  await page.route(delayed, async route => {
    await gate.promise;
    await route.continue();
  }, { times: 1 });
  const started = page.waitForRequest(delayed);
  const completed = page.waitForResponse(delayed);
  try {
    await next.click();
    await started;
    await page.waitForFunction(() => document.querySelector('#country-preview-photo')?.getAttribute('aria-busy') === 'true');
    await next.click();
    await expectPhoto(page, photos, 3);
    gate.resolve();
    const response = await completed;
    assert.equal(response.status(), 200);
    await response.finished();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await expectPhoto(page, photos, 3);
  } finally {
    gate.resolve();
    await Promise.allSettled([started, completed]);
  }
}

async function expectVisibleProfileLink(panel, viewport) {
  const link = panel.locator('#country-preview-profile');
  const box = await link.boundingBox();
  assert.ok(box && box.y >= 0 && box.y + box.height <= viewport.height + 1, 'Profile button must fit in the viewport');
}

async function verifyJapanGalleryFlow({ page, panel, japan, viewport, requested, report, activate, mobile }) {
  const next = panel.locator(nextButton), previous = panel.locator(prevButton);
  const seen = [await expectPhoto(page, japan, 0)];
  const shownOutsidePanel = await page.locator('img[src]').evaluateAll(images => images.map(image => new URL(image.src).pathname));
  const galleryOnly = japan.slice(1).filter(photo => !shownOutsidePanel.includes(photo.src));
  assert.ok(galleryOnly.length > 0 && galleryOnly.every(photo => !requested.has(photo.src)), 'Gallery-only photos must wait for a selection');
  await panel.evaluate(node => Promise.allSettled(node.getAnimations({ subtree: true }).map(animation => animation.finished)));
  for (const button of [previous, next]) {
    const box = await button.boundingBox();
    assert.ok(box?.width >= 44 && box.height >= 44, 'Gallery arrows need 44 x 44 px touch targets. Measured ' + JSON.stringify(box));
    assert.ok(await button.getAttribute('aria-label'), 'Gallery arrow requires accessible label');
  }
  assert.equal(await panel.locator('#country-gallery-count').getAttribute('aria-live'), 'polite');
  await expectVisibleProfileLink(panel, viewport);
  if (viewport.width === 1440) {
    await activate(next); await expectPhoto(page, japan, 1);
    await verifyDelayedPhoto(page, next, japan);
    report.checks.delayedPhotoCannotOverrideSelection = true;
    await activate(next); await expectPhoto(page, japan, 0);
  }
  for (const index of [1, 2, 3, 0]) {
    await activate(next);
    const observation = await expectPhoto(page, japan, index);
    if (index) seen.push(observation);
  }
  report.checks.japanPhotos = seen;
  await activate(previous); await expectPhoto(page, japan, 3);
  await page.keyboard.press('ArrowRight'); await expectPhoto(page, japan, 0);
  await page.keyboard.press('ArrowLeft'); await expectPhoto(page, japan, 3);
  await page.keyboard.press('ArrowRight'); await expectPhoto(page, japan, 0);
  report.checks.wrapAndKeyboard = true;
  if (viewport.width === 375) {
    await swipeLeft(page); await expectPhoto(page, japan, 1);
    report.checks.trustedTouchSwipe = true;
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
  const filename = viewport.width + '-country-gallery.jpg';
  await page.screenshot({ path: join(output, filename), animations: 'disabled' });
  report.checks.screenshot = filename;
  void mobile;
}

async function verifyBhutanResetAndProfile({ page, panel, bhutan, viewport, report, activate, setIntentionalFailure }) {
  const next = panel.locator(nextButton);
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.matches('.site-header [data-country-open]'));
  await selectCountry(page, 'BTN', 'Bhutan');
  await expectPhoto(page, bhutan, 0);
  report.checks.focusAndNextCountryReset = true;
  if (viewport.width === 375) {
    const failureUrl = new URL(bhutan[1].src, landing).href;
    setIntentionalFailure(failureUrl);
    await page.route(failureUrl, route => route.abort('failed'), { times: 1 });
    const failedPhoto = page.waitForEvent('requestfailed', request => request.url() === failureUrl);
    await activate(next); await failedPhoto;
    await page.waitForFunction(() => document.querySelector('#country-gallery-count')?.textContent.trim() === '2 / 4');
    await panel.locator('#country-preview-photo [role="status"]').filter({ hasText: 'Foto tidak dapat dimuat.' }).waitFor();
    await expectVisibleProfileLink(panel, viewport);
    await activate(next); await expectPhoto(page, bhutan, 2);
    report.checks.recoveryFromPhotoFailure = true;
  }
  const profile = panel.getByRole('link', { name: 'Buka profil Bhutan' });
  const [profileResponse] = await Promise.all([page.waitForNavigation(), activate(profile)]);
  assert.equal(profileResponse.status(), 200);
  assert.equal(new URL(page.url()).pathname, '/profil/bhutan');
  await page.getByRole('heading', { level: 1, name: 'Bhutan', exact: true }).waitFor();
  report.checks.profile = { path: '/profil/bhutan', status: profileResponse.status() };
}

async function run(browser, viewport) {
  const mobile = viewport.width < 1024;
  const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(20000);
  const report = { viewport, browser: browser.version(), url: landing.href, checks: {}, faults: [], expectedFaults: [] };
  const requested = new Set();
  let intentionalFailure;
  const recordFault = (fault, url) => ((intentionalFailure && url === intentionalFailure && !fault.exception) ? report.expectedFaults : report.faults).push(fault);
  page.on('console', message => { if (message.type() === 'error') recordFault({ console: message.text(), url: message.location().url }, message.location().url); });
  page.on('pageerror', error => recordFault({ exception: error.message }));
  page.on('request', request => requested.add(new URL(request.url()).pathname));
  page.on('requestfailed', request => recordFault({ network: request.failure()?.errorText, url: request.url() }, request.url()));
  page.on('response', response => { if (response.status() >= 400) recordFault({ status: response.status(), url: response.url() }, response.url()); });

  try {
    const japan = await readEditorial(page, 'JPN'), bhutan = await readEditorial(page, 'BTN');
    assert.equal((await page.goto(landing.href, { waitUntil: 'domcontentloaded' })).status(), 200);
    await page.locator('#cloud-opening').waitFor({ state: 'hidden' });
    await page.locator('#world-stage[data-world-state="ready"]').waitFor();
    const panel = await selectCountry(page, 'JPN', 'Jepang');
    const activate = locator => mobile ? locator.tap() : locator.click();
    await verifyJapanGalleryFlow({ page, panel, japan, viewport, requested, report, activate, mobile });
    await verifyBhutanResetAndProfile({ page, panel, bhutan, viewport, report, activate, setIntentionalFailure: u => { intentionalFailure = u; } });
    assert.deepEqual(report.faults, []);
    report.status = 'PASS';
  } catch (error) {
    report.status = 'FAILED'; report.error = error.stack;
    await page.screenshot({ path: join(output, viewport.width + '-failure.jpg'), timeout: 10000 })
      .catch(screenshotError => { report.screenshotError = screenshotError.message; });
  } finally {
    await page.close();
  }
  return report;
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const reports = [];
try {
  for (const viewport of viewports) {
    const report = await run(browser, viewport);
    reports.push(report);
    process.stdout.write(`${viewport.width} px · ${report.status} ${report.error ?? ''}\n`);
    await writeFile(join(output, viewport.width + '-country-gallery.json'), JSON.stringify(report, null, 2) + '\n');
  }
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(reports, null, 2) + '\n');
if (reports.some(report => report.status === 'FAILED')) process.exitCode = 1;

