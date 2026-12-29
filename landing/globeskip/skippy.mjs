export const SKIPPY_SPRITE_URLS = {
  idle: '/landing/globeskip/mascot/skippy-idle.png',
  hop: '/landing/globeskip/mascot/skippy-hop.png',
  celebrate: '/landing/globeskip/mascot/skippy-celebrate.png',
  surprised: '/landing/globeskip/mascot/skippy-surprised.png',
};

const POSES = ['idle', 'hop', 'celebrate', 'surprised'];
const images = {};
const loaded = {};
const listeners = new Set();
let started = false;
let loadPromise = null;

export function preloadSkippy() {
  if (!started) {
    started = true;
    loadPromise = Promise.all(
      POSES.map(
        (pose) =>
          new Promise((resolve) => {
            const img = new window.Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              images[pose] = img;
              loaded[pose] = true;
              for (const fn of listeners) fn();
              resolve();
            };
            img.onerror = () => resolve();
            img.src = SKIPPY_SPRITE_URLS[pose];
          })
      )
    ).then(() => undefined);
  }
  return loadPromise ?? Promise.resolve();
}

export function onSkippyLoaded(fn) {
  listeners.add(fn);
  preloadSkippy();
  return () => listeners.delete(fn);
}

export function drawSkippy(ctx, x, y, hopY = 0, celebrating = false, alpha = 1, scale = 1, opts = {}) {
  preloadSkippy();
  const pose = opts?.pose ?? (celebrating ? 'celebrate' : hopY > 6.5 ? 'hop' : 'idle');
  const facing = opts?.facing === -1 ? -1 : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  if (scale !== 1) ctx.scale(scale, scale);

  const shadowScale = Math.max(0.5, 1 - hopY / 46);
  ctx.beginPath();
  ctx.ellipse(0, 3, 11.5 * shadowScale, 4.1 * shadowScale, 0, 0, 2 * Math.PI);
  ctx.fillStyle = 'rgba(11, 11, 11, 0.28)';
  ctx.fill();

  const img = (loaded[pose] ? images[pose] : undefined) ?? (loaded.idle ? images.idle : undefined);
  if (img) {
    ctx.save();
    ctx.translate(0, -hopY + 3);
    if (facing === -1) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -22, -44, 44, 44);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(0, -hopY - 12, 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffe600';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#0b0b0b';
    ctx.stroke();
  }
  ctx.restore();
}

export function drawRipple(ctx, x, y, progress, color, maxRadius = 32, sparkle = false) {
  const t = Math.max(0, Math.min(1, progress));
  const ease = 1 - Math.pow(1 - t, 3);
  const alpha = Math.max(0, 1 - t);
  ctx.save();
  ctx.globalAlpha = 0.85 * alpha;
  ctx.beginPath();
  ctx.arc(x, y, 5 + ease * maxRadius, 0, 2 * Math.PI);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4 * (1 - 0.5 * t);
  ctx.stroke();
  if (t < 0.7) {
    ctx.globalAlpha = (1 - t / 0.7) * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, 3 + 0.65 * maxRadius * ease, 0, 2 * Math.PI);
    ctx.strokeStyle = '#0b0b0b';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  if (sparkle) {
    const r = 10 + 0.85 * maxRadius * ease;
    ctx.globalAlpha = alpha;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 6;
      const sx = x + Math.cos(angle) * r;
      const sy = y + Math.sin(angle) * r;
      ctx.fillStyle = i % 2 === 0 ? '#ffe600' : color;
      ctx.strokeStyle = '#0b0b0b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8 * (1 - 0.4 * t), 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}
