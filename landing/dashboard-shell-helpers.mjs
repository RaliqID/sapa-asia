import { deskLanguageCatalog, expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import { computeExpeditionOverview, getAtlasNaraMood, getNaraPose, getNextExpeditionAction } from './nara-companion.mjs';
import { getSrsBonusXp, getSrsStats } from './srs-deck.mjs';
import { computeXpBreakdown } from './progression.mjs';
import { translateString } from './i18n.mjs';
import {
  REGIONS,
  STAGES,
  ensureProgressEntry,
  escapeHtml,
  firstUnfinishedStage,
} from './dashboard-prefs.mjs';

export const JOURNEY_VIEWS = new Set(['atlas', 'calendar', 'discover', 'basics', 'quest', 'expedition', 'coach']);
const ACTIVE_DESK_IDS = new Set(deskLanguageCatalog.map(item => item.id));

export function collectDomRefs() {
  const byId = id => document.getElementById(id);
  return {
    appShell: byId('app-shell'),
    dashMainEl: byId('app-main'),
    whipVeilEl: byId('dash-whip-veil'),
    workspaceMenu: byId('workspace-menu'),
    menuTrigger: byId('workspace-menu-open'),
    menuClose: byId('workspace-menu-close'),
    workspaceName: byId('workspace-view-name'),
    viewPanels: {
      calendar: byId('tab-calendar'),
      discover: byId('tab-discover'),
      basics: byId('tab-basics'),
      atlas: byId('view-atlas'),
      quest: byId('view-quest'),
      minigame: byId('view-minigame'),
      desk: byId('view-desk'),
      expedition: byId('view-expedition'),
      coach: byId('view-coach'),
    },
    profileTriggerBtn: byId('studio-profile-btn'),
    userAvatar: byId('studio-user-avatar'),
    userName: byId('studio-user-name'),
    topbarXpValue: byId('topbar-xp-value'),
    topbarXpFill: byId('topbar-xp-fill'),
    sidebarUserAvatar: byId('sidebar-user-avatar'),
    sidebarUserName: byId('sidebar-user-name'),
    sidebarUserRank: byId('sidebar-user-rank'),
    sidebarStreakChip: byId('sidebar-streak-chip'),
    sidebarXpFill: byId('sidebar-xp-fill'),
    sidebarXpLabel: byId('sidebar-xp-label'),
    sidebarCountriesLabel: byId('sidebar-countries-label'),
    sidebarMissionKicker: byId('sidebar-mission-kicker'),
    sidebarMissionTitle: byId('sidebar-mission-title'),
    sidebarMissionGo: byId('sidebar-mission-go'),
    sidebarNaraAvatar: byId('sidebar-nara-avatar'),
    navAtlasCount: byId('nav-atlas-count'),
    navDeskCount: byId('nav-desk-count'),
    navExpeditionCount: byId('nav-expedition-count'),
    navQuestCount: byId('nav-quest-count'),
    navMinigameCount: byId('nav-minigame-count'),
    navAtlasLabel: byId('nav-atlas-label'),
    topbarStageRail: byId('topbar-stage-rail'),
    stageBadgeAtlas: byId('stage-badge-atlas'),
    stageBadgeDesk: byId('stage-badge-desk'),
    stageSrsDue: byId('stage-srs-due'),
    stageBadgeQuest: byId('stage-badge-quest'),
    stageBadgeMinigame: byId('stage-badge-minigame'),
    stageBadgeExpedition: byId('stage-badge-expedition'),
    globalSearchInput: byId('global-search-input'),
    globalSearchResults: byId('global-search-results'),
    profileBackdrop: byId('profile-drawer-backdrop'),
    profileDrawer: byId('profile-drawer'),
    profileDrawerHead: byId('profile-drawer-head'),
    profileDrawerBody: byId('profile-drawer-body'),
    atlasStage: byId('atlas-stage'),
    atlasCanvas: byId('atlas-canvas'),
    atlas2DCanvas: byId('atlas-2d-canvas'),
    atlas2DControls: byId('atlas-2d-controls'),
    atlas2DZoomIn: byId('atlas-2d-zoom-in'),
    atlas2DZoomOut: byId('atlas-2d-zoom-out'),
    atlas2DReset: byId('atlas-2d-reset'),
    atlasHoverTip: byId('atlas-hover-tip'),
    atlasRegionBar: byId('atlas-region-bar'),
    atlasRegionList: byId('atlas-region-list'),
    atlasSkyBar: byId('atlas-sky-bar'),
    atlasNaraPill: byId('atlas-nara-pill'),
    atlasNaraAvatar: byId('atlas-nara-avatar'),
    atlasNaraKicker: byId('atlas-nara-kicker'),
    atlasNaraText: byId('atlas-nara-text'),
    atlasSurpriseBtn: byId('atlas-surprise-btn'),
    atlasResetZoom: byId('atlas-reset-zoom'),
    atlasInspector: byId('atlas-inspector'),
    ruangBahasaRoot: byId('ruang-bahasa-root'),
    mejaEkspedisiRoot: byId('meja-ekspedisi-root'),
    minigameModeBar: byId('mg-mode-bar'),
    minigameGlobeHost: byId('gs-root'),
    minigamePulauHost: byId('mg-pulau-host'),
    topbarNaraGuide: byId('topbar-nara-guide'),
  };
}

export function readWorkspaceRoute(viewPanels, defaultTab) {
  const params = new URLSearchParams(window.location.search);
  const countryParam = params.get('negara')?.toUpperCase();
  const requestedCountry = /^[A-Z]{3}$/.test(countryParam ?? '') ? countryParam : null;
  const requestedView = params.get('tab');
  const isValidView = Object.hasOwn(viewPanels, requestedView) && viewPanels[requestedView];
  const isKnownDesk = ACTIVE_DESK_IDS.has(requestedCountry);
  const view = isValidView ? requestedView : (isKnownDesk ? 'desk' : (requestedCountry ? 'atlas' : defaultTab));
  const stage = params.get('tahap');
  return {
    view,
    countryId: isKnownDesk ? requestedCountry : expeditionCountries[0].id,
    hasExplicitDeskCountry: isKnownDesk,
    mapId: JOURNEY_VIEWS.has(view) ? requestedCountry : null,
    stageId: view === 'desk' && STAGES.some(item => item.id === stage) ? stage : undefined,
  };
}

export function createInitialState(initialRoute, progress) {
  return {
    view: initialRoute.view,
    profileOpen: false,
    profileTab: 'passport',
    editingIdentity: false,
    profileFeedback: null,
    passwordFeedback: null,
    confirmReset: false,
    catalog: [],
    catalogStatus: 'loading',
    catalogById: new Map(),
    completeIds: new Set(Object.keys(ASIA_FACTS)),
    cardCache: new Map(),
    activeRegion: 'Semua',
    regionListOpen: false,
    selectedMapId: initialRoute.mapId,
    hoveredMapId: null,
    spotlightId: null,
    countryId: initialRoute.countryId,
    stageId: initialRoute.stageId ?? firstUnfinishedStage(ensureProgressEntry(progress, initialRoute.countryId)),
    overview: false,
  };
}

export function syncSlidingThumb(container, activeEl, thumbClass, instant, reducedMotion) {
  if (!container) return;
  let thumb = container.querySelector(`.${thumbClass}`);
  if (!activeEl) {
    thumb?.classList.remove('is-ready');
    return;
  }
  if (!thumb) {
    thumb = document.createElement('span');
    thumb.className = thumbClass;
    thumb.setAttribute('aria-hidden', 'true');
    container.prepend(thumb);
  }
  const left = activeEl.offsetLeft;
  const width = activeEl.offsetWidth;
  if (width < 1) return;
  if (instant || reducedMotion) {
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

export function runCameraDiveAnimation({ prevPanel, nextPanel, dashMainEl, whipVeilEl, divingIn, onFinish }) {
  const duration = 620;
  const focusEase = 'cubic-bezier(0.16, 1, 0.3, 1)';
  const exitEase = 'cubic-bezier(0.4, 0, 0.75, 0.25)';

  dashMainEl?.classList.add('is-transitioning');
  prevPanel.classList.add('is-leaving');
  nextPanel.classList.add('is-entering');

  const outAnim = prevPanel.animate([
    { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', filter: 'blur(0px) brightness(1)' },
    { opacity: 0.72, transform: divingIn ? 'translate3d(0, -0.8%, 0) scale(1.07)' : 'translate3d(0, 1.2%, 0) scale(0.93)', filter: 'blur(6px) brightness(0.94)', offset: 0.44 },
    { opacity: 0, transform: divingIn ? 'translate3d(0, -1.8%, 0) scale(1.18)' : 'translate3d(0, 2.8%, 0) scale(0.84)', filter: 'blur(15px) brightness(0.86)' },
  ], { duration: 430, easing: exitEase, fill: 'forwards' });

  const inAnim = nextPanel.animate([
    { opacity: 0, transform: divingIn ? 'translate3d(0, 2.6%, 0) scale(0.86)' : 'translate3d(0, -1.8%, 0) scale(1.16)', filter: 'blur(18px) brightness(1.06)' },
    { opacity: 0.96, transform: divingIn ? 'translate3d(0, 0.5%, 0) scale(0.972)' : 'translate3d(0, -0.4%, 0) scale(1.028)', filter: 'blur(5px) brightness(1.01)', offset: 0.42 },
    { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', filter: 'blur(0px) brightness(1)' },
  ], { duration, easing: focusEase, fill: 'forwards' });

  const anims = [outAnim, inAnim];
  if (whipVeilEl) {
    anims.push(whipVeilEl.animate([
      { opacity: 0, transform: divingIn ? 'scale(0.82)' : 'scale(1.32)' },
      { opacity: 0.72, transform: 'scale(1.02)', offset: 0.34 },
      { opacity: 0, transform: divingIn ? 'scale(1.36)' : 'scale(0.84)' },
    ], { duration: 520, easing: focusEase, fill: 'forwards' }));
  }

  inAnim.onfinish = onFinish;
  const timer = window.setTimeout(onFinish, duration + 140);
  return { anims, timer };
}

const QUICK_COMMANDS = Object.freeze([
  { id: 'cmd:srs', title: 'Dek Hafalan 48 Bahasa (SRS)', sub: 'Ulas kartu spasi ulang adaptif · +5 XP', tag: 'SRS' },
  { id: 'cmd:coach', title: 'Asisten Nara', sub: 'Rencana belajar harian & tanya jawab', tag: 'AI' },
  { id: 'cmd:calendar', title: 'Kalender Belajar', sub: 'Rekap mingguan, target XP & catatan', tag: 'Jurnal' },
  { id: 'cmd:expedition', title: 'Meja Ekspedisi 3D', sub: 'Jurnal, peta misi & stempel paspor', tag: '3D' },
  { id: 'cmd:minigame', title: 'Pulau Festival 3D', sub: 'Jelajah dunia 3D & 7 mini-game', tag: 'Game' },
  { id: 'cmd:settings', title: 'Pengaturan & Profil', sub: 'Tema, suara, backup data & keamanan', tag: 'Akun' },
]);

export function bindGlobalSearch({ input, results, state, isMobile, selectMapCountry, setView, openQuestCountry, openSrsDeck, openSettings }) {
  let activeIdx = 0;
  function clearMenu() { if (results) results.hidden = true; if (input) input.value = ''; activeIdx = 0; }
  function syncActiveRow() {
    const rows = results?.querySelectorAll('.search-result-row') || [];
    rows.forEach((row, idx) => row.classList.toggle('is-active', idx === activeIdx));
  }
  function render() {
    if (!input || !results) return;
    const q = input.value.trim().toLowerCase();
    const cmdMatches = QUICK_COMMANDS.filter(cmd => !q || cmd.title.toLowerCase().includes(q) || cmd.sub.toLowerCase().includes(q) || cmd.tag.toLowerCase().includes(q));
    const langMatches = q
      ? deskLanguageCatalog.filter(l => l.languageName.toLowerCase().includes(q) || l.countryName.toLowerCase().includes(q) || l.nativeName.toLowerCase().includes(q) || l.id.toLowerCase().includes(q))
      : [];
    const countryMatches = q && state.catalog.length
      ? state.catalog.filter(c => c.name.toLowerCase().includes(q) || c.region.toLowerCase().includes(q) || c.id.toLowerCase().includes(q))
      : [];

    if (q && !cmdMatches.length && !langMatches.length && !countryMatches.length) {
      results.innerHTML = '<div class="search-empty">Tidak ditemukan negara, bahasa, atau menu yang cocok.</div>';
      results.hidden = false;
      return;
    }

    const mobile = isMobile();
    const parts = [];
    if (countryMatches.length) {
      parts.push('<div class="search-group-label">Negara Asia</div>');
      parts.push(...countryMatches.slice(0, 6).map(c => `
        <div class="search-result-row">
          <button type="button" class="search-result-item" data-search-pick="${c.id}">
            <span class="search-result-main"><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.region)} · ${escapeHtml(c.id)}</small></span>
            <span class="search-result-tags">${state.completeIds.has(c.id) ? '<span class="tag tag--mint">Lengkap</span>' : `<span class="tag tag--muted">${mobile ? 'Peta 2D' : 'Atlas 3D'}</span>`}</span>
          </button>
          <div class="search-quick-acts" aria-label="Aksi cepat ${escapeHtml(c.name)}">
            <button type="button" class="search-quick-btn" data-search-go="basics:${c.id}" title="Bacaan Dasar ${escapeHtml(c.name)}">Bacaan</button>
            <button type="button" class="search-quick-btn" data-search-go="quest:${c.id}" title="Quest 10-Pos ${escapeHtml(c.name)}">Quest</button>
            ${ACTIVE_DESK_IDS.has(c.id) ? `<button type="button" class="search-quick-btn is-accent" data-search-go="desk:${c.id}" title="Kursus Bahasa ${escapeHtml(c.name)}">Bahasa</button>` : ''}
          </div>
        </div>`));
    }
    if (langMatches.length) {
      parts.push('<div class="search-group-label">Kursus Bahasa (12 Aktif)</div>');
      parts.push(...langMatches.slice(0, 4).map(l => `
        <div class="search-result-row">
          <button type="button" class="search-result-item" data-search-pick="lang:${l.id}">
            <span class="search-result-main"><strong>${escapeHtml(l.languageName)}</strong><small>${escapeHtml(l.countryName)} · ${escapeHtml(l.nativeName)} · 3 topik</small></span>
            <span class="search-result-tags"><span class="tag tag--brass">Bahasa</span></span>
          </button>
        </div>`));
    }
    if (cmdMatches.length) {
      parts.push(`<div class="search-group-label">${q ? 'Menu & Aksi Cepat' : 'Lompat Cepat · Ctrl+K'}</div>`);
      parts.push(...cmdMatches.slice(0, 6).map(cmd => `
        <div class="search-result-row">
          <button type="button" class="search-result-item" data-search-pick="${cmd.id}">
            <span class="search-result-main"><strong>${escapeHtml(cmd.title)}</strong><small>${escapeHtml(cmd.sub)}</small></span>
            <span class="search-result-tags"><span class="tag tag--muted">${escapeHtml(cmd.tag)}</span></span>
          </button>
        </div>`));
    }

    results.innerHTML = parts.join('');
    const rowEls = results.querySelectorAll('.search-result-row');
    activeIdx = Math.min(activeIdx, Math.max(0, rowEls.length - 1));
    rowEls.forEach((row, idx) => row.classList.toggle('is-active', idx === activeIdx));
    results.hidden = false;

    results.querySelectorAll('[data-search-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.searchPick || '';
        clearMenu();
        if (val === 'cmd:srs') openSrsDeck?.();
        else if (val === 'cmd:settings') openSettings?.();
        else if (val.startsWith('cmd:')) setView?.(val.slice(4), { focus: true });
        else if (val.startsWith('lang:')) setView?.('desk', { countryId: val.slice(5), focus: true });
        else void selectMapCountry(val);
      });
    });
    results.querySelectorAll('[data-search-go]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [mode, cid] = btn.dataset.searchGo.split(':');
        clearMenu();
        if (mode === 'basics') setView?.('basics', { mapId: cid, focus: true });
        else if (mode === 'quest') openQuestCountry?.(cid);
        else if (mode === 'desk') setView?.('desk', { countryId: cid, focus: true });
      });
    });
  }
  input?.addEventListener('input', () => { activeIdx = 0; render(); });
  input?.addEventListener('focus', render);
  input?.addEventListener('keydown', event => {
    const rows = results?.querySelectorAll('.search-result-row') || [];
    if (event.key === 'ArrowDown' && rows.length) { event.preventDefault(); activeIdx = (activeIdx + 1) % rows.length; syncActiveRow(); }
    else if (event.key === 'ArrowUp' && rows.length) { event.preventDefault(); activeIdx = (activeIdx - 1 + rows.length) % rows.length; syncActiveRow(); }
    else if (event.key === 'Enter') { const pick = (rows[activeIdx] || results)?.querySelector('[data-search-pick]'); if (pick) { event.preventDefault(); pick.click(); } }
    else if (event.key === 'Escape' && results && !results.hidden) { event.preventDefault(); results.hidden = true; input.blur(); }
  });
  document.addEventListener('click', event => { if (!event.target.closest('#global-search-box') && results) results.hidden = true; });
  return render;
}

export function bindAtlasPointerEvents({ atlasCanvas, atlasInspector, atlasHoverTip, state, getWorld3D, selectMapCountry }) {
  let mapPress = null;
  atlasCanvas.addEventListener('pointerdown', event => {
    mapPress = event.isPrimary && event.button === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  });
  atlasCanvas.addEventListener('pointermove', event => {
    if (mapPress?.id === event.pointerId && Math.hypot(event.clientX - mapPress.x, event.clientY - mapPress.y) > 8) mapPress = null;
    const world3D = getWorld3D();
    if (event.pointerType === 'touch' || !world3D || state.view !== 'atlas') return;
    if (atlasCanvas.classList.contains('is-dragging')) { if (atlasHoverTip) atlasHoverTip.hidden = true; return; }
    const holidayHit = world3D.pickHolidaySanta?.(event.clientX, event.clientY);
    if (holidayHit) {
      state.hoveredMapId = null;
      atlasCanvas.classList.add('is-hovering');
      world3D.setActiveCountry(state.selectedMapId || null);
      if (atlasHoverTip) {
        atlasHoverTip.textContent = holidayHit === 'gift' ? 'Hadiah Natal 3D · Klik untuk buka fakta Natal Asia' : 'Kereta Santa 3D · Klik untuk fakta Natal Asia';
        atlasHoverTip.style.left = `${event.clientX}px`;
        atlasHoverTip.style.top = `${event.clientY}px`;
        atlasHoverTip.hidden = false;
      }
      return;
    }
    const hitId = world3D.pickCountry(event.clientX, event.clientY);
    state.hoveredMapId = hitId;
    atlasCanvas.classList.toggle('is-hovering', Boolean(hitId));
    world3D.setActiveCountry(hitId || state.selectedMapId || null);
    if (hitId && atlasHoverTip) {
      const c = state.catalogById.get(hitId);
      atlasHoverTip.textContent = c ? `${c.name} · ${c.region}` : hitId;
      atlasHoverTip.style.left = `${event.clientX}px`;
      atlasHoverTip.style.top = `${event.clientY}px`;
      atlasHoverTip.hidden = false;
    } else if (atlasHoverTip) atlasHoverTip.hidden = true;
  });
  atlasInspector?.addEventListener('pointerenter', () => { if (atlasHoverTip) atlasHoverTip.hidden = true; });
  atlasCanvas.addEventListener('pointerleave', () => {
    state.hoveredMapId = null;
    atlasCanvas.classList.remove('is-hovering');
    if (atlasHoverTip) atlasHoverTip.hidden = true;
    getWorld3D()?.setActiveCountry(state.selectedMapId || null);
  });
  atlasCanvas.addEventListener('pointercancel', event => { if (mapPress?.id === event.pointerId) mapPress = null; });
  atlasCanvas.addEventListener('pointerup', event => {
    if (mapPress?.id !== event.pointerId) return;
    const press = mapPress;
    mapPress = null;
    const world3D = getWorld3D();
    if (!world3D || state.view !== 'atlas' || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8 || document.elementFromPoint(event.clientX, event.clientY) !== atlasCanvas) return;
    if (world3D.pickHolidaySanta?.(event.clientX, event.clientY)) {
      if (atlasHoverTip) atlasHoverTip.hidden = true;
      window.__sapaOpenHolidayCard?.();
      return;
    }
    const hitId = world3D.pickCountry(event.clientX, event.clientY);
    if (hitId) void selectMapCountry(hitId);
    else if (state.selectedMapId) void selectMapCountry(null);
  });
}

export function bindGlobalKeyboardShortcuts({ dom, state, prefs, selectMapCountry, closeProfileDrawer, getLanguageRoom, getExpeditionArchive }) {
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || dom.workspaceMenu?.open) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (state.profileOpen) closeProfileDrawer();
      dom.globalSearchInput?.focus();
      dom.globalSearchInput?.select();
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = event.target?.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (event.key === 'Escape') {
      if (state.view === 'desk' && getLanguageRoom()?.handleKeydown?.(event)) return;
      if (state.view === 'expedition' && getExpeditionArchive()?.handleKeydown?.(event)) return;
      if (state.profileOpen) { closeProfileDrawer(); return; }
      if (state.view === 'atlas' && state.selectedMapId) { void selectMapCountry(null); return; }
      return;
    }
    if (!prefs.keyboardShortcuts || state.profileOpen) return;
    if (event.key === '/' && !isTyping) { event.preventDefault(); dom.globalSearchInput?.focus(); return; }
    if (isTyping) return;
    if (state.view === 'desk') {
      if (event.key === ' ' && (tag === 'BUTTON' || tag === 'A')) return;
      getLanguageRoom()?.handleKeydown?.(event);
    }
  });
}

export function parseCatalogCountries(countries) {
  const valid = new Map();
  for (const c of countries) {
    if (typeof c?.id !== 'string' || !/^[A-Z]{3}$/.test(c.id) || typeof c.name !== 'string' || !c.name.trim()
        || !REGIONS.slice(1).includes(c.region) || valid.has(c.id)) continue;
    valid.set(c.id, { ...c, name: c.name.trim() });
  }
  return valid;
}

export function createWorkspaceMenuController({ dom, state, motion, profileDrawer, setView, currentCountry, progress }) {
  let menuCloseTimer = 0;
  const closeWorkspaceMenu = ({ immediate = false } = {}) => {
    const menu = dom.workspaceMenu;
    if (!menu || !menu.open) return;
    if (immediate || motion.matches) {
      clearTimeout(menuCloseTimer); menuCloseTimer = 0;
      menu.classList.remove('is-closing'); menu.close();
      return;
    }
    if (menu.classList.contains('is-closing')) return;
    menu.classList.add('is-closing');
    const finishClose = () => {
      clearTimeout(menuCloseTimer); menuCloseTimer = 0;
      menu.removeEventListener('animationend', onAnimEnd);
      menu.classList.remove('is-closing');
      if (menu.open) menu.close();
    };
    const onAnimEnd = e => { if (e.target === menu) finishClose(); };
    menu.addEventListener('animationend', onAnimEnd);
    menuCloseTimer = window.setTimeout(finishClose, 240);
  };

  dom.menuTrigger?.addEventListener('click', () => {
    const menu = dom.workspaceMenu;
    if (!menu) return;
    if (menu.classList.contains('is-closing')) { clearTimeout(menuCloseTimer); menuCloseTimer = 0; menu.classList.remove('is-closing'); return; }
    if (menu.open) return;
    window.__sapaCloseHolidayCard?.();
    if (state.profileOpen) profileDrawer.close();
    if (dom.globalSearchResults) dom.globalSearchResults.hidden = true;
    menu.showModal();
    dom.menuTrigger.setAttribute('aria-expanded', 'true');
  });
  dom.menuClose?.addEventListener('click', () => closeWorkspaceMenu());
  dom.workspaceMenu?.addEventListener('cancel', e => { e.preventDefault(); closeWorkspaceMenu(); });
  dom.workspaceMenu?.addEventListener('close', () => {
    clearTimeout(menuCloseTimer); menuCloseTimer = 0;
    dom.workspaceMenu.classList.remove('is-closing');
    dom.menuTrigger?.setAttribute('aria-expanded', String(dom.workspaceMenu.open));
  });
  dom.workspaceMenu?.addEventListener('click', e => {
    if (e.target !== dom.workspaceMenu) return;
    const rect = dom.workspaceMenu.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) closeWorkspaceMenu();
  });
  dom.sidebarMissionGo?.addEventListener('click', () => {
    closeWorkspaceMenu();
    const nextView = dom.sidebarMissionGo.dataset.nextView || 'atlas';
    const nextCountry = dom.sidebarMissionGo.dataset.nextCountry || '';
    if (nextView === 'desk') {
      const targetId = expeditionCountriesById.has(nextCountry) ? nextCountry : currentCountry().id;
      setView('desk', { countryId: targetId, stageId: firstUnfinishedStage(progress[targetId]), focus: true });
    } else if (nextView === 'expedition') {
      setView('expedition', { focus: true });
    } else if (nextView === 'quest') {
      setView('quest', { focus: true });
    } else {
      setView('atlas', { focus: true });
    }
  });
  document.querySelectorAll('[data-nav-view]').forEach(btn => {
    btn.addEventListener('click', () => { closeWorkspaceMenu({ immediate: true }); setView(btn.dataset.navView, { focus: true }); });
  });

  const openSidebarForTour = () => {
    const menu = dom.workspaceMenu;
    if (!menu) return;
    if (state.profileOpen) profileDrawer.close();
    if (dom.globalSearchResults) dom.globalSearchResults.hidden = true;
    clearTimeout(menuCloseTimer); menuCloseTimer = 0;
    menu.classList.remove('is-closing');
    if (menu.open) menu.close();
    menu.classList.add('is-tour-preview');
    menu.show();
    dom.menuTrigger?.setAttribute('aria-expanded', 'true');
  };
  const closeSidebarForTour = () => {
    const menu = dom.workspaceMenu;
    if (!menu) return;
    menu.classList.remove('is-tour-preview', 'is-closing');
    if (menu.open) menu.close();
    dom.menuTrigger?.setAttribute('aria-expanded', 'false');
  };

  return { closeWorkspaceMenu, openSidebarForTour, closeSidebarForTour };
}

export function bindAtlasRegionBar({ bar, state, selectMapCountry, getAtlas2D, renderAtlasHud }) {
  bar.innerHTML = REGIONS.map(reg => `<button type="button" class="region-pill" data-atlas-region="${escapeHtml(reg)}">${escapeHtml(reg)}</button>`).join('');
  bar.addEventListener('click', event => {
    const btn = event.target.closest('[data-atlas-region]');
    if (!btn) return;
    const reg = btn.dataset.atlasRegion;
    if (reg === 'Semua') {
      state.activeRegion = 'Semua';
      state.regionListOpen = false;
      getAtlas2D()?.setRegion('Semua');
      if (state.selectedMapId) { void selectMapCountry(null); return; }
    } else {
      state.regionListOpen = !(state.activeRegion === reg && state.regionListOpen);
      state.activeRegion = reg;
    }
    getAtlas2D()?.setRegion(state.activeRegion);
    renderAtlasHud();
  });
}

export function glideAtlasArrival(world3D, state, isMobile) {
  const start = performance.now();
  return new Promise(resolve => {
    const glide = now => {
      const t = Math.min(1, (now - start) / 850);
      world3D.setProgress(0.84 + 0.16 * (1 - (1 - t) ** 3));
      if (t < 1 && state.view === 'atlas' && !state.selectedMapId && !isMobile()) requestAnimationFrame(glide);
      else { world3D.setProgress(1); resolve(); }
    };
    requestAnimationFrame(glide);
  });
}

export function renderAtlasRegionList({ container, state, onClose, onPick }) {
  if (!container) return;
  if (!state.regionListOpen) { container.hidden = true; return; }
  const items = state.catalog
    .filter(c => state.activeRegion === 'Semua' || c.region === state.activeRegion)
    .sort((a, b) => {
      const s = x => (ACTIVE_DESK_IDS.has(x.id) ? 2 : 0) + (state.completeIds.has(x.id) ? 1 : 0);
      return (s(b) - s(a)) || a.name.localeCompare(b.name, 'id');
    });
  container.innerHTML = `
    <div class="region-list-head"><span>${escapeHtml(state.activeRegion)} · ${items.length} negara</span><button type="button" class="region-list-close" id="close-region-list" aria-label="Tutup daftar">&#10005;</button></div>
    ${items.map(c => `<button type="button" class="region-country-btn${state.selectedMapId === c.id ? ' is-selected' : ''}" data-pick-region-country="${c.id}"><span>${escapeHtml(c.name)}</span><span style="display:inline-flex;gap:4px;">${ACTIVE_DESK_IDS.has(c.id) ? '<span class="tag tag--brass">Bahasa</span>' : ''}${state.completeIds.has(c.id) ? '<span class="tag tag--mint">Lengkap</span>' : ''}</span></button>`).join('')}
  `;
  container.hidden = false;
  document.getElementById('close-region-list')?.addEventListener('click', onClose);
  container.querySelectorAll('[data-pick-region-country]').forEach(btn => {
    btn.addEventListener('click', () => onPick(btn.dataset.pickRegionCountry));
  });
}

export function updateAtlasNaraHud({ dom, state, prefs, isMobile, world3D, atlas2D, conqueredIds = [] }) {
  const atlasReady = dom.atlasStage.dataset.atlasState === 'ready';
  const selCountry = state.selectedMapId ? state.catalogById.get(state.selectedMapId) : null;
  const mobile = isMobile();
  const orbitMoved = mobile ? Boolean(atlas2D?.isViewModified?.()) : Boolean(world3D?.isOrbitModified?.());
  const showGuide = prefs.showNaraGuide || dom.atlasStage.dataset.atlasState === 'poster';
  const isConquered = Boolean(selCountry && conqueredIds.includes(selCountry.id));
  const mood = getAtlasNaraMood({
    selectedCountry: selCountry,
    isConquered,
    justSurprised: Boolean(selCountry && state.spotlightId === selCountry.id),
    isPoster: dom.atlasStage.dataset.atlasState === 'poster',
  });
  if (dom.atlasNaraPill) {
    dom.atlasNaraPill.hidden = !showGuide && !state.selectedMapId && !orbitMoved;
    dom.atlasNaraPill.dataset.mood = mood.tone;
  }
  if (dom.atlasNaraAvatar) {
    const pose = getNaraPose(mood.pose);
    if (dom.atlasNaraAvatar.getAttribute('src') !== pose.src) dom.atlasNaraAvatar.src = pose.src;
    dom.atlasNaraAvatar.alt = pose.alt;
  }
  if (dom.atlasResetZoom) dom.atlasResetZoom.hidden = !state.selectedMapId && !orbitMoved;
  if (dom.atlasSurpriseBtn) dom.atlasSurpriseBtn.hidden = Boolean(state.selectedMapId) || orbitMoved || !atlasReady;
  if (!dom.atlasNaraKicker || !dom.atlasNaraText) return;

  const title = selCountry
    ? (isConquered ? `${selCountry.name} · Ditaklukkan` : `${selCountry.name} · ${selCountry.region}`)
    : (prefs.showNaraGuide ? 'Atlas bersama Nara' : 'Atlas Asia');
  let hint = 'Peta sedang dimuat. Kamu bisa mencari negara dari kolom pencarian.';
  if (dom.atlasStage.dataset.atlasState === 'poster') {
    hint = mobile
      ? 'Peta 2D belum tersedia. Pilih negara lewat pencarian atau filter kawasan.'
      : 'Peta 3D belum tersedia. Pilih negara lewat pencarian atau filter kawasan.';
  } else if (atlasReady) {
    if (selCountry) {
      const selFact = ASIA_FACTS[selCountry.id];
      hint = prefs.showNaraGuide
        ? (isConquered
            ? `Hebat! ${selCountry.name} sudah kamu taklukkan. Buka Meja 3D untuk melihat paspor & capnya.`
            : (selFact ? `Sapaan setempat: "${selFact.reading}" (${selFact.meaning}).` : 'Baca ringkasan negara ini, lalu coba satu tantangan.'))
        : '';
    } else {
      hint = mobile ? 'Ketuk negara di peta 2D atau coba tujuan acak.' : 'Tahap 01: Klik negara di peta, atau tekan Kejutkan saya untuk memulai!';
    }
  }
  if (dom.atlasNaraKicker.textContent !== title) dom.atlasNaraKicker.textContent = title;
  if (dom.atlasNaraText.textContent !== hint) dom.atlasNaraText.textContent = hint;
}

export function renderDashboardStatsChrome({ dom, state, extras, currentCountry, activity, languageRoom, expeditionArchive, questController, getQuestBonusXp, getLanguageTopicXp, getMinigameBonusXp, getMinigameSummary, userId }) {
  const questXp = getQuestBonusXp(userId);
  const langSummary = languageRoom.getSummary();
  const langXp = getLanguageTopicXp(userId);
  const minigameXp = typeof getMinigameBonusXp === 'function' ? getMinigameBonusXp(userId) : 0;
  const minigameSummary = typeof getMinigameSummary === 'function' ? getMinigameSummary(userId) : { badgeLabel: '0/10' };
  const snap = activity.snapshot();
  const journey = snap.journey;
  const srsXp = getSrsBonusXp(userId);
  const progression = computeXpBreakdown({
    atlasXp: journey.xp,
    languageXp: langXp,
    questXp,
    srsXp,
    minigameXp,
  });

  const questSummary = questController?.getSummary?.() || { conquered: [] };
  const conqueredIds = Array.isArray(questSummary.conquered) ? questSummary.conquered : [];
  const archiveCounts = expeditionArchive?.getCounts?.() || { totalStamps: 0, visitedCount: 0 };
  const overview = computeExpeditionOverview({
    visitedIds: [...(extras.visitedCountries || []), ...(journey.stamps || [])],
    conqueredIds,
    savedPhraseIds: extras.savedPhrases || [],
    langSummary,
    minigameSummary,
    deskStampsCount: archiveCounts.totalStamps || 0,
  });

  if (dom.topbarXpValue) {
    const isEn = typeof document !== 'undefined' && document.documentElement?.lang === 'en';
    const levelName = isEn ? (translateString(progression.levelName, 'en')) : progression.levelName;
    dom.topbarXpValue.textContent = `Lv. ${progression.level} · ${progression.xpIntoLevel}/${progression.xpRequired} XP`;
    dom.topbarXpValue.title = isEn
      ? `${progression.totalXp} total XP · ${progression.xpToNext} XP to Lv. ${progression.level + 1}`
      : `${progression.totalXp} XP total · ${progression.xpToNext} XP lagi ke Lv. ${progression.level + 1}`;
    const trigger = dom.topbarXpValue.closest('[data-nav-view]');
    if (trigger) {
      trigger.dataset.navView = 'calendar';
      trigger.setAttribute('aria-label', isEn
        ? `Level ${progression.level} ${levelName}, ${progression.totalXp} total XP. Open study calendar.`
        : `Level ${progression.level} ${progression.levelName}, ${progression.totalXp} XP total. Buka kalender belajar.`);
    }
  }
  if (dom.topbarXpFill) {
    dom.topbarXpFill.style.width = `${Math.max(4, Math.min(100, progression.progressPct))}%`;
  }
  if (dom.sidebarUserRank) dom.sidebarUserRank.textContent = `Lv. ${progression.level} · ${progression.levelName}`;
  if (dom.sidebarStreakChip) dom.sidebarStreakChip.textContent = snap.streak === 1 ? '1 hari aktif' : `${snap.streak} hari beruntun`;
  if (dom.sidebarXpLabel) dom.sidebarXpLabel.textContent = `${progression.totalXp} XP · ${progression.xpToNext} lagi`;
  if (dom.sidebarCountriesLabel) dom.sidebarCountriesLabel.textContent = `${overview.visitedCount}/48 negara`;
  if (dom.sidebarXpFill) dom.sidebarXpFill.style.width = `${Math.max(4, Math.min(100, progression.progressPct))}%`;

  const nextAction = getNextExpeditionAction({
    selectedCountryId: state.selectedMapId || currentCountry()?.id,
    catalogById: state.catalogById,
    overview,
    conqueredIds,
    visitedIds: extras.visitedCountries || [],
  });
  if (dom.sidebarNaraAvatar) {
    const pose = getNaraPose(nextAction.pose);
    if (dom.sidebarNaraAvatar.getAttribute('src') !== pose.src) dom.sidebarNaraAvatar.src = pose.src;
    dom.sidebarNaraAvatar.alt = pose.alt;
  }
  if (dom.sidebarMissionKicker) dom.sidebarMissionKicker.textContent = nextAction.kicker;
  if (dom.sidebarMissionTitle) dom.sidebarMissionTitle.textContent = nextAction.title;
  if (dom.sidebarMissionGo) {
    dom.sidebarMissionGo.textContent = `${nextAction.cta} →`;
    dom.sidebarMissionGo.dataset.nextView = nextAction.view;
    dom.sidebarMissionGo.dataset.nextCountry = nextAction.countryId || '';
  }

  if (dom.navAtlasCount) dom.navAtlasCount.textContent = overview.stages.atlas.badge;
  if (dom.navDeskCount) dom.navDeskCount.textContent = overview.stages.desk.badge;
  if (dom.navQuestCount) dom.navQuestCount.textContent = overview.stages.quest.badge;
  if (dom.navMinigameCount) dom.navMinigameCount.textContent = minigameSummary.badgeLabel;
  if (dom.navExpeditionCount) dom.navExpeditionCount.textContent = overview.stages.expedition.badge;

  if (dom.stageBadgeAtlas) dom.stageBadgeAtlas.textContent = overview.stages.atlas.badge;
  if (dom.stageBadgeDesk) dom.stageBadgeDesk.textContent = overview.stages.desk.badge;
  if (dom.stageSrsDue) {
    const srsDue = getSrsStats(userId)?.dueCount || 0;
    const isEn = typeof document !== 'undefined' && document.documentElement?.lang === 'en';
    dom.stageSrsDue.hidden = srsDue <= 0;
    dom.stageSrsDue.textContent = srsDue > 0 ? (isEn ? `${srsDue} due` : `${srsDue} ulas`) : '';
    dom.stageSrsDue.title = srsDue > 0
      ? (isEn ? `${srsDue} SRS ${srsDue === 1 ? 'card' : 'cards'} ready to review today` : `${srsDue} kartu SRS siap diulas hari ini`)
      : '';
  }
  if (dom.stageBadgeQuest) dom.stageBadgeQuest.textContent = overview.stages.quest.badge;
  if (dom.stageBadgeMinigame) dom.stageBadgeMinigame.textContent = minigameSummary.badgeLabel;
  if (dom.stageBadgeExpedition) dom.stageBadgeExpedition.textContent = overview.stages.expedition.badge;

  for (const [stageId, meta] of Object.entries(overview.stages)) {
    document.querySelectorAll(`[data-stage-id="${stageId}"]`).forEach(el => {
      el.dataset.done = meta.done ? 'true' : 'false';
    });
    document.querySelectorAll(`[data-after-stage="${stageId}"]`).forEach(conn => {
      conn.dataset.lit = meta.done ? 'true' : 'false';
    });
  }
  return progression;
}
