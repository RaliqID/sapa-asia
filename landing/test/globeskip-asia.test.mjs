import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

globalThis.fetch = async (url) => {
  const file = join(ROOT, String(url).replace(/^\//, ''));
  const text = readFileSync(file, 'utf8');
  return { json: async () => JSON.parse(text) };
};

const dl = await import('../globeskip/data-loader.mjs');
const en = await import('../globeskip/engines.mjs');
const data = await dl.loadGlobeSkipData();

const ASIA_SUBREGIONS = {
  'Eastern Asia': 8,
  'South-Eastern Asia': 11,
  'Southern Asia': 9,
  'Central Asia': 5,
  'Western Asia': 18,
};

test('Minigame memuat 51 negara Asia yang lengkap di 5 kawasan', () => {
  assert.equal(data.countries.length, 51);
  for (const c of data.countries) {
    assert.equal(c.continent, 'Asia', `${c.id} bukan Asia`);
  }

  const counts = {};
  for (const c of data.countries) {
    counts[c.subregion] = (counts[c.subregion] || 0) + 1;
  }
  assert.deepEqual(counts, ASIA_SUBREGIONS);
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 51);

  const catalog = JSON.parse(readFileSync(join(ROOT, 'assets/geo/country-catalog.json'), 'utf8'));
  const catalogIds = (Array.isArray(catalog) ? catalog : catalog.countries || Object.values(catalog)).map((c) => c.id);
  assert.equal(catalogIds.length, 48);
  for (const id of catalogIds) {
    const globeId = id === 'PSE' ? 'PSX' : id;
    assert.ok(data.countryById.has(globeId), `Katalog ${id} tidak ada di Globe`);
  }
});

test('Data peta, siluet, bendera, petunjuk, dan kenang-kenangan hanya Asia', () => {
  assert.equal(data.polygons.length, 54);
  for (const p of data.polygons) {
    assert.equal(p.continent, 'Asia', `Poligon ${p.id} bukan Asia`);
  }
  for (const c of data.countries) {
    assert.ok(data.polyById.has(c.id), `Poligon ${c.id} hilang`);
  }

  assert.equal(data.outlineAll.length, 51);
  assert.deepEqual(new Set(data.outlineAll), new Set(data.countries.map((c) => c.id)));
  assert.equal(data.outlinePool.length, 44);
  for (const id of data.outlinePool) {
    assert.ok(data.outlineAll.includes(id), `Pool siluet ${id} di luar Asia`);
  }

  const flagCountries = en.getFlagCountries(data);
  assert.equal(flagCountries.length, 51);
  for (const c of flagCountries) {
    const file = join(ROOT, 'landing/globeskip/flags', `${c.code.toLowerCase()}.svg`);
    assert.ok(existsSync(file), `Bendera ${c.code} tidak ada`);
    assert.ok(readFileSync(file, 'utf8').includes('<svg'), `Bendera ${c.code} bukan SVG`);
    assert.equal(c.flagUrl, `/landing/globeskip/flags/${c.code.toLowerCase()}.svg`);
  }

  assert.equal(data.globeHuntClues.length, 67);
  const clueCountries = new Set();
  for (const clue of data.globeHuntClues) {
    assert.ok(data.countryById.has(clue.countryId), `Petunjuk ${clue.id} mengarah ke ${clue.countryId}`);
    clueCountries.add(clue.countryId);
  }
  for (const c of data.countries) {
    assert.ok(clueCountries.has(c.id), `Negara ${c.id} tidak punya petunjuk Globe Hunt`);
  }

  assert.equal(data.worldCities.length, 288);
  for (const row of data.worldCities) {
    assert.ok(data.countryByCode.has(String(row[2]).toUpperCase()), `Kota ${row[0]} di luar Asia`);
  }
  assert.equal(data.featuredCities.length, 51);
  for (const city of data.featuredCities) {
    assert.ok(data.countryByCode.has(String(city.code).toUpperCase()), `Kota unggulan ${city.name} di luar Asia`);
  }

  assert.equal(data.keepsakeCountries.length, 13);
  let keepsakeCount = 0;
  for (const group of data.keepsakeCountries) {
    assert.ok(data.countryById.has(group.countryId), `Kenang-kenangan ${group.countryId} di luar Asia`);
    for (const item of group.keepsakes) {
      assert.equal(item.countryId, group.countryId);
      keepsakeCount += 1;
    }
  }
  assert.equal(keepsakeCount, 39);
});

test('Tujuh mini-game Globe hanya menghasilkan negara dan kota Asia', () => {
  const iso = '2026-12-29';

  const journey = en.getDailyJourney(iso, data);
  assert.equal(journey.cities.length, 6);
  assert.equal(journey.legs.length, 5);
  for (const city of journey.cities) {
    assert.ok(data.countryByCode.has(String(city.code).toUpperCase()), `Rute ${city.name} di luar Asia`);
  }
  const randomJourney = en.generateRandomJourney({ seed: 7 }, data);
  assert.equal(randomJourney.cities.length, 6);
  for (const city of randomJourney.cities) {
    assert.ok(data.countryByCode.has(String(city.code).toUpperCase()), `Rute acak ${city.name} di luar Asia`);
  }

  const hunt = en.getDailyGlobeHunt(iso, data);
  assert.equal(hunt.questions.length, 5);
  for (const q of hunt.questions) {
    assert.ok(data.countryById.has(q.countryId), `Globe Hunt ${q.countryId} di luar Asia`);
  }

  const guesserCities = en.getGuesserCities(data);
  assert.equal(guesserCities.length, 107);
  for (const city of guesserCities) {
    assert.ok(data.countryByCode.has(String(city.code).toUpperCase()), `City Guesser ${city.name} di luar Asia`);
    assert.equal(city.continent, 'Asia');
  }
  const guesser = en.getDailyCityGuesser(iso, data);
  assert.equal(guesser.cities.length, 5);
  for (const city of guesser.cities) {
    assert.ok(data.countryByCode.has(String(city.code).toUpperCase()), `Tebak kota ${city.name} di luar Asia`);
  }

  const outline = en.getOutlineCountries(data);
  assert.equal(outline.allCountries.length, 51);
  assert.equal(outline.playableCountries.length, 44);
  const outlineFlash = en.getDailyOutlineFlash(iso, data);
  assert.equal(outlineFlash.countries.length, 5);
  for (const c of outlineFlash.countries) {
    assert.ok(data.countryById.has(c.id));
  }

  const flagDaily = en.getDailyFlagQuiz(iso, data);
  assert.equal(flagDaily.countries.length, 5);
  for (const c of flagDaily.countries) {
    assert.equal(c.continent, 'Asia');
  }
  assert.equal(en.filterFlagRegion(flagCountries(), 'all').length, 51);
});

function flagCountries() {
  return en.getFlagCountries(data);
}

test('Paspor koleksi menghitung 5 kawasan Asia dari 51 negara', async () => {
  globalThis.window = {
    localStorage: { getItem: () => null, setItem: () => {} },
    clearTimeout: () => {},
    setTimeout: () => {},
  };
  const { getCollectionSummary } = await import('../globeskip/collection.mjs');
  const games = ['globeskip', 'globe-hunt', 'city-guesser', 'sushi-master', 'ppoppi', 'flag-map-quiz', 'congklak-challenge'];
  const state = {
    version: 1,
    countries: Object.fromEntries(
      data.countries.map((c) => [c.id, { countryId: c.id, dailyUnlocked: true, unlockedKeepsakeIds: [] }]),
    ),
    stats: {
      gamesCompleted: 0,
      gamesPlayedByType: Object.fromEntries(games.map((g) => [g, 0])),
      routeHopArrivals: 0,
      routeHopBlindArrivals: 0,
      globeHuntSolved: 0,
      cityPinCloseHits: 0,
      cityPinBullseyes: 0,
      sushiServed: 0,
      ppoppiExtracted: 0,
      totalDistanceKm: 0,
    },
    seenKitTiers: {},
    recentUnlocks: [],
    processedEventKeys: [],
  };
  const summary = getCollectionSummary(state);
  assert.equal(summary.countriesUnlocked, 51);
  assert.equal(summary.regionsUnlocked, 5);
});
