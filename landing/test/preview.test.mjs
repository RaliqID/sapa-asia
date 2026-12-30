import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { request } from 'node:http';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { startPreviewServer } from '../preview.mjs';

const atlasPath = '/assets/geo/asia-admin0.geojson';

function rawRequest(base, path, encoding, method = 'GET', extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const headers = encoding === undefined ? { ...extraHeaders } : { 'Accept-Encoding': encoding, ...extraHeaders };
    const req = request(new URL(path, base), { method, headers }, async (response) => {
      try {
        const chunks = [];
        for await (const chunk of response) chunks.push(chunk);
        resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(chunks) });
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject).end();
  });
}

test('preview negotiates lossless GeoJSON gzip for GET and HEAD', async (t) => {
  const { url, close } = await startPreviewServer();
  try {
    const file = await readFile(new URL('../../assets/geo/asia-admin0.geojson', import.meta.url));
    const hash = (body) => createHash('sha256').update(body).digest('hex');

    const plain = await rawRequest(url, atlasPath);
    const compressed = await rawRequest(url, atlasPath, 'gzip, br');
    assert.equal(plain.status, 200);
    assert.equal(plain.headers['content-encoding'], undefined);
    assert.equal(compressed.status, 200);
    assert.equal(compressed.headers['content-encoding'], 'gzip');
    assert.equal(plain.headers.vary, 'Accept-Encoding');
    assert.equal(compressed.headers.vary, 'Accept-Encoding');
    assert.equal(compressed.headers['cache-control'], 'no-store');
    assert.match(compressed.headers['content-type'], /^application\/geo\+json/);
    assert.equal(hash(plain.body), hash(file));
    assert.equal(hash(gunzipSync(compressed.body)), hash(file));
    assert.equal(compressed.body.length, Number(compressed.headers['content-length']));
    assert.ok(compressed.body.length < plain.body.length);

    const head = await rawRequest(url, atlasPath, 'gzip, br', 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(head.headers['content-encoding'], 'gzip');
    assert.equal(head.headers['content-length'], compressed.headers['content-length']);
    assert.equal(head.body.length, 0);

    for (const accept of ['', 'br', 'gzip;q=0, *;q=0.8', 'gzip;q=0.5, identity;q=1']) {
      const identity = await rawRequest(url, atlasPath, accept, 'HEAD');
      assert.equal(identity.status, 200, accept);
      assert.equal(identity.headers['content-encoding'], undefined, accept);
      assert.equal(identity.headers['content-length'], plain.headers['content-length'], accept);
    }

    const wildcard = await rawRequest(url, atlasPath, 'br;q=1, *;q=0.5, identity;q=0', 'HEAD');
    assert.equal(wildcard.status, 200);
    assert.equal(wildcard.headers['content-encoding'], 'gzip');

    const unacceptable = await rawRequest(url, atlasPath, 'gzip;q=0, identity;q=0');
    assert.equal(unacceptable.status, 406);
    assert.equal(unacceptable.headers.vary, 'Accept-Encoding');

    const landing = await rawRequest(url, '/landing/', 'gzip, br', 'HEAD');
    assert.equal(landing.status, 200);
    assert.equal(landing.headers['content-encoding'], undefined);
    assert.equal(landing.headers['cache-control'], 'no-store');

    const modFirst = await rawRequest(url, '/landing/i18n.mjs', 'gzip');
    assert.equal(modFirst.status, 200);
    assert.equal(modFirst.headers['content-encoding'], 'gzip');
    assert.equal(modFirst.headers['cache-control'], 'no-cache');
    assert.ok(modFirst.headers.etag, 'static .mjs should emit ETag');
    const modCached = await rawRequest(url, '/landing/i18n.mjs', 'gzip');
    assert.equal(modCached.status, 200);
    assert.deepEqual(modCached.body, modFirst.body);
    const mod304 = await rawRequest(url, '/landing/i18n.mjs', 'gzip', 'GET', { 'If-None-Match': modFirst.headers.etag });
    assert.equal(mod304.status, 304);
    assert.equal(mod304.body.length, 0);
    t.diagnostic(`GeoJSON bytes ${plain.body.length} → ${compressed.body.length}; SHA-256 ${hash(file)}`);
  } finally {
    await close();
  }
});

test('preview exposes /api/capabilities boolean flags without leaking secrets', async () => {
  const off = await startPreviewServer();
  try {
    const res = await rawRequest(off.url, '/api/capabilities');
    assert.equal(res.status, 200);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.deepEqual(JSON.parse(res.body.toString('utf8')), { naraStudyAi: false, geminiVoice: false });
    const head = await rawRequest(off.url, '/api/capabilities', undefined, 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    const bad = await rawRequest(off.url, '/api/capabilities', undefined, 'POST');
    assert.equal(bad.status, 405);
  } finally {
    await off.close();
  }

  const on = await startPreviewServer({ tokenRouterKey: 'secret-token-xyz', geminiApiKey: 'secret-gem-abc' });
  try {
    const res = await rawRequest(on.url, '/api/capabilities');
    const text = res.body.toString('utf8');
    assert.equal(res.status, 200);
    assert.deepEqual(JSON.parse(text), { naraStudyAi: true, geminiVoice: true });
    assert.equal(text.includes('secret-'), false);
  } finally {
    await on.close();
  }
});

test('preview serves PWA manifest, robots.txt, sitemap.xml, branded 404, binary caching, and compact profile SEO', async () => {
  const { url, close } = await startPreviewServer();
  try {
    const manifestRes = await rawRequest(url, '/manifest.webmanifest');
    assert.equal(manifestRes.status, 200);
    assert.match(manifestRes.headers['content-type'], /application\/manifest\+json/);
    const manifest = JSON.parse(manifestRes.body.toString('utf8'));
    assert.equal(manifest.start_url, '/landing/');
    assert.equal(manifest.display, 'standalone');
    assert.equal((await rawRequest(url, '/landing/icon.svg')).status, 200);

    const robotsRes = await rawRequest(url, '/robots.txt');
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.body.toString('utf8'), /Disallow:\s*\/api\//);
    assert.match(robotsRes.body.toString('utf8'), /Sitemap:\s*http:\/\/127\.0\.0\.1:\d+\/sitemap\.xml/);

    const sitemapRes = await rawRequest(url, '/sitemap.xml');
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers['content-type'], /application\/xml/);
    const locs = sitemapRes.body.toString('utf8').match(/<loc>/g) ?? [];
    assert.equal(locs.length, 54);

    const page404 = await rawRequest(url, '/halaman-tidak-ditemukan-uji');
    assert.equal(page404.status, 404);
    assert.match(page404.headers['content-type'], /^text\/html/);
    assert.match(page404.body.toString('utf8'), /Halaman tidak ditemukan/);
    assert.match(page404.body.toString('utf8'), /name="robots" content="noindex"/);

    const asset404 = await rawRequest(url, '/landing/tidak-ada.mjs');
    assert.equal(asset404.status, 404);
    assert.equal(asset404.body.length, 0);

    const mediaRes = await rawRequest(url, '/landing/media/world-poster.webp', undefined, 'HEAD');
    assert.equal(mediaRes.status, 200);
    assert.equal(mediaRes.headers['cache-control'], 'public, max-age=86400, stale-while-revalidate=604800');

    const idnRes = await rawRequest(url, '/profil/indonesia');
    assert.equal(idnRes.status, 200);
    assert.ok(idnRes.body.length < 90_000, `Expected compact /profil/indonesia < 90KB, got ${idnRes.body.length}`);
    const idnHtml = idnRes.body.toString('utf8');
    assert.match(idnHtml, /<meta name="description" content="[^"]+"/);
    assert.match(idnHtml, /<meta property="og:image" content="[^"]+"/);
    assert.match(idnHtml, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(idnHtml, /application\/ld\+json/);
    assert.match(idnHtml, /data-open-compare="IDN"/);

    const cmpModRes = await rawRequest(url, '/landing/profile/country-compare.mjs');
    assert.equal(cmpModRes.status, 200);
    for (const modPath of [
      '/landing/world-terrain-realism.mjs',
      '/landing/world-ocean-mist.mjs',
      '/landing/world-maritime-life.mjs',
      '/landing/media/world-poster.png',
      '/landing/media/expedition-atlas.png',
      '/landing/media/expedition-route.png',
      '/landing/media/expedition-poster.png',
    ]) {
      const modRes = await rawRequest(url, modPath, undefined, 'HEAD');
      assert.equal(modRes.status, 200, `Expected 200 for ${modPath}`);
    }
  } finally {
    await close();
  }
});

test('country-compare helpers compute geodesic distance and timezone delta accurately', async () => {
  const { haversineKm, formatTimeDiff } = await import('../profile/country-compare.mjs');
  const kmIdnJpn = haversineKm(106.8456, -6.2088, 139.6917, 35.6895);
  assert.ok(kmIdnJpn > 5700 && kmIdnJpn < 5900, `Expected Jakarta-Tokyo ~5780 km, got ${kmIdnJpn}`);
  assert.equal(haversineKm(106.8, -6.2, 106.8, -6.2), 0);
  const fixedNow = new Date('2026-06-15T06:00:00Z');
  assert.equal(formatTimeDiff('Asia/Jakarta', 'Asia/Tokyo', false, fixedNow), 'Selisih +2 jam');
  assert.equal(formatTimeDiff('Asia/Jakarta', 'Asia/Tokyo', true, fixedNow), '+2 hrs diff');
  assert.equal(formatTimeDiff('Asia/Jakarta', 'Asia/Bangkok', false, fixedNow), 'Waktu lokal sama');
  assert.equal(formatTimeDiff('Asia/Jakarta', 'Asia/Bangkok', true, fixedNow), 'Same local time');
});
