import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { request } from 'node:http';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { startPreviewServer } from '../preview.mjs';

const atlasPath = '/assets/geo/asia-admin0.geojson';

function rawRequest(base, path, encoding, method = 'GET') {
  return new Promise((resolve, reject) => {
    const headers = encoding === undefined ? {} : { 'Accept-Encoding': encoding };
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
