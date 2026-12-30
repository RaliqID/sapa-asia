// Unified editorial Web Audio SFX & contextual CC0 BGM engine for Sapa Asia.
// Zero external deps; safely no-ops in Node/SSR and respects autoplay, mute, hidden tabs, and Pulau 3D audio.

const BGM_BASE = '/landing/media/minigame/music/';
const PENTATONIC_HZ = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];

export const CALM_FANTASY_PLAYLIST = Object.freeze([
  Object.freeze({ id: 'rising-moon', label: 'Rising Moon', artist: 'RandomMind', src: `${BGM_BASE}rising-moon.mp3`, gain: 1.0 }),
  Object.freeze({ id: 'a-new-town', label: 'A New Town', artist: 'cynicmusic', src: `${BGM_BASE}a-new-town.mp3`, gain: 1.0 }),
  Object.freeze({ id: 'town-theme', label: 'Town Theme', artist: 'cynicmusic', src: `${BGM_BASE}town-theme.mp3`, gain: 1.0 }),
  Object.freeze({ id: 'field-of-dreams', label: 'Field of Dreams', artist: 'pauliuw', src: `${BGM_BASE}field-of-dreams.mp3`, gain: 1.0 }),
]);

const DEFAULT_SCENE_TRACK = CALM_FANTASY_PLAYLIST[0];

// All dashboard non-minigame views share one continuous calm fantasy soundtrack so tab switches never cut or restart the music.
export const SCENE_MUSIC_MAP = Object.freeze({
  atlas: Object.freeze({
    pagi: DEFAULT_SCENE_TRACK,
    senja: DEFAULT_SCENE_TRACK,
    malam: DEFAULT_SCENE_TRACK,
  }),
  desk: DEFAULT_SCENE_TRACK,
  quest: DEFAULT_SCENE_TRACK,
  expedition: DEFAULT_SCENE_TRACK,
  calendar: DEFAULT_SCENE_TRACK,
  coach: DEFAULT_SCENE_TRACK,
  minigame: null, // Pulau Festival 3D runs its own dedicated mg-music.mjs soundtrack.
});

export function clampVolume(value, fallback = 0.5) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, num));
}

export function isSoundMutedForView(viewName) {
  return viewName === 'minigame';
}

export function resolveSceneMusicTrack(viewName, atlasSky = 'pagi') {
  const key = String(viewName || 'atlas');
  if (key === 'atlas') {
    const mood = atlasSky === 'malam' ? 'malam' : (atlasSky === 'senja' ? 'senja' : 'pagi');
    return SCENE_MUSIC_MAP.atlas[mood];
  }
  return Object.hasOwn(SCENE_MUSIC_MAP, key) ? SCENE_MUSIC_MAP[key] : null;
}

export function comboPitchFreq(combo = 1) {
  const idx = Math.max(0, Math.min(PENTATONIC_HZ.length - 1, Math.floor(Number(combo) || 1) - 1));
  return PENTATONIC_HZ[idx];
}

function getAudioCtor() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function pulseHaptic(ms = 10) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Vibration is optional and unsupported on desktop browsers.
  }
}

function createToneEmitter(ac, masterGain, scale) {
  return ({
    freq = 440,
    endFreq = freq,
    type = 'triangle',
    dur = 0.14,
    gain = 0.08,
    delay = 0,
    attack = 0.008,
  } = {}) => {
    const t0 = ac.currentTime + delay;
    const peak = Math.max(0.0002, gain * scale);
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, Math.max(900, Math.max(freq, endFreq) * 4.5)), t0);
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peak, t0 + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(filter).connect(amp).connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  };
}

function emitPaperNoise(ac, masterGain, scale, { dur = 0.09, freq = 1600, q = 1.6, gain = 0.038, delay = 0 } = {}) {
  const len = Math.max(128, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(freq, ac.currentTime + delay);
  band.Q.setValueAtTime(q, ac.currentTime + delay);
  const amp = ac.createGain();
  const t0 = ac.currentTime + delay;
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(Math.max(0.0002, gain * scale), t0 + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(band).connect(amp).connect(masterGain);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const SFX_RECIPES = {
  click(tone) {
    tone({ freq: 440, endFreq: 220, type: 'sine', dur: 0.048, gain: 0.088, attack: 0.004 });
  },
  tick(tone) {
    tone({ freq: 540, endFreq: 320, type: 'triangle', dur: 0.042, gain: 0.082, attack: 0.004 });
  },
  snap(tone, noise) {
    noise({ dur: 0.055, freq: 2100, q: 2.0, gain: 0.068 });
    tone({ freq: 392, endFreq: 523.25, type: 'triangle', dur: 0.085, gain: 0.1 });
  },
  dialTick(tone) {
    tone({ freq: 680, endFreq: 520, type: 'triangle', dur: 0.032, gain: 0.06, attack: 0.003 });
  },
  clink(tone) {
    tone({ freq: 1174.66, type: 'sine', dur: 0.16, gain: 0.095 });
    tone({ freq: 1760, type: 'sine', dur: 0.12, gain: 0.052, delay: 0.015 });
  },
  chimeSoft(tone) {
    tone({ freq: 440, type: 'sine', dur: 0.3, gain: 0.12 });
    tone({ freq: 587.33, type: 'triangle', dur: 0.36, gain: 0.1, delay: 0.07 });
  },
  tileAdd(tone) {
    tone({ freq: 349.23, endFreq: 523.25, type: 'triangle', dur: 0.072, gain: 0.11 });
  },
  tileRemove(tone) {
    tone({ freq: 440, endFreq: 262, type: 'sine', dur: 0.068, gain: 0.095 });
  },
  flip(tone, noise) {
    noise({ dur: 0.11, freq: 1450, q: 1.25, gain: 0.11 });
    tone({ freq: 280, endFreq: 420, type: 'sine', dur: 0.085, gain: 0.055, delay: 0.02 });
  },
  skyShift(tone) {
    tone({ freq: 293.66, endFreq: 440, type: 'sine', dur: 0.28, gain: 0.082, attack: 0.03 });
    tone({ freq: 587.33, type: 'sine', dur: 0.3, gain: 0.055, delay: 0.055, attack: 0.03 });
  },
  modalOpen(tone, noise) {
    noise({ dur: 0.075, freq: 1850, q: 1.5, gain: 0.058 });
    tone({ freq: 369.99, endFreq: 493.88, type: 'sine', dur: 0.1, gain: 0.072 });
  },
  correct(tone, _noise, opts) {
    const base = comboPitchFreq(opts?.combo || 1);
    tone({ freq: base, type: 'triangle', dur: 0.16, gain: 0.175 });
    tone({ freq: base * 1.25, type: 'triangle', dur: 0.3, gain: 0.195, delay: 0.065 });
    tone({ freq: base * 2, type: 'sine', dur: 0.22, gain: 0.075, delay: 0.09 });
    if ((opts?.combo || 0) >= 3) {
      tone({ freq: base * 1.5, type: 'sine', dur: 0.38, gain: 0.14, delay: 0.13 });
    }
    pulseHaptic(12);
  },
  wrong(tone) {
    tone({ freq: 207.65, endFreq: 146.83, type: 'triangle', dur: 0.16, gain: 0.19 });
    tone({ freq: 155.56, endFreq: 110, type: 'sine', dur: 0.24, gain: 0.175, delay: 0.08 });
    pulseHaptic(22);
  },
  srsRate(tone, _noise, opts) {
    const q = Number(opts?.quality) || 3;
    if (q < 3) { SFX_RECIPES.wrong(tone); return; }
    if (q === 3) { tone({ freq: 369.99, type: 'triangle', dur: 0.18, gain: 0.13 }); return; }
    if (q === 4) { tone({ freq: 440, type: 'triangle', dur: 0.15, gain: 0.15 }); tone({ freq: 587.33, type: 'triangle', dur: 0.26, gain: 0.165, delay: 0.06 }); return; }
    [440, 587.33, 739.99].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.28, gain: 0.16, delay: i * 0.055 }));
  },
  stamp(tone, noise) {
    noise({ dur: 0.07, freq: 920, q: 1.0, gain: 0.15, delay: 0.015 });
    tone({ freq: 150, endFreq: 46, type: 'triangle', dur: 0.22, gain: 0.28, delay: 0.01 });
    tone({ freq: 587.33, type: 'sine', dur: 0.36, gain: 0.14, delay: 0.11 });
    tone({ freq: 880, type: 'sine', dur: 0.48, gain: 0.13, delay: 0.18 });
    pulseHaptic(26);
  },
  complete(tone) {
    [293.66, 369.99, 440, 587.33].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.36, gain: 0.165, delay: i * 0.075 }));
    tone({ freq: 880, type: 'sine', dur: 0.62, gain: 0.125, delay: 0.3 });
    pulseHaptic(22);
  },
  mastered(tone, noise) {
    noise({ dur: 0.075, freq: 880, q: 0.9, gain: 0.14, delay: 0.01 });
    tone({ freq: 146.83, endFreq: 48, type: 'triangle', dur: 0.24, gain: 0.27, delay: 0.005 });
    [293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => {
      tone({ freq: f, type: i < 4 ? 'triangle' : 'sine', dur: i >= 4 ? 0.66 : 0.38, gain: i >= 4 ? 0.135 : 0.165, delay: 0.11 + i * 0.068 });
    });
    tone({ freq: 1174.66, type: 'sine', dur: 0.72, gain: 0.105, delay: 0.5 });
    pulseHaptic(32);
  },
  cert(tone) {
    [392, 493.88, 587.33, 783.99].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.4, gain: 0.16, delay: i * 0.075 }));
    tone({ freq: 1174.66, type: 'sine', dur: 0.52, gain: 0.1, delay: 0.32 });
  },
  levelUp(tone) {
    [440, 554.37, 659.25, 880].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.42, gain: 0.175, delay: i * 0.08 }));
    tone({ freq: 1108.73, type: 'sine', dur: 0.62, gain: 0.115, delay: 0.32 });
    pulseHaptic(28);
  },
};

export function createSoundEngine() {
  const state = {
    sfxEnabled: true,
    sfxVolume: 0.65,
    bgmEnabled: false,
    bgmVolume: 0.34,
    viewName: 'atlas',
    atlasSky: 'pagi',
    ducked: false,
    trackIndex: 0,
    activeTrackId: null,
    activeTrackLabel: '',
    listeners: new Set(),
    lastPlayedAt: new Map(),
  };

  let sfxCtx = null;
  let sfxMaster = null;
  let bgmAudio = null;
  let fadeRaf = 0;
  let switchTimer = 0;
  let errorStreak = 0;
  let currentGain = 0;
  let visBound = false;

  const currentTrack = () => CALM_FANTASY_PLAYLIST[state.trackIndex % CALM_FANTASY_PLAYLIST.length];

  const notify = () => {
    const snap = getState();
    for (const fn of state.listeners) fn(snap);
  };

  function getState() {
    const mutedForView = isSoundMutedForView(state.viewName);
    const hasSceneTrack = Boolean(resolveSceneMusicTrack(state.viewName, state.atlasSky));
    const track = hasSceneTrack && !mutedForView ? currentTrack() : null;
    const active = Boolean(state.bgmEnabled && state.bgmVolume > 0.005 && track);
    return {
      sfxEnabled: state.sfxEnabled,
      sfxVolume: state.sfxVolume,
      bgmEnabled: state.bgmEnabled,
      bgmVolume: state.bgmVolume,
      viewName: state.viewName,
      atlasSky: state.atlasSky,
      ducked: state.ducked,
      bgmPlaying: active,
      trackId: track?.id || '',
      trackLabel: track?.label || '',
      trackIndex: state.trackIndex,
      trackCount: CALM_FANTASY_PLAYLIST.length,
    };
  }

  function ensureSfxContext() {
    if (!state.sfxEnabled || state.sfxVolume <= 0.005) return null;
    const Ctor = getAudioCtor();
    if (!Ctor) return null;
    if (!sfxCtx) {
      sfxCtx = new Ctor();
      sfxMaster = sfxCtx.createGain();
      sfxMaster.gain.value = 1.0;
      sfxMaster.connect(sfxCtx.destination);
    }
    if (sfxCtx.state === 'suspended') void sfxCtx.resume().catch(() => undefined);
    return sfxCtx;
  }

  function targetBgmVolume() {
    if (typeof document !== 'undefined' && document.hidden) return 0;
    if (!state.bgmEnabled || state.bgmVolume <= 0.005) return 0;
    if (!resolveSceneMusicTrack(state.viewName, state.atlasSky) || isSoundMutedForView(state.viewName)) return 0;
    const track = currentTrack();
    const duckFactor = state.ducked ? 0.22 : 1.0;
    return Math.min(1, state.bgmVolume * track.gain * duckFactor);
  }

  function animateBgmVolume(durationMs = 520, overrideGoal = null) {
    if (typeof window === 'undefined' || !bgmAudio) return;
    if (fadeRaf) { window.cancelAnimationFrame(fadeRaf); fadeRaf = 0; }
    const startVol = currentGain;
    const goalVol = overrideGoal === null ? targetBgmVolume() : Math.max(0, Math.min(1, overrideGoal));
    if (Math.abs(goalVol - startVol) < 0.002) {
      currentGain = goalVol;
      bgmAudio.volume = goalVol;
      if (goalVol <= 0.001 && !bgmAudio.paused) bgmAudio.pause();
      return;
    }
    const startTime = performance.now();
    const step = now => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - (1 - t) ** 2;
      currentGain = startVol + (goalVol - startVol) * eased;
      if (bgmAudio) bgmAudio.volume = Math.max(0, Math.min(1, currentGain));
      if (t < 1) fadeRaf = window.requestAnimationFrame(step);
      else {
        fadeRaf = 0;
        if (goalVol <= 0.001 && bgmAudio && !bgmAudio.paused) bgmAudio.pause();
      }
    };
    fadeRaf = window.requestAnimationFrame(step);
  }

  function ensureBgmAudio() {
    if (bgmAudio) return bgmAudio;
    const el = new Audio();
    el.loop = false;
    el.preload = 'none';
    el.volume = 0;
    el.addEventListener('ended', () => {
      stepTrack(1, { fade: false });
    });
    el.addEventListener('playing', () => { errorStreak = 0; });
    el.addEventListener('error', () => {
      errorStreak += 1;
      if (errorStreak >= CALM_FANTASY_PLAYLIST.length) return;
      stepTrack(1, { fade: false });
    });
    bgmAudio = el;
    return el;
  }

  function loadAndPlayActive({ fromGesture = false } = {}) {
    if (typeof Audio === 'undefined' || typeof document === 'undefined') return;
    const el = ensureBgmAudio();
    const track = currentTrack();
    if (state.activeTrackId !== track.id) {
      state.activeTrackId = track.id;
      state.activeTrackLabel = track.label;
      el.src = track.src;
      el.load();
    }
    if (el.paused) {
      const played = el.play();
      if (played && typeof played.then === 'function') {
        played.then(() => animateBgmVolume(fromGesture ? 560 : 850)).catch(() => {
          // Browser blocked autoplay before user gesture; keep state honest without console spam.
        });
      }
    } else {
      animateBgmVolume(state.ducked ? 220 : 520);
    }
  }

  function canPlayBgmNow() {
    return Boolean(
      typeof Audio !== 'undefined'
      && typeof document !== 'undefined'
      && state.bgmEnabled
      && state.bgmVolume > 0.005
      && resolveSceneMusicTrack(state.viewName, state.atlasSky)
      && !isSoundMutedForView(state.viewName)
      && !document.hidden,
    );
  }

  function syncBgm({ fromGesture = false } = {}) {
    if (typeof Audio === 'undefined' || typeof document === 'undefined') return;
    if (!visBound) {
      visBound = true;
      document.addEventListener('visibilitychange', () => animateBgmVolume(320));
    }
    if (!canPlayBgmNow()) {
      if (switchTimer) { clearTimeout(switchTimer); switchTimer = 0; }
      if (bgmAudio) animateBgmVolume(480);
      return;
    }
    loadAndPlayActive({ fromGesture });
  }

  function stepTrack(dir = 1, { fade = true } = {}) {
    const len = CALM_FANTASY_PLAYLIST.length;
    if (len < 1) return state.trackIndex;
    state.trackIndex = (state.trackIndex + dir + len) % len;
    const next = currentTrack();
    state.activeTrackId = null;
    state.activeTrackLabel = next.label;
    if (switchTimer) { clearTimeout(switchTimer); switchTimer = 0; }
    if (canPlayBgmNow()) {
      if (fade && bgmAudio && !bgmAudio.paused) {
        animateBgmVolume(260, 0);
        switchTimer = setTimeout(() => {
          switchTimer = 0;
          if (canPlayBgmNow()) loadAndPlayActive({ fromGesture: true });
        }, 280);
      } else {
        loadAndPlayActive({ fromGesture: true });
      }
    }
    notify();
    return state.trackIndex;
  }

  function playSfx(name, opts = {}) {
    const recipe = SFX_RECIPES[name];
    if (!recipe) return false;
    const minGap = name === 'click' || name === 'tick' || name === 'dialTick' ? 45 : 24;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prevMs = state.lastPlayedAt.get(name) ?? 0;
    if (nowMs - prevMs < minGap) return false;
    state.lastPlayedAt.set(name, nowMs);
    const ac = ensureSfxContext();
    if (!ac || !sfxMaster) return false;
    try {
      const tone = createToneEmitter(ac, sfxMaster, state.sfxVolume);
      const noise = cfg => emitPaperNoise(ac, sfxMaster, state.sfxVolume, cfg);
      recipe(tone, noise, opts);
      return true;
    } catch {
      return false;
    }
  }

  function configure(next = {}) {
    if (typeof next.sfxEnabled === 'boolean') state.sfxEnabled = next.sfxEnabled;
    if (next.sfxVolume !== undefined) state.sfxVolume = clampVolume(next.sfxVolume, 0.55);
    if (typeof next.bgmEnabled === 'boolean') state.bgmEnabled = next.bgmEnabled;
    if (next.bgmVolume !== undefined) state.bgmVolume = clampVolume(next.bgmVolume, 0.34);
    syncBgm();
    notify();
  }

  function setScene(viewName, opts = {}) {
    const prevView = state.viewName;
    if (viewName) state.viewName = String(viewName);
    if (opts.atlasSky) state.atlasSky = String(opts.atlasSky);
    // Avoid restarting or swapping music on intra-dashboard tab or sky mood changes.
    if (isSoundMutedForView(prevView) !== isSoundMutedForView(state.viewName) || !bgmAudio || bgmAudio.paused) {
      syncBgm();
    }
    notify();
  }

  function setBgmEnabled(enabled, opts = {}) {
    state.bgmEnabled = Boolean(enabled);
    syncBgm(opts);
    notify();
  }

  function setDucking(ducked) {
    const next = Boolean(ducked);
    if (state.ducked === next) return;
    state.ducked = next;
    animateBgmVolume(next ? 180 : 420);
  }

  function onChange(listener) {
    if (typeof listener !== 'function') return () => {};
    state.listeners.add(listener);
    listener(getState());
    return () => state.listeners.delete(listener);
  }

  function dispose() {
    if (switchTimer) { clearTimeout(switchTimer); switchTimer = 0; }
    if (typeof window !== 'undefined' && fadeRaf) {
      window.cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
    if (bgmAudio) {
      try { bgmAudio.pause(); bgmAudio.src = ''; } catch { /* ignore teardown */ }
      bgmAudio = null;
    }
    if (sfxCtx) {
      void sfxCtx.close().catch(() => undefined);
      sfxCtx = null;
      sfxMaster = null;
    }
    state.listeners.clear();
  }

  return {
    playSfx,
    configure,
    setScene,
    setBgmEnabled,
    setDucking,
    nextTrack: () => stepTrack(1),
    prevTrack: () => stepTrack(-1),
    getState,
    onChange,
    dispose,
  };
}

export const soundEngine = createSoundEngine();
