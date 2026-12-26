const STORAGE_PREFIX = 'sapa-asia.activity.v1.user.';
const ACTIVITY_KINDS = new Set(['journal', 'training', 'dialogue', 'mission', 'quick', 'review', 'game', 'atlas', 'quest']);
const ACHIEVEMENT_XP = new Map([['region', 10], ['landmark', 15]]);
const JOURNEY_LEVELS = [
  [0, 'Awal Ekspedisi'],
  [40, 'Penjelajah'],
  [100, 'Pencatat Rute'],
  [200, 'Pemandu Rute'],
  [350, 'Perintis Kawasan'],
  [550, 'Penyusun Atlas'],
  [800, 'Pemandu Ekspedisi'],
  [1100, 'Penjelajah Asia'],
];
const DAY_LENGTH_MS = 86_400_000;

export function localActivityDate(date = new Date()) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dayNumber(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;
  const date = new Date(`${key}T00:00:00Z`);
  const timestamp = date.getTime();
  return Number.isFinite(timestamp) && date.toISOString().slice(0, 10) === key
    ? timestamp / DAY_LENGTH_MS
    : NaN;
}

function normalizeEntry(value) {
  if (
    typeof value?.countryId !== 'string' ||
    !/^[A-Z]{3}$/.test(value.countryId) ||
    !ACTIVITY_KINDS.has(value.kind) ||
    typeof value.title !== 'string'
  ) return null;
  const title = value.title.trim().replace(/\s+/g, ' ').slice(0, 160);
  if (!title) return null;
  const entry = { countryId: value.countryId, kind: value.kind, title };
  if (entry.kind === 'atlas' && ACHIEVEMENT_XP.has(value.achievementId)) {
    entry.achievementId = value.achievementId;
  }
  return entry;
}

function addEntry(days, day, entry) {
  const entries = days[day] ??= [];
  const index = entries.findIndex(item =>
    item.countryId === entry.countryId &&
    item.kind === entry.kind &&
    item.title === entry.title &&
    (!item.achievementId || !entry.achievementId || item.achievementId === entry.achievementId));
  if (index === -1) entries.push(entry);
  else if (entry.achievementId && !entries[index].achievementId) entries[index] = entry;
}

function readDays(raw) {
  const days = {};
  const saved = JSON.parse(raw ?? '{}');
  for (const [day, entries] of Object.entries(saved ?? {})) {
    if (!Number.isFinite(dayNumber(day)) || !Array.isArray(entries)) continue;
    for (const value of entries) {
      const entry = normalizeEntry(value);
      if (entry) addEntry(days, day, entry);
    }
  }
  return days;
}

function streaks(days, today) {
  const todayNumber = dayNumber(today);
  let run = 0;
  let longestStreak = 0;
  let previous = -Infinity;
  for (const key of Object.keys(days).sort()) {
    const day = dayNumber(key);
    if (day > todayNumber) break;
    run = day === previous + 1 ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    previous = day;
  }
  return { streak: previous >= todayNumber - 1 ? run : 0, longestStreak };
}

function getJourney(days) {
  const completed = new Map();
  for (const entries of Object.values(days)) {
    for (const { countryId, achievementId } of entries) {
      if (!achievementId) continue;
      if (!completed.has(countryId)) completed.set(countryId, new Set());
      completed.get(countryId).add(achievementId);
    }
  }
  const achievements = {};
  const stamps = [];
  let xp = 0;
  for (const countryId of [...completed.keys()].sort()) {
    const stages = [...ACHIEVEMENT_XP.keys()].filter(id => completed.get(countryId).has(id));
    achievements[countryId] = stages;
    for (const stage of stages) xp += ACHIEVEMENT_XP.get(stage);
    if (stages.length === ACHIEVEMENT_XP.size) stamps.push(countryId);
  }
  const levelIndex = JOURNEY_LEVELS.findLastIndex(([threshold]) => xp >= threshold);
  const [levelStartXp, levelName] = JOURNEY_LEVELS[levelIndex];
  return {
    xp, level: levelIndex + 1, levelName, levelStartXp,
    nextLevelXp: JOURNEY_LEVELS[levelIndex + 1]?.[0] ?? null,
    stamps, achievements,
  };
}

export function createDashboardActivity({ userId, storage, now = () => new Date() } = {}) {
  const key = userId ? STORAGE_PREFIX + userId : null;
  let days = {};
  let pending = {};
  let pendingClear = false;
  const getStorage = () => storage ?? globalThis.localStorage;

  function refresh() {
    if (!key) return false;
    try {
      const saved = pendingClear ? {} : readDays(getStorage().getItem(key));
      for (const [day, entries] of Object.entries(pending)) {
        for (const entry of entries) addEntry(saved, day, entry);
      }
      days = saved;
      return !pendingClear && Object.keys(pending).length === 0;
    } catch (error) {
      return false;
    }
  }

  function store() {
    if (!key) return false;
    try {
      getStorage().setItem(key, JSON.stringify(days));
      pending = {};
      pendingClear = false;
      return true;
    } catch (error) {
      return false;
    }
  }

  return {
    record(value) {
      const entry = normalizeEntry(value);
      if (!entry) return null;
      refresh();
      const day = localActivityDate(now());
      const previous = entry.achievementId ? getJourney(days) : null;
      addEntry(days, day, entry);
      addEntry(pending, day, entry);
      const journey = previous ? getJourney(days) : null;
      return {
        day,
        entry: { ...entry },
        persisted: store(),
        earnedXp: journey ? journey.xp - previous.xp : 0,
        earnedStamp: journey?.stamps.includes(entry.countryId) && !previous.stamps.includes(entry.countryId)
          ? entry.countryId : null,
      };
    },
    snapshot() {
      const persisted = refresh();
      const today = localActivityDate(now());
      return {
        today,
        ...streaks(days, today),
        days: Object.fromEntries(Object.entries(days).map(([day, entries]) => [
          day, entries.map(entry => ({ ...entry })),
        ])),
        journey: getJourney(days),
        persisted,
      };
    },
    clear() {
      days = {};
      pending = {};
      pendingClear = true;
      return store();
    },
  };
}
