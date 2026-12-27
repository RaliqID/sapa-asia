import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const origin = 'http://127.0.0.1:4430';
const outDir = 'C:/Users/raso8/projects/Sapa Asia/landing/evidence/profile-panel-2026-12-25';
await mkdir(outDir, { recursive: true });
const { chromium } = await import(pathToFileURL(process.env.SAPA_PLAYWRIGHT).href);

const viewports = [[1440, 900], [1024, 768], [768, 1024], [375, 812]];
const report = { checks: [], screenshots: [], errors: [] };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function makePage(width, height, { permissions = true } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: width < 1000,
    isMobile: width < 1000,
    reducedMotion: 'reduce',
    permissions: permissions ? ['clipboard-read', 'clipboard-write'] : [],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  const failed = [];
  page.on('pageerror', error => errors.push('page: ' + error.message));
  page.on('console', event => { if (event.type() === 'error') errors.push('console: ' + event.text()); });
  page.on('requestfailed', request => {
    const errorText = request.failure()?.errorText || '';
    if (!errorText.endsWith('net::ERR_ABORTED')) failed.push(request.url() + ' ' + errorText);
  });
  page.on('response', response => { if (response.status() >= 400) failed.push(response.status() + ' ' + response.url()); });
  return { context, page, errors, failed };
}

async function login(page) {
  await page.goto(origin + '/masuk?next=%2Fdashboard');
  await page.locator('#demo-login-btn:enabled').waitFor({ timeout: 20000 });
  await page.locator('#demo-login-btn:enabled').click();
  await page.waitForURL(url => /\/dashboard\/?$/.test(url.pathname));
  await page.waitForTimeout(400);
  const onboarding = page.locator('#dashboard-onboarding');
  if (await onboarding.evaluate(node => node.open).catch(() => false)) {
    await onboarding.locator('[data-onboarding-guidance="undecided"]').click();
    await onboarding.locator('[data-onboarding-enter]').click();
    await onboarding.waitFor({ state: 'hidden' });
  }
  await page.locator('#app-shell').waitFor();
}

async function openCountry(page, id, expectState = 'ready') {
  await page.goto(`${origin}/dashboard?tab=atlas&negara=${id}`);
  await page.locator(`#atlas-inspector .pf-card[data-pf-state="${expectState}"]`).waitFor({ timeout: 20000 });
}

async function checkCommon(page, width, label) {
  const card = page.locator('#atlas-inspector .pf-card');
  for (const sel of ['.pf-hero', '.pf-caption', '.pf-lead', '.pf-facts', '.pf-phrase', '.pf-tabs', '.pf-gallery', '.pf-quiz', '.pf-steps', '.pf-neighbors', '.pf-foot']) {
    assert.equal(await card.locator(sel).count(), 1, `${label} missing ${sel}`);
  }
  assert.equal(await card.locator('.pf-fact').count(), 4, `${label} facts count`);
  const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  assert.ok(sizes.scroll <= sizes.inner + 1, `${label} horizontal overflow ${sizes.scroll} > ${sizes.inner}`);
  const box = await card.boundingBox();
  if (width === 1440) assert.ok(Math.abs(box.width - 480) <= 1, `${label} panel width ${box.width}`);
  if (width === 1024) assert.ok(Math.abs(box.width - 440) <= 1, `${label} panel width ${box.width}`);
  if (width <= 520) assert.ok(Math.abs(box.width - width) <= 1, `${label} sheet width ${box.width}`);
  if (width > 520 && width <= 900) assert.ok(Math.abs(box.width - Math.min(560, width)) <= 1, `${label} sheet width ${box.width}`);
  if (width <= 900) {
    assert.ok(await card.evaluate(node => node.closest('#atlas-inspector').dataset.sheet === 'half'), `${label} default sheet half`);
  }
}

async function checkTabs(page, label) {
  await page.locator('#pf-tab-tempat').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#pf-tab-budaya').getAttribute('aria-selected'), 'true', `${label} ArrowRight`);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pf-tab-budaya', `${label} focus budaya`);
  assert.equal(await page.locator('#pf-panel-budaya').isVisible(), true, `${label} panel budaya visible`);
  assert.equal(await page.locator('#pf-panel-tempat').isVisible(), false, `${label} panel tempat hidden`);
  await page.keyboard.press('End');
  assert.equal(await page.locator('#pf-tab-etika').getAttribute('aria-selected'), 'true', `${label} End etika`);
  const etiquetteText = (await page.locator('#pf-panel-etika').innerText()).trim();
  assert.ok(etiquetteText.length > 10, `${label} etiquette panel content`);
  await page.keyboard.press('Home');
  assert.equal(await page.locator('#pf-tab-tempat').getAttribute('aria-selected'), 'true', `${label} Home tempat`);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#pf-tab-etika').getAttribute('aria-selected'), 'true', `${label} ArrowLeft wraps`);
  await page.locator('#pf-tab-tempat').click();
}

async function checkQuiz(page, label) {
  const opts = page.locator('.pf-opt');
  assert.equal(await opts.count(), 3, `${label} quiz options`);
  const labels = await opts.allInnerTexts();
  const answer = 'Asia Timur';
  const wrong = labels.find(text => text !== answer);
  assert.ok(wrong, `${label} wrong option exists`);
  await opts.filter({ hasText: wrong }).first().click();
  assert.equal(await page.locator('.pf-opt[data-result="wrong"]').count(), 1, `${label} wrong highlight`);
  assert.equal(await page.locator('.pf-opt[data-result="correct"]').count(), 1, `${label} correct highlight`);
  assert.match(await page.locator('.pf-quiz-feedback').innerText(), /Belum tepat/, `${label} wrong feedback`);
  assert.equal(await page.locator('#pf-quiz-retry').isVisible(), true, `${label} retry visible`);
  await page.locator('#pf-quiz-retry').click();
  assert.equal(await page.locator('.pf-opt[data-result]').count(), 0, `${label} retry resets`);
  assert.equal(await page.locator('#pf-quiz-retry').isVisible(), false, `${label} retry hidden after reset`);
  await page.locator('.pf-opt', { hasText: answer }).first().click();
  assert.match(await page.locator('.pf-quiz-feedback').innerText(), /Tepat/, `${label} correct feedback`);
  assert.equal(await page.locator('.pf-opt:disabled').count(), 3, `${label} options locked`);
}

async function checkGallery(page, label) {
  const track = page.locator('#pf-gallery-track');
  assert.equal(await track.locator('.pf-shot').count(), 4, `${label} gallery 4 shots`);
  const before = await track.evaluate(node => node.scrollLeft);
  await page.locator('[data-pf-gallery-next]').click();
  await page.waitForTimeout(500);
  const after = await track.evaluate(node => node.scrollLeft);
  assert.ok(after > before, `${label} gallery next scroll ${before} -> ${after}`);
  await page.locator('[data-pf-gallery-prev]').click();
  await page.waitForTimeout(500);
  const back = await track.evaluate(node => node.scrollLeft);
  assert.ok(back < after, `${label} gallery prev scroll ${after} -> ${back}`);
}

async function checkPhrase(page, label) {
  assert.equal(await page.locator('#insp-speak-btn').count(), 1, `${label} speak button`);
  await page.locator('#insp-speak-btn').click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('#insp-copy-phrase').count(), 1, `${label} copy button`);
  await page.locator('#insp-copy-phrase').click();
  await page.waitForTimeout(300);
  const copyLabel = (await page.locator('#insp-copy-phrase').innerText()).trim();
  assert.ok(copyLabel === 'Tersalin' || copyLabel === 'Gagal menyalin', `${label} copy label ${copyLabel}`);
  const savedBefore = await page.locator('#insp-save-phrase').getAttribute('aria-pressed');
  await page.locator('#insp-save-phrase').click();
  const savedAfter = await page.locator('#insp-save-phrase').getAttribute('aria-pressed');
  assert.notEqual(savedAfter, savedBefore, `${label} save toggles`);
  assert.equal((await page.locator('#insp-save-phrase').innerText()).trim(), savedAfter === 'true' ? 'Tersimpan' : 'Simpan', `${label} save label`);
  return savedAfter;
}

async function verifyViewportJapanPanel(page, width, label) {
  await openCountry(page, 'JPN');
  await page.locator('.pf-card[data-pf-state="ready"]').waitFor();
  await page.locator('.pf-title', { hasText: 'Jepang' }).waitFor();
  await checkCommon(page, width, label + ' JPN');
  const facts = (await page.locator('.pf-fact dd').allInnerTexts()).map(s => s.trim());
  assert.equal(facts[0], 'Tokyo', `${label} capital`);
  assert.equal(facts[1], 'Jepang', `${label} language`);
  assert.match(facts[2], /Yen/, `${label} currency`);
  assert.equal(facts[3], 'Asia Timur', `${label} region`);
  assert.equal(await page.locator('.pf-phrase-script').innerText(), 'すみません', `${label} phrase script`);
  assert.match(await page.locator('.pf-phrase-reading').innerText(), /Sumimasen/, `${label} phrase reading`);
  assert.match(await page.locator('.pf-phrase-note').innerText(), /sumimasen/i, `${label} phrase note`);
  assert.equal(await page.locator('.pf-lead').innerText().then(t => t.trim().length > 20), true, `${label} lead`);
  assert.equal(await page.locator('.pf-steps').getAttribute('data-mode'), 'mission', `${label} mission mode JPN`);
  assert.equal(await page.locator('.pf-step[data-pf-stage]').count(), 4, `${label} 4 mission stages`);
  assert.equal(await page.locator('.pf-neighbors [data-jump-neighbor]').count(), 3, `${label} 3 neighbors`);
  assert.equal(await page.locator('.pf-foot a[href="/profil/jepang"]').count(), 1, `${label} profile link`);
  assert.equal(await page.locator('#insp-open-desk').count(), 1, `${label} desk button`);
  assert.equal(await page.locator('#insp-play-country').count(), 0, `${label} no play button JPN`);
  assert.equal(await page.locator('.pf-caption-credit a').count() >= 1, true, `${label} hero credit links`);
  await checkTabs(page, label); await checkQuiz(page, label); await checkGallery(page, label);
  assert.equal(await checkPhrase(page, label), 'true', `${label} saved default false -> true`);
  await page.reload();
  await page.locator('#atlas-inspector .pf-card[data-pf-state="ready"]').waitFor();
  assert.equal(await page.locator('#insp-save-phrase').getAttribute('aria-pressed'), 'true', `${label} save persisted after reload`);
  assert.equal((await page.locator('#insp-save-phrase').innerText()).trim(), 'Tersimpan', `${label} saved label after reload`);
  await page.locator('#insp-save-phrase').click();
  assert.equal(await page.locator('#insp-save-phrase').getAttribute('aria-pressed'), 'false', `${label} unsave`);
  assert.equal(await page.locator('[data-pf-gallery-prev]').isDisabled(), true, `${label} gallery prev disabled at start`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(outDir, `${width}-jpn.png`), animations: 'disabled' });
  report.screenshots.push(`${width}-jpn.png`);
  if (width <= 900) {
    const toggle = page.locator('#pf-sheet-toggle');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true', `${label} toggle expanded half`);
    await toggle.click(); assert.equal(await page.locator('#atlas-inspector').getAttribute('data-sheet'), 'full', `${label} sheet full`);
    await toggle.click(); assert.equal(await page.locator('#atlas-inspector').getAttribute('data-sheet'), 'peek', `${label} sheet peek`);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false', `${label} peek aria-expanded false`);
    assert.equal(await page.locator('.pf-scroll').evaluate(node => node.inert), true, `${label} peek scroll inert`);
    await toggle.click(); assert.equal(await page.locator('#atlas-inspector').getAttribute('data-sheet'), 'half', `${label} peek to half`);
    await page.locator('#pf-sheet-close').click(); await page.locator('.mission-mini-dock').waitFor();
    assert.equal(await page.locator('.mission-mini-dock button').count(), 3, `${label} dock buttons`);
    await page.locator('#dock-quests').click();
    await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.view === 'quests');
    await page.locator('[data-view-panel="quests"] a[href="/profil/jepang"]').waitFor();
    await page.locator('#workspace-menu-open').click();
    await page.locator('#workspace-menu[open] [data-nav-view="atlas"]').click();
    await page.locator('#workspace-menu').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.view === 'atlas');
    await page.locator('.mission-mini-dock').waitFor();
  } else {
    await page.locator('.pf-title').click(); await page.keyboard.press('Escape'); await page.locator('.mission-mini-dock').waitFor();
    assert.equal(await page.locator('.mission-mini-dock button').count(), 3, `${label} dock buttons desktop`);
    await page.locator('#atlas-clean-view-btn').click(); await page.locator('#atlas-clean-exit-btn').waitFor();
    assert.equal(await page.locator('#atlas-inspector').isVisible(), false, `${label} clean view hides inspector`);
    await page.locator('#atlas-clean-exit-btn').click(); await page.locator('#atlas-clean-exit-btn').waitFor({ state: 'hidden' });
    await page.locator('.mission-mini-dock').waitFor();
  }
}

async function verifyViewportThailandPanel(page, width, label) {
  await openCountry(page, 'THA');
  await page.locator('.pf-title', { hasText: 'Thailand' }).waitFor();
  await checkCommon(page, width, label + ' THA');
  assert.equal(await page.locator('.pf-steps').getAttribute('data-mode'), 'basics', `${label} THA basics mode`);
  assert.equal(await page.locator('.pf-step[data-pf-topic]').count(), 4, `${label} THA 4 topics`);
  assert.equal(await page.locator('.pf-step[data-pf-stage]').count(), 0, `${label} THA no mission stages`);
  assert.equal(await page.locator('#insp-play-country').count(), 1, `${label} THA play button`);
  assert.equal(await page.locator('#insp-open-desk').count(), 0, `${label} THA no desk button`);
  assert.equal(await page.locator('.pf-foot a[href="/profil/thailand"]').count(), 1, `${label} THA profile link`);
  await page.locator('#pf-tab-budaya').click();
  assert.ok((await page.locator('#pf-panel-budaya').innerText()).trim().length > 30, `${label} THA budaya panel`);
  await page.locator('#pf-tab-tempat').click();
  assert.ok((await page.locator('.pf-loc').innerText()).length > 10, `${label} THA location row`);
  await page.evaluate(() => { const scroll = document.querySelector('.pf-scroll'); if (scroll) scroll.scrollTop = 0; document.querySelector('.pf-card')?.closest('#atlas-inspector')?.scrollIntoView?.({ block: 'nearest' }); });
  await page.waitForTimeout(120); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(outDir, `${width}-tha.png`), animations: 'disabled' });
  report.screenshots.push(`${width}-tha.png`);
  if (width === 1440 || width === 375) {
    await page.locator('.pf-step[data-pf-topic="budaya"]').click();
    await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.view === 'basics');
    await page.locator('#dashboard-basics [data-basics-state="ready"]').waitFor(); await page.waitForTimeout(150);
    const focused = await page.evaluate(() => document.activeElement?.id || '');
    assert.equal(focused, 'basics-budaya', `${label} topic focus ${focused}`);
    await page.goto(`${origin}/dashboard?tab=atlas&negara=THA`);
    await page.locator('#atlas-inspector .pf-card[data-pf-state="ready"]').waitFor();
  }
  const neighborId = await page.locator('[data-jump-neighbor]').first().getAttribute('data-jump-neighbor');
  await page.locator('[data-jump-neighbor]').first().click();
  await page.locator(`.pf-card[data-country="${neighborId}"][data-pf-state="ready"]`).waitFor({ timeout: 20000 });
}

async function verifyViewport(width, height) {
  const label = `${width}x${height}`;
  const { context, page, errors, failed } = await makePage(width, height);
  try {
    await login(page);
    await verifyViewportJapanPanel(page, width, label);
    await verifyViewportThailandPanel(page, width, label);
    assert.deepEqual(errors, [], `${label} console errors: ${errors.join(' | ')}`);
    const unexpectedFailed = failed.filter(item => !/ERR_ABORTED|net::ERR_FAILED/.test(item));
    assert.deepEqual(failed, [], `${label} failed requests: ${failed.join(' | ')}`);
    report.checks.push(`${label}: blok lengkap, tabs keyboard, kuis benar/salah/retry, galeri panah, salin/simpan frasa persist, tahap misi/dasar, tetangga, tanpa error console/request`);
    void unexpectedFailed;
  } finally {
    await context.close();
  }
}

async function verifyStates() {
  const { context, page, errors, failed } = await makePage(1440, 900);
  try {
    await login(page);

    // loading state via delayed data route
    await page.route('**/landing/profile/data/JPN.json', async route => {
      await new Promise(resolve => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.goto(`${origin}/dashboard?tab=atlas&negara=JPN`, { waitUntil: 'domcontentloaded' });
    await page.locator('#atlas-inspector .pf-card[data-pf-state="loading"]').waitFor({ timeout: 5000 });
    assert.equal(await page.locator('.pf-scroll').getAttribute('aria-busy'), 'true', 'loading aria-busy');
    assert.equal(await page.locator('.pf-rail').count(), 1, 'loading shell rail');
    assert.equal(await page.locator('.pf-title').innerText(), 'Jepang', 'loading title sync');
    const loadingShot = await page.screenshot({ path: join(outDir, 'state-loading.png'), animations: 'disabled' });
    assert.ok(loadingShot.length > 1000, 'loading screenshot');
    await page.locator('#atlas-inspector .pf-card[data-pf-state="ready"]').waitFor({ timeout: 10000 });
    await page.unroute('**/landing/profile/data/JPN.json');
    report.checks.push('state loading: skeleton + aria-busy + data sinkron judul tampil, lalu ready');

    // error state via abort both card + basics for KOR
    await page.route('**/landing/profile/data/KOR.json', route => route.abort());
    await page.route('**/landing/profile/basics/KOR.json', route => route.abort());
    await page.goto(`${origin}/dashboard?tab=atlas&negara=KOR`);
    await page.locator('#atlas-inspector .pf-card[data-pf-state="error"]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('.pf-error').count(), 1, 'error block');
    assert.equal(await page.locator('#pf-retry').isVisible(), true, 'retry visible');
    assert.equal(await page.locator('.pf-tabs').count(), 0, 'error replaces tabs');
    assert.equal(await page.locator('.pf-phrase').count(), 1, 'error keeps phrase');
    await page.screenshot({ path: join(outDir, 'state-error.png'), animations: 'disabled' });
    await page.unroute('**/landing/profile/data/KOR.json');
    await page.unroute('**/landing/profile/basics/KOR.json');
    await page.locator('#pf-retry').click();
    await page.locator('#atlas-inspector .pf-card[data-pf-state="ready"]').waitFor({ timeout: 20000 });
    report.checks.push('state error: blok error + #pf-retry memulihkan ke ready');

    // partial state via abort basics for IDN
    await page.route('**/landing/profile/basics/IDN.json', route => route.abort());
    await page.goto(`${origin}/dashboard?tab=atlas&negara=IDN`);
    await page.locator('#atlas-inspector .pf-card[data-pf-state="partial"]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('.pf-partial-note').isVisible(), true, 'partial note');
    assert.equal(await page.locator('.pf-gallery .pf-shot').count(), 4, 'partial keeps gallery');
    assert.equal(await page.locator('.pf-phrase').count(), 1, 'partial keeps phrase');
    assert.match(await page.locator('.pf-fact dd').nth(2).innerText(), /-/, 'partial currency dash');
    assert.equal(await page.locator('.pf-tabpanel .pf-error').count(), 3, 'partial tab error');
    await page.screenshot({ path: join(outDir, 'state-partial.png'), animations: 'disabled' });
    await page.unroute('**/landing/profile/basics/IDN.json');
    await page.locator('[data-pf-retry]').first().click();
    await page.locator('#atlas-inspector .pf-card[data-pf-state="ready"]').waitFor({ timeout: 20000 });
    report.checks.push('state partial: notice + data ada tetap tampil, retry memulihkan');

    // empty state for unknown id
    await page.goto(`${origin}/dashboard?tab=atlas&negara=ZZZ`);
    await page.locator('#atlas-inspector .pf-card[data-pf-state="empty"]').waitFor({ timeout: 20000 });
    assert.match(await page.locator('.pf-empty-title').innerText(), /tidak ditemukan/i, 'empty title');
    await page.locator('#pf-empty-search').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'global-search-input', 'empty search focuses search');
    await page.locator('#pf-empty-back').click();
    await page.locator('.mission-mini-dock').waitFor();
    report.checks.push('state empty: ID asing -> kartu empty + Cari negara fokus search + kembali ke peta');

    // card fails, basics ok -> partial with gallery retry
    await page.route('**/landing/profile/data/THA.json', route => route.abort());
    await page.goto(`${origin}/dashboard?tab=atlas&negara=THA`);
    await page.locator('#atlas-inspector .pf-card[data-pf-state="partial"]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('.pf-partial-note').isVisible(), true, 'partial cards note');
    assert.equal(await page.locator('.pf-tabpanel .pf-error').count(), 0, 'partial cards keeps tabs');
    await page.unroute('**/landing/profile/data/THA.json');
    await page.locator('[data-pf-retry]').first().click();
    await page.locator('#atlas-inspector .pf-card[data-pf-state="ready"]').waitFor({ timeout: 20000 });
    report.checks.push('state partial card gagal: tabs basics tetap tampil, retry memulihkan');

    const unexpectedErrors = errors.filter(message => !/Failed to load resource: net::ERR_FAILED/.test(message));
    assert.deepEqual(unexpectedErrors, [], 'state console errors: ' + unexpectedErrors.join(' | '));
    const expectedFailed = failed.filter(item => !/ERR_ABORTED|ERR_FAILED/.test(item));
    assert.deepEqual(expectedFailed, [], 'state failed requests: ' + expectedFailed.join(' | '));
    void expectedFailed;
  } finally {
    await context.close();
  }
}

try {
  for (const [width, height] of viewports) {
    await verifyViewport(width, height);
    process.stdout.write(`PASS viewport ${width} ${height}\n`);
  }
  await verifyStates();
  process.stdout.write('PASS states\n');
  report.status = 'PASS';
} catch (error) {
  report.status = 'FAILED';
  report.failure = error.stack;
  console.error('FAILED', error.stack);
} finally {
  await browser.close();
  await writeFile(join(outDir, 'verify-report.json'), JSON.stringify(report, null, 2) + '\n');
}
