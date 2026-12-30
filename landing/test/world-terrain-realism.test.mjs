import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { BufferGeometry, Float32BufferAttribute, MathUtils } from '../vendor/three.module.js';
import { terrainCaps } from '../vendor/asia-relief-cap.mjs';
import { createSculptedHeightSampler, subdivideAndSculptLandGeometry } from '../world-terrain-realism.mjs';

const landingDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadElevationFixture() {
  const data = JSON.parse(fs.readFileSync(path.join(landingDir, 'world-elevation.json'), 'utf8'));
  const bytes = Uint8Array.from(atob(data.elevation), ch => ch.charCodeAt(0));
  const values = new DataView(bytes.buffer);
  const sample = (x, y) => values.getInt16((y * data.width + x) * 2, true);
  const [west, south, east, north] = data.bounds;
  const elevation = (lon, lat) => {
    const x = MathUtils.clamp((lon - west) / (east - west) * (data.width - 1), 0, data.width - 1);
    const y = MathUtils.clamp((north - lat) / (north - south) * (data.height - 1), 0, data.height - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, data.width - 1), y1 = Math.min(y0 + 1, data.height - 1);
    return MathUtils.lerp(
      MathUtils.lerp(sample(x0, y0), sample(x1, y0), x - x0),
      MathUtils.lerp(sample(x0, y1), sample(x1, y1), x - x0),
      y - y0,
    );
  };
  return { data, elevation };
}

test('subdivideAndSculptLandGeometry produces watertight adaptive Red-Green sculpted Asia with zero stretched lines', () => {
  const { data, elevation } = loadElevationFixture();
  const modelHeight = createSculptedHeightSampler(elevation);

  const project = ([lon, lat]) => [(lon - 103) * 0.189 * (0.59 + 0.41 * Math.cos(MathUtils.degToRad(lat))), (35 - lat) * 0.218];
  const unproject = (x, z) => {
    const lat = 35 - z / 0.218;
    return [103 + x / (0.189 * (0.59 + 0.41 * Math.cos(MathUtils.degToRad(lat)))), lat];
  };
  const ringInModel = ring => {
    const pts = ring.map(project);
    if (pts.length > 1 && pts[0].every((v, i) => v === pts.at(-1)[i])) pts.pop();
    const clean = pts.filter((p, i) => !i || p.some((v, j) => v !== pts[i - 1][j]));
    return clean.flatMap(([x, z], i) => {
      const [ex, ez] = clean[(i + 1) % clean.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(ex - x, ez - z) / 0.66));
      return Array.from({ length: steps }, (_, j) => [x + (ex - x) * j / steps, z + (ez - z) * j / steps]);
    });
  };
  const capView = encoded => {
    const bytes = Uint8Array.from(atob(encoded), ch => ch.charCodeAt(0));
    return new DataView(bytes.buffer);
  };

  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < data.islands.length; i++) {
    const rings = data.islands[i].rings.map(ringInModel).filter(r => r.length >= 3);
    const pts = rings.flat(1);
    const inf = capView(terrainCaps[i][0]);
    for (let o = 0; o < inf.byteLength; o += 8) pts.push([inf.getFloat32(o, true), inf.getFloat32(o + 4, true)]);
    const start = positions.length / 3;
    for (const [x, z] of pts) {
      const [lon, lat] = unproject(x, z);
      positions.push(x, modelHeight(lon, lat), z);
      uvs.push(0, 0);
    }
    const faces = capView(terrainCaps[i][1]);
    for (let o = 0; o < faces.byteLength; o += 2) indices.push(start + faces.getUint16(o, true));
  }

  const base = new BufferGeometry();
  base.setAttribute('position', new Float32BufferAttribute(positions, 3));
  base.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  base.setIndex(indices);

  const sculpted = subdivideAndSculptLandGeometry(base, {
    modelHeight, elevationBounds: data.bounds, passes: 2,
  });

  const posAttr = sculpted.getAttribute('position');
  const idxAttr = sculpted.index;
  const triCount = idxAttr.count / 3;
  // Adaptive Red-Green keeps full mountain Pass-2 detail while cutting total tris ~35-65% below 113,952!
  assert.ok(triCount >= 40000 && triCount <= 85000, `Expected adaptive tri count in [40k..85k], got ${triCount}`);
  let maxIdx = 0;
  let longTris = 0;
  const pa = posAttr.array;
  const ia = idxAttr.array;
  for (let i = 0; i < ia.length; i += 3) {
    const i0 = ia[i], i1 = ia[i + 1], i2 = ia[i + 2];
    if (i0 > maxIdx) maxIdx = i0;
    if (i1 > maxIdx) maxIdx = i1;
    if (i2 > maxIdx) maxIdx = i2;
    const a = i0 * 3, b = i1 * 3, c = i2 * 3;
    const maxEdge = Math.max(
      Math.hypot(pa[a] - pa[b], pa[a + 2] - pa[b + 2]),
      Math.hypot(pa[b] - pa[c], pa[b + 2] - pa[c + 2]),
      Math.hypot(pa[c] - pa[a], pa[c + 2] - pa[a + 2]),
    );
    if (maxEdge > 2.5) longTris++;
  }
  assert.ok(maxIdx < posAttr.count, `Index ${maxIdx} out of bounds for ${posAttr.count} vertices`);
  assert.equal(longTris, 0, `Expected 0 stretched cross-continent triangles, got ${longTris}`);

  // Verify real topographic relief hierarchy: ocean coast < Gangetic plain < Himalayan summit
  const coastY = modelHeight(88.2, 21.0);
  const plainY = modelHeight(83.0, 25.5);
  const himalayaY = modelHeight(86.9, 28.4);
  assert.ok(coastY <= 0.17, `Expected coastal shoreline flush <= 0.17, got ${coastY}`);
  assert.ok(himalayaY > plainY + 0.85, `Expected sculpted Himalaya (${himalayaY}) >> Gangetic plain (${plainY})`);
  sculpted.dispose();
});

test('batched 3D billboards use 1 InstancedMesh draw call (0 Sprite explosions) and graphicsMode sanitizes cleanly', async () => {
  const { Group } = await import('../vendor/three.module.js');
  const { createSoftCloudBank } = await import('../world-clouds-soft.mjs');
  const { createPlaneSmokeSystem } = await import('../world-plane-flight.mjs');
  const { DEFAULT_PREFS, loadUserPrefs, saveUserPrefs } = await import('../dashboard-prefs.mjs');

  const soft = createSoftCloudBank(0, 0);
  let softMeshes = 0, softSprites = 0;
  soft.group.traverse(o => { if (o.isInstancedMesh) softMeshes++; if (o.isSprite) softSprites++; });
  assert.equal(softMeshes, 1, 'Soft clouds must batch into 1 InstancedMesh draw call');
  assert.equal(softSprites, 0, 'Soft clouds must not emit 20 individual Sprite draw calls');
  soft.setProgress(0.5);
  soft.setTint('#fffef9', 0.9);
  soft.dispose();

  const smokeGroup = new Group();
  const smokeMats = [];
  const smoke = createPlaneSmokeSystem(smokeGroup, m => { smokeMats.push(m); return m; });
  let smokeMeshes = 0, smokeSprites = 0;
  smokeGroup.traverse(o => { if (o.isInstancedMesh) smokeMeshes++; if (o.isSprite) smokeSprites++; });
  assert.equal(smokeMeshes, 1, 'Plane smoke must batch into 1 InstancedMesh draw call');
  assert.equal(smokeSprites, 0, 'Plane smoke must not emit 26 individual Sprite draw calls');
  assert.equal(smokeMats.length, 1, 'Plane smoke must allocate only 1 ShaderMaterial');
  smoke.dispose();
  for (const m of smokeMats) m.dispose();

  assert.equal(DEFAULT_PREFS.graphicsMode, 'auto');
  const prevStorage = globalThis.localStorage;
  const mem = new Map();
  globalThis.localStorage = {
    getItem: k => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { mem.set(k, String(v)); },
    removeItem: k => { mem.delete(k); },
  };
  try {
    saveUserPrefs('u-gfx', { graphicsMode: 'lite' });
    assert.equal(loadUserPrefs('u-gfx').graphicsMode, 'lite');
    saveUserPrefs('u-gfx', { graphicsMode: 'hd' });
    assert.equal(loadUserPrefs('u-gfx').graphicsMode, 'hd');
    saveUserPrefs('u-gfx', { graphicsMode: 'invalid-mode' });
    assert.equal(loadUserPrefs('u-gfx').graphicsMode, 'auto');
  } finally {
    globalThis.localStorage = prevStorage;
  }
});
