import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expeditionCountriesById } from '../expedition-data.mjs';

const [base, output, ...widthArgs] = process.argv.slice(2);
if (!base || !output) {
  throw new Error('Usage: node nara-practice-browser.mjs PREVIEW_URL OUTPUT_DIR [375 768 1440]');
}

const origin = new URL(base).origin;
const heights = new Map([[375, 812], [768, 1024], [1440, 900]]);
const widths = widthArgs.length ? widthArgs.map(Number) : [...heights.keys()];
for (const width of widths) assert.ok(heights.has(width), `Unsupported width: ${width}`);

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT
  ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href
  : 'playwright-core');
const japan = expeditionCountriesById.get('JPN');
const firstDialogue = japan.dialogue.turns[0];
const wrong = firstDialogue.choices.find(choice => !choice.correct);
const right = firstDialogue.choices.find(choice => choice.correct);

await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function verify(width) {
  const viewport = { width, height: heights.get(width) };
  const touch = width < 1000;
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);

  const report = {
    origin, viewport, chromium: browser.version(), status: 'FAILED',
    checks: [], screenshots: [], errors: [], failedRequests: [],
  };
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', event => {
    if (event.type() === 'error') report.errors.push({
      source: 'console', message: event.text(), url: event.location().url,
    });
  });
  page.on('requestfailed', request => report.failedRequests.push({
    url: request.url(), error: request.failure()?.errorText,
  }));
  page.on('response', response => {
    if (response.status() >= 400) report.failedRequests.push({ url: response.url(), status: response.status() });
  });

  const game = page.locator('#view-game');
  const intro = game.locator('#nara-game-start:enabled');
  const review = game.locator('#nara-game-review');
  const reviewCount = game.locator('#nara-game-review-count');
  const country = game.locator('#nara-game-country:enabled');
  const feedback = game.locator('#nara-game-feedback');
  const progress = game.locator('progress');
  const next = game.locator('#nara-game-next:enabled');
  const score = game.locator('#nara-game-score');
  const topXp = page.locator('#topbar-xp-value');
  const activate = locator => touch ? locator.tap() : locator.click();

  async function capture(label) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(image => image.getClientRects().length)
        .map(image => image.decode().catch(() => undefined)));
    });
    const sizing = await page.evaluate(() => ({ visible: innerWidth, document: document.documentElement.scrollWidth }));
    assert.ok(sizing.document <= sizing.visible + 1, `${label}: ${sizing.document} > ${sizing.visible}px`);
    const filename = `${width}-${label}.png`;
    await page.screenshot({ path: join(output, filename), animations: 'disabled', timeout: 30000 });
    report.screenshots.push(filename);
  }

  async function choose(choice) {
    await activate(game.getByRole('button', { name: choice.label, exact: true }).and(game.locator(':enabled')));
    await next.waitFor();
    assert.ok((await feedback.innerText()).includes(choice.npcReply), 'Feedback should come from the authored turn');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'nara-game-feedback');
  }

  async function assertSingleTurn(mode) {
    await game.locator(`[data-game-mode="${mode}"]`).waitFor();
    await game.getByRole('heading', { name: firstDialogue.npcLine, exact: true }).waitFor();
    if (mode === 'quick') {
      assert.equal(await progress.count(), 0);
      if (await page.evaluate(() => 'speechSynthesis' in window)) {
        await game.locator('#nara-game-hear-question:enabled').waitFor();
      }
    } else {
      assert.equal(await progress.getAttribute('max'), '1');
    }
  }

  try {
    const auth = await page.goto(origin + '/masuk?next=%2Fdashboard');
    assert.equal(auth.status(), 200);
    await page.locator('#auth-desk-stage[data-desk-render="ready"]').waitFor();
    await activate(page.locator('#demo-login-btn:enabled'));
    await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname));
    const onboarding = page.locator('#dashboard-onboarding');
    await activate(onboarding.locator('[data-onboarding-guidance="undecided"]'));
    await activate(onboarding.locator('[data-onboarding-enter]'));
    await onboarding.waitFor({ state: 'hidden' });
    const home = page.locator('#app-shell[data-view="home"] [data-view-panel="home"]');
    await home.waitFor();
    const menu = page.locator('#workspace-menu');
    await activate(page.locator('#workspace-menu-open'));
    await menu.locator('[data-nav-view="home"][aria-current="page"]').waitFor();
    await activate(menu.locator('[data-nav-view="atlas"]'));
    await page.waitForURL(url => url.searchParams.get('tab') === 'atlas');
    await page.locator('#atlas-stage[data-atlas-state="ready"]').waitFor({ timeout: 25000 });
    await page.waitForLoadState('networkidle');
    const startingAtlasXp = await topXp.innerText();
    assert.equal(startingAtlasXp, 'Lv. 1 · 0 XP jelajah');
    const quick = page.locator('#dock-quick-game:enabled');
    await quick.waitFor();
    const button = await quick.boundingBox();
    assert.ok(button && button.height >= 44 && button.x >= 0 && button.x + button.width <= width + 1,
      'Atlas quick entry should be within the viewport and have a 44px target');
    await capture('atlas-entry');
    await activate(quick);
    await page.waitForURL(url => url.searchParams.get('tab') === 'game');
    await assertSingleTurn('quick');
    const startingXp = await topXp.innerText();
    assert.equal(startingXp, '0 / 300 XP');
    await capture('quick-question');
    await activate(game.locator('#nara-game-choose'));
    await intro.waitFor();
    await page.goBack();
    await quick.waitFor();
    await activate(quick);
    await assertSingleTurn('quick');
    report.checks.push('Akun Demo dapat melewati pengaturan awal dan membuka Ruang Ekspedisi. Satu ketukan dari atlas membuka satu percakapan Jepang.');

    await choose(wrong);
    if (await page.evaluate(() => 'speechSynthesis' in window)) {
      const listen = game.locator('#nara-game-listen:enabled');
      await listen.waitFor();
      assert.ok((await listen.innerText()).trim(), 'Audio control needs a visible label');
      report.checks.push('Kontrol audio tampil dan aktif saat API ucapan tersedia. Bunyi tidak diverifikasi.');
    }
    await capture('quick-feedback');
    await activate(next);
    await score.waitFor();
    assert.equal(await score.innerText(), 'Coba percakapannya lagi');
    assert.equal(await topXp.innerText(), startingXp);
    await capture('quick-result');
    report.checks.push('Jawaban keliru menampilkan tanggapan dari materi dan menerima fokus keyboard tanpa mengubah XP.');

    await page.reload();
    await intro.waitFor();
    assert.equal(await country.inputValue(), 'JPN');
    await review.and(game.locator(':enabled')).waitFor();
    assert.match(await reviewCount.innerText(), /\b1\b/);
    await country.selectOption('KOR');
    await review.waitFor({ state: 'hidden' });
    await country.selectOption('JPN');
    await review.and(game.locator(':enabled')).waitFor();
    await capture('review-ready');
    report.checks.push('Catatan tetap ada setelah muat ulang dan terpisah per negara.');

    await activate(review);
    await assertSingleTurn('review');
    await choose(right);
    await activate(next);
    await score.waitFor();
    assert.match(await score.innerText(), /1\s*(?:\/|dari)\s*1\b/i);
    assert.equal(await topXp.innerText(), startingXp);
    await capture('review-result');
    await page.reload();
    await intro.waitFor();
    await review.waitFor({ state: 'hidden' });
    report.checks.push('Latihan ulang hanya membuka soal yang keliru. Jawaban tepat menghapus catatan secara persisten.');

    await activate(intro);
    await game.locator('[data-game-answer]:enabled').first().waitFor();
    assert.equal(await progress.getAttribute('max'), '3');
    await capture('regular-start');
    report.checks.push('Tantangan reguler tiga soal tetap tersedia.');

    await activate(page.locator('#workspace-menu-open'));
    await activate(menu.locator('[data-nav-view="atlas"]'));
    await page.waitForURL(url => url.searchParams.get('tab') === 'atlas');
    await quick.waitFor();
    assert.equal(await topXp.innerText(), startingAtlasXp);
    report.checks.push('Latihan Nara juga tidak mengubah XP penjelajahan di Atlas.');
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

  await writeFile(join(output, `${width}-practice.json`), JSON.stringify(report, null, 2) + '\n');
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
