import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { getPitCenter, BASE_WIDTH, BASE_HEIGHT } from '../globeskip/congklak/render.mjs';

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const { startPreviewServer } = await import('../preview.mjs');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, '..', 'evidence', 'congklak-2026-12-30');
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
    page.waitForURL(/\/dashboard/, { timeout: 20000 }),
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

async function openCongklak(page) {
  await page.locator('[data-test="game-card-congklak-challenge"]').click();
  await page.locator('[data-test="congklak-game"]').waitFor({ timeout: 15000 });
  await page.locator('[data-test="congklak-menu-screen"]').waitFor({ timeout: 10000 });
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function shot(page, file) {
  await page.screenshot({ path: join(OUT, file), timeout: 45000, animations: 'disabled' });
  report.screenshots.push(file);
}

async function clickCanvasPit(page, pit) {
  const canvas = page.locator('[data-test="congklak-canvas"]');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  assert.ok(box, 'kanvas congklak tidak ditemukan');
  const center = getPitCenter(pit);
  const clientX = box.x + (center.x / BASE_WIDTH) * box.width;
  const clientY = box.y + (center.y / BASE_HEIGHT) * box.height;
  await page.mouse.click(clientX, clientY);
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
      const email = `qa-congklak-${width}-${Date.now()}@gmail.com`;
      const password = 'CongklakQaPass2026';
      await registerVerifiedAccount(email, password, 'Penguji Congklak');
      const userId = await login(page, email, password);
      await page.evaluate((id) => {
        localStorage.setItem(`sapa-asia:minigame-tour:v1:${id}`, 'done');
      }, userId);
      await page.goto(`${base}/dashboard?tab=minigame`, { waitUntil: 'domcontentloaded' });
      await waitHub(page);
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});

      const hub = await page.evaluate(() => ({
        cards: document.querySelectorAll('[data-test="games-hub-grid"] > *').length,
        congklakCard: !!document.querySelector('[data-test="game-card-congklak-challenge"]'),
        oldCard: !!document.querySelector('[data-test="game-card-rare-picks"]'),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      }));
      assert.equal(hub.cards, 7, 'hub harus memiliki 7 kartu');
      assert.equal(hub.congklakCard, true, 'kartu Congklak Challenge hilang');
      assert.equal(hub.oldCard, false, 'kartu Pilihan Langka masih ada');
      assert.ok(hub.overflowX <= 1, `hub overflowX ${hub.overflowX}`);
      report.checks.push(`[${tag}] hub 7 kartu, Congklak Challenge ada, Pilihan Langka hilang`);

      await openCongklak(page);
      const menu = await page.evaluate(() => {
        const shell = document.querySelector('[data-test="congklak-game"]');
        const text = shell?.innerText || '';
        const visible = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        };
        return {
          title: /Congklak Challenge/.test(text),
          emDash: text.includes('\u2014'),
          removedCopy: /MINI-GAME NUSANTARA|PERMAINAN TRADISIONAL INDONESIA|Tutorial Interaktif/.test(text),
          tutorialLabel: document.querySelector('[data-test="congklak-tutorial-btn"]')?.innerText.trim() || '',
          buttons: ['play-btn', 'tutorial-btn', 'stats-btn', 'settings-btn', 'rules-btn'].filter((k) =>
            visible(`[data-test="congklak-${k}"]`),
          ),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.equal(menu.title, true, 'judul Congklak Challenge tidak tampil');
      assert.equal(menu.emDash, false, 'copy menu mengandung em-dash');
      assert.equal(menu.removedCopy, false, 'teks menu yang dihapus masih tampil');
      assert.equal(menu.tutorialLabel, 'Tutorial', `label tombol tutorial ${menu.tutorialLabel}`);
      assert.equal(menu.buttons.length, 5, `tombol menu tidak lengkap: ${JSON.stringify(menu.buttons)}`);
      assert.ok(menu.overflowX <= 1, `menu overflowX ${menu.overflowX}`);
      await shot(page, `menu-${tag}.png`);
      report.checks.push(`[${tag}] menu 5 tombol, overflowX=${menu.overflowX}`);

      // Rules & Stats screens
      await page.locator('[data-test="congklak-rules-btn"]').click();
      await page.locator('[data-test="congklak-rules-screen"]').waitFor({ timeout: 6000 });
      assert.match(await page.locator('[data-test="congklak-rules-screen"]').innerText(), /7 x 7/i);
      assert.ok((await overflow(page)) <= 1, 'rules overflowX');
      await page.locator('[data-test="congklak-rules-back"]').click();
      await page.locator('[data-test="congklak-menu-screen"]').waitFor({ timeout: 6000 });

      await page.locator('[data-test="congklak-stats-btn"]').click();
      await page.locator('[data-test="congklak-stats-screen"]').waitFor({ timeout: 6000 });
      await page.locator('[data-test="congklak-stats-empty"]').waitFor({ timeout: 6000 });
      assert.ok((await overflow(page)) <= 1, 'stats overflowX');
      await page.locator('[data-test="congklak-stats-back"]').click();
      await page.locator('[data-test="congklak-menu-screen"]').waitFor({ timeout: 6000 });

      // Tutorial on 1440 and 375
      if (width === 1440 || width === 375) {
        await page.locator('[data-test="congklak-tutorial-btn"]').click();
        await page.locator('[data-test="congklak-tutorial-screen"]').waitFor({ timeout: 8000 });
        await shot(page, `tutorial-${tag}.png`);
        await page.locator('[data-test="congklak-tutorial-next"]').click();
        await page.locator('[data-test="congklak-tutorial-move"]').waitFor({ timeout: 6000 });
        await page.locator('[data-test="congklak-tutorial-move"]').click();
        await page.locator('[data-test="congklak-tutorial-next"]:not([disabled])').waitFor({ timeout: 8000 });
        await page.locator('[data-test="congklak-tutorial-next"]').click();
        await page.locator('[data-test="congklak-tutorial-move"]').waitFor({ timeout: 6000 });
        await page.locator('[data-test="congklak-tutorial-move"]').click();
        await page.locator('[data-test="congklak-tutorial-next"]:not([disabled])').waitFor({ timeout: 8000 });
        await page.locator('[data-test="congklak-tutorial-next"]').click();
        await page.locator('[data-test="congklak-tutorial-move"]').waitFor({ timeout: 6000 });
        await page.locator('[data-test="congklak-tutorial-move"]').click();
        await page.locator('[data-test="congklak-tutorial-next"]:not([disabled])').waitFor({ timeout: 8000 });
        await page.locator('[data-test="congklak-tutorial-next"]').click();
        await page.locator('[data-test="congklak-tutorial-next"]:not([disabled])').waitFor({ timeout: 8000 });
        await page.locator('[data-test="congklak-tutorial-next"]').click();
        await page.locator('[data-test="congklak-mode-screen"]').waitFor({ timeout: 8000 });
        report.checks.push(`[${tag}] tutorial 5 langkah tuntas`);
      } else {
        await page.locator('[data-test="congklak-play-btn"]').click();
        await page.locator('[data-test="congklak-mode-screen"]').waitFor({ timeout: 8000 });
      }

      // Mode select: AI + Hard + Instant speed + Dark Mahogany
      await page.locator('[data-test="congklak-mode-ai"]').click();
      await page.locator('[data-test="congklak-diff-hard"]').click();
      await page.locator('[data-test="congklak-speed-instant"]').click();
      await page.locator('[data-test="congklak-theme-dark-mahogany"]').click();
      assert.ok((await overflow(page)) <= 1, 'mode overflowX');
      await shot(page, `mode-${tag}.png`);
      await page.locator('[data-test="congklak-start-btn"]').click();
      await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 8000 });
      const canvasMetrics = await page.evaluate(() => {
        const canvas = document.querySelector('[data-test="congklak-canvas"]');
        const rect = canvas?.getBoundingClientRect();
        return {
          w: rect?.width || 0,
          h: rect?.height || 0,
          pxW: canvas?.width || 0,
          pxH: canvas?.height || 0,
        };
      });
      assert.ok(canvasMetrics.w > 200 && canvasMetrics.h > 120, `kanvas bermain terlalu kecil: ${JSON.stringify(canvasMetrics)}`);
      assert.equal(canvasMetrics.pxW, 1280, 'resolusi kanvas harus 1280');
      assert.equal(canvasMetrics.pxH, 720, 'resolusi kanvas harus 720');

      // Click pit 0 on the canvas -> extra turn (7 seeds from pit 0 -> lands in store 0)
      await clickCanvasPit(page, 0);
      await page.waitForFunction(() => {
        const s0 = document.querySelector('[data-test="congklak-store-0"]')?.textContent?.trim();
        const tot = document.querySelector('[data-test="congklak-seed-total"]')?.textContent || '';
        return s0 === '1' && /Langkah\s*1\s*·\s*98\/98\s*biji/i.test(tot);
      }, undefined, { timeout: 8000 });
      assert.match(await page.locator('[data-test="congklak-turn-label"]').innerText(), /Giliran Kamu/i);

      // Hint + Save
      await page.locator('[data-test="congklak-hint-btn"]').click();
      await page.locator('[data-test="congklak-hint-box"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="congklak-save-btn"]').click();
      await page.locator('[data-test="congklak-notice-box"]').waitFor({ timeout: 5000 });

      // Click pit 1 via quick pit button (yields extra turn), then pit 2 (passes turn -> AI Hard moves)
      await page.locator('[data-test="congklak-pit-1"]').click();
      await page.waitForFunction(() => {
        const tot = document.querySelector('[data-test="congklak-seed-total"]')?.textContent || '';
        const match = /Langkah\s*(\d+)\s*·\s*98\/98\s*biji/i.exec(tot);
        return match && Number(match[1]) >= 2;
      }, undefined, { timeout: 8000 });
      const pitZero = page.locator('[data-test="congklak-pit-0"]');
      if ((await pitZero.count()) > 0 && !(await pitZero.isDisabled())) {
        await pitZero.click();
        await page.waitForFunction(() => {
          const tot = document.querySelector('[data-test="congklak-seed-total"]')?.textContent || '';
          const match = /Langkah\s*(\d+)\s*·\s*98\/98\s*biji/i.exec(tot);
          return match && Number(match[1]) >= 4;
        }, undefined, { timeout: 10000 });
      }
      assert.ok((await overflow(page)) <= 1, 'play overflowX');
      await shot(page, `play-${tag}.png`);
      report.checks.push(`[${tag}] klik kanvas lubang 1 (giliran ekstra) + saran + simpan + AI Sulit melangkah, 98/98 biji utuh`);

      // Pause + Settings + Mute + Theme switch + Resume
      await page.locator('[data-test="congklak-pause-btn"]').click();
      await page.locator('[data-test="congklak-pause-overlay"]').waitFor({ timeout: 6000 });
      await shot(page, `pause-${tag}.png`);
      await page.locator('[data-test="congklak-pause-settings"]').click();
      await page.locator('[data-test="congklak-settings-screen"]').waitFor({ timeout: 6000 });
      await page.locator('[data-test="congklak-setting-theme-natural-bamboo"]').click();
      await page.locator('[data-test="congklak-slider-master"]').evaluate((el) => {
        el.value = '55';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.locator('[data-test="congklak-setting-mute"]').click();
      await shot(page, `settings-${tag}.png`);
      await page.locator('[data-test="congklak-settings-back"]').click();
      await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 6000 });
      await page.locator('[data-test="congklak-resume-play"]').click();
      await page.waitForFunction(() => !document.querySelector('[data-test="congklak-pause-overlay"]'), undefined, { timeout: 5000 });

      // Reload & resume saved match
      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitHub(page);
      await openCongklak(page);
      await page.locator('[data-test="congklak-resume-btn"]').waitFor({ timeout: 6000 });
      await page.locator('[data-test="congklak-resume-btn"]').click();
      await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 8000 });
      assert.match(await page.locator('[data-test="congklak-seed-total"]').innerText(), /98\/98\s*biji/i);
      report.checks.push(`[${tag}] jeda, pengaturan tema/audio, & muat ulang simpanan berfungsi`);

      if (width === 1440 || width === 375) {
        // Test Local Multiplayer handover + Practice mode
        await page.locator('[data-test="congklak-top-menu"]').click();
        await page.locator('[data-test="congklak-menu-screen"]').waitFor({ timeout: 6000 });
        await page.locator('[data-test="congklak-play-btn"]').click();
        await page.locator('[data-test="congklak-mode-local"]').click();
        await page.locator('[data-test="congklak-speed-instant"]').click();
        await page.locator('[data-test="congklak-start-btn"]').click();
        await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 6000 });
        await page.locator('[data-test="congklak-pit-5"]').click();
        await page.locator('[data-test="congklak-handover-overlay"]').waitFor({ timeout: 8000 });
        await page.locator('[data-test="congklak-handover-ready"]').click();
        await page.waitForFunction(() => !document.querySelector('[data-test="congklak-handover-overlay"]'), undefined, { timeout: 5000 });
        assert.match(await page.locator('[data-test="congklak-turn-label"]').innerText(), /Pemain 2/i);

        await page.locator('[data-test="congklak-top-menu"]').click();
        await page.locator('[data-test="congklak-play-btn"]').click();
        await page.locator('[data-test="congklak-mode-practice"]').click();
        await page.locator('[data-test="congklak-start-btn"]').click();
        await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 6000 });
        assert.match(await page.locator('[data-test="congklak-screen-pill"]').innerText(), /Latihan/i);
        report.checks.push(`[${tag}] mode Lokal 2 Pemain (serah terima giliran) & Latihan berjalan lancar`);
      }

      if (width === 1440) {
        // Play a full Easy AI match on Instant speed until Result screen + check Stats updated
        await page.locator('[data-test="congklak-top-menu"]').click();
        await page.locator('[data-test="congklak-play-btn"]').click();
        await page.locator('[data-test="congklak-mode-ai"]').click();
        await page.locator('[data-test="congklak-diff-easy"]').click();
        await page.locator('[data-test="congklak-speed-instant"]').click();
        await page.locator('[data-test="congklak-start-btn"]').click();
        await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 6000 });

        for (let step = 0; step < 400; step++) {
          const done = await page.locator('[data-test="congklak-result-screen"]').count();
          if (done > 0) break;
          const enabledPit = page.locator('[data-test="congklak-pit-row"] button:not([disabled])').first();
          if ((await enabledPit.count()) > 0) {
            await enabledPit.click();
          } else {
            await page.waitForTimeout(90);
          }
        }
        await page.locator('[data-test="congklak-result-screen"]').waitFor({ timeout: 10000 });
        assert.ok((await overflow(page)) <= 1, 'result overflowX');
        await shot(page, `result-${tag}.png`);

        await page.locator('[data-test="congklak-result-menu"]').click();
        await page.locator('[data-test="congklak-menu-screen"]').waitFor({ timeout: 6000 });
        await page.locator('[data-test="congklak-stats-btn"]').click();
        await page.locator('[data-test="congklak-stats-screen"]').waitFor({ timeout: 6000 });
        assert.equal(await page.locator('[data-test="congklak-stats-empty"]').count(), 0, 'statistik harus terisi setelah laga selesai');
        await shot(page, `stats-${tag}.png`);
        report.checks.push(`[${tag}] laga AI Mudah selesai penuh hingga layar hasil & statistik tercatat`);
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
if (report.failures.length || report.consoleErrors.length || report.pageErrors.length || report.failedRequests.length) process.exitCode = 1;
