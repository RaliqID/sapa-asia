import { deskLanguageCatalog, expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { loadDossierLanguageCourse } from './language-courses.mjs';
import {
  buildSrsDeckCards,
  getSrsStats,
  loadSrsStore,
  pickSrsQueue,
  recordSrsReview,
  renderSrsStudioHtml,
  resetSrsStore,
} from './srs-deck.mjs';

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
  onAskNara,
  onStartTour,
  onStatsChange,
}) {
  let topicProgress = loadTopicProgress(getUser()?.id);
  const state = {
    phase: 'lobby', // 'lobby' | 'topics' | 'lesson' | 'srs'
    countryId: expeditionCountries[0].id,
    topicId: expeditionCountries[0].topics[0].id,
    step: 'materi', // 'materi' | 'practice' | 'dialogue' | 'summary'
    practiceSub: 'listen', // 'listen' | 'build'
    previewLangId: null,
    loadingLangId: null,
    loadError: null,
    srsFilter: 'Semua',
    srsIndex: 0,
    srsRevealed: false,
    srsSessionCount: 0,
    srsFeedback: '',
    listenPick: {},
    buildTiles: {},
    buildFeedback: {},
    dialogueTurn: {},
    dialogueLog: {},
    dialogueHintOpen: {},
    dialogueReplaying: {},
  };

  // Ambient 3D desk banner controller (desktop lobby only)
  let deskView3D = null;
  let deskInitPromise = null;
  let deskRafId = 0;
  let lastDeskTime = 0;
  let mountedBannerHost = null;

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
    if (deskRafId) {
      cancelAnimationFrame(deskRafId);
      deskRafId = 0;
    }
    lastDeskTime = 0;
  }

  function destroyAmbient3D() {
    stopAmbient3D();
    deskInitPromise = null;
    if (deskView3D) {
      try { deskView3D.dispose(); } catch { /* renderer already disposed */ }
      deskView3D = null;
    }
    mountedBannerHost = null;
  }

  function tickAmbient3D(now) {
    deskRafId = 0;
    if (!deskView3D || state.phase !== 'lobby' || container.closest('[hidden]')) return;
    const dt = lastDeskTime ? Math.min(0.05, (now - lastDeskTime) / 1000) : 0.016;
    lastDeskTime = now;
    const keepGoing = deskView3D.step(dt);
    if (keepGoing) deskRafId = requestAnimationFrame(tickAmbient3D);
  }

  async function mountAmbient3DBanner() {
    if (state.phase !== 'lobby' || isMobile?.()) {
      destroyAmbient3D();
      return;
    }
    const host = container.querySelector('#rb-banner-stage');
    const canvas = container.querySelector('#rb-banner-canvas');
    if (!host || !canvas) {
      destroyAmbient3D();
      return;
    }
    if (deskView3D && mountedBannerHost === host) {
      deskView3D.resize();
      if (!deskRafId) {
        lastDeskTime = 0;
        deskRafId = requestAnimationFrame(tickAmbient3D);
      }
      return;
    }
    destroyAmbient3D();
    mountedBannerHost = host;
    const prefs = getPrefs?.() || {};
    deskInitPromise = (async () => {
      try {
        const { createExpeditionView } = await import('./expedition-table.mjs');
        if (mountedBannerHost !== host || state.phase !== 'lobby' || isMobile?.()) return;
        const view = await createExpeditionView(host, canvas, {
          cinema: prefs.deskLighting === 'studio',
          initialTheme: {
            mode: 'language-lobby',
            explorerName: getUser()?.name || 'Penjelajah',
            totalStamps: getSummary().masteredLanguages,
          },
        });
        if (mountedBannerHost !== host || state.phase !== 'lobby' || isMobile?.()) {
          view.dispose();
          return;
        }
        deskView3D = view;
        deskView3D.setTargets({
          activity: 'journal',
          missionStep: 1,
          overview: true,
          hover: null,
          pointerAim: { x: 0, y: 0 },
          customCamera: { pos: [0.25, 7.6, 6.8], look: [0.25, 0.08, 0.1] },
        });
        deskView3D.resize();
        host.dataset.deskState = 'ready';
        lastDeskTime = 0;
        deskRafId = requestAnimationFrame(tickAmbient3D);
      } catch {
        host.dataset.deskState = 'poster';
      }
    })();
    return deskInitPromise;
  }

  function firstUnfinishedTopic(countryId) {
    const c = expeditionCountriesById.get(countryId) || expeditionCountries[0];
    return c.topics.find(t => !entryFor(c.id, t.id).completed) || c.topics[0];
  }

  function openLobby() {
    state.phase = 'lobby';
    state.previewLangId = null;
    state.loadError = null;
    render();
  }

  function openSrsDeck() {
    state.phase = 'srs';
    state.srsRevealed = false;
    state.srsFeedback = '';
    destroyAmbient3D();
    render();
  }

  async function openLanguage(countryId, { autoLesson = false } = {}) {
    const id = String(countryId || '').toUpperCase();
    if (!expeditionCountriesById.has(id)) {
      const meta = deskLanguageCatalog.find(item => item.id === id);
      if (!meta) return;
      state.loadingLangId = id;
      state.loadError = null;
      render();
      try {
        const loaded = await loadDossierLanguageCourse(id);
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
    state.previewLangId = null;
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
    state.previewLangId = null;
    destroyAmbient3D();
    render();
    container.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }

  function renderPreviewModal() {
    if (!state.previewLangId) return '';
    const item = deskLanguageCatalog.find(l => l.id === state.previewLangId && !l.available);
    if (!item?.preview) return '';
    const p = item.preview;
    return `
      <div class="rb-modal-backdrop" id="rb-preview-backdrop" role="presentation">
        <div class="rb-modal-card" role="dialog" aria-modal="true" aria-labelledby="rb-preview-title">
          <div class="rb-modal-head">
            <div>
              <span class="rb-kicker">Cuplikan Sapaan · Segera Hadir</span>
              <h3 id="rb-preview-title">${escapeHtml(item.languageName)}</h3>
              <p class="rb-modal-sub">${escapeHtml(item.countryName)} · ${escapeHtml(item.nativeName)}</p>
            </div>
            <button type="button" class="rb-modal-close" id="rb-preview-close" aria-label="Tutup cuplikan">✕</button>
          </div>
          <div class="rb-phrase-hero">
            <div>
              <span class="rb-phrase-label">Sapaan Dasar</span>
              <strong class="rb-phrase-script">${escapeHtml(p.script)}</strong>
              <span class="rb-phrase-reading">${escapeHtml(p.reading)} · “${escapeHtml(p.meaning)}”</span>
            </div>
            <button type="button" class="rb-audio-btn" id="rb-preview-audio" data-speak-text="${escapeHtml(p.script)}" data-speak-lang="${escapeHtml(p.lang)}">
              ${SPEAKER_ICON}<span>Dengar</span>
            </button>
          </div>
          <p class="rb-modal-context">${escapeHtml(p.context)}</p>
          <p class="rb-modal-note">Buka langsung kursus 3 topik lengkap untuk ${escapeHtml(item.languageName)} dari dossier, atau jelajahi seluruh 12 bahasa Asia di halaman Ruang Bahasa.</p>
          <div class="rb-modal-actions">
            <button type="button" class="rb-btn-primary" id="rb-preview-ok">Mengerti</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderLobby() {
    const summary = getSummary();
    const mobile = Boolean(isMobile?.());
    const readyCatalog = deskLanguageCatalog.filter(l => l.available);
    const soonCatalog = deskLanguageCatalog.filter(l => !l.available);

    return `
      <div class="rb-shell rb-shell--lobby">
        <header class="rb-hero-banner" id="rb-hero-banner">
          ${!mobile ? `
            <div class="rb-banner-stage" id="rb-banner-stage" data-desk-state="loading" aria-hidden="true">
              <canvas id="rb-banner-canvas" class="rb-banner-canvas"></canvas>
              <img class="rb-banner-poster" src="/landing/media/expedition-poster.webp" alt="" width="1600" height="1000" decoding="async">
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
                      <p class="rb-lang-preview">Sapaan awal: <strong>${escapeHtml(c.topics[0].materi.phraseScript)}</strong> <span>(${escapeHtml(c.topics[0].materi.phraseMeaning)})</span></p>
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
                    <span class="rb-soon-native">${escapeHtml(item.nativeName)}</span>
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
        </div>

        ${renderPreviewModal()}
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
        <button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(m.phraseScript)}" data-speak-lang="${escapeHtml(m.phraseLang)}">${SPEAKER_ICON}<span>Dengar suara</span></button>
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

  function renderPracticeStep(topic, entry, key) {
    if (state.practiceSub === 'listen') {
      const q = topic.listen, pick = state.listenPick[key], earned = entry.listen;
      return `
        <div class="rb-sheet-head"><div class="rb-sheet-head-row"><button type="button" class="rb-inline-back" id="rb-back-materi">&#8592; Lihat materi lagi</button><span class="rb-xp-chip${earned ? ' is-earned' : ''}">${earned ? '✓ +20 XP' : '+20 XP'}</span></div><span class="rb-kicker">Langkah 2 dari 4 · Latihan 1/2 (Dengar &amp; Tangkap)</span><h1 class="rb-sheet-title">${escapeHtml(q.prompt)}</h1></div>
        <div class="rb-option-list">${q.options.map((opt, idx) => {
          const isSelected = pick?.optionId === opt.id;
          const isCorrectShown = (isSelected && opt.correct) || (earned && !pick && opt.correct);
          const isWrongShown = isSelected && !opt.correct;
          return `<div class="rb-option-row"><button type="button" class="rb-option-card${isCorrectShown ? ' is-correct' : ''}${isWrongShown ? ' is-wrong' : ''}" data-listen-opt="${escapeHtml(opt.id)}"><span class="rb-option-key">${idx + 1}</span><span class="rb-option-copy"><strong>${escapeHtml(opt.script)}</strong><small>${escapeHtml(opt.reading)}</small></span>${isCorrectShown ? '<span class="rb-option-ok">✓ Tepat</span>' : ''}</button><button type="button" class="rb-audio-mini" data-speak-text="${escapeHtml(opt.script)}" data-speak-lang="${escapeHtml(opt.lang)}" aria-label="Dengar ${escapeHtml(opt.reading)}">${SPEAKER_ICON}</button></div>`;
        }).join('')}</div>
        ${pick ? `<div class="rb-feedback ${pick.correct ? 'is-success' : 'is-wrong'}" role="status">${escapeHtml(pick.feedback)}</div>` : ''}
        <div class="rb-sheet-actions"><span class="rb-shortcut-hint">Tombol 1–3 untuk memilih cepat</span>${earned ? `<button type="button" class="rb-btn-primary" id="rb-go-build">Lanjut: Susun Kalimat &#8594;</button>` : ''}</div>`;
    }
    const b = topic.build, placedIds = state.buildTiles[key] || [], feedback = state.buildFeedback[key], earned = entry.build;
    const placedTiles = placedIds.map(id => b.tiles.find(t => t.id === id)).filter(Boolean);
    return `
      <div class="rb-sheet-head"><div class="rb-sheet-head-row"><button type="button" class="rb-inline-back" id="rb-back-listen">&#8592; Kembali ke Dengar &amp; Tangkap</button><span class="rb-xp-chip${earned ? ' is-earned' : ''}">${earned ? '✓ +25 XP' : '+25 XP'}</span></div><span class="rb-kicker">Langkah 2 dari 4 · Latihan 2/2 (Susun Kalimat)</span><h1 class="rb-sheet-title">${escapeHtml(b.prompt)}</h1></div>
      <div class="rb-target-box"><div><span class="rb-phrase-label">Target Arti</span><strong>${escapeHtml(b.meaning)}</strong></div><button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(b.speakText)}" data-speak-lang="${escapeHtml(b.speakLang)}">${SPEAKER_ICON}<span>Dengar target</span></button></div>
      <div class="rb-answer-tray${feedback?.kind === 'success' ? ' is-correct' : ''}${feedback?.kind === 'wrong' ? ' is-wrong' : ''}">${placedTiles.length ? placedTiles.map(tile => `<button type="button" class="rb-word-tile is-placed" data-remove-tile="${escapeHtml(tile.id)}"><strong>${escapeHtml(tile.text)}</strong><small>${escapeHtml(tile.gloss)}</small></button>`).join('') : `<span class="rb-tray-empty">Ketuk ubin kata di bawah secara berurutan...</span>`}</div>
      <div class="rb-tile-bank">${b.tiles.map(tile => `<button type="button" class="rb-word-tile" data-add-tile="${escapeHtml(tile.id)}" ${placedIds.includes(tile.id) ? 'disabled' : ''}><strong>${escapeHtml(tile.text)}</strong><small>${escapeHtml(tile.gloss)}</small></button>`).join('')}</div>
      ${feedback ? `<div class="rb-feedback ${feedback.kind === 'success' ? 'is-success' : 'is-wrong'}" role="status">${escapeHtml(feedback.text)}</div>` : ''}
      <div class="rb-sheet-actions"><button type="button" class="rb-btn-secondary" id="rb-build-reset">Reset Ubin</button><div class="rb-action-group"><button type="button" class="rb-btn-primary" id="rb-build-check" ${placedTiles.length < b.answerOrder.length ? 'disabled' : ''}>Periksa Susunan</button>${earned ? `<button type="button" class="rb-btn-primary" id="rb-go-dialogue">Lanjut: Simulasi Dialog &#8594;</button>` : ''}</div></div>`;
  }

  function renderDialogueStep(topic, entry, key) {
    const dlg = topic.dialogue, userName = getUser()?.name || 'Penjelajah', earned = entry.dialogue;
    const replaying = Boolean(state.dialogueReplaying[key]);
    const turnIdx = (earned && !replaying) ? dlg.turns.length : (state.dialogueTurn[key] || 0);
    const activeTurn = dlg.turns[turnIdx] || null, hintOpen = Boolean(state.dialogueHintOpen[key]);
    if (!state.dialogueLog[key]) {
      if (earned && !replaying) {
        const seeded = [];
        for (const t of dlg.turns) {
          const good = t.choices.find(c => c.correct) || t.choices[0];
          seeded.push({ role: 'npc', sender: dlg.npcName, text: t.npcLine }, { role: 'user', sender: userName, text: good.label }, { role: 'npc', sender: dlg.npcName, text: good.npcReply });
        }
        state.dialogueLog[key] = seeded;
      } else {
        state.dialogueLog[key] = [{ role: 'npc', sender: dlg.npcName, text: dlg.turns[0].npcLine }];
      }
    }
    return `
      <div class="rb-sheet-head"><div class="rb-sheet-head-row"><span class="rb-kicker">Langkah 3 dari 4 · Simulasi Dialog (${escapeHtml(dlg.npcName)})</span><span class="rb-xp-chip${earned ? ' is-earned' : ''}">${earned ? '✓ +20 XP' : '+20 XP'}</span></div><h1 class="rb-sheet-title">${escapeHtml(topic.situation)}</h1><p class="rb-sheet-lead">${escapeHtml(dlg.lead)}</p></div>
      <div class="rb-chat-thread">${state.dialogueLog[key].map(m => `<div class="rb-chat-bubble ${m.role === 'user' ? 'is-user' : (m.warn ? 'is-warn' : 'is-npc')}"><span class="rb-chat-sender">${escapeHtml(m.sender)}</span><p>${escapeHtml(m.text)}</p></div>`).join('')}</div>
      ${activeTurn
        ? `<div class="rb-hint-wrap"><button type="button" class="rb-inline-back" id="rb-dialogue-hint">${hintOpen ? 'Sembunyikan petunjuk Nara' : 'Butuh petunjuk Nara?'}</button>${hintOpen ? `<p class="rb-hint-box">${escapeHtml(activeTurn.hint)}</p>` : ''}</div><div class="rb-option-list">${activeTurn.choices.map((choice, idx) => `<button type="button" class="rb-option-card" data-dialogue-choice="${idx}"><span class="rb-option-key">${idx + 1}</span><span class="rb-option-copy"><strong>${escapeHtml(choice.label)}</strong></span></button>`).join('')}</div>`
        : `<div class="rb-sheet-actions"><button type="button" class="rb-btn-secondary" id="rb-dialogue-replay">Ulangi Dialog</button><button type="button" class="rb-btn-primary" id="rb-go-summary">Lihat Ringkasan &amp; Cap &#8594;</button></div>`}`;
  }

  function renderSummaryStep(country, topic) {
    const doneInLang = countCompletedTopics(country.id), mastered = isLanguageMastered(country.id);
    const nextTopic = country.topics[country.topics.findIndex(t => t.id === topic.id) + 1] || null, m = topic.materi;
    return `
      <div class="rb-summary-hero">
        <div class="rb-stamp-seal${mastered ? ' is-mastered' : ''}" aria-hidden="true"><span>${escapeHtml(country.stampScript)}</span><small>${mastered ? 'TERCAP' : `0${topic.num}/0${country.topics.length}`}</small></div>
        <span class="rb-kicker">Langkah 4 dari 4 · Topik Tuntas</span>
        <h1 class="rb-sheet-title">${escapeHtml(topic.title)} selesai!</h1>
        <p class="rb-sheet-lead">${mastered ? `Selamat! Semua 3 topik ${escapeHtml(country.languageName)} sudah tuntas dan Cap Bahasa ${escapeHtml(country.name)} resmi tersimpan.` : `Kamu menyelesaikan topik ${topic.num} dari ${country.topics.length} di ${escapeHtml(country.languageName)} (${doneInLang}/${country.topics.length} topik tuntas).`}</p>
      </div>
      <div class="rb-summary-recap">
        <div class="rb-phrase-hero"><div><span class="rb-phrase-label">Frasa yang baru dikuasai</span><strong class="rb-phrase-script">${escapeHtml(m.phraseScript)}</strong><span class="rb-phrase-reading">${escapeHtml(m.phraseReading)} · “${escapeHtml(m.phraseMeaning)}”</span></div><button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(m.phraseScript)}" data-speak-lang="${escapeHtml(m.phraseLang)}">${SPEAKER_ICON}<span>Dengar</span></button></div>
        <div class="rb-recap-grid"><div><small>XP Topik</small><strong>+${topic.xp} XP</strong></div><div><small>Progres ${escapeHtml(country.languageName)}</small><strong>${doneInLang} / ${country.topics.length} topik</strong></div><div><small>Status Cap</small><strong>${mastered ? 'Paspor Bahasa Tercap' : 'Dalam proses'}</strong></div></div>
      </div>
      <div class="rb-sheet-actions"><button type="button" class="rb-btn-secondary" id="rb-summary-topics">Kembali ke Daftar Topik</button>${nextTopic ? `<button type="button" class="rb-btn-primary" id="rb-summary-next" data-next-topic="${escapeHtml(nextTopic.id)}">Lanjut: ${escapeHtml(nextTopic.title)} &#8594;</button>` : `<button type="button" class="rb-btn-primary" id="rb-summary-lobby">Pilih Bahasa Lain &#8594;</button>`}</div>`;
  }

  function renderLessonStepBody(country, topic, entry) {
    const key = topicKey(country.id, topic.id);
    if (state.step === 'materi') return renderMateriStep(country, topic);
    if (state.step === 'practice') return renderPracticeStep(topic, entry, key);
    if (state.step === 'dialogue') return renderDialogueStep(topic, entry, key);
    return renderSummaryStep(country, topic);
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
              const isCurrent = s.id === state.step;
              const isDone = idx < activeIdx
                || (s.id === 'practice' && entry.listen && entry.build)
                || (s.id === 'dialogue' && entry.dialogue)
                || (s.id === 'summary' && entry.completed);
              const canJump = s.id === 'materi'
                || s.id === 'practice'
                || s.id === 'dialogue'
                || (s.id === 'summary' && entry.completed);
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
    const allCards = buildSrsDeckCards({
      catalog: getCatalog?.() || [],
      savedPhraseIds: getSavedPhraseIds?.() || [],
      regionFilter: 'Semua',
    });
    const filtered = buildSrsDeckCards({
      catalog: getCatalog?.() || [],
      savedPhraseIds: getSavedPhraseIds?.() || [],
      regionFilter: state.srsFilter,
    });
    const store = loadSrsStore(uid);
    const queue = pickSrsQueue({
      cards: filtered,
      store,
      onlyDue: state.srsFilter === 'Jatuh Tempo',
    });
    const stats = getSrsStats(uid, allCards.length || 48);
    return { allCards, queue, stats };
  }

  function renderSrsView() {
    const { allCards, queue, stats } = getSrsContext();
    return renderSrsStudioHtml({
      cards: allCards,
      queue,
      stats,
      regionFilter: state.srsFilter,
      cardIndex: state.srsIndex,
      revealed: state.srsRevealed,
      sessionCount: state.srsSessionCount,
      lastFeedback: state.srsFeedback,
      speakerIcon: SPEAKER_ICON,
    });
  }

  function bindSrsEvents() {
    container.querySelector('#rb-to-lobby')?.addEventListener('click', () => openLobby());
    container.querySelectorAll('[data-srs-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.srsFilter = btn.dataset.srsFilter || 'Semua';
        state.srsIndex = 0;
        state.srsRevealed = false;
        state.srsFeedback = '';
        render();
      });
    });
    container.querySelector('#rb-srs-reveal')?.addEventListener('click', () => {
      state.srsRevealed = true;
      render();
    });
    container.querySelectorAll('[data-srs-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        const { queue } = getSrsContext();
        const active = queue[Math.min(state.srsIndex, Math.max(0, queue.length - 1))];
        if (!active) return;
        const quality = Number(btn.dataset.srsRate);
        const res = recordSrsReview(getUser()?.id, active.id, quality);
        state.srsSessionCount += 1;
        state.srsRevealed = false;
        state.srsIndex = queue.length > 1 ? (state.srsIndex + 1) % queue.length : 0;
        state.srsFeedback = quality >= 3
          ? `${active.countryName} (${active.reading}) dijadwalkan ${res.card.intervalDays} hari lagi · +${res.xpGain} XP.`
          : `${active.countryName} (${active.reading}) akan muncul kembali sebentar lagi untuk diulang.`;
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
    container.querySelectorAll('[data-speak-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = deskLanguageCatalog.find(entry => entry.id === btn.dataset.speakPreview);
        if (item?.preview?.script) speak?.(item.preview.script, item.preview.lang || 'en-US', btn);
      });
    });
    container.querySelectorAll('[data-open-lang]').forEach(btn => btn.addEventListener('click', () => void openLanguage(btn.dataset.openLang)));
    container.querySelectorAll('[data-preview-lang]').forEach(btn => btn.addEventListener('click', () => { state.previewLangId = btn.dataset.previewLang; render(); }));
    const closePreview = () => { state.previewLangId = null; render(); };
    container.querySelector('#rb-preview-close')?.addEventListener('click', closePreview);
    container.querySelector('#rb-preview-ok')?.addEventListener('click', closePreview);
    container.querySelector('#rb-preview-backdrop')?.addEventListener('click', event => { if (event.target.id === 'rb-preview-backdrop') closePreview(); });
  }

  function bindPracticeEvents(country, topic, entry, key) {
    container.querySelectorAll('[data-listen-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const opt = topic.listen.options.find(o => o.id === btn.dataset.listenOpt);
        if (!opt) return;
        state.listenPick[key] = { optionId: opt.id, correct: opt.correct, feedback: opt.feedback };
        recordLesson?.({ countryId: country.id, kind: 'journal', title: `${topic.title} · Dengar & Tangkap` });
        if (getPrefs?.()?.autoSpeak) speak(opt.script, opt.lang);
        if (opt.correct && !entry.listen) {
          entry.listen = true;
          if (entry.listen && entry.build && entry.dialogue) entry.completed = true;
          persistTopics();
        }
        render();
      });
    });
    container.querySelectorAll('[data-add-tile]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cur = state.buildTiles[key] || [];
        if (cur.includes(btn.dataset.addTile)) return;
        state.buildTiles[key] = [...cur, btn.dataset.addTile];
        state.buildFeedback[key] = null;
        render();
      });
    });
    container.querySelectorAll('[data-remove-tile]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.buildTiles[key] = (state.buildTiles[key] || []).filter(id => id !== btn.dataset.removeTile);
        state.buildFeedback[key] = null;
        render();
      });
    });
    container.querySelector('#rb-build-reset')?.addEventListener('click', () => { state.buildTiles[key] = []; state.buildFeedback[key] = null; render(); });
    container.querySelector('#rb-build-check')?.addEventListener('click', () => {
      const b = topic.build;
      const assembled = (state.buildTiles[key] || []).map(id => b.tiles.find(t => t.id === id)?.text).filter(Boolean);
      const ok = assembled.length === b.answerOrder.length && assembled.every((w, i) => w === b.answerOrder[i]);
      if (assembled.length) recordLesson?.({ countryId: country.id, kind: 'training', title: `${topic.title} · Susun Kalimat` });
      if (ok) {
        if (!entry.build) { entry.build = true; if (entry.listen && entry.build && entry.dialogue) entry.completed = true; persistTopics(); }
        state.buildFeedback[key] = { kind: 'success', text: `Tepat! “${b.speakText}” artinya ${b.meaning.toLowerCase()}.` };
        if (getPrefs?.()?.autoSpeak) speak(b.speakText, b.speakLang);
      } else {
        state.buildFeedback[key] = { kind: 'wrong', text: `Urutan belum pas. Petunjuk: awali dengan “${b.answerOrder[0]}”.` };
      }
      render();
    });
  }

  function bindDialogueAndSummaryEvents(country, topic, entry, key) {
    container.querySelector('#rb-dialogue-hint')?.addEventListener('click', () => { state.dialogueHintOpen[key] = !state.dialogueHintOpen[key]; render(); });
    container.querySelectorAll('[data-dialogue-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dlg = topic.dialogue, userName = getUser()?.name || 'Penjelajah', replaying = Boolean(state.dialogueReplaying[key]);
        const turnIdx = (entry.dialogue && !replaying) ? dlg.turns.length : (state.dialogueTurn[key] || 0);
        const activeTurn = dlg.turns[turnIdx];
        const choice = activeTurn?.choices[Number(btn.dataset.dialogueChoice)];
        if (!choice) return;
        const log = state.dialogueLog[key] || [{ role: 'npc', sender: dlg.npcName, text: dlg.turns[0].npcLine }];
        const nextLog = [...log, { role: 'user', sender: userName, text: choice.label }];
        if (choice.correct) {
          nextLog.push({ role: 'npc', sender: dlg.npcName, text: choice.npcReply });
          state.dialogueHintOpen[key] = false;
          if (turnIdx + 1 < dlg.turns.length) {
            state.dialogueTurn[key] = turnIdx + 1;
            nextLog.push({ role: 'npc', sender: dlg.npcName, text: dlg.turns[turnIdx + 1].npcLine });
          } else {
            state.dialogueTurn[key] = dlg.turns.length;
            state.dialogueReplaying[key] = false;
            recordLesson?.({ countryId: country.id, kind: 'dialogue', title: `${topic.title} · Simulasi Dialog` });
            entry.dialogue = true; entry.completed = true; persistTopics();
          }
        } else {
          nextLog.push({ role: 'npc', sender: dlg.npcName, text: choice.npcReply, warn: true });
        }
        state.dialogueLog[key] = nextLog;
        render();
      });
    });
    container.querySelector('#rb-dialogue-replay')?.addEventListener('click', () => {
      state.dialogueReplaying[key] = true; state.dialogueTurn[key] = 0; state.dialogueHintOpen[key] = false;
      state.dialogueLog[key] = [{ role: 'npc', sender: topic.dialogue.npcName, text: topic.dialogue.turns[0].npcLine }];
      render();
    });
    container.querySelector('#rb-summary-topics')?.addEventListener('click', () => openLanguage(country.id));
    container.querySelector('#rb-summary-next')?.addEventListener('click', event => { if (event.currentTarget.dataset.nextTopic) openTopic(country.id, event.currentTarget.dataset.nextTopic); });
    container.querySelector('#rb-summary-lobby')?.addEventListener('click', () => openLobby());
  }

  function bindEvents() {
    container.querySelectorAll('[data-speak-text]').forEach(btn => btn.addEventListener('click', () => speak(btn.dataset.speakText, btn.dataset.speakLang, btn)));
    container.querySelectorAll('[data-ask-nara]').forEach(btn => btn.addEventListener('click', () => onAskNara?.(btn.dataset.askNara || state.countryId)));
    if (state.phase === 'lobby') { bindLobbyEvents(); return; }
    if (state.phase === 'srs') { bindSrsEvents(); return; }
    if (state.phase === 'topics') {
      container.querySelector('#rb-to-lobby')?.addEventListener('click', () => openLobby());
      container.querySelectorAll('[data-switch-lang]').forEach(btn => btn.addEventListener('click', () => void openLanguage(btn.dataset.switchLang)));
      container.querySelectorAll('[data-open-topic]').forEach(btn => btn.addEventListener('click', () => openTopic(state.countryId, btn.dataset.openTopic)));
      return;
    }
    const country = currentCountry(), topic = currentTopic(), entry = entryFor(country.id, topic.id), key = topicKey(country.id, topic.id);
    container.querySelector('#rb-to-topics')?.addEventListener('click', () => openLanguage(country.id));
    container.querySelectorAll('[data-jump-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.step = btn.dataset.jumpStep;
        if (state.step === 'practice') state.practiceSub = entry.listen && !entry.build ? 'build' : 'listen';
        render();
      });
    });
    container.querySelector('#rb-go-practice')?.addEventListener('click', () => { state.step = 'practice'; state.practiceSub = 'listen'; render(); });
    container.querySelector('#rb-back-materi')?.addEventListener('click', () => { state.step = 'materi'; render(); });
    container.querySelector('#rb-go-build')?.addEventListener('click', () => { state.practiceSub = 'build'; render(); });
    container.querySelector('#rb-back-listen')?.addEventListener('click', () => { state.practiceSub = 'listen'; render(); });
    container.querySelector('#rb-go-dialogue')?.addEventListener('click', () => { state.step = 'dialogue'; render(); });
    container.querySelector('#rb-go-summary')?.addEventListener('click', () => { entry.completed = Boolean(entry.listen && entry.build && entry.dialogue) || entry.dialogue; persistTopics(); state.step = 'summary'; render(); });
    bindPracticeEvents(country, topic, entry, key);
    bindDialogueAndSummaryEvents(country, topic, entry, key);
  }

  function render() {
    if (!container) return;
    if (state.phase === 'lobby') {
      container.innerHTML = renderLobby();
      bindEvents();
      requestAnimationFrame(() => void mountAmbient3DBanner());
    } else if (state.phase === 'srs') {
      container.innerHTML = renderSrsView();
      bindEvents();
    } else if (state.phase === 'topics') {
      container.innerHTML = renderTopicsHub();
      bindEvents();
    } else {
      container.innerHTML = renderLesson();
      bindEvents();
    }
  }

  function handleKeydown(event) {
    if (state.previewLangId && event.key === 'Escape') {
      event.preventDefault();
      state.previewLangId = null;
      render();
      return true;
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
      const cards = container.querySelectorAll('.rb-option-card');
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
    state.srsIndex = 0;
    state.srsRevealed = false;
    state.srsSessionCount = 0;
    state.srsFeedback = '';
    state.phase = 'lobby';
    syncLegacyProgress?.(getLegacySummary());
    render();
  }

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
