import { getLocale, translateString } from '../i18n.mjs';

const spec = (label, voice, style, pitch, rate) => ({ label, voice, style, pitch, rate });

export const CHARACTER_VOICES = {
  'npc-nara': spec('Nara · Pemandu', 'Aoede', 'Ucapkan dengan nada hangat, ceria, dan bersahabat dalam bahasa Indonesia', 1.08, 1.0),
  'npc-witness-0': spec('Pedagang Rempah', 'Puck', 'Ucapkan dengan nada ramah dan bersemangat seperti pedagang bazar dalam bahasa Indonesia', 1.0, 1.04),
  'npc-witness-1': spec('Nakhoda Dermaga', 'Charon', 'Ucapkan dengan suara berat, tenang, dan berwibawa seperti nakhoda kapal dalam bahasa Indonesia', 0.84, 0.94),
  'npc-witness-2': spec('Penjaga Gerbang Timur', 'Kore', 'Ucapkan dengan nada jernih, sopan, dan ramah dalam bahasa Indonesia', 1.04, 0.98),
  'npc-witness-3': spec('Kurator Observatorium', 'Orus', 'Ucapkan dengan nada tenang, bijak, dan jelas dalam bahasa Indonesia', 0.9, 0.96),
  'guest-male': spec('Tamu Kedai', 'Fenrir', 'Ucapkan dengan ramah dan santai saat memesan makanan dalam bahasa Indonesia', 0.9, 1.0),
  'guest-female': spec('Tamu Kedai', 'Leda', 'Ucapkan dengan lembut dan ramah saat memesan makanan dalam bahasa Indonesia', 1.08, 0.98),
  shopkeeper: spec('Penjaga Kios', 'Zephyr', 'Ucapkan dengan ramah dan antusias seperti penjaga kios suvenir dalam bahasa Indonesia', 1.04, 1.02),
};

let capsVoicePromise = null;

function checkGeminiVoiceCap() {
  if (!capsVoicePromise) {
    capsVoicePromise = fetch('/api/capabilities')
      .then(r => (r.ok ? r.json() : null))
      .then(d => Boolean(d?.geminiVoice))
      .catch(() => false);
  }
  return capsVoicePromise;
}

const BAKED_VOICE_CLIPS = new Set([
  'kitchen-IDN-done', 'kitchen-IDN-req', 'kitchen-JPN-done', 'kitchen-JPN-req',
  'kitchen-KOR-done', 'kitchen-KOR-req', 'kitchen-SAU-done', 'kitchen-SAU-req',
  'kitchen-THA-done', 'kitchen-THA-req', 'kitchen-VNM-done', 'kitchen-VNM-req',
  'nara-deduction', 'nara-retry', 'nara-welcome', 'nara-win',
  'shop-CHN', 'shop-IDN', 'shop-IND', 'shop-JPN', 'shop-KOR', 'shop-MYS',
  'shop-SAU', 'shop-SGP', 'shop-THA', 'shop-TUR', 'shop-UZB', 'shop-VNM', 'shop-paid',
  'witness-0-intro', 'witness-0-polite', 'witness-0-rude',
  'witness-1-intro', 'witness-1-polite', 'witness-1-rude',
  'witness-2-intro', 'witness-2-polite', 'witness-2-rude',
  'witness-3-intro', 'witness-3-polite', 'witness-3-rude',
]);

export function hasBakedVoiceClip(clipId) {
  return Boolean(clipId && BAKED_VOICE_CLIPS.has(clipId));
}

function bakedClipUrl(clipId) {
  if (!hasBakedVoiceClip(clipId) || !/^[a-zA-Z0-9_-]+$/.test(clipId)) return '';
  return new URL(`../media/minigame/voices/${clipId}.mp3`, import.meta.url).href;
}

function runBrowserSpeech({ text, profile, note, emit, isStale, locale = 'id' }) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    emit({ status: 'idle', engine: 'browser', note: note || (locale === 'en' ? 'Browser speech not supported.' : 'Browser tidak mendukung suara.') });
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.lang = locale === 'en' ? 'en-US' : 'id-ID';
    utt.rate = profile.rate || 1.0;
    utt.pitch = profile.pitch || 1.0;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const matchedVoice = locale === 'en'
      ? (voices.find(v => /^en-US/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)))
      : (voices.find(v => /^id/i.test(v.lang)) || voices.find(v => /^ms/i.test(v.lang)));
    if (matchedVoice) utt.voice = matchedVoice;
    utt.onstart = () => { if (!isStale()) emit({ status: 'speaking', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note }); };
    utt.onend = () => { if (!isStale()) emit({ status: 'idle', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note }); };
    utt.onerror = () => { if (!isStale()) emit({ status: 'idle', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note }); };
    emit({ status: 'speaking', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note });
    window.speechSynthesis.speak(utt);
  } catch {
    emit({ status: 'idle', engine: 'browser', note: note || (locale === 'en' ? 'Could not play voice.' : 'Gagal memutar suara.') });
  }
}

function bindEngineAudioElement(src, profile, engine, seq, ctx, onFailure = null) {
  if (seq !== ctx.getSeq()) return;
  const el = new Audio(src);
  el.volume = 0.96;
  ctx.setAudioEl(el);
  el.onended = () => {
    if (seq !== ctx.getSeq()) return;
    ctx.setAudioEl(null);
    ctx.emit({ status: 'idle', engine, speaker: profile.label, voiceName: profile.voice, note: '' });
  };
  el.onerror = () => {
    if (seq !== ctx.getSeq()) return;
    ctx.setAudioEl(null);
    if (onFailure) onFailure();
    else ctx.emit({ status: 'idle', engine, speaker: profile.label, voiceName: profile.voice, note: 'Audio belum bisa diputar.' });
  };
  ctx.emit({ status: 'speaking', engine, speaker: profile.label, voiceName: profile.voice, note: '' });
  void el.play().catch(() => {
    if (seq !== ctx.getSeq()) return;
    ctx.setAudioEl(null);
    ctx.emit({ status: 'idle', engine, speaker: profile.label, voiceName: profile.voice, note: 'Klik tombol Dengar untuk memutar suara.' });
  });
}

async function fetchOrFallbackGeminiClip({ text, profile, seq, cacheKey, ctx, locale = 'id' }) {
  const canGemini = await checkGeminiVoiceCap();
  if (seq !== ctx.getSeq()) return;
  if (!canGemini) {
    runBrowserSpeech({ text, profile, note: '', emit: ctx.emit, isStale: () => seq !== ctx.getSeq(), locale });
    return;
  }
  const abort = new AbortController();
  ctx.setAbort(abort);
  try {
    const style = locale === 'en'
      ? 'Speak warmly and clearly in natural English as a friendly Asian festival guide.'
      : profile.style;
    const res = await fetch('/api/gemini-voice', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice: profile.voice, style }), signal: abort.signal,
    });
    if (seq !== ctx.getSeq()) return;
    if (res.ok && /^audio\//i.test(res.headers.get('content-type') || '')) {
      const url = URL.createObjectURL(await res.blob());
      if (seq !== ctx.getSeq()) return;
      ctx.urlCache.set(cacheKey, url);
      bindEngineAudioElement(url, profile, 'gemini', seq, ctx);
      return;
    }
    runBrowserSpeech({ text, profile, note: '', emit: ctx.emit, isStale: () => seq !== ctx.getSeq(), locale });
  } catch (error) {
    if (seq !== ctx.getSeq() || error?.name === 'AbortError') return;
    runBrowserSpeech({ text, profile, note: '', emit: ctx.emit, isStale: () => seq !== ctx.getSeq(), locale });
  } finally {
    ctx.clearAbort(abort);
  }
}

export function createNpcVoiceEngine({ onStateChange, onSpeakingChange } = {}) {
  const urlCache = new Map();
  let enabled = true;
  let audioEl = null;
  let activeAbort = null;
  let reqSeq = 0;
  let state = { status: 'idle', engine: 'ai-baked', speaker: '', voiceName: 'Suara AI', note: '' };

  const emit = patch => { state = { ...state, ...patch }; onStateChange?.(state); onSpeakingChange?.(state.status === 'speaking'); };
  const ctx = {
    urlCache,
    emit,
    getSeq: () => reqSeq,
    setAudioEl: el => { audioEl = el; },
    setAbort: ab => { activeAbort = ab; },
    clearAbort: ab => { if (activeAbort === ab) activeAbort = null; },
  };

  function stop() {
    reqSeq += 1;
    if (activeAbort) { activeAbort.abort(); activeAbort = null; }
    if (audioEl) { audioEl.pause(); audioEl.onended = null; audioEl.onerror = null; audioEl.removeAttribute('src'); audioEl.load(); audioEl = null; }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
    }
    if (state.status !== 'idle') emit({ status: 'idle' });
  }

  async function speakCharacter(roleKey, rawText, { clipId = '', force = false, locale = getLocale() } = {}) {
    const loc = locale === 'en' ? 'en' : 'id';
    const rawClean = String(rawText || '').replace(/\s+/g, ' ').trim();
    const text = (loc === 'en' ? translateString(rawClean, 'en') : rawClean).slice(0, 320);
    if ((!text && !clipId) || (!enabled && !force)) return;
    const profile = CHARACTER_VOICES[roleKey] || CHARACTER_VOICES['npc-nara'];
    stop();
    const seq = reqSeq;
    const clipSrc = loc === 'id' ? bakedClipUrl(clipId) : '';
    if (clipSrc) {
      bindEngineAudioElement(clipSrc, profile, 'ai-baked', seq, ctx, () => {
        if (seq === reqSeq && text) runBrowserSpeech({ text, profile, note: '', emit, isStale: () => seq !== ctx.getSeq(), locale: loc });
      });
      return;
    }
    const cacheKey = `${loc}|${profile.voice}|${text}`;
    const cachedUrl = urlCache.get(cacheKey);
    if (cachedUrl) { bindEngineAudioElement(cachedUrl, profile, 'gemini', seq, ctx); return; }
    emit({ status: 'loading', engine: 'gemini', speaker: profile.label, voiceName: profile.voice, note: '' });
    await fetchOrFallbackGeminiClip({ text, profile, seq, cacheKey, ctx, locale: loc });
  }

  return {
    speakCharacter,
    stop,
    setEnabled(flag) { enabled = Boolean(flag); if (!enabled) stop(); },
    isEnabled: () => enabled,
    getState: () => state,
    dispose() { stop(); for (const url of urlCache.values()) URL.revokeObjectURL(url); urlCache.clear(); },
  };
}
