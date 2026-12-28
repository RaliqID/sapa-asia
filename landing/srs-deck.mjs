import { ASIA_FACTS } from './asia-facts.mjs';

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

function storageKey(userId) {
  return STORAGE_PREFIX + (userId || 'guest');
}

function emptyStore() {
  return { version: 1, cards: {}, totalReviews: 0, bonusXp: 0 };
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

export function recordSrsReview(userId, cardId, quality, nowMs = Date.now()) {
  const store = loadSrsStore(userId);
  const prev = store.cards[cardId] || null;
  const next = computeNextSrsCard(prev, quality, nowMs);
  store.cards[cardId] = next;
  store.totalReviews += 1;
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
  return {
    reviewedCount,
    masteredCount,
    dueCount,
    unseenCount: Math.max(0, totalCards - reviewedCount),
    totalReviews: store.totalReviews || 0,
    bonusXp: store.bonusXp || 0,
  };
}

export function getSrsBonusXp(userId) {
  return loadSrsStore(userId).bonusXp || 0;
}

export function toLocalDateKey(ms) {
  const d = new Date(ms);
  const y = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

const SRS_REGIONS = Object.freeze([
  'Semua', 'Jatuh Tempo', 'Tersimpan',
  'Asia Tenggara', 'Asia Timur', 'Asia Selatan', 'Asia Tengah', 'Asia Barat',
]);

function renderSrsCardHtml({ active, safeIdx, total, revealed, speakerIcon }) {
  if (!active) return '';
  const intervalHint = active.srs?.intervalDays
    ? `Interval terakhir: ${active.srs.intervalDays} hari`
    : 'Kartu baru · Belum pernah diulas';
  const backHtml = revealed
    ? `<div class="rb-srs-back">
        <div class="rb-srs-answer-box">
          <span class="rb-srs-reading">${escapeHtml(active.reading)}</span>
          <strong class="rb-srs-meaning">“${escapeHtml(active.meaning)}”</strong>
          ${active.etiquette ? `<p class="rb-srs-etiquette"><strong>Etika ${escapeHtml(active.countryName)}:</strong> ${escapeHtml(active.etiquette)}</p>` : ''}
        </div>
        <p class="rb-srs-rate-prompt">Seberapa lancar kamu mengingat frasa ini?</p>
        <div class="rb-srs-ratings">
          ${SRS_RATINGS.map(r => `<button type="button" class="rb-srs-rate-btn is-${r.tone}" data-srs-rate="${r.quality}"><strong>${escapeHtml(r.label)}</strong><small>${escapeHtml(r.sub)}</small></button>`).join('')}
        </div>
      </div>`
    : `<div class="rb-srs-reveal-row"><button type="button" class="rb-btn-primary" id="rb-srs-reveal">Buka Arti &amp; Etika</button></div>`;

  return `<article class="rb-srs-card${revealed ? ' is-revealed' : ''}" aria-label="Kartu hafalan ${escapeHtml(active.countryName)}">
      <div class="rb-srs-card-meta">
        <span class="rb-srs-badge">${escapeHtml(active.countryName)} · ${escapeHtml(active.region)}</span>
        <span class="rb-srs-counter">${safeIdx + 1} / ${total} · ${escapeHtml(intervalHint)}</span>
      </div>
      <div class="rb-srs-front">
        <span class="rb-phrase-label">${escapeHtml(active.language)}</span>
        <strong class="rb-srs-script" dir="auto">${escapeHtml(active.script)}</strong>
        <div class="rb-srs-audio-row">
          <button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(active.script)}" data-speak-lang="${escapeHtml(active.lang)}">${speakerIcon}<span>Dengar pelafalan</span></button>
        </div>
      </div>
      ${backHtml}
    </article>`;
}

export function renderSrsStudioHtml({
  cards,
  queue,
  stats,
  regionFilter,
  cardIndex,
  revealed,
  sessionCount,
  lastFeedback,
  speakerIcon,
}) {
  const safeIdx = queue.length ? Math.min(cardIndex, queue.length - 1) : 0;
  const active = queue[safeIdx] || null;
  const filtersHtml = SRS_REGIONS.map(reg => {
    const label = reg === 'Semua' ? `Semua (${cards.length})` : reg;
    const isAct = regionFilter === reg;
    return `<button type="button" class="rb-srs-chip${isAct ? ' is-active' : ''}" data-srs-filter="${escapeHtml(reg)}" aria-pressed="${isAct ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
  }).join('');

  const emptyMsg = regionFilter === 'Tersimpan'
    ? 'Belum ada frasa yang kamu simpan dari Atlas atau Quest. Simpan frasa dulu atau latih semua 48 negara.'
    : 'Semua kartu pada filter ini sudah terulas untuk hari ini.';
  const stageHtml = active
    ? renderSrsCardHtml({ active, safeIdx, total: queue.length, revealed, speakerIcon })
    : `<div class="rb-srs-empty" role="status"><h3>Dek selesai atau kosong</h3><p>${escapeHtml(emptyMsg)}</p><button type="button" class="rb-btn-primary" data-srs-filter="Semua">Buka Semua 48 Negara</button></div>`;

  return `
    <div class="rb-shell rb-shell--srs">
      <div class="rb-content rb-content--narrow">
        <div class="rb-subnav">
          <button type="button" class="rb-back-btn" id="rb-to-lobby">&#8592; Kursus 12 Bahasa</button>
          <div class="rb-srs-stats-bar" aria-label="Ringkasan memori SRS">
            <span>Dikuasai <strong>${stats.masteredCount}/48</strong></span>
            <span>Diulas <strong>${stats.totalReviews}×</strong></span>
            <span>Sesi ini <strong>${sessionCount}</strong></span>
            <span><strong>+${stats.bonusXp} XP</strong></span>
          </div>
        </div>
        <header class="rb-srs-header">
          <span class="rb-kicker">Spaced Repetition (SM-2) · 48 Negara Asia</span>
          <h1>Dek Hafalan Cerdas 48 Bahasa</h1>
          <p>Uji ingatan frasa asli lintas Asia. Kartu yang sulit akan muncul lebih cepat; kartu yang kamu kuasai otomatis dijadwalkan ulang beberapa hari kemudian.</p>
        </header>
        <div class="rb-srs-filters" role="group" aria-label="Filter kawasan dek SRS">${filtersHtml}</div>
        ${lastFeedback ? `<div class="rb-feedback is-success" role="status">${escapeHtml(lastFeedback)}</div>` : ''}
        ${stageHtml}
      </div>
    </div>`;
}

