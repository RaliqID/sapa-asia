// Interactive Engine for Japan's 3 Deep-Dive Pages (/profil/jepang/jelajah|budaya|bahasa)
// Damped inertial smooth scroll, Mizuhiki scroll thread, 2-layer sakura/rain wind physics,
// Chochin lantern glow, Furin audio, plus rich interactive modules per room.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const SVG_NS = 'http://www.w3.org/2000/svg';
const PROGRESS_KEY = 'sapa-asia.jpn.rooms';

function markRoomVisited(topic) {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
    const set = new Set(Array.isArray(raw) ? raw : []);
    set.add(topic);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify([...set]));
    return set;
  } catch {
    return new Set([topic]);
  }
}

// ============================================================================
// 1. DAMPED INERTIAL SMOOTH SCROLLER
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
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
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
    if (!isDriving) { currentY = window.scrollY; targetY = currentY; }
    targetY = Math.max(0, Math.min(getMaxScroll(), targetY + delta * 0.94));
    startDrive();
  }, { passive: false });

  window.addEventListener('pointerdown', stopDrive, { passive: true });
  window.addEventListener('touchstart', stopDrive, { passive: true });
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopDrive();
  }, { passive: true });

  let lastNativeY = window.scrollY;
  let lastNativeT = performance.now();
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (!isDriving) {
      const now = performance.now();
      const dt = Math.max(0.016, (now - lastNativeT) / 1000);
      const v = Math.max(-1400, Math.min(1400, (y - lastNativeY) / dt));
      lastNativeY = y;
      lastNativeT = now;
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
      if (reducedMotion.matches) { window.scrollTo(0, top); onFrame(top, 0); return; }
      currentY = window.scrollY;
      targetY = top;
      startDrive();
    },
    refresh() { onFrame(window.scrollY, 0); },
  };
}

// ============================================================================
// 2. AUDIO, 2-LAYER CANVAS, LANTERN GLOW & MIZUHIKI SPINE
// ============================================================================
function createJapanAudio() {
  let ctx = null, master = null, rainNode = null, rainGain = null, chimeTimer = 0;
  let enabled = false, mood = 'dusk';

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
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
    } catch { ctx = null; return false; }
  }

  function chime() {
    if (!ctx || !master || !enabled || document.hidden) return;
    const now = ctx.currentTime;
    const notes = mood === 'night' ? [220, 293.66, 329.63] : [659.25, 739.99, 880, 987.77, 1174.66];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const decay = mood === 'night' ? 2.8 : 1.6;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.068, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }
  function schedule() {
    clearTimeout(chimeTimer);
    if (!enabled) return;
    chimeTimer = window.setTimeout(() => { chime(); schedule(); }, 2600 + Math.random() * 3400);
  }
  function syncRain() {
    if (!ctx || !rainGain) return;
    rainGain.gain.setTargetAtTime(enabled && mood === 'night' ? 0.2 : 0.0001, ctx.currentTime, 0.35);
  }

  return {
    async toggle() {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      enabled = !enabled;
      master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ctx.currentTime, 0.2);
      syncRain();
      if (enabled) { chime(); schedule(); } else clearTimeout(chimeTimer);
      return enabled;
    },
    setMood(m) { mood = m; syncRain(); if (enabled) { chime(); schedule(); } },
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

function mountAmbientCanvas() {
  const canvas = document.createElement('canvas');
  canvas.className = 'jp-ambient-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setMood() {}, setScrollVelocity() {} };

  let w = 0, h = 0, dpr = 1, mood = 'dusk', windBias = 0, scrollGust = 0, rafId = 0, lastNow = 0;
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
    windBias = ((e.clientX / Math.max(1, w)) - 0.5) * 26;
  }, { passive: true });

  const petals = Array.from({ length: 24 }, (_, i) => {
    const near = i >= 17;
    return {
      near,
      x: Math.random() * w,
      y: Math.random() * h,
      size: near ? (8.5 + (i % 3) * 3) : (4.2 + (i % 4) * 1.3),
      vx: near ? (14 + Math.random() * 16) : (9 + Math.random() * 12),
      vy: near ? (22 + Math.random() * 16) : (14 + Math.random() * 11),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.2,
      phase: Math.random() * Math.PI * 2,
      alpha: near ? 0.15 : (0.22 + (i % 4) * 0.05),
    };
  });
  const drops = Array.from({ length: 56 }, (_, i) => ({
    near: i >= 42,
    x: Math.random() * w,
    y: Math.random() * h,
    len: i >= 42 ? 22 : 12,
    speed: i >= 42 ? 580 : 380,
    alpha: i >= 42 ? 0.24 : 0.12,
  }));

  function draw(now) {
    rafId = 0;
    if (document.hidden || reducedMotion.matches) return;
    const dt = lastNow ? Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;
    scrollGust *= Math.exp(-dt * 4.2);
    ctx.clearRect(0, 0, w, h);

    if (mood === 'night') {
      ctx.strokeStyle = '#c8dff8';
      for (const d of drops) {
        const depth = d.near ? 1.35 : 0.85;
        d.x -= (36 + windBias * 0.5 + scrollGust * 0.035 * depth) * dt;
        d.y += (d.speed - scrollGust * 0.14 * depth) * dt;
        if (d.y > h + 28) { d.y = -24; d.x = Math.random() * (w + 140); }
        if (d.y < -36) { d.y = h + 20; d.x = Math.random() * w; }
        if (d.x < -40) d.x = w + 40;
        ctx.lineWidth = d.near ? 1.3 : 0.9;
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - (d.near ? 3.5 : 2.3), d.y + d.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      const fill = mood === 'dusk' ? '#eba97a' : '#f2bccb';
      for (const p of petals) {
        const depth = p.near ? 1.6 : 0.95;
        p.phase += dt * 1.1;
        p.x += (p.vx + Math.sin(p.phase) * 12 + windBias * 0.5 + scrollGust * 0.05 * depth) * dt;
        p.y += (p.vy - scrollGust * 0.15 * depth) * dt;
        p.rot += (p.vrot + scrollGust * 0.001) * dt;
        if (p.y > h + 30) { p.y = -24; p.x = Math.random() * w; }
        if (p.y < -30) { p.y = h + 24; p.x = Math.random() * w; }
        if (p.x > w + 30) p.x = -24;
        if (p.x < -30) p.x = w + 24;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.56 + 0.44 * Math.abs(Math.sin(p.phase)));
        ctx.globalAlpha = p.alpha;
        if (p.near) { ctx.shadowColor = fill; ctx.shadowBlur = 7; }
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
    if (!rafId && !reducedMotion.matches) { lastNow = 0; rafId = requestAnimationFrame(draw); }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  start();
  return {
    setMood(next) { mood = next; start(); },
    setScrollVelocity(v) { if (Math.abs(v) > Math.abs(scrollGust)) scrollGust = v; },
  };
}

function mountLanternGlow() {
  if (reducedMotion.matches) return;
  const glow = document.createElement('div');
  glow.className = 'jp-lantern-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);
  let tx = window.innerWidth * 0.5, ty = window.innerHeight * 0.4, cx = tx, cy = ty, rafId = 0;
  function step() {
    rafId = 0;
    cx += (tx - cx) * 0.1;
    cy += (ty - cy) * 0.1;
    glow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    if (Math.hypot(tx - cx, ty - cy) > 0.6) rafId = requestAnimationFrame(step);
  }
  window.addEventListener('pointermove', e => {
    tx = e.clientX;
    ty = e.clientY;
    glow.classList.add('is-active');
    if (!rafId) rafId = requestAnimationFrame(step);
  }, { passive: true });
}

function mountSubpageMizuhiki() {
  const sections = [...document.querySelectorAll('.jpt-section[data-jpt-node]')];
  if (!sections.length) return { update() {}, rebuild() {} };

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
  beadHalo.setAttribute('r', '12');
  const beadCore = document.createElementNS(SVG_NS, 'circle');
  beadCore.setAttribute('class', 'jp-mizuhiki-bead-core');
  beadCore.setAttribute('r', '4.6');
  beadGroup.append(beadHalo, beadCore);
  svg.append(guidePath, goldPath, cordPath, nodesGroup, beadGroup);
  layer.appendChild(svg);
  const tag = document.createElement('div');
  tag.className = 'jp-mizuhiki-tag';
  layer.appendChild(tag);
  document.body.appendChild(layer);

  let totalLen = 0, waypoints = [], startY = 0, endY = 1000, lastKey = '';
  const absTop = el => el.getBoundingClientRect().top + window.scrollY;
  const absBot = el => el.getBoundingClientRect().bottom + window.scrollY;

  function rebuild() {
    layer.style.height = '0px';
    const W = document.documentElement.clientWidth;
    const H = document.body.offsetHeight;
    layer.style.height = `${H}px`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const hero = document.querySelector('.jpt-hero');
    const container = document.querySelector('.jpt-container');
    if (!hero || !container) return;
    const box = container.getBoundingClientRect();
    const wide = W >= 1024 && box.left >= 52;
    const leftX = wide ? Math.max(24, box.left * 0.48) : 14;
    const rightX = wide ? Math.min(W - 24, box.right + (W - box.right) * 0.52) : 14;
    const midX = W * 0.5;

    startY = Math.max(0, absBot(hero) - 14);
    endY = absBot(sections[sections.length - 1]) - 18;

    const buildD = (dx = 0) => {
      if (!wide) return `M ${(leftX + dx).toFixed(1)} ${startY.toFixed(1)} L ${(leftX + dx).toFixed(1)} ${endY.toFixed(1)}`;
      const segs = [`M ${(midX + dx).toFixed(1)} ${startY.toFixed(1)}`];
      let prevX = midX;
      let prevBot = startY;
      sections.forEach((sec, idx) => {
        const x = idx % 2 === 0 ? leftX : rightX;
        const top = absTop(sec) + 34;
        const bot = Math.max(top + 60, absBot(sec) - 26);
        const gapY = idx === 0 ? startY + 34 : (prevBot + top) * 0.5;
        segs.push(`C ${(prevX + dx).toFixed(1)} ${gapY.toFixed(1)}, ${(x + dx).toFixed(1)} ${gapY.toFixed(1)}, ${(x + dx).toFixed(1)} ${top.toFixed(1)}`);
        segs.push(`L ${(x + dx).toFixed(1)} ${bot.toFixed(1)}`);
        prevX = x;
        prevBot = bot;
      });
      return segs.join(' ');
    };

    const d = buildD(0);
    guidePath.setAttribute('d', d);
    cordPath.setAttribute('d', d);
    goldPath.setAttribute('d', buildD(4.2));
    totalLen = cordPath.getTotalLength();
    cordPath.style.strokeDasharray = `${totalLen}`;
    goldPath.style.strokeDasharray = `${totalLen}`;

    nodesGroup.replaceChildren();
    waypoints = sections.map((sec, idx) => {
      const x = wide ? (idx % 2 === 0 ? leftX : rightX) : leftX;
      const y = absTop(sec) + 52;
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'jp-mizuhiki-node');
      g.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
      const ripple = document.createElementNS(SVG_NS, 'circle');
      ripple.setAttribute('class', 'jp-mizuhiki-node-ripple');
      ripple.setAttribute('r', '14');
      const ring = document.createElementNS(SVG_NS, 'circle');
      ring.setAttribute('class', 'jp-mizuhiki-node-ring');
      ring.setAttribute('r', '14');
      const txt = document.createElementNS(SVG_NS, 'text');
      txt.setAttribute('class', 'jp-mizuhiki-node-kanji');
      txt.textContent = sec.dataset.jptNode || '一';
      g.append(ripple, ring, txt);
      nodesGroup.appendChild(g);
      return { kanji: sec.dataset.jptNode, label: sec.dataset.jptLabel, x, y, el: g };
    });
  }

  function findLen(targetY) {
    let lo = 0, hi = totalLen;
    for (let i = 0; i < 13; i++) {
      const mid = (lo + hi) * 0.5;
      if (cordPath.getPointAtLength(mid).y < targetY) lo = mid;
      else hi = mid;
    }
    return (lo + hi) * 0.5;
  }

  function update(scrollY) {
    if (totalLen <= 0) return;
    const focusY = scrollY + window.innerHeight * 0.55;
    const clampedY = Math.max(startY, Math.min(endY, focusY));
    const drawnLen = focusY <= startY ? 0 : (focusY >= endY ? totalLen : findLen(clampedY));
    const offset = Math.max(0, totalLen - drawnLen);
    cordPath.style.strokeDashoffset = `${offset.toFixed(1)}`;
    goldPath.style.strokeDashoffset = `${offset.toFixed(1)}`;
    const pt = cordPath.getPointAtLength(drawnLen);
    beadGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
    const show = scrollY > window.innerHeight * 0.14 && focusY < endY + 220;
    beadGroup.style.opacity = show ? '1' : '0';

    let active = waypoints[0];
    for (const wp of waypoints) {
      const passed = focusY >= wp.y - 10;
      wp.el?.classList.toggle('is-passed', passed);
      if (passed) active = wp;
    }
    if (show && active && window.innerWidth >= 1024) {
      if (lastKey !== active.kanji) {
        lastKey = active.kanji;
        tag.innerHTML = `<b>${active.kanji}</b><span>${active.label}</span>`;
      }
      const onRight = pt.x > window.innerWidth * 0.55;
      const tagX = onRight ? Math.max(12, pt.x - 146) : Math.min(window.innerWidth - 154, pt.x + 20);
      tag.style.transform = `translate3d(${tagX.toFixed(1)}px, ${(pt.y - 12).toFixed(1)}px, 0)`;
      tag.classList.add('is-visible');
    } else {
      tag.classList.remove('is-visible');
    }
  }

  rebuild();
  update(window.scrollY);
  let t = 0;
  const schedule = () => { clearTimeout(t); t = window.setTimeout(() => { rebuild(); update(window.scrollY); }, 80); };
  window.addEventListener('resize', schedule, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  return { update, rebuild: schedule };
}

// ============================================================================
// 3. INTERACTIVE MODULES PER ROOM
// ============================================================================
function mountJelajahModules() {
  const walkEl = document.getElementById('jpt-walk-app');
  if (!walkEl) return;
  const stops = [
    {
      num: '01',
      name: 'Kaminarimon',
      time: '0 mnt',
      photo: '/landing/profile/asakusa.jpg',
      title: 'Gerbang Petir & Lentera 700 kg',
      body: 'Lentera kertas washi setinggi 3,9 meter ini diganti tiap 10 tahun oleh pengrajin Kyoto.',
      tip: 'Datang sebelum 08.00 JST biar sepi dan foto gerbang lebih bersih.',
      spots: [
        { x: 58, y: 66, title: 'Lentera Raksasa 700 kg', copy: 'Dibuat dari kertas washi tangan dengan ukiran naga emas di bagian bawahnya.' },
        { x: 26, y: 36, title: 'Atap Kayu Tradisional', copy: 'Ornamen logam emas di sudut atap melambangkan perlindungan kuil.' },
      ],
    },
    {
      num: '02',
      name: 'Nakamise-dori',
      time: '6 mnt',
      photo: '/landing/profile/photos/JPN/nakamise.webp',
      title: 'Lorong 90 Kios Era Edo',
      body: 'Deretan kios kipas lipat, yukata, dan kue ningyo-yaki panas sepanjang 250 meter.',
      tip: 'Habiskan camilan di samping kios tempat membeli, bukan sambil berjalan.',
      spots: [
        { x: 50, y: 26, title: 'Gerbang Hozomon di Ujung', copy: 'Berjalan lurus 250 meter membawa kamu langsung ke gerbang utama kuil.' },
        { x: 24, y: 48, title: 'Kios Camilan Hangat', copy: 'Coba ningyo-yaki isi kacang merah yang baru keluar dari cetakan besi.' },
      ],
    },
    {
      num: '03',
      name: 'Aula Senso-ji',
      time: '14 mnt',
      photo: '/landing/profile/photos/JPN/senso-ji.webp',
      title: 'Kuil Tertua di Tokyo (645 M)',
      body: 'Pengunjung mengibaskan asap dupa jokoro ke kepala sebelum naik ke aula doa utama.',
      tip: 'Lepas topi, pelankan suara, dan beri ruang warga yang sedang beribadah.',
      spots: [
        { x: 48, y: 34, title: 'Gerbang Kayu Vermilion', copy: 'Warna merah khas kuil Jepang dipercaya menolak energi buruk.' },
        { x: 64, y: 50, title: 'Atap Aula Utama Kannon', copy: 'Dibangun kembali dengan gaya arsitektur klasik setelah 1945.' },
      ],
    },
    {
      num: '04',
      name: 'Sungai Sumida',
      time: '22 mnt',
      photo: '/landing/profile/photos/JPN/sumida.webp',
      title: 'Jembatan Merah & Tokyo Skytree',
      body: 'Lima menit ke timur, tepi sungai menyatukan suasana Edo klasik dan menara 634 meter.',
      tip: 'Datang menjelang senja saat lampu jembatan mulai memantul di air.',
      spots: [
        { x: 26, y: 66, title: 'Jembatan Merah Azuma/Komagata', copy: 'Penghubung bersejarah Asakusa dengan distrik timur Sungai Sumida.' },
        { x: 80, y: 26, title: 'Menara Tokyo Skytree (634 m)', copy: 'Menara tertinggi di Jepang yang tampak megah dari taman tepi sungai.' },
      ],
    },
  ];
  let active = 0;
  let spotIdx = 0;
  const render = () => {
    const s = stops[active];
    const sp = s.spots[spotIdx] || s.spots[0];
    walkEl.innerHTML = `
      <div class="jpt-walk-list" role="tablist" aria-label="Pos rute jalan kaki Asakusa">
        ${stops.map((st, idx) => `
          <button type="button" class="jpt-walk-row${idx === active ? ' is-active' : ''}" data-stop-idx="${idx}" role="tab" aria-selected="${idx === active}">
            <span class="jpt-walk-num">${st.num}</span>
            <span class="jpt-walk-title">${st.name}</span>
            <span class="jpt-walk-time">${st.time}</span>
          </button>
        `).join('')}
      </div>
      <div class="jpt-walk-stage" role="tabpanel">
        <div class="jp-photo-frame jp-hotspot-stage">
          <img src="${s.photo}" alt="${s.title}">
          ${s.spots.map((pt, i) => `
            <button type="button" class="jp-hotspot-pin${i === spotIdx ? ' is-active' : ''}" style="left:${pt.x}%;top:${pt.y}%;" data-spot-idx="${i}" aria-label="${pt.title}">${i + 1}</button>
          `).join('')}
        </div>
        <div class="jp-hotspot-card" style="margin-top:0;">
          <strong><span>${sp.title}</span><em>Titik ${spotIdx + 1}/${s.spots.length} · Sentuh foto</em></strong>
          <p>${sp.copy}</p>
        </div>
        <div class="jpt-walk-meta"><span>Pos ${s.num}/04</span><span>${s.time} jalan kaki</span></div>
        <h3>${s.title}</h3>
        <p>${s.body}</p>
        <div class="jpt-walk-tip">Tips cepat: ${s.tip}</div>
      </div>
    `;
    walkEl.querySelectorAll('[data-stop-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        active = Number(btn.dataset.stopIdx);
        spotIdx = 0;
        render();
      });
    });
    walkEl.querySelectorAll('[data-spot-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        spotIdx = Number(btn.dataset.spotIdx);
        render();
      });
    });
  };
  render();
}

function mountBudayaModules(audio) {
  // 1. Omikuji
  const omiEl = document.getElementById('jpt-omikuji-app');
  if (omiEl) {
    const slips = [
      { kanji: '大吉', title: 'Daikichi · Berkah Besar', text: 'Langkahmu terasa jernih dan ringan. Kebaikan kecil yang kamu beri hari ini akan berbalik membawa pertemuan hangat.', note: 'Bawa pulang kertas ini di dompet sebagai pengingat semangat positif.' },
      { kanji: '中吉', title: 'Chukichi · Berkah Baik', text: 'Kesabaran adalah kekuatan utamamu. Perhatikan detail kecil di sekeliling sebelum terburu-buru mengambil keputusan.', note: 'Cocok disimpan sebagai kenang-kenangan perjalanan di Asakusa.' },
      { kanji: '吉', title: 'Kichi · Berkah Tenang', text: 'Harmoni muncul dari sopan santun sederhana: sapaan ramah dan ucapan terima kasih yang tulus.', note: 'Nikmati hari dengan ritme tenang.' },
      { kanji: '凶', title: 'Kyo · Pengingat Waspada', text: 'Senso-ji terkenal mempertahankan proporsi Kyo tradisional. Ini bukan nasib buruk permanen, melainkan ajakan untuk lebih berhati-hati dan rendah hati.', note: 'Tradisi lokal: ikat kertas Kyo di rak besi pelataran kuil agar nasib kurang baik tertinggal di sana.' },
    ];
    let current = slips[0];
    let hasDrawn = false;
    const renderOmi = () => {
      omiEl.innerHTML = `
        <div class="jpt-omikuji-visual">
          <img src="/landing/profile/photos/JPN/omikuji-ritual.webp" alt="Tabung kayu Omikuji tradisional dan kertas ramalan di kuil Senso-ji">
          <div class="jpt-omikuji-controls">
            <span class="jpt-omikuji-stick" aria-hidden="true">${hasDrawn ? current.kanji : 'おみくじ'}</span>
            <button type="button" class="jp-omikuji-draw" id="jpt-draw-omi">${hasDrawn ? 'Kocok Ulang' : 'Kocok Tabung'}</button>
          </div>
        </div>
        <div class="jpt-omikuji-result" role="status" aria-live="polite">
          <h3>${hasDrawn ? current.title : 'Siap Mencoba Ritual Senso-ji?'}</h3>
          <p>${hasDrawn ? current.text : 'Tekan tombol di kiri untuk mengocok tabung kayu secara virtual dan membaca arti kertas ramalan tradisional Senso-ji.'}</p>
          <span class="jpt-omikuji-note">${hasDrawn ? current.note : 'Tips: Senso-ji masih memakai komposisi tradisional dari era Edo.'}</span>
        </div>
      `;
      omiEl.querySelector('#jpt-draw-omi')?.addEventListener('click', () => {
        audio.playWoodClack();
        hasDrawn = true;
        current = slips[Math.floor(Math.random() * slips.length)];
        renderOmi();
      });
    };
    renderOmi();
  }

  // 2. Ojigi Angle Lab
  const ojigiEl = document.getElementById('jpt-ojigi-app');
  if (ojigiEl) {
    const angles = [
      { deg: 15, name: '15° Eshaku', subtitle: 'Sapaan Ringan Sehari-hari', desc: 'Dipakai saat menyapa kenalan, penjaga toko di Nakamise, atau ketika memberi jalan saat berpapasan di lorong sempit.', eyes: 'Pandangan turun santai sekitar 2 meter ke depan.', hands: 'Tangan lurus rileks di samping paha atau bertaut lembut di depan.' },
      { deg: 30, name: '30° Keirei', subtitle: 'Penghormatan Standar', desc: 'Digunakan saat berterima kasih dengan tulus, menyapa tuan rumah, tamu kehormatan, atau orang yang lebih tua.', eyes: 'Pandangan jatuh sekitar 1 meter di depan kaki.', hands: 'Punggung dan leher tetap satu garis lurus, tahan 1 detik.' },
      { deg: 45, name: '45° Saikeirei', subtitle: 'Penghormatan Tertinggi', desc: 'Bungkukan terdalam untuk rasa syukur besar, penghormatan di tempat suci, atau permintaan maaf sungguh-sungguh.', eyes: 'Menunduk penuh dengan tenang sebelum kembali tegak perlahan.', hands: 'Tahan 2 hingga 3 detik lalu angkat tubuh pelan tanpa terburu-buru.' },
    ];
    let idx = 0;
    const renderOjigi = () => {
      const a = angles[idx];
      ojigiEl.innerHTML = `
        <div class="jpt-ojigi-tabs">
          ${angles.map((item, i) => `
            <button type="button" class="jpt-tab-btn${i === idx ? ' is-active' : ''}" data-oj-idx="${i}">${item.name}</button>
          `).join('')}
        </div>
        <div class="jpt-ojigi-panel">
          <div class="jpt-ojigi-left">
            <img class="jpt-ojigi-art" src="/landing/profile/photos/JPN/ojigi-etiquette.webp" alt="Ilustrasi gestur membungkuk Ojigi di jalan Asakusa">
            <div class="jpt-ojigi-dial" aria-hidden="true">
              <div class="jpt-ojigi-beam" style="transform: rotate(${a.deg}deg);"></div>
              <span class="jpt-ojigi-readout">${a.deg}°</span>
            </div>
          </div>
          <div class="jpt-ojigi-details">
            <h3>${a.name} · ${a.subtitle}</h3>
            <p>${a.desc}</p>
            <div class="jpt-ojigi-specs">
              <div><small>Arah Pandangan</small><span>${a.eyes}</span></div>
              <div><small>Postur & Ritme</small><span>${a.hands}</span></div>
            </div>
          </div>
        </div>
      `;
      ojigiEl.querySelectorAll('[data-oj-idx]').forEach(btn => {
        btn.addEventListener('click', () => { idx = Number(btn.dataset.ojIdx); renderOjigi(); });
      });
    };
    renderOjigi();
  }

  // 3. Do's & Don'ts by Location
  const etEl = document.getElementById('jpt-etiquette-app');
  if (etEl) {
    const places = [
      {
        label: 'Kuil Senso-ji',
        photo: '/landing/profile/photos/JPN/senso-ji.webp',
        caption: 'Kawasan suci dengan tata krama tenang & penuh hormat',
        dos: [
          ['Basuh tangan di chozuya sebelum masuk aula', 'Bilas tangan kiri, tangan kanan, lalu sedikit berkumur dari telapak tangan kiri.'],
          ['Berjalan di sisi kiri atau kanan jalur utama', 'Bagian tengah jalan masuk kuil secara tradisional dihormati sebagai jalur suci.'],
        ],
        donts: [
          ['Jangan berbicara keras di dalam aula doa', 'Banyak warga lokal datang untuk berdoa secara khusyuk setiap pagi.'],
          ['Jangan memotret patung altar bagian dalam', 'Perhatikan papan larangan kamera di area altar utama.'],
        ],
      },
      {
        label: 'Kereta & Stasiun',
        photo: '/landing/profile/photos/JPN/tokyo-train.webp',
        caption: 'Antre rapi di garis peron & jaga ketenangan dalam gerbong',
        dos: [
          ['Antre rapi mengikuti garis pintu peron', 'Biarkan penumpang di dalam keluar penuh sebelum kamu melangkah masuk.'],
          ['Ubah ponsel ke mode senyap (manner mode)', 'Gunakan earphone dengan volume rendah agar suara tidak bocor ke sekitar.'],
        ],
        donts: [
          ['Jangan menelepon di dalam gerbong kereta', 'Percakapan suara keras dianggap mengganggu ketenangan ruang publik.'],
          ['Jangan memakai ransel besar di punggung saat padat', 'Pindahkan tas ke bagian depan dada atau letakkan di rak atas.'],
        ],
      },
      {
        label: 'Kedai & Restoran',
        photo: '/landing/profile/photos/JPN/ramen-counter.webp',
        caption: 'Letakkan sumpit horizontal di atas tatakan (hashioki)',
        dos: [
          ['Ucapkan "Itadakimasu" sebelum mulai makan', 'Bentuk rasa syukur atas makanan dan kerja keras juru masak.'],
          ['Serahkan uang atau kartu di atas nampan kasir', 'Penjaga toko biasanya menyediakan nampan kecil di meja kasir.'],
        ],
        donts: [
          ['Jangan menancapkan sumpit tegak lurus di atas nasi', 'Posisi tersebut hanya digunakan dalam ritual pemakaman tradisional.'],
          ['Jangan meninggalkan uang tip di meja', 'Di Jepang, pelayanan prima adalah standar; tip justru bisa membingungkan staf.'],
        ],
      },
      {
        label: 'Lorong Nakamise',
        photo: '/landing/profile/photos/JPN/nakamise.webp',
        caption: 'Cicipi camilan hangat tepat di sisi kios penjualnya',
        dos: [
          ['Habiskan camilan tepat di samping kios penjual', 'Banyak kios menyediakan tempat sampah khusus di sisi gerainya.'],
          ['Gunakan "Sumimasen" sebelum bertanya harga', 'Sapaan lembut ini membuka respons sangat ramah dari pemilik kios.'],
        ],
        donts: [
          ['Jangan makan sambil berjalan (tabearuki)', 'Selain menjaga kebersihan jalan bersejarah, ini mencegah makanan mengenai pakaian orang lain.'],
          ['Jangan menyentuh kerajinan halus tanpa izin', 'Kipas dan aksesori tradisional buatan tangan mudah rusak bila tersentuh terlalu sering.'],
        ],
      },
    ];
    let active = 0;
    const renderEt = () => {
      const p = places[active];
      etEl.innerHTML = `
        <div class="jpt-ojigi-tabs">
          ${places.map((pl, i) => `
            <button type="button" class="jpt-tab-btn${i === active ? ' is-active' : ''}" data-et-idx="${i}">${pl.label}</button>
          `).join('')}
        </div>
        <div class="jpt-scene-banner">
          <img src="${p.photo}" alt="Suasana ${p.label} di Tokyo">
          <div class="jpt-scene-banner-cap">
            <strong>${p.label}</strong>
            <span>${p.caption}</span>
          </div>
        </div>
        <div class="jpt-dodont-grid">
          <div class="jpt-dodont-col jpt-dodont-col--do">
            <h3>Lakukan (Do)</h3>
            <ul>${p.dos.map(([t, d]) => `<li>${t}<small>${d}</small></li>`).join('')}</ul>
          </div>
          <div class="jpt-dodont-col jpt-dodont-col--dont">
            <h3>Hindari (Don't)</h3>
            <ul>${p.donts.map(([t, d]) => `<li>${t}<small>${d}</small></li>`).join('')}</ul>
          </div>
        </div>
      `;
      etEl.querySelectorAll('[data-et-idx]').forEach(btn => {
        btn.addEventListener('click', () => { active = Number(btn.dataset.etIdx); renderEt(); });
      });
    };
    renderEt();
  }
}

function mountBahasaModules(audio) {
  const speakJa = (text, rate = 0.94) => {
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

  // 1. Scenario Phrase Studio
  const studioEl = document.getElementById('jpt-phrase-app');
  if (studioEl) {
    const groups = [
      {
        label: 'Sapaan & Kuil',
        photo: '/landing/profile/photos/JPN/senso-ji.webp',
        caption: 'Frasa sopan saat menyapa dan meminta izin foto di area kuil',
        items: [
          { script: 'すみません', reading: 'Sumimasen', meaning: 'Permisi / Maaf · Frasa serbaguna paling sopan untuk memulai percakapan.' },
          { script: 'ありがとうございます', reading: 'Arigato gozaimasu', meaning: 'Terima kasih banyak · Versi sopan untuk staf, penjaga toko, dan orang baru.' },
          { script: 'しゃしんをとってもいいですか', reading: 'Shashin o totte mo ii desu ka?', meaning: 'Bolehkah saya mengambil foto? · Penting saat memotret di area kuil atau kios.' },
        ],
      },
      {
        label: 'Kedai & Kuliner',
        photo: '/landing/profile/photos/JPN/ramen-counter.webp',
        caption: 'Memesan makanan, meminta air putih, dan berterima kasih pada koki',
        items: [
          { script: 'これをください', reading: 'Kore o kudasai', meaning: 'Tolong yang ini · Praktis saat menunjuk menu atau camilan di Nakamise.' },
          { script: 'おみずをおねがいします', reading: 'Omizu o onegaishimasu', meaning: 'Mohon air putihnya · Di banyak kedai Tokyo, air putih disajikan gratis.' },
          { script: 'ごちそうさまでした', reading: 'Gochisosama deshita', meaning: 'Terima kasih atas hidangannya · Diucapkan ramah kepada koki saat hendak keluar.' },
        ],
      },
      {
        label: 'Stasiun & Arah',
        photo: '/landing/profile/photos/JPN/tokyo-train.webp',
        caption: 'Menanyakan lokasi stasiun dan memastikan arah jalan kaki',
        items: [
          { script: 'あさくさえきはどこですか', reading: 'Asakusa-eki wa doko desu ka?', meaning: 'Di mana Stasiun Asakusa? · Ganti nama tempat di depan "wa doko desu ka?".' },
          { script: 'まっすぐですか', reading: 'Massugu desu ka?', meaning: 'Apakah lurus terus? · Berguna untuk memastikan arah jalan kaki.' },
          { script: 'たすかりました', reading: 'Tasukarimashita', meaning: 'Sangat terbantu! · Ucapan hangat saat warga lokal menunjukkan arah.' },
        ],
      },
      {
        label: 'Belanja Oleh-Oleh',
        photo: '/landing/profile/photos/JPN/nakamise.webp',
        caption: 'Bertanya harga, cek metode bayar, dan menolak kantong plastik',
        items: [
          { script: 'いくらですか', reading: 'Ikura desu ka?', meaning: 'Berapa harganya? · Gunakan bersama "Sumimasen" di awal.' },
          { script: 'カードはつかえますか', reading: 'Kado wa tsukaemasu ka?', meaning: 'Apakah bisa memakai kartu? · Beberapa kios kecil di Asakusa hanya menerima tunai.' },
          { script: 'ふくろはだいじょうぶです', reading: 'Fukuro wa daijobu desu', meaning: 'Tidak perlu kantong plastik · Frasa ramah lingkungan saat belanja.' },
        ],
      },
    ];
    let gIdx = 0;
    const renderStudio = () => {
      const grp = groups[gIdx];
      studioEl.innerHTML = `
        <div class="jpt-ojigi-tabs">
          ${groups.map((g, i) => `
            <button type="button" class="jpt-tab-btn${i === gIdx ? ' is-active' : ''}" data-grp-idx="${i}">${g.label}</button>
          `).join('')}
        </div>
        <div class="jpt-scene-banner">
          <img src="${grp.photo}" alt="Suasana ${grp.label} di Tokyo">
          <div class="jpt-scene-banner-cap">
            <strong>${grp.label}</strong>
            <span>${grp.caption}</span>
          </div>
        </div>
        <div class="jpt-phrase-list">
          ${grp.items.map((it, idx) => `
            <div class="jpt-phrase-row">
              <div>
                <div class="jpt-phrase-script">${it.script}</div>
                <div class="jpt-phrase-reading">${it.reading}</div>
                <div class="jpt-phrase-meaning">${it.meaning}</div>
              </div>
              <div class="jpt-phrase-btns">
                <button type="button" class="jpt-speak-btn" data-say="${idx}" data-rate="0.94">Dengar 1.0x</button>
                <button type="button" class="jp-slow-btn" data-say="${idx}" data-rate="0.66">Pelan 0.7x</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
      studioEl.querySelectorAll('[data-grp-idx]').forEach(b => {
        b.addEventListener('click', () => { gIdx = Number(b.dataset.grpIdx); renderStudio(); });
      });
      studioEl.querySelectorAll('[data-say]').forEach(b => {
        b.addEventListener('click', () => {
          const it = grp.items[Number(b.dataset.say)];
          speakJa(it.script, Number(b.dataset.rate));
        });
      });
    };
    renderStudio();
  }

  // 2. Interactive 3-Scenario Roleplay
  const rpEl = document.getElementById('jpt-roleplay-app');
  if (rpEl) {
    const cases = [
      {
        scene: 'Situasi 1/3 · Lorong Nakamise',
        photo: '/landing/profile/photos/JPN/nakamise.webp',
        prompt: 'Kamu ingin menanyakan harga kipas lipat kepada pemilik kios yang sedang merapikan barang. Apa pembuka yang paling tepat?',
        options: [
          { jp: 'すみません、いくらですか', sub: 'Sumimasen, ikura desu ka?', ok: true, fb: 'Tepat! Memulai dengan "Sumimasen" sebelum bertanya terasa sopan dan langsung disambut ramah.' },
          { jp: 'ごちそうさまでした', sub: 'Gochisosama deshita', ok: false, fb: 'Kurang tepat. Frasa ini dipakai setelah selesai makan di kedai atau restoran.' },
          { jp: 'いただきます', sub: 'Itadakimasu', ok: false, fb: 'Kurang tepat. "Itadakimasu" diucapkan tepat sebelum mulai menyantap makanan.' },
        ],
      },
      {
        scene: 'Situasi 2/3 · Kedai Ningyo-yaki',
        photo: '/landing/profile/photos/JPN/ningyo-yaki.webp',
        prompt: 'Kamu selesai menyantap camilan hangat di depan kios dan hendak berpamitan kepada koki. Ungkapan apa yang paling menghargai masakannya?',
        options: [
          { jp: 'まっすぐですか', sub: 'Massugu desu ka?', ok: false, fb: 'Ini berarti "Apakah lurus terus?" yang biasa dipakai saat menanyakan arah.' },
          { jp: 'ごちそうさまでした', sub: 'Gochisosama deshita', ok: true, fb: 'Sempurna! Koki di Jepang sangat menghargai tamu yang mengucapkan terima kasih atas hidangannya.' },
          { jp: 'ふくろはだいじょうぶです', sub: 'Fukuro wa daijobu desu', ok: false, fb: 'Ini berarti "Tidak perlu kantong plastik" saat membayar di kasir.' },
        ],
      },
      {
        scene: 'Situasi 3/3 · Pelataran Senso-ji',
        photo: '/landing/profile/photos/JPN/sumida.webp',
        prompt: 'Seorang warga lokal membantu menunjukkan jalan singkat ke tepi Sungai Sumida. Bagaimana cara berterima kasih yang paling sopan?',
        options: [
          { jp: 'これをください', sub: 'Kore o kudasai', ok: false, fb: 'Ini berarti "Tolong yang ini" untuk memesan barang atau makanan.' },
          { jp: 'カードはつかえますか', sub: 'Kado wa tsukaemasu ka?', ok: false, fb: 'Ini untuk menanyakan apakah pembayaran kartu diterima.' },
          { jp: 'ありがとうございます', sub: 'Arigato gozaimasu', ok: true, fb: 'Benar! Tambahkan sedikit bungkukan 15° hingga 30° agar terasa makin tulus.' },
        ],
      },
    ];
    let qIdx = 0;
    let picked = -1;
    let score = 0;
    const renderRp = () => {
      const c = cases[qIdx];
      rpEl.innerHTML = `
        <div class="jpt-roleplay-wrap">
          <div class="jpt-rp-meta">
            <span>${c.scene}</span>
            <span>Skor: ${score}/${cases.length}</span>
          </div>
          <div class="jpt-rp-header-grid">
            <img class="jpt-rp-photo" src="${c.photo}" alt="${c.scene}">
            <h3 class="jpt-rp-prompt">${c.prompt}</h3>
          </div>
          <div class="jpt-rp-options">
            ${c.options.map((o, i) => {
              let cls = '';
              if (picked === i) cls = o.ok ? ' is-right' : ' is-wrong';
              return `
                <button type="button" class="jpt-rp-opt${cls}" data-rp-opt="${i}">
                  <strong>${o.jp}</strong>
                  <span>${o.sub}</span>
                </button>
              `;
            }).join('')}
          </div>
          ${picked >= 0 ? `
            <div class="jpt-rp-feedback" role="status">
              ${c.options[picked].fb}
              <div style="margin-top:12px;">
                <button type="button" class="jp-omikuji-draw" id="jpt-rp-next">
                  ${qIdx < cases.length - 1 ? 'Situasi Berikutnya' : 'Ulangi Simulasi'}
                </button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
      rpEl.querySelectorAll('[data-rp-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          if (picked >= 0) return;
          picked = Number(btn.dataset.rpOpt);
          const opt = c.options[picked];
          if (opt.ok) score++;
          speakJa(opt.jp, 0.9);
          renderRp();
        });
      });
      rpEl.querySelector('#jpt-rp-next')?.addEventListener('click', () => {
        if (qIdx < cases.length - 1) {
          qIdx++;
          picked = -1;
        } else {
          qIdx = 0;
          picked = -1;
          score = 0;
        }
        renderRp();
      });
    };
    renderRp();
  }

  // 3. Goshuin Completion Seal
  const goshEl = document.getElementById('jpt-goshuin-app');
  if (goshEl) {
    const key = 'sapa-asia.goshuin.JPN';
    let stamped = false;
    try { stamped = localStorage.getItem(key) === '1'; } catch {}
    const renderGoshuin = (justStamped = false) => {
      let roomsCount = 1;
      try { roomsCount = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '["bahasa"]').length; } catch {}
      goshEl.innerHTML = `
        <div class="jp-colophon">
          <div class="jp-colophon-left">
            <button type="button" class="jp-goshuin-mark${stamped ? ' is-inked' : ''}${justStamped ? ' is-stamping' : ''}" id="jp-goshuin-mark" aria-label="Cap segel Goshuin Asakusa">浅草</button>
            <div class="jp-colophon-copy">
              <h3>${stamped ? 'Segel Goshuin Asakusa Tercetak' : 'Tandai Selesai Studi Jepang'}</h3>
              <p>Ruang studi dikunjungi: ${roomsCount}/3 · ${stamped ? 'Segel merahmu tersimpan di buku perjalanan lokal.' : 'Tekan segel merah Goshuin sebagai penutup perjalanan budaya dan bahasa Jepang.'}</p>
            </div>
          </div>
          <div class="jp-colophon-actions">
            <button type="button" class="jp-omikuji-draw" id="jp-goshuin-btn">${stamped ? 'Cap Ulang' : 'Cap Segel Goshuin'}</button>
            <a class="expedition-link" href="/dashboard?negara=JPN">Uji di Meja Misi 3D &#8594;</a>
          </div>
        </div>
      `;
      const doStamp = () => {
        stamped = true;
        try { localStorage.setItem(key, '1'); } catch {}
        audio.playStampThud();
        renderGoshuin(true);
      };
      goshEl.querySelector('#jp-goshuin-mark')?.addEventListener('click', doStamp);
      goshEl.querySelector('#jp-goshuin-btn')?.addEventListener('click', doStamp);
    };
    renderGoshuin(false);
  }
}

// ============================================================================
// 4. BOOT SUB-PAGE
// ============================================================================
function bootTopicPage() {
  const topic = document.body.dataset.jpTopic || 'jelajah';
  markRoomVisited(topic);

  const audio = createJapanAudio();
  const ambient = mountAmbientCanvas();
  mountLanternGlow();

  // Live Tokyo Clock
  const updateClock = () => {
    const el = document.getElementById('jp-tokyo-clock');
    if (!el) return;
    try {
      const now = new Date();
      const t = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
      el.textContent = `Tokyo ${t} JST`;
    } catch { el.textContent = 'Tokyo UTC+9'; }
  };
  updateClock();
  window.setInterval(updateClock, 30000);

  // Atmosphere switcher
  document.querySelectorAll('[data-set-mood]').forEach(btn => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.setMood;
      document.body.dataset.jpMood = m;
      ambient.setMood(m);
      audio.setMood(m);
      document.querySelectorAll('[data-set-mood]').forEach(b => b.classList.toggle('is-active', b === btn));
    });
  });
  const soundBtn = document.getElementById('jp-sound-toggle');
  soundBtn?.addEventListener('click', async () => {
    const on = await audio.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    const sp = soundBtn.querySelector('span');
    if (sp) sp.textContent = on ? 'Aktif' : 'Suara';
  });

  // Mount topic-specific interactive modules
  if (topic === 'jelajah') mountJelajahModules();
  else if (topic === 'budaya') mountBudayaModules(audio);
  else if (topic === 'bahasa') mountBahasaModules(audio);

  // Lightbox for gallery cards
  const lightbox = document.createElement('div');
  lightbox.className = 'jp-lightbox';
  lightbox.hidden = true;
  lightbox.innerHTML = `
    <button type="button" class="jp-lightbox-close" aria-label="Tutup foto">&#10005;</button>
    <div class="jp-lightbox-inner">
      <img id="jp-lb-img" alt="">
      <div class="jp-lightbox-cap" id="jp-lb-cap"></div>
    </div>
  `;
  document.body.appendChild(lightbox);
  const lbImg = lightbox.querySelector('#jp-lb-img');
  const lbCap = lightbox.querySelector('#jp-lb-cap');
  const closeLb = () => { lightbox.hidden = true; delete document.body.dataset.jpLightbox; };
  lightbox.querySelector('.jp-lightbox-close')?.addEventListener('click', closeLb);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLb(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !lightbox.hidden) closeLb(); });
  document.querySelectorAll('[data-lightbox-src]').forEach(el => {
    el.addEventListener('click', () => {
      lbImg.src = el.dataset.lightboxSrc;
      lbImg.alt = el.dataset.lightboxCap || '';
      lbCap.textContent = el.dataset.lightboxCap || '';
      lightbox.hidden = false;
      document.body.dataset.jpLightbox = 'open';
    });
  });

  // Mizuhiki scroll spine + Hero Parallax + Smooth Scroll
  const mizuhiki = mountSubpageMizuhiki();
  const progressFill = document.querySelector('.jp-progress-fill');
  const heroImg = document.querySelector('.jpt-hero-media img');
  const heroCopy = document.querySelector('.jpt-hero-copy');
  const scrollCue = document.querySelector('.jp-hero-scroll-cue');

  const scroller = createSmoothScroller((y, vel) => {
    const vh = window.innerHeight || 800;
    const maxY = Math.max(1, document.documentElement.scrollHeight - vh);
    if (progressFill) progressFill.style.transform = `scaleX(${Math.max(0, Math.min(1, y / maxY)).toFixed(4)})`;
    ambient.setScrollVelocity(vel);
    mizuhiki.update(y);
    if (!reducedMotion.matches && y < vh * 1.15) {
      const r = Math.min(1, y / vh);
      if (heroImg) heroImg.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0) scale(${(1.03 + r * 0.08).toFixed(4)})`;
      if (heroCopy) {
        heroCopy.style.transform = `translate3d(0, ${(-y * 0.14).toFixed(1)}px, 0)`;
        heroCopy.style.opacity = `${Math.max(0, 1 - r * 1.1).toFixed(3)}`;
      }
      if (scrollCue) scrollCue.style.opacity = `${Math.max(0, 1 - r * 4).toFixed(3)}`;
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id = link.getAttribute('href')?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      scroller.scrollToElement(target, 48);
    });
  });

  scroller.refresh();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootTopicPage, { once: true });
} else {
  bootTopicPage();
}
