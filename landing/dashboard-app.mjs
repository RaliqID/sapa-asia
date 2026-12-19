import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import {
  changeLocalPassword,
  getCurrentUser,
  loadUserExpedition,
  logout,
  saveUserExpedition,
  updateCurrentUserProfile,
} from './auth.mjs';
import { createExpeditionView } from './expedition-table.mjs';
import { mountWorld } from './world-scene.mjs';
import { countrySlug } from './profile/slug.mjs';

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

const DRILL_ITEMS = Object.values(FEATURED_LAB);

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
    return isMobile
      ? { pos: [0, 9.4, 8.2], look: [0, 0.06, 0.2] }
      : { pos: [1.85, 8.8, 7.65], look: [1.15, 0.08, -0.1] };
  }
  if (stageId === 'listen' || stageId === 'build') {
    return isMobile
      ? { pos: [-2.95, 6.2, 5.8], look: [-3.1, 0.14, 0.25] }
      : { pos: [-1.1, 5.55, 4.85], look: [-1.95, 0.14, -0.58] };
  }
  if (stageId === 'dialogue' || stageId === 'route') {
    return isMobile
      ? { pos: [0.18, 6.0, 5.75], look: [0.18, 0.16, 0.2] }
      : { pos: [1.65, 5.2, 4.9], look: [1.18, 0.16, -0.52] };
  }
  return isMobile
    ? { pos: [3.85, 6.0, 5.8], look: [3.85, 0.18, 0.2] }
    : { pos: [5.45, 5.25, 4.9], look: [4.82, 0.18, -0.48] };
}

const AVATAR_TONES = {
  brass: { label: 'Emas', bg: '#eab354', ink: '#12261f' },
  emerald: { label: 'Zamrud', bg: '#2aa377', ink: '#ffffff' },
  terracotta: { label: 'Terakota', bg: '#d96c45', ink: '#ffffff' },
  ocean: { label: 'Samudra', bg: '#4b8cc7', ink: '#ffffff' },
};

const DEFAULT_PREFS = {
  bio: '',
  avatarTone: 'brass',
  favoriteRegion: 'Asia Timur',
  dailyGoal: 2,
  showMapPins: true,
  showNaraGuide: true,
  deskLighting: 'day', // 'day' | 'studio'
  startCleanView: false,
  defaultTab: 'atlas', // 'atlas' | 'desk' | 'practice'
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
      deskLighting: raw.deskLighting === 'studio' ? 'studio' : 'day',
      defaultTab: ['atlas', 'desk', 'practice'].includes(raw.defaultTab) ? raw.defaultTab : 'atlas',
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
  } catch {
    // Ignore storage quota issues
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
      bestStreak: Number(raw.bestStreak) || 0,
      drillCorrect: Number(raw.drillCorrect) || 0,
    };
  } catch {
    return { savedPhrases: [], masteredCards: [], bestStreak: 0, drillCorrect: 0 };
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

function createDrillQuestion(excludeId = '') {
  const pool = DRILL_ITEMS.filter(item => item.id !== excludeId);
  const target = pool[Math.floor(Math.random() * pool.length)] || DRILL_ITEMS[0];
  const distractors = DRILL_ITEMS
    .filter(item => item.id !== target.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);
  const options = [target, ...distractors].sort(() => Math.random() - 0.5);
  return { target, options, pickedId: null, correct: null };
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
    atlas: document.getElementById('view-atlas'),
    desk: document.getElementById('view-desk'),
    practice: document.getElementById('view-practice'),
  };

  // Topbar & Profile Drawer refs
  const profileTriggerBtn = document.getElementById('studio-profile-btn');
  const userAvatar = document.getElementById('studio-user-avatar');
  const userName = document.getElementById('studio-user-name');
  const topbarXpValue = document.getElementById('topbar-xp-value');
  const navDeskCount = document.getElementById('nav-desk-count');
  const navPhraseCount = document.getElementById('nav-phrase-count');
  const globalSearchInput = document.getElementById('global-search-input');
  const globalSearchResults = document.getElementById('global-search-results');

  const profileBackdrop = document.getElementById('profile-drawer-backdrop');
  const profileDrawer = document.getElementById('profile-drawer');
  const profileDrawerHead = document.getElementById('profile-drawer-head');
  const profileTabsNav = document.getElementById('profile-tabs');
  const profileDrawerBody = document.getElementById('profile-drawer-body');

  // Atlas 3D refs
  const atlasStage = document.getElementById('atlas-stage');
  const atlasCanvas = document.getElementById('atlas-canvas');
  const atlasPinsLayer = document.getElementById('atlas-pins-layer');
  const atlasHoverTip = document.getElementById('atlas-hover-tip');
  const atlasRegionBar = document.getElementById('atlas-region-bar');
  const atlasRegionList = document.getElementById('atlas-region-list');
  const atlasCleanBtn = document.getElementById('atlas-clean-view-btn');
  const atlasCleanExitBtn = document.getElementById('atlas-clean-exit-btn');
  const atlasNaraPill = document.getElementById('atlas-nara-pill');
  const atlasNaraKicker = document.getElementById('atlas-nara-kicker');
  const atlasNaraText = document.getElementById('atlas-nara-text');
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
    if (userName) userName.textContent = displayName;
    if (userAvatar) {
      userAvatar.textContent = displayName.trim().charAt(0).toUpperCase() || 'N';
      userAvatar.style.background = tone.bg;
      userAvatar.style.color = tone.ink;
    }
  }
  syncUserIdentityChrome();

  const progress = normalizeProgress(
    loadUserExpedition(currentUser.id, expeditionCountries.map(c => c.id)),
  );
  const extras = loadExtras(currentUser.id);

  const params = new URLSearchParams(window.location.search);
  const reqCountry = params.get('negara')?.toUpperCase();
  const reqView = params.get('tab');
  const initialCountry = expeditionCountriesById.has(reqCountry) ? reqCountry : expeditionCountries[0].id;
  const initialView = ['atlas', 'desk', 'practice'].includes(reqView)
    ? reqView
    : (expeditionCountriesById.has(reqCountry) ? 'desk' : prefs.defaultTab);

  const state = {
    view: initialView,
    // Profile drawer state
    profileOpen: false,
    profileTab: 'profile', // 'profile' | 'prefs' | 'account'
    profileFeedback: null,
    passwordFeedback: null,
    confirmReset: false,
    // 48-country catalog & Atlas 3D state
    catalog: [],
    catalogById: new Map(),
    completeIds: new Set(Object.keys(FEATURED_LAB)),
    cardCache: new Map(),
    activeRegion: 'Semua',
    regionListOpen: false,
    cleanView: Boolean(prefs.startCleanView && initialView === 'atlas'),
    questsOpen: false,
    selectedMapId: null, // null = panorama overview, or ISO3 like 'JPN'/'TUR'/'IND'
    hoveredMapId: null,
    // Meja 3D state
    countryId: initialCountry,
    stageId: firstUnfinishedStage(progress[initialCountry]),
    overview: false,
    listenPick: {},
    buildTiles: {},
    buildFeedback: {},
    dialogueTurn: {},
    dialogueLog: {},
    dialogueHintOpen: {},
    dialogueReplaying: {},
    routeFeedback: {},
    // Practice state
    drillMode: 'quiz',
    drillStreak: 0,
    drillQuestion: createDrillQuestion(),
    cardIndex: 0,
    cardFlipped: false,
  };

  function persistProgress() { saveUserExpedition(currentUser.id, progress); }
  function persistExtras() { saveExtras(currentUser.id, extras); }
  function persistPrefs() { saveUserPrefs(currentUser.id, prefs); }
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
    return [...set].filter(id => id in FEATURED_LAB);
  }

  // ================================================================
  // LIVE 3D ASIA CONTINENT MAP (world-scene.mjs) + PROJECTED PINS
  // ================================================================
  let world3D = null;
  let worldInitPromise = null;
  let pinRafId = 0;
  let arrivalPlayed = false;

  function renderAtlasPinsDom() {
    if (!atlasPinsLayer) return;
    atlasPinsLayer.innerHTML = DRILL_ITEMS.map(item => {
      const expEntry = progress[item.id];
      const isFlagship = Boolean(expEntry);
      const isDone = Boolean(expEntry?.stamped);
      const badge = isFlagship ? (isDone ? '✓' : `${countCountryDone(expEntry)}/4`) : '';
      return `
        <button
          type="button"
          class="map-pin${isFlagship ? '' : ' map-pin--audio'}${isDone ? ' is-done' : ''}"
          data-map-pin="${item.id}"
          aria-label="Zoom ke ${escapeHtml(item.name)} di Peta 3D"
        >
          <span class="map-pin-dot" aria-hidden="true"></span>
          <span>${escapeHtml(item.name)}</span>
          ${badge ? `<span class="map-pin-badge">${escapeHtml(badge)}</span>` : ''}
        </button>
      `;
    }).join('');

    atlasPinsLayer.querySelectorAll('[data-map-pin]').forEach(btn => {
      btn.addEventListener('click', event => {
        event.stopPropagation();
        void selectMapCountry(btn.dataset.mapPin);
      });
    });
  }

  function updatePinPositions() {
    if (!world3D || !atlasPinsLayer || state.view !== 'atlas') return;
    const showPins = prefs.showMapPins && !state.selectedMapId && !state.cleanView;
    atlasPinsLayer.hidden = !showPins;
    if (!showPins) return;
    const stageRect = atlasStage.getBoundingClientRect();
    const buttons = atlasPinsLayer.querySelectorAll('[data-map-pin]');
    for (const btn of buttons) {
      const item = FEATURED_LAB[btn.dataset.mapPin];
      if (!item?.coords) continue;
      const pt = world3D.projectCountryPoint(item.coords[0], item.coords[1]);
      if (!pt) {
        btn.style.opacity = '0';
        btn.style.pointerEvents = 'none';
        continue;
      }
      const [ox, oy] = item.pinOffset || [0, 0];
      let x = pt.x - stageRect.left + ox;
      const y = pt.y - stageRect.top + oy;
      const rightLimit = stageRect.width - 24 - btn.offsetWidth * 0.5;
      if (x > rightLimit) x = rightLimit;
      const inside = x > 20 && y > 20 && y < stageRect.height - 20;
      btn.style.opacity = inside ? '1' : '0';
      btn.style.pointerEvents = inside ? 'auto' : 'none';
      btn.style.transform = `translate3d(${(x - btn.offsetWidth * 0.5).toFixed(1)}px, ${(y - btn.offsetHeight - 6).toFixed(1)}px, 0)`;
    }
  }

  function stopPinLoop() {
    if (pinRafId) {
      cancelAnimationFrame(pinRafId);
      pinRafId = 0;
    }
  }

  function startPinLoop() {
    if (pinRafId || !world3D || state.view !== 'atlas') return;
    const loop = () => {
      pinRafId = 0;
      if (!world3D || state.view !== 'atlas') return;
      updatePinPositions();
      if (!state.selectedMapId) {
        pinRafId = requestAnimationFrame(loop);
      }
    };
    pinRafId = requestAnimationFrame(loop);
  }

  async function ensureAtlas3D() {
    if (world3D) {
      world3D.resize();
      world3D.setProgress(1);
      if (state.selectedMapId) {
        world3D.setActiveCountry(state.selectedMapId);
        world3D.focusCountry(state.selectedMapId);
      }
      updatePinPositions();
      startPinLoop();
      return;
    }
    if (worldInitPromise) return worldInitPromise;
    worldInitPromise = (async () => {
      try {
        world3D = await mountWorld(atlasCanvas, { mutePlane: true });
        world3D.resize();
        atlasStage.dataset.atlasState = 'ready';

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
              if (t < 1 && state.view === 'atlas' && !state.selectedMapId) {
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
    if (world3D && state.view === 'atlas') {
      world3D.resize();
      world3D.setProgress(1);
    }
  }).observe(atlasStage);

  // Pointer hover + click-to-zoom on ANY of the 48 countries on the 3D map
  let mapDownPos = null;
  atlasCanvas.addEventListener('pointerdown', event => {
    mapDownPos = { x: event.clientX, y: event.clientY };
  });

  atlasCanvas.addEventListener('pointermove', event => {
    if (!world3D || state.view !== 'atlas') return;
    const hitId = world3D.pickCountry(event.clientX, event.clientY);
    state.hoveredMapId = hitId;
    atlasCanvas.classList.toggle('is-hovering', Boolean(hitId));
    world3D.setActiveCountry(hitId || state.selectedMapId || null);

    if (hitId && atlasHoverTip && !state.cleanView) {
      const c = state.catalogById.get(hitId);
      atlasHoverTip.textContent = c ? `${c.name} · ${c.region}` : hitId;
      atlasHoverTip.style.left = `${event.clientX}px`;
      atlasHoverTip.style.top = `${event.clientY}px`;
      atlasHoverTip.hidden = false;
    } else if (atlasHoverTip) {
      atlasHoverTip.hidden = true;
    }
  });

  atlasCanvas.addEventListener('pointerleave', () => {
    state.hoveredMapId = null;
    atlasCanvas.classList.remove('is-hovering');
    if (atlasHoverTip) atlasHoverTip.hidden = true;
    world3D?.setActiveCountry(state.selectedMapId || null);
  });

  atlasCanvas.addEventListener('click', event => {
    if (!world3D || state.view !== 'atlas') return;
    if (mapDownPos && Math.hypot(event.clientX - mapDownPos.x, event.clientY - mapDownPos.y) > 8) return;
    const hitId = world3D.pickCountry(event.clientX, event.clientY);
    if (hitId) {
      void selectMapCountry(hitId);
    } else if (state.selectedMapId) {
      void selectMapCountry(null);
    }
  });

  async function selectMapCountry(countryId) {
    state.selectedMapId = countryId || null;
    state.regionListOpen = false;
    if (state.view !== 'atlas') setView('atlas');
    world3D?.setActiveCountry(state.selectedMapId);
    world3D?.focusCountry(state.selectedMapId);
    renderAtlasHud();
    updatePinPositions();
    if (!state.selectedMapId) startPinLoop();
    await renderAtlasInspector();
  }

  function setCleanView(enabled) {
    state.cleanView = Boolean(enabled);
    appShell.classList.toggle('is-clean-view', state.cleanView);
    if (atlasCleanBtn) atlasCleanBtn.setAttribute('aria-pressed', state.cleanView ? 'true' : 'false');
    if (atlasCleanExitBtn) atlasCleanExitBtn.hidden = !state.cleanView;
    if (atlasHoverTip && state.cleanView) atlasHoverTip.hidden = true;
    if (state.cleanView) {
      state.regionListOpen = false;
      state.questsOpen = false;
    }
    updatePinPositions();
    requestAnimationFrame(() => {
      if (world3D && state.view === 'atlas') {
        world3D.resize();
        world3D.setProgress(1);
        updatePinPositions();
        if (!state.selectedMapId && !state.cleanView) startPinLoop();
      }
    });
  }

  atlasCleanBtn?.addEventListener('click', () => setCleanView(true));
  atlasCleanExitBtn?.addEventListener('click', () => setCleanView(false));

  atlasResetZoom?.addEventListener('click', () => {
    void selectMapCountry(null);
  });

  // Reusable GPU sliding-pill indicator helper (used for Region Bar + Top 3-Mode Nav)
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

  const modeNavEl = document.getElementById('app-nav');
  let modeThumbInited = false;
  function syncModeNavThumb(instant = false) {
    const activeBtn = modeNavEl?.querySelector('.mode-btn.is-active');
    if (!activeBtn) return;
    syncSlidingThumb(modeNavEl, activeBtn, 'mode-nav-thumb', instant || !modeThumbInited);
    modeThumbInited = true;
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
    syncModeNavThumb(true);
    syncRegionBarThumb(true);
  });

  // ================================================================
  // ATLAS 3D HUD: REGION FILTER, NARA PILL & FLOATING INSPECTOR
  // ================================================================
  function renderAtlasHud() {
    renderAtlasPinsDom();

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
            <span>${escapeHtml(state.activeRegion)} · ${items.length} negara (klik untuk zoom 3D)</span>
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

    // Bottom-left Contextual Nara Pill (respects prefs.showNaraGuide, always visible when zoomed so Reset Peta is reachable)
    const selCountry = state.selectedMapId ? state.catalogById.get(state.selectedMapId) : null;
    if (atlasNaraPill) atlasNaraPill.hidden = !prefs.showNaraGuide && !state.selectedMapId;
    if (atlasResetZoom) atlasResetZoom.hidden = !state.selectedMapId;
    if (atlasNaraKicker && atlasNaraText) {
      if (selCountry) {
        const hasMission = expeditionCountriesById.has(selCountry.id);
        atlasNaraKicker.textContent = `Fokus 3D · ${selCountry.name}`;
        atlasNaraText.textContent = hasMission
          ? `${selCountry.name} punya Misi Meja 3D penuh! Putar sapaan atau langsung tekan Mainkan Misi di Meja 3D.`
          : `Kamu sedang melihat ${selCountry.name} (${selCountry.region}). Klik negara lain di peta 3D atau Reset Peta.`;
      } else {
        atlasNaraKicker.textContent = 'Nara · Peta 3D 48 Negara';
        atlasNaraText.textContent = 'Klik pin atau wilayah negara di peta 3D untuk zoom, atau tekan F untuk Mode Bersih.';
      }
    }
  }

  async function renderAtlasInspector() {
    if (!atlasInspector) return;
    atlasInspector.classList.toggle('is-country-open', Boolean(state.selectedMapId));

    // When NO country is selected -> keep the 3D Asia Map 100% open & unobstructed!
    // Only show a compact floating Next-Mission Dock at the bottom-right (+ expandable Daily Quests).
    if (!state.selectedMapId) {
      const nextCountry = expeditionCountries.find(c => !progress[c.id]?.stamped) || expeditionCountries[0];
      const entry = progress[nextCountry.id];
      const nextStageId = firstUnfinishedStage(entry);
      const nextStage = STAGES.find(s => s.id === nextStageId) || STAGES[0];
      const totalXp = computeTotalXp(progress);
      const savedCount = getSavedPhraseIds().length;

      const goalMissions = prefs.dailyGoal;
      const doneMissionsTotal = expeditionCountries.reduce((sum, c) => sum + countCountryDone(progress[c.id]), 0);
      const quests = [
        {
          id: 'q-desk',
          label: `Selesaikan ${goalMissions} tahap di Meja Misi 3D`,
          done: doneMissionsTotal >= goalMissions,
          prog: `${Math.min(goalMissions, doneMissionsTotal)}/${goalMissions}`,
          action: () => setView('desk', { countryId: nextCountry.id, stageId: nextStageId }),
        },
        {
          id: 'q-drill',
          label: 'Jawab 3 soal Latihan Kilat Audio',
          done: extras.drillCorrect >= 3,
          prog: `${Math.min(3, extras.drillCorrect)}/3`,
          action: () => setView('practice'),
        },
        {
          id: 'q-phrase',
          label: 'Simpan 1 frasa negara dari Peta 3D',
          done: savedCount >= 1,
          prog: savedCount >= 1 ? '1/1' : '0/1',
          action: () => void selectMapCountry('TUR'),
        },
      ];
      const doneQuests = quests.filter(q => q.done).length;

      atlasInspector.innerHTML = `
        <div class="mission-mini-dock">
          ${state.questsOpen ? `
            <div class="quest-popover" role="region" aria-label="Target harian ekspedisi">
              <div class="quest-popover-head">
                <span>Target Hari Ini · ${doneQuests}/3</span>
                <button type="button" class="region-list-close" id="dock-close-quests" aria-label="Tutup target">&#10005;</button>
              </div>
              <div class="quest-list">
                ${quests.map(q => `
                  <button type="button" class="quest-row${q.done ? ' is-done' : ''}" data-quest-id="${q.id}">
                    <span class="quest-check" aria-hidden="true">${q.done ? '✓' : ''}</span>
                    <span class="quest-label">${escapeHtml(q.label)}</span>
                    <span class="quest-progress">${escapeHtml(q.prog)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : ''}

          <div class="mission-dock-bar">
            <img class="mission-dock-thumb" src="${escapeHtml(nextCountry.photo)}" alt="${escapeHtml(nextCountry.name)}">
            <div class="mission-dock-copy">
              <span class="mission-dock-kicker">Misi · ${escapeHtml(nextCountry.name)}</span>
              <strong class="mission-dock-title">${escapeHtml(nextStage.label)}</strong>
              <span class="mission-dock-sub">${countCountryDone(entry)}/4 tahap selesai</span>
            </div>
            <div class="mission-dock-actions">
              <button type="button" class="dock-quest-btn" id="dock-toggle-quests" aria-expanded="${state.questsOpen ? 'true' : 'false'}">
                Target ${doneQuests}/3
              </button>
              <button type="button" class="dock-play-btn" id="insp-launch-active">
                Mulai &#8594;
              </button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('dock-toggle-quests')?.addEventListener('click', () => {
        state.questsOpen = !state.questsOpen;
        void renderAtlasInspector();
      });
      document.getElementById('dock-close-quests')?.addEventListener('click', () => {
        state.questsOpen = false;
        void renderAtlasInspector();
      });
      quests.forEach(q => {
        atlasInspector.querySelector(`[data-quest-id="${q.id}"]`)?.addEventListener('click', q.action);
      });
      document.getElementById('insp-launch-active')?.addEventListener('click', () => {
        setView('desk', { countryId: nextCountry.id, stageId: nextStageId });
      });
      return;
    }

    // Specific country zoomed on the 3D Map!
    const countryId = state.selectedMapId;
    const cat = state.catalogById.get(countryId) || { id: countryId, name: FEATURED_LAB[countryId]?.name || countryId, region: FEATURED_LAB[countryId]?.region || 'Asia' };
    const lab = FEATURED_LAB[countryId] || null;
    const exp = expeditionCountriesById.get(countryId) || null;
    const entry = exp ? progress[countryId] : null;
    const slugHref = `/profil/${countrySlug(cat.name)}`;

    let cardData = state.cardCache.get(countryId) || null;
    if (!cardData) {
      try {
        const res = await fetch(`/landing/profile/data/${countryId}.json`);
        if (res.ok) {
          cardData = await res.json();
          state.cardCache.set(countryId, cardData);
        }
      } catch {
        cardData = null;
      }
    }
    if (state.selectedMapId !== countryId) return;

    const photoSrc = cardData?.photo?.src || lab?.photo || '';
    const photoAlt = cardData?.photo?.alt || cat.name;
    const summary = cardData?.summary
      || `${cat.name} berada di kawasan ${cat.region}. Buka profil lengkapnya untuk melihat peta detail, posisi geografis, dan catatan kawasan.`;
    const saved = extras.savedPhrases.includes(countryId);
    const coords = Array.isArray(cat.labelCoordinates)
      ? `${Math.abs(cat.labelCoordinates[1]).toFixed(1)}° ${cat.labelCoordinates[1] >= 0 ? 'LU' : 'LS'} · ${Math.abs(cat.labelCoordinates[0]).toFixed(1)}° BT`
      : '';

    atlasInspector.innerHTML = `
      <div class="inspector-card">
        ${photoSrc ? `
          <div class="inspector-photo-wrap">
            <img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(photoAlt)}">
            <span class="inspector-photo-badge">${escapeHtml(cat.region)}</span>
            <button type="button" class="inspector-close-btn" id="insp-close-btn" aria-label="Reset zoom peta">&#10005;</button>
          </div>
        ` : ''}
        <div class="inspector-body">
          <div class="inspector-head">
            <div>
              <h1 class="inspector-title">${escapeHtml(cat.name)}</h1>
              <p class="inspector-sub">${escapeHtml(cat.region)}${coords ? ` · ${escapeHtml(coords)}` : ''}</p>
            </div>
            ${!photoSrc ? `<button type="button" class="cta-secondary" style="padding:5px 10px;" id="insp-close-btn" aria-label="Reset zoom">&#10005;</button>` : ''}
          </div>

          ${entry ? `
            <div class="mini-mission-dots">
              <span class="mini-dot${entry.journal ? ' is-done' : ''}">1 Dengar</span>
              <span class="mini-dot${entry.training ? ' is-done' : ''}">2 Susun</span>
              <span class="mini-dot${entry.dialogue ? ' is-done' : ''}">3 Dialog</span>
              <span class="mini-dot${entry.mission ? ' is-done' : ''}">4 Rute</span>
            </div>
          ` : ''}

          <p class="inspector-desc">${escapeHtml(summary)}</p>

          ${lab ? `
            <div class="audio-hero-card">
              <div>
                <span class="audio-hero-label">Sapaan Lokal</span>
                <strong class="audio-hero-script" style="font-size:24px;">${escapeHtml(lab.script)}</strong>
                <span class="audio-hero-reading">${escapeHtml(lab.reading)} · “${escapeHtml(lab.meaning)}”</span>
              </div>
              <button type="button" class="audio-play-btn" id="insp-speak-btn">
                ${SPEAKER_ICON}
                <span>Dengar</span>
              </button>
            </div>
          ` : ''}

          <div class="inspector-actions">
            ${exp ? `
              <button type="button" class="cta-primary" id="insp-open-desk">
                ${entry?.stamped ? 'Ulangi Misi di Meja 3D' : 'Mainkan Misi di Meja 3D'} &#8594;
              </button>
            ` : `
              <a class="cta-primary" href="${escapeHtml(slugHref)}">
                Buka Profil Lengkap ${escapeHtml(cat.name)} &#8599;
              </a>
            `}
            <div class="inspector-actions-row">
              ${lab ? `
                <button type="button" class="cta-secondary" id="insp-save-phrase">
                  ${saved ? '✓ Tersimpan' : '+ Simpan Frasa'}
                </button>
              ` : ''}
              ${exp ? `
                <a class="cta-secondary" href="${escapeHtml(slugHref)}">Profil &#8599;</a>
              ` : `
                <button type="button" class="cta-secondary" id="insp-go-practice">Latihan 6 Bahasa</button>
              `}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('insp-close-btn')?.addEventListener('click', () => void selectMapCountry(null));
    document.getElementById('insp-speak-btn')?.addEventListener('click', event => {
      if (lab) speak(lab.script, lab.lang, event.currentTarget);
    });
    document.getElementById('insp-open-desk')?.addEventListener('click', () => {
      setView('desk', { countryId });
    });
    document.getElementById('insp-go-practice')?.addEventListener('click', () => setView('practice'));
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
          ${expeditionCountriesById.has(c.id) ? '<span class="tag tag--brass">Misi 3D</span>' : ''}
          ${state.completeIds.has(c.id) ? '<span class="tag tag--mint">Audio</span>' : '<span class="tag tag--muted">Zoom 3D</span>'}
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
    } else if (event.key === 'Escape') {
      globalSearchResults.hidden = true;
      globalSearchInput.blur();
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
    if (deskView3D && deskActiveLighting === prefs.deskLighting) {
      deskView3D.resize();
      syncDesk3D();
      return;
    }
    if (deskView3D && deskActiveLighting !== prefs.deskLighting) {
      stopDeskLoop();
      deskView3D.dispose?.();
      deskView3D = null;
      deskInitPromise = null;
    }
    if (deskInitPromise) return deskInitPromise;
    const requestedLighting = prefs.deskLighting;
    deskInitPromise = (async () => {
      try {
        deskView3D = await createExpeditionView(stageHost, deskCanvas, { cinema: requestedLighting === 'studio' });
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

  deskCanvas?.addEventListener('click', event => {
    if (!deskView3D || state.view !== 'desk') return;
    const hit = deskView3D.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    state.overview = false;
    if (hit === 'journal') {
      const entry = currentEntry();
      setDeskStage(entry.journal && !entry.training ? 'build' : 'listen');
    } else if (hit === 'mission') {
      const entry = currentEntry();
      setDeskStage(entry.dialogue && !entry.mission ? 'route' : (state.stageId === 'route' ? 'route' : 'dialogue'));
    } else if (hit === 'passport' || hit === 'stamp') {
      setDeskStage('stamp');
      if (isCountryReadyToStamp(currentEntry())) triggerPassportStamp();
    }
  });

  stageHost?.querySelectorAll('[data-jump-stage]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.overview = false;
      setDeskStage(btn.dataset.jumpStage);
    });
  });

  overviewBtn?.addEventListener('click', () => {
    state.overview = !state.overview;
    renderDeskHud();
    syncDesk3D();
  });

  function setDeskCountry(countryId) {
    if (!expeditionCountriesById.has(countryId)) return;
    state.countryId = countryId;
    state.stageId = firstUnfinishedStage(progress[countryId]);
    state.overview = false;
    renderDeskView();
    syncDesk3D();
  }

  function setDeskStage(stageId) {
    if (!STAGES.some(s => s.id === stageId)) return;
    state.stageId = stageId;
    state.overview = false;
    renderDeskView();
    syncDesk3D();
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

    if (stageObjectLabel) stageObjectLabel.textContent = state.overview ? 'Tampilan penuh · Klik objek 3D' : meta.deskLabel;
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
  // MODE 3: LATIHAN KILAT 6 BAHASA + PASPOR & BUKU FRASA
  // ================================================================
  function renderPracticeView() {
    const host = viewPanels.practice;
    if (!host) return;

    const isQuiz = state.drillMode === 'quiz';
    const q = state.drillQuestion;
    const card = DRILL_ITEMS[state.cardIndex % DRILL_ITEMS.length];
    const cardMastered = extras.masteredCards.includes(card.id);
    const totalXp = computeTotalXp(progress);
    const stampedCount = expeditionCountries.filter(c => progress[c.id]?.stamped).length;
    const savedIds = getSavedPhraseIds();

    const badges = [
      { title: 'Langkah Pertama', desc: 'Selesaikan 1 misi Meja 3D', unlocked: totalXp >= 20 },
      { title: 'Penutur Sopan', desc: 'Raih minimal 100 XP', unlocked: totalXp >= 100 },
      { title: 'Telinga Tajam', desc: 'Streak 3 di Latihan Audio', unlocked: extras.bestStreak >= 3 },
      { title: 'Kolektor Paspor', desc: 'Cap semua 3 stempel 3D', unlocked: stampedCount >= 3 },
    ];

    host.innerHTML = `
      <div class="practice-grid">
        <!-- LEFT: LATIHAN KILAT 6 BAHASA -->
        <section class="panel-card" aria-label="Latihan Kilat 6 Bahasa Asia">
          <div class="panel-head">
            <h1 class="panel-title">Latihan Kilat 6 Bahasa</h1>
            <div class="mode-tabs" role="tablist">
              <button type="button" class="mode-tab${isQuiz ? ' is-active' : ''}" data-drill-mode="quiz">Tebak Audio</button>
              <button type="button" class="mode-tab${!isQuiz ? ' is-active' : ''}" data-drill-mode="cards">Kartu Balik (${extras.masteredCards.length}/6)</button>
            </div>
          </div>

          <div class="stat-strip">
            <div class="stat-mini"><span>Streak Aktif</span><strong>${state.drillStreak}</strong></div>
            <div class="stat-mini"><span>Rekor Streak</span><strong>${extras.bestStreak}</strong></div>
            <div class="stat-mini"><span>Jawaban Tepat</span><strong>${extras.drillCorrect}</strong></div>
          </div>

          ${isQuiz ? `
            <div class="audio-hero-card">
              <div>
                <span class="audio-hero-label">Dengarkan &amp; Tebak Negaranya</span>
                <strong class="audio-hero-script">${escapeHtml(q.target.script)}</strong>
                <span class="audio-hero-reading">${escapeHtml(q.target.reading)}</span>
              </div>
              <button type="button" class="audio-play-btn" id="drill-speak-btn">${SPEAKER_ICON}<span>Dengar Audio</span></button>
            </div>

            <div class="option-list">
              ${q.options.map((opt, idx) => {
                const picked = q.pickedId === opt.id;
                const showRight = Boolean(q.pickedId) && opt.id === q.target.id;
                const showWrong = picked && !q.correct;
                return `
                  <button type="button" class="option-card${showRight ? ' is-correct' : ''}${showWrong ? ' is-wrong' : ''}" data-drill-opt="${opt.id}" ${q.pickedId ? 'disabled' : ''}>
                    <span class="option-main">
                      <span class="option-key">${idx + 1}</span>
                      <span class="option-script">${escapeHtml(opt.name)}</span>
                      <span class="option-reading">${escapeHtml(opt.region)}</span>
                    </span>
                    ${showRight ? `<span style="color:var(--mint);font-weight:700;font-size:12.5px;">“${escapeHtml(opt.meaning)}”</span>` : ''}
                  </button>
                `;
              }).join('')}
            </div>

            ${q.pickedId ? `
              <div class="feedback-banner ${q.correct ? 'is-success' : 'is-wrong'}">
                <strong>${escapeHtml(q.target.name)} · ${escapeHtml(q.target.reading)}</strong> (“${escapeHtml(q.target.meaning)}”). ${escapeHtml(q.target.etiquette)}
              </div>
              <div class="stage-action-row">
                <button type="button" class="cta-primary" id="drill-next-btn">Soal Berikutnya &#8594;</button>
                <button type="button" class="cta-secondary" id="drill-zoom-country">Zoom ${escapeHtml(q.target.name)} di Peta 3D</button>
              </div>
            ` : ''}
          ` : `
            <button type="button" class="flashcard-btn${state.cardFlipped ? ' is-flipped' : ''}" id="flashcard-flip-btn">
              <span class="tag ${cardMastered ? 'tag--mint' : 'tag--brass'}">${escapeHtml(card.name)} · ${escapeHtml(card.region)}</span>
              ${!state.cardFlipped ? `
                <span class="flash-script">${escapeHtml(card.script)}</span>
                <span class="flash-reading">${escapeHtml(card.reading)}</span>
                <span class="flash-cue">Klik kartu untuk melihat arti &amp; etika lokal</span>
              ` : `
                <span class="flash-meaning">“${escapeHtml(card.meaning)}”</span>
                <p class="flash-note">${escapeHtml(card.etiquette)}</p>
                <span class="flash-cue">Klik lagi untuk kembali ke aksara asli</span>
              `}
            </button>
            <div class="stage-action-row" style="justify-content:space-between;">
              <div class="stage-action-row">
                <button type="button" class="audio-play-btn" id="card-speak-btn">${SPEAKER_ICON}<span>Dengar</span></button>
                <button type="button" class="cta-secondary" id="card-master-btn">${cardMastered ? '✓ Sudah Hafal' : 'Tandai Hafal'}</button>
              </div>
              <div class="stage-action-row">
                <button type="button" class="cta-secondary" id="card-prev-btn">&#8592;</button>
                <button type="button" class="cta-primary" id="card-next-btn">Berikutnya &#8594;</button>
              </div>
            </div>
          `}
        </section>

        <!-- RIGHT: PASPOR ASIA, LENCANA & BUKU FRASA -->
        <section class="panel-card" aria-label="Paspor, Lencana, dan Buku Frasa">
          <div class="panel-head">
            <h2 class="panel-title">Paspor &amp; Buku Frasa</h2>
            <span class="tag tag--mint">${stampedCount} / 3 Stempel</span>
          </div>

          <div class="passport-grid">
            ${expeditionCountries.map(c => {
              const ce = progress[c.id];
              const inked = Boolean(ce?.stamped);
              return `
                <button type="button" class="stamp-slot${inked ? ' is-inked' : ''}" data-vault-country="${c.id}">
                  <span class="stamp-seal" aria-hidden="true">${escapeHtml(c.stampScript)}</span>
                  <div>
                    <div class="stamp-country">${escapeHtml(c.name)}</div>
                    <div class="stamp-status">${inked ? '✓ Tercap' : `${countCountryDone(ce)}/4 misi`}</div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>

          <div class="badge-grid">
            ${badges.map(b => `
              <div class="badge-card${b.unlocked ? ' is-unlocked' : ''}">
                <strong>${b.unlocked ? '✓ ' : ''}${escapeHtml(b.title)}</strong>
                <small>${escapeHtml(b.desc)}</small>
              </div>
            `).join('')}
          </div>

          <div class="panel-head" style="margin-top:4px;">
            <strong style="font-size:14px;">Buku Frasa Tersimpan (${savedIds.length})</strong>
            <button type="button" class="cta-secondary" style="padding:6px 11px;font-size:12px;" id="practice-go-atlas">Jelajahi Peta 3D &#8594;</button>
          </div>

          ${savedIds.length ? `
            <div class="phrase-list">
              ${savedIds.map(id => {
                const lab = FEATURED_LAB[id];
                return `
                  <div class="phrase-item">
                    <div class="phrase-item-copy">
                      <strong>${escapeHtml(lab.script)} <span style="font-weight:600;color:var(--mint);font-size:13px;">${escapeHtml(lab.reading)}</span></strong>
                      <span>${escapeHtml(lab.name)} · “${escapeHtml(lab.meaning)}”</span>
                    </div>
                    <button type="button" class="audio-mini-btn" data-vault-speak="${escapeHtml(lab.script)}" data-vault-lang="${escapeHtml(lab.lang)}" aria-label="Putar ${escapeHtml(lab.reading)}">${SPEAKER_ICON}</button>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="feedback-banner">Belum ada frasa tersimpan. Klik negara di Peta 3D lalu tekan “+ Simpan Frasa” atau selesaikan tahap Dengar di Meja 3D.</div>
          `}
        </section>
      </div>
    `;

    host.querySelectorAll('[data-drill-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.drillMode = btn.dataset.drillMode;
        renderPracticeView();
      });
    });

    if (isQuiz) {
      document.getElementById('drill-speak-btn')?.addEventListener('click', event => {
        speak(q.target.script, q.target.lang, event.currentTarget);
      });
      host.querySelectorAll('[data-drill-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (q.pickedId) return;
          q.pickedId = btn.dataset.drillOpt;
          q.correct = q.pickedId === q.target.id;
          if (q.correct) {
            state.drillStreak += 1;
            extras.drillCorrect += 1;
            if (state.drillStreak > extras.bestStreak) extras.bestStreak = state.drillStreak;
          } else {
            state.drillStreak = 0;
          }
          persistExtras();
          renderTopStats();
          renderPracticeView();
        });
      });
      document.getElementById('drill-next-btn')?.addEventListener('click', () => {
        state.drillQuestion = createDrillQuestion(q.target.id);
        renderPracticeView();
      });
      document.getElementById('drill-zoom-country')?.addEventListener('click', () => {
        void selectMapCountry(q.target.id);
      });
    } else {
      document.getElementById('flashcard-flip-btn')?.addEventListener('click', () => {
        state.cardFlipped = !state.cardFlipped;
        renderPracticeView();
      });
      document.getElementById('card-speak-btn')?.addEventListener('click', event => {
        speak(card.script, card.lang, event.currentTarget);
      });
      document.getElementById('card-master-btn')?.addEventListener('click', () => {
        if (extras.masteredCards.includes(card.id)) extras.masteredCards = extras.masteredCards.filter(id => id !== card.id);
        else extras.masteredCards = [...extras.masteredCards, card.id];
        persistExtras();
        renderPracticeView();
      });
      document.getElementById('card-prev-btn')?.addEventListener('click', () => {
        state.cardIndex = (state.cardIndex - 1 + DRILL_ITEMS.length) % DRILL_ITEMS.length;
        state.cardFlipped = false;
        renderPracticeView();
      });
      document.getElementById('card-next-btn')?.addEventListener('click', () => {
        state.cardIndex = (state.cardIndex + 1) % DRILL_ITEMS.length;
        state.cardFlipped = false;
        renderPracticeView();
      });
    }

    document.getElementById('practice-go-atlas')?.addEventListener('click', () => setView('atlas'));
    host.querySelectorAll('[data-vault-country]').forEach(btn => {
      btn.addEventListener('click', () => setView('desk', { countryId: btn.dataset.vaultCountry }));
    });
    host.querySelectorAll('[data-vault-speak]').forEach(btn => {
      btn.addEventListener('click', () => speak(btn.dataset.vaultSpeak, btn.dataset.vaultLang, btn));
    });
  }

  // ================================================================
  // VIEW SWITCHER & TOP STATS
  // ================================================================
  function renderTopStats() {
    const totalXp = computeTotalXp(progress);
    const stampedCount = expeditionCountries.filter(c => progress[c.id]?.stamped).length;
    if (topbarXpValue) topbarXpValue.textContent = `${totalXp} / ${expeditionCountries.length * 100} XP`;
    if (navDeskCount) navDeskCount.textContent = `${stampedCount}/3`;
    if (navPhraseCount) navPhraseCount.textContent = String(getSavedPhraseIds().length);
  }

  const dashMainEl = document.getElementById('app-main');
  const whipVeilEl = document.getElementById('dash-whip-veil');
  const VIEW_ORDER = ['atlas', 'desk', 'practice'];
  let activeViewAnims = [];
  let viewTransitionTimer = 0;
  let modeThumbAnim = null;
  let hasMountedInitialView = false;

  function animateModeThumbWhip() {
    const thumb = modeNavEl?.querySelector('.mode-nav-thumb');
    if (!thumb || motion.matches) return;
    try { modeThumbAnim?.cancel(); } catch {}
    thumb.classList.add('is-whipping');
    modeThumbAnim = thumb.animate([
      { filter: 'blur(0px)' },
      { filter: 'blur(3.2px)', offset: 0.32 },
      { filter: 'blur(0px)' },
    ], { duration: 480, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    modeThumbAnim.onfinish = () => thumb.classList.remove('is-whipping');
    modeThumbAnim.oncancel = () => thumb.classList.remove('is-whipping');
  }

  function cancelViewTransitions() {
    if (viewTransitionTimer) {
      clearTimeout(viewTransitionTimer);
      viewTransitionTimer = 0;
    }
    for (const anim of activeViewAnims) {
      try { anim.cancel(); } catch {}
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
    if (!viewPanels[viewName]) return;
    const prevView = state.view;
    const shouldAnimate = hasMountedInitialView && prevView !== viewName && !motion.matches;
    const dir = VIEW_ORDER.indexOf(viewName) >= VIEW_ORDER.indexOf(prevView) ? 1 : -1;

    cancelViewTransitions();

    state.view = viewName;
    appShell.dataset.view = viewName;
    hasMountedInitialView = true;

    document.querySelectorAll('#app-nav [data-nav-view]').forEach(btn => {
      const active = btn.dataset.navView === viewName;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    requestAnimationFrame(() => syncModeNavThumb(false));

    if (options.countryId && expeditionCountriesById.has(options.countryId)) {
      state.countryId = options.countryId;
      state.stageId = options.stageId || firstUnfinishedStage(progress[options.countryId]);
      state.overview = false;
    } else if (options.stageId && STAGES.some(s => s.id === options.stageId)) {
      state.stageId = options.stageId;
      state.overview = false;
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
      renderAtlasHud();
      void renderAtlasInspector();
      if (!shouldAnimate) requestAnimationFrame(() => void ensureAtlas3D());
    } else if (viewName === 'desk') {
      if (state.cleanView) setCleanView(false);
      stopPinLoop();
      renderDeskView();
      if (!shouldAnimate) requestAnimationFrame(() => void ensureDesk3D());
    } else {
      if (state.cleanView) setCleanView(false);
      stopPinLoop();
      stopDeskLoop();
      renderPracticeView();
    }
    renderTopStats();

    if (shouldAnimate && prevPanel && nextPanel) {
      const duration = 640;
      const whipEase = 'cubic-bezier(0.16, 1, 0.3, 1)';
      const pullOutEase = 'cubic-bezier(0.45, 0, 0.85, 0.25)';

      dashMainEl?.classList.add('is-transitioning');
      prevPanel.classList.add('is-leaving');
      nextPanel.classList.add('is-entering');
      animateModeThumbWhip();

      // Outgoing page gets physically yanked sideways with skew lean & motion blur
      const outAnim = prevPanel.animate([
        {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1) skewX(0deg)',
          filter: 'blur(0px) brightness(1)',
        },
        {
          opacity: 0.9,
          transform: `translate3d(${dir * -28}%, 0, 0) scale(0.93) skewX(${dir * -6}deg)`,
          filter: 'blur(14px) brightness(0.92)',
          offset: 0.36,
        },
        {
          opacity: 0,
          transform: `translate3d(${dir * -92}%, 0, 0) scale(0.85) skewX(${dir * -9}deg)`,
          filter: 'blur(24px) brightness(0.8)',
        },
      ], { duration: 500, easing: pullOutEase, fill: 'forwards' });

      // Incoming page whips in from off-screen with unmistakable blur drag, then snaps razor-sharp
      const inAnim = nextPanel.animate([
        {
          opacity: 0.25,
          transform: `translate3d(${dir * 92}%, 0, 0) scale(0.88) skewX(${dir * 9}deg)`,
          filter: 'blur(26px) brightness(1.06)',
        },
        {
          opacity: 0.95,
          transform: `translate3d(${dir * 22}%, 0, 0) scale(0.96) skewX(${dir * 4.5}deg)`,
          filter: 'blur(14px) brightness(1.02)',
          offset: 0.34,
        },
        {
          opacity: 1,
          transform: `translate3d(${dir * 3}%, 0, 0) scale(0.994) skewX(${dir * 1}deg)`,
          filter: 'blur(3px) brightness(1)',
          offset: 0.7,
        },
        {
          opacity: 1,
          transform: 'translate3d(0, 0, 0) scale(1) skewX(0deg)',
          filter: 'blur(0px) brightness(1)',
        },
      ], { duration, easing: whipEase, fill: 'forwards' });

      // Luminous directional speed-wind veil whipping across the viewport
      const anims = [outAnim, inAnim];
      if (whipVeilEl) {
        const veilAnim = whipVeilEl.animate([
          { opacity: 0, transform: `translate3d(${dir * 85}%, 0, 0) skewX(${dir * -16}deg)` },
          { opacity: 1, transform: `translate3d(${dir * 6}%, 0, 0) skewX(${dir * -16}deg)`, offset: 0.32 },
          { opacity: 0, transform: `translate3d(${dir * -85}%, 0, 0) skewX(${dir * -16}deg)` },
        ], { duration: 560, easing: whipEase, fill: 'forwards' });
        anims.push(veilAnim);
      }

      activeViewAnims = anims;

      const finish = () => {
        if (state.view !== viewName) return;
        cancelViewTransitions();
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

  document.querySelectorAll('[data-nav-view]').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.navView));
  });

  // ================================================================
  // USER PROFILE & OPTIONS STUDIO (SLIDE-OVER DRAWER)
  // ================================================================
  function openProfileDrawer(tab = 'profile') {
    if (!profileDrawer || !profileBackdrop) return;
    state.profileOpen = true;
    state.profileTab = tab;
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
    state.confirmReset = false;
    if (profileBackdrop) profileBackdrop.hidden = true;
    if (profileDrawer) profileDrawer.hidden = true;
    profileTriggerBtn?.setAttribute('aria-expanded', 'false');
  }

  profileTriggerBtn?.addEventListener('click', () => {
    if (state.profileOpen) closeProfileDrawer();
    else openProfileDrawer(state.profileTab || 'profile');
  });
  profileBackdrop?.addEventListener('click', closeProfileDrawer);

  profileTabsNav?.querySelectorAll('[data-profile-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.profileTab = btn.dataset.profileTab;
      state.profileFeedback = null;
      state.passwordFeedback = null;
      state.confirmReset = false;
      renderProfileDrawer();
    });
  });

  function renderProfileDrawer() {
    if (!state.profileOpen || !profileDrawerHead || !profileDrawerBody) return;

    const totalXp = computeTotalXp(progress);
    const stampedCount = expeditionCountries.filter(c => progress[c.id]?.stamped).length;
    const rank = getExplorerRank(totalXp, stampedCount);
    const tone = AVATAR_TONES[prefs.avatarTone] || AVATAR_TONES.brass;
    const providerLabel = currentUser.demo
      ? 'Sesi Demo'
      : (currentUser.provider === 'google' ? 'Akun Google' : 'Akun Email');

    profileTabsNav?.querySelectorAll('[data-profile-tab]').forEach(btn => {
      const active = btn.dataset.profileTab === state.profileTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    profileDrawerHead.innerHTML = `
      <div class="profile-head-row">
        <div class="profile-identity">
          <span class="profile-big-avatar" style="background:${tone.bg};color:${tone.ink};" aria-hidden="true">
            ${escapeHtml(displayName.trim().charAt(0).toUpperCase() || 'N')}
          </span>
          <div class="profile-id-copy">
            <h2 class="profile-id-title" id="profile-drawer-title">${escapeHtml(displayName)}</h2>
            <p class="profile-id-meta">${escapeHtml(currentUser.email || '')} · ${escapeHtml(providerLabel)}</p>
            ${prefs.bio ? `<p class="profile-id-bio">${escapeHtml(prefs.bio)}</p>` : ''}
          </div>
        </div>
        <button type="button" class="profile-close-btn" id="profile-close-btn" aria-label="Tutup panel profil">&#10005;</button>
      </div>

      <div class="profile-kpi-strip">
        <div class="profile-kpi"><span>Peringkat</span><strong>Lv.${rank.level}</strong></div>
        <div class="profile-kpi"><span>Total XP</span><strong>${totalXp} XP</strong></div>
        <div class="profile-kpi"><span>Stempel</span><strong>${stampedCount} / 3</strong></div>
      </div>
    `;

    document.getElementById('profile-close-btn')?.addEventListener('click', closeProfileDrawer);

    // TAB 1: PROFIL & IDENTITAS
    if (state.profileTab === 'profile') {
      profileDrawerBody.innerHTML = `
        <form id="profile-identity-form" class="pref-group">
          <h3 class="pref-group-title">Identitas Penjelajah</h3>

          <div class="pref-field">
            <label for="pref-name">Nama panggilan</label>
            <input id="pref-name" class="pref-input" type="text" maxlength="40" value="${escapeHtml(displayName)}" required>
          </div>

          <div class="pref-field">
            <label for="pref-bio">Catatan / Bio singkat</label>
            <input id="pref-bio" class="pref-input" type="text" maxlength="90" placeholder="Contoh: Suka bahasa & kuliner Asia Timur" value="${escapeHtml(prefs.bio)}">
          </div>

          <div class="pref-field">
            <label>Warna lencana avatar</label>
            <div class="swatch-row">
              ${Object.entries(AVATAR_TONES).map(([key, t]) => `
                <button type="button" class="swatch-btn${prefs.avatarTone === key ? ' is-active' : ''}" data-avatar-tone="${key}">
                  <span class="swatch-dot" style="background:${t.bg};" aria-hidden="true"></span>
                  <span>${escapeHtml(t.label)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="pref-field">
            <label for="pref-region">Kawasan favorit</label>
            <select id="pref-region" class="pref-select">
              ${REGIONS.filter(r => r !== 'Semua').map(r => `
                <option value="${escapeHtml(r)}"${prefs.favoriteRegion === r ? ' selected' : ''}>${escapeHtml(r)}</option>
              `).join('')}
            </select>
          </div>

          <div class="pref-field">
            <label>Target harian Meja Misi 3D</label>
            <div class="seg-row">
              ${[
                { val: 1, label: 'Santai (1)' },
                { val: 2, label: 'Rutin (2)' },
                { val: 3, label: 'Intensif (3)' },
              ].map(g => `
                <button type="button" class="seg-btn${prefs.dailyGoal === g.val ? ' is-active' : ''}" data-daily-goal="${g.val}">
                  ${escapeHtml(g.label)}
                </button>
              `).join('')}
            </div>
          </div>

          ${state.profileFeedback ? `
            <div class="feedback-banner ${state.profileFeedback.ok ? 'is-success' : 'is-wrong'}">
              ${escapeHtml(state.profileFeedback.text)}
            </div>
          ` : ''}

          <div class="stage-action-row">
            <button type="submit" class="cta-primary">Simpan Profil</button>
            <button type="button" class="cta-secondary" id="pref-jump-fav-region">Lihat ${escapeHtml(prefs.favoriteRegion)} &#8594;</button>
          </div>
        </form>
      `;

      profileDrawerBody.querySelectorAll('[data-avatar-tone]').forEach(btn => {
        btn.addEventListener('click', () => {
          prefs.avatarTone = btn.dataset.avatarTone;
          persistPrefs();
          syncUserIdentityChrome();
          renderProfileDrawer();
        });
      });

      profileDrawerBody.querySelectorAll('[data-daily-goal]').forEach(btn => {
        btn.addEventListener('click', () => {
          prefs.dailyGoal = Number(btn.dataset.dailyGoal);
          persistPrefs();
          if (state.view === 'atlas') void renderAtlasInspector();
          renderProfileDrawer();
        });
      });

      document.getElementById('pref-jump-fav-region')?.addEventListener('click', () => {
        state.activeRegion = prefs.favoriteRegion;
        state.regionListOpen = true;
        closeProfileDrawer();
        if (state.view !== 'atlas') setView('atlas');
        else renderAtlasHud();
      });

      document.getElementById('profile-identity-form')?.addEventListener('submit', event => {
        event.preventDefault();
        const nextName = document.getElementById('pref-name')?.value?.trim() || '';
        const nextBio = document.getElementById('pref-bio')?.value?.trim() || '';
        const nextRegion = document.getElementById('pref-region')?.value || prefs.favoriteRegion;

        const res = updateCurrentUserProfile({ name: nextName });
        if (!res.ok) {
          state.profileFeedback = { ok: false, text: res.error };
          renderProfileDrawer();
          return;
        }
        currentUser = res.user;
        prefs.bio = nextBio;
        prefs.favoriteRegion = nextRegion;
        persistPrefs();
        syncUserIdentityChrome();
        state.profileFeedback = { ok: true, text: 'Profil & target harian berhasil disimpan.' };
        if (state.view === 'atlas') void renderAtlasInspector();
        renderProfileDrawer();
      });
      return;
    }

    // TAB 2: PREFERENSI (100% REAL & LIVE CONTROLS)
    if (state.profileTab === 'prefs') {
      const renderToggle = (key, title, desc) => `
        <div class="toggle-row">
          <div class="toggle-copy">
            <strong>${escapeHtml(title)}</strong>
            <small>${escapeHtml(desc)}</small>
          </div>
          <button type="button" class="switch-btn" role="switch" aria-checked="${prefs[key] ? 'true' : 'false'}" data-pref-toggle="${key}" aria-label="${escapeHtml(title)}"></button>
        </div>
      `;

      profileDrawerBody.innerHTML = `
        <div class="pref-group">
          <h3 class="pref-group-title">Peta &amp; Visual 3D</h3>
          ${renderToggle('showMapPins', 'Pin Negara di Peta 3D', 'Tampilkan 6 pin tujuan mengambang di atas Benua Asia.')}
          ${renderToggle('showNaraGuide', 'Pil Panduan Nara', 'Tampilkan petunjuk singkat Nara di pojok kiri bawah peta.')}
          ${renderToggle('startCleanView', 'Masuk Langsung Mode Bersih', 'Buka dashboard langsung ke tampilan 3D penuh tanpa UI.')}

          <div class="pref-field">
            <label>Pencahayaan Meja Misi 3D</label>
            <div class="seg-row seg-row--2">
              <button type="button" class="seg-btn${prefs.deskLighting === 'day' ? ' is-active' : ''}" data-pref-lighting="day">Siang Hangat</button>
              <button type="button" class="seg-btn${prefs.deskLighting === 'studio' ? ' is-active' : ''}" data-pref-lighting="studio">Studio Malam</button>
            </div>
          </div>

          <div class="pref-field">
            <label>Tab Awal Saat Membuka Dashboard</label>
            <div class="seg-row">
              <button type="button" class="seg-btn${prefs.defaultTab === 'atlas' ? ' is-active' : ''}" data-pref-tab="atlas">Peta 3D</button>
              <button type="button" class="seg-btn${prefs.defaultTab === 'desk' ? ' is-active' : ''}" data-pref-tab="desk">Meja 3D</button>
              <button type="button" class="seg-btn${prefs.defaultTab === 'practice' ? ' is-active' : ''}" data-pref-tab="practice">Latihan</button>
            </div>
          </div>
        </div>

        <div class="pref-group">
          <h3 class="pref-group-title">Audio &amp; Kontrol Belajar</h3>

          <div class="pref-field">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label>Kecepatan Suara Sapaan</label>
              <button type="button" class="cta-secondary" style="padding:4px 10px;font-size:11.5px;" id="pref-test-audio">
                ${SPEAKER_ICON} Uji Suara
              </button>
            </div>
            <div class="seg-row">
              <button type="button" class="seg-btn${prefs.audioRate === 0.78 ? ' is-active' : ''}" data-pref-rate="0.78">Lambat</button>
              <button type="button" class="seg-btn${prefs.audioRate === 0.94 ? ' is-active' : ''}" data-pref-rate="0.94">Normal</button>
              <button type="button" class="seg-btn${prefs.audioRate === 1.08 ? ' is-active' : ''}" data-pref-rate="1.08">Cepat</button>
            </div>
          </div>

          ${renderToggle('autoSpeak', 'Audio Otomatis Saat Memilih', 'Putar pelafalan otomatis saat memilih jawaban di Meja 3D.')}
          ${renderToggle('keyboardShortcuts', 'Pintasan Keyboard', 'Aktifkan tombol / cari, F mode bersih, Spasi audio, dan 1-3 pilih.')}
        </div>
      `;

      profileDrawerBody.querySelectorAll('[data-pref-toggle]').forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.prefToggle;
          prefs[key] = !prefs[key];
          persistPrefs();
          if (key === 'showMapPins') {
            updatePinPositions();
            if (prefs.showMapPins && !state.selectedMapId && !state.cleanView) startPinLoop();
          } else if (key === 'showNaraGuide') {
            renderAtlasHud();
          }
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

      profileDrawerBody.querySelectorAll('[data-pref-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          prefs.defaultTab = btn.dataset.prefTab;
          persistPrefs();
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
      return;
    }

    // TAB 3: AKUN & DATA
    const isLocalEmail = !currentUser.demo && currentUser.provider !== 'google';
    profileDrawerBody.innerHTML = `
      <div class="pref-group">
        <h3 class="pref-group-title">Data &amp; Cadangan</h3>
        <div class="toggle-row">
          <div class="toggle-copy">
            <strong>Ekspor Progres Belajar (JSON)</strong>
            <small>Unduh salinan profil, XP, stempel Paspor, dan buku frasamu.</small>
          </div>
          <button type="button" class="cta-secondary" id="account-export-btn" style="padding:7px 12px;font-size:12px;">Unduh JSON</button>
        </div>

        <div class="stage-action-row">
          <a class="cta-secondary" href="/landing/" style="flex:1;">Buka Beranda Sapa Asia</a>
          <a class="cta-secondary" href="/masuk?logout=1" style="flex:1;">Ganti Akun</a>
        </div>
      </div>

      ${isLocalEmail ? `
        <form id="account-password-form" class="pref-group">
          <h3 class="pref-group-title">Keamanan · Ubah Kata Sandi</h3>
          <div class="pref-field">
            <label for="pass-current">Kata sandi saat ini</label>
            <input id="pass-current" class="pref-input" type="password" autocomplete="current-password" placeholder="Masukkan sandi lama" required>
          </div>
          <div class="pref-field">
            <label for="pass-new">Kata sandi baru</label>
            <input id="pass-new" class="pref-input" type="password" autocomplete="new-password" placeholder="Minimal 6 karakter" required>
          </div>
          ${state.passwordFeedback ? `
            <div class="feedback-banner ${state.passwordFeedback.ok ? 'is-success' : 'is-wrong'}">
              ${escapeHtml(state.passwordFeedback.text)}
            </div>
          ` : ''}
          <button type="submit" class="cta-secondary">Perbarui Kata Sandi</button>
        </form>
      ` : `
        <div class="feedback-banner">
          ${currentUser.demo
            ? 'Kamu sedang memakai Sesi Demo sementara. Daftar akun gratis di halaman Masuk untuk menyimpan progres lintas sesi.'
            : 'Akun ini terhubung lewat Google. Pengaturan kata sandi dikelola langsung oleh akun Google milikmu.'}
        </div>
      `}

      <div class="danger-zone">
        <strong>Reset Progres Ekspedisi</strong>
        <p>Menghapus seluruh XP, stempel Paspor, rekor Latihan Kilat, dan buku frasa akun ini di peramban ini.</p>
        ${!state.confirmReset ? `
          <button type="button" class="cta-secondary" id="account-reset-ask" style="border-color:var(--danger-border);color:var(--danger);">
            Reset Semua Progres...
          </button>
        ` : `
          <div class="stage-action-row">
            <button type="button" class="cta-danger" id="account-reset-confirm" style="flex:1;">Ya, Hapus Progres</button>
            <button type="button" class="cta-secondary" id="account-reset-cancel">Batal</button>
          </div>
        `}
      </div>

      <button type="button" class="cta-danger" id="account-logout-btn">
        Keluar dari Akun
      </button>
    `;

    document.getElementById('account-export-btn')?.addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        account: { name: displayName, email: currentUser.email, provider: providerLabel },
        rank: getExplorerRank(totalXp, stampedCount),
        totalXp,
        expedition: progress,
        extras,
        preferences: prefs,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sapa-asia-${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'progres'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('account-password-form')?.addEventListener('submit', async event => {
      event.preventDefault();
      const currentPassword = document.getElementById('pass-current')?.value || '';
      const newPassword = document.getElementById('pass-new')?.value || '';
      const res = await changeLocalPassword({ currentPassword, newPassword });
      state.passwordFeedback = res.ok
        ? { ok: true, text: 'Kata sandi akun berhasil diperbarui.' }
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
      extras.bestStreak = 0;
      extras.drillCorrect = 0;
      state.drillStreak = 0;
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
      } else {
        renderPracticeView();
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
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if (event.key === 'Escape') {
      if (state.profileOpen) {
        closeProfileDrawer();
        return;
      }
      if (state.view === 'atlas') {
        if (state.cleanView) {
          setCleanView(false);
          return;
        }
        if (state.selectedMapId) {
          void selectMapCountry(null);
          return;
        }
      }
      return;
    }

    if (!prefs.keyboardShortcuts || state.profileOpen) return;

    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      if (state.cleanView) setCleanView(false);
      globalSearchInput?.focus();
      return;
    }
    if ((event.key === 'f' || event.key === 'F') && !isTyping && state.view === 'atlas') {
      event.preventDefault();
      setCleanView(!state.cleanView);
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
    } else if (state.view === 'practice' && state.drillMode === 'quiz') {
      if (event.key === '1' || event.key === '2' || event.key === '3') {
        const idx = Number(event.key) - 1;
        const buttons = viewPanels.practice?.querySelectorAll('[data-drill-opt]');
        if (buttons?.[idx] && !buttons[idx].disabled) {
          event.preventDefault();
          buttons[idx].click();
        }
      }
    }
  });

  motion.addEventListener('change', () => syncDesk3D());

  async function loadCatalog() {
    try {
      const [catRes, idxRes] = await Promise.all([
        fetch('/assets/geo/country-catalog.json'),
        fetch('/landing/profile/index.json'),
      ]);
      if (catRes.ok) {
        const data = await catRes.json();
        state.catalog = Array.isArray(data.countries) ? data.countries : [];
        state.catalogById = new Map(state.catalog.map(c => [c.id, c]));
      }
      if (idxRes.ok) {
        const idx = await idxRes.json();
        if (Array.isArray(idx.completeIds)) state.completeIds = new Set(idx.completeIds);
      }
      if (state.view === 'atlas') {
        renderAtlasHud();
        void renderAtlasInspector();
      }
    } catch {
      state.catalog = DRILL_ITEMS.map(d => ({ id: d.id, name: d.name, region: d.region }));
      state.catalogById = new Map(state.catalog.map(c => [c.id, c]));
    }
  }

  renderTopStats();
  setView(state.view);
  if (state.cleanView && state.view === 'atlas') setCleanView(true);
  document.fonts?.ready?.then(() => {
    syncModeNavThumb(true);
    syncRegionBarThumb(true);
  });
  void loadCatalog();
}

bootDashboard();
