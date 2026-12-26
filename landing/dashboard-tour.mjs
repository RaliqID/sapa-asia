import { driver } from './vendor/driver.js.mjs';

const TOUR_STORAGE_PREFIX = 'sapa-asia.nara-tour.v1.';
const LANG_TOUR_STORAGE_PREFIX = 'sapa-asia.nara-lang-tour.v1.';

function tourStorageKey(userId) {
  return TOUR_STORAGE_PREFIX + (userId || 'guest');
}

function langTourStorageKey(userId) {
  return LANG_TOUR_STORAGE_PREFIX + (userId || 'guest');
}

export function hasCompletedNaraTour(userId) {
  try {
    return localStorage.getItem(tourStorageKey(userId)) === 'done';
  } catch {
    return false;
  }
}

export function markNaraTourCompleted(userId) {
  try {
    localStorage.setItem(tourStorageKey(userId), 'done');
  } catch {
    // Ignore restricted storage
  }
}

export function hasCompletedLangTour(userId) {
  try {
    return localStorage.getItem(langTourStorageKey(userId)) === 'done';
  } catch {
    return false;
  }
}

export function markLangTourCompleted(userId) {
  try {
    localStorage.setItem(langTourStorageKey(userId), 'done');
  } catch {
    // Ignore restricted storage
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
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

  function buildSteps() {
    const mobile = Boolean(isMobile?.());
    const steps = [
      {
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Tur Pemandu · Nara',
        },
        popover: {
          title: 'Halo! Aku Nara, pemandumu di Sapa Asia',
          description: 'Selamat datang di Dashboard Ekspedisi! Dalam beberapa langkah singkat, aku tunjukkan semua ruang belajarmu agar kamu langsung nyaman menjelajah 48 negara Asia.',
          side: 'over',
          align: 'center',
        },
      },
      {
        element: '#atlas-stage',
        meta: {
          avatar: '/landing/media/nara-map.webp',
          kicker: mobile ? 'Ruang 1 · Atlas 2D' : 'Ruang 1 · Atlas 3D',
        },
        popover: {
          title: mobile ? 'Peta 2D Benua Asia' : 'Atlas 3D Interaktif Benua Asia',
          description: mobile
            ? 'Ketuk negara mana saja di peta 2D Asia untuk membaca ringkasan budaya, sapaan asli, dan langsung mulai belajar. Gunakan tombol +, −, dan reset untuk mengatur tampilan.'
            : 'Seret untuk memutar benua, gulir untuk memperbesar, dan klik negara mana pun. Khusus Edisi Natal, klik Kereta Santa 3D atau kotak hadiah berparasut yang jatuh untuk fakta Natal Asia!',
          side: mobile ? 'bottom' : 'bottom',
          align: 'center',
        },
      },
      {
        element: '#atlas-region-bar',
        meta: {
          avatar: '/landing/media/nara-map.webp',
          kicker: 'Filter Kawasan',
        },
        popover: {
          title: 'Jelajah Berdasarkan 5 Kawasan',
          description: 'Ingin fokus ke Asia Timur, Asia Tenggara, Asia Selatan, Asia Tengah, atau Asia Barat? Ketuk kawasannya di sini untuk membuka daftar negara secara instan.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '#global-search-box',
        meta: {
          avatar: '/landing/media/nara-peak.webp',
          kicker: 'Pencarian Cepat',
        },
        popover: {
          title: 'Cari Cepat 48 Negara',
          description: mobile
            ? 'Ketik nama negara atau ibu kota di kolom ini untuk langsung melompat ke negaranya tanpa perlu menggeser peta.'
            : 'Ketik nama negara atau ibu kota dari mana saja, atau tekan tombol "/" di keyboard, untuk langsung melompat ke negaranya.',
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '#app-nav',
        requiresSidebar: true,
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Menu Ruang Ekspedisi',
        },
        popover: {
          title: 'Semua Ruang Belajarmu di Sini',
          description: 'Buka menu kiri ini kapan saja untuk berpindah antara Atlas, Kalender Belajar, Quest, Meja Ekspedisi, dan Pemandu AI.',
          side: mobile ? 'bottom' : 'right',
          align: 'start',
        },
      },
      {
        element: '#app-nav [data-nav-view="quest"]',
        requiresSidebar: true,
        meta: {
          avatar: '/landing/media/nara-stamp.webp',
          kicker: 'Misi Harian · Quest',
        },
        popover: {
          title: 'Quest Harian & Misi Lapangan',
          description: 'Mainkan 3 misi interaktif setiap hari: Tebak Sapaan & Audio, Simulasi Etika Budaya, dan Tantangan Kompas Asia. Setiap misi selesai langsung menambah XP & catatan kalender!',
          side: mobile ? 'bottom' : 'right',
          align: 'center',
        },
      },
      {
        element: '#app-nav [data-nav-view="desk"]',
        requiresSidebar: true,
        meta: {
          avatar: '/landing/media/nara-map.webp',
          kicker: 'Belajar Bahasa & Dialog',
        },
        popover: {
          title: 'Ruang Bahasa & Pemandu AI',
          description: 'Di Ruang Bahasa kamu bisa memilih bahasa Asia, membaca materi & audio dulu, lalu berlatih kalimat dan simulasi dialog warga lokal. Di bawahnya ada Pemandu AI untuk rencana belajar 5–15 menit.',
          side: mobile ? 'bottom' : 'right',
          align: 'center',
        },
      },
      {
        element: '.topbar-right',
        meta: {
          avatar: '/landing/media/nara-stamp.webp',
          kicker: 'Progres & Profil',
        },
        popover: {
          title: 'Pantau XP & Ulangi Tur Kapan Saja',
          description: 'Lihat level penjelajah dan XP harianmu di sini, atau buka Profil untuk mengatur suara dan mengulang Tur Nara kapan pun dibutuhkan. Selamat menjelajah Asia!',
          side: 'bottom',
          align: 'end',
        },
      },
    ];

    return steps.filter(step => {
      if (!step.element) return true;
      if (step.requiresSidebar) return Boolean(document.querySelector(step.element));
      const el = document.querySelector(step.element);
      return Boolean(el && !el.hidden);
    });
  }

  function destroy() {
    clearTimeout(startTimer);
    startTimer = 0;
    if (activeDriver) {
      try { activeDriver.destroy(); } catch {}
      activeDriver = null;
    }
    closeSidebarForTour?.();
  }

  function start({ force = false } = {}) {
    clearTimeout(startTimer);
    startTimer = 0;
    const uid = getUserId?.();
    if (!force && hasCompletedNaraTour(uid)) return false;

    ensureAtlasView?.();
    closeSidebarForTour?.();
    if (activeDriver) {
      try { activeDriver.destroy(); } catch {}
      activeDriver = null;
    }

    const steps = buildSteps();
    if (!steps.length) return false;

    const total = steps.length;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const driverObj = driver({
      animate: !reduced,
      smoothScroll: !reduced,
      allowClose: true,
      overlayColor: '#0e201a',
      overlayOpacity: 0.56,
      stagePadding: 8,
      stageRadius: 14,
      popoverOffset: 14,
      popoverClass: 'sapa-nara-tour',
      showProgress: true,
      progressText: '{{current}} / {{total}}',
      nextBtnText: 'Lanjut →',
      prevBtnText: '← Kembali',
      doneBtnText: 'Mulai Jelajah!',
      steps: steps.map((step, index) => ({
        element: step.element,
        popover: {
          ...step.popover,
          onNextClick: () => {
            const nextStep = steps[index + 1];
            if (nextStep?.requiresSidebar && !step.requiresSidebar) {
              openSidebarForTour?.();
              window.setTimeout(() => driverObj.moveNext(), 140);
              return;
            }
            if (!nextStep?.requiresSidebar && step.requiresSidebar) {
              closeSidebarForTour?.();
              window.setTimeout(() => driverObj.moveNext(), 100);
              return;
            }
            driverObj.moveNext();
          },
          onPrevClick: () => {
            const prevStep = steps[index - 1];
            if (prevStep?.requiresSidebar && !step.requiresSidebar) {
              openSidebarForTour?.();
              window.setTimeout(() => driverObj.movePrevious(), 90);
              return;
            }
            if (!prevStep?.requiresSidebar && step.requiresSidebar) {
              closeSidebarForTour?.();
              window.setTimeout(() => driverObj.movePrevious(), 80);
              return;
            }
            driverObj.movePrevious();
          },
        },
      })),
      onPopoverRender: (popover, { state }) => {
        const idx = state.activeIndex ?? 0;
        const meta = steps[idx]?.meta;
        if (meta && popover.title) {
          const head = document.createElement('div');
          head.className = 'nara-tour-head';
          head.innerHTML = `
            <img class="nara-tour-avatar" src="${escapeHtml(meta.avatar)}" alt="Nara" width="46" height="46">
            <div class="nara-tour-head-copy">
              <span class="nara-tour-kicker">${escapeHtml(meta.kicker)}</span>
            </div>
          `;
          popover.wrapper.insertBefore(head, popover.title);
          head.querySelector('.nara-tour-head-copy')?.appendChild(popover.title);
        }

        // Add subtle "Lewati tur" link on non-final steps
        if (idx < total - 1 && popover.footer) {
          const skip = document.createElement('button');
          skip.type = 'button';
          skip.className = 'nara-tour-skip';
          skip.textContent = 'Lewati';
          skip.addEventListener('click', () => {
            markNaraTourCompleted(getUserId?.());
            driverObj.destroy();
          });
          popover.footer.insertBefore(skip, popover.footer.firstChild);
        }
      },
      onCloseClick: () => {
        markNaraTourCompleted(getUserId?.());
        driverObj.destroy();
      },
      onDestroyed: () => {
        markNaraTourCompleted(getUserId?.());
        closeSidebarForTour?.();
        activeDriver = null;
      },
    });

    activeDriver = driverObj;
    driverObj.drive();
    return true;
  }

  function buildDeskSteps() {
    const steps = [
      {
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Panduan Nara · Ruang Bahasa',
        },
        popover: {
          title: 'Selamat datang di Ruang Bahasa!',
          description: 'Di sini kamu belajar sapaan, etika lokal, dan simulasi percakapan Asia secara berurutan: mulai dari materi & audio dulu, lalu latihan cepat, dialog warga lokal, sampai cap selesai.',
          side: 'over',
          align: 'center',
        },
      },
      {
        element: '#rb-ready-section',
        meta: {
          avatar: '/landing/media/nara-map.webp',
          kicker: '3 Bahasa Siap Dipelajari',
        },
        popover: {
          title: 'Pilih Bahasa & 3 Topik Berurutan',
          description: 'Saat ini tersedia Bahasa Indonesia, Bahasa Jepang, dan Bahasa Inggris. Masing-masing punya 3 topik lengkap: Sapaan & Etika, Tanya Arah, dan Pesan Makanan / Belanja.',
          side: 'top',
          align: 'center',
        },
      },
      {
        element: '#rb-soon-section',
        meta: {
          avatar: '/landing/media/nara-peak.webp',
          kicker: '9 Bahasa Lainnya',
        },
        popover: {
          title: 'Coba Cuplikan Sapaan Bahasa Lain',
          description: 'Bahasa Asia lainnya sedang disiapkan kursus penuhnya, tapi kamu sudah bisa mengetuk kartunya sekarang untuk membaca dan mendengar cuplikan sapaan dasarnya.',
          side: 'top',
          align: 'center',
        },
      },
      {
        element: '#rb-banner-stats',
        meta: {
          avatar: '/landing/media/nara-stamp.webp',
          kicker: 'Progres & Cap Bahasa',
        },
        popover: {
          title: 'Pantau Topik Tuntas & XP',
          description: 'Setiap topik yang selesai langsung menambah XP dan tercatat di Kalender Belajar. Selesaikan ketiga topik di satu bahasa untuk mengesahkan Cap Bahasanya!',
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '#rb-nara-guide',
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Siap Mulai',
        },
        popover: {
          title: 'Ulangi Panduan Kapan Saja',
          description: 'Kalau butuh pengingat lagi, ketuk tombol Panduan Nara ini kapan saja. Yuk pilih satu bahasa di bawah untuk mulai dari materinya!',
          side: 'bottom',
          align: 'end',
        },
      },
    ];

    return steps.filter(step => {
      if (!step.element) return true;
      const el = document.querySelector(step.element);
      if (!el || el.hidden) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  function startDeskTour({ force = false } = {}) {
    clearTimeout(startTimer);
    startTimer = 0;
    const uid = getUserId?.();
    if (!force && hasCompletedLangTour(uid)) return false;

    ensureDeskOverview?.();
    closeSidebarForTour?.();
    if (activeDriver) {
      try { activeDriver.destroy(); } catch {}
      activeDriver = null;
    }

    const run = () => {
      const steps = buildDeskSteps();
      if (!steps.length) return false;
      const total = steps.length;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const driverObj = driver({
        animate: !reduced,
        smoothScroll: !reduced,
        allowClose: true,
        overlayColor: '#0e201a',
        overlayOpacity: 0.56,
        stagePadding: 8,
        stageRadius: 14,
        popoverOffset: 14,
        popoverClass: 'sapa-nara-tour',
        showProgress: true,
        progressText: '{{current}} / {{total}}',
        nextBtnText: 'Lanjut →',
        prevBtnText: '← Kembali',
        doneBtnText: 'Mulai Belajar!',
        steps: steps.map(step => ({
          element: step.element,
          popover: step.popover,
        })),
        onPopoverRender: (popover, { state }) => {
          const idx = state.activeIndex ?? 0;
          const meta = steps[idx]?.meta;
          if (meta && popover.title) {
            const head = document.createElement('div');
            head.className = 'nara-tour-head';
            head.innerHTML = `
              <img class="nara-tour-avatar" src="${escapeHtml(meta.avatar)}" alt="Nara" width="46" height="46">
              <div class="nara-tour-head-copy">
                <span class="nara-tour-kicker">${escapeHtml(meta.kicker)}</span>
              </div>
            `;
            popover.wrapper.insertBefore(head, popover.title);
            head.querySelector('.nara-tour-head-copy')?.appendChild(popover.title);
          }
          if (idx < total - 1 && popover.footer) {
            const skip = document.createElement('button');
            skip.type = 'button';
            skip.className = 'nara-tour-skip';
            skip.textContent = 'Lewati';
            skip.addEventListener('click', () => {
              markLangTourCompleted(getUserId?.());
              driverObj.destroy();
            });
            popover.footer.insertBefore(skip, popover.footer.firstChild);
          }
        },
        onCloseClick: () => {
          markLangTourCompleted(getUserId?.());
          driverObj.destroy();
        },
        onDestroyed: () => {
          markLangTourCompleted(getUserId?.());
          activeDriver = null;
        },
      });

      activeDriver = driverObj;
      driverObj.drive();
      return true;
    };

    window.setTimeout(run, 160);
    return true;
  }

  function scheduleDeskAutoStart(delayMs = 520) {
    clearTimeout(startTimer);
    if (hasCompletedLangTour(getUserId?.())) return;
    startTimer = window.setTimeout(() => {
      startTimer = 0;
      const appShell = document.getElementById('app-shell');
      if (appShell?.hidden || appShell?.dataset.view !== 'desk') return;
      startDeskTour({ force: false });
    }, delayMs);
  }

  function scheduleAutoStart(delayMs = 700) {
    clearTimeout(startTimer);
    if (hasCompletedNaraTour(getUserId?.())) return;
    startTimer = window.setTimeout(() => {
      startTimer = 0;
      const appShell = document.getElementById('app-shell');
      if (appShell?.hidden) return;
      start({ force: false });
    }, delayMs);
  }

  function buildExpeditionSteps() {
    const mobile = Boolean(isMobile?.());
    const steps = [
      {
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Panduan Nara · Meja Ekspedisi',
        },
        popover: {
          title: 'Selamat datang di Meja Ekspedisi!',
          description: 'Ini adalah meja koleksi dan arsip pribadimu. Semua frasa, negara yang dijelajahi, dan stempel dari Atlas, Quest, dan Ruang Bahasa tersimpan di sini.',
          side: 'over',
          align: 'center',
        },
      },
      {
        element: mobile ? '[data-me-tab="journal"]' : '#me-bottom-dock [data-open-archive="journal"]',
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Arsip 1 · Buku Catatan',
        },
        popover: {
          title: 'Catatan Frasa & Jurnal Pribadi',
          description: 'Buka buku untuk mendengarkan ulang frasa yang kamu kuasai atau simpan dari Atlas, sekaligus menulis catatan perjalanan pribadimu.',
          side: mobile ? 'bottom' : 'top',
          align: 'center',
        },
      },
      {
        element: mobile ? '[data-me-tab="map"]' : '#me-bottom-dock [data-open-archive="map"]',
        meta: {
          avatar: '/landing/media/nara-map.webp',
          kicker: 'Arsip 2 · Peta Jejak',
        },
        popover: {
          title: 'Jejak 48 Negara Asia',
          description: 'Pantau persentase penjelajahanmu di 5 kawasan Asia dan lompat kembali ke negara yang pernah kamu kunjungi atau taklukkan.',
          side: mobile ? 'bottom' : 'top',
          align: 'center',
        },
      },
      {
        element: mobile ? '[data-me-tab="passport"]' : '#me-bottom-dock [data-open-archive="passport"]',
        meta: {
          avatar: '/landing/media/nara-stamp.webp',
          kicker: 'Arsip 3 · Paspor & Stempel',
        },
        popover: {
          title: 'Paspor & Koleksi Stempel',
          description: 'Lihat identitas penjelajah, koleksi stempel Ruang Bahasa & Quest, dan coba tekan stempel kayu 3D langsung di atas paspormu!',
          side: mobile ? 'bottom' : 'top',
          align: 'center',
        },
      },
    ];

    return steps.filter(step => {
      if (!step.element) return true;
      const el = document.querySelector(step.element);
      if (!el || el.hidden) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  function startExpeditionTour() {
    clearTimeout(startTimer);
    startTimer = 0;
    ensureExpeditionOverview?.();
    closeSidebarForTour?.();
    if (activeDriver) {
      try { activeDriver.destroy(); } catch {}
      activeDriver = null;
    }

    window.setTimeout(() => {
      const steps = buildExpeditionSteps();
      if (!steps.length) return;
      const total = steps.length;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const driverObj = driver({
        animate: !reduced,
        smoothScroll: !reduced,
        allowClose: true,
        overlayColor: '#0e201a',
        overlayOpacity: 0.56,
        stagePadding: 8,
        stageRadius: 14,
        popoverOffset: 14,
        popoverClass: 'sapa-nara-tour',
        showProgress: true,
        progressText: '{{current}} / {{total}}',
        nextBtnText: 'Lanjut →',
        prevBtnText: '← Kembali',
        doneBtnText: 'Lihat Meja!',
        steps: steps.map(step => ({
          element: step.element,
          popover: step.popover,
        })),
        onPopoverRender: (popover, { state }) => {
          const idx = state.activeIndex ?? 0;
          const meta = steps[idx]?.meta;
          if (meta && popover.title) {
            const head = document.createElement('div');
            head.className = 'nara-tour-head';
            head.innerHTML = `
              <img class="nara-tour-avatar" src="${escapeHtml(meta.avatar)}" alt="Nara" width="46" height="46">
              <div class="nara-tour-head-copy">
                <span class="nara-tour-kicker">${escapeHtml(meta.kicker)}</span>
              </div>
            `;
            popover.wrapper.insertBefore(head, popover.title);
            head.querySelector('.nara-tour-head-copy')?.appendChild(popover.title);
          }
          if (idx < total - 1 && popover.footer) {
            const skip = document.createElement('button');
            skip.type = 'button';
            skip.className = 'nara-tour-skip';
            skip.textContent = 'Lewati';
            skip.addEventListener('click', () => driverObj.destroy());
            popover.footer.insertBefore(skip, popover.footer.firstChild);
          }
        },
        onCloseClick: () => driverObj.destroy(),
        onDestroyed: () => {
          activeDriver = null;
        },
      });

      activeDriver = driverObj;
      driverObj.drive();
    }, 180);
    return true;
  }

  function buildQuestSteps() {
    const steps = [
      {
        meta: {
          avatar: '/landing/media/nara-wave.webp',
          kicker: 'Panduan Nara · Quest Ekspedisi',
        },
        popover: {
          title: 'Selamat datang di Balai Ekspedisi!',
          description: 'Setiap negara punya pohon rute 7 pos bercabang dengan materi lengkap (Geografi, Bahasa, Etika, Destinasi, Budaya, Wilayah) hingga Ujian & Stempel Paspor.',
          side: 'over',
          align: 'center',
        },
      },
      {
        element: '#qt-daily-card',
        meta: {
          avatar: '/landing/media/nara-peak.webp',
          kicker: 'Tantangan Harian · 3 Ronde',
        },
        popover: {
          title: 'Mainkan Tantangan Harian 3 Ronde',
          description: 'Tiap hari ada rute acak baru lintas 3 negara (Peta Kompas → Dengar Sapaan → Refleks Etika) dengan bonus +45 XP dan runtutan harian.',
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '#qt-atlas-grid',
        meta: {
          avatar: '/landing/media/nara-map.webp',
          kicker: 'Arsip 48 Negara · 7 Mini-Game',
        },
        popover: {
          title: 'Pilih Kartu Perangko Negara',
          description: 'Ketuk negara mana saja untuk masuk ke lembar peta jalur 5 posnya. Negara berlabel "Mini-game" punya simulasi etika fisik khas (seperti sumpit Jepang & Qahwa Arab).',
          side: 'top',
          align: 'center',
        },
      },
      {
        element: '.qt-index-bar',
        meta: {
          avatar: '/landing/media/nara-stamp.webp',
          kicker: 'Filter Kawasan & Cap Paspor',
        },
        popover: {
          title: 'Saring Kawasan & Koleksi Stempel',
          description: 'Saring negara berdasarkan 5 kawasan Asia atau cari kode ISO dan ibu kota di sini. Setiap paspor negara yang tercap otomatis tersimpan ke Meja Ekspedisi.',
          side: 'bottom',
          align: 'start',
        },
      },
    ];

    return steps.filter(step => {
      if (!step.element) return true;
      const el = document.querySelector(step.element);
      if (!el || el.hidden) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  }

  function startQuestTour() {
    clearTimeout(startTimer);
    startTimer = 0;
    ensureQuestLobby?.();
    closeSidebarForTour?.();
    if (activeDriver) {
      try { activeDriver.destroy(); } catch {}
      activeDriver = null;
    }

    window.setTimeout(() => {
      const steps = buildQuestSteps();
      if (!steps.length) return;
      const total = steps.length;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const driverObj = driver({
        animate: !reduced,
        smoothScroll: !reduced,
        allowClose: true,
        overlayColor: '#0e201a',
        overlayOpacity: 0.56,
        stagePadding: 8,
        stageRadius: 14,
        popoverOffset: 14,
        popoverClass: 'sapa-nara-tour',
        showProgress: true,
        progressText: '{{current}} / {{total}}',
        nextBtnText: 'Lanjut →',
        prevBtnText: '← Kembali',
        doneBtnText: 'Mulai Quest!',
        steps: steps.map(step => ({
          element: step.element,
          popover: step.popover,
        })),
        onPopoverRender: (popover, { state }) => {
          const idx = state.activeIndex ?? 0;
          const meta = steps[idx]?.meta;
          if (meta && popover.title) {
            const head = document.createElement('div');
            head.className = 'nara-tour-head';
            head.innerHTML = `
              <img class="nara-tour-avatar" src="${escapeHtml(meta.avatar)}" alt="Nara" width="46" height="46">
              <div class="nara-tour-head-copy">
                <span class="nara-tour-kicker">${escapeHtml(meta.kicker)}</span>
              </div>
            `;
            popover.wrapper.insertBefore(head, popover.title);
            head.querySelector('.nara-tour-head-copy')?.appendChild(popover.title);
          }
          if (idx < total - 1 && popover.footer) {
            const skip = document.createElement('button');
            skip.type = 'button';
            skip.className = 'nara-tour-skip';
            skip.textContent = 'Lewati';
            skip.addEventListener('click', () => driverObj.destroy());
            popover.footer.insertBefore(skip, popover.footer.firstChild);
          }
        },
        onCloseClick: () => driverObj.destroy(),
        onDestroyed: () => {
          activeDriver = null;
        },
      });

      activeDriver = driverObj;
      driverObj.drive();
    }, 160);
    return true;
  }

  return {
    start,
    startDeskTour,
    startExpeditionTour,
    startQuestTour,
    scheduleDeskAutoStart,
    scheduleAutoStart,
    destroy,
    isActive: () => Boolean(activeDriver?.isActive?.()),
  };
}
