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
  assert.equal(Object.keys(TOYBOX_MESSAGES).length, 10);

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
    assert.equal(AVATAR_ACCESSORIES.length, 6);

    const today = getTodayDateKey(new Date('2026-12-27T08:00:00Z'));
    assert.equal(today, '2026-12-27');
    const daily = buildDailyMissions(today);
    assert.equal(daily.length, 3);

    const initial = loadMinigameState('user-u5');
    assert.equal(initial.weatherMode, 'berawan');
    assert.equal(initial.snowEnabled, true);
    assert.equal(initial.skyMood, 'senja');
    assert.equal(initial.equippedAccessory, 'none');
    assert.equal(getUnlockedAccessories(initial).includes('none'), true);
    assert.equal(getUnlockedAccessories(initial).includes('caping'), false);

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
    assert.ok(unlocked.includes('kite-glider'));
    assert.ok(unlocked.includes('curator-cape'));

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

test('Round 3: 2x world, 3 walkable catapults, 12 seats, 6 quests, 12 achievements, structured NPCs, and GPU warm-up', async () => {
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
  assert.equal(CATAPULT_SPOTS.length, 3);
  for (const cat of CATAPULT_SPOTS) {
    const g = sampleIslandGround(cat.x, cat.z);
    assert.equal(g.walkable, true, `Catapult ${cat.id} at (${cat.x},${cat.z}) must be on walkable ground`);
  }

  assert.equal(MAIN_QUESTS.length, 6);
  assert.equal(ACHIEVEMENTS.length, 12);
  const blankState = normalizeMinigameState({});
  assert.equal(computeQuestStates(blankState).length, 6);
  assert.equal(computeAchievementStates(blankState).length, 12);
  const naraDialog = buildStructuredNpcDialog('npc-nara', blankState);
  assert.ok(naraDialog.greeting.length > 20 && naraDialog.lore.length > 20 && naraDialog.activeQuest);

  assert.equal(SEAT_SPOTS.length, 12);
  for (const sp of SEAT_SPOTS) {
    const g = sampleIslandGround(sp.x, sp.z);
    assert.equal(g.walkable, true, `Seat ${sp.id} at (${sp.x},${sp.z}) must be on walkable ground`);
  }
  const fakeScene = new THREE.Scene();
  const catRes = createCatapults(fakeScene, null, sampleIslandGround);
  assert.equal(catRes.items.length, 3);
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

test('M2: music playlist ships 3 distinct audio files and engine keeps its public API', async () => {
  const { VILLAGE_MUSIC_TRACKS, createVillageMusicEngine } = await import('../minigames/mg-music.mjs');
  assert.equal(VILLAGE_MUSIC_TRACKS.length, 3);
  const sizes = new Set();
  for (const tr of VILLAGE_MUSIC_TRACKS) {
    assert.ok(tr.id && tr.title && tr.src.includes('/media/minigame/music/'));
    assert.ok(tr.gain > 0 && tr.gain <= 1);
    const s = await stat(new URL(`../media/minigame/music/${tr.id}.mp3`, import.meta.url));
    assert.ok(s.size > 100_000, `${tr.id}.mp3 missing`);
    sizes.add(s.size);
  }
  assert.equal(sizes.size, 3, 'Each music track must be a distinct audio file');

  const engine = createVillageMusicEngine();
  for (const fn of ['unlockAndPlay', 'setActive', 'setEnabled', 'setNightMode', 'setVolume', 'setTrack', 'nextTrack', 'prevTrack', 'setOrderMode', 'getState']) {
    assert.equal(typeof engine[fn], 'function', `music engine missing ${fn}`);
  }
  const state = engine.getState();
  assert.equal(state.trackIndex, 0);
  assert.equal(state.trackCount, 3);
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
