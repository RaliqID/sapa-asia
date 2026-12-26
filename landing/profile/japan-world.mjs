// Japan Editorial World Engine for /profil/jepang
// Continuous Mizuhiki vermilion scroll thread, damped inertial smooth scroll
// with velocity-reactive 2-layer sakura/rain physics, multi-plane hero parallax,
// shoji photo curtain reveals, kanji watermark drift, and Chochin lantern glow.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const SVG_NS = 'http://www.w3.org/2000/svg';

// ============================================================================
// 1. DAMPED INERTIAL SMOOTH SCROLL WITH REAL VELOCITY TELEMETRY
// ============================================================================
function createSmoothScroller(onFrame) {
  let currentY = window.scrollY;
  let targetY = window.scrollY;
  let velocity = 0;
  let rafId = 0;
  let lastNow = 0;
  let isDriving = false;

  const getMaxScroll = () =>
    Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  function tick(now) {
    rafId = 0;
    const dt = lastNow ? Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;

    const maxY = getMaxScroll();
    targetY = Math.max(0, Math.min(maxY, targetY));

    const prevY = currentY;
    const ease = 1 - Math.exp(-dt * 8.2);
    currentY += (targetY - currentY) * ease;
    const instVel = (currentY - prevY) / dt;
    velocity += (instVel - velocity) * Math.min(1, dt * 10);

    if (Math.abs(targetY - currentY) < 0.45 && Math.abs(velocity) < 6) {
      currentY = targetY;
      velocity = 0;
      window.scrollTo(0, Math.round(currentY));
      onFrame(currentY, 0);
      isDriving = false;
      return;
    }

    window.scrollTo(0, currentY);
    onFrame(currentY, Math.max(-1800, Math.min(1800, velocity)));
    rafId = requestAnimationFrame(tick);
  }

  function startDrive() {
    isDriving = true;
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function stopDrive() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    isDriving = false;
    currentY = window.scrollY;
    targetY = currentY;
    velocity = 0;
  }

  window.addEventListener('wheel', e => {
    if (reducedMotion.matches || e.ctrlKey) return;
    if (document.body.dataset.jpLightbox === 'open') return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4) return;

    e.preventDefault();
    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 34;
    else if (e.deltaMode === 2) delta *= window.innerHeight * 0.85;

    if (!isDriving) {
      currentY = window.scrollY;
      targetY = currentY;
    }
    targetY = Math.max(0, Math.min(getMaxScroll(), targetY + delta * 0.94));
    startDrive();
  }, { passive: false });

  window.addEventListener('pointerdown', stopDrive, { passive: true });
  window.addEventListener('touchstart', stopDrive, { passive: true });
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
      stopDrive();
    }
  }, { passive: true });

  let lastNativeY = window.scrollY;
  let lastNativeTime = performance.now();
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!isDriving) {
      const now = performance.now();
      const dt = Math.max(0.016, (now - lastNativeTime) / 1000);
      const v = Math.max(-1400, Math.min(1400, (y - lastNativeY) / dt));
      lastNativeY = y;
      lastNativeTime = now;
      currentY = y;
      targetY = y;
      onFrame(y, v);
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    targetY = Math.min(targetY, getMaxScroll());
    onFrame(window.scrollY, 0);
  }, { passive: true });

  return {
    scrollToElement(el, offset = 40) {
      if (!el) return;
      const top = Math.max(0, Math.min(getMaxScroll(), el.getBoundingClientRect().top + window.scrollY - offset));
      if (reducedMotion.matches) {
        window.scrollTo(0, top);
        onFrame(top, 0);
        return;
      }
      currentY = window.scrollY;
      targetY = top;
      startDrive();
    },
    refresh() {
      onFrame(window.scrollY, 0);
    },
  };
}

// ============================================================================
// 2. PROCEDURAL JAPANESE SOUND ENGINE (Furin Wind Chimes, Rain, Wood Clack)
// ============================================================================
function createJapanAudio() {
  let ctx = null;
  let master = null;
  let rainNode = null;
  let rainGain = null;
  let chimeTimer = 0;
  let enabled = false;
  let mood = 'dusk';

  function ensure() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      const len = Math.floor(ctx.sampleRate * 2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.950 * b2 + w * 0.048;
        out[i] = (b0 + b1 + b2 + w * 0.015) * 0.56;
      }
      rainNode = ctx.createBufferSource();
      rainNode.buffer = buf;
      rainNode.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 920;
      filter.Q.value = 0.65;

      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0001;

      rainNode.connect(filter);
      filter.connect(rainGain);
      rainGain.connect(master);
      rainNode.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function playFurinChime() {
    if (!ctx || !master || !enabled || document.hidden) return;
    const now = ctx.currentTime;
    const notes = mood === 'night'
      ? [220, 293.66, 329.63]
      : [659.25, 739.99, 880, 987.77, 1174.66];
    const freq = notes[Math.floor(Math.random() * notes.length)];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    const gOver = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.value = freq;
    overtone.type = 'sine';
    overtone.frequency.value = freq * (mood === 'night' ? 2.01 : 2.75);
    gOver.gain.value = mood === 'night' ? 0.14 : 0.22;

    const peak = mood === 'night' ? 0.075 : 0.068;
    const decay = mood === 'night' ? 3.0 : 1.65;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(gain);
    overtone.connect(gOver);
    gOver.connect(gain);
    gain.connect(master);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + decay + 0.05);
    overtone.stop(now + decay + 0.05);
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    if (!enabled) return;
    const delay = mood === 'night' ? (4600 + Math.random() * 4800) : (2200 + Math.random() * 3200);
    chimeTimer = window.setTimeout(() => {
      playFurinChime();
      scheduleChime();
    }, delay);
  }

  function syncMoodGain() {
    if (!ctx || !rainGain) return;
    const now = ctx.currentTime;
    rainGain.gain.setTargetAtTime(enabled && mood === 'night' ? 0.2 : 0.0001, now, 0.35);
  }

  return {
    async toggle() {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      enabled = !enabled;
      const now = ctx.currentTime;
      master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, now, 0.2);
      syncMoodGain();
      if (enabled) {
        playFurinChime();
        scheduleChime();
      } else {
        clearTimeout(chimeTimer);
      }
      return enabled;
    },
    setMood(nextMood) {
      mood = nextMood;
      syncMoodGain();
      if (enabled) {
        playFurinChime();
        scheduleChime();
      }
    },
    playWoodClack() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.07;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320 + i * 55, t);
        osc.frequency.exponentialRampToValueAtTime(130, t + 0.05);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.08, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.06);
      }
    },
    playStampThud() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.14);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.18, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    },
  };
}

// ============================================================================
// 3. 2-LAYER DEPTH AMBIENT CANVAS (Scroll-Velocity Wind Physics!)
// ============================================================================
function mountAmbientCanvas() {
  const canvas = document.createElement('canvas');
  canvas.className = 'jp-ambient-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setMood() {}, setScrollVelocity() {} };

  let w = 0, h = 0, dpr = 1;
  let mood = 'dusk';
  let windBias = 0;
  let scrollGust = 0;
  let rafId = 0;
  let lastNow = 0;

  function resize() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', e => {
    windBias = ((e.clientX / Math.max(1, w)) - 0.5) * 28;
  }, { passive: true });

  // 18 crisp far petals + 8 soft near foreground bokeh petals
  const petals = Array.from({ length: 26 }, (_, i) => {
    const near = i >= 18;
    return {
      near,
      x: Math.random() * w,
      y: Math.random() * h,
      size: near ? (9 + (i % 3) * 3.2) : (4.2 + (i % 4) * 1.4),
      vx: near ? (16 + Math.random() * 18) : (9 + Math.random() * 13),
      vy: near ? (24 + Math.random() * 18) : (14 + Math.random() * 12),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * (near ? 1.5 : 1.0),
      phase: Math.random() * Math.PI * 2,
      alpha: near ? (0.14 + (i % 3) * 0.04) : (0.24 + (i % 4) * 0.06),
    };
  });

  // 44 distant rain streaks + 16 near brighter rain streaks
  const drops = Array.from({ length: 60 }, (_, i) => {
    const near = i >= 44;
    return {
      near,
      x: Math.random() * w,
      y: Math.random() * h,
      len: near ? (20 + Math.random() * 18) : (10 + Math.random() * 14),
      speed: near ? (560 + Math.random() * 240) : (360 + Math.random() * 180),
      alpha: near ? (0.20 + Math.random() * 0.14) : (0.09 + Math.random() * 0.13),
    };
  });

  function draw(now) {
    rafId = 0;
    if (document.hidden || reducedMotion.matches) return;
    const dt = lastNow ? Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    // Smoothly decay scroll wind gust back to calm breeze
    scrollGust *= Math.exp(-dt * 4.2);

    ctx.clearRect(0, 0, w, h);

    if (mood === 'night') {
      ctx.strokeStyle = '#c8dff8';
      for (const d of drops) {
        const depth = d.near ? 1.4 : 0.85;
        const slant = 38 + windBias * 0.55 + scrollGust * 0.04 * depth;
        d.x -= slant * dt;
        d.y += (d.speed - scrollGust * 0.14 * depth) * dt;
        if (d.y > h + 28) { d.y = -24; d.x = Math.random() * (w + 160); }
        if (d.y < -36) { d.y = h + 20; d.x = Math.random() * w; }
        if (d.x < -40) d.x = w + 40;
        if (d.x > w + 40) d.x = -30;
        ctx.lineWidth = d.near ? 1.35 : 0.9;
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - (d.near ? 3.8 : 2.4), d.y + d.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      const fill = mood === 'dusk' ? '#eba97a' : '#f2bccb';
      for (const p of petals) {
        const depth = p.near ? 1.65 : 0.95;
        p.phase += dt * (1.05 + Math.min(1.6, Math.abs(scrollGust) * 0.0015));
        p.x += (p.vx + Math.sin(p.phase) * 14 + windBias * 0.55 + scrollGust * 0.055 * depth) * dt;
        p.y += (p.vy - scrollGust * 0.16 * depth) * dt;
        p.rot += (p.vrot + scrollGust * 0.0012) * dt;

        if (p.y > h + 30) { p.y = -24; p.x = Math.random() * w; }
        if (p.y < -30) { p.y = h + 24; p.x = Math.random() * w; }
        if (p.x > w + 30) p.x = -24;
        if (p.x < -30) p.x = w + 24;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.56 + 0.44 * Math.abs(Math.sin(p.phase)));
        ctx.globalAlpha = p.alpha;
        if (p.near) {
          // Soft bokeh halo for foreground petals
          ctx.shadowColor = fill;
          ctx.shadowBlur = 7;
        }
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.55, p.size * 0.78, p.size * 0.65, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.78, p.size * 0.65, -p.size * 0.85, -p.size * 0.55, 0, -p.size);
        ctx.fill();
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(draw);
  }

  function start() {
    if (!rafId && !reducedMotion.matches) {
      lastNow = 0;
      rafId = requestAnimationFrame(draw);
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) start();
  });
  start();

  return {
    setMood(next) {
      mood = next;
      start();
    },
    setScrollVelocity(vel) {
      if (Math.abs(vel) > Math.abs(scrollGust)) {
        scrollGust = vel;
      }
    },
  };
}

// ============================================================================
// 4. CHOCHIN LANTERN POINTER GLOW (Warm atmospheric light on Dusk / Night)
// ============================================================================
function mountLanternGlow() {
  if (reducedMotion.matches) return;
  const glow = document.createElement('div');
  glow.className = 'jp-lantern-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);

  let tx = window.innerWidth * 0.5;
  let ty = window.innerHeight * 0.4;
  let cx = tx;
  let cy = ty;
  let rafId = 0;

  function step() {
    rafId = 0;
    cx += (tx - cx) * 0.1;
    cy += (ty - cy) * 0.1;
    glow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    if (Math.hypot(tx - cx, ty - cy) > 0.6) {
      rafId = requestAnimationFrame(step);
    }
  }

  window.addEventListener('pointermove', e => {
    tx = e.clientX;
    ty = e.clientY;
    glow.classList.add('is-active');
    if (!rafId) rafId = requestAnimationFrame(step);
  }, { passive: true });
}

// ============================================================================
// 5. CONTINUOUS MIZUHIKI VERMILION SILK SCROLL THREAD (Tali Versi Jepang!)
// ============================================================================
function mountMizuhikiThread() {
  const layer = document.createElement('div');
  layer.className = 'jp-mizuhiki-layer';
  layer.setAttribute('aria-hidden', 'true');

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'jp-mizuhiki-svg');

  const guidePath = document.createElementNS(SVG_NS, 'path');
  guidePath.setAttribute('class', 'jp-mizuhiki-guide');

  const goldPath = document.createElementNS(SVG_NS, 'path');
  goldPath.setAttribute('class', 'jp-mizuhiki-gold');

  const cordPath = document.createElementNS(SVG_NS, 'path');
  cordPath.setAttribute('class', 'jp-mizuhiki-cord');

  const nodesGroup = document.createElementNS(SVG_NS, 'g');

  const beadGroup = document.createElementNS(SVG_NS, 'g');
  const beadHalo = document.createElementNS(SVG_NS, 'circle');
  beadHalo.setAttribute('class', 'jp-mizuhiki-bead-halo');
  beadHalo.setAttribute('r', '13');
  const beadCore = document.createElementNS(SVG_NS, 'circle');
  beadCore.setAttribute('class', 'jp-mizuhiki-bead-core');
  beadCore.setAttribute('r', '4.8');
  beadGroup.append(beadHalo, beadCore);

  svg.append(guidePath, goldPath, cordPath, nodesGroup, beadGroup);
  layer.appendChild(svg);

  const tag = document.createElement('div');
  tag.className = 'jp-mizuhiki-tag';
  tag.innerHTML = '<b>一</b><span>Peta Jepang</span>';
  layer.appendChild(tag);

  document.body.appendChild(layer);

  let totalLen = 0;
  let waypoints = [];
  let startY = 0;
  let endY = 1000;
  let lastTagKey = '';

  const absTop = el => (el ? el.getBoundingClientRect().top + window.scrollY : 0);
  const absBottom = el => (el ? el.getBoundingClientRect().bottom + window.scrollY : 0);

  function rebuildPath() {
    layer.style.height = '0px';
    const W = document.documentElement.clientWidth;
    const H = document.body.offsetHeight;
    layer.style.height = `${H}px`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const hero = document.querySelector('.profile-hero');
    const sidebar = document.querySelector('.profile-sidebar');
    const facts = document.querySelector('.jp-facts-strip');
    const tempat = document.getElementById('tempat');
    const budaya = document.getElementById('budaya');
    const frasa = document.getElementById('frasa');
    const portal = document.getElementById('dalami');
    const gallery = document.querySelector('.photo-gallery');

    const sectionSpecs = [
      { el: sidebar, kanji: '一', label: 'Peta Jepang' },
      facts ? { el: facts, kanji: '二', label: 'Fakta Menarik' } : null,
      { el: tempat, kanji: '三', label: 'Kaminarimon' },
      { el: budaya, kanji: '四', label: 'Aula Senso-ji' },
      { el: frasa, kanji: '五', label: 'Sumimasen' },
      portal ? { el: portal, kanji: '六', label: 'Ruang Studi' } : null,
      { el: gallery, kanji: '七', label: 'Sungai Sumida' },
    ].filter(s => s && s.el);

    if (!hero || sectionSpecs.length < 2) return;

    const bodyBox = document.querySelector('.profile-body')?.getBoundingClientRect();
    const wide = W >= 1024 && bodyBox && bodyBox.left >= 52;
    const leftX = wide ? Math.max(24, bodyBox.left * 0.48) : 14;
    const rightX = wide ? Math.min(W - 24, bodyBox.right + (W - bodyBox.right) * 0.52) : 14;
    const midX = W * 0.5;

    startY = Math.max(0, absBottom(hero) - 16);
    endY = absBottom(sectionSpecs[sectionSpecs.length - 1].el) - 24;

    const buildCurve = (dx = 0) => {
      if (!wide) return `M ${(leftX + dx).toFixed(1)} ${startY.toFixed(1)} L ${(leftX + dx).toFixed(1)} ${endY.toFixed(1)}`;
      const segs = [`M ${(midX + dx).toFixed(1)} ${startY.toFixed(1)}`];
      let prevX = midX;
      let prevBot = startY;
      sectionSpecs.forEach((spec, idx) => {
        const x = idx % 2 === 0 ? leftX : rightX;
        const top = absTop(spec.el) + 32;
        const bot = Math.max(top + 56, absBottom(spec.el) - 28);
        const gapY = idx === 0 ? startY + 32 : (prevBot + top) * 0.5;
        segs.push(`C ${(prevX + dx).toFixed(1)} ${gapY.toFixed(1)}, ${(x + dx).toFixed(1)} ${gapY.toFixed(1)}, ${(x + dx).toFixed(1)} ${top.toFixed(1)}`);
        segs.push(`L ${(x + dx).toFixed(1)} ${bot.toFixed(1)}`);
        prevX = x;
        prevBot = bot;
      });
      return segs.join(' ');
    };

    const d = buildCurve(0);
    const goldD = buildCurve(4.5);

    waypoints = sectionSpecs.map((spec, idx) => {
      const side = wide ? (idx % 2 === 0 ? 'left' : 'right') : 'left';
      return {
        kanji: spec.kanji,
        label: spec.label,
        x: side === 'left' ? leftX : rightX,
        y: absTop(spec.el) + 56,
        side,
      };
    });

    guidePath.setAttribute('d', d);
    cordPath.setAttribute('d', d);
    goldPath.setAttribute('d', goldD);

    totalLen = cordPath.getTotalLength();
    cordPath.style.strokeDasharray = `${totalLen}`;
    goldPath.style.strokeDasharray = `${totalLen}`;

    nodesGroup.replaceChildren();
    for (const wp of waypoints) {
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'jp-mizuhiki-node');
      g.setAttribute('transform', `translate(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`);

      const ripple = document.createElementNS(SVG_NS, 'circle');
      ripple.setAttribute('class', 'jp-mizuhiki-node-ripple');
      ripple.setAttribute('r', '14');

      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('class', 'jp-mizuhiki-node-ring');
      ring.setAttribute('r', '14');

      const txt = document.createElementNS(SVG_NS, 'text');
      txt.setAttribute('class', 'jp-mizuhiki-node-kanji');
      txt.textContent = wp.kanji;

      g.append(ripple, ring, txt);
      nodesGroup.appendChild(g);
      wp.el = g;
    }
  }

  // Binary search along SVG path to match exact eye-level Y coordinate
  function findLengthForY(targetY) {
    if (totalLen <= 0) return 0;
    let lo = 0;
    let hi = totalLen;
    for (let i = 0; i < 13; i++) {
      const mid = (lo + hi) * 0.5;
      const pt = cordPath.getPointAtLength(mid);
      if (pt.y < targetY) lo = mid;
      else hi = mid;
    }
    return (lo + hi) * 0.5;
  }

  function update(scrollY) {
    if (totalLen <= 0) return;
    const focusY = scrollY + window.innerHeight * 0.55;
    const clampedY = Math.max(startY, Math.min(endY, focusY));
    const drawnLen = focusY <= startY ? 0 : (focusY >= endY ? totalLen : findLengthForY(clampedY));

    const offset = Math.max(0, totalLen - drawnLen);
    cordPath.style.strokeDashoffset = `${offset.toFixed(1)}`;
    goldPath.style.strokeDashoffset = `${offset.toFixed(1)}`;

    const pt = cordPath.getPointAtLength(drawnLen);
    beadGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
    const showBead = scrollY > window.innerHeight * 0.16 && focusY < endY + 220;
    beadGroup.style.opacity = showBead ? '1' : '0';

    let activeWp = waypoints[0];
    for (const wp of waypoints) {
      const passed = focusY >= wp.y - 10;
      wp.el?.classList.toggle('is-passed', passed);
      if (passed) activeWp = wp;
    }

    if (showBead && activeWp && window.innerWidth >= 1024) {
      if (lastTagKey !== activeWp.kanji) {
        lastTagKey = activeWp.kanji;
        tag.innerHTML = `<b>${activeWp.kanji}</b><span>${activeWp.label}</span>`;
      }
      const onRight = pt.x > window.innerWidth * 0.55;
      const tagX = onRight ? Math.max(12, pt.x - 142) : Math.min(window.innerWidth - 150, pt.x + 20);
      tag.style.transform = `translate3d(${tagX.toFixed(1)}px, ${(pt.y - 12).toFixed(1)}px, 0)`;
      tag.classList.add('is-visible');
    } else {
      tag.classList.remove('is-visible');
    }
  }

  rebuildPath();
  update(window.scrollY);

  let resizeTimer = 0;
  const scheduleRebuild = () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      rebuildPath();
      update(window.scrollY);
    }, 80);
  };
  window.addEventListener('resize', scheduleRebuild, { passive: true });
  window.addEventListener('load', scheduleRebuild, { once: true });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(scheduleRebuild);
    ro.observe(document.body);
  }

  return { update, rebuild: scheduleRebuild };
}

// ============================================================================
// 6. BOOT JAPAN EDITORIAL WORLD
// ============================================================================
function bootJapanWorld() {
  document.body.classList.add('world-jpn');
  document.body.dataset.jpMood = 'dusk';

  const audio = createJapanAudio();
  const ambient = mountAmbientCanvas();
  mountLanternGlow();

  // A. Ultra-thin 2px Vermilion Reading Progress Hairline
  const progressLine = document.createElement('div');
  progressLine.className = 'jp-progress-line';
  progressLine.setAttribute('aria-hidden', 'true');
  progressLine.innerHTML = '<div class="jp-progress-fill"></div>';
  document.body.appendChild(progressLine);
  const progressFill = progressLine.firstElementChild;

  // B. Swift Lacquer Noren Opening
  if (!reducedMotion.matches) {
    const noren = document.createElement('div');
    noren.className = 'jp-noren';
    noren.setAttribute('aria-hidden', 'true');
    noren.innerHTML = `
      <div class="jp-noren-half jp-noren-half--l"><span class="jp-noren-mark">日本</span></div>
      <div class="jp-noren-half jp-noren-half--r"><span class="jp-noren-mark">浅草</span></div>
    `;
    document.body.appendChild(noren);
    window.setTimeout(() => noren.classList.add('is-open'), 260);
    window.setTimeout(() => noren.classList.add('is-gone'), 1320);
  }

  // C. Quiet Floating Top Corners (No Top Bar, Zero Emojis)
  const cornerNav = document.createElement('nav');
  cornerNav.className = 'jp-corner-nav';
  cornerNav.setAttribute('aria-label', 'Navigasi cepat dan suasana Jepang');
  cornerNav.innerHTML = `
    <a class="jp-back-minimal" href="/dashboard" aria-label="Kembali ke Peta 3D Dashboard">&#8592; Peta 3D</a>
    <div class="jp-atmo-bar" role="group" aria-label="Suasana waktu Tokyo">
      <button type="button" class="jp-atmo-btn" data-set-mood="morning">朝 <span>Pagi</span></button>
      <button type="button" class="jp-atmo-btn is-active" data-set-mood="dusk">夕 <span>Senja</span></button>
      <button type="button" class="jp-atmo-btn" data-set-mood="night">夜 <span>Malam</span></button>
      <span class="jp-atmo-sep" aria-hidden="true"></span>
      <button type="button" class="jp-atmo-btn" id="jp-sound-toggle" aria-pressed="false" title="Suara lonceng angin Furin dan hujan Tokyo">音 <span>Suara</span></button>
    </div>
  `;
  document.body.appendChild(cornerNav);

  cornerNav.querySelectorAll('[data-set-mood]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.setMood;
      document.body.dataset.jpMood = m;
      ambient.setMood(m);
      audio.setMood(m);
      cornerNav.querySelectorAll('[data-set-mood]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });

  const soundBtn = cornerNav.querySelector('#jp-sound-toggle');
  soundBtn?.addEventListener('click', async () => {
    const on = await audio.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    const sp = soundBtn.querySelector('span');
    if (sp) sp.textContent = on ? 'Aktif' : 'Suara';
  });

  // D. Full-Bleed Photographic Hero + Multi-Plane Parallax + Vertical Scroll Cue
  const hero = document.querySelector('.profile-hero');
  const heroCopy = hero?.querySelector('.hero-copy');
  const leadFigure = hero?.querySelector('.photo-lead');
  const leadImg = leadFigure?.querySelector('img');
  const titleEl = document.getElementById('country-title');
  let tategaki = null;
  let scrollCue = null;

  if (hero && heroCopy && titleEl) {
    if (leadFigure && leadImg) {
      const vignette = document.createElement('div');
      vignette.className = 'jp-hero-vignette';
      vignette.setAttribute('aria-hidden', 'true');
      leadImg.after(vignette);
    }

    tategaki = document.createElement('div');
    tategaki.className = 'jp-tategaki';
    tategaki.setAttribute('aria-hidden', 'true');
    tategaki.textContent = '浅草・東京';
    hero.appendChild(tategaki);

    scrollCue = document.createElement('a');
    scrollCue.className = 'jp-hero-scroll-cue';
    scrollCue.href = '#peta';
    scrollCue.innerHTML = '<span>下へ · Susuri Asakusa</span><span class="jp-hero-scroll-stem" aria-hidden="true"></span>';
    hero.appendChild(scrollCue);

    const meta = document.createElement('div');
    meta.className = 'jp-meta-line';
    meta.innerHTML = `
      <span id="jp-tokyo-clock">Tokyo · JST</span>
      <span aria-hidden="true">·</span>
      <span>35.7° LU, 139.8° BT</span>
      <span aria-hidden="true">·</span>
      <span>5.785 km dari Jakarta</span>
    `;
    heroCopy.prepend(meta);

    const updateClock = () => {
      const clockEl = document.getElementById('jp-tokyo-clock');
      if (!clockEl) return;
      try {
        const now = new Date();
        const timeStr = new Intl.DateTimeFormat('id-ID', {
          timeZone: 'Asia/Tokyo',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(now);
        const hr = Number(new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Tokyo',
          hour: 'numeric',
          hour12: false,
        }).format(now));
        const part = hr < 11 ? 'Pagi' : hr < 15 ? 'Siang' : hr < 18 ? 'Sore' : 'Malam';
        clockEl.textContent = `Tokyo ${timeStr} JST · ${part}`;
      } catch {
        clockEl.textContent = 'Tokyo · UTC+9';
      }
    };
    updateClock();
    window.setInterval(updateClock, 30000);

    const headingRow = document.createElement('div');
    headingRow.className = 'jp-hero-heading-row';
    titleEl.replaceWith(headingRow);
    const hanko = document.createElement('span');
    hanko.className = 'jp-hanko-seal';
    hanko.setAttribute('aria-hidden', 'true');
    hanko.textContent = '日本';
    headingRow.append(titleEl, hanko);

    const entryBtn = heroCopy.querySelector('.profile-entry');
    if (entryBtn) {
      const actions = document.createElement('div');
      actions.className = 'jp-hero-actions';
      const missionLink = document.createElement('a');
      missionLink.className = 'jp-hero-mission-link';
      missionLink.href = '/dashboard?negara=JPN';
      missionLink.innerHTML = 'Misi Meja 3D &#8594;';
      entryBtn.replaceWith(actions);
      actions.append(entryBtn, missionLink);
    }
  }

  // Helper to wrap editorial text nodes into .jp-chapter-col beside .photo-in-story
  function structureSpread(sectionEl, photoFirst = false) {
    if (!sectionEl) return null;
    const photo = sectionEl.querySelector('.photo-in-story');
    const col = document.createElement('div');
    col.className = 'jp-chapter-col';
    const others = [...sectionEl.children].filter(el => el !== photo);
    for (const el of others) col.appendChild(el);
    sectionEl.replaceChildren();
    if (photo && photoFirst) {
      sectionEl.append(photo, col);
    } else if (photo) {
      sectionEl.append(col, photo);
    } else {
      sectionEl.append(col);
    }
    return col;
  }

  // E. 4 Bite-Sized Visual Fact Tiles right after Map + Basic Identity
  const sidebarEl = document.querySelector('.profile-sidebar');
  if (sidebarEl) {
    const facts = document.createElement('section');
    facts.className = 'jp-facts-strip';
    facts.setAttribute('aria-label', 'Fakta singkat Jepang');
    facts.innerHTML = `
      <div class="jp-facts-head">
        <span>Fakta Singkat Jepang</span>
        <small>4 hal unik yang paling sering bikin pelancong kaget</small>
      </div>
      <div class="jp-facts-grid">
        <article class="jp-fact-cell">
          <div class="jp-fact-thumb"><img src="/landing/profile/photos/JPN/senso-ji.webp" alt="Gerbang kuil Senso-ji di Asakusa" width="240" height="160" loading="lazy" decoding="async"></div>
          <div class="jp-fact-body">
            <span class="jp-fact-num">645 M</span>
            <strong>Lebih Tua dari Tokyo</strong>
            <p>Kuil Senso-ji berdiri seribu tahun sebelum Tokyo jadi ibu kota.</p>
          </div>
        </article>
        <article class="jp-fact-cell">
          <div class="jp-fact-thumb"><img src="/landing/profile/asakusa.jpg" alt="Lentera merah raksasa Kaminarimon" width="240" height="160" loading="lazy" decoding="async"></div>
          <div class="jp-fact-body">
            <span class="jp-fact-num">700 kg</span>
            <strong>Lentera Kaminarimon</strong>
            <p>Dirakit manual dari kertas washi oleh pengrajin Kyoto tiap 10 tahun.</p>
          </div>
        </article>
        <article class="jp-fact-cell">
          <div class="jp-fact-thumb"><img src="/landing/profile/photos/JPN/ojigi-etiquette.webp" alt="Ilustrasi tradisi membungkuk Ojigi di Asakusa" width="240" height="160" loading="lazy" decoding="async"></div>
          <div class="jp-fact-body">
            <span class="jp-fact-num">3 Sudut</span>
            <strong>Etika Bungkuk Ojigi</strong>
            <p>15° untuk sapaan ringan, 30° hormat standar, 45° hormat terdalam.</p>
          </div>
        </article>
        <article class="jp-fact-cell">
          <div class="jp-fact-thumb"><img src="/landing/profile/photos/JPN/ningyo-yaki.webp" alt="Kue Ningyo-yaki hangat khas Nakamise" width="240" height="160" loading="lazy" decoding="async"></div>
          <div class="jp-fact-body">
            <span class="jp-fact-num">0 Tip</span>
            <strong>Makan di Sisi Kios</strong>
            <p>Tidak perlu memberi tip, dan camilan dihabiskan dekat kios penjual.</p>
          </div>
        </article>
      </div>
    `;
    sidebarEl.after(facts);
  }

  // Helper: Attach interactive clickable hotspots right onto chapter photography!
  function attachHotspots(sectionEl, spots) {
    const fig = sectionEl?.querySelector('.photo-in-story');
    const img = fig?.querySelector('img');
    if (!fig || !img || !spots.length) return;
    fig.classList.add('jp-hotspot-stage');

    const card = document.createElement('div');
    card.className = 'jp-hotspot-card';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');

    let active = 0;
    const btns = spots.map((sp, idx) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `jp-hotspot-pin${idx === 0 ? ' is-active' : ''}`;
      b.style.left = `${sp.x}%`;
      b.style.top = `${sp.y}%`;
      b.textContent = String(idx + 1);
      b.setAttribute('aria-label', sp.title);
      b.addEventListener('click', e => {
        e.stopPropagation();
        active = idx;
        renderCard();
      });
      return b;
    });

    const renderCard = () => {
      const s = spots[active];
      btns.forEach((b, i) => b.classList.toggle('is-active', i === active));
      card.innerHTML = `
        <strong><span>${s.title}</span><em>Titik ${active + 1}/${spots.length} · Sentuh foto</em></strong>
        <p>${s.copy}</p>
      `;
    };
    renderCard();

    // Place buttons inside .jp-photo-frame once wrapped, or store for after wrap
    fig._jpHotspots = btns;
    fig.appendChild(card);
  }

  // F. Concise Visual Highlights (#tempat & #budaya) + Interactive Photo Hotspots
  const tempatSec = document.getElementById('tempat');
  const tempatCol = structureSpread(tempatSec, false);
  let mizuhikiRef = null;

  if (tempatCol) {
    const link = document.createElement('a');
    link.className = 'jp-deep-link';
    link.href = '/profil/jepang/jelajah';
    link.innerHTML = 'Eksplor Rute 4 Pos & Sejarah &#8594;';
    tempatCol.appendChild(link);
    attachHotspots(tempatSec, [
      { x: 50, y: 26, title: 'Atap Hozomon & Aula Senso-ji', copy: 'Ujung lorong Nakamise langsung mengarah ke gerbang dalam kuil tertua di Tokyo.' },
      { x: 22, y: 46, title: 'Deretan Kios Era Edo', copy: 'Hampir 90 kios tradisional menjual kipas lipat, yukata, dan ningyo-yaki hangat.' },
      { x: 76, y: 54, title: 'Etika Lorong Ramai', copy: 'Habiskan camilan di samping kios tempat membeli, bukan sambil berjalan.' },
    ]);
  }

  const budayaSec = document.getElementById('budaya');
  const budayaCol = structureSpread(budayaSec, true);
  if (budayaCol) {
    const link = document.createElement('a');
    link.className = 'jp-deep-link';
    link.href = '/profil/jepang/budaya';
    link.innerHTML = 'Coba Omikuji & Lab Ojigi &#8594;';
    budayaCol.appendChild(link);
    attachHotspots(budayaSec, [
      { x: 48, y: 34, title: 'Gerbang Kayu Merah (Shuin)', copy: 'Warna merah vermilion diyakini menjaga kawasan kuil dari energi buruk.' },
      { x: 32, y: 66, title: 'Jalur Samping Pengunjung', copy: 'Pengunjung berjalan rapi di tepi jalur sambil menurunkan volume suara.' },
      { x: 64, y: 48, title: 'Atap Melengkung Aula Utama', copy: 'Tepat di depan aula terdapat tungku dupa jokoro tempat warga mengibaskan asap.' },
    ]);
  }

  // G. Concise Phrase Teaser (#frasa) + Link to Dedicated Studio Bahasa
  const frasaSec = document.getElementById('frasa');
  if (frasaSec) {
    const speakJapanese = (text, rate = 0.92) => {
      if (!('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP';
        u.rate = rate;
        const voices = window.speechSynthesis.getVoices?.() || [];
        const ja = voices.find(v => v.lang?.toLowerCase().startsWith('ja'));
        if (ja) u.voice = ja;
        window.speechSynthesis.speak(u);
      } catch {}
    };

    const audioRow = frasaSec.querySelector('.phrase-audio-row');
    if (audioRow) {
      const slowBtn = document.createElement('button');
      slowBtn.type = 'button';
      slowBtn.className = 'jp-slow-btn';
      slowBtn.textContent = 'Pelan 0.7x';
      slowBtn.addEventListener('click', () => speakJapanese('すみません', 0.68));
      audioRow.appendChild(slowBtn);
    }

    const visualNote = document.createElement('div');
    visualNote.className = 'jp-frasa-visual';
    visualNote.innerHTML = `
      <img src="/landing/profile/photos/JPN/ramen-counter.webp" alt="Suasana kedai kayu Tokyo untuk mempraktikkan sapaan Sumimasen" width="420" height="280" loading="lazy" decoding="async">
      <div>
        <strong style="display:block;font-size:1rem;color:var(--jp-ink);margin-bottom:6px;">Praktik Langsung di 4 Situasi Tokyo</strong>
        <p style="margin:0 0 12px;font-size:.92rem;color:var(--jp-muted);line-height:1.58;">Mulai dari memesan di kedai ramen, bertanya arah di stasiun, hingga belanja oleh-oleh di Nakamise.</p>
        <a class="jp-deep-link" style="margin-top:0;" href="/profil/jepang/bahasa">Latihan 12 Frasa &amp; Simulasi Dialog &#8594;</a>
      </div>
    `;
    frasaSec.appendChild(visualNote);
  }

  // H. 3 Full-Bleed Visual Cover Cards ("Pilih Ruang Studi Jepang")
  const chaptersWrap = document.querySelector('.story-chapters');
  if (chaptersWrap) {
    let visited = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem('sapa-asia.jpn.rooms') || '[]');
      if (Array.isArray(raw)) visited = new Set(raw);
    } catch {}
    const expLink = chaptersWrap.querySelector('.expedition-link');

    const rooms = [
      {
        key: 'jelajah',
        num: '01',
        kanji: '旅',
        role: 'Tur Kamera Interaktif',
        title: 'Susuri Asakusa',
        href: '/profil/jepang/jelajah',
        photo: '/landing/profile/asakusa.jpg',
        desc: 'Langkahkan kamera dari Kaminarimon sampai tepi Sungai Sumida.',
      },
      {
        key: 'budaya',
        num: '02',
        kanji: '礼',
        role: 'Panggung Ritual & Etika',
        title: 'Kuil Senso-ji',
        href: '/profil/jepang/budaya',
        photo: '/landing/profile/photos/JPN/omikuji-ritual.webp',
        desc: 'Kocok tabung Omikuji, geser sudut Ojigi, dan cicip kudapan lokal.',
      },
      {
        key: 'bahasa',
        num: '03',
        kanji: '言',
        role: 'Simulasi Orang Pertama',
        title: 'Dialog Tokyo',
        href: '/profil/jepang/bahasa',
        photo: '/landing/profile/photos/JPN/ramen-counter.webp',
        desc: 'Berdiri langsung di kedai, stasiun, dan kuil untuk membalas warga lokal.',
      },
    ];

    const portal = document.createElement('section');
    portal.className = 'jp-portal-section';
    portal.id = 'dalami';
    portal.setAttribute('aria-label', 'Tiga ruang pengalaman Jepang');
    portal.innerHTML = `
      <div class="jp-portal-head">
        <div>
          <span class="chapter-type">Masuk Lebih Dalam</span>
          <h2>Tiga Pengalaman Interaktif Jepang</h2>
        </div>
        <span class="jp-portal-progress">${visited.size} dari 3 ruang dikunjungi</span>
      </div>
      <div class="jp-door-strip">
        ${rooms.map(r => {
          const done = visited.has(r.key);
          return `
            <a class="jp-door" href="${r.href}">
              <img class="jp-door-bg" src="${r.photo}" alt="${r.title}" width="640" height="420" loading="lazy" decoding="async">
              <div class="jp-door-scrim" aria-hidden="true"></div>
              <div class="jp-door-top">
                <span class="jp-door-num">${r.num}</span>
                <span class="jp-door-kanji" aria-hidden="true">${r.kanji}</span>
              </div>
              <div class="jp-door-bottom">
                <span class="jp-door-role">${r.role}</span>
                <h3>${r.title}</h3>
                <p>${r.desc}</p>
                <span class="jp-door-arrow">${done ? 'Masuk kembali' : 'Mulai masuk'} <span aria-hidden="true">&#8594;</span></span>
              </div>
            </a>
          `;
        }).join('')}
      </div>
      <div class="jp-portal-footer-row">
        <span style="font-size:.9rem;color:var(--jp-muted);">Atau langsung uji ketangkasanmu di diorama meja 3D.</span>
      </div>
    `;
    if (expLink) {
      portal.querySelector('.jp-portal-footer-row')?.appendChild(expLink);
    }
    chaptersWrap.appendChild(portal);
  }

  // I. Add Drifting Kanji Watermarks + Shoji Photo Curtain Frames + Masked Headings
  const kanjiTargets = [
    [tempatSec, '道'],
    [budayaSec, '祈'],
    [frasaSec, '言'],
    [document.querySelector('.photo-gallery'), '川'],
  ];
  const kanjiNodes = [];
  for (const [el, ch] of kanjiTargets) {
    if (!el) continue;
    const k = document.createElement('span');
    k.className = 'jp-bg-kanji';
    k.setAttribute('aria-hidden', 'true');
    k.textContent = ch;
    el.prepend(k);
    kanjiNodes.push({ parent: el, el: k });
  }

  const parallaxPhotos = [];
  document.querySelectorAll('.photo-in-story, .photo-supporting').forEach(fig => {
    const img = fig.querySelector('img');
    if (!img) return;
    const frame = document.createElement('div');
    frame.className = 'jp-photo-frame';
    if (!reducedMotion.matches) frame.classList.add('jp-curtain-init');
    img.replaceWith(frame);
    frame.appendChild(img);
    if (Array.isArray(fig._jpHotspots)) {
      for (const b of fig._jpHotspots) frame.appendChild(b);
    }
    parallaxPhotos.push({ frame, img });
  });

  // Mask-wrap chapter headlines & monumental Sumimasen for rising print reveal
  if (!reducedMotion.matches) {
    document.querySelectorAll('.story-chapter h2, #frasa .phrase > p:first-child').forEach(el => {
      const wrap = document.createElement('span');
      wrap.className = 'jp-mask-wrap';
      const inner = document.createElement('span');
      inner.className = 'jp-mask-inner';
      inner.textContent = el.textContent;
      wrap.appendChild(inner);
      el.replaceChildren(wrap);
    });
  }

  // J. Mount Continuous Mizuhiki Scroll Thread
  mizuhikiRef = mountMizuhikiThread();

  const chapters = [...document.querySelectorAll('.story-chapter')];
  if (!reducedMotion.matches) {
    chapters.forEach(c => c.classList.add('jp-reveal-init'));
  } else {
    parallaxPhotos.forEach(item => item.frame.classList.add('jp-curtain-in'));
  }

  function revealInViewport(vh) {
    for (const c of chapters) {
      if (c.classList.contains('jp-reveal-in')) continue;
      const r = c.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) c.classList.add('jp-reveal-in');
    }
    for (const item of parallaxPhotos) {
      if (item.frame.classList.contains('jp-curtain-in')) continue;
      const fig = item.frame.parentElement || item.frame;
      const r = fig.getBoundingClientRect();
      if (r.top < vh * 0.95 && r.bottom > 0) item.frame.classList.add('jp-curtain-in');
    }
  }

  // K. Unified 60fps Scroll Choreography (Multi-Plane Hero, Photo Inner Parallax, Kanji Drift, Mizuhiki)
  const scroller = createSmoothScroller((y, vel) => {
    const vh = window.innerHeight || 800;
    const maxY = Math.max(1, document.documentElement.scrollHeight - vh);
    const p = Math.max(0, Math.min(1, y / maxY));
    if (progressFill) progressFill.style.transform = `scaleX(${p.toFixed(4)})`;

    ambient.setScrollVelocity(vel);
    mizuhikiRef?.update(y);
    revealInViewport(vh);

    if (reducedMotion.matches) return;

    // Multi-plane Hero parallax
    if (y < vh * 1.25) {
      const ratio = Math.min(1, y / vh);
      if (leadImg) {
        const scale = 1.03 + ratio * 0.09;
        leadImg.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      }
      if (heroCopy) {
        heroCopy.style.transform = `translate3d(0, ${(-y * 0.16).toFixed(1)}px, 0)`;
        heroCopy.style.opacity = `${Math.max(0, 1 - ratio * 1.15).toFixed(3)}`;
      }
      if (tategaki) {
        tategaki.style.transform = `translate3d(0, ${(y * 0.34).toFixed(1)}px, 0)`;
      }
      if (scrollCue) {
        scrollCue.style.opacity = `${Math.max(0, 1 - ratio * 4.2).toFixed(3)}`;
      }
    }

    // Inner parallax inside every story & gallery photo frame
    for (const item of parallaxPhotos) {
      const r = item.frame.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      const norm = ((r.top + r.height * 0.5) / vh) - 0.5; // -0.5 .. +0.5
      const shift = Math.max(-28, Math.min(28, norm * -46));
      item.img.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0) scale(1.10)`;
    }

    // Oversized Kanji watermark counter-drift
    for (const k of kanjiNodes) {
      const r = k.parent.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) continue;
      const norm = ((r.top + r.height * 0.5) / vh) - 0.5;
      const shift = Math.max(-64, Math.min(64, norm * 92));
      k.el.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
    }
  });

  // Smooth anchor scrolling for in-page links ("Baca cerita", "Susuri Asakusa")
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id = link.getAttribute('href')?.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      scroller.scrollToElement(target, 48);
    });
  });

  // L. Fullscreen Editorial Lightbox (ONLY for story & gallery photography)
  const lightbox = document.createElement('div');
  lightbox.className = 'jp-lightbox';
  lightbox.hidden = true;
  lightbox.innerHTML = `
    <button type="button" class="jp-lightbox-close" aria-label="Tutup foto">&#10005;</button>
    <div class="jp-lightbox-inner">
      <img id="jp-lb-img" alt="" width="960" height="640">
      <div class="jp-lightbox-cap" id="jp-lb-cap"></div>
    </div>
  `;
  document.body.appendChild(lightbox);
  const lbImg = lightbox.querySelector('#jp-lb-img');
  const lbCap = lightbox.querySelector('#jp-lb-cap');
  const closeLb = () => {
    lightbox.hidden = true;
    delete document.body.dataset.jpLightbox;
  };
  lightbox.querySelector('.jp-lightbox-close')?.addEventListener('click', closeLb);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLb(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !lightbox.hidden) closeLb(); });

  document.querySelectorAll('.photo-in-story, .photo-supporting').forEach(fig => {
    fig.addEventListener('click', e => {
      if (e.target.closest('a, button, .jp-hotspot-card')) return;
      const img = fig.querySelector('img');
      if (!img) return;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = fig.querySelector('.photo-caption')?.textContent || img.alt;
      lightbox.hidden = false;
      document.body.dataset.jpLightbox = 'open';
    });
  });

  // M. Initial viewport reveal sync
  revealInViewport(window.innerHeight || 800);
  scroller.refresh();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootJapanWorld, { once: true });
} else {
  bootJapanWorld();
}
