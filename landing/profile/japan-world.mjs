// Japan Editorial World Engine for /profil/jepang
// Continuous Mizuhiki vermilion scroll thread, damped inertial smooth scroll
// with velocity-reactive 2-layer sakura/rain physics, multi-plane hero parallax,
// shoji photo curtain reveals, kanji watermark drift, and Chochin lantern glow.

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const SVG_NS = 'http://www.w3.org/2000/svg';

function bindSmoothScrollEvents(state, getMaxScroll, { startDrive, stopDrive, onFrame }) {
  window.addEventListener('wheel', e => {
    if (reducedMotion.matches || e.ctrlKey || document.body.dataset.jpLightbox === 'open') return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.4) return;
    e.preventDefault();
    let delta = e.deltaY;
    if (e.deltaMode === 1) delta *= 34;
    else if (e.deltaMode === 2) delta *= window.innerHeight * 0.85;
    if (!state.isDriving) state.currentY = state.targetY = window.scrollY;
    state.targetY = Math.max(0, Math.min(getMaxScroll(), state.targetY + delta * 0.94));
    startDrive();
  }, { passive: false });

  window.addEventListener('pointerdown', stopDrive, { passive: true });
  window.addEventListener('touchstart', stopDrive, { passive: true });
  window.addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) stopDrive();
  }, { passive: true });

  let lastNativeY = window.scrollY, lastNativeTime = performance.now();
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (state.isDriving) return;
    const now = performance.now(), dt = Math.max(0.016, (now - lastNativeTime) / 1000);
    const v = Math.max(-1400, Math.min(1400, (y - lastNativeY) / dt));
    lastNativeY = y; lastNativeTime = now; state.currentY = state.targetY = y;
    onFrame(y, v);
  }, { passive: true });
  window.addEventListener('resize', () => { state.targetY = Math.min(state.targetY, getMaxScroll()); onFrame(window.scrollY, 0); }, { passive: true });
}

function createSmoothScroller(onFrame) {
  const state = { currentY: window.scrollY, targetY: window.scrollY, velocity: 0, rafId: 0, lastNow: 0, isDriving: false };
  const getMaxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

  function tick(now) {
    state.rafId = 0;
    const dt = state.lastNow ? Math.min(0.05, Math.max(0.008, (now - state.lastNow) / 1000)) : 0.016;
    state.lastNow = now;
    state.targetY = Math.max(0, Math.min(getMaxScroll(), state.targetY));
    const prevY = state.currentY;
    state.currentY += (state.targetY - state.currentY) * (1 - Math.exp(-dt * 8.2));
    state.velocity += (((state.currentY - prevY) / dt) - state.velocity) * Math.min(1, dt * 10);
    if (Math.abs(state.targetY - state.currentY) < 0.45 && Math.abs(state.velocity) < 6) {
      state.currentY = state.targetY; state.velocity = 0; state.isDriving = false;
      window.scrollTo(0, Math.round(state.currentY)); onFrame(state.currentY, 0); return;
    }
    window.scrollTo(0, state.currentY);
    onFrame(state.currentY, Math.max(-1800, Math.min(1800, state.velocity)));
    state.rafId = requestAnimationFrame(tick);
  }
  const startDrive = () => { state.isDriving = true; if (!state.rafId) { state.lastNow = 0; state.rafId = requestAnimationFrame(tick); } };
  const stopDrive = () => { if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = 0; } state.isDriving = false; state.currentY = state.targetY = window.scrollY; state.velocity = 0; };

  bindSmoothScrollEvents(state, getMaxScroll, { startDrive, stopDrive, onFrame });
  return {
    scrollToElement(el, offset = 40) {
      if (!el) return;
      const top = Math.max(0, Math.min(getMaxScroll(), el.getBoundingClientRect().top + window.scrollY - offset));
      if (reducedMotion.matches) { window.scrollTo(0, top); onFrame(top, 0); return; }
      state.currentY = window.scrollY; state.targetY = top; startDrive();
    },
    refresh: () => onFrame(window.scrollY, 0),
  };
}

function buildJapanAudioGraph(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);
  const len = Math.floor(ctx.sampleRate * 2), buf = ctx.createBuffer(1, len, ctx.sampleRate), out = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029; b1 = 0.985 * b1 + w * 0.032; b2 = 0.950 * b2 + w * 0.048;
    out[i] = (b0 + b1 + b2 + w * 0.015) * 0.56;
  }
  const rainNode = ctx.createBufferSource(); rainNode.buffer = buf; rainNode.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 920; filter.Q.value = 0.65;
  const rainGain = ctx.createGain(); rainGain.gain.value = 0.0001;
  rainNode.connect(filter); filter.connect(rainGain); rainGain.connect(master); rainNode.start();
  return { master, rainGain };
}

function playJapanFurinChime(ctx, master, mood) {
  const now = ctx.currentTime;
  const notes = mood === 'night' ? [220, 293.66, 329.63] : [659.25, 739.99, 880, 987.77, 1174.66];
  const freq = notes[Math.floor(Math.random() * notes.length)];
  const osc = ctx.createOscillator(), overtone = ctx.createOscillator(), gain = ctx.createGain(), gOver = ctx.createGain();
  osc.type = overtone.type = 'sine';
  osc.frequency.value = freq; overtone.frequency.value = freq * (mood === 'night' ? 2.01 : 2.75);
  gOver.gain.value = mood === 'night' ? 0.14 : 0.22;
  const peak = mood === 'night' ? 0.075 : 0.068, decay = mood === 'night' ? 3.0 : 1.65;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
  osc.connect(gain); overtone.connect(gOver); gOver.connect(gain); gain.connect(master);
  osc.start(now); overtone.start(now); osc.stop(now + decay + 0.05); overtone.stop(now + decay + 0.05);
}

function playJapanPercussion(ctx, kind) {
  const now = ctx.currentTime;
  if (kind === 'clack') {
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.07, osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(320 + i * 55, t); osc.frequency.exponentialRampToValueAtTime(130, t + 0.05);
      g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g); g.connect(ctx.destination); osc.start(t); osc.stop(t + 0.06);
    }
    return;
  }
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'sine'; osc.frequency.setValueAtTime(140, now); osc.frequency.exponentialRampToValueAtTime(50, now + 0.14);
  g.gain.setValueAtTime(0.001, now); g.gain.exponentialRampToValueAtTime(0.18, now + 0.012); g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 0.19);
}

function createJapanAudio() {
  let ctx = null, nodes = null, chimeTimer = 0, enabled = false, mood = 'dusk';
  const ensure = () => {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try { ctx = new AudioCtx(); nodes = buildJapanAudioGraph(ctx); return true; }
    catch { ctx = null; nodes = null; return false; }
  };
  const playChime = () => { if (ctx && nodes && enabled && !document.hidden) playJapanFurinChime(ctx, nodes.master, mood); };
  const scheduleChime = () => {
    clearTimeout(chimeTimer);
    if (!enabled) return;
    chimeTimer = window.setTimeout(() => { playChime(); scheduleChime(); }, mood === 'night' ? 4600 + Math.random() * 4800 : 2200 + Math.random() * 3200);
  };
  const syncMoodGain = () => { if (ctx && nodes) nodes.rainGain.gain.setTargetAtTime(enabled && mood === 'night' ? 0.2 : 0.0001, ctx.currentTime, 0.35); };
  const triggerSfx = kind => { if (!ensure()) return; if (ctx.state === 'suspended') void ctx.resume(); playJapanPercussion(ctx, kind); };

  return {
    async toggle() {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      enabled = !enabled;
      nodes.master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ctx.currentTime, 0.2);
      syncMoodGain();
      if (enabled) { playChime(); scheduleChime(); } else clearTimeout(chimeTimer);
      return enabled;
    },
    setMood(nextMood) { mood = nextMood; syncMoodGain(); if (enabled) { playChime(); scheduleChime(); } },
    playWoodClack: () => triggerSfx('clack'),
    playStampThud: () => triggerSfx('thud'),
  };
}

function drawJapanAmbientFrame(ctx, state, dt) {
  const { w, h, mood, windBias, scrollGust, drops, petals } = state;
  ctx.clearRect(0, 0, w, h);
  if (mood === 'night') {
    ctx.strokeStyle = '#c8dff8';
    for (const d of drops) {
      const depth = d.near ? 1.4 : 0.85;
      d.x -= (38 + windBias * 0.55 + scrollGust * 0.04 * depth) * dt;
      d.y += (d.speed - scrollGust * 0.14 * depth) * dt;
      if (d.y > h + 28) { d.y = -24; d.x = Math.random() * (w + 160); }
      if (d.y < -36) { d.y = h + 20; d.x = Math.random() * w; }
      if (d.x < -40) d.x = w + 40;
      if (d.x > w + 40) d.x = -30;
      ctx.lineWidth = d.near ? 1.35 : 0.9; ctx.globalAlpha = d.alpha;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - (d.near ? 3.8 : 2.4), d.y + d.len); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return;
  }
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
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.scale(1, 0.56 + 0.44 * Math.abs(Math.sin(p.phase))); ctx.globalAlpha = p.alpha;
    if (p.near) { ctx.shadowColor = fill; ctx.shadowBlur = 7; }
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(0, -p.size);
    ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.55, p.size * 0.78, p.size * 0.65, 0, p.size);
    ctx.bezierCurveTo(-p.size * 0.78, p.size * 0.65, -p.size * 0.85, -p.size * 0.55, 0, -p.size);
    ctx.fill(); ctx.restore();
  }
}

function mountAmbientCanvas() {
  const canvas = document.createElement('canvas');
  canvas.className = 'jp-ambient-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const state = { w: 0, h: 0, dpr: 1, mood: 'dusk', windBias: 0, scrollGust: 0, rafId: 0, lastNow: 0, petals: [], drops: [] };
  const resize = () => {
    state.dpr = Math.min(1.5, window.devicePixelRatio || 1);
    state.w = window.innerWidth; state.h = window.innerHeight;
    canvas.width = Math.round(state.w * state.dpr); canvas.height = Math.round(state.h * state.dpr);
    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  };
  resize();
  state.petals = Array.from({ length: 26 }, (_, i) => {
    const near = i >= 18;
    return { near, x: Math.random() * state.w, y: Math.random() * state.h, size: near ? 9 + (i % 3) * 3.2 : 4.2 + (i % 4) * 1.4, vx: near ? 16 + Math.random() * 18 : 9 + Math.random() * 13, vy: near ? 24 + Math.random() * 18 : 14 + Math.random() * 12, rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * (near ? 1.5 : 1.0), phase: Math.random() * Math.PI * 2, alpha: near ? 0.14 + (i % 3) * 0.04 : 0.24 + (i % 4) * 0.06 };
  });
  state.drops = Array.from({ length: 60 }, (_, i) => {
    const near = i >= 44;
    return { near, x: Math.random() * state.w, y: Math.random() * state.h, len: near ? 20 + Math.random() * 18 : 10 + Math.random() * 14, speed: near ? 560 + Math.random() * 240 : 360 + Math.random() * 180, alpha: near ? 0.20 + Math.random() * 0.14 : 0.09 + Math.random() * 0.13 };
  });
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', e => { state.windBias = ((e.clientX / Math.max(1, state.w)) - 0.5) * 28; }, { passive: true });

  const draw = now => {
    state.rafId = 0;
    if (document.hidden || reducedMotion.matches) return;
    const dt = state.lastNow ? Math.min(0.05, Math.max(0.008, (now - state.lastNow) / 1000)) : 0.016;
    state.lastNow = now;
    state.scrollGust *= Math.exp(-dt * 4.2);
    drawJapanAmbientFrame(ctx, state, dt);
    state.rafId = requestAnimationFrame(draw);
  };
  const start = () => { if (!state.rafId && !reducedMotion.matches) { state.lastNow = 0; state.rafId = requestAnimationFrame(draw); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  start();

  return {
    setMood: next => { state.mood = next; start(); },
    setScrollVelocity: vel => { if (Math.abs(vel) > Math.abs(state.scrollGust)) state.scrollGust = vel; },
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
    rafId = 0; cx += (tx - cx) * 0.1; cy += (ty - cy) * 0.1;
    glow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
    if (Math.hypot(tx - cx, ty - cy) > 0.6) rafId = requestAnimationFrame(step);
  }
  window.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; glow.classList.add('is-active'); if (!rafId) rafId = requestAnimationFrame(step); }, { passive: true });
}

function createMizuhikiDom() {
  const layer = document.createElement('div'); layer.className = 'jp-mizuhiki-layer'; layer.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(SVG_NS, 'svg'); svg.setAttribute('class', 'jp-mizuhiki-svg');
  const mk = (tag, cls, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    if (cls) el.setAttribute('class', cls);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const guidePath = mk('path', 'jp-mizuhiki-guide'), goldPath = mk('path', 'jp-mizuhiki-gold'), cordPath = mk('path', 'jp-mizuhiki-cord');
  const nodesGroup = mk('g'), beadGroup = mk('g');
  beadGroup.append(mk('circle', 'jp-mizuhiki-bead-halo', { r: '13' }), mk('circle', 'jp-mizuhiki-bead-core', { r: '4.8' }));
  svg.append(guidePath, goldPath, cordPath, nodesGroup, beadGroup);
  const tag = document.createElement('div'); tag.className = 'jp-mizuhiki-tag'; tag.innerHTML = '<b>一</b><span>Peta Jepang</span>';
  layer.append(svg, tag);
  document.body.appendChild(layer);
  return { layer, svg, guidePath, goldPath, cordPath, nodesGroup, beadGroup, tag };
}

function rebuildMizuhikiGeometry(dom, state) {
  const absTop = el => (el ? el.getBoundingClientRect().top + window.scrollY : 0);
  const absBottom = el => (el ? el.getBoundingClientRect().bottom + window.scrollY : 0);
  dom.layer.style.height = '0px';
  const W = document.documentElement.clientWidth, H = document.body.offsetHeight;
  dom.layer.style.height = `${H}px`;
  dom.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

  const hero = document.querySelector('.profile-hero');
  const sectionSpecs = [
    { el: document.querySelector('.profile-sidebar'), kanji: '一', label: 'Peta Jepang' },
    { el: document.querySelector('.jp-facts-strip'), kanji: '二', label: 'Fakta Menarik' },
    { el: document.getElementById('tempat'), kanji: '三', label: 'Kaminarimon' },
    { el: document.getElementById('budaya'), kanji: '四', label: 'Aula Senso-ji' },
    { el: document.getElementById('frasa'), kanji: '五', label: 'Sumimasen' },
    { el: document.getElementById('dalami'), kanji: '六', label: 'Ruang Studi' },
    { el: document.querySelector('.photo-gallery'), kanji: '七', label: 'Sungai Sumida' },
  ].filter(s => s.el);
  if (!hero || sectionSpecs.length < 2) return;

  const bodyBox = document.querySelector('.profile-body')?.getBoundingClientRect();
  const wide = W >= 1024 && bodyBox && bodyBox.left >= 52;
  const leftX = wide ? Math.max(24, bodyBox.left * 0.48) : 14;
  const rightX = wide ? Math.min(W - 24, bodyBox.right + (W - bodyBox.right) * 0.52) : 14;
  const midX = W * 0.5;
  state.startY = Math.max(0, absBottom(hero) - 16);
  state.endY = absBottom(sectionSpecs[sectionSpecs.length - 1].el) - 24;

  const buildCurve = (dx = 0) => {
    if (!wide) return `M ${(leftX + dx).toFixed(1)} ${state.startY.toFixed(1)} L ${(leftX + dx).toFixed(1)} ${state.endY.toFixed(1)}`;
    const segs = [`M ${(midX + dx).toFixed(1)} ${state.startY.toFixed(1)}`];
    let prevX = midX, prevBot = state.startY;
    sectionSpecs.forEach((spec, idx) => {
      const x = idx % 2 === 0 ? leftX : rightX, top = absTop(spec.el) + 32, bot = Math.max(top + 56, absBottom(spec.el) - 28);
      const gapY = idx === 0 ? state.startY + 32 : (prevBot + top) * 0.5;
      segs.push(`C ${(prevX + dx).toFixed(1)} ${gapY.toFixed(1)}, ${(x + dx).toFixed(1)} ${gapY.toFixed(1)}, ${(x + dx).toFixed(1)} ${top.toFixed(1)}`, `L ${(x + dx).toFixed(1)} ${bot.toFixed(1)}`);
      prevX = x; prevBot = bot;
    });
    return segs.join(' ');
  };
  const d = buildCurve(0);
  dom.guidePath.setAttribute('d', d); dom.cordPath.setAttribute('d', d); dom.goldPath.setAttribute('d', buildCurve(4.5));
  state.totalLen = dom.cordPath.getTotalLength();
  dom.cordPath.style.strokeDasharray = dom.goldPath.style.strokeDasharray = `${state.totalLen}`;

  state.waypoints = sectionSpecs.map((spec, idx) => {
    const side = wide ? (idx % 2 === 0 ? 'left' : 'right') : 'left';
    return { kanji: spec.kanji, label: spec.label, x: side === 'left' ? leftX : rightX, y: absTop(spec.el) + 56, side, el: null };
  });
  dom.nodesGroup.replaceChildren();
  for (const wp of state.waypoints) {
    const g = document.createElementNS(SVG_NS, 'g');
    g.setAttribute('class', 'jp-mizuhiki-node'); g.setAttribute('transform', `translate(${wp.x.toFixed(1)}, ${wp.y.toFixed(1)})`);
    const ripple = document.createElementNS(SVG_NS, 'circle'); ripple.setAttribute('class', 'jp-mizuhiki-node-ripple'); ripple.setAttribute('r', '14');
    const ring = document.createElementNS(SVG_NS, 'circle'); ring.setAttribute('class', 'jp-mizuhiki-node-ring'); ring.setAttribute('r', '14');
    const txt = document.createElementNS(SVG_NS, 'text'); txt.setAttribute('class', 'jp-mizuhiki-node-kanji'); txt.textContent = wp.kanji;
    g.append(ripple, ring, txt); dom.nodesGroup.appendChild(g); wp.el = g;
  }
}

function updateMizuhikiFrame(dom, state, scrollY) {
  if (state.totalLen <= 0) return;
  const focusY = scrollY + window.innerHeight * 0.55;
  const clampedY = Math.max(state.startY, Math.min(state.endY, focusY));
  let drawnLen = state.totalLen;
  if (focusY <= state.startY) drawnLen = 0;
  else if (focusY < state.endY) {
    let lo = 0, hi = state.totalLen;
    for (let i = 0; i < 13; i++) { const mid = (lo + hi) * 0.5; if (dom.cordPath.getPointAtLength(mid).y < clampedY) lo = mid; else hi = mid; }
    drawnLen = (lo + hi) * 0.5;
  }
  const offset = Math.max(0, state.totalLen - drawnLen).toFixed(1);
  dom.cordPath.style.strokeDashoffset = dom.goldPath.style.strokeDashoffset = offset;
  const pt = dom.cordPath.getPointAtLength(drawnLen);
  dom.beadGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
  const showBead = scrollY > window.innerHeight * 0.16 && focusY < state.endY + 220;
  dom.beadGroup.style.opacity = showBead ? '1' : '0';

  let activeWp = state.waypoints[0];
  for (const wp of state.waypoints) { const passed = focusY >= wp.y - 10; wp.el?.classList.toggle('is-passed', passed); if (passed) activeWp = wp; }
  if (showBead && activeWp && window.innerWidth >= 1024) {
    if (state.lastTagKey !== activeWp.kanji) { state.lastTagKey = activeWp.kanji; dom.tag.innerHTML = `<b>${activeWp.kanji}</b><span>${activeWp.label}</span>`; }
    const tagX = pt.x > window.innerWidth * 0.55 ? Math.max(12, pt.x - 142) : Math.min(window.innerWidth - 150, pt.x + 20);
    dom.tag.style.transform = `translate3d(${tagX.toFixed(1)}px, ${(pt.y - 12).toFixed(1)}px, 0)`;
    dom.tag.classList.add('is-visible');
  } else { dom.tag.classList.remove('is-visible'); }
}

function mountMizuhikiThread() {
  const dom = createMizuhikiDom();
  const state = { totalLen: 0, waypoints: [], startY: 0, endY: 1000, lastTagKey: '' };
  const update = y => updateMizuhikiFrame(dom, state, y);
  rebuildMizuhikiGeometry(dom, state);
  update(window.scrollY);
  let resizeTimer = 0;
  const scheduleRebuild = () => { clearTimeout(resizeTimer); resizeTimer = window.setTimeout(() => { rebuildMizuhikiGeometry(dom, state); update(window.scrollY); }, 80); };
  window.addEventListener('resize', scheduleRebuild, { passive: true });
  window.addEventListener('load', scheduleRebuild, { once: true });
  if ('ResizeObserver' in window) new ResizeObserver(scheduleRebuild).observe(document.body);
  return { update, rebuild: scheduleRebuild };
}

function mountJapanCornerChrome(ambient, audio) {
  const progressLine = document.createElement('div');
  progressLine.className = 'jp-progress-line'; progressLine.setAttribute('aria-hidden', 'true');
  progressLine.innerHTML = '<div class="jp-progress-fill"></div>';
  document.body.appendChild(progressLine);

  if (!reducedMotion.matches) {
    const noren = document.createElement('div'); noren.className = 'jp-noren'; noren.setAttribute('aria-hidden', 'true');
    noren.innerHTML = '<div class="jp-noren-half jp-noren-half--l"><span class="jp-noren-mark">日本</span></div><div class="jp-noren-half jp-noren-half--r"><span class="jp-noren-mark">浅草</span></div>';
    document.body.appendChild(noren);
    window.setTimeout(() => noren.classList.add('is-open'), 260);
    window.setTimeout(() => noren.classList.add('is-gone'), 1320);
  }

  const cornerNav = document.createElement('nav');
  cornerNav.className = 'jp-corner-nav'; cornerNav.setAttribute('aria-label', 'Navigasi cepat dan suasana Jepang');
  cornerNav.innerHTML = `<a class="jp-back-minimal" href="/dashboard" aria-label="Kembali ke Peta 3D Dashboard">&#8592; Peta 3D</a><div class="jp-atmo-bar" role="group" aria-label="Suasana waktu Tokyo"><button type="button" class="jp-atmo-btn" data-set-mood="morning">朝 <span>Pagi</span></button><button type="button" class="jp-atmo-btn is-active" data-set-mood="dusk">夕 <span>Senja</span></button><button type="button" class="jp-atmo-btn" data-set-mood="night">夜 <span>Malam</span></button><span class="jp-atmo-sep" aria-hidden="true"></span><button type="button" class="jp-atmo-btn" id="jp-sound-toggle" aria-pressed="false" title="Suara lonceng angin Furin dan hujan Tokyo">音 <span>Suara</span></button></div>`;
  document.body.appendChild(cornerNav);

  cornerNav.querySelectorAll('[data-set-mood]').forEach(btn => btn.addEventListener('click', () => {
    const m = btn.dataset.setMood;
    document.body.dataset.jpMood = m; ambient?.setMood(m); audio.setMood(m);
    cornerNav.querySelectorAll('[data-set-mood]').forEach(b => b.classList.toggle('is-active', b === btn));
  }));
  const soundBtn = cornerNav.querySelector('#jp-sound-toggle');
  soundBtn?.addEventListener('click', async () => {
    const on = await audio.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    const sp = soundBtn.querySelector('span'); if (sp) sp.textContent = on ? 'Aktif' : 'Suara';
  });
  return progressLine.firstElementChild;
}

function enhanceJapanHero() {
  const hero = document.querySelector('.profile-hero'), heroCopy = hero?.querySelector('.hero-copy');
  const leadFigure = hero?.querySelector('.photo-lead'), leadImg = leadFigure?.querySelector('img'), titleEl = document.getElementById('country-title');
  if (!hero || !heroCopy || !titleEl) return { heroCopy, leadImg, tategaki: null, scrollCue: null };

  if (leadFigure && leadImg) {
    const vignette = document.createElement('div'); vignette.className = 'jp-hero-vignette'; vignette.setAttribute('aria-hidden', 'true');
    leadImg.after(vignette);
  }
  const tategaki = document.createElement('div'); tategaki.className = 'jp-tategaki'; tategaki.setAttribute('aria-hidden', 'true'); tategaki.textContent = '浅草・東京';
  const scrollCue = document.createElement('a'); scrollCue.className = 'jp-hero-scroll-cue'; scrollCue.href = '#peta';
  scrollCue.innerHTML = '<span>下へ · Susuri Asakusa</span><span class="jp-hero-scroll-stem" aria-hidden="true"></span>';
  hero.append(tategaki, scrollCue);

  const meta = document.createElement('div'); meta.className = 'jp-meta-line';
  meta.innerHTML = '<span id="jp-tokyo-clock">Tokyo · JST</span><span aria-hidden="true">·</span><span>35.7° LU, 139.8° BT</span><span aria-hidden="true">·</span><span>5.785 km dari Jakarta</span>';
  heroCopy.prepend(meta);

  const updateClock = () => {
    const clockEl = document.getElementById('jp-tokyo-clock');
    if (!clockEl) return;
    try {
      const now = new Date();
      const timeStr = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
      const hr = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', hour: 'numeric', hour12: false }).format(now));
      clockEl.textContent = `Tokyo ${timeStr} JST · ${hr < 11 ? 'Pagi' : hr < 15 ? 'Siang' : hr < 18 ? 'Sore' : 'Malam'}`;
    } catch { clockEl.textContent = 'Tokyo · UTC+9'; }
  };
  updateClock();
  window.setInterval(updateClock, 30000);

  const headingRow = document.createElement('div'); headingRow.className = 'jp-hero-heading-row'; titleEl.replaceWith(headingRow);
  const hanko = document.createElement('span'); hanko.className = 'jp-hanko-seal'; hanko.setAttribute('aria-hidden', 'true'); hanko.textContent = '日本';
  headingRow.append(titleEl, hanko);

  const entryBtn = heroCopy.querySelector('.profile-entry');
  if (entryBtn) {
    const actions = document.createElement('div'); actions.className = 'jp-hero-actions';
    const missionLink = document.createElement('a'); missionLink.className = 'jp-hero-mission-link'; missionLink.href = '/dashboard?negara=JPN'; missionLink.innerHTML = 'Misi Meja 3D &#8594;';
    entryBtn.replaceWith(actions); actions.append(entryBtn, missionLink);
  }
  return { heroCopy, leadImg, tategaki, scrollCue };
}

function attachJapanPhotoHotspots(sectionEl, spots) {
  const fig = sectionEl?.querySelector('.photo-in-story'), img = fig?.querySelector('img');
  if (!fig || !img || !spots.length) return;
  fig.classList.add('jp-hotspot-stage');
  const card = document.createElement('div'); card.className = 'jp-hotspot-card'; card.setAttribute('role', 'status'); card.setAttribute('aria-live', 'polite');
  let active = 0;
  const renderCard = () => {
    const s = spots[active];
    btns.forEach((b, i) => b.classList.toggle('is-active', i === active));
    card.innerHTML = `<strong><span>${s.title}</span><em>Titik ${active + 1}/${spots.length} · Sentuh foto</em></strong><p>${s.copy}</p>`;
  };
  const btns = spots.map((sp, idx) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = `jp-hotspot-pin${idx === 0 ? ' is-active' : ''}`;
    b.style.left = `${sp.x}%`; b.style.top = `${sp.y}%`; b.textContent = String(idx + 1); b.setAttribute('aria-label', sp.title);
    b.addEventListener('click', e => { e.stopPropagation(); active = idx; renderCard(); });
    return b;
  });
  renderCard();
  fig._jpHotspots = btns;
  fig.appendChild(card);
}

function enhanceJapanStorySections() {
  const sidebarEl = document.querySelector('.profile-sidebar');
  if (sidebarEl) {
    const facts = document.createElement('section'); facts.className = 'jp-facts-strip'; facts.setAttribute('aria-label', 'Fakta singkat Jepang');
    facts.innerHTML = '<div class="jp-facts-head"><span>Fakta Singkat Jepang</span><small>4 hal unik yang paling sering bikin pelancong kaget</small></div><div class="jp-facts-grid"><article class="jp-fact-cell"><div class="jp-fact-thumb"><img src="/landing/profile/photos/JPN/senso-ji.webp" alt="Gerbang kuil Senso-ji di Asakusa" loading="lazy"></div><div class="jp-fact-body"><span class="jp-fact-num">645 M</span><strong>Lebih Tua dari Tokyo</strong><p>Kuil Senso-ji berdiri seribu tahun sebelum Tokyo jadi ibu kota.</p></div></article><article class="jp-fact-cell"><div class="jp-fact-thumb"><img src="/landing/profile/asakusa.jpg" alt="Lentera merah raksasa Kaminarimon" loading="lazy"></div><div class="jp-fact-body"><span class="jp-fact-num">700 kg</span><strong>Lentera Kaminarimon</strong><p>Dirakit manual dari kertas washi oleh pengrajin Kyoto tiap 10 tahun.</p></div></article><article class="jp-fact-cell"><div class="jp-fact-thumb"><img src="/landing/profile/photos/JPN/ojigi-etiquette.webp" alt="Ilustrasi tradisi membungkuk Ojigi di Asakusa" loading="lazy"></div><div class="jp-fact-body"><span class="jp-fact-num">3 Sudut</span><strong>Etika Bungkuk Ojigi</strong><p>15° untuk sapaan ringan, 30° hormat standar, 45° hormat terdalam.</p></div></article><article class="jp-fact-cell"><div class="jp-fact-thumb"><img src="/landing/profile/photos/JPN/ningyo-yaki.webp" alt="Kue Ningyo-yaki hangat khas Nakamise" loading="lazy"></div><div class="jp-fact-body"><span class="jp-fact-num">0 Tip</span><strong>Makan di Sisi Kios</strong><p>Tidak perlu memberi tip, dan camilan dihabiskan dekat kios penjual.</p></div></article></div>';
    sidebarEl.after(facts);
  }
  const structureSpread = (sectionEl, photoFirst = false) => {
    if (!sectionEl) return null;
    const photo = sectionEl.querySelector('.photo-in-story'), col = document.createElement('div');
    col.className = 'jp-chapter-col';
    for (const el of [...sectionEl.children].filter(el => el !== photo)) col.appendChild(el);
    sectionEl.replaceChildren();
    if (photo && photoFirst) sectionEl.append(photo, col);
    else if (photo) sectionEl.append(col, photo);
    else sectionEl.append(col);
    return col;
  };
  const tempatSec = document.getElementById('tempat'), tempatCol = structureSpread(tempatSec, false);
  if (tempatCol) {
    const link = document.createElement('a'); link.className = 'jp-deep-link'; link.href = '/profil/jepang/jelajah'; link.innerHTML = 'Eksplor Rute 4 Pos & Sejarah &#8594;';
    tempatCol.appendChild(link);
    attachJapanPhotoHotspots(tempatSec, [
      { x: 50, y: 26, title: 'Atap Hozomon & Aula Senso-ji', copy: 'Ujung lorong Nakamise langsung mengarah ke gerbang dalam kuil tertua di Tokyo.' },
      { x: 22, y: 46, title: 'Deretan Kios Era Edo', copy: 'Hampir 90 kios tradisional menjual kipas lipat, yukata, dan ningyo-yaki hangat.' },
      { x: 76, y: 54, title: 'Etika Lorong Ramai', copy: 'Habiskan camilan di samping kios tempat membeli, bukan sambil berjalan.' },
    ]);
  }
  const budayaSec = document.getElementById('budaya'), budayaCol = structureSpread(budayaSec, true);
  if (budayaCol) {
    const link = document.createElement('a'); link.className = 'jp-deep-link'; link.href = '/profil/jepang/budaya'; link.innerHTML = 'Coba Omikuji & Lab Ojigi &#8594;';
    budayaCol.appendChild(link);
    attachJapanPhotoHotspots(budayaSec, [
      { x: 48, y: 34, title: 'Gerbang Kayu Merah (Shuin)', copy: 'Warna merah vermilion diyakini menjaga kawasan kuil dari energi buruk.' },
      { x: 32, y: 66, title: 'Jalur Samping Pengunjung', copy: 'Pengunjung berjalan rapi di tepi jalur sambil menurunkan volume suara.' },
      { x: 64, y: 48, title: 'Atap Melengkung Aula Utama', copy: 'Tepat di depan aula terdapat tungku dupa jokoro tempat warga mengibaskan asap.' },
    ]);
  }
  const frasaSec = document.getElementById('frasa');
  if (frasaSec) {
    const audioRow = frasaSec.querySelector('.phrase-audio-row');
    if (audioRow) {
      const slowBtn = document.createElement('button'); slowBtn.type = 'button'; slowBtn.className = 'jp-slow-btn'; slowBtn.textContent = 'Pelan 0.7x';
      slowBtn.addEventListener('click', () => {
        if (!('speechSynthesis' in window)) return;
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance('すみません'); u.lang = 'ja-JP'; u.rate = 0.68;
          const ja = (window.speechSynthesis.getVoices?.() || []).find(v => v.lang?.toLowerCase().startsWith('ja'));
          if (ja) u.voice = ja;
          window.speechSynthesis.speak(u);
        } catch { /* unsupported engine */ }
      });
      audioRow.appendChild(slowBtn);
    }
    const visualNote = document.createElement('div'); visualNote.className = 'jp-frasa-visual';
    visualNote.innerHTML = '<img src="/landing/profile/photos/JPN/ramen-counter.webp" alt="Suasana kedai kayu Tokyo untuk mempraktikkan sapaan Sumimasen" loading="lazy"><div><strong style="display:block;font-size:1rem;color:var(--jp-ink);margin-bottom:6px;">Praktik Langsung di 4 Situasi Tokyo</strong><p style="margin:0 0 12px;font-size:.92rem;color:var(--jp-muted);line-height:1.58;">Mulai dari memesan di kedai ramen, bertanya arah di stasiun, hingga belanja oleh-oleh di Nakamise.</p><a class="jp-deep-link" style="margin-top:0;" href="/profil/jepang/bahasa">Latihan 12 Frasa &amp; Simulasi Dialog &#8594;</a></div>';
    frasaSec.appendChild(visualNote);
  }
  return { tempatSec, budayaSec, frasaSec };
}

function injectJapanPortalRooms() {
  const chaptersWrap = document.querySelector('.story-chapters');
  if (!chaptersWrap) return;
  let visited = new Set();
  try { const raw = JSON.parse(localStorage.getItem('sapa-asia.jpn.rooms') || '[]'); if (Array.isArray(raw)) visited = new Set(raw); } catch { /* ignore */ }
  const expLink = chaptersWrap.querySelector('.expedition-link');
  const rooms = [
    { key: 'jelajah', num: '01', kanji: '旅', role: 'Tur Kamera Interaktif', title: 'Susuri Asakusa', href: '/profil/jepang/jelajah', photo: '/landing/profile/asakusa.jpg', desc: 'Langkahkan kamera dari Kaminarimon sampai tepi Sungai Sumida.' },
    { key: 'budaya', num: '02', kanji: '礼', role: 'Panggung Ritual & Etika', title: 'Kuil Senso-ji', href: '/profil/jepang/budaya', photo: '/landing/profile/photos/JPN/omikuji-ritual.webp', desc: 'Kocok tabung Omikuji, geser sudut Ojigi, dan cicip kudapan lokal.' },
    { key: 'bahasa', num: '03', kanji: '言', role: 'Simulasi Orang Pertama', title: 'Dialog Tokyo', href: '/profil/jepang/bahasa', photo: '/landing/profile/photos/JPN/ramen-counter.webp', desc: 'Berdiri langsung di kedai, stasiun, dan kuil untuk membalas warga lokal.' },
  ];
  const portal = document.createElement('section'); portal.className = 'jp-portal-section'; portal.id = 'dalami'; portal.setAttribute('aria-label', 'Tiga ruang pengalaman Jepang');
  portal.innerHTML = `<div class="jp-portal-head"><div><span class="chapter-type">Masuk Lebih Dalam</span><h2>Tiga Pengalaman Interaktif Jepang</h2></div><span class="jp-portal-progress">${visited.size} dari 3 ruang dikunjungi</span></div><div class="jp-door-strip">${rooms.map(r => `<a class="jp-door" href="${r.href}"><img class="jp-door-bg" src="${r.photo}" alt="${r.title}" loading="lazy"><div class="jp-door-scrim" aria-hidden="true"></div><div class="jp-door-top"><span class="jp-door-num">${r.num}</span><span class="jp-door-kanji" aria-hidden="true">${r.kanji}</span></div><div class="jp-door-bottom"><span class="jp-door-role">${r.role}</span><h3>${r.title}</h3><p>${r.desc}</p><span class="jp-door-arrow">${visited.has(r.key) ? 'Masuk kembali' : 'Mulai masuk'} <span aria-hidden="true">&#8594;</span></span></div></a>`).join('')}</div><div class="jp-portal-footer-row"><span style="font-size:.9rem;color:var(--jp-muted);">Atau langsung uji ketangkasanmu di diorama meja 3D.</span></div>`;
  if (expLink) portal.querySelector('.jp-portal-footer-row')?.appendChild(expLink);
  chaptersWrap.appendChild(portal);
}

function mountJapanLightbox() {
  const lightbox = document.createElement('div'); lightbox.className = 'jp-lightbox'; lightbox.hidden = true;
  lightbox.innerHTML = '<button type="button" class="jp-lightbox-close" aria-label="Tutup foto">&#10005;</button><div class="jp-lightbox-inner"><img id="jp-lb-img" alt=""><div class="jp-lightbox-cap" id="jp-lb-cap"></div></div>';
  document.body.appendChild(lightbox);
  const lbImg = lightbox.querySelector('#jp-lb-img'), lbCap = lightbox.querySelector('#jp-lb-cap');
  const closeLb = () => { lightbox.hidden = true; delete document.body.dataset.jpLightbox; };
  lightbox.querySelector('.jp-lightbox-close')?.addEventListener('click', closeLb);
  lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLb(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !lightbox.hidden) closeLb(); });
  document.querySelectorAll('.photo-in-story, .photo-supporting').forEach(fig => fig.addEventListener('click', e => {
    if (e.target.closest('a, button, .jp-hotspot-card')) return;
    const img = fig.querySelector('img');
    if (!img) return;
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    lbCap.textContent = fig.querySelector('.photo-caption')?.textContent || img.alt;
    lightbox.hidden = false; document.body.dataset.jpLightbox = 'open';
  }));
}

function bootJapanWorld() {
  document.body.classList.add('world-jpn');
  document.body.dataset.jpMood = 'dusk';
  const audio = createJapanAudio(), ambient = mountAmbientCanvas();
  mountLanternGlow();
  const progressFill = mountJapanCornerChrome(ambient, audio);
  const { heroCopy, leadImg, tategaki, scrollCue } = enhanceJapanHero();
  const { tempatSec, budayaSec, frasaSec } = enhanceJapanStorySections();
  injectJapanPortalRooms();

  const kanjiNodes = [[tempatSec, '道'], [budayaSec, '祈'], [frasaSec, '言'], [document.querySelector('.photo-gallery'), '川']]
    .filter(([el]) => Boolean(el))
    .map(([el, ch]) => { const k = document.createElement('span'); k.className = 'jp-bg-kanji'; k.setAttribute('aria-hidden', 'true'); k.textContent = ch; el.prepend(k); return { parent: el, el: k }; });
  const parallaxPhotos = [];
  document.querySelectorAll('.photo-in-story, .photo-supporting').forEach(fig => {
    const img = fig.querySelector('img'); if (!img) return;
    const frame = document.createElement('div'); frame.className = 'jp-photo-frame';
    if (!reducedMotion.matches) frame.classList.add('jp-curtain-init');
    img.replaceWith(frame); frame.appendChild(img);
    if (Array.isArray(fig._jpHotspots)) for (const b of fig._jpHotspots) frame.appendChild(b);
    parallaxPhotos.push({ frame, img });
  });
  if (!reducedMotion.matches) {
    document.querySelectorAll('.story-chapter h2, #frasa .phrase > p:first-child').forEach(el => {
      const wrap = document.createElement('span'); wrap.className = 'jp-mask-wrap';
      const inner = document.createElement('span'); inner.className = 'jp-mask-inner'; inner.textContent = el.textContent;
      wrap.appendChild(inner); el.replaceChildren(wrap);
    });
  }
  const mizuhikiRef = mountMizuhikiThread();
  const chapters = [...document.querySelectorAll('.story-chapter')];
  if (!reducedMotion.matches) chapters.forEach(c => c.classList.add('jp-reveal-init'));
  else parallaxPhotos.forEach(item => item.frame.classList.add('jp-curtain-in'));

  const revealInViewport = vh => {
    for (const c of chapters) if (!c.classList.contains('jp-reveal-in')) { const r = c.getBoundingClientRect(); if (r.top < vh * 0.94 && r.bottom > 0) c.classList.add('jp-reveal-in'); }
    for (const item of parallaxPhotos) if (!item.frame.classList.contains('jp-curtain-in')) { const r = (item.frame.parentElement || item.frame).getBoundingClientRect(); if (r.top < vh * 0.95 && r.bottom > 0) item.frame.classList.add('jp-curtain-in'); }
  };
  const scroller = createSmoothScroller((y, vel) => {
    const vh = window.innerHeight || 800, maxY = Math.max(1, document.documentElement.scrollHeight - vh);
    if (progressFill) progressFill.style.transform = `scaleX(${Math.max(0, Math.min(1, y / maxY)).toFixed(4)})`;
    ambient?.setScrollVelocity(vel); mizuhikiRef?.update(y); revealInViewport(vh);
    if (reducedMotion.matches) return;
    if (y < vh * 1.25) {
      const ratio = Math.min(1, y / vh);
      if (leadImg) leadImg.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0) scale(${(1.03 + ratio * 0.09).toFixed(4)})`;
      if (heroCopy) { heroCopy.style.transform = `translate3d(0, ${(-y * 0.16).toFixed(1)}px, 0)`; heroCopy.style.opacity = `${Math.max(0, 1 - ratio * 1.15).toFixed(3)}`; }
      if (tategaki) tategaki.style.transform = `translate3d(0, ${(y * 0.34).toFixed(1)}px, 0)`;
      if (scrollCue) scrollCue.style.opacity = `${Math.max(0, 1 - ratio * 4.2).toFixed(3)}`;
    }
    for (const item of parallaxPhotos) { const r = item.frame.getBoundingClientRect(); if (r.bottom >= -80 && r.top <= vh + 80) item.img.style.transform = `translate3d(0, ${Math.max(-28, Math.min(28, (((r.top + r.height * 0.5) / vh) - 0.5) * -46)).toFixed(1)}px, 0) scale(1.10)`; }
    for (const k of kanjiNodes) { const r = k.parent.getBoundingClientRect(); if (r.bottom >= -120 && r.top <= vh + 120) k.el.style.transform = `translate3d(0, ${Math.max(-64, Math.min(64, (((r.top + r.height * 0.5) / vh) - 0.5) * 92)).toFixed(1)}px, 0)`; }
  });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
    const target = document.getElementById(link.getAttribute('href')?.slice(1) || '');
    if (target) { e.preventDefault(); scroller.scrollToElement(target, 48); }
  }));
  mountJapanLightbox();
  revealInViewport(window.innerHeight || 800);
  scroller.refresh();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootJapanWorld, { once: true });
} else {
  bootJapanWorld();
}
