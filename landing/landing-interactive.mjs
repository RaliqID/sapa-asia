import { getCurrentUser, loginDemo } from './auth.mjs';
import { mountAnatomyFlythrough } from './anatomy-flythrough.mjs';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function mountExpeditionThread() {
  const wrap = document.getElementById('journey-thread-wrap');
  const svg = document.getElementById('journey-thread-svg');
  const track = document.getElementById('thread-track');
  const halo = document.getElementById('thread-halo');
  const active = document.getElementById('thread-active');
  const head = document.getElementById('thread-head');
  const trailDot = document.getElementById('thread-trail-dot');
  const darkSection = document.getElementById('cara-kerja') || document.getElementById('perjalanan');
  const roadmapEl = document.getElementById('how-roadmap');
  const revealHeading = document.querySelector('[data-scroll-reveal]');
  if (!wrap || !svg || !track || !halo || !active || !head) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';

  // Split reveal headline into individual word spans
  let words = [];
  if (revealHeading) {
    const rawWords = revealHeading.textContent.trim().split(/\s+/);
    revealHeading.replaceChildren(...rawWords.flatMap((word, i) => {
      const span = document.createElement('span');
      span.className = 'reveal-word';
      span.textContent = word;
      if (reducedMotion.matches) span.dataset.lit = 'true';
      return i < rawWords.length - 1 ? [span, document.createTextNode(' ')] : [span];
    }));
    words = Array.from(revealHeading.querySelectorAll('.reveal-word'));
  }

  // Create polarity gradients inside SVG <defs> so line automatically switches
  // from Deep Forest Ink on light sections to Luminous Cream/Amber on dark sections
  const defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS, 'defs'), svg.firstChild);

  function makeGrad(id) {
    const grad = document.createElementNS(NS, 'linearGradient');
    grad.id = id;
    grad.setAttribute('gradientUnits', 'userSpaceOnUse');
    grad.setAttribute('x1', '0');
    grad.setAttribute('x2', '0');
    grad.setAttribute('y1', '0');
    defs.appendChild(grad);
    return grad;
  }

  const activeGrad = makeGrad('thread-active-grad');
  const trackGrad = makeGrad('thread-track-grad');
  const haloGrad = makeGrad('thread-halo-grad');

  function setGradientStops(grad, height, splitPx, lightColor, darkColor) {
    grad.setAttribute('y2', String(height));
    const ratio = clamp(splitPx / Math.max(1, height), 0.02, 0.98);
    const band = Math.min(0.012, 18 / Math.max(1, height));
    const stops = [
      [0, lightColor],
      [Math.max(0, ratio - band), lightColor],
      [Math.min(1, ratio + band), darkColor],
      [1, darkColor],
    ];
    grad.replaceChildren(...stops.map(([offset, color]) => {
      const s = document.createElementNS(NS, 'stop');
      s.setAttribute('offset', (offset * 100).toFixed(2) + '%');
      s.setAttribute('stop-color', color);
      return s;
    }));
  }

  active.setAttribute('stroke', 'url(#thread-active-grad)');
  track.setAttribute('stroke', 'url(#thread-track-grad)');
  halo.setAttribute('stroke', 'url(#thread-halo-grad)');

  let totalLen = 1;
  let darkSplitY = 600;
  let threadHeight = 900;
  let targetProgress = reducedMotion.matches ? 1 : 0;
  let currentProgress = targetProgress;
  let rafId = 0;

  function buildPath(w, h) {
    const isNarrow = w < 720;
    const endX = isNarrow ? 18 : w * 0.5;
    const pts = isNarrow
      ? [
          [w * 0.94, 0],
          [w * 0.94, h * 0.42],
          [w * 0.92, h * 0.72],
          [endX, h],
        ]
      : [
          [w * 0.18, 0],
          [w * 0.84, h * 0.38],
          [w * 0.78, h * 0.74],
          [endX, h],
        ];

    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midY = (p0[1] + p1[1]) * 0.5;
      d += ` C ${p0[0].toFixed(1)} ${midY.toFixed(1)}, ${p1[0].toFixed(1)} ${midY.toFixed(1)}, ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    }
    return d;
  }

  function offsetTopWithin(el, ancestor) {
    let y = 0;
    let cur = el;
    while (cur && cur !== ancestor && cur instanceof HTMLElement) {
      y += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return y;
  }

  function layout() {
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const fullH = Math.max(400, Math.round(wrap.offsetHeight));
    const roadmapTop = roadmapEl
      ? Math.max(240, Math.round(offsetTopWithin(roadmapEl, wrap) + 14))
      : fullH;
    threadHeight = Math.min(fullH, roadmapTop);

    svg.setAttribute('viewBox', `0 0 ${w} ${threadHeight}`);
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(threadHeight));
    svg.style.height = `${threadHeight}px`;

    const d = buildPath(w, threadHeight);
    track.setAttribute('d', d);
    halo.setAttribute('d', d);
    active.setAttribute('d', d);

    totalLen = Math.max(1, active.getTotalLength());
    active.style.strokeDasharray = `${totalLen} ${totalLen}`;
    halo.style.strokeDasharray = `${totalLen} ${totalLen}`;

    darkSplitY = darkSection ? offsetTopWithin(darkSection, wrap) : threadHeight * 0.52;
    setGradientStops(activeGrad, threadHeight, darkSplitY, '#17342b', '#faf4e4');
    setGradientStops(trackGrad, threadHeight, darkSplitY, 'rgba(23, 52, 43, 0.16)', 'rgba(250, 244, 228, 0.16)');
    setGradientStops(haloGrad, threadHeight, darkSplitY, 'rgba(235, 173, 87, 0.35)', 'rgba(250, 244, 228, 0.42)');

    renderFrame(currentProgress);
  }

  function updateWordReveal() {
    if (!revealHeading || !words.length) return;
    if (reducedMotion.matches) {
      for (const word of words) word.dataset.lit = 'true';
      return;
    }
    const r = revealHeading.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const progress = clamp((vh * 0.78 - r.top) / Math.max(180, r.height + vh * 0.28), 0, 1);
    const litCount = Math.round(progress * words.length);
    for (let i = 0; i < words.length; i++) {
      words[i].dataset.lit = String(i < litCount);
    }
  }

  function renderFrame(progress) {
    const p = clamp(progress, 0, 1);
    const drawLen = totalLen * p;
    const offset = totalLen - drawLen;
    active.style.strokeDashoffset = String(offset);
    halo.style.strokeDashoffset = String(offset);

    if (p <= 0.004 || p >= 0.992 || reducedMotion.matches) {
      head.style.opacity = '0';
      if (trailDot) trailDot.style.opacity = '0';
      return;
    }

    const pt = active.getPointAtLength(drawLen);
    const ahead = active.getPointAtLength(Math.min(totalLen, drawLen + 2));
    const behind = active.getPointAtLength(Math.max(0, drawLen - 2));
    const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * (180 / Math.PI);

    const onDark = pt.y >= darkSplitY - 6;
    svg.dataset.tone = onDark ? 'dark' : 'light';

    head.style.opacity = '1';
    head.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);

    if (trailDot) {
      if (drawLen > 42) {
        const tPt = active.getPointAtLength(drawLen - 34);
        trailDot.style.opacity = '1';
        trailDot.setAttribute('transform', `translate(${tPt.x.toFixed(1)} ${tPt.y.toFixed(1)})`);
      } else {
        trailDot.style.opacity = '0';
      }
    }
  }

  function computeTarget() {
    if (reducedMotion.matches) return 1;
    const rect = wrap.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const leadLineY = vh * 0.62;
    const traveled = leadLineY - rect.top;
    return clamp(traveled / Math.max(1, threadHeight), 0, 1);
  }

  function tick() {
    rafId = 0;
    const diff = targetProgress - currentProgress;
    if (Math.abs(diff) < 0.0005) {
      currentProgress = targetProgress;
      renderFrame(currentProgress);
      return;
    }
    currentProgress += diff * 0.16;
    renderFrame(currentProgress);
    rafId = requestAnimationFrame(tick);
  }

  function onScroll() {
    targetProgress = computeTarget();
    updateWordReveal();
    if (reducedMotion.matches) {
      currentProgress = 1;
      renderFrame(1);
      return;
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver(() => {
    layout();
    onScroll();
  });
  ro.observe(wrap);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { layout(); onScroll(); }, { passive: true });
  reducedMotion.addEventListener('change', () => { layout(); onScroll(); });

  layout();
  targetProgress = computeTarget();
  currentProgress = targetProgress;
  renderFrame(currentProgress);
  updateWordReveal();
}

function mountBoardingCta() {
  const section = document.getElementById('mulai');
  if (!section) return;

  const holderEl = document.getElementById('boarding-holder');
  const primaryBtn = document.getElementById('boarding-primary-cta');
  const demoBtn = document.getElementById('boarding-demo-cta');
  const stampBtn = document.getElementById('boarding-stamp-preview');

  const user = getCurrentUser();
  if (user) {
    if (holderEl) holderEl.textContent = user.name;
    if (primaryBtn) {
      primaryBtn.href = '/dashboard';
      primaryBtn.textContent = 'Lanjutkan ke Dashboard →';
    }
    if (demoBtn) demoBtn.hidden = true;
  }

  demoBtn?.addEventListener('click', () => {
    loginDemo();
    location.href = '/dashboard';
  });

  stampBtn?.addEventListener('click', () => {
    stampBtn.dataset.stamped = 'false';
    void stampBtn.offsetWidth;
    stampBtn.dataset.stamped = 'true';
    const caption = stampBtn.querySelector('small');
    if (caption) caption.textContent = 'TERCAP · SIAP TERBANG';
  });
}

// 3 handcrafted cumulus silhouettes (tall puff, wide soft, twin crown) with shaded under-crescent
const CLOUD_SHAPES = [
  {
    vb: '0 0 320 150',
    body: 'M46 132 C22 132 10 120 10 105 C10 90 24 80 42 79 C48 56 70 40 96 42 C110 18 140 6 172 10 C202 14 226 34 234 60 C252 56 272 66 280 84 C298 86 310 98 310 112 C310 126 296 132 274 132 Z',
    shade: 'M46 132 C30 132 18 126 14 116 C56 122 86 106 116 112 C158 120 202 104 246 114 C272 120 294 118 308 114 C306 126 294 132 274 132 Z',
  },
  {
    vb: '0 0 360 145',
    body: 'M44 128 C20 128 8 116 8 102 C8 88 22 76 42 74 C54 44 88 24 126 28 C148 12 182 8 212 24 C236 16 266 26 282 48 C306 48 326 64 330 84 C344 88 352 98 352 110 C352 122 338 128 316 128 Z',
    shade: 'M44 128 C26 128 14 122 10 112 C62 118 118 100 176 108 C236 116 292 106 348 110 C346 122 334 128 314 128 Z',
  },
  {
    vb: '0 0 300 148',
    body: 'M42 132 C20 132 10 120 10 106 C10 92 24 80 42 80 C50 48 82 26 118 30 C138 10 174 8 198 28 C220 26 244 40 254 64 C274 68 290 84 290 104 C290 122 276 132 252 132 Z',
    shade: 'M42 132 C26 132 14 124 12 114 C52 118 82 96 122 104 C166 114 214 108 286 112 C282 124 270 132 250 132 Z',
  },
];

// 26 overlapping cumulus clouds across 4 depth planes (z=1 far mist .. z=4 hero foreground)
// [x%, y%, widthVw, depth(1..4), shapeIdx, frontLayer]
const CLOUD_SEA = [
  // Layer 1: Far soft mist clouds filling the entire sky backdrop
  [12, 16, 42, 1, 1, false],
  [52, 10, 46, 1, 0, false],
  [88, 18, 44, 1, 2, false],
  [20, 56, 48, 1, 0, false],
  [80, 52, 46, 1, 1, false],
  [50, 74, 52, 1, 1, false],

  // Layer 2: Mid-far cumulus giving dense layered depth
  [6, 36, 30, 2, 0, false],
  [30, 22, 26, 2, 2, false],
  [68, 24, 28, 2, 0, false],
  [94, 38, 30, 2, 1, false],
  [16, 76, 32, 2, 1, false],
  [84, 76, 32, 2, 0, false],
  [44, 58, 26, 2, 2, false],
  [62, 60, 24, 2, 0, false],

  // Layer 3: Mid-near bright clouds framing the sunlit center window
  [18, 10, 24, 3, 2, false],
  [82, 12, 25, 3, 0, false],
  [8, 62, 28, 3, 1, false],
  [92, 62, 28, 3, 2, false],
  [30, 42, 21, 3, 0, false],
  [72, 40, 22, 3, 1, false],

  // Layer 4: Hero foreground bright sunlit cumulus (in front of Nara's shoulders + edges)
  [50, 92, 38, 4, 1, true],
  [24, 90, 34, 4, 0, true],
  [76, 90, 34, 4, 2, true],
  [4, 88, 30, 4, 2, true],
  [96, 88, 30, 4, 0, true],
  [10, 8, 26, 4, 1, true],
  [90, 8, 26, 4, 0, true],
];

const DEPTH_PALETTES = {
  1: { body: '#d3e5dd', shade: '#c2d8cf', op: 0.9, speed: 0.72, scale: 1.38 },
  2: { body: '#e5f1ec', shade: '#d1e3db', op: 0.96, speed: 1.05, scale: 1.65 },
  3: { body: '#f4faf7', shade: '#dcebe4', op: 0.98, speed: 1.48, scale: 1.98 },
  4: { body: '#ffffff', shade: '#e2efe9', op: 1.0, speed: 1.95, scale: 2.35 },
};

function populateCloudSea(backHost, frontHost) {
  const NS = 'http://www.w3.org/2000/svg';
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const isMobile = vw < 640;
  const items = [];

  CLOUD_SEA.forEach(([x, y, wVw, depth, shapeIdx, isFront], idx) => {
    const shape = CLOUD_SHAPES[shapeIdx % CLOUD_SHAPES.length];
    const pal = DEPTH_PALETTES[depth];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', shape.vb);
    svg.setAttribute('class', 'cloud-puff');
    svg.setAttribute('aria-hidden', 'true');

    const inner = document.createElementNS(NS, 'g');
    inner.setAttribute('class', 'cloud-puff-inner');

    const body = document.createElementNS(NS, 'path');
    body.setAttribute('d', shape.body);
    body.setAttribute('fill', pal.body);

    const shade = document.createElementNS(NS, 'path');
    shade.setAttribute('d', shape.shade);
    shade.setAttribute('fill', pal.shade);

    inner.append(body, shade);
    svg.appendChild(inner);

    // Compute clear curtain-parting vector: left clouds glide LEFT, right clouds glide RIGHT,
    // top clouds lift UP, bottom clouds sweep DOWN at clearly visible cinematic speed!
    let dx = x - 50;
    let dy = y - 48;
    if (Math.abs(dx) < 8) dx = idx % 2 === 0 ? -18 : 18;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const flyPxX = Math.round(nx * vw * 0.56 * (0.75 + depth * 0.16));
    const flyPxY = Math.round(ny * vh * 0.42 * (0.75 + depth * 0.16));

    // Gentle center-outward stagger so an opening window blooms right over 3D Asia
    const dist = Math.hypot(x - 50, y - 48);
    const delayMs = Math.round(Math.min(260, (dist / 65) * 240));
    const widthVal = isMobile ? `${Math.round(wVw * 1.9)}vw` : `${wVw}vw`;

    svg.style.setProperty('--x', `${x}%`);
    svg.style.setProperty('--y', `${y}%`);
    svg.style.setProperty('--w', widthVal);
    svg.style.setProperty('--op', String(pal.op));
    svg.style.setProperty('--drift', `${6 + depth * 3}px`);
    svg.style.setProperty('--dur', `${7 + (idx % 5) * 1.5}s`);
    svg.style.setProperty('--drift-delay', `${-(idx % 6) * 0.8}s`);

    (isFront ? frontHost : backHost)?.appendChild(svg);
    items.push({
      el: svg,
      op: pal.op,
      flyPxX,
      flyPxY,
      endScale: Number((1.15 + depth * 0.14).toFixed(2)),
      delayMs,
      durationMs: 1450 + depth * 120,
    });
  });

  return items;
}

function mountCloudOpening() {
  const curtain = document.getElementById('cloud-opening');
  if (!curtain) return;
  if (document.documentElement.classList.contains('skip-cloud-intro')) {
    curtain.dataset.state = 'done';
    return;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    curtain.dataset.state = 'done';
    return;
  }

  const clouds = populateCloudSea(
    document.getElementById('cloud-field-back'),
    document.getElementById('cloud-field-front'),
  );
  const backdrop = curtain.querySelector('.cloud-opening-backdrop');
  const center = curtain.querySelector('.cloud-opening-center');
  const nara = curtain.querySelector('.cloud-nara-peek');
  const skipBtn = document.getElementById('cloud-skip-btn');

  // Entrance animations via WAAPI (cleanly composable with exit WAAPI)
  center?.animate(
    [
      { opacity: 0, transform: 'translate3d(0, 18px, 0) scale(0.96)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
    ],
    { duration: 600, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
  );
  nara?.animate(
    [
      { opacity: 0, transform: 'translate3d(-50%, 64px, 0) scale(0.9)' },
      { opacity: 1, transform: 'translate3d(-50%, 0, 0) scale(1)' },
    ],
    { duration: 640, delay: 100, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
  );

  let parted = false;
  let worldReady = document.getElementById('world-stage')?.dataset?.worldState === 'ready';
  let minHoldDone = false;

  const markSeen = () => {
    try { sessionStorage.setItem('sapa-asia.intro.seen', '1'); } catch {}
  };

  function partClouds() {
    if (parted) return;
    parted = true;
    markSeen();
    curtain.dataset.state = 'parting';
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('wheel', partClouds);
    window.removeEventListener('touchmove', partClouds);

    // 1. Backdrop fades smoothly first so 3D Asia shines right behind the moving clouds!
    backdrop?.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 950, delay: 80, easing: 'ease-in-out', fill: 'forwards' },
    );

    // 2. Title rises gently and fades
    center?.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        { opacity: 0, transform: 'translate3d(0, -40px, 0) scale(1.06)' },
      ],
      { duration: 760, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
    );

    // 3. Nara glides down together with the foreground cloud pillow
    nara?.animate(
      [
        { opacity: 1, transform: 'translate3d(-50%, 0, 0) scale(1)' },
        { opacity: 0, transform: 'translate3d(-50%, 260px, 0) scale(1.12)' },
      ],
      { duration: 920, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
    );

    skipBtn?.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: 300, fill: 'forwards' },
    );

    // 4. Every cloud visibly glides outward at readable cinematic speed, staying opaque through 75% of travel
    for (const c of clouds) {
      c.el.animate(
        [
          { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: c.op, offset: 0 },
          { transform: `translate3d(calc(-50% + ${Math.round(c.flyPxX * 0.68)}px), calc(-50% + ${Math.round(c.flyPxY * 0.68)}px), 0) scale(${(1 + (c.endScale - 1) * 0.68).toFixed(2)})`, opacity: c.op, offset: 0.74 },
          { transform: `translate3d(calc(-50% + ${c.flyPxX}px), calc(-50% + ${c.flyPxY}px), 0) scale(${c.endScale})`, opacity: 0, offset: 1 },
        ],
        {
          duration: c.durationMs,
          delay: c.delayMs,
          easing: 'cubic-bezier(0.42, 0, 0.2, 1)',
          fill: 'forwards',
        },
      );
    }

    setTimeout(() => {
      curtain.dataset.state = 'done';
    }, 2250);
  }

  function tryPart() {
    if (worldReady && minHoldDone) partClouds();
  }

  function onKey(event) {
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
      partClouds();
    }
  }

  // Timed opening: hold 950ms so visitor enjoys the drifting cloud sea + Nara,
  // then smoothly fly all 27 clouds outward once 3D Asia is ready (1800ms hard cap).
  setTimeout(() => {
    minHoldDone = true;
    tryPart();
  }, 950);

  setTimeout(() => {
    partClouds();
  }, 1800);

  window.addEventListener('sapa:world-ready', () => {
    worldReady = true;
    tryPart();
  }, { once: true });

  curtain.addEventListener('click', () => partClouds(), { once: true });
  skipBtn?.addEventListener('click', event => {
    event.stopPropagation();
    partClouds();
  }, { once: true });
  window.addEventListener('keydown', onKey);
  window.addEventListener('wheel', partClouds, { passive: true, once: true });
  window.addEventListener('touchmove', partClouds, { passive: true, once: true });
}

function mountHowRoadmap() {
  const howSection = document.getElementById('cara-kerja');
  const host = document.getElementById('how-roadmap');
  const svg = document.getElementById('how-scurve-svg');
  const track = document.getElementById('how-scurve-track');
  const halo = document.getElementById('how-scurve-halo');
  const active = document.getElementById('how-scurve-active');
  const head = document.getElementById('how-scurve-head');
  const exitGate = document.getElementById('how-exit-gate');
  if (!host || !svg || !track || !halo || !active || !head) return;

  const steps = Array.from(host.querySelectorAll('.how-step'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let cachedHeaderH = 76;

  function syncHowStickyTop() {
    cachedHeaderH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height')) || 64;
    if (!howSection) return;
    if (reducedMotion.matches) {
      howSection.style.removeProperty('--how-sticky-top');
      return;
    }
    const vh = window.innerHeight || 800;
    const h = howSection.offsetHeight;
    const stickyTop = Math.min(cachedHeaderH, vh - h);
    howSection.style.setProperty('--how-sticky-top', `${Math.round(stickyTop)}px`);
  }

  let totalLen = 1;
  let stepRatios = steps.map((_, i) => (i + 0.35) / Math.max(1, steps.length));
  let targetProgress = reducedMotion.matches ? 1 : 0;
  let currentProgress = targetProgress;
  let rafId = 0;

  function buildCurve(w, h) {
    const isNarrow = w < 780;
    const hostRect = host.getBoundingClientRect();
    const ys = steps.map((el) => {
      const r = el.getBoundingClientRect();
      return clamp(r.top - hostRect.top + r.height * 0.44, 36, Math.max(40, h - 90));
    });

    const gateNode = exitGate?.querySelector('.how-gate-node');
    const gateY = gateNode
      ? clamp(gateNode.getBoundingClientRect().top - hostRect.top + gateNode.offsetHeight * 0.5, 60, h - 10)
      : Math.max(60, h - 14);

    if (isNarrow) {
      const x = 18;
      const startY = 12;
      const endY = Math.max(startY + 40, gateY - 40);
      stepRatios = ys.map((y) => clamp((y - startY) / Math.max(1, endY - startY), 0.05, 0.96));
      return `M ${x} ${startY} L ${x} ${endY}`;
    }

    const cx = w * 0.5;
    const swing = Math.min(82, w * 0.085);
    const pts = [[cx, 12]];
    ys.forEach((y, i) => {
      const side = steps[i].dataset.side === 'right' ? 1 : -1;
      pts.push([cx + side * swing, y]);
    });
    pts.push([cx, gateY]);

    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const midY = (p0[1] + p1[1]) * 0.5;
      d += ` C ${p0[0].toFixed(1)} ${midY.toFixed(1)}, ${p1[0].toFixed(1)} ${midY.toFixed(1)}, ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
    }

    stepRatios = ys.map((y) => clamp((y - 12) / Math.max(1, gateY - 12), 0.06, 0.9));
    return d;
  }

  function layout() {
    syncHowStickyTop();
    const rect = host.getBoundingClientRect();
    const w = Math.max(280, Math.round(rect.width));
    const h = Math.max(260, Math.round(host.offsetHeight));
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('width', String(w));
    svg.setAttribute('height', String(h));

    const d = buildCurve(w, h);
    track.setAttribute('d', d);
    halo.setAttribute('d', d);
    active.setAttribute('d', d);

    totalLen = Math.max(1, active.getTotalLength());
    active.style.strokeDasharray = `${totalLen} ${totalLen}`;
    halo.style.strokeDasharray = `${totalLen} ${totalLen}`;

    render(currentProgress);
  }

  function render(progress) {
    const p = clamp(progress, 0, 1);
    const drawLen = totalLen * p;
    const offset = totalLen - drawLen;
    active.style.strokeDashoffset = String(offset);
    halo.style.strokeDashoffset = String(offset);

    if (p <= 0.01 || reducedMotion.matches) {
      head.style.opacity = '0';
    } else {
      const pt = active.getPointAtLength(drawLen);
      head.style.opacity = p >= 0.992 ? '0.9' : '1';
      head.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
    }

    steps.forEach((step, idx) => {
      const reached = reducedMotion.matches || p >= stepRatios[idx] - 0.04;
      step.dataset.active = String(reached);
    });
  }

  const flySectionEl = document.getElementById('anatomi-asia');

  function computeTarget() {
    if (reducedMotion.matches) return 1;
    const rect = host.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    const startLead = vh * 0.62;
    const span = Math.max(1, rect.height - vh * 0.36);
    const base = clamp((startLead - rect.top) / span, 0, 1);

    // Final 12% glides smoothly right into the center of the golden exit gate during the weighted hold
    let gateCharge = 0;
    if (flySectionEl) {
      const stageH = Math.max(320, vh - cachedHeaderH);
      const holdPx = Math.max(1, stageH * 0.56);
      gateCharge = clamp((cachedHeaderH - flySectionEl.getBoundingClientRect().top) / holdPx, 0, 1);
    }
    return clamp(base * 0.88 + gateCharge * 0.12, 0, 1);
  }

  let lastTickNow = 0;

  function tick(now) {
    rafId = 0;
    const dt = lastTickNow ? Math.min(0.08, Math.max(0.008, (now - lastTickNow) / 1000)) : 0.016;
    lastTickNow = now;
    const diff = targetProgress - currentProgress;
    if (Math.abs(diff) < 0.0006) {
      currentProgress = targetProgress;
      render(currentProgress);
      lastTickNow = 0;
      return;
    }
    const alpha = 1 - Math.exp(-dt * 11);
    currentProgress += diff * alpha;
    render(currentProgress);
    rafId = requestAnimationFrame(tick);
  }

  function onScroll() {
    targetProgress = computeTarget();
    if (reducedMotion.matches) {
      currentProgress = 1;
      render(1);
      return;
    }
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver(() => {
    layout();
    onScroll();
  });
  ro.observe(host);
  if (howSection) ro.observe(howSection);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { layout(); onScroll(); }, { passive: true });
  reducedMotion.addEventListener('change', () => { layout(); onScroll(); });

  layout();
  targetProgress = computeTarget();
  currentProgress = targetProgress;
  render(currentProgress);
}

function mountSmoothScroll() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  let currentY = window.scrollY;
  let targetY = currentY;
  let expectedY = currentY;
  let rafId = 0;
  let lastNow = 0;
  let active = false;

  function maxScrollY() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function hasScrollableAncestor(node, deltaY) {
    let el = node instanceof Element ? node : null;
    while (el && el !== document.body && el !== root) {
      if (el.tagName === 'DIALOG') return true;
      const style = getComputedStyle(el);
      const oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
        const atTop = el.scrollTop <= 0;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) return true;
      }
      el = el.parentElement;
    }
    return false;
  }

  function stopAnim() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastNow = 0;
  }

  function syncFromNative() {
    const sy = window.scrollY;
    if (Math.abs(sy - expectedY) <= 3) return;
    currentY = sy;
    targetY = sy;
    expectedY = sy;
    stopAnim();
  }

  function tick(now) {
    rafId = 0;
    const dt = lastNow ? Math.min(0.06, Math.max(0.004, (now - lastNow) / 1000)) : 0.016;
    lastNow = now;

    const maxY = maxScrollY();
    targetY = clamp(targetY, 0, maxY);
    const diff = targetY - currentY;

    if (Math.abs(diff) < 0.5) {
      currentY = targetY;
      expectedY = Math.round(currentY);
      window.scrollTo(0, expectedY);
      lastNow = 0;
      return;
    }

    const alpha = 1 - Math.exp(-dt * 8.6);
    currentY += diff * alpha;
    expectedY = currentY;
    window.scrollTo(0, currentY);
    rafId = requestAnimationFrame(tick);
  }

  function smoothScrollTo(y) {
    const dest = clamp(y, 0, maxScrollY());
    if (reducedMotion.matches) {
      stopAnim();
      window.scrollTo(0, dest);
      currentY = targetY = window.scrollY;
      return;
    }
    if (!rafId) currentY = window.scrollY;
    targetY = dest;
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onWheel(event) {
    if (!active || reducedMotion.matches || event.ctrlKey || event.defaultPrevented) return;
    if (document.querySelector('dialog[open]')) return;
    const curtain = document.getElementById('cloud-opening');
    if (curtain && curtain.dataset.state === 'open') return;

    let dy = event.deltaY;
    if (event.deltaMode === 1) dy *= 18;
    else if (event.deltaMode === 2) dy *= window.innerHeight * 0.85;
    if (Math.abs(dy) < 0.1) return;

    if (hasScrollableAncestor(event.target, dy)) return;

    event.preventDefault();
    if (!rafId) currentY = window.scrollY;
    const damping = clamp(Number(window.__sapaScrollDamping ?? 1), 0.32, 1);
    const step = clamp(dy * 1.05 * damping, -280, 280);
    targetY = clamp(targetY + step, 0, maxScrollY());
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function onAnchorClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const hash = link.getAttribute('href');
    if (!hash || hash === '#') return;
    const targetEl = document.querySelector(hash);
    if (!targetEl) return;

    event.preventDefault();
    const marginTop = parseFloat(getComputedStyle(targetEl).scrollMarginTop) || 0;
    let destTop = window.scrollY + targetEl.getBoundingClientRect().top - marginTop;
    if (hash === '#anatomi-asia' && typeof window.__sapaFlyRevealOffset === 'function') {
      destTop += window.__sapaFlyRevealOffset();
    }
    smoothScrollTo(destTop);
    if (location.hash !== hash) {
      try {
        history.pushState(null, '', hash);
      } catch {
        // ignore restricted history
      }
    }
  }

  function updateMode() {
    active = !reducedMotion.matches;
    root.classList.toggle('has-smooth-scroll', active);
    if (!active) stopAnim();
  }

  function forceSync() {
    currentY = targetY = expectedY = window.scrollY;
    stopAnim();
  }

  window.__sapaSmoothScrollTo = smoothScrollTo;
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', syncFromNative, { passive: true });
  window.addEventListener('touchstart', forceSync, { passive: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
      forceSync();
    }
  }, { passive: true });
  document.addEventListener('click', onAnchorClick);
  reducedMotion.addEventListener('change', updateMode);
  updateMode();
}

if (typeof document !== 'undefined') {
  mountSmoothScroll();
  mountCloudOpening();
  mountExpeditionThread();
  mountHowRoadmap();
  mountAnatomyFlythrough();
  mountBoardingCta();
}
