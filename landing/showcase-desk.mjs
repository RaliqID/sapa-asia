import { getCurrentUser } from './auth.mjs';
import { isMobileDevice } from './mobile-guard.mjs';

const showcaseItems = {
  journal: {
    eyebrow: 'Jurnal',
    title: 'Sebuah sapaan di Asakusa',
    body: 'Kenali lorong Nakamise dan coba ucapkan “sumimasen” sebelum menghampiri penjaga toko.',
  },
  mission: {
    eyebrow: 'Peta Misi',
    title: 'Ke Stasiun Asakusa bersama Nara',
    body: 'Mulai di Kaminarimon, lalu gunakan “sumimasen” saat bertanya arah ke stasiun.',
  },
  passport: {
    eyebrow: 'Paspor',
    title: 'Stempel dari perjalananmu',
    body: 'Di ruang belajar, selesaikan empat kegiatan ekspedisi untuk membuka stempel negara tujuanmu.',
  },
};

const actScrollTargets = {
  overview: 0.02,
  journal: 0.34,
  mission: 0.63,
  passport: 0.90,
};

const desktopKeyframes = [
  { p: 0.00, pos: [0, 9.2, 10.2], look: [0, 0.05, 0.25] },
  { p: 0.14, pos: [0, 8.9, 9.8], look: [0, 0.05, 0.25] },
  { p: 0.34, pos: [-1.45, 5.15, 5.15], look: [-2.15, 0.12, 0.18] },
  { p: 0.44, pos: [-1.25, 5.15, 5.15], look: [-2.05, 0.12, 0.18] },
  { p: 0.62, pos: [1.55, 4.9, 5.15], look: [1.15, 0.14, -0.05] },
  { p: 0.72, pos: [1.65, 4.9, 5.15], look: [1.22, 0.14, -0.05] },
  { p: 0.88, pos: [5.15, 5.1, 5.15], look: [4.75, 0.18, 0.12] },
  { p: 1.00, pos: [5.15, 5.1, 5.15], look: [4.75, 0.18, 0.12] },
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
    if (ctaPrimary) {
      ctaPrimary.href = '/dashboard';
      ctaPrimary.textContent = `Buka Dashboard (${user.name}) →`;
    }
    if (ctaDemo) ctaDemo.hidden = true;
  }

  if (isMobileDevice()) {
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
    const routeSteps = [...panel.querySelectorAll('[data-route-step]')];

    const sub = section.querySelector('.fly-topbar-sub');
    if (sub) sub.textContent = 'Pratinjau interaktif Jurnal, Peta Misi & Paspor';
    const introHeading = document.getElementById('journey-title');
    if (introHeading) introHeading.textContent = 'Meja Ekspedisi';
    const introCopy = introBanner?.querySelector('p');
    if (introCopy) introCopy.textContent = 'Ketuk tombol di bawah untuk mencoba cuplikan Jurnal, Peta Misi, dan Paspor sebelum masuk ke Dashboard.';
    const passportPill = section.querySelector('[data-desk-act="passport"]');
    if (passportPill) passportPill.textContent = 'Paspor';
    if (restampBtn) {
      restampBtn.disabled = false;
      restampBtn.textContent = 'Coba tekan stempel Paspor ↻';
    }

    const mobilePreviews = {
      overview: {
        src: './media/expedition-poster.webp',
        alt: 'Meja Ekspedisi Sapa Asia dengan jurnal, peta misi, dan paspor',
        badge: 'Meja Ekspedisi · 4 Ruang Belajar',
        progress: 0.25,
      },
      journal: {
        src: '/landing/profile/photos/JPN/nakamise.webp',
        alt: 'Lorong Nakamise di Asakusa, Tokyo',
        badge: '01 · Jurnal Budaya & Audio Sapaan',
        progress: 0.5,
      },
      mission: {
        src: './media/expedition-route.webp',
        alt: 'Peta rute misi Asakusa bersama Nara',
        badge: '02 · Peta Misi & Rute Interaktif',
        progress: 0.75,
      },
      passport: {
        src: './media/nara-stamp.webp',
        alt: 'Nara mengecap stempel Paspor Sapa Asia',
        badge: '03 · Paspor & Stempel Negara',
        progress: 1,
      },
    };

    const uiWrap = section.querySelector('.desk-cinema-ui');
    const mobileStage = document.createElement('figure');
    mobileStage.className = 'desk-mobile-stage';
    mobileStage.innerHTML = `
      <img id="desk-mobile-img" src="${mobilePreviews.overview.src}" alt="${mobilePreviews.overview.alt}" width="640" height="400" loading="lazy">
      <figcaption id="desk-mobile-badge">${mobilePreviews.overview.badge}</figcaption>
    `;
    if (uiWrap && introBanner) uiWrap.insertBefore(mobileStage, introBanner);

    const mobileImg = mobileStage.querySelector('#desk-mobile-img');
    const mobileBadge = mobileStage.querySelector('#desk-mobile-badge');

    // Add interactive Play Audio button inside Jurnal artifact for mobile touch
    const journalArt = panel.querySelector('.desk-art--journal .desk-art-copy');
    if (journalArt && !journalArt.querySelector('.desk-mobile-audio-btn')) {
      const audioBtn = document.createElement('button');
      audioBtn.type = 'button';
      audioBtn.className = 'desk-mobile-audio-btn';
      audioBtn.textContent = '🔊 Dengar "Sumimasen"';
      audioBtn.addEventListener('click', () => {
        if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
          try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance('すみません');
            u.lang = 'ja-JP';
            u.rate = 0.92;
            window.speechSynthesis.speak(u);
          } catch {}
        }
        audioBtn.textContent = '🔊 Memutar "Sumimasen"...';
        window.setTimeout(() => { audioBtn.textContent = '🔊 Dengar "Sumimasen"'; }, 1400);
      });
      journalArt.appendChild(audioBtn);
    }

    // Make route steps tappable in Peta Misi
    routeSteps.forEach((li, idx) => {
      li.style.cursor = 'pointer';
      li.addEventListener('click', () => {
        routeSteps.forEach((item, i) => {
          item.dataset.active = String(i === idx);
        });
      });
    });

    // Make stamp button animate the 3 passport seals interactively
    const seals = [...panel.querySelectorAll('.desk-art-seal')];
    restampBtn?.addEventListener('click', () => {
      seals.forEach((seal, idx) => {
        seal.classList.remove('is-stamped-pop');
        void seal.offsetWidth;
        window.setTimeout(() => seal.classList.add('is-stamped-pop'), idx * 90);
      });
      restampBtn.textContent = '✓ 3 Stempel Paspor Tercap!';
      window.setTimeout(() => { restampBtn.textContent = 'Coba tekan stempel Paspor ↻'; }, 2200);
    });

    function selectMobileAct(act) {
      const next = act in mobilePreviews ? act : 'overview';
      const meta = mobilePreviews[next];
      if (mobileImg) {
        mobileImg.src = meta.src;
        mobileImg.alt = meta.alt;
      }
      if (mobileBadge) mobileBadge.textContent = meta.badge;
      if (progressFill) progressFill.style.transform = `scaleX(${meta.progress})`;

      const isOverview = next === 'overview';
      if (introBanner) {
        introBanner.dataset.visible = String(isOverview);
        introBanner.hidden = !isOverview;
      }
      panel.dataset.act = next;
      panel.hidden = isOverview;
      panel.inert = isOverview;

      if (!isOverview && next in showcaseItems) {
        const item = showcaseItems[next];
        if (eyebrow) eyebrow.textContent = item.eyebrow;
        if (title) title.textContent = item.title;
        if (body) body.textContent = item.body;
        for (const art of artifacts) {
          art.hidden = art.dataset.artifact !== next;
        }
      }

      for (const pill of navPills) {
        pill.setAttribute('aria-pressed', String(pill.dataset.deskAct === next));
      }
    }

    navPills.forEach(pill => {
      pill.addEventListener('click', () => selectMobileAct(pill.dataset.deskAct));
    });

    selectMobileAct('overview');
    return;
  }

  const introBanner = document.getElementById('desk-intro-banner');
  const eyebrow = document.getElementById('showcase-eyebrow');
  const title = document.getElementById('showcase-title');
  const body = document.getElementById('showcase-body');
  const hoverBadge = document.getElementById('desk-hover-badge');
  const progressFill = document.getElementById('desk-progress-fill');
  const restampBtn = document.getElementById('desk-restamp-btn');
  const navPills = [...section.querySelectorAll('[data-desk-act]')];
  const artifacts = [...panel.querySelectorAll('[data-artifact]')];
  const routeSteps = [...panel.querySelectorAll('[data-route-step]')];
  const hotspots = [...host.querySelectorAll('[data-hotspot]')];
  panel.inert = true;
  if (restampBtn) restampBtn.disabled = true;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;

  let scrollProgress = 0;
  let currentAct = 'overview';
  let activeDetail = 'journal';
  let activeRouteIdx = 0;
  let hovered3D = null;
  let pointerAim = { x: 0, y: 0 };
  let view;
  let visible = false;
  let pending = false;
  let fallback = false;
  let rafId = 0;
  let lastTick = 0;
  let cachedHeaderH = 68;

  function readHeaderH() {
    const h = document.querySelector('.site-header');
    cachedHeaderH = h ? h.offsetHeight : 68;
  }
  readHeaderH();

  function renderUI(act, p) {
    if (progressFill) {
      progressFill.style.transform = `scaleX(${clamp(0.04 + p * 0.96, 0.04, 1).toFixed(4)})`;
    }

    if (act === 'mission') {
      const sub = clamp((p - 0.49) / 0.22, 0, 1);
      const stepIdx = sub < 0.34 ? 0 : (sub < 0.7 ? 1 : 2);
      if (stepIdx !== activeRouteIdx) {
        activeRouteIdx = stepIdx;
        for (const li of routeSteps) {
          li.dataset.active = String(Number(li.dataset.routeStep) === stepIdx);
        }
      }
    }

    if (act === currentAct) return;
    const prevAct = currentAct;
    currentAct = act;

    if (introBanner) {
      introBanner.dataset.visible = String(act === 'overview');
    }
    panel.dataset.act = act;
    panel.inert = act === 'overview';

    if (act !== 'overview' && act in showcaseItems) {
      activeDetail = act;
      const item = showcaseItems[act];
      if (eyebrow) eyebrow.textContent = item.eyebrow;
      if (title) title.textContent = item.title;
      if (body) body.textContent = item.body;
      for (const art of artifacts) {
        art.hidden = art.dataset.artifact !== act;
      }
    }

    for (const pill of navPills) {
      pill.setAttribute('aria-pressed', String(pill.dataset.deskAct === act));
    }
    for (const hs of hotspots) {
      hs.dataset.active = String(hs.dataset.hotspot === act);
    }

    if (act === 'passport' && prevAct !== 'passport') {
      view?.triggerStamp?.();
      ensureLoop();
    }
  }

  function sync3D() {
    if (!view) return;
    const aspect = Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
    const customCamera = deskCamera(scrollProgress, aspect);
    const missionStep = currentAct === 'mission'
      ? clamp((scrollProgress - 0.49) / 0.22, 0, 1) * 2
      : (currentAct === 'passport' ? 2 : 0);

    view.setTargets({
      activity: activeDetail,
      missionStep,
      overview: currentAct === 'overview',
      hover: hovered3D,
      pointerAim,
      customCamera,
    });
    ensureLoop();
  }

  function updateFromScroll() {
    const rect = section.getBoundingClientRect();
    const travel = Math.max(1, section.offsetHeight - (window.innerHeight - cachedHeaderH));
    scrollProgress = clamp((cachedHeaderH - rect.top) / travel, 0, 1);
    const nextAct = actFromProgress(scrollProgress);
    renderUI(nextAct, scrollProgress);
    sync3D();
  }

  function scrollToAct(act) {
    const targetP = actScrollTargets[act];
    if (targetP === undefined) return;
    const travel = Math.max(1, section.offsetHeight - (window.innerHeight - cachedHeaderH));
    const secTop = section.getBoundingClientRect().top + window.scrollY;
    const targetY = Math.max(0, secTop - cachedHeaderH + targetP * travel);
    window.scrollTo({ top: targetY, behavior: motion.matches ? 'auto' : 'smooth' });
  }

  function tick(now) {
    rafId = 0;
    if (!visible || !view) return;
    const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 0.016;
    lastTick = now;
    const keepGoing = view.step(dt, motion.matches, now / 1000);
    host.dataset.deskRender = 'ready';
    if (keepGoing && visible) rafId = requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (!visible || !view || rafId) return;
    lastTick = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  section.addEventListener('click', event => {
    const pill = event.target.closest('[data-desk-act]');
    if (pill) {
      scrollToAct(pill.dataset.deskAct);
      return;
    }
    const hs = event.target.closest('[data-hotspot]');
    if (hs) {
      scrollToAct(hs.dataset.hotspot);
    }
  }, { signal });

  restampBtn?.addEventListener('click', () => {
    view?.triggerStamp?.();
    ensureLoop();
  }, { signal });

  const labels = {
    journal: 'Klik 3D: Fokus ke Jurnal',
    mission: 'Klik 3D: Fokus ke Peta Misi',
    passport: 'Klik 3D: Fokus ke Paspor',
    stamp: 'Klik 3D: Tekan Stempel Kayu',
  };

  canvas.addEventListener('pointermove', event => {
    if (!view || event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerAim = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      };
    }
    const hit = view.pickObject(event.clientX, event.clientY);
    hovered3D = hit;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    if (hoverBadge) hoverBadge.textContent = hit ? labels[hit] : 'Gulir atau klik objek 3D di meja';
    sync3D();
  }, { signal });

  canvas.addEventListener('pointerleave', () => {
    hovered3D = null;
    pointerAim = { x: 0, y: 0 };
    canvas.style.cursor = '';
    if (hoverBadge) hoverBadge.textContent = 'Gulir atau klik objek 3D di meja';
    sync3D();
  }, { signal });

  canvas.addEventListener('click', event => {
    if (!view) return;
    const hit = view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    if (hit === 'stamp') {
      if (currentAct === 'passport') {
        view.triggerStamp();
        ensureLoop();
      } else {
        scrollToAct('passport');
      }
      return;
    }
    scrollToAct(hit);
  }, { signal });

  let scrollScheduled = false;
  function onScroll() {
    if (!visible || scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(() => {
      scrollScheduled = false;
      updateFromScroll();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true, signal });
  window.addEventListener('resize', () => {
    readHeaderH();
    if (visible) updateFromScroll();
  }, { passive: true, signal });

  function release() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    view?.dispose();
    view = undefined;
  }

  function showPoster() {
    fallback = true;
    release();
    host.dataset.deskRender = 'poster';
    for (const hotspot of hotspots) hotspot.hidden = true;
    if (restampBtn) restampBtn.hidden = true;
  }

  async function reveal(entry) {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      return;
    }
    updateFromScroll();
    if (fallback) return;
    if (view) {
      view.resize();
      sync3D();
      return;
    }
    if (pending) return;
    pending = true;
    try {
      const { createExpeditionView } = await import('./expedition-table.mjs');
      const mounted = await createExpeditionView(host, canvas, { cinema: true });
      if (signal.aborted || fallback) {
        mounted.dispose();
        return;
      }
      const passportWasOpen = currentAct === 'passport';
      view = mounted;
      view.resize();
      updateFromScroll();
      if (passportWasOpen && currentAct === 'passport') view.triggerStamp();
      if (restampBtn) restampBtn.disabled = false;
    } catch {
      if (!signal.aborted) showPoster();
    } finally {
      pending = false;
    }
  }

  const sizeObserver = new ResizeObserver(() => {
    if (!view || !visible) return;
    view.resize();
    sync3D();
  });
  sizeObserver.observe(host);
  const intersection = new IntersectionObserver(([entry]) => void reveal(entry), {
    rootMargin: '120px 0px',
  });
  intersection.observe(section);

  motion.addEventListener('change', () => sync3D(), { signal });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    showPoster();
  }, { signal });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    controller.abort();
    sizeObserver.disconnect();
    intersection.disconnect();
    release();
  }, { signal });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountShowcaseDesk, { once: true });
} else {
  mountShowcaseDesk();
}
