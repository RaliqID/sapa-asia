import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const { startPreviewServer } = await import('../preview.mjs');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, '..', 'evidence', 'asia-only-2026-12-29');
await mkdir(OUT, { recursive: true });

const ASIA_REGIONS = ['All', 'Eastern Asia', 'South-Eastern Asia', 'Southern Asia', 'Central Asia', 'Western Asia'];
const BANNED_CONTINENTS = /\b(Dunia|Amerika|Eropa|Afrika|Oseania|World)\b/i;
const BANNED_PULAU = /Detektif|Kuis Lentera|waktu tercepat|waktu terbaik|sidang saksi|deduksi kasus/i;
const viewports = [[375, 812], [768, 1024], [1024, 900], [1440, 900]];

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

function takeOtp(email) {
  const idx = mailboxOtps.findIndex(item => item.to === email);
  assert.ok(idx >= 0, `OTP not captured for ${email}`);
  return mailboxOtps.splice(idx, 1)[0].otp;
}

const qaEmail = `qa-asia-only-${Date.now()}@gmail.com`;
const qaPassword = 'AsiaOnlyQaPass2026';
{
  const challengeRes = await fetch(`${base}/api/auth/challenge`);
  assert.equal(challengeRes.status, 200, 'challenge request failed');
  const { challenge } = await challengeRes.json();
  await new Promise(resolve => setTimeout(resolve, 1400));
  const regRes = await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Penguji Asia Only', email: qaEmail, password: qaPassword, challenge, website: '' }),
  });
  assert.equal(regRes.status, 202, `register failed: ${regRes.status}`);
  const otp = takeOtp(qaEmail);
  const verifyRes = await fetch(`${base}/api/auth/verify-email`, {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: qaEmail, otp, website: '' }),
  });
  assert.equal(verifyRes.status, 200, `verify failed: ${verifyRes.status}`);
}

async function login(page) {
  await page.goto(`${base}/masuk?next=${encodeURIComponent('/dashboard?tab=minigame')}`, { waitUntil: 'domcontentloaded' });
  await page.locator('#panel-login #login-email').waitFor({ timeout: 15000 });
  await page.fill('#login-email', qaEmail);
  await page.fill('#login-password', qaPassword);
  await Promise.all([
    page.waitForURL(/\/dashboard/, { timeout: 20000 }),
    page.click('#panel-login button[type="submit"]'),
  ]);
  await page.locator('#app-shell:not([hidden])').waitFor({ timeout: 20000 });
  const onboarding = page.locator('#dashboard-onboarding[open]');
  if (await onboarding.count()) {
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('#dashboard-onboarding[open]'), { timeout: 5000 }).catch(() => {});
  }
}

async function shot(page, file, timeout = 45000) {
  await page.evaluate(() => {
    if (!window.__qaHiddenRestore) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      window.__qaHiddenRestore = () => { try { delete document.hidden; } catch {} };
    }
  });
  await page.waitForTimeout(700);
  try {
    await page.screenshot({ path: file, timeout });
  } finally {
    await page.evaluate(() => { window.__qaHiddenRestore?.(); delete window.__qaHiddenRestore; });
  }
}

for (const [width, height] of viewports) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const tag = String(width);
  const localErrors = [];
  const localFailed = [];
  page.on('console', msg => { if (msg.type() === 'error') { localErrors.push(msg.text()); report.consoleErrors.push(`[${tag}] ${msg.text()}`); } });
  page.on('pageerror', err => report.pageErrors.push(`[${tag}] ${String(err)}`));
  page.on('requestfailed', req => { localFailed.push(`${req.method()} ${req.url()} :: ${req.failure()?.errorText}`); report.failedRequests.push(`[${tag}] ${req.method()} ${req.url()} :: ${req.failure()?.errorText}`); });

  try {
    await login(page);
    await page.locator('#view-minigame:not([hidden])').waitFor({ timeout: 15000 });
    await page.locator('#gs-root [data-test="games-hub-grid"]').waitFor({ timeout: 20000 });
    const tour = page.locator('.driver-popover.sapa-driver-popover');
    if (await tour.count()) {
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(120);
        await page.locator('.driver-popover.sapa-driver-popover .driver-popover-next-btn').click();
        await page.waitForTimeout(120);
      }
      await tour.waitFor({ state: 'detached', timeout: 10000 });
    }

    const hub = await page.evaluate(() => {
      const cards = document.querySelectorAll('[data-test="games-hub-grid"] > *');
      const text = document.querySelector('#gs-root')?.innerText || '';
      return { cardCount: cards.length, overflow: document.documentElement.scrollWidth - window.innerWidth, text };
    });
    assert.equal(hub.cardCount, 7, `kartu hub ${hub.cardCount}`);
    assert.ok(hub.overflow <= 1, `hub overflow ${hub.overflow}px`);
    assert.ok(!BANNED_CONTINENTS.test(hub.text), `hub memuat nama benua non-Asia: ${hub.text.match(BANNED_CONTINENTS)?.[0]}`);
    assert.match(hub.text, /Asia/i, 'hub tidak menyebut Asia');
    await shot(page, join(OUT, `asia-hub-${tag}.png`));
    report.screenshots.push(`asia-hub-${tag}.png`);

    await page.locator('[data-test="hub-collection-btn"]').click();
    await page.locator('[data-test="collection-search-input"]').waitFor({ timeout: 10000 });
    await page.waitForTimeout(600);
    const collection = await page.evaluate(() => {
      const host = document.querySelector('#gs-main-host');
      const text = host?.innerText || '';
      const tabs = [...document.querySelectorAll('[data-gs-col-cont]')].map(el => el.dataset.gsColCont);
      const cards = [...host.querySelectorAll('.gt-card')].slice(0, 4).map(el => el.innerText.replace(/\s+/g, ' ').trim());
      return { text, tabs, cards, overflow: document.documentElement.scrollWidth - window.innerWidth };
    });
    assert.deepEqual(collection.tabs, ASIA_REGIONS, `tab kawasan ${JSON.stringify(collection.tabs)}`);
    assert.ok(collection.cards.some(c => /Negara\s+0\/51/.test(c)), `kartu negara ${JSON.stringify(collection.cards)}`);
    assert.ok(collection.cards.some(c => /Kawasan\s+0\/5/.test(c)), `kartu kawasan ${JSON.stringify(collection.cards)}`);
    assert.ok(collection.text.includes('Negara & Stempel (51)'), 'direktori negara bukan 51');
    assert.ok(collection.text.includes('39 Kenang-kenangan'), 'kenang-kenangan bukan 39');
    assert.ok(!BANNED_CONTINENTS.test(collection.text), `koleksi memuat benua non-Asia: ${collection.text.match(BANNED_CONTINENTS)?.[0]}`);
    await shot(page, join(OUT, `asia-collection-${tag}.png`));
    report.screenshots.push(`asia-collection-${tag}.png`);
    report.checks.push(`[${tag}] globe: 7 kartu, hub & koleksi hanya Asia, 51 negara, 6 tab kawasan Asia, 39 kenang-kenangan, overflow ${collection.overflow}px`);

    await page.locator('[data-test="game-bar-hub"]').click();
    await page.locator('[data-test="games-hub-grid"]').waitFor({ timeout: 10000 });
    await page.locator('[data-test="mg-mode-pulau"]').click();
    await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.mgMode === 'pulau', { timeout: 10000 });
    await page.waitForFunction(() => {
      const el = document.querySelector('#mg-pulau-host [data-mg-loading]');
      return !el || el.hidden === true;
    }, { timeout: 40000 });
    await page.waitForTimeout(700);
    const pulauState = await page.evaluate(() => window.__sapaMinigameState?.());
    assert.ok(pulauState && pulauState.active === true, `state pulau ${JSON.stringify(pulauState)}`);
    assert.equal(pulauState.loading3D, false, 'pulau masih loading 3D');
    assert.equal(pulauState.webglFailed, false, 'webgl pulau gagal');
    const dismissCutscene = async () => {
      for (let i = 0; i < 12; i++) {
        await page.waitForTimeout(400);
        const layer = page.locator('[data-mg-cutscene]');
        if (await layer.count()) {
          await page.locator('[data-mg-cutscene] [data-mg-cine-skip]').click({ timeout: 2500, force: true }).catch(() => {});
          await page.waitForFunction(() => !document.querySelector('[data-mg-cutscene]'), { timeout: 6000 }).catch(() => {});
        } else if (i >= 4) {
          break;
        }
      }
    };
    await dismissCutscene();
    const pulau = await page.evaluate(() => {
      const host = document.querySelector('#mg-pulau-host');
      const text = host?.innerText || '';
      const html = host?.innerHTML || '';
      const taskBtn = [...host.querySelectorAll('[data-mg-open-tasks]')].find(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      return { text, html, hasTaskBtn: Boolean(taskBtn), overflow: document.documentElement.scrollWidth - window.innerWidth };
    });
    assert.ok(!BANNED_PULAU.test(pulau.text + '\n' + pulau.html), `pulau masih memuat fitur yang dihapus: ${(pulau.text + pulau.html).match(BANNED_PULAU)?.[0]}`);

    if (pulau.hasTaskBtn) {
      await dismissCutscene();
      await page.locator('#mg-pulau-host [data-mg-open-tasks]:visible').first().click();
      await page.locator('[data-mg-modal]:not([hidden])').waitFor({ timeout: 8000 });
      await page.waitForTimeout(250);
      const modalText = await page.locator('[data-mg-modal]').innerText();
      assert.ok(modalText.trim().length > 0, 'modal tugas kosong');
      assert.ok(!BANNED_PULAU.test(modalText), `modal tugas memuat fitur terhapus: ${modalText.match(BANNED_PULAU)?.[0]}`);
      report.checks.push(`[${tag}] modal tugas terbuka (${modalText.trim().length} karakter) tanpa copy detektif/kuis lentera`);
    }
    report.checks.push(`[${tag}] pulau: 3D aktif, tanpa copy detektif/kuis lentera, overflow ${pulau.overflow}px`);

    if (localErrors.length) report.failures.push(`[${tag}] console errors: ${localErrors.join(' | ')}`);
    if (localFailed.length) report.failures.push(`[${tag}] failed requests: ${localFailed.join(' | ')}`);
  } catch (err) {
    report.failures.push(`[${tag}] ${err.stack || String(err)}`);
    await page.screenshot({ path: join(OUT, `FAIL-${tag}.png`), timeout: 5000 }).catch(() => {});
  } finally {
    await ctx.close();
  }
}

await browser.close();
await preview.close();
report.screenshots = [...new Set(report.screenshots)];
await writeFile(join(OUT, 'qa-asia-only.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  checks: report.checks.length,
  failures: report.failures,
  consoleErrors: report.consoleErrors.length,
  pageErrors: report.pageErrors,
  failedRequests: report.failedRequests.length,
  screenshots: report.screenshots.length,
}, null, 2));
if (report.failures.length || report.consoleErrors.length || report.pageErrors.length || report.failedRequests.length) process.exitCode = 1;
