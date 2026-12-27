import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, widthArg = '1440', mode = 'normal'] = process.argv.slice(2);
if (!base || !output) throw new Error('Usage: node journey-browser.mjs LANDING_URL EVIDENCE_DIR [WIDTH] [normal|reduced|webgl-disabled|asset-failure|loading]');
const width = Number(widthArg);
const viewport = { width, height: ({ 375: 812, 768: 1024, 1440: 900 })[width] ?? 900 };
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const flags = mode === 'webgl-disabled' ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: flags });
const touch = width <= 768;
const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
page.setDefaultTimeout(20000);
const report = {
  base, mode, viewport, touchEmulation: touch, browser: browser.version(), tested: new Date().toISOString(),
  checks: [], console: [], pageErrors: [], failedRequests: [], badResponses: [],
};
page.on('console', message => {
  if (['error', 'warning'].includes(message.type())) report.console.push({ type: message.type(), text: message.text() });
});
page.on('pageerror', error => report.pageErrors.push(String(error)));
page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure() }));
page.on('response', response => {
  if (response.status() >= 400) report.badResponses.push({ url: response.url(), status: response.status() });
});
const stage = page.locator('#world-stage');
const search = page.getByRole('button', { name: 'Cari negara', exact: true });
const input = page.getByRole('searchbox', { name: 'Nama negara' });
const searchStatus = page.locator('#world-country-status');
const desk = page.locator('#expedition-scene');
const panel = page.locator('#country-preview');

function record(step, evidence) {
  report.checks.push({ step, evidence });
  process.stdout.write(`${step} ${evidence ?? ''}\n`);
}

async function shot(name) {
  const file = widthArg + '-' + mode + '-' + name + '.png';
  await page.screenshot({ path: join(output, file), timeout: 45000 });
  return file;
}

async function activate(locator) {
  if (touch) await locator.tap();
  else await locator.click();
}

async function expectText(locator, pattern) {
  await locator.filter({ hasText: pattern }).waitFor({ state: 'visible' });
  assert.match(await locator.innerText(), pattern);
}

async function openSearchByKeyboard() {
  await search.focus();
  await page.keyboard.press('Enter');
  await input.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.activeElement.id === 'world-country-input');
}

async function checkSearch() {
  await openSearchByKeyboard();
  await expectText(searchStatus, /48 negara ditemukan/);
  await input.fill('zzzz negara tidak dikenal');
  await expectText(searchStatus, /Negara tidak ditemukan/);
  assert.equal(await page.locator('#world-country-results [data-country-id]').count(), 0);
  record('keyboard search empty state', await shot('search-empty'));
  await input.fill('Singapura');
  const result = page.locator('#world-country-results [data-country-id="SGP"]');
  await expectText(result, /Singapura/);
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => document.activeElement.dataset.countryId === 'SGP');
  const [response] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === '/landing/profile/data/SGP.json'),
    page.keyboard.press('Enter'),
  ]);
  await expectText(page.locator('#country-preview-name'), /^Singapura$/);
  assert.equal(response.status(), 200);
  const card = await response.json();
  assert.equal(card.id, 'SGP');
  const summary = page.locator('#country-preview-summary');
  await summary.waitFor({ state: 'visible' });
  assert.equal(await summary.innerText(), card.summary);
  await page.locator('#country-preview-photo img').waitFor({ state: 'visible' });
  assert.equal(new URL(page.url()).searchParams.get('negara'), 'SGP');
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement.hasAttribute('data-country-open'));
  record('keyboard search loads the SGP preview and restores originating control', true);
}

async function checkDesk(expected) {
  await activate(page.getByRole('link', { name: 'Perjalanan', exact: true }));
  await desk.scrollIntoViewIfNeeded();
  await page.waitForFunction(expected => document.getElementById('expedition-scene').dataset.deskRender === expected, expected);
  const showcase = await desk.evaluate(host => {
    const image = document.getElementById('expedition-poster');
    return {
      render: host.dataset.deskRender, triangles: Number(host.dataset.deskTriangles || 0),
      posterLoaded: image.complete && image.naturalWidth > 0,
    };
  });
  if (expected === 'ready') assert.ok(showcase.triangles > 0);
  else {
    const poster = page.locator('#expedition-poster');
    await page.waitForFunction(() => document.getElementById('expedition-poster').naturalWidth > 0);
    assert.ok(await poster.isVisible());
    showcase.posterLoaded = true;
  }
  const card = id => page.locator(`.expedition-card[for="desk-${id}"]`);
  const keyboard = mode === 'reduced' || mode === 'webgl-disabled';

  await activate(card('journal'));
  await expectText(page.locator('#journal-place-page'), /Asakusa, Tokyo/);
  await activate(page.locator('label[for="journal-culture"]'));
  await expectText(page.locator('#journal-culture-page'), /Sebelum meminta tolong/);
  await activate(page.locator('label[for="journal-phrase"]'));
  await expectText(page.locator('#journal-phrase-page'), /Sumimasen/);
  assert.equal(await page.locator('#journal-place-page').isVisible(), false);
  record('journal opens and changes Tempat/Budaya/Frasa', { ...showcase, screenshot: await shot('journey-journal') });

  if (keyboard) await page.locator('#desk-journal').focus();
  for (const [id, title] of [['training', /Latihan frasa/], ['dialogue', /Mampir ke toko/], ['mission', /Rute Nara/]]) {
    if (keyboard) await page.keyboard.press('ArrowRight');
    else await activate(card(id));
    assert.equal(await page.locator(`#desk-${id}`).isChecked(), true);
    const content = await page.locator(`#desk-${id}`).getAttribute('aria-controls');
    await expectText(page.locator(`#${content} h3`), title);
  }
  record('three next expedition cards open Latihan, Dialog, and Peta Misi', true);
  await expectText(page.locator('#desk-route-title'), /Rute Nara/);
  const target = page.locator('.mission-target');
  const marker = async () => target.evaluate(node => ({
    fill: getComputedStyle(node, '::after').backgroundColor,
    current: node.getAttribute('aria-current'),
  }));
  const initialMarker = await marker();
  await activate(page.locator('.nara-example label').filter({ has: page.locator('[value="langsung"]') }));
  const direct = page.locator('.nara-reply-direct');
  await expectText(direct, /Coba sapa/);
  assert.equal(await page.locator('.nara-reply-greeting').isVisible(), false);
  const directMarker = await marker();
  await activate(page.locator('.nara-example label').filter({ has: page.locator('[value="sapaan"]') }));
  const greeting = page.locator('.nara-reply-greeting');
  await expectText(greeting, /bisa lanjut ke stasiun/);
  assert.equal(await direct.isVisible(), false);
  const greetingMarker = await marker();
  assert.notDeepEqual(greetingMarker, directMarker);
  record('mission answer changes visible response and destination marker', {
    initialMarker, directMarker, greetingMarker, screenshot: await shot('journey-mission'),
  });

  if (keyboard) {
    await page.locator('#desk-mission').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#desk-passport').isChecked(), true);
  } else await activate(card('passport'));
  await expectText(page.locator('#desk-stamp-title'), /Paspor ekspedisi/);
  const summary = page.getByText('Buka contoh stempel', { exact: true });
  if (keyboard) {
    await summary.focus();
    await page.keyboard.press('Enter');
  } else await activate(summary);
  assert.equal(await page.locator('.passport-example').evaluate(details => details.open), true);
  assert.deepEqual((await page.locator('.passport-xp dd').allInnerTexts()), ['20 XP', '25 XP', '20 XP', '35 XP']);
  await expectText(page.locator('.passport-stamp'), /Contoh stempel/);
  await expectText(page.locator('.journey-note'), /^Contoh ekspedisi · Jepang$/i);
  record('passport example opens and lists all four XP stages', await shot('journey-passport'));
}

async function checkTour() {
  await stage.locator('#world-canvas').waitFor();
  const tour = page.locator('#nara-tour');
  const land = await page.evaluate(async () => {
    const atlas = document.getElementById('world-canvas');
    const rect = atlas.getBoundingClientRect();
    const probe = document.createElement('canvas');
    Object.assign(probe.style, {
      width: atlas.clientWidth + 'px', height: atlas.clientHeight + 'px',
      position: 'fixed', top: rect.top + 'px', left: rect.left + 'px',
      opacity: 0, pointerEvents: 'none',
    });
    document.body.append(probe);
    const { mountWorld } = await import('/landing/world-scene.mjs');
    const scene = await mountWorld(probe);
    try {
      const point = scene.projectCountryPoint(78.9, 22.5);
      if (!point || document.elementFromPoint(point.x, point.y)?.id !== 'world-canvas') return null;
      return point;
    } finally {
      await scene.countriesReady;
      scene.destroy();
      probe.remove();
    }
  });
  assert.ok(land, 'Could not project a point on India in panorama');
  assert.equal(await tour.isVisible(), false);
  if (touch) await page.touchscreen.tap(8, 140);
  else await page.mouse.click(8, 140);
  assert.equal(await tour.isVisible(), false);
  if (touch) await page.touchscreen.tap(land.x, land.y);
  else await page.mouse.click(land.x, land.y);
  await expectText(page.locator('#nara-title'), /Cari negara/);
  const next = page.locator('#nara-next');
  await page.waitForFunction(() => document.activeElement.id === 'nara-next');
  const screenshot = await shot('nara-tour');
  await activate(next);
  await expectText(page.locator('#nara-title'), /profil negara/);
  await activate(next);
  await expectText(page.locator('#nara-title'), /Pos Ekspedisi/);
  await expectText(next, /^Oke$/);
  await activate(next);
  await tour.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement.id === 'world-canvas');
  assert.equal(await page.evaluate(() => localStorage.getItem('sapa-asia:nara-tour:v1')), 'complete');
  await page.reload();
  await page.waitForFunction(() => document.getElementById('world-stage').dataset.worldState === 'ready');
  if (touch) await page.touchscreen.tap(land.x, land.y);
  else await page.mouse.click(land.x, land.y);
  assert.equal(await tour.isVisible(), false);
  record('Nara land-only tour, Oke, focus restore, reload persistence', { land, screenshot });
}

try {
  if (mode === 'loading') {
    let resumeCatalog;
    const catalogBlocked = new Promise(resolve => { resumeCatalog = resolve; });
    let resumeRelief;
    const reliefBlocked = new Promise(resolve => { resumeRelief = resolve; });
    await page.route('**/country-catalog.json', async route => {
      await catalogBlocked;
      await route.continue();
    });
    await page.route('**/asia-landcover.jpg', async route => {
      await reliefBlocked;
      await route.continue();
    });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await expectText(page.locator('#world-status'), /Menyiapkan benua 3D/);
    assert.equal(await stage.getAttribute('aria-busy'), 'true');
    record('atlas loading while relief texture is delayed', await shot('atlas-loading'));
    await openSearchByKeyboard();
    await expectText(searchStatus, /Memuat katalog negara/);
    record('search loading while catalog is delayed', await shot('search-loading'));
    resumeCatalog();
    await expectText(searchStatus, /48 negara ditemukan/);
    await page.keyboard.press('Escape');
    resumeRelief();
    await page.waitForFunction(() => document.getElementById('world-stage').dataset.worldState === 'ready');
    record('loading resolves to real 48 countries and ready WebGL', true);
  } else {
    if (mode === 'asset-failure') {
      await page.route('**/asia-landcover.jpg', route => route.abort('failed'));
      await page.route('**/country-catalog.json', route => route.abort('failed'));
    }
    const response = await page.goto(base);
    assert.equal(response.status(), 200);
    if (mode === 'webgl-disabled' || mode === 'asset-failure') {
      await page.waitForFunction(() => document.getElementById('world-stage').dataset.worldState === 'poster');
      await expectText(page.locator('#world-status'), /Tampilan 3D tidak tersedia/);
      assert.equal(await page.locator('#world-canvas').isVisible(), false);
      assert.ok(await page.locator('#world-poster').evaluate(node => node.complete && node.naturalWidth > 0));
      record('loading failure leaves usable panorama poster', await shot('atlas-poster'));
    } else {
      await page.waitForFunction(() => document.getElementById('world-stage').dataset.worldState === 'ready');
    }

    if (mode === 'asset-failure') {
      await openSearchByKeyboard();
      await expectText(searchStatus, /Katalog belum tersedia/);
      record('catalog failure has recovery status', await shot('search-error'));
      await page.keyboard.press('Escape');
      await page.unroute('**/country-catalog.json');
    }

    if (mode === 'normal') await checkTour();
    if (mode === 'reduced') {
      assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
      await page.waitForFunction(() => document.getElementById('world-canvas').dataset.worldProgress === '0.0000');
      const canvas = page.locator('#world-canvas');
      await canvas.evaluate(node => {
        const frames = new Set([node.dataset.worldProgress]);
        node.qaObservedProgress = frames;
        new MutationObserver(() => frames.add(node.dataset.worldProgress))
          .observe(node, { attributes: true, attributeFilter: ['data-world-progress'] });
      });
      await activate(page.getByRole('link', { name: 'Susuri daratan' }));
      await page.waitForFunction(() => document.getElementById('world-canvas').dataset.worldProgress === '0.6500');
      await activate(page.getByRole('link', { name: 'Atlas', exact: true }));
      await page.waitForFunction(() => document.getElementById('world-canvas').dataset.worldProgress === '1.0000');
      const frames = await canvas.evaluate(node => [...node.qaObservedProgress]);
      assert.deepEqual(frames, ['0.0000', '0.6500', '1.0000']);
      record('reduced motion shows only the three chapter camera stops', frames);
    }

    await checkSearch();
    await checkDesk(mode === 'webgl-disabled' ? 'poster' : 'ready');
    const overflows = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
    }));
    assert.equal(overflows.scrollWidth, overflows.viewport);
    record('no horizontal overflow in expedition', overflows);

    if (mode === 'normal') {
      const profile = await page.goto(new URL('/profil/afganistan', base).href);
      assert.equal(profile.status(), 200);
      await expectText(page.getByRole('heading', { level: 1 }), /^Afganistan$/);
      assert.equal(await page.locator('[data-profile-status]').getAttribute('data-profile-status'), 'complete');
      const photos = page.locator('figure[data-profile-photo] img');
      assert.equal(await photos.count(), 4);
      const sources = new Set();
      for (const photo of await photos.all()) {
        await photo.scrollIntoViewIfNeeded();
        sources.add(await photo.evaluate(async image => {
          await image.decode();
          return image.currentSrc;
        }));
      }
      assert.equal(sources.size, 4);
      await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded();
      record('complete Afghanistan profile loads four distinct photographs', await shot('profile-complete'));
    }
  }
  assert.equal(report.pageErrors.length, 0);
  if (mode === 'normal' || mode === 'reduced' || mode === 'loading') {
    assert.deepEqual(report.console.filter(entry => entry.type === 'error'), []);
    assert.deepEqual(report.failedRequests, []);
    assert.deepEqual(report.badResponses, []);
  }
} catch (error) {
  report.failure = String(error.stack);
  console.error(error);
  process.exitCode = 1;
  if (!page.isClosed()) await shot('failure');
} finally {
  await writeFile(join(output, widthArg + '-' + mode + '-journey.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
