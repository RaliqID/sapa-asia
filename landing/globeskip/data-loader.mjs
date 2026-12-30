import { getLocale } from '../i18n.mjs';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
export const EPOCH_DATE_ISO = '2026-11-27';

let datasetPromise = null;
let cachedData = null;

export function assetUrl(canonicalOrPath) {
  if (!canonicalOrPath || typeof canonicalOrPath !== 'string') return '';
  const p = canonicalOrPath.trim();
  if (p.startsWith('/landing/globeskip/')) return p;
  if (p.startsWith('/images/collection/keepsakes/')) {
    return '/landing/globeskip/keepsakes/' + p.slice('/images/collection/keepsakes/'.length);
  }
  if (p.startsWith('/images/collection/kit/')) {
    return '/landing/globeskip/kit/' + p.slice('/images/collection/kit/'.length);
  }
  if (p.startsWith('/images/mascot/')) {
    return '/landing/globeskip/mascot/' + p.slice('/images/mascot/'.length);
  }
  if (p.startsWith('/images/flags/')) {
    return '/landing/globeskip/flags/' + p.slice('/images/flags/'.length);
  }
  if (p.startsWith('/sfx/')) {
    return '/landing/globeskip/sfx/' + p.slice('/sfx/'.length);
  }
  return p;
}

export function flagUrl(code) {
  return `/landing/globeskip/flags/${String(code || '').toLowerCase()}.svg`;
}

export function todayIso(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dayNumberFromIso(dateIso) {
  const epochMs = Date.parse(`${EPOCH_DATE_ISO}T00:00:00Z`);
  const diff = Math.floor((Date.parse(`${dateIso}T00:00:00Z`) - epochMs) / 864e5);
  return Number.isFinite(diff) ? Math.max(1, diff + 1) : 1;
}

export function dateIsoFromOffset(offsetDays) {
  return new Date(Date.parse(`${EPOCH_DATE_ISO}T00:00:00Z`) + 864e5 * offsetDays)
    .toISOString()
    .slice(0, 10);
}

export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x1000193);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

export function shuffleWithRng(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function haversineKm(a, b) {
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLat = (b.lat - a.lat) * DEG2RAD;
  const dLon = (b.lon - a.lon) * DEG2RAD;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const h = s1 * s1 + Math.cos(lat1) * Math.cos(lat2) * s2 * s2;
  return 12742 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function initialBearingDeg(a, b) {
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLon = (b.lon - a.lon) * DEG2RAD;
  const y = Math.sin(dLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;
}

const COMPASS_DIRS = ['NORTH', 'NORTHEAST', 'EAST', 'SOUTHEAST', 'SOUTH', 'SOUTHWEST', 'WEST', 'NORTHWEST'];
export const COMPASS_ARROWS = {
  NORTH: '↑',
  NORTHEAST: '↗',
  EAST: '→',
  SOUTHEAST: '↘',
  SOUTH: '↓',
  SOUTHWEST: '↙',
  WEST: '←',
  NORTHWEST: '↖',
  TARGET: '✓',
};

export function compassLabel(bearingDeg) {
  return COMPASS_DIRS[Math.round((((bearingDeg % 360) + 360) % 360) / 45) % 8] ?? 'NORTH';
}

const COMPASS_TEXT_LABELS = {
  NORTH: 'UTARA',
  NORTHEAST: 'TIMUR LAUT',
  EAST: 'TIMUR',
  SOUTHEAST: 'TENGGARA',
  SOUTH: 'SELATAN',
  SOUTHWEST: 'BARAT DAYA',
  WEST: 'BARAT',
  NORTHWEST: 'BARAT LAUT',
};

const COMPASS_TEXT_LABELS_EN = {
  NORTH: 'NORTH',
  NORTHEAST: 'NORTHEAST',
  EAST: 'EAST',
  SOUTHEAST: 'SOUTHEAST',
  SOUTH: 'SOUTH',
  SOUTHWEST: 'SOUTHWEST',
  WEST: 'WEST',
  NORTHWEST: 'NORTHWEST',
};

export function compassTextLabel(label) {
  const table = getLocale() === 'en' ? COMPASS_TEXT_LABELS_EN : COMPASS_TEXT_LABELS;
  return table[label] ?? label ?? '';
}

export function formatKm(km) {
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

export function pointInRing(lon10, lat10, ring) {
  let inside = false;
  const n = ring.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = ring[2 * i];
    const yi = ring[2 * i + 1];
    const xj = ring[2 * j];
    const yj = ring[2 * j + 1];
    if ((yi > lat10) !== (yj > lat10) && lon10 < ((xj - xi) * (lat10 - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export async function loadGlobeSkipData() {
  if (cachedData) return cachedData;
  if (datasetPromise) return datasetPromise;

  datasetPromise = Promise.all([
    fetch('/landing/globeskip/data/countries.json').then((r) => r.json()),
    fetch('/landing/globeskip/data/polygons.json').then((r) => r.json()),
    fetch('/landing/globeskip/data/cities.json').then((r) => r.json()),
    fetch('/landing/globeskip/data/collection.json').then((r) => r.json()),
    fetch('/landing/globeskip/data/outline.json').then((r) => r.json()),
    fetch('/landing/globeskip/globe-hunt-clues.json').then((r) => r.json()),
  ]).then(([countries, polygons, cities, collection, outline, globeHuntClues]) => {
    const asiaCountries = countries.filter((c) => c.continent === 'Asia');
    const asiaCountryIds = new Set(asiaCountries.map((c) => c.id));
    const asiaCodes = new Set(asiaCountries.map((c) => c.code.toUpperCase()));
    const asiaPolygons = polygons.filter((p) => p.continent === 'Asia');
    const asiaPolyIds = new Set(asiaPolygons.map((p) => p.id));
    const asiaFeatured = cities.featured.filter((c) => asiaCodes.has(c.code.toUpperCase()));
    const asiaWorld = cities.world.filter((row) => asiaCodes.has(String(row[2]).toUpperCase()));
    const asiaKeepsakes = collection.keepsakes.filter((f) => asiaCountryIds.has(f.countryId));
    const asiaOutlineAll = outline.all.filter((id) => asiaPolyIds.has(id) && asiaCountryIds.has(id));
    const asiaOutlinePool = outline.pool.filter((id) => asiaPolyIds.has(id) && asiaCountryIds.has(id));
    const asiaClues = globeHuntClues.filter((clue) => asiaCountryIds.has(clue.countryId));

    const countryById = new Map();
    const countryByCode = new Map();
    for (const c of asiaCountries) {
      countryById.set(c.id, c);
      if (c.code) countryByCode.set(c.code.toUpperCase(), c);
    }

    const polyById = new Map();
    const polyByCode = new Map();
    const polyLargestArea = new Map();
    for (const p of asiaPolygons) {
      polyById.set(p.id, p);
      const [minLon, maxLon, minLat, maxLat] = p.bbox;
      const area = (maxLon - minLon) * (maxLat - minLat);
      if (!polyByCode.has(p.code) || area > (polyLargestArea.get(p.code) ?? -1)) {
        polyByCode.set(p.code, p);
        polyLargestArea.set(p.code, area);
      }
    }

    const featuredCityById = {};
    for (const fc of asiaFeatured) {
      featuredCityById[fc.id] = fc;
    }

    const flagshipById = new Map();
    for (const f of asiaKeepsakes) {
      flagshipById.set(f.countryId, f);
    }

    const outlineAllById = new Map();
    for (const id of asiaOutlineAll) {
      const poly = polyById.get(id);
      if (poly) outlineAllById.set(id, poly);
    }

    cachedData = {
      countries: asiaCountries,
      countryById,
      countryByCode,
      polygons: asiaPolygons,
      polyById,
      polyByCode,
      featuredCities: asiaFeatured,
      worldCities: asiaWorld,
      scopes: cities.scopes,
      difficulty: cities.difficulty,
      citiesMeta: cities.meta,
      featuredCityById,
      keepsakeCountries: asiaKeepsakes,
      flagshipById,
      kitItems: collection.kit,
      outlineAll: asiaOutlineAll,
      outlinePool: asiaOutlinePool,
      outlineAllById,
      globeHuntClues: asiaClues,
    };
    return cachedData;
  });

  return datasetPromise;
}

export function getLoadedData() {
  return cachedData;
}

export function findPolygonAtCoord(lat, lon) {
  if (!cachedData) return null;
  const lon10 = 10 * lon;
  const lat10 = 10 * lat;
  let best = null;
  let bestArea = Infinity;
  for (const poly of cachedData.polygons) {
    const [minLon, maxLon, minLat, maxLat] = poly.bbox;
    if (lon < minLon || lon > maxLon || lat < minLat || lat > maxLat) continue;
    const area = (maxLon - minLon) * (maxLat - minLat);
    if (area >= bestArea) continue;
    for (const ring of poly.rings) {
      if (pointInRing(lon10, lat10, ring)) {
        best = poly;
        bestArea = area;
        break;
      }
    }
  }
  return best;
}

export function findCountryAtCoord(lat, lon) {
  const poly = findPolygonAtCoord(lat, lon);
  if (!poly || !cachedData) return null;
  return cachedData.countryById.get(poly.id) ?? cachedData.countryByCode.get(poly.code?.toUpperCase()) ?? poly;
}

export function nearestWorldOrFeaturedCity(coord, opts = {}) {
  if (!cachedData) return null;
  let best = null;
  let bestPref = null;
  const prefCode = opts.preferredCountryCode;
  const exclId = opts.excludeFeaturedId;

  for (const fc of cachedData.featuredCities) {
    if (exclId && fc.id === exclId) continue;
    const dist = haversineKm(coord, fc);
    if (!best || dist < best.distanceKm) {
      best = {
        name: fc.name,
        country: fc.country,
        code: fc.code,
        lat: fc.lat,
        lon: fc.lon,
        highlight: fc.highlight,
        distanceKm: dist,
        featuredId: fc.id,
      };
    }
    if (prefCode && fc.code === prefCode && (!bestPref || dist < bestPref.distanceKm)) {
      bestPref = {
        name: fc.name,
        country: fc.country,
        code: fc.code,
        lat: fc.lat,
        lon: fc.lon,
        highlight: fc.highlight,
        distanceKm: dist,
        featuredId: fc.id,
      };
    }
  }

  for (const wc of cachedData.worldCities) {
    const [name, country, code, lat10, lon10, popK, role] = wc;
    const lat = lat10 / 10;
    const lon = lon10 / 10;
    const dist = haversineKm(coord, { lat, lon });
    const isEn = getLocale() === 'en';
    const popTxt = isEn
      ? popK >= 1e3
        ? `${(popK / 1e3).toFixed(1)} million`
        : `${popK} thousand`
      : popK >= 1e3
      ? `${(popK / 1e3).toFixed(1)} juta`
      : `${popK} ribu`;
    const highlight = isEn
      ? role === 1
        ? `National capital of ${country} (pop. ~${popTxt}).`
        : role === 2
        ? `Regional hub in ${country} (pop. ~${popTxt}).`
        : `City of ~${popTxt} people in ${country}.`
      : role === 1
      ? `Ibu kota nasional ${country} (populasi ~${popTxt}).`
      : role === 2
      ? `Pusat kawasan di ${country} (populasi ~${popTxt}).`
      : `Kota berpenduduk ~${popTxt} jiwa di ${country}.`;

    if (!best || dist < best.distanceKm) {
      best = { name, country, code, lat, lon, highlight, distanceKm: dist, featuredId: null };
    }
    if (prefCode && code === prefCode && (!bestPref || dist < bestPref.distanceKm)) {
      bestPref = { name, country, code, lat, lon, highlight, distanceKm: dist, featuredId: null };
    }
  }

  return bestPref && bestPref.distanceKm <= 220 ? bestPref : best;
}

export function snapToLandOrCoast(lat, lon) {
  const coord = {
    lat: Math.max(-18, Math.min(62, Number(lat.toFixed(2)))),
    lon: Math.max(18, Math.min(154, Number(lon.toFixed(2)))),
  };
  const poly = findPolygonAtCoord(coord.lat, coord.lon);
  if (poly) return { onLand: true, country: poly, coord };
  const near = nearestWorldOrFeaturedCity(coord);
  if (near && near.distanceKm <= 55 && cachedData) {
    const match = cachedData.polygons.find((p) => p.code === near.code) ?? null;
    return { onLand: true, country: match, coord };
  }
  return { onLand: false, country: null, coord };
}

export function countriesCrossedAlongSegment(a, b) {
  const steps = Math.max(8, Math.min(64, Math.ceil(haversineKm(a, b) / 45)));
  let dLon = b.lon - a.lon;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  const out = [];
  let prevCode = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const lat = a.lat + (b.lat - a.lat) * t;
    let lon = a.lon + dLon * t;
    if (lon > 180) lon -= 360;
    if (lon < -180) lon += 360;
    const poly = findPolygonAtCoord(lat, lon);
    if (poly && poly.code !== prevCode) {
      out.push({ code: poly.code, name: poly.name });
      prevCode = poly.code;
    }
  }
  return out;
}
