import { expeditionCountriesById } from './expedition-data.mjs';
import { getPracticedLanguageTopics } from './dashboard-language.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import {
  evaluateCollectorPostcards,
  exportCollectorPosterPng,
  loadOpenedPostcards,
  renderPostcardsTabHtml,
  saveOpenedPostcards,
} from './expedition-collector.mjs';
import {
  buildCountrySelectOptions,
  buildCountryStageStatus,
  buildExpeditionShellHtml,
  buildNaraBannerConfig,
  cameraForArchive,
  clearExpeditionNotes,
  computeRegionRows,
  getCountryPhraseData,
  loadDeskStamps,
  loadPersonalNotes,
  playWoodenStampSfx,
  renderJournalTabHtml,
  renderMapTabHtml,
  renderNaraCompanionHtml,
  renderPassportTabHtml,
  saveDeskStamps,
  savePersonalNotes,
} from './dashboard-expedition-views.mjs';

export { clearExpeditionNotes };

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
  getProgression,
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
    postcardNotice: '',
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

  function getCollectorState(counts) {
    const uid = getUser()?.id;
    const prog = getProgression?.();
    const metrics = {
      visitedCount: counts.visitedCount,
      questStampCount: counts.questStampCount,
      totalStamps: counts.totalStamps,
      completedTopics: counts.langSummary.completedTopics || 0,
      totalXp: prog?.totalXp ?? 0,
      level: prog?.level ?? 1,
      rankId: prog?.rankId || 'bronze',
      rankLabel: prog?.rankLabel || 'Perunggu',
    };
    const postcardState = evaluateCollectorPostcards(metrics, loadOpenedPostcards(uid));
    return { metrics, postcardState };
  }

  function build3DThemePayload() {
    const user = getUser?.() || { name: 'Penjelajah' };
    const catalog = getCatalog?.() || [];
    const catalogById = new Map(catalog.map(c => [c.id, c]));
    const snap = getActivitySnapshot?.() || { journey: { stamps: [] } };
    const counts = getArchiveCounts();
    const { metrics, postcardState } = getCollectorState(counts);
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
        rankId: metrics.rankId,
        rankLabel: metrics.rankLabel,
        unlockedPostcards: postcardState.unlockedCount,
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
      rankId: metrics.rankId,
      rankLabel: metrics.rankLabel,
      unlockedPostcards: postcardState.unlockedCount,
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
    const lighting = 'day';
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
          cinema: false,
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

  function resolveFocusContext(counts) {
    const cid = state.focusCountryId;
    if (!cid) return null;
    const catalog = getCatalog?.() || [];
    const cat = catalog.find(c => c.id === cid) || { id: cid, name: expeditionCountriesById.get(cid)?.name || cid, region: 'Asia' };
    const phrase = getCountryPhraseData(cid, getDossier?.(cid), expeditionCountriesById.get(cid));
    const visitedSet = new Set([...(getVisitedIds?.() || []), ...(getQuestConqueredIds?.() || []), ...counts.deskStampIds]);
    const savedSet = new Set(getSavedPhraseIds?.() || []);
    const conqueredSet = new Set(getQuestConqueredIds?.() || []);
    const deskStampSet = new Set(counts.deskStampIds);
    const practicedSet = new Set(getPracticedLanguageTopics(getUser()?.id).map(p => p.country.id));
    const stages = buildCountryStageStatus({ cid, visitedSet, savedSet, conqueredSet, deskStampSet, practicedSet });
    return { focusCountry: cat, stages, phrase, isStamped: deskStampSet.has(cid) };
  }

  function renderPanelBody() {
    const tab = state.activeTab || 'journal';
    const mobile = Boolean(isMobile?.());
    const user = getUser?.() || { name: 'Penjelajah' };
    const snap = getActivitySnapshot?.() || { streak: 0, journey: { level: 1, levelName: 'Perintis Asia', xp: 0, stamps: [] } };
    const counts = getArchiveCounts();
    const focusCtx = resolveFocusContext(counts);
    const catalog = getCatalog?.() || [];
    if (tab === 'journal') {
      return renderJournalTabHtml({ allPhrases: collectPhrases(), phraseFilter: state.phraseFilter, notes: loadPersonalNotes(user.id), noteDraft: state.noteDraft, focusCtx, mobile });
    }
    if (tab === 'map') {
      const visitedSet = new Set([...(getVisitedIds?.() || []), ...(getQuestConqueredIds?.() || []), ...counts.deskStampIds, ...(snap.journey?.stamps || [])]);
      return renderMapTabHtml({ catalog, visitedSet, conqueredSet: new Set(getQuestConqueredIds?.() || []), counts, focusCtx, mobile });
    }
    if (tab === 'postcards') {
      const { metrics, postcardState } = getCollectorState(counts);
      return renderPostcardsTabHtml({
        postcardState,
        isGoldCollector: metrics.totalStamps >= 10 || metrics.level >= 5,
        focusNotice: state.postcardNotice,
      });
    }
    return renderPassportTabHtml({ user, snap, progression: getProgression?.(), counts, legacy: getLanguageLegacyProgress?.() || {}, catalogById: new Map(catalog.map(c => [c.id, c])), focusCtx, stampNotice: state.stampNotice });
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
    const prog = getProgression?.();
    const { metrics, postcardState } = getCollectorState(counts);
    const totalXp = prog?.totalXp ?? ((snap.journey?.xp || 0) + (typeof getQuestBonusXp === 'function' ? Number(getQuestBonusXp() || 0) : 0) + (counts.langSummary.totalXp || 0));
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
      const active = (btn.dataset.quickDesk || null) === state.focusCountryId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const setText = (sel, text) => { const el = container.querySelector(sel); if (el) el.textContent = text; };
    setText('#me-title-sub', focusCtx ? `${focusCtx.focusCountry.name} (${focusCtx.focusCountry.id})` : 'Semua 48 Asia');
    setText('#me-badge-journal', focusCtx ? focusCtx.phrase.script : `${counts.journalTotal} item`);
    setText('#me-badge-map', focusCtx ? focusCtx.focusCountry.name : `${counts.visitedCount}/48`);
    setText('#me-badge-passport', focusCtx ? (focusCtx.isStamped ? '✓ Tercap' : 'Siap dicap') : `${counts.totalStamps} cap`);
    setText('#me-dock-journal-title', focusCtx ? `Buku ${focusCtx.focusCountry.name}` : 'Catatan Frasa & Jurnal');
    setText('#me-dock-journal-count', focusCtx ? (focusCtx.phrase.reading || focusCtx.phrase.script) : `${counts.phraseCount} frasa · ${counts.noteCount} catatan`);
    setText('#me-dock-map-title', focusCtx ? `Peta ${focusCtx.focusCountry.name}` : 'Jejak 48 Negara');
    setText('#me-dock-map-count', focusCtx ? `${focusCtx.stages.filter(s => s.done).length}/4 tahap selesai` : `${counts.visitedCount} dari 48 negara dijelajahi`);
    setText('#me-dock-passport-count', `${counts.totalStamps} stempel · ${metrics.rankLabel}`);
    setText('#me-dock-postcard-count', `${postcardState.unlockedCount}/${postcardState.totalCount} terbuka`);
    setText('#me-top-summary', `Markas Kolektor · ${metrics.rankLabel} · Lv. ${prog?.level ?? (snap.journey?.level || 1)} · ${totalXp} XP`);
    const naraHost = container.querySelector('#me-nara-bar');
    if (naraHost) {
      naraHost.innerHTML = renderNaraCompanionHtml(buildNaraBannerConfig({ focusCtx, naraMood: state.naraMood, stampNotice: state.stampNotice, mobile }));
      naraHost.querySelector('#me-nara-stamp-now')?.addEventListener('click', () => stampCurrentCountry());
      naraHost.querySelector('#me-nara-random-country')?.addEventListener('click', () => {
        const pool = catalog.length ? catalog.map(c => c.id) : Object.keys(ASIA_FACTS);
        const candidates = pool.filter(id => id !== state.focusCountryId);
        setFocusCountry(candidates[Math.floor(Math.random() * candidates.length)] || 'THA');
      });
    }
    const activeTab = state.activeTab || (mobile ? 'journal' : null);
    container.querySelectorAll('[data-me-tab]').forEach(btn => {
      const isAct = btn.dataset.meTab === activeTab;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });
    const panelBody = container.querySelector('#me-panel-body');
    if (panelBody && (state.activeTab || mobile)) { panelBody.innerHTML = renderPanelBody(); bindPanelEvents(panelBody); }
    sync3DTargets();
  }

  function bindPanelEvents(panelBody) {
    panelBody.querySelectorAll('[data-speak-text]').forEach(btn => btn.addEventListener('click', () => speak(btn.dataset.speakText, btn.dataset.speakLang, btn)));
    panelBody.querySelectorAll('[data-phrase-filter]').forEach(btn => btn.addEventListener('click', () => { state.phraseFilter = btn.dataset.phraseFilter; updateUI(); }));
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
    panelBody.querySelectorAll('[data-del-note]').forEach(btn => btn.addEventListener('click', () => {
      const uid = getUser()?.id;
      savePersonalNotes(uid, loadPersonalNotes(uid).filter(n => n.id !== btn.dataset.delNote));
      updateUI();
    }));
    panelBody.querySelectorAll('[data-open-atlas-country]').forEach(btn => btn.addEventListener('click', () => onOpenCountryInAtlas?.(btn.dataset.openAtlasCountry)));
    panelBody.querySelectorAll('[data-focus-desk-country]').forEach(btn => btn.addEventListener('click', () => setFocusCountry(btn.dataset.focusDeskCountry)));
    panelBody.querySelectorAll('[data-open-lang-from-stamp]').forEach(btn => btn.addEventListener('click', () => onOpenLanguage?.(btn.dataset.openLangFromStamp)));
    panelBody.querySelectorAll('[data-open-quest-country]').forEach(btn => btn.addEventListener('click', () => onOpenQuest?.(btn.dataset.openQuestCountry)));
    panelBody.querySelectorAll('[data-open-basics-country]').forEach(btn => btn.addEventListener('click', () => onOpenBasics?.(btn.dataset.openBasicsCountry)));
    panelBody.querySelectorAll('[data-open-postcard]').forEach(btn => btn.addEventListener('click', () => {
      const uid = getUser()?.id;
      const pid = btn.dataset.openPostcard;
      if (!pid) return;
      const opened = loadOpenedPostcards(uid);
      if (!opened.includes(pid)) {
        opened.push(pid);
        saveOpenedPostcards(uid, opened);
      }
      state.postcardNotice = 'Segel kartu pos rahasia terbuka dan tersimpan di Markas Kolektor.';
      playWoodenStampSfx();
      updateUI();
    }));
    panelBody.querySelector('#me-export-poster-btn')?.addEventListener('click', () => {
      const counts = getArchiveCounts();
      const { metrics, postcardState } = getCollectorState(counts);
      const prog = getProgression?.();
      const user = getUser?.() || { name: 'Penjelajah' };
      const visited = [...new Set([...(getVisitedIds?.() || []), ...(getQuestConqueredIds?.() || []), ...counts.deskStampIds])];
      exportCollectorPosterPng({
        explorerName: user.name || 'Penjelajah',
        rankLabel: metrics.rankLabel,
        level: metrics.level,
        levelName: prog?.levelName || 'Awal Ekspedisi',
        totalXp: metrics.totalXp,
        visitedCount: counts.visitedCount,
        totalStamps: counts.totalStamps,
        unlockedPostcards: postcardState.unlockedCount,
        totalPostcards: postcardState.totalCount,
        countryIds: visited,
      });
      state.postcardNotice = 'Poster Perjalanan Kolektor PNG berhasil dibuat dan diunduh.';
      updateUI();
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
      if (hit !== hoveredTarget) { hoveredTarget = hit; canvas.classList.toggle('is-hovering', Boolean(hoveredTarget)); }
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
      pendingPick = null; pointerAim.x = 0; pointerAim.y = 0; hoveredTarget = null;
      canvas.classList.remove('is-hovering');
      sync3DCameraOnly();
    });
    canvas.addEventListener('click', event => {
      if (!deskView3D) return;
      const hit = deskView3D.pickObject(event.clientX, event.clientY);
      if (!hit) return;
      if (hit === 'journal') openTab('journal');
      else if (hit === 'mission') openTab('map');
      else if (hit === 'postcards') openTab('postcards');
      else if (hit === 'passport' || hit === 'stamp') { openTab('passport'); if (hit === 'stamp') stampCurrentCountry(); }
    });
  }

  function mountShell() {
    const mobile = Boolean(isMobile?.());
    container.innerHTML = buildExpeditionShellHtml(mobile);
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
        if (deskView3D && !container.closest('[hidden]')) { deskView3D.resize(); sync3DCameraOnly(); }
      });
      resizeObserver.observe(stageHost);
    }
  }

  function openTab(tab) {
    if (!['journal', 'map', 'passport', 'postcards'].includes(tab)) return;
    state.activeTab = tab; state.stampNotice = ''; state.postcardNotice = '';
    if (!shellMounted) mountShell();
    updateUI();
  }

  function openOverview() {
    state.activeTab = isMobile?.() ? 'journal' : null; state.stampNotice = '';
    render();
  }

  function render({ forceRemount = false } = {}) {
    if (!container) return;
    const mobile = Boolean(isMobile?.());
    const mountedMobile = container.querySelector('.me-studio')?.classList.contains('is-mobile');
    const selectedFromAtlas = getSelectedCountryId?.() || null;
    if (selectedFromAtlas && selectedFromAtlas !== state.lastAutoSyncedId) {
      state.focusCountryId = selectedFromAtlas; state.lastAutoSyncedId = selectedFromAtlas; state.naraMood = 'wave';
    }
    if (!shellMounted || forceRemount || mountedMobile !== mobile) { destroy3D(); mountShell(); }
    if (mobile && !state.activeTab) state.activeTab = 'journal';
    updateUI();
    if (!mobile) requestAnimationFrame(() => void ensure3D());
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && state.activeTab && !isMobile?.()) {
      event.preventDefault(); state.activeTab = null; updateUI(); return true;
    }
    return false;
  }

  return { render, openOverview, openTab, setFocusCountry, stop3D, destroy3D, handleKeydown, getCounts: getArchiveCounts };
}
