import { deskLanguageCatalog, expeditionCountriesById } from './expedition-data.mjs';
import { mountAtlas2D } from './atlas-2d.mjs';
import { isMobileDevice } from './mobile-guard.mjs';
import { STAGES, ensureProgressEntry, firstUnfinishedStage } from './dashboard-prefs.mjs';
import {
  bindAtlasRegionBar, glideAtlasArrival, renderAtlasRegionList,
  runCameraDiveAnimation, syncSlidingThumb, updateAtlasNaraHud,
} from './dashboard-shell-helpers.mjs';

const ACTIVE_DESK_IDS = new Set(deskLanguageCatalog.map(item => item.id));

export function syncNavHighlight(viewName, workspaceName) {
  const stageKey = viewName === 'basics' || viewName === 'discover' ? 'atlas' : viewName;
  document.querySelectorAll('#app-nav [data-nav-view], #topbar-stage-rail [data-nav-view], #mobile-stage-dock [data-nav-view]').forEach(btn => {
    const active = btn.dataset.navView === viewName
      || (btn.closest('#topbar-stage-rail, #mobile-stage-dock') && btn.dataset.navView === stageKey);
    btn.classList.toggle('is-active', Boolean(active));
    if (active) {
      btn.setAttribute('aria-current', 'page');
      const label = btn.querySelector('.workspace-link-copy strong')?.textContent;
      if (workspaceName && label) workspaceName.textContent = label;
    } else {
      btn.removeAttribute('aria-current');
    }
  });
  if (viewName === 'basics' && workspaceName) workspaceName.textContent = 'Bacaan Dasar';
}

function updateAtlasRegionButtons(bar, state, syncThumb) {
  const totalCount = state.catalog.length || 48;
  bar.querySelectorAll('[data-atlas-region]').forEach(btn => {
    const reg = btn.dataset.atlasRegion;
    const active = state.activeRegion === reg;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (reg === 'Semua') btn.textContent = `Semua (${totalCount})`;
  });
  requestAnimationFrame(() => syncThumb(false));
}

import { soundEngine } from './sound-engine.mjs';

function bindAtlasSkyButtons(dom, prefs, persistPrefs, getWorld3D) {
  const applyAtlasSky = (mood, { instant = false, persist = true } = {}) => {
    const nextMood = mood === 'malam' ? 'malam' : (mood === 'senja' ? 'senja' : 'pagi');
    prefs.atlasSky = nextMood;
    if (dom.atlasStage) dom.atlasStage.dataset.sky = nextMood;
    dom.atlasSkyBar?.querySelectorAll('[data-sky-mood]').forEach(btn => {
      const active = btn.dataset.skyMood === nextMood;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    getWorld3D()?.setSkyMood?.(nextMood, instant);
    soundEngine.setScene('atlas', { atlasSky: nextMood });
    if (!instant) soundEngine.playSfx('skyShift');
    if (persist) persistPrefs();
  };
  dom.atlasSkyBar?.querySelectorAll('[data-sky-mood]').forEach(btn => {
    btn.addEventListener('click', () => applyAtlasSky(btn.dataset.skyMood, { instant: false, persist: true }));
  });
  applyAtlasSky(prefs.atlasSky || 'pagi', { instant: true, persist: false });
}

function computeAtlas2DFocusInsets(dom, sheetOverride) {
  const canvas = dom.atlas2DCanvas;
  if (!canvas || canvas.hidden) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cRect = canvas.getBoundingClientRect();
  if (cRect.width < 1 || cRect.height < 1) return { top: 0, right: 0, bottom: 0, left: 0 };
  let top = 0;
  for (const el of [dom.atlasStage?.querySelector('.atlas-top-hud'), dom.atlas2DControls, dom.atlasStage?.querySelector('.atlas-top-right-hud')]) {
    if (!el || el.hidden) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.bottom > cRect.top && r.top < cRect.top + cRect.height * 0.45) {
      top = Math.max(top, r.bottom - cRect.top + 8);
    }
  }
  let bottom = 0;
  let right = 10;
  const insp = dom.atlasInspector;
  const sheet = sheetOverride !== undefined ? sheetOverride : (insp && !insp.hidden ? insp.dataset.sheet || null : null);
  if (insp && !insp.hidden && sheet) {
    const bottomSheet = window.matchMedia('(max-width: 900px)').matches;
    if (bottomSheet) {
      if (sheet === 'full') return null;
      const inspRect = insp.getBoundingClientRect();
      const targetH = sheet === 'peek'
        ? 70
        : Math.round(Math.max(232, Math.min(300, window.innerHeight * 0.34)));
      bottom = Math.max(0, (cRect.bottom - inspRect.bottom) + targetH + 8);
    } else {
      const inspRect = insp.getBoundingClientRect();
      if (inspRect.width > 0) right = Math.max(10, cRect.right - inspRect.left + 12);
    }
  }
  return { top: Math.round(top), right: Math.round(right), bottom: Math.round(bottom), left: 10 };
}

function startAtlas2DLoad({ dom, state, getSelectMapCountry, renderAtlasHud, onReady }) {
  dom.atlasStage.dataset.atlasState = 'loading';
  return mountAtlas2D(dom.atlas2DCanvas, {
    getCountryMeta: id => state.catalogById.get(id) || null,
    onSelect: id => void getSelectMapCountry()(id),
    onViewChange: renderAtlasHud,
  }).then(mounted => {
    onReady(mounted);
    mounted.resize();
    const insets = computeAtlas2DFocusInsets(dom);
    if (insets) mounted.setFocusInsets(insets);
    dom.atlasStage.dataset.atlasState = 'ready';
    mounted.setRegion(state.activeRegion);
    if (state.selectedMapId) { mounted.setActiveCountry(state.selectedMapId); mounted.focusCountry(state.selectedMapId); }
    renderAtlasHud();
  }).catch(() => {
    dom.atlasStage.dataset.atlasState = 'poster';
    renderAtlasHud();
  });
}

function startAtlas3DLoad({ dom, state, prefs, motion, isMobile, getConqueredIds, renderAtlasHud, hasArrived, markArrived, onReady }) {
  return import('./world-scene.mjs')
    .then(({ mountWorld }) => (isMobile() ? null : mountWorld(dom.atlasCanvas, { mutePlane: true, interactiveOrbit: true, holidaySanta: true, graphicsMode: prefs.graphicsMode || 'auto', onOrbitChange: renderAtlasHud })))
    .then(async mounted => {
      if (!mounted) return;
      if (isMobile()) { mounted.destroy(); return; }
      onReady(mounted);
      mounted.resize();
      mounted.setGraphicsMode?.(prefs.graphicsMode || 'auto');
      mounted.setSkyMood?.(prefs.atlasSky || 'pagi', true);
      mounted.setConqueredCountries?.(getConqueredIds?.() || []);
      dom.atlasStage.dataset.atlasState = 'ready';
      renderAtlasHud();
      if (!hasArrived() && !motion.matches && !state.selectedMapId) { markArrived(); await glideAtlasArrival(mounted, state, isMobile); }
      else mounted.setProgress(1);
      await mounted.countriesReady;
      if (state.selectedMapId) { mounted.setActiveCountry(state.selectedMapId); mounted.focusCountry(state.selectedMapId); }
    })
    .catch(() => { dom.atlasStage.dataset.atlasState = 'poster'; renderAtlasHud(); });
}

function applyAtlasModeDom(dom, mode) {
  dom.atlasStage.dataset.atlasMode = mode;
  dom.atlasCanvas.hidden = mode !== '3d';
  if (dom.atlas2DCanvas) dom.atlas2DCanvas.hidden = mode !== '2d';
  if (dom.atlas2DControls) dom.atlas2DControls.hidden = mode !== '2d';
}

export function createAtlasManager({ dom, state, prefs, motion, getSelectMapCountry, getConqueredIds, persistPrefs, onDestroyDesk3D }) {
  const m = { world3D: null, worldInit: null, atlas2D: null, atlas2DInit: null, arrived: false, barBuilt: false, thumbInited: false };
  const isMobile = () => isMobileDevice();
  const destroyAtlas3D = () => { if (m.world3D) { m.world3D.destroy(); m.world3D = null; } m.worldInit = null; };
  const syncMobile2DChrome = () => {
    const mobile = isMobile();
    document.documentElement.dataset.mobile2d = dom.appShell.dataset.mobile2d = mobile ? 'true' : 'false';
    const label = mobile ? 'Atlas 2D' : 'Atlas 3D';
    if (dom.navAtlasLabel) dom.navAtlasLabel.textContent = 'Jelajah Asia';
    if (state.view === 'atlas' && dom.workspaceName) dom.workspaceName.textContent = label;
    if (mobile) { destroyAtlas3D(); onDestroyDesk3D?.(); dom.atlasCanvas.hidden = true; }
  };
  const syncRegionBarThumb = (instant = false) => {
    const activeBtn = dom.atlasRegionBar?.querySelector('.region-pill.is-active');
    if (!activeBtn) return;
    syncSlidingThumb(dom.atlasRegionBar, activeBtn, 'region-pill-thumb', instant || !m.thumbInited, motion.matches);
    m.thumbInited = true;
  };
  window.addEventListener('resize', () => syncRegionBarThumb(true));

  function renderAtlasHud() {
    if (dom.atlasRegionBar) {
      if (!m.barBuilt) { m.barBuilt = true; bindAtlasRegionBar({ bar: dom.atlasRegionBar, state, selectMapCountry: getSelectMapCountry(), getAtlas2D: () => m.atlas2D, renderAtlasHud }); }
      updateAtlasRegionButtons(dom.atlasRegionBar, state, syncRegionBarThumb);
    }
    renderAtlasRegionList({ container: dom.atlasRegionList, state, onClose: () => { state.regionListOpen = false; renderAtlasHud(); }, onPick: id => void getSelectMapCountry()(id) });
    updateAtlasNaraHud({ dom, state, prefs, isMobile, world3D: m.world3D, atlas2D: m.atlas2D, conqueredIds: getConqueredIds?.() || [] });
  }
  bindAtlasSkyButtons(dom, prefs, persistPrefs, () => m.world3D);

  const syncAtlas2DInsets = sheetOverride => {
    if (!m.atlas2D) return;
    const insets = computeAtlas2DFocusInsets(dom, sheetOverride);
    if (insets) m.atlas2D.setFocusInsets(insets);
  };

  async function ensureAtlas2D() {
    if (!dom.atlas2DCanvas) return;
    destroyAtlas3D(); applyAtlasModeDom(dom, '2d'); syncMobile2DChrome();
    if (m.atlas2D) {
      m.atlas2D.resize(); syncAtlas2DInsets(); m.atlas2D.setRegion(state.activeRegion); m.atlas2D.setActiveCountry(state.selectedMapId); m.atlas2D.focusCountry(state.selectedMapId);
      dom.atlasStage.dataset.atlasState = 'ready'; renderAtlasHud(); return;
    }
    if (!m.atlas2DInit) m.atlas2DInit = startAtlas2DLoad({ dom, state, getSelectMapCountry, renderAtlasHud, onReady: inst => { m.atlas2D = inst; } });
    return m.atlas2DInit;
  }

  async function ensureAtlas3D() {
    syncMobile2DChrome();
    if (isMobile()) return ensureAtlas2D();
    applyAtlasModeDom(dom, '3d');
    if (m.world3D) {
      m.world3D.resize(); m.world3D.setProgress(1); m.world3D.setActiveCountry(state.selectedMapId); m.world3D.focusCountry(state.selectedMapId);
      dom.atlasStage.dataset.atlasState = 'ready'; renderAtlasHud(); return;
    }
    if (!m.worldInit) {
      m.worldInit = startAtlas3DLoad({
        dom, state, prefs, motion, isMobile, getConqueredIds, renderAtlasHud,
        hasArrived: () => m.arrived, markArrived: () => { m.arrived = true; }, onReady: inst => { m.world3D = inst; },
      });
    }
    return m.worldInit;
  }

  new ResizeObserver(() => {
    if (state.view !== 'atlas') return;
    if (isMobile()) { m.atlas2D?.resize(); syncAtlas2DInsets(); } else if (m.world3D) { m.world3D.resize(); m.world3D.setProgress(1); }
  }).observe(dom.atlasStage);

  async function reloadAtlas3D() {
    if (isMobile()) return;
    destroyAtlas3D();
    if (state.view === 'atlas') await ensureAtlas3D();
  }

  return {
    getWorld3D: () => m.world3D, getAtlas2D: () => m.atlas2D, isMobile, syncMobile2DChrome,
    renderAtlasHud, ensureAtlas3D, reloadAtlas3D, syncRegionBarThumb, syncAtlas2DInsets,
    setGraphicsMode: mode => m.world3D?.setGraphicsMode?.(mode),
    setConqueredCountries: ids => m.world3D?.setConqueredCountries?.(ids),
  };
}

function mountActiveViewContent({ viewName, options, shouldAnimate, state, atlas, sub }) {
  const world3D = atlas.getWorld3D();
  const atlas2D = atlas.getAtlas2D();
  if (viewName === 'atlas') {
    sub.stopDeskLoop();
    atlas.syncMobile2DChrome();
    world3D?.setPaused?.(atlas.isMobile());
    world3D?.setAudioPaused?.(atlas.isMobile());
    world3D?.setActiveCountry(state.selectedMapId);
    world3D?.focusCountry(state.selectedMapId);
    atlas2D?.setActiveCountry(state.selectedMapId);
    atlas2D?.focusCountry(state.selectedMapId);
    atlas.renderAtlasHud();
    void sub.inspector.renderAtlasInspector({ focusDestination: options.focusDestination, focusReading: options.focusReading });
    if (!shouldAnimate) requestAnimationFrame(() => void atlas.ensureAtlas3D());
    return;
  }
  if (viewName === 'desk') {
    sub.expeditionArchive.stop3D();
    world3D?.setPaused?.(true);
    world3D?.setAudioPaused?.(true);
    if (options.countryId && ACTIVE_DESK_IDS.has(options.countryId)) {
      sub.languageRoom.openLanguage(options.countryId);
    } else {
      sub.languageRoom.openLobby();
      sub.naraTour.scheduleDeskAutoStart(520);
    }
    return;
  }
  if (viewName === 'expedition') {
    sub.languageRoom.stopAmbient3D();
    world3D?.setPaused?.(true);
    world3D?.setAudioPaused?.(true);
    sub.expeditionArchive.render();
    return;
  }
  if (viewName === 'minigame') {
    sub.languageRoom.stopAmbient3D();
    sub.expeditionArchive.stop3D();
    world3D?.setPaused?.(true);
    world3D?.setAudioPaused?.(true);
    sub.stage04Controller?.enter();
    return;
  }
  sub.stopDeskLoop();
  world3D?.setPaused?.(true);
  world3D?.setAudioPaused?.(true);
  if (viewName === 'calendar') sub.journal.renderCalendar();
  if (viewName === 'quest') sub.questController.render();
}

function applyDeskRouteOptions(state, progress, options) {
  if (options.countryId && expeditionCountriesById.has(options.countryId)) {
    state.countryId = options.countryId;
    state.stageId = STAGES.some(s => s.id === options.stageId) ? options.stageId : firstUnfinishedStage(ensureProgressEntry(progress, options.countryId));
    state.overview = false;
  } else if (options.stageId && STAGES.some(s => s.id === options.stageId)) {
    state.stageId = options.stageId;
    state.overview = false;
  }
}

export function createViewController({ dom, state, progress, motion, atlas, writeWorkspaceRoute, renderTopStats, getSubsystems }) {
  let activeViewAnims = [];
  let viewTransitionTimer = 0;
  let hasMountedInitialView = false;

  function cancelViewTransitions() {
    if (viewTransitionTimer) { clearTimeout(viewTransitionTimer); viewTransitionTimer = 0; }
    for (const anim of activeViewAnims) anim.cancel();
    activeViewAnims = [];
    dom.dashMainEl?.classList.remove('is-transitioning');
    if (dom.whipVeilEl) { dom.whipVeilEl.style.opacity = '0'; dom.whipVeilEl.style.transform = ''; }
    for (const [key, panel] of Object.entries(dom.viewPanels)) {
      if (!panel) continue;
      panel.classList.remove('is-leaving', 'is-entering', 'is-page-enter', 'is-stage-fade', 'is-journal-swap');
      delete panel.dataset.swapDir;
      panel.style.transform = ''; panel.style.opacity = ''; panel.style.filter = '';
      panel.hidden = key !== state.view;
    }
  }

  return function setView(viewName, options = {}) {
    if (!Object.hasOwn(dom.viewPanels, viewName) || !dom.viewPanels[viewName]) return;
    const sub = getSubsystems();
    const prevView = state.view;
    const wasMounted = hasMountedInitialView;
    const shouldAnimate = wasMounted && prevView !== viewName && !options.fromHistory
      && (prevView === 'atlas' || prevView === 'desk') && (viewName === 'atlas' || viewName === 'desk') && !motion.matches;

    cancelViewTransitions();
    if (viewName !== 'atlas') window.__sapaCloseHolidayCard?.();

    state.view = viewName;
    dom.appShell.dataset.view = viewName;
    soundEngine.setScene(viewName);
    hasMountedInitialView = true;
    if (Object.hasOwn(options, 'mapId')) state.selectedMapId = options.mapId;
    if (viewName === 'minigame' && prevView && prevView !== 'minigame') {
      state.returnFromMinigame = prevView;
    }
    if (prevView === 'discover' && viewName !== 'discover') sub.starter.close();
    if (prevView === 'basics' && viewName !== 'basics') sub.basics.close();
    if (prevView === 'minigame' && viewName !== 'minigame') sub.stage04Controller?.leave?.();
    syncNavHighlight(viewName, dom.workspaceName);
    applyDeskRouteOptions(state, progress, options);

    if (!options.fromHistory && (prevView !== viewName || options.countryId || options.stageId || Object.hasOwn(options, 'mapId'))) {
      writeWorkspaceRoute('pushState');
    }
    for (const [key, panel] of Object.entries(dom.viewPanels)) {
      if (panel) panel.hidden = shouldAnimate && (key === prevView || key === viewName) ? false : key !== viewName;
    }
    mountActiveViewContent({ viewName, options, shouldAnimate, state, atlas, sub });
    sub.rooms.render(viewName);
    renderTopStats();
    if (options.focus) { window.scrollTo({ top: 0, behavior: 'instant' }); dom.dashMainEl?.focus({ preventScroll: true }); }
    if (viewName === 'discover') void sub.starter.open(state.selectedMapId);
    if (viewName === 'basics') void sub.basics.open(state.selectedMapId, { focus: options.focus, topic: options.topic });
    const shouldPageAnimate = wasMounted && prevView && prevView !== viewName && !shouldAnimate && !motion.matches;
    if (shouldAnimate && dom.viewPanels[prevView] && dom.viewPanels[viewName]) {
      const dive = runCameraDiveAnimation({
        prevPanel: dom.viewPanels[prevView], nextPanel: dom.viewPanels[viewName],
        dashMainEl: dom.dashMainEl, whipVeilEl: dom.whipVeilEl, divingIn: viewName === 'desk',
        onFinish: () => {
          if (state.view !== viewName) return;
          cancelViewTransitions();
          if (viewName !== 'atlas') window.__sapaCloseHolidayCard?.();
          if (viewName === 'atlas') void atlas.ensureAtlas3D();
          else if (viewName === 'desk') sub.languageRoom.render();
        },
      });
      activeViewAnims = dive.anims;
      viewTransitionTimer = dive.timer;
    } else if (shouldPageAnimate && dom.viewPanels[viewName]) {
      const nextPanel = dom.viewPanels[viewName];
      const isJournalPair = (prevView === 'calendar' && viewName === 'coach')
        || (prevView === 'coach' && viewName === 'calendar');
      if (isJournalPair) {
        nextPanel.dataset.swapDir = viewName === 'coach' ? 'forward' : 'back';
        nextPanel.classList.add('is-journal-swap');
      } else if (viewName === 'atlas' || viewName === 'minigame' || viewName === 'expedition') {
        nextPanel.classList.add('is-stage-fade');
      } else {
        nextPanel.classList.add('is-page-enter');
      }
      viewTransitionTimer = window.setTimeout(() => {
        nextPanel.classList.remove('is-page-enter', 'is-stage-fade', 'is-journal-swap');
        delete nextPanel.dataset.swapDir;
        viewTransitionTimer = 0;
      }, 360);
    }
  };
}
