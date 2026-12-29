export const MAX_STOP_LIVES = 3;
export const TIMED_ROUND_SEC = 20;
export const RANKED_TIMER_BONUS_XP = 5;
export const MAX_COMBO_BONUS_XP = 30;
export const MAX_DECOY_OVERLAP = 0.39;

export const SPEED_PACE_TIERS = Object.freeze({
  kilat: { id: 'kilat', label: 'Kilat', maxSec: 25, bossMaxSec: 75, bonusXp: 10 },
  sigap: { id: 'sigap', label: 'Sigap', maxSec: 50, bossMaxSec: 120, bonusXp: 5 },
  teliti: { id: 'teliti', label: 'Teliti', maxSec: Infinity, bossMaxSec: Infinity, bonusXp: 0 },
});

export function formatClockSec(totalSec) {
  const s = Math.max(0, Math.floor(Number(totalSec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function computeSpeedPace(elapsedSec, { isBoss = false } = {}) {
  const sec = Math.max(0, Math.floor(Number(elapsedSec) || 0));
  const kilatLimit = isBoss ? SPEED_PACE_TIERS.kilat.bossMaxSec : SPEED_PACE_TIERS.kilat.maxSec;
  const sigapLimit = isBoss ? SPEED_PACE_TIERS.sigap.bossMaxSec : SPEED_PACE_TIERS.sigap.maxSec;
  const tier = sec <= kilatLimit
    ? SPEED_PACE_TIERS.kilat
    : sec <= sigapLimit
      ? SPEED_PACE_TIERS.sigap
      : SPEED_PACE_TIERS.teliti;
  const ringPct = Math.max(0, Math.min(100, Math.round((1 - Math.min(sec, sigapLimit) / sigapLimit) * 100)));
  return {
    id: tier.id,
    label: tier.label,
    bonusXp: tier.bonusXp,
    elapsedSec: sec,
    clock: formatClockSec(sec),
    kilatLimit,
    sigapLimit,
    ringPct,
  };
}

const BASE_STOPWORDS = new Set([
  'dan', 'atau', 'yang', 'di', 'ke', 'ini', 'itu', 'pada', 'dengan', 'untuk',
  'dari', 'sebuah', 'dalam', 'foto', 'kota', 'desa', 'situs', 'asia', 'bahasa',
  'tahun', 'arsip', 'kawasan', 'lokasi', 'dekat', 'lama',
]);

export const CURATED_LANDMARK_DECOYS = Object.freeze([
  'Kuil tebing Taktsang, Paro',
  'Candi Borobudur, Magelang',
  'Kompleks Registan, Samarkand',
  'Al-Khazneh, Petra',
  'Menara Petronas, Kuala Lumpur',
  'Istana Gyeongbokgung, Seoul',
  'Taman Marina Bay, Singapura',
  'Gerbang Kaminarimon, Asakusa',
  'Masjid Sultan Ahmed, Istanbul',
  'Pagoda Shwedagon, Yangon',
  'Benteng Amber, Jaipur',
  'Terusan Kuno Suzhou, Jiangsu',
]);

export const CURATED_PLACE_DECOYS = Object.freeze([
  'Pelabuhan rempah kuno pesisir utara',
  'Observatorium batu era Jalur Sutra',
  'Paviliun kayu terapung tepi danau',
  'Jembatan gantung lembah pegunungan',
  'Perpustakaan gulungan kuno pusat kota',
  'Taman botani kaca dataran tinggi',
  'Menara jam perunggu alun-alun pasar',
  'Museum tenun sutra tradisional',
]);

export const DISTINCT_PHRASE_DECOYS = Object.freeze([
  { id: 'thanks', label: 'Terima kasih banyak' },
  { id: 'farewell', label: 'Sampai jumpa besok' },
  { id: 'ask_direction', label: 'Permisi, di mana stasiun?' },
  { id: 'ask_price', label: 'Berapa harga barang ini?' },
  { id: 'apology', label: 'Maaf, saya tersesat' },
  { id: 'good_evening', label: 'Selamat malam semuanya' },
  { id: 'order_food', label: 'Tolong satu porsi ini' },
  { id: 'delicious', label: 'Makanan ini sangat lezat' },
  { id: 'help_me', label: 'Tolong bantu saya sebentar' },
  { id: 'sit_invite', label: 'Silakan duduk terlebih dulu' },
  { id: 'good_night', label: 'Selamat beristirahat malam' },
  { id: 'congrats', label: 'Selamat atas pencapaianmu' },
  { id: 'slow_down', label: 'Tolong bicara lebih pelan' },
  { id: 'bill_please', label: 'Boleh saya minta tagihannya?' },
  { id: 'no_problem', label: 'Tidak masalah, sama-sama' },
  { id: 'safe_trip', label: 'Hati-hati di perjalanan pulang' },
]);

const MEANING_CLUSTER_RULES = Object.freeze([
  ['greeting_general', /\b(halo|salam|damai|apa kabar|semoga baik|semoga sehat|semoga berjaya|keberkahan|hormat|multibahasa|menyertaimu|sejahtera)\b/i],
  ['greeting_morning', /\b(selamat pagi|pagi hari|pagi ramah)\b/i],
  ['welcome', /\b(selamat datang)\b/i],
  ['excuse_sorry', /\b(permisi|maaf|tersesat)\b/i],
  ['thanks', /\b(terima kasih|sama-sama|no problem)\b/i],
  ['farewell', /\b(sampai jumpa|selamat tinggal|hati-hati di perjalanan|selamat jalan)\b/i],
  ['ask_direction', /\b(di mana|stasiun|arah|lokasi|sebelah mana)\b/i],
  ['ask_price', /\b(berapa harga|harganya|tagihan)\b/i],
  ['good_evening', /\b(selamat malam|beristirahat malam)\b/i],
  ['order_food', /\b(satu porsi|pesan|tolong yang ini)\b/i],
  ['delicious', /\b(lezat|enak)\b/i],
  ['help_me', /\b(bantu saya|butuh bantuan)\b/i],
  ['sit_invite', /\b(silakan duduk)\b/i],
  ['congrats', /\b(selamat atas|pencapaian)\b/i],
  ['slow_down', /\b(lebih pelan)\b/i],
  ['long_life', /\b(panjang umur)\b/i],
]);

export function getSemanticClusters(text) {
  const norm = normalizeText(text);
  const hits = new Set();
  for (const [cluster, re] of MEANING_CLUSTER_RULES) {
    if (re.test(norm)) hits.add(cluster);
  }
  return hits;
}

export function areMeaningsConfusable(a, b, { maxOverlap = MAX_DECOY_OVERLAP } = {}) {
  if (tokenOverlapRatio(a, b) > maxOverlap) return true;
  const ca = getSemanticClusters(a);
  const cb = getSemanticClusters(b);
  for (const tag of ca) {
    if (cb.has(tag)) return true;
  }
  return false;
}

export const QUEST_TIER_RANKS = Object.freeze([
  { id: 'bronze', label: 'Perunggu', minConquered: 0, minStars: 0, minAcc: 0 },
  { id: 'silver', label: 'Perak', minConquered: 3, minStars: 15, minAcc: 60 },
  { id: 'gold', label: 'Emas', minConquered: 8, minStars: 40, minAcc: 72 },
  { id: 'platinum', label: 'Platinum', minConquered: 18, minStars: 90, minAcc: 82 },
  { id: 'legend', label: 'Legenda Asia', minConquered: 32, minStars: 160, minAcc: 90 },
]);

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function normalizeTokens(text, extraStopwords = null) {
  const norm = normalizeText(text);
  const tokens = norm.split(/[^a-z0-9]+/).filter(tok => {
    if (tok.length < 3) return false;
    if (BASE_STOPWORDS.has(tok)) return false;
    if (extraStopwords && extraStopwords.has(tok)) return false;
    return true;
  });
  return new Set(tokens);
}

export function tokenOverlapRatio(a, b, { extraStopwords = null } = {}) {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const compactA = na.replace(/[^a-z0-9]+/g, '');
  const compactB = nb.replace(/[^a-z0-9]+/g, '');
  if (compactA && compactA === compactB) return 1;
  if (compactA.length >= 5 && compactB.length >= 5 && (compactA.includes(compactB) || compactB.includes(compactA))) {
    return 1;
  }
  const ta = normalizeTokens(a, extraStopwords);
  const tb = normalizeTokens(b, extraStopwords);
  if (!ta.size || !tb.size) return 0;
  let shared = 0;
  for (const tok of ta) {
    if (tb.has(tok)) shared += 1;
  }
  return shared / Math.min(ta.size, tb.size);
}

export function pickNonOverlappingOptions(
  answerLabel,
  candidates = [],
  count = 2,
  { maxOverlap = MAX_DECOY_OVERLAP, fallbackPool = [], extraStopwords = null } = {},
) {
  const chosen = [];
  const tryAdd = candidate => {
    const label = String(candidate || '').trim();
    if (!label) return false;
    if (tokenOverlapRatio(answerLabel, label, { extraStopwords }) > maxOverlap) return false;
    if (chosen.some(prev => tokenOverlapRatio(prev, label, { extraStopwords }) > maxOverlap)) return false;
    chosen.push(label);
    return true;
  };
  for (const item of candidates) {
    if (chosen.length >= count) break;
    tryAdd(item);
  }
  for (const fb of fallbackPool) {
    if (chosen.length >= count) break;
    tryAdd(fb);
  }
  return chosen;
}

const CURRENCY_ROOT_GROUPS = [
  ['rial', 'riyal'],
  ['rupee', 'rupiah', 'rupiyah'],
  ['som', 'sum'],
  ['dinar'],
  ['dirham'],
  ['pound'],
  ['franc'],
];

export function isCurrencyTooSimilar(candidate, target) {
  const candLow = normalizeText(candidate);
  const targLow = normalizeText(target);
  if (!candLow || !targLow || candLow === targLow) return true;
  const targCode = /\(([a-z]{3})\)/i.exec(targLow)?.[1] || '';
  if (targCode && candLow.includes(`(${targCode})`)) return true;
  const targRoot = targLow.split(/[\s(]+/)[0] || '';
  if (targRoot.length >= 3 && candLow.includes(targRoot)) return true;
  for (const group of CURRENCY_ROOT_GROUPS) {
    const inTarget = group.some(w => targLow.includes(w));
    const inCand = group.some(w => candLow.includes(w));
    if (inTarget && inCand) return true;
  }
  return tokenOverlapRatio(candidate, target) > MAX_DECOY_OVERLAP;
}

export function getComboMultiplier(combo) {
  const c = Math.max(0, Math.trunc(Number(combo) || 0));
  if (c >= 4) return 2;
  if (c === 3) return 1.5;
  if (c === 2) return 1.25;
  return 1;
}

export function formatComboMultiplier(combo) {
  const m = getComboMultiplier(combo);
  return m === Math.trunc(m) ? `×${m}` : `×${String(m).replace('.', ',')}`;
}

export function computeComboBonusXp(baseXp, bestCombo) {
  const mult = getComboMultiplier(bestCombo);
  if (mult <= 1) return 0;
  return Math.min(MAX_COMBO_BONUS_XP, Math.round(Math.max(0, Number(baseXp) || 0) * (mult - 1)));
}

export function computeQuestTierRank(store = {}) {
  const conqueredCount = Array.isArray(store.conquered) ? store.conquered.length : 0;
  const starsMap = store.stars && typeof store.stars === 'object' ? store.stars : {};
  let totalStars = 0;
  for (const arr of Object.values(starsMap)) {
    if (Array.isArray(arr)) totalStars += new Set(arr).size;
  }
  const totalCorrect = Math.max(0, Number(store.totalCorrect) || 0);
  const totalAnswered = Math.max(0, Number(store.totalAnswered) || 0);
  const accuracyPct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : (totalStars > 0 ? 100 : 0);

  let tierIdx = 0;
  for (let i = 1; i < QUEST_TIER_RANKS.length; i += 1) {
    const req = QUEST_TIER_RANKS[i];
    const progressMet = conqueredCount >= req.minConquered || totalStars >= req.minStars;
    const accMet = accuracyPct >= req.minAcc;
    if (progressMet && accMet) tierIdx = i;
  }
  const current = QUEST_TIER_RANKS[tierIdx];
  const next = QUEST_TIER_RANKS[tierIdx + 1] || null;
  let progressPct = 100;
  let nextHint = 'Peringkat tertinggi Quest tercapai';
  if (next) {
    const starRatio = next.minStars > 0 ? Math.min(1, totalStars / next.minStars) : 1;
    const conqRatio = next.minConquered > 0 ? Math.min(1, conqueredCount / next.minConquered) : 1;
    const accRatio = next.minAcc > 0 ? Math.min(1, accuracyPct / next.minAcc) : 1;
    progressPct = Math.round(((Math.max(starRatio, conqRatio) * 0.65) + (accRatio * 0.35)) * 100);
    nextHint = `Menuju ${next.label}: ${next.minConquered} cap atau ${next.minStars} bintang · akurasi ${next.minAcc}%`;
  }
  return {
    id: current.id,
    label: current.label,
    nextLabel: next?.label || null,
    nextHint,
    conqueredCount,
    totalStars,
    accuracyPct,
    totalAnswered,
    totalCorrect,
    bestCombo: Math.max(0, Number(store.bestCombo) || 0),
    rankedClears: Math.max(0, Number(store.rankedClears) || 0),
    progressPct,
  };
}

export function createChallengeMeta({ timedMode = false } = {}) {
  return {
    lives: MAX_STOP_LIVES,
    maxLives: MAX_STOP_LIVES,
    failed: false,
    roundLocked: false,
    roundCorrect: false,
    lockedRounds: {},
    correctCount: 0,
    answeredCount: 0,
    mistakesLog: [],
    combo: 0,
    bestCombo: 0,
    timedMode: Boolean(timedMode),
    timeLeftSec: TIMED_ROUND_SEC,
    timedOut: false,
    elapsedSec: 0,
    evalReady: false,
    mistakes: 0,
    noteOpen: false,
  };
}

export function recordChallengeAttempt(play, {
  roundKey,
  kicker = '',
  prompt = '',
  chosen = '',
  expected = '',
  explain = '',
  correct = false,
  deductLifeOnWrong = true,
  lockRound = true,
}) {
  if (!play) return { accepted: false };
  play.lockedRounds ??= {};
  if (lockRound && roundKey && play.lockedRounds[roundKey]) {
    return { accepted: false, duplicate: true };
  }
  if (lockRound && roundKey) play.lockedRounds[roundKey] = true;
  play.answeredCount = (play.answeredCount || 0) + 1;
  play.roundLocked = lockRound;
  play.roundCorrect = Boolean(correct);

  if (correct) {
    play.correctCount = (play.correctCount || 0) + 1;
    play.combo = (play.combo || 0) + 1;
    play.bestCombo = Math.max(play.bestCombo || 0, play.combo);
    return { accepted: true, correct: true, failed: false };
  }

  play.mistakes = (play.mistakes || 0) + 1;
  play.combo = 0;
  play.mistakesLog ??= [];
  play.mistakesLog.push({
    kicker: String(kicker || '').trim(),
    prompt: String(prompt || '').trim(),
    chosen: String(chosen || '-').trim(),
    expected: String(expected || '').trim(),
    explain: String(explain || '').trim(),
  });
  if (deductLifeOnWrong) {
    play.lives = Math.max(0, (play.lives ?? MAX_STOP_LIVES) - 1);
    if (play.lives <= 0) play.failed = true;
  }
  return { accepted: true, correct: false, failed: Boolean(play.failed) };
}
