import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const { startPreviewServer } = await import('../preview.mjs');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, '..', 'evidence', 'sushi-master-2026-12-29');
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
const SHORT_TO_ID = {
  Nasi: 'rice',
  Nori: 'nori',
  Salmon: 'salmon',
  Tuna: 'tuna',
  Timun: 'cucumber',
  Alpukat: 'avocado',
  Tamago: 'tamago',
  Udang: 'shrimp',
  Wasabi: 'wasabi',
};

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
    await page.waitForFunction(() => !document.querySelector('#dashboard-onboarding[open]'), { timeout: 5000 }).catch(() => {});
  }
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('sapa-asia.session.v2') || 'null'));
  return session?.id || '';
}

async function waitHub(page) {
  await page.locator('#view-minigame:not([hidden])').waitFor({ timeout: 15000 });
  await page.locator('#gs-root [data-test="games-hub-grid"]').waitFor({ timeout: 20000 });
}

async function openSushi(page) {
  await page.locator('[data-test="game-card-sushi-master"]').click();
  await page.locator('[data-test="sushi-master-game"]').waitFor({ timeout: 15000 });
  await page.locator('[data-test="sushi-canvas"]').waitFor({ timeout: 10000 });
  await page.waitForFunction(
    () => !document.querySelector('[data-test="sushi-loading"]') && !document.querySelector('[data-test="sushi-asset-error"]'),
    { timeout: 20000 },
  );
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function shot(page, file) {
  await page.screenshot({ path: join(OUT, file), timeout: 45000 });
  report.screenshots.push(file);
}

async function readActiveIngredients(page) {
  const labels = await page.locator('[data-test="sushi-active-order"] .sushi-chip > span').allInnerTexts();
  return labels.map((label) => {
    const id = SHORT_TO_ID[label.trim()];
    assert.ok(id, `short ingredient tidak dikenal: ${label}`);
    return id;
  });
}

async function waitPrimaryText(page, pattern) {
  await page.waitForFunction(
    (src) => {
      const el = document.querySelector('[data-test="sushi-action-primary"]');
      return el && new RegExp(src).test(el.textContent || '');
    },
    pattern.source,
    { timeout: 10000 },
  );
}

async function dragCut(page, cutNumber) {
  const canvas = page.locator('[data-test="sushi-canvas"]');
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  assert.ok(box, 'canvas potong tidak terlihat');
  const meta = await canvas.evaluate((el) => ({
    cx: Number(el.dataset.cutCx),
    top: Number(el.dataset.cutTop),
    bottom: Number(el.dataset.cutBottom),
  }));
  assert.ok(Number.isFinite(meta.cx) && meta.cx > 0, `target potong ${cutNumber} tidak tersedia`);
  const toClient = (x, y) => ({
    x: box.x + (x / 1280) * box.width,
    y: box.y + (y / 720) * box.height,
  });
  const midY = (meta.top + meta.bottom) / 2;
  if (cutNumber === 1) {
    const offStart = toClient(meta.cx - 46, midY - 22);
    const offEnd = toClient(meta.cx + 46, midY - 22);
    await page.mouse.move(offStart.x, offStart.y);
    await page.mouse.down();
    await page.mouse.move(offEnd.x, offEnd.y, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(150);
    const progress = await page.locator('[data-test="sushi-cut-progress"]').innerText();
    assert.ok(progress.includes('0/3'), `potongan meleset dari tengah seharusnya ditolak: ${progress}`);
    const missFeedback = await page.locator('[data-test="sushi-feedback"]').innerText();
    assert.match(missFeedback, /tengah potongan/i, `umpan balik potongan meleset tidak muncul: ${missFeedback}`);
  }
  const points = [
    toClient(meta.cx - 4, meta.top - 16),
    toClient(meta.cx + 4, midY - 10),
    toClient(meta.cx - 3, midY + 10),
    toClient(meta.cx + 2, meta.bottom + 14),
  ];
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  for (const point of points.slice(1)) await page.mouse.move(point.x, point.y, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(
    (n) => {
      const progress = document.querySelector('[data-test="sushi-cut-progress"]')?.textContent || '';
      if (progress.includes(`${n}/3`)) return true;
      return n === 3 && Boolean(document.querySelector('[data-test="sushi-stage-serve"]')?.classList.contains('is-active'));
    },
    cutNumber,
    { timeout: 5000 },
  );
}

async function finishCurrentOrder(page, cutShot = '') {
  const primary = page.locator('[data-test="sushi-action-primary"]');
  const ingredients = await readActiveIngredients(page);
  assert.ok(ingredients.length >= 2, `resep butuh minimal 2 bahan: ${ingredients}`);
  for (const id of ingredients) {
    const btn = page.locator(`[data-test="sushi-ingredient-${id}"]`);
    await btn.click();
    await page.waitForFunction(
      (key) => document.querySelector(`[data-test="sushi-ingredient-${key}"]`)?.classList.contains('is-selected'),
      id,
      { timeout: 5000 },
    );
  }
  await primary.click();
  await waitPrimaryText(page, /Gulung Sushi/);
  await primary.click();
  await page.waitForFunction(
    () =>
      Boolean(document.querySelector('[data-test="sushi-cut-hint"]')) &&
      Boolean(document.querySelector('[data-test="sushi-canvas"]')?.classList.contains('is-cutting')),
    { timeout: 10000 },
  );
  const cutButton = await page.locator('[data-sushi-action="cut"]').count();
  assert.equal(cutButton, 0, 'tombol klik potong instan masih ada');
  if (cutShot) await shot(page, cutShot);
  for (let i = 1; i <= 3; i += 1) await dragCut(page, i);
  await waitPrimaryText(page, /Sajikan Sushi/);
  const servedBefore = Number((await page.locator('[data-sushi-hud="served"]').innerText()).split('/')[0].trim());
  await primary.click();
  await page.waitForFunction(
    (before) => {
      if (document.querySelector('[data-test="sushi-result"]')) return true;
      const t = document.querySelector('[data-sushi-hud="served"]')?.textContent || '0';
      return Number(t.split('/')[0].trim()) > before;
    },
    servedBefore,
    { timeout: 10000 },
  );
  return servedBefore + 1;
}

async function serveOneOrder(page) {
  const card = page.locator('[data-test="sushi-order-card"]').first();
  await card.waitFor({ timeout: 10000 });
  await card.click();
  const primary = page.locator('[data-test="sushi-action-primary"]');
  await waitPrimaryText(page, /Siapkan Nasi/);
  await primary.click();
  await waitPrimaryText(page, /Konfirmasi Bahan/);
  return finishCurrentOrder(page);
}

async function playCareerLevel(page, maxOrders, startServed) {
  let served = startServed;
  for (let round = 0; round < maxOrders; round += 1) {
    await page.waitForFunction(
      () => !!document.querySelector('[data-test="sushi-result"]') || !!document.querySelector('[data-test="sushi-order-card"]'),
      null,
      { timeout: 15000, polling: 200 },
    );
    if (await page.locator('[data-test="sushi-result"]').count()) break;
    served = await serveOneOrder(page);
  }
  return served;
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
      const email = `qa-sushi-${width}-${Date.now()}@gmail.com`;
      const password = 'SushiQaPass2026';
      await registerVerifiedAccount(email, password, 'Penguji Sushi');
      const userId = await login(page, email, password);
      await page.evaluate((id) => {
        localStorage.setItem(`sapa-asia:minigame-tour:v1:${id}`, 'done');
      }, userId);
      await page.goto(`${base}/dashboard?tab=minigame`, { waitUntil: 'domcontentloaded' });
      await waitHub(page);
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});

      const hub = await page.evaluate(() => ({
        cards: document.querySelectorAll('[data-test="games-hub-grid"] > *').length,
        sushiCard: !!document.querySelector('[data-test="game-card-sushi-master"]'),
        oldCard: !!document.querySelector('[data-test="game-card-country-outline-quiz"]'),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      }));
      assert.equal(hub.cards, 7, 'hub harus 7 kartu');
      assert.equal(hub.sushiCard, true, 'kartu Sushi Master hilang');
      assert.equal(hub.oldCard, false, 'kartu Kuis Bentuk masih ada');
      assert.ok(hub.overflowX <= 1, `hub overflowX ${hub.overflowX}`);
      report.checks.push(`[${tag}] hub 7 kartu, kartu Sushi Master ada, Kuis Bentuk hilang`);

      await openSushi(page);
      const menu = await page.evaluate(() => {
        const shell = document.querySelector('[data-test="sushi-master-game"]');
        const text = shell?.innerText || '';
        const visible = (sel) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
        };
        const canvas = document.querySelector('[data-test="sushi-canvas"]');
        return {
          title: /Sushi Master/.test(text),
          emDash: text.includes('\u2014'),
          removedCopy: /Restoran pixel interaktif|Latihan Bebas|Kredit/.test(text),
          buttons: ['career', 'endless', 'shop', 'recipes', 'achievements', 'settings'].filter((k) =>
            visible(`[data-test="sushi-menu-${k}"]`),
          ),
          canvasW: canvas?.getBoundingClientRect().width || 0,
          canvasH: canvas?.getBoundingClientRect().height || 0,
          canvasPxW: canvas?.width || 0,
          canvasPxH: canvas?.height || 0,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
          loading: !!document.querySelector('[data-test="sushi-loading"]'),
          assetError: !!document.querySelector('[data-test="sushi-asset-error"]'),
        };
      });
      assert.equal(menu.title, true, 'judul Sushi Master tidak tampil');
      assert.equal(menu.emDash, false, 'copy menu mengandung em-dash');
      assert.equal(menu.removedCopy, false, 'teks/tombol yang dihapus masih tampil');
      assert.equal(menu.buttons.length, 6, `tombol menu tidak lengkap: ${JSON.stringify(menu.buttons)}`);
      assert.ok(menu.canvasW > 200 && menu.canvasH > 120, `canvas menu terlalu kecil ${JSON.stringify(menu)}`);
      assert.equal(menu.canvasPxW, 1920, 'resolusi canvas awal');
      assert.equal(menu.canvasPxH, 1080, 'resolusi canvas awal');
      assert.equal(menu.loading, false, 'aset masih loading');
      assert.equal(menu.assetError, false, 'aset gagal dimuat');
      assert.ok(menu.overflowX <= 1, `menu overflowX ${menu.overflowX}`);
      await shot(page, `menu-${tag}.png`);
      report.checks.push(`[${tag}] menu lengkap 6 tombol, canvas ${Math.round(menu.canvasW)}x${Math.round(menu.canvasH)} (${menu.canvasPxW}x${menu.canvasPxH}), aset siap, overflowX=${menu.overflowX}`);

      await page.locator('[data-test="sushi-menu-career"]').click();
      await page.locator('[data-test="sushi-levels"]').waitFor({ timeout: 8000 });
      const levels = await page.evaluate(() => ({
        count: document.querySelectorAll('[data-test^="sushi-level-"]').length,
        l1Disabled: document.querySelector('[data-test="sushi-level-1"]')?.disabled,
        l2Disabled: document.querySelector('[data-test="sushi-level-2"]')?.disabled,
        l5Disabled: document.querySelector('[data-test="sushi-level-5"]')?.disabled,
        names: [...document.querySelectorAll('.sushi-level-name')].map((el) => el.textContent.trim()),
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      }));
      assert.equal(levels.count, 5, 'harus 5 level karir');
      assert.equal(levels.l1Disabled, false, 'level 1 harus terbuka');
      assert.equal(levels.l2Disabled, true, 'level 2 harus terkunci di awal');
      assert.equal(levels.l5Disabled, true, 'level 5 harus terkunci di awal');
      assert.deepEqual(levels.names, ['Sushi Pemula', 'Warung Sushi Kecil', 'Restoran Ramai', 'Sushi Master', 'Festival Kuliner Jepang']);
      assert.ok(levels.overflowX <= 1, `levels overflowX ${levels.overflowX}`);
      await shot(page, `levels-${tag}.png`);
      report.checks.push(`[${tag}] layar karir 5 level, level 1 terbuka, level 2-5 terkunci`);

      await page.locator('[data-test="sushi-level-1"]').click();
      await page.locator('[data-test="sushi-start-level"]').click();
      await page.locator('[data-test="sushi-hud"]').waitFor({ timeout: 8000 });
      await page.locator('[data-test="sushi-order-card"]').first().waitFor({ timeout: 10000 });
      await page.locator('[data-test="sushi-prep-empty"]').waitFor({ timeout: 5000 });
      await shot(page, `prep-empty-${tag}.png`);
      await page.locator('[data-test="sushi-order-card"]').first().click();
      await page.locator('[data-test="sushi-action-primary"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="sushi-action-primary"]').click();
      await page.waitForFunction(() => document.querySelector('[data-test="sushi-stage-ingredients"]')?.classList.contains('is-active'), { timeout: 5000 });
      await page.waitForTimeout(150);
      const playOverflow = await overflow(page);
      assert.ok(playOverflow <= 1, `gameplay overflowX ${playOverflow}`);
      await shot(page, `play-${tag}.png`);

      const fullRun = width === 1440 || width === 375;
      let served = await finishCurrentOrder(page, `cut-${tag}.png`);
      if (fullRun) {
        served = await playCareerLevel(page, 8, served);
        await page.locator('[data-test="sushi-result"]').waitFor({ timeout: 15000 });
      }
      report.checks.push(`[${tag}] gameplay ${fullRun ? 'level 1 penuh' : '1 pesanan'}: ${served} pesanan disajikan lewat 5 tahap termasuk potong manual`);

      if (fullRun) {
        const result = await page.evaluate(() => {
          const el = document.querySelector('[data-test="sushi-result"]');
          const text = el?.innerText || '';
          return {
            text,
            starsOn: el?.querySelectorAll('.sushi-result-star.is-earned').length || 0,
            nextUnlocked: !!el?.querySelector('[data-test="sushi-unlocked-next"]'),
            emDash: text.includes('\u2014'),
            overflowX: document.documentElement.scrollWidth - window.innerWidth,
          };
        });
        assert.ok(result.starsOn >= 1, `bintang hasil minimal 1: ${result.starsOn}`);
        assert.equal(result.nextUnlocked, true, 'level 2 tidak diumumkan terbuka');
        assert.equal(result.emDash, false, 'copy hasil mengandung em-dash');
        assert.ok(result.overflowX <= 1, `result overflowX ${result.overflowX}`);
        await shot(page, `result-${tag}.png`);
        report.checks.push(`[${tag}] layar hasil: ${result.starsOn} bintang menyala, level berikutnya terbuka, overflowX=${result.overflowX}`);

        const saved = await page.evaluate(() => {
          const sushi = JSON.parse(localStorage.getItem('globeskip:sushi:v1') || 'null');
          const collection = JSON.parse(localStorage.getItem('globeskip:collection:v1') || 'null');
          return {
            stars: sushi?.levels?.['1']?.stars || 0,
            completed: Boolean(sushi?.levels?.['1']?.completed),
            totalServed: sushi?.totalServed || 0,
            coins: sushi?.coins || 0,
            collectedServed: collection?.stats?.sushiServed || 0,
            played: collection?.stats?.gamesPlayedByType?.['sushi-master'] || 0,
          };
        });
        assert.ok(saved.stars >= 1, 'bintang level 1 tidak tersimpan');
        assert.equal(saved.completed, true, 'level 1 tidak tersimpan selesai');
        assert.equal(saved.totalServed, 6, `totalServed tersimpan ${saved.totalServed}`);
        assert.equal(saved.collectedServed, 6, `koleksi sushiServed ${saved.collectedServed}`);
        assert.equal(saved.played, 1, `koleksi gamesPlayedByType ${saved.played}`);
        assert.ok(saved.coins > 60, `koin tidak bertambah: ${saved.coins}`);

        await page.locator('[data-test="sushi-result-menu"]').click();
        await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });
        await page.locator('[data-test="sushi-menu-shop"]').click();
        await page.locator('[data-test="sushi-shop"]').waitFor({ timeout: 5000 });
        await page.locator('[data-test="sushi-shop-tab-varian"]').click();
        const buyHeadband = page.locator('[data-test="sushi-buy-variant-headband"]');
        await buyHeadband.waitFor({ timeout: 5000 });
        assert.equal(await buyHeadband.isDisabled(), false, 'koin seharusnya cukup untuk ikat kepala');
        await buyHeadband.click();
        await page.locator('[data-test="sushi-shop-notice"]').waitFor({ timeout: 5000 });
        await page.locator('[data-test="sushi-equip-variant-classic"]').click();
        await page.locator('[data-test="sushi-item-equipped"]').first().waitFor({ timeout: 5000 });
        const shopState = await page.evaluate(() => JSON.parse(localStorage.getItem('globeskip:sushi:v1') || 'null'));
        assert.equal(shopState.purchases.includes('variant-headband'), true, 'pembelian tidak tersimpan');
        assert.equal(shopState.selected.variant, 'classic', 'equip ulang tidak tersimpan');
        await shot(page, `shop-${tag}.png`);

        await page.locator('[data-test="sushi-shop-back"]').click();
        await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitHub(page);
        await openSushi(page);
        const reloadState = await page.evaluate(() => ({
          coins: document.querySelector('[data-test="sushi-menu-coins"]')?.textContent || '',
          high: document.querySelector('[data-test="sushi-menu-highscore"]')?.textContent || '',
        }));
        assert.ok(/\d+/.test(reloadState.coins), 'koin menu hilang setelah reload');
        await page.locator('[data-test="sushi-menu-career"]').click();
        await page.locator('[data-test="sushi-levels"]').waitFor({ timeout: 8000 });
        assert.equal(await page.locator('[data-test="sushi-level-2"]').isDisabled(), false, 'level 2 tidak terbuka setelah reload');
        await page.locator('[data-test="sushi-levels-back"]').click();
        await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });

        await page.locator('[data-test="sushi-menu-recipes"]').click();
        await page.locator('[data-test="sushi-recipes"]').waitFor({ timeout: 5000 });
        assert.match(await page.locator('[data-test="sushi-recipes"]').innerText(), /11 resep|dari 11 resep/, 'buku resep tidak lengkap');
        await page.locator('[data-test="sushi-recipes-back"]').click();
        await page.locator('[data-test="sushi-menu-achievements"]').click();
        await page.locator('[data-test="sushi-achievements"]').waitFor({ timeout: 5000 });
        assert.match(await page.locator('[data-test="sushi-ach-first-order"]').innerText(), /Terbuka/, 'achievement pertama tidak terbuka');
        await page.locator('[data-test="sushi-achievements-back"]').click();
        await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });
        report.checks.push(`[${tag}] persistensi reload, level 2 terbuka, toko membeli/memakai item, resep 11, achievement`);
      } else {
        await page.locator('[data-test="sushi-pause-btn"]').click();
      }

      if (fullRun) {
        await page.locator('[data-test="sushi-menu-endless"]').click();
        await page.locator('[data-test="sushi-hud"]').waitFor({ timeout: 5000 });
        await page.waitForTimeout(300);
        await page.locator('[data-test="sushi-pause-btn"]').click();
      }
      await page.locator('[data-test="sushi-pause"]').waitFor({ timeout: 5000 });
      const pause = await page.evaluate(() => {
        const text = document.querySelector('[data-test="sushi-pause"]')?.innerText || '';
        return {
          resume: !!document.querySelector('[data-test="sushi-resume"]'),
          restart: !!document.querySelector('[data-test="sushi-restart"]'),
          settings: !!document.querySelector('[data-test="sushi-pause-settings"]'),
          menu: !!document.querySelector('[data-test="sushi-quit-menu"]'),
          emDash: text.includes('\u2014'),
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.equal(pause.resume && pause.restart && pause.settings && pause.menu, true, `pause tombol tidak lengkap ${JSON.stringify(pause)}`);
      assert.equal(pause.emDash, false, 'copy pause mengandung em-dash');
      assert.ok(pause.overflowX <= 1, `pause overflowX ${pause.overflowX}`);
      await shot(page, `pause-${tag}.png`);

      await page.locator('[data-test="sushi-pause-settings"]').click();
      await page.locator('[data-test="sushi-settings"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="sushi-setting-master"]').evaluate((el) => {
        el.value = '50';
        el.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.locator('[data-test="sushi-setting-mute"]').click();
      await page.locator('[data-test="sushi-setting-controls"]').selectOption('keyboard-mouse');
      const settings = await page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('globeskip:sushi:v1') || 'null');
        const canvas = document.querySelector('[data-test="sushi-canvas"]');
        return {
          master: saved?.settings?.master,
          muted: saved?.settings?.muted,
          hasResolution: 'resolution' in (saved?.settings || {}),
          resolutionSetting: !!document.querySelector('[data-test="sushi-setting-resolution"]'),
          controls: saved?.settings?.controls,
          canvasPxW: canvas?.width,
          canvasPxH: canvas?.height,
          overflowX: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.equal(settings.master, 0.5, `master ${settings.master}`);
      assert.equal(settings.muted, true, 'mute tidak tersimpan');
      assert.equal(settings.hasResolution, false, 'setelan resolusi masih tersimpan');
      assert.equal(settings.resolutionSetting, false, 'selector resolusi masih tampil');
      assert.equal(settings.controls, 'keyboard-mouse', `controls ${settings.controls}`);
      assert.equal(settings.canvasPxW, 1920, 'canvas tidak tetap 1920');
      assert.equal(settings.canvasPxH, 1080, 'canvas tidak tetap 1080');
      assert.ok(settings.overflowX <= 1, `settings overflowX ${settings.overflowX}`);
      await shot(page, `settings-${tag}.png`);

      await page.locator('[data-test="sushi-settings-back"]').click();
      await page.locator('[data-test="sushi-pause"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="sushi-resume"]').click();
      await page.locator('[data-test="sushi-hud"]').waitFor({ timeout: 5000 });
      await page.keyboard.press('p');
      await page.locator('[data-test="sushi-pause"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="sushi-resume"]').click();
      await page.locator('[data-test="sushi-hud"]').waitFor({ timeout: 5000 });
      await page.keyboard.press('Escape');
      await page.locator('[data-test="sushi-pause"]').waitFor({ timeout: 5000 });
      await page.locator('[data-test="sushi-quit-menu"]').click();
      await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });

      await page.locator('[data-test="sushi-menu-shop"]').click();
      await page.locator('[data-test="sushi-shop"]').waitFor({ timeout: 5000 });
      const shopTabs = await page.locator('[data-test^="sushi-shop-tab-"]').count();
      assert.equal(shopTabs, 3, 'tab toko harus 3');
      await page.locator('[data-test="sushi-shop-tab-dekorasi"]').click();
      assert.ok((await page.locator('[data-test^="sushi-shop-item-"]').count()) >= 5, 'item dekorasi kurang');
      await shot(page, `shop-tab-${tag}.png`);
      await page.locator('[data-test="sushi-shop-back"]').click();
      await page.locator('[data-test="sushi-menu"]').waitFor({ timeout: 5000 });
      report.checks.push(`[${tag}] pause+settings (master 50%, mute, canvas tetap 1920x1080, keyboard), keyboard P/Esc, jeda keluar, toko 3 tab`);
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
