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
  { id: 'explorer', label: 'Penjelajah Nusantara', role: 'Pengembara Utama', origin: 'Kota Festival', bio: 'Pengelana tangkas yang lihai melompat, meluncur katapel, dan berenang antar pulau.', file: 'char-player.glb', accent: '#2c6e58', unlockCheck: () => true, unlockHint: 'Karakter utama sejak awal', questId: null },
  { id: 'nara', label: 'Nara Pemandu', role: 'Pemandu Pulau Festival', origin: 'Balai Agung', bio: 'Pemandu ramah yang mengenal setiap kisah budaya, sapaan, dan rahasia 48 negara Asia.', file: 'char-nara.glb', accent: '#b8762c', unlockCheck: () => true, unlockHint: 'Karakter pemandu sejak awal', questId: null },
  { id: 'merchant', label: 'Pedagang Rempah', role: 'Penjaga Bazar Asia', origin: 'Bazar Rempah', bio: 'Ahli perdagangan rempah dan mata uang lintas kawasan dari Nusantara hingga Jalur Sutra.', file: 'char-witness-0.glb', accent: '#285a7d', unlockCheck: st => Boolean(st.collectedRelics?.includes('west')), unlockHint: 'Pulihkan Pusaka Astrolab Rempah di Pulau India', questId: 'quest-3' },
  { id: 'captain', label: 'Nakhoda Pelabuhan', role: 'Pelaut Jalur Sutra', origin: 'Dermaga Nusantara', bio: 'Navigator kapal Phinisi yang hafal arus laut, arah angin monsun, dan rute pelayaran.', file: 'char-witness-1.glb', accent: '#5a4a78', unlockCheck: st => Boolean(st.collectedRelics?.includes('south')), unlockHint: 'Pulihkan Pusaka Mahkota Stupa di Pulau Indonesia', questId: 'quest-5' },
  { id: 'guardian', label: 'Penjaga Gerbang', role: 'Kesatria Gerbang Timur', origin: 'Tanjung Sakura', bio: 'Penjaga kehormatan gerbang Torii yang sigap menjaga ketertiban dan tradisi festival.', file: 'char-witness-2.glb', accent: '#99332b', unlockCheck: st => Boolean(st.collectedRelics?.includes('east')), unlockHint: 'Pulihkan Pusaka Cawan Teh Sakura di Pulau Jepang', questId: 'quest-4' },
  { id: 'curator', label: 'Kurator Observasi', role: 'Ahli Peta & Bintang', origin: 'Observatorium India', bio: 'Pengamat langit dan arsiparis peta kuno yang gemar berburu artefak bersejarah.', file: 'char-witness-3.glb', accent: '#3d6b47', unlockCheck: st => Boolean(st.collectedRelics?.includes('north')), unlockHint: 'Pulihkan Pusaka Lentera Naga di Pulau Tiongkok', questId: 'quest-1' },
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
  {
    id: 'caping',
    label: 'Caping Nusantara',
    hint: 'Jawab Kuis Budaya Nusantara (3 soal) di Nakhoda Bima atau temukan 5 Artefak',
    npcId: 'npc-harbor-captain',
    npcName: 'Nakhoda Bima · Pulau Indonesia',
    island: 'Pulau Indonesia (Selatan)',
    targetX: 7,
    targetZ: 88,
    unlockCheck: st => Boolean(st.accessoryQuizzes?.includes('caping') || (st.foundArtifacts?.length || 0) >= 5),
  },
  {
    id: 'sakura-hat',
    label: 'Topi Kasa Sakura',
    hint: 'Jawab Kuis Budaya Jepang (3 soal) di Sensei Hana atau selesaikan 1 Upacara Teh',
    npcId: 'npc-tea-master',
    npcName: 'Sensei Hana · Pulau Jepang',
    island: 'Pulau Jepang (Timur)',
    targetX: 68,
    targetZ: 12,
    unlockCheck: st => Boolean(st.accessoryQuizzes?.includes('sakura-hat') || (st.teaCeremonies?.length || 0) >= 1),
  },
  {
    id: 'gold-lantern',
    label: 'Lentera Pinggang Emas',
    hint: 'Jawab Kuis Jalur Sutra (3 soal) di Penjaga Tenzin atau nyalakan 5 Lentera Kuis',
    npcId: 'npc-north-keeper',
    npcName: 'Penjaga Angin Tenzin · Pulau Tiongkok',
    island: 'Pulau Tiongkok (Utara)',
    targetX: -36,
    targetZ: -88,
    unlockCheck: st => Boolean(st.accessoryQuizzes?.includes('gold-lantern') || (st.litLanterns?.length || 0) >= 5),
  },
  {
    id: 'curator-cape',
    label: 'Mantel Kurator Sapa Asia',
    hint: 'Jawab Kuis Rempah & Cakrawala (3 soal) di Astronom Farid atau amati 4 arah Teleskop',
    npcId: 'npc-astro-guide',
    npcName: 'Astronom Farid · Pulau India',
    island: 'Pulau India (Barat)',
    targetX: -110,
    targetZ: 14,
    unlockCheck: st => Boolean(st.accessoryQuizzes?.includes('curator-cape') || (st.telescopeSpots?.length || 0) >= 4 || (st.solvedCases?.length || 0) >= 3),
  },
];

export const AVATAR_GLIDERS = [
  { id: 'none', label: 'Tanpa Alat Terbang', hint: 'Lompat biasa tanpa melayang di udara', unlockCheck: () => true },
  { id: 'kite-glider', label: 'Payung Bangasa Terbang', hint: 'Payung kertas bambu Asia untuk melayang mulus (tahan Spasi di udara)', unlockCheck: () => true },
];

export function getUnlockedCharacters(state) {
  const safe = state || createEmptyMinigameState();
  return AVATAR_CHARACTERS.filter(item => item.unlockCheck(safe)).map(item => item.id);
}

export function getUnlockedAccessories(state) {
  const safe = state || createEmptyMinigameState();
  return AVATAR_ACCESSORIES.filter(item => item.unlockCheck(safe)).map(item => item.id);
}

export function getUnlockedGliders(state) {
  const safe = state || createEmptyMinigameState();
  return AVATAR_GLIDERS.filter(item => item.unlockCheck(safe)).map(item => item.id);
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
  'super-low': {
    label: 'Super Rendah (Android)',
    renderScale: 0.55,
    shadowQuality: 'off',
    detailDensity: 0,
    viewDistance: 100,
    backCull: true,
    snowAmount: 0,
    fpsCap: 30,
  },
  low: {
    label: 'Rendah (Hemat)',
    renderScale: 0.75,
    shadowQuality: 'off',
    detailDensity: 0.4,
    viewDistance: 150,
    backCull: true,
    snowAmount: 0.5,
    fpsCap: 60,
  },
  medium: {
    label: 'Sedang',
    renderScale: 'auto',
    shadowQuality: 'medium',
    detailDensity: 0.7,
    viewDistance: 240,
    backCull: true,
    snowAmount: 0.85,
    fpsCap: 60,
  },
  high: {
    label: 'Tinggi',
    renderScale: 1.5,
    shadowQuality: 'high',
    detailDensity: 0.9,
    viewDistance: 360,
    backCull: true,
    snowAmount: 0.95,
    fpsCap: 60,
  },
  ultra: {
    label: 'Ultra Maksimal',
    renderScale: 2.0,
    shadowQuality: 'ultra',
    detailDensity: 1.0,
    viewDistance: 520,
    backCull: true,
    snowAmount: 1.0,
    fpsCap: 60,
  },
};

const GRAPHICS_SCHEMA_VERSION = 2;

export function classifyHardwareGraphicsTier({
  rendererName = '',
  cores = 4,
  memoryGb = 8,
  isMobile = false,
} = {}) {
  const gpu = String(rendererName || '').toLowerCase();
  if (/swiftshader|llvmpipe|software|basic render|mesa offscreen|angle.*warp/.test(gpu)) {
    return { preset: 'low', fpsCap: 30, reason: 'Software renderer terdeteksi' };
  }
  if (isMobile && (memoryGb <= 3 || cores <= 2)) {
    return { preset: 'super-low', fpsCap: 30, reason: 'Perangkat mobile RAM/CPU terbatas' };
  }
  if (isMobile && (memoryGb <= 4 || cores <= 4)) {
    return { preset: 'low', fpsCap: 30, reason: 'Perangkat mobile hemat daya' };
  }
  if (/rtx\s*[2-9]\d{3}|gtx\s*(10[6-8]0|16[5-6]\d|9[78]0)|radeon\s*rx\s*[5-9]\d{2,3}|apple\s*m[1-9]|quadro|arc\s*a[5-9]/.test(gpu)) {
    return { preset: 'high', fpsCap: 60, reason: 'GPU performa tinggi terdeteksi' };
  }
  if (/intel|uhd|iris|hd graphics|vega|radeon\(tm\) graphics|mali|adreno|powervr/.test(gpu) || isMobile || cores <= 4 || memoryGb <= 4) {
    return { preset: 'medium', fpsCap: isMobile ? 30 : 60, reason: 'GPU terintegrasi terdeteksi' };
  }
  return { preset: 'medium', fpsCap: 60, reason: 'Preset seimbang default' };
}

export function detectDeviceGraphicsPreset(gl = null) {
  let rendererName = '';
  try {
    const ctx = gl || (typeof document !== 'undefined'
      ? document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl')
      : null);
    if (ctx) {
      const dbg = ctx.getExtension?.('WEBGL_debug_renderer_info');
      rendererName = dbg ? String(ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : String(ctx.getParameter(ctx.RENDERER) || '');
    }
  } catch {
    rendererName = '';
  }
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const cores = Number(nav.hardwareConcurrency) || 4;
  const memoryGb = Number(nav.deviceMemory) || 8;
  const isMobile = /android|iphone|ipad|ipod|mobile/i.test(String(nav.userAgent || ''));
  return {
    ...classifyHardwareGraphicsTier({ rendererName, cores, memoryGb, isMobile }),
    rendererName,
    cores,
    memoryGb,
    isMobile,
  };
}

export function stepDownGraphicsPreset(currentGfx) {
  const order = ['ultra', 'high', 'medium', 'low', 'super-low'];
  const idx = order.indexOf(currentGfx?.preset || 'medium');
  if (idx < 0 || idx >= order.length - 1) return null;
  const nextPreset = order[idx + 1];
  return {
    version: GRAPHICS_SCHEMA_VERSION,
    preset: nextPreset,
    ...GRAPHICS_PRESETS[nextPreset],
    userCustomized: false,
  };
}

export function createDefaultGraphicsSettings() {
  return { version: GRAPHICS_SCHEMA_VERSION, preset: 'medium', ...GRAPHICS_PRESETS.medium, userCustomized: false };
}

export const CAMERA_SENSITIVITY_MIN = 0.25;
export const CAMERA_SENSITIVITY_MAX = 2.5;

export function clampCameraSensitivity(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1.0;
  return Math.round(Math.max(CAMERA_SENSITIVITY_MIN, Math.min(CAMERA_SENSITIVITY_MAX, n)) * 100) / 100;
}

export function computeCameraOrbitDelta(dx, dy, { sensitivity = 1.0, invertY = false } = {}) {
  const sens = clampCameraSensitivity(sensitivity);
  const safeDx = Math.max(-220, Math.min(220, Number(dx) || 0));
  const safeDy = Math.max(-220, Math.min(220, Number(dy) || 0));
  const ySign = invertY ? -1 : 1;
  return {
    dYaw: -safeDx * 0.0065 * sens,
    dPitch: safeDy * 0.004 * sens * ySign,
  };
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
    readLandmarks: [],
    accessoryQuizzes: [],
    claimedAchievements: [],
    claimedQuests: [],
    catapultLaunches: 0,
    hasSwum: false,
    satOnChair: false,
    switchedCharacter: false,
    indiaQuizPassed: false,
    courierBriefed: false,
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
    equippedGlider: 'kite-glider',
    photoFilter: 'normal',
    musicEnabled: true,
    musicVolume: 0.5,
    musicTrack: 0,
    musicOrder: 'order',
    sfxVolume: 1.0,
    voiceEnabled: true,
    voiceLang: 'id',
    cameraSensitivity: 1.0,
    invertY: false,
    festivalSeals: {
      center: { lit: false, stars: 0 },
      east: { lit: false, stars: 0 },
      west: { lit: false, stars: 0 },
      north: { lit: false, stars: 0 },
      south: { lit: false, stars: 0 },
    },
    collectedLetters: [],
    collectedRelics: [],
    gliderGifted: false,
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
  base.readLandmarks = uniqueStringList(raw.readLandmarks, 24);
  base.accessoryQuizzes = uniqueStringList(raw.accessoryQuizzes, 12);
  base.claimedAchievements = uniqueStringList(raw.claimedAchievements, 32);
  base.claimedQuests = uniqueStringList(raw.claimedQuests, 24);
  const cat = Number(raw.catapultLaunches);
  if (Number.isFinite(cat) && cat > 0) base.catapultLaunches = Math.round(cat);
  if (typeof raw.hasSwum === 'boolean') base.hasSwum = raw.hasSwum;
  if (typeof raw.satOnChair === 'boolean') base.satOnChair = raw.satOnChair;
  if (typeof raw.switchedCharacter === 'boolean') base.switchedCharacter = raw.switchedCharacter;
  if (typeof raw.indiaQuizPassed === 'boolean') base.indiaQuizPassed = raw.indiaQuizPassed;
  if (typeof raw.courierBriefed === 'boolean') base.courierBriefed = raw.courierBriefed;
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
  if (raw.equippedAccessory === 'kite-glider') {
    base.equippedAccessory = 'none';
    base.equippedGlider = 'kite-glider';
  } else if (AVATAR_ACCESSORIES.some(a => a.id === raw.equippedAccessory)) {
    base.equippedAccessory = raw.equippedAccessory;
  }
  if (AVATAR_GLIDERS.some(g => g.id === raw.equippedGlider)) {
    base.equippedGlider = raw.equippedGlider;
  }
  if (Object.hasOwn(PHOTO_FILTERS, raw.photoFilter)) base.photoFilter = raw.photoFilter;
  if (typeof raw.musicEnabled === 'boolean') base.musicEnabled = raw.musicEnabled;
  if (typeof raw.voiceEnabled === 'boolean') base.voiceEnabled = raw.voiceEnabled;
  if (raw.voiceLang === 'en' || raw.voiceLang === 'id') base.voiceLang = raw.voiceLang;
  const mv = Number(raw.musicVolume);
  if (Number.isFinite(mv)) base.musicVolume = Math.max(0, Math.min(1, mv));
  const mt = Number(raw.musicTrack);
  if (Number.isInteger(mt) && mt >= 0 && mt < 12) base.musicTrack = mt;
  if (['order', 'shuffle', 'repeat'].includes(raw.musicOrder)) base.musicOrder = raw.musicOrder;
  const sv = Number(raw.sfxVolume);
  if (Number.isFinite(sv)) base.sfxVolume = Math.max(0, Math.min(1, sv));
  if (raw.cameraSensitivity != null) base.cameraSensitivity = clampCameraSensitivity(raw.cameraSensitivity);
  if (typeof raw.invertY === 'boolean') base.invertY = raw.invertY;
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
  base.collectedRelics = uniqueStringList(raw.collectedRelics, 6).filter(id => ['north', 'east', 'west', 'south'].includes(id));
  if (typeof raw.gliderGifted === 'boolean') base.gliderGifted = raw.gliderGifted;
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
  else { const rs = Number(g.renderScale); if (Number.isFinite(rs)) base.graphics.renderScale = Math.max(0.5, Math.min(2.0, rs)); }
  if (['off', 'medium', 'high', 'ultra'].includes(g.shadowQuality)) base.graphics.shadowQuality = g.shadowQuality;
  const dd = Number(g.detailDensity);
  if (Number.isFinite(dd)) base.graphics.detailDensity = Math.max(0, Math.min(1.0, dd));
  const vd = Number(g.viewDistance);
  if (Number.isFinite(vd)) base.graphics.viewDistance = Math.max(90, Math.min(560, vd));
  base.graphics.backCull = true;
  const sa = Number(g.snowAmount);
  if (Number.isFinite(sa)) base.graphics.snowAmount = Math.max(0, Math.min(1.0, sa));
  if (g.fpsCap === 30 || g.fpsCap === 60) base.graphics.fpsCap = g.fpsCap;
  if (typeof g.userCustomized === 'boolean') base.graphics.userCustomized = g.userCustomized;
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

export function resetMinigameMissionsOnly(userId, currentState = null) {
  const prev = currentState ? normalizeMinigameState(currentState) : loadMinigameState(userId);
  const fresh = createEmptyMinigameState();
  const next = {
    ...fresh,
    // Keep achievements, museum artifacts, XP, exploration badges, avatar & settings intact
    totalXp: prev.totalXp,
    medals: prev.medals,
    foundArtifacts: prev.foundArtifacts,
    accessoryQuizzes: prev.accessoryQuizzes,
    claimedAchievements: prev.claimedAchievements,
    visitedHouses: prev.visitedHouses,
    readLandmarks: prev.readLandmarks,
    hasSwum: prev.hasSwum,
    satOnChair: prev.satOnChair,
    switchedCharacter: prev.switchedCharacter,
    toyboxTouched: prev.toyboxTouched,
    dailyClaimed: prev.dailyClaimed,
    lanternBestTime: prev.lanternBestTime,
    sparkBestCombo: prev.sparkBestCombo,
    detectiveSolved: prev.detectiveSolved,
    detectiveExpertSolved: prev.detectiveExpertSolved,
    avatarCharacter: prev.avatarCharacter,
    avatarTone: prev.avatarTone,
    equippedAccessory: prev.equippedAccessory,
    equippedGlider: prev.equippedGlider,
    weatherMode: prev.weatherMode,
    snowEnabled: prev.snowEnabled,
    photoFilter: prev.photoFilter,
    musicEnabled: prev.musicEnabled,
    musicVolume: prev.musicVolume,
    musicTrack: prev.musicTrack,
    musicOrder: prev.musicOrder,
    sfxVolume: prev.sfxVolume,
    voiceEnabled: prev.voiceEnabled,
    voiceLang: prev.voiceLang,
    cameraSensitivity: prev.cameraSensitivity,
    invertY: prev.invertY,
    graphics: prev.graphics,
  };
  return saveMinigameState(userId, next);
}

export function resetMinigameFull(userId, currentState = null) {
  const prev = currentState ? normalizeMinigameState(currentState) : loadMinigameState(userId);
  const fresh = createEmptyMinigameState();
  const next = {
    ...fresh,
    // Keep only device/player preferences (graphics, audio, camera, language)
    musicEnabled: prev.musicEnabled,
    musicVolume: prev.musicVolume,
    musicTrack: prev.musicTrack,
    musicOrder: prev.musicOrder,
    sfxVolume: prev.sfxVolume,
    voiceEnabled: prev.voiceEnabled,
    voiceLang: prev.voiceLang,
    cameraSensitivity: prev.cameraSensitivity,
    invertY: prev.invertY,
    graphics: prev.graphics,
  };
  return saveMinigameState(userId, next);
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
