import { fnv1a, mulberry32, todayIso } from './data-loader.mjs';

const ROUTE_KEY = 'globeskip:v1';
const ROUTE_FALLBACK_KEY = 'globehop:v1';
const MINI_KEY = 'globeskip:minigames:v1';
const OUTLINE_CLASSIC_KEY = 'globeskip:outline-classic:v1';
const FLAG_QUIZ_KEY = 'globeskip:flag-quiz:v1';
const RARE_RUN_KEY = 'globeskip:rare-run:v1';
const LEADERBOARD_KEY = 'globeskip:offline-leaderboard:v1';

const DEFAULT_ROUTE_STATE = {
  dailyRides: {},
  dailyJourneys: {},
  stats: {
    completedRides: 0,
    currentStreak: 0,
    bestEfficiencyPct: 0,
    lastCompletedDateIso: null,
  },
  playerName: '',
  submittedRuns: {},
  submittedJourneys: {},
};

const DEFAULT_MINI_STATE = {
  cityGuesserDaily: {},
  outlineDaily: {},
  outlineFlashDaily: {},
  populationDaily: {},
  popGlobeDaily: {},
  popLadderDaily: {},
  globeHuntDaily: {},
  globeHuntTriviaDaily: {},
  globeHuntSeenIds: [],
  populationBestStreak: 0,
  popGlobeBestStreak: 0,
  outlineBestStreak: 0,
  outlineFlashBestScore: 0,
  globeHuntBestScore: 0,
  outlinePlayerName: '',
  popPlayerName: '',
};

const listeners = new Set();

function notifyAll() {
  for (const fn of listeners) fn();
}

export function subscribeStores(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function safeGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, val) {
  try {
    window.localStorage.setItem(key, val);
  } catch {}
}

export function readRouteState() {
  const raw = safeGet(ROUTE_KEY) ?? safeGet(ROUTE_FALLBACK_KEY);
  const date = todayIso();
  if (!raw) return { todayIso: date, data: structuredClone(DEFAULT_ROUTE_STATE) };
  try {
    const t = JSON.parse(raw);
    if (!isPlainObject(t)) return { todayIso: date, data: structuredClone(DEFAULT_ROUTE_STATE) };
    return {
      todayIso: date,
      data: {
        dailyRides: isPlainObject(t.dailyRides) ? t.dailyRides : {},
        dailyJourneys: isPlainObject(t.dailyJourneys) ? t.dailyJourneys : {},
        stats: {
          completedRides: Number(t.stats?.completedRides) || 0,
          currentStreak: Number(t.stats?.currentStreak) || 0,
          bestEfficiencyPct: Number(t.stats?.bestEfficiencyPct) || 0,
          lastCompletedDateIso:
            typeof t.stats?.lastCompletedDateIso === 'string' ? t.stats.lastCompletedDateIso : null,
        },
        playerName: typeof t.playerName === 'string' ? t.playerName.slice(0, 24) : '',
        submittedRuns: isPlainObject(t.submittedRuns) ? t.submittedRuns : {},
        submittedJourneys: isPlainObject(t.submittedJourneys) ? t.submittedJourneys : {},
      },
    };
  } catch {
    return { todayIso: date, data: structuredClone(DEFAULT_ROUTE_STATE) };
  }
}

export function writeRouteState(data) {
  safeSet(ROUTE_KEY, JSON.stringify(data));
  notifyAll();
}

export function saveDailyJourney(dateIso, journey) {
  const { data } = readRouteState();
  const prev = data.dailyJourneys[dateIso];
  const justCompleted = Boolean(journey.completed) && !prev?.completed;
  let stats = { ...data.stats };
  if (justCompleted) {
    const last = stats.lastCompletedDateIso;
    const isOlder = Boolean(last && dateIso < last);
    let currentStreak = stats.currentStreak;
    if (!isOlder) {
      if (last === dateIso) {
        currentStreak = Math.max(1, stats.currentStreak);
      } else if (last) {
        const diffDays = Math.round(
          (Date.parse(`${dateIso}T00:00:00Z`) - Date.parse(`${last}T00:00:00Z`)) / 864e5
        );
        currentStreak = diffDays === 1 ? stats.currentStreak + 1 : 1;
      } else {
        currentStreak = 1;
      }
    }
    stats = {
      completedRides: stats.completedRides + 1,
      currentStreak,
      bestEfficiencyPct: Math.max(stats.bestEfficiencyPct, journey.overallEfficiencyPct || 0),
      lastCompletedDateIso: isOlder ? last : dateIso,
    };
  }
  writeRouteState({
    ...data,
    dailyJourneys: { ...data.dailyJourneys, [dateIso]: journey },
    stats,
  });
}

export function setRoutePlayerName(name) {
  const clean = Array.from(String(name || '').trim()).slice(0, 24).join('').trim();
  const { data } = readRouteState();
  if (data.playerName === clean) return;
  writeRouteState({ ...data, playerName: clean });
}

export function saveSubmittedJourney(dateIso, record) {
  const { data } = readRouteState();
  const submitted = { ...data.submittedJourneys, [dateIso]: record };
  const keys = Object.keys(submitted);
  if (keys.length > 60) {
    for (const k of keys.slice(0, keys.length - 60)) delete submitted[k];
  }
  writeRouteState({ ...data, submittedJourneys: submitted });
}

export function readMiniState() {
  const raw = safeGet(MINI_KEY);
  const date = todayIso();
  if (!raw) return { todayIso: date, data: structuredClone(DEFAULT_MINI_STATE) };
  try {
    const t = JSON.parse(raw);
    if (!isPlainObject(t)) return { todayIso: date, data: structuredClone(DEFAULT_MINI_STATE) };
    return {
      todayIso: date,
      data: {
        cityGuesserDaily: isPlainObject(t.cityGuesserDaily) ? t.cityGuesserDaily : {},
        outlineDaily: isPlainObject(t.outlineDaily) ? t.outlineDaily : {},
        outlineFlashDaily: isPlainObject(t.outlineFlashDaily) ? t.outlineFlashDaily : {},
        populationDaily: isPlainObject(t.populationDaily) ? t.populationDaily : {},
        popGlobeDaily: isPlainObject(t.popGlobeDaily) ? t.popGlobeDaily : {},
        popLadderDaily: isPlainObject(t.popLadderDaily) ? t.popLadderDaily : {},
        globeHuntDaily: isPlainObject(t.globeHuntDaily) ? t.globeHuntDaily : {},
        globeHuntTriviaDaily: isPlainObject(t.globeHuntTriviaDaily) ? t.globeHuntTriviaDaily : {},
        globeHuntSeenIds: Array.isArray(t.globeHuntSeenIds)
          ? Array.from(new Set(t.globeHuntSeenIds.filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 64))).slice(-2500)
          : [],
        populationBestStreak: Number(t.populationBestStreak) || 0,
        popGlobeBestStreak: Number(t.popGlobeBestStreak) || 0,
        outlineBestStreak: Number(t.outlineBestStreak) || 0,
        outlineFlashBestScore: Number(t.outlineFlashBestScore) || 0,
        globeHuntBestScore: Number(t.globeHuntBestScore) || 0,
        outlinePlayerName: typeof t.outlinePlayerName === 'string' ? t.outlinePlayerName.slice(0, 24) : '',
        popPlayerName: typeof t.popPlayerName === 'string' ? t.popPlayerName.slice(0, 24) : '',
      },
    };
  } catch {
    return { todayIso: date, data: structuredClone(DEFAULT_MINI_STATE) };
  }
}

export function writeMiniState(data) {
  safeSet(MINI_KEY, JSON.stringify(data));
  notifyAll();
}

export function addGlobeHuntSeenIds(ids) {
  if (!ids || ids.length === 0) return;
  const { data } = readMiniState();
  const seen = new Set(data.globeHuntSeenIds);
  let changed = false;
  for (const id of ids) {
    if (typeof id === 'string' && id.length > 0 && id.length <= 64 && !seen.has(id)) {
      seen.add(id);
      changed = true;
    }
  }
  if (changed) {
    writeMiniState({ ...data, globeHuntSeenIds: Array.from(seen).slice(-2500) });
  }
}

export function saveGlobeHuntDaily(dateIso, entry) {
  const { data } = readMiniState();
  writeMiniState({
    ...data,
    globeHuntTriviaDaily: { ...data.globeHuntTriviaDaily, [dateIso]: entry },
    globeHuntBestScore: Math.max(data.globeHuntBestScore, entry.completed ? entry.totalScore : 0),
  });
}

export function updateGlobeHuntBestScore(score) {
  const { data } = readMiniState();
  if (score > data.globeHuntBestScore) {
    writeMiniState({ ...data, globeHuntBestScore: score });
  }
}

export function savePopLadderDaily(dateIso, entry) {
  const { data } = readMiniState();
  writeMiniState({
    ...data,
    popLadderDaily: { ...data.popLadderDaily, [dateIso]: entry },
  });
}

export function setPopPlayerName(name) {
  const clean = Array.from(String(name || '').trim()).slice(0, 24).join('').trim();
  const { data } = readMiniState();
  if (data.popPlayerName !== clean) {
    writeMiniState({ ...data, popPlayerName: clean });
  }
}

export function updatePopBestStreak(streak) {
  const { data } = readMiniState();
  if (streak > data.popGlobeBestStreak) {
    writeMiniState({ ...data, popGlobeBestStreak: streak });
  }
}

export function saveCityGuesserDaily(dateIso, entry) {
  const { data } = readMiniState();
  writeMiniState({
    ...data,
    cityGuesserDaily: { ...data.cityGuesserDaily, [dateIso]: entry },
  });
}

export function saveOutlineFlashDaily(dateIso, entry) {
  const { data } = readMiniState();
  writeMiniState({
    ...data,
    outlineFlashDaily: { ...data.outlineFlashDaily, [dateIso]: entry },
    outlineFlashBestScore: Math.max(data.outlineFlashBestScore, entry.completed ? entry.totalScore : 0),
  });
}

export function updateOutlineFlashBestScore(score) {
  const { data } = readMiniState();
  if (score > data.outlineFlashBestScore) {
    writeMiniState({ ...data, outlineFlashBestScore: score });
  }
}

export function setOutlinePlayerName(name) {
  const clean = String(name || '').trim().slice(0, 24);
  const { data } = readMiniState();
  if (data.outlinePlayerName !== clean) {
    writeMiniState({ ...data, outlinePlayerName: clean });
  }
}

export function readOutlineClassicState() {
  const raw = safeGet(OUTLINE_CLASSIC_KEY);
  if (!raw) return { streak: 0, bestStreak: 0, solvedIds: [] };
  try {
    const p = JSON.parse(raw);
    return {
      streak: Number(p?.streak) || 0,
      bestStreak: Number(p?.bestStreak) || 0,
      solvedIds: Array.isArray(p?.solvedIds) ? p.solvedIds : [],
    };
  } catch {
    return { streak: 0, bestStreak: 0, solvedIds: [] };
  }
}

export function writeOutlineClassicState(state) {
  safeSet(OUTLINE_CLASSIC_KEY, JSON.stringify(state));
  notifyAll();
}

export function readFlagQuizState() {
  const raw = safeGet(FLAG_QUIZ_KEY);
  if (!raw) return { daily: {}, bestStreak: 0, currentStreak: 0, playerName: '' };
  try {
    const p = JSON.parse(raw);
    return {
      daily: isPlainObject(p?.daily) ? p.daily : {},
      bestStreak: Number(p?.bestStreak) || 0,
      currentStreak: Number(p?.currentStreak) || 0,
      playerName: typeof p?.playerName === 'string' ? p.playerName.slice(0, 24) : '',
    };
  } catch {
    return { daily: {}, bestStreak: 0, currentStreak: 0, playerName: '' };
  }
}

export function writeFlagQuizState(state) {
  safeSet(FLAG_QUIZ_KEY, JSON.stringify(state));
  notifyAll();
}

export function readRareRunState() {
  const raw = safeGet(RARE_RUN_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeRareRunState(state) {
  if (!state) {
    try {
      window.localStorage.removeItem(RARE_RUN_KEY);
    } catch {}
  } else {
    safeSet(RARE_RUN_KEY, JSON.stringify(state));
  }
  notifyAll();
}

export function getDailyGamesProgress(dateIso = todayIso()) {
  const route = readRouteState().data;
  const mini = readMiniState().data;
  const routeHop = Boolean(route.dailyJourneys[dateIso]?.completed);
  const globeHunt = Boolean(mini.globeHuntTriviaDaily[dateIso]?.completed);
  const popHl = Boolean(mini.popLadderDaily[dateIso]?.completed);
  const cityGuesser = Boolean(mini.cityGuesserDaily[dateIso]?.completed);
  const outlineFlash = Boolean(mini.outlineFlashDaily[dateIso]?.completed);
  const completedCount = [routeHop, globeHunt, popHl, cityGuesser, outlineFlash].filter(Boolean).length;
  return {
    dateIso,
    completedCount,
    total: 5,
    completedMap: { routeHop, globeHunt, popHl, cityGuesser, outlineFlash },
  };
}

const OFFLINE_PLAYERS = [
  'NaraNav',
  'Kestrel7',
  'MeridianK',
  'TropicFox',
  'AtlasBean',
  'SkipperJo',
  'Solstice',
  'CartoMax',
  'Boreal88',
  'Vespera',
];

function readUserBoardEntries() {
  const raw = safeGet(LEADERBOARD_KEY);
  if (!raw) return {};
  try {
    const p = JSON.parse(raw);
    return isPlainObject(p) ? p : {};
  } catch {
    return {};
  }
}

export function submitOfflineLeaderboardEntry(gameKey, dateIso, entry) {
  const all = readUserBoardEntries();
  const key = `${gameKey}:${dateIso}`;
  all[key] = { ...entry, isSelf: true, updatedAt: Date.now() };
  safeSet(LEADERBOARD_KEY, JSON.stringify(all));
  notifyAll();
  return getOfflineLeaderboard(gameKey, dateIso);
}

export function getOfflineLeaderboard(gameKey, dateIso, options = {}) {
  const rng = mulberry32(fnv1a(`offline-lb:${gameKey}:${dateIso}`) || 42);
  const all = readUserBoardEntries();
  const selfEntry = all[`${gameKey}:${dateIso}`] ?? null;

  const bots = OFFLINE_PLAYERS.slice(0, 7).map((name, idx) => {
    if (gameKey === 'route-hop') {
      const baseKm = options.baseDirectKm || 26000;
      const mult = 1.07 + idx * 0.04 + rng() * 0.06;
      const totalDistanceKm = Math.round(baseKm * mult);
      const eff = Math.min(98, Math.round((baseKm / totalDistanceKm) * 1000) / 10);
      return {
        playerName: name,
        score: totalDistanceKm,
        secondary: `${eff}% eff · ${14 + Math.floor(rng() * 10)} hops`,
        sortValue: totalDistanceKm,
        ascending: true,
        isSelf: false,
      };
    }
    if (gameKey === 'pop-ladder') {
      const won = rng() > 0.15;
      const totalPopK =
        options.direction === 'lower'
          ? Math.round(85000 + idx * 24000 + rng() * 15000)
          : Math.round(920000 - idx * 68000 - rng() * 25000);
      return {
        playerName: name,
        score: totalPopK,
        secondary: won ? '5/5 · Cleared' : '4/5 · Ladder',
        sortValue: options.direction === 'lower' ? totalPopK : -totalPopK,
        ascending: true,
        isSelf: false,
      };
    }
    const pts = Math.max(2100, Math.round(4850 - idx * 240 - rng() * 180));
    return {
      playerName: name,
      score: pts,
      secondary: `${pts.toLocaleString('en-US')} pts`,
      sortValue: -pts,
      ascending: true,
      isSelf: false,
    };
  });

  const combined = selfEntry ? [...bots, selfEntry] : bots;
  combined.sort((a, b) => a.sortValue - b.sortValue);
  const rows = combined.map((row, index) => ({ ...row, rank: index + 1 }));
  const selfRow = rows.find((r) => r.isSelf) ?? null;
  return {
    rows,
    selfRank: selfRow?.rank ?? null,
    totalPlayers: rows.length,
  };
}
