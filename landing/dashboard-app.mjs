import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import {
  changeLocalPassword,
  getCurrentUser,
  loadUserExpedition,
  logout,
  saveUserExpedition,
  updateCurrentUserProfile,
} from './auth.mjs';
import { mountAtlas2D } from './atlas-2d.mjs';
import { isMobileDevice, watchMobileDevice } from './mobile-guard.mjs';
import { countrySlug } from './profile/slug.mjs';
import { createLearningRooms } from './dashboard-learning.mjs';
import { createDashboardActivity } from './dashboard-activity.mjs';
import { createCountryStarter } from './dashboard-country-starter.mjs';
import { createDashboardJournal } from './dashboard-journal-view.mjs';
import { createDashboardBasics } from './dashboard-basics.mjs';
import { createDashboardQuest, getQuestBonusXp, getQuestConqueredIds, resetQuestState } from './dashboard-quest.mjs';
import { createNaraDashboardTour } from './dashboard-tour.mjs';

const STAGES = [
  { id: 'listen', num: 1, short: 'Dengar', label: 'Dengar & Tangkap', deskObject: 'journal', deskLabel: 'Fokus 3D · Jurnal Ekspedisi', xp: 20, key: 'journal' },
  { id: 'build', num: 2, short: 'Susun', label: 'Susun Frasa', deskObject: 'journal', deskLabel: 'Fokus 3D · Jurnal & Pensil', xp: 25, key: 'training' },
  { id: 'dialogue', num: 3, short: 'Dialog', label: 'Simulasi Dialog', deskObject: 'mission', deskLabel: 'Fokus 3D · Peta & Warga Lokal', xp: 20, key: 'dialogue' },
  { id: 'route', num: 4, short: 'Rute 3D', label: 'Navigasi Rute 3D', deskObject: 'mission', deskLabel: 'Fokus 3D · Peta Misi 3D', xp: 35, key: 'mission' },
  { id: 'stamp', num: 5, short: 'Cap', label: 'Cap Paspor 3D', deskObject: 'passport', deskLabel: 'Fokus 3D · Paspor & Stempel Kayu', xp: 0, key: 'stamped' },
];

const REGIONS = ['Semua', 'Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];
const XP_VALUES = { journal: 20, training: 25, dialogue: 20, mission: 35 };

const SPEAKER_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;

const FEATURED_LAB = {
  JPN: {
    id: 'JPN',
    name: 'Jepang',
    region: 'Asia Timur',
    city: 'Asakusa, Tokyo',
    coords: [138.4, 36.2],
    pinOffset: [26, 10],
    photo: '/landing/profile/asakusa.jpg',
    script: 'すみません',
    reading: 'Sumimasen',
    meaning: 'Permisi / Maaf',
    lang: 'ja-JP',
    etiquette: 'Ucapkan sumimasen sebelum bertanya arah atau menarik perhatian penjaga toko agar percakapan terasa sopan.',
  },
  IDN: {
    id: 'IDN',
    name: 'Indonesia',
    region: 'Asia Tenggara',
    city: 'Borobudur & Yogyakarta',
    coords: [113.9, -2.5],
    pinOffset: [22, 16],
    photo: '/landing/profile/photos/IDN/borobudur.webp',
    script: 'Selamat pagi',
    reading: 'Se-la-mat pa-gi',
    meaning: 'Sapaan hangat pagi hari',
    lang: 'id-ID',
    etiquette: 'Awali pertanyaan dengan sapaan waktu dan senyum hangat sebelum meminta bantuan kepada warga setempat.',
  },
  KOR: {
    id: 'KOR',
    name: 'Korea Selatan',
    region: 'Asia Timur',
    city: 'Gyeongbokgung, Seoul',
    coords: [127.8, 36.4],
    pinOffset: [-34, -18],
    photo: '/landing/profile/photos/KOR/gyeonghoeru.webp',
    script: '감사합니다',
    reading: 'Gamsahamnida',
    meaning: 'Terima kasih (formal)',
    lang: 'ko-KR',
    etiquette: 'Ucapkan gamsahamnida sambil sedikit membungkuk setelah dibantu pemandu atau menerima sesuatu.',
  },
  SGP: {
    id: 'SGP',
    name: 'Singapura',
    region: 'Asia Tenggara',
    city: 'Botanic Gardens & Maxwell',
    coords: [103.8, 1.35],
    pinOffset: [-22, -12],
    photo: '/landing/profile/photos/SGP/botanic-gardens.webp',
    script: 'Terima kasih',
    reading: 'Te-ri-ma ka-sih',
    meaning: 'Terima kasih (Melayu)',
    lang: 'ms-MY',
    etiquette: 'Di pusat jajanan hawker, biasakan mengembalikan baki ke rak pengembalian selesai makan.',
  },
  TUR: {
    id: 'TUR',
    name: 'Turki',
    region: 'Asia Barat',
    city: 'Istanbul & Selat Bosporus',
    coords: [35.2, 39.0],
    pinOffset: [0, -10],
    photo: '/landing/profile/photos/TUR/feri-kadikoy.webp',
    script: 'Merhaba',
    reading: 'Mer-ha-ba',
    meaning: 'Halo / Salam',
    lang: 'tr-TR',
    etiquette: 'Menyapa pedagang di Kapalicarsi dengan Merhaba dan senyum membuka obrolan ramah di Istanbul.',
  },
  JOR: {
    id: 'JOR',
    name: 'Yordania',
    region: 'Asia Barat',
    city: 'Petra & Siq',
    coords: [36.5, 31.2],
    pinOffset: [-4, 14],
    photo: '/landing/profile/photos/JOR/al-khazneh.webp',
    script: 'أهلاً وسهلاً',
    reading: 'Ahlan wa sahlan',
    meaning: 'Selamat datang hangat',
    lang: 'ar-SA',
    etiquette: 'Keramahan tuan rumah dijunjung tinggi di Yordania; menerima secangkir teh mint atau kopi kapulaga adalah tanda hormat.',
  },
};

function getExplorerRank(totalXp, stampedCount) {
  if (stampedCount >= 3 || totalXp >= 300) return { title: 'Duta Budaya Asia', level: 4, nextXp: 300 };
  if (totalXp >= 150) return { title: 'Navigator Asia', level: 3, nextXp: 300 };
  if (totalXp >= 50) return { title: 'Penjelajah Kawasan', level: 2, nextXp: 150 };
  return { title: 'Perintis Asia', level: 1, nextXp: 50 };
}

const FALLBACK_CATALOG = Object.values(FEATURED_LAB);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function normalizeProgress(raw) {
  const result = {};
  for (const country of expeditionCountries) {
    const entry = raw?.[country.id] || {};
    result[country.id] = {
      journal: Boolean(entry.journal),
      training: Boolean(entry.training),
      dialogue: Boolean(entry.dialogue),
      mission: Boolean(entry.mission),
      missionStep: entry.mission ? 2 : Math.max(0, Math.min(2, Number(entry.missionStep) || 0)),
      stamped: Boolean(entry.stamped),
    };
  }
  return result;
}

function countCountryDone(entry) {
  return Number(entry.journal) + Number(entry.training) + Number(entry.dialogue) + Number(entry.mission);
}

function isCountryReadyToStamp(entry) {
  return Boolean(entry.journal && entry.training && entry.dialogue && entry.mission);
}

function computeTotalXp(progress) {
  let total = 0;
  for (const country of expeditionCountries) {
    const entry = progress[country.id];
    if (!entry) continue;
    if (entry.journal) total += XP_VALUES.journal;
    if (entry.training) total += XP_VALUES.training;
    if (entry.dialogue) total += XP_VALUES.dialogue;
    if (entry.mission) total += XP_VALUES.mission;
  }
  return total;
}

function firstUnfinishedStage(entry) {
  if (!entry.journal) return 'listen';
  if (!entry.training) return 'build';
  if (!entry.dialogue) return 'dialogue';
  if (!entry.mission) return 'route';
  return 'stamp';
}

function getCameraForStage(stageId, overview) {
  const isMobile = window.innerWidth <= 900;
  if (overview) {
    // Full centered sunlit oak desk showing Journal (left), Mission Map (center), Passport (right)
    return isMobile
      ? { pos: [0.25, 9.5, 8.4], look: [0.25, 0.06, 0.2] }
      : { pos: [0.28, 8.9, 8.0], look: [0.28, 0.06, 0.14] };
  }
  // Intimate top-down dive directly onto the clicked 3D object so pages fill the frame!
  if (stageId === 'listen' || stageId === 'build') {
    return isMobile
      ? { pos: [-3.12, 4.6, 2.2], look: [-3.12, 0.14, 0.04] }
      : { pos: [-3.12, 3.65, 1.38], look: [-3.12, 0.12, -0.02] };
  }
  if (stageId === 'dialogue' || stageId === 'route') {
    return isMobile
      ? { pos: [0.18, 4.6, 2.2], look: [0.18, 0.16, 0.04] }
      : { pos: [0.18, 3.55, 1.38], look: [0.18, 0.14, -0.06] };
  }
  return isMobile
    ? { pos: [3.82, 4.6, 2.2], look: [3.82, 0.18, 0.04] }
    : { pos: [3.82, 3.65, 1.48], look: [3.82, 0.18, 0.04] };
}

const AVATAR_TONES = {
  brass: { label: 'Emas', bg: '#eab354', ink: '#12261f' },
  emerald: { label: 'Zamrud', bg: '#2aa377', ink: '#ffffff' },
  terracotta: { label: 'Terakota', bg: '#d96c45', ink: '#ffffff' },
  ocean: { label: 'Samudra', bg: '#4b8cc7', ink: '#ffffff' },
};

const GUIDANCE_LABELS = {
  guided: 'Dipandu Nara',
  independent: 'Jelajah mandiri',
  undecided: 'Pilih nanti',
};

const DEFAULT_PREFS = {
  bio: '',
  avatarTone: 'brass',
  favoriteRegion: 'Asia Timur',
  dailyGoal: 2,
  showMapPins: true,
  showNaraGuide: true,
  guidance: null,
  theme: 'light', // 'light' | 'dark'
  deskLighting: 'day', // 'day' | 'studio'
  atlasSky: 'pagi', // 'pagi' | 'senja' | 'malam'
  startCleanView: false,
  defaultTab: 'atlas',
  audioRate: 0.94,
  autoSpeak: true,
  keyboardShortcuts: true,
};

function loadUserPrefs(userId) {
  const key = 'sapa-asia.dashboard.prefs.v1.' + (userId || 'guest');
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}') || {};
    return {
      ...DEFAULT_PREFS,
      ...raw,
      avatarTone: raw.avatarTone in AVATAR_TONES ? raw.avatarTone : DEFAULT_PREFS.avatarTone,
      dailyGoal: [1, 2, 3].includes(Number(raw.dailyGoal)) ? Number(raw.dailyGoal) : DEFAULT_PREFS.dailyGoal,
      theme: raw.theme === 'dark' ? 'dark' : 'light',
      deskLighting: raw.deskLighting === 'studio' ? 'studio' : 'day',
      atlasSky: ['pagi', 'senja', 'malam'].includes(raw.atlasSky) ? raw.atlasSky : 'pagi',
      guidance: Object.hasOwn(GUIDANCE_LABELS, raw.guidance) ? raw.guidance : null,
      defaultTab: ['atlas', 'desk', 'quest', 'calendar', 'coach'].includes(raw.defaultTab) ? raw.defaultTab : 'atlas',
      audioRate: [0.78, 0.94, 1.08].includes(Number(raw.audioRate)) ? Number(raw.audioRate) : 0.94,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function saveUserPrefs(userId, prefs) {
  const key = 'sapa-asia.dashboard.prefs.v1.' + (userId || 'guest');
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

function speakPhrase(text, lang, button = null, rate = 0.94) {
  if (!text) return;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang || 'id-ID';
      utter.rate = Number(rate) || 0.94;
      const voices = synth.getVoices?.() || [];
      const exact = utter.lang.toLowerCase();
      const base = exact.split('-')[0];
      const match = voices.find(v => v.lang?.toLowerCase() === exact)
        ?? voices.find(v => v.lang?.toLowerCase().startsWith(base + '-'))
        ?? voices.find(v => v.lang?.toLowerCase() === base);
      if (match) utter.voice = match;
      if (button) button.classList.add('is-speaking');
      utter.onend = () => button?.classList.remove('is-speaking');
      utter.onerror = () => button?.classList.remove('is-speaking');
      synth.speak(utter);
      window.setTimeout(() => button?.classList.remove('is-speaking'), 2800);
    } catch {
      button?.classList.remove('is-speaking');
    }
  }
}

function loadExtras(userId) {
  const key = 'sapa-asia.dashboard.extras.v1.' + (userId || 'guest');
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}') || {};
    return {
      savedPhrases: Array.isArray(raw.savedPhrases) ? raw.savedPhrases : [],
      masteredCards: Array.isArray(raw.masteredCards) ? raw.masteredCards : [],
      visitedCountries: Array.isArray(raw.visitedCountries) ? raw.visitedCountries : [],
      bestStreak: Number(raw.bestStreak) || 0,
      drillCorrect: Number(raw.drillCorrect) || 0,
    };
  } catch {
    return { savedPhrases: [], masteredCards: [], visitedCountries: [], bestStreak: 0, drillCorrect: 0 };
  }
}

function saveExtras(userId, extras) {
  const key = 'sapa-asia.dashboard.extras.v1.' + (userId || 'guest');
  try {
    localStorage.setItem(key, JSON.stringify(extras));
  } catch {
    // Ignore storage quota issues
  }
}

function bootDashboard() {
  const user = getCurrentUser();
  if (!user) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.replace(`/masuk?reason=auth&next=${next}`);
    return;
  }

  const appShell = document.getElementById('app-shell');
  const viewPanels = {
    calendar: document.getElementById('tab-calendar'),
    discover: document.getElementById('tab-discover'),
    basics: document.getElementById('tab-basics'),
    atlas: document.getElementById('view-atlas'),
    quest: document.getElementById('view-quest'),
    desk: document.getElementById('view-desk'),
    coach: document.getElementById('view-coach'),
  };

  // Topbar & Profile Drawer refs
  const profileTriggerBtn = document.getElementById('studio-profile-btn');
  const userAvatar = document.getElementById('studio-user-avatar');
  const userName = document.getElementById('studio-user-name');
  const topbarXpValue = document.getElementById('topbar-xp-value');
  const topbarXpFill = document.getElementById('topbar-xp-fill');
  const sidebarUserAvatar = document.getElementById('sidebar-user-avatar');
  const sidebarUserName = document.getElementById('sidebar-user-name');
  const sidebarUserRank = document.getElementById('sidebar-user-rank');
  const sidebarStreakChip = document.getElementById('sidebar-streak-chip');
  const sidebarXpFill = document.getElementById('sidebar-xp-fill');
  const sidebarXpLabel = document.getElementById('sidebar-xp-label');
  const sidebarCountriesLabel = document.getElementById('sidebar-countries-label');
  const sidebarMissionKicker = document.getElementById('sidebar-mission-kicker');
  const sidebarMissionTitle = document.getElementById('sidebar-mission-title');
  const sidebarMissionGo = document.getElementById('sidebar-mission-go');
  const sidebarOpenProfile = document.getElementById('sidebar-open-profile');
  const sidebarStartTour = document.getElementById('sidebar-start-tour');
  const navDeskCount = document.getElementById('nav-desk-count');
  const navQuestCount = document.getElementById('nav-quest-count');
  const globalSearchInput = document.getElementById('global-search-input');
  const globalSearchResults = document.getElementById('global-search-results');

  const profileBackdrop = document.getElementById('profile-drawer-backdrop');
  const profileDrawer = document.getElementById('profile-drawer');
  const profileDrawerHead = document.getElementById('profile-drawer-head');
  const profileDrawerBody = document.getElementById('profile-drawer-body');

  // Atlas 3D / Mobile 2D refs
  const atlasStage = document.getElementById('atlas-stage');
  const atlasCanvas = document.getElementById('atlas-canvas');
  const atlas2DCanvas = document.getElementById('atlas-2d-canvas');
  const atlas2DControls = document.getElementById('atlas-2d-controls');
  const atlas2DZoomIn = document.getElementById('atlas-2d-zoom-in');
  const atlas2DZoomOut = document.getElementById('atlas-2d-zoom-out');
  const atlas2DReset = document.getElementById('atlas-2d-reset');
  const navAtlasLabel = document.getElementById('nav-atlas-label');
  const atlasPinsLayer = document.getElementById('atlas-pins-layer');
  const atlasHoverTip = document.getElementById('atlas-hover-tip');
  const atlasRegionBar = document.getElementById('atlas-region-bar');
  const atlasRegionList = document.getElementById('atlas-region-list');
  const atlasSkyBar = document.getElementById('atlas-sky-bar');
  const inlineAtlas = window.matchMedia('(max-width: 900px)');
  const atlasNaraPill = document.getElementById('atlas-nara-pill');
  const atlasNaraKicker = document.getElementById('atlas-nara-kicker');
  const atlasNaraText = document.getElementById('atlas-nara-text');
  const atlasSurpriseBtn = document.getElementById('atlas-surprise-btn');
  const atlasResetZoom = document.getElementById('atlas-reset-zoom');
  const atlasInspector = document.getElementById('atlas-inspector');

  // Meja 3D refs
  const deskStudio = document.getElementById('desk-studio');
  const stageHost = document.getElementById('studio-desk-stage');
  const deskCanvas = document.getElementById('studio-desk-canvas');
  const countrySwitcher = document.getElementById('studio-country-switcher');
  const stepTrack = document.getElementById('studio-step-track');
  const stageObjectLabel = document.getElementById('stage-object-label');
  const overviewBtn = document.getElementById('studio-overview-btn');
  const destPhoto = document.getElementById('studio-dest-photo');
  const destBadge = document.getElementById('studio-dest-badge');
  const destCity = document.getElementById('studio-dest-city');
  const destProgress = document.getElementById('studio-dest-progress');
  const profileLink = document.getElementById('studio-profile-link');
  const coachBar = document.getElementById('studio-coach-bar');
  const coachKicker = document.getElementById('studio-coach-kicker');
  const coachText = document.getElementById('studio-coach-text');
  const stageBody = document.getElementById('studio-stage-body');
  const prevStageBtn = document.getElementById('studio-prev-stage');
  const nextStageBtn = document.getElementById('studio-next-stage');
  const shortcutHint = document.getElementById('studio-shortcut-hint');

  if (!appShell || !atlasStage || !atlasCanvas) return;

  let currentUser = { ...user };
  let displayName = currentUser.name || 'Penjelajah';
  const prefs = loadUserPrefs(currentUser.id);

  function syncUserIdentityChrome() {
    displayName = currentUser.name || 'Penjelajah';
    const tone = AVATAR_TONES[prefs.avatarTone] || AVATAR_TONES.brass;
    const initial = displayName.trim().charAt(0).toUpperCase() || 'N';
    if (userName) userName.textContent = displayName;
    if (userAvatar) {
      userAvatar.textContent = initial;
      userAvatar.style.background = tone.bg;
      userAvatar.style.color = tone.ink;
    }
    if (sidebarUserName) sidebarUserName.textContent = displayName;
    if (sidebarUserAvatar) {
      sidebarUserAvatar.textContent = initial;
      sidebarUserAvatar.style.background = tone.bg;
      sidebarUserAvatar.style.color = tone.ink;
    }
  }
  syncUserIdentityChrome();

  const progress = normalizeProgress(
    loadUserExpedition(currentUser.id, expeditionCountries.map(c => c.id)),
  );
  const extras = loadExtras(currentUser.id);
  const activity = createDashboardActivity({ userId: currentUser.id });
  const journeyViews = new Set(['atlas', 'calendar', 'discover', 'basics']);

  function readWorkspaceRoute() {
    const params = new URLSearchParams(window.location.search);
    const countryParam = params.get('negara')?.toUpperCase();
    const requestedCountry = /^[A-Z]{3}$/.test(countryParam ?? '') ? countryParam : null;
    const countryId = expeditionCountriesById.has(requestedCountry) ? requestedCountry : null;
    const requestedView = params.get('tab');
    const view = Object.hasOwn(viewPanels, requestedView) && viewPanels[requestedView]
      ? requestedView
      : (countryId ? 'desk' : requestedCountry ? 'atlas' : prefs.defaultTab);
    const stage = params.get('tahap');
    return {
      view,
      countryId: countryId ?? expeditionCountries[0].id,
      mapId: journeyViews.has(view) ? requestedCountry : null,
      stageId: view === 'desk' && STAGES.some(item => item.id === stage) ? stage : undefined,
    };
  }

  const initialRoute = readWorkspaceRoute();

  const state = {
    view: initialRoute.view,
    // Profile drawer state
    profileOpen: false,
    profileTab: 'passport', // 'passport' | 'prefs'
    editingIdentity: false,
    profileFeedback: null,
    passwordFeedback: null,
    confirmReset: false,
    // 48-country catalog & Atlas 3D state
    catalog: [],
    catalogStatus: 'loading',
    catalogById: new Map(),
    completeIds: new Set(Object.keys(FEATURED_LAB)),
    cardCache: new Map(),
    activeRegion: 'Semua',
    regionListOpen: false,
    selectedMapId: initialRoute.mapId,
    hoveredMapId: null,
    dispatchCollapsed: false,
    spotlightId: null,
    spotlightShuffled: false,
    // Meja 3D state (starts on full desk overview unless a deep stage link is passed or mobile 2D)
    countryId: initialRoute.countryId,
    stageId: initialRoute.stageId ?? firstUnfinishedStage(progress[initialRoute.countryId]),
    overview: !Boolean(initialRoute.stageId) && !isMobile2DMode(),
    deskPhase: (Boolean(initialRoute.stageId) || isMobile2DMode()) ? 'open' : 'desk',
    listenPick: {},
    buildTiles: {},
    buildFeedback: {},
    dialogueTurn: {},
    dialogueLog: {},
    dialogueHintOpen: {},
    dialogueReplaying: {},
    routeFeedback: {},
  };

  function persistProgress() { saveUserExpedition(currentUser.id, progress); }
  function persistExtras() { saveExtras(currentUser.id, extras); }
  function persistPrefs() { return saveUserPrefs(currentUser.id, prefs); }
  function recordLesson(event) {
    const result = activity.record(event);
    renderTopStats();
    return result;
  }
  function speak(text, lang, button = null) {
    speakPhrase(text, lang, button, prefs.audioRate);
  }
  function currentCountry() { return expeditionCountriesById.get(state.countryId) || expeditionCountries[0]; }
  function currentEntry() { return progress[state.countryId]; }
  function currentStageMeta() { return STAGES.find(s => s.id === state.stageId) || STAGES[0]; }
  function nextUnstampedCountry() {
    const others = expeditionCountries.filter(c => c.id !== state.countryId);
    return others.find(c => !progress[c.id]?.stamped) || others[0] || null;
  }
  function getSavedPhraseIds() {
    const set = new Set(extras.savedPhrases);
    for (const c of expeditionCountries) {
      if (progress[c.id]?.journal) set.add(c.id);
    }
    return [...set].filter(id => id in FEATURED_LAB || id in ASIA_FACTS);
  }

  // ================================================================
  // LIVE 3D ASIA CONTINENT MAP (DESKTOP) + 2D ASIA MAP (MOBILE)
  // ================================================================
  let world3D = null;
  let worldInitPromise = null;
  let atlas2D = null;
  let atlas2DInitPromise = null;
  let pinRafId = 0;
  let arrivalPlayed = false;

  function isMobile2DMode() {
    return isMobileDevice();
  }

  function destroyAtlas3D() {
    if (world3D) {
      world3D.destroy();
      world3D = null;
    }
    worldInitPromise = null;
  }

  function destroyDesk3D() {
    stopDeskLoop();
    if (deskView3D) {
      deskView3D.dispose?.();
      deskView3D = null;
    }
    deskInitPromise = null;
  }

  function syncMobile2DChrome() {
    const mobile = isMobile2DMode();
    document.documentElement.dataset.mobile2d = mobile ? 'true' : 'false';
    appShell.dataset.mobile2d = mobile ? 'true' : 'false';
    const label = mobile ? 'Atlas 2D' : 'Atlas 3D';
    if (navAtlasLabel) navAtlasLabel.textContent = label;
    if (state.view === 'atlas' && workspaceName) workspaceName.textContent = label;
    if (mobile) {
      destroyAtlas3D();
      destroyDesk3D();
      atlasCanvas.hidden = true;
      if (stageHost) {
        stageHost.hidden = true;
        stageHost.dataset.deskState = 'disabled-mobile';
      }
      if (deskCanvas) deskCanvas.hidden = true;
    } else {
      if (stageHost) stageHost.hidden = false;
      if (deskCanvas) deskCanvas.hidden = false;
    }
  }

  function syncAtlasModeLabel() {
    syncMobile2DChrome();
  }

  function renderAtlasPinsDom() {}
  function updatePinPositions() {}
  function stopPinLoop() {}
  function startPinLoop() {}

  async function ensureAtlas2D() {
    if (!atlas2DCanvas) return;
    destroyAtlas3D();
    atlasStage.dataset.atlasMode = '2d';
    atlasCanvas.hidden = true;
    atlas2DCanvas.hidden = false;
    if (atlas2DControls) atlas2DControls.hidden = false;
    syncAtlasModeLabel();

    if (atlas2D) {
      atlas2D.resize();
      atlas2D.setRegion(state.activeRegion);
      atlas2D.setActiveCountry(state.selectedMapId);
      atlas2D.focusCountry(state.selectedMapId);
      atlasStage.dataset.atlasState = 'ready';
      renderAtlasHud();
      return;
    }
    if (atlas2DInitPromise) return atlas2DInitPromise;
    atlasStage.dataset.atlasState = 'loading';
    atlas2DInitPromise = (async () => {
      try {
        atlas2D = await mountAtlas2D(atlas2DCanvas, {
          getCountryMeta: id => state.catalogById.get(id) || FEATURED_LAB[id] || null,
          onSelect: id => void selectMapCountry(id),
          onViewChange: () => renderAtlasHud(),
        });
        atlas2D.resize();
        atlasStage.dataset.atlasState = 'ready';
        atlas2D.setRegion(state.activeRegion);
        if (state.selectedMapId) {
          atlas2D.setActiveCountry(state.selectedMapId);
          atlas2D.focusCountry(state.selectedMapId);
        }
        renderAtlasHud();
      } catch {
        atlasStage.dataset.atlasState = 'poster';
        renderAtlasHud();
      }
    })();
    return atlas2DInitPromise;
  }

  async function ensureAtlas3D() {
    syncAtlasModeLabel();
    if (isMobile2DMode()) {
      return ensureAtlas2D();
    }
    atlasStage.dataset.atlasMode = '3d';
    atlasCanvas.hidden = false;
    if (atlas2DCanvas) atlas2DCanvas.hidden = true;
    if (atlas2DControls) atlas2DControls.hidden = true;

    if (world3D) {
      world3D.resize();
      world3D.setProgress(1);
      world3D.setActiveCountry(state.selectedMapId);
      world3D.focusCountry(state.selectedMapId);
      atlasStage.dataset.atlasState = 'ready';
      renderAtlasHud();
      updatePinPositions();
      startPinLoop();
      return;
    }
    if (worldInitPromise) return worldInitPromise;
    worldInitPromise = (async () => {
      try {
        const { mountWorld } = await import('./world-scene.mjs');
        if (isMobile2DMode()) return;
        world3D = await mountWorld(atlasCanvas, {
          mutePlane: true,
          interactiveOrbit: true,
          holidaySanta: true,
          onOrbitChange: () => renderAtlasHud(),
        });
        if (isMobile2DMode()) {
          destroyAtlas3D();
          return;
        }
        world3D.resize();
        world3D.setSkyMood?.(prefs.atlasSky || 'pagi', true);
        world3D.setConqueredCountries?.(getQuestConqueredIds(currentUser.id));
        atlasStage.dataset.atlasState = 'ready';
        renderAtlasHud();

        // Smooth cinematic arrival glide into full 3D Asia view
        if (!arrivalPlayed && !motion.matches && !state.selectedMapId) {
          arrivalPlayed = true;
          const start = performance.now();
          const duration = 850;
          await new Promise(resolve => {
            function glide(now) {
              const t = Math.min(1, (now - start) / duration);
              const eased = 1 - (1 - t) ** 3;
              world3D.setProgress(0.84 + 0.16 * eased);
              updatePinPositions();
              if (t < 1 && state.view === 'atlas' && !state.selectedMapId && !isMobile2DMode()) {
                requestAnimationFrame(glide);
              } else {
                world3D.setProgress(1);
                resolve();
              }
            }
            requestAnimationFrame(glide);
          });
        } else {
          world3D.setProgress(1);
        }

        await world3D.countriesReady;
        if (state.selectedMapId) {
          world3D.setActiveCountry(state.selectedMapId);
          world3D.focusCountry(state.selectedMapId);
        }
        updatePinPositions();
        startPinLoop();
      } catch {
        atlasStage.dataset.atlasState = 'poster';
      }
    })();
    return worldInitPromise;
  }

  new ResizeObserver(() => {
    if (state.view !== 'atlas') return;
    if (isMobile2DMode()) {
      atlas2D?.resize();
    } else if (world3D) {
      world3D.resize();
      world3D.setProgress(1);
    }
  }).observe(atlasStage);

  let mapPress = null;
  atlasCanvas.addEventListener('pointerdown', event => {
    mapPress = event.isPrimary && event.button === 0
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  });

  atlasCanvas.addEventListener('pointermove', event => {
    if (mapPress?.id === event.pointerId && Math.hypot(event.clientX - mapPress.x, event.clientY - mapPress.y) > 8) {
      mapPress = null;
    }
    if (event.pointerType === 'touch') return;
    if (!world3D || state.view !== 'atlas') return;
    if (atlasCanvas.classList.contains('is-dragging')) {
      if (atlasHoverTip) atlasHoverTip.hidden = true;
      return;
    }
    const holidayHit = world3D.pickHolidaySanta?.(event.clientX, event.clientY);
    if (holidayHit) {
      state.hoveredMapId = null;
      atlasCanvas.classList.add('is-hovering');
      world3D.setActiveCountry(state.selectedMapId || null);
      if (atlasHoverTip) {
        atlasHoverTip.textContent = holidayHit === 'gift'
          ? 'Hadiah Natal 3D · Klik untuk buka fakta Natal Asia'
          : 'Kereta Santa 3D · Klik untuk fakta Natal Asia';
        atlasHoverTip.style.left = `${event.clientX}px`;
        atlasHoverTip.style.top = `${event.clientY}px`;
        atlasHoverTip.hidden = false;
      }
      return;
    }
    const hitId = world3D.pickCountry(event.clientX, event.clientY);
    state.hoveredMapId = hitId;
    atlasCanvas.classList.toggle('is-hovering', Boolean(hitId));
    world3D.setActiveCountry(hitId || state.selectedMapId || null);

    if (hitId && atlasHoverTip) {
      const c = state.catalogById.get(hitId);
      atlasHoverTip.textContent = c ? `${c.name} · ${c.region}` : hitId;
      atlasHoverTip.style.left = `${event.clientX}px`;
      atlasHoverTip.style.top = `${event.clientY}px`;
      atlasHoverTip.hidden = false;
    } else if (atlasHoverTip) {
      atlasHoverTip.hidden = true;
    }
  });

  atlasInspector?.addEventListener('pointerenter', () => {
    if (atlasHoverTip) atlasHoverTip.hidden = true;
  });

  atlasCanvas.addEventListener('pointerleave', () => {
    state.hoveredMapId = null;
    atlasCanvas.classList.remove('is-hovering');
    if (atlasHoverTip) atlasHoverTip.hidden = true;
    world3D?.setActiveCountry(state.selectedMapId || null);
  });

  atlasCanvas.addEventListener('pointercancel', event => {
    if (mapPress?.id === event.pointerId) mapPress = null;
  });
  atlasCanvas.addEventListener('pointerup', event => {
    if (mapPress?.id !== event.pointerId) return;
    const press = mapPress;
    mapPress = null;
    if (!world3D || state.view !== 'atlas' ||
        Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8 ||
        document.elementFromPoint(event.clientX, event.clientY) !== atlasCanvas) return;
    if (world3D.pickHolidaySanta?.(event.clientX, event.clientY)) {
      if (atlasHoverTip) atlasHoverTip.hidden = true;
      window.__sapaOpenHolidayCard?.();
      return;
    }
    const hitId = world3D.pickCountry(event.clientX, event.clientY);
    if (hitId) {
      void selectMapCountry(hitId);
    } else if (state.selectedMapId) {
      void selectMapCountry(null);
    }
  });

  async function selectMapCountry(countryId) {
    if (countryId) window.__sapaCloseHolidayCard?.();
    state.selectedMapId = countryId || null;
    state.regionListOpen = false;
    const changedMission = expeditionCountriesById.has(countryId) && countryId !== state.countryId;
    if (changedMission) {
      state.countryId = countryId;
      state.stageId = firstUnfinishedStage(progress[countryId]);
      state.overview = false;
    }
    if (atlasHoverTip) atlasHoverTip.hidden = true;
    if (state.view !== 'atlas') setView('atlas', { focus: true });
    else writeWorkspaceRoute('replaceState');
    world3D?.setActiveCountry(state.selectedMapId);
    world3D?.focusCountry(state.selectedMapId);
    atlas2D?.setActiveCountry(state.selectedMapId);
    atlas2D?.focusCountry(state.selectedMapId);
    renderAtlasHud();
    updatePinPositions();
    if (!state.selectedMapId) startPinLoop();
    await renderAtlasInspector();
  }

  window.__sapaSelectCountry = id => void selectMapCountry(id);
  window.__sapaProjectSanta3D = () => world3D?.projectHolidaySanta?.() ?? null;

  watchMobileDevice(() => {
    syncMobile2DChrome();
    if (state.view === 'atlas') void ensureAtlas3D();
    else if (state.view === 'desk') void ensureDesk3D();
    renderAtlasHud();
    if (state.profileOpen) renderProfileDrawer();
  });

  atlas2DZoomIn?.addEventListener('click', () => atlas2D?.zoomIn());
  atlas2DZoomOut?.addEventListener('click', () => atlas2D?.zoomOut());
  atlas2DReset?.addEventListener('click', () => {
    atlas2D?.resetView();
    if (state.selectedMapId) void selectMapCountry(null);
    else renderAtlasHud();
  });

  function getSpotlightPool() {
    if (state.catalog.length) return state.catalog.map(c => c.id).filter(id => ASIA_FACTS[id]);
    return Object.keys(ASIA_FACTS);
  }

  function pickDailySpotlightId() {
    const pool = getSpotlightPool();
    if (!pool.length) return 'JPN';
    const d = new Date();
    const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return pool[seed % pool.length];
  }

  function pickRandomCountryId(excludeId = '', preferUnvisited = false) {
    const pool = getSpotlightPool();
    if (!pool.length) return 'JPN';
    let candidates = pool.filter(id => id !== excludeId);
    if (preferUnvisited) {
      const unvisited = candidates.filter(id => !extras.visitedCountries.includes(id));
      if (unvisited.length) candidates = unvisited;
    }
    if (!candidates.length) candidates = pool;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function applyDashboardTheme(theme, { persist = true } = {}) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    prefs.theme = nextTheme;
    if (nextTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (persist) persistPrefs();
  }

  applyDashboardTheme(prefs.theme || 'light', { persist: false });

  function applyAtlasSky(mood, { instant = false, persist = true } = {}) {
    const nextMood = mood === 'malam' ? 'malam' : 'pagi';
    prefs.atlasSky = nextMood;
    if (atlasStage) atlasStage.dataset.sky = nextMood;
    atlasSkyBar?.querySelectorAll('[data-sky-mood]').forEach(btn => {
      const active = btn.dataset.skyMood === nextMood;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    world3D?.setSkyMood?.(nextMood, instant);
    if (persist) persistPrefs();
  }

  atlasSkyBar?.querySelectorAll('[data-sky-mood]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyAtlasSky(btn.dataset.skyMood, { instant: false, persist: true });
    });
  });

  applyAtlasSky(prefs.atlasSky || 'pagi', { instant: true, persist: false });

  atlasSurpriseBtn?.addEventListener('click', () => {
    const targetId = pickRandomCountryId(state.selectedMapId || state.spotlightId || '', true);
    state.spotlightId = targetId;
    state.spotlightShuffled = true;
    void selectMapCountry(targetId);
  });

  atlasResetZoom?.addEventListener('click', () => {
    if (isMobile2DMode()) {
      atlas2D?.resetView();
    } else {
      world3D?.resetOrbit(false);
    }
    if (state.selectedMapId) {
      void selectMapCountry(null);
    } else {
      renderAtlasHud();
    }
  });

  function syncSlidingThumb(container, activeEl, thumbClass, instant = false) {
    if (!container || !activeEl) return;
    let thumb = container.querySelector(`.${thumbClass}`);
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = thumbClass;
      thumb.setAttribute('aria-hidden', 'true');
      container.prepend(thumb);
    }
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    if (width < 1) return;
    if (instant || motion.matches) {
      thumb.style.transition = 'none';
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translate3d(${left}px, 0, 0)`;
      thumb.classList.add('is-ready');
      void thumb.offsetWidth;
      thumb.style.transition = '';
    } else {
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translate3d(${left}px, 0, 0)`;
      thumb.classList.add('is-ready');
    }
  }

  let regionBarBuilt = false;
  let regionThumbInited = false;
  function syncRegionBarThumb(instant = false) {
    const activeBtn = atlasRegionBar?.querySelector('.region-pill.is-active');
    if (!activeBtn) return;
    syncSlidingThumb(atlasRegionBar, activeBtn, 'region-pill-thumb', instant || !regionThumbInited);
    regionThumbInited = true;
  }

  window.addEventListener('resize', () => {
    syncRegionBarThumb(true);
  });

  // ================================================================
  // ATLAS 3D HUD: REGION FILTER, NARA PILL & FLOATING INSPECTOR
  // ================================================================
  function renderAtlasHud() {
    renderAtlasPinsDom();
    const atlasReady = atlasStage.dataset.atlasState === 'ready';

    // Region Filter Bar (built once so the active pill thumb slides smoothly!)
    if (atlasRegionBar) {
      if (!regionBarBuilt) {
        regionBarBuilt = true;
        atlasRegionBar.innerHTML = REGIONS.map(reg => `
          <button type="button" class="region-pill" data-atlas-region="${escapeHtml(reg)}">
            ${escapeHtml(reg)}
          </button>
        `).join('');

        atlasRegionBar.querySelectorAll('[data-atlas-region]').forEach(btn => {
          btn.addEventListener('click', () => {
            const reg = btn.dataset.atlasRegion;
            if (reg === 'Semua') {
              state.activeRegion = 'Semua';
              state.regionListOpen = false;
              atlas2D?.setRegion('Semua');
              if (state.selectedMapId) {
                void selectMapCountry(null);
                return;
              }
            } else if (state.activeRegion === reg && state.regionListOpen) {
              state.regionListOpen = false;
            } else {
              state.activeRegion = reg;
              state.regionListOpen = true;
            }
            atlas2D?.setRegion(state.activeRegion);
            renderAtlasHud();
          });
        });
      }

      const totalCount = state.catalog.length || 48;
      atlasRegionBar.querySelectorAll('[data-atlas-region]').forEach(btn => {
        const reg = btn.dataset.atlasRegion;
        const active = state.activeRegion === reg;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        if (reg === 'Semua') btn.textContent = `Semua (${totalCount})`;
      });
      requestAnimationFrame(() => syncRegionBarThumb(false));
    }

    // Compact Region Country Popover
    if (atlasRegionList) {
      if (!state.regionListOpen) {
        atlasRegionList.hidden = true;
      } else {
        const items = state.catalog
          .filter(c => state.activeRegion === 'Semua' || c.region === state.activeRegion)
          .sort((a, b) => {
            const s = x => (expeditionCountriesById.has(x.id) ? 2 : 0) + (state.completeIds.has(x.id) ? 1 : 0);
            return (s(b) - s(a)) || a.name.localeCompare(b.name, 'id');
          });
        atlasRegionList.innerHTML = `
          <div class="region-list-head">
            <span>${escapeHtml(state.activeRegion)} · ${items.length} negara</span>
            <button type="button" class="region-list-close" id="close-region-list" aria-label="Tutup daftar">&#10005;</button>
          </div>
          ${items.map(c => `
            <button type="button" class="region-country-btn${state.selectedMapId === c.id ? ' is-selected' : ''}" data-pick-region-country="${c.id}">
              <span>${escapeHtml(c.name)}</span>
              <span style="display:inline-flex;gap:4px;">
                ${expeditionCountriesById.has(c.id) ? '<span class="tag tag--brass">Misi 3D</span>' : ''}
                ${state.completeIds.has(c.id) ? '<span class="tag tag--mint">Audio</span>' : ''}
              </span>
            </button>
          `).join('')}
        `;
        atlasRegionList.hidden = false;
        document.getElementById('close-region-list')?.addEventListener('click', () => {
          state.regionListOpen = false;
          renderAtlasHud();
        });
        atlasRegionList.querySelectorAll('[data-pick-region-country]').forEach(btn => {
          btn.addEventListener('click', () => void selectMapCountry(btn.dataset.pickRegionCountry));
        });
      }
    }

    // Bottom-left Contextual Nara Pill (respects prefs.showNaraGuide, always visible when zoomed/orbited so Reset Peta is reachable)
    const selCountry = state.selectedMapId ? state.catalogById.get(state.selectedMapId) : null;
    const is2D = isMobile2DMode();
    const orbitMoved = is2D ? Boolean(atlas2D?.isViewModified?.()) : Boolean(world3D?.isOrbitModified?.());
    const showGuide = prefs.showNaraGuide || atlasStage.dataset.atlasState === 'poster';
    if (atlasNaraPill) atlasNaraPill.hidden = !showGuide && !state.selectedMapId && !orbitMoved;
    if (atlasResetZoom) atlasResetZoom.hidden = !state.selectedMapId && !orbitMoved;
    if (atlasSurpriseBtn) {
      atlasSurpriseBtn.hidden = Boolean(state.selectedMapId) || orbitMoved || !atlasReady;
    }
    if (atlasNaraKicker && atlasNaraText) {
      const title = selCountry ? `${selCountry.name} · ${selCountry.region}` : (prefs.showNaraGuide ? 'Atlas bersama Nara' : 'Atlas Asia');
      let hint = 'Peta sedang dimuat. Kamu bisa mencari negara dari kolom pencarian.';
      if (atlasStage.dataset.atlasState === 'poster') {
        hint = is2D
          ? 'Peta 2D belum tersedia. Pilih negara lewat pencarian atau filter kawasan.'
          : 'Peta 3D belum tersedia. Pilih negara lewat pencarian atau filter kawasan.';
      } else if (atlasReady) {
        if (selCountry) {
          const selFact = ASIA_FACTS[selCountry.id];
          hint = prefs.showNaraGuide
            ? (selFact ? `Sapaan setempat: "${selFact.reading}" (${selFact.meaning}).` : 'Baca ringkasan negara ini, lalu coba satu tantangan.')
            : '';
        } else if (is2D) {
          hint = 'Ketuk negara di peta 2D atau coba tujuan acak.';
        } else {
          hint = 'Klik negara di peta, klik Kereta Santa 3D, atau coba tujuan acak.';
        }
      }
      if (atlasNaraKicker.textContent !== title) atlasNaraKicker.textContent = title;
      if (atlasNaraText.textContent !== hint) atlasNaraText.textContent = hint;
    }
  }

  const pendingCards = new Map();

  function getCountryCard(countryId) {
    if (state.cardCache.has(countryId)) return Promise.resolve(state.cardCache.get(countryId));
    if (pendingCards.has(countryId)) return pendingCards.get(countryId);
    const request = fetch(`/landing/profile/data/${countryId}.json`)
      .then(response => response.ok ? response.json() : null)
      .then(card => {
        if (card?.id !== countryId) return null;
        state.cardCache.set(countryId, card);
        return card;
      })
      .catch(() => null)
      .finally(() => pendingCards.delete(countryId));
    pendingCards.set(countryId, request);
    return request;
  }

  async function renderAtlasInspector({ focusDestination = false, focusReading = false } = {}) {
    if (!atlasInspector) return;
    const hasCountry = Boolean(state.selectedMapId);
    atlasInspector.classList.toggle('is-country-open', hasCountry);

    if (!hasCountry) {
      atlasInspector.hidden = true;
      atlasInspector.innerHTML = '';
      return;
    }

    atlasInspector.hidden = false;

    // Specific country zoomed on the 3D Map!
    const countryId = state.selectedMapId;
    const cat = state.catalogById.get(countryId);
    if (!cat) {
      atlasInspector.innerHTML = state.catalogStatus === 'loading'
        ? '<div class="inspector-card"><p class="inspector-body" role="status">Memuat negara di atlas…</p></div>'
        : '<div class="inspector-card"><div class="inspector-body"><p role="status">Negara ini belum dapat dimuat. Pilih tujuan lain di atlas.</p><button type="button" class="cta-secondary" id="insp-close-btn">Kembali ke peta</button></div></div>';
      atlasInspector.querySelector('#insp-close-btn')?.addEventListener('click', () => void selectMapCountry(null));
      return;
    }
    const lab = FEATURED_LAB[countryId] || null;
    const exp = expeditionCountriesById.get(countryId) || null;
    const entry = exp ? progress[countryId] : null;
    const slugHref = `/profil/${countrySlug(cat.name)}`;

    if (!state.cardCache.has(countryId)) {
      atlasInspector.innerHTML = `
        <div class="inspector-card">
          <div class="inspector-body" role="status">Memuat profil ${escapeHtml(cat.name)}…</div>
        </div>
      `;
    }
    const cardData = await getCountryCard(countryId);
    if (state.selectedMapId !== countryId) return;

    const fact = ASIA_FACTS[countryId] || null;
    if (!extras.visitedCountries.includes(countryId)) {
      extras.visitedCountries = [...extras.visitedCountries, countryId];
      persistExtras();
    }
    const visitedCount = extras.visitedCountries.length;
    const totalAtlas = state.catalog.length || 48;

    const photoSrc = cardData?.photo?.src || lab?.photo || getCountryPhoto(countryId);
    const photoAlt = cardData?.photo?.alt || `Pemandangan ikonik ${cat.name}`;
    const silhouettePath = !photoSrc ? (world3D?.getCountrySilhouette?.(countryId) || '') : '';
    const greeting = lab || fact;
    const summary = cardData?.summary || fact?.summary
      || `${cat.name} berada di kawasan ${cat.region}.`;
    const etiquette = lab?.etiquette || fact?.etiquette || '';
    const capital = fact?.capital || '';
    const language = fact?.language || '';
    const saved = extras.savedPhrases.includes(countryId);
    const coords = Array.isArray(cat.labelCoordinates)
      ? `${Math.abs(cat.labelCoordinates[1]).toFixed(1)}° ${cat.labelCoordinates[1] >= 0 ? 'LU' : 'LS'} · ${Math.abs(cat.labelCoordinates[0]).toFixed(1)}° BT`
      : '';
    const neighborIds = (fact?.neighbors || [])
      .filter(id => id !== countryId && state.catalogById.has(id))
      .slice(0, 3);
    const photos = Array.isArray(cardData?.photos) ? cardData.photos : [];
    const stamp = activity.snapshot().journey.stamps.includes(countryId);

    atlasInspector.innerHTML = `
      <div class="inspector-card">
        ${photoSrc ? `
          <div class="inspector-photo-wrap">
            <img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(photoAlt)}" width="388" height="184" decoding="async">
            <span class="inspector-photo-badge">${escapeHtml(cat.region)}</span>
            <span class="inspector-visit-pill">Atlas ${visitedCount}/${totalAtlas}</span>
            <button type="button" class="inspector-close-btn" id="insp-close-btn" aria-label="Reset zoom peta">&#10005;</button>
          </div>
        ` : `
          <div class="inspector-plate">
            <div class="inspector-plate-grid" aria-hidden="true"></div>
            ${silhouettePath ? `
              <svg class="inspector-plate-svg" viewBox="0 0 160 100" aria-hidden="true">
                <path d="${silhouettePath}" />
              </svg>
            ` : ''}
            <span class="inspector-plate-iso" aria-hidden="true">${escapeHtml(countryId)}</span>
            <span class="inspector-photo-badge">${escapeHtml(cat.region)}</span>
            <span class="inspector-visit-pill">Atlas ${visitedCount}/${totalAtlas}</span>
            <button type="button" class="inspector-close-btn" id="insp-close-btn" aria-label="Reset zoom peta">&#10005;</button>
          </div>
        `}
        <div class="inspector-body">
          <div class="inspector-head">
            <div>
              <h1 class="inspector-title" tabindex="-1">${escapeHtml(cat.name)}</h1>
              <p class="inspector-sub">${coords ? escapeHtml(coords) : escapeHtml(cat.region)}</p>
            </div>
          </div>
          <button type="button" class="cta-primary inspector-basics-entry" id="insp-read-basics">Baca Dasar</button>

          ${(capital || language) ? `
            <div class="inspector-meta-pills">
              ${capital ? `<span class="meta-fact-pill"><small>Ibu Kota</small><strong>${escapeHtml(capital)}</strong></span>` : ''}
              ${language ? `<span class="meta-fact-pill"><small>Bahasa</small><strong>${escapeHtml(language)}</strong></span>` : ''}
            </div>
          ` : ''}

          ${entry ? `
            <div class="mini-mission-dots">
              <span class="mini-dot${entry.journal ? ' is-done' : ''}">1 Dengar</span>
              <span class="mini-dot${entry.training ? ' is-done' : ''}">2 Susun</span>
              <span class="mini-dot${entry.dialogue ? ' is-done' : ''}">3 Dialog</span>
              <span class="mini-dot${entry.mission ? ' is-done' : ''}">4 Rute</span>
            </div>
          ` : ''}

          <p class="inspector-desc">${escapeHtml(summary)}</p>
          ${prefs.guidance === 'guided' ? `
            <p class="inspector-sub" id="insp-nara-guidance"><strong>Saran Nara</strong> Buka bacaan Dasar untuk mengenal tempat, budaya, dan frasa sebelum berlatih.</p>
          ` : ''}
          ${photos.length ? `<details class="inspector-dossier">
            <summary>Lihat ${photos.length} catatan foto</summary>
            <div class="inspector-dossier-list">${photos.map(photo => `<figure>
              <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" width="${escapeHtml(photo.width)}" height="${escapeHtml(photo.height)}" loading="lazy" decoding="async">
              <figcaption><strong>${escapeHtml(photo.caption)}</strong>
                <a href="${escapeHtml(photo.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(photo.author)}</a> ·
                <a href="${escapeHtml(photo.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(photo.license)}</a>
              </figcaption>
            </figure>`).join('')}</div>
          </details>` : ''}

          ${etiquette ? `
            <div class="inspector-etiquette">
              <span class="etiquette-kicker">Etika Lokal</span>
              <p>${escapeHtml(etiquette)}</p>
            </div>
          ` : ''}

          <div class="inspector-actions">
            <button type="button" class="cta-secondary" id="insp-play-country">
              ${stamp ? `Ulangi Quest ${escapeHtml(cat.name)}` : `Mulai Quest ${escapeHtml(cat.name)}`}
            </button>
            ${exp ? `
              <button type="button" class="cta-secondary" id="insp-open-desk">
                ${entry?.stamped ? 'Ulangi latihan di Meja' : 'Latihan di Meja Ekspedisi'}
              </button>
            ` : ''}
            <a class="cta-secondary" href="${escapeHtml(slugHref)}">Profil lengkap ${escapeHtml(cat.name)} &#8599;</a>
          </div>

          ${neighborIds.length ? `
            <div class="inspector-neighbors">
              <span class="neighbors-label">Jelajah sekitar</span>
              <div class="neighbors-row">
                ${neighborIds.map(nid => {
                  const nc = state.catalogById.get(nid);
                  return `<button type="button" class="neighbor-chip" data-jump-neighbor="${nid}">${escapeHtml(nc?.name || nid)}</button>`;
                }).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('insp-close-btn')?.addEventListener('click', () => void selectMapCountry(null));
    const basicsButton = document.getElementById('insp-read-basics');
    basicsButton?.addEventListener('click', () => setView('basics', { mapId: countryId, focus: true }));
    document.getElementById('insp-play-country')?.addEventListener('click', () => {
      setView('quest', { focus: true });
      questController.openCountry(countryId);
    });
    document.getElementById('insp-speak-btn')?.addEventListener('click', event => {
      if (greeting) speak(greeting.script, greeting.lang, event.currentTarget);
    });
    document.getElementById('insp-open-desk')?.addEventListener('click', () => {
      setView('desk', { countryId, focus: true });
    });
    document.getElementById('insp-save-phrase')?.addEventListener('click', () => {
      if (extras.savedPhrases.includes(countryId)) {
        extras.savedPhrases = extras.savedPhrases.filter(id => id !== countryId);
      } else {
        extras.savedPhrases = [...extras.savedPhrases, countryId];
      }
      persistExtras();
      renderTopStats();
      void renderAtlasInspector();
    });
    atlasInspector.querySelectorAll('[data-jump-neighbor]').forEach(btn => {
      btn.addEventListener('click', () => void selectMapCountry(btn.dataset.jumpNeighbor));
    });
    if (focusReading && state.view === 'atlas') {
      requestAnimationFrame(() => {
        if (state.view === 'atlas' && state.selectedMapId === countryId) basicsButton?.focus();
      });
    } else if (focusDestination && inlineAtlas.matches && state.view === 'atlas') {
      const title = atlasInspector.querySelector('.inspector-title');
      title?.focus({ preventScroll: true });
      title?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  // ================================================================
  // GLOBAL 48-COUNTRY INSTANT SEARCH -> ZOOMS 3D MAP IMMEDIATELY!
  // ================================================================
  function renderGlobalSearch() {
    if (!globalSearchInput || !globalSearchResults) return;
    const q = globalSearchInput.value.trim().toLowerCase();
    if (!q) {
      globalSearchResults.hidden = true;
      globalSearchResults.innerHTML = '';
      return;
    }
    if (!state.catalog.length) {
      globalSearchResults.textContent = 'Memuat daftar negara…';
      globalSearchResults.hidden = false;
      return;
    }
    const matches = state.catalog.filter(c =>
      c.name.toLowerCase().includes(q)
      || c.region.toLowerCase().includes(q)
      || c.id.toLowerCase().includes(q),
    );
    if (!matches.length) {
      globalSearchResults.innerHTML = `<div style="padding:11px;font-size:12.5px;color:var(--ink-muted);text-align:center;">Negara tidak ditemukan.</div>`;
      globalSearchResults.hidden = false;
      return;
    }
    globalSearchResults.innerHTML = matches.slice(0, 7).map(c => `
      <button type="button" class="search-result-item" data-search-pick="${c.id}">
        <span class="search-result-main">
          <strong>${escapeHtml(c.name)}</strong>
          <small>${escapeHtml(c.region)} · ${escapeHtml(c.id)}</small>
        </span>
        <span class="search-result-tags">
          ${expeditionCountriesById.has(c.id) ? `<span class="tag tag--brass">${isMobile2DMode() ? 'Misi' : 'Misi 3D'}</span>` : ''}
          ${state.completeIds.has(c.id) ? '<span class="tag tag--mint">Audio</span>' : `<span class="tag tag--muted">${isMobile2DMode() ? 'Lihat 2D' : 'Zoom 3D'}</span>`}
        </span>
      </button>
    `).join('');
    globalSearchResults.hidden = false;

    globalSearchResults.querySelectorAll('[data-search-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        globalSearchResults.hidden = true;
        globalSearchInput.value = '';
        void selectMapCountry(btn.dataset.searchPick);
      });
    });
  }

  globalSearchInput?.addEventListener('input', renderGlobalSearch);
  globalSearchInput?.addEventListener('focus', renderGlobalSearch);
  globalSearchInput?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      const first = globalSearchResults?.querySelector('[data-search-pick]');
      if (first) {
        event.preventDefault();
        first.click();
      }
    } else if (event.key === 'Escape' && globalSearchResults && !globalSearchResults.hidden) {
      event.preventDefault();
      globalSearchResults.hidden = true;
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('#global-search-box') && globalSearchResults) {
      globalSearchResults.hidden = true;
    }
  });

  // ================================================================
  // MODE 2: MEJA MISI 3D (SUNLIT OAK DESK + 5 PLAYABLE STAGES)
  // ================================================================
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let deskView3D = null;
  let deskInitPromise = null;
  let deskActiveLighting = null;
  let deskRafId = 0;
  let hoveredDeskTarget = null;
  const pointerAim = { x: 0, y: 0 };

  function stopDeskLoop() {
    if (deskRafId) {
      cancelAnimationFrame(deskRafId);
      deskRafId = 0;
    }
  }

  let lastDeskTime = 0;
  function tickDesk(now) {
    deskRafId = 0;
    if (!deskView3D || state.view !== 'desk') return;
    const dt = lastDeskTime ? Math.min(0.05, Math.max(0.004, (now - lastDeskTime) / 1000)) : 0.016;
    lastDeskTime = now;
    const needsMore = deskView3D.step(dt, motion.matches, now / 1000);
    if (needsMore || !motion.matches) deskRafId = requestAnimationFrame(tickDesk);
  }

  function startDeskLoop() {
    if (!deskView3D || state.view !== 'desk' || deskRafId) return;
    lastDeskTime = 0;
    deskRafId = requestAnimationFrame(tickDesk);
  }

  function syncDesk3D() {
    if (!deskView3D || state.view !== 'desk') return;
    const meta = currentStageMeta();
    const entry = currentEntry();
    deskView3D.setTargets({
      activity: meta.deskObject,
      missionStep: entry.mission ? 2 : entry.missionStep,
      overview: state.overview,
      hover: hoveredDeskTarget,
      pointerAim,
      customCamera: getCameraForStage(state.stageId, state.overview),
    });
    startDeskLoop();
  }

  async function ensureDesk3D() {
    if (isMobile2DMode()) {
      destroyDesk3D();
      if (stageHost) {
        stageHost.hidden = true;
        stageHost.dataset.deskState = 'disabled-mobile';
      }
      if (deskCanvas) deskCanvas.hidden = true;
      return;
    }
    if (stageHost) stageHost.hidden = false;
    if (deskCanvas) deskCanvas.hidden = false;
    if (deskView3D && deskActiveLighting === prefs.deskLighting) {
      deskView3D.resize();
      syncDesk3D();
      return;
    }
    if (deskView3D && deskActiveLighting !== prefs.deskLighting) {
      destroyDesk3D();
    }
    if (deskInitPromise) return deskInitPromise;
    const requestedLighting = prefs.deskLighting;
    deskInitPromise = (async () => {
      try {
        const { createExpeditionView } = await import('./expedition-table.mjs');
        if (isMobile2DMode()) return;
        deskView3D = await createExpeditionView(stageHost, deskCanvas, { cinema: requestedLighting === 'studio' });
        if (isMobile2DMode()) {
          destroyDesk3D();
          return;
        }
        deskActiveLighting = requestedLighting;
        deskView3D.resize();
        stageHost.dataset.deskState = 'ready';
        if (state.view === 'desk') syncDesk3D();
      } catch {
        stageHost.dataset.deskState = 'poster';
      }
    })();
    return deskInitPromise;
  }

  if (stageHost) {
    new ResizeObserver(() => {
      if (deskView3D && state.view === 'desk') {
        deskView3D.resize();
        syncDesk3D();
      }
    }).observe(stageHost);
  }

  deskCanvas?.addEventListener('pointermove', event => {
    if (!deskView3D || state.view !== 'desk') return;
    const rect = deskCanvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerAim.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerAim.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    hoveredDeskTarget = deskView3D.pickObject(event.clientX, event.clientY);
    deskCanvas.classList.toggle('is-hovering', Boolean(hoveredDeskTarget));
    syncDesk3D();
  });

  deskCanvas?.addEventListener('pointerleave', () => {
    pointerAim.x = 0;
    pointerAim.y = 0;
    hoveredDeskTarget = null;
    deskCanvas.classList.remove('is-hovering');
    syncDesk3D();
  });

  let deskZoomTimer = 0;
  let deskTurnTimer = 0;
  const deskSpreadOverlay = document.getElementById('desk-spread-overlay');
  const deskSpreadLeft = document.getElementById('desk-spread-left');
  const deskCloseBookBtn = document.getElementById('desk-close-book');
  const bookRightRunning = document.getElementById('book-right-running');
  const bookRightPageNum = document.getElementById('book-right-page-num');
  const studioCockpitEl = document.getElementById('studio-cockpit');

  function triggerBookPageTurn(direction = 'next') {
    if (!studioCockpitEl || motion.matches || isMobile2DMode()) return;
    clearTimeout(deskTurnTimer);
    studioCockpitEl.classList.remove('is-turning-next', 'is-turning-prev');
    void studioCockpitEl.offsetWidth;
    studioCockpitEl.classList.add(direction === 'prev' ? 'is-turning-prev' : 'is-turning-next');
    deskTurnTimer = window.setTimeout(() => {
      studioCockpitEl.classList.remove('is-turning-next', 'is-turning-prev');
    }, 340);
  }

  function syncDeskPhaseDom() {
    if (!deskStudio) return;
    const meta = currentStageMeta();
    const phase = isMobile2DMode() ? 'open' : state.deskPhase;
    deskStudio.dataset.deskPhase = phase;
    deskStudio.dataset.deskBook = meta.deskObject;
    if (deskSpreadOverlay) {
      deskSpreadOverlay.setAttribute('aria-hidden', phase === 'open' ? 'false' : 'true');
    }
  }

  function openDeskBook(stageId) {
    if (!STAGES.some(s => s.id === stageId)) return;
    clearTimeout(deskZoomTimer);
    deskZoomTimer = 0;
    const wasDesk = state.deskPhase === 'desk' && !isMobile2DMode();
    state.stageId = stageId;
    state.overview = false;
    if (state.view === 'desk') writeWorkspaceRoute('replaceState');
    renderDeskView();

    if (wasDesk && !motion.matches) {
      state.deskPhase = 'zooming';
      syncDeskPhaseDom();
      syncDesk3D();
      deskZoomTimer = window.setTimeout(() => {
        deskZoomTimer = 0;
        if (state.view !== 'desk' || state.deskPhase !== 'zooming') return;
        state.deskPhase = 'open';
        syncDeskPhaseDom();
      }, 420);
    } else {
      state.deskPhase = 'open';
      syncDeskPhaseDom();
      syncDesk3D();
    }
  }

  function closeDeskBook() {
    if (isMobile2DMode()) return;
    clearTimeout(deskZoomTimer);
    deskZoomTimer = 0;
    state.deskPhase = 'desk';
    state.overview = true;
    syncDeskPhaseDom();
    renderDeskHud();
    syncDesk3D();
  }

  deskCanvas?.addEventListener('click', event => {
    if (!deskView3D || state.view !== 'desk' || state.deskPhase === 'open') return;
    const hit = deskView3D.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    if (hit === 'journal') {
      const entry = currentEntry();
      openDeskBook(entry.journal && !entry.training ? 'build' : 'listen');
    } else if (hit === 'mission') {
      const entry = currentEntry();
      openDeskBook(entry.dialogue && !entry.mission ? 'route' : 'dialogue');
    } else if (hit === 'passport' || hit === 'stamp') {
      openDeskBook('stamp');
      if (isCountryReadyToStamp(currentEntry())) triggerPassportStamp();
    }
  });

  stageHost?.querySelectorAll('[data-jump-stage]').forEach(btn => {
    btn.addEventListener('click', () => {
      openDeskBook(btn.dataset.jumpStage);
    });
  });

  deskCloseBookBtn?.addEventListener('click', () => closeDeskBook());
  deskSpreadOverlay?.addEventListener('click', event => {
    if (event.target === deskSpreadOverlay) closeDeskBook();
  });

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && state.view === 'desk' && state.deskPhase !== 'desk' && !state.profileOpen && !workspaceMenu?.open) {
      closeDeskBook();
    }
  });

  overviewBtn?.addEventListener('click', () => {
    if (state.deskPhase === 'desk') openDeskBook(state.stageId);
    else closeDeskBook();
  });

  function setDeskCountry(countryId) {
    if (!expeditionCountriesById.has(countryId)) return;
    state.countryId = countryId;
    state.stageId = firstUnfinishedStage(progress[countryId]);
    if (state.view === 'desk') writeWorkspaceRoute('replaceState');
    renderDeskView();
    syncDesk3D();
  }

  function setDeskStage(stageId) {
    if (!STAGES.some(s => s.id === stageId)) return;
    const prevIdx = STAGES.findIndex(s => s.id === state.stageId);
    const nextIdx = STAGES.findIndex(s => s.id === stageId);
    const changed = prevIdx !== nextIdx && state.deskPhase === 'open';
    state.stageId = stageId;
    state.overview = false;
    state.deskPhase = 'open';
    if (state.view === 'desk') writeWorkspaceRoute('replaceState');
    renderDeskView();
    syncDeskPhaseDom();
    syncDesk3D();
    if (changed) triggerBookPageTurn(nextIdx < prevIdx ? 'prev' : 'next');
  }

  function setCoach(tone, kicker, text) {
    if (!coachBar || !coachKicker || !coachText) return;
    coachBar.classList.remove('is-success', 'is-warn');
    if (tone === 'success') coachBar.classList.add('is-success');
    if (tone === 'warn') coachBar.classList.add('is-warn');
    coachKicker.textContent = kicker;
    coachText.textContent = text;
  }

  function triggerPassportStamp() {
    const entry = currentEntry();
    if (!isCountryReadyToStamp(entry)) return;
    if (!entry.stamped) {
      entry.stamped = true;
      persistProgress();
    }
    deskView3D?.triggerStamp();
    startDeskLoop();
    renderDeskView();
    renderTopStats();
    setCoach('success', 'Paspor Tercap · Stempel Tersimpan', `Stempel ${currentCountry().name} resmi tercetak di Paspor Asiamu!`);
  }

  function syncDeskCoach() {
    const country = currentCountry();
    const entry = currentEntry();
    const meta = currentStageMeta();
    const prefix = `Langkah ${meta.num} dari 5 · ${meta.label}`;

    if (state.stageId === 'listen') {
      const pick = state.listenPick[country.id];
      if (pick?.correct) setCoach('success', `${prefix} · Selesai`, `${pick.feedback} Lanjut susun frasa di langkah berikutnya.`);
      else if (pick && !pick.correct) setCoach('warn', `${prefix} · Coba lagi`, pick.feedback);
      else if (entry.journal) setCoach('success', `${prefix} · Sudah dikuasai`, 'Sapaan ini sudah kamu kuasai. Putar lagi audionya atau lanjut ke Susun.');
      else setCoach('default', prefix, 'Putar audionya dulu, lalu ketuk frasa yang tepat untuk menyapa warga lokal.');
    } else if (state.stageId === 'build') {
      const fb = state.buildFeedback[country.id];
      if (fb?.kind === 'success') setCoach('success', `${prefix} · Susunan tepat`, fb.text);
      else if (fb?.kind === 'wrong') setCoach('warn', `${prefix} · Urutan belum pas`, fb.text);
      else if (entry.training) setCoach('success', `${prefix} · Selesai`, 'Kalimat sopan ini sudah tersusun tepat. Lanjut ke simulasi dialog.');
      else setCoach('default', prefix, 'Ketuk ubin kata satu per satu sesuai urutan. Klik ubin di kotak jawaban untuk melepas.');
    } else if (state.stageId === 'dialogue') {
      if (entry.dialogue && !state.dialogueReplaying[country.id]) {
        setCoach('success', `${prefix} · Dialog tuntas`, `Percakapan dengan ${country.dialogue.npcName} berjalan hangat! Lanjut ke peta 3D.`);
      } else {
        const turnIdx = state.dialogueTurn[country.id] || 0;
        setCoach('default', `${prefix} · Giliran ${turnIdx + 1}/2`, 'Baca ucapan warga lokal di bawah, lalu pilih balasan yang paling sopan.');
      }
    } else if (state.stageId === 'route') {
      const fb = state.routeFeedback[country.id];
      if (entry.mission) setCoach('success', `${prefix} · Tiba di tujuan`, `Nara tiba di ${country.mission.checkpoints[2]}! Stempel Paspor 3D siap dibuka.`);
      else if (fb?.kind === 'wrong') setCoach('warn', `${prefix} · Arah keliru`, fb.text);
      else if (fb?.kind === 'success') setCoach('success', `${prefix} · Pin 3D bergerak`, fb.text);
      else setCoach('default', prefix, 'Tentukan langkah Nara agar pin emas di Peta Misi 3D sebelah kiri bergerak maju.');
    } else {
      if (entry.stamped) {
        const next = nextUnstampedCountry();
        const allDone = expeditionCountries.every(c => progress[c.id]?.stamped);
        setCoach(
          'success',
          allDone ? 'Semua Paspor Tercap · 3/3' : `Paspor ${country.name} Tercap`,
          allDone
            ? 'Semua 3 negara Misi 3D tuntas! Kamu bisa menekan ulang stempel kayu 3D atau kembali ke Peta 3D.'
            : `Stempel ${country.name} tersimpan. Siap lanjut ke ${next?.name || 'negara berikutnya'}?`,
        );
      } else if (isCountryReadyToStamp(entry)) {
        setCoach('success', `${prefix} · Siap dicap`, 'Semua misi negara ini tuntas! Klik stempel kayu 3D di meja atau tekan tombol di bawah.');
      } else {
        const remaining = 4 - countCountryDone(entry);
        setCoach('default', `${prefix} · ${remaining} misi tersisa`, 'Klik salah satu misi di daftar bawah untuk menyelesaikannya lalu buka stempel kayu 3D.');
      }
    }
  }

  function renderDeskHud() {
    const country = currentCountry();
    const entry = currentEntry();
    const meta = currentStageMeta();
    if (deskStudio) {
      deskStudio.dataset.stage = state.stageId;
      deskStudio.dataset.country = state.countryId;
    }

    if (countrySwitcher) {
      countrySwitcher.innerHTML = expeditionCountries.map(c => {
        const done = Boolean(progress[c.id]?.stamped);
        const active = c.id === state.countryId;
        return `
          <button type="button" class="country-pill${done ? ' is-done' : ''}" role="tab" aria-selected="${active ? 'true' : 'false'}" data-select-country="${c.id}">
            <span class="country-dot" aria-hidden="true"></span>
            <span>${escapeHtml(c.name)}</span>
          </button>
        `;
      }).join('');
      countrySwitcher.querySelectorAll('[data-select-country]').forEach(btn => {
        btn.addEventListener('click', () => setDeskCountry(btn.dataset.selectCountry));
      });
    }

    if (stepTrack) {
      stepTrack.innerHTML = STAGES.map(s => {
        const done = Boolean(entry[s.key]);
        const active = s.id === state.stageId;
        return `
          <button type="button" class="step-node${active ? ' is-active' : ''}${done ? ' is-done' : ''}" aria-current="${active ? 'step' : 'false'}" data-select-stage="${s.id}">
            <span class="step-badge" aria-hidden="true">${done ? '✓' : s.num}</span>
            <span>${escapeHtml(s.short)}</span>
          </button>
        `;
      }).join('');
      stepTrack.querySelectorAll('[data-select-stage]').forEach(btn => {
        btn.addEventListener('click', () => setDeskStage(btn.dataset.selectStage));
      });
    }

    if (stageObjectLabel) stageObjectLabel.textContent = state.deskPhase === 'desk' ? 'Meja Ekspedisi 3D · Pilih objek di meja' : meta.deskLabel;
    syncDeskPhaseDom();
    renderDeskSpreadLeft();
    if (overviewBtn) {
      overviewBtn.setAttribute('aria-pressed', state.overview ? 'true' : 'false');
      overviewBtn.textContent = state.overview ? 'Kembali ke fokus' : 'Lihat seluruh meja';
    }
    if (destPhoto) {
      destPhoto.src = country.photo;
      destPhoto.alt = country.photoAlt;
    }
    if (destBadge) destBadge.textContent = country.badge;
    if (destCity) destCity.textContent = country.city;
    if (destProgress) {
      const done = countCountryDone(entry);
      destProgress.textContent = entry.stamped ? 'Paspor tercap · 4/4 selesai' : `${done} dari 4 misi selesai`;
    }
    if (profileLink) profileLink.href = country.profileHref;

    const idx = STAGES.findIndex(s => s.id === state.stageId);
    if (prevStageBtn) prevStageBtn.disabled = idx <= 0;
    if (nextStageBtn) nextStageBtn.disabled = idx >= STAGES.length - 1;
    if (shortcutHint) {
      if (state.stageId === 'listen') shortcutHint.textContent = 'Spasi putar audio · 1-3 pilih';
      else if (state.stageId === 'build') shortcutHint.textContent = 'Klik ubin kata untuk susun';
      else if (state.stageId === 'dialogue' || state.stageId === 'route') shortcutHint.textContent = 'Tombol 1-2 pilih cepat';
      else shortcutHint.textContent = 'Klik stempel kayu 3D di meja';
    }
  }

  function renderDeskSpreadLeft() {
    if (!deskSpreadLeft) return;
    const country = currentCountry();
    const entry = currentEntry();
    const meta = currentStageMeta();
    const doneCount = countCountryDone(entry);
    const questConquered = getQuestConqueredIds(currentUser.id).length;
    const leftPageNum = String(meta.num * 2 - 1).padStart(2, '0');
    const rightPageNum = String(meta.num * 2).padStart(2, '0');

    if (bookRightRunning) {
      bookRightRunning.textContent = `Bab ${meta.num} · ${meta.label}`;
    }
    if (bookRightPageNum) {
      bookRightPageNum.textContent = `Hal. ${rightPageNum}`;
    }

    if (meta.deskObject === 'journal') {
      deskSpreadLeft.innerHTML = `
        <div class="spread-page-inner">
          <div class="book-folio-head">
            <span class="book-folio-running">Jurnal Ekspedisi · ${escapeHtml(country.name)}</span>
            <span class="book-folio-num">Hal. ${leftPageNum}</span>
          </div>
          <figure class="spread-photo-frame">
            <img src="${escapeHtml(country.photo)}" alt="${escapeHtml(country.photoAlt)}" width="420" height="220" decoding="async">
            <figcaption class="spread-photo-caption">${escapeHtml(country.city)} · Arsip Lapangan</figcaption>
          </figure>
          <h3 class="spread-page-title">${escapeHtml(country.journal.placeTitle)}</h3>
          <p class="spread-page-copy">${escapeHtml(country.journal.placeBody)}</p>
          <div class="spread-phrase-note">
            <div>
              <small>Catatan Bahasa</small>
              <strong>${escapeHtml(country.journal.phraseScript)}</strong>
              <span>${escapeHtml(country.journal.phraseReading)} · "${escapeHtml(country.journal.phraseMeaning)}"</span>
            </div>
            <button type="button" class="spread-audio-btn" id="spread-left-audio" aria-label="Dengar sapaan ${escapeHtml(country.name)}">Dengar</button>
          </div>
          <div class="spread-etiquette-note">
            <small>${escapeHtml(country.journal.cultureTitle)}</small>
            <p>${escapeHtml(country.journal.cultureBody)}</p>
          </div>
          <div class="spread-page-foot">
            <span>Catatan ${escapeHtml(country.name)} · <strong>${doneCount}/4</strong> selesai</span>
            <a href="${escapeHtml(country.profileHref)}">Arsip lengkap &#8599;</a>
          </div>
        </div>
      `;
      deskSpreadLeft.querySelector('#spread-left-audio')?.addEventListener('click', event => {
        speak(country.journal.phraseScript, country.journal.phraseLang, event.currentTarget);
      });
      return;
    }

    if (meta.deskObject === 'mission') {
      const checkpoints = country.mission.checkpoints || [];
      const activeIdx = entry.mission ? 2 : (entry.missionStep || 0);
      deskSpreadLeft.innerHTML = `
        <div class="spread-page-inner">
          <div class="book-folio-head">
            <span class="book-folio-running">Peta Misi · ${escapeHtml(country.city)}</span>
            <span class="book-folio-num">Hal. ${leftPageNum}</span>
          </div>
          <figure class="spread-photo-frame">
            <img src="${escapeHtml(country.photo)}" alt="${escapeHtml(country.photoAlt)}" width="420" height="220" decoding="async">
            <figcaption class="spread-photo-caption">Temui ${escapeHtml(country.dialogue.npcName)}</figcaption>
          </figure>
          <h3 class="spread-page-title">Rute ${escapeHtml(country.city)}</h3>
          <p class="spread-page-copy">${escapeHtml(country.mission.lead)}</p>
          <ol class="spread-route-list">
            ${checkpoints.map((cp, i) => `
              <li class="${i < activeIdx || entry.mission ? 'is-done' : i === activeIdx ? 'is-now' : ''}">
                <span class="spread-route-num">${i + 1}</span>
                <span>${escapeHtml(cp)}</span>
              </li>
            `).join('')}
          </ol>
          <div class="spread-page-foot">
            <span>Dialog: <strong>${entry.dialogue ? 'Selesai' : 'Belum'}</strong> · Rute: <strong>${entry.mission ? 'Tiba' : 'Berjalan'}</strong></span>
            <a href="${escapeHtml(country.profileHref)}">Profil kota &#8599;</a>
          </div>
        </div>
      `;
      return;
    }

    // Passport book left page
    deskSpreadLeft.innerHTML = `
      <div class="spread-page-inner">
        <div class="book-folio-head">
          <span class="book-folio-running">Paspor Penjelajah · Sapa Asia</span>
          <span class="book-folio-num">Hal. ${leftPageNum}</span>
        </div>
        <div class="spread-passport-id">
          <span class="spread-passport-emblem" aria-hidden="true">${escapeHtml(country.stampScript)}</span>
          <div>
            <strong>${escapeHtml(currentUser.name || 'Penjelajah')}</strong>
            <span>Destinasi: ${escapeHtml(country.name)} (${escapeHtml(country.city)})</span>
          </div>
        </div>
        <h3 class="spread-page-title">Lembar Pengesahan</h3>
        <p class="spread-page-copy">Tuntaskan keempat misi di Jurnal dan Peta Misi untuk mengesahkan stempel kayu resmi ${escapeHtml(country.name)} pada halaman kanan.</p>
        <div class="spread-passport-stats">
          <div><small>Bab Meja 3D</small><strong>${expeditionCountries.filter(c => progress[c.id]?.stamped).length} / ${expeditionCountries.length}</strong></div>
          <div><small>Stempel Quest</small><strong>${questConquered} / 48</strong></div>
        </div>
        <div class="spread-page-foot">
          <span>Status: <strong>${entry.stamped ? 'Paspor Tercap' : `${doneCount}/4 Misi`}</strong></span>
          <a href="${escapeHtml(country.profileHref)}">Profil ${escapeHtml(country.name)} &#8599;</a>
        </div>
      </div>
    `;
  }

  function renderDeskStageBody() {
    const country = currentCountry();
    const entry = currentEntry();
    if (!stageBody) return;

    if (state.stageId === 'listen') {
      const { journal, training } = country;
      const round1 = training.round1;
      const pick = state.listenPick[country.id];
      const earned = entry.journal;

      stageBody.innerHTML = `
        <div class="stage-head">
          <h2 class="stage-title">Dengar &amp; Tangkap Sapaan</h2>
          <span class="stage-xp-badge${earned ? ' is-earned' : ''}">${earned ? '✓ +20 XP' : '+20 XP'}</span>
        </div>
        <p class="stage-context-note">${escapeHtml(journal.cultureTitle)}: ${escapeHtml(journal.phraseNote)}</p>
        <div class="audio-hero-card">
          <div>
            <span class="audio-hero-label">Sapaan Kunci · ${escapeHtml(country.name)}</span>
            <strong class="audio-hero-script">${escapeHtml(journal.phraseScript)}</strong>
            <span class="audio-hero-reading">${escapeHtml(journal.phraseReading)} · “${escapeHtml(journal.phraseMeaning)}”</span>
          </div>
          <button type="button" class="audio-play-btn" id="listen-main-audio">${SPEAKER_ICON}<span>Dengar suara</span></button>
        </div>
        <p class="challenge-prompt">${escapeHtml(round1.prompt.replace(/^Ronde\s*1\s*·\s*/i, ''))}</p>
        <div class="option-list">
          ${round1.options.map((opt, idx) => {
            const isSelected = pick?.optionId === opt.id;
            const isCorrectShown = (isSelected && opt.correct) || (earned && !pick && opt.correct);
            const isWrongShown = isSelected && !opt.correct;
            return `
              <div class="option-row">
                <button type="button" class="option-card${isCorrectShown ? ' is-correct' : ''}${isWrongShown ? ' is-wrong' : ''}" data-listen-opt="${escapeHtml(opt.id)}">
                  <span class="option-main">
                    <span class="option-key">${idx + 1}</span>
                    <span class="option-script">${escapeHtml(opt.script)}</span>
                    <span class="option-reading">${escapeHtml(opt.reading)}</span>
                  </span>
                  ${isCorrectShown ? '<span style="color:var(--mint);font-weight:700;font-size:12.5px;">✓ Tepat</span>' : ''}
                </button>
                <button type="button" class="audio-mini-btn" data-speak-text="${escapeHtml(opt.script)}" data-speak-lang="${escapeHtml(opt.lang)}" aria-label="Dengar ${escapeHtml(opt.reading)}">${SPEAKER_ICON}</button>
              </div>
            `;
          }).join('')}
        </div>
        ${pick ? `<div class="feedback-banner ${pick.correct ? 'is-success' : 'is-wrong'}">${escapeHtml(pick.feedback)}</div>` : ''}
        ${earned ? `<div class="stage-action-row"><button type="button" class="cta-primary" id="listen-next-btn">Lanjut: Susun Frasa &#8594;</button></div>` : ''}
      `;

      document.getElementById('listen-main-audio')?.addEventListener('click', event => {
        speak(journal.phraseScript, journal.phraseLang, event.currentTarget);
      });
      stageBody.querySelectorAll('[data-speak-text]').forEach(btn => {
        btn.addEventListener('click', () => speak(btn.dataset.speakText, btn.dataset.speakLang, btn));
      });
      stageBody.querySelectorAll('[data-listen-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          const opt = round1.options.find(o => o.id === btn.dataset.listenOpt);
          if (!opt) return;
          state.listenPick[country.id] = { optionId: opt.id, correct: opt.correct, feedback: opt.feedback };
          recordLesson({ countryId: country.id, kind: 'journal', title: 'Dengar dan kenali sapaan' });
          if (prefs.autoSpeak) speak(opt.script, opt.lang);
          if (opt.correct && !entry.journal) {
            entry.journal = true;
            persistProgress();
          }
          renderDeskView();
          renderTopStats();
        });
      });
      document.getElementById('listen-next-btn')?.addEventListener('click', () => setDeskStage('build'));
      return;
    }

    if (state.stageId === 'build') {
      const round2 = country.training.round2;
      const placedIds = state.buildTiles[country.id] || [];
      const feedback = state.buildFeedback[country.id];
      const earned = entry.training;
      const placedTiles = placedIds.map(id => round2.tiles.find(t => t.id === id)).filter(Boolean);

      stageBody.innerHTML = `
        <div class="stage-head">
          <h2 class="stage-title">Susun Frasa Sopan</h2>
          <span class="stage-xp-badge${earned ? ' is-earned' : ''}">${earned ? '✓ +25 XP' : '+25 XP'}</span>
        </div>
        <div class="builder-target">
          <div>
            <span class="audio-hero-label">Target Kalimat</span>
            <div class="builder-target-meaning">${escapeHtml(round2.meaning)}</div>
          </div>
          <button type="button" class="audio-play-btn" id="build-target-audio">${SPEAKER_ICON}<span>Dengar target</span></button>
        </div>
        <p class="challenge-prompt">${escapeHtml(round2.prompt.replace(/^Ronde\s*2\s*·\s*/i, ''))}</p>
        <div class="answer-tray${feedback?.kind === 'success' ? ' is-correct' : ''}${feedback?.kind === 'wrong' ? ' is-wrong' : ''}">
          ${placedTiles.length ? placedTiles.map(tile => `
            <button type="button" class="word-tile is-placed" data-remove-tile="${escapeHtml(tile.id)}">
              <span class="tile-script">${escapeHtml(tile.text)}</span>
              <span class="tile-gloss">${escapeHtml(tile.gloss)}</span>
            </button>
          `).join('') : `<span class="tray-placeholder">Ketuk ubin kata di bawah untuk menyusun kalimat...</span>`}
        </div>
        <div class="tile-bank">
          ${round2.tiles.map(tile => `
            <button type="button" class="word-tile" data-add-tile="${escapeHtml(tile.id)}" ${placedIds.includes(tile.id) ? 'disabled' : ''}>
              <span class="tile-script">${escapeHtml(tile.text)}</span>
              <span class="tile-gloss">${escapeHtml(tile.gloss)}</span>
            </button>
          `).join('')}
        </div>
        <div class="stage-action-row">
          <button type="button" class="cta-primary" id="build-check-btn" ${placedTiles.length < round2.answerOrder.length ? 'disabled' : ''}>Periksa Susunan</button>
          <button type="button" class="cta-secondary" id="build-reset-btn">Reset Ubin</button>
          ${earned ? `<button type="button" class="cta-secondary" id="build-next-btn">Lanjut: Dialog &#8594;</button>` : ''}
        </div>
        ${feedback ? `<div class="feedback-banner ${feedback.kind === 'success' ? 'is-success' : 'is-wrong'}">${escapeHtml(feedback.text)}</div>` : ''}
      `;

      document.getElementById('build-target-audio')?.addEventListener('click', event => {
        speak(round2.speakText, round2.speakLang, event.currentTarget);
      });
      stageBody.querySelectorAll('[data-add-tile]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cur = state.buildTiles[country.id] || [];
          if (cur.includes(btn.dataset.addTile)) return;
          state.buildTiles[country.id] = [...cur, btn.dataset.addTile];
          state.buildFeedback[country.id] = null;
          renderDeskView();
        });
      });
      stageBody.querySelectorAll('[data-remove-tile]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.buildTiles[country.id] = (state.buildTiles[country.id] || []).filter(id => id !== btn.dataset.removeTile);
          state.buildFeedback[country.id] = null;
          renderDeskView();
        });
      });
      document.getElementById('build-reset-btn')?.addEventListener('click', () => {
        state.buildTiles[country.id] = [];
        state.buildFeedback[country.id] = null;
        renderDeskView();
      });
      document.getElementById('build-check-btn')?.addEventListener('click', () => {
        const assembled = (state.buildTiles[country.id] || []).map(id => round2.tiles.find(t => t.id === id)?.text).filter(Boolean);
        const ok = assembled.length === round2.answerOrder.length && assembled.every((w, i) => w === round2.answerOrder[i]);
        if (assembled.length) recordLesson({ countryId: country.id, kind: 'training', title: 'Susun frasa' });
        if (ok) {
          if (!entry.training) {
            entry.training = true;
            persistProgress();
          }
          state.buildFeedback[country.id] = { kind: 'success', text: `Sempurna! “${round2.speakText}” artinya ${round2.meaning.toLowerCase()}.` };
          if (prefs.autoSpeak) speak(round2.speakText, round2.speakLang);
        } else {
          state.buildFeedback[country.id] = { kind: 'wrong', text: `Urutan belum tepat. Petunjuk: mulai dengan “${round2.answerOrder[0]}”.` };
        }
        renderDeskView();
        renderTopStats();
      });
      document.getElementById('build-next-btn')?.addEventListener('click', () => setDeskStage('dialogue'));
      return;
    }

    if (state.stageId === 'dialogue') {
      const { dialogue } = country;
      const earned = entry.dialogue;
      const replaying = Boolean(state.dialogueReplaying[country.id]);
      const turnIdx = (earned && !replaying) ? dialogue.turns.length : (state.dialogueTurn[country.id] || 0);
      const activeTurn = dialogue.turns[turnIdx] || null;
      const hintOpen = Boolean(state.dialogueHintOpen[country.id]);

      if (!state.dialogueLog[country.id]) {
        if (earned && !replaying) {
          const seeded = [];
          for (const t of dialogue.turns) {
            const good = t.choices.find(c => c.correct) || t.choices[0];
            seeded.push({ role: 'npc', sender: dialogue.npcName, text: t.npcLine });
            seeded.push({ role: 'user', sender: displayName, text: good.label });
            seeded.push({ role: 'npc', sender: dialogue.npcName, text: good.npcReply });
          }
          state.dialogueLog[country.id] = seeded;
        } else {
          state.dialogueLog[country.id] = [{ role: 'npc', sender: dialogue.npcName, text: dialogue.turns[0].npcLine }];
        }
      }
      const log = state.dialogueLog[country.id];

      stageBody.innerHTML = `
        <div class="stage-head">
          <h2 class="stage-title">Dialog · ${escapeHtml(dialogue.npcName)}</h2>
          <span class="stage-xp-badge${earned ? ' is-earned' : ''}">${earned ? '✓ +20 XP' : '+20 XP'}</span>
        </div>
        <div class="chat-thread">
          ${log.map(m => `
            <div class="chat-bubble ${m.role === 'user' ? 'is-user' : (m.warn ? 'is-warn' : 'is-npc')}">
              <span class="chat-sender">${escapeHtml(m.sender)}</span>
              ${escapeHtml(m.text)}
            </div>
          `).join('')}
        </div>
        ${activeTurn ? `
          <button type="button" class="hint-toggle" id="dialogue-hint-btn">${hintOpen ? 'Sembunyikan petunjuk' : 'Butuh petunjuk Nara?'}</button>
          ${hintOpen ? `<div class="hint-box">${escapeHtml(activeTurn.hint)}</div>` : ''}
          <div class="option-list">
            ${activeTurn.choices.map((c, idx) => `
              <button type="button" class="option-card" data-dialogue-choice="${idx}">
                <span class="option-main">
                  <span class="option-key">${idx + 1}</span>
                  <span class="option-text">${escapeHtml(c.label)}</span>
                </span>
              </button>
            `).join('')}
          </div>
        ` : `
          <div class="stage-action-row">
            <button type="button" class="cta-primary" id="dialogue-next-btn">Lanjut: Rute Peta 3D &#8594;</button>
            <button type="button" class="cta-secondary" id="dialogue-replay-btn">Ulangi Dialog</button>
          </div>
        `}
      `;

      document.getElementById('dialogue-hint-btn')?.addEventListener('click', () => {
        state.dialogueHintOpen[country.id] = !hintOpen;
        renderDeskView();
      });
      stageBody.querySelectorAll('[data-dialogue-choice]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!activeTurn) return;
          const choice = activeTurn.choices[Number(btn.dataset.dialogueChoice)];
          if (!choice) return;
          const nextLog = [...log, { role: 'user', sender: displayName, text: choice.label }];
          if (choice.correct) {
            nextLog.push({ role: 'npc', sender: dialogue.npcName, text: choice.npcReply });
            const nextIdx = turnIdx + 1;
            state.dialogueHintOpen[country.id] = false;
            if (nextIdx < dialogue.turns.length) {
              state.dialogueTurn[country.id] = nextIdx;
              nextLog.push({ role: 'npc', sender: dialogue.npcName, text: dialogue.turns[nextIdx].npcLine });
            } else {
              state.dialogueTurn[country.id] = dialogue.turns.length;
              state.dialogueReplaying[country.id] = false;
              recordLesson({ countryId: country.id, kind: 'dialogue', title: 'Dialog Meja Ekspedisi' });
              if (!entry.dialogue) {
                entry.dialogue = true;
                persistProgress();
              }
            }
            state.dialogueLog[country.id] = nextLog;
            renderDeskView();
            renderTopStats();
          } else {
            nextLog.push({ role: 'npc', sender: dialogue.npcName, text: choice.npcReply, warn: true });
            state.dialogueLog[country.id] = nextLog;
            renderDeskView();
            setCoach('warn', 'Dialog · Kurang sopan', choice.npcReply);
          }
        });
      });
      document.getElementById('dialogue-next-btn')?.addEventListener('click', () => setDeskStage('route'));
      document.getElementById('dialogue-replay-btn')?.addEventListener('click', () => {
        state.dialogueReplaying[country.id] = true;
        state.dialogueTurn[country.id] = 0;
        state.dialogueHintOpen[country.id] = false;
        state.dialogueLog[country.id] = [{ role: 'npc', sender: dialogue.npcName, text: dialogue.turns[0].npcLine }];
        renderDeskView();
      });
      return;
    }

    if (state.stageId === 'route') {
      const { mission } = country;
      const stepIdx = entry.mission ? 2 : entry.missionStep;
      const activeStep = entry.mission ? null : mission.steps[stepIdx];
      const fb = state.routeFeedback[country.id];

      stageBody.innerHTML = `
        <div class="stage-head">
          <h2 class="stage-title">Navigasi Rute 3D</h2>
          <span class="stage-xp-badge${entry.mission ? ' is-earned' : ''}">${entry.mission ? '✓ +35 XP' : '+35 XP'}</span>
        </div>
        <div class="route-stepper">
          ${mission.checkpoints.map((name, idx) => {
            const reached = idx < stepIdx || (entry.mission && idx <= 2);
            const current = !entry.mission && idx === stepIdx;
            return `
              <div class="route-pin${reached ? ' is-reached' : ''}${current ? ' is-current' : ''}">
                <span class="route-pin-num">${reached ? '✓ ' : ''}Pin ${idx + 1}</span>
                <span class="route-pin-name">${escapeHtml(name)}</span>
              </div>
            `;
          }).join('')}
        </div>
        ${activeStep ? `
          <p class="challenge-prompt">${escapeHtml(activeStep.prompt)}</p>
          <div class="option-list">
            ${activeStep.choices.map((c, idx) => `
              <button type="button" class="option-card" data-route-choice="${idx}">
                <span class="option-main">
                  <span class="option-key">${idx + 1}</span>
                  <span class="option-text">${escapeHtml(c.label)}</span>
                </span>
              </button>
            `).join('')}
          </div>
        ` : `
          <div class="feedback-banner is-success">
            Nara tiba di ${escapeHtml(mission.checkpoints[2])}! Pin emas 3D di meja sudah mencapai titik tujuan.
          </div>
          <div class="stage-action-row">
            <button type="button" class="cta-primary" id="route-next-btn">Lanjut: Cap Paspor 3D &#8594;</button>
            <button type="button" class="cta-secondary" id="route-replay-btn">Ulangi Rute 3D</button>
          </div>
        `}
        ${fb && activeStep ? `<div class="feedback-banner ${fb.kind === 'success' ? 'is-success' : 'is-wrong'}">${escapeHtml(fb.text)}</div>` : ''}
      `;

      stageBody.querySelectorAll('[data-route-choice]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (!activeStep) return;
          const choice = activeStep.choices[Number(btn.dataset.routeChoice)];
          if (!choice) return;
          recordLesson({ countryId: country.id, kind: 'mission', title: 'Pilih rute Meja Ekspedisi' });
          if (choice.correct) {
            const nextStep = Math.min(2, stepIdx + 1);
            entry.missionStep = nextStep;
            if (nextStep >= 2) entry.mission = true;
            state.routeFeedback[country.id] = { kind: 'success', text: choice.reply };
            persistProgress();
            renderDeskView();
            renderTopStats();
            syncDesk3D();
          } else {
            state.routeFeedback[country.id] = { kind: 'wrong', text: choice.reply };
            renderDeskView();
          }
        });
      });
      document.getElementById('route-next-btn')?.addEventListener('click', () => setDeskStage('stamp'));
      document.getElementById('route-replay-btn')?.addEventListener('click', () => {
        entry.mission = false;
        entry.missionStep = 0;
        state.routeFeedback[country.id] = null;
        persistProgress();
        renderDeskView();
        renderTopStats();
        syncDesk3D();
      });
      return;
    }

    // Stamp stage
    const ready = isCountryReadyToStamp(entry);
    const nextCountry = nextUnstampedCountry();
    const stampedTotal = expeditionCountries.filter(c => progress[c.id]?.stamped).length;
    const checklist = [
      { stageId: 'listen', label: '1 · Dengar & Tangkap Sapaan (+20 XP)', done: entry.journal },
      { stageId: 'build', label: '2 · Susun Frasa Sopan (+25 XP)', done: entry.training },
      { stageId: 'dialogue', label: '3 · Simulasi Dialog Warga (+20 XP)', done: entry.dialogue },
      { stageId: 'route', label: '4 · Navigasi Rute Peta 3D (+35 XP)', done: entry.mission },
    ];

    stageBody.innerHTML = `
      <div class="stage-head">
        <h2 class="stage-title">Paspor Ekspedisi Asia</h2>
        <span class="stage-xp-badge${stampedTotal === 3 ? ' is-earned' : ''}">${stampedTotal} / 3 stempel</span>
      </div>
      <div class="passport-grid">
        ${expeditionCountries.map(c => {
          const ce = progress[c.id];
          const inked = Boolean(ce?.stamped);
          return `
            <button type="button" class="stamp-slot${inked ? ' is-inked' : ''}${c.id === country.id ? ' is-current' : ''}" data-stamp-country="${c.id}">
              <span class="stamp-seal" aria-hidden="true">${escapeHtml(c.stampScript)}</span>
              <div>
                <div class="stamp-country">${escapeHtml(c.name)}</div>
                <div class="stamp-status">${inked ? 'Tercap' : `${countCountryDone(ce)}/4 misi`}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
      ${!ready ? `
        <div class="checklist-box">
          ${checklist.map(item => `
            <button type="button" class="checklist-item${item.done ? ' is-done' : ''}" data-jump-req="${item.stageId}">
              <span>${item.done ? '✓ ' : ''}${escapeHtml(item.label)}</span>
              <span class="checklist-action">${item.done ? 'Selesai' : 'Mulai →'}</span>
            </button>
          `).join('')}
        </div>
      ` : `
        <div class="feedback-banner is-success">
          ${entry.stamped
            ? `Stempel ${escapeHtml(country.name)} sudah tercetak di Paspor Asiamu. Tekan ulang tombol atau klik stempel kayu 3D kapan saja.`
            : `Keempat misi ${escapeHtml(country.name)} sudah tuntas! Tekan tombol di bawah atau klik stempel kayu 3D di meja.`}
        </div>
        <div class="stage-action-row">
          <button type="button" class="cta-primary" id="stamp-press-btn">
            ${entry.stamped ? 'Tekan Ulang Stempel 3D' : `Cap Stempel ${escapeHtml(country.name)}`}
          </button>
          ${entry.stamped && nextCountry ? `
            <button type="button" class="cta-secondary" id="stamp-next-country-btn" data-next-country="${nextCountry.id}">
              Lanjut ke ${escapeHtml(nextCountry.name)} &#8594;
            </button>
          ` : ''}
        </div>
      `}
    `;

    stageBody.querySelectorAll('[data-stamp-country]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.stampCountry !== state.countryId) setDeskCountry(btn.dataset.stampCountry);
      });
    });
    stageBody.querySelectorAll('[data-jump-req]').forEach(btn => {
      btn.addEventListener('click', () => setDeskStage(btn.dataset.jumpReq));
    });
    document.getElementById('stamp-press-btn')?.addEventListener('click', () => triggerPassportStamp());
    document.getElementById('stamp-next-country-btn')?.addEventListener('click', event => {
      const nextId = event.currentTarget.dataset.nextCountry;
      if (nextId) setDeskCountry(nextId);
    });
  }

  function renderDeskView() {
    renderDeskHud();
    renderDeskStageBody();
    syncDeskCoach();
  }

  prevStageBtn?.addEventListener('click', () => {
    const idx = STAGES.findIndex(s => s.id === state.stageId);
    if (idx > 0) setDeskStage(STAGES[idx - 1].id);
  });
  nextStageBtn?.addEventListener('click', () => {
    const idx = STAGES.findIndex(s => s.id === state.stageId);
    if (idx >= 0 && idx < STAGES.length - 1) setDeskStage(STAGES[idx + 1].id);
  });

  // ================================================================
  // VIEW SWITCHER & TOP STATS
  // ================================================================
  let questController = null;
  function renderTopStats() {
    const questXp = getQuestBonusXp(currentUser.id);
    const totalXp = computeTotalXp(progress) + questXp;
    const stampedCount = expeditionCountries.filter(c => progress[c.id]?.stamped).length;
    const snap = activity.snapshot();
    const journey = snap.journey;
    const combinedJourneyXp = journey.xp + questXp;
    const xpMax = expeditionCountries.length * 100;
    const isJourney = journeyViews.has(state.view);

    if (topbarXpValue) {
      topbarXpValue.textContent = isJourney
        ? `Lv. ${journey.level} · ${combinedJourneyXp} XP`
        : `${totalXp} / ${xpMax} XP`;
      const trigger = topbarXpValue.closest('[data-nav-view]');
      if (trigger) {
        trigger.dataset.navView = 'calendar';
        trigger.setAttribute('aria-label', 'Lihat catatan belajar di kalender');
      }
    }
    if (topbarXpFill) {
      const pct = isJourney
        ? (journey.nextLevelXp > journey.levelStartXp
          ? Math.round(((combinedJourneyXp - journey.levelStartXp) / (journey.nextLevelXp - journey.levelStartXp)) * 100)
          : 100)
        : Math.round((totalXp / Math.max(1, xpMax)) * 100);
      topbarXpFill.style.width = `${Math.max(8, Math.min(100, pct))}%`;
    }
    if (sidebarUserRank) {
      sidebarUserRank.textContent = `Lv. ${journey.level} · ${journey.levelName}`;
    }
    if (sidebarStreakChip) {
      sidebarStreakChip.textContent = snap.streak === 1 ? '1 hari aktif' : `${snap.streak} hari beruntun`;
    }
    if (sidebarXpLabel) {
      sidebarXpLabel.textContent = `${combinedJourneyXp} XP penjelajahan`;
    }
    if (sidebarCountriesLabel) {
      const explored = new Set([...(extras.visitedCountries || []), ...(journey.stamps || [])]).size;
      sidebarCountriesLabel.textContent = `${explored}/48 negara`;
    }
    if (sidebarXpFill) {
      const pct = journey.nextLevelXp > journey.levelStartXp
        ? Math.round(((combinedJourneyXp - journey.levelStartXp) / (journey.nextLevelXp - journey.levelStartXp)) * 100)
        : 100;
      sidebarXpFill.style.width = `${Math.max(8, Math.min(100, pct))}%`;
    }
    const activeMission = currentCountry();
    const activeEntry = progress[activeMission.id];
    const activeStageId = firstUnfinishedStage(activeEntry);
    const activeStage = STAGES.find(s => s.id === activeStageId) || STAGES[0];
    if (sidebarMissionKicker) {
      sidebarMissionKicker.textContent = `Misi aktif · ${activeMission.name}`;
    }
    if (sidebarMissionTitle) {
      sidebarMissionTitle.textContent = activeEntry?.stamped ? 'Paspor sudah dicap' : activeStage.label;
    }
    if (navDeskCount) navDeskCount.textContent = `${stampedCount}/${expeditionCountries.length}`;
    if (navQuestCount && questController) {
      const q = questController.getSummary();
      navQuestCount.textContent = `${q.completedToday}/${q.totalMissions}`;
    }
  }

  const dashMainEl = document.getElementById('app-main');
  const whipVeilEl = document.getElementById('dash-whip-veil');
  const workspaceMenu = document.getElementById('workspace-menu');
  const menuTrigger = document.getElementById('workspace-menu-open');
  const menuClose = document.getElementById('workspace-menu-close');
  const workspaceName = document.getElementById('workspace-view-name');
  function selectedJourneyCountry() {
    const country = state.catalogById.get(state.selectedMapId);
    if (!country) return null;
    const photo = state.cardCache.get(country.id)?.photo;
    return {
      ...country,
      photo: photo?.src || country.photo || getCountryPhoto(country.id),
      photoAlt: photo?.alt,
      photoTitle: photo?.caption,
    };
  }
  const journal = createDashboardJournal({
    home: null,
    calendar: document.getElementById('dashboard-calendar'),
    getActivity: activity.snapshot,
    getCountry: selectedJourneyCountry,
    getGuidance: () => prefs.guidance,
    getCountryById: id => state.catalogById.get(id) || FEATURED_LAB[id],
    getName: () => displayName,
    open(view) {
      if (view === 'discover' && state.catalogById.has(state.selectedMapId)) openDiscover(state.selectedMapId);
      else setView(view, { focus: true });
    },
  });
  const starter = createCountryStarter({
    container: document.getElementById('dashboard-starter'),
    getCountries: () => state.catalog,
    getCard: getCountryCard,
    onComplete: ({ countryId, stageId, label, correct }) => recordLesson({
      countryId, kind: 'atlas', title: label,
      achievementId: correct ? stageId : undefined,
    }),
    onBack: countryId => void selectMapCountry(state.catalogById.has(countryId) ? countryId : null),
  });
  const basics = createDashboardBasics({
    container: document.getElementById('dashboard-basics'),
    getCountry: id => state.catalogById.get(id),
    isGuided: () => prefs.guidance === 'guided',
    goBack: id => setView('atlas', {
      mapId: state.catalogById.has(id) || state.catalogStatus === 'loading' ? id : null,
      focus: true,
      focusReading: true,
    }),
  });
  const rooms = createLearningRooms({
    quests: null,
    game: null,
    coach: viewPanels.coach,
    openDesk: (countryId, stageId) => setView('desk', { countryId, stageId, focus: true }),
    openQuickGame: countryId => setView('desk', { countryId, focus: true }),
    openAtlas: () => setView('atlas', { focus: true }),
    openPassport: () => setView('calendar', { focus: true }),
    getProgress: () => progress,
    getCountry: currentCountry,
    getStages: () => STAGES,
    getXp: () => computeTotalXp(progress),
    getSavedCount: () => getSavedPhraseIds().length,
    getUserId: () => currentUser.id,
    recordLesson,
    speak,
  });
  questController = createDashboardQuest({
    root: viewPanels.quest,
    getUserId: () => currentUser.id,
    getCatalog: () => state.catalog,
    getSelectedCountryId: () => state.selectedMapId || state.countryId || null,
    speak,
    onXpEarned({ countryId: questCountryId, missionId, title, conquered }) {
      recordLesson({
        kind: 'quest',
        id: `quest-${missionId}`,
        countryId: questCountryId || state.selectedMapId || state.countryId || 'JPN',
        title: `Quest · ${title}`,
      });
      if (Array.isArray(conquered)) {
        world3D?.setConqueredCountries?.(conquered);
      }
      renderTopStats();
      if (state.profileOpen) renderProfileDrawer();
    },
    onOpenCountryInAtlas(countryId) {
      setView('atlas', { focus: false });
      world3D?.setConqueredCountries?.(getQuestConqueredIds(currentUser.id));
      void selectMapCountry(countryId);
    },
    onOpenBasics(countryId) {
      setView('basics', { mapId: countryId, focus: true });
    },
    onOpenDesk() {
      setView('desk', { focus: true });
    },
  });

  function openSidebarForTour() {
    if (!workspaceMenu) return;
    if (state.profileOpen) closeProfileDrawer();
    if (globalSearchResults) globalSearchResults.hidden = true;
    clearTimeout(menuCloseTimer);
    menuCloseTimer = 0;
    workspaceMenu.classList.remove('is-closing');
    if (workspaceMenu.open) workspaceMenu.close();
    workspaceMenu.classList.add('is-tour-preview');
    workspaceMenu.show();
    menuTrigger?.setAttribute('aria-expanded', 'true');
  }

  function closeSidebarForTour() {
    if (!workspaceMenu) return;
    workspaceMenu.classList.remove('is-tour-preview', 'is-closing');
    if (workspaceMenu.open) workspaceMenu.close();
    menuTrigger?.setAttribute('aria-expanded', 'false');
  }

  const naraTour = createNaraDashboardTour({
    getUserId: () => currentUser.id,
    isMobile: () => isMobile2DMode(),
    ensureAtlasView: () => {
      if (state.view !== 'atlas') setView('atlas', { fromHistory: true });
    },
    openSidebarForTour,
    closeSidebarForTour,
  });
  window.__sapaStartNaraTour = () => naraTour.start({ force: true });

  let activeViewAnims = [];
  let viewTransitionTimer = 0;
  let hasMountedInitialView = false;

  function openDiscover(countryId) {
    setView('discover', { mapId: countryId, focus: true });
  }

  function writeWorkspaceRoute(method) {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', state.view);
    const countryId = journeyViews.has(state.view) ? state.selectedMapId : state.countryId;
    if (countryId) url.searchParams.set('negara', countryId);
    else url.searchParams.delete('negara');
    if (state.view === 'desk') url.searchParams.set('tahap', state.stageId);
    else url.searchParams.delete('tahap');
    if (url.href !== window.location.href) history[method](history.state, '', url);
  }

  function cancelViewTransitions() {
    if (viewTransitionTimer) {
      clearTimeout(viewTransitionTimer);
      viewTransitionTimer = 0;
    }
    for (const anim of activeViewAnims) {
      anim.cancel();
    }
    activeViewAnims = [];
    dashMainEl?.classList.remove('is-transitioning');
    if (whipVeilEl) {
      whipVeilEl.style.opacity = '0';
      whipVeilEl.style.transform = '';
    }
    for (const [key, panel] of Object.entries(viewPanels)) {
      if (!panel) continue;
      panel.classList.remove('is-leaving', 'is-entering');
      panel.style.transform = '';
      panel.style.opacity = '';
      panel.style.filter = '';
      panel.hidden = key !== state.view;
    }
  }

  function setView(viewName, options = {}) {
    if (!Object.hasOwn(viewPanels, viewName) || !viewPanels[viewName]) return;
    const prevView = state.view;
    const shouldAnimate = hasMountedInitialView && prevView !== viewName && !options.fromHistory &&
      (prevView === 'atlas' || prevView === 'desk') && (viewName === 'atlas' || viewName === 'desk') && !motion.matches;

    cancelViewTransitions();
    if (viewName !== 'atlas') window.__sapaCloseHolidayCard?.();

    state.view = viewName;
    appShell.dataset.view = viewName;
    hasMountedInitialView = true;
    if (Object.hasOwn(options, 'mapId')) state.selectedMapId = options.mapId;
    if (prevView === 'discover' && viewName !== 'discover') starter.close();
    if (prevView === 'basics' && viewName !== 'basics') basics.close();

    document.querySelectorAll('#app-nav [data-nav-view]').forEach(btn => {
      const active = btn.dataset.navView === viewName;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
        const label = btn.querySelector('.workspace-link-copy strong')?.textContent;
        if (workspaceName && label) workspaceName.textContent = label;
      } else {
        btn.removeAttribute('aria-current');
      }
    });
    if (viewName === 'basics' && workspaceName) workspaceName.textContent = 'Bacaan Dasar';

    if (options.countryId && expeditionCountriesById.has(options.countryId)) {
      state.countryId = options.countryId;
      state.stageId = STAGES.some(stage => stage.id === options.stageId)
        ? options.stageId
        : firstUnfinishedStage(progress[options.countryId]);
      state.overview = false;
    } else if (options.stageId && STAGES.some(s => s.id === options.stageId)) {
      state.stageId = options.stageId;
      state.overview = false;
    }

    if (!options.fromHistory && (prevView !== viewName || options.countryId || options.stageId || Object.hasOwn(options, 'mapId'))) {
      writeWorkspaceRoute('pushState');
    }

    const prevPanel = viewPanels[prevView];
    const nextPanel = viewPanels[viewName];

    for (const [key, panel] of Object.entries(viewPanels)) {
      if (!panel) continue;
      if (shouldAnimate && (key === prevView || key === viewName)) {
        panel.hidden = false;
      } else {
        panel.hidden = key !== viewName;
      }
    }

    if (viewName === 'atlas') {
      stopDeskLoop();
      syncAtlasModeLabel();
      world3D?.setAudioPaused?.(isMobile2DMode());
      world3D?.setActiveCountry(state.selectedMapId);
      world3D?.focusCountry(state.selectedMapId);
      atlas2D?.setActiveCountry(state.selectedMapId);
      atlas2D?.focusCountry(state.selectedMapId);
      renderAtlasHud();
      void renderAtlasInspector({ focusDestination: options.focusDestination, focusReading: options.focusReading });
      if (!shouldAnimate) requestAnimationFrame(() => void ensureAtlas3D());
    } else if (viewName === 'desk') {
      stopPinLoop();
      world3D?.setAudioPaused?.(true);
      if (!options.stageId && !isMobile2DMode()) {
        clearTimeout(deskZoomTimer);
        deskZoomTimer = 0;
        state.deskPhase = 'desk';
        state.overview = true;
      } else {
        state.deskPhase = 'open';
        state.overview = false;
      }
      renderDeskView();
      if (!shouldAnimate) requestAnimationFrame(() => void ensureDesk3D());
    } else {
      stopPinLoop();
      stopDeskLoop();
      world3D?.setAudioPaused?.(true);
      if (viewName === 'calendar') journal.renderCalendar();
      if (viewName === 'quest') questController.render();
    }
    rooms.render(viewName);
    renderTopStats();
    if (options.focus) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      dashMainEl?.focus({ preventScroll: true });
    }
    if (viewName === 'discover') void starter.open(state.selectedMapId);
    if (viewName === 'basics') void basics.open(state.selectedMapId, { focus: options.focus });

    if (shouldAnimate && prevPanel && nextPanel) {
      // Opsi A: Camera Dive / Depth Zoom Portal (Sky Peta 3D <-> Desk Meja 3D <-> Close-Up Paspor)
      const divingIn = viewName === 'desk';
      const duration = 620;
      const focusEase = 'cubic-bezier(0.16, 1, 0.3, 1)';
      const exitEase = 'cubic-bezier(0.4, 0, 0.75, 0.25)';

      dashMainEl?.classList.add('is-transitioning');
      prevPanel.classList.add('is-leaving');
      nextPanel.classList.add('is-entering');

      // Outgoing layer: zooms toward camera when diving deeper, or recedes downward when pulling back up
      const outAnim = prevPanel.animate([
        {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1)',
          filter: 'blur(0px) brightness(1)',
        },
        {
          opacity: 0.72,
          transform: divingIn
            ? 'translate3d(0, -0.8%, 0) scale(1.07)'
            : 'translate3d(0, 1.2%, 0) scale(0.93)',
          filter: 'blur(6px) brightness(0.94)',
          offset: 0.44,
        },
        {
          opacity: 0,
          transform: divingIn
            ? 'translate3d(0, -1.8%, 0) scale(1.18)'
            : 'translate3d(0, 2.8%, 0) scale(0.84)',
          filter: 'blur(15px) brightness(0.86)',
        },
      ], { duration: 430, easing: exitEase, fill: 'forwards' });

      // Incoming layer: emerges up from depth when diving deeper, or pulls back wide when ascending
      const inAnim = nextPanel.animate([
        {
          opacity: 0,
          transform: divingIn
            ? 'translate3d(0, 2.6%, 0) scale(0.86)'
            : 'translate3d(0, -1.8%, 0) scale(1.16)',
          filter: 'blur(18px) brightness(1.06)',
        },
        {
          opacity: 0.96,
          transform: divingIn
            ? 'translate3d(0, 0.5%, 0) scale(0.972)'
            : 'translate3d(0, -0.4%, 0) scale(1.028)',
          filter: 'blur(5px) brightness(1.01)',
          offset: 0.42,
        },
        {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1)',
          filter: 'blur(0px) brightness(1)',
        },
      ], { duration, easing: focusEase, fill: 'forwards' });

      // Subtle radial depth-of-field aperture pulse bridging the optical dive
      const anims = [outAnim, inAnim];
      if (whipVeilEl) {
        const veilAnim = whipVeilEl.animate([
          { opacity: 0, transform: divingIn ? 'scale(0.82)' : 'scale(1.32)' },
          { opacity: 0.72, transform: 'scale(1.02)', offset: 0.34 },
          { opacity: 0, transform: divingIn ? 'scale(1.36)' : 'scale(0.84)' },
        ], { duration: 520, easing: focusEase, fill: 'forwards' });
        anims.push(veilAnim);
      }

      activeViewAnims = anims;

      const finish = () => {
        if (state.view !== viewName) return;
        cancelViewTransitions();
    if (viewName !== 'atlas') window.__sapaCloseHolidayCard?.();
        if (viewName === 'atlas') {
          void ensureAtlas3D();
        } else if (viewName === 'desk') {
          void ensureDesk3D();
        }
      };
      inAnim.onfinish = finish;
      viewTransitionTimer = window.setTimeout(finish, duration + 140);
    }
  }

  let menuCloseTimer = 0;
  function closeWorkspaceMenu({ immediate = false } = {}) {
    if (!workspaceMenu || !workspaceMenu.open) return;
    if (immediate || motion.matches) {
      clearTimeout(menuCloseTimer);
      menuCloseTimer = 0;
      workspaceMenu.classList.remove('is-closing');
      workspaceMenu.close();
      return;
    }
    if (workspaceMenu.classList.contains('is-closing')) return;
    workspaceMenu.classList.add('is-closing');
    const finishClose = () => {
      clearTimeout(menuCloseTimer);
      menuCloseTimer = 0;
      workspaceMenu.removeEventListener('animationend', onAnimEnd);
      workspaceMenu.classList.remove('is-closing');
      if (workspaceMenu.open) workspaceMenu.close();
    };
    const onAnimEnd = event => {
      if (event.target === workspaceMenu) finishClose();
    };
    workspaceMenu.addEventListener('animationend', onAnimEnd);
    menuCloseTimer = window.setTimeout(finishClose, 240);
  }

  menuTrigger?.addEventListener('click', () => {
    if (!workspaceMenu) return;
    if (workspaceMenu.classList.contains('is-closing')) {
      clearTimeout(menuCloseTimer);
      menuCloseTimer = 0;
      workspaceMenu.classList.remove('is-closing');
      return;
    }
    if (workspaceMenu.open) return;
    window.__sapaCloseHolidayCard?.();
    if (state.profileOpen) closeProfileDrawer();
    if (globalSearchResults) globalSearchResults.hidden = true;
    workspaceMenu.showModal();
    menuTrigger.setAttribute('aria-expanded', 'true');
  });
  menuClose?.addEventListener('click', () => closeWorkspaceMenu());
  workspaceMenu?.addEventListener('cancel', event => {
    event.preventDefault();
    closeWorkspaceMenu();
  });
  workspaceMenu?.addEventListener('close', () => {
    clearTimeout(menuCloseTimer);
    menuCloseTimer = 0;
    workspaceMenu.classList.remove('is-closing');
    menuTrigger?.setAttribute('aria-expanded', String(workspaceMenu.open));
  });
  workspaceMenu?.addEventListener('click', event => {
    if (event.target !== workspaceMenu) return;
    const rect = workspaceMenu.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) closeWorkspaceMenu();
  });

  sidebarMissionGo?.addEventListener('click', () => {
    closeWorkspaceMenu();
    const c = currentCountry();
    setView('desk', { countryId: c.id, stageId: firstUnfinishedStage(progress[c.id]), focus: true });
  });
  sidebarOpenProfile?.addEventListener('click', () => {
    closeWorkspaceMenu();
    openProfileDrawer();
  });
  sidebarStartTour?.addEventListener('click', () => {
    closeWorkspaceMenu({ immediate: true });
    naraTour.start({ force: true });
  });
  document.getElementById('topbar-nara-guide')?.addEventListener('click', () => {
    naraTour.start({ force: true });
  });

  document.querySelectorAll('[data-nav-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeWorkspaceMenu();
      setView(btn.dataset.navView, { focus: true });
    });
  });

  window.addEventListener('popstate', () => {
    const route = readWorkspaceRoute();
    closeWorkspaceMenu({ immediate: true });
    setView(route.view, { ...route, fromHistory: true, focus: true });
  });

  // ================================================================
  // CLEAN EXPLORER PROFILE DRAWER (SINGLE FOCUSED PANEL - ZERO BLOAT)
  // ================================================================
  function openProfileDrawer() {
    if (!profileDrawer || !profileBackdrop) return;
    window.__sapaCloseHolidayCard?.();
    state.profileOpen = true;
    state.profileTab = 'passport';
    state.editingIdentity = false;
    state.profileFeedback = null;
    state.passwordFeedback = null;
    state.confirmReset = false;
    profileBackdrop.hidden = false;
    profileDrawer.hidden = false;
    profileTriggerBtn?.setAttribute('aria-expanded', 'true');
    renderProfileDrawer();
  }

  function closeProfileDrawer() {
    state.profileOpen = false;
    state.editingIdentity = false;
    state.confirmReset = false;
    if (profileBackdrop) profileBackdrop.hidden = true;
    if (profileDrawer) profileDrawer.hidden = true;
    profileTriggerBtn?.setAttribute('aria-expanded', 'false');
  }

  profileTriggerBtn?.addEventListener('click', () => {
    if (state.profileOpen) closeProfileDrawer();
    else openProfileDrawer();
  });
  profileBackdrop?.addEventListener('click', closeProfileDrawer);

  function renderProfileDrawer() {
    if (!state.profileOpen || !profileDrawerHead || !profileDrawerBody) return;

    const questSnap = questController?.getSummary?.() ?? { completedToday: 0, totalMissions: 3, totalXp: 0 };
    const snap = activity.snapshot();
    const journey = snap.journey;
    const combinedXp = journey.xp + questSnap.totalXp;
    const deskXp = computeTotalXp(progress);
    const totalXp = Math.max(combinedXp, deskXp + questSnap.totalXp);
    const stampedCount = expeditionCountries.filter(c => progress[c.id]?.stamped).length;
    const exploredCount = new Set([...(extras.visitedCountries || []), ...(journey.stamps || [])]).size;
    const xpPct = journey.nextLevelXp > journey.levelStartXp
      ? Math.max(8, Math.min(100, Math.round(((combinedXp - journey.levelStartXp) / (journey.nextLevelXp - journey.levelStartXp)) * 100)))
      : 100;
    const tone = AVATAR_TONES[prefs.avatarTone] || AVATAR_TONES.brass;
    const providerLabel = currentUser.provider === 'google' ? 'Akun Google' : 'Akun Email';
    const isLocalEmail = currentUser.provider !== 'google';
    const isPassportTab = state.profileTab !== 'prefs';

    profileDrawerHead.innerHTML = `
      <div class="profile-head-row">
        <div class="profile-identity">
          <span class="profile-big-avatar" style="background:${tone.bg};color:${tone.ink};" aria-hidden="true">
            ${escapeHtml(displayName.trim().charAt(0).toUpperCase() || 'N')}
          </span>
          <div class="profile-id-copy">
            <div class="profile-id-name-row">
              <h2 class="profile-id-title" id="profile-drawer-title">${escapeHtml(displayName)}</h2>
              <button
                type="button"
                class="profile-edit-toggle${state.editingIdentity ? ' is-active' : ''}"
                id="profile-edit-toggle"
                aria-label="Ubah nama panggilan dan warna avatar"
                title="Ubah nama &amp; avatar"
              >&#9998;</button>
            </div>
            <p class="profile-id-meta">
              <span class="profile-provider-badge">${escapeHtml(providerLabel)}</span>
              ${currentUser.email ? `<span>${escapeHtml(currentUser.email)}</span>` : ''}
            </p>
          </div>
        </div>
        <button type="button" class="profile-close-btn" id="profile-close-btn" aria-label="Tutup panel profil">&#10005;</button>
      </div>

      <div class="profile-tab-bar" role="tablist" aria-label="Bagian paspor dan pengaturan">
        <button type="button" role="tab" class="profile-tab-btn${isPassportTab ? ' is-active' : ''}" data-profile-tab="passport" aria-selected="${isPassportTab ? 'true' : 'false'}">
          Paspor Saya
        </button>
        <button type="button" role="tab" class="profile-tab-btn${!isPassportTab ? ' is-active' : ''}" data-profile-tab="prefs" aria-selected="${!isPassportTab ? 'true' : 'false'}">
          Pengaturan
        </button>
      </div>
    `;

    document.getElementById('profile-close-btn')?.addEventListener('click', closeProfileDrawer);
    document.getElementById('profile-edit-toggle')?.addEventListener('click', () => {
      state.profileTab = 'passport';
      state.editingIdentity = !state.editingIdentity;
      state.profileFeedback = null;
      renderProfileDrawer();
      if (state.editingIdentity) document.getElementById('pref-name')?.focus();
    });
    profileDrawerHead.querySelectorAll('[data-profile-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.profileTab = btn.dataset.profileTab;
        if (state.profileTab === 'prefs') state.editingIdentity = false;
        renderProfileDrawer();
      });
    });

    if (isPassportTab) {
      profileDrawerBody.innerHTML = `
        ${state.editingIdentity ? `
          <form id="profile-identity-form" class="passport-edit-box">
            <div class="pref-field">
              <label for="pref-name">Nama panggilan (disapa oleh Nara)</label>
              <div class="pref-inline-row">
                <input id="pref-name" class="pref-input" type="text" maxlength="40" value="${escapeHtml(displayName)}" required>
                <button type="submit" class="cta-primary" style="padding:0 15px;height:40px;">Simpan</button>
              </div>
            </div>
            <div class="avatar-color-row">
              <span style="font-size:12.5px;font-weight:700;color:var(--ink);">Warna avatar</span>
              <div class="avatar-dots">
                ${Object.entries(AVATAR_TONES).map(([key, t]) => `
                  <button
                    type="button"
                    class="avatar-dot-btn${prefs.avatarTone === key ? ' is-active' : ''}"
                    data-avatar-tone="${key}"
                    style="background:${t.bg};"
                    title="${escapeHtml(t.label)}"
                    aria-label="Warna avatar ${escapeHtml(t.label)}"
                  ></button>
                `).join('')}
              </div>
            </div>
            ${state.profileFeedback ? `
              <div class="feedback-banner ${state.profileFeedback.ok ? 'is-success' : 'is-wrong'}">
                ${escapeHtml(state.profileFeedback.text)}
              </div>
            ` : ''}
          </form>
        ` : (state.profileFeedback ? `
          <div class="feedback-banner ${state.profileFeedback.ok ? 'is-success' : 'is-wrong'}">
            ${escapeHtml(state.profileFeedback.text)}
          </div>
        ` : '')}

        <section class="passport-book-card" aria-label="Ringkasan Paspor Ekspedisi">
          <div class="passport-book-top">
            <div>
              <span class="passport-book-kicker">Paspor Ekspedisi Asia</span>
              <h3 class="passport-book-rank">Lv. ${journey.level} · ${escapeHtml(journey.levelName)}</h3>
            </div>
            <span class="passport-xp-badge">${totalXp} XP</span>
          </div>
          <div class="passport-xp-track" aria-hidden="true"><i style="width:${xpPct}%"></i></div>

          <div class="passport-stat-grid">
            <div class="passport-stat">
              <span>Negara dijelajahi</span>
              <strong>${exploredCount} <small>/ 48</small></strong>
            </div>
            <div class="passport-stat">
              <span>Quest hari ini</span>
              <strong>${questSnap.completedToday} <small>/ ${questSnap.totalMissions}</small></strong>
            </div>
            <div class="passport-stat">
              <span>Stempel Meja</span>
              <strong>${stampedCount} <small>/ ${expeditionCountries.length}</small></strong>
            </div>
            <div class="passport-stat">
              <span>Runtutan aktif</span>
              <strong>${snap.streak} <small>hari</small></strong>
            </div>
          </div>

          <div class="passport-stamps-row" aria-label="Stempel negara ekspedisi">
            ${expeditionCountries.map(c => {
              const done = Boolean(progress[c.id]?.stamped);
              return `
                <button type="button" class="passport-stamp-chip${done ? ' is-stamped' : ''}" data-passport-country="${c.id}">
                  <span class="passport-stamp-dot" aria-hidden="true">${done ? '&#10003;' : '&#9675;'}</span>
                  <span>${escapeHtml(c.name)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <div class="passport-quick-actions">
          <button type="button" class="passport-action-btn" id="passport-goto-calendar">
            <span><strong>Kalender &amp; Jejak Belajar</strong><small>Lihat riwayat belajar harianmu</small></span>
            <span aria-hidden="true">&#8594;</span>
          </button>
          <button type="button" class="passport-action-btn" id="passport-start-tour">
            <span><strong>Ulangi Tur Nara</strong><small>Kenalan ulang dengan ruang Dashboard</small></span>
            <span aria-hidden="true">&#8594;</span>
          </button>
        </div>

        <div class="profile-footer-stack">
          <div class="profile-sub-actions">
            <a class="profile-text-btn" href="/landing/">&#8592; Beranda Sapa Asia</a>
            <button type="button" class="profile-text-btn" id="passport-open-settings">Buka Pengaturan &#8594;</button>
          </div>
          <button type="button" class="cta-danger" id="account-logout-btn">
            Keluar dari Akun
          </button>
        </div>
      `;

      profileDrawerBody.querySelectorAll('[data-avatar-tone]').forEach(btn => {
        btn.addEventListener('click', () => {
          prefs.avatarTone = btn.dataset.avatarTone;
          persistPrefs();
          syncUserIdentityChrome();
          renderProfileDrawer();
        });
      });

      document.getElementById('profile-identity-form')?.addEventListener('submit', event => {
        event.preventDefault();
        const nextName = document.getElementById('pref-name')?.value?.trim() || '';
        const res = updateCurrentUserProfile({ name: nextName });
        if (!res.ok) {
          state.profileFeedback = { ok: false, text: res.error };
          renderProfileDrawer();
          return;
        }
        currentUser = res.user;
        syncUserIdentityChrome();
        state.editingIdentity = false;
        state.profileFeedback = { ok: true, text: 'Nama panggilan diperbarui.' };
        renderProfileDrawer();
      });

      profileDrawerBody.querySelectorAll('[data-passport-country]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.passportCountry;
          closeProfileDrawer();
          setView('desk', { countryId: cid, focus: true });
        });
      });

      document.getElementById('passport-goto-calendar')?.addEventListener('click', () => {
        closeProfileDrawer();
        setView('calendar', { focus: true });
      });

      document.getElementById('passport-start-tour')?.addEventListener('click', () => {
        closeProfileDrawer();
        naraTour.start({ force: true });
      });

      document.getElementById('passport-open-settings')?.addEventListener('click', () => {
        state.profileTab = 'prefs';
        renderProfileDrawer();
      });

      document.getElementById('account-logout-btn')?.addEventListener('click', () => {
        logout();
        window.location.assign('/masuk');
      });
      return;
    }

    // TAB 2: PENGATURAN
    profileDrawerBody.innerHTML = `
      <div class="pref-group">
        <h3 class="pref-group-title">Tampilan &amp; Audio</h3>

        <div class="pref-field">
          <label>Tema Dashboard</label>
          <div class="seg-row seg-row--2">
            <button type="button" class="seg-btn${prefs.theme !== 'dark' ? ' is-active' : ''}" data-pref-theme="light">Siang Hangat</button>
            <button type="button" class="seg-btn${prefs.theme === 'dark' ? ' is-active' : ''}" data-pref-theme="dark">Studio Malam</button>
          </div>
        </div>

        ${isMobile2DMode() ? '' : `
        <div class="pref-field">
          <label>Suasana Meja Misi 3D</label>
          <div class="seg-row seg-row--2">
            <button type="button" class="seg-btn${prefs.deskLighting === 'day' ? ' is-active' : ''}" data-pref-lighting="day">Siang Hangat</button>
            <button type="button" class="seg-btn${prefs.deskLighting === 'studio' ? ' is-active' : ''}" data-pref-lighting="studio">Studio Malam</button>
          </div>
        </div>
        `}

        <div class="pref-field">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <label>Kecepatan Suara Sapaan</label>
            <button type="button" class="cta-secondary" style="padding:4px 10px;font-size:11.5px;" id="pref-test-audio">
              ${SPEAKER_ICON} Uji
            </button>
          </div>
          <div class="seg-row">
            <button type="button" class="seg-btn${prefs.audioRate === 0.78 ? ' is-active' : ''}" data-pref-rate="0.78">Lambat</button>
            <button type="button" class="seg-btn${prefs.audioRate === 0.94 ? ' is-active' : ''}" data-pref-rate="0.94">Normal</button>
            <button type="button" class="seg-btn${prefs.audioRate === 1.08 ? ' is-active' : ''}" data-pref-rate="1.08">Cepat</button>
          </div>
        </div>
      </div>

      <div class="pref-group">
        <h3 class="pref-group-title">Bantuan &amp; Panduan</h3>

        <div class="toggle-row">
          <div class="toggle-copy">
            <strong>Tur Produk Nara</strong>
            <p>Kenalan ulang langkah demi langkah dengan semua ruang di Dashboard.</p>
          </div>
          <button type="button" class="cta-secondary" id="dashboard-tour-replay-btn">Mulai Tur</button>
        </div>
      </div>

      ${isLocalEmail ? `
        <details class="profile-details"${state.passwordFeedback ? ' open' : ''}>
          <summary>Ubah Kata Sandi</summary>
          <form id="account-password-form" class="profile-details-form">
            <input id="pass-current" class="pref-input" type="password" autocomplete="current-password" placeholder="Kata sandi saat ini" required>
            <input id="pass-new" class="pref-input" type="password" autocomplete="new-password" placeholder="Kata sandi baru (min. 6 karakter)" required>
            ${state.passwordFeedback ? `
              <div class="feedback-banner ${state.passwordFeedback.ok ? 'is-success' : 'is-wrong'}">
                ${escapeHtml(state.passwordFeedback.text)}
              </div>
            ` : ''}
            <button type="submit" class="cta-secondary">Perbarui Kata Sandi</button>
          </form>
        </details>
      ` : ''}

      <div class="profile-footer-stack">
        ${state.confirmReset ? `
          <div class="danger-zone">
            <strong>Hapus semua XP, Quest &amp; stempel Paspor?</strong>
            <div class="stage-action-row">
              <button type="button" class="cta-danger" id="account-reset-confirm" style="flex:1;">Ya, Reset</button>
              <button type="button" class="cta-secondary" id="account-reset-cancel">Batal</button>
            </div>
          </div>
        ` : `
          <div class="profile-sub-actions">
            <a class="profile-text-btn" href="/landing/">&#8592; Beranda Sapa Asia</a>
            <button type="button" class="profile-text-btn is-danger" id="account-reset-ask">Reset Progres</button>
          </div>
        `}

        <button type="button" class="cta-danger" id="account-logout-btn">
          Keluar dari Akun
        </button>
      </div>
    `;

    profileDrawerBody.querySelectorAll('[data-pref-theme]').forEach(btn => {
      btn.addEventListener('click', () => {
        applyDashboardTheme(btn.dataset.prefTheme, { persist: true });
        renderProfileDrawer();
      });
    });

    profileDrawerBody.querySelectorAll('[data-pref-lighting]').forEach(btn => {
      btn.addEventListener('click', () => {
        prefs.deskLighting = btn.dataset.prefLighting;
        persistPrefs();
        if (state.view === 'desk') void ensureDesk3D();
        renderProfileDrawer();
      });
    });

    profileDrawerBody.querySelectorAll('[data-pref-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        prefs.audioRate = Number(btn.dataset.prefRate);
        persistPrefs();
        renderProfileDrawer();
      });
    });

    document.getElementById('pref-test-audio')?.addEventListener('click', event => {
      speak('すみません', 'ja-JP', event.currentTarget);
    });

    document.getElementById('dashboard-tour-replay-btn')?.addEventListener('click', () => {
      closeProfileDrawer();
      naraTour.start({ force: true });
    });

    document.getElementById('account-password-form')?.addEventListener('submit', async event => {
      event.preventDefault();
      const currentPassword = document.getElementById('pass-current')?.value || '';
      const newPassword = document.getElementById('pass-new')?.value || '';
      const res = await changeLocalPassword({ currentPassword, newPassword });
      state.passwordFeedback = res.ok
        ? { ok: true, text: 'Kata sandi diperbarui.' }
        : { ok: false, text: res.error };
      renderProfileDrawer();
    });

    document.getElementById('account-reset-ask')?.addEventListener('click', () => {
      state.confirmReset = true;
      renderProfileDrawer();
    });
    document.getElementById('account-reset-cancel')?.addEventListener('click', () => {
      state.confirmReset = false;
      renderProfileDrawer();
    });
    document.getElementById('account-reset-confirm')?.addEventListener('click', () => {
      for (const c of expeditionCountries) {
        progress[c.id] = { journal: false, training: false, dialogue: false, mission: false, missionStep: 0, stamped: false };
      }
      extras.savedPhrases = [];
      extras.masteredCards = [];
      extras.visitedCountries = [];
      extras.bestStreak = 0;
      extras.drillCorrect = 0;
      resetQuestState(currentUser.id);
      rooms.reset?.();
      state.listenPick = {};
      state.buildTiles = {};
      state.buildFeedback = {};
      state.dialogueTurn = {};
      state.dialogueLog = {};
      state.routeFeedback = {};
      state.confirmReset = false;
      persistProgress();
      persistExtras();
      renderTopStats();
      if (state.view === 'atlas') {
        renderAtlasHud();
        void renderAtlasInspector();
      } else if (state.view === 'desk') {
        renderDeskView();
        syncDesk3D();
      } else if (state.view === 'calendar') {
        journal.renderCalendar();
      } else if (state.view === 'quest') {
        questController.render();
      } else {
        rooms.render('atlas');
        rooms.render(state.view);
      }
      renderProfileDrawer();
    });

    document.getElementById('account-logout-btn')?.addEventListener('click', () => {
      logout();
      window.location.assign('/masuk');
    });
  }

  // Global keyboard shortcuts
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || workspaceMenu?.open || event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (event.key === 'Escape') {
      if (state.profileOpen) {
        closeProfileDrawer();
        return;
      }
      if (state.view === 'atlas' && state.selectedMapId) {
        void selectMapCountry(null);
        return;
      }
      return;
    }

    if (!prefs.keyboardShortcuts || state.profileOpen) return;

    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      globalSearchInput?.focus();
      return;
    }
    if (isTyping) return;

    if (state.view === 'desk') {
      if (event.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
        if (state.stageId === 'listen') {
          event.preventDefault();
          document.getElementById('listen-main-audio')?.click();
        } else if (state.stageId === 'build') {
          event.preventDefault();
          document.getElementById('build-target-audio')?.click();
        }
      } else if (event.key === '1' || event.key === '2' || event.key === '3') {
        const idx = Number(event.key) - 1;
        const buttons = stageBody?.querySelectorAll('.option-card');
        if (buttons?.[idx]) {
          event.preventDefault();
          buttons[idx].click();
        }
      }
    }
  });

  motion.addEventListener('change', () => syncDesk3D());

  async function loadCatalog() {
    state.catalogStatus = 'loading';
    const profileIndex = fetch('/landing/profile/index.json')
      .then(response => response.ok ? response.json() : null)
      .catch(() => null);
    try {
      const response = await fetch('/assets/geo/country-catalog.json');
      if (!response.ok) throw new Error('Katalog negara tidak tersedia');
      const data = await response.json();
      const countries = Array.isArray(data.countries) ? data.countries : [];
      const valid = new Map();
      for (const country of countries) {
        if (typeof country?.id !== 'string' || !/^[A-Z]{3}$/.test(country.id)
            || typeof country.name !== 'string' || !country.name.trim()
            || !REGIONS.slice(1).includes(country.region) || valid.has(country.id)) continue;
        valid.set(country.id, { ...country, name: country.name.trim() });
      }
      if (!valid.size) throw new Error('Katalog negara kosong');
      state.catalog = [...valid.values()];
      state.catalogStatus = valid.size === 48 && countries.length === valid.size ? 'ready' : 'partial';
    } catch {
      state.catalog = FALLBACK_CATALOG.map(d => ({ id: d.id, name: d.name, region: d.region }));
      state.catalogStatus = state.catalog.length ? 'partial' : 'error';
    }
    const previouslyAvailable = state.catalogById.has(state.selectedMapId);
    state.catalogById = new Map(state.catalog.map(country => [country.id, country]));
    if ((state.catalogStatus === 'ready' || previouslyAvailable) && state.selectedMapId && !state.catalogById.has(state.selectedMapId)) {
      state.selectedMapId = null;
      writeWorkspaceRoute('replaceState');
      world3D?.setActiveCountry(null);
      world3D?.focusCountry(null);
    }
    if (globalSearchInput && document.activeElement === globalSearchInput) renderGlobalSearch();
    if (atlas2D) atlas2D.resize();
    if (!appShell.hidden && state.view === 'atlas') {
      renderAtlasHud();
      void renderAtlasInspector();
    } else if (!appShell.hidden && state.view === 'quest') {
      questController.render();
    } else if (!appShell.hidden && state.view === 'discover') {
      void starter.open(state.selectedMapId);
    }
    const index = await profileIndex;
    if (Array.isArray(index?.completeIds)) {
      state.completeIds = new Set(index.completeIds);
      if (state.view === 'atlas' && !appShell.hidden) renderAtlasHud();
    }
  }

  renderTopStats();
  syncAtlasModeLabel();
  appShell.dataset.guidance = prefs.guidance ?? 'guided';
  appShell.hidden = false;
  setView(state.view, { fromHistory: true });
  naraTour.scheduleAutoStart(700);
  if (document.activeElement === globalSearchInput) renderGlobalSearch();
  document.fonts?.ready?.then(() => syncRegionBarThumb(true));
  void loadCatalog();
}

bootDashboard();
