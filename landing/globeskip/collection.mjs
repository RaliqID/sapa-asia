import { getLoadedData, haversineKm, todayIso, assetUrl } from './data-loader.mjs';
import { iconHtml } from './icons.mjs';
import { subregionLabel } from './shell.mjs';

const COLLECTION_KEY = 'globeskip:collection:v1';
const DEG2RAD = Math.PI / 180;

const SLOT_2_ODDS = { dailyChance: 0.5, randomChance: 0.15, dailyPity: 3, randomPity: 6 };
const SLOT_3_ODDS = { dailyChance: 0.25, randomChance: 0.08, dailyPity: 4, randomPity: 10 };

const VALID_SOURCES = new Set([
  'globeskip',
  'globe-hunt',
  'city-guesser',
  'sushi-master',
  'ppoppi',
  'flag-map-quiz',
  'congklak-challenge',
  'grandmate-chess',
]);

const DEFAULT_STATE = {
  version: 1,
  countries: {},
  stats: {
    gamesCompleted: 0,
    gamesPlayedByType: {
      globeskip: 0,
      'globe-hunt': 0,
      'city-guesser': 0,
      'sushi-master': 0,
      ppoppi: 0,
      'flag-map-quiz': 0,
      'congklak-challenge': 0,
      'grandmate-chess': 0,
    },
    routeHopArrivals: 0,
    routeHopBlindArrivals: 0,
    globeHuntSolved: 0,
    cityPinCloseHits: 0,
    cityPinBullseyes: 0,
    sushiServed: 0,
    ppoppiExtracted: 0,
    totalDistanceKm: 0,
  },
  seenKitTiers: {},
  recentUnlocks: [],
  processedEventKeys: [],
};

const listeners = new Set();
let toastSeq = 0;
let activeToast = null;
let toastTimer = null;
const toastListeners = new Set();

export function subscribeCollection(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function subscribeUnlockToast(fn) {
  toastListeners.add(fn);
  return () => toastListeners.delete(fn);
}

export function getActiveUnlockToast() {
  return activeToast;
}

export function dismissUnlockToast() {
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  activeToast = null;
  for (const fn of toastListeners) fn(null);
}

function showUnlockToast(notice) {
  if (!notice) return null;
  const enriched = { ...notice, seq: ++toastSeq };
  activeToast = enriched;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    activeToast = null;
    for (const fn of toastListeners) fn(null);
  }, 3200);
  for (const fn of toastListeners) fn(enriched);
  return enriched;
}

const ASIA_SUBREGIONS = new Set([
  'Eastern Asia',
  'South-Eastern Asia',
  'Southern Asia',
  'Central Asia',
  'Western Asia',
]);

function normalizeContinent(continent = '', subregion = '') {
  const valid = new Set(['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania']);
  if (valid.has(continent)) return continent;
  const s = subregion.toLowerCase();
  if (s.includes('africa')) return 'Africa';
  if (s.includes('asia')) return 'Asia';
  if (s.includes('europe')) return 'Europe';
  if (s.includes('south america')) return 'South America';
  if (s.includes('north america') || s.includes('central america') || s.includes('caribbean')) {
    return 'North America';
  }
  if (
    s.includes('oceania') ||
    s.includes('polynesia') ||
    s.includes('melanesia') ||
    s.includes('micronesia') ||
    s.includes('australia')
  ) {
    return 'Oceania';
  }
  return continent === 'Seven seas (open ocean)' ? 'Africa' : continent || 'World';
}

export function readCollectionState() {
  try {
    const raw = window.localStorage.getItem(COLLECTION_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_STATE);
    const countries = {};
    if (parsed.countries && typeof parsed.countries === 'object') {
      for (const [k, v] of Object.entries(parsed.countries)) {
        if (!v || typeof v !== 'object') continue;
        const cid =
          typeof v.countryId === 'string' && v.countryId.trim()
            ? v.countryId.trim().toUpperCase()
            : k.trim().toUpperCase();
        if (!cid) continue;
        countries[cid] = {
          countryId: cid,
          unlockedKeepsakeIds: Array.isArray(v.unlockedKeepsakeIds)
            ? v.unlockedKeepsakeIds.filter((x) => typeof x === 'string' && x.length > 0)
            : [],
          firstUnlockedAt: typeof v.firstUnlockedAt === 'string' ? v.firstUnlockedAt : '',
          lastUnlockedAt: typeof v.lastUnlockedAt === 'string' ? v.lastUnlockedAt : '',
          sources: Array.isArray(v.sources)
            ? v.sources.filter((x) => typeof x === 'string' && VALID_SOURCES.has(x))
            : [],
          unlockCount: Math.max(1, Number(v.unlockCount ?? 1) || 1),
          slotAttempts: Math.max(0, Math.floor(Number(v.slotAttempts ?? 0) || 0)),
          dailyUnlocked: typeof v.dailyUnlocked === 'boolean' ? v.dailyUnlocked : true,
        };
      }
    }
    const s = parsed.stats ?? {};
    const gp = s.gamesPlayedByType ?? {};
    return {
      version: 1,
      countries,
      stats: {
        gamesCompleted: Number(s.gamesCompleted ?? 0) || 0,
        gamesPlayedByType: {
          globeskip: Number(gp.globeskip ?? 0) || 0,
          'globe-hunt': Number(gp['globe-hunt'] ?? 0) || 0,
          'city-guesser': Number(gp['city-guesser'] ?? 0) || 0,
          'sushi-master': Number(gp['sushi-master'] ?? 0) || 0,
          ppoppi: Number(gp.ppoppi ?? 0) || 0,
          'flag-map-quiz': Number(gp['flag-map-quiz'] ?? 0) || 0,
          'congklak-challenge': Number(gp['congklak-challenge'] ?? 0) || 0,
          'grandmate-chess': Number(gp['grandmate-chess'] ?? 0) || 0,
        },
        routeHopArrivals: Number(s.routeHopArrivals ?? 0) || 0,
        routeHopBlindArrivals: Number(s.routeHopBlindArrivals ?? 0) || 0,
        globeHuntSolved: Number(s.globeHuntSolved ?? 0) || 0,
        cityPinCloseHits: Number(s.cityPinCloseHits ?? 0) || 0,
        cityPinBullseyes: Number(s.cityPinBullseyes ?? 0) || 0,
        sushiServed: Number(s.sushiServed ?? 0) || 0,
        ppoppiExtracted: Number(s.ppoppiExtracted ?? 0) || 0,
        totalDistanceKm: Number(s.totalDistanceKm ?? 0) || 0,
      },
      seenKitTiers:
        parsed.seenKitTiers && typeof parsed.seenKitTiers === 'object' ? parsed.seenKitTiers : {},
      recentUnlocks: Array.isArray(parsed.recentUnlocks) ? parsed.recentUnlocks : [],
      processedEventKeys: Array.isArray(parsed.processedEventKeys)
        ? parsed.processedEventKeys.filter((x) => typeof x === 'string')
        : [],
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function writeCollectionState(state) {
  try {
    window.localStorage.setItem(COLLECTION_KEY, JSON.stringify(state));
  } catch {}
  for (const fn of listeners) fn(state);
}

function getCountryMeta(countryId) {
  const data = getLoadedData();
  const c = data?.countryById.get(countryId);
  const f = data?.flagshipById.get(countryId);
  const p = data?.polyById.get(countryId);
  const subregion = c?.subregion ?? p?.subregion ?? '';
  const continent = normalizeContinent(f?.continent ?? c?.continent ?? p?.continent ?? 'World', subregion);
  return {
    countryId,
    name: f?.name ?? c?.name ?? p?.name ?? countryId,
    code: f?.code ?? c?.code ?? p?.code ?? countryId.slice(0, 2),
    continent,
    subregion,
  };
}

function computeDailyStats(state) {
  const data = getLoadedData();
  const dailyEntries = Object.values(state.countries).filter((e) => e.dailyUnlocked !== false);
  const regions = new Set();
  let keepsakesUnlocked = 0;
  let countriesMastered = 0;

  for (const entry of dailyEntries) {
    const meta = getCountryMeta(entry.countryId);
    if (ASIA_SUBREGIONS.has(meta.subregion)) regions.add(meta.subregion);
    keepsakesUnlocked += entry.unlockedKeepsakeIds.length;
    const flagship = data?.flagshipById.get(entry.countryId);
    if (flagship) {
      const count = flagship.keepsakes.filter((k) => entry.unlockedKeepsakeIds.includes(k.id)).length;
      if (count >= 3) countriesMastered += 1;
    }
  }
  const distinctGamesCompleted = Object.values(state.stats.gamesPlayedByType).filter((n) => n > 0).length;
  return {
    countriesUnlocked: dailyEntries.length,
    regionsUnlocked: regions.size,
    keepsakesUnlocked,
    countriesMastered,
    distinctGamesCompleted,
  };
}

function metricValue(stats, daily, key) {
  switch (key) {
    case 'gamesCompleted':
      return stats.gamesCompleted;
    case 'routeHopArrivals':
      return stats.routeHopArrivals;
    case 'cityPinCloseHits':
      return stats.cityPinCloseHits;
    case 'sushiServed':
      return stats.sushiServed;
    case 'ppoppiExtracted':
      return stats.ppoppiExtracted;
    case 'globeHuntSolved':
      return stats.globeHuntSolved;
    case 'totalDistanceKm':
      return stats.totalDistanceKm;
    case 'countriesUnlocked':
      return daily.countriesUnlocked;
    case 'regionsUnlocked':
      return daily.regionsUnlocked;
    case 'keepsakesUnlocked':
      return daily.keepsakesUnlocked;
    case 'countriesMastered':
      return daily.countriesMastered;
    case 'distinctGamesCompleted':
      return daily.distinctGamesCompleted;
    default:
      return 0;
  }
}

export function getKitProgress(state = readCollectionState()) {
  const data = getLoadedData();
  if (!data) return [];
  const daily = computeDailyStats(state);
  return data.kitItems.map((kit) => {
    const value = metricValue(state.stats, daily, kit.metricKey);
    let currentTier = 0;
    if (value >= kit.tiers[2].threshold) currentTier = 3;
    else if (value >= kit.tiers[1].threshold) currentTier = 2;
    else if (value >= kit.tiers[0].threshold) currentTier = 1;
    const next = currentTier < 3 ? kit.tiers[currentTier] : null;
    return {
      kit,
      value,
      currentTier,
      nextTier: next
        ? {
            tier: next.tier,
            label: next.label,
            threshold: next.threshold,
            remaining: Math.max(0, next.threshold - value),
            requirementText: next.requirementText,
          }
        : null,
    };
  });
}

export function getCollectionSummary(state = readCollectionState()) {
  const data = getLoadedData();
  const entries = Object.values(state.countries);
  const regions = new Set();
  let keepsakesUnlocked = 0;
  let featuredKeepsakesUnlocked = 0;
  let countriesMastered = 0;

  for (const entry of entries) {
    const meta = getCountryMeta(entry.countryId);
    if (ASIA_SUBREGIONS.has(meta.subregion)) regions.add(meta.subregion);
    keepsakesUnlocked += entry.unlockedKeepsakeIds.length;
    const flagship = data?.flagshipById.get(entry.countryId);
    if (flagship) {
      const count = flagship.keepsakes.filter((k) => entry.unlockedKeepsakeIds.includes(k.id)).length;
      featuredKeepsakesUnlocked += count;
      if (count >= 3) countriesMastered += 1;
    }
  }

  const daily = computeDailyStats(state);
  let kitItemsUnlocked = 0;
  for (const kit of data?.kitItems ?? []) {
    if (metricValue(state.stats, daily, kit.metricKey) >= kit.tiers[0].threshold) {
      kitItemsUnlocked += 1;
    }
  }

  return {
    countriesUnlocked: entries.length,
    regionsUnlocked: regions.size,
    keepsakesUnlocked,
    featuredKeepsakesUnlocked,
    countriesMastered,
    distinctGamesCompleted: daily.distinctGamesCompleted,
    kitItemsUnlocked,
  };
}

function ringBounds(ring) {
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  let signed = 0;
  const n = ring.length / 2;
  for (let i = 0; i < n; i++) {
    const x = ring[2 * i] / 10;
    const y = ring[2 * i + 1] / 10;
    if (x < minLon) minLon = x;
    if (x > maxLon) maxLon = x;
    if (y < minLat) minLat = y;
    if (y > maxLat) maxLat = y;
    const j = (i + 1) % n;
    signed += x * (ring[2 * j + 1] / 10) - (ring[2 * j] / 10) * y;
  }
  return {
    minLon,
    maxLon,
    minLat,
    maxLat,
    centerLat: (minLat + maxLat) / 2,
    centerLon: (minLon + maxLon) / 2,
    area: Math.abs(signed) / 2,
  };
}

export function buildStampPreview(countryId, code, continent) {
  const data = getLoadedData();
  const poly = data?.polyById.get(String(countryId).toUpperCase());
  if (!poly || !poly.rings?.length) return null;
  const parts = poly.rings.map((ring) => ({ ring, meta: ringBounds(ring) }));
  parts.sort((a, b) => b.meta.area - a.meta.area);
  const main = parts[0];
  const radius = Math.max(
    1400,
    Math.min(
      4200,
      1.15 * haversineKm({ lat: main.meta.minLat, lon: main.meta.minLon }, { lat: main.meta.maxLat, lon: main.meta.maxLon })
    )
  );
  const near = parts.filter(
    ({ meta }) =>
      !(meta.maxLon - meta.minLon > 180 || Math.abs(meta.centerLon - main.meta.centerLon) > 180) &&
      haversineKm(
        { lat: main.meta.centerLat, lon: main.meta.centerLon },
        { lat: meta.centerLat, lon: meta.centerLon }
      ) <= radius
  );
  const kept = near.length > 0 ? near : [main];
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (const { meta } of kept) {
    if (meta.minLon < minLon) minLon = meta.minLon;
    if (meta.maxLon > maxLon) maxLon = meta.maxLon;
    if (meta.minLat < minLat) minLat = meta.minLat;
    if (meta.maxLat > maxLat) maxLat = meta.maxLat;
  }
  const cosLat = Math.max(0.28, Math.cos(((minLat + maxLat) / 2) * DEG2RAD));
  const w = Math.max(0.15, (maxLon - minLon) * cosLat);
  const h = Math.max(0.15, maxLat - minLat);
  const scale = Math.min(76 / w, 52 / h);
  const ox = 10 + (76 - w * scale) / 2;
  const oy = 10 + (52 - h * scale) / 2;
  const paths = kept.map(({ ring }) => {
    const cmds = [];
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const px = ox + (ring[2 * i] / 10 - minLon) * cosLat * scale;
      const py = oy + (maxLat - ring[2 * i + 1] / 10) * scale;
      cmds.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
    }
    return `${cmds.join(' ')} Z`;
  });
  return { code, continent, viewBox: '0 0 96 72', paths };
}

export function recordCollectionReward(event) {
  const data = getLoadedData();
  if (!data) return { unlockedCountry: false, notice: null };
  const state = readCollectionState();
  const dateIso = todayIso();

  if (event.eventKey && state.processedEventKeys.includes(event.eventKey)) {
    return { unlockedCountry: false, newKeepsake: null, newKitUpgrades: [], notice: null };
  }

  const isDaily = event.isDaily ?? true;
  const delta = event.statDelta ?? {};
  const gp = state.stats.gamesPlayedByType;

  const nextStats = isDaily
    ? {
        gamesCompleted: state.stats.gamesCompleted + (event.completedRun ? 1 : 0),
        gamesPlayedByType: {
          ...gp,
          [event.source]: (gp[event.source] ?? 0) + (event.completedRun ? 1 : 0),
        },
        routeHopArrivals: state.stats.routeHopArrivals + (delta.routeHopArrivals ?? 0),
        routeHopBlindArrivals: state.stats.routeHopBlindArrivals + (delta.routeHopBlindArrivals ?? 0),
        globeHuntSolved: state.stats.globeHuntSolved + (delta.globeHuntSolved ?? 0),
        cityPinCloseHits: state.stats.cityPinCloseHits + (delta.cityPinCloseHits ?? 0),
        cityPinBullseyes: state.stats.cityPinBullseyes + (delta.cityPinBullseyes ?? 0),
        sushiServed: state.stats.sushiServed + (delta.sushiServed ?? 0),
        ppoppiExtracted: state.stats.ppoppiExtracted + (delta.ppoppiExtracted ?? 0),
        totalDistanceKm: state.stats.totalDistanceKm + Math.max(0, Math.round(delta.totalDistanceKm ?? 0)),
      }
    : state.stats;

  let nextCountries = state.countries;
  let unlockedCountry = false;
  let newKeepsake = null;
  let newStampId = null;
  const newUnlocks = [];

  if (event.countryId) {
    const cid = event.countryId.toUpperCase();
    const prev = state.countries[cid];
    const flagship = data.flagshipById.get(cid);
    const prevIds = prev?.unlockedKeepsakeIds ?? [];
    const nextIds = [...prevIds];
    const prevPity = prev?.slotAttempts ?? 0;
    let nextPity = prevPity;

    if (flagship) {
      const nextKeepsake = flagship.keepsakes.find((k) => !prevIds.includes(k.id));
      if (nextKeepsake) {
        let shouldUnlock = false;
        if (nextKeepsake.slot === 1) {
          shouldUnlock = true;
        } else {
          const rules = nextKeepsake.slot === 2 ? SLOT_2_ODDS : SLOT_3_ODDS;
          const chance = isDaily ? rules.dailyChance : rules.randomChance;
          const pityLimit = isDaily ? rules.dailyPity : rules.randomPity;
          const attempt = prevPity + 1;
          if (attempt >= pityLimit || Math.random() < chance) {
            shouldUnlock = true;
          } else {
            nextPity = attempt;
          }
        }
        if (shouldUnlock) {
          nextIds.push(nextKeepsake.id);
          nextPity = 0;
          newKeepsake = nextKeepsake;
          newUnlocks.push({
            id: `${dateIso}:${nextKeepsake.id}`,
            kind: 'keepsake',
            title: nextKeepsake.name,
            subtitle: `${flagship.name} · ${nextIds.length}/3`,
            spriteUrl: nextKeepsake.spriteUrl,
            countryId: cid,
            source: event.source,
            dateIso,
          });
        }
      }
    } else {
      const stampId = `stamp:${cid}`;
      if (!prevIds.includes(stampId)) {
        nextIds.push(stampId);
        newStampId = cid;
        const meta = getCountryMeta(cid);
        newUnlocks.push({
          id: `${dateIso}:${stampId}`,
          kind: 'stamp',
          title: `${meta.name} Stempel Atlas`,
          subtitle: `${subregionLabel(meta.subregion)} · Negara Baru`,
          countryId: cid,
          source: event.source,
          dateIso,
        });
      }
    }

    if (!prev) unlockedCountry = true;
    const dailyUnlocked = Boolean(prev?.dailyUnlocked) || isDaily;
    if (!prev || newKeepsake || newStampId || nextPity !== prevPity || isDaily) {
      const sources = prev?.sources.includes(event.source)
        ? prev.sources
        : [...(prev?.sources ?? []), event.source];
      nextCountries = {
        ...state.countries,
        [cid]: {
          countryId: cid,
          unlockedKeepsakeIds: nextIds,
          firstUnlockedAt: prev?.firstUnlockedAt || dateIso,
          lastUnlockedAt: dateIso,
          sources,
          unlockCount: (prev?.unlockCount ?? 0) + 1,
          slotAttempts: nextPity,
          dailyUnlocked,
        },
      };
    }
  }

  if (!isDaily && nextCountries === state.countries && !newKeepsake && !newStampId) {
    return { unlockedCountry: false, newKeepsake: null, newKitUpgrades: [], notice: null };
  }

  const processedEventKeys = event.eventKey
    ? [...state.processedEventKeys, event.eventKey].slice(-160)
    : state.processedEventKeys;

  const midState = {
    version: 1,
    countries: nextCountries,
    stats: nextStats,
    seenKitTiers: state.seenKitTiers,
    recentUnlocks: state.recentUnlocks,
    processedEventKeys,
  };

  const nextSeenKit = { ...state.seenKitTiers };
  const kitUpgrades = [];
  if (isDaily) {
    for (const kp of getKitProgress(midState)) {
      const prevTier = state.seenKitTiers[kp.kit.id] ?? 0;
      if (kp.currentTier > prevTier) {
        nextSeenKit[kp.kit.id] = kp.currentTier;
        kitUpgrades.push({ kit: kp.kit, tier: kp.currentTier });
        const tierObj = kp.kit.tiers[kp.currentTier - 1];
        newUnlocks.push({
          id: `${dateIso}:kit:${kp.kit.id}:t${kp.currentTier}`,
          kind: 'kit',
          title: kp.kit.name,
          subtitle: `Tingkat Kit Harian ${kp.currentTier} · ${tierObj.label}`,
          spriteUrl: kp.kit.spriteUrl,
          kitId: kp.kit.id,
          tier: kp.currentTier,
          source: event.source,
          dateIso,
        });
      }
    }
  }

  const finalState = {
    ...midState,
    seenKitTiers: nextSeenKit,
    recentUnlocks:
      newUnlocks.length > 0 ? [...newUnlocks, ...state.recentUnlocks].slice(0, 20) : state.recentUnlocks,
  };
  writeCollectionState(finalState);

  let notice = null;
  if (newKeepsake) {
    const flagship = data.flagshipById.get(newKeepsake.countryId);
    const unlockedCount = finalState.countries[newKeepsake.countryId]?.unlockedKeepsakeIds.length ?? 1;
    notice = {
      kind: 'keepsake',
      title: newKeepsake.name,
      subtitle: `${flagship?.name ?? newKeepsake.countryId} (${unlockedCount}/3) · ${newKeepsake.subtitle}`,
      badge:
        unlockedCount === 3
          ? 'NEGARA DIKUASAI'
          : unlockedCount === 2
          ? 'KENANG-KENANGAN LANGKA'
          : 'KENANG-KENANGAN BARU',
      spriteUrl: newKeepsake.spriteUrl,
      countryId: newKeepsake.countryId,
      glyph: newKeepsake.glyph,
    };
  } else if (kitUpgrades.length > 0) {
    const up = kitUpgrades[0];
    const tObj = up.kit.tiers[up.tier - 1];
    notice = {
      kind: 'kit',
      title: up.kit.name,
      subtitle: `Tingkat ${up.tier} (${tObj.label}) · ${up.kit.tagline}`,
      badge: up.tier === 1 ? 'ITEM KIT BARU' : `TINGKAT KIT ${up.tier}`,
      spriteUrl: up.kit.spriteUrl,
      kitId: up.kit.id,
    };
  } else if (newStampId) {
    const meta = getCountryMeta(newStampId);
    notice = {
      kind: 'stamp',
      title: `${meta.name} Stempel Atlas`,
      subtitle: `${subregionLabel(meta.subregion)} · Ditambahkan ke Paspor 3Dmu`,
      badge: 'STEMPEL NEGARA BARU',
      countryId: newStampId,
      stampPreview: buildStampPreview(newStampId, meta.code, meta.continent),
    };
  }

  const shownNotice = notice ? showUnlockToast(notice) : null;
  return {
    unlockedCountry,
    newKeepsake,
    newKitUpgrades: kitUpgrades,
    notice: shownNotice,
  };
}

export function renderUnlockToastHtml(notice) {
  if (!notice) return '';
  let thumbHtml = '';
  if (notice.spriteUrl) {
    thumbHtml = `<img src="${assetUrl(notice.spriteUrl)}" alt="" width="40" height="40" class="gt-pixelated h-10 w-10 object-contain" />`;
  } else if (notice.stampPreview) {
    const paths = notice.stampPreview.paths
      .map((d) => `<path d="${d}" fill="#ffe600" stroke="#0b0b0b" stroke-width="1.5"></path>`)
      .join('');
    thumbHtml = `<svg viewBox="${notice.stampPreview.viewBox}" class="h-10 w-11">${paths}</svg>`;
  } else {
    thumbHtml = iconHtml('sparkles', 'h-5 w-5 text-[#0b0b0b]');
  }

  return `<div data-test="collection-unlock-toast" role="status" aria-live="polite" class="gt-anim-pop gt-card pointer-events-auto fixed bottom-4 right-4 z-50 flex max-w-[340px] items-center gap-3 bg-[#fffdf5] p-3">
    <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#0b0b0b]/25 bg-[#f4efe2]">
      ${thumbHtml}
    </div>
    <div class="min-w-0 flex-1">
      <div class="flex items-center justify-between gap-2">
        <span class="gt-chip gt-chip-voltage px-1.5 py-0.5 text-[9px]">${notice.badge}</span>
        <button type="button" data-gs-action="dismiss-toast" aria-label="Tutup notifikasi" class="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[#7a776e] hover:bg-[#f4efe2] hover:text-[#0b0b0b]">
          ${iconHtml('x', 'h-3 w-3', 2.2)}
        </button>
      </div>
      <p class="gt-display mt-1 truncate text-xl leading-none text-[#0b0b0b]">${notice.title}</p>
      <p class="gt-prose mt-0.5 truncate text-[11px] text-[#555249]">${notice.subtitle}</p>
      <button type="button" data-gs-nav="collection" class="gt-mono mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#0b0b0b] underline underline-offset-2 hover:text-[#12694d]">
        Buka Paspor
      </button>
    </div>
  </div>`;
}
