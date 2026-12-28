function emitSfxTone(ac, volume, { freq = 440, endFreq = freq, type = 'sine', dur = 0.14, gain = 0.08, delay = 0 } = {}) {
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
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return ctx;
  }

  const playTone = opts => emitSfxTone(ensureCtx(), volume, opts);

  return {
    playStep: (sprint = false) => playTone({ freq: (sprint ? 165 : 132) + (Math.random() - 0.5) * 28, endFreq: 72, type: 'triangle', dur: 0.055, gain: sprint ? 0.042 : 0.03 }),
    playJump: (isDouble = false) => playTone({ freq: isDouble ? 360 : 250, endFreq: isDouble ? 620 : 440, type: 'sine', dur: 0.15, gain: 0.065 }),
    playLand: () => playTone({ freq: 120, endFreq: 55, type: 'triangle', dur: 0.08, gain: 0.055 }),
    playChime: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => playTone({ freq: f, type: 'triangle', dur: 0.34, gain: 0.065, delay: idx * 0.065 })),
    playCoin: () => { playTone({ freq: 988, type: 'sine', dur: 0.08, gain: 0.06 }); playTone({ freq: 1318, type: 'sine', dur: 0.16, gain: 0.065, delay: 0.055 }); },
    playGong: () => { playTone({ freq: 146.8, endFreq: 142, type: 'triangle', dur: 1.35, gain: 0.12 }); playTone({ freq: 293.6, endFreq: 288, type: 'sine', dur: 0.95, gain: 0.06 }); },
    playBedug: () => { playTone({ freq: 96, endFreq: 52, type: 'sine', dur: 0.42, gain: 0.14 }); playTone({ freq: 140, endFreq: 74, type: 'triangle', dur: 0.24, gain: 0.07, delay: 0.02 }); },
    playSpark: (combo = 1) => { const p = Math.min(1480, 580 + combo * 75); playTone({ freq: p, endFreq: p * 1.25, type: 'sine', dur: 0.12, gain: 0.06 }); },
    playTeaPour: () => { playTone({ freq: 420, endFreq: 680, type: 'sine', dur: 0.22, gain: 0.05 }); playTone({ freq: 520, endFreq: 760, type: 'triangle', dur: 0.18, gain: 0.04, delay: 0.11 }); },
    playFirework: () => { playTone({ freq: 240, endFreq: 980, type: 'sine', dur: 0.28, gain: 0.06 }); [880, 1174, 1568].forEach((f, i) => playTone({ freq: f, endFreq: f * 0.65, type: 'triangle', dur: 0.36, gain: 0.055, delay: 0.24 + i * 0.05 })); },
    playCourierBell: () => { playTone({ freq: 659.25, type: 'triangle', dur: 0.18, gain: 0.07 }); playTone({ freq: 987.77, type: 'triangle', dur: 0.28, gain: 0.075, delay: 0.1 }); },
    playCatapult: () => { playTone({ freq: 140, endFreq: 560, type: 'sawtooth', dur: 0.28, gain: 0.08 }); playTone({ freq: 320, endFreq: 980, type: 'triangle', dur: 0.34, gain: 0.07, delay: 0.06 }); },
    playSplash: () => { playTone({ freq: 340, endFreq: 130, type: 'sine', dur: 0.22, gain: 0.07 }); playTone({ freq: 520, endFreq: 220, type: 'triangle', dur: 0.16, gain: 0.04, delay: 0.04 }); },
    playAchievement: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playTone({ freq: f, type: 'triangle', dur: 0.24, gain: 0.075, delay: i * 0.08 })),
    playClick: () => playTone({ freq: 520, endFreq: 680, type: 'sine', dur: 0.05, gain: 0.035 }),
    setEnabled(flag) { enabled = Boolean(flag); },
    setVolume(nextVol) { volume = Math.max(0, Math.min(1, Number(nextVol) || 0)); enabled = volume > 0.005; },
    getVolume: () => volume,
    dispose() { if (ctx) { void ctx.close().catch(() => undefined); ctx = null; } },
  };
}
