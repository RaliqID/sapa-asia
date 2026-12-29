import { dayNumberFromIso, todayIso } from './data-loader.mjs';
import { iconHtml } from './icons.mjs';

export const GAMES_CATALOG = [
  {
    id: 'globeskip',
    shortTitle: 'Lompat Rute',
    title: 'Lompat Rute',
    subtitle: 'Relay 5 pos bertingkat · peringkat jarak',
    description:
      'Selesaikan relay dunia harian 5 pos (1 Mudah, 2 Sedang, dan 2 Sulit) di globe 3D tanpa label dan bersaing untuk total jarak terpendek.',
    badge: '5 POS · PERINGKAT',
    icon: 'globe',
    dailyKey: 'routeHop',
    feature: true,
    ctaKind: 'daily',
  },
  {
    id: 'globe-hunt',
    shortTitle: 'Berburu Globe',
    title: 'Berburu Globe Trivia',
    subtitle: 'Perjalanan trivia dunia di globe 3D',
    description:
      'Selesaikan 5 pos trivia dunia di globe 3D tanpa label dengan 3 kesempatan per pos, busur jarak penerbangan, dan hingga 5.000 poin.',
    badge: '5 POS · 5.000 POIN',
    icon: 'target',
    dailyKey: 'globeHunt',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'population-higher-lower',
    shortTitle: 'Lebih Tinggi/Rendah',
    title: 'Populasi: Lebih Tinggi atau Lebih Rendah',
    subtitle: 'Populasi negara lebih tinggi atau lebih rendah',
    description:
      'Setiap negara yang kamu klik menjadi ambang berikutnya. Naiki 5 langkah lebih tinggi atau lebih rendah untuk Peringkat Populasi Harian atau mainkan mode Tanpa Batas.',
    badge: 'HARIAN 5 · PERINGKAT',
    icon: 'barChart',
    dailyKey: 'popHl',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'city-guesser',
    shortTitle: 'Tebak Kota',
    title: 'Tebak Kota 3D',
    subtitle: 'Tebak peta 3D tanpa label',
    description:
      'Jatuhkan 5 pin buta di globe 3D tanpa label dan cetak hingga 5.000 poin berdasarkan akurasi kilometer bola bumi.',
    badge: '5 KOTA HARIAN',
    icon: 'mapPin',
    dailyKey: 'cityGuesser',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'country-outline-quiz',
    shortTitle: 'Kuis Bentuk',
    title: 'Kuis Bentuk Negara',
    subtitle: 'Kilat 3 detik + mode jarak tanpa batas',
    description:
      'Mainkan ingatan kilat 3 detik Harian 5 atau beralih ke mode Klasik Tanpa Batas dengan jarak km dan petunjuk kompas di globe 3D.',
    badge: 'KILAT + KLASIK',
    icon: 'shapes',
    dailyKey: 'outlineFlash',
    feature: false,
    ctaKind: 'daily',
  },
  {
    id: 'flag-map-quiz',
    shortTitle: 'Kuis Bendera',
    title: 'Kuis Peta Bendera 3D',
    subtitle: 'Tebak bendera di globe 3D',
    description:
      'Kenali bendera dari 189 negara berdaulat dan temukan letaknya di globe 3D tanpa label lewat Harian 5, Rangkaian, dan filter Kawasan.',
    badge: '189 BENDERA · TANPA BATAS',
    icon: 'flag',
    dailyKey: null,
    feature: false,
    ctaKind: 'unlimited',
  },
  {
    id: 'rare-picks',
    shortTitle: 'Pilihan Langka',
    title: 'Pilihan Langka',
    subtitle: 'Trivia negara langka yang dinilai pemain',
    description:
      'Selesaikan lima petunjuk negara dengan banyak jawaban valid di globe 3D dan raih bonus lebih besar untuk negara yang diabaikan pemain lain.',
    badge: 'BONUS · TANPA BATAS',
    icon: 'diamond',
    dailyKey: null,
    feature: false,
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
    'globe-hunt': 'Berburu Globe',
    'city-guesser': 'Tebak Kota',
    'country-outline-quiz': 'Kuis Bentuk',
    'population-higher-lower': 'Lebih Tinggi/Rendah',
    'flag-map-quiz': 'Kuis Bendera',
    'rare-picks': 'Pilihan Langka',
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
      aria-label="Mulai panduan tur mini game"
      title="Mulai panduan interaktif"
      class="gt-chip cursor-pointer bg-[#fffdf5] text-[#0b0b0b] transition-colors hover:bg-[#ffe600]">
      ${iconHtml('helpCircle', 'h-3.5 w-3.5', 2)}
      <span>Panduan</span>
    </button>
  `;

  if (isHub) {
    return `
      <nav aria-label="Mini Game Globe 3D" data-test="game-switcher-bar" class="relative z-20 w-full">
        <div class="mx-auto w-full max-w-6xl px-3 pt-4 pb-2 sm:px-4">
          <div class="flex flex-wrap items-center justify-between gap-2.5" data-test="game-switcher-inner">
            <div class="flex flex-wrap items-center gap-2">
              <span class="gt-chip gt-chip-voltage" data-test="hub-daily-badge">
                <span translate="no" class="notranslate">Harian #${dayNum} · ${count}/5</span>
              </span>
              <button type="button" data-gs-nav="collection" data-test="hub-collection-btn"
                class="gt-chip cursor-pointer bg-[#fffdf5] text-[#0b0b0b] transition-colors hover:bg-[#ffe600]">
                ${iconHtml('trophy', 'h-3.5 w-3.5', 2)}
                <span>${countriesCount}/199 Negara · ${kitCount}/12 Kit</span>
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

  const activeTitle = collectionActive ? 'Koleksi Penjelajah' : activeGame?.title ?? 'Mini Game';
  const activeIcon = collectionActive ? 'trophy' : activeGame?.icon ?? 'globe';

  return `
    <nav aria-label="Navigasi Mini Game Globe 3D" data-test="game-switcher-bar" class="relative z-20 w-full">
      <div class="mx-auto w-full max-w-6xl px-3 pt-4 pb-2 sm:px-4">
        <div class="flex flex-wrap items-center justify-between gap-2.5" data-test="game-switcher-inner">
          <div class="flex min-w-0 flex-wrap items-center gap-2.5">
            <button type="button" data-gs-nav="hub" data-test="game-bar-hub"
              aria-label="Kembali ke pilihan semua mini game"
              class="gt-chip cursor-pointer bg-[#fffdf5] font-semibold text-[#0b0b0b] transition-colors hover:bg-[#0b0b0b] hover:text-[#fffdf5]">
              ${iconHtml('arrowLeft', 'h-3.5 w-3.5 shrink-0', 2.2)}
              <span>Semua Game</span>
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
              title="${count} dari 5 game globe harian selesai hari ini"
              class="gt-chip cursor-pointer transition-colors ${count === 5 ? 'gt-chip-mint' : 'gt-chip-voltage'}">
              <span translate="no">${count}/5 Harian</span>
            </button>
            ${sfxBtn}
            ${tourBtn}
          </div>
        </div>
      </div>
    </nav>
  `;
}

export function renderHubView({ dailyProgress }) {
  const dateIso = todayIso();
  const dayNum = dayNumberFromIso(dateIso);

  return `
    <main class="flex-1">
      <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
        <div class="grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-test="games-hub-grid">
          ${GAMES_CATALOG.map((g) => {
            const isDone = g.dailyKey && dailyProgress?.completedMap?.[g.dailyKey];
            const footerLabel =
              g.ctaKind === 'daily'
                ? isDone
                  ? `Harian #${dayNum} selesai`
                  : `Harian #${dayNum}`
                : 'Mode tanpa batas';
            if (g.feature) {
              return `
                <button type="button" data-gs-nav="${g.id}" data-test="game-card-${g.id}"
                  class="gt-card-feature group md:col-span-2 lg:col-span-3 flex cursor-pointer flex-col justify-between gap-5 p-5 sm:p-6 text-left transition-colors md:flex-row md:items-center">
                  <div class="flex items-start gap-4">
                    <span class="gt-feature-icon h-12 w-12 shrink-0">
                      ${iconHtml(g.icon, 'h-5 w-5', 2)}
                    </span>
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="gt-chip gt-chip-voltage text-[11px]">${escapeHtml(g.badge)}</span>
                        ${isDone ? '<span class="gt-chip gt-chip-mint text-[11px]">Selesai hari ini</span>' : ''}
                      </div>
                      <h2 class="gt-display mt-2 text-3xl sm:text-4xl leading-none text-[#0b0b0b]">${escapeHtml(g.title)}</h2>
                      <p class="gt-prose mt-2 max-w-2xl text-sm leading-relaxed text-[#1d1d1d]">${escapeHtml(g.description)}</p>
                    </div>
                  </div>
                  <div class="flex shrink-0 items-center justify-between gap-3 border-t border-[#0b0b0b]/20 pt-3 md:flex-col md:items-end md:border-t-0 md:pt-0">
                    <span class="gt-mono text-xs font-semibold text-[#555249]">${escapeHtml(footerLabel)}</span>
                    <span class="gt-btn gt-btn-sm gt-card-play bg-[#0b0b0b] px-4 py-1.5 text-sm text-[#fffdf5]">
                      ${isDone ? 'Main lagi' : 'Main'}
                    </span>
                  </div>
                </button>
              `;
            }
            return `
              <button type="button" data-gs-nav="${g.id}" data-test="game-card-${g.id}"
                class="gt-card group flex cursor-pointer flex-col justify-between gap-4 bg-[#fffdf5] p-5 text-left transition-colors hover:border-[#0b0b0b]">
                <div class="flex flex-col gap-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="gt-feature-icon h-10 w-10">
                      ${iconHtml(g.icon, 'h-4.5 w-4.5', 2)}
                    </span>
                    <div class="flex flex-wrap items-center justify-end gap-1.5">
                      ${isDone ? '<span class="gt-chip gt-chip-mint text-[11px]">Selesai hari ini</span>' : `<span class="gt-chip bg-[#f4efe2] text-[11px]">${escapeHtml(g.badge)}</span>`}
                    </div>
                  </div>
                  <div>
                    <h2 class="gt-display text-2xl leading-tight text-[#0b0b0b]">${escapeHtml(g.title)}</h2>
                    <p class="gt-prose mt-1.5 text-sm leading-relaxed text-[#4a4843]">${escapeHtml(g.description)}</p>
                  </div>
                </div>
                <div class="flex w-full items-center justify-between border-t border-[#0b0b0b]/20 pt-3">
                  <span class="gt-mono text-xs font-medium text-[#555249]">${escapeHtml(footerLabel)}</span>
                  <span class="gt-btn gt-btn-sm gt-card-play bg-[#f4efe2] px-3 py-1 text-xs text-[#0b0b0b]">
                    Main
                  </span>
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
