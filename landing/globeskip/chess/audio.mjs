import { isSfxEnabled } from '../sfx.mjs';

let sharedCtx = null;

function getCtx() {
  if (typeof window === 'undefined' || !isSfxEnabled()) return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    if (!sharedCtx || sharedCtx.state === 'closed') sharedCtx = new Ctor();
    if (sharedCtx.state === 'suspended') sharedCtx.resume().catch(() => {});
    return sharedCtx;
  } catch {
    return null;
  }
}

function tone(ctx, freq, startOffset, duration, type = 'triangle', peak = 0.08, endFreq = null) {
  const t = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.015);
}

export function playChessMove() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 310, 0, 0.085, 'triangle', 0.09, 175);
}

export function playChessCapture() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 210, 0, 0.11, 'square', 0.06, 95);
  tone(ctx, 440, 0.015, 0.07, 'triangle', 0.05, 260);
}

export function playChessCastle() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 290, 0, 0.075, 'triangle', 0.08, 180);
  tone(ctx, 345, 0.09, 0.085, 'triangle', 0.085, 210);
}

export function playChessCheck() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 560, 0, 0.14, 'sine', 0.08, 520);
  tone(ctx, 840, 0.05, 0.16, 'triangle', 0.05, 780);
}

export function playChessPromote() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 440, 0, 0.12, 'triangle', 0.075);
  tone(ctx, 554.37, 0.08, 0.13, 'triangle', 0.075);
  tone(ctx, 659.25, 0.16, 0.22, 'triangle', 0.08);
}

export function playChessGameOver(outcome) {
  const ctx = getCtx();
  if (!ctx) return;
  if (outcome === 'win') {
    tone(ctx, 392, 0, 0.14, 'triangle', 0.075);
    tone(ctx, 493.88, 0.11, 0.14, 'triangle', 0.075);
    tone(ctx, 587.33, 0.22, 0.16, 'triangle', 0.08);
    tone(ctx, 783.99, 0.34, 0.34, 'triangle', 0.085);
  } else if (outcome === 'loss') {
    tone(ctx, 330, 0, 0.18, 'triangle', 0.065);
    tone(ctx, 293.66, 0.14, 0.2, 'triangle', 0.06);
    tone(ctx, 246.94, 0.28, 0.34, 'triangle', 0.055);
  } else {
    tone(ctx, 392, 0, 0.18, 'sine', 0.06);
    tone(ctx, 392, 0.16, 0.22, 'sine', 0.05);
  }
}

export function playChessPuzzleOk() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 523.25, 0, 0.12, 'triangle', 0.08);
  tone(ctx, 659.25, 0.09, 0.22, 'triangle', 0.08);
}

export function playChessPuzzleWrong() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 220, 0, 0.14, 'sawtooth', 0.04, 160);
}
