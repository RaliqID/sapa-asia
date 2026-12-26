// Zoomed-In Horizontal Photo-Panorama Expedition World + Progressive Fog-of-War Cloud Wall
// 100% Authentic Country Photography (192 curated WebP photos, zero AI-generated maps, zero WebGL!)
// Drag-to-pan / scroll horizontally left -> right; Pos 02..07 remain blanketed by drifting volumetric clouds until unlocked step-by-step!

export const PANORAMA_W = 2760;
export const PANORAMA_H = 540;

export const PANORAMA_POINTS = [
  { x: 240, y: 292, tier: 'root', branch: 'Pendaratan' },
  { x: 640, y: 224, tier: 'branch', branch: 'Bahasa' },
  { x: 1040, y: 318, tier: 'branch', branch: 'Adat' },
  { x: 1440, y: 228, tier: 'branch', branch: 'Destinasi' },
  { x: 1840, y: 318, tier: 'deep', branch: 'Budaya' },
  { x: 2220, y: 228, tier: 'deep', branch: 'Wilayah' },
  { x: 2540, y: 278, tier: 'seal', branch: 'Segel Paspor' },
];

export const PANORAMA_EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
];

// Progressive sequential unlock: if Pos 01 is not done yet -> maxUnlocked = 0 (Pos 02..07 veiled by clouds!)
// Once Pos 01 is done -> maxUnlocked = 1 (Pos 02 clouds part!), etc.
export function getMaxUnlockedStopIdx(doneStars = []) {
  for (let i = 0; i < PANORAMA_POINTS.length; i++) {
    if (!doneStars.includes(i)) return i;
  }
  return PANORAMA_POINTS.length - 1;
}

export function getCountrySceneryTheme(countryId, region = '') {
  const r = String(region || '').toLowerCase();
  if (r.includes('timur')) return 'east';
  if (r.includes('tenggara')) return 'southeast';
  if (r.includes('selatan')) return 'south';
  if (r.includes('tengah')) return 'central';
  return 'west';
}

export function getSceneryThemeLabel() {
  return 'Panorama Foto Asli · Geser Kiri–Kanan · Awan Bertahap';
}

export function getThemePanoramaPoints() {
  return PANORAMA_POINTS;
}

function getSegCtrl(pts, i) {
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(pts.length - 1, i + 2)];
  return {
    c1x: p1.x + (p2.x - p0.x) / 6,
    c1y: p1.y + (p2.y - p0.y) / 6,
    c2x: p2.x - (p3.x - p1.x) / 6,
    c2y: p2.y - (p3.y - p1.y) / 6,
  };
}

function buildSegD(pts, i) {
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const { c1x, c1y, c2x, c2y } = getSegCtrl(pts, i);
  return `M ${p1.x} ${p1.y} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
}

function buildFullD(pts) {
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p2 = pts[i + 1];
    const { c1x, c1y, c2x, c2y } = getSegCtrl(pts, i);
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

function escapeAttr(str) {
  return String(str ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

// Seamless multi-panel real country photography strip across the 2760px panoramic world!
export function buildPhotoPanoramaStripHtml(stops = []) {
  const panels = PANORAMA_POINTS.map((pt, i) => {
    const photo = stops[i]?.photo || stops[0]?.photo || '';
    const left = Math.max(0, pt.x - 310);
    const width = i === 0 ? 640 : i === PANORAMA_POINTS.length - 1 ? 660 : 620;
    const isEdgeLeft = i === 0;
    const isEdgeRight = i === PANORAMA_POINTS.length - 1;
    const cls = isEdgeLeft ? 'is-first' : isEdgeRight ? 'is-last' : '';
    return `
      <div class="qt-pan-photo-panel ${cls}" style="left:${left}px; width:${width}px;">
        <img src="${escapeAttr(photo)}" alt="" decoding="async" loading="${i <= 2 ? 'eager' : 'lazy'}" />
      </div>
    `;
  }).join('');

  return `
    <div class="qt-pan-photo-strip" aria-hidden="true">
      ${panels}
      <div class="qt-pan-photo-grade"></div>
    </div>
  `;
}

// Sweeping zoomed-in asphalt highway SVG spanning the 2760px panoramic world
export function buildPanoramicRoadsSvg(doneStars, selectedIdx) {
  const doneSet = new Set(doneStars);
  const fullD = buildFullD(PANORAMA_POINTS);

  const segmentsHtml = PANORAMA_EDGES.map(([u, v]) => {
    const d = buildSegD(PANORAMA_POINTS, u);
    const isComp = doneSet.has(u) && doneSet.has(v);
    const isAct = selectedIdx === u || selectedIdx === v;
    const cls = isComp ? 'is-completed' : isAct ? 'is-active' : '';
    return `
      <g class="qt-road-edge ${cls}" data-qt-edge-from="${u}" data-qt-edge-to="${v}">
        <path class="qt-pan-road-glow" d="${d}" fill="none" vector-effect="non-scaling-stroke" />
        <path class="qt-pan-road-dash" d="${d}" fill="none" vector-effect="non-scaling-stroke" />
        ${isComp ? `<path class="qt-pan-road-done" d="${d}" fill="none" vector-effect="non-scaling-stroke" />` : ''}
      </g>
    `;
  }).join('');

  return `
    <svg class="qt-pan-road-svg" viewBox="0 0 ${PANORAMA_W} ${PANORAMA_H}" preserveAspectRatio="none" aria-hidden="true">
      <path class="qt-pan-road-shadow" d="${fullD}" fill="none" vector-effect="non-scaling-stroke" />
      <path class="qt-pan-road-curb" d="${fullD}" fill="none" vector-effect="non-scaling-stroke" />
      <path class="qt-pan-road-bed" d="${fullD}" fill="none" vector-effect="non-scaling-stroke" data-qt-highway-track />
      <g class="qt-roads-layer">${segmentsHtml}</g>
    </svg>
  `;
}

export function buildRoadCruiserHtml() {
  return `
    <div class="qt-pan-cruiser" data-qt-cruiser aria-hidden="true">
      <svg viewBox="0 0 54 32" width="52" height="31" fill="none">
        <ellipse cx="26" cy="18" rx="22" ry="11" fill="rgba(10,22,18,.48)"/>
        <path class="qt-cruiser-beam" d="M43 9 L54 2 V30 L43 23 Z" fill="rgba(255,222,130,.52)"/>
        <rect x="9" y="3" width="9" height="4.5" rx="1.6" fill="#182224"/>
        <rect x="32" y="3" width="9" height="4.5" rx="1.6" fill="#182224"/>
        <rect x="9" y="24.5" width="9" height="4.5" rx="1.6" fill="#182224"/>
        <rect x="32" y="24.5" width="9" height="4.5" rx="1.6" fill="#182224"/>
        <rect x="6" y="6.5" width="40" height="19" rx="6.5" fill="#164d3b" stroke="#fbf4df" stroke-width="2"/>
        <rect x="12" y="9" width="21" height="14" rx="3.5" fill="#f7efda"/>
        <rect x="15" y="11.5" width="10" height="9" rx="1.6" fill="#c97b2c"/>
        <path d="M34 10 Q39 16 34 22 Z" fill="#6ec2d0"/>
        <circle cx="44.5" cy="11" r="2.3" fill="#ffe69e"/>
        <circle cx="44.5" cy="21" r="2.3" fill="#ffe69e"/>
      </svg>
    </div>
  `;
}

// =========================================================================
// INTERACTIVE HORIZONTAL PAN + GLIDING CAMPER + VOLUMETRIC FOG-OF-WAR CLOUDS
// =========================================================================
export function attachZoomPanoramaController(host, {
  doneStars = [],
  selectedStopIdx = 0,
}) {
  if (!host) return { update() {}, panToStop() {}, panBy() {}, dispose() {} };
  const scroller = host.querySelector('[data-qt-pan-scroll]');
  const world = host.querySelector('[data-qt-pan-world]');
  const track = host.querySelector('[data-qt-highway-track]');
  const cruiser = host.querySelector('[data-qt-cruiser]');
  const cloudCanvas = host.querySelector('[data-qt-cloud-canvas]');
  if (!scroller || !world) return { update() {}, panToStop() {}, panBy() {}, dispose() {} };

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDarkNow = () => document.documentElement.getAttribute('data-theme') === 'dark';

  let disposed = false;
  let rafId = 0;
  let curDoneStars = [...doneStars];
  let curSelectedIdx = selectedStopIdx;
  let maxUnlocked = getMaxUnlockedStopIdx(curDoneStars);

  // Smoothly animated cloud frontier X coordinate (in world px): everything right of frontierX is blanketed by volumetric clouds!
  function frontierFor(unlockedIdx) {
    if (unlockedIdx >= PANORAMA_POINTS.length - 1 && curDoneStars.includes(PANORAMA_POINTS.length - 1)) {
      return PANORAMA_W + 420; // All 7 conquered -> completely clear skies!
    }
    const curPt = PANORAMA_POINTS[Math.min(PANORAMA_POINTS.length - 1, unlockedIdx)];
    const nextPt = PANORAMA_POINTS[Math.min(PANORAMA_POINTS.length - 1, unlockedIdx + 1)];
    if (unlockedIdx >= PANORAMA_POINTS.length - 1) {
      return PANORAMA_W + 380; // Boss unlocked -> clear skies!
    }
    // Cloud wall begins right past the currently unlocked frontier stop, covering the next locked stop completely!
    return curPt.x + (nextPt.x - curPt.x) * 0.44;
  }

  let frontierX = frontierFor(maxUnlocked);
  let targetFrontierX = frontierX;

  // Deterministic cloud puffs across the full 2760px world for lush volumetric billowing!
  const cloudPuffs = [];
  for (let i = 0; i < 64; i++) {
    const col = i % 16;
    const row = Math.floor(i / 16);
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const frac = seed - Math.floor(seed);
    cloudPuffs.push({
      x: 420 + col * 165 + (frac - 0.5) * 90,
      yRatio: 0.10 + (row / 3) * 0.80 + (frac - 0.5) * 0.14,
      r: 86 + (i % 5) * 26,
      speed: 0.22 + (i % 4) * 0.08,
      phase: i * 1.17,
      layer: row % 3,
    });
  }

  // Path arc-length mapping for expedition camper gliding
  let totalLen = 0;
  let stopLengths = [];
  let curLen = 0;
  let startLen = 0;
  let targetLen = 0;
  let driveStart = 0;
  let isDriving = false;
  let driveDir = 1;

  function computeStopLengths() {
    if (!track || typeof track.getTotalLength !== 'function') return;
    totalLen = track.getTotalLength();
    const samples = 220;
    const pts = [];
    for (let i = 0; i <= samples; i++) {
      const l = (i / samples) * totalLen;
      pts.push({ l, p: track.getPointAtLength(l) });
    }
    stopLengths = PANORAMA_POINTS.map(node => {
      let bestL = 0;
      let bestD = Infinity;
      for (const s of pts) {
        const d = Math.hypot(s.p.x - node.x, s.p.y - node.y);
        if (d < bestD) { bestD = d; bestL = s.l; }
      }
      return bestL;
    });
  }

  function camperTargetLen(idx) {
    const base = stopLengths[idx] ?? 0;
    return idx === 0 ? Math.min(totalLen, base + 64) : Math.max(0, base - 64);
  }

  function placeCruiser(len, dir = 1) {
    if (!cruiser || !track || !totalLen) return;
    const c = Math.max(0, Math.min(totalLen, len));
    const p = track.getPointAtLength(c);
    const ahead = track.getPointAtLength(Math.max(0, Math.min(totalLen, c + (dir >= 0 ? 10 : -10))));
    let angle = Math.atan2(ahead.y - p.y, ahead.x - p.x) * (180 / Math.PI);
    if (c >= totalLen - 3 && dir >= 0) {
      const prev = track.getPointAtLength(Math.max(0, totalLen - 10));
      angle = Math.atan2(p.y - prev.y, p.x - prev.x) * (180 / Math.PI);
    }
    cruiser.style.left = `${(p.x / PANORAMA_W) * 100}%`;
    cruiser.style.top = `${(p.y / PANORAMA_H) * 100}%`;
    cruiser.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(1)}deg)`;
  }

  computeStopLengths();
  curLen = camperTargetLen(curSelectedIdx);
  targetLen = curLen;
  placeCruiser(curLen, 1);

  // Smooth horizontal camera panning to center a given stop (leaving room ahead to see the billowing cloud frontier!)
  function panToStop(idx, smooth = true) {
    const pt = PANORAMA_POINTS[Math.max(0, Math.min(PANORAMA_POINTS.length - 1, idx))];
    if (!pt) return;
    const vw = scroller.clientWidth || 1000;
    // Frame the active stop slightly left-of-center (36% from left) so the road & mysterious cloud wall ahead loom dramatically!
    const desired = Math.max(0, Math.min(PANORAMA_W - vw, pt.x - vw * 0.36));
    scroller.scrollTo({ left: desired, behavior: smooth && !reducedMotion ? 'smooth' : 'auto' });
  }

  function panBy(deltaPx) {
    const vw = scroller.clientWidth || 1000;
    const next = Math.max(0, Math.min(PANORAMA_W - vw, scroller.scrollLeft + deltaPx));
    scroller.scrollTo({ left: next, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  // Initial focus on active stop (Pos 01 on fresh country -> shows Pos 01 crystal clear + billowing clouds covering Pos 02..07!)
  panToStop(curSelectedIdx, false);

  // Drag-to-pan pointer handlers
  let dragging = false;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let movedDrag = false;

  const onPointerDown = e => {
    if (e.button !== 0) return;
    if (e.target.closest('button, a')) return;
    dragging = true;
    movedDrag = false;
    dragStartX = e.clientX;
    dragStartScroll = scroller.scrollLeft;
    scroller.classList.add('is-dragging');
  };
  const onPointerMove = e => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 4) movedDrag = true;
    scroller.scrollLeft = dragStartScroll - dx;
  };
  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    scroller.classList.remove('is-dragging');
  };
  const onWheel = e => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      scroller.scrollLeft += e.deltaY * 1.15;
    }
  };

  scroller.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  scroller.addEventListener('wheel', onWheel, { passive: false });

  // Cloud canvas rendering loop (draws ONLY the visible viewport slice of the 2760px cloud sea -> ultra-fast 60fps!)
  const cloudCtx = cloudCanvas ? cloudCanvas.getContext('2d') : null;
  let lastNow = performance.now();
  let elapsed = 0;

  function resizeCloudCanvas() {
    if (!cloudCanvas) return;
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cloudCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    cloudCanvas.height = Math.max(1, Math.round(rect.height * dpr));
  }
  resizeCloudCanvas();
  const ro = new ResizeObserver(resizeCloudCanvas);
  ro.observe(host);

  function tick(now) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
    lastNow = now;
    elapsed += dt;

    // Smooth camper driving along the highway
    if (isDriving) {
      const t = Math.min(1, (now - driveStart) / 680);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      curLen = startLen + (targetLen - startLen) * eased;
      placeCruiser(curLen, driveDir);
      if (t >= 1) isDriving = false;
    }

    // Smoothly animate cloud frontier when a new stop unlocks
    frontierX += (targetFrontierX - frontierX) * (reducedMotion ? 1 : 1 - Math.exp(-3.4 * dt));

    // Render Volumetric Progressive Fog-of-War Cloud Wall over viewport
    if (cloudCanvas && cloudCtx) {
      const vw = host.clientWidth || 1;
      const vh = host.clientHeight || 1;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scrollX = scroller.scrollLeft;
      const dark = isDarkNow();

      cloudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cloudCtx.clearRect(0, 0, vw, vh);

      const screenFrontier = frontierX - scrollX;
      if (screenFrontier < vw + 260) {
        // 1. Soft atmospheric fog curtain blanketing everything right of the unlocked frontier!
        const fogStart = screenFrontier - 75;
        const fogSolid = screenFrontier + 185;
        const fogGrad = cloudCtx.createLinearGradient(fogStart, 0, fogSolid, 0);
        if (dark) {
          fogGrad.addColorStop(0, 'rgba(13, 30, 24, 0)');
          fogGrad.addColorStop(0.45, 'rgba(16, 38, 31, 0.66)');
          fogGrad.addColorStop(1, 'rgba(13, 32, 26, 0.84)');
        } else {
          fogGrad.addColorStop(0, 'rgba(246, 240, 226, 0)');
          fogGrad.addColorStop(0.45, 'rgba(245, 239, 224, 0.68)');
          fogGrad.addColorStop(1, 'rgba(239, 233, 217, 0.84)');
        }
        cloudCtx.fillStyle = fogGrad;
        cloudCtx.fillRect(Math.max(0, fogStart), 0, vw - Math.max(0, fogStart) + 4, vh);

        // 2. Sculpted horizontal cumulus cloud banks drifting organically across the frontier & locked zones!
        for (const pf of cloudPuffs) {
          if (pf.x < frontierX - 45) continue;
          const drift = reducedMotion ? 0 : Math.sin(elapsed * pf.speed + pf.phase) * 20;
          const sx = pf.x + drift - scrollX;
          const rx = pf.r * 1.48;
          const ry = pf.r * 0.78;
          if (sx < -rx * 1.4 || sx > vw + rx * 1.4) continue;
          const sy = pf.yRatio * vh + (reducedMotion ? 0 : Math.cos(elapsed * pf.speed * 0.75 + pf.phase) * 5);
          const edgeAlpha = Math.max(0, Math.min(1, (pf.x - (frontierX - 45)) / 145));

          cloudCtx.save();
          cloudCtx.translate(sx, sy);
          cloudCtx.scale(1.48, 0.78);
          const rad = pf.r;
          const grad = cloudCtx.createRadialGradient(-rad * 0.16, -rad * 0.34, rad * 0.08, 0, 0, rad);
          if (dark) {
            grad.addColorStop(0, `rgba(110, 154, 140, ${(0.52 * edgeAlpha).toFixed(3)})`);
            grad.addColorStop(0.54, `rgba(34, 68, 58, ${(0.48 * edgeAlpha).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(13, 32, 26, 0)');
          } else {
            grad.addColorStop(0, `rgba(255, 254, 250, ${(0.92 * edgeAlpha).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(241, 235, 219, ${(0.78 * edgeAlpha).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(232, 226, 210, 0)');
          }
          cloudCtx.fillStyle = grad;
          cloudCtx.beginPath();
          cloudCtx.arc(0, 0, rad, 0, Math.PI * 2);
          cloudCtx.fill();
          cloudCtx.restore();
        }
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  rafId = requestAnimationFrame(tick);

  return {
    panToStop,
    panBy,
    wasDragging: () => movedDrag,
    update({ doneStars: nextDone, selectedStopIdx: nextSel }) {
      curDoneStars = [...(nextDone || [])];
      curSelectedIdx = nextSel ?? 0;
      maxUnlocked = getMaxUnlockedStopIdx(curDoneStars);
      targetFrontierX = frontierFor(maxUnlocked);

      const nextLen = camperTargetLen(curSelectedIdx);
      if (reducedMotion || Math.abs(nextLen - curLen) < 2) {
        curLen = nextLen;
        targetLen = nextLen;
        placeCruiser(curLen, 1);
        isDriving = false;
      } else {
        startLen = curLen;
        targetLen = nextLen;
        driveDir = targetLen >= startLen ? 1 : -1;
        driveStart = performance.now();
        isDriving = true;
      }
      panToStop(curSelectedIdx, true);
    },
    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      scroller.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      scroller.removeEventListener('wheel', onWheel);
    },
  };
}
