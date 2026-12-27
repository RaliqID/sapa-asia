import * as THREE from '../vendor/three.module.js';
import { disposeObject3D, loadAnimatedGlbCharacter, spawnGlbProp, spawnWorldGlbScene } from './mg-assets.mjs';
import {
  createGpuSnowPoints,
  createInstancedClouds,
  mergeStaticWorldByIslandAndMaterial,
  setTextureAnisotropyByPreset,
  snapShadowCameraToTexels,
  warmUpSceneGpu,
} from './mg-perf-utils.mjs';
import {
  CATAPULT_SPOTS,
  EXTRA_ARTIFACT_COORDS,
  OUTER_NPC_SPECS,
  createCatapults,
  createExtraToyboxes,
  createFestivalFireworks,
  createLivingFauna,
  createMuseumExhibits,
  createOceanBoundaryRing,
  createSittableSeats,
  createSparkGlideRun,
} from './mg-world-extras.mjs';

const PLAYER_RADIUS = 0.52;
export const WORLD_SPAN = 840;
export const WORLD_HALF = 420;
export const OCEAN_BOUNDARY_RADIUS = 372;

// 100% redesigned 2x-scale (840x840) asymmetric crescent archipelago
export const ISLANDS = [
  { id: 'main', name: 'Kota Festival Nusantara', region: 'Pusat Festival', x: 0, z: 32, rx: 132, rz: 108, baseH: 1.75 },
  { id: 'east-isle', name: 'Tanjung Sakura & Teh', region: 'Asia Timur', x: 204, z: -86, rx: 78, rz: 70, baseH: 1.85 },
  { id: 'north-isle', name: 'Dataran Tinggi Kincir & Langit', region: 'Asia Tengah', x: -102, z: -186, rx: 80, rz: 66, baseH: 2.0 },
  { id: 'west-isle', name: 'Pulau Observatorium & Rempah', region: 'Asia Barat', x: -224, z: 36, rx: 74, rz: 74, baseH: 1.85 },
  { id: 'south-isle', name: 'Pulau Dermaga Jalur Sutra', region: 'Asia Selatan', x: 164, z: 186, rx: 74, rz: 66, baseH: 1.65 },
];

// ALL 6 enlarged houses across the archipelago are 100% walk-in accessible!
export const GRAND_HALLS = [
  {
    id: 'grand-hall',
    name: 'Balai Agung Sapa Asia',
    islandId: 'main',
    x: 0,
    z: -18,
    width: 28,
    depth: 22,
    doorWidth: 5.4,
    floorH: 2.45,
    roofColor: 0x214a3e,
    carpetColor: 0x9d2b24,
    interactKind: 'daily-board',
    interactLabel: 'Museum Artefak & Papan Misi Balai Agung',
  },
  {
    id: 'culinary-house',
    name: 'Rumah Jamuan & Dapur Asia',
    islandId: 'main',
    x: 56,
    z: 42,
    width: 22,
    depth: 18,
    doorWidth: 4.8,
    floorH: 2.35,
    roofColor: 0x9b3b24,
    carpetColor: 0xc27b2b,
    interactKind: 'kitchen',
    interactLabel: 'Meja Jamuan 12 Sajian Asia',
  },
  {
    id: 'sakura-house',
    name: 'Rumah Teh Sakura Agung',
    islandId: 'east-isle',
    x: 208,
    z: -96,
    width: 24,
    depth: 18,
    doorWidth: 4.8,
    floorH: 2.4,
    roofColor: 0x8d2d3a,
    carpetColor: 0x2b6e56,
    interactKind: 'tea',
    interactLabel: 'Upacara Teh & Aksara Rumah Sakura',
  },
  {
    id: 'windmill-house',
    name: 'Balai Kincir & Langit Utara',
    islandId: 'north-isle',
    x: -104,
    z: -194,
    width: 22,
    depth: 18,
    doorWidth: 4.8,
    floorH: 2.6,
    roofColor: 0x2f5370,
    carpetColor: 0x8e5926,
    withWindmill: true,
    interactKind: 'spark-guide',
    interactLabel: 'Papan Jalur Spark & Katapel Utara',
  },
  {
    id: 'observatory-house',
    name: 'Rumah Astronom & Arsip Peta',
    islandId: 'west-isle',
    x: -226,
    z: 22,
    width: 22,
    depth: 18,
    doorWidth: 4.8,
    floorH: 2.5,
    roofColor: 0x24486b,
    carpetColor: 0x2a665a,
    withDome: true,
    interactKind: 'telescope',
    interactLabel: 'Arsip Peta & Teleskop 5 Kawasan',
  },
  {
    id: 'harbor-house',
    name: 'Rumah Nakhoda Jalur Sutra',
    islandId: 'south-isle',
    x: 166,
    z: 180,
    width: 22,
    depth: 18,
    doorWidth: 4.8,
    floorH: 2.25,
    roofColor: 0x734124,
    carpetColor: 0x1e5c6b,
    interactKind: 'courier',
    interactLabel: 'Meja Pelayaran & Misi Kurir',
  },
];

const TERRAIN_HILLS = [
  // Kota Festival scenic perimeter ridges (central plaza & house plateaus stay level)
  { x: -74, z: -26, h: 9.2, r: 36 },
  { x: 78, z: -18, h: 8.4, r: 34 },
  { x: -86, z: 74, h: 6.4, r: 32 },
  { x: 0, z: 102, h: 4.6, r: 30 },
  // Tanjung Sakura Northeast peaks
  { x: 244, z: -118, h: 9.8, r: 30 },
  { x: 248, z: -56, h: 6.6, r: 28 },
  // North Windmill dramatic highlands
  { x: -146, z: -214, h: 11.4, r: 32 },
  { x: -58, z: -216, h: 8.8, r: 30 },
  // West Observatory cliffs
  { x: -262, z: 10, h: 10.6, r: 30 },
  { x: -252, z: 78, h: 7.2, r: 28 },
  // Southeast Harbor headlands
  { x: 204, z: 212, h: 7.4, r: 28 },
  { x: 132, z: 220, h: 5.2, r: 26 },
];

export const BRIDGES = [
  { id: 'bridge-ne', name: 'Jembatan Tanjung Sakura', x1: 96, z1: -18, x2: 148, z2: -52, halfW: 3.1, arch: 2.1 },
  { id: 'bridge-nw', name: 'Jembatan Bukit Kincir', x1: -44, z1: -58, x2: -78, z2: -136, halfW: 3.1, arch: 2.4 },
  { id: 'bridge-w', name: 'Jembatan Observatorium Barat', x1: -114, z1: 34, x2: -164, z2: 36, halfW: 3.1, arch: 1.9 },
  { id: 'bridge-se', name: 'Jembatan Jalur Sutra', x1: 78, z1: 104, x2: 122, z2: 146, halfW: 3.1, arch: 2.0 },
];

export const PATH_SEGMENTS = [
  // Main plaza avenues connecting all 4 bridges and 2 central houses
  [0, 32, 0, -18, 4.0],
  [0, 32, 96, -18, 3.4],
  [0, 32, -44, -58, 3.4],
  [0, 32, -114, 34, 3.4],
  [0, 32, 78, 104, 3.4],
  [0, 32, 56, 42, 3.2],
  [0, 32, -44, 24, 3.0],
  [0, 32, 34, 22, 3.0],
  // Outer island internal roads to houses, catapults & landmarks
  [148, -52, 208, -96, 3.2],
  [184, -76, 170, -116, 2.8],
  [-78, -136, -104, -194, 3.2],
  [-78, -136, -68, -146, 2.8],
  [-164, 36, -226, 22, 3.2],
  [-194, 32, -182, 66, 2.8],
  [122, 146, 166, 180, 3.2],
];

const SUN_DIR = {
  pagi: { x: 0.40, y: 0.42, z: 0.81 },
  senja: { x: -0.55, y: 0.20, z: 0.81 },
  malam: { x: 0.30, y: 0.55, z: 0.78 },
};

export const BERAWAN_SKY_PRESETS = {
  pagi: {
    zenith: 0x8fb4cf, mid: 0xc3d9e4, horizon: 0xeef3ef,
    cloudDark: 0xc9d7dd, cloudLight: 0xffffff,
    fog: 0xe6efec, sun: 0xfff4de, sunInt: 2.0,
    hemiSky: 0xf2f7f4, hemiGnd: 0x9bb3a6, hemiInt: 1.5, fillInt: 0.75,
    water: 0x2a6f8f, waterShallow: 0x63b6bd, waterMid: 0x2a6f8f, waterDeep: 0x123a55,
    cloud: 0xeef4f4, cloudEmissive: 0xc5d6da, night: 0,
    cloudForeground: 0xffffff, cloudForegroundEmissive: 0xdbe7ea,
    cloudBackground: 0xcfe2e8, cloudBackgroundEmissive: 0xa9c9d6,
    cloudFgOpacity: 1.0, cloudBgOpacity: 0.9, skyCloudOpacity: 0.62,
    sunDiscColor: 0xfff6e2, sunDiscStrength: 0.35, sunGlow: 0.35,
    sunDir: SUN_DIR.pagi, starOpacity: 0,
  },
  senja: {
    zenith: 0x6f6f92, mid: 0xb08a9c, horizon: 0xf0b489,
    cloudDark: 0xb894a4, cloudLight: 0xffe0c4,
    fog: 0xe3b9a4, sun: 0xffd2a1, sunInt: 2.0,
    hemiSky: 0xf5d5c4, hemiGnd: 0x7a6a6a, hemiInt: 1.25, fillInt: 0.65,
    water: 0x2a5878, waterShallow: 0x6f9aa4, waterMid: 0x2a5878, waterDeep: 0x162c46,
    cloud: 0xf0c9b8, cloudEmissive: 0xb98e8a, night: 0.25,
    cloudForeground: 0xffe4d2, cloudForegroundEmissive: 0xd6a89a,
    cloudBackground: 0xe6b9b0, cloudBackgroundEmissive: 0xb78690,
    cloudFgOpacity: 1.0, cloudBgOpacity: 0.9, skyCloudOpacity: 0.64,
    sunDiscColor: 0xffe0b8, sunDiscStrength: 0.7, sunGlow: 0.8,
    sunDir: SUN_DIR.senja, starOpacity: 0,
  },
  malam: {
    zenith: 0x0e1b30, mid: 0x172b44, horizon: 0x243a52,
    cloudDark: 0x1a2a3e, cloudLight: 0x4f6784,
    fog: 0x1c2d42, sun: 0xbfd6f5, sunInt: 1.35,
    hemiSky: 0x5c7ea3, hemiGnd: 0x22343c, hemiInt: 1.1, fillInt: 0.55,
    water: 0x0f2c48, waterShallow: 0x1f5169, waterMid: 0x0f3252, waterDeep: 0x07182c,
    cloud: 0x35506e, cloudEmissive: 0x223a54, night: 1,
    cloudForeground: 0x35506e, cloudForegroundEmissive: 0x223a54,
    cloudBackground: 0x22384f, cloudBackgroundEmissive: 0x16283c,
    cloudFgOpacity: 0.92, cloudBgOpacity: 0.85, skyCloudOpacity: 0.6,
    sunDiscColor: 0xe6efff, sunDiscStrength: 0.9, sunGlow: 0.35,
    sunDir: SUN_DIR.malam, starOpacity: 1,
  },
};

export const CERAH_SKY_PRESETS = {
  pagi: {
    zenith: 0x3f8fd0, mid: 0x8cc4e8, horizon: 0xe6f4f7,
    cloudDark: 0xcfe5f2, cloudLight: 0xffffff,
    fog: 0xdceff5, sun: 0xfff4d6, sunInt: 2.2,
    hemiSky: 0xe0f2ff, hemiGnd: 0x7d9a78, hemiInt: 1.45, fillInt: 0.72,
    water: 0x1e8fbd, waterShallow: 0x58d4d0, waterMid: 0x1e8fbd, waterDeep: 0x0c4f7d,
    cloud: 0xffffff, cloudEmissive: 0xd9eaf2, night: 0,
    cloudForeground: 0xffffff, cloudForegroundEmissive: 0xeaf3f8,
    cloudBackground: 0xd9eaf2, cloudBackgroundEmissive: 0xa9c9d6,
    cloudFgOpacity: 0.08, cloudBgOpacity: 0.42, skyCloudOpacity: 0.42,
    sunDiscColor: 0xfff8e6, sunDiscStrength: 1.0, sunGlow: 0.9,
    sunDir: SUN_DIR.pagi, starOpacity: 0,
  },
  senja: {
    zenith: 0x35406e, mid: 0xb06a78, horizon: 0xf7b277,
    cloudDark: 0xd99c8c, cloudLight: 0xffe1bd,
    fog: 0xe6a98c, sun: 0xffb56b, sunInt: 2.35,
    hemiSky: 0xffd2ad, hemiGnd: 0x6a564c, hemiInt: 1.15, fillInt: 0.6,
    water: 0x285a7f, waterShallow: 0x6aa9b0, waterMid: 0x285a7f, waterDeep: 0x132f50,
    cloud: 0xffe0c2, cloudEmissive: 0xd19a84, night: 0.3,
    cloudForeground: 0xfff0dc, cloudForegroundEmissive: 0xe6bfa4,
    cloudBackground: 0xecc0a8, cloudBackgroundEmissive: 0xbd8f83,
    cloudFgOpacity: 0.1, cloudBgOpacity: 0.45, skyCloudOpacity: 0.38,
    sunDiscColor: 0xffd28f, sunDiscStrength: 1.0, sunGlow: 1.0,
    sunDir: SUN_DIR.senja, starOpacity: 0.15,
  },
  malam: {
    zenith: 0x060c1a, mid: 0x10203a, horizon: 0x1e3857,
    cloudDark: 0x0b1526, cloudLight: 0x2c4a6b,
    fog: 0x13263d, sun: 0xb2d2ff, sunInt: 1.4,
    hemiSky: 0x4c7199, hemiGnd: 0x17292e, hemiInt: 1.0, fillInt: 0.5,
    water: 0x0d2b4a, waterShallow: 0x1e5570, waterMid: 0x0f3254, waterDeep: 0x051529,
    cloud: 0x243b54, cloudEmissive: 0x122236, night: 1,
    cloudForeground: 0x2c4460, cloudForegroundEmissive: 0x1b3048,
    cloudBackground: 0x223a52, cloudBackgroundEmissive: 0x14263a,
    cloudFgOpacity: 0.08, cloudBgOpacity: 0.4, skyCloudOpacity: 0.35,
    sunDiscColor: 0xe8f1ff, sunDiscStrength: 0.95, sunGlow: 0.45,
    sunDir: SUN_DIR.malam, starOpacity: 1,
  },
};

export function resolveSkyTarget(weatherMode = 'berawan', skyMood = 'pagi') {
  const bank = weatherMode === 'cerah' ? CERAH_SKY_PRESETS : BERAWAN_SKY_PRESETS;
  const mood = Object.hasOwn(bank, skyMood) ? skyMood : 'pagi';
  return { ...bank[mood], night: bank[mood].night };
}

export function shouldSpawnAmbientLantern(skyMood, lanternCount, timerSeconds) {
  return skyMood === 'malam' && lanternCount < 18 && timerSeconds > 2.8;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

function samplePathFactor(x, z) {
  const plazaDist = Math.hypot(x, z - 32);
  let f = 1 - smoothstep(13.0, 17.5, plazaDist);
  for (const [ax, az, bx, bz, halfW] of PATH_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    const w = 1 - smoothstep(halfW - 0.8, halfW + 1.4, d);
    if (w > f) f = w;
  }
  return f;
}

export function isInsideGrandHall(x, z) {
  for (const hall of GRAND_HALLS) {
    if (
      Math.abs(x - hall.x) <= hall.width * 0.5 - 0.35
      && Math.abs(z - hall.z) <= hall.depth * 0.5 - 0.35
    ) {
      return hall;
    }
  }
  return null;
}

export function sampleTerrainHeight(x, z) {
  let maxMask = 0;
  let baseLand = 1.75;
  for (const isl of ISLANDS) {
    const warp = Math.sin(x * 0.028 + isl.z * 0.015) * 0.05 + Math.cos(z * 0.028 - isl.x * 0.015) * 0.05;
    const r = Math.hypot((x - isl.x) / isl.rx, (z - isl.z) / isl.rz) + warp;
    const mask = 1 - smoothstep(0.68, 1.08, r);
    if (mask > maxMask) {
      maxMask = mask;
      baseLand = isl.baseH;
    }
  }
  if (maxMask <= 0.001) return -2.6;

  let h = -2.6 + (baseLand + 2.6) * maxMask;

  const interior = smoothstep(0.32, 0.84, maxMask);
  if (interior > 0.001) {
    let hillBoost = 0;
    for (const hill of TERRAIN_HILLS) {
      const d = Math.hypot(x - hill.x, z - hill.z);
      if (d < hill.r) {
        const w = 1 - smoothstep(0, hill.r, d);
        hillBoost += hill.h * (w * w * 0.55 + w * 0.45);
      }
    }
    const plazaFlat = smoothstep(16.0, 28.0, Math.hypot(x, z - 32));
    const roadTame = 1 - samplePathFactor(x, z) * 0.48;
    const micro = (
      Math.sin(x * 0.04) * Math.cos(z * 0.04) * 0.42
      + Math.sin((x + z) * 0.07) * 0.20
    ) * plazaFlat;
    h += (hillBoost * roadTame + micro) * interior;
  }

  // Smoothly level flat plateaus underneath ALL 6 enlarged walk-in houses
  for (const hall of GRAND_HALLS) {
    const padX = Math.max(0, Math.abs(x - hall.x) - hall.width * 0.58);
    const padZ = Math.max(0, Math.abs(z - hall.z) - hall.depth * 0.58);
    const distOutside = Math.hypot(padX, padZ);
    const flatBlend = 1 - smoothstep(0, 11.5, distOutside);
    if (flatBlend > 0.001) {
      h = h + (hall.floorH - h) * flatBlend;
    }
  }
  // Level small launch pads beneath the 3 catapults
  for (const cat of CATAPULT_SPOTS) {
    const d = Math.hypot(x - cat.x, z - cat.z);
    if (d < 12) {
      const b = 1 - smoothstep(4, 12, d);
      h = h + (2.4 - h) * b;
    }
  }
  return h;
}

function getBridgeEndpoints(br) {
  const yA = Math.max(1.5, sampleTerrainHeight(br.x1, br.z1));
  const yB = Math.max(1.5, sampleTerrainHeight(br.x2, br.z2));
  return { yA, yB };
}

function sampleBridgeSurface(br, x, z) {
  const dx = br.x2 - br.x1;
  const dz = br.z2 - br.z1;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return null;
  const ux = dx / len;
  const uz = dz / len;
  const rx = x - br.x1;
  const rz = z - br.z1;
  const along = rx * ux + rz * uz;
  if (along < -0.5 || along > len + 0.5) return null;
  const perp = Math.abs(-rx * uz + rz * ux);
  if (perp > br.halfW) return null;
  const t = Math.max(0, Math.min(1, along / len));
  const { yA, yB } = getBridgeEndpoints(br);
  const h = yA + (yB - yA) * t + Math.sin(t * Math.PI) * br.arch + 0.1;
  return { height: h, name: br.name || 'Jembatan Festival' };
}

function resolveZoneName(x, z) {
  const inside = isInsideGrandHall(x, z);
  if (inside) return `Di Dalam ${inside.name}`;
  let best = null;
  let bestR = Infinity;
  for (const isl of ISLANDS) {
    const r = Math.hypot((x - isl.x) / isl.rx, (z - isl.z) / isl.rz);
    if (r < bestR) {
      bestR = r;
      best = isl;
    }
  }
  if (best && bestR <= 1.12) return best.name;
  return 'Perairan Teluk Festival';
}

export function sampleIslandGround(x, z) {
  // Elevated polished interior floorboards inside all 6 enlarged walk-in houses
  for (const hall of GRAND_HALLS) {
    if (
      Math.abs(x - hall.x) <= hall.width * 0.5 + 0.5
      && Math.abs(z - hall.z) <= hall.depth * 0.5 + 2.4
    ) {
      const insideRoom = Math.abs(x - hall.x) <= hall.width * 0.5 && Math.abs(z - hall.z) <= hall.depth * 0.5;
      const onPorch = Math.abs(x - hall.x) <= hall.doorWidth * 0.78 && z >= hall.z + hall.depth * 0.5 && z <= hall.z + hall.depth * 0.5 + 2.4;
      if (insideRoom) {
        return { walkable: true, height: hall.floorH + 0.14, zone: { id: hall.id, name: `Di Dalam ${hall.name}` } };
      }
      if (onPorch) {
        const t = 1 - Math.max(0, Math.min(1, (z - (hall.z + hall.depth * 0.5)) / 2.4));
        return { walkable: true, height: hall.floorH + t * 0.14, zone: { id: hall.id, name: `Serambi ${hall.name}` } };
      }
    }
  }

  for (const br of BRIDGES) {
    const hit = sampleBridgeSurface(br, x, z);
    if (hit) {
      return { walkable: true, height: hit.height, zone: { id: br.id, name: hit.name } };
    }
  }

  // Southeast Harbor Wooden Pier extending toward Phinisi Ship
  if (x >= 122.0 && x <= 146.0 && z >= 196.0 && z <= 204.0) {
    return { walkable: true, height: 1.68, zone: { id: 'pier', name: 'Dermaga Kapal Phinisi' } };
  }

  const h = sampleTerrainHeight(x, z);
  if (h >= 0.12) {
    return { walkable: true, height: h, zone: { id: 'terrain', name: resolveZoneName(x, z) } };
  }
  return { walkable: false, height: h, zone: { id: 'ocean', name: 'Perairan Teluk Festival' } };
}

const OVERCAST_SKY_VERT = /* glsl */`
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const OVERCAST_SKY_FRAG = /* glsl */`
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uCloudDark;
  uniform vec3 uCloudLight;
  uniform float uCloudOpacity;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uSunDisc;
  uniform float uSunStrength;
  uniform float uSunGlow;
  varying vec3 vDir;

  float sHash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
  }

  float sNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x),
      mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float sFbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * sNoise(p);
      p = p * 2.05 + vec2(13.7, 29.3);
      a *= 0.48;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float ny = clamp((d.y + 0.10) / 1.10, 0.0, 1.0);
    vec3 baseSky = ny < 0.34
      ? mix(uHorizon, uMid, ny / 0.34)
      : mix(uMid, uZenith, (ny - 0.34) / 0.66);

    vec3 sunDir = normalize(uSunDir);
    float sd = max(dot(d, sunDir), 0.0);
    float halo = pow(sd, 8.0) * uSunGlow;
    float disc = smoothstep(cos(uSunDisc), cos(uSunDisc * 0.72), sd);
    baseSky += uSunColor * halo * 0.45;

    if (d.y > -0.04) {
      vec2 proj = d.xz / (max(d.y, 0.06) + 0.15);
      vec2 drift = vec2(uTime * 0.016, uTime * 0.009);
      float c1 = sFbm(proj * 1.15 + drift);
      float c2 = sFbm(proj * 2.35 - drift * 1.35 + vec2(4.2, 7.1));
      float cloudCover = smoothstep(0.05, 0.46, c1 * 0.64 + c2 * 0.50);
      float billow = smoothstep(0.28, 0.84, c1 * 0.55 + c2 * 0.55);
      vec3 cloudCol = mix(uCloudDark, uCloudLight, smoothstep(0.22, 0.82, c2 * 0.72 + (1.0 - ny) * 0.32));
      cloudCol = mix(cloudCol, uCloudDark * 0.8, billow * 0.5);
      float horizonFade = smoothstep(-0.02, 0.05, d.y);
      baseSky = mix(baseSky, cloudCol, clamp(cloudCover * uCloudOpacity * horizonFade, 0.0, 0.97));
    }

    baseSky += uSunColor * disc * uSunStrength;
    gl_FragColor = vec4(baseSky, 1.0);
  }
`;

function createSkyDomeAndStars(scene, preset) {
  const radius = 920;
  const skyGeo = new THREE.SphereGeometry(radius, 36, 22);
  const startDir = preset.sunDir || { x: 0.4, y: 0.42, z: 0.81 };
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(preset.zenith) },
    uMid: { value: new THREE.Color(preset.mid) },
    uHorizon: { value: new THREE.Color(preset.horizon) },
    uCloudDark: { value: new THREE.Color(preset.cloudDark || 0xc9d7dd) },
    uCloudLight: { value: new THREE.Color(preset.cloudLight || 0xffffff) },
    uCloudOpacity: { value: preset.skyCloudOpacity ?? 0.6 },
    uSunDir: { value: new THREE.Vector3(startDir.x, startDir.y, startDir.z).normalize() },
    uSunColor: { value: new THREE.Color(preset.sunDiscColor ?? 0xfff6e2) },
    uSunDisc: { value: 0.048 },
    uSunStrength: { value: preset.sunDiscStrength ?? 0.5 },
    uSunGlow: { value: preset.sunGlow ?? 0.5 },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: OVERCAST_SKY_VERT,
    fragmentShader: OVERCAST_SKY_FRAG,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.39996) % (Math.PI * 2);
    const phi = 0.18 + ((i * 37) % 100) / 100 * 1.15;
    const r = 510;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 24;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff5d4, size: 2.5, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  const tmp = new THREE.Color();
  const tmpDir = new THREE.Vector3();
  return {
    update(target, blend, nightFactor, elapsed, targetCloudOpacity = target.skyCloudOpacity ?? 0.6) {
      uniforms.uTime.value = elapsed;
      uniforms.uCloudOpacity.value += (targetCloudOpacity - uniforms.uCloudOpacity.value) * blend;
      tmp.setHex(target.zenith); uniforms.uZenith.value.lerp(tmp, blend);
      tmp.setHex(target.mid); uniforms.uMid.value.lerp(tmp, blend);
      tmp.setHex(target.horizon); uniforms.uHorizon.value.lerp(tmp, blend);
      tmp.setHex(target.cloudDark || 0xc9d7dd); uniforms.uCloudDark.value.lerp(tmp, blend);
      tmp.setHex(target.cloudLight || 0xffffff); uniforms.uCloudLight.value.lerp(tmp, blend);
      tmp.setHex(target.sunDiscColor ?? 0xfff6e2); uniforms.uSunColor.value.lerp(tmp, blend);
      const sDir = target.sunDir || { x: 0.4, y: 0.42, z: 0.81 };
      tmpDir.set(sDir.x, sDir.y, sDir.z).normalize();
      uniforms.uSunDir.value.lerp(tmpDir, blend).normalize();
      uniforms.uSunStrength.value += ((target.sunDiscStrength ?? 0.5) - uniforms.uSunStrength.value) * blend;
      uniforms.uSunGlow.value += ((target.sunGlow ?? 0.5) - uniforms.uSunGlow.value) * blend;
      const starGoal = target.starOpacity ?? Math.max(0, (nightFactor - 0.35) / 0.65);
      starMat.opacity = starGoal * (0.62 + Math.sin(elapsed * 2.2) * 0.18);
      stars.rotation.y = elapsed * 0.005;
    },
  };
}

function buildTerrainHeightMapTexture() {
  const size = 256;
  const span = WORLD_SPAN;
  const half = span * 0.5;
  const data = new Uint8Array(size * size * 4);
  for (let iz = 0; iz < size; iz++) {
    const z = -half + (iz / (size - 1)) * span;
    for (let ix = 0; ix < size; ix++) {
      const x = -half + (ix / (size - 1)) * span;
      const h = sampleTerrainHeight(x, z);
      const norm = Math.max(0, Math.min(1, (h + 3.0) / 10.0));
      const byte = Math.round(norm * 255);
      const idx = (iz * size + ix) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const OCEAN_VERTEX_SHADER = /* glsl */`
  uniform float uTime;
  uniform sampler2D uHeightMap;
  varying vec3 vWorldPos;
  varying float vWaveHeight;
  varying float vFogDepth;

  float sampleTerrainH(vec2 xz) {
    vec2 uv = (xz + 420.0) / 840.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -2.6;
    return texture2D(uHeightMap, uv).r * 10.0 - 3.0;
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float terrainH = sampleTerrainH(wp.xz);
    float depth = max(0.0, wp.y - terrainH);
    float calm = smoothstep(0.0, 1.4, depth);

    float w1 = sin(wp.x * 0.085 + wp.z * 0.042 + uTime * 1.35) * 0.14;
    float w2 = cos(wp.z * 0.078 - wp.x * 0.055 + uTime * 1.05) * 0.11;
    float w3 = sin((wp.x + wp.z) * 0.16 - uTime * 2.15) * 0.05;
    float w4 = cos((wp.x - wp.z) * 0.24 + uTime * 2.6) * 0.025;
    float wave = (w1 + w2 + w3 + w4) * mix(0.22, 1.0, calm);

    wp.y += wave;
    vWorldPos = wp.xyz;
    vWaveHeight = wave;
    vec4 mvPos = viewMatrix * wp;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */`
  uniform float uTime;
  uniform sampler2D uHeightMap;
  uniform vec3 uShallowColor;
  uniform vec3 uMidColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uNight;

  varying vec3 vWorldPos;
  varying float vWaveHeight;
  varying float vFogDepth;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float sampleTerrainH(vec2 xz) {
    vec2 uv = (xz + 420.0) / 840.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -2.6;
    return texture2D(uHeightMap, uv).r * 10.0 - 3.0;
  }

  // Fast analytical 5-wave normal derivatives (crisp liquid ripples at 60 FPS everywhere)
  vec3 computeWaveNormal(vec2 p, float t, float strength) {
    vec2 d = vec2(0.0);
    float a1 = p.x * 0.42 + p.y * 0.28 + t * 1.9;
    d += vec2(0.42, 0.28) * cos(a1) * 0.22;
    float a2 = p.x * 0.31 - p.y * 0.48 - t * 1.55;
    d += vec2(0.31, -0.48) * cos(a2) * 0.20;
    float a3 = p.x * 0.78 + p.y * 0.62 - t * 2.4;
    d += vec2(0.78, 0.62) * cos(a3) * 0.11;
    float a4 = -p.x * 1.15 + p.y * 0.92 + t * 2.9;
    d += vec2(-1.15, 0.92) * cos(a4) * 0.065;
    float a5 = p.x * 1.85 - p.y * 1.55 - t * 3.4;
    d += vec2(1.85, -1.55) * cos(a5) * 0.035;
    return normalize(vec3(-d.x * strength, 1.0, -d.y * strength));
  }

  void main() {
    vec2 xz = vWorldPos.xz;
    float terrainH = sampleTerrainH(xz);
    float depth = max(0.0, vWorldPos.y - terrainH);

    float distFade = 1.0 - smoothstep(45.0, 320.0, vFogDepth);
    vec3 N = computeWaveNormal(xz, uTime, mix(0.14, 0.48, distFade));

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Realistic depth absorption (crystal turquoise shallows -> azure mid -> deep sapphire ocean)
    float tMid = smoothstep(0.06, 1.75, depth);
    float tDeep = smoothstep(1.35, 3.3, depth);
    vec3 waterCol = mix(uShallowColor, uMidColor, tMid);
    waterCol = mix(waterCol, uDeepColor, tDeep);

    // Sunlit underwater caustics only in shallow sandy coves
    if (depth < 2.3) {
      float cA = sin(xz.x * 1.5 + uTime * 1.6 + cos(xz.y * 1.3 - uTime * 1.2));
      float cB = cos(xz.y * 1.7 - uTime * 1.4 + sin(xz.x * 1.4 + uTime * 1.1));
      float caustic = pow(clamp(0.5 + 0.5 * cA * cB, 0.0, 1.0), 4.0);
      float shallowMask = (1.0 - smoothstep(0.15, 2.2, depth)) * (1.0 - uNight * 0.65);
      waterCol += uSunColor * caustic * shallowMask * 0.30;
    }

    // Diffuse lighting & warm subsurface turquoise glow on wave crests
    float NdotL = max(dot(N, L), 0.0);
    float sss = pow(clamp(dot(V, -L + N * 0.45), 0.0, 1.0), 3.0) * smoothstep(-0.08, 0.2, vWaveHeight);
    waterCol *= (0.70 + 0.40 * NdotL);
    waterCol += uShallowColor * sss * (0.28 * (1.0 - uNight * 0.6));

    // Physical Schlick Fresnel sky reflection
    float NdotV = max(dot(N, V), 0.0);
    float fresnel = 0.04 + 0.96 * pow(1.0 - NdotV, 4.2);
    vec3 R = reflect(-V, N);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.55, max(R.y, 0.0)));
    vec3 col = mix(waterCol, skyRefl, clamp(fresnel * 0.78, 0.0, 0.84));

    // Dual-lobe sun / moon specular glitter sparkle path
    float NdotH = max(dot(N, H), 0.0);
    float specBroad = pow(NdotH, 32.0) * 0.24;
    float specSparkle = pow(NdotH, 220.0) * (1.35 - uNight * 0.45);
    col += uSunColor * (specBroad + specSparkle);

    // Organic animated shoreline surf foam + delicate open-wave whitecaps
    float foamAmt = 0.0;
    if (depth < 1.55) {
      float foamNoise = vnoise(xz * 0.52 + vec2(uTime * 0.24, -uTime * 0.20));
      float edgeMask = 1.0 - smoothstep(0.02, 1.45, depth);
      float waveBand = sin(depth * 12.0 - uTime * 2.5 + foamNoise * 4.2);
      float shoreFoam = smoothstep(0.30, 0.85, waveBand) * edgeMask * smoothstep(0.22, 0.72, foamNoise + 0.24);
      float waterLineFoam = (1.0 - smoothstep(0.0, 0.36, depth)) * smoothstep(0.25, 0.62, foamNoise + 0.18);
      foamAmt = max(shoreFoam * 0.90, waterLineFoam * 0.94);
    }
    float whitecap = smoothstep(0.20, 0.31, vWaveHeight) * 0.24 * distFade;
    foamAmt = clamp(foamAmt + whitecap, 0.0, 0.94);
    vec3 foamColor = mix(vec3(0.95, 0.99, 1.0), uSkyHorizon, 0.18 + uNight * 0.42);
    col = mix(col, foamColor, foamAmt);

    // Exponential distance fog matching scene.fog
    float fogFactor = 1.0 - exp(-pow(vFogDepth * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    // Crystal-clear shallow transparency revealing sandy seabed beneath
    float alpha = mix(0.22, 0.95, smoothstep(0.0, 1.65, depth));
    alpha = max(alpha, foamAmt * 0.92);
    gl_FragColor = vec4(col, alpha);
  }
`;

function createAnimatedOcean(scene, preset) {
  const heightMapTex = buildTerrainHeightMapTexture();
  const waterGeo = new THREE.PlaneGeometry(1900, 1900, 96, 96);
  waterGeo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uHeightMap: { value: heightMapTex },
    uShallowColor: { value: new THREE.Color(preset.waterShallow || 0x53d6cf) },
    uMidColor: { value: new THREE.Color(preset.waterMid || 0x1b8bb8) },
    uDeepColor: { value: new THREE.Color(preset.waterDeep || 0x0b4b7a) },
    uSkyHorizon: { value: new THREE.Color(preset.horizon) },
    uSkyZenith: { value: new THREE.Color(preset.zenith) },
    uSunColor: { value: new THREE.Color(preset.sun) },
    uSunDir: { value: new THREE.Vector3(36, 62, 34).normalize() },
    uFogColor: { value: new THREE.Color(preset.fog) },
    uFogDensity: { value: 0.00145 },
    uNight: { value: preset.night || 0 },
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = -0.05;
  waterMesh.renderOrder = 2;
  scene.add(waterMesh);

  const tmpC = new THREE.Color();
  function update(dt, elapsed, targetSky = preset, blend = 0.1, nightVal = 0) {
    uniforms.uTime.value = elapsed;
    uniforms.uNight.value = nightVal;
    tmpC.setHex(targetSky.waterShallow || 0x53d6cf);
    uniforms.uShallowColor.value.lerp(tmpC, blend);
    tmpC.setHex(targetSky.waterMid || 0x1b8bb8);
    uniforms.uMidColor.value.lerp(tmpC, blend);
    tmpC.setHex(targetSky.waterDeep || 0x0b4b7a);
    uniforms.uDeepColor.value.lerp(tmpC, blend);
    tmpC.setHex(targetSky.horizon);
    uniforms.uSkyHorizon.value.lerp(tmpC, blend);
    tmpC.setHex(targetSky.zenith);
    uniforms.uSkyZenith.value.lerp(tmpC, blend);
    tmpC.setHex(targetSky.sun);
    uniforms.uSunColor.value.lerp(tmpC, blend);
    tmpC.setHex(targetSky.fog);
    uniforms.uFogColor.value.lerp(tmpC, blend);
  }

  return { waterMat, waterTex: heightMapTex, update };
}

function createSculptedTerrainGroup(snowUniform = null) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(WORLD_SPAN, WORLD_SPAN, 196, 196);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    pos.setY(i, sampleTerrainHeight(vx, vz));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const norm = geo.getAttribute('normal');
  const colors = new Float32Array(pos.count * 3);

  const cSeabed = new THREE.Color(0x4b7f8c);
  const cWetSand = new THREE.Color(0xcab68b);
  const cBeach = new THREE.Color(0xe8d7af);
  const cMeadow = new THREE.Color(0x74ae64);
  const cSunlitGrass = new THREE.Color(0x8bc26f);
  const cMoss = new THREE.Color(0x5c9658);
  const cHilltop = new THREE.Color(0x82b969);
  const cCliff = new THREE.Color(0x8d8779);
  const cPath = new THREE.Color(0xdccdb0);
  const cPathDark = new THREE.Color(0xcab999);
  const out = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ny = norm.getY(i);

    const mottling = Math.sin(vx * 0.09) * Math.cos(vz * 0.10) * 0.5 + 0.5;
    const fine = Math.sin(vx * 0.28 + vz * 0.26) * 0.5 + 0.5;

    if (vy < -0.45) {
      out.copy(cSeabed);
    } else if (vy < 0.22) {
      out.copy(cSeabed).lerp(cWetSand, smoothstep(-0.45, 0.22, vy));
    } else if (vy < 0.72) {
      out.copy(cWetSand).lerp(cBeach, smoothstep(0.22, 0.72, vy));
    } else {
      out.copy(cMeadow).lerp(cSunlitGrass, mottling * 0.55);
      out.lerp(cMoss, fine * 0.22);
      if (vy > 2.8) out.lerp(cHilltop, smoothstep(2.8, 5.2, vy) * 0.48);
      const beachMix = 1 - smoothstep(0.72, 1.32, vy);
      if (beachMix > 0) out.lerp(cBeach, beachMix);
      if (ny < 0.92) {
        out.lerp(cCliff, smoothstep(0.92, 0.74, ny) * 0.55);
      }
      const pf = samplePathFactor(vx, vz);
      if (pf > 0.02) {
        const pathShade = cPath.clone().lerp(cPathDark, fine * 0.35);
        out.lerp(pathShade, pf * 0.88);
      }
    }

    colors[i * 3] = out.r;
    colors[i * 3 + 1] = out.g;
    colors[i * 3 + 2] = out.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
  });
  if (snowUniform) enhanceTerrainMaterial(terrainMat, snowUniform);
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.name = 'Terrain_Archipelago';
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = false;
  group.add(terrainMesh);

  const foamRings = [];
  for (const isl of ISLANDS) {
    for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xf4fcff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
      const foam = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.025, 64), ringMat);
      foam.rotation.x = -Math.PI / 2;
      foam.scale.set(isl.rx, isl.rz, 1);
      foam.position.set(isl.x, -0.01 + ringIdx * 0.01, isl.z);
      group.add(foam);
      foamRings.push({ mesh: foam, mat: ringMat, rx: isl.rx, rz: isl.rz, phase: ringIdx * 0.5 });
    }
  }
  return { group, foamRings };
}

function createColliderWorld() {
  const colliders = [];

  function addCircle(x, z, r, h) {
    const topH = h ?? sampleTerrainHeight(x, z) + 4.5;
    colliders.push({ kind: 'circle', x, z, r: r + PLAYER_RADIUS, h: topH });
  }

  function addBox(x, z, halfW, halfD, ry = 0, h) {
    const topH = h ?? sampleTerrainHeight(x, z) + 4.5;
    colliders.push({
      kind: 'box',
      x,
      z,
      hx: halfW,
      hz: halfD,
      cos: Math.cos(-ry),
      sin: Math.sin(-ry),
      cosInv: Math.cos(ry),
      sinInv: Math.sin(ry),
      h: topH,
    });
  }

  function resolve(pos, vel) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of colliders) {
        if (pos.y >= c.h) continue;
        if (c.kind === 'circle') {
          let dx = pos.x - c.x;
          let dz = pos.z - c.z;
          let dist = Math.hypot(dx, dz);
          if (dist < c.r) {
            if (dist < 0.001) { dx = 0; dz = 1; dist = 1; }
            const nx = dx / dist;
            const nz = dz / dist;
            pos.x = c.x + nx * c.r;
            pos.z = c.z + nz * c.r;
            const vn = vel.x * nx + vel.z * nz;
            if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
          }
        } else {
          const relX = pos.x - c.x;
          const relZ = pos.z - c.z;
          const lx = relX * c.cos - relZ * c.sin;
          const lz = relX * c.sin + relZ * c.cos;
          const clampedX = Math.max(-c.hx, Math.min(c.hx, lx));
          const clampedZ = Math.max(-c.hz, Math.min(c.hz, lz));
          const dx = lx - clampedX;
          const dz = lz - clampedZ;
          const dist = Math.hypot(dx, dz);
          if (dist < PLAYER_RADIUS) {
            let pushLx = 0;
            let pushLz = 0;
            if (dist > 0.0001) {
              const overlap = PLAYER_RADIUS - dist;
              pushLx = (dx / dist) * overlap;
              pushLz = (dz / dist) * overlap;
            } else {
              const penX = c.hx - Math.abs(lx);
              const penZ = c.hz - Math.abs(lz);
              if (penX < penZ) pushLx = (lx >= 0 ? 1 : -1) * (penX + PLAYER_RADIUS);
              else pushLz = (lz >= 0 ? 1 : -1) * (penZ + PLAYER_RADIUS);
            }
            const wx = pushLx * c.cosInv - pushLz * c.sinInv;
            const wz = pushLx * c.sinInv + pushLz * c.cosInv;
            pos.x += wx;
            pos.z += wz;
            const plen = Math.hypot(wx, wz) || 1;
            const nx = wx / plen;
            const nz = wz / plen;
            const vn = vel.x * nx + vel.z * nz;
            if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
          }
        }
      }
    }
  }

  return { addCircle, addBox, resolve };
}

function prepareCutoutGroup(obj) {
  if (!obj || obj.userData._mgCutoutPrepared) return;
  obj.userData._mgCutoutPrepared = true;
  obj.traverse(child => {
    if (!child.isMesh || !child.material) return;
    child.material = Array.isArray(child.material)
      ? child.material.map(mm => mm.clone())
      : child.material.clone();
    const activeMats = Array.isArray(child.material) ? child.material : [child.material];
    for (const m of activeMats) {
      m.transparent = true;
      m.opacity = 1;
    }
  });
}

function setObjectFade(obj, opacity) {
  obj.traverse(child => {
    if (!child.isMesh || !child.material) return;
    const activeMats = Array.isArray(child.material) ? child.material : [child.material];
    for (const m of activeMats) {
      m.opacity = opacity;
    }
  });
}

function placeProp(parent, name, { x, z, y = null, yOffset = -0.05, ry = 0, scale = null, targetHeight = null, tint = null, tintStrength = 0.35, cast = true, receive = true }) {
  const groundY = y !== null ? y : sampleTerrainHeight(x, z) + yOffset;
  return spawnGlbProp(name, { scale, targetHeight, tint, tintStrength, cast, receive })
    .then(model => {
      model.position.set(x, groundY, z);
      model.rotation.y = ry;
      parent.add(model);
      return model;
    })
    .catch(() => null);
}

/* Enterable grand halls with roof cutouts (6 enlarged walk-in houses across 5 islands). */
function buildEnterableGrandHall(parent, colliders, hall, { windowGlowMats, roofGroups, hearthFlames, spinningWheels }) {
  const { x, z, width: W, depth: D, doorWidth, floorH } = hall;
  const isMain = hall.id === 'grand-hall';
  const wallH = isMain ? 5.6 : 4.8;
  const wallT = 0.6;
  const hw = W * 0.5;
  const hd = D * 0.5;
  const propPromises = [];

  const grp = new THREE.Group();
  grp.name = `Hall_${hall.id}`;
  grp.position.set(x, floorH, z);
  parent.add(grp);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b9282, roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ color: isMain ? 0xb47c48 : 0xc69e63, roughness: 0.72 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: hall.carpetColor ?? (isMain ? 0x9d2b24 : 0x2b6e56), roughness: 0.85 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.38, metalness: 0.45 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.86 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3720, roughness: 0.82 });
  const pillarRedMat = new THREE.MeshStandardMaterial({ color: 0xa63125, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: hall.roofColor ?? (isMain ? 0x214a3e : 0x8d2d26), roughness: 0.65 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb347, emissiveIntensity: 0.75, roughness: 0.3 });
  windowGlowMats.push(windowMat);

  // 1. Stone foundation + polished timber interior floor + front porch ramp
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 1.8, D + 1.6), stoneMat);
  foundation.position.y = -0.82;
  foundation.receiveShadow = true;
  grp.add(foundation);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.2, D - 0.1), floorMat);
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  grp.add(floor);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 3.0, 0.26, 3.0), stoneMat);
  porch.position.set(0, -0.02, hd + 1.4);
  porch.receiveShadow = true;
  grp.add(porch);

  const carpet = new THREE.Mesh(new THREE.BoxGeometry(doorWidth - 1.0, 0.04, D - 2.6), carpetMat);
  carpet.position.set(0, 0.16, 0.4);
  carpet.receiveShadow = true;
  grp.add(carpet);

  // 2. Solid Perimeter Walls WITH WIDE OPEN FRONT DOORWAY (+Z)
  const cutoutGrp = new THREE.Group();
  cutoutGrp.name = `Cutout_${hall.id}`;
  grp.add(cutoutGrp);

  const addWall = (lx, lz, w, d, h = wallH, mat = plasterMat, targetGrp = grp) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(lx, h * 0.5 + 0.12, lz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    targetGrp.add(mesh);
    colliders.addBox(x + lx, z + lz, w * 0.5, d * 0.5, 0, floorH + h + 0.5);
  };

  // Back (-Z), Left (-X), Right (+X)
  addWall(0, -hd + wallT * 0.5, W, wallT);
  addWall(-hw + wallT * 0.5, 0, wallT, D);
  addWall(hw - wallT * 0.5, 0, wallT, D);

  // Front wall (+Z) split cleanly around wide open doorway (fades when walking inside!)
  const sideWallW = (W - doorWidth) * 0.5;
  addWall(-hw + sideWallW * 0.5, hd - wallT * 0.5, sideWallW, wallT, wallH, plasterMat, cutoutGrp);
  addWall(hw - sideWallW * 0.5, hd - wallT * 0.5, sideWallW, wallT, wallH, plasterMat, cutoutGrp);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 0.9, 0.92, wallT + 0.28), timberMat);
  lintel.position.set(0, wallH - 0.36, hd - wallT * 0.5);
  lintel.castShadow = true;
  cutoutGrp.add(lintel);

  for (const s of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, wallH + 0.2, 12), pillarRedMat);
    col.position.set(s * (doorWidth * 0.5 + 0.14), wallH * 0.5 + 0.1, hd + 0.2);
    col.castShadow = true;
    cutoutGrp.add(col);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.46), windowMat);
    lamp.position.set(s * (doorWidth * 0.5 + 0.14), 3.45, hd + 0.95);
    cutoutGrp.add(lamp);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.74, wallH + 0.24, 0.74), timberMat);
      post.position.set(sx * (hw - 0.16), wallH * 0.5 + 0.1, sz * (hd - 0.16));
      post.castShadow = true;
      grp.add(post);
    }
    for (const wz of [-D * 0.24, D * 0.24]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.16, 2.0, 2.5), windowMat);
      pane.position.set(sx * (hw - wallT * 0.5), 2.6, wz);
      grp.add(pane);
    }
  }

  // 3. GRAND INTERIOR FURNISHINGS (Stone Hearth + Table + Themed Interior Props)
  const hearth = new THREE.Group();
  hearth.position.set(0, 0.14, -hd + 1.55);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(4.0, wallH + 2.8, 1.7), stoneMat);
  chimney.position.y = (wallH + 2.8) * 0.5;
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.36, 2.0), timberMat);
  mantel.position.y = 2.6;
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.85, 0.85), new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.95 }));
  firebox.position.set(0, 0.98, 0.58);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff6e1a, emissiveIntensity: 2.3, roughness: 0.2 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.32, 7), flameMat);
  flame.position.set(0, 0.82, 0.68);
  hearth.add(chimney, mantel, firebox, flame);
  grp.add(hearth);
  hearthFlames.push({ flame, light: null, x, y: floorH + 1.5, z: z - hd + 3.0, phase: x * 0.1 });
  colliders.addBox(x, z - hd + 1.55, 2.05, 1.0, 0, floorH + 3.2);

  // Central Interior Table
  const tableW = isMain ? 4.8 : 3.8;
  const tableD = isMain ? 2.8 : 2.4;
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.24, tableD), timberMat);
  tableTop.position.set(0, 1.06, 0.2);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  grp.add(tableTop);
  for (const lx of [-tableW * 0.42, tableW * 0.42]) {
    for (const lz of [-tableD * 0.38, tableD * 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.0, 0.26), timberMat);
      leg.position.set(lx, 0.54, 0.2 + lz);
      grp.add(leg);
    }
  }
  colliders.addBox(x, z + 0.2, tableW * 0.5, tableD * 0.5, 0, floorH + 1.5);

  if (isMain) {
    const mapPlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: 0x1c4a3b, roughness: 0.5 }));
    mapPlate.position.set(0, 1.22, 0.2);
    const compassOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), trimGoldMat);
    compassOrb.position.set(0, 1.72, 0.2);
    grp.add(mapPlate, compassOrb);
    for (const sx of [-1, 1]) {
      propPromises.push(spawnGlbProp('crate.glb', { targetHeight: 1.1 }).then(c => {
        c.position.set(sx * (hw - 2.4), 0.14, -hd + 2.6);
        grp.add(c);
      }));
      propPromises.push(spawnGlbProp('barrel.glb', { targetHeight: 1.05 }).then(b => {
        b.position.set(sx * (hw - 4.0), 0.14, -hd + 2.4);
        grp.add(b);
      }));
    }
  } else {
    propPromises.push(spawnGlbProp('cup-tea.glb', { targetHeight: 0.36 }).then(m => { m.position.set(-0.9, 1.18, 0.2); grp.add(m); }));
    propPromises.push(spawnGlbProp('cup-tea.glb', { targetHeight: 0.36 }).then(m => { m.position.set(0.9, 1.18, 0.2); grp.add(m); }));
    propPromises.push(spawnGlbProp('bowl-soup.glb', { targetHeight: 0.46 }).then(m => { m.position.set(0, 1.18, 0.2); grp.add(m); }));
    for (const sx of [-1, 1]) {
      propPromises.push(spawnGlbProp('crate.glb', { targetHeight: 1.0 }).then(c => {
        c.position.set(sx * (hw - 2.4), 0.14, -hd + 2.4);
        grp.add(c);
      }));
    }
  }

  // 4. GRAND DOUBLE-TIER ROOF GROUP (Fades cleanly together with front wall when inside!)
  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.78, 3.0, 4), roofMat);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.scale.set(W / Math.max(W, D) * 1.12, 1, D / Math.max(W, D) * 1.12);
  roofLower.position.y = wallH + 1.55;
  roofLower.castShadow = true;

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.45, 2.1, 4), roofMat);
  roofUpper.rotation.y = Math.PI / 4;
  roofUpper.scale.set(W / Math.max(W, D) * 1.12, 1, D / Math.max(W, D) * 1.12);
  roofUpper.position.y = wallH + 3.45;
  roofUpper.castShadow = true;

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(W * 0.44, 0.28, 0.38), trimGoldMat);
  ridgeBeam.position.y = wallH + 4.48;

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.92, 0.24), trimGoldMat);
  signBoard.position.set(0, wallH + 0.28, hd + 0.36);

  cutoutGrp.add(roofLower, roofUpper, ridgeBeam, signBoard);

  if (hall.withDome) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      trimGoldMat,
    );
    dome.position.set(0, wallH + 4.3, 0);
    cutoutGrp.add(dome);
  }

  if (hall.withWindmill && spinningWheels) {
    const millPivot = new THREE.Group();
    millPivot.name = `building_windmill_top_fan_${hall.id}`;
    millPivot.position.set(0, wallH + 3.2, hd + 0.9);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 10), timberMat);
    hub.rotation.x = Math.PI / 2;
    millPivot.add(hub);
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.78 });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.6, 0.14), timberMat);
      spar.position.y = 2.3;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.6, 0.06), sailMat);
      cloth.position.set(0.55, 2.5, 0.04);
      arm.add(spar, cloth);
      millPivot.add(arm);
    }
    grp.add(millPivot);
    spinningWheels.push({ pivot: millPivot, axis: 'z', speed: 0.85 });
  }

  prepareCutoutGroup(cutoutGrp);
  roofGroups.push({ hall, roofGrp: cutoutGrp, opacity: 1 });

  return {
    id: `interior-${hall.id}`,
    kind: hall.interactKind || 'toybox',
    hallId: hall.id,
    label: hall.interactLabel || `Meja ${hall.name}`,
    x,
    z: z + 0.2,
    y: floorH + 0.16,
    radius: 4.4,
    group: grp,
    animMesh: flame,
    pulse: 0,
    ready: Promise.allSettled(propPromises),
  };
}

function buildFestivalBridge(parent, colliders, br, windowGlowMats) {
  const dx = br.x2 - br.x1;
  const dz = br.z2 - br.z1;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len;
  const uz = dz / len;
  const midX = (br.x1 + br.x2) * 0.5;
  const midZ = (br.z1 + br.z2) * 0.5;
  const ry = -Math.atan2(dz, dx);
  const width = br.halfW * 2;
  const { yA, yB } = getBridgeEndpoints(br);

  const bridgeGrp = new THREE.Group();
  bridgeGrp.position.set(midX, 0, midZ);
  bridgeGrp.rotation.y = ry;

  const deckLight = new THREE.MeshStandardMaterial({ color: 0xbd8552, roughness: 0.8 });
  const deckDark = new THREE.MeshStandardMaterial({ color: 0xa97241, roughness: 0.84 });
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xb63928, roughness: 0.58 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb3ac9c, roughness: 0.9 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe8b75a, roughness: 0.32, metalness: 0.65 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff0be, emissive: 0xffb84d, emissiveIntensity: 1.3, roughness: 0.3 });
  windowGlowMats.push(lampMat);

  const archY = t => yA + (yB - yA) * t + Math.sin(t * Math.PI) * br.arch;
  const archSlope = t => Math.atan2(((yB - yA) + Math.cos(t * Math.PI) * Math.PI * br.arch) / len, 1);

  const plankCount = Math.max(30, Math.round(len / 1.8));
  const plankStep = len / plankCount;
  const plankGeo = new THREE.BoxGeometry(plankStep * 1.08, 0.2, width - 0.16);
  for (let i = 0; i < plankCount; i++) {
    const t = (i + 0.5) / plankCount;
    const lx = (t - 0.5) * len;
    const plank = new THREE.Mesh(plankGeo, i % 2 === 0 ? deckLight : deckDark);
    plank.position.set(lx, archY(t), 0);
    plank.rotation.z = archSlope(t);
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridgeGrp.add(plank);
  }

  const abutGeo = new THREE.BoxGeometry(1.8, 2.4, width + 0.6);
  for (const [dir, endY] of [[-1, yA], [1, yB]]) {
    const abut = new THREE.Mesh(abutGeo, stoneMat);
    abut.position.set(dir * (len * 0.5 + 0.3), endY - 1.1, 0);
    abut.receiveShadow = true;
    abut.castShadow = true;
    bridgeGrp.add(abut);
  }

  const segCount = 14;
  const pilingGeo = new THREE.CylinderGeometry(0.22, 0.28, 4.8, 8);
  for (const side of [-1, 1]) {
    const sz = side * (br.halfW - 0.12);
    for (let i = 0; i < segCount; i++) {
      const t0 = i / segCount;
      const t1 = (i + 1) / segCount;
      const x0 = (t0 - 0.5) * len;
      const y0 = archY(t0);
      const x1 = (t1 - 0.5) * len;
      const y1 = archY(t1);
      const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.05;
      const angle = Math.atan2(y1 - y0, x1 - x0);

      const stringer = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.34, 0.24), beamMat);
      stringer.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.1, sz);
      stringer.rotation.z = angle;
      stringer.castShadow = true;
      bridgeGrp.add(stringer);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.16, 0.16), railMat);
      topRail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 1.02, sz);
      topRail.rotation.z = angle;
      topRail.castShadow = true;
      bridgeGrp.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.09, 0.11), beamMat);
      midRail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.55, sz);
      midRail.rotation.z = angle;
      bridgeGrp.add(midRail);
    }

    const postCount = 10;
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const lx = (t - 0.5) * len;
      const ly = archY(t);
      const isEnd = i === 0 || i === postCount || i === postCount / 2;
      const postH = isEnd ? 1.52 : 1.12;
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(isEnd ? 0.24 : 0.15, postH, isEnd ? 0.24 : 0.15),
        isEnd ? railMat : beamMat,
      );
      post.position.set(lx, ly + postH * 0.5 - 0.04, sz);
      post.castShadow = true;
      bridgeGrp.add(post);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(isEnd ? 0.3 : 0.2, 0.08, isEnd ? 0.3 : 0.2), brassMat);
      cap.position.set(lx, ly + postH - 0.02, sz);
      bridgeGrp.add(cap);

      if (isEnd) {
        const orb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), lampMat);
        orb.position.set(lx, ly + postH + 0.18, sz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), beamMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(lx, ly + postH + 0.4, sz);
        bridgeGrp.add(orb, roof);
      }
    }

    for (const pt of [0.2, 0.42, 0.58, 0.8]) {
      const lx = (pt - 0.5) * len;
      const piling = new THREE.Mesh(pilingGeo, beamMat);
      piling.position.set(lx, archY(pt) - 2.3, sz * 0.92);
      bridgeGrp.add(piling);
    }
  }

  parent.add(bridgeGrp);

  const railOffset = br.halfW + 0.16;
  const maxBridgeH = Math.max(yA, yB) + br.arch + 1.6;
  const px = -uz;
  const pz = ux;
  const boxRy = -ry;
  for (const side of [-1, 1]) {
    colliders.addBox(
      midX + px * side * railOffset,
      midZ + pz * side * railOffset,
      len * 0.48,
      0.18,
      boxRy,
      maxBridgeH,
    );
  }
}

function populateBigVillage(parent, colliders, spinningWheels, windowGlowMats, roofGroups, hearthFlames) {
  const g = new THREE.Group();
  g.name = 'Archipelago_Structures';
  parent.add(g);
  const propPromises = [];

  // 1. 4 DIAGONAL ARCHED BRIDGES CONNECTING THE 5 CRESCENT ISLANDS
  for (const br of BRIDGES) {
    buildFestivalBridge(g, colliders, br, windowGlowMats);
  }

  // 2. ALL 6 ENLARGED WALK-IN HOUSES (ZERO CLOSED COTTAGES!)
  const hallInteractables = GRAND_HALLS.map(h =>
    buildEnterableGrandHall(g, colliders, h, { windowGlowMats, roofGroups, hearthFlames, spinningWheels }),
  );
  hallInteractables.forEach(h => { if (h.ready) propPromises.push(h.ready); });

  // 3. SOUTHEAST PIER LEADING TO MOORED PHINISI SAILING SHIP (116, 200)
  for (let i = 0; i < 6; i++) {
    propPromises.push(placeProp(g, 'planks.glb', {
      x: 132 - i * 3.0,
      z: 196 + i * 0.6,
      y: 1.48,
      ry: -0.2,
      scale: 3.1,
      cast: false,
      receive: true,
    }));
  }

  // 4. CENTRAL PLAZA FOUNTAIN AT (0, 32) + FESTIVAL BANNERS
  const plazaX = 0;
  const plazaZ = 32;
  const centerY = sampleTerrainHeight(plazaX, plazaZ);
  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 11.5, 44),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.9 }),
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(plazaX, centerY + 0.03, plazaZ);
  plazaRing.receiveShadow = true;
  g.add(plazaRing);

  propPromises.push(placeProp(g, 'fountain.glb', { x: plazaX, z: plazaZ, y: centerY, scale: 3.0 }));
  colliders.addCircle(plazaX, plazaZ, 2.9, centerY + 1.8);

  const banners = [
    ['banner-red.glb', 11, 21, Math.PI / 4],
    ['banner-green.glb', -11, 21, -Math.PI / 4],
    ['banner-red.glb', 11, 43, -Math.PI / 4],
    ['banner-green.glb', -11, 43, Math.PI / 4],
    ['banner-red.glb', 9, -4, 0],
    ['banner-green.glb', -9, -4, 0],
    ['banner-red.glb', 158, -58, -0.5],
    ['banner-green.glb', -84, -142, 0.4],
    ['banner-red.glb', -172, 30, 0.5],
    ['banner-green.glb', 132, 154, -0.4],
  ];
  banners.forEach(([file, x, z, ry]) => {
    propPromises.push(placeProp(g, file, { x, z, ry, targetHeight: 3.6 }));
    colliders.addCircle(x, z, 0.48, sampleTerrainHeight(x, z) + 3.6);
  });

  // 5. MARKET CARTS, CRATES & BARRELS
  const props = [
    ['cart-high.glb', 42, 30, -0.5, 1.9, 1.1, 0.8],
    ['cart.glb', -54, 34, 0.4, 1.65, 1.0, 0.75],
    ['cart-high.glb', 148, 174, -0.3, 1.9, 1.1, 0.8],
    ['crate.glb', -48, 18, 0.3, 1.1, 0.6, 0.6],
    ['barrel.glb', -50, 19.5, 0, 1.05, 0.5, 0.5],
    ['crate.glb', 150, 188, -0.3, 1.1, 0.6, 0.6],
    ['barrel.glb', 152, 186, 0, 1.05, 0.5, 0.5],
  ];
  props.forEach(([file, x, z, ry, h, hx, hz]) => {
    propPromises.push(placeProp(g, file, { x, z, ry, targetHeight: h }));
    colliders.addBox(x, z, hx, hz, ry, sampleTerrainHeight(x, z) + h);
  });

  // 6. GRAND TORII GATE ON TANJUNG SAKURA (166, -66) & OBSERVATORY SPIRE (-246, 6)
  const vermilion = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.56 });
  const toriiX = 166;
  const toriiZ = -66;
  const toriiY = sampleTerrainHeight(toriiX, toriiZ);
  const torii = new THREE.Group();
  torii.position.set(toriiX, toriiY, toriiZ);
  torii.rotation.y = 0.65;
  for (const s of [-2.8, 2.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.8, 12), vermilion);
    col.position.set(s, 2.9, 0);
    col.castShadow = true;
    torii.add(col);
    const wx = toriiX + s * Math.cos(0.65);
    const wz = toriiZ - s * Math.sin(0.65);
    colliders.addCircle(wx, wz, 0.42, toriiY + 5.8);
  }
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 0.58), vermilion);
  beamTop.position.y = 5.75;
  const beamSub = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.28, 0.38), vermilion);
  beamSub.position.y = 4.7;
  torii.add(beamTop, beamSub);
  g.add(torii);

  propPromises.push(placeProp(g, 'tower-small.glb', { x: -246, z: 6, yOffset: -0.25, ry: 0.6, targetHeight: 10.5 }));
  colliders.addCircle(-246, 6, 3.0, sampleTerrainHeight(-246, 6) + 10.5);

  // 7. LUSH FORESTS & SAKURA GROVES ACROSS THE 2x CRESCENT ARCHIPELAGO
  const trees = [
    // Main Island (Kota Festival)
    ['tree-high-round.glb', 36, -34, 7.0, 0xf2a5b6, 0.5],
    ['tree-high-round.glb', 68, -28, 6.8, 0xf2a5b6, 0.5],
    ['tree-high.glb', 88, 16, 7.2],
    ['tree.glb', 82, 54, 6.2],
    ['tree-high.glb', 52, 86, 6.8],
    ['tree-high.glb', -36, -36, 7.2],
    ['tree-high.glb', -76, -12, 7.0],
    ['tree.glb', -88, 16, 6.4],
    ['tree-crooked.glb', -72, 68, 6.0],
    ['tree-high.glb', -34, 86, 6.8],
    ['tree-high-round.glb', 18, 92, 6.4],
    ['tree-high-round.glb', -18, 92, 6.4],
    ['tree-high.glb', 42, -52, 6.8],
    ['tree-high.glb', -18, -56, 6.8],
    ['tree-crooked.glb', 98, 42, 6.0],
    ['tree-crooked.glb', -94, 58, 6.0],
    // Tanjung Sakura & Teh (NE)
    ['tree-high-round.glb', 176, -54, 7.2, 0xf2a5b6, 0.58],
    ['tree-high-round.glb', 238, -76, 7.4, 0xf2a5b6, 0.58],
    ['tree-high-round.glb', 234, -122, 7.0, 0xf2a5b6, 0.56],
    ['tree.glb', 182, -132, 6.4, 0xf2a5b6, 0.52],
    ['tree-high-round.glb', 248, -100, 7.2, 0xf2a5b6, 0.56],
    ['tree-high-round.glb', 194, -44, 6.6, 0xf2a5b6, 0.54],
    // Dataran Tinggi Kincir & Langit (NW)
    ['tree-high.glb', -144, -168, 7.2],
    ['tree-high.glb', -148, -214, 7.4],
    ['tree.glb', -62, -214, 6.4],
    ['tree-high.glb', -54, -172, 6.8],
    ['tree-crooked.glb', -118, -146, 6.0],
    // Pulau Observatorium & Rempah (W)
    ['tree-high.glb', -188, -6, 7.0],
    ['tree.glb', -254, 54, 6.4],
    ['tree-crooked.glb', -222, 82, 6.2],
    ['tree-high.glb', -258, -14, 7.2],
    ['tree-high.glb', -190, 82, 6.6],
    // Pulau Dermaga Jalur Sutra (SE)
    ['tree-high-round.glb', 196, 152, 6.8],
    ['tree-high-round.glb', 206, 206, 6.6],
    ['tree.glb', 142, 224, 6.2],
    ['tree-high.glb', 184, 224, 6.8],
  ];
  trees.forEach(([file, x, z, h, tint, ts], idx) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.18, ry: idx * 1.1, targetHeight: h, tint: tint || null, tintStrength: ts || 0.35 }));
    colliders.addCircle(x, z, 0.85, sampleTerrainHeight(x, z) + h);
  });

  const rocks = [
    ['rock-small.glb', 26, 8, 1.1, 0.8],
    ['rock-wide.glb', -26, 8, 1.3, 1.0],
    ['rock-small.glb', 94, 28, 1.3, 0.9],
    ['rock-wide.glb', -96, 12, 1.35, 1.05],
    ['rock-small.glb', 246, -64, 1.3, 0.9],
    ['rock-wide.glb', -260, 42, 1.4, 1.1],
    ['rock-small.glb', -60, -222, 1.25, 0.85],
    ['rock-wide.glb', 202, 174, 1.35, 1.05],
  ];
  rocks.forEach(([file, x, z, h, r], i) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.14, ry: i * 0.9, targetHeight: h }));
    colliders.addCircle(x, z, r, sampleTerrainHeight(x, z) + h);
  });

  const flora = [
    ['flowers.glb', 14, 22, 0.65], ['flowers.glb', -14, 22, 0.65],
    ['flowers.glb', 14, 42, 0.65], ['flowers.glb', -14, 42, 0.65],
    ['flowers.glb', 194, -80, 0.7], ['flowers.glb', -208, 28, 0.7],
    ['flowers.glb', -92, -172, 0.7], ['flowers.glb', 152, 166, 0.7],
    ['grass.glb', 34, 48, 0.65], ['grass.glb', -34, 48, 0.65],
    ['grass.glb', 186, -104, 0.65], ['grass.glb', -210, 56, 0.65],
  ];
  flora.forEach(([file, x, z, h], i) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.06, ry: i * 0.85, targetHeight: h, cast: false }));
  });

  return { group: g, hallInteractables, ready: Promise.allSettled(propPromises) };
}

function buildRamenStall3D(colliders) {
  const x = 34;
  const z = 22;
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const stallReady = spawnGlbProp('stall-red.glb', { targetHeight: 3.9 }).then(stall => group.add(stall));
  colliders.addBox(x, z, 1.8, 1.5, 0, y + 3.9);

  const dishStage = new THREE.Group();
  dishStage.position.set(0, 1.05, 0.35);
  group.add(dishStage);

  const stallLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27d }),
  );
  stallLantern.position.set(0, 2.55, 0.68);
  group.add(stallLantern);

  let dishSeq = 0;
  function setBowlLayers(stepColors = [], hasEtiquetteOk = false) {
    const seq = ++dishSeq;
    while (dishStage.children.length) dishStage.remove(dishStage.children[0]);
    if (!stepColors.length) {
      return spawnGlbProp('bowl-broth.glb', { targetHeight: 0.42 }).then(m => { if (seq === dishSeq) dishStage.add(m); });
    }
    const baseFile = stepColors.length >= 2 ? 'bowl-soup.glb' : 'bowl-broth.glb';
    void spawnGlbProp(baseFile, { targetHeight: 0.46, tint: stepColors[0], tintStrength: 0.25 }).then(m => { if (seq === dishSeq) dishStage.add(m); });
    if (stepColors.length >= 2) {
      void spawnGlbProp('cup-tea.glb', { targetHeight: 0.34 }).then(m => {
        if (seq !== dishSeq) return;
        m.position.set(0.62, 0, 0.12);
        dishStage.add(m);
      });
    }
    if (stepColors.length >= 3) {
      void spawnGlbProp('egg-half.glb', { targetHeight: 0.22 }).then(m => {
        if (seq !== dishSeq) return;
        m.position.set(0.12, 0.34, 0.05);
        dishStage.add(m);
      });
      void spawnGlbProp('chopsticks.glb', { targetHeight: 0.16 }).then(m => {
        if (seq !== dishSeq) return;
        m.position.set(0, 0.06, 0.48);
        m.rotation.y = hasEtiquetteOk ? 0 : 0.7;
        m.rotation.z = hasEtiquetteOk ? 0 : 1.35;
        dishStage.add(m);
      });
    }
    return Promise.resolve();
  }
  const initialBowlReady = setBowlLayers([], false);

  return {
    id: 'station-kitchen',
    kind: 'kitchen',
    label: 'Kedai Ramen & Jamuan 3D',
    x,
    z,
    y,
    radius: 5.0,
    group,
    ready: Promise.allSettled([stallReady, initialBowlReady]),
    setBowlLayers,
    cameraPose: () => {
      const wp = new THREE.Vector3();
      dishStage.getWorldPosition(wp);
      return {
        position: wp.clone().add(new THREE.Vector3(0.42, 1.12, 2.05)),
        lookAt: wp.clone().add(new THREE.Vector3(0.32, 0.15, 0)),
      };
    },
  };
}

function buildSouvenirKiosk3D(colliders) {
  const x = -44;
  const z = 24;
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const p1 = spawnGlbProp('stall-green.glb', { targetHeight: 3.85 }).then(stall => group.add(stall));
  colliders.addBox(x, z, 1.8, 1.5, 0, y + 3.85);
  const p2 = spawnGlbProp('cash-register.glb', { targetHeight: 0.56 }).then(reg => {
    reg.position.set(-0.92, 1.05, 0.15);
    group.add(reg);
  });
  const p3 = spawnGlbProp('food-box.glb', { targetHeight: 0.46 }).then(box => {
    box.position.set(0.92, 1.05, -0.1);
    group.add(box);
  });

  const trayGroup = new THREE.Group();
  trayGroup.position.set(0.06, 1.06, 0.35);
  const tray = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.56, 0.09, 20),
    new THREE.MeshStandardMaterial({ color: 0x173129, roughness: 0.4, metalness: 0.2 }),
  );
  trayGroup.add(tray);
  const coinsGroup = new THREE.Group();
  trayGroup.add(coinsGroup);
  group.add(trayGroup);

  const shelfItems = [];
  const shelfSpecs = [
    { idx: 0, x: -0.78, y: 1.66, z: -0.22, color: 0x4b8f54, geo: new THREE.CylinderGeometry(0.16, 0.16, 0.28, 12) },
    { idx: 1, x: 0.0, y: 1.68, z: -0.26, color: 0x9b3a2e, geo: new THREE.BoxGeometry(0.32, 0.24, 0.24) },
    { idx: 2, x: 0.78, y: 1.66, z: -0.22, color: 0x2a6b8c, geo: new THREE.DodecahedronGeometry(0.17, 0) },
  ];
  for (const sp of shelfSpecs) {
    const itemMesh = new THREE.Mesh(
      sp.geo,
      new THREE.MeshStandardMaterial({ color: sp.color, roughness: 0.35, metalness: 0.25 }),
    );
    itemMesh.position.set(sp.x, sp.y, sp.z);
    itemMesh.userData.mgShelfIdx = sp.idx;
    group.add(itemMesh);
    shelfItems.push(itemMesh);
  }

  let coinSeq = 0;
  function setTrayCoins(count = 0) {
    const seq = ++coinSeq;
    while (coinsGroup.children.length) coinsGroup.remove(coinsGroup.children[0]);
    const capped = Math.min(12, Math.max(0, count));
    for (let i = 0; i < capped; i++) {
      const angle = i * 1.75;
      const rad = i < 4 ? 0.14 : 0.34;
      void spawnGlbProp('coin-gold.glb', { targetHeight: 0.22 }).then(coin => {
        if (seq !== coinSeq) return;
        coin.rotation.x = Math.PI / 2;
        coin.position.set(Math.cos(angle) * rad, 0.08 + Math.floor(i / 5) * 0.06, Math.sin(angle) * rad);
        coinsGroup.add(coin);
      });
    }
  }

  return {
    id: 'station-shop',
    kind: 'shop',
    label: 'Kios Suvenir & Mata Uang 3D',
    x,
    z,
    y,
    radius: 5.0,
    group,
    ready: Promise.allSettled([p1, p2, p3]),
    shelfItems,
    setTrayCoins,
    cameraPose: () => {
      const wp = new THREE.Vector3();
      trayGroup.getWorldPosition(wp);
      return {
        position: wp.clone().add(new THREE.Vector3(0.38, 1.15, 2.05)),
        lookAt: wp.clone().add(new THREE.Vector3(0.32, 0.12, 0)),
      };
    },
  };
}

function buildGlbNpc(colliders, x, z, glbFile, label, id, role, ry = 0, customKind = 'npc', patrol = null) {
  const y = sampleIslandGround(x, z).height;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = ry;
  const hasPatrol = Array.isArray(patrol) && patrol.length >= 2;
  if (!hasPatrol) {
    colliders.addCircle(x, z, 0.42, y + 2.1);
  }

  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: 0xffcf6e, emissive: 0xebad57, emissiveIntensity: 0.75, roughness: 0.25 }),
  );
  marker.position.y = 2.6;
  group.add(marker);

  let mixer = null;
  let loadedRef = null;
  let activeAnim = 'idle';
  let patrolIdx = 0;
  let pauseTimer = 0.8 + (Math.abs(x) % 2.4);
  const npcSpeed = 2.15;

  const setAnim = name => {
    if (!loadedRef || activeAnim === name) return;
    activeAnim = name;
    loadedRef.play(name, 0.2);
  };

  const ready = loadAnimatedGlbCharacter(glbFile, { targetHeight: 2.05 })
    .then(loaded => {
      group.add(loaded.holder);
      mixer = loaded.mixer;
      loadedRef = loaded;
      loaded.play('idle', 0);
    })
    .catch(() => undefined);

  const npc = {
    id,
    kind: customKind,
    role,
    label,
    x,
    z,
    y,
    radius: 3.8,
    group,
    marker,
    ready,
    patrolling: hasPatrol,
    update: (dt, focusPos) => {
      mixer?.update(dt);
      const distPlayer = focusPos ? Math.hypot(focusPos.x - npc.x, focusPos.z - npc.z) : 99;
      if (distPlayer < 6.4 && focusPos) {
        const targetYaw = Math.atan2(focusPos.x - npc.x, focusPos.z - npc.z);
        let diff = targetYaw - group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        group.rotation.y += diff * Math.min(1, dt * 6);
        setAnim('emote-yes');
        return;
      }

      if (hasPatrol) {
        if (pauseTimer > 0) {
          pauseTimer -= dt;
          setAnim('idle');
          return;
        }
        const wp = patrol[patrolIdx];
        const dx = wp[0] - npc.x;
        const dz = wp[1] - npc.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.75) {
          patrolIdx = (patrolIdx + 1) % patrol.length;
          pauseTimer = 1.9 + ((patrolIdx * 0.7) % 1.6);
          setAnim('idle');
          return;
        }
        const step = Math.min(dist, npcSpeed * dt);
        npc.x += (dx / dist) * step;
        npc.z += (dz / dist) * step;
        npc.y = sampleIslandGround(npc.x, npc.z).height;
        group.position.set(npc.x, npc.y, npc.z);
        const moveYaw = Math.atan2(dx, dz);
        let diff = moveYaw - group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        group.rotation.y += diff * Math.min(1, dt * 7);
        setAnim('walk');
      } else {
        setAnim('idle');
      }
    },
    cameraPose: () => ({
      position: new THREE.Vector3(npc.x + 2.0, npc.y + 2.05, npc.z + 3.0),
      lookAt: new THREE.Vector3(npc.x, npc.y + 1.35, npc.z),
    }),
  };

  return npc;
}

function buildLanternNode(colliders, idx, x, z, regionName) {
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  colliders.addCircle(x, z, 0.34, y + 2.55);

  const ready = spawnGlbProp('lantern.glb', { targetHeight: 2.55 }).then(m => group.add(m));

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x617069,
    emissive: 0xffaa38,
    emissiveIntensity: 0.08,
    roughness: 0.3,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), coreMat);
  orb.position.y = 2.08;
  const glowAura = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffc66e,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  glowAura.position.y = 2.08;
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 22),
    new THREE.MeshBasicMaterial({ color: 0xebad57, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.08;
  group.add(orb, glowAura, halo);

  let isLit = false;
  function setLit(flag) {
    isLit = Boolean(flag);
    coreMat.color.setHex(isLit ? 0xffe49e : 0x617069);
    coreMat.emissiveIntensity = isLit ? 2.1 : 0.08;
    glowAura.material.opacity = isLit ? 0.32 : 0;
    halo.material.color.setHex(isLit ? 0x4fd19b : 0xebad57);
  }

  return {
    id: `lantern-${idx}`,
    lanternIdx: idx,
    kind: 'lantern',
    label: `Lentera ${String(idx + 1).padStart(2, '0')} · ${regionName}`,
    x,
    z,
    y,
    radius: 3.4,
    group,
    halo,
    ready,
    setLit,
    isLit: () => isLit,
  };
}

function buildArtifactNode(idx, x, z, title) {
  const y = sampleIslandGround(x, z).height;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const bobGroup = new THREE.Group();
  const ready = spawnGlbProp('chest.glb', { targetHeight: 0.88 }).then(chest => bobGroup.add(chest));
  group.add(bobGroup);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.045, 8, 22),
    new THREE.MeshBasicMaterial({ color: 0xf7d07a, transparent: true, opacity: 0.78 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.14;
  group.add(ring);

  let found = false;
  function setFound(flag) {
    found = Boolean(flag);
    group.visible = !found;
  }

  return {
    id: `artifact-${idx}`,
    artifactIdx: idx,
    kind: 'artifact',
    label: `Artefak · ${title}`,
    x,
    z,
    y,
    radius: 3.2,
    group,
    bobGroup,
    ring,
    ready,
    setFound,
    isFound: () => found,
  };
}

function buildToyboxProps(colliders) {
  const items = [];
  const brass = new THREE.MeshStandardMaterial({ color: 0xe3a844, roughness: 0.28, metalness: 0.72 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.82 });

  // 1. Sailing Ship moored off Southeast Harbor Pier
  const boatGrp = new THREE.Group();
  boatGrp.position.set(112, -0.04, 202);
  boatGrp.rotation.y = 0.55;
  const boatReady = spawnGlbProp('ship-medium.glb', { targetHeight: 7.8 }).then(ship => boatGrp.add(ship));
  items.push({ id: 'toy-boat', kind: 'toybox', label: 'Perahu Layar Phinisi Nusantara', x: 120, z: 198, y: 1.5, radius: 6.0, group: boatGrp, animMesh: boatGrp, pulse: 0, ready: boatReady });

  // 2. Gong Nusantara (West Observatory Island)
  const gx = -202, gz = 54, gy = sampleTerrainHeight(gx, gz);
  const gongGrp = new THREE.Group();
  gongGrp.position.set(gx, gy, gz);
  colliders.addBox(gx, gz, 1.1, 0.35, 0, gy + 2.2);
  for (const s of [-0.95, 0.95]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 8), wood);
    post.position.set(s, 1.05, 0);
    gongGrp.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.15, 0.15), wood);
  bar.position.y = 2.05;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.15, 20), brass);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 1.2;
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.94, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd175, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
  );
  wave.rotation.x = -Math.PI / 2;
  wave.position.y = 0.12;
  gongGrp.add(bar, disc, wave);
  items.push({ id: 'toy-gong', kind: 'toybox', label: 'Gong Nusantara', x: gx, z: gz, y: gy, radius: 3.8, group: gongGrp, animMesh: disc, wave, pulse: 0 });

  // 3. Teleskop Observasi (West Observatory Island)
  const tx = -212, tz = 48, ty = sampleTerrainHeight(tx, tz);
  const teleGrp = new THREE.Group();
  teleGrp.position.set(tx, ty, tz);
  colliders.addCircle(tx, tz, 0.45, ty + 1.8);
  const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.26, 1.3, 6), wood);
  tripod.position.y = 0.65;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.25, 10), brass);
  tube.rotation.z = 1.22;
  tube.position.y = 1.4;
  teleGrp.add(tripod, tube);
  items.push({ id: 'toy-telescope', kind: 'telescope', label: 'Teleskop Observasi Asia', x: tx, z: tz, y: ty, radius: 3.6, group: teleGrp, animMesh: tube, pulse: 0 });

  // 4. Kucing Kuil Maneki-neko (Northeast Tanjung Sakura)
  const cx = 192, cz = -62, cy = sampleTerrainHeight(cx, cz);
  const catGrp = new THREE.Group();
  catGrp.position.set(cx, cy, cz);
  colliders.addCircle(cx, cz, 0.45, cy + 1.4);
  const white = new THREE.MeshStandardMaterial({ color: 0xfaf4e4, roughness: 0.55 });
  const red = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.55 });
  const catBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.44, 6, 12), white);
  catBody.position.y = 0.56;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.055, 8, 16), red);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.76;
  catGrp.add(catBody, collar);
  items.push({ id: 'toy-cat', kind: 'toybox', label: 'Kucing Kuil Maneki-neko', x: cx, z: cz, y: cy, radius: 3.6, group: catGrp, animMesh: catGrp, pulse: 0 });

  // 5. Lonceng Angin (Northwest Windmill Highlands)
  const wx = -88, wz = -168, wy = sampleTerrainHeight(wx, wz);
  const windGrp = new THREE.Group();
  windGrp.position.set(wx, wy, wz);
  colliders.addCircle(wx, wz, 0.35, wy + 2.4);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8), wood);
  pole.position.y = 1.15;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.52, 10), brass);
  bell.position.set(0.4, 1.8, 0);
  windGrp.add(pole, bell);
  items.push({ id: 'toy-chime', kind: 'toybox', label: 'Lonceng Angin Stepa', x: wx, z: wz, y: wy, radius: 3.6, group: windGrp, animMesh: bell, pulse: 0 });

  return items;
}

export const LANTERN_COORDS = [
  { x: 14.0, z: 44.0, region: 'Alun-Alun Tenggara' },
  { x: -14.0, z: 44.0, region: 'Alun-Alun Barat Daya' },
  { x: 42.0, z: 22.0, region: 'Pasar Kuliner' },
  { x: 86.0, z: -12.0, region: 'Gerbang Jembatan Sakura' },
  { x: -48.0, z: 28.0, region: 'Kios Suvenir' },
  { x: -104.0, z: 34.0, region: 'Gerbang Jembatan Observatorium' },
  { x: 196.0, z: -74.0, region: 'Tanjung Sakura & Teh' },
  { x: -206.0, z: 36.0, region: 'Pulau Observatorium Barat' },
  { x: -88.0, z: -158.0, region: 'Dataran Tinggi Kincir' },
  { x: 146.0, z: 166.0, region: 'Pulau Dermaga Jalur Sutra' },
];

export const ARTIFACT_COORDS = [
  { x: 0, z: 4.0, title: 'Kompas Pelaut Nusantara' },
  { x: 72, z: 12, title: 'Kipas Lipat Ukiyo-e' },
  { x: 66, z: 74, title: 'Teko Teh Keramik Kyoto' },
  { x: -86, z: 54, title: 'Kerang Mutiara Raja Ampat' },
  { x: -64, z: -18, title: 'Canting Batik Emas' },
  { x: 24, z: 96, title: 'Astrolab Jalur Sutra' },
  { x: -24, z: 96, title: 'Sitar Miniatur Selatan' },
  { x: 232, z: -88, title: 'Pelana Kuda Stepa' },
  { x: -244, z: 52, title: 'Piring Keramik Samarkand' },
  { x: -134, z: -196, title: 'Lentera Kuningan Levant' },
  ...EXTRA_ARTIFACT_COORDS,
];

function createSnowflakeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(244,250,255,0.88)');
  grad.addColorStop(1, 'rgba(244,250,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCloudsAndSnow(scene, preset) {
  const fgSeeds = [
    [-175, 29, -135, 14.5, 1.15],
    [-85, 32, -165, 15.5, 0.95],
    [15, 30, -155, 16.0, 1.05],
    [110, 31, -145, 14.8, 0.92],
    [185, 29, -90, 14.0, 1.0],
    [-195, 28, -30, 15.2, 0.88],
    [-110, 34, -85, 13.8, 1.02],
    [-25, 33, -72, 14.6, 0.86],
    [65, 34, -68, 14.2, 0.94],
    [145, 32, -32, 14.8, 1.05],
    [-150, 31, 45, 15.0, 0.90],
    [-65, 35, 22, 13.4, 0.82],
    [22, 34, 18, 14.0, 0.88],
    [108, 33, 35, 14.5, 0.98],
    [192, 30, 58, 15.2, 1.04],
    [-125, 32, 128, 14.8, 0.92],
    [-30, 34, 108, 15.2, 0.85],
    [60, 33, 118, 14.6, 0.96],
    [148, 31, 135, 14.4, 1.0],
    [-188, 33, 125, 15.0, 0.9],
    [-55, 36, -12, 12.6, 0.78],
    [52, 36, -15, 12.8, 0.84],
    [0, 37, -118, 15.0, 0.9],
    [0, 37, 165, 15.5, 0.94],
  ];
  const bgSeeds = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 235 + (i % 3) * 16;
    bgSeeds.push([Math.cos(a) * r, 46 + (i % 4) * 5, Math.sin(a) * r, 18 + (i % 3) * 2.5, 0.85 + (i % 5) * 0.06]);
  }

  const fgClouds = createInstancedClouds(scene, preset, fgSeeds, {
    color: preset.cloudForeground ?? preset.cloud,
    emissive: preset.cloudForegroundEmissive ?? preset.cloudEmissive,
    emissiveIntensity: 0.32,
    opacity: preset.cloudFgOpacity ?? 1,
    transparent: true,
    depthWrite: false,
    speedScale: 1.15,
    renderOrder: 2,
  });
  const bgClouds = createInstancedClouds(scene, preset, bgSeeds, {
    color: preset.cloudBackground ?? 0xcfe2e8,
    emissive: preset.cloudBackgroundEmissive ?? 0xa9c9d6,
    emissiveIntensity: 0.3,
    opacity: preset.cloudBgOpacity ?? 0.9,
    transparent: true,
    depthWrite: false,
    speedScale: 0.5,
    renderOrder: 1,
  });
  const snowTex = createSnowflakeTexture();
  const gpuSnow = createGpuSnowPoints(scene, snowTex, 1050);

  return {
    cloudMat: fgClouds.cloudMat,
    cloudFgMat: fgClouds.cloudMat,
    cloudBgMat: bgClouds.cloudMat,
    snowTex,
    setSnowAmount: gpuSnow.setSnowAmount,
    update(dt, elapsed, focusPos, pixelRatio = 1) {
      fgClouds.update(dt, elapsed);
      bgClouds.update(dt, elapsed);
      gpuSnow.update(elapsed, focusPos, pixelRatio);
    },
    dispose() {
      fgClouds.dispose();
      bgClouds.dispose();
    },
  };
}

function registerBlenderHallDynamics(scene, colliders, hall, hearthFlames) {
  const { x, z, width: W, depth: D, doorWidth, floorH } = hall;
  const isMain = hall.id === 'grand-hall';
  const hw = W * 0.5;
  const hd = D * 0.5;
  const wallT = 0.72;
  const wallTop = floorH + 5.6;

  // Perimeter wall colliders leaving wide front doorway (+Z) completely open
  colliders.addBox(x, z - hd + wallT * 0.5, hw, wallT * 0.5, 0, wallTop);
  colliders.addBox(x - hw + wallT * 0.5, z, wallT * 0.5, hd, 0, wallTop);
  colliders.addBox(x + hw - wallT * 0.5, z, wallT * 0.5, hd, 0, wallTop);
  const sideW = Math.max(1.2, (W - doorWidth) * 0.5);
  colliders.addBox(x - hw + sideW * 0.5, z + hd - wallT * 0.5, sideW * 0.5, wallT * 0.5, 0, wallTop);
  colliders.addBox(x + hw - sideW * 0.5, z + hd - wallT * 0.5, sideW * 0.5, wallT * 0.5, 0, wallTop);
  // Hearth & central table colliders
  colliders.addBox(x, z - hd + 1.4, 2.0, 0.95, 0, floorH + 3.2);
  colliders.addBox(x, z + 0.2, isMain ? 2.1 : 1.5, isMain ? 1.15 : 1.0, 0, floorH + 1.6);

  // Crackling animated hearth flame matching Blender stone fireplace (lit by shared dynamic interior light)
  const fxGrp = new THREE.Group();
  fxGrp.position.set(x, floorH, z);
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffd56e,
    emissive: 0xff6e1a,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.15, 7), flameMat);
  flame.position.set(0, 0.92, -hd + 1.85);
  fxGrp.add(flame);
  scene.add(fxGrp);
  hearthFlames.push({ flame, light: null, x, y: floorH + 2.2, z: z - hd + 2.55, phase: x * 0.1 });

  return {
    id: `interior-${hall.id}`,
    kind: isMain ? 'daily-board' : 'tea',
    label: isMain ? 'Museum Artefak & Papan Misi Balai Agung' : 'Upacara Teh & Aksara Rumah Sakura',
    x,
    z: z + 0.2,
    y: floorH + 0.14,
    radius: 3.8,
    group: fxGrp,
    animMesh: flame,
    pulse: 0,
  };
}

function registerBlenderWorldCollidersAndExtras(scene, colliders, hearthFlames) {
  const g = new THREE.Group();
  scene.add(g);

  // 1. Bridge guardrails
  for (const br of BRIDGES) {
    const len = br.b - br.a;
    const mid = (br.a + br.b) * 0.5;
    const { yA, yB } = getBridgeEndpoints(br);
    const railOffset = br.halfW + 0.14;
    const maxBridgeH = Math.max(yA, yB) + br.arch + 1.5;
    for (const side of [-1, 1]) {
      if (br.axis === 'x') colliders.addBox(mid, br.fixed + side * railOffset, len * 0.48, 0.18, 0, maxBridgeH);
      else colliders.addBox(br.fixed + side * railOffset, mid, 0.18, len * 0.48, 0, maxBridgeH);
    }
  }

  // 2. Torii pillars at East Sakura Island entrance
  const toriiY = sampleTerrainHeight(124, 0);
  colliders.addCircle(124, -2.4, 0.42, toriiY + 5.2);
  colliders.addCircle(124, 2.4, 0.42, toriiY + 5.2);

  // 3. Central Plaza Fountain + Festival Banners
  const centerY = sampleTerrainHeight(0, 0);
  void placeProp(g, 'fountain.glb', { x: 0, z: 0, y: centerY, scale: 2.8 });
  colliders.addCircle(0, 0, 2.8, centerY + 1.6);

  const plazaBanners = [
    ['banner-red.glb', 8.8, -8.8, Math.PI / 4],
    ['banner-green.glb', -8.8, -8.8, -Math.PI / 4],
    ['banner-red.glb', 8.8, 8.8, -Math.PI / 4],
    ['banner-green.glb', -8.8, 8.8, Math.PI / 4],
  ];
  plazaBanners.forEach(([file, bx, bz, bry]) => {
    void placeProp(g, file, { x: bx, z: bz, ry: bry, targetHeight: 3.4 });
    colliders.addCircle(bx, bz, 0.45, sampleTerrainHeight(bx, bz) + 3.4);
  });

  // 4. Village Building Colliders (matching build_festival_island.py footprints)
  const buildingFootprints = [
    [-24, -48, 2.8], [24, -48, 3.1], [-46, -54, 2.5], [46, -54, 2.8],
    [-24, 46, 2.5], [24, 46, 3.2], [48, -20, 3.1], [64, -32, 2.5],
    [52, 26, 2.5], [60, 48, 2.5], [-50, 28, 3.0], [-52, -22, 2.5],
    [-68, -34, 2.9], [-56, 50, 2.5], [0, -162, 3.0], [-16, -148, 2.5],
    [16, -148, 2.5], [-16, 156, 3.1], [16, 156, 3.1], [164, 16, 2.5],
    [-144, 18, 2.5], [-164, -12, 3.9], [-156, -22, 2.4], [14, 24, 1.5], [-16, -54, 1.5],
  ];
  for (const [bx, bz, br] of buildingFootprints) {
    colliders.addBox(bx, bz, br, br, 0, sampleTerrainHeight(bx, bz) + 9.0);
  }

  // 5. Key Rock & Tree Trunk Colliders
  const natureCircles = [
    [16, -14, 1.0], [-16, -14, 1.1], [72, 38, 1.2], [-76, 14, 1.2],
    [176, -6, 1.2], [-176, 6, 1.3], [22, -162, 1.1], [-22, 162, 1.2],
    [48, -62, 1.3], [-48, -62, 1.3],
    [28, -36, 1.4], [-32, -36, 1.4], [18, -14, 0.9], [-18, -14, 0.9],
    [20, 18, 0.9], [-20, 18, 0.9], [136, -18, 1.4], [168, -14, 1.4],
  ];
  for (const [nx, nz, nr] of natureCircles) {
    colliders.addCircle(nx, nz, nr, sampleTerrainHeight(nx, nz) + 6.0);
  }

  // 6. Grand Enterable Hall interior dynamics, colliders & interactables
  return GRAND_HALLS.map(h => registerBlenderHallDynamics(scene, colliders, h, hearthFlames));
}

function enhanceTerrainMaterial(mat, snowUniform) {
  if (!mat || mat.userData._mgTerrainEnhanced) return;
  mat.userData._mgTerrainEnhanced = true;
  mat.roughness = 0.88;
  mat.metalness = 0.0;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uSnowCover = snowUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vMgWPos;
varying vec3 vMgWNorm;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vec4 mgWp = modelMatrix * vec4(transformed, 1.0);
vMgWPos = mgWp.xyz;
vMgWNorm = normalize(mat3(modelMatrix) * objectNormal);`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uSnowCover;
varying vec3 vMgWPos;
varying vec3 vMgWNorm;
float mgHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float mgNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mgHash(i), mgHash(i + vec2(1.0, 0.0)), f.x),
    mix(mgHash(i + vec2(0.0, 1.0)), mgHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 xz = vMgWPos.xz;
  float nMed = mgNoise(xz * 0.48);
  float nFine = mgNoise(xz * 2.35);
  float nMicro = mgNoise(xz * 6.8);

  // 1. Crisp hand-laid cobblestone & sandstone pavers on roads & plazas
  float warmPath = smoothstep(0.025, 0.12, diffuseColor.r - diffuseColor.g) * smoothstep(1.15, 1.55, vMgWPos.y);
  if (warmPath > 0.01) {
    vec2 cobUv = xz * 0.82;
    float row = floor(cobUv.y);
    cobUv.x += mod(row, 2.0) * 0.48;
    vec2 cell = floor(cobUv);
    vec2 f = fract(cobUv);
    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    float stoneMask = smoothstep(0.045, 0.13, edge + (nFine - 0.5) * 0.05);
    float stoneTint = 0.88 + 0.22 * mgHash(cell);
    vec3 stoneCol = diffuseColor.rgb * stoneTint * (0.94 + 0.12 * nMicro);
    vec3 mortarCol = mix(diffuseColor.rgb * vec3(0.58, 0.56, 0.48), vec3(0.76, 0.84, 0.92), uSnowCover * 0.58);
    vec3 paved = mix(mortarCol, stoneCol, stoneMask);
    diffuseColor.rgb = mix(diffuseColor.rgb, paved, warmPath * 0.88);
  }

  // 2. Stylized painted grass brushstrokes & sunlit meadow patches
  float lushGrass = smoothstep(0.015, 0.10, diffuseColor.g - diffuseColor.r) * smoothstep(0.82, 0.94, vMgWNorm.y);
  if (lushGrass > 0.01) {
    float meadowPatch = smoothstep(0.28, 0.76, mgNoise(xz * 0.16));
    float bladeGrain = (nMicro - 0.5) * 0.18 + (nFine - 0.5) * 0.14;
    vec3 sunTip = diffuseColor.rgb * vec3(1.12, 1.10, 0.92);
    vec3 coolShade = diffuseColor.rgb * vec3(0.72, 0.86, 0.80);
    vec3 painted = mix(coolShade, sunTip, meadowPatch) * (1.0 + bladeGrain);
    diffuseColor.rgb = mix(diffuseColor.rgb, painted, lushGrass * 0.92);
  }

  // 3. Layered stratified cliff rock ledges on steep slopes
  float cliffAmt = smoothstep(0.90, 0.72, vMgWNorm.y) * smoothstep(0.5, 1.4, vMgWPos.y);
  if (cliffAmt > 0.01) {
    float strata = sin(vMgWPos.y * 3.6 + nMed * 2.8) * 0.5 + 0.5;
    vec3 rockDark = vec3(0.18, 0.19, 0.21);
    vec3 rockLight = vec3(0.40, 0.41, 0.43);
    vec3 cliffCol = mix(rockDark, rockLight, strata * 0.72 + nFine * 0.28);
    diffuseColor.rgb = mix(diffuseColor.rgb, cliffCol, cliffAmt * 0.88);
  }

  // 4. Golden rippled beach sand & glistening wet shoreline
  float beachAmt = (1.0 - smoothstep(0.65, 1.45, vMgWPos.y)) * smoothstep(-0.35, 0.20, vMgWPos.y);
  if (beachAmt > 0.01) {
    float ripple = sin((xz.x * 2.2 + xz.y * 2.0) + nFine * 3.2) * 0.055;
    float wet = 1.0 - smoothstep(0.0, 0.45, vMgWPos.y);
    vec3 sandCol = diffuseColor.rgb * (1.0 + ripple) * mix(1.0, 0.74, wet);
    diffuseColor.rgb = mix(diffuseColor.rgb, sandCol, beachAmt);
  }

  // 5. Sparkling winter snow blanket & snowdrifts across meadows, hills, cliffs & cobblestone borders!
  if (uSnowCover > 0.02) {
    float snowDrift = mgNoise(xz * 0.11) * 0.62 + nMed * 0.38;
    float elevBoost = smoothstep(1.35, 5.2, vMgWPos.y) * 0.36;
    float flatSnow = smoothstep(0.68, 0.92, vMgWNorm.y);
    float aboveShore = smoothstep(0.95, 1.55, vMgWPos.y);
    float rawSnow = smoothstep(0.32, 0.68, snowDrift + elevBoost) * flatSnow * aboveShore;
    // Keep center of cobblestone paths walkable with soft snow dusting along edges
    float roadClear = 1.0 - warmPath * 0.72;
    float snowMask = clamp(rawSnow * roadClear * uSnowCover, 0.0, 0.96);
    float sparkle = pow(mgHash(floor(xz * 14.0)), 14.0) * 0.35;
    vec3 snowCol = mix(vec3(0.76, 0.84, 0.93), vec3(0.95, 0.98, 1.0), smoothstep(0.3, 0.8, nFine) * 0.65 + 0.35) + vec3(sparkle);
    diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, snowMask);
  }
}`);
  };
  mat.needsUpdate = true;
}

function createSnowdrifts(scene) {
  // Sculpted pillowy 3D snowdrift mound geometry (shaded snow-white top -> cool ice-blue base)
  const geo = new THREE.SphereGeometry(1.0, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(0xf4f9ff);
  const cBase = new THREE.Color(0xbad0e6);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const wave = 1 + Math.sin(x * 3.1 + z * 2.4) * 0.16;
    x *= 1.55 * wave;
    z *= 1.05 * wave;
    y *= 0.48 * (1 + Math.cos(x * 1.8) * 0.12);
    pos.setXYZ(i, x, y, z);
    tmp.copy(cBase).lerp(cTop, Math.min(1, y / 0.44));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.02,
  });

  // Curated hero snowdrifts around Balai Agung (0, -18), Plaza (0, 32) & outer islands
  const slots = [
    [-16, -24, 1.45, 0.2], [16, -24, 1.45, -0.25],
    [-16, -12, 1.5, 1.4], [16, -12, 1.5, -1.3],
    [-14, 20, 1.3, 0.6], [14, 20, 1.35, -0.6],
    [-14, 44, 1.25, -0.5], [14, 44, 1.25, 0.5],
    [40, 26, 1.2, 0.4], [-48, 28, 1.2, -0.4],
    [172, -62, 1.35, 0.2], [192, -88, 1.4, -0.2],
    [-92, -164, 1.35, 0.4], [-116, -188, 1.4, -0.4],
    [-202, 34, 1.35, 0.1], [-238, 38, 1.35, -0.1],
    [152, 168, 1.3, 0.3], [178, 192, 1.3, -0.3],
  ];

  let seed = 8831;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const zones = ISLANDS.map((isl, idx) => ({
    cx: isl.x,
    cz: isl.z,
    rx: isl.rx * 0.9,
    rz: isl.rz * 0.9,
    count: idx === 0 ? 150 : 42,
  }));
  for (const z of zones) {
    let added = 0;
    for (let i = 0; i < z.count * 5 && added < z.count; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand());
      const x = z.cx + Math.cos(a) * z.rx * r;
      const zc = z.cz + Math.sin(a) * z.rz * r;
      if (Math.hypot(x, zc - 32) < 14.0 || isInsideGrandHall(x, zc)) continue;
      if (samplePathFactor(x, zc) > 0.32) continue;
      const h = sampleTerrainHeight(x, zc);
      if (h < 1.35) continue;
      slots.push([x, zc, 1.05 + rand() * 1.55, rand() * Math.PI * 2]);
      added++;
    }
  }

  const inst = new THREE.InstancedMesh(geo, mat, slots.length);
  const dummy = new THREE.Object3D();
  slots.forEach(([x, z, s, ry], idx) => {
    const h = sampleTerrainHeight(x, z);
    dummy.position.set(x, h - 0.1, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s * (0.72 + (idx % 4) * 0.14), s * (0.85 + (idx % 3) * 0.12));
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.receiveShadow = true;
  scene.add(inst);

  return {
    mesh: inst,
    maxCount: slots.length,
    setCoverage(ratio = 1.0) {
      const r = Math.max(0, Math.min(1, Number(ratio) || 0));
      inst.count = Math.round(slots.length * r);
      inst.visible = inst.count > 0;
    },
  };
}

function createLivingMeadow(scene) {
  const positions = [];
  const normals = [];
  const colors = [];
  const cRoot = new THREE.Color(0x529446);
  const cTip = new THREE.Color(0xb6e86b);
  const blades = [
    [0, 0, 0.16, 0.56, 0.11],
    [2.09, 0.04, 0.15, 0.48, -0.09],
    [4.18, -0.04, 0.15, 0.52, 0.08],
  ];
  for (const [ang, ox, w, h, lean] of blades) {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const x0 = ox - ca * w;
    const z0 = -sa * w;
    const x1 = ox + ca * w;
    const z1 = sa * w;
    const xm = ox + lean * ca;
    const zm = lean * sa;
    const xm2 = ox + lean * 2.1 * ca;
    const zm2 = lean * 2.1 * sa;
    const addTri = (a, b, c, caCol, cbCol, ccCol) => {
      positions.push(...a, ...b, ...c);
      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      colors.push(caCol.r, caCol.g, caCol.b, cbCol.r, cbCol.g, cbCol.b, ccCol.r, ccCol.g, ccCol.b);
    };
    const cMid = cRoot.clone().lerp(cTip, 0.52);
    const bL = [x0, 0, z0];
    const bR = [x1, 0, z1];
    const mL = [xm - ca * w * 0.55, h * 0.52, zm - sa * w * 0.55];
    const mR = [xm + ca * w * 0.55, h * 0.52, zm + sa * w * 0.55];
    const tip = [xm2, h, zm2];
    addTri(bL, bR, mR, cRoot, cRoot, cMid);
    addTri(bL, mR, mL, cRoot, cMid, cMid);
    addTri(mL, mR, tip, cMid, cMid, cTip);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const windUniform = { value: 0 };
  const grassMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  grassMat.onBeforeCompile = shader => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float tipW = clamp(position.y / 0.65, 0.0, 1.0);
vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float gust = sin(uWindTime * 2.1 + instOrigin.x * 0.24 + instOrigin.z * 0.18) * 0.14
           + cos(uWindTime * 3.4 - instOrigin.x * 0.45) * 0.05;
transformed.x += gust * tipW * tipW;
transformed.z += gust * 0.55 * tipW * tipW;`);
  };

  const flowerGeo = new THREE.ConeGeometry(0.16, 0.12, 5);
  flowerGeo.rotateX(Math.PI);
  flowerGeo.translate(0, 0.46, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const grassSlots = [];
  const flowerSlots = [];
  const flowerPalette = [
    new THREE.Color(0xffc947),
    new THREE.Color(0xfff4c4),
    new THREE.Color(0xffa6c4),
    new THREE.Color(0xc5abff),
    new THREE.Color(0xff8c66),
  ];

  const zones = ISLANDS.map((isl, idx) => ({
    cx: isl.x,
    cz: isl.z,
    rx: isl.rx * 0.92,
    rz: isl.rz * 0.92,
    attempts: idx === 0 ? 3200 : 820,
  }));

  for (const z of zones) {
    for (let i = 0; i < z.attempts; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand());
      const x = z.cx + Math.cos(ang) * z.rx * rad;
      const zc = z.cz + Math.sin(ang) * z.rz * rad;
      if (Math.hypot(x, zc - 32) < 13.5) continue;
      if (isInsideGrandHall(x, zc)) continue;
      if (samplePathFactor(x, zc) > 0.24) continue;
      const h = sampleTerrainHeight(x, zc);
      if (h < 1.32 || h > 9.5) continue;
      const slope = Math.hypot(sampleTerrainHeight(x + 1.0, zc) - h, sampleTerrainHeight(x, zc + 1.0) - h);
      if (slope > 0.58) continue;

      const s = 0.78 + rand() * 0.82;
      const ry = rand() * Math.PI * 2;
      grassSlots.push([x, h - 0.04, zc, s, ry]);
      if (rand() < 0.24 && flowerSlots.length < 850) {
        flowerSlots.push([x + (rand() - 0.5) * 0.4, h - 0.02, zc + (rand() - 0.5) * 0.4, 0.8 + rand() * 0.65, ry, Math.floor(rand() * flowerPalette.length)]);
      }
      if (grassSlots.length >= 2900) break;
    }
  }

  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassSlots.length);
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerSlots.length);
  const dummy = new THREE.Object3D();
  const tintTmp = new THREE.Color();

  grassSlots.forEach(([x, y, z, s, ry], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s * (0.85 + (idx % 5) * 0.09), s);
    dummy.updateMatrix();
    grassInst.setMatrixAt(idx, dummy.matrix);
    tintTmp.setHex(idx % 4 === 0 ? 0xd9f2a8 : (idx % 3 === 0 ? 0xbce692 : 0xffffff));
    grassInst.setColorAt(idx, tintTmp);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.receiveShadow = true;

  flowerSlots.forEach(([x, y, z, s, ry, cIdx], idx) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(idx, dummy.matrix);
    flowerInst.setColorAt(idx, flowerPalette[cIdx]);
  });
  flowerInst.instanceMatrix.needsUpdate = true;
  if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;

  scene.add(grassInst, flowerInst);

  return {
    update(elapsed) {
      windUniform.value = elapsed;
    },
    setDensity(ratio = 1.0) {
      const r = Math.max(0.15, Math.min(1, Number(ratio) || 1));
      grassInst.count = Math.round(grassSlots.length * r);
      flowerInst.count = Math.round(flowerSlots.length * r);
    },
  };
}

function attachBlenderWorldHooks(worldRoot, roofGroups, spinningWheels, cullables, snowUniform) {
  const cutoutMap = new Map([
    ['Cutout_grand_hall', GRAND_HALLS[0]],
    ['Cutout_sakura_house', GRAND_HALLS[1]],
  ]);
  worldRoot.updateMatrixWorld(true);

  worldRoot.traverse(obj => {
    if (obj.isMesh && obj.name.includes('Terrain_Archipelago')) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => enhanceTerrainMaterial(m, snowUniform));
    }
    if (cutoutMap.has(obj.name)) {
      prepareCutoutGroup(obj);
      roofGroups.push({ hall: cutoutMap.get(obj.name), roofGrp: obj, opacity: 1 });
    }
    if (obj.isMesh && obj.name.includes('building_windmill_top_fan')) {
      spinningWheels.push({ pivot: obj, axis: 'z', speed: 0.78 });
    } else if (obj.isMesh && obj.name.includes('building_watermill_wheel')) {
      spinningWheels.push({ pivot: obj, axis: 'x', speed: 0.95 });
    }
  });

  const keepPredicate = obj => (
    cutoutMap.has(obj.name)
    || obj.name.includes('Terrain_Archipelago')
    || obj.name.includes('building_windmill_top_fan')
    || obj.name.includes('building_watermill_wheel')
  );
  const mergeResult = mergeStaticWorldByIslandAndMaterial(worldRoot, {
    islands: ISLANDS,
    keepPredicate,
  });

  for (const [islandId, grp] of mergeResult.islandGroups.entries()) {
    const isl = ISLANDS.find(item => item.id === islandId) || ISLANDS[0];
    cullables.push({
      obj: grp,
      x: isl.x,
      y: isl.baseH + 6,
      z: isl.z,
      radius: Math.max(isl.rx, isl.rz) + 28,
      isIslandChunk: true,
    });
  }
  return mergeResult.stats;
}

export function createFestivalWorld3D({
  canvas,
  litLanternIds = [],
  foundArtifactIds = [],
  skyMood = 'pagi',
  weatherMode = 'berawan',
  snowEnabled = true,
  graphics = null,
  onContextLost = null,
  onContextRestored = null,
}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy?.() || 1);
  const resolveDpr = scaleVal => {
    const nativeDpr = window.devicePixelRatio || 1;
    if (scaleVal === 'auto' || scaleVal == null) return Math.min(1.25, nativeDpr);
    const num = Number(scaleVal) || 1.0;
    return Math.min(2.5, Math.max(0.6, Math.min(nativeDpr, 2) * num));
  };
  let currentDpr = resolveDpr(graphics?.renderScale ?? 'auto');
  renderer.setPixelRatio(currentDpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const handleCtxLost = event => {
    event.preventDefault();
    onContextLost?.();
  };
  const handleCtxRestored = () => {
    onContextRestored?.();
  };
  canvas?.addEventListener?.('webglcontextlost', handleCtxLost, false);
  canvas?.addEventListener?.('webglcontextrestored', handleCtxRestored, false);

  let currentSkyMood = ['pagi', 'senja', 'malam'].includes(skyMood) ? skyMood : 'pagi';
  let currentWeather = ['berawan', 'cerah'].includes(weatherMode) ? weatherMode : 'berawan';
  let currentSnowEnabled = Boolean(snowEnabled);

  const resolveSkyPreset = () => resolveSkyTarget(currentWeather, currentSkyMood);

  const scene = new THREE.Scene();
  const preset = resolveSkyPreset();
  scene.background = new THREE.Color(preset.fog);
  scene.fog = new THREE.FogExp2(preset.fog, 0.0018);

  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.25, 1100);

  const hemiLight = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGnd, preset.hemiInt);
  const sunLight = new THREE.DirectionalLight(preset.sun, preset.sunInt);
  sunLight.position.set(preset.sunDir.x * 90, preset.sunDir.y * 90, preset.sunDir.z * 90);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 210;
  let shadowBound = 46;
  let shadowMapDim = 1024;
  sunLight.shadow.camera.left = -shadowBound;
  sunLight.shadow.camera.right = shadowBound;
  sunLight.shadow.camera.top = shadowBound;
  sunLight.shadow.camera.bottom = -shadowBound;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;

  const fillLight = new THREE.DirectionalLight(0xd8e8fa, preset.fillInt);
  fillLight.position.set(-34, 28, -28);
  const nearestLanternLight = new THREE.PointLight(0xffb44c, 0, 22, 1.7);
  const nearestHearthLight = new THREE.PointLight(0xff9b42, 0, 28, 1.45);
  scene.add(hemiLight, sunLight, sunLight.target, fillLight, nearestLanternLight, nearestHearthLight);

  const snowUniform = { value: (currentWeather === 'berawan' && currentSnowEnabled) ? (graphics?.snowAmount ?? 0.85) : 0 };
  const skyDome = createSkyDomeAndStars(scene, preset);
  const atmosphere = createCloudsAndSnow(scene, preset);
  const ocean = createAnimatedOcean(scene, preset);
  const livingMeadow = createLivingMeadow(scene);
  const snowdrifts = createSnowdrifts(scene);

  const colliders = createColliderWorld();
  const spinningWheels = [];
  const windowGlowMats = [];
  const roofGroups = [];
  const hearthFlames = [];
  const cullables = [];

  // Build 100% redesigned 2x (840x840) crescent archipelago + 6 enlarged walk-in houses
  const mountedWorldRoot = new THREE.Group();
  mountedWorldRoot.name = 'Archipelago_WorldRoot';
  scene.add(mountedWorldRoot);
  const sculptedTerrain = createSculptedTerrainGroup(snowUniform);
  mountedWorldRoot.add(sculptedTerrain.group);
  const village = populateBigVillage(mountedWorldRoot, colliders, spinningWheels, windowGlowMats, roofGroups, hearthFlames);
  const hallInteractables = village.hallInteractables;

  const museumExhibits = createMuseumExhibits(scene, GRAND_HALLS[0], foundArtifactIds);
  const sparkRun = createSparkGlideRun(scene, sampleTerrainHeight);
  const fireworks = createFestivalFireworks(scene);
  const fauna = createLivingFauna(scene);
  const catapults = createCatapults(scene, colliders, sampleIslandGround);
  const oceanBoundary = createOceanBoundaryRing(scene, OCEAN_BOUNDARY_RADIUS);
  const seatBundle = createSittableSeats(scene, colliders, sampleIslandGround, spawnGlbProp);
  const seats = seatBundle.seats;
  seats.forEach(s => {
    cullables.push({ obj: s.group, x: s.x, y: s.y + 0.6, z: s.z, radius: 3.0 });
  });
  catapults.items.forEach(c => {
    cullables.push({ obj: c.group, x: c.x, y: c.y + 1.5, z: c.z, radius: 6.0 });
  });

  const perfStats = {
    fps: 60,
    visibleObjects: 0,
    culledObjects: 0,
    totalObjects: 0,
    drawCalls: 0,
    triangles: 0,
    mergedSourceMeshes: 0,
    mergedDrawCalls: 0,
  };

  const worldMountReady = village.ready.then(() => {
    mountedWorldRoot.updateMatrixWorld(true);
    const keepPredicate = obj => (
      obj.name.startsWith('Cutout_')
      || obj.name.includes('Terrain_Archipelago')
      || obj.name.includes('building_windmill_top_fan')
    );
    const mergeResult = mergeStaticWorldByIslandAndMaterial(mountedWorldRoot, {
      islands: ISLANDS,
      keepPredicate,
    });
    for (const [islandId, grp] of mergeResult.islandGroups.entries()) {
      const isl = ISLANDS.find(item => item.id === islandId) || ISLANDS[0];
      cullables.push({
        obj: grp,
        x: isl.x,
        y: isl.baseH + 6,
        z: isl.z,
        radius: Math.max(isl.rx, isl.rz) + 34,
        isIslandChunk: true,
      });
    }
    perfStats.mergedSourceMeshes = mergeResult.stats.sourceMeshes;
    perfStats.mergedDrawCalls = mergeResult.stats.mergedDrawCalls;
    setTextureAnisotropyByPreset(mountedWorldRoot, gfxState.preset, maxAniso);
  });

  const kitchenStall = buildRamenStall3D(colliders);
  const souvenirKiosk = buildSouvenirKiosk3D(colliders);
  scene.add(kitchenStall.group, souvenirKiosk.group);
  cullables.push({ obj: kitchenStall.group, x: kitchenStall.x, y: kitchenStall.y + 2, z: kitchenStall.z, radius: 6.5 });
  cullables.push({ obj: souvenirKiosk.group, x: souvenirKiosk.x, y: souvenirKiosk.y + 2, z: souvenirKiosk.z, radius: 6.5 });

  const npcs = [
    buildGlbNpc(colliders, 0, 12.0, 'char-nara.glb', 'Nara · Pemandu Desa Festival', 'npc-nara', 'guide', 0),
    buildGlbNpc(colliders, -18.0, 46.0, 'char-witness-0.glb', 'Saksi 1 · Pedagang Rempah Bazar', 'npc-witness-0', 'witness', 0.4, 'npc', [[-18, 46], [-34, 34], [-22, 18], [-8, 36]]),
    buildGlbNpc(colliders, 136.0, 178.0, 'char-witness-1.glb', 'Saksi 2 · Nakhoda Dermaga', 'npc-witness-1', 'witness', 0.8, 'npc', [[136, 178], [154, 166], [146, 192], [128, 194]]),
    buildGlbNpc(colliders, 66.0, -4.0, 'char-witness-2.glb', 'Saksi 3 · Penjaga Gerbang Timur', 'npc-witness-2', 'witness', -0.9, 'npc', [[66, -4], [84, -14], [74, 12], [54, 8]]),
    buildGlbNpc(colliders, -192.0, 34.0, 'char-witness-3.glb', 'Saksi 4 · Kurator Observatorium', 'npc-witness-3', 'witness', 1.1, 'npc', [[-192, 34], [-208, 44], [-202, 20], [-182, 24]]),
    ...OUTER_NPC_SPECS.map(s => buildGlbNpc(colliders, s.x, s.z, s.file, s.label, s.id, s.kind, s.ry, s.kind, s.patrol || null)),
  ];
  npcs.forEach(n => {
    scene.add(n.group);
    const entry = { obj: n.group, x: n.x, y: n.y + 1.5, z: n.z, radius: 5.5 };
    n._cullEntry = entry;
    cullables.push(entry);
  });

  const lanterns = LANTERN_COORDS.map((c, idx) => {
    const node = buildLanternNode(colliders, idx, c.x, c.z, c.region);
    node.setLit(litLanternIds.includes(node.id));
    scene.add(node.group);
    cullables.push({ obj: node.group, x: node.x, y: node.y + 1.5, z: node.z, radius: 4.0 });
    return node;
  });

  const artifacts = ARTIFACT_COORDS.map((c, idx) => {
    const node = buildArtifactNode(idx, c.x, c.z, c.title);
    node.setFound(foundArtifactIds.includes(node.id));
    scene.add(node.group);
    cullables.push({ obj: node.group, x: node.x, y: node.y + 1.0, z: node.z, radius: 3.5, isForceHidden: () => node.isFound() });
    return node;
  });

  const extraToyboxes = createExtraToyboxes(scene, colliders, sampleTerrainHeight);
  const toyboxes = [...buildToyboxProps(colliders), ...extraToyboxes, ...hallInteractables];
  toyboxes.forEach(t => { if (!t.group.parent) scene.add(t.group); });

  const skyLanterns = [];
  const skyLanternGeo = new THREE.CylinderGeometry(0.28, 0.22, 0.56, 8);
  const skyLanternMat = new THREE.MeshBasicMaterial({ color: 0xffcf73 });

  function launchSkyLanterns(x, y, z, count = 4) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(skyLanternGeo, skyLanternMat);
      m.position.set(x + (Math.random() - 0.5) * 1.4, y + 1.5 + i * 0.4, z + (Math.random() - 0.5) * 1.4);
      scene.add(m);
      skyLanterns.push({ mesh: m, speed: 1.3 + Math.random() * 1.1, drift: Math.random() * Math.PI * 2, life: 16 });
    }
  }

  const gfxState = {
    preset: 'medium',
    renderScale: 'auto',
    shadowQuality: 'medium',
    detailDensity: 0.7,
    viewDistance: 320,
    backCull: true,
    snowAmount: 0.85,
  };
  let lastSizeW = 1280;
  let lastSizeH = 720;

  function syncWeatherSnow() {
    const isSnowWeather = currentWeather === 'berawan' && currentSnowEnabled;
    const snowRatio = isSnowWeather ? Math.max(0, Math.min(1, Number(gfxState.snowAmount ?? 0.85))) : 0;
    snowUniform.value = snowRatio;
    atmosphere.setSnowAmount(snowRatio * (0.4 + 0.6 * (gfxState.detailDensity || 1)));
    snowdrifts.setCoverage(snowRatio * (gfxState.detailDensity || 1));
  }

  function applyGraphicsSettings(next = {}) {
    Object.assign(gfxState, next);
    currentDpr = resolveDpr(gfxState.renderScale);
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(lastSizeW, lastSizeH, false);

    const sq = gfxState.shadowQuality || 'medium';
    if (sq === 'off') {
      renderer.shadowMap.enabled = false;
      sunLight.castShadow = false;
    } else {
      renderer.shadowMap.enabled = true;
      sunLight.castShadow = true;
      shadowMapDim = sq === 'ultra' ? 4096 : (sq === 'high' ? 2048 : 1024);
      shadowBound = sq === 'ultra' ? 78 : (sq === 'high' ? 62 : 46);
      if (sunLight.shadow.mapSize.x !== shadowMapDim) {
        sunLight.shadow.map?.dispose?.();
        sunLight.shadow.map = null;
        sunLight.shadow.mapSize.set(shadowMapDim, shadowMapDim);
      }
      sunLight.shadow.camera.left = -shadowBound;
      sunLight.shadow.camera.right = shadowBound;
      sunLight.shadow.camera.top = shadowBound;
      sunLight.shadow.camera.bottom = -shadowBound;
      sunLight.shadow.camera.updateProjectionMatrix();
    }

    const vd = Math.max(120, Math.min(640, Number(gfxState.viewDistance) || 320));
    camera.far = Math.max(1100, vd + 360);
    camera.updateProjectionMatrix();
    const fogD = vd <= 180 ? 0.0038 : (vd <= 300 ? 0.0022 : (vd <= 440 ? 0.00145 : 0.0011));
    scene.fog.density = fogD;
    if (ocean.waterMat.uniforms?.uFogDensity) ocean.waterMat.uniforms.uFogDensity.value = fogD;

    livingMeadow.setDensity(gfxState.detailDensity);
    syncWeatherSnow();
    if (mountedWorldRoot) setTextureAnisotropyByPreset(mountedWorldRoot, gfxState.preset, maxAniso);

    if (!gfxState.backCull) {
      for (const c of cullables) {
        c.obj.visible = !(c.isForceHidden?.());
      }
    }
  }
  applyGraphicsSettings(graphics || gfxState);

  const interactables = [
    kitchenStall,
    souvenirKiosk,
    museumExhibits.interactable,
    ...catapults.items,
    ...seats,
    ...npcs,
    ...lanterns,
    ...artifacts,
    ...toyboxes,
  ];
  let targetSky = resolveSkyPreset();
  let nightFactor = targetSky.night;
  const tmpColor = new THREE.Color();
  const sunDirCur = new THREE.Vector3(preset.sunDir.x, preset.sunDir.y, preset.sunDir.z).normalize();
  const sunDirGoal = new THREE.Vector3();

  const cullFrustum = new THREE.Frustum();
  const cullProjMatrix = new THREE.Matrix4();
  const cullSphere = new THREE.Sphere();
  let catapultCb = null;
  const camForward = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();
  const rayNdc = new THREE.Vector2();
  let fpsAccum = 0;
  let fpsFrames = 0;
  let ambientLanternTimer = 0;
  let sparkCollectCb = null;

  function updateViewCulling(focusPos) {
    perfStats.totalObjects = cullables.length;
    if (!gfxState.backCull) {
      perfStats.visibleObjects = cullables.length;
      perfStats.culledObjects = 0;
      return;
    }
    camera.updateMatrixWorld();
    cullProjMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    cullFrustum.setFromProjectionMatrix(cullProjMatrix);
    camera.getWorldDirection(camForward);
    const fwdLen = Math.hypot(camForward.x, camForward.z) || 1;
    const fx = camForward.x / fwdLen;
    const fz = camForward.z / fwdLen;
    const camX = camera.position.x;
    const camZ = camera.position.z;
    const px = focusPos ? focusPos.x : camX;
    const pz = focusPos ? focusPos.z : camZ;
    const maxDist = gfxState.viewDistance || 240;

    let vis = 0;
    let culled = 0;
    for (const c of cullables) {
      if (c.isForceHidden?.()) {
        c.obj.visible = false;
        continue;
      }
      const dxP = c.x - px;
      const dzP = c.z - pz;
      const distP = Math.hypot(dxP, dzP);
      if (distP < (c.isIslandChunk ? c.radius + 14 : 18 + c.radius * 0.4)) {
        c.obj.visible = true;
        vis++;
        continue;
      }
      const dxC = c.x - camX;
      const dzC = c.z - camZ;
      const distC = Math.hypot(dxC, dzC);
      if (distC - c.radius > maxDist) {
        c.obj.visible = false;
        culled++;
        continue;
      }
      const dot = (dxC * fx + dzC * fz) / (distC || 1);
      if (dot < -0.14 && distC > c.radius + 14) {
        c.obj.visible = false;
        culled++;
        continue;
      }
      cullSphere.center.set(c.x, c.y, c.z);
      cullSphere.radius = c.radius;
      if (cullFrustum.intersectsSphere(cullSphere)) {
        c.obj.visible = true;
        vis++;
      } else {
        c.obj.visible = false;
        culled++;
      }
    }
    perfStats.visibleObjects = vis;
    perfStats.culledObjects = culled;
  }

  function setSkyMood(mood) {
    currentSkyMood = ['pagi', 'senja', 'malam'].includes(mood) ? mood : 'pagi';
    targetSky = resolveSkyPreset();
  }

  function setWeatherMode(mode) {
    currentWeather = ['berawan', 'cerah'].includes(mode) ? mode : 'berawan';
    targetSky = resolveSkyPreset();
    syncWeatherSnow();
  }

  function setSnowEnabled(flag) {
    currentSnowEnabled = Boolean(flag);
    syncWeatherSnow();
  }

  function applyAtmosphere({ weatherMode: nextWeather, skyMood: nextMood, snowEnabled: nextSnow } = {}) {
    if (nextWeather !== undefined) currentWeather = ['berawan', 'cerah'].includes(nextWeather) ? nextWeather : 'berawan';
    if (nextMood !== undefined) currentSkyMood = ['pagi', 'senja', 'malam'].includes(nextMood) ? nextMood : 'pagi';
    if (nextSnow !== undefined) currentSnowEnabled = Boolean(nextSnow);
    targetSky = resolveSkyPreset();
    syncWeatherSnow();
  }

  function updateRoofCutouts(focusPos, dt) {
    if (!focusPos) return;
    const px = focusPos.x;
    const pz = focusPos.z;
    for (const entry of roofGroups) {
      const h = entry.hall;
      const inside = Math.abs(px - h.x) <= h.width * 0.54 && Math.abs(pz - h.z) <= h.depth * 0.56;
      const goal = inside ? 0.0 : 1.0;
      if (Math.abs(entry.opacity - goal) > 0.02) {
        entry.opacity += (goal - entry.opacity) * Math.min(1, dt * 9);
        entry.roofGrp.visible = entry.opacity > 0.05;
        if (entry.roofGrp.visible) setObjectFade(entry.roofGrp, entry.opacity);
      }
    }
  }

  function update(dt, elapsed, focusPos = null) {
    fpsAccum += dt;
    fpsFrames += 1;
    if (fpsAccum >= 0.45) {
      perfStats.fps = Math.round(fpsFrames / fpsAccum);
      perfStats.drawCalls = renderer.info?.render?.calls || 0;
      perfStats.triangles = renderer.info?.render?.triangles || 0;
      fpsAccum = 0;
      fpsFrames = 0;
    }

    const blend = Math.min(1, dt * 2.4);
    sunDirGoal.set(targetSky.sunDir.x, targetSky.sunDir.y, targetSky.sunDir.z).normalize();
    sunDirCur.lerp(sunDirGoal, blend).normalize();
    if (focusPos && sunLight.castShadow) {
      snapShadowCameraToTexels(sunLight, focusPos, shadowMapDim, shadowBound, sunDirCur);
    }
    tmpColor.setHex(targetSky.fog);
    scene.background.lerp(tmpColor, blend);
    scene.fog.color.lerp(tmpColor, blend);
    tmpColor.setHex(targetSky.sun);
    sunLight.color.lerp(tmpColor, blend);
    sunLight.intensity += (targetSky.sunInt - sunLight.intensity) * blend;
    tmpColor.setHex(targetSky.hemiSky);
    hemiLight.color.lerp(tmpColor, blend);
    tmpColor.setHex(targetSky.hemiGnd);
    hemiLight.groundColor.lerp(tmpColor, blend);
    hemiLight.intensity += (targetSky.hemiInt - hemiLight.intensity) * blend;
    fillLight.intensity += (targetSky.fillInt - fillLight.intensity) * blend;
    const fgMat = atmosphere.cloudFgMat;
    const bgMat = atmosphere.cloudBgMat;
    tmpColor.setHex(targetSky.cloudForeground);
    fgMat.color.lerp(tmpColor, blend);
    tmpColor.setHex(targetSky.cloudForegroundEmissive);
    fgMat.emissive.lerp(tmpColor, blend);
    fgMat.opacity += ((targetSky.cloudFgOpacity ?? 1) - fgMat.opacity) * blend;
    tmpColor.setHex(targetSky.cloudBackground);
    bgMat.color.lerp(tmpColor, blend);
    tmpColor.setHex(targetSky.cloudBackgroundEmissive);
    bgMat.emissive.lerp(tmpColor, blend);
    bgMat.opacity += ((targetSky.cloudBgOpacity ?? 0.9) - bgMat.opacity) * blend;

    nightFactor += (targetSky.night - nightFactor) * blend;
    skyDome.update(targetSky, blend, nightFactor, elapsed, targetSky.skyCloudOpacity ?? 0.6);
    atmosphere.update(dt, elapsed, focusPos, currentDpr);
    ocean.update(dt, elapsed, targetSky, blend, nightFactor);
    livingMeadow.update(elapsed);
    museumExhibits.update(elapsed);
    sparkRun.update(dt, elapsed, focusPos, sparkCollectCb);
    fireworks.update(dt);
    fauna.update(dt, elapsed);
    catapults.update(dt, elapsed, focusPos, catapultCb);
    oceanBoundary.update(elapsed);
    updateViewCulling(focusPos);
    updateRoofCutouts(focusPos, dt);

    if (focusPos && currentSkyMood === 'malam') {
      ambientLanternTimer += dt;
      if (shouldSpawnAmbientLantern(currentSkyMood, skyLanterns.length, ambientLanternTimer)) {
        ambientLanternTimer = 0;
        launchSkyLanterns(focusPos.x + (Math.random() - 0.5) * 40, 2.5, focusPos.z + (Math.random() - 0.5) * 40, 1);
      }
    } else {
      ambientLanternTimer = 0;
    }

    const winGlow = 0.25 + nightFactor * 2.1;
    for (const mat of windowGlowMats) mat.emissiveIntensity = winGlow;

    let bestHearth = null;
    let bestHearthDist = 36;
    let bestHearthFlicker = 1;
    for (const hf of hearthFlames) {
      const flicker = 0.88 + Math.sin(elapsed * 9.5 + hf.phase) * 0.14 + Math.cos(elapsed * 15.2 + hf.phase) * 0.08;
      hf.flame.scale.set(0.95 + (flicker - 0.9) * 0.6, flicker, 0.95 + (flicker - 0.9) * 0.6);
      if (hf.light) {
        hf.light.intensity = 2.8 * flicker;
      } else if (focusPos) {
        const dh = Math.hypot(focusPos.x - hf.x, focusPos.z - hf.z);
        if (dh < bestHearthDist) {
          bestHearthDist = dh;
          bestHearth = hf;
          bestHearthFlicker = flicker;
        }
      }
    }
    if (bestHearth) {
      nearestHearthLight.position.set(bestHearth.x, bestHearth.y, bestHearth.z);
      nearestHearthLight.intensity = 3.2 * bestHearthFlicker;
    } else {
      nearestHearthLight.intensity = 0;
    }

    if (focusPos) {
      let bestL = null;
      let bestLDist = 36;
      for (const l of lanterns) {
        if (!l.isLit()) continue;
        const dl = Math.hypot(focusPos.x - l.x, focusPos.z - l.z);
        if (dl < bestLDist) {
          bestLDist = dl;
          bestL = l;
        }
      }
      if (bestL) {
        nearestLanternLight.position.set(bestL.x, bestL.y + 2.2, bestL.z);
        nearestLanternLight.intensity = 2.8 + nightFactor * 1.1;
      } else {
        nearestLanternLight.intensity = 0;
      }
    }

    spinningWheels.forEach(w => { w.pivot.rotation[w.axis] += dt * w.speed; });

    npcs.forEach((n, idx) => {
      if (n.patrolling) {
        n.update(dt, focusPos);
        if (n._cullEntry) {
          n._cullEntry.x = n.x;
          n._cullEntry.y = n.y + 1.5;
          n._cullEntry.z = n.z;
        }
      } else if (n.group.visible) {
        n.update(dt, focusPos);
      }
      if (n.group.visible) {
        n.marker.position.y = 2.6 + Math.sin(elapsed * 2.8 + idx) * 0.14;
        n.marker.rotation.y = elapsed * 1.5;
      }
    });
    artifacts.forEach((a, idx) => {
      if (!a.group.visible) return;
      a.bobGroup.rotation.y = elapsed * 1.2 + idx;
      a.bobGroup.position.y = 0.14 + Math.sin(elapsed * 2.8 + idx) * 0.08;
    });
    souvenirKiosk.shelfItems?.forEach((item, idx) => {
      item.rotation.y = elapsed * 0.9 + idx * 1.2;
    });
    toyboxes.forEach(t => {
      if (t.id === 'toy-boat') t.group.rotation.z = Math.sin(elapsed * 1.5) * 0.05 + t.pulse * 0.14;
      if (t.pulse > 0) {
        t.pulse = Math.max(0, t.pulse - dt * 1.8);
        if (t.id === 'toy-gong' && t.wave) {
          const prog = 1 - t.pulse;
          t.wave.scale.setScalar(1 + prog * 3.6);
          t.wave.material.opacity = t.pulse * 0.85;
          t.animMesh.rotation.z = Math.sin(elapsed * 26) * t.pulse * 0.12;
        } else if (t.id === 'toy-cat') {
          t.animMesh.position.y = t.y + Math.sin(t.pulse * Math.PI) * 0.85;
        } else if (t.id === 'toy-chime' || t.id === 'toy-bell') {
          t.animMesh.rotation.z = Math.sin(elapsed * 14) * t.pulse * 0.55;
        } else if (t.id === 'toy-bedug') {
          t.animMesh.scale.setScalar(1 + Math.sin(t.pulse * Math.PI * 3) * 0.08 * t.pulse);
        } else if (t.id === 'toy-prayer-wheel') {
          t.animMesh.rotation.y += dt * 12 * t.pulse;
        }
      }
    });

    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const sl = skyLanterns[i];
      sl.life -= dt;
      sl.mesh.position.y += sl.speed * dt;
      sl.mesh.position.x += Math.sin(elapsed + sl.drift) * 0.45 * dt;
      if (sl.life <= 0) {
        scene.remove(sl.mesh);
        skyLanterns.splice(i, 1);
      }
    }
  }

  function findNearestInteractable(px, pz) {
    let best = null;
    let bestDist = Infinity;
    for (const item of interactables) {
      if (item.kind === 'artifact' && item.isFound()) continue;
      const d = Math.hypot(px - item.x, pz - item.z);
      if (d <= item.radius && d < bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }

  function findNearestArtifact(px, pz) {
    let best = null;
    let bestDist = Infinity;
    for (const a of artifacts) {
      if (a.isFound()) continue;
      const d = Math.hypot(px - a.x, pz - a.z);
      if (d < bestDist) {
        best = a;
        bestDist = d;
      }
    }
    return best ? { artifact: best, dist: bestDist, angle: Math.atan2(best.x - px, best.z - pz) } : null;
  }

  function pickSouvenirShelf(ndcX, ndcY) {
    if (!souvenirKiosk.shelfItems?.length) return -1;
    rayNdc.set(ndcX, ndcY);
    raycaster.setFromCamera(rayNdc, camera);
    const hits = raycaster.intersectObjects(souvenirKiosk.shelfItems, false);
    if (!hits.length) return -1;
    return Number(hits[0].object.userData.mgShelfIdx ?? -1);
  }

  function telescopePoseFor(target) {
    const tx = -212;
    const tz = 48;
    const ty = sampleTerrainHeight(tx, tz) + 2.6;
    const look = target?.lookAt || [0, 8, 32];
    return {
      position: new THREE.Vector3(tx, ty, tz),
      lookAt: new THREE.Vector3(look[0], look[1], look[2]),
    };
  }

  function resize(width, height) {
    lastSizeW = Math.max(1, Math.floor(width));
    lastSizeH = Math.max(1, Math.floor(height));
    camera.aspect = lastSizeW / lastSizeH;
    camera.updateProjectionMatrix();
    renderer.setSize(lastSizeW, lastSizeH, false);
  }

  function capturePhotoDataUrl() {
    renderer.render(scene, camera);
    return canvas.toDataURL('image/png');
  }

  function dispose() {
    canvas?.removeEventListener?.('webglcontextlost', handleCtxLost, false);
    canvas?.removeEventListener?.('webglcontextrestored', handleCtxRestored, false);
    disposeObject3D(scene);
    atmosphere.dispose();
    scene.clear();
    skyLanternGeo.dispose();
    skyLanternMat.dispose();
    ocean.waterTex.dispose();
    atmosphere.snowTex.dispose();
    renderer.renderLists?.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  const ready = Promise.allSettled([
    worldMountReady,
    kitchenStall.ready,
    souvenirKiosk.ready,
    seatBundle.ready,
    ...npcs.map(n => n.ready),
    ...lanterns.map(l => l.ready),
    ...artifacts.map(a => a.ready),
    ...toyboxes.map(t => t.ready).filter(Boolean),
  ]);

  function warmUpGpu(onProgress = null) {
    return warmUpSceneGpu(renderer, scene, camera, { cullables, onProgress });
  }

  return {
    renderer,
    scene,
    camera,
    ready,
    warmUpGpu,
    kitchenStall,
    souvenirKiosk,
    catapults: catapults.items,
    seats,
    npcs,
    lanterns,
    artifacts,
    toyboxes,
    getNightFactor: () => nightFactor,
    getWeatherMode: () => currentWeather,
    getSnowEnabled: () => currentSnowEnabled,
    getPerfStats: () => ({ ...perfStats }),
    getGraphicsSettings: () => ({ ...gfxState }),
    applyGraphicsSettings,
    capturePhotoDataUrl,
    resolveObstacles: colliders.resolve,
    setSkyMood,
    setWeatherMode,
    setSnowEnabled,
    applyAtmosphere,
    launchSkyLanterns,
    launchFireworks: (x = 0, z = 32) => fireworks.launch(x, z),
    syncMuseumArtifacts: ids => museumExhibits.syncFound(ids),
    setSparkCallback: fn => { sparkCollectCb = fn; },
    setCatapultCallback: fn => { catapultCb = fn; },
    triggerCatapultSwing: id => catapults.triggerSwing(id),
    resetSparkRun: () => sparkRun.resetAll(),
    pickSouvenirShelf,
    telescopePoseFor,
    findNearestInteractable,
    findNearestArtifact,
    update,
    resize,
    dispose,
  };
}
