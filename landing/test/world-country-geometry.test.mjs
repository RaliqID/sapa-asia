import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCountryIndex, createSurfaceSampler, countrySilhouette } from '../world-country-geometry.mjs';

const source = JSON.parse(await readFile(new URL('../../assets/geo/asia-admin0.geojson', import.meta.url), 'utf8'));
const index = createCountryIndex(source);

for (const [name, longitude, latitude, id] of [
  ['New Delhi, India', 77.21, 28.61, 'IND'],
  ['Sunauli, sisi India', 83.475, 27.461, 'IND'],
  ['Bhairahawa, sisi Nepal', 83.450, 27.503, 'NPL'],
  ['Tokyo, Honshu', 139.7, 35.69, 'JPN'],
  ['Sapporo, Hokkaido', 141.35, 43.06, 'JPN'],
  ['Denpasar, Bali', 115.22, -8.63, 'IDN'],
  ['Pulau Singapura', 103.82, 1.35, 'SGP'],
  ['Laut Jepang', 135, 40, null],
  ['Antara Bali dan Lombok', 115.63, -8.53, null],
]) {
  assert.equal(index.countryAt(longitude, latitude), id, name);
}

assert.ok(countrySilhouette(index.ringsFor('JPN'), ([x, z]) => [x, -z]).startsWith('M'));
assert.equal(countrySilhouette(index.ringsFor('XXX'), value => value), '');

const feature = (id, coordinates) => ({ properties:{ id }, geometry:{ type:'Polygon', coordinates } });
const dateline = createCountryIndex({
  type:'FeatureCollection',
  features:[feature('TST', [
    [[179, 3], [-179, 3], [-179, 6], [179, 6], [179, 3]],
    [[179.5, 4], [-179.5, 4], [-179.5, 5], [179.5, 5], [179.5, 4]],
  ])],
});
assert.equal(dateline.countryAt(-179.7, 5.5), 'TST');
assert.equal(dateline.countryAt(180, 4.5), null);
assert.equal(dateline.countryAt(-178.9, 5.5), null);
assert.equal(dateline.countryAt(179, 5.5), 'TST');

const points = [[0, 0, 0], [1, 2, 0], [0, 4, 1], [1, 6, 1]];
const sampler = createSurfaceSampler({
  getX: i => points[i][0], getY: i => points[i][1], getZ: i => points[i][2],
}, {
  count:6, getX: i => [0, 1, 2, 1, 3, 2][i],
});
assert.equal(sampler(0.25, 0.25), 1.5);
assert.equal(sampler(0.75, 0.75), 4.5);
assert.equal(sampler(1.1, 0.2), null);
console.log('PASS · 9 geographic fixtures, dateline, polygon hole, outline and terrain interpolation');
