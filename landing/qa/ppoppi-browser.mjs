import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { todayIso } from '../globeskip/data-loader.mjs';
import { getShapeGeometry } from '../globeskip/ppoppi/shapes.mjs';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../globeskip/ppoppi/data.mjs';

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const { startPreviewServer } = await import('../preview.mjs');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, '..', 'evidence', 'ppoppi-2026-12-30');
const ONLY_WIDTH = process.argv[3] ? Number(process.argv[3]) : 0;
await mkdir(OUT, { recursive: true });

const mailboxOtps = [];
const preview = await startPreviewServer({
  port: 0,
  tokenRouterKey: '',
  geminiApiKey: '',
  authOptions: {
    logLocal(msg) {
      const match = /Kode (?:OTP|reset) untuk ([^:]+): (\d{6})/.exec(String(msg));
      if (match) mailboxOtps.push({ to: match[1].trim(), otp: match[2] });
    },
  },
});
const base = preview.url.replace(/\/landing\/$/, '');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

const report = { checks: [], failures: [], consoleErrors: [], pageErrors: [], failedRequests: [], screenshots: [] };
const viewports = [[375, 812], [768, 1024], [1024, 900], [1440, 900]].filter(([w]) => !ONLY_WIDTH || w === ONLY_WIDTH);

const isoToday = todayIso();
const triangleGeom = getShapeGeometry('triangle');

function takeOtp(email) {
  const idx = mailboxOtps.findIndex((item) => item.to === email);
  assert.ok(idx >= 0, `OTP not captured for ${email}`);
  return mailboxOtps.splice(idx, 1)[0].otp;
}

async function registerVerifiedAccount(email, password, name) {
  const challengeRes = await fetch(`${base}/api/auth/challenge`);
  assert.equal(challengeRes.status, 200, 'challenge request failed');
  const { challenge } = await challengeRes.json();
  await new Promise((resolve) => setTimeout(resolve, 1400));
  const regRes = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, challenge, website: '' }),
  });
  assert.equal(regRes.status, 202, `register failed: ${regRes.status}`);
  const otp = takeOtp(email);
  const verifyRes = await fetch(`${base}/api/auth/verify-email`, {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp, website: '' }),
  });
  assert.equal(verifyRes.status, 200, `verify failed: ${verifyRes.status}`);
}

async function login(page, email, password) {
  await page.goto(`${base}/masuk?next=${encodeURIComponent('/dashboard?tab=atlas')}`, { waitUntil: 'domcontentloaded' });
  await page.locator('#panel-login #login-email').waitFor({ timeout: 15000 });
  await page.fill('#login-email', email);
  await page.fill('#login-password', password);
  await Promise.all([
    page.waitForURL(/\/dashboard/, { timeout: 30000, waitUntil: 'domcontentloaded' }),
    page.click('#panel-login button[type="submit"]'),
  ]);
  await page.locator('#app-shell:not([hidden])').waitFor({ timeout: 20000 });
  const onboarding = page.locator('#dashboard-onboarding[open]');
  if (await onboarding.count()) {
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#dashboard-onboarding[open]'), undefined, { timeout: 5000 }).catch(() => {});
  }
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('sapa-asia.session.v2') || 'null'));
  return session?.id || '';
}

async function waitHub(page) {
  await page.locator('#view-minigame:not([hidden])').waitFor({ timeout: 15000 });
  await page.locator('#gs-root [data-test="games-hub-grid"]').waitFor({ timeout: 20000 });
}

async function openPpoppi(page) {
  await page.locator('[data-test="game-card-ppoppi"]').click();
  await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 15000 });
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function shot(page, file) {
  try {
    await page.screenshot({ path: join(OUT, file), timeout: 60000, animations: 'disabled' });
  } catch {
    await page.screenshot({ path: join(OUT, file), timeout: 60000 });
  }
  report.screenshots.push(file);
}

async function carveShape(page, geom, maxPoints = 0) {
  const canvas = page.locator('[data-test="ppoppi-canvas"]');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  assert.ok(box && box.width > 50 && box.height > 50, 'kanvas ppoppi tidak terlihat');
  const mapPt = (pt) => ({
    x: box.x + (pt.x / CANVAS_WIDTH) * box.width,
    y: box.y + (pt.y / CANVAS_HEIGHT) * box.height,
  });
  const pts = geom.points;
  const limit = maxPoints > 0 ? Math.min(maxPoints, pts.length) : pts.length;
  const first = mapPt(pts[0]);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  for (let i = 1; i < limit; i += 1) {
    const target = mapPt(pts[i]);
    await page.mouse.move(target.x, target.y);
    if (i % 3 === 0) await page.waitForTimeout(9);
  }
  await page.mouse.up();
}

try {
  for (const [width, height] of viewports) {
    const tag = `${width}`;
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') report.consoleErrors.push(`[${tag}] ${msg.text()}`);
    });
    page.on('pageerror', (err) => report.pageErrors.push(`[${tag}] ${err.message}`));
    page.on('requestfailed', (req) => report.failedRequests.push(`[${tag}] FAIL ${req.url()} ${req.failure()?.errorText || ''}`));
    page.on('response', (res) => {
      if (res.status() >= 400) report.failedRequests.push(`[${tag}] ${res.status()} ${res.url()}`);
    });
    try {
      const email = `qa-ppoppi-${width}-${Date.now()}@gmail.com`;
      const password = 'PpoppiQaPass2026';
      await registerVerifiedAccount(email, password, 'Penguji Ppoppi');
      const userId = await login(page, email, password);
      await page.evaluate((id) => {
        localStorage.setItem(`sapa-asia:minigame-tour:v1:${id}`, 'done');
      }, userId);
      await page.goto(`${base}/dashboard?tab=minigame`, { waitUntil: 'domcontentloaded' });
      await waitHub(page);
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});

      const hub = await page.evaluate(() => ({
        cards: document.querySelectorAll('[data-test="games-hub-grid"] > *').length,
        ppoppiCard: !!document.querySelector('[data-test="game-card-ppoppi"]'),
        oldCard: !!document.querySelector('[data-test="game-card-population-higher-lower"]'),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      }));
      assert.equal(hub.cards, 7, 'hub harus memiliki 7 kartu');
      assert.equal(hub.ppoppiCard, true, 'kartu PPOPPI hilang');
      assert.equal(hub.oldCard, false, 'kartu Populasi lama masih ada');
      assert.ok(hub.overflowX <= 1, `hub overflowX ${hub.overflowX}`);
      report.checks.push(`[${tag}] hub 7 kartu, PPOPPI ada, Populasi lama hilang`);

      await openPpoppi(page);
      const menu = await page.evaluate(() => {
        const shell = document.querySelector('.ppoppi-shell');
        const text = shell?.innerText || '';
        const visible = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        };
        return {
          title: /PPOPPI/.test(text),
          emDash: text.includes('\u2014'),
          korean: /[가-힣]/.test(text),
          buttons: ['ppoppi-play', 'ppoppi-open-shop', 'ppoppi-open-howto', 'ppoppi-settings', 'ppoppi-mute'].filter((k) =>
            visible(`[data-test="${k}"]`),
          ),
          modes: ['classic', 'time-attack', 'practice'].filter((m) => visible(`[data-test="ppoppi-mode-${m}"]`)),
          hasDaily: !!document.querySelector('[data-test="ppoppi-mode-daily"], [data-test="ppoppi-play-daily"]'),
          hasLevels: !!document.querySelector('[data-test="ppoppi-open-levels"], [data-test="ppoppi-start-level-1"]'),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.equal(menu.title, true, 'judul PPOPPI tidak tampil');
      assert.equal(menu.emDash, false, 'copy menu mengandung em-dash');
      assert.equal(menu.korean, false, 'menu masih mengandung teks Korea');
      assert.equal(menu.buttons.length, 5, `tombol menu tidak lengkap: ${JSON.stringify(menu.buttons)}`);
      assert.equal(menu.modes.length, 3, `mode tidak lengkap: ${JSON.stringify(menu.modes)}`);
      assert.equal(menu.hasDaily, false, 'sisa UI daily masih ada');
      assert.equal(menu.hasLevels, false, 'sisa UI pilih level masih ada');
      assert.ok(menu.overflowX <= 1, `menu overflowX ${menu.overflowX}`);
      await shot(page, `menu-${tag}.png`);
      report.checks.push(`[${tag}] menu 5 tombol + 3 mode tanpa daily/level, overflowX=${menu.overflowX}`);

      // Howto screen
      await page.locator('[data-test="ppoppi-open-howto"]').click();
      await page.locator('.ppoppi-shell[data-screen="howto"]').waitFor({ timeout: 6000 });
      assert.match(await page.locator('.ppoppi-shell').innerText(), /Panduan/i);
      assert.ok((await overflow(page)) <= 1, 'howto overflowX');
      await page.locator('[data-pp-action="go-menu"]').first().click();
      await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 6000 });

      // Shop screen
      await page.locator('[data-test="ppoppi-open-shop"]').click();
      await page.locator('.ppoppi-shell[data-screen="shop"]').waitFor({ timeout: 6000 });
      const shop = await page.evaluate(() => ({
        cards: document.querySelectorAll('.pp-shop-card').length,
        owned: document.querySelectorAll('.pp-owned-badge').length,
        buyButtons: document.querySelectorAll('[data-pp-buy]').length,
        ach: document.querySelectorAll('.pp-ach-card').length,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      }));
      assert.ok(shop.cards >= 16, `kartu toko kurang: ${JSON.stringify(shop)}`);
      assert.ok(shop.owned >= 5, `item bawaan kurang: ${JSON.stringify(shop)}`);
      assert.ok(shop.buyButtons >= 6, `tombol beli kurang: ${JSON.stringify(shop)}`);
      assert.ok(shop.ach >= 6, `pencapaian kurang: ${JSON.stringify(shop)}`);
      assert.ok(shop.overflowX <= 1, `shop overflowX ${shop.overflowX}`);
      await shot(page, `shop-${tag}.png`);
      await page.locator('.ppoppi-shell [data-pp-action="go-menu"]').first().click();
      await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 6000 });
      report.checks.push(`[${tag}] panduan dan toko (${shop.cards} kartu) tampil rapi`);

      // Settings
      await page.locator('[data-test="ppoppi-settings"]').click();
      await page.locator('.ppoppi-shell[data-screen="settings"]').waitFor({ timeout: 6000 });
      await page.locator('[data-test="ppoppi-vol-master"]').evaluate((el) => {
        el.value = '55';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.locator('[data-test="ppoppi-vol-music"]').evaluate((el) => {
        el.value = '40';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.locator('[data-test="ppoppi-vol-sfx"]').evaluate((el) => {
        el.value = '70';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.locator('[data-test="ppoppi-mute"]').click();
      const savedSettings = await page.evaluate(() => JSON.parse(localStorage.getItem('globeskip:ppoppi:v1') || 'null')?.settings || null);
      assert.ok(savedSettings, 'pengaturan harus tersimpan');
      assert.equal(savedSettings.muted, true, 'mute harus tersimpan');
      assert.ok(Math.abs(savedSettings.master - 0.55) < 0.02, `master ${savedSettings.master}`);
      await page.locator('.ppoppi-shell [data-pp-action="close-settings"]').click();
      await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 6000 });
      await page.locator('[data-test="ppoppi-mute"]').click();
      report.checks.push(`[${tag}] pengaturan audio master/music/sfx + mute tersimpan`);

      // Practice: nocrack toggle, partial carve, pause/resume, reset, back to menu
      await page.locator('[data-test="ppoppi-mode-practice"]').click();
      await page.locator('[data-test="ppoppi-practice-nocrack"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="ppoppi-practice-nocrack"]').check();
      await page.locator('[data-test="ppoppi-practice-shape-triangle"]').click();
      await page.locator('[data-test="ppoppi-play"]').click();
      await page.locator('.ppoppi-shell[data-screen="playing"]').waitFor({ timeout: 8000 });
      const canvasMetrics = await page.evaluate(() => {
        const canvas = document.querySelector('[data-test="ppoppi-canvas"]');
        const rect = canvas?.getBoundingClientRect();
        return { w: rect?.width || 0, h: rect?.height || 0, pxW: canvas?.width || 0, pxH: canvas?.height || 0 };
      });
      assert.ok(canvasMetrics.w > 100 && canvasMetrics.h > 60, `kanvas bermain terlalu kecil: ${JSON.stringify(canvasMetrics)}`);
      assert.equal(canvasMetrics.pxW, 1280, 'resolusi kanvas harus 1280');
      assert.equal(canvasMetrics.pxH, 720, 'resolusi kanvas harus 720');
      assert.match(await page.locator('[data-test="ppoppi-integrity"]').innerText(), /100%/, 'Crack Meter latihan bebas harus 100%');
      await carveShape(page, triangleGeom, 46);
      await page.waitForTimeout(320);
      const progressText = (await page.locator('[data-test="ppoppi-progress"]').innerText()).trim();
      const progressNum = Number.parseFloat(progressText);
      assert.ok(progressNum > 0, `progres ukiran tidak bertambah: ${progressText}`);
      assert.ok((await overflow(page)) <= 1, 'play overflowX');
      await shot(page, `play-${tag}.png`);

      await page.locator('[data-test="ppoppi-pause"]').click();
      await page.locator('[data-test="ppoppi-pause-modal"]').waitFor({ timeout: 5000 });
      await shot(page, `pause-${tag}.png`);
      await page.locator('[data-test="ppoppi-resume"]').click();
      await page.waitForFunction(() => !document.querySelector('[data-test="ppoppi-pause-modal"]'), undefined, { timeout: 5000 });
      const progressAfterResume = Number.parseFloat((await page.locator('[data-test="ppoppi-progress"]').innerText()).trim());
      assert.ok(progressAfterResume >= progressNum, `progres hilang setelah jeda: ${progressNum} -> ${progressAfterResume}`);

      await page.locator('[data-test="ppoppi-practice-reset"]').click();
      await page.waitForTimeout(250);
      assert.equal((await page.locator('[data-test="ppoppi-progress"]').innerText()).trim(), '0%', 'reset latihan harus mengembalikan progres ke 0%');
      await page.locator('[data-test="ppoppi-menu-btn"]').click();
      await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 6000 });
      report.checks.push(`[${tag}] latihan: kanvas 1280x720, progres ${progressText}, jeda/lanjut, reset`);

      if (width === 1440) {
        // Classic stage 1 full carve to result
        await page.locator('[data-test="ppoppi-mode-classic"]').click();
        await page.locator('[data-test="ppoppi-play"]').click();
        await page.locator('.ppoppi-shell[data-screen="playing"]').waitFor({ timeout: 8000 });
        assert.match(await page.locator('.pp-hud .pp-tag').innerText(), /Klasik/i);
        await carveShape(page, triangleGeom);
        await page.locator('[data-test="ppoppi-result"]').waitFor({ timeout: 15000 });
        const result = await page.evaluate(() => ({
          score: Number(document.querySelector('[data-test="ppoppi-final-score"]')?.textContent || 0),
          starsFilled: document.querySelectorAll('.pp-result-stars .pp-star.is-filled').length,
          nextLevel: !!document.querySelector('[data-test="ppoppi-next-level"]'),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        }));
        assert.ok(result.score > 0, `skor hasil harus > 0: ${JSON.stringify(result)}`);
        assert.ok(result.starsFilled >= 1, `bintang harus >= 1: ${JSON.stringify(result)}`);
        assert.equal(result.nextLevel, true, 'tahap berikutnya harus terbuka');
        assert.ok(result.overflowX <= 1, `result overflowX ${result.overflowX}`);
        await shot(page, `result-${tag}.png`);
        const savedState = await page.evaluate(() => JSON.parse(localStorage.getItem('globeskip:ppoppi:v1') || 'null'));
        assert.equal(savedState.classicLevels['1'].completed, true, 'tahap 1 harus tercatat selesai');
        assert.ok(savedState.classicLevels['1'].stars >= 1, 'bintang tahap 1 harus tersimpan');
        assert.equal(savedState.classicLevels['2'].unlocked, true, 'tahap 2 harus terbuka di simpanan');
        report.checks.push(`[${tag}] klasik tahap 1 selesai penuh: skor ${result.score}, ${result.starsFilled} bintang, tahap 2 terbuka`);

        // Completed run records hub daily completion + collection reward
        const completion = await page.evaluate((dateIso) => {
          const mini = JSON.parse(localStorage.getItem('globeskip:minigames:v1') || 'null');
          const col = JSON.parse(localStorage.getItem('globeskip:collection:v1') || 'null');
          const pp = JSON.parse(localStorage.getItem('globeskip:ppoppi:v1') || 'null');
          return {
            dailyDone: Boolean(mini?.ppoppiDaily?.[dateIso]?.completed),
            ppoppiExtracted: col?.stats?.ppoppiExtracted || 0,
            gamesByType: col?.stats?.gamesPlayedByType?.ppoppi || 0,
            hasDailyBest: Boolean(pp?.stats && Object.prototype.hasOwnProperty.call(pp.stats, 'dailyBestByDate')),
          };
        }, isoToday);
        assert.equal(completion.dailyDone, true, `ppoppiDaily ${isoToday} harus completed`);
        assert.equal(completion.hasDailyBest, false, 'state dailyBestByDate harus sudah hilang');
        assert.ok(completion.ppoppiExtracted >= 1, `koleksi ppoppiExtracted harus bertambah ${JSON.stringify(completion)}`);
        assert.ok(completion.gamesByType >= 1, `koleksi gamesPlayedByType.ppoppi harus bertambah ${JSON.stringify(completion)}`);
        report.checks.push(`[${tag}] run klasik selesai mencatat harian hub ${isoToday}, koleksi ppoppiExtracted=${completion.ppoppiExtracted}`);

        // Reload persistence: stage progress survives without level-select UI
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitHub(page);
        await openPpoppi(page);
        assert.equal(await page.locator('[data-test="ppoppi-open-levels"]').count(), 0, 'tidak boleh ada tombol level select');
        const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('globeskip:ppoppi:v1') || 'null'));
        assert.equal(persisted.classicLevels['1'].completed, true, 'tahap 1 harus bertahan setelah reload');
        assert.ok(persisted.classicLevels['1'].stars >= 1, 'bintang tahap 1 harus bertahan setelah reload');
        assert.equal(persisted.classicLevels['2'].unlocked, true, 'tahap 2 harus tetap terbuka setelah reload');
        await page.locator('[data-test="ppoppi-mode-classic"]').click();
        await page.locator('[data-test="ppoppi-play"]').click();
        await page.locator('.ppoppi-shell[data-screen="playing"]').waitFor({ timeout: 8000 });
        assert.match(await page.locator('.pp-hud .pp-tag').innerText(), /Klasik/i);
        await page.locator('[data-test="ppoppi-menu-btn"]').click();
        await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 6000 });
        report.checks.push(`[${tag}] simpanan lokal bertahan setelah muat ulang`);
      } else {
        // Small viewports: classic start + exit works
        await page.locator('[data-test="ppoppi-mode-classic"]').click();
        await page.locator('[data-test="ppoppi-play"]').click();
        await page.locator('.ppoppi-shell[data-screen="playing"]').waitFor({ timeout: 8000 });
        assert.match(await page.locator('.pp-hud .pp-tag').innerText(), /Klasik/i);
        assert.ok((await overflow(page)) <= 1, 'classic play overflowX');
        await page.locator('[data-test="ppoppi-menu-btn"]').click();
        await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 6000 });
        report.checks.push(`[${tag}] klasik bisa dimulai dan kembali ke menu`);
      }
    } catch (err) {
      report.failures.push(`[${tag}] ${err.message}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await preview.close();
}

report.screenshots = [...new Set(report.screenshots)];
await writeFile(join(OUT, ONLY_WIDTH ? `qa-report-${ONLY_WIDTH}.json` : 'qa-report.json'), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      checks: report.checks,
      failures: report.failures,
      consoleErrors: report.consoleErrors,
      pageErrors: report.pageErrors,
      failedRequests: report.failedRequests,
      screenshots: report.screenshots,
    },
    null,
    2,
  ),
);
if (report.failures.length || report.consoleErrors.length || report.pageErrors.length || report.failedRequests.length) {
  process.exitCode = 1;
}
