import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as world from '../world.mjs';

const { interpolateProgress } = world;

const cameraStops = [
  { top: 64, progress: 0 },
  { top: 664, progress: 0.65 },
  { top: 1064, progress: 1 },
];

assert.equal(interpolateProgress([], 50), 0);
assert.equal(interpolateProgress(cameraStops, 20), 0);
assert.equal(interpolateProgress(cameraStops, 664), 0.65);
assert.equal(interpolateProgress(cameraStops, 2000), 1);
assert.ok(Math.abs(interpolateProgress(cameraStops, 364) - 0.325) < 1e-12);
assert.ok(Math.abs(interpolateProgress(cameraStops, 864) - 0.825) < 1e-12);
assert.ok(interpolateProgress(cameraStops, 300) < interpolateProgress(cameraStops, 900));
assert.equal(interpolateProgress([{ top: 64, progress: 0 }, { top: 64, progress: 1 }], 64), 1);
console.log('PASS · 8 kasus lintasan kamera');

const payload = JSON.parse(await readFile(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8'));
assert.equal(typeof world.readCountryCatalog, 'function', 'search must validate the real catalog');
const countries = world.readCountryCatalog(payload);
assert.equal(countries.length, 48);
assert.equal(world.searchCountries(countries, '  indonésia  ')[0].id, 'IDN');
assert.equal(world.searchCountries(countries, 'IDN')[0].name, 'Indonesia');
assert.equal(world.searchCountries(countries, 'Asia Tenggara').length, 11);
assert.equal(world.searchCountries(countries, 'tidak ditemukan').length, 0);
assert.throws(() => world.readCountryCatalog({ countries: payload.countries.slice(1) }));
assert.throws(() => world.readCountryCatalog({ countries: [payload.countries[1], ...payload.countries.slice(1)] }));
console.log('PASS · katalog negara asli dan pencarian');

const down = { id: 7, x: 100, y: 200 };
assert.equal(world.isLandTap(down, { pointerId: 7, clientX: 104, clientY: 204 }), true);
assert.equal(world.isLandTap(down, { pointerId: 7, clientX: 120, clientY: 200 }), false);
assert.equal(world.isLandTap({ ...down, dragged: true }, { pointerId: 7, clientX: 100, clientY: 200 }), false);
assert.equal(world.isLandTap(down, { pointerId: 8, clientX: 100, clientY: 200 }), false);
assert.equal(world.isLandTap(undefined, { pointerId: 7, clientX: 100, clientY: 200 }), false);
console.log('PASS · ketukan, geseran, pointer berbeda, dan pembatalan peta');

const { atlasCameraState, atlasSelectionLocation } = world;
assert.deepEqual(atlasCameraState(cameraStops, 864, true), { progress: 0, atlas: false, panorama: false });
assert.deepEqual(atlasCameraState(cameraStops, 1064, true), { progress: 1, atlas: true, panorama: false });
assert.deepEqual(atlasCameraState(cameraStops, 64, false), { progress: 0, atlas: false, panorama: true });
assert.equal(atlasCameraState(cameraStops, 864, false).progress, 0.825);
const landing = new URL('http://localhost/landing/?q=asia#perjalanan');
const selected = atlasSelectionLocation(landing, 'JPN');
assert.equal(selected.href, 'http://localhost/landing/?q=asia&negara=JPN#tujuan');
assert.equal(atlasSelectionLocation(selected, null).href, 'http://localhost/landing/?q=asia#tujuan');
assert.equal(atlasSelectionLocation(landing, '../jpn').href, landing.href);
console.log('PASS · kamera atlas gerakan minimal dan tautan kembali negara');

const { easeCameraValue, storyChapter } = world;
const firstFrame = easeCameraValue(0, 0.65, 16);
assert.ok(firstFrame > 0 && firstFrame < 0.65);
assert.ok(Math.abs(easeCameraValue(firstFrame, 0.65, 16) - easeCameraValue(0, 0.65, 32)) < 1e-12);
assert.ok(easeCameraValue(firstFrame, 0, 16) < firstFrame);
assert.equal(easeCameraValue(0.999, 1, 1), 1);
assert.equal(easeCameraValue(0, 0.65, 350), 0.65);
assert.equal(storyChapter(0.339), 'panorama');
assert.equal(storyChapter(0.34), 'permukaan');
assert.equal(storyChapter(0.85), 'tujuan');
console.log('PASS · gerak kamera mengikuti waktu frame, berbalik, dan berhenti pada tiga bab');
