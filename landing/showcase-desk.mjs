import { getCurrentUser } from './auth.mjs';
import { isMobileDevice } from './mobile-guard.mjs';
import { playPhraseWithManifest } from './audio-player.mjs';

const LANDING_ASIA_DESK_THEME = {
  id: 'ASIA48',
  mode: 'asia',
  name: '48 Negara Asia',
  region: '5 Kawasan · Sapa Asia',
  title: 'Ekspedisi Lintas Asia',
  greeting: 'Sapa Asia',
  native: '48 Negara · 5 Kawasan',
  meaning: 'Jurnal budaya, peta misi, dan paspor dinamis untuk 48 negara Asia',
  note: 'Ganti negara kapan saja di Dashboard untuk melihat aksara dan peta tiap negara.',
  routeLabels: ['AMATI', 'PILIH TINDAKAN', 'TERAPKAN'],
  visitedIds: ['IDN', 'JPN', 'THA', 'KOR', 'SGP', 'IND', 'UZB', 'TUR', 'VNM', 'MYS', 'SAU'],
  conqueredIds: ['IDN', 'JPN', 'THA', 'KOR'],
  visitedCount: 11,
  conqueredCount: 4,
  totalStamps: 4,
  stamped: false,
  completedSteps: 1,
};

const showcaseItems = {
  journal: {
    eyebrow: '01 / 03 · Jurnal Budaya & Bahasa',
    title: 'Catatan tempat, etika, dan sapaan 48 negara',
    body: 'Setiap negara membuka halaman jurnal dinamis berisi aksara asli, audio pengucapan, serta etika setempat.',
  },
  mission: {
    eyebrow: '02 / 03 · Peta Misi Interaktif',
    title: 'Susuri rute bersama Nara',
    body: 'Pilih tindakan dan respons dialog yang tepat agar pin emas bergerak menuju titik tujuan di peta negara.',
  },
  passport: {
    eyebrow: '03 / 03 · Paspor Ekspedisi 3D',
    title: 'Kumpulkan stempel 48 negara Asia',
    body: 'Tuntaskan empat tahapan belajar di Dashboard untuk membuka dan mengecap stempel tiap negara.',
  },
};

const actScrollTargets = {
  overview: 0.02,
  journal: 0.34,
  mission: 0.63,
  passport: 0.90,
};

const desktopKeyframes = [
  { p: 0.00, pos: [0, 9.4, 10.4], look: [0, 0.05, 0.22] },
  { p: 0.14, pos: [0, 9.1, 10.0], look: [0, 0.05, 0.22] },
  { p: 0.34, pos: [-1.55, 6.25, 6.15], look: [-1.55, 0.14, 0.22] },
  { p: 0.44, pos: [-1.50, 6.25, 6.15], look: [-1.50, 0.14, 0.22] },
  { p: 0.62, pos: [1.55, 6.15, 6.15], look: [1.55, 0.14, 0.12] },
  { p: 0.72, pos: [1.60, 6.15, 6.15], look: [1.60, 0.14, 0.12] },
  { p: 0.88, pos: [4.85, 6.25, 6.25], look: [4.85, 0.18, 0.20] },
  { p: 1.00, pos: [4.85, 6.25, 6.25], look: [4.85, 0.18, 0.20] },
];

const mobileKeyframes = [
  { p: 0.00, pos: [0, 13.3, 8.3], look: [0, 0.05, 0.95] },
  { p: 0.14, pos: [0, 12.8, 8.0], look: [0, 0.05, 0.95] },
  { p: 0.34, pos: [-2.85, 6.2, 6.2], look: [-3.05, 0.12, 1.15] },
  { p: 0.44, pos: [-2.85, 6.2, 6.2], look: [-3.05, 0.12, 1.15] },
  { p: 0.62, pos: [0.18, 6.0, 6.1], look: [0.18, 0.14, 0.95] },
  { p: 0.72, pos: [0.18, 6.0, 6.1], look: [0.18, 0.14, 0.95] },
  { p: 0.88, pos: [3.85, 6.0, 6.1], look: [3.85, 0.18, 1.05] },
  { p: 1.00, pos: [3.85, 6.0, 6.1], look: [3.85, 0.18, 1.05] },
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

function sampleKeyframes(frames, p) {
  if (p <= frames[0].p) return { pos: frames[0].pos, look: frames[0].look };
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (p <= b.p) {
      const span = Math.max(0.0001, b.p - a.p);
      const t = smoothstep((p - a.p) / span);
      return {
        pos: [
          a.pos[0] + (b.pos[0] - a.pos[0]) * t,
          a.pos[1] + (b.pos[1] - a.pos[1]) * t,
          a.pos[2] + (b.pos[2] - a.pos[2]) * t,
        ],
        look: [
          a.look[0] + (b.look[0] - a.look[0]) * t,
          a.look[1] + (b.look[1] - a.look[1]) * t,
          a.look[2] + (b.look[2] - a.look[2]) * t,
        ],
      };
    }
  }
  const last = frames[frames.length - 1];
  return { pos: last.pos, look: last.look };
}

function actFromProgress(p) {
  if (p < 0.18) return 'overview';
  if (p < 0.47) return 'journal';
  if (p < 0.75) return 'mission';
  return 'passport';
}

function deskCamera(progress, aspect) {
  if (aspect >= 1.35) return sampleKeyframes(desktopKeyframes, progress);
  const camera = sampleKeyframes(mobileKeyframes, progress);
  const detailBlend = smoothstep((progress - 0.14) / (0.34 - 0.14));
  const fittedAspect = 1.43 - detailBlend * 0.34;
  const zoom = Math.min(1, aspect / fittedAspect);
  const lift = (1 - zoom) * (1.3 + detailBlend * 1.25);
  return {
    pos: [camera.pos[0], camera.pos[1], camera.pos[2] + lift],
    look: [camera.look[0], camera.look[1], camera.look[2] + lift],
    zoom,
  };
}

const SHOWCASE_HOVER_LABELS = {
  journal: 'Klik 3D: Fokus ke Jurnal',
  mission: 'Klik 3D: Fokus ke Peta Misi',
  passport: 'Klik 3D: Fokus ke Paspor',
  stamp: 'Klik 3D: Tekan Stempel Kayu',
};

const DEFAULT_HOVER_HINT = 'Gulir atau klik objek 3D di meja';

function bindDeskPhraseAudioButton(btn) {
  if (!btn || btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';
  const label = btn.querySelector('span') || btn;
  const idleText = label.textContent || 'Dengar';
  btn.addEventListener('click', () => {
    btn.setAttribute('aria-pressed', 'true');
    playPhraseWithManifest('すみません', 'ja-JP', {
      button: btn,
      rate: 0.94,
      onFinish() {
        btn.setAttribute('aria-pressed', 'false');
        if (label) label.textContent = idleText;
      },
      onFallback(text, lang, _b, rate) {
        if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
          try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(text);
            u.lang = lang; u.rate = rate;
            window.speechSynthesis.speak(u);
          } catch { /* speech synthesis unavailable */ }
        }
        window.setTimeout(() => { btn.setAttribute('aria-pressed', 'false'); }, 1200);
      },
    });
  });
}

function applyShowcaseUiDom(dom, state, act, p, onEnterPassport) {
  if (dom.progressFill) dom.progressFill.style.transform = `scaleX(${clamp(0.04 + p * 0.96, 0.04, 1).toFixed(4)})`;
  if (act === 'mission') {
    const sub = clamp((p - 0.49) / 0.22, 0, 1);
    const stepIdx = sub < 0.34 ? 0 : (sub < 0.7 ? 1 : 2);
    if (stepIdx !== state.activeRouteIdx) {
      state.activeRouteIdx = stepIdx;
      for (const li of dom.routeSteps) li.dataset.active = String(Number(li.dataset.routeStep) === stepIdx);
    }
  }
  if (act === state.currentAct) return;
  const prevAct = state.currentAct;
  state.currentAct = act;
  if (state.hovered3D) {
    state.hovered3D = null;
    dom.canvas.style.cursor = '';
    if (dom.hoverBadge) dom.hoverBadge.textContent = DEFAULT_HOVER_HINT;
  }
  if (dom.introBanner) dom.introBanner.dataset.visible = String(act === 'overview');
  dom.panel.dataset.act = act;
  dom.panel.inert = act === 'overview';
  if (act !== 'overview' && act in showcaseItems) {
    state.activeDetail = act;
    const item = showcaseItems[act];
    if (dom.eyebrow) dom.eyebrow.textContent = item.eyebrow;
    if (dom.title) dom.title.textContent = item.title;
    if (dom.body) dom.body.textContent = item.body;
    for (const art of dom.artifacts) art.hidden = art.dataset.artifact !== act;
  }
  for (const pill of dom.navPills) pill.setAttribute('aria-pressed', String(pill.dataset.deskAct === act));
  for (const hs of dom.hotspots) hs.dataset.active = String(hs.dataset.hotspot === act);
  if (act === 'passport' && prevAct !== 'passport') onEnterPassport();
}

function bindShowcaseInteractions({ dom, state, scrollToAct, sync3D, ensureLoop, updateFromScroll, readHeaderH, signal }) {
  dom.section.addEventListener('click', event => {
    const pill = event.target.closest('[data-desk-act]');
    if (pill) { scrollToAct(pill.dataset.deskAct); return; }
    const hs = event.target.closest('[data-hotspot]');
    if (hs) scrollToAct(hs.dataset.hotspot);
  }, { signal });
  dom.restampBtn?.addEventListener('click', () => { state.view?.triggerStamp?.(); ensureLoop(); }, { signal });
  bindDeskPhraseAudioButton(dom.section.querySelector('#desk-journal-audio'));

  let hoverRaf = 0;
  let pendingPointer = null;
  dom.canvas.addEventListener('pointermove', event => {
    if (!state.view || event.pointerType === 'touch') return;
    pendingPointer = { x: event.clientX, y: event.clientY };
    if (hoverRaf) return;
    hoverRaf = requestAnimationFrame(() => {
      hoverRaf = 0;
      const pt = pendingPointer;
      pendingPointer = null;
      if (!pt || !state.view) return;
      const rect = dom.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        state.pointerAim = {
          x: clamp(((pt.x - rect.left) / rect.width) * 2 - 1, -1, 1),
          y: clamp(((pt.y - rect.top) / rect.height) * 2 - 1, -1, 1),
        };
      }
      const hit = state.view.pickObject(pt.x, pt.y);
      if (hit !== state.hovered3D) {
        state.hovered3D = hit;
        dom.canvas.style.cursor = hit ? 'pointer' : 'grab';
        if (dom.hoverBadge) dom.hoverBadge.textContent = hit ? SHOWCASE_HOVER_LABELS[hit] : DEFAULT_HOVER_HINT;
      }
      sync3D();
    });
  }, { passive: true, signal });

  dom.canvas.addEventListener('pointerleave', () => {
    if (hoverRaf) { cancelAnimationFrame(hoverRaf); hoverRaf = 0; }
    pendingPointer = null;
    state.hovered3D = null;
    state.pointerAim = { x: 0, y: 0 };
    dom.canvas.style.cursor = '';
    if (dom.hoverBadge) dom.hoverBadge.textContent = DEFAULT_HOVER_HINT;
    sync3D();
  }, { signal });

  dom.canvas.addEventListener('click', event => {
    if (!state.view) return;
    const hit = state.view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    if (hit === 'stamp') {
      if (state.currentAct === 'passport') { state.view.triggerStamp(); ensureLoop(); }
      else scrollToAct('passport');
      return;
    }
    scrollToAct(hit);
  }, { signal });

  let scrollScheduled = false;
  window.addEventListener('scroll', () => {
    if (!state.visible || scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      state.pointerAim = { x: 0, y: 0 };
      updateFromScroll();
    });
  }, { passive: true, signal });
  window.addEventListener('resize', () => { readHeaderH(); if (state.visible) updateFromScroll(); }, { passive: true, signal });
  signal.addEventListener('abort', () => { if (hoverRaf) { cancelAnimationFrame(hoverRaf); hoverRaf = 0; } }, { once: true });
}

function attachShowcaseLifecycle({ dom, state, motion, controller, signal, updateFromScroll, sync3D, ensureLoop }) {
  const release = () => { cancelAnimationFrame(state.rafId); state.rafId = 0; state.view?.dispose(); state.view = undefined; };
  const showPoster = () => {
    state.fallback = true;
    release();
    dom.host.dataset.deskRender = 'poster';
    for (const hotspot of dom.hotspots) hotspot.hidden = true;
    if (dom.restampBtn) dom.restampBtn.hidden = true;
  };

  async function ensureMounted() {
    if (state.fallback || state.view || state.pending) return;
    state.pending = true;
    try {
      const { createExpeditionView } = await import('./expedition-table.mjs');
      const mounted = await createExpeditionView(dom.host, dom.canvas, {
        cinema: true,
        initialTheme: LANDING_ASIA_DESK_THEME,
      });
      if (signal.aborted || state.fallback) { mounted.dispose(); return; }
      const passportWasOpen = state.currentAct === 'passport';
      state.view = mounted;
      state.view.resize();
      if (state.visible) {
        updateFromScroll();
        if (passportWasOpen && state.currentAct === 'passport') state.view.triggerStamp();
      } else {
        state.view.step(0.016, true, performance.now() / 1000);
        dom.host.dataset.deskRender = 'ready';
      }
      if (dom.restampBtn) dom.restampBtn.disabled = false;
    } catch {
      if (!signal.aborted) showPoster();
    } finally {
      state.pending = false;
    }
  }

  function onVisibilityChange(entry) {
    state.visible = entry.isIntersecting;
    if (!state.visible) { cancelAnimationFrame(state.rafId); state.rafId = 0; return; }
    updateFromScroll();
    if (state.fallback) return;
    if (state.view) { state.view.resize(); sync3D(); return; }
    void ensureMounted();
  }

  const sizeObserver = new ResizeObserver(() => { if (state.view && state.visible) { state.view.resize(); sync3D(); } });
  sizeObserver.observe(dom.host);
  const preloadObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    preloadObserver.disconnect();
    void ensureMounted();
  }, { rootMargin: '240px 0px' });
  preloadObserver.observe(dom.section);
  const intersection = new IntersectionObserver(([entry]) => onVisibilityChange(entry), { rootMargin: '0px' });
  intersection.observe(dom.section);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; }
    else if (!document.hidden && state.visible && state.view) ensureLoop();
  }, { signal });
  motion.addEventListener('change', () => sync3D(), { signal });
  dom.canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); showPoster(); }, { signal });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    controller.abort();
    sizeObserver.disconnect();
    preloadObserver.disconnect();
    intersection.disconnect();
    release();
  }, { signal });
}

const MOBILE_DESK_PREVIEWS = {
  overview: { src: './media/expedition-poster.png', alt: 'Meja Ekspedisi Sapa Asia dengan jurnal, peta misi, dan paspor', badge: 'Meja Ekspedisi · 4 Ruang Belajar', progress: 0.25 },
  journal: { src: '/landing/profile/photos/JPN/nakamise.webp', alt: 'Lorong Nakamise di Asakusa, Tokyo', badge: '01 · Jurnal Budaya & Audio Sapaan', progress: 0.5 },
  mission: { src: './media/expedition-route.png', alt: 'Peta rute misi Asakusa bersama Nara', badge: '02 · Peta Misi & Rute Interaktif', progress: 0.75 },
  passport: { src: './media/nara-stamp.webp', alt: 'Nara mengecap stempel Paspor Sapa Asia', badge: '03 · Paspor & Stempel Negara', progress: 1 },
};

function bindMobileDeskExtras(panel, restampBtn) {
  bindDeskPhraseAudioButton(panel.querySelector('#desk-journal-audio'));
  const routeSteps = [...panel.querySelectorAll('[data-route-step]')];
  routeSteps.forEach((li, idx) => {
    li.style.cursor = 'pointer';
    li.addEventListener('click', () => routeSteps.forEach((item, i) => { item.dataset.active = String(i === idx); }));
  });
  const seals = [...panel.querySelectorAll('.desk-art-seal')];
  restampBtn?.addEventListener('click', () => {
    seals.forEach((seal, idx) => {
      seal.classList.remove('is-stamped-pop');
      void seal.offsetWidth;
      window.setTimeout(() => seal.classList.add('is-stamped-pop'), idx * 90);
    });
    restampBtn.textContent = '3 Stempel Paspor Tercap';
    window.setTimeout(() => { restampBtn.textContent = 'Coba tekan stempel Paspor'; }, 2200);
  });
}

function mountMobileShowcaseDesk({ section, host, canvas, panel }) {
  canvas.remove();
  host.hidden = true;
  section.dataset.mobile2d = 'true';

  const introBanner = document.getElementById('desk-intro-banner');
  const eyebrow = document.getElementById('showcase-eyebrow');
  const title = document.getElementById('showcase-title');
  const body = document.getElementById('showcase-body');
  const progressFill = document.getElementById('desk-progress-fill');
  const restampBtn = document.getElementById('desk-restamp-btn');
  const navPills = [...section.querySelectorAll('[data-desk-act]')];
  const artifacts = [...panel.querySelectorAll('[data-artifact]')];

  const sub = section.querySelector('.fly-topbar-sub');
  if (sub) sub.textContent = 'Pratinjau interaktif Jurnal, Peta Misi & Paspor';
  const introHeading = document.getElementById('journey-title');
  if (introHeading) introHeading.textContent = 'Meja Ekspedisi';
  const introCopy = introBanner?.querySelector('p');
  if (introCopy) introCopy.textContent = 'Ketuk tombol di bawah untuk mencoba cuplikan Jurnal, Peta Misi, dan Paspor sebelum masuk ke Dashboard.';
  const passportPill = section.querySelector('[data-desk-act="passport"]');
  if (passportPill) passportPill.textContent = 'Paspor';
  if (restampBtn) { restampBtn.disabled = false; restampBtn.textContent = 'Coba tekan stempel Paspor ↻'; }

  const uiWrap = section.querySelector('.desk-cinema-ui');
  const mobileStage = document.createElement('figure');
  mobileStage.className = 'desk-mobile-stage';
  mobileStage.innerHTML = `<img id="desk-mobile-img" src="${MOBILE_DESK_PREVIEWS.overview.src}" alt="${MOBILE_DESK_PREVIEWS.overview.alt}" width="640" height="400" loading="lazy"><figcaption id="desk-mobile-badge">${MOBILE_DESK_PREVIEWS.overview.badge}</figcaption>`;
  if (uiWrap && introBanner) uiWrap.insertBefore(mobileStage, introBanner);

  bindMobileDeskExtras(panel, restampBtn);

  const mobileImg = mobileStage.querySelector('#desk-mobile-img');
  const mobileBadge = mobileStage.querySelector('#desk-mobile-badge');
  const selectMobileAct = act => {
    const next = act in MOBILE_DESK_PREVIEWS ? act : 'overview';
    const meta = MOBILE_DESK_PREVIEWS[next];
    if (mobileImg) { mobileImg.src = meta.src; mobileImg.alt = meta.alt; }
    if (mobileBadge) mobileBadge.textContent = meta.badge;
    if (progressFill) progressFill.style.transform = `scaleX(${meta.progress})`;
    const isOverview = next === 'overview';
    if (introBanner) { introBanner.dataset.visible = String(isOverview); introBanner.hidden = !isOverview; }
    panel.dataset.act = next; panel.hidden = isOverview; panel.inert = isOverview;
    if (!isOverview && next in showcaseItems) {
      const item = showcaseItems[next];
      if (eyebrow) eyebrow.textContent = item.eyebrow;
      if (title) title.textContent = item.title;
      if (body) body.textContent = item.body;
      for (const art of artifacts) art.hidden = art.dataset.artifact !== next;
    }
    for (const pill of navPills) pill.setAttribute('aria-pressed', String(pill.dataset.deskAct === next));
  };
  navPills.forEach(pill => pill.addEventListener('click', () => selectMobileAct(pill.dataset.deskAct)));
  selectMobileAct('overview');
}

function createShowcaseController(dom, state, motion) {
  function tick(now) {
    state.rafId = 0;
    if (!state.visible || !state.view) return;
    const dt = state.lastTick ? Math.min(0.05, (now - state.lastTick) / 1000) : 0.016;
    state.lastTick = now;
    const keepGoing = state.view.step(dt, motion.matches, now / 1000);
    dom.host.dataset.deskRender = 'ready';
    if (keepGoing && state.visible) state.rafId = requestAnimationFrame(tick);
  }
  const ensureLoop = () => {
    if (!state.visible || !state.view || state.rafId) return;
    state.lastTick = performance.now();
    state.rafId = requestAnimationFrame(tick);
  };
  const sync3D = () => {
    if (!state.view) return;
    const aspect = Math.max(1, dom.canvas.clientWidth) / Math.max(1, dom.canvas.clientHeight);
    const missionStep = state.currentAct === 'mission' ? clamp((state.scrollProgress - 0.49) / 0.22, 0, 1) * 2 : (state.currentAct === 'passport' ? 2 : 0);
    state.view.setTargets({
      activity: state.activeDetail, missionStep, overview: state.currentAct === 'overview',
      hover: state.hovered3D, pointerAim: state.pointerAim, customCamera: deskCamera(state.scrollProgress, aspect),
    });
    ensureLoop();
  };
  const updateFromScroll = () => {
    const rect = dom.section.getBoundingClientRect();
    const travel = Math.max(1, dom.section.offsetHeight - (window.innerHeight - state.cachedHeaderH));
    state.scrollProgress = clamp((state.cachedHeaderH - rect.top) / travel, 0, 1);
    applyShowcaseUiDom(dom, state, actFromProgress(state.scrollProgress), state.scrollProgress, () => { state.view?.triggerStamp?.(); ensureLoop(); });
    sync3D();
  };
  const scrollToAct = act => {
    const targetP = actScrollTargets[act];
    if (targetP === undefined) return;
    state.pointerAim = { x: 0, y: 0 };
    state.hovered3D = null;
    if (dom.hoverBadge) dom.hoverBadge.textContent = DEFAULT_HOVER_HINT;
    const travel = Math.max(1, dom.section.offsetHeight - (window.innerHeight - state.cachedHeaderH));
    const secTop = dom.section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, secTop - state.cachedHeaderH + targetP * travel), behavior: motion.matches ? 'auto' : 'smooth' });
  };
  return { ensureLoop, sync3D, updateFromScroll, scrollToAct };
}

function mountShowcaseDesk() {
  const section = document.getElementById('perjalanan');
  const host = document.getElementById('expedition-scene');
  const canvas = document.getElementById('expedition-canvas');
  const panel = document.getElementById('showcase-panel');
  if (!section || !host || !canvas || !panel) return;

  const user = getCurrentUser();
  const ctaPrimary = document.getElementById('showcase-cta-primary');
  const ctaDemo = document.getElementById('showcase-cta-demo');
  if (user) {
    if (ctaPrimary) { ctaPrimary.href = '/dashboard'; ctaPrimary.textContent = `Buka Dashboard (${user.name}) →`; }
    if (ctaDemo) ctaDemo.hidden = true;
  }
  if (isMobileDevice()) { mountMobileShowcaseDesk({ section, host, canvas, panel }); return; }

  const dom = {
    section, host, canvas, panel,
    introBanner: document.getElementById('desk-intro-banner'), eyebrow: document.getElementById('showcase-eyebrow'),
    title: document.getElementById('showcase-title'), body: document.getElementById('showcase-body'),
    hoverBadge: document.getElementById('desk-hover-badge'), progressFill: document.getElementById('desk-progress-fill'),
    restampBtn: document.getElementById('desk-restamp-btn'),
    navPills: [...section.querySelectorAll('[data-desk-act]')], artifacts: [...panel.querySelectorAll('[data-artifact]')],
    routeSteps: [...panel.querySelectorAll('[data-route-step]')], hotspots: [...host.querySelectorAll('[data-hotspot]')],
  };
  panel.inert = true;
  if (dom.restampBtn) dom.restampBtn.disabled = true;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;
  const state = {
    scrollProgress: 0, currentAct: 'overview', activeDetail: 'journal', activeRouteIdx: 0,
    hovered3D: null, pointerAim: { x: 0, y: 0 }, view: undefined,
    visible: false, pending: false, fallback: false, rafId: 0, lastTick: 0, cachedHeaderH: 68,
  };
  const readHeaderH = () => { const h = document.querySelector('.site-header'); state.cachedHeaderH = h ? h.offsetHeight : 68; };
  readHeaderH();

  const { ensureLoop, sync3D, updateFromScroll, scrollToAct } = createShowcaseController(dom, state, motion);
  bindShowcaseInteractions({ dom, state, scrollToAct, sync3D, ensureLoop, updateFromScroll, readHeaderH, signal });
  attachShowcaseLifecycle({ dom, state, motion, controller, signal, updateFromScroll, sync3D, ensureLoop });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountShowcaseDesk, { once: true });
} else {
  mountShowcaseDesk();
}
