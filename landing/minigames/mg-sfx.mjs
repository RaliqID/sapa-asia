const SPARK_PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
// Traditional Javanese Slendro pentatonic scale pitches (Hz)
const SLENDRO_MID = [261.63, 293.66, 329.63, 392.0, 440.0];
const SLENDRO_HIGH = [523.25, 587.33, 659.25, 783.99, 880.0];

function createPinkNoiseBuffer(ac, seconds = 1.8) {
  const len = Math.max(1, Math.floor(ac.sampleRate * seconds));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let b0 = 0; let b1 = 0; let b2 = 0; let b3 = 0; let b4 = 0; let b5 = 0; let b6 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11));
    b6 = white * 0.115926;
  }
  return buf;
}

export function createFestivalSfxEngine() {
  let ctx = null;
  let masterBus = null;
  let noiseBuffer = null;
  let glideWindSrc = null;
  let glideWindFlt = null;
  let glideWindGain = null;
  let glideWindOn = false;
  let enabled = true;
  let volume = 1.0;
  let playCount = 0;
  let lastPlayAt = 0;
  let lastClickAt = 0;
  let gambangIdx = 0;
  let saronIdx = 0;
  let kendangBeat = 0;
  let bonangIdx = 0;
  let kenongIdx = 0;

  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const markPlay = () => {
    playCount += 1;
    lastPlayAt = nowMs();
  };

  function perceptualScale() {
    return Math.pow(Math.max(0, Math.min(1, volume)), 1.35);
  }

  function ensureAudio() {
    if (!enabled || volume <= 0.005) return null;
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 16;
      comp.ratio.value = 4;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;
      masterBus = ctx.createGain();
      masterBus.gain.value = perceptualScale();
      masterBus.connect(comp);
      comp.connect(ctx.destination);
      noiseBuffer = createPinkNoiseBuffer(ctx, 1.8);
    }
    if (masterBus) masterBus.gain.setTargetAtTime(perceptualScale(), ctx.currentTime, 0.015);
    return ctx;
  }

  function withAudio(fn) {
    const ac = ensureAudio();
    if (!ac || !masterBus) return;
    if (ac.state === 'suspended') {
      void ac.resume().then(() => {
        if (ctx === ac && masterBus && enabled && volume > 0.005) fn(ac);
      }).catch(() => undefined);
      return;
    }
    fn(ac);
  }

  function tone({
    freq = 440,
    endFreq = freq,
    type = 'sine',
    dur = 0.16,
    gain = 0.08,
    delay = 0,
    attack = 0.008,
    filterFreq = 0,
    filterType = 'lowpass',
    q = 1.0,
  } = {}) {
    markPlay();
    withAudio(ac => {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, freq), t0);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + Math.max(0.015, dur));
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.45));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      if (filterFreq > 0) {
        const flt = ac.createBiquadFilter();
        flt.type = filterType;
        flt.frequency.setValueAtTime(filterFreq, t0);
        flt.Q.value = q;
        osc.connect(flt);
        flt.connect(g);
      } else {
        osc.connect(g);
      }
      g.connect(masterBus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    });
  }

  function noise({
    dur = 0.12,
    gain = 0.07,
    delay = 0,
    attack = 0.006,
    filterType = 'bandpass',
    freq = 1000,
    endFreq = freq,
    q = 1.2,
  } = {}) {
    markPlay();
    withAudio(ac => {
      if (!noiseBuffer) return;
      const t0 = ac.currentTime + delay;
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer;
      const maxOffset = Math.max(0, noiseBuffer.duration - dur - 0.05);
      const offset = Math.random() * maxOffset;

      const flt = ac.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(Math.max(40, freq), t0);
      if (endFreq !== freq) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + Math.max(0.015, dur));
      }
      flt.Q.value = q;

      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.4));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(flt);
      flt.connect(g);
      g.connect(masterBus);
      src.start(t0, offset, dur + 0.04);
    });
  }

  return {
    playStep(sprint = false, surface = 'grass') {
      const jitter = 0.92 + Math.random() * 0.16;
      const lvl = sprint ? 1.38 : 1.0;
      if (surface === 'wood') {
        tone({ freq: 215 * jitter, endFreq: 92 * jitter, type: 'triangle', dur: 0.072, gain: 0.16 * lvl, attack: 0.002, filterFreq: 860 });
        noise({ dur: 0.05, gain: 0.14 * lvl, filterType: 'bandpass', freq: 1280 * jitter, endFreq: 680, q: 1.7, attack: 0.002 });
        return;
      }
      if (surface === 'stone') {
        tone({ freq: 165 * jitter, endFreq: 74, type: 'triangle', dur: 0.055, gain: 0.13 * lvl, attack: 0.002, filterFreq: 920 });
        noise({ dur: 0.042, gain: 0.16 * lvl, filterType: 'bandpass', freq: 2250 * jitter, endFreq: 1350, q: 2.0, attack: 0.002 });
        return;
      }
      // Meadow grass / earth: soft heel thump + crisp grass rustle (punchier while sprinting)
      tone({ freq: (sprint ? 126 : 110) * jitter, endFreq: 56, type: 'sine', dur: 0.068, gain: 0.13 * lvl, attack: 0.003 });
      noise({ dur: sprint ? 0.078 : 0.068, gain: 0.165 * lvl, filterType: 'bandpass', freq: (sprint ? 1620 : 1380) * jitter, endFreq: 760, q: 0.95, attack: 0.003 });
    },

    playSprintStart() {
      noise({ dur: 0.14, gain: 0.14, filterType: 'bandpass', freq: 520, endFreq: 1480, q: 1.15, attack: 0.01 });
      tone({ freq: 220, endFreq: 330, type: 'triangle', dur: 0.09, gain: 0.08, attack: 0.006, filterFreq: 1200 });
    },

    playJump(isDouble = false) {
      noise({
        dur: isDouble ? 0.18 : 0.15,
        gain: isDouble ? 0.21 : 0.17,
        filterType: 'bandpass',
        freq: isDouble ? 680 : 440,
        endFreq: isDouble ? 1950 : 1420,
        q: 1.05,
        attack: 0.005,
      });
      tone({
        freq: isDouble ? 392 : 248,
        endFreq: isDouble ? 740 : 466,
        type: 'triangle',
        dur: 0.15,
        gain: isDouble ? 0.17 : 0.15,
        attack: 0.006,
        filterFreq: 2100,
      });
      if (isDouble) {
        tone({ freq: 587.33, endFreq: 987.77, type: 'sine', dur: 0.16, gain: 0.12, delay: 0.03, attack: 0.006 });
      }
    },

    playLand(heavy = false) {
      const k = heavy ? 1.4 : 1.0;
      tone({ freq: heavy ? 132 : 118, endFreq: 46, type: 'triangle', dur: heavy ? 0.16 : 0.11, gain: 0.22 * k, attack: 0.003, filterFreq: 520 });
      noise({ dur: heavy ? 0.14 : 0.095, gain: 0.20 * k, filterType: 'lowpass', freq: 1120, endFreq: 340, q: 0.85, attack: 0.003 });
    },

    playGlideOpen() {
      // Crisp bamboo-paper Bangasa umbrella pop + wide silk breeze catch
      tone({ freq: 310, endFreq: 165, type: 'triangle', dur: 0.065, gain: 0.18, attack: 0.003, filterFreq: 1350 });
      noise({ dur: 0.28, gain: 0.25, filterType: 'bandpass', freq: 1950, endFreq: 740, q: 0.85, attack: 0.01 });
      tone({ freq: 523.25, endFreq: 659.25, type: 'sine', dur: 0.26, gain: 0.10, delay: 0.025, attack: 0.025 });
      tone({ freq: 783.99, endFreq: 880.0, type: 'sine', dur: 0.22, gain: 0.06, delay: 0.045, attack: 0.025 });
    },

    playGlideClose() {
      // Soft bamboo umbrella fold swish
      noise({ dur: 0.13, gain: 0.14, filterType: 'bandpass', freq: 1450, endFreq: 540, q: 1.1, attack: 0.006 });
      tone({ freq: 360, endFreq: 210, type: 'triangle', dur: 0.07, gain: 0.08, attack: 0.004, filterFreq: 1100 });
    },

    setGlidingWind(active, speedRatio = 0.5) {
      const want = Boolean(active) && enabled && volume > 0.005;
      if (!want) {
        if (glideWindOn && glideWindGain && ctx) {
          glideWindGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
        }
        glideWindOn = false;
        return;
      }
      const sp = Math.max(0, Math.min(1, Number(speedRatio) || 0));
      withAudio(ac => {
        if (!noiseBuffer || !masterBus) return;
        if (!glideWindSrc) {
          const src = ac.createBufferSource();
          src.buffer = noiseBuffer;
          src.loop = true;
          const flt = ac.createBiquadFilter();
          flt.type = 'bandpass';
          flt.frequency.value = 620;
          flt.Q.value = 1.05;
          const g = ac.createGain();
          g.gain.value = 0.0001;
          src.connect(flt);
          flt.connect(g);
          g.connect(masterBus);
          src.start();
          glideWindSrc = src;
          glideWindFlt = flt;
          glideWindGain = g;
        }
        const now = ac.currentTime;
        glideWindFlt.frequency.setTargetAtTime(480 + sp * 620, now, 0.09);
        glideWindGain.gain.setTargetAtTime(0.11 + sp * 0.085, now, 0.08);
        glideWindOn = true;
      });
    },

    playSplash() {
      // Layered water plunge: low cavity thump + bubbly splash + droplets
      tone({ freq: 205, endFreq: 68, type: 'sine', dur: 0.21, gain: 0.22, attack: 0.004 });
      noise({ dur: 0.36, gain: 0.28, filterType: 'bandpass', freq: 1320, endFreq: 380, q: 0.85, attack: 0.006 });
      noise({ dur: 0.26, gain: 0.16, delay: 0.04, filterType: 'highpass', freq: 1850, endFreq: 950, q: 0.7 });
      [0.06, 0.12, 0.19].forEach((d, idx) => {
        const f = 480 + idx * 140 + Math.random() * 120;
        tone({ freq: f, endFreq: f * 1.48, type: 'sine', dur: 0.07, gain: 0.07, delay: d, attack: 0.004 });
      });
    },

    playSwimStroke(sprint = false) {
      const jitter = 0.9 + Math.random() * 0.2;
      noise({
        dur: sprint ? 0.18 : 0.22,
        gain: sprint ? 0.17 : 0.13,
        filterType: 'bandpass',
        freq: 860 * jitter,
        endFreq: 350 * jitter,
        q: 1.0,
        attack: 0.016,
      });
      tone({ freq: 350 * jitter, endFreq: 510 * jitter, type: 'sine', dur: 0.065, gain: 0.055, delay: 0.04 });
    },

    playCatapult() {
      // Heavy timber knock + taut rope release + upward wind rush
      tone({ freq: 135, endFreq: 60, type: 'triangle', dur: 0.16, gain: 0.28, attack: 0.003, filterFreq: 640 });
      noise({ dur: 0.11, gain: 0.24, filterType: 'bandpass', freq: 620, endFreq: 320, q: 1.5 });
      tone({ freq: 195, endFreq: 370, type: 'triangle', dur: 0.24, gain: 0.18, delay: 0.025, filterFreq: 1400 });
      noise({ dur: 0.52, gain: 0.26, delay: 0.035, filterType: 'bandpass', freq: 340, endFreq: 1850, q: 0.85, attack: 0.03 });
      [523.25, 659.25, 783.99].forEach((f, i) => {
        tone({ freq: f, type: 'sine', dur: 0.30, gain: 0.09, delay: 0.08 + i * 0.045 });
      });
    },

    playGong() {
      // Javanese bronze gong: padded mallet strike + deep ombak beating + audible speaker-friendly bronze harmonics
      noise({ dur: 0.09, gain: 0.24, filterType: 'bandpass', freq: 420, endFreq: 180, q: 1.1, attack: 0.004 });
      tone({ freq: 110.0, endFreq: 108.4, type: 'sine', dur: 2.8, gain: 0.36, attack: 0.03 });
      tone({ freq: 112.1, endFreq: 110.3, type: 'sine', dur: 2.65, gain: 0.28, attack: 0.045 });
      tone({ freq: 220.0, endFreq: 217.5, type: 'triangle', dur: 2.1, gain: 0.22, attack: 0.025, filterFreq: 1350 });
      tone({ freq: 331.5, endFreq: 328.0, type: 'sine', dur: 1.65, gain: 0.14, delay: 0.015, attack: 0.03 });
      tone({ freq: 496.0, endFreq: 491.0, type: 'sine', dur: 1.1, gain: 0.085, delay: 0.02, attack: 0.025 });
    },

    playBedug() {
      // Leather skin mallet slap + punchy resonant hollow wood body clearly audible on laptop & phone speakers
      noise({ dur: 0.065, gain: 0.32, filterType: 'bandpass', freq: 920, endFreq: 380, q: 1.2, attack: 0.002 });
      tone({ freq: 116, endFreq: 58, type: 'sine', dur: 0.68, gain: 0.42, attack: 0.004 });
      tone({ freq: 178, endFreq: 104, type: 'triangle', dur: 0.44, gain: 0.28, attack: 0.004, filterFreq: 680 });
      tone({ freq: 268, endFreq: 165, type: 'triangle', dur: 0.22, gain: 0.15, delay: 0.005, filterFreq: 950 });
    },

    playGambang() {
      // Wooden Javanese xylophone (Gambang): crisp mallet click + warm hollow timber bar pitch in Slendro
      const f = SLENDRO_HIGH[gambangIdx % SLENDRO_HIGH.length];
      gambangIdx += 1;
      noise({ dur: 0.025, gain: 0.22, filterType: 'bandpass', freq: 2100, endFreq: 1200, q: 2.2, attack: 0.001 });
      tone({ freq: f, type: 'triangle', dur: 0.34, gain: 0.34, attack: 0.003, filterFreq: 2600 });
      tone({ freq: f * 2.98, type: 'sine', dur: 0.11, gain: 0.11, attack: 0.002 });
      tone({ freq: f * 0.5, type: 'sine', dur: 0.26, gain: 0.14, attack: 0.004 });
    },

    playSaron() {
      // Bronze Javanese metallophone (Saron): bright ringing bronze bar strike + shimmering overtone in Slendro
      const f = SLENDRO_HIGH[saronIdx % SLENDRO_HIGH.length];
      saronIdx += 1;
      noise({ dur: 0.02, gain: 0.18, filterType: 'highpass', freq: 2800, q: 1.4, attack: 0.001 });
      tone({ freq: f, endFreq: f * 0.996, type: 'sine', dur: 1.05, gain: 0.34, attack: 0.003 });
      tone({ freq: f * 1.006, endFreq: f * 1.002, type: 'triangle', dur: 0.85, gain: 0.16, attack: 0.004, filterFreq: 3400 });
      tone({ freq: f * 2.76, type: 'sine', dur: 0.42, gain: 0.12, attack: 0.003 });
    },

    playKendang() {
      // Javanese double-headed hand drum: alternates crisp "tak" rim slap and warm resonant "dung" slap
      const isDung = kendangBeat % 2 === 0;
      kendangBeat += 1;
      if (isDung) {
        noise({ dur: 0.045, gain: 0.24, filterType: 'bandpass', freq: 1100, endFreq: 520, q: 1.6, attack: 0.002 });
        tone({ freq: 215, endFreq: 122, type: 'triangle', dur: 0.34, gain: 0.38, attack: 0.003, filterFreq: 980 });
        tone({ freq: 340, endFreq: 210, type: 'sine', dur: 0.16, gain: 0.16, attack: 0.002 });
      } else {
        noise({ dur: 0.04, gain: 0.30, filterType: 'bandpass', freq: 1950, endFreq: 980, q: 1.8, attack: 0.001 });
        tone({ freq: 440, endFreq: 270, type: 'triangle', dur: 0.16, gain: 0.30, attack: 0.002, filterFreq: 1800 });
        tone({ freq: 690, endFreq: 480, type: 'sine', dur: 0.09, gain: 0.12, attack: 0.002 });
      }
    },

    playBonang() {
      // Javanese bronze kettle pair (Bonang Barung): sparkling two-note Slendro ornament
      const f1 = SLENDRO_HIGH[bonangIdx % SLENDRO_HIGH.length];
      const f2 = SLENDRO_HIGH[(bonangIdx + 2) % SLENDRO_HIGH.length];
      bonangIdx += 1;
      [f1, f2].forEach((f, i) => {
        const d = i * 0.12;
        tone({ freq: f, type: 'sine', dur: 0.85, gain: 0.30, delay: d, attack: 0.004 });
        tone({ freq: f * 2.02, type: 'triangle', dur: 0.45, gain: 0.14, delay: d, attack: 0.004, filterFreq: 3200 });
        tone({ freq: f * 3.18, type: 'sine', dur: 0.24, gain: 0.075, delay: d, attack: 0.003 });
      });
    },

    playKenong() {
      // Deep resonant Javanese bronze kettle (Kenong)
      const f = SLENDRO_MID[kenongIdx % SLENDRO_MID.length];
      kenongIdx += 1;
      noise({ dur: 0.04, gain: 0.16, filterType: 'bandpass', freq: 680, endFreq: 340, q: 1.4, attack: 0.003 });
      tone({ freq: f, endFreq: f * 0.994, type: 'sine', dur: 1.75, gain: 0.36, attack: 0.008 });
      tone({ freq: f * 1.005, endFreq: f * 0.998, type: 'sine', dur: 1.6, gain: 0.20, attack: 0.012 });
      tone({ freq: f * 2.0, type: 'triangle', dur: 1.05, gain: 0.18, attack: 0.006, filterFreq: 1900 });
      tone({ freq: f * 3.04, type: 'sine', dur: 0.55, gain: 0.09, delay: 0.01 });
    },

    playTempleBell() {
      // Japanese bronze Bonsho temple bell (shumoku wooden knock + deep meditative partials)
      noise({ dur: 0.06, gain: 0.22, filterType: 'bandpass', freq: 520, endFreq: 260, q: 1.8, attack: 0.003 });
      tone({ freq: 146.83, endFreq: 146.0, type: 'sine', dur: 2.7, gain: 0.34, attack: 0.012 });
      tone({ freq: 147.8, endFreq: 146.9, type: 'sine', dur: 2.55, gain: 0.24, attack: 0.02 });
      tone({ freq: 293.66, type: 'triangle', dur: 1.9, gain: 0.19, delay: 0.008, filterFreq: 1600 });
      tone({ freq: 440.5, type: 'sine', dur: 1.35, gain: 0.13, delay: 0.01 });
      tone({ freq: 589.5, type: 'sine', dur: 0.9, gain: 0.085, delay: 0.012 });
    },

    playWindChime() {
      // Crisp pentatonic metallic wind chime cascade clearly audible over festival BGM
      [1046.5, 1318.5, 1568.0, 1975.5, 2093.0].forEach((f, idx) => {
        const d = idx * 0.075 + Math.random() * 0.025;
        tone({ freq: f, type: 'sine', dur: 0.78, gain: 0.19, delay: d, attack: 0.004 });
        tone({ freq: f * 2.01, type: 'sine', dur: 0.38, gain: 0.07, delay: d, attack: 0.004 });
      });
    },

    playCatChime() {
      // Tiny temple collar bell + playful greeting chime
      tone({ freq: 1760, type: 'sine', dur: 0.28, gain: 0.18, attack: 0.004 });
      tone({ freq: 2637, type: 'sine', dur: 0.2, gain: 0.09, delay: 0.02, attack: 0.004 });
      tone({ freq: 740, endFreq: 988, type: 'sine', dur: 0.16, gain: 0.20, delay: 0.06, attack: 0.012 });
      tone({ freq: 988, endFreq: 880, type: 'sine', dur: 0.2, gain: 0.18, delay: 0.17, attack: 0.01 });
    },

    playChime() {
      // Warm pentatonic harp + celesta arpeggio
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, idx) => {
        const d = idx * 0.06;
        tone({ freq: f, type: 'triangle', dur: 0.42, gain: 0.055, delay: d, attack: 0.008, filterFreq: 2800 });
        tone({ freq: f * 2, type: 'sine', dur: 0.24, gain: 0.018, delay: d + 0.008, attack: 0.008 });
      });
    },

    playCoin() {
      tone({ freq: 987.77, type: 'sine', dur: 0.10, gain: 0.062, attack: 0.004 });
      tone({ freq: 1318.51, type: 'sine', dur: 0.22, gain: 0.068, delay: 0.055, attack: 0.004 });
      tone({ freq: 2637.02, type: 'sine', dur: 0.14, gain: 0.022, delay: 0.06, attack: 0.004 });
    },

    playSpark(combo = 1) {
      const idx = Math.max(0, Math.min(SPARK_PENTATONIC.length - 1, (Math.round(combo) || 1) - 1));
      const f = SPARK_PENTATONIC[idx];
      tone({ freq: f, endFreq: f * 1.015, type: 'sine', dur: 0.22, gain: 0.065, attack: 0.005 });
      tone({ freq: f * 2, type: 'sine', dur: 0.15, gain: 0.024, delay: 0.02, attack: 0.005 });
    },

    playTeaPour() {
      // Soft porcelain cup clink + gentle flowing tea stream
      tone({ freq: 1480, type: 'sine', dur: 0.12, gain: 0.032, attack: 0.004 });
      noise({ dur: 0.42, gain: 0.075, delay: 0.05, filterType: 'bandpass', freq: 1350, endFreq: 2350, q: 2.4, attack: 0.06 });
      [0.14, 0.24, 0.34].forEach((d, i) => {
        tone({ freq: 520 + i * 95, endFreq: 680 + i * 110, type: 'sine', dur: 0.07, gain: 0.018, delay: d });
      });
    },

    playFirework() {
      // Rising whistle + deep sky burst boom + crisp crackle sparkles
      noise({ dur: 0.28, gain: 0.06, filterType: 'bandpass', freq: 1100, endFreq: 2600, q: 4.5, attack: 0.03 });
      tone({ freq: 440, endFreq: 1380, type: 'sine', dur: 0.26, gain: 0.035, attack: 0.02 });
      tone({ freq: 86, endFreq: 34, type: 'sine', dur: 0.42, gain: 0.15, delay: 0.25, attack: 0.006 });
      noise({ dur: 0.45, gain: 0.14, delay: 0.25, filterType: 'lowpass', freq: 340, endFreq: 95, q: 0.7 });
      for (let i = 0; i < 6; i++) {
        noise({
          dur: 0.055,
          gain: 0.055,
          delay: 0.30 + i * 0.055 + Math.random() * 0.03,
          filterType: 'highpass',
          freq: 2400 + i * 240,
          q: 1.2,
        });
      }
    },

    playCourierBell() {
      // Warm brass harbor ship bell double-ring
      [0, 0.16].forEach(d => {
        tone({ freq: 587.33, type: 'triangle', dur: 0.45, gain: 0.07, delay: d, attack: 0.005, filterFreq: 2600 });
        tone({ freq: 1174.66, type: 'sine', dur: 0.32, gain: 0.038, delay: d, attack: 0.004 });
        tone({ freq: 1762.0, type: 'sine', dur: 0.18, gain: 0.018, delay: d, attack: 0.004 });
      });
    },

    playAchievement() {
      // Celebratory warm pentatonic fanfare
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        const d = i * 0.075;
        tone({ freq: f, type: 'triangle', dur: 0.42, gain: 0.065, delay: d, attack: 0.008, filterFreq: 3000 });
        tone({ freq: f * 1.5, type: 'sine', dur: 0.3, gain: 0.022, delay: d + 0.01 });
      });
    },

    playThunder() {
      noise({ dur: 0.14, gain: 0.14, filterType: 'bandpass', freq: 1400, endFreq: 320, q: 0.9, attack: 0.004 });
      tone({ freq: 92, endFreq: 36, type: 'sine', dur: 1.35, gain: 0.19, delay: 0.04, attack: 0.02 });
      noise({ dur: 1.55, gain: 0.17, delay: 0.06, filterType: 'lowpass', freq: 290, endFreq: 72, q: 0.7, attack: 0.04 });
      noise({ dur: 0.9, gain: 0.11, delay: 0.55, filterType: 'lowpass', freq: 180, endFreq: 64, q: 0.8, attack: 0.08 });
    },

    playStormGust() {
      noise({ dur: 1.25, gain: 0.13, filterType: 'bandpass', freq: 240, endFreq: 980, q: 1.35, attack: 0.16 });
      noise({ dur: 0.95, gain: 0.09, delay: 0.35, filterType: 'bandpass', freq: 880, endFreq: 260, q: 1.15, attack: 0.12 });
    },

    playStormRainAmbience() {
      noise({ dur: 1.65, gain: 0.095, filterType: 'bandpass', freq: 1150, endFreq: 780, q: 0.65, attack: 0.18 });
      noise({ dur: 1.45, gain: 0.065, delay: 0.45, filterType: 'lowpass', freq: 420, endFreq: 240, q: 0.8, attack: 0.22 });
    },

    playRelicScatter() {
      // Swirling tempest wind + 4 crystalline relics tearing off the altar in 4 directions
      noise({ dur: 1.4, gain: 0.14, filterType: 'bandpass', freq: 280, endFreq: 1950, q: 1.3, attack: 0.12 });
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        const d = 0.24 + i * 0.11;
        tone({ freq: f, endFreq: f * 1.42, type: 'triangle', dur: 0.42, gain: 0.055, delay: d, attack: 0.015, filterFreq: 3200 });
        noise({ dur: 0.28, gain: 0.075, delay: d + 0.05, filterType: 'bandpass', freq: 900 + i * 260, endFreq: 2400, q: 1.4 });
      });
    },

    playMorningDawn() {
      // Calm morning breeze + warm pentatonic dawn chord + soft bird trill
      noise({ dur: 0.9, gain: 0.05, filterType: 'bandpass', freq: 620, endFreq: 1100, q: 0.9, attack: 0.22 });
      [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
        tone({ freq: f, type: 'sine', dur: 0.95, gain: 0.042, delay: i * 0.09, attack: 0.06 });
      });
      tone({ freq: 2240, endFreq: 2680, type: 'sine', dur: 0.11, gain: 0.022, delay: 0.48, attack: 0.012 });
      tone({ freq: 2560, endFreq: 2180, type: 'sine', dur: 0.12, gain: 0.02, delay: 0.62, attack: 0.012 });
    },

    playDialogCue(warm = true) {
      const base = warm ? 587.33 : 440;
      tone({ freq: base, endFreq: base * 1.12, type: 'sine', dur: 0.09, gain: 0.036, attack: 0.008 });
      tone({ freq: base * 1.5, type: 'triangle', dur: 0.12, gain: 0.022, delay: 0.04, attack: 0.006, filterFreq: 2200 });
    },

    playCameraSwoosh() {
      noise({ dur: 0.34, gain: 0.065, filterType: 'bandpass', freq: 380, endFreq: 1180, q: 1.1, attack: 0.05 });
    },

    playGiftFanfare() {
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
        const d = i * 0.072;
        tone({ freq: f, type: 'triangle', dur: 0.52, gain: 0.068, delay: d, attack: 0.008, filterFreq: 3400 });
        tone({ freq: f * 2, type: 'sine', dur: 0.32, gain: 0.024, delay: d + 0.015, attack: 0.008 });
      });
    },

    playRelicCapture() {
      noise({ dur: 0.36, gain: 0.085, filterType: 'bandpass', freq: 620, endFreq: 2200, q: 1.2, attack: 0.02 });
      [440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach((f, i) => {
        const d = i * 0.058;
        tone({ freq: f, type: 'triangle', dur: 0.58, gain: 0.074, delay: d, attack: 0.006, filterFreq: 3600 });
        tone({ freq: f * 1.5, type: 'sine', dur: 0.36, gain: 0.028, delay: d + 0.01, attack: 0.008 });
      });
    },

    playDoorEnter() {
      // Cozy wooden hall chime welcoming explorer indoors
      tone({ freq: 180, endFreq: 130, type: 'triangle', dur: 0.07, gain: 0.11, attack: 0.004, filterFreq: 680 });
      tone({ freq: 587.33, type: 'sine', dur: 0.34, gain: 0.12, delay: 0.02, attack: 0.006 });
      tone({ freq: 880.0, type: 'sine', dur: 0.42, gain: 0.09, delay: 0.085, attack: 0.008 });
    },

    playMapOpen() {
      // Crisp parchment map unfurl rustle
      noise({ dur: 0.18, gain: 0.19, filterType: 'bandpass', freq: 1650, endFreq: 980, q: 0.9, attack: 0.015 });
      tone({ freq: 440, endFreq: 554.37, type: 'sine', dur: 0.12, gain: 0.07, delay: 0.03, attack: 0.008 });
    },

    playCameraShutter() {
      // Realistic double mechanical camera shutter click
      noise({ dur: 0.028, gain: 0.24, filterType: 'highpass', freq: 2200, q: 1.4, attack: 0.001 });
      tone({ freq: 1240, endFreq: 480, type: 'triangle', dur: 0.032, gain: 0.14, attack: 0.001 });
      noise({ dur: 0.024, gain: 0.18, delay: 0.055, filterType: 'highpass', freq: 2600, q: 1.5, attack: 0.001 });
    },

    playWrong() {
      // Warm non-harsh wooden double-tap for wrong quiz answer
      tone({ freq: 260, endFreq: 215, type: 'triangle', dur: 0.12, gain: 0.16, attack: 0.004, filterFreq: 900 });
      tone({ freq: 215, endFreq: 175, type: 'triangle', dur: 0.16, gain: 0.15, delay: 0.11, attack: 0.004, filterFreq: 800 });
    },

    playSeatSit(standing = false) {
      // Soft wooden bench settle / stand creak
      tone({ freq: standing ? 195 : 240, endFreq: standing ? 280 : 155, type: 'triangle', dur: 0.085, gain: 0.13, attack: 0.004, filterFreq: 820 });
      noise({ dur: 0.05, gain: 0.10, filterType: 'bandpass', freq: 920, endFreq: 540, q: 1.4 });
    },

    playArtifactPickup() {
      // Sparkling museum artifact discovery chime
      [659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        const d = i * 0.055;
        tone({ freq: f, type: 'triangle', dur: 0.36, gain: 0.13, delay: d, attack: 0.005, filterFreq: 3400 });
        tone({ freq: f * 2, type: 'sine', dur: 0.22, gain: 0.05, delay: d + 0.01, attack: 0.005 });
      });
    },

    playClick(variant = 'default') {
      const now = nowMs();
      if (now - lastClickAt < 35) return;
      lastClickAt = now;
      if (variant === 'back') {
        // Warm lower wooden knock for close/back/cancel/skip actions
        tone({ freq: 520, endFreq: 360, type: 'triangle', dur: 0.068, gain: 0.22, attack: 0.002, filterFreq: 1900 });
        noise({ dur: 0.022, gain: 0.12, filterType: 'bandpass', freq: 1650, q: 1.8, attack: 0.002 });
        return;
      }
      if (variant === 'primary') {
        // Crisp uplifting two-note chime-tap for primary confirm/action buttons
        tone({ freq: 640, endFreq: 880, type: 'triangle', dur: 0.065, gain: 0.24, attack: 0.002, filterFreq: 2600 });
        tone({ freq: 1174.66, endFreq: 1318.51, type: 'sine', dur: 0.075, gain: 0.14, delay: 0.024, attack: 0.003 });
        noise({ dur: 0.02, gain: 0.13, filterType: 'bandpass', freq: 2450, q: 2.0, attack: 0.002 });
        return;
      }
      // Crisp wooden-ceramic tactile UI tap clearly audible over festival BGM
      tone({ freq: 660, endFreq: 940, type: 'triangle', dur: 0.062, gain: 0.24, attack: 0.002, filterFreq: 2400 });
      tone({ freq: 1320, type: 'sine', dur: 0.048, gain: 0.11, attack: 0.002 });
      noise({ dur: 0.022, gain: 0.15, filterType: 'bandpass', freq: 2350, q: 2.0, attack: 0.002 });
    },

    getPlayCount: () => playCount,
    getLastPlayAt: () => lastPlayAt,

    unlock() {
      const ac = ensureAudio();
      if (ac && ac.state === 'suspended') void ac.resume().catch(() => undefined);
    },
    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled && glideWindGain && ctx) {
        glideWindGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
        glideWindOn = false;
      }
    },
    setVolume(nextVol) {
      volume = Math.max(0, Math.min(1, Number(nextVol) || 0));
      enabled = volume > 0.005;
      if (masterBus && ctx) masterBus.gain.setTargetAtTime(perceptualScale(), ctx.currentTime, 0.015);
      if (!enabled && glideWindGain && ctx) {
        glideWindGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
        glideWindOn = false;
      }
    },
    getVolume: () => volume,
    dispose() {
      if (glideWindSrc) {
        try { glideWindSrc.stop(); } catch { /* already stopped */ }
        glideWindSrc = null;
        glideWindFlt = null;
        glideWindGain = null;
        glideWindOn = false;
      }
      if (ctx) {
        void ctx.close().catch(() => undefined);
        ctx = null;
        masterBus = null;
        noiseBuffer = null;
      }
    },
  };
}
