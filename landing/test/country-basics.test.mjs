import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildCountryBasics } from '../country-basics.mjs';
import { renderCountryBasics } from '../profile.mjs';
import { countrySlug } from '../profile/slug.mjs';
import { startPreviewServer } from '../preview.mjs';

const catalogue = JSON.parse(await readFile(new URL('../../assets/geo/country-catalog.json', import.meta.url), 'utf8'));
const subjects = ['geografi', 'tempat', 'budaya', 'frasa'];
const previewCases = [
  ['MNG', 'Asia Timur', 'Lembah Orkhon', 'Сайн байна уу?'],
  ['UZB', 'Asia Tengah', 'Registan', null],
  ['NPL', 'Asia Selatan', null, null],
  ['VNM', 'Asia Tenggara', null, null],
  ['OMN', 'Asia Barat', null, null],
];

test('all 48 published Basics packages retain country-specific text, provenance, and four objectives', async () => {
  const ids = new Set();
  for (const country of catalogue.countries) {
    const { id, name, region } = country;
    const path = new URL(`../../assets/profiles/${id}.json`, import.meta.url);
    const editorial = JSON.parse(await readFile(path, 'utf8'));
    const data = await renderCountryBasics(id);
    assert.equal(data.complete, true, id);
    assert.equal(data.version, 1);
    assert.match(data.revision, /^[0-9a-f]{64}$/);
    assert.equal(data.name, name);
    assert.equal(data.region, region);
    assert.equal(data.profileHref, `/profil/${countrySlug(name)}`);
    assert.equal(data.summary, editorial.summary);
    assert.deepEqual(data.subjects.map(subject => subject.id), subjects);
    const [geography, place, culture, phrase] = data.subjects;
    assert.equal(geography.source.url, catalogue.classification.url);
    assert.ok(geography.facts.length >= 3, id);
    assert.deepEqual(geography.facts, editorial.facts);
    assert.deepEqual(place.location, editorial.location);
    assert.deepEqual(phrase.phrase, editorial.sections.find(section => section.id === 'frasa').phrase);
    for (const subject of [place, culture, phrase]) {
      const original = editorial.sections.find(section => section.id === subject.id);
      assert.equal(subject.title, original.title);
      assert.equal(subject.body, original.body);
      assert.deepEqual(subject.source, { name: original.sourceName, url: original.sourceUrl });
    }
    assert.equal(new Set(data.subjects.map(subject => subject.goal)).size, 4);
    assert.ok(data.photo?.author && data.photo?.licenseUrl && data.photo.alt, id);
    for (const photo of [data.photo, ...data.subjects.flatMap(subject => subject.photo ?? [])]) {
      assert.ok(editorial.photos.some(candidate => candidate.src === photo.src), photo.src);
      assert.ok(photo.author && photo.sourceUrl && photo.licenseUrl && photo.alt, photo.src);
    }
    ids.add(data.id);
  }
  assert.equal(ids.size, 48);
  assert.equal(await renderCountryBasics('XXX'), undefined);
});

test('a missing editorial section remains partial instead of inventing copy or proficiency', () => {
  const country = catalogue.countries.find(entry => entry.id === 'MNG');
  const editorial = { summary: '', facts: [], sections: [], photos: [], location: null };
  const data = buildCountryBasics(country, editorial, catalogue.classification);
  assert.equal(data.complete, false);
  assert.deepEqual(data.subjects.map(subject => subject.id), ['geografi']);
  assert.equal(data.photo, null);
  assert.match(data.subjects[0].body, /Mongolia.*Asia Timur/);
  assert.notEqual(
    data.revision,
    buildCountryBasics(country, { ...editorial, summary: 'Updated' }, catalogue.classification).revision,
  );
});

test('preview serves Basics for all 48 IDs and exercises GET, HEAD, assets, and the unknown route', async t => {
  const { server, url } = await startPreviewServer({ tokenRouterKey: '' });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = new URL(url).origin;
  const responses = await Promise.all(catalogue.countries.map(async country => {
    const response = await fetch(`${origin}/landing/profile/basics/${country.id}.json`);
    assert.equal(response.status, 200, country.id);
    assert.match(response.headers.get('content-type'), /application\/json/);
    const data = await response.json();
    assert.equal(data.id, country.id);
    return data;
  }));
  for (const [id, region, placeWord, script] of previewCases) {
    const data = responses.find(record => record.id === id);
    assert.equal(data.region, region);
    if (placeWord) assert.ok(data.subjects[1].title.includes(placeWord), data.subjects[1].title);
    if (script) assert.equal(data.subjects[3].phrase.script, script);
  }
  const images = new Set(responses.flatMap(data => [
    data.photo.src,
    ...data.subjects.flatMap(subject => subject.photo?.src ?? []),
  ]));
  for (const path of images) {
    const image = await fetch(origin + path, { method: 'HEAD' });
    assert.equal(image.status, 200, path);
    assert.match(image.headers.get('content-type'), /^image\//);
  }
  const head = await fetch(`${origin}/landing/profile/basics/MNG.json`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.ok(Number(head.headers.get('content-length')) > 0);
  assert.equal(await head.text(), '');
  const notFound = await fetch(`${origin}/landing/profile/basics/XXX.json`);
  assert.equal(notFound.status, 404);
  const serverModule = await fetch(`${origin}/landing/country-basics.mjs`);
  assert.equal(serverModule.status, 404);
});
