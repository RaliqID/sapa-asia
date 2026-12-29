import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SCENE_MUSIC_MAP,
  clampVolume,
  comboPitchFreq,
  createSoundEngine,
  isSoundMutedForView,
  resolveSceneMusicTrack,
} from '../sound-engine.mjs';
import { createSfxEngine } from '../quest-data.mjs';
import { DEFAULT_PREFS } from '../dashboard-prefs.mjs';

test('sound-engine clamps volumes, escalates combo pentatonic pitches, and maps every view cleanly', () => {
  assert.equal(clampVolume(-2), 0);
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume('bad', 0.42), 0.42);
  assert.equal(clampVolume(0.35), 0.35);

  const p1 = comboPitchFreq(1);
  const p2 = comboPitchFreq(2);
  const p5 = comboPitchFreq(5);
  const p99 = comboPitchFreq(99);
  assert.ok(p1 < p2 && p2 < p5 && p5 < p99);
  assert.equal(comboPitchFreq(99), comboPitchFreq(9));

  assert.equal(resolveSceneMusicTrack('atlas', 'pagi')?.id, 'market-day');
  assert.equal(resolveSceneMusicTrack('atlas', 'senja')?.id, 'rising-moon');
  assert.equal(resolveSceneMusicTrack('atlas', 'malam')?.id, 'rising-moon');
  assert.equal(resolveSceneMusicTrack('desk')?.id, 'rising-moon');
  assert.equal(resolveSceneMusicTrack('quest')?.id, 'market-day');
  assert.equal(resolveSceneMusicTrack('expedition')?.id, 'firelit-tavern');
  assert.equal(resolveSceneMusicTrack('minigame'), null);
  assert.equal(isSoundMutedForView('minigame'), true);
  assert.equal(isSoundMutedForView('quest'), false);
  assert.equal(SCENE_MUSIC_MAP.minigame, null);
});

test('sound-engine safely handles Node/SSR, prefs defaults, ducking, and quest sfx bridge', () => {
  assert.equal(DEFAULT_PREFS.sfxEnabled, true);
  assert.equal(DEFAULT_PREFS.bgmEnabled, false);
  assert.ok(DEFAULT_PREFS.sfxVolume > 0 && DEFAULT_PREFS.sfxVolume <= 1);
  assert.ok(DEFAULT_PREFS.bgmVolume > 0 && DEFAULT_PREFS.bgmVolume <= 1);

  const engine = createSoundEngine();
  const snapshots = [];
  const off = engine.onChange(snap => snapshots.push(snap));

  engine.configure({ sfxEnabled: true, sfxVolume: 0.6, bgmEnabled: true, bgmVolume: 0.25 });
  engine.setScene('quest');
  assert.equal(engine.getState().bgmPlaying, true);
  assert.equal(engine.getState().trackLabel, 'Market Day');

  engine.setScene('minigame');
  assert.equal(engine.getState().bgmPlaying, false);

  engine.setScene('desk');
  engine.setDucking(true);
  assert.equal(engine.getState().ducked, true);
  engine.setDucking(false);
  assert.equal(engine.getState().ducked, false);

  assert.equal(engine.playSfx('unknown-sfx'), false);
  assert.equal(engine.playSfx('click'), false); // no AudioContext in Node
  assert.equal(engine.playSfx('mastered'), false); // known recipe, no AudioContext in Node
  assert.ok(snapshots.length >= 4);
  off();
  engine.dispose();

  const questSfx = createSfxEngine();
  assert.equal(typeof questSfx.correct, 'function');
  assert.equal(typeof questSfx.wrong, 'function');
  assert.equal(typeof questSfx.stamp, 'function');
  assert.doesNotThrow(() => questSfx.correct(3));
});
