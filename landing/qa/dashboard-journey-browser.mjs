import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, ...widthArgs] = process.argv.slice(2);
if (!base || !output) {
  throw new Error('Usage: node dashboard-journey-browser.mjs PREVIEW_URL OUTPUT_DIR [375 768 1440]');
}

const origin = new URL(base).origin;
const sizes = new Map([[375, 812], [768, 1024], [1440, 900]]);
const widths = widthArgs.length ? widthArgs.map(Number) : [...sizes.keys()];
const withoutWebGL = process.env.SAPA_DASHBOARD_NO_WEBGL === '1';
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT
  ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href
  : 'playwright-core');
const catalog = JSON.parse(await readFile(new URL('../../assets/geo/country-catalog.json', import.meta.url)));
const countries = new Map(catalog.countries.map(country => [country.id, country]));
const mongolia = countries.get('MNG');
const kazakhstan = countries.get('KAZ');
for (const width of widths) assert.ok(sizes.has(width), `Unsupported width: ${width}`);

const browser = await chromium.launch({
  args: withoutWebGL ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
await mkdir(output, { recursive: true });

function photographForRound(card) {
  return card.photos.find(photo => photo !== card.photos[0] && photo.chapter === 'tempat') ?? card.photos[1];
}

async function pointOnMap(canvas, country) {
  return canvas.evaluate(async (node, country) => {
    const { mountWorld } = await import('/landing/world-scene.mjs');
    const rect = node.getBoundingClientRect();
    const probe = document.createElement('canvas');
    Object.assign(probe.style, {
      position: 'fixed', left: rect.left + 'px', top: rect.top + 'px',
      width: node.clientWidth + 'px', height: node.clientHeight + 'px',
      opacity: '0', pointerEvents: 'none',
    });
    document.body.append(probe);
    const scene = await mountWorld(probe, { mutePlane: true, interactiveOrbit: true });
    try {
      scene.setProgress(1);
      if (!await scene.countriesReady) throw new Error('Atlas probe failed to load geometry');
      const point = scene.projectCountryPoint(...country.labelCoordinates);
      return point && {
        ...point, country: scene.pickCountry(point.x, point.y),
        target: document.elementFromPoint(point.x, point.y)?.id,
      };
    } finally {
      scene.destroy();
      probe.remove();
    }
  }, country);
}

function createJourneyHelpers({ page, width, touch, input, report }) {
  const activate = locator => touch ? locator.tap() : locator.click();
  const atlas = page.locator('#atlas-stage'), canvas = page.locator('#atlas-canvas'), inspector = page.locator('#atlas-inspector');
  const play = inspector.locator('#insp-play-country'), dashboardHome = page.locator('#dashboard-home');
  const starter = page.locator('#dashboard-starter .country-starter'), feedback = starter.locator('[data-starter-feedback]');
  const starterAction = action => starter.locator(`[data-starter-action="${action}"]`);
  const calendar = page.locator('#dashboard-calendar'), menu = page.locator('#workspace-menu'), menuToggle = page.locator('#workspace-menu-open');
  const waitForView = async view => { await page.locator(`#app-shell[data-view="${view}"]`).waitFor(); await page.locator(`[data-view-panel="${view}"]`).waitFor(); };
  const openView = async view => { await activate(menuToggle); await menu.waitFor(); await activate(menu.locator(`[data-nav-view="${view}"]`)); await menu.waitFor({ state: 'hidden' }); await waitForView(view); };
  const capture = async label => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(img => { const r = img.getBoundingClientRect(); return r.width && r.height && r.bottom > 0 && r.top < innerHeight; }).map(img => img.decode()));
    });
    const size = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(size.page <= size.viewport + 1, `${label}: ${size.page}px overflows ${size.viewport}px`);
    const filename = `${width}-${label}.png`;
    await page.screenshot({ path: join(output, filename), animations: 'disabled', timeout: 30000 });
    report.screenshots.push(filename);
  };
  const readCard = async country => {
    const res = await page.evaluate(async id => { const r = await fetch(`/landing/profile/data/${id}.json`); return { status: r.status, card: await r.json() }; }, country.id);
    assert.equal(res.status, 200); assert.equal(res.card.id, country.id); assert.equal(res.card.photos.length, 4);
    return res.card;
  };
  const selectFromRegion = async country => { await activate(atlas.locator(`[data-atlas-region="${country.region}"]`)); await activate(atlas.locator(`[data-pick-region-country="${country.id}"]`)); };
  const expectCountry = async country => { await inspector.getByRole('heading', { name: country.name, exact: true }).waitFor(); await play.waitFor(); await page.waitForURL(url => url.searchParams.get('tab') === 'atlas' && url.searchParams.get('negara') === country.id); };
  const choose = async (text, correct) => {
    const choice = starter.getByRole('button', { name: text, exact: true });
    const key = await choice.getAttribute('data-starter-answer');
    await activate(choice); await starter.and(page.locator('[data-starter-state="feedback"]')).waitFor();
    assert.equal(await starter.locator(`button[data-starter-answer="${key}"]`).getAttribute('data-answer-state'), correct ? 'correct' : 'incorrect');
    assert.equal(await feedback.evaluate(node => node === document.activeElement), true);
  };
  const playRounds = async (country, card, wrongRegion = false) => {
    await starter.and(page.locator('[data-starter-state="question"]')).waitFor();
    const options = starter.locator('button[data-starter-answer]');
    assert.equal(await options.count(), 3);
    const region = wrongRegion ? (await options.allTextContents()).map(t => t.trim()).find(t => t !== country.region) : country.region;
    await choose(region, !wrongRegion);
    assert.ok((await feedback.innerText()).includes(wrongRegion ? country.region : 'Jawabanmu tepat'));
    await activate(starterAction('next'));
    const photo = photographForRound(card);
    assert.equal(await starter.locator(`img[src="${photo.src}"]`).count(), 1);
    await choose(photo.caption, true); assert.match(await feedback.innerText(), /Jawabanmu tepat/);
    await activate(starterAction('next')); await starter.and(page.locator('[data-starter-state="summary"]')).waitFor();
  };
  const showProgress = async xp => { await openView('home'); const g = dashboardHome.locator('.dispatch-growth'); await g.waitFor(); assert.match(await g.innerText(), new RegExp(`\\b${xp}\\s*XP\\b`, 'i')); return g; };
  return { activate, atlas, canvas, inspector, play, dashboardHome, starter, starterAction, calendar, waitForView, openView, capture, readCard, selectFromRegion, expectCountry, playRounds, showProgress, input };
}

async function rotateJourneyMap({ page, touch, report }, h) {
  const reset = h.atlas.locator('#atlas-reset-zoom'), full = h.atlas.locator('#atlas-clean-view-btn'), exit = h.atlas.locator('#atlas-clean-exit-btn');
  await reset.waitFor({ state: 'hidden' });
  if (touch) { await h.activate(full); await exit.waitFor(); assert.equal(await page.evaluate(() => document.activeElement.id), 'atlas-clean-exit-btn'); }
  const bounds = await h.canvas.boundingBox(); assert.ok(bounds);
  const x = Math.round(bounds.x + bounds.width * 0.43), y = Math.round(bounds.y + bounds.height * 0.45);
  const dx = Math.round(Math.min(180, bounds.width * 0.26)), dy = Math.round(bounds.height * 0.05);
  assert.equal(await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.id, [x, y]), 'atlas-canvas');
  const before = await h.canvas.screenshot();
  if (h.input) {
    await h.input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 6; step++) await h.input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * step / 6, y: y + dy * step / 6 }] });
    await h.input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await h.activate(exit);
  } else {
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up();
  }
  await reset.waitFor();
  assert.equal(new URL(page.url()).searchParams.get('negara'), null, 'Drag must not select a country');
  assert.equal(before.equals(await h.canvas.screenshot()), false, 'Camera section must redraw after drag');
  await h.activate(reset); await reset.waitFor({ state: 'hidden' });
  report.checks.push(`Radit WebGL: ${touch ? 'touch drag in fullscreen' : 'mouse drag'} changes the camera and enables reset without selecting a country`);
}

async function verifyJourneyDossier(h, country, card, report) {
  await h.expectCountry(country);
  const dossier = h.inspector.locator('details.inspector-dossier');
  await dossier.waitFor();
  if (await dossier.getAttribute('open') === null) await h.activate(dossier.locator('summary'));
  const figures = await dossier.locator('figure').all();
  assert.equal(figures.length, 4);
  for (const [index, photo] of card.photos.entries()) {
    assert.equal(await figures[index].locator('img').getAttribute('src'), photo.src);
    const credit = await figures[index].locator('figcaption').innerText();
    assert.ok(credit.includes(photo.caption) && credit.includes(photo.author), `Missing credit for ${photo.src}`);
  }
  const profile = h.inspector.locator('a[href="/profil/mongolia"]'); await profile.waitFor();
  const result = await profile.evaluate(async link => { const r = await fetch(link.href); return { status: r.status, body: await r.text() }; });
  assert.equal(result.status, 200); assert.match(result.body, /<title[^>]*>[^<]*Mongolia/i);
  report.checks.push('Dashboard Mongolia: 4 foto dan kredit sesuai profil, rute profil HTTP 200');
  return dossier;
}

async function runJourneyScenario({ page, width, touch, report }, h) {
  assert.equal((await page.goto(origin + '/masuk?next=%2Fdashboard')).status(), 200);
  await page.locator(`#auth-desk-stage[data-desk-render="${withoutWebGL ? 'poster' : 'ready'}"]`).waitFor();
  await h.activate(page.locator('#demo-login-btn:enabled'));
  await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname));
  await h.waitForView('home'); await h.dashboardHome.locator('[data-journal-action="discover"]:enabled').waitFor();
  await h.capture('home');
  await h.activate(h.dashboardHome.locator('[data-journal-action="atlas"]')); await h.waitForView('atlas');
  await h.atlas.and(page.locator(`[data-atlas-state="${withoutWebGL ? 'poster' : 'ready'}"]`)).waitFor({ timeout: 30000 });
  await page.waitForLoadState('networkidle');
  if (withoutWebGL) {
    assert.equal(await h.atlas.locator('#atlas-clean-view-btn').isEnabled(), false);
    await h.selectFromRegion(mongolia); report.checks.push('Tanpa WebGL, poster dan daftar kawasan tetap memilih Mongolia');
  } else {
    assert.equal(await h.canvas.evaluate(node => Boolean(node.getContext('webgl2'))), true);
    await rotateJourneyMap({ page, touch, report }, h);
    if (touch) { await h.selectFromRegion(mongolia); } else {
      const point = await pointOnMap(h.canvas, mongolia);
      assert.equal(point?.country, 'MNG'); assert.equal(point?.target, 'atlas-canvas');
      await page.mouse.move(point.x, point.y);
      const tooltip = h.atlas.locator('#atlas-hover-tip'); await tooltip.waitFor();
      assert.equal(await tooltip.innerText(), 'Mongolia · Asia Timur');
      await page.mouse.click(point.x, point.y); report.checks.push('Desktop: hover dan klik asli pada mesh membuka Mongolia');
    }
  }
  const card = await h.readCard(mongolia);
  const openDossier = await verifyJourneyDossier(h, mongolia, card, report);
  await openDossier.locator('summary').scrollIntoViewIfNeeded(); await h.capture('country');
  await page.waitForLoadState('networkidle'); await page.reload(); await h.expectCountry(mongolia);
  await h.activate(h.play); await h.waitForView('discover');
  await page.waitForURL(url => url.searchParams.get('tab') === 'discover' && url.searchParams.get('negara') === 'MNG');
  await h.starter.and(page.locator('[data-starter-state="question"]')).waitFor(); await h.capture('challenge');
  await h.playRounds(mongolia, card, true);
  assert.equal(await h.starter.locator('.country-starter__stamp').count(), 0);
  assert.equal(await (await h.showProgress(15)).locator('.dispatch-stamp-list li').count(), 0);
  await h.openView('atlas');
  if (new URL(page.url()).searchParams.get('negara') !== 'MNG') await h.selectFromRegion(mongolia);
  await h.expectCountry(mongolia); await h.activate(h.play); await h.playRounds(mongolia, card);
  assert.match(await h.starter.locator('.country-starter__stamp').innerText(), /Cap Mongolia/); await h.capture('reward');
  await h.activate(h.starterAction('retry')); await h.playRounds(mongolia, card);
  assert.equal(await h.starter.locator('.country-starter__stamp').count(), 0);
  assert.match(await (await h.showProgress(25)).innerText(), /Mongolia/);
  report.checks.push('Jawaban salah 0 XP; landmark benar 15 XP; kawasan baru 10 XP; stempel Mongolia tepat sekali setelah dua kunci. Pengulangan tidak menaikkan XP.');
  await verifyJourneyCalendarAndLevelUp({ page, width, report }, h);
}

async function verifyJourneyCalendarAndLevelUp({ page, width, report }, h) {
  await h.openView('calendar');
  const today = await h.calendar.getByRole('button').and(h.calendar.locator('[aria-current="date"]')).getAttribute('data-journal-date');
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
  const todayButton = h.calendar.locator(`[data-journal-date="${today}"]`);
  assert.equal(await todayButton.getAttribute('aria-pressed'), 'true');
  assert.match(await h.calendar.locator('.calendar-entries').innerText(), /Mongolia/);
  const otherDate = h.calendar.locator('[data-journal-date]:not([aria-current="date"])').first();
  await h.activate(otherDate); assert.equal(await otherDate.getAttribute('aria-pressed'), 'true');
  assert.equal(await h.calendar.locator('.calendar-entries li').count(), 0);
  await h.activate(todayButton); await h.capture('calendar');
  await page.waitForLoadState('networkidle'); await page.reload(); await h.waitForView('calendar');
  assert.match(await h.calendar.locator('.calendar-entries').innerText(), /Mongolia/);
  await h.openView('home'); assert.match(await h.dashboardHome.locator('.dispatch-streak').innerText(), /\b1\b/);
  await h.openView('passport'); assert.match(await page.locator('.dispatch-growth--passport .dispatch-stamp-list').innerText(), /Mongolia/);
  report.checks.push(`Kalender ${today}: aktivitas Mongolia hanya pada hari belajar, streak 1 dan paspor bertahan setelah reload`);
  if (!withoutWebGL && width === 1440) {
    await h.openView('atlas'); await h.selectFromRegion(kazakhstan); await h.expectCountry(kazakhstan);
    const nextCard = await h.readCard(kazakhstan);
    await h.activate(h.play); await h.playRounds(kazakhstan, nextCard);
    const levelTwo = await h.showProgress(50);
    assert.match(await levelTwo.innerText(), /level\s+2/i); assert.match(await levelTwo.innerText(), /Kazakhstan/);
    await h.capture('level-up');
    report.checks.push('Negara kedua (Kazakhstan) mencapai level 2, 50 XP, dengan kedua stempel tercatat');
  }
}

async function verify(width) {
  const viewport = { width, height: sizes.get(width) }, touch = width <= 768;
  const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce' });
  page.setDefaultTimeout(16000);
  const input = touch ? await page.context().newCDPSession(page) : null;
  const report = { origin, viewport, chromium: browser.version(), withoutWebGL, status: 'FAILED', checks: [], screenshots: [], errors: [], failedRequests: [] };
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', message => { if (message.type() === 'error') report.errors.push({ source: 'console', message: message.text(), url: message.location().url }); });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => { if (response.status() >= 400) report.failedRequests.push({ url: response.url(), status: response.status() }); });
  const h = createJourneyHelpers({ page, width, touch, input, report });
  try {
    await runJourneyScenario({ page, width, touch, report }, h);
    assert.deepEqual(report.errors, [], 'Unexpected browser errors');
    assert.deepEqual(report.failedRequests, [], 'Unexpected network failures');
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.stack;
    try { await h.capture('failure'); } catch (captureError) { report.screenshotFailure = captureError.message; }
  } finally {
    await page.close();
  }
  await writeFile(join(output, `${width}-journey.json`), JSON.stringify(report, null, 2) + '\n');
  process.stdout.write(`${width} ${report.status} ${report.failure ?? ''}\n`);
  return report;
}

const reports = [];
try {
  for (const width of widths) reports.push(await verify(width));
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(reports, null, 2) + '\n');
if (reports.some(report => report.status !== 'PASS')) process.exitCode = 1;
