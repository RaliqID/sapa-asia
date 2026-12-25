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

function setupNara(canvas, { canOpen, getScene, selectCountryById }, signal) {
  const [guide, step, title, copy, back, next, close] = [
    'nara-tour', 'nara-step', 'nara-title', 'nara-copy', 'nara-back', 'nara-next', 'nara-close',
  ].map(id => document.getElementById(id));
  if (![guide, step, title, copy, back, next, close].every(Boolean)) return;

  const greeterCard = document.getElementById('nara-greeter-open');
  const greeterDismiss = document.getElementById('nara-greeter-dismiss');
  const greeterPill = document.getElementById('nara-greeter-pill');
  const dotsHost = document.getElementById('nara-dots');
  const tryBtn = document.getElementById('nara-try');
  const wavePortrait = guide.querySelector('img.nara-guide-avatar');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const poseLoads = new Map();

  let completed = false;
  let currentStep = 0;
  let focusAfterClose = canvas;
  let activeSpotlight = null;
  let portrait = wavePortrait;

  try {
    completed = localStorage.getItem(naraPreference) === 'complete';
  } catch {
    completed = false;
  }

  function collapseGreeter() {
    if (greeterCard) greeterCard.hidden = true;
    if (greeterDismiss) greeterDismiss.hidden = true;
    if (greeterPill) greeterPill.hidden = false;
  }

  function clearEffects() {
    activeSpotlight?.classList.remove('nara-spotlight');
    activeSpotlight = null;
    getScene()?.setActiveCountry?.(null);
  }

  function hideTourEntry() {
    for (const hint of document.querySelectorAll('.land-instruction')) hint.hidden = true;
    collapseGreeter();
    canvas.tabIndex = -1;
    canvas.setAttribute('aria-label', 'Daratan Asia dalam 3D.');
  }

  if (completed) hideTourEntry();

  function applyStepEffects(item, shouldScroll) {
    clearEffects();
    if (shouldScroll && item.sectionId) {
      const targetSection = document.getElementById(item.sectionId);
      if (targetSection) {
        targetSection.scrollIntoView({
          block: 'start',
          behavior: motion.matches ? 'instant' : 'smooth',
        });
      }
    }
    if (item.spotlight) {
      const targetEl = document.querySelector(item.spotlight);
      if (targetEl) {
        targetEl.classList.add('nara-spotlight');
        activeSpotlight = targetEl;
      }
    }
    if (item.highlightCountry) {
      getScene()?.setActiveCountry?.(item.highlightCountry);
    }
  }

  function loadPortrait(pose) {
    if (poseLoads.has(pose)) return poseLoads.get(pose);
    const image = new Image();
    image.className = wavePortrait.className;
    image.alt = wavePortrait.alt;
    image.src = new URL(`./media/nara-${pose}.webp`, import.meta.url).href;
    const loading = image.decode().then(() => image, () => {
      poseLoads.delete(pose);
      return wavePortrait;
    });
    poseLoads.set(pose, loading);
    return loading;
  }

  async function showPortrait(index) {
    if (!portrait) return;
    const pose = tourSteps[index].pose;
    const image = pose === 'wave' ? wavePortrait : await loadPortrait(pose);
    if (guide.hidden || currentStep !== index || image === portrait) return;
    portrait.replaceWith(image);
    portrait = image;
  }

  function updateTourCopy() {
    const item = tourSteps[currentStep];
    const fallbackCopy = getScene() ? null : item.withoutRelief;
    const heading = fallbackCopy?.title ?? item.title;
    const line = fallbackCopy?.copy ?? item.copy;
    if (title.textContent !== heading) title.textContent = heading;
    if (copy.textContent !== line) copy.textContent = line;
    next.textContent = fallbackCopy?.nextLabel ?? item.nextLabel;
  }

  function render(shouldScroll = true) {
    const item = tourSteps[currentStep];
    guide.dataset.guidePos = item.guidePos;
    guide.dataset.naraScene = String(currentStep);
    void showPortrait(currentStep);
    step.textContent = `Tahap ${currentStep + 1} dari ${tourSteps.length}`;
    updateTourCopy();
    back.disabled = currentStep === 0;
    if (tryBtn) tryBtn.hidden = !item.tryCountry;
    if (dotsHost) {
      const dots = dotsHost.querySelectorAll('span');
      dots.forEach((dot, idx) => {
        dot.dataset.active = String(idx === currentStep);
        dot.dataset.done = String(idx < currentStep);
      });
    }
    applyStepEffects(item, shouldScroll);
  }

  function closeGuide(markDone = false) {
    clearEffects();
    guide.hidden = true;
    if (markDone) {
      completed = true;
      hideTourEntry();
      try {
        localStorage.setItem(naraPreference, 'complete');
      } catch {
        // Ignore storage errors in restricted browsing modes.
      }
    }
    const search = document.querySelector('.site-header [data-country-open]');
    for (const element of [focusAfterClose, search]) {
      if (!element?.getClientRects().length || getComputedStyle(element).visibility !== 'visible') continue;
      const bounds = element.getBoundingClientRect();
      if (!markDone && (bounds.bottom <= 0 || bounds.top >= window.innerHeight)) continue;
      element.focus({ preventScroll: true });
      if (document.activeElement === element) break;
    }
    focusAfterClose = canvas;
  }

  function open(manualTrigger = null) {
    if (!guide.hidden) return;
    if (!manualTrigger && (completed || !canOpen())) return;
    focusAfterClose = manualTrigger ?? canvas;
    currentStep = 0;
    guide.hidden = false;
    render(true);
    next.focus({ preventScroll: true });
  }

  greeterCard?.addEventListener('click', () => open(greeterCard), { signal });
  greeterPill?.addEventListener('click', () => open(greeterPill), { signal });
  greeterDismiss?.addEventListener('click', () => {
    collapseGreeter();
    greeterPill?.focus({ preventScroll: true });
  }, { signal });

  tryBtn?.addEventListener('click', () => {
    const countryId = tourSteps[currentStep]?.tryCountry;
    if (countryId) selectCountryById?.(countryId, tryBtn);
  }, { signal });

  back.addEventListener('click', () => {
    if (currentStep === 0) return;
    currentStep--;
    render(true);
    if (currentStep === 0) next.focus({ preventScroll: true });
  }, { signal });

  next.addEventListener('click', () => {
    if (currentStep < tourSteps.length - 1) {
      currentStep++;
      render(true);
      return;
    }
    focusAfterClose = document.getElementById('perjalanan') ?? canvas;
    closeGuide(true);
  }, { signal });

  close.addEventListener('click', () => closeGuide(false), { signal });

  window.addEventListener('sapa:world-ready', () => {
    if (!guide.hidden) updateTourCopy();
  }, { signal });

  window.addEventListener('keydown', event => {
    if (!guide.hidden && event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      closeGuide(false);
    }
  }, { signal });

  canvas.addEventListener('keydown', event => {
    if (completed || event.repeat || !canOpen() || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    open();
  }, { signal });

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

function setupCountrySearch(loadCountries, selectCountry, clearHover, signal) {
  const [dialog, input, results, status, close] = [
    'world-country-search', 'world-country-input', 'world-country-results',
    'world-country-status', 'world-country-close',
  ].map(id => document.getElementById(id));
  if (![dialog, input, results, status, close].every(Boolean)) return;

  const filtersHost = document.getElementById('world-country-filters');
  const surprise = dialog.querySelector('[data-country-surprise]');
  let countries;
  let completeIds;
  let activeFilter = 'all';
  let lastSelectedId;
  let opener;
  let openCount = 0;

  async function loadCompleteIds() {
    try {
      const response = await fetch('/landing/profile/index.json', { signal });
      if (!response.ok) return null;
      const data = await response.json();
      return Array.isArray(data?.completeIds) ? new Set(data.completeIds) : null;
    } catch {
      return null;
    }
  }

  function hasMixedProfiles() {
    return Boolean(countries && completeIds?.size && completeIds.size < countries.length);
  }

  function syncFilters() {
    if (!filtersHost) return;
    for (const button of filtersHost.querySelectorAll('button[data-filter]')) {
      const isActive = button.dataset.filter === activeFilter;
      button.setAttribute('aria-pressed', String(isActive));
      if (button.dataset.filter === 'complete') {
        button.hidden = !hasMixedProfiles();
        if (!button.hidden) button.textContent = `Profil lengkap (${completeIds.size})`;
      } else if (button.dataset.filter === 'all' && countries) {
        button.textContent = `Semua (${countries.length})`;
      }
    }
  }

  function matchedCountries() {
    if (!countries) return [];
    const baseList = activeFilter === 'all'
      ? countries
      : activeFilter === 'complete'
        ? countries.filter(country => completeIds?.has(country.id))
        : countries.filter(country => country.region === activeFilter);
    return searchCountries(baseList, input.value);
  }

  function appendProfileBadge(nameGroup) {
    const badge = document.createElement('em');
    badge.className = 'country-badge';
    badge.textContent = 'Profil lengkap';
    nameGroup.append(badge);
  }

  function renderResults() {
    const matches = matchedCountries();
    results.replaceChildren();
    if (surprise) surprise.disabled = matches.length === 0;
    if (!countries) return;
    status.textContent = matches.length ? matches.length + ' negara ditemukan' : 'Negara tidak ditemukan.';
    const showBadges = hasMixedProfiles();
    const items = document.createDocumentFragment();
    for (const country of matches) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const nameWrap = document.createElement('span');
      const name = document.createElement('strong');
      const region = document.createElement('span');
      button.type = 'button';
      button.dataset.countryId = country.id;
      nameWrap.className = 'country-name-group';
      name.textContent = country.name;
      nameWrap.append(name);
      if (showBadges && completeIds.has(country.id)) {
        appendProfileBadge(nameWrap);
      }
      region.textContent = country.region;
      button.append(nameWrap, region);
      item.append(button);
      items.append(item);
    }
    results.append(items);
  }

  filtersHost?.addEventListener('click', event => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    activeFilter = button.dataset.filter;
    syncFilters();
    renderResults();
  }, { signal });

  for (const trigger of document.querySelectorAll('[data-country-open]')) {
    trigger.addEventListener('click', async event => {
      event.preventDefault();
      if (dialog.open) return;
      opener = event.currentTarget;
      clearHover();
      input.value = '';
      activeFilter = 'all';
      countries = undefined;
      completeIds = undefined;
      renderResults();
      syncFilters();
      dialog.showModal();
      input.focus();
      const request = ++openCount;
      status.textContent = 'Memuat katalog negara…';
      const metadata = loadCompleteIds();
      const found = await loadCountries();
      if (request !== openCount || !dialog.open) return;
      if (!found) {
        status.textContent = 'Katalog belum tersedia. Tutup, lalu buka kembali untuk mencoba lagi.';
        return;
      }
      countries = found;
      syncFilters();
      renderResults();

      const complete = await metadata;
      if (request !== openCount || !dialog.open || !complete) return;
      completeIds = new Set(found.map(country => country.id).filter(id => complete.has(id)));
      if (!hasMixedProfiles()) return;
      syncFilters();
      for (const nameGroup of results.querySelectorAll('button[data-country-id] .country-name-group')) {
        if (completeIds.has(nameGroup.parentElement.dataset.countryId)) appendProfileBadge(nameGroup);
      }
    }, { signal });
  }

  function selectResult(country) {
    if (!country || !dialog.open) return;
    lastSelectedId = country.id;
    const origin = opener;
    opener = null;
    dialog.close();
    selectCountry(country, origin);
  }

  input.addEventListener('input', renderResults, { signal });
  results.addEventListener('click', event => {
    const button = event.target.closest('button[data-country-id]');
    selectResult(countries?.find(({ id }) => id === button?.dataset.countryId));
  }, { signal });
  surprise?.addEventListener('click', () => {
    const matches = matchedCountries();
    const candidates = matches.length > 1 ? matches.filter(country => country.id !== lastSelectedId) : matches;
    selectResult(candidates[Math.floor(Math.random() * candidates.length)]);
  }, { signal });
  close.addEventListener('click', () => dialog.close(), { signal });
  dialog.addEventListener('close', () => {
    if (!dialog.open) opener?.focus({ preventScroll: true });
  }, { signal });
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

function setupCountryPreview(canvas, getScene, signal, onClose) {
  const [dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status] = [
    'country-preview', 'country-preview-name', 'country-preview-region',
    'country-preview-profile', 'country-preview-close',
    'country-preview-photo', 'country-preview-credit', 'country-preview-photo-source',
    'country-preview-photo-license', 'country-preview-summary', 'country-preview-status',
  ].map(id => document.getElementById(id));
  if (![dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status].every(Boolean)) return;

  const shape = document.getElementById('country-preview-silhouette');
  const badge = document.getElementById('country-preview-badge');
  const galleryNav = document.getElementById('country-gallery-nav');
  const galleryPrev = document.getElementById('country-gallery-prev');
  const galleryNext = document.getElementById('country-gallery-next');
  const galleryCount = document.getElementById('country-gallery-count');
  const galleryCaption = document.getElementById('country-gallery-caption');
  const galleryModification = document.getElementById('country-gallery-modification');
  const photoLoads = new Map();
  let photos = [];
  let photoIndex = 0;
  let swipe;
  let opener;
  let selected;
  let request;
  let pressedBackdrop = false;

  function isCurrent(controller) {
    return request === controller && !controller.signal.aborted && dialog.open;
  }

  function photoMessage(message) {
    const note = document.createElement('p');
    note.setAttribute('role', 'status');
    note.textContent = message;
    photoSlot.replaceChildren(note);
  }

  async function showPhoto(index, controller) {
    const photo = photos[index];
    if (!photo) return;
    photoIndex = index;
    const position = `${index + 1} / ${photos.length}`;
    if (photoSlot.hidden) {
      photoMessage('Memuat foto…');
      photoSlot.hidden = false;
    }
    let image = photoLoads.get(index);
    if (!(image instanceof HTMLImageElement)) {
      photoSlot.setAttribute('aria-busy', 'true');
      if (galleryCount) galleryCount.textContent = `Memuat ${position}`;
      const pending = image ?? loadPreviewImage(photo, selected.id);
      photoLoads.set(index, pending);
      image = await pending;
      if (!isCurrent(controller)) return;
      if (image) photoLoads.set(index, image);
      else if (photoLoads.get(index) === pending) photoLoads.delete(index);
    }
    if (photoIndex !== index) return;

    photoSlot.removeAttribute('aria-busy');
    if (galleryCount) galleryCount.textContent = position;
    if (galleryCaption) {
      galleryCaption.textContent = image ? photo.caption ?? '' : '';
      galleryCaption.hidden = !galleryCaption.textContent;
    }
    if (galleryModification) {
      galleryModification.textContent = image && photo.modification ? ` · ${photo.modification}` : '';
      galleryModification.hidden = !galleryModification.textContent;
    }
    credit.hidden = !image;
    if (!image) {
      photoMessage('Foto tidak dapat dimuat.');
      return;
    }
    photoSlot.replaceChildren(image);
    photoSource.textContent = photo.author;
    photoSource.href = photo.sourceUrl;
    photoLicense.textContent = photo.license;
    photoLicense.href = photo.licenseUrl;
  }

  function advancePhoto(direction) {
    if (!request || photos.length < 2 || !dialog.open) return;
    const index = (photoIndex + direction + photos.length) % photos.length;
    void showPhoto(index, request);
  }

  async function loadEditorial(country, controller) {
    let editorial;
    try {
      const response = await fetch('/landing/profile/data/' + country.id + '.json', { signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      editorial = await response.json();
      if (editorial?.id !== country.id) throw new Error('Identitas pratinjau tidak cocok.');
    } catch {
      if (isCurrent(controller)) status.textContent = 'Ringkasan tidak dapat dimuat. Profil tetap bisa dibuka.';
      return;
    }

    if (!isCurrent(controller)) return;
    if (badge) {
      const isComplete = Boolean(editorial.complete);
      badge.dataset.state = isComplete ? 'complete' : 'partial';
      badge.textContent = isComplete ? 'Profil lengkap' : 'Profil ringkas';
      badge.hidden = false;
    }
    const lead = typeof editorial.summary === 'string' ? editorial.summary.trim() : '';
    summary.textContent = lead;
    summary.hidden = !lead;
    status.hidden = Boolean(lead);
    if (!lead) status.textContent = 'Catatan tempat, budaya, dan frasa masih disusun.';

    photos = Array.isArray(editorial.photos) ? editorial.photos.filter(photo => photo?.src).slice(0, 4) : [];
    if (!photos.length && editorial.photo) photos = [editorial.photo];
    if (galleryNav) galleryNav.hidden = photos.length < 2;
    void showPhoto(0, controller);
  }

  function syncShape() {
    if (!selected || !shape) return;
    const path = getScene()?.getCountrySilhouette?.(selected.id);
    if (path) shape.setAttribute('d', path);
    else shape.removeAttribute('d');
  }

  function show(country, origin) {
    request?.abort();
    request = new AbortController();
    selected = country;
    opener = origin;
    name.textContent = country.name;
    region.textContent = country.region;
    profile.href = '/profil/' + countrySlug(country.name);
    const label = profile.querySelector('span') ?? profile;
    label.textContent = 'Buka profil ' + country.name;
    profile.hidden = false;
    if (badge) badge.hidden = true;
    photos = [];
    photoIndex = 0;
    photoLoads.clear();
    swipe = undefined;
    photoSlot.hidden = true;
    photoSlot.removeAttribute('aria-busy');
    photoSlot.replaceChildren();
    if (galleryNav) galleryNav.hidden = true;
    if (galleryCaption) galleryCaption.hidden = true;
    credit.hidden = true;
    summary.hidden = true;
    status.textContent = 'Memuat ringkasan…';
    status.hidden = false;
    syncShape();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
    void loadEditorial(country, request);
  }

  function save(id) {
    const url = atlasSelectionLocation(location.href, id);
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  close.addEventListener('click', () => dialog.close(), { signal });
  galleryPrev?.addEventListener('click', () => advancePhoto(-1), { signal });
  galleryNext?.addEventListener('click', () => advancePhoto(1), { signal });
  dialog.addEventListener('keydown', event => {
    if (photos.length < 2 || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    advancePhoto(event.key === 'ArrowLeft' ? -1 : 1);
  }, { signal });
  photoSlot.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType !== 'mouse') {
      swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }, { signal });
  dialog.addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.4) advancePhoto(dx < 0 ? 1 : -1);
  }, { signal });
  dialog.addEventListener('pointercancel', event => {
    if (swipe?.id === event.pointerId) swipe = undefined;
  }, { signal });
  dialog.addEventListener('pointerdown', event => {
    pressedBackdrop = event.target === dialog;
  }, { signal });
  dialog.addEventListener('click', event => {
    if (pressedBackdrop && event.target === dialog) dialog.close();
    pressedBackdrop = false;
  }, { signal });
  signal.addEventListener('abort', () => request?.abort(), { once: true });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    pressedBackdrop = false;
    request?.abort();
    request = undefined;
    selected = undefined;
    photos = [];
    photoLoads.clear();
    swipe = undefined;
    photoSlot.removeAttribute('aria-busy');
    save(null);
    getScene()?.setActiveCountry?.(null);
    getScene()?.focusCountry?.(null);
    document.getElementById('world-story')?.removeAttribute('data-country-selected');
    onClose?.();
    const search = document.querySelector('.site-header [data-country-open]');
    for (const element of [opener, canvas, search]) {
      if (!element?.isConnected) continue;
      element.focus({ preventScroll: true });
      if (document.activeElement === element) break;
    }
  }, { signal });
  return { show, save, syncShape, selectedId: () => dialog.open ? selected?.id : null };
}

const smallCountryIds = new Set(['BHR', 'BRN', 'MDV', 'PSE', 'SGP']);

function setupCountryPins(canvas, selectCountry, signal) {
  const overlay = document.getElementById('country-pins');
  if (!overlay) return () => {};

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

function setupAtlasControls(canvas, getScene, openNara, signal) {
  const tooltip = document.getElementById('country-hover');
  let countries;
  let pending;
  let atlas = false;
  let panorama = true;
  let pressed;
  let panoramaTap;
  let cursor;
  let hoverFrame;
  let hoveredId = null;
  let drawPins = () => {};
  const preview = setupCountryPreview(canvas, getScene, signal, syncAtlasOverlays);

  function loadCountries() {
    if (!pending) {
      pending = fetch(new URL('../assets/geo/country-catalog.json', import.meta.url), { signal })
        .then(async response => {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          countries = readCountryCatalog(await response.json());
          return countries;
        }).catch(() => {
          pending = undefined;
          return undefined;
        });
    }
    return pending;
  }

  function hideHover() {
    if (tooltip) tooltip.hidden = true;
    if (hoveredId) getScene()?.setActiveCountry?.(preview?.selectedId() ?? null);
    hoveredId = null;
  }

  function clearHover() {
    if (hoverFrame !== undefined) window.cancelAnimationFrame(hoverFrame);
    hoverFrame = undefined;
    cursor = undefined;
    hideHover();
  }

  function syncAtlasOverlays() {
    const interactive = atlas && !preview?.selectedId();
    drawPins(interactive, countries, getScene());
    if (interactive && cursor && hoverFrame === undefined) {
      hoverFrame = window.requestAnimationFrame(updateHover);
    }
  }

  function updateHover() {
    hoverFrame = undefined;
    if (!cursor || !atlas || preview?.selectedId()) return;
    const scene = getScene();
    const id = scene?.pickCountry?.(cursor.x, cursor.y);
    const country = countries?.find(entry => entry.id === id);
    if (!country) {
      const landHit = scene?.pick?.(cursor.x, cursor.y);
      if (landHit && landHit.latitude >= 45 && tooltip) {
        if (hoveredId) scene.setActiveCountry?.(preview?.selectedId() ?? null);
        hoveredId = null;
        tooltip.dataset.tone = 'context';
        tooltip.textContent = 'Rusia (Siberia) · Di luar 48 negara UN M49';
        tooltip.hidden = false;
        const rect = tooltip.getBoundingClientRect();
        tooltip.style.left = Math.max(8, Math.min(cursor.x + 15, innerWidth - rect.width - 8)) + 'px';
        tooltip.style.top = Math.max(8, Math.min(cursor.y + 19, innerHeight - rect.height - 8)) + 'px';
        return;
      }
      hideHover();
      return;
    }
    if (hoveredId !== id) scene.setActiveCountry?.(id);
    hoveredId = id;
    if (!tooltip) return;
    delete tooltip.dataset.tone;
    tooltip.textContent = country.name;
    tooltip.hidden = false;
    const rect = tooltip.getBoundingClientRect();
    tooltip.style.left = Math.max(8, Math.min(cursor.x + 15, innerWidth - rect.width - 8)) + 'px';
    tooltip.style.top = Math.max(8, Math.min(cursor.y + 19, innerHeight - rect.height - 8)) + 'px';
  }

  function selectCountry(country, origin) {
    if (!preview) return;
    clearHover();
    if (!atlas) document.getElementById('tujuan')?.scrollIntoView({ block: 'start' });
    preview.save(country.id);
    preview.show(country, origin);
    const scene = getScene();
    document.getElementById('world-story')?.setAttribute('data-country-selected', 'true');
    scene?.setActiveCountry?.(country.id);
    scene?.focusCountry?.(country.id);
    drawPins(false, countries, scene);
  }

  drawPins = setupCountryPins(canvas, selectCountry, signal);
  setupCountrySearch(loadCountries, selectCountry, clearHover, signal);

  canvas.addEventListener('pointerdown', event => {
    panoramaTap = undefined;
    if (!event.isPrimary || event.button !== 0) return;
    pressed = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }, { signal });
  canvas.addEventListener('pointermove', event => {
    if (pressed?.id === event.pointerId && !isLandTap(pressed, event)) {
      pressed.dragged = true;
      clearHover();
      return;
    }
    if (!atlas || event.pointerType === 'touch' || preview?.selectedId()) return;
    cursor = { x: event.clientX, y: event.clientY };
    if (hoverFrame === undefined) hoverFrame = window.requestAnimationFrame(updateHover);
  }, { signal });
  canvas.addEventListener('pointerup', event => {
    if (pressed?.id !== event.pointerId) return;
    const tapped = isLandTap(pressed, event);
    pressed = undefined;
    if (!tapped) return;
    const scene = getScene();
    if (atlas) {
      const id = scene?.pickCountry?.(event.clientX, event.clientY);
      const country = countries?.find(entry => entry.id === id);
      if (country) selectCountry(country, canvas);
    } else if (panorama) {
      panoramaTap = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
  }, { signal });
  canvas.addEventListener('click', event => {
    const tap = panoramaTap;
    panoramaTap = undefined;
    if (!tap || !panorama || event.detail === 0) return;
    if (typeof event.pointerId === 'number' && event.pointerId !== tap.id) return;
    if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8) return;
    if (getScene()?.pick?.(event.clientX, event.clientY)) openNara?.();
  }, { signal });
  for (const eventType of ['pointercancel', 'pointerleave']) {
    canvas.addEventListener(eventType, event => {
      if (pressed?.id === event.pointerId) pressed = undefined;
      if (eventType === 'pointercancel' && panoramaTap?.id === event.pointerId) panoramaTap = undefined;
      clearHover();
    }, { signal });
  }

  void loadCountries().then(catalogue => {
    if (signal.aborted || !catalogue) return;
    drawPins(atlas, catalogue, getScene());
    if (!new URL(location.href).searchParams.has('negara')) return;

    const restoreSelection = () => {
      if (preview?.selectedId()) return;
      const id = new URL(location.href).searchParams.get('negara');
      const country = catalogue.find(entry => entry.id === id);
      if (country) selectCountry(country, canvas);
    };
    if (document.readyState === 'complete') restoreSelection();
    else window.addEventListener('load', restoreSelection, { once: true, signal });
  });

  return {
    isPanorama: () => panorama,
    syncAtlasOverlays,
    async selectCountryById(id, origin) {
      const catalogue = await loadCountries();
      const country = catalogue?.find(entry => entry.id === id);
      if (country) selectCountry(country, origin ?? canvas);
    },
    syncFrame(next) {
      atlas = next.atlas;
      panorama = next.panorama;
      if (!panorama) panoramaTap = undefined;
      if (!atlas) clearHover();
      const scene = getScene();
      const selected = preview?.selectedId();
      if (selected && atlas) {
        preview.syncShape();
        scene?.setActiveCountry?.(selected);
        scene?.focusCountry?.(selected);
      } else if (!atlas) {
        scene?.focusCountry?.(null);
      }
      syncAtlasOverlays();
    },
  };
}

function setupStoryPlayback({ story, stage, canvas, signal, renderFrame }) {
  const chapters = [...story.querySelectorAll('[data-world-stop]')].map(chapter => ({
    chapter,
    progress: Number(chapter.dataset.worldStop),
  }));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const chapterShots = { panorama: 0, permukaan: 0.65, tujuan: 1 };
  const chapterMeta = {
    panorama: { index: '01', name: 'Panorama', lat: 28.0, lon: 94.0 },
    permukaan: { index: '02', name: 'Himalaya', lat: 27.9, lon: 86.9 },
    tujuan: { index: '03', name: 'Atlas negara', lat: 34.0, lon: 103.0 },
  };
  const hudIndex = document.getElementById('hud-chapter-index');
  const hudName = document.getElementById('hud-chapter-name');
  const hudFill = document.getElementById('hud-progress-fill');
  const hudCoords = document.getElementById('hud-coords');
  let lastHudChapter = '';
  let camera = { progress: 0, atlas: false, panorama: true };
  let shown;
  let lastFrame;
  let frame;
  let measurePending = true;
  let resizePending = false;
  let stageInStory;
  let offsetX = 0, offsetY = 0, aimX = 0, aimY = 0;

  function measure() {
    measurePending = false;
    const anchorChapter = chapters[0]?.chapter ?? stage;
    const anchor = Number.parseFloat(window.getComputedStyle(anchorChapter).scrollMarginBlockStart) || 0;
    if (stage.getBoundingClientRect().top < anchor - 2) {
      if (stageInStory !== false) renderFrame(null);
      stageInStory = false;
      shown = undefined;
      return;
    }
    stageInStory = true;
    const stops = chapters.map(({ chapter, progress }) => ({
      top: chapter.getBoundingClientRect().top,
      progress,
    }));
    camera = atlasCameraState(stops, anchor, false);
    if (camera.progress >= 0.65) aimX = aimY = 0;
  }

  function requestDraw() {
    if (frame === undefined) frame = window.requestAnimationFrame(draw);
  }

  function draw(time) {
    frame = undefined;
    if (measurePending) measure();
    if (!stageInStory) {
      lastFrame = undefined;
      return;
    }

    const elapsed = lastFrame === undefined ? 1000 / 60 : time - lastFrame;
    const reduce = motion.matches;
    const target = camera.atlas ? 1 : camera.progress;
    shown = reduce || shown === undefined ? target : easeCameraValue(shown, target, elapsed);
    offsetX = reduce ? 0 : easeCameraValue(offsetX, aimX, elapsed);
    offsetY = reduce ? 0 : easeCameraValue(offsetY, aimY, elapsed);
    const chapter = storyChapter(shown);
    if (story.dataset.worldChapter !== chapter) story.dataset.worldChapter = chapter;

    const progress = reduce ? chapterShots[chapter] : shown;
    canvas.dataset.worldProgress = progress.toFixed(4);
    if (chapter !== lastHudChapter) {
      lastHudChapter = chapter;
      const meta = chapterMeta[chapter];
      if (hudIndex && meta) hudIndex.textContent = meta.index;
      if (hudName && meta) hudName.textContent = meta.name;
    }
    if (hudFill) hudFill.style.transform = `scaleX(${(0.18 + progress * 0.57).toFixed(3)})`;
    if (hudCoords) {
      const meta = chapterMeta[chapter];
      const lat = reduce ? meta.lat : (progress < 0.65
        ? 28.0 + (27.9 - 28.0) * (progress / 0.65)
        : 27.9 + (34.0 - 27.9) * ((progress - 0.65) / 0.35));
      const lon = reduce ? meta.lon : (progress < 0.65
        ? 94.0 + (86.9 - 94.0) * (progress / 0.65)
        : 86.9 + (103.0 - 86.9) * ((progress - 0.65) / 0.35));
      hudCoords.textContent = `${lat.toFixed(1)}° LU · ${lon.toFixed(1)}° BT`;
    }
    renderFrame({
      progress, offsetX, offsetY,
      atlas: reduce ? chapter === 'tujuan' : camera.atlas && shown === 1,
      panorama: camera.panorama && shown <= 0.05,
    }, resizePending);
    resizePending = false;

    const moving = shown !== target || (!reduce && (offsetX !== aimX || offsetY !== aimY));
    lastFrame = moving ? time : undefined;
    if (moving) requestDraw();
  }

  function schedule(resize = false) {
    measurePending = true;
    resizePending ||= resize;
    requestDraw();
  }

  function resetAim() {
    if (aimX === 0 && aimY === 0) return;
    aimX = aimY = 0;
    requestDraw();
  }

  const sizeObserver = new ResizeObserver(() => schedule(true));
  sizeObserver.observe(stage);
  window.addEventListener('resize', () => schedule(true), { signal });
  window.addEventListener('scroll', () => schedule(), { passive: true, signal });
  motion.addEventListener('change', () => {
    aimX = aimY = 0;
    schedule();
  }, { signal });
  window.addEventListener('pageshow', () => schedule(true), { signal });
  window.addEventListener('hashchange', () => schedule(), { signal });
  window.addEventListener('load', () => schedule(true), { once: true, signal });
  canvas.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse' || event.buttons || camera.progress >= 0.65) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    aimX = (event.clientX - rect.left) / rect.width * 2 - 1;
    aimY = (event.clientY - rect.top) / rect.height * 2 - 1;
    requestDraw();
  }, { passive: true, signal });
  canvas.addEventListener('pointerleave', resetAim, { signal });
  canvas.addEventListener('pointercancel', resetAim, { signal });
  signal.addEventListener('abort', () => {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    sizeObserver.disconnect();
  }, { once: true });
  schedule();
  return schedule;
}

function startStory() {
  const navAuthLink = document.getElementById('nav-auth-link');
  const currentUser = getCurrentUser();
  if (navAuthLink && currentUser) {
    navAuthLink.href = '/dashboard';
    navAuthLink.textContent = 'Dashboard →';
  }
  const story = document.getElementById('world-story');
  const stage = document.getElementById('world-stage');
  const canvas = document.getElementById('world-canvas');
  const poster = document.getElementById('world-poster');
  const status = document.getElementById('world-status');
  if (!story || !stage || !canvas || !status) return;

  const listeners = new AbortController();
  const { signal } = listeners;
  let scene;
  let fallback = false;
  let boundariesReady = false;
  let openNara;
  const interaction = setupAtlasControls(canvas, () => scene, () => openNara?.(), signal);
  openNara = setupNara(canvas, {
    canOpen: () => Boolean(scene && interaction.isPanorama()),
    getScene: () => scene,
    selectCountryById: (id, origin) => interaction.selectCountryById(id, origin),
  }, signal);
  stage.dataset.worldState = 'loading';
  stage.setAttribute('aria-busy', 'true');
  const posterReady = showImage(poster, () => !signal.aborted && stage.dataset.worldState !== 'ready');
  const schedule = setupStoryPlayback({
    story, stage, canvas, signal,
    renderFrame(camera, resize) {
      story.toggleAttribute('data-world-atlas-ready', Boolean(scene && camera?.atlas && boundariesReady));
      if (!scene || !camera) {
        interaction.syncFrame({ atlas: false, panorama: false });
        return;
      }
      if (resize) scene.resize();
      scene.setProgress(camera.progress, camera.offsetX, camera.offsetY);
      interaction.syncFrame(camera);
    },
  });

  function releaseScene() {
    const mounted = scene;
    scene = undefined;
    story.removeAttribute('data-world-atlas-ready');
    mounted?.destroy();
    interaction.syncFrame({ atlas: false, panorama: false });
  }

  async function showFallback() {
    if (fallback || signal.aborted) return;
    fallback = true;
    releaseScene();
    canvas.hidden = true;
    stage.dataset.worldState = 'unavailable';
    stage.setAttribute('aria-busy', 'false');
    status.hidden = false;
    status.textContent = 'Tampilan 3D tidak tersedia. Kamu tetap bisa mencari negara.';
    if (await posterReady && !signal.aborted) {
      poster.hidden = false;
      stage.dataset.worldState = 'poster';
    }
    window.dispatchEvent(new CustomEvent('sapa:world-ready'));
  }

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    void showFallback();
  }, { signal });

  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    listeners.abort();
    releaseScene();
  }, { signal });

  async function mount() {
    if (isMobileDevice()) {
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
          onSelect: id => {
            if (id) void interaction.selectCountryById(id, canvas2d);
          },
        });
        canvas2d.style.touchAction = 'pan-y pinch-zoom';
        const scene2d = {
          resize: () => atlas2d.resize(),
          setProgress(p) {
            atlas2d.setScrollProgress(p);
            // Let users scroll smoothly through Hero & Himalaya, unlock direct tap-to-pick in Atlas chapter
            canvas2d.style.pointerEvents = p >= 0.78 ? 'auto' : 'none';
          },
          setActiveCountry: id => atlas2d.setActiveCountry(id),
          focusCountry: id => atlas2d.focusCountry(id),
          pickCountry: () => null,
          getCountrySilhouette: () => '',
          projectCountryPoint: () => null,
          destroy: () => atlas2d.destroy(),
        };
        scene = scene2d;
        boundariesReady = true;
        const ro = new ResizeObserver(() => atlas2d.resize());
        ro.observe(canvas2d);
        signal.addEventListener('abort', () => {
          ro.disconnect();
          atlas2d.destroy();
        }, { once: true });
        stage.dataset.worldState = '2d';
        stage.setAttribute('aria-busy', 'false');
        status.hidden = true;
        schedule();
        window.dispatchEvent(new CustomEvent('sapa:world-ready'));
      } catch {
        await showFallback();
      }
      return;
    }

    try {
      const { mountWorld } = await import('./world-scene.mjs');
      if (signal.aborted || fallback) return;
      const mounted = await mountWorld(canvas, { onZoomFrame: interaction.syncAtlasOverlays });
      if (signal.aborted || fallback) {
        mounted.destroy();
        return;
      }
      scene = mounted;
      schedule();
      void mounted.countriesReady?.then(loaded => {
        if (scene !== mounted) return;
        boundariesReady = loaded;
        if (!loaded) {
          status.hidden = false;
          status.textContent = 'Batas negara tidak tersedia. Kamu tetap bisa mencari negara.';
        }
        schedule();
      });
      stage.dataset.worldState = 'ready';
      if (poster) poster.hidden = true;
      stage.setAttribute('aria-busy', 'false');
      status.hidden = true;
      window.dispatchEvent(new CustomEvent('sapa:world-ready'));
    } catch {
      await showFallback();
    }
  }

  void mount();
}

if (typeof document !== 'undefined') startStory();
