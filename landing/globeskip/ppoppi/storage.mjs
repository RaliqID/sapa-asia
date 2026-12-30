import {
  ACHIEVEMENTS,
  CLASSIC_LEVELS,
  DIFFICULTY_BY_ID,
  NEEDLE_SKIN_BY_ID,
  SHAPES,
  SHAPE_BY_ID,
  TABLE_THEME_BY_ID,
} from './data.mjs';

export const PPOPPI_STORAGE_KEY = 'globeskip:ppoppi:v1';

export const DEFAULT_SETTINGS = {
  master: 0.8,
  music: 0.5,
  sfx: 0.8,
  muted: false,
  needleSkin: 'bamboo-pin',
  tableTheme: 'warm-stall',
  showGuide: true,
  practiceNoCrack: false,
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

export function getXpForNextLevel(level) {
  return 100 + Math.max(0, level - 1) * 55;
}

export function computePlayerLevel(totalXp) {
  let xp = intOrZero(totalXp);
  let level = 1;
  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
  }
  return {
    level,
    currentXp: xp,
    nextLevelXp: getXpForNextLevel(level),
  };
}

function createDefaultLevelRecords() {
  const out = {};
  for (const lvl of CLASSIC_LEVELS) {
    out[lvl.level] = {
      unlocked: lvl.level === 1,
      completed: false,
      stars: 0,
      bestScore: 0,
      bestIntegrity: 0,
      bestTimeSec: null,
    };
  }
  return out;
}

export function createDefaultPpoppiState() {
  const unlockedShapes = {};
  for (const shape of SHAPES) {
    if (shape.unlockedByDefault) unlockedShapes[shape.id] = true;
  }
  return {
    version: 1,
    coins: 80,
    xp: 0,
    unlockedShapes,
    unlockedSkins: { 'bamboo-pin': true },
    unlockedThemes: { 'warm-stall': true },
    settings: { ...DEFAULT_SETTINGS },
    classicLevels: createDefaultLevelRecords(),
    stats: {
      gamesPlayed: 0,
      wins: 0,
      shatters: 0,
      perfectRuns: 0,
      bestScore: 0,
      bestTimeAttackCount: 0,
      bestTimeAttackScore: 0,
    },
    achievements: {},
  };
}

export function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  return {
    master: clamp01(s.master, DEFAULT_SETTINGS.master),
    music: clamp01(s.music, DEFAULT_SETTINGS.music),
    sfx: clamp01(s.sfx, DEFAULT_SETTINGS.sfx),
    muted: Boolean(s.muted),
    needleSkin: NEEDLE_SKIN_BY_ID[s.needleSkin] ? s.needleSkin : DEFAULT_SETTINGS.needleSkin,
    tableTheme: TABLE_THEME_BY_ID[s.tableTheme] ? s.tableTheme : DEFAULT_SETTINGS.tableTheme,
    showGuide: s.showGuide === undefined ? DEFAULT_SETTINGS.showGuide : Boolean(s.showGuide),
    practiceNoCrack: Boolean(s.practiceNoCrack),
  };
}

export function normalizePpoppiState(raw) {
  const base = createDefaultPpoppiState();
  if (!raw || typeof raw !== 'object') return base;

  base.coins = intOrZero(raw.coins);
  if (raw.coins === undefined) base.coins = 80;
  base.xp = intOrZero(raw.xp);
  base.settings = normalizeSettings(raw.settings);

  if (raw.unlockedShapes && typeof raw.unlockedShapes === 'object') {
    for (const shape of SHAPES) {
      if (shape.unlockedByDefault || raw.unlockedShapes[shape.id]) {
        base.unlockedShapes[shape.id] = true;
      }
    }
  }

  if (raw.unlockedSkins && typeof raw.unlockedSkins === 'object') {
    for (const id of Object.keys(NEEDLE_SKIN_BY_ID)) {
      if (id === 'bamboo-pin' || raw.unlockedSkins[id]) base.unlockedSkins[id] = true;
    }
  }
  if (!base.unlockedSkins[base.settings.needleSkin]) {
    base.settings.needleSkin = 'bamboo-pin';
  }

  if (raw.unlockedThemes && typeof raw.unlockedThemes === 'object') {
    for (const id of Object.keys(TABLE_THEME_BY_ID)) {
      if (id === 'warm-stall' || raw.unlockedThemes[id]) base.unlockedThemes[id] = true;
    }
  }
  if (!base.unlockedThemes[base.settings.tableTheme]) {
    base.settings.tableTheme = 'warm-stall';
  }

  if (raw.classicLevels && typeof raw.classicLevels === 'object') {
    for (const lvl of CLASSIC_LEVELS) {
      const src = raw.classicLevels[lvl.level];
      if (!src || typeof src !== 'object') continue;
      base.classicLevels[lvl.level] = {
        unlocked: lvl.level === 1 || Boolean(src.unlocked),
        completed: Boolean(src.completed),
        stars: Math.min(3, intOrZero(src.stars)),
        bestScore: intOrZero(src.bestScore),
        bestIntegrity: Math.min(100, intOrZero(src.bestIntegrity)),
        bestTimeSec: Number.isFinite(Number(src.bestTimeSec)) && Number(src.bestTimeSec) > 0
          ? Math.round(Number(src.bestTimeSec) * 10) / 10
          : null,
      };
    }
  }

  const st = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  base.stats.gamesPlayed = intOrZero(st.gamesPlayed);
  base.stats.wins = intOrZero(st.wins);
  base.stats.shatters = intOrZero(st.shatters);
  base.stats.perfectRuns = intOrZero(st.perfectRuns);
  base.stats.bestScore = intOrZero(st.bestScore);
  base.stats.bestTimeAttackCount = intOrZero(st.bestTimeAttackCount);
  base.stats.bestTimeAttackScore = intOrZero(st.bestTimeAttackScore);

  if (raw.achievements && typeof raw.achievements === 'object') {
    for (const ach of ACHIEVEMENTS) {
      if (raw.achievements[ach.id]) {
        base.achievements[ach.id] =
          typeof raw.achievements[ach.id] === 'string' ? raw.achievements[ach.id] : true;
      }
    }
  }

  return base;
}

export function loadPpoppiState(storage = globalThis.localStorage) {
  if (!storage) return createDefaultPpoppiState();
  try {
    const raw = storage.getItem(PPOPPI_STORAGE_KEY);
    if (!raw) return createDefaultPpoppiState();
    return normalizePpoppiState(JSON.parse(raw));
  } catch {
    return createDefaultPpoppiState();
  }
}

export function savePpoppiState(state, storage = globalThis.localStorage) {
  const normalized = normalizePpoppiState(state);
  if (!storage) return normalized;
  try {
    storage.setItem(PPOPPI_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota issues safely
  }
  return normalized;
}

export function resetPpoppiState(storage = globalThis.localStorage) {
  const fresh = createDefaultPpoppiState();
  return savePpoppiState(fresh, storage);
}

export function unlockItemWithCoins(state, kind, id, cost) {
  const next = normalizePpoppiState(state);
  const price = intOrZero(cost);
  if (next.coins < price) return { ok: false, reason: 'Koin belum cukup.', state: next };
  if (kind === 'shape') {
    if (!SHAPE_BY_ID[id] || next.unlockedShapes[id]) return { ok: false, reason: 'Sudah terbuka.', state: next };
    next.coins -= price;
    next.unlockedShapes[id] = true;
  } else if (kind === 'skin') {
    if (!NEEDLE_SKIN_BY_ID[id] || next.unlockedSkins[id]) return { ok: false, reason: 'Sudah terbuka.', state: next };
    next.coins -= price;
    next.unlockedSkins[id] = true;
    next.settings.needleSkin = id;
  } else if (kind === 'theme') {
    if (!TABLE_THEME_BY_ID[id] || next.unlockedThemes[id]) return { ok: false, reason: 'Sudah terbuka.', state: next };
    next.coins -= price;
    next.unlockedThemes[id] = true;
    next.settings.tableTheme = id;
  } else {
    return { ok: false, reason: 'Item tidak dikenal.', state: next };
  }

  // Check collector achievement
  if (Object.keys(next.unlockedShapes).length >= SHAPES.length && !next.achievements['shape-collector']) {
    next.achievements['shape-collector'] = new Date().toISOString();
  }
  return { ok: true, state: next };
}

export function recordPpoppiOutcome(state, outcome) {
  const next = normalizePpoppiState(state);
  const nowIso = new Date().toISOString();
  const unlockedNow = [];
  const grantAchievement = (id) => {
    if (!next.achievements[id]) {
      next.achievements[id] = nowIso;
      unlockedNow.push(id);
    }
  };

  next.stats.gamesPlayed += 1;
  if (outcome.completed) {
    next.stats.wins += 1;
    next.coins += intOrZero(outcome.coins);
    next.xp += intOrZero(outcome.xp);
    if (outcome.integrityPct >= 100) {
      next.stats.perfectRuns += 1;
      grantAchievement('flawless-100');
    }
    if (outcome.total > next.stats.bestScore) {
      next.stats.bestScore = outcome.total;
    }
    grantAchievement('first-carve');
    if (outcome.stars >= 3 && outcome.mode === 'classic') {
      grantAchievement('three-stars');
    }
  } else {
    if (outcome.failReason === 'shattered') next.stats.shatters += 1;
    next.coins += 10;
    next.xp += 15;
  }

  if (outcome.mode === 'classic' && outcome.completed && outcome.level) {
    const rec = next.classicLevels[outcome.level];
    const lvlDef = CLASSIC_LEVELS.find((l) => l.level === outcome.level);
    if (rec) {
      rec.unlocked = true;
      rec.completed = true;
      rec.stars = Math.max(rec.stars, outcome.stars);
      rec.bestScore = Math.max(rec.bestScore, outcome.total);
      rec.bestIntegrity = Math.max(rec.bestIntegrity, outcome.integrityPct);
      if (rec.bestTimeSec === null || outcome.elapsedSec < rec.bestTimeSec) {
        rec.bestTimeSec = Math.round(outcome.elapsedSec * 10) / 10;
      }
    }
    const nextLvl = next.classicLevels[outcome.level + 1];
    if (nextLvl) nextLvl.unlocked = true;
    if (lvlDef?.unlocksShape) next.unlockedShapes[lvlDef.unlocksShape] = true;
    if (CLASSIC_LEVELS.every((l) => next.classicLevels[l.level]?.completed)) {
      grantAchievement('classic-master');
    }
  }

  if (outcome.mode === 'time-attack') {
    const solvedCount = intOrZero(outcome.timeAttackCount);
    const taScore = intOrZero(outcome.total);
    next.stats.bestTimeAttackCount = Math.max(next.stats.bestTimeAttackCount, solvedCount);
    next.stats.bestTimeAttackScore = Math.max(next.stats.bestTimeAttackScore, taScore);
    if (solvedCount >= 3) grantAchievement('speed-carver');
  }

  if (Object.keys(next.unlockedShapes).length >= SHAPES.length) {
    grantAchievement('shape-collector');
  }

  return { state: next, unlockedAchievements: unlockedNow };
}
