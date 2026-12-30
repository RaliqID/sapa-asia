import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACHIEVEMENTS,
  CAREER_LEVELS,
  CREDIT_LINES,
  CUSTOMERS,
  DEFAULT_UNLOCKED_RECIPES,
  ENDLESS_CONFIG,
  INGREDIENT_BY_ID,
  INGREDIENTS,
  PREMIUM_RECIPE_IDS,
  RECIPES,
  RECIPE_BY_ID,
  SHOP_CATEGORIES,
  SHOP_ITEMS,
  SOUNDTRACK,
  SPRITE_BASE,
  getRecipesForSession,
} from '../globeskip/sushi/data.mjs';
import {
  CUT_TARGET,
  PREP_STAGES,
  WRONG_PENALTY,
  addIngredient,
  computeStars,
  confirmIngredients,
  createSession,
  cutSushi,
  endSession,
  getActiveOrder,
  getStageStatuses,
  prepareRice,
  removeIngredient,
  rollSushi,
  selectOrder,
  serveSushi,
  summarizeSession,
  tick,
} from '../globeskip/sushi/engine.mjs';
import {
  SUSHI_STORAGE_KEY,
  applySushiResult,
  createDefaultSushiState,
  equipSushiItem,
  isSushiItemOwned,
  isSushiLevelUnlocked,
  isSushiRecipeUnlocked,
  normalizeSushiState,
  purchaseSushiItem,
  readSushiState,
  resetSushiState,
  updateSushiSettings,
  writeSushiState,
} from '../globeskip/sushi/storage.mjs';
import { GAMES_CATALOG, sourceLabel } from '../globeskip/shell.mjs';
import { cutTargetBounds } from '../globeskip/sushi/render.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

globalThis.fetch = async (url) => {
  const file = join(ROOT, String(url).replace(/^\//, ''));
  const text = readFileSync(file, 'utf8');
  return { json: async () => JSON.parse(text) };
};

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => {
      map.set(key, String(val));
    },
    removeItem: (key) => {
      map.delete(key);
    },
    clear: () => map.clear(),
  };
}

function withBrowserStorage(fn) {
  const prevWindow = globalThis.window;
  globalThis.window = {
    localStorage: makeMemoryStorage(),
    clearTimeout: () => {},
    setTimeout: () => {},
  };
  try {
    return fn();
  } finally {
    globalThis.window = prevWindow;
  }
}

function finishOrder(session) {
  const target = session.orders[0];
  assert.ok(target, 'pesanan harus ada');
  assert.equal(selectOrder(session, target.id).ok, true);
  const order = getActiveOrder(session);
  assert.ok(order, 'active order harus ada');
  assert.equal(prepareRice(session).ok, true);
  for (const id of order.ingredients) assert.equal(addIngredient(session, id).ok, true);
  assert.equal(confirmIngredients(session).ok, true);
  assert.equal(rollSushi(session).ok, true);
  for (let i = 0; i < CUT_TARGET; i += 1) assert.equal(cutSushi(session).ok, true);
  const served = serveSushi(session);
  assert.equal(served.ok, true);
  return served;
}

test('Sushi Master data: 9 bahan, 11 resep, 5 level karir, 2 mode, 16 item toko', () => {
  assert.equal(INGREDIENTS.length, 9);
  for (const id of ['rice', 'nori', 'salmon', 'tuna', 'cucumber', 'avocado', 'tamago', 'shrimp', 'wasabi']) {
    assert.ok(INGREDIENT_BY_ID[id], `bahan ${id} hilang`);
  }
  assert.equal(RECIPES.length, 11);
  assert.equal(DEFAULT_UNLOCKED_RECIPES.length, 6);
  assert.equal(PREMIUM_RECIPE_IDS.length, 5);
  for (const recipe of RECIPES) {
    assert.ok(recipe.ingredients.length >= 2, `${recipe.id} butuh minimal 2 bahan`);
    for (const id of recipe.ingredients) {
      assert.ok(INGREDIENT_BY_ID[id], `${recipe.id} memakai bahan tidak dikenal ${id}`);
    }
    assert.equal(new Set(recipe.ingredients).size, recipe.ingredients.length, `${recipe.id} duplikat bahan`);
  }

  assert.deepEqual(
    CAREER_LEVELS.map((l) => l.name),
    ['Sushi Pemula', 'Warung Sushi Kecil', 'Restoran Ramai', 'Sushi Master', 'Festival Kuliner Jepang'],
  );
  for (const level of CAREER_LEVELS) {
    assert.equal(level.starTargets.length, 3);
    assert.ok(level.starTargets[0] >= level.targetIncome);
    assert.ok(level.starTargets[2] > level.starTargets[1]);
    assert.ok(level.customers > 0 && level.timeLimit > 0);
  }
  assert.equal(ENDLESS_CONFIG.timeLimit, null);
  assert.equal(ENDLESS_CONFIG.patience, 26);
  assert.ok(ENDLESS_CONFIG.maxLeft > 0);

  assert.equal(SHOP_ITEMS.length, 16);
  assert.deepEqual(SHOP_CATEGORIES.map((c) => c.id), ['resep', 'dekorasi', 'varian']);
  assert.equal(ACHIEVEMENTS.length, 10);
  assert.equal(CUSTOMERS.length, 8);
  assert.equal(CREDIT_LINES.length, 4);
  for (const line of CREDIT_LINES) assert.ok(line.license && line.source, 'kredit harus punya lisensi dan sumber');
  assert.equal(RECIPE_BY_ID['rainbow-roll'].sprite, 'roll-7.png');
  assert.equal(RECIPE_BY_ID['deluxe-futomaki'].sprite, 'roll-8.png');
  assert.equal(SOUNDTRACK.license, 'CC0 1.0');

  const allRecipeIds = new Set(SHOP_ITEMS.filter((i) => i.recipeId).map((i) => i.recipeId));
  for (const id of PREMIUM_RECIPE_IDS) assert.ok(allRecipeIds.has(id), `resep premium ${id} tidak dijual`);
  assert.equal(getRecipesForSession(CAREER_LEVELS[2], DEFAULT_UNLOCKED_RECIPES).length, 6);
  assert.equal(getRecipesForSession(ENDLESS_CONFIG, DEFAULT_UNLOCKED_RECIPES).length, 6);
  assert.ok(!getRecipesForSession(ENDLESS_CONFIG, DEFAULT_UNLOCKED_RECIPES).some((id) => RECIPE_BY_ID[id].tier === 'premium'));
});

test('Aset Sushi Master lengkap di disk dan kredit CC0 terdokumentasi', () => {
  const spriteDir = join(ROOT, 'landing/globeskip/sushi/assets/sprites');
  const files = readdirSync(spriteDir).filter((f) => f.endsWith('.png'));
  assert.equal(files.length, 31);
  for (const recipe of RECIPES) assert.ok(files.includes(recipe.sprite), `sprite resep ${recipe.sprite} hilang`);
  for (const name of ['chef.png', 'waiter.png', 'onigiri.png', 'roll-1.png', 'roll-7.png', 'roll-8.png', 'knife.png', 'nigiri-1.png', 'tray-1.png']) {
    assert.ok(files.includes(name), `${name} hilang`);
  }
  for (let i = 1; i <= 8; i += 1) assert.ok(files.includes(`customer-${i}.png`), `customer-${i}.png hilang`);
  assert.equal(SPRITE_BASE, '/landing/globeskip/sushi/assets/sprites/');

  const audio = join(ROOT, 'landing/globeskip/sushi/assets/audio/asian-oriental.mp3');
  assert.ok(existsSync(audio));
  assert.ok(readFileSync(audio).length > 100_000);
  assert.ok(existsSync(join(ROOT, 'landing/globeskip/kit/sushi-plate.png')));
  assert.ok(existsSync(join(ROOT, 'landing/globeskip/sushi/sushi.css')));

  const credits = readFileSync(join(ROOT, 'ASSET_CREDITS.md'), 'utf8');
  for (const name of ['karsiori', 'kangaru111', 'Tozan', 'knife.png', 'roll-7.png', 'roll-8.png']) {
    assert.ok(credits.includes(name), `kredit ${name} hilang`);
  }
  assert.ok(credits.includes('CC0 1.0'));
});

test('Render: target potong manual bergeser mengikuti sisa potongan', () => {
  const first = cutTargetBounds(0);
  assert.equal(first.cx, 640);
  assert.equal(first.top, 382);
  assert.equal(first.bottom, 452);
  assert.equal(first.halfW, 31);
  assert.equal(cutTargetBounds(1).cx, 675);
  assert.equal(cutTargetBounds(2).cx, 710);
  assert.equal(cutTargetBounds(9).cx, 710);
});

test('Katalog dan rute mengganti Kuis Bentuk dengan Sushi Master', () => {
  const ids = GAMES_CATALOG.map((g) => g.id);
  assert.equal(ids.length, 8);
  assert.ok(ids.includes('sushi-master'));
  assert.ok(!ids.includes('country-outline-quiz'));
  const entry = GAMES_CATALOG.find((g) => g.id === 'sushi-master');
  assert.equal(entry.dailyKey, null);
  assert.equal(entry.ctaKind, 'unlimited');
  assert.equal(sourceLabel('sushi-master'), 'Sushi Master');
});

test('Engine: validasi resep, salah bahan, kombo, potong, dan sajikan', () => {
  const session = createSession('career', 1, { seed: 7 });
  assert.equal(session.status, 'playing');
  assert.equal(session.remainingTime, CAREER_LEVELS[0].timeLimit);
  assert.equal(session.orders.length, 1);

  assert.equal(addIngredient(session, 'rice').reason, 'stage');
  const order = session.orders[0];
  assert.equal(selectOrder(session, order.id).ok, true);
  assert.equal(prepareRice(session).ok, true);
  for (const id of order.ingredients) assert.equal(addIngredient(session, id).ok, true);
  const dup = addIngredient(session, order.ingredients[0]);
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'duplicate');

  const removable = order.ingredients[0];
  assert.equal(removeIngredient(session, removable).ok, true);
  const incomplete = confirmIngredients(session);
  assert.equal(incomplete.ok, false);
  assert.equal(incomplete.reason, 'incomplete');
  assert.equal(session.stats.wrong, 1);
  assert.equal(incomplete.penalty, WRONG_PENALTY);

  assert.equal(addIngredient(session, removable).ok, true);
  assert.equal(confirmIngredients(session).ok, true);
  assert.equal(session.prep.stageIndex, 2);
  assert.equal(session.stats.correct, 1);

  assert.equal(rollSushi(session).ok, true);
  assert.equal(session.prep.stageIndex, 3);
  for (let i = 1; i <= CUT_TARGET; i += 1) {
    const cut = cutSushi(session);
    assert.equal(cut.ok, true);
    assert.equal(cut.cutCount, i);
    assert.equal(cut.done, i === CUT_TARGET);
  }
  assert.equal(session.prep.stageIndex, 4);

  const before = session.stats.served;
  const served = serveSushi(session);
  assert.equal(served.ok, true);
  assert.equal(served.fast, true);
  assert.equal(served.combo, 1);
  assert.ok(served.reward >= order.rewardBase);
  assert.equal(session.stats.served, before + 1);
  assert.equal(session.activeOrderId, null);
  assert.equal(session.prep.stageIndex, 0);
  assert.ok(session.income > 0 && session.score > 0);

  const statuses = getStageStatuses(session);
  assert.equal(statuses.length, PREP_STAGES.length);
  assert.equal(statuses[0].status, 'active');
});

test('Engine: bahan berlebih ditolak dan mengurangi skor', () => {
  const session = createSession('career', 1, { seed: 11 });
  const order = session.orders[0];
  assert.equal(selectOrder(session, order.id).ok, true);
  assert.equal(prepareRice(session).ok, true);
  const extra = INGREDIENTS.find((i) => !order.ingredients.includes(i.id));
  for (const id of order.ingredients) assert.equal(addIngredient(session, id).ok, true);
  assert.equal(addIngredient(session, extra.id).ok, true);
  const result = confirmIngredients(session);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'wrong');
  assert.equal(session.prep.stageIndex, 1);
  assert.equal(session.stats.wrong, 1);
  assert.equal(session.combo, 0);
});

test('Engine: level karir selesai, bintang, dan bonus cepat', () => {
  const session = createSession('career', 1, { seed: 3 });
  let guard = 0;
  while (session.status === 'playing' && guard < 20) {
    guard += 1;
    if (session.orders.length === 0) {
      tick(session, 0.5);
      continue;
    }
    finishOrder(session);
    if (session.status === 'playing' && session.orders.length === 0) tick(session, 0.5);
  }
  assert.equal(session.status, 'completed', `status akhir ${session.status}`);
  assert.equal(session.stats.served, CAREER_LEVELS[0].customers);
  assert.equal(session.stats.fast, CAREER_LEVELS[0].customers);
  const summary = summarizeSession(session);
  assert.equal(summary.passed, true);
  assert.ok(summary.stars >= 1);
  assert.equal(summary.coins, session.stats.coinsEarned + CAREER_LEVELS[0].bonusCoins);
  assert.ok(summary.income >= CAREER_LEVELS[0].targetIncome);

  assert.equal(computeStars(0, [100, 200, 300]), 0);
  assert.equal(computeStars(100, [100, 200, 300]), 1);
  assert.equal(computeStars(250, [100, 200, 300]), 2);
  assert.equal(computeStars(300, [100, 200, 300]), 3);
});

test('Engine: mode Tanpa Batas berakhir saat pelanggan kabur', () => {
  const endless = createSession('endless', null, { seed: 5 });
  assert.equal(endless.remainingTime, null);
  for (let i = 0; i < 80 && endless.status === 'playing'; i += 1) tick(endless, 5);
  assert.equal(endless.status, 'failed');
  assert.equal(endless.endReason, 'failed');
  assert.ok(endless.stats.left >= ENDLESS_CONFIG.maxLeft);
  const endlessSummary = summarizeSession(endless);
  assert.equal(endlessSummary.passed, false);
  assert.equal(endlessSummary.stars, 0);
});

test('Storage: default, normalisasi, beli item, equip, dan buka level', () => {
  withBrowserStorage(() => {
    const fresh = createDefaultSushiState();
    assert.equal(fresh.coins, 60);
    assert.equal(fresh.unlockedRecipes.length, DEFAULT_UNLOCKED_RECIPES.length);
    assert.equal(isSushiLevelUnlocked(fresh, 1), true);
    assert.equal(isSushiLevelUnlocked(fresh, 2), false);

    assert.equal(readSushiState().coins, 60);
    const stored = writeSushiState({ ...fresh, coins: 500, highScore: 777 });
    assert.equal(JSON.parse(window.localStorage.getItem(SUSHI_STORAGE_KEY)).coins, 500);
    assert.equal(stored.highScore, 777);

    const wild = normalizeSushiState({
      coins: -50,
      highScore: -3,
      levels: { 1: { stars: 9, bestIncome: -10, bestScore: 20, completed: true } },
      unlockedRecipes: ['salmon-maki', 'tidak-ada', 'california-roll'],
      purchases: ['item-asing', 'variant-headband'],
      selected: { variant: 'headband', decor: 'tidak-dimiliki' },
      achievements: { 'first-order': true, palsu: true },
      settings: { master: 4, music: -2, sfx: 0.456, controls: 'aneh', muted: 1 },
    });
    assert.equal(wild.coins, 0);
    assert.equal(wild.highScore, 0);
    assert.equal(wild.levels[1].stars, 3);
    assert.equal(wild.levels[1].bestIncome, 0);
    assert.ok(wild.unlockedRecipes.includes('california-roll'));
    assert.ok(!wild.unlockedRecipes.includes('tidak-ada'));
    assert.ok(wild.purchases.includes('variant-headband'));
    assert.ok(wild.purchases.includes('decor-classic'));
    assert.ok(!wild.purchases.includes('item-asing'));
    assert.equal(wild.selected.variant, 'headband');
    assert.equal(wild.selected.decor, 'classic');
    assert.deepEqual(wild.achievements, { 'first-order': true });
    assert.equal(wild.settings.master, 1);
    assert.equal(wild.settings.music, 0);
    assert.equal(wild.settings.sfx, 0.46);
    assert.equal('resolution' in wild.settings, false);
    assert.equal(wild.settings.controls, 'mouse-touch');
    assert.equal(wild.settings.muted, true);

    window.localStorage.setItem(SUSHI_STORAGE_KEY, '{rusak');
    assert.equal(readSushiState().coins, 60);

    resetSushiState();
    const updated = updateSushiSettings({ master: 0.5, music: 0.2 });
    assert.equal(updated.settings.master, 0.5);
    assert.equal('resolution' in updated.settings, false);
    assert.equal(readSushiState().settings.music, 0.2);

    const poor = createDefaultSushiState();
    const fail = purchaseSushiItem(poor, 'variant-headband');
    assert.equal(fail.ok, false);
    assert.equal(fail.reason, 'coins');

    const rich = writeSushiState({ ...createDefaultSushiState(), coins: 500 });
    const headband = purchaseSushiItem(rich, 'variant-headband');
    assert.equal(headband.ok, true);
    assert.equal(headband.state.coins, 430);
    assert.equal(headband.state.selected.variant, 'headband');
    assert.equal(isSushiItemOwned(headband.state, SHOP_ITEMS.find((i) => i.id === 'variant-headband')), true);
    assert.equal(purchaseSushiItem(headband.state, 'variant-headband').reason, 'owned');
    assert.equal(equipSushiItem(headband.state, 'variant-classic').state.selected.variant, 'classic');

    const recipe = purchaseSushiItem(headband.state, 'recipe-california');
    assert.equal(recipe.ok, true);
    assert.equal(isSushiRecipeUnlocked(recipe.state, 'california-roll'), true);
    assert.equal(equipSushiItem(recipe.state, 'recipe-california').reason, 'not-equippable');
  });
});

test('Storage: hasil karir membuka level berikutnya, bintang tidak turun, achievement tercatat', () => {
  withBrowserStorage(() => {
    const base = createDefaultSushiState();
    const first = applySushiResult(
      base,
      { mode: 'career', levelId: 1, passed: true, stars: 2, income: 240, score: 300, coins: 40, served: 6, bestCombo: 3 },
      { today: '2026-12-29' },
    );
    assert.equal(first.rewards.coins, 40);
    assert.equal(first.state.coins, 100);
    assert.equal(first.state.levels[1].stars, 2);
    assert.equal(first.state.levels[1].completed, true);
    assert.equal(first.rewards.unlockedNext, 2);
    assert.equal(isSushiLevelUnlocked(first.state, 2), true);
    assert.equal(first.state.dailyCareerIso, '2026-12-29');
    assert.ok(first.rewards.newAchievements.some((a) => a.id === 'first-order'));
    assert.equal(readSushiState().levels[1].bestIncome, 240);

    const worse = applySushiResult(first.state, {
      mode: 'career',
      levelId: 1,
      passed: true,
      stars: 1,
      income: 170,
      score: 100,
      coins: 10,
      served: 6,
      bestCombo: 1,
    });
    assert.equal(worse.state.levels[1].stars, 2);
    assert.equal(worse.state.levels[1].bestIncome, 240);
    assert.equal(worse.rewards.starsGained, 0);

    const endless = applySushiResult(worse.state, {
      mode: 'endless',
      passed: true,
      stars: 0,
      income: 900,
      score: 1200,
      coins: 50,
      served: 20,
      bestCombo: 5,
    });
    assert.equal(endless.state.highScore, 1200);
    assert.equal(endless.rewards.newBest, true);
    assert.ok(endless.rewards.newAchievements.some((a) => a.id === 'endless-1000'));
    assert.ok(endless.rewards.newAchievements.some((a) => a.id === 'combo-5'));

    const failed = applySushiResult(endless.state, {
      mode: 'career',
      levelId: 2,
      passed: false,
      stars: 0,
      income: 100,
      score: 120,
      coins: 5,
      served: 2,
      bestCombo: 1,
    });
    assert.equal(failed.state.levels[2].completed, false);
    assert.equal(failed.state.levels[2].stars, 0);
    assert.equal(isSushiLevelUnlocked(failed.state, 3), false);
  });
});

test('Koleksi: reward Sushi Master menambah stat sushiServed dan progres kit Piring Sushi', async () => {
  const dl = await import('../globeskip/data-loader.mjs');
  await dl.loadGlobeSkipData();
  const col = await import('../globeskip/collection.mjs');
  withBrowserStorage(() => {
    const res = col.recordCollectionReward({
      source: 'sushi-master',
      isDaily: true,
      completedRun: true,
      statDelta: { sushiServed: 5 },
      eventKey: 'sushi-master:test-run-1',
    });
    assert.ok(res);
    const state = col.readCollectionState();
    assert.equal(state.stats.sushiServed, 5);
    assert.equal(state.stats.gamesPlayedByType['sushi-master'], 1);
    assert.equal(state.stats.gamesPlayedByType['country-outline-quiz'], undefined);

    const kit = col.getKitProgress(state).find((k) => k.kit.id === 'sushi-plate');
    assert.ok(kit, 'kit sushi-plate harus ada');
    assert.equal(kit.kit.metricKey, 'sushiServed');
    assert.equal(kit.value, 5);
    assert.equal(kit.currentTier, 1);
    assert.equal(kit.nextTier.tier, 2);

    const kitData = JSON.parse(readFileSync(join(ROOT, 'landing/globeskip/data/collection.json'), 'utf8')).kit;
    assert.equal(kitData.length, 12);
    assert.equal(kitData.some((k) => k.id === 'border-loupe'), false);
    assert.equal(kitData.find((k) => k.id === 'sushi-plate').playHref, '/sushi-master');
  });
});
