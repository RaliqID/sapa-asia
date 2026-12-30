import { ACHIEVEMENTS, DIFFICULTY_BY_ID, MODE_BY_ID, SPEED_BY_ID, THEME_BY_ID } from './data.mjs';
import { deserializeState, serializeState } from './engine.mjs';

export const CONGKLAK_STORAGE_KEY = 'globeskip:congklak:v1';

export const DEFAULT_SETTINGS = {
  master: 0.8,
  music: 0.5,
  sfx: 0.8,
  muted: false,
  speed: 'normal',
  theme: 'classic-wood',
  showHints: true,
  handover: true,
};

function clamp01(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

function intOrZero(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

function createDefaultVsAi() {
  return {
    easy: { played: 0, wins: 0, losses: 0, draws: 0 },
    medium: { played: 0, wins: 0, losses: 0, draws: 0 },
    hard: { played: 0, wins: 0, losses: 0, draws: 0 },
  };
}

function createDefaultStats() {
  return {
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    localGames: 0,
    tutorialCompleted: false,
    totalCaptures: 0,
    totalExtraTurns: 0,
    bestStore: 0,
    bestWinMargin: 0,
    currentStreak: 0,
    bestStreak: 0,
    fastestWinMoves: null,
    vsAi: createDefaultVsAi(),
  };
}

export function createDefaultCongklakState() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    stats: createDefaultStats(),
    achievements: {},
    savedGame: null,
  };
}

export function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    master: clamp01(s.master, DEFAULT_SETTINGS.master),
    music: clamp01(s.music, DEFAULT_SETTINGS.music),
    sfx: clamp01(s.sfx, DEFAULT_SETTINGS.sfx),
    muted: Boolean(s.muted),
    speed: SPEED_BY_ID[s.speed] ? s.speed : DEFAULT_SETTINGS.speed,
    theme: THEME_BY_ID[s.theme] ? s.theme : DEFAULT_SETTINGS.theme,
    showHints: s.showHints === undefined ? DEFAULT_SETTINGS.showHints : Boolean(s.showHints),
    handover: s.handover === undefined ? DEFAULT_SETTINGS.handover : Boolean(s.handover),
  };
}

export function normalizeSavedGame(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!MODE_BY_ID[raw.mode] || raw.mode === 'tutorial') return null;
  const difficulty = DIFFICULTY_BY_ID[raw.difficulty] ? raw.difficulty : 'medium';
  const game = deserializeState(raw.game, { requireFullBoard: true });
  if (!game) return null;
  return {
    version: 1,
    savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : '',
    mode: raw.mode,
    difficulty,
    behind: Array.isArray(raw.behind) ? [Boolean(raw.behind[0]), Boolean(raw.behind[1])] : [false, false],
    game: serializeState(game),
  };
}

export function normalizeCongklakState(raw) {
  const base = createDefaultCongklakState();
  if (!raw || typeof raw !== 'object') return base;
  base.settings = normalizeSettings(raw.settings);
  const s = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const stats = base.stats;
  stats.gamesPlayed = intOrZero(s.gamesPlayed);
  stats.wins = intOrZero(s.wins);
  stats.losses = intOrZero(s.losses);
  stats.draws = intOrZero(s.draws);
  stats.localGames = intOrZero(s.localGames);
  stats.tutorialCompleted = Boolean(s.tutorialCompleted);
  stats.totalCaptures = intOrZero(s.totalCaptures);
  stats.totalExtraTurns = intOrZero(s.totalExtraTurns);
  stats.bestStore = intOrZero(s.bestStore);
  stats.bestWinMargin = intOrZero(s.bestWinMargin);
  stats.currentStreak = intOrZero(s.currentStreak);
  stats.bestStreak = Math.max(stats.currentStreak, intOrZero(s.bestStreak));
  const fastest = Number(s.fastestWinMoves);
  stats.fastestWinMoves = Number.isFinite(fastest) && fastest > 0 ? Math.floor(fastest) : null;
  for (const difficulty of Object.keys(stats.vsAi)) {
    const src = s.vsAi?.[difficulty];
    stats.vsAi[difficulty] = {
      played: intOrZero(src?.played),
      wins: intOrZero(src?.wins),
      losses: intOrZero(src?.losses),
      draws: intOrZero(src?.draws),
    };
  }
  const achievements = {};
  for (const ach of ACHIEVEMENTS) {
    const value = raw.achievements?.[ach.id];
    if (typeof value === 'string' && value.length > 0) achievements[ach.id] = value;
    else if (value === true) achievements[ach.id] = 'unlocked';
  }
  base.achievements = achievements;
  base.savedGame = normalizeSavedGame(raw.savedGame);
  return base;
}

function storageGet() {
  try {
    return globalThis.window?.localStorage?.getItem(CONGKLAK_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

function storageSet(value) {
  try {
    globalThis.window?.localStorage?.setItem(CONGKLAK_STORAGE_KEY, value);
    return true;
  } catch {
    return false;
  }
}

export function checkCongklakStorage() {
  let canRead = false;
  let canWrite = false;
  try {
    const ls = globalThis.window?.localStorage;
    if (ls) {
      ls.getItem(CONGKLAK_STORAGE_KEY);
      canRead = true;
      const probe = '__congklak_probe__';
      ls.setItem(probe, '1');
      canWrite = ls.getItem(probe) === '1';
      ls.removeItem(probe);
    }
  } catch {
    canWrite = false;
  }
  const status = canRead && canWrite ? 'ready' : canRead ? 'partial' : 'unavailable';
  return { status, canRead, canWrite };
}

export function readCongklakState() {
  const raw = storageGet();
  if (!raw) return createDefaultCongklakState();
  try {
    return normalizeCongklakState(JSON.parse(raw));
  } catch {
    return createDefaultCongklakState();
  }
}

export function writeCongklakState(state) {
  const normalized = normalizeCongklakState(state);
  storageSet(JSON.stringify(normalized));
  return normalized;
}

export function resetCongklakState() {
  const fresh = createDefaultCongklakState();
  storageSet(JSON.stringify(fresh));
  return fresh;
}

export function updateCongklakSettings(patch) {
  const state = readCongklakState();
  state.settings = normalizeSettings({ ...state.settings, ...patch });
  return writeCongklakState(state);
}

export function totalAiWins(stats) {
  const vs = stats?.vsAi ?? {};
  return ['easy', 'medium', 'hard'].reduce((sum, key) => sum + (vs[key]?.wins ?? 0), 0);
}

export function recordCongklakResult(state, summary) {
  const next = normalizeCongklakState(state);
  const src = summary && typeof summary === 'object' ? summary : {};
  const mode = MODE_BY_ID[src.mode] && src.mode !== 'tutorial' ? src.mode : 'ai';
  const difficulty = DIFFICULTY_BY_ID[src.difficulty] ? src.difficulty : 'medium';
  const winner = src.winner === 0 || src.winner === 1 || src.winner === 'draw' ? src.winner : 'draw';
  const stores = [0, 1].map((i) => intOrZero(src.stores?.[i]));
  const captures = [0, 1].map((i) => intOrZero(src.captures?.[i]));
  const extraTurns = [0, 1].map((i) => intOrZero(src.extraTurns?.[i]));
  const behind = [Boolean(src.behind?.[0]), Boolean(src.behind?.[1])];
  const moves = intOrZero(src.moves);
  const stats = next.stats;

  stats.gamesPlayed += 1;
  if (mode === 'local') {
    stats.localGames += 1;
    stats.totalCaptures += captures[0] + captures[1];
    stats.totalExtraTurns += extraTurns[0] + extraTurns[1];
    stats.bestStore = Math.max(stats.bestStore, stores[0], stores[1]);
  } else {
    const humanWin = winner === 0;
    const humanLoss = winner === 1;
    if (humanWin) stats.wins += 1;
    else if (humanLoss) stats.losses += 1;
    else stats.draws += 1;
    if (mode === 'ai') {
      const slot = stats.vsAi[difficulty];
      slot.played += 1;
      if (humanWin) slot.wins += 1;
      else if (humanLoss) slot.losses += 1;
      else slot.draws += 1;
    }
    stats.totalCaptures += captures[0];
    stats.totalExtraTurns += extraTurns[0];
    stats.bestStore = Math.max(stats.bestStore, stores[0]);
    if (humanWin) {
      stats.currentStreak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak);
      stats.bestWinMargin = Math.max(stats.bestWinMargin, stores[0] - stores[1]);
      if (moves > 0 && (stats.fastestWinMoves === null || moves < stats.fastestWinMoves)) {
        stats.fastestWinMoves = moves;
      }
    } else if (humanLoss || winner === 'draw') {
      stats.currentStreak = 0;
    }
  }

  const unlocked = [];
  const unlock = (id) => {
    if (next.achievements[id]) return;
    next.achievements[id] = new Date().toISOString();
    unlocked.push(id);
  };

  if ((mode === 'ai' || mode === 'practice') && winner === 0) unlock('first-victory');
  if (mode === 'ai' && difficulty === 'hard' && winner === 0) unlock('strategic-mind');
  if (mode === 'local' ? Math.max(captures[0], captures[1]) >= 5 : captures[0] >= 5) unlock('master-of-capture');
  const comeback =
    mode === 'local'
      ? (winner === 0 && behind[0]) || (winner === 1 && behind[1])
      : winner === 0 && behind[0];
  if (comeback) unlock('never-give-up');
  const vs = stats.vsAi;
  if (vs.easy.wins > 0 && vs.medium.wins > 0 && vs.hard.wins > 0 && totalAiWins(stats) >= 5) {
    unlock('congklak-master');
  }

  const normalized = normalizeCongklakState(next);
  return { state: normalized, unlocked };
}

export function markTutorialCompleted(state) {
  const next = normalizeCongklakState(state);
  next.stats.tutorialCompleted = true;
  return next;
}

export function saveCongklakSession(state, session) {
  const next = normalizeCongklakState(state);
  const saved = normalizeSavedGame({ ...session, savedAt: new Date().toISOString() });
  if (!saved) return next;
  next.savedGame = saved;
  return writeCongklakState(next);
}

export function clearCongklakSession(state) {
  const next = normalizeCongklakState(state);
  next.savedGame = null;
  return writeCongklakState(next);
}

export function getAchievementCount(state) {
  return ACHIEVEMENTS.filter((ach) => Boolean(state?.achievements?.[ach.id])).length;
}

export function getWinRate(stats) {
  const total = stats.wins + stats.losses + stats.draws;
  if (total <= 0) return 0;
  return Math.round((stats.wins / total) * 100);
}
