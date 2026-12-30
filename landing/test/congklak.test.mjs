import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACHIEVEMENTS,
  CONGKLAK_META,
  CREDIT_LINES,
  DIFFICULTIES,
  INITIAL_SEEDS,
  MODES,
  PIT_COUNT,
  PITS_PER_SIDE,
  SPEEDS,
  THEMES,
  TOTAL_SEEDS,
  TUTORIAL_STEPS,
} from '../globeskip/congklak/data.mjs';
import {
  applyMove,
  createInitialState,
  createStateFromSetup,
  deserializeState,
  finalizeIfNeeded,
  getHintData,
  getLegalMoves,
  isLegalMove,
  oppositePit,
  pitToRing,
  previewMove,
  ringToPit,
  serializeState,
  simulateMove,
  totalSeeds,
} from '../globeskip/congklak/engine.mjs';
import { HARD_SEARCH_DEPTH, chooseAiMove, evaluateState, validateAiMove } from '../globeskip/congklak/ai.mjs';
import {
  CONGKLAK_STORAGE_KEY,
  clearCongklakSession,
  createDefaultCongklakState,
  markTutorialCompleted,
  normalizeCongklakState,
  readCongklakState,
  recordCongklakResult,
  resetCongklakState,
  saveCongklakSession,
  writeCongklakState,
} from '../globeskip/congklak/storage.mjs';
import { BASE_HEIGHT, BASE_WIDTH, getPitAtPoint, getPitCenter } from '../globeskip/congklak/render.mjs';
import { GAMES_CATALOG, sourceLabel } from '../globeskip/shell.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, val) => map.set(key, String(val)),
    removeItem: (key) => map.delete(key),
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

test('Katalog dan data Congklak menggantikan Pilihan Langka dengan benar', () => {
  assert.equal(CONGKLAK_META.id, 'congklak-challenge');
  assert.equal(PITS_PER_SIDE, 7);
  assert.equal(PIT_COUNT, 14);
  assert.equal(INITIAL_SEEDS, 7);
  assert.equal(TOTAL_SEEDS, 98);
  assert.deepEqual(MODES.map((m) => m.id), ['ai', 'local', 'practice', 'tutorial']);
  assert.deepEqual(DIFFICULTIES.map((d) => d.id), ['easy', 'medium', 'hard']);
  assert.deepEqual(SPEEDS.map((s) => s.id), ['normal', 'fast', 'instant']);
  assert.deepEqual(THEMES.map((t) => t.id), ['classic-wood', 'dark-mahogany', 'natural-bamboo']);
  assert.equal(ACHIEVEMENTS.length, 5);
  assert.ok(TUTORIAL_STEPS.length >= 4);
  assert.ok(CREDIT_LINES.length >= 2);

  const ids = GAMES_CATALOG.map((g) => g.id);
  assert.equal(ids.length, 8);
  assert.ok(ids.includes('congklak-challenge'));
  assert.ok(!ids.includes('rare-picks'));
  const entry = GAMES_CATALOG.find((g) => g.id === 'congklak-challenge');
  assert.equal(entry.dailyKey, null);
  assert.equal(entry.icon, 'congklak');
  assert.equal(sourceLabel('congklak-challenge'), 'Congklak Challenge');

  assert.ok(existsSync(join(ROOT, 'landing/globeskip/congklak/congklak.css')));
  const dashboardHtml = readFileSync(join(ROOT, 'landing/dashboard.html'), 'utf8');
  assert.ok(dashboardHtml.includes('/landing/globeskip/congklak/congklak.css'));
  const credits = readFileSync(join(ROOT, 'ASSET_CREDITS.md'), 'utf8');
  assert.ok(credits.includes('Congklak Challenge'));
});

test('Engine: inisialisasi 7x7, pemetaan ring, dan validasi langkah ilegal', () => {
  const s = createInitialState();
  assert.equal(s.pits.length, 14);
  assert.deepEqual(s.stores, [0, 0]);
  assert.equal(totalSeeds(s), 98);
  assert.deepEqual(getLegalMoves(s), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(isLegalMove(s, 7), false);
  assert.equal(isLegalMove(s, -1), false);
  assert.equal(isLegalMove(s, 14), false);

  for (let p = 0; p < 14; p += 1) {
    assert.equal(ringToPit(pitToRing(p)), p);
    assert.equal(oppositePit(oppositePit(p)), p);
  }
  assert.equal(ringToPit(7), -1);
  assert.equal(ringToPit(15), -1);

  const illegal = applyMove(s, 8);
  assert.equal(illegal.ok, false);
  assert.equal(illegal.reason, 'illegal');
});

test('Engine: sebar berantai (continue sowing), giliran ekstra, dan tangkap lawan', () => {
  // Extra turn: pit 6 has 1 seed -> lands in store 0 (ring 7)
  const extraState = createStateFromSetup({
    pits: [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0],
    stores: [40, 55],
    turn: 0,
  });
  const extraRes = applyMove(extraState, 6);
  assert.equal(extraRes.ok, true);
  assert.equal(extraRes.extraTurn, true);
  assert.equal(extraRes.state.turn, 0);
  assert.equal(extraRes.state.stores[0], 41);

  // Capture: pit 1 has 2 seeds -> lands in empty pit 3 (own empty), opposite pit 10 has 6 seeds
  const capState = createStateFromSetup({
    pits: [1, 2, 0, 0, 0, 0, 0, 1, 0, 0, 6, 0, 0, 0],
    stores: [40, 48],
    turn: 0,
  });
  const capRes = applyMove(capState, 1);
  assert.equal(capRes.ok, true);
  assert.equal(capRes.captureCount, 1);
  assert.equal(capRes.capturedSeeds, 6);
  assert.equal(capRes.state.pits[3], 0);
  assert.equal(capRes.state.pits[10], 0);
  assert.equal(capRes.state.stores[0], 47);
  assert.equal(capRes.state.turn, 1);
  assert.equal(totalSeeds(capRes.state), 98);

  // Continue sowing: pit 0 has 1 seed, pit 1 has 1 seed -> pit 0 lands in pit 1 (non-empty, now 2) and continues to pit 2 & 3
  const chainState = createStateFromSetup({
    pits: [1, 1, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0],
    stores: [45, 49],
    turn: 0,
  });
  const chainRes = applyMove(chainState, 0);
  assert.equal(chainRes.ok, true);
  assert.equal(chainRes.move.continued, 1);
  assert.equal(chainRes.state.pits[0], 0);
  assert.equal(chainRes.state.pits[1], 0);
  assert.equal(chainRes.state.pits[2], 1);
  assert.equal(chainRes.state.pits[3], 1);
  assert.equal(totalSeeds(chainRes.state), 98);
});

test('Engine: lewati lumbung lawan dan akhiri permainan dengan sapu sisa biji', () => {
  // Player 0 pit 6 has 9 seeds: ring 7 (own store), 8..14 (p1 pits), 15 (skip p1 store!), 0 (pit 0 had 1 -> continues to pit 1 & 2 -> captures pit 11)
  const skipState = createStateFromSetup({
    pits: [1, 0, 0, 0, 0, 0, 9, 0, 0, 0, 0, 0, 0, 0],
    stores: [44, 44],
    turn: 0,
  });
  const res = applyMove(skipState, 6);
  assert.equal(res.ok, true);
  assert.equal(res.events.some((e) => e.kind === 'store' && e.store === 1), false);
  assert.equal(res.state.stores[0], 47);
  assert.equal(res.state.stores[1], 44);
  assert.equal(res.state.pits[1], 1);
  assert.equal(totalSeeds(res.state), 98);

  // End game sweep when player 0 clears final pit
  const endState = createStateFromSetup({
    pits: [0, 0, 0, 0, 0, 0, 1, 3, 2, 1, 0, 0, 0, 0],
    stores: [46, 45],
    turn: 0,
  });
  const endRes = applyMove(endState, 6);
  assert.equal(endRes.ok, true);
  assert.equal(endRes.state.finished, true);
  assert.equal(endRes.state.stores[0], 47);
  assert.equal(endRes.state.stores[1], 51);
  assert.equal(endRes.state.winner, 1);
  assert.equal(totalSeeds(endRes.state), 98);

  // Draw detection
  const drawState = createStateFromSetup({
    pits: [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0],
    stores: [49, 47],
    turn: 0,
  });
  const finalized = finalizeIfNeeded(drawState);
  assert.equal(finalized.finished, true);
  assert.equal(finalized.stores[0], 49);
  assert.equal(finalized.stores[1], 49);
  assert.equal(finalized.winner, 'draw');
});

test('Engine: konservasi 98 biji di simulasi acak penuh & serialisasi state', () => {
  const initial = createInitialState();
  const mid = applyMove(initial, 0).state;
  const restored = deserializeState(serializeState(mid), { requireFullBoard: true });
  assert.deepEqual(restored.stores, mid.stores);
  assert.equal(restored.moveCount, mid.moveCount);

  let state = initial;
  let guard = 0;
  while (!state.finished && guard < 250) {
    const legal = getLegalMoves(state);
    assert.ok(legal.length > 0);
    const pit = legal[(guard * 3 + state.moveCount) % legal.length];
    const res = applyMove(state, pit);
    assert.equal(res.ok, true);
    state = res.state;
    assert.equal(totalSeeds(state), 98);
    guard += 1;
  }
  assert.equal(state.finished, true);
  assert.equal(state.stores[0] + state.stores[1], 98);
  assert.equal(deserializeState(serializeState(state)), null);

  const hint = getHintData(createInitialState());
  assert.ok(hint && isLegalMove(createInitialState(), hint.pit));
});

test('AI: Easy, Medium, Hard Minimax alpha-beta selalu memilih langkah legal tanpa mutasi', () => {
  assert.equal(HARD_SEARCH_DEPTH, 5);
  const initial = createInitialState();
  const snap = JSON.stringify(initial);
  for (const diff of ['easy', 'medium', 'hard']) {
    const pit = chooseAiMove(initial, diff);
    assert.equal(validateAiMove(initial, pit), true);
  }
  assert.equal(JSON.stringify(initial), snap);

  // Hard AI picks winning capture over neutral move on turn 1
  const tactic = createStateFromSetup({
    pits: [0, 0, 0, 8, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0],
    stores: [40, 48],
    turn: 1,
  });
  const best = chooseAiMove(tactic, 'hard');
  const after = simulateMove(tactic, best);
  assert.equal(validateAiMove(tactic, best), true);
  assert.ok(evaluateState(after, 1) > 0);
});

test('Storage: pengaturan, simpan/muat, statistik, 5 pencapaian, dan reset', () => {
  withBrowserStorage(() => {
    const def = createDefaultCongklakState();
    assert.equal(def.settings.theme, 'classic-wood');
    assert.equal(readCongklakState().version, 1);

    // Corrupt localStorage fallback
    globalThis.window.localStorage.setItem(CONGKLAK_STORAGE_KEY, '{broken');
    assert.equal(readCongklakState().settings.speed, 'normal');

    const initial = createInitialState();
    let st = saveCongklakSession(readCongklakState(), { mode: 'ai', difficulty: 'hard', game: initial });
    assert.ok(readCongklakState().savedGame);
    st = clearCongklakSession(st);
    assert.equal(readCongklakState().savedGame, null);

    st = markTutorialCompleted(st);
    assert.equal(st.stats.tutorialCompleted, true);

    // Comeback >=10, capture >=5, win all difficulties, >=5 AI wins
    for (const difficulty of ['easy', 'medium', 'hard']) {
      st = recordCongklakResult(st, {
        mode: 'ai',
        difficulty,
        winner: 0,
        stores: [60, 38],
        captures: [6, 0],
        extraTurns: [4, 0],
        moves: 18,
        behind: [true, false],
      }).state;
    }
    st = recordCongklakResult(st, { mode: 'ai', difficulty: 'hard', winner: 0, stores: [55, 43], captures: [2, 0], extraTurns: [1, 0], moves: 20, behind: [false, false] }).state;
    st = recordCongklakResult(st, { mode: 'ai', difficulty: 'hard', winner: 0, stores: [54, 44], captures: [1, 0], extraTurns: [1, 0], moves: 21, behind: [false, false] }).state;

    assert.ok(st.achievements['first-victory']);
    assert.ok(st.achievements['strategic-mind']);
    assert.ok(st.achievements['master-of-capture']);
    assert.ok(st.achievements['never-give-up']);
    assert.ok(st.achievements['congklak-master']);
    assert.equal(normalizeCongklakState(st).stats.wins, 5);

    const reset = resetCongklakState();
    assert.equal(reset.stats.gamesPlayed, 0);
    writeCongklakState(reset);
    assert.equal(readCongklakState().stats.gamesPlayed, 0);
  });
});

test('Render: koordinat hit-test 14 lubang presisi dalam kanvas 1280x720', () => {
  assert.equal(BASE_WIDTH, 1280);
  assert.equal(BASE_HEIGHT, 720);
  for (let pit = 0; pit < PIT_COUNT; pit += 1) {
    const c = getPitCenter(pit);
    assert.equal(getPitAtPoint(c.x, c.y), pit);
  }
  assert.equal(getPitAtPoint(20, 20), -1);
});

test('Engine: previewMove mendeteksi giliran ekstra, tangkapan, dan titik pendaratan tanpa mutasi', () => {
  const extraState = createStateFromSetup({
    pits: [0, 0, 0, 0, 0, 0, 1, 2, 2, 2, 2, 2, 2, 2],
    stores: [10, 10],
    turn: 0,
  });
  const snapExtra = JSON.stringify(extraState);
  const pExtra = previewMove(extraState, 6);
  assert.equal(pExtra.extraTurn, true);
  assert.equal(pExtra.landingKind, 'store');
  assert.equal(pExtra.landingRing, 7);
  assert.equal(pExtra.storeGain, 1);
  assert.equal(JSON.stringify(extraState), snapExtra, 'previewMove must never mutate state');

  const capState = createStateFromSetup({
    pits: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 1],
    stores: [4, 4],
    turn: 0,
  });
  const pCap = previewMove(capState, 0);
  assert.equal(pCap.capturedSeeds, 5);
  assert.equal(pCap.captureOpposite, 12);
  assert.equal(pCap.storeGain, 6);
  assert.equal(pCap.landingPit, 1);
  assert.equal(previewMove(capState, 1), null);
});
