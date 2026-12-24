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

async function verify(width) {
  const viewport = { width, height: sizes.get(width) };
  const touch = width <= 768;
  const page = await browser.newPage({
    viewport, isMobile: touch, hasTouch: touch, reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(16000);
  const input = touch ? await page.context().newCDPSession(page) : null;
  const report = {
    origin, viewport, chromium: browser.version(), withoutWebGL, status: 'FAILED',
    checks: [], screenshots: [], errors: [], failedRequests: [],
  };
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', message => {
    if (message.type() === 'error') {
      report.errors.push({ source: 'console', message: message.text(), url: message.location().url });
    }
  });
  page.on('requestfailed', request => report.failedRequests.push({
    url: request.url(), error: request.failure()?.errorText,
  }));
  page.on('response', response => {
    if (response.status() >= 400) report.failedRequests.push({ url: response.url(), status: response.status() });
  });

  const activate = locator => touch ? locator.tap() : locator.click();
  const atlas = page.locator('#atlas-stage');
  const canvas = page.locator('#atlas-canvas');
  const inspector = page.locator('#atlas-inspector');
  const play = inspector.locator('#insp-play-country');
  const dashboardHome = page.locator('#dashboard-home');
  const starter = page.locator('#dashboard-starter .country-starter');
  const feedback = starter.locator('[data-starter-feedback]');
  const starterAction = action => starter.locator(`[data-starter-action="${action}"]`);
  const calendar = page.locator('#dashboard-calendar');
  const menu = page.locator('#workspace-menu');
  const menuToggle = page.locator('#workspace-menu-open');
  let openDossier;

  async function waitForView(view) {
    await page.locator(`#app-shell[data-view="${view}"]`).waitFor();
    await page.locator(`[data-view-panel="${view}"]`).waitFor();
  }

  async function openView(view) {
    await activate(menuToggle);
    await menu.waitFor();
    await activate(menu.locator(`[data-nav-view="${view}"]`));
    await menu.waitFor({ state: 'hidden' });
    await waitForView(view);
  }

  async function capture(label) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      const visibleImages = [...document.images].filter(image => {
        const rect = image.getBoundingClientRect();
        return rect.width && rect.height && rect.bottom > 0 && rect.top < innerHeight;
      });
      await Promise.all(visibleImages.map(image => image.decode()));
    });
    const size = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: innerWidth }));
    assert.ok(size.page <= size.viewport + 1, `${label}: ${size.page}px overflows ${size.viewport}px`);
    const filename = `${width}-${label}.png`;
    await page.screenshot({ path: join(output, filename), animations: 'disabled', timeout: 30000 });
    report.screenshots.push(filename);
  }

  async function readCard(country) {
    const result = await page.evaluate(async id => {
      const response = await fetch(`/landing/profile/data/${id}.json`);
      return { status: response.status, card: await response.json() };
    }, country.id);
    assert.equal(result.status, 200);
    assert.equal(result.card.id, country.id);
    assert.equal(result.card.photos.length, 4);
    return result.card;
  }

  async function rotateMap() {
    const reset = atlas.locator('#atlas-reset-zoom');
    const full = atlas.locator('#atlas-clean-view-btn');
    const exit = atlas.locator('#atlas-clean-exit-btn');
    await reset.waitFor({ state: 'hidden' });
    if (touch) {
      await activate(full);
      await exit.waitFor();
      assert.equal(await page.evaluate(() => document.activeElement.id), 'atlas-clean-exit-btn');
    }
    const bounds = await canvas.boundingBox();
    assert.ok(bounds);
    const x = Math.round(bounds.x + bounds.width * 0.43);
    const y = Math.round(bounds.y + bounds.height * 0.45);
    const dx = Math.round(Math.min(180, bounds.width * 0.26));
    const dy = Math.round(bounds.height * 0.05);
    assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [x, y]), 'atlas-canvas');
    const before = await canvas.screenshot();
    if (input) {
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let step = 1; step <= 6; step++) {
        await input.send('Input.dispatchTouchEvent', {
          type: 'touchMove', touchPoints: [{ x: x + dx * step / 6, y: y + dy * step / 6 }],
        });
      }
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await activate(exit);
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 6 });
      await page.mouse.up();
    }
    await reset.waitFor();
    assert.equal(new URL(page.url()).searchParams.get('negara'), null, 'Drag must not select a country');
    const after = await canvas.screenshot();
    assert.equal(before.equals(after), false, 'Camera section must redraw after drag');
    await activate(reset);
    await reset.waitFor({ state: 'hidden' });
    report.checks.push(`Radit WebGL: ${touch ? 'touch drag in fullscreen' : 'mouse drag'} changes the camera and enables reset without selecting a country`);
  }

  async function selectFromRegion(country) {
    await activate(atlas.locator(`[data-atlas-region="${country.region}"]`));
    await activate(atlas.locator(`[data-pick-region-country="${country.id}"]`));
  }

  async function expectCountry(country) {
    await inspector.getByRole('heading', { name: country.name, exact: true }).waitFor();
    await play.waitFor();
    await page.waitForURL(url => url.searchParams.get('tab') === 'atlas' && url.searchParams.get('negara') === country.id);
  }

  async function verifyDossier(country, card) {
    await expectCountry(country);
    const dossier = inspector.locator('details.inspector-dossier');
    await dossier.waitFor();
    if (await dossier.getAttribute('open') === null) await activate(dossier.locator('summary'));
    openDossier = dossier;
    const figures = await dossier.locator('figure').all();
    assert.equal(figures.length, 4);
    for (const [index, photo] of card.photos.entries()) {
      const figure = figures[index];
      assert.equal(await figure.locator('img').getAttribute('src'), photo.src);
      const credit = await figure.locator('figcaption').innerText();
      assert.ok(credit.includes(photo.caption) && credit.includes(photo.author), `Missing credit for ${photo.src}`);
    }
    const profile = inspector.locator('a[href="/profil/mongolia"]');
    await profile.waitFor();
    const result = await profile.evaluate(async link => {
      const response = await fetch(link.href);
      return { status: response.status, body: await response.text() };
    });
    assert.equal(result.status, 200);
    assert.match(result.body, /<title[^>]*>[^<]*Mongolia/i);
    report.checks.push('Dashboard Mongolia: 4 foto dan kredit sesuai profil, rute profil HTTP 200');
  }

  async function choose(text, correct) {
    const choice = starter.getByRole('button', { name: text, exact: true });
    const key = await choice.getAttribute('data-starter-answer');
    await activate(choice);
    await starter.and(page.locator('[data-starter-state="feedback"]')).waitFor();
    assert.equal(await starter.locator(`button[data-starter-answer="${key}"]`).getAttribute('data-answer-state'),
      correct ? 'correct' : 'incorrect');
    assert.equal(await feedback.evaluate(node => node === document.activeElement), true);
  }

  async function playRounds(country, card, wrongRegion = false) {
    await starter.and(page.locator('[data-starter-state="question"]')).waitFor();
    const options = starter.locator('button[data-starter-answer]');
    assert.equal(await options.count(), 3);
    const region = wrongRegion
      ? (await options.allTextContents()).map(text => text.trim()).find(text => text !== country.region)
      : country.region;
    await choose(region, !wrongRegion);
    assert.ok((await feedback.innerText()).includes(wrongRegion ? country.region : 'Jawabanmu tepat'));
    await activate(starterAction('next'));
    const photo = photographForRound(card);
    assert.equal(await starter.locator(`img[src="${photo.src}"]`).count(), 1);
    await choose(photo.caption, true);
    assert.match(await feedback.innerText(), /Jawabanmu tepat/);
    await activate(starterAction('next'));
    await starter.and(page.locator('[data-starter-state="summary"]')).waitFor();
  }

  async function showProgress(xp) {
    await openView('home');
    const growth = dashboardHome.locator('.dispatch-growth');
    await growth.waitFor();
    assert.match(await growth.innerText(), new RegExp(`\\b${xp}\\s*XP\\b`, 'i'));
    return growth;
  }

  try {
    const auth = await page.goto(origin + '/masuk?next=%2Fdashboard');
    assert.equal(auth.status(), 200);
    await page.locator(`#auth-desk-stage[data-desk-render="${withoutWebGL ? 'poster' : 'ready'}"]`).waitFor();
    await activate(page.locator('#demo-login-btn:enabled'));
    await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname));
    await waitForView('home');
    await dashboardHome.locator('[data-journal-action="discover"]:enabled').waitFor();
    await capture('home');
    await activate(dashboardHome.locator('[data-journal-action="atlas"]'));
    await waitForView('atlas');
    await atlas.and(page.locator(`[data-atlas-state="${withoutWebGL ? 'poster' : 'ready'}"]`)).waitFor({ timeout: 30000 });
    await page.waitForLoadState('networkidle');
    if (withoutWebGL) {
      assert.equal(await atlas.locator('#atlas-clean-view-btn').isEnabled(), false);
      await selectFromRegion(mongolia);
      report.checks.push('Tanpa WebGL, poster dan daftar kawasan tetap memilih Mongolia');
    } else {
      assert.equal(await canvas.evaluate(node => Boolean(node.getContext('webgl2'))), true);
      await rotateMap();
      if (touch) {
        await selectFromRegion(mongolia);
      } else {
        const point = await pointOnMap(canvas, mongolia);
        assert.equal(point?.country, 'MNG');
        assert.equal(point?.target, 'atlas-canvas');
        await page.mouse.move(point.x, point.y);
        const tooltip = atlas.locator('#atlas-hover-tip');
        await tooltip.waitFor();
        assert.equal(await tooltip.innerText(), 'Mongolia · Asia Timur');
        await page.mouse.click(point.x, point.y);
        report.checks.push('Desktop: hover dan klik asli pada mesh membuka Mongolia');
      }
    }
    const card = await readCard(mongolia);
    await verifyDossier(mongolia, card);
    await openDossier.locator('summary').scrollIntoViewIfNeeded();
    await capture('country');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expectCountry(mongolia);
    await activate(play);
    await waitForView('discover');
    await page.waitForURL(url => url.searchParams.get('tab') === 'discover' && url.searchParams.get('negara') === 'MNG');
    await starter.and(page.locator('[data-starter-state="question"]')).waitFor();
    await capture('challenge');
    await playRounds(mongolia, card, true);
    assert.equal(await starter.locator('.country-starter__stamp').count(), 0);
    const partialGrowth = await showProgress(15);
    assert.equal(await partialGrowth.locator('.dispatch-stamp-list li').count(), 0);

    await openView('atlas');
    if (new URL(page.url()).searchParams.get('negara') !== 'MNG') await selectFromRegion(mongolia);
    await expectCountry(mongolia);
    await activate(play);
    await playRounds(mongolia, card);
    assert.match(await starter.locator('.country-starter__stamp').innerText(), /Cap Mongolia/);
    await capture('reward');
    await activate(starterAction('retry'));
    await playRounds(mongolia, card);
    assert.equal(await starter.locator('.country-starter__stamp').count(), 0);
    const growth = await showProgress(25);
    assert.match(await growth.innerText(), /Mongolia/);
    report.checks.push('Jawaban salah 0 XP; landmark benar 15 XP; kawasan baru 10 XP; stempel Mongolia tepat sekali setelah dua kunci. Pengulangan tidak menaikkan XP.');

    await openView('calendar');
    const today = await calendar.getByRole('button').and(calendar.locator('[aria-current="date"]')).getAttribute('data-journal-date');
    assert.match(today, /^\d{4}-\d{2}-\d{2}$/);
    const todayButton = calendar.locator(`[data-journal-date="${today}"]`);
    assert.equal(await todayButton.getAttribute('aria-pressed'), 'true');
    assert.match(await calendar.locator('.calendar-entries').innerText(), /Mongolia/);
    const otherDate = calendar.locator('[data-journal-date]:not([aria-current="date"])').first();
    await activate(otherDate);
    assert.equal(await otherDate.getAttribute('aria-pressed'), 'true');
    assert.equal(await calendar.locator('.calendar-entries li').count(), 0);
    await activate(todayButton);
    await capture('calendar');
    await page.waitForLoadState('networkidle');
    await page.reload();
    await waitForView('calendar');
    assert.match(await calendar.locator('.calendar-entries').innerText(), /Mongolia/);
    await openView('home');
    assert.match(await dashboardHome.locator('.dispatch-streak').innerText(), /\b1\b/);
    await openView('passport');
    const stamps = page.locator('.dispatch-growth--passport .dispatch-stamp-list');
    assert.match(await stamps.innerText(), /Mongolia/);
    report.checks.push(`Kalender ${today}: aktivitas Mongolia hanya pada hari belajar, streak 1 dan paspor bertahan setelah reload`);

    if (!withoutWebGL && width === 1440) {
      await openView('atlas');
      await selectFromRegion(kazakhstan);
      await expectCountry(kazakhstan);
      const nextCard = await readCard(kazakhstan);
      await activate(play);
      await playRounds(kazakhstan, nextCard);
      const levelTwo = await showProgress(50);
      assert.match(await levelTwo.innerText(), /level\s+2/i);
      assert.match(await levelTwo.innerText(), /Kazakhstan/);
      await capture('level-up');
      report.checks.push('Negara kedua (Kazakhstan) mencapai level 2, 50 XP, dengan kedua stempel tercatat');
    }

    assert.deepEqual(report.errors, [], 'Unexpected browser errors');
    assert.deepEqual(report.failedRequests, [], 'Unexpected network failures');
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.stack;
    try {
      await capture('failure');
    } catch (captureError) {
      report.screenshotFailure = captureError.message;
    }
  } finally {
    await page.close();
  }
  await writeFile(join(output, `${width}-journey.json`), JSON.stringify(report, null, 2) + '\n');
  console.log(width, report.status, report.failure ?? '');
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
