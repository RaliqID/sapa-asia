import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { countrySlug } from '../profile/slug.mjs';

const [preview, output, ...requestedWidths] = process.argv.slice(2);
if (!preview || !output) throw new Error('Usage: node dashboard-basics-browser.mjs URL OUTPUT [375 768 1440]');
const origin = new URL(preview).origin;
const heights = new Map([[375, 812], [768, 1024], [1440, 900]]);
const widths = requestedWidths.length ? requestedWidths.map(Number) : [...heights.keys()];
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT
  ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href
  : 'playwright-core');
const catalogue = JSON.parse(await readFile(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8'));
const countries = new Map(catalogue.countries.map(country => [country.id, country]));
const topics = ['geografi', 'tempat', 'budaya', 'frasa'];
const fallback = process.env.SAPA_DASHBOARD_NO_WEBGL === '1';
const browser = await chromium.launch({
  args: fallback ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
await mkdir(output, { recursive: true });

async function readAll(page, root) {
  for (const country of countries.values()) {
    const response = await page.goto(`${origin}/dashboard?tab=basics&negara=${country.id}`, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    await root.locator('[data-basics-state="ready"]').waitFor();
    await root.getByRole('heading', { level: 1, name: country.name, exact: true }).waitFor();
    const headings = await root.locator('[data-basics-section] h2').allTextContents();
    assert.equal(headings.length, 4, country.id);
    for (const heading of headings) assert.ok(heading.trim(), country.id);
    assert.equal(await root.locator('.basics-source a[href^="https://"]').count(), 4, country.id);
    assert.equal(await root.locator('.basics-phrase').count(), 1, country.id);
    assert.equal(await root.getByRole('link', { name: 'Profil lengkap', exact: true }).first().getAttribute('href'),
      `/profil/${countrySlug(country.name)}`, country.id);
    await root.locator('.basics-photo--hero img').evaluate(image => image.decode());
    await page.waitForLoadState('networkidle');
  }
  return countries.size;
}

async function verifyBasicsReadingFlow({ page, root, inspector, width, id, name, viewport, report, activate, capture, setIntentionalFailure }) {
  const xp = page.locator('#topbar-xp-value');
  const xpBefore = await xp.textContent();
  if (width === 375 && !fallback) {
    let releasePackage;
    const held = new Promise(resolve => { releasePackage = resolve; });
    await page.route('**/landing/profile/basics/MNG.json', async route => { await held; await route.fulfill({ status: 503, body: 'Unavailable' }); }, { times: 1 });
    setIntentionalFailure(true);
    try {
      await activate(inspector.getByRole('button', { name: 'Baca Dasar', exact: true }));
      await root.locator('[data-basics-state="loading"]').waitFor();
      await capture('loading');
    } finally { releasePackage(); }
    await root.locator('[data-basics-state="error"]').waitFor();
    await capture('error');
    await activate(root.getByRole('button', { name: 'Coba lagi', exact: true }));
    await root.locator('[data-basics-state="ready"]').waitFor();
    setIntentionalFailure(false);
    report.checks.push('Bacaan tertahan tampil memuat. HTTP 503 menampilkan error. Coba lagi memuat paket asli.');
  } else {
    await activate(inspector.getByRole('button', { name: 'Baca Dasar', exact: true }));
  }
  await root.locator('[data-basics-state="ready"]').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'basics');
  assert.equal(new URL(page.url()).searchParams.get('negara'), id);
  await root.getByRole('heading', { level: 1, name, exact: true }).waitFor();
  assert.equal(await root.locator('.basics-nara').count(), width === 375 ? 1 : 0);
  await root.locator('.basics-photo--hero img').evaluate(image => image.decode());
  await capture('bacaan');
  for (const topic of topics) {
    const jump = root.locator(`[data-basics-jump="${topic}"]`);
    await jump.focus(); await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), `basics-${topic}`);
    const focus = await root.locator(`#basics-${topic}`).boundingBox();
    assert.ok(focus && focus.y >= 0 && focus.y < viewport.height, topic);
  }
  await capture('frasa');
  assert.equal(await xp.textContent(), xpBefore);
  await page.reload();
  await root.locator('[data-basics-state="ready"]').waitFor();
  await activate(root.getByRole('button', { name: 'Kembali ke Atlas', exact: true }).last());
  await inspector.getByRole('heading', { name, exact: true }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('negara'), id);
  assert.equal(new URL(page.url()).searchParams.get('tab'), 'atlas');
  await page.waitForFunction(() => document.activeElement?.id === 'insp-read-basics');
  assert.equal(await xp.textContent(), xpBefore);
  await page.waitForLoadState('networkidle');
  report.checks.push('Pilihan negara membuka bacaan yang tepat, empat topik menerima fokus, reload dan kembali mempertahankan negara, XP tetap.');
}

async function verifyBasicsPartialAndCoverage({ page, root, id, report, activate, capture }) {
  await page.route('**/landing/profile/basics/LKA.json', async route => {
    const response = await route.fetch();
    const data = await response.json();
    data.complete = false;
    data.subjects = data.subjects.filter(topic => topic.id !== 'frasa');
    await route.fulfill({ response, json: data });
  }, { times: 1 });
  await page.goto(`${origin}/dashboard?tab=basics&negara=${id}`);
  await root.locator('[data-basics-state="partial"]').waitFor();
  assert.equal(await root.locator('[data-basics-section]').count(), 3);
  await capture('parsial');
  await page.waitForLoadState('networkidle');
  await page.route('**/landing/profile/basics/LKA.json', async route => {
    const response = await route.fetch();
    const data = await response.json();
    assert.equal(data.complete, true);
    data.photo = null;
    data.subjects.find(topic => topic.id === 'frasa').phrase = null;
    data.profileHref = '/profil/oman';
    await route.fulfill({ response, json: data });
  }, { times: 1 });
  await page.goto(`${origin}/dashboard?tab=basics&negara=${id}`);
  await root.locator('[data-basics-state="partial"]').waitFor();
  assert.equal(await root.locator('[data-basics-section]').count(), 4);
  assert.equal(await root.getByRole('link', { name: 'Profil lengkap', exact: true }).first().getAttribute('href'), '/profil/sri-lanka');
  await activate(root.getByRole('button', { name: 'Coba lagi', exact: true }));
  await root.locator('[data-basics-state="ready"]').waitFor();
  await page.waitForLoadState('networkidle');
  report.browserCoverage = await readAll(page, root);
  report.checks.push('Paket parsial diberi label meski klaim lengkap dikirim. Tautan salah diganti dengan profil negara yang tepat, dan Coba lagi memulihkan isi.');
  report.checks.push('Semua 48 negara dibaca dalam browser, dengan empat rujukan, frasa, foto, dan profil yang sesuai.');
  await page.goto(`${origin}/dashboard?tab=basics`);
  await root.locator('[data-basics-state="empty"]').waitFor();
  await capture('tanpa-negara');
  report.checks.push('Tanpa pilihan negara, pengguna ditawari jalan kembali ke Atlas.');
}

async function verify(width) {
  assert.ok(heights.has(width), `Unsupported viewport ${width}`);
  const id = width === 375 ? 'MNG' : width === 768 ? 'OMN' : 'LKA';
  const { name } = countries.get(id);
  const viewport = { width, height: heights.get(width) };
  const touch = width < 1000;
  const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const root = page.locator('#dashboard-basics');
  const report = { viewport, country: id, origin, chromium: browser.version(), fallback, status: 'FAILED',
    browserCoverage: 0, checks: [], screenshots: [], errors: [], failedRequests: [], controlledFailures: [] };
  let intentionalFailure = false;
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('console', message => {
    if (message.type() !== 'error') return;
    const url = message.location().url, error = message.text();
    if ((intentionalFailure && url.endsWith('/MNG.json') && error.includes('503'))
      || (fallback && url.endsWith('/vendor/three.core.js') && error.startsWith('THREE.WebGLRenderer:'))) {
      report.controlledFailures.push({ url, error });
    } else report.errors.push({ url, error });
  });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => {
    if (response.status() < 400) return;
    const item = { url: response.url(), status: response.status() };
    if (intentionalFailure && item.url.endsWith('/MNG.json') && item.status === 503) report.controlledFailures.push(item);
    else report.failedRequests.push(item);
  });
  const activate = locator => touch ? locator.tap() : locator.click();
  page.setDefaultTimeout(12000);
  const capture = async label => {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${label}: overflow`);
    const file = `${width}-${label}.png`;
    await page.screenshot({ path: join(output, file), animations: 'disabled' });
    report.screenshots.push(file);
  };

  try {
    await page.goto(origin + '/dashboard');
    await page.locator(`#auth-desk-stage[data-desk-render="${fallback ? 'poster' : 'ready'}"]`).waitFor({ timeout: 25000 });
    await page.waitForLoadState('networkidle');
    await activate(page.locator('#demo-login-btn:enabled'));
    const onboarding = page.locator('#dashboard-onboarding[open]');
    await activate(onboarding.locator(`[data-onboarding-guidance="${width === 375 ? 'guided' : 'independent'}"]`));
    await activate(onboarding.locator(`[data-onboarding-country="${id}"]`));
    const inspector = page.locator('#atlas-inspector');
    await inspector.getByRole('heading', { name, exact: true }).waitFor();
    await page.locator(`#atlas-stage[data-atlas-state="${fallback ? 'poster' : 'ready'}"]`).waitFor({ timeout: 25000 });
    await page.waitForLoadState('networkidle');
    await verifyBasicsReadingFlow({ page, root, inspector, width, id, name, viewport, report, activate, capture, setIntentionalFailure: v => { intentionalFailure = v; } });
    if (width === 1440 && !fallback) await verifyBasicsPartialAndCoverage({ page, root, id, report, activate, capture });
    await page.waitForLoadState('networkidle');
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.failedRequests, []);
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.message;
    await page.screenshot({ path: join(output, `${width}-failure.png`), animations: 'disabled' });
  } finally {
    await context.close();
  }
  await writeFile(join(output, `${width}-basics.json`), JSON.stringify(report, null, 2) + '\n');
  process.stdout.write(`${report.status} ${width} ${report.failure ?? ''}\n`);
  return report;
}

const matrix = [];
try {
  for (const width of widths) matrix.push(await verify(width));
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(matrix, null, 2) + '\n');
if (matrix.some(result => result.status !== 'PASS')) process.exitCode = 1;
