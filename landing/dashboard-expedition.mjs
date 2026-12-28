import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { getPracticedLanguageTopics } from './dashboard-language.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import { countrySlug } from './profile/slug.mjs';
import { getNaraPose } from './nara-companion.mjs';

const NOTES_STORAGE_PREFIX = 'sapa-asia.expedition-notes.v1.';
const STAMPS_STORAGE_PREFIX = 'sapa-asia.expedition-stamps.v1.';
const REGIONS = ['Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];
const QUICK_DESK_IDS = ['IDN', 'THA', 'KOR', 'JPN', 'SAU', 'IND'];

const SPEAKER_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;
const STAMP_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20h14M6 16h12v2H6v-2Zm4-2V9a2 2 0 1 1 4 0v5"/></svg>`;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function loadPersonalNotes(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_STORAGE_PREFIX + (userId || 'guest')) || '[]');
    return Array.isArray(raw) ? raw.filter(n => n && typeof n.text === 'string' && n.text.trim()) : [];
  } catch {
    return [];
  }
}

function savePersonalNotes(userId, notes) {
  try {
    localStorage.setItem(NOTES_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify(notes.slice(0, 40)));
  } catch {
    // Ignore storage quota errors.
  }
}

function loadDeskStamps(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(STAMPS_STORAGE_PREFIX + (userId || 'guest')) || '[]');
    return Array.isArray(raw) ? [...new Set(raw.filter(id => typeof id === 'string' && /^[A-Z]{3}$/.test(id)))] : [];
  } catch {
    return [];
  }
}

function saveDeskStamps(userId, ids) {
  try {
    localStorage.setItem(STAMPS_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage quota errors.
  }
}

export function clearExpeditionNotes(userId) {
  try {
    localStorage.removeItem(NOTES_STORAGE_PREFIX + (userId || 'guest'));
    localStorage.removeItem(STAMPS_STORAGE_PREFIX + (userId || 'guest'));
  } catch {
    // Ignore storage errors.
  }
}

function playWoodenStampSfx() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now + 0.36);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.5);
    thudGain.gain.setValueAtTime(0.001, now + 0.36);
    thudGain.gain.exponentialRampToValueAtTime(0.18, now + 0.38);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    thud.connect(thudGain).connect(ctx.destination);
    thud.start(now + 0.36);
    thud.stop(now + 0.56);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(659.25, now + 0.44);
    chime.frequency.setValueAtTime(880, now + 0.54);
    chimeGain.gain.setValueAtTime(0.001, now + 0.44);
    chimeGain.gain.exponentialRampToValueAtTime(0.06, now + 0.46);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    chime.connect(chimeGain).connect(ctx.destination);
    chime.start(now + 0.44);
    chime.stop(now + 0.8);
    window.setTimeout(() => { void ctx.close().catch(() => {}); }, 1000);
  } catch {
    // Audio playback is optional.
  }
}

function cameraForArchive(tab) {
  if (!tab) return { pos: [0.22, 8.9, 8.0], look: [0.22, 0.06, 0.14] };
  if (tab === 'journal') return { pos: [-1.45, 5.2, 4.1], look: [-1.7, 0.14, 0.12] };
  if (tab === 'map') return { pos: [1.55, 5.2, 4.1], look: [1.35, 0.15, 0.05] };
  return { pos: [5.55, 5.15, 4.35], look: [5.35, 0.18, 0.1] };
}

function getCountryPhraseData(cid, dossier, exp) {
  const fact = ASIA_FACTS[cid];
  const dPhrase = dossier?.phrases?.[0] || null;
  return {
    script: dPhrase?.script || exp?.journal?.phraseScript || fact?.script || 'Halo',
    reading: dPhrase?.reading || exp?.journal?.phraseReading || fact?.reading || '',
    meaning: dPhrase?.meaning || exp?.journal?.phraseMeaning || fact?.meaning || '',
    lang: dPhrase?.lang || exp?.journal?.phraseLang || fact?.lang || 'id-ID',
    language: exp?.languageName || fact?.language || 'Bahasa Lokal',
  };
}

function buildCountryStageStatus({ cid, visitedSet, savedSet, conqueredSet, deskStampSet, practicedSet }) {
  const hasLang = practicedSet.has(cid) || savedSet.has(cid);
  const hasQuest = conqueredSet.has(cid);
  const hasStamp = deskStampSet.has(cid) || hasQuest;
  const hasVisit = visitedSet.has(cid) || hasLang || hasQuest || hasStamp;
  return [
    { id: 'atlas', num: '01', label: 'Jelajah Atlas', done: hasVisit },
    { id: 'phrase', num: '02', label: 'Sapaan Lokal', done: hasLang },
    { id: 'quest', num: '03', label: 'Quest 10 Pos', done: hasQuest },
    { id: 'stamp', num: '04', label: 'Cap Paspor 3D', done: hasStamp },
  ];
}

function computeRegionRows(catalog, visitedSet) {
  return REGIONS.map(region => {
    const list = catalog.filter(c => c.region === region);
    const done = list.filter(c => visitedSet.has(c.id)).length;
    return { region, total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
  });
}

function buildCountrySelectOptions(catalog, focusId) {
  const byRegion = new Map(REGIONS.map(r => [r, []]));
  for (const item of catalog) {
    if (byRegion.has(item.region)) byRegion.get(item.region).push(item);
  }
  const groupsHtml = REGIONS.map(region => {
    const items = (byRegion.get(region) || []).sort((a, b) => a.name.localeCompare(b.name, 'id'));
    if (!items.length) return '';
    return `<optgroup label="${escapeHtml(region)}">${items.map(c =>
      `<option value="${escapeHtml(c.id)}"${focusId === c.id ? ' selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.id)})</option>`
    ).join('')}</optgroup>`;
  }).join('');
  return `<option value=""${!focusId ? ' selected' : ''}>Semua 48 Negara Asia</option>${groupsHtml}`;
}

function renderFocusStageRibbon({ focusCountry, stages, phrase, isStamped, isMobile }) {
  const doneCount = stages.filter(s => s.done).length;
  const cid = focusCountry.id;
  const hasLanguageCourse = expeditionCountriesById.has(cid);
  return `
    <div class="me-country-stage-card">
      <div class="me-country-stage-head">
        <div>
          <span class="me-kicker">Meja 3D Aktif · ${escapeHtml(focusCountry.region || 'Asia')}</span>
          <h3>${escapeHtml(focusCountry.name)} <small>(${escapeHtml(cid)})</small></h3>
        </div>
        <span class="me-stage-score">${doneCount}/4 tahap</span>
      </div>
      <div class="me-focus-greeting">
        <div>
          <strong>${escapeHtml(phrase.script)}</strong>
          <span>${escapeHtml(phrase.reading)}${phrase.meaning ? ` · “${escapeHtml(phrase.meaning)}”` : ''}</span>
        </div>
        <button type="button" class="me-audio-btn" data-speak-text="${escapeHtml(phrase.script)}" data-speak-lang="${escapeHtml(phrase.lang)}" aria-label="Dengar sapaan ${escapeHtml(focusCountry.name)}">${SPEAKER_ICON}</button>
      </div>
      <ol class="me-stage-list" aria-label="4 Tahap ekspedisi ${escapeHtml(focusCountry.name)}">
        ${stages.map(st => `<li data-done="${st.done ? 'true' : 'false'}"><span>${st.done ? '✓' : st.num}</span><strong>${escapeHtml(st.label)}</strong></li>`).join('')}
      </ol>
      <div class="me-stage-actions">
        <button type="button" class="me-btn-primary" id="me-stamp-focus-btn">${STAMP_ICON}<span>${isStamped ? `Cap Ulang ${escapeHtml(focusCountry.name)}` : `Cap Paspor ${escapeHtml(focusCountry.name)}`}</span></button>
        <button type="button" class="me-btn-secondary" data-open-quest-country="${escapeHtml(cid)}">Main Quest</button>
        ${hasLanguageCourse
          ? `<button type="button" class="me-btn-secondary" data-open-lang-from-stamp="${escapeHtml(cid)}">Ruang Bahasa</button>`
          : `<button type="button" class="me-btn-secondary" data-open-basics-country="${escapeHtml(cid)}">Bacaan Dasar</button>`}
        ${!isMobile ? `<button type="button" class="me-btn-ghost" data-open-atlas-country="${escapeHtml(cid)}">Lihat di Atlas</button>` : ''}
      </div>
    </div>`;
}

function renderNaraCompanionHtml({ poseKey, title, copy, actionLabel = '', actionAttr = '' }) {
  const pose = getNaraPose(poseKey);
  return `
    <div class="me-nara-card" data-pose="${escapeHtml(poseKey)}">
      <img src="${escapeHtml(pose.src)}" alt="${escapeHtml(pose.alt)}" width="48" height="48">
      <div class="me-nara-copy">
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(copy)}</p>
      </div>
      ${actionLabel ? `<button type="button" class="me-nara-action" ${actionAttr}>${escapeHtml(actionLabel)}</button>` : ''}
    </div>`;
}

export function createExpeditionArchive({
  container,
  getUser,
  getPrefs,
  getCatalog,
  getSelectedCountryId,
  getVisitedIds,
  getSavedPhraseIds,
  getDossier,
  getQuestConqueredIds,
  getQuestBonusXp,
  getActivitySnapshot,
  getLanguageSummary,
  getLanguageLegacyProgress,
  isMobile,
  speak,
  onNavigateAtlas,
  onOpenCountryInAtlas,
  onOpenLanguage,
  onOpenQuest,
  onOpenBasics,
  onStatsChange,
  onStartTour,
  recordLesson,
}) {
  const state = {
    activeTab: null,
    focusCountryId: null,
    phraseFilter: 'all',
    noteDraft: '',
    stampNotice: '',
    naraMood: 'map',
    lastAutoSyncedId: null,
  };

  let deskView3D = null;
  let deskInitPromise = null;
  let deskActiveLighting = null;
  let deskRafId = 0;
  let lastDeskTime = 0;
  let lastStageDone = 0;
  let hoveredTarget = null;
  let pendingPick = null;
  let pickRafId = 0;
  let resizeObserver = null;
  let visibilityBound = false;
  const pointerAim = { x: 0, y: 0 };
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let shellMounted = false;

  function collectPhrases() {
    const practiced = getPracticedLanguageTopics(getUser()?.id);
    const savedIds = getSavedPhraseIds?.() || [];
    const catalogById = new Map((getCatalog?.() || []).map(c => [c.id, c]));
    const items = [];
    const seen = new Set();

    for (const { country, topic } of practiced) {
      const m = topic.materi;
      const key = `lang:${country.id}:${topic.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        key, source: 'learned', sourceLabel: `Ruang Bahasa · ${topic.title}`,
        countryId: country.id, countryName: country.name, languageName: country.languageName,
        script: m.phraseScript, reading: m.phraseReading, meaning: m.phraseMeaning, lang: m.phraseLang,
      });
    }

    for (const cid of savedIds) {
      const exp = expeditionCountriesById.get(cid);
      const cat = catalogById.get(cid);
      const phrase = getCountryPhraseData(cid, getDossier?.(cid), exp);
      const key = `saved:${cid}`;
      if (!phrase.script || seen.has(key)) continue;
      seen.add(key);
      items.push({
        key, source: 'saved', sourceLabel: 'Disimpan dari Atlas',
        countryId: cid, countryName: cat?.name || exp?.name || cid, languageName: phrase.language,
        script: phrase.script, reading: phrase.reading, meaning: phrase.meaning, lang: phrase.lang,
      });
    }
    return items;
  }

  function getArchiveCounts() {
    const uid = getUser()?.id;
    const phrases = collectPhrases();
    const notes = loadPersonalNotes(uid);
    const deskStamps = loadDeskStamps(uid);
    const conqueredIds = getQuestConqueredIds?.() || [];
    const visited = new Set([
      ...(getVisitedIds?.() || []),
      ...conqueredIds,
      ...deskStamps,
      ...(getActivitySnapshot?.()?.journey?.stamps || []),
    ]);
    const langSummary = getLanguageSummary?.() || { masteredLanguages: 0, totalLanguages: 3, completedTopics: 0, totalTopics: 9, totalXp: 0 };
    const countryStampSet = new Set([...conqueredIds, ...deskStamps]);
    return {
      phraseCount: phrases.length,
      noteCount: notes.length,
      journalTotal: phrases.length + notes.length,
      visitedCount: visited.size,
      questStampCount: conqueredIds.length,
      deskStampIds: [...countryStampSet],
      langStampCount: langSummary.masteredLanguages || 0,
      totalStamps: (langSummary.masteredLanguages || 0) + countryStampSet.size,
      langSummary,
    };
  }

  function build3DThemePayload() {
    const user = getUser?.() || { name: 'Penjelajah' };
    const catalog = getCatalog?.() || [];
    const catalogById = new Map(catalog.map(c => [c.id, c]));
    const snap = getActivitySnapshot?.() || { journey: { stamps: [] } };
    const counts = getArchiveCounts();
    const conqueredIds = getQuestConqueredIds?.() || [];
    const visitedIds = [...new Set([...(getVisitedIds?.() || []), ...conqueredIds, ...counts.deskStampIds, ...(snap.journey?.stamps || [])])];
    const visitedSet = new Set(visitedIds);
    const conqueredSet = new Set(conqueredIds);
    const deskStampSet = new Set(counts.deskStampIds);
    const practicedSet = new Set(getPracticedLanguageTopics(user.id).map(p => p.country.id));
    const savedSet = new Set(getSavedPhraseIds?.() || []);
    const notes = loadPersonalNotes(user.id);

    const cid = state.focusCountryId;
    if (cid && (catalogById.has(cid) || ASIA_FACTS[cid])) {
      const cat = catalogById.get(cid);
      const exp = expeditionCountriesById.get(cid);
      const phrase = getCountryPhraseData(cid, getDossier?.(cid), exp);
      const stages = buildCountryStageStatus({ cid, visitedSet, savedSet, conqueredSet, deskStampSet, practicedSet });
      const matchingNote = notes.find(n => n.countryId === cid) || notes[0];
      return {
        mode: 'country',
        countryId: cid,
        countryName: cat?.name || exp?.name || cid,
        region: cat?.region || 'Asia',
        phrase,
        countryStages: stages,
        latestNote: matchingNote?.text || '',
        isConquered: conqueredSet.has(cid),
        isStamped: deskStampSet.has(cid),
        explorerName: user.name || 'Penjelajah',
        totalStamps: counts.totalStamps,
        visitedCount: counts.visitedCount,
      };
    }

    return {
      mode: 'asia',
      explorerName: user.name || 'Penjelajah',
      visitedIds,
      conqueredIds,
      visitedCount: counts.visitedCount,
      conqueredCount: counts.questStampCount,
      totalStamps: counts.totalStamps,
      isStamped: counts.totalStamps > 0,
      regionRows: computeRegionRows(catalog, visitedSet),
      phrases: collectPhrases().slice(0, 4),
    };
  }

  function stop3D() {
    if (deskRafId) { cancelAnimationFrame(deskRafId); deskRafId = 0; }
    if (pickRafId) { cancelAnimationFrame(pickRafId); pickRafId = 0; }
    pendingPick = null;
    lastDeskTime = 0;
  }

  function handleVisibilityChange() {
    if (document.hidden) stop3D();
    else start3DLoop();
  }

  function destroy3D() {
    stop3D();
    if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
    if (visibilityBound) {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      visibilityBound = false;
    }
    deskInitPromise = null;
    if (deskView3D) {
      try { deskView3D.dispose(); } catch { /* ignore dispose */ }
      deskView3D = null;
    }
    deskActiveLighting = null;
  }

  function tick3D(now) {
    deskRafId = 0;
    if (!deskView3D || document.hidden || container.closest('[hidden]')) return;
    const dt = lastDeskTime ? Math.min(0.05, Math.max(0.004, (now - lastDeskTime) / 1000)) : 0.016;
    lastDeskTime = now;
    const keepGoing = deskView3D.step(dt, motion.matches, now / 1000);
    if (keepGoing || !motion.matches) deskRafId = requestAnimationFrame(tick3D);
  }

  function start3DLoop() {
    if (!deskView3D || document.hidden || container.closest('[hidden]') || deskRafId) return;
    lastDeskTime = 0;
    deskRafId = requestAnimationFrame(tick3D);
  }

  function sync3DCameraOnly() {
    if (!deskView3D || isMobile?.()) return;
    const activity = state.activeTab === 'map' ? 'mission' : (state.activeTab === 'passport' ? 'passport' : 'journal');
    deskView3D.setTargets({
      activity,
      missionStep: lastStageDone,
      overview: !state.activeTab,
      hover: hoveredTarget,
      pointerAim,
      customCamera: cameraForArchive(state.activeTab),
    });
    start3DLoop();
  }

  function sync3DTargets() {
    if (!deskView3D || isMobile?.()) return;
    const theme = build3DThemePayload();
    deskView3D.setCountryTheme?.(theme, { render: false });
    lastStageDone = theme.mode === 'country'
      ? Math.min(2, Math.max(0, (theme.countryStages?.filter(s => s.done).length || 1) - 1))
      : (theme.visitedCount >= 10 ? 2 : (theme.visitedCount >= 1 ? 1 : 0));
    sync3DCameraOnly();
  }

  async function ensure3D() {
    const stageHost = container.querySelector('#me-desk-stage');
    const canvas = container.querySelector('#me-desk-canvas');
    if (isMobile?.() || !stageHost || !canvas) { destroy3D(); return; }
    const lighting = getPrefs?.()?.deskLighting || 'day';
    if (deskView3D && deskActiveLighting === lighting) {
      deskView3D.resize();
      sync3DTargets();
      return;
    }
    if (deskView3D && deskActiveLighting !== lighting) destroy3D();
    if (deskInitPromise) return deskInitPromise;
    deskInitPromise = (async () => {
      try {
        const { createExpeditionView } = await import('./expedition-table.mjs');
        if (isMobile?.() || !container.contains(canvas)) return;
        const view = await createExpeditionView(stageHost, canvas, {
          cinema: lighting === 'studio',
          initialTheme: build3DThemePayload(),
        });
        if (isMobile?.() || !container.contains(canvas)) { view.dispose(); return; }
        deskView3D = view;
        deskActiveLighting = lighting;
        if (!visibilityBound) {
          document.addEventListener('visibilitychange', handleVisibilityChange);
          visibilityBound = true;
        }
        deskView3D.resize();
        stageHost.dataset.deskState = 'ready';
        sync3DTargets();
      } catch {
        if (stageHost) stageHost.dataset.deskState = 'poster';
      }
    })();
    return deskInitPromise;
  }

  function stampCurrentCountry() {
    const uid = getUser()?.id;
    const cid = state.focusCountryId;
    const cat = (getCatalog?.() || []).find(c => c.id === cid);
    const label = cat?.name || cid || 'Sapa Asia';
    if (cid) {
      const current = loadDeskStamps(uid);
      if (!current.includes(cid)) {
        current.push(cid);
        saveDeskStamps(uid, current);
      }
      state.stampNotice = `Cap resmi ${label} (${cid}) tercetak di paspor 3D!`;
      recordLesson?.({ countryId: cid, kind: 'mission', title: `Cap Meja 3D · ${label}` });
    } else {
      state.stampNotice = 'Stempel kayu 3D ditekan! Pilih 1 negara di atas untuk mengecap paspor negaranya.';
    }
    state.naraMood = 'stamp';
    deskView3D?.triggerStamp?.();
    playWoodenStampSfx();
    start3DLoop();
    onStatsChange?.();
    updateUI();
  }

  function renderJournalTab(user, focusCtx) {
    const allPhrases = collectPhrases();
    const filtered = state.phraseFilter === 'all' ? allPhrases : allPhrases.filter(p => p.source === state.phraseFilter);
    const notes = loadPersonalNotes(user.id);
    const focusPhraseHtml = focusCtx
      ? `<div class="me-focus-banner">${renderFocusStageRibbon({ ...focusCtx, isMobile: Boolean(isMobile?.()) })}</div>`
      : '';
    const phrasesHtml = filtered.length
      ? `<ul class="me-phrase-list">${filtered.map(item => `
          <li class="me-phrase-item">
            <div class="me-phrase-copy">
              <span class="me-phrase-meta">${escapeHtml(item.countryName)} · ${escapeHtml(item.sourceLabel)}</span>
              <strong>${escapeHtml(item.script)}</strong>
              <small>${escapeHtml(item.reading)}${item.reading && item.meaning ? ' · ' : ''}${item.meaning ? `“${escapeHtml(item.meaning)}”` : ''}</small>
            </div>
            <button type="button" class="me-audio-btn" data-speak-text="${escapeHtml(item.script)}" data-speak-lang="${escapeHtml(item.lang)}" aria-label="Dengar ${escapeHtml(item.reading || item.script)}">${SPEAKER_ICON}</button>
          </li>`).join('')}</ul>`
      : `<div class="me-empty-box"><strong>Belum ada frasa di daftar ini</strong><p>Pelajari topik di Ruang Bahasa atau simpan sapaan negara favoritmu di Atlas 3D.</p><div class="me-empty-actions"><button type="button" class="me-btn-primary" id="me-go-lang">Buka Ruang Bahasa</button><button type="button" class="me-btn-secondary" id="me-go-atlas-from-notes">Jelajah Atlas</button></div></div>`;
    const notesHtml = notes.length
      ? `<ul class="me-note-list">${notes.map(n => `<li class="me-note-item"><div><p>${escapeHtml(n.text)}</p><small>${escapeHtml(n.countryName ? `${n.countryName} · ` : '')}${escapeHtml(n.date || '')}</small></div><button type="button" class="me-note-del" data-del-note="${escapeHtml(n.id)}" aria-label="Hapus catatan">✕</button></li>`).join('')}</ul>`
      : `<p class="me-muted-line">Catatanmu ikut tertulis langsung di halaman kanan buku 3D.</p>`;

    return `
      ${focusPhraseHtml}
      <div class="me-panel-section">
        <div class="me-panel-head-copy"><span class="me-kicker">Arsip 01 · Buku Catatan 3D</span><h2>Catatan Frasa &amp; Jurnal</h2><p>Ganti negara di bilah atas untuk mengubah isi buku 3D, atau dengarkan koleksi frasamu di sini.</p></div>
        <div class="me-filter-row" role="group" aria-label="Saring koleksi frasa">
          <button type="button" class="me-filter-chip${state.phraseFilter === 'all' ? ' is-active' : ''}" data-phrase-filter="all">Semua (${allPhrases.length})</button>
          <button type="button" class="me-filter-chip${state.phraseFilter === 'learned' ? ' is-active' : ''}" data-phrase-filter="learned">Ruang Bahasa</button>
          <button type="button" class="me-filter-chip${state.phraseFilter === 'saved' ? ' is-active' : ''}" data-phrase-filter="saved">Tersimpan</button>
        </div>
        ${phrasesHtml}
      </div>
      <div class="me-panel-section me-notes-section">
        <div class="me-subhead"><h3>Catatan Perjalanan Pribadi</h3><span>${notes.length} catatan</span></div>
        <form class="me-note-form" id="me-note-form">
          <input type="text" id="me-note-input" class="me-note-input" maxlength="140" placeholder="Tulis catatanmu (langsung muncul di buku 3D)..." value="${escapeHtml(state.noteDraft)}" aria-label="Tulis catatan perjalanan pribadi">
          <button type="submit" class="me-btn-primary">Simpan</button>
        </form>
        ${notesHtml}
      </div>`;
  }

  function renderMapTab(snap, counts, focusCtx) {
    const catalog = getCatalog?.() || [];
    const visitedSet = new Set([...(getVisitedIds?.() || []), ...(getQuestConqueredIds?.() || []), ...counts.deskStampIds, ...(snap.journey?.stamps || [])]);
    const conqueredSet = new Set(getQuestConqueredIds?.() || []);
    const regionRows = computeRegionRows(catalog, visitedSet);
    const visitedCountries = catalog.filter(c => visitedSet.has(c.id));
    return `
      ${focusCtx ? renderFocusStageRibbon({ ...focusCtx, isMobile: Boolean(isMobile?.()) }) : ''}
      <div class="me-panel-section">
        <div class="me-panel-head-copy"><span class="me-kicker">Arsip 02 · Peta 3D Dinamis</span><h2>Jejak 48 Negara Asia</h2><p>Peta di atas meja kayu menampilkan siluet asli negara yang kamu pilih, lengkap dengan 3 pin tahapan ekspedisi.</p></div>
        <div class="me-kpi-strip"><div><small>Negara dijelajahi</small><strong>${counts.visitedCount} / 48</strong></div><div><small>Ditaklukkan (Quest)</small><strong>${counts.questStampCount} / 48</strong></div></div>
        <div class="me-region-list">${regionRows.map(r => `<div class="me-region-row"><div class="me-region-meta"><span>${escapeHtml(r.region)}</span><strong>${r.done}/${r.total}</strong></div><div class="me-bar" aria-hidden="true"><i style="width:${r.pct}%"></i></div></div>`).join('')}</div>
      </div>
      <div class="me-panel-section">
        <div class="me-subhead"><h3>Negara dalam Jejakmu</h3><span>${visitedCountries.length} negara</span></div>
        ${visitedCountries.length
          ? `<div class="me-country-chips">${visitedCountries.map(c => `<button type="button" class="me-country-chip${conqueredSet.has(c.id) ? ' is-conquered' : ''}" data-focus-desk-country="${escapeHtml(c.id)}"><span>${conqueredSet.has(c.id) ? '★ ' : ''}${escapeHtml(c.name)}</span></button>`).join('')}</div>`
          : `<div class="me-empty-box"><strong>Belum ada jejak negara</strong><p>Pilih negara di bilah atas untuk langsung melihat peta 3D-nya, atau jelajahi Atlas 3D.</p></div>`}
        <div class="me-empty-actions"><button type="button" class="me-btn-primary" id="me-map-open-atlas">Buka Atlas 3D</button><button type="button" class="me-btn-secondary" id="me-map-open-quest">Main Quest</button></div>
      </div>`;
  }

  function renderPassportTab(user, snap, counts, focusCtx) {
    const legacy = getLanguageLegacyProgress?.() || {};
    const catalogById = new Map((getCatalog?.() || []).map(c => [c.id, c]));
    const initial = (user.name || 'P').trim().charAt(0).toUpperCase() || 'P';
    const totalXp = (snap.journey?.xp || 0) + (counts.langSummary.totalXp || 0);
    const focusName = focusCtx?.focusCountry?.name || '';
    return `
      <div class="me-panel-section">
        <div class="me-panel-head-copy"><span class="me-kicker">Arsip 03 · Paspor Sapa Asia</span><h2>Paspor &amp; Koleksi Stempel</h2><p>Setiap negara punya cap resmi sendiri. Pilih negara di bilah atas lalu tekan stempel kayu 3D!</p></div>
        <div class="me-passport-id">
          <span class="me-passport-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
          <div class="me-passport-id-copy"><strong>${escapeHtml(user.name || 'Penjelajah')}</strong><span>Lv. ${snap.journey?.level || 1} · ${escapeHtml(snap.journey?.levelName || 'Perintis Asia')}</span><small>${totalXp} XP total · ${counts.totalStamps} cap terkumpul</small></div>
        </div>
        <div class="me-stamp-action-bar">
          <button type="button" class="me-btn-primary" id="me-press-3d-stamp">${STAMP_ICON}<span>${focusName ? `Cap Paspor ${escapeHtml(focusName)} 3D` : 'Tekan Stempel Kayu 3D'}</span></button>
          ${state.stampNotice ? `<span class="me-stamp-notice" role="status">${escapeHtml(state.stampNotice)}</span>` : ''}
        </div>
      </div>
      <div class="me-panel-section">
        <div class="me-subhead"><h3>Stempel Ruang Bahasa</h3><span>${counts.langStampCount} / ${expeditionCountries.length}</span></div>
        <div class="me-stamp-grid">${expeditionCountries.map(c => {
          const stamped = Boolean(legacy[c.id]?.stamped);
          return `<button type="button" class="me-stamp-slot${stamped ? ' is-inked' : ''}" data-open-lang-from-stamp="${escapeHtml(c.id)}"><span class="me-stamp-seal" aria-hidden="true">${escapeHtml(c.stampScript)}</span><strong>${escapeHtml(c.languageName.replace(/^Bahasa\s+/i, ''))}</strong><small>${stamped ? '✓ Tercap' : 'Lanjutkan →'}</small></button>`;
        }).join('')}</div>
      </div>
      <div class="me-panel-section">
        <div class="me-subhead"><h3>Stempel Negara Asia</h3><span>${counts.deskStampIds.length} / 48</span></div>
        ${counts.deskStampIds.length
          ? `<div class="me-country-chips">${counts.deskStampIds.map(id => { const c = catalogById.get(id); const name = c?.name || id; return `<a class="me-country-chip is-conquered" href="/profil/${escapeHtml(c?.slug || countrySlug(name))}">✓ ${escapeHtml(name)}</a>`; }).join('')}</div>`
          : `<div class="me-empty-box"><strong>Belum ada stempel negara</strong><p>Pilih negara mana saja di atas lalu tekan Stempel Kayu 3D, atau taklukkan Quest 10 posnya.</p><div class="me-empty-actions"><button type="button" class="me-btn-primary" id="me-stamp-open-quest">Mulai Quest</button></div></div>`}
      </div>`;
  }

  function resolveFocusContext(counts) {
    const cid = state.focusCountryId;
    if (!cid) return null;
    const catalog = getCatalog?.() || [];
    const cat = catalog.find(c => c.id === cid) || { id: cid, name: expeditionCountriesById.get(cid)?.name || cid, region: 'Asia' };
    const exp = expeditionCountriesById.get(cid);
    const phrase = getCountryPhraseData(cid, getDossier?.(cid), exp);
    const uid = getUser()?.id;
    const visitedSet = new Set([...(getVisitedIds?.() || []), ...(getQuestConqueredIds?.() || []), ...counts.deskStampIds]);
    const savedSet = new Set(getSavedPhraseIds?.() || []);
    const conqueredSet = new Set(getQuestConqueredIds?.() || []);
    const deskStampSet = new Set(counts.deskStampIds);
    const practicedSet = new Set(getPracticedLanguageTopics(uid).map(p => p.country.id));
    const stages = buildCountryStageStatus({ cid, visitedSet, savedSet, conqueredSet, deskStampSet, practicedSet });
    return { focusCountry: cat, stages, phrase, isStamped: deskStampSet.has(cid) };
  }

  function renderPanelBody() {
    const tab = state.activeTab || 'journal';
    const user = getUser?.() || { name: 'Penjelajah' };
    const snap = getActivitySnapshot?.() || { streak: 0, journey: { level: 1, levelName: 'Perintis Asia', xp: 0, stamps: [] } };
    const counts = getArchiveCounts();
    const focusCtx = resolveFocusContext(counts);
    if (tab === 'journal') return renderJournalTab(user, focusCtx);
    if (tab === 'map') return renderMapTab(snap, counts, focusCtx);
    return renderPassportTab(user, snap, counts, focusCtx);
  }

  function setFocusCountry(cid, { openDrawer = false } = {}) {
    state.focusCountryId = cid && (ASIA_FACTS[cid] || (getCatalog?.() || []).some(c => c.id === cid)) ? cid : null;
    state.stampNotice = '';
    state.naraMood = state.focusCountryId ? 'wave' : 'map';
    if (openDrawer && !state.activeTab) state.activeTab = 'journal';
    updateUI();
  }

  function updateUI() {
    const mobile = Boolean(isMobile?.());
    const counts = getArchiveCounts();
    const snap = getActivitySnapshot?.() || { journey: { level: 1, xp: 0 } };
    const questXp = typeof getQuestBonusXp === 'function' ? Number(getQuestBonusXp() || 0) : 0;
    const totalXp = (snap.journey?.xp || 0) + questXp + (counts.langSummary.totalXp || 0);
    const focusCtx = resolveFocusContext(counts);
    const catalog = getCatalog?.() || [];

    const rootEl = container.querySelector('.me-studio');
    if (rootEl) {
      rootEl.dataset.open = (state.activeTab || mobile) ? 'true' : 'false';
      rootEl.dataset.tab = state.activeTab || (mobile ? 'journal' : 'overview');
      rootEl.dataset.focusCountry = state.focusCountryId || 'ASIA';
    }

    const selectEl = container.querySelector('#me-country-select');
    if (selectEl) selectEl.innerHTML = buildCountrySelectOptions(catalog, state.focusCountryId);

    container.querySelectorAll('[data-quick-desk]').forEach(btn => {
      const val = btn.dataset.quickDesk || null;
      const active = val === state.focusCountryId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const setText = (sel, text) => { const el = container.querySelector(sel); if (el) el.textContent = text; };
    const focusLabel = focusCtx ? `${focusCtx.focusCountry.name} (${focusCtx.focusCountry.id})` : 'Semua 48 Asia';
    setText('#me-title-sub', focusLabel);
    setText('#me-badge-journal', focusCtx ? focusCtx.phrase.script : `${counts.journalTotal} item`);
    setText('#me-badge-map', focusCtx ? focusCtx.focusCountry.name : `${counts.visitedCount}/48`);
    setText('#me-badge-passport', focusCtx ? (focusCtx.isStamped ? '✓ Tercap' : 'Siap dicap') : `${counts.totalStamps} cap`);
    setText('#me-dock-journal-title', focusCtx ? `Buku ${focusCtx.focusCountry.name}` : 'Catatan Frasa & Jurnal');
    setText('#me-dock-journal-count', focusCtx ? `${focusCtx.phrase.reading || focusCtx.phrase.script}` : `${counts.phraseCount} frasa · ${counts.noteCount} catatan`);
    setText('#me-dock-map-title', focusCtx ? `Peta ${focusCtx.focusCountry.name}` : 'Jejak 48 Negara');
    setText('#me-dock-map-count', focusCtx ? `${focusCtx.stages.filter(s => s.done).length}/4 tahap selesai` : `${counts.visitedCount} dari 48 negara dijelajahi`);
    setText('#me-dock-passport-count', `${counts.totalStamps} stempel terkumpul`);
    setText('#me-top-summary', `Lv. ${snap.journey?.level || 1} · ${totalXp} XP`);

    const naraHost = container.querySelector('#me-nara-bar');
    if (naraHost) {
      const naraCfg = focusCtx
        ? (state.naraMood === 'stamp' || focusCtx.isStamped
            ? { poseKey: 'stamp', title: `Nara · ${focusCtx.focusCountry.name} Tercap!`, copy: state.stampNotice || `Paspor ${focusCtx.focusCountry.name} sudah tercap! Coba pilih negara lain di atas untuk melanjutkan koleksi.`, actionLabel: 'Ganti negara acak', actionAttr: 'id="me-nara-random-country"' }
            : { poseKey: 'wave', title: `Nara · ${focusCtx.focusCountry.name}`, copy: mobile ? `Sapaan ${focusCtx.focusCountry.name}: "${focusCtx.phrase.reading || focusCtx.phrase.script}" (${focusCtx.phrase.meaning || 'sapaan lokal'}). Ketuk tombol untuk mengecap paspor!` : `Sapaan di buku 3D berubah ke "${focusCtx.phrase.reading || focusCtx.phrase.script}" (${focusCtx.phrase.meaning || 'sapaan lokal'}). Klik stempel kayu untuk mengecap!`, actionLabel: mobile ? 'Cap Paspor' : 'Cap Paspor 3D', actionAttr: 'id="me-nara-stamp-now"' })
        : { poseKey: 'map', title: 'Nara · Meja 48 Negara Asia', copy: mobile ? 'Pilih 1 dari 48 negara di atas untuk melihat sapaan, tahapan misi, dan mengecap paspormu!' : 'Pilih salah satu dari 48 negara di atas: buku catatan, aksara, peta, dan paspor 3D ini ikut berubah seketika!', actionLabel: 'Acak 1 Negara', actionAttr: 'id="me-nara-random-country"' };
      naraHost.innerHTML = renderNaraCompanionHtml(naraCfg);
      naraHost.querySelector('#me-nara-stamp-now')?.addEventListener('click', () => stampCurrentCountry());
      naraHost.querySelector('#me-nara-random-country')?.addEventListener('click', () => {
        const pool = catalog.length ? catalog.map(c => c.id) : Object.keys(ASIA_FACTS);
        const candidates = pool.filter(id => id !== state.focusCountryId);
        const pick = candidates[Math.floor(Math.random() * candidates.length)] || 'THA';
        setFocusCountry(pick);
      });
    }

    const activeTab = state.activeTab || (mobile ? 'journal' : null);
    container.querySelectorAll('[data-me-tab]').forEach(btn => {
      const isAct = btn.dataset.meTab === activeTab;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    const panelBody = container.querySelector('#me-panel-body');
    if (panelBody && (state.activeTab || mobile)) {
      panelBody.innerHTML = renderPanelBody();
      bindPanelEvents(panelBody);
    }

    sync3DTargets();
  }

  function bindPanelEvents(panelBody) {
    panelBody.querySelectorAll('[data-speak-text]').forEach(btn => {
      btn.addEventListener('click', () => speak(btn.dataset.speakText, btn.dataset.speakLang, btn));
    });
    panelBody.querySelectorAll('[data-phrase-filter]').forEach(btn => {
      btn.addEventListener('click', () => { state.phraseFilter = btn.dataset.phraseFilter; updateUI(); });
    });
    panelBody.querySelector('#me-go-lang')?.addEventListener('click', () => onOpenLanguage?.());
    panelBody.querySelector('#me-go-atlas-from-notes')?.addEventListener('click', () => onNavigateAtlas?.());
    panelBody.querySelector('#me-map-open-atlas')?.addEventListener('click', () => onNavigateAtlas?.());
    panelBody.querySelector('#me-map-open-quest')?.addEventListener('click', () => onOpenQuest?.(state.focusCountryId));
    panelBody.querySelector('#me-stamp-open-quest')?.addEventListener('click', () => onOpenQuest?.(state.focusCountryId));
    panelBody.querySelector('#me-stamp-focus-btn')?.addEventListener('click', () => stampCurrentCountry());
    panelBody.querySelector('#me-press-3d-stamp')?.addEventListener('click', () => stampCurrentCountry());

    panelBody.querySelector('#me-note-input')?.addEventListener('input', event => { state.noteDraft = event.target.value; });
    panelBody.querySelector('#me-note-form')?.addEventListener('submit', event => {
      event.preventDefault();
      const text = state.noteDraft.trim();
      if (!text) return;
      const uid = getUser()?.id;
      const notes = loadPersonalNotes(uid);
      const cat = (getCatalog?.() || []).find(c => c.id === state.focusCountryId);
      const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      notes.unshift({ id: String(Date.now()), text, date: dateStr, countryId: state.focusCountryId || '', countryName: cat?.name || '' });
      savePersonalNotes(uid, notes);
      state.noteDraft = '';
      updateUI();
    });
    panelBody.querySelectorAll('[data-del-note]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = getUser()?.id;
        savePersonalNotes(uid, loadPersonalNotes(uid).filter(n => n.id !== btn.dataset.delNote));
        updateUI();
      });
    });

    panelBody.querySelectorAll('[data-open-atlas-country]').forEach(btn => {
      btn.addEventListener('click', () => onOpenCountryInAtlas?.(btn.dataset.openAtlasCountry));
    });
    panelBody.querySelectorAll('[data-focus-desk-country]').forEach(btn => {
      btn.addEventListener('click', () => setFocusCountry(btn.dataset.focusDeskCountry));
    });
    panelBody.querySelectorAll('[data-open-lang-from-stamp]').forEach(btn => {
      btn.addEventListener('click', () => onOpenLanguage?.(btn.dataset.openLangFromStamp));
    });
    panelBody.querySelectorAll('[data-open-quest-country]').forEach(btn => {
      btn.addEventListener('click', () => onOpenQuest?.(btn.dataset.openQuestCountry));
    });
    panelBody.querySelectorAll('[data-open-basics-country]').forEach(btn => {
      btn.addEventListener('click', () => onOpenBasics?.(btn.dataset.openBasicsCountry));
    });
  }

  function bindDeskCanvasEvents(canvas) {
    if (!canvas) return;
    const flushPick = () => {
      pickRafId = 0;
      if (!deskView3D || !pendingPick) return;
      const { clientX, clientY } = pendingPick;
      pendingPick = null;
      const hit = deskView3D.pickObject(clientX, clientY);
      if (hit !== hoveredTarget) {
        hoveredTarget = hit;
        canvas.classList.toggle('is-hovering', Boolean(hoveredTarget));
      }
      sync3DCameraOnly();
    };
    canvas.addEventListener('pointermove', event => {
      if (!deskView3D) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerAim.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerAim.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      }
      pendingPick = { clientX: event.clientX, clientY: event.clientY };
      if (!pickRafId) pickRafId = requestAnimationFrame(flushPick);
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => {
      if (pickRafId) { cancelAnimationFrame(pickRafId); pickRafId = 0; }
      pendingPick = null;
      pointerAim.x = 0; pointerAim.y = 0; hoveredTarget = null;
      canvas.classList.remove('is-hovering');
      sync3DCameraOnly();
    });
    canvas.addEventListener('click', event => {
      if (!deskView3D) return;
      const hit = deskView3D.pickObject(event.clientX, event.clientY);
      if (!hit) return;
      if (hit === 'journal') openTab('journal');
      else if (hit === 'mission') openTab('map');
      else if (hit === 'passport' || hit === 'stamp') {
        openTab('passport');
        if (hit === 'stamp') stampCurrentCountry();
      }
    });
  }

  function mountShell() {
    const mobile = Boolean(isMobile?.());
    const quickChips = [
      { id: '', label: '48 Asia' },
      ...QUICK_DESK_IDS.map(id => ({ id, label: id })),
    ].map(item => `<button type="button" class="me-quick-chip" data-quick-desk="${escapeHtml(item.id)}" aria-pressed="false">${escapeHtml(item.label)}</button>`).join('');

    container.innerHTML = `
      <div class="me-studio${mobile ? ' is-mobile' : ''}" data-open="${mobile ? 'true' : 'false'}" data-tab="${mobile ? 'journal' : 'overview'}" data-focus-country="ASIA">
        ${!mobile ? `<div class="me-canvas-host" id="me-desk-stage" data-desk-state="loading">
          <canvas id="me-desk-canvas" class="me-canvas" aria-label="Meja Ekspedisi 3D interaktif 48 negara"></canvas>
          <img class="me-poster" src="/landing/media/expedition-poster.webp" alt="Meja Ekspedisi Sapa Asia" width="1600" height="1000" decoding="async">
          <div class="me-scrim" aria-hidden="true"></div>
          <button type="button" class="desk-hotspot me-hotspot" data-hotspot="journal" data-open-archive="journal" hidden><span class="me-hotspot-label">Buku Catatan</span><span class="me-hotspot-badge" id="me-badge-journal">0 item</span></button>
          <button type="button" class="desk-hotspot me-hotspot" data-hotspot="mission" data-open-archive="map" hidden><span class="me-hotspot-label">Peta Misi</span><span class="me-hotspot-badge" id="me-badge-map">0/48</span></button>
          <button type="button" class="desk-hotspot me-hotspot" data-hotspot="passport" data-open-archive="passport" hidden><span class="me-hotspot-label">Paspor &amp; Cap</span><span class="me-hotspot-badge" id="me-badge-passport">0 cap</span></button>
        </div>` : ''}
        <div class="me-hud-top">
          <div class="me-hud-left">
            <button type="button" class="me-pill-btn is-light" id="me-back-atlas">&#8592; Peta</button>
            <span id="me-title-sub" class="sr-only">Semua 48 Asia</span>
            <div class="me-country-switcher" role="group" aria-label="Pilih negara pada Meja 3D">
              <select id="me-country-select" class="me-country-select" aria-label="Pilih negara untuk ditampilkan di Meja Ekspedisi 3D"></select>
              <div class="me-quick-chips">${quickChips}</div>
            </div>
          </div>
          <div class="me-hud-right">
            <span class="me-summary-pill" id="me-top-summary">Lv. 1 · 0 XP</span>
            <button type="button" class="atlas-guide-btn me-guide-btn" id="me-nara-guide" aria-label="Buka Panduan Nara untuk Meja Ekspedisi"><img src="/landing/media/nara-wave.webp" alt="" width="22" height="22" aria-hidden="true"><span>Panduan Nara</span></button>
          </div>
        </div>
        <div class="me-nara-bar" id="me-nara-bar" aria-live="polite"></div>
        ${!mobile ? `<div class="me-bottom-dock" id="me-bottom-dock" aria-label="Pilih objek 3D di atas meja">
          <button type="button" class="me-dock-card" data-open-archive="journal"><span class="me-dock-kicker">Objek 01 · Buku di kiri</span><strong id="me-dock-journal-title">Catatan Frasa &amp; Jurnal</strong><small id="me-dock-journal-count">0 frasa · 0 catatan</small></button>
          <button type="button" class="me-dock-card" data-open-archive="map"><span class="me-dock-kicker">Objek 02 · Peta di tengah</span><strong id="me-dock-map-title">Jejak 48 Negara</strong><small id="me-dock-map-count">0 dari 48 negara dijelajahi</small></button>
          <button type="button" class="me-dock-card" data-open-archive="passport"><span class="me-dock-kicker">Objek 03 · Paspor di kanan</span><strong>Paspor &amp; Stempel 3D</strong><small id="me-dock-passport-count">0 stempel terkumpul</small></button>
        </div>` : ''}
        <aside class="me-archive-drawer" id="me-archive-drawer" aria-label="Panel arsip Meja Ekspedisi">
          <header class="me-drawer-head">
            <nav class="me-drawer-tabs" role="tablist" aria-label="Pindah koleksi arsip">
              <button type="button" class="me-tab-btn" role="tab" data-me-tab="journal" aria-selected="false">Buku</button>
              <button type="button" class="me-tab-btn" role="tab" data-me-tab="map" aria-selected="false">Peta 48</button>
              <button type="button" class="me-tab-btn" role="tab" data-me-tab="passport" aria-selected="false">Paspor</button>
            </nav>
            ${!mobile ? `<button type="button" class="me-drawer-close" id="me-close-drawer" aria-label="Tutup panel dan lihat seluruh meja">✕</button>` : ''}
          </header>
          <div class="me-panel-body" id="me-panel-body"></div>
        </aside>
      </div>`;
    shellMounted = true;
    container.querySelector('#me-back-atlas')?.addEventListener('click', () => onNavigateAtlas?.());
    container.querySelector('#me-nara-guide')?.addEventListener('click', () => onStartTour?.());
    container.querySelector('#me-close-drawer')?.addEventListener('click', () => { state.activeTab = null; state.stampNotice = ''; updateUI(); });
    container.querySelector('#me-country-select')?.addEventListener('change', event => setFocusCountry(event.target.value || null));
    container.querySelectorAll('[data-quick-desk]').forEach(btn => btn.addEventListener('click', () => setFocusCountry(btn.dataset.quickDesk || null)));
    container.querySelectorAll('[data-open-archive]').forEach(btn => btn.addEventListener('click', () => openTab(btn.dataset.openArchive)));
    container.querySelectorAll('[data-me-tab]').forEach(btn => btn.addEventListener('click', () => openTab(btn.dataset.meTab)));
    bindDeskCanvasEvents(container.querySelector('#me-desk-canvas'));

    const stageHost = container.querySelector('#me-desk-stage');
    if (stageHost) {
      if (resizeObserver) resizeObserver.disconnect();
      resizeObserver = new ResizeObserver(() => {
        if (deskView3D && !container.closest('[hidden]')) {
          deskView3D.resize();
          sync3DCameraOnly();
        }
      });
      resizeObserver.observe(stageHost);
    }
  }

  function openTab(tab) {
    if (!['journal', 'map', 'passport'].includes(tab)) return;
    state.activeTab = tab;
    state.stampNotice = '';
    if (!shellMounted) mountShell();
    updateUI();
  }

  function openOverview() {
    state.activeTab = isMobile?.() ? 'journal' : null;
    state.stampNotice = '';
    render();
  }

  function render({ forceRemount = false } = {}) {
    if (!container) return;
    const mobile = Boolean(isMobile?.());
    const mountedMobile = container.querySelector('.me-studio')?.classList.contains('is-mobile');
    const selectedFromAtlas = getSelectedCountryId?.() || null;
    if (selectedFromAtlas && selectedFromAtlas !== state.lastAutoSyncedId) {
      state.focusCountryId = selectedFromAtlas;
      state.lastAutoSyncedId = selectedFromAtlas;
      state.naraMood = 'wave';
    }
    if (!shellMounted || forceRemount || mountedMobile !== mobile) {
      destroy3D();
      mountShell();
    }
    if (mobile && !state.activeTab) state.activeTab = 'journal';
    updateUI();
    if (!mobile) requestAnimationFrame(() => void ensure3D());
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && state.activeTab && !isMobile?.()) {
      event.preventDefault();
      state.activeTab = null;
      updateUI();
      return true;
    }
    return false;
  }

  return {
    render,
    openOverview,
    openTab,
    setFocusCountry,
    stop3D,
    destroy3D,
    handleKeydown,
    getCounts: getArchiveCounts,
  };
}
