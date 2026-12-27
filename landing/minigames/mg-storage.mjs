const STORAGE_PREFIX = 'sapa-asia.minigame.v1.';

export const TOTAL_LANTERNS = 10;
export const TOTAL_ARTIFACTS = 10;

export const AVATAR_CLOAKS = {
  forest: { label: 'Hijau Hutan', body: 0x1b4336, trim: 0xebad57, scarf: 0xe89d3e },
  amber: { label: 'Surya Amber', body: 0x8f5519, trim: 0xf7e4ba, scarf: 0x1e4a3b },
  crimson: { label: 'Merah Torii', body: 0x8e2a23, trim: 0xf0c97a, scarf: 0xf6eedb },
  indigo: { label: 'Biru Samarkand', body: 0x1c4566, trim: 0xebb558, scarf: 0xd98a3b },
};

const MEDAL_RANK = { none: 0, bronze: 1, silver: 2, gold: 3 };

function storageKey(userId) {
  return STORAGE_PREFIX + (userId || 'guest');
}

export const GRAPHICS_PRESETS = {
  low: {
    label: 'Rendah (Hemat)',
    renderScale: 0.75,
    shadowQuality: 'off',
    detailDensity: 0.4,
    viewDistance: 150,
    backCull: true,
    snowAmount: 0.5,
  },
  medium: {
    label: 'Sedang',
    renderScale: 'auto',
    shadowQuality: 'medium',
    detailDensity: 0.7,
    viewDistance: 240,
    backCull: true,
    snowAmount: 0.85,
  },
  high: {
    label: 'Tinggi',
    renderScale: 1.5,
    shadowQuality: 'high',
    detailDensity: 0.9,
    viewDistance: 360,
    backCull: true,
    snowAmount: 0.95,
  },
  ultra: {
    label: 'Ultra Maksimal',
    renderScale: 2.0,
    shadowQuality: 'ultra',
    detailDensity: 1.0,
    viewDistance: 520,
    backCull: true,
    snowAmount: 1.0,
  },
};

const GRAPHICS_SCHEMA_VERSION = 2;

export function createDefaultGraphicsSettings() {
  return { version: GRAPHICS_SCHEMA_VERSION, preset: 'medium', ...GRAPHICS_PRESETS.medium };
}

export function createEmptyMinigameState() {
  return {
    litLanterns: [],
    foundArtifacts: [],
    toyboxTouched: [],
    solvedCases: [],
    servedStalls: [],
    shopCurrencies: [],
    bestScores: { lantern: 0, kitchen: 0, detective: 0, shop: 0, artifacts: 0 },
    medals: { lantern: 'none', kitchen: 'none', detective: 'none', shop: 'none', artifacts: 'none' },
    skyMood: 'pagi',
    avatarTone: 'forest',
    musicEnabled: true,
    musicVolume: 0.5,
    musicTrack: 0,
    musicOrder: 'order',
    sfxVolume: 1.0,
    voiceEnabled: true,
    graphics: createDefaultGraphicsSettings(),
    totalXp: 0,
    sessionsPlayed: 0,
  };
}

function uniqueStringList(value, limit = 64) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const item of value) {
    const str = String(item ?? '').trim();
    if (str && !out.includes(str) && out.length < limit) out.push(str);
  }
  return out;
}

export function normalizeMinigameState(raw) {
  const base = createEmptyMinigameState();
  if (!raw || typeof raw !== 'object') return base;
  base.litLanterns = uniqueStringList(raw.litLanterns, TOTAL_LANTERNS);
  base.foundArtifacts = uniqueStringList(raw.foundArtifacts, TOTAL_ARTIFACTS);
  base.toyboxTouched = uniqueStringList(raw.toyboxTouched, 16);
  base.solvedCases = uniqueStringList(raw.solvedCases, 48);
  base.servedStalls = uniqueStringList(raw.servedStalls, 16);
  base.shopCurrencies = uniqueStringList(raw.shopCurrencies, 48);
  if (raw.bestScores && typeof raw.bestScores === 'object') {
    for (const k of Object.keys(base.bestScores)) {
      const n = Number(raw.bestScores[k]);
      if (Number.isFinite(n) && n > 0) base.bestScores[k] = Math.round(n);
    }
  }
  if (raw.medals && typeof raw.medals === 'object') {
    for (const k of Object.keys(base.medals)) {
      const m = String(raw.medals[k] || 'none');
      if (Object.hasOwn(MEDAL_RANK, m)) base.medals[k] = m;
    }
  }
  if (['pagi', 'senja', 'malam'].includes(raw.skyMood)) base.skyMood = raw.skyMood;
  if (Object.hasOwn(AVATAR_CLOAKS, raw.avatarTone)) base.avatarTone = raw.avatarTone;
  if (typeof raw.musicEnabled === 'boolean') base.musicEnabled = raw.musicEnabled;
  if (typeof raw.voiceEnabled === 'boolean') base.voiceEnabled = raw.voiceEnabled;
  const mv = Number(raw.musicVolume);
  if (Number.isFinite(mv)) base.musicVolume = Math.max(0, Math.min(1, mv));
  const mt = Number(raw.musicTrack);
  if (Number.isInteger(mt) && mt >= 0 && mt < 12) base.musicTrack = mt;
  if (['order', 'shuffle', 'repeat'].includes(raw.musicOrder)) base.musicOrder = raw.musicOrder;
  const sv = Number(raw.sfxVolume);
  if (Number.isFinite(sv)) base.sfxVolume = Math.max(0, Math.min(1, sv));
  if (raw.graphics && typeof raw.graphics === 'object' && raw.graphics.version === GRAPHICS_SCHEMA_VERSION) {
    const g = raw.graphics;
    if (Object.hasOwn(GRAPHICS_PRESETS, g.preset)) base.graphics.preset = g.preset;
    if (g.renderScale === 'auto') {
      base.graphics.renderScale = 'auto';
    } else {
      const rs = Number(g.renderScale);
      if (Number.isFinite(rs)) base.graphics.renderScale = Math.max(0.6, Math.min(2.0, rs));
    }
    if (['off', 'medium', 'high', 'ultra'].includes(g.shadowQuality)) base.graphics.shadowQuality = g.shadowQuality;
    const dd = Number(g.detailDensity);
    if (Number.isFinite(dd)) base.graphics.detailDensity = Math.max(0.25, Math.min(1.0, dd));
    const vd = Number(g.viewDistance);
    if (Number.isFinite(vd)) base.graphics.viewDistance = Math.max(100, Math.min(560, vd));
    if (typeof g.backCull === 'boolean') base.graphics.backCull = g.backCull;
    const sa = Number(g.snowAmount);
    if (Number.isFinite(sa)) base.graphics.snowAmount = Math.max(0, Math.min(1.0, sa));
  }
  const xp = Number(raw.totalXp);
  base.totalXp = Number.isFinite(xp) && xp > 0 ? Math.round(xp) : 0;
  const sessions = Number(raw.sessionsPlayed);
  base.sessionsPlayed = Number.isFinite(sessions) && sessions > 0 ? Math.round(sessions) : 0;
  return base;
}

export function loadMinigameState(userId) {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? normalizeMinigameState(JSON.parse(raw)) : createEmptyMinigameState();
  } catch {
    return createEmptyMinigameState();
  }
}

export function saveMinigameState(userId, state) {
  const normalized = normalizeMinigameState(state);
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(normalized));
  } catch {
    return normalized;
  }
  return normalized;
}

export function resetMinigameState(userId) {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    return createEmptyMinigameState();
  }
  return createEmptyMinigameState();
}

export function computeMedal(ratio) {
  const pct = Number(ratio) || 0;
  if (pct >= 0.99) return 'gold';
  if (pct >= 0.75) return 'silver';
  if (pct >= 0.5) return 'bronze';
  return 'none';
}

export function upgradeMedal(current, candidate) {
  const a = MEDAL_RANK[current] ?? 0;
  const b = MEDAL_RANK[candidate] ?? 0;
  return b > a ? candidate : (Object.hasOwn(MEDAL_RANK, current) ? current : 'none');
}

export function computeCashDelta(targetAmount, traySum) {
  const target = Math.max(0, Math.round(Number(targetAmount) || 0));
  const current = Math.max(0, Math.round(Number(traySum) || 0));
  return {
    target,
    current,
    remaining: target - current,
    exact: current === target,
    overpaid: current > target,
  };
}

export function recordMinigameResult(userId, { gameKey, score = 0, ratio = 0, xpGain = 0, badgeItem = null }) {
  const state = loadMinigameState(userId);
  const roundedScore = Math.max(0, Math.round(Number(score) || 0));
  if (Object.hasOwn(state.bestScores, gameKey)) {
    state.bestScores[gameKey] = Math.max(state.bestScores[gameKey], roundedScore);
    state.medals[gameKey] = upgradeMedal(state.medals[gameKey], computeMedal(ratio));
  }
  if (badgeItem && typeof badgeItem === 'object') {
    const { field, value } = badgeItem;
    if (Array.isArray(state[field]) && value && !state[field].includes(value)) {
      state[field].push(value);
    }
  }
  state.totalXp += Math.max(0, Math.round(Number(xpGain) || 0));
  state.sessionsPlayed += 1;
  return saveMinigameState(userId, state);
}

export function getMinigameBonusXp(userId) {
  return loadMinigameState(userId).totalXp;
}

export function getMinigameSummary(userId) {
  const state = loadMinigameState(userId);
  const medalCount = Object.values(state.medals).filter(m => m !== 'none').length;
  return {
    litCount: state.litLanterns.length,
    totalLanterns: TOTAL_LANTERNS,
    artifactCount: state.foundArtifacts.length,
    totalArtifacts: TOTAL_ARTIFACTS,
    medalCount,
    totalXp: state.totalXp,
    badgeLabel: `${state.litLanterns.length}/${TOTAL_LANTERNS}`,
  };
}
