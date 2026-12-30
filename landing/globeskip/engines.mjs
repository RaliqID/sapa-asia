import {
  COMPASS_ARROWS,
  compassLabel,
  countriesCrossedAlongSegment,
  dateIsoFromOffset,
  dayNumberFromIso,
  findCountryAtCoord,
  findPolygonAtCoord,
  fnv1a,
  formatKm,
  getLoadedData,
  haversineKm,
  initialBearingDeg,
  mulberry32,
  nearestWorldOrFeaturedCity,
  normalizeText,
  pointInRing,
  shuffleWithRng,
  snapToLandOrCoast,
} from './data-loader.mjs';
import { continentLabel, subregionLabel } from './shell.mjs';
import { getLocale } from '../i18n.mjs';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const NO_FLAG_TERRITORY_IDS = new Set([
  'PRI', 'CUW', 'ABW', 'BMU', 'GRL', 'FRO', 'NCL', 'PYF', 'GUM',
]);

// ---------------------------------------------------------------------------
// 1. ROUTE HOP ENGINE (5-stop Asia relay)
// ---------------------------------------------------------------------------

export const HOP_DIFFICULTIES = ['easy', 'medium', 'medium', 'hard', 'hard'];
export const JOURNEY_LEGS_COUNT = HOP_DIFFICULTIES.length;

const JOURNEY_RULES = [
  { difficulty: 'easy', minDirectKm: 1050, maxDirectKm: 2000, safeHopKm: 560, maxBfsSteps: 6, maxDetourRatio: 1.45 },
  { difficulty: 'medium', minDirectKm: 1800, maxDirectKm: 3500, safeHopKm: 920, maxBfsSteps: 6, maxDetourRatio: 1.45 },
  { difficulty: 'medium', minDirectKm: 2000, maxDirectKm: 3800, safeHopKm: 950, maxBfsSteps: 6, maxDetourRatio: 1.45 },
  { difficulty: 'hard', minDirectKm: 3500, maxDirectKm: 6500, safeHopKm: 1500, maxBfsSteps: 8, maxDetourRatio: 1.55 },
  { difficulty: 'hard', minDirectKm: 4000, maxDirectKm: 8000, safeHopKm: 1700, maxBfsSteps: 8, maxDetourRatio: 1.55 },
];

const FALLBACK_CITY_IDS = ['istanbul', 'riyadh', 'delhi', 'bangkok', 'beijing', 'tokyo'];

let cachedGraph = null;
const anchorJourneyCache = new Map();
const blockJourneyCache = new Map();

function getGraph() {
  if (cachedGraph) return cachedGraph;
  const data = getLoadedData();
  if (!data) return null;
  const nodes = data.featuredCities.map((c) => ({ id: c.id, lat: c.lat, lon: c.lon }));
  const indexById = new Map();
  for (let i = 0; i < nodes.length; i++) indexById.set(nodes[i].id, i);

  const probes = [[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]];
  for (let i = 0; i < data.worldCities.length; i++) {
    const wc = data.worldCities[i];
    const lat = wc[3] / 10;
    const lon = wc[4] / 10;
    let ok = false;
    for (const [dLat, dLon] of probes) {
      const pLat = lat + dLat;
      const pLon = lon + dLon;
      const poly = findPolygonAtCoord(pLat, pLon);
      if (!poly) continue;
      const lon10 = 10 * pLon;
      const lat10 = 10 * pLat;
      for (const ring of poly.rings) {
        if (!pointInRing(lon10, lat10, ring)) continue;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (let k = 0; k < ring.length; k += 2) {
          const x = ring[k] / 10;
          const y = ring[k + 1] / 10;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
        if ((maxX - minX) * (maxY - minY) >= 0.25) {
          ok = true;
          break;
        }
      }
      if (ok) break;
    }
    if (ok) {
      const id = `wp:${i}`;
      indexById.set(id, nodes.length);
      nodes.push({ id, lat, lon });
    }
  }

  cachedGraph = { nodes, indexById, adjacencyByHopKm: new Map() };
  return cachedGraph;
}

function getAdjacency(hopKm) {
  const graph = getGraph();
  if (!graph) return [];
  const key = Math.round(hopKm);
  const hit = graph.adjacencyByHopKm.get(key);
  if (hit) return hit;

  const { nodes } = graph;
  const n = nodes.length;
  const maxDLat = key / 110 + 0.5;
  const adj = Array.from({ length: n }, () => []);
  const dists = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    const a = nodes[i];
    for (let j = i + 1; j < n; j++) {
      const b = nodes[j];
      if (Math.abs(a.lat - b.lat) > maxDLat) continue;
      const d = haversineKm(a, b);
      if (d <= key) {
        adj[i].push(j);
        dists[i].push(d);
        adj[j].push(i);
        dists[j].push(d);
      }
    }
  }
  const built = adj.map((neighbors, idx) => ({
    neighbors: Int32Array.from(neighbors),
    dists: Float32Array.from(dists[idx]),
  }));
  graph.adjacencyByHopKm.set(key, built);
  return built;
}

function bfsReachable(fromCity, toCity, hopKm, maxSteps, maxDetourRatio = Infinity) {
  const directKm = haversineKm(fromCity, toCity);
  if (directKm <= hopKm) return true;
  const graph = getGraph();
  if (!graph) return false;
  const startIdx = graph.indexById.get(fromCity.id);
  const targetIdx = graph.indexById.get(toCity.id);
  if (startIdx === undefined || targetIdx === undefined) return false;
  const adj = getAdjacency(hopKm);
  const n = graph.nodes.length;
  const depth = new Int16Array(n).fill(-1);
  const pathDist = new Float64Array(n).fill(Infinity);
  depth[startIdx] = 0;
  pathDist[startIdx] = 0;
  let frontier = [startIdx];

  for (let step = 1; step <= maxSteps && frontier.length > 0; step++) {
    const next = [];
    for (let f = 0; f < frontier.length; f++) {
      const u = frontier[f];
      const baseDist = pathDist[u];
      const { neighbors, dists } = adj[u];
      for (let k = 0; k < neighbors.length; k++) {
        const v = neighbors[k];
        const nd = baseDist + dists[k];
        if (depth[v] === -1) {
          depth[v] = step;
          pathDist[v] = nd;
          next.push(v);
        } else if (depth[v] === step && nd < pathDist[v]) {
          pathDist[v] = nd;
        }
      }
    }
    if (depth[targetIdx] === step) {
      if (!Number.isFinite(maxDetourRatio)) return true;
      return directKm > 0 && pathDist[targetIdx] / directKm <= maxDetourRatio;
    }
    frontier = next;
  }
  return false;
}

function cityRegion(city, data) {
  const code = city.code.toUpperCase();
  return data.polyByCode.get(code)?.subregion ?? 'Asia';
}

function lonDelta(a, b) {
  let d = ((b - a + 540) % 360) - 180;
  return d === -180 ? 180 : d;
}

function legPairKey(a, b) {
  return a < b ? `${a}<->${b}` : `${b}<->${a}`;
}

function chooseNextChainCity(opts, data) {
  const { chain, legIdx, lonDir, rule, usedCityIds, usedCountryCodes, usedRegions, rng, cooldown, relaxed } = opts;
  const diffCfg = data.difficulty[rule.difficulty];
  const pool = data.featuredCities;
  const prev = chain[chain.length - 1];
  const start = chain[0];
  const prev2 = chain.length >= 2 ? chain[chain.length - 2] : null;
  const prevBearing = prev2 ? initialBearingDeg(prev2, prev) : null;
  const startToPrev = haversineKm(start, prev);

  const minD = relaxed ? Math.round(0.82 * rule.minDirectKm) : rule.minDirectKm;
  const maxD = relaxed ? Math.round(1.15 * rule.maxDirectKm) : rule.maxDirectKm;
  const safeHop = relaxed ? diffCfg.maxHopKm - 10 : rule.safeHopKm;
  const maxDetour = relaxed ? rule.maxDetourRatio + 0.12 : rule.maxDetourRatio;
  const minPrevDist = relaxed ? (legIdx >= 3 ? 1600 : 1200) : legIdx === 1 ? 1400 : legIdx === 2 ? 1800 : 2200;

  const candidates = [];
  for (const c of pool) {
    if (usedCityIds.has(c.id)) continue;
    if (!relaxed && usedCountryCodes.has(c.code)) continue;
    if (c.code === prev.code && rule.difficulty !== 'easy') continue;
    if (!relaxed && cooldown?.prevDayCityIds?.has(c.id)) continue;
    const pk = legPairKey(prev.id, c.id);
    if (!relaxed && cooldown?.blockLegKeys?.has(pk)) continue;

    const d = haversineKm(prev, c);
    if (d < minD || d > maxD || d <= diffCfg.maxHopKm + diffCfg.arrivalRadiusKm + 50) continue;

    let tooClose = false;
    for (let i = 0; i < chain.length - 1; i++) {
      if (haversineKm(chain[i], c) < minPrevDist) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const bearing = initialBearingDeg(prev, c);
    const turn = prevBearing !== null ? Math.min(Math.abs(prevBearing - bearing) % 360, 360 - (Math.abs(prevBearing - bearing) % 360)) : 0;
    if (!relaxed && prevBearing !== null && turn > 122) continue;

    const reg = cityRegion(c, data);
    const dLon = lonDelta(prev.lon, c.lon);
    const sameDir = dLon * lonDir > 4;
    const distFromStart = haversineKm(start, c);

    let score = 44 * rng();
    if (usedRegions.has(reg)) {
      if (legIdx >= 1 && !relaxed) score -= 10;
    } else {
      score += legIdx === 0 ? 8 : 24;
    }
    if (sameDir) score += 14;
    else if (dLon * lonDir < -18) score -= 14;
    if (prevBearing !== null) score += turn <= 70 ? 10 : turn <= 100 ? 4 : -10;
    if (legIdx >= 1 && legIdx <= 3 && distFromStart > startToPrev + 500) score += 8;
    if (c.tier === 1) score += 10;
    const usedCnt = cooldown?.blockCityCounts?.get(c.id) ?? 0;
    if (usedCnt > 0) score -= 34 * usedCnt;
    if (cooldown?.blockLegKeys?.has(pk)) score -= 55;
    candidates.push({ city: c, score });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.score - a.score);
  const topN = Math.min(candidates.length, 28);
  for (let i = 0; i < topN; i++) {
    const city = candidates[i].city;
    if (bfsReachable(prev, city, safeHop, rule.maxBfsSteps, maxDetour)) {
      return city;
    }
  }
  return null;
}

function buildCityChain(opts, data) {
  const chain = [...opts.initialCities];
  const usedCityIds = new Set(chain.map((c) => c.id));
  const usedCountryCodes = new Set(chain.map((c) => c.code));
  const usedRegions = new Set(chain.map((c) => cityRegion(c, data)));
  const lonDir = opts.preferredLonDir ?? (chain.length >= 2 ? (lonDelta(chain[0].lon, chain[1].lon) >= 0 ? 1 : -1) : opts.rng() >= 0.5 ? 1 : -1);

  for (let idx = chain.length - 1; idx < JOURNEY_LEGS_COUNT; idx++) {
    const rule = JOURNEY_RULES[idx];
    const picked =
      chooseNextChainCity({ chain, legIdx: idx, lonDir, rule, usedCityIds, usedCountryCodes, usedRegions, rng: opts.rng, cooldown: opts.cooldown, relaxed: false }, data) ??
      chooseNextChainCity({ chain, legIdx: idx, lonDir, rule, usedCityIds, usedCountryCodes, usedRegions, rng: opts.rng, cooldown: opts.cooldown, relaxed: true }, data);
    if (!picked) return null;
    chain.push(picked);
    usedCityIds.add(picked.id);
    usedCountryCodes.add(picked.code);
    usedRegions.add(cityRegion(picked, data));
  }
  return chain;
}

function inferScope(start, target, difficulty) {
  if (difficulty === 'hard') return 'asia';
  const lat = (start.lat + target.lat) / 2;
  const lon = (start.lon + target.lon) / 2;
  if (difficulty === 'medium') {
    if (lon < 45) return 'west-asia';
    if (lon < 75) return 'south-asia';
    if (lon < 105) return 'central-asia';
    return lat >= 22 ? 'east-asia' : 'se-asia';
  }
  if (lon < 50) return lat >= 30 ? 'west-asia' : 'arabia';
  if (lon < 80) return lat >= 20 ? 'south-asia' : 'indian-ocean';
  return lat >= 22 ? 'east-asia' : 'se-asia';
}

function assembleJourney({ id, dayNumber, dateIso, cities }) {
  const legs = [];
  let totalDirectKm = 0;
  for (let i = 0; i < JOURNEY_LEGS_COUNT; i++) {
    const a = cities[i];
    const b = cities[i + 1];
    const difficulty = HOP_DIFFICULTIES[i];
    const directKm = Math.round(haversineKm(a, b));
    totalDirectKm += directKm;
    legs.push({
      id: `${id}:leg-${i + 1}`,
      label: `${a.name} → ${b.name}`,
      difficulty,
      scope: inferScope(a, b, difficulty),
      startId: a.id,
      targetId: b.id,
      directKm,
    });
  }
  return { id, dayNumber, dateIso, cities, legs, totalDirectKm };
}

function getAnchorJourney(blockIdx, data) {
  if (anchorJourneyCache.has(blockIdx)) return anchorJourneyCache.get(blockIdx);
  const offset = 14 * blockIdx + 13;
  const dateIso = dateIsoFromOffset(offset);
  const rng = mulberry32(fnv1a(`globeskip:daily-journey:v3:anchor:${blockIdx}`));
  const pool = data.featuredCities;
  const tier1 = pool.filter((c) => c.tier === 1);
  const candidates = [...shuffleWithRng(tier1, rng), ...shuffleWithRng(pool, rng)];
  let chain = null;
  for (const start of candidates) {
    chain = buildCityChain({ initialCities: [start], rng }, data);
    if (chain) break;
  }
  if (!chain) chain = FALLBACK_CITY_IDS.map((id) => data.featuredCityById[id]).filter(Boolean);
  const built = assembleJourney({ id: `daily-journey:${dateIso}`, dayNumber: offset + 1, dateIso, cities: chain });
  if (anchorJourneyCache.size >= 32) {
    const oldest = anchorJourneyCache.keys().next().value;
    if (oldest !== undefined) anchorJourneyCache.delete(oldest);
  }
  anchorJourneyCache.set(blockIdx, built);
  return built;
}

export function getDailyJourney(dateIso, data = getLoadedData()) {
  if (!data) return null;
  const dayNum = dayNumberFromIso(dateIso);
  const zeroIdx = dayNum - 1;
  const blockIdx = Math.floor(zeroIdx / 14);
  const slot = zeroIdx % 14;

  if (!blockJourneyCache.has(blockIdx)) {
    const rng = mulberry32(fnv1a(`globeskip:daily-journey:v3:block:${blockIdx}`));
    const anchor = getAnchorJourney(blockIdx, data);
    const pool = data.featuredCities;
    const tier1 = pool.filter((c) => c.tier === 1);
    const usedStarts = new Set([anchor.cities[0].id]);
    const blockCityCounts = new Map();
    const blockLegKeys = new Set();
    let prevDayIds = new Set();

    for (const c of anchor.cities) blockCityCounts.set(c.id, (blockCityCounts.get(c.id) ?? 0) + 1);
    for (const leg of anchor.legs) blockLegKeys.add(legPairKey(leg.startId, leg.targetId));
    if (blockIdx > 0) {
      const prevAnchor = getAnchorJourney(blockIdx - 1, data);
      prevDayIds = new Set(prevAnchor.cities.map((c) => c.id));
      for (const leg of prevAnchor.legs) blockLegKeys.add(legPairKey(leg.startId, leg.targetId));
    }

    const s1 = shuffleWithRng(tier1, rng);
    const sAll = shuffleWithRng(pool, rng);
    const startQueue = [];
    const seenStart = new Set();
    let i1 = 0, iA = 0;
    while (startQueue.length < pool.length) {
      const pick = i1 < s1.length && startQueue.length % 4 !== 3 ? s1[i1++] : sAll[iA++];
      if (!pick) {
        if (i1 < s1.length) {
          const x = s1[i1++];
          if (!seenStart.has(x.id)) { seenStart.add(x.id); startQueue.push(x); }
        } else if (iA < sAll.length) {
          const x = sAll[iA++];
          if (!seenStart.has(x.id)) { seenStart.add(x.id); startQueue.push(x); }
        } else break;
        continue;
      }
      if (!seenStart.has(pick.id)) {
        seenStart.add(pick.id);
        startQueue.push(pick);
      }
    }

    const days = [];
    const anchorSet = new Set(anchor.cities.map((c) => c.id));
    for (let d = 0; d < 13; d++) {
      const off = 14 * blockIdx + d;
      const dIso = dateIsoFromOffset(off);
      const blockedPrev = d === 12 ? new Set([...prevDayIds, ...anchorSet]) : prevDayIds;
      const cooldown = { prevDayCityIds: blockedPrev, blockCityCounts, blockLegKeys };
      let chain = null;
      for (const st of startQueue) {
        if (usedStarts.has(st.id) || blockedPrev.has(st.id)) continue;
        chain = buildCityChain({ initialCities: [st], rng, cooldown }, data);
        if (chain) break;
      }
      for (let t = 0; !chain && t < 40; t++) {
        const st = tier1[Math.floor(rng() * tier1.length)];
        chain = buildCityChain({ initialCities: [st], rng, cooldown: { blockCityCounts } }, data);
      }
      if (!chain) chain = FALLBACK_CITY_IDS.map((id) => data.featuredCityById[id]).filter(Boolean);

      const j = assembleJourney({ id: `daily-journey:${dIso}`, dayNumber: off + 1, dateIso: dIso, cities: chain });
      days.push(j);
      usedStarts.add(chain[0].id);
      prevDayIds = new Set(chain.map((c) => c.id));
      for (const c of chain) blockCityCounts.set(c.id, (blockCityCounts.get(c.id) ?? 0) + 1);
      for (const leg of j.legs) blockLegKeys.add(legPairKey(leg.startId, leg.targetId));
    }
    days.push(anchor);
    if (blockJourneyCache.size >= 24) {
      const oldest = blockJourneyCache.keys().next().value;
      if (oldest !== undefined) blockJourneyCache.delete(oldest);
    }
    blockJourneyCache.set(blockIdx, days);
  }

  const block = blockJourneyCache.get(blockIdx);
  return block[slot] ?? block[0];
}

export function generateRandomJourney(opts = {}, data = getLoadedData()) {
  if (!data) return null;
  const seed = typeof opts.seed === 'number' ? opts.seed >>> 0 : (Math.floor(Math.random() * 0xffffffff) >>> 0) || 1337;
  const rng = mulberry32(seed);
  const pool = data.featuredCities;
  const tier1 = pool.filter((c) => c.tier === 1);
  const excl = new Set(opts.excludeStartIds ?? []);
  if (opts.excludeStartId) excl.add(opts.excludeStartId);

  let chain = null;
  for (let i = 0; !chain && i < 50; i++) {
    const src = i % 3 === 2 ? pool : tier1;
    const pick = src[Math.floor(rng() * src.length)];
    if (excl.has(pick.id) && i < 35) continue;
    chain = buildCityChain({ initialCities: [pick], rng }, data);
  }
  if (!chain) chain = FALLBACK_CITY_IDS.map((id) => data.featuredCityById[id]).filter(Boolean);
  return assembleJourney({ id: `random-journey:${seed}`, dayNumber: 0, dateIso: '', cities: chain });
}

export function createInitialJourneyProgress(journey, data = getLoadedData()) {
  return journey.legs.map((leg) => {
    const start = data.featuredCityById[leg.startId];
    return {
      waypoints: [{ lat: start.lat, lon: start.lon }],
      directionHintUsed: false,
      clueHintUsed: false,
    };
  });
}

export function checkHopRange(from, to, maxHopKm) {
  const distanceKm = Math.round(haversineKm(from, to));
  return { withinRange: distanceKm <= maxHopKm, distanceKm, maxHopKm };
}

function isTargetArrival(coord, targetCity, radiusKm) {
  const dist = haversineKm(coord, targetCity);
  if (dist > radiusKm) return false;
  if (dist <= Math.max(45, Math.round(0.5 * radiusKm))) return true;
  const land = snapToLandOrCoast(coord.lat, coord.lon);
  return land.onLand && land.country?.code?.toUpperCase() === targetCity.code.toUpperCase();
}

function describeCoordPlace(coord, excludeTargetId) {
  const poly = findPolygonAtCoord(coord.lat, coord.lon);
  const near = nearestWorldOrFeaturedCity(coord, {
    excludeFeaturedId: excludeTargetId,
    preferredCountryCode: poly?.code,
  });
  const distKm = Math.round(near.distanceKm);
  if (distKm <= 65) {
    return {
      title: `${near.name}, ${near.country}`,
      shortLabel: near.name,
      country: near.country,
      code: near.code,
      highlight: near.highlight,
      kind: 'city',
      distanceToNamedKm: distKm,
    };
  }
  const isEn = getLocale() === 'en';
  if (distKm <= 260) {
    const countryName = poly?.name ?? near.country;
    const code = poly?.code ?? near.code;
    return {
      title: isEn ? `Near ${near.name}, ${countryName}` : `Dekat ${near.name}, ${countryName}`,
      shortLabel: isEn ? `Near ${near.name}` : `Dekat ${near.name}`,
      country: countryName,
      code,
      highlight: isEn ? `${distKm} km from ${near.name} · ${near.highlight}` : `${distKm} km dari ${near.name} · ${near.highlight}`,
      kind: 'near-city',
      distanceToNamedKm: distKm,
    };
  }
  const countryName = poly?.name ?? near.country;
  const code = poly?.code ?? near.code;
  const subregion = subregionLabel(poly?.subregion ?? 'Open Overland');
  return {
    title: isEn ? `Inland ${countryName}` : `Pedalaman ${countryName}`,
    shortLabel: countryName,
    country: countryName,
    code,
    highlight: isEn
      ? `Remote land in ${subregion}, ${formatKm(distKm)} from ${near.name}.`
      : `Hamparan daratan terpencil di ${subregion}, ${formatKm(distKm)} dari ${near.name}.`,
    kind: 'wilderness',
    distanceToNamedKm: distKm,
  };
}

function classifyThermal(distKm, ride, diffCfg) {
  const r = diffCfg.arrivalRadiusKm;
  if (distKm <= r) return 'ARRIVED';
  if (distKm <= Math.max(2.2 * r, 0.08 * ride.directKm)) return 'SCORCHING';
  if (distKm <= Math.max(4.5 * r, 0.22 * ride.directKm)) return 'HOT';
  if (distKm <= Math.max(8 * r, 0.45 * ride.directKm)) return 'WARM';
  if (distKm <= 0.78 * ride.directKm) return 'COOL';
  return 'FREEZING';
}

function detectFerry(a, b) {
  if (haversineKm(a, b) < 140) return false;
  let dLon = b.lon - a.lon;
  if (dLon > 180) dLon -= 360;
  if (dLon < -180) dLon += 360;
  let waterHits = 0;
  for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const lat = a.lat + (b.lat - a.lat) * t;
    let lon = a.lon + dLon * t;
    if (lon > 180) lon -= 360;
    if (lon < -180) lon += 360;
    if (findPolygonAtCoord(lat, lon)) {
      waterHits = 0;
    } else if (++waterHits >= 2) {
      return true;
    }
  }
  return false;
}

export function getThermalColor(thermal) {
  switch (thermal) {
    case 'ARRIVED': return '#10b25a';
    case 'SCORCHING': return '#ff3344';
    case 'HOT': return '#e65c00';
    case 'WARM': return '#c49600';
    case 'COOL': return '#0d8a8a';
    default: return '#2a5bff';
  }
}

export function getThermalBadge(leg) {
  const isEn = getLocale() === 'en';
  const trend =
    leg.delta === 'ARRIVED'
      ? isEn ? 'LOCKED' : 'TERKUNCI'
      : leg.delta === 'WARMER'
      ? isEn ? 'CLOSER' : 'MENDEKAT'
      : leg.delta === 'COLDER'
      ? isEn ? 'AWAY' : 'MENJAUH'
      : isEn ? 'SAME' : 'TETAP';
  switch (leg.thermal) {
    case 'ARRIVED':
      return { bars: 5, trend: isEn ? 'LOCKED' : 'TERKUNCI', strengthLabel: isEn ? 'TARGET LOCKED' : 'TARGET TERKUNCI', barColor: '#10b25a', badgeBg: '#edf9f2', badgeText: '#10b25a' };
    case 'SCORCHING':
      return { bars: 5, trend, strengthLabel: isEn ? 'LOCKING IN' : 'MENGUNCI', barColor: '#ff3344', badgeBg: '#fff0f1', badgeText: '#d91f32' };
    case 'HOT':
      return { bars: 4, trend, strengthLabel: isEn ? 'STRONG' : 'KUAT', barColor: '#e65c00', badgeBg: '#fff5eb', badgeText: '#c44900' };
    case 'WARM':
      return { bars: 3, trend, strengthLabel: isEn ? 'MEDIUM' : 'SEDANG', barColor: '#c49600', badgeBg: '#fffbe6', badgeText: '#856500' };
    case 'COOL':
      return { bars: 2, trend, strengthLabel: isEn ? 'WEAK' : 'LEMAH', barColor: '#0d8a8a', badgeBg: '#eef8f8', badgeText: '#0a6c6c' };
    default:
      return { bars: 1, trend, strengthLabel: isEn ? 'FAINT' : 'SAMAR', barColor: '#2a5bff', badgeBg: '#eef3ff', badgeText: '#2a5bff' };
  }
}

export function evaluateLeg(ride, legProgress, rulesMode = 'standard', data = getLoadedData()) {
  const startCity = data.featuredCityById[ride.startId];
  const targetCity = data.featuredCityById[ride.targetId];
  const diffCfg = data.difficulty[ride.difficulty];
  const directionCostKm =
    rulesMode === 'challenge'
      ? Math.max(400, 50 * Math.round((0.35 * ride.directKm) / 50))
      : Math.max(150, 50 * Math.round((ride.directKm * diffCfg.directionCostPct) / 50));
  const clueCostKm =
    rulesMode === 'challenge'
      ? Math.max(750, 50 * Math.round((0.6 * ride.directKm) / 50))
      : Math.max(250, 50 * Math.round((ride.directKm * diffCfg.clueCostPct) / 50));

  const waypoints = legProgress?.waypoints?.length ? legProgress.waypoints : [{ lat: startCity.lat, lon: startCity.lon }];
  const countriesCrossed = [];
  const seenCodes = new Set();
  const pushCountry = (c) => {
    const code = String(c?.code || '').toUpperCase();
    if (!code || seenCodes.has(code)) return;
    seenCodes.add(code);
    countriesCrossed.push({ code, name: c.name });
  };
  pushCountry({ code: startCity.code, name: startCity.country });

  const legs = [];
  let distanceHoppedRaw = 0;
  let isArrived = false;

  for (let i = 1; i < waypoints.length; i++) {
    const prev = waypoints[i - 1];
    const rawTo = waypoints[i];
    const prevDist = haversineKm(prev, targetCity);
    const rawDist = haversineKm(rawTo, targetCity);
    const arrived = isTargetArrival(rawTo, targetCity, diffCfg.arrivalRadiusKm);
    const to = arrived ? { lat: targetCity.lat, lon: targetCity.lon } : rawTo;
    const legKmRaw = haversineKm(prev, to);
    const legKm = Math.round(legKmRaw);
    const distAfter = arrived ? 0 : rawDist;
    distanceHoppedRaw += legKmRaw;

    let delta = 'SAME';
    if (arrived) {
      delta = 'ARRIVED';
      isArrived = true;
    } else if (distAfter < prevDist - 20) {
      delta = 'WARMER';
    } else if (distAfter > prevDist + 20) {
      delta = 'COLDER';
    }

    const place = arrived
      ? {
          title: `${targetCity.name}, ${targetCity.country}`,
          shortLabel: targetCity.name,
          country: targetCity.country,
          code: targetCity.code,
          highlight: targetCity.highlight,
          kind: 'city',
          distanceToNamedKm: 0,
        }
      : describeCoordPlace(to, targetCity.id);

    const legCountries = countriesCrossedAlongSegment(prev, to);
    for (const lc of legCountries) pushCountry(lc);
    pushCountry({ code: place.code, name: place.country });

    legs.push({
      from: prev,
      to,
      place,
      legKm,
      distToTargetKm: Math.round(distAfter),
      prevDistToTargetKm: Math.round(prevDist),
      delta,
      thermal: classifyThermal(distAfter, ride, diffCfg),
      isFerry: detectFerry(prev, to),
      legCountries,
    });
    if (arrived) break;
  }

  const lastLeg = legs.length > 0 ? legs[legs.length - 1] : null;
  const currentCoord = lastLeg ? lastLeg.to : { lat: startCity.lat, lon: startCity.lon };
  const currentPlace = lastLeg
    ? lastLeg.place
    : {
        title: `${startCity.name}, ${startCity.country}`,
        shortLabel: startCity.name,
        country: startCity.country,
        code: startCity.code,
        highlight: startCity.highlight,
        kind: 'city',
        distanceToNamedKm: 0,
      };

  const distanceHoppedKm = Math.round(distanceHoppedRaw);
  const hintPenaltyKm =
    (legProgress?.directionHintUsed ? directionCostKm : 0) + (legProgress?.clueHintUsed ? clueCostKm : 0);
  const totalDistanceKm = distanceHoppedKm + hintPenaltyKm;
  const efficiencyPct =
    isArrived && totalDistanceKm > 0 ? Math.min(100, Math.round((ride.directKm / totalDistanceKm) * 1000) / 10) : 0;

  const distToTargetKm = isArrived ? 0 : Math.round(haversineKm(currentCoord, targetCity));
  const bearingDeg = isArrived ? 0 : initialBearingDeg(currentCoord, targetCity);
  const inTargetCountry =
    !isArrived && legs.length > 0 && currentPlace.code.toUpperCase() === targetCity.code.toUpperCase();

  return {
    ride,
    rulesMode,
    startCity,
    targetCity,
    currentCoord,
    currentPlace,
    maxHopKm: diffCfg.maxHopKm,
    arrivalRadiusKm: diffCfg.arrivalRadiusKm,
    directionHintCostKm: directionCostKm,
    clueHintCostKm: clueCostKm,
    legs,
    lastLeg,
    distanceHoppedKm,
    hintPenaltyKm,
    totalDistanceKm,
    countriesCrossed,
    countriesCount: countriesCrossed.length,
    distToTargetKm,
    bearingDeg,
    compassDirection: compassLabel(bearingDeg),
    isArrived,
    inTargetCountry,
    efficiencyPct,
    hopCount: legs.length,
  };
}

export function evaluateJourney(journey, progressList, rulesMode = 'standard', data = getLoadedData()) {
  const legEvaluations = [];
  let completedLegsCount = 0;
  let distanceHoppedKm = 0;
  let hintPenaltyKm = 0;
  let totalHopsCount = 0;
  let totalHintsUsed = 0;
  const seenCodes = new Set();
  const uniqueCountries = [];

  for (let i = 0; i < journey.legs.length; i++) {
    const leg = journey.legs[i];
    const prog = progressList[i] ?? { waypoints: [], directionHintUsed: false, clueHintUsed: false };
    const ev = evaluateLeg(leg, prog, rulesMode, data);
    legEvaluations.push(ev);
    if (ev.isArrived) completedLegsCount += 1;
    if (ev.hopCount > 0 || ev.hintPenaltyKm > 0 || i === 0) {
      distanceHoppedKm += ev.distanceHoppedKm;
      hintPenaltyKm += ev.hintPenaltyKm;
      totalHopsCount += ev.hopCount;
      totalHintsUsed += (prog.directionHintUsed ? 1 : 0) + (prog.clueHintUsed ? 1 : 0);
      for (const c of ev.countriesCrossed) {
        if (!seenCodes.has(c.code)) {
          seenCodes.add(c.code);
          uniqueCountries.push(c);
        }
      }
    }
  }

  const totalDistanceKm = distanceHoppedKm + hintPenaltyKm;
  const arrivedDirectKm = legEvaluations.reduce((sum, ev) => sum + (ev.isArrived ? ev.ride.directKm : 0), 0);
  const overallEfficiencyPct =
    completedLegsCount > 0 && totalDistanceKm > 0
      ? Math.min(100, Math.round((arrivedDirectKm / totalDistanceKm) * 1000) / 10)
      : 0;

  return {
    journey,
    legEvaluations,
    completedLegsCount,
    isJourneyComplete: completedLegsCount === journey.legs.length,
    distanceHoppedKm,
    hintPenaltyKm,
    totalDistanceKm,
    totalHopsCount,
    totalHintsUsed,
    uniqueCountries,
    uniqueCountriesCount: uniqueCountries.length,
    overallEfficiencyPct,
  };
}

export function getJourneyRank(evaluation) {
  const en = getLocale() === 'en';
  if (!evaluation.isJourneyComplete) {
    return { tier: 'C', label: en ? 'In Progress' : 'Sedang Berjalan', badgeClass: 'bg-[#f4efe2] text-[#0b0b0b]' };
  }
  const eff = evaluation.overallEfficiencyPct;
  if (eff >= 88) return { tier: 'S', label: en ? 'Asia Legend' : 'Legenda Asia', badgeClass: 'bg-[#10b25a] text-[#fffdf5]' };
  if (eff >= 76) return { tier: 'A', label: en ? 'Skilled Navigator' : 'Navigator Andal', badgeClass: 'bg-[#ffe600] text-[#0b0b0b]' };
  if (eff >= 62) return { tier: 'B', label: en ? 'Asia Hopper' : 'Pelompat Asia', badgeClass: 'bg-[#ebe5d4] text-[#0b0b0b]' };
  if (eff >= 46) return { tier: 'C', label: en ? 'Scenic Explorer' : 'Penjelajah Pemandangan', badgeClass: 'bg-[#f4efe2] text-[#0b0b0b]' };
  return { tier: 'D', label: en ? 'Long-Haul Explorer' : 'Penjelajah Jalur Jauh', badgeClass: 'bg-[#f4efe2] text-[#7a776e]' };
}

export function buildJourneyShareText({ title, evaluation, rankNumber }) {
  const rank = getJourneyRank(evaluation);
  const isEn = getLocale() === 'en';
  const legLines = evaluation.legEvaluations.map((ev, i) => {
    const d =
      ev.ride.difficulty === 'easy'
        ? isEn ? 'Easy' : 'Mudah'
        : ev.ride.difficulty === 'medium'
        ? isEn ? 'Medium' : 'Sedang'
        : isEn ? 'Hard' : 'Sulit';
    return `${i + 1}[${d}] ${ev.startCity.name}→${ev.targetCity.name} · ${formatKm(ev.totalDistanceKm)}`;
  });
  const rankPart = typeof rankNumber === 'number' && rankNumber > 0 ? ` · #${rankNumber} ${isEn ? 'Today' : 'Hari Ini'}` : '';
  if (isEn) {
    return [
      `Sapa Asia · ${title} · Asia Relay 5 Stops${rankPart}`,
      `Total ${formatKm(evaluation.totalDistanceKm)} (${evaluation.overallEfficiencyPct}% efficiency · Rank ${rank.tier})`,
      `${evaluation.totalHopsCount} hops · ${evaluation.uniqueCountriesCount} countries · ${evaluation.totalHintsUsed} hints`,
      ...legLines,
    ].join('\n');
  }
  return [
    `Sapa Asia · ${title} · Relay Asia 5 Pos${rankPart}`,
    `Total ${formatKm(evaluation.totalDistanceKm)} (${evaluation.overallEfficiencyPct}% efisiensi · Peringkat ${rank.tier})`,
    `${evaluation.totalHopsCount} lompatan · ${evaluation.uniqueCountriesCount} negara · ${evaluation.totalHintsUsed} petunjuk`,
    ...legLines,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// 2. GLOBE HUNT TRIVIA ENGINE
// ---------------------------------------------------------------------------

export const HUNT_CATEGORIES = ['All', 'Science', 'Wonders', 'Nature', 'Culture', 'History', 'Food & Fun'];

export function getDailyGlobeHunt(dateIso, data = getLoadedData()) {
  const clues = data?.globeHuntClues ?? [];
  const dayNumber = dayNumberFromIso(dateIso);
  const rng = mulberry32(fnv1a(`globeskip:globe-hunt:v2:${dateIso}`));
  const shuffled = shuffleWithRng(clues, rng);
  const picked = [];
  const usedCountries = new Set();

  for (const clue of shuffled) {
    if (picked.length >= 5) break;
    if (usedCountries.has(clue.countryId)) continue;
    picked.push(clue);
    usedCountries.add(clue.countryId);
  }
  return { dayNumber, dateIso, questions: picked };
}

export function getRandomGlobeHunt({ category = 'All', excludeIds = [] } = {}, data = getLoadedData()) {
  const clues = data?.globeHuntClues ?? [];
  const excl = new Set(excludeIds);
  const catPool = category === 'All' ? clues : clues.filter((c) => c.category === category);
  const unseen = catPool.filter((c) => !excl.has(c.id));
  const src = unseen.length >= 5 ? unseen : catPool;
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0 || 99);
  const shuffled = shuffleWithRng(src, rng);
  const picked = [];
  const usedCountries = new Set();
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (usedCountries.has(c.countryId)) continue;
    picked.push(c);
    usedCountries.add(c.countryId);
  }
  return picked;
}

export function evaluateHuntGuess(targetCountry, pickedCountry) {
  if (!targetCountry || !pickedCountry) return null;
  if (pickedCountry.id === targetCountry.id || pickedCountry.code === targetCountry.code) {
    return { country: pickedCountry, isCorrect: true, distanceKm: 0, compass: 'TARGET', arrow: '✓' };
  }
  const tc = targetCountry.centroid ?? { lat: 0, lon: 0 };
  const pc = pickedCountry.centroid ?? { lat: 0, lon: 0 };
  const distanceKm = Math.round(haversineKm(pc, tc));
  const compass = compassLabel(initialBearingDeg(pc, tc));
  return {
    country: pickedCountry,
    isCorrect: false,
    distanceKm,
    compass,
    arrow: COMPASS_ARROWS[compass] ?? '•',
  };
}

export function scoreHuntRound({ solved, wrongClicks, hintUsed }) {
  if (!solved) return 0;
  return Math.max(100, 1000 - wrongClicks * 300 - (hintUsed ? 100 : 0));
}

export function getHuntRank(totalScore) {
  const en = getLocale() === 'en';
  if (totalScore >= 4400) return { tier: 'S', label: en ? 'Grand Chronicler' : 'Kronikler Agung' };
  if (totalScore >= 3600) return { tier: 'A', label: en ? 'Asia Scholar' : 'Cendekiawan Asia' };
  if (totalScore >= 2600) return { tier: 'B', label: en ? 'Atlas Detective' : 'Detektif Atlas' };
  if (totalScore >= 1600) return { tier: 'C', label: en ? 'Field Explorer' : 'Penjelajah Lapangan' };
  return { tier: 'D', label: en ? 'Curious Traveler' : 'Pelancong Penasaran' };
}

// ---------------------------------------------------------------------------
// 4. 3D CITY GUESSING GAME ENGINE
// ---------------------------------------------------------------------------

const COUNTRY_NAME_FIX = {
  'United States of America': 'United States',
  UAE: 'United Arab Emirates',
  'Congo (Kinshasa)': 'DR Congo',
};

let cachedGuesserCities = null;

export function getGuesserCities(data = getLoadedData()) {
  if (cachedGuesserCities) return cachedGuesserCities;
  if (!data) return [];
  const out = [];
  const seen = new Set();

  for (const fc of data.featuredCities) {
    const key = `${fc.name.toLowerCase()}|${fc.code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    let popK = 0;
    let role = 0;
    for (const wc of data.worldCities) {
      if (wc[2] !== fc.code) continue;
      if (wc[0].toLowerCase() === fc.name.toLowerCase() || haversineKm(fc, { lat: wc[3] / 10, lon: wc[4] / 10 }) < 35) {
        popK = wc[5];
        role = wc[6];
        break;
      }
    }
    const poly = data.polyByCode.get(fc.code);
    const cont = poly?.continent ? (poly.continent.toLowerCase().includes('seven seas') ? 'Africa' : poly.continent) : 'World';
    out.push({
      id: fc.id,
      name: fc.name,
      country: COUNTRY_NAME_FIX[fc.country] ?? fc.country,
      code: fc.code,
      continent: cont,
      subregion: poly?.subregion ?? '',
      lat: fc.lat,
      lon: fc.lon,
      popK,
      role,
      highlight: fc.highlight,
      featured: true,
    });
  }

  const sortedWorld = [...data.worldCities].sort((a, b) => {
    const ra = a[6] === 1 ? 1 : 0;
    const rb = b[6] === 1 ? 1 : 0;
    return ra !== rb ? rb - ra : b[5] - a[5];
  });
  const perCode = new Map();
  for (const wc of sortedWorld) {
    const [name, rawCountry, code, lat10, lon10, popK, role] = wc;
    const country = COUNTRY_NAME_FIX[rawCountry] ?? rawCountry;
    const lat = lat10 / 10;
    const lon = lon10 / 10;
    const key = `${name.toLowerCase()}|${code}`;
    if (seen.has(key) || !(role === 1 && popK >= 250 || popK >= 1500)) continue;
    const cnt = perCode.get(code) ?? 0;
    if (role !== 1 && cnt >= 8) continue;
    if (out.some((x) => x.code === code && haversineKm({ lat, lon }, x) < 35)) continue;
    seen.add(key);
    perCode.set(code, cnt + 1);
    const poly = data.polyByCode.get(code);
    const cont = poly?.continent ? (poly.continent.toLowerCase().includes('seven seas') ? 'Africa' : poly.continent) : 'World';
    const popTxt = popK >= 1000 ? `${(popK / 1000).toFixed(1)} juta` : `${popK} ribu`;
    const highlight = role === 1 ? `Ibu kota nasional ${country} (~${popTxt} populasi metro).` : `Kota utama di ${country} (~${popTxt} populasi metro).`;
    const slug = `${name}-${code}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    out.push({ id: slug, name, country, code, continent: cont, lat, lon, popK, role, highlight, featured: false });
  }

  cachedGuesserCities = out;
  return cachedGuesserCities;
}

function pickFiveDiverseCities(pool, rng) {
  const feat = shuffleWithRng(pool.filter((c) => c.featured), rng);
  const nonFeat = shuffleWithRng(pool.filter((c) => !c.featured), rng);
  const chosen = [];
  const usedIds = new Set();
  const usedCodes = new Set();
  const contCount = new Map();
  const addPass = (src, targetLen, maxPerCont) => {
    for (const c of src) {
      if (chosen.length >= targetLen) break;
      if (usedIds.has(c.id) || usedCodes.has(c.code)) continue;
      if ((contCount.get(c.continent) ?? 0) >= maxPerCont) continue;
      chosen.push(c);
      usedIds.add(c.id);
      usedCodes.add(c.code);
      contCount.set(c.continent, (contCount.get(c.continent) ?? 0) + 1);
    }
  };
  addPass(feat, 3, 1);
  addPass(feat, 3, 2);
  addPass(nonFeat, 5, 1);
  addPass(nonFeat, 5, 2);
  addPass(feat, 5, 2);
  addPass([...feat, ...nonFeat], 5, 5);
  return shuffleWithRng(chosen, rng);
}

export function getDailyCityGuesser(dateIso, data = getLoadedData()) {
  const cities = getGuesserCities(data);
  const dayNumber = dayNumberFromIso(dateIso);
  const rng = mulberry32(fnv1a(`globeskip:city-guesser:v2:${dateIso}`));
  return { dayNumber, dateIso, cities: pickFiveDiverseCities(cities, rng) };
}

export function getRandomCityGuesser(excludeIds = [], data = getLoadedData()) {
  const cities = getGuesserCities(data);
  const excl = new Set(excludeIds);
  const avail = cities.filter((c) => !excl.has(c.id));
  const pool = avail.length >= 15 ? avail : cities;
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0 || 77);
  return pickFiveDiverseCities(pool, rng);
}

export function scoreCityGuess(city, guess) {
  const distanceKm = Math.round(haversineKm(city, guess));
  const score = distanceKm <= 25 ? 1000 : Math.max(0, Math.round(1000 * Math.exp(-distanceKm / 2200)));
  const en = getLocale() === 'en';
  const rating =
    distanceKm <= 100
      ? en ? 'BULLSEYE' : 'TEPAT SASARAN'
      : distanceKm <= 350
      ? en ? 'GREAT' : 'HEBAT'
      : distanceKm <= 900
      ? en ? 'CLOSE' : 'DEKAT'
      : distanceKm <= 2200
      ? en ? 'SAME REGION' : 'SEWILAYAH'
      : en ? 'FAR' : 'JAUH';
  return { city, guess, distanceKm, score, rating };
}

export function getCityRank(totalScore) {
  const en = getLocale() === 'en';
  if (totalScore >= 4600) return { tier: 'S', label: en ? 'Cartographer' : 'Kartografer' };
  if (totalScore >= 4000) return { tier: 'A', label: 'Navigator' };
  if (totalScore >= 3200) return { tier: 'B', label: en ? 'Wayfinder' : 'Penunjuk Jalan' };
  if (totalScore >= 2200) return { tier: 'C', label: en ? 'Traveler' : 'Pelancong' };
  return { tier: 'D', label: en ? 'Explorer' : 'Penjelajah' };
}

// ---------------------------------------------------------------------------
// 5. COUNTRY OUTLINE QUIZ ENGINE (Flash 5 + Classic 6)
// ---------------------------------------------------------------------------

const OUTLINE_EXCLUDED_IDS = new Set(['ATA', 'FLK', 'NCL', 'GRL', 'ESH', 'PRI', 'SOL', 'CYN']);
const OUTLINE_ALIASES = {
  US: ['usa', 'united states', 'u.s.', 'u.s.a.', 'america'],
  GB: ['uk', 'united kingdom', 'britain', 'great britain', 'england'],
  AE: ['uae', 'emirates', 'united arab emirates'],
  KR: ['south korea', 'korea', 'republic of korea'],
  KP: ['north korea', 'dprk'],
  CZ: ['czech republic', 'czechia'],
  CD: ['dr congo', 'drc', 'democratic republic of the congo', 'congo kinshasa'],
  CG: ['republic of the congo', 'congo brazzaville', 'congo'],
  CI: ['ivory coast', "cote d'ivoire", 'cote divoire'],
  SZ: ['swaziland', 'eswatini'],
  MK: ['macedonia', 'north macedonia'],
  BA: ['bosnia', 'bosnia and herzegovina'],
  DO: ['dominican republic', 'dominican rep'],
  CF: ['central african republic', 'car'],
  SS: ['south sudan'],
  GQ: ['equatorial guinea'],
  PG: ['papua new guinea', 'png'],
  NZ: ['new zealand', 'aotearoa'],
  ZA: ['south africa'],
  SA: ['saudi arabia', 'ksa'],
  NL: ['netherlands', 'holland'],
  TR: ['turkey', 'turkiye'],
  MM: ['myanmar', 'burma'],
  VN: ['vietnam', 'viet nam'],
  RU: ['russia', 'russian federation'],
  IR: ['iran'],
  SY: ['syria'],
  LA: ['laos'],
  BO: ['bolivia'],
  VE: ['venezuela'],
  TZ: ['tanzania'],
  TW: ['taiwan'],
  PS: ['palestine'],
  MO: ['macao'],
  TT: ['trinidad and tobago', 'trinidad'],
  SB: ['solomon islands'],
  BS: ['bahamas', 'the bahamas'],
  GM: ['gambia', 'the gambia'],
};

let cachedOutlineData = null;

function ringMeta(ring) {
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity, area2 = 0;
  const n = ring.length / 2;
  for (let i = 0; i < n; i++) {
    const x1 = ring[2 * i] / 10;
    const y1 = ring[2 * i + 1] / 10;
    const j = (i + 1) % n;
    const x2 = ring[2 * j] / 10;
    const y2 = ring[2 * j + 1] / 10;
    if (x1 < minLon) minLon = x1;
    if (x1 > maxLon) maxLon = x1;
    if (y1 < minLat) minLat = y1;
    if (y1 > maxLat) maxLat = y1;
    area2 += x1 * y2 - x2 * y1;
  }
  return { minLon, maxLon, minLat, maxLat, area: Math.abs(area2) / 2, centerLon: (minLon + maxLon) / 2, centerLat: (minLat + maxLat) / 2 };
}

export function getOutlineCountries(data = getLoadedData()) {
  if (cachedOutlineData) return cachedOutlineData;
  if (!data) return { allCountries: [], playableCountries: [], flashPool: [], byId: new Map() };

  const allCountries = [];
  const playableCountries = [];
  const seenNames = new Set();

  for (const poly of data.polygons) {
    if (!data.countryById.has(poly.id)) continue;
    if (!poly.rings || poly.rings.length === 0 || seenNames.has(poly.name.toLowerCase())) continue;
    seenNames.add(poly.name.toLowerCase());
    const metas = poly.rings.map((ring) => ({ ring, meta: ringMeta(ring) })).sort((a, b) => b.meta.area - a.meta.area);
    const biggest = metas[0];
    const sane = metas.filter((m) => m.meta.maxLon - m.meta.minLon <= 180);
    const seed = sane[0] ?? biggest;
    const cluster = [seed];
    const picked = new Set([0]);
    let minX = seed.meta.minLon;
    let maxX = seed.meta.maxLon;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < sane.length; i++) {
        if (picked.has(i)) continue;
        const cand = sane[i];
        if (Math.abs(cand.meta.centerLon - seed.meta.centerLon) > 180) continue;
        const nx0 = Math.min(minX, cand.meta.minLon);
        const nx1 = Math.max(maxX, cand.meta.maxLon);
        if (nx1 - nx0 > 180) continue;
        const close = cluster.some((c) => {
          const latA = c.meta.maxLat < cand.meta.minLat ? c.meta.maxLat : c.meta.minLat > cand.meta.maxLat ? c.meta.minLat : (Math.max(c.meta.minLat, cand.meta.minLat) + Math.min(c.meta.maxLat, cand.meta.maxLat)) / 2;
          const latB = cand.meta.maxLat < c.meta.minLat ? cand.meta.maxLat : cand.meta.minLat > c.meta.maxLat ? cand.meta.minLat : latA;
          const lonA = c.meta.maxLon < cand.meta.minLon ? c.meta.maxLon : c.meta.minLon > c.meta.maxLon ? c.meta.minLon : (Math.max(c.meta.minLon, cand.meta.minLon) + Math.min(c.meta.maxLon, cand.meta.maxLon)) / 2;
          const lonB = cand.meta.maxLon < c.meta.minLon ? cand.meta.maxLon : cand.meta.minLon > c.meta.maxLon ? cand.meta.minLon : lonA;
          return haversineKm({ lat: latA, lon: lonA }, { lat: latB, lon: lonB }) <= 700;
        });
        if (close) {
          cluster.push(cand);
          picked.add(i);
          minX = nx0;
          maxX = nx1;
          changed = true;
        }
      }
    }

    const silRings = cluster.length > 0 ? cluster.map((c) => c.ring) : [biggest.ring];
    let g0 = Infinity, g1 = -Infinity, h0 = Infinity, h1 = -Infinity;
    for (const r of silRings) {
      const m = ringMeta(r);
      if (m.minLon < g0) g0 = m.minLon;
      if (m.maxLon > g1) g1 = m.maxLon;
      if (m.minLat < h0) h0 = m.minLat;
      if (m.maxLat > h1) h1 = m.maxLat;
    }

    const meta = data.countryById.get(poly.id);
    const centroid = meta?.centroid ?? {
      lat: Number(((h0 + h1) / 2).toFixed(2)),
      lon: Number(((g0 + g1) / 2).toFixed(2)),
    };
    const aliases = OUTLINE_ALIASES[poly.code] ?? [];
    const searchableNames = Array.from(new Set([normalizeText(poly.name), normalizeText(poly.code), ...aliases.map(normalizeText)]));

    const obj = {
      id: poly.id,
      code: poly.code,
      name: poly.name,
      continent: poly.continent,
      subregion: poly.subregion,
      centroid,
      rings: poly.rings,
      silhouetteRings: silRings,
      silhouetteBbox: [g0, g1, h0, h1],
      searchableNames,
    };
    allCountries.push(obj);
    if (
      !poly.continent.toLowerCase().includes('seven seas') &&
      biggest.ring.length >= 20 &&
      Math.max(g1 - g0, h1 - h0) >= 0.9 &&
      poly.id !== 'SOL' &&
      poly.id !== 'CYN'
    ) {
      playableCountries.push(obj);
    }
  }

  allCountries.sort((a, b) => a.name.localeCompare(b.name));
  playableCountries.sort((a, b) => a.name.localeCompare(b.name));
  const flashPool = playableCountries.filter(
    (c) => !OUTLINE_EXCLUDED_IDS.has(c.id) && c.continent !== 'Antarctica' && Math.abs(c.centroid.lat) <= 72
  );
  const byId = new Map(allCountries.map((c) => [c.id, c]));
  cachedOutlineData = { allCountries, playableCountries, flashPool, byId };
  return cachedOutlineData;
}

export function buildOutlineSvg(country, width = 360, height = 240, pad = 22) {
  const [minLon, maxLon, minLat, maxLat] = country.silhouetteBbox;
  const cos = Math.max(0.28, Math.cos(((minLat + maxLat) / 2) * DEG2RAD));
  const dw = Math.max(0.15, (maxLon - minLon) * cos);
  const dh = Math.max(0.15, maxLat - minLat);
  const iw = width - 2 * pad;
  const ih = height - 2 * pad;
  const scale = Math.min(iw / dw, ih / dh);
  const ox = pad + (iw - dw * scale) / 2;
  const oy = pad + (ih - dh * scale) / 2;
  const paths = country.silhouetteRings.map((ring) => {
    const cmds = [];
    const n = ring.length / 2;
    for (let i = 0; i < n; i++) {
      const lon = ring[2 * i] / 10;
      const lat = ring[2 * i + 1] / 10;
      const x = ox + (lon - minLon) * cos * scale;
      const y = oy + (maxLat - lat) * scale;
      cmds.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return `${cmds.join(' ')} Z`;
  });
  return { viewBox: `0 0 ${width} ${height}`, paths };
}

export function getDailyOutlineFlash(dateIso, data = getLoadedData()) {
  const { flashPool } = getOutlineCountries(data);
  const dayNumber = dayNumberFromIso(dateIso);
  const rng = mulberry32(fnv1a(`globeskip:outline-flash:v3:${dateIso}`));
  const countries = shuffleWithRng(flashPool, rng).slice(0, 5);
  return { dayNumber, dateIso, countries };
}

export function getRandomOutlineFlash(excludeIds = [], data = getLoadedData()) {
  const { flashPool } = getOutlineCountries(data);
  const excl = new Set(excludeIds);
  const avail = flashPool.filter((c) => !excl.has(c.id));
  const pool = avail.length >= 15 ? avail : flashPool;
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0 || 55);
  return shuffleWithRng(pool, rng).slice(0, 5);
}

export function evaluateOutlineFlashRound(target, { pickedIds, peeksUsed }) {
  const { byId } = getOutlineCountries();
  const wrongCountries = [];
  let solved = false;
  for (const id of pickedIds) {
    if (id === target.id) {
      solved = true;
      break;
    }
    const c = byId.get(id);
    if (c) wrongCountries.push(c);
  }
  const peeks = Math.max(0, Math.min(20, Math.floor(peeksUsed)));
  const wrongClicks = wrongCountries.length;
  const score = solved ? Math.max(50, 1000 - 250 * wrongClicks - 150 * peeks) : 0;
  return { target, pickedIds, wrongCountries, wrongClicks, peeksUsed: peeks, solved, triesUsed: solved ? wrongClicks + 1 : wrongClicks, score };
}

export function getOutlineFlashRank(totalScore) {
  const en = getLocale() === 'en';
  if (totalScore >= 4500) return { tier: 'S', label: en ? 'Photographic Atlas' : 'Atlas Fotografis' };
  if (totalScore >= 3750) return { tier: 'A', label: en ? 'Sharp Cartographer' : 'Kartografer Tajam' };
  if (totalScore >= 2750) return { tier: 'B', label: en ? 'Border Watcher' : 'Pengamat Perbatasan' };
  if (totalScore >= 1750) return { tier: 'C', label: en ? 'Atlas Scout' : 'Pengintai Atlas' };
  return { tier: 'D', label: en ? 'Shape Intern' : 'Pemagang Bentuk' };
}

export function evaluateOutlineClassicGuess(guessCountry, targetCountry) {
  if (guessCountry.id === targetCountry.id || guessCountry.code === targetCountry.code) {
    return { country: guessCountry, isCorrect: true, distanceKm: 0, bearingDeg: 0, compass: 'TARGET', arrow: '✓', proximityPct: 100 };
  }
  const distanceKm = Math.round(haversineKm(guessCountry.centroid, targetCountry.centroid));
  const bearingDeg = initialBearingDeg(guessCountry.centroid, targetCountry.centroid);
  const compass = compassLabel(bearingDeg);
  const proximityPct = Math.max(0, Math.min(99, Math.round((1 - distanceKm / 9000) * 100)));
  return {
    country: guessCountry,
    isCorrect: false,
    distanceKm,
    bearingDeg,
    compass,
    arrow: COMPASS_ARROWS[compass] ?? '•',
    proximityPct,
  };
}

export function pickRandomOutlineClassicCountry(excludeIds = [], data = getLoadedData()) {
  const { playableCountries } = getOutlineCountries(data);
  const excl = new Set(excludeIds);
  const pool = playableCountries.filter((c) => !excl.has(c.id));
  const src = pool.length > 0 ? pool : playableCountries;
  return src[Math.floor(Math.random() * src.length)];
}

export function searchOutlineCountries(query, limit = 8, data = getLoadedData()) {
  const { allCountries } = getOutlineCountries(data);
  const q = normalizeText(query);
  if (!q) return allCountries.slice(0, limit);
  const exact = [], prefix = [], includes = [];
  for (const c of allCountries) {
    if (c.searchableNames.some((n) => n === q)) exact.push(c);
    else if (c.searchableNames.some((n) => n.startsWith(q))) prefix.push(c);
    else if (c.searchableNames.some((n) => n.includes(q))) includes.push(c);
  }
  return [...exact, ...prefix, ...includes].slice(0, limit);
}

export function findOutlineCountryNearCoord(lat, lon, data = getLoadedData()) {
  const { byId } = getOutlineCountries(data);
  const probes = [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35], [0.5, 0.5], [-0.5, -0.5]];
  for (const [dLat, dLon] of probes) {
    const poly = findPolygonAtCoord(lat + dLat, lon + dLon);
    if (!poly) continue;
    const hit = byId.get(poly.id);
    if (hit) return hit;
  }
  return null;
}

// ---------------------------------------------------------------------------
// 6. 3D FLAG MAP QUIZ ENGINE (51 Asia SVG flags)
// ---------------------------------------------------------------------------

export const FLAG_CONFUSABLES = [
  { id: 'idn-sgp', label: 'Indonesia vs. Singapura', tip: 'Indonesia membagi merah di atas dan putih di bawah; Singapura menaruh bulan sabit dan lima bintang putih di kanan atas.', labelEn: 'Indonesia vs. Singapore', tipEn: 'Indonesia splits red over white; Singapore puts a crescent and five white stars in the upper left.', countryIds: ['IDN', 'SGP'] },
  { id: 'bhr-qat', label: 'Bahrain vs. Qatar', tip: 'Qatar berwarna marun dengan 9 ujung bergerigi; Bahrain berwarna merah terang dengan 5 ujung.', labelEn: 'Bahrain vs. Qatar', tipEn: 'Qatar is maroon with 9 serrated points; Bahrain is bright red with 5 points.', countryIds: ['BHR', 'QAT'] },
  { id: 'pan-arab-chevron', label: 'Bendera Chevron Arab', tip: 'Yordania menaruh bintang putih bermata 7 di dalam segitiga merah; Palestina tanpa bintang; Kuwait memakai trapesium hitam.', labelEn: 'Arab Chevron Flags', tipEn: 'Jordan puts a 7-point white star inside a red triangle; Palestine has no star; Kuwait uses a black trapezoid.', countryIds: ['JOR', 'PSX', 'KWT', 'ARE'] },
  { id: 'pan-arab-tricolor', label: 'Bendera Arab Merah-Putih-Hitam', tip: 'Irak memakai tulisan Arab hijau; Suriah memakai dua bintang hijau; Yaman berwarna putih polos di tengah.', labelEn: 'Red-White-Black Arab Flags', tipEn: 'Iraq uses green Arabic script; Syria uses two green stars; Yemen has a plain white middle band.', countryIds: ['IRQ', 'SYR', 'YEM'] },
  { id: 'iran-tajik', label: 'Merah-Putih-Hijau Asia', tip: 'Iran menambahkan lambang merah di tengah; Tajikistan menampilkan mahkota dan tujuh bintang di pita putih.', labelEn: 'Red-White-Green Asia', tipEn: 'Iran adds a red emblem in the center; Tajikistan shows a crown and seven stars on the white band.', countryIds: ['IRN', 'TJK'] },
  { id: 'tur-pak', label: 'Bulan Sabit dan Bintang Merah', tip: 'Turki menaruh bulan sabit dan bintang putih di atas merah; Pakistan menaruhnya di atas hijau tua dengan pita putih di sisi tiang.', labelEn: 'Crescent and Star on Red', tipEn: 'Turkey puts a white crescent and star on red; Pakistan puts them on dark green with a white band at the hoist.', countryIds: ['TUR', 'PAK'] },
  { id: 'jpn-bgd', label: 'Bendera Cakram Tunggal', tip: 'Jepang menaruh cakram merah tua di tengah putih; Bangladesh menggeser matahari merahnya sedikit ke sisi tiang di atas hijau tua.', labelEn: 'Single Disc Flags', tipEn: 'Japan puts a deep red disc centered on white; Bangladesh shifts its red sun slightly toward the hoist on dark green.', countryIds: ['JPN', 'BGD'] },
];

export function getFlagCountries(data = getLoadedData()) {
  const countries = data?.countries ?? [];
  return countries
    .filter((c) => !NO_FLAG_TERRITORY_IDS.has(c.id))
    .map((c) => ({
      ...c,
      flagUrl: `/landing/globeskip/flags/${c.code.toLowerCase()}.svg`,
    }));
}

export function filterFlagRegion(countries, region = 'all') {
  if (region === 'all' || region === 'Asia') return countries;
  return [];
}

export function getDailyFlagQuiz(dateIso, data = getLoadedData()) {
  const all = getFlagCountries(data);
  const dayNumber = dayNumberFromIso(dateIso);
  const rng = mulberry32(fnv1a(`globeskip-flag-daily:v2:${dateIso}`));
  const countries = shuffleWithRng(all, rng).slice(0, 5);
  return { dayNumber, dateIso, countries };
}

export function getRandomFlagCountry({ region = 'all', confusableOnly = false, excludeIds = [] } = {}, data = getLoadedData()) {
  const all = getFlagCountries(data);
  const byId = new Map(all.map((c) => [c.id, c]));
  let pool = confusableOnly
    ? Array.from(new Set(FLAG_CONFUSABLES.flatMap((g) => g.countryIds))).map((id) => byId.get(id)).filter(Boolean)
    : filterFlagRegion(all, region);
  const excl = new Set(excludeIds);
  const avail = pool.filter((c) => !excl.has(c.id));
  const src = avail.length > 0 ? avail : pool;
  return src[Math.floor(Math.random() * src.length)] ?? all[0];
}

export function getConfusableTipForCountry(countryId) {
  return FLAG_CONFUSABLES.find((g) => g.countryIds.includes(countryId)) ?? null;
}

export function evaluateFlagGuess(pickedCountry, targetCountry) {
  if (pickedCountry.id === targetCountry.id) {
    return { country: pickedCountry, isCorrect: true, distanceKm: 0, compass: 'TARGET', arrow: '✓', sameContinent: true };
  }
  const distanceKm = Math.round(haversineKm(pickedCountry.centroid, targetCountry.centroid));
  const compass = compassLabel(initialBearingDeg(pickedCountry.centroid, targetCountry.centroid));
  return {
    country: pickedCountry,
    isCorrect: false,
    distanceKm,
    compass,
    arrow: COMPASS_ARROWS[compass] ?? '•',
    sameContinent: pickedCountry.continent === targetCountry.continent,
  };
}

export function scoreFlagRound(triesUsed, solved) {
  if (!solved) return 0;
  return triesUsed <= 1 ? 1000 : triesUsed === 2 ? 700 : 450;
}

export function getFlagRank(totalScore) {
  const en = getLocale() === 'en';
  if (totalScore >= 4600) return { tier: 'S', label: en ? 'Vexillology Expert' : 'Ahli Veksiologi' };
  if (totalScore >= 3700) return { tier: 'A', label: en ? 'Asia Envoy' : 'Utusan Asia' };
  if (totalScore >= 2600) return { tier: 'B', label: en ? 'Flag Navigator' : 'Navigator Bendera' };
  if (totalScore >= 1400) return { tier: 'C', label: en ? 'Atlas Cadet' : 'Kadet Atlas' };
  return { tier: 'D', label: en ? 'First Voyage' : 'Pelayaran Pertama' };
}
