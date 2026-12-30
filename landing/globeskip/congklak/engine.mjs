import { INITIAL_SEEDS, PIT_COUNT, PITS_PER_SIDE, TOTAL_SEEDS } from './data.mjs';

const RING_SIZE = 16;
const STORE0_RING = 7;
const STORE1_RING = 15;
const MAX_DROPS_PER_MOVE = 4000;
const MAX_HISTORY = 400;

export function pitToRing(pit) {
  return pit <= 6 ? pit : pit + 1;
}

export function ringToPit(ring) {
  if (ring <= 6) return ring;
  if (ring >= 8 && ring <= 14) return ring - 1;
  return -1;
}

export function ownerOfPit(pit) {
  return pit < PITS_PER_SIDE ? 0 : 1;
}

export function oppositePit(pit) {
  return 13 - pit;
}

function storeRing(player) {
  return player === 0 ? STORE0_RING : STORE1_RING;
}

function opponentStoreRing(player) {
  return player === 0 ? STORE1_RING : STORE0_RING;
}

export function createInitialState() {
  return {
    pits: Array.from({ length: PIT_COUNT }, () => INITIAL_SEEDS),
    stores: [0, 0],
    turn: 0,
    finished: false,
    winner: null,
    moveCount: 0,
    captures: [0, 0],
    extraTurns: [0, 0],
    history: [],
    lastMove: null,
  };
}

export function createStateFromSetup(setup = {}) {
  const pits = Array.from({ length: PIT_COUNT }, (_, i) => {
    const value = Number(setup?.pits?.[i]);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  });
  const stores = [0, 1].map((i) => {
    const value = Number(setup?.stores?.[i]);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  });
  return {
    pits,
    stores,
    turn: setup?.turn === 1 ? 1 : 0,
    finished: false,
    winner: null,
    moveCount: 0,
    captures: [0, 0],
    extraTurns: [0, 0],
    history: [],
    lastMove: null,
  };
}

export function cloneState(state) {
  return {
    pits: state.pits.slice(),
    stores: state.stores.slice(),
    turn: state.turn === 1 ? 1 : 0,
    finished: Boolean(state.finished),
    winner: state.winner ?? null,
    moveCount: state.moveCount ?? 0,
    captures: Array.isArray(state.captures) ? state.captures.slice() : [0, 0],
    extraTurns: Array.isArray(state.extraTurns) ? state.extraTurns.slice() : [0, 0],
    history: Array.isArray(state.history) ? state.history.slice() : [],
    lastMove: state.lastMove ? { ...state.lastMove } : null,
  };
}

export function totalSeeds(state) {
  let sum = 0;
  for (const value of state.pits) sum += value;
  for (const value of state.stores) sum += value;
  return sum;
}

export function getLegalMoves(state) {
  if (!state || state.finished) return [];
  const start = state.turn === 0 ? 0 : PITS_PER_SIDE;
  const moves = [];
  for (let pit = start; pit < start + PITS_PER_SIDE; pit += 1) {
    if ((state.pits[pit] ?? 0) > 0) moves.push(pit);
  }
  return moves;
}

export function isLegalMove(state, pit) {
  if (!state || state.finished) return false;
  if (!Number.isInteger(pit) || pit < 0 || pit >= PIT_COUNT) return false;
  if (ownerOfPit(pit) !== state.turn) return false;
  return (state.pits[pit] ?? 0) > 0;
}

function sweepRemaining(next, events) {
  const amounts = [0, 0];
  for (let pit = 0; pit < PIT_COUNT; pit += 1) {
    if (next.pits[pit] > 0) {
      const owner = ownerOfPit(pit);
      amounts[owner] += next.pits[pit];
      next.pits[pit] = 0;
    }
  }
  next.stores[0] += amounts[0];
  next.stores[1] += amounts[1];
  next.finished = true;
  next.winner = next.stores[0] > next.stores[1] ? 0 : next.stores[1] > next.stores[0] ? 1 : 'draw';
  if (events) {
    events.push({ type: 'sweep', amounts, total: amounts[0] + amounts[1] });
    events.push({ type: 'finish', winner: next.winner });
  }
  return { amounts, total: amounts[0] + amounts[1] };
}

export function finalizeIfNeeded(state) {
  if (state.finished) return state;
  const p0Empty = state.pits.slice(0, PITS_PER_SIDE).every((v) => v === 0);
  const p1Empty = state.pits.slice(PITS_PER_SIDE).every((v) => v === 0);
  if (!p0Empty && !p1Empty) return state;
  const next = cloneState(state);
  sweepRemaining(next, null);
  return next;
}

function sowCore(state, pit, collectEvents) {
  const player = state.turn;
  const opponent = 1 - player;
  const next = {
    pits: state.pits.slice(),
    stores: state.stores.slice(),
    turn: player,
    finished: false,
    winner: null,
    moveCount: (state.moveCount ?? 0) + 1,
    captures: Array.isArray(state.captures) ? state.captures.slice() : [0, 0],
    extraTurns: Array.isArray(state.extraTurns) ? state.extraTurns.slice() : [0, 0],
    history: collectEvents && Array.isArray(state.history) ? state.history.slice() : [],
    lastMove: null,
  };
  const events = collectEvents ? [] : null;
  const path = collectEvents ? [] : null;
  const startSeeds = next.pits[pit];
  next.pits[pit] = 0;
  if (events) events.push({ type: 'pick', pit, ring: pitToRing(pit), player, count: startSeeds });

  let ring = pitToRing(pit);
  let seeds = startSeeds;
  let drops = 0;
  let guard = 0;
  let capturedSeeds = 0;
  let captureCount = 0;
  let extraTurn = false;
  let continued = 0;

  while (seeds > 0 && guard < MAX_DROPS_PER_MOVE) {
    guard += 1;
    ring = (ring + 1) % RING_SIZE;
    if (ring === opponentStoreRing(player)) ring = (ring + 1) % RING_SIZE;

    let kind = 'pit';
    let targetPit = -1;
    let before = 0;

    if (ring === STORE0_RING || ring === STORE1_RING) {
      const store = ring === STORE0_RING ? 0 : 1;
      kind = 'store';
      next.stores[store] += 1;
      if (events) events.push({ type: 'drop', ring, kind, store, player, index: drops });
      if (path) path.push({ kind, store });
    } else {
      targetPit = ringToPit(ring);
      before = next.pits[targetPit];
      next.pits[targetPit] += 1;
      if (events) events.push({ type: 'drop', ring, kind, pit: targetPit, player, index: drops, before });
      if (path) path.push({ kind, pit: targetPit });
    }
    drops += 1;
    seeds -= 1;
    if (seeds > 0) continue;

    if (ring === storeRing(player)) {
      extraTurn = true;
      if (events) events.push({ type: 'extraTurn', player });
      break;
    }

    if (before === 0 && ownerOfPit(targetPit) === player) {
      const oppPit = oppositePit(targetPit);
      const oppSeeds = next.pits[oppPit];
      if (oppSeeds > 0) {
        next.pits[targetPit] -= 1;
        next.pits[oppPit] = 0;
        next.stores[player] += 1 + oppSeeds;
        capturedSeeds += oppSeeds;
        captureCount += 1;
        next.captures[player] += 1;
        if (events) {
          events.push({
            type: 'capture',
            pit: targetPit,
            opposite: oppPit,
            seeds: oppSeeds,
            total: 1 + oppSeeds,
            player,
          });
        }
      }
      break;
    }

    if (next.pits[targetPit] > 1) {
      const picked = next.pits[targetPit];
      next.pits[targetPit] = 0;
      seeds = picked;
      continued += 1;
      if (events) events.push({ type: 'continue', pit: targetPit, ring, player, count: picked });
      continue;
    }
    break;
  }

  let sweep = null;
  const p0Empty = next.pits.slice(0, PITS_PER_SIDE).every((v) => v === 0);
  const p1Empty = next.pits.slice(PITS_PER_SIDE).every((v) => v === 0);
  if (p0Empty || p1Empty) {
    sweep = sweepRemaining(next, events);
  }

  if (!next.finished) {
    if (extraTurn) {
      next.extraTurns[player] += 1;
    } else {
      next.turn = opponent;
      if (events) events.push({ type: 'turn', from: player, to: opponent });
    }
  }

  return {
    state: next,
    events,
    path,
    meta: {
      player,
      pit,
      seeds: startSeeds,
      capturedSeeds,
      captureCount,
      extraTurn,
      continued,
      drops,
      sweep,
    },
  };
}

export function applyMove(state, pit) {
  if (!isLegalMove(state, pit)) return { ok: false, reason: 'illegal' };
  const result = sowCore(state, pit, true);
  const entry = {
    n: result.state.moveCount,
    player: result.meta.player,
    pit: result.meta.pit,
    seeds: result.meta.seeds,
    captured: result.meta.captureCount,
    capturedSeeds: result.meta.capturedSeeds,
    extraTurn: result.meta.extraTurn,
    continued: result.meta.continued,
    stores: result.state.stores.slice(),
  };
  result.state.history.push(entry);
  if (result.state.history.length > MAX_HISTORY) {
    result.state.history = result.state.history.slice(-MAX_HISTORY);
  }
  result.state.lastMove = entry;
  return {
    ok: true,
    state: result.state,
    events: result.events,
    path: result.path,
    move: entry,
    extraTurn: result.meta.extraTurn,
    captureCount: result.meta.captureCount,
    capturedSeeds: result.meta.capturedSeeds,
    sweep: result.meta.sweep,
  };
}

export function simulateMove(state, pit) {
  return sowCore(state, pit, false).state;
}

export function previewMove(state, pit) {
  if (!isLegalMove(state, pit)) return null;
  const player = state.turn;
  const result = sowCore(state, pit, true);
  const lastStep = result.path.at(-1) || null;
  let landingRing = -1;
  if (lastStep?.kind === 'store') {
    landingRing = lastStep.store === 0 ? STORE0_RING : STORE1_RING;
  } else if (lastStep?.kind === 'pit' && Number.isInteger(lastStep.pit)) {
    landingRing = pitToRing(lastStep.pit);
  }
  const lastCaptureEvent = [...(result.events || [])].reverse().find((ev) => ev.type === 'capture') || null;
  return {
    pit,
    player,
    extraTurn: result.meta.extraTurn,
    capturedSeeds: result.meta.capturedSeeds,
    captureCount: result.meta.captureCount,
    continued: result.meta.continued,
    storeGain: Math.max(0, result.state.stores[player] - state.stores[player]),
    landingKind: lastStep?.kind || 'pit',
    landingPit: lastStep?.kind === 'pit' ? lastStep.pit : -1,
    landingRing,
    capturePit: lastCaptureEvent?.pit ?? -1,
    captureOpposite: lastCaptureEvent?.opposite ?? -1,
  };
}

export function getHintData(state) {
  const moves = getLegalMoves(state);
  if (!moves.length) return null;
  const player = state.turn;
  let best = null;
  let bestScore = -Infinity;
  for (const pit of moves) {
    const after = simulateMove(state, pit);
    const storeGain = after.stores[player] - state.stores[player];
    const extra = after.turn === player && !after.finished;
    const win = after.finished && after.winner === player;
    const capture = after.captures[player] > (state.captures?.[player] ?? 0);
    const score = (win ? 10000 : 0) + storeGain * 10 + (extra ? 6 : 0) + (capture ? 2 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = { pit, after, storeGain, extra, capture, win };
    }
  }
  if (!best) return null;
  let reason = 'Sebar biji dengan aman.';
  if (best.win) reason = 'Langkah ini menutup permainan dengan kemenangan.';
  else if (best.capture && best.extra) reason = 'Tangkap biji sekaligus dapat giliran ekstra.';
  else if (best.capture) reason = 'Tangkap biji dari lubang seberang.';
  else if (best.extra) reason = 'Mendarat di lumbung untuk giliran ekstra.';
  else if (best.storeGain > 0) reason = 'Menambah biji ke lumbungmu.';
  return { pit: best.pit, reason, extraTurn: best.extra, capture: best.capture };
}

export function describeMove(entry, mode = 'ai') {
  if (!entry) return '';
  const playerName =
    mode === 'local'
      ? entry.player === 0
        ? 'Pemain 1'
        : 'Pemain 2'
      : entry.player === 0
        ? 'Kamu'
        : 'AI';
  const parts = [`${playerName} memilih lubang ${entry.pit + 1}`, `${entry.seeds} biji`];
  if (entry.captured > 0) parts.push(`tangkap ${entry.capturedSeeds} biji`);
  if (entry.extraTurn) parts.push('giliran ekstra');
  if (entry.continued > 0) parts.push(`lanjut ${entry.continued}x`);
  return parts.join(' · ');
}

export function serializeState(state) {
  const src = state || {};
  return {
    pits: Array.from({ length: PIT_COUNT }, (_, i) => Math.max(0, Math.floor(Number(src.pits?.[i]) || 0))),
    stores: [0, 1].map((i) => Math.max(0, Math.floor(Number(src.stores?.[i]) || 0))),
    turn: src.turn === 1 ? 1 : 0,
    finished: Boolean(src.finished),
    winner: src.winner === 0 || src.winner === 1 || src.winner === 'draw' ? src.winner : null,
    moveCount: Math.max(0, Math.floor(Number(src.moveCount) || 0)),
    captures: [0, 1].map((i) => Math.max(0, Math.floor(Number(src.captures?.[i]) || 0))),
    extraTurns: [0, 1].map((i) => Math.max(0, Math.floor(Number(src.extraTurns?.[i]) || 0))),
    history: Array.isArray(src.history) ? src.history.slice(-MAX_HISTORY).map(normalizeHistoryEntry) : [],
    lastMove: src.lastMove && typeof src.lastMove === 'object' ? normalizeHistoryEntry(src.lastMove) : null,
  };
}

function normalizeHistoryEntry(entry) {
  return {
    n: Math.max(0, Math.floor(Number(entry?.n) || 0)),
    player: entry?.player === 1 ? 1 : 0,
    pit: Math.max(0, Math.min(PIT_COUNT - 1, Math.floor(Number(entry?.pit) || 0))),
    seeds: Math.max(0, Math.floor(Number(entry?.seeds) || 0)),
    captured: Math.max(0, Math.floor(Number(entry?.captured) || 0)),
    capturedSeeds: Math.max(0, Math.floor(Number(entry?.capturedSeeds) || 0)),
    extraTurn: Boolean(entry?.extraTurn),
    continued: Math.max(0, Math.floor(Number(entry?.continued) || 0)),
    stores: [0, 1].map((i) => Math.max(0, Math.floor(Number(entry?.stores?.[i]) || 0))),
  };
}

export function deserializeState(raw, { requireFullBoard = false } = {}) {
  if (!raw || typeof raw !== 'object') return null;
  if (!Array.isArray(raw.pits) || raw.pits.length !== PIT_COUNT) return null;
  if (!Array.isArray(raw.stores) || raw.stores.length !== 2) return null;
  const state = serializeState(raw);
  if (state.pits.some((v) => !Number.isFinite(v) || v < 0)) return null;
  if (state.stores.some((v) => !Number.isFinite(v) || v < 0)) return null;
  if (state.finished) return null;
  if (requireFullBoard && totalSeeds(state) !== TOTAL_SEEDS) return null;
  if (state.pits.every((v) => v === 0)) return null;
  return state;
}
