import { getLocale, translateString } from './i18n.mjs';

const EVENTS_PREFIX = 'sapa-asia.nara-events.v1.';
const SHARE_PREF_PREFIX = 'sapa-asia.nara-ctx-share.v1.';
const MAX_EVENTS = 10;

function safeClip(text, maxLen = 100) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function loadLearningEvents(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(`${EVENTS_PREFIX}${userId || 'guest'}`) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(e => e && typeof e.label === 'string' && e.label.trim())
      .slice(-MAX_EVENTS);
  } catch {
    return [];
  }
}

export function recordLearningEvent(userId, { area = 'belajar', countryId = '', label = '', detail = '', kind = 'activity' } = {}) {
  const cleanLabel = safeClip(label, 88);
  if (!cleanLabel) return [];
  const cleanDetail = safeClip(detail, 110);
  const cid = /^[A-Z]{3}$/.test(String(countryId || '')) ? String(countryId) : '';
  const now = Date.now();
  const list = loadLearningEvents(userId);
  const last = list.at(-1);
  if (last && last.label === cleanLabel && last.detail === cleanDetail && now - (Number(last.at) || 0) < 4000) {
    return list;
  }
  const next = [...list, {
    area: safeClip(area, 24) || 'belajar',
    countryId: cid,
    label: cleanLabel,
    detail: cleanDetail,
    kind: kind === 'mistake' ? 'mistake' : 'activity',
    at: now,
  }].slice(-MAX_EVENTS);
  try {
    localStorage.setItem(`${EVENTS_PREFIX}${userId || 'guest'}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode failures.
  }
  return next;
}

export function clearLearningEvents(userId) {
  try {
    localStorage.removeItem(`${EVENTS_PREFIX}${userId || 'guest'}`);
  } catch {
    // Ignore storage failures.
  }
}

export function loadShareContextPref(userId) {
  try {
    const raw = localStorage.getItem(`${SHARE_PREF_PREFIX}${userId || 'guest'}`);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function saveShareContextPref(userId, enabled) {
  try {
    localStorage.setItem(`${SHARE_PREF_PREFIX}${userId || 'guest'}`, enabled ? '1' : '0');
  } catch {
    // Ignore storage failures.
  }
}

export function buildNaraLearnerSnapshot({
  userId = 'guest',
  telemetry = {},
  activitySnap = {},
  weakestRegion = null,
  explorerProfile = null,
  dailyNote = '',
} = {}) {
  const events = loadLearningEvents(userId);
  const mistakes = [];
  const activities = [];

  for (let i = events.length - 1; i >= 0; i -= 1) {
    const ev = events[i];
    const line = ev.detail ? `${ev.label} (${ev.detail})` : ev.label;
    if (ev.kind === 'mistake') {
      if (mistakes.length < 4 && !mistakes.includes(line)) mistakes.push(safeClip(line, 108));
    } else if (activities.length < 5 && !activities.includes(line)) {
      activities.push(safeClip(line, 88));
    }
  }

  // Supplement from today's persistent activity log if event buffer is sparse.
  const todayList = Array.isArray(activitySnap?.days?.[activitySnap?.today])
    ? activitySnap.days[activitySnap.today]
    : [];
  for (let i = todayList.length - 1; i >= 0 && activities.length < 5; i -= 1) {
    const entry = todayList[i];
    const title = safeClip(entry?.title || entry?.countryName || '', 84);
    if (title && !activities.includes(title)) activities.push(title);
  }

  const dueCards = Array.isArray(telemetry.srsDuePreview)
    ? telemetry.srsDuePreview.slice(0, 4).map(c => safeClip(c, 58)).filter(Boolean)
    : [];

  return {
    level: Math.max(1, Math.min(99, Math.trunc(Number(telemetry.level) || 1))),
    gelar: safeClip(explorerProfile?.archetypeLabel || telemetry.levelName || 'Penjelajah Asia', 44),
    totalXp: Math.max(0, Math.trunc(Number(telemetry.totalXp) || 0)),
    streakHari: Math.max(0, Math.trunc(Number(activitySnap?.streak) || 0)),
    negaraDibuka: Math.max(0, Math.min(48, Math.trunc(Number(telemetry.exploredCount) || 0))),
    topikBahasa: Math.max(0, Math.min(36, Math.trunc(Number(telemetry.completedTopics) || 0))),
    srsJatuhTempo: Math.max(0, Math.trunc(Number(telemetry.srsDue) || 0)),
    questTercap: Math.max(0, Math.min(48, Math.trunc(Number(telemetry.questConqueredCount) || 0))),
    akurasiQuest: Math.max(0, Math.min(100, Math.trunc(Number(telemetry.questAccuracyPct) || 0))),
    kawasanTerlemah: safeClip(weakestRegion?.region || '', 32),
    kartuJatuhTempo: dueCards,
    aktivitasTerbaru: activities,
    catatanSalah: mistakes,
    catatanHariIni: safeClip(dailyNote, 150),
  };
}

export function buildContextualPromptChips({ snapshot = {}, targetCountry = { name: 'Asia' } } = {}) {
  const isEn = getLocale() === 'en';
  const chips = [];
  const rawName = targetCountry?.name || 'Asia';
  const name = isEn ? translateString(rawName, 'en') : rawName;
  const weakReg = snapshot.kawasanTerlemah
    ? (isEn ? translateString(snapshot.kawasanTerlemah, 'en') : snapshot.kawasanTerlemah)
    : '';
  if (Array.isArray(snapshot.catatanSalah) && snapshot.catatanSalah.length > 0) {
    chips.push(isEn ? 'Review my recent mistakes & how to fix them' : 'Evaluasi kesalahanku terakhir & cara perbaikannya');
  }
  if ((snapshot.srsJatuhTempo || 0) > 0) {
    chips.push(isEn
      ? `Help me memorize ${snapshot.srsJatuhTempo} due SRS ${snapshot.srsJatuhTempo === 1 ? 'card' : 'cards'}`
      : `Bantu hafalkan ${snapshot.srsJatuhTempo} kartu SRS yang jatuh tempo`);
  }
  chips.push(isEn ? 'Based on my recent activity, what should I study next?' : 'Dari aktivitasku barusan, langkah belajarku selanjutnya apa?');
  chips.push(isEn ? `Practice greetings & local etiquette in ${name}` : `Latih sapaan & etika penting di ${name}`);
  if (chips.length < 4 && weakReg) {
    chips.push(isEn ? `Suggest countries to explore in ${weakReg}` : `Rekomendasi jelajah kawasan ${snapshot.kawasanTerlemah}`);
  }
  return chips.slice(0, 4);
}

export function formatContextRibbonText(snapshot = {}) {
  const isEn = getLocale() === 'en';
  const parts = [
    `Lv. ${snapshot.level || 1}`,
    isEn ? `${snapshot.negaraDibuka || 0}/48 countries` : `${snapshot.negaraDibuka || 0}/48 negara`,
  ];
  if ((snapshot.srsJatuhTempo || 0) > 0) {
    parts.push(isEn
      ? `${snapshot.srsJatuhTempo} SRS ${snapshot.srsJatuhTempo === 1 ? 'card' : 'cards'} due`
      : `${snapshot.srsJatuhTempo} kartu SRS jatuh tempo`);
  }
  if (Array.isArray(snapshot.catatanSalah) && snapshot.catatanSalah.length > 0) {
    const n = snapshot.catatanSalah.length;
    parts.push(isEn ? `${n} mistake ${n === 1 ? 'note' : 'notes'}` : `${n} catatan salah`);
  }
  const latestRaw = snapshot.aktivitasTerbaru?.[0] || snapshot.catatanSalah?.[0] || '';
  if (latestRaw) {
    const latest = isEn ? translateString(latestRaw, 'en') : latestRaw;
    parts.push(`${isEn ? 'Latest' : 'Terakhir'}: ${safeClip(latest, 46)}`);
  }
  return parts.join(' · ');
}
