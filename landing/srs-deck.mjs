import { ASIA_FACTS } from './asia-facts.mjs';
import { DISTINCT_PHRASE_DECOYS, areMeaningsConfusable } from './quest-challenge.mjs';

const STORAGE_PREFIX = 'sapa-asia.srs.v1.';
const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_EASE = 1.3;
const DEFAULT_EASE = 2.5;
const XP_PER_MASTERED_REVIEW = 5;

export const SRS_RATINGS = Object.freeze([
  { id: 'again', label: 'Ulang Lagi', sub: '1 mnt', quality: 1, tone: 'warn' },
  { id: 'hard', label: 'Sulit', sub: '1 hari', quality: 3, tone: 'muted' },
  { id: 'good', label: 'Ingat', sub: '3+ hari', quality: 4, tone: 'good' },
  { id: 'easy', label: 'Sangat Hafal', sub: '7+ hari', quality: 5, tone: 'great' },
]);

export const SRS_REGIONS = Object.freeze([
  'Semua', 'Jatuh Tempo', 'Tersimpan',
  'Asia Tenggara', 'Asia Timur', 'Asia Selatan', 'Asia Tengah', 'Asia Barat',
]);

export const SRS_CORE_REGIONS = Object.freeze([
  'Asia Tenggara', 'Asia Timur', 'Asia Selatan', 'Asia Tengah', 'Asia Barat',
]);

export const SRS_MODES = Object.freeze([
  { id: 'flip', label: 'Kartu Flip' },
  { id: 'quiz-meaning', label: 'Tebak Arti' },
  { id: 'quiz-audio', label: 'Tebak Audio' },
]);

function storageKey(userId) {
  return STORAGE_PREFIX + (userId || 'guest');
}

function emptyStore() {
  return {
    version: 1,
    cards: {},
    totalReviews: 0,
    bonusXp: 0,
    lastReviewDate: '',
    reviewStreak: 0,
    todayDate: '',
    todayCount: 0,
  };
}

export function loadSrsStore(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(userId)) || 'null');
    if (!raw || typeof raw !== 'object') return emptyStore();
    return {
      version: 1,
      cards: raw.cards && typeof raw.cards === 'object' ? raw.cards : {},
      totalReviews: Number(raw.totalReviews) || 0,
      bonusXp: Number(raw.bonusXp) || 0,
      lastReviewDate: typeof raw.lastReviewDate === 'string' ? raw.lastReviewDate : '',
      reviewStreak: Math.max(0, Number(raw.reviewStreak) || 0),
      todayDate: typeof raw.todayDate === 'string' ? raw.todayDate : '',
      todayCount: Math.max(0, Number(raw.todayCount) || 0),
    };
  } catch {
    return emptyStore();
  }
}

export function saveSrsStore(userId, store) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(store));
  } catch {
    // Storage quota or private mode fallback.
  }
}

export function resetSrsStore(userId) {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // Storage cleanup is best-effort.
  }
}

export function toLocalDateKey(ms) {
  const d = new Date(ms);
  const y = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function computeNextStreak(lastDate, prevStreak, todayKey, yesterdayKey) {
  if (!lastDate) return 1;
  if (lastDate === todayKey) return Math.max(1, prevStreak);
  if (lastDate === yesterdayKey) return Math.max(1, prevStreak) + 1;
  return 1;
}

export function computeNextSrsCard(prev, quality, nowMs = Date.now()) {
  const q = Math.max(0, Math.min(5, Math.round(Number(quality) || 0)));
  const prevEase = Number(prev?.easeFactor) >= MIN_EASE ? Number(prev.easeFactor) : DEFAULT_EASE;
  const prevInterval = Math.max(0, Number(prev?.intervalDays) || 0);
  const prevReps = Math.max(0, Number(prev?.reps) || 0);

  let reps = prevReps;
  let intervalDays = prevInterval;
  if (q < 3) {
    reps = 0;
    intervalDays = 0;
  } else {
    reps += 1;
    if (reps === 1) intervalDays = q === 5 ? 4 : 1;
    else if (reps === 2) intervalDays = q === 5 ? 7 : 3;
    else intervalDays = Math.max(2, Math.round(prevInterval * prevEase * (q === 5 ? 1.25 : 1)));
  }

  const deltaEase = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
  const easeFactor = Number(Math.max(MIN_EASE, prevEase + deltaEase).toFixed(2));
  const dueAt = q < 3 ? nowMs + 60_000 : nowMs + intervalDays * DAY_MS;

  return {
    reps,
    intervalDays,
    easeFactor,
    dueAt,
    lastQuality: q,
    lastReviewedAt: nowMs,
    mastered: reps >= 2 && intervalDays >= 3,
  };
}

export function formatIntervalLabel(intervalDays, quality = 4) {
  if (quality < 3 || !intervalDays) return '1 mnt';
  if (intervalDays >= 30) {
    const months = Math.round((intervalDays / 30) * 10) / 10;
    return `${String(months).replace('.0', '')} bln`;
  }
  return `${intervalDays} hari`;
}

export function previewSrsIntervals(prev, nowMs = Date.now()) {
  const result = {};
  for (const r of SRS_RATINGS) {
    const next = computeNextSrsCard(prev, r.quality, nowMs);
    result[r.quality] = formatIntervalLabel(next.intervalDays, r.quality);
  }
  return result;
}

export function recordSrsReview(userId, cardId, quality, nowMs = Date.now()) {
  const store = loadSrsStore(userId);
  const prev = store.cards[cardId] || null;
  const next = computeNextSrsCard(prev, quality, nowMs);
  const todayKey = toLocalDateKey(nowMs);
  const yesterdayKey = toLocalDateKey(nowMs - DAY_MS);

  store.cards[cardId] = next;
  store.totalReviews += 1;
  store.todayCount = store.todayDate === todayKey ? store.todayCount + 1 : 1;
  store.todayDate = todayKey;
  store.reviewStreak = computeNextStreak(store.lastReviewDate, store.reviewStreak, todayKey, yesterdayKey);
  store.lastReviewDate = todayKey;

  const xpGain = quality >= 3 ? XP_PER_MASTERED_REVIEW : 0;
  store.bonusXp += xpGain;
  saveSrsStore(userId, store);
  return { card: next, store, xpGain };
}

export function buildSrsDeckCards({ catalog = [], savedPhraseIds = [], regionFilter = 'Semua' } = {}) {
  const savedSet = new Set(savedPhraseIds || []);
  const byId = new Map((catalog || []).map(c => [c.id, c]));
  const ids = catalog.length ? catalog.map(c => c.id) : Object.keys(ASIA_FACTS);
  const cards = [];

  for (const id of ids) {
    const fact = ASIA_FACTS[id];
    if (!fact?.script) continue;
    const meta = byId.get(id);
    const region = meta?.region || fact.region || 'Asia';
    if (regionFilter === 'Tersimpan' && !savedSet.has(id)) continue;
    if (regionFilter !== 'Semua' && regionFilter !== 'Tersimpan' && regionFilter !== 'Jatuh Tempo' && region !== regionFilter) {
      continue;
    }
    cards.push({
      id,
      countryId: id,
      countryName: meta?.name || fact.name || id,
      region,
      capital: fact.capital || '',
      language: fact.language || 'Bahasa Lokal',
      script: fact.script,
      reading: fact.reading || fact.script,
      meaning: fact.meaning || 'Sapaan lokal',
      lang: fact.lang || 'en-US',
      etiquette: fact.etiquette || '',
      saved: savedSet.has(id),
    });
  }
  return cards;
}

export function pickSrsQueue({ cards = [], store = emptyStore(), onlyDue = false, nowMs = Date.now() } = {}) {
  const due = [];
  const fresh = [];
  const upcoming = [];

  for (const card of cards) {
    const rec = store.cards?.[card.id];
    if (!rec) {
      fresh.push(card);
    } else if (rec.dueAt <= nowMs) {
      due.push({ ...card, srs: rec });
    } else {
      upcoming.push({ ...card, srs: rec });
    }
  }
  due.sort((a, b) => (a.srs.dueAt || 0) - (b.srs.dueAt || 0));
  fresh.sort((a, b) => Number(b.saved) - Number(a.saved));
  if (onlyDue) return due;
  return [...due, ...fresh, ...upcoming];
}

export function getSrsStats(userId, totalCards = Object.keys(ASIA_FACTS).length, nowMs = Date.now()) {
  const store = loadSrsStore(userId);
  const entries = Object.values(store.cards || {});
  const reviewedCount = entries.length;
  const masteredCount = entries.filter(c => c.mastered).length;
  const dueCount = entries.filter(c => c.dueAt <= nowMs).length;
  const learningCount = Math.max(0, reviewedCount - masteredCount);
  const todayKey = toLocalDateKey(nowMs);
  const yesterdayKey = toLocalDateKey(nowMs - DAY_MS);
  const activeStreak = store.lastReviewDate === todayKey || store.lastReviewDate === yesterdayKey
    ? store.reviewStreak
    : 0;
  return {
    reviewedCount,
    masteredCount,
    learningCount,
    dueCount,
    unseenCount: Math.max(0, totalCards - reviewedCount),
    totalReviews: store.totalReviews || 0,
    todayCount: store.todayDate === todayKey ? store.todayCount : 0,
    reviewStreak: activeStreak,
    bonusXp: store.bonusXp || 0,
  };
}

export function getSrsBonusXp(userId) {
  return loadSrsStore(userId).bonusXp || 0;
}

export function getSrsForecast(userId, { catalog = [], nowMs = Date.now(), daysAhead = 35 } = {}) {
  const store = loadSrsStore(userId);
  const byId = new Map((catalog || []).map(c => [c.id, c]));
  const todayKey = toLocalDateKey(nowMs);
  const maxMs = nowMs + Math.max(1, daysAhead) * DAY_MS;
  const dueByDate = {};
  let dueNow = 0;

  for (const [cardId, rec] of Object.entries(store.cards || {})) {
    const fact = ASIA_FACTS[cardId];
    if (!rec || !Number.isFinite(rec.dueAt) || !fact?.script) continue;
    const overdue = rec.dueAt <= nowMs;
    if (overdue) dueNow += 1;
    if (rec.dueAt > maxMs && !overdue) continue;
    const key = overdue ? todayKey : toLocalDateKey(rec.dueAt);
    const meta = byId.get(cardId);
    (dueByDate[key] ??= []).push({
      id: cardId,
      countryId: cardId,
      countryName: meta?.name || cardId,
      script: fact.script,
      reading: fact.reading || fact.script,
      meaning: fact.meaning || 'Sapaan lokal',
      overdue,
      dueAt: rec.dueAt,
    });
  }

  for (const list of Object.values(dueByDate)) {
    list.sort((a, b) => a.dueAt - b.dueAt);
  }
  return { todayKey, dueNow, dueByDate };
}

export function computeRegionMastery(allCards = [], store = emptyStore()) {
  return SRS_CORE_REGIONS.map(region => {
    const inRegion = allCards.filter(c => c.region === region);
    const total = inRegion.length;
    let mastered = 0;
    let reviewed = 0;
    for (const c of inRegion) {
      const rec = store.cards?.[c.id];
      if (!rec) continue;
      reviewed += 1;
      if (rec.mastered) mastered += 1;
    }
    const pct = total ? Math.round((mastered / total) * 100) : 0;
    return { region, total, mastered, reviewed, pct };
  });
}

export function computeSrsForecastBuckets(userId, { catalog = [], nowMs = Date.now() } = {}) {
  const forecast = getSrsForecast(userId, { catalog, nowMs, daysAhead: 35 });
  const todayKey = toLocalDateKey(nowMs);
  const tomorrowKey = toLocalDateKey(nowMs + DAY_MS);
  const day7End = toLocalDateKey(nowMs + 7 * DAY_MS);
  let today = 0;
  let tomorrow = 0;
  let week = 0;
  let later = 0;

  for (const [dateKey, list] of Object.entries(forecast.dueByDate)) {
    const count = list.length;
    if (dateKey <= todayKey) today += count;
    else if (dateKey === tomorrowKey) tomorrow += count;
    else if (dateKey <= day7End) week += count;
    else later += count;
  }

  return [
    { id: 'today', label: 'Hari ini', count: today },
    { id: 'tomorrow', label: 'Besok', count: tomorrow },
    { id: 'week', label: '3–7 hari', count: week },
    { id: 'later', label: '8–35 hari', count: later },
  ];
}

function normalizeCompact(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function hashSeed(input) {
  let h = 2166136261;
  const s = String(input || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle(items, seedStr) {
  const arr = [...items];
  let seed = hashSeed(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function formatAudioLabel(card) {
  const lang = String(card.language || '').trim();
  const country = String(card.countryName || card.id).trim();
  if (!lang || lang.toLowerCase() === country.toLowerCase()) return country;
  return `${country} · ${lang}`;
}

export function buildSrsQuizOptions(active, pool = [], mode = 'quiz-meaning', { count = 4, seed = '' } = {}) {
  if (!active) return [];
  const need = Math.max(2, count - 1);
  const candidates = seededShuffle(
    pool.filter(c => c && c.id !== active.id),
    `${active.id}:${mode}:${seed}`,
  );
  const decoys = [];

  if (mode === 'quiz-audio') {
    const activeLang = String(active.language || '').toLowerCase();
    const activeScript = String(active.script || '').trim().toLowerCase();
    const activeRead = normalizeCompact(active.reading);
    for (const c of candidates) {
      if (decoys.length >= need) break;
      const cLang = String(c.language || '').toLowerCase();
      const cScript = String(c.script || '').trim().toLowerCase();
      const cRead = normalizeCompact(c.reading);
      if (cLang === activeLang || cScript === activeScript || (activeRead && cRead && cRead === activeRead)) continue;
      if (decoys.some(d => d.langLow === cLang || d.scriptLow === cScript || (cRead && d.readNorm === cRead))) continue;
      decoys.push({
        id: c.id,
        label: formatAudioLabel(c),
        sub: c.region || '',
        correct: false,
        langLow: cLang,
        scriptLow: cScript,
        readNorm: cRead,
      });
    }
    const answer = {
      id: active.id,
      label: formatAudioLabel(active),
      sub: active.region || '',
      correct: true,
    };
    return seededShuffle([answer, ...decoys.map(({ id, label, sub, correct }) => ({ id, label, sub, correct }))], `ord:${active.id}:${mode}:${seed}`);
  }

  const tryAddMeaning = (id, label) => {
    const clean = String(label || '').trim();
    if (!clean) return false;
    if (areMeaningsConfusable(active.meaning, clean)) return false;
    if (decoys.some(prev => areMeaningsConfusable(prev.label, clean))) return false;
    decoys.push({ id, label: clean, sub: '', correct: false });
    return true;
  };
  for (const c of candidates) {
    if (decoys.length >= need) break;
    tryAddMeaning(c.id, c.meaning);
  }
  const fallbackList = seededShuffle(DISTINCT_PHRASE_DECOYS, `fb:${active.id}:${seed}`);
  for (const fb of fallbackList) {
    if (decoys.length >= need) break;
    tryAddMeaning(`fb-${fb.id}`, fb.label);
  }
  const answer = { id: active.id, label: active.meaning, sub: '', correct: true };
  return seededShuffle([answer, ...decoys], `ord:${active.id}:${mode}:${seed}`);
}
