import { SOUNDTRACK } from './data.mjs';

function clampVolume(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

export class SushiAudio {
  constructor(settings = {}) {
    this.settings = {
      master: clampVolume(settings.master ?? 0.8),
      music: clampVolume(settings.music ?? 0.55),
      sfx: clampVolume(settings.sfx ?? 0.8),
      muted: Boolean(settings.muted),
    };
    this.ctx = null;
    this.bgm = null;
    this.bgmWanted = false;
    this.paused = false;
    this.destroyed = false;
  }

  ensureContext() {
    if (this.ctx || this.destroyed) return this.ctx;
    const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctx) return null;
    try {
      this.ctx = new Ctx();
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  updateSettings(settings = {}) {
    if (settings.master !== undefined) this.settings.master = clampVolume(settings.master);
    if (settings.music !== undefined) this.settings.music = clampVolume(settings.music);
    if (settings.sfx !== undefined) this.settings.sfx = clampVolume(settings.sfx);
    if (settings.muted !== undefined) this.settings.muted = Boolean(settings.muted);
    this.applyBgmVolume();
  }

  bgmGain() {
    if (this.settings.muted) return 0;
    const duck = this.paused ? 0.45 : 1;
    return this.settings.master * this.settings.music * 0.55 * duck;
  }

  applyBgmVolume() {
    if (!this.bgm) return;
    try {
      this.bgm.volume = Math.max(0, Math.min(1, this.bgmGain()));
    } catch {}
  }

  ensureBgm() {
    if (this.bgm || this.destroyed || typeof globalThis.Audio !== 'function') return this.bgm;
    try {
      const audio = new globalThis.Audio(SOUNDTRACK.url);
      audio.loop = true;
      audio.preload = 'auto';
      this.bgm = audio;
      this.applyBgmVolume();
    } catch {
      this.bgm = null;
    }
    return this.bgm;
  }

  startBgm() {
    this.bgmWanted = true;
    const audio = this.ensureBgm();
    if (!audio) return;
    this.applyBgmVolume();
    try {
      const promise = audio.play();
      if (promise && typeof promise.catch === 'function') promise.catch(() => {});
    } catch {}
  }

  unlock() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.bgmWanted && this.bgm?.paused) {
      this.startBgm();
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this.applyBgmVolume();
  }

  stopBgm() {
    this.bgmWanted = false;
    if (!this.bgm) return;
    try {
      this.bgm.pause();
      this.bgm.currentTime = 0;
    } catch {}
  }

  destroy() {
    this.destroyed = true;
    this.stopBgm();
    if (this.bgm) {
      try {
        this.bgm.src = '';
      } catch {}
      this.bgm = null;
    }
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {}
      this.ctx = null;
    }
  }

  tone(freq, duration, { type = 'sine', when = 0, vol = 0.25, slideTo = null } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  noise(duration, { when = 0, vol = 0.25, freq = 1200, filter = 'bandpass' } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const start = ctx.currentTime + when;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const biquad = ctx.createBiquadFilter();
    biquad.type = filter;
    biquad.frequency.setValueAtTime(freq, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(biquad);
    biquad.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  playSfx(name) {
    if (this.settings.muted || this.settings.master <= 0 || this.settings.sfx <= 0) return;
    const v = this.settings.master * this.settings.sfx * 0.42;
    if (ngSound(name, this, v)) return;
    this.tone(520, 0.05, { type: 'square', vol: v * 0.6 });
  }

  cue(name) {
    const v = this.settings.master * this.settings.sfx * 0.42;
    if (v <= 0) return;
    ngSound(name, this, v);
  }
}

function ngSound(name, audio, v) {
  switch (name) {
    case 'click':
      audio.tone(640, 0.05, { type: 'square', vol: v * 0.55, slideTo: 860 });
      return true;
    case 'customer':
    case 'order':
      audio.tone(523, 0.09, { type: 'triangle', vol: v * 0.8 });
      audio.tone(784, 0.12, { type: 'triangle', vol: v * 0.8, when: 0.08 });
      return true;
    case 'ingredient':
      audio.tone(320, 0.08, { type: 'sine', vol: v * 0.7, slideTo: 190 });
      audio.noise(0.04, { vol: v * 0.25, freq: 700 });
      return true;
    case 'rice':
    case 'roll':
      audio.noise(0.18, { vol: v * 0.5, freq: 950, filter: 'bandpass' });
      audio.tone(240, 0.1, { type: 'triangle', vol: v * 0.4, slideTo: 180 });
      return true;
    case 'cut':
      audio.noise(0.055, { vol: v * 0.6, freq: 2800, filter: 'highpass' });
      audio.tone(900, 0.04, { type: 'square', vol: v * 0.3, slideTo: 500 });
      return true;
    case 'serve':
      [523, 659, 784].forEach((f, i) => audio.tone(f, 0.18, { type: 'triangle', vol: v * 0.6, when: i * 0.06 }));
      return true;
    case 'correct':
    case 'unlock':
      [660, 880, 1100].forEach((f, i) => audio.tone(f, 0.12, { type: 'triangle', vol: v * 0.65, when: i * 0.055 }));
      return true;
    case 'wrong':
      audio.tone(190, 0.24, { type: 'sawtooth', vol: v * 0.45, slideTo: 105 });
      audio.tone(140, 0.22, { type: 'square', vol: v * 0.25, when: 0.04, slideTo: 90 });
      return true;
    case 'leave':
      audio.tone(440, 0.26, { type: 'triangle', vol: v * 0.65, slideTo: 220 });
      return true;
    case 'coin':
      audio.tone(1180, 0.06, { type: 'square', vol: v * 0.5 });
      audio.tone(1580, 0.1, { type: 'square', vol: v * 0.5, when: 0.055 });
      return true;
    case 'star':
      [880, 1175, 1568].forEach((f, i) => audio.tone(f, 0.16, { type: 'triangle', vol: v * 0.6, when: i * 0.09 }));
      return true;
    case 'pause':
      audio.tone(440, 0.08, { type: 'triangle', vol: v * 0.55, slideTo: 330 });
      return true;
    default:
      return false;
  }
}
