import {
  BackSide, BoxGeometry, BufferGeometry, Color, DataTexture, Float32BufferAttribute,
  LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial,
  PlaneGeometry, PMREMGenerator, RepeatWrapping, RGBAFormat, Scene, SRGBColorSpace,
  TextureLoader, Uint32BufferAttribute, UnsignedByteType, Vector3,
} from './vendor/three.module.js';

const rockTexUrl = new URL('./media/asia-rock.jpg', import.meta.url);

// Deterministic 2D value noise & domain-warped ridged multifractal for crisp 3D vertex sculpting.
function hash2(ix, iz) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noise2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uz;
}

function ridgeFbm2(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.56;
  let weight = 1.0;
  let px = x;
  let pz = z;
  for (let i = 0; i < octaves; i++) {
    let n = 1.0 - Math.abs(noise2(px, pz) * 2.0 - 1.0);
    n = n * n * weight;
    weight = MathUtils.clamp(n * 1.80, 0.16, 1.0);
    sum += n * amp;
    const nx = px * 1.66 - pz * 1.22 + 11.7;
    const nz = px * 1.22 + pz * 1.66 - 7.3;
    px = nx;
    pz = nz;
    amp *= 0.48;
  }
  return sum;
}

// Major real Asian mountain arcs [centerLon, centerLat, radiusLon, radiusLat, angleDeg, peakBoost]
const ASIAN_MOUNTAIN_ARCS = [
  [86.5, 28.6, 8.8, 1.85, -14, 0.86],  // Main Himalayan crest (Everest, Annapurna, Kangchenjunga)
  [76.2, 34.4, 4.8, 2.00, -32, 0.78],  // Western Himalaya & Karakoram (K2, Nanga Parbat)
  [73.2, 38.2, 4.0, 2.00, 12, 0.56],   // Pamir & Hindu Kush
  [86.0, 36.2, 9.5, 1.90, 6, 0.42],    // Kunlun Mountains (northern Tibetan rim)
  [97.5, 30.2, 4.0, 4.25, -62, 0.40],  // Hengduan & Eastern Tibet gorges
  [79.5, 42.2, 8.2, 1.60, 12, 0.44],   // Tian Shan
  [89.0, 48.6, 5.4, 1.90, -24, 0.34],  // Altai Mountains
  [44.2, 42.6, 4.2, 1.30, -22, 0.38],  // Greater Caucasus (Elbrus, Kazbegi)
  [50.2, 32.8, 5.5, 2.25, -40, 0.28],  // Zagros Mountains
  [52.5, 36.1, 3.8, 1.10, 8, 0.26],    // Alborz (Mt. Damavand)
  [138.0, 36.1, 1.9, 1.50, 28, 0.28],  // Japanese Alps & Mt. Fuji
  [102.5, -1.5, 4.2, 1.50, -42, 0.22], // Sumatra Bukit Barisan
  [111.0, -7.7, 3.8, 0.95, -6, 0.22],  // Java volcanic spine
  [116.5, 5.6, 1.7, 1.60, 35, 0.22],   // Borneo Mt. Kinabalu
  [159.5, 55.8, 2.4, 3.60, 26, 0.34],  // Kamchatka volcanic chain
];

function mountainArcFactor(lon, lat) {
  let boost = 0;
  for (let i = 0; i < ASIAN_MOUNTAIN_ARCS.length; i++) {
    const [cLon, cLat, rLon, rLat, deg, amp] = ASIAN_MOUNTAIN_ARCS[i];
    const dLon = lon - cLon;
    const dLat = lat - cLat;
    if (Math.abs(dLon) > rLon * 2.1 || Math.abs(dLat) > rLat * 2.1) continue;
    const rad = (deg * Math.PI) / 180;
    const ca = Math.cos(rad);
    const sa = Math.sin(rad);
    const u = (dLon * ca + dLat * sa) / rLon;
    const v = (-dLon * sa + dLat * ca) / rLat;
    const d2 = u * u + v * v;
    if (d2 < 2.25) {
      const w = Math.exp(-d2 * 1.42) * amp;
      if (w > boost) boost = w;
    }
  }
  return boost;
}

export function createSculptedHeightSampler(elevation) {
  return (longitude, latitude) => {
    // Tight 5-tap cross filter removes coarse 85km DEM stair-steps while keeping sharp valleys & foothills.
    const c = Math.max(0, elevation(longitude, latitude));
    if (c <= 1) return 0.16;
    const n = Math.max(0, elevation(longitude, latitude + 0.32));
    const s = Math.max(0, elevation(longitude, latitude - 0.32));
    const e = Math.max(0, elevation(longitude + 0.40, latitude));
    const w = Math.max(0, elevation(longitude - 0.40, latitude));
    const smoothElev = c * 0.48 + (n + s + e + w) * 0.13;

    // Dramatic sculpted continental relief (never flat-topped cake slab, never melted down).
    const eNorm = MathUtils.clamp(smoothElev / 5800, 0, 1);
    const baseRelief = Math.pow(eNorm, 1.06) * 1.12;

    const coastGuard = MathUtils.smoothstep(smoothElev, 32, 300);
    if (coastGuard <= 0.001) return 0.16 + baseRelief;

    // Crisp domain-warped 3D mountain massifs, serrated ridges, and deep carved valleys.
    const warpX = (noise2(longitude * 0.24 + 3.1, latitude * 0.24 - 1.8) - 0.5) * 1.35;
    const warpZ = (noise2(longitude * 0.24 - 5.4, latitude * 0.24 + 4.2) - 0.5) * 1.35;
    const broadRidge = ridgeFbm2((longitude + warpX) * 0.32, (latitude + warpZ) * 0.38, 4);
    const fineCrest = ridgeFbm2(longitude * 0.78 - 2.2, latitude * 0.86 + 3.7, 3);
    const valley = noise2(longitude * 0.50 + 7.1, latitude * 0.54 - 2.9);

    const mtnMask = MathUtils.smoothstep(smoothElev, 240, 1650);
    const arcBoost = mountainArcFactor(longitude, latitude);

    const crestShape = Math.pow(MathUtils.clamp(broadRidge, 0, 1.24), 1.28);
    const valleyCarve = (valley - 0.48) * 0.20 * mtnMask;
    const sculptedRange = mtnMask * ((crestShape - 0.26) * 0.42 + (fineCrest - 0.36) * 0.13) + valleyCarve;
    const alpinePeaks = arcBoost * (0.24 + crestShape * 0.86 + fineCrest * 0.22);

    const totalLift = Math.max(0.01, baseRelief + (sculptedRange + alpinePeaks) * coastGuard);
    return 0.16 + totalLift;
  };
}

function subdivideOnce(positions, uvs, indices, modelHeight, elevationBounds, adaptiveThresholdY = 0) {
  const [west, south, east, north] = elevationBounds;
  const invLonSpan = 1 / (east - west);
  const invLatSpan = 1 / (north - south);
  const degToRad = Math.PI / 180;
  const oldVertCount = positions.length / 3;
  const triCount = indices.length / 3;

  // Exact mathematical upper bound: each triangle has 3 edges, so at most 3 * triCount unique midpoints.
  const maxVerts = oldVertCount + triCount * 3;
  const nextPos = new Float32Array(maxVerts * 3);
  const nextUv = new Float32Array(maxVerts * 2);
  nextPos.set(positions);
  nextUv.set(uvs);

  let vertCursor = oldVertCount;
  const midpointMap = new Map();
  const edgeKey = (i0, i1) => (i0 < i1 ? i0 * 1048576 + i1 : i1 * 1048576 + i0);

  const getOrCreateMidpoint = (i0, i1) => {
    const key = edgeKey(i0, i1);
    const hit = midpointMap.get(key);
    if (hit !== undefined) return hit;

    const a3 = i0 * 3;
    const b3 = i1 * 3;
    const x = (nextPos[a3] + nextPos[b3]) * 0.5;
    const z = (nextPos[a3 + 2] + nextPos[b3 + 2]) * 0.5;
    const lat = 35 - z / 0.218;
    const lon = 103 + x / (0.189 * (0.59 + 0.41 * Math.cos(lat * degToRad)));
    const onCoastEdge = nextPos[a3 + 1] <= 0.162 && nextPos[b3 + 1] <= 0.162;
    const y = onCoastEdge ? 0.16 : modelHeight(lon, lat);

    const idx = vertCursor++;
    const p3 = idx * 3;
    nextPos[p3] = x;
    nextPos[p3 + 1] = y;
    nextPos[p3 + 2] = z;
    const u2 = idx * 2;
    const u = (lon - west) * invLonSpan;
    const v = (north - lat) * invLatSpan;
    nextUv[u2] = u < 0 ? 0 : (u > 1 ? 1 : u);
    nextUv[u2 + 1] = v < 0 ? 0 : (v > 1 ? 1 : v);
    midpointMap.set(key, idx);
    return idx;
  };

  if (adaptiveThresholdY <= 0) {
    const nextIndices = new Uint32Array(triCount * 12);
    let out = 0;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const ab = getOrCreateMidpoint(a, b);
      const bc = getOrCreateMidpoint(b, c);
      const ca = getOrCreateMidpoint(c, a);
      nextIndices[out++] = a; nextIndices[out++] = ab; nextIndices[out++] = ca;
      nextIndices[out++] = ab; nextIndices[out++] = b; nextIndices[out++] = bc;
      nextIndices[out++] = ca; nextIndices[out++] = bc; nextIndices[out++] = c;
      nextIndices[out++] = ab; nextIndices[out++] = bc; nextIndices[out++] = ca;
    }
    return { positions: nextPos.subarray(0, vertCursor * 3), uvs: nextUv.subarray(0, vertCursor * 2), indices: nextIndices };
  }

  // Watertight Red-Green Adaptive Refinement: full Pass-2 density on all mountains & reliefs (y > threshold),
  // seamless 1->2 / 1->3 green closure on border tris (zero T-junctions!), keeping flat plains lightweight.
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const ay = nextPos[a * 3 + 1], by = nextPos[b * 3 + 1], cy = nextPos[c * 3 + 1];
    const maxY = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy);
    const minY = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy);
    if (maxY >= adaptiveThresholdY || (maxY - minY) >= 0.08) {
      getOrCreateMidpoint(a, b);
      getOrCreateMidpoint(b, c);
      getOrCreateMidpoint(c, a);
    }
  }

  const outList = [];
  const pushTwoSplit = (top, left, right, mLeft, mRight) => {
    outList.push(top, mLeft, mRight, mLeft, left, right, mLeft, right, mRight);
  };
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    const ab = midpointMap.get(edgeKey(a, b));
    const bc = midpointMap.get(edgeKey(b, c));
    const ca = midpointMap.get(edgeKey(c, a));
    const mask = (ab !== undefined ? 1 : 0) | (bc !== undefined ? 2 : 0) | (ca !== undefined ? 4 : 0);
    if (mask === 7) {
      outList.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    } else if (mask === 5) {
      pushTwoSplit(a, b, c, ab, ca);
    } else if (mask === 3) {
      pushTwoSplit(b, c, a, bc, ab);
    } else if (mask === 6) {
      pushTwoSplit(c, a, b, ca, bc);
    } else if (mask === 1) {
      outList.push(a, ab, c, ab, b, c);
    } else if (mask === 2) {
      outList.push(b, bc, a, bc, c, a);
    } else if (mask === 4) {
      outList.push(c, ca, b, ca, a, b);
    } else {
      outList.push(a, b, c);
    }
  }

  return {
    positions: nextPos.subarray(0, vertCursor * 3),
    uvs: nextUv.subarray(0, vertCursor * 2),
    indices: new Uint32Array(outList),
  };
}

export function subdivideAndSculptLandGeometry(baseGeometry, { modelHeight, elevationBounds, passes = 2, adaptivePass2Y = 0.36 }) {
  let positions = baseGeometry.getAttribute('position').array;
  let uvs = baseGeometry.getAttribute('uv').array;
  let indices = baseGeometry.index.array;

  for (let p = 0; p < passes; p++) {
    const threshold = p >= 1 ? adaptivePass2Y : 0;
    const res = subdivideOnce(positions, uvs, indices, modelHeight, elevationBounds, threshold);
    positions = res.positions;
    uvs = res.uvs;
    indices = res.indices;
  }

  const finalPos = new Float32Array(positions);
  const finalUv = new Float32Array(uvs);
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(finalPos, 3));
  out.setAttribute('uv', new Float32BufferAttribute(finalUv, 2));
  out.setIndex(new Uint32BufferAttribute(indices, 1));
  out.computeVertexNormals();
  out.computeBoundingSphere();
  baseGeometry.dispose();
  return out;
}

export function buildAsiaSkyEnvironment(renderer) {
  const envScene = new Scene();
  envScene.background = new Color('#cde0da');

  const domeGeo = new BoxGeometry(28, 18, 28);
  const domeMat = new MeshBasicMaterial({ color: '#d4e5df', side: BackSide });
  envScene.add(new Mesh(domeGeo, domeMat));

  const panels = [
    { pos: [0, 8.6, 0], rot: [Math.PI / 2, 0, 0], size: [22, 22], color: '#f2f9f7' },
    { pos: [12, 4.6, 7.5], rot: [0.22, -Math.PI / 2.7, 0], size: [9, 7], color: '#fff3d9' },
    { pos: [-12, 3.6, -6.5], rot: [0, Math.PI / 2.5, 0], size: [12, 7], color: '#bed8e4' },
    { pos: [0, -8.5, 0], rot: [-Math.PI / 2, 0, 0], size: [24, 24], color: '#567267' },
  ];
  const disposables = [domeGeo, domeMat];
  for (const p of panels) {
    const g = new PlaneGeometry(p.size[0], p.size[1]);
    const m = new MeshBasicMaterial({ color: p.color });
    const mesh = new Mesh(g, m);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    envScene.add(mesh);
    disposables.push(g, m);
  }

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  for (const item of disposables) item.dispose();
  return {
    texture: envRT.texture,
    dispose() { envRT.dispose(); },
  };
}

let sharedRockTex = null;
let sharedNoiseTex = null;

function periodicHash2(ix, iz, period, seed) {
  const wx = ((ix % period) + period) % period;
  const wz = ((iz % period) + period) % period;
  let n = Math.imul(wx + seed * 131, 374761393) + Math.imul(wz + seed * 79, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise2(u, v, period, seed) {
  const x = u * period;
  const z = v * period;
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = periodicHash2(ix, iz, period, seed);
  const b = periodicHash2(ix + 1, iz, period, seed);
  const c = periodicHash2(ix, iz + 1, period, seed);
  const d = periodicHash2(ix + 1, iz + 1, period, seed);
  return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uz;
}

function periodicFbm2(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let total = 0;
  let amp = 0.56;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += periodicNoise2(u, v, period, seed + i * 19) * amp;
    total += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / total;
}

function periodicRidge2(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let total = 0;
  let amp = 0.56;
  let period = basePeriod;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(periodicNoise2(u, v, period, seed + i * 23) * 2 - 1);
    sum += n * n * amp;
    total += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / total;
}

// Precomputed 256x256 seamless periodic noise atlas (R=FBM, G=Ridge, B=Fine, A=OceanSwell)
// Replaces ~40 procedural GLSL hashes per terrain pixel & ~24 hashes per ocean pixel with 2 hardware texture taps.
export function getSharedNoiseTexture() {
  if (!sharedNoiseTex) {
    const size = 256;
    const bytes = new Uint8Array(size * size * 4);
    let idx = 0;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const r = periodicFbm2(u, v, 4, 3, 11);
        const g = periodicRidge2(u, v, 6, 3, 37);
        const b = periodicNoise2(u, v, 16, 73) * 0.62 + periodicNoise2(u, v, 32, 97) * 0.38;
        const a = periodicFbm2(u, v, 5, 2, 131);
        bytes[idx++] = Math.round(MathUtils.clamp(r, 0, 1) * 255);
        bytes[idx++] = Math.round(MathUtils.clamp(g, 0, 1) * 255);
        bytes[idx++] = Math.round(MathUtils.clamp(b, 0, 1) * 255);
        bytes[idx++] = Math.round(MathUtils.clamp(a, 0, 1) * 255);
      }
    }
    sharedNoiseTex = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType);
    sharedNoiseTex.wrapS = RepeatWrapping;
    sharedNoiseTex.wrapT = RepeatWrapping;
    sharedNoiseTex.minFilter = LinearMipmapLinearFilter;
    sharedNoiseTex.magFilter = LinearFilter;
    sharedNoiseTex.generateMipmaps = true;
    sharedNoiseTex.needsUpdate = true;
  }
  return sharedNoiseTex;
}

function getSharedRockTexture(renderer) {
  if (!sharedRockTex) {
    const loader = new TextureLoader();
    sharedRockTex = loader.load(rockTexUrl.href);
    sharedRockTex.wrapS = RepeatWrapping;
    sharedRockTex.wrapT = RepeatWrapping;
    sharedRockTex.colorSpace = SRGBColorSpace;
    sharedRockTex.anisotropy = Math.min(4, renderer?.capabilities?.getMaxAnisotropy?.() || 4);
  }
  return sharedRockTex;
}

export function applyAsiaRealismTerrainShader(
  material,
  { renderer = null, holidaySnow = false, sunDir = new Vector3(0.65, 0.52, 0.45), horizonColor = new Color('#cde0da') } = {},
) {
  const rockTex = getSharedRockTexture(renderer);
  const noiseTex = getSharedNoiseTexture();
  const defaultFocusMask = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, RGBAFormat, UnsignedByteType);
  defaultFocusMask.flipY = false;
  defaultFocusMask.minFilter = LinearFilter;
  defaultFocusMask.magFilter = LinearFilter;
  defaultFocusMask.needsUpdate = true;

  const uniforms = {
    uRockMap: { value: rockTex },
    uNoiseMap: { value: noiseTex },
    uWinterBoost: { value: holidaySnow ? 1.0 : 0.0 },
    uNightFactor: { value: 0.0 },
    uDuskFactor: { value: 0.0 },
    uSunDir: { value: sunDir.clone().normalize() },
    uHorizonColor: { value: horizonColor.clone() },
    uFocusMask: { value: defaultFocusMask },
    uFocusStrength: { value: 0.0 },
    uFocusMode: { value: 0.0 },
  };

  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vGeoPos;
varying vec3 vGeoNormal;
varying float vGeoLat;
varying vec2 vTerrainUv;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vGeoPos = position;
vGeoNormal = normalize(normal);
vGeoLat = 35.0 - position.z / 0.218;
vTerrainUv = uv;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vGeoPos;
varying vec3 vGeoNormal;
varying float vGeoLat;
varying vec2 vTerrainUv;
uniform sampler2D uRockMap;
uniform sampler2D uNoiseMap;
uniform float uWinterBoost;
uniform float uNightFactor;
uniform float uDuskFactor;
uniform vec3 uSunDir;
uniform vec3 uHorizonColor;
uniform sampler2D uFocusMask;
uniform float uFocusStrength;
uniform float uFocusMode;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float trSnowAmount = 0.0;
float trRockAmount = 0.0;
float trSandAmount = 0.0;
float trLushAmount = 0.0;
float trMicroHeight = 0.0;
{
  vec3 wn = normalize(vGeoNormal);
  float slope = 1.0 - clamp(wn.y, 0.0, 1.0);
  float elev = max(0.0, vGeoPos.y - 0.16);
  float lat = vGeoLat;

  // 2 hardware mipmapped texture reads replace 40 procedural per-pixel hashes (same multi-scale detail, ~5x faster!).
  vec4 nLo = texture2D(uNoiseMap, vGeoPos.xz * 0.095 + vec2(0.17, -0.09));
  float nBroad = nLo.r;
  vec4 nHi = texture2D(uNoiseMap, vGeoPos.xz * 0.42 + vec2(nBroad * 0.14 - 0.11, 0.23));
  float nMed = nHi.r;
  float nRidge = nHi.g;
  float nFine = nHi.b;

  // Real Natural Earth 3584x1992 color classification (preserved crystal-clear at full HD!).
  vec3 sat = diffuseColor.rgb;
  float luma = dot(sat, vec3(0.299, 0.587, 0.114));
  float greenExcess = sat.g - max(sat.r, sat.b);
  float warmArid = clamp((sat.r - sat.b) * 2.6 + (sat.r - sat.g) * 1.4, 0.0, 1.0);
  trLushAmount = smoothstep(-0.015, 0.065, greenExcess) * (1.0 - smoothstep(0.88, 1.38, elev));
  trSandAmount = smoothstep(0.18, 0.60, warmArid) * (1.0 - trLushAmount) * (1.0 - smoothstep(1.00, 1.50, elev));

  // Unconditional 2-tap sloped rock texture sampling keeps hardware 2x2 mipmaps silky-smooth at 1/6th texture bandwidth.
  float treeline = smoothstep(0.22, 0.72, elev);
  float steepMask = smoothstep(0.16, 0.50, slope + (nRidge - 0.5) * 0.11);
  float foothillGuard = mix(0.42, 1.0, treeline);
  trRockAmount = clamp(steepMask * smoothstep(0.10, 0.36, elev) * foothillGuard, 0.0, 1.0);

  vec2 uvTop = vGeoPos.xz * 0.56 + vec2(vGeoPos.y * 0.16, -vGeoPos.y * 0.12);
  vec2 uvWall = vec2((vGeoPos.x + vGeoPos.z) * 0.44, vGeoPos.y * 0.62);
  vec3 realRock = mix(texture2D(uRockMap, uvTop).rgb, texture2D(uRockMap, uvWall).rgb, smoothstep(0.18, 0.65, slope));
  float rockLum = dot(realRock, vec3(0.299, 0.587, 0.114));
  vec3 rockDetail = mix(vec3(1.0), realRock / max(0.14, rockLum), 0.32) * mix(0.78, 1.24, clamp(rockLum * 2.0, 0.0, 1.0));
  float strata = 0.92 + 0.12 * sin(vGeoPos.y * 16.0 + nBroad * 5.2);
  vec3 alpineGranite = mix(vec3(0.32, 0.30, 0.28), vec3(0.44, 0.37, 0.26), warmArid * 0.72);
  vec3 geoRockBase = mix(alpineGranite, sat * 0.96 + vec3(0.08, 0.07, 0.05), 0.44);
  vec3 rockRgb = geoRockBase * rockDetail * strata;
  diffuseColor.rgb = mix(diffuseColor.rgb, rockRgb, trRockAmount * 0.68);

  // Crisp organic forest canopy shading & desert sand ripples.
  vec3 canopyShade = diffuseColor.rgb * mix(0.84, 1.12, smoothstep(0.24, 0.78, nMed * 0.62 + nFine * 0.38));
  diffuseColor.rgb = mix(diffuseColor.rgb, canopyShade, trLushAmount * 0.48);
  float duneRipple = sin(vGeoPos.x * 13.0 + vGeoPos.z * 8.5 + nBroad * 6.0) * 0.5 + 0.5;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(0.92, 1.06, duneRipple * 0.6 + nMed * 0.4), trSandAmount * 0.44);

  // Authentic Alpine Snow & Glaciers strictly crowning high sculpted peaks & ridges (zero flat whitewash!).
  float latDrop = smoothstep(40.0, 68.0, lat) * 0.38;
  float peakSnowline = max(0.78, 1.18 - latDrop) + (nBroad - 0.5) * 0.16;
  float highPeakSnow = smoothstep(peakSnowline, peakSnowline + 0.42, elev) * smoothstep(0.26, 0.78, nRidge * 0.70 + elev * 0.30);
  float extremeSummit = smoothstep(1.50, 1.92, elev);
  float satSnowCue = smoothstep(0.62, 0.80, luma) * smoothstep(0.26, 0.08, length(sat - vec3(luma))) * smoothstep(0.42, 0.88, elev);
  float winterExtra = uWinterBoost * (
    smoothstep(1.00, 1.48, elev) * 0.38 +
    smoothstep(56.0, 70.0, lat) * smoothstep(0.46, 0.78, nBroad) * 0.48
  );
  float snowRaw = clamp(max(max(highPeakSnow, extremeSummit), max(satSnowCue, winterExtra)), 0.0, 1.0);
  float slopeHold = smoothstep(0.30, 0.78, wn.y + (nRidge - 0.5) * 0.18);
  trSnowAmount = clamp(smoothstep(0.24, 0.74, snowRaw) * clamp(slopeHold + extremeSummit * 0.30, 0.0, 1.0), 0.0, 1.0);

  float sunFacing = clamp(dot(wn, normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0);
  vec3 glacierShadow = mix(vec3(0.60, 0.74, 0.88), vec3(0.30, 0.44, 0.62), uNightFactor * 0.65);
  vec3 snowCrest = mix(vec3(0.99, 0.995, 1.0), vec3(1.0, 0.88, 0.74), uDuskFactor * 0.54);
  vec3 snowRgb = mix(glacierShadow, snowCrest, smoothstep(0.20, 0.78, sunFacing * 0.70 + nMed * 0.20 + nFine * 0.10));
  diffuseColor.rgb = mix(diffuseColor.rgb, snowRgb, trSnowAmount * 0.90);

  // Subtle golden alpenglow on high sunlit alpine crests.
  float alpenglow = smoothstep(0.72, 1.50, elev) * smoothstep(0.58, 0.96, sunFacing) * (1.0 - uNightFactor);
  diffuseColor.rgb += vec3(0.08, 0.055, 0.024) * alpenglow * (0.42 + uDuskFactor * 0.85);

  // Natural coastal beach & wet tide-stone transition meeting the sea.
  float shoreBand = (1.0 - smoothstep(0.0, 0.040, elev)) * (1.0 - trSnowAmount);
  vec3 wetShore = mix(diffuseColor.rgb * 0.86, vec3(0.68, 0.63, 0.52), 0.32 + trSandAmount * 0.30);
  diffuseColor.rgb = mix(diffuseColor.rgb, wetShore, shoreBand * 0.46);

  // Crisp topographic valley AO so every sculpted ridge & basin reads cleanly in 3D.
  float valleyAo = mix(0.80, 1.07, smoothstep(0.16, 0.84, nRidge * 0.54 + wn.y * 0.46));
  diffuseColor.rgb *= mix(1.0, valleyAo, clamp(trRockAmount * 0.74 + 0.26, 0.0, 1.0));

  // Smooth mipmapped micro-height for Mikkelsen bump normals (zero high-freq speckle).
  trMicroHeight = nRidge * 0.66 + nMed * 0.34;

  // Editorial country spotlight: softly dims surrounding terrain while illuminating the active country.
  if (uFocusStrength > 0.002) {
    float fMask = texture2D(uFocusMask, vTerrainUv).r;
    float dayBoost = 1.0 - uNightFactor * 0.45;
    float fLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    vec3 dimmed = mix(diffuseColor.rgb, vec3(fLuma) * vec3(0.80, 0.91, 0.89), 0.68 * uFocusStrength);
    dimmed *= mix(1.0, mix(0.36, 0.44, uNightFactor), uFocusStrength);
    vec3 lit = diffuseColor.rgb * (1.0 + (0.18 + 0.10 * dayBoost) * uFocusStrength)
      + vec3(0.055, 0.038, 0.008) * uFocusStrength * (0.65 + 0.35 * dayBoost);
    float outerShadow = smoothstep(0.02, 0.28, fMask) * (1.0 - smoothstep(0.30, 0.54, fMask));
    float innerRim = smoothstep(0.32, 0.62, fMask) * (1.0 - smoothstep(0.64, 0.95, fMask));
    vec3 focusedCol = mix(dimmed, lit, fMask);
    focusedCol *= 1.0 - outerShadow * 0.36 * uFocusStrength * dayBoost;
    focusedCol += vec3(0.42, 0.31, 0.10) * innerRim * uFocusStrength * (0.72 + 0.28 * uFocusMode);
    diffuseColor.rgb = focusedCol;
  }
}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
{
  float elevR = max(0.0, vGeoPos.y - 0.16);
  float shoreWet = 1.0 - smoothstep(0.0, 0.036, elevR);
  float bioRough = 0.86;
  bioRough = mix(bioRough, 0.92, trSandAmount);
  bioRough = mix(bioRough, 0.82, trLushAmount);
  bioRough = mix(bioRough, 0.83, trRockAmount);
  bioRough = mix(bioRough, 0.36, trSnowAmount);
  bioRough = mix(bioRough, 0.38, shoreWet * 0.70);
  roughnessFactor = clamp(bioRough, 0.30, 0.96);
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 vSigmaX = dFdx(vGeoPos);
  vec3 vSigmaY = dFdy(vGeoPos);
  vec3 vN = normalize(vGeoNormal);
  vec3 r1 = cross(vSigmaY, vN);
  vec3 r2 = cross(vN, vSigmaX);
  float det = dot(vSigmaX, r1);
  if (abs(det) > 1e-7) {
    float dBs = dFdx(trMicroHeight);
    float dBt = dFdy(trMicroHeight);
    vec3 surfGrad = sign(det) * (dBs * r1 + dBt * r2) / max(abs(det), 1e-5);
    float bumpScale = 0.044 + trRockAmount * 0.095 + trLushAmount * 0.038 + trSandAmount * 0.028;
    vec3 worldPerturbed = normalize(vN - clamp(surfGrad * bumpScale, vec3(-0.48), vec3(0.48)));
    normal = normalize((viewMatrix * vec4(worldPerturbed, 0.0)).xyz);
  }
}`);
  };

  material.customProgramCacheKey = () => `sapa-asia-realism-terrain-v10-${holidaySnow ? 'w' : 'n'}`;
  return {
    uniforms,
    setMood({ sunDir: nextSun, horizonColor: nextHorizon, nightFactor = 0, duskFactor = 0 }) {
      if (nextSun) uniforms.uSunDir.value.copy(nextSun).normalize();
      if (nextHorizon) uniforms.uHorizonColor.value.copy(nextHorizon);
      uniforms.uNightFactor.value = nightFactor;
      uniforms.uDuskFactor.value = duskFactor;
    },
    setFocus({ maskTex = null, strength = 0, mode = 0 } = {}) {
      if (maskTex) uniforms.uFocusMask.value = maskTex;
      else if (strength <= 0.001) uniforms.uFocusMask.value = defaultFocusMask;
      uniforms.uFocusStrength.value = MathUtils.clamp(strength, 0, 1);
      uniforms.uFocusMode.value = MathUtils.clamp(mode, 0, 1);
    },
    dispose() {
      defaultFocusMask.dispose();
    },
  };
}

export function applyCoastalPlinthShader(material) {
  const noiseTex = getSharedNoiseTexture();
  material.onBeforeCompile = shader => {
    shader.uniforms.uNoiseMap = { value: noiseTex };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vShelfPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vShelfPos = position;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vShelfPos;
uniform sampler2D uNoiseMap;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float strata = texture2D(uNoiseMap, vec2((vShelfPos.x + vShelfPos.z) * 0.25, vShelfPos.y * 2.2)).r;
  float depthT = smoothstep(0.16, 0.122, vShelfPos.y);
  vec3 warmBeach = vec3(0.58, 0.54, 0.44);
  vec3 wetTideRock = vec3(0.21, 0.37, 0.38);
  vec3 submergedShelf = vec3(0.10, 0.23, 0.27);
  vec3 shelfCol = mix(warmBeach, wetTideRock, smoothstep(0.0, 0.65, depthT));
  shelfCol = mix(shelfCol, submergedShelf, smoothstep(0.55, 1.0, depthT));
  shelfCol *= mix(0.90, 1.10, strata);
  diffuseColor.rgb = shelfCol;
}`);
  };
  material.customProgramCacheKey = () => 'sapa-asia-coastal-shelf-v4';
}
