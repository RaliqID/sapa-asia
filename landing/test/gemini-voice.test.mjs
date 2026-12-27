import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createGeminiVoiceHandler, pcm16ToWav, validateVoicePayload } from '../gemini-voice-api.mjs';
import { startPreviewServer } from '../preview.mjs';

test('pcm16ToWav wraps raw 16-bit mono PCM with a valid RIFF/WAVE header', () => {
  const pcm = Buffer.alloc(64, 0x11);
  const wav = pcm16ToWav(pcm, 24000, 1);
  assert.equal(wav.length, 44 + pcm.length);
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.toString('ascii', 12, 16), 'fmt ');
  assert.equal(wav.readUInt16LE(20), 1);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.toString('ascii', 36, 40), 'data');
  assert.equal(wav.readUInt32LE(40), pcm.length);
});

test('validateVoicePayload enforces allowlisted Gemini voice names and text limits', () => {
  const valid = validateVoicePayload({ text: '  Halo penjelajah!  ', voice: 'Puck', style: 'Ramah' });
  assert.deepEqual(valid, { text: 'Halo penjelajah!', voice: 'Puck', style: 'Ramah' });

  const unknownVoice = validateVoicePayload({ text: 'Halo', voice: 'NotARealVoice' });
  assert.equal(unknownVoice.voice, 'Aoede');

  assert.equal(validateVoicePayload({ text: '' }), null);
  assert.equal(validateVoicePayload({ text: 'x'.repeat(400) }), null);
  assert.equal(validateVoicePayload({ text: 'Halo', extra: true }), null);
});

test('gemini voice handler returns structured fallback when GEMINI_API_KEY is missing and blocks foreign origins', async () => {
  const server = createServer(createGeminiVoiceHandler({ apiKey: '' }));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const blocked = await fetch(`${baseUrl}/api/gemini-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ text: 'Halo', voice: 'Aoede' }),
    });
    assert.equal(blocked.status, 403);

    const missing = await fetch(`${baseUrl}/api/gemini-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ text: 'Halo dari Nara', voice: 'Aoede' }),
    });
    assert.equal(missing.status, 503);
    const body = await missing.json();
    assert.equal(body.fallback, true);
    assert.equal(body.reason, 'missing_key');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('gemini voice handler converts Gemini PCM audio into WAV and caches repeat lines', async () => {
  let upstreamCalls = 0;
  const fakePcm = Buffer.from([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08]);
  const handler = createGeminiVoiceHandler({
    apiKey: 'test-key-local-only',
    fetchFn: async (_url, options) => {
      upstreamCalls++;
      assert.equal(options.headers['x-goog-api-key'], 'test-key-local-only');
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{
              inlineData: {
                mimeType: 'audio/L16;codec=pcm;rate=24000',
                data: fakePcm.toString('base64'),
              },
            }],
          },
        }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    },
  });

  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const first = await fetch(`${baseUrl}/api/gemini-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ text: 'Selamat datang di Pulau Festival!', voice: 'Kore' }),
    });
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('content-type'), 'audio/wav');
    assert.equal(first.headers.get('x-voice-cache'), 'miss');
    const wavBytes = Buffer.from(await first.arrayBuffer());
    assert.equal(wavBytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wavBytes.length, 44 + fakePcm.length);

    const second = await fetch(`${baseUrl}/api/gemini-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({ text: 'Selamat datang di Pulau Festival!', voice: 'Kore' }),
    });
    assert.equal(second.status, 200);
    assert.equal(second.headers.get('x-voice-cache'), 'hit');
    assert.equal(upstreamCalls, 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('preview exposes /api/gemini-voice locally and keeps gemini-voice-api.mjs private', async () => {
  const preview = await startPreviewServer({ port: 0, geminiApiKey: '' });
  try {
    const origin = new URL(preview.url).origin;
    const leaked = await fetch(`${origin}/landing/gemini-voice-api.mjs`);
    assert.equal(leaked.status, 404);

    const clientMod = await fetch(`${origin}/landing/minigames/mg-voice.mjs`);
    assert.equal(clientMod.status, 200);

    const voiceRes = await fetch(`${origin}/api/gemini-voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ text: 'Halo dari Sapa Asia', voice: 'Aoede' }),
    });
    assert.equal(voiceRes.status, 503);
    const json = await voiceRes.json();
    assert.equal(json.fallback, true);
  } finally {
    await preview.close();
  }
});
