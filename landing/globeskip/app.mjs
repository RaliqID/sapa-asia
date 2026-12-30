import { loadGlobeSkipData } from './data-loader.mjs';
import { onLocaleChange } from '../i18n.mjs';
import {
  dismissUnlockToast,
  getActiveUnlockToast,
  getCollectionSummary,
  readCollectionState,
  renderUnlockToastHtml,
  subscribeCollection,
  subscribeUnlockToast,
} from './collection.mjs';
import { CollectionView } from './collection-view.mjs';
import { GlobeHuntView, RouteHopView } from './games-batch1.mjs';
import { CityGuesserView, FlagQuizView } from './games-batch2.mjs';
import { CongklakView } from './congklak/view.mjs';
import { GrandmateChessView } from './chess/view.mjs';
import { PpoppiView } from './ppoppi/view.mjs';
import { SushiMasterView } from './sushi/view.mjs';
import { isSfxEnabled, playTick, subscribeSfx, toggleSfx } from './sfx.mjs';
import { ShareCardController } from './share-modal.mjs';
import {
  renderHeaderAndSwitcher,
  renderHubView,
} from './shell.mjs';
import { getDailyGamesProgress, subscribeStores } from './storage.mjs';
import { driver } from './vendor/driver.js.mjs';

const TOUR_STORAGE_PREFIX = 'sapa-asia:minigame-tour:v1';

const VALID_ROUTES = new Set([
  'hub',
  'globeskip',
  'globe-hunt',
  'ppoppi',
  'city-guesser',
  'sushi-master',
  'flag-map-quiz',
  'congklak-challenge',
  'grandmate-chess',
  'collection',
]);

export function mountGlobeSkipArcade(rootEl, { onRouteChange, getUserId, onOpenPulau, getPulauSummary } = {}) {
  if (!rootEl) return null;

  rootEl.id = 'gs-root';
  rootEl.classList.add('flex', 'flex-col');
  rootEl.innerHTML = `
    <div id="gs-header-host"></div>
    <div id="gs-main-host" class="flex flex-1 flex-col"></div>
    <div id="gs-share-host"></div>
    <div id="gs-toast-host"></div>
  `;

  const headerHost = rootEl.querySelector('#gs-header-host');
  const mainHost = rootEl.querySelector('#gs-main-host');
  const shareHost = rootEl.querySelector('#gs-share-host');
  const toastHost = rootEl.querySelector('#gs-toast-host');

  const shareController = new ShareCardController(shareHost);

  let route = 'hub';
  let activeView = null;
  let dataReady = false;
  let destroyed = false;
  let activeDriver = null;
  let autoTourPending = false;
  let settleTimer = 0;

  const tourLock = {
    active: false,
    y: 0,
    adjusting: false,
    onWheel: null,
    onTouchMove: null,
    onKeyDown: null,
    onScroll: null,
  };

  const isRootVisible = () =>
    !rootEl.hidden &&
    rootEl.offsetParent !== null &&
    !rootEl.closest('[hidden]');

  const isViewTransitioning = () =>
    Boolean(rootEl.closest('.is-entering, .is-leaving') || rootEl.closest('.dash-main.is-transitioning'));

  const getTopbarClearance = () => {
    const topbar = document.querySelector('.dash-topbar');
    const modeBar = document.querySelector('#view-minigame [data-mg-mode-bar]');
    const topbarBottom = topbar ? topbar.getBoundingClientRect().bottom : 0;
    const modeBarBottom = modeBar ? modeBar.getBoundingClientRect().bottom : 0;
    return Math.max(58, Math.ceil(Math.max(topbarBottom, modeBarBottom))) + 10;
  };

  const tourStorageKey = () => {
    const uid = typeof getUserId === 'function' ? String(getUserId() || '').trim() : '';
    return uid ? `${TOUR_STORAGE_PREFIX}:${uid}` : `${TOUR_STORAGE_PREFIX}:guest`;
  };

  const markTourSeen = () => {
    try {
      localStorage.setItem(tourStorageKey(), 'done');
    } catch {}
  };

  const hasSeenTour = () => {
    try {
      return localStorage.getItem(tourStorageKey()) === 'done';
    } catch {
      return false;
    }
  };

  const engageScrollLock = () => {
    if (tourLock.active) return;
    tourLock.active = true;
    tourLock.y = window.scrollY;
    document.documentElement.classList.add('sapa-tour-locked');
    document.body.classList.add('sapa-tour-locked');

    tourLock.onWheel = (e) => {
      if (!tourLock.active) return;
      if (e.target?.closest?.('.driver-popover')) return;
      e.preventDefault();
    };
    tourLock.onTouchMove = (e) => {
      if (!tourLock.active) return;
      if (e.target?.closest?.('.driver-popover')) return;
      e.preventDefault();
    };
    tourLock.onKeyDown = (e) => {
      if (!tourLock.active) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['Space', ' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault();
      }
    };
    tourLock.onScroll = () => {
      if (!tourLock.active || tourLock.adjusting) return;
      if (Math.abs(window.scrollY - tourLock.y) > 1) {
        window.scrollTo(0, tourLock.y);
      }
    };

    window.addEventListener('wheel', tourLock.onWheel, { passive: false, capture: true });
    window.addEventListener('touchmove', tourLock.onTouchMove, { passive: false, capture: true });
    window.addEventListener('keydown', tourLock.onKeyDown, { capture: true });
    window.addEventListener('scroll', tourLock.onScroll, { passive: true, capture: true });
  };

  const releaseScrollLock = () => {
    if (!tourLock.active) return;
    tourLock.active = false;
    tourLock.adjusting = false;
    document.documentElement.classList.remove('sapa-tour-locked');
    document.body.classList.remove('sapa-tour-locked');
    if (tourLock.onWheel) window.removeEventListener('wheel', tourLock.onWheel, { capture: true });
    if (tourLock.onTouchMove) window.removeEventListener('touchmove', tourLock.onTouchMove, { capture: true });
    if (tourLock.onKeyDown) window.removeEventListener('keydown', tourLock.onKeyDown, { capture: true });
    if (tourLock.onScroll) window.removeEventListener('scroll', tourLock.onScroll, { capture: true });
    tourLock.onWheel = null;
    tourLock.onTouchMove = null;
    tourLock.onKeyDown = null;
    tourLock.onScroll = null;
  };

  const alignTargetClearOfTopbar = (el) => {
    if (!el || typeof el.getBoundingClientRect !== 'function') return;
    const safeTop = getTopbarClearance();
    const safeBottom = Math.max(safeTop + 80, window.innerHeight - 16);
    const rect = el.getBoundingClientRect();
    let deltaY = 0;

    if (rect.top < safeTop) {
      deltaY = rect.top - safeTop;
    } else if (rect.bottom > safeBottom) {
      const shiftDown = rect.bottom - safeBottom;
      const maxDownWithoutClippingTop = Math.max(0, rect.top - safeTop);
      deltaY = Math.min(shiftDown, maxDownWithoutClippingTop);
    }

    if (Math.abs(deltaY) > 1) {
      const nextY = Math.max(0, Math.round(window.scrollY + deltaY));
      tourLock.adjusting = true;
      window.scrollTo({ top: nextY, behavior: 'instant' });
      tourLock.y = window.scrollY;
      tourLock.adjusting = false;
    } else {
      tourLock.y = window.scrollY;
    }
  };

  const clampPopoverClearOfTopbar = () => {
    const pop = document.querySelector('.driver-popover.sapa-driver-popover');
    if (!pop) return;
    const safeTop = getTopbarClearance();
    const rect = pop.getBoundingClientRect();
    if (rect.top < safeTop) {
      const maxTop = Math.max(safeTop, window.innerHeight - rect.height - 12);
      pop.style.top = `${Math.min(safeTop, maxTop)}px`;
    } else if (rect.bottom > window.innerHeight - 10) {
      const shifted = Math.max(safeTop, window.innerHeight - rect.height - 10);
      pop.style.top = `${shifted}px`;
    }
  };

  const stopTour = () => {
    if (settleTimer) {
      clearTimeout(settleTimer);
      settleTimer = 0;
    }
    releaseScrollLock();
    if (activeDriver) {
      try {
        activeDriver.destroy();
      } catch {}
      activeDriver = null;
    }
  };

  const buildTourSteps = () => {
    const pick = (selectors) => {
      for (const sel of selectors) {
        const el = rootEl.querySelector(sel);
        if (el && el.offsetParent !== null) return el;
      }
      return null;
    };

    const rawSteps =
      route === 'hub'
        ? [
            {
              el: pick(['[data-test="game-switcher-inner"]', '[data-test="game-switcher-bar"]']),
              avatar: 'nara-wave.webp',
              kicker: 'Panduan Nara · Kontrol',
              title: 'Bilah Progres & Kontrol',
              description:
                'Pantau tantangan harian, buka koleksi paspor penjelajah, atur suara (SFX), atau ulangi panduan ini kapan saja.',
              side: 'bottom',
              align: 'center',
            },
            {
              el: pick(['[data-test="hub-daily-badge"]']),
              avatar: 'nara-map.webp',
              kicker: 'Panduan Nara · Misi Harian',
              title: 'Tantangan Harian',
              description:
                'Setiap mode memiliki tantangan harian baru setiap hari. Selesaikan untuk mencatat rekor dan membuka hadiah negara.',
              side: 'bottom',
              align: 'center',
            },
            {
              el: pick(['[data-test="hub-collection-btn"]', '[data-test="game-bar-collection"]']),
              avatar: 'nara-stamp.webp',
              kicker: 'Panduan Nara · Paspor',
              title: 'Koleksi Penjelajah',
              description:
                'Setiap negara Asia yang berhasil ditebak menerangi Paspor Penjelajah serta membuka 39 kenang-kenangan pixel-art dan 12 perlengkapan penjelajah.',
              side: 'bottom',
              align: 'center',
            },
            {
              el: pick(['[data-test="game-card-globeskip"]']),
              avatar: 'nara-peak.webp',
              kicker: 'Panduan Nara · Mulai Main',
              title: 'Mulai dengan Lompat Rute',
              description:
                'Klik kartu permainan untuk memulai. Kamu bisa menggeser peta Asia, menebak posisi negara, dan membagikan kartu paspor Sapa Asia.',
              side: 'bottom',
              align: 'center',
            },
          ]
        : route === 'collection'
        ? [
            {
              el: pick(['[data-test="collection-sync-guest-bar"]']),
              avatar: 'nara-stamp.webp',
              kicker: 'Panduan Nara · Paspor',
              title: 'Paspor Penjelajah Offline',
              description:
                'Progres koleksimu tersimpan lokal di browser. Gunakan Bagikan Paspor untuk mengunduh atau menyalin kartu pencapaian Sapa Asia.',
              side: 'bottom',
              align: 'center',
            },
            {
              el: pick(['#gs-collection-globe-slot']),
              avatar: 'nara-map.webp',
              kicker: 'Panduan Nara · Koleksi',
              title: 'Peta Koleksi Asia',
              description:
                'Geser peta untuk melihat negara Asia yang sudah menyala, atau aktifkan Pratinjau Asia Penuh untuk pratinjau seluruh Asia.',
              side: 'top',
              align: 'center',
            },
            {
              el: pick(['[data-test="game-bar-hub"]', '[data-test="game-switcher-bar"]']),
              avatar: 'nara-wave.webp',
              kicker: 'Panduan Nara · Navigasi',
              title: 'Kembali ke Pilihan Minigame',
              description:
                'Klik tombol Semua Minigame kapan saja untuk kembali ke daftar 7 minigame dan membuka stempel negara baru.',
              side: 'bottom',
              align: 'start',
            },
          ]
        : [
            {
              el: pick(['[data-test="game-bar-hub"]', '[data-test="game-switcher-bar"]']),
              avatar: 'nara-map.webp',
              kicker: 'Panduan Nara · Navigasi',
              title: 'Kembali ke Menu Minigame',
              description:
                'Klik tombol panah Semua Minigame ini jika ingin berganti ke minigame lain, atau buka koleksi paspor dan kontrol suara di sebelah kanan.',
              side: 'bottom',
              align: 'start',
            },
            {
              el: pick(['[data-test="simple-globe-canvas"]', 'canvas']),
              avatar: 'nara-peak.webp',
              kicker: 'Panduan Nara · Kontrol Peta',
              title: 'Kontrol Peta Asia',
              description:
                'Seret untuk menggeser peta Asia, gulir atau gunakan tombol zoom untuk mendekat, dan klik area target di atas peta.',
              side: 'right',
              align: 'center',
            },
            {
              el: pick([
                '[data-test="moto-route-game"] .lg\\:col-span-5',
                '[data-test="globe-hunt-game"] .lg\\:col-span-5',
                '.ppoppi-shell',
                '[data-test="city-guesser-game"] .lg\\:col-span-5',
                '[data-test="sushi-master-game"] .sushi-frame',
                '[data-test="flag-map-quiz-game"] .lg\\:col-span-5',
                '[data-test="congklak-game"] .congklak-stage',
                '#gs-main-host',
              ]),
              avatar: 'nara-stamp.webp',
              kicker: 'Panduan Nara · Misi & Bagikan',
              title: 'Panel Misi, Petunjuk & Kartu Bagikan',
              description:
                'Baca petunjuk ronde, pakai petunjuk kompas bila butuh bantuan, dan bagikan Kartu Bagikan Sapa Asia setelah ronde selesai.',
              side: 'left',
              align: 'start',
            },
            {
              el: pick(['[data-test="tour-guide-btn"]', '[data-test="hub-tour-btn"]']),
              avatar: 'nara-wave.webp',
              kicker: 'Panduan Nara · Bantuan',
              title: 'Buka Panduan Kapan Saja',
              description:
                'Tombol Panduan selalu tersedia di bilah atas jika kamu ingin mengulang tur singkat ini.',
              side: 'bottom',
              align: 'end',
            },
          ];

    return rawSteps
      .filter((s) => Boolean(s.el))
      .map((s) => ({
        element: s.el,
        meta: {
          avatar: `/landing/media/${s.avatar}`,
          kicker: s.kicker,
        },
        popover: {
          title: s.title,
          description: s.description,
          side: s.side,
          align: s.align,
        },
      }));
  };

  const decorateTourPopover = (popover, steps, idx) => {
    const meta = steps[idx]?.meta;
    if (meta && popover.title && popover.wrapper && !popover.wrapper.querySelector('.gt-tour-head')) {
      const head = document.createElement('div');
      head.className = 'gt-tour-head';
      const img = document.createElement('img');
      img.className = 'gt-tour-avatar';
      img.src = meta.avatar;
      img.alt = 'Nara';
      img.width = 48;
      img.height = 48;
      const copy = document.createElement('div');
      copy.className = 'gt-tour-head-copy';
      const kicker = document.createElement('span');
      kicker.className = 'gt-tour-kicker';
      kicker.textContent = meta.kicker;
      copy.appendChild(kicker);
      head.append(img, copy);
      popover.wrapper.insertBefore(head, popover.title);
      copy.appendChild(popover.title);
    }
    if (idx < steps.length - 1 && popover.footer && !popover.footer.querySelector('.gt-tour-skip')) {
      const skip = document.createElement('button');
      skip.type = 'button';
      skip.className = 'gt-tour-skip';
      skip.textContent = 'Lewati';
      skip.addEventListener('click', () => {
        activeDriver?.destroy();
      });
      popover.footer.insertBefore(skip, popover.footer.firstChild);
    }
  };

  const scheduleAutoTourWhenSettled = (tries = 0) => {
    if (destroyed || hasSeenTour() || !isRootVisible() || !dataReady) return;
    if (!isViewTransitioning()) {
      startTour({ force: false });
      return;
    }
    if (tries >= 20) return;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      settleTimer = 0;
      scheduleAutoTourWhenSettled(tries + 1);
    }, 60);
  };

  const startTour = ({ force = false } = {}) => {
    if (destroyed || !dataReady || !isRootVisible()) {
      if (!force && !hasSeenTour()) autoTourPending = true;
      return false;
    }
    if (!force && hasSeenTour()) return false;
    if (shareController.current) return false;
    if (isViewTransitioning()) {
      if (!force) {
        autoTourPending = true;
        scheduleAutoTourWhenSettled();
        return false;
      }
    }

    const steps = buildTourSteps();
    if (!steps.length) return false;

    const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    stopTour();
    autoTourPending = false;
    engageScrollLock();
    activeDriver = driver({
      animate: !reducedMotion,
      showProgress: true,
      allowClose: true,
      allowScroll: false,
      scrollIntoView: false,
      stagePadding: 6,
      stageRadius: 12,
      popoverClass: 'sapa-driver-popover',
      nextBtnText: 'Lanjut',
      prevBtnText: 'Kembali',
      doneBtnText: 'Mulai Main',
      progressText: '{{current}} / {{total}}',
      steps,
      onHighlightStarted: (element) => {
        alignTargetClearOfTopbar(element);
      },
      onPopoverRender: (popover, { state } = {}) => {
        decorateTourPopover(popover, steps, state?.activeIndex ?? 0);
        clampPopoverClearOfTopbar();
        window.requestAnimationFrame(() => clampPopoverClearOfTopbar());
      },
      onHighlighted: () => {
        clampPopoverClearOfTopbar();
        window.requestAnimationFrame(() => clampPopoverClearOfTopbar());
      },
      onDestroyStarted: () => {
        markTourSeen();
        releaseScrollLock();
        if (activeDriver) {
          const inst = activeDriver;
          activeDriver = null;
          inst.destroy();
        }
      },
      onDestroyed: () => {
        markTourSeen();
        releaseScrollLock();
        activeDriver = null;
      },
    });
    activeDriver.drive();
    return true;
  };

  const openShare = (card, shareText) => {
    shareController.open(card, shareText, window.location.href);
  };

  function renderHeader() {
    headerHost.innerHTML = renderHeaderAndSwitcher({
      activeRoute: route,
      sfxEnabled: isSfxEnabled(),
      dailyProgress: getDailyGamesProgress(),
      collectionSummary: getCollectionSummary(readCollectionState()),
    });
  }

  function renderToast(notice = getActiveUnlockToast()) {
    toastHost.innerHTML = renderUnlockToastHtml(notice);
  }

  function destroyActiveView() {
    if (activeView && typeof activeView.destroy === 'function') {
      activeView.destroy();
    }
    activeView = null;
  }

  function renderMain() {
    destroyActiveView();
    if (!dataReady) {
      mainHost.innerHTML = `
        <main class="flex-1">
          <div class="mx-auto w-full max-w-6xl px-3 py-10 sm:px-4">
            <div class="gt-card bg-[#fffdf5] p-6 text-center">
              <p class="gt-mono text-xs font-bold uppercase text-[#555249]">Memuat peta Asia Natural Earth 50m offline &amp; 8 minigame...</p>
            </div>
          </div>
        </main>
      `;
      return;
    }

    if (route === 'hub') {
      const colState = readCollectionState();
      const collectionSummary = getCollectionSummary(colState);
      const pulauSummary = typeof getPulauSummary === 'function' ? getPulauSummary() : null;
      mainHost.innerHTML = renderHubView({
        dailyProgress: getDailyGamesProgress(),
        collectionSummary,
        kitCount: collectionSummary.kitItemsUnlocked,
        pulauSummary,
        hasPulauAction: typeof onOpenPulau === 'function',
      });
      return;
    }

    const opts = { openShare };
    if (route === 'globeskip') activeView = new RouteHopView(mainHost, opts);
    else if (route === 'globe-hunt') activeView = new GlobeHuntView(mainHost, opts);
    else if (route === 'ppoppi') activeView = new PpoppiView(mainHost, { ...opts, onBack: () => setRoute('hub') });
    else if (route === 'city-guesser') activeView = new CityGuesserView(mainHost, opts);
    else if (route === 'sushi-master') activeView = new SushiMasterView(mainHost, opts);
    else if (route === 'flag-map-quiz') activeView = new FlagQuizView(mainHost, opts);
    else if (route === 'congklak-challenge') activeView = new CongklakView(mainHost, opts);
    else if (route === 'grandmate-chess') activeView = new GrandmateChessView(mainHost, opts);
    else if (route === 'collection') activeView = new CollectionView(mainHost, opts);

    activeView?.render();
  }

  function setRoute(nextRoute, { silent = false } = {}) {
    stopTour();
    const resolved = VALID_ROUTES.has(nextRoute) ? nextRoute : 'hub';
    const changed = resolved !== route;
    route = resolved;
    if (changed && !silent) {
      onRouteChange?.(route);
    }
    renderHeader();
    renderMain();
    if (resolved !== 'hub' && window.scrollY > 0) {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  const onRootClick = (event) => {
    const filterBtn = event.target.closest?.('[data-hub-filter]');
    if (filterBtn) {
      event.preventDefault();
      playTick();
      const mode = filterBtn.dataset.hubFilter || 'all';
      rootEl.querySelectorAll('[data-hub-filter]').forEach((btn) => {
        const active = btn.dataset.hubFilter === mode;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      rootEl.querySelectorAll('.hub-card[data-cta-kind]').forEach((card) => {
        card.hidden = mode !== 'all' && card.dataset.ctaKind !== mode;
      });
      return;
    }

    const navBtn = event.target.closest?.('[data-gs-nav]');
    if (navBtn) {
      event.preventDefault();
      playTick();
      const targetRoute = navBtn.dataset.gsNav;
      if (toastHost.contains(navBtn)) dismissUnlockToast();
      setRoute(targetRoute);
      return;
    }

    const actionBtn = event.target.closest?.('[data-gs-action]');
    if (actionBtn) {
      const act = actionBtn.dataset.gsAction;
      if (act === 'toggle-sfx') {
        event.preventDefault();
        toggleSfx();
        renderHeader();
        return;
      }
      if (act === 'dismiss-toast') {
        event.preventDefault();
        playTick();
        dismissUnlockToast();
        return;
      }
      if (act === 'open-pulau') {
        event.preventDefault();
        playTick();
        stopTour();
        onOpenPulau?.();
        return;
      }
      if (act === 'start-tour') {
        event.preventDefault();
        playTick();
        startTour({ force: true });
        return;
      }
    }
  };

  const onKeyDown = (event) => {
    if (event.key !== 'Escape') return;
    if (shareController.current) {
      shareController.close();
    }
  };

  rootEl.addEventListener('click', onRootClick);
  window.addEventListener('keydown', onKeyDown);

  const unsubSfx = subscribeSfx(() => renderHeader());
  const unsubToast = subscribeUnlockToast((notice) => renderToast(notice));
  const unsubStores = subscribeStores(() => {
    renderHeader();
    if (route === 'hub' && dataReady) renderMain();
  });
  const unsubCol = subscribeCollection(() => {
    renderHeader();
    if (route === 'hub' && dataReady) renderMain();
  });
  const unsubLocale = onLocaleChange(() => {
    if (destroyed) return;
    renderHeader();
    renderMain();
    renderToast();
  });

  renderHeader();
  renderMain();
  renderToast();

  loadGlobeSkipData()
    .then(() => {
      if (destroyed) return;
      dataReady = true;
      renderHeader();
      renderMain();
      if (autoTourPending || (!hasSeenTour() && isRootVisible())) {
        requestAnimationFrame(() => {
          if (!destroyed) scheduleAutoTourWhenSettled();
        });
      }
    })
    .catch((err) => {
      if (destroyed) return;
      mainHost.innerHTML = `
        <main class="flex-1">
          <div class="mx-auto w-full max-w-2xl px-3 py-8 sm:px-4">
            <div class="gt-card bg-[#fffdf5] p-5">
              <p class="gt-mono text-xs font-bold text-[#b91c1c]">Gagal memuat dataset peta Sapa Asia offline: ${String(err?.message || err)}</p>
            </div>
          </div>
        </main>
      `;
    });

  return {
    getRoute: () => route,
    setRoute: (r) => setRoute(r),
    startTour: (opts) => startTour(opts),
    onActivate() {
      if (!hasSeenTour()) {
        if (dataReady) {
          requestAnimationFrame(() => {
            if (!destroyed) scheduleAutoTourWhenSettled();
          });
        } else {
          autoTourPending = true;
        }
      }
    },
    onSettled() {
      if (!destroyed && (autoTourPending || !hasSeenTour()) && isRootVisible() && dataReady) {
        startTour({ force: false });
      }
    },
    onDeactivate() {
      stopTour();
    },
    destroy() {
      destroyed = true;
      stopTour();
      rootEl.removeEventListener('click', onRootClick);
      window.removeEventListener('keydown', onKeyDown);
      unsubSfx();
      unsubToast();
      unsubStores();
      unsubCol();
      unsubLocale();
      destroyActiveView();
      shareController.close();
    },
  };
}
