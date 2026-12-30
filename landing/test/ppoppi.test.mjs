import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

globalThis.fetch = async (url) => {
  const file = join(ROOT, String(url).replace(/^\//, ''));
  const text = readFileSync(file, 'utf8');
  return { json: async () => JSON.parse(text) };
};

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

function installBrowserStorage() {
  const ls = makeMemoryStorage();
  globalThis.localStorage = ls;
  globalThis.window = {
    localStorage: ls,
    clearTimeout: () => {},
    setTimeout: () => {},
  };
  return ls;
}

const P = await import('../globeskip/ppoppi/data.mjs');
const shapesMod = await import('../globeskip/ppoppi/shapes.mjs');
const engine = await import('../globeskip/ppoppi/engine.mjs');
const damageMod = await import('../globeskip/ppoppi/damage.mjs');
const scoring = await import('../globeskip/ppoppi/scoring.mjs');
const storage = await import('../globeskip/ppoppi/storage.mjs');
const sharedStorage = await import('../globeskip/storage.mjs');

test('PPOPPI: 10 bentuk, 4 terbuka awal, 6 terkunci, semua geometri valid', () => {
  assert.equal(P.SHAPES.length, 10);
  const expected = ['triangle', 'circle', 'star', 'heart', 'umbrella', 'flower', 'diamond', 'crescent', 'butterfly', 'cloud'];
  assert.deepEqual(P.SHAPES.map((s) => s.id), expected);
  assert.equal(P.SHAPES.filter((s) => s.unlockedByDefault).length, 4);
  assert.equal(P.SHAPES.filter((s) => !s.unlockedByDefault).length, 6);
  for (const shape of P.SHAPES) {
    const geom = shapesMod.getShapeGeometry(shape.id);
    assert.ok(geom.points.length >= 120, `${shape.id} terlalu sedikit`);
    for (const pt of geom.points) {
      assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
    }
    const d = shapesMod.getShapeSvgPath(shape.id);
    assert.match(d, /^M.+Z$/);
  }
  assert.equal(P.MODES.length, 3);
  assert.deepEqual(P.MODES.map((m) => m.id), ['classic', 'time-attack', 'practice']);
  assert.equal(P.DIFFICULTIES.length, 3);
  assert.equal(P.CLASSIC_LEVELS.length, 7);
});

test('PPOPPI engine: validasi berurutan, anti-skip, anti-teleport, dan selesai penuh', () => {
  const empty = engine.createCarveSession({ shapeId: 'triangle', difficulty: 'medium' });
  const pts = empty.geometry.points;
  const skipStart = pts[Math.floor(pts.length * 0.4)];
  const evSkipBegin = engine.beginScratch(empty, skipStart, 0);
  assert.equal(evSkipBegin.antiSkip, true);
  assert.equal(empty.isScratching, false);

  const s = engine.createCarveSession({ shapeId: 'triangle', difficulty: 'medium', seed: 42 });
  engine.beginScratch(s, pts[0], 0);
  assert.equal(s.isScratching, true);
  assert.equal(s.carvedCount, 1);
  const teleportEv = engine.stepScratch(s, pts[Math.floor(pts.length / 2)], 20);
  assert.equal(teleportEv.antiSkip, true);
  assert.equal(s.isScratching, false);
  engine.endScratch(s);

  const run = engine.createCarveSession({ shapeId: 'triangle', difficulty: 'easy', seed: 42 });
  const rp = run.geometry.points;
  engine.beginScratch(run, rp[0], 0);
  let completed = false;
  let t = 0;
  for (let i = 1; i < rp.length; i += 1) {
    t += 45;
    const ev = engine.stepScratch(run, rp[i], t);
    if (ev.completed) {
      completed = true;
      break;
    }
  }
  assert.equal(completed, true, 'goresan berurutan harus menyelesaikan bentuk');
  assert.equal(run.phase, 'extracting');
  assert.equal(run.carvedCount, run.pointCount);
  assert.equal(run.scoreSummary.stars >= 1, true);
  let extracted = false;
  for (let i = 0; i < 40; i += 1) {
    const tick = engine.tickSession(run, 0.05);
    if (tick.extractedDone) {
      extracted = true;
      break;
    }
  }
  assert.equal(extracted, true);
  assert.equal(run.phase, 'extracted');
  assert.equal(engine.getProgressRatio(run), 1);
  assert.ok(engine.getAccuracyPct(run) >= 90);
});

test('PPOPPI Crack Meter: status, cabang retakan, shatter, dan latihan bebas retak', () => {
  assert.equal(damageMod.getCrackStatus(100), 'safe');
  assert.equal(damageMod.getCrackStatus(60), 'warning');
  assert.equal(damageMod.getCrackStatus(30), 'critical');
  assert.equal(damageMod.getCrackStatus(0), 'shattered');

  const dmg = damageMod.createDamageState(100);
  const r1 = damageMod.applyCarveDamage(dmg, 45, { point: { x: P.CANDY_CENTER.x + 30, y: P.CANDY_CENTER.y - 20 }, nowMs: 100, countMistake: true });
  assert.equal(r1.damageState.status, 'warning');
  assert.equal(r1.damageState.mistakes, 1);
  assert.equal(r1.newCrack, true);
  assert.ok(dmg.cracks.length >= 1);
  assert.ok(dmg.cracks.some((c) => c.segments.length >= 2));
  assert.ok(dmg.shakeIntensity > 0);

  const rShatter = damageMod.applyCarveDamage(dmg, 200, { point: P.CANDY_CENTER, nowMs: 200 });
  assert.equal(rShatter.shatteredNow, true);
  assert.equal(dmg.integrityPct, 0);
  assert.equal(dmg.shattered, true);
  assert.equal(damageMod.getCrackStatus(dmg.integrityPct), 'shattered');
  assert.ok(dmg.cracks.length >= 5);
  assert.equal(damageMod.decayShake(dmg, 0.2) >= 0, true);

  const practice = engine.createCarveSession({ shapeId: 'circle', difficulty: 'hard', mode: 'practice', practiceNoCrack: true });
  const pp = practice.geometry.points;
  engine.beginScratch(practice, pp[0], 0);
  engine.stepScratch(practice, P.CANDY_CENTER, 1000);
  engine.stepScratch(practice, { x: P.CANDY_CENTER.x + 10, y: P.CANDY_CENTER.y + 10 }, 2000);
  assert.equal(practice.damage.damage, 0);
  assert.equal(practice.damage.shattered, false);
  assert.equal(practice.phase, 'carving');
});

test('PPOPPI engine: kecepatan tinggi di atas batas menambah tekanan retakan', () => {
  const s = engine.createCarveSession({ shapeId: 'triangle', difficulty: 'medium', seed: 7 });
  const pts = s.geometry.points;
  engine.beginScratch(s, pts[0], 0);
  let moved = false;
  for (let i = 3; i < 12 && !moved; i += 1) {
    const dist = Math.hypot(pts[i].x - pts[0].x, pts[i].y - pts[0].y);
    if (dist > 8 && dist < 40) {
      engine.stepScratch(s, pts[i], 1);
      moved = true;
    }
  }
  assert.equal(moved, true);
  assert.ok(s.damage.damage > 0, 'kecepatan di atas speedLimit harus merusak permen');
});

test('PPOPPI skor: formula 1000 + 500 + 300 + 200 - penalti, bintang, dan clamp', () => {
  const perfect = scoring.computePpoppiScore({
    completed: true,
    accuracyPct: 100,
    integrityPct: 100,
    elapsedSec: 10,
    parTimeSec: 24,
    mistakes: 0,
    difficultyMultiplier: 1,
  });
  assert.equal(perfect.base, 1000);
  assert.equal(perfect.accuracyBonus, 500);
  assert.equal(perfect.integrityBonus, 300);
  assert.equal(perfect.timeBonus, 200);
  assert.equal(perfect.mistakePenalty, 0);
  assert.equal(perfect.total, 2000);
  assert.equal(perfect.stars, 3);

  const penalized = scoring.computePpoppiScore({
    completed: true,
    accuracyPct: 100,
    integrityPct: 100,
    elapsedSec: 10,
    parTimeSec: 24,
    mistakes: 2,
    difficultyMultiplier: 1,
  });
  assert.equal(penalized.mistakePenalty, 90);
  assert.equal(penalized.total, 1910);

  const slow = scoring.computePpoppiScore({
    completed: true,
    accuracyPct: 0,
    integrityPct: 0,
    elapsedSec: 999,
    parTimeSec: 20,
    mistakes: 0,
    difficultyMultiplier: 1,
  });
  assert.equal(slow.timeBonus, 0);
  assert.equal(slow.total, 1000);
  assert.equal(slow.stars, 1);

  const practice = scoring.computePpoppiScore({
    completed: true,
    accuracyPct: 100,
    integrityPct: 0,
    elapsedSec: 5,
    parTimeSec: 24,
    practiceNoCrack: true,
  });
  assert.equal(practice.integrityBonus, 300);

  const failed = scoring.computePpoppiScore({ completed: false });
  assert.equal(failed.total, 0);
  assert.equal(failed.stars, 0);
});

test('PPOPPI penyimpanan lokal tahan korup dan reset aman', () => {
  const ls = installBrowserStorage();
  const def = storage.loadPpoppiState();
  assert.equal(def.coins, 80);
  assert.equal(Object.keys(def.unlockedShapes).length, 4);
  assert.equal(Object.keys(def.unlockedSkins).length, 1);
  assert.equal(Object.keys(def.unlockedThemes).length, 1);
  assert.equal(def.classicLevels[1].unlocked, true);
  assert.equal(def.classicLevels[2].unlocked, false);

  def.coins = 245;
  def.xp = 130;
  const saved = storage.savePpoppiState(def);
  const loaded = storage.loadPpoppiState();
  assert.equal(loaded.coins, 245);
  assert.equal(loaded.xp, 130);
  assert.equal(saved.version, 1);

  ls.setItem(storage.PPOPPI_STORAGE_KEY, '{rusak');
  const recovered = storage.loadPpoppiState();
  assert.equal(recovered.coins, 80);
  assert.equal(Object.keys(recovered.unlockedShapes).length, 4);

  const reset = storage.resetPpoppiState();
  assert.equal(reset.coins, 80);
  assert.equal(reset.xp, 0);
});

test('PPOPPI progresi: outcome klasik, time attack, unlock koin, achievement', () => {
  installBrowserStorage();
  let state = storage.createDefaultPpoppiState();
  state.coins = 500;

  const taOnly = storage.recordPpoppiOutcome(storage.createDefaultPpoppiState(), {
    mode: 'time-attack',
    completed: true,
    stars: 3,
    total: 2600,
    integrityPct: 100,
    elapsedSec: 90,
    coins: 30,
    xp: 40,
    timeAttackCount: 1,
  });
  assert.equal(taOnly.state.achievements['three-stars'], undefined, 'tiga bintang hanya untuk mode Klasik');
  assert.equal(taOnly.state.stats.dailyBestByDate, undefined, 'state harian sudah dihapus');

  const outcome = storage.recordPpoppiOutcome(state, {
    mode: 'classic',
    level: 3,
    completed: true,
    stars: 3,
    total: 2050,
    integrityPct: 100,
    elapsedSec: 12,
    coins: 80,
    xp: 120,
  });
  state = outcome.state;
  assert.equal(state.classicLevels[3].completed, true);
  assert.equal(state.classicLevels[4].unlocked, true);
  assert.equal(state.unlockedShapes.umbrella, true);
  assert.ok(state.achievements['first-carve']);
  assert.ok(state.achievements['flawless-100']);
  assert.ok(state.achievements['three-stars']);
  assert.equal(state.stats.wins, 1);

  const practice = storage.recordPpoppiOutcome(state, {
    mode: 'practice',
    completed: true,
    stars: 1,
    total: 900,
    integrityPct: 85,
    elapsedSec: 25,
    coins: 20,
    xp: 35,
  });
  state = practice.state;
  assert.equal(state.classicLevels[4].unlocked, true);
  assert.equal(state.stats.dailyBestByDate, undefined);

  const ta = storage.recordPpoppiOutcome(state, {
    mode: 'time-attack',
    completed: true,
    stars: 2,
    total: 3200,
    integrityPct: 90,
    elapsedSec: 90,
    coins: 30,
    xp: 40,
    timeAttackCount: 3,
  });
  state = ta.state;
  assert.equal(state.stats.bestTimeAttackCount, 3);
  assert.equal(state.stats.bestTimeAttackScore, 3200);
  assert.ok(state.achievements['speed-carver']);

  const fail = storage.recordPpoppiOutcome(state, {
    mode: 'classic',
    level: 1,
    completed: false,
    failReason: 'shattered',
    stars: 0,
    total: 0,
  });
  assert.equal(fail.state.stats.shatters, 1);
  assert.equal(fail.state.stats.gamesPlayed, state.stats.gamesPlayed + 1);

  let unlock = storage.unlockItemWithCoins({ ...state, coins: 50 }, 'shape', 'cloud', 300);
  assert.equal(unlock.ok, false);
  unlock = storage.unlockItemWithCoins({ ...state, coins: 400 }, 'shape', 'cloud', 300);
  assert.equal(unlock.ok, true);
  assert.equal(unlock.state.coins, 100);
  assert.equal(unlock.state.unlockedShapes.cloud, true);

  const skin = storage.unlockItemWithCoins({ ...state, coins: 500 }, 'skin', 'jade-pin', 240);
  assert.equal(skin.ok, true);
  assert.equal(skin.state.settings.needleSkin, 'jade-pin');
  const theme = storage.unlockItemWithCoins({ ...state, coins: 500 }, 'theme', 'night-lantern', 200);
  assert.equal(theme.ok, true);
  assert.equal(theme.state.settings.tableTheme, 'night-lantern');

  let collector = storage.normalizePpoppiState({ ...state, coins: 9999 });
  for (const shape of P.SHAPES) {
    if (!collector.unlockedShapes[shape.id]) {
      collector = storage.unlockItemWithCoins(collector, 'shape', shape.id, shape.cost).state;
    }
  }
  assert.equal(Object.keys(collector.unlockedShapes).length, 10);
  assert.ok(collector.achievements['shape-collector']);
  assert.equal(storage.computePlayerLevel(0).level, 1);
  assert.ok(storage.computePlayerLevel(1000).level >= 2);
});

test('Integrasi arkade: katalog, label, progres harian, dan reward koleksi ppoppi', async () => {
  installBrowserStorage();
  const dl = await import('../globeskip/data-loader.mjs');
  await dl.loadGlobeSkipData();
  const { GAMES_CATALOG, sourceLabel } = await import('../globeskip/shell.mjs');
  const entry = GAMES_CATALOG.find((g) => g.id === 'ppoppi');
  assert.ok(entry, 'ppoppi harus ada di katalog');
  assert.equal(entry.dailyKey, 'ppoppi');
  assert.equal(entry.icon, 'ppoppi');
  assert.equal(sourceLabel('ppoppi'), 'PPOPPI');
  assert.equal(GAMES_CATALOG.some((g) => g.id === 'population-higher-lower'), false);

  const dateIso = '2026-12-30';
  sharedStorage.recordDailyGameCompletion('ppoppi', dateIso);
  let progress = sharedStorage.getDailyGamesProgress(dateIso);
  assert.equal(progress.total, 4);
  assert.equal(progress.completedMap.ppoppi, true);
  assert.equal(progress.completedCount, 1);
  sharedStorage.recordDailyGameCompletion('ppoppi', dateIso);
  progress = sharedStorage.getDailyGamesProgress(dateIso);
  assert.equal(progress.completedCount, 1);

  const col = await import('../globeskip/collection.mjs');
  const res = col.recordCollectionReward({
    source: 'ppoppi',
    isDaily: true,
    completedRun: true,
    statDelta: { ppoppiExtracted: 3 },
    eventKey: 'ppoppi:test-run-1',
  });
  assert.ok(res);
  const state = col.readCollectionState();
  assert.equal(state.stats.ppoppiExtracted, 3);
  assert.equal(state.stats.gamesPlayedByType.ppoppi, 1);
  const kit = col.getKitProgress(state).find((k) => k.kit.id === 'dalgona-tin');
  assert.ok(kit, 'kit dalgona-tin harus ada');
  assert.equal(kit.kit.metricKey, 'ppoppiExtracted');
  assert.equal(kit.value, 3);
  assert.equal(kit.currentTier, 1);
  const kitJson = JSON.parse(readFileSync(join(ROOT, 'landing', 'globeskip', 'data', 'collection.json'), 'utf8'));
  assert.equal(kitJson.kit.length, 12);
  assert.equal(kitJson.kit.some((k) => k.id === 'ladder-rope'), false);
  assert.equal(kitJson.kit.find((k) => k.id === 'dalgona-tin').playHref, '/ppoppi');
});

test('PPOPPI UI bersih: tanpa mode harian, level select, teks Korea, atau em-dash', () => {
  const files = ['panels.mjs', 'view.mjs', 'render.mjs', 'data.mjs', 'storage.mjs'];
  for (const file of files) {
    const src = readFileSync(join(ROOT, 'landing', 'globeskip', 'ppoppi', file), 'utf8');
    assert.doesNotMatch(src, /[가-힣]/, `${file} masih mengandung teks Korea`);
    assert.doesNotMatch(
      src,
      /DALGONA ARTISAN|Dalgona Artisan|ppoppi-play-daily|ppoppi-open-levels|ppoppi-start-level|getDailyChallengeSpec|dailyBestByDate/,
      `${file} masih mengandung sisa mode harian/level`,
    );
  }
  const panels = readFileSync(join(ROOT, 'landing', 'globeskip', 'ppoppi', 'panels.mjs'), 'utf8');
  assert.match(panels, /Ukir pelan/);
  assert.equal(panels.includes('ppoppi-mode-daily'), false);
  assert.equal(panels.includes('Cara Bermain'), false);
  assert.equal(panels.includes('\u2014'), false, 'copy panel mengandung em-dash');
});

test('PPOPPI aset & modul tersedia offline', () => {
  for (const file of ['data.mjs', 'shapes.mjs', 'damage.mjs', 'scoring.mjs', 'engine.mjs', 'storage.mjs', 'audio.mjs', 'render.mjs', 'panels.mjs', 'view.mjs', 'ppoppi.css']) {
    const p = join(ROOT, 'landing', 'globeskip', 'ppoppi', file);
    assert.ok(existsSync(p), `${file} hilang`);
    assert.ok(statSync(p).size > 200, `${file} terlalu kecil`);
  }
  const sprite = join(ROOT, 'landing', 'globeskip', 'kit', 'dalgona-tin.png');
  assert.ok(existsSync(sprite));
  const buf = readFileSync(sprite);
  assert.equal(buf[0], 0x89);
  assert.equal(buf.subarray(1, 4).toString('ascii'), 'PNG');
  assert.equal(existsSync(join(ROOT, 'landing', 'globeskip', 'kit', 'ladder-rope.png')), false);
  const html = readFileSync(join(ROOT, 'landing', 'dashboard.html'), 'utf8');
  assert.ok(html.includes('/landing/globeskip/ppoppi/ppoppi.css'));
});
