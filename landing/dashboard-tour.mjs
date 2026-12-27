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
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Tur Pemandu · Nara', title: 'Halo! Aku Nara, pemandumu di Sapa Asia', description: 'Selamat datang di Dashboard Ekspedisi! Ikuti alur 4 tahap bermain: 01 Jelajah Atlas → 02 Ruang Bahasa → 03 Quest 48 Negara → 04 Meja 3D & Cap Paspor.', side: 'over', align: 'center' }),
    makeTourStep({ element: mobile ? '#mobile-stage-dock' : '#topbar-stage-rail', avatar: 'nara-map.webp', kicker: 'Jalur 4 Tahap Ekspedisi', title: 'Semua Tahap Bermain Ada di Sini', description: 'Kamu tidak perlu bingung mulai dari mana: ketuk Tahap 01 sampai 04 langsung dari bilah navigasi ini. Setiap tahap yang selesai akan menyala sebagai progres ekspedisimu!', side: mobile ? 'top' : 'bottom', align: 'center' }),
    makeTourStep({ element: '#atlas-stage', avatar: 'nara-map.webp', kicker: mobile ? 'Tahap 01 · Atlas 2D' : 'Tahap 01 · Atlas 3D', title: mobile ? 'Peta 2D Benua Asia' : 'Atlas 3D Interaktif Benua Asia', description: mobile ? 'Ketuk negara mana saja di peta 2D Asia untuk membaca ringkasan budaya, sapaan asli, dan langsung mulai belajar.' : 'Seret untuk memutar benua, gulir untuk memperbesar, dan klik salah satu dari 48 negara Asia. Setiap negara punya landmark 3D khas dan panel profil lengkap!', side: 'bottom', align: 'center' }),
    makeTourStep({ element: '#global-search-box', avatar: 'nara-peak.webp', kicker: 'Pencarian Cepat', title: 'Cari Cepat 48 Negara', description: mobile ? 'Ketik nama negara atau kawasan untuk langsung melompat ke negaranya.' : 'Ketik nama negara dari mana saja, atau tekan tombol "/" di keyboard, untuk langsung melompat ke negaranya.', side: 'bottom', align: 'center' }),
    makeTourStep({ element: '#app-nav', avatar: 'nara-stamp.webp', kicker: 'Menu Lengkap & Asisten', title: 'Kalender Belajar & Pemandu AI Nara', description: 'Buka menu kiri kapan saja untuk melihat Kalender Belajar, Pemandu AI 5–15 menit, serta rekomendasi tahap berikutnya langsung dari Nara!', side: mobile ? 'bottom' : 'right', align: 'start', requiresSidebar: true }),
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
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Panduan Nara · Ruang Bahasa', title: 'Selamat datang di Ruang Bahasa!', description: 'Di sini kamu belajar sapaan, etika lokal, dan simulasi percakapan Asia secara berurutan: mulai dari materi & audio dulu, lalu latihan cepat, dialog warga lokal, sampai cap selesai.', side: 'over', align: 'center' }),
    makeTourStep({ element: '#rb-ready-section', avatar: 'nara-map.webp', kicker: '3 Bahasa Siap Dipelajari', title: 'Pilih Bahasa & 3 Topik Berurutan', description: 'Saat ini tersedia Bahasa Indonesia, Bahasa Jepang, dan Bahasa Inggris. Masing-masing punya 3 topik lengkap: Sapaan & Etika, Tanya Arah, dan Pesan Makanan / Belanja.', side: 'top', align: 'center' }),
    makeTourStep({ element: '#rb-soon-section', avatar: 'nara-peak.webp', kicker: '9 Bahasa Lainnya', title: 'Coba Cuplikan Sapaan Bahasa Lain', description: 'Bahasa Asia lainnya sedang disiapkan kursus penuhnya, tapi kamu sudah bisa mengetuk kartunya sekarang untuk membaca dan mendengar cuplikan sapaan dasarnya.', side: 'top', align: 'center' }),
    makeTourStep({ element: '#rb-banner-stats', avatar: 'nara-stamp.webp', kicker: 'Progres & Cap Bahasa', title: 'Pantau Topik Tuntas & XP', description: 'Setiap topik yang selesai langsung menambah XP dan tercatat di Kalender Belajar. Selesaikan ketiga topik di satu bahasa untuk mengesahkan Cap Bahasanya!', side: 'bottom', align: 'end' }),
    makeTourStep({ element: '#rb-nara-guide', avatar: 'nara-wave.webp', kicker: 'Siap Mulai', title: 'Ulangi Panduan Kapan Saja', description: 'Kalau butuh pengingat lagi, ketuk tombol Panduan Nara ini kapan saja. Yuk pilih satu bahasa di bawah untuk mulai dari materinya!', side: 'bottom', align: 'end' }),
  ]);
}

function buildExpeditionTourSteps(mobile) {
  const side = mobile ? 'bottom' : 'top';
  return buildVisibleSteps([
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Panduan Nara · Meja Ekspedisi', title: 'Selamat datang di Meja Ekspedisi!', description: 'Ini adalah meja koleksi dan arsip pribadimu. Semua frasa, negara yang dijelajahi, dan stempel dari Atlas, Quest, dan Ruang Bahasa tersimpan di sini.', side: 'over', align: 'center' }),
    makeTourStep({ element: mobile ? '[data-me-tab="journal"]' : '#me-bottom-dock [data-open-archive="journal"]', avatar: 'nara-wave.webp', kicker: 'Arsip 1 · Buku Catatan', title: 'Catatan Frasa & Jurnal Pribadi', description: 'Buka buku untuk mendengarkan ulang frasa yang kamu kuasai atau simpan dari Atlas, sekaligus menulis catatan perjalanan pribadimu.', side, align: 'center' }),
    makeTourStep({ element: mobile ? '[data-me-tab="map"]' : '#me-bottom-dock [data-open-archive="map"]', avatar: 'nara-map.webp', kicker: 'Arsip 2 · Peta Jejak', title: 'Jejak 48 Negara Asia', description: 'Pantau persentase penjelajahanmu di 5 kawasan Asia dan lompat kembali ke negara yang pernah kamu kunjungi atau taklukkan.', side, align: 'center' }),
    makeTourStep({ element: mobile ? '[data-me-tab="passport"]' : '#me-bottom-dock [data-open-archive="passport"]', avatar: 'nara-stamp.webp', kicker: 'Arsip 3 · Paspor & Stempel', title: 'Paspor & Koleksi Stempel', description: 'Lihat identitas penjelajah, koleksi stempel Ruang Bahasa & Quest, dan coba tekan stempel kayu 3D langsung di atas paspormu!', side, align: 'center' }),
  ]);
}

function buildQuestTourSteps() {
  return buildVisibleSteps([
    makeTourStep({ avatar: 'nara-wave.webp', kicker: 'Panduan Nara · Quest Ekspedisi', title: 'Selamat datang di Balai Ekspedisi!', description: 'Setiap negara punya peta seni 2D khas negaranya dengan 10 pos bertahap tertutup awan (Peta, Sapaan, Etika, Destinasi, Galeri, Budaya, Percakapan, Ekonomi, Wilayah) hingga Ujian & Stempel Paspor.', side: 'over', align: 'center' }),
    makeTourStep({ element: '#qt-daily-card', avatar: 'nara-peak.webp', kicker: 'Tantangan Harian · 3 Ronde', title: 'Mainkan Tantangan Harian 3 Ronde', description: 'Tiap hari ada rute acak baru lintas 3 negara (Peta Kompas → Dengar Sapaan → Refleks Etika) dengan bonus +45 XP dan runtutan harian.', side: 'bottom', align: 'start' }),
    makeTourStep({ element: '#qt-atlas-grid', avatar: 'nara-map.webp', kicker: 'Arsip 48 Negara · 7 Mini-Game', title: 'Pilih Kartu Perangko Negara', description: 'Ketuk negara mana saja untuk masuk ke peta jalur 10 posnya. Negara berlabel "Mini-game" punya simulasi etika fisik khas (seperti sumpit Jepang & Qahwa Arab).', side: 'top', align: 'center' }),
    makeTourStep({ element: '.qt-index-bar', avatar: 'nara-stamp.webp', kicker: 'Filter Kawasan & Cap Paspor', title: 'Saring Kawasan & Koleksi Stempel', description: 'Saring negara berdasarkan 5 kawasan Asia atau cari kode ISO dan ibu kota di sini. Setiap paspor negara yang tercap otomatis tersimpan ke Meja Ekspedisi.', side: 'bottom', align: 'start' }),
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
    nextBtnText: 'Lanjut →', prevBtnText: '← Kembali', doneBtnText,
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

export function createNaraDashboardTour({ getUserId, isMobile, ensureAtlasView, ensureDeskOverview, ensureExpeditionOverview, ensureQuestLobby, openSidebarForTour, closeSidebarForTour }) {
  let activeDriver = null;
  let startTimer = 0;

  const stopActive = () => {
    if (!activeDriver) return;
    try { activeDriver.destroy(); } catch { /* tour already torn down */ }
    activeDriver = null;
  };
  const resetStart = () => { clearTimeout(startTimer); startTimer = 0; closeSidebarForTour?.(); stopActive(); };

  function start({ force = false } = {}) {
    clearTimeout(startTimer); startTimer = 0;
    if (!force && hasCompletedNaraTour(getUserId?.())) return false;
    ensureAtlasView?.(); resetStart();
    const steps = buildMainTourSteps(Boolean(isMobile?.()));
    if (!steps.length) return false;
    activeDriver = launchNaraDriver({
      steps, doneBtnText: 'Mulai Jelajah!', withSidebar: true,
      openSidebar: openSidebarForTour, closeSidebar: closeSidebarForTour,
      onComplete: () => markNaraTourCompleted(getUserId?.()),
      onDoneDestroy: () => { closeSidebarForTour?.(); activeDriver = null; },
    });
    return true;
  }

  function startDelayedTour({ ensureView, buildSteps, doneBtnText, delayMs, onComplete }) {
    ensureView?.(); resetStart();
    window.setTimeout(() => {
      const steps = buildSteps();
      if (!steps.length) return;
      activeDriver = launchNaraDriver({ steps, doneBtnText, withSidebar: false, onComplete, onDoneDestroy: () => { activeDriver = null; } });
    }, delayMs);
    return true;
  }

  function startDeskTour({ force = false } = {}) {
    clearTimeout(startTimer); startTimer = 0;
    if (!force && hasCompletedLangTour(getUserId?.())) return false;
    return startDelayedTour({ ensureView: ensureDeskOverview, buildSteps: buildDeskTourSteps, doneBtnText: 'Mulai Belajar!', delayMs: 160, onComplete: () => markLangTourCompleted(getUserId?.()) });
  }

  const startExpeditionTour = () => startDelayedTour({ ensureView: ensureExpeditionOverview, buildSteps: () => buildExpeditionTourSteps(Boolean(isMobile?.())), doneBtnText: 'Lihat Meja!', delayMs: 180 });
  const startQuestTour = () => startDelayedTour({ ensureView: ensureQuestLobby, buildSteps: buildQuestTourSteps, doneBtnText: 'Mulai Quest!', delayMs: 160 });
  const schedule = (delayMs, shouldSkip, canRun, run) => {
    clearTimeout(startTimer);
    if (shouldSkip()) return;
    startTimer = window.setTimeout(() => { startTimer = 0; if (canRun()) run(); }, delayMs);
  };

  return {
    start, startDeskTour, startExpeditionTour, startQuestTour,
    scheduleAutoStart: (ms = 700) => schedule(ms, () => hasCompletedNaraTour(getUserId?.()), () => !document.getElementById('app-shell')?.hidden, () => start({ force: false })),
    scheduleDeskAutoStart: (ms = 520) => schedule(ms, () => hasCompletedLangTour(getUserId?.()), () => { const s = document.getElementById('app-shell'); return Boolean(s && !s.hidden && s.dataset.view === 'desk'); }, () => startDeskTour({ force: false })),
    destroy() { resetStart(); },
    isActive: () => Boolean(activeDriver?.isActive?.()),
  };
}
