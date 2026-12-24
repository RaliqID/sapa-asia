import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createDashboardActivity, localActivityDate } from '../dashboard-activity.mjs';

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function localDate(year, month, day) {
  return new Date(year, month - 1, day, 0, 7);
}

const quick = { countryId: 'JPN', kind: 'quick', title: 'Sapaan di Asakusa' };
const atlas = { countryId: 'MNG', kind: 'atlas', title: 'Perjalanan melintasi stepa' };
const newJourney = {
  xp: 0, level: 1, levelName: 'Awal Ekspedisi', levelStartXp: 0, nextLevelXp: 40,
  stamps: [], achievements: {},
};

test('activity starts empty, retains the local date, and deduplicates repeats', () => {
  const storage = memoryStorage();
  const options = { userId: 'first', storage, now: () => localDate(2026, 1, 1) };
  const activity = createDashboardActivity(options);
  assert.equal(localActivityDate(options.now()), '2026-01-01');
  assert.deepEqual(activity.snapshot(), {
    today: '2026-01-01', streak: 0, longestStreak: 0, days: {}, journey: newJourney, persisted: true,
  });
  assert.deepEqual(activity.record(quick), {
    day: '2026-01-01', entry: quick, persisted: true, earnedXp: 0, earnedStamp: null,
  });
  activity.record(quick);
  activity.record(atlas);
  const restored = createDashboardActivity(options);
  assert.deepEqual(restored.snapshot(), {
    today: '2026-01-01', streak: 1, longestStreak: 1,
    days: { '2026-01-01': [quick, atlas] }, journey: newJourney, persisted: true,
  });
});

test('streak counts across month and year boundaries, respects missing days and ignores future dates', () => {
  let now = localDate(2025, 12, 30);
  const activity = createDashboardActivity({ userId: 'first', storage: memoryStorage(), now: () => now });
  for (const date of [now, localDate(2025, 12, 31), localDate(2026, 1, 1), localDate(2026, 1, 8)]) {
    now = date;
    activity.record(quick);
  }
  now = localDate(2025, 12, 31);
  assert.equal(activity.snapshot().streak, 2);
  assert.equal(activity.snapshot().longestStreak, 2);
  now = localDate(2026, 1, 2);
  assert.equal(activity.snapshot().streak, 3);
  now = localDate(2026, 1, 3);
  assert.equal(activity.snapshot().streak, 0);
  assert.equal(activity.snapshot().longestStreak, 3);
  activity.record(atlas);
  assert.equal(activity.snapshot().streak, 1);
  assert.equal(activity.snapshot().longestStreak, 3);
});

test('calendar isolates accounts and refreshes surviving tabs after clear', () => {
  const storage = memoryStorage();
  const now = () => localDate(2026, 12, 4);
  const nara = createDashboardActivity({ userId: 'nara', storage, now });
  const other = createDashboardActivity({ userId: 'other', storage, now });
  const extraTab = createDashboardActivity({ userId: 'nara', storage, now });
  nara.record(quick);
  other.record(atlas);
  assert.deepEqual(extraTab.snapshot().days['2026-12-04'], [quick]);
  assert.deepEqual(other.snapshot().days['2026-12-04'], [atlas]);
  assert.equal(nara.clear(), true);
  extraTab.record(atlas);
  assert.deepEqual(nara.snapshot().days['2026-12-04'], [atlas]);
  assert.deepEqual(other.snapshot().days['2026-12-04'], [atlas]);
});

test('unavailable storage keeps this tab usable and merges pending activity when storage returns', () => {
  const storage = memoryStorage();
  let blocked = true;
  const unreliable = {
    getItem(key) {
      if (blocked) throw new Error('Storage unavailable');
      return storage.getItem(key);
    },
    setItem(key, value) {
      if (blocked) throw new Error('Storage unavailable');
      storage.setItem(key, value);
    },
  };
  const now = () => localDate(2026, 12, 4);
  const activity = createDashboardActivity({ userId: 'nara', storage: unreliable, now });
  const otherTab = createDashboardActivity({ userId: 'nara', storage, now });
  assert.equal(activity.record(quick).persisted, false);
  assert.equal(activity.snapshot().persisted, false);
  assert.deepEqual(activity.snapshot().days['2026-12-04'], [quick]);
  otherTab.record(atlas);
  blocked = false;
  assert.equal(activity.record(quick).persisted, true);
  assert.deepEqual(otherTab.snapshot().days['2026-12-04'], [atlas, quick]);
});

test('invalid calendar entries are skipped and malformed stored JSON can recover', () => {
  const storage = memoryStorage();
  const key = 'sapa-asia.activity.v1.user.nara';
  const now = () => localDate(2026, 3, 2);
  const activity = createDashboardActivity({ userId: 'nara', storage, now });
  storage.setItem(key, JSON.stringify({
    '2026-02-30': [quick],
    '2026-03-01': [null, { ...quick, kind: 'other' }],
  }));
  assert.deepEqual(activity.snapshot().days, {});
  assert.equal(activity.record({ ...quick, countryId: 'jpn' }), null);
  storage.setItem(key, '{');
  assert.equal(activity.snapshot().persisted, false);
  assert.equal(activity.record(quick).persisted, true);
  assert.deepEqual(activity.snapshot().days['2026-03-02'], [quick]);
});

test('first correct trial stages grant XP once across days and a passport stamp at both stages', () => {
  let now = localDate(2026, 12, 4);
  const options = { userId: 'first', storage: memoryStorage(), now: () => now };
  const activity = createDashboardActivity(options);
  const region = { ...atlas, achievementId: 'region' };
  const landmark = { ...atlas, title: 'Lihat penanda di stepa', achievementId: 'landmark' };

  assert.equal(activity.record(atlas).earnedXp, 0);
  assert.equal(activity.snapshot().journey.xp, 0);
  const first = activity.record(region);
  assert.equal(first.earnedXp, 10);
  assert.equal(first.earnedStamp, null);
  assert.deepEqual(activity.snapshot().days['2026-12-04'], [region]);

  const restored = createDashboardActivity(options);
  now = localDate(2026, 12, 5);
  assert.equal(restored.record(region).earnedXp, 0);
  const second = restored.record(landmark);
  assert.equal(second.earnedXp, 15);
  assert.equal(second.earnedStamp, 'MNG');
  assert.equal(restored.record(landmark).earnedStamp, null);
  assert.deepEqual(restored.snapshot().journey, {
    ...newJourney, xp: 25, stamps: ['MNG'], achievements: { MNG: ['region', 'landmark'] },
  });

  assert.equal(restored.record({ ...landmark, countryId: 'JPN' }).earnedXp, 15);
  assert.deepEqual(restored.snapshot().journey, {
    xp: 40, level: 2, levelName: 'Penjelajah', levelStartXp: 40, nextLevelXp: 100,
    stamps: ['MNG'], achievements: { JPN: ['landmark'], MNG: ['region', 'landmark'] },
  });
});

test('partial and invalid legacy records cannot yield a passport stamp or grant unrelated XP', () => {
  const storage = memoryStorage();
  storage.setItem('sapa-asia.activity.v1.user.first', JSON.stringify({
    '2026-12-04': [
      { ...atlas, achievementId: 'landmark' },
      { ...atlas, achievementId: 'region', title: '' },
      { ...quick, achievementId: 'landmark' },
      { ...atlas, achievementId: 'other' },
      atlas,
    ],
  }));
  const activity = createDashboardActivity({ userId: 'first', storage, now: () => localDate(2026, 12, 4) });
  assert.deepEqual(activity.snapshot().journey, {
    ...newJourney, xp: 15, achievements: { MNG: ['landmark'] },
  });
});

test('every catalog country can independently earn a stamp and reach the last level', async () => {
  const catalog = JSON.parse(await readFile(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8'));
  const now = () => localDate(2026, 12, 4);
  const activity = createDashboardActivity({ userId: 'first', storage: memoryStorage(), now });
  const countryIds = catalog.countries.map(country => country.id).sort();
  assert.equal(new Set(countryIds).size, 48);
  for (const countryId of countryIds) {
    assert.equal(activity.record({ ...atlas, countryId, achievementId: 'region' }).earnedStamp, null);
    assert.equal(activity.record({ ...atlas, countryId, achievementId: 'landmark' }).earnedStamp, countryId);
  }
  const { xp, level, nextLevelXp, stamps } = activity.snapshot().journey;
  assert.equal(xp, 1200);
  assert.equal(level, 8);
  assert.equal(nextLevelXp, null);
  assert.deepEqual(stamps, countryIds);
});
