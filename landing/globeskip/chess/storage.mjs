import { ASIAN_PUZZLES } from './data.mjs';

const STORAGE_KEY = 'sapa-asia:grandmate-chess:v1';

export const DEFAULT_SETTINGS = Object.freeze({
  botId: 'bot-19',
  playerColor: 'w',
  timeControl: 'none',
  boardTheme: 'classic-walnut',
  showCoords: true,
  showLegalHints: true,
});

export function defaultStore() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    stats: {
      played: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      checkmates: 0,
      promotions: 0,
      bestBotBeaten: null,
    },
    solvedPuzzles: [],
    achievements: [],
  };
}

function getStorage() {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function sanitize(raw) {
  const base = defaultStore();
  if (!raw || typeof raw !== 'object') return base;
  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  base.settings = {
    botId: typeof s.botId === 'string' ? s.botId : DEFAULT_SETTINGS.botId,
    playerColor: s.playerColor === 'b' || s.playerColor === 'random' ? s.playerColor : 'w',
    timeControl: ['none', '3+2', '5+0', '10+0'].includes(s.timeControl) ? s.timeControl : 'none',
    boardTheme: ['classic-walnut', 'emerald-atlas', 'slate-ivory'].includes(s.boardTheme) ? s.boardTheme : 'classic-walnut',
    showCoords: s.showCoords !== false,
    showLegalHints: s.showLegalHints !== false,
  };
  const st = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  base.stats = {
    played: Math.max(0, Number(st.played) || 0),
    wins: Math.max(0, Number(st.wins) || 0),
    losses: Math.max(0, Number(st.losses) || 0),
    draws: Math.max(0, Number(st.draws) || 0),
    checkmates: Math.max(0, Number(st.checkmates) || 0),
    promotions: Math.max(0, Number(st.promotions) || 0),
    bestBotBeaten: typeof st.bestBotBeaten === 'string' ? st.bestBotBeaten : null,
  };
  if (Array.isArray(raw.solvedPuzzles)) {
    base.solvedPuzzles = [...new Set(raw.solvedPuzzles.filter((id) => typeof id === 'string'))];
  }
  if (Array.isArray(raw.achievements)) {
    base.achievements = [...new Set(raw.achievements.filter((id) => typeof id === 'string'))];
  }
  return base;
}

export function loadChessStore() {
  const ls = getStorage();
  if (!ls) return defaultStore();
  try {
    const raw = ls.getItem(STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultStore();
  } catch {
    return defaultStore();
  }
}

export function saveChessStore(store) {
  const ls = getStorage();
  if (!ls) return false;
  try {
    ls.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function updateChessSettings(patch) {
  const store = loadChessStore();
  store.settings = sanitize({ ...store, settings: { ...store.settings, ...patch } }).settings;
  saveChessStore(store);
  return store;
}

export function recordChessResult({ outcome, kind, botProfile, vsBot, promotions = 0 }) {
  const store = loadChessStore();
  const newlyUnlocked = [];
  const unlock = (id) => {
    if (!store.achievements.includes(id)) {
      store.achievements.push(id);
      newlyUnlocked.push(id);
    }
  };
  store.stats.played += 1;
  store.stats.promotions += Math.max(0, promotions);
  if (promotions > 0) unlock('promotion-master');

  if (outcome === 'win') {
    store.stats.wins += 1;
    if (kind === 'checkmate') store.stats.checkmates += 1;
    if (vsBot) {
      unlock('first-win');
      if (botProfile && botProfile.strengthBand === 'elite-target') {
        unlock('beat-elite');
        store.stats.bestBotBeaten = botProfile.displayName;
      }
    }
    if (store.stats.checkmates >= 3) unlock('checkmate-3');
  } else if (outcome === 'loss') {
    store.stats.losses += 1;
  } else {
    store.stats.draws += 1;
  }

  saveChessStore(store);
  return { store, newlyUnlocked };
}

export function markPuzzleSolved(puzzleId) {
  const store = loadChessStore();
  const newlyUnlocked = [];
  if (!store.solvedPuzzles.includes(puzzleId)) {
    store.solvedPuzzles.push(puzzleId);
  }
  if (store.solvedPuzzles.length >= ASIAN_PUZZLES.length && !store.achievements.includes('puzzle-ace')) {
    store.achievements.push('puzzle-ace');
    newlyUnlocked.push('puzzle-ace');
  }
  saveChessStore(store);
  return { store, newlyUnlocked };
}
