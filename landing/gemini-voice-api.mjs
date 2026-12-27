const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash-preview-tts';
const FALLBACK_GEMINI_MODEL = 'gemini-2.5-flash';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const BODY_LIMIT = 2048;
const MAX_TEXT_CHARS = 320;
const MAX_STYLE_CHARS = 140;
const CACHE_MAX = 48;
const TOO_LARGE = Symbol('request too large');

export const ALLOWED_GEMINI_VOICES = new Set([
  'Aoede',
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Leda',
  'Orus',
  'Zephyr',
]);

function respondJson(response, status, body, headers = {}) {
  if (response.destroyed || response.writableEnded) return;
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    ...headers,
  });
  response.end(text);
}

function respondAudio(response, buffer, contentType, headers = {}) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': buffer.length,
    ...headers,
  });
  response.end(buffer);
}

export function pcm16ToWav(pcmBuffer, sampleRate = 24000, channels = 1) {
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataSize, 40);
  return Buffer.concat([header, pcmBuffer], 44 + dataSize);
}

function parseSampleRate(mimeType) {
  const match = /rate=(\d{4,6})/i.exec(String(mimeType || ''));
  const parsed = match ? Number(match[1]) : 24000;
  return Number.isInteger(parsed) && parsed >= 8000 && parsed <= 96000 ? parsed : 24000;
}

function hasLocalOrigin(request) {
  const port = request.socket.localPort;
  const authority = request.headers.host;
  if (authority !== `127.0.0.1:${port}` && authority !== `localhost:${port}`) return false;
  try {
    const parsed = new URL(request.headers.origin ?? '');
    return parsed.protocol === 'http:' && parsed.host === authority && parsed.pathname === '/';
  } catch {
    return false;
  }
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > BODY_LIMIT) return TOO_LARGE;
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
}

export function validateVoicePayload(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const keys = Object.keys(input);
  if (keys.some(k => k !== 'text' && k !== 'voice' && k !== 'style')) return null;
  const text = typeof input.text === 'string' ? input.text.replace(/\s+/g, ' ').trim() : '';
  if (!text || text.length > MAX_TEXT_CHARS) return null;
  const voice = typeof input.voice === 'string' && ALLOWED_GEMINI_VOICES.has(input.voice) ? input.voice : 'Aoede';
  const style = typeof input.style === 'string'
    ? input.style.replace(/\s+/g, ' ').trim().slice(0, MAX_STYLE_CHARS)
    : '';
  return { text, voice, style };
}

async function parseVoiceRequest(request, response) {
  if (request.method !== 'POST') {
    respondJson(response, 405, { error: 'Gunakan POST untuk meminta suara karakter.' }, { Allow: 'POST' });
    return null;
  }
  if (!hasLocalOrigin(request)) {
    respondJson(response, 403, { error: 'Buka fitur suara dari dashboard Sapa Asia.' });
    return null;
  }
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    respondJson(response, 415, { error: 'Permintaan suara harus berformat JSON.' });
    return null;
  }
  if (Number(request.headers['content-length'] ?? 0) > BODY_LIMIT) {
    respondJson(response, 413, { error: 'Teks suara terlalu panjang.' }, { Connection: 'close' });
    return null;
  }
  try {
    const input = await readJsonBody(request);
    if (input === TOO_LARGE) {
      respondJson(response, 413, { error: 'Teks suara terlalu panjang.' }, { Connection: 'close' });
      return null;
    }
    const payload = validateVoicePayload(input);
    if (!payload) {
      respondJson(response, 400, { error: 'Teks atau pilihan suara karakter tidak valid.' });
      return null;
    }
    return payload;
  } catch {
    respondJson(response, 400, { error: 'Format JSON permintaan suara tidak valid.' });
    return null;
  }
}

async function requestGeminiAudio({ apiKey, model, payload, signal, fetchFn, apiBase }) {
  const promptText = payload.style
    ? `${payload.style}: ${payload.text}`
    : `Ucapkan secara alami dalam bahasa Indonesia: ${payload.text}`;
  const endpoint = `${apiBase}/${encodeURIComponent(model)}:generateContent`;
  const upstream = await fetchFn(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    redirect: 'error',
    signal,
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: payload.voice },
          },
        },
      },
    }),
  });
  if (!upstream.ok) {
    await upstream.body?.cancel();
    return { ok: false, status: upstream.status };
  }
  const data = await upstream.json();
  const parts = data?.candidates?.[0]?.content?.parts;
  const audioPart = Array.isArray(parts) ? parts.find(p => p?.inlineData?.data) : null;
  if (!audioPart?.inlineData?.data) {
    return { ok: false, status: 502 };
  }
  const raw = Buffer.from(audioPart.inlineData.data, 'base64');
  const mime = String(audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000');
  if (/^audio\/(wav|x-wav|mpeg|mp3|ogg|webm)/i.test(mime)) {
    return { ok: true, buffer: raw, contentType: mime.split(';')[0] };
  }
  const wav = pcm16ToWav(raw, parseSampleRate(mime), 1);
  return { ok: true, buffer: wav, contentType: 'audio/wav' };
}

export function createGeminiVoiceHandler({
  apiKey = '',
  model = DEFAULT_GEMINI_MODEL,
  apiBase = GEMINI_API_BASE,
  fetchFn = fetch,
} = {}) {
  const key = String(apiKey || '').trim();
  const primaryModel = String(model || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  const cache = new Map();
  let submissions = [];
  let inFlight = 0;

  function cacheSet(cacheKey, entry) {
    if (cache.has(cacheKey)) cache.delete(cacheKey);
    cache.set(cacheKey, entry);
    if (cache.size > CACHE_MAX) {
      const oldest = cache.keys().next().value;
      if (oldest) cache.delete(oldest);
    }
  }

  return async function geminiVoice(request, response) {
    const payload = await parseVoiceRequest(request, response);
    if (!payload) return;

    if (!key) {
      respondJson(response, 503, {
        fallback: true,
        reason: 'missing_key',
        error: 'GEMINI_API_KEY belum diisi di .env. Memakai suara browser sementara.',
      });
      return;
    }

    const cacheKey = `${payload.voice}|${payload.style}|${payload.text}`;
    const cached = cache.get(cacheKey);
    if (cached) {
      respondAudio(response, cached.buffer, cached.contentType, {
        'X-Voice-Engine': 'gemini',
        'X-Voice-Cache': 'hit',
      });
      return;
    }

    const now = Date.now();
    submissions = submissions.filter(t => now - t < 60_000);
    if (submissions.length >= 24 || inFlight >= 3) {
      respondJson(response, 429, {
        fallback: true,
        reason: 'rate_limit',
        error: 'Suara Gemini sedang sibuk. Memakai suara browser sementara.',
      });
      return;
    }

    submissions.push(now);
    inFlight++;
    const timeout = AbortSignal.timeout(18_000);
    const disconnect = new AbortController();
    const cancelUpstream = () => disconnect.abort();
    const signal = AbortSignal.any([timeout, disconnect.signal]);
    response.once('close', cancelUpstream);

    try {
      let result = await requestGeminiAudio({ apiKey: key, model: primaryModel, payload, signal, fetchFn, apiBase });
      if (!result.ok && result.status === 404 && primaryModel !== FALLBACK_GEMINI_MODEL) {
        result = await requestGeminiAudio({ apiKey: key, model: FALLBACK_GEMINI_MODEL, payload, signal, fetchFn, apiBase });
      }
      if (!result.ok) {
        const status = result.status === 429 ? 429 : 502;
        respondJson(response, status, {
          fallback: true,
          reason: result.status === 429 ? 'quota' : 'upstream_error',
          error: 'Layanan suara Gemini belum tersedia. Memakai suara browser.',
        });
        return;
      }
      cacheSet(cacheKey, { buffer: result.buffer, contentType: result.contentType });
      respondAudio(response, result.buffer, result.contentType, {
        'X-Voice-Engine': 'gemini',
        'X-Voice-Cache': 'miss',
      });
    } catch {
      if (disconnect.signal.aborted) return;
      respondJson(response, timeout.aborted ? 504 : 502, {
        fallback: true,
        reason: timeout.aborted ? 'timeout' : 'network_error',
        error: 'Koneksi suara Gemini terputus. Memakai suara browser.',
      });
    } finally {
      response.off('close', cancelUpstream);
      inFlight--;
    }
  };
}
