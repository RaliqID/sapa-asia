import { driver } from './vendor/driver.js.mjs';

const TOUR_STORAGE_PREFIX = 'sapa-asia.nara-tour.v1.';
const LANG_TOUR_STORAGE_PREFIX = 'sapa-asia.nara-lang-tour.v1.';

function storageGet(key) {
  try {
    return localStorage.getItem(key) === 'done';
  } catch {
    return false;
  }
}

function storageMark(key) {
  try {
    localStorage.setItem(key, 'done');
  } catch {
    return false;
  }
  return true;
}

export function hasCompletedNaraTour(userId) {
  return storageGet(TOUR_STORAGE_PREFIX + (userId || 'guest'));
}

export function markNaraTourCompleted(userId) {
  storageMark(TOUR_STORAGE_PREFIX + (userId || 'guest'));
}

export function hasCompletedLangTour(userId) {
  return storageGet(LANG_TOUR_STORAGE_PREFIX + (userId || 'guest'));
}

export function markLangTourCompleted(userId) {
  storageMark(LANG_TOUR_STORAGE_PREFIX + (userId || 'guest'));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function makeTourStep({ element, avatar, kicker, title, description, side, align, requiresSidebar = false }) {
  return {
    ...(element ? { element } : {}),
    ...(requiresSidebar ? { requiresSidebar: true } : {}),
    meta: { avatar: `/landing/media/${avatar}`, kicker },
    popover: { title, description, side, align },
  };
}

function buildMainTourSteps(mobile) {
  const steps = [
    makeTourStep({
      avatar: 'nara-wave.webp',
      kicker: 'Panduan Nara · 5 Tahap',
      title: 'Halo, aku Nara, pemandumu di Sapa Asia',
      description: 'Ikuti alur 5 tahap ekspedisi: 01 Jelajah Atlas, 02 Ruang Bahasa (12 bahasa & SRS), 03 Quest 10 Pos, 04 Pulau Festival 3D, sampai 05 Meja 3D & Cap Paspor.',
      side: 'over',
      align: 'center',
    }),
    makeTourStep({
      element: mobile ? '#mobile-stage-dock' : '#topbar-stage-rail',
      avatar: 'nara-map.webp',
      kicker: 'Jalur 5 Tahap Ekspedisi',
      title: 'Semua tahap utama ada di sini',
      description: 'Pindah cepat dari Tahap 01 sampai 05 lewat bilah navigasi ini. Angka pada tiap lencana mengikuti progres nyatamu.',
      side: mobile ? 'top' : 'bottom',
      align: 'center',
    }),
    makeTourStep({
      element: '#atlas-stage',
      avatar: 'nara-map.webp',
      kicker: mobile ? 'Tahap 01 · Atlas 2D' : 'Tahap 01 · Atlas 3D',
      title: mobile ? 'Peta 2D Benua Asia' : 'Atlas 3D Interaktif Benua Asia',
      description: mobile
        ? 'Ketuk negara mana saja di peta 2D untuk membuka ringkasan budaya, sapaan asli, dan pintasan Tanya Nara.'
        : 'Seret untuk memutar peta, gulir untuk zoom, dan klik salah satu dari 48 negara Asia. Setiap negara punya landmark 3D khas dan tombol Tanya Nara.',
      side: 'bottom',
      align: 'center',
    }),
    makeTourStep({
      element: '#global-search-box',
      avatar: 'nara-peak.webp',
      kicker: 'Pencarian Cepat',
      title: 'Lompat ke 48 negara',
      description: mobile
        ? 'Ketik nama negara atau kawasan untuk langsung melompat ke negaranya.'
        : 'Ketik nama negara dari mana saja, atau tekan "/" di keyboard, untuk membuka Atlas, Bacaan Dasar, atau Quest.',
      side: 'bottom',
      align: 'center',
    }),
    makeTourStep({
      element: '#app-nav',
      avatar: 'nara-stamp.webp',
      kicker: 'Catatan & Asisten',
      title: 'Kalender Belajar & Asisten Nara',
      description: 'Buka menu kiri kapan saja untuk melihat Kalender Belajar, jadwal ulasan SRS, serta rencana 5 sampai 15 menit dari Asisten Nara yang mengikuti profil belajarmu.',
      side: mobile ? 'bottom' : 'right',
      align: 'start',
      requiresSidebar: true,
    }),
  ];
  return steps.filter(step => {
    if (!step.element) return true;
    const el = document.querySelector(step.element);
    return step.requiresSidebar ? Boolean(el) : Boolean(el && !el.hidden);
  });
}

function buildVisibleSteps(steps) {
  return steps.filter(step => {
    if (!step.element) return true;
    const el = document.querySelector(step.element);
    if (!el || el.hidden) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function buildDeskTourSteps() {
  return buildVisibleSteps([
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Ruang Bahasa · 12 Bahasa', title: 'Belajar 12 bahasa Asia (36 topik)', description: 'Semua 12 kursus bahasa aktif penuh dari dossier asli. Setiap topik memuat materi & audio, latihan dengar/susun kalimat, hingga simulasi dialog.', side: 'over', align: 'center' }),
    makeTourStep({ element: '#rb-ready-section', avatar: 'nara-map.webp', kicker: 'Kursus Unggulan', title: 'Mulai dari 3 bahasa inti', description: 'Indonesia, Jepang, dan Inggris punya 3 topik berurutan dengan audio langsung dan cap bahasa di akhir topik ketiga.', side: 'top', align: 'center' }),
    makeTourStep({ element: '#rb-open-srs', avatar: 'nara-peak.webp', kicker: 'Hafalan Cerdas SM-2', title: 'Dek Hafalan SRS 48 Negara', description: 'Ulas frasa 48 negara dengan jadwal adaptif +5 XP per kartu agar sapaan yang sudah dipelajari tidak mudah lupa.', side: 'top', align: 'center' }),
    makeTourStep({ element: '#rb-soon-section', avatar: 'nara-map.webp', kicker: '9 Bahasa Asia Lainnya', title: 'Aktif penuh dari dossier', description: 'Putar cuplikan sapaan langsung dari kartu, saring progres (Belum/Sudah tuntas), lalu selesaikan 3 topik untuk mengesahkan cap bahasanya.', side: 'top', align: 'center' }),
    makeTourStep({ element: '#rb-banner-stats', avatar: 'nara-stamp.webp', kicker: 'Progres Tersimpan', title: 'XP tercatat ke Kalender Belajar', description: 'Setiap topik tuntas dan ulasan SRS langsung menambah XP dan mengisi jejak harianmu.', side: 'bottom', align: 'end' }),
  ]);
}

function buildExpeditionTourSteps(mobile) {
  const side = mobile ? 'bottom' : 'top';
  return buildVisibleSteps([
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Tahap 05 · Meja Ekspedisi', title: 'Arsip & koleksi pribadimu', description: 'Semua frasa tersimpan, jejak 48 negara, dan stempel dari Atlas, Ruang Bahasa, Quest, serta Pulau 3D terkumpul di sini.', side: 'over', align: 'center' }),
    makeTourStep({ element: mobile ? '[data-me-tab="journal"]' : '#me-bottom-dock [data-open-archive="journal"]', avatar: 'nara-wave.webp', kicker: 'Arsip 1 · Buku Catatan', title: 'Catatan frasa & jurnal', description: 'Putar ulang frasa tersimpan dan tulis catatan perjalanan pribadimu langsung di atas buku 3D.', side, align: 'center' }),
    makeTourStep({ element: mobile ? '[data-me-tab="map"]' : '#me-bottom-dock [data-open-archive="map"]', avatar: 'nara-map.webp', kicker: 'Arsip 2 · Peta Jejak', title: 'Cakupan 48 negara Asia', description: 'Pantau persentase penjelajahan per kawasan dan lompat kembali ke negara yang pernah kamu buka.', side, align: 'center' }),
    makeTourStep({ element: mobile ? '[data-me-tab="passport"]' : '#me-bottom-dock [data-open-archive="passport"]', avatar: 'nara-stamp.webp', kicker: 'Arsip 3 · Paspor & Stempel', title: 'Stempel kayu 3D & identitas', description: 'Lihat koleksi stempel Paspor Asia dan tekan stempel kayu 3D langsung di atas meja.', side, align: 'center' }),
  ]);
}

function buildQuestTourSteps() {
  return buildVisibleSteps([
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Tahap 03 · Quest Ekspedisi', title: 'Peta seni 10 pos per negara', description: 'Setiap negara punya jalur 10 pos tertutup awan (Peta, Sapaan, Etika, Destinasi, Galeri, Budaya, Percakapan, Ekonomi, Wilayah) sampai Ujian Cap Paspor.', side: 'over', align: 'center' }),
    makeTourStep({ element: '#qt-daily-card', avatar: 'nara-peak.webp', kicker: 'Tantangan Harian · 3 Ronde', title: 'Rute acak setiap hari', description: 'Tiga ronde singkat lintas negara (Peta Kompas, Dengar Sapaan, Refleks Etika) dengan bonus +45 XP dan streak harian.', side: 'bottom', align: 'start' }),
    makeTourStep({ element: '#qt-atlas-grid', avatar: 'nara-map.webp', kicker: '48 Negara · Mini-Game Budaya', title: 'Pilih perangko negara', description: 'Ketuk negara mana saja untuk masuk ke peta jalurnya. Beberapa negara dilengkapi simulasi etika fisik khas.', side: 'top', align: 'center' }),
    makeTourStep({ element: '.qt-index-bar', avatar: 'nara-stamp.webp', kicker: 'Filter Kawasan', title: 'Saring 5 kawasan Asia', description: 'Cari kode ISO atau ibu kota di sini. Paspor yang tercap otomatis tersimpan ke Meja Ekspedisi.', side: 'bottom', align: 'start' }),
  ]);
}

function decorateTourPopover(popover, steps, idx, onSkip) {
  const meta = steps[idx]?.meta;
  if (meta && popover.title) {
    const head = document.createElement('div');
    head.className = 'nara-tour-head';
    head.innerHTML = `<img class="nara-tour-avatar" src="${escapeHtml(meta.avatar)}" alt="Nara" width="46" height="46"><div class="nara-tour-head-copy"><span class="nara-tour-kicker">${escapeHtml(meta.kicker)}</span></div>`;
    popover.wrapper.insertBefore(head, popover.title);
    head.querySelector('.nara-tour-head-copy')?.appendChild(popover.title);
  }
  if (idx < steps.length - 1 && popover.footer) {
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'nara-tour-skip';
    skip.textContent = 'Lewati';
    skip.addEventListener('click', onSkip);
    popover.footer.insertBefore(skip, popover.footer.firstChild);
  }
}

function buildSidebarTransitionHandlers(steps, index, driverObj, openSidebar, closeSidebar) {
  const step = steps[index];
  const move = (target, fn, openDelay, closeDelay) => {
    if (target?.requiresSidebar && !step.requiresSidebar) { openSidebar?.(); window.setTimeout(fn, openDelay); return; }
    if (!target?.requiresSidebar && step.requiresSidebar) { closeSidebar?.(); window.setTimeout(fn, closeDelay); return; }
    fn();
  };
  return {
    onNextClick: () => move(steps[index + 1], () => driverObj.moveNext(), 140, 100),
    onPrevClick: () => move(steps[index - 1], () => driverObj.movePrevious(), 90, 80),
  };
}

function launchNaraDriver({ steps, doneBtnText, withSidebar, openSidebar, closeSidebar, onComplete, onDoneDestroy }) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let driverObj = null;
  const finish = () => { onComplete?.(); driverObj?.destroy(); };
  driverObj = driver({
    animate: !reduced, smoothScroll: !reduced, allowClose: true,
    overlayColor: '#0e201a', overlayOpacity: 0.56, stagePadding: 8, stageRadius: 14, popoverOffset: 14,
    popoverClass: 'sapa-nara-tour', showProgress: true, progressText: '{{current}} / {{total}}',
    nextBtnText: 'Lanjut', prevBtnText: 'Kembali', doneBtnText,
    steps: steps.map((step, index) => ({
      element: step.element,
      popover: withSidebar
        ? { ...step.popover, ...buildSidebarTransitionHandlers(steps, index, { moveNext: () => driverObj.moveNext(), movePrevious: () => driverObj.movePrevious() }, openSidebar, closeSidebar) }
        : step.popover,
    })),
    onPopoverRender: (popover, { state }) => decorateTourPopover(popover, steps, state.activeIndex ?? 0, finish),
    onCloseClick: finish,
    onDestroyed: () => { onComplete?.(); onDoneDestroy?.(); },
  });
  driverObj.drive();
  return driverObj;
}

export function createNaraDashboardTour({
  getUserId,
  isMobile,
  ensureAtlasView,
  ensureDeskOverview,
  ensureExpeditionOverview,
  ensureQuestLobby,
  openSidebarForTour,
  closeSidebarForTour,
}) {
  let activeDriver = null;
  let startTimer = 0;

  const stopActive = () => {
    if (!activeDriver) return;
    try { activeDriver.destroy(); } catch { /* tour already torn down */ }
    activeDriver = null;
  };

  const resetStart = () => {
    clearTimeout(startTimer);
    startTimer = 0;
    closeSidebarForTour?.();
    stopActive();
  };

  function start({ force = false } = {}) {
    clearTimeout(startTimer);
    startTimer = 0;
    if (!force && hasCompletedNaraTour(getUserId?.())) return false;
    ensureAtlasView?.();
    resetStart();
    const steps = buildMainTourSteps(Boolean(isMobile?.()));
    if (!steps.length) return false;
    activeDriver = launchNaraDriver({
      steps,
      doneBtnText: 'Mulai Jelajah',
      withSidebar: true,
      openSidebar: openSidebarForTour,
      closeSidebar: closeSidebarForTour,
      onComplete: () => markNaraTourCompleted(getUserId?.()),
      onDoneDestroy: () => { closeSidebarForTour?.(); activeDriver = null; },
    });
    return true;
  }

  function startDelayedTour({ ensureView, buildSteps, doneBtnText, delayMs, onComplete }) {
    ensureView?.();
    resetStart();
    window.setTimeout(() => {
      const steps = buildSteps();
      if (!steps.length) return;
      activeDriver = launchNaraDriver({ steps, doneBtnText, withSidebar: false, onComplete, onDoneDestroy: () => { activeDriver = null; } });
    }, delayMs);
    return true;
  }

  function startDeskTour({ force = false } = {}) {
    clearTimeout(startTimer);
    startTimer = 0;
    if (!force && hasCompletedLangTour(getUserId?.())) return false;
    return startDelayedTour({ ensureView: ensureDeskOverview, buildSteps: buildDeskTourSteps, doneBtnText: 'Mulai Belajar', delayMs: 160, onComplete: () => markLangTourCompleted(getUserId?.()) });
  }

  const startExpeditionTour = () => startDelayedTour({ ensureView: ensureExpeditionOverview, buildSteps: () => buildExpeditionTourSteps(Boolean(isMobile?.())), doneBtnText: 'Lihat Meja', delayMs: 180 });
  const startQuestTour = () => startDelayedTour({ ensureView: ensureQuestLobby, buildSteps: buildQuestTourSteps, doneBtnText: 'Mulai Quest', delayMs: 160 });

  const schedule = (delayMs, shouldSkip, canRun, run) => {
    clearTimeout(startTimer);
    if (shouldSkip()) return;
    startTimer = window.setTimeout(() => { startTimer = 0; if (canRun()) run(); }, delayMs);
  };

  return {
    start,
    startDeskTour,
    startExpeditionTour,
    startQuestTour,
    scheduleAutoStart: (ms = 600) => schedule(ms, () => hasCompletedNaraTour(getUserId?.()), () => !document.getElementById('app-shell')?.hidden, () => start({ force: false })),
    scheduleDeskAutoStart: (ms = 520) => schedule(ms, () => hasCompletedLangTour(getUserId?.()), () => { const s = document.getElementById('app-shell'); return Boolean(s && !s.hidden && s.dataset.view === 'desk'); }, () => startDeskTour({ force: false })),
    destroy() { resetStart(); },
    isActive: () => Boolean(activeDriver?.isActive?.()),
  };
}
