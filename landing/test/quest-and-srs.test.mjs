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
