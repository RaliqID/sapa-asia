import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { test } from 'node:test';
import {
  CALM_FANTASY_PLAYLIST,
  SCENE_MUSIC_MAP,
  clampVolume,
  comboPitchFreq,
  createSoundEngine,
  isSoundMutedForView,
  resolveSceneMusicTrack,
} from '../sound-engine.mjs';
import { VILLAGE_MUSIC_TRACKS } from '../minigames/mg-music.mjs';
import { createSfxEngine } from '../quest-data.mjs';
import { DEFAULT_PREFS } from '../dashboard-prefs.mjs';

test('sound-engine clamps volumes, escalates combo pentatonic pitches, and keeps calm fantasy playlist continuous across views', async () => {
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

  const ids = CALM_FANTASY_PLAYLIST.map(t => t.id);
  assert.equal(ids.length, 4);
  assert.equal(new Set(ids).size, 4);
  assert.ok(!ids.includes('market-day'), 'loud market-day track must not be in default calm playlist');
  assert.ok(!ids.includes('firelit-tavern'), 'crackly tavern track must not be in default calm playlist');
  assert.deepEqual(VILLAGE_MUSIC_TRACKS.map(t => t.id), ids);

  for (const track of CALM_FANTASY_PLAYLIST) {
    const f = await stat(new URL(`../media/minigame/music/${track.id}.mp3`, import.meta.url));
    assert.ok(f.size > 100_000, `${track.id}.mp3 must exist and be non-empty`);
  }

  const baseId = resolveSceneMusicTrack('atlas', 'pagi')?.id;
  assert.equal(baseId, 'rising-moon');
  assert.equal(resolveSceneMusicTrack('atlas', 'senja')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('atlas', 'malam')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('desk')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('quest')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('expedition')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('calendar')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('coach')?.id, baseId);
  assert.equal(resolveSceneMusicTrack('minigame'), null);
  assert.equal(isSoundMutedForView('minigame'), true);
  assert.equal(isSoundMutedForView('quest'), false);
  assert.equal(SCENE_MUSIC_MAP.minigame, null);
});

test('sound-engine keeps current track across tab switches, wraps next/prev cleanly, and handles Node/SSR safely', () => {
  assert.equal(DEFAULT_PREFS.sfxEnabled, true);
  assert.equal(DEFAULT_PREFS.bgmEnabled, false);
  assert.ok(DEFAULT_PREFS.sfxVolume > 0 && DEFAULT_PREFS.sfxVolume <= 1);
  assert.ok(DEFAULT_PREFS.bgmVolume > 0 && DEFAULT_PREFS.bgmVolume <= 1);

  const engine = createSoundEngine();
  const snapshots = [];
  const off = engine.onChange(snap => snapshots.push(snap));

  engine.configure({ sfxEnabled: true, sfxVolume: 0.6, bgmEnabled: true, bgmVolume: 0.34 });
  assert.equal(engine.getState().trackId, 'rising-moon');
  assert.equal(engine.getState().trackCount, 4);

  const nextIdx = engine.nextTrack();
  assert.equal(nextIdx, 1);
  const chosenId = engine.getState().trackId;
  assert.equal(chosenId, 'a-new-town');

  // Switching dashboard views and sky moods must NOT reset or swap the active song.
  for (const [view, opts] of [
    ['atlas', { atlasSky: 'pagi' }],
    ['atlas', { atlasSky: 'malam' }],
    ['desk', {}],
    ['quest', {}],
    ['expedition', {}],
    ['calendar', {}],
    ['coach', {}],
  ]) {
    engine.setScene(view, opts);
    assert.equal(engine.getState().bgmPlaying, true);
    assert.equal(engine.getState().trackId, chosenId);
    assert.equal(engine.getState().trackLabel, 'A New Town');
  }

  engine.setScene('minigame');
  assert.equal(engine.getState().bgmPlaying, false);

  engine.setScene('desk');
  assert.equal(engine.getState().bgmPlaying, true);
  assert.equal(engine.getState().trackId, chosenId);

  assert.equal(engine.prevTrack(), 0);
  assert.equal(engine.getState().trackId, 'rising-moon');
  assert.equal(engine.prevTrack(), 3);
  assert.equal(engine.getState().trackId, 'field-of-dreams');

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
