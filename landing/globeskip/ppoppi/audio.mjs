// Procedural offline WebAudio engine for PPOPPI (Korean cozy BGM + 12 distinct SFX)

const PENTATONIC_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const BGM_PATTERN = [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 1];

export class PpoppiAudio {
  constructor(initialSettings = {}) {
    this.settings = {
      master: Number.isFinite(initialSettings.master) ? initialSettings.master : 0.8,
      music: Number.isFinite(initialSettings.music) ? initialSettings.music : 0.5,
      sfx: Number.isFinite(initialSettings.sfx) ? initialSettings.sfx : 0.8,
      muted: Boolean(initialSettings.muted),
    };
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.paused = false;
    this.playingBgm = false;
    this.lastScratchAt = 0;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctor) return false;
    try {
      this.ctx = new Ctor();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
      return true;
    } catch {
      return false;
    }
  }

  updateSettings(next = {}) {
    this.settings = { ...this.settings, ...next };
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const muted = Boolean(this.settings.muted);
    const master = muted ? 0 : Math.max(0, Math.min(1, Number(this.settings.master) || 0));
    const music = Math.max(0, Math.min(1, Number(this.settings.music) || 0)) * (this.paused ? 0.25 : 0.35);
    const sfx = Math.max(0, Math.min(1, Number(this.settings.sfx) || 0));
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.musicGain.gain.setTargetAtTime(music, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.02);
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this.applyVolumes();
  }

  startBgm() {
    if (this.playingBgm) return;
    this.playingBgm = true;
    this.bgmTimer = globalThis.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.settings.muted || this.settings.music <= 0.01) {
        return;
      }
      const noteIdx = BGM_PATTERN[this.bgmStep % BGM_PATTERN.length];
      const freq = PENTATONIC_SCALE[noteIdx];
      this.playPluck(freq, 0.42, this.musicGain, 0.14);
      if (this.bgmStep % 4 === 0) {
        this.playPluck(freq * 0.5, 0.65, this.musicGain, 0.1);
      }
      this.bgmStep += 1;
    }, 460);
  }

  stopBgm() {
    this.playingBgm = false;
    if (this.bgmTimer) {
      globalThis.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  destroy() {
    this.stopBgm();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  playPluck(freq, durationSec, destNode, peak = 0.22) {
    if (!this.ctx || !destNode) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(destNode);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playTone(freqStart, freqEnd, durationSec, type = 'sine', peak = 0.18, delaySec = 0) {
    if (!this.ensureContext() || !this.sfxGain || this.settings.muted) return;
    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playNoiseBurst(durationSec, filterFreq, peak = 0.15) {
    if (!this.ensureContext() || !this.sfxGain || this.settings.muted) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.8;
    const gain = this.ctx.createGain();
    gain.gain.value = peak;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();
  }

  // 12 distinct SFX:
  // 1. click, 2. start, 3. scratch, 4. pause, 5. resume, 6. crack,
  // 7. warning, 8. antiSkip, 9. shatter, 10. extract, 11. victory, 12. unlock
  playSfx(name) {
    if (this.settings.muted || this.settings.sfx <= 0.01) return;
    switch (name) {
      case 'click':
        this.playTone(620, 480, 0.06, 'triangle', 0.15);
        break;
      case 'start':
        this.playTone(392, 523.25, 0.12, 'triangle', 0.18, 0);
        this.playTone(523.25, 659.25, 0.16, 'triangle', 0.18, 0.08);
        break;
      case 'scratch': {
        const now = performance.now();
        if (now - this.lastScratchAt < 75) return;
        this.lastScratchAt = now;
        this.playNoiseBurst(0.045, 2900, 0.09);
        break;
      }
      case 'pause':
        this.playTone(440, 330, 0.12, 'sine', 0.14);
        break;
      case 'resume':
        this.playTone(330, 494, 0.11, 'sine', 0.14);
        break;
      case 'crack':
        this.playNoiseBurst(0.09, 1750, 0.24);
        this.playTone(290, 120, 0.11, 'sawtooth', 0.14);
        break;
      case 'warning':
        this.playTone(520, 440, 0.14, 'square', 0.09);
        break;
      case 'antiSkip':
        this.playTone(260, 210, 0.12, 'triangle', 0.16);
        break;
      case 'shatter':
        this.playNoiseBurst(0.26, 1300, 0.34);
        this.playTone(240, 68, 0.28, 'sawtooth', 0.22);
        this.playTone(170, 55, 0.32, 'triangle', 0.18, 0.05);
        break;
      case 'extract':
        this.playTone(523.25, 659.25, 0.14, 'sine', 0.18, 0);
        this.playTone(659.25, 783.99, 0.18, 'triangle', 0.18, 0.09);
        break;
      case 'victory':
        this.playTone(523.25, 523.25, 0.16, 'triangle', 0.18, 0);
        this.playTone(659.25, 659.25, 0.16, 'triangle', 0.18, 0.11);
        this.playTone(783.99, 783.99, 0.18, 'triangle', 0.18, 0.22);
        this.playTone(1046.5, 1046.5, 0.36, 'sine', 0.22, 0.34);
        break;
      case 'unlock':
        this.playTone(587.33, 880, 0.16, 'sine', 0.18, 0);
        this.playTone(880, 1174.66, 0.22, 'triangle', 0.18, 0.1);
        break;
      default:
        break;
    }
  }
}
