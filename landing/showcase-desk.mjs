import { createExpeditionView } from './expedition-table.mjs';
import { getCurrentUser } from './auth.mjs';

const showcaseItems = {
  journal: {
    eyebrow: '01 · Jurnal Budaya & Bahasa',
    title: 'Catatan tempat, etika lokal, dan frasa penting',
    body: 'Setiap destinasi dibuka lewat catatan visual tentang tempat bersejarah, kebiasaan sopan santun setempat, dan ungkapan harian bersumber yang siap dipraktikkan di Dashboard.',
  },
  mission: {
    eyebrow: '02 · Peta Misi & Dialog Nara',
    title: 'Simulasi percakapan dan penjelajahan rute 3D',
    body: 'Di dalam Dashboard, kamu akan berdialog dengan warga lokal dan memandu Nara melintasi titik-titik peta 3D untuk mengenal kehidupan sehari-hari tiap kota.',
  },
  passport: {
    eyebrow: '03 · Paspor & Stempel Kayu 3D',
    title: 'Rekam jejak perjalananmu di Paspor Asia',
    body: 'Setiap negara yang selesai dijelajahi membuka cap stempel kayu 3D di atas meja. Koleksi stempel dan progres belajarmu tersimpan rapi di akunmu.',
  },
};

function mountShowcaseDesk() {
  const host = document.getElementById('expedition-scene');
  const canvas = document.getElementById('expedition-canvas');
  const panel = document.getElementById('showcase-panel');
  if (!host || !canvas || !panel) return;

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

  const eyebrow = document.getElementById('showcase-eyebrow');
  const title = document.getElementById('showcase-title');
  const body = document.getElementById('showcase-body');
  const overviewBtn = document.getElementById('desk-overview-btn');
  const hoverBadge = document.getElementById('desk-hover-badge');

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;

  let active = 'journal';
  let overviewMode = true;
  let hovered3D = null;
  let pointerAim = { x: 0, y: 0 };
  let view;
  let visible = false;
  let pending = false;
  let fallback = false;
  let rafId = 0;
  let lastTick = 0;

  function renderCopy() {
    const item = showcaseItems[active] ?? showcaseItems.journal;
    if (eyebrow) eyebrow.textContent = item.eyebrow;
    if (title) title.textContent = item.title;
    if (body) body.textContent = item.body;
    for (const tab of panel.querySelectorAll('[data-showcase-tab]')) {
      tab.setAttribute('aria-pressed', String(tab.dataset.showcaseTab === active));
    }
    for (const pill of host.querySelectorAll('[data-hotspot]')) {
      pill.dataset.active = String(pill.dataset.hotspot === active);
    }
  }

  function sync3D() {
    if (!view) return;
    view.setTargets({
      activity: active,
      missionStep: active === 'mission' ? 1 : 0,
      overview: overviewMode,
      hover: hovered3D,
      pointerAim,
    });
    ensureLoop();
  }

  function selectPillar(name, zoomIn = true) {
    if (!(name in showcaseItems)) return;
    active = name;
    if (zoomIn) {
      overviewMode = false;
      if (overviewBtn) {
        overviewBtn.setAttribute('aria-pressed', 'false');
        overviewBtn.textContent = 'Lihat seluruh meja';
      }
    }
    renderCopy();
    sync3D();
    if (name === 'passport') {
      view?.triggerStamp?.();
      ensureLoop();
    }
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

  panel.addEventListener('click', event => {
    const tab = event.target.closest('[data-showcase-tab]');
    if (tab) selectPillar(tab.dataset.showcaseTab, true);
  }, { signal });

  host.addEventListener('click', event => {
    const pill = event.target.closest('[data-hotspot]');
    if (pill) selectPillar(pill.dataset.hotspot, true);
  }, { signal });

  overviewBtn?.addEventListener('click', () => {
    overviewMode = !overviewMode;
    overviewBtn.setAttribute('aria-pressed', String(overviewMode));
    overviewBtn.textContent = overviewMode ? 'Fokus objek aktif' : 'Lihat seluruh meja';
    sync3D();
  }, { signal });

  const labels = {
    journal: 'Klik 3D: Jurnal & Latihan',
    mission: 'Klik 3D: Dialog & Rute Nara',
    passport: 'Klik 3D: Paspor & Stempel',
    stamp: 'Klik 3D: Preview Stempel',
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
    if (hoverBadge) hoverBadge.textContent = hit ? labels[hit] : 'Klik objek 3D untuk pratinjau';
    sync3D();
  }, { signal });

  canvas.addEventListener('pointerleave', () => {
    hovered3D = null;
    pointerAim = { x: 0, y: 0 };
    canvas.style.cursor = '';
    if (hoverBadge) hoverBadge.textContent = 'Klik objek 3D untuk pratinjau';
    sync3D();
  }, { signal });

  canvas.addEventListener('click', event => {
    if (!view) return;
    const hit = view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    selectPillar(hit === 'stamp' ? 'passport' : hit, true);
  }, { signal });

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
  }

  async function reveal(entry) {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      return;
    }
    if (fallback) return;
    if (view) {
      view.resize();
      sync3D();
      return;
    }
    if (pending) return;
    pending = true;
    try {
      const mounted = await createExpeditionView(host, canvas);
      if (signal.aborted || fallback) {
        mounted.dispose();
        return;
      }
      view = mounted;
      view.resize();
      sync3D();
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
  const intersection = new IntersectionObserver(([entry]) => void reveal(entry));
  intersection.observe(host);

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

  renderCopy();
}

if (typeof document !== 'undefined') mountShowcaseDesk();
