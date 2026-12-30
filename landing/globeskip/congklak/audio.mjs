function clampVolume(value, fallback = 0) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

const BGM_SCALE = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const BGM_PATTERN = [0, 2, 3, 2, 4, 3, 2, 1, 0, 2, 4, 5, 4, 3, 2, 0];
const BGM_BASS = [146.83, 146.83, 196.0, 164.81];
const BGM_STEP_SEC = 0.34;

export class CongklakAudio {
  constructor(settings = {}) {
    this.settings = {
      master: clampVolume(settings.master, 0.8),
      music: clampVolume(settings.music, 0.5),
      sfx: clampVolume(settings.sfx, 0.8),
      muted: Boolean(settings.muted),
    };
    this.ctx = null;
    this.bgmWanted = false;
    this.paused = false;
    this.destroyed = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.nextNoteTime = 0;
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
    if (settings.master !== undefined) this.settings.master = clampVolume(settings.master, this.settings.master);
    if (settings.music !== undefined) this.settings.music = clampVolume(settings.music, this.settings.music);
    if (settings.sfx !== undefined) this.settings.sfx = clampVolume(settings.sfx, this.settings.sfx);
    if (settings.muted !== undefined) this.settings.muted = Boolean(settings.muted);
    this.syncBgm();
  }

  bgmGain() {
    if (this.settings.muted) return 0;
    const duck = this.paused ? 0.4 : 1;
    return this.settings.master * this.settings.music * 0.3 * duck;
  }

  sfxGain() {
    if (this.settings.muted) return 0;
    return this.settings.master * this.settings.sfx * 0.42;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.syncBgm();
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this.syncBgm();
  }

  startBgm() {
    this.bgmWanted = true;
    this.syncBgm();
  }

  stopBgm() {
    this.bgmWanted = false;
    this.syncBgm();
  }

  syncBgm() {
    const shouldPlay =
      this.bgmWanted && !this.paused && !this.destroyed && !this.settings.muted && this.bgmGain() > 0;
    if (shouldPlay) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (!this.bgmTimer && typeof globalThis.setInterval === 'function') {
        this.nextNoteTime = ctx.currentTime + 0.08;
        this.bgmTimer = globalThis.setInterval(() => this.scheduleBgm(), 180);
      }
    } else if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  scheduleBgm() {
    if (this.destroyed || this.paused || this.settings.muted) return;
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    if (this.nextNoteTime < now - 0.5) this.nextNoteTime = now + 0.05;
    while (this.nextNoteTime < now + 0.55) {
      const step = this.bgmStep % BGM_PATTERN.length;
      const gain = this.bgmGain();
      const when = Math.max(0, this.nextNoteTime - now);
      if (gain > 0) {
        const note = BGM_SCALE[BGM_PATTERN[step]];
        this.tone(note, BGM_STEP_SEC * 0.9, { type: 'triangle', vol: gain * 0.55, when });
        if (step % 4 === 0) {
          const bass = BGM_BASS[(step / 4) % BGM_BASS.length];
          this.tone(bass, BGM_STEP_SEC * 2.4, { type: 'sine', vol: gain * 0.7, when });
        }
        if (step === 0 || step === 8) {
          this.tone(note * 2, 0.5, { type: 'sine', vol: gain * 0.22, when });
        }
      }
      this.bgmStep += 1;
      this.nextNoteTime += BGM_STEP_SEC;
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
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
    if (!ctx || this.destroyed) return;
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
    if (!ctx || this.destroyed) return;
    const start = ctx.currentTime + when;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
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
    if (this.destroyed) return;
    const v = this.sfxGain();
    if (v <= 0) return;
    this.ctx?.resume?.().catch?.(() => {});
    switch (name) {
      case 'click':
        this.tone(560, 0.05, { type: 'triangle', vol: v * 0.55, slideTo: 720 });
        return;
      case 'pick':
        this.tone(520, 0.09, { type: 'triangle', vol: v * 0.65, slideTo: 380 });
        this.noise(0.035, { vol: v * 0.2, freq: 900 });
        return;
      case 'drop':
        this.tone(410, 0.055, { type: 'sine', vol: v * 0.6, slideTo: 320 });
        this.noise(0.02, { vol: v * 0.16, freq: 1600 });
        return;
      case 'capture':
        [660, 880, 1175].forEach((f, i) => this.tone(f, 0.16, { type: 'triangle', vol: v * 0.6, when: i * 0.055 }));
        this.noise(0.12, { vol: v * 0.22, freq: 2100, filter: 'highpass' });
        return;
      case 'extraTurn':
        this.tone(784, 0.12, { type: 'triangle', vol: v * 0.6 });
        this.tone(1047, 0.18, { type: 'triangle', vol: v * 0.62, when: 0.09 });
        return;
      case 'turnSwitch':
        this.tone(392, 0.1, { type: 'sine', vol: v * 0.45 });
        this.tone(330, 0.14, { type: 'sine', vol: v * 0.4, when: 0.08 });
        return;
      case 'victory':
        [523, 659, 784, 1047, 1319].forEach((f, i) =>
          this.tone(f, 0.26, { type: 'triangle', vol: v * 0.55, when: i * 0.1 }),
        );
        return;
      case 'draw':
        this.tone(523, 0.2, { type: 'sine', vol: v * 0.5 });
        this.tone(523, 0.2, { type: 'sine', vol: v * 0.45, when: 0.22 });
        this.tone(392, 0.28, { type: 'sine', vol: v * 0.45, when: 0.44 });
        return;
      case 'hint':
        this.tone(880, 0.08, { type: 'sine', vol: v * 0.45 });
        this.tone(1175, 0.12, { type: 'sine', vol: v * 0.4, when: 0.07 });
        return;
      case 'error':
        this.tone(180, 0.16, { type: 'square', vol: v * 0.3, slideTo: 130 });
        return;
      case 'pause':
        this.tone(440, 0.08, { type: 'triangle', vol: v * 0.45, slideTo: 330 });
        return;
      default:
        this.tone(520, 0.05, { type: 'triangle', vol: v * 0.45 });
    }
  }

  cue(name) {
    this.playSfx(name);
  }
}
