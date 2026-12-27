import test from 'node:test';
import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import {
  TOTAL_ARTIFACTS,
  TOTAL_LANTERNS,
  computeCashDelta,
  computeMedal,
  getMinigameBonusXp,
  getMinigameSummary,
  loadMinigameState,
  recordMinigameResult,
  resetMinigameState,
} from '../minigames/mg-storage.mjs';
import {
  ARTIFACT_DETAILS,
  KITCHEN_RECIPES,
  SHOP_SCENARIOS,
  buildDetectiveCase,
  buildLanternChallenge,
} from '../minigames/mg-games-data.mjs';
import {
  MINIGAME_PRELOAD_LIST,
  clearMinigameAssetCache,
  disposeObject3D,
  getCachedMinigameAssetCount,
} from '../minigames/mg-assets.mjs';
import { GRAND_HALLS, ISLANDS, sampleIslandGround } from '../minigames/mg-world-3d.mjs';

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => { map.set(key, String(val)); },
    removeItem: key => { map.delete(key); },
    clear: () => map.clear(),
  };
}

test('minigame storage isolates accounts, records medals, and sums XP safely', () => {
  const prev = globalThis.localStorage;
  globalThis.localStorage = makeMemoryStorage();
  try {
    assert.equal(getMinigameBonusXp('user-a'), 0);
    recordMinigameResult('user-a', {
      gameKey: 'lantern',
      score: 300,
      ratio: 0.8,
      xpGain: 25,
      badgeItem: { field: 'litLanterns', value: 'lantern-0' },
    });
    recordMinigameResult('user-a', {
      gameKey: 'kitchen',
      score: 1000,
      ratio: 1,
      xpGain: 35,
      badgeItem: { field: 'servedStalls', value: 'JPN' },
    });
    assert.equal(getMinigameBonusXp('user-a'), 60);
    assert.equal(getMinigameBonusXp('user-b'), 0);

    const summary = getMinigameSummary('user-a');
    assert.equal(summary.litCount, 1);
    assert.equal(summary.medalCount, 2);
    assert.equal(summary.badgeLabel, `1/${TOTAL_LANTERNS}`);
    assert.equal(loadMinigameState('user-a').medals.lantern, 'silver');
    assert.equal(loadMinigameState('user-a').medals.kitchen, 'gold');

    resetMinigameState('user-a');
    assert.equal(getMinigameBonusXp('user-a'), 0);
  } finally {
    globalThis.localStorage = prev;
  }
});

test('minigame medal thresholds and cash tray delta calculations are exact', () => {
  assert.equal(computeMedal(1), 'gold');
  assert.equal(computeMedal(0.8), 'silver');
  assert.equal(computeMedal(0.55), 'bronze');
  assert.equal(computeMedal(0.2), 'none');

  assert.deepEqual(computeCashDelta(850, 850), { target: 850, current: 850, remaining: 0, exact: true, overpaid: false });
  assert.deepEqual(computeCashDelta(850, 700), { target: 850, current: 700, remaining: 150, exact: false, overpaid: false });
  assert.deepEqual(computeCashDelta(850, 900), { target: 850, current: 900, remaining: -50, exact: false, overpaid: true });
});

test('all 5 minigame datasets are complete and sourced without empty prompts', () => {
  assert.equal(KITCHEN_RECIPES.length, 6);
  for (const r of KITCHEN_RECIPES) {
    assert.equal(r.steps.length, 3);
    for (const s of r.steps) assert.equal(s.options.filter(o => o.ok).length, 1);
  }
  assert.equal(SHOP_SCENARIOS.length, 12);
  assert.equal(ARTIFACT_DETAILS.length, TOTAL_ARTIFACTS);

  for (let i = 0; i < TOTAL_LANTERNS; i++) {
    const ch = buildLanternChallenge(i);
    assert.equal(ch.options.length, 4);
    assert.equal(ch.options.filter(o => o.correct).length, 1);
    assert.ok(ch.prompt.length > 12);
  }

  const kase = buildDetectiveCase(0);
  assert.equal(kase.candidates.length, 4);
  assert.equal(Object.keys(kase.cluesByWitness).length, 4);
  assert.ok(kase.candidates.some(c => c.id === kase.targetId));
});

test('minigame asset preloader disposes geometries, materials, textures, and clears cache cleanly', async () => {
  assert.ok(MINIGAME_PRELOAD_LIST.length >= 40);
  const dirs = ['world', 'chars', 'town', 'market', 'food', 'pirate', 'props'];
  for (const item of MINIGAME_PRELOAD_LIST) {
    let found = false;
    for (const dir of dirs) {
      try {
        await stat(new URL(`../media/minigame/${dir}/${item.name}`, import.meta.url));
        found = true;
        break;
      } catch {
        // Check next asset folder.
      }
    }
    assert.equal(found, true, `Preload asset missing: ${item.name}`);
  }

  let geoDisposed = 0;
  let matDisposed = 0;
  let texDisposed = 0;
  const fakeRoot = {
    traverse(fn) {
      fn({
        geometry: { dispose() { geoDisposed++; } },
        material: {
          map: { dispose() { texDisposed++; } },
          dispose() { matDisposed++; },
        },
      });
    },
  };
  disposeObject3D(fakeRoot);
  assert.equal(geoDisposed, 1);
  assert.equal(matDisposed, 1);
  assert.equal(texDisposed, 1);

  clearMinigameAssetCache();
  assert.equal(getCachedMinigameAssetCount(), 0);

  const musicStat = await stat(new URL('../media/minigame/music/firelit-tavern.mp3', import.meta.url));
  assert.ok(musicStat.size > 100_000, 'firelit-tavern.mp3 should exist and be non-empty');
  const voiceStat = await stat(new URL('../media/minigame/voices/nara-welcome.mp3', import.meta.url));
  assert.ok(voiceStat.size > 10_000, 'nara-welcome.mp3 should exist and be non-empty');
  const worldGlbStat = await stat(new URL('../media/minigame/world/festival-island.glb', import.meta.url));
  assert.ok(worldGlbStat.size > 500_000, 'festival-island.glb (Blender + KayKit) should exist and be non-empty');

  assert.ok(ISLANDS[0].rx >= 100, 'main island should be expanded 5x in area');
  assert.equal(GRAND_HALLS.length, 2);
  const insideMainHall = sampleIslandGround(0, -32);
  assert.equal(insideMainHall.walkable, true);
  assert.match(insideMainHall.zone.name, /Balai Agung/);
  const insideSakuraHouse = sampleIslandGround(152, -15);
  assert.equal(insideSakuraHouse.walkable, true);
  assert.match(insideSakuraHouse.zone.name, /Rumah Teh Sakura/);
});
