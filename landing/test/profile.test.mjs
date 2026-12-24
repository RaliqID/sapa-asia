import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { startPreviewServer } from '../preview.mjs';
import { countrySlug } from '../profile/slug.mjs';

const previewUrl = process.env.SAPA_PROFILE_URL;
const preview = previewUrl ? null : await startPreviewServer();
const base = previewUrl ?? preview.url;
const request = (path, method = 'GET') => fetch(new URL(path, base), {
  method,
  redirect: 'manual',
  signal: AbortSignal.timeout(10000),
});

async function json(path) {
  const response = await request(path);
  assert.equal(response.status, 200, path);
  return response.json();
}

const entities = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const decode = (value) => value?.replace(/&(?:amp|lt|gt|quot|#39);/g, entity => entities[entity]) ?? null;

function inspectPhotos(markup) {
  return [...markup.matchAll(/<figure\b[^>]*\bdata-profile-photo[^>]*>[\s\S]*?<\/figure>/g)].map(([figure]) => {
    const [, src, width, height, alt] = figure.match(/<img src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]+)"/) ?? [];
    const [source, license] = [...figure.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)];
    const modification = decode(figure.match(/<\/a> · ([^<]+)<\/span>/)?.[1]);
    return {
      src, width: Number(width), height: Number(height), alt: decode(alt),
      caption: decode(figure.match(/class="photo-caption">([^<]+)</)?.[1]),
      sourceUrl: decode(source?.[1]), author: decode(source?.[2]),
      licenseUrl: decode(license?.[1]), license: decode(license?.[2]),
      ...(modification ? { modification } : {}),
      deferred: figure.includes('loading="lazy"'),
    };
  });
}

function originalPhotoSource(url) {
  const source = new URL(url);
  source.search = '';
  source.hash = '';
  if (source.hostname === 'commons.wikimedia.org') {
    source.pathname = source.pathname.replace(/%20/gi, '_');
  }
  return source.href;
}

async function editorialLocation(id) {
  try {
    const record = JSON.parse(await readFile(new URL(`../../assets/profiles/${id}.json`, import.meta.url), 'utf8'));
    return record.location ?? null;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

function inspectMap(markup) {
  const section = markup.match(/<section id="peta"[\s\S]*?<\/section>/)?.[0] ?? '';
  const marker = section.match(/class="map-point"[^>]*>\s*<circle cx="([\d.]+)" cy="([\d.]+)"/);
  return {
    caption: decode(section.match(/<figcaption[^>]*>([^<]+)<\/figcaption>/)?.[1]),
    label: decode(section.match(/<title id="profile-map-label">([^<]+)<\/title>/)?.[1]),
    point: marker ? marker.slice(1).map(Number) : null,
    sources: [...section.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g)]
      .map(([, href, label]) => ({ href: decode(href), label: decode(label) })),
  };
}

function projectedPoint(geometry, [longitude, latitude]) {
  const coordinates = geometry.coordinates.flat(geometry.type === 'Polygon' ? 1 : 2);
  const longitudes = coordinates.map(([x]) => x);
  const latitudes = coordinates.map(([, y]) => y);
  const west = Math.min(...longitudes), east = Math.max(...longitudes);
  const south = Math.min(...latitudes), north = Math.max(...latitudes);
  const midLatitude = (south + north) / 2;
  const longitudeFactor = Math.cos(midLatitude * Math.PI / 180);
  const unitsPerDegree = Math.min(376 / ((east - west) * longitudeFactor), 232 / (north - south));
  return [
    220 + (longitude - (west + east) / 2) * unitsPerDegree * longitudeFactor,
    150 - (latitude - midLatitude) * unitsPerDegree,
  ];
}

function verifyMap(map, country, geometry, location) {
  const pointName = location?.name ?? 'titik acuan di atlas';
  assert.ok(map.label?.includes(pointName), `${country.id} map label must identify ${pointName}`);
  assert.equal(map.caption, `Penanda menunjukkan ${pointName}.`, country.id);
  assert.ok(map.point?.every(Number.isFinite), `${country.id} map marker coordinates`);
  const coordinates = location?.coordinates ?? country.labelCoordinates;
  const expectedPoint = projectedPoint(geometry, coordinates);
  for (const [index, actual] of map.point.entries()) {
    assert.ok(Math.abs(actual - expectedPoint[index]) < 0.02, `${country.id} map marker axis ${index}`);
  }
  const coordinateSources = map.sources.filter(source => source.label.startsWith('Koordinat ·'));
  assert.deepEqual(coordinateSources, location ? [{
    href: location.sourceUrl, label: `Koordinat · ${location.sourceName}`,
  }] : [], country.id);
}

async function verifyJapanMapFallback(country, geometry) {
  const temporaryDirectory = resolve(tmpdir());
  const fixture = await mkdtemp(join(temporaryDirectory, 'sapa-japan-map-'));
  assert.equal(dirname(fixture), temporaryDirectory);
  try {
    for (const file of [
      'landing/profile.mjs', 'landing/profile/slug.mjs', 'landing/world-country-geometry.mjs', 'landing/country-basics.mjs',
      'assets/geo/country-catalog.json', 'assets/geo/asia-admin0.geojson',
    ]) {
      const destination = join(fixture, file);
      await mkdir(dirname(destination), { recursive: true });
      await copyFile(new URL(`../../${file}`, import.meta.url), destination);
    }
    const { renderCountryProfile } = await import(pathToFileURL(join(fixture, 'landing/profile.mjs')).href);
    const editorial = join(fixture, 'assets/profiles/JPN.json');
    await mkdir(dirname(editorial), { recursive: true });
    const invalid = {
      name: 'Candi Borobudur, Magelang', coordinates: [110.2038, -7.6079],
      sourceUrl: 'https://whc.unesco.org/en/list/592/maps/', sourceName: 'UNESCO World Heritage Centre',
    };
    for (const [name, record] of [
      ['missing editorial file', null],
      ['missing location', { id: country.id }],
      ['location outside Japan', { id: country.id, location: invalid }],
    ]) {
      if (record) await writeFile(editorial, JSON.stringify(record));
      const response = await renderCountryProfile(countrySlug(country.name));
      assert.equal(response.status, 200, name);
      verifyMap(inspectMap(response.html), country, geometry, null);
      assert.ok(response.html.includes('Melintasi Asakusa'), name);
      assert.equal(inspectPhotos(response.html)[0]?.src, '/landing/profile/asakusa.jpg', name);
    }
  } finally {
    await rm(fixture, { recursive: true, force: true });
  }
}

async function inspectProfile(country) {
  const slug = countrySlug(country.name);
  const path = '/profil/' + slug;
  const response = await request(path);
  const markup = await response.text();
  const title = decode(markup.match(/<title>([^<]+)<\/title>/)?.[1]);
  const heading = decode(markup.match(/<h1 id="country-title">([^<]+)<\/h1>/)?.[1]);
  const region = decode(markup.match(/<p class="region">([^<]+)<\/p>/)?.[1]);
  const back = markup.match(/href="(\/landing\/\?negara=[A-Z]{3}#tujuan)"/)?.[1] ?? null;
  const outline = markup.match(/class="map-land" d="([^"]+)"/)?.[1];
  const hasSilhouette = Boolean(outline?.startsWith('M') && !/NaN|Infinity/.test(outline));
  const sections = ['tempat', 'budaya', 'frasa'].filter(id => markup.includes('<section id="' + id + '"'));
  const summary = decode(markup.match(/class="lead">([^<]+)<\/p>/)?.[1]) ?? '';
  const statusLabel = markup.match(/data-profile-status="(complete|partial)"/)?.[1];
  const factLabels = [...markup.matchAll(/<dt>([^<]+)<\/dt>/g)].map(([, label]) => decode(label));
  const phraseSection = markup.match(/<section id="frasa"[\s\S]*?<\/section>/)?.[0] ?? '';
  return {
    id: country.id, slug, path, status: response.status, title, heading, region, back,
    hasSilhouette, sections, summary, statusLabel, photos: inspectPhotos(markup), map: inspectMap(markup),
    hasIdentity: markup.includes('id="identitas"'),
    factLabels,
    hasPhrase: phraseSection.includes('class="phrase"'),
    hasPartialNotice: markup.includes('class="profile-status"'),
  };
}

async function verifyPhoto(photo, country, lead) {
  const { src, width, height, alt, caption, sourceUrl, author, licenseUrl, license, deferred } = photo;
  const legacyJapan = country.id === 'JPN' && src === '/landing/profile/asakusa.jpg';
  if (!legacyJapan) assert.match(src, new RegExp(`^/landing/profile/photos/${country.id}/[a-z0-9]+(?:-[a-z0-9]+)*\\.webp$`));
  assert.ok(Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0, src);
  assert.ok(alt && caption && author && license, src);
  assert.match(sourceUrl, /^https:\/\//, src);
  assert.match(licenseUrl, /^https:\/\//, src);
  assert.equal(deferred, !lead, src);
  const response = await request(src);
  assert.equal(response.status, 200, src);
  const mime = legacyJapan ? 'image/jpeg' : 'image/webp';
  assert.equal(response.headers.get('content-type'), mime, src);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length, Number(response.headers.get('content-length')), src);
  if (legacyJapan) {
    assert.equal(bytes.subarray(0, 2).toString('hex'), 'ffd8', src);
  } else {
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', src);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', src);
  }
  const head = await request(src, 'HEAD');
  assert.equal(head.status, 200, src);
  assert.equal(head.headers.get('content-type'), mime, src);
  assert.equal(head.headers.get('content-length'), String(bytes.length), src);
  assert.equal(await head.text(), '', src);
  return { path: src, status: response.status, mime, bytes: bytes.length };
}

try {
  const cardPath = '/landing/profile/data/JPN.json';
  const cardResponse = await request(cardPath);
  assert.equal(cardResponse.status, 200, cardPath);
  assert.equal(cardResponse.headers.get('content-type'), 'application/json; charset=utf-8', cardPath);
  const card = await cardResponse.json();
  assert.equal(card.id, 'JPN', cardPath);
  assert.equal(typeof card.summary, 'string', cardPath);
  const cardHead = await request(cardPath, 'HEAD');
  assert.equal(cardHead.status, 200, cardPath);
  assert.equal(cardHead.headers.get('content-length'), cardResponse.headers.get('content-length'), cardPath);
  assert.equal(await cardHead.text(), '', cardPath);
  assert.equal((await request('/landing/profile/data/ZZZ.json')).status, 404);
  assert.equal((await request('/landing/profile/data/jpn.json')).status, 404);
  assert.equal((await request('/landing/profile/photos/JPN/foto-tidak-ada.webp')).status, 404);

  const [{ countries }, { features }] = await Promise.all([
    json('/assets/geo/country-catalog.json'),
    json('/assets/geo/asia-admin0.geojson'),
  ]);
  const ids = new Set(countries.map(({ id }) => id));
  const geoIds = new Set(features.map(({ properties }) => properties.id));
  const geometryById = new Map(features.map(feature => [feature.properties.id, feature.geometry]));
  const slugs = new Set(countries.map(({ name }) => countrySlug(name)));
  assert.equal(countries.length, 48);
  assert.equal(features.length, 48);
  assert.equal(ids.size, 48);
  assert.equal(geoIds.size, 48);
  assert.deepEqual(geoIds, ids);
  assert.equal(slugs.size, 48);
  for (const slug of slugs) assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);

  const routes = [];
  const assets = [];
  let editorialMaps = 0;
  for (const country of countries) {
    const result = await inspectProfile(country);
    routes.push(result);
    assert.equal(result.status, 200, result.path);
    assert.equal(result.heading, country.name, result.path);
    assert.equal(result.title, country.name + ' · Sapa Asia', result.path);
    assert.equal(result.region, country.region, result.path);
    assert.equal(result.back, '/landing/?negara=' + country.id + '#tujuan', result.path);
    assert.ok(result.hasSilhouette, result.path);
    const location = await editorialLocation(country.id);
    verifyMap(result.map, country, geometryById.get(country.id), location);
    if (location) editorialMaps++;
    const distinctFacts = new Set(result.factLabels.map(label => label.trim().toLocaleLowerCase('id')));
    assert.equal(distinctFacts.size, result.factLabels.length, result.path);
    const complete = Boolean(result.summary && result.hasIdentity && distinctFacts.size >= 3
      && result.sections.length === 3 && result.hasPhrase && result.photos.length === 4);
    assert.equal(result.statusLabel, complete ? 'complete' : 'partial', result.path);
    assert.equal(result.hasPartialNotice, !complete, result.path);
    assert.ok(result.photos.length <= 4, result.path);
    assert.equal(new Set(result.photos.map(photo => photo.src)).size, result.photos.length, result.path);
    assert.equal(new Set(result.photos.map(photo => originalPhotoSource(photo.sourceUrl))).size, result.photos.length, result.path);
    const previewCard = await json('/landing/profile/data/' + country.id + '.json');
    assert.equal(previewCard.id, country.id, result.path);
    assert.equal(previewCard.summary, result.summary, result.path);
    assert.ok(Array.isArray(previewCard.photos), 'Galeri pratinjau tidak tersedia: ' + result.path);
    assert.equal(previewCard.photos.length, result.photos.length, result.path);
    assert.deepEqual(previewCard.photos[0] ?? null, previewCard.photo, result.path);
    const previewPhotos = new Map(previewCard.photos.map(photo => [photo.src, photo]));
    for (const { deferred, ...metadata } of result.photos) {
      const cardPhoto = previewPhotos.get(metadata.src);
      assert.ok(cardPhoto, metadata.src);
      for (const [key, value] of Object.entries(metadata)) assert.equal(cardPhoto[key], value, metadata.src);
    }
    const [leadPhoto] = result.photos;
    if (leadPhoto) {
      const { deferred, ...metadata } = leadPhoto;
      for (const [key, value] of Object.entries(metadata)) assert.equal(previewCard.photo?.[key], value, result.path);
    } else {
      assert.equal(previewCard.photo, null, result.path);
    }
    for (const [index, photo] of result.photos.entries()) {
      assets.push(await verifyPhoto(photo, country, index === 0));
    }
    if (country.id === 'JPN') {
      assert.deepEqual(result.sections, ['tempat', 'budaya', 'frasa'], result.path);
      assert.ok(result.photos.length >= 1, result.path);
    }
  }

  const missingPath = '/profil/negara-tidak-terdaftar';
  const missingResponse = await request(missingPath);
  assert.equal(missingResponse.status, 404, missingPath);
  assert.match(await missingResponse.text(), /<h1>Profil tidak ditemukan<\/h1>/, missingPath);

  await verifyJapanMapFallback(countries.find(country => country.id === 'JPN'), geometryById.get('JPN'));

  for (const [path, expectedMime] of [
    ['/landing/profile/profile.css', 'text/css; charset=utf-8'],
    ['/landing/media/fonts/instrument-serif.woff2', 'font/woff2'],
    ['/landing/media/fonts/dm-sans.woff2', 'font/woff2'],
  ]) {
    const response = await request(path);
    const mime = response.headers.get('content-type');
    const bytes = (await response.arrayBuffer()).byteLength;
    assert.equal(response.status, 200, path);
    assert.equal(mime, expectedMime, path);
    assert.ok(bytes > 0, path);
    assets.push({ path, status: response.status, mime, bytes });
  }

  const report = {
    checkedAt: new Date().toISOString(),
    base,
    uniqueCountryIds: ids.size,
    uniqueGeographyIds: geoIds.size,
    uniqueSlugs: slugs.size,
    routes,
    editorialMaps,
    fallbackMaps: routes.length - editorialMaps,
    missing: { path: missingPath, status: missingResponse.status },
    assets,
  };
  const complete = routes.filter(route => route.statusLabel === 'complete').length;
  report.editorialComplete = complete;
  report.editorialPartial = routes.length - complete;
  report.editorialPhotos = routes.reduce((count, route) => count + route.photos.length, 0);
  assert.equal(complete, countries.length, 'All catalogue countries must have complete editorial profiles');
  assert.equal(editorialMaps, countries.length, 'Every country profile must render its sourced map marker');
  if (process.env.SAPA_PROFILE_EVIDENCE) {
    await writeFile(process.env.SAPA_PROFILE_EVIDENCE, JSON.stringify(report, null, 2) + '\n');
  }
  console.log('PASS · 48 ID katalog, 48 ID GeoJSON dan 48 slug unik');
  console.log('PASS · 48 profil HTTP 200 dengan judul, nama, kawasan, siluet dan tautan kembali yang cocok');
  console.log('PASS · ' + editorialMaps + ' peta bertitik cerita dan ' + report.fallbackMaps + ' titik acuan');
  console.log('PASS · peta Jepang memakai titik acuan saat lokasi hilang atau di luar Jepang');
  console.log('PASS · 48 data pratinjau cocok dengan profil, ' + report.editorialPhotos + ' foto terverifikasi secara HTTP');
  console.log('PASS · Metadata galeri panel cocok dengan ' + report.editorialPhotos + ' foto dari ' + routes.length + ' profil');
  console.log('CAKUPAN · ' + complete + ' profil editorial lengkap, ' + report.editorialPartial + ' parsial');
} finally {
  await preview?.close();
}
