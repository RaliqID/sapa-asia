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

async function verify(width) {
  const viewport = { width, height: heights.get(width) };
  const touch = width < 1000;
  const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const report = {
    viewport, origin, chromium: browser.version(), withoutWebGL, status: 'FAILED',
    checks: [], screenshots: [], errors: [], failedRequests: [], controlledFailures: [],
  };

  let catalogFailure = false;
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const entry = { source: 'console', message: message.text(), url: message.location().url };
    if (catalogFailure && entry.url.endsWith('/country-catalog.json') && entry.message.includes('503')) {
      report.controlledFailures.push(entry);
    } else if (withoutWebGL && entry.url.endsWith('/vendor/three.core.js')
      && /^THREE\.WebGLRenderer: (A WebGL context could not be created\.|Error creating WebGL context\.)/.test(entry.message)) {
      report.controlledFailures.push(entry);
    } else report.errors.push(entry);
  });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => {
    if (response.status() < 400) return;
    const entry = { url: response.url(), status: response.status() };
    if (catalogFailure && entry.url.endsWith('/country-catalog.json') && entry.status === 503) {
      report.controlledFailures.push(entry);
    } else report.failedRequests.push(entry);
  });

  const dialog = page.locator('#dashboard-onboarding');
  const activeDialog = page.locator('#dashboard-onboarding[open]');
  const chooseGuide = mode => dialog.locator(`[data-onboarding-guidance="${mode}"]`);
  const enter = dialog.locator('[data-onboarding-enter]');
  const retry = dialog.locator('[data-onboarding-retry]');
  const options = dialog.locator('[data-onboarding-country]');
  const search = dialog.locator('#onboarding-country-search');
  const profile = page.locator('#atlas-inspector');
  const profileDrawer = page.locator('#profile-drawer');
  const settings = page.locator('#dashboard-guidance-btn');
  const shell = page.locator('#app-shell');
  const homePrompt = page.locator('#app-shell[data-view="home"] #dashboard-home')
    .getByRole('heading', { name: 'Pilih negara yang ingin kamu pelajari', exact: true });
  const activate = locator => touch ? locator.tap() : locator.click();

  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    const fit = await page.evaluate(() => {
      const dialog = document.querySelector('#dashboard-onboarding[open]');
      return (!dialog || dialog.scrollWidth <= dialog.clientWidth + 1)
        && document.documentElement.scrollWidth <= innerWidth + 1;
    });
    assert.ok(fit, `${name}: horizontal overflow`);
    const filename = `${width}-${name}.png`;
    await page.screenshot({ path: join(output, filename), animations: 'disabled' });
    report.screenshots.push(filename);
  }

  async function auth(next = '/dashboard', logout = false) {
    const url = new URL('/masuk', origin);
    url.searchParams.set('next', next);
    if (logout) url.searchParams.set('logout', '1');
    const response = await page.goto(url.href);
    assert.equal(response.status(), 200);
    const stage = withoutWebGL ? 'poster' : 'ready';
    await page.locator(`#auth-desk-stage[data-desk-render="${stage}"]`).waitFor({ timeout: 25000 });
    await page.waitForLoadState('networkidle');
  }

  async function openFirst(next) {
    await auth(next);
    let allowScript;
    if (width === 375) {
      const deferred = new Promise(resolve => { allowScript = resolve; });
      await page.route('**/landing/dashboard-app.mjs', async route => {
        await deferred;
        await route.continue();
      }, { times: 1 });
    }
    try {
      await activate(page.locator('#demo-login-btn:enabled'));
      await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname), { waitUntil: 'commit' });
      if (allowScript) {
        await shell.waitFor({ state: 'attached' });
        assert.equal(await shell.isVisible(), false, 'Dashboard flashes before onboarding can render');
      }
    } finally {
      allowScript?.();
    }
    await activeDialog.waitFor();
    assert.ok(await dialog.evaluate(node => node.matches(':modal') && node.contains(document.activeElement)));
    if (allowScript) report.checks.push('Aplikasi ditahan saat masuk. Dashboard tetap tersembunyi sebelum onboarding siap.');
  }

  async function assertFocusInDialog() {
    assert.ok(await dialog.evaluate(node => node.contains(document.activeElement)), 'Focus escaped onboarding dialog');
  }

  async function waitForOptions() {
    await options.nth(47).waitFor();
    const ids = await options.evaluateAll(elements => elements.map(element => element.dataset.onboardingCountry));
    assert.deepEqual(ids.sort(), [...catalog.keys()].sort());
    assert.equal(await options.and(dialog.locator(':disabled')).count(), 0, 'Some country options are disabled');
  }

  async function assertCountry(country) {
    await page.waitForURL(url => url.searchParams.get('tab') === 'atlas' && url.searchParams.get('negara') === country.id);
    await profile.getByRole('heading', { name: country.name, exact: true }).waitFor();
    const link = profile.locator(`a[href="/profil/${countrySlug(country.name)}"]`);
    await link.waitFor();
    const response = await page.request.get(new URL(await link.getAttribute('href'), origin).href);
    assert.equal(response.status(), 200);
    assert.ok((await response.text()).includes(country.name), 'Profile does not identify the selected country');
  }

  async function filterForCountry(country) {
    await search.fill('negara-yang-tidak-ada');
    await dialog.getByText(/negara.*(tidak ditemukan|belum ditemukan)|tidak ada.*negara/i).waitFor();
    assert.equal(await options.count(), 0);
    assert.ok(await search.evaluate(node => node === document.activeElement), 'Typing lost the search focus');
    await search.fill(country.name);
    await dialog.locator(`[data-onboarding-country="${country.id}"]`).waitFor();
    assert.equal(await options.count(), 1);
  }

  async function changeGuide(mode) {
    await activate(page.locator('#studio-profile-btn'));
    await profileDrawer.waitFor();
    await activate(settings);
    await activeDialog.waitFor();
    assert.ok(!await search.isVisible(), 'Changing guidance should not start country selection');
    await activate(chooseGuide(mode));
    await activeDialog.waitFor({ state: 'hidden' });
    assert.ok(await settings.evaluate(node => node === document.activeElement), 'Settings did not restore focus');
  }

  async function verifySeparateLocalAccount() {
    await auth('/dashboard?tab=atlas&negara=LKA', true);
    await activate(page.locator('#auth-switch-btn'));
    await page.locator('#reg-name').fill('Penguji Atlas');
    await activate(page.locator('#reg-next-1'));
    await page.locator('#reg-email').fill('penguji-atlas@example.test');
    await activate(page.locator('#reg-next-2'));
    await page.locator('#reg-password').fill('onboard-test-only');
    await activate(page.locator('#panel-register button[type="submit"]'));
    await activeDialog.waitFor();
    await page.keyboard.press('Escape');
    await activeDialog.waitFor({ state: 'hidden' });
    await assertCountry(catalog.get('LKA'));
    await page.reload();
    await assertCountry(catalog.get('LKA'));
    assert.equal(await activeDialog.count(), 0);
  }

  async function verifyStorageFailure() {
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key.startsWith('sapa-asia.dashboard.prefs.v1.')) {
          throw new DOMException('Controlled preference storage failure', 'QuotaExceededError');
        }
        return original.call(this, key, value);
      };
    });
    await activate(page.locator('#studio-profile-btn'));
    await activate(settings);
    await activeDialog.waitFor();
    await activate(chooseGuide('guided'));
    await activeDialog.waitFor({ state: 'hidden' });
    const message = page.locator('#dashboard-guidance-save-status');
    await message.waitFor();
    assert.match(await message.innerText(), /gagal menyimpan.*kunjungan berikutnya/i);
    assert.equal(await shell.getAttribute('data-guidance'), 'guided');
    await capture('storage-limited');
    await page.reload();
    await assertCountry(catalog.get('LKA'));
    assert.equal(await shell.getAttribute('data-guidance'), 'undecided');
    report.checks.push('Penyimpanan preferensi ditolak terkendali. Panduan berlaku untuk halaman saat ini dan UI menjelaskan saat belum tersimpan.');
  }

  try {
    const initialMode = width === 375 ? 'guided' : width === 768 ? 'independent' : 'undecided';
    const country = catalog.get(width === 375 ? 'MNG' : 'OMN');
    let allowCatalog;
    const deferredCatalog = new Promise(resolve => { allowCatalog = resolve; });
    if (width === 375) {
      await page.route(catalogPath, async route => {
        await deferredCatalog;
        await route.continue();
      }, { times: 1 });
    } else if (width === 1440) {
      catalogFailure = true;
      if (malformedCatalog) {
        const items = countries.map(country => country.id === 'NPL' ? { ...country, name: null } : country);
        await page.route(catalogPath, route => route.fulfill({
          json: { ...catalogData, countries: items },
        }), { times: 1 });
        report.controlledFailures.push({ status: 200, invalidCatalogField: 'NPL.name', value: null });
      } else {
        await page.route(catalogPath, route => route.fulfill({ status: 503, body: 'Controlled catalog outage' }), { times: 1 });
      }
    }

    await openFirst();
    await capture('first-question');
    await chooseGuide('guided').focus();
    await page.keyboard.press('Tab');
    assert.ok(await chooseGuide('independent').evaluate(node => node === document.activeElement));
    await page.keyboard.press('Shift+Tab');
    assert.ok(await chooseGuide('guided').evaluate(node => node === document.activeElement));
    await chooseGuide(initialMode).focus();
    await page.keyboard.press('Enter');
    await assertFocusInDialog();

    if (width === 375) {
      try {
        await dialog.getByText(/memuat.*(negara|tujuan)/i).waitFor();
        assert.ok(await enter.isEnabled(), 'Loading catalog must not block entry');
        await capture('catalog-loading');
      } finally {
        allowCatalog();
      }
      report.checks.push('Status memuat terlihat dan pintu masuk tersedia saat katalog tertahan.');
    } else if (width === 1440) {
      await retry.waitFor();
      assert.ok(await enter.isEnabled(), 'Failed catalog must not block entry');
      await capture('catalog-error');
      await activate(retry);
      report.checks.push(`${malformedCatalog ? 'Katalog 200 dengan nama Nepal tidak valid' : 'Katalog gagal terkendali 503'}. Tombol coba lagi memulihkan daftar dan masuk tanpa negara tetap tersedia.`);
    }

    await waitForOptions();
    catalogFailure = false;
    await search.focus();
    await page.keyboard.press('Tab');
    assert.ok(await dialog.locator('[data-onboarding-back]').evaluate(node => node === document.activeElement));
    await page.keyboard.press('Tab');
    assert.ok(await enter.evaluate(node => node === document.activeElement), 'Skip must precede 48 options for keyboard users');
    await dialog.locator('#onboarding-heading').focus();
    await capture('country-picker');
    await filterForCountry(country);
    await capture('country-filter');
    report.checks.push('48 negara tampil dari katalog nyata, tanpa penguncian. Pencarian kosong dan hasil spesifik dapat digunakan.');

    if (width === 1440) {
      await activate(enter);
      await activeDialog.waitFor({ state: 'hidden' });
      await homePrompt.waitFor();
      assert.equal(new URL(page.url()).searchParams.has('negara'), false, 'Entering without a country changed the URL');
      await page.reload();
      await homePrompt.waitFor();
      assert.equal(await activeDialog.count(), 0);
      await capture('dashboard-without-country');
      await page.goto(`${origin}/dashboard?tab=atlas&negara=${country.id}`);
      await assertCountry(country);
      assert.equal(await activeDialog.count(), 0);
      report.checks.push('Masuk tanpa memilih negara, muat ulang, dan tautan tujuan langsung berikutnya tidak memaksa onboarding ulang.');
    } else {
      await activate(dialog.locator(`[data-onboarding-country="${country.id}"]`));
      await activeDialog.waitFor({ state: 'hidden' });
      await assertCountry(country);
      await page.locator(`#atlas-stage[data-atlas-state="${withoutWebGL ? 'poster' : 'ready'}"]`).waitFor({ timeout: 25000 });
      const guide = profile.locator('#insp-nara-guidance');
      await guide.waitFor({ state: initialMode === 'guided' ? 'visible' : 'hidden' });
      await capture('selected-country');
      if (initialMode === 'guided') {
        await guide.scrollIntoViewIfNeeded();
        await capture('nara-guidance');
      }
      await page.reload();
      await assertCountry(country);
      assert.equal(await activeDialog.count(), 0);
      const newMode = initialMode === 'guided' ? 'independent' : 'guided';
      await changeGuide(newMode);
      await assertCountry(country);
      await guide.waitFor({ state: newMode === 'guided' ? 'visible' : 'hidden' });
      await page.reload();
      await assertCountry(country);
      assert.equal(await activeDialog.count(), 0);
      await guide.waitFor({ state: newMode === 'guided' ? 'visible' : 'hidden' });
      report.checks.push('ISO3, judul, dan rute profil cocok. Pilihan bantuan Nara bisa diubah tanpa mengubah tujuan dan tetap tersimpan setelah muat ulang.');
    }

    if (width === 1440) {
      await page.waitForLoadState('networkidle');
      await verifySeparateLocalAccount();
      report.checks.push('Akun lokal lain tetap ditanya. Escape meneruskan tujuan dalam tautan langsung dan setelan tersimpan setelah muat ulang.');
      if (storageFailure) await verifyStorageFailure();
    }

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
    console.log(`${result.status} ${width}px${result.failure ? ': ' + result.failure : ''}`);
  }
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(results, null, 2) + '\n');
if (results.some(result => result.status !== 'PASS')) process.exitCode = 1;
