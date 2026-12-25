import { driver } from './vendor/driver.js.mjs';

const TOUR_STORAGE_PREFIX = 'sapa-asia.nara-tour.v1.';

function tourStorageKey(userId) {
  return TOUR_STORAGE_PREFIX + (userId || 'guest');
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

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

export function createNaraDashboardTour({
  getUserId,
  isMobile,
  ensureAtlasView,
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
            : 'Ketik nama negara atau ibu kota dari mana saja — atau tekan tombol "/" di keyboard — untuk langsung melompat ke negaranya.',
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
          kicker: 'Misi Mendalam · 5 Tahap',
        },
        popover: {
          title: 'Meja Ekspedisi & Pemandu AI',
          description: 'Di Meja Ekspedisi kamu menjalani misi 5 tahap (dengar frasa, susun kalimat, dialog, rute, dan cap paspor). Di bawahnya ada Pemandu AI untuk menyusun rencana belajar 5–15 menit.',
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

  return {
    start,
    scheduleAutoStart,
    destroy,
    isActive: () => Boolean(activeDriver?.isActive?.()),
  };
}
