// Interactive 2.5D Portal Walk-Through Engine for Japan (/profil/jepang)
// Inspired by lab.dbit.one/atlas: smooth scroll/auto-play fly-through right through
// each symmetrical Japanese architectural portal, true 2.5D pointer parallax,
// real-time living 2D FX (sakura, incense smoke, Lake Ashi ripples, fireflies,
// twilight birds, ramen steam), and zero-clutter editorial captions.

export function createJapanPortalStage({
  stageEl,
  places,
  reducedMotion = false,
  onIndexChange,
  onProgressChange,
}) {
  // Build layered GPU canvas stage inside stageEl
  stageEl.innerHTML = `
    <canvas class="jp-portal-canvas" id="jp-portal-canvas" aria-hidden="true"></canvas>
    <canvas class="jp-fx-canvas" id="jp-fx-canvas" aria-hidden="true"></canvas>
  `;

  const mainCanvas = stageEl.querySelector('#jp-portal-canvas');
  const fxCanvas = stageEl.querySelector('#jp-fx-canvas');
  const ctx = mainCanvas.getContext('2d', { alpha: false });
  const fx = fxCanvas.getContext('2d');

  // Preload all 2D portal artworks
  const images = places.map(place => {
    const img = new Image();
    img.decoding = 'async';
    img.src = place.portalArt;
    return { img, ready: false, place };
  });
  images.forEach(entry => {
    entry.img.addEventListener('load', () => { entry.ready = true; });
    if (entry.img.complete && entry.img.naturalWidth > 0) entry.ready = true;
  });

  // Living 2D FX particles
  const particles = Array.from({ length: 46 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.04,
    vy: 0.02 + Math.random() * 0.05,
    size: 2.2 + Math.random() * 4.5,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5,
  }));

  const smokePuffs = Array.from({ length: 18 }, (_, i) => ({
    t: i / 18,
    drift: (Math.random() - 0.5) * 0.05,
    scale: 0.7 + Math.random() * 0.8,
  }));

  const birds = Array.from({ length: 5 }, (_, i) => ({
    x: Math.random(),
    y: 0.14 + Math.random() * 0.18,
    speed: 0.022 + Math.random() * 0.018,
    wingPhase: i * 1.4,
    size: 5 + Math.random() * 4,
  }));

  let w = 1280;
  let h = 720;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = window.innerWidth;
    h = window.innerHeight;
    mainCanvas.width = Math.round(w * dpr);
    mainCanvas.height = Math.round(h * dpr);
    fxCanvas.width = Math.round(w * dpr);
    fxCanvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Continuous walk-through physics state
  const maxProgress = places.length - 1;
  let targetProgress = 0;
  let currentProgress = 0;
  let lastReportedIdx = -1;
  let active = false;
  let autoWalk = false;
  let skyFilter = 'none'; // Optional Fuji sky mood CSS filter

  // Pointer 2.5D parallax state
  let targetPx = 0;
  let targetPy = 0;
  let px = 0;
  let py = 0;

  // Offscreen portal mask buffer (for clean aperture punch-through)
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d');

  function syncMaskSize() {
    const mw = Math.max(1, Math.round(w * 0.5));
    const mh = Math.max(1, Math.round(h * 0.5));
    if (maskCanvas.width !== mw || maskCanvas.height !== mh) {
      maskCanvas.width = mw;
      maskCanvas.height = mh;
    }
  }

  function drawCoverImage(targetCtx, img, cw, ch, scale, focusX, focusY, offsetX, offsetY, alpha = 1) {
    if (!img || !img.naturalWidth) return;
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const viewRatio = cw / ch;
    let drawW, drawH;
    if (viewRatio > imgRatio) {
      drawW = cw;
      drawH = cw / imgRatio;
    } else {
      drawH = ch;
      drawW = ch * imgRatio;
    }

    const scaledW = drawW * scale;
    const scaledH = drawH * scale;
    const fxPx = cw * focusX;
    const fyPx = ch * focusY;
    const x = fxPx - scaledW * focusX + offsetX;
    const y = fyPx - scaledH * focusY + offsetY;

    targetCtx.save();
    targetCtx.globalAlpha = alpha;
    targetCtx.drawImage(img, x, y, scaledW, scaledH);
    targetCtx.restore();
  }

  function drawLivingFx(place, nowSec, transitionBlend) {
    fx.clearRect(0, 0, w, h);
    if (reducedMotion) return;
    const kind = place.fxType || 'sakura';
    const vis = Math.max(0, 1 - transitionBlend * 1.4);
    if (vis <= 0.02) return;

    fx.save();
    fx.globalAlpha = vis;

    // 1. Shimmering water ripples (Fuji Lake Ashi)
    if (kind === 'water') {
      const waterTop = h * 0.67;
      for (let i = 0; i < 24; i++) {
        const ry = waterTop + (i / 24) * (h - waterTop);
        const waveW = (70 + Math.sin(nowSec * 1.4 + i * 0.9) * 45) * (0.6 + (i / 24));
        const rx = w * 0.5 + Math.sin(nowSec * 0.9 + i * 1.7) * (w * 0.12) - waveW * 0.5;
        fx.fillStyle = i % 3 === 0
          ? `rgba(248, 198, 128, ${0.14 * (1 - i / 32)})`
          : `rgba(180, 206, 255, ${0.11 * (1 - i / 32)})`;
        fx.fillRect(rx, ry, waveW, 1.6);
      }
    }

    // 2. Gliding twilight birds (Fuji & Nara)
    if (kind === 'water' || kind === 'birds') {
      fx.strokeStyle = 'rgba(18, 22, 42, 0.72)';
      fx.lineWidth = 1.6;
      fx.lineCap = 'round';
      for (const b of birds) {
        const bx = ((b.x + nowSec * b.speed) % 1.2 - 0.1) * w;
        const by = b.y * h + Math.sin(nowSec * 1.6 + b.wingPhase) * 8;
        const flap = Math.sin(nowSec * 6.2 + b.wingPhase) * b.size * 0.55;
        fx.beginPath();
        fx.moveTo(bx - b.size, by - flap);
        fx.quadraticCurveTo(bx - b.size * 0.4, by - b.size * 0.35, bx, by);
        fx.quadraticCurveTo(bx + b.size * 0.4, by - b.size * 0.35, bx + b.size, by - flap);
        fx.stroke();
      }
    }

    // 3. Soft rising incense smoke (Senso-ji) or warm ramen steam (Osaka)
    if (kind === 'smoke' || kind === 'steam') {
      const originX = w * (kind === 'steam' ? 0.5 : 0.5);
      const originY = h * (kind === 'steam' ? 0.68 : 0.74);
      for (const s of smokePuffs) {
        const p = (s.t + nowSec * (kind === 'steam' ? 0.11 : 0.07)) % 1;
        const sx = originX + Math.sin(p * 5 + s.drift * 80) * (18 + p * 34) + s.drift * w * 0.35;
        const sy = originY - p * h * (kind === 'steam' ? 0.28 : 0.34);
        const rad = (16 + p * 44) * s.scale;
        const alpha = Math.sin(p * Math.PI) * (kind === 'steam' ? 0.16 : 0.14);
        const grad = fx.createRadialGradient(sx, sy, 2, sx, sy, rad);
        grad.addColorStop(0, kind === 'steam'
          ? `rgba(255, 236, 206, ${alpha})`
          : `rgba(220, 218, 232, ${alpha})`);
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        fx.fillStyle = grad;
        fx.beginPath();
        fx.arc(sx, sy, rad, 0, Math.PI * 2);
        fx.fill();
      }
    }

    // 4. Sakura petals (Asakusa), golden fireflies (Fushimi Inari), or autumn leaves (Nara)
    for (const pt of particles) {
      if (kind === 'fireflies') {
        const fxX = ((pt.x + Math.sin(nowSec * 0.45 + pt.phase) * 0.04 + 1) % 1) * w;
        const fxY = ((pt.y - nowSec * 0.015 + Math.cos(nowSec * 0.6 + pt.phase) * 0.03 + 2) % 1) * h;
        const glow = (0.45 + 0.55 * Math.sin(nowSec * 2.8 + pt.phase)) * pt.alpha;
        const rad = pt.size * 2.1;
        const g = fx.createRadialGradient(fxX, fxY, 0.5, fxX, fxY, rad);
        g.addColorStop(0, `rgba(255, 224, 148, ${glow})`);
        g.addColorStop(1, 'rgba(255, 180, 80, 0)');
        fx.fillStyle = g;
        fx.beginPath();
        fx.arc(fxX, fxY, rad, 0, Math.PI * 2);
        fx.fill();
      } else if (kind === 'sakura' || kind === 'birds') {
        const pxPos = ((pt.x + nowSec * (0.018 + pt.vx) + Math.sin(nowSec + pt.phase) * 0.02 + 2) % 1) * w;
        const pyPos = ((pt.y + nowSec * pt.vy * 0.72) % 1) * h;
        fx.save();
        fx.translate(pxPos, pyPos);
        fx.rotate(nowSec * 0.9 + pt.phase);
        fx.fillStyle = kind === 'birds'
          ? `rgba(224, 134, 78, ${pt.alpha * 0.65})`
          : `rgba(248, 206, 214, ${pt.alpha * 0.72})`;
        fx.beginPath();
        fx.ellipse(0, 0, pt.size * 1.15, pt.size * 0.58, 0, 0, Math.PI * 2);
        fx.fill();
        fx.restore();
      }
    }

    // 5. Subtle warm lantern breathing shimmer near portal sides
    const flicker = 0.055 + Math.sin(nowSec * 4.3) * 0.018 + Math.sin(nowSec * 7.1) * 0.01;
    const warmGrad = fx.createRadialGradient(w * 0.5, h * 0.58, 20, w * 0.5, h * 0.58, w * 0.45);
    warmGrad.addColorStop(0, `rgba(255, 184, 96, ${flicker})`);
    warmGrad.addColorStop(1, 'rgba(255, 184, 96, 0)');
    fx.fillStyle = warmGrad;
    fx.fillRect(0, 0, w, h);

    fx.restore();
  }

  let rafId = 0;
  let lastTime = performance.now();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.005, (now - lastTime) / 1000));
    lastTime = now;

    if (!active) return;

    if (autoWalk && !reducedMotion) {
      targetProgress += dt * 0.19;
      if (targetProgress >= maxProgress) {
        targetProgress = maxProgress;
        autoWalk = false;
      }
    }

    targetProgress = Math.max(0, Math.min(maxProgress, targetProgress));
    const ease = reducedMotion ? 1 : 1 - Math.exp(-dt * 6.4);
    currentProgress += (targetProgress - currentProgress) * ease;
    if (Math.abs(targetProgress - currentProgress) < 0.0005) currentProgress = targetProgress;

    px += (targetPx - px) * (1 - Math.exp(-dt * 6));
    py += (targetPy - py) * (1 - Math.exp(-dt * 6));

    const nearest = Math.round(currentProgress);
    if (nearest !== lastReportedIdx) {
      lastReportedIdx = nearest;
      onIndexChange?.(nearest);
    }
    onProgressChange?.(currentProgress);

    // Render continuous Portal Fly-Through Frame k -> Frame k+1
    const k = Math.min(maxProgress, Math.floor(currentProgress));
    const t = Math.max(0, Math.min(1, currentProgress - k));
    const cur = images[k];
    const next = images[Math.min(maxProgress, k + 1)];

    ctx.fillStyle = '#0c0f1c';
    ctx.fillRect(0, 0, w, h);

    // Subtle zoom breathing when resting
    const idleBreath = reducedMotion ? 0 : Math.sin(now * 0.0006) * 0.012;
    const focusX = cur.place.portalFocus?.[0] ?? 0.5;
    const focusY = cur.place.portalFocus?.[1] ?? 0.62;

    if (t <= 0.001 || k === maxProgress) {
      // Resting cleanly inside current portal frame with 2.5D pointer parallax
      mainCanvas.style.filter = cur.place.id === 'fuji' ? skyFilter : 'none';
      drawCoverImage(ctx, cur.img, w, h, 1.04 + idleBreath, focusX, focusY, -px * 22, -py * 14, 1);
      drawLivingFx(cur.place, now / 1000, 0);
    } else {
      mainCanvas.style.filter = (t > 0.5 ? next.place.id : cur.place.id) === 'fuji' ? skyFilter : 'none';

      // Layer 1 (Back): Incoming scene emerging smoothly through the portal opening
      const nextScale = 0.84 + 0.2 * t + idleBreath;
      const nextAlpha = Math.min(1, 0.28 + t * 0.95);
      drawCoverImage(ctx, next.img, w, h, nextScale, 0.5, 0.56, -px * 10, -py * 6, nextAlpha);

      // Layer 2 (Front): Outgoing gate zooming dramatically past the camera as an open archway!
      syncMaskSize();
      const mw = maskCanvas.width;
      const mh = maskCanvas.height;
      maskCtx.clearRect(0, 0, mw, mh);

      // Exponential zoom curve so you accelerate smoothly through the doorway
      const outScale = Math.pow(3.45, Math.pow(t, 1.08));
      const outAlpha = Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.52) / 0.48), 1.4));
      drawCoverImage(maskCtx, cur.img, mw, mh, outScale, focusX, focusY, -px * 16, -py * 10, 1);

      // Punch a soft feathered archway aperture right at the gate opening so the next world shows through!
      const apertureProgress = Math.max(0, Math.min(1, (t - 0.04) / 0.72));
      if (apertureProgress > 0) {
        const cx = mw * focusX - px * 8;
        const cy = mh * focusY - py * 5;
        const rx = mw * (0.08 + apertureProgress * 0.68);
        const ry = mh * (0.14 + apertureProgress * 0.76);
        maskCtx.save();
        maskCtx.globalCompositeOperation = 'destination-out';
        maskCtx.translate(cx, cy);
        maskCtx.scale(rx, ry);
        const hole = maskCtx.createRadialGradient(0, 0, 0.22, 0, 0, 1);
        hole.addColorStop(0, 'rgba(0,0,0,1)');
        hole.addColorStop(0.68, 'rgba(0,0,0,0.92)');
        hole.addColorStop(1, 'rgba(0,0,0,0)');
        maskCtx.fillStyle = hole;
        maskCtx.beginPath();
        maskCtx.arc(0, 0, 1, 0, Math.PI * 2);
        maskCtx.fill();
        maskCtx.restore();
      }

      if (outAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = outAlpha;
        ctx.drawImage(maskCanvas, 0, 0, w, h);
        ctx.restore();
      }

      // Subtle atmospheric twilight glow flash right as you pass through the threshold
      const mistPeak = Math.sin(t * Math.PI) * 0.16;
      const mist = ctx.createRadialGradient(w * focusX, h * focusY, 10, w * focusX, h * focusY, w * 0.55);
      mist.addColorStop(0, `rgba(246, 196, 130, ${mistPeak})`);
      mist.addColorStop(1, 'rgba(12, 15, 28, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);

      drawLivingFx(t > 0.5 ? next.place : cur.place, now / 1000, Math.sin(t * Math.PI));
    }
  }

  rafId = requestAnimationFrame(tick);

  // Pointer 2.5D parallax tracking
  function onPointerMove(e) {
    if (!active || reducedMotion) return;
    targetPx = (e.clientX / Math.max(1, w) - 0.5) * 2;
    targetPy = (e.clientY / Math.max(1, h) - 0.5) * 2;
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  // Touch swipe vertical/horizontal walk-through
  let touchY = 0;
  stageEl.addEventListener('touchstart', e => {
    if (!active || !e.touches.length) return;
    touchY = e.touches[0].clientY;
    autoWalk = false;
  }, { passive: true });
  stageEl.addEventListener('touchmove', e => {
    if (!active || !e.touches.length) return;
    const dy = touchY - e.touches[0].clientY;
    touchY = e.touches[0].clientY;
    targetProgress = Math.max(0, Math.min(maxProgress, targetProgress + dy * 0.0032));
  }, { passive: true });

  return {
    setActive(flag) {
      active = Boolean(flag);
      if (!active) autoWalk = false;
    },
    jumpTo(index, { immediate = false } = {}) {
      autoWalk = false;
      const clamped = Math.max(0, Math.min(maxProgress, index));
      targetProgress = clamped;
      if (immediate) {
        currentProgress = clamped;
        lastReportedIdx = Math.round(clamped);
        onIndexChange?.(lastReportedIdx);
      }
    },
    nudge(delta) {
      autoWalk = false;
      targetProgress = Math.max(0, Math.min(maxProgress, targetProgress + delta));
    },
    step(dir) {
      autoWalk = false;
      const base = Math.round(targetProgress);
      targetProgress = Math.max(0, Math.min(maxProgress, base + dir));
    },
    setAutoWalk(flag) {
      autoWalk = Boolean(flag);
      if (autoWalk && currentProgress >= maxProgress - 0.05) {
        targetProgress = 0;
        currentProgress = 0;
      }
    },
    isAutoWalk: () => autoWalk,
    setSkyFilter(filterCss) {
      skyFilter = filterCss || 'none';
    },
    getProgress: () => currentProgress,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    },
  };
}
