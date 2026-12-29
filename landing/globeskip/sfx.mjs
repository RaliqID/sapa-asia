const STORAGE_KEY = 'globeskip:sfx:v1';
const SFX_URL = '/landing/globeskip/sfx/globeskip-sfx-v2.mp3';

const CUES = {
  'ui-tick': { offset: 0.1159, duration: 0.0615 },
  'land-tap': { offset: 0.3276, duration: 0.1633 },
  'hop-launch': { offset: 0.7148, duration: 0.137 },
  'hop-closer': { offset: 1.0153, duration: 0.5725 },
  'hop-closer-target': { offset: 1.7477, duration: 0.5318 },
  'hop-further': { offset: 2.4337, duration: 0.2582 },
  'soft-miss': { offset: 2.8426, duration: 0.2676 },
  hint: { offset: 3.2787, duration: 0.3762 },
  'flash-tick': { offset: 3.8074, duration: 0.3045 },
  victory: { offset: 4.2805, duration: 0.9589 },
  'hunt-solved': { offset: 5.3905, duration: 0.6099 },
  'hunt-near': { offset: 6.1507, duration: 0.6089 },
  'city-bullseye': { offset: 6.9096, duration: 0.9584 },
  'city-close': { offset: 8.0422, duration: 0.8273 },
  'city-mid': { offset: 9.0199, duration: 0.6355 },
  'outline-bullseye': { offset: 9.8082, duration: 0.6266 },
  'outline-found': { offset: 10.6006, duration: 0.4358 },
  'outline-warm': { offset: 11.2022, duration: 0.117 },
  'ladder-climb': { offset: 11.4805, duration: 0.6032 },
  'ladder-fail': { offset: 12.2342, duration: 0.5762 },
};

let enabled = true;
let hydrated = false;
let audioCtx = null;
let rawArrayBuf = null;
let fetchPromise = null;
let decodedBuf = null;
let decodePromise = null;
const listeners = new Set();

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === '0' || raw === 'false') enabled = false;
    else if (raw === '1' || raw === 'true') enabled = true;
  } catch {}
}

function notify() {
  for (const fn of listeners) fn(enabled);
}

export function isSfxEnabled() {
  hydrate();
  return enabled;
}

export function setSfxEnabled(next) {
  hydrate();
  enabled = Boolean(next);
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch {}
  notify();
}

export function toggleSfx() {
  const next = !isSfxEnabled();
  setSfxEnabled(next);
  if (next) playTick();
  return next;
}

export function subscribeSfx(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function ensureContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    audioCtx = new Ctx();
  } catch {
    return null;
  }
  return audioCtx;
}

function loadRawAudio() {
  if (rawArrayBuf) return Promise.resolve(rawArrayBuf);
  if (fetchPromise) return fetchPromise;
  fetchPromise = fetch(SFX_URL, { cache: 'force-cache' })
    .then(async (res) => {
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      rawArrayBuf = buf;
      return buf;
    })
    .catch(() => null)
    .finally(() => {
      fetchPromise = null;
    });
  return fetchPromise;
}

function loadDecodedAudio(ctx) {
  if (decodedBuf) return Promise.resolve(decodedBuf);
  if (decodePromise) return decodePromise;
  decodePromise = loadRawAudio()
    .then((buf) => (buf ? ctx.decodeAudioData(buf.slice(0)) : null))
    .then((dec) => {
      if (dec) decodedBuf = dec;
      return dec;
    })
    .catch(() => null)
    .finally(() => {
      decodePromise = null;
    });
  return decodePromise;
}

export function playCue(cueName, volume = 0.72) {
  if (!isSfxEnabled()) return;
  const cue = CUES[cueName];
  if (!cue) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  loadDecodedAudio(ctx).then((buf) => {
    if (!buf || !isSfxEnabled()) return;
    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      gain.gain.value = Math.max(0.05, Math.min(1, volume));
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, cue.offset, cue.duration);
    } catch {}
  });
}

export const playTick = () => playCue('ui-tick', 0.45);
export const playLandTap = () => playCue('land-tap', 0.55);
export const playHopLaunch = () => playCue('hop-launch', 0.65);
export const playHopThermal = (intensity = 3, inTarget = false) =>
  playCue(inTarget || intensity >= 4 ? 'hop-closer-target' : 'hop-closer', 0.7);
export const playHopFurther = () => playCue('hop-further', 0.6);
export const playSoftMiss = () => playCue('soft-miss', 0.6);
export const playHint = () => playCue('hint', 0.65);
export const playFlashTick = () => playCue('flash-tick', 0.5);
export const playVictory = () => playCue('victory', 0.8);
export const playHuntSolved = () => playCue('hunt-solved', 0.78);
export const playHuntNear = () => playCue('hunt-near', 0.65);
export const playCityResult = (distanceKm) => {
  if (distanceKm <= 100) playCue('city-bullseye', 0.8);
  else if (distanceKm <= 400) playCue('city-close', 0.72);
  else if (distanceKm <= 1500) playCue('city-mid', 0.65);
  else playCue('soft-miss', 0.55);
};
export const playOutlineSolved = (firstTry = false) =>
  playCue(firstTry ? 'outline-bullseye' : 'outline-found', 0.75);
export const playOutlineWarm = () => playCue('outline-warm', 0.55);
export const playLadderClimb = () => playCue('ladder-climb', 0.72);
export const playLadderFail = () => playCue('ladder-fail', 0.72);

// Semantic aliases used across minigame views
export const playCompassHint = playHint;
export const playFailure = playLadderFail;
export const playHop = playHopLaunch;
export const playOutOfRange = playSoftMiss;
export const playPinDrop = playLandTap;
export const playThermalStep = (intensity = 3, inTarget = false) => playHopThermal(intensity, inTarget);
export const playWrong = playHopFurther;
