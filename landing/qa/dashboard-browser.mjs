import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, ...widths] = process.argv.slice(2);
if (!base || !output) {
  throw new Error('Usage: node dashboard-browser.mjs PREVIEW_URL OUTPUT_DIR [375 768 1440]');
}

const origin = new URL(base).origin;
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT
  ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href
  : 'playwright-core');
const viewports = new Map([[375, 812], [768, 1024], [1440, 900]]);
const selectedWidths = widths.length ? widths.map(Number) : [...viewports.keys()];
const expectAi = process.env.SAPA_DASHBOARD_EXPECT_AI === '1';
const withoutWebGL = process.env.SAPA_DASHBOARD_NO_WEBGL === '1';
const normalMotion = process.env.SAPA_DASHBOARD_NORMAL_MOTION === '1';

for (const width of selectedWidths) assert.ok(viewports.has(width), `Unsupported viewport ${width}`);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  args: withoutWebGL ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function verifyDashAtlasAndSearch({ page, menu, toggle, width, touch, report, activate, openView, capture }) {
  await openView('atlas');
  const atlasState = withoutWebGL ? 'poster' : 'ready';
  await page.locator(`#atlas-stage[data-atlas-state="${atlasState}"]`).waitFor({ timeout: 25000 });
  await capture('atlas');
  report.checks.push(`Akun Demo dapat melewati pengaturan awal dan membuka Ruang Ekspedisi. Menu membuka atlas dengan keadaan ${atlasState}.`);
  if (touch) {
    const regions = page.locator('#atlas-region-bar button');
    assert.equal(await regions.count(), 6);
    for (const region of await regions.all()) {
      const bounds = await region.boundingBox();
      assert.ok(bounds && bounds.height >= 44 && bounds.x >= 0 && bounds.x + bounds.width <= width + 1);
    }
    const clean = page.locator('#atlas-clean-view-btn');
    assert.equal(await clean.isEnabled(), !withoutWebGL);
    await activate(page.getByRole('button', { name: 'Asia Timur', exact: true }));
    await page.locator('#atlas-region-list [data-pick-region-country="JPN"]').waitFor();
    await capture('region');
    await activate(page.locator('#atlas-region-list [data-pick-region-country="JPN"]'));
    await page.locator('#atlas-inspector a[href="/profil/jepang"]').waitFor();
    report.checks.push('Enam kawasan dalam jangkauan sentuh, daftar Asia Timur membuka Jepang');
    if (!withoutWebGL) {
      const canvas = page.locator('#atlas-canvas');
      assert.match(await canvas.evaluate(node => getComputedStyle(node).touchAction), /pan-y/);
      await activate(clean);
      const exit = page.locator('#atlas-clean-exit-btn');
      await exit.waitFor();
      assert.equal(await canvas.evaluate(node => getComputedStyle(node).touchAction), 'none');
      assert.equal(await page.evaluate(() => document.activeElement.id), 'atlas-clean-exit-btn');
      await capture('atlas-full');
      await activate(exit); await exit.waitFor({ state: 'hidden' });
      assert.match(await canvas.evaluate(node => getComputedStyle(node).touchAction), /pan-y/);
      report.checks.push('Mode layar penuh dapat dibuka dan ditutup dengan sentuhan');
    }
  }
  await activate(toggle); await page.locator('#workspace-menu[open]').waitFor();
  assert.equal(await menu.locator('[aria-current="page"]').getAttribute('data-nav-view'), 'atlas');
  await capture('menu');
  await page.keyboard.press('Escape'); await menu.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.id), 'workspace-menu-open');
  const search = page.locator('#global-search-input');
  await search.fill('nama-negara-yang-tidak-ada');
  await page.locator('#global-search-results').getByText('Negara tidak ditemukan.').waitFor();
  await search.fill('Indonesia'); await activate(page.locator('[data-search-pick="IDN"]'));
  await page.locator('#atlas-inspector a[href="/profil/indonesia"]').waitFor();
  await openView('quests'); await page.locator('#view-quests a[href="/profil/indonesia"]').waitFor();
  await openView('atlas'); report.checks.push('Pilihan Indonesia tetap menjadi tujuan di Misi');
  await search.fill('Jepang'); await activate(page.locator('[data-search-pick="JPN"]'));
  await page.locator('#atlas-inspector').getByRole('heading', { name: 'Jepang', exact: true }).waitFor();
  await page.locator('#atlas-inspector a[href="/profil/jepang"]').waitFor();
  report.checks.push('Pencarian menampilkan kondisi kosong, lalu membuka Jepang di atlas');
}

async function verifyDashQuestsAndGame({ page, report, activate, openView, waitForView, capture }) {
  await openView('quests'); await page.locator('#quest-continue:enabled').waitFor();
  await capture('quests'); await activate(page.locator('#quest-continue'));
  await waitForView('desk');
  await page.locator('#studio-stage-body').getByText('すみません', { exact: true }).first().waitFor();
  const deskState = withoutWebGL ? 'poster' : 'ready';
  await page.locator(`#studio-desk-stage[data-desk-state="${deskState}"]`).waitFor();
  await page.goBack(); await waitForView('quests');
  await page.goForward(); await waitForView('desk');
  await page.locator(`#studio-desk-stage[data-desk-state="${deskState}"]`).waitFor();
  await page.goBack(); await waitForView('quests');
  await page.reload(); await waitForView('quests');
  report.checks.push('Misi membuka materi Jepang, URL bertahan setelah muat ulang serta Back/Forward');
  await activate(page.locator('#quest-continue:enabled')); await waitForView('desk');
  await page.locator(`#studio-desk-stage[data-desk-state="${deskState}"]`).waitFor();
  await activate(page.locator('[data-listen-opt="sumimasen"]:enabled'));
  await openView('quests');
  await page.locator('#view-quests progress[value="1"]').waitFor();
  await page.locator('#view-quests [data-quest-stage="build"][aria-current="step"]').waitFor();
  assert.match(await page.locator('#topbar-xp-value').innerText(), /\b20\b/);
  await page.reload(); await page.locator('#view-quests progress[value="1"]').waitFor();
  report.checks.push('Jawaban Jepang memajukan misi dan menaikkan XP. Progres bertahan setelah muat ulang');
  await openView('game');
  await page.locator('#nara-game-country').selectOption('JPN');
  await activate(page.locator('#nara-game-start:enabled'));
  const answers = page.locator('button[data-game-answer]:enabled');
  await activate(answers.filter({ hasNotText: 'すみません' }).first());
  await page.locator('#nara-game-feedback').waitFor();
  assert.ok((await page.locator('#nara-game-feedback').innerText()).trim());
  await capture('game');
  await activate(page.locator('#nara-game-next:enabled'));
  await activate(answers.filter({ hasText: 'Sumimasen, boleh saya lihat' }));
  await activate(page.locator('#nara-game-next:enabled'));
  await activate(answers.filter({ hasText: 'Amati papan petunjuk' }));
  await activate(page.locator('#nara-game-next:enabled'));
  await page.locator('#nara-game-replay:enabled').waitFor();
  assert.match(await page.locator('#nara-game-score').innerText(), /2\s*(?:\/|dari)\s*3/i);
  await capture('game-result');
  await activate(page.locator('#nara-game-replay')); await page.locator('#nara-game-start:enabled').waitFor();
  await page.reload(); await waitForView('game'); await page.locator('#nara-game-start:enabled').waitFor();
  report.checks.push('Tantangan menerima jawaban keliru dan benar, memberi skor 2/3, dan dapat diulang');
}

async function verifyDashPracticePassportCoach({ page, width, report, activate, openView, capture }) {
  await openView('practice');
  await page.locator('[data-drill-mode="cards"]').click();
  await page.locator('#flashcard-flip-btn:enabled').click();
  await page.locator('#flashcard-flip-btn.is-flipped').waitFor();
  await capture('practice');
  await openView('passport');
  await page.locator('[data-vault-country="JPN"]').waitFor();
  await capture('passport');
  report.checks.push('Kartu balik dan paspor lama tetap dapat diakses');
  process.stdout.write(`${width} Membuka pemandu\n`);
  await openView('coach');
  await page.locator('#study-local-plan').waitFor();
  await page.locator('#study-minutes').selectOption('10');
  assert.equal(await page.locator('#study-local-plan li').count(), 2);
  await page.locator('#study-goal').fill('Latih percakapan sopan di Jepang');
  const [response] = await Promise.all([
    page.waitForResponse(r => r.url() === origin + '/api/nara-study', { timeout: 25000 }),
    activate(page.locator('#study-ask:enabled')),
  ]);
  process.stdout.write(`${width} Nara API ${response.status()}\n`);
  const payload = await response.json();
  if (expectAi) {
    assert.equal(response.status(), 200);
    assert.equal(typeof payload.advice, 'string');
    assert.ok(payload.advice.trim().length > 0);
    await page.locator('#study-advice').waitFor();
    report.checks.push('Saran AI diterima dari endpoint live');
  } else {
    assert.equal(response.status(), 503);
    assert.equal(typeof payload.error, 'string');
    await page.waitForFunction(() => document.querySelector('#study-connect-status')?.textContent.trim().length && !document.querySelector('#study-ask').disabled);
    await page.locator('#study-local-plan').waitFor();
    report.checks.push('Endpoint tanpa kunci tetap menyediakan rencana belajar lokal');
  }
  await capture('coach');
}

async function verifyDashboard(width) {
  const viewport = { width, height: viewports.get(width) };
  const touch = width < 1000;
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: normalMotion ? 'no-preference' : 'reduce' });
  page.setDefaultTimeout(15000);
  const report = { viewport, origin, chromium: browser.version(), status: 'FAILED', checks: [], screenshots: [], errors: [], apiResponses: [], failedRequests: [] };
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', event => { if (event.type() === 'error') report.errors.push({ source: 'console', message: event.text(), url: event.location().url }); });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => {
    const url = response.url(), status = response.status();
    if (url === origin + '/api/nara-study') report.apiResponses.push(status);
    else if (status >= 400) report.failedRequests.push({ url, status });
  });
  const app = page.locator('#app-shell'), menu = page.locator('#workspace-menu'), toggle = page.locator('#workspace-menu-open');
  const activate = locator => touch ? locator.tap() : locator.click();
  const waitForView = async view => { await page.waitForFunction(expected => document.querySelector('#app-shell')?.dataset.view === expected, view); await page.locator(`[data-view-panel="${view}"]`).waitFor(); };
  const openView = async view => { await activate(toggle); await page.locator('#workspace-menu[open]').waitFor(); await activate(menu.locator(`[data-nav-view="${view}"]`)); await menu.waitFor({ state: 'hidden' }); await waitForView(view); await page.waitForURL(url => url.searchParams.get('tab') === view); };
  const capture = async label => {
    await page.evaluate(() => document.fonts.ready);
    const sizes = await page.evaluate(() => ({ viewport: window.innerWidth, page: document.documentElement.scrollWidth }));
    assert.ok(sizes.page <= sizes.viewport + 1, `${label} overflows ${sizes.viewport}px (${sizes.page}px)`);
    const filename = `${width}-${label}.png`;
    await page.screenshot({ path: join(output, filename), animations: 'disabled', timeout: 30000 });
    report.screenshots.push(filename);
  };

  try {
    assert.equal((await page.goto(origin + '/masuk?next=%2Fdashboard')).status(), 200);
    await page.locator(`#auth-desk-stage[data-desk-render="${withoutWebGL ? 'poster' : 'ready'}"]`).waitFor();
    await activate(page.locator('#demo-login-btn:enabled'));
    await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname));
    const onboarding = page.locator('#dashboard-onboarding');
    await activate(onboarding.locator('[data-onboarding-guidance="undecided"]'));
    await activate(onboarding.locator('[data-onboarding-enter]'));
    await onboarding.waitFor({ state: 'hidden' });
    await app.waitFor(); await waitForView('home');
    assert.equal(await app.getAttribute('data-view'), 'home');
    await verifyDashAtlasAndSearch({ page, menu, toggle, width, touch, report, activate, openView, capture });
    await verifyDashQuestsAndGame({ page, report, activate, openView, waitForView, capture });
    await verifyDashPracticePassportCoach({ page, width, report, activate, openView, capture });

    report.expectedConsole = report.errors.filter(event => !expectAi && event.source === 'console' && event.url === origin + '/api/nara-study' && /\b503\b/.test(event.message) && report.apiResponses.includes(503));
    if (withoutWebGL) report.expectedConsole.push(...report.errors.filter(event => event.source === 'console' && /^THREE\.WebGLRenderer: (A WebGL context could not be created|Error creating WebGL context)/.test(event.message)));
    assert.deepEqual(report.errors.filter(event => !report.expectedConsole.includes(event)), [], 'Unexpected console errors');
    assert.deepEqual(report.failedRequests, [], 'Unexpected failed requests');
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.stack;
    await capture('failure').catch(() => undefined);
  } finally {
    await page.close();
  }
  await writeFile(join(output, `${width}-dashboard.json`), JSON.stringify(report, null, 2) + '\n');
  process.stdout.write(`${width} ${report.status} ${report.failure ?? ''}\n`);
  return report;
}

const reports = [];
try {
  for (const width of selectedWidths) reports.push(await verifyDashboard(width));
} finally {
  await browser.close();
}
await writeFile(join(output, 'matrix.json'), JSON.stringify(reports, null, 2) + '\n');
if (reports.some(report => report.status !== 'PASS')) process.exitCode = 1;
