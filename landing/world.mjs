import { profileDataBase } from './i18n.mjs';
import { countrySlug } from './profile/slug.mjs';
import { getCurrentUser, logout } from './auth.mjs';
import { isMobileDevice } from './mobile-guard.mjs';

if (typeof window !== 'undefined' && typeof location !== 'undefined') {
  const bootUrl = new URL(location.href);
  if (bootUrl.searchParams.get('logout') === '1') {
    logout();
    bootUrl.searchParams.delete('logout');
    history.replaceState(history.state, '', bootUrl);
  }
}

const naraPreference = 'sapa-asia:nara-tour:v1';

export function interpolateProgress(stops, position) {
  if (stops.length === 0) return 0;
  if (position < stops[0].top) return stops[0].progress;

  for (let index = 1; index < stops.length; index++) {
    const end = stops[index];
    if (position >= end.top) continue;
    const start = stops[index - 1];
    const fraction = (position - start.top) / (end.top - start.top);
    return start.progress + fraction * (end.progress - start.progress);
  }

  return stops.at(-1).progress;
}

async function showImage(image, shouldShow = () => true) {
  const source = image?.getAttribute('src') || image?.dataset.src;
  if (!source) return false;
  image.loading = 'eager';
  if (!image.getAttribute('src')) image.src = source;

  try {
    await image.decode();
    if (shouldShow()) image.hidden = false;
    return true;
  } catch {
    image.removeAttribute('src');
    return false;
  }
}

export function readCountryCatalog(payload) {
  const countries = payload?.countries;
  if (!Array.isArray(countries) || countries.length !== 48) throw new TypeError('Katalog negara tidak lengkap.');
  const ids = new Set();
  return countries.map(country => {
    const { id, name, region, labelCoordinates } = country ?? {};
    if (typeof id !== 'string' || !/^[A-Z]{3}$/.test(id) || ids.has(id)
      || typeof name !== 'string' || !name.trim() || typeof region !== 'string' || !region.trim()) {
      throw new TypeError('Katalog negara tidak valid.');
    }
    ids.add(id);
    return { id, name, region, labelCoordinates };
  });
}

function normalizeSearch(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('id').trim();
}

export function searchCountries(countries, query) {
  const keyword = normalizeSearch(query);
  if (!keyword) return countries;
  return countries.filter(({ id, name, region }) =>
    normalizeSearch(`${name} ${region} ${id}`).includes(keyword));
}

export function isLandTap(pressed, event) {
  return Boolean(pressed && !pressed.dragged && pressed.id === event.pointerId
    && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) <= 8);
}

const tourSteps = [
  {
    sectionId: 'panorama',
    guidePos: 'top-right',
    pose: 'wave',
    title: 'Halo, aku Nara!',
    copy: 'Siap menjelajah? Kita mulai dari Himalaya, lalu pilih negara tempat kita mau singgah.',
    nextLabel: 'Terbang ke Himalaya',
    withoutRelief: { nextLabel: 'Kenali Himalaya' },
    spotlight: null,
    highlightCountry: null,
    tryCountry: null,
  },
  {
    sectionId: 'permukaan',
    guidePos: 'bottom-left',
    pose: 'peak',
    title: 'Lihat punggung Himalaya',
    copy: 'Dari sini kelihatan barisan puncak dan lembahnya. Gulir pelan untuk melihat reliefnya dari sudut lain.',
    nextLabel: 'Buka atlas',
    withoutRelief: {
      title: 'Kenali Himalaya',
      copy: 'Himalaya membentang di Asia Selatan. Dari sini, kita lanjut memilih negara tempat kita mau singgah.',
      nextLabel: 'Pilih tujuan',
    },
    spotlight: null,
    highlightCountry: null,
    tryCountry: null,
  },
  {
    sectionId: 'tujuan',
    guidePos: 'top-right',
    pose: 'map',
    title: 'Mau singgah di mana?',
    copy: 'Pilih negara di peta atau lewat tombol Cari negara di atas. Mau mulai dari Indonesia?',
    nextLabel: 'Ke meja ekspedisi',
    withoutRelief: { copy: 'Pakai tombol Cari negara di atas. Kita juga bisa langsung singgah ke Indonesia.' },
    spotlight: '.site-header [data-country-open]',
    highlightCountry: 'IDN',
    tryCountry: 'IDN',
  },
  {
    sectionId: 'perjalanan',
    guidePos: 'bottom-right',
    pose: 'stamp',
    title: 'Sampai di meja ekspedisi',
    copy: 'Coba buka Jurnal atau ikuti Peta Misi. Di Paspor, kamu bisa melihat stempel dari perjalananmu.',
    nextLabel: 'Selesai',
    spotlight: '#expedition-scene',
    highlightCountry: null,
    tryCountry: null,
  },
];

function bindNaraTourEvents(dom, state, { open, render, closeGuide, collapseGreeter, updateTourCopy, canOpen, selectCountryById }, signal) {
  dom.greeterCard?.addEventListener('click', () => open(dom.greeterCard), { signal });
  dom.greeterPill?.addEventListener('click', () => open(dom.greeterPill), { signal });
  dom.greeterDismiss?.addEventListener('click', () => { collapseGreeter(); dom.greeterPill?.focus({ preventScroll: true }); }, { signal });
  dom.tryBtn?.addEventListener('click', () => { const id = tourSteps[state.currentStep]?.tryCountry; if (id) selectCountryById?.(id, dom.tryBtn); }, { signal });
  dom.back.addEventListener('click', () => {
    if (state.currentStep === 0) return;
    state.currentStep--; render(true);
    if (state.currentStep === 0) dom.next.focus({ preventScroll: true });
  }, { signal });
  dom.next.addEventListener('click', () => {
    if (state.currentStep < tourSteps.length - 1) { state.currentStep++; render(true); return; }
    state.focusAfterClose = document.getElementById('perjalanan') ?? dom.canvas;
    closeGuide(true);
  }, { signal });
  dom.close.addEventListener('click', () => closeGuide(false), { signal });
  window.addEventListener('sapa:world-ready', () => { if (!dom.guide.hidden) updateTourCopy(); }, { signal });
  window.addEventListener('keydown', e => { if (!dom.guide.hidden && e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) { e.preventDefault(); closeGuide(false); } }, { signal });
  dom.canvas.addEventListener('keydown', e => { if (!state.completed && !e.repeat && canOpen() && ['Enter', ' '].includes(e.key)) { e.preventDefault(); open(); } }, { signal });
}

function loadNaraPortrait(poseLoads, wavePortrait, pose) {
  if (poseLoads.has(pose)) return poseLoads.get(pose);
  const image = new Image();
  image.className = wavePortrait.className;
  image.alt = wavePortrait.alt;
  image.src = new URL(`./media/nara-${pose}.webp`, import.meta.url).href;
  const loading = image.decode().then(() => image, () => { poseLoads.delete(pose); return wavePortrait; });
  poseLoads.set(pose, loading);
  return loading;
}

function setupNara(canvas, { canOpen, getScene, selectCountryById }, signal) {
  const [guide, step, title, copy, back, next, close] = ['nara-tour', 'nara-step', 'nara-title', 'nara-copy', 'nara-back', 'nara-next', 'nara-close'].map(id => document.getElementById(id));
  if (![guide, step, title, copy, back, next, close].every(Boolean)) return;
  const dom = {
    canvas, guide, step, title, copy, back, next, close,
    greeterCard: document.getElementById('nara-greeter-open'), greeterDismiss: document.getElementById('nara-greeter-dismiss'),
    greeterPill: document.getElementById('nara-greeter-pill'), dotsHost: document.getElementById('nara-dots'),
    tryBtn: document.getElementById('nara-try'), wavePortrait: guide.querySelector('img.nara-guide-avatar'),
  };
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)'), poseLoads = new Map();
  let completed = false;
  try { completed = localStorage.getItem(naraPreference) === 'complete'; } catch { completed = false; }
  const state = { completed, currentStep: 0, focusAfterClose: canvas, activeSpotlight: null, portrait: dom.wavePortrait };

  const collapseGreeter = () => { if (dom.greeterCard) dom.greeterCard.hidden = true; if (dom.greeterDismiss) dom.greeterDismiss.hidden = true; if (dom.greeterPill) dom.greeterPill.hidden = false; };
  const clearEffects = () => { state.activeSpotlight?.classList.remove('nara-spotlight'); state.activeSpotlight = null; getScene()?.setActiveCountry?.(null); };
  const hideTourEntry = () => { for (const h of document.querySelectorAll('.land-instruction')) h.hidden = true; collapseGreeter(); canvas.tabIndex = -1; canvas.setAttribute('aria-label', 'Daratan Asia dalam 3D.'); };
  if (state.completed) hideTourEntry();

  const updateTourCopy = () => {
    const item = tourSteps[state.currentStep], fb = getScene() ? null : item.withoutRelief;
    if (title.textContent !== (fb?.title ?? item.title)) title.textContent = fb?.title ?? item.title;
    if (copy.textContent !== (fb?.copy ?? item.copy)) copy.textContent = fb?.copy ?? item.copy;
    next.textContent = fb?.nextLabel ?? item.nextLabel;
  };
  const render = (shouldScroll = true) => {
    const item = tourSteps[state.currentStep];
    guide.dataset.guidePos = item.guidePos; guide.dataset.naraScene = String(state.currentStep);
    if (state.portrait) {
      const idx = state.currentStep, pose = item.pose;
      Promise.resolve(pose === 'wave' ? dom.wavePortrait : loadNaraPortrait(poseLoads, dom.wavePortrait, pose)).then(img => {
        if (!guide.hidden && state.currentStep === idx && img !== state.portrait) { state.portrait.replaceWith(img); state.portrait = img; }
      });
    }
    step.textContent = `Tahap ${state.currentStep + 1} dari ${tourSteps.length}`;
    updateTourCopy(); back.disabled = state.currentStep === 0;
    if (dom.tryBtn) dom.tryBtn.hidden = !item.tryCountry;
    dom.dotsHost?.querySelectorAll('span').forEach((d, idx) => { d.dataset.active = String(idx === state.currentStep); d.dataset.done = String(idx < state.currentStep); });
    clearEffects();
    if (shouldScroll && item.sectionId) document.getElementById(item.sectionId)?.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
    if (item.spotlight) { const el = document.querySelector(item.spotlight); if (el) { el.classList.add('nara-spotlight'); state.activeSpotlight = el; } }
    if (item.highlightCountry) getScene()?.setActiveCountry?.(item.highlightCountry);
  };
  const closeGuide = (markDone = false) => {
    clearEffects(); guide.hidden = true;
    if (markDone) { state.completed = true; hideTourEntry(); try { localStorage.setItem(naraPreference, 'complete'); } catch { /* ignore storage errors */ } }
    const search = document.querySelector('.site-header [data-country-open]');
    for (const el of [state.focusAfterClose, search]) {
      if (!el?.getClientRects().length || getComputedStyle(el).visibility !== 'visible') continue;
      const b = el.getBoundingClientRect();
      if (!markDone && (b.bottom <= 0 || b.top >= window.innerHeight)) continue;
      el.focus({ preventScroll: true });
      if (document.activeElement === el) break;
    }
    state.focusAfterClose = canvas;
  };
  const open = (manualTrigger = null) => {
    if (!guide.hidden || (!manualTrigger && (state.completed || !canOpen()))) return;
    state.focusAfterClose = manualTrigger ?? canvas; state.currentStep = 0; guide.hidden = false; render(true); next.focus({ preventScroll: true });
  };

  bindNaraTourEvents(dom, state, { open, render, closeGuide, collapseGreeter, updateTourCopy, canOpen, selectCountryById }, signal);
  signal.addEventListener('abort', clearEffects, { once: true });
  return open;
}

export function atlasCameraState(stops, anchor, reducedMotion) {
  const progress = interpolateProgress(stops, anchor);
  const atlas = stops.length > 1 && progress >= 0.985;
  const panorama = progress <= 0.05;
  return { progress: reducedMotion ? Number(atlas) : progress, atlas, panorama };
}

export function easeCameraValue(current, target, elapsed) {
  const remaining = (current - target) * 2 ** (-elapsed / 36);
  return Math.abs(remaining) < 0.0015 ? target : target + remaining;
}

export function storyChapter(progress) {
  if (progress < 0.34) return 'panorama';
  return progress < 0.85 ? 'permukaan' : 'tujuan';
}

export function atlasSelectionLocation(address, id) {
  const url = new URL(address);
  if (id === null) {
    url.searchParams.delete('negara');
  } else if (/^[A-Z]{3}$/.test(id)) {
    url.searchParams.set('negara', id);
    url.hash = 'tujuan';
  }
  return url;
}

function appendSearchProfileBadge(nameGroup) {
  const badge = document.createElement('em');
  badge.className = 'country-badge';
  badge.textContent = 'Profil lengkap';
  nameGroup.append(badge);
}

function renderCountrySearchListDom({ results, status, surprise, filtersHost }, state, matches) {
  const mixed = Boolean(state.countries && state.completeIds?.size && state.completeIds.size < state.countries.length);
  if (filtersHost) {
    for (const button of filtersHost.querySelectorAll('button[data-filter]')) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === state.activeFilter));
      if (button.dataset.filter === 'complete') {
        button.hidden = !mixed;
        if (!button.hidden) button.textContent = `Profil lengkap (${state.completeIds.size})`;
      } else if (button.dataset.filter === 'all' && state.countries) {
        button.textContent = `Semua (${state.countries.length})`;
      }
    }
  }
  results.replaceChildren();
  if (surprise) surprise.disabled = matches.length === 0;
  if (!state.countries) return;
  status.textContent = matches.length ? matches.length + ' negara ditemukan' : 'Negara tidak ditemukan.';
  const items = document.createDocumentFragment();
  for (const country of matches) {
    const item = document.createElement('li'), button = document.createElement('button'), nameWrap = document.createElement('span'), name = document.createElement('strong'), region = document.createElement('span');
    button.type = 'button'; button.dataset.countryId = country.id; nameWrap.className = 'country-name-group';
    name.textContent = country.name; nameWrap.append(name);
    if (mixed && state.completeIds.has(country.id)) appendSearchProfileBadge(nameWrap);
    region.textContent = country.region; button.append(nameWrap, region); item.append(button); items.append(item);
  }
  results.append(items);
}

function setupCountrySearch(loadCountries, selectCountry, clearHover, signal) {
  const [dialog, input, results, status, close] = ['world-country-search', 'world-country-input', 'world-country-results', 'world-country-status', 'world-country-close'].map(id => document.getElementById(id));
  if (![dialog, input, results, status, close].every(Boolean)) return;
  const dom = { dialog, input, results, status, close, filtersHost: document.getElementById('world-country-filters'), surprise: dialog.querySelector('[data-country-surprise]') };
  const state = { countries: undefined, completeIds: undefined, activeFilter: 'all', lastSelectedId: undefined, opener: null, openCount: 0 };

  const loadCompleteIds = async () => {
    try {
      const r = await fetch('/landing/profile/index.json', { signal });
      const data = r.ok ? await r.json() : null;
      return Array.isArray(data?.completeIds) ? new Set(data.completeIds) : null;
    } catch { return null; }
  };
  const matchedCountries = () => {
    if (!state.countries) return [];
    const base = state.activeFilter === 'all' ? state.countries : state.activeFilter === 'complete' ? state.countries.filter(c => state.completeIds?.has(c.id)) : state.countries.filter(c => c.region === state.activeFilter);
    return searchCountries(base, input.value);
  };
  const renderResults = () => renderCountrySearchListDom(dom, state, matchedCountries());
  const selectResult = country => {
    if (!country || !dialog.open) return;
    state.lastSelectedId = country.id; const origin = state.opener; state.opener = null;
    dialog.close(); selectCountry(country, origin);
  };

  dom.filtersHost?.addEventListener('click', e => { const b = e.target.closest('button[data-filter]'); if (b) { state.activeFilter = b.dataset.filter; renderResults(); } }, { signal });
  for (const trigger of document.querySelectorAll('[data-country-open]')) {
    trigger.addEventListener('click', async event => {
      event.preventDefault();
      if (dialog.open) return;
      state.opener = event.currentTarget; clearHover(); input.value = ''; state.activeFilter = 'all'; state.countries = state.completeIds = undefined;
      renderResults(); dialog.showModal(); input.focus();
      const request = ++state.openCount; status.textContent = 'Memuat katalog negara…';
      const metadata = loadCompleteIds(), found = await loadCountries();
      if (request !== state.openCount || !dialog.open) return;
      if (!found) { status.textContent = 'Katalog belum tersedia. Tutup, lalu buka kembali untuk mencoba lagi.'; return; }
      state.countries = found; renderResults();
      const complete = await metadata;
      if (request !== state.openCount || !dialog.open || !complete) return;
      state.completeIds = new Set(found.map(c => c.id).filter(id => complete.has(id)));
      if (state.completeIds.size && state.completeIds.size < found.length) renderResults();
    }, { signal });
  }
  input.addEventListener('input', renderResults, { signal });
  results.addEventListener('click', e => selectResult(state.countries?.find(({ id }) => id === e.target.closest('button[data-country-id]')?.dataset.countryId)), { signal });
  dom.surprise?.addEventListener('click', () => {
    const m = matchedCountries(), cand = m.length > 1 ? m.filter(c => c.id !== state.lastSelectedId) : m;
    selectResult(cand[Math.floor(Math.random() * cand.length)]);
  }, { signal });
  close.addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); dialog.close(); } }, { signal });
  dialog.addEventListener('pointerdown', e => { state.pressedBackdrop = e.target === dialog; }, { signal });
  dialog.addEventListener('click', e => { if (state.pressedBackdrop && e.target === dialog) dialog.close(); state.pressedBackdrop = false; }, { signal });
  dialog.addEventListener('close', () => { if (!dialog.open) state.opener?.focus({ preventScroll: true }); }, { signal });
}

async function loadPreviewImage(photo, id) {
  if (!photo || typeof photo.src !== 'string') return null;
  const prefix = '/landing/profile/photos/' + id + '/';
  const localPhoto = photo.src.startsWith(prefix) && /^[a-z0-9][a-z0-9-]*\.webp$/.test(photo.src.slice(prefix.length));
  if (!localPhoto && !(id === 'JPN' && photo.src === '/landing/profile/asakusa.jpg')) return null;
  if (![photo.alt, photo.author, photo.license].every(value => typeof value === 'string' && value.trim()) ||
      ![photo.sourceUrl, photo.licenseUrl].every(url => typeof url === 'string' && url.startsWith('https://'))) return null;

  const image = new Image();
  image.alt = photo.alt;
  image.draggable = false;
  image.src = photo.src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

async function showPreviewPhotoDom(dom, state, index, controller, isCurrent) {
  const photo = state.photos[index];
  if (!photo) return;
  state.photoIndex = index;
  const position = `${index + 1} / ${state.photos.length}`;
  const writeMsg = msg => { const p = document.createElement('p'); p.setAttribute('role', 'status'); p.textContent = msg; dom.photoSlot.replaceChildren(p); };
  if (dom.photoSlot.hidden) { writeMsg('Memuat foto…'); dom.photoSlot.hidden = false; }
  let image = state.photoLoads.get(index);
  if (!(image instanceof HTMLImageElement)) {
    dom.photoSlot.setAttribute('aria-busy', 'true');
    if (dom.galleryCount) dom.galleryCount.textContent = `Memuat ${position}`;
    const pending = image ?? loadPreviewImage(photo, state.selected.id);
    state.photoLoads.set(index, pending);
    image = await pending;
    if (!isCurrent(controller)) return;
    if (image) state.photoLoads.set(index, image);
    else if (state.photoLoads.get(index) === pending) state.photoLoads.delete(index);
  }
  if (state.photoIndex !== index) return;
  dom.photoSlot.removeAttribute('aria-busy');
  if (dom.galleryCount) dom.galleryCount.textContent = position;
  if (dom.galleryCaption) { dom.galleryCaption.textContent = image ? photo.caption ?? '' : ''; dom.galleryCaption.hidden = !dom.galleryCaption.textContent; }
  if (dom.galleryModification) { dom.galleryModification.textContent = image && photo.modification ? ` · ${photo.modification}` : ''; dom.galleryModification.hidden = !dom.galleryModification.textContent; }
  dom.credit.hidden = !image;
  if (!image) { writeMsg('Foto tidak dapat dimuat.'); return; }
  dom.photoSlot.replaceChildren(image);
  dom.photoSource.textContent = photo.author; dom.photoSource.href = photo.sourceUrl;
  dom.photoLicense.textContent = photo.license; dom.photoLicense.href = photo.licenseUrl;
}

function bindCountryPreviewEvents(dom, state, { canvas, getScene, onClose, advancePhoto, save }, signal) {
  dom.close.addEventListener('click', () => dom.dialog.close(), { signal });
  dom.galleryPrev?.addEventListener('click', () => advancePhoto(-1), { signal });
  dom.galleryNext?.addEventListener('click', () => advancePhoto(1), { signal });
  dom.dialog.addEventListener('keydown', e => {
    if (state.photos.length < 2 || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault(); advancePhoto(e.key === 'ArrowLeft' ? -1 : 1);
  }, { signal });
  dom.photoSlot.addEventListener('pointerdown', e => { if (e.isPrimary && e.pointerType !== 'mouse') state.swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, { signal });
  dom.dialog.addEventListener('pointerup', e => {
    if (state.swipe?.id !== e.pointerId) return;
    const dx = e.clientX - state.swipe.x, dy = e.clientY - state.swipe.y; state.swipe = undefined;
    if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.4) advancePhoto(dx < 0 ? 1 : -1);
  }, { signal });
  dom.dialog.addEventListener('pointercancel', e => { if (state.swipe?.id === e.pointerId) state.swipe = undefined; }, { signal });
  dom.dialog.addEventListener('pointerdown', e => { state.pressedBackdrop = e.target === dom.dialog; }, { signal });
  dom.dialog.addEventListener('click', e => { if (state.pressedBackdrop && e.target === dom.dialog) dom.dialog.close(); state.pressedBackdrop = false; }, { signal });
  signal.addEventListener('abort', () => state.request?.abort(), { once: true });
  dom.dialog.addEventListener('close', () => {
    if (dom.dialog.open) return;
    state.pressedBackdrop = false; state.request?.abort(); state.request = state.selected = state.swipe = undefined; state.photos = []; state.photoLoads.clear();
    dom.photoSlot.removeAttribute('aria-busy'); save(null);
    getScene()?.setActiveCountry?.(null); getScene()?.focusCountry?.(null);
    document.getElementById('world-story')?.removeAttribute('data-country-selected');
    onClose?.();
    const search = document.querySelector('.site-header [data-country-open]');
    for (const el of [state.opener, canvas, search]) { if (el?.isConnected) { el.focus({ preventScroll: true }); if (document.activeElement === el) break; } }
  }, { signal });
}

function setupCountryPreview(canvas, getScene, signal, onClose) {
  const [dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status] = [
    'country-preview', 'country-preview-name', 'country-preview-region', 'country-preview-profile', 'country-preview-close',
    'country-preview-photo', 'country-preview-credit', 'country-preview-photo-source', 'country-preview-photo-license', 'country-preview-summary', 'country-preview-status',
  ].map(id => document.getElementById(id));
  if (![dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status].every(Boolean)) return;
  const dom = {
    dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status,
    shape: document.getElementById('country-preview-silhouette'), badge: document.getElementById('country-preview-badge'),
    galleryNav: document.getElementById('country-gallery-nav'), galleryPrev: document.getElementById('country-gallery-prev'),
    galleryNext: document.getElementById('country-gallery-next'), galleryCount: document.getElementById('country-gallery-count'),
    galleryCaption: document.getElementById('country-gallery-caption'), galleryModification: document.getElementById('country-gallery-modification'),
  };
  const state = { photoLoads: new Map(), photos: [], photoIndex: 0, swipe: undefined, opener: null, selected: undefined, request: undefined, pressedBackdrop: false };
  const isCurrent = ctrl => state.request === ctrl && !ctrl.signal.aborted && dialog.open;
  const showPhoto = (idx, ctrl) => showPreviewPhotoDom(dom, state, idx, ctrl, isCurrent);
  const advancePhoto = dir => { if (state.request && state.photos.length >= 2 && dialog.open) void showPhoto((state.photoIndex + dir + state.photos.length) % state.photos.length, state.request); };
  const syncShape = () => {
    if (!state.selected || !dom.shape) return;
    const path = getScene()?.getCountrySilhouette?.(state.selected.id);
    if (path) dom.shape.setAttribute('d', path); else dom.shape.removeAttribute('d');
  };
  async function loadEditorial(country, ctrl) {
    let editorial;
    try {
      const r = await fetch(`${profileDataBase()}/data/${country.id}.json`, { signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      editorial = await r.json();
      if (editorial?.id !== country.id) throw new Error('Identitas pratinjau tidak cocok.');
    } catch { if (isCurrent(ctrl)) status.textContent = 'Ringkasan tidak dapat dimuat. Profil tetap bisa dibuka.'; return; }
    if (!isCurrent(ctrl)) return;
    if (dom.badge) { const ok = Boolean(editorial.complete); dom.badge.dataset.state = ok ? 'complete' : 'partial'; dom.badge.textContent = ok ? 'Profil lengkap' : 'Profil ringkas'; dom.badge.hidden = false; }
    const lead = typeof editorial.summary === 'string' ? editorial.summary.trim() : '';
    summary.textContent = lead; summary.hidden = !lead; status.hidden = Boolean(lead);
    if (!lead) status.textContent = 'Catatan tempat, budaya, dan frasa masih disusun.';
    state.photos = Array.isArray(editorial.photos) ? editorial.photos.filter(p => p?.src).slice(0, 4) : [];
    if (!state.photos.length && editorial.photo) state.photos = [editorial.photo];
    if (dom.galleryNav) dom.galleryNav.hidden = state.photos.length < 2;
    void showPhoto(0, ctrl);
  }
  const show = (country, origin) => {
    state.request?.abort(); state.request = new AbortController(); state.selected = country; state.opener = origin;
    name.textContent = country.name; region.textContent = country.region; profile.href = '/profil/' + countrySlug(country.name);
    (profile.querySelector('span') ?? profile).textContent = 'Buka profil ' + country.name;
    profile.hidden = false; if (dom.badge) dom.badge.hidden = true;
    state.photos = []; state.photoIndex = 0; state.photoLoads.clear(); state.swipe = undefined;
    photoSlot.hidden = true; photoSlot.removeAttribute('aria-busy'); photoSlot.replaceChildren();
    if (dom.galleryNav) dom.galleryNav.hidden = true; if (dom.galleryCaption) dom.galleryCaption.hidden = true;
    credit.hidden = true; summary.hidden = true; status.textContent = 'Memuat ringkasan…'; status.hidden = false;
    syncShape(); if (!dialog.open) dialog.showModal(); dialog.scrollTop = 0; close.focus({ preventScroll: true });
    void loadEditorial(country, state.request);
  };
  const save = id => { const url = atlasSelectionLocation(location.href, id); if (url.href !== location.href) history.replaceState(history.state, '', url); };
  bindCountryPreviewEvents(dom, state, { canvas, getScene, onClose, advancePhoto, save }, signal);
  return { show, save, syncShape, selectedId: () => dialog.open ? state.selected?.id : null };
}

const smallCountryIds = new Set(['BHR', 'BRN', 'MDV', 'PSE', 'SGP']);

function setupCountryPins(canvas, selectCountry, signal) {
  const overlay = document.getElementById('country-pins');
  if (!overlay) return null;

  const pins = new Map();
  let touchPress;

  overlay.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    const button = event.target.closest('button[data-country-pin]');
    const pin = pins.get(button?.dataset.countryPin);
    touchPress = event.isPrimary && pin
      ? { id: event.pointerId, x: event.clientX, y: event.clientY, pin }
      : undefined;
  }, { signal });
  overlay.addEventListener('pointermove', event => {
    if (touchPress?.id === event.pointerId && !isLandTap(touchPress, event)) touchPress = undefined;
  }, { signal });
  overlay.addEventListener('pointercancel', event => {
    if (touchPress?.id === event.pointerId) touchPress = undefined;
  }, { signal });
  overlay.addEventListener('pointerup', event => {
    if (touchPress?.id !== event.pointerId) return;
    const press = touchPress;
    touchPress = undefined;
    const { country, button } = press.pin;
    if (isLandTap(press, event) && button.contains(document.elementFromPoint(event.clientX, event.clientY))) {
      selectCountry(country, button);
    }
  }, { signal });
  overlay.addEventListener('click', event => {
    if (overlay.hidden || event.pointerType === 'touch') return;
    const button = event.target.closest('button[data-country-pin]');
    const pin = pins.get(button?.dataset.countryPin);
    if (pin) selectCountry(pin.country, button);
  }, { signal });

  return (enabled, catalogue, scene) => {
    overlay.hidden = !enabled || !scene?.projectCountryPoint || !catalogue;
    if (overlay.hidden) return;

    for (const country of catalogue) {
      if (!smallCountryIds.has(country.id) || !country.labelCoordinates || pins.has(country.id)) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'country-pin';
      button.dataset.countryPin = country.id;
      button.setAttribute('aria-label', 'Buka pilihan ' + country.name);
      button.title = country.name;
      overlay.append(button);
      pins.set(country.id, { country, button });
    }

    const rect = canvas.getBoundingClientRect();
    for (const { country, button } of pins.values()) {
      const point = scene.projectCountryPoint(...country.labelCoordinates);
      button.hidden = !point || point.x < rect.left || point.x > rect.right ||
        point.y < rect.top || point.y > rect.bottom;
      if (!button.hidden) {
        button.style.left = (point.x - rect.left) + 'px';
        button.style.top = (point.y - rect.top) + 'px';
      }
    }
  };
}

function positionAtlasTooltip(tooltip, cursor) {
  tooltip.hidden = false;
  const rect = tooltip.getBoundingClientRect();
  tooltip.style.left = Math.max(8, Math.min(cursor.x + 15, innerWidth - rect.width - 8)) + 'px';
  tooltip.style.top = Math.max(8, Math.min(cursor.y + 19, innerHeight - rect.height - 8)) + 'px';
}

function bindAtlasCanvasPointers(canvas, state, { getScene, preview, openNara, clearHover, updateHover, selectCountry }, signal) {
  canvas.addEventListener('pointerdown', e => {
    state.panoramaTap = undefined;
    if (e.isPrimary && e.button === 0) state.pressed = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (state.pressed?.id === e.pointerId && !isLandTap(state.pressed, e)) { state.pressed.dragged = true; clearHover(); return; }
    if (!state.atlas || e.pointerType === 'touch' || preview?.selectedId()) return;
    state.cursor = { x: e.clientX, y: e.clientY };
    if (state.hoverFrame === undefined) state.hoverFrame = window.requestAnimationFrame(updateHover);
  }, { signal });
  canvas.addEventListener('pointerup', e => {
    if (state.pressed?.id !== e.pointerId) return;
    const tapped = isLandTap(state.pressed, e); state.pressed = undefined;
    if (!tapped) return;
    if (state.atlas) {
      const id = getScene()?.pickCountry?.(e.clientX, e.clientY);
      const country = state.countries?.find(entry => entry.id === id);
      if (country) selectCountry(country, canvas);
    } else if (state.panorama) state.panoramaTap = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, { signal });
  canvas.addEventListener('click', e => {
    const tap = state.panoramaTap; state.panoramaTap = undefined;
    if (!tap || !state.panorama || e.detail === 0) return;
    if (typeof e.pointerId === 'number' && e.pointerId !== tap.id) return;
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= 8 && getScene()?.pick?.(e.clientX, e.clientY)) openNara?.();
  }, { signal });
  for (const eventType of ['pointercancel', 'pointerleave']) {
    canvas.addEventListener(eventType, e => {
      if (state.pressed?.id === e.pointerId) state.pressed = undefined;
      if (eventType === 'pointercancel' && state.panoramaTap?.id === e.pointerId) state.panoramaTap = undefined;
      clearHover();
    }, { signal });
  }
}

function setupAtlasControls(canvas, getScene, openNara, signal) {
  const tooltip = document.getElementById('country-hover');
  const state = { countries: undefined, pending: undefined, atlas: false, panorama: true, pressed: undefined, panoramaTap: undefined, cursor: undefined, hoverFrame: undefined, hoveredId: null, drawPins: null };
  const hideHover = () => { if (tooltip) tooltip.hidden = true; if (state.hoveredId) getScene()?.setActiveCountry?.(preview?.selectedId() ?? null); state.hoveredId = null; };
  const clearHover = () => { if (state.hoverFrame !== undefined) window.cancelAnimationFrame(state.hoverFrame); state.hoverFrame = state.cursor = undefined; hideHover(); };
  const updateHover = () => {
    state.hoverFrame = undefined;
    if (!state.cursor || !state.atlas || preview?.selectedId()) return;
    const scene = getScene(), id = scene?.pickCountry?.(state.cursor.x, state.cursor.y), country = state.countries?.find(e => e.id === id);
    if (!country) {
      const landHit = scene?.pick?.(state.cursor.x, state.cursor.y);
      if (landHit && landHit.latitude >= 45 && tooltip) {
        if (state.hoveredId) scene.setActiveCountry?.(preview?.selectedId() ?? null);
        state.hoveredId = null; tooltip.dataset.tone = 'context'; tooltip.textContent = 'Rusia (Siberia) · Di luar 48 negara UN M49';
        positionAtlasTooltip(tooltip, state.cursor); return;
      }
      hideHover(); return;
    }
    if (state.hoveredId !== id) scene.setActiveCountry?.(id);
    state.hoveredId = id;
    if (tooltip) { delete tooltip.dataset.tone; tooltip.textContent = country.name; positionAtlasTooltip(tooltip, state.cursor); }
  };
  const syncAtlasOverlays = () => {
    const interactive = state.atlas && !preview?.selectedId();
    state.drawPins?.(interactive, state.countries, getScene());
    if (interactive && state.cursor && state.hoverFrame === undefined) state.hoverFrame = window.requestAnimationFrame(updateHover);
  };
  const preview = setupCountryPreview(canvas, getScene, signal, syncAtlasOverlays);
  const loadCountries = () => {
    if (!state.pending) {
      state.pending = fetch(new URL('../assets/geo/country-catalog.json', import.meta.url), { signal })
        .then(async r => { if (!r.ok) throw new Error('HTTP ' + r.status); state.countries = readCountryCatalog(await r.json()); return state.countries; })
        .catch(() => { state.pending = undefined; return undefined; });
    }
    return state.pending;
  };
  const selectCountry = (country, origin) => {
    if (!preview) return;
    clearHover();
    if (!state.atlas) document.getElementById('tujuan')?.scrollIntoView({ block: 'start' });
    preview.save(country.id); preview.show(country, origin);
    const scene = getScene();
    document.getElementById('world-story')?.setAttribute('data-country-selected', 'true');
    scene?.setActiveCountry?.(country.id); scene?.focusCountry?.(country.id); state.drawPins?.(false, state.countries, scene);
  };
  state.drawPins = setupCountryPins(canvas, selectCountry, signal);
  setupCountrySearch(loadCountries, selectCountry, clearHover, signal);
  for (const quickBtn of document.querySelectorAll('[data-quick-country]')) {
    quickBtn.addEventListener('click', async event => {
      event.preventDefault();
      const id = quickBtn.dataset.quickCountry;
      if (!id) return;
      const found = (await loadCountries())?.find(entry => entry.id === id);
      if (found) selectCountry(found, quickBtn);
    }, { signal });
  }
  bindAtlasCanvasPointers(canvas, state, { getScene, preview, openNara, clearHover, updateHover, selectCountry }, signal);
  void loadCountries().then(catalogue => {
    if (signal.aborted || !catalogue) return;
    state.drawPins?.(state.atlas, catalogue, getScene());
    if (!new URL(location.href).searchParams.has('negara')) return;
    const restore = () => { if (!preview?.selectedId()) { const c = catalogue.find(e => e.id === new URL(location.href).searchParams.get('negara')); if (c) selectCountry(c, canvas); } };
    if (document.readyState === 'complete') restore(); else window.addEventListener('load', restore, { once: true, signal });
  });
  return {
    isPanorama: () => state.panorama, syncAtlasOverlays,
    async selectCountryById(id, origin) { const c = (await loadCountries())?.find(e => e.id === id); if (c) selectCountry(c, origin ?? canvas); },
    syncFrame(next) {
      state.atlas = next.atlas; state.panorama = next.panorama;
      if (!state.panorama) state.panoramaTap = undefined;
      if (!state.atlas) clearHover();
      const scene = getScene(), selected = preview?.selectedId();
      if (selected && state.atlas) { preview.syncShape(); scene?.setActiveCountry?.(selected); scene?.focusCountry?.(selected); }
      else if (!state.atlas) scene?.focusCountry?.(null);
      syncAtlasOverlays();
    },
  };
}

const STORY_CHAPTER_META = {
  panorama: { index: '01', name: 'Panorama', lat: 28.0, lon: 94.0, shot: 0 },
  permukaan: { index: '02', name: 'Himalaya', lat: 27.9, lon: 86.9, shot: 0.65 },
  tujuan: { index: '03', name: 'Atlas negara', lat: 34.0, lon: 103.0, shot: 1 },
};

function updateStoryHudDom(hud, chapter, progress, reduce, state) {
  const meta = STORY_CHAPTER_META[chapter];
  if (chapter !== state.lastHudChapter) {
    state.lastHudChapter = chapter;
    if (hud.index && meta) hud.index.textContent = meta.index;
    if (hud.name && meta) hud.name.textContent = meta.name;
  }
  const scaleStr = (0.18 + progress * 0.57).toFixed(3);
  if (hud.fill && scaleStr !== state.lastFillScale) {
    state.lastFillScale = scaleStr;
    hud.fill.style.transform = `scaleX(${scaleStr})`;
  }
  if (!hud.coords || !meta) return;
  const lat = reduce ? meta.lat : (progress < 0.65 ? 28.0 + (27.9 - 28.0) * (progress / 0.65) : 27.9 + (34.0 - 27.9) * ((progress - 0.65) / 0.35));
  const lon = reduce ? meta.lon : (progress < 0.65 ? 94.0 + (86.9 - 94.0) * (progress / 0.65) : 86.9 + (103.0 - 86.9) * ((progress - 0.65) / 0.35));
  const coordsText = `${lat.toFixed(1)}° LU · ${lon.toFixed(1)}° BT`;
  if (coordsText !== state.lastCoords) {
    state.lastCoords = coordsText;
    hud.coords.textContent = coordsText;
  }
}

function setupStoryPlayback({ story, stage, canvas, signal, renderFrame }) {
  const chapters = [...story.querySelectorAll('[data-world-stop]')].map(chapter => ({ chapter, progress: Number(chapter.dataset.worldStop) }));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hud = {
    index: document.getElementById('hud-chapter-index'),
    name: document.getElementById('hud-chapter-name'),
    fill: document.getElementById('hud-progress-fill'),
    coords: document.getElementById('hud-coords'),
    railFill: document.getElementById('story-rail-fill'),
    railBtns: [...document.querySelectorAll('[data-story-jump]')],
    scrollLine: document.getElementById('landing-scroll-line'),
  };
  const state = {
    lastHudChapter: '', lastFillScale: '', lastCoords: '', lastProgressStr: '', lastPageScroll: '', lastAtlasReady: null,
    cachedAnchor: null, canvasRect: null,
    camera: { progress: 0, atlas: false, panorama: true },
    shown: undefined, lastFrame: undefined, frame: undefined,
    measurePending: true, resizePending: false, stageInStory: undefined,
    offsetX: 0, offsetY: 0, aimX: 0, aimY: 0,
  };

  for (const btn of hud.railBtns) {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.storyJump || '');
      if (target) target.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
    }, { signal });
  }

  const updateGlobalScrollLine = () => {
    if (!hud.scrollLine) return;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll)).toFixed(4);
    if (ratio !== state.lastPageScroll) {
      state.lastPageScroll = ratio;
      hud.scrollLine.style.transform = `scaleX(${ratio})`;
    }
  };

  const refreshAnchorAndRect = () => {
    state.cachedAnchor = Number.parseFloat(window.getComputedStyle(chapters[0]?.chapter ?? stage).scrollMarginBlockStart) || 0;
    state.canvasRect = canvas.getBoundingClientRect();
  };
  const measure = () => {
    state.measurePending = false;
    updateGlobalScrollLine();
    if (state.cachedAnchor === null || state.resizePending) refreshAnchorAndRect();
    const anchor = state.cachedAnchor;
    if (stage.getBoundingClientRect().top < anchor - 2) { if (state.stageInStory !== false) renderFrame(null); state.stageInStory = false; state.shown = undefined; return; }
    state.stageInStory = true;
    state.camera = atlasCameraState(chapters.map(({ chapter, progress }) => ({ top: chapter.getBoundingClientRect().top, progress })), anchor, false);
    if (state.camera.progress >= 0.65) state.aimX = state.aimY = 0;
  };
  const requestDraw = () => { if (state.frame === undefined) state.frame = window.requestAnimationFrame(draw); };
  function draw(time) {
    state.frame = undefined;
    if (state.measurePending) measure();
    if (!state.stageInStory) { state.lastFrame = undefined; return; }
    const elapsed = state.lastFrame === undefined ? 1000 / 60 : time - state.lastFrame, reduce = motion.matches;
    const target = state.camera.atlas ? 1 : state.camera.progress;
    state.shown = reduce || state.shown === undefined ? target : easeCameraValue(state.shown, target, elapsed);
    state.offsetX = reduce ? 0 : easeCameraValue(state.offsetX, state.aimX, elapsed);
    state.offsetY = reduce ? 0 : easeCameraValue(state.offsetY, state.aimY, elapsed);
    const chapter = storyChapter(state.shown);
    if (story.dataset.worldChapter !== chapter) {
      story.dataset.worldChapter = chapter;
      for (const btn of hud.railBtns) {
        if (btn.dataset.storyJump === chapter) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      }
    }
    const progress = reduce ? STORY_CHAPTER_META[chapter].shot : state.shown;
    const progressStr = progress.toFixed(4);
    if (progressStr !== state.lastProgressStr) {
      state.lastProgressStr = progressStr;
      canvas.dataset.worldProgress = progressStr;
      if (hud.railFill) hud.railFill.style.transform = `scaleY(${Math.max(0.08, progress).toFixed(4)})`;
    }
    const interactiveAtlas = reduce ? chapter === 'tujuan' : state.shown >= 0.80;
    if (interactiveAtlas !== state.lastAtlasReady) {
      state.lastAtlasReady = interactiveAtlas;
      story.toggleAttribute('data-atlas-live', interactiveAtlas);
    }
    updateStoryHudDom(hud, chapter, progress, reduce, state);
    renderFrame({ progress, offsetX: state.offsetX, offsetY: state.offsetY, atlas: interactiveAtlas, panorama: state.camera.panorama && state.shown <= 0.05 }, state.resizePending);
    state.resizePending = false;
    const moving = state.shown !== target || (!reduce && (state.offsetX !== state.aimX || state.offsetY !== state.aimY));
    state.lastFrame = moving ? time : undefined;
    if (moving) requestDraw();
  }
  const schedule = (resize = false) => { state.measurePending = true; state.resizePending ||= resize; requestDraw(); };
  const resetAim = () => { if (state.aimX !== 0 || state.aimY !== 0) { state.aimX = state.aimY = 0; requestDraw(); } };

  const sizeObserver = new ResizeObserver(() => schedule(true));
  sizeObserver.observe(stage);
  for (const evt of ['resize', 'pageshow']) window.addEventListener(evt, () => schedule(true), { signal });
  window.addEventListener('scroll', () => schedule(), { passive: true, signal });
  window.addEventListener('hashchange', () => schedule(), { signal });
  window.addEventListener('load', () => schedule(true), { once: true, signal });
  motion.addEventListener('change', () => { state.aimX = state.aimY = 0; schedule(); }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (motion.matches || e.pointerType !== 'mouse' || e.buttons || state.camera.progress >= 0.65) return;
    const rect = state.canvasRect || canvas.getBoundingClientRect();
    if (rect.width && rect.height) { state.aimX = (e.clientX - rect.left) / rect.width * 2 - 1; state.aimY = (e.clientY - rect.top) / rect.height * 2 - 1; requestDraw(); }
  }, { passive: true, signal });
  canvas.addEventListener('pointerleave', resetAim, { signal });
  canvas.addEventListener('pointercancel', resetAim, { signal });
  signal.addEventListener('abort', () => { if (state.frame !== undefined) window.cancelAnimationFrame(state.frame); sizeObserver.disconnect(); }, { once: true });
  schedule();
  return schedule;
}

async function mountStoryWorld2D({ story, stage, canvas, poster, status, interaction, schedule, showFallback, state, signal }) {
  document.documentElement.dataset.mobile2d = 'true';
  canvas.remove();
  poster?.remove();
  const viewport = stage.querySelector('.world-viewport');
  const canvas2d = document.createElement('canvas');
  canvas2d.id = 'world-2d-canvas';
  canvas2d.className = 'world-2d-canvas';
  canvas2d.setAttribute('aria-label', 'Peta 2D Benua Asia dengan 48 negara yang dapat diketuk.');
  viewport?.prepend(canvas2d);
  const heroDesc = story.querySelector('.hero-description');
  if (heroDesc) heroDesc.textContent = 'Jelajahi 48 negara di lima kawasan. Kenali tempat, budaya, dan bahasa lewat peta 2D Asia.';
  const deskNav = document.querySelector('.site-nav a[href="#perjalanan"]');
  if (deskNav) deskNav.textContent = 'Meja';
  try {
    const [{ mountAtlas2D }, catalogRes] = await Promise.all([
      import('./atlas-2d.mjs'),
      fetch('/assets/geo/country-catalog.json').then(r => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    const byId = new Map((catalogRes?.countries ?? []).map(c => [c.id, c]));
    const atlas2d = await mountAtlas2D(canvas2d, {
      allowPanZoom: false,
      getCountryMeta: id => byId.get(id) || null,
      onSelect: id => { if (id) void interaction.selectCountryById(id, canvas2d); },
    });
    canvas2d.style.touchAction = 'pan-y pinch-zoom';
    state.scene = {
      resize: () => atlas2d.resize(),
      setProgress(p) {
        atlas2d.setScrollProgress(p);
        canvas2d.style.pointerEvents = p >= 0.78 ? 'auto' : 'none';
      },
      setActiveCountry: id => atlas2d.setActiveCountry(id),
      focusCountry: id => atlas2d.focusCountry(id),
      pickCountry: () => null,
      getCountrySilhouette: () => '',
      projectCountryPoint: () => null,
      destroy: () => atlas2d.destroy(),
    };
    state.boundariesReady = true;
    const ro = new ResizeObserver(() => atlas2d.resize());
    ro.observe(canvas2d);
    signal.addEventListener('abort', () => { ro.disconnect(); atlas2d.destroy(); }, { once: true });
    stage.dataset.worldState = '2d';
    stage.setAttribute('aria-busy', 'false');
    status.hidden = true;
    schedule();
    window.dispatchEvent(new CustomEvent('sapa:world-ready'));
  } catch { await showFallback(); }
}

async function mountStoryWorldScene({ story, stage, canvas, poster, status, interaction, schedule, showFallback, state, signal }) {
  if (isMobileDevice()) {
    await mountStoryWorld2D({ story, stage, canvas, poster, status, interaction, schedule, showFallback, state, signal });
    return;
  }
  try {
    const { mountWorld } = await import('./world-scene.mjs');
    if (signal.aborted || state.fallback) return;
    const mounted = await mountWorld(canvas, { onZoomFrame: interaction.syncAtlasOverlays, cloudStyle: 'soft' });
    if (signal.aborted || state.fallback) { mounted.destroy(); return; }
    state.scene = mounted;
    schedule();
    void mounted.countriesReady?.then(loaded => {
      if (state.scene !== mounted) return;
      state.boundariesReady = loaded;
      if (!loaded) { status.hidden = false; status.textContent = 'Batas negara tidak tersedia. Kamu tetap bisa mencari negara.'; }
      schedule();
    });
    stage.dataset.worldState = 'ready';
    if (poster) poster.hidden = true;
    stage.setAttribute('aria-busy', 'false');
    status.hidden = true;
    window.dispatchEvent(new CustomEvent('sapa:world-ready'));
  } catch { await showFallback(); }
}

function startStory() {
  const navAuthLink = document.getElementById('nav-auth-link');
  const atlasDashCta = document.getElementById('atlas-dashboard-cta');
  if (getCurrentUser()) {
    if (navAuthLink) { navAuthLink.href = '/dashboard'; navAuthLink.textContent = 'Dashboard →'; }
    if (atlasDashCta) { atlasDashCta.href = '/dashboard'; atlasDashCta.textContent = 'Buka Dashboard'; }
  }
  const story = document.getElementById('world-story'), stage = document.getElementById('world-stage'), canvas = document.getElementById('world-canvas'), poster = document.getElementById('world-poster'), status = document.getElementById('world-status');
  if (!story || !stage || !canvas || !status) return;

  const listeners = new AbortController(), { signal } = listeners;
  const state = { scene: undefined, fallback: false, boundariesReady: false };
  let openNara;
  const interaction = setupAtlasControls(canvas, () => state.scene, () => openNara?.(), signal);
  openNara = setupNara(canvas, { canOpen: () => Boolean(state.scene && interaction.isPanorama()), getScene: () => state.scene, selectCountryById: (id, origin) => interaction.selectCountryById(id, origin) }, signal);
  stage.dataset.worldState = 'loading';
  stage.setAttribute('aria-busy', 'true');
  const posterReady = showImage(poster, () => !signal.aborted && stage.dataset.worldState !== 'ready');
  const schedule = setupStoryPlayback({
    story, stage, canvas, signal,
    renderFrame(camera, resize) {
      story.toggleAttribute('data-world-atlas-ready', Boolean(state.scene && camera?.atlas && state.boundariesReady));
      if (!state.scene || !camera) {
        state.scene?.setPaused?.(true);
        interaction.syncFrame({ atlas: false, panorama: false });
        return;
      }
      state.scene.setPaused?.(false);
      if (resize) state.scene.resize();
      state.scene.setProgress(camera.progress, camera.offsetX, camera.offsetY);
      interaction.syncFrame(camera);
    },
  });
  const releaseScene = () => { const m = state.scene; state.scene = undefined; story.removeAttribute('data-world-atlas-ready'); m?.destroy(); interaction.syncFrame({ atlas: false, panorama: false }); };
  const showFallback = async () => {
    if (state.fallback || signal.aborted) return;
    state.fallback = true; releaseScene(); canvas.hidden = true; stage.dataset.worldState = 'unavailable'; stage.setAttribute('aria-busy', 'false');
    status.hidden = false; status.textContent = 'Tampilan 3D tidak tersedia. Kamu tetap bisa mencari negara.';
    if (await posterReady && !signal.aborted) { poster.hidden = false; stage.dataset.worldState = 'poster'; }
    window.dispatchEvent(new CustomEvent('sapa:world-ready'));
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); void showFallback(); }, { signal });
  window.addEventListener('pagehide', e => { if (!e.persisted) { listeners.abort(); releaseScene(); } }, { signal });
  const bootWorldScene = () => {
    void mountStoryWorldScene({ story, stage, canvas, poster, status, interaction, schedule, showFallback, state, signal });
  };
  const hashId = location.hash ? location.hash.slice(1) : '';
  const hashTarget = hashId && !['panorama', 'permukaan', 'tujuan', 'world-story'].includes(hashId)
    ? document.getElementById(hashId)
    : null;
  const deferForBelowFold = Boolean(
    (hashTarget && hashTarget.getBoundingClientRect().top > story.getBoundingClientRect().bottom - 80)
    || story.getBoundingClientRect().bottom < -400,
  );
  if (!deferForBelowFold || typeof IntersectionObserver === 'undefined') {
    bootWorldScene();
  } else {
    const attachStoryObserver = () => {
      if (signal.aborted) return;
      if (story.getBoundingClientRect().bottom >= -200) {
        bootWorldScene();
        return;
      }
      const storyObserver = new IntersectionObserver(entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        storyObserver.disconnect();
        bootWorldScene();
      }, { rootMargin: '420px 0px' });
      storyObserver.observe(story);
      signal.addEventListener('abort', () => storyObserver.disconnect(), { once: true });
    };
    if (document.readyState === 'complete') {
      requestAnimationFrame(attachStoryObserver);
    } else {
      window.addEventListener('load', () => requestAnimationFrame(attachStoryObserver), { once: true, signal });
    }
  }
}

if (typeof document !== 'undefined') startStory();
