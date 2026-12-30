import { onLocaleChange } from './i18n.mjs';
import { deskLanguageCatalog, expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { buildExtraCountryMeta, loadDossierLanguageCourse } from './language-courses.mjs';
import { getPureDialogue, isRtlLang, normalizeDialogueLine } from './language-dialogues.mjs';
import {
  PASS_ACCURACY_PCT,
  buildRemediSession,
  computeLessonScore,
  createAssessmentSession,
  firstUnansweredDestination,
  isItemAnswered,
  isStepUnlocked,
} from './language-assessment.mjs';
import {
  buildSrsDeckCards,
  buildSrsQuizOptions,
  computeRegionMastery,
  computeSrsForecastBuckets,
  getSrsStats,
  loadSrsStore,
  pickSrsQueue,
  recordSrsReview,
  resetSrsStore,
} from './srs-deck.mjs';
import { renderSrsStudioHtml } from './srs-deck-view.mjs';
import { downloadLanguageCertificatePng } from './passport-card.mjs';
import { soundEngine } from './sound-engine.mjs';

const TOPIC_STORAGE_PREFIX = 'sapa-asia.lang-topics.v1.';
const TOPIC_IDS = ['greetings', 'directions', 'ordering'];

const SPEAKER_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;

const LESSON_STEPS = [
  { id: 'materi', num: 1, label: 'Materi' },
  { id: 'practice', num: 2, label: 'Latihan' },
  { id: 'dialogue', num: 3, label: 'Dialog' },
  { id: 'summary', num: 4, label: 'Selesai' },
];

export const TOPIC_XP = { listen: 20, build: 25, dialogue: 20 };

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function emptyTopicEntry() {
  return { listen: false, build: false, dialogue: false, completed: false };
}

function loadTopicProgress(userId) {
  const result = {};
  let stored = null;
  try {
    stored = JSON.parse(localStorage.getItem(TOPIC_STORAGE_PREFIX + (userId || 'guest')) || 'null');
  } catch {
    stored = null;
  }
  for (const item of deskLanguageCatalog) {
    const c = expeditionCountriesById.get(item.id);
    const ids = c?.topics?.length ? c.topics.map(t => t.id) : TOPIC_IDS;
    result[item.id] = {};
    for (const tid of ids) {
      const raw = stored?.[item.id]?.[tid];
      const listen = Boolean(raw?.listen);
      const build = Boolean(raw?.build);
      const dialogue = Boolean(raw?.dialogue);
      result[item.id][tid] = {
        listen,
        build,
        dialogue,
        completed: Boolean(raw?.completed || (listen && build && dialogue)),
      };
    }
  }
  if (stored && typeof stored === 'object') {
    for (const extraId of Object.keys(stored)) {
      if (result[extraId]) continue;
      result[extraId] = {};
      for (const tid of TOPIC_IDS) {
        const raw = stored[extraId]?.[tid];
        const listen = Boolean(raw?.listen);
        const build = Boolean(raw?.build);
        const dialogue = Boolean(raw?.dialogue);
        result[extraId][tid] = {
          listen,
          build,
          dialogue,
          completed: Boolean(raw?.completed || (listen && build && dialogue)),
        };
      }
    }
  }
  return result;
}

function saveTopicProgress(userId, data) {
  try {
    localStorage.setItem(TOPIC_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLanguageTopicProgress(userId) {
  try {
    localStorage.removeItem(TOPIC_STORAGE_PREFIX + (userId || 'guest'));
  } catch {
    // Ignore storage errors
  }
}

export function getPracticedLanguageTopics(userId) {
  const data = loadTopicProgress(userId);
  const items = [];
  for (const country of expeditionCountries) {
    for (const topic of country.topics || []) {
      const e = data[country.id]?.[topic.id];
      if (e && (e.listen || e.build || e.dialogue || e.completed)) {
        items.push({ country, topic, entry: e });
      }
    }
  }
  return items;
}

export function getLanguageTopicXp(userId) {
  const data = loadTopicProgress(userId);
  let total = 0;
  for (const item of deskLanguageCatalog) {
    for (const tid of TOPIC_IDS) {
      const e = data[item.id]?.[tid];
      if (!e) continue;
      if (e.listen) total += TOPIC_XP.listen;
      if (e.build) total += TOPIC_XP.build;
      if (e.dialogue) total += TOPIC_XP.dialogue;
    }
  }
  return total;
}

export function createLanguageRoom({
  container,
  getUser,
  getPrefs,
  getCatalog = () => [],
  getSavedPhraseIds = () => [],
  isMobile,
  speak,
  recordLesson,
  syncLegacyProgress,
  onNavigateAtlas,
  onOpenCountryInAtlas,
  onOpenBasics,
  onOpenQuest,
  onAskNara,
  onStartTour,
  onStatsChange,
}) {
  let topicProgress = loadTopicProgress(getUser()?.id);
  let speakDelayTimer = 0;
  let lastSummaryCueKey = '';
  let lastPulseKey = '';
  let lastRenderSig = null;
  let lastDialogueBubbleCount = 0;
  const scheduleAutoSpeak = (text, lang) => {
    if (speakDelayTimer) window.clearTimeout(speakDelayTimer);
    speakDelayTimer = window.setTimeout(() => {
      speakDelayTimer = 0;
      speak(text, lang);
    }, 290);
  };
  const state = {
    phase: 'lobby', // 'lobby' | 'topics' | 'lesson' | 'srs'
    countryId: expeditionCountries[0].id,
    topicId: expeditionCountries[0].topics[0].id,
    step: 'materi', // 'materi' | 'practice' | 'dialogue' | 'summary'
    practiceSub: 'listen', // 'listen' | 'build'
    loadingLangId: null,
    loadError: null,
    audioSlow: false,
    extraRegion: 'Semua',
    extraQuery: '',
    extraStatus: 'all',
    srsFilter: 'Semua',
    srsMode: 'flip',
    srsIndex: 0,
    srsRevealed: false,
    srsHintOpen: false,
    srsQuizPick: null,
    srsQuizLockedCard: null,
    srsQuizNonce: 0,
    srsSessionCount: 0,
    srsSessionXp: 0,
    srsFeedback: '',
    listenPick: {},
    buildTiles: {},
    buildFeedback: {},
    dialogueTurn: {},
    dialogueLog: {},
    dialogueHintOpen: {},
    dialogueReplaying: {},
    dialogueShowTranslation: false,
    dialogueShowReading: true,
    assess: {},
  };

  // Banner uses static expedition-poster.png (zero extra WebGL context or background zoom).

  function persistTopics() {
    saveTopicProgress(getUser()?.id, topicProgress);
    syncLegacyProgress?.(getLegacySummary());
    onStatsChange?.();
  }

  function currentCountry() {
    return expeditionCountriesById.get(state.countryId) || expeditionCountries[0];
  }

  function currentTopic() {
    const c = currentCountry();
    return c.topics.find(t => t.id === state.topicId) || c.topics[0];
  }

  function topicKey(countryId, topicId) {
    return `${countryId}:${topicId}`;
  }

  function entryFor(countryId, topicId) {
    if (!topicProgress[countryId]) topicProgress[countryId] = {};
    if (!topicProgress[countryId][topicId]) topicProgress[countryId][topicId] = emptyTopicEntry();
    return topicProgress[countryId][topicId];
  }

  function countCompletedTopics(countryId) {
    const c = expeditionCountriesById.get(countryId);
    const ids = c?.topics?.length ? c.topics.map(t => t.id) : TOPIC_IDS;
    return ids.filter(tid => entryFor(countryId, tid).completed).length;
  }

  function isLanguageMastered(countryId) {
    const c = expeditionCountriesById.get(countryId);
    const total = c?.topics?.length || TOPIC_IDS.length;
    return countCompletedTopics(countryId) >= total;
  }

  function getSummary() {
    let completedTopics = 0;
    let totalTopics = 0;
    let totalXp = 0;
    let masteredLanguages = 0;
    const perCountryDone = {};
    for (const item of deskLanguageCatalog) {
      totalTopics += TOPIC_IDS.length;
      let doneInLang = 0;
      for (const tid of TOPIC_IDS) {
        const e = entryFor(item.id, tid);
        if (e.listen) totalXp += TOPIC_XP.listen;
        if (e.build) totalXp += TOPIC_XP.build;
        if (e.dialogue) totalXp += TOPIC_XP.dialogue;
        if (e.completed) {
          completedTopics += 1;
          doneInLang += 1;
        }
      }
      perCountryDone[item.id] = doneInLang;
      if (doneInLang >= TOPIC_IDS.length) masteredLanguages += 1;
    }
    const maxXp = totalTopics * (TOPIC_XP.listen + TOPIC_XP.build + TOPIC_XP.dialogue);
    return {
      completedTopics,
      totalTopics,
      perCountryDone,
      totalXp,
      maxXp,
      masteredLanguages,
      totalLanguages: deskLanguageCatalog.length,
    };
  }

  function getLegacySummary() {
    const map = {};
    for (const c of expeditionCountries) {
      const topics = c.topics || [];
      const anyListen = topics.some(t => entryFor(c.id, t.id).listen);
      const anyBuild = topics.some(t => entryFor(c.id, t.id).build);
      const anyDialogue = topics.some(t => entryFor(c.id, t.id).dialogue);
      const mastered = isLanguageMastered(c.id);
      map[c.id] = {
        journal: anyListen,
        training: anyBuild,
        dialogue: anyDialogue,
        mission: mastered,
        missionStep: mastered ? 2 : (anyDialogue ? 1 : 0),
        stamped: mastered,
      };
    }
    return map;
  }

  function stopAmbient3D() {
    // Banner uses a static poster image for zero VRAM overhead and no camera zoom.
  }

  function destroyAmbient3D() {
    stopAmbient3D();
  }

  async function mountAmbient3DBanner() {
    const host = container.querySelector('#rb-banner-stage');
    if (host) host.dataset.deskState = 'poster';
  }

  function firstUnfinishedTopic(countryId) {
    const c = expeditionCountriesById.get(countryId) || expeditionCountries[0];
    return c.topics.find(t => !entryFor(c.id, t.id).completed) || c.topics[0];
  }

  function openLobby() {
    state.phase = 'lobby';
    state.loadError = null;
    lastRenderSig = null;
    lastDialogueBubbleCount = 0;
    render();
  }

  function openSrsDeck() {
    state.phase = 'srs';
    state.srsRevealed = false;
    state.srsHintOpen = false;
    state.srsQuizPick = null;
    state.srsQuizLockedCard = null;
    state.srsFeedback = '';
    lastRenderSig = null;
    lastDialogueBubbleCount = 0;
    destroyAmbient3D();
    render();
  }

  function getExtraCatalog() {
    const coreIds = new Set(deskLanguageCatalog.map(l => l.id));
    return (getCatalog?.() || [])
      .filter(c => c && c.id && !coreIds.has(c.id))
      .map(c => buildExtraCountryMeta(c))
      .filter(Boolean)
      .sort((a, b) => a.countryName.localeCompare(b.countryName));
  }

  function renderExtraCardsHtml(extraCatalog) {
    const q = String(state.extraQuery || '').trim().toLowerCase();
    const region = state.extraRegion || 'Semua';
    const status = state.extraStatus || 'all';
    const filtered = extraCatalog.filter(item => {
      if (region !== 'Semua' && item.region !== region) return false;
      const done = countCompletedTopics(item.id);
      if (status === 'done' && done < TOPIC_IDS.length) return false;
      if (status === 'todo' && done >= TOPIC_IDS.length) return false;
      if (q) {
        const hay = `${item.countryName} ${item.languageName} ${item.region} ${item.preview?.reading || ''} ${item.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (!filtered.length) {
      return `
        <div class="rb-extra-empty">
          <p>Tidak ada negara yang cocok dengan pencarianmu.</p>
          <button type="button" class="rb-filter-chip" id="rb-extra-reset">Atur ulang filter</button>
        </div>`;
    }
    return filtered.map(item => {
      const done = countCompletedTopics(item.id);
      const loading = state.loadingLangId === item.id;
      const mastered = done >= TOPIC_IDS.length;
      return `
        <article class="rb-soon-card rb-soon-card--live rb-extra-card${mastered ? ' is-mastered' : ''}">
          <div class="rb-soon-top">
            <span class="rb-soon-native" data-i18n-skip>${escapeHtml(item.nativeName)}</span>
            <div class="rb-soon-tools">
              ${item.preview?.script ? `<button type="button" class="rb-soon-audio" data-speak-preview="${escapeHtml(item.id)}" aria-label="Dengar sapaan ${escapeHtml(item.languageName)}" title="Dengar sapaan">${SPEAKER_ICON}</button>` : ''}
              <span class="rb-soon-tag is-live">${loading ? 'Memuat…' : mastered ? '✓ 3/3 Tuntas' : `${done}/3 Topik`}</span>
            </div>
          </div>
          <button type="button" class="rb-soon-open" data-open-lang="${escapeHtml(item.id)}" ${loading ? 'disabled' : ''}>
            <strong class="rb-soon-name">${escapeHtml(item.countryName)}</strong>
            <span class="rb-soon-country">${escapeHtml(item.languageName)} · ${escapeHtml(item.region)}</span>
            <span class="rb-soon-cta">${loading ? 'Menyiapkan materi…' : done > 0 ? 'Lanjutkan kursus →' : 'Mulai 3 topik →'}</span>
          </button>
        </article>`;
    }).join('');
  }

  async function openLanguage(countryId, { autoLesson = false } = {}) {
    const id = String(countryId || '').toUpperCase();
    if (!expeditionCountriesById.has(id)) {
      const meta = deskLanguageCatalog.find(item => item.id === id)
        || getExtraCatalog().find(item => item.id === id);
      if (!meta) return;
      state.loadingLangId = id;
      state.loadError = null;
      render();
      try {
        const loaded = await loadDossierLanguageCourse(id, meta);
        state.loadingLangId = null;
        if (!loaded) {
          state.loadError = `Materi kursus ${meta.languageName} belum tersedia.`;
          render();
          return;
        }
      } catch {
        state.loadingLangId = null;
        state.loadError = `Gagal memuat dossier ${meta.languageName}. Coba lagi.`;
        render();
        return;
      }
    }
    state.countryId = id;
    state.loadError = null;
    const recommended = firstUnfinishedTopic(id);
    state.topicId = recommended.id;
    if (autoLesson) {
      openTopic(id, recommended.id);
      return;
    }
    state.phase = 'topics';
    destroyAmbient3D();
    render();
  }

  function openTopic(countryId, topicId) {
    const c = expeditionCountriesById.get(countryId) || currentCountry();
    const t = c.topics.find(item => item.id === topicId) || c.topics[0];
    state.countryId = c.id;
    state.topicId = t.id;
    state.phase = 'lesson';
    state.step = 'materi';
    state.practiceSub = 'listen';
    destroyAmbient3D();
    render();
    container.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }

  function playRate() {
    return state.audioSlow ? 0.75 : (getPrefs?.()?.audioRate ?? 0.94);
  }

  function renderSlowToggleBtn() {
    const active = Boolean(state.audioSlow);
    return `<button type="button" class="rb-speed-pill${active ? ' is-active' : ''}" data-rb-slow-toggle aria-pressed="${active ? 'true' : 'false'}" title="${active ? 'Kembali ke kecepatan normal' : 'Putar lebih lambat (0.75x) untuk belajar pelafalan'}">${active ? '0.75×' : '1.0×'}</button>`;
  }

  function getExtraSummary() {
    const extraCatalog = getExtraCatalog();
    let bonusCompleted = 0;
    let bonusCountriesDone = 0;
    for (const item of extraCatalog) {
      const done = countCompletedTopics(item.id);
      bonusCompleted += done;
      if (done >= TOPIC_IDS.length) bonusCountriesDone += 1;
    }
    return {
      bonusCompleted,
      bonusTotal: extraCatalog.length * TOPIC_IDS.length,
      bonusCountriesDone,
      bonusCountriesTotal: extraCatalog.length,
    };
  }

  function renderLobby() {
    const summary = getSummary();
    const extraSummary = getExtraSummary();
    const mobile = Boolean(isMobile?.());
    const readyCatalog = deskLanguageCatalog.filter(l => l.available);
    const soonCatalog = deskLanguageCatalog.filter(l => !l.available);
    const extraCatalog = getExtraCatalog();
    const extraRegions = ['Semua', 'Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];

    return `
      <div class="rb-shell rb-shell--lobby">
        <header class="rb-hero-banner" id="rb-hero-banner">
          ${!mobile ? `
            <div class="rb-banner-stage" id="rb-banner-stage" data-desk-state="poster" aria-hidden="true">
              <img class="rb-banner-poster" src="/landing/media/expedition-poster.png" alt="" width="1600" height="1000" decoding="async">
            </div>
          ` : ''}
          <div class="rb-banner-scrim" aria-hidden="true"></div>
          <div class="rb-banner-inner">
            <div class="rb-banner-topbar">
              <button type="button" class="rb-pill-btn is-light" id="rb-back-atlas">&#8592; Kembali ke Peta 3D</button>
              <button type="button" class="atlas-guide-btn rb-guide-btn" id="rb-nara-guide" aria-label="Buka Panduan Nara untuk Ruang Bahasa">
                <img src="/landing/media/nara-wave.webp" alt="" width="22" height="22" aria-hidden="true">
                <span>Panduan Nara</span>
              </button>
            </div>
            <div class="rb-banner-main">
              <div class="rb-banner-copy">
                <span class="rb-banner-eyebrow">Ruang Bahasa · Sapa Asia</span>
                <h1 class="rb-banner-title">Pelajari sapaan, etika, dan dialog Asia</h1>
                <p class="rb-banner-lead">Pilih bahasa di bawah, pahami materinya dulu, lalu praktikkan langsung lewat latihan cepat dan simulasi percakapan.</p>
              </div>
              <div class="rb-banner-stats" id="rb-banner-stats" aria-label="Ringkasan progres Ruang Bahasa">
                <div class="rb-stat-item">
                  <span class="rb-stat-label">Topik tuntas</span>
                  <strong>${summary.completedTopics} / ${summary.totalTopics}</strong>
                </div>
                <div class="rb-stat-divider" aria-hidden="true"></div>
                <div class="rb-stat-item">
                  <span class="rb-stat-label">XP Bahasa</span>
                  <strong>${summary.totalXp} XP</strong>
                </div>
                ${extraSummary.bonusCountriesTotal > 0 ? `
                <div class="rb-stat-divider" aria-hidden="true"></div>
                <div class="rb-stat-item" data-test="rb-bonus-stat">
                  <span class="rb-stat-label">Bonus 36 negara</span>
                  <strong>${extraSummary.bonusCompleted} / ${extraSummary.bonusTotal}</strong>
                </div>` : ''}
              </div>
            </div>
          </div>
        </header>

        <div class="rb-content">
          <section class="rb-section" id="rb-ready-section" aria-labelledby="rb-ready-heading">
            <div class="rb-section-head">
              <div>
                <h2 class="rb-section-title" id="rb-ready-heading">Kursus bahasa unggulan</h2>
                <p class="rb-section-sub">Semua 12 bahasa Asia (36 topik) aktif penuh. Mulai dari 3 bahasa inti di bawah atau gulir ke 9 bahasa lainnya.</p>
              </div>
            </div>
            <div class="rb-ready-grid">
              ${readyCatalog.map(item => {
                const c = expeditionCountriesById.get(item.id);
                const done = countCompletedTopics(c.id);
                const total = c.topics.length;
                const mastered = done >= total;
                const nextTopic = firstUnfinishedTopic(c.id);
                const pct = Math.round((done / Math.max(1, total)) * 100);
                return `
                  <article class="rb-lang-card${mastered ? ' is-mastered' : ''}">
                    <div class="rb-lang-media">
                      <img src="${escapeHtml(c.photo)}" alt="${escapeHtml(c.photoAlt)}" width="480" height="240" decoding="async">
                      <span class="rb-lang-native">${escapeHtml(item.nativeName)}</span>
                      ${mastered ? `<span class="rb-lang-stamp">✓ Cap ${escapeHtml(c.stampScript)}</span>` : ''}
                    </div>
                    <div class="rb-lang-body">
                      <div class="rb-lang-meta">
                        <span>${escapeHtml(c.name)} · ${escapeHtml(c.city)}</span>
                        <strong>${done}/${total} topik</strong>
                      </div>
                      <h3 class="rb-lang-name">${escapeHtml(item.languageName)}</h3>
                      <p class="rb-lang-preview">Sapaan awal: <strong data-i18n-skip>${escapeHtml(c.topics[0].materi.phraseScript)}</strong> <span>(${escapeHtml(c.topics[0].materi.phraseMeaning)})</span></p>
                      <div class="rb-progress-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
                      <ul class="rb-topic-dots" aria-label="Daftar topik ${escapeHtml(item.languageName)}">
                        ${c.topics.map(t => {
                          const tDone = entryFor(c.id, t.id).completed;
                          return `<li class="${tDone ? 'is-done' : ''}">${tDone ? '✓ ' : `${t.num}. `}${escapeHtml(t.title)}</li>`;
                        }).join('')}
                      </ul>
                      <div class="rb-lang-foot">
                        <button type="button" class="rb-btn-primary" data-open-lang="${escapeHtml(c.id)}">
                          ${done === 0 ? 'Mulai belajar' : mastered ? 'Ulangi topik' : `Lanjut: ${escapeHtml(nextTopic.title)}`}
                        </button>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>

          <section class="rb-srs-promo" aria-label="Dek Hafalan Cerdas 48 Bahasa">
            <div class="rb-srs-promo-copy">
              <span class="rb-kicker">Spaced Repetition (SM-2) · 48 Negara Asia</span>
              <h2>Dek Hafalan Cerdas 48 Bahasa</h2>
              <p>Latih ingatan jangka panjang seluruh 48 frasa Asia &amp; frasa tersimpanmu dengan jadwal ulasan adaptif +5 XP per kartu.</p>
            </div>
            <div class="rb-srs-promo-right">
              ${(() => {
                const srs = getSrsStats(getUser()?.id);
                return `<div class="rb-srs-promo-meta"><span>Dikuasai <strong>${srs.masteredCount}/48</strong></span><span>Siap diulas <strong>${srs.dueCount}</strong></span><span>Ulasan <strong>${srs.totalReviews}×</strong></span></div>`;
              })()}
              <button type="button" class="rb-btn-primary" id="rb-open-srs">Buka Dek Hafalan 48 Negara &#8594;</button>
            </div>
          </section>

          ${state.loadError ? `<div class="rb-feedback is-wrong" role="alert">${escapeHtml(state.loadError)}</div>` : ''}

          <section class="rb-section rb-section--soon" id="rb-soon-section" aria-labelledby="rb-soon-heading">
            <div class="rb-section-head">
              <div>
                <h2 class="rb-section-title" id="rb-soon-heading">9 Bahasa Asia Lainnya · Aktif Penuh dari Dossier</h2>
                <p class="rb-section-sub">Setiap bahasa memiliki 3 topik lengkap (Materi &amp; Audio, Latihan Dengar &amp; Susun Kalimat, serta Simulasi Dialog).</p>
              </div>
              <div class="rb-lobby-filters" role="group" aria-label="Saring status kursus bahasa">
                ${[['all', `Semua (${soonCatalog.length})`], ['todo', 'Belum tuntas'], ['done', 'Sudah tuntas']].map(([fk, fl]) => (
                  `<button type="button" class="rb-filter-chip${(state.soonFilter || 'all') === fk ? ' is-active' : ''}" data-soon-filter="${fk}">${fl}</button>`
                )).join('')}
              </div>
            </div>
            <div class="rb-soon-grid">
              ${soonCatalog.filter(item => {
                const done = countCompletedTopics(item.id);
                if (state.soonFilter === 'done') return done >= TOPIC_IDS.length;
                if (state.soonFilter === 'todo') return done < TOPIC_IDS.length;
                return true;
              }).map(item => {
                const done = countCompletedTopics(item.id);
                const loading = state.loadingLangId === item.id;
                const mastered = done >= TOPIC_IDS.length;
                return `
                <article class="rb-soon-card rb-soon-card--live${mastered ? ' is-mastered' : ''}">
                  <div class="rb-soon-top">
                    <span class="rb-soon-native" data-i18n-skip>${escapeHtml(item.nativeName)}</span>
                    <div class="rb-soon-tools">
                      ${item.preview?.script ? `<button type="button" class="rb-soon-audio" data-speak-preview="${escapeHtml(item.id)}" aria-label="Dengar sapaan ${escapeHtml(item.languageName)}" title="Dengar sapaan">${SPEAKER_ICON}</button>` : ''}
                      <span class="rb-soon-tag is-live">${loading ? 'Memuat…' : mastered ? '✓ 3/3 Tuntas' : `${done}/3 Topik`}</span>
                    </div>
                  </div>
                  <button type="button" class="rb-soon-open" data-open-lang="${escapeHtml(item.id)}" ${loading ? 'disabled' : ''}>
                    <strong class="rb-soon-name">${escapeHtml(item.languageName)}</strong>
                    <span class="rb-soon-country">${escapeHtml(item.countryName)} · ${escapeHtml(item.preview?.reading || '')}</span>
                    <span class="rb-soon-cta">${loading ? 'Menyiapkan materi…' : done > 0 ? 'Lanjutkan kursus →' : 'Mulai 3 topik →'}</span>
                  </button>
                </article>`;
              }).join('')}
            </div>
          </section>

          ${extraCatalog.length ? `
          <section class="rb-section rb-section--extra" id="rb-extra-section" aria-labelledby="rb-extra-heading">
            <div class="rb-section-head">
              <div>
                <h2 class="rb-section-title" id="rb-extra-heading">${extraCatalog.length} Negara Asia Lainnya · Kursus Dossier Lengkap</h2>
                <p class="rb-section-sub">Seluruh negara Asia lainnya aktif penuh dari dossier terverifikasi (3 topik, audio sapaan, latihan, dan dialog).</p>
              </div>
              <div class="rb-lobby-filters" role="group" aria-label="Saring status kursus bahasa">
                ${[['all', 'Semua'], ['todo', 'Belum tuntas'], ['done', 'Sudah tuntas']].map(([fk, fl]) => (
                  `<button type="button" class="rb-filter-chip${(state.extraStatus || 'all') === fk ? ' is-active' : ''}" data-extra-status="${fk}">${fl}</button>`
                )).join('')}
              </div>
            </div>
            <div class="rb-extra-toolbar">
              <div class="rb-extra-regions" role="group" aria-label="Saring negara berdasarkan kawasan">
                ${extraRegions.map(r => {
                  const cnt = r === 'Semua' ? extraCatalog.length : extraCatalog.filter(i => i.region === r).length;
                  return `<button type="button" class="rb-filter-chip${(state.extraRegion || 'Semua') === r ? ' is-active' : ''}" data-extra-region="${escapeHtml(r)}">${escapeHtml(r)} (${cnt})</button>`;
                }).join('')}
              </div>
              <input type="search" id="rb-extra-search" class="rb-extra-search" value="${escapeHtml(state.extraQuery || '')}" placeholder="Cari negara atau bahasa..." aria-label="Cari negara atau bahasa...">
            </div>
            <div class="rb-soon-grid" id="rb-extra-grid">
              ${renderExtraCardsHtml(extraCatalog)}
            </div>
          </section>` : ''}
        </div>
      </div>
    `;
  }

  function renderTopicsHub() {
    const country = currentCountry();
    const doneCount = countCompletedTopics(country.id);
    const totalCount = country.topics.length;
    const mastered = doneCount >= totalCount;
    const recommended = firstUnfinishedTopic(country.id);

    return `
      <div class="rb-shell rb-shell--topics">
        <div class="rb-content rb-content--narrow">
          <div class="rb-subnav">
            <button type="button" class="rb-back-btn" id="rb-to-lobby">&#8592; Semua Bahasa</button>
            <div class="rb-lang-switcher" role="tablist" aria-label="Ganti bahasa aktif">
              ${expeditionCountries.map(c => `
                <button type="button" class="rb-switch-pill${c.id === country.id ? ' is-active' : ''}" role="tab" aria-selected="${c.id === country.id ? 'true' : 'false'}" data-switch-lang="${escapeHtml(c.id)}">
                  ${escapeHtml(c.languageName.replace(/^Bahasa\s+/i, ''))}
                </button>
              `).join('')}
            </div>
          </div>

          <header class="rb-hub-header">
            <img class="rb-hub-photo" src="${escapeHtml(country.photo)}" alt="${escapeHtml(country.photoAlt)}" width="220" height="148" decoding="async">
            <div class="rb-hub-meta">
              <span class="rb-kicker">${escapeHtml(country.name)} · ${escapeHtml(country.city)}</span>
              <h1 class="rb-hub-title">${escapeHtml(country.languageName)}</h1>
              <p class="rb-hub-desc">Setiap topik dimulai dari penjelasan materi &amp; audio, dilanjutkan latihan singkat, lalu simulasi dialog dengan warga lokal.</p>
              <div class="rb-hub-badges">
                <span class="rb-status-chip${mastered ? ' is-done' : ''}">
                  ${mastered ? `✓ Cap ${escapeHtml(country.stampScript)} Tercap (${doneCount}/${totalCount})` : `${doneCount} dari ${totalCount} topik selesai`}
                </span>
                <a class="rb-profile-link" href="${escapeHtml(country.profileHref)}">Baca profil ${escapeHtml(country.name)} &#8599;</a>
                <button type="button" class="rb-btn-secondary rb-ask-nara-btn" id="rb-hub-ask-nara" data-ask-nara="${escapeHtml(country.id)}">Tanya Nara</button>
                ${mastered ? '<button type="button" class="rb-btn-primary" id="rb-download-cert">Unduh Sertifikat (PNG)</button>' : ''}
              </div>
            </div>
          </header>

          <ol class="rb-topic-list">
            ${country.topics.map(topic => {
              const e = entryFor(country.id, topic.id);
              const isRecommended = !mastered && recommended.id === topic.id;
              return `
                <li class="rb-topic-card${e.completed ? ' is-done' : ''}${isRecommended ? ' is-recommended' : ''}">
                  <div class="rb-topic-num" aria-hidden="true">${e.completed ? '✓' : `0${topic.num}`}</div>
                  <div class="rb-topic-copy">
                    <div class="rb-topic-head">
                      <h2>${escapeHtml(topic.title)}</h2>
                      <span class="rb-xp-chip${e.completed ? ' is-earned' : ''}">${e.completed ? `✓ +${topic.xp} XP` : `+${topic.xp} XP`}</span>
                    </div>
                    <p class="rb-topic-sub">${escapeHtml(topic.subtitle)}</p>
                    <div class="rb-topic-phrase">
                      <span>Frasa inti:</span>
                      <strong>${escapeHtml(topic.materi.phraseScript)}</strong>
                      <small>${escapeHtml(topic.materi.phraseReading)} · “${escapeHtml(topic.materi.phraseMeaning)}”</small>
                    </div>
                  </div>
                  <div class="rb-topic-action">
                    <button type="button" class="${isRecommended ? 'rb-btn-primary' : 'rb-btn-secondary'}" data-open-topic="${escapeHtml(topic.id)}">
                      ${e.completed ? 'Ulangi' : isRecommended ? 'Mulai topik' : 'Buka'}
                    </button>
                  </div>
                </li>
              `;
            }).join('')}
          </ol>
        </div>
      </div>
    `;
  }

  function renderMateriStep(country, topic) {
    const m = topic.materi;
    return `
      <div class="rb-sheet-head"><span class="rb-kicker">Langkah 1 dari 4 · Materi &amp; Audio</span><h1 class="rb-sheet-title">${escapeHtml(topic.title)}</h1><p class="rb-sheet-lead">${escapeHtml(m.lead)}</p></div>
      <div class="rb-phrase-hero">
        <div><span class="rb-phrase-label">Frasa Kunci · ${escapeHtml(country.languageName)}</span><strong class="rb-phrase-script">${escapeHtml(m.phraseScript)}</strong><span class="rb-phrase-reading">${escapeHtml(m.phraseReading)} · “${escapeHtml(m.phraseMeaning)}”</span></div>
        <div class="rb-audio-group">${renderSlowToggleBtn()}<button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(m.phraseScript)}" data-speak-lang="${escapeHtml(m.phraseLang)}">${SPEAKER_ICON}<span>Dengar suara</span></button></div>
      </div>
      <div class="rb-materi-blocks">
        <div class="rb-materi-block"><span class="rb-block-label">Kapan dipakai</span><p>${escapeHtml(m.whenToUse)}</p></div>
        <div class="rb-materi-block"><span class="rb-block-label">Cara ucapkan</span><p>${escapeHtml(m.pronunciationGuide)}</p></div>
        <div class="rb-materi-block"><span class="rb-block-label">Etika lokal · ${escapeHtml(m.etiquetteTitle)}</span><p>${escapeHtml(m.etiquetteBody)}</p></div>
        <div class="rb-materi-block is-example">
          <div class="rb-example-copy"><span class="rb-block-label">Contoh kalimat utuh</span><strong>${escapeHtml(m.exampleScript)}</strong><small>${escapeHtml(m.exampleReading)} · “${escapeHtml(m.exampleMeaning)}”</small></div>
          <button type="button" class="rb-audio-mini" data-speak-text="${escapeHtml(m.exampleScript)}" data-speak-lang="${escapeHtml(m.phraseLang)}" aria-label="Dengar contoh kalimat">${SPEAKER_ICON}</button>
        </div>
      </div>
      <div class="rb-sheet-actions"><span class="rb-shortcut-hint">Tekan Spasi untuk memutar audio</span><button type="button" class="rb-btn-primary" id="rb-go-practice">Siap Latihan &#8594;</button></div>`;
  }

  function getSession(key) {
    if (!state.assess[key]) state.assess[key] = createAssessmentSession();
    return state.assess[key];
  }

  function finalizeTopicAssessment(country, topic, entry, key) {
    const sess = getSession(key);
    const score = computeLessonScore(topic, sess);
    if (score.isAllAnswered && !sess.awarded) {
      sess.awarded = true;
      let changed = false;
      if (sess.listen?.correct && !entry.listen) { entry.listen = true; changed = true; }
      if (sess.build?.correct && !entry.build) { entry.build = true; changed = true; }
      const allTurnsRight = topic.dialogue.turns.every((_, idx) => Boolean(sess.dialogue?.[idx]?.correct));
      if (allTurnsRight && !entry.dialogue) { entry.dialogue = true; changed = true; }
      if (score.passed && !entry.completed) { entry.completed = true; changed = true; }
      if (score.passed && (!entry.bestScore || score.pct > entry.bestScore)) {
        entry.bestScore = score.pct;
        entry.stars = score.stars;
        changed = true;
      }
      if (changed) persistTopics();
    }
    return score;
  }

  function renderPracticeStep(topic, entry, key) {
    const sess = getSession(key);
    if (state.practiceSub === 'listen') {
      const q = topic.listen, pick = state.listenPick[key], earned = entry.listen, locked = Boolean(sess.listen);
      const nextBtn = locked
        ? `<button type="button" class="rb-btn-primary" id="rb-go-build">${sess.remediIds && !sess.remediIds.includes('build') ? 'Lanjut ke Soal Berikutnya &#8594;' : 'Lanjut: Susun Kalimat &#8594;'}</button>`
        : `<span class="rb-lock-note">Wajib jawab sebelum lanjut · 1 kesempatan</span>`;
      return `
        <div class="rb-sheet-head"><div class="rb-sheet-head-row"><button type="button" class="rb-inline-back" id="rb-back-materi">&#8592; Lihat materi lagi</button><span class="rb-xp-chip${earned ? ' is-earned' : ''}">${earned ? '✓ +20 XP' : '+20 XP'}</span></div><span class="rb-kicker">Langkah 2 dari 4 · Latihan 1/2 (Dengar &amp; Tangkap)</span><h1 class="rb-sheet-title">${escapeHtml(q.prompt)}</h1></div>
        <div class="rb-option-list">${q.options.map((opt, idx) => {
          const isSelected = pick?.optionId === opt.id;
          const isCorrectShown = locked && opt.correct;
          const isWrongShown = isSelected && !opt.correct;
          const cls = isWrongShown ? ' is-wrong' : (isCorrectShown ? (isSelected ? ' is-correct' : ' is-correct-reveal') : '');
          const badge = isWrongShown
            ? '<span class="rb-option-badge is-err">✕ Pilihanmu</span>'
            : (isCorrectShown ? '<span class="rb-option-badge is-ok">✓ Jawaban tepat</span>' : '');
          return `<div class="rb-option-row"><button type="button" class="rb-option-card${cls}" data-listen-opt="${escapeHtml(opt.id)}" ${locked ? 'disabled' : ''}><span class="rb-option-key">${idx + 1}</span><span class="rb-option-copy"><strong>${escapeHtml(opt.script)}</strong><small>${escapeHtml(opt.reading)}</small></span>${badge}</button><button type="button" class="rb-audio-mini" data-speak-text="${escapeHtml(opt.script)}" data-speak-lang="${escapeHtml(opt.lang)}" aria-label="Dengar ${escapeHtml(opt.reading)}">${SPEAKER_ICON}</button></div>`;
        }).join('')}</div>
        ${pick ? `<div class="rb-feedback ${pick.correct ? 'is-success' : 'is-wrong'}" role="status">${escapeHtml(pick.feedback)}</div>` : ''}
        <div class="rb-sheet-actions"><span class="rb-shortcut-hint">Tombol 1–3 untuk memilih cepat</span>${nextBtn}</div>`;
    }
    const b = topic.build, placedIds = state.buildTiles[key] || [], feedback = state.buildFeedback[key], earned = entry.build;
    const locked = Boolean(sess.build);
    const placedTiles = placedIds.map(id => b.tiles.find(t => t.id === id)).filter(Boolean);
    const nextAction = locked
      ? `<button type="button" class="rb-btn-primary" id="rb-go-dialogue">${sess.remediIds && !topic.dialogue.turns.some((_, i) => sess.remediIds.includes(`dlg:${i}`)) ? 'Lihat Hasil Remedi &#8594;' : 'Lanjut: Simulasi Dialog &#8594;'}</button>`
      : `<button type="button" class="rb-btn-primary" id="rb-build-check" ${placedTiles.length < b.answerOrder.length ? 'disabled' : ''}>Periksa Susunan</button>`;
    return `
      <div class="rb-sheet-head"><div class="rb-sheet-head-row"><button type="button" class="rb-inline-back" id="rb-back-listen">&#8592; Kembali ke Dengar &amp; Tangkap</button><span class="rb-xp-chip${earned ? ' is-earned' : ''}">${earned ? '✓ +25 XP' : '+25 XP'}</span></div><span class="rb-kicker">Langkah 2 dari 4 · Latihan 2/2 (Susun Kalimat)</span><h1 class="rb-sheet-title">${escapeHtml(b.prompt)}</h1></div>
      <div class="rb-target-box"><div><span class="rb-phrase-label">Target Arti</span><strong>${escapeHtml(b.meaning)}</strong></div><div class="rb-audio-group">${renderSlowToggleBtn()}<button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(b.speakText)}" data-speak-lang="${escapeHtml(b.speakLang)}">${SPEAKER_ICON}<span>Dengar target</span></button></div></div>
      <div class="rb-answer-tray${feedback?.kind === 'success' ? ' is-correct' : ''}${feedback?.kind === 'wrong' ? ' is-wrong' : ''}">${placedTiles.length ? placedTiles.map(tile => `<button type="button" class="rb-word-tile is-placed" data-remove-tile="${escapeHtml(tile.id)}" ${locked ? 'disabled' : ''}><strong>${escapeHtml(tile.text)}</strong><small>${escapeHtml(tile.gloss)}</small></button>`).join('') : `<span class="rb-tray-empty">Ketuk ubin kata di bawah secara berurutan...</span>`}</div>
      <div class="rb-tile-bank">${b.tiles.map(tile => `<button type="button" class="rb-word-tile" data-add-tile="${escapeHtml(tile.id)}" ${(locked || placedIds.includes(tile.id)) ? 'disabled' : ''}><strong>${escapeHtml(tile.text)}</strong><small>${escapeHtml(tile.gloss)}</small></button>`).join('')}</div>
      ${feedback ? `<div class="rb-feedback ${feedback.kind === 'success' ? 'is-success' : 'is-wrong'}" role="status">${escapeHtml(feedback.text)}</div>` : ''}
      <div class="rb-sheet-actions"><button type="button" class="rb-btn-secondary" id="rb-build-reset" ${locked ? 'disabled' : ''}>Reset Ubin</button><div class="rb-action-group">${locked ? '' : '<span class="rb-lock-note">1 kesempatan · terkunci setelah dicek</span>'}${nextAction}</div></div>`;
  }

  function resolveTopicDialogue(country, topic) {
    return getPureDialogue(country?.id, topic?.id) || topic?.dialogue;
  }

  function renderChatBubbleHtml(m, { showReading, showTranslation }) {
    const lang = m.lang || 'id-ID';
    const dir = isRtlLang(lang) ? 'rtl' : 'ltr';
    const roleCls = m.role === 'user' ? 'is-user' : (m.warn ? 'is-warn' : 'is-npc');
    return `<div class="rb-chat-bubble ${roleCls}">
      <div class="rb-chat-head">
        <span class="rb-chat-sender">${escapeHtml(m.sender)}</span>
        <button type="button" class="rb-chat-speak" data-speak-text="${escapeHtml(m.script)}" data-speak-lang="${escapeHtml(lang)}" aria-label="Dengar ucapan ${escapeHtml(m.sender)}">${SPEAKER_ICON}</button>
      </div>
      <p class="rb-chat-script" lang="${escapeHtml(lang)}" dir="${dir}">${escapeHtml(m.script)}</p>
      ${showReading && m.reading ? `<p class="rb-chat-reading">${escapeHtml(m.reading)}</p>` : ''}
      ${showTranslation && m.meaning ? `<p class="rb-chat-meaning">${escapeHtml(m.meaning)}</p>` : ''}
      ${m.note ? `<p class="rb-chat-note"><strong>Catatan Nara:</strong> ${escapeHtml(m.note)}</p>` : ''}
    </div>`;
  }

  function renderDialogueStep(country, topic, entry, key) {
    const dlg = resolveTopicDialogue(country, topic), userName = getUser()?.name || 'Penjelajah', earned = entry.dialogue;
    const sess = getSession(key);
    const replaying = Boolean(state.dialogueReplaying[key]);
    const nextUnansweredTurn = dlg.turns.findIndex((_, idx) => !sess.dialogue[idx]);
    const turnIdx = (earned && !replaying && !sess.remediIds) ? dlg.turns.length : (nextUnansweredTurn === -1 ? dlg.turns.length : nextUnansweredTurn);
    const activeTurn = dlg.turns[turnIdx] || null, hintOpen = Boolean(state.dialogueHintOpen[key]);
    const fallbackLang = topic?.materi?.phraseLang || 'id-ID';
    const hasReading = dlg.turns.some(t => {
      const npc = normalizeDialogueLine(t.npcLine, fallbackLang);
      return Boolean(npc.reading) || t.choices.some(c => Boolean(normalizeDialogueLine(c.label, fallbackLang).reading));
    });
    const hasTranslation = dlg.turns.some(t => {
      const npc = normalizeDialogueLine(t.npcLine, fallbackLang);
      return Boolean(npc.meaning) || t.choices.some(c => Boolean(normalizeDialogueLine(c.label, fallbackLang).meaning));
    });
    const showReading = hasReading && Boolean(state.dialogueShowReading);
    const showTranslation = hasTranslation && Boolean(state.dialogueShowTranslation);

    if (!state.dialogueLog[key]) {
      if (earned && !replaying && !sess.remediIds) {
        const seeded = [];
        for (const t of dlg.turns) {
          const good = t.choices.find(c => c.correct) || t.choices[0];
          const npcLine = normalizeDialogueLine(t.npcLine, fallbackLang);
          const goodLabel = normalizeDialogueLine(good.label, fallbackLang);
          const goodReply = normalizeDialogueLine(good.npcReply, fallbackLang);
          seeded.push(
            { role: 'npc', sender: dlg.npcName, ...npcLine },
            { role: 'user', sender: userName, ...goodLabel },
            { role: 'npc', sender: dlg.npcName, ...goodReply },
          );
        }
        state.dialogueLog[key] = seeded;
      } else {
        const firstLine = normalizeDialogueLine(dlg.turns[Math.min(turnIdx, dlg.turns.length - 1)].npcLine, fallbackLang);
        state.dialogueLog[key] = [{ role: 'npc', sender: dlg.npcName, ...firstLine }];
      }
    }

    const togglesHtml = `<div class="rb-dlg-toggles" role="group" aria-label="Tampilan bantuan bahasa">
      ${renderSlowToggleBtn()}
      ${hasReading ? `<button type="button" class="rb-dlg-toggle-btn${showReading ? ' is-active' : ''}" id="rb-toggle-reading" aria-pressed="${showReading ? 'true' : 'false'}">Cara baca</button>` : ''}
      ${hasTranslation ? `<button type="button" class="rb-dlg-toggle-btn${showTranslation ? ' is-active' : ''}" id="rb-toggle-translation" aria-pressed="${showTranslation ? 'true' : 'false'}">Terjemahan ID</button>` : ''}
    </div>`;

    const choicesHtml = activeTurn
      ? `<div class="rb-dlg-meta-row">
          <button type="button" class="rb-inline-back" id="rb-dialogue-hint">${hintOpen ? 'Sembunyikan petunjuk Nara' : 'Butuh petunjuk Nara?'}</button>
          ${togglesHtml}
        </div>
        ${hintOpen ? `<p class="rb-hint-box">${escapeHtml(activeTurn.hint)}</p>` : ''}
        <div class="rb-option-list">${activeTurn.choices.map((choice, idx) => {
          const line = normalizeDialogueLine(choice.label, fallbackLang);
          const dir = isRtlLang(line.lang) ? 'rtl' : 'ltr';
          return `<div class="rb-option-row">
            <button type="button" class="rb-option-card" data-dialogue-choice="${idx}" data-turn-idx="${turnIdx}">
              <span class="rb-option-key">${idx + 1}</span>
              <span class="rb-option-copy">
                <strong lang="${escapeHtml(line.lang)}" dir="${dir}">${escapeHtml(line.script)}</strong>
                ${showReading && line.reading ? `<small class="rb-choice-reading">${escapeHtml(line.reading)}</small>` : ''}
                ${showTranslation && line.meaning ? `<small class="rb-choice-meaning">${escapeHtml(line.meaning)}</small>` : ''}
              </span>
            </button>
            <button type="button" class="rb-audio-mini" data-speak-text="${escapeHtml(line.script)}" data-speak-lang="${escapeHtml(line.lang)}" aria-label="Dengar opsi ${idx + 1}">${SPEAKER_ICON}</button>
          </div>`;
        }).join('')}</div>`
      : `${togglesHtml ? `<div class="rb-dlg-meta-row is-end">${togglesHtml}</div>` : ''}<div class="rb-sheet-actions"><button type="button" class="rb-btn-secondary" id="rb-dialogue-replay">Ulangi Dialog</button><button type="button" class="rb-btn-primary" id="rb-go-summary">Lihat Nilai &amp; Revisi &#8594;</button></div>`;

    return `
      <div class="rb-sheet-head"><div class="rb-sheet-head-row"><span class="rb-kicker">Langkah 3 dari 4 · Simulasi Dialog (${escapeHtml(dlg.npcName)})</span><span class="rb-xp-chip${earned ? ' is-earned' : ''}">${earned ? '✓ +20 XP' : '+20 XP'}</span></div><h1 class="rb-sheet-title">${escapeHtml(topic.situation)}</h1><p class="rb-sheet-lead">${escapeHtml(dlg.lead)}</p></div>
      <div class="rb-chat-thread">${state.dialogueLog[key].map(m => renderChatBubbleHtml(m, { showReading, showTranslation })).join('')}</div>
      ${choicesHtml}`;
  }

  function renderSummaryStep(country, topic, entry, key) {
    const rawScore = finalizeTopicAssessment(country, topic, entry, key);
    const savedPct = Math.max(PASS_ACCURACY_PCT, Math.min(100, Number(entry.bestScore) || 100));
    const savedCorrect = Math.round((savedPct / 100) * rawScore.total);
    const score = (!rawScore.isAllAnswered && entry.completed)
      ? {
          ...rawScore,
          passed: true,
          pct: savedPct,
          stars: Number(entry.stars) || (savedPct >= 90 ? 3 : 2),
          correct: savedCorrect,
          wrong: Math.max(0, rawScore.total - savedCorrect),
          mistakes: [],
        }
      : rawScore;
    const doneInLang = countCompletedTopics(country.id), mastered = isLanguageMastered(country.id);
    const nextTopic = country.topics[country.topics.findIndex(t => t.id === topic.id) + 1] || null, m = topic.materi;
    const starText = score.stars === 3 ? '★★★' : (score.stars === 2 ? '★★☆' : '☆☆☆');
    const reviewHtml = score.mistakes.length
      ? `<section class="rb-review-section" aria-label="Revisi soal yang salah">
           <h2 class="rb-review-title">Pembahasan &amp; Revisi (${score.mistakes.length} salah)</h2>
           <ul class="rb-review-list">${score.mistakes.map(item => `
             <li class="rb-review-item">
               <div class="rb-review-head">
                 <span class="rb-review-label">${escapeHtml(item.label)}</span>
                 ${item.speakText ? `<button type="button" class="rb-audio-mini" data-speak-text="${escapeHtml(item.speakText)}" data-speak-lang="${escapeHtml(item.speakLang)}" aria-label="Dengar jawaban tepat">${SPEAKER_ICON}</button>` : ''}
               </div>
               <div class="rb-review-diff">
                 <span class="rb-review-bad">Jawabanmu: ${escapeHtml(item.chosen || '-')}</span>
                 <span class="rb-review-good">Jawaban tepat: ${escapeHtml(item.expected)}</span>
               </div>
               ${item.explanation ? `<p class="rb-review-explain">${escapeHtml(item.explanation)}</p>` : ''}
             </li>`).join('')}</ul>
         </section>`
      : '';
    const actionsHtml = !score.passed
      ? `<button type="button" class="rb-btn-secondary" id="rb-back-materi">Baca Materi Lagi</button><button type="button" class="rb-btn-primary" id="rb-start-remedi">Ulangi ${score.mistakes.length} Soal Salah (Remedi) &#8594;</button>`
      : (mastered
        ? `<button type="button" class="rb-btn-secondary" id="rb-summary-topics">Daftar Topik</button><div class="rb-action-group">${score.mistakes.length ? '<button type="button" class="rb-btn-secondary" id="rb-start-remedi">Perbaiki ke 100%</button>' : ''}<button type="button" class="rb-btn-secondary" id="rb-summary-cert">Unduh Sertifikat (PNG)</button>${onOpenQuest ? `<button type="button" class="rb-btn-primary" id="rb-summary-quest">Lanjut: Quest ${escapeHtml(country.name)} &#8594;</button>` : `<button type="button" class="rb-btn-primary" id="rb-summary-lobby">Pilih Bahasa Lain &#8594;</button>`}</div>`
        : `<button type="button" class="rb-btn-secondary" id="rb-summary-topics">Kembali ke Daftar Topik</button><div class="rb-action-group">${score.mistakes.length ? '<button type="button" class="rb-btn-secondary" id="rb-start-remedi">Perbaiki ke 100%</button>' : ''}${nextTopic ? `<button type="button" class="rb-btn-primary" id="rb-summary-next" data-next-topic="${escapeHtml(nextTopic.id)}">Lanjut: ${escapeHtml(nextTopic.title)} &#8594;</button>` : `<button type="button" class="rb-btn-primary" id="rb-summary-lobby">Pilih Bahasa Lain &#8594;</button>`}</div>`);
    const burstSparks = score.passed
      ? `<span class="rb-celebrate-burst" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>`
      : '';
    const summaryCueKey = `${key}:${score.pct}:${mastered ? 1 : 0}`;
    const shouldCelebrate = score.passed && lastSummaryCueKey !== summaryCueKey;
    if (lastSummaryCueKey !== summaryCueKey) {
      lastSummaryCueKey = summaryCueKey;
      if (score.passed) soundEngine.playSfx(mastered ? 'mastered' : 'complete');
      else soundEngine.playSfx('wrong');
    }
    const earnedXp = (entry.listen ? TOPIC_XP.listen : 0) + (entry.build ? TOPIC_XP.build : 0) + (entry.dialogue ? TOPIC_XP.dialogue : 0);
    return `
      <div class="rb-summary-hero${score.passed && shouldCelebrate ? ' is-celebrate' : ''}">
        <div class="rb-stamp-wrap">
          ${shouldCelebrate ? burstSparks : ''}
          <div class="rb-stamp-seal${mastered ? ' is-mastered' : ''}${shouldCelebrate ? ' is-stamp-slam' : ''}" aria-hidden="true"><span>${escapeHtml(country.stampScript)}</span><small>${score.passed ? (mastered ? 'TERCAP' : `${score.pct}%`) : 'REMEDI'}</small></div>
        </div>
        <span class="rb-kicker">Langkah 4 dari 4 · ${score.passed ? 'Hasil Evaluasi' : `Perlu Remedi (Min. ${PASS_ACCURACY_PCT}%)`}</span>
        <h1 class="rb-sheet-title">${score.passed ? `${escapeHtml(topic.title)} lulus!` : 'Belum lulus, tinjau dulu yang salah'}</h1>
        <p class="rb-sheet-lead">${score.passed ? `Akurasi ${score.pct}% (${score.correct}/${score.total} tepat). ${mastered ? `Semua 3 topik ${escapeHtml(country.languageName)} tuntas!` : `${doneInLang}/${country.topics.length} topik selesai.`}` : `Skor ${score.pct}% (${score.correct}/${score.total} tepat). Ulangi soal yang salah untuk mengunci topik dan membuka stempel.`}</p>
      </div>
      <div class="rb-score-banner${score.passed ? '' : ' is-remedi'}" role="status">
        <div class="rb-score-banner-top">
          <strong>${score.passed ? 'Lulus Evaluasi' : 'Wajib Remedi'} · ${score.pct}%</strong>
          <span class="rb-stars" aria-label="${score.stars} dari 3 bintang">${starText}</span>
        </div>
        <span>${score.correct} benar · ${score.wrong} salah · ${earnedXp} / ${topic.xp} XP topik diraih</span>
      </div>
      ${reviewHtml}
      <div class="rb-summary-recap">
        <div class="rb-phrase-hero"><div><span class="rb-phrase-label">Frasa kunci topik ini</span><strong class="rb-phrase-script">${escapeHtml(m.phraseScript)}</strong><span class="rb-phrase-reading">${escapeHtml(m.phraseReading)} · “${escapeHtml(m.phraseMeaning)}”</span></div><button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(m.phraseScript)}" data-speak-lang="${escapeHtml(m.phraseLang)}">${SPEAKER_ICON}<span>Dengar</span></button></div>
        <div class="rb-recap-grid"><div><small>Akurasi</small><strong>${score.pct}%</strong></div><div><small>Progres ${escapeHtml(country.languageName)}</small><strong>${doneInLang} / ${country.topics.length} topik</strong></div><div><small>Status Cap</small><strong>${mastered ? 'Paspor Bahasa Tercap' : 'Dalam proses'}</strong></div></div>
      </div>
      <div class="rb-sheet-actions">${actionsHtml}</div>`;
  }

  function renderLessonStepBody(country, topic, entry) {
    const key = topicKey(country.id, topic.id);
    if (state.step === 'materi') return renderMateriStep(country, topic);
    if (state.step === 'practice') return renderPracticeStep(topic, entry, key);
    if (state.step === 'dialogue') return renderDialogueStep(country, topic, entry, key);
    return renderSummaryStep(country, topic, entry, key);
  }

  function renderLesson() {
    const country = currentCountry();
    const topic = currentTopic();
    const entry = entryFor(country.id, topic.id);
    const activeIdx = LESSON_STEPS.findIndex(s => s.id === state.step);

    return `
      <div class="rb-shell rb-shell--lesson">
        <div class="rb-lesson-frame">
          <div class="rb-lesson-topbar">
            <button type="button" class="rb-back-btn" id="rb-to-topics">&#8592; Daftar Topik</button>
            <div class="rb-lesson-crumb">
              <span>${escapeHtml(country.languageName)}</span>
              <span aria-hidden="true">·</span>
              <strong>Topik 0${topic.num}: ${escapeHtml(topic.title)}</strong>
            </div>
            <button type="button" class="rb-btn-secondary rb-ask-nara-btn" id="rb-lesson-ask-nara" data-ask-nara="${escapeHtml(country.id)}">Tanya Nara</button>
          </div>

          <nav class="rb-stepper" aria-label="Tahap belajar">
            ${LESSON_STEPS.map((s, idx) => {
              const sess = getSession(topicKey(country.id, topic.id));
              const isCurrent = s.id === state.step;
              const isDone = idx < activeIdx
                || (s.id === 'practice' && isItemAnswered('listen', sess) && isItemAnswered('build', sess))
                || (s.id === 'dialogue' && topic.dialogue.turns.every((_, tIdx) => isItemAnswered(`dlg:${tIdx}`, sess)))
                || (s.id === 'summary' && entry.completed && !sess.remediIds);
              const canJump = isStepUnlocked(s.id, topic, sess, entry);
              return `
                <button type="button" class="rb-step-node${isCurrent ? ' is-current' : ''}${isDone ? ' is-done' : ''}" data-jump-step="${s.id}" ${canJump ? '' : 'disabled'} aria-current="${isCurrent ? 'step' : 'false'}">
                  <span class="rb-step-dot" aria-hidden="true">${isDone && !isCurrent ? '✓' : s.num}</span>
                  <span>${escapeHtml(s.label)}</span>
                </button>
              `;
            }).join('')}
          </nav>

          <article class="rb-lesson-sheet">
            ${renderLessonStepBody(country, topic, entry)}
          </article>
        </div>
      </div>
    `;
  }

  function getSrsContext() {
    const uid = getUser()?.id;
    const catalog = getCatalog?.() || [];
    const savedPhraseIds = getSavedPhraseIds?.() || [];
    const allCards = buildSrsDeckCards({ catalog, savedPhraseIds, regionFilter: 'Semua' });
    const filtered = buildSrsDeckCards({ catalog, savedPhraseIds, regionFilter: state.srsFilter });
    const store = loadSrsStore(uid);
    const queue = pickSrsQueue({
      cards: filtered,
      store,
      onlyDue: state.srsFilter === 'Jatuh Tempo',
    });
    const stats = getSrsStats(uid, allCards.length || 48);
    const regionMastery = computeRegionMastery(allCards, store);
    const forecastBuckets = computeSrsForecastBuckets(uid, { catalog });
    return { allCards, queue, stats, regionMastery, forecastBuckets };
  }

  function currentSrsQuizSeed() {
    return `${state.srsQuizNonce}:${state.srsIndex}`;
  }

  function renderSrsView() {
    const { allCards, queue, stats, regionMastery, forecastBuckets } = getSrsContext();
    const displayQueue = state.srsQuizLockedCard
      ? [state.srsQuizLockedCard, ...queue.filter(c => c.id !== state.srsQuizLockedCard.id)]
      : queue;
    const displayIdx = state.srsQuizLockedCard ? 0 : state.srsIndex;
    return renderSrsStudioHtml({
      cards: allCards,
      queue: displayQueue,
      stats,
      regionMastery,
      forecastBuckets,
      regionFilter: state.srsFilter,
      mode: state.srsMode,
      cardIndex: displayIdx,
      revealed: state.srsRevealed,
      hintOpen: state.srsHintOpen,
      quizPick: state.srsQuizPick,
      quizSeed: currentSrsQuizSeed(),
      sessionCount: state.srsSessionCount,
      sessionXp: state.srsSessionXp,
      lastFeedback: state.srsFeedback,
      speakerIcon: SPEAKER_ICON,
    });
  }

  function setFlipCardFace(flipped) {
    state.srsRevealed = flipped;
    const inner = container.querySelector('#rb-srs-flip-inner');
    const front = container.querySelector('.rb-srs-face--front');
    const back = container.querySelector('.rb-srs-face--back');
    if (!inner || !front || !back) {
      render();
      return;
    }
    inner.classList.toggle('is-flipped', flipped);
    front.setAttribute('aria-hidden', flipped ? 'true' : 'false');
    back.setAttribute('aria-hidden', flipped ? 'false' : 'true');
    front.inert = flipped;
    back.inert = !flipped;
  }

  function bindSrsEvents() {
    container.querySelector('#rb-to-lobby')?.addEventListener('click', () => openLobby());
    container.querySelectorAll('[data-srs-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.srsMode || 'flip';
        if (nextMode === state.srsMode) return;
        state.srsMode = nextMode;
        state.srsRevealed = false;
        state.srsHintOpen = false;
        state.srsQuizPick = null;
        state.srsQuizLockedCard = null;
        state.srsQuizNonce += 1;
        state.srsFeedback = '';
        render();
      });
    });
    container.querySelectorAll('[data-srs-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.srsFilter = btn.dataset.srsFilter || 'Semua';
        state.srsIndex = 0;
        state.srsRevealed = false;
        state.srsHintOpen = false;
        state.srsQuizPick = null;
        state.srsQuizLockedCard = null;
        state.srsQuizNonce += 1;
        state.srsFeedback = '';
        render();
      });
    });
    container.querySelectorAll('[data-srs-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.srsIndex = Math.max(0, Number(btn.dataset.srsJump) || 0);
        state.srsRevealed = false;
        state.srsHintOpen = false;
        state.srsQuizPick = null;
        state.srsQuizLockedCard = null;
        state.srsQuizNonce += 1;
        state.srsFeedback = '';
        render();
      });
    });
    container.querySelector('#rb-srs-hint-toggle')?.addEventListener('click', event => {
      state.srsHintOpen = !state.srsHintOpen;
      const hintEl = container.querySelector('#rb-srs-hint-read');
      if (hintEl && state.srsMode === 'flip') {
        hintEl.hidden = !state.srsHintOpen;
        event.currentTarget.setAttribute('aria-expanded', state.srsHintOpen ? 'true' : 'false');
        event.currentTarget.textContent = state.srsHintOpen ? 'Sembunyikan cara baca' : 'Petunjuk cara baca';
      } else {
        render();
      }
    });
    container.querySelector('#rb-srs-reveal')?.addEventListener('click', () => { soundEngine.playSfx('flip'); setFlipCardFace(true); });
    container.querySelector('#rb-srs-unflip')?.addEventListener('click', () => { soundEngine.playSfx('flip'); setFlipCardFace(false); });
    container.querySelector('#rb-srs-prev')?.addEventListener('click', () => {
      const { queue } = getSrsContext();
      if (queue.length <= 1) return;
      state.srsIndex = (state.srsIndex - 1 + queue.length) % queue.length;
      state.srsRevealed = false;
      state.srsHintOpen = false;
      state.srsQuizPick = null;
      state.srsQuizLockedCard = null;
      state.srsQuizNonce += 1;
      state.srsFeedback = '';
      render();
    });
    container.querySelector('#rb-srs-skip')?.addEventListener('click', () => {
      const { queue } = getSrsContext();
      if (queue.length <= 1) return;
      state.srsIndex = (state.srsIndex + 1) % queue.length;
      state.srsRevealed = false;
      state.srsHintOpen = false;
      state.srsQuizPick = null;
      state.srsQuizLockedCard = null;
      state.srsQuizNonce += 1;
      state.srsFeedback = '';
      render();
    });
    container.querySelector('#rb-srs-next-card')?.addEventListener('click', () => {
      state.srsQuizPick = null;
      state.srsQuizLockedCard = null;
      state.srsHintOpen = false;
      state.srsIndex = 0;
      state.srsQuizNonce += 1;
      state.srsFeedback = '';
      render();
    });
    container.querySelectorAll('[data-srs-open-atlas]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.srsOpenAtlas;
        if (onOpenCountryInAtlas && cid) onOpenCountryInAtlas(cid);
        else onNavigateAtlas?.();
      });
    });
    container.querySelectorAll('[data-srs-open-basics]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.dataset.srsOpenBasics;
        if (onOpenBasics && cid) onOpenBasics(cid);
        else onNavigateAtlas?.();
      });
    });
    container.querySelectorAll('[data-srs-quiz-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.srsQuizPick) return;
        const { allCards, queue } = getSrsContext();
        const active = queue[Math.min(state.srsIndex, Math.max(0, queue.length - 1))];
        if (!active) return;
        const options = buildSrsQuizOptions(active, allCards, state.srsMode, { count: 4, seed: currentSrsQuizSeed() });
        const picked = options.find(o => o.id === btn.dataset.srsQuizOpt);
        if (!picked) return;
        const quality = picked.correct ? 4 : 1;
        const res = recordSrsReview(getUser()?.id, active.id, quality);
        state.srsSessionCount += 1;
        state.srsSessionXp += res.xpGain;
        state.srsQuizLockedCard = { ...active, srs: res.card };
        state.srsQuizPick = { optionId: picked.id, correct: picked.correct };
        state.srsFeedback = '';
        recordLesson?.({ countryId: active.countryId, kind: 'review', title: `Dek SRS · ${active.countryName}` });
        soundEngine.playSfx(picked.correct ? 'correct' : 'wrong');
        if (state.srsMode === 'quiz-audio' || getPrefs?.()?.autoSpeak) scheduleAutoSpeak(active.script, active.lang);
        onStatsChange?.();
        render();
      });
    });
    container.querySelectorAll('[data-srs-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        const { queue } = getSrsContext();
        const active = queue[Math.min(state.srsIndex, Math.max(0, queue.length - 1))];
        if (!active) return;
        const quality = Number(btn.dataset.srsRate);
        const res = recordSrsReview(getUser()?.id, active.id, quality);
        soundEngine.playSfx('srsRate', { quality });
        state.srsSessionCount += 1;
        state.srsSessionXp += res.xpGain;
        state.srsRevealed = false;
        state.srsHintOpen = false;
        state.srsIndex = 0;
        state.srsQuizNonce += 1;
        state.srsFeedback = quality >= 3
          ? `${active.countryName} (${active.reading}) dijadwalkan ${res.card.intervalDays} hari lagi · +${res.xpGain} XP.`
          : `${active.countryName} (${active.reading}) dijadwalkan ulang 1 menit lagi.`;
        recordLesson?.({ countryId: active.countryId, kind: 'review', title: `Dek SRS · ${active.countryName}` });
        onStatsChange?.();
        render();
      });
    });
  }

  function bindLobbyEvents() {
    container.querySelector('#rb-back-atlas')?.addEventListener('click', () => onNavigateAtlas?.());
    container.querySelector('#rb-nara-guide')?.addEventListener('click', () => onStartTour?.());
    container.querySelector('#rb-open-srs')?.addEventListener('click', () => openSrsDeck());
    container.querySelectorAll('[data-soon-filter]').forEach(btn => btn.addEventListener('click', () => { state.soonFilter = btn.dataset.soonFilter || 'all'; render(); }));
    container.querySelectorAll('[data-extra-status]').forEach(btn => btn.addEventListener('click', () => { state.extraStatus = btn.dataset.extraStatus || 'all'; render(); }));
    container.querySelectorAll('[data-extra-region]').forEach(btn => btn.addEventListener('click', () => { state.extraRegion = btn.dataset.extraRegion || 'Semua'; render(); }));
    const extraGrid = container.querySelector('#rb-extra-grid');
    const extraSearch = container.querySelector('#rb-extra-search');
    const bindExtraCards = () => {
      extraGrid?.querySelector('#rb-extra-reset')?.addEventListener('click', () => {
        state.extraRegion = 'Semua';
        state.extraStatus = 'all';
        state.extraQuery = '';
        render();
      });
      extraGrid?.querySelectorAll('[data-speak-preview]').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = getExtraCatalog().find(entry => entry.id === btn.dataset.speakPreview);
          if (item?.preview?.script) speak?.(item.preview.script, item.preview.lang || 'en-US', btn, playRate());
        });
      });
      extraGrid?.querySelectorAll('[data-open-lang]').forEach(btn => btn.addEventListener('click', () => void openLanguage(btn.dataset.openLang)));
    };
    extraSearch?.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && extraSearch.value) {
        ev.preventDefault();
        extraSearch.value = '';
        state.extraQuery = '';
        if (extraGrid) {
          extraGrid.innerHTML = renderExtraCardsHtml(getExtraCatalog());
          bindExtraCards();
        }
      }
    });
    extraSearch?.addEventListener('input', () => {
      state.extraQuery = extraSearch.value;
      if (extraGrid) {
        extraGrid.innerHTML = renderExtraCardsHtml(getExtraCatalog());
        bindExtraCards();
      }
    });
    container.querySelectorAll('[data-speak-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = deskLanguageCatalog.find(entry => entry.id === btn.dataset.speakPreview)
          || getExtraCatalog().find(entry => entry.id === btn.dataset.speakPreview);
        if (item?.preview?.script) speak?.(item.preview.script, item.preview.lang || 'en-US', btn, playRate());
      });
    });
    extraGrid?.querySelector('#rb-extra-reset')?.addEventListener('click', () => {
      state.extraRegion = 'Semua';
      state.extraStatus = 'all';
      state.extraQuery = '';
      render();
    });
    container.querySelectorAll('[data-open-lang]').forEach(btn => btn.addEventListener('click', () => void openLanguage(btn.dataset.openLang)));
  }

  function bindPracticeEvents(country, topic, entry, key) {
    const sess = getSession(key);
    container.querySelectorAll('[data-listen-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (sess.listen) return;
        const opt = topic.listen.options.find(o => o.id === btn.dataset.listenOpt);
        const rightOpt = topic.listen.options.find(o => o.correct) || opt;
        if (!opt) return;
        sess.listen = {
          label: 'Dengar & Tangkap',
          correct: Boolean(opt.correct),
          chosen: `${opt.script} (${opt.reading})`,
          expected: `${rightOpt.script} (${rightOpt.reading})`,
          explanation: opt.feedback,
          speakText: rightOpt.script,
          speakLang: rightOpt.lang,
        };
        state.listenPick[key] = { optionId: opt.id, correct: opt.correct, feedback: opt.correct ? opt.feedback : `Belum tepat. Jawaban benar: ${rightOpt.script} (${rightOpt.reading}). ${opt.feedback}` };
        soundEngine.playSfx(opt.correct ? 'correct' : 'wrong');
        lastPulseKey = `listen:${key}`;
        recordLesson?.({ countryId: country.id, kind: 'journal', title: `${topic.title} · Dengar & Tangkap` });
        if (getPrefs?.()?.autoSpeak) scheduleAutoSpeak(rightOpt.script, rightOpt.lang);
        render();
      });
    });
    container.querySelectorAll('[data-add-tile]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (sess.build) return;
        const cur = state.buildTiles[key] || [];
        if (cur.includes(btn.dataset.addTile)) return;
        state.buildTiles[key] = [...cur, btn.dataset.addTile];
        state.buildFeedback[key] = null;
        soundEngine.playSfx('tileAdd');
        render();
      });
    });
    container.querySelectorAll('[data-remove-tile]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (sess.build) return;
        state.buildTiles[key] = (state.buildTiles[key] || []).filter(id => id !== btn.dataset.removeTile);
        state.buildFeedback[key] = null;
        soundEngine.playSfx('tileRemove');
        render();
      });
    });
    container.querySelector('#rb-build-reset')?.addEventListener('click', () => {
      if (sess.build) return;
      state.buildTiles[key] = []; state.buildFeedback[key] = null; render();
    });
    container.querySelector('#rb-build-check')?.addEventListener('click', () => {
      if (sess.build) return;
      const b = topic.build;
      const assembled = (state.buildTiles[key] || []).map(id => b.tiles.find(t => t.id === id)?.text).filter(Boolean);
      const ok = assembled.length === b.answerOrder.length && assembled.every((w, i) => w === b.answerOrder[i]);
      if (assembled.length) recordLesson?.({ countryId: country.id, kind: 'training', title: `${topic.title} · Susun Kalimat` });
      sess.build = {
        label: 'Susun Kalimat',
        correct: ok,
        chosen: assembled.join(' '),
        expected: b.answerOrder.join(' '),
        explanation: `Arti: ${b.meaning}`,
        speakText: b.speakText,
        speakLang: b.speakLang,
      };
      if (ok) {
        soundEngine.playSfx('correct', { combo: 2 });
        state.buildFeedback[key] = { kind: 'success', text: `Tepat! “${b.speakText}” artinya ${b.meaning.toLowerCase()}.` };
      } else {
        soundEngine.playSfx('wrong');
        state.buildFeedback[key] = { kind: 'wrong', text: `Susunan belum tepat (terkunci & dicatat ke revisi). Susunan benar: “${b.answerOrder.join(' ')}”.` };
      }
      lastPulseKey = `build:${key}`;
      if (getPrefs?.()?.autoSpeak) scheduleAutoSpeak(b.speakText, b.speakLang);
      render();
    });
  }

  function bindDialogueAndSummaryEvents(country, topic, entry, key) {
    const sess = getSession(key);
    const dlg = resolveTopicDialogue(country, topic);
    const fallbackLang = topic?.materi?.phraseLang || 'id-ID';
    const chatEl = container.querySelector('.rb-chat-thread');
    if (chatEl) chatEl.scrollTop = chatEl.scrollHeight;
    container.querySelector('#rb-dialogue-hint')?.addEventListener('click', () => { state.dialogueHintOpen[key] = !state.dialogueHintOpen[key]; render(); });
    container.querySelector('#rb-toggle-reading')?.addEventListener('click', () => { state.dialogueShowReading = !state.dialogueShowReading; render(); });
    container.querySelector('#rb-toggle-translation')?.addEventListener('click', () => { state.dialogueShowTranslation = !state.dialogueShowTranslation; render(); });
    container.querySelectorAll('[data-dialogue-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const userName = getUser()?.name || 'Penjelajah';
        const turnIdx = Number(btn.dataset.turnIdx);
        if (sess.dialogue[turnIdx]) return;
        const activeTurn = dlg.turns[turnIdx];
        const choice = activeTurn?.choices[Number(btn.dataset.dialogueChoice)];
        const rightChoice = activeTurn?.choices.find(c => c.correct) || choice;
        if (!choice) return;
        const choiceLine = normalizeDialogueLine(choice.label, fallbackLang);
        const rightLine = normalizeDialogueLine(rightChoice.label, fallbackLang);
        const replyLine = normalizeDialogueLine(choice.npcReply, fallbackLang);
        const noteText = choice.note || '';
        sess.dialogue[turnIdx] = {
          label: `Dialog · Giliran ${turnIdx + 1}`,
          correct: Boolean(choice.correct),
          chosen: choiceLine.script,
          expected: rightLine.script,
          explanation: choice.correct
            ? (noteText || replyLine.meaning || replyLine.script)
            : `${noteText || replyLine.meaning || 'Pilih ungkapan yang lebih sopan.'}${rightLine.meaning ? ` (${rightLine.meaning})` : ''}`,
          speakText: rightLine.script,
          speakLang: rightLine.lang,
        };
        const firstLine = normalizeDialogueLine(dlg.turns[0].npcLine, fallbackLang);
        const log = state.dialogueLog[key] || [{ role: 'npc', sender: dlg.npcName, ...firstLine }];
        const nextLog = [...log, { role: 'user', sender: userName, ...choiceLine }];
        nextLog.push({
          role: 'npc',
          sender: dlg.npcName,
          ...replyLine,
          warn: !choice.correct,
          note: noteText,
        });
        state.dialogueHintOpen[key] = false;
        const nextTurnIdx = dlg.turns.findIndex((_, i) => !sess.dialogue[i]);
        if (nextTurnIdx !== -1) {
          state.dialogueTurn[key] = nextTurnIdx;
          const nextNpc = normalizeDialogueLine(dlg.turns[nextTurnIdx].npcLine, fallbackLang);
          nextLog.push({ role: 'npc', sender: dlg.npcName, ...nextNpc });
        } else {
          state.dialogueTurn[key] = dlg.turns.length;
          state.dialogueReplaying[key] = false;
          recordLesson?.({ countryId: country.id, kind: 'dialogue', title: `${topic.title} · Simulasi Dialog` });
        }
        state.dialogueLog[key] = nextLog;
        soundEngine.playSfx(choice.correct ? 'correct' : 'wrong', { combo: choice.correct ? turnIdx + 1 : 1 });
        render();
      });
    });
    container.querySelector('#rb-dialogue-replay')?.addEventListener('click', () => {
      state.dialogueReplaying[key] = true; state.dialogueTurn[key] = 0; state.dialogueHintOpen[key] = false;
      sess.dialogue = {}; sess.awarded = false;
      const firstLine = normalizeDialogueLine(dlg.turns[0].npcLine, fallbackLang);
      state.dialogueLog[key] = [{ role: 'npc', sender: dlg.npcName, ...firstLine }];
      render();
    });
    container.querySelector('#rb-start-remedi')?.addEventListener('click', () => {
      const rem = buildRemediSession(topic, sess);
      state.assess[key] = rem;
      if (rem.remediIds.includes('listen')) delete state.listenPick[key];
      if (rem.remediIds.includes('build')) { state.buildTiles[key] = []; state.buildFeedback[key] = null; }
      if (rem.remediIds.some(id => id.startsWith('dlg:'))) { state.dialogueLog[key] = null; state.dialogueHintOpen[key] = false; }
      const dest = firstUnansweredDestination(topic, rem);
      state.step = dest.step;
      state.practiceSub = dest.practiceSub;
      render();
    });
    container.querySelector('#rb-summary-cert')?.addEventListener('click', () => {
      soundEngine.playSfx('cert');
      downloadLanguageCertificatePng({
        displayName: getUser()?.name || 'Penjelajah Asia',
        countryId: country.id,
        countryName: country.name,
        languageName: country.languageName,
        nativeName: country.languageNative || country.languageName,
        stampScript: country.stampScript || country.id,
      });
    });
    container.querySelector('#rb-summary-quest')?.addEventListener('click', () => onOpenQuest?.(country.id));
    container.querySelector('#rb-summary-topics')?.addEventListener('click', () => openLanguage(country.id));
    container.querySelector('#rb-summary-next')?.addEventListener('click', event => { if (event.currentTarget.dataset.nextTopic) openTopic(country.id, event.currentTarget.dataset.nextTopic); });
    container.querySelector('#rb-summary-lobby')?.addEventListener('click', () => openLobby());
  }

  function bindEvents() {
    container.querySelectorAll('[data-rb-slow-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.audioSlow = !state.audioSlow;
        render();
      });
    });
    container.querySelectorAll('[data-speak-text]').forEach(btn => btn.addEventListener('click', () => speak(btn.dataset.speakText, btn.dataset.speakLang, btn, playRate())));
    container.querySelectorAll('[data-ask-nara]').forEach(btn => btn.addEventListener('click', () => onAskNara?.(btn.dataset.askNara || state.countryId)));
    if (state.phase === 'lobby') { bindLobbyEvents(); return; }
    if (state.phase === 'srs') { bindSrsEvents(); return; }
    if (state.phase === 'topics') {
      container.querySelector('#rb-to-lobby')?.addEventListener('click', () => openLobby());
      container.querySelector('#rb-download-cert')?.addEventListener('click', () => {
        soundEngine.playSfx('cert');
        const c = currentCountry();
        downloadLanguageCertificatePng({
          displayName: getUser()?.name || 'Penjelajah Asia',
          countryId: c.id,
          countryName: c.name,
          languageName: c.languageName,
          nativeName: c.languageNative || c.languageName,
          stampScript: c.stampScript || c.id,
        });
      });
      container.querySelectorAll('[data-switch-lang]').forEach(btn => btn.addEventListener('click', () => void openLanguage(btn.dataset.switchLang)));
      container.querySelectorAll('[data-open-topic]').forEach(btn => btn.addEventListener('click', () => openTopic(state.countryId, btn.dataset.openTopic)));
      return;
    }
    const country = currentCountry(), topic = currentTopic(), entry = entryFor(country.id, topic.id), key = topicKey(country.id, topic.id);
    container.querySelector('#rb-to-topics')?.addEventListener('click', () => openLanguage(country.id));
    container.querySelectorAll('[data-jump-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        const nextStep = btn.dataset.jumpStep;
        if (nextStep === 'summary') { lastSummaryCueKey = ''; window.scrollTo?.({ top: 0, behavior: 'smooth' }); }
        state.step = nextStep;
        if (state.step === 'practice') state.practiceSub = isItemAnswered('listen', getSession(key)) && !isItemAnswered('build', getSession(key)) ? 'build' : 'listen';
        render();
      });
    });
    container.querySelector('#rb-go-practice')?.addEventListener('click', () => {
      const dest = firstUnansweredDestination(topic, getSession(key));
      state.step = 'practice';
      state.practiceSub = dest.step === 'practice' ? dest.practiceSub : 'listen';
      render();
    });
    container.querySelector('#rb-back-materi')?.addEventListener('click', () => { state.step = 'materi'; render(); });
    container.querySelector('#rb-go-build')?.addEventListener('click', () => {
      const sess = getSession(key);
      if (!sess.listen) return;
      if (sess.remediIds && !sess.remediIds.includes('build')) {
        const dest = firstUnansweredDestination(topic, sess);
        state.step = dest.step; state.practiceSub = dest.practiceSub; render(); return;
      }
      state.practiceSub = 'build'; render();
    });
    container.querySelector('#rb-back-listen')?.addEventListener('click', () => { state.practiceSub = 'listen'; render(); });
    container.querySelector('#rb-go-dialogue')?.addEventListener('click', () => {
      const sess = getSession(key);
      if (!isStepUnlocked('dialogue', topic, sess, entry)) return;
      const dest = firstUnansweredDestination(topic, sess);
      state.step = dest.step === 'summary' ? 'summary' : 'dialogue';
      render();
    });
    container.querySelector('#rb-go-summary')?.addEventListener('click', () => {
      const sess = getSession(key);
      if (!isStepUnlocked('summary', topic, sess, entry)) return;
      lastSummaryCueKey = '';
      state.step = 'summary';
      window.scrollTo?.({ top: 0, behavior: 'smooth' });
      render();
    });
    bindPracticeEvents(country, topic, entry, key);
    bindDialogueAndSummaryEvents(country, topic, entry, key);
  }

  function computeRenderSig() {
    if (state.phase === 'lobby') {
      return { phase: 'lobby', sub: `filter:${state.soonFilter || 'all'}` };
    }
    if (state.phase === 'topics') {
      return { phase: 'topics', sub: `lang:${state.countryId}` };
    }
    if (state.phase === 'srs') {
      return { phase: 'srs', sub: `srs:${state.srsMode}:${state.srsFilter}:${state.srsIndex}:${state.srsQuizNonce}` };
    }
    return {
      phase: 'lesson',
      sub: `lesson:${state.countryId}:${state.topicId}:${state.step}:${state.practiceSub}`,
    };
  }

  function resolveAnimKind(prev, next) {
    if (!prev || prev.phase !== next.phase) return 'stage';
    if (prev.sub !== next.sub) {
      if (next.phase === 'topics') return 'stage';
      if (next.phase === 'lobby') return 'filter';
      return 'step';
    }
    return 'none';
  }

  function applyTransitionClasses(animKind) {
    if (!container) return;
    if (state.phase === 'lesson' && state.step === 'dialogue') {
      const bubbles = container.querySelectorAll('.rb-chat-bubble');
      if (animKind === 'none' && bubbles.length > lastDialogueBubbleCount) {
        bubbles.forEach((el, idx) => {
          if (idx >= lastDialogueBubbleCount) {
            el.classList.add('rb-anim-bubble');
            el.style.animationDelay = `${(idx - lastDialogueBubbleCount) * 70}ms`;
          }
        });
      }
      lastDialogueBubbleCount = bubbles.length;
    } else {
      lastDialogueBubbleCount = 0;
    }
    if (animKind === 'none') return;
    if (animKind === 'stage') {
      if (state.phase === 'lobby') {
        container.querySelector('.rb-banner-copy')?.classList.add('rb-anim-rise', 'rb-stagger-1');
        container.querySelector('.rb-banner-stats')?.classList.add('rb-anim-rise', 'rb-stagger-2');
        container.querySelectorAll('.rb-lang-card').forEach((el, idx) => {
          el.classList.add('rb-anim-tile');
          el.style.animationDelay = `${Math.min(idx, 5) * 55}ms`;
        });
        container.querySelector('.rb-srs-promo')?.classList.add('rb-anim-rise', 'rb-stagger-3');
        container.querySelectorAll('.rb-soon-card').forEach((el, idx) => {
          el.classList.add('rb-anim-tile');
          el.style.animationDelay = `${60 + Math.min(idx, 8) * 35}ms`;
        });
      } else if (state.phase === 'topics') {
        container.querySelector('.rb-hub-header')?.classList.add('rb-anim-stage');
        container.querySelector('.rb-hub-photo')?.classList.add('rb-anim-photo');
        container.querySelectorAll('.rb-topic-card').forEach((el, idx) => {
          el.classList.add('rb-anim-tile');
          el.style.animationDelay = `${45 + idx * 60}ms`;
        });
      } else if (state.phase === 'lesson') {
        container.querySelector('.rb-lesson-frame')?.classList.add('rb-anim-stage');
        container.querySelector('.rb-lesson-sheet')?.classList.add('rb-anim-step');
      } else if (state.phase === 'srs') {
        container.querySelector('.rb-srs-header')?.classList.add('rb-anim-rise', 'rb-stagger-1');
        container.querySelector('.rb-srs-stage')?.classList.add('rb-anim-stage');
        container.querySelector('.rb-srs-hero-media img')?.classList.add('rb-anim-photo');
        container.querySelectorAll('.rb-srs-panel').forEach((el, idx) => {
          el.classList.add('rb-anim-tile');
          el.style.animationDelay = `${55 + idx * 55}ms`;
        });
      }
      return;
    }
    if (animKind === 'step') {
      if (state.phase === 'lesson') {
        container.querySelector('.rb-lesson-sheet')?.classList.add('rb-anim-step');
      } else if (state.phase === 'srs') {
        container.querySelector('.rb-srs-stage')?.classList.add('rb-anim-step');
        container.querySelector('.rb-srs-hero-media img')?.classList.add('rb-anim-photo');
      }
      return;
    }
    if (animKind === 'filter') {
      container.querySelectorAll('.rb-soon-card').forEach((el, idx) => {
        el.classList.add('rb-anim-tile');
        el.style.animationDelay = `${Math.min(idx, 8) * 32}ms`;
      });
    }
  }

  function render() {
    if (!container) return;
    const nextSig = computeRenderSig();
    const animKind = resolveAnimKind(lastRenderSig, nextSig);
    lastRenderSig = nextSig;
    if (state.phase === 'lobby') {
      container.innerHTML = renderLobby();
      bindEvents();
      if (lastPulseKey) {
        const pulseEl = container.querySelector('.rb-option-card.is-correct, .rb-option-card.is-wrong, .rb-feedback');
        pulseEl?.classList.add('is-pulse-once');
        lastPulseKey = '';
      }
      applyTransitionClasses(animKind);
      void mountAmbient3DBanner();
    } else if (state.phase === 'srs') {
      container.innerHTML = renderSrsView();
      bindEvents();
      if (lastPulseKey) {
        const pulseEl = container.querySelector('.rb-option-card.is-correct, .rb-option-card.is-wrong, .rb-feedback');
        pulseEl?.classList.add('is-pulse-once');
        lastPulseKey = '';
      }
      applyTransitionClasses(animKind);
    } else if (state.phase === 'topics') {
      container.innerHTML = renderTopicsHub();
      bindEvents();
      if (lastPulseKey) {
        const pulseEl = container.querySelector('.rb-option-card.is-correct, .rb-option-card.is-wrong, .rb-feedback');
        pulseEl?.classList.add('is-pulse-once');
        lastPulseKey = '';
      }
      applyTransitionClasses(animKind);
    } else {
      container.innerHTML = renderLesson();
      bindEvents();
      if (lastPulseKey) {
        const pulseEl = container.querySelector('.rb-option-card.is-correct, .rb-option-card.is-wrong, .rb-feedback');
        pulseEl?.classList.add('is-pulse-once');
        lastPulseKey = '';
      }
      applyTransitionClasses(animKind);
    }
  }

  function handleKeydown(event) {
    if (state.previewLangId && event.key === 'Escape') {
      event.preventDefault();
      state.previewLangId = null;
      render();
      return true;
    }
    if (state.phase === 'srs') {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return false;
      const onInteractive = Boolean(event.target?.closest?.('button, a, [role="button"]'));
      if (event.key === ' ' && !onInteractive) {
        const btn = container.querySelector('#rb-main-audio');
        if (btn) { event.preventDefault(); btn.click(); return true; }
      } else if (event.key === 'Enter' && !onInteractive) {
        const nextBtn = container.querySelector('#rb-srs-next-card');
        if (nextBtn) { event.preventDefault(); nextBtn.click(); return true; }
        if (state.srsMode === 'flip' && !state.srsRevealed) {
          const rev = container.querySelector('#rb-srs-reveal');
          if (rev) { event.preventDefault(); rev.click(); return true; }
        }
      } else if (['1', '2', '3', '4'].includes(event.key)) {
        const idx = Number(event.key) - 1;
        if (state.srsMode === 'flip' && state.srsRevealed) {
          const rateBtns = container.querySelectorAll('[data-srs-rate]');
          if (rateBtns[idx]) { event.preventDefault(); rateBtns[idx].click(); return true; }
        } else if (state.srsMode !== 'flip' && !state.srsQuizPick) {
          const opts = container.querySelectorAll('[data-srs-quiz-opt]:not(:disabled)');
          if (opts[idx]) { event.preventDefault(); opts[idx].click(); return true; }
        }
      }
      return false;
    }
    if (state.phase !== 'lesson') return false;
    if (event.key === ' ') {
      const btn = container.querySelector('#rb-main-audio');
      if (btn) {
        event.preventDefault();
        btn.click();
        return true;
      }
    } else if (event.key === '1' || event.key === '2' || event.key === '3') {
      const idx = Number(event.key) - 1;
      const cards = container.querySelectorAll('.rb-option-card:not(:disabled)');
      if (cards[idx]) {
        event.preventDefault();
        cards[idx].click();
        return true;
      }
    }
    return false;
  }

  function resetAll() {
    clearLanguageTopicProgress(getUser()?.id);
    resetSrsStore(getUser()?.id);
    topicProgress = loadTopicProgress(getUser()?.id);
    state.listenPick = {};
    state.buildTiles = {};
    state.buildFeedback = {};
    state.dialogueTurn = {};
    state.dialogueLog = {};
    state.dialogueHintOpen = {};
    state.dialogueReplaying = {};
    state.assess = {};
    state.srsMode = 'flip';
    state.srsIndex = 0;
    state.srsRevealed = false;
    state.srsHintOpen = false;
    state.srsQuizPick = null;
    state.srsQuizLockedCard = null;
    state.srsQuizNonce = 0;
    state.srsSessionCount = 0;
    state.srsSessionXp = 0;
    state.srsFeedback = '';
    state.phase = 'lobby';
    syncLegacyProgress?.(getLegacySummary());
    render();
  }

  onLocaleChange(() => {
    if (container.closest('[hidden]')) return;
    if (state.phase === 'topics' || state.phase === 'lesson') {
      void loadDossierLanguageCourse(state.countryId).catch(() => null).finally(() => render());
    } else {
      render();
    }
  });

  return {
    render,
    openLobby,
    openSrsDeck,
    openLanguage,
    openTopic,
    getSummary,
    getLegacySummary,
    handleKeydown,
    stopAmbient3D,
    destroyAmbient3D,
    resetAll,
    getPhase: () => state.phase,
    getActiveCountryId: () => state.countryId,
  };
}
