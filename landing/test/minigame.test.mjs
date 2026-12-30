import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AVATAR_ACCESSORIES,
  AVATAR_CHARACTERS,
  AVATAR_GLIDERS,
  PHOTO_FILTERS,
  SKY_MOODS,
  TOTAL_ARTIFACTS,
  TOTAL_LANTERNS,
  WEATHER_THEMES,
  claimDailyMissionReward,
  computeCashDelta,
  computeMedal,
  getMinigameBonusXp,
  getMinigameSummary,
  getTodayDateKey,
  getUnlockedAccessories,
  getUnlockedGliders,
  loadMinigameState,
  normalizeMinigameState,
  recordMinigameResult,
  resetMinigameState,
  saveMinigameState,
} from '../minigames/mg-storage.mjs';
import {
  ARTIFACT_DETAILS,
  COURIER_MISSIONS,
  KITCHEN_RECIPES,
  SHOP_SCENARIOS,
  TEA_CEREMONIES,
  TELESCOPE_TARGETS,
  TOYBOX_MESSAGES,
  buildChangeMakerTask,
  buildDailyMissions,
  buildDetectiveCase,
  buildKitchenRushQueue,
  buildLanternChallenge,
  buildTeaScriptQuiz,
} from '../minigames/mg-games-data.mjs';
import {
  MINIGAME_PRELOAD_LIST,
  clearMinigameAssetCache,
  disposeObject3D,
  getCachedMinigameAssetCount,
} from '../minigames/mg-assets.mjs';
import {
  ARTIFACT_COORDS,
  BERAWAN_SKY_PRESETS,
  CERAH_SKY_PRESETS,
  GRAND_HALLS,
  ISLANDS,
  resolveSkyTarget,
  sampleIslandGround,
  shouldSpawnAmbientLantern,
} from '../minigames/mg-world-3d.mjs';
import {
  EXTRA_ARTIFACT_COORDS,
  OUTER_NPC_SPECS,
  SEAT_SPOTS,
  computeSeatStandPoint,
  createSittableSeats,
  resolveSeatSurface,
} from '../minigames/mg-world-extras.mjs';
import { mergeStaticWorldByIslandAndMaterial, warmUpSceneGpu } from '../minigames/mg-perf-utils.mjs';
import * as THREE from '../vendor/three.module.js';
import { startPreviewServer } from '../preview.mjs';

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

test('all expanded U4 minigame datasets are complete and sourced without empty prompts', () => {
  assert.equal(KITCHEN_RECIPES.length, 12);
  for (const r of KITCHEN_RECIPES) {
    assert.equal(r.steps.length, 3);
    for (const s of r.steps) {
      assert.equal(s.options.length, 3);
      assert.equal(s.options.filter(o => o.ok).length, 1);
    }
  }
  const rushQueue = buildKitchenRushQueue(2, 4);
  assert.equal(rushQueue.length, 4);

  assert.equal(SHOP_SCENARIOS.length, 24);
  const cm = buildChangeMakerTask(SHOP_SCENARIOS[0]);
  assert.ok(cm.paidAmount > SHOP_SCENARIOS[0].price);
  assert.equal(cm.changeDue, cm.paidAmount - SHOP_SCENARIOS[0].price);

  assert.equal(TOTAL_ARTIFACTS, 15);
  assert.equal(ARTIFACT_DETAILS.length, TOTAL_ARTIFACTS);
  assert.equal(ARTIFACT_COORDS.length, TOTAL_ARTIFACTS);
  assert.equal(EXTRA_ARTIFACT_COORDS.length, 5);
  assert.equal(OUTER_NPC_SPECS.length, 4);
  assert.equal(Object.keys(TOYBOX_MESSAGES).length, 15);

  assert.equal(TEA_CEREMONIES.length, 5);
  for (let i = 0; i < TEA_CEREMONIES.length; i++) {
    const q = buildTeaScriptQuiz(i);
    assert.equal(q.options.length, 3);
    assert.equal(q.options.filter(o => o.ok).length, 1);
  }
  assert.equal(TELESCOPE_TARGETS.length, 5);
  assert.equal(COURIER_MISSIONS.length, 4);

  for (let i = 0; i < TOTAL_LANTERNS; i++) {
    const ch = buildLanternChallenge(i);
    assert.equal(ch.options.length, 4);
    assert.equal(ch.options.filter(o => o.correct).length, 1);
    assert.ok(ch.prompt.length > 12);
  }

  const kase = buildDetectiveCase(0, [], 'standard');
  assert.equal(kase.candidates.length, 4);
  assert.equal(Object.keys(kase.cluesByWitness).length, 4);
  assert.ok(kase.candidates.some(c => c.id === kase.targetId));

  const expertCase = buildDetectiveCase(1, [], 'expert');
  assert.equal(expertCase.candidates.length, 6);
  assert.equal(expertCase.difficulty, 'expert');
  assert.ok(expertCase.candidates.every(c => c.region && c.capital && c.language && c.script));
});

test('U5 storage unlocks accessories, daily missions, weather themes, and photo filters cleanly', () => {
  const prev = globalThis.localStorage;
  globalThis.localStorage = makeMemoryStorage();
  try {
    assert.deepEqual(Object.keys(WEATHER_THEMES), ['berawan', 'cerah']);
    assert.deepEqual(Object.keys(PHOTO_FILTERS), ['normal', 'ghibli', 'lantern', 'vintage']);
    assert.equal(AVATAR_ACCESSORIES.length, 5);
    assert.equal(AVATAR_ACCESSORIES.some(a => a.id === 'kite-glider'), false);
    assert.equal(AVATAR_GLIDERS.length, 2);
    assert.equal(AVATAR_GLIDERS.some(g => g.id === 'kite-glider'), true);

    const today = getTodayDateKey(new Date('2026-12-27T08:00:00Z'));
    assert.equal(today, '2026-12-27');
    const daily = buildDailyMissions(today);
    assert.equal(daily.length, 3);

    const initial = loadMinigameState('user-u5');
    assert.equal(initial.weatherMode, 'berawan');
    assert.equal(initial.snowEnabled, true);
    assert.equal(initial.skyMood, 'senja');
    assert.equal(initial.equippedAccessory, 'none');
    assert.equal(initial.equippedGlider, 'kite-glider');
    assert.equal(getUnlockedAccessories(initial).length, 1, 'Collectible accessories must start locked except none');
    assert.equal(getUnlockedAccessories(initial).includes('none'), true);
    assert.equal(getUnlockedAccessories(initial).includes('caping'), false);
    assert.equal(getUnlockedGliders(initial).includes('kite-glider'), true);

    // Legacy saves that stored kite-glider in equippedAccessory migrate cleanly to separate slots
    const migrated = normalizeMinigameState({ equippedAccessory: 'kite-glider' });
    assert.equal(migrated.equippedAccessory, 'none');
    assert.equal(migrated.equippedGlider, 'kite-glider');

    initial.foundArtifacts = ARTIFACT_DETAILS.slice(0, 5).map(a => a.id);
    initial.teaCeremonies = ['JPN'];
    initial.litLanterns = Array.from({ length: TOTAL_LANTERNS }, (_, i) => `lantern-${i}`);
    initial.sparkBestCombo = 6;
    initial.solvedCases = ['case-0', 'case-1', 'case-2'];
    saveMinigameState('user-u5', initial);

    const unlocked = getUnlockedAccessories(loadMinigameState('user-u5'));
    assert.ok(unlocked.includes('caping'));
    assert.ok(unlocked.includes('sakura-hat'));
    assert.ok(unlocked.includes('gold-lantern'));
    assert.ok(unlocked.includes('curator-cape'));
    const unlockedGliders = getUnlockedGliders(loadMinigameState('user-u5'));
    assert.ok(unlockedGliders.includes('kite-glider'));

    const claim1 = claimDailyMissionReward('user-u5', daily[0].id, 30, today);
    assert.equal(claim1.claimed, true);
    assert.equal(claim1.state.totalXp, 30);
    const claim2 = claimDailyMissionReward('user-u5', daily[0].id, 30, today);
    assert.equal(claim2.claimed, false);
    assert.equal(claim2.state.totalXp, 30);
  } finally {
    globalThis.localStorage = prev;
  }
});

test('U1 static mesh merger collapses draw calls per island & material while preserving kept subtrees', () => {
  const root = new THREE.Group();
  const sharedMat = new THREE.MeshStandardMaterial({ color: 0xccbbaa });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(boxGeo, sharedMat);
    m.name = `Cottage_${i}`;
    m.position.set(i * 4, 1, 0);
    if (i === 2) m.scale.set(-1, 1, 1); // negative determinant mirrored mesh
    root.add(m);
  }
  const cutout = new THREE.Group();
  cutout.name = 'Cutout_grand_hall';
  const cutoutMesh = new THREE.Mesh(boxGeo, sharedMat);
  cutoutMesh.name = 'CutoutRoof';
  cutout.add(cutoutMesh);
  root.add(cutout);

  const rotor = new THREE.Mesh(boxGeo, sharedMat);
  rotor.name = 'Windmill_Blades_01';
  root.add(rotor);

  const terrain = new THREE.Mesh(boxGeo, sharedMat);
  terrain.name = 'Terrain_Archipelago';
  root.add(terrain);

  const result = mergeStaticWorldByIslandAndMaterial(root, {
    islands: ISLANDS,
    keepPredicate: obj => (
      obj.name === 'Cutout_grand_hall' ||
      obj.name === 'Terrain_Archipelago' ||
      /Windmill_Blades/.test(obj.name)
    ),
  });

  assert.equal(result.stats.sourceMeshes, 6);
  assert.equal(result.stats.mergedDrawCalls, 1);
  assert.ok(cutout.children.includes(cutoutMesh), 'Cutout subtree must remain unmerged');
  assert.ok(root.children.includes(rotor), 'Animated rotor must remain unmerged');
  assert.ok(root.children.includes(terrain), 'Terrain mesh must remain unmerged');
  assert.ok(result.mergedRoot.children.length >= 1);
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

  assert.ok(ISLANDS[0].rx >= 120, 'main island should be expanded 2x in the crescent archipelago');
  assert.equal(GRAND_HALLS.length, 6, 'all 6 houses on the map must be walk-in accessible');
  for (const hall of GRAND_HALLS) {
    const inside = sampleIslandGround(hall.x, hall.z);
    assert.equal(inside.walkable, true, `Walk-in house ${hall.id} must be walkable inside`);
    assert.ok(inside.zone.name.includes(hall.name), `Zone name "${inside.zone.name}" should include "${hall.name}"`);
  }
});

test('preview server registers and serves all minigame module routes including 2D map and quests', async () => {
  const srv = await startPreviewServer({ port: 0, host: '127.0.0.1' });
  try {
    const routes = [
      '/landing/minigames/mg-perf-utils.mjs',
      '/landing/minigames/mg-world-extras.mjs',
      '/landing/minigames/mg-minimap.mjs',
      '/landing/minigames/mg-map-2d.mjs',
      '/landing/minigames/mg-quests.mjs',
      '/landing/minigames/mg-modals-ext.mjs',
      '/landing/minigames/mg-modals-play.mjs',
    ];
    for (const r of routes) {
      const res = await fetch(new URL(r, srv.url));
      assert.equal(res.status, 200, `Route should return 200: ${r}`);
      assert.match(res.headers.get('content-type') || '', /javascript/);
    }
  } finally {
    await srv.close();
  }
});

test('Round 3: 2x world, 5 walkable catapults (1 per island), 12 seats, 6 quests, 12 achievements, structured NPCs, and GPU warm-up', async () => {
  assert.equal(AVATAR_CHARACTERS.length, 6);
  for (const ch of AVATAR_CHARACTERS) {
    const s = await stat(new URL(`../media/minigame/chars/${ch.file}`, import.meta.url));
    assert.ok(s.size > 100_000, `Character GLB missing: ${ch.file}`);
  }
  assert.equal(normalizeMinigameState({ avatarTone: 'crimson' }).avatarCharacter, 'guardian');
  assert.equal(normalizeMinigameState({ avatarCharacter: 'captain' }).avatarCharacter, 'captain');

  const { OCEAN_BOUNDARY_RADIUS, WORLD_SPAN } = await import('../minigames/mg-world-3d.mjs');
  const { CATAPULT_SPOTS, createCatapults } = await import('../minigames/mg-world-extras.mjs');
  const { ACHIEVEMENTS, MAIN_QUESTS, buildStructuredNpcDialog, computeAchievementStates, computeQuestStates } = await import('../minigames/mg-quests.mjs');

  assert.equal(WORLD_SPAN, 840);
  assert.equal(OCEAN_BOUNDARY_RADIUS, 192);
  assert.equal(CATAPULT_SPOTS.length, 5);
  for (const cat of CATAPULT_SPOTS) {
    const g = sampleIslandGround(cat.x, cat.z);
    assert.equal(g.walkable, true, `Catapult ${cat.id} at (${cat.x},${cat.z}) must be on walkable ground`);
  }

  assert.equal(MAIN_QUESTS.length, 6);
  assert.equal(ACHIEVEMENTS.length, 14);
  const blankState = normalizeMinigameState({});
  assert.equal(computeQuestStates(blankState).length, 6);
  assert.equal(computeAchievementStates(blankState).length, 14);
  const naraDialog = buildStructuredNpcDialog('npc-nara', blankState);
  assert.ok(naraDialog.greeting.length > 20 && naraDialog.lore.length > 20 && naraDialog.activeQuest);

  assert.equal(SEAT_SPOTS.length, 12);
  for (const sp of SEAT_SPOTS) {
    const g = sampleIslandGround(sp.x, sp.z);
    assert.equal(g.walkable, true, `Seat ${sp.id} at (${sp.x},${sp.z}) must be on walkable ground`);
  }
  const fakeScene = new THREE.Scene();
  const catRes = createCatapults(fakeScene, null, sampleIslandGround);
  assert.equal(catRes.items.length, 5);
  const seatRes = createSittableSeats(fakeScene, null, sampleIslandGround, null);
  await seatRes.ready;
  assert.equal(seatRes.seats.length, 12);
  assert.ok(seatRes.seats.every(s => s.kind === 'seat' && Number.isFinite(s.seatY) && Number.isFinite(s.standX)));

  let compiled = 0;
  let rendered = 0;
  let texturesInited = 0;
  const mockTex = new THREE.Texture();
  const mockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: mockTex }),
  );
  fakeScene.add(mockMesh);
  const cam = new THREE.PerspectiveCamera(46, 16 / 9, 0.25, 500);
  const mockRenderer = {
    initTexture: () => { texturesInited++; },
    compile: () => { compiled++; },
    render: () => { rendered++; },
  };
  await warmUpSceneGpu(mockRenderer, fakeScene, cam, { cullables: [] });
  assert.equal(texturesInited, 1);
  assert.equal(compiled, 1);
  assert.equal(rendered, 5);
});

test('Round 4: game-style character showcase camera, 360 spin, portrait renderer, and character bios', async () => {
  for (const ch of AVATAR_CHARACTERS) {
    assert.ok(typeof ch.origin === 'string' && ch.origin.length > 3, `Missing origin for ${ch.id}`);
    assert.ok(typeof ch.bio === 'string' && ch.bio.length > 12, `Missing bio for ${ch.id}`);
  }
  const { createThirdPersonController, renderCharacterPortraits } = await import('../minigames/mg-character-3d.mjs');
  assert.equal(typeof renderCharacterPortraits, 'function');

  const root = new THREE.Group();
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 8), new THREE.MeshBasicMaterial());
  const mockAvatar = {
    root,
    parts: { shadowDisc },
    updateAnim() {},
    setSeated() {},
  };
  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.2, 500);
  const ctrl = createThirdPersonController({
    avatar: mockAvatar,
    camera,
    sampleGround: () => ({ walkable: true, height: 1.0, zone: { name: 'Alun-Alun' } }),
    reducedMotion: true,
  });

  assert.equal(ctrl.isShowcaseMode(), false);
  ctrl.setShowcaseMode(true, { offsetRight: 0.72, offsetY: 0 });
  assert.equal(ctrl.isShowcaseMode(), true);
  ctrl.step(0.016, 0.016);
  const yawFront = ctrl.getFacingYaw();
  ctrl.spinShowcase(0.7);
  ctrl.step(0.016, 0.032);
  assert.ok(Math.abs(ctrl.getFacingYaw() - (yawFront + 0.7)) < 0.001, 'spinShowcase should rotate facing yaw');
  ctrl.orbitBy(-0.5, 0);
  ctrl.step(0.016, 0.048);
  assert.ok(ctrl.getFacingYaw() > yawFront + 0.7, 'orbitBy in showcase mode should spin character 360');
  ctrl.resetShowcaseSpin();
  ctrl.step(0.016, 0.064);
  assert.ok(Math.abs(ctrl.getFacingYaw() - yawFront) < 0.001, 'resetShowcaseSpin should return to front yaw');
  ctrl.setShowcaseMode(false);
  assert.equal(ctrl.isShowcaseMode(), false);
});

test('Round 5: 3-tab RPG quest/trophy UI and topographic 2D map POI hit-testing', async () => {
  const { renderTasksAchievementsModal } = await import('../minigames/mg-modals-ext.mjs');
  const { drawFullMap2D } = await import('../minigames/mg-map-2d.mjs');
  const st = normalizeMinigameState({});

  const questsHtml = renderTasksAchievementsModal(st, 'quests', 'quest-2');
  assert.match(questsHtml, /data-mg-tasks-tab="daily"/);
  assert.match(questsHtml, /data-mg-select-quest="quest-2"/);
  assert.match(questsHtml, /mg-quest-board/);

  // M4: lantern/artifact/XP stats and live badges moved into the Tugas modal header
  const statsHtml = renderTasksAchievementsModal(st, 'quests', null, '<span class="mg-chip">Live</span>');
  assert.match(statsHtml, /mg-task-stats/);
  assert.match(statsHtml, /Lentera/);
  assert.match(statsHtml, /mg-live-badges/);

  const { getActiveQuest } = await import('../minigames/mg-quests.mjs');
  const activeQuest = getActiveQuest(st);
  assert.ok(activeQuest && typeof activeQuest.chapter === 'string' && typeof activeQuest.objective === 'string');

  const achHtml = renderTasksAchievementsModal(st, 'achievements');
  assert.match(achHtml, /mg-trophy-grid/);
  assert.match(achHtml, /mg-trophy-card/);

  const noop = () => {};
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    lineCap: 'butt',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    roundRect: noop,
    fill: noop,
    stroke: noop,
    fillText: noop,
    measureText: txt => ({ width: String(txt || '').length * 6 }),
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    setLineDash: noop,
    drawImage: noop,
    createRadialGradient: () => ({ addColorStop: noop }),
  };
  const mockCanvas = { width: 1000, height: 700, getContext: () => mockCtx };
  const api = drawFullMap2D(mockCanvas, { zoom: 1, centerX: 0, centerZ: 0 });
  assert.ok(api && typeof api.hitTest === 'function' && api.pxPerMeter > 0);
  // Balai Agung sits at (0, -76) on north-isle in Konsep 2 canal layout
  const hallPxX = 500;
  const hallPxY = 350 + (-76) * api.pxPerMeter;
  const hit = api.hitTest(hallPxX, hallPxY);
  assert.equal(hit?.id, 'grand-hall');
});

test('M1: accessory anchors, glider transform, sitting surface and seat stand point are calibrated', async () => {
  const {
    SIT_BACK_OFFSET,
    SIT_HIP_LOCAL_Y,
    computeAccessoryAnchors,
    computeGliderTransform,
  } = await import('../minigames/mg-character-3d.mjs');

  const anchors = computeAccessoryAnchors({ minY: 0, maxY: 2, minZ: -0.4, maxZ: 0.4 });
  assert.ok(Math.abs(anchors.head.y - 1.92) < 1e-6);
  assert.ok(Math.abs(anchors.upperBack.y - 1.44) < 1e-6);
  assert.ok(Math.abs(anchors.hip.y - 0.92) < 1e-6);
  assert.equal(anchors.head.z, 0);
  assert.ok(Math.abs(anchors.hip.z - (-0.28)) < 1e-6);
  const fallback = computeAccessoryAnchors({});
  assert.ok(fallback.head.y > fallback.upperBack.y && fallback.upperBack.y > fallback.hip.y);

  assert.ok(SIT_HIP_LOCAL_Y > 0.3 && SIT_HIP_LOCAL_Y < 0.6);
  assert.ok(SIT_BACK_OFFSET > 0 && SIT_BACK_OFFSET < 0.3);
  const idle = computeGliderTransform({ gliding: false });
  const glide = computeGliderTransform({ gliding: true });
  assert.ok(glide.scaleX > idle.scaleX && glide.scaleY > idle.scaleY);
  assert.equal(idle.offsetY, 0);

  assert.equal(resolveSeatSurface({ y: 1, seatOffset: 0.48 }), 1.565);
  assert.equal(resolveSeatSurface(null), 0);
  const stand = computeSeatStandPoint({ x: 10, z: 20, ry: 0 });
  assert.ok(Math.abs(stand.x - 10) < 1e-6 && Math.abs(stand.z - 21.45) < 1e-6);
});

test('M2: music playlist ships 4 distinct calm fantasy audio files and engine keeps its public API', async () => {
  const { VILLAGE_MUSIC_TRACKS, createVillageMusicEngine, computePerceptualMusicGain } = await import('../minigames/mg-music.mjs');
  assert.equal(VILLAGE_MUSIC_TRACKS.length, 4);
  assert.ok(computePerceptualMusicGain(0.05) > 0 && computePerceptualMusicGain(0.05) < 0.005, '5% music slider must stay genuinely quiet');
  assert.ok(computePerceptualMusicGain(0.5) > 0.15 && computePerceptualMusicGain(0.5) < 0.26, '50% default music slider must be relaxed');
  assert.equal(computePerceptualMusicGain(1), 1);
  const sizes = new Set();
  for (const tr of VILLAGE_MUSIC_TRACKS) {
    assert.ok(tr.id && tr.title && tr.src.includes('/media/minigame/music/'));
    assert.ok(tr.gain > 0 && tr.gain <= 1);
    const s = await stat(new URL(`../media/minigame/music/${tr.id}.mp3`, import.meta.url));
    assert.ok(s.size > 100_000, `${tr.id}.mp3 missing`);
    sizes.add(s.size);
  }
  assert.equal(sizes.size, 4, 'Each music track must be a distinct audio file');

  const engine = createVillageMusicEngine();
  for (const fn of ['unlockAndPlay', 'setActive', 'setEnabled', 'setNightMode', 'setVolume', 'setTrack', 'nextTrack', 'prevTrack', 'setOrderMode', 'getState']) {
    assert.equal(typeof engine[fn], 'function', `music engine missing ${fn}`);
  }
  const state = engine.getState();
  assert.equal(state.trackIndex, 0);
  assert.equal(state.trackCount, 4);
  assert.equal(state.track.id, VILLAGE_MUSIC_TRACKS[0].id);
});

test('M3: weather/sky split migrates legacy modes, resolves presets, and gates ambient lanterns', () => {
  assert.deepEqual(Object.keys(WEATHER_THEMES), ['berawan', 'cerah']);
  assert.deepEqual(SKY_MOODS, ['pagi', 'senja', 'malam']);

  const lampion = normalizeMinigameState({ weatherMode: 'lampion', snowEnabled: true });
  assert.equal(lampion.weatherMode, 'cerah');
  assert.equal(lampion.skyMood, 'malam');
  assert.equal(lampion.snowEnabled, false);
  const saljuOff = normalizeMinigameState({ weatherMode: 'salju', snowEnabled: false });
  assert.equal(saljuOff.weatherMode, 'berawan');
  assert.equal(saljuOff.snowEnabled, false);
  const saljuOn = normalizeMinigameState({ weatherMode: 'salju' });
  assert.equal(saljuOn.weatherMode, 'berawan');
  assert.equal(saljuOn.snowEnabled, true);
  const cerahOn = normalizeMinigameState({ weatherMode: 'cerah', snowEnabled: true });
  assert.equal(cerahOn.weatherMode, 'cerah');
  assert.equal(cerahOn.snowEnabled, true);
  assert.equal(normalizeMinigameState({ weatherMode: 'badai' }).weatherMode, 'berawan');

  for (const mood of SKY_MOODS) {
    assert.deepEqual(resolveSkyTarget('berawan', mood), BERAWAN_SKY_PRESETS[mood]);
    assert.deepEqual(resolveSkyTarget('cerah', mood), CERAH_SKY_PRESETS[mood]);
  }
  assert.notDeepEqual(BERAWAN_SKY_PRESETS.pagi, CERAH_SKY_PRESETS.pagi);
  assert.deepEqual(resolveSkyTarget('unknown', 'unknown'), BERAWAN_SKY_PRESETS.senja);
  assert.equal(shouldSpawnAmbientLantern('malam', 0, 5), true);
  assert.equal(shouldSpawnAmbientLantern('malam', 18, 5), false);
  assert.equal(shouldSpawnAmbientLantern('malam', 0, 1), false);
  assert.equal(shouldSpawnAmbientLantern('pagi', 0, 5), false);
  assert.equal(shouldSpawnAmbientLantern('senja', 0, 5), false);
});

test('M4: minimap helpers distinguish player vs destination markers and toggle pin removal', async () => {
  const mm = await import('../minigames/mg-minimap.mjs');
  assert.equal(mm.MINIMAP_PLAYER_MARKER, 'chevron');
  assert.equal(mm.MINIMAP_PIN_MARKER, 'pin');
  assert.notEqual(mm.MINIMAP_PLAYER_MARKER, mm.MINIMAP_PIN_MARKER);
  assert.equal(mm.MINIMAP_PIN_REMOVE_RADIUS, 28);

  const clamped = mm.clampMapPoint(-99999, 99999, 168);
  assert.ok(clamped.x >= -364 && clamped.x <= 364);
  assert.ok(clamped.z >= -364 && clamped.z <= 364);
  assert.equal(mm.isPinRemoval({ x: 0, z: 0 }, { x: 10, z: 10 }), true);
  assert.equal(mm.isPinRemoval({ x: 0, z: 0 }, { x: 100, z: 100 }), false);
  assert.equal(mm.isPinRemoval(null, { x: 0, z: 0 }), false);

  const courierPin = mm.resolveMinimapPin({
    activeCourier: { targetX: 1, targetZ: 2, item: 'Teh' },
    customPin: { x: 9, z: 9 },
  });
  assert.equal(courierPin.kind, 'courier');
  const customPin = mm.resolveMinimapPin({ customPin: { x: 9, z: 9, label: 'Tujuan' } });
  assert.equal(customPin.kind, 'custom');
  const questPin = mm.resolveMinimapPin({ activeQuest: { targetX: 3, targetZ: 4, title: 'Bab 1' } });
  assert.equal(questPin.kind, 'quest');
  assert.equal(mm.resolveMinimapPin({}), null);

  const base = { litCount: 1, pin: customPin, playerPos: { x: 0, z: 0 }, facingYaw: 0, cssSize: 168, dpr: 2 };
  const h1 = mm.computeMinimapHash(base);
  const hNoPin = mm.computeMinimapHash({ ...base, pin: null });
  const hSmall = mm.computeMinimapHash({ ...base, cssSize: 132 });
  const hMoved = mm.computeMinimapHash({ ...base, playerPos: { x: 40, z: 0 } });
  assert.notEqual(h1, hNoPin);
  assert.notEqual(h1, hSmall);
  assert.notEqual(h1, hMoved);
});

test('M1: movement input helpers only accept fresh keys in play state and clear all state', async () => {
  const { shouldAcceptMovementKey, resetMovementState } = await import('../dashboard-minigame.mjs');
  assert.equal(shouldAcceptMovementKey('KeyW', { playState: true }), true);
  assert.equal(shouldAcceptMovementKey('ArrowUp', { playState: true }), true);
  assert.equal(shouldAcceptMovementKey('KeyW', { playState: false }), false);
  assert.equal(shouldAcceptMovementKey('KeyW', { playState: true, repeat: true }), false);
  assert.equal(shouldAcceptMovementKey('KeyE', { playState: true }), false);

  const keysDown = new Set(['KeyW', 'KeyA']);
  const joy = { pointerId: 7, dx: 3, dy: 4 };
  const drag = { pointerId: 9 };
  const moveInput = { x: 1, z: -1, sprint: true, jumpHeld: true };
  resetMovementState({ keysDown, joy, drag, moveInput });
  assert.equal(keysDown.size, 0);
  assert.equal(joy.pointerId, null);
  assert.equal(joy.dx, 0);
  assert.equal(joy.dy, 0);
  assert.equal(drag.pointerId, null);
  assert.deepEqual(moveInput, { x: 0, z: 0, sprint: false, jumpHeld: false });
  resetMovementState();
});

test('mg-voice checks /api/capabilities and skips /api/gemini-voice POST when geminiVoice is false', async () => {
  const { createNpcVoiceEngine } = await import('../minigames/mg-voice.mjs');
  const origFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async url => {
    calls.push(String(url));
    return {
      ok: true,
      async json() {
        return { naraStudyAi: false, geminiVoice: false };
      },
    };
  };
  try {
    const voice = createNpcVoiceEngine();
    await voice.speakCharacter('npc-nara', 'Selamat datang di Pulau Festival!', { force: true });
    await voice.speakCharacter('npc-tea-master', 'Mari seduh teh bersama!', { force: true });
    assert.deepEqual(calls, ['/api/capabilities'], 'Should check /api/capabilities once and never POST /api/gemini-voice offline');
    assert.equal(voice.getState().engine, 'browser');
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('jalankan.bat and stop.bat keep CRLF format and preview CLI creates sapa-asia-server.json', async () => {
  const rootDir = fileURLToPath(new URL('../..', import.meta.url)).replace(/[\\/]+$/, '');
  for (const name of ['jalankan.bat', 'stop.bat']) {
    const raw = await readFile(join(rootDir, name), 'utf8');
    assert.ok(raw.includes('\r\n'), `${name} must use CRLF line endings`);
    assert.ok(!/(?<!\r)\n/.test(raw), `${name} must not contain bare LF line endings`);
    assert.match(raw, /sapa-asia-server\.json/);
  }

  const isoTmp = await mkdtemp(join(tmpdir(), 'sapa-cli-test-'));
  const statePath = join(isoTmp, 'sapa-asia-server.json');
  const child = spawn(process.execPath, [join(rootDir, 'landing/preview.mjs')], {
    cwd: rootDir,
    env: { ...process.env, PORT: '0', TEMP: isoTmp, TMP: isoTmp },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    const urlLine = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error('Preview CLI timed out')), 8000);
      child.stdout.on('data', chunk => {
        buf += chunk.toString('utf8');
        const m = buf.match(/http:\/\/127\.0\.0\.1:\d+\S*/);
        if (m) {
          clearTimeout(timer);
          resolve(m[0]);
        }
      });
      child.once('error', err => {
        clearTimeout(timer);
        reject(err);
      });
    });
    assert.equal(existsSync(statePath), true, 'CLI preview must create sapa-asia-server.json');
    const rec = JSON.parse(await readFile(statePath, 'utf8'));
    assert.equal(rec.pid, child.pid);
    assert.equal(rec.url, urlLine);

    const capRes = await fetch(new URL('/api/capabilities', urlLine));
    assert.equal(capRes.status, 200);

    child.kill('SIGTERM');
    await new Promise(resolve => child.once('close', resolve));
    if (process.platform !== 'win32') {
      assert.equal(existsSync(statePath), false, 'SIGTERM must clean up sapa-asia-server.json on POSIX');
    }
  } finally {
    if (child.exitCode === null) child.kill('SIGKILL');
    await rm(isoTmp, { recursive: true, force: true });
  }
});

test('HUD A: computeCompassState headings, target clamping, and synced MAIN_QUESTS bounds', async () => {
  const { computeCompassState } = await import('../dashboard-minigame.mjs');
  const { MAIN_QUESTS } = await import('../minigames/mg-quests.mjs');
  const { OCEAN_BOUNDARY_RADIUS } = await import('../minigames/mg-world-3d.mjs');

  const north = computeCompassState({ camYaw: 0, playerPos: { x: 0, z: 0 }, target: { x: 0, z: -80 }, widthPx: 216 });
  assert.equal(Math.round(north.headingDeg), 0);
  assert.equal(north.dist, 80);
  assert.equal(north.dirShort, 'U');
  assert.equal(north.clamped, false);
  assert.equal(Math.round(north.pinX), 108);

  const eastLook = computeCompassState({ camYaw: -Math.PI / 2, playerPos: { x: 0, z: 0 }, target: { x: 50, z: 0 }, widthPx: 216 });
  assert.equal(Math.round(eastLook.headingDeg), 90);
  assert.equal(eastLook.dirShort, 'T');
  assert.equal(Math.round(eastLook.pinX), 108);

  const behind = computeCompassState({ camYaw: 0, playerPos: { x: 0, z: 0 }, target: { x: 1, z: 100 }, widthPx: 216 });
  assert.equal(behind.clamped, true);
  assert.equal(behind.dirShort, 'S');
  assert.ok(behind.pinX >= 10 && behind.pinX <= 206);

  const q1 = MAIN_QUESTS.find(q => q.id === 'quest-1');
  assert.equal(q1?.targetX, 0);
  assert.equal(q1?.targetZ, -76);
  for (const q of MAIN_QUESTS) {
    assert.ok(Math.hypot(q.targetX, q.targetZ) < OCEAN_BOUNDARY_RADIUS, `${q.id} must stay inside ocean boundary`);
  }
});

test('Loading & Graphics Cloud Opening: summary helper and WebP backdrop route', async () => {
  const { formatGraphicsSummary } = await import('../dashboard-minigame.mjs');
  const { startPreviewServer } = await import('../preview.mjs');
  assert.equal(formatGraphicsSummary({ preset: 'high', shadowQuality: 'high' }), 'Tinggi · Bayangan 2K');
  assert.equal(formatGraphicsSummary({ preset: 'low', shadowQuality: 'off' }), 'Rendah (Hemat) · Tanpa Bayangan');

  const srv = await startPreviewServer({ port: 0, host: '127.0.0.1' });
  try {
    const res = await fetch(new URL('/landing/media/minigame/world/festival-loading-bg.webp', srv.url));
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /image\/webp/);
  } finally {
    await srv.close();
  }
});

test('Story Cutscenes & VoiceStudio manifest: routes, scripts, and state normalization', async () => {
  const { CUTSCENE_SCRIPTS, FESTIVAL_SEAL_IDS, checkFestivalSealUnlocks, countLitSeals } = await import('../minigames/mg-cutscene.mjs');
  const { startPreviewServer } = await import('../preview.mjs');

  for (const id of ['prolog', 'seal-center', 'seal-east', 'seal-west', 'seal-north', 'seal-south', 'mid-twist', 'finale']) {
    assert.ok(CUTSCENE_SCRIPTS[id]?.shots?.length >= 1, `missing cutscene ${id}`);
  }
  const st = normalizeMinigameState({
    litLanterns: ['l1', 'l2', 'l3'],
    teaCeremonies: ['matcha'],
    festivalSeals: { center: { lit: true, stars: 1 }, east: { lit: true, stars: 0 }, bog: { lit: true, stars: 9 } },
    collectedLetters: ['center', 'east', 'invalid'],
    storyChoices: { prolog: 'curious' },
    festivalIntroSeen: true,
  });
  assert.deepEqual(st.collectedLetters, ['center', 'east']);
  assert.equal(st.storyChoices.prolog, 'curious');
  assert.equal(st.festivalIntroSeen, true);
  assert.equal(countLitSeals(st).litCount, 2);
  const unlocks = checkFestivalSealUnlocks(st);
  assert.equal(unlocks.center, true);
  assert.equal(unlocks.east, true);
  assert.equal(unlocks.west, false);
  assert.deepEqual(FESTIVAL_SEAL_IDS, ['center', 'east', 'west', 'north', 'south']);

  const srv = await startPreviewServer({ port: 0, host: '127.0.0.1' });
  try {
    const modRes = await fetch(new URL('/landing/minigames/mg-cutscene.mjs', srv.url));
    assert.equal(modRes.status, 200);
    const manRes = await fetch(new URL('/landing/media/minigame/voices/cutscene-manifest.json', srv.url));
    assert.equal(manRes.status, 200);
    const manJson = await manRes.json();
    assert.ok(Array.isArray(manJson.clips));
  } finally {
    await srv.close();
  }
});

test('Hardware graphics auto-tiering classifies software, iGPU, discrete GPU, and steps down safely', async () => {
  const { classifyHardwareGraphicsTier, stepDownGraphicsPreset } = await import('../minigames/mg-storage.mjs');
  assert.deepEqual(classifyHardwareGraphicsTier({ rendererName: 'Google SwiftShader' }).preset, 'low');
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'Google SwiftShader' }).fpsCap, 30);
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'ANGLE (Intel, Intel(R) UHD Graphics 620)' }).preset, 'medium');
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'ANGLE (Intel, Intel(R) UHD Graphics 620)' }).fpsCap, 60);
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)' }).preset, 'high');
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'Apple M2' }).preset, 'high');
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'Mali-G52', isMobile: true, memoryGb: 4 }).preset, 'low');
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'Mali-G52', isMobile: true, memoryGb: 4 }).fpsCap, 30);
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'Mali-G52', isMobile: true, memoryGb: 3 }).preset, 'super-low');
  assert.equal(classifyHardwareGraphicsTier({ rendererName: 'Mali-G52', isMobile: true, memoryGb: 3 }).fpsCap, 30);
  assert.equal(normalizeMinigameState({ graphics: { version: 2, preset: 'super-low', renderScale: 0.55, detailDensity: 0, viewDistance: 100, snowAmount: 0, fpsCap: 30 } }).graphics.preset, 'super-low');
  assert.equal(normalizeMinigameState({ graphics: { version: 2, detailDensity: 0, renderScale: 0.55, viewDistance: 100 } }).graphics.detailDensity, 0);
  assert.equal(normalizeMinigameState({ graphics: { version: 2, fpsCap: 30 } }).graphics.fpsCap, 30);
  assert.equal(normalizeMinigameState({ graphics: { version: 2, fpsCap: 999 } }).graphics.fpsCap, 60);

  const d1 = stepDownGraphicsPreset({ preset: 'high' });
  assert.equal(d1?.preset, 'medium');
  assert.equal(d1?.userCustomized, false);
  const d2 = stepDownGraphicsPreset({ preset: 'medium' });
  assert.equal(d2?.preset, 'low');
  const d3 = stepDownGraphicsPreset({ preset: 'low' });
  assert.equal(d3?.preset, 'super-low');
  assert.equal(d3?.renderScale, 0.55);
  assert.equal(d3?.detailDensity, 0);
  assert.equal(d3?.fpsCap, 30);
  assert.equal(stepDownGraphicsPreset({ preset: 'super-low' }), null);
});

test('Camera sensitivity clamps bounds, persists invertY, and computes spike-safe orbit deltas', async () => {
  const { clampCameraSensitivity, computeCameraOrbitDelta } = await import('../minigames/mg-storage.mjs');
  assert.equal(clampCameraSensitivity(0.05), 0.25);
  assert.equal(clampCameraSensitivity(9.9), 2.5);
  assert.equal(clampCameraSensitivity('bad'), 1.0);
  assert.equal(normalizeMinigameState({}).cameraSensitivity, 1.0);
  assert.equal(normalizeMinigameState({}).invertY, false);
  assert.equal(normalizeMinigameState({ cameraSensitivity: 1.6, invertY: true }).cameraSensitivity, 1.6);
  assert.equal(normalizeMinigameState({ cameraSensitivity: 1.6, invertY: true }).invertY, true);

  const normal = computeCameraOrbitDelta(100, 50, { sensitivity: 1.0, invertY: false });
  const fastInv = computeCameraOrbitDelta(100, 50, { sensitivity: 2.0, invertY: true });
  assert.ok(Math.abs(fastInv.dYaw - normal.dYaw * 2) < 1e-6);
  assert.ok(Math.abs(fastInv.dPitch + normal.dPitch * 2) < 1e-6);
  const spiked = computeCameraOrbitDelta(9000, -9000, { sensitivity: 1.0, invertY: false });
  assert.ok(Math.abs(spiked.dYaw) <= 220 * 0.0065 + 1e-6);
  assert.ok(Math.abs(spiked.dPitch) <= 220 * 0.004 + 1e-6);
});

test('4-Relic Hunt: storm prolog with Nara umbrella gift, airborne catapult relic, and challenge unlocks', async () => {
  const {
    CUTSCENE_SCRIPTS,
    checkRelicChallengeUnlocks,
    countCollectedRelics,
  } = await import('../minigames/mg-cutscene.mjs');
  const {
    FESTIVAL_RELIC_SPECS,
    buildStarRouteWaypoints,
    createFestivalSealPillars,
    createFestivalWorldRelics,
    createQuestWaypointBeacon,
    createStormEffects,
  } = await import('../minigames/mg-world-extras.mjs');

  const st = normalizeMinigameState({
    collectedRelics: ['north', 'east', 'bogus'],
    gliderGifted: true,
    teaCeremonies: ['matcha'],
    courierDeliveries: ['c1'],
  });
  assert.deepEqual(st.collectedRelics, ['north', 'east']);
  assert.equal(st.gliderGifted, true);
  assert.deepEqual(countCollectedRelics(st), { count: 2, total: 4, allCollected: false });

  const unlocks = checkRelicChallengeUnlocks(st);
  assert.equal(unlocks.north, true);
  assert.equal(unlocks.east, true);
  assert.equal(unlocks.west, false);
  assert.equal(unlocks.south, false, 'South relic seal requires all 4 courier routes before unlocking');
  assert.equal(checkRelicChallengeUnlocks({ courierDeliveries: ['c1', 'c2', 'c3', 'c4'] }).south, true, 'All 4 courier routes must unlock South relic seal');

  // Prolog must contain storm scatter, morning transition, Nara interactive choices, and umbrella gift
  const prologShots = CUTSCENE_SCRIPTS.prolog.shots;
  assert.ok(prologShots.some(s => s.storm && s.stormPhase === 'scatter'), 'prolog needs storm scatter shot');
  assert.ok(prologShots.some(s => s.sky === 'pagi' && s.speaker === 'Nara'), 'prolog needs morning Nara dialog');
  assert.ok(prologShots.filter(s => Array.isArray(s.choices) && s.choices.length >= 2).length >= 2, 'prolog needs interactive choices');
  const giftShot = prologShots.find(s => s.giftId === 'kite-glider' && s.rewardModal?.itemName);
  assert.ok(giftShot, 'prolog must show Payung Angin Bangasa congratulations modal');
  assert.equal(giftShot.rewardModal.steps?.length, 3, 'ID umbrella reward modal must list 3 clear how-to-use steps');
  assert.equal(giftShot.rewardModalEn?.steps?.length, 3, 'EN umbrella reward modal must list 3 clear how-to-use steps');
  assert.ok(giftShot.rewardModal.tipNote && giftShot.rewardModalEn?.tipNote, 'Umbrella reward modal must note Accessories -> Glider menu');
  const { getCachedBangasaPreviewUrl, renderBangasaPreviewDataUrl } = await import('../minigames/mg-character-3d.mjs');
  assert.equal(typeof getCachedBangasaPreviewUrl, 'function');
  assert.equal(await renderBangasaPreviewDataUrl(null), '', 'renderBangasaPreviewDataUrl must gracefully return empty string without WebGL renderer');

  // Island reset modes: missions-only preserves achievements/artifacts/XP; full reset preserves graphics/audio
  const { resetMinigameMissionsOnly, resetMinigameFull } = await import('../minigames/mg-storage.mjs');
  const seedResetState = {
    collectedRelics: ['north', 'east', 'west', 'south'],
    courierDeliveries: ['courier-archive', 'courier-silk', 'courier-spice', 'courier-chart'],
    festivalIntroSeen: true,
    festivalFinaleSeen: true,
    claimedQuests: ['quest-1', 'quest-6'],
    claimedAchievements: ['ach-catapult', 'ach-curator'],
    foundArtifacts: ['artifact-0', 'artifact-1'],
    totalXp: 420,
    sfxVolume: 0.75,
    cameraSensitivity: 1.4,
  };
  const afterMissionsReset = resetMinigameMissionsOnly('reset-test-user', seedResetState);
  assert.deepEqual(afterMissionsReset.collectedRelics, []);
  assert.deepEqual(afterMissionsReset.courierDeliveries, []);
  assert.equal(afterMissionsReset.festivalIntroSeen, false);
  assert.deepEqual(afterMissionsReset.claimedAchievements, ['ach-catapult', 'ach-curator']);
  assert.deepEqual(afterMissionsReset.foundArtifacts, ['artifact-0', 'artifact-1']);
  assert.equal(afterMissionsReset.totalXp, 420);
  assert.equal(afterMissionsReset.sfxVolume, 0.75);

  const afterFullReset = resetMinigameFull('reset-test-user', seedResetState);
  assert.deepEqual(afterFullReset.claimedAchievements, []);
  assert.deepEqual(afterFullReset.foundArtifacts, []);
  assert.equal(afterFullReset.totalXp, 0);
  assert.equal(afterFullReset.sfxVolume, 0.75);
  assert.equal(afterFullReset.cameraSensitivity, 1.4);

  // Paket B: Locked accessories + 4 NPC 3-question cultural quizzes + progressive costumes + Gamelan achievement
  const { getUnlockedCharacters, getUnlockedAccessories } = await import('../minigames/mg-storage.mjs');
  const { ACCESSORY_QUIZZES, GAMELAN_INSTRUMENT_IDS, computeAchievementStates, buildStructuredNpcDialog: buildNpcB } = await import('../minigames/mg-quests.mjs');
  const { renderTasksAchievementsModal, renderAccessoryQuizModal } = await import('../minigames/mg-modals-ext.mjs');

  const freshB = normalizeMinigameState({});
  assert.deepEqual(getUnlockedCharacters(freshB), ['explorer', 'nara'], 'Only explorer & nara start unlocked');
  assert.deepEqual(getUnlockedAccessories(freshB), ['none'], 'All 4 wearable accessories start locked');
  const withEastRelic = normalizeMinigameState({ collectedRelics: ['east'], accessoryQuizzes: ['sakura-hat'] });
  assert.ok(getUnlockedCharacters(withEastRelic).includes('guardian'), 'East relic unlocks Penjaga Gerbang costume');
  assert.ok(getUnlockedAccessories(withEastRelic).includes('sakura-hat'), 'Passing sakura-hat quiz unlocks Topi Kasa Sakura');
  const hanaDoneDlg = buildNpcB('npc-tea-master', withEastRelic);
  assert.match(hanaDoneDlg.greeting, /Terima kasih/i, 'Guardian dialog adapts after their island relic is restored');
  assert.equal(hanaDoneDlg.accessoryQuiz?.accessoryId, 'sakura-hat');

  for (const [accId, quiz] of Object.entries(ACCESSORY_QUIZZES)) {
    assert.equal(quiz.questions.length, 3, `Quiz ${accId} must have 3 questions`);
    for (const q of quiz.questions) {
      assert.ok(q.q && q.qEn && q.fact && q.factEn, `Quiz ${accId} question must be bilingual`);
      assert.ok(q.answer >= 0 && q.answer < q.options.length, `Quiz ${accId} answer index in bounds`);
    }
  }
  const accTabHtml = renderTasksAchievementsModal(freshB, 'accessories');
  assert.match(accTabHtml, /data-mg-track-accessory="caping"/, 'Tasks Accessories tab must offer route tracking for locked accessories');
  const quizHtml = renderAccessoryQuizModal({ accessoryId: 'caping', qIdx: 0, answered: false }, freshB);
  assert.match(quizHtml, /data-mg-acc-quiz-pick="0"/);
  const gamelanDone = computeAchievementStates(normalizeMinigameState({ toyboxTouched: GAMELAN_INSTRUMENT_IDS })).find(a => a.id === 'ach-gamelan');
  assert.equal(gamelanDone?.unlocked, true, 'Playing all 6 Gamelan instruments must unlock Penabuh Gamelan Nusantara achievement');

  // 4 Relics: 1 airborne catapult relic + 3 walkable ground relics
  assert.equal(FESTIVAL_RELIC_SPECS.length, 4);
  const airSpec = FESTIVAL_RELIC_SPECS.find(r => r.mode === 'airborne');
  assert.equal(airSpec?.id, 'north');
  assert.ok(airSpec.y > 25 && airSpec.guideRings.length === 3 && airSpec.catchRadius >= 6);
  for (const spec of FESTIVAL_RELIC_SPECS.filter(r => r.mode === 'ground')) {
    const g = sampleIslandGround(spec.x, spec.z);
    assert.equal(g.walkable, true, `Ground relic ${spec.id} at (${spec.x},${spec.z}) must be walkable`);
  }

  // 3D world relic airborne catch + altar storm scatter smoke test
  const fakeScene = new THREE.Scene();
  const pillars = createFestivalSealPillars(fakeScene, () => 2.0);
  pillars.setStormPhase('calm', 0);
  pillars.update(1.0);
  pillars.setStormPhase('scatter', 0.65);
  pillars.update(2.0);
  pillars.setStormPhase('normal', 0);
  pillars.sync({}, ['north']);

  const storm = createStormEffects(fakeScene);
  storm.setActive(true);
  storm.triggerFlash();
  storm.update(0.016, 1.0, { x: 0, y: 10, z: 12 });
  storm.setActive(false);

  const worldRelics = createFestivalWorldRelics(fakeScene, () => 2.0);
  worldRelics.sync([], { north: true, east: false, west: false, south: false });
  let caughtId = null;
  worldRelics.update(0.5, { x: airSpec.x, y: airSpec.y, z: airSpec.z }, spec => { caughtId = spec.id; });
  assert.equal(caughtId, 'north', 'Flying through airborne Dragon Lantern must trigger catch callback');

  // Bilingual ID/EN voice option & face-to-face Nara staging
  assert.equal(normalizeMinigameState({}).voiceLang, 'id');
  assert.equal(normalizeMinigameState({ voiceLang: 'en' }).voiceLang, 'en');
  assert.equal(normalizeMinigameState({ voiceLang: 'jp' }).voiceLang, 'id');
  for (const shot of prologShots) {
    assert.ok(shot.clipId?.endsWith('-id') && shot.clipIdEn?.endsWith('-en'), `Shot ${shot.clipId} must define ID & EN VoiceStudio clips`);
    assert.ok(shot.line && shot.lineEn, `Shot ${shot.clipId} must define ID & EN lines`);
    assert.ok(shot.sfx, `Shot ${shot.clipId} must trigger cutscene SFX`);
  }
  const naraShots = prologShots.filter(s => s.speaker === 'Nara');
  assert.ok(naraShots.length >= 6 && naraShots.every(s => s.stageActors === 'nara-chat'), 'Every Nara dialog shot must stage player face-to-face in front of Nara');

  // Unobstructed side two-shot camera check: camera never clips behind player's head
  const { NARA_CHAT_STAGE } = await import('../minigames/mg-cutscene.mjs');
  for (const shot of naraShots) {
    for (const pos of [shot.fromPos, shot.toPos]) {
      const distPlayer = Math.hypot(pos[0] - NARA_CHAT_STAGE.playerX, pos[2] - NARA_CHAT_STAGE.playerZ);
      const distNara = Math.hypot(pos[0] - NARA_CHAT_STAGE.naraX, pos[2] - NARA_CHAT_STAGE.naraZ);
      assert.ok(distPlayer >= 3.8 && distNara >= 3.8, `Cutscene shot ${shot.clipId} camera too close to actor (${distPlayer.toFixed(2)}m, ${distNara.toFixed(2)}m)`);
    }
  }

  // Solid walkable roofs for all 6 Grand Halls when landing from above
  const { isInsideGrandHall } = await import('../minigames/mg-world-3d.mjs');
  for (const hall of GRAND_HALLS) {
    const roofSample = sampleIslandGround(hall.x, hall.z, 14.0);
    assert.equal(roofSample.walkable, true, `Roof of ${hall.id} must be walkable`);
    assert.equal(roofSample.onRoof, true, `Landing on ${hall.id} from above must land onRoof`);
    assert.ok(roofSample.height > hall.floorH + 8.5, `Roof height of ${hall.id} must sit high above interior floor`);
    assert.equal(isInsideGrandHall(hall.x, hall.z, roofSample.height), null, `Standing on roof of ${hall.id} must not count as inside`);
    const floorSample = sampleIslandGround(hall.x, hall.z, hall.floorH + 0.2);
    assert.equal(floorSample.onRoof, undefined, `Walking inside ${hall.id} must stay on interior floor`);
    assert.ok(Math.abs(floorSample.height - (hall.floorH + 0.14)) < 1e-6);
  }

  // Bridge-routed 18-star guiding highway across islands (e.g. South Harbor Courier -> East Japan Tea House)
  const crossRoute = buildStarRouteWaypoints(22, 92, 88, 0);
  assert.ok(crossRoute.some(([x, z]) => x === 0 && z === 48), 'Cross-island route must enter South Bridge outer portal');
  assert.ok(crossRoute.some(([x, z]) => x === 0 && z === 17), 'Cross-island route must exit South Bridge inner portal');
  assert.ok(crossRoute.some(([x, z]) => x === 17 && z === 0), 'Cross-island route must enter East Bridge inner portal');
  assert.ok(crossRoute.some(([x, z]) => x === 48 && z === 0), 'Cross-island route must exit East Bridge outer portal');

  const onBridgeRoute = buildStarRouteWaypoints(0, 36, 88, 0);
  assert.equal(onBridgeRoute.some(([x, z]) => x === 0 && z === 48), false, 'Player already mid-bridge must not backtrack to outer portal');
  assert.ok(onBridgeRoute.some(([x, z]) => x === 0 && z === 17), 'Player mid-bridge must route forward to inner portal');

  const beacon = createQuestWaypointBeacon(fakeScene, sampleIslandGround);
  beacon.setTarget(88, 0, 0x6be8b8);
  beacon.update(1.25, { x: 22, y: 2.0, z: 92 });
  const trailObj = fakeScene.getObjectByName('QuestGuidingStarTrail');
  assert.ok(trailObj && trailObj.visible === true && trailObj.children.length === 18, 'Guiding road chevron trail must allocate 18 markers');
  const visibleMarkers = trailObj.children.filter(c => c.visible);
  assert.ok(visibleMarkers.length >= 12, 'Long cross-island route must show stationary directional markers along road');
  assert.ok(visibleMarkers.every(c => Number.isFinite(c.position.y) && c.position.y > 1.5), 'Markers must hug road & bridge surfaces cleanly');
  // Verify same-island Indonesia road routing stays on paved avenue (0, 62) -> (0, 92) -> (11, 92) instead of cutting through hall wall
  const southRoadRoute = buildStarRouteWaypoints(0, 62, 22, 92);
  assert.ok(southRoadRoute.some(([x, z]) => x === 0 && z === 92), 'South island route must follow paved main avenue to Captain Hall turnoff');
  assert.ok(southRoadRoute.some(([x, z]) => x === 11 && z === 92), 'South island route must end at Captain Hall front porch instead of wall');
  // Verify cutscene mode hides waypoint beam & road chevrons cleanly (no bright beams over Nara)
  beacon.setCutsceneHidden(true);
  beacon.update(1.5, { x: 22, y: 2.0, z: 92 });
  assert.equal(fakeScene.getObjectByName('QuestWaypointBeacon')?.visible, false);
  assert.equal(trailObj.visible, false);
  beacon.setCutsceneHidden(false);
  beacon.clear();
  assert.equal(trailObj.visible, false);

  // Linear 1-direction courier progression (auto-next 1 -> 2 -> 3 -> 4)
  const { getNextCourierMission, renderCourierModal } = await import('../minigames/mg-modals-ext.mjs');
  const firstStep = getNextCourierMission(normalizeMinigameState({}));
  assert.equal(firstStep.mission.id, COURIER_MISSIONS[0].id);
  assert.equal(firstStep.stageIndex, 0);
  const secondStep = getNextCourierMission(normalizeMinigameState({ courierDeliveries: [COURIER_MISSIONS[0].id] }));
  assert.equal(secondStep.mission.id, COURIER_MISSIONS[1].id);
  assert.equal(secondStep.stageIndex, 1);
  const courierHtml = renderCourierModal(normalizeMinigameState({}), null);
  assert.match(courierHtml, /Ambil Paket &amp; Mulai Antar/);
  assert.equal((courierHtml.match(/data-mg-start-courier=/g) || []).length, 1, 'Linear courier modal must expose a single direct CTA');
  const activeCourierHtml = renderCourierModal(normalizeMinigameState({}), COURIER_MISSIONS[0]);
  assert.match(activeCourierHtml, /data-mg-cancel-courier/, 'Active courier modal must allow canceling delivery');

  // QA Audit regressions: factual sakura spring fix, bilingual 4-question India quiz unlocks West relic, no raw coords in quests/NPCs
  const japanScope = TELESCOPE_TARGETS.find(t => t.id === 'scope-east');
  assert.match(japanScope?.fact || '', /musim semi/i, 'Sakura blossoms must accurately say musim semi (spring), not musim gugur');
  assert.equal(/musim gugur/i.test(japanScope?.fact || ''), false);
  assert.equal(checkRelicChallengeUnlocks({ indiaQuizPassed: false }).west, false, 'West India relic seal must stay locked before passing India quiz');
  assert.equal(checkRelicChallengeUnlocks({ indiaQuizPassed: true }).west, true, 'Passing the 4-question bilingual India quiz must unlock India relic seal');
  const { MAIN_QUESTS } = await import('../minigames/mg-quests.mjs');
  for (const q of MAIN_QUESTS) {
    assert.equal(/\(-?\d+,\s*-?\d+\)/.test(`${q.objective} ${q.where}`), false, `Quest ${q.id} must not expose raw coordinates to players`);
  }
  const { buildStructuredNpcDialog: buildNpcForAudit } = await import('../minigames/mg-quests.mjs');
  const tenzinDlg = buildNpcForAudit('npc-north-keeper', normalizeMinigameState({}));
  assert.equal(tenzinDlg.actionKey, 'track-north-catapult', 'Tenzin action must directly track North Catapult & Dragon Lantern');
  assert.equal(/\(-?\d+,\s*-?\d+\)/.test(tenzinDlg.greeting), false, 'Tenzin greeting must not expose raw coordinates');

  // 16 Iconic Landmark Heritage Plaques (4 per nation island, walkable, bilingual modal, historian achievement)
  const { LANDMARK_LORE } = await import('../minigames/mg-games-data.mjs');
  const { createLandmarkPlaques } = await import('../minigames/mg-world-extras.mjs');
  const { renderLandmarkLoreModal } = await import('../minigames/mg-modals-ext.mjs');
  const { computeAchievementStates: computeAchForLore } = await import('../minigames/mg-quests.mjs');
  assert.equal(LANDMARK_LORE.length, 16, 'Must define 16 landmark history plaques (4 per nation island)');
  const loreByCountry = new Map();
  for (const lore of LANDMARK_LORE) {
    loreByCountry.set(lore.country, (loreByCountry.get(lore.country) || 0) + 1);
    assert.ok(lore.name && lore.nameEn && lore.summary.length > 40 && lore.summaryEn.length > 40, `Incomplete bilingual summary for ${lore.id}`);
    assert.equal(lore.facts.length, 3, `Expected 3 ID facts for ${lore.id}`);
    assert.equal(lore.factsEn.length, 3, `Expected 3 EN facts for ${lore.id}`);
    const ground = sampleIslandGround(lore.x, lore.z);
    assert.equal(ground.walkable, true, `Heritage plaque ${lore.id} at (${lore.x}, ${lore.z}) must sit on walkable ground`);
  }
  for (const country of ['Indonesia', 'Jepang', 'Tiongkok', 'India']) {
    assert.equal(loreByCountry.get(country), 4, `${country} must have 4 iconic landmark plaques`);
  }
  const plaqueBundle = createLandmarkPlaques(fakeScene, (x, z) => sampleIslandGround(x, z).height, LANDMARK_LORE);
  assert.equal(plaqueBundle.items.length, 16);
  assert.ok(plaqueBundle.items.every(p => p.kind === 'landmark-lore' && typeof p.cameraPose === 'function'));
  plaqueBundle.syncRead([LANDMARK_LORE[0].id]);
  assert.equal(plaqueBundle.items[0].isRead(), true);
  assert.equal(plaqueBundle.items[1].isRead(), false);
  const sampleLoreHtml = renderLandmarkLoreModal({ loreId: 'lore-borobudur', firstTime: true }, normalizeMinigameState({ readLandmarks: ['lore-borobudur'] }));
  assert.match(sampleLoreHtml, /Stupa Candi Borobudur/);
  assert.match(sampleLoreHtml, /\+15 XP/);
  assert.match(sampleLoreHtml, /Total 1\/16/);
  const histLocked = computeAchForLore(normalizeMinigameState({ readLandmarks: LANDMARK_LORE.slice(0, 7).map(x => x.id) })).find(a => a.id === 'ach-historian');
  const histUnlocked = computeAchForLore(normalizeMinigameState({ readLandmarks: LANDMARK_LORE.slice(0, 8).map(x => x.id) })).find(a => a.id === 'ach-historian');
  assert.equal(histLocked?.unlocked, false);
  assert.equal(histUnlocked?.unlocked, true);

  // Reset confirmation dialog guard: must use getUserId() (never undefined getUser/onProgressChange) and open confirm-reset warning modal first
  const mgSrc = await readFile(new URL('../dashboard-minigame.mjs', import.meta.url), 'utf8');
  assert.equal(/\bgetUser\s*\(/.test(mgSrc), false, 'dashboard-minigame.mjs must not call undefined getUser()');
  assert.equal(/\bonProgressChange\b/.test(mgSrc), false, 'dashboard-minigame.mjs must not call undefined onProgressChange');
  assert.match(mgSrc, /data-mg-ask-reset="missions"/);
  assert.match(mgSrc, /data-mg-ask-reset="all"/);
  assert.match(mgSrc, /activeModal\.type === 'confirm-reset'/);
  assert.match(mgSrc, /data-mg-cancel-reset/);
  assert.match(mgSrc, /btn\.matches\('\[data-mg-do-reset\]'\)/);

  // Indoor furniture, museum exhibit pedestals/board, and heritage plaque solid colliders
  const { createMuseumExhibits } = await import('../minigames/mg-world-extras.mjs');
  let museumCircles = 0;
  let museumBoxes = 0;
  const mockCols = {
    addCircle: () => { museumCircles += 1; },
    addBox: () => { museumBoxes += 1; },
  };
  createMuseumExhibits(fakeScene, GRAND_HALLS[0], [], mockCols);
  assert.equal(museumCircles, 15, 'All 15 museum pedestals inside Balai Agung must have solid circle colliders');
  assert.equal(museumBoxes, 1, 'Daily Mission Notice Board inside Balai Agung must have a solid box collider');
  let plaqueCircles = 0;
  createLandmarkPlaques(fakeScene, (x, z) => sampleIslandGround(x, z).height, LANDMARK_LORE, { addCircle: () => { plaqueCircles += 1; } });
  assert.equal(plaqueCircles, 16, 'All 16 Heritage Plaques must register solid circle colliders');
  const worldSrc = await readFile(new URL('../minigames/mg-world-3d.mjs', import.meta.url), 'utf8');
  for (const hall of GRAND_HALLS) {
    assert.ok(worldSrc.includes(`hall.id === '${hall.id}'`), `Expected indoor furniture colliders branch for ${hall.id}`);
  }

  // No auto-tracking bonus lanterns after main story ends + no floating Spark Glide Run bridge stars
  const { getActiveQuest: getActiveQuestForPost } = await import('../minigames/mg-quests.mjs');
  const { createSparkGlideRun: createSparkCheck } = await import('../minigames/mg-world-extras.mjs');
  const finishedMainSt = normalizeMinigameState({
    collectedRelics: ['north', 'east', 'west', 'south'],
    festivalFinaleSeen: true,
    litLanterns: ['lantern-0'],
  });
  assert.equal(getActiveQuestForPost(finishedMainSt), null, 'After 4 Relics + Finale, optional bonus lantern quest must NOT auto-track');
  const explicitBonusSt = normalizeMinigameState({
    collectedRelics: ['north', 'east', 'west', 'south'],
    festivalFinaleSeen: true,
    trackedQuestId: 'quest-2',
  });
  assert.equal(getActiveQuestForPost(explicitBonusSt)?.id, 'quest-2', 'Explicitly tracking bonus lantern quest must still work');
  const sparkCheck = createSparkCheck(fakeScene, (x, z) => sampleIslandGround(x, z).height);
  sparkCheck.update(0.016, 1.0, { x: 0, y: 2, z: -24 }, null);
  assert.equal(sparkCheck.mesh.visible, false, 'Floating bridge Spark Glide Run stars must remain hidden');

  // Verify all 16 landmark photos exist, modal renders figure, zero plaques/cameras clip into any of the 6 Grand Halls, campfire seats & back-waist lantern
  const { toHallLocal } = await import('../minigames/mg-world-3d.mjs');
  for (const lore of LANDMARK_LORE) {
    assert.match(lore.image || '', /^\/landing\/media\/minigame\/lore\/lore-[a-z0-9-]+\.png$/);
    const imgName = lore.image.split('/').pop();
    const imgStat = await stat(new URL(`../media/minigame/lore/${imgName}`, import.meta.url));
    assert.ok(imgStat.size > 5000, `Landmark photo missing or too small: ${imgName}`);
    for (const h of GRAND_HALLS) {
      const hw = h.width * 0.5 + 1.8;
      const hd = h.depth * 0.5 + 1.8;
      const pLoc = toHallLocal(h, lore.x, lore.z);
      const cLoc = toHallLocal(h, lore.camPos[0], lore.camPos[2]);
      assert.equal(Math.abs(pLoc.lx) < hw && Math.abs(pLoc.lz) < hd, false, `Plaque ${lore.id} must not overlap hall ${h.id}`);
      assert.equal(Math.abs(cLoc.lx) < hw && Math.abs(cLoc.lz) < hd, false, `Camera for ${lore.id} must not sit inside hall ${h.id}`);
    }
  }
  assert.match(sampleLoreHtml, /<figure class="mg-lore-figure">/, 'Landmark modal must display real photo figure');
  assert.match(sampleLoreHtml, /\/landing\/media\/minigame\/lore\/lore-borobudur\.png/);
  assert.match(worldSrc, /id: `seat-campfire-\$\{idx \+ 1\}`/, 'Indonesia campfire log benches must be registered as sittable seats');
  const charSrc = await readFile(new URL('../minigames/mg-character-3d.mjs', import.meta.url), 'utf8');
  assert.match(charSrc, /goldLantern\.position\.set\(0,\s*0\.04,\s*0\.34\)/, 'Golden Belt Lantern must sit on the front waist to avoid arm clipping');
  const sitPoseBlock = charSrc.match(/function applySeatedChillPose[\s\S]*?\n  \}/)?.[0] || '';
  assert.ok(sitPoseBlock.length > 50, 'applySeatedChillPose must exist in mg-character-3d.mjs');
  assert.equal(/\.rotation\.[xyz]\s*\+=/.test(sitPoseBlock), false, 'applySeatedChillPose must use absolute .rotation.set() so seated avatar never spins');

  // China North Catapult route avoids Jing'an Temple (34, -84), relic showcase stays visible during cutscene, indoor kitchen camera stays indoors, bilingual India quiz
  const chinaCatRoute = buildStarRouteWaypoints(0, -58, 38, -110);
  for (let i = 0; i < chinaCatRoute.length - 1; i++) {
    const [x1, z1] = chinaCatRoute[i];
    const [x2, z2] = chinaCatRoute[i + 1];
    for (let s = 0; s <= 10; s++) {
      const t = s / 10;
      const sx = x1 + (x2 - x1) * t;
      const sz = z1 + (z2 - z1) * t;
      assert.equal(Math.abs(sx - 34) < 9.0 && Math.abs(sz - (-84)) < 9.0, false, `China catapult route point (${sx.toFixed(1)}, ${sz.toFixed(1)}) must not cut through Jing'an Temple`);
    }
  }
  const relicBundle = createFestivalWorldRelics(fakeScene, (x, z) => sampleIslandGround(x, z).height);
  const eastRelic = relicBundle.items.find(r => r.relicId === 'east');
  relicBundle.sync(['east'], { east: true });
  assert.equal(eastRelic.group.visible, false, 'Collected relic should hide after cutscene');
  relicBundle.setShowcaseRelic('east');
  assert.equal(eastRelic.group.visible, true, 'Collected relic must remain visible & shining while its discovery cutscene plays');
  relicBundle.setShowcaseRelic(null);
  assert.equal(eastRelic.group.visible, false, 'Collected relic must hide cleanly once discovery cutscene finishes');
  const { INDIA_RELIC_QUIZ } = await import('../minigames/mg-quests.mjs');
  const { renderIndiaRelicQuizModal } = await import('../minigames/mg-modals-ext.mjs');
  assert.equal(INDIA_RELIC_QUIZ.questions.length, 4, 'India Relic Quiz must define 4 bilingual questions');
  for (const iq of INDIA_RELIC_QUIZ.questions) {
    assert.ok(iq.q && iq.qEn && iq.options.length === 4 && iq.optionsEn.length === 4 && iq.fact && iq.factEn);
  }
  assert.match(renderIndiaRelicQuizModal({ qIdx: 0 }, normalizeMinigameState({})), /Kuis Budaya &amp; Sejarah India/);
  assert.match(mgSrc, /item\.id === 'interior-culinary-house' \? null : world\?\.kitchenStall\?\.cameraPose/);
  const { resolveHallIndoorGuide } = await import('../minigames/mg-world-extras.mjs');
  assert.equal(resolveHallIndoorGuide(-125.8, 0)?.id, 'observatory-house');
  assert.equal(resolveHallIndoorGuide(88, 0)?.id, 'sakura-house');
  assert.equal(resolveHallIndoorGuide(22, 92)?.id, 'harbor-house');
  assert.equal(resolveHallIndoorGuide(-94, 22), null, 'Outdoor relics must not trigger indoor hall guide');
  const indoorScene = new THREE.Scene();
  const indoorBeacon = createQuestWaypointBeacon(indoorScene, sampleIslandGround);
  indoorBeacon.setTarget(-125.8, 0, 0xf09a44);
  indoorBeacon.update(1.0, { x: -78, y: 2.4, z: 0 });
  assert.equal(indoorBeacon.isIndoorGuideActive(), false, 'Approaching from afar keeps glowing doorway circle outside');
  assert.equal(indoorScene.getObjectByName('QuestWaypointBeacon')?.position.x, -114);
  indoorBeacon.update(1.2, { x: -114, y: 2.5, z: 0 });
  assert.equal(indoorBeacon.isIndoorGuideActive(), true, 'Reaching glowing doorway circle must switch immediately to indoor floor arrows');
  assert.equal(indoorScene.getObjectByName('QuestWaypointBeacon')?.position.x, -123.5);
  const indoorArrows = indoorScene.getObjectByName('QuestGuidingStarTrail')?.children.filter(c => c.visible) || [];
  assert.ok(indoorArrows.length >= 3, `Expected >= 3 glowing indoor floor arrows guiding to book desk, got ${indoorArrows.length}`);
  assert.ok(indoorArrows.every(a => a.position.x < -114 && a.position.x > -124 && Math.abs(a.position.z) < 0.2), 'Indoor floor arrows must run straight through doorway onto carpet toward book desk');
  indoorBeacon.update(1.4, { x: -123.2, y: 2.64, z: 0 });
  assert.equal(indoorScene.getObjectByName('QuestGuidingStarTrail')?.visible, false, 'Indoor floor arrows hide once player reaches book desk');
  indoorBeacon.update(1.6, { x: -100, y: 2.4, z: 0 });
  assert.equal(indoorBeacon.isIndoorGuideActive(), false, 'Walking far back outside restores doorway beam');
  assert.match(worldSrc, /ObservatoryQuizBook/, 'Observatory central table must display 3D open quiz book prop');
  // Cutscene keeps player physics/gravity & animation alive (no mid-air freeze) while blocking WASD & leaving cutscene camera untouched
  assert.match(mgSrc, /controller\.step\(dt,\s*elapsed,\s*\{\s*skipCamera:\s*true\s*\}\)/, 'Cutscene tick must step controller physics/anim with skipCamera:true');
  assert.match(charSrc, /function step\(dt,\s*elapsed,\s*\{\s*skipCamera = false\s*\} = \{\}\)/);
  assert.match(charSrc, /if \(skipCamera\) return;/);
  const { createThirdPersonController } = await import('../minigames/mg-character-3d.mjs');
  const mockAvatar = {
    root: new THREE.Group(),
    parts: { shadowDisc: new THREE.Mesh() },
    updateAnim() {},
    setSeated() {},
    getGlider: () => 'kite-glider',
  };
  const mockCam = new THREE.PerspectiveCamera();
  mockCam.position.set(12, 9, 25);
  const cutCtrl = createThirdPersonController({
    avatar: mockAvatar,
    camera: mockCam,
    sampleGround: () => ({ walkable: true, height: 2.0 }),
    reducedMotion: false,
  });
  cutCtrl.teleport(-94, 22);
  cutCtrl.triggerJump();
  cutCtrl.step(0.05, 0.05, { skipCamera: true });
  assert.ok(cutCtrl.pos.y > 2.1, 'Jumping character rises into air');
  for (let s = 0; s < 35; s++) cutCtrl.step(0.04, 0.1 + s * 0.04, { skipCamera: true });
  assert.equal(cutCtrl.isGrounded(), true, 'Mid-air player must smoothly fall and land during cutscene instead of freezing in air');
  assert.ok(Math.abs(cutCtrl.pos.y - 2.0) < 0.05);
  assert.deepEqual([mockCam.position.x, mockCam.position.y, mockCam.position.z], [12, 9, 25], 'skipCamera:true must not overwrite cutscene camera');
  // Indonesia Courier dialogue-first flow: talk to Captain Bima outside -> indoor floor arrows lead to package table inside Captain Hall
  assert.equal(normalizeMinigameState({}).courierBriefed, false);
  assert.equal(normalizeMinigameState({ courierBriefed: true }).courierBriefed, true);
  assert.equal(resetMinigameMissionsOnly('reset-courier-user', { courierBriefed: true }).courierBriefed, false);
  const bimaStartDlg = buildNpcForAudit('npc-harbor-captain', normalizeMinigameState({}));
  assert.equal(bimaStartDlg.actionKey, 'start-courier-briefing', 'Captain Bima must brief player and direct them inside Captain Hall');
  assert.match(bimaStartDlg.greeting, /dalam Rumah Nakhoda/i);
  const bimaMidDlg = buildNpcForAudit('npc-harbor-captain', normalizeMinigameState({ courierBriefed: true, courierDeliveries: ['courier-archive'] }));
  assert.match(bimaMidDlg.greeting, /1\/4.*Rute 2/i);
  assert.match(mgSrc, /action === 'start-courier-briefing'/);
  assert.match(mgSrc, /st\.courierBriefed = true/);
  assert.match(worldSrc, /HarborCourierParcel/, 'Captain Hall table must display 3D wrapped courier parcel prop');
  // Swim-under-bridge clearance: bridge rails respect minY so swimmers pass freely under bridge arches while walking on top stays solid
  const bridgeTop = sampleIslandGround(0, 34, 3.2);
  assert.equal(bridgeTop.walkable, true, 'Walking on top of bridge deck must remain walkable');
  assert.ok(bridgeTop.height > 2.5, 'Bridge deck arch sits well above canal water');
  const underBridge = sampleIslandGround(0, 34, -0.24);
  assert.equal(underBridge.walkable, false, 'Swimming under bridge arch must stay in canal water instead of snapping onto deck');
  assert.ok(underBridge.ceilingY > 2.0, 'Under-bridge sample exposes underside ceilingY');
  assert.match(worldSrc, /pos\.y < c\.minY/, 'Collider world must respect minY so overhead bridge rails do not block swimmers');
  assert.match(worldSrc, /colliders\.addBox\([\s\S]*?railMinY\)/, 'Bridge side rail colliders must elevate above canal water with railMinY');
  // 3D minigame UI stays isolated from Dashboard Dark Mode
  const mgCssSrc = await readFile(new URL('../dashboard-minigame.css', import.meta.url), 'utf8');
  assert.equal(/html\[data-theme="dark"\]\s+\.mg-/.test(mgCssSrc), false, '3D minigame (.mg-*) must remain independent of Dashboard Dark Mode');
  assert.match(mgCssSrc, /\.mg-stage\s*\{[\s\S]*?color-scheme:\s*light;[\s\S]*?--surface:\s*#ffffff;/, '.mg-stage must pin its own isolated game theme tokens');
  const gwCenter = sampleIslandGround(-94, 34);
  assert.equal(gwCenter.walkable, true, 'Gateway of India central archway must be walkable');
  assert.match(worldSrc, /colliders\.addBox\(-97\.15,\s*34,/, 'Gateway of India must split into 4 pier colliders leaving all 3 archways open');
  assert.match(worldSrc, /Asia3D_JantarMantarMonument/, 'Pulau India must include the 3D Jantar Mantar sundial observatory monument');

  // Full English mode integration for 3D minigame UI, dialogues, HUD, compass, & 2D map
  const { applyLocale, registerTranslationLayer, translateString } = await import('../i18n.mjs');
  const { MG_REGEX_EN, MG_TEXT_EN } = await import('../minigames/mg-i18n-en.mjs');
  const { computeCompassState } = await import('../dashboard-minigame.mjs');
  const { buildStructuredNpcDialog } = await import('../minigames/mg-quests.mjs');
  registerTranslationLayer(MG_TEXT_EN, MG_REGEX_EN);
  try {
    applyLocale('en', { persist: false });
    assert.equal(translateString('Pulau Indonesia · Dermaga Nusantara', 'en'), 'Indonesia Island · Nusantara Harbor');
    assert.equal(translateString('Ambil Paket & Mulai Antar', 'en'), 'Take Package & Depart');
    assert.equal(translateString('2/4 Pusaka · Pilih Pulau', 'en'), '2/4 Relics · Pick an Island');
    assert.equal(translateString('Paket "Peti Rempah Maluku" diambil! Ikuti panah jalan bercahaya menuju Pulau India · Rumah Jamuan & Bazar!', 'en'), 'Package "Maluku Spice Crate" picked up! Follow the glowing road arrows to India Island · Banquet Hall & Bazaar!');
    const { createFestivalSfxEngine } = await import('../minigames/mg-sfx.mjs');
    const sfxTest = createFestivalSfxEngine();
    for (const fnName of [
      'unlock', 'playStep', 'playSprintStart', 'playJump', 'playLand', 'playGlideOpen', 'playGlideClose',
      'setGlidingWind', 'playSplash', 'playSwimStroke', 'playCatapult',
      'playGong', 'playBedug', 'playGambang', 'playSaron', 'playKendang', 'playBonang', 'playKenong',
      'playTempleBell', 'playWindChime', 'playCatChime',
      'playDoorEnter', 'playMapOpen', 'playCameraShutter', 'playWrong', 'playSeatSit', 'playArtifactPickup',
      'playClick', 'getPlayCount', 'getLastPlayAt',
    ]) {
      assert.equal(typeof sfxTest[fnName], 'function', `SFX engine must expose ${fnName}`);
      sfxTest[fnName]();
    }
    const beforeClk = sfxTest.getPlayCount();
    sfxTest.playClick('primary');
    assert.ok(sfxTest.getPlayCount() >= beforeClk, 'playClick variants must execute cleanly');
    assert.match(mgSrc, /function resolveButtonClickVariant\(btn\)/, '3D minigame must provide unified fallback click SFX for every button');
    assert.match(mgSrc, /sfx\.playClick\(resolveButtonClickVariant\(btn\)\)/, 'handleRootClick must auto-play click SFX for buttons without specialized SFX');
    const { TOYBOX_MESSAGES } = await import('../minigames/mg-games-data.mjs');
    for (const id of ['toy-gong', 'toy-gambang', 'toy-saron', 'toy-kendang', 'toy-bonang', 'toy-kenong', 'toy-bedug', 'toy-bell', 'toy-chime']) {
      assert.ok(TOYBOX_MESSAGES[id], `TOYBOX_MESSAGES must include ${id}`);
    }
    const naraDialog = buildStructuredNpcDialog('npc-nara', normalizeMinigameState({}));
    assert.match(translateString(naraDialog.greeting, 'en'), /4-Relic hunt/i);
    assert.match(translateString(naraDialog.role, 'en'), /Plaza/i);
    for (const [k, v] of Object.entries(MG_TEXT_EN)) {
      assert.ok(k.length > 0 && typeof v === 'string' && v.trim().length > 0, `Empty MG_TEXT_EN entry for ${k}`);
    }
    const enCompass = computeCompassState({ camYaw: 0, playerPos: { x: 0, z: 0 }, target: { x: 0, z: -50 } });
    assert.equal(enCompass.dirShort, 'N', 'Compass short direction must switch to N in English mode');

    // Audit regression: 100% English loading screen, GPU warmup, tips, roles & telescope highlights
    const { MINIGAME_PRELOAD_LIST } = await import('../minigames/mg-assets.mjs');
    const { TELESCOPE_TARGETS } = await import('../minigames/mg-games-data.mjs');
    for (const stage of new Set(MINIGAME_PRELOAD_LIST.map(p => p.stage))) {
      assert.notEqual(translateString(stage, 'en'), stage, `Preload stage must translate in EN: ${stage}`);
    }
    for (const dynStage of [
      'Menyiapkan pengunduhan aset 3D...',
      'Mendeteksi perangkat & menyiapkan dunia 3D...',
      'Menunggu seluruh prop, NPC, kursi & karakter 3D...',
      'Mengunggah tekstur & memanaskan shader GPU 360°...',
      'Mengunggah tekstur GPU (4/10)...',
      'Memanaskan kamera & bayangan (2/6)...',
      'Kepulauan Festival 3D siap!',
      'Grafis Siap',
      'Membelah awan kembali ke Pulau Festival...',
      'Pemandu Pulau Festival',
      'Penjaga Bazar Asia',
      'Kesatria Gerbang Timur',
      'Alun-Alun & Pulau Indonesia',
      'Pulau India · Jam Matahari Jaipur',
      'Barat · Kuis India, Jantar Mantar & Teleskop',
      'Tips: Nyalakan 10 lentera festival untuk melihat kembang api malam dan membuka lentera emas.',
      'Tips: Gunakan tombol Ganti Karakter di pojok kiri atas untuk mencoba 6 tokoh penjelajah.',
      'Tips: Naiki 5 katapel antar pulau, lalu tahan Spasi di udara untuk meluncur dengan Payung Bangasa.',
      'Tips: Kunjungi 6 rumah besar untuk membuka prestasi Tamu Kehormatan.',
    ]) {
      assert.notEqual(translateString(dynStage, 'en'), dynStage, `Loading/UI string must translate in EN: ${dynStage}`);
    }
    for (const sc of TELESCOPE_TARGETS) {
      assert.notEqual(translateString(sc.highlight, 'en'), sc.highlight, `Telescope highlight must translate in EN: ${sc.highlight}`);
    }
    assert.match(mgSrc, /Festival <em>Island<\/em>/, 'Loading screen title must render "Festival Island" in EN mode');
    assert.match(mgSrc, /stageEl\.textContent = trUi\(stage\)/, 'updateLoadingUi must translate loading stages synchronously');

    // Audit regression: 2D Map safe tpX/tpZ offsets, dynamic quest pin, Jantar Mantar POI, palm dry land, zero audio 404s, 3D curator-cape
    const map2dSrc = await readFile(new URL('../minigames/mg-map-2d.mjs', import.meta.url), 'utf8');
    assert.match(map2dSrc, /id:\s*'jantar-mantar'/, '2D map must include Jantar Mantar POI');
    assert.match(map2dSrc, /wx:\s*st\.tpX \?\? st\.x,\s*wz:\s*st\.tpZ \?\? st\.z/, '2D map fast-travel must use safe tpX/tpZ offsets');
    assert.match(mgSrc, /activeQuest:\s*mapActiveQuest/, '2D map must pass dynamically resolved quest target coords');
    assert.match(worldSrc, /\['asia-coconut-palm\.glb',\s*-17,\s*56,/, 'South-West coconut palm must sit on dry land (-17, 56)');
    assert.equal(sampleIslandGround(-17, 56).walkable, true, 'South-West coconut palm spot (-17, 56) must be dry walkable ground');
    assert.match(charSrc, /capeMantle[\s\S]*?capeHem/, '3D curator-cape accessory must render layered mantle & brass hem');
    const { hasBakedVoiceClip } = await import('../minigames/mg-voice.mjs');
    assert.equal(hasBakedVoiceClip('kitchen-IDN-req'), true, 'Existing baked voice clip must be allowed');
    assert.equal(hasBakedVoiceClip('shop-JPN'), true, 'Existing baked shop clip must be allowed');
    assert.equal(hasBakedVoiceClip('nara-intro'), false, 'Missing NPC intro clip must not trigger HTTP 404');
    assert.equal(hasBakedVoiceClip('kitchen-IND-req'), false, 'Missing kitchen clip must not trigger HTTP 404');
    assert.equal(hasBakedVoiceClip('shop-PHL'), false, 'Missing shop clip must not trigger HTTP 404');
  } finally {
    applyLocale('id', { persist: false });
  }

  const manifestRaw = await readFile(new URL('../media/minigame/voices/cutscene-manifest.json', import.meta.url), 'utf8');
  const manifestSet = new Set(JSON.parse(manifestRaw).clips || []);
  for (const script of Object.values(CUTSCENE_SCRIPTS)) {
    for (const shot of script.shots) {
      for (const cid of [shot.clipId, shot.clipIdEn]) {
        assert.ok(manifestSet.has(cid), `Manifest missing ${cid}`);
        const stFile = await stat(new URL(`../media/minigame/voices/${cid}.mp3`, import.meta.url));
        assert.ok(stFile.size > 4000, `VoiceStudio MP3 too small or missing: ${cid}.mp3`);
      }
      for (const ch of (shot.choices || [])) {
        for (const rcid of [ch.replyClip, ch.replyClipEn]) {
          assert.ok(manifestSet.has(rcid), `Manifest missing choice reply ${rcid}`);
          const stFile = await stat(new URL(`../media/minigame/voices/${rcid}.mp3`, import.meta.url));
          assert.ok(stFile.size > 4000, `VoiceStudio choice MP3 too small or missing: ${rcid}.mp3`);
        }
      }
    }
  }
});
