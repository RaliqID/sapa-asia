import { deskLanguageCatalog, expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import { getCurrentUser, isSafeAvatarUrl, loadUserExpedition, saveUserExpedition, serverLoadProgress, serverSyncProgress, serverVerifySession } from './auth.mjs';
import { setHolidayThemeEnabled } from './holiday-theme.mjs';
import { checkAndStoreLevelUp, collectUserLearningSnapshot, computeXpBreakdown, hydrateLearningSnapshot } from './progression.mjs';
import { watchMobileDevice } from './mobile-guard.mjs';
import { createLearningRooms } from './dashboard-learning.mjs';
import { createDashboardActivity } from './dashboard-activity.mjs';
import { createCountryStarter } from './dashboard-country-starter.mjs';
import { createDashboardJournal } from './dashboard-journal-view.mjs';
import { loadCoachPrefs, saveCoachPrefs } from './dashboard-journal-store.mjs';
import { createDashboardBasics } from './dashboard-basics.mjs';
import { createDashboardQuest, getQuestBonusXp, getQuestConqueredIds, resetQuestState } from './dashboard-quest.mjs';
import { readQuestStore } from './quest-data.mjs';
import { createDashboardMinigame } from './dashboard-minigame.mjs';
import { getMinigameBonusXp, getMinigameSummary, loadMinigameState, resetMinigameState } from './minigames/mg-storage.mjs';
import { buildSrsDeckCards, getSrsBonusXp, getSrsForecast, getSrsStats } from './srs-deck.mjs';
import { recordLearningEvent } from './nara-context-tracker.mjs';
import { createLanguageRoom, getLanguageTopicXp } from './dashboard-language.mjs';
import { clearExpeditionNotes, createExpeditionArchive } from './dashboard-expedition.mjs';
import { createNaraDashboardTour } from './dashboard-tour.mjs';
import {
  hasCompletedExplorerOnboarding,
  loadExplorerProfile,
  openExplorerOnboarding,
} from './explorer-onboarding.mjs';
import {
  AVATAR_TONES, ensureProgressEntry, firstUnfinishedStage,
  loadExtras, loadUserPrefs, normalizeProgress, saveExtras, saveUserPrefs, speakPhrase,
} from './dashboard-prefs.mjs';
import { preloadAudioManifest, setAudioActivityListener } from './audio-player.mjs';
import { soundEngine } from './sound-engine.mjs';
import { initI18n } from './i18n.mjs';
import { createProfileDrawer } from './dashboard-profile-drawer.mjs';
import { createReportDialog } from './dashboard-report.mjs';
import { createInspectorController } from './dashboard-inspector.mjs';
import {
  JOURNEY_VIEWS, bindAtlasPointerEvents, bindGlobalKeyboardShortcuts, bindGlobalSearch,
  collectDomRefs, createInitialState, createWorkspaceMenuController, parseCatalogCountries,
  readWorkspaceRoute, renderDashboardStatsChrome,
} from './dashboard-shell-helpers.mjs';
import { createAtlasManager, createViewController } from './dashboard-navigation.mjs';

function syncIdentityChrome(dom, user, prefs) {
  const displayName = user.name || 'Penjelajah';
  const tone = AVATAR_TONES[prefs.avatarTone] || AVATAR_TONES.brass;
  const initial = displayName.trim().charAt(0).toUpperCase() || 'N';
  const avatarUrl = isSafeAvatarUrl(user.avatar) ? user.avatar : '';
  for (const el of [dom.userName, dom.sidebarUserName]) if (el) el.textContent = displayName;
  for (const el of [dom.userAvatar, dom.sidebarUserAvatar]) {
    if (!el) continue;
    el.style.background = tone.bg;
    el.style.color = tone.ink;
    if (avatarUrl) {
      const img = document.createElement('img');
      img.src = avatarUrl;
      img.alt = '';
      img.className = 'chrome-avatar-img';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => { el.textContent = initial; };
      el.replaceChildren(img);
    } else {
      el.textContent = initial;
    }
  }
  return displayName;
}

function applyDashboardThemeDom(prefs, theme, persistPrefs, { persist = true } = {}) {
  const nextTheme = theme === 'dark' ? 'dark' : 'light';
  prefs.theme = nextTheme;
  const root = document.documentElement;
  root.setAttribute('data-theme-switching', '1');
  if (nextTheme === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
  void root.offsetHeight;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    root.removeAttribute('data-theme-switching');
  }));
  if (persist) persistPrefs();
}

function pickRandomCountry(state, extras, excludeId = '') {
  const pool = state.catalog.length
    ? state.catalog.map(c => c.id).filter(id => ASIA_FACTS[id])
    : Object.keys(ASIA_FACTS);
  if (!pool.length) return 'JPN';
  let candidates = pool.filter(id => id !== excludeId);
  const unvisited = candidates.filter(id => !extras.visitedCountries.includes(id));
  if (unvisited.length) candidates = unvisited;
  if (!candidates.length) candidates = pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

async function loadDashboardCatalog({ dom, state, atlas, sub, renderGlobalSearch, writeWorkspaceRoute }) {
  state.catalogStatus = 'loading';
  const profileIndex = fetch('/landing/profile/index.json').then(r => (r.ok ? r.json() : null)).catch(() => null);
  try {
    const response = await fetch('/assets/geo/country-catalog.json');
    if (!response.ok) throw new Error('Katalog negara tidak tersedia');
    const data = await response.json();
    const countries = Array.isArray(data.countries) ? data.countries : [];
    const valid = parseCatalogCountries(countries);
    if (!valid.size) throw new Error('Katalog negara kosong');
    state.catalog = [...valid.values()];
    state.catalogStatus = valid.size === 48 && countries.length === valid.size ? 'ready' : 'partial';
  } catch {
    state.catalog = Object.keys(ASIA_FACTS).map(id => ({ id, name: id, region: 'Asia' }));
    state.catalogStatus = state.catalog.length ? 'partial' : 'error';
  }
  const previouslyAvailable = state.catalogById.has(state.selectedMapId);
  state.catalogById = new Map(state.catalog.map(c => [c.id, c]));
  if (previouslyAvailable && state.selectedMapId && !state.catalogById.has(state.selectedMapId)) {
    state.selectedMapId = null;
    writeWorkspaceRoute('replaceState');
    atlas.getWorld3D()?.setActiveCountry(null);
    atlas.getWorld3D()?.focusCountry(null);
  }
  if (dom.globalSearchInput && document.activeElement === dom.globalSearchInput) renderGlobalSearch();
  atlas.getAtlas2D()?.resize();
  if (!dom.appShell.hidden) {
    if (state.view === 'atlas') { atlas.renderAtlasHud(); void sub.inspector.renderAtlasInspector(); }
    else if (state.view === 'desk') sub.languageRoom.render();
    else if (state.view === 'quest') sub.questController.render();
    else if (state.view === 'expedition') sub.expeditionArchive.render();
    else if (state.view === 'discover') void sub.starter.open(state.selectedMapId);
    else if (state.view === 'basics') void sub.basics.open(state.selectedMapId);
    else if (state.view === 'calendar') sub.journal.renderCalendar();
    else if (state.view === 'coach') sub.rooms.render('coach');
  }
  const index = await profileIndex;
  if (Array.isArray(index?.completeIds)) {
    state.completeIds = new Set(index.completeIds);
    if (state.view === 'atlas' && !dom.appShell.hidden) atlas.renderAtlasHud();
  }
}

function buildCoachTelemetry({ state, extras, activity, getUser, getProgression, getSub }) {
  const uid = getUser().id;
  const snap = activity.snapshot();
  const s = getSub();
  const lang = s?.languageRoom?.getSummary?.() || { completedTopics: 0, totalTopics: 36 };
  const srs = getSrsStats(uid);
  const island = getMinigameSummary(uid);
  const prog = getProgression?.() || { level: 1, levelName: 'Awal Ekspedisi', totalXp: 0 };
  const qStore = readQuestStore(uid);
  const questAccuracyPct = qStore.totalAnswered > 0 ? Math.round((qStore.totalCorrect / qStore.totalAnswered) * 100) : 0;
  const srsDuePreview = buildSrsDeckCards(uid, state.catalog)
    .filter(c => c.due)
    .slice(0, 4)
    .map(c => `${c.countryName}: ${c.reading || c.script} (${c.meaning})`);
  const visited = new Set([...(extras.visitedCountries || []), ...(snap.journey?.stamps || [])]);
  return {
    countryId: state.selectedMapId || state.countryId || 'IDN',
    level: prog.level || 1,
    levelName: prog.levelName || 'Awal Ekspedisi',
    totalXp: prog.totalXp || 0,
    exploredCount: visited.size,
    completedTopics: lang.completedTopics || 0,
    totalTopics: lang.totalTopics || 36,
    srsDue: srs.dueCount || 0,
    srsMastered: srs.masteredCount || 0,
    srsDuePreview,
    questConqueredCount: getQuestConqueredIds(uid).length,
    questAccuracyPct,
    litLanterns: island.litCount || 0,
    foundArtifacts: island.artifactCount || 0,
    deskStamps: s?.expeditionArchive?.getCounts?.().totalStamps || 0,
  };
}

function getCountryRegionPeers(state, id) {
  const current = state.catalogById.get(id);
  if (!current) return [];
  const neighborIds = (ASIA_FACTS[id]?.neighbors || []).filter(nid => nid !== id && state.catalogById.has(nid));
  const sameRegion = state.catalog.filter(c => c.region === current.region && c.id !== id && !neighborIds.includes(c.id)).map(c => c.id);
  return [...neighborIds, ...sameRegion].slice(0, 4).map(pid => state.catalogById.get(pid)).filter(Boolean);
}

function createSecondaryLearningRooms(ctx) {
  const { dom, state, prefs, extras, activity, atlas, inspector, getUser, currentCountry, speak, recordLesson, persistPrefs, setView, selectMapCountry, openQuestCountry, getSub } = ctx;
  const openRegionInAtlas = reg => {
    state.activeRegion = reg; state.regionListOpen = true;
    setView('atlas', { focus: false });
    atlas.getWorld3D()?.setRegion?.(reg); atlas.getAtlas2D()?.setRegion?.(reg); atlas.renderAtlasHud();
  };
  const openSrsDeck = () => { setView('desk', { focus: true }); getSub()?.languageRoom?.openSrsDeck?.(); };
  const journal = createDashboardJournal({
    calendar: document.getElementById('dashboard-calendar'),
    getUserId: () => getUser().id, getActivity: activity.snapshot,
    getCountryById: id => state.catalogById.get(id), getCatalog: () => state.catalog,
    getVisitedIds: () => extras.visitedCountries || [],
    getDailyXpGoal: () => prefs.dailyXpGoal || 100,
    onSetDailyXpGoal: val => { prefs.dailyXpGoal = val; persistPrefs(); },
    getSrsForecast: () => getSrsForecast(getUser().id, { catalog: state.catalog }),
    open: (view, cid) => (
      view === 'atlas' && cid ? void selectMapCountry(cid)
        : view === 'desk' && cid && deskLanguageCatalog.some(l => l.id === cid) ? setView('desk', { countryId: cid, focus: true })
          : view === 'quest' && cid ? openQuestCountry(cid) : setView(view, { focus: true })
    ),
    openCountry: id => void selectMapCountry(id), openRegion: openRegionInAtlas, openSrs: openSrsDeck,
  });
  const starter = createCountryStarter({
    container: document.getElementById('dashboard-starter'), getCountries: () => state.catalog, getCard: inspector.getCountryCard,
    onComplete: ({ countryId, stageId, label, correct }) => recordLesson({ countryId, kind: 'atlas', title: label, achievementId: correct ? stageId : undefined }),
    onBack: id => void selectMapCountry(state.catalogById.has(id) ? id : null),
  });
  const basics = createDashboardBasics({
    container: document.getElementById('dashboard-basics'), getCountry: id => state.catalogById.get(id),
    getDossier: id => inspector.getCountryDossier(id),
    getRegionPeers: id => getCountryRegionPeers(state, id),
    isGuided: () => prefs.guidance === 'guided',
    goBack: id => setView('atlas', { mapId: state.catalogById.has(id) || state.catalogStatus === 'loading' ? id : null, focus: true, focusReading: true }),
    getActionLabel: id => (expeditionCountriesById.has(id) ? 'Belajar di Ruang Bahasa' : 'Mulai Quest Negara'),
    openDesk: id => (expeditionCountriesById.has(id) ? setView('desk', { countryId: id, focus: true }) : openQuestCountry(id)),
    openCountryBasics: id => setView('basics', { mapId: id, focus: true }),
    speak,
  });
  const rooms = createLearningRooms({
    coach: dom.viewPanels.coach, getUserId: () => getUser().id, getActivity: activity.snapshot,
    getCatalog: () => state.catalog, getVisitedIds: () => extras.visitedCountries || [],
    openView: target => setView(target || 'desk', { focus: true }),
    openRegion: openRegionInAtlas, openCountry: id => void selectMapCountry(id),
    openBasics: id => setView('basics', { mapId: id, focus: true }), openSrs: openSrsDeck,
    openCalendar: () => setView('calendar', { focus: true }),
    onCountryChange: cid => {
      state.selectedMapId = cid;
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'coach'); url.searchParams.set('negara', cid);
      if (url.href !== window.location.href) history.replaceState(history.state, '', url);
    },
    getCoachTelemetry: () => buildCoachTelemetry({ state, extras, activity, getUser, getProgression: ctx.getProgression, getSub }),
    getCountryName: () => state.catalogById.get(state.selectedMapId)?.name || currentCountry()?.name || 'Asia',
  });
  return { journal, starter, basics, rooms };
}

function createStage04Controller({ dom, getUserId, pulau, getPulauSummary }) {
  let mode = 'globe';
  let globe = null;
  let globeLoad = null;
  let active = false;

  const setModeUi = () => {
    if (dom.appShell) dom.appShell.dataset.mgMode = mode;
    dom.minigameModeBar?.querySelectorAll('[data-mg-mode]').forEach(btn => {
      const selected = btn.dataset.mgMode === mode;
      btn.classList.toggle('is-active', selected);
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      btn.tabIndex = selected ? 0 : -1;
    });
    if (dom.minigameGlobeHost) dom.minigameGlobeHost.hidden = mode !== 'globe';
    if (dom.minigamePulauHost) dom.minigamePulauHost.hidden = mode !== 'pulau';
  };

  const renderGlobeLoadError = () => {
    const host = dom.minigameGlobeHost;
    if (!host) return;
    host.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'mg04-mode-error';
    box.setAttribute('role', 'alert');
    const copy = document.createElement('p');
    copy.textContent = 'Minigame gagal dimuat. Periksa berkas lokal lalu coba lagi.';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'mg04-mode-tab';
    retry.textContent = 'Coba lagi';
    retry.addEventListener('click', () => {
      soundEngine.playSfx('click');
      globeLoad = null;
      void ensureGlobe().then(inst => {
        if (inst && active && mode === 'globe') inst.onActivate?.();
      });
    });
    box.append(copy, retry);
    host.appendChild(box);
  };

  const ensureGlobe = () => {
    if (globe) return Promise.resolve(globe);
    if (!globeLoad) {
      globeLoad = import('./globeskip/app.mjs')
        .then(({ mountGlobeSkipArcade }) => {
          if (!dom.minigameGlobeHost) return null;
          globe = mountGlobeSkipArcade(dom.minigameGlobeHost, {
            getUserId,
            onOpenPulau: () => {
              soundEngine.playSfx('click');
              setMode('pulau');
            },
            getPulauSummary: () => (typeof getPulauSummary === 'function' ? getPulauSummary() : { litLanterns: 0, totalLanterns: 10, foundArtifacts: 0, totalArtifacts: 15 }),
          });
          return globe;
        })
        .catch(() => {
          globeLoad = null;
          renderGlobeLoadError();
          return null;
        });
    }
    return globeLoad;
  };

  const setMode = (next) => {
    const resolved = next === 'pulau' ? 'pulau' : 'globe';
    if (resolved === mode) return;
    if (mode === 'pulau') pulau.destroy3D();
    else globe?.onDeactivate?.();
    mode = resolved;
    setModeUi();
    if (!active) return;
    if (mode === 'globe') {
      void ensureGlobe().then(inst => {
        if (!inst || !active || mode !== 'globe') return;
        inst.onActivate?.();
        requestAnimationFrame(() => { if (active && mode === 'globe') inst.onSettled?.(); });
      });
    } else {
      pulau.render();
    }
  };

  const onModeBarClick = (event) => {
    const tab = event.target.closest?.('[data-mg-mode]');
    if (!tab) return;
    soundEngine.playSfx('click');
    setMode(tab.dataset.mgMode);
  };

  const onModeBarKeyDown = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...(dom.minigameModeBar?.querySelectorAll('[data-mg-mode]') ?? [])];
    if (!tabs.length) return;
    const current = tabs.findIndex(tab => tab.dataset.mgMode === mode);
    let nextIndex = current < 0 ? 0 : current;
    if (event.key === 'ArrowRight') nextIndex = (current + 1 + tabs.length) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    event.preventDefault();
    const tab = tabs[nextIndex];
    soundEngine.playSfx('click');
    setMode(tab.dataset.mgMode);
    tab.focus({ preventScroll: true });
  };

  dom.minigameModeBar?.addEventListener('click', onModeBarClick);
  dom.minigameModeBar?.addEventListener('keydown', onModeBarKeyDown);
  setModeUi();

  return {
    enter() {
      const wasActive = active;
      active = true;
      setModeUi();
      if (mode === 'pulau') {
        pulau.render();
        return;
      }
      void ensureGlobe().then(inst => {
        if (!inst || !active || mode !== 'globe') return;
        if (!wasActive) inst.onActivate?.();
      });
    },
    leave() {
      active = false;
      if (mode === 'pulau') {
        pulau.destroy3D();
        mode = 'globe';
        setModeUi();
      }
      globe?.onDeactivate?.();
    },
    setMode,
    getMode: () => mode,
  };
}

function createQuestAndMinigame({ dom, state, getUser, atlas, recordLesson, renderTopStats, getProfileDrawer, setView, selectMapCountry, writeWorkspaceRoute, onAskNara }) {
  let questController = null;
  questController = createDashboardQuest({
    root: dom.viewPanels.quest, getUserId: () => getUser().id, getCatalog: () => state.catalog,
    getSelectedCountryId: () => state.selectedMapId || state.countryId || null, speak: state.speakRef,
    onCountryChange(countryId) {
      if (!countryId) return;
      state.selectedMapId = countryId;
      writeWorkspaceRoute?.('replaceState');
    },
    onXpEarned({ countryId: questCountryId, missionId, title, conquered }) {
      recordLesson({ kind: 'quest', id: `quest-${missionId}`, countryId: questCountryId || state.selectedMapId || state.countryId || 'JPN', title: `Quest · ${title}` });
      if (Array.isArray(conquered)) atlas.setConqueredCountries(conquered);
      renderTopStats();
      if (state.profileOpen) getProfileDrawer()?.render();
    },
    onOpenCountryInAtlas(countryId) { setView('atlas', { focus: false }); atlas.setConqueredCountries(getQuestConqueredIds(getUser().id)); void selectMapCountry(countryId); },
    onOpenBasics: id => setView('basics', { mapId: id, focus: true }),
    onOpenDesk: () => setView('desk', { focus: true }),
    onStartTour: () => state.naraTourRef?.startQuestTour(),
    onAskNara,
  });
  const minigameController = createDashboardMinigame({
    root: dom.minigamePulauHost, getUserId: () => getUser().id, getCatalog: () => state.catalog, speak: state.speakRef,
    onExit() {
      if (state.stage04Ref?.getMode?.() === 'pulau') {
        state.stage04Ref.setMode('globe');
        return;
      }
      const target = state.returnFromMinigame && state.returnFromMinigame !== 'minigame' ? state.returnFromMinigame : 'atlas';
      setView(target, { focus: true });
    },
    onSwitchToGlobe() {
      state.stage04Ref?.setMode?.('globe');
    },
    onXpEarned({ gameKey, title }) {
      recordLesson({ kind: 'game', id: `minigame-${gameKey}-${Date.now()}`, countryId: state.selectedMapId || state.countryId || 'JPN', title: `Pulau 3D · ${title}` });
      renderTopStats();
      if (state.profileOpen) getProfileDrawer()?.render();
    },
  });
  return { questController, minigameController };
}

function createDashboardSubsystems(ctx) {
  const { dom, state, prefs, progress, extras, motion, inlineAtlas, activity, atlas, getUser, speak, recordLesson, persistProgress, renderTopStats, getProfileDrawer, getMenuCtrl, setView, selectMapCountry, openDiscover, writeWorkspaceRoute } = ctx;
  state.speakRef = speak;
  let qm = null;
  let naraTour = null;
  const openQuestCountry = countryId => {
    if (countryId) state.selectedMapId = countryId;
    setView('quest', { mapId: countryId, focus: true });
    qm?.questController?.openCountry(countryId);
  };
  const getSavedPhraseIds = () => {
    const set = new Set(extras.savedPhrases);
    for (const c of expeditionCountries) if (progress[c.id]?.journal) set.add(c.id);
    return [...set].filter(id => id in ASIA_FACTS || expeditionCountriesById.has(id));
  };
  const onAskNara = countryId => {
    const uid = getUser().id;
    const current = loadCoachPrefs(uid);
    saveCoachPrefs(uid, { ...current, countryId });
    state.selectedMapId = countryId;
    setView('coach', { focus: true });
  };
  const inspector = createInspectorController({
    atlasInspector: dom.atlasInspector, globalSearchInput: dom.globalSearchInput, inlineAtlas, motion,
    state, prefs, progress, extras, getWorld3D: atlas.getWorld3D,
    isConquered: id => getQuestConqueredIds(getUser().id).includes(id),
    persistExtras: ctx.persistExtras, renderTopStats, selectMapCountry, setView, openDiscover, openQuestCountry, onAskNara, speak,
    onSheetChange: sheet => atlas.syncAtlas2DInsets?.(sheet),
  });
  const languageRoom = createLanguageRoom({
    container: dom.ruangBahasaRoot, getUser, getPrefs: () => prefs, isMobile: atlas.isMobile, speak, recordLesson,
    getCatalog: () => state.catalog, getSavedPhraseIds,
    syncLegacyProgress(legacyMap) { for (const [cid, val] of Object.entries(legacyMap)) if (progress[cid]) Object.assign(progress[cid], val); persistProgress(); },
    onNavigateAtlas: () => setView('atlas', { focus: true }),
    onOpenCountryInAtlas: id => { setView('atlas', { focus: false }); void selectMapCountry(id); },
    onOpenBasics: id => setView('basics', { mapId: id, focus: true }),
    onOpenQuest: id => openQuestCountry(id),
    onAskNara,
    onStartTour: () => naraTour?.startDeskTour({ force: true }),
    onStatsChange: renderTopStats,
  });
  const expeditionArchive = createExpeditionArchive({
    container: dom.mejaEkspedisiRoot, getUser, getCatalog: () => state.catalog,
    getSelectedCountryId: () => state.selectedMapId || null, getVisitedIds: () => extras.visitedCountries || [],
    getSavedPhraseIds, getDossier: id => inspector.dossierCache.get(id) || null,
    getQuestConqueredIds: () => getQuestConqueredIds(getUser().id), getQuestBonusXp: () => getQuestBonusXp(getUser().id),
    getActivitySnapshot: () => activity.snapshot(), getLanguageSummary: () => languageRoom.getSummary(),
    getLanguageLegacyProgress: () => languageRoom.getLegacySummary(), getProgression: ctx.getProgression, isMobile: atlas.isMobile, speak,
    onNavigateAtlas: () => setView('atlas', { focus: true }),
    onOpenCountryInAtlas: id => { setView('atlas', { focus: false }); void selectMapCountry(id); },
    onOpenLanguage: id => setView('desk', id && expeditionCountriesById.has(id) ? { countryId: id, focus: true } : { focus: true }),
    onOpenQuest: id => (id ? openQuestCountry(id) : setView('quest', { focus: true })),
    onOpenBasics: id => setView('basics', { mapId: id, focus: true }),
    onStatsChange: renderTopStats, onStartTour: () => naraTour?.startExpeditionTour(), recordLesson,
  });
  let secondary = null;
  const openCoachWithContext = (countryId, prefillGoal = '') => {
    const cid = /^[A-Z]{3}$/.test(countryId || '') ? countryId : (state.selectedMapId || state.countryId || 'IDN');
    saveCoachPrefs(getUser().id, { ...loadCoachPrefs(getUser().id), countryId: cid });
    state.selectedMapId = cid;
    secondary?.rooms?.setPendingPrompt?.(cid, prefillGoal);
    setView('coach', { mapId: cid, focus: true });
  };
  qm = createQuestAndMinigame({
    dom, state, getUser, atlas, recordLesson, renderTopStats, getProfileDrawer, setView, selectMapCountry, writeWorkspaceRoute,
    onAskNara: openCoachWithContext,
  });
  const stage04Controller = createStage04Controller({
    dom,
    getUserId: () => getUser().id,
    pulau: qm.minigameController,
    getPulauSummary: () => getMinigameSummary(getUser().id),
  });
  state.stage04Ref = stage04Controller;
  secondary = createSecondaryLearningRooms({ ...ctx, inspector, openQuestCountry, getSub: () => ({ languageRoom, expeditionArchive }) });
  naraTour = createNaraDashboardTour({
    getUserId: () => getUser().id,
    isMobile: atlas.isMobile,
    ensureAtlasView: () => { if (state.view !== 'atlas') setView('atlas', { fromHistory: true }); },
    ensureDeskOverview: () => { if (state.view !== 'desk') setView('desk', { fromHistory: true }); if (languageRoom.getPhase() !== 'lobby') languageRoom.openLobby(); },
    ensureExpeditionOverview: () => { if (state.view !== 'expedition') setView('expedition', { fromHistory: true }); expeditionArchive.openOverview(); },
    ensureQuestLobby: () => { if (state.view !== 'quest') setView('quest', { fromHistory: true }); qm.questController?.ensureLobby?.(); },
    openSidebarForTour: () => getMenuCtrl()?.openSidebarForTour(),
    closeSidebarForTour: () => getMenuCtrl()?.closeSidebarForTour(),
  });
  state.naraTourRef = naraTour;
  const stopDeskLoop = () => { languageRoom.stopAmbient3D?.(); expeditionArchive.stop3D?.(); qm.minigameController.stop3D?.(); };
  return { inspector, languageRoom, expeditionArchive, questController: qm.questController, minigameController: qm.minigameController, stage04Controller, ...secondary, naraTour, stopDeskLoop };
}

function wireDashboardGlobalControls({ dom, state, prefs, extras, motion, atlas, sub, profileDrawer, menuCtrl, selectMapCountry, setView }) {
  dom.topbarNaraGuide?.addEventListener('click', () => sub.naraTour.start({ force: true }));
  dom.atlasSurpriseBtn?.addEventListener('click', () => { const id = pickRandomCountry(state, extras, state.selectedMapId || state.spotlightId || ''); state.spotlightId = id; void selectMapCountry(id); });
  dom.atlasResetZoom?.addEventListener('click', () => {
    if (atlas.isMobile()) atlas.getAtlas2D()?.resetView(); else atlas.getWorld3D()?.resetOrbit(false);
    if (state.selectedMapId) void selectMapCountry(null); else atlas.renderAtlasHud();
  });
  dom.atlas2DZoomIn?.addEventListener('click', () => atlas.getAtlas2D()?.zoomIn());
  dom.atlas2DZoomOut?.addEventListener('click', () => atlas.getAtlas2D()?.zoomOut());
  dom.atlas2DReset?.addEventListener('click', () => { atlas.getAtlas2D()?.resetView(); if (state.selectedMapId) void selectMapCountry(null); else atlas.renderAtlasHud(); });

  window.__sapaSelectCountry = id => void selectMapCountry(id);
  window.__sapaProjectSanta3D = () => atlas.getWorld3D()?.projectHolidaySanta?.() ?? null;
  window.__sapaStartNaraTour = () => sub.naraTour.start({ force: true });
  window.__sapaStartDeskTour = () => sub.naraTour.startDeskTour({ force: true });
  window.__sapaStartExpeditionTour = () => sub.naraTour.startExpeditionTour();
  window.__sapaStartQuestTour = () => sub.naraTour.startQuestTour();
  window.__sapaMinigameState = () => sub.minigameController?.getState?.() ?? null;
  window.__sapaStage04Mode = () => sub.stage04Controller?.getMode?.() ?? 'globe';

  watchMobileDevice(() => {
    atlas.syncMobile2DChrome();
    if (state.view === 'atlas') void atlas.ensureAtlas3D();
    else if (state.view === 'desk') sub.languageRoom.render();
    else if (state.view === 'expedition') sub.expeditionArchive.render();
    atlas.renderAtlasHud();
    if (state.profileOpen) profileDrawer.render();
  });
  window.addEventListener('popstate', () => {
    const route = readWorkspaceRoute(dom.viewPanels, prefs.defaultTab);
    menuCtrl.closeWorkspaceMenu({ immediate: true });
    setView(route.view, { ...route, fromHistory: true, focus: true });
  });
  motion.addEventListener('change', () => { if (state.view === 'desk') sub.languageRoom.render(); });
}

function handleDashboardReset({ userId, state, atlas, sub, activity, renderTopStats }) {
  resetQuestState(userId);
  resetMinigameState(userId);
  clearExpeditionNotes(userId);
  activity?.clear?.();
  try { localStorage.removeItem(`sapa-asia.srs.v1.${userId}`); localStorage.removeItem(`sapa-asia.level-seen.v1.${userId}`); } catch { /* ignore */ }
  void serverSyncProgress({ reset: true });
  sub.languageRoom.resetAll();
  sub.rooms.reset?.();
  atlas.setConqueredCountries([]);
  renderTopStats();
  if (state.view === 'atlas') { atlas.renderAtlasHud(); void sub.inspector.renderAtlasInspector(); }
  else if (state.view === 'desk') sub.languageRoom.openLobby();
  else if (state.view === 'expedition') sub.expeditionArchive.openOverview();
  else if (state.view === 'calendar') sub.journal.renderCalendar();
  else if (state.view === 'quest') sub.questController.render();
  else sub.rooms.render(state.view);
}

function collectPassportMetrics({ getUser, state, extras, activity, sub }) {
  const userId = getUser().id;
  const snap = activity.snapshot();
  const visited = new Set([...(extras.visitedCountries || []), ...(snap.journey?.stamps || [])]);
  const regionsExplored = new Set(state.catalog.filter(c => visited.has(c.id)).map(c => c.region)).size;
  const lang = sub.languageRoom.getSummary();
  const island = getMinigameSummary(userId);
  const medals = Object.values(loadMinigameState(userId).medals || {}).filter(m => m !== 'none').length;
  const stampedIds = getQuestConqueredIds(userId);
  const srs = getSrsStats(userId);
  return {
    regionsExplored,
    completedTopics: lang.completedTopics,
    totalTopics: lang.totalTopics,
    languageTopicCounts: lang.perCountryDone || {},
    srsReviews: srs.totalReviews,
    srsMastered: srs.masteredCount,
    srsDue: srs.dueCount,
    srsXp: getSrsBonusXp(userId),
    minigameXp: getMinigameBonusXp(userId),
    questConqueredCount: stampedIds.length,
    litLanterns: island.litCount,
    minigameMedals: medals,
    foundArtifacts: island.artifactCount,
    totalStamps: sub.expeditionArchive.getCounts?.().totalStamps || 0,
    stampedIds,
  };
}

function createExplorerIdentityLauncher({ state, atlas, sub, getUser, getDisplayName, getProfileDrawer, setView }) {
  return ({ offerTourAfter = true } = {}) => {
    const uid = getUser().id;
    openExplorerOnboarding({
      userId: uid,
      userName: getDisplayName(),
      initialProfile: loadExplorerProfile(uid),
      onComplete({ profile, startGuide }) {
        saveCoachPrefs(uid, {
          focus: profile.focus,
          minutes: profile.dailyMinutes,
          countryId: profile.startingCountryId,
        });
        state.activeRegion = profile.startingRegion;
        atlas.getWorld3D()?.setRegion?.(profile.startingRegion);
        atlas.getAtlas2D()?.setRegion?.(profile.startingRegion);
        if (state.profileOpen) getProfileDrawer()?.render();
        if (startGuide) {
          setView('atlas', { focus: false });
          atlas.renderAtlasHud();
          window.setTimeout(() => sub.naraTour.start({ force: true }), 180);
          return;
        }
        if (profile.recommendedView === 'atlas') {
          setView('atlas', { focus: false });
          atlas.renderAtlasHud();
        } else {
          setView(profile.recommendedView, { focus: true });
        }
      },
      onSkip() {
        if (offerTourAfter && state.view === 'atlas') sub.naraTour.scheduleAutoStart(450);
      },
    });
  };
}

function createDashboardProfileWiring({ dom, state, prefs, progress, extras, activity, atlas, sub, getUser, setUser, getDisplayName, setDisplayName, getSyncStatus, persistPrefs, persistProgress, persistExtras, applyTheme, speak, setView, renderTopStats, launchIdentityWizard, openReport }) {
  return createProfileDrawer({
    getPassportMetrics: () => collectPassportMetrics({ getUser, state, extras, activity, sub }),
    getSyncStatus,
    getExplorerProfile: () => loadExplorerProfile(getUser().id),
    editExplorerProfile: () => launchIdentityWizard({ offerTourAfter: false }),
    openReport,
    triggerBtn: dom.profileTriggerBtn, backdrop: dom.profileBackdrop, drawer: dom.profileDrawer,
    drawerHead: dom.profileDrawerHead, drawerBody: dom.profileDrawerBody,
    state, prefs, progress, extras, getUser, setUser, getDisplayName,
    syncUserIdentityChrome: () => setDisplayName(syncIdentityChrome(dom, getUser(), prefs)),
    getActivitySnapshot: () => activity.snapshot(), getQuestSummary: () => sub.questController.getSummary(),
    getLanguageXp: () => getLanguageTopicXp(getUser().id),
    persistPrefs, persistProgress, persistExtras, applyTheme,
    applyGraphicsMode: mode => atlas.setGraphicsMode?.(mode),
    speak, setView,
    startTour: () => sub.naraTour.start({ force: true }),
    onResetDone: () => handleDashboardReset({ userId: getUser().id, state, atlas, sub, activity, renderTopStats }),
    openSrsDeck: () => { setView('desk', { focus: true }); sub.languageRoom.openSrsDeck?.(); },
  });
}

function createWorkspaceRouteWriter({ state }) {
  return method => {
    const url = new URL(window.location.href);
    url.searchParams.set('tab', state.view);
    const cid = JOURNEY_VIEWS.has(state.view) ? state.selectedMapId : state.countryId;
    if (cid) url.searchParams.set('negara', cid); else url.searchParams.delete('negara');
    if (state.view === 'desk') url.searchParams.set('tahap', state.stageId); else url.searchParams.delete('tahap');
    if (url.href !== window.location.href) history[method](history.state, '', url);
  };
}

function wireDashboardInteractions({ dom, state, prefs, extras, motion, atlas, sub, profileDrawer, menuCtrl, selectMapCountry, setView, writeWorkspaceRoute }) {
  bindAtlasPointerEvents({ atlasCanvas: dom.atlasCanvas, atlasInspector: dom.atlasInspector, atlasHoverTip: dom.atlasHoverTip, state, getWorld3D: atlas.getWorld3D, selectMapCountry });
  const renderGlobalSearch = bindGlobalSearch({
    input: dom.globalSearchInput, results: dom.globalSearchResults, state, isMobile: atlas.isMobile,
    selectMapCountry, setView,
    openQuestCountry: id => { setView('quest', { focus: true }); sub.questController?.openCountry?.(id); },
    openSrsDeck: () => { setView('desk', { focus: true }); sub.languageRoom?.openSrsDeck?.(); },
    openSettings: () => profileDrawer?.open?.('prefs'),
  });
  bindGlobalKeyboardShortcuts({ dom, state, prefs, selectMapCountry, closeProfileDrawer: profileDrawer.close, getLanguageRoom: () => sub.languageRoom, getExpeditionArchive: () => sub.expeditionArchive });
  wireDashboardGlobalControls({ dom, state, prefs, extras, motion, atlas, sub, profileDrawer, menuCtrl, selectMapCountry, setView });
  renderTopStatsAfterMount({ dom, state, prefs, atlas, sub, renderGlobalSearch, writeWorkspaceRoute });
}

function renderTopStatsAfterMount({ dom, state, prefs, atlas, sub, renderGlobalSearch, writeWorkspaceRoute }) {
  atlas.syncMobile2DChrome();
  dom.appShell.dataset.guidance = prefs.guidance ?? 'guided'; dom.appShell.hidden = false;
  if (document.activeElement === dom.globalSearchInput) renderGlobalSearch();
  document.fonts?.ready?.then(() => atlas.syncRegionBarThumb(true));
  void loadDashboardCatalog({ dom, state, atlas, sub, renderGlobalSearch, writeWorkspaceRoute });
}

function createProgressSyncBridge({ getUser, state, getProfileDrawer, getProgression }) {
  let syncStatus = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'local';
  let lastSyncedDigest = '', syncTimer = 0, toastTimer = 0, pendingProg = null;
  const computeDigest = (prog, entries) => {
    try {
      const raw = JSON.stringify({ s: prog?.sources || {}, e: entries || {} });
      let h = 2166136261;
      for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
      return `${prog?.totalXp || 0}:${raw.length}:${(h >>> 0).toString(36)}`;
    } catch {
      return `${prog?.totalXp || 0}:err`;
    }
  };
  const updateStatus = next => {
    if (syncStatus === next) return;
    syncStatus = next;
    if (state.profileOpen) getProfileDrawer()?.render();
  };
  const showLevelUpToast = prog => {
    let toast = document.getElementById('level-up-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'level-up-toast';
      toast.className = 'level-up-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.innerHTML = `<span class="level-up-kicker">Naik Level</span><strong>Lv. ${prog.level} · ${prog.levelName}</strong><small>Tier ${prog.rankLabel} · ${prog.totalXp} XP total</small>`;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 4600);
  };
  const scheduleProgressSync = (prog, { force = false } = {}) => {
    if (!prog) return;
    const uid = getUser()?.id;
    const entries = collectUserLearningSnapshot(uid);
    const digest = computeDigest(prog, entries);
    if (!force && digest === lastSyncedDigest) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      pendingProg = prog;
      updateStatus('offline');
      return;
    }
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(async () => {
      updateStatus('syncing');
      try {
        const res = await serverSyncProgress({ sources: prog.sources, learningEntries: entries });
        if (res.ok) {
          pendingProg = null;
          lastSyncedDigest = digest;
          updateStatus('account');
        } else if (res.status === 0 || res.networkError) {
          pendingProg = prog;
          updateStatus('offline');
        } else {
          updateStatus('error');
        }
      } catch {
        pendingProg = prog;
        updateStatus('offline');
      }
    }, 900);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('offline', () => updateStatus('offline'));
    window.addEventListener('online', () => {
      const next = pendingProg || getProgression();
      if (next) scheduleProgressSync(next, { force: true });
    });
  }
  const hydrateFromServer = () => void serverLoadProgress().then(res => {
    if (!res.supported || !res.ok) {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) updateStatus('offline');
      return;
    }
    updateStatus('account');
    const uid = getUser().id;
    const localProg = getProgression();
    const localEntries = collectUserLearningSnapshot(uid);
    const localCount = Object.keys(localEntries || {}).length;
    const remote = res.progress;
    const remoteCount = remote?.learningEntries && typeof remote.learningEntries === 'object' ? Object.keys(remote.learningEntries).length : 0;
    const shouldHydrate = Boolean(
      remote && remote.learningEntries && typeof remote.learningEntries === 'object'
      && (Number(remote.totalXp) > localProg.totalXp || (Number(remote.totalXp) === localProg.totalXp && remoteCount > localCount)),
    );
    if (shouldHydrate) {
      const marker = `sapa-asia.hydrated-once.${uid}`;
      const stamp = `${remote.totalXp}:${remoteCount}:${remote.updatedAt || ''}`;
      let prevMarker = '';
      try { prevMarker = sessionStorage.getItem(marker) || ''; } catch { /* ignore */ }
      if (prevMarker !== stamp && hydrateLearningSnapshot(remote.learningEntries, uid) > 0) {
        try { sessionStorage.setItem(marker, stamp); } catch { /* ignore */ }
        window.location.reload();
        return;
      }
    }
    const localDigest = computeDigest(localProg, localEntries);
    const remoteDigest = remote ? computeDigest(remote, remote.learningEntries || {}) : '';
    if (!remote || localDigest !== remoteDigest) {
      lastSyncedDigest = '';
      scheduleProgressSync(localProg, { force: true });
    } else {
      lastSyncedDigest = localDigest;
    }
  });
  return { getSyncStatus: () => syncStatus, showLevelUpToast, scheduleProgressSync, hydrateFromServer };
}

function scheduleInitialAtlasGuidance({ dom, state, userId, sub, launchIdentityWizard }) {
  const params = new URLSearchParams(window.location.search);
  const isDeepLink = Boolean(params.get('negara') || params.get('tahap') || (params.get('tab') && params.get('tab') !== 'atlas'));
  if (isDeepLink || state.view !== 'atlas') return;
  if (!hasCompletedExplorerOnboarding(userId)) {
    window.setTimeout(() => { if (!dom.appShell.hidden) launchIdentityWizard({ offerTourAfter: true }); }, 380);
  } else {
    sub.naraTour.scheduleAutoStart(700);
  }
}

async function bootDashboard() {
  let user = getCurrentUser();
  if (!user) {
    const initialCheck = await serverVerifySession();
    if (initialCheck.authenticated && initialCheck.user) user = initialCheck.user;
  }
  if (!user) { window.location.replace(`/masuk?reason=auth&next=${encodeURIComponent(window.location.pathname + window.location.search)}`); return; }
  const dom = collectDomRefs();
  if (!dom.appShell || !dom.atlasStage || !dom.atlasCanvas) return;

  let currentUser = { ...user };
  const prefs = loadUserPrefs(currentUser.id);
  let displayName = syncIdentityChrome(dom, currentUser, prefs);
  const progress = normalizeProgress(loadUserExpedition(currentUser.id, expeditionCountries.map(c => c.id)));
  const extras = loadExtras(currentUser.id);
  const activity = createDashboardActivity({ userId: currentUser.id });
  const initialRoute = readWorkspaceRoute(dom.viewPanels, prefs.defaultTab);
  const state = createInitialState(initialRoute, progress);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const inlineAtlas = window.matchMedia('(max-width: 900px)');

  const persistProgress = () => saveUserExpedition(currentUser.id, progress);
  const persistExtras = () => saveExtras(currentUser.id, extras);
  const persistPrefs = () => saveUserPrefs(currentUser.id, prefs);
  const applyTheme = (theme, opts) => applyDashboardThemeDom(prefs, theme, persistPrefs, opts);
  applyTheme(prefs.theme || 'light', { persist: false });
  setHolidayThemeEnabled(true);
  initI18n();
  soundEngine.configure(prefs);
  setAudioActivityListener(active => soundEngine.setDucking(active));
  const audioToggleBtn = document.getElementById('topbar-audio-btn');
  if (audioToggleBtn) {
    const syncAudioBtn = snap => {
      const isEn = document.documentElement?.lang === 'en';
      audioToggleBtn.setAttribute('aria-pressed', snap.bgmEnabled ? 'true' : 'false');
      audioToggleBtn.setAttribute('aria-label', snap.bgmEnabled
        ? (isEn ? 'Mute background music' : 'Matikan musik latar ekspedisi')
        : (isEn ? 'Turn on background music' : 'Nyalakan musik latar ekspedisi'));
      audioToggleBtn.title = snap.bgmEnabled
        ? (isEn ? `Music on: ${snap.trackLabel || 'Standby'} (click to mute)` : `Musik aktif: ${snap.trackLabel || 'Standby'} (klik untuk mematikan)`)
        : (isEn ? 'Turn on background music (auto-ducks during voice clips)' : 'Nyalakan musik latar (auto-pelan saat audio sapaan diputar)');
    };
    soundEngine.onChange(syncAudioBtn);
    audioToggleBtn.addEventListener('click', () => {
      prefs.bgmEnabled = !prefs.bgmEnabled;
      soundEngine.configure({ bgmEnabled: prefs.bgmEnabled, bgmVolume: prefs.bgmVolume });
      soundEngine.setBgmEnabled(prefs.bgmEnabled, { fromGesture: true });
      if (prefs.bgmEnabled) soundEngine.playSfx('chimeSoft');
      persistPrefs();
    });
  }
  const domainSfxSelector = [
    '[data-speak-text]', '[data-listen-opt]', '[data-dialogue-choice]', '[data-add-tile]',
    '[data-remove-tile]', '[data-srs-rate]', '[data-srs-quiz-opt]', '[data-sky-mood]',
    '[data-qt-opt]', '[data-qt-judge]', '[data-qt-geo-opt]', '[data-qt-press-stamp]',
    '[data-pref-sfx]', '[data-pref-bgm]', '#rb-srs-reveal', '#rb-srs-unflip',
    '#rb-build-check', '#rb-download-cert', '#rb-go-summary', '#pref-test-audio',
    '#pref-test-sfx', '#topbar-audio-btn',
  ].join(',');
  document.addEventListener('click', event => {
    const btn = event.target.closest('button, a.nav-link, [role="tab"], [data-nav-view]');
    if (!btn || btn.disabled || btn.closest('#tab-minigame')) return;
    if (btn.matches(domainSfxSelector)) return;
    soundEngine.playSfx('click');
  }, { passive: true });

  const shortcutsDialog = document.getElementById('shortcuts-dialog');
  const openShortcuts = () => {
    if (!shortcutsDialog) return;
    if (dom.workspaceMenu?.open) dom.workspaceMenu.close();
    if (!shortcutsDialog.open) shortcutsDialog.showModal();
  };
  document.getElementById('open-shortcuts-btn')?.addEventListener('click', openShortcuts);
  document.getElementById('shortcuts-dialog-close')?.addEventListener('click', () => shortcutsDialog?.close());
  shortcutsDialog?.addEventListener('click', event => {
    if (event.target === shortcutsDialog) shortcutsDialog.close();
  });
  const reportDialogEl = document.getElementById('report-dialog');
  const reportDialog = createReportDialog({
    dialogEl: reportDialogEl,
    getContextSummary: () => {
      const viewNames = {
        atlas: 'Atlas 3D', desk: 'Ruang Bahasa', quest: 'Quest', minigame: 'Mini Game',
        expedition: 'Meja Ekspedisi', calendar: 'Kalender', coach: 'Tanya Nara',
      };
      const viewLabel = viewNames[state.view] || state.view || 'Dashboard';
      const cid = state.selectedMapId || state.countryId;
      const cname = cid ? (state.catalogById.get(cid)?.name || cid) : '';
      return cname ? `${viewLabel} · ${cname}` : viewLabel;
    },
  });
  const openReport = (initialTab = 'compose') => {
    if (dom.workspaceMenu?.open) dom.workspaceMenu.close();
    reportDialog.open(initialTab);
  };
  document.getElementById('open-report-btn')?.addEventListener('click', () => openReport('compose'));
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return;
    if (event.key === '?') {
      event.preventDefault();
      if (shortcutsDialog?.open) shortcutsDialog.close();
      else openShortcuts();
      return;
    }
    if (/^[1-5]$/.test(event.key) && !shortcutsDialog?.open && !reportDialogEl?.open && !dom.workspaceMenu?.open
      && dom.profileDrawer?.hidden !== false
      && !document.querySelector('.rb-option-card:not(:disabled), .qt-play-card, .rb-srs-stage, .driver-popover')) {
      const stageViews = ['atlas', 'desk', 'quest', 'minigame', 'expedition'];
      const targetView = stageViews[Number(event.key) - 1];
      const stageBtn = document.querySelector(`.topbar-stage-rail [data-nav-view="${targetView}"]`);
      if (stageBtn) {
        event.preventDefault();
        stageBtn.click();
      }
    }
  });
  const speak = (text, lang, btn = null, rateOverride = null) => speakPhrase(text, lang, btn, rateOverride ?? prefs.audioRate);
  void preloadAudioManifest();
  const currentCountry = () => expeditionCountriesById.get(state.countryId) || expeditionCountries[0];

  let sub = null, profileDrawer = null, menuCtrl = null, selectMapCountryRef = null;
  const getProgression = () => computeXpBreakdown({
    atlasXp: activity.snapshot().journey?.xp || 0, languageXp: getLanguageTopicXp(currentUser.id),
    questXp: getQuestBonusXp(currentUser.id), srsXp: getSrsBonusXp(currentUser.id), minigameXp: getMinigameBonusXp(currentUser.id),
  });
  const syncBridge = createProgressSyncBridge({ getUser: () => currentUser, state, getProfileDrawer: () => profileDrawer, getProgression });
  const renderTopStats = () => {
    if (!sub) return;
    const prog = renderDashboardStatsChrome({
      dom, state, extras, currentCountry, activity,
      languageRoom: sub.languageRoom, expeditionArchive: sub.expeditionArchive, questController: sub.questController,
      getQuestBonusXp, getLanguageTopicXp, getMinigameBonusXp, getMinigameSummary, userId: currentUser.id,
    });
    if (prog) {
      if (checkAndStoreLevelUp(currentUser.id, prog.level).leveledUp) {
        soundEngine.playSfx('levelUp');
        syncBridge.showLevelUpToast(prog);
      }
      syncBridge.scheduleProgressSync(prog);
    }
  };
  const recordLesson = event => {
    const r = activity.record(event);
    if (event?.title) {
      recordLearningEvent(currentUser.id, {
        area: event.kind || 'belajar',
        countryId: event.countryId || state.selectedMapId || '',
        label: event.title,
      });
    }
    renderTopStats();
    return r;
  };
  const writeWorkspaceRoute = createWorkspaceRouteWriter({ state });
  const atlas = createAtlasManager({
    dom, state, prefs, motion, getSelectMapCountry: () => selectMapCountryRef,
    getConqueredIds: () => getQuestConqueredIds(currentUser.id), persistPrefs,
    onDestroyDesk3D: () => { sub?.languageRoom?.destroyAmbient3D?.(); sub?.expeditionArchive?.destroy3D?.(); },
  });
  const setView = createViewController({ dom, state, progress, motion, atlas, writeWorkspaceRoute, renderTopStats, getSubsystems: () => sub });
  const selectMapCountry = async countryId => {
    if (countryId) {
      window.__sapaCloseHolidayCard?.();
      const cname = state.catalogById.get(countryId)?.name || countryId;
      recordLearningEvent(currentUser.id, { area: 'atlas', countryId, label: `Membuka ${cname} di Atlas 3D` });
    }
    state.selectedMapId = countryId || null; state.regionListOpen = false;
    if (expeditionCountriesById.has(countryId) && countryId !== state.countryId) {
      state.countryId = countryId; state.stageId = firstUnfinishedStage(ensureProgressEntry(progress, countryId)); state.overview = false;
    }
    if (dom.atlasHoverTip) dom.atlasHoverTip.hidden = true;
    if (state.view !== 'atlas') setView('atlas', { focus: true }); else writeWorkspaceRoute('replaceState');
    atlas.getWorld3D()?.setActiveCountry(state.selectedMapId); atlas.getWorld3D()?.focusCountry(state.selectedMapId);
    atlas.getAtlas2D()?.setActiveCountry(state.selectedMapId); atlas.getAtlas2D()?.focusCountry(state.selectedMapId);
    atlas.renderAtlasHud();
    await sub.inspector.renderAtlasInspector();
  };
  selectMapCountryRef = selectMapCountry;
  sub = createDashboardSubsystems({
    dom, state, prefs, progress, extras, motion, inlineAtlas, activity, atlas,
    getUser: () => currentUser, getDisplayName: () => displayName, getProgression, currentCountry, speak, recordLesson,
    persistProgress, persistExtras, persistPrefs, renderTopStats, getProfileDrawer: () => profileDrawer, getMenuCtrl: () => menuCtrl,
    setView, selectMapCountry, openDiscover: id => setView('discover', { mapId: id, focus: true }), writeWorkspaceRoute,
  });
  const launchIdentityWizard = createExplorerIdentityLauncher({
    state, atlas, sub, getUser: () => currentUser, getDisplayName: () => displayName,
    getProfileDrawer: () => profileDrawer, setView,
  });
  profileDrawer = createDashboardProfileWiring({
    dom, state, prefs, progress, extras, activity, atlas, sub,
    getUser: () => currentUser, setUser: u => { currentUser = u; },
    getDisplayName: () => displayName, setDisplayName: n => { displayName = n; },
    getSyncStatus: syncBridge.getSyncStatus,
    persistPrefs, persistProgress, persistExtras, applyTheme, speak, setView, renderTopStats, launchIdentityWizard, openReport,
  });
  void serverVerifySession().then(check => {
    if (check.supported && !check.authenticated) {
      window.location.replace(`/masuk?reason=auth&next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    if (check.authenticated && check.user) {
      currentUser = { ...currentUser, ...check.user };
      displayName = syncIdentityChrome(dom, currentUser, prefs);
      profileDrawer?.render?.();
    }
  });
  menuCtrl = createWorkspaceMenuController({ dom, state, motion, profileDrawer, setView, currentCountry, progress });
  renderTopStats();
  syncBridge.hydrateFromServer();
  setView(state.view, {
    fromHistory: true,
    countryId: state.view === 'desk' && initialRoute.hasExplicitDeskCountry ? initialRoute.countryId : undefined,
  });
  scheduleInitialAtlasGuidance({ dom, state, userId: currentUser.id, sub, launchIdentityWizard });
  wireDashboardInteractions({ dom, state, prefs, extras, motion, atlas, sub, profileDrawer, menuCtrl, selectMapCountry, setView, writeWorkspaceRoute });
}

void bootDashboard();
