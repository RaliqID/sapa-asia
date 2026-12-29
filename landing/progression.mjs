export const LEARNING_KEY_PATTERNS = [
  /^sapa-asia\.activity\.v1\.user\./,
  /^sapa-asia\.coach-advice\.v1\./,
  /^sapa-asia\.coach-checks\.v1\./,
  /^sapa-asia\.coach-prefs\.v1\./,
  /^sapa-asia\.coach-thread\.v1\./,
  /^sapa-asia\.collector-postcards\.v1\./,
  /^sapa-asia\.dashboard\.extras\.v1\./,
  /^sapa-asia\.dashboard\.prefs\.v1\./,
  /^sapa-asia\.expedition\.user\./,
  /^sapa-asia\.expedition-notes\.v1\./,
  /^sapa-asia\.expedition-stamps\.v1\./,
  /^sapa-asia\.explorer-onboarding-skip\.v1\./,
  /^sapa-asia\.explorer-profile\.v1\./,
  /^sapa-asia\.journal-notes\.v1\./,
  /^sapa-asia\.lang-topics\.v1\./,
  /^sapa-asia\.minigame\.v1\./,
  /^sapa-asia\.nara-lang-tour\.v1\./,
  /^sapa-asia\.nara-tour\.v1\./,
  /^sapa-asia\.quest\.v1\./,
  /^sapa-asia\.srs\.v1\./,
];

export const XP_SOURCE_CAPS = Object.freeze({
  atlas: 1200,
  language: 2340,
  quest: 9600,
  srs: 2000,
  minigame: 5000,
});

export const LEVEL_TABLE = Object.freeze([
  [0, 'Awal Ekspedisi'],
  [100, 'Penjelajah Pemula'],
  [250, 'Pencatat Rute'],
  [460, 'Pemandu Rute'],
  [740, 'Perintis Kawasan'],
  [1100, 'Penyusun Atlas'],
  [1550, 'Kurator Budaya'],
  [2100, 'Penjaga Tradisi'],
  [2760, 'Duta Kepulauan'],
  [3540, 'Duta Asia'],
  [4450, 'Maestro Ekspedisi'],
  [5500, 'Legenda Asia'],
]);

const EXTRA_LEVEL_STEP = 1200;
const MAX_SNAPSHOT_BYTES = 128 * 1024;
const LEVEL_SEEN_PREFIX = 'sapa-asia.level-seen.v1.';

export function isAllowedLearningKey(key) {
  return typeof key === 'string' && LEARNING_KEY_PATTERNS.some(re => re.test(key));
}

export function xpThresholdForLevel(level) {
  const safe = Math.max(1, Math.trunc(Number(level) || 1));
  if (safe <= LEVEL_TABLE.length) return LEVEL_TABLE[safe - 1][0];
  const base = LEVEL_TABLE[LEVEL_TABLE.length - 1][0];
  return base + (safe - LEVEL_TABLE.length) * EXTRA_LEVEL_STEP;
}

export function getRankTier(level) {
  const lv = Math.max(1, Math.trunc(Number(level) || 1));
  if (lv >= 11) return { id: 'legend', label: 'Legenda' };
  if (lv >= 8) return { id: 'platinum', label: 'Platinum' };
  if (lv >= 5) return { id: 'gold', label: 'Emas' };
  if (lv >= 3) return { id: 'silver', label: 'Perak' };
  return { id: 'bronze', label: 'Perunggu' };
}

export function computeUnifiedLevel(rawTotalXp) {
  const totalXp = Math.max(0, Math.trunc(Number(rawTotalXp) || 0));
  let level = 1;
  while (xpThresholdForLevel(level + 1) <= totalXp) {
    level += 1;
  }
  const tableIdx = Math.min(level - 1, LEVEL_TABLE.length - 1);
  const levelName = LEVEL_TABLE[tableIdx][1];
  const levelStartXp = xpThresholdForLevel(level);
  const nextLevelXp = xpThresholdForLevel(level + 1);
  const xpRequired = Math.max(1, nextLevelXp - levelStartXp);
  const xpIntoLevel = totalXp - levelStartXp;
  const xpToNext = Math.max(0, nextLevelXp - totalXp);
  const progressPct = Math.max(0, Math.min(100, Math.round((xpIntoLevel / xpRequired) * 100)));
  const rank = getRankTier(level);
  return {
    totalXp,
    level,
    levelName,
    rankId: rank.id,
    rankLabel: rank.label,
    levelStartXp,
    nextLevelXp,
    xpIntoLevel,
    xpRequired,
    xpToNext,
    progressPct,
  };
}

function clampInt(value, max) {
  const num = Math.trunc(Number(value) || 0);
  return Math.max(0, Math.min(max, num));
}

export function computeXpBreakdown({
  atlasXp = 0,
  languageXp = 0,
  questXp = 0,
  srsXp = 0,
  minigameXp = 0,
} = {}) {
  const clean = {
    atlasXp: clampInt(atlasXp, XP_SOURCE_CAPS.atlas),
    languageXp: clampInt(languageXp, XP_SOURCE_CAPS.language),
    questXp: clampInt(questXp, XP_SOURCE_CAPS.quest),
    srsXp: clampInt(srsXp, XP_SOURCE_CAPS.srs),
    minigameXp: clampInt(minigameXp, XP_SOURCE_CAPS.minigame),
  };
  const totalXp = clean.atlasXp + clean.languageXp + clean.questXp + clean.srsXp + clean.minigameXp;
  const items = [
    { id: 'atlas', label: 'Atlas 3D', xp: clean.atlasXp, cap: XP_SOURCE_CAPS.atlas },
    { id: 'language', label: 'Ruang Bahasa', xp: clean.languageXp, cap: XP_SOURCE_CAPS.language },
    { id: 'quest', label: 'Quest 10-Pos', xp: clean.questXp, cap: XP_SOURCE_CAPS.quest },
    { id: 'srs', label: 'Dek Hafalan SRS', xp: clean.srsXp, cap: XP_SOURCE_CAPS.srs },
    { id: 'minigame', label: 'Pulau Festival 3D', xp: clean.minigameXp, cap: XP_SOURCE_CAPS.minigame },
  ];
  return {
    ...computeUnifiedLevel(totalXp),
    sources: clean,
    items,
  };
}

export function collectUserLearningSnapshot(userId, storage = globalThis.localStorage) {
  const uid = String(userId || 'guest');
  const entries = {};
  let bytes = 0;
  if (!storage || typeof storage.length !== 'number') return entries;
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!isAllowedLearningKey(key) || !key.endsWith(`.${uid}`)) continue;
    const val = storage.getItem(key);
    if (typeof val !== 'string' || /data:image\//i.test(val)) continue;
    const nextBytes = bytes + key.length + val.length;
    if (nextBytes > MAX_SNAPSHOT_BYTES) break;
    entries[key] = val;
    bytes = nextBytes;
  }
  return entries;
}

export function sanitizeProgressPayload(raw, { userId, existing = null, nowIso = new Date().toISOString() } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Struktur progres tidak valid.' };
  }
  if (raw.reset === true) {
    const empty = computeXpBreakdown({});
    return {
      ok: true,
      progress: {
        totalXp: 0,
        level: empty.level,
        levelName: empty.levelName,
        rankId: empty.rankId,
        rankLabel: empty.rankLabel,
        sources: empty.sources,
        learningEntries: {},
        updatedAt: nowIso,
      },
    };
  }
  const srcRaw = raw.sources && typeof raw.sources === 'object' ? raw.sources : {};
  const prevSrc = existing?.sources && typeof existing.sources === 'object' ? existing.sources : {};
  const mergedSources = {
    atlasXp: Math.max(clampInt(prevSrc.atlasXp, XP_SOURCE_CAPS.atlas), clampInt(srcRaw.atlasXp, XP_SOURCE_CAPS.atlas)),
    languageXp: Math.max(clampInt(prevSrc.languageXp, XP_SOURCE_CAPS.language), clampInt(srcRaw.languageXp, XP_SOURCE_CAPS.language)),
    questXp: Math.max(clampInt(prevSrc.questXp, XP_SOURCE_CAPS.quest), clampInt(srcRaw.questXp, XP_SOURCE_CAPS.quest)),
    srsXp: Math.max(clampInt(prevSrc.srsXp, XP_SOURCE_CAPS.srs), clampInt(srcRaw.srsXp, XP_SOURCE_CAPS.srs)),
    minigameXp: Math.max(clampInt(prevSrc.minigameXp, XP_SOURCE_CAPS.minigame), clampInt(srcRaw.minigameXp, XP_SOURCE_CAPS.minigame)),
  };
  const unified = computeXpBreakdown(mergedSources);
  const learningEntries = {};
  let bytes = 0;
  const incomingEntries = raw.learningEntries && typeof raw.learningEntries === 'object' && !Array.isArray(raw.learningEntries)
    ? raw.learningEntries
    : {};
  const suffix = userId ? `.${userId}` : '';
  for (const [key, val] of Object.entries(incomingEntries)) {
    if (!isAllowedLearningKey(key) || (suffix && !key.endsWith(suffix))) continue;
    if (typeof val !== 'string' || /data:image\//i.test(val)) continue;
    if (bytes + key.length + val.length > MAX_SNAPSHOT_BYTES) {
      return { ok: false, error: 'Ukuran data progres melebihi batas 128 KB.' };
    }
    learningEntries[key] = val;
    bytes += key.length + val.length;
  }
  return {
    ok: true,
    progress: {
      totalXp: unified.totalXp,
      level: unified.level,
      levelName: unified.levelName,
      rankId: unified.rankId,
      rankLabel: unified.rankLabel,
      sources: unified.sources,
      learningEntries: Object.keys(learningEntries).length ? learningEntries : (existing?.learningEntries || {}),
      updatedAt: nowIso,
    },
  };
}

export function hydrateLearningSnapshot(entries, userId, storage = globalThis.localStorage) {
  if (!entries || typeof entries !== 'object' || !storage?.setItem) return 0;
  const suffix = `.${String(userId || 'guest')}`;
  let restored = 0;
  for (const [key, val] of Object.entries(entries)) {
    if (!isAllowedLearningKey(key) || !key.endsWith(suffix)) continue;
    if (typeof val !== 'string' || /data:image\//i.test(val)) continue;
    try {
      storage.setItem(key, val);
      restored += 1;
    } catch {
      break;
    }
  }
  return restored;
}

export function checkAndStoreLevelUp(userId, currentLevel, storage = globalThis.localStorage) {
  const key = LEVEL_SEEN_PREFIX + String(userId || 'guest');
  const nextLv = Math.max(1, Math.trunc(Number(currentLevel) || 1));
  let prevRaw = null;
  try { prevRaw = storage?.getItem?.(key) ?? null; } catch { prevRaw = null; }
  const prevLv = prevRaw ? Math.max(1, Math.trunc(Number(prevRaw) || 1)) : null;
  try { storage?.setItem?.(key, String(nextLv)); } catch { /* ignore storage quota */ }
  if (prevLv === null || nextLv <= prevLv) {
    return { leveledUp: false, fromLevel: prevLv ?? nextLv, toLevel: nextLv };
  }
  return { leveledUp: true, fromLevel: prevLv, toLevel: nextLv };
}
