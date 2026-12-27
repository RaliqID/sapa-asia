import { createCountryIndex, unwrapLongitude } from './world-country-geometry.mjs';

const countriesUrl = new URL('../assets/geo/asia-admin0.geojson', import.meta.url);
const contextUrl = new URL('../assets/geo/asia-context.geojson', import.meta.url);

// Botanical cartographic fills derived from DESIGN.md (muted daylight greens + warm ochre highlands)
const REGION_FILL = {
  'Asia Timur': '#8eb397',
  'Asia Tenggara': '#7da88d',
  'Asia Selatan': '#9cb893',
  'Asia Tengah': '#b5bf95',
  'Asia Barat': '#c6be96',
};

const REGION_BOUNDS = {
  Semua: { minLon: 24, maxLon: 152, minLat: -12, maxLat: 56 },
  'Asia Timur': { minLon: 73, maxLon: 150, minLat: 17, maxLat: 54 },
  'Asia Tenggara': { minLon: 91, maxLon: 143, minLat: -12, maxLat: 29 },
  'Asia Selatan': { minLon: 60, maxLon: 98, minLat: -2, maxLat: 39 },
  'Asia Tengah': { minLon: 46, maxLon: 88, minLat: 34, maxLat: 56 },
  'Asia Barat': { minLon: 25, maxLon: 61, minLat: 11, maxLat: 44 },
};

// Base map projection in logical units (0..1000 x 0..660) with mild latitude compression
const MAP_W = 1000;
const MAP_H = 660;
const LON_MIN = 22;
const LON_MAX = 154;
const LAT_MIN = -14;
const LAT_MAX = 58;

function project2D([lon, lat]) {
  const uLon = unwrapLongitude(lon);
  const x = ((uLon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_W;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  return [x, y];
}

function unproject2D(x, y) {
  const lon = LON_MIN + (x / MAP_W) * (LON_MAX - LON_MIN);
  const lat = LAT_MAX - (y / MAP_H) * (LAT_MAX - LAT_MIN);
  return [lon, lat];
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function buildPath2D(rings) {
  const path = new Path2D();
  for (const ring of rings) {
    if (!ring || ring.length < 3) continue;
    let prevX = -9999;
    let prevY = -9999;
    let started = false;
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = project2D(ring[i]);
      if (started && i < ring.length - 1 && Math.hypot(x - prevX, y - prevY) < 0.75) continue;
      if (!started) {
        path.moveTo(x, y);
        started = true;
      } else {
        path.lineTo(x, y);
      }
      prevX = x;
      prevY = y;
    }
    if (started) path.closePath();
  }
  return path;
}

function computeCountryMetrics(polygons) {
  let allMinX = Infinity, allMaxX = -Infinity, allMinY = Infinity, allMaxY = -Infinity;
  const parts = [];
  let largestArea = 0;
  for (const poly of polygons) {
    const ring = poly.outer;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let area2 = 0;
    let prevX = 0, prevY = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = project2D(ring[i]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x < allMinX) allMinX = x;
      if (x > allMaxX) allMaxX = x;
      if (y < allMinY) allMinY = y;
      if (y > allMaxY) allMaxY = y;
      if (i > 0) area2 += prevX * y - x * prevY;
      prevX = x;
      prevY = y;
    }
    const area = Math.abs(area2) * 0.5;
    if (area > largestArea) largestArea = area;
    parts.push({ minX, maxX, minY, maxY, area });
  }
  const mainParts = parts.filter(p => p.area >= largestArea * 0.05);
  const chosen = mainParts.length ? mainParts : parts;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let sumW = 0, sumX = 0, sumY = 0;
  for (const p of chosen) {
    minX = Math.min(minX, p.minX);
    maxX = Math.max(maxX, p.maxX);
    minY = Math.min(minY, p.minY);
    maxY = Math.max(maxY, p.maxY);
    const w = Math.max(p.area, 0.5);
    sumW += w;
    sumX += ((p.minX + p.maxX) * 0.5) * w;
    sumY += ((p.minY + p.maxY) * 0.5) * w;
  }
  return {
    cx: sumW ? sumX / sumW : (allMinX + allMaxX) * 0.5,
    cy: sumW ? sumY / sumW : (allMinY + allMaxY) * 0.5,
    minX, maxX, minY, maxY,
    spanX: Math.max(8, maxX - minX),
    spanY: Math.max(8, maxY - minY),
  };
}

let cachedGeoPromise = null;
function loadAsiaGeoData() {
  if (!cachedGeoPromise) {
    cachedGeoPromise = Promise.all([
      fetch(countriesUrl).then(r => {
        if (!r.ok) throw new Error('Data peta 2D Asia tidak dapat dimuat.');
        return r.json();
      }),
      fetch(contextUrl).then(r => (r.ok ? r.json() : null)).catch(() => null),
    ]);
  }
  return cachedGeoPromise;
}

function buildAtlas2DGeo(adminData, contextData) {
  const countryIndex = createCountryIndex(adminData);
  const countries = [];
  const countriesById = new Map();
  for (const feature of adminData.features ?? []) {
    const id = feature.properties?.id;
    if (!id) continue;
    const item = { id, path: buildPath2D(countryIndex.ringsFor(id)), metrics: computeCountryMetrics(countryIndex.polygonsFor(id)) };
    countries.push(item);
    countriesById.set(id, item);
  }
  let contextPath = null;
  if (contextData?.features?.length) {
    const ctxRings = [];
    for (const feature of contextData.features) {
      const { type, coordinates } = feature.geometry ?? {};
      const polys = type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : [];
      for (const poly of polys) if (poly[0]?.length >= 4) ctxRings.push(poly[0]);
    }
    contextPath = buildPath2D(ctxRings);
  }
  return { countryIndex, countries, countriesById, contextPath };
}

function drawAtlas2DMarkerPill(ctx, { x, y, width, height, label, outerR, innerR, below }) {
  ctx.beginPath();
  ctx.arc(x, y, outerR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 209, 123, 0.44)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, innerR, 0, Math.PI * 2);
  ctx.fillStyle = '#122922';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#fff8e8';
  ctx.stroke();

  ctx.font = '700 12px "DM Sans", system-ui, sans-serif';
  const pw = ctx.measureText(label).width + (below ? 20 : 18);
  const ph = below ? 26 : 24;
  const px = clamp(x - pw * 0.5, below ? 10 : 8, width - pw - (below ? 10 : 8));
  const py = below ? clamp(y + 14, 10, height - ph - 10) : (y - 34 < 8 ? y + 12 : y - 34);
  ctx.fillStyle = '#122922';
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 999);
  ctx.fill();
  ctx.strokeStyle = '#ffd17b';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#faf4e4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, px + pw * 0.5, py + ph * 0.5 + (below ? 0.5 : 0.5));
}

function drawQuestPin(ctx, x, y, fill, haloFill, haloR) {
  if (haloFill && haloR > 0) {
    ctx.beginPath();
    ctx.arc(x, y, haloR, 0, Math.PI * 2);
    ctx.fillStyle = haloFill;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#faf4e4';
  ctx.stroke();
}

function drawQuestOverlay(ctx, { questOverlay, countriesById, mapToScreen, width, height, reducedMotion }) {
  if (!questOverlay) return;
  const guessItem = questOverlay.guessId ? countriesById.get(questOverlay.guessId) : null;
  const targetItem = questOverlay.targetId ? countriesById.get(questOverlay.targetId) : null;
  const elapsed = reducedMotion.matches ? 1 : clamp((performance.now() - (questOverlay.startedAt || 0)) / 560, 0, 1);
  const easeOut = 1 - (1 - elapsed) ** 3;
  ctx.save();
  if (guessItem && targetItem && questOverlay.solved && guessItem.id !== targetItem.id) {
    const [gx, gy] = mapToScreen(guessItem.metrics.cx, guessItem.metrics.cy);
    const [tx, ty] = mapToScreen(targetItem.metrics.cx, targetItem.metrics.cy);
    const mx = (gx + tx) * 0.5;
    const my = (gy + ty) * 0.5 - Math.min(86, Math.hypot(tx - gx, ty - gy) * 0.28);
    ctx.beginPath();
    const steps = 28, maxStep = Math.max(1, Math.round(steps * easeOut));
    for (let i = 0; i <= maxStep; i++) {
      const t = i / steps, inv = 1 - t;
      const px = inv * inv * gx + 2 * inv * t * mx + t * t * tx;
      const py = inv * inv * gy + 2 * inv * t * my + t * t * ty;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#136f50'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 5]); ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
    drawQuestPin(ctx, gx, gy, '#a63a28', null, 0);
    drawQuestPin(ctx, tx, ty, '#136f50', 'rgba(19, 111, 80, 0.24)', 11 * easeOut);
    if (questOverlay.distanceLabel && elapsed > 0.35) {
      ctx.font = '700 11.5px "DM Sans", system-ui, sans-serif';
      const pw = ctx.measureText(questOverlay.distanceLabel).width + 16, ph = 22;
      const rx = clamp(mx - pw * 0.5, 8, width - pw - 8), ry = clamp(my - ph * 0.5, 8, height - ph - 8);
      ctx.fillStyle = '#122922'; ctx.beginPath(); ctx.roundRect(rx, ry, pw, ph, 999); ctx.fill();
      ctx.strokeStyle = '#ebad57'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = '#faf4e4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(questOverlay.distanceLabel, rx + pw * 0.5, ry + ph * 0.5 + 0.5);
    }
  } else if (guessItem && targetItem && !questOverlay.solved) {
    const [gx, gy] = mapToScreen(guessItem.metrics.cx, guessItem.metrics.cy);
    const [tx, ty] = mapToScreen(targetItem.metrics.cx, targetItem.metrics.cy);
    const ang = Math.atan2(ty - gy, tx - gx);
    const rayLen = Math.min(64, Math.max(30, Math.hypot(tx - gx, ty - gy) * 0.32)) * easeOut;
    const ex = gx + Math.cos(ang) * rayLen, ey = gy + Math.sin(ang) * rayLen, head = 7.5;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(ex, ey);
    ctx.strokeStyle = '#a63a28'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]); ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ex, ey); ctx.lineTo(ex - head * Math.cos(ang - 0.5), ey - head * Math.sin(ang - 0.5));
    ctx.moveTo(ex, ey); ctx.lineTo(ex - head * Math.cos(ang + 0.5), ey - head * Math.sin(ang + 0.5));
    ctx.lineWidth = 2.2; ctx.stroke();
    drawQuestPin(ctx, gx, gy, '#a63a28', 'rgba(166, 58, 40, 0.2)', 10 * easeOut);
  } else if (targetItem && questOverlay.solved) {
    const [tx, ty] = mapToScreen(targetItem.metrics.cx, targetItem.metrics.cy);
    drawQuestPin(ctx, tx, ty, '#136f50', 'rgba(19, 111, 80, 0.25)', 13 * easeOut);
  }
  ctx.restore();
}

function drawAtlas2DScene(ctx, st) {
  const { dpr, width, height, camX, camY, s, contextPath, countries, countriesById, getCountryMeta, activeRegion, selectedId, himalayaFocus, himalayaIds, himalayaPt, mapToScreen } = st;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sea = ctx.createLinearGradient(0, 0, 0, height);
  sea.addColorStop(0, '#dbe9e2'); sea.addColorStop(0.55, '#cde0d8'); sea.addColorStop(1, '#c0d7ce');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5); ctx.scale(s, s); ctx.translate(-camX, -camY);
  ctx.strokeStyle = 'rgba(23, 52, 43, 0.08)'; ctx.lineWidth = 1 / s; ctx.beginPath();
  for (let lon = 30; lon <= 150; lon += 15) { const [x] = project2D([lon, 0]); ctx.moveTo(x, -40); ctx.lineTo(x, MAP_H + 40); }
  for (let lat = -10; lat <= 55; lat += 15) { const [, y] = project2D([100, lat]); ctx.moveTo(-40, y); ctx.lineTo(MAP_W + 40, y); }
  ctx.stroke();

  if (contextPath) { ctx.fillStyle = '#dde6df'; ctx.strokeStyle = 'rgba(23, 52, 43, 0.14)'; ctx.lineWidth = 0.8 / s; ctx.fill(contextPath); ctx.stroke(contextPath); }
  for (const country of countries) {
    const region = getCountryMeta?.(country.id)?.region || '';
    const inRegion = activeRegion === 'Semua' || region === activeRegion;
    const isSelected = country.id === selectedId;
    ctx.fillStyle = isSelected ? '#ebad57' : (inRegion ? (REGION_FILL[region] || '#8fb398') : '#bccfc5');
    ctx.fill(country.path);
    ctx.strokeStyle = isSelected ? '#824b0e' : (inRegion ? 'rgba(18, 41, 34, 0.52)' : 'rgba(18, 41, 34, 0.22)');
    ctx.lineWidth = (isSelected ? 1.8 : 0.78) / s;
    ctx.stroke(country.path);
  }
  if (himalayaFocus > 0.05 && !selectedId) {
    for (const hid of himalayaIds) {
      const hc = countriesById.get(hid);
      if (!hc) continue;
      ctx.fillStyle = `rgba(235, 173, 87, ${(0.38 * himalayaFocus).toFixed(2)})`; ctx.fill(hc.path);
      ctx.strokeStyle = `rgba(130, 75, 14, ${(0.82 * himalayaFocus).toFixed(2)})`; ctx.lineWidth = 1.6 / s; ctx.stroke(hc.path);
    }
  }
  if (selectedId && countriesById.has(selectedId)) {
    const sel = countriesById.get(selectedId);
    ctx.fillStyle = '#ebad57'; ctx.fill(sel.path);
    ctx.strokeStyle = '#6d3c08'; ctx.lineWidth = 2.1 / s; ctx.stroke(sel.path);
  }
  ctx.restore();

  if (himalayaFocus > 0.18 && !selectedId) {
    const [hx, hy] = mapToScreen(himalayaPt[0], himalayaPt[1]);
    if (hx > -40 && hx < width + 40 && hy > -40 && hy < height + 40) {
      ctx.save(); ctx.globalAlpha = Math.min(1, himalayaFocus * 1.25);
      drawAtlas2DMarkerPill(ctx, { x: hx, y: hy, width, height, label: 'Himalaya · 8.848 m', outerR: 8, innerR: 4, below: true });
      ctx.restore();
    }
  }
  if (selectedId && countriesById.has(selectedId)) {
    const sel = countriesById.get(selectedId);
    const [sx, sy] = mapToScreen(sel.metrics.cx, sel.metrics.cy);
    if (sx > -40 && sx < width + 40 && sy > -40 && sy < height + 40) {
      drawAtlas2DMarkerPill(ctx, { x: sx, y: sy, width, height, label: getCountryMeta?.(selectedId)?.name || selectedId, outerR: 6.5, innerR: 3.8, below: false });
    }
  }
  drawQuestOverlay(ctx, st);
}

export async function mountAtlas2D(canvas, { getCountryMeta, onSelect, onViewChange, allowPanZoom = true } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Kanvas 2D tidak tersedia.');

  const [adminData, contextData] = await loadAsiaGeoData();
  const { countryIndex, countries, countriesById, contextPath } = buildAtlas2DGeo(adminData, contextData);

  let disposed = false, width = 1, height = 1, dpr = 1;
  let activeId = null, focusedId = null, activeRegion = 'Semua', scrollProgress = -1;
  let questOverlay = null;
  const himalayaPt = project2D([86.9, 27.9]);
  const [himalayaX, himalayaY] = himalayaPt;
  const HIMALAYA_IDS = new Set(['NPL', 'BTN', 'IND']);

  const defaultCenter = { x: MAP_W * 0.51, y: MAP_H * 0.51 };
  let camX = defaultCenter.x, camY = defaultCenter.y, camZoom = 1;
  let targetX = defaultCenter.x, targetY = defaultCenter.y, targetZoom = 1;
  let rafId = 0, lastNow = 0, lastModified = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const baseScale = () => Math.min((width * 0.94) / MAP_W, (height * 0.90) / MAP_H);
  const effectiveScale = (z = camZoom) => baseScale() * z;
  const mapToScreen = (mx, my) => { const s = effectiveScale(); return [width * 0.5 + (mx - camX) * s, height * 0.5 + (my - camY) * s]; };
  const screenToMap = (sx, sy) => { const s = effectiveScale(); return [camX + (sx - width * 0.5) / s, camY + (sy - height * 0.5) / s]; };
  const clampTarget = () => {
    targetZoom = clamp(targetZoom, 0.95, 6.2);
    targetX = clamp(targetX, defaultCenter.x - MAP_W * 0.42, defaultCenter.x + MAP_W * 0.42);
    targetY = clamp(targetY, defaultCenter.y - MAP_H * 0.42, defaultCenter.y + MAP_H * 0.42);
  };
  const isViewModified = () => Math.abs(targetZoom - 1) > 0.06 || Math.hypot(targetX - defaultCenter.x, targetY - defaultCenter.y) > 12;
  const notifyModified = () => { const mod = isViewModified(); if (mod !== lastModified) { lastModified = mod; onViewChange?.(mod); } };

  function draw() {
    if (disposed) return;
    const himalayaFocus = scrollProgress >= 0
      ? (scrollProgress <= 0.34 ? clamp(scrollProgress / 0.28, 0, 1) : scrollProgress <= 0.68 ? 1 : clamp(1 - (scrollProgress - 0.68) / 0.24, 0, 1))
      : 0;
    drawAtlas2DScene(ctx, {
      dpr, width, height, camX, camY, s: effectiveScale(), contextPath, countries, countriesById, getCountryMeta,
      activeRegion, selectedId: focusedId || activeId, himalayaFocus, himalayaIds: HIMALAYA_IDS, himalayaPt, mapToScreen,
      questOverlay, reducedMotion,
    });
  }

  function isQuestOverlayAnimating() {
    if (!questOverlay || reducedMotion.matches) return false;
    return performance.now() - (questOverlay.startedAt || 0) < 620;
  }

  function isSettling() {
    return (
      Math.abs(targetX - camX) > 0.15
      || Math.abs(targetY - camY) > 0.15
      || Math.abs(targetZoom - camZoom) > 0.002
      || isQuestOverlayAnimating()
    );
  }

  function tick(now) {
    rafId = 0;
    if (disposed) return;
    const dt = lastNow ? Math.min(0.1, (now - lastNow) / 1000) : 0.016;
    lastNow = now;
    const k = reducedMotion.matches ? 1 : (1 - Math.exp(-dt * 9.5));
    camX += (targetX - camX) * k;
    camY += (targetY - camY) * k;
    camZoom += (targetZoom - camZoom) * k;
    if (!isSettling()) {
      camX = targetX;
      camY = targetY;
      camZoom = targetZoom;
    }
    draw();
    if (isSettling()) rafId = requestAnimationFrame(tick);
  }

  function schedule() {
    if (disposed) return;
    if (reducedMotion.matches) {
      camX = targetX;
      camY = targetY;
      camZoom = targetZoom;
      draw();
      return;
    }
    if (!rafId) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  function frameBox(minX, maxX, minY, maxY, maxZoom = 4.6) {
    const spanX = Math.max(24, maxX - minX);
    const spanY = Math.max(24, maxY - minY);
    const sFit = Math.min((width * 0.72) / spanX, (height * 0.68) / spanY);
    targetZoom = clamp(sFit / Math.max(0.01, baseScale()), 1.0, maxZoom);
    targetX = (minX + maxX) * 0.5;
    targetY = (minY + maxY) * 0.5;
    clampTarget();
    notifyModified();
    schedule();
  }

  function focusCountry(id) {
    if (disposed) return;
    const nextId = id || null;
    if (!nextId && !focusedId) return;
    focusedId = nextId;
    if (!focusedId) {
      if (scrollProgress >= 0) {
        setScrollProgress(scrollProgress);
      } else if (activeRegion !== 'Semua') {
        setRegion(activeRegion);
      } else {
        resetView();
      }
      return;
    }
    const item = countriesById.get(focusedId);
    if (item) {
      frameBox(item.metrics.minX, item.metrics.maxX, item.metrics.minY, item.metrics.maxY, 4.6);
    } else {
      draw();
    }
  }

  function setRegion(regionName) {
    activeRegion = regionName || 'Semua';
    if (focusedId) {
      draw();
      return;
    }
    const bounds = REGION_BOUNDS[activeRegion] || REGION_BOUNDS.Semua;
    if (activeRegion === 'Semua') {
      targetX = defaultCenter.x;
      targetY = defaultCenter.y;
      targetZoom = 1;
      clampTarget();
      notifyModified();
      schedule();
      return;
    }
    const [minX, maxY] = project2D([bounds.minLon, bounds.minLat]);
    const [maxX, minY] = project2D([bounds.maxLon, bounds.maxLat]);
    frameBox(minX, maxX, minY, maxY, 3.0);
  }

  function resetView() {
    targetX = defaultCenter.x;
    targetY = defaultCenter.y;
    targetZoom = 1;
    clampTarget();
    notifyModified();
    schedule();
  }

  function zoomBy(factor) {
    targetZoom = clamp(targetZoom * factor, 0.95, 6.2);
    clampTarget();
    notifyModified();
    schedule();
  }

  function pickAtClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const [mx, my] = screenToMap(sx, sy);
    const [lon, lat] = unproject2D(mx, my);
    const direct = countryIndex.countryAt(lon, lat);
    if (direct) return direct;

    // Generous finger tap tolerance (18px) for tiny island / city-states (SGP, MDV, BHR, BRN, TLS, CYP)
    let closestId = null;
    let closestDist = 20;
    for (const c of countries) {
      const [cx, cy] = mapToScreen(c.metrics.cx, c.metrics.cy);
      const d = Math.hypot(cx - sx, cy - sy);
      if (d < closestDist) {
        closestDist = d;
        closestId = c.id;
      }
    }
    return closestId;
  }

  // Pointer & touch gestures: tap to select, drag to pan, 2-finger pinch to zoom, wheel to zoom
  const pointers = new Map();
  let pressInfo = null;
  let prevX = 0;
  let prevY = 0;
  let prevPinchDist = 0;
  let prevPinchMidX = 0;
  let prevPinchMidY = 0;
  let didDrag = false;

  function onPointerDown(e) {
    if (disposed) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (allowPanZoom) {
      try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer capture unsupported */ }
    }
    if (pointers.size === 1) {
      pressInfo = { id: e.pointerId, x: e.clientX, y: e.clientY };
      prevX = e.clientX;
      prevY = e.clientY;
      didDrag = false;
    } else if (pointers.size === 2 && allowPanZoom) {
      pressInfo = null;
      didDrag = true;
      const pts = [...pointers.values()];
      prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      prevPinchMidX = (pts[0].x + pts[1].x) * 0.5;
      prevPinchMidY = (pts[0].y + pts[1].y) * 0.5;
    } else if (pointers.size >= 2) {
      pressInfo = null;
      didDrag = true;
    }
  }

  function onPointerMove(e) {
    if (disposed || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size >= 2) {
      if (!allowPanZoom) return;
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const ratio = dist / prevPinchDist;
      const s = effectiveScale(targetZoom);
      targetZoom = clamp(targetZoom * ratio, 0.95, 6.2);
      targetX -= (midX - prevPinchMidX) / s;
      targetY -= (midY - prevPinchMidY) / s;
      prevPinchDist = dist;
      prevPinchMidX = midX;
      prevPinchMidY = midY;
      clampTarget();
      notifyModified();
      schedule();
      return;
    }

    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    if (pressInfo && Math.hypot(e.clientX - pressInfo.x, e.clientY - pressInfo.y) > 8) {
      didDrag = true;
      pressInfo = null;
    }
    if (didDrag && allowPanZoom) {
      const s = effectiveScale(targetZoom);
      targetX -= dx / s;
      targetY -= dy / s;
      clampTarget();
      notifyModified();
      schedule();
    }
    prevX = e.clientX;
    prevY = e.clientY;
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (allowPanZoom) {
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* pointer capture already released */ }
    }
    if (pressInfo && pressInfo.id === e.pointerId && !didDrag) {
      const hitId = pickAtClient(e.clientX, e.clientY);
      if (hitId) onSelect?.(hitId);
      else if (focusedId) onSelect?.(null);
    }
    if (pointers.size === 0) {
      pressInfo = null;
      didDrag = false;
    } else if (pointers.size === 1) {
      const pt = [...pointers.values()][0];
      prevX = pt.x;
      prevY = pt.y;
    }
  }

  function onWheel(e) {
    if (disposed || !allowPanZoom) return;
    e.preventDefault();
    const factor = Math.exp(-clamp(e.deltaY, -180, 180) * 0.0014);
    zoomBy(factor);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  if (allowPanZoom) canvas.addEventListener('wheel', onWheel, { passive: false });

  function resize() {
    if (disposed) return;
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    draw();
  }

  resize();
  draw();

  function setScrollProgress(p) {
    if (disposed) return;
    scrollProgress = clamp(Number(p) || 0, 0, 1);
    if (focusedId) return; // Don't fight an explicit country selection
    // Smooth 3-stop story camera: 0 = Asia overview, 0.34..0.68 = zoom into Himalaya, 1 = full interactive Atlas
    const smooth = t => {
      const c = clamp(t, 0, 1);
      return c * c * (3 - 2 * c);
    };
    let zx = defaultCenter.x;
    let zy = defaultCenter.y;
    let zz = 1.0;
    const himTargetX = himalayaX + 8;
    const himTargetY = himalayaY - 30; // Position Himalaya cleanly below the top story card on mobile
    if (scrollProgress <= 0.38) {
      const t = smooth(scrollProgress / 0.34);
      zx = defaultCenter.x + (himTargetX - defaultCenter.x) * t;
      zy = defaultCenter.y + (himTargetY - defaultCenter.y) * t;
      zz = 1.0 + (2.48 - 1.0) * t;
    } else if (scrollProgress <= 0.68) {
      zx = himTargetX;
      zy = himTargetY;
      zz = 2.48;
    } else {
      const t = smooth((scrollProgress - 0.68) / 0.28);
      zx = himTargetX + (defaultCenter.x - himTargetX) * t;
      zy = himTargetY + (defaultCenter.y - himTargetY) * t;
      zz = 2.48 + (1.06 - 2.48) * t;
    }
    camX = targetX = zx;
    camY = targetY = zy;
    camZoom = targetZoom = zz;
    draw();
  }

  return {
    resize,
    setScrollProgress,
    setActiveCountry(id) {
      if (activeId === id || disposed) return;
      activeId = id || null;
      draw();
    },
    setQuestOverlay(overlay) {
      if (disposed) return;
      questOverlay = overlay ? { ...overlay, startedAt: performance.now() } : null;
      schedule();
    },
    focusCountry,
    setRegion,
    zoomIn: () => zoomBy(1.42),
    zoomOut: () => zoomBy(1 / 1.42),
    resetView,
    isViewModified,
    destroy() {
      if (disposed) return;
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    },
  };
}
