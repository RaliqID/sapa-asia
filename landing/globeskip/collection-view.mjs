import { assetUrl, getLoadedData, todayIso } from './data-loader.mjs';
import {
  buildStampPreview,
  getCollectionSummary,
  getKitProgress,
  readCollectionState,
} from './collection.mjs';
import { GlobeCanvas } from './globe.mjs';
import { iconHtml } from './icons.mjs';
import { playTick } from './sfx.mjs';
import { escapeHtml, kindLabel, sourceLabel, subregionLabel } from './shell.mjs';
import { getLocale } from '../i18n.mjs';

const ASIA_REGIONS = ['All', 'Eastern Asia', 'South-Eastern Asia', 'Southern Asia', 'Central Asia', 'Western Asia'];

function regionLabel(region) {
  return region === 'All' ? 'Semua' : subregionLabel(region);
}

function countFeaturedKeepsakes(allCountries) {
  return allCountries.filter((c) => c.isFlagship).reduce((n, c) => n + c.keepsakes.length, 0);
}

const SPRITE_ANCHORS = {
  RUS: { fauna: { lat: 60.5, lon: 88 }, flora: { lat: 62.5, lon: 132 }, culture: { lat: 57, lon: 43 } },
  CHN: { fauna: { lat: 31.8, lon: 103.5 }, flora: { lat: 35.8, lon: 115.2 }, culture: { lat: 41.2, lon: 86.5 } },
  JPN: { fauna: { lat: 37.2, lon: 139.2 } },
  KOR: { fauna: { lat: 36.4, lon: 127.9 } },
  IND: { fauna: { lat: 23.8, lon: 79.8 }, flora: { lat: 14.5, lon: 77.2 } },
  KAZ: { fauna: { lat: 46.2, lon: 73.5 }, flora: { lat: 49, lon: 56.5 } },
  MNG: { fauna: { lat: 46.8, lon: 103.5 }, flora: { lat: 48.2, lon: 93 } },
  THA: { fauna: { lat: 15.8, lon: 101 } },
  VNM: { fauna: { lat: 15.2, lon: 108.2 } },
  IDN: { fauna: { lat: 0.4, lon: 114.2 }, flora: { lat: -1.4, lon: 101.6 }, culture: { lat: -7.6, lon: 110.8 } },
  PHL: { fauna: { lat: 16, lon: 121.2 } },
  TUR: { fauna: { lat: 39.2, lon: 35.2 } },
  IRN: { fauna: { lat: 32.8, lon: 54 } },
  SAU: { fauna: { lat: 23.4, lon: 46.2 }, flora: { lat: 26.2, lon: 39.6 } },
  GBR: { fauna: { lat: 54.4, lon: -2.4 } },
  FRA: { fauna: { lat: 46.8, lon: 2.3 } },
  ITA: { fauna: { lat: 42.8, lon: 12.6 } },
  GRC: { fauna: { lat: 39.2, lon: 22.4 } },
  DEU: { fauna: { lat: 51.1, lon: 10.4 } },
  ESP: { fauna: { lat: 40.1, lon: -4.1 } },
  NOR: { fauna: { lat: 66.2, lon: 14.2 } },
  ISL: { fauna: { lat: 64.9, lon: -18.6 } },
  EGY: { fauna: { lat: 26.8, lon: 30.8 } },
  KEN: { fauna: { lat: 0.4, lon: 37.9 } },
  ZAF: { fauna: { lat: -29.2, lon: 24.4 } },
  MDG: { fauna: { lat: -19.2, lon: 46.8 } },
  MAR: { fauna: { lat: 31.8, lon: -6.2 } },
  USA: { fauna: { lat: 39.8, lon: -102.5 }, flora: { lat: 37.6, lon: -119.5 }, culture: { lat: 40.6, lon: -74.2 } },
  CAN: { fauna: { lat: 56.8, lon: -108.5 }, flora: { lat: 46.5, lon: -76.5 }, culture: { lat: 62.5, lon: -92 } },
  MEX: { fauna: { lat: 23.5, lon: -102.5 } },
  CRI: { fauna: { lat: 9.8, lon: -84 } },
  CUB: { fauna: { lat: 21.6, lon: -79.4 } },
  BRA: { fauna: { lat: -10.5, lon: -53.2 }, flora: { lat: -4.5, lon: -61.8 }, culture: { lat: -22.8, lon: -43.2 } },
  PER: { fauna: { lat: -10.2, lon: -75.2 } },
  ARG: { fauna: { lat: -36.5, lon: -64.5 }, flora: { lat: -47.2, lon: -69.5 } },
  CHL: { fauna: { lat: -33.2, lon: -70.7 } },
  ECU: { fauna: { lat: -1.6, lon: -78.4 } },
  AUS: { fauna: { lat: -24.5, lon: 133.5 }, flora: { lat: -32.2, lon: 147.2 }, culture: { lat: -25.3, lon: 120.5 } },
  NZL: { fauna: { lat: -41.5, lon: 172.8 } },
};

const BIOME_TUFTS = [
  { id: 'jpn-sakura', countryId: 'JPN', lat: 35.8, lon: 138.6, style: 'sakura', phase: 0.4, scale: 1.05 },
  { id: 'chn-ginkgo', countryId: 'CHN', lat: 34.4, lon: 111.5, style: 'ginkgo', phase: 1.2, scale: 1.0 },
  { id: 'can-pine', countryId: 'CAN', lat: 54.5, lon: -115.2, style: 'pine', phase: 2.1, scale: 1.1 },
  { id: 'bra-palm', countryId: 'BRA', lat: -5.2, lon: -60.2, style: 'palm', phase: 0.9, scale: 1.15 },
  { id: 'ken-acacia', countryId: 'KEN', lat: -1.4, lon: 36.8, style: 'acacia', phase: 1.8, scale: 1.08 },
  { id: 'aus-euc', countryId: 'AUS', lat: -31.8, lon: 145.6, style: 'pine', phase: 2.6, scale: 0.95 },
  { id: 'mex-cactus', countryId: 'MEX', lat: 25.4, lon: -103.8, style: 'cactus', phase: 0.5, scale: 1.0 },
  { id: 'egy-palm', countryId: 'EGY', lat: 25.8, lon: 32.5, style: 'palm', phase: 1.5, scale: 0.95 },
  { id: 'nor-pine', countryId: 'NOR', lat: 63.2, lon: 10.6, style: 'pine', phase: 2.9, scale: 0.95 },
  { id: 'ind-palm', countryId: 'IND', lat: 12.6, lon: 77.2, style: 'palm', phase: 1.1, scale: 1.0 },
  { id: 'idn-palm', countryId: 'IDN', lat: -2.2, lon: 106.5, style: 'palm', phase: 2.4, scale: 1.05 },
  { id: 'usa-pine', countryId: 'USA', lat: 44.2, lon: -110.5, style: 'pine', phase: 0.7, scale: 1.0 },
  { id: 'mar-cactus', countryId: 'MAR', lat: 31.1, lon: -7.5, style: 'acacia', phase: 1.9, scale: 0.95 },
  { id: 'per-cactus', countryId: 'PER', lat: -13.2, lon: -72.8, style: 'cactus', phase: 2.2, scale: 0.95 },
];

export class CollectionView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.globeMode = 'my-planet';
    this.activeTab = 'countries';
    this.region = 'All';
    this.search = '';
    this.selectedCountryId = null;
    this.focusSeq = 0;
  }

  destroy() {
    this.globe?.destroy();
    this.globe = null;
    this.globeHost = null;
  }

  getCountryList() {
    const data = getLoadedData();
    if (!data) return [];
    const list = [];
    for (const c of data.countries) {
      const f = data.flagshipById.get(c.id);
      list.push({
        id: c.id,
        name: f?.name ?? c.name,
        code: (f?.code ?? c.code ?? c.id.slice(0, 2)).toUpperCase(),
        continent: f?.continent ?? c.continent ?? 'Asia',
        subregion: c.subregion ?? f?.subregion ?? '',
        lat: c.lat,
        lon: c.lon,
        isFlagship: Boolean(f),
        keepsakes: f?.keepsakes ?? [],
      });
    }
    list.sort((a, b) => Number(b.isFlagship) - Number(a.isFlagship) || a.name.localeCompare(b.name));
    return list;
  }

  buildGlobePayload(state, countries) {
    const data = getLoadedData();
    const fullBloom = this.globeMode === 'full-bloom';
    const highlightedCountries = {};
    const spriteMarkers = [];

    for (const c of countries) {
      const entry = state.countries[c.id];
      const unlocked = Boolean(entry) || fullBloom;
      if (this.selectedCountryId === c.id) {
        highlightedCountries[c.id] = 'accent';
      } else if (unlocked) {
        const count = entry?.unlockedKeepsakeIds?.length ?? 0;
        highlightedCountries[c.id] = count >= 3 ? 'correct' : 'visited';
      }

      if (c.isFlagship) {
        const anchors = SPRITE_ANCHORS[c.id] ?? {};
        c.keepsakes.forEach((ks, idx) => {
          const isUnlocked = fullBloom || entry?.unlockedKeepsakeIds?.includes(ks.id);
          if (!isUnlocked) return;
          const slotOffset = idx === 0 ? [0, 0] : idx === 1 ? [1.8, 2.4] : [-1.8, -2.4];
          const pos = anchors[ks.kind] ?? { lat: c.lat + slotOffset[0], lon: c.lon + slotOffset[1] };
          spriteMarkers.push({
            id: ks.id,
            countryId: c.id,
            lat: pos.lat,
            lon: pos.lon,
            spriteUrl: ks.spriteUrl,
            label: ks.name,
            unlocked: true,
          });
        });
      }
    }

    const botanicalTufts = BIOME_TUFTS.filter(
      (t) => fullBloom || Boolean(state.countries[t.countryId])
    );

    const sel = this.selectedCountryId ? data?.countryById.get(this.selectedCountryId) : null;
    return {
      theme: 'living',
      highlightedCountries,
      spriteMarkers,
      botanicalTufts,
      interactiveClick: true,
      focusTarget: sel
        ? { lat: sel.lat, lon: sel.lon, zoom: 1.9, seq: this.focusSeq }
        : null,
      heightClass: 'gs-map-frame gs-map-frame--compact h-[360px] sm:h-[440px]',
      ariaLabel: 'Peta Paspor Penjelajah Hidup',
      dataTest: 'collection-globe-canvas',
    };
  }

  render() {
    const data = getLoadedData();
    if (!data) return;
    const state = readCollectionState();
    const summary = getCollectionSummary(state);
    const kitList = getKitProgress(state);
    const allCountries = this.getCountryList();
    const filtered = allCountries.filter((c) => {
      if (this.region !== 'All' && c.subregion !== this.region) return false;
      if (this.search.trim()) {
        const q = this.search.trim().toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          c.keepsakes.some((k) => k.name.toLowerCase().includes(q))
        );
      }
      return true;
    });

    const selected = this.selectedCountryId
      ? allCountries.find((c) => c.id === this.selectedCountryId)
      : null;
    const selectedEntry = selected ? state.countries[selected.id] : null;
    const selectedStamp = selected ? buildStampPreview(selected.id, selected.code, selected.continent) : null;

    const totalCountries = allCountries.length;
    const totalKeepsakes = countFeaturedKeepsakes(allCountries);
    const pct = Math.round((summary.countriesUnlocked / Math.max(1, totalCountries)) * 100);

    // Keep globe canvas element alive across filter/tab re-renders when possible
    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) {
      this.destroy();
    }

    this.root.innerHTML = `
      <main class="flex-1">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-dashed border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5" data-test="collection-sync-guest-bar">
            <div class="flex items-center gap-2">
              <span class="gt-chip gt-chip-mint text-[10px]">SINKRONISASI PASPOR OFFLINE</span>
              <span class="gt-mono text-xs text-[#555249]">Disimpan secara privat di penyimpanan browser lokal untuk 7 minigame.</span>
            </div>
            <button type="button" data-gs-col-share="true" data-test="collection-share-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1 text-xs text-[#0b0b0b]">
              ${iconHtml('share2', 'h-3.5 w-3.5', 2)}
              <span class="gt-btn-label text-xs">Bagikan Paspor</span>
            </button>
          </div>

          <header class="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#0b0b0b]/20 pb-5">
            <div>
              <h1 class="gt-display text-4xl leading-none text-[#0b0b0b] sm:text-5xl">Koleksi Penjelajah</h1>
              <p class="gt-prose mt-2 max-w-2xl text-sm text-[#555249]">
                Setiap negara Asia yang kamu selesaikan atau kunjungi di 7 minigame Sapa Asia menerangi Paspor Penjelajah Hidupmu dan membuka ${totalKeepsakes} kenang-kenangan pixel-art serta 12 peningkatan kit penjelajah.
              </p>
            </div>
            <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div class="gt-card bg-[#fffdf5] px-3 py-2 text-center">
                <span class="gt-mono block text-[11px] text-[#7a776e]">Negara</span>
                <strong class="gt-display text-2xl text-[#0b0b0b]">${summary.countriesUnlocked}/${totalCountries}</strong>
              </div>
              <div class="gt-card bg-[#fffdf5] px-3 py-2 text-center">
                <span class="gt-mono block text-[11px] text-[#7a776e]">Kenang-kenangan</span>
                <strong class="gt-display text-2xl text-[#0b0b0b]">${summary.featuredKeepsakesUnlocked}/${totalKeepsakes}</strong>
              </div>
              <div class="gt-card bg-[#fffdf5] px-3 py-2 text-center">
                <span class="gt-mono block text-[11px] text-[#7a776e]">Item Kit</span>
                <strong class="gt-display text-2xl text-[#0b0b0b]">${summary.kitItemsUnlocked}/12</strong>
              </div>
              <div class="gt-card bg-[#fffdf5] px-3 py-2 text-center">
                <span class="gt-mono block text-[11px] text-[#7a776e]">Kawasan</span>
                <strong class="gt-display text-2xl text-[#0b0b0b]">${summary.regionsUnlocked}/5</strong>
              </div>
            </div>
          </header>

          <div class="mb-6 grid gap-5 lg:grid-cols-12">
            <div class="gt-card overflow-hidden bg-[#f4efe2] lg:col-span-7">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#0b0b0b]/20 bg-[#fffdf5] px-4 py-2.5">
                <div class="flex items-center gap-1.5">
                  <button type="button" data-gs-col-gmode="my-planet" data-test="globe-mode-my-planet"
                    class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-xs font-semibold ${this.globeMode === 'my-planet' ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b]' : 'border-[#0b0b0b]/30 bg-[#f4efe2] text-[#555249]'}">
                    Planetku (${summary.countriesUnlocked})
                  </button>
                  <button type="button" data-gs-col-gmode="full-bloom" data-test="globe-mode-full-bloom"
                    class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-xs font-semibold ${this.globeMode === 'full-bloom' ? 'border-[#0b0b0b] bg-[#10b25a] text-[#fffdf5]' : 'border-[#0b0b0b]/30 bg-[#f4efe2] text-[#555249]'}">
                    Pratinjau Asia Penuh
                  </button>
                </div>
                <div class="flex items-center gap-2">
                  <span class="gt-mono text-xs font-semibold text-[#555249]">${pct}% dijelajahi</span>
                  <div class="h-2.5 w-24 overflow-hidden rounded-full border border-[#0b0b0b]/30 bg-[#f4efe2]" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                    <div class="h-full bg-[#10b25a]" style="width:${pct}%"></div>
                  </div>
                </div>
              </div>
              <div id="gs-collection-globe-slot"></div>
            </div>

            <div class="gt-card flex flex-col justify-between gap-4 bg-[#fffdf5] p-4 sm:p-5 lg:col-span-5">
              ${
                selected
                  ? `
                    <div>
                      <div class="flex items-start justify-between gap-3 border-b border-[#0b0b0b]/20 pb-3">
                        <div class="flex items-center gap-3">
                          <div class="flex h-14 w-16 shrink-0 items-center justify-center rounded-[10px] border border-[#0b0b0b]/30 bg-[#f4efe2]">
                            ${
                              selectedStamp
                                ? `<svg viewBox="${selectedStamp.viewBox}" class="h-11 w-14">${selectedStamp.paths
                                    .map((d) => `<path d="${d}" fill="${selectedEntry ? '#eab354' : '#e8f0ec'}" stroke="#12261f" stroke-width="1.5"></path>`)
                                    .join('')}</svg>`
                                : iconHtml('globe', 'h-6 w-6')
                            }
                          </div>
                          <div>
                            <span class="gt-chip ${selectedEntry ? 'gt-chip-mint' : 'bg-[#f4efe2]'} text-[11px]">
                              ${selectedEntry ? 'Terbuka' : 'Terkunci'}
                            </span>
                            <h2 class="gt-display mt-1 text-3xl leading-none text-[#0b0b0b]">${escapeHtml(selected.name)}</h2>
                            <p class="gt-mono text-xs text-[#7a776e]">${escapeHtml(regionLabel(selected.subregion))} · ${selected.id}</p>
                          </div>
                        </div>
                        <button type="button" data-gs-col-select="" aria-label="Hapus negara terpilih" class="gt-icon-btn h-8 w-8">
                          ${iconHtml('x', 'h-4 w-4', 2)}
                        </button>
                      </div>

                      ${
                        selected.isFlagship
                          ? `<div class="mt-4 space-y-2.5">
                              <p class="gt-mono text-xs font-bold text-[#0b0b0b]">Kenang-kenangan Unggulan (${selected.keepsakes.filter((k) => selectedEntry?.unlockedKeepsakeIds?.includes(k.id)).length}/3)</p>
                              ${selected.keepsakes
                                .map((ks) => {
                                  const owned = selectedEntry?.unlockedKeepsakeIds?.includes(ks.id) || this.globeMode === 'full-bloom';
                                  return `
                                    <div class="flex items-center gap-3 rounded-[10px] border p-2.5 ${owned ? 'border-[#0b0b0b] bg-[#f4efe2]' : 'border-dashed border-[#0b0b0b]/40 bg-[#fffdf5] opacity-75'}">
                                      <img src="${assetUrl(ks.spriteUrl)}" alt="${escapeHtml(ks.name)}" width="40" height="40"
                                        class="gt-pixelated h-10 w-10 shrink-0 rounded-[8px] border border-[#0b0b0b] bg-[#fffdf5] object-contain p-0.5 ${owned ? '' : 'grayscale contrast-50 opacity-50'}" />
                                      <div class="min-w-0 flex-1">
                                        <div class="flex items-center gap-2">
                                          <strong class="gt-mono truncate text-xs text-[#0b0b0b]">${owned ? escapeHtml(ks.name) : 'Kenang-kenangan Misteri'}</strong>
                                          <span class="gt-chip text-[9px] bg-[#fffdf5]">${escapeHtml(kindLabel(ks.kind))}</span>
                                        </div>
                                        <p class="gt-prose mt-0.5 text-[11px] text-[#555249]">${owned ? escapeHtml(ks.flavor) : `Mainkan game yang menampilkan ${escapeHtml(selected.name)} untuk membuka.`}</p>
                                      </div>
                                    </div>`;
                                })
                                .join('')}
                            </div>`
                          : `<div class="mt-4 rounded-[10px] border border-dashed border-[#0b0b0b]/50 bg-[#f4efe2] p-3.5">
                              <p class="gt-mono text-xs font-bold text-[#0b0b0b]">Entri Paspor Stempel Atlas</p>
                              <p class="gt-prose mt-1 text-xs text-[#555249]">
                                ${
                                  selectedEntry
                                    ? `Terbuka pada ${escapeHtml(selectedEntry.firstUnlockedAt || todayIso())} (${selectedEntry.unlockCount} kunjungan lewat ${escapeHtml(selectedEntry.sources.map(sourceLabel).join(', '))}).`
                                    : `Selesaikan atau kunjungi ${escapeHtml(selected.name)} di salah satu dari 7 game untuk mencapnya di paspormu.`
                                }
                              </p>
                            </div>`
                      }
                    </div>
                  `
                  : `
                    <div>
                      <span class="gt-chip gt-chip-voltage mb-2 text-[10px]">PENEMUAN TERBARU</span>
                      <h2 class="gt-display text-3xl leading-none text-[#0b0b0b]">BUKU CATATAN PASPOR</h2>
                      <p class="gt-prose mt-1.5 text-xs text-[#555249]">Klik negara mana pun di peta atau di direktori stempel di bawah untuk melihat stempel siluet dan kenang-kenangan pixel-art-nya.</p>
                      <div class="mt-3 space-y-2">
                        ${
                          state.recentUnlocks.length > 0
                            ? state.recentUnlocks
                                .slice(0, 5)
                                .map(
                                  (u) => `
                                <div class="flex items-center gap-2.5 rounded-[10px] border border-[#0b0b0b]/25 bg-[#f4efe2] p-2">
                                  ${
                                    u.spriteUrl
                                      ? `<img src="${assetUrl(u.spriteUrl)}" alt="" width="32" height="32" class="gt-pixelated h-8 w-8 rounded-[6px] border border-[#0b0b0b] bg-[#fffdf5] object-contain p-0.5" />`
                                      : `<span class="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#0b0b0b] bg-[#ffe600]">${iconHtml('sparkles', 'h-4 w-4')}</span>`
                                  }
                                  <div class="min-w-0 flex-1">
                                    <p class="gt-mono truncate text-xs font-bold text-[#0b0b0b]">${escapeHtml(u.title)}</p>
                                    <p class="gt-prose truncate text-[11px] text-[#555249]">${escapeHtml(u.subtitle)}</p>
                                  </div>
                                </div>`
                                )
                                .join('')
                            : `<div class="rounded-[10px] border border-dashed border-[#0b0b0b]/40 bg-[#f4efe2] p-4 text-center">
                                <p class="gt-mono text-xs font-bold text-[#0b0b0b]">Belum ada stempel terbuka</p>
                                <p class="gt-prose mt-1 text-xs text-[#555249]">Selesaikan satu ronde di Lompat Rute, Berburu Trivia, Kuis Peta Bendera, atau minigame lain untuk mendapatkan stempel pertamamu!</p>
                              </div>`
                        }
                      </div>
                    </div>
                  `
              }
              <div class="flex flex-wrap gap-2 border-t border-dashed border-[#0b0b0b] pt-3">
                <button type="button" data-gs-nav="globeskip" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                  <span class="gt-btn-label text-xs">Mainkan Lompat Rute</span>
                </button>
                <button type="button" data-gs-nav="flag-map-quiz" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b]">
                  <span class="gt-btn-label text-xs">Mainkan Kuis Peta Bendera</span>
                </button>
              </div>
            </div>
          </div>

          <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[#0b0b0b] pb-3">
            <div class="flex flex-wrap gap-1.5">
              <button type="button" data-gs-col-tab="countries" class="gt-btn gt-btn-sm px-3 py-1.5 text-xs ${this.activeTab === 'countries' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#fffdf5] text-[#0b0b0b]'}">
                <span class="gt-btn-label text-xs">Negara &amp; Stempel (${totalCountries})</span>
              </button>
              <button type="button" data-gs-col-tab="kit" class="gt-btn gt-btn-sm px-3 py-1.5 text-xs ${this.activeTab === 'kit' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#fffdf5] text-[#0b0b0b]'}">
                <span class="gt-btn-label text-xs">Kit Penjelajah (${summary.kitItemsUnlocked}/12)</span>
              </button>
              <button type="button" data-gs-col-tab="keepsakes" class="gt-btn gt-btn-sm px-3 py-1.5 text-xs ${this.activeTab === 'keepsakes' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#fffdf5] text-[#0b0b0b]'}">
                <span class="gt-btn-label text-xs">${totalKeepsakes} Kenang-kenangan</span>
              </button>
            </div>
            <input type="search" value="${escapeHtml(this.search)}" placeholder="Cari negara atau kenang-kenangan..." data-test="collection-search-input"
              class="gt-mono w-full rounded-[10px] border border-[#0b0b0b] bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b] sm:w-64" />
          </div>

          ${this.renderTabBody({ filtered, state, kitList, allCountries })}
        </div>
      </main>
    `;

    // Re-attach or initialize GlobeCanvas
    const slot = this.root.querySelector('#gs-collection-globe-slot');
    const globePayload = this.buildGlobePayload(state, allCountries);
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(globePayload);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...globePayload,
        onClickGlobe: ({ country }) => {
          if (!country) return;
          playTick();
          this.selectedCountryId = country.id;
          this.focusSeq += 1;
          this.render();
        },
        onClickSprite: (sprite) => {
          const cid = typeof sprite === 'string' ? sprite : sprite?.countryId;
          if (!cid) return;
          playTick();
          this.selectedCountryId = cid;
          this.focusSeq += 1;
          this.render();
        },
      });
    }

    this.bindEvents(allCountries, state, summary);
  }

  renderTabBody({ filtered, state, kitList, allCountries }) {
    if (this.activeTab === 'kit') {
      return `
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          ${kitList
            .map(({ kit, value, currentTier, nextTier }) => {
              const tierLabel = currentTier > 0 ? kit.tiers[currentTier - 1].label : 'Terkunci';
              const target = nextTier ? nextTier.threshold : kit.tiers[2].threshold;
              const pct = Math.min(100, Math.round((value / Math.max(1, target)) * 100));
              return `
                <article class="gt-card flex flex-col justify-between gap-3 bg-[#fffdf5] p-4">
                  <div class="flex items-start gap-3">
                    <img src="${assetUrl(kit.spriteUrl)}" alt="${escapeHtml(kit.name)}" width="48" height="48"
                      class="gt-pixelated h-12 w-12 shrink-0 rounded-[10px] border border-[#0b0b0b] bg-[#f4efe2] object-contain p-1 ${currentTier > 0 ? '' : 'grayscale opacity-50'}" />
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="gt-chip ${currentTier > 0 ? 'gt-chip-voltage' : 'bg-[#f4efe2]'} text-[10px]">TINGKAT ${currentTier}/3 · ${escapeHtml(tierLabel)}</span>
                      </div>
                      <h3 class="gt-display mt-1 text-2xl leading-none text-[#0b0b0b]">${escapeHtml(kit.name)}</h3>
                      <p class="gt-prose mt-0.5 text-xs text-[#555249]">${escapeHtml(kit.tagline)}</p>
                    </div>
                  </div>
                  <div>
                    <div class="mb-1 flex items-center justify-between">
                      <span class="gt-mono text-[10px] text-[#555249]">${nextTier ? escapeHtml(nextTier.requirementText) : 'Tingkat 3 Dikuasai!'}</span>
                      <span class="gt-mono text-[10px] font-bold text-[#0b0b0b]">${value}/${target}</span>
                    </div>
                    <div class="h-2.5 w-full overflow-hidden rounded-full border border-[#0b0b0b] bg-[#f4efe2]">
                      <div class="h-full ${currentTier >= 3 ? 'bg-[#10b25a]' : 'bg-[#0b0b0b]'}" style="width:${pct}%"></div>
                    </div>
                  </div>
                </article>`;
            })
            .join('')}
        </div>`;
    }

    if (this.activeTab === 'keepsakes') {
      const flagships = allCountries.filter((c) => {
        if (!c.isFlagship) return false;
        if (this.region !== 'All' && c.subregion !== this.region) return false;
        if (this.search.trim()) {
          const q = this.search.trim().toLowerCase();
          return (
            c.name.toLowerCase().includes(q) ||
            c.keepsakes.some((k) => k.name.toLowerCase().includes(q))
          );
        }
        return true;
      });
      return `
        ${this.renderContinentBar()}
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          ${flagships
            .map((c) => {
              const entry = state.countries[c.id];
              const unlockedIds = entry?.unlockedKeepsakeIds ?? [];
              return `
                <article class="gt-card bg-[#fffdf5] p-4">
                  <div class="mb-3 flex items-center justify-between border-b border-dashed border-[#0b0b0b]/40 pb-2">
                    <div>
                      <h3 class="gt-display text-2xl leading-none text-[#0b0b0b]">${escapeHtml(c.name)}</h3>
                      <span class="gt-mono text-xs text-[#7a776e]">${escapeHtml(regionLabel(c.subregion))}</span>
                    </div>
                    <span class="gt-chip ${unlockedIds.length === 3 ? 'gt-chip-mint' : 'bg-[#f4efe2]'} text-[10px]">${unlockedIds.length}/3</span>
                  </div>
                  <div class="grid grid-cols-3 gap-2">
                    ${c.keepsakes
                      .map((ks) => {
                        const owned = unlockedIds.includes(ks.id) || this.globeMode === 'full-bloom';
                        return `
                          <button type="button" data-gs-col-select="${c.id}" class="flex cursor-pointer flex-col items-center gap-1 rounded-[8px] border p-1.5 text-center ${owned ? 'border-[#0b0b0b] bg-[#f4efe2]' : 'border-dashed border-[#0b0b0b]/30 bg-[#fffdf5] opacity-65'}">
                            <img src="${assetUrl(ks.spriteUrl)}" alt="${escapeHtml(ks.name)}" width="36" height="36" decoding="async"
                              class="gt-pixelated h-9 w-9 object-contain ${owned ? '' : 'grayscale contrast-50 opacity-50'}" />
                            <span class="gt-mono line-clamp-1 text-[9px] font-bold text-[#0b0b0b]">${owned ? escapeHtml(ks.name) : 'Terkunci'}</span>
                          </button>`;
                      })
                      .join('')}
                  </div>
                </article>`;
            })
            .join('')}
        </div>`;
    }

    return `
      ${this.renderContinentBar()}
      <div class="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        ${filtered
          .map((c) => {
            const entry = state.countries[c.id];
            const owned = Boolean(entry) || this.globeMode === 'full-bloom';
            const stamp = buildStampPreview(c.id, c.code, c.continent);
            const isSel = this.selectedCountryId === c.id;
            return `
              <button type="button" data-gs-col-select="${c.id}"
                class="gt-card flex cursor-pointer items-center gap-3 p-3 text-left transition-transform duration-100 hover:-translate-y-0.5 ${isSel ? 'border-[#12694d] bg-[#edf9f2]' : owned ? 'bg-[#fffdf5]' : 'bg-[#f4efe2]/70 opacity-85'}">
                <div class="flex h-11 w-14 shrink-0 items-center justify-center rounded-[8px] border border-[#0b0b0b] bg-[#f4efe2]">
                  ${
                    stamp
                      ? `<svg viewBox="${stamp.viewBox}" class="h-9 w-12">${stamp.paths
                          .map((d) => `<path d="${d}" fill="${owned ? '#eab354' : '#e8f0ec'}" stroke="#12261f" stroke-width="1.5"></path>`)
                          .join('')}</svg>`
                      : iconHtml('globe', 'h-5 w-5')
                  }
                </div>
                <div class="min-w-0 flex-1">
                  <p class="gt-mono truncate text-xs font-bold text-[#0b0b0b]">${escapeHtml(c.name)}</p>
                  <p class="gt-mono text-[11px] text-[#7a776e]">
                    ${c.isFlagship ? `Unggulan · ${entry?.unlockedKeepsakeIds?.length ?? 0}/3` : owned ? 'Tercap' : escapeHtml(regionLabel(c.subregion))}
                  </p>
                </div>
              </button>`;
          })
          .join('')}
      </div>`;
  }

  renderContinentBar() {
    return `
      <div class="mb-4 flex flex-wrap gap-1.5">
        ${ASIA_REGIONS.map(
          (region) => `
          <button type="button" data-gs-col-cont="${region}"
            class="gt-mono cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold ${this.region === region ? 'border-[#0b0b0b] bg-[#0b0b0b] text-[#fffdf5]' : 'border-[#0b0b0b]/30 bg-[#fffdf5] text-[#0b0b0b] hover:bg-[#ffe600]'}">
            ${escapeHtml(regionLabel(region))}
          </button>`
        ).join('')}
      </div>`;
  }

  bindEvents(allCountries, state, summary) {
    this.root.querySelectorAll('[data-gs-col-gmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTick();
        this.globeMode = btn.dataset.gsColGmode;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-col-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTick();
        this.activeTab = btn.dataset.gsColTab;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-col-cont]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTick();
        this.region = btn.dataset.gsColCont;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-col-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playTick();
        const id = btn.dataset.gsColSelect || null;
        this.selectedCountryId = id;
        if (id) this.focusSeq += 1;
        this.render();
      });
    });

    const searchInput = this.root.querySelector('[data-test="collection-search-input"]');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const pos = searchInput.selectionStart;
        this.search = searchInput.value;
        this.render();
        const nextInput = this.root.querySelector('[data-test="collection-search-input"]');
        if (nextInput) {
          nextInput.focus();
          try {
            nextInput.setSelectionRange(pos, pos);
          } catch {}
        }
      });
    }

    const shareBtn = this.root.querySelector('[data-test="collection-share-btn"]');
    shareBtn?.addEventListener('click', () => {
      playTick();
      const topSprites = Object.values(state.countries)
        .flatMap((c) => c.unlockedKeepsakeIds)
        .filter((id) => !id.startsWith('stamp:'))
        .slice(0, 3)
        .map((id) => `/images/collection/keepsakes/${id}.png`);
      const totalKeepsakes = countFeaturedKeepsakes(allCountries);
      const text =
        getLocale() === 'en'
          ? `Sapa Asia Explorer Collection\nCountries: ${summary.countriesUnlocked}/${allCountries.length} · Keepsakes: ${summary.featuredKeepsakesUnlocked}/${totalKeepsakes} · Kits: ${summary.kitItemsUnlocked}/12`
          : `Koleksi Penjelajah Sapa Asia\nNegara: ${summary.countriesUnlocked}/${allCountries.length} · Kenang-kenangan: ${summary.featuredKeepsakesUnlocked}/${totalKeepsakes} · Kit: ${summary.kitItemsUnlocked}/12`;
      this.openShare(
        {
          gameSlug: 'collection',
          gameLabel: 'Koleksi Penjelajah',
          editionLabel: 'PASPOR PENJELAJAH',
          eyebrow: 'REKOR PENJELAJAH ASIA',
          headline: `${summary.countriesUnlocked} NEGARA TERCAP`,
          scoreValue: `${summary.featuredKeepsakesUnlocked} / ${totalKeepsakes} KENANG-KENANGAN`,
          subline: `${summary.kitItemsUnlocked} dari 12 alat Kit Penjelajah terbuka di ${summary.regionsUnlocked} kawasan Asia.`,
          stats: [
            { label: 'Negara', value: `${summary.countriesUnlocked}/${allCountries.length}` },
            { label: 'Kenang-kenangan', value: `${summary.featuredKeepsakesUnlocked}/${totalKeepsakes}` },
            { label: 'Item Kit', value: `${summary.kitItemsUnlocked}/12` },
          ],
          spriteUrls: topSprites,
          stubBadge: 'STEMPEL PASPOR',
          celebrating: summary.countriesUnlocked > 0,
        },
        text
      );
    });
  }
}
