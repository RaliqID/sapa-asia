import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  BOSS_STOP_IDX,
  TOTAL_STOPS,
  getNextStopIdx,
  haversineKm,
  isBossUnlocked,
  padPos,
  pickDistinctDecoys,
} from '../quest-data.mjs';
import { computeNextDailyStreak } from '../quest-daily.mjs';
import {
  SRS_RATINGS,
  buildSrsDeckCards,
  computeNextSrsCard,
  pickSrsQueue,
} from '../srs-deck.mjs';
import { ACHIEVEMENT_DEFS, evaluateAchievements } from '../passport-card.mjs';
import { DOSSIER_LANGUAGE_IDS, buildLanguageCourseFromDossier } from '../language-courses.mjs';
import { deskLanguageCatalog } from '../expedition-data.mjs';
import { MINIGAME_PRELOAD_LIST } from '../minigames/mg-assets.mjs';
import { computeExpeditionOverview, getNextExpeditionAction } from '../nara-companion.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;

test('quest geometry: 10 stops, boss unlocks only after 9 stars, labels never overflow to 3 digits', () => {
  assert.equal(TOTAL_STOPS, 10);
  assert.equal(BOSS_STOP_IDX, 9);
  assert.equal(padPos(1), '01');
  assert.equal(padPos(10), '10');
  assert.notEqual(padPos(10), '010');
  assert.equal(isBossUnlocked([0, 1, 2, 3, 4, 5, 6, 7]), false);
  assert.equal(isBossUnlocked([0, 1, 2, 3, 4, 5, 6, 7, 8]), true);
  assert.equal(getNextStopIdx([]), 0);
  assert.equal(getNextStopIdx([0, 1, 2]), 3);
  const km = haversineKm(106.8456, -6.2088, 139.6917, 35.6895);
  assert.ok(km > 5700 && km < 5900, `Jakarta-Tokyo should be about 5800 km, got ${km}`);
});

test('quest decoys never repeat tokens across options', () => {
  const pool = [
    { meaning: 'Halo, apa kabar?' },
    { meaning: 'Apa kabar / Halo' },
    { meaning: 'Terima kasih banyak' },
    { meaning: 'Selamat pagi' },
    { meaning: 'Sampai jumpa lagi' },
  ];
  for (let i = 0; i < 25; i++) {
    const decoys = pickDistinctDecoys('Selamat pagi', pool, 2);
    const texts = decoys.map(d => String(d).toLowerCase());
    assert.equal(new Set(texts).size, texts.length, `duplicate decoys: ${texts.join(' | ')}`);
    const bothKabar = texts.filter(t => /kabar/.test(t)).length;
    assert.ok(bothKabar <= 1, `near-duplicate decoys: ${texts.join(' | ')}`);
  }
});

test('daily streak continues on consecutive days, holds on same day, and resets after a gap', () => {
  assert.equal(computeNextDailyStreak(null, '2026-12-27'), 1);
  assert.equal(computeNextDailyStreak({ lastCompletedDate: '2026-12-26', streak: 4 }, '2026-12-27'), 5);
  assert.equal(computeNextDailyStreak({ lastCompletedDate: '2026-12-27', streak: 4 }, '2026-12-27'), 4);
  assert.equal(computeNextDailyStreak({ lastCompletedDate: '2026-12-20', streak: 9 }, '2026-12-27'), 1);
});

test('SM-2 schedule: lapses reset, successes grow intervals, ease never drops below 1.3', () => {
  const t0 = 1_800_000_000_000;
  const first = computeNextSrsCard(null, 4, t0);
  assert.equal(first.reps, 1);
  assert.equal(first.intervalDays, 1);
  assert.equal(first.dueAt, t0 + DAY_MS);

  const second = computeNextSrsCard(first, 4, t0 + DAY_MS);
  assert.equal(second.reps, 2);
  assert.equal(second.intervalDays, 3);
  assert.equal(second.mastered, true);

  const third = computeNextSrsCard(second, 4, t0 + 4 * DAY_MS);
  assert.ok(third.intervalDays > second.intervalDays);

  const lapse = computeNextSrsCard(third, 1, t0 + 10 * DAY_MS);
  assert.equal(lapse.reps, 0);
  assert.equal(lapse.intervalDays, 0);
  assert.equal(lapse.mastered, false);
  assert.equal(lapse.dueAt, t0 + 10 * DAY_MS + 60_000);

  let card = null;
  for (let i = 0; i < 40; i++) card = computeNextSrsCard(card, 3, t0 + i * DAY_MS);
  assert.ok(card.easeFactor >= 1.3);

  const easy = computeNextSrsCard(null, 5, t0);
  assert.ok(easy.intervalDays > first.intervalDays);
  assert.deepEqual(SRS_RATINGS.map(r => r.quality), [1, 3, 4, 5]);
});

test('SRS deck builds one sourced card per Asia fact, filters by region and queues due cards first', () => {
  const cards = buildSrsDeckCards({ catalog: [], savedPhraseIds: ['JPN'] });
  assert.equal(cards.length, 48);
  assert.ok(cards.every(c => c.script && c.meaning && c.lang));
  const saved = buildSrsDeckCards({ catalog: [], savedPhraseIds: ['JPN'], regionFilter: 'Tersimpan' });
  assert.deepEqual(saved.map(c => c.id), ['JPN']);

  const now = 1_800_000_000_000;
  const store = {
    cards: {
      IDN: { dueAt: now - 5000, reps: 2, intervalDays: 3 },
      THA: { dueAt: now + 3 * DAY_MS, reps: 2, intervalDays: 3 },
    },
  };
  const queue = pickSrsQueue({ cards, store, nowMs: now });
  assert.equal(queue[0].id, 'IDN');
  assert.equal(queue[queue.length - 1].id, 'THA');
  const onlyDue = pickSrsQueue({ cards, store, onlyDue: true, nowMs: now });
  assert.deepEqual(onlyDue.map(c => c.id), ['IDN']);
});

test('12 achievements span all 5 stages and unlock strictly from metrics', () => {
  assert.equal(ACHIEVEMENT_DEFS.length, 12);
  const stages = new Set(ACHIEVEMENT_DEFS.map(d => d.stage));
  assert.equal(stages.size, 5);
  const empty = evaluateAchievements({});
  assert.equal(empty.unlockedCount, 0);
  const full = evaluateAchievements({
    exploredCount: 48, regionsExplored: 5, completedTopics: 36, srsReviews: 99,
    questConqueredCount: 48, streak: 7, litLanterns: 10, minigameMedals: 3, foundArtifacts: 10, totalStamps: 12,
  });
  assert.equal(full.unlockedCount, 12);
  const partial = evaluateAchievements({ exploredCount: 1, litLanterns: 1 });
  assert.deepEqual(partial.items.filter(i => i.unlocked).map(i => i.id).sort(), ['first-step', 'island-lantern']);
});

test('all 9 dossier-backed languages convert into complete 3-topic courses', async () => {
  assert.equal(deskLanguageCatalog.length, 12);
  assert.equal(DOSSIER_LANGUAGE_IDS.length, 9);
  for (const id of DOSSIER_LANGUAGE_IDS) {
    const meta = deskLanguageCatalog.find(item => item.id === id);
    const dossier = JSON.parse(await readFile(new URL(`../../assets/dossiers/${id}.json`, import.meta.url), 'utf8'));
    const course = buildLanguageCourseFromDossier(meta, dossier, null);
    assert.ok(course, `course missing for ${id}`);
    assert.equal(course.topics.length, 3, `${id} must have 3 topics`);
    for (const topic of course.topics) {
      assert.ok(topic.materi.phraseScript, `${id}/${topic.id} lacks phrase`);
      assert.ok(topic.listen.options.length >= 2, `${id}/${topic.id} listen needs >= 2 options`);
      assert.equal(topic.listen.options.filter(o => o.correct).length, 1, `${id}/${topic.id} needs exactly 1 correct option`);
      assert.ok(topic.build.answerOrder.length >= 1);
      const tileTexts = topic.build.tiles.map(t => t.text).sort();
      assert.deepEqual(tileTexts, [...topic.build.answerOrder].sort(), `${id}/${topic.id} tiles must permute answerOrder`);
      assert.ok(topic.dialogue.turns.length >= 2, `${id}/${topic.id} dialogue needs >= 2 turns`);
      for (const turn of topic.dialogue.turns) {
        assert.equal(turn.choices.filter(c => c.correct).length, 1, `${id}/${topic.id} turn needs exactly 1 correct choice`);
      }
    }
  }
});

test('island boot preloads 2x archipelago village, stall, char, and prop assets', () => {
  const names = new Set(MINIGAME_PRELOAD_LIST.map(i => i.name));
  assert.ok(MINIGAME_PRELOAD_LIST.length >= 40, `expected >=40 island assets, got ${MINIGAME_PRELOAD_LIST.length}`);
  for (const required of ['planks.glb', 'fountain.glb', 'windmill.glb', 'stall-red.glb', 'stall-green.glb', 'char-player.glb', 'char-nara.glb', 'lantern.glb', 'chest.glb', 'ship-medium.glb']) {
    assert.ok(names.has(required), `${required} must be present in island preload`);
  }
});

test('Nara guides players through all 5 stages including the island', () => {
  const overview = computeExpeditionOverview({
    visitedIds: ['IDN'], conqueredIds: ['IDN'],
    langSummary: { completedTopics: 2, totalTopics: 36, masteredLanguages: 0 },
    minigameSummary: { litCount: 0, totalLanterns: 10 },
  });
  assert.deepEqual(Object.keys(overview.stages), ['atlas', 'desk', 'quest', 'minigame', 'expedition']);
  assert.equal(overview.totalTopics, 36);
  const next = getNextExpeditionAction({
    selectedCountryId: null, catalogById: new Map(), overview, conqueredIds: ['IDN'], visitedIds: ['IDN'],
  });
  assert.equal(next.view, 'minigame');

  const lit = computeExpeditionOverview({
    visitedIds: ['IDN'], conqueredIds: ['IDN'],
    langSummary: { completedTopics: 2, totalTopics: 36, masteredLanguages: 0 },
    minigameSummary: { litCount: 3, totalLanterns: 10 },
  });
  const after = getNextExpeditionAction({
    selectedCountryId: null, catalogById: new Map(), overview: lit, conqueredIds: ['IDN'], visitedIds: ['IDN'],
  });
  assert.equal(after.view, 'expedition');
});

test('Nara adaptive study coach prioritizes due SRS and builds honest offline advice', async () => {
  const { buildAdaptiveCoachPlan, buildOfflineAiAdvice } = await import('../dashboard-learning.mjs');
  const duePlan = buildAdaptiveCoachPlan({
    telemetry: { exploredCount: 2, completedTopics: 0, totalTopics: 36, srsDue: 4, questConqueredCount: 0, litLanterns: 0, foundArtifacts: 0, deskStamps: 0 },
    minutes: 10,
    countryName: 'Korea Selatan',
  });
  assert.equal(duePlan[0].target, 'srs');
  assert.equal(duePlan.length, 3);
  const advice = buildOfflineAiAdvice({
    telemetry: { exploredCount: 10, completedTopics: 3, totalTopics: 36, srsDue: 0 },
    minutes: 15,
    goal: 'Persiapan lomba geografi',
    countryName: 'Thailand',
  });
  assert.match(advice, /Persiapan lomba geografi/);
  assert.match(advice, /15 menit/);
});

test('Journal store classifies legacy & new kinds, persists notes/prefs/checks, and summarizes digest & coverage', async () => {
  const {
    classifyActivityEntry,
    computeHeatLevel,
    computeMonthMetrics,
    computeRegionCoverage,
    computeWeeklyDigest,
    loadCoachPrefs,
    loadDailyNote,
    loadSessionChecks,
    saveCoachPrefs,
    saveDailyNote,
    toggleSessionCheck,
  } = await import('../dashboard-journal-store.mjs');
  const uid = `qa-journal-${Date.now()}`;
  assert.equal(classifyActivityEntry({ kind: 'game', title: 'Pulau 3D · Lentera' }), 'game');
  assert.equal(classifyActivityEntry({ kind: 'quest', title: 'Pulau 3D · Lentera Lama' }), 'game');
  assert.equal(classifyActivityEntry({ kind: 'review', title: 'Dek SRS · Jepang' }), 'review');
  assert.equal(classifyActivityEntry({ kind: 'journal', title: 'Dek SRS · Jepang Lama' }), 'review');
  assert.equal(classifyActivityEntry({ kind: 'quest', title: 'Quest · Thailand' }), 'quest');

  assert.equal(computeHeatLevel(0), 0);
  assert.equal(computeHeatLevel(1), 1);
  assert.equal(computeHeatLevel(3), 2);
  assert.equal(computeHeatLevel(4), 3);

  saveDailyNote(uid, '2026-12-28', '  Catat salam Uzbek  ');
  assert.equal(loadDailyNote(uid, '2026-12-28'), 'Catat salam Uzbek');
  const longNote = 'A'.repeat(550);
  saveDailyNote(uid, '2026-12-28', longNote);
  assert.equal(loadDailyNote(uid, '2026-12-28').length, 550);
  saveDailyNote(uid, '2026-12-28', '   ');
  assert.equal(loadDailyNote(uid, '2026-12-28'), '');

  saveCoachPrefs(uid, { minutes: 15, focus: 'contest', countryId: 'KOR' });
  assert.deepEqual(loadCoachPrefs(uid), { minutes: 15, focus: 'contest', countryId: 'KOR' });
  saveCoachPrefs(uid, { minutes: 99, focus: 'invalid', countryId: 'invalid' });
  assert.deepEqual(loadCoachPrefs(uid), { minutes: 10, focus: 'balanced', countryId: '' });

  const { formatWeeklyDigestText } = await import('../dashboard-journal-store.mjs');
  const txt = formatWeeklyDigestText({
    today: '2026-12-28',
    streak: 3,
    longestStreak: 5,
    dueNow: 2,
    weekly: { activeDays: 2, totalActions: 3, topRegion: 'Asia Tenggara' },
    coverage: { rows: [{ region: 'Asia Tenggara', done: 2, total: 11, pct: 18 }] },
  });
  assert.match(txt, /Streak aktif: 3 hari/);
  assert.match(txt, /Asia Tenggara: 2\/11 \(18%\)/);
  assert.match(txt, /2 kartu/);

  const { loadSavedAdvice, saveSavedAdvice } = await import('../dashboard-journal-store.mjs');
  assert.equal(loadSavedAdvice(uid, '2026-12-28'), null);
  saveSavedAdvice(uid, '2026-12-28', { text: '1. Latihan 5 menit', label: 'Saran AI Nara', countryId: 'KOR', countryName: 'Korea Selatan', minutes: 5 });
  assert.deepEqual(loadSavedAdvice(uid, '2026-12-28'), {
    text: '1. Latihan 5 menit',
    label: 'Saran AI Nara',
    countryId: 'KOR',
    countryName: 'Korea Selatan',
    minutes: 5,
  });

  toggleSessionCheck(uid, '2026-12-28', 'step-srs');
  assert.equal(loadSessionChecks(uid, '2026-12-28').has('step-srs'), true);
  toggleSessionCheck(uid, '2026-12-28', 'step-srs');
  assert.equal(loadSessionChecks(uid, '2026-12-28').has('step-srs'), false);

  const catalog = [
    { id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara' },
    { id: 'THA', name: 'Thailand', region: 'Asia Tenggara' },
    { id: 'JPN', name: 'Jepang', region: 'Asia Timur' },
    { id: 'UZB', name: 'Uzbekistan', region: 'Asia Tengah' },
  ];
  const days = {
    '2026-12-28': [
      { kind: 'atlas', countryId: 'IDN', title: 'Atlas' },
      { kind: 'game', countryId: 'THA', title: 'Pulau 3D' },
    ],
    '2026-12-26': [{ kind: 'review', countryId: 'IDN', title: 'Dek SRS · Indonesia' }],
    '2026-11-10': [{ kind: 'atlas', countryId: 'JPN', title: 'Atlas Lama' }],
  };
  const month = computeMonthMetrics(days, '2026-12', '2026-12-28');
  assert.deepEqual(month, { activeDays: 2, totalActivities: 3, todayCount: 2 });

  const digest = computeWeeklyDigest(days, '2026-12-28', catalog);
  assert.equal(digest.activeDays, 2);
  assert.equal(digest.totalActions, 3);
  assert.equal(digest.topRegion, 'Asia Tenggara');

  const cov = computeRegionCoverage(catalog, ['IDN', 'THA'], []);
  assert.equal(cov.weakest.region, 'Asia Timur');
});

test('getSrsForecast groups overdue cards to today and future cards to exact local dates', async () => {
  const prevStorage = globalThis.localStorage;
  const mem = new Map();
  globalThis.localStorage = {
    getItem: key => (mem.has(key) ? mem.get(key) : null),
    setItem: (key, val) => { mem.set(key, String(val)); },
    removeItem: key => { mem.delete(key); },
  };
  try {
    const { getSrsForecast, recordSrsReview, toLocalDateKey } = await import('../srs-deck.mjs');
    const uid = `qa-srs-fc-${Date.now()}`;
    const nowMs = new Date(2026, 11, 28, 12, 0, 0).getTime();
    const res = recordSrsReview(uid, 'JPN', 4, nowMs);
    assert.ok(res.card.dueAt > nowMs);
    const dueKey = toLocalDateKey(res.card.dueAt);
    const todayKey = toLocalDateKey(nowMs);
    const overdueMs = nowMs - 2 * 24 * 3600 * 1000;
    recordSrsReview(uid, 'THA', 1, overdueMs);
    const forecast = getSrsForecast(uid, { catalog: [{ id: 'JPN', name: 'Jepang' }, { id: 'THA', name: 'Thailand' }], nowMs, daysAhead: 60 });
    assert.ok(Array.isArray(forecast.dueByDate[todayKey]));
    assert.equal(forecast.dueNow, 1);
    assert.equal(forecast.dueByDate[todayKey].some(card => card.id === 'THA' && card.overdue), true);
    assert.ok(forecast.dueByDate[dueKey]?.some(card => card.id === 'JPN' && !card.overdue));
    assert.equal(forecast.dueByDate[todayKey].some(card => card.id === 'JPN'), false);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('buildAdaptiveCoachPlan respects focus modes and exact minute sums for 5/10/15 minutes', async () => {
  const { buildAdaptiveCoachPlan } = await import('../dashboard-learning.mjs');
  const telemetry = { exploredCount: 4, completedTopics: 1, totalTopics: 36, srsDue: 0, questConqueredCount: 1, litLanterns: 0, foundArtifacts: 0, deskStamps: 0 };
  for (const minutes of [5, 10, 15]) {
    for (const focusMode of ['balanced', 'language', 'contest', 'explore']) {
      const steps = buildAdaptiveCoachPlan({ telemetry, minutes, countryName: 'Korea Selatan', focusMode });
      const sum = steps.reduce((acc, s) => acc + s.minutes, 0);
      assert.equal(sum, minutes, `expected sum=${minutes} for ${focusMode}, got ${sum}`);
      assert.ok(steps.length >= 2);
    }
  }
});

test('explorer onboarding derives archetypes, isolates accounts, and maps to coach prefs', async () => {
  const prevStorage = globalThis.localStorage;
  const mem = new Map();
  globalThis.localStorage = {
    getItem: key => (mem.has(key) ? mem.get(key) : null),
    setItem: (key, val) => { mem.set(key, String(val)); },
    removeItem: key => { mem.delete(key); },
  };
  try {
    const {
      deriveExplorerIdentity,
      formatExplorerCoachHint,
      hasCompletedExplorerOnboarding,
      loadExplorerProfile,
      saveExplorerProfile,
    } = await import('../explorer-onboarding.mjs');
    const derived = deriveExplorerIdentity({
      ageGroup: 'teen',
      goal: 'contest',
      level: 'experienced',
      dailyMinutes: 15,
      startingRegion: 'Asia Timur',
    });
    assert.equal(derived.archetype, 'Kandidat Duta Asia');
    assert.equal(derived.focus, 'contest');
    assert.equal(derived.dailyMinutes, 15);
    assert.equal(derived.startingCountryId, 'JPN');
    assert.equal(derived.recommendedView, 'quest');

    assert.equal(hasCompletedExplorerOnboarding('user-a'), false);
    const saved = saveExplorerProfile('user-a', {
      ageGroup: 'young-adult',
      goal: 'language',
      level: 'beginner',
      dailyMinutes: 5,
      startingRegion: 'Asia Barat',
    });
    assert.equal(hasCompletedExplorerOnboarding('user-a'), true);
    assert.equal(hasCompletedExplorerOnboarding('user-b'), false);
    assert.equal(loadExplorerProfile('user-a')?.startingCountryId, 'SAU');
    assert.equal(loadExplorerProfile('user-b'), null);
    assert.match(formatExplorerCoachHint(saved), /Penutur Lintas Aksara/);

    mem.set('sapa-asia.explorer-profile.v1.broken', '{not-json');
    assert.equal(loadExplorerProfile('broken'), null);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('dashboard-coach-plan helpers format legacy labels, greetings, country resolution, and picker filtering', async () => {
  const {
    buildGreetingText,
    formatAdviceLabel,
    renderPickerOptionsHtml,
    resolveSelectedCountry,
    sortedCountryCatalog,
  } = await import('../dashboard-coach-plan.mjs');
  assert.equal(formatAdviceLabel('Saran AI Nara'), 'Catatan Nara');
  assert.equal(formatAdviceLabel('Rencana Adaptif Lokal'), 'Panduan ringkas');
  assert.equal(formatAdviceLabel(''), 'Catatan Nara');
  assert.match(buildGreetingText({ streak: 0, srsDue: 3, completedSteps: 0, totalSteps: 3 }), /3 frasa/);
  assert.match(buildGreetingText({ streak: 4, srsDue: 0, completedSteps: 1, totalSteps: 3 }), /Streak 4 hari/);
  assert.match(buildGreetingText({ streak: 2, srsDue: 0, completedSteps: 3, totalSteps: 3 }), /tuntas/);

  const cat = sortedCountryCatalog([{ id: 'THA', name: 'Thailand', region: 'Asia Tenggara' }, { id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara' }]);
  assert.equal(cat[0].id, 'IDN');
  assert.deepEqual(resolveSelectedCountry(cat, 'THA', 'IDN', 'Asia'), { id: 'THA', name: 'Thailand' });
  assert.deepEqual(resolveSelectedCountry(cat, 'bad', 'IDN', 'Asia'), { id: 'IDN', name: 'Indonesia' });
  assert.match(renderPickerOptionsHtml(cat, 'THA', 'thai'), /data-pick-country="THA"/);
  assert.match(renderPickerOptionsHtml(cat, 'THA', 'zzz-tidak-ada'), /tidak ditemukan/);
});

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() { return map.size; },
    key: i => [...map.keys()][i] ?? null,
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
    dump: () => Object.fromEntries(map.entries()),
  };
}

test('progress-backup exports real learning prefixes, blocks secrets/data-images, rebinds userId, and rejects bad payloads', async () => {
  const { applyProgressBackup, buildProgressBackup, validateProgressBackup } = await import('../progress-backup.mjs');
  const srcStorage = createMemoryStorage({
    'sapa-asia.journal-notes.v1.alice': '{"2026-12-28":"Catatan Tokyo"}',
    'sapa-asia.lang-topics.v1.alice': '{"JPN":["salam"]}',
    'sapa-asia.dashboard.prefs.v1.alice': '{"theme":"dark"}',
    'sapa-asia.expedition.user.alice': '{"visited":["JPN"]}',
    'sapa-asia.coach-thread.v1.alice': '{"JPN":[{"role":"user","text":"Halo"}]}',
    'sapa-asia.session.v2': '{"token":"MUST-NOT-EXPORT"}',
    'sapa-asia.journal-notes.v1.bob': '{"2026-12-28":"Milik Bob"}',
  });
  const backup = buildProgressBackup('alice', srcStorage);
  assert.equal(backup.entryCount, 5);
  assert.equal('sapa-asia.session.v2' in backup.entries, false);
  assert.equal('sapa-asia.journal-notes.v1.bob' in backup.entries, false);

  const injected = JSON.stringify({
    ...backup,
    entries: {
      ...backup.entries,
      'sapa-asia.session.v2': '{"hijack":true}',
      'sapa-asia.coach-advice.v1.alice': 'data:image/png;base64,AAAA',
    },
  });
  const check = validateProgressBackup(injected);
  assert.equal(check.ok, true);
  assert.equal(check.count, 5);
  assert.equal(check.skipped, 2);

  const dstStorage = createMemoryStorage();
  const applied = applyProgressBackup(injected, 'charlie', dstStorage);
  assert.deepEqual(applied, { ok: true, restored: 5, skipped: 2 });
  assert.equal(dstStorage.getItem('sapa-asia.journal-notes.v1.charlie'), '{"2026-12-28":"Catatan Tokyo"}');
  assert.equal(dstStorage.getItem('sapa-asia.session.v2'), null);
  assert.equal(dstStorage.getItem('sapa-asia.coach-advice.v1.charlie'), null);

  assert.equal(validateProgressBackup('{bad-json').ok, false);
  assert.equal(validateProgressBackup('x'.repeat(520 * 1024)).ok, false);
  assert.equal(validateProgressBackup(JSON.stringify({ format: 'other', version: 1, entries: {} })).ok, false);
});

test('coach thread persists max 8 text-only messages per country and isolates accounts', async () => {
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    const { appendCoachThread, clearCoachThread, loadCoachThread } = await import('../dashboard-journal-store.mjs');
    const alice = 'thread-alice';
    const bob = 'thread-bob';
    for (let i = 1; i <= 10; i += 1) {
      appendCoachThread(alice, 'JPN', { role: i % 2 ? 'user' : 'nara', text: `Pesan ${i}`, hasImage: i === 3 });
    }
    const jpn = loadCoachThread(alice, 'JPN');
    assert.equal(jpn.length, 8);
    assert.equal(jpn[0].text, 'Pesan 3');
    assert.equal(jpn[0].hasImage, true);
    assert.equal(jpn[7].text, 'Pesan 10');
    assert.equal(loadCoachThread(alice, 'THA').length, 0);
    assert.equal(loadCoachThread(bob, 'JPN').length, 0);
    clearCoachThread(alice, 'JPN');
    assert.equal(loadCoachThread(alice, 'JPN').length, 0);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});
