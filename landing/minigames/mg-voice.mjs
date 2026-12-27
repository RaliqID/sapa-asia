export const CHARACTER_VOICES = {
  'npc-nara': {
    label: 'Nara · Pemandu',
    voice: 'Aoede',
    style: 'Ucapkan dengan nada hangat, ceria, dan bersahabat dalam bahasa Indonesia',
    pitch: 1.08,
    rate: 1.0,
  },
  'npc-witness-0': {
    label: 'Pedagang Rempah',
    voice: 'Puck',
    style: 'Ucapkan dengan nada ramah dan bersemangat seperti pedagang bazar dalam bahasa Indonesia',
    pitch: 1.0,
    rate: 1.04,
  },
  'npc-witness-1': {
    label: 'Nakhoda Dermaga',
    voice: 'Charon',
    style: 'Ucapkan dengan suara berat, tenang, dan berwibawa seperti nakhoda kapal dalam bahasa Indonesia',
    pitch: 0.84,
    rate: 0.94,
  },
  'npc-witness-2': {
    label: 'Penjaga Gerbang Timur',
    voice: 'Kore',
    style: 'Ucapkan dengan nada jernih, sopan, dan ramah dalam bahasa Indonesia',
    pitch: 1.04,
    rate: 0.98,
  },
  'npc-witness-3': {
    label: 'Kurator Observatorium',
    voice: 'Orus',
    style: 'Ucapkan dengan nada tenang, bijak, dan jelas dalam bahasa Indonesia',
    pitch: 0.9,
    rate: 0.96,
  },
  'guest-male': {
    label: 'Tamu Kedai',
    voice: 'Fenrir',
    style: 'Ucapkan dengan ramah dan santai saat memesan makanan dalam bahasa Indonesia',
    pitch: 0.9,
    rate: 1.0,
  },
  'guest-female': {
    label: 'Tamu Kedai',
    voice: 'Leda',
    style: 'Ucapkan dengan lembut dan ramah saat memesan makanan dalam bahasa Indonesia',
    pitch: 1.08,
    rate: 0.98,
  },
  shopkeeper: {
    label: 'Penjaga Kios',
    voice: 'Zephyr',
    style: 'Ucapkan dengan ramah dan antusias seperti penjaga kios suvenir dalam bahasa Indonesia',
    pitch: 1.04,
    rate: 1.02,
  },
};

function bakedClipUrl(clipId) {
  if (!clipId || !/^[a-zA-Z0-9_-]+$/.test(clipId)) return '';
  return new URL(`../media/minigame/voices/${clipId}.mp3`, import.meta.url).href;
}

export function createNpcVoiceEngine({ onStateChange, onSpeakingChange } = {}) {
  const urlCache = new Map();
  let enabled = true;
  let audioEl = null;
  let activeAbort = null;
  let reqSeq = 0;
  let state = {
    status: 'idle',
    engine: 'ai-baked',
    speaker: '',
    voiceName: 'Suara AI',
    note: '',
  };

  function emit(patch) {
    state = { ...state, ...patch };
    onStateChange?.(state);
    onSpeakingChange?.(state.status === 'speaking');
  }

  function stop() {
    reqSeq += 1;
    if (activeAbort) {
      activeAbort.abort();
      activeAbort = null;
    }
    if (audioEl) {
      audioEl.pause();
      audioEl.onended = null;
      audioEl.onerror = null;
      audioEl.removeAttribute('src');
      audioEl.load();
      audioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speechSynthesis cancellation failure in restricted environments.
      }
    }
    if (state.status !== 'idle') {
      emit({ status: 'idle' });
    }
  }

  function speakBrowserFallback(text, profile, seq, note) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      emit({ status: 'idle', engine: 'browser', note: note || 'Browser tidak mendukung suara.' });
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'id-ID';
      utt.rate = profile.rate || 1.0;
      utt.pitch = profile.pitch || 1.0;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const idVoice = voices.find(v => /^id/i.test(v.lang)) || voices.find(v => /^ms/i.test(v.lang));
      if (idVoice) utt.voice = idVoice;
      utt.onstart = () => {
        if (seq !== reqSeq) return;
        emit({ status: 'speaking', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note });
      };
      utt.onend = () => {
        if (seq !== reqSeq) return;
        emit({ status: 'idle', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note });
      };
      utt.onerror = () => {
        if (seq !== reqSeq) return;
        emit({ status: 'idle', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note });
      };
      emit({ status: 'speaking', engine: 'browser', speaker: profile.label, voiceName: profile.voice, note });
      window.speechSynthesis.speak(utt);
    } catch {
      emit({ status: 'idle', engine: 'browser', note: note || 'Gagal memutar suara.' });
    }
  }

  function playAudioSource(src, profile, engine, seq, onFailure = null) {
    if (seq !== reqSeq) return;
    const el = new Audio(src);
    el.volume = 0.96;
    audioEl = el;
    el.onended = () => {
      if (seq !== reqSeq) return;
      audioEl = null;
      emit({ status: 'idle', engine, speaker: profile.label, voiceName: profile.voice, note: '' });
    };
    el.onerror = () => {
      if (seq !== reqSeq) return;
      audioEl = null;
      if (onFailure) onFailure();
      else emit({ status: 'idle', engine, speaker: profile.label, voiceName: profile.voice, note: 'Audio belum bisa diputar.' });
    };
    emit({ status: 'speaking', engine, speaker: profile.label, voiceName: profile.voice, note: '' });
    void el.play().catch(() => {
      if (seq !== reqSeq) return;
      audioEl = null;
      emit({ status: 'idle', engine, speaker: profile.label, voiceName: profile.voice, note: 'Klik tombol Dengar untuk memutar suara.' });
    });
  }

  async function speakCharacter(roleKey, rawText, { clipId = '', force = false } = {}) {
    const text = String(rawText || '').replace(/\s+/g, ' ').trim().slice(0, 320);
    if (!text && !clipId) return;
    if (!enabled && !force) return;

    const profile = CHARACTER_VOICES[roleKey] || CHARACTER_VOICES['npc-nara'];
    stop();
    const seq = reqSeq;

    // 1. Instant baked-in Neural Indonesian AI voice clip (offline & zero API key)
    const clipSrc = bakedClipUrl(clipId);
    if (clipSrc) {
      playAudioSource(clipSrc, profile, 'ai-baked', seq, () => {
        if (seq === reqSeq && text) speakBrowserFallback(text, profile, seq, '');
      });
      return;
    }

    // 2. Cached Gemini AI voice clip (for dynamic text)
    const cacheKey = `${profile.voice}|${text}`;
    const cachedUrl = urlCache.get(cacheKey);
    if (cachedUrl) {
      playAudioSource(cachedUrl, profile, 'gemini', seq);
      return;
    }

    emit({ status: 'loading', engine: 'gemini', speaker: profile.label, voiceName: profile.voice, note: '' });
    const abort = new AbortController();
    activeAbort = abort;

    try {
      const response = await fetch('/api/gemini-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, voice: profile.voice, style: profile.style }),
        signal: abort.signal,
      });
      if (seq !== reqSeq) return;

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && /^audio\//i.test(contentType)) {
        const blob = await response.blob();
        if (seq !== reqSeq) return;
        const url = URL.createObjectURL(blob);
        urlCache.set(cacheKey, url);
        playAudioSource(url, profile, 'gemini', seq);
        return;
      }
      speakBrowserFallback(text, profile, seq, '');
    } catch (error) {
      if (seq !== reqSeq || error?.name === 'AbortError') return;
      speakBrowserFallback(text, profile, seq, '');
    } finally {
      if (activeAbort === abort) activeAbort = null;
    }
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    if (!enabled) stop();
  }

  function dispose() {
    stop();
    for (const url of urlCache.values()) {
      URL.revokeObjectURL(url);
    }
    urlCache.clear();
  }

  return {
    speakCharacter,
    stop,
    setEnabled,
    isEnabled: () => enabled,
    getState: () => state,
    dispose,
  };
}
