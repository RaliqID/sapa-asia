import {
  ACESFilmicToneMapping, BufferGeometry, Color, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, QuadraticBezierCurve3, RingGeometry, Scene, SphereGeometry,
  SRGBColorSpace, TextureLoader, TubeGeometry, Vector3, WebGLRenderer,
} from './vendor/three.module.js';
import { getSharedAsiaTerrainData, projectAsiaCoords } from './world-scene.mjs';

// 5 Kawasan Asia (UN M49 · Total 48 negara)
const FLY_STOPS = [
  {
    id: 'asia-tenggara',
    step: '01 / 05',
    count: '11 negara',
    region: 'Asia Tenggara',
    greeting: 'Selamat pagi',
    copy: 'Gugusan pulau khatulistiwa dan semenanjung maritim di jalur rempah.',
    profileHref: '/profil/indonesia',
    profileLabel: 'Profil Indonesia →',
    photos: [
      { src: '/landing/profile/photos/IDN/borobudur.webp', title: 'Candi Borobudur · Magelang' },
      { src: '/landing/profile/photos/IDN/batik-tulis.webp', title: 'Canting Batik Tulis · Yogyakarta' },
      { src: '/landing/profile/photos/SGP/marina-bay.webp', title: 'Taman Marina Bay · Singapura' },
    ],
    lon: 110.2,
    lat: -4.2,
    eyeOffset: [0.9, 3.55, 4.95],
    focusOffset: [-1.05, 0.24, -0.1],
    mobileEyeOffset: [0.25, 5.1, 6.2],
    mobileFocusOffset: [0, 0.25, 1.85],
    arcLift: 3.1,
    seaColor: '#0b211c',
    lightColor: '#ffe6be',
    pins: [
      { lon: 110.2, lat: -7.6, script: 'Selamat pagi', place: 'Indonesia', primary: true },
    ],
  },
  {
    id: 'asia-timur',
    step: '02 / 05',
    count: '5 negara',
    region: 'Asia Timur',
    greeting: 'すみません · 감사합니다',
    copy: 'Kepulauan berbukit, tradisi tata krama halus, dan warisan istana klasik.',
    profileHref: '/profil/jepang',
    profileLabel: 'Profil Jepang →',
    photos: [
      { src: '/landing/profile/photos/KOR/gyeonghoeru.webp', title: 'Paviliun Gyeonghoeru · Seoul' },
      { src: '/landing/profile/photos/JPN/senso-ji.webp', title: 'Aula Senso-ji · Asakusa, Tokyo' },
      { src: '/landing/profile/photos/KOR/bukchon.webp', title: 'Desa Hanok Bukchon · Seoul' },
    ],
    lon: 135.2,
    lat: 35.8,
    eyeOffset: [0.85, 2.95, 3.85],
    focusOffset: [-1.05, 0.28, 0.05],
    mobileEyeOffset: [0.15, 4.2, 4.95],
    mobileFocusOffset: [0, 0.25, 1.6],
    arcLift: 3.4,
    seaColor: '#0e1f2c',
    lightColor: '#f7e7d0',
    pins: [
      { lon: 139.7, lat: 35.7, script: 'すみません', place: 'Jepang', primary: true },
    ],
  },
  {
    id: 'asia-selatan',
    step: '03 / 05',
    count: '9 negara',
    region: 'Asia Selatan',
    greeting: 'नमस्ते',
    copy: 'Punggung pegunungan Himalaya yang menaungi lembah sungai dan aksara kuno.',
    profileHref: '/profil/nepal',
    profileLabel: 'Profil Nepal →',
    photos: [
      { src: '/landing/media/regions/himalaya-nepal.webp', title: 'Puncak Everest & Lhotse · Nepal' },
      { src: '/landing/media/regions/taj-mahal.webp', title: 'Taj Mahal · Agra, India' },
      { src: '/landing/media/regions/paro-bhutan.webp', title: 'Biara Paro Taktsang · Bhutan' },
    ],
    lon: 85.3,
    lat: 27.8,
    eyeOffset: [1.3, 3.1, 4.65],
    focusOffset: [-0.95, 0.96, -0.05],
    mobileEyeOffset: [0.4, 4.45, 5.65],
    mobileFocusOffset: [0, 0.85, 1.6],
    arcLift: 3.3,
    seaColor: '#102226',
    lightColor: '#fff2da',
    pins: [
      { lon: 85.3, lat: 27.7, script: 'नमस्ते', place: 'Nepal', primary: true },
    ],
  },
  {
    id: 'asia-tengah',
    step: '04 / 05',
    count: '5 negara',
    region: 'Asia Tengah',
    greeting: 'Салем · Salom',
    copy: 'Stepa luas dan kota persinggahan Jalur Sutra di jantung daratan Eurasia.',
    profileHref: '/profil/uzbekistan',
    profileLabel: 'Profil Uzbekistan →',
    photos: [
      { src: '/landing/media/regions/registan-uzbekistan.webp', title: 'Alun-Alun Registan · Samarkand, Uzbekistan' },
      { src: '/landing/media/regions/almaty-kazakhstan.webp', title: 'Danau Big Almaty · Kazakhstan' },
      { src: '/landing/media/regions/tianshan-kyrgyzstan.webp', title: 'Danau Issyk-Kul & Tian Shan · Kirgizstan' },
    ],
    lon: 66.8,
    lat: 42.5,
    eyeOffset: [1.1, 3.65, 5.1],
    focusOffset: [-1.05, 0.32, 0.05],
    mobileEyeOffset: [0.3, 5.0, 6.0],
    mobileFocusOffset: [0, 0.3, 1.75],
    arcLift: 2.7,
    seaColor: '#122221',
    lightColor: '#fae4bc',
    pins: [
      { lon: 66.9, lat: 39.7, script: 'Salom', place: 'Uzbekistan', primary: true },
    ],
  },
  {
    id: 'asia-barat',
    step: '05 / 05',
    count: '18 negara',
    region: 'Asia Barat',
    greeting: 'Merhaba · أهلاً',
    copy: 'Gerbang tiga benua dari selat Bosphorus Anatolia hingga ngarai batu Petra.',
    profileHref: '/profil/turki',
    profileLabel: 'Profil Turki →',
    photos: [
      { src: '/landing/profile/photos/JOR/al-khazneh.webp', title: 'Al-Khazneh Petra · Yordania' },
      { src: '/landing/profile/photos/TUR/masjid-sultan-ahmed.webp', title: 'Masjid Sultan Ahmed · Istanbul' },
      { src: '/landing/profile/photos/TUR/kapali-carsi.webp', title: 'Grand Bazaar · Istanbul' },
    ],
    lon: 34.2,
    lat: 35.0,
    eyeOffset: [1.2, 3.85, 5.25],
    focusOffset: [-1.1, 0.34, 0.1],
    mobileEyeOffset: [0.35, 5.1, 6.2],
    mobileFocusOffset: [0, 0.32, 1.8],
    arcLift: 3.1,
    seaColor: '#17201d',
    lightColor: '#ffd492',
    pins: [
      { lon: 32.8, lat: 39.2, script: 'Merhaba', place: 'Turki', primary: true },
      { lon: 35.4, lat: 30.3, script: 'أهلاً', place: 'Yordania', primary: false },
    ],
  },
];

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

export function mountAnatomyFlythrough() {
  const section = document.getElementById('anatomi-asia');
  const canvas = document.getElementById('anatomy-canvas');
  if (!section || !canvas) return;

  const stickyEl = section.querySelector('.fly-sticky');
  const exitGate = document.getElementById('how-exit-gate');
  const gateProgressCircle = document.getElementById('how-gate-progress');
  const gateCaptionEl = document.getElementById('how-gate-caption');
  const GATE_CIRCUMFERENCE = 150.8;

  const pinsHost = document.getElementById('fly-pins');
  const stepEl = document.getElementById('fly-step-badge');
  const countEl = document.getElementById('fly-count');
  const regionEl = document.getElementById('fly-region');
  const greetingEl = document.getElementById('fly-greeting-pill');
  const coordsEl = document.getElementById('fly-coords');
  const visualEl = document.getElementById('fly-visual');
  const heroFigureEl = section.querySelector('.fly-hero-figure');
  const thumbsWrap = document.getElementById('fly-thumbs');
  const plateEl = document.getElementById('fly-plate');
  const platePathEl = document.getElementById('fly-plate-path');
  const plateLabelEl = document.getElementById('fly-plate-label');
  const plateCountriesEl = document.getElementById('fly-plate-countries');
  const photoEl = document.getElementById('fly-photo');
  const photoTitleEl = document.getElementById('fly-photo-title');
  const photoIndexEl = document.getElementById('fly-photo-index');
  const thumbBtns = Array.from(section.querySelectorAll('.fly-thumb'));
  const copyEl = document.getElementById('fly-copy');
  const profileLinkEl = document.getElementById('fly-profile-link');
  const progressFill = document.getElementById('fly-progress-fill');
  const cardEl = document.getElementById('fly-card');
  const navButtons = Array.from(section.querySelectorAll('[data-fly-stop]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let activeIdx = -1;
  let targetProgress = 0;
  let smoothProgress = 0;
  let mounted = false;
  let visible = false;
  let sheetVisible = false;
  let cachedHeaderH = 76;
  let cachedCardRight = 460;
  let cachedCardTop = 360;
  let rafId = 0;
  let sceneState = null;

  function refreshCachedMetrics() {
    cachedHeaderH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 64;
    if (cardEl && canvas) {
      const cRect = canvas.getBoundingClientRect();
      const cardRect = cardEl.getBoundingClientRect();
      if (cardRect.width > 0) {
        cachedCardRight = Math.max(0, cardRect.right - cRect.left);
        cachedCardTop = Math.max(110, cardRect.top - cRect.top);
      }
    }
    for (const rec of pinRecords) {
      rec.halfW = (rec.el.offsetWidth || 140) * 0.5;
      rec.pinH = rec.el.offsetHeight || 28;
    }
  }

  const pinRecords = [];
  if (pinsHost) {
    pinsHost.replaceChildren();
    FLY_STOPS.forEach((stop, stopIdx) => {
      stop.pins.forEach((pin) => {
        const el = document.createElement('div');
        el.className = 'fly-pin';
        el.dataset.primary = String(pin.primary);
        el.style.opacity = '0';

        const dot = document.createElement('span');
        dot.className = 'fly-pin-dot';
        const script = document.createElement('span');
        script.className = 'fly-pin-script';
        script.textContent = pin.script;
        const place = document.createElement('span');
        place.className = 'fly-pin-place';
        place.textContent = `· ${pin.place}`;

        el.append(dot, script, place);
        pinsHost.appendChild(el);
        pinRecords.push({ el, stopIdx, pin, worldPos: new Vector3(), halfW: 70, pinH: 28 });
      });
    });
  }

  function showPhoto(stop, photoIdx) {
    const photos = stop.photos || [];
    if (!photos.length) return;
    const safeIdx = MathUtils.clamp(photoIdx, 0, photos.length - 1);
    const item = photos[safeIdx];
    if (photoEl) {
      if (photoEl.getAttribute('src') !== item.src) photoEl.src = item.src;
      photoEl.alt = item.title;
    }
    if (photoTitleEl) photoTitleEl.textContent = item.title;
    if (photoIndexEl) photoIndexEl.textContent = `${safeIdx + 1} / ${photos.length}`;

    thumbBtns.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === safeIdx));
    });
  }

  thumbBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const stop = FLY_STOPS[activeIdx >= 0 ? activeIdx : 0];
      const idx = Number(btn.dataset.photoIdx ?? 0);
      showPhoto(stop, idx);
    });
  });

  function updateCard(idx, progress) {
    if (progressFill) {
      progressFill.style.transform = `scaleX(${MathUtils.clamp(progress, 0, 1).toFixed(4)})`;
    }

    const maxSeg = FLY_STOPS.length - 1;
    const scaled = MathUtils.clamp(progress, 0, 1) * maxSeg;
    const iA = Math.min(maxSeg, Math.floor(scaled));
    const iB = Math.min(maxSeg, iA + 1);
    const t = smoothstep(scaled - iA);
    if (coordsEl) {
      const lon = MathUtils.lerp(FLY_STOPS[iA].lon, FLY_STOPS[iB].lon, t);
      const lat = MathUtils.lerp(FLY_STOPS[iA].lat, FLY_STOPS[iB].lat, t);
      coordsEl.textContent = formatCoords(lon, lat);
    }

    if (idx === activeIdx) return;
    activeIdx = idx;
    const stop = FLY_STOPS[idx] || FLY_STOPS[0];
    section.dataset.flyStopId = stop.id;

    if (stepEl) stepEl.textContent = stop.step;
    if (countEl) countEl.textContent = stop.count;
    if (regionEl) regionEl.textContent = stop.region;
    if (greetingEl) greetingEl.textContent = stop.greeting;
    if (copyEl) copyEl.textContent = stop.copy;

    if (profileLinkEl) {
      profileLinkEl.href = stop.profileHref;
      profileLinkEl.textContent = stop.profileLabel;
    }

    if (stop.photos && stop.photos.length) {
      if (visualEl) visualEl.dataset.kind = 'photo';
      if (heroFigureEl) heroFigureEl.hidden = false;
      if (thumbsWrap) thumbsWrap.hidden = false;
      if (plateEl) plateEl.hidden = true;

      thumbBtns.forEach((btn, i) => {
        const p = stop.photos[i];
        if (!p) return;
        btn.setAttribute('aria-label', `Foto ${i + 1}: ${p.title}`);
        const img = btn.querySelector('img');
        if (img && img.getAttribute('src') !== p.src) img.src = p.src;
      });
      showPhoto(stop, 0);
    } else {
      if (visualEl) visualEl.dataset.kind = 'plate';
      if (heroFigureEl) heroFigureEl.hidden = true;
      if (thumbsWrap) thumbsWrap.hidden = true;
      if (plateEl) plateEl.hidden = false;
      if (platePathEl && stop.platePath) platePathEl.setAttribute('d', stop.platePath);
      if (plateLabelEl) plateLabelEl.textContent = stop.plateLabel || '';
      if (plateCountriesEl) plateCountriesEl.textContent = stop.plateCountries || '';
    }

    navButtons.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === idx));
    });

    if (cardEl && !reducedMotion.matches) {
      cardEl.dataset.swap = 'true';
      requestAnimationFrame(() => {
        cardEl.dataset.swap = 'false';
      });
    }
  }

  function getStageMetrics() {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const headerH = cachedHeaderH;
    const stageH = Math.max(320, vh - headerH);
    const totalTravel = Math.max(1, rect.height - stageH);
    if (reducedMotion.matches) {
      return { rect, headerH, stageH, totalTravel, holdPx: 0, revealEndPx: 0, flySpan: totalTravel };
    }
    const holdPx = Math.round(stageH * 0.56);
    const revealEndPx = Math.round(holdPx + stageH * 0.94);
    const flySpan = Math.max(1, totalTravel - revealEndPx);
    return { rect, headerH, stageH, totalTravel, holdPx, revealEndPx, flySpan };
  }

  window.__sapaFlyRevealOffset = () => getStageMetrics().revealEndPx;

  let lastRiseKey = '';
  let lastCaption = '';

  function applyCurtainReveal(metrics) {
    const raw = metrics.headerH - metrics.rect.top;
    if (reducedMotion.matches) {
      window.__sapaScrollDamping = 1;
      sheetVisible = true;
      stickyEl?.style.setProperty('--fly-rise', '0%');
      stickyEl?.style.setProperty('--fly-sheet-radius', '0px');
      section.dataset.revealed = 'true';
      section.dataset.settled = 'true';
      return MathUtils.clamp(raw / metrics.totalTravel, 0, 1);
    }

    const chargeT = metrics.holdPx > 0 ? MathUtils.clamp(raw / metrics.holdPx, 0, 1) : 1;
    window.__sapaGateCharge = chargeT;
    const riseSpan = Math.max(1, metrics.revealEndPx - metrics.holdPx);
    const riseLinear = MathUtils.clamp((raw - metrics.holdPx) / riseSpan, 0, 1);
    const riseEased = smoothstep(riseLinear);

    if (raw > -24 && raw < metrics.holdPx) {
      window.__sapaScrollDamping = 0.42;
    } else if (raw >= metrics.holdPx && raw < metrics.revealEndPx) {
      window.__sapaScrollDamping = MathUtils.lerp(0.55, 1, riseLinear);
    } else {
      window.__sapaScrollDamping = 1;
    }

    if (gateProgressCircle) {
      gateProgressCircle.style.strokeDashoffset = (GATE_CIRCUMFERENCE * (1 - chargeT)).toFixed(1);
    }
    if (exitGate) {
      const charging = String(raw > 4 && riseLinear < 0.12);
      if (exitGate.dataset.charging !== charging) exitGate.dataset.charging = charging;
    }
    if (gateCaptionEl) {
      const nextCap = chargeT >= 0.85
        ? 'Membuka 5 Kawasan Asia…'
        : chargeT > 0.08
          ? 'Terus gulir ke bawah…'
          : 'Gulir terus untuk membuka 5 Kawasan Asia';
      if (nextCap !== lastCaption) {
        lastCaption = nextCap;
        gateCaptionEl.textContent = nextCap;
      }
    }

    const risePercent = (1 - riseEased) * 102;
    const sheetRadius = Math.round((1 - riseEased) * 26);
    const riseKey = `${risePercent.toFixed(2)}|${sheetRadius}`;
    if (stickyEl && riseKey !== lastRiseKey) {
      lastRiseKey = riseKey;
      stickyEl.style.setProperty('--fly-rise', `${risePercent.toFixed(2)}%`);
      stickyEl.style.setProperty('--fly-sheet-radius', `${sheetRadius}px`);
    }

    const nowRevealed = riseLinear > 0.004;
    if (nowRevealed && !sheetVisible) {
      sheetVisible = true;
      refreshCachedMetrics();
      sceneState?.renderAt(smoothProgress, performance.now());
    } else if (!nowRevealed && sheetVisible) {
      sheetVisible = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    const revStr = String(riseLinear > 0.06);
    const setStr = String(riseLinear >= 0.985);
    if (section.dataset.revealed !== revStr) section.dataset.revealed = revStr;
    if (section.dataset.settled !== setStr) section.dataset.settled = setStr;

    return MathUtils.clamp((raw - metrics.revealEndPx) / metrics.flySpan, 0, 1);
  }

  function computeScrollProgress() {
    return applyCurtainReveal(getStageMetrics());
  }

  function scrollToStop(index) {
    const m = getStageMetrics();
    const ratio = index / Math.max(1, FLY_STOPS.length - 1);
    const destTop = window.scrollY + m.rect.top - m.headerH + m.revealEndPx + ratio * m.flySpan;
    if (!reducedMotion.matches && typeof window.__sapaSmoothScrollTo === 'function') {
      window.__sapaSmoothScrollTo(destTop);
      return;
    }
    window.scrollTo({ top: destTop, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.flyStop ?? 0);
      scrollToStop(idx);
    });
  });

  async function initWebGL() {
    if (mounted) return;
    mounted = true;
    section.dataset.flyState = 'loading';

    try {
      const loader = new TextureLoader();
      const shared = await getSharedAsiaTerrainData();
      const asiaMap = await loader.loadAsync(shared.surfaceHref);
      const terrain = shared.buildTerrain();

      const renderer = new WebGLRenderer({
        canvas,
        alpha: false,
        antialias: true,
        powerPreference: 'low-power',
      });
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;

      const seaColors = FLY_STOPS.map((s) => new Color(s.seaColor));
      const lightColors = FLY_STOPS.map((s) => new Color(s.lightColor));
      const liveSeaColor = seaColors[0].clone();
      const liveLightColor = lightColors[0].clone();

      renderer.setClearColor(liveSeaColor, 1);

      asiaMap.colorSpace = SRGBColorSpace;
      asiaMap.flipY = false;
      asiaMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      asiaMap.needsUpdate = true;

      const scene = new Scene();
      scene.background = liveSeaColor.clone();
      const fog = new Fog(liveSeaColor.clone(), 11, 32);
      scene.fog = fog;

      scene.add(new HemisphereLight('#c4e8db', '#091814', 0.96));

      const [bWest, bSouth, bEast, bNorth] = terrain.bounds;
      const bCenterX = (bWest + bEast) / 2;
      const bCenterZ = (bSouth + bNorth) / 2;

      const keyLight = new DirectionalLight(liveLightColor, 2.1);
      keyLight.position.set(bCenterX - 18, 22, bCenterZ + 18);
      keyLight.target.position.set(bCenterX, 0, bCenterZ);
      scene.add(keyLight, keyLight.target);

      const rimLight = new DirectionalLight('#f2bd6b', 0.62);
      rimLight.position.set(bCenterX + 18, 11, bCenterZ - 14);
      scene.add(rimLight);

      const oceanMat = new MeshStandardMaterial({
        color: liveSeaColor.clone().multiplyScalar(1.18),
        roughness: 0.48,
        metalness: 0.24,
      });
      const ocean = new Mesh(new PlaneGeometry(88, 66), oceanMat);
      ocean.rotation.x = -Math.PI / 2;
      ocean.position.set(bCenterX, 0.125, bCenterZ);
      scene.add(ocean);

      const graticule = createOceanGraticule();
      graticule.position.set(bCenterX, 0, bCenterZ);
      scene.add(graticule);

      const surface = new Mesh(
        terrain.land,
        new MeshStandardMaterial({
          map: asiaMap,
          roughness: 0.82,
          metalness: 0.04,
          side: DoubleSide,
        }),
      );
      const base = new Mesh(
        terrain.rock,
        new MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.85,
          metalness: 0.04,
          side: DoubleSide,
        }),
      );
      scene.add(surface, base);

      const stopCoords = FLY_STOPS.map((s) => {
        const [x, z] = projectAsiaCoords(s.lon, s.lat);
        const y = shared.modelHeight(s.lon, s.lat) + 0.04;
        return new Vector3(x, y, z);
      });

      pinRecords.forEach((rec) => {
        const [x, z] = projectAsiaCoords(rec.pin.lon, rec.pin.lat);
        const y = shared.modelHeight(rec.pin.lon, rec.pin.lat) + (rec.pin.primary ? 0.54 : 0.34);
        rec.worldPos.set(x, y, z);
      });

      const { group: arcs, curves, tracer } = createFlightArcs(stopCoords);
      const { group: beaconGroup, markers } = createBeaconMarkers(stopCoords);
      scene.add(arcs, beaconGroup);

      const camera = new PerspectiveCamera(35, 1, 0.15, 120);
      const eye = new Vector3();
      const focus = new Vector3();
      const eyeA = new Vector3();
      const eyeB = new Vector3();
      const focusA = new Vector3();
      const focusB = new Vector3();
      const proj = new Vector3();

      let viewW = 1280;
      let viewH = 720;

      function resize() {
        const rect = canvas.getBoundingClientRect();
        viewW = Math.max(1, Math.round(rect.width));
        viewH = Math.max(1, Math.round(rect.height));
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(viewW, viewH, false);
        camera.aspect = viewW / viewH;
        camera.updateProjectionMatrix();
        refreshCachedMetrics();
      }

      const ro = new ResizeObserver(() => {
        resize();
        renderAt(smoothProgress, performance.now());
      });
      ro.observe(canvas);
      resize();

      function updateProjectedPins(scaled) {
        if (!pinRecords.length) return;
        const isNarrow = viewW < 760;
        const safeLeft = isNarrow ? 12 : cachedCardRight + 16;
        const safeRight = viewW - 12;
        const safeTop = isNarrow ? 54 : 64;
        const safeBottom = isNarrow ? cachedCardTop - 10 : viewH - 84;

        for (const rec of pinRecords) {
          const dist = Math.abs(scaled - rec.stopIdx);
          if (dist > 0.7) {
            if (rec.el.style.opacity !== '0') rec.el.style.opacity = '0';
            continue;
          }

          proj.copy(rec.worldPos).project(camera);
          if (proj.z < -1 || proj.z > 1) {
            if (rec.el.style.opacity !== '0') rec.el.style.opacity = '0';
            continue;
          }

          const sx = (proj.x * 0.5 + 0.5) * viewW;
          const sy = (-proj.y * 0.5 + 0.5) * viewH;

          const inSafeZone =
            sx - rec.halfW >= safeLeft &&
            sx + rec.halfW <= safeRight &&
            sy - rec.pinH >= safeTop &&
            sy <= safeBottom;
          const fade = MathUtils.clamp(1 - dist / 0.7, 0, 1);
          const opacity = inSafeZone ? fade * (rec.pin.primary ? 1 : 0.85) : 0;

          rec.el.style.opacity = opacity.toFixed(3);
          if (opacity > 0.01) {
            rec.el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -100%)`;
          }
        }
      }

      function renderAt(progress, now) {
        const isNarrow = camera.aspect < 0.88;
        const maxSeg = FLY_STOPS.length - 1;
        const scaled = MathUtils.clamp(progress, 0, 1) * maxSeg;
        const idxA = Math.min(maxSeg, Math.floor(scaled));
        const idxB = Math.min(maxSeg, idxA + 1);
        const segT = smoothstep(scaled - idxA);

        liveSeaColor.lerpColors(seaColors[idxA], seaColors[idxB], segT);
        liveLightColor.lerpColors(lightColors[idxA], lightColors[idxB], segT);
        scene.background.copy(liveSeaColor);
        fog.color.copy(liveSeaColor);
        oceanMat.color.copy(liveSeaColor).multiplyScalar(1.22);
        keyLight.color.copy(liveLightColor);

        const sA = FLY_STOPS[idxA];
        const sB = FLY_STOPS[idxB];
        const cA = stopCoords[idxA];
        const cB = stopCoords[idxB];

        const eOffA = isNarrow ? sA.mobileEyeOffset : sA.eyeOffset;
        const eOffB = isNarrow ? sB.mobileEyeOffset : sB.eyeOffset;
        const fOffA = isNarrow ? sA.mobileFocusOffset : sA.focusOffset;
        const fOffB = isNarrow ? sB.mobileFocusOffset : sB.focusOffset;

        eyeA.set(cA.x + eOffA[0], cA.y + eOffA[1], cA.z + eOffA[2]);
        eyeB.set(cB.x + eOffB[0], cB.y + eOffB[1], cB.z + eOffB[2]);
        focusA.set(cA.x + fOffA[0], cA.y + fOffA[1], cA.z + fOffA[2]);
        focusB.set(cB.x + fOffB[0], cB.y + fOffB[1], cB.z + fOffB[2]);

        eye.lerpVectors(eyeA, eyeB, segT);
        if (idxA !== idxB) {
          const arcLift = Math.sin(segT * Math.PI) * ((sA.arcLift + sB.arcLift) * 0.5);
          eye.y += arcLift;
        }
        focus.lerpVectors(focusA, focusB, segT);

        if (!reducedMotion.matches) {
          const drift = now * 0.00042;
          eye.x += Math.sin(drift) * 0.14;
          eye.y += Math.cos(drift * 0.8) * 0.05;
        }

        camera.position.copy(eye);
        camera.lookAt(focus);
        camera.updateMatrixWorld();

        if (curves.length) {
          const curveIdx = Math.min(curves.length - 1, idxA);
          const curveT = idxA === maxSeg ? 1 : segT;
          curves[curveIdx].getPoint(curveT, tracer.position);
        }

        const nearestIdx = Math.round(scaled);
        const pulse = 1 + Math.sin(now * 0.003) * 0.18;
        markers.forEach((m, i) => {
          const isCurrent = i === nearestIdx;
          const s = isCurrent ? pulse * 1.2 : 0.7;
          m.ring.scale.set(s, s, 1);
          m.ring.material.opacity = isCurrent ? 0.9 : 0.26;
          m.orb.scale.setScalar(isCurrent ? 1.18 : 0.65);
        });

        renderer.render(scene, camera);
        updateProjectedPins(scaled);
      }

      sceneState = { renderAt };
      section.dataset.flyState = 'ready';
      renderAt(smoothProgress, performance.now());
      if (visible) scheduleLoop();
    } catch {
      section.dataset.flyState = 'fallback';
    }
  }

  let lastNow = 0;

  function frame(now) {
    rafId = 0;
    if (!visible || !sheetVisible) return;
    const dt = lastNow ? Math.min(0.08, Math.max(0.008, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    const diff = targetProgress - smoothProgress;
    if (reducedMotion.matches) {
      smoothProgress = targetProgress;
    } else {
      const alpha = 1 - Math.exp(-dt * 14);
      smoothProgress += diff * alpha;
      if (Math.abs(diff) < 0.0004) smoothProgress = targetProgress;
    }

    const nearestIdx = MathUtils.clamp(
      Math.round(smoothProgress * (FLY_STOPS.length - 1)),
      0,
      FLY_STOPS.length - 1,
    );
    updateCard(nearestIdx, smoothProgress);
    sceneState?.renderAt(smoothProgress, now);

    // Only keep RAF running while camera is actively moving (or gentle drift when settled), never while hidden!
    if (Math.abs(targetProgress - smoothProgress) > 0.0005) {
      rafId = requestAnimationFrame(frame);
    } else {
      lastNow = 0;
    }
  }

  function scheduleLoop() {
    if (!rafId && visible && sheetVisible) rafId = requestAnimationFrame(frame);
  }

  function onScroll() {
    targetProgress = computeScrollProgress();
    const nearestIdx = MathUtils.clamp(
      Math.round(targetProgress * (FLY_STOPS.length - 1)),
      0,
      FLY_STOPS.length - 1,
    );
    if (!sceneState) updateCard(nearestIdx, targetProgress);
    scheduleLoop();
  }

  const preloadObserver = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        initWebGL();
        preloadObserver.disconnect();
      }
    },
    { rootMargin: '320px 0px' },
  );
  preloadObserver.observe(section);

  const activeObserver = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) {
        initWebGL();
        targetProgress = computeScrollProgress();
        scheduleLoop();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
    { rootMargin: '0px' },
  );
  activeObserver.observe(section);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    refreshCachedMetrics();
    onScroll();
  }, { passive: true });
  reducedMotion.addEventListener('change', onScroll);

  refreshCachedMetrics();
  targetProgress = computeScrollProgress();
  smoothProgress = targetProgress;
  updateCard(0, targetProgress);

  if (location.hash === '#anatomi-asia' && !reducedMotion.matches) {
    requestAnimationFrame(() => {
      const m = getStageMetrics();
      if (m.headerH - m.rect.top < m.revealEndPx) {
        window.scrollTo({ top: window.scrollY + m.rect.top - m.headerH + m.revealEndPx, behavior: 'instant' });
        onScroll();
      }
    });
  }
}
