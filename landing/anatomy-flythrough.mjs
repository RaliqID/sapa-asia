import {
  ACESFilmicToneMapping, BufferGeometry, Color, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, QuadraticBezierCurve3, RingGeometry, Scene, SphereGeometry,
  SRGBColorSpace, TubeGeometry, Vector3, WebGLRenderer,
} from './vendor/three.module.js';
import { getSharedAsiaTerrainData, loadSharedAsiaSurfaceTexture, projectAsiaCoords } from './world-scene.mjs';
import { applyAsiaRealismTerrainShader, applyCoastalPlinthShader, buildAsiaSkyEnvironment } from './world-terrain-realism.mjs';
import { createLivingOcean } from './world-ocean-mist.mjs';
import { createOceanCurrents } from './world-maritime-life.mjs';
import { playPhraseWithManifest } from './audio-player.mjs';

const FLY_GREETING_AUDIO = {
  'asia-tenggara': ['Selamat pagi', 'id-ID'],
  'asia-timur': ['すみません', 'ja-JP'],
  'asia-selatan': ['नमस्ते', 'ne-NP'],
  'asia-tengah': ['Salom!', 'uz-Latn'],
  'asia-barat': ['Merhaba', 'tr-TR'],
};

const makeFlyStop = ([id, step, count, region, greeting, copy, profile, photos, coords, cam, tone, pins]) => ({
  id, step, count, region, greeting, copy,
  profileHref: profile[0], profileLabel: profile[1],
  photos: photos.map(([src, title]) => ({ src, title })),
  lon: coords[0], lat: coords[1],
  eyeOffset: cam[0], focusOffset: cam[1], mobileEyeOffset: cam[2], mobileFocusOffset: cam[3], arcLift: cam[4],
  seaColor: tone[0], lightColor: tone[1],
  pins: pins.map(([lon, lat, script, place, primary]) => ({ lon, lat, script, place, primary })),
});

// 5 Kawasan Asia (UN M49 · Total 48 negara)
const FLY_STOPS = [
  ['asia-tenggara', '01 / 05', '11 negara', 'Asia Tenggara', 'Selamat pagi', 'Gugusan pulau khatulistiwa dan semenanjung maritim di jalur rempah.', ['/profil/indonesia', 'Profil Indonesia →'], [
    ['/landing/profile/photos/IDN/borobudur.webp', 'Candi Borobudur · Magelang'],
    ['/landing/profile/photos/IDN/batik-tulis.webp', 'Canting Batik Tulis · Yogyakarta'],
    ['/landing/profile/photos/SGP/marina-bay.webp', 'Taman Marina Bay · Singapura'],
  ], [110.2, -4.2], [[0.9, 3.55, 4.95], [-1.05, 0.24, -0.1], [0.25, 5.1, 6.2], [0, 0.25, 1.85], 3.1], ['#0b211c', '#ffe6be'], [[110.2, -7.6, 'Selamat pagi', 'Indonesia', true]]],
  ['asia-timur', '02 / 05', '5 negara', 'Asia Timur', 'すみません · 감사합니다', 'Kepulauan berbukit, tradisi tata krama halus, dan warisan istana klasik.', ['/profil/jepang', 'Profil Jepang →'], [
    ['/landing/profile/photos/KOR/gyeonghoeru.webp', 'Paviliun Gyeonghoeru · Seoul'],
    ['/landing/profile/photos/JPN/senso-ji.webp', 'Aula Senso-ji · Asakusa, Tokyo'],
    ['/landing/profile/photos/KOR/bukchon.webp', 'Desa Hanok Bukchon · Seoul'],
  ], [135.2, 35.8], [[0.85, 2.95, 3.85], [-1.05, 0.28, 0.05], [0.15, 4.2, 4.95], [0, 0.25, 1.6], 3.4], ['#0e1f2c', '#f7e7d0'], [[139.7, 35.7, 'すみません', 'Jepang', true]]],
  ['asia-selatan', '03 / 05', '9 negara', 'Asia Selatan', 'नमस्ते', 'Punggung pegunungan Himalaya yang menaungi lembah sungai dan aksara kuno.', ['/profil/nepal', 'Profil Nepal →'], [
    ['/landing/media/regions/himalaya-nepal.webp', 'Puncak Everest & Lhotse · Nepal'],
    ['/landing/media/regions/taj-mahal.webp', 'Taj Mahal · Agra, India'],
    ['/landing/media/regions/paro-bhutan.webp', 'Biara Paro Taktsang · Bhutan'],
  ], [85.3, 27.8], [[1.3, 3.1, 4.65], [-0.95, 0.96, -0.05], [0.4, 4.45, 5.65], [0, 0.85, 1.6], 3.3], ['#102226', '#fff2da'], [[85.3, 27.7, 'नमस्ते', 'Nepal', true]]],
  ['asia-tengah', '04 / 05', '5 negara', 'Asia Tengah', 'Салем · Salom', 'Stepa luas dan kota persinggahan Jalur Sutra di jantung daratan Eurasia.', ['/profil/uzbekistan', 'Profil Uzbekistan →'], [
    ['/landing/media/regions/registan-uzbekistan.webp', 'Alun-Alun Registan · Samarkand, Uzbekistan'],
    ['/landing/media/regions/almaty-kazakhstan.webp', 'Danau Big Almaty · Kazakhstan'],
    ['/landing/media/regions/tianshan-kyrgyzstan.webp', 'Danau Issyk-Kul & Tian Shan · Kirgizstan'],
  ], [66.8, 42.5], [[1.1, 3.65, 5.1], [-1.05, 0.32, 0.05], [0.3, 5.0, 6.0], [0, 0.3, 1.75], 2.7], ['#122221', '#fae4bc'], [[66.9, 39.7, 'Salom', 'Uzbekistan', true]]],
  ['asia-barat', '05 / 05', '18 negara', 'Asia Barat', 'Merhaba · أهلاً', 'Gerbang tiga benua dari selat Bosphorus Anatolia hingga ngarai batu Petra.', ['/profil/turki', 'Profil Turki →'], [
    ['/landing/profile/photos/JOR/al-khazneh.webp', 'Al-Khazneh Petra · Yordania'],
    ['/landing/profile/photos/TUR/masjid-sultan-ahmed.webp', 'Masjid Sultan Ahmed · Istanbul'],
    ['/landing/profile/photos/TUR/kapali-carsi.webp', 'Grand Bazaar · Istanbul'],
  ], [34.2, 35.0], [[1.2, 3.85, 5.25], [-1.1, 0.34, 0.1], [0.35, 5.1, 6.2], [0, 0.32, 1.8], 3.1], ['#17201d', '#ffd492'], [[32.8, 39.2, 'Merhaba', 'Turki', true], [35.4, 30.3, 'أهلاً', 'Yordania', false]]],
].map(makeFlyStop);

function formatCoords(lon, lat) {
  const latDir = lat >= 0 ? 'LU' : 'LS';
  const lonDir = lon >= 0 ? 'BT' : 'BB';
  return `${Math.round(Math.abs(lat))}° ${latDir} · ${Math.round(Math.abs(lon))}° ${lonDir}`;
}

function createOceanGraticule() {
  const pts = [];
  const y = 0.132;
  for (let x = -22; x <= 22; x += 2.2) {
    pts.push(x, y, -16, x, y, 18);
  }
  for (let z = -16; z <= 18; z += 2.2) {
    pts.push(-22, y, z, 22, y, z);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3));
  return new LineSegments(
    geo,
    new LineBasicMaterial({ color: '#f2bd6b', transparent: true, opacity: 0.08 }),
  );
}

function createFlightArcs(stopCoords) {
  const group = new Group();
  const curves = [];
  const mat = new MeshBasicMaterial({
    color: '#f2bd6b',
    transparent: true,
    opacity: 0.58,
  });

  for (let i = 0; i < stopCoords.length - 1; i++) {
    const a = stopCoords[i];
    const b = stopCoords[i + 1];
    const dist = a.distanceTo(b);
    const mid = new Vector3(
      (a.x + b.x) * 0.5,
      Math.max(a.y, b.y) + MathUtils.clamp(dist * 0.16, 0.75, 1.75),
      (a.z + b.z) * 0.5,
    );
    const curve = new QuadraticBezierCurve3(a, mid, b);
    curves.push(curve);
    const tube = new Mesh(new TubeGeometry(curve, 40, 0.014, 6, false), mat);
    group.add(tube);
  }

  const tracer = new Group();
  const core = new Mesh(
    new SphereGeometry(0.064, 16, 12),
    new MeshBasicMaterial({ color: '#fff3d6' }),
  );
  const halo = new Mesh(
    new SphereGeometry(0.125, 16, 12),
    new MeshBasicMaterial({ color: '#f2bd6b', transparent: true, opacity: 0.34 }),
  );
  tracer.add(core, halo);
  group.add(tracer);

  return { group, curves, tracer };
}

function createBeaconMarkers(stopCoords) {
  const markers = [];
  const group = new Group();

  for (const pos of stopCoords) {
    const node = new Group();
    node.position.copy(pos);

    const stemPts = [0, 0, 0, 0, 0.36, 0];
    const stemGeo = new BufferGeometry();
    stemGeo.setAttribute('position', new Float32BufferAttribute(stemPts, 3));
    const stem = new LineSegments(
      stemGeo,
      new LineBasicMaterial({ color: '#f2bd6b', transparent: true, opacity: 0.85 }),
    );

    const orb = new Mesh(
      new SphereGeometry(0.046, 16, 12),
      new MeshBasicMaterial({ color: '#fff0cc' }),
    );
    orb.position.y = 0.38;

    const ring = new Mesh(
      new RingGeometry(0.125, 0.16, 32),
      new MeshBasicMaterial({ color: '#f2bd6b', side: DoubleSide, transparent: true, opacity: 0.8 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;

    node.add(stem, orb, ring);
    group.add(node);
    markers.push({ node, orb, ring });
  }

  return { group, markers };
}

function smoothstep(t) {
  const x = MathUtils.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function collectFlythroughDom(section, canvas) {
  const byId = id => document.getElementById(id);
  return {
    section, canvas,
    pinsHost: byId('fly-pins'), stepEl: byId('fly-step-badge'), countEl: byId('fly-count'),
    regionEl: byId('fly-region'), greetingEl: byId('fly-greeting-pill'), greetingLabelEl: byId('fly-greeting-label'), coordsEl: byId('fly-coords'),
    visualEl: byId('fly-visual'), heroFigureEl: section.querySelector('.fly-hero-figure'),
    thumbsWrap: byId('fly-thumbs'), plateEl: byId('fly-plate'), platePathEl: byId('fly-plate-path'),
    plateLabelEl: byId('fly-plate-label'), plateCountriesEl: byId('fly-plate-countries'),
    photoEl: byId('fly-photo'), photoTitleEl: byId('fly-photo-title'), photoIndexEl: byId('fly-photo-index'),
    thumbBtns: Array.from(section.querySelectorAll('.fly-thumb')), copyEl: byId('fly-copy'),
    profileLinkEl: byId('fly-profile-link'), progressFill: byId('fly-progress-fill'),
    cardEl: byId('fly-card'), navButtons: Array.from(section.querySelectorAll('[data-fly-stop]')),
  };
}

function buildFlythroughPinRecords(pinsHost) {
  const pinRecords = [];
  if (!pinsHost) return pinRecords;
  pinsHost.replaceChildren();
  FLY_STOPS.forEach((stop, stopIdx) => {
    stop.pins.forEach(pin => {
      const el = document.createElement('div');
      el.className = 'fly-pin';
      el.dataset.primary = String(pin.primary);
      el.style.opacity = '0';
      const dot = document.createElement('span'); dot.className = 'fly-pin-dot';
      const script = document.createElement('span'); script.className = 'fly-pin-script'; script.textContent = pin.script;
      const place = document.createElement('span'); place.className = 'fly-pin-place'; place.textContent = `· ${pin.place}`;
      el.append(dot, script, place);
      pinsHost.appendChild(el);
      pinRecords.push({ el, stopIdx, pin, worldPos: new Vector3(), halfW: 70, pinH: 28 });
    });
  });
  return pinRecords;
}

function loadFlythroughImage(cache, source, current) {
  if (!cache.has(source)) {
    const sameSource = current && current.getAttribute('src') === source;
    const failed = current && current.complete && !current.naturalWidth;
    const image = sameSource && !failed ? current : new Image();
    image.loading = 'eager';
    image.decoding = 'async';
    if (image !== current) image.src = source;
    cache.set(source, image.decode().then(() => image).catch(error => { cache.delete(source); throw error; }));
  }
  return cache.get(source);
}

function scheduleAdjacentPhotoPrefetch(cache, idx) {
  const warm = () => {
    for (const nextIdx of [idx + 1, idx - 1]) {
      const stop = FLY_STOPS[nextIdx];
      const lead = stop?.photos?.[0]?.src;
      if (lead && !cache.has(lead)) {
        void loadFlythroughImage(cache, lead, null).catch(() => {});
      }
    }
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(warm, { timeout: 900 });
  else window.setTimeout(warm, 180);
}

function createFlythroughCardController(dom, state, reducedMotion) {
  const galleryPhotos = new Map();
  const galleryThumbs = new Map();
  let photoRequest = 0;

  function showPhoto(stop, photoIdx) {
    const photos = stop.photos || [];
    if (!photos.length) return;
    const safeIdx = MathUtils.clamp(photoIdx, 0, photos.length - 1);
    const item = photos[safeIdx];
    if (dom.photoIndexEl) dom.photoIndexEl.textContent = `${safeIdx + 1} / ${photos.length}`;
    dom.thumbBtns.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === safeIdx)));
    if (!dom.photoEl) return;
    const request = ++photoRequest;
    const pending = loadFlythroughImage(galleryPhotos, item.src, dom.photoEl);
    dom.photoEl.hidden = true;
    if (dom.photoTitleEl) dom.photoTitleEl.textContent = 'Memuat foto…';
    pending.then(image => {
      if (request !== photoRequest) return;
      image.id = 'fly-photo'; image.alt = item.title; image.hidden = false;
      if (image !== dom.photoEl) dom.photoEl.replaceWith(image);
      dom.photoEl = image;
      if (dom.photoTitleEl) dom.photoTitleEl.textContent = item.title;
    }, () => {
      if (request === photoRequest && dom.photoTitleEl) dom.photoTitleEl.textContent = 'Foto tidak dapat dimuat. Pilih foto untuk mencoba lagi.';
    });
  }

  function showThumbnail(button, item, index, region) {
    button.setAttribute('aria-label', `Foto ${index + 1}: ${item.title}`);
    const thumbnail = button.querySelector('img');
    if (!thumbnail) return;
    const pending = loadFlythroughImage(galleryThumbs, item.src, thumbnail);
    thumbnail.hidden = true;
    pending.then(image => {
      if (region !== state.activeIdx) return;
      image.alt = ''; image.hidden = false;
      const current = button.querySelector('img');
      if (current !== image) current?.replaceWith(image);
    }, () => { if (region === state.activeIdx) button.title = 'Pratinjau foto tidak dapat dimuat.'; });
    button.removeAttribute('title');
  }

  dom.thumbBtns.forEach(btn => btn.addEventListener('click', () => showPhoto(FLY_STOPS[state.activeIdx >= 0 ? state.activeIdx : 0], Number(btn.dataset.photoIdx ?? 0))));
  dom.greetingEl?.addEventListener('click', () => {
    const stop = FLY_STOPS[state.activeIdx >= 0 ? state.activeIdx : 0] || FLY_STOPS[0];
    const [text, lang] = FLY_GREETING_AUDIO[stop.id] || ['Selamat pagi', 'id-ID'];
    dom.greetingEl.setAttribute('aria-pressed', 'true');
    playPhraseWithManifest(text, lang, {
      button: dom.greetingEl,
      rate: 0.94,
      onFinish() { dom.greetingEl.setAttribute('aria-pressed', 'false'); },
      onFallback() { dom.greetingEl.setAttribute('aria-pressed', 'false'); },
    });
  });

  return function updateCard(idx, progress) {
    const scaleStr = MathUtils.clamp(progress, 0, 1).toFixed(4);
    if (dom.progressFill && scaleStr !== state.lastFillScale) {
      state.lastFillScale = scaleStr;
      dom.progressFill.style.transform = `scaleX(${scaleStr})`;
    }
    const maxSeg = FLY_STOPS.length - 1, scaled = MathUtils.clamp(progress, 0, 1) * maxSeg;
    const iA = Math.min(maxSeg, Math.floor(scaled)), iB = Math.min(maxSeg, iA + 1), t = smoothstep(scaled - iA);
    if (dom.coordsEl) {
      const coordsText = formatCoords(MathUtils.lerp(FLY_STOPS[iA].lon, FLY_STOPS[iB].lon, t), MathUtils.lerp(FLY_STOPS[iA].lat, FLY_STOPS[iB].lat, t));
      if (coordsText !== state.lastCoords) {
        state.lastCoords = coordsText;
        dom.coordsEl.textContent = coordsText;
      }
    }
    if (idx === state.activeIdx) return;
    state.activeIdx = idx;
    const stop = FLY_STOPS[idx] || FLY_STOPS[0];
    dom.section.dataset.flyStopId = stop.id;
    if (dom.stepEl) dom.stepEl.textContent = stop.step;
    if (dom.countEl) dom.countEl.textContent = stop.count;
    if (dom.regionEl) dom.regionEl.textContent = stop.region;
    if (dom.greetingLabelEl) dom.greetingLabelEl.textContent = stop.greeting;
    else if (dom.greetingEl) dom.greetingEl.textContent = stop.greeting;
    dom.greetingEl?.setAttribute('aria-pressed', 'false');
    if (dom.copyEl) dom.copyEl.textContent = stop.copy;
    if (dom.profileLinkEl) { dom.profileLinkEl.href = stop.profileHref; dom.profileLinkEl.textContent = stop.profileLabel; }
    const hasPhotos = Boolean(stop.photos?.length);
    if (dom.visualEl) dom.visualEl.dataset.kind = hasPhotos ? 'photo' : 'plate';
    if (dom.heroFigureEl) dom.heroFigureEl.hidden = !hasPhotos;
    if (dom.thumbsWrap) dom.thumbsWrap.hidden = !hasPhotos;
    if (dom.plateEl) dom.plateEl.hidden = hasPhotos;
    if (hasPhotos) {
      dom.thumbBtns.forEach((btn, i) => { if (stop.photos[i]) showThumbnail(btn, stop.photos[i], i, idx); });
      showPhoto(stop, 0);
      scheduleAdjacentPhotoPrefetch(galleryPhotos, idx);
    } else {
      photoRequest++;
      if (dom.platePathEl && stop.platePath) dom.platePathEl.setAttribute('d', stop.platePath);
      if (dom.plateLabelEl) dom.plateLabelEl.textContent = stop.plateLabel || '';
      if (dom.plateCountriesEl) dom.plateCountriesEl.textContent = stop.plateCountries || '';
    }
    dom.navButtons.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === idx)));
    if (dom.cardEl && !reducedMotion.matches) { dom.cardEl.dataset.swap = 'true'; requestAnimationFrame(() => { dom.cardEl.dataset.swap = 'false'; }); }
  };
}

function projectFlythroughPins({ pinRecords, camera, proj, viewW, viewH, metrics, scaled }) {
  if (!pinRecords.length) return;
  const isNarrow = viewW < 760;
  const safeLeft = isNarrow ? 12 : metrics.cachedCardRight + 16;
  const safeRight = viewW - 12;
  const safeTop = isNarrow ? 54 : 64;
  const safeBottom = isNarrow ? metrics.cachedCardTop - 10 : viewH - 84;
  for (const rec of pinRecords) {
    const dist = Math.abs(scaled - rec.stopIdx);
    if (dist > 0.7) { if (rec.el.style.opacity !== '0') rec.el.style.opacity = '0'; continue; }
    proj.copy(rec.worldPos).project(camera);
    if (proj.z < -1 || proj.z > 1) { if (rec.el.style.opacity !== '0') rec.el.style.opacity = '0'; continue; }
    const sx = (proj.x * 0.5 + 0.5) * viewW;
    const sy = (-proj.y * 0.5 + 0.5) * viewH;
    const inSafeZone = sx - rec.halfW >= safeLeft && sx + rec.halfW <= safeRight && sy - rec.pinH >= safeTop && sy <= safeBottom;
    const opacity = inSafeZone ? MathUtils.clamp(1 - dist / 0.7, 0, 1) * (rec.pin.primary ? 1 : 0.85) : 0;
    rec.el.style.opacity = opacity.toFixed(3);
    if (opacity > 0.01) rec.el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
  }
}

function renderFlythroughSceneFrame({ renderer, scene, fog, oceanMat, livingOcean, oceanCurrents, terrainRealism, keyLight, camera, seaColors, lightColors, liveSeaColor, liveLightColor, cameraAnchors, curves, tracer, markers, vecs, reducedMotion, pinRecords, viewSize, metrics }, progress, now, dt = 0.016) {
  const isNarrow = camera.aspect < 0.88, maxSeg = FLY_STOPS.length - 1, scaled = MathUtils.clamp(progress, 0, 1) * maxSeg;
  const idxA = Math.min(maxSeg, Math.floor(scaled)), idxB = Math.min(maxSeg, idxA + 1), segT = smoothstep(scaled - idxA);
  liveSeaColor.lerpColors(seaColors[idxA], seaColors[idxB], segT);
  liveLightColor.lerpColors(lightColors[idxA], lightColors[idxB], segT);
  scene.background.copy(liveSeaColor); fog.color.copy(liveSeaColor);
  oceanMat.color.copy(liveSeaColor).multiplyScalar(1.22); keyLight.color.copy(liveLightColor);
  terrainRealism?.setMood({ horizonColor: liveSeaColor, nightFactor: 0.38, duskFactor: 0.16 });
  livingOcean?.setMood({ sunColor: liveLightColor, horizonColor: liveSeaColor, nightFactor: 0.72, duskFactor: 0.18 });
  livingOcean?.update(dt);
  oceanCurrents?.update(dt);
  const sA = FLY_STOPS[idxA], sB = FLY_STOPS[idxB], cA = cameraAnchors[idxA], cB = cameraAnchors[idxB];
  const eOffA = isNarrow ? sA.mobileEyeOffset : sA.eyeOffset, eOffB = isNarrow ? sB.mobileEyeOffset : sB.eyeOffset;
  const fOffA = isNarrow ? sA.mobileFocusOffset : sA.focusOffset, fOffB = isNarrow ? sB.mobileFocusOffset : sB.focusOffset;
  vecs.eyeA.set(cA.x + eOffA[0], cA.y + eOffA[1], cA.z + eOffA[2]);
  vecs.eyeB.set(cB.x + eOffB[0], cB.y + eOffB[1], cB.z + eOffB[2]);
  vecs.focusA.set(cA.x + fOffA[0], cA.y + fOffA[1], cA.z + fOffA[2]);
  vecs.focusB.set(cB.x + fOffB[0], cB.y + fOffB[1], cB.z + fOffB[2]);
  vecs.eye.lerpVectors(vecs.eyeA, vecs.eyeB, segT);
  if (idxA !== idxB) vecs.eye.y += Math.sin(segT * Math.PI) * ((sA.arcLift + sB.arcLift) * 0.5);
  vecs.focus.lerpVectors(vecs.focusA, vecs.focusB, segT);
  if (!reducedMotion.matches) { const drift = now * 0.00042; vecs.eye.x += Math.sin(drift) * 0.14; vecs.eye.y += Math.cos(drift * 0.8) * 0.05; }
  camera.position.copy(vecs.eye); camera.lookAt(vecs.focus); camera.updateMatrixWorld();
  if (curves.length) curves[Math.min(curves.length - 1, idxA)].getPoint(idxA === maxSeg ? 1 : segT, tracer.position);
  const nearestIdx = Math.round(scaled), pulse = 1 + Math.sin(now * 0.003) * 0.18;
  markers.forEach((m, i) => {
    const isCurrent = i === nearestIdx, s = isCurrent ? pulse * 1.2 : 0.7;
    m.ring.scale.set(s, s, 1); m.ring.material.opacity = isCurrent ? 0.9 : 0.26; m.orb.scale.setScalar(isCurrent ? 1.18 : 0.65);
  });
  renderer.render(scene, camera);
  projectFlythroughPins({ pinRecords, camera, proj: vecs.proj, viewW: viewSize.w, viewH: viewSize.h, metrics, scaled });
}

async function createFlythroughWebGL({ canvas, pinRecords, metrics, reducedMotion, refreshCachedMetrics }) {
  const [shared, asiaMap] = await Promise.all([getSharedAsiaTerrainData(), loadSharedAsiaSurfaceTexture()]);
  const terrain = shared.buildTerrain();

  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'default' });
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const seaColors = FLY_STOPS.map(s => new Color(s.seaColor));
  const lightColors = FLY_STOPS.map(s => new Color(s.lightColor));
  const liveSeaColor = seaColors[0].clone(), liveLightColor = lightColors[0].clone();
  renderer.setClearColor(liveSeaColor, 1);
  asiaMap.colorSpace = SRGBColorSpace; asiaMap.flipY = false;
  asiaMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); asiaMap.needsUpdate = true;

  const scene = new Scene();
  const skyEnv = buildAsiaSkyEnvironment(renderer);
  scene.environment = skyEnv.texture;
  scene.environmentIntensity = 0.42;
  scene.background = liveSeaColor.clone();
  const fog = new Fog(liveSeaColor.clone(), 11, 34);
  scene.fog = fog;
  scene.add(new HemisphereLight('#c4e8db', '#0b1e19', 0.98));
  const [bWest, bSouth, bEast, bNorth] = terrain.bounds;
  const bCenterX = (bWest + bEast) / 2, bCenterZ = (bSouth + bNorth) / 2;
  const keyLight = new DirectionalLight(liveLightColor, 2.25);
  keyLight.position.set(bCenterX - 18, 22, bCenterZ + 18); keyLight.target.position.set(bCenterX, 0, bCenterZ);
  const rimLight = new DirectionalLight('#f2bd6b', 0.68);
  rimLight.position.set(bCenterX + 18, 11, bCenterZ - 14);
  const oceanMat = new MeshStandardMaterial({ color: liveSeaColor.clone().multiplyScalar(1.18), roughness: 0.48, metalness: 0.24 });
  const ocean = new Mesh(new PlaneGeometry(88, 66), oceanMat);
  ocean.rotation.x = -Math.PI / 2; ocean.position.set(bCenterX, 0.118, bCenterZ);
  const livingOcean = createLivingOcean({
    elevation: shared.elevation, elevationBounds: shared.data.bounds, terrainBounds: terrain.bounds,
  });
  livingOcean.mesh.position.y = 0.132;
  livingOcean.setMood({ sunDir: new Vector3(-18, 22, 18), sunColor: liveLightColor, horizonColor: liveSeaColor, nightFactor: 0.72, duskFactor: 0.18 });
  const oceanCurrents = createOceanCurrents({ project: ([lon, lat]) => projectAsiaCoords(lon, lat), waterY: 0.138 });
  oceanCurrents.setMood({ nightFactor: 0.65, duskFactor: 0.15 });
  const graticule = createOceanGraticule(); graticule.position.set(bCenterX, 0.012, bCenterZ);
  const landMat = new MeshStandardMaterial({ map: asiaMap, roughness: 0.84, metalness: 0.02 });
  const terrainRealism = applyAsiaRealismTerrainShader(landMat, {
    renderer, sunDir: new Vector3(-18, 22, 18).normalize(), horizonColor: liveSeaColor,
  });
  const rockMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.02, side: DoubleSide });
  applyCoastalPlinthShader(rockMat);
  scene.add(
    keyLight, keyLight.target, rimLight, ocean, livingOcean.mesh, oceanCurrents.group, graticule,
    new Mesh(terrain.land, landMat),
    new Mesh(terrain.rock, rockMat),
  );

  const cameraAnchors = FLY_STOPS.map(s => { const [x, z] = projectAsiaCoords(s.lon, s.lat); return new Vector3(x, shared.modelHeight(s.lon, s.lat) + 0.04, z); });
  const sampleSurface = shared.getSampleSurface();
  const pinPosition = ({ lon, lat }, lift) => { const [x, z] = projectAsiaCoords(lon, lat); return new Vector3(x, (sampleSurface(x, z) ?? shared.modelHeight(lon, lat)) + lift, z); };
  const routeAnchors = FLY_STOPS.map(stop => pinPosition(stop.pins.find(pin => pin.primary), 0.04));
  pinRecords.forEach(rec => rec.worldPos.copy(pinPosition(rec.pin, rec.pin.primary ? 0.54 : 0.34)));

  const { group: arcs, curves, tracer } = createFlightArcs(routeAnchors);
  const { group: beaconGroup, markers } = createBeaconMarkers(routeAnchors);
  scene.add(arcs, beaconGroup);

  const camera = new PerspectiveCamera(35, 1, 0.15, 120);
  const vecs = { eye: new Vector3(), focus: new Vector3(), eyeA: new Vector3(), eyeB: new Vector3(), focusA: new Vector3(), focusB: new Vector3(), proj: new Vector3() };
  const viewSize = { w: 1280, h: 720 };
  const renderCtx = { renderer, scene, fog, oceanMat, livingOcean, oceanCurrents, terrainRealism, keyLight, camera, seaColors, lightColors, liveSeaColor, liveLightColor, cameraAnchors, curves, tracer, markers, vecs, reducedMotion, pinRecords, viewSize, metrics };

  return {
    renderAt: (progress, now, dt) => renderFlythroughSceneFrame(renderCtx, progress, now, dt),
    resize() {
      const rect = canvas.getBoundingClientRect();
      viewSize.w = Math.max(1, Math.round(rect.width)); viewSize.h = Math.max(1, Math.round(rect.height));
      const maxDpr = viewSize.w >= 900 ? 1.5 : 1.25;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.setSize(viewSize.w, viewSize.h, false);
      camera.aspect = viewSize.w / viewSize.h;
      camera.updateProjectionMatrix();
      refreshCachedMetrics();
    },
    dispose() {
      livingOcean.dispose();
      oceanCurrents.dispose();
      skyEnv.dispose();
      scene.traverse(obj => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach(m => m?.dispose?.());
        else obj.material?.dispose?.();
      });
      asiaMap.dispose();
      renderer.dispose();
    },
  };
}

function attachFlythroughObservers({ section, state, reducedMotion, computeScrollProgress, refreshCachedMetrics, updateCard, initWebGL, scheduleLoop }) {
  let scrollRaf = 0;
  const applyScroll = () => {
    scrollRaf = 0;
    state.targetProgress = computeScrollProgress();
    if (!state.sceneState) updateCard(MathUtils.clamp(Math.round(state.targetProgress * (FLY_STOPS.length - 1)), 0, FLY_STOPS.length - 1), state.targetProgress);
    scheduleLoop();
  };
  const onScroll = () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(applyScroll);
  };
  const preloadObserver = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) { void initWebGL(); preloadObserver.disconnect(); } }, { rootMargin: '-88px 0px 240px 0px' });
  preloadObserver.observe(section);
  new IntersectionObserver(entries => {
    state.visible = entries.some(e => e.isIntersecting);
    if (state.visible) { void initWebGL(); applyScroll(); }
    else if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
  }, { rootMargin: '-88px 0px 0px 0px' }).observe(section);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
    else if (!document.hidden && state.visible) scheduleLoop();
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { refreshCachedMetrics(); onScroll(); }, { passive: true });
  reducedMotion.addEventListener('change', onScroll);
}

export function mountAnatomyFlythrough() {
  const section = document.getElementById('anatomi-asia');
  const canvas = document.getElementById('anatomy-canvas');
  if (!section || !canvas) return;

  const dom = collectFlythroughDom(section, canvas);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pinRecords = buildFlythroughPinRecords(dom.pinsHost);
  const metrics = { cachedHeaderH: 76, cachedCardRight: 460, cachedCardTop: 360 };
  const state = { activeIdx: 0, lastFillScale: '', lastCoords: '', targetProgress: 0, smoothProgress: 0, mounted: false, visible: false, rafId: 0, lastNow: 0, sceneState: null };

  const refreshCachedMetrics = () => {
    metrics.cachedHeaderH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 64;
    if (dom.cardEl && canvas) {
      const cRect = canvas.getBoundingClientRect(), cardRect = dom.cardEl.getBoundingClientRect();
      if (cardRect.width > 0) { metrics.cachedCardRight = Math.max(0, cardRect.right - cRect.left); metrics.cachedCardTop = Math.max(110, cardRect.top - cRect.top); }
    }
    for (const rec of pinRecords) { rec.halfW = (rec.el.offsetWidth || 140) * 0.5; rec.pinH = rec.el.offsetHeight || 28; }
  };

  const updateCard = createFlythroughCardController(dom, state, reducedMotion);
  const getStageMetrics = () => { const rect = section.getBoundingClientRect(); return { rect, travel: Math.max(1, rect.height - Math.max(1, window.innerHeight - metrics.cachedHeaderH)) }; };
  const computeScrollProgress = () => { const { rect, travel } = getStageMetrics(); return MathUtils.clamp((metrics.cachedHeaderH - rect.top) / travel, 0, 1); };
  const scrollToStop = index => {
    const { rect, travel } = getStageMetrics();
    const destTop = window.scrollY + rect.top - metrics.cachedHeaderH + (index / Math.max(1, FLY_STOPS.length - 1)) * travel;
    if (!reducedMotion.matches && typeof window.__sapaSmoothScrollTo === 'function') { window.__sapaSmoothScrollTo(destTop); return; }
    window.scrollTo({ top: destTop, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  };
  dom.navButtons.forEach(btn => btn.addEventListener('click', () => scrollToStop(Number(btn.dataset.flyStop ?? 0))));

  function frame(now) {
    state.rafId = 0;
    if (!state.visible || document.hidden) return;
    const diff = state.targetProgress - state.smoothProgress;
    const settling = Math.abs(diff) > 0.0005;
    if (!settling && state.lastRenderMs && (now - state.lastRenderMs) < 42) {
      if (!reducedMotion.matches) state.rafId = requestAnimationFrame(frame);
      return;
    }
    const dt = state.lastNow ? Math.min(0.06, Math.max(0.008, (now - state.lastNow) / 1000)) : 0.016;
    state.lastNow = now;
    state.lastRenderMs = now;
    if (reducedMotion.matches) state.smoothProgress = state.targetProgress;
    else { state.smoothProgress += diff * (1 - Math.exp(-dt * 14)); if (Math.abs(diff) < 0.0004) state.smoothProgress = state.targetProgress; }
    updateCard(MathUtils.clamp(Math.round(state.smoothProgress * (FLY_STOPS.length - 1)), 0, FLY_STOPS.length - 1), state.smoothProgress);
    state.sceneState?.renderAt(state.smoothProgress, now, dt);
    if (!reducedMotion.matches || Math.abs(state.targetProgress - state.smoothProgress) > 0.0005) {
      state.rafId = requestAnimationFrame(frame);
    } else {
      state.lastNow = 0;
    }
  }
  const scheduleLoop = () => { if (!state.rafId && state.visible) state.rafId = requestAnimationFrame(frame); };

  async function initWebGL() {
    if (state.mounted) return;
    state.mounted = true;
    section.dataset.flyState = 'loading';
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      state.sceneState?.dispose?.();
      state.sceneState = null;
      section.dataset.flyState = 'fallback';
    }, { once: true });
    try {
      const sceneState = await createFlythroughWebGL({ canvas, pinRecords, metrics, reducedMotion, refreshCachedMetrics });
      new ResizeObserver(() => { sceneState.resize(); sceneState.renderAt(state.smoothProgress, performance.now()); }).observe(canvas);
      sceneState.resize();
      state.sceneState = sceneState;
      section.dataset.flyState = 'ready';
      sceneState.renderAt(state.smoothProgress, performance.now());
      if (state.visible) scheduleLoop();
    } catch { section.dataset.flyState = 'fallback'; }
  }

  attachFlythroughObservers({ section, state, reducedMotion, computeScrollProgress, refreshCachedMetrics, updateCard, initWebGL, scheduleLoop });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
    state.sceneState?.dispose?.();
    state.sceneState = null;
  }, { once: true });
  refreshCachedMetrics();
  state.targetProgress = state.smoothProgress = computeScrollProgress();
  updateCard(0, state.targetProgress);
}
