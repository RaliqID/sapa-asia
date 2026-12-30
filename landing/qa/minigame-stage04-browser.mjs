import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const { startPreviewServer } = await import('../preview.mjs');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, '..', 'evidence', 'minigame-stage04-2026-12-28');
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

const report = { checks: [], failures: [], consoleErrors: [], pageErrors: [], failedRequests: [], externalRequests: [], screenshots: [] };
const viewports = [[375, 812], [768, 1024], [1024, 900], [1440, 900]].filter(([w]) => !ONLY_WIDTH || w === ONLY_WIDTH);

function takeOtp(email) {
  const idx = mailboxOtps.findIndex(item => item.to === email);
  assert.ok(idx >= 0, `OTP not captured for ${email}`);
  return mailboxOtps.splice(idx, 1)[0].otp;
}

async function registerVerifiedAccount(email, password, name) {
  const challengeRes = await fetch(`${base}/api/auth/challenge`);
  assert.equal(challengeRes.status, 200, 'challenge request failed');
  const { challenge } = await challengeRes.json();
  await new Promise(resolve => setTimeout(resolve, 1400));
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

const qaEmail = `qa-stage04-${Date.now()}@gmail.com`;
const qaPassword = 'Stage04QaPass2026';
await registerVerifiedAccount(qaEmail, qaPassword, 'Penguji Tahap 04');
let qaUserId = '';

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
    await page.waitForFunction(() => !document.querySelector('#dashboard-onboarding[open]'), { timeout: 5000 }).catch(() => {});
  }
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('sapa-asia.session.v2') || 'null'));
  return session?.id || '';
}

async function waitHub(page) {
  await page.locator('#view-minigame:not([hidden])').waitFor({ timeout: 15000 });
  await page.locator('#gs-root [data-test="games-hub-grid"]').waitFor({ timeout: 20000 });
}

async function rectInfo(page, sel) {
  return page.locator(sel).first().evaluate(el => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  });
}

async function pauseScene(page) {
  await page.evaluate(() => {
    if (!window.__qaHiddenRestore) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      window.__qaHiddenRestore = () => { try { delete document.hidden; } catch {} };
    }
  });
  await page.waitForTimeout(700);
}

async function resumeScene(page) {
  await page.evaluate(() => { window.__qaHiddenRestore?.(); delete window.__qaHiddenRestore; });
}

async function shot(page, file) {
  await pauseScene(page);
  try {
    await page.screenshot({ path: file, timeout: 45000 });
  } finally {
    await resumeScene(page);
  }
}

async function safeShot(page, file) {
  try {
    await pauseScene(page);
    await page.screenshot({ path: file, timeout: 5000 });
  } catch {} finally {
    await resumeScene(page).catch(() => {});
  }
}

async function clickGameCanvas(page, sel = '#gs-main-host canvas', settle = 1000) {
  const loc = page.locator(sel).first();
  await loc.waitFor({ timeout: 10000 });
  await loc.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'center' }));
  await page.waitForTimeout(settle);
  const box = await loc.boundingBox();
  assert.ok(box && box.width > 100 && box.height > 100, `canvas box invalid ${JSON.stringify(box)}`);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(350);
}

async function closeShareModal(page) {
  await page.locator('[data-test="share-card-close-btn"]').click();
  await page.locator('[data-test="share-card-modal"]').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
}

function parseRgb(str) {
  const nums = (String(str).match(/[\d.]+/g) || []).map(Number);
  return nums.slice(0, 3);
}
function luminance(rgb) {
  const [r, g, b] = rgb.map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrastRatio(fg, bg) {
  const a = luminance(parseRgb(fg));
  const b = luminance(parseRgb(bg));
  const hi = Math.max(a, b), lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [width, height] of viewports) {
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const tag = `${width}-${theme}`;
    const localErrors = [];
    const localFailed = [];
    const localExternal = [];
    page.on('console', msg => { if (msg.type() === 'error') { localErrors.push(msg.text()); report.consoleErrors.push(`[${tag}] ${msg.text()}`); } });
    page.on('pageerror', err => report.pageErrors.push(`[${tag}] ${String(err)}`));
    page.on('requestfailed', req => { localFailed.push(`${req.method()} ${req.url()} :: ${req.failure()?.errorText}`); report.failedRequests.push(`[${tag}] ${req.method()} ${req.url()} :: ${req.failure()?.errorText}`); });
    page.on('request', req => {
      const u = req.url();
      if (/^https?:/i.test(u) && new URL(u).origin !== new URL(base).origin) { localExternal.push(u); report.externalRequests.push(`[${tag}] ${u}`); }
    });

    try {
      const userId = await login(page, qaEmail, qaPassword);
      assert.ok(userId, 'login session missing user id');
      qaUserId = userId;
      if (theme === 'dark') {
        await page.evaluate(id => {
          const key = `sapa-asia.dashboard.prefs.v1.${id}`;
          const prefs = JSON.parse(localStorage.getItem(key) || '{}');
          prefs.theme = 'dark';
          localStorage.setItem(key, JSON.stringify(prefs));
        }, userId);
      }
      await page.goto(`${base}/dashboard?tab=minigame`, { waitUntil: 'domcontentloaded' });
      await waitHub(page);
      if (theme === 'dark') {
        await page.waitForFunction(() => document.documentElement.getAttribute('data-theme') === 'dark', { timeout: 10000 });
      }

      // Auto tour on first visit
      await page.locator('.driver-popover.sapa-driver-popover').waitFor({ timeout: 15000 });
      const locked = await page.evaluate(() => ({
        html: document.documentElement.classList.contains('sapa-tour-locked'),
        body: document.body.classList.contains('sapa-tour-locked'),
        noScroll: document.body.classList.contains('driver-no-scroll'),
      }));
      assert.ok(locked.html && locked.body, `tour scroll lock classes missing: ${JSON.stringify(locked)}`);
      const beforeY = await page.evaluate(() => window.scrollY);
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(200);
      const afterY = await page.evaluate(() => window.scrollY);
      assert.equal(afterY, beforeY, 'scroll moved during tour');

      const tourSteps = await page.locator('.driver-popover.sapa-driver-popover').count();
      assert.equal(tourSteps, 1, 'expected one tour popover');
      const progress = await page.locator('.driver-popover-progress-text').innerText();
      assert.match(progress, /1\s*\/\s*4/, `unexpected progress ${progress}`);
      const clearance = await page.evaluate(() => {
        const tb = document.querySelector('.dash-topbar')?.getBoundingClientRect();
        const mb = document.querySelector('[data-mg-mode-bar]')?.getBoundingClientRect();
        return Math.max(tb?.bottom || 0, mb?.bottom || 0);
      });
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(150);
        const pop = await rectInfo(page, '.driver-popover.sapa-driver-popover');
        assert.ok(pop.top >= clearance - 1, `popover top ${pop.top} not clear of ${clearance}`);
        const target = await page.evaluate(() => {
          const el = document.querySelector('.driver-active-element');
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, cls: el.className };
        });
        assert.ok(target, `missing active element step ${i + 1}`);
        assert.ok(target.top >= clearance - 1.5, `target top ${target.top} not clear of ${clearance} step ${i + 1}`);
        if (i === 3) {
          await shot(page, join(OUT, `tour-${tag}.png`));
          report.screenshots.push(`tour-${tag}.png`);
        }
        await page.locator('.driver-popover.sapa-driver-popover .driver-popover-next-btn').click();
        await page.waitForTimeout(150);
      }
      await page.locator('.driver-popover.sapa-driver-popover').waitFor({ state: 'detached', timeout: 10000 });
      const tourKey = await page.evaluate(() => {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('sapa-asia:minigame-tour:v1:'));
        return keys.map(k => [k, localStorage.getItem(k)]);
      });
      assert.ok(tourKey.length >= 1 && tourKey.some(([, v]) => v === 'done'), `tour key not marked done: ${JSON.stringify(tourKey)}`);
      assert.ok(tourKey.some(([k]) => k === `sapa-asia:minigame-tour:v1:${userId}`), `per-user tour key missing for ${userId}: ${JSON.stringify(tourKey)}`);
      const unlocked = await page.evaluate(() => document.documentElement.classList.contains('sapa-tour-locked') || document.body.classList.contains('sapa-tour-locked'));
      assert.equal(unlocked, false, 'scroll lock left behind after tour');
      report.checks.push(`[${tag}] auto tour 4 langkah, scroll terkunci, popover & target bebas topbar+modebar, key ${JSON.stringify(tourKey)}`);

      // Hub structure & chrome
      const hub = await page.evaluate(() => {
        const cards = document.querySelectorAll('[data-test="games-hub-grid"] > *');
        const nav = document.querySelector('[data-test="game-switcher-bar"]');
        const hubInner = nav.querySelector('.mx-auto');
        const mainInner = document.querySelector('#gs-main-host .mx-auto');
        const headerHost = document.querySelector('#gs-header-host');
        const visible = el => { if (!el) return false; const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
        const navButtons = [...nav.querySelectorAll('button')].filter(visible);
        return {
          cardCount: cards.length,
          hubStatusBar: Boolean(document.querySelector('.hub-status-bar')),
          siteHeader: visible(document.querySelector('#gs-root .site-header')),
          siteFooter: visible(document.querySelector('#gs-root .site-footer')),
          comparison: visible(document.querySelector('[data-test="hub-comparison-guides"]')),
          badTitle: /7\s*3D\s*GLOBE\s*MINI\s*GAMES/i.test(document.body.innerText),
          badSubtitle: /5\s*Daily\s*Challenges\s*\+\s*2\s*Unlimited/i.test(document.body.innerText),
          headerBorderBottom: headerHost ? getComputedStyle(headerHost).borderBottomWidth : 'missing',
          navRect: nav.getBoundingClientRect().toJSON(),
          hubInnerRect: hubInner.getBoundingClientRect().toJSON(),
          mainInnerRect: mainInner.getBoundingClientRect().toJSON(),
          topbarRect: document.querySelector('.dash-topbar').getBoundingClientRect().toJSON(),
          modeBarRect: document.querySelector('[data-mg-mode-bar]').getBoundingClientRect().toJSON(),
          topbarVisible: visible(document.querySelector('.dash-topbar')),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          rowTops: navButtons.map(b => Math.round(b.getBoundingClientRect().top)),
          clippedButtons: [...nav.querySelectorAll('button')].filter(b => {
            const r = b.getBoundingClientRect();
            return !visible(b) || r.left < -0.5 || r.right > window.innerWidth + 0.5;
          }).map(b => b.textContent.trim().slice(0, 30)),
        };
      });
      assert.equal(hub.cardCount, 7, 'hub cards count');
      assert.equal(hub.hubStatusBar, false, 'hub-status-bar present');
      assert.equal(hub.siteHeader, false, 'site header still visible');
      assert.equal(hub.siteFooter, false, 'site footer still visible');
      assert.equal(hub.comparison, false, 'comparison guides still visible');
      assert.equal(hub.badTitle, false, 'old hub title present');
      assert.equal(hub.badSubtitle, false, 'old hub subtitle present');
      assert.equal(hub.headerBorderBottom, '0px', `gs header has border-bottom ${hub.headerBorderBottom}`);
      assert.ok(hub.topbarVisible, 'topbar hidden in globe mode');
      assert.ok(hub.overflowX <= 1, `horizontal overflow ${hub.overflowX}px`);
      assert.deepEqual(hub.clippedButtons, [], `clipped buttons: ${JSON.stringify(hub.clippedButtons)}`);
      assert.ok(hub.navRect.top >= hub.topbarRect.bottom - 1, `switcher overlaps topbar: ${hub.navRect.top} < ${hub.topbarRect.bottom}`);
      assert.ok(hub.modeBarRect.top >= hub.topbarRect.bottom - 1, `modebar overlaps topbar`);
      assert.ok(Math.abs(hub.hubInnerRect.left - hub.mainInnerRect.left) <= 2, `hub bar left ${hub.hubInnerRect.left} vs content ${hub.mainInnerRect.left}`);
      if (width >= 768) {
        assert.ok(Math.abs(hub.hubInnerRect.right - hub.mainInnerRect.right) <= 2, `hub bar right ${hub.hubInnerRect.right} vs content ${hub.mainInnerRect.right}`);
        const distinctRows = [...new Set(hub.rowTops)];
        assert.equal(distinctRows.length, 1, `hub switcher not single row at ${width}: tops=${JSON.stringify(hub.rowTops)}`);
      }
      report.checks.push(`[${tag}] hub 7 kartu, tanpa chrome lama, bar sejajar konten, rowTops=${JSON.stringify([...new Set(hub.rowTops)])}, overflowX=${hub.overflowX}`);
      await shot(page, join(OUT, `hub-${tag}.png`));
      report.screenshots.push(`hub-${tag}.png`);

      // Stage 04 mode switcher: globe -> pulau -> globe
      const modeStart = await page.evaluate(() => window.__sapaStage04Mode?.());
      assert.equal(modeStart, 'globe', 'default mode not globe');
      const t0 = Date.now();
      await page.locator('[data-test="mg-mode-pulau"]').click();
      await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.mgMode === 'pulau', { timeout: 10000 });
      const pulau = await page.evaluate(() => {
        const shell = document.querySelector('#app-shell');
        const topbar = document.querySelector('.dash-topbar');
        const dock = document.querySelector('.mobile-stage-dock');
        const host = document.querySelector('#mg-pulau-host');
        const globe = document.querySelector('#gs-root');
        const r = el => el ? el.getBoundingClientRect() : null;
        const s = el => el ? getComputedStyle(el) : null;
        return {
          mode: shell.dataset.mgMode,
          pulauHidden: host.hidden,
          globeHidden: globe.hidden,
          pulauChildren: host.children.length,
          topbarDisplay: topbar ? s(topbar).display : 'none',
          dockDisplay: dock ? s(dock).display : 'none',
          viewOverflow: s(document.querySelector('#view-minigame')).overflow,
          activeTab: document.querySelector('#mg-mode-bar [data-mg-mode="pulau"]').getAttribute('aria-selected'),
          canvas: (() => { const c = host.querySelector('canvas'); if (!c) return null; const cr = c.getBoundingClientRect(); return { w: cr.width, h: cr.height }; })(),
          modeFn: window.__sapaStage04Mode?.(),
        };
      });
      assert.equal(pulau.mode, 'pulau');
      assert.equal(pulau.pulauHidden, false);
      assert.equal(pulau.globeHidden, true);
      assert.ok(pulau.pulauChildren > 0, 'pulau host empty');
      assert.equal(pulau.activeTab, 'true');
      assert.equal(pulau.modeFn, 'pulau');
      assert.equal(pulau.topbarDisplay, 'none');
      assert.equal(pulau.dockDisplay, 'none');
      await page.waitForFunction(() => {
        const el = document.querySelector('#mg-pulau-host [data-mg-loading]');
        return !el || el.hidden === true;
      }, { timeout: 40000 });
      await page.waitForTimeout(700);
      const pulauState = await page.evaluate(() => window.__sapaMinigameState?.());
      assert.ok(pulauState && pulauState.active === true, `pulau state not active ${JSON.stringify(pulauState)}`);
      assert.equal(pulauState.loading3D, false, `pulau still loading3D ${JSON.stringify(pulauState)}`);
      assert.equal(pulauState.webglFailed, false, `pulau webgl failed ${JSON.stringify(pulauState)}`);
      const pulauCanvas = await page.evaluate(() => {
        const c = document.querySelector('#mg-pulau-host canvas');
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { w: r.width, h: r.height, cw: c.width, ch: c.height };
      });
      assert.ok(pulauCanvas && pulauCanvas.w > 200 && pulauCanvas.h > 200, `pulau canvas invalid ${JSON.stringify(pulauCanvas)}`);
      const pulauShotStart = Date.now();
      await pauseScene(page);
      try {
        await page.screenshot({ path: join(OUT, `pulau-${tag}.png`), timeout: 300000 });
      } finally {
        await resumeScene(page);
      }
      report.checks.push(`[${tag}] screenshot Pulau ${Date.now() - pulauShotStart}ms`);
      report.screenshots.push(`pulau-${tag}.png`);

      // keyboard arrow switch back to globe
      await page.locator('#mg-mode-bar [data-mg-mode="pulau"]').focus();
      await page.keyboard.press('ArrowLeft');
      await page.waitForFunction(() => document.querySelector('#app-shell')?.dataset.mgMode === 'globe', { timeout: 10000 });
      await page.waitForTimeout(400);
      const backGlobe = await page.evaluate(() => {
        const topbar = document.querySelector('.dash-topbar');
        return {
          mode: document.querySelector('#app-shell').dataset.mgMode,
          topbarDisplay: getComputedStyle(topbar).display,
          globeHidden: document.querySelector('#gs-root').hidden,
          pulauHidden: document.querySelector('#mg-pulau-host').hidden,
          grid: !!document.querySelector('#gs-root [data-test="games-hub-grid"]'),
          activeEl: document.activeElement?.dataset?.mgMode || '',
          modeFn: window.__sapaStage04Mode?.(),
        };
      });
      assert.equal(backGlobe.mode, 'globe');
      assert.notEqual(backGlobe.topbarDisplay, 'none');
      assert.equal(backGlobe.globeHidden, false);
      assert.equal(backGlobe.pulauHidden, true);
      assert.ok(backGlobe.grid, 'globeskip hub not restored');
      assert.equal(backGlobe.modeFn, 'globe');
      report.checks.push(`[${tag}] switcher Stage 04 globe↔pulau (Pulau fullscreen+3D aktif ${JSON.stringify(pulauCanvas)}, topbar/dock tersembunyi, Globe kembali normal) dalam ${Date.now() - t0}ms`);

      // Tour not retriggered after view change
      await page.waitForTimeout(500);
      assert.equal(await page.locator('.driver-popover.sapa-driver-popover').count(), 0, 'tour retriggered after mode switch');

      // Check each route reachable from hub, back arrow returns to hub, and one interaction per game
      const routes = ['globeskip', 'globe-hunt', 'ppoppi', 'city-guesser', 'sushi-master', 'flag-map-quiz', 'congklak-challenge'];
      const interactions = [];
      for (const r of routes) {
        await page.locator(`[data-test="game-card-${r}"]`).click();
        await page.locator('[data-test="game-bar-hub"]').waitFor({ timeout: 10000 });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, `${r} overflowX ${overflow}`);
        const bar = await page.evaluate(() => {
          const nav = document.querySelector('[data-test="game-switcher-bar"]');
          const mainInner = document.querySelector('#gs-main-host .mx-auto')?.getBoundingClientRect();
          const navInner = nav?.querySelector('.mx-auto')?.getBoundingClientRect();
          return { navInner: navInner?.toJSON(), mainInner: mainInner?.toJSON() };
        });
        if (bar.mainInner && bar.navInner) {
          assert.ok(Math.abs(bar.navInner.left - bar.mainInner.left) <= 2, `${r} bar left misaligned: ${bar.navInner.left} vs ${bar.mainInner.left}`);
        }
        if (r === 'globeskip') {
          await page.waitForTimeout(1200);
          const canvas = await page.evaluate(() => {
            const c = document.querySelector('#gs-main-host canvas');
            if (!c) return { found: false };
            const r = c.getBoundingClientRect();
            return { found: true, w: r.width, h: r.height };
          });
          assert.ok(canvas.found && canvas.w > 50 && canvas.h > 50, `route hop canvas missing ${JSON.stringify(canvas)}`);
          const hintBtn = page.locator('[data-test="hint-direction-btn"]');
          await hintBtn.waitFor({ timeout: 10000 });
          await hintBtn.click();
          const hintRes = page.locator('[data-test="direction-hint-result"]');
          await hintRes.waitFor({ timeout: 8000 });
          assert.match(await hintRes.innerText(), /Kompas:\s*Arah/i, 'route hop compass hint missing');
          assert.equal(await page.locator('[data-gs-rh-leg]').count(), 5, 'route hop legs');
          interactions.push('route-hop:hint+5legs');
        }
        if (r === 'globe-hunt') {
          const hintBtn = page.locator('[data-test="hunt-hint-btn"]');
          await hintBtn.waitFor({ timeout: 10000 });
          await hintBtn.click();
          await page.waitForFunction(() => document.querySelector('[data-test="hunt-hint-btn"]')?.disabled === true, { timeout: 5000 });
          const hintBox = await page.locator('[data-test="hunt-hint-box"]').innerText();
          assert.ok(!/Ungkap benua/i.test(hintBox) && /Asia (?:Tenggara|Timur|Selatan|Tengah|Barat)/.test(hintBox), `hunt hint panel not revealed: ${hintBox}`);
          await clickGameCanvas(page);
          await page.waitForFunction(() => {
            const t = document.querySelector('[data-test="hunt-wrong-guesses"]')?.innerText || '';
            const m = t.match(/Tebakan \((\d)\/3\)/i);
            return (m && Number(m[1]) >= 1) || !!document.querySelector('[data-test="hunt-round-reveal"]');
          }, { timeout: 8000 });
          interactions.push('globe-hunt:hint+globe-guess');
        }
        if (r === 'ppoppi') {
          await page.locator('.ppoppi-shell[data-screen="menu"]').waitFor({ timeout: 8000 });
          await page.locator('[data-test="ppoppi-mode-practice"]').click();
          await page.locator('[data-test="ppoppi-play"]').click();
          await page.locator('[data-test="ppoppi-canvas"]').waitFor({ timeout: 8000 });
          const ppCanvas = await page.evaluate(() => {
            const c = document.querySelector('[data-test="ppoppi-canvas"]');
            if (!c) return { found: false };
            const r = c.getBoundingClientRect();
            return { found: true, w: r.width, h: r.height };
          });
          assert.ok(ppCanvas.found && ppCanvas.w > 50 && ppCanvas.h > 50, `ppoppi canvas missing ${JSON.stringify(ppCanvas)}`);
          await page.locator('[data-test="ppoppi-pause"]').click();
          await page.locator('[data-test="ppoppi-pause-modal"]').waitFor({ timeout: 5000 });
          await page.locator('[data-test="ppoppi-resume"]').click();
          await page.locator('[data-test="ppoppi-pause-modal"]').waitFor({ state: 'detached', timeout: 5000 });
          interactions.push('ppoppi:practice+canvas+pause');
        }
        if (r === 'city-guesser') {
          const rounds = width === 1440 && theme === 'light' ? 5 : 1;
          for (let round = 0; round < rounds; round++) {
            await clickGameCanvas(page, '#gs-main-host [data-test="city-guesser-game"] canvas', 1100);
            await page.locator('[data-test="city-round-result"]').waitFor({ timeout: 10000 });
            if (round < rounds - 1) {
              await page.locator('[data-test="city-next-btn"]').click();
              await page.waitForTimeout(300);
            }
          }
          if (rounds === 5) {
            const summary = page.locator('[data-test="city-final-summary"]');
            await summary.waitFor({ timeout: 10000 });
            assert.match(await summary.innerText(), /5\/5 KOTA DIPIN/i, 'city final summary');
            await pauseScene(page);
            try {
              await page.locator('[data-test="city-share-btn"]').click({ timeout: 60000 });
              await page.waitForFunction(() => {
                const el = document.querySelector('[data-test="share-card-modal"]');
                return el && getComputedStyle(el).display !== 'none';
              }, null, { timeout: 45000, polling: 500 });
              await page.waitForFunction(() => {
                const img = document.querySelector('[data-test="share-card-preview-img"]');
                return img && img.getAttribute('alt') === 'Sapa Asia share boarding pass';
              }, null, { timeout: 45000, polling: 500 });
            } finally {
              await resumeScene(page);
            }
            const gameShareText = await page.locator('[data-test="share-card-modal"]').innerText();
            assert.ok(/KARTU BAGIKAN SAPA ASIA/.test(gameShareText), 'game share modal missing Sapa Asia');
            assert.ok(!/GLOBESKIP/i.test(gameShareText), 'game share modal mentions GLOBESKIP');
            await shot(page, join(OUT, `share-game-${tag}.png`));
            report.screenshots.push(`share-game-${tag}.png`);
            await closeShareModal(page);
            interactions.push('city-guesser:5-rounds+game-share-modal');
          } else {
            interactions.push('city-guesser:1-round');
          }
        }
        if (r === 'sushi-master') {
          await page.locator('[data-test="sushi-menu-endless"]').click();
          await page.locator('[data-test="sushi-canvas"]').waitFor({ timeout: 10000 });
          await page.locator('[data-test="sushi-order-card"]').first().click();
          await page.locator('[data-test="sushi-action-primary"]').click();
          await page.waitForFunction(() => document.querySelector('[data-test="sushi-stage-ingredients"]')?.classList.contains('is-active'), { timeout: 8000 });
          await page.locator('[data-sushi-action="pause"]').click();
          await page.locator('[data-test="sushi-resume"]').waitFor({ timeout: 5000 });
          await page.locator('[data-test="sushi-resume"]').click();
          await page.locator('[data-sushi-action="pause"]').click();
          await page.locator('[data-test="sushi-pause"] [data-sushi-action="quit-menu"]').click();
          await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });
          interactions.push('sushi-master:endless+prep+pause+menu');
        }
        if (r === 'flag-map-quiz') {
          const img = page.locator('[data-test="flag-quiz-img"]');
          await img.waitFor({ timeout: 10000 });
          const src = await img.getAttribute('src');
          assert.match(src, /\/landing\/globeskip\/flags\//, `flag src ${src}`);
          await page.waitForFunction(() => {
            const el = document.querySelector('[data-test="flag-quiz-img"]');
            return el && el.complete && el.naturalWidth > 0;
          }, { timeout: 10000 });
          const flagCanvas = page.locator('#gs-main-host [data-test="flag-map-quiz-game"] canvas').first();
          await page.waitForTimeout(700);
          await flagCanvas.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'center' }));
          await page.waitForTimeout(900);
          for (let i = 0; i < 3; i++) {
            const adj = await flagCanvas.evaluate(el => {
              const r = el.getBoundingClientRect();
              const dock = document.querySelector('.mobile-stage-dock');
              const dockTop = dock && getComputedStyle(dock).display !== 'none' ? dock.getBoundingClientRect().top : window.innerHeight;
              const topbarBottom = document.querySelector('.dash-topbar')?.getBoundingClientRect().bottom || 0;
              return Math.round(r.top + r.height / 2 - (topbarBottom + (dockTop - topbarBottom) / 2));
            });
            if (Math.abs(adj) <= 2) break;
            await page.evaluate(dy => window.scrollBy(0, dy), adj);
            await page.waitForTimeout(300);
          }
          const flagGeo = await flagCanvas.evaluate(el => {
            const r = el.getBoundingClientRect();
            const dock = document.querySelector('.mobile-stage-dock');
            const dockTop = dock && getComputedStyle(dock).display !== 'none' ? dock.getBoundingClientRect().top : window.innerHeight;
            return { top: r.top, bottom: r.bottom, dockTop, topbarBottom: document.querySelector('.dash-topbar')?.getBoundingClientRect().bottom || 0 };
          });
          assert.ok(flagGeo.top >= flagGeo.topbarBottom - 1 && flagGeo.bottom <= flagGeo.dockTop + 1, `flag canvas not fully visible ${JSON.stringify(flagGeo)}`);
          await page.waitForTimeout(500);
          const flagPoints = [
            [0.5, 0.5], [0.46, 0.46], [0.54, 0.46], [0.46, 0.54], [0.54, 0.54],
            [0.42, 0.5], [0.58, 0.5], [0.5, 0.42], [0.5, 0.58],
            [0.38, 0.42], [0.62, 0.42], [0.38, 0.58], [0.62, 0.58],
            [0.34, 0.5], [0.66, 0.5], [0.5, 0.34], [0.5, 0.66],
            [0.42, 0.38], [0.58, 0.38], [0.42, 0.62], [0.58, 0.62],
          ];
          let flagGuessed = false;
          for (const [fx, fy] of flagPoints) {
            const cbox = await flagCanvas.boundingBox().catch(() => null);
            if (!cbox) break;
            await page.mouse.click(cbox.x + cbox.width * fx, cbox.y + cbox.height * fy);
            await page.waitForTimeout(300);
            flagGuessed = await page.evaluate(() => {
              const txt = document.querySelector('#gs-main-host')?.innerText || '';
              const m = txt.match(/Tebakan \((\d)\/3\)/i);
              return Boolean((m && Number(m[1]) >= 1) || document.querySelector('[data-test="flag-round-reveal"]'));
            });
            if (flagGuessed) break;
          }
          assert.ok(flagGuessed, 'flag quiz globe click did not register a guess');
          interactions.push('flag-map-quiz:img+globe-guess');
        }
        if (r === 'congklak-challenge') {
          await page.locator('[data-test="congklak-menu-screen"]').waitFor({ timeout: 8000 });
          await page.locator('[data-test="congklak-play-btn"]').click();
          await page.locator('[data-test="congklak-mode-screen"]').waitFor({ timeout: 8000 });
          await page.locator('[data-test="congklak-speed-instant"]').click();
          await page.locator('[data-test="congklak-start-btn"]').click();
          await page.locator('[data-test="congklak-play-screen"]').waitFor({ timeout: 8000 });
          await page.locator('[data-test="congklak-pit-0"]').click();
          await page.waitForFunction(() => {
            const txt = document.querySelector('[data-test="congklak-seed-total"]')?.innerText || '';
            return /Langkah\s*[1-9]\d*\s*·\s*98\/98\s*biji/i.test(txt);
          }, undefined, { timeout: 8000 });
          interactions.push('congklak-challenge:menu+sow-98');
        }
        await page.locator('[data-test="game-bar-hub"]').click();
        await page.locator('[data-test="games-hub-grid"]').waitFor({ timeout: 10000 });
      }
      report.checks.push(`[${tag}] 7 game route + interaksi (${interactions.join(', ')}), Semua Game kembali ke hub, flag img lokal, overflow 0`);

      // Collection
      await page.locator('[data-test="hub-collection-btn"]').click();
      await page.locator('[data-test="collection-search-input"]').waitFor({ timeout: 10000 });
      await page.waitForTimeout(700);
      await page.locator('[data-gs-col-tab="kit"]').click();
      await page.waitForTimeout(400);
      const col = await page.evaluate(() => {
        const kitImgs = [...document.querySelectorAll('#gs-main-host img')].filter(i => /\/landing\/globeskip\/kit\//.test(i.getAttribute('src') || '')).length;
        return { kitImgs, back: !!document.querySelector('[data-test="game-bar-hub"]'), overflow: document.documentElement.scrollWidth - window.innerWidth };
      });
      assert.equal(col.kitImgs, 12, `collection kit imgs ${col.kitImgs}`);
      assert.ok(col.back, 'collection missing back button');
      assert.ok(col.overflow <= 1, `collection overflow ${col.overflow}`);
      await page.locator('[data-gs-col-tab="keepsakes"]').click();
      await page.waitForTimeout(400);
      const keepsakes = await page.evaluate(() => [...document.querySelectorAll('#gs-main-host img')].filter(i => /\/landing\/globeskip\/keepsakes\//.test(i.getAttribute('src') || '')).length);
      assert.ok(keepsakes >= 12, `collection keepsake imgs ${keepsakes}`);
      await page.locator('[data-gs-col-tab="kit"]').click();
      await page.waitForTimeout(300);
      await shot(page, join(OUT, `collection-${tag}.png`));
      report.screenshots.push(`collection-${tag}.png`);

      // Share modal from collection
      await page.locator('[data-test="collection-share-btn"]').click();
      await page.locator('[data-test="share-card-modal"]').waitFor({ timeout: 10000 });
      await page.locator('[data-test="share-card-preview-img"]').waitFor({ timeout: 15000 });
      const share = await page.evaluate(() => {
        const modal = document.querySelector('[data-test="share-card-modal"]');
        const img = modal.querySelector('[data-test="share-card-preview-img"]');
        return {
          alt: img?.getAttribute('alt') || '',
          hasSapaAsia: /KARTU BAGIKAN SAPA ASIA/.test(modal.innerText),
          hasGlobeskip: /GLOBESKIP/i.test(modal.innerText),
          modalText: modal.innerText.slice(0, 500),
        };
      });
      assert.equal(share.alt, 'Sapa Asia share boarding pass');
      assert.ok(share.hasSapaAsia, `share modal missing SAPA ASIA: ${share.modalText}`);
      assert.equal(share.hasGlobeskip, false, `share modal mentions GLOBESKIP: ${share.modalText}`);
      await page.waitForFunction(() => {
        const b = document.querySelector('[data-test="share-card-download-btn"]');
        return b && !b.disabled;
      }, { timeout: 15000 });
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15000 }),
        page.locator('[data-test="share-card-download-btn"]').click(),
      ]);
      const suggested = download.suggestedFilename();
      assert.match(suggested, /^sapa-asia-.*\.png$/i, `download filename ${suggested}`);
      await shot(page, join(OUT, `share-${tag}.png`));
      report.screenshots.push(`share-${tag}.png`);
      await closeShareModal(page);
      await page.locator('[data-test="game-bar-hub"]').click();
      await page.locator('[data-test="games-hub-grid"]').waitFor({ timeout: 10000 });
      report.checks.push(`[${tag}] collection: 12 kit img, ${keepsakes} keepsake img, share modal Sapa Asia + download ${suggested}, back button ada, overflow 0`);

      if (theme === 'dark') {
        const colors = await page.evaluate(() => {
          const root = document.querySelector('#gs-root');
          const card = document.querySelector('[data-test="game-card-globe-hunt"]');
          const title = card.querySelector('h2');
          const play = card.querySelector('.gt-card-play');
          const featureBtn = document.querySelector('[data-test="game-card-globeskip"] .gt-card-play') || play;
          const sec = document.querySelector('[data-test="tour-guide-btn"]');
          return {
            rootBg: getComputedStyle(root).backgroundColor,
            rootColor: getComputedStyle(root).color,
            cardBg: getComputedStyle(card).backgroundColor,
            titleColor: getComputedStyle(title).color,
            playBg: getComputedStyle(play).backgroundColor,
            playColor: getComputedStyle(play).color,
            featurePlayBg: getComputedStyle(featureBtn).backgroundColor,
            featurePlayColor: getComputedStyle(featureBtn).color,
            chipBg: getComputedStyle(sec).backgroundColor,
            chipColor: getComputedStyle(sec).color,
            theme: document.documentElement.dataset.theme,
          };
        });
        const ratios = {
          root: Number(contrastRatio(colors.rootColor, colors.rootBg).toFixed(2)),
          title: Number(contrastRatio(colors.titleColor, colors.cardBg).toFixed(2)),
          play: Number(contrastRatio(colors.playColor, colors.playBg).toFixed(2)),
          featurePlay: Number(contrastRatio(colors.featurePlayColor, colors.featurePlayBg).toFixed(2)),
          chip: Number(contrastRatio(colors.chipColor, colors.chipBg).toFixed(2)),
        };
        assert.equal(colors.theme, 'dark', 'dark theme not active');
        assert.ok(!/^rgba?\(255,\s*253,\s*245/.test(colors.cardBg), `dark card bg still light: ${colors.cardBg}`);
        assert.ok(ratios.root >= 7, `dark root contrast ${ratios.root} ${JSON.stringify(colors)}`);
        assert.ok(ratios.title >= 7, `dark title contrast ${ratios.title} ${JSON.stringify(colors)}`);
        assert.ok(ratios.play >= 4.5, `dark play contrast ${ratios.play} ${JSON.stringify(colors)}`);
        assert.ok(ratios.featurePlay >= 4.5, `dark feature play contrast ${ratios.featurePlay} ${JSON.stringify(colors)}`);
        assert.ok(ratios.chip >= 4.5, `dark chip contrast ${ratios.chip} ${JSON.stringify(colors)}`);
        report.checks.push(`[${tag}] dark theme kontras ${JSON.stringify(ratios)} colors=${JSON.stringify(colors)}`);
      }
      if (localErrors.length) report.failures.push(`[${tag}] console errors: ${localErrors.join(' | ')}`);
      if (localFailed.length) report.failures.push(`[${tag}] failed requests: ${localFailed.join(' | ')}`);
      if (localExternal.length) report.failures.push(`[${tag}] external requests: ${localExternal.join(' | ')}`);
    } catch (err) {
      report.failures.push(`[${tag}] ${err.stack || String(err)}`);
      await safeShot(page, join(OUT, `FAIL-${tag}.png`));
    } finally {
      await ctx.close();
    }
  }
}

// Per-account tour key: register a fresh account once and verify its own key
if (!ONLY_WIDTH || ONLY_WIDTH === 1440) {
  const tag = 'newuser-1440';
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const localErrors = [];
  page.on('console', msg => { if (msg.type() === 'error') { localErrors.push(msg.text()); report.consoleErrors.push(`[${tag}] ${msg.text()}`); } });
  page.on('pageerror', err => report.pageErrors.push(`[${tag}] ${String(err)}`));
  try {
    await page.goto(`${base}/masuk?next=${encodeURIComponent('/dashboard?tab=minigame')}`, { waitUntil: 'domcontentloaded' });
    await page.locator('#panel-login').waitFor({ timeout: 15000 });
    await page.locator('#auth-switch-btn').click();
    await page.locator('#reg-name').fill('Penguji Minigame');
    await page.locator('#reg-next-1').click();
    const newEmail = `qa-minigame-${Date.now()}@gmail.com`;
    await page.locator('#reg-email').fill(newEmail);
    await page.locator('#reg-next-2').click();
    await page.locator('#reg-password').fill('QaMinigamePass123');
    await page.waitForTimeout(1400);
    await page.locator('#reg-submit-btn').click();
    await page.locator('#reg-otp').waitFor({ timeout: 15000 });
    await page.locator('#reg-otp').fill(takeOtp(newEmail));
    await Promise.all([
      page.waitForURL(/\/dashboard/, { timeout: 30000, waitUntil: 'domcontentloaded' }),
      page.locator('#reg-otp-verify').click(),
    ]);
    await page.locator('#app-shell:not([hidden])').waitFor({ timeout: 20000 });
    await page.waitForTimeout(500);
    const onboarding = page.locator('#dashboard-onboarding[open]');
    if (await onboarding.count()) {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#dashboard-onboarding[open]'), { timeout: 5000 }).catch(() => {});
    }
    await waitHub(page);
    await page.locator('.driver-popover.sapa-driver-popover').waitFor({ timeout: 15000 });
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(120);
      await page.locator('.driver-popover.sapa-driver-popover .driver-popover-next-btn').click();
      await page.waitForTimeout(120);
    }
    await page.locator('.driver-popover.sapa-driver-popover').waitFor({ state: 'detached', timeout: 10000 });
    const keys = await page.evaluate(() => Object.keys(localStorage)
      .filter(k => k.startsWith('sapa-asia:minigame-tour:v1:'))
      .map(k => [k, localStorage.getItem(k)]));
    const done = keys.filter(([, v]) => v === 'done');
    assert.equal(done.length, 1, `expected one done tour key for new user: ${JSON.stringify(keys)}`);
    const newSession = await page.evaluate(() => JSON.parse(localStorage.getItem('sapa-asia.session.v2') || 'null'));
    const newUserId = newSession?.id || '';
    assert.ok(newUserId && newUserId !== qaUserId, `new user reused session id: ${newUserId}`);
    assert.ok(done[0][0] === `sapa-asia:minigame-tour:v1:${newUserId}`, `new user tour key mismatch: ${JSON.stringify(keys)}`);
    assert.ok(done[0][0] !== `sapa-asia:minigame-tour:v1:${qaUserId}`, `new user reused existing tour key: ${JSON.stringify(keys)}`);
    report.checks.push(`[${tag}] akun baru punya key tour sendiri: ${JSON.stringify(keys)} (berbeda dari ${qaUserId})`);
    if (localErrors.length) report.failures.push(`[${tag}] console errors: ${localErrors.join(' | ')}`);
  } catch (err) {
    report.failures.push(`[${tag}] ${err.stack || String(err)}`);
    await safeShot(page, join(OUT, `FAIL-${tag}.png`));
  } finally {
    await ctx.close();
  }
}

await browser.close();
await preview.close();
report.screenshots = [...new Set(report.screenshots)];
await writeFile(join(OUT, ONLY_WIDTH ? `qa-part-${ONLY_WIDTH}.json` : 'qa-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  checks: report.checks.length,
  failures: report.failures,
  consoleErrors: report.consoleErrors.length,
  pageErrors: report.pageErrors,
  failedRequests: report.failedRequests.length,
  externalRequests: report.externalRequests.length,
  screenshots: report.screenshots.length,
}, null, 2));
if (report.failures.length || report.consoleErrors.length || report.pageErrors.length || report.failedRequests.length || report.externalRequests.length) process.exitCode = 1;
