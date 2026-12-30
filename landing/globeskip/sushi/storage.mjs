import {
  ACHIEVEMENTS,
  CAREER_LEVELS,
  DEFAULT_UNLOCKED_RECIPES,
  RECIPE_BY_ID,
  SHOP_ITEMS,
  SHOP_ITEM_BY_ID,
} from './data.mjs';

export const SUSHI_STORAGE_KEY = 'globeskip:sushi:v1';

export const DEFAULT_SETTINGS = {
  master: 0.8,
  music: 0.55,
  sfx: 0.8,
  muted: false,
  fullscreen: false,
  controls: 'mouse-touch',
};

function clamp01(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

function todayLocalIso(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultLevels() {
  return Object.fromEntries(
    CAREER_LEVELS.map((level) => [
      level.id,
      { stars: 0, bestIncome: 0, bestScore: 0, completed: false },
    ]),
  );
}

export function createDefaultSushiState() {
  return {
    version: 1,
    coins: 60,
    highScore: 0,
    totalServed: 0,
    bestCombo: 0,
    levels: defaultLevels(),
    unlockedRecipes: [...DEFAULT_UNLOCKED_RECIPES],
    purchases: ['decor-classic', 'variant-classic', 'plate-wood'],
    selected: { decor: 'classic', variant: 'classic', plate: 'wood' },
    achievements: {},
    dailyCareerIso: null,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const controls = s.controls === 'keyboard-mouse' ? 'keyboard-mouse' : 'mouse-touch';
  return {
    master: clamp01(s.master, DEFAULT_SETTINGS.master),
    music: clamp01(s.music, DEFAULT_SETTINGS.music),
    sfx: clamp01(s.sfx, DEFAULT_SETTINGS.sfx),
    muted: Boolean(s.muted),
    fullscreen: Boolean(s.fullscreen),
    controls,
  };
}

export function normalizeSushiState(raw) {
  const base = createDefaultSushiState();
  if (!raw || typeof raw !== 'object') return base;
  base.coins = Math.max(0, Math.floor(Number(raw.coins) || 0));
  base.highScore = Math.max(0, Math.floor(Number(raw.highScore) || 0));
  base.totalServed = Math.max(0, Math.floor(Number(raw.totalServed) || 0));
  base.bestCombo = Math.max(0, Math.floor(Number(raw.bestCombo) || 0));
  for (const level of CAREER_LEVELS) {
    const src = raw.levels?.[level.id];
    base.levels[level.id] = {
      stars: Math.max(0, Math.min(3, Math.floor(Number(src?.stars) || 0))),
      bestIncome: Math.max(0, Math.floor(Number(src?.bestIncome) || 0)),
      bestScore: Math.max(0, Math.floor(Number(src?.bestScore) || 0)),
      completed: Boolean(src?.completed),
    };
  }
  const recipeIds = new Set(DEFAULT_UNLOCKED_RECIPES);
  if (Array.isArray(raw.unlockedRecipes)) {
    for (const id of raw.unlockedRecipes) {
      if (RECIPE_BY_ID[id]) recipeIds.add(id);
    }
  }
  base.unlockedRecipes = Array.from(recipeIds);
  const purchases = new Set(base.purchases);
  if (Array.isArray(raw.purchases)) {
    for (const id of raw.purchases) {
      if (SHOP_ITEM_BY_ID[id]) purchases.add(id);
    }
  }
  base.purchases = Array.from(purchases);
  base.selected = { ...base.selected };
  for (const item of SHOP_ITEMS) {
    if (!item.slot || item.slot === 'recipe') continue;
    if (purchases.has(item.id)) {
      if (raw.selected?.[item.slot] === item.value) base.selected[item.slot] = item.value;
    }
    if (base.selected[item.slot] === undefined) base.selected[item.slot] = item.value;
  }
  const achievements = {};
  for (const ach of ACHIEVEMENTS) {
    if (raw.achievements?.[ach.id]) achievements[ach.id] = true;
  }
  base.achievements = achievements;
  base.dailyCareerIso = typeof raw.dailyCareerIso === 'string' ? raw.dailyCareerIso.slice(0, 10) : null;
  base.settings = normalizeSettings(raw.settings);
  return base;
}

function storageGet() {
  try {
    return globalThis.window?.localStorage?.getItem(SUSHI_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

function storageSet(value) {
  try {
    globalThis.window?.localStorage?.setItem(SUSHI_STORAGE_KEY, value);
  } catch {}
}

export function readSushiState() {
  const raw = storageGet();
  if (!raw) return createDefaultSushiState();
  try {
    return normalizeSushiState(JSON.parse(raw));
  } catch {
    return createDefaultSushiState();
  }
}

export function writeSushiState(state) {
  const normalized = normalizeSushiState(state);
  storageSet(JSON.stringify(normalized));
  return normalized;
}

export function resetSushiState() {
  const fresh = createDefaultSushiState();
  storageSet(JSON.stringify(fresh));
  return fresh;
}

export function isSushiItemOwned(state, item) {
  if (!item) return false;
  return Boolean(item.default) || state.purchases.includes(item.id);
}

export function isSushiRecipeUnlocked(state, recipeId) {
  return state.unlockedRecipes.includes(recipeId);
}

export function isSushiLevelUnlocked(state, levelId) {
  if (levelId <= 1) return true;
  return (state.levels?.[levelId - 1]?.stars ?? 0) >= 1;
}

export function updateSushiSettings(patch) {
  const state = readSushiState();
  state.settings = normalizeSettings({ ...state.settings, ...patch });
  return writeSushiState(state);
}

export function purchaseSushiItem(state, itemId) {
  const item = SHOP_ITEM_BY_ID[itemId];
  if (!item) return { ok: false, reason: 'unknown', message: 'Item toko tidak ditemukan.' };
  if (isSushiItemOwned(state, item)) return { ok: false, reason: 'owned', message: 'Item sudah dimiliki.' };
  if (state.coins < item.cost) {
    return { ok: false, reason: 'coins', message: `Koin kurang ${item.cost - state.coins}.` };
  }
  const next = normalizeSushiState({
    ...state,
    coins: state.coins - item.cost,
    purchases: [...state.purchases, item.id],
  });
  if (item.recipeId) {
    if (!next.unlockedRecipes.includes(item.recipeId)) next.unlockedRecipes.push(item.recipeId);
  } else if (item.slot) {
    next.selected[item.slot] = item.value;
  }
  const written = writeSushiState(next);
  return { ok: true, state: written, item };
}

export function equipSushiItem(state, itemId) {
  const item = SHOP_ITEM_BY_ID[itemId];
  if (!item) return { ok: false, reason: 'unknown', message: 'Item toko tidak ditemukan.' };
  if (!isSushiItemOwned(state, item)) return { ok: false, reason: 'locked', message: 'Beli item ini dulu.' };
  if (!item.slot || item.slot === 'recipe') {
    return { ok: false, reason: 'not-equippable', message: 'Resep langsung aktif setelah dibeli.' };
  }
  const next = normalizeSushiState({
    ...state,
    selected: { ...state.selected, [item.slot]: item.value },
  });
  const written = writeSushiState(next);
  return { ok: true, state: written, item };
}

export function applySushiResult(state, result, { today = todayLocalIso() } = {}) {
  const next = normalizeSushiState(structuredClone(state));
  const rewards = {
    coins: Math.max(0, Math.floor(Number(result.coins) || 0)),
    newBest: false,
    newAchievements: [],
    unlockedNext: null,
    starsGained: 0,
  };
  next.coins += rewards.coins;
  next.totalServed += Math.max(0, Math.floor(Number(result.served) || 0));
  next.bestCombo = Math.max(next.bestCombo, Math.max(0, Math.floor(Number(result.bestCombo) || 0)));

  if (result.mode === 'career' && result.levelId) {
    const prev = next.levels[result.levelId] || { stars: 0, bestIncome: 0, bestScore: 0, completed: false };
    const stars = Math.max(0, Math.min(3, Math.floor(Number(result.stars) || 0)));
    rewards.starsGained = Math.max(0, stars - prev.stars);
    next.levels[result.levelId] = {
      stars: Math.max(prev.stars, stars),
      bestIncome: Math.max(prev.bestIncome, Math.floor(Number(result.income) || 0)),
      bestScore: Math.max(prev.bestScore, Math.floor(Number(result.score) || 0)),
      completed: prev.completed || Boolean(result.passed),
    };
    if (result.passed) next.dailyCareerIso = today;
    if (stars >= 1 && result.levelId < CAREER_LEVELS.length) {
      rewards.unlockedNext = result.levelId + 1;
    }
  } else if (result.mode === 'endless') {
    const score = Math.max(0, Math.floor(Number(result.score) || 0));
    if (score > next.highScore) {
      next.highScore = score;
      rewards.newBest = true;
    }
  }

  for (const ach of ACHIEVEMENTS) {
    if (!next.achievements[ach.id] && ach.check(next)) {
      next.achievements[ach.id] = true;
      rewards.newAchievements.push({ id: ach.id, name: ach.name, desc: ach.desc });
    }
  }
  const written = writeSushiState(next);
  return { state: written, rewards };
}
