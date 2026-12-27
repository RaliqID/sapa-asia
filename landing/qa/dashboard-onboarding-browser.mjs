import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { countrySlug } from '../profile/slug.mjs';

const [preview, output, ...requestedWidths] = process.argv.slice(2);
if (!preview || !output) {
  throw new Error('Usage: node dashboard-onboarding-browser.mjs PREVIEW_URL OUTPUT_DIR [375 768 1440]');
}

const origin = new URL(preview).origin;
const heights = new Map([[375, 812], [768, 1024], [1440, 900]]);
const widths = requestedWidths.length ? requestedWidths.map(Number) : [...heights.keys()];
for (const width of widths) assert.ok(heights.has(width), `Unexpected viewport width ${width}`);

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT
  ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href
  : 'playwright-core');
const catalogData = JSON.parse(await readFile(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8'));
const { countries } = catalogData;
const catalog = new Map(countries.map(country => [country.id, country]));
const catalogPath = '**/assets/geo/country-catalog.json';
const withoutWebGL = process.env.SAPA_DASHBOARD_NO_WEBGL === '1';
const malformedCatalog = process.env.SAPA_ONBOARDING_MALFORMED === '1';
const storageFailure = process.env.SAPA_ONBOARDING_STORAGE_FAILURE === '1';

const browser = await chromium.launch({
  args: withoutWebGL ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
await mkdir(output, { recursive: true });

function createOnboardingHelpers({ page, width, touch, report }) {
  const dialog = page.locator('#dashboard-onboarding'), activeDialog = page.locator('#dashboard-onboarding[open]');
  const chooseGuide = mode => dialog.locator(`[data-onboarding-guidance="${mode}"]`);
  const enter = dialog.locator('[data-onboarding-enter]'), retry = dialog.locator('[data-onboarding-retry]');
  const options = dialog.locator('[data-onboarding-country]'), search = dialog.locator('#onboarding-country-search');
  const profile = page.locator('#atlas-inspector'), profileDrawer = page.locator('#profile-drawer');
  const settings = page.locator('#dashboard-guidance-btn'), shell = page.locator('#app-shell');
  const homePrompt = page.locator('#app-shell[data-view="home"] #dashboard-home').getByRole('heading', { name: 'Pilih negara yang ingin kamu pelajari', exact: true });
  const activate = locator => touch ? locator.tap() : locator.click();
  const capture = async name => {
    await page.evaluate(() => document.fonts.ready);
    const fit = await page.evaluate(() => { const d = document.querySelector('#dashboard-onboarding[open]'); return (!d || d.scrollWidth <= d.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth + 1; });
    assert.ok(fit, `${name}: horizontal overflow`);
    const filename = `${width}-${name}.png`;
    await page.screenshot({ path: join(output, filename), animations: 'disabled' });
    report.screenshots.push(filename);
  };
  const auth = async (next = '/dashboard', logout = false) => {
    const url = new URL('/masuk', origin); url.searchParams.set('next', next); if (logout) url.searchParams.set('logout', '1');
    assert.equal((await page.goto(url.href)).status(), 200);
    await page.locator(`#auth-desk-stage[data-desk-render="${withoutWebGL ? 'poster' : 'ready'}"]`).waitFor({ timeout: 25000 });
    await page.waitForLoadState('networkidle');
  };
  const openFirst = async next => {
    await auth(next); let allowScript;
    if (width === 375) { const deferred = new Promise(resolve => { allowScript = resolve; }); await page.route('**/landing/dashboard-app.mjs', async route => { await deferred; await route.continue(); }, { times: 1 }); }
    try {
      await activate(page.locator('#demo-login-btn:enabled'));
      await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname), { waitUntil: 'commit' });
      if (allowScript) { await shell.waitFor({ state: 'attached' }); assert.equal(await shell.isVisible(), false, 'Dashboard flashes before onboarding can render'); }
    } finally { allowScript?.(); }
    await activeDialog.waitFor();
    assert.ok(await dialog.evaluate(node => node.matches(':modal') && node.contains(document.activeElement)));
    if (allowScript) report.checks.push('Aplikasi ditahan saat masuk. Dashboard tetap tersembunyi sebelum onboarding siap.');
  };
  const assertCountry = async country => {
    await page.waitForURL(url => url.searchParams.get('tab') === 'atlas' && url.searchParams.get('negara') === country.id);
    await profile.getByRole('heading', { name: country.name, exact: true }).waitFor();
    const link = profile.locator(`a[href="/profil/${countrySlug(country.name)}"]`); await link.waitFor();
    const res = await page.request.get(new URL(await link.getAttribute('href'), origin).href);
    assert.equal(res.status(), 200); assert.ok((await res.text()).includes(country.name), 'Profile does not identify the selected country');
  };
  const changeGuide = async mode => {
    await activate(page.locator('#studio-profile-btn')); await profileDrawer.waitFor(); await activate(settings); await activeDialog.waitFor();
    assert.ok(!await search.isVisible(), 'Changing guidance should not start country selection');
    await activate(chooseGuide(mode)); await activeDialog.waitFor({ state: 'hidden' });
    assert.ok(await settings.evaluate(node => node === document.activeElement), 'Settings did not restore focus');
  };
  return { dialog, activeDialog, chooseGuide, enter, retry, options, search, profile, settings, shell, homePrompt, activate, capture, auth, openFirst, assertCountry, changeGuide };
}

async function verifyOnboardingLocalAndStorage(page, h, report) {
  await h.auth('/dashboard?tab=atlas&negara=LKA', true);
  await h.activate(page.locator('#auth-switch-btn'));
  await page.locator('#reg-name').fill('Penguji Atlas'); await h.activate(page.locator('#reg-next-1'));
  await page.locator('#reg-email').fill('penguji-atlas@example.test'); await h.activate(page.locator('#reg-next-2'));
  await page.locator('#reg-password').fill('onboard-test-only'); await h.activate(page.locator('#panel-register button[type="submit"]'));
  await h.activeDialog.waitFor(); await page.keyboard.press('Escape'); await h.activeDialog.waitFor({ state: 'hidden' });
  await h.assertCountry(catalog.get('LKA')); await page.reload(); await h.assertCountry(catalog.get('LKA'));
  assert.equal(await h.activeDialog.count(), 0);
  report.checks.push('Akun lokal lain tetap ditanya. Escape meneruskan tujuan dalam tautan langsung dan setelan tersimpan setelah muat ulang.');
  if (!storageFailure) return;
  await page.evaluate(() => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('sapa-asia.dashboard.prefs.v1.')) throw new DOMException('Controlled preference storage failure', 'QuotaExceededError');
      return orig.call(this, key, value);
    };
  });
  await h.activate(page.locator('#studio-profile-btn')); await h.activate(h.settings); await h.activeDialog.waitFor();
  await h.activate(h.chooseGuide('guided')); await h.activeDialog.waitFor({ state: 'hidden' });
  const message = page.locator('#dashboard-guidance-save-status'); await message.waitFor();
  assert.match(await message.innerText(), /gagal menyimpan.*kunjungan berikutnya/i);
  assert.equal(await h.shell.getAttribute('data-guidance'), 'guided'); await h.capture('storage-limited');
  await page.reload(); await h.assertCountry(catalog.get('LKA'));
  assert.equal(await h.shell.getAttribute('data-guidance'), 'undecided');
  report.checks.push('Penyimpanan preferensi ditolak terkendali. Panduan berlaku untuk halaman saat ini dan UI menjelaskan saat belum tersimpan.');
}

async function runOnboardingFlow({ page, width, report, setCatalogFailure }, h) {
  const initialMode = width === 375 ? 'guided' : width === 768 ? 'independent' : 'undecided';
  const country = catalog.get(width === 375 ? 'MNG' : 'OMN');
  let allowCatalog;
  const deferredCatalog = new Promise(resolve => { allowCatalog = resolve; });
  if (width === 375) {
    await page.route(catalogPath, async route => { await deferredCatalog; await route.continue(); }, { times: 1 });
  } else if (width === 1440) {
    setCatalogFailure(true);
    if (malformedCatalog) {
      const items = countries.map(c => c.id === 'NPL' ? { ...c, name: null } : c);
      await page.route(catalogPath, route => route.fulfill({ json: { ...catalogData, countries: items } }), { times: 1 });
      report.controlledFailures.push({ status: 200, invalidCatalogField: 'NPL.name', value: null });
    } else {
      await page.route(catalogPath, route => route.fulfill({ status: 503, body: 'Controlled catalog outage' }), { times: 1 });
    }
  }
  await h.openFirst(); await h.capture('first-question');
  await h.chooseGuide('guided').focus(); await page.keyboard.press('Tab');
  assert.ok(await h.chooseGuide('independent').evaluate(node => node === document.activeElement));
  await page.keyboard.press('Shift+Tab'); assert.ok(await h.chooseGuide('guided').evaluate(node => node === document.activeElement));
  await h.chooseGuide(initialMode).focus(); await page.keyboard.press('Enter');
  assert.ok(await h.dialog.evaluate(node => node.contains(document.activeElement)), 'Focus escaped onboarding dialog');
  if (width === 375) {
    try {
      await h.dialog.getByText(/memuat.*(negara|tujuan)/i).waitFor();
      assert.ok(await h.enter.isEnabled(), 'Loading catalog must not block entry'); await h.capture('catalog-loading');
    } finally { allowCatalog(); }
    report.checks.push('Status memuat terlihat dan pintu masuk tersedia saat katalog tertahan.');
  } else if (width === 1440) {
    await h.retry.waitFor(); assert.ok(await h.enter.isEnabled(), 'Failed catalog must not block entry');
    await h.capture('catalog-error'); await h.activate(h.retry);
    report.checks.push(`${malformedCatalog ? 'Katalog 200 dengan nama Nepal tidak valid' : 'Katalog gagal terkendali 503'}. Tombol coba lagi memulihkan daftar dan masuk tanpa negara tetap tersedia.`);
  }
  await h.options.nth(47).waitFor();
  assert.deepEqual((await h.options.evaluateAll(els => els.map(el => el.dataset.onboardingCountry))).sort(), [...catalog.keys()].sort());
  assert.equal(await h.options.and(h.dialog.locator(':disabled')).count(), 0, 'Some country options are disabled');
  setCatalogFailure(false);
  await h.search.focus(); await page.keyboard.press('Tab');
  assert.ok(await h.dialog.locator('[data-onboarding-back]').evaluate(node => node === document.activeElement));
  await page.keyboard.press('Tab'); assert.ok(await h.enter.evaluate(node => node === document.activeElement), 'Skip must precede 48 options for keyboard users');
  await h.dialog.locator('#onboarding-heading').focus(); await h.capture('country-picker');
  await h.search.fill('negara-yang-tidak-ada');
  await h.dialog.getByText(/negara.*(tidak ditemukan|belum ditemukan)|tidak ada.*negara/i).waitFor();
  assert.equal(await h.options.count(), 0); assert.ok(await h.search.evaluate(node => node === document.activeElement), 'Typing lost the search focus');
  await h.search.fill(country.name); await h.dialog.locator(`[data-onboarding-country="${country.id}"]`).waitFor();
  assert.equal(await h.options.count(), 1); await h.capture('country-filter');
  report.checks.push('48 negara tampil dari katalog nyata, tanpa penguncian. Pencarian kosong dan hasil spesifik dapat digunakan.');
  await finishOnboardingAssertions({ page, width, initialMode, country, report }, h);
}

async function finishOnboardingAssertions({ page, width, initialMode, country, report }, h) {
  if (width === 1440) {
    await h.activate(h.enter); await h.activeDialog.waitFor({ state: 'hidden' }); await h.homePrompt.waitFor();
    assert.equal(new URL(page.url()).searchParams.has('negara'), false, 'Entering without a country changed the URL');
    await page.reload(); await h.homePrompt.waitFor(); assert.equal(await h.activeDialog.count(), 0);
    await h.capture('dashboard-without-country');
    await page.goto(`${origin}/dashboard?tab=atlas&negara=${country.id}`);
    await h.assertCountry(country); assert.equal(await h.activeDialog.count(), 0);
    report.checks.push('Masuk tanpa memilih negara, muat ulang, dan tautan tujuan langsung berikutnya tidak memaksa onboarding ulang.');
    await page.waitForLoadState('networkidle');
    await verifyOnboardingLocalAndStorage(page, h, report);
    return;
  }
  await h.activate(h.dialog.locator(`[data-onboarding-country="${country.id}"]`));
  await h.activeDialog.waitFor({ state: 'hidden' }); await h.assertCountry(country);
  await page.locator(`#atlas-stage[data-atlas-state="${withoutWebGL ? 'poster' : 'ready'}"]`).waitFor({ timeout: 25000 });
  const guide = h.profile.locator('#insp-nara-guidance');
  await guide.waitFor({ state: initialMode === 'guided' ? 'visible' : 'hidden' }); await h.capture('selected-country');
  if (initialMode === 'guided') { await guide.scrollIntoViewIfNeeded(); await h.capture('nara-guidance'); }
  await page.reload(); await h.assertCountry(country); assert.equal(await h.activeDialog.count(), 0);
  const newMode = initialMode === 'guided' ? 'independent' : 'guided';
  await h.changeGuide(newMode); await h.assertCountry(country);
  await guide.waitFor({ state: newMode === 'guided' ? 'visible' : 'hidden' });
  await page.reload(); await h.assertCountry(country); assert.equal(await h.activeDialog.count(), 0);
  await guide.waitFor({ state: newMode === 'guided' ? 'visible' : 'hidden' });
  report.checks.push('ISO3, judul, dan rute profil cocok. Pilihan bantuan Nara bisa diubah tanpa mengubah tujuan dan tetap tersimpan setelah muat ulang.');
}

async function verify(width) {
  const viewport = { width, height: heights.get(width) }, touch = width < 1000;
  const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const report = { viewport, origin, chromium: browser.version(), withoutWebGL, status: 'FAILED', checks: [], screenshots: [], errors: [], failedRequests: [], controlledFailures: [] };
  let catalogFailure = false;
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const entry = { source: 'console', message: message.text(), url: message.location().url };
    if (catalogFailure && entry.url.endsWith('/country-catalog.json') && entry.message.includes('503')) report.controlledFailures.push(entry);
    else if (withoutWebGL && entry.url.endsWith('/vendor/three.core.js') && /^THREE\.WebGLRenderer: (A WebGL context could not be created\.|Error creating WebGL context\.)/.test(entry.message)) report.controlledFailures.push(entry);
    else report.errors.push(entry);
  });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => {
    if (response.status() < 400) return;
    const entry = { url: response.url(), status: response.status() };
    if (catalogFailure && entry.url.endsWith('/country-catalog.json') && entry.status === 503) report.controlledFailures.push(entry);
    else report.failedRequests.push(entry);
  });
  const h = createOnboardingHelpers({ page, width, touch, report });
  try {
    await runOnboardingFlow({ page, width, report, setCatalogFailure: v => { catalogFailure = v; } }, h);
    await page.waitForLoadState('networkidle');
    assert.deepEqual(report.errors, [], 'Unexpected browser errors');
    assert.deepEqual(report.failedRequests, [], 'Unexpected failed requests');
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.message;
    await page.screenshot({ path: join(output, `${width}-failure.png`), animations: 'disabled' });
  } finally {
    await context.close();
  }
  await writeFile(join(output, `${width}-onboarding.json`), JSON.stringify(report, null, 2) + '\n');
  return report;
}

const results = [];
try {
  for (const width of widths) {
    const result = await verify(width);
    results.push(result);
    process.stdout.write(`${result.status} ${width}px${result.failure ? ': ' + result.failure : ''}\n`);
  }
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(results, null, 2) + '\n');
if (results.some(result => result.status !== 'PASS')) process.exitCode = 1;
