import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, ...requestedWidths] = process.argv.slice(2);
if (!base || !output) {
  throw new Error('Usage: node minigame-overhaul.mjs PREVIEW_URL OUTPUT_DIR [375 768 1024 1440]');
}
const origin = new URL(base).origin;
const heights = new Map([[375, 812], [768, 1024], [1024, 768], [1440, 900]]);
const widths = requestedWidths.length ? requestedWidths.map(Number) : [...heights.keys()];
for (const width of widths) assert.ok(heights.has(width), `Unsupported viewport ${width}`);
const headed = process.env.SAPA_HEADED === '1';
const noWebGL = process.env.SAPA_NO_WEBGL === '1';
const screensDir = join(output, 'screens');
await mkdir(screensDir, { recursive: true });

async function loadPlaywright() {
  if (process.env.SAPA_PLAYWRIGHT) return import(pathToFileURL(process.env.SAPA_PLAYWRIGHT).href);
  const local = join(process.env.TEMP || '', 'opencode', 'pw-runner', 'node_modules', 'playwright-core', 'index.mjs');
  if (existsSync(local)) return import(pathToFileURL(local).href);
  return import('playwright-core');
}

async function launchChromium() {
  const { chromium } = await loadPlaywright();
  const args = noWebGL ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  try {
    return await chromium.launch({ headless: !headed, args });
  } catch (error) {
    const root = join(process.env.LOCALAPPDATA || '', 'ms-playwright');
    const dirs = existsSync(root) ? (await readdir(root)).filter(name => name.startsWith('chromium-')).sort().reverse() : [];
    for (const dir of dirs) {
      const exe = join(root, dir, 'chrome-win64', 'chrome.exe');
      if (existsSync(exe)) return chromium.launch({ headless: !headed, executablePath: exe, args });
    }
    throw error;
  }
}

const browser = await launchChromium();

async function dismissTour(page) {
  const skip = page.locator('.nara-tour-skip');
  await skip.waitFor({ state: 'visible', timeout: 2500 }).catch(() => undefined);
  if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => undefined);
  await page.locator('.driver-overlay').waitFor({ state: 'detached', timeout: 5000 }).catch(() => undefined);
}

async function registerAndEnter(page) {
  await page.goto(origin + '/masuk?next=%2Fdashboard');
  await page.locator('#auth-desk-stage:not([data-desk-render="loading"])').waitFor({ state: 'attached', timeout: 30000 });
  await page.locator('#auth-switch-btn').click();
  await page.locator('#reg-name').fill('Penguji Pulau');
  await page.locator('#reg-next-1').click();
  await page.locator('#reg-email').fill(`pulau-qa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.test`);
  await page.locator('#reg-next-2').click();
  await page.locator('#reg-password').fill('pulau-qa-only');
  await page.locator('#panel-register button[type="submit"]').click();
  await page.waitForURL(url => /^\/dashboard\/?$/.test(url.pathname), { timeout: 20000 });
  await dismissTour(page);
}

async function seedUnlocks(page) {
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('sapa-asia.session.v2') || 'null');
    if (!session?.id) return;
    localStorage.setItem(`sapa-asia.minigame.v1.${session.id}`, JSON.stringify({
      foundArtifacts: ['a1', 'a2', 'a3', 'a4', 'a5'],
      teaCeremonies: ['t1'],
      litLanterns: ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7', 'l8', 'l9', 'l10'],
      sparkBestCombo: 5,
      solvedCases: ['c1', 'c2', 'c3'],
    }));
  });
}

async function openMinigame(page) {
  await dismissTour(page);
  if (!(await page.locator('#workspace-menu-open').isVisible().catch(() => false))) return false;
  await page.locator('#workspace-menu-open').click();
  await page.locator('#workspace-menu[open]').waitFor();
  await page.locator('#workspace-menu [data-nav-view="minigame"]').click();
  await page.locator('#view-minigame').waitFor();
  return true;
}

async function waitWorldReady(page) {
  await page.waitForFunction(() => {
    const s = window.__sapaMinigameState?.();
    return s && s.active && !s.loading3D;
  }, null, { timeout: 90000 });
  await page.locator('[data-mg-loading]').waitFor({ state: 'hidden', timeout: 30000 });
  await page.waitForTimeout(700);
}

// Real browsers release pointer lock on native Esc; Playwright key events cannot do that,
// so the native release is simulated with exitPointerLock() and the app's Esc path is tested after.
async function ensureFreeCursor(page) {
  const pauseCard = page.locator('.mg-pause-card');
  if (await pauseCard.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape');
    await pauseCard.waitFor({ state: 'hidden', timeout: 4000 });
  }
  if (await page.evaluate(() => Boolean(document.pointerLockElement))) {
    await page.evaluate(() => document.exitPointerLock());
    await pauseCard.waitFor({ state: 'visible', timeout: 5000 });
    await page.waitForTimeout(320);
    await page.keyboard.press('Escape');
    await pauseCard.waitFor({ state: 'hidden', timeout: 4000 });
  }
  await page.waitForFunction(() => !document.pointerLockElement && !document.querySelector('.mg-pause-card:not([hidden])'), null, { timeout: 4000 }).catch(() => undefined);
  await page.waitForTimeout(120);
}

const readState = page => page.evaluate(() => window.__sapaMinigameState?.() ?? null);

function boxesOverlap(a, b, pad = 2) {
  if (!a || !b || a.w < 4 || a.h < 4 || b.w < 4 || b.h < 4) return false;
  return a.x + pad < b.x + b.w && a.x + a.w - pad > b.x && a.y + pad < b.y + b.h && a.y + a.h - pad > b.y;
}

async function runViewport(width) {
  const viewport = { width, height: heights.get(width) };
  const touch = width < 1000;
  const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'no-preference' });
  page.setDefaultTimeout(20000);
  const report = {
    viewport, origin, headed, noWebGL, status: 'FAILED', scenario: 'setup',
    scenarios: [], screenshots: [], errors: [], failedRequests: [], mediaResponses: [],
  };
  page.on('pageerror', error => report.errors.push({ source: 'page', message: error.message }));
  page.on('console', event => { if (event.type() === 'error') report.errors.push({ source: 'console', message: event.text(), url: event.location().url }); });
  page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure()?.errorText, during: report.scenario }));
  page.on('response', response => {
    const url = response.url();
    if (response.status() >= 400) report.failedRequests.push({ url, status: response.status() });
    if (/\/media\/minigame\/music\//.test(url)) report.mediaResponses.push({ url, status: response.status() });
  });

  const capture = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    const filename = join('screens', `${name}-${width}.png`);
    await page.screenshot({ path: join(output, filename), timeout: 30000 });
    report.screenshots.push(filename);
  };

  const scenario = async (name, fn) => {
    report.scenario = name;
    try {
      const detail = await fn();
      report.scenarios.push({ name, status: 'PASS', detail: detail ?? null });
      process.stdout.write(`${width} PASS ${name}\n`);
    } catch (error) {
      report.scenarios.push({ name, status: 'FAIL', error: error.message });
      process.stdout.write(`${width} FAIL ${name}: ${error.message}\n`);
      await capture(`fail-${name}`).catch(() => undefined);
    }
  };

  try {
    await registerAndEnter(page);
    await seedUnlocks(page);
    await openMinigame(page);
    const loadingVisibleEarly = await page.locator('[data-mg-loading]').isVisible().catch(() => false);
    if (loadingVisibleEarly) await capture('loading');
    await waitWorldReady(page);

    await scenario('hud-dom-structure', async () => {
      const hud = await page.evaluate(() => {
        const count = sel => document.querySelectorAll(sel).length;
        const rect = sel => {
          const el = document.querySelector(sel);
          if (!el || el.hidden) return null;
          const r = el.getBoundingClientRect();
          return { x: r.x, y: r.y, w: r.width, h: r.height };
        };
        return {
          roundLabels: [...document.querySelectorAll('.mg-hud-round-stack .mg-round-hud-btn')].map(b => b.getAttribute('aria-label')),
          escCaption: document.querySelector('.mg-round-kbd')?.textContent?.trim() || '',
          dockLabels: [...document.querySelectorAll('.mg-hud-dock .mg-dock-btn')].map(b => b.textContent.replace(/\s+/g, ' ').trim()),
          forbidden: {
            zoneCard: count('.mg-zone-card'),
            questTracker: count('.mg-quest-tracker'),
            radarPill: count('.mg-radar-pill'),
            controlsHint: count('.mg-controls-hint'),
            minimapCap: count('.mg-minimap-cap'),
          },
          legend: document.querySelector('.mg-minimap-legend')?.textContent?.replace(/\s+/g, ' ').trim() || '',
          mapBadge: !!document.querySelector('.mg-minimap-mapbtn'),
          objectiveOpen: !document.querySelector('[data-mg-objective-panel]')?.hidden,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          boxes: {
            round: rect('.mg-hud-round-stack'),
            objective: rect('[data-mg-objective-panel]'),
            minimap: rect('[data-mg-minimap-box]'),
            dock: rect('.mg-hud-dock'),
            prompt: rect('[data-mg-prompt-slot]'),
          },
        };
      });
      await capture('hud');
      assert.equal(hud.roundLabels.length, 3, 'Tiga tombol bulat kiri atas');
      assert.ok(hud.roundLabels.every(Boolean), 'Tombol bulat punya aria-label');
      assert.match(hud.escCaption, /Esc/);
      assert.equal(hud.dockLabels.length, 2, 'Dock hanya Suasana + Tugas');
      assert.ok(!hud.dockLabels.some(label => /Peta|Karakter|Pengaturan|Grafis/.test(label)), 'Dock tanpa Peta/Karakter/Pengaturan');
      assert.ok(hud.dockLabels.some(label => /Suasana/.test(label)) && hud.dockLabels.some(label => /Tugas/.test(label)));
      assert.deepEqual(hud.forbidden, { zoneCard: 0, questTracker: 0, radarPill: 0, controlsHint: 0, minimapCap: 0 });
      assert.match(hud.legend, /Kamu/);
      assert.match(hud.legend, /Tujuan/);
      assert.ok(hud.mapBadge, 'Badge M di minimap');
      assert.ok(hud.objectiveOpen, 'Panel objektif terbuka default');
      assert.ok(hud.overflow <= 1, `Overflow ${hud.overflow}px`);
      const keys = Object.keys(hud.boxes).filter(k => hud.boxes[k]);
      const overlaps = [];
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
        if (boxesOverlap(hud.boxes[keys[i]], hud.boxes[keys[j]])) overlaps.push(`${keys[i]}~${keys[j]}`);
      }
      assert.deepEqual(overlaps, [], `HUD saling menimpa: ${overlaps.join(', ')}`);
      return { loadingVisibleEarly, dockLabels: hud.dockLabels, overlap: overlaps };
    });

    await scenario('objective-panel-toggle', async () => {
      await page.keyboard.press('Tab');
      await page.waitForFunction(() => document.querySelector('[data-mg-objective-panel]')?.hidden === true);
      assert.ok(await page.locator('.mg-objective-edge').isVisible(), 'Tab tepi muncul saat collapsed');
      await capture('objective-collapsed');
      await page.locator('.mg-objective-edge').click();
      await page.waitForFunction(() => document.querySelector('[data-mg-objective-panel]')?.hidden === false);
      await capture('objective-expanded');
      return { tabCollapsed: true, edgeReopened: true };
    });

    await scenario('tasks-modal-and-tab-isolation', async () => {
      await page.locator('[data-mg-open-tasks]').first().click();
      await page.locator('.mg-task-stats').waitFor();
      const stats = (await page.locator('.mg-task-stats').innerText()).replace(/\s+/g, ' ');
      assert.match(stats, /Lentera/);
      assert.match(stats, /Artefak/);
      assert.match(stats, /XP/);
      const openBefore = await page.evaluate(() => !document.querySelector('[data-mg-objective-panel]')?.hidden);
      await page.keyboard.press('Tab');
      const openAfter = await page.evaluate(() => !document.querySelector('[data-mg-objective-panel]')?.hidden);
      assert.equal(openAfter, openBefore, 'Tab normal saat modal terbuka');
      if (width === 1440) await capture('tasks-modal');
      await page.locator('.mg-modal-layer [data-mg-close]').first().click();
      await page.locator('.mg-task-stats').waitFor({ state: 'hidden' });
      return { stats, tabDidNotTogglePanel: true };
    });

    await scenario('confirm-exit-flow', async () => {
      await ensureFreeCursor(page);
      await page.locator('.mg-hud-round-stack [data-mg-exit]').click();
      await page.locator('[data-mg-confirm-stay]').waitFor();
      const copy = await page.locator('.mg-modal-layer').innerText();
      assert.match(copy, /Yakin kembali\?/);
      await capture('confirm-exit');
      await page.locator('[data-mg-confirm-stay]').click();
      await page.locator('[data-mg-confirm-stay]').waitFor({ state: 'hidden' });
      assert.ok((await readState(page)).active, 'Tetap di Pulau mempertahankan game');
      await ensureFreeCursor(page);
      await page.locator('.mg-hud-round-stack [data-mg-exit]').click();
      await page.locator('[data-mg-confirm-leave]').click();
      await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.view !== 'minigame', null, { timeout: 20000 });
      const leftView = await page.evaluate(() => document.querySelector('#app-shell')?.dataset.view);
      await openMinigame(page);
      await waitWorldReady(page);
      return { stayKeptGame: true, leftView };
    });

    if (width >= 1024) {
      await scenario('sit-on-bench', async () => {
        await ensureFreeCursor(page);
        const canvas = await page.locator('[data-mg-canvas]').boundingBox();
        const cx = canvas.x + canvas.width * 0.5;
        const cy = canvas.y + canvas.height * 0.6;
        await page.mouse.click(cx, cy);
        await page.waitForTimeout(350);
        assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), true, 'Pointer terkunci untuk jalan ke bangku');
        const target = { x: -11.5, z: 22.0 };
        // W bergerak ke arah (-sin yaw, -cos yaw); putar kamera lewat mousemove lock sampai menghadap target.
        let vx = cx;
        const aimAtTarget = async () => {
          for (let i = 0; i < 10; i++) {
            const cur = await readState(page);
            const want = Math.atan2(-(target.x - cur.pos.x), -(target.z - cur.pos.z));
            let d = want - cur.yaw;
            while (d > Math.PI) d -= Math.PI * 2;
            while (d < -Math.PI) d += Math.PI * 2;
            if (Math.abs(d) < 0.05) return;
            const dx = Math.max(-260, Math.min(260, -d / 0.0065));
            const nx = Math.max(60, Math.min(canvas.width - 60, vx + dx));
            if (Math.abs(nx - vx) < 1) return;
            await page.mouse.move(canvas.x + nx, canvas.y + canvas.height * 0.6);
            vx = nx;
            await page.waitForTimeout(420);
          }
        };
        await aimAtTarget();
        let cur = await readState(page);
        for (let i = 0; i < 40 && cur.nearest !== 'seat-alun-1'; i++) {
          const dist = Math.hypot(target.x - cur.pos.x, target.z - cur.pos.z);
          if (dist < 0.7) break;
          await aimAtTarget();
          await page.keyboard.down('KeyW');
          await page.waitForTimeout(dist < 2 ? 250 : 1000);
          await page.keyboard.up('KeyW');
          await page.waitForTimeout(160);
          cur = await readState(page);
        }
        assert.equal(cur.nearest, 'seat-alun-1', `Sampai di bangku alun-alun (nearest=${cur.nearest})`);
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(100);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(650);
        const seated = await readState(page);
        assert.equal(seated.seated, true, 'E saat W ditahan tetap duduk');
        await page.waitForTimeout(450);
        assert.equal((await readState(page)).seated, true, 'W ditahan tidak auto-stand');
        await page.keyboard.up('KeyW');
        await page.waitForTimeout(300);
        await capture('sit-bench');
        const orbit = Math.max(canvas.x + 60, canvas.x + vx - 190);
        await page.mouse.move(orbit, canvas.y + canvas.height * 0.6);
        await page.waitForTimeout(450);
        await capture('sit-bench-side');
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(500);
        await page.keyboard.up('KeyW');
        await page.waitForTimeout(350);
        const stood = await readState(page);
        assert.equal(stood.seated, false, 'Tekan W baru berdiri dari bangku');
        await ensureFreeCursor(page);
        return { seat: 'seat-alun-1', stayedSeatedWhileWHeld: true, stoodOnFreshW: true };
      });
    }

    await scenario('minimap-pin-toggle', async () => {
      await ensureFreeCursor(page);
      await page.locator('[data-mg-minimap-open]').click();
      await page.locator('[data-mg-map2d]').waitFor();
      const mapRects = await page.evaluate(() => {
        const pick = sel => {
          const r = document.querySelector(sel)?.getBoundingClientRect();
          return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null;
        };
        return { topRight: pick('.mg-map-top-right'), bottomBar: pick('.mg-map-bottom-bar') };
      });
      assert.ok(!boxesOverlap(mapRects.topRight, mapRects.bottomBar), 'Toolbar peta menimpa legend peta');
      const box = await page.locator('[data-mg-map2d]').boundingBox();
      assert.ok(box && box.width > 200, 'Peta lengkap terbuka');
      if (width === 1440) await capture('full-map');
      const pickMapPoint = () => page.evaluate(() => {
        const canvas = document.querySelector('[data-mg-map2d]');
        if (!canvas) return null;
        const r = canvas.getBoundingClientRect();
        const blockers = ['.mg-map-top-left', '.mg-map-top-right', '.mg-map-bottom-bar', '.mg-map-ft-drawer', '.mg-map-poi-card']
          .map(sel => document.querySelector(sel)?.getBoundingClientRect())
          .filter(Boolean);
        for (const fy of [0.55, 0.65, 0.45, 0.35, 0.75]) {
          for (const fx of [0.08, 0.12, 0.18, 0.25]) {
            const x = r.left + r.width * fx;
            const y = r.top + r.height * fy;
            const blocked = blockers.some(b => x >= b.left - 10 && x <= b.right + 10 && y >= b.top - 10 && y <= b.bottom + 10);
            if (!blocked && document.elementFromPoint(x, y) === canvas) return { x, y };
          }
        }
        return null;
      });
      const clickPoint = await pickMapPoint();
      assert.ok(clickPoint, 'Titik klik peta kosong ditemukan');
      await page.mouse.click(clickPoint.x, clickPoint.y);
      await page.waitForFunction(() => /Tujuan dipasang/.test(document.querySelector('[data-mg-toast-slot]')?.textContent || ''), null, { timeout: 6000 });
      await page.keyboard.press('Escape');
      await page.locator('[data-mg-map2d]').waitFor({ state: 'hidden' });
      await page.waitForFunction(() => (document.querySelector('[data-mg-radar-text]')?.textContent || '').startsWith('Tujuan:'));
      assert.match(await page.locator('[data-mg-radar-text]').innerText(), /^Tujuan:/);
      await page.locator('[data-mg-minimap-open]').click();
      await page.locator('[data-mg-map2d]').waitFor();
      await page.mouse.click(clickPoint.x, clickPoint.y);
      await page.waitForFunction(() => /Tujuan dihapus/.test(document.querySelector('[data-mg-toast-slot]')?.textContent || ''), null, { timeout: 6000 });
      await page.keyboard.press('Escape');
      await page.locator('[data-mg-map2d]').waitFor({ state: 'hidden' });
      await page.waitForFunction(() => !(document.querySelector('[data-mg-radar-text]')?.textContent || '').startsWith('Tujuan:'));
      return { placed: true, radarText: 'Tujuan: ...', removed: true };
    });

    if (width === 1440 || width === 375) {
      await scenario('weather-time-matrix', async () => {
        await ensureFreeCursor(page);
        const combos = width === 1440
          ? [['berawan', 'pagi'], ['berawan', 'senja'], ['berawan', 'malam'], ['cerah', 'pagi'], ['cerah', 'senja'], ['cerah', 'malam']]
          : [['berawan', 'pagi'], ['cerah', 'malam']];
        const results = [];
        for (const [weather, mood] of combos) {
          for (let i = 0; i < 2; i++) {
            if (!(await page.locator('.mg-ambience-pop').isVisible().catch(() => false))) await page.locator('[data-mg-toggle-ambience]').click();
            await page.locator(`[data-mg-weather="${weather}"]`).click();
          }
          if (!(await page.locator('.mg-ambience-pop').isVisible().catch(() => false))) await page.locator('[data-mg-toggle-ambience]').click();
          await page.locator(`[data-mg-sky="${mood}"]`).click();
          assert.equal(await page.locator('[data-mg-weather="lampion"]').count(), 0, 'Lampion bukan opsi cuaca');
          const snowDisabled = await page.locator('[data-mg-snow-toggle]').isDisabled();
          assert.equal(snowDisabled, weather === 'cerah', 'Salju hanya nonaktif saat Cerah');
          if (await page.locator('.mg-ambience-pop').isVisible().catch(() => false)) await page.locator('[data-mg-toggle-ambience]').click();
          const targetNight = mood === 'malam' ? 1 : mood === 'senja' ? 0.25 : 0;
          await page.waitForFunction(target => {
            const s = window.__sapaMinigameState?.();
            return Boolean(s) && Math.abs((s.night ?? 0) - target) < 0.08;
          }, targetNight, { timeout: 20000 });
          await page.waitForTimeout(250);
          await capture(`weather-${weather}-${mood}`);
          results.push(`${weather}/${mood}`);
        }
        return { combos: results };
      });
    }

    if (width >= 1024) {
      await scenario('pointer-lock-wasd-pause', async () => {
        await ensureFreeCursor(page);
        const canvas = await page.locator('[data-mg-canvas]').boundingBox();
        const cx = canvas.x + canvas.width * 0.5;
        const cy = canvas.y + canvas.height * 0.6;
        await page.mouse.click(cx, cy);
        await page.waitForTimeout(350);
        const locked = await page.evaluate(() => document.pointerLockElement === document.querySelector('[data-mg-canvas]'));
        assert.ok(locked, 'Klik kanvas mengunci pointer');
        assert.ok(await page.locator('[data-mg-lock-hint]').isHidden(), 'Hint klik hilang saat terkunci');
        const before = await readState(page);
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(800);
        const moving = await readState(page);
        await page.mouse.click(cx, cy, { button: 'right' });
        await page.waitForTimeout(650);
        const afterContext = await readState(page);
        await page.keyboard.up('KeyW');
        const moveDist = (a, b) => (a?.pos && b?.pos ? Math.hypot(b.pos.x - a.pos.x, b.pos.z - a.pos.z) : 0);
        assert.ok(moveDist(before, moving) > 0.15, `W tidak menggerakkan pemain saat terkunci (${moveDist(before, moving).toFixed(3)})`);
        assert.ok(moveDist(moving, afterContext) > 0.15, `W berhenti setelah contextmenu (${moveDist(moving, afterContext).toFixed(3)})`);

        // Native Esc release (simulated) opens Pengaturan; W while held must not keep moving
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(300);
        await page.evaluate(() => document.exitPointerLock());
        await page.locator('.mg-pause-card').waitFor({ timeout: 5000 });
        await page.keyboard.up('KeyW');
        const pausedPos = await readState(page);
        await page.waitForTimeout(450);
        const settledPos = await readState(page);
        assert.ok(moveDist(pausedPos, settledPos) < 0.06, 'Pemain tidak nyangkut jalan di Pengaturan');

        // Esc keyboard closes UI without auto-relock and shows the hint
        await page.waitForTimeout(320);
        await page.keyboard.press('Escape');
        await page.locator('.mg-pause-card').waitFor({ state: 'hidden', timeout: 4000 });
        assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), false, 'Esc tidak auto-relock');
        assert.ok(await page.locator('[data-mg-lock-hint]').isVisible(), 'Hint klik muncul setelah Esc');

        // Click canvas locks again; T opens Tugas and releases lock; closing via click relocks
        await page.mouse.click(cx, cy);
        await page.waitForTimeout(350);
        assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), true, 'Klik kanvas lock lagi');
        await page.keyboard.press('KeyT');
        await page.locator('.mg-task-stats').waitFor();
        assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), false, 'Modal Tugas melepas lock');
        await page.locator('.mg-modal-layer [data-mg-close]').first().click();
        await page.locator('.mg-task-stats').waitFor({ state: 'hidden' });
        await page.waitForTimeout(250);
        assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), true, 'Tutup modal via klik relock');
        await ensureFreeCursor(page);

        // W runs again after pause/modal transitions
        const reBefore = await readState(page);
        await page.keyboard.down('KeyW');
        await page.waitForTimeout(800);
        const reAfter = await readState(page);
        await page.keyboard.up('KeyW');
        assert.ok(moveDist(reBefore, reAfter) > 0.15, 'W jalan lagi setelah kembali ke play');
        return { pointerLockedHeadless: locked, contextmenuKeptWalking: true, escReleasedWithoutRelock: true };
      });

      await scenario('graphics-transition-normal', async () => {
        await ensureFreeCursor(page);
        await page.locator('.mg-hud-round-stack [data-mg-open-pause]').click();
        await page.locator('.mg-pause-card').waitFor();
        await page.locator('[data-mg-pause-view="graphics"]').click();
        const presetBtns = page.locator('[data-mg-gfx-preset]');
        const count = await presetBtns.count();
        let target = null;
        for (let i = 0; i < count; i++) {
          const btn = presetBtns.nth(i);
          if (!(await btn.getAttribute('class') || '').includes('is-active')) { target = btn; break; }
        }
        assert.ok(target, 'Ada preset grafis lain');
        const presetKey = await target.getAttribute('data-mg-gfx-preset');
        await target.click();
        await page.locator('[data-mg-gfx-apply]:enabled').click();
        await page.waitForFunction(() => document.querySelector('[data-mg-cloud-curtain]')?.classList.contains('is-loading'), null, { timeout: 8000 });
        await capture('gfx-transition');
        const useAriaValue = await page.locator('[data-mg-cloud-bar]').getAttribute('aria-valuenow');
        await page.locator('[data-mg-cloud-curtain]').waitFor({ state: 'hidden', timeout: 20000 });
        await page.locator('.mg-pause-card').waitFor();
        const saved = await page.evaluate(() => {
          const session = JSON.parse(localStorage.getItem('sapa-asia.session.v2') || 'null');
          const raw = JSON.parse(localStorage.getItem(`sapa-asia.minigame.v1.${session?.id || 'guest'}`) || '{}');
          return raw?.graphics?.preset || null;
        });
        assert.equal(saved, presetKey, 'Preset grafis tersimpan');
        await page.locator('.mg-pause-card [data-mg-pause-view="main"]').click();
        await page.locator('.mg-pause-card [data-mg-close]').click();
        await page.locator('.mg-pause-card').waitFor({ state: 'hidden' });
        return { presetKey, saved, cloudBarAriaValue: useAriaValue };
      });

      await scenario('controls-copy', async () => {
        await ensureFreeCursor(page);
        await page.locator('.mg-hud-round-stack [data-mg-open-pause]').click();
        await page.locator('.mg-pause-card').waitFor();
        await page.locator('[data-mg-pause-view="controls"]').click();
        const copy = await page.locator('.mg-pause-card').innerText();
        assert.ok(!/klik kanan/i.test(copy), 'Tidak ada Klik Kanan di panduan kontrol');
        assert.match(copy, /Tab/);
        assert.match(copy, /Esc/);
        assert.match(copy, /Mouse/);
        if (width === 1440) await capture('controls-guide');
        await page.locator('.mg-pause-card [data-mg-pause-view="main"]').click();
        await page.locator('.mg-pause-card').waitFor();
        return { hasMouse: true, hasTab: true, hasEsc: true };
      });

      await scenario('music-panel-and-network', async () => {
        const label = () => page.locator('[data-mg-track-label]').innerText();
        const first = (await label()).trim();
        await page.locator('[data-mg-music-next]').click();
        const second = (await label()).trim();
        await page.locator('[data-mg-music-next]').click();
        const third = (await label()).trim();
        await page.locator('[data-mg-music-prev]').click();
        const back = (await label()).trim();
        assert.notEqual(first, second);
        assert.notEqual(second, third);
        assert.equal(back, second);
        await page.locator('[data-mg-music-order="shuffle"]').click();
        await page.locator('[data-mg-music-order="repeat"]').click();
        await page.locator('[data-mg-music-order="order"]').click();
        if (width === 1440) await capture('music-panel');
        await page.locator('.mg-pause-card [data-mg-close]').click();
        await page.locator('.mg-pause-card').waitFor({ state: 'hidden' });
        return { labels: [first, second, third, back], media: report.mediaResponses };
      });

      await scenario('characters-and-accessories', async () => {
        await ensureFreeCursor(page);
        await page.locator('.mg-hud-round-stack [data-mg-open-chars]').click();
        await page.locator('[data-mg-char-tab="accessory"]').waitFor();
        await page.locator('[data-mg-char-tab="accessory"]').click();
        await page.locator('[data-mg-char-pose="sit"]').click();
        for (const acc of ['caping', 'kite-glider', 'curator-cape']) {
          const btn = page.locator(`[data-mg-accessory="${acc}"]`);
          await btn.waitFor();
          assert.ok(!(await btn.isDisabled()), `Aksesori ${acc} terbuka setelah seed`);
          await btn.click();
          await page.waitForTimeout(450);
          await capture(`accessory-${acc}`);
        }
        await page.locator('[data-mg-char-tab="character"]').click();
        await page.locator('[data-mg-character="nara"]').click();
        await page.locator('[data-mg-char-pose="sit"]').click();
        await page.waitForTimeout(450);
        await capture('char-nara-sit');
        await page.locator('[data-mg-char-pose="normal"]').click();
        await page.locator('.mg-modal-layer [data-mg-close]').first().click();
        await page.locator('.mg-modal-layer .mg-sheet, .mg-modal-layer .mg-locker').first().waitFor({ state: 'hidden' }).catch(() => undefined);
        await ensureFreeCursor(page);
        return { accessories: ['caping', 'kite-glider', 'curator-cape'], characters: ['explorer', 'nara'] };
      });
    }

    if (width === 375) {
      await scenario('touch-tap-minimap-opens-map', async () => {
        await page.locator('[data-mg-minimap]').tap();
        await page.locator('[data-mg-map2d]').waitFor({ timeout: 5000 });
        await capture('full-map');
        await page.keyboard.press('Escape');
        await page.locator('[data-mg-map2d]').waitFor({ state: 'hidden' });
        return { openedByTap: true };
      });
    }

    if (width === 1440) {
      await scenario('reduced-motion-graphics-transition', async () => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await ensureFreeCursor(page);
        await page.locator('.mg-hud-round-stack [data-mg-open-pause]').click();
        await page.locator('.mg-pause-card').waitFor();
        await page.locator('[data-mg-pause-view="graphics"]').click();
        const presetBtns = page.locator('[data-mg-gfx-preset]');
        const count = await presetBtns.count();
        let target = null;
        for (let i = 0; i < count; i++) {
          const btn = presetBtns.nth(i);
          if (!(await btn.getAttribute('class') || '').includes('is-active')) { target = btn; break; }
        }
        await target.click();
        await page.locator('[data-mg-gfx-apply]:enabled').click();
        await page.waitForTimeout(60);
        await capture('gfx-transition-reduced');
        await page.locator('[data-mg-cloud-curtain]').waitFor({ state: 'hidden', timeout: 15000 });
        const transition = await page.evaluate(() => {
          const wing = document.querySelector('.mg-cloud-wing');
          return wing ? getComputedStyle(wing).transitionProperty + ' ' + getComputedStyle(wing).transitionDuration : 'missing';
        });
        await page.locator('.mg-pause-card [data-mg-pause-view="main"]').click();
        await page.locator('.mg-pause-card [data-mg-close]').click();
        await page.locator('.mg-pause-card').waitFor({ state: 'hidden' });
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        return { wingTransition: transition };
      });

      await scenario('ctx-lost-recovery', async () => {
        await ensureFreeCursor(page);
        await page.evaluate(() => {
          const canvas = document.querySelector('[data-mg-canvas]');
          canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
        });
        await page.locator('[data-mg-ctx-lost]').waitFor({ timeout: 4000 });
        assert.ok(await page.locator('[data-mg-ctx-lost]').isVisible(), 'Overlay konteks hilang tampil');
        await capture('ctx-lost');
        await page.locator('[data-mg-retry-3d]').click();
        await page.locator('[data-mg-ctx-lost]').waitFor({ state: 'hidden', timeout: 5000 });
        await waitWorldReady(page);
        const after = await readState(page);
        assert.equal(after.active, true, 'Pulau 3D aktif lagi setelah pulihkan');
        assert.ok(after.pos, 'Posisi pemain tersedia setelah remount');
        await capture('ctx-restored');
        return { overlayShown: true, remounted: true };
      });

      await scenario('error-state-webgl-fallback', async () => {
        const fallbackPage = await browser.newPage({ viewport, reducedMotion: 'reduce' });
        const fallbackErrors = [];
        fallbackPage.on('pageerror', error => fallbackErrors.push(error.message));
        try {
          await fallbackPage.addInitScript(() => {
            const original = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
              if (/webgl/i.test(String(type))) return null;
              return original.call(this, type, ...rest);
            };
          });
          await registerAndEnter(fallbackPage);
          await openMinigame(fallbackPage);
          await fallbackPage.locator('[data-mg-fallback]').waitFor({ timeout: 45000 });
          await fallbackPage.screenshot({ path: join(screensDir, `fallback-${width}.png`) });
          report.screenshots.push(join('screens', `fallback-${width}.png`));
          assert.ok(await fallbackPage.locator('[data-mg-fallback]').isVisible());
          return { fallbackVisible: true, errors: fallbackErrors };
        } finally {
          await fallbackPage.close();
        }
      });
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    report.overflow = overflow;
    report.expectedConsole = [];
    const unexpected = report.errors.filter(event => !report.expectedConsole.includes(event));
    assert.deepEqual(unexpected, [], 'Unexpected console errors');
    assert.deepEqual(report.failedRequests, [], 'Unexpected failed requests');
    assert.ok(overflow <= 1, `Page overflow ${overflow}px`);
    const failedScenarios = report.scenarios.filter(s => s.status === 'FAIL');
    assert.deepEqual(failedScenarios, [], 'Ada skenario FAIL');
    report.status = 'PASS';
  } catch (error) {
    report.failure = error.stack;
    await capture('failure').catch(() => undefined);
  } finally {
    await page.close();
  }
  await writeFile(join(output, `${noWebGL ? 'fallback' : headed ? 'headed' : 'matrix'}-${width}.json`), JSON.stringify(report, null, 2) + '\n');
  process.stdout.write(`${width} ${report.status}${report.failure ? ' ' + report.failure.split('\n')[0] : ''}\n`);
  return report;
}

const reports = [];
try {
  for (const width of widths) reports.push(await runViewport(width));
} finally {
  await browser.close();
}
await writeFile(join(output, 'verify-report.json'), JSON.stringify(reports, null, 2) + '\n');
if (reports.some(report => report.status !== 'PASS')) process.exitCode = 1;
