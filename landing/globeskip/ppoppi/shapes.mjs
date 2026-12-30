import { CANDY_CENTER, SHAPE_BY_ID, SHAPE_SCALE } from './data.mjs';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function cubicPoint(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

function quadPoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function samplePolygon(vertices, samplesPerEdge = 24) {
  const pts = [];
  for (let i = 0; i < vertices.length; i += 1) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    for (let s = 0; s < samplesPerEdge; s += 1) {
      const t = s / samplesPerEdge;
      pts.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
    }
  }
  return pts;
}

function buildTriangleRaw() {
  const r = 1.05;
  const verts = [-90, 30, 150].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return { x: Math.cos(rad) * r, y: Math.sin(rad) * r + 0.08 };
  });
  return samplePolygon(verts, 40);
}

function buildCircleRaw() {
  const pts = [];
  const count = 160;
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
    pts.push({ x: Math.cos(a) * 0.96, y: Math.sin(a) * 0.96 });
  }
  return pts;
}

function buildStarRaw() {
  const verts = [];
  const outer = 1.08;
  const inner = 0.44;
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outer : inner;
    verts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad + 0.04 });
  }
  return samplePolygon(verts, 20);
}

function buildHeartRaw() {
  const pts = [];
  const count = 180;
  for (let i = 0; i < count; i += 1) {
    const t = (i / count) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push({ x: x / 16.5, y: y / 16.5 - 0.06 });
  }
  return pts;
}

function buildUmbrellaRaw() {
  const pts = [];
  // Dome arc from left (-0.98, 0.06) to right (0.98, 0.06)
  for (let i = 0; i <= 48; i += 1) {
    const a = Math.PI - (i / 48) * Math.PI;
    pts.push({ x: Math.cos(a) * 0.98, y: 0.06 - Math.sin(a) * 0.88 });
  }
  // Scalloped bottom edge right -> handle -> left
  const scallops = [
    { from: { x: 0.98, y: 0.06 }, ctrl: { x: 0.72, y: -0.1 }, to: { x: 0.48, y: 0.06 } },
    { from: { x: 0.48, y: 0.06 }, ctrl: { x: 0.28, y: -0.08 }, to: { x: 0.08, y: 0.06 } },
  ];
  for (const sc of scallops) {
    for (let s = 1; s <= 14; s += 1) {
      pts.push(quadPoint(sc.from, sc.ctrl, sc.to, s / 14));
    }
  }
  // Stem down right side
  for (let s = 1; s <= 18; s += 1) {
    const t = s / 18;
    pts.push({ x: 0.08, y: lerp(0.06, 0.72, t) });
  }
  // Hook curve bottom
  for (let i = 1; i <= 18; i += 1) {
    const a = (i / 18) * Math.PI;
    pts.push({ x: -0.1 - Math.cos(a) * -0.18, y: 0.72 + Math.sin(a) * 0.26 });
  }
  // Inner hook up slightly
  for (let s = 1; s <= 8; s += 1) {
    pts.push({ x: -0.28, y: lerp(0.72, 0.56, s / 8) });
  }
  // Hook back to stem left side
  for (let s = 1; s <= 10; s += 1) {
    const a = Math.PI - (s / 10) * Math.PI;
    pts.push({ x: -0.16 + Math.cos(a) * 0.12, y: 0.56 + Math.sin(a) * 0.24 });
  }
  // Stem up left side
  for (let s = 1; s <= 18; s += 1) {
    pts.push({ x: -0.06, y: lerp(0.56, 0.06, s / 18) });
  }
  // Left scallops back to (-0.98, 0.06)
  const leftScallops = [
    { from: { x: -0.06, y: 0.06 }, ctrl: { x: -0.26, y: -0.08 }, to: { x: -0.48, y: 0.06 } },
    { from: { x: -0.48, y: 0.06 }, ctrl: { x: -0.72, y: -0.1 }, to: { x: -0.98, y: 0.06 } },
  ];
  for (const sc of leftScallops) {
    for (let s = 1; s <= 14; s += 1) {
      pts.push(quadPoint(sc.from, sc.ctrl, sc.to, s / 14));
    }
  }
  return pts;
}

function buildFlowerRaw() {
  const pts = [];
  const petals = 6;
  const steps = 220;
  for (let i = 0; i < steps; i += 1) {
    const a = -Math.PI / 2 + (i / steps) * Math.PI * 2;
    const lobe = Math.abs(Math.cos((petals * (a + Math.PI / 2)) / 2));
    const r = 0.44 + 0.56 * Math.pow(lobe, 0.72);
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

function buildDiamondRaw() {
  const verts = [
    { x: 0, y: -1.04 },
    { x: 0.82, y: 0 },
    { x: 0, y: 1.04 },
    { x: -0.82, y: 0 },
  ];
  return samplePolygon(verts, 36);
}

function buildCrescentRaw() {
  const pts = [];
  // Outer arc from top-ish to bottom-ish (counterclockwise around moon back on left)
  const startA = -Math.PI * 0.34;
  const endA = Math.PI * 0.34;
  // Outer arc clockwise (large arc on left)
  for (let i = 0; i <= 70; i += 1) {
    const a = startA - (i / 70) * (Math.PI * 2 - (endA - startA));
    pts.push({ x: Math.cos(a) * 0.96 - 0.14, y: Math.sin(a) * 0.96 });
  }
  // Inner concave arc returning from bottom tip to top tip
  const pBot = pts[pts.length - 1];
  const pTop = pts[0];
  const ctrl = { x: -0.02, y: 0 };
  for (let i = 1; i < 55; i += 1) {
    pts.push(quadPoint(pBot, ctrl, pTop, i / 55));
  }
  return pts;
}

function buildButterflyRaw() {
  const pts = [];
  // Right half from top head -> upper wing -> waist -> lower wing -> tail
  const segs = [
    [{ x: 0, y: -0.58 }, { x: 0.32, y: -1.08 }, { x: 1.08, y: -0.85 }, { x: 0.94, y: -0.18 }],
    [{ x: 0.94, y: -0.18 }, { x: 0.84, y: 0.08 }, { x: 0.44, y: 0.12 }, { x: 0.24, y: 0.16 }],
    [{ x: 0.24, y: 0.16 }, { x: 0.72, y: 0.28 }, { x: 0.82, y: 0.92 }, { x: 0.28, y: 0.88 }],
    [{ x: 0.28, y: 0.88 }, { x: 0.12, y: 0.84 }, { x: 0.06, y: 0.62 }, { x: 0, y: 0.56 }],
  ];
  for (const [p0, p1, p2, p3] of segs) {
    for (let i = 0; i < 24; i += 1) {
      pts.push(cubicPoint(p0, p1, p2, p3, i / 24));
    }
  }
  // Mirror back up left side
  const rightLen = pts.length;
  for (let i = rightLen - 1; i >= 1; i -= 1) {
    pts.push({ x: -pts[i].x, y: pts[i].y });
  }
  return pts;
}

function buildCloudRaw() {
  const pts = [];
  const arcs = [
    [{ x: -0.78, y: 0.44 }, { x: -1.16, y: 0.38 }, { x: -1.1, y: -0.08 }, { x: -0.7, y: -0.12 }],
    [{ x: -0.7, y: -0.12 }, { x: -0.66, y: -0.68 }, { x: -0.16, y: -0.76 }, { x: 0.02, y: -0.44 }],
    [{ x: 0.02, y: -0.44 }, { x: 0.22, y: -0.78 }, { x: 0.72, y: -0.62 }, { x: 0.74, y: -0.12 }],
    [{ x: 0.74, y: -0.12 }, { x: 1.12, y: -0.04 }, { x: 1.14, y: 0.4 }, { x: 0.78, y: 0.44 }],
  ];
  for (const [p0, p1, p2, p3] of arcs) {
    for (let i = 0; i < 24; i += 1) {
      pts.push(cubicPoint(p0, p1, p2, p3, i / 24));
    }
  }
  // Flat slightly cushioned base back to (-0.78, 0.44)
  for (let i = 0; i < 32; i += 1) {
    pts.push({ x: lerp(0.78, -0.78, i / 32), y: 0.44 });
  }
  return pts;
}

const RAW_BUILDERS = {
  triangle: buildTriangleRaw,
  circle: buildCircleRaw,
  star: buildStarRaw,
  heart: buildHeartRaw,
  umbrella: buildUmbrellaRaw,
  flower: buildFlowerRaw,
  diamond: buildDiamondRaw,
  crescent: buildCrescentRaw,
  butterfly: buildButterflyRaw,
  cloud: buildCloudRaw,
};

function resampleClosedLoop(rawPoints, targetCount) {
  const n = rawPoints.length;
  const cumLen = [0];
  let totalLen = 0;
  for (let i = 0; i < n; i += 1) {
    const a = rawPoints[i];
    const b = rawPoints[(i + 1) % n];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    totalLen += d;
    cumLen.push(totalLen);
  }
  if (totalLen <= 0.0001) return rawPoints.slice();

  const out = [];
  const step = totalLen / targetCount;
  let seg = 0;
  for (let k = 0; k < targetCount; k += 1) {
    const target = k * step;
    while (seg < n - 1 && cumLen[seg + 1] < target) seg += 1;
    const a = rawPoints[seg];
    const b = rawPoints[(seg + 1) % n];
    const segLen = cumLen[seg + 1] - cumLen[seg];
    const localT = segLen > 1e-6 ? (target - cumLen[seg]) / segLen : 0;
    out.push({
      x: lerp(a.x, b.x, localT),
      y: lerp(a.y, b.y, localT),
    });
  }
  return out;
}

function buildGeometry(shapeId, { center = CANDY_CENTER, scale = SHAPE_SCALE } = {}) {
  const meta = SHAPE_BY_ID[shapeId] || SHAPE_BY_ID.triangle;
  const builder = RAW_BUILDERS[meta.id] || buildTriangleRaw;
  const raw = builder();
  const unitPoints = resampleClosedLoop(raw, meta.pointCount || 180);

  const points = unitPoints.map((pt, idx) => {
    const prev = unitPoints[(idx - 1 + unitPoints.length) % unitPoints.length];
    const next = unitPoints[(idx + 1) % unitPoints.length];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty) || 1;
    return {
      x: center.x + pt.x * scale,
      y: center.y + pt.y * scale,
      nx: pt.x,
      ny: pt.y,
      tx: tx / tLen,
      ty: ty / tLen,
    };
  });

  let totalLength = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    totalLength += Math.hypot(b.x - a.x, b.y - a.y);
  }

  return {
    id: meta.id,
    name: meta.name,
    pointCount: points.length,
    totalLength,
    points,
    center: { ...center },
    scale,
  };
}

const DEFAULT_CACHE = new Map();

export function getShapeGeometry(shapeId, options = null) {
  if (!options) {
    if (!DEFAULT_CACHE.has(shapeId)) {
      DEFAULT_CACHE.set(shapeId, buildGeometry(shapeId));
    }
    return DEFAULT_CACHE.get(shapeId);
  }
  return buildGeometry(shapeId, options);
}

export function getShapeSvgPath(shapeId, cx = 24, cy = 24, scale = 15) {
  const geom = getShapeGeometry(shapeId, { center: { x: cx, y: cy }, scale });
  const cmds = geom.points.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
  return `${cmds.join(' ')} Z`;
}
