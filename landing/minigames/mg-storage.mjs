const STORAGE_PREFIX = 'sapa-asia.minigame.v1.';

export const TOTAL_LANTERNS = 10;
export const TOTAL_ARTIFACTS = 15;

export const AVATAR_CLOAKS = {
  forest: { label: 'Hijau Hutan', body: 0x1b4336, trim: 0xebad57, scarf: 0xe89d3e },
  amber: { label: 'Surya Amber', body: 0x8f5519, trim: 0xf7e4ba, scarf: 0x1e4a3b },
  crimson: { label: 'Merah Torii', body: 0x8e2a23, trim: 0xf0c97a, scarf: 0xf6eedb },
  indigo: { label: 'Biru Samarkand', body: 0x1c4566, trim: 0xebb558, scarf: 0xd98a3b },
};

export const AVATAR_CHARACTERS = [
  { id: 'explorer', label: 'Penjelajah Nusantara', role: 'Pengembara Utama', origin: 'Kota Festival', bio: 'Pengelana tangkas yang lihai melompat, meluncur katapel, dan berenang antar pulau.', file: 'char-player.glb', accent: '#2c6e58' },
  { id: 'nara', label: 'Nara Pemandu', role: 'Pemandu Pulau Festival', origin: 'Balai Agung', bio: 'Pemandu ramah yang mengenal setiap kisah budaya, sapaan, dan rahasia 48 negara Asia.', file: 'char-nara.glb', accent: '#b8762c' },
  { id: 'merchant', label: 'Pedagang Rempah', role: 'Penjaga Bazar Asia', origin: 'Bazar Rempah', bio: 'Ahli perdagangan rempah dan mata uang lintas kawasan dari Nusantara hingga Jalur Sutra.', file: 'char-witness-0.glb', accent: '#285a7d' },
  { id: 'captain', label: 'Nakhoda Pelabuhan', role: 'Pelaut Jalur Sutra', origin: 'Dermaga Tenggara', bio: 'Navigator kapal Phinisi yang hafal arus laut, arah angin monsun, dan rute pelayaran.', file: 'char-witness-1.glb', accent: '#5a4a78' },
  { id: 'guardian', label: 'Penjaga Gerbang', role: 'Kesatria Gerbang Timur', origin: 'Tanjung Sakura', bio: 'Penjaga kehormatan gerbang Torii yang sigap menjaga ketertiban dan tradisi festival.', file: 'char-witness-2.glb', accent: '#99332b' },
  { id: 'curator', label: 'Kurator Observasi', role: 'Ahli Peta & Bintang', origin: 'Pulau Observatorium', bio: 'Pengamat langit dan arsiparis peta kuno yang gemar berburu artefak bersejarah.', file: 'char-witness-3.glb', accent: '#3d6b47' },
];

const LEGACY_TONE_TO_CHAR = {
  forest: 'explorer',
  amber: 'nara',
  crimson: 'guardian',
  indigo: 'merchant',
};

export const WEATHER_THEMES = {
  berawan: { id: 'berawan', label: 'Berawan', desc: 'Langit lembut dengan awan putih berlapis' },
  cerah: { id: 'cerah', label: 'Cerah', desc: 'Langit biru terbuka dengan matahari terlihat' },
};

export const SKY_MOODS = ['pagi', 'senja', 'malam'];

export const PHOTO_FILTERS = {
  normal: { id: 'normal', label: 'Normal', css: 'none' },
  ghibli: { id: 'ghibli', label: 'Hangat Ghibli', css: 'saturate(1.18) contrast(1.04) sepia(0.14)' },
  lantern: { id: 'lantern', label: 'Malam Lentera', css: 'contrast(1.12) saturate(1.22) brightness(0.96)' },
  vintage: { id: 'vintage', label: 'Kartu Pos Arsip', css: 'sepia(0.32) contrast(1.06) brightness(0.98)' },
};

export const AVATAR_ACCESSORIES = [
  { id: 'none', label: 'Tanpa Aksesori', hint: 'Penampilan standar penjelajah', unlockCheck: () => true },
  { id: 'caping', label: 'Caping Nusantara', hint: 'Temukan minimal 5 artefak budaya', unlockCheck: st => (st.foundArtifacts?.length || 0) >= 5 },
  { id: 'sakura-hat', label: 'Topi Kasa Sakura', hint: 'Selesaikan 1 Upacara Teh di Rumah Teh Sakura', unlockCheck: st => (st.teaCeremonies?.length || 0) >= 1 },
  { id: 'gold-lantern', label: 'Lentera Pinggang Emas', hint: 'Nyalakan seluruh 10/10 lentera festival', unlockCheck: st => (st.litLanterns?.length || 0) >= TOTAL_LANTERNS },
  { id: 'kite-glider', label: 'Sayap Glider Layang-Layang', hint: 'Raih kombo minimal 5 Spark di Jalur Utara', unlockCheck: st => (st.sparkBestCombo || 0) >= 5 },
  { id: 'curator-cape', label: 'Mantel Kurator Sapa Asia', hint: 'Temukan minimal 8 artefak budaya', unlockCheck: st => (st.foundArtifacts?.length || 0) >= 8 || (st.solvedCases?.length || 0) >= 3 },
];

export function getUnlockedAccessories(state) {
  const safe = state || createEmptyMinigameState();
  return AVATAR_ACCESSORIES.filter(item => item.unlockCheck(safe)).map(item => item.id);
}

export function getTodayDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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
    teaCeremonies: [],
    telescopeSpots: [],
    courierDeliveries: [],
    visitedHouses: [],
    claimedAchievements: [],
    claimedQuests: [],
    catapultLaunches: 0,
    hasSwum: false,
    satOnChair: false,
    switchedCharacter: false,
    trackedQuestId: 'quest-1',
    sparkBestCombo: 0,
    lanternBestTime: null,
    dailyCompleted: {},
    bestScores: { lantern: 0, kitchen: 0, detective: 0, shop: 0, artifacts: 0, tea: 0 },
    medals: { lantern: 'none', kitchen: 'none', detective: 'none', shop: 'none', artifacts: 'none', tea: 'none' },
    skyMood: 'senja',
    weatherMode: 'berawan',
    snowEnabled: true,
    avatarTone: 'forest',
    avatarCharacter: 'explorer',
    equippedAccessory: 'none',
    photoFilter: 'normal',
    musicEnabled: true,
    musicVolume: 0.5,
    musicTrack: 0,
    musicOrder: 'order',
    sfxVolume: 1.0,
    voiceEnabled: true,
    festivalSeals: {
      center: { lit: false, stars: 0 },
      east: { lit: false, stars: 0 },
      west: { lit: false, stars: 0 },
      north: { lit: false, stars: 0 },
      south: { lit: false, stars: 0 },
    },
    collectedLetters: [],
    storyChoices: {},
    festivalIntroSeen: false,
    festivalMidTwistSeen: false,
    festivalFinaleSeen: false,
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

function normalizeListsAndCounters(raw, base) {
  base.litLanterns = uniqueStringList(raw.litLanterns, TOTAL_LANTERNS);
  base.foundArtifacts = uniqueStringList(raw.foundArtifacts, TOTAL_ARTIFACTS);
  base.toyboxTouched = uniqueStringList(raw.toyboxTouched, 24);
  base.solvedCases = uniqueStringList(raw.solvedCases, 48);
  base.servedStalls = uniqueStringList(raw.servedStalls, 24);
  base.shopCurrencies = uniqueStringList(raw.shopCurrencies, 48);
  base.teaCeremonies = uniqueStringList(raw.teaCeremonies, 16);
  base.telescopeSpots = uniqueStringList(raw.telescopeSpots, 16);
  base.courierDeliveries = uniqueStringList(raw.courierDeliveries, 16);
  base.visitedHouses = uniqueStringList(raw.visitedHouses, 16);
  base.claimedAchievements = uniqueStringList(raw.claimedAchievements, 32);
  base.claimedQuests = uniqueStringList(raw.claimedQuests, 24);
  const cat = Number(raw.catapultLaunches);
  if (Number.isFinite(cat) && cat > 0) base.catapultLaunches = Math.round(cat);
  if (typeof raw.hasSwum === 'boolean') base.hasSwum = raw.hasSwum;
  if (typeof raw.satOnChair === 'boolean') base.satOnChair = raw.satOnChair;
  if (typeof raw.switchedCharacter === 'boolean') base.switchedCharacter = raw.switchedCharacter;
  if (typeof raw.trackedQuestId === 'string' && raw.trackedQuestId.trim()) base.trackedQuestId = raw.trackedQuestId.trim().slice(0, 32);
  const sbc = Number(raw.sparkBestCombo);
  if (Number.isFinite(sbc) && sbc > 0) base.sparkBestCombo = Math.round(sbc);
  const lbt = Number(raw.lanternBestTime);
  if (Number.isFinite(lbt) && lbt > 1 && lbt < 36000) base.lanternBestTime = Math.round(lbt * 10) / 10;
}

function normalizeScoresAndMedia(raw, base) {
  if (raw.dailyCompleted && typeof raw.dailyCompleted === 'object') {
    const cleanDaily = {};
    for (const [k, v] of Object.entries(raw.dailyCompleted).slice(-10)) if (/^\d{4}-\d{2}-\d{2}$/.test(k)) cleanDaily[k] = uniqueStringList(v, 8);
    base.dailyCompleted = cleanDaily;
  }
  if (raw.bestScores && typeof raw.bestScores === 'object') {
    for (const k of Object.keys(base.bestScores)) { const n = Number(raw.bestScores[k]); if (Number.isFinite(n) && n > 0) base.bestScores[k] = Math.round(n); }
  }
  if (raw.medals && typeof raw.medals === 'object') {
    for (const k of Object.keys(base.medals)) { const m = String(raw.medals[k] || 'none'); if (Object.hasOwn(MEDAL_RANK, m)) base.medals[k] = m; }
  }
  if (SKY_MOODS.includes(raw.skyMood)) base.skyMood = raw.skyMood;
  // Weather vs time split: legacy weather modes migrate instead of being dropped.
  if (raw.weatherMode === 'lampion') {
    base.weatherMode = 'cerah';
    base.skyMood = 'malam';
    base.snowEnabled = false;
  } else if (raw.weatherMode === 'salju') {
    base.weatherMode = 'berawan';
    base.snowEnabled = typeof raw.snowEnabled === 'boolean' ? raw.snowEnabled : true;
  } else if (raw.weatherMode === 'cerah') {
    base.weatherMode = 'cerah';
    base.snowEnabled = typeof raw.snowEnabled === 'boolean' ? raw.snowEnabled : false;
  } else if (Object.hasOwn(WEATHER_THEMES, raw.weatherMode)) {
    base.weatherMode = raw.weatherMode;
    if (typeof raw.snowEnabled === 'boolean') base.snowEnabled = raw.snowEnabled;
  } else if (typeof raw.snowEnabled === 'boolean') {
    base.snowEnabled = raw.snowEnabled;
  }
  if (Object.hasOwn(AVATAR_CLOAKS, raw.avatarTone)) base.avatarTone = raw.avatarTone;
  if (AVATAR_CHARACTERS.some(c => c.id === raw.avatarCharacter)) base.avatarCharacter = raw.avatarCharacter;
  else if (raw.avatarTone && LEGACY_TONE_TO_CHAR[raw.avatarTone]) base.avatarCharacter = LEGACY_TONE_TO_CHAR[raw.avatarTone];
  if (AVATAR_ACCESSORIES.some(a => a.id === raw.equippedAccessory)) base.equippedAccessory = raw.equippedAccessory;
  if (Object.hasOwn(PHOTO_FILTERS, raw.photoFilter)) base.photoFilter = raw.photoFilter;
  if (typeof raw.musicEnabled === 'boolean') base.musicEnabled = raw.musicEnabled;
  if (typeof raw.voiceEnabled === 'boolean') base.voiceEnabled = raw.voiceEnabled;
  const mv = Number(raw.musicVolume);
  if (Number.isFinite(mv)) base.musicVolume = Math.max(0, Math.min(1, mv));
  const mt = Number(raw.musicTrack);
  if (Number.isInteger(mt) && mt >= 0 && mt < 12) base.musicTrack = mt;
  if (['order', 'shuffle', 'repeat'].includes(raw.musicOrder)) base.musicOrder = raw.musicOrder;
  const sv = Number(raw.sfxVolume);
  if (Number.isFinite(sv)) base.sfxVolume = Math.max(0, Math.min(1, sv));
  if (raw.festivalSeals && typeof raw.festivalSeals === 'object') {
    for (const id of Object.keys(base.festivalSeals)) {
      const entry = raw.festivalSeals[id];
      if (!entry || typeof entry !== 'object') continue;
      base.festivalSeals[id] = {
        lit: Boolean(entry.lit),
        stars: Math.max(0, Math.min(1, Math.round(Number(entry.stars) || 0))),
      };
    }
  }
  base.collectedLetters = uniqueStringList(raw.collectedLetters, 8).filter(id => Object.hasOwn(base.festivalSeals, id));
  if (raw.storyChoices && typeof raw.storyChoices === 'object') {
    const cleanChoices = {};
    for (const [k, v] of Object.entries(raw.storyChoices).slice(0, 12)) {
      if (/^[a-z0-9_-]{1,32}$/i.test(k) && typeof v === 'string' && v.trim()) cleanChoices[k] = v.trim().slice(0, 32);
    }
    base.storyChoices = cleanChoices;
  }
  if (typeof raw.festivalIntroSeen === 'boolean') base.festivalIntroSeen = raw.festivalIntroSeen;
  if (typeof raw.festivalMidTwistSeen === 'boolean') base.festivalMidTwistSeen = raw.festivalMidTwistSeen;
  if (typeof raw.festivalFinaleSeen === 'boolean') base.festivalFinaleSeen = raw.festivalFinaleSeen;
}

function normalizeGraphicsPrefs(raw, base) {
  const g = raw.graphics;
  if (!g || typeof g !== 'object' || g.version !== GRAPHICS_SCHEMA_VERSION) return;
  if (Object.hasOwn(GRAPHICS_PRESETS, g.preset)) base.graphics.preset = g.preset;
  if (g.renderScale === 'auto') base.graphics.renderScale = 'auto';
  else { const rs = Number(g.renderScale); if (Number.isFinite(rs)) base.graphics.renderScale = Math.max(0.6, Math.min(2.0, rs)); }
  if (['off', 'medium', 'high', 'ultra'].includes(g.shadowQuality)) base.graphics.shadowQuality = g.shadowQuality;
  const dd = Number(g.detailDensity);
  if (Number.isFinite(dd)) base.graphics.detailDensity = Math.max(0.25, Math.min(1.0, dd));
  const vd = Number(g.viewDistance);
  if (Number.isFinite(vd)) base.graphics.viewDistance = Math.max(100, Math.min(560, vd));
  if (typeof g.backCull === 'boolean') base.graphics.backCull = g.backCull;
  const sa = Number(g.snowAmount);
  if (Number.isFinite(sa)) base.graphics.snowAmount = Math.max(0, Math.min(1.0, sa));
}

export function normalizeMinigameState(raw) {
  const base = createEmptyMinigameState();
  if (!raw || typeof raw !== 'object') return base;
  normalizeListsAndCounters(raw, base);
  normalizeScoresAndMedia(raw, base);
  normalizeGraphicsPrefs(raw, base);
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

export function claimDailyMissionReward(userId, missionId, xpGain = 25, dateKey = getTodayDateKey()) {
  const state = loadMinigameState(userId);
  const doneList = Array.isArray(state.dailyCompleted[dateKey]) ? [...state.dailyCompleted[dateKey]] : [];
  if (doneList.includes(missionId)) return { claimed: false, state };
  doneList.push(missionId);
  state.dailyCompleted[dateKey] = doneList;
  state.totalXp += Math.max(0, Math.round(Number(xpGain) || 0));
  return { claimed: true, state: saveMinigameState(userId, state) };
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
