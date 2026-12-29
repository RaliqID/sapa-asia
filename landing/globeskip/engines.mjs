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
  formatPop,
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

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const NO_FLAG_TERRITORY_IDS = new Set([
  'HKG', 'PRI', 'CUW', 'ABW', 'BMU', 'GRL', 'FRO', 'NCL', 'PYF', 'GUM',
]);

// ---------------------------------------------------------------------------
// 1. ROUTE HOP ENGINE (5-stop world relay)
// ---------------------------------------------------------------------------

export const HOP_DIFFICULTIES = ['easy', 'medium', 'medium', 'hard', 'hard'];
export const JOURNEY_LEGS_COUNT = HOP_DIFFICULTIES.length;

const JOURNEY_RULES = [
  { difficulty: 'easy', minDirectKm: 1350, maxDirectKm: 2650, safeHopKm: 720, maxBfsSteps: 6, maxDetourRatio: 1.45 },
  { difficulty: 'medium', minDirectKm: 3000, maxDirectKm: 5600, safeHopKm: 1300, maxBfsSteps: 6, maxDetourRatio: 1.45 },
  { difficulty: 'medium', minDirectKm: 3000, maxDirectKm: 5800, safeHopKm: 1300, maxBfsSteps: 6, maxDetourRatio: 1.45 },
  { difficulty: 'hard', minDirectKm: 6400, maxDirectKm: 13200, safeHopKm: 2450, maxBfsSteps: 8, maxDetourRatio: 1.55 },
  { difficulty: 'hard', minDirectKm: 6800, maxDirectKm: 13800, safeHopKm: 2450, maxBfsSteps: 8, maxDetourRatio: 1.55 },
];

const LAND_BRIDGES = [
  { id: 'bridge:grl-sw', lat: 64.2, lon: -50.5 },
  { id: 'bridge:grl-se', lat: 66, lon: -38.5 },
  { id: 'bridge:isl', lat: 64.8, lon: -18.5 },
  { id: 'bridge:can-nl', lat: 48.7, lon: -56 },
  { id: 'bridge:can-lb', lat: 53.3, lon: -61 },
  { id: 'bridge:can-nu', lat: 64.5, lon: -69 },
  { id: 'bridge:rus-chu', lat: 65.5, lon: 174 },
  { id: 'bridge:usa-ak', lat: 65, lon: -162.5 },
];

const FALLBACK_CITY_IDS = ['madrid', 'vienna', 'cairo', 'mumbai', 'tokyo', 'seattle'];

const MENA_CODES = new Set(['MA', 'DZ', 'TN', 'LY', 'EG', 'SA', 'AE', 'QA', 'OM', 'KW', 'BH', 'YE', 'JO', 'IL', 'PS', 'LB', 'SY', 'IQ', 'IR', 'TR']);
const SOUTH_ASIA_CODES = new Set(['IN', 'PK', 'BD', 'NP', 'LK', 'BT', 'AF', 'KZ', 'UZ', 'TM', 'KG', 'TJ']);
const EUROPE_EXTRA_CODES = new Set(['CY', 'GE', 'AM', 'AZ']);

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

  for (const b of LAND_BRIDGES) {
    if (findPolygonAtCoord(b.lat, b.lon)) {
      indexById.set(b.id, nodes.length);
      nodes.push(b);
    }
  }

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
  if (MENA_CODES.has(code)) return 'mena';
  if (SOUTH_ASIA_CODES.has(code)) return 'south-asia';
  if (EUROPE_EXTRA_CODES.has(code)) return 'europe';
  if (code === 'RU') return city.lon < 60 ? 'europe' : 'east-asia';
  const cont = data.polyByCode.get(code)?.continent;
  if (cont === 'North America') return 'north-america';
  if (cont === 'South America') return 'south-america';
  if (cont === 'Oceania') return 'oceania';
  if (cont === 'Europe') return 'europe';
  if (cont === 'Africa') return 'africa';
  if (cont === 'Asia') return 'east-asia';
  if (city.lon < -30) return city.lat >= 12 ? 'north-america' : 'south-america';
  return city.lon >= 110 && city.lat < -10 ? 'oceania' : 'east-asia';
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
  const pool = data.featuredCities.filter((c) => c.id !== 'honolulu');
  const prev = chain[chain.length - 1];
  const start = chain[0];
  const prev2 = chain.length >= 2 ? chain[chain.length - 2] : null;
  const prevBearing = prev2 ? initialBearingDeg(prev2, prev) : null;
  const startToPrev = haversineKm(start, prev);

  const minD = relaxed ? Math.round(0.82 * rule.minDirectKm) : rule.minDirectKm;
  const maxD = relaxed ? Math.round(1.15 * rule.maxDirectKm) : rule.maxDirectKm;
  const safeHop = relaxed ? diffCfg.maxHopKm - 10 : rule.safeHopKm;
  const maxDetour = relaxed ? rule.maxDetourRatio + 0.12 : rule.maxDetourRatio;
  const minPrevDist = relaxed ? (legIdx >= 3 ? 2400 : 1500) : legIdx === 1 ? 2200 : legIdx === 2 ? 2700 : 3800;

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
    if (legIdx >= 1 && legIdx <= 3 && distFromStart > startToPrev + 900) score += 8;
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
  if (difficulty === 'hard') return 'world';
  const lat = (start.lat + target.lat) / 2;
  const lon = (start.lon + target.lon) / 2;
  if (difficulty === 'medium') {
    if (lon < -30) return lat >= 12 ? 'cont-namerica' : 'cont-samerica';
    if (lon <= 50 && lat >= 34) return 'cont-europe';
    if (lon <= 55 && lat < 34) return 'cont-africa';
    return 'cont-asia';
  }
  if (lon < -30) return lat >= 12 ? (lon > -98 ? 'us-east' : 'us-west') : 'sa-south';
  if (lon <= 45 && lat >= 34) return lat >= 49 ? 'north-central-eu' : lon >= 14 ? 'med-balkans' : 'west-europe';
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
  const pool = data.featuredCities.filter((c) => c.id !== 'honolulu');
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
    const pool = data.featuredCities.filter((c) => c.id !== 'honolulu');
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
  const pool = data.featuredCities.filter((c) => c.id !== 'honolulu');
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
  if (distKm <= 260) {
    const countryName = poly?.name ?? near.country;
    const code = poly?.code ?? near.code;
    return {
      title: `Dekat ${near.name}, ${countryName}`,
      shortLabel: `Dekat ${near.name}`,
      country: countryName,
      code,
      highlight: `${distKm} km dari ${near.name} · ${near.highlight}`,
      kind: 'near-city',
      distanceToNamedKm: distKm,
    };
  }
  const countryName = poly?.name ?? near.country;
  const code = poly?.code ?? near.code;
  const subregion = subregionLabel(poly?.subregion ?? 'Open Overland');
  return {
    title: `Pedalaman ${countryName}`,
    shortLabel: countryName,
    country: countryName,
    code,
    highlight: `Hamparan daratan terpencil di ${subregion}, ${formatKm(distKm)} dari ${near.name}.`,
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
  const trend =
    leg.delta === 'ARRIVED'
      ? 'TERKUNCI'
      : leg.delta === 'WARMER'
      ? 'MENDEKAT'
      : leg.delta === 'COLDER'
      ? 'MENJAUH'
      : 'TETAP';
  switch (leg.thermal) {
    case 'ARRIVED':
      return { bars: 5, trend: 'TERKUNCI', strengthLabel: 'TARGET TERKUNCI', barColor: '#10b25a', badgeBg: '#edf9f2', badgeText: '#10b25a' };
    case 'SCORCHING':
      return { bars: 5, trend, strengthLabel: 'MENGUNCI', barColor: '#ff3344', badgeBg: '#fff0f1', badgeText: '#d91f32' };
    case 'HOT':
      return { bars: 4, trend, strengthLabel: 'KUAT', barColor: '#e65c00', badgeBg: '#fff5eb', badgeText: '#c44900' };
    case 'WARM':
      return { bars: 3, trend, strengthLabel: 'SEDANG', barColor: '#c49600', badgeBg: '#fffbe6', badgeText: '#856500' };
    case 'COOL':
      return { bars: 2, trend, strengthLabel: 'LEMAH', barColor: '#0d8a8a', badgeBg: '#eef8f8', badgeText: '#0a6c6c' };
    default:
      return { bars: 1, trend, strengthLabel: 'SAMAR', barColor: '#2a5bff', badgeBg: '#eef3ff', badgeText: '#2a5bff' };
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
  if (!evaluation.isJourneyComplete) {
    return { tier: 'C', label: 'Sedang Berjalan', badgeClass: 'bg-[#f4efe2] text-[#0b0b0b]' };
  }
  const eff = evaluation.overallEfficiencyPct;
  if (eff >= 88) return { tier: 'S', label: 'Legenda Globe', badgeClass: 'bg-[#10b25a] text-[#fffdf5]' };
  if (eff >= 76) return { tier: 'A', label: 'Navigator Andal', badgeClass: 'bg-[#ffe600] text-[#0b0b0b]' };
  if (eff >= 62) return { tier: 'B', label: 'Pelompat Dunia', badgeClass: 'bg-[#ebe5d4] text-[#0b0b0b]' };
  if (eff >= 46) return { tier: 'C', label: 'Penjelajah Pemandangan', badgeClass: 'bg-[#f4efe2] text-[#0b0b0b]' };
  return { tier: 'D', label: 'Penjelajah Jalur Jauh', badgeClass: 'bg-[#f4efe2] text-[#7a776e]' };
}

export function buildJourneyShareText({ title, evaluation, rankNumber }) {
  const rank = getJourneyRank(evaluation);
  const legLines = evaluation.legEvaluations.map((ev, i) => {
    const d = ev.ride.difficulty === 'easy' ? 'Mudah' : ev.ride.difficulty === 'medium' ? 'Sedang' : 'Sulit';
    return `${i + 1}[${d}] ${ev.startCity.name}→${ev.targetCity.name} · ${formatKm(ev.totalDistanceKm)}`;
  });
  const rankPart = typeof rankNumber === 'number' && rankNumber > 0 ? ` · #${rankNumber} Hari Ini` : '';
  return [
    `🌍 Sapa Asia · ${title} · Relay Dunia 5 Pos${rankPart}`,
    `📏 Total ${formatKm(evaluation.totalDistanceKm)} (${evaluation.overallEfficiencyPct}% efisiensi · Peringkat ${rank.tier})`,
    `🧭 ${evaluation.totalHopsCount} lompatan · ${evaluation.uniqueCountriesCount} negara · ${evaluation.totalHintsUsed} petunjuk`,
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
  const usedContinents = new Set();
  const usedCountries = new Set();

  for (const clue of shuffled) {
    if (picked.length >= 5) break;
    if (usedCountries.has(clue.countryId) || usedContinents.has(clue.country.continent)) continue;
    picked.push(clue);
    usedCountries.add(clue.countryId);
    usedContinents.add(clue.country.continent);
  }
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
    return { country: pickedCountry, isCorrect: true, distanceKm: 0, compass: 'TARGET', arrow: '🎯' };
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
  if (totalScore >= 4400) return { tier: 'S', label: 'Kronikler Agung' };
  if (totalScore >= 3600) return { tier: 'A', label: 'Cendekiawan Dunia' };
  if (totalScore >= 2600) return { tier: 'B', label: 'Detektif Atlas' };
  if (totalScore >= 1600) return { tier: 'C', label: 'Penjelajah Lapangan' };
  return { tier: 'D', label: 'Pelancong Penasaran' };
}

// ---------------------------------------------------------------------------
// 3. HIGHER OR LOWER POPULATION ENGINE
// ---------------------------------------------------------------------------

export const POP_CONSTRAINTS = {
  global: { id: 'global', shortLabel: 'Global', badgeLabel: 'NEGARA APA SAJA', description: 'Negara mana pun di Bumi.' },
  'unique-continents': {
    id: 'unique-continents',
    shortLabel: '5 Benua',
    badgeLabel: '5 BENUA BERBEDA',
    description: 'Kelima pilihanmu harus berada di benua yang berbeda.',
  },
  'mid-cap': {
    id: 'mid-cap',
    shortLabel: 'Di Bawah 200 Jt',
    badgeLabel: 'HANYA DI BAWAH 200 JT',
    description: 'Negara raksasa di atas 200 juta tidak boleh dipilih hari ini.',
  },
  'over-1m': {
    id: 'over-1m',
    shortLabel: 'Negara 1 Jt+',
    badgeLabel: 'HANYA DI ATAS 1 JT JIWA',
    description: 'Hanya negara dengan sedikitnya 1 juta jiwa yang dihitung hari ini.',
  },
  'continent-europe': { id: 'continent-europe', shortLabel: 'Hanya Eropa', badgeLabel: 'HANYA EROPA', description: 'Pilih negara yang berada di Eropa saja.' },
  'continent-africa': { id: 'continent-africa', shortLabel: 'Hanya Afrika', badgeLabel: 'HANYA AFRIKA', description: 'Pilih negara yang berada di Afrika saja.' },
  'continent-asia': { id: 'continent-asia', shortLabel: 'Hanya Asia', badgeLabel: 'HANYA ASIA', description: 'Pilih negara yang berada di Asia saja.' },
  'continent-americas': {
    id: 'continent-americas',
    shortLabel: 'Hanya Amerika',
    badgeLabel: 'HANYA AMERIKA',
    description: 'Pilih negara di Amerika Utara atau Selatan saja.',
  },
  landlocked: {
    id: 'landlocked',
    shortLabel: 'Terkurung Daratan',
    badgeLabel: 'HANYA TERKURUNG DARATAN',
    description: 'Pilih negara yang tidak memiliki garis pantai laut terbuka.',
  },
  island: {
    id: 'island',
    shortLabel: 'Negara Kepulauan',
    badgeLabel: 'HANYA NEGARA KEPULAUAN',
    description: 'Pilih negara pulau atau kepulauan saja.',
  },
};

function normContinent(c) {
  return String(c.continent || '').toLowerCase().includes('seven seas') ? 'Africa' : c.continent;
}

export function matchesPopConstraint(country, constraintId = 'global') {
  switch (constraintId) {
    case 'global':
    case 'unique-continents':
      return true;
    case 'mid-cap':
      return country.popK < 200000;
    case 'over-1m':
      return country.popK >= 1000;
    case 'continent-europe':
      return country.continent === 'Europe';
    case 'continent-africa':
      return normContinent(country) === 'Africa';
    case 'continent-asia':
      return country.continent === 'Asia';
    case 'continent-americas':
      return country.continent === 'North America' || country.continent === 'South America';
    case 'landlocked':
      return Boolean(country.landlocked);
    case 'island':
      return Boolean(country.island);
    default:
      return true;
  }
}

export function validatePopConstraint({ country, constraintId, usedContinents }) {
  if (constraintId === 'unique-continents') {
    const cont = normContinent(country);
    if (usedContinents?.has(cont)) {
      return `Sudah memilih ${continentLabel(cont)} - pilih negara di benua lain!`;
    }
    return null;
  }
  if (matchesPopConstraint(country, constraintId)) return null;
  const c = POP_CONSTRAINTS[constraintId];
  switch (constraintId) {
    case 'mid-cap': return `${country.name} di atas 200 juta - aturan hari ini ${c.shortLabel}!`;
    case 'over-1m': return `${country.name} di bawah 1 juta - aturan hari ini ${c.shortLabel}!`;
    case 'continent-europe': return `${country.name} berada di ${continentLabel(country.continent)} - pilih negara di Eropa hari ini!`;
    case 'continent-africa': return `${country.name} berada di ${continentLabel(country.continent)} - pilih negara di Afrika hari ini!`;
    case 'continent-asia': return `${country.name} berada di ${continentLabel(country.continent)} - pilih negara di Asia hari ini!`;
    case 'continent-americas': return `${country.name} berada di ${continentLabel(country.continent)} - pilih negara di Amerika hari ini!`;
    case 'landlocked': return `${country.name} memiliki garis pantai laut - pilih negara yang terkurung daratan hari ini!`;
    case 'island': return `${country.name} bukan negara kepulauan - pilih negara pulau hari ini!`;
    default: return null;
  }
}

export function countRemainingPopTiers(popK, direction, constraintId = 'global', usedContinents = null, data = getLoadedData()) {
  const countries = data?.countries ?? [];
  if (constraintId === 'unique-continents') {
    const conts = new Set();
    for (const c of countries) {
      if (!(direction === 'higher' ? c.popK > popK : c.popK < popK)) continue;
      const cont = normContinent(c);
      if (!usedContinents?.has(cont)) conts.add(cont);
    }
    return conts.size;
  }
  const pops = new Set();
  for (const c of countries) {
    if (!matchesPopConstraint(c, constraintId)) continue;
    if (direction === 'higher' ? c.popK > popK : c.popK < popK) pops.add(c.popK);
  }
  return pops.size;
}

export function getBestPopHint(popK, direction, constraintId = 'global', usedContinents = null, data = getLoadedData()) {
  const countries = data?.countries ?? [];
  let best = null;
  for (const c of countries) {
    if (!matchesPopConstraint(c, constraintId)) continue;
    if (constraintId === 'unique-continents' && usedContinents?.has(normContinent(c))) continue;
    if (!(direction === 'higher' ? c.popK > popK : c.popK < popK)) continue;
    if (!best || (direction === 'higher' ? c.popK < best.popK : c.popK > best.popK)) {
      best = c;
    }
  }
  return best;
}

export function formatPopPair(a, b) {
  const s1 = formatPop(a);
  const s2 = formatPop(b);
  if (s1 !== s2 || a === b) return [s1, s2];
  const r = (v) => (v >= 1000 ? `${(v / 1000).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')}M` : `${v.toLocaleString('en-US')}K`);
  const r1 = r(a);
  const r2 = r(b);
  if (r1 !== r2) return [r1, r2];
  const p3 = (v) => (v >= 1000 ? `${(v / 1000).toFixed(3)}M` : `${v.toLocaleString('en-US')}K`);
  return [p3(a), p3(b)];
}

export function getDailyPopLadder(dateIso, data = getLoadedData()) {
  const countries = [...(data?.countries ?? [])].sort((a, b) => b.popK - a.popK);
  const dayNumber = dayNumberFromIso(dateIso);
  const direction = dayNumber % 2 === 1 ? 'higher' : 'lower';
  const top5 = new Set(countries.slice(0, 5).map((c) => c.id));
  const bot5 = new Set(countries.slice(-5).map((c) => c.id));
  const rules =
    direction === 'higher'
      ? ['unique-continents', 'mid-cap', 'continent-europe', 'continent-africa', 'continent-asia', 'continent-americas', 'landlocked', 'island']
      : ['over-1m', 'unique-continents', 'continent-europe', 'continent-africa', 'continent-asia', 'continent-americas', 'landlocked', 'island'];

  const rng = mulberry32(fnv1a(`globeskip:pop-daily:v2:${dateIso}`));
  const constraintId = rules[dayNumber % rules.length];
  const minTiers = constraintId === 'unique-continents' ? 5 : 9;
  const viable = countries.filter(
    (c) =>
      !top5.has(c.id) &&
      !bot5.has(c.id) &&
      c.popK >= 1000 &&
      (constraintId === 'global' || constraintId === 'unique-continents' || matchesPopConstraint(c, constraintId)) &&
      !(direction === 'higher' && constraintId === 'unique-continents' && c.popK >= 25000) &&
      !(direction === 'lower' && constraintId === 'unique-continents' && c.popK < 5000) &&
      countRemainingPopTiers(c.popK, direction, constraintId, null, data) >= minTiers
  );
  const fallback = countries.filter((c) => !top5.has(c.id) && !bot5.has(c.id) && c.popK >= 1500);
  const src = viable.length > 0 ? viable : fallback;
  const anchor = src[Math.floor(rng() * src.length)] ?? countries[Math.floor(countries.length / 2)];
  return {
    dateIso,
    dayNumber,
    direction,
    constraint: POP_CONSTRAINTS[constraintId],
    initialAnchor: anchor,
    maxPossibleSteps: countRemainingPopTiers(anchor.popK, direction, constraintId, null, data),
  };
}

export function getRandomPopAnchor({ direction = 'higher', excludeIds = [] } = {}, data = getLoadedData()) {
  const countries = [...(data?.countries ?? [])].sort((a, b) => b.popK - a.popK);
  const top5 = new Set(countries.slice(0, 5).map((c) => c.id));
  const bot5 = new Set(countries.slice(-5).map((c) => c.id));
  const excl = new Set(excludeIds);
  const viable = countries.filter(
    (c) =>
      !top5.has(c.id) &&
      !bot5.has(c.id) &&
      !excl.has(c.id) &&
      c.popK >= (direction === 'higher' ? 1500 : 3000) &&
      countRemainingPopTiers(c.popK, direction, 'global', null, data) >= (direction === 'higher' ? 12 : 20)
  );
  const pool = viable.length > 0 ? viable : countries.filter((c) => !top5.has(c.id) && !bot5.has(c.id));
  return pool[Math.floor(Math.random() * pool.length)] ?? countries[Math.floor(countries.length / 2)];
}

export function evaluatePopLadder({ initialAnchor, direction, pickedIds, targetRounds = 5, constraintId = 'global' }, data = getLoadedData()) {
  const constraint = POP_CONSTRAINTS[constraintId] ?? POP_CONSTRAINTS.global;
  const steps = [];
  const validSteps = [];
  const usedIds = new Set([initialAnchor.id]);
  const usedContinents = new Set();
  let currentAnchor = initialAnchor;
  let totalPopK = 0;
  let status = 'playing';

  for (const id of pickedIds) {
    if (status !== 'playing') break;
    const picked = data.countryById.get(id);
    if (!picked || usedIds.has(picked.id)) continue;

    const roundNumber = steps.length + 1;
    const ruleError = validatePopConstraint({ country: picked, constraintId, usedContinents });
    if (ruleError !== null) {
      const rem = countRemainingPopTiers(currentAnchor.popK, direction, constraintId, usedContinents, data);
      steps.push({
        anchor: currentAnchor,
        direction,
        picked,
        isCorrect: false,
        ruleError,
        diffPopK: picked.popK - currentAnchor.popK,
        roundNumber,
        remainingTiersAfter: rem,
        isDeadEnd: false,
      });
      usedIds.add(picked.id);
      status = 'failed_wrong';
      break;
    }

    const isCorrect = direction === 'higher' ? picked.popK > currentAnchor.popK : picked.popK < currentAnchor.popK;
    if (!isCorrect) {
      const rem = countRemainingPopTiers(currentAnchor.popK, direction, constraintId, usedContinents, data);
      steps.push({
        anchor: currentAnchor,
        direction,
        picked,
        isCorrect: false,
        ruleError: null,
        diffPopK: picked.popK - currentAnchor.popK,
        roundNumber,
        remainingTiersAfter: rem,
        isDeadEnd: false,
      });
      usedIds.add(picked.id);
      status = 'failed_wrong';
      break;
    }

    const nextConts = new Set(usedContinents);
    nextConts.add(normContinent(picked));
    const remAfter = countRemainingPopTiers(picked.popK, direction, constraintId, nextConts, data);
    const validCount = validSteps.length + 1;
    const left = targetRounds !== null ? targetRounds - validCount : 0;
    const isDeadEnd = targetRounds !== null && left > 0 && remAfter < left;

    const stepObj = {
      anchor: currentAnchor,
      direction,
      picked,
      isCorrect: true,
      ruleError: null,
      diffPopK: picked.popK - currentAnchor.popK,
      roundNumber,
      remainingTiersAfter: remAfter,
      isDeadEnd,
    };
    steps.push(stepObj);
    validSteps.push(stepObj);
    usedIds.add(picked.id);
    usedContinents.add(normContinent(picked));
    currentAnchor = picked;
    totalPopK += picked.popK;

    if (targetRounds !== null) {
      if (validCount >= targetRounds) status = 'won';
      else if (isDeadEnd) status = 'failed_dead_end';
    } else if (remAfter === 0) {
      status = 'endless_summit';
    }
  }

  return {
    initialAnchor,
    direction,
    constraint,
    targetRounds,
    steps,
    validSteps,
    currentAnchor,
    totalPopK,
    status,
    finished: status !== 'playing',
    maxPossibleSteps: countRemainingPopTiers(initialAnchor.popK, direction, constraintId, null, data),
    remainingTiersFromCurrent: countRemainingPopTiers(currentAnchor.popK, direction, constraintId, usedContinents, data),
    usedIds,
    usedContinents,
  };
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
  const score = distanceKm <= 25 ? 1000 : Math.max(0, Math.round(1000 * Math.exp(-distanceKm / 1800)));
  const rating =
    distanceKm <= 100
      ? 'TEPAT SASARAN'
      : distanceKm <= 400
      ? 'HEBAT'
      : distanceKm <= 1200
      ? 'DEKAT'
      : distanceKm <= 3000
      ? 'SEWILAYAH'
      : 'JAUH';
  return { city, guess, distanceKm, score, rating };
}

export function getCityRank(totalScore) {
  if (totalScore >= 4600) return { tier: 'S', label: 'Kartografer' };
  if (totalScore >= 4000) return { tier: 'A', label: 'Navigator' };
  if (totalScore >= 3200) return { tier: 'B', label: 'Penunjuk Jalan' };
  if (totalScore >= 2200) return { tier: 'C', label: 'Pelancong' };
  return { tier: 'D', label: 'Penjelajah' };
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
  const rng = mulberry32(fnv1a(`globeskip:outline-flash:v2:${dateIso}`));
  const shuffled = shuffleWithRng(flashPool, rng);
  const picked = [];
  const conts = new Set();
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (conts.has(c.continent)) continue;
    picked.push(c);
    conts.add(c.continent);
  }
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (!picked.some((p) => p.id === c.id)) picked.push(c);
  }
  return { dayNumber, dateIso, countries: picked };
}

export function getRandomOutlineFlash(excludeIds = [], data = getLoadedData()) {
  const { flashPool } = getOutlineCountries(data);
  const excl = new Set(excludeIds);
  const avail = flashPool.filter((c) => !excl.has(c.id));
  const pool = avail.length >= 15 ? avail : flashPool;
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0 || 55);
  const shuffled = shuffleWithRng(pool, rng);
  const picked = [];
  const conts = new Set();
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (conts.has(c.continent)) continue;
    picked.push(c);
    conts.add(c.continent);
  }
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (!picked.some((p) => p.id === c.id)) picked.push(c);
  }
  return picked;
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
  if (totalScore >= 4500) return { tier: 'S', label: 'Atlas Fotografis' };
  if (totalScore >= 3750) return { tier: 'A', label: 'Kartografer Tajam' };
  if (totalScore >= 2750) return { tier: 'B', label: 'Pengamat Perbatasan' };
  if (totalScore >= 1750) return { tier: 'C', label: 'Pengintai Globe' };
  return { tier: 'D', label: 'Pemagang Bentuk' };
}

export function evaluateOutlineClassicGuess(guessCountry, targetCountry) {
  if (guessCountry.id === targetCountry.id || guessCountry.code === targetCountry.code) {
    return { country: guessCountry, isCorrect: true, distanceKm: 0, bearingDeg: 0, compass: 'TARGET', arrow: '🎯', proximityPct: 100 };
  }
  const distanceKm = Math.round(haversineKm(guessCountry.centroid, targetCountry.centroid));
  const bearingDeg = initialBearingDeg(guessCountry.centroid, targetCountry.centroid);
  const compass = compassLabel(bearingDeg);
  const proximityPct = Math.max(0, Math.min(99, Math.round((1 - distanceKm / 18000) * 100)));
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
// 6. 3D FLAG MAP QUIZ ENGINE (189 sovereign SVG flags)
// ---------------------------------------------------------------------------

export const FLAG_CONFUSABLES = [
  { id: 'rou-tcd', label: 'Rumania vs. Chad', tip: 'Chad memakai garis biru laut yang sedikit lebih gelap di sisi tiang daripada Rumania.', countryIds: ['ROU', 'TCD', 'MDA', 'AND'] },
  { id: 'irl-civ', label: 'Irlandia vs. Pantai Gading', tip: 'Irlandia diawali warna hijau di sisi tiang; Pantai Gading diawali warna oranye.', countryIds: ['IRL', 'CIV', 'ITA', 'IND', 'NER'] },
  { id: 'idn-pol', label: 'Indonesia vs. Polandia', tip: 'Indonesia menaruh merah di atas; Polandia menaruh putih di atas.', countryIds: ['IDN', 'POL', 'SGP', 'AUT', 'LVA'] },
  { id: 'nld-lux', label: 'Belanda vs. Luksemburg', tip: 'Luksemburg memakai biru langit di bagian bawah; Belanda memakai biru royal yang lebih pekat.', countryIds: ['NLD', 'LUX', 'FRA', 'RUS', 'PRY'] },
  { id: 'aus-nzl', label: 'Australia vs. Selandia Baru', tip: 'Australia memiliki 6 bintang putih termasuk Commonwealth Star; Selandia Baru memiliki 4 bintang merah bergaris tepi putih.', countryIds: ['AUS', 'NZL', 'FJI'] },
  { id: 'nor-isl', label: 'Bendera Salib Nordik', tip: 'Norwegia berwarna merah dengan salib biru; Islandia membaliknya menjadi biru dengan salib merah.', countryIds: ['NOR', 'ISL', 'DNK', 'SWE', 'FIN'] },
  { id: 'bhr-qat', label: 'Bahrain vs. Qatar', tip: 'Qatar berwarna marun dengan 9 ujung bergerigi; Bahrain berwarna merah terang dengan 5 ujung.', countryIds: ['BHR', 'QAT'] },
  { id: 'svn-svk', label: 'Tricolor Pan-Slavia', tip: 'Periksa lambangnya: Slovakia punya salib ganda di atas tiga bukit; Slovenia menampilkan Gunung Triglav.', countryIds: ['SVN', 'SVK', 'RUS', 'SRB', 'HRV'] },
  { id: 'mli-gin', label: 'Tricolor Vertikal Afrika Barat', tip: 'Mali diawali hijau di kiri; Guinea diawali merah; Senegal menambahkan bintang hijau di tengah.', countryIds: ['MLI', 'GIN', 'SEN', 'CMR', 'GHA'] },
  { id: 'col-ecu-ven', label: 'Tricolor Gran Colombia', tip: 'Kolombia punya pita kuning dua kali lebih tinggi; Venezuela menambahkan lengkungan 8 bintang; Ekuador punya lambang kondor.', countryIds: ['COL', 'ECU', 'VEN'] },
  { id: 'central-america', label: 'Biru-Putih-Biru Amerika', tip: 'Honduras menampilkan 5 bintang pirus; Argentina punya Matahari Mei berwarna emas; Guatemala memakai pita vertikal.', countryIds: ['SLV', 'HND', 'NIC', 'ARG', 'GTM'] },
  { id: 'pan-arab-chevron', label: 'Bendera Chevron Arab', tip: 'Yordania menaruh bintang putih bermata 7 di dalam segitiga merah; Palestina tanpa bintang.', countryIds: ['JOR', 'PSX', 'KWT', 'SDN', 'ARE'] },
  { id: 'pan-arab-tricolor', label: 'Bendera Arab Merah-Putih-Hitam', tip: 'Mesir memakai Elang Salahuddin berwarna emas; Irak memakai tulisan Arab hijau; Yaman berwarna putih polos di tengah.', countryIds: ['EGY', 'IRQ', 'SYR', 'YEM'] },
  { id: 'stars-stripes', label: 'Keluarga Bintang dan Garis', tip: 'Liberia punya satu bintang; Malaysia menambahkan bulan sabit dan bintang bermata 14.', countryIds: ['USA', 'LBR', 'MYS', 'CHL'] },
  { id: 'cri-tha', label: 'Kosta Rika vs. Thailand', tip: 'Kosta Rika menaruh merah di tengah dan biru di luar; Thailand membaliknya dengan biru di tengah.', countryIds: ['CRI', 'THA'] },
  { id: 'hun-bgr', label: 'Bendera Merah-Putih-Hijau Horizontal', tip: 'Hungaria menaruh merah di atas; Bulgaria menaruh putih di atas; Iran menambahkan tulisan dan lambang merah.', countryIds: ['HUN', 'BGR', 'IRN', 'TJK'] },
  { id: 'tun-tur', label: 'Bendera Bulan Sabit dan Bintang Merah', tip: 'Tunisia membingkai bulan sabit merah dalam cakram putih di tengah; Turki menaruh bulan sabit putih langsung di atas merah.', countryIds: ['TUN', 'TUR', 'PAK', 'DZA'] },
  { id: 'hti-lie', label: 'Bendera Biru-Merah Horizontal', tip: 'Liechtenstein memiliki mahkota emas di kiri atas; Haiti menampilkan kotak lambang putih di tengah.', countryIds: ['HTI', 'LIE'] },
  { id: 'bel-deu', label: 'Bendera Hitam-Kuning-Merah', tip: 'Belgia memakai pita vertikal; Jerman memakai pita horizontal.', countryIds: ['BEL', 'DEU'] },
  { id: 'jpn-bgd', label: 'Bendera Cakram Tunggal', tip: 'Jepang menaruh cakram merah tua di tengah putih; Bangladesh menggeser matahari merahnya sedikit ke sisi tiang di atas hijau tua.', countryIds: ['JPN', 'BGD'] },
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
  if (region === 'all') return countries;
  if (region === 'Americas') return countries.filter((c) => c.continent === 'North America' || c.continent === 'South America');
  return countries.filter((c) => c.continent === region);
}

export function getDailyFlagQuiz(dateIso, data = getLoadedData()) {
  const all = getFlagCountries(data);
  const dayNumber = dayNumberFromIso(dateIso);
  const rng = mulberry32(fnv1a(`globeskip-flag-daily:v1:${dateIso}`));
  const shuffled = shuffleWithRng(all, rng);
  const picked = [];
  const conts = new Set();
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (conts.has(c.continent)) continue;
    picked.push(c);
    conts.add(c.continent);
  }
  for (const c of shuffled) {
    if (picked.length >= 5) break;
    if (!picked.some((p) => p.id === c.id)) picked.push(c);
  }
  return { dayNumber, dateIso, countries: picked };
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
    return { country: pickedCountry, isCorrect: true, distanceKm: 0, compass: 'TARGET', arrow: '🎯', sameContinent: true };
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
  if (totalScore >= 4600) return { tier: 'S', label: 'Ahli Veksiologi' };
  if (totalScore >= 3700) return { tier: 'A', label: 'Utusan Dunia' };
  if (totalScore >= 2600) return { tier: 'B', label: 'Navigator Bendera' };
  if (totalScore >= 1400) return { tier: 'C', label: 'Kadet Atlas' };
  return { tier: 'D', label: 'Pelayaran Pertama' };
}

// ---------------------------------------------------------------------------
// 7. RARE PICKS ENGINE (Multi-answer rarity scoring)
// ---------------------------------------------------------------------------

export const RARE_CLUES = [
  { id: 'eu-small', clue: 'Pilih negara Eropa dengan penduduk kurang dari 5 juta jiwa.', accepts: (c) => c.continent === 'Europe' && c.popK < 5000 },
  { id: 'af-inland', clue: 'Temukan negara yang terkurung daratan di Afrika.', accepts: (c) => c.continent === 'Africa' && c.landlocked },
  { id: 'as-big', clue: 'Temukan negara di Asia dengan penduduk lebih dari 50 juta jiwa.', accepts: (c) => c.continent === 'Asia' && c.popK > 50000 },
  { id: 'sa-small', clue: 'Pilih negara Amerika Selatan dengan penduduk kurang dari 20 juta jiwa.', accepts: (c) => c.continent === 'South America' && c.popK < 20000 },
  { id: 'na-small', clue: 'Temukan negara di Amerika Utara, termasuk Karibia, dengan penduduk kurang dari 10 juta jiwa.', accepts: (c) => c.continent === 'North America' && c.popK < 10000 },
  { id: 'eu-inland', clue: 'Pilih negara yang terkurung daratan di Eropa.', accepts: (c) => c.continent === 'Europe' && c.landlocked },
  { id: 'af-big', clue: 'Pilih negara Afrika dengan penduduk lebih dari 40 juta jiwa.', accepts: (c) => c.continent === 'Africa' && c.popK > 40000 },
  { id: 'as-inland', clue: 'Temukan negara yang terkurung daratan di Asia.', accepts: (c) => c.continent === 'Asia' && c.landlocked },
  { id: 'oc-small', clue: 'Pilih negara di Oseania dengan penduduk kurang dari 2 juta jiwa.', accepts: (c) => c.continent === 'Oceania' && c.popK < 2000 },
  { id: 'giants', clue: 'Temukan negara dengan penduduk lebih dari 100 juta jiwa.', accepts: (c) => c.popK > 100000 },
  { id: 'tiny-inland', clue: 'Temukan negara terkurung daratan dengan penduduk kurang dari 3 juta jiwa.', accepts: (c) => c.landlocked && c.popK < 3000 },
  { id: 'tiny-coast', clue: 'Temukan negara dengan garis pantai laut dan penduduk kurang dari 1 juta jiwa.', accepts: (c) => !c.landlocked && c.popK < 1000 },
  { id: 'large-inland', clue: 'Temukan negara terkurung daratan dengan penduduk lebih dari 15 juta jiwa.', accepts: (c) => c.landlocked && c.popK > 15000 },
  { id: 'eu-coast', clue: 'Temukan negara Eropa dengan garis pantai dan penduduk lebih dari 15 juta jiwa.', accepts: (c) => c.continent === 'Europe' && !c.landlocked && c.popK > 15000 },
  { id: 'af-coast', clue: 'Temukan negara pesisir di Afrika dengan penduduk kurang dari 10 juta jiwa.', accepts: (c) => c.continent === 'Africa' && !c.landlocked && c.popK < 10000 },
  { id: 'island-big', clue: 'Pilih negara kepulauan dengan penduduk lebih dari 20 juta jiwa.', accepts: (c) => c.island && c.popK > 20000 },
  { id: 'island-small', clue: 'Temukan negara kepulauan dengan penduduk kurang dari 500.000 jiwa.', accepts: (c) => c.island && c.popK < 500 },
  { id: 'south-hem-small', clue: 'Temukan negara di Belahan Bumi Selatan dengan penduduk kurang dari 15 juta jiwa.', accepts: (c) => c.centroid.lat < 0 && c.popK < 15000 },
  { id: 'south-hem-big', clue: 'Pilih negara di Belahan Bumi Selatan dengan penduduk lebih dari 25 juta jiwa.', accepts: (c) => c.centroid.lat < 0 && c.popK > 25000 },
  { id: 'eu-mid', clue: 'Pilih negara Eropa dengan penduduk 5 hingga 20 juta jiwa.', accepts: (c) => c.continent === 'Europe' && c.popK >= 5000 && c.popK <= 20000 },
  { id: 'eu-north', clue: 'Temukan negara Eropa yang berpusat di utara lintang 55°LU.', accepts: (c) => c.continent === 'Europe' && c.centroid.lat > 55 },
  { id: 'as-small', clue: 'Pilih negara Asia dengan penduduk kurang dari 5 juta jiwa.', accepts: (c) => c.continent === 'Asia' && c.popK < 5000 },
  { id: 'as-island', clue: 'Temukan negara kepulauan di Asia.', accepts: (c) => c.continent === 'Asia' && c.island },
  { id: 'as-small-inland', clue: 'Temukan negara terkurung daratan di Asia dengan penduduk kurang dari 15 juta jiwa.', accepts: (c) => c.continent === 'Asia' && c.landlocked && c.popK < 15000 },
  { id: 'af-island', clue: 'Temukan negara kepulauan di Afrika.', accepts: (c) => c.continent === 'Africa' && c.island },
  { id: 'af-south-hem', clue: 'Pilih negara Afrika yang berpusat di selatan Khatulistiwa.', accepts: (c) => c.continent === 'Africa' && c.centroid.lat < 0 },
  { id: 'sa-coast', clue: 'Pilih negara pesisir di Amerika Selatan.', accepts: (c) => c.continent === 'South America' && !c.landlocked },
  { id: 'na-island', clue: 'Temukan negara kepulauan di Amerika Utara atau Karibia.', accepts: (c) => c.continent === 'North America' && c.island },
  { id: 'na-mainland', clue: 'Temukan negara daratan utama (bukan pulau) di Amerika Utara atau Tengah.', accepts: (c) => c.continent === 'North America' && !c.island },
  { id: 'equator-band', clue: 'Temukan negara yang berpusat dalam 10° dari Khatulistiwa.', accepts: (c) => Math.abs(c.centroid.lat) <= 10 },
  { id: 'starts-s', clue: 'Temukan negara yang nama Inggrisnya diawali huruf S.', accepts: (c) => c.name.startsWith('S') },
  { id: 'starts-m', clue: 'Temukan negara yang nama Inggrisnya diawali huruf M.', accepts: (c) => c.name.startsWith('M') },
  { id: 'starts-c', clue: 'Temukan negara yang nama Inggrisnya diawali huruf C.', accepts: (c) => c.name.startsWith('C') },
  { id: 'starts-b', clue: 'Temukan negara yang nama Inggrisnya diawali huruf B.', accepts: (c) => c.name.startsWith('B') },
  { id: 'multi-word-name', clue: 'Temukan negara yang nama Inggrisnya terdiri dari dua kata atau lebih.', accepts: (c) => c.name.includes(' ') },
  { id: 'west-hem-small', clue: 'Temukan negara di Belahan Bumi Barat dengan penduduk kurang dari 5 juta jiwa.', accepts: (c) => c.centroid.lon < 0 && c.popK < 5000 },
];

const RARE_CLUE_BY_ID = new Map(RARE_CLUES.map((c) => [c.id, c]));
const RARE_NAME_OVERRIDES = {
  COD: 'Democratic Republic of the Congo',
  COG: 'Republic of the Congo',
  SDS: 'South Sudan',
  DOM: 'Dominican Republic',
  CAF: 'Central African Republic',
  BIH: 'Bosnia and Herzegovina',
  GNQ: 'Equatorial Guinea',
  SLB: 'Solomon Islands',
  VCT: 'Saint Vincent and the Grenadines',
  ATG: 'Antigua and Barbuda',
  SWZ: 'Eswatini',
  USA: 'United States',
};
const RARE_ALIASES = {
  USA: ['us', 'usa', 'america', 'united states of america'],
  GBR: ['uk', 'britain', 'great britain', 'england'],
  ARE: ['uae', 'emirates'],
  COD: ['drc', 'dr congo', 'congo kinshasa'],
  COG: ['congo brazzaville'],
  CZE: ['czech republic'],
  CIV: ['ivory coast', 'cote divoire'],
  NLD: ['holland'],
  KOR: ['south korea', 'rok'],
  PRK: ['north korea', 'dprk'],
  SWZ: ['swaziland', 'eswatini'],
  MKD: ['macedonia'],
  TUR: ['turkiye', 'turkey'],
  MMR: ['burma'],
  CPV: ['cape verde'],
  TLS: ['east timor'],
  BIH: ['bosnia'],
  DOM: ['dominican rep'],
  CAF: ['car'],
  STP: ['sao tome'],
};

let cachedRarePool = null;
export function getRareCountries(data = getLoadedData()) {
  if (cachedRarePool) return cachedRarePool;
  if (!data) return { countries: [], byId: new Map(), searchIndex: [] };
  const countries = data.countries
    .filter((c) => !NO_FLAG_TERRITORY_IDS.has(c.id))
    .map((c) => (c.id === 'MUS' || c.id === 'SYC' ? { ...c, continent: 'Africa' } : c))
    .map((c) => ({ ...c, name: RARE_NAME_OVERRIDES[c.id] ?? c.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
  const byId = new Map(countries.map((c) => [c.id, c]));
  const searchIndex = countries.map((c) => ({
    country: c,
    tokens: [
      normalizeText(c.name),
      c.code.toLowerCase(),
      c.id.toLowerCase(),
      ...(RARE_ALIASES[c.id] ?? []).map(normalizeText),
    ],
  }));
  cachedRarePool = { countries, byId, searchIndex };
  return cachedRarePool;
}

export function searchRareCountries(query, limit = 10, data = getLoadedData()) {
  const { countries, searchIndex } = getRareCountries(data);
  const q = normalizeText(query);
  if (!q) return countries.slice(0, limit);
  const exact = [], prefix = [], inc = [];
  for (const row of searchIndex) {
    if (row.tokens.some((t) => t === q)) exact.push(row.country);
    else if (row.tokens.some((t) => t.startsWith(q))) prefix.push(row.country);
    else if (row.tokens.some((t) => t.includes(q))) inc.push(row.country);
  }
  return [...exact, ...prefix, ...inc].slice(0, limit);
}

export function createRareSession(mode = 'daily', dateIso = '', excludeClueIds = []) {
  const seed = mode === 'daily' ? fnv1a(`globeskip:rare-picks:v1:${dateIso}`) : ((Math.random() * 0xffffffff) >>> 0 || 2026);
  const rng = mulberry32(seed);
  const excl = new Set(excludeClueIds);
  const avail = RARE_CLUES.filter((c) => !excl.has(c.id));
  const pool = avail.length >= 5 ? avail : RARE_CLUES;
  const picked = shuffleWithRng(pool, rng).slice(0, 5);
  return {
    mode,
    dateIso,
    clueIds: picked.map((c) => c.id),
    results: [],
  };
}

export function getRareClue(clueId) {
  return RARE_CLUE_BY_ID.get(clueId) ?? null;
}

export function scoreRarePick(rankFromSmallest, totalMatches) {
  return 500 + Math.round((500 * (totalMatches - rankFromSmallest)) / (totalMatches + 5));
}

export function evaluateRarePick(clueId, countryId, data = getLoadedData()) {
  const clue = RARE_CLUE_BY_ID.get(clueId);
  const { countries, byId } = getRareCountries(data);
  const country = byId.get(countryId);
  if (!clue || !country) return null;
  const qualifying = countries.filter(clue.accepts).sort((a, b) => a.popK - b.popK || a.name.localeCompare(b.name, 'en'));
  const idx = qualifying.findIndex((c) => c.id === countryId);
  if (idx < 0) {
    return { valid: false, country, clue, points: 0, rankFromSmallest: null, totalMatches: qualifying.length };
  }
  const rankFromSmallest = idx + 1;
  const points = scoreRarePick(rankFromSmallest, qualifying.length);
  return {
    valid: true,
    country,
    clue,
    points,
    rankFromSmallest,
    totalMatches: qualifying.length,
    rarestSample: qualifying.filter((c) => c.id !== countryId).slice(0, 4),
  };
}

export function findRareExamples(clueId, excludeId, count = 4, roundSeed = 0, data = getLoadedData()) {
  const clue = RARE_CLUE_BY_ID.get(clueId);
  if (!clue) return [];
  const { countries } = getRareCountries(data);
  return countries
    .filter((c) => clue.accepts(c) && c.id !== excludeId)
    .sort((a, b) => fnv1a(`${clueId}:${roundSeed}:${a.id}`) - fnv1a(`${clueId}:${roundSeed}:${b.id}`))
    .slice(0, count);
}

export function getRareRank(totalScore) {
  if (totalScore >= 4400) return { tier: 'S', label: 'Pemburu Permata Tersembunyi' };
  if (totalScore >= 3600) return { tier: 'A', label: 'Jagoan Atlas Tersembunyi' };
  if (totalScore >= 2600) return { tier: 'B', label: 'Penjelajah Unik' };
  if (totalScore >= 1600) return { tier: 'C', label: 'Pengembara Atlas' };
  return { tier: 'D', label: 'Ekspedisi Pertama' };
}
