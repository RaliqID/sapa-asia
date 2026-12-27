// Cozy procedural Web Audio SFX for Pulau Festival 3D (zero external audio files)

export function createFestivalSfxEngine() {
  let ctx = null;
  let enabled = true;
  let volume = 1.0;

  function ensureCtx() {
    if (!enabled || volume <= 0.005) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    return ctx;
  }

  function playTone({ freq = 440, endFreq = freq, type = 'sine', dur = 0.14, gain = 0.08, delay = 0 } = {}) {
    const ac = ensureCtx();
    if (!ac) return;
    const scaledGain = Math.max(0.0002, gain * volume);
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(scaledGain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function playStep(sprint = false) {
    const base = sprint ? 165 : 132;
    const jitter = (Math.random() - 0.5) * 28;
    playTone({ freq: base + jitter, endFreq: 72, type: 'triangle', dur: 0.055, gain: sprint ? 0.042 : 0.03 });
  }

  function playJump(isDouble = false) {
    playTone({
      freq: isDouble ? 360 : 250,
      endFreq: isDouble ? 620 : 440,
      type: 'sine',
      dur: 0.15,
      gain: 0.065,
    });
  }

  function playLand() {
    playTone({ freq: 120, endFreq: 55, type: 'triangle', dur: 0.08, gain: 0.055 });
  }

  function playChime() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      playTone({ freq: f, type: 'triangle', dur: 0.34, gain: 0.065, delay: idx * 0.065 });
    });
  }

  function playCoin() {
    playTone({ freq: 988, type: 'sine', dur: 0.08, gain: 0.06 });
    playTone({ freq: 1318, type: 'sine', dur: 0.16, gain: 0.065, delay: 0.055 });
  }

  function playGong() {
    playTone({ freq: 146.8, endFreq: 142, type: 'triangle', dur: 1.35, gain: 0.12 });
    playTone({ freq: 293.6, endFreq: 288, type: 'sine', dur: 0.95, gain: 0.06 });
  }

  function playClick() {
    playTone({ freq: 520, endFreq: 680, type: 'sine', dur: 0.05, gain: 0.035 });
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
  }

  function setVolume(nextVol) {
    volume = Math.max(0, Math.min(1, Number(nextVol) || 0));
    enabled = volume > 0.005;
  }

  function dispose() {
    if (ctx) {
      void ctx.close().catch(() => undefined);
      ctx = null;
    }
  }

  return {
    playStep,
    playJump,
    playLand,
    playChime,
    playCoin,
    playGong,
    playClick,
    setEnabled,
    setVolume,
    getVolume: () => volume,
    dispose,
  };
}
