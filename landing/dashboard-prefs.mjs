import { expeditionCountries } from './expedition-data.mjs';
import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { playPhraseWithManifest } from './audio-player.mjs';

export const STAGES = [
  { id: 'listen', num: 1, short: 'Bahasa', label: 'Bahasa & Etika', deskObject: 'journal', deskLabel: '1 · Bahasa & Etika', xp: 20, key: 'journal' },
  { id: 'build', num: 2, short: 'Susun', label: 'Susun Frasa', deskObject: 'journal', deskLabel: '1 · Susun Frasa', xp: 25, key: 'training' },
  { id: 'dialogue', num: 3, short: 'Dialog', label: 'Simulasi Dialog', deskObject: 'mission', deskLabel: '2 · Simulasi Lapangan', xp: 20, key: 'dialogue' },
  { id: 'route', num: 4, short: 'Rute', label: 'Navigasi Rute 3D', deskObject: 'mission', deskLabel: '2 · Navigasi Rute 3D', xp: 35, key: 'mission' },
  { id: 'stamp', num: 5, short: 'Paspor', label: 'Paspor & Cap 3D', deskObject: 'passport', deskLabel: '3 · Paspor & Cap', xp: 0, key: 'stamped' },
];

export const REGIONS = ['Semua', 'Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];
export const XP_VALUES = { journal: 20, training: 25, dialogue: 20, mission: 35 };

export const SPEAKER_ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';

export const AVATAR_TONES = {
  brass: { label: 'Emas', bg: '#eab354', ink: '#12261f' },
  emerald: { label: 'Zamrud', bg: '#2aa377', ink: '#ffffff' },
  terracotta: { label: 'Terakota', bg: '#d96c45', ink: '#ffffff' },
  ocean: { label: 'Samudra', bg: '#4b8cc7', ink: '#ffffff' },
};

export const GUIDANCE_LABELS = {
  guided: 'Dipandu Nara',
  independent: 'Jelajah mandiri',
  undecided: 'Pilih nanti',
};

export const DEFAULT_PREFS = {
  bio: '',
  avatarTone: 'brass',
  favoriteRegion: 'Asia Timur',
  dailyGoal: 2,
  dailyXpGoal: 100,
  showMapPins: true,
  showNaraGuide: true,
  guidance: null,
  theme: 'light',
  atlasSky: 'pagi',
  graphicsMode: 'auto',
  seasonalEdition: true,
  startCleanView: false,
  defaultTab: 'atlas',
  audioRate: 0.94,
  autoSpeak: true,
  sfxEnabled: true,
  sfxVolume: 0.65,
  bgmEnabled: false,
  bgmVolume: 0.34,
  keyboardShortcuts: true,
};

const ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ESCAPE_MAP[ch]);
}

export function getExplorerRank(totalXp, stampedCount) {
  if (stampedCount >= 12 || totalXp >= 1000) return { title: 'Duta Budaya Asia', level: 5, nextXp: 1500 };
  if (stampedCount >= 5 || totalXp >= 450) return { title: 'Kartografer Asia', level: 4, nextXp: 1000 };
  if (stampedCount >= 2 || totalXp >= 180) return { title: 'Navigator Asia', level: 3, nextXp: 450 };
  if (totalXp >= 60) return { title: 'Penjelajah Kawasan', level: 2, nextXp: 180 };
  return { title: 'Perintis Asia', level: 1, nextXp: 60 };
}

export function emptyProgressEntry() {
  return { journal: false, training: false, dialogue: false, mission: false, missionStep: 0, stamped: false };
}

export function normalizeProgress(raw) {
  const result = {};
  const keys = new Set([
    ...expeditionCountries.map(c => c.id),
    ...Object.keys(raw || {}).filter(k => /^[A-Z]{3}$/.test(k)),
  ]);
  for (const id of keys) {
    const entry = raw?.[id] || {};
    result[id] = {
      journal: Boolean(entry.journal),
      training: Boolean(entry.training),
      dialogue: Boolean(entry.dialogue),
      mission: Boolean(entry.mission),
      missionStep: entry.mission ? 4 : Math.max(0, Math.min(4, Number(entry.missionStep) || 0)),
      stamped: Boolean(entry.stamped),
    };
  }
  return result;
}

export function ensureProgressEntry(progress, countryId) {
  if (!progress[countryId]) progress[countryId] = emptyProgressEntry();
  return progress[countryId];
}

export function countCountryDone(entry) {
  if (!entry) return 0;
  return Number(entry.journal) + Number(entry.training) + Number(entry.dialogue) + Number(entry.mission);
}

export function isCountryReadyToStamp(entry) {
  return Boolean(entry?.journal && entry?.training && entry?.dialogue && entry?.mission);
}

export function computeTotalXp(progress) {
  let total = 0;
  for (const entry of Object.values(progress)) {
    if (!entry) continue;
    if (entry.journal) total += XP_VALUES.journal;
    if (entry.training) total += XP_VALUES.training;
    if (entry.dialogue) total += XP_VALUES.dialogue;
    if (entry.mission) total += XP_VALUES.mission;
  }
  return total;
}

export function countStampedExpeditions(progress) {
  return Object.values(progress).filter(entry => entry?.stamped).length;
}

export function firstUnfinishedStage(entry) {
  if (!entry?.journal) return 'listen';
  if (!entry.training) return 'build';
  if (!entry.dialogue) return 'dialogue';
  if (!entry.mission) return 'route';
  return 'stamp';
}

export function getCameraForStage(stageId, overview) {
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

export function loadUserPrefs(userId) {
  const key = 'sapa-asia.dashboard.prefs.v1.' + (userId || 'guest');
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '{}') || {};
    return {
      ...DEFAULT_PREFS,
      ...raw,
      avatarTone: raw.avatarTone in AVATAR_TONES ? raw.avatarTone : DEFAULT_PREFS.avatarTone,
      dailyGoal: [1, 2, 3].includes(Number(raw.dailyGoal)) ? Number(raw.dailyGoal) : DEFAULT_PREFS.dailyGoal,
      theme: raw.theme === 'dark' ? 'dark' : 'light',
      atlasSky: ['pagi', 'senja', 'malam'].includes(raw.atlasSky) ? raw.atlasSky : 'pagi',
      graphicsMode: ['auto', 'hd', 'lite'].includes(raw.graphicsMode) ? raw.graphicsMode : 'auto',
      seasonalEdition: true,
      guidance: Object.hasOwn(GUIDANCE_LABELS, raw.guidance) ? raw.guidance : null,
      defaultTab: ['atlas', 'desk', 'quest', 'calendar', 'coach', 'expedition'].includes(raw.defaultTab) ? raw.defaultTab : 'atlas',
      dailyXpGoal: [50, 100, 150].includes(Number(raw.dailyXpGoal)) ? Number(raw.dailyXpGoal) : 100,
      audioRate: [0.78, 0.94, 1.08].includes(Number(raw.audioRate)) ? Number(raw.audioRate) : 0.94,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveUserPrefs(userId, prefs) {
  const key = 'sapa-asia.dashboard.prefs.v1.' + (userId || 'guest');
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function loadExtras(userId) {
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

export function saveExtras(userId, extras) {
  const key = 'sapa-asia.dashboard.extras.v1.' + (userId || 'guest');
  try {
    localStorage.setItem(key, JSON.stringify(extras));
  } catch {
    // Ignore storage quota issues.
  }
}

function speakWithWebSpeech(text, lang, button = null, rate = 0.94) {
  if (!text) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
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

export function speakPhrase(text, lang, button = null, rate = 0.94) {
  if (!text) return;
  playPhraseWithManifest(text, lang, { button, rate, onFallback: speakWithWebSpeech });
}

export function buildDrillPool(catalog, dossierCache, region = 'Semua') {
  const sourceList = catalog.length
    ? catalog.filter(c => region === 'Semua' || c.region === region)
    : Object.keys(ASIA_FACTS).map(id => ({ id, name: id, region: 'Asia' }));
  const items = [];
  for (const country of sourceList) {
    const fact = ASIA_FACTS[country.id];
    const dossier = dossierCache?.get(country.id);
    const p0 = dossier?.phrases?.[0];
    const script = p0?.script || fact?.script;
    const reading = p0?.reading || fact?.reading || script;
    const meaning = p0?.meaning || fact?.meaning;
    if (!script || !meaning) continue;
    items.push({
      id: country.id,
      name: country.name,
      region: country.region,
      capital: fact?.capital || '',
      photo: getCountryPhoto(country.id),
      script,
      reading,
      meaning,
      lang: p0?.lang || fact?.lang || 'id-ID',
      etiquette: dossier?.etiquette?.[0]?.do || fact?.etiquette || fact?.summary || '',
    });
  }
  return items;
}

export function createDrillQuestion(pool = [], excludeId = '') {
  if (!pool.length) return null;
  const filtered = pool.filter(item => item.id !== excludeId);
  const target = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
  const distractors = pool
    .filter(item => item.id !== target.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);
  const options = [target, ...distractors].sort(() => Math.random() - 0.5);
  return { target, options, pickedId: null, correct: null };
}
