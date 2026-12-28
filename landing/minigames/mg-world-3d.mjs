import * as THREE from '../vendor/three.module.js';
import { disposeObject3D, loadAnimatedGlbCharacter, spawnGlbProp, spawnWorldGlbScene } from './mg-assets.mjs';
import {
  applyCylinderUvs,
  applyPyramidRoofUvs,
  applyWorldBoxUvs,
  createGpuSnowPoints,
  createInstancedClouds,
  createWorldPbrTextures,
  mergeStaticWorldByIslandAndMaterial,
  setTextureAnisotropyByPreset,
  snapShadowCameraToTexels,
  warmUpSceneGpu,
} from './mg-perf-utils.mjs';
import {
  CATAPULT_SPOTS,
  EXTRA_ARTIFACT_COORDS,
  OUTER_NPC_SPECS,
  SEAT_SPOTS,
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
  { x: 76, z: -40, h: 7.4, r: 26 },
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
  { id: 'bridge-ne', name: 'Jembatan Tanjung Sakura', x1: 73.5, z1: -5.2, x2: 153.9, z2: -55.8, halfW: 3.1, arch: 2.1 },
  { id: 'bridge-nw', name: 'Jembatan Bukit Kincir', x1: -38.8, z1: -46.1, x2: -79.6, z2: -139.7, halfW: 3.1, arch: 2.4 },
  { id: 'bridge-w', name: 'Jembatan Observatorium Barat', x1: -103.0, z1: 33.6, x2: -170.0, z2: 36.2, halfW: 3.1, arch: 1.9 },
  { id: 'bridge-se', name: 'Jembatan Jalur Sutra', x1: 57.7, z1: 84.7, x2: 128.5, z2: 152.2, halfW: 3.1, arch: 2.0 },
];

export const PATH_SEGMENTS = [
  // Main plaza avenues connecting all 4 bridges and 2 central houses
  [0, 32, 0, -18, 4.0],
  [0, 32, 73.5, -5.2, 3.4],
  [0, 32, -38.8, -46.1, 3.4],
  [0, 32, -103.0, 33.6, 3.4],
  [0, 32, 57.7, 84.7, 3.4],
  [0, 32, 56, 42, 3.2],
  [0, 32, -44, 24, 3.0],
  [0, 32, 34, 22, 3.0],
  // Outer island internal roads to houses, catapults & landmarks
  [153.9, -55.8, 208, -96, 3.2],
  [184, -76, 170, -116, 2.8],
  [-79.6, -139.7, -104, -194, 3.2],
  [-79.6, -139.7, -68, -146, 2.8],
  [-170.0, 36.2, -226, 22, 3.2],
  [-194, 32, -182, 66, 2.8],
  [128.5, 152.2, 166, 180, 3.2],
];

const FLAT_PLATEAUS = [
  // Monas plaza terrace (15.17 x 15.17 m) on flat eastern parkland
  { x: 62, z: 14, hx: 9.2, hz: 9.2, blend: 10.0, h: 1.92 },
  // Pendopo Joglo + Gamelan courtyard on western terrace
  { x: -48, z: -13, hx: 9.0, hz: 10.5, blend: 9.5, h: 2.08 },
  // Candi Bentar gateway apron south of Alun-Alun
  { x: 0, z: 56, hx: 9.0, hz: 3.8, blend: 7.0, h: 1.72 },
];

const SUN_DIR = {
  pagi: { x: 0.40, y: 0.42, z: 0.81 },
  senja: { x: -0.55, y: 0.20, z: 0.81 },
  malam: { x: 0.30, y: 0.55, z: 0.78 },
};

// Visual sun/moon disc positioned ahead of the North-facing spawn view while key light stays front-side
const SKY_DISC_DIRS = {
  pagi: { x: 0.54, y: 0.32, z: -0.78 },
  senja: { x: -0.50, y: 0.19, z: -0.84 },
  malam: { x: 0.42, y: 0.32, z: -0.85 },
};

export const BERAWAN_SKY_PRESETS = {
  pagi: {
    zenith: 0x6ba2cc, mid: 0xb4d6e8, horizon: 0xeef5f4,
    cloudDark: 0xb9ccd6, cloudLight: 0xffffff,
    fog: 0xe6efec, sun: 0xfff1d4, sunInt: 2.25,
    hemiSky: 0xeef5f4, hemiGnd: 0x79908a, hemiInt: 1.02, fillInt: 0.44,
    water: 0x2a6f8f, waterShallow: 0x63b6bd, waterMid: 0x2a6f8f, waterDeep: 0x123a55,
    cloud: 0xeef4f4, cloudEmissive: 0xc5d6da, night: 0,
    cloudForeground: 0xffffff, cloudForegroundEmissive: 0xdbe7ea,
    cloudBackground: 0xcfe2e8, cloudBackgroundEmissive: 0xa9c9d6,
    cloudFgOpacity: 1.0, cloudBgOpacity: 0.9, skyCloudOpacity: 0.62,
    sunDiscColor: 0xfff6e2, sunDiscStrength: 0.65, sunGlow: 0.55,
    sunDir: SUN_DIR.pagi, starOpacity: 0,
  },
  senja: {
    zenith: 0x3b4875, mid: 0x9f6b84, horizon: 0xf4aa74,
    cloudDark: 0x7c637d, cloudLight: 0xffd5a8,
    fog: 0xd9a892, sun: 0xffc082, sunInt: 2.45,
    hemiSky: 0xebc4b5, hemiGnd: 0x4f566b, hemiInt: 0.76, fillInt: 0.34,
    water: 0x254f70, waterShallow: 0x648d9a, waterMid: 0x254f70, waterDeep: 0x12263f,
    cloud: 0xe8bba9, cloudEmissive: 0xa87c7c, night: 0.44,
    cloudForeground: 0xffddc7, cloudForegroundEmissive: 0xc8968b,
    cloudBackground: 0xdcab9f, cloudBackgroundEmissive: 0xa37380,
    cloudFgOpacity: 1.0, cloudBgOpacity: 0.9, skyCloudOpacity: 0.64,
    sunDiscColor: 0xffd292, sunDiscStrength: 0.92, sunGlow: 0.95,
    sunDir: SUN_DIR.senja, starOpacity: 0.14,
  },
  malam: {
    zenith: 0x071224, mid: 0x102542, horizon: 0x223d5c,
    cloudDark: 0x142235, cloudLight: 0x425a78,
    fog: 0x16263a, sun: 0xb7d0f2, sunInt: 1.55,
    hemiSky: 0x6286b2, hemiGnd: 0x1f2f3d, hemiInt: 0.84, fillInt: 0.34,
    water: 0x0d2642, waterShallow: 0x194761, waterMid: 0x0d2b48, waterDeep: 0x061326,
    cloud: 0x2d4663, cloudEmissive: 0x1a2f47, night: 1,
    cloudForeground: 0x2d4663, cloudForegroundEmissive: 0x1a2f47,
    cloudBackground: 0x1c3147, cloudBackgroundEmissive: 0x122234,
    cloudFgOpacity: 0.92, cloudBgOpacity: 0.85, skyCloudOpacity: 0.56,
    sunDiscColor: 0xe8f2ff, sunDiscStrength: 0.95, sunGlow: 0.48,
    sunDir: SUN_DIR.malam, starOpacity: 1,
  },
};

export const CERAH_SKY_PRESETS = {
  pagi: {
    zenith: 0x3f8fd0, mid: 0x8cc4e8, horizon: 0xe6f4f7,
    cloudDark: 0xcfe5f2, cloudLight: 0xffffff,
    fog: 0xdceff5, sun: 0xfff2d2, sunInt: 2.45,
    hemiSky: 0xdcf0ff, hemiGnd: 0x6b856b, hemiInt: 0.96, fillInt: 0.42,
    water: 0x1e8fbd, waterShallow: 0x58d4d0, waterMid: 0x1e8fbd, waterDeep: 0x0c4f7d,
    cloud: 0xffffff, cloudEmissive: 0xd9eaf2, night: 0,
    cloudForeground: 0xffffff, cloudForegroundEmissive: 0xeaf3f8,
    cloudBackground: 0xd9eaf2, cloudBackgroundEmissive: 0xa9c9d6,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.34,
    sunDiscColor: 0xfff8e6, sunDiscStrength: 1.0, sunGlow: 0.9,
    sunDir: SUN_DIR.pagi, starOpacity: 0,
  },
  senja: {
    zenith: 0x2c3663, mid: 0xa65e70, horizon: 0xf5ab6e,
    cloudDark: 0xc98d82, cloudLight: 0xffd9b0,
    fog: 0xdc9c7e, sun: 0xffae5e, sunInt: 2.6,
    hemiSky: 0xf0c29e, hemiGnd: 0x484b63, hemiInt: 0.7, fillInt: 0.3,
    water: 0x235275, waterShallow: 0x5e9ca6, waterMid: 0x235275, waterDeep: 0x102847,
    cloud: 0xffd8b5, cloudEmissive: 0xc48a78, night: 0.46,
    cloudForeground: 0xffe8d0, cloudForegroundEmissive: 0xd9b095,
    cloudBackground: 0xe3b49c, cloudBackgroundEmissive: 0xb08078,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.30,
    sunDiscColor: 0xffd28f, sunDiscStrength: 1.0, sunGlow: 1.0,
    sunDir: SUN_DIR.senja, starOpacity: 0.22,
  },
  malam: {
    zenith: 0x050a17, mid: 0x0d1c34, horizon: 0x1a3350,
    cloudDark: 0x091221, cloudLight: 0x243f5f,
    fog: 0x0f2036, sun: 0xadcdf9, sunInt: 1.5,
    hemiSky: 0x446890, hemiGnd: 0x122026, hemiInt: 0.56, fillInt: 0.24,
    water: 0x0a2542, waterShallow: 0x184b66, waterMid: 0x0c2b4a, waterDeep: 0x041124,
    cloud: 0x20354d, cloudEmissive: 0x0f1e30, night: 1,
    cloudForeground: 0x263d57, cloudForegroundEmissive: 0x16283e,
    cloudBackground: 0x1c324a, cloudBackgroundEmissive: 0x102033,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.24,
    sunDiscColor: 0xe8f1ff, sunDiscStrength: 0.95, sunGlow: 0.45,
    sunDir: SUN_DIR.malam, starOpacity: 1,
  },
};

export function resolveSkyTarget(weatherMode = 'berawan', skyMood = 'senja') {
  const bank = weatherMode === 'cerah' ? CERAH_SKY_PRESETS : BERAWAN_SKY_PRESETS;
  const mood = Object.hasOwn(bank, skyMood) ? skyMood : 'senja';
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
  // Level flat plateaus beneath Asia 3D landmarks (Monas, Joglo + Gamelan, Candi Bentar)
  for (const p of FLAT_PLATEAUS) {
    const padX = Math.max(0, Math.abs(x - p.x) - p.hx);
    const padZ = Math.max(0, Math.abs(z - p.z) - p.hz);
    const distOutside = Math.hypot(padX, padZ);
    const flatBlend = 1 - smoothstep(0, p.blend, distOutside);
    if (flatBlend > 0.001) {
      h = h + (p.h - h) * flatBlend;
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
  const yA = Math.max(1.32, sampleTerrainHeight(br.x1, br.z1) + 0.02);
  const yB = Math.max(1.32, sampleTerrainHeight(br.x2, br.z2) + 0.02);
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
  if (along < -1.1 || along > len + 1.1) return null;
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
  uniform float uNight;
  uniform float uStarOpacity;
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
    float ny = clamp((d.y + 0.08) / 1.08, 0.0, 1.0);
    vec3 baseSky = ny < 0.36
      ? mix(uHorizon, uMid, smoothstep(0.0, 0.36, ny))
      : mix(uMid, uZenith, smoothstep(0.36, 1.0, ny));

    vec3 sunDir = normalize(uSunDir);
    float sd = max(dot(d, sunDir), 0.0);
    float isMoon = smoothstep(0.68, 0.88, uNight);

    // Horizon atmospheric haze and solar/lunar forward scatter
    float haloWide = pow(sd, 5.0) * uSunGlow;
    float haloTight = pow(sd, 34.0) * uSunGlow;
    baseSky += uSunColor * (haloWide * (0.34 - 0.16 * isMoon) + haloTight * (0.55 - 0.25 * isMoon));

    // Subtle Milky Way dust band across night sky (drawn behind clouds)
    if (uStarOpacity > 0.05 && d.y > -0.02) {
      float mwCoord = dot(d, normalize(vec3(0.45, 0.65, 0.61)));
      float mwBand = exp(-mwCoord * mwCoord * 11.0);
      float mwTex = sFbm(vec2(atan(d.z, d.x) * 2.6, d.y * 4.4 + 1.7));
      float mwMask = mwBand * smoothstep(0.30, 0.78, mwTex) * smoothstep(0.0, 0.28, d.y) * uStarOpacity;
      baseSky += vec3(0.11, 0.20, 0.30) * mwMask * 0.9;
    }

    // Crisp sun disc or sculpted crescent moon with lunar surface shading
    float discSun = smoothstep(cos(uSunDisc), cos(uSunDisc * 0.68), sd);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), sunDir));
    vec3 upV = normalize(cross(sunDir, right));
    vec2 mUv = vec2(dot(d - sunDir, right), dot(d - sunDir, upV)) / max(0.001, uSunDisc);
    float mR = length(mUv);
    float moonMask = smoothstep(1.04, 0.88, mR) * step(0.0, dot(d, sunDir));
    float crater = sFbm(mUv * 2.6 + vec2(1.4, -0.8));
    float crescent = smoothstep(-0.30, 0.42, length(mUv - vec2(0.44, 0.20)) - 0.62);
    vec3 moonCol = mix(vec3(0.62, 0.74, 0.89), vec3(0.96, 0.98, 1.0), crater * 0.48 + 0.52);
    moonCol *= mix(0.28, 1.18, crescent);
    baseSky += uSunColor * discSun * uSunStrength * (1.0 - isMoon);
    baseSky = mix(baseSky, moonCol, moonMask * isMoon * uSunStrength);

    // High wispy cirrus streaks + domain-warped billowing cumulus with silver lining
    if (d.y > -0.04) {
      float horizonFade = smoothstep(-0.02, 0.11, d.y);
      vec2 ciProj = d.xz / (max(d.y, 0.08) + 0.28);
      float cirrus = sFbm(vec2(ciProj.x * 0.72 + uTime * 0.009, ciProj.y * 2.45 - uTime * 0.004));
      float cirrusMask = smoothstep(0.50, 0.84, cirrus) * (1.0 - smoothstep(0.65, 1.0, ny)) * horizonFade;
      vec3 cirrusCol = mix(uMid, uCloudLight, 0.76) + uSunColor * pow(sd, 3.5) * 0.30;
      baseSky = mix(baseSky, cirrusCol, cirrusMask * (0.28 + 0.18 * (1.0 - isMoon)));

      vec2 proj = d.xz / (max(d.y, 0.05) + 0.16);
      vec2 drift = vec2(uTime * 0.015, uTime * 0.008);
      vec2 warp = vec2(
        sFbm(proj * 0.9 + drift * 0.6),
        sFbm(proj * 0.9 + vec2(5.2, 1.3) - drift * 0.5)
      ) * 0.22;
      float c1 = sFbm(proj * 1.15 + warp + drift);
      float c2 = sFbm(proj * 2.35 - drift * 1.2 + vec2(4.2, 7.1));
      float density = c1 * 0.64 + c2 * 0.44;
      vec2 sunStep = normalize(sunDir.xz + vec2(0.0001)) * 0.15;
      float dTowardSun = sFbm((proj + sunStep) * 1.15 + warp + drift) * 0.64 + c2 * 0.44;
      float edgeLight = clamp((density - dTowardSun) * 2.9 + 0.52, 0.0, 1.0);
      float cloudCover = smoothstep(0.20, 0.64, density);
      vec3 cloudCol = mix(uCloudDark, uCloudLight, smoothstep(0.16, 0.86, edgeLight * 0.66 + (1.0 - ny) * 0.34));
      float silverRim = pow(sd, 4.0) * (1.0 - smoothstep(0.54, 0.92, density)) * 0.78;
      cloudCol += uSunColor * silverRim * (0.55 + 0.45 * uSunGlow);
      float cloudAlpha = clamp(cloudCover * uCloudOpacity * horizonFade, 0.0, 0.92);
      baseSky = mix(baseSky, cloudCol, cloudAlpha);
    }

    // Soft glowing horizon mist band tying ocean seamlessly to sky
    float hGlow = pow(1.0 - clamp(abs(d.y), 0.0, 1.0), 5.2);
    vec3 mistCol = mix(uHorizon, uSunColor, pow(sd, 2.2) * (0.42 * (1.0 - isMoon) + 0.10 * isMoon));
    baseSky = mix(baseSky, mistCol, hGlow * 0.54);

    gl_FragColor = vec4(baseSky, 1.0);
  }
`;

const STARFIELD_VERT = /* glsl */`
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  varying float vTwinkle;
  varying vec3 vColor;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float tw = 0.58 + 0.42 * sin(uTime * (1.4 + mod(aPhase, 2.2)) + aPhase * 6.2831);
    vTwinkle = tw;
    vColor = aColor;
    gl_PointSize = aSize * (0.85 + 0.30 * tw);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STARFIELD_FRAG = /* glsl */`
  uniform float uOpacity;
  varying float vTwinkle;
  varying vec3 vColor;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float alpha = smoothstep(1.0, 0.18, r) * vTwinkle * uOpacity;
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

function createSkyDomeAndStars(scene, preset, initialMood = 'senja') {
  const radius = 920;
  const skyGeo = new THREE.SphereGeometry(radius, 40, 24);
  const startDir = SKY_DISC_DIRS[initialMood] || SKY_DISC_DIRS.senja;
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
    uSunDisc: { value: 0.054 },
    uSunStrength: { value: preset.sunDiscStrength ?? 0.5 },
    uSunGlow: { value: preset.sunGlow ?? 0.5 },
    uNight: { value: preset.night ?? 0.44 },
    uStarOpacity: { value: preset.starOpacity ?? 0 },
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

  // Crisp twinkling multi-size, multi-color starfield
  const starCount = 820;
  const starPos = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    [0.98, 0.99, 1.0],
    [0.82, 0.91, 1.0],
    [1.0, 0.94, 0.80],
    [0.92, 0.96, 1.0],
  ];
  for (let i = 0; i < starCount; i++) {
    const theta = (i * 2.3999632) % (Math.PI * 2);
    const phi = 0.08 + ((i * 53 + (i % 7) * 19) % 1000) / 1000 * 1.32;
    const r = 740;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 18;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    starSize[i] = i % 19 === 0 ? 4.4 : (i % 5 === 0 ? 3.1 : 2.0);
    starPhase[i] = (i * 0.6180339) % 1.0;
    const c = palette[i % palette.length];
    starCol[i * 3] = c[0];
    starCol[i * 3 + 1] = c[1];
    starCol[i * 3 + 2] = c[2];
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: preset.starOpacity ?? 0 } },
    vertexShader: STARFIELD_VERT,
    fragmentShader: STARFIELD_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Subtle shooting stars sweeping gently across the night sky
  const meteors = Array.from({ length: 2 }, (_, idx) => {
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(6);
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xeaf4ff, transparent: true, opacity: 0, fog: false, depthWrite: false });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    scene.add(line);
    return { line, geo, mat, posArr, timer: idx === 0 ? 3.2 : 9.4, active: 0, dur: 0.95, sx: 0, sy: 0, sz: 0, dx: 0, dy: 0, dz: 0 };
  });

  const tmp = new THREE.Color();
  const tmpDir = new THREE.Vector3();
  let lastElapsed = 0;
  return {
    update(target, blend, nightFactor, elapsed, targetCloudOpacity = target.skyCloudOpacity ?? 0.6, mood = initialMood) {
      const dt = Math.max(0, Math.min(0.1, elapsed - lastElapsed));
      lastElapsed = elapsed;
      uniforms.uTime.value = elapsed;
      uniforms.uNight.value = nightFactor;
      uniforms.uCloudOpacity.value += (targetCloudOpacity - uniforms.uCloudOpacity.value) * blend;
      tmp.setHex(target.zenith); uniforms.uZenith.value.lerp(tmp, blend);
      tmp.setHex(target.mid); uniforms.uMid.value.lerp(tmp, blend);
      tmp.setHex(target.horizon); uniforms.uHorizon.value.lerp(tmp, blend);
      tmp.setHex(target.cloudDark || 0xc9d7dd); uniforms.uCloudDark.value.lerp(tmp, blend);
      tmp.setHex(target.cloudLight || 0xffffff); uniforms.uCloudLight.value.lerp(tmp, blend);
      tmp.setHex(target.sunDiscColor ?? 0xfff6e2); uniforms.uSunColor.value.lerp(tmp, blend);
      const sDir = SKY_DISC_DIRS[mood] || SKY_DISC_DIRS.senja;
      tmpDir.set(sDir.x, sDir.y, sDir.z).normalize();
      uniforms.uSunDir.value.lerp(tmpDir, blend).normalize();
      uniforms.uSunStrength.value += ((target.sunDiscStrength ?? 0.5) - uniforms.uSunStrength.value) * blend;
      uniforms.uSunGlow.value += ((target.sunGlow ?? 0.5) - uniforms.uSunGlow.value) * blend;
      const starGoal = target.starOpacity ?? Math.max(0, (nightFactor - 0.35) / 0.65);
      uniforms.uStarOpacity.value += (starGoal - uniforms.uStarOpacity.value) * blend;
      starMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uOpacity.value = uniforms.uStarOpacity.value;
      stars.rotation.y = elapsed * 0.004;

      for (const m of meteors) {
        if (uniforms.uStarOpacity.value < 0.35) { m.mat.opacity = 0; m.active = 0; continue; }
        if (m.active > 0) {
          m.active -= dt;
          const p = 1.0 - Math.max(0, m.active / m.dur);
          const hx = m.sx + m.dx * p;
          const hy = m.sy + m.dy * p;
          const hz = m.sz + m.dz * p;
          const tail = 0.22;
          m.posArr[0] = hx; m.posArr[1] = hy; m.posArr[2] = hz;
          m.posArr[3] = hx - m.dx * tail; m.posArr[4] = hy - m.dy * tail; m.posArr[5] = hz - m.dz * tail;
          m.geo.attributes.position.needsUpdate = true;
          m.mat.opacity = Math.sin(p * Math.PI) * 0.85 * uniforms.uStarOpacity.value;
        } else {
          m.mat.opacity = 0;
          m.timer -= dt;
          if (m.timer <= 0) {
            m.timer = 7.5 + Math.random() * 6.5;
            m.active = m.dur;
            const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.4;
            m.sx = Math.cos(ang) * 560;
            m.sy = 240 + Math.random() * 140;
            m.sz = Math.sin(ang) * 560;
            m.dx = (Math.random() - 0.5) * 140 + 110;
            m.dy = -95 - Math.random() * 55;
            m.dz = (Math.random() - 0.5) * 45;
          }
        }
      }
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

function computeTerrainColorAt(vx, vy, vz, ny, pal, out) {
  const mottling = Math.sin(vx * 0.09) * Math.cos(vz * 0.10) * 0.5 + 0.5;
  const fine = Math.sin(vx * 0.28 + vz * 0.26) * 0.5 + 0.5;
  if (vy < -0.45) return out.copy(pal.seabed);
  if (vy < 0.22) return out.copy(pal.seabed).lerp(pal.wetSand, smoothstep(-0.45, 0.22, vy));
  if (vy < 0.72) return out.copy(pal.wetSand).lerp(pal.beach, smoothstep(0.22, 0.72, vy));
  out.copy(pal.meadow).lerp(pal.sunlitGrass, mottling * 0.55);
  out.lerp(pal.moss, fine * 0.22);
  if (vy > 2.8) out.lerp(pal.hilltop, smoothstep(2.8, 5.2, vy) * 0.48);
  const beachMix = 1 - smoothstep(0.72, 1.32, vy);
  if (beachMix > 0) out.lerp(pal.beach, beachMix);
  if (ny < 0.92) out.lerp(pal.cliff, smoothstep(0.92, 0.74, ny) * 0.55);
  const pf = samplePathFactor(vx, vz);
  if (pf > 0.02) out.lerp(pal.path.clone().lerp(pal.pathDark, fine * 0.35), pf * 0.88);
  return out;
}

function createSculptedTerrainGroup(snowUniform = null) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(WORLD_SPAN, WORLD_SPAN, 196, 196);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setY(i, sampleTerrainHeight(pos.getX(i), pos.getZ(i)));
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const norm = geo.getAttribute('normal');
  const colors = new Float32Array(pos.count * 3);
  const pal = {
    seabed: new THREE.Color(0x4b7f8c), wetSand: new THREE.Color(0xcab68b), beach: new THREE.Color(0xe8d7af),
    meadow: new THREE.Color(0x74ae64), sunlitGrass: new THREE.Color(0x8bc26f), moss: new THREE.Color(0x5c9658),
    hilltop: new THREE.Color(0x82b969), cliff: new THREE.Color(0x8d8779), path: new THREE.Color(0xdccdb0), pathDark: new THREE.Color(0xcab999),
  };
  const out = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    computeTerrainColorAt(pos.getX(i), pos.getY(i), pos.getZ(i), norm.getY(i), pal, out);
    colors[i * 3] = out.r; colors[i * 3 + 1] = out.g; colors[i * 3 + 2] = out.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  if (snowUniform) enhanceTerrainMaterial(terrainMat, snowUniform);
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.name = 'Terrain_Archipelago'; terrainMesh.receiveShadow = true; terrainMesh.castShadow = false;
  group.add(terrainMesh);

  const foamRings = [];
  for (const isl of ISLANDS) {
    for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xf4fcff, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
      const foam = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.025, 64), ringMat);
      foam.rotation.x = -Math.PI / 2; foam.scale.set(isl.rx, isl.rz, 1); foam.position.set(isl.x, -0.01 + ringIdx * 0.01, isl.z);
      group.add(foam);
      foamRings.push({ mesh: foam, mat: ringMat, rx: isl.rx, rz: isl.rz, phase: ringIdx * 0.5 });
    }
  }
  return { group, foamRings };
}

function resolveCircleCollider(c, pos, vel) {
  let dx = pos.x - c.x; let dz = pos.z - c.z;
  let dist = Math.hypot(dx, dz);
  if (dist >= c.r) return;
  if (dist < 0.001) { dx = 0; dz = 1; dist = 1; }
  const nx = dx / dist; const nz = dz / dist;
  pos.x = c.x + nx * c.r; pos.z = c.z + nz * c.r;
  const vn = vel.x * nx + vel.z * nz;
  if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
}

function resolveBoxCollider(c, pos, vel) {
  const relX = pos.x - c.x; const relZ = pos.z - c.z;
  const lx = relX * c.cos - relZ * c.sin;
  const lz = relX * c.sin + relZ * c.cos;
  const dx = lx - Math.max(-c.hx, Math.min(c.hx, lx));
  const dz = lz - Math.max(-c.hz, Math.min(c.hz, lz));
  const dist = Math.hypot(dx, dz);
  if (dist >= PLAYER_RADIUS) return;
  let pushLx = 0; let pushLz = 0;
  if (dist > 0.0001) {
    const overlap = PLAYER_RADIUS - dist;
    pushLx = (dx / dist) * overlap; pushLz = (dz / dist) * overlap;
  } else {
    const penX = c.hx - Math.abs(lx); const penZ = c.hz - Math.abs(lz);
    if (penX < penZ) pushLx = (lx >= 0 ? 1 : -1) * (penX + PLAYER_RADIUS);
    else pushLz = (lz >= 0 ? 1 : -1) * (penZ + PLAYER_RADIUS);
  }
  const wx = pushLx * c.cosInv - pushLz * c.sinInv;
  const wz = pushLx * c.sinInv + pushLz * c.cosInv;
  pos.x += wx; pos.z += wz;
  const plen = Math.hypot(wx, wz) || 1;
  const nx = wx / plen; const nz = wz / plen;
  const vn = vel.x * nx + vel.z * nz;
  if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
}

function createColliderWorld() {
  const colliders = [];
  const addCircle = (x, z, r, h) => colliders.push({ kind: 'circle', x, z, r: r + PLAYER_RADIUS, h: h ?? sampleTerrainHeight(x, z) + 4.5 });
  const addBox = (x, z, halfW, halfD, ry = 0, h) => colliders.push({
    kind: 'box', x, z, hx: halfW, hz: halfD, cos: Math.cos(-ry), sin: Math.sin(-ry),
    cosInv: Math.cos(ry), sinInv: Math.sin(ry), h: h ?? sampleTerrainHeight(x, z) + 4.5,
  });
  function resolve(pos, vel) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of colliders) {
        if (pos.y >= c.h) continue;
        if (c.kind === 'circle') resolveCircleCollider(c, pos, vel);
        else resolveBoxCollider(c, pos, vel);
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

function createGlowSprite(glowTex, scale = 3.0, color = 0xffbc63, opacity = 0.55) {
  const mat = new THREE.SpriteMaterial({
    map: glowTex,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function createLightPoolDisc(glowTex, radius = 3.8, color = 0xffb357, opacity = 0.34) {
  const mat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), mat);
  disc.name = 'GlowPool_Disc';
  disc.rotation.x = -Math.PI / 2;
  disc.renderOrder = 3;
  return disc;
}

function createHallMaterials(hall, isMain, windowGlowMats, pbr) {
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pbr.shojiWindow.map,
    emissive: 0xffb347,
    emissiveMap: pbr.shojiWindow.emissiveMap,
    emissiveIntensity: 1.15,
    roughness: 0.42,
  });
  windowGlowMats.push(windowMat);
  return {
    stoneMat: new THREE.MeshStandardMaterial({
      color: 0xaba393,
      map: pbr.stone.map,
      bumpMap: pbr.stone.bumpMap,
      bumpScale: 0.08,
      roughnessMap: pbr.stone.roughnessMap,
      roughness: 1.0,
    }),
    floorMat: new THREE.MeshStandardMaterial({
      color: isMain ? 0xb87f4a : 0xc69e63,
      map: pbr.timber.map,
      bumpMap: pbr.timber.bumpMap,
      bumpScale: 0.04,
      roughnessMap: pbr.timber.roughnessMap,
      roughness: 0.85,
    }),
    carpetMat: new THREE.MeshStandardMaterial({
      color: hall.carpetColor ?? (isMain ? 0x9d2b24 : 0x2b6e56),
      map: pbr.carpet.map,
      bumpMap: pbr.carpet.bumpMap,
      bumpScale: 0.03,
      roughness: 0.92,
    }),
    trimGoldMat: new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.3, metalness: 0.72 }),
    plasterMat: new THREE.MeshStandardMaterial({
      color: 0xf4ead4,
      map: pbr.plaster.map,
      bumpMap: pbr.plaster.bumpMap,
      bumpScale: 0.045,
      roughnessMap: pbr.plaster.roughnessMap,
      roughness: 1.0,
    }),
    timberMat: new THREE.MeshStandardMaterial({
      color: 0x5c3720,
      map: pbr.timber.map,
      bumpMap: pbr.timber.bumpMap,
      bumpScale: 0.055,
      roughnessMap: pbr.timber.roughnessMap,
      roughness: 0.92,
    }),
    pillarRedMat: new THREE.MeshStandardMaterial({
      color: 0xa63125,
      map: pbr.timber.map,
      bumpMap: pbr.timber.bumpMap,
      bumpScale: 0.035,
      roughness: 0.58,
    }),
    roofMat: new THREE.MeshStandardMaterial({
      color: hall.roofColor ?? (isMain ? 0x214a3e : 0x8d2d26),
      map: pbr.roofTile.map,
      bumpMap: pbr.roofTile.bumpMap,
      bumpScale: 0.14,
      roughnessMap: pbr.roofTile.roughnessMap,
      roughness: 0.88,
    }),
    windowMat,
  };
}

function addHallWallBox(ctx, box) {
  const { grp, colliders, x, z, floorH, wallH, mats } = ctx;
  const h = box.h ?? wallH;
  const geo = applyWorldBoxUvs(new THREE.BoxGeometry(box.w, h, box.d), box.w, h, box.d, 2.4);
  const mesh = new THREE.Mesh(geo, box.mat || mats.plasterMat);
  mesh.position.set(box.lx, h * 0.5 + 0.12, box.lz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  (box.target || grp).add(mesh);
  colliders.addBox(x + box.lx, z + box.lz, box.w * 0.5, box.d * 0.5, 0, floorH + h + 0.5);
}

function buildHallWallsAndPorch(ctx, cutoutGrp) {
  const { grp, hall, wallH, hw, hd, mats, pbr, glowEffects } = ctx;
  const { width: W, depth: D, doorWidth } = hall;
  const wallT = 0.6;
  const base = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(W + 1.6, 1.8, D + 1.6), W + 1.6, 1.8, D + 1.6, 2.4), mats.stoneMat);
  base.position.y = -0.82; base.receiveShadow = true;
  const floor = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(W - 0.1, 0.2, D - 0.1), W - 0.1, 0.2, D - 0.1, 2.2), mats.floorMat);
  floor.position.y = 0.05; floor.receiveShadow = true;
  const porch = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(doorWidth + 3.0, 0.26, 3.0), doorWidth + 3.0, 0.26, 3.0, 2.0), mats.stoneMat);
  porch.position.set(0, -0.02, hd + 1.4); porch.receiveShadow = true;
  const carpetW = doorWidth - 1.0; const carpetD = D - 2.6;
  const carpet = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(carpetW, 0.04, carpetD), carpetW, 0.04, carpetD, 1.8), mats.carpetMat);
  carpet.position.set(0, 0.16, 0.4); carpet.receiveShadow = true;
  grp.add(base, floor, porch, carpet);
  for (const s of [-1, 1]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, carpetD), mats.trimGoldMat);
    trim.position.set(s * (carpetW * 0.5 - 0.1), 0.165, 0.4); grp.add(trim);
  }

  addHallWallBox(ctx, { lx: 0, lz: -hd + wallT * 0.5, w: W, d: wallT });
  addHallWallBox(ctx, { lx: -hw + wallT * 0.5, lz: 0, w: wallT, d: D });
  addHallWallBox(ctx, { lx: hw - wallT * 0.5, lz: 0, w: wallT, d: D });
  const sideW = (W - doorWidth) * 0.5;
  addHallWallBox(ctx, { lx: -hw + sideW * 0.5, lz: hd - wallT * 0.5, w: sideW, d: wallT, target: cutoutGrp });
  addHallWallBox(ctx, { lx: hw - sideW * 0.5, lz: hd - wallT * 0.5, w: sideW, d: wallT, target: cutoutGrp });
  const lintel = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(doorWidth + 0.9, 0.92, wallT + 0.28), doorWidth + 0.9, 0.92, wallT + 0.28, 2.2), mats.timberMat);
  lintel.position.set(0, wallH - 0.36, hd - wallT * 0.5); lintel.castShadow = true;
  cutoutGrp.add(lintel);

  const backTrim = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(W + 0.2, 0.34, wallT + 0.14), W + 0.2, 0.34, wallT + 0.14, 2.2), mats.timberMat);
  backTrim.position.set(0, 0.72, -hd + wallT * 0.5); grp.add(backTrim);
  const backBeam = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(W + 0.2, 0.28, wallT + 0.16), W + 0.2, 0.28, wallT + 0.16, 2.2), mats.timberMat);
  backBeam.position.set(0, wallH * 0.62, -hd + wallT * 0.5); grp.add(backBeam);

  for (const s of [-1, 1]) {
    const dado = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(wallT + 0.14, 0.34, D + 0.18), wallT + 0.14, 0.34, D + 0.18, 2.2), mats.timberMat);
    dado.position.set(s * (hw - wallT * 0.5), 0.72, 0); grp.add(dado);
    const beam = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(wallT + 0.16, 0.28, D + 0.18), wallT + 0.16, 0.28, D + 0.18, 2.2), mats.timberMat);
    beam.position.set(s * (hw - wallT * 0.5), wallH * 0.62, 0); grp.add(beam);

    // Front wing architectural framing (dado, tie-beam, intermediate posts, and glowing shoji window)
    const fwX = s * (hw - sideW * 0.5);
    const fwZ = hd - wallT * 0.5;
    const fDado = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(sideW + 0.1, 0.54, wallT + 0.14), sideW + 0.1, 0.54, wallT + 0.14, 2.2), mats.timberMat);
    fDado.position.set(fwX, 0.38, fwZ);
    const fBeam = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(sideW + 0.1, 0.26, wallT + 0.16), sideW + 0.1, 0.26, wallT + 0.16, 2.2), mats.timberMat);
    fBeam.position.set(fwX, wallH * 0.72, fwZ);
    const fWin = new THREE.Mesh(new THREE.BoxGeometry(Math.min(3.2, sideW * 0.42), 2.1, wallT + 0.14), mats.windowMat);
    fWin.position.set(fwX, 2.45, fwZ);
    const fWinW = Math.min(3.2, sideW * 0.42);
    const fSill = new THREE.Mesh(new THREE.BoxGeometry(fWinW + 0.36, 0.14, wallT + 0.34), mats.timberMat);
    fSill.position.set(fwX, 1.36, fwZ);
    const fHood = new THREE.Mesh(new THREE.BoxGeometry(fWinW + 0.48, 0.18, wallT + 0.42), mats.timberMat);
    fHood.position.set(fwX, 3.56, fwZ);
    const fPostL = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(0.26, wallH + 0.12, wallT + 0.2), 0.26, wallH + 0.12, wallT + 0.2, 2.0, { vertical: true }), mats.timberMat);
    fPostL.position.set(fwX - (fWinW * 0.5 + 0.18), wallH * 0.5 + 0.08, fwZ);
    const fPostR = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(0.26, wallH + 0.12, wallT + 0.2), 0.26, wallH + 0.12, wallT + 0.2, 2.0, { vertical: true }), mats.timberMat);
    fPostR.position.set(fwX + (fWinW * 0.5 + 0.18), wallH * 0.5 + 0.08, fwZ);
    cutoutGrp.add(fDado, fBeam, fWin, fSill, fHood, fPostL, fPostR);

    const col = new THREE.Mesh(applyCylinderUvs(new THREE.CylinderGeometry(0.28, 0.32, wallH + 0.2, 12), 0.3, wallH + 0.2, 2.0), mats.pillarRedMat);
    col.position.set(s * (doorWidth * 0.5 + 0.14), wallH * 0.5 + 0.1, hd + 0.2); col.castShadow = true;
    const lx = s * (doorWidth * 0.5 + 0.14); const lz = hd + 0.95;
    const lampBracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.88), mats.timberMat);
    lampBracket.position.set(lx, 3.9, hd + 0.56);
    const lampCord = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), mats.timberMat);
    lampCord.position.set(lx, 3.84, lz);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.46), mats.windowMat);
    lamp.position.set(lx, 3.45, lz);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.24, 4), mats.timberMat);
    lampCap.rotation.y = Math.PI / 4; lampCap.position.set(lx, 3.84, lz);
    const lampBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.54), mats.timberMat);
    lampBase.position.set(lx, 3.12, lz);
    const porchSprite = createGlowSprite(pbr.lanternGlow, 4.4, 0xffba5c, 0.72);
    porchSprite.position.set(lx, 3.45, lz + 0.18);
    const porchPool = createLightPoolDisc(pbr.lanternGlow, 4.8, 0xffad48, 0.48);
    porchPool.position.set(lx, 0.16, lz + 0.55);
    glowEffects.push({ sprite: porchSprite, pool: porchPool, baseSprite: 0.86, basePool: 0.54, baseScale: 4.4, phase: (ctx.x + s * 7) * 0.2 });
    cutoutGrp.add(col, lampBracket, lampCord, lamp, lampCap, lampBase);
    grp.add(porchSprite, porchPool);
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(0.74, wallH + 0.24, 0.74), 0.74, wallH + 0.24, 0.74, 2.0, { vertical: true }), mats.timberMat);
      post.position.set(s * (hw - 0.16), wallH * 0.5 + 0.1, sz * (hd - 0.16)); post.castShadow = true;
      grp.add(post);
    }
    for (const wz of [-D * 0.24, D * 0.24]) {
      const wx = s * (hw - wallT * 0.5);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.14, 2.0, 2.5), mats.windowMat);
      pane.position.set(wx, 2.6, wz);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.36, 0.14, 2.86), mats.timberMat);
      sill.position.set(wx, 1.56, wz);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.42, 0.18, 2.94), mats.timberMat);
      hood.position.set(wx, 3.66, wz);
      grp.add(pane, sill, hood);
    }
  }
}

function buildHallInteriorProps(ctx, isMain, hearthFlames) {
  const { grp, colliders, x, z, floorH, wallH, hw, hd, mats, propPromises } = ctx;
  const hearth = new THREE.Group();
  hearth.position.set(0, 0.14, -hd + 1.55);
  const chimneyH = wallH + 2.8;
  const chimney = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(4.0, chimneyH, 1.7), 4.0, chimneyH, 1.7, 2.2), mats.stoneMat); chimney.position.y = chimneyH * 0.5;
  const mantel = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(4.6, 0.36, 2.0), 4.6, 0.36, 2.0, 2.0), mats.timberMat); mantel.position.y = 2.6;
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.85, 0.85), new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.95 })); firebox.position.set(0, 0.98, 0.58);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.32, 7), new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff6e1a, emissiveIntensity: 2.3, roughness: 0.2 }));
  flame.position.set(0, 0.82, 0.68);
  hearth.add(chimney, mantel, firebox, flame); grp.add(hearth);
  hearthFlames.push({ flame, light: null, x, y: floorH + 1.5, z: z - hd + 3.0, phase: x * 0.1 });
  colliders.addBox(x, z - hd + 1.55, 2.05, 1.0, 0, floorH + 3.2);

  const tableW = isMain ? 4.8 : 3.8; const tableD = isMain ? 2.8 : 2.4;
  const tableTop = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(tableW, 0.24, tableD), tableW, 0.24, tableD, 1.6), mats.timberMat);
  tableTop.position.set(0, 1.06, 0.2); tableTop.castShadow = true; tableTop.receiveShadow = true; grp.add(tableTop);
  for (const lx of [-tableW * 0.42, tableW * 0.42]) {
    for (const lz of [-tableD * 0.38, tableD * 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.0, 0.26), mats.timberMat);
      leg.position.set(lx, 0.54, 0.2 + lz); grp.add(leg);
    }
  }
  colliders.addBox(x, z + 0.2, tableW * 0.5, tableD * 0.5, 0, floorH + 1.5);

  if (isMain) {
    const mapPlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: 0x1c4a3b, roughness: 0.5 }));
    mapPlate.position.set(0, 1.22, 0.2);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.trimGoldMat); orb.position.set(0, 1.72, 0.2);
    grp.add(mapPlate, orb);
    for (const sx of [-1, 1]) {
      propPromises.push(spawnGlbProp('crate.glb', { targetHeight: 1.1 }).then(c => { c.position.set(sx * (hw - 2.4), 0.14, -hd + 2.6); grp.add(c); }));
      propPromises.push(spawnGlbProp('barrel.glb', { targetHeight: 1.05 }).then(b => { b.position.set(sx * (hw - 4.0), 0.14, -hd + 2.4); grp.add(b); }));
    }
  } else {
    propPromises.push(spawnGlbProp('cup-tea.glb', { targetHeight: 0.36 }).then(m => { m.position.set(-0.9, 1.18, 0.2); grp.add(m); }));
    propPromises.push(spawnGlbProp('cup-tea.glb', { targetHeight: 0.36 }).then(m => { m.position.set(0.9, 1.18, 0.2); grp.add(m); }));
    propPromises.push(spawnGlbProp('bowl-soup.glb', { targetHeight: 0.46 }).then(m => { m.position.set(0, 1.18, 0.2); grp.add(m); }));
    for (const sx of [-1, 1]) propPromises.push(spawnGlbProp('crate.glb', { targetHeight: 1.0 }).then(c => { c.position.set(sx * (hw - 2.4), 0.14, -hd + 2.4); grp.add(c); }));
  }
  return flame;
}

function buildHallRoofGroup(ctx, cutoutGrp, spinningWheels) {
  const { grp, hall, wallH, hd, mats } = ctx;
  const { width: W, depth: D } = hall;
  const maxDim = Math.max(W, D);
  const sx = (W / maxDim) * 1.12;
  const sz = (D / maxDim) * 1.12;
  const rLow = maxDim * 0.78;
  const rHigh = maxDim * 0.45;
  const roofLower = new THREE.Mesh(applyPyramidRoofUvs(new THREE.ConeGeometry(rLow, 3.0, 4), rLow, 3.0, sx, sz, 1.9), mats.roofMat);
  roofLower.rotation.y = Math.PI / 4; roofLower.scale.set(sx, 1, sz);
  roofLower.position.y = wallH + 1.55; roofLower.castShadow = true; roofLower.receiveShadow = true;
  const fasciaLow = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(W * 1.08, 0.28, D * 1.08), W * 1.08, 0.28, D * 1.08, 2.2), mats.timberMat);
  fasciaLow.position.y = wallH + 0.08; fasciaLow.castShadow = true;
  const roofUpper = new THREE.Mesh(applyPyramidRoofUvs(new THREE.ConeGeometry(rHigh, 2.1, 4), rHigh, 2.1, sx, sz, 1.6), mats.roofMat);
  roofUpper.rotation.y = Math.PI / 4; roofUpper.scale.set(sx, 1, sz);
  roofUpper.position.y = wallH + 3.45; roofUpper.castShadow = true; roofUpper.receiveShadow = true;
  const fasciaHigh = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(W * 0.62, 0.24, D * 0.62), W * 0.62, 0.24, D * 0.62, 2.0), mats.timberMat);
  fasciaHigh.position.y = wallH + 2.42;
  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(W * 0.44, 0.28, 0.38), mats.trimGoldMat); ridgeBeam.position.y = wallH + 4.48;
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.96, 0.18), mats.timberMat); signBack.position.set(0, wallH - 0.34, hd + 0.46);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.72, 0.16), mats.trimGoldMat); signBoard.position.set(0, wallH - 0.34, hd + 0.54);
  cutoutGrp.add(roofLower, fasciaLow, roofUpper, fasciaHigh, ridgeBeam, signBack, signBoard);
  if (hall.withDome) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.trimGoldMat);
    dome.position.set(0, wallH + 4.3, 0); cutoutGrp.add(dome);
  }
  if (hall.withWindmill && spinningWheels) {
    const millPivot = new THREE.Group(); millPivot.name = `building_windmill_top_fan_${hall.id}`; millPivot.position.set(0, wallH + 3.2, hd + 0.9);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 10), mats.timberMat); hub.rotation.x = Math.PI / 2; millPivot.add(hub);
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.78 });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.6, 0.14), mats.timberMat); spar.position.y = 2.3;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.6, 0.06), sailMat); cloth.position.set(0.55, 2.5, 0.04);
      arm.add(spar, cloth); millPivot.add(arm);
    }
    grp.add(millPivot); spinningWheels.push({ pivot: millPivot, axis: 'z', speed: 0.85 });
  }
}

function upgradeHallGlbMaterials(root, windowGlowMats, pbr) {
  const seen = new Map();
  root.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const orig = obj.material;
    const name = orig.name || '';
    if (seen.has(orig.uuid)) {
      obj.material = seen.get(orig.uuid);
      if (name.includes('Mat_ShojiPane')) obj.castShadow = false;
      return;
    }
    const mat = orig.clone();
    const hasCol = Boolean(obj.geometry?.getAttribute?.('color'));
    if (name.includes('Mat_ShojiPane')) {
      mat.color.setHex(0xffffff);
      mat.map = pbr.shojiWindow.map;
      mat.emissive.setHex(0xffb347);
      mat.emissiveMap = pbr.shojiWindow.emissiveMap;
      mat.emissiveIntensity = 1.25;
      mat.roughness = 0.42;
      mat.vertexColors = false;
      obj.castShadow = false;
      windowGlowMats.push(mat);
    } else if (name.includes('Mat_HallRoof')) {
      mat.map = pbr.roofTile.map;
      mat.bumpMap = pbr.roofTile.bumpMap;
      mat.bumpScale = 0.22;
      mat.roughnessMap = pbr.roofTile.roughnessMap;
      mat.roughness = 0.84;
      mat.vertexColors = hasCol;
    } else if (name.includes('Mat_HallStone')) {
      mat.map = pbr.stone.map;
      mat.bumpMap = pbr.stone.bumpMap;
      mat.bumpScale = 0.08;
      mat.roughnessMap = pbr.stone.roughnessMap;
      mat.roughness = 1.0;
      mat.vertexColors = hasCol;
    } else if (name.includes('Mat_HallFloor')) {
      mat.map = pbr.timber.map;
      mat.bumpMap = pbr.timber.bumpMap;
      mat.bumpScale = 0.04;
      mat.roughnessMap = pbr.timber.roughnessMap;
      mat.roughness = 0.84;
      mat.vertexColors = hasCol;
    } else if (name.includes('Mat_HallTimber')) {
      mat.map = pbr.timber.map;
      mat.bumpMap = pbr.timber.bumpMap;
      mat.bumpScale = 0.05;
      mat.roughnessMap = pbr.timber.roughnessMap;
      mat.roughness = 0.92;
      mat.vertexColors = hasCol;
    } else if (name.includes('Mat_HallPortalRed')) {
      mat.color.setHex(0xd94130);
      mat.map = pbr.timber.map;
      mat.bumpMap = pbr.timber.bumpMap;
      mat.bumpScale = 0.02;
      mat.roughness = 0.42;
      mat.vertexColors = hasCol;
    } else if (name.includes('Mat_HallCarpet')) {
      mat.map = pbr.carpet.map;
      mat.bumpMap = pbr.carpet.bumpMap;
      mat.bumpScale = 0.03;
      mat.roughness = 0.92;
      mat.vertexColors = hasCol;
    } else if (name.includes('Mat_HallGold')) {
      mat.roughness = 0.28;
      mat.metalness = 0.78;
      mat.vertexColors = hasCol;
    } else {
      mat.roughness = Math.max(0.68, mat.roughness ?? 0.78);
      mat.vertexColors = hasCol;
    }
    mat.needsUpdate = true;
    seen.set(orig.uuid, mat);
    obj.material = mat;
  });
}

function addHallCollidersAndLiveProps(ctx, cutoutGrp, isMain, hearthFlames, spinningWheels) {
  const { grp, colliders, hall, x, z, floorH, wallH, hw, hd, mats, pbr, glowEffects } = ctx;
  const { width: W, depth: D, doorWidth } = hall;
  const wallT = 0.6;
  const addBoxCol = (lx, lz, w, d, h = wallH) => colliders.addBox(x + lx, z + lz, w * 0.5, d * 0.5, 0, floorH + h + 0.5);
  addBoxCol(0, -hd + wallT * 0.5, W, wallT);
  addBoxCol(-hw + wallT * 0.5, 0, wallT, D);
  addBoxCol(hw - wallT * 0.5, 0, wallT, D);
  const sideW = (W - doorWidth) * 0.5;
  addBoxCol(-hw + sideW * 0.5, hd - wallT * 0.5, sideW, wallT);
  addBoxCol(hw - sideW * 0.5, hd - wallT * 0.5, sideW, wallT);
  addBoxCol(0, -hd + 1.55, 4.1, 2.0, 3.2);
  const tableW = isMain ? 4.8 : 3.8; const tableD = isMain ? 2.8 : 2.4;
  addBoxCol(0, 0.2, tableW, tableD, 1.5);

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.32, 7),
    new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff6e1a, emissiveIntensity: 2.3, roughness: 0.2 }),
  );
  flame.position.set(0, 0.96, -hd + 2.23);
  grp.add(flame);
  hearthFlames.push({ flame, light: null, x, y: floorH + 1.5, z: z - hd + 3.0, phase: x * 0.1 });

  if (isMain) {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mats.trimGoldMat);
    orb.position.set(0, 1.72, 0.2);
    grp.add(orb);
  }

  for (const s of [-1, 1]) {
    const lx = s * (doorWidth * 0.5 + 0.14); const lz = hd + 0.95;
    const lampBracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.88), mats.timberMat);
    lampBracket.position.set(lx, 3.9, hd + 0.56);
    const lampCord = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.06), mats.timberMat);
    lampCord.position.set(lx, 3.84, lz);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.46), mats.windowMat);
    lamp.position.set(lx, 3.45, lz);
    const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.24, 4), mats.timberMat);
    lampCap.rotation.y = Math.PI / 4; lampCap.position.set(lx, 3.84, lz);
    const lampBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.54), mats.timberMat);
    lampBase.position.set(lx, 3.12, lz);
    const porchSprite = createGlowSprite(pbr.lanternGlow, 4.4, 0xffba5c, 0.72);
    porchSprite.position.set(lx, 3.45, lz + 0.18);
    const porchPool = createLightPoolDisc(pbr.lanternGlow, 4.8, 0xffad48, 0.48);
    porchPool.position.set(lx, 0.16, lz + 0.55);
    glowEffects.push({ sprite: porchSprite, pool: porchPool, baseSprite: 0.86, basePool: 0.54, baseScale: 4.4, phase: (ctx.x + s * 7) * 0.2 });
    cutoutGrp.add(lampBracket, lampCord, lamp, lampCap, lampBase);
    grp.add(porchSprite, porchPool);
  }

  if (hall.withWindmill && spinningWheels) {
    const millPivot = new THREE.Group(); millPivot.name = `building_windmill_top_fan_${hall.id}`; millPivot.position.set(0, wallH + 3.2, hd + 0.9);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 10), mats.timberMat); hub.rotation.x = Math.PI / 2; millPivot.add(hub);
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf4e8ce, roughness: 0.78 });
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group(); arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.6, 0.14), mats.timberMat); spar.position.y = 2.3;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.6, 0.06), sailMat); cloth.position.set(0.55, 2.5, 0.04);
      arm.add(spar, cloth); millPivot.add(arm);
    }
    grp.add(millPivot); spinningWheels.push({ pivot: millPivot, axis: 'z', speed: 0.85 });
  }
  return flame;
}

/* Enterable grand halls loaded from Blender+KayKit GLBs with procedural PBR upgrade and roof cutouts. */
function buildEnterableGrandHall(parent, colliders, hall, { windowGlowMats, roofGroups, hearthFlames, spinningWheels, pbr, glowEffects }) {
  const { x, z, width: W, depth: D, floorH } = hall;
  const isMain = hall.id === 'grand-hall';
  const grp = new THREE.Group(); grp.name = `Hall_${hall.id}`; grp.position.set(x, floorH, z); parent.add(grp);
  const cutoutGrp = new THREE.Group(); cutoutGrp.name = `Cutout_${hall.id}`; grp.add(cutoutGrp);
  const ctx = {
    grp, colliders, hall, x, z, floorH, wallH: isMain ? 5.6 : 4.8, hw: W * 0.5, hd: D * 0.5,
    mats: createHallMaterials(hall, isMain, windowGlowMats, pbr), propPromises: [], pbr, glowEffects,
  };
  const flame = addHallCollidersAndLiveProps(ctx, cutoutGrp, isMain, hearthFlames, spinningWheels);
  const glbPromise = spawnWorldGlbScene(`hall-${hall.id}.glb`)
    .then(glbScene => {
      upgradeHallGlbMaterials(glbScene, windowGlowMats, pbr);
      const intNode = glbScene.getObjectByName(`Interior_${hall.id}`);
      const cutNode = glbScene.getObjectByName(`Cutout_${hall.id}`);
      if (intNode) while (intNode.children.length) grp.add(intNode.children[0]);
      if (cutNode) while (cutNode.children.length) cutoutGrp.add(cutNode.children[0]);
      if (!intNode && !cutNode) grp.add(glbScene);
      cutoutGrp.userData._mgCutoutPrepared = false;
      prepareCutoutGroup(cutoutGrp);
    })
    .catch(() => {
      buildHallWallsAndPorch(ctx, cutoutGrp);
      buildHallInteriorProps(ctx, isMain, hearthFlames);
      buildHallRoofGroup(ctx, cutoutGrp, spinningWheels);
      cutoutGrp.userData._mgCutoutPrepared = false;
      prepareCutoutGroup(cutoutGrp);
    });
  roofGroups.push({ hall, roofGrp: cutoutGrp, opacity: 1 });
  return {
    id: `interior-${hall.id}`, kind: hall.interactKind || 'toybox', hallId: hall.id,
    label: hall.interactLabel || `Meja ${hall.name}`, x, z: z + 0.2, y: floorH + 0.16, radius: 4.4,
    group: grp, animMesh: flame, pulse: 0, ready: Promise.allSettled([glbPromise, ...ctx.propPromises]),
  };
}

function buildBridgeDeckAndAbutments(bridgeGrp, spec, mats) {
  const { len, width, yA, yB, archY, archSlope } = spec;
  const plankCount = Math.max(30, Math.round(len / 1.8));
  const plankW = (len / plankCount) * 1.08;
  const plankGeo = applyWorldBoxUvs(new THREE.BoxGeometry(plankW, 0.2, width - 0.16), plankW, 0.2, width - 0.16, 1.8);
  for (let i = 0; i < plankCount; i++) {
    const t = (i + 0.5) / plankCount;
    const plank = new THREE.Mesh(plankGeo, i % 2 === 0 ? mats.deckLight : mats.deckDark);
    plank.position.set((t - 0.5) * len, archY(t), 0); plank.rotation.z = archSlope(t);
    plank.castShadow = true; plank.receiveShadow = true; bridgeGrp.add(plank);
  }
  const abutGeo = applyWorldBoxUvs(new THREE.BoxGeometry(3.2, 5.2, width + 0.8), 3.2, 5.2, width + 0.8, 2.2);
  for (const [dir, endY] of [[-1, yA], [1, yB]]) {
    const abut = new THREE.Mesh(abutGeo, mats.stoneMat);
    abut.position.set(dir * (len * 0.5 + 0.15), endY - 2.52, 0);
    abut.receiveShadow = true; abut.castShadow = true; bridgeGrp.add(abut);
  }
}

function buildBridgeSideRails(bridgeGrp, spec, mats, pbr, glowEffects) {
  const { len, halfW, archY } = spec;
  const pilingGeo = applyCylinderUvs(new THREE.CylinderGeometry(0.22, 0.28, 6.8, 8), 0.25, 6.8, 2.0);
  for (const side of [-1, 1]) {
    const sz = side * (halfW - 0.12);
    for (let i = 0; i < 14; i++) {
      const x0 = (i / 14 - 0.5) * len; const y0 = archY(i / 14);
      const x1 = ((i + 1) / 14 - 0.5) * len; const y1 = archY((i + 1) / 14);
      const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.05; const ang = Math.atan2(y1 - y0, x1 - x0);
      const str = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(segLen, 0.34, 0.24), segLen, 0.34, 0.24, 2.2), mats.beamMat);
      str.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.1, sz); str.rotation.z = ang; str.castShadow = true;
      const top = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(segLen, 0.16, 0.16), segLen, 0.16, 0.16, 2.2), mats.railMat);
      top.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 1.02, sz); top.rotation.z = ang; top.castShadow = true;
      const mid = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(segLen, 0.09, 0.11), segLen, 0.09, 0.11, 2.2), mats.beamMat);
      mid.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.55, sz); mid.rotation.z = ang;
      bridgeGrp.add(str, top, mid);
    }
    for (let i = 0; i <= 10; i++) {
      const t = i / 10; const lx = (t - 0.5) * len; const ly = archY(t);
      const isEnd = i === 0 || i === 10 || i === 5; const postH = isEnd ? 1.52 : 1.12;
      const pw = isEnd ? 0.24 : 0.15;
      const post = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(pw, postH, pw), pw, postH, pw, 1.8, { vertical: true }), isEnd ? mats.railMat : mats.beamMat);
      post.position.set(lx, ly + postH * 0.5 - 0.04, sz); post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(isEnd ? 0.3 : 0.2, 0.08, isEnd ? 0.3 : 0.2), mats.brassMat);
      cap.position.set(lx, ly + postH - 0.02, sz); bridgeGrp.add(post, cap);
      if (isEnd) {
        const orb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), mats.lampMat); orb.position.set(lx, ly + postH + 0.18, sz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), mats.beamMat); roof.rotation.y = Math.PI / 4; roof.position.set(lx, ly + postH + 0.4, sz);
        const sprite = createGlowSprite(pbr.lanternGlow, 2.35, 0xffc068, 0.52);
        sprite.position.set(lx, ly + postH + 0.18, sz);
        const pool = createLightPoolDisc(pbr.lanternGlow, 2.2, 0xffb357, 0.26);
        pool.position.set(lx, ly + 0.12, sz - side * 0.65);
        glowEffects.push({ sprite, pool, baseSprite: 0.58, basePool: 0.3, baseScale: 2.35, phase: i * 1.1 + side * 0.7 });
        bridgeGrp.add(orb, roof, sprite, pool);
      }
    }
    for (const pt of [0.2, 0.42, 0.58, 0.8]) {
      const p = new THREE.Mesh(pilingGeo, mats.beamMat); p.position.set((pt - 0.5) * len, archY(pt) - 2.3, sz * 0.92); bridgeGrp.add(p);
    }
  }
}

function buildFestivalBridge(parent, colliders, br, windowGlowMats, pbr, glowEffects) {
  const dx = br.x2 - br.x1; const dz = br.z2 - br.z1; const len = Math.hypot(dx, dz) || 1;
  const ry = -Math.atan2(dz, dx); const { yA, yB } = getBridgeEndpoints(br);
  const bridgeGrp = new THREE.Group(); bridgeGrp.position.set((br.x1 + br.x2) * 0.5, 0, (br.z1 + br.z2) * 0.5); bridgeGrp.rotation.y = ry;
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff0be, emissive: 0xffb84d, emissiveIntensity: 1.5, roughness: 0.3 });
  windowGlowMats.push(lampMat);
  const mats = {
    deckLight: new THREE.MeshStandardMaterial({ color: 0xbd8552, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.05, roughnessMap: pbr.timber.roughnessMap, roughness: 0.9 }),
    deckDark: new THREE.MeshStandardMaterial({ color: 0xa46d3d, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.05, roughnessMap: pbr.timber.roughnessMap, roughness: 0.94 }),
    beamMat: new THREE.MeshStandardMaterial({ color: 0x6b4226, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.05, roughnessMap: pbr.timber.roughnessMap, roughness: 0.94 }),
    railMat: new THREE.MeshStandardMaterial({ color: 0xb63928, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.035, roughness: 0.56 }),
    stoneMat: new THREE.MeshStandardMaterial({ color: 0xb3ac9c, map: pbr.stone.map, bumpMap: pbr.stone.bumpMap, bumpScale: 0.08, roughnessMap: pbr.stone.roughnessMap, roughness: 1.0 }),
    brassMat: new THREE.MeshStandardMaterial({ color: 0xe8b75a, roughness: 0.28, metalness: 0.8 }),
    lampMat,
  };
  const archY = t => yA + (yB - yA) * t + Math.sin(t * Math.PI) * br.arch;
  const archSlope = t => Math.atan2(((yB - yA) + Math.cos(t * Math.PI) * Math.PI * br.arch) / len, 1);
  const spec = { len, width: br.halfW * 2, halfW: br.halfW, yA, yB, archY, archSlope };
  buildBridgeDeckAndAbutments(bridgeGrp, spec, mats);
  buildBridgeSideRails(bridgeGrp, spec, mats, pbr, glowEffects);
  parent.add(bridgeGrp);
  const railOffset = br.halfW + 0.16; const maxH = Math.max(yA, yB) + br.arch + 1.6;
  const px = -dz / len; const pz = dx / len;
  for (const side of [-1, 1]) {
    colliders.addBox((br.x1 + br.x2) * 0.5 + px * side * railOffset, (br.z1 + br.z2) * 0.5 + pz * side * railOffset, len * 0.48, 0.18, -ry, maxH);
  }
}

const VILLAGE_BANNER_SPOTS = [
  ['banner-red.glb', 18.5, 19.5, Math.PI / 4], ['banner-green.glb', -18.5, 19.5, -Math.PI / 4],
  ['banner-red.glb', 18.5, 44.5, -Math.PI / 4], ['banner-green.glb', -18.5, 44.5, Math.PI / 4],
  ['banner-red.glb', 16.5, -2, 0], ['banner-green.glb', -16.5, -2, 0],
  ['banner-red.glb', 158, -58, -0.5], ['banner-green.glb', -84, -142, 0.4],
  ['banner-red.glb', -172, 30, 0.5], ['banner-green.glb', 132, 154, -0.4],
];
const VILLAGE_MARKET_PROPS = [
  ['cart-high.glb', 42, 30, -0.5, 1.9, 1.1, 0.8], ['cart.glb', -54, 34, 0.4, 1.65, 1.0, 0.75],
  ['cart-high.glb', 148, 174, -0.3, 1.9, 1.1, 0.8], ['crate.glb', -48, 18, 0.3, 1.1, 0.6, 0.6],
  ['barrel.glb', -51, 21, 0, 1.05, 0.5, 0.5], ['crate.glb', 150, 188, -0.3, 1.1, 0.6, 0.6],
  ['barrel.glb', 153, 185, 0, 1.05, 0.5, 0.5],
];
const VILLAGE_TREES = [
  ['tree-high-round.glb', 36, -34, 7.0, 0xf2a5b6, 0.5], ['tree-high-round.glb', 68, -28, 6.8, 0xf2a5b6, 0.5],
  ['tree-high.glb', 88, 16, 7.2], ['tree.glb', 82, 54, 6.2], ['tree-high.glb', 52, 86, 6.8],
  ['tree-high.glb', -36, -36, 7.2], ['tree-high.glb', -76, -12, 7.0], ['tree.glb', -88, 16, 6.4],
  ['tree-crooked.glb', -72, 68, 6.0], ['tree-high.glb', -34, 86, 6.8], ['tree-high-round.glb', 18, 92, 6.4],
  ['tree-high-round.glb', -18, 92, 6.4], ['tree-high.glb', 42, -52, 6.8], ['tree-high.glb', -18, -56, 6.8],
  ['tree-crooked.glb', 98, 42, 6.0], ['tree-crooked.glb', -94, 58, 6.0],
  ['tree-high-round.glb', 176, -54, 7.2, 0xf2a5b6, 0.58], ['tree-high-round.glb', 238, -76, 7.4, 0xf2a5b6, 0.58],
  ['tree-high-round.glb', 234, -122, 7.0, 0xf2a5b6, 0.56], ['tree.glb', 182, -132, 6.4, 0xf2a5b6, 0.52],
  ['tree-high-round.glb', 248, -100, 7.2, 0xf2a5b6, 0.56], ['tree-high-round.glb', 194, -44, 6.6, 0xf2a5b6, 0.54],
  ['tree-high.glb', -144, -168, 7.2], ['tree-high.glb', -148, -214, 7.4], ['tree.glb', -62, -214, 6.4],
  ['tree-high.glb', -54, -172, 6.8], ['tree-crooked.glb', -118, -146, 6.0], ['tree-high.glb', -188, -6, 7.0],
  ['tree.glb', -254, 54, 6.4], ['tree-crooked.glb', -222, 82, 6.2], ['tree-high.glb', -258, -14, 7.2],
  ['tree-high.glb', -190, 82, 6.6], ['tree-high-round.glb', 196, 152, 6.8], ['tree-high-round.glb', 206, 206, 6.6],
  ['tree.glb', 142, 224, 6.2], ['tree-high.glb', 184, 224, 6.8],
];
const VILLAGE_ROCKS = [
  ['rock-small.glb', 26, 8, 1.1, 0.8], ['rock-wide.glb', -26, 8, 1.3, 1.0],
  ['rock-small.glb', 94, 28, 1.3, 0.9], ['rock-wide.glb', -96, 12, 1.35, 1.05],
  ['rock-small.glb', 246, -64, 1.3, 0.9], ['rock-wide.glb', -260, 42, 1.4, 1.1],
  ['rock-small.glb', -60, -222, 1.25, 0.85], ['rock-wide.glb', 202, 174, 1.35, 1.05],
];
const VILLAGE_FLORA = [
  ['flowers.glb', 18.0, 29.0, 0.24], ['flowers.glb', -18.0, 29.0, 0.24], ['flowers.glb', 18.0, 39.5, 0.24],
  ['flowers.glb', -18.0, 39.5, 0.24], ['flowers.glb', 188, -74, 0.26], ['flowers.glb', -208, 24, 0.26],
  ['flowers.glb', -86, -168, 0.26], ['flowers.glb', 144, 162, 0.26], ['grass.glb', 34, 48, 0.55],
  ['grass.glb', -34, 48, 0.55], ['grass.glb', 186, -104, 0.55], ['grass.glb', -210, 56, 0.55],
];

function buildFountainWaterEffect(g, centerY, pbr) {
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x3bb6c9,
    emissive: 0x154f63,
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.18,
    transparent: true,
    opacity: 0.88,
  });
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(2.18, 32), waterMat);
  waterDisc.name = 'GlowPool_FountainWater';
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.set(0, centerY + 0.56, 32);
  waterDisc.receiveShadow = true;
  g.add(waterDisc);

  const dropCount = 36;
  const posArr = new Float32Array(dropCount * 3);
  const seeds = [];
  for (let i = 0; i < dropCount; i++) {
    const ang = (i / dropCount) * Math.PI * 2;
    seeds.push({ ang, phase: (i / dropCount) * 1.4, rad: 0.35 + (i % 4) * 0.28, spd: 0.9 + (i % 3) * 0.18 });
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  const dropMat = new THREE.PointsMaterial({
    color: 0xeafaff,
    map: pbr?.lanternGlow || null,
    size: 0.26,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    alphaTest: 0.04,
  });
  const drops = new THREE.Points(dropGeo, dropMat);
  drops.name = 'FountainSpray';
  g.add(drops);

  return {
    update(elapsed, camPos = null) {
      waterMat.emissiveIntensity = 0.38 + Math.sin(elapsed * 2.2) * 0.1;
      const camDist = camPos ? Math.hypot(camPos.x, camPos.z - 32) : 20;
      const fade = Math.max(0, Math.min(1, (camDist - 4.0) / 3.5));
      dropMat.opacity = 0.84 * fade;
      drops.visible = fade > 0.02;
      if (!drops.visible) return;
      for (let i = 0; i < dropCount; i++) {
        const s = seeds[i];
        const t = ((elapsed * s.spd) + s.phase) % 1;
        const r = s.rad * t;
        const y = centerY + 1.38 + Math.sin(t * Math.PI) * 0.65 - t * 0.78;
        posArr[i * 3] = Math.cos(s.ang + elapsed * 0.25) * r;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = 32 + Math.sin(s.ang + elapsed * 0.25) * r;
      }
      dropGeo.attributes.position.needsUpdate = true;
    },
  };
}

function placeArchipelagoToriiAndProps(g, colliders, propPromises, pbr) {
  for (let i = 0; i < 6; i++) propPromises.push(placeProp(g, 'planks.glb', { x: 132 - i * 3.0, z: 196 + i * 0.6, y: 1.48, ry: -0.2, scale: 3.1, cast: false, receive: true }));
  const centerY = sampleTerrainHeight(0, 32);
  const ringGeo = new THREE.RingGeometry(2.75, 11.5, 48);
  const ringUv = ringGeo.getAttribute('uv');
  const ringPos = ringGeo.getAttribute('position');
  for (let i = 0; i < ringUv.count; i++) ringUv.setXY(i, ringPos.getX(i) / 1.35, ringPos.getY(i) / 1.35);
  ringUv.needsUpdate = true;
  const stonePlazaMat = new THREE.MeshStandardMaterial({
    color: 0xe3dac6,
    map: pbr.stone.map,
    bumpMap: pbr.stone.bumpMap,
    bumpScale: 0.025,
    roughnessMap: pbr.stone.roughnessMap,
    roughness: 1.0,
  });
  const plazaRing = new THREE.Mesh(ringGeo, stonePlazaMat);
  plazaRing.rotation.x = -Math.PI / 2; plazaRing.position.set(0, centerY + 0.03, 32); plazaRing.receiveShadow = true; g.add(plazaRing);
  const curbGeo = new THREE.TorusGeometry(11.56, 0.28, 8, 56);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xbfb5a1,
    map: pbr.stone.map,
    bumpMap: pbr.stone.bumpMap,
    bumpScale: 0.04,
    roughnessMap: pbr.stone.roughnessMap,
    roughness: 1.0,
  });
  const plazaCurb = new THREE.Mesh(curbGeo, curbMat);
  plazaCurb.rotation.x = -Math.PI / 2;
  plazaCurb.scale.set(1, 1, 0.42);
  plazaCurb.position.set(0, centerY + 0.03, 32);
  plazaCurb.receiveShadow = true;
  plazaCurb.castShadow = true;
  g.add(plazaCurb);
  const fountainFx = buildFountainWaterEffect(g, centerY, pbr);
  propPromises.push(placeProp(g, 'fountain.glb', { x: 0, z: 32, y: centerY, scale: 3.0 }));
  colliders.addCircle(0, 32, 2.9, centerY + 1.8);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c3720, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.04, roughness: 0.88 });
  const poleBaseMat = new THREE.MeshStandardMaterial({ color: 0x9b9282, map: pbr.stone.map, bumpMap: pbr.stone.bumpMap, bumpScale: 0.05, roughness: 0.96 });
  const poleCapMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.3, metalness: 0.72 });
  VILLAGE_BANNER_SPOTS.forEach(([f, x, z, ry]) => {
    const by = sampleTerrainHeight(x, z);
    const mast = new THREE.Group();
    mast.position.set(x, by, z);
    mast.rotation.y = ry;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.46), poleBaseMat);
    base.position.y = 0.08; base.receiveShadow = true; base.castShadow = true;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 4.15, 8), poleMat);
    pole.position.set(-0.14, 2.08, 0); pole.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), poleCapMat);
    finial.position.set(-0.14, 4.2, 0);
    mast.add(base, pole, finial);
    g.add(mast);
    propPromises.push(placeProp(g, f, { x, z, yOffset: 1.15, ry, targetHeight: 2.75 }));
    colliders.addCircle(x, z, 0.48, by + 4.2);
  });
  VILLAGE_MARKET_PROPS.forEach(([f, x, z, ry, h, hx, hz]) => { propPromises.push(placeProp(g, f, { x, z, ry, targetHeight: h })); colliders.addBox(x, z, hx, hz, ry, sampleTerrainHeight(x, z) + h); });
  const vermilion = new THREE.MeshStandardMaterial({ color: 0xb93829, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.035, roughness: 0.56 });
  const toriiY = sampleTerrainHeight(166, -66); const torii = new THREE.Group(); torii.position.set(166, toriiY, -66); torii.rotation.y = 0.65;
  for (const s of [-2.8, 2.8]) {
    const col = new THREE.Mesh(applyCylinderUvs(new THREE.CylinderGeometry(0.24, 0.28, 5.8, 12), 0.26, 5.8, 2.0), vermilion); col.position.set(s, 2.9, 0); col.castShadow = true; torii.add(col);
    colliders.addCircle(166 + s * Math.cos(0.65), -66 - s * Math.sin(0.65), 0.42, toriiY + 5.8);
  }
  const beamTop = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(7.2, 0.42, 0.58), 7.2, 0.42, 0.58, 2.2), vermilion); beamTop.position.y = 5.75; beamTop.castShadow = true;
  const beamSub = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(5.8, 0.28, 0.38), 5.8, 0.28, 0.38, 2.2), vermilion); beamSub.position.y = 4.7; beamSub.castShadow = true;
  torii.add(beamTop, beamSub); g.add(torii);
  propPromises.push(placeProp(g, 'tower-small.glb', { x: -246, z: 6, yOffset: -0.25, ry: 0.6, targetHeight: 10.5 }));
  colliders.addCircle(-246, 6, 3.0, sampleTerrainHeight(-246, 6) + 10.5);
  return fountainFx;
}

function placeAsia3dLandmarks(g, colliders, propPromises) {
  const addAsiaProp = async (file, opts, colFn = null) => {
    try {
      const m = await spawnGlbProp(file, {
        targetHeight: opts.targetHeight,
        cast: opts.cast ?? true,
        receive: opts.receive ?? true,
      });
      m.name = `Asia3D_${file.replace(/\.glb$/, '')}`;
      const baseY = opts.y != null ? opts.y : sampleTerrainHeight(opts.x, opts.z);
      m.position.set(opts.x, baseY + (opts.yOffset || 0), opts.z);
      m.rotation.y = opts.ry || 0;
      g.add(m);
      if (colFn) colFn(baseY);
    } catch {
      // Optional CC BY 4.0 showcase prop skipped cleanly if unavailable
    }
  };

  // Candi Bentar gateway framing the southern entrance of Alun-Alun Nusantara
  propPromises.push(addAsiaProp('asia-split-gate.glb', { x: 0, z: 56, yOffset: -0.08, ry: 0, targetHeight: 8.6 }, by => {
    colliders.addBox(-3.6, 56, 1.3, 1.4, 0, by + 8.6);
    colliders.addBox(3.6, 56, 1.3, 1.4, 0, by + 8.6);
  }));

  // Pendopo Joglo pavilion on the open western terrace of Main Island
  propPromises.push(addAsiaProp('asia-joglo.glb', { x: -48, z: -16, yOffset: -0.1, ry: 0.12, targetHeight: 7.4 }, by => {
    for (const sx of [-4.2, 4.2]) {
      for (const sz of [-3.6, 3.6]) {
        colliders.addCircle(-48 + sx, -16 + sz, 0.45, by + 4.0);
      }
    }
  }));

  // Sudut Gamelan Jawa flanking the front apron of Pendopo Joglo
  propPromises.push(addAsiaProp('asia-gambang.glb', { x: -43.5, z: -5.5, yOffset: -0.02, ry: 0.18, targetHeight: 1.05 }, by => {
    colliders.addBox(-43.5, -5.5, 1.15, 0.55, 0.18, by + 1.2);
  }));
  propPromises.push(addAsiaProp('asia-saron.glb', { x: -52.5, z: -5.5, yOffset: -0.02, ry: -0.18, targetHeight: 0.88 }, by => {
    colliders.addBox(-52.5, -5.5, 0.95, 0.45, -0.18, by + 1.1);
  }));

  // Bubble tea stand rounding out the Culinary Bazaar beside Kedai Ramen
  propPromises.push(addAsiaProp('asia-bubble-tea.glb', { x: 29, z: 40, yOffset: -0.04, ry: -0.62, targetHeight: 3.4 }, by => {
    colliders.addBox(29, 40, 1.5, 1.2, -0.62, by + 3.4);
  }));

  // Parked Nusantara becak between Alun-Alun and Kios Suvenir
  propPromises.push(addAsiaProp('asia-becak.glb', { x: -28, z: 30, yOffset: -0.03, ry: 0.65, targetHeight: 1.95 }, by => {
    colliders.addBox(-28, 30, 1.0, 1.3, 0.65, by + 1.95);
  }));

  // Monas on a dedicated flat eastern terrace with solid stone foundation skirt
  propPromises.push(addAsiaProp('asia-monas.glb', { x: 62, z: 14, yOffset: -0.14, ry: 0.25, targetHeight: 22.0 }, by => {
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0xb7ab98, roughness: 0.92 });
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.6, 15.2), skirtMat);
    skirt.name = 'Asia3D_MonasSkirt';
    skirt.position.set(62, by - 1.32, 14);
    skirt.rotation.y = 0.25;
    skirt.receiveShadow = true;
    g.add(skirt);
    colliders.addBox(62, 14, 7.6, 7.6, 0.25, by + 22.0);
  }));
}

function buildHorizonVolcanoes(scene) {
  const spots = [
    { x: -32, z: -520, ry: 0.2, h: 175 },
    { x: 455, z: -295, ry: 1.85, h: 122 },
    { x: -465, z: -265, ry: 3.45, h: 112 },
  ];
  return Promise.allSettled(spots.map(async (s, i) => {
    try {
      const m = await spawnGlbProp('asia-volcano.glb', { targetHeight: s.h, cast: false, receive: false });
      m.name = `Asia3D_HorizonVolcano_${i}`;
      m.position.set(s.x, -4.0, s.z);
      m.rotation.y = s.ry;
      scene.add(m);
    } catch {
      // Distant skyline volcano skipped cleanly if missing
    }
  }));
}

function populateBigVillage(parent, colliders, spinningWheels, windowGlowMats, roofGroups, hearthFlames, pbr, glowEffects) {
  const g = new THREE.Group(); g.name = 'Archipelago_Structures'; parent.add(g);
  const propPromises = [];
  for (const br of BRIDGES) buildFestivalBridge(g, colliders, br, windowGlowMats, pbr, glowEffects);
  const hallInteractables = GRAND_HALLS.map(h => buildEnterableGrandHall(g, colliders, h, { windowGlowMats, roofGroups, hearthFlames, spinningWheels, pbr, glowEffects }));
  hallInteractables.forEach(h => { if (h.ready) propPromises.push(h.ready); });
  const fountainFx = placeArchipelagoToriiAndProps(g, colliders, propPromises, pbr);
  placeAsia3dLandmarks(g, colliders, propPromises);
  VILLAGE_TREES.forEach(([file, x, z, h, tint, ts], idx) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.18, ry: idx * 1.1, targetHeight: h, tint: tint || null, tintStrength: ts || 0.35 }));
    colliders.addCircle(x, z, 0.85, sampleTerrainHeight(x, z) + h);
  });
  VILLAGE_ROCKS.forEach(([file, x, z, h, r], i) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.14, ry: i * 0.9, targetHeight: h }));
    colliders.addCircle(x, z, r, sampleTerrainHeight(x, z) + h);
  });
  VILLAGE_FLORA.forEach(([file, x, z, h], i) => propPromises.push(placeProp(g, file, { x, z, yOffset: -0.06, ry: i * 0.85, targetHeight: h, cast: false })));
  return { group: g, hallInteractables, fountainFx, ready: Promise.allSettled(propPromises) };
}

function buildRamenStall3D(colliders, pbr, glowEffects) {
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
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa838, emissiveIntensity: 1.8, roughness: 0.3 }),
  );
  stallLantern.position.set(0, 2.55, 0.68);
  const stallGlow = createGlowSprite(pbr.lanternGlow, 2.6, 0xffb858, 0.56);
  stallGlow.position.set(0, 2.55, 0.68);
  const stallPool = createLightPoolDisc(pbr.lanternGlow, 3.4, 0xffad48, 0.3);
  stallPool.position.set(0, 0.08, 0.9);
  glowEffects.push({ sprite: stallGlow, pool: stallPool, baseSprite: 0.64, basePool: 0.36, baseScale: 2.6, phase: 2.3 });
  group.add(stallLantern, stallGlow, stallPool);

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

function turnGroupYawToward(group, targetYaw, speed) {
  let diff = targetYaw - group.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  group.rotation.y += diff * Math.min(1, speed);
}

function stepGlbNpcMotion(npc, state, dt, focusPos) {
  state.mixer?.update(dt);
  const distPlayer = focusPos ? Math.hypot(focusPos.x - npc.x, focusPos.z - npc.z) : 99;
  if (distPlayer < 6.4 && focusPos) {
    turnGroupYawToward(npc.group, Math.atan2(focusPos.x - npc.x, focusPos.z - npc.z), dt * 6);
    state.setAnim('emote-yes');
    return;
  }
  if (!state.patrol) { state.setAnim('idle'); return; }
  if (state.pauseTimer > 0) { state.pauseTimer -= dt; state.setAnim('idle'); return; }
  const wp = state.patrol[state.patrolIdx];
  const dx = wp[0] - npc.x; const dz = wp[1] - npc.z; const dist = Math.hypot(dx, dz);
  if (dist < 0.75) {
    state.patrolIdx = (state.patrolIdx + 1) % state.patrol.length;
    state.pauseTimer = 1.9 + ((state.patrolIdx * 0.7) % 1.6);
    state.setAnim('idle');
    return;
  }
  const step = Math.min(dist, 2.15 * dt);
  npc.x += (dx / dist) * step; npc.z += (dz / dist) * step;
  npc.y = sampleIslandGround(npc.x, npc.z).height;
  npc.group.position.set(npc.x, npc.y, npc.z);
  turnGroupYawToward(npc.group, Math.atan2(dx, dz), dt * 7);
  state.setAnim('walk');
}

function buildGlbNpc(colliders, spec) {
  const { x, z, glbFile, label, id, role, ry = 0, customKind = 'npc', patrol = null } = spec;
  const y = sampleIslandGround(x, z).height;
  const group = new THREE.Group();
  group.position.set(x, y, z); group.rotation.y = ry;
  const hasPatrol = Array.isArray(patrol) && patrol.length >= 2;
  if (!hasPatrol) colliders.addCircle(x, z, 0.42, y + 2.1);
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: 0xffcf6e, emissive: 0xebad57, emissiveIntensity: 0.75, roughness: 0.25 }),
  );
  marker.position.y = 2.6; group.add(marker);
  const state = {
    mixer: null, loadedRef: null, activeAnim: 'idle', patrolIdx: 0,
    pauseTimer: 0.8 + (Math.abs(x) % 2.4), patrol: hasPatrol ? patrol : null,
    setAnim(name) { if (state.loadedRef && state.activeAnim !== name) { state.activeAnim = name; state.loadedRef.play(name, 0.2); } },
  };
  const ready = loadAnimatedGlbCharacter(glbFile, { targetHeight: 2.05 }).then(loaded => {
    group.add(loaded.holder); state.mixer = loaded.mixer; state.loadedRef = loaded; loaded.play('idle', 0);
  }).catch(() => undefined);
  const npc = {
    id, kind: customKind, role, label, x, z, y, radius: 3.8, group, marker, ready, patrolling: hasPatrol,
    update: (dt, focusPos) => stepGlbNpcMotion(npc, state, dt, focusPos),
    cameraPose: () => ({ position: new THREE.Vector3(npc.x + 2.0, npc.y + 2.05, npc.z + 3.0), lookAt: new THREE.Vector3(npc.x, npc.y + 1.35, npc.z) }),
  };
  return npc;
}

function buildLanternNode(colliders, idx, x, z, regionName, glowTex) {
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
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), coreMat);
  orb.position.y = 2.08;
  const glowSprite = createGlowSprite(glowTex, 3.6, 0xffbe64, 0);
  glowSprite.position.y = 2.08;
  const lightPool = createLightPoolDisc(glowTex, 4.4, 0xffb357, 0);
  lightPool.position.y = 0.11;
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 22),
    new THREE.MeshBasicMaterial({ color: 0xebad57, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.08;
  group.add(orb, glowSprite, lightPool, halo);

  let isLit = false;
  function setLit(flag) {
    isLit = Boolean(flag);
    coreMat.color.setHex(isLit ? 0xffe8ae : 0x617069);
    coreMat.emissiveIntensity = isLit ? 2.4 : 0.08;
    glowSprite.material.opacity = isLit ? 0.68 : 0;
    lightPool.material.opacity = isLit ? 0.36 : 0;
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
    glowSprite,
    lightPool,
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

  // 1. Sailing Ship moored cleanly in deep water off Southeast Harbor Pier
  const boatGrp = new THREE.Group();
  boatGrp.position.set(84, -0.18, 212);
  boatGrp.rotation.y = 0.55;
  const boatReady = spawnGlbProp('ship-medium.glb', { targetHeight: 7.8 }).then(ship => boatGrp.add(ship));
  items.push({ id: 'toy-boat', kind: 'toybox', label: 'Perahu Layar Phinisi Nusantara', x: 94, z: 204, y: 1.5, radius: 6.5, group: boatGrp, animMesh: boatGrp, pulse: 0, ready: boatReady });

  // 2. Gong Nusantara (West Observatory Island — CC BY 4.0 Asia 3D Assets)
  const gx = -202, gz = 54, gy = sampleTerrainHeight(gx, gz);
  const gongGrp = new THREE.Group();
  gongGrp.name = 'Asia3D_GongNusantara';
  gongGrp.position.set(gx, gy, gz);
  colliders.addBox(gx, gz, 1.25, 0.55, 0, gy + 2.4);
  const gongModel = new THREE.Group();
  gongGrp.add(gongModel);
  const gongReady = spawnGlbProp('asia-gong.glb', { targetHeight: 2.35 })
    .then(m => gongModel.add(m))
    .catch(() => {
      for (const s of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.1, 8), wood);
        post.position.set(s, 1.05, 0);
        gongModel.add(post);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.15, 0.15), wood);
      bar.position.y = 2.05;
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.15, 20), brass);
      disc.rotation.x = Math.PI / 2;
      disc.position.y = 1.2;
      gongModel.add(bar, disc);
    });
  const wave = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.94, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd175, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
  );
  wave.rotation.x = -Math.PI / 2;
  wave.position.y = 0.12;
  gongGrp.add(wave);
  items.push({ id: 'toy-gong', kind: 'toybox', label: 'Gong Nusantara', x: gx, z: gz, y: gy, radius: 3.8, group: gongGrp, animMesh: gongModel, wave, pulse: 0, ready: gongReady });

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
  catGrp.rotation.y = -0.35;
  colliders.addCircle(cx, cz, 0.55, cy + 1.65);
  const white = new THREE.MeshStandardMaterial({ color: 0xfaf4e4, roughness: 0.45 });
  const red = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.5 });
  const darkInk = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.6 });
  const stoneBase = new THREE.MeshStandardMaterial({ color: 0x6f716e, roughness: 0.88 });
  const catPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.24, 12), stoneBase);
  catPlinth.position.y = 0.12;
  const catBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.34, 6, 12), white);
  catBody.position.y = 0.62;
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), white);
  catHead.position.y = 1.06;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.05, 8, 16), red);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.86;
  const catBell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), brass);
  catBell.position.set(0, 0.82, 0.24);
  const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.26, 4, 8), white);
  paw.position.set(0.26, 1.02, 0.16);
  paw.rotation.z = -0.22;
  const earGeo = new THREE.ConeGeometry(0.11, 0.22, 6);
  const earInnerGeo = new THREE.ConeGeometry(0.06, 0.13, 6);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, white);
    ear.position.set(s * 0.17, 1.32, 0);
    ear.rotation.z = -s * 0.28;
    const earIn = new THREE.Mesh(earInnerGeo, red);
    earIn.position.set(s * 0.17, 1.31, 0.045);
    earIn.rotation.z = -s * 0.28;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), darkInk);
    eye.position.set(s * 0.1, 1.09, 0.25);
    catGrp.add(ear, earIn, eye);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), red);
  nose.position.set(0, 1.03, 0.27);
  catGrp.add(catPlinth, catBody, catHead, collar, catBell, paw, nose);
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
  { x: 19.0, z: 44.0, region: 'Alun-Alun Tenggara' },
  { x: -14.0, z: 44.0, region: 'Alun-Alun Barat Daya' },
  { x: 44.0, z: 18.5, region: 'Pasar Kuliner' },
  { x: 73.0, z: 1.5, region: 'Gerbang Jembatan Sakura' },
  { x: -48.0, z: 28.0, region: 'Kios Suvenir' },
  { x: -94.0, z: 40.0, region: 'Gerbang Jembatan Observatorium' },
  { x: 196.0, z: -74.0, region: 'Tanjung Sakura & Teh' },
  { x: -206.0, z: 36.0, region: 'Pulau Observatorium Barat' },
  { x: -96.0, z: -156.0, region: 'Dataran Tinggi Kincir' },
  { x: 154.0, z: 160.0, region: 'Pulau Dermaga Jalur Sutra' },
];

export const ARTIFACT_COORDS = [
  { x: 0, z: 4.0, title: 'Kompas Pelaut Nusantara' },
  { x: 76, z: 22, title: 'Kipas Lipat Ukiyo-e' },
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

function buildSnowdriftGeoAndMat() {
  const geo = new THREE.SphereGeometry(1.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const cTop = new THREE.Color(0xf4f9ff); const cBase = new THREE.Color(0xbad0e6); const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i); let y = pos.getY(i); let z = pos.getZ(i);
    const wave = 1 + Math.sin(x * 3.1 + z * 2.4) * 0.14;
    x *= 1.48 * wave; z *= 1.02 * wave; y = y * 0.50 * (1 + Math.cos(x * 1.8) * 0.1);
    pos.setXYZ(i, x, y, z);
    tmp.copy(cBase).lerp(cTop, Math.max(0, Math.min(1, (y + 0.12) / 0.56)));
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return { geo, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 }) };
}

function terrainFootSpread(x, z, r = 2.0) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const [dx, dz] of [[0, 0], [-r, 0], [r, 0], [0, -r], [0, r]]) {
    const h = sampleTerrainHeight(x + dx, z + dz);
    if (h < lo) lo = h;
    if (h > hi) hi = h;
  }
  return { lo, hi, spread: hi - lo };
}

function isSnowdriftBlocked(x, z, clearZones) {
  if (Math.hypot(x, z - 32) < 18.5 || samplePathFactor(x, z) > 0.25) return true;
  const f = terrainFootSpread(x, z, 2.2);
  if (f.lo < 1.25 || f.spread > 0.42) return true;
  for (const h of GRAND_HALLS) {
    if (Math.abs(x - h.x) <= h.width * 0.5 + 4.0 && Math.abs(z - h.z) <= h.depth * 0.5 + 4.8) return true;
  }
  for (const [cx, cz, cr] of clearZones) {
    if (Math.hypot(x - cx, z - cz) < cr) return true;
  }
  return false;
}

function buildSnowClearZones() {
  const zones = [
    [0, 32, 18.5], [0, 12, 3.8], [34, 22, 5.8], [-44, 24, 5.8], [166, -66, 5.8],
    [0, 56, 9.5], [-48, -16, 11.5], [-43.5, -5.5, 3.2], [-52.5, -5.5, 3.2],
    [29, 40, 4.6], [-28, 30, 3.8], [62, 14, 13.5], [-202, 54, 4.2],
  ];
  for (const s of SEAT_SPOTS) zones.push([s.x, s.z, 4.4]);
  for (const l of LANTERN_COORDS) zones.push([l.x, l.z, 4.0]);
  for (const a of ARTIFACT_COORDS) zones.push([a.x, a.z, 3.0]);
  for (const c of CATAPULT_SPOTS) zones.push([c.x, c.z, 5.2]);
  for (const n of OUTER_NPC_SPECS) zones.push([n.x, n.z, 4.0]);
  for (const [, x, z] of VILLAGE_BANNER_SPOTS) zones.push([x, z, 3.4]);
  for (const [, x, z] of VILLAGE_MARKET_PROPS) zones.push([x, z, 3.4]);
  for (const [, x, z] of VILLAGE_FLORA) zones.push([x, z, 2.8]);
  for (const [, x, z] of VILLAGE_TREES) zones.push([x, z, 2.6]);
  for (const [, x, z] of VILLAGE_ROCKS) zones.push([x, z, 2.8]);
  return zones;
}

function createSnowdrifts(scene) {
  const { geo, mat } = buildSnowdriftGeoAndMat();
  const clearZones = buildSnowClearZones();
  const curated = [
    [-22, -26, 1.35, 0.2], [22, -26, 1.35, -0.25], [-24, -10, 1.4, 1.4], [24, -10, 1.4, -1.3],
    [-25, 22, 1.25, 0.6], [25, 22, 1.25, -0.6], [-24, 48, 1.2, -0.5], [24, 48, 1.2, 0.5],
    [176, -54, 1.25, 0.2], [-122, -166, 1.3, 0.4], [-238, 42, 1.3, -0.1], [178, 198, 1.25, -0.3],
  ];
  const slots = curated.filter(([x, z]) => !isSnowdriftBlocked(x, z, clearZones));
  let seed = 8831;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (const [idx, isl] of ISLANDS.entries()) {
    let added = 0; const target = idx === 0 ? 130 : 38;
    for (let i = 0; i < target * 8 && added < target; i++) {
      const a = rand() * Math.PI * 2; const r = Math.sqrt(rand());
      const x = isl.x + Math.cos(a) * isl.rx * 0.9 * r; const zc = isl.z + Math.sin(a) * isl.rz * 0.9 * r;
      if (isSnowdriftBlocked(x, zc, clearZones)) continue;
      slots.push([x, zc, 0.95 + rand() * 1.35, rand() * Math.PI * 2]); added++;
    }
  }
  const inst = new THREE.InstancedMesh(geo, mat, slots.length); const dummy = new THREE.Object3D();
  slots.forEach(([x, z, s, ry], idx) => {
    const f = terrainFootSpread(x, z, s * 1.45);
    dummy.position.set(x, f.lo - 0.04, z); dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s, s * (0.72 + (idx % 4) * 0.14), s * (0.85 + (idx % 3) * 0.12));
    dummy.updateMatrix(); inst.setMatrixAt(idx, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true; inst.receiveShadow = true; scene.add(inst);
  return {
    mesh: inst, maxCount: slots.length,
    setCoverage(ratio = 1.0) { inst.count = Math.round(slots.length * Math.max(0, Math.min(1, Number(ratio) || 0))); inst.visible = inst.count > 0; },
  };
}

function buildMeadowGrassAssets(snowUniform = null) {
  const positions = []; const normals = []; const colors = [];
  const cRoot = new THREE.Color(0x527a4d); const cTip = new THREE.Color(0x9ac07d); const cMid = cRoot.clone().lerp(cTip, 0.52);
  const addTri = (a, b, c, caCol, cbCol, ccCol) => {
    positions.push(...a, ...b, ...c); normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    colors.push(caCol.r, caCol.g, caCol.b, cbCol.r, cbCol.g, cbCol.b, ccCol.r, ccCol.g, ccCol.b);
  };
  for (const [ang, ox, w, h, lean] of [[0, 0, 0.14, 0.34, 0.13], [2.09, 0.04, 0.13, 0.28, -0.11], [4.18, -0.04, 0.13, 0.31, 0.10]]) {
    const ca = Math.cos(ang); const sa = Math.sin(ang);
    const xm = ox + lean * ca; const zm = lean * sa;
    const bL = [ox - ca * w, 0, -sa * w]; const bR = [ox + ca * w, 0, sa * w];
    const mL = [xm - ca * w * 0.62, h * 0.55, zm - sa * w * 0.62]; const mR = [xm + ca * w * 0.62, h * 0.55, zm + sa * w * 0.62];
    const tip = [ox + lean * 1.95 * ca, h, lean * 1.95 * sa];
    addTri(bL, bR, mR, cRoot, cRoot, cMid); addTri(bL, mR, mL, cRoot, cMid, cMid); addTri(mL, mR, tip, cMid, cMid, cTip);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const windUniform = { value: 0 };
  const snowRef = snowUniform || { value: 0 };
  const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = shader => {
    shader.uniforms.uWindTime = windUniform;
    shader.uniforms.uSnowCover = snowRef;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nuniform float uSnowCover;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tipW = clamp(position.y / 0.36, 0.0, 1.0);\nvec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\nfloat gust = sin(uWindTime * 2.1 + instOrigin.x * 0.24 + instOrigin.z * 0.18) * 0.11 + cos(uWindTime * 3.4 - instOrigin.x * 0.45) * 0.04;\ntransformed.y *= mix(1.0, 0.06, smoothstep(0.22, 0.78, clamp(uSnowCover, 0.0, 1.0)));\ntransformed.x += gust * tipW * tipW;\ntransformed.z += gust * 0.55 * tipW * tipW;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSnowCover;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.90, 0.94), clamp(uSnowCover * 0.55, 0.0, 0.55));');
  };
  return { grassGeo, grassMat, windUniform };
}

function scatterMeadowSlots(paletteCount) {
  let seed = 4219;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grassSlots = []; const flowerSlots = [];
  const nearHallApron = (x, z) => GRAND_HALLS.some(h => Math.abs(x - h.x) <= h.width * 0.5 + 2.6 && Math.abs(z - h.z) <= h.depth * 0.5 + 3.2);
  for (const [idx, isl] of ISLANDS.entries()) {
    const attempts = idx === 0 ? 3200 : 820;
    for (let i = 0; i < attempts; i++) {
      const ang = rand() * Math.PI * 2; const rad = Math.sqrt(rand());
      const x = isl.x + Math.cos(ang) * isl.rx * 0.92 * rad; const zc = isl.z + Math.sin(ang) * isl.rz * 0.92 * rad;
      if (Math.hypot(x, zc - 32) < 15.5 || nearHallApron(x, zc) || samplePathFactor(x, zc) > 0.24) continue;
      const h = sampleTerrainHeight(x, zc);
      if (h < 1.32 || h > 9.5) continue;
      if (Math.hypot(sampleTerrainHeight(x + 1.0, zc) - h, sampleTerrainHeight(x, zc + 1.0) - h) > 0.58) continue;
      const s = 0.72 + rand() * 0.65; const ry = rand() * Math.PI * 2;
      grassSlots.push([x, h - 0.04, zc, s, ry]);
      if (rand() < 0.20 && flowerSlots.length < 680) flowerSlots.push([x + (rand() - 0.5) * 0.4, h - 0.02, zc + (rand() - 0.5) * 0.4, 0.58 + rand() * 0.45, ry, Math.floor(rand() * paletteCount)]);
      if (grassSlots.length >= 2600) break;
    }
  }
  return { grassSlots, flowerSlots };
}

function createLivingMeadow(scene, snowUniform = null) {
  const { grassGeo, grassMat, windUniform } = buildMeadowGrassAssets(snowUniform);
  const flowerGeo = new THREE.ConeGeometry(0.14, 0.1, 5); flowerGeo.rotateX(Math.PI); flowerGeo.translate(0, 0.30, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0, side: THREE.DoubleSide });
  const flowerPalette = [0xffc947, 0xfff4c4, 0xffa6c4, 0xc5abff, 0xff8c66].map(hex => new THREE.Color(hex));
  const { grassSlots, flowerSlots } = scatterMeadowSlots(flowerPalette.length);
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassSlots.length);
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerSlots.length);
  const dummy = new THREE.Object3D(); const tintTmp = new THREE.Color();
  grassSlots.forEach(([x, y, z, s, ry], idx) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(s, s * (0.85 + (idx % 5) * 0.09), s); dummy.updateMatrix();
    grassInst.setMatrixAt(idx, dummy.matrix);
    tintTmp.setHex(idx % 4 === 0 ? 0xd9f2a8 : (idx % 3 === 0 ? 0xbce692 : 0xffffff)); grassInst.setColorAt(idx, tintTmp);
  });
  grassInst.instanceMatrix.needsUpdate = true; if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true; grassInst.receiveShadow = true;
  flowerSlots.forEach(([x, y, z, s, ry, cIdx], idx) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
    flowerInst.setMatrixAt(idx, dummy.matrix); flowerInst.setColorAt(idx, flowerPalette[cIdx]);
  });
  flowerInst.instanceMatrix.needsUpdate = true; if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
  scene.add(grassInst, flowerInst);
  return {
    update(elapsed) {
      windUniform.value = elapsed;
      const snowHide = Math.max(0, Math.min(1, ((snowUniform?.value ?? 0) - 0.35) / 0.4));
      flowerInst.visible = snowHide < 0.7;
    },
    setDensity(ratio = 1.0) { const r = Math.max(0.15, Math.min(1, Number(ratio) || 1)); grassInst.count = Math.round(grassSlots.length * r); flowerInst.count = Math.round(flowerSlots.length * r); },
  };
}

export function createFestivalWorld3D({
  canvas,
  litLanternIds = [],
  foundArtifactIds = [],
  skyMood = 'senja',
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
  const EXPOSURE_BY_MOOD = { pagi: 0.94, senja: 1.0, malam: 1.14 };
  const FILL_COLOR_BY_MOOD = { pagi: 0xd8e8fa, senja: 0x8ea8d4, malam: 0x5c84b8 };
  const ENV_INTENSITY_BY_MOOD = { pagi: 0.68, senja: 0.58, malam: 0.66 };

  let currentSkyMood = ['pagi', 'senja', 'malam'].includes(skyMood) ? skyMood : 'senja';
  let currentWeather = ['berawan', 'cerah'].includes(weatherMode) ? weatherMode : 'berawan';
  let currentSnowEnabled = Boolean(snowEnabled);

  let currentDpr = resolveDpr(graphics?.renderScale ?? 'auto');
  renderer.setPixelRatio(currentDpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE_BY_MOOD[currentSkyMood] ?? 1.0;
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

  const resolveSkyPreset = () => resolveSkyTarget(currentWeather, currentSkyMood);

  const scene = new THREE.Scene();
  const preset = resolveSkyPreset();
  scene.background = new THREE.Color(preset.fog);
  scene.fog = new THREE.FogExp2(preset.fog, 0.0018);

  const pmremGen = new THREE.PMREMGenerator(renderer);
  pmremGen.compileEquirectangularShader();
  let envRT = null;
  let lastEnvKey = '';
  function updateSkyEnvironment(skyPreset) {
    const key = `${currentWeather}:${currentSkyMood}`;
    if (key === lastEnvKey && envRT) return;
    lastEnvKey = key;
    const eqCanvas = document.createElement('canvas');
    eqCanvas.width = 256;
    eqCanvas.height = 128;
    const eqCtx = eqCanvas.getContext('2d');
    const grad = eqCtx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, `#${skyPreset.zenith.toString(16).padStart(6, '0')}`);
    grad.addColorStop(0.35, `#${skyPreset.mid.toString(16).padStart(6, '0')}`);
    grad.addColorStop(0.52, `#${skyPreset.horizon.toString(16).padStart(6, '0')}`);
    grad.addColorStop(0.68, `#${skyPreset.hemiGnd.toString(16).padStart(6, '0')}`);
    grad.addColorStop(1.0, `#${skyPreset.hemiGnd.toString(16).padStart(6, '0')}`);
    eqCtx.fillStyle = grad;
    eqCtx.fillRect(0, 0, 256, 128);
    const sunSpot = eqCtx.createRadialGradient(196, 56, 2, 196, 56, 36);
    sunSpot.addColorStop(0, `#${skyPreset.sun.toString(16).padStart(6, '0')}`);
    sunSpot.addColorStop(1, 'rgba(255,220,180,0)');
    eqCtx.fillStyle = sunSpot;
    eqCtx.fillRect(0, 0, 256, 128);
    const eqTex = new THREE.CanvasTexture(eqCanvas);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.SRGBColorSpace;
    const nextRT = pmremGen.fromEquirectangular(eqTex);
    eqTex.dispose();
    if (envRT) envRT.dispose();
    envRT = nextRT;
    scene.environment = envRT.texture;
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = ENV_INTENSITY_BY_MOOD[currentSkyMood] ?? 0.56;
    }
  }
  updateSkyEnvironment(preset);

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

  const fillLight = new THREE.DirectionalLight(FILL_COLOR_BY_MOOD[currentSkyMood] ?? 0x8ea8d4, preset.fillInt);
  fillLight.position.set(-34, 28, -28);
  const lanternLightPool = Array.from({ length: 4 }, () => new THREE.PointLight(0xffb357, 0, 30, 1.4));
  const doorwaySpillLight = new THREE.PointLight(0xffaf58, 0, 30, 1.35);
  const nearestHearthLight = new THREE.PointLight(0xff9b42, 0, 28, 1.45);
  scene.add(hemiLight, sunLight, sunLight.target, fillLight, nearestHearthLight, doorwaySpillLight, ...lanternLightPool);

  const pbr = createWorldPbrTextures();
  const snowUniform = { value: (currentWeather === 'berawan' && currentSnowEnabled) ? (graphics?.snowAmount ?? 0.85) : 0 };
  const skyDome = createSkyDomeAndStars(scene, preset, currentSkyMood);
  const horizonVolcanoesReady = buildHorizonVolcanoes(scene);
  const atmosphere = createCloudsAndSnow(scene, preset);
  const ocean = createAnimatedOcean(scene, preset);
  const livingMeadow = createLivingMeadow(scene, snowUniform);
  const snowdrifts = createSnowdrifts(scene);

  const colliders = createColliderWorld();
  const spinningWheels = [];
  const windowGlowMats = [];
  const roofGroups = [];
  const hearthFlames = [];
  const glowEffects = [];
  const cullables = [];

  // Build 100% redesigned 2x (840x840) crescent archipelago + 6 enlarged walk-in houses
  const mountedWorldRoot = new THREE.Group();
  mountedWorldRoot.name = 'Archipelago_WorldRoot';
  scene.add(mountedWorldRoot);
  const sculptedTerrain = createSculptedTerrainGroup(snowUniform);
  mountedWorldRoot.add(sculptedTerrain.group);
  const village = populateBigVillage(mountedWorldRoot, colliders, spinningWheels, windowGlowMats, roofGroups, hearthFlames, pbr, glowEffects);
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
      || obj.name.startsWith('Hall_')
      || obj.name.startsWith('Asia3D_')
      || obj.name.startsWith('GlowPool_')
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

  const kitchenStall = buildRamenStall3D(colliders, pbr, glowEffects);
  const souvenirKiosk = buildSouvenirKiosk3D(colliders);
  scene.add(kitchenStall.group, souvenirKiosk.group);
  cullables.push({ obj: kitchenStall.group, x: kitchenStall.x, y: kitchenStall.y + 2, z: kitchenStall.z, radius: 6.5 });
  cullables.push({ obj: souvenirKiosk.group, x: souvenirKiosk.x, y: souvenirKiosk.y + 2, z: souvenirKiosk.z, radius: 6.5 });

  const npcs = [
    buildGlbNpc(colliders, { x: 0, z: 12.0, glbFile: 'char-nara.glb', label: 'Nara · Pemandu Desa Festival', id: 'npc-nara', role: 'guide', ry: 0 }),
    buildGlbNpc(colliders, { x: -18.0, z: 46.0, glbFile: 'char-witness-0.glb', label: 'Saksi 1 · Pedagang Rempah Bazar', id: 'npc-witness-0', role: 'witness', ry: 0.4, patrol: [[-18, 46], [-34, 34], [-22, 18], [-8, 36]] }),
    buildGlbNpc(colliders, { x: 136.0, z: 178.0, glbFile: 'char-witness-1.glb', label: 'Saksi 2 · Nakhoda Dermaga', id: 'npc-witness-1', role: 'witness', ry: 0.8, patrol: [[136, 178], [154, 166], [146, 192], [128, 194]] }),
    buildGlbNpc(colliders, { x: 66.0, z: -4.0, glbFile: 'char-witness-2.glb', label: 'Saksi 3 · Penjaga Gerbang Timur', id: 'npc-witness-2', role: 'witness', ry: -0.9, patrol: [[66, -4], [84, -14], [74, 12], [54, 8]] }),
    buildGlbNpc(colliders, { x: -192.0, z: 34.0, glbFile: 'char-witness-3.glb', label: 'Saksi 4 · Kurator Observatorium', id: 'npc-witness-3', role: 'witness', ry: 1.1, patrol: [[-192, 34], [-208, 44], [-202, 20], [-182, 24]] }),
    ...OUTER_NPC_SPECS.map(s => buildGlbNpc(colliders, {
      x: s.x, z: s.z, glbFile: s.file, label: s.label, id: s.id, role: s.kind, ry: s.ry, customKind: s.kind, patrol: s.patrol || null,
    })),
  ];
  npcs.forEach(n => {
    scene.add(n.group);
    const entry = { obj: n.group, x: n.x, y: n.y + 1.5, z: n.z, radius: 5.5 };
    n._cullEntry = entry;
    cullables.push(entry);
  });

  const lanterns = LANTERN_COORDS.map((c, idx) => {
    const node = buildLanternNode(colliders, idx, c.x, c.z, c.region, pbr.lanternGlow);
    node.setLit(litLanternIds.includes(node.id));
    scene.add(node.group);
    cullables.push({ obj: node.group, x: node.x, y: node.y + 1.5, z: node.z, radius: 4.5 });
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
  const skyLanternGlowMat = new THREE.SpriteMaterial({
    map: pbr.lanternGlow,
    color: 0xffbe62,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  function launchSkyLanterns(x, y, z, count = 4) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(skyLanternGeo, skyLanternMat);
      const glow = new THREE.Sprite(skyLanternGlowMat);
      glow.scale.set(2.3, 2.3, 1);
      m.add(glow);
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
    currentSkyMood = ['pagi', 'senja', 'malam'].includes(mood) ? mood : 'senja';
    targetSky = resolveSkyPreset();
    updateSkyEnvironment(targetSky);
  }

  function setWeatherMode(mode) {
    currentWeather = ['berawan', 'cerah'].includes(mode) ? mode : 'berawan';
    targetSky = resolveSkyPreset();
    updateSkyEnvironment(targetSky);
    syncWeatherSnow();
  }

  function setSnowEnabled(flag) {
    currentSnowEnabled = Boolean(flag);
    syncWeatherSnow();
  }

  function applyAtmosphere({ weatherMode: nextWeather, skyMood: nextMood, snowEnabled: nextSnow } = {}) {
    if (nextWeather !== undefined) currentWeather = ['berawan', 'cerah'].includes(nextWeather) ? nextWeather : 'berawan';
    if (nextMood !== undefined) currentSkyMood = ['pagi', 'senja', 'malam'].includes(nextMood) ? nextMood : 'senja';
    if (nextSnow !== undefined) currentSnowEnabled = Boolean(nextSnow);
    targetSky = resolveSkyPreset();
    updateSkyEnvironment(targetSky);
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

  function stepHearthAndLanternLights(focusPos, elapsed) {
    let bestHearth = null; let bestHearthDist = 36; let bestFlicker = 1;
    for (const hf of hearthFlames) {
      const flicker = 0.88 + Math.sin(elapsed * 9.5 + hf.phase) * 0.14 + Math.cos(elapsed * 15.2 + hf.phase) * 0.08;
      hf.flame.scale.set(0.95 + (flicker - 0.9) * 0.6, flicker, 0.95 + (flicker - 0.9) * 0.6);
      if (hf.light) { hf.light.intensity = 3.2 * flicker; continue; }
      const dh = focusPos ? Math.hypot(focusPos.x - hf.x, focusPos.z - hf.z) : 999;
      if (dh < bestHearthDist) { bestHearthDist = dh; bestHearth = hf; bestFlicker = flicker; }
    }
    nearestHearthLight.intensity = bestHearth ? 4.2 * bestFlicker : 0;
    if (bestHearth) nearestHearthLight.position.set(bestHearth.x, bestHearth.y, bestHearth.z);

    const glowMood = 0.42 + nightFactor * 0.68;
    for (const ge of glowEffects) {
      const pulse = 0.93 + Math.sin(elapsed * 3.1 + ge.phase) * 0.07;
      ge.sprite.material.opacity = Math.min(1, ge.baseSprite * glowMood * pulse);
      const sc = ge.baseScale * (0.94 + nightFactor * 0.25) * pulse;
      ge.sprite.scale.set(sc, sc, 1);
      if (ge.pool) ge.pool.material.opacity = Math.min(0.85, ge.basePool * glowMood * pulse);
    }

    const litList = [];
    for (const l of lanterns) {
      if (!l.isLit()) {
        l.glowSprite.material.opacity = 0;
        l.lightPool.material.opacity = 0;
        continue;
      }
      const pulse = 0.92 + Math.sin(elapsed * 4.2 + l.lanternIdx * 1.7) * 0.08;
      l.glowSprite.material.opacity = (0.34 + nightFactor * 0.56) * pulse;
      const sc = (3.1 + nightFactor * 0.95) * pulse;
      l.glowSprite.scale.set(sc, sc, 1);
      l.lightPool.material.opacity = (0.16 + nightFactor * 0.32) * pulse;
      if (focusPos) {
        const dl = Math.hypot(focusPos.x - l.x, focusPos.z - l.z);
        if (dl < 58) litList.push({ l, dl, pulse });
      }
    }
    litList.sort((a, b) => a.dl - b.dl);
    for (let i = 0; i < lanternLightPool.length; i++) {
      const pt = lanternLightPool[i];
      const pick = litList[i];
      if (!pick) { pt.intensity = 0; continue; }
      pt.position.set(pick.l.x, pick.l.y + 2.25, pick.l.z);
      pt.intensity = (2.8 + nightFactor * 2.2) * pick.pulse;
    }

    if (focusPos) {
      let bestHall = null; let bestHDist = 42;
      for (const h of GRAND_HALLS) {
        const dx = focusPos.x - h.x;
        const dz = focusPos.z - (h.z + h.depth * 0.5 + 1.8);
        const dh = Math.hypot(dx, dz);
        if (dh < bestHDist) { bestHDist = dh; bestHall = h; }
      }
      if (bestHall) {
        doorwaySpillLight.position.set(bestHall.x, bestHall.floorH + 3.0, bestHall.z + bestHall.depth * 0.5 + 2.6);
        doorwaySpillLight.intensity = 1.6 + nightFactor * 5.8;
      } else {
        doorwaySpillLight.intensity = 0;
      }
    }
  }

  function stepActorsAndToyboxes(dt, elapsed, focusPos) {
    spinningWheels.forEach(w => { w.pivot.rotation[w.axis] += dt * w.speed; });
    npcs.forEach((n, idx) => {
      if (n.patrolling) {
        n.update(dt, focusPos);
        if (n._cullEntry) { n._cullEntry.x = n.x; n._cullEntry.y = n.y + 1.5; n._cullEntry.z = n.z; }
      } else if (n.group.visible) n.update(dt, focusPos);
      if (n.group.visible) { n.marker.position.y = 2.6 + Math.sin(elapsed * 2.8 + idx) * 0.14; n.marker.rotation.y = elapsed * 1.5; }
    });
    artifacts.forEach((a, idx) => { if (a.group.visible) { a.bobGroup.rotation.y = elapsed * 1.2 + idx; a.bobGroup.position.y = 0.14 + Math.sin(elapsed * 2.8 + idx) * 0.08; } });
    souvenirKiosk.shelfItems?.forEach((item, idx) => { item.rotation.y = elapsed * 0.9 + idx * 1.2; });
    toyboxes.forEach(t => {
      if (t.id === 'toy-boat') t.group.rotation.z = Math.sin(elapsed * 1.5) * 0.05 + t.pulse * 0.14;
      if (t.pulse <= 0) return;
      t.pulse = Math.max(0, t.pulse - dt * 1.8);
      if (t.id === 'toy-gong' && t.wave) { t.wave.scale.setScalar(1 + (1 - t.pulse) * 3.6); t.wave.material.opacity = t.pulse * 0.85; t.animMesh.rotation.z = Math.sin(elapsed * 26) * t.pulse * 0.12; }
      else if (t.id === 'toy-cat') t.animMesh.position.y = t.y + Math.sin(t.pulse * Math.PI) * 0.85;
      else if (t.id === 'toy-chime' || t.id === 'toy-bell') t.animMesh.rotation.z = Math.sin(elapsed * 14) * t.pulse * 0.55;
      else if (t.id === 'toy-bedug') t.animMesh.scale.setScalar(1 + Math.sin(t.pulse * Math.PI * 3) * 0.08 * t.pulse);
      else if (t.id === 'toy-prayer-wheel') t.animMesh.rotation.y += dt * 12 * t.pulse;
    });
    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const sl = skyLanterns[i]; sl.life -= dt; sl.mesh.position.y += sl.speed * dt; sl.mesh.position.x += Math.sin(elapsed + sl.drift) * 0.45 * dt;
      if (sl.life <= 0) { scene.remove(sl.mesh); skyLanterns.splice(i, 1); }
    }
  }

  function update(dt, elapsed, focusPos = null) {
    fpsAccum += dt; fpsFrames += 1;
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
    tmpColor.setHex(FILL_COLOR_BY_MOOD[currentSkyMood] ?? 0x8ea8d4);
    fillLight.color.lerp(tmpColor, blend);
    fillLight.intensity += (targetSky.fillInt - fillLight.intensity) * blend;
    const goalExp = EXPOSURE_BY_MOOD[currentSkyMood] ?? 1.0;
    renderer.toneMappingExposure += (goalExp - renderer.toneMappingExposure) * blend;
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
    skyDome.update(targetSky, blend, nightFactor, elapsed, targetSky.skyCloudOpacity ?? 0.6, currentSkyMood);
    atmosphere.update(dt, elapsed, focusPos, currentDpr);
    ocean.update(dt, elapsed, targetSky, blend, nightFactor);
    livingMeadow.update(elapsed);
    village.fountainFx?.update(elapsed, camera.position);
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
    const winGlow = 0.55 + nightFactor * 1.85;
    for (const mat of windowGlowMats) mat.emissiveIntensity = winGlow;
    stepHearthAndLanternLights(focusPos, elapsed);
    stepActorsAndToyboxes(dt, elapsed, focusPos);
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
    skyLanternGlowMat.dispose();
    ocean.waterTex.dispose();
    atmosphere.snowTex.dispose();
    pbr.dispose();
    if (envRT) { envRT.dispose(); envRT = null; }
    pmremGen.dispose();
    renderer.renderLists?.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss?.();
  }

  const ready = Promise.allSettled([
    worldMountReady,
    horizonVolcanoesReady,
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
