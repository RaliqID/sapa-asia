import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';
import { createNaraStudyHandler } from '../nara-study-api.mjs';
import { startPreviewServer } from '../preview.mjs';

const session = { countryId: 'JPN', stepsDone: 0, minutes: 5, goal: 'Berlatih menyapa' };

function post(origin, payload = session, options = {}) {
  return fetch(new URL('/api/nara-study', origin), {
    method: 'POST',
    body: JSON.stringify(payload),
    ...options,
    headers: { Origin: origin, 'Content-Type': 'application/json', ...options.headers },
  });
}

test('preview exposes study guidance locally and keeps server code private', async () => {
  const preview = await startPreviewServer({ tokenRouterKey: '' });
  const origin = new URL(preview.url).origin;
  try {
    const noKey = await post(origin);
    assert.equal(noKey.status, 503);
    assert.match((await noKey.json()).error, /rencana belajar lokal/i);
    assert.equal(noKey.headers.get('cache-control'), 'no-store');

    assert.equal((await post(origin, session, { headers: { Origin: 'https://example.org' } })).status, 403);
    assert.equal((await post(origin, session, { headers: { 'Content-Type': 'text/plain' } })).status, 415);
    assert.equal((await post(origin, { ...session, countryId: 'XYZ' })).status, 400);
    assert.equal((await post(origin, { ...session, stepsDone: 5 })).status, 400);
    assert.equal((await post(origin, { ...session, minutes: 6 })).status, 400);
    assert.equal((await post(origin, { ...session, email: 'example@example.org' })).status, 400);
    assert.equal((await post(origin, null)).status, 400);
    assert.equal((await post(origin, session, { body: '{' })).status, 400);
    assert.equal((await post(origin, { ...session, goal: 'a'.repeat(2100) })).status, 413);
    assert.equal((await fetch(new URL('/landing/nara-study-api.mjs', origin))).status, 404);
    const wrongMethod = await fetch(new URL('/api/nara-study', origin));
    assert.equal(wrongMethod.status, 405);
    assert.equal(wrongMethod.headers.get('allow'), 'POST');
  } finally {
    await preview.close();
  }
});

test('Nara sends only lesson context to TokenHarbor and sanitizes failures', async () => {
  const key = randomUUID();
  const plans = [
    Response.json({ choices: [{ message: { content: '1. Ulangi frasa selama 5 menit.' } }] }),
    new Response('Upstream error with sensitive diagnostics', { status: 401 }),
    new Response(null, { status: 429 }),
    Response.json({ choices: [{ finish_reason: 'length', message: { content: 'Belum selesai' } }] }),
    new Response(null, { status: 504 }),
  ];
  const calls = [];
  const server = createServer(createNaraStudyHandler({
    apiKey: key,
    async fetchCompletion(url, options) {
      calls.push({ url, options });
      return plans.shift();
    },
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const reply = await post(origin);
    assert.equal(reply.status, 200);
    assert.deepEqual(await reply.json(), { advice: '1. Ulangi frasa selama 5 menit.' });
    assert.equal(calls[0].url, 'https://tokenharbor.ai/v1/chat/completions');
    assert.equal(calls[0].options.headers.Authorization, 'Bearer ' + key);
    assert.equal(calls[0].options.redirect, 'error');
    const requestBody = JSON.parse(calls[0].options.body);
    assert.equal(requestBody.model, 'deepseek-v4.1-flash:free');
    assert.equal(requestBody.reasoning_effort, undefined);
    const context = JSON.parse(requestBody.messages[1].content);
    assert.equal(context.negara, 'Jepang');
    assert.equal(context.durasiMenit, 5);
    assert.equal(context.frasa, 'すみません');
    assert.equal(context.tujuanBelajar, session.goal);
    assert.equal(calls[0].options.body.includes(key), false);

    const invalid = await post(origin);
    assert.equal(invalid.status, 502);
    assert.doesNotMatch(await invalid.text(), /sensitive diagnostics/);
    assert.equal((await post(origin)).status, 429);
    assert.equal((await post(origin)).status, 502);
    const timeout = await post(origin);
    assert.equal(timeout.status, 504);
    assert.match((await timeout.json()).error, /terlalu lama/);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('closing a study request promptly frees its provider slot', { timeout: 5000 }, async () => {
  const firstStarted = Promise.withResolvers();
  const secondStarted = Promise.withResolvers();
  const firstCanceled = Promise.withResolvers();
  const releaseSecond = Promise.withResolvers();
  const first = new AbortController();
  const answer = () => Response.json({ choices: [{ message: { content: 'Latihan lima menit.' } }] });
  let calls = 0;

  const server = createServer(createNaraStudyHandler({
    apiKey: randomUUID(),
    async fetchCompletion(_url, { signal }) {
      calls++;
      if (calls === 1) {
        firstStarted.resolve();
        return new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            firstCanceled.resolve();
            reject(signal.reason);
          }, { once: true });
        });
      }
      if (calls === 2) {
        secondStarted.resolve();
        await releaseSecond.promise;
      }
      return answer();
    },
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const canceled = assert.rejects(post(origin, session, { signal: first.signal }), { name: 'AbortError' });
    await firstStarted.promise;
    const second = post(origin);
    await secondStarted.promise;
    assert.equal((await post(origin)).status, 429);

    first.abort();
    await canceled;
    await firstCanceled.promise;
    assert.equal((await post(origin)).status, 200);
    releaseSecond.resolve();
    assert.equal((await second).status, 200);
    assert.equal(calls, 3);
  } finally {
    first.abort();
    releaseSecond.resolve();
    await new Promise((resolve, reject) => {
      server.close(error => error ? reject(error) : resolve());
      server.closeAllConnections();
    });
  }
});

test('Nara study API accepts non-expedition Asia countries from 48-country catalog', async () => {
  const captured = [];
  const server = createServer(createNaraStudyHandler({
    apiKey: randomUUID(),
    async fetchCompletion(_url, options) {
      captured.push(JSON.parse(options.body));
      return Response.json({ choices: [{ message: { content: 'Pelajari ibu kota dan salam lokal.' } }] });
    },
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const korRes = await post(origin, { countryId: 'KOR', stepsDone: 1, minutes: 10, goal: 'Kenali Korea Selatan' });
    assert.equal(korRes.status, 200);
    const korCtx = JSON.parse(captured[0].messages[1].content);
    assert.equal(korCtx.negara, 'Korea Selatan');
    assert.equal(korCtx.durasiMenit, 10);

    const uzbRes = await post(origin, { countryId: 'UZB', stepsDone: 0, minutes: 15, goal: 'Persiapan lomba' });
    assert.equal(uzbRes.status, 200);
    const uzbCtx = JSON.parse(captured[1].messages[1].content);
    assert.equal(uzbCtx.negara, 'Uzbekistan');
    assert.equal(uzbCtx.durasiMenit, 15);

    assert.equal((await post(origin, { countryId: 'ZZZ', stepsDone: 0, minutes: 5, goal: 'Tidak valid' })).status, 400);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('Nara study API validates image data URLs by magic bytes and forwards vision payload', async () => {
  const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGP4z8AARwzEcAAMfwH/5R0P4gAAAABJRU5ErkJggg==';
  const spoofedPng = 'data:image/png;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>').toString('base64');
  const svgMime = 'data:image/svg+xml;base64,' + Buffer.from('<svg></svg>').toString('base64');
  const captured = [];
  const server = createServer(createNaraStudyHandler({
    apiKey: randomUUID(),
    async fetchCompletion(_url, options) {
      captured.push(JSON.parse(options.body));
      return Response.json({ choices: [{ message: { content: 'Gambar menampilkan aksara sapaan.' } }] });
    },
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const ok = await post(origin, { countryId: 'JPN', stepsDone: 0, minutes: 5, goal: 'Baca gambar ini', image: validPng });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { advice: 'Gambar menampilkan aksara sapaan.' });
    assert.equal(captured.length, 1);
    assert.ok(Array.isArray(captured[0].messages[1].content));
    assert.equal(captured[0].messages[1].content[1].type, 'image_url');
    assert.equal(captured[0].messages[1].content[1].image_url.url, validPng);
    assert.equal(captured[0].max_tokens, 1200);

    assert.equal((await post(origin, { ...session, image: spoofedPng })).status, 400);
    assert.equal((await post(origin, { ...session, image: svgMime })).status, 400);
    assert.equal((await post(origin, { ...session, image: 'https://127.0.0.1/secret.png' })).status, 400);
    assert.equal((await post(origin, { ...session, image: validPng, extra: 1 })).status, 400);
    assert.equal((await post(origin, { ...session, image: 'data:image/png;base64,' + 'A'.repeat(1_500_004) })).status, 413);
    assert.equal(captured.length, 1);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('Nara study API accepts bounded sanitized learnerState context and rejects unknown keys', async () => {
  const captured = [];
  const server = createServer(createNaraStudyHandler({
    apiKey: randomUUID(),
    async fetchCompletion(_url, options) {
      captured.push(JSON.parse(options.body));
      return Response.json({ choices: [{ message: { content: 'Berdasarkan salah Pos 03 Jepang, coba ulang etika sumpit.' } }] });
    },
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const res = await post(origin, {
      ...session,
      learnerState: {
        level: 3,
        gelar: 'Penjelajah Budaya',
        totalXp: 340,
        streakHari: 4,
        negaraDibuka: 9,
        topikBahasa: 5,
        srsJatuhTempo: 2,
        questTercap: 2,
        akurasiQuest: 86,
        kawasanTerlemah: 'Asia Tengah',
        kartuJatuhTempo: ['Jepang: Sumimasen (Permisi)'],
        aktivitasTerbaru: ['Tuntas Pos 02 Arab Saudi (00:19 · Kilat)'],
        catatanSalah: ['Salah Pos 03 Jepang: Posisi sumpit'],
        catatanHariIni: 'Ingin fokus hafalan sapaan Asia Timur',
      },
    });
    assert.equal(res.status, 200);
    const ctx = JSON.parse(captured[0].messages[1].content);
    assert.equal(ctx.jejakPengguna.level, 3);
    assert.deepEqual(ctx.jejakPengguna.catatanSalah, ['Salah Pos 03 Jepang: Posisi sumpit']);
    assert.equal((await post(origin, { ...session, learnerState: { email: 'leak@example.com' } })).status, 400);
    assert.equal(captured.length, 1);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test('Nara study API switches system prompt to English when locale is en and rejects unsupported locales', async () => {
  const validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEElEQVR4nGP4z8AARwzEcAAMfwH/5R0P4gAAAABJRU5ErkJggg==';
  const captured = [];
  const server = createServer(createNaraStudyHandler({
    apiKey: randomUUID(),
    async fetchCompletion(_url, options) {
      captured.push(JSON.parse(options.body));
      return Response.json({ choices: [{ message: { content: '1. Practice Sumimasen aloud for 5 minutes.' } }] });
    },
  }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  try {
    const enText = await post(origin, { ...session, locale: 'en' });
    assert.equal(enText.status, 200);
    assert.match(captured[0].messages[0].content, /natural English/i);

    const enVision = await post(origin, { ...session, locale: 'en', image: validPng });
    assert.equal(enVision.status, 200);
    assert.match(captured[1].messages[0].content, /attached an image/i);
    assert.match(captured[1].messages[0].content, /natural English/i);

    assert.equal((await post(origin, { ...session, locale: 'fr' })).status, 400);
    assert.equal(captured.length, 2);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
