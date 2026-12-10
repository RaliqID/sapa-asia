import { countrySlug } from './profile/slug.mjs';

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
  if (!image?.dataset.src) return false;
  image.loading = 'eager';
  image.src = image.dataset.src;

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
    title: 'Cari negara di atlas',
    copy: 'Aku Nara, pemandumu. Mulai dari atlas ini. Buka Cari negara untuk memilih tujuan dari 48 negara di lima kawasan.',
  },
  {
    title: 'Singgah di profil negara',
    copy: 'Di profil negara, kamu akan bisa mengenal satu tempat, membaca cerita budaya, dan belajar kapan memakai satu frasa. Profil dirancang untuk dibaca tanpa akun.',
  },
  {
    title: 'Belajar di Pos Ekspedisi',
    copy: 'Pos Ekspedisi sedang disiapkan. Rutenya dimulai dari jurnal, lalu dengar dan susun frasa, dialog, dan misi Rute Nara. Tuntaskan empat tahap untuk mengisi Paspor.',
  },
];

function setupNara(canvas, canOpen, signal) {
  const [dialog, step, title, copy, back, next, close] = [
    'nara-tour', 'nara-step', 'nara-title', 'nara-copy', 'nara-back', 'nara-next', 'nara-close',
  ].map(id => document.getElementById(id));
  if (![dialog, step, title, copy, back, next, close].every(Boolean)) return;

  let completed = false;
  const journey = document.getElementById('nara-journey');
  let currentStep = 0;
  let focusAfterClose = canvas;

  try {
    completed = localStorage.getItem(naraPreference) === 'complete';
  } catch {
    completed = false;
  }

  function hideTourEntry() {
    for (const hint of document.querySelectorAll('.land-instruction')) hint.hidden = true;
    canvas.tabIndex = -1;
    canvas.setAttribute('aria-label', 'Daratan Asia dalam 3D.');
  }

  if (completed) hideTourEntry();

  function render() {
    step.textContent = `Langkah ${currentStep + 1} dari ${tourSteps.length}`;
    title.textContent = tourSteps[currentStep].title;
    copy.textContent = tourSteps[currentStep].copy;
    back.disabled = currentStep === 0;
    const isLastStep = currentStep === tourSteps.length - 1;
    next.textContent = isLastStep ? 'Oke' : 'Lanjut';
    if (journey) journey.hidden = !isLastStep;
  }

  function open() {
    if (completed || dialog.open || !canOpen()) return;
    currentStep = 0;
    render();
    dialog.showModal();
    next.focus();
  }

  back.addEventListener('click', () => {
    if (currentStep === 0) return;
    currentStep--;
    render();
    if (currentStep === 0) next.focus();
  }, { signal });
  next.addEventListener('click', () => {
    if (currentStep < tourSteps.length - 1) {
      currentStep++;
      render();
      return;
    }
    completed = true;
    hideTourEntry();
    dialog.close();
    try {
      localStorage.setItem(naraPreference, 'complete');
    } catch {
      // The completed session still suppresses the tour when storage is unavailable.
      return;
    }
  }, { signal });
  close.addEventListener('click', () => dialog.close(), { signal });
  journey?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    focusAfterClose = document.getElementById('perjalanan') ?? canvas;
    dialog.close();
  }, { signal });
  dialog.addEventListener('close', () => {
    focusAfterClose.focus({ preventScroll: true });
    focusAfterClose = canvas;
  }, { signal });

  canvas.addEventListener('keydown', event => {
    if (completed || event.repeat || !canOpen() || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    open();
  }, { signal });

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

  let countries;
  let opener;
  let openCount = 0;

  function renderResults() {
    results.replaceChildren();
    if (!countries) return;
    const matches = searchCountries(countries, input.value);
    status.textContent = matches.length ? matches.length + ' negara ditemukan' : 'Negara tidak ditemukan.';
    const items = document.createDocumentFragment();
    for (const country of matches) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      const name = document.createElement('strong');
      const region = document.createElement('span');
      button.type = 'button';
      button.dataset.countryId = country.id;
      name.textContent = country.name;
      region.textContent = country.region;
      button.append(name, region);
      item.append(button);
      items.append(item);
    }
    results.append(items);
  }

  for (const trigger of document.querySelectorAll('[data-country-open]')) {
    trigger.addEventListener('click', async event => {
      event.preventDefault();
      if (dialog.open) return;
      opener = event.currentTarget;
      clearHover();
      input.value = '';
      dialog.showModal();
      input.focus();
      const request = ++openCount;
      status.textContent = 'Memuat katalog negara…';
      const found = await loadCountries();
      if (request !== openCount || !dialog.open) return;
      countries = found;
      renderResults();
      if (!countries) status.textContent = 'Katalog belum tersedia. Tutup, lalu buka kembali untuk mencoba lagi.';
    }, { signal });
  }

  input.addEventListener('input', renderResults, { signal });
  results.addEventListener('click', event => {
    const button = event.target.closest('button[data-country-id]');
    const country = countries?.find(({ id }) => id === button?.dataset.countryId);
    if (!country) return;
    const origin = opener;
    opener = null;
    dialog.close();
    selectCountry(country, origin);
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
  image.src = photo.src;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function setupCountryPreview(canvas, getScene, signal) {
  const [dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status] = [
    'country-preview', 'country-preview-name', 'country-preview-region',
    'country-preview-profile', 'country-preview-close',
    'country-preview-photo', 'country-preview-credit', 'country-preview-photo-source',
    'country-preview-photo-license', 'country-preview-summary', 'country-preview-status',
  ].map(id => document.getElementById(id));
  if (![dialog, name, region, profile, close, photoSlot, credit, photoSource, photoLicense, summary, status].every(Boolean)) return;

  const shape = document.getElementById('country-preview-silhouette');
  let opener;
  let selected;
  let request;

  async function loadEditorial(country, controller) {
    const current = () => request === controller && !controller.signal.aborted && dialog.open;
    let editorial;
    try {
      const response = await fetch('/landing/profile/data/' + country.id + '.json', { signal: controller.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      editorial = await response.json();
      if (editorial?.id !== country.id) throw new Error('Identitas pratinjau tidak cocok.');
    } catch {
      if (current()) status.textContent = 'Ringkasan tidak dapat dimuat. Profil tetap bisa dibuka.';
      return;
    }

    if (!current()) return;
    const lead = typeof editorial.summary === 'string' ? editorial.summary.trim() : '';
    summary.textContent = lead;
    summary.hidden = !lead;
    status.hidden = Boolean(lead);
    if (!lead) status.textContent = 'Catatan tempat, budaya, dan frasa masih disusun.';

    const image = await loadPreviewImage(editorial.photo, country.id);
    if (!image || !current()) return;
    photoSlot.replaceChildren(image);
    photoSource.textContent = editorial.photo.author;
    photoSource.href = editorial.photo.sourceUrl;
    photoLicense.textContent = editorial.photo.license;
    photoLicense.href = editorial.photo.licenseUrl;
    photoSlot.hidden = false;
    credit.hidden = false;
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
    photoSlot.hidden = true;
    photoSlot.replaceChildren();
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
  signal.addEventListener('abort', () => request?.abort(), { once: true });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    request?.abort();
    request = undefined;
    selected = undefined;
    save(null);
    getScene()?.setActiveCountry?.(null);
    const search = document.querySelector('[data-country-open]');
    const restore = [opener, canvas, search].find(element =>
      element?.isConnected && !element.closest('[hidden]'));
    restore?.focus({ preventScroll: true });
  }, { signal });
  return { show, save, syncShape, selectedId: () => dialog.open ? selected?.id : null };
}

const smallCountryIds = new Set(['BHR', 'BRN', 'MDV', 'PSE', 'SGP']);

function setupCountryPins(canvas, selectCountry, signal) {
  const overlay = document.getElementById('country-pins');
  if (!overlay) return () => {};

  const pins = new Map();
  overlay.addEventListener('click', event => {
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
  const preview = setupCountryPreview(canvas, getScene, signal);
  let countries;
  let pending;
  let atlas = false;
  let panorama = true;
  let pressed;
  let panoramaTap;
  let cursor;
  let hoverFrame;
  let hoveredId = null;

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

  function clearHover() {
    if (hoverFrame !== undefined) window.cancelAnimationFrame(hoverFrame);
    hoverFrame = undefined;
    cursor = undefined;
    if (tooltip) tooltip.hidden = true;
    if (hoveredId) getScene()?.setActiveCountry?.(preview?.selectedId() ?? null);
    hoveredId = null;
  }

  function updateHover() {
    hoverFrame = undefined;
    if (!cursor || !atlas || preview?.selectedId()) return;
    const scene = getScene();
    const id = scene?.pickCountry?.(cursor.x, cursor.y);
    const country = countries?.find(entry => entry.id === id);
    if (!country) {
      clearHover();
      return;
    }
    if (hoveredId !== id) scene.setActiveCountry?.(id);
    hoveredId = id;
    if (!tooltip) return;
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
    getScene()?.setActiveCountry?.(country.id);
  }

  const drawPins = setupCountryPins(canvas, selectCountry, signal);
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
    syncFrame(next) {
      atlas = next.atlas;
      panorama = next.panorama;
      if (!panorama) panoramaTap = undefined;
      clearHover();
      const scene = getScene();
      const selected = preview?.selectedId();
      if (selected) {
        preview.syncShape();
        scene?.setActiveCountry?.(selected);
      }
      drawPins(atlas, countries, scene);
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
  const openNara = setupNara(canvas, () => Boolean(scene && interaction.isPanorama()), signal);
  const interaction = setupAtlasControls(canvas, () => scene, openNara, signal);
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
    try {
      const { mountWorld } = await import('./world-scene.mjs');
      if (signal.aborted || fallback) return;
      const mounted = await mountWorld(canvas);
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
    } catch {
      await showFallback();
    }
  }

  void mount();
}

if (typeof document !== 'undefined') startStory();
