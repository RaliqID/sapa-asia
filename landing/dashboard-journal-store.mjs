const NOTES_PREFIX = 'sapa-asia.journal-notes.v1.';
const COACH_PREFS_PREFIX = 'sapa-asia.coach-prefs.v1.';
const SESSION_CHECKS_PREFIX = 'sapa-asia.coach-checks.v1.';
const COACH_ADVICE_PREFIX = 'sapa-asia.coach-advice.v1.';
const REGIONS = ['Asia Tenggara', 'Asia Timur', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];

export const STAGE_CATEGORIES = Object.freeze([
  { id: 'all', label: 'Semua' },
  { id: 'atlas', label: 'Atlas' },
  { id: 'language', label: 'Bahasa' },
  { id: 'review', label: 'Ulas SRS' },
  { id: 'quest', label: 'Quest' },
  { id: 'game', label: 'Pulau 3D' },
  { id: 'expedition', label: 'Meja 3D' },
]);

const CATEGORY_META = Object.freeze({
  atlas: { label: 'Atlas 3D', stage: '01', view: 'atlas' },
  language: { label: 'Ruang Bahasa', stage: '02', view: 'desk' },
  review: { label: 'Ulas SRS', stage: '02', view: 'srs' },
  quest: { label: 'Quest 10-Pos', stage: '03', view: 'quest' },
  game: { label: 'Pulau Festival 3D', stage: '04', view: 'minigame' },
  expedition: { label: 'Meja Ekspedisi 3D', stage: '05', view: 'expedition' },
});

const memoryFallback = new Map();

function readJson(key, fallback) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) return memoryFallback.has(key) ? memoryFallback.get(key) : fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return memoryFallback.has(key) ? memoryFallback.get(key) : fallback;
  }
}

function writeJson(key, value) {
  memoryFallback.set(key, value);
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getCategoryMeta(catKey) {
  return CATEGORY_META[catKey] || CATEGORY_META.atlas;
}

export function classifyActivityEntry(entry) {
  const kind = entry?.kind || '';
  const title = String(entry?.title || '');
  if (kind === 'review' || /^Dek SRS\b/i.test(title)) return 'review';
  if (kind === 'game' || /^Pulau 3D\b/i.test(title)) return 'game';
  if (kind === 'quest' || /^Quest\b/i.test(title)) return 'quest';
  if (kind === 'mission' || /^Cap\b|^Meja\b/i.test(title)) return 'expedition';
  if (kind === 'training' || kind === 'dialogue' || kind === 'journal' || kind === 'quick') return 'language';
  return 'atlas';
}

export function loadDailyNote(userId, dayKey) {
  const map = readJson(NOTES_PREFIX + (userId || 'guest'), {});
  return typeof map[dayKey] === 'string' ? map[dayKey] : '';
}

export function saveDailyNote(userId, dayKey, text) {
  const key = NOTES_PREFIX + (userId || 'guest');
  const map = { ...readJson(key, {}) };
  const cleaned = String(text || '').trim().slice(0, 800);
  if (cleaned) map[dayKey] = cleaned;
  else delete map[dayKey];
  return writeJson(key, map);
}

export function loadCoachPrefs(userId) {
  const raw = readJson(COACH_PREFS_PREFIX + (userId || 'guest'), {});
  const minutes = [5, 10, 15].includes(Number(raw.minutes)) ? Number(raw.minutes) : 10;
  const focus = ['balanced', 'language', 'contest', 'explore'].includes(raw.focus) ? raw.focus : 'balanced';
  const countryId = typeof raw.countryId === 'string' && /^[A-Z]{3}$/.test(raw.countryId) ? raw.countryId : '';
  return { minutes, focus, countryId };
}

export function saveCoachPrefs(userId, next) {
  const minutes = [5, 10, 15].includes(Number(next?.minutes)) ? Number(next.minutes) : 10;
  const focus = ['balanced', 'language', 'contest', 'explore'].includes(next?.focus) ? next.focus : 'balanced';
  const countryId = typeof next?.countryId === 'string' && /^[A-Z]{3}$/.test(next.countryId) ? next.countryId : '';
  return writeJson(COACH_PREFS_PREFIX + (userId || 'guest'), { minutes, focus, countryId });
}

export function loadSessionChecks(userId, dayKey) {
  const map = readJson(SESSION_CHECKS_PREFIX + (userId || 'guest'), {});
  const list = map[dayKey];
  return Array.isArray(list) ? new Set(list.filter(item => typeof item === 'string')) : new Set();
}

export function toggleSessionCheck(userId, dayKey, stepId) {
  const key = SESSION_CHECKS_PREFIX + (userId || 'guest');
  const map = { ...readJson(key, {}) };
  const current = new Set(Array.isArray(map[dayKey]) ? map[dayKey] : []);
  if (current.has(stepId)) current.delete(stepId);
  else current.add(stepId);
  map[dayKey] = [...current];
  writeJson(key, map);
  return current;
}

export function loadSavedAdvice(userId, dayKey) {
  const map = readJson(COACH_ADVICE_PREFIX + (userId || 'guest'), {});
  const rec = map[dayKey];
  if (!rec || typeof rec !== 'object' || typeof rec.text !== 'string' || !rec.text.trim()) return null;
  return {
    text: rec.text,
    label: typeof rec.label === 'string' && rec.label ? rec.label : 'Rencana Adaptif Lokal',
    countryId: typeof rec.countryId === 'string' ? rec.countryId : '',
    countryName: typeof rec.countryName === 'string' ? rec.countryName : '',
    minutes: Number(rec.minutes) || 10,
  };
}

export function saveSavedAdvice(userId, dayKey, entry) {
  const key = COACH_ADVICE_PREFIX + (userId || 'guest');
  const map = { ...readJson(key, {}) };
  const text = String(entry?.text || '').trim().slice(0, 2200);
  if (!text) return false;
  map[dayKey] = {
    text,
    label: String(entry?.label || 'Rencana Adaptif Lokal').slice(0, 60),
    countryId: /^[A-Z]{3}$/.test(entry?.countryId || '') ? entry.countryId : '',
    countryName: String(entry?.countryName || '').slice(0, 80),
    minutes: [5, 10, 15].includes(Number(entry?.minutes)) ? Number(entry.minutes) : 10,
  };
  return writeJson(key, map);
}

const COACH_THREAD_PREFIX = 'sapa-asia.coach-thread.v1.';
const MAX_THREAD_MESSAGES = 8;

export function loadCoachThread(userId, countryId) {
  const cid = /^[A-Z]{3}$/.test(countryId || '') ? countryId : 'IDN';
  const map = readJson(COACH_THREAD_PREFIX + (userId || 'guest'), {});
  const list = Array.isArray(map[cid]) ? map[cid] : [];
  return list
    .filter(m => m && (m.role === 'user' || m.role === 'nara') && typeof m.text === 'string' && m.text.trim())
    .slice(-MAX_THREAD_MESSAGES)
    .map(m => ({
      role: m.role,
      text: m.text.slice(0, 1800),
      label: typeof m.label === 'string' ? m.label.slice(0, 60) : '',
      hasImage: Boolean(m.hasImage),
    }));
}

export function appendCoachThread(userId, countryId, message) {
  const cid = /^[A-Z]{3}$/.test(countryId || '') ? countryId : 'IDN';
  const key = COACH_THREAD_PREFIX + (userId || 'guest');
  const map = { ...readJson(key, {}) };
  const text = String(message?.text || '').trim().slice(0, 1800);
  if (!text) return loadCoachThread(userId, cid);
  const next = [
    ...loadCoachThread(userId, cid),
    {
      role: message.role === 'user' ? 'user' : 'nara',
      text,
      label: String(message.label || '').slice(0, 60),
      hasImage: Boolean(message.hasImage),
    },
  ].slice(-MAX_THREAD_MESSAGES);
  map[cid] = next;
  writeJson(key, map);
  return next;
}

export function clearCoachThread(userId, countryId) {
  const cid = /^[A-Z]{3}$/.test(countryId || '') ? countryId : 'IDN';
  const key = COACH_THREAD_PREFIX + (userId || 'guest');
  const map = { ...readJson(key, {}) };
  delete map[cid];
  return writeJson(key, map);
}

export function computeHeatLevel(count) {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  return 3;
}

export function computeMonthMetrics(days = {}, yearMonth, todayKey) {
  let activeDays = 0;
  let totalActivities = 0;
  for (const [day, entries] of Object.entries(days)) {
    if (!day.startsWith(yearMonth) || !Array.isArray(entries) || !entries.length) continue;
    activeDays += 1;
    totalActivities += entries.length;
  }
  const todayCount = Array.isArray(days[todayKey]) ? days[todayKey].length : 0;
  return { activeDays, totalActivities, todayCount };
}

export function computeWeeklyDigest(days = {}, todayKey, catalog = []) {
  const byId = new Map((catalog || []).map(c => [c.id, c]));
  const base = new Date(`${todayKey}T12:00:00Z`);
  let totalActions = 0;
  let activeDays = 0;
  const regionHits = new Map();
  const stageHits = new Map();

  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(base);
    d.setUTCDate(d.getUTCDate() - offset);
    const key = d.toISOString().slice(0, 10);
    const entries = Array.isArray(days[key]) ? days[key] : [];
    if (!entries.length) continue;
    activeDays += 1;
    totalActions += entries.length;
    for (const entry of entries) {
      const cat = classifyActivityEntry(entry);
      stageHits.set(cat, (stageHits.get(cat) || 0) + 1);
      const region = byId.get(entry.countryId)?.region;
      if (region) regionHits.set(region, (regionHits.get(region) || 0) + 1);
    }
  }

  let topRegion = null;
  let topCount = 0;
  for (const [reg, cnt] of regionHits.entries()) {
    if (cnt > topCount) { topRegion = reg; topCount = cnt; }
  }
  return { totalActions, activeDays, topRegion, topCount, stageHits: Object.fromEntries(stageHits) };
}

export function computeDailyWeekBars(days = {}, todayKey, dailyXpGoal = 100) {
  const goal = [50, 100, 150].includes(Number(dailyXpGoal)) ? Number(dailyXpGoal) : 100;
  const base = new Date(`${todayKey}T12:00:00Z`);
  const dayOfWeek = (base.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(base);
  monday.setUTCDate(monday.getUTCDate() - dayOfWeek);
  const labels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const bars = [];
  let totalCount = 0;
  let totalEstXp = 0;
  let goalsMet = 0;
  let todayEstXp = 0;
  let peakXp = goal;

  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const entries = Array.isArray(days[key]) ? days[key] : [];
    const count = entries.length;
    const estXp = count * 20;
    const isToday = key === todayKey;
    const isFuture = key > todayKey;
    const met = estXp >= goal;
    if (isToday) todayEstXp = estXp;
    if (!isFuture) {
      totalCount += count;
      totalEstXp += estXp;
      if (met) goalsMet += 1;
    }
    if (estXp > peakXp) peakXp = estXp;
    bars.push({ label: labels[i], key, count, estXp, isToday, isFuture, met });
  }
  const todayPct = Math.min(100, Math.round((todayEstXp / goal) * 100));
  return {
    goal,
    todayEstXp,
    todayPct,
    totalCount,
    totalEstXp,
    goalsMet,
    bars: bars.map(b => ({ ...b, heightPct: b.count > 0 ? Math.max(14, Math.round((b.estXp / peakXp) * 100)) : 4 })),
  };
}

export function computeRegionCoverage(catalog = [], visitedIds = [], stamps = []) {
  const seen = new Set([...(visitedIds || []), ...(stamps || [])]);
  const rows = REGIONS.map(region => {
    const countries = (catalog || []).filter(c => c.region === region);
    const total = countries.length;
    const done = countries.filter(c => seen.has(c.id)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { region, shortLabel: region.replace('Asia ', ''), done, total, pct };
  }).filter(row => row.total > 0);
  const weakest = rows.slice().sort((a, b) => a.pct - b.pct || a.done - b.done)[0] || null;
  return { rows, weakest };
}

export function formatWeeklyDigestText({ today, streak = 0, longestStreak = 0, dueNow = 0, weekly = {}, coverage = { rows: [] } } = {}) {
  const lines = [
    `Rekap Jurnal Sapa Asia (${today || 'hari ini'})`,
    `- Streak aktif: ${streak} hari (rekor: ${longestStreak} hari)`,
    `- 7 hari terakhir: ${weekly.activeDays || 0} hari aktif, ${weekly.totalActions || 0} aktivitas`,
    `- Kawasan teraktif: ${weekly.topRegion || 'belum ada'}`,
    `- Ulasan SRS jatuh tempo: ${dueNow} kartu`,
  ];
  if (Array.isArray(coverage.rows) && coverage.rows.length) {
    lines.push('- Cakupan kawasan:');
    for (const row of coverage.rows) {
      lines.push(`  * ${row.region}: ${row.done}/${row.total} (${row.pct}%)`);
    }
  }
  return lines.join('\n');
}
