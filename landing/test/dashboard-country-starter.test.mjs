import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { buildCountryStarter } from '../dashboard-country-starter.mjs';
import { renderCountryCard } from '../profile.mjs';

const catalogUrl = new URL('../../assets/geo/country-catalog.json', import.meta.url);
const { countries } = JSON.parse(await readFile(catalogUrl, 'utf8'));

test('all 48 profile cards power two distinct, sourced starter rounds', async () => {
  assert.equal(countries.length, 48);
  const regions = new Set(countries.map(country => country.region));
  const stages = new Map([['region', new Set()], ['landmark', new Set()]]);

  await Promise.all(countries.map(async country => {
    const card = await renderCountryCard(country.id);
    const { rounds, summary, profileHref } = buildCountryStarter(countries, country.id, card);
    assert.equal(summary, card.summary, country.id);
    assert.match(profileHref, /^\/profil\/[a-z0-9-]+$/, country.id);
    assert.deepEqual(rounds.map(round => round.id), ['region', 'landmark'], country.id);

    for (const round of rounds) {
      assert.ok(round.explanation, country.id);
      assert.match(round.source.url, /^https:\/\//, country.id);
      assert.equal(new Set(round.options).size, 3, country.id);
      const answerIndex = round.options.indexOf(round.answer);
      assert.notEqual(answerIndex, -1, country.id);
      stages.get(round.id).add(answerIndex);
      await access(new URL(`../..${round.photo.src}`, import.meta.url));
    }

    const [region, landmark] = rounds;
    assert.equal(region.answer, country.region, country.id);
    assert.ok(region.options.every(option => regions.has(option)), country.id);
    assert.notEqual(region.photo.src, landmark.photo.src, country.id);
    assert.equal(landmark.answer, landmark.photo.caption, country.id);
    assert.ok(landmark.options.every(option => card.photos.some(photo => photo.caption === option)), country.id);
    assert.equal(landmark.source.url, landmark.photo.sourceUrl, country.id);
  }));

  for (const indices of stages.values()) assert.equal(indices.size, 3);
});

test('starter can teach geographic content when gallery is unavailable', async () => {
  const card = await renderCountryCard('MNG');
  const brokenPhoto = { ...card.photo, src: '/landing/profile/photos/AFG/afg-valley.webp' };
  const variants = [null, { ...card, id: 'SGP' }, { ...card, photos: [brokenPhoto, card.photo, card.photo] }];
  for (const variant of variants) {
    const starter = buildCountryStarter(countries, 'MNG', variant);
    assert.deepEqual(starter.rounds.map(round => round.id), ['region']);
    assert.equal(starter.rounds[0].answer, 'Asia Timur');
    assert.equal(starter.profileHref, '/profil/mongolia');
  }
});

test('unavailable catalog or unknown country never yields an invented quiz', () => {
  assert.equal(buildCountryStarter([], 'MNG', null), null);
  assert.equal(buildCountryStarter([countries[0]], countries[0].id, null), null);
  assert.equal(buildCountryStarter(countries, 'ZZZ', null), null);
});
