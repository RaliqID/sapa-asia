import {
  BRIDGES,
  GRAND_HALLS,
  ISLANDS,
  LANTERN_COORDS,
  OCEAN_BOUNDARY_RADIUS,
  PATH_SEGMENTS,
  WORLD_SPAN,
  sampleIslandGround,
} from './mg-world-3d.mjs';
import { CATAPULT_SPOTS } from './mg-world-extras.mjs';

const BASE_SPAN = WORLD_SPAN * 0.96;
const BAKED_SIZE = 320;
const HALF_WORLD = WORLD_SPAN * 0.5;

const BIOME_PALETTES = {
  main: { low: [64, 134, 92], mid: [92, 158, 102], high: [134, 178, 118], sand: [232, 211, 165], tree: '#265c3e' },
  'east-isle': { low: [76, 138, 98], mid: [122, 154, 120], high: [198, 150, 162], sand: [232, 214, 178], tree: '#d67c94' },
  'north-isle': { low: [74, 132, 92], mid: [118, 152, 100], high: [176, 184, 146], sand: [222, 206, 170], tree: '#2d6647' },
  'west-isle': { low: [96, 136, 86], mid: [148, 146, 98], high: [188, 158, 114], sand: [234, 206, 156], tree: '#4e6f3d' },
  'south-isle': { low: [58, 136, 102], mid: [88, 158, 110], high: [140, 174, 120], sand: [238, 220, 174], tree: '#2a7254' },
};

let cachedTerrainCanvas = null;
let cachedTrees = null;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function hexNumToCss(hexNum) {
  return `#${(Number(hexNum) >>> 0).toString(16).padStart(6, '0')}`;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function getTreeClusters() {
  if (cachedTrees) return cachedTrees;
  const rand = seededRand(482026);
  const trees = [];
  for (const isl of ISLANDS) {
    const count = isl.id === 'main' ? 54 : 26;
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = 0.28 + Math.sqrt(rand()) * 0.62;
      const wx = isl.x + Math.cos(ang) * isl.rx * rad;
      const wz = isl.z + Math.sin(ang) * isl.rz * rad;
      const g = sampleIslandGround(wx, wz);
      if (!g.walkable || g.height < 1.1) continue;
      // Avoid houses, plaza fountain, and roads
      if (Math.hypot(wx, wz - 32) < 28) continue;
      let blocked = false;
      for (const h of GRAND_HALLS) {
        if (Math.abs(wx - h.x) < h.width * 0.72 && Math.abs(wz - h.z) < h.depth * 0.78) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      for (const [ax, az, bx, bz, hw] of PATH_SEGMENTS) {
        const dx = bx - ax;
        const dz = bz - az;
        const len2 = dx * dx + dz * dz || 1;
        const t = clamp(((wx - ax) * dx + (wz - az) * dz) / len2, 0, 1);
        if (Math.hypot(wx - (ax + dx * t), wz - (az + dz * t)) < hw + 5.5) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      trees.push({
        x: wx,
        z: wz,
        r: 2.8 + rand() * 2.4,
        biome: isl.id,
        shade: rand(),
      });
    }
  }
  cachedTrees = trees;
  return trees;
}

function getBakedTerrainCanvas() {
  if (cachedTerrainCanvas || typeof document === 'undefined') return cachedTerrainCanvas;
  const c = document.createElement('canvas');
  c.width = BAKED_SIZE;
  c.height = BAKED_SIZE;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(BAKED_SIZE, BAKED_SIZE);
  const data = img.data;
  const heights = new Float32Array(BAKED_SIZE * BAKED_SIZE);
  const walkables = new Uint8Array(BAKED_SIZE * BAKED_SIZE);
  const islandIds = Array.from({ length: BAKED_SIZE * BAKED_SIZE });
  const oceanProx = new Float32Array(BAKED_SIZE * BAKED_SIZE);

  // Pass 1: sample exact 3D archipelago heightfield
  for (let py = 0; py < BAKED_SIZE; py++) {
    const wz = ((py + 0.5) / BAKED_SIZE) * WORLD_SPAN - HALF_WORLD;
    for (let px = 0; px < BAKED_SIZE; px++) {
      const wx = ((px + 0.5) / BAKED_SIZE) * WORLD_SPAN - HALF_WORLD;
      const idx = py * BAKED_SIZE + px;
      const g = sampleIslandGround(wx, wz);
      heights[idx] = g.height;
      walkables[idx] = g.walkable ? 1 : 0;
      let nearestId = 'main';
      let minNorm = 999;
      for (const isl of ISLANDS) {
        const nd = Math.hypot((wx - isl.x) / isl.rx, (wz - isl.z) / isl.rz);
        if (nd < minNorm) {
          minNorm = nd;
          nearestId = isl.id;
        }
      }
      islandIds[idx] = nearestId;
      oceanProx[idx] = minNorm;
    }
  }

  const stepWorld = WORLD_SPAN / BAKED_SIZE;

  // Pass 2: compute cartographic bathymetry, sandy beaches, hillshade relief, and elevation contour lines
  for (let py = 0; py < BAKED_SIZE; py++) {
    for (let px = 0; px < BAKED_SIZE; px++) {
      const idx = py * BAKED_SIZE + px;
      const o = idx * 4;
      const h = heights[idx];
      const walk = walkables[idx];
      const normDist = oceanProx[idx];

      if (!walk || h <= 0.12) {
        // Bathymetry depth coloring around organic island coasts
        const shallow = clamp(1 - (normDist - 0.96) / 0.42, 0, 1);
        const shelf = clamp(1 - (normDist - 0.98) / 0.16, 0, 1);
        const foam = clamp(1 - Math.abs(normDist - 1.02) / 0.032, 0, 1);
        const wave = Math.sin(px * 0.28 + Math.sin(py * 0.14) * 2.2) * 0.5 + 0.5;
        let r = lerp(12, 34, shallow) + shelf * 28 + foam * 98;
        let g = lerp(44, 118, shallow) + shelf * 46 + foam * 84;
        let b = lerp(70, 146, shallow) + shelf * 36 + foam * 62;
        if (shallow < 0.35 && wave > 0.86) {
          r += 6;
          g += 10;
          b += 12;
        }
        data[o] = clamp(Math.round(r), 0, 255);
        data[o + 1] = clamp(Math.round(g), 0, 255);
        data[o + 2] = clamp(Math.round(b), 0, 255);
        data[o + 3] = 255;
        continue;
      }

      // Compute directional hillshade normal from neighboring height samples
      const hL = heights[py * BAKED_SIZE + Math.max(0, px - 1)];
      const hR = heights[py * BAKED_SIZE + Math.min(BAKED_SIZE - 1, px + 1)];
      const hU = heights[Math.max(0, py - 1) * BAKED_SIZE + px];
      const hD = heights[Math.min(BAKED_SIZE - 1, py + 1) * BAKED_SIZE + px];
      const dx = (hR - hL) / (stepWorld * 2);
      const dz = (hD - hU) / (stepWorld * 2);
      const invLen = 1 / Math.hypot(dx, dz, 1);
      // Warm northwest cartographic key light
      const dot = (-dx * -0.58 + -dz * -0.52 + 1 * 0.63) * invLen;
      const shade = clamp(0.76 + dot * 0.42, 0.66, 1.24);

      const pal = BIOME_PALETTES[islandIds[idx]] || BIOME_PALETTES.main;
      let r;
      let g;
      let b;

      if (h < 0.78) {
        // Organic sandy coastline beach
        const bt = clamp((h - 0.12) / 0.66, 0, 1);
        r = lerp(pal.sand[0] * 0.9, pal.sand[0], bt);
        g = lerp(pal.sand[1] * 0.9, pal.sand[1], bt);
        b = lerp(pal.sand[2] * 0.88, pal.sand[2], bt);
      } else if (h < 1.22) {
        // Beach-to-meadow coastal transition
        const mt = (h - 0.78) / 0.44;
        r = lerp(pal.sand[0], pal.low[0], mt);
        g = lerp(pal.sand[1], pal.low[1], mt);
        b = lerp(pal.sand[2], pal.low[2], mt);
      } else if (h < 4.8) {
        const ht = clamp((h - 1.22) / 3.58, 0, 1);
        r = lerp(pal.low[0], pal.mid[0], ht);
        g = lerp(pal.low[1], pal.mid[1], ht);
        b = lerp(pal.low[2], pal.mid[2], ht);
      } else {
        const pt = clamp((h - 4.8) / 5.4, 0, 1);
        r = lerp(pal.mid[0], pal.high[0], pt);
        g = lerp(pal.mid[1], pal.high[1], pt);
        b = lerp(pal.mid[2], pal.high[2], pt);
      }

      // Crisp topographic elevation contour lines every 1.9m
      const contourInterval = 1.9;
      if (h > 2.1) {
        const mod = (h - 2.1) % contourInterval;
        const slope = Math.hypot(dx, dz);
        const tol = clamp(0.08 + slope * 0.65, 0.08, 0.24);
        if (mod < tol) {
          r *= 0.84;
          g *= 0.84;
          b *= 0.82;
        }
      }

      data[o] = clamp(Math.round(r * shade), 0, 255);
      data[o + 1] = clamp(Math.round(g * shade), 0, 255);
      data[o + 2] = clamp(Math.round(b * shade), 0, 255);
      data[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  cachedTerrainCanvas = c;
  return c;
}

function drawHouseRoof(ctx, h, hx, hy, rw, rd, isVisited, isSelected) {
  const roofCss = hexNumToCss(h.roofColor || 0x214a3e);
  ctx.save();
  ctx.translate(hx, hy);

  // Soft building drop shadow
  ctx.fillStyle = 'rgba(7, 18, 16, 0.42)';
  ctx.fillRect(-rw * 0.5 + 3, -rd * 0.5 + 3.5, rw, rd);

  // Courtyard stone plinth
  ctx.fillStyle = '#e7d7b4';
  ctx.fillRect(-rw * 0.54, -rd * 0.54, rw * 1.08, rd * 1.08);

  // Main tiled roof body
  ctx.fillStyle = roofCss;
  ctx.strokeStyle = isSelected ? '#fff29c' : (isVisited ? '#72f0b5' : '#18241e');
  ctx.lineWidth = isSelected ? 2.6 : 1.7;
  ctx.fillRect(-rw * 0.5, -rd * 0.5, rw, rd);
  ctx.strokeRect(-rw * 0.5, -rd * 0.5, rw, rd);

  // Pitched roof highlight (north sunlit slope) & shadow (south slope)
  ctx.fillStyle = 'rgba(255, 250, 232, 0.16)';
  ctx.fillRect(-rw * 0.48, -rd * 0.48, rw * 0.96, rd * 0.44);
  ctx.fillStyle = 'rgba(8, 16, 14, 0.22)';
  ctx.fillRect(-rw * 0.48, 0, rw * 0.96, rd * 0.48);

  // Central roof ridge beam
  ctx.strokeStyle = '#f4d38c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-rw * 0.44, 0);
  ctx.lineTo(rw * 0.44, 0);
  ctx.stroke();

  // Architectural roof details per unique landmark house
  if (h.withDome) {
    const dr = Math.min(rw, rd) * 0.34;
    ctx.fillStyle = '#7ac5e6';
    ctx.strokeStyle = '#f8e6b8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, dr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (h.withWindmill) {
    ctx.strokeStyle = '#fff0cc';
    ctx.lineWidth = 2;
    const arm = Math.min(rw, rd) * 0.52;
    ctx.beginPath();
    ctx.moveTo(-arm, -arm * 0.45);
    ctx.lineTo(arm, arm * 0.45);
    ctx.moveTo(arm * 0.45, -arm);
    ctx.lineTo(-arm * 0.45, arm);
    ctx.stroke();
  } else if (h.id === 'sakura-house') {
    ctx.strokeStyle = '#ffb8c9';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(-rw * 0.34, -rd * 0.32, rw * 0.68, rd * 0.64);
  } else if (h.id === 'grand-hall') {
    ctx.fillStyle = '#ffd578';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Open walk-in doorway porch on South (+Z) side
  ctx.fillStyle = '#d44c38';
  ctx.fillRect(-Math.max(3, rw * 0.14), rd * 0.5 - 2.5, Math.max(6, rw * 0.28), 4.5);

  // Visited badge
  if (isVisited) {
    ctx.fillStyle = '#38c785';
    ctx.strokeStyle = '#0e241b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(rw * 0.5, -rd * 0.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rw * 0.5 - 2.4, -rd * 0.5 + 0.2);
    ctx.lineTo(rw * 0.5 - 0.5, -rd * 0.5 + 2.2);
    ctx.lineTo(rw * 0.5 + 2.7, -rd * 0.5 - 2.0);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawFullMap2D(canvas, state = {}) {
  const ctx = canvas?.getContext?.('2d');
  if (!ctx || !canvas) return null;

  const {
    playerPos = { x: 0, z: 18 },
    facingYaw = 0,
    zoom = 1,
    centerX = 0,
    centerZ = 0,
    litIds = [],
    visitedHouses = [],
    npcs = [],
    activeQuest = null,
    activeCourier = null,
    customPin = null,
    filters = {},
    selectedPoiId = null,
  } = state;

  const showHouses = filters.houses !== false;
  const showCatapults = filters.catapults !== false;
  const showLanterns = filters.lanterns !== false;
  const showNpcs = filters.npcs !== false;

  const W = canvas.width;
  const H = canvas.height;
  const clampedZoom = clamp(Number(zoom) || 1, 0.85, 3.2);
  const span = BASE_SPAN / clampedZoom;
  const minDim = Math.min(W, H);
  const pxPerMeter = minDim / span;

  const toPx = (wx, wz) => [
    W * 0.5 + (wx - centerX) * pxPerMeter,
    H * 0.5 + (wz - centerZ) * pxPerMeter,
  ];
  const scalePx = worldLen => worldLen * pxPerMeter;

  // 1. Deep ocean background outside world bounds
  ctx.fillStyle = '#0c2c46';
  ctx.fillRect(0, 0, W, H);

  // 2. Blit high-detail baked topographic terrain (organic coastlines, bathymetry, hillshade & contours)
  const terrain = getBakedTerrainCanvas();
  if (terrain) {
    const [wx0, wy0] = toPx(-HALF_WORLD, -HALF_WORLD);
    const drawSize = scalePx(WORLD_SPAN);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(terrain, wx0, wy0, drawSize, drawSize);
    ctx.restore();
  }

  // 3. Subtle nautical rhumb lines & cartographic graticule
  const [ox, oy] = toPx(0, 0);
  ctx.save();
  ctx.strokeStyle = 'rgba(218, 240, 250, 0.07)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rad = scalePx(OCEAN_BOUNDARY_RADIUS * 1.35);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(ang) * rad, oy + Math.sin(ang) * rad);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Outer Swimmable Ocean Boundary Buoy Ring (372m)
  const boundR = scalePx(OCEAN_BOUNDARY_RADIUS);
  ctx.save();
  ctx.setLineDash([10, 7]);
  ctx.strokeStyle = 'rgba(246, 146, 102, 0.78)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox, oy, boundR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Floating nautical buoys around the perimeter
  for (let deg = 0; deg < 360; deg += 20) {
    const a = (deg * Math.PI) / 180;
    const bx = ox + Math.cos(a) * boundR;
    const by = oy + Math.sin(a) * boundR;
    ctx.fillStyle = deg % 40 === 0 ? '#f46a4e' : '#faf3df';
    ctx.beginPath();
    ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Biome Tree Canopy Clusters (pine / sakura / spice grove / palm)
  const trees = getTreeClusters();
  for (const tr of trees) {
    const [tx, ty] = toPx(tr.x, tr.z);
    if (tx < -12 || tx > W + 12 || ty < -12 || ty > H + 12) continue;
    const rad = Math.max(2.2, scalePx(tr.r));
    const pal = BIOME_PALETTES[tr.biome] || BIOME_PALETTES.main;
    ctx.fillStyle = 'rgba(10, 26, 20, 0.25)';
    ctx.beginPath();
    ctx.arc(tx + 1.2, ty + 1.5, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.tree;
    ctx.beginPath();
    ctx.arc(tx, ty, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tr.biome === 'east-isle' ? 'rgba(255, 224, 232, 0.55)' : 'rgba(182, 226, 174, 0.28)';
    ctx.beginPath();
    ctx.arc(tx - rad * 0.25, ty - rad * 0.25, rad * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 6. Illustrated Cobblestone Roads & Central Plaza
  ctx.save();
  ctx.lineCap = 'round';
  for (const [ax, az, bx, bz, halfW] of PATH_SEGMENTS) {
    const [p1x, p1y] = toPx(ax, az);
    const [p2x, p2y] = toPx(bx, bz);
    ctx.strokeStyle = 'rgba(84, 66, 42, 0.55)';
    ctx.lineWidth = Math.max(4.4, scalePx(halfW * 2.1));
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();

    ctx.strokeStyle = '#dfd0ac';
    ctx.lineWidth = Math.max(2.8, scalePx(halfW * 1.48));
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.stroke();
  }
  ctx.restore();

  // Central Plaza Stone Terrace + Fountain
  const [fx, fy] = toPx(0, 32);
  const plazaR = Math.max(10, scalePx(17));
  ctx.fillStyle = '#e5d6b2';
  ctx.strokeStyle = '#9c865e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(fx, fy, plazaR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#6ad4eb';
  ctx.strokeStyle = '#faf3e1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(fx, fy, Math.max(4.5, scalePx(6.2)), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 7. 4 Wooden Arched Bridges with Plank Slats
  for (const br of BRIDGES) {
    const [ax, ay] = toPx(br.x1, br.z1);
    const [bx, by] = toPx(br.x2, br.z2);
    const bw = Math.max(6.4, scalePx(br.halfW * 2.3));
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#5c361a';
    ctx.lineWidth = bw + 2.4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.strokeStyle = '#d4a362';
    ctx.lineWidth = bw - 1.2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Timber planks
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    const steps = Math.max(5, Math.floor(dist / 6));
    ctx.strokeStyle = 'rgba(74, 42, 18, 0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const mx = ax + dx * t;
      const my = ay + dy * t;
      ctx.beginPath();
      ctx.moveTo(mx - nx * bw * 0.45, my - ny * bw * 0.45);
      ctx.lineTo(mx + nx * bw * 0.45, my + ny * bw * 0.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 8. South Harbor Pier & Miniature Phinisi Silhouette
  const [pierX, pierY] = toPx(112, 202);
  ctx.save();
  ctx.translate(pierX, pierY);
  ctx.fillStyle = '#8b5730';
  ctx.fillRect(-10, -4, 22, 8);
  // Phinisi ship hull & white sails
  ctx.fillStyle = '#5a3118';
  ctx.beginPath();
  ctx.ellipse(-18, 2, 11, 4.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbf3df';
  ctx.beginPath();
  ctx.moveTo(-22, 2);
  ctx.lineTo(-17, -10);
  ctx.lineTo(-13, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Interactive POI hitboxes collected during draw
  const hitPois = [];

  // 9. Market Stalls & Key Landmarks
  const stalls = [
    { id: 'ramen', x: 34, z: 22, label: 'Kedai Ramen', sub: 'Dapur Jamuan Asia', color: '#e66a45' },
    { id: 'shop', x: -44, z: 24, label: 'Kios Suvenir', sub: 'Kasir 24 Mata Uang', color: '#39b88b' },
    { id: 'telescope', x: -212, z: 48, label: 'Teleskop Barat', sub: 'Observasi 5 Kawasan', color: '#60b6ff' },
    { id: 'harbor', x: 112, z: 202, label: 'Dermaga Phinisi', sub: 'Misi Kurir Laut', color: '#e09a46' },
  ];
  for (const st of stalls) {
    const [sx, sy] = toPx(st.x, st.z);
    const isSel = selectedPoiId === st.id;
    hitPois.push({ id: st.id, kind: 'station', x: sx, y: sy, wx: st.x, wz: st.z, r: 16, label: st.label, sub: st.sub });
    ctx.fillStyle = st.color;
    ctx.strokeStyle = isSel ? '#fff3a8' : '#11251e';
    ctx.lineWidth = isSel ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, isSel ? 6.5 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (clampedZoom >= 1.15 || isSel) {
      ctx.font = '700 10.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 23, 20, 0.82)';
      const tw = ctx.measureText(st.label).width + 10;
      ctx.fillRect(sx - tw * 0.5, sy + 8, tw, 15);
      ctx.fillStyle = '#faf3e1';
      ctx.fillText(st.label, sx, sy + 19);
    }
  }

  // 10. 6 Detailed Walk-In Houses
  if (showHouses) {
    for (const h of GRAND_HALLS) {
      const [hx, hy] = toPx(h.x, h.z);
      const rw = Math.max(18, scalePx(h.width));
      const rd = Math.max(14, scalePx(h.depth));
      const isVisited = visitedHouses.includes(h.id);
      const isSel = selectedPoiId === h.id;
      const shortName = h.name.replace(' Sapa Asia', '').replace(' Agung', '');

      hitPois.push({
        id: h.id,
        kind: 'house',
        x: hx,
        y: hy,
        wx: h.x,
        wz: h.z + h.depth * 0.72,
        r: Math.max(20, Math.max(rw, rd) * 0.65),
        label: h.name,
        sub: isVisited ? 'Rumah Walk-In · Sudah Dikunjungi' : 'Rumah Walk-In · Klik untuk Lompat Cepat',
      });

      drawHouseRoof(ctx, h, hx, hy, rw, rd, isVisited, isSel);

      // Crisp pill label above roof (below roof for culinary-house to keep center Balai pill clear at 1.0x)
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(shortName).width + 12;
      const lx = hx - tw * 0.5;
      const ly = h.id === 'culinary-house' ? hy + rd * 0.5 + 4 : hy - rd * 0.5 - 20;
      ctx.fillStyle = isSel ? 'rgba(240, 165, 56, 0.96)' : 'rgba(12, 28, 24, 0.86)';
      ctx.beginPath();
      ctx.roundRect(lx, ly, tw, 16, 6);
      ctx.fill();
      ctx.fillStyle = isSel ? '#181006' : (isVisited ? '#9bf5ca' : '#fff4d6');
      ctx.fillText(shortName, hx, ly + 11.5);
    }
  }

  // 11. 3 Catapults + Curved Parabolic Flight Arcs
  if (showCatapults) {
    for (const cat of CATAPULT_SPOTS) {
      const [cx, cy] = toPx(cat.x, cat.z);
      const [tx, ty] = toPx(cat.x + cat.launchVel.vx * 2.2, cat.z + cat.launchVel.vz * 2.2);
      const isSel = selectedPoiId === cat.id;

      hitPois.push({
        id: cat.id,
        kind: 'catapult',
        x: cx,
        y: cy,
        wx: cat.x,
        wz: cat.z + 5,
        r: 18,
        label: cat.label,
        sub: 'Katapel Pelontar · Tahan SPASI untuk terbang',
      });

      // Curved arc showing launch trajectory
      const mx = (cx + tx) * 0.5;
      const my = (cy + ty) * 0.5 - 16;
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255, 168, 76, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(mx, my, tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
      // Arrowhead at target landing zone
      const ang = Math.atan2(ty - my, tx - mx);
      ctx.fillStyle = '#ffa84c';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - Math.cos(ang - 0.45) * 7, ty - Math.sin(ang - 0.45) * 7);
      ctx.lineTo(tx - Math.cos(ang + 0.45) * 7, ty - Math.sin(ang + 0.45) * 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Catapult emblem diamond
      ctx.fillStyle = '#ff7b36';
      ctx.strokeStyle = isSel ? '#fff4b0' : '#fff3d6';
      ctx.lineWidth = isSel ? 2.6 : 1.7;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 7.5);
      ctx.lineTo(cx + 7.5, cy);
      ctx.lineTo(cx, cy + 7.5);
      ctx.lineTo(cx - 7.5, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // 12. 10 Festival Lanterns
  if (showLanterns) {
    LANTERN_COORDS.forEach((l, idx) => {
      const [lx, ly] = toPx(l.x, l.z);
      const isLit = litIds.includes(`lantern-${idx}`);
      if (isLit) {
        const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 11);
        glow.addColorStop(0, 'rgba(255, 224, 102, 0.72)');
        glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = isLit ? '#ffd85c' : 'rgba(245, 238, 220, 0.56)';
      ctx.strokeStyle = '#182b24';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(lx, ly, isLit ? 4.2 : 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  // 13. Live Patrol NPCs
  if (showNpcs) {
    for (const n of npcs) {
      const [nx, ny] = toPx(n.x, n.z);
      const isNara = n.id === 'npc-nara';
      ctx.fillStyle = isNara ? '#5ff5c6' : '#8ed6ff';
      ctx.strokeStyle = '#0d2226';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(nx, ny, isNara ? 5.2 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 14. Elegant Cartographic Island Region Banners
  for (const isl of ISLANDS) {
    const [cx, cy] = toPx(isl.x, isl.z + isl.rz * 0.78);
    ctx.font = '700 12px "Instrument Serif", Georgia, serif';
    ctx.textAlign = 'center';
    const label = isl.name.toUpperCase();
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(10, 26, 28, 0.74)';
    ctx.strokeStyle = 'rgba(235, 173, 87, 0.42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx - tw * 0.5, cy - 11, tw, 20, 999);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8eed5';
    ctx.fillText(label, cx, cy + 3);
  }

  // 15. Active Quest / Courier / User Pin Beacons
  const pins = [];
  if (activeQuest) pins.push({ x: activeQuest.targetX, z: activeQuest.targetZ, label: activeQuest.chapter, color: '#ffb84d' });
  if (activeCourier) pins.push({ x: activeCourier.targetX, z: activeCourier.targetZ, label: 'Kurir', color: '#6be8b8' });
  if (customPin) pins.push({ x: customPin.x, z: customPin.z, label: 'Pin', color: '#fff27a' });

  for (const pin of pins) {
    const [px, py] = toPx(pin.x, pin.z);
    ctx.strokeStyle = pin.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pin.color;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 16. Player Vision Cone & Directional Arrow
  const [ux, uy] = toPx(playerPos.x, playerPos.z);
  ctx.save();
  ctx.translate(ux, uy);
  ctx.rotate(-facingYaw + Math.PI);
  const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  coneGrad.addColorStop(0, 'rgba(255, 250, 232, 0.44)');
  coneGrad.addColorStop(1, 'rgba(255, 250, 232, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 28, -Math.PI * 0.72, -Math.PI * 0.28);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#fffdf5';
  ctx.strokeStyle = '#0d221c';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -10.5);
  ctx.lineTo(7, 7);
  ctx.lineTo(0, 3.2);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 17. Ornate 8-Point Compass Rose (bottom-right, clear of top controls)
  const crx = W - 46;
  const cry = H - 46;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 27, 34, 0.84)';
  ctx.strokeStyle = 'rgba(235, 173, 87, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(crx, cry, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Star needles
  ctx.fillStyle = '#f3b856';
  ctx.beginPath();
  ctx.moveTo(crx, cry - 14);
  ctx.lineTo(crx + 3.5, cry);
  ctx.lineTo(crx, cry + 14);
  ctx.lineTo(crx - 3.5, cry);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(235, 240, 244, 0.55)';
  ctx.beginPath();
  ctx.moveTo(crx - 14, cry);
  ctx.lineTo(crx, cry - 3.5);
  ctx.lineTo(crx + 14, cry);
  ctx.lineTo(crx, cry + 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('U', crx, cry - 16);
  ctx.fillStyle = 'rgba(232, 238, 244, 0.78)';
  ctx.fillText('S', crx, cry + 23);
  ctx.fillText('B', crx - 19, cry + 3.5);
  ctx.fillText('T', crx + 19, cry + 3.5);
  ctx.restore();

  // 18. Cartographic Scale Bar (100m)
  const barPx = clamp(scalePx(100), 48, 160);
  const metersShown = Math.round(barPx / pxPerMeter);
  const bx0 = W - 92 - barPx;
  const by0 = H - 34;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 27, 34, 0.78)';
  ctx.beginPath();
  ctx.roundRect(bx0 - 8, by0 - 18, barPx + 16, 26, 8);
  ctx.fill();
  ctx.strokeStyle = '#f3c169';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx0, by0 - 3);
  ctx.lineTo(bx0, by0 + 2);
  ctx.lineTo(bx0 + barPx, by0 + 2);
  ctx.lineTo(bx0 + barPx, by0 - 3);
  ctx.stroke();
  ctx.fillStyle = '#f6eedb';
  ctx.font = '700 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${metersShown} m`, bx0 + barPx * 0.5, by0 - 5);
  ctx.restore();

  return {
    pxPerMeter,
    toWorld(px, py) {
      const limit = OCEAN_BOUNDARY_RADIUS - 6;
      const wx = centerX + (px - W * 0.5) / pxPerMeter;
      const wz = centerZ + (py - H * 0.5) / pxPerMeter;
      return {
        x: clamp(wx, -limit, limit),
        z: clamp(wz, -limit, limit),
      };
    },
    hitTest(px, py) {
      let best = null;
      let bestDist = Infinity;
      for (const poi of hitPois) {
        const d = Math.hypot(px - poi.x, py - poi.y);
        if (d <= poi.r && d < bestDist) {
          best = poi;
          bestDist = d;
        }
      }
      return best;
    },
  };
}
