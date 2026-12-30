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
  for (const required of ['hall-grand-hall.glb', 'hall-windmill-house.glb', 'fountain.glb', 'pf-river-boat.glb', 'stall-red.glb', 'stall-green.glb', 'char-player.glb', 'char-nara.glb', 'lantern.glb', 'chest.glb']) {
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
  const { SESSION_PRESETS, getStepCtaLabel, renderSessionBudgetBarHtml } = await import('../dashboard-coach-plan.mjs');
  const langSteps = buildAdaptiveCoachPlan({ telemetry, minutes: 15, countryName: 'Indonesia', focusMode: 'language' });
  assert.equal(langSteps[0].target, 'desk');
  assert.equal(langSteps[1].target, 'quest');
  assert.equal(SESSION_PRESETS[5].paceId, 'Cepat');
  assert.equal(SESSION_PRESETS[15].paceId, 'Mendalam');
  assert.equal(getStepCtaLabel(langSteps[0], { isEn: false }), 'Mulai Bahasa');
  assert.equal(getStepCtaLabel(langSteps[1], { isEn: true }), 'Start Quest');
  const budgetHtml = renderSessionBudgetBarHtml(langSteps, new Set([langSteps[0].id]), new Set());
  assert.match(budgetHtml, /na-budget-seg is-done/);
  assert.match(budgetHtml, /na-budget-seg is-current/);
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

test('progression computes progressive unified levels, tier ranks, XP breakdown, and non-spurious level-up detection', async () => {
  const { checkAndStoreLevelUp, computeUnifiedLevel, computeXpBreakdown, xpThresholdForLevel } = await import('../progression.mjs');
  // Thresholds grow strictly steeper per level
  const step1 = xpThresholdForLevel(2) - xpThresholdForLevel(1);
  const step2 = xpThresholdForLevel(3) - xpThresholdForLevel(2);
  const step3 = xpThresholdForLevel(4) - xpThresholdForLevel(3);
  assert.ok(step2 > step1 && step3 > step2, `expected progressive steps, got ${step1}, ${step2}, ${step3}`);

  const lv1 = computeUnifiedLevel(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.rankId, 'bronze');
  assert.equal(lv1.xpToNext, 100);

  // 210 XP (the exact bug screenshot value!) must now be Level 2, NOT Level 1
  const lv2 = computeUnifiedLevel(210);
  assert.equal(lv2.level, 2);
  assert.equal(lv2.xpIntoLevel, 110);
  assert.equal(lv2.xpRequired, 150);
  assert.equal(lv2.xpToNext, 40);

  // High XP keeps scaling beyond table without getting stuck
  const beyond = computeUnifiedLevel(6800);
  assert.equal(beyond.level, 13);
  assert.equal(beyond.rankId, 'legend');

  const bd = computeXpBreakdown({ atlasXp: 50, languageXp: 65, questXp: 120, srsXp: 15, minigameXp: 40 });
  assert.equal(bd.totalXp, 290);
  assert.equal(bd.level, 3);
  assert.equal(bd.items.length, 5);

  const mem = createMemoryStorage();
  assert.equal(checkAndStoreLevelUp('u1', 2, mem).leveledUp, false, 'initial seed must not fire fake toast');
  assert.equal(checkAndStoreLevelUp('u1', 2, mem).leveledUp, false, 'same level must not fire toast');
  assert.deepEqual(checkAndStoreLevelUp('u1', 3, mem), { leveledUp: true, fromLevel: 2, toLevel: 3 });
});

test('language-assessment enforces lock-on gating, 70% pass threshold, mistake review, and remedi subset', async () => {
  const {
    buildRemediSession,
    computeLessonScore,
    createAssessmentSession,
    firstUnansweredDestination,
    isStepUnlocked,
  } = await import('../language-assessment.mjs');
  const topic = { dialogue: { turns: [{}, {}] } };
  const s = createAssessmentSession();
  assert.equal(isStepUnlocked('dialogue', topic, s, {}), false, 'dialogue must be locked before listen & build');
  assert.equal(isStepUnlocked('summary', topic, s, {}), false, 'summary must be locked before all items answered');

  // Wrong listen + right build locks practice done -> dialogue unlocks
  s.listen = { label: 'Dengar', correct: false, chosen: 'Salah', expected: 'Benar', explanation: 'Karena...' };
  assert.equal(isStepUnlocked('dialogue', topic, s, {}), false, 'dialogue still locked before build');
  s.build = { label: 'Susun', correct: true, chosen: 'Benar', expected: 'Benar', explanation: 'Pas' };
  assert.equal(isStepUnlocked('dialogue', topic, s, {}), true, 'dialogue unlocks once both answered');
  assert.equal(isStepUnlocked('summary', topic, s, {}), false, 'summary still locked until dialogue turns answered');

  s.dialogue[0] = { label: 'Dialog 1', correct: false, chosen: 'Kasar', expected: 'Sopan', explanation: 'Gunakan bentuk sopan' };
  s.dialogue[1] = { label: 'Dialog 2', correct: true, chosen: 'Tepat', expected: 'Tepat', explanation: 'Bagus' };
  const score50 = computeLessonScore(topic, s);
  assert.equal(score50.total, 4);
  assert.equal(score50.correct, 2);
  assert.equal(score50.pct, 50);
  assert.equal(score50.passed, false, '50% must fail 70% threshold');
  assert.equal(score50.stars, 0);
  assert.equal(score50.mistakes.length, 2);
  assert.equal(isStepUnlocked('summary', topic, s, {}), true);

  // Remedi resets ONLY the 2 wrong items and routes directly to first missed item
  const rem = buildRemediSession(topic, s);
  assert.deepEqual(rem.remediIds, ['listen', 'dlg:0']);
  assert.equal(rem.listen, null);
  assert.ok(rem.build, 'correct build must be preserved in remedi');
  assert.equal(rem.dialogue[0], undefined);
  assert.ok(rem.dialogue[1], 'correct turn 2 must be preserved in remedi');
  assert.deepEqual(firstUnansweredDestination(topic, rem), { step: 'practice', practiceSub: 'listen' });

  rem.listen = { correct: true };
  rem.dialogue[0] = { correct: true };
  const score100 = computeLessonScore(topic, rem);
  assert.equal(score100.pct, 100);
  assert.equal(score100.passed, true);
  assert.equal(score100.stars, 3);
});

test('SRS Studio R4: interval previews, zero-overlap quiz decoys across all 48 cards, region mastery, forecast buckets, and daily streak', async () => {
  const {
    buildSrsDeckCards,
    buildSrsQuizOptions,
    computeNextSrsCard,
    computeRegionMastery,
    computeSrsForecastBuckets,
    getSrsStats,
    previewSrsIntervals,
    recordSrsReview,
  } = await import('../srs-deck.mjs');
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    const t0 = new Date('2026-12-28T09:00:00').getTime();
    const freshIntervals = previewSrsIntervals(null, t0);
    assert.deepEqual(freshIntervals, { 1: '1 mnt', 3: '1 hari', 4: '1 hari', 5: '4 hari' });
    const afterOne = computeNextSrsCard(null, 4, t0);
    assert.equal(previewSrsIntervals(afterOne, t0 + DAY_MS)[4], '3 hari');

    const catalog = [
      { id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara' },
      { id: 'JPN', name: 'Jepang', region: 'Asia Timur' },
      { id: 'IND', name: 'India', region: 'Asia Selatan' },
      { id: 'UZB', name: 'Uzbekistan', region: 'Asia Tengah' },
      { id: 'SAU', name: 'Arab Saudi', region: 'Asia Barat' },
    ];
    const cards = buildSrsDeckCards({ catalog: [] });
    assert.equal(cards.length, 48);

    // Every single card out of 48 must generate 4 distinct unambiguous options in both quiz modes
    for (const card of cards) {
      const meaningOpts = buildSrsQuizOptions(card, cards, 'quiz-meaning', { count: 4, seed: 'qa' });
      assert.equal(meaningOpts.length, 4, `${card.id} quiz-meaning must have 4 options`);
      assert.equal(meaningOpts.filter(o => o.correct).length, 1, `${card.id} quiz-meaning needs 1 correct`);
      assert.equal(new Set(meaningOpts.map(o => o.label.toLowerCase())).size, 4, `${card.id} duplicate meaning labels`);

      const audioOpts = buildSrsQuizOptions(card, cards, 'quiz-audio', { count: 4, seed: 'qa' });
      assert.equal(audioOpts.length, 4, `${card.id} quiz-audio must have 4 options`);
      assert.equal(audioOpts.filter(o => o.correct).length, 1, `${card.id} quiz-audio needs 1 correct`);
      assert.equal(new Set(audioOpts.map(o => o.label)).size, 4, `${card.id} duplicate audio labels`);
    }

    const uid = 'r4-srs-user';
    recordSrsReview(uid, 'IDN', 4, t0 - DAY_MS);
    recordSrsReview(uid, 'IDN', 4, t0); // mastered now (interval 3d)
    recordSrsReview(uid, 'JPN', 4, t0); // due tomorrow (interval 1d)
    recordSrsReview(uid, 'SAU', 1, t0); // due in 1m (today)
    const stats = getSrsStats(uid, 48, t0);
    assert.equal(stats.masteredCount, 1);
    assert.equal(stats.todayCount, 3);
    assert.equal(stats.reviewStreak, 2);
    assert.equal(stats.bonusXp, 15);

    const catCards = buildSrsDeckCards({ catalog });
    const regions = computeRegionMastery(catCards, { cards: { IDN: { mastered: true } } });
    assert.equal(regions.length, 5);
    assert.equal(regions.find(r => r.region === 'Asia Tenggara').pct, 100);

    const buckets = computeSrsForecastBuckets(uid, { catalog, nowMs: t0 });
    assert.equal(buckets.find(b => b.id === 'today').count, 1); // SAU
    assert.equal(buckets.find(b => b.id === 'tomorrow').count, 1); // JPN
    assert.equal(buckets.find(b => b.id === 'week').count, 1); // IDN (+3d)
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('Quest R5: 48/48 countries zero ambiguous decoys (<40% overlap), 3-heart lock-on, combo multiplier, and Tier Rank', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const {
    computeComboBonusXp,
    computeQuestTierRank,
    createChallengeMeta,
    getComboMultiplier,
    recordChallengeAttempt,
    tokenOverlapRatio,
  } = await import('../quest-challenge.mjs');
  const { buildStopPlayState } = await import('../quest-stop-builder.mjs');

  // 1. Combo multiplier & XP bonus
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(2), 1.25);
  assert.equal(getComboMultiplier(3), 1.5);
  assert.equal(getComboMultiplier(5), 2);
  assert.equal(computeComboBonusXp(15, 4), 15);
  assert.equal(computeComboBonusXp(80, 4), 30); // capped at 30 XP

  // 2. Lock-on, 3 hearts, mistakes log, and fail state
  const play = createChallengeMeta({ timedMode: true });
  const r1 = recordChallengeAttempt(play, { roundKey: 'q1', kicker: 'R1', prompt: 'P1', chosen: 'Salah', expected: 'Benar', correct: false });
  assert.equal(r1.failed, false);
  assert.equal(play.lives, 2);
  assert.equal(play.combo, 0);
  assert.equal(play.mistakesLog.length, 1);
  const dup = recordChallengeAttempt(play, { roundKey: 'q1', correct: true });
  assert.equal(dup.duplicate, true, 'locked round must reject duplicate scoring');
  recordChallengeAttempt(play, { roundKey: 'q2', correct: false });
  const r3 = recordChallengeAttempt(play, { roundKey: 'q3', correct: false });
  assert.equal(r3.failed, true, '3 wrong answers must fail the stop');
  assert.equal(play.lives, 0);

  // 3. Tier Rank scaling
  assert.equal(computeQuestTierRank({ conquered: [], stars: {}, totalCorrect: 0, totalAnswered: 0 }).label, 'Perunggu');
  assert.equal(computeQuestTierRank({ conquered: ['IDN', 'JPN', 'THA'], stars: {}, totalCorrect: 7, totalAnswered: 10 }).label, 'Perak');
  assert.equal(computeQuestTierRank({ conquered: Array(8).fill('IDN'), stars: {}, totalCorrect: 15, totalAnswered: 20 }).label, 'Emas');
  assert.equal(computeQuestTierRank({ conquered: Array(18).fill('IDN'), stars: {}, totalCorrect: 85, totalAnswered: 100 }).label, 'Platinum');
  assert.equal(computeQuestTierRank({ conquered: Array(32).fill('IDN'), stars: {}, totalCorrect: 92, totalAnswered: 100 }).label, 'Legenda Asia');

  // 4. Full 48-country anti-ambiguity audit against real dist card & basics JSONs
  const cat = JSON.parse(readFileSync(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8')).countries;
  const cardDataCache = new Map();
  const basicsDataCache = new Map();
  for (const c of cat) {
    const cp = new URL(`../../dist/landing/profile/data/${c.id}.json`, import.meta.url);
    const bp = new URL(`../../dist/landing/profile/basics/${c.id}.json`, import.meta.url);
    if (existsSync(cp)) cardDataCache.set(c.id, JSON.parse(readFileSync(cp, 'utf8')));
    if (existsSync(bp)) basicsDataCache.set(c.id, JSON.parse(readFileSync(bp, 'utf8')));
  }
  const pool = cat.map(i => ({ id: i.id, name: i.name, region: i.region, lon: i.labelCoordinates[0], lat: i.labelCoordinates[1] }));
  const hits = [];
  for (const country of pool) {
    for (let idx = 1; idx < 10; idx += 1) {
      const stopPlay = buildStopPlayState({
        stopIdx: idx, country, pool, basics: basicsDataCache.get(country.id), caches: { cardDataCache, basicsDataCache },
      });
      const sets = [];
      if (stopPlay.beats) stopPlay.beats.forEach(b => sets.push([`${idx}:${b.kicker}`, b.options.map(o => o.label)]));
      if (stopPlay.options) sets.push([`${idx}:opt`, stopPlay.options.map(o => o.label)]);
      if (stopPlay.extraPhrase?.options) sets.push([`${idx}:p2`, stopPlay.extraPhrase.options.map(o => o.label)]);
      if (stopPlay.questions) stopPlay.questions.forEach(q => sets.push([`${idx}:${q.kicker}`, q.options.map(o => o.label)]));
      for (const [tag, labels] of sets) {
        if (/PUSAT KOTA|KLASIFIKASI|KAWASAN ASIA|KOORDINAT|VERIFIKASI PASPOR|KOMPAS TETANGGA|KORIDOR PERBATASAN/.test(tag)) continue;
        for (let i = 0; i < labels.length; i += 1) {
          for (let j = i + 1; j < labels.length; j += 1) {
            const r = tokenOverlapRatio(labels[i], labels[j]);
            if (r >= 0.4) hits.push(`${country.id} ${tag} (${r.toFixed(2)}): "${labels[i]}" vs "${labels[j]}"`);
          }
        }
      }
    }
  }
  assert.deepEqual(hits, [], `Ambiguous quest decoys found:\n${hits.slice(0, 10).join('\n')}`);
});

test('Collector Desk R6: rank visuals scale physically, 6 secret postcards unlock from real metrics, and key is allowlisted', async () => {
  const { SECRET_POSTCARDS, evaluateCollectorPostcards, resolveRankVisual } = await import('../expedition-collector.mjs');
  const { isAllowedLearningKey } = await import('../progression.mjs');
  assert.equal(SECRET_POSTCARDS.length, 6);
  assert.equal(isAllowedLearningKey('sapa-asia.collector-postcards.v1.user-1'), true);

  const bronze = resolveRankVisual('bronze', 0);
  const gold = resolveRankVisual('gold', 6);
  const legend = resolveRankVisual('legend', 12);
  assert.ok(bronze.tokenCount < gold.tokenCount && gold.tokenCount < legend.tokenCount);
  assert.notEqual(bronze.color, gold.color);

  const zero = evaluateCollectorPostcards({ visitedCount: 0, questStampCount: 0, totalStamps: 0, completedTopics: 0, totalXp: 0, level: 1 }, []);
  assert.equal(zero.unlockedCount, 0);
  const starter = evaluateCollectorPostcards({ visitedCount: 3, questStampCount: 0, totalStamps: 0, completedTopics: 1, totalXp: 110, level: 2 }, ['silk-caravan']);
  assert.equal(starter.unlockedCount, 3);
  assert.equal(starter.openedCount, 1);
  const full = evaluateCollectorPostcards({ visitedCount: 10, questStampCount: 5, totalStamps: 10, completedTopics: 6, totalXp: 1500, level: 6 }, []);
  assert.equal(full.unlockedCount, 6);
});

test('V3: 48/48 truthful photo captions, spoiler-free PETA VISUAL, and zero semantic synonym collisions in Quest & SRS', async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const { ASIA_FACTS } = await import('../asia-facts.mjs');
  const { areMeaningsConfusable } = await import('../quest-challenge.mjs');
  const { buildCountryStops, buildStopPlayState, resolvePhotoCaption } = await import('../quest-stop-builder.mjs');
  const { renderPlayView } = await import('../quest-play-views.mjs');
  const { buildSrsDeckCards, buildSrsQuizOptions } = await import('../srs-deck.mjs');

  const cat = JSON.parse(readFileSync(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8')).countries;
  const cardDataCache = new Map();
  const basicsDataCache = new Map();
  for (const c of cat) {
    const cp = new URL(`../../dist/landing/profile/data/${c.id}.json`, import.meta.url);
    const bp = new URL(`../../dist/landing/profile/basics/${c.id}.json`, import.meta.url);
    if (existsSync(cp)) cardDataCache.set(c.id, JSON.parse(readFileSync(cp, 'utf8')));
    if (existsSync(bp)) basicsDataCache.set(c.id, JSON.parse(readFileSync(bp, 'utf8')));
  }
  const caches = { cardDataCache, basicsDataCache };
  const pool = cat.map(i => ({ id: i.id, name: i.name, region: i.region, lon: i.labelCoordinates[0], lat: i.labelCoordinates[1] }));

  // Verify exact real captions for known mismatch countries
  assert.equal(resolvePhotoCaption('SAU', '/landing/profile/photos/SAU/jeddah-hero.webp', caches), 'Fasad rumah Al-Balad, Jeddah');
  assert.match(resolvePhotoCaption('AFG', '/landing/profile/photos/AFG/afg-valley.webp', caches), /Bamiyan/i);
  assert.match(resolvePhotoCaption('IDN', '/landing/profile/photos/IDN/borobudur.webp', caches), /Borobudur/i);
  assert.match(resolvePhotoCaption('IND', '/landing/profile/photos/IND/taj-mahal-lengkung.webp', caches), /Taj Mahal/i);

  // Explicit synonym cluster checks
  assert.equal(areMeaningsConfusable('Semoga damai menyertaimu', 'Halo / Salam'), true);
  assert.equal(areMeaningsConfusable('Damai / Halo', 'Salam hormat'), true);
  assert.equal(areMeaningsConfusable('Semoga damai menyertaimu', 'Terima kasih banyak'), false);

  const semanticHits = [];
  for (const country of pool) {
    const stops = buildCountryStops(country, caches);
    const cardHero = cardDataCache.get(country.id)?.photo;
    if (country.id === 'JPN') {
      assert.equal(stops[0].photoCaption, 'Gunung Fuji, Jepang');
    } else if (cardHero?.src && cardHero?.caption) {
      assert.equal(stops[0].photo, cardHero.src);
      assert.equal(stops[0].photoCaption, cardHero.caption);
    }
    // Check Quest Pos 02 (greeting) + Pos 10 (boss Q1 meaning)
    const p2 = buildStopPlayState({ stopIdx: 1, country, pool, basics: basicsDataCache.get(country.id), caches });
    const gLabels = p2.options.map(o => o.label);
    for (let i = 0; i < gLabels.length; i += 1) {
      for (let j = i + 1; j < gLabels.length; j += 1) {
        if (areMeaningsConfusable(gLabels[i], gLabels[j])) {
          semanticHits.push(`Quest ${country.id} Pos02: "${gLabels[i]}" vs "${gLabels[j]}"`);
        }
      }
    }
    const p5 = buildStopPlayState({ stopIdx: 4, country, pool, basics: basicsDataCache.get(country.id), caches });
    const visualBeat = p5.beats.find(b => b.kicker === 'PETA VISUAL');
    assert.equal(visualBeat?.hidePhotoSpoiler, true, `${country.id} PETA VISUAL must hide photo spoiler`);
    assert.equal(visualBeat?.hideCountrySpoiler, true, `${country.id} PETA VISUAL must hide country spoiler`);
    if (country.id === 'SAU') {
      const vIdx = p5.beats.indexOf(visualBeat);
      const htmlBefore = renderPlayView({
        state: { activePlay: { ...p5, beatIdx: vIdx, beatPassed: false, solved: false }, animKind: 'none' },
        country,
        caches,
      });
      assert.doesNotMatch(htmlBefore, /Tuan Rumah · Riyadh/i, 'PETA VISUAL must not leak host capital before answer');
      assert.doesNotMatch(htmlBefore, /Kembali ke Jalur Arab Saudi/i, 'PETA VISUAL must not leak country in back button before answer');
      assert.doesNotMatch(htmlBefore, /Jendela kayu/i, 'PETA VISUAL must not borrow stop.photoCaption from another photo');

      // Guard: even if a beat has a different uncaptioned photo, never borrow stop.photoCaption
      const mismatched = {
        ...p5,
        beatIdx: vIdx,
        beatPassed: true,
        solved: false,
        beats: p5.beats.map((b, idx) => (idx === vIdx ? { ...b, photo: '/landing/media/countries/SAU.webp', photoCaption: '' } : b)),
      };
      const htmlMismatch = renderPlayView({ state: { activePlay: mismatched, animKind: 'none' }, country, caches });
      assert.doesNotMatch(htmlMismatch, /Jendela kayu di sebuah rumah Jeddah lama/i, 'Uncaptioned beat.photo must never borrow stop.photoCaption');
    }

    const p10 = buildStopPlayState({ stopIdx: 9, country, pool, basics: basicsDataCache.get(country.id), caches });
    const bLabels = p10.questions[0].options.map(o => o.label);
    for (let i = 0; i < bLabels.length; i += 1) {
      for (let j = i + 1; j < bLabels.length; j += 1) {
        if (areMeaningsConfusable(bLabels[i], bLabels[j])) {
          semanticHits.push(`Quest ${country.id} BossQ1: "${bLabels[i]}" vs "${bLabels[j]}"`);
        }
      }
    }
  }

  // Check SRS Tebak Arti across ALL 48 cards
  const allSrs = buildSrsDeckCards({ catalog: cat, savedPhraseIds: [], regionFilter: 'Semua' });
  assert.equal(allSrs.length, Object.keys(ASIA_FACTS).length);
  for (const card of allSrs) {
    const opts = buildSrsQuizOptions(card, allSrs, 'quiz-meaning', { count: 4, seed: 'v3-audit' });
    assert.equal(opts.length, 4, `SRS ${card.id} must have 4 options`);
    for (let i = 0; i < opts.length; i += 1) {
      for (let j = i + 1; j < opts.length; j += 1) {
        if (areMeaningsConfusable(opts[i].label, opts[j].label)) {
          semanticHits.push(`SRS ${card.id}: "${opts[i].label}" vs "${opts[j].label}"`);
        }
      }
    }
  }

  assert.deepEqual(semanticHits, [], `Semantic synonym collisions found:\n${semanticHits.slice(0, 12).join('\n')}`);
});

test('V4: 12/12 languages (36 topics) have pure target-language dialogues, romanization, translations, and zero fallbacks', async () => {
  const { PURE_LANGUAGE_DIALOGUES, getPureDialogue, hasNonLatinScript, isRtlLang } = await import('../language-dialogues.mjs');
  const { deskLanguageCatalog } = await import('../expedition-data.mjs');
  const { buildLanguageCourseFromDossier } = await import('../language-courses.mjs');
  const { existsSync, readFileSync } = await import('node:fs');

  const TOPIC_IDS = ['greetings', 'directions', 'ordering'];
  const NON_MALAY_FOREIGN = ['JPN', 'SGP', 'KOR', 'CHN', 'THA', 'VNM', 'SAU', 'IND', 'TUR', 'PHL'];
  const ID_LEAK_RE = /\b(selamat|terima kasih|boleh saya|bisa saya|yang bisa|tidak|berapa harga|silakan|apakah|permisi|sebelum|ketika|sampai jumpa|di sebelah)\b/i;

  assert.equal(deskLanguageCatalog.length, 12);
  let topicCount = 0;
  for (const meta of deskLanguageCatalog) {
    assert.ok(PURE_LANGUAGE_DIALOGUES[meta.id], `Missing pure dialogues for ${meta.id}`);
    for (const tid of TOPIC_IDS) {
      const dlg = getPureDialogue(meta.id, tid);
      assert.ok(dlg && Array.isArray(dlg.turns) && dlg.turns.length >= 2, `Missing >=2 turns for ${meta.id}/${tid}`);
      topicCount += 1;

      const checkLine = (line, where) => {
        assert.equal(typeof line?.script, 'string', `${where} missing script`);
        assert.ok(line.script.trim().length > 0, `${where} empty script`);
        assert.ok(line.lang && /^[a-z]{2,3}-[A-Z]{2}$/.test(line.lang), `${where} invalid lang: ${line.lang}`);
        if (meta.id !== 'IDN') {
          assert.ok(line.meaning.trim().length > 0, `${where} missing Indonesian meaning`);
        }
        if (hasNonLatinScript(meta.id)) {
          assert.ok(line.reading.trim().length > 0, `${where} missing romanization reading`);
          assert.doesNotMatch(line.script, /[A-Za-z]/, `${where} non-Latin script leaked ASCII letters: ${line.script}`);
        }
        if (NON_MALAY_FOREIGN.includes(meta.id)) {
          assert.doesNotMatch(line.script, ID_LEAK_RE, `${where} leaked Indonesian phrase: ${line.script}`);
        }
      };

      dlg.turns.forEach((turn, idx) => {
        const prefix = `${meta.id}/${tid}#${idx}`;
        checkLine(turn.npcLine, `${prefix}.npcLine`);
        assert.ok(turn.hint?.trim(), `${prefix} missing hint`);
        assert.ok(turn.choices.length >= 2, `${prefix} needs >=2 choices`);
        assert.equal(turn.choices.filter(c => c.correct).length, 1, `${prefix} needs exactly 1 correct choice`);
        turn.choices.forEach((ch, ci) => {
          checkLine(ch.label, `${prefix}.choice[${ci}].label`);
          checkLine(ch.npcReply, `${prefix}.choice[${ci}].npcReply`);
          assert.ok(ch.note?.trim(), `${prefix}.choice[${ci}] missing note`);
        });
      });
    }

    if (!meta.available) {
      const dp = new URL(`../../dist/landing/profile/dossier/${meta.id}.json`, import.meta.url);
      assert.equal(existsSync(dp), true, `Missing dossier for ${meta.id}`);
      const course = buildLanguageCourseFromDossier(meta, JSON.parse(readFileSync(dp, 'utf8')), null);
      for (const topic of course.topics) {
        const firstNpc = topic.dialogue.turns[0].npcLine;
        assert.equal(typeof firstNpc, 'object', `${meta.id}/${topic.id} must use structured pure dialogue`);
        assert.doesNotMatch(firstNpc.script, /Selamat datang di kedai kami/i, `${meta.id}/${topic.id} hit legacy fallback`);
      }
    }
  }
  assert.equal(topicCount, 36);
  assert.equal(isRtlLang('ar-SA'), true);
  assert.equal(isRtlLang('ja-JP'), false);
});

test('V5: static audio manifest resolves exact/base/dual keys cleanly and every referenced MP3 exists under budget', async () => {
  const { existsSync, readFileSync, statSync } = await import('node:fs');
  const { resolveAudioClipUrl } = await import('../audio-player.mjs');
  const { ASIA_FACTS } = await import('../asia-facts.mjs');

  const fakeManifest = {
    entries: {
      'ja-jp|すみません': '/landing/media/audio/phrases/111111111111.mp3',
      'ko|안녕하세요': '/landing/media/audio/phrases/222222222222.mp3',
      'en-sg|Hello / Selamat pagi': '/landing/media/audio/phrases/333333333333.mp3',
    },
  };
  assert.equal(resolveAudioClipUrl('すみません', 'ja-JP', fakeManifest), '/landing/media/audio/phrases/111111111111.mp3');
  assert.equal(resolveAudioClipUrl('안녕하세요', 'ko-KR', fakeManifest), '/landing/media/audio/phrases/222222222222.mp3');
  assert.equal(resolveAudioClipUrl('Hello', 'en-SG', fakeManifest), '/landing/media/audio/phrases/333333333333.mp3');
  assert.equal(resolveAudioClipUrl('tidak ada', 'id-ID', fakeManifest), null);

  const manifestUrl = new URL('../media/audio/manifest.json', import.meta.url);
  assert.equal(existsSync(manifestUrl), true, 'landing/media/audio/manifest.json must exist');
  const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
  assert.equal(resolveAudioClipUrl('السَّلَامُ عَلَيْكُمْ', 'ar-SA', manifest), '/landing/media/audio/phrases/e2a621775b13.mp3');
  const keys = Object.keys(manifest.entries || {});
  assert.ok(keys.length >= 350, `Expected >=350 audio clips, got ${keys.length}`);
  assert.ok(manifest.totalMB < 15, `Audio bundle exceeded 15 MB budget: ${manifest.totalMB} MB`);

  let totalBytes = 0;
  for (const [k, rel] of Object.entries(manifest.entries)) {
    const fileUrl = new URL(`../..${rel}`, import.meta.url);
    assert.equal(existsSync(fileUrl), true, `Missing audio file for ${k}: ${rel}`);
    const sz = statSync(fileUrl).size;
    assert.ok(sz > 500, `Audio file suspiciously tiny (${sz}B): ${rel}`);
    totalBytes += sz;
  }
  assert.ok(totalBytes > 100000);

  let coveredGreetings = 0;
  for (const fact of Object.values(ASIA_FACTS)) {
    if (resolveAudioClipUrl(fact.script, fact.lang, manifest)) coveredGreetings += 1;
  }
  assert.ok(coveredGreetings >= 40, `Expected >=40/48 greetings covered in manifest, got ${coveredGreetings}`);
});

test('A2: deep-link negara works for all 48 countries in Quest/Expedition/Coach and Quest cards use Etika Khas badge', async () => {
  const { JOURNEY_VIEWS, readWorkspaceRoute } = await import('../dashboard-shell-helpers.mjs');
  const { renderLobbyView } = await import('../quest-views.mjs');

  assert.equal(JOURNEY_VIEWS.has('quest'), true);
  assert.equal(JOURNEY_VIEWS.has('expedition'), true);
  assert.equal(JOURNEY_VIEWS.has('coach'), true);

  const prevWindow = globalThis.window;
  const viewPanels = { atlas: {}, desk: {}, quest: {}, expedition: {}, coach: {}, calendar: {}, basics: {}, discover: {} };
  try {
    globalThis.window = { location: { search: '?tab=quest&negara=SAU' } };
    const rQuest = readWorkspaceRoute(viewPanels, 'atlas');
    assert.equal(rQuest.view, 'quest');
    assert.equal(rQuest.mapId, 'SAU');

    globalThis.window = { location: { search: '?tab=expedition&negara=UZB' } };
    const rDesk = readWorkspaceRoute(viewPanels, 'atlas');
    assert.equal(rDesk.view, 'expedition');
    assert.equal(rDesk.mapId, 'UZB');

    globalThis.window = { location: { search: '?tab=coach&negara=THA' } };
    const rCoach = readWorkspaceRoute(viewPanels, 'atlas');
    assert.equal(rCoach.view, 'coach');
    assert.equal(rCoach.mapId, 'THA');
  } finally {
    globalThis.window = prevWindow;
  }

  const pool = [
    { id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara', lon: 106.8, lat: -6.2 },
    { id: 'SAU', name: 'Arab Saudi', region: 'Asia Barat', lon: 46.7, lat: 24.7 },
    { id: 'JPN', name: 'Jepang', region: 'Asia Timur', lon: 139.7, lat: 35.7 },
  ];
  const html = renderLobbyView({
    state: { lobbyRegion: 'Semua', lobbyQuery: '' },
    pool,
    store: { stars: {}, conquered: [], lastCountryId: 'IDN', today: '2026-12-29', dailyChallenge: {}, rankedMode: false },
    todayDone: 0,
    atlasSelectedId: 'SAU',
  });
  assert.match(html, /qt-resume-iso">SAU<\/span>/, 'Quest lobby resume card must honor active deep-link country SAU');
  assert.match(html, /qt-badge-flagship[^>]*>Etika Khas<\/span>/, 'Quest bespoke etiquette badge must read Etika Khas');
  assert.doesNotMatch(html, /qt-badge-flagship">Mini-game<\/span>/, 'Quest cards must not confuse users with Mini-game label');
});

test('B2: Quest live chronometer speed pace, bestTimes persistence, bespoke etiquette photos, and per-round Boss photos', async () => {
  const { existsSync } = await import('node:fs');
  const { computeSpeedPace, formatClockSec } = await import('../quest-challenge.mjs');
  const { BESPOKE_ETIQUETTE, readQuestStore, writeQuestStore } = await import('../quest-data.mjs');
  const { buildStopPlayState } = await import('../quest-stop-builder.mjs');
  const { renderPlayView } = await import('../quest-play-views.mjs');

  assert.equal(formatClockSec(0), '00:00');
  assert.equal(formatClockSec(18), '00:18');
  assert.equal(formatClockSec(125), '02:05');

  const fast = computeSpeedPace(19);
  assert.equal(fast.id, 'kilat');
  assert.equal(fast.bonusXp, 10);
  const mid = computeSpeedPace(38);
  assert.equal(mid.id, 'sigap');
  assert.equal(mid.bonusXp, 5);
  const slow = computeSpeedPace(64);
  assert.equal(slow.id, 'teliti');
  assert.equal(slow.bonusXp, 0);
  assert.equal(computeSpeedPace(70, { isBoss: true }).id, 'kilat');

  // Every bespoke etiquette photo must exist on disk and THA must use dedicated wai-greeting.webp
  assert.equal(BESPOKE_ETIQUETTE.THA.photo, '/landing/profile/photos/THA/wai-greeting.webp');
  assert.equal(BESPOKE_ETIQUETTE.SAU.photo, '/landing/profile/photos/SAU/jeddah-naseef.webp');
  for (const [cid, entry] of Object.entries(BESPOKE_ETIQUETTE)) {
    const rel = entry.photo.replace(/^\/landing\//, '');
    assert.equal(existsSync(new URL(`../${rel}`, import.meta.url)), true, `Missing bespoke photo for ${cid}: ${entry.photo}`);
  }

  // bestTimes persistence
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    const store = readQuestStore('u-b2');
    store.bestTimes = { JPN: { 0: 14, 1: 22 } };
    writeQuestStore('u-b2', store);
    const reloaded = readQuestStore('u-b2');
    assert.deepEqual(reloaded.bestTimes, { JPN: { 0: 14, 1: 22 } });
  } finally {
    globalThis.localStorage = prevStorage;
  }

  // Boss rounds carry chapter-matched photos & chronometer renders on normal play
  const caches = {
    cardDataCache: new Map([['IDN', { photo: { src: '/landing/profile/photos/IDN/borobudur.webp', caption: 'Candi Borobudur' }, photos: [] }]]),
    basicsDataCache: new Map([['IDN', {
      subjects: [
        { id: 'tempat', title: 'Mendaki teras Borobudur', photo: { src: '/landing/profile/photos/IDN/borobudur.webp', caption: 'Candi Borobudur' } },
        { id: 'budaya', title: 'Membatik tulis Yogyakarta', photo: { src: '/landing/profile/photos/IDN/batik-tulis.webp', caption: 'Batik Tulis' } },
        { id: 'frasa', title: 'Menyapa di Malioboro', photo: { src: '/landing/profile/photos/IDN/malioboro.webp', caption: 'Jalan Malioboro' } },
        { id: 'geografi', facts: [{ label: 'Mata uang', value: 'Rupiah Indonesia (IDR)' }] },
      ],
    }]]),
  };
  const pool = [
    { id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara', lon: 106.8, lat: -6.2 },
    { id: 'JPN', name: 'Jepang', region: 'Asia Timur', lon: 139.7, lat: 35.7 },
    { id: 'SAU', name: 'Arab Saudi', region: 'Asia Barat', lon: 46.7, lat: 24.7 },
  ];
  const boss = buildStopPlayState({ stopIdx: 9, country: pool[0], pool, basics: caches.basicsDataCache.get('IDN'), caches });
  assert.equal(boss.questions[0].photo, '/landing/profile/photos/IDN/malioboro.webp');
  assert.equal(boss.questions[1].photo, '/landing/profile/photos/IDN/batik-tulis.webp');
  assert.equal(boss.questions[2].photo, '/landing/profile/photos/IDN/borobudur.webp');
  assert.equal(boss.questions[2].hidePhotoSpoiler, true);

  const playHtml = renderPlayView({ state: { activePlay: boss, animKind: 'none' }, country: pool[0], caches });
  assert.match(playHtml, /data-qt-chrono-pill/, 'Chronometer must render on Quest play topbar');
  assert.match(playHtml, /data-qt-chrono-clock>00:00<\/strong>/, 'Chronometer must initialize at 00:00');
});

test('B5: Nara context tracker records deduplicated learning events, builds bounded snapshots, and adapts prompt chips', async () => {
  const {
    buildContextualPromptChips,
    buildNaraLearnerSnapshot,
    clearLearningEvents,
    formatContextRibbonText,
    loadLearningEvents,
    loadShareContextPref,
    recordLearningEvent,
    saveShareContextPref,
  } = await import('../nara-context-tracker.mjs');
  const prevStorage = globalThis.localStorage;
  globalThis.localStorage = createMemoryStorage();
  try {
    assert.equal(loadShareContextPref('u-b5'), true);
    saveShareContextPref('u-b5', false);
    assert.equal(loadShareContextPref('u-b5'), false);

    recordLearningEvent('u-b5', { area: 'atlas', countryId: 'SAU', label: 'Membuka Arab Saudi di Atlas 3D' });
    recordLearningEvent('u-b5', { area: 'atlas', countryId: 'SAU', label: 'Membuka Arab Saudi di Atlas 3D' });
    assert.equal(loadLearningEvents('u-b5').length, 1, 'rapid duplicate consecutive event must deduplicate');

    recordLearningEvent('u-b5', { area: 'quest', countryId: 'JPN', kind: 'mistake', label: 'Salah Pos 03 Jepang', detail: 'Tepatnya: Hashioki' });
    const snap = buildNaraLearnerSnapshot({
      userId: 'u-b5',
      telemetry: { level: 2, totalXp: 155, exploredCount: 5, completedTopics: 2, srsDue: 3, srsDuePreview: ['Jepang: Sumimasen (Permisi)'] },
      activitySnap: { streak: 3, today: '2026-12-29', days: { '2026-12-29': [{ title: 'Tuntas Sapaan Jepang' }] } },
      weakestRegion: { region: 'Asia Tengah' },
      dailyNote: 'Fokus belajar sapaan hari ini',
    });
    assert.equal(snap.level, 2);
    assert.equal(snap.srsJatuhTempo, 3);
    assert.equal(snap.catatanSalah.length, 1);
    assert.match(snap.catatanSalah[0], /Hashioki/);
    assert.ok(snap.aktivitasTerbaru.length >= 2);

    const chips = buildContextualPromptChips({ snapshot: snap, targetCountry: { name: 'Jepang' } });
    assert.equal(chips.length, 4);
    assert.match(chips[0], /Evaluasi kesalahanku/);
    assert.match(chips[1], /3 kartu SRS/);
    assert.match(formatContextRibbonText(snap), /Lv\. 2 · 5\/48 negara · 3 kartu SRS jatuh tempo/);

    clearLearningEvents('u-b5');
    assert.equal(loadLearningEvents('u-b5').length, 0);
  } finally {
    globalThis.localStorage = prevStorage;
  }
});

test('C3/C4: active country beats stale coach pref, no placebo timer, and audio manifest resolves LANG_ALIASES + 100% 48-country dossier phrases', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const { resolveAudioClipUrl } = await import('../audio-player.mjs');
  const { resolveSelectedCountry } = await import('../dashboard-coach-plan.mjs');

  const catalog = [
    { id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara' },
    { id: 'AFG', name: 'Afganistan', region: 'Asia Selatan' },
  ];
  assert.equal(resolveSelectedCountry(catalog, 'AFG', 'IDN').id, 'AFG', 'active URL/workspace country AFG must override stale pref IDN');

  const learningSrc = readFileSync(new URL('../dashboard-learning.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(learningSrc, /nc-timer-clock|nc-timer-toggle/, 'Placebo coach timer must stay removed');

  const aliasManifest = {
    entries: {
      'fa|سلام': '/landing/media/audio/phrases/aaaa1111bbbb.mp3',
      'tl|Salamat po': '/landing/media/audio/phrases/cccc2222dddd.mp3',
    },
  };
  assert.equal(resolveAudioClipUrl('سلام', 'prs-AF', aliasManifest), '/landing/media/audio/phrases/aaaa1111bbbb.mp3');
  assert.equal(resolveAudioClipUrl('Salamat po', 'fil-PH', aliasManifest), '/landing/media/audio/phrases/cccc2222dddd.mp3');

  const manifest = JSON.parse(readFileSync(new URL('../media/audio/manifest.json', import.meta.url), 'utf8'));
  const dossierDir = new URL('../../assets/dossiers/', import.meta.url);
  const files = readdirSync(dossierDir).filter(f => f.endsWith('.json'));
  assert.equal(files.length, 48);
  const missing = [];
  for (const file of files) {
    const doc = JSON.parse(readFileSync(new URL(file, dossierDir), 'utf8'));
    const phrases = [...(doc.phrases || []), ...(doc.greeting ? [doc.greeting] : [])];
    for (const p of phrases) {
      if (!p?.script) continue;
      if (!resolveAudioClipUrl(p.script, p.lang || 'id-ID', manifest)) {
        missing.push(`${doc.id}:${p.lang}:${p.script}`);
      }
    }
  }
  assert.deepEqual(missing, [], `Unmapped dossier phrases: ${missing.slice(0, 8).join(', ')}`);
});

test('C6: Ruang Bahasa banner is static (no background zoom canvas), world-scene exposes setPaused, and all 12 courses resolve static MP3 audio', async () => {
  const { readFileSync } = await import('node:fs');
  const { expeditionCountries } = await import('../expedition-data.mjs');
  const { DOSSIER_LANGUAGE_IDS, loadDossierLanguageCourse } = await import('../language-courses.mjs');
  const { getPureDialogue } = await import('../language-dialogues.mjs');
  const { resolveAudioClipUrl } = await import('../audio-player.mjs');

  const langSrc = readFileSync(new URL('../dashboard-language.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(langSrc, /id="rb-banner-canvas"/, 'Hero banner must not mount a second WebGL zoom canvas');

  const navSrc = readFileSync(new URL('../dashboard-navigation.mjs', import.meta.url), 'utf8');
  assert.match(navSrc, /world3D\?\.setPaused\?\.\(true\)/, 'Switching away from Atlas 3D must pause its render loop');

  const prevFetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      const name = String(url).split('/').pop();
      const target = new URL(`../../assets/dossiers/${name}`, import.meta.url);
      return { ok: true, async json() { return JSON.parse(readFileSync(target, 'utf8')); } };
    };
    const manifest = JSON.parse(readFileSync(new URL('../media/audio/manifest.json', import.meta.url), 'utf8'));
    const allCountries = [...expeditionCountries];
    for (const id of DOSSIER_LANGUAGE_IDS) {
      const loaded = await loadDossierLanguageCourse(id);
      if (loaded) allCountries.push(loaded);
    }
    const misses = [];
    const check = (text, lang, ctx) => {
      if (text && !resolveAudioClipUrl(text, lang, manifest)) misses.push(`${ctx}:${lang}:${text}`);
    };
    for (const c of allCountries) {
      for (const t of c.topics || []) {
        check(t.materi?.phraseScript, t.materi?.phraseLang, `${c.id}/${t.id}/materi`);
        check(t.materi?.exampleScript, t.materi?.phraseLang, `${c.id}/${t.id}/example`);
        for (const o of t.listen?.options || []) check(o.script, o.lang, `${c.id}/${t.id}/listen`);
        check(t.build?.speakText, t.build?.speakLang, `${c.id}/${t.id}/build`);
        const dlg = getPureDialogue(c.id, t.id);
        if (dlg) {
          const lang = dlg.lang || t.materi?.phraseLang || 'id-ID';
          for (const msg of dlg.messages || []) check(msg.script, lang, `${c.id}/${t.id}/dlg`);
          for (const turn of dlg.turns || []) {
            for (const o of turn.options || []) check(o.script, o.lang || lang, `${c.id}/${t.id}/dlgOpt`);
          }
        }
      }
    }
    assert.deepEqual(misses, [], `Unmapped Ruang Bahasa course phrases: ${misses.slice(0, 8).join(', ')}`);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test('D1: all 12 languages deep-link into Ruang Bahasa, XP placeholder is 0/100, dead coming-soon modal removed, and revision-based sync handles offline', async () => {
  const { readFileSync } = await import('node:fs');
  const { readWorkspaceRoute } = await import('../dashboard-shell-helpers.mjs');
  const viewPanels = { atlas: {}, desk: {}, quest: {}, expedition: {}, coach: {}, calendar: {}, basics: {}, discover: {} };
  const prevWindow = globalThis.window;
  try {
    for (const id of ['IDN', 'JPN', 'SGP', 'KOR', 'CHN', 'THA', 'VNM', 'MYS', 'SAU', 'IND', 'TUR', 'PHL']) {
      globalThis.window = { location: { search: `?tab=desk&negara=${id}` } };
      const r = readWorkspaceRoute(viewPanels, 'atlas');
      assert.equal(r.view, 'desk');
      assert.equal(r.countryId, id, `Deep-link ?tab=desk&negara=${id} must resolve to ${id}`);
    }
  } finally {
    globalThis.window = prevWindow;
  }

  const dashHtml = readFileSync(new URL('../dashboard.html', import.meta.url), 'utf8');
  assert.match(dashHtml, /id="topbar-xp-value">0 \/ 100 XP</, 'Topbar XP placeholder must match Lv. 1 requirement (100 XP)');
  assert.match(dashHtml, /id="stage-srs-due"/, 'Topbar rail must expose SRS due pill element');

  const langSrc = readFileSync(new URL('../dashboard-language.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(langSrc, /Cuplikan Sapaan · Segera Hadir|renderPreviewModal/, 'Dead coming-soon modal must be removed');
  assert.match(langSrc, /data-rb-slow-toggle/, 'Ruang Bahasa must expose inline 0.75x/1.0x speed toggle');

  const appSrc = readFileSync(new URL('../dashboard-app.mjs', import.meta.url), 'utf8');
  assert.match(appSrc, /lastSyncedDigest/, 'Progress sync must track content digest, not totalXp only');
  assert.match(appSrc, /addEventListener\('offline'/, 'Dashboard must handle offline/online sync events');
});

test('D2: dossier courses pair matching exampleScript/Reading/Meaning, weekly XP bars compute accurately, and Ctrl+K command palette exists', async () => {
  const { readFileSync } = await import('node:fs');
  const { DOSSIER_LANGUAGE_IDS, loadDossierLanguageCourse } = await import('../language-courses.mjs');
  const { computeDailyWeekBars } = await import('../dashboard-journal-store.mjs');

  const prevFetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      const name = String(url).split('/').pop();
      const target = new URL(`../../assets/dossiers/${name}`, import.meta.url);
      return { ok: true, async json() { return JSON.parse(readFileSync(target, 'utf8')); } };
    };
    for (const id of DOSSIER_LANGUAGE_IDS) {
      const doc = JSON.parse(readFileSync(new URL(`../../assets/dossiers/${id}.json`, import.meta.url), 'utf8'));
      const course = await loadDossierLanguageCourse(id);
      for (const topic of course.topics) {
        const m = topic.materi;
        const match = doc.phrases.find(p => p.script === m.exampleScript);
        assert.ok(match, `${id}/${topic.id}: exampleScript "${m.exampleScript}" must match a verified dossier phrase`);
        assert.equal(m.exampleReading, match.reading || match.script, `${id}/${topic.id}: exampleReading mismatch`);
        assert.equal(m.exampleMeaning, match.meaning, `${id}/${topic.id}: exampleMeaning mismatch`);
      }
    }
  } finally {
    globalThis.fetch = prevFetch;
  }

  const week = computeDailyWeekBars({ '2026-12-28': [{}, {}, {}], '2026-12-29': [{}, {}, {}, {}, {}] }, '2026-12-29', 100);
  assert.equal(week.goal, 100);
  assert.equal(week.todayEstXp, 100);
  assert.equal(week.todayPct, 100);
  assert.equal(week.goalsMet, 1);
  assert.equal(week.bars.length, 7);

  const helperSrc = readFileSync(new URL('../dashboard-shell-helpers.mjs', import.meta.url), 'utf8');
  assert.match(helperSrc, /QUICK_COMMANDS/, 'Global search must expose quick command palette actions');
  assert.match(helperSrc, /event\.key\.toLowerCase\(\) === 'k'/, 'Global shortcuts must handle Ctrl+K / Cmd+K');
});

test('D3: Ruang Bahasa has Quest-parity view/step transitions and Ask Nara locks to single-viewport desktop layout', async () => {
  const { readFileSync } = await import('node:fs');
  const langJs = readFileSync(new URL('../dashboard-language.mjs', import.meta.url), 'utf8');
  const langCss = readFileSync(new URL('../dashboard-language.css', import.meta.url), 'utf8');
  const dashCss = readFileSync(new URL('../dashboard.css', import.meta.url), 'utf8');
  const coachCss = readFileSync(new URL('../dashboard-journal-coach.css', import.meta.url), 'utf8');

  assert.match(langCss, /@keyframes rbStageSwap/, 'Ruang Bahasa must define rbStageSwap keyframe');
  assert.match(langCss, /@keyframes rbStepSlide/, 'Ruang Bahasa must define rbStepSlide keyframe');
  assert.match(langCss, /@keyframes rbTileIn/, 'Ruang Bahasa must define rbTileIn keyframe');
  assert.match(langCss, /@keyframes rbRiseIn/, 'Ruang Bahasa must define rbRiseIn keyframe');
  assert.match(langCss, /@keyframes rbBubbleIn/, 'Ruang Bahasa must define rbBubbleIn keyframe');
  assert.match(langCss, /prefers-reduced-motion:\s*reduce[\s\S]*?\.rb-anim-stage/, 'Ruang Bahasa animations must honor prefers-reduced-motion');
  assert.match(langJs, /function applyTransitionClasses\(/, 'Ruang Bahasa must apply transition classes on phase/step/card swaps');
  assert.match(langJs, /rb-anim-stage/, 'Ruang Bahasa must animate stage transitions');
  assert.match(langJs, /rb-anim-step/, 'Ruang Bahasa must animate step transitions');
  assert.match(langJs, /rb-anim-tile/, 'Ruang Bahasa must stagger lobby/topic cards');

  assert.match(dashCss, /\.dash-shell\[data-view="coach"\][\s\S]*?height:\s*100dvh;[\s\S]*?overflow:\s*hidden;/, 'Ask Nara must lock desktop shell to 100dvh with no outer page scroll');
  assert.match(dashCss, /@keyframes dashPageEnter/, 'Dashboard must define smooth page-switch enter animation');
  assert.match(coachCss, /\.journal-calendar\.ed-page[\s\S]*?max-width:\s*1080px;[\s\S]*?padding:\s*clamp\(22px, min\(3\.5vw, 4\.8vh\), 52px\)/, 'Kalender and Ask Nara must share identical top spacing and width');
  assert.match(coachCss, /\.learning-room--coach\.ed-page[\s\S]*?height:\s*100%;[\s\S]*?max-width:\s*1080px;[\s\S]*?display:\s*flex;[\s\S]*?flex-direction:\s*column;[\s\S]*?overflow:\s*hidden;/, 'Ask Nara container must fit viewport as non-scrolling flex column aligned with Kalender');
  assert.match(coachCss, /\.learning-room--coach \.na-grid[\s\S]*?flex:\s*1 1 0;[\s\S]*?min-height:\s*0;/, 'Ask Nara two-column spread must fill remaining viewport height cleanly');
  assert.match(coachCss, /@keyframes edSlideFromRight[\s\S]*?@keyframes edSlideFromLeft/, 'Kalender <-> Ask Nara switch must animate directionally');
  const navJs = readFileSync(new URL('../dashboard-navigation.mjs', import.meta.url), 'utf8');
  assert.match(navJs, /is-journal-swap/, 'Navigation must trigger directional journal/coach swap animation');
  assert.match(navJs, /is-page-enter/, 'Navigation must animate page switches across dashboard views');
});
