import { dayNumberFromIso, getLoadedData, todayIso } from './data-loader.mjs';
import { hubArtHtml, iconHtml } from './icons.mjs';

export const GAMES_CATALOG = [
  {
    id: 'globeskip',
    shortTitle: 'Lompat Rute',
    title: 'Lompat Rute',
    subtitle: 'Relay 5 pos bertingkat · peringkat jarak',
    description:
      'Selesaikan relay Asia harian 5 pos (1 Mudah, 2 Sedang, dan 2 Sulit) di peta Asia tanpa label dan bersaing untuk total jarak terpendek.',
    badge: '5 POS · PERINGKAT',
    icon: 'globe',
    dailyKey: 'routeHop',
    feature: true,
    ctaKind: 'daily',
  },
  {
    id: 'globe-hunt',
    shortTitle: 'Berburu Trivia',
    title: 'Berburu Trivia',
    subtitle: 'Perjalanan trivia Asia di peta Asia',
    description:
      'Selesaikan 5 pos trivia Asia di peta Asia tanpa label dengan 3 kesempatan per pos, busur jarak penerbangan, dan hingga 5.000 poin.',
    badge: '5 POS · 5.000 POIN',
    icon: 'target',
    dailyKey: 'globeHunt',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'ppoppi',
    shortTitle: 'PPOPPI',
    title: 'PPOPPI',
    subtitle: 'Ukir dalgona pelan, jangan sampai retak',
    description:
      'Gores permen dalgona mengikuti 10 bentuk dengan jarum, jaga integritas tetap aman, dan pilih mode Klasik, Time Attack, atau Latihan.',
    badge: '3 MODE · 10 BENTUK',
    icon: 'ppoppi',
    dailyKey: 'ppoppi',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'city-guesser',
    shortTitle: 'Tebak Kota',
    title: 'Tebak Kota',
    subtitle: 'Tebak kota di peta Asia tanpa label',
    description:
      'Jatuhkan 5 pin buta di peta Asia tanpa label dan cetak hingga 5.000 poin berdasarkan akurasi kilometer.',
    badge: '5 KOTA HARIAN',
    icon: 'mapPin',
    dailyKey: 'cityGuesser',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'sushi-master',
    shortTitle: 'Sushi Master',
    title: 'Sushi Master',
    subtitle: 'Simulasi dapur sushi pixel art',
    description:
      'Sajikan pesanan pelanggan, kumpulkan bintang di 5 level karir, atau kejar skor tertinggi di mode Tanpa Batas.',
    badge: '5 LEVEL · 2 MODE',
    icon: 'flame',
    dailyKey: null,
    feature: false,
    ctaKind: 'unlimited',
  },
  {
    id: 'flag-map-quiz',
    shortTitle: 'Kuis Peta Bendera',
    title: 'Kuis Peta Bendera',
    subtitle: 'Tebak bendera di peta Asia',
    description:
      'Kenali bendera dari 51 negara dan wilayah Asia dan temukan letaknya di peta Asia tanpa label lewat Harian 5, Rangkaian, dan filter Kawasan.',
    badge: '51 BENDERA · TANPA BATAS',
    icon: 'flag',
    dailyKey: null,
    feature: false,
    ctaKind: 'unlimited',
  },
  {
    id: 'congklak-challenge',
    shortTitle: 'Congklak',
    title: 'Congklak Challenge',
    subtitle: 'Permainan papan tradisional 7 x 7 Nusantara',
    description:
      'Sebar 98 biji di 14 lubang dan 2 lumbung. Kejar giliran ekstra, tangkap biji lawan, dan taklukkan AI Minimax, mode lokal, atau tutorial.',
    badge: '7 X 7 · AI & LOKAL',
    icon: 'congklak',
    dailyKey: null,
    feature: false,
    ctaKind: 'unlimited',
  },
  {
    id: 'grandmate-chess',
    shortTitle: 'Catur',
    title: 'Grandmate Chess',
    subtitle: 'Catur klasik 8 × 8 · 7 kepribadian bot',
    description:
      'Main catur klasik 8 × 8 melawan 7 kepribadian bot Grandmate bergaya unik, mode 2 pemain lokal, atau 6 teka-teki taktik warisan Asia dari Chaturanga hingga Catur.',
    badge: '8 × 8 · 7 BOT & PUZZLE',
    icon: 'chess',
    dailyKey: null,
    feature: true,
    ctaKind: 'unlimited',
  },
];

const CONTINENT_LABELS = {
  All: 'Semua',
  Asia: 'Asia',
  Europe: 'Eropa',
  Africa: 'Afrika',
  Americas: 'Amerika',
  'North America': 'Amerika Utara',
  'South America': 'Amerika Selatan',
  Oceania: 'Oseania',
  World: 'Dunia',
  'Seven seas (open ocean)': 'Samudra Terbuka',
};

const SUBREGION_LABELS = {
  'Australia and New Zealand': 'Australia dan Selandia Baru',
  Caribbean: 'Karibia',
  'Central America': 'Amerika Tengah',
  'Central Asia': 'Asia Tengah',
  'Eastern Africa': 'Afrika Timur',
  'Eastern Asia': 'Asia Timur',
  'Eastern Europe': 'Eropa Timur',
  Melanesia: 'Melanesia',
  Micronesia: 'Mikronesia',
  'Middle Africa': 'Afrika Tengah',
  'Northern Africa': 'Afrika Utara',
  'Northern America': 'Amerika Utara',
  'Northern Europe': 'Eropa Utara',
  Polynesia: 'Polinesia',
  'South America': 'Amerika Selatan',
  'South-Eastern Asia': 'Asia Tenggara',
  'Southern Africa': 'Afrika Selatan',
  'Southern Asia': 'Asia Selatan',
  'Southern Europe': 'Eropa Selatan',
  'Western Africa': 'Afrika Barat',
  'Western Asia': 'Asia Barat',
  'Western Europe': 'Eropa Barat',
  'Open Overland': 'Pedalaman Terbuka',
};

const HUNT_CATEGORY_LABELS = {
  All: 'Semua',
  Science: 'Sains',
  Wonders: 'Keajaiban',
  Nature: 'Alam',
  Culture: 'Budaya',
  History: 'Sejarah',
  'Food & Fun': 'Kuliner & Hiburan',
};

export function continentLabel(name) {
  return CONTINENT_LABELS[name] ?? name ?? '';
}

export function subregionLabel(name) {
  return SUBREGION_LABELS[name] ?? name ?? '';
}

export function huntCategoryLabel(cat) {
  return HUNT_CATEGORY_LABELS[cat] ?? cat ?? '';
}

export function kindLabel(kind) {
  const map = { fauna: 'fauna', flora: 'flora', culture: 'budaya' };
  return map[kind] ?? kind ?? '';
}

export function sourceLabel(source) {
  const map = {
    globeskip: 'Lompat Rute',
    'globe-hunt': 'Berburu Trivia',
    'city-guesser': 'Tebak Kota',
    'sushi-master': 'Sushi Master',
    ppoppi: 'PPOPPI',
    'flag-map-quiz': 'Kuis Peta Bendera',
    'congklak-challenge': 'Congklak Challenge',
    'grandmate-chess': 'Grandmate Chess',
  };
  return map[source] ?? source ?? '';
}

export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

export function renderHeaderAndSwitcher({ activeRoute, sfxEnabled, dailyProgress, collectionSummary }) {
  const dateIso = todayIso();
  const dayNum = dayNumberFromIso(dateIso);
  const count = dailyProgress?.completedCount ?? 0;
  const countriesCount = collectionSummary?.countriesUnlocked ?? 0;
  const kitCount = collectionSummary?.kitItemsUnlocked ?? 0;
  const totalCountries = getLoadedData()?.countries?.length || 51;
  const isHub = activeRoute === 'hub';
  const collectionActive = activeRoute === 'collection';
  const activeGame = GAMES_CATALOG.find((g) => g.id === activeRoute) || null;
  const activeDone = Boolean(activeGame?.dailyKey && dailyProgress?.completedMap?.[activeGame.dailyKey]);

  const sfxBtn = `
    <button type="button" data-test="sfx-toggle-btn" data-gs-action="toggle-sfx"
      aria-pressed="${sfxEnabled ? 'true' : 'false'}"
      aria-label="${sfxEnabled ? 'Matikan efek suara game' : 'Aktifkan efek suara game'}"
      title="${sfxEnabled ? 'Efek suara AKTIF (klik untuk mematikan)' : 'Efek suara NONAKTIF (klik untuk mengaktifkan)'}"
      class="gt-chip cursor-pointer transition-colors ${
        sfxEnabled ? 'bg-[#fffdf5] text-[#0b0b0b] hover:bg-[#ffe600]' : 'bg-[#ebe5d4] text-[#7a776e] hover:bg-[#ffe600] hover:text-[#0b0b0b]'
      }">
      ${iconHtml(sfxEnabled ? 'volume2' : 'volumeX', 'h-3.5 w-3.5', 2)}
      <span translate="no" class="notranslate hidden sm:inline">SFX</span>
    </button>
  `;

  const tourBtn = `
    <button type="button" data-test="tour-guide-btn" data-gs-action="start-tour"
      aria-label="Mulai panduan tur minigame"
      title="Mulai panduan interaktif"
      class="gt-chip cursor-pointer bg-[#fffdf5] text-[#0b0b0b] transition-colors hover:bg-[#ffe600]">
      ${iconHtml('helpCircle', 'h-3.5 w-3.5', 2)}
      <span>Panduan</span>
    </button>
  `;

  if (isHub) {
    return `
      <nav aria-label="Minigame" data-test="game-switcher-bar" class="relative z-20 w-full">
        <div class="mx-auto w-full max-w-6xl px-3 pt-4 pb-2 sm:px-4">
          <div class="flex flex-wrap items-center justify-between gap-2.5" data-test="game-switcher-inner">
            <div class="flex flex-wrap items-center gap-2">
              <span class="gt-chip gt-chip-voltage" data-test="hub-daily-badge">
                <span translate="no" class="notranslate">Harian #${dayNum} · ${count}/4</span>
              </span>
              <button type="button" data-gs-nav="collection" data-test="hub-collection-btn"
                class="gt-chip cursor-pointer bg-[#fffdf5] text-[#0b0b0b] transition-colors hover:bg-[#ffe600]">
                ${iconHtml('trophy', 'h-3.5 w-3.5', 2)}
                <span>${countriesCount}/${totalCountries} Negara · ${kitCount}/12 Kit</span>
              </button>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              ${sfxBtn}
              ${tourBtn}
            </div>
          </div>
        </div>
      </nav>
    `;
  }

  const activeTitle = collectionActive ? 'Koleksi Penjelajah' : activeGame?.title ?? 'Minigame';
  const activeIcon = collectionActive ? 'trophy' : activeGame?.icon ?? 'globe';

  return `
    <nav aria-label="Navigasi Minigame" data-test="game-switcher-bar" class="relative z-20 w-full">
      <div class="mx-auto w-full max-w-6xl px-3 pt-4 pb-2 sm:px-4">
        <div class="flex flex-wrap items-center justify-between gap-2.5" data-test="game-switcher-inner">
          <div class="flex min-w-0 flex-wrap items-center gap-2.5">
            <button type="button" data-gs-nav="hub" data-test="game-bar-hub"
              aria-label="Kembali ke pilihan semua minigame"
              class="gt-chip cursor-pointer bg-[#fffdf5] font-semibold text-[#0b0b0b] transition-colors hover:bg-[#0b0b0b] hover:text-[#fffdf5]">
              ${iconHtml('arrowLeft', 'h-3.5 w-3.5 shrink-0', 2.2)}
              <span>Semua Minigame</span>
            </button>
            <span aria-hidden="true" class="h-4 border-l border-[#0b0b0b]/25"></span>
            <div class="inline-flex min-w-0 items-center gap-2 text-[#0b0b0b]" data-test="game-bar-active-title">
              ${iconHtml(activeIcon, 'h-4 w-4 shrink-0', 2)}
              <span class="gt-display truncate text-xl leading-none">${escapeHtml(activeTitle)}</span>
              ${activeDone ? '<span class="gt-chip gt-chip-mint text-[11px]">Selesai hari ini</span>' : ''}
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${
              collectionActive
                ? ''
                : `<button type="button" data-gs-nav="collection" data-test="game-bar-collection"
                    class="gt-chip cursor-pointer bg-[#fffdf5] text-[#0b0b0b] transition-colors hover:bg-[#ffe600]">
                    ${iconHtml('trophy', 'h-3.5 w-3.5 shrink-0', 2)}
                    <span>Koleksi</span>
                  </button>`
            }
            <button type="button" data-gs-nav="hub" data-test="game-bar-daily-progress"
              title="${count} dari 4 minigame harian selesai hari ini"
              class="gt-chip cursor-pointer transition-colors ${count === 4 ? 'gt-chip-mint' : 'gt-chip-voltage'}">
              <span translate="no">${count}/4 Harian</span>
            </button>
            ${sfxBtn}
            ${tourBtn}
          </div>
        </div>
      </div>
    </nav>
  `;
}

export function renderHubView({ dailyProgress, pulauSummary = null, hasPulauAction = false }) {
  const dateIso = todayIso();
  const dayNum = dayNumberFromIso(dateIso);
  const doneCount = dailyProgress?.completedCount ?? 0;
  const dailyTotal = GAMES_CATALOG.filter((g) => g.ctaKind === 'daily').length;
  const unlimitedTotal = GAMES_CATALOG.length - dailyTotal;
  const dailyPct = dailyTotal > 0 ? Math.round((doneCount / dailyTotal) * 100) : 0;
  const lanterns = Number(pulauSummary?.litLanterns || 0);
  const totalLanterns = Number(pulauSummary?.totalLanterns || 10);
  const artifacts = Number(pulauSummary?.foundArtifacts || 0);
  const totalArtifacts = Number(pulauSummary?.totalArtifacts || 15);
  const pulauHeroHtml = hasPulauAction
    ? `
      <section class="hub-pulau-hero" id="mg-pulau-hero-card" data-test="hub-pulau-hero" aria-label="Pulau Festival 3D">
        <div class="hub-pulau-copy">
          <div class="hub-card-head">
            <span class="hub-pulau-kicker">Dunia 3D Interaktif</span>
            <span class="hub-pulau-pill">${lanterns}/${totalLanterns} Lentera</span>
            <span class="hub-pulau-pill">${artifacts}/${totalArtifacts} Artefak</span>
            <span class="hub-pulau-pill">5 Pulau 3D</span>
          </div>
          <h1 class="gt-display hub-pulau-title">Pulau Festival 3D</h1>
          <p class="gt-prose hub-pulau-desc">Jelajahi kepulauan 3D third-person, nyalakan 10 lentera festival, temukan 15 artefak budaya, dan mainkan pos interaksi langsung bersama Nara.</p>
          <div class="hub-pulau-actions">
            <button type="button" id="mg-enter-pulau-btn" data-gs-action="open-pulau" data-test="mg-mode-pulau" class="hub-pulau-cta">
              <span>Masuk Pulau 3D</span>
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10h11M11 5.5 15.5 10 11 14.5"/></svg>
            </button>
          </div>
        </div>
        <div class="hub-pulau-media" aria-hidden="true">
          <img src="/landing/media/minigame/world/festival-loading-bg.webp" alt="" width="640" height="360" loading="eager" decoding="async">
        </div>
      </section>
    `
    : '';

  return `
    <main class="flex-1">
      <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-8 sm:px-4">
        ${pulauHeroHtml}
        <div class="hub-section-divider" aria-label="Daftar 8 Mini Game Asia">
          <span class="hub-section-eyebrow">8 Mini Game Asia</span>
          <span class="hub-section-rule" aria-hidden="true"></span>
        </div>
        <div class="hub-toolbar" data-test="hub-toolbar">
          <div class="hub-filter-group" role="group" aria-label="Filter jenis minigame">
            <button type="button" class="hub-filter-btn is-active" data-hub-filter="all" aria-pressed="true">Semua (${GAMES_CATALOG.length})</button>
            <button type="button" class="hub-filter-btn" data-hub-filter="daily" aria-pressed="false">Harian (${dailyTotal})</button>
            <button type="button" class="hub-filter-btn" data-hub-filter="unlimited" aria-pressed="false">Tanpa Batas (${unlimitedTotal})</button>
          </div>
          <div class="hub-daily-meter" aria-label="Progres misi harian">
            <span class="hub-daily-label">${doneCount}/${dailyTotal} Harian</span>
            <span class="hub-daily-track" aria-hidden="true"><span class="hub-daily-fill" style="width:${dailyPct}%"></span></span>
          </div>
        </div>
        <div class="hub-grid" data-test="games-hub-grid">
          ${GAMES_CATALOG.map((g, idx) => {
            const isDone = g.dailyKey && dailyProgress?.completedMap?.[g.dailyKey];
            const footerLabel =
              g.ctaKind === 'daily'
                ? isDone
                  ? `Harian #${dayNum} selesai`
                  : `Harian #${dayNum}`
                : 'Mode tanpa batas';
            const index = String(idx + 1).padStart(2, '0');
            if (g.feature) {
              return `
                <button type="button" data-gs-nav="${g.id}" data-test="game-card-${g.id}" data-game="${g.id}" data-cta-kind="${g.ctaKind}"
                  class="hub-card hub-card--feature group cursor-pointer text-left">
                  <div class="hub-card-main">
                    <div class="hub-card-head">
                      <span class="hub-index" aria-hidden="true">${index}</span>
                      <span class="gt-chip gt-chip-voltage hub-chip">${escapeHtml(g.badge)}</span>
                      ${isDone ? '<span class="gt-chip gt-chip-mint hub-chip">Selesai hari ini</span>' : ''}
                    </div>
                    <h2 class="gt-display hub-card-title hub-card-title--feature">${escapeHtml(g.title)}</h2>
                    <p class="gt-prose hub-card-desc hub-card-desc--feature">${escapeHtml(g.description)}</p>
                  </div>
                  <div class="hub-card-art">${hubArtHtml(g.id)}</div>
                  <div class="hub-card-side">
                    <span class="gt-mono hub-card-meta hub-card-meta--feature">${escapeHtml(footerLabel)}</span>
                    <span class="gt-btn gt-btn-sm gt-card-play hub-play hub-play--feature">
                      ${isDone ? 'Main lagi' : 'Main'}
                    </span>
                  </div>
                </button>
              `;
            }
            return `
              <button type="button" data-gs-nav="${g.id}" data-test="game-card-${g.id}" data-game="${g.id}" data-cta-kind="${g.ctaKind}"
                class="hub-card group cursor-pointer text-left">
                <div class="hub-card-main">
                  <div class="hub-card-head">
                    <span class="hub-index" aria-hidden="true">${index}</span>
                    ${isDone ? '<span class="gt-chip gt-chip-mint hub-chip">Selesai hari ini</span>' : `<span class="hub-chip hub-chip--badge">${escapeHtml(g.badge)}</span>`}
                  </div>
                  <h2 class="gt-display hub-card-title">${escapeHtml(g.title)}</h2>
                  <p class="gt-prose hub-card-desc">${escapeHtml(g.description)}</p>
                </div>
                <div class="hub-card-art">${hubArtHtml(g.id)}</div>
                <div class="hub-card-foot">
                  <span class="gt-mono hub-card-meta">${escapeHtml(footerLabel)}</span>
                  <span class="gt-btn gt-btn-sm gt-card-play hub-play">${isDone ? 'Main lagi' : 'Main'}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </main>
  `;
}

export function renderFooterHtml() {
  return '';
}

export function renderInfoModalHtml() {
  return '';
}

export function renderOfflineBoardHtml({
  board,
  title = 'Papan Peringkat Offline Harian',
  scoreFormatter = (r) => String(r.score),
  canSubmit = false,
  playerName = '',
  submitDataTestPrefix = 'gs',
}) {
  const rows = board?.rows ?? [];
  return `
    <div class="flex flex-col gap-3">
      <div class="flex items-center justify-between gap-2">
        <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${escapeHtml(title)}</span>
        <span class="gt-chip text-[11px] bg-[#f4efe2]">Peringkat lokal</span>
      </div>
      ${
        canSubmit
          ? `<form data-gs-lb-form="true" data-test="${submitDataTestPrefix}-rank-submit-form" class="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#0b0b0b]/25 bg-[#f4efe2] p-2.5">
              <input type="text" maxlength="24" value="${escapeHtml(playerName)}" placeholder="Nama panggilanmu..." data-test="${submitDataTestPrefix}-nickname-input"
                class="gt-mono min-w-0 flex-1 rounded-[8px] border border-[#0b0b0b]/30 bg-[#fffdf5] px-2.5 py-1.5 text-xs text-[#0b0b0b]" />
              <button type="submit" data-test="${submitDataTestPrefix}-submit-rank-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                <span class="gt-btn-label text-xs">Catat</span>
              </button>
            </form>`
          : ''
      }
      <div class="flex flex-col gap-1.5">
        ${rows
          .map(
            (r) => `
          <div class="flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2 ${
            r.isSelf ? 'border-[#0b0b0b] bg-[#ffe600]/60 font-bold' : 'border-[#0b0b0b]/20 bg-[#fffdf5]'
          }">
            <div class="flex items-center gap-2 min-w-0">
              <span class="gt-mono text-xs font-bold text-[#7a776e]">#${r.rank}</span>
              <span class="gt-mono truncate text-xs text-[#0b0b0b]">${escapeHtml(r.playerName)}${r.isSelf ? ' (Kamu)' : ''}</span>
            </div>
            <div class="text-right shrink-0">
              <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${escapeHtml(scoreFormatter(r))}</span>
              ${r.secondary ? `<span class="gt-mono block text-[10px] text-[#7a776e]">${escapeHtml(r.secondary)}</span>` : ''}
            </div>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;
}
