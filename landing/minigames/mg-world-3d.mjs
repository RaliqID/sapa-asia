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
  createFestivalSealPillars,
  createFestivalWorldRelics,
  createGenshinStarMarker,
  createLandmarkPlaques,
  createLivingFauna,
  createMuseumExhibits,
  createOceanBoundaryRing,
  createQuestWaypointBeacon,
  createSittableSeats,
  createSparkGlideRun,
  createStormEffects,
} from './mg-world-extras.mjs';
import { LANDMARK_LORE } from './mg-games-data.mjs';

const PLAYER_RADIUS = 0.52;
const REFLECTION_LAYER = 1;
export const WORLD_SPAN = 840;
export const WORLD_HALF = 420;
export const OCEAN_BOUNDARY_RADIUS = 192;

function enableReflectionLayer(root) {
  root?.traverse?.(obj => {
    obj.layers?.enable?.(REFLECTION_LAYER);
  });
}

// Konsep 1 Pulau = 1 Negara: Alun-Alun Sapa Asia (pusat) + 4 pulau negara (Jepang, Tiongkok, India, Indonesia)
export const ISLANDS = [
  { id: 'main', name: 'Alun-Alun Sapa Asia', country: 'Pusat Festival', countryId: null, region: 'Pusat Festival', x: 0, z: 0, rx: 148, rz: 148, baseH: 1.85 },
  { id: 'east-isle', name: 'Pulau Jepang · Tanjung Sakura', country: 'Jepang', countryId: 'JPN', region: 'Jepang', x: 96, z: 0, rx: 56, rz: 66, baseH: 1.88 },
  { id: 'north-isle', name: 'Pulau Tiongkok · Bukit Bambu', country: 'Tiongkok', countryId: 'CHN', region: 'Tiongkok', x: 0, z: -96, rx: 66, rz: 56, baseH: 2.0 },
  { id: 'west-isle', name: 'Pulau India · Bazar Rempah', country: 'India', countryId: 'IND', region: 'India', x: -102, z: 0, rx: 58, rz: 68, baseH: 1.88 },
  { id: 'south-isle', name: 'Pulau Indonesia · Dermaga Nusantara', country: 'Indonesia', countryId: 'IDN', region: 'Indonesia', x: 0, z: 96, rx: 66, rz: 56, baseH: 1.72 },
];

// ALL 6 enlarged walk-in halls across the 4 canal districts
export const GRAND_HALLS = [
  {
    id: 'grand-hall',
    name: 'Balai Agung Sapa Asia',
    islandId: 'north-isle',
    x: 0,
    z: -76,
    width: 28,
    depth: 22,
    doorWidth: 5.4,
    floorH: 2.42,
    roofColor: 0x214a3e,
    carpetColor: 0x9d2b24,
    interactKind: 'daily-board',
    interactLabel: 'Museum Artefak & Papan Misi Balai Agung',
  },
  {
    id: 'culinary-house',
    name: 'Rumah Jamuan & Dapur Asia',
    islandId: 'west-isle',
    x: -78,
    z: -28,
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
    x: 88,
    z: 0,
    rotY: -Math.PI / 2,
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
    x: -46,
    z: -104,
    rotY: 0,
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
    x: -126,
    z: 0,
    rotY: Math.PI / 2,
    width: 22,
    depth: 18,
    doorWidth: 4.8,
    floorH: 2.5,
    roofColor: 0x24486b,
    carpetColor: 0x2a665a,
    withDome: true,
    interactKind: 'india-quiz',
    interactLabel: 'Meja Kuis Budaya & Sejarah India',
  },
  {
    id: 'harbor-house',
    name: 'Rumah Nakhoda Jalur Sutra',
    islandId: 'south-isle',
    x: 22,
    z: 92,
    rotY: -Math.PI / 2,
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

export function toHallLocal(hall, x, z) {
  const dx = x - hall.x;
  const dz = z - hall.z;
  const ry = hall.rotY || 0;
  if (!ry) return { lx: dx, lz: dz };
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
}

export function fromHallLocal(hall, lx, lz) {
  const ry = hall.rotY || 0;
  if (!ry) return { x: hall.x + lx, z: hall.z + lz };
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return { x: hall.x + lx * c + lz * s, z: hall.z - lx * s + lz * c };
}

const TERRAIN_HILLS = [
  // Gentle scenic corner ridges behind outer district halls (canal banks stay level & walkable)
  { x: -34, z: -130, h: 7.4, r: 28 },
  { x: 42, z: -126, h: 5.8, r: 24 },
  { x: 126, z: -38, h: 6.2, r: 24 },
  { x: 124, z: 42, h: 5.6, r: 24 },
  { x: -132, z: -38, h: 6.8, r: 24 },
  { x: -128, z: 48, h: 5.4, r: 22 },
  { x: 44, z: 122, h: 4.8, r: 22 },
  { x: -44, z: 122, h: 4.6, r: 22 },
];

export const BRIDGES = [
  { id: 'bridge-nw', name: 'Jembatan Utara · Pulau Tiongkok', x1: 0, z1: -21, x2: 0, z2: -46, halfW: 3.3, arch: 1.8 },
  { id: 'bridge-ne', name: 'Jembatan Timur · Pulau Jepang', x1: 21, z1: 0, x2: 46, z2: 0, halfW: 3.3, arch: 1.8 },
  { id: 'bridge-se', name: 'Jembatan Selatan · Pulau Indonesia', x1: 0, z1: 21, x2: 0, z2: 47, halfW: 3.3, arch: 1.8 },
  { id: 'bridge-w', name: 'Jembatan Barat · Pulau India', x1: -21, z1: 0, x2: -47, z2: 0, halfW: 3.3, arch: 1.8 },
];

export const AVENUE_SPECS = [
  // Pure compass avenues radiating across 4 short arched canal bridges, ending cleanly at each porch/step
  { id: 'north', label: 'Pulau Tiongkok', x1: 0, z1: -45, x2: 0, z2: -62.5, halfW: 3.8, tree: 'asia-bamboo-clump.glb', height: 8.6, step: 11.5, offset: 8.0, skipA: 6.0, skipB: 4.0 },
  { id: 'north-cross', label: null, x1: 0, z1: -58, x2: -46, z2: -58, halfW: 3.0, tree: 'asia-bamboo-clump.glb', height: 8.6, step: 11.5, offset: 6.4, skipA: 10.0, skipB: 6.0 },
  { id: 'north-wind', label: null, x1: -46, z1: -58, x2: -46, z2: -92.5, halfW: 3.0, tree: 'asia-bamboo-clump.glb', height: 8.8, step: 10.5, offset: 6.2, skipA: 8.0, skipB: 4.0 },
  { id: 'east', label: 'Pulau Jepang', x1: 45, z1: 0, x2: 76.5, z2: 0, halfW: 3.6, tree: 'asia-sakura-tree.glb', height: 8.6, step: 12.5, offset: 7.6, skipA: 6.0, skipB: 4.5 },
  { id: 'south', label: 'Pulau Indonesia', x1: 0, z1: 45, x2: 0, z2: 142, halfW: 3.6, tree: 'asia-coconut-palm.glb', height: 11.0, step: 11.5, offset: 7.2, skipA: 9.5, skipB: 5.0 },
  { id: 'south-harbor', label: null, x1: 0, z1: 92, x2: 10.5, z2: 92, halfW: 3.0, tree: 'asia-coconut-palm.glb', height: 10.8, step: 11.5, offset: 6.8, skipA: 12.0, skipB: 12.0 },
  { id: 'west', label: 'Pulau India', x1: -45, z1: 0, x2: -114.5, z2: 0, halfW: 3.4, tree: 'asia-mango-tree.glb', height: 7.8, step: 13.5, offset: 7.8, skipA: 12.0, skipB: 4.5 },
  { id: 'west-culinary', label: null, x1: -78, z1: 0, x2: -78, z2: -16.5, halfW: 2.8, tree: 'asia-mango-tree.glb', height: 8.2, step: 12.0, offset: 7.0, skipA: 10.0, skipB: 10.0 },
  { id: 'west-bazaar', label: null, x1: -94, z1: 0, x2: -94, z2: 26.5, halfW: 2.8, tree: 'asia-mango-tree.glb', height: 8.4, step: 12.0, offset: 7.2, skipA: 10.0, skipB: 6.0 },
  { id: 'west-joglo', label: null, x1: -108, z1: 0, x2: -108, z2: -33.5, halfW: 2.8, tree: 'asia-rain-tree.glb', height: 8.4, step: 12.0, offset: 7.4, skipA: 10.0, skipB: 6.0 },
];

export const PATH_SEGMENTS = AVENUE_SPECS.map(a => [a.x1, a.z1, a.x2, a.z2, a.halfW]);

const FLAT_PLATEAUS = [
  // Pulau India: Gateway of India terrace + Gerbang Kerala entrance terrace
  { x: -94, z: 34, hx: 9.2, hz: 9.2, blend: 8.5, h: 1.95 },
  { x: -108, z: -38, hx: 6.0, hz: 6.0, blend: 6.5, h: 2.02 },
  { x: -58, z: 12.5, hx: 6.2, hz: 5.4, blend: 6.5, h: 1.90 },
  // Pulau Indonesia: Candi Bentar gateway apron + Pendopo Joglo & Gamelan courtyard + Stupa Borobudur terrace
  { x: 0, z: 52, hx: 8.8, hz: 3.8, blend: 6.5, h: 1.85 },
  { x: -32, z: 104, hx: 10.5, hz: 12.5, blend: 8.5, h: 1.82 },
  { x: -24, z: 125, hx: 5.2, hz: 5.2, blend: 6.0, h: 1.80 },
  // Pulau Jepang: Rumah Teh & Kolam Koi Zen garden plateau
  { x: 111, z: 10, hx: 10.0, hz: 10.0, blend: 8.0, h: 1.94 },
  // Pulau Tiongkok: Kuil Jing'an + Paviliun Heksagonal + Jembatan Zigzag plateaus
  { x: 34, z: -84, hx: 10.5, hz: 10.5, blend: 8.5, h: 2.15 },
  { x: -22, z: -98, hx: 5.8, hz: 5.8, blend: 6.5, h: 2.12 },
  { x: 8, z: -108, hx: 5.5, hz: 4.5, blend: 6.0, h: 2.10 },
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
    zenith: 0x2e78c8, mid: 0x7ec4ee, horizon: 0xfff0dc,
    cloudDark: 0x9fb8dc, cloudLight: 0xfffcf2,
    fog: 0xf0eee8, sun: 0xffeec2, sunInt: 2.35,
    hemiSky: 0xdff2ff, hemiGnd: 0x6f87a0, hemiInt: 1.02, fillInt: 0.46,
    water: 0x2382ad, waterShallow: 0x62d6d4, waterMid: 0x2382ad, waterDeep: 0x0e4770,
    cloud: 0xfffaf0, cloudEmissive: 0xc8daf0, night: 0,
    cloudForeground: 0xfffdf7, cloudForegroundEmissive: 0xd4e4f4,
    cloudBackground: 0xe6eff8, cloudBackgroundEmissive: 0xb2cae6,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.92,
    sunDiscColor: 0xfff6dc, sunDiscStrength: 0.95, sunGlow: 0.92,
    sunDir: SUN_DIR.pagi, starOpacity: 0,
  },
  senja: {
    zenith: 0x2f336b, mid: 0xd16c7e, horizon: 0xffc07a,
    cloudDark: 0x6e5484, cloudLight: 0xffe0b0,
    fog: 0xe8a88d, sun: 0xffba6b, sunInt: 2.55,
    hemiSky: 0xf4c4a8, hemiGnd: 0x454470, hemiInt: 0.80, fillInt: 0.36,
    water: 0x264e78, waterShallow: 0x7a9aa8, waterMid: 0x264e78, waterDeep: 0x102242,
    cloud: 0xffd5b5, cloudEmissive: 0xa46c86, night: 0.44,
    cloudForeground: 0xffe2c6, cloudForegroundEmissive: 0xc68894,
    cloudBackground: 0xdf9ea0, cloudBackgroundEmissive: 0x946288,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.92,
    sunDiscColor: 0xffd896, sunDiscStrength: 1.0, sunGlow: 1.15,
    sunDir: SUN_DIR.senja, starOpacity: 0.25,
  },
  malam: {
    zenith: 0x091638, mid: 0x17315f, horizon: 0x2f567e,
    cloudDark: 0x132448, cloudLight: 0x5c80b2,
    fog: 0x1b3050, sun: 0xd0e4ff, sunInt: 1.65,
    hemiSky: 0x6a92c8, hemiGnd: 0x202b4d, hemiInt: 0.90, fillInt: 0.38,
    water: 0x0e2a4c, waterShallow: 0x1e5678, waterMid: 0x0e2e52, waterDeep: 0x07152c,
    cloud: 0x31507c, cloudEmissive: 0x1e3860, night: 1,
    cloudForeground: 0x385884, cloudForegroundEmissive: 0x203c62,
    cloudBackground: 0x223b62, cloudBackgroundEmissive: 0x142646,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.78,
    sunDiscColor: 0xf2f7ff, sunDiscStrength: 1.0, sunGlow: 0.72,
    sunDir: SUN_DIR.malam, starOpacity: 1,
  },
};

export const CERAH_SKY_PRESETS = {
  pagi: {
    zenith: 0x2a76ca, mid: 0x7ac3ef, horizon: 0xffefe0,
    cloudDark: 0xa4bce0, cloudLight: 0xfffdf6,
    fog: 0xeef3f4, sun: 0xfff0c8, sunInt: 2.5,
    hemiSky: 0xdff2ff, hemiGnd: 0x6c8870, hemiInt: 1.0, fillInt: 0.44,
    water: 0x1e8fbd, waterShallow: 0x5ee0dc, waterMid: 0x1e8fbd, waterDeep: 0x0c4b7a,
    cloud: 0xfffef8, cloudEmissive: 0xd6e6f6, night: 0,
    cloudForeground: 0xfffdf8, cloudForegroundEmissive: 0xe2eef8,
    cloudBackground: 0xe8f2fa, cloudBackgroundEmissive: 0xb6cee6,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.56,
    sunDiscColor: 0xfff8e2, sunDiscStrength: 1.05, sunGlow: 1.12,
    sunDir: SUN_DIR.pagi, starOpacity: 0,
  },
  senja: {
    zenith: 0x2a3168, mid: 0xd46a7d, horizon: 0xffbe74,
    cloudDark: 0x78568a, cloudLight: 0xffe4b6,
    fog: 0xe8a488, sun: 0xffb45c, sunInt: 2.65,
    hemiSky: 0xf6c6a2, hemiGnd: 0x484a68, hemiInt: 0.74, fillInt: 0.32,
    water: 0x24527a, waterShallow: 0x6ca4ae, waterMid: 0x24527a, waterDeep: 0x102448,
    cloud: 0xffd9b5, cloudEmissive: 0xb27086, night: 0.46,
    cloudForeground: 0xffe8cf, cloudForegroundEmissive: 0xd29496,
    cloudBackground: 0xe6a8a2, cloudBackgroundEmissive: 0x9c688a,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.54,
    sunDiscColor: 0xffd892, sunDiscStrength: 1.05, sunGlow: 1.25,
    sunDir: SUN_DIR.senja, starOpacity: 0.30,
  },
  malam: {
    zenith: 0x081332, mid: 0x142c58, horizon: 0x2a4e76,
    cloudDark: 0x102042, cloudLight: 0x5276a8,
    fog: 0x162a48, sun: 0xcce0ff, sunInt: 1.6,
    hemiSky: 0x5882bc, hemiGnd: 0x16283c, hemiInt: 0.74, fillInt: 0.30,
    water: 0x0b2848, waterShallow: 0x1c5474, waterMid: 0x0d2d50, waterDeep: 0x051228,
    cloud: 0x28456f, cloudEmissive: 0x162c50, night: 1,
    cloudForeground: 0x304e78, cloudForegroundEmissive: 0x1a3458,
    cloudBackground: 0x1f375b, cloudBackgroundEmissive: 0x11223d,
    cloudFgOpacity: 0.0, cloudBgOpacity: 0.0, skyCloudOpacity: 0.44,
    sunDiscColor: 0xf2f7ff, sunDiscStrength: 1.0, sunGlow: 0.68,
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
  const plazaDist = Math.hypot(x, z);
  let f = 1 - smoothstep(13.0, 20.5, plazaDist);
  for (const [ax, az, bx, bz, halfW] of PATH_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    const w = 1 - smoothstep(halfW - 0.8, halfW + 1.2, d);
    if (w > f) f = w;
  }
  return f;
}

export function isInsideGrandHall(x, z, y = null) {
  const hasY = Number.isFinite(y);
  for (const hall of GRAND_HALLS) {
    const { lx, lz } = toHallLocal(hall, x, z);
    const wallH = hall.id === 'grand-hall' ? 5.6 : 4.8;
    if (
      Math.abs(lx) <= hall.width * 0.5 - 0.35
      && Math.abs(lz) <= hall.depth * 0.5 - 0.35
      && (!hasY || y < hall.floorH + wallH - 0.55)
    ) {
      return hall;
    }
  }
  return null;
}

function sampleIslandLobe(x, z, cx, cz, rx, rz, wSeed, amp = 0.08) {
  const ang = Math.atan2(z - cz, x - cx);
  const wobble = Math.sin(ang * 3 + wSeed) * amp + Math.cos(ang * 2 - wSeed * 1.3) * (amp * 0.72);
  const d = Math.hypot((x - cx) / rx, (z - cz) / rz) + wobble;
  return 1 - smoothstep(0.80, 1.08, d);
}

function classifyOrganicIsland(x, z) {
  const hub = sampleIslandLobe(x, z, 0, 0, 26.5, 26.5, 0.4, 0.045);
  const north = Math.max(
    sampleIslandLobe(x, z, -8, -90, 76, 51, 1.2),
    sampleIslandLobe(x, z, -52, -108, 42, 34, 2.5),
    sampleIslandLobe(x, z, 36, -98, 36, 30, 0.6),
  );
  const east = Math.max(
    sampleIslandLobe(x, z, 94, 0, 56, 62, 0.9),
    sampleIslandLobe(x, z, 118, -42, 34, 30, 3.1),
    sampleIslandLobe(x, z, 112, 36, 30, 28, 1.9),
  );
  const south = Math.max(
    sampleIslandLobe(x, z, 0, 94, 72, 54, 2.1),
    sampleIslandLobe(x, z, 32, 116, 36, 28, 0.7),
    sampleIslandLobe(x, z, -36, 108, 30, 26, 3.8),
  );
  const west = Math.max(
    sampleIslandLobe(x, z, -96, 0, 58, 70, 1.7),
    sampleIslandLobe(x, z, -134, 6, 36, 42, 4.0),
    sampleIslandLobe(x, z, -104, -50, 36, 26, 2.9),
  );
  const candidates = [
    ['main', hub, 1.90],
    ['north-isle', north, 1.98],
    ['east-isle', east, 1.88],
    ['south-isle', south, 1.74],
    ['west-isle', west, 1.88],
  ];
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i++) {
    if (candidates[i][1] > best[1]) best = candidates[i];
  }
  return { id: best[0], mask: best[1], baseLand: best[2] };
}

export function sampleTerrainHeight(x, z) {
  const r = Math.hypot(x, z);
  if (r > 192) return -2.6;

  // 5 distinct organic multi-lobe islands separated by winding turquoise channels
  const { mask: maxMask, baseLand } = classifyOrganicIsland(x, z);
  if (maxMask <= 0.001) return -2.6;

  let h = -2.6 + (baseLand + 2.6) * maxMask;

  const interior = smoothstep(0.45, 0.90, maxMask);
  if (interior > 0.001 && r > 44) {
    let hillBoost = 0;
    for (const hill of TERRAIN_HILLS) {
      const d = Math.hypot(x - hill.x, z - hill.z);
      if (d < hill.r) {
        const w = 1 - smoothstep(0, hill.r, d);
        hillBoost += hill.h * (w * w * 0.55 + w * 0.45);
      }
    }
    const roadTame = 1 - samplePathFactor(x, z) * 0.65;
    const micro = (
      Math.sin(x * 0.045) * Math.cos(z * 0.045) * 0.24
      + Math.sin((x + z) * 0.07) * 0.12
    );
    h += (hillBoost * roadTame + micro) * interior;
  }

  // Smoothly level flat plateaus underneath ALL 6 enlarged walk-in houses
  for (const hall of GRAND_HALLS) {
    const { lx, lz } = toHallLocal(hall, x, z);
    const padX = Math.max(0, Math.abs(lx) - hall.width * 0.58);
    const padZ = Math.max(0, Math.abs(lz) - hall.depth * 0.58);
    const distOutside = Math.hypot(padX, padZ);
    const flatBlend = 1 - smoothstep(0, 10.5, distOutside);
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
      h = h + (2.35 - h) * b;
    }
  }
  return h;
}

function sampleMinGroundY(x, z, r = 0.9) {
  return Math.min(
    sampleTerrainHeight(x, z),
    sampleTerrainHeight(x + r, z),
    sampleTerrainHeight(x - r, z),
    sampleTerrainHeight(x, z + r),
    sampleTerrainHeight(x, z - r),
  );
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
  const { id, mask } = classifyOrganicIsland(x, z);
  if (mask <= 0.42) return Math.hypot(x, z) < 168 ? 'Kanal Kota Festival' : 'Perairan Teluk Festival';
  const match = ISLANDS.find(i => i.id === id);
  return match ? match.name : 'Kota Kanal Nusantara';
}

export function sampleGrandHallRoofY(hall, lx, lz) {
  const isMain = hall.id === 'grand-hall';
  const wallH = isMain ? 5.6 : 4.8;
  const hw0 = (hall.width + 4.4) * 0.5;
  const hd0 = (hall.depth + 4.0) * 0.5;
  const ax = Math.abs(lx);
  const az = Math.abs(lz);
  if (ax > hw0 || az > hd0) return null;

  // Tier 1 (lower sweeping pagoda roof)
  const h1 = isMain ? 2.55 : 2.3;
  const r1 = Math.max(ax / hw0, az / hd0);
  const t1 = Math.max(0, Math.min(1, (1 - r1) / (1 - 0.58)));
  let roofY = hall.floorH + wallH + 0.14 + h1 * t1 - 0.24 * Math.sin(t1 * Math.PI);

  // Tier 2 (upper pagoda roof + golden ridge peak)
  const hw2 = hall.width * 0.36;
  const hd2 = hall.depth * 0.35;
  if (ax <= hw2 && az <= hd2) {
    const r2 = Math.max(ax / hw2, az / hd2);
    const t2 = Math.max(0, Math.min(1, (1 - r2) / (1 - 0.22)));
    const y2 = hall.floorH + wallH + (isMain ? 2.48 : 2.25) + 2.15 * t2 - 0.2 * Math.sin(t2 * Math.PI);
    if (y2 > roofY) roofY = y2;
  }

  // Observatory hemispherical dome crown
  if (hall.withDome) {
    const dr = Math.hypot(lx, lz);
    if (dr < 3.1) {
      const domeTop = hall.floorH + wallH + 4.25 + Math.sqrt(Math.max(0, 3.1 * 3.1 - dr * dr));
      if (domeTop > roofY) roofY = domeTop;
    }
  }
  return roofY;
}

export function sampleIslandGround(x, z, refY = null) {
  const hasRefY = Number.isFinite(refY);
  // Solid walkable roofs + elevated interior floorboards for all 6 enlarged walk-in houses
  for (const hall of GRAND_HALLS) {
    const { lx, lz } = toHallLocal(hall, x, z);
    const isMain = hall.id === 'grand-hall';
    const wallH = isMain ? 5.6 : 4.8;
    const roofY = sampleGrandHallRoofY(hall, lx, lz);
    if (roofY !== null && hasRefY && refY >= hall.floorH + wallH - 1.15) {
      return { walkable: true, height: roofY, onRoof: true, zone: { id: hall.id, name: `Atap ${hall.name}` } };
    }
    if (
      Math.abs(lx) <= hall.width * 0.5 + 0.5
      && Math.abs(lz) <= hall.depth * 0.5 + 2.4
    ) {
      const insideRoom = Math.abs(lx) <= hall.width * 0.5 && Math.abs(lz) <= hall.depth * 0.5;
      const onPorch = Math.abs(lx) <= hall.doorWidth * 0.78 && lz >= hall.depth * 0.5 && lz <= hall.depth * 0.5 + 2.4;
      if (insideRoom) {
        return {
          walkable: true,
          height: hall.floorH + 0.14,
          ceilingY: roofY !== null ? hall.floorH + wallH - 0.15 : null,
          zone: { id: hall.id, name: `Di Dalam ${hall.name}` },
        };
      }
      if (onPorch) {
        const t = 1 - Math.max(0, Math.min(1, (lz - hall.depth * 0.5) / 2.4));
        return { walkable: true, height: hall.floorH + t * 0.14, zone: { id: hall.id, name: `Serambi ${hall.name}` } };
      }
    }
  }

  for (const br of BRIDGES) {
    const hit = sampleBridgeSurface(br, x, z);
    if (hit) {
      if (hasRefY && refY < hit.height - 0.85) {
        const seaH = sampleTerrainHeight(x, z);
        if (seaH >= -0.22) {
          return { walkable: true, height: seaH, ceilingY: hit.height - 0.2, zone: { id: 'terrain', name: resolveZoneName(x, z) } };
        }
        return { walkable: false, height: seaH, ceilingY: hit.height - 0.2, zone: { id: 'ocean', name: 'Kanal Kota Festival' } };
      }
      return { walkable: true, height: hit.height, zone: { id: br.id, name: hit.name } };
    }
  }

  // Southern Harbor Wooden Pier extending cleanly toward Phinisi Ship
  if (Math.abs(x) <= 4.2 && z >= 136.0 && z <= 162.0) {
    return { walkable: true, height: 1.66, zone: { id: 'pier', name: 'Dermaga Kapal Phinisi' } };
  }

  // Gateway of India walkable raised plinth & front/back stairs on Pulau India (-94, 34)
  const gdx = Math.abs(x - (-94));
  const gdz = Math.abs(z - 34);
  if (gdx <= 7.8 && gdz <= 5.4) {
    const baseY = sampleTerrainHeight(-94, 34);
    const stairT = gdz <= 3.1 ? 1 : Math.max(0, 1 - (gdz - 3.1) / 2.3);
    return {
      walkable: true,
      height: baseY + stairT * 0.9,
      zone: { id: 'west-isle', name: 'Pulau India · Gateway of India' },
    };
  }

  // Pendopo Joglo Nusantara solid roof + raised stone plinth on Pulau Indonesia (-32, 104)
  const jdx = Math.abs(x - (-32));
  const jdz = Math.abs(z - 104);
  if (jdx <= 7.8 && jdz <= 8.4) {
    const baseY = sampleTerrainHeight(-32, 104);
    if (hasRefY && jdx <= 6.8 && jdz <= 6.8 && refY >= baseY + 3.6) {
      const rNorm = Math.max(jdx, jdz) / 6.8;
      const jogloRoofY = baseY + 4.2 + (1 - rNorm) * 5.8;
      return { walkable: true, height: jogloRoofY, onRoof: true, zone: { id: 'joglo', name: 'Atap Pendopo Joglo · Pulau Indonesia' } };
    }
    const stepX = Math.max(0, jdx - 6.7) / 1.1;
    const stepZ = Math.max(0, jdz - 7.3) / 1.1;
    const ramp = 1 - Math.min(1, Math.max(stepX, stepZ));
    return { walkable: true, height: baseY + ramp * 0.56, zone: { id: 'joglo', name: 'Pendopo Joglo · Pulau Indonesia' } };
  }

  const h = sampleTerrainHeight(x, z);
  if (h >= -0.22) {
    return { walkable: true, height: h, zone: { id: 'terrain', name: resolveZoneName(x, z) } };
  }
  return { walkable: false, height: h, zone: { id: 'ocean', name: 'Kanal Kota Festival' } };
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
    float a = 0.56;
    for (int i = 0; i < 3; i++) {
      v += a * sNoise(p);
      p = p * 2.08 + vec2(13.7, 29.3);
      a *= 0.48;
    }
    return v;
  }

  float sBillow(vec2 p) {
    float n = sFbm(p);
    return smoothstep(0.26, 0.84, n * 1.05);
  }

  void main() {
    vec3 d = normalize(vDir);
    float ny = clamp((d.y + 0.06) / 1.06, 0.0, 1.0);
    // Luminous painterly vertical gradient (Sky: Children of the Light feel)
    vec3 baseSky = ny < 0.34
      ? mix(uHorizon, uMid, pow(smoothstep(0.0, 0.34, ny), 0.82))
      : mix(uMid, uZenith, pow(smoothstep(0.34, 1.0, ny), 0.92));

    vec3 sunDir = normalize(uSunDir);
    float sd = max(dot(d, sunDir), 0.0);
    float isMoon = smoothstep(0.68, 0.88, uNight);

    // Wide atmospheric Mie scattering bloom + delicate diagonal god-ray fan
    float haloWide = pow(sd, 3.2) * uSunGlow;
    float haloMid = pow(sd, 12.0) * uSunGlow;
    float haloTight = pow(sd, 64.0) * uSunGlow;
    float rayAng = atan(d.y - sunDir.y, dot(d - sunDir, normalize(cross(vec3(0.0, 1.0, 0.0), sunDir))));
    float rays = pow(max(0.0, sin(rayAng * 6.0 + uTime * 0.06) * 0.5 + 0.5), 4.0) * pow(sd, 4.5) * (1.0 - isMoon);
    baseSky += uSunColor * (haloWide * (0.28 - 0.14 * isMoon) + haloMid * (0.34 - 0.16 * isMoon) + haloTight * (0.62 - 0.28 * isMoon) + rays * 0.18);

    // Luminous Milky Way dust band + flowing teal-violet aurora ribbon at night
    if (uStarOpacity > 0.05 && d.y > -0.02) {
      float mwCoord = dot(d, normalize(vec3(0.45, 0.65, 0.61)));
      float mwBand = exp(-mwCoord * mwCoord * 10.0);
      float mwTex = sFbm(vec2(d.x * 2.2 + d.z * 1.4, d.y * 4.2 + d.z * 0.8 + 1.7));
      float mwMask = mwBand * smoothstep(0.32, 0.78, mwTex) * smoothstep(0.0, 0.26, d.y) * uStarOpacity;
      baseSky += vec3(0.18, 0.30, 0.52) * mwMask * 0.95;

      float auWave = sin(d.x * 3.1 + d.z * 2.3 + uTime * 0.18) * 0.075 + cos(d.x * 2.4 - d.z * 4.2 - uTime * 0.11) * 0.04;
      float auBand = exp(-pow((d.y - 0.34 - auWave) * 7.2, 2.0));
      float auCurtain = smoothstep(0.32, 0.85, sFbm(vec2(d.x * 2.8 - d.z * 2.2 + uTime * 0.05, d.y * 3.5 + d.z * 1.1)));
      vec3 auCol = mix(vec3(0.24, 0.82, 0.74), vec3(0.56, 0.44, 0.92), smoothstep(0.24, 0.50, d.y));
      baseSky += auCol * auBand * auCurtain * uStarOpacity * 0.42;
    }

    // Radiant pearl sun disc OR clean carved silver crescent moon (no muddy grey spot)
    float discSun = smoothstep(cos(uSunDisc * 1.15), cos(uSunDisc * 0.52), sd);
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), sunDir));
    vec3 upV = normalize(cross(sunDir, right));
    vec2 mUv = vec2(dot(d - sunDir, right), dot(d - sunDir, upV)) / max(0.001, uSunDisc * 1.12);
    float outerMoon = smoothstep(1.02, 0.90, length(mUv)) * step(0.0, dot(d, sunDir));
    float innerCut = smoothstep(0.76, 0.88, length(mUv - vec2(0.46, 0.24)));
    float crescentMask = outerMoon * innerCut;
    float moonHalo = pow(sd, 18.0) * 0.52 + pow(sd, 5.0) * 0.16;
    baseSky += vec3(0.68, 0.84, 1.0) * moonHalo * isMoon;
    baseSky += uSunColor * discSun * uSunStrength * (1.0 - isMoon);
    vec3 moonLit = mix(vec3(0.84, 0.92, 1.0), vec3(1.0, 0.99, 0.95), smoothstep(0.0, 0.8, 1.0 - length(mUv - vec2(-0.35, -0.2))));
    baseSky = mix(baseSky, moonLit, crescentMask * isMoon * uSunStrength);

    // Sculpted sunlit cumulus banks + high wispy cirrus + luminous cloud sea horizon
    if (d.y > -0.05) {
      float horizonFade = smoothstep(-0.02, 0.09, d.y);
      vec2 ciProj = d.xz / (max(d.y, 0.10) + 0.30);
      float cirrus = sNoise(vec2(ciProj.x * 1.15 + uTime * 0.008, ciProj.y * 3.2 - uTime * 0.004));
      float cirrusMask = smoothstep(0.54, 0.88, cirrus) * (1.0 - smoothstep(0.58, 1.0, ny)) * horizonFade;
      vec3 cirrusCol = mix(uMid, uCloudLight, 0.86) + uSunColor * pow(sd, 3.0) * 0.35;
      baseSky = mix(baseSky, cirrusCol, cirrusMask * (0.28 + 0.16 * (1.0 - isMoon)));

      // Crisp billowy cumulus clouds with clear blue sky openings
      vec2 proj = d.xz / (max(d.y, 0.08) + 0.22);
      vec2 drift = vec2(uTime * 0.012, uTime * 0.006);
      vec2 warp = vec2(
        sNoise(proj * 0.85 + drift * 0.5),
        sNoise(proj * 0.85 + vec2(5.2, 1.3) - drift * 0.4)
      ) * 0.24;
      float density = sBillow(proj * 0.92 + warp + drift);
      vec2 sunStep = normalize(sunDir.xz + vec2(0.0001)) * 0.18;
      float dTowardSun = sNoise((proj + sunStep) * 1.25 + warp + drift);
      float litTop = clamp((density - dTowardSun) * 2.8 + 0.62, 0.0, 1.0);
      float puffMask = smoothstep(0.42, 0.72, density);
      vec3 shadeCol = mix(uCloudDark, uMid, 0.22);
      vec3 cloudCol = mix(shadeCol, uCloudLight, smoothstep(0.18, 0.88, litTop * 0.78 + (1.0 - ny) * 0.22));
      float silverRim = pow(sd, 3.2) * (1.0 - smoothstep(0.55, 0.95, density)) * 0.95;
      cloudCol += uSunColor * silverRim * (0.48 + 0.42 * uSunGlow);
      float cloudAlpha = clamp(puffMask * uCloudOpacity * horizonFade, 0.0, 0.94);
      baseSky = mix(baseSky, cloudCol, cloudAlpha);

      // Dreamy glowing horizon cloud sea wrapping behind the volcano silhouette
      float seaBand = smoothstep(0.28, 0.03, d.y) * smoothstep(-0.04, 0.04, d.y);
      float seaTex = sNoise(vec2(d.x * 3.8 + d.z * 2.5 + uTime * 0.008, d.y * 9.0 + d.z * 1.1 + 1.1));
      float seaMask = seaBand * smoothstep(0.32, 0.78, seaTex + 0.18) * (0.62 - 0.22 * isMoon);
      vec3 seaCol = mix(uHorizon, uCloudLight, 0.65) + uSunColor * pow(sd, 2.5) * 0.35 * (1.0 - isMoon);
      baseSky = mix(baseSky, seaCol, seaMask);
    }

    // Soft glowing horizon mist blending ocean seamlessly into sky
    float hGlow = pow(1.0 - clamp(abs(d.y), 0.0, 1.0), 4.6);
    vec3 mistCol = mix(uHorizon, uSunColor, pow(sd, 2.0) * (0.46 * (1.0 - isMoon) + 0.14 * isMoon));
    baseSky = mix(baseSky, mistCol, hGlow * 0.48);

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
  skyMesh.layers.enable(REFLECTION_LAYER);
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
  uniform float uWaterY;
  uniform mat4 uTextureMatrix;
  uniform sampler2D uHeightMap;
  varying vec3 vWorldPos;
  varying vec3 vGerstnerNormal;
  varying vec4 vReflCoord;
  varying float vWaveHeight;
  varying float vFogDepth;

  float sampleTerrainH(vec2 xz) {
    vec2 uv = (xz + 420.0) / 840.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -2.6;
    return texture2D(uHeightMap, uv).r * 10.0 - 3.0;
  }

  vec3 gerstnerWave(vec2 xz, vec2 dir, float wavelength, float steepness, float speed, float t, inout vec3 tangent, inout vec3 binormal) {
    float k = 6.2831853 / wavelength;
    vec2 d = normalize(dir);
    float f = k * (dot(d, xz) - speed * t);
    float a = steepness / k;
    float sf = sin(f);
    float cf = cos(f);
    tangent += vec3(-d.x * d.x * steepness * sf, d.x * steepness * cf, -d.x * d.y * steepness * sf);
    binormal += vec3(-d.x * d.y * steepness * sf, d.y * steepness * cf, -d.y * d.y * steepness * sf);
    return vec3(d.x * a * cf, a * sf, d.y * a * cf);
  }

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float terrainH = sampleTerrainH(wp.xz);
    float depth = max(0.0, wp.y - terrainH);
    float outerCalm = 1.0 - smoothstep(176.0, 193.0, length(wp.xz));
    float calm = mix(0.08, 1.0, smoothstep(0.0, 2.6, depth)) * outerCalm;

    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 disp = vec3(0.0);
    disp += gerstnerWave(wp.xz, vec2(0.86, 0.50), 54.0, 0.016, 4.1, uTime, tangent, binormal);
    disp += gerstnerWave(wp.xz, vec2(-0.48, 0.88), 38.0, 0.014, 3.2, uTime, tangent, binormal);
    disp += gerstnerWave(wp.xz, vec2(0.24, -0.97), 26.0, 0.010, 2.5, uTime, tangent, binormal);
    disp *= calm;

    vec3 geoN = normalize(cross(binormal, tangent));
    vGerstnerNormal = normalize(mix(vec3(0.0, 1.0, 0.0), geoN, calm));

    vReflCoord = uTextureMatrix * vec4(wp.x, uWaterY, wp.z, 1.0);
    wp.xyz += disp;
    vWorldPos = wp.xyz;
    vWaveHeight = disp.y;
    vec4 mvPos = viewMatrix * wp;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */`
  uniform float uTime;
  uniform sampler2D uHeightMap;
  uniform sampler2D uNormalMap;
  uniform sampler2D uReflectionTex;
  uniform float uHasRefl;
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
  uniform float uQuality;

  varying vec3 vWorldPos;
  varying vec3 vGerstnerNormal;
  varying vec4 vReflCoord;
  varying float vWaveHeight;
  varying float vFogDepth;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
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

  float fbm2(vec2 p) {
    return vnoise(p) * 0.62 + vnoise(p * 2.13 + vec2(3.7, -1.9)) * 0.38;
  }

  float voronoiCaustic(vec2 p, float t) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    float d1 = 8.0;
    float d2 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y));
        vec2 o = hash22(i + g);
        o = 0.5 + 0.44 * sin(t * 1.15 + 6.28318 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; }
        else if (d < d2) { d2 = d; }
      }
    }
    float edge = clamp(sqrt(d2) - sqrt(d1), 0.0, 1.0);
    return pow(1.0 - smoothstep(0.0, 0.32, edge), 2.1);
  }

  float sampleTerrainH(vec2 xz) {
    vec2 uv = (xz + 420.0) / 840.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -2.6;
    return texture2D(uHeightMap, uv).r * 10.0 - 3.0;
  }

  // Adaptive multi-layer rotated tiling normal map (1 tap on low, 2 on medium, 3 on high/ultra)
  vec3 sampleWaterNormal(vec2 p, float t) {
    vec2 n1 = texture2D(uNormalMap, p * 0.026 + vec2(t * 0.018, t * 0.012)).rg * 2.0 - 1.0;
    if (uQuality < 0.25) {
      return vec3(n1.x * 0.72, n1.y * 0.72, 1.0);
    }
    mat2 rot1 = mat2(0.7986, -0.6018, 0.6018, 0.7986);
    vec2 n2 = texture2D(uNormalMap, (rot1 * p) * 0.049 + vec2(-t * 0.014, t * 0.022)).rg * 2.0 - 1.0;
    if (uQuality < 0.75) {
      return vec3(n1.x * 0.58 + n2.x * 0.36, n1.y * 0.58 + n2.y * 0.36, 1.0);
    }
    mat2 rot2 = mat2(0.9205, 0.3907, -0.3907, 0.9205);
    vec2 n3 = texture2D(uNormalMap, (rot2 * p) * 0.112 + vec2(t * 0.028, -t * 0.019)).rg * 2.0 - 1.0;
    return vec3(
      n1.x * 0.50 + n2.x * 0.34 + n3.x * 0.22,
      n1.y * 0.50 + n2.y * 0.34 + n3.y * 0.22,
      1.0
    );
  }

  void main() {
    vec2 xz = vWorldPos.xz;
    float worldR = length(xz);
    if (worldR > 218.0) discard;
    float terrainH = sampleTerrainH(xz);
    float depth = max(0.0, vWorldPos.y - terrainH);

    float distFade = 1.0 - smoothstep(42.0, 310.0, vFogDepth);
    float normStrength = mix(0.18, 0.58, distFade);
    vec3 tn = sampleWaterNormal(xz, uTime);
    vec3 N = normalize(vec3(
      vGerstnerNormal.x * 0.65 + tn.x * normStrength,
      max(0.28, vGerstnerNormal.y),
      vGerstnerNormal.z * 0.65 + tn.y * normStrength
    ));

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Beer-Lambert optical absorption (bright crystal turquoise shallows -> rich teal -> deep marine blue)
    vec3 absorb = exp(-depth * vec3(0.72, 0.28, 0.15));
    vec3 waterCol = mix(uDeepColor, uMidColor, clamp(absorb.g, 0.0, 1.0));
    waterCol = mix(waterCol, uShallowColor, clamp(absorb.r * 0.95, 0.0, 1.0));

    // Tiered shallow-water caustics (0 Voronoi loops on low, 1 on medium, 2 on high/ultra)
    if (uQuality >= 0.25 && depth < 3.0) {
      vec2 cUv = xz * 0.82 + N.xz * 0.24;
      float cMain = voronoiCaustic(cUv, uTime);
      vec3 caustic = vec3(cMain);
      if (uQuality >= 0.75) {
        float cAlt = voronoiCaustic(cUv * 1.45 + vec2(1.7, -1.1), uTime * 1.12);
        caustic = mix(vec3(cMain, cMain * 0.98, cAlt), vec3(cAlt), 0.32);
      }
      float shallowMask = (1.0 - smoothstep(0.10, 2.9, depth)) * (1.0 - uNight * 0.64);
      waterCol += caustic * uSunColor * shallowMask * 0.22;
    }

    // Subsurface turquoise glow through sunlit wave peaks + directional diffuse
    float NdotL = max(dot(N, L), 0.0);
    float sss = pow(clamp(dot(V, -L + N * 0.42), 0.0, 1.0), 3.0) * smoothstep(-0.04, 0.18, vWaveHeight + length(tn.xy) * 0.12);
    waterCol *= (0.76 + 0.36 * NdotL);
    waterCol += uShallowColor * sss * (0.34 * (1.0 - uNight * 0.62));

    // Physical Schlick Fresnel reflection combining real-time planar mirror + sky gradient fallback
    float NdotV = max(dot(N, V), 0.0);
    float fresnel = 0.035 + 0.965 * pow(1.0 - NdotV, 4.2);
    vec3 R = reflect(-V, N);
    vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, smoothstep(0.0, 0.50, max(R.y, 0.0)));
    vec3 reflCol = skyRefl;
    if (uHasRefl > 0.5 && vReflCoord.w > 0.001) {
      vec2 projUV = vReflCoord.xy / vReflCoord.w;
      float distort = mix(0.032, 0.010, clamp(vFogDepth / 240.0, 0.0, 1.0));
      vec2 reflUV = projUV + N.xz * distort;
      vec2 edge = smoothstep(0.0, 0.06, reflUV) * (1.0 - smoothstep(0.94, 1.0, reflUV));
      float reflMask = clamp(edge.x * edge.y, 0.0, 1.0);
      vec3 planar = texture2D(uReflectionTex, clamp(reflUV, vec2(0.003), vec2(0.997))).rgb;
      reflCol = mix(skyRefl, planar * 1.02, reflMask * 0.88);
    }
    vec3 col = mix(waterCol, reflCol, clamp(fresnel * 0.84 + 0.06, 0.0, 0.88));

    // Dual-lobe sun / moon specular glitter path aligned with live sky direction
    float NdotH = max(dot(N, H), 0.0);
    float specBroad = pow(NdotH, 42.0) * 0.24;
    float specSparkle = pow(NdotH, 290.0) * (1.65 - uNight * 0.50);
    col += uSunColor * (specBroad + specSparkle);

    // Organic shoreline surf foam (lightweight analytic wave on low, fbm-warped on medium+)
    float foamAmt = 0.0;
    if (depth < 1.65) {
      float edgeMask = 1.0 - smoothstep(0.02, 1.55, depth);
      if (uQuality < 0.25) {
        float lap = sin(depth * 10.5 - uTime * 1.9 + (xz.x + xz.y) * 0.28);
        foamAmt = max(smoothstep(0.42, 0.88, lap) * edgeMask * 0.72, (1.0 - smoothstep(0.0, 0.34, depth)) * 0.68);
      } else {
        float fBase = fbm2(xz * 0.48 + vec2(uTime * 0.16, -uTime * 0.14));
        float fFine = vnoise(xz * 1.65 - vec2(uTime * 0.22, uTime * 0.18));
        float lap = sin(depth * 10.5 - uTime * 1.9 + fBase * 5.6);
        float shoreFoam = smoothstep(0.32, 0.84, lap) * edgeMask * smoothstep(0.20, 0.72, fBase * 0.7 + fFine * 0.38);
        float contactFoam = (1.0 - smoothstep(0.0, 0.38, depth)) * smoothstep(0.14, 0.58, fBase * 0.55 + fFine * 0.55);
        foamAmt = max(shoreFoam * 0.86, contactFoam * 0.94);
      }
    }
    float whitecap = smoothstep(0.14, 0.26, vWaveHeight + length(tn.xy) * 0.06) * 0.20 * distFade;
    foamAmt = clamp(foamAmt + whitecap, 0.0, 0.92);
    vec3 foamColor = mix(vec3(0.96, 0.99, 1.0), uSkyHorizon, 0.16 + uNight * 0.42);
    col = mix(col, foamColor, foamAmt);

    // Exponential distance fog matching scene.fog
    float fogFactor = 1.0 - exp(-pow(vFogDepth * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    // Crystal-clear shallow transparency revealing sandy seabed beneath + tight circular blend into 2D outer horizon ring
    float alpha = mix(0.28, 0.96, smoothstep(0.0, 1.55, depth));
    alpha = max(alpha, foamAmt * 0.90);
    alpha *= (1.0 - smoothstep(195.0, 215.0, worldR));
    gl_FragColor = vec4(col, alpha);
  }
`;

function createFlatNormalFallback() {
  const data = new Uint8Array([128, 128, 255, 255]);
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createAnimatedOcean(scene, preset, enableReflection = true, reflectionSkip = [], reflSize = 320) {
  const waterY = -0.05;
  const heightMapTex = buildTerrainHeightMapTexture();
  const fallbackNormalTex = createFlatNormalFallback();
  let loadedNormalTex = null;
  let reflectionEnabled = Boolean(enableReflection);

  let reflectionRT = reflectionEnabled
    ? new THREE.WebGLRenderTarget(reflSize, reflSize, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    })
    : null;

  const textureMatrix = new THREE.Matrix4();
  const reflCamera = new THREE.PerspectiveCamera();
  reflCamera.layers.set(REFLECTION_LAYER);
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -waterY + 0.04);
  const _clipPlaneView = new THREE.Plane();
  const _clipVec = new THREE.Vector4();
  const _qVec = new THREE.Vector4();
  const _camPos = new THREE.Vector3();
  const _lastReflPos = new THREE.Vector3(9999, 9999, 9999);
  const _lastReflQuat = new THREE.Quaternion(0, 0, 0, 1);
  const _fwd = new THREE.Vector3();
  const _up = new THREE.Vector3();
  const _tgt = new THREE.Vector3();
  const initSunDir = preset.sunDir
    ? new THREE.Vector3(preset.sunDir.x, preset.sunDir.y, preset.sunDir.z).normalize()
    : new THREE.Vector3(36, 62, 34).normalize();

  // Active Gerstner/Voronoi/reflection ocean covers only the playable lagoon + 15-step buffer (75% fewer verts)
  const waterGeo = new THREE.PlaneGeometry(436, 436, 72, 72);
  waterGeo.rotateX(-Math.PI / 2);

  const uniforms = {
    uTime: { value: 0 },
    uWaterY: { value: waterY },
    uTextureMatrix: { value: textureMatrix },
    uHeightMap: { value: heightMapTex },
    uNormalMap: { value: fallbackNormalTex },
    uReflectionTex: { value: reflectionRT ? reflectionRT.texture : fallbackNormalTex },
    uHasRefl: { value: 0.0 },
    uShallowColor: { value: new THREE.Color(preset.waterShallow || 0x53d6cf) },
    uMidColor: { value: new THREE.Color(preset.waterMid || 0x1b8bb8) },
    uDeepColor: { value: new THREE.Color(preset.waterDeep || 0x0b4b7a) },
    uSkyHorizon: { value: new THREE.Color(preset.horizon) },
    uSkyZenith: { value: new THREE.Color(preset.zenith) },
    uSunColor: { value: new THREE.Color(preset.sun) },
    uSunDir: { value: initSunDir },
    uFogColor: { value: new THREE.Color(preset.fog) },
    uFogDensity: { value: 0.00145 },
    uNight: { value: preset.night || 0 },
    uQuality: { value: 0.5 },
  };

  let loadedOuterOceanTex = null;
  const outerOceanUniform = { value: fallbackNormalTex };
  const hasOuterOceanTex = { value: 0.0 };

  const ready = Promise.all([
    new Promise(resolve => {
      const loader = new THREE.TextureLoader();
      loader.load(
        '/landing/media/minigame/world/waternormals.webp',
        tex => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
          tex.needsUpdate = true;
          loadedNormalTex = tex;
          uniforms.uNormalMap.value = tex;
          resolve(true);
        },
        undefined,
        () => resolve(false)
      );
    }),
    new Promise(resolve => {
      const loader = new THREE.TextureLoader();
      loader.load(
        '/landing/media/minigame/world/ocean-outer-2d.webp',
        tex => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          loadedOuterOceanTex = tex;
          outerOceanUniform.value = tex;
          hasOuterOceanTex.value = 1.0;
          resolve(true);
        },
        undefined,
        () => resolve(false)
      );
    }),
  ]).then(res => res.every(Boolean));

  const waterMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: OCEAN_VERTEX_SHADER,
    fragmentShader: OCEAN_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: true,
  });

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.name = 'Archipelago_Ocean';
  waterMesh.position.y = waterY;
  waterMesh.renderOrder = 2;
  scene.add(waterMesh);

  // Ultra-cheap 128-tri 2D painted gouache outer ocean ring beyond 192m buoy boundary (0 waves, 0 normals, 0 reflection)
  const horizonRingGeo = new THREE.RingGeometry(194, 1180, 64, 1);
  horizonRingGeo.rotateX(-Math.PI / 2);
  const horizonRingMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uOuterMap: outerOceanUniform,
      uHasOuterMap: hasOuterOceanTex,
      uDeepColor: uniforms.uDeepColor,
      uMidColor: uniforms.uMidColor,
      uSkyHorizon: uniforms.uSkyHorizon,
      uSunColor: uniforms.uSunColor,
      uSunDir: uniforms.uSunDir,
      uFogColor: uniforms.uFogColor,
      uFogDensity: uniforms.uFogDensity,
      uNight: uniforms.uNight,
    },
    vertexShader: /* glsl */`
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uTime;
      uniform sampler2D uOuterMap;
      uniform float uHasOuterMap;
      uniform vec3 uDeepColor;
      uniform vec3 uMidColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uNight;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec2 xz = vWorldPos.xz;
        float r = length(xz);
        // Dual rotated slow-drifting 2D painted ocean illusion (seamless across horizon)
        mat2 rot = mat2(0.82, -0.57, 0.57, 0.82);
        vec3 baseCol = mix(uDeepColor, uMidColor, 0.35);
        if (uHasOuterMap > 0.5) {
          vec3 texA = texture2D(uOuterMap, xz * 0.017 + vec2(uTime * 0.008, uTime * 0.004)).rgb;
          vec3 texB = texture2D(uOuterMap, (rot * xz) * 0.009 + vec2(-uTime * 0.004, uTime * 0.006)).rgb;
          vec3 painted = mix(texA, texB, 0.42);
          // Harmonize painted ocean palette across Pagi, Senja & Malam without washing out wave lines
          vec3 dayTint = mix(vec3(0.92, 0.98, 1.02), uMidColor * 2.2, 0.25);
          vec3 moodTint = mix(dayTint, uDeepColor * 1.45 + vec3(0.03, 0.06, 0.14), uNight * 0.82);
          vec3 warmWash = mix(vec3(1.0), uSunColor * 1.15, clamp((1.0 - uNight) * 0.22, 0.0, 0.28));
          baseCol = painted * moodTint * warmWash;
        }
        // Subtle horizon perspective sheen + sun glint path across distant 2D sea
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        float glint = pow(max(dot(vec3(0.0, 1.0, 0.0), normalize(L + V)), 0.0), 36.0);
        baseCol += uSunColor * glint * (0.28 - 0.08 * uNight);
        float distTone = smoothstep(220.0, 760.0, r);
        baseCol = mix(baseCol, mix(baseCol, uSkyHorizon, 0.34), distTone * 0.58);
        // Gentle capped fog so painted 2D waves stay visibly rich right up to the mountain base
        float fogFactor = 1.0 - exp(-pow(vFogDepth * uFogDensity, 2.0));
        vec3 col = mix(baseCol, uFogColor, clamp(fogFactor * 0.52, 0.0, 0.56));
        float alpha = 1.0 - smoothstep(920.0, 1170.0, r);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: true,
  });
  const horizonOcean = new THREE.Mesh(horizonRingGeo, horizonRingMat);
  horizonOcean.name = 'Archipelago_OceanHorizon';
  horizonOcean.position.y = waterY - 0.06;
  horizonOcean.renderOrder = 1;
  scene.add(horizonOcean);

  let isRenderingReflection = false;
  let reflFrame = 0;
  waterMesh.onBeforeRender = (ren, scn, cam) => {
    if (!reflectionEnabled || !reflectionRT || isRenderingReflection || !cam?.isPerspectiveCamera) return;
    cam.getWorldPosition(_camPos);
    if (_camPos.y <= waterY + 0.08) {
      uniforms.uHasRefl.value = 0.0;
      return;
    }
    const moved = _camPos.distanceToSquared(_lastReflPos) > 0.04
      || Math.abs(cam.quaternion.dot(_lastReflQuat)) < 0.99985;
    const step = moved ? 3 : 10;
    if (reflFrame > 0 && (reflFrame++ % step) !== 0) return;
    if (reflFrame === 0) reflFrame = 1;
    _lastReflPos.copy(_camPos);
    _lastReflQuat.copy(cam.quaternion);

    isRenderingReflection = true;
    const prevRT = ren.getRenderTarget();
    const prevShadowAuto = ren.shadowMap.autoUpdate;
    const prevXr = ren.xr?.enabled;

    try {
      reflCamera.position.set(_camPos.x, 2 * waterY - _camPos.y, _camPos.z);
      _fwd.set(0, 0, -1).applyQuaternion(cam.quaternion);
      _tgt.copy(_camPos).add(_fwd);
      _tgt.y = 2 * waterY - _tgt.y;
      _up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      _up.y = -_up.y;
      reflCamera.up.copy(_up);
      reflCamera.lookAt(_tgt);
      reflCamera.fov = cam.fov;
      reflCamera.aspect = cam.aspect;
      reflCamera.near = cam.near;
      reflCamera.far = cam.far;
      reflCamera.updateMatrixWorld(true);
      reflCamera.updateProjectionMatrix();

      textureMatrix.set(
        0.5, 0.0, 0.0, 0.5,
        0.0, 0.5, 0.0, 0.5,
        0.0, 0.0, 0.5, 0.5,
        0.0, 0.0, 0.0, 1.0
      );
      textureMatrix.multiply(reflCamera.projectionMatrix);
      textureMatrix.multiply(reflCamera.matrixWorldInverse);

      _clipPlaneView.copy(clipPlane).applyMatrix4(reflCamera.matrixWorldInverse);
      _clipVec.set(_clipPlaneView.normal.x, _clipPlaneView.normal.y, _clipPlaneView.normal.z, _clipPlaneView.constant);
      const pm = reflCamera.projectionMatrix;
      _qVec.set(
        (Math.sign(_clipVec.x) + pm.elements[8]) / pm.elements[0],
        (Math.sign(_clipVec.y) + pm.elements[9]) / pm.elements[5],
        -1.0,
        (1.0 + pm.elements[10]) / pm.elements[14]
      );
      const denom = _clipVec.dot(_qVec);
      if (Math.abs(denom) > 1e-4) {
        _clipVec.multiplyScalar(2.0 / denom);
        pm.elements[2] = _clipVec.x;
        pm.elements[6] = _clipVec.y;
        pm.elements[10] = _clipVec.z + 1.0;
        pm.elements[14] = _clipVec.w;
      }

      waterMesh.visible = false;
      horizonOcean.visible = false;
      ren.shadowMap.autoUpdate = false;
      if (ren.xr) ren.xr.enabled = false;

      ren.setRenderTarget(reflectionRT);
      ren.state.buffers.depth.setMask(true);
      ren.clear();
      ren.render(scn, reflCamera);
      uniforms.uHasRefl.value = 1.0;
    } finally {
      waterMesh.visible = true;
      horizonOcean.visible = true;
      ren.shadowMap.autoUpdate = prevShadowAuto;
      if (ren.xr && prevXr !== undefined) ren.xr.enabled = prevXr;
      ren.setRenderTarget(prevRT);
      isRenderingReflection = false;
    }
  };

  const tmpC = new THREE.Color();
  const tmpSun = new THREE.Vector3();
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
    if (targetSky.sunDir) {
      tmpSun.set(targetSky.sunDir.x, targetSky.sunDir.y, targetSky.sunDir.z).normalize();
      uniforms.uSunDir.value.lerp(tmpSun, blend).normalize();
    }
    tmpC.setHex(targetSky.fog);
    uniforms.uFogColor.value.lerp(tmpC, blend);
  }

  function dispose() {
    heightMapTex.dispose();
    fallbackNormalTex.dispose();
    loadedNormalTex?.dispose();
    loadedOuterOceanTex?.dispose();
    reflectionRT?.dispose();
    waterGeo.dispose();
    waterMat.dispose();
    horizonRingGeo.dispose();
    horizonRingMat.dispose();
  }

  function setReflectionEnabled(flag) {
    reflectionEnabled = Boolean(flag);
    if (reflectionEnabled && !reflectionRT) {
      reflectionRT = new THREE.WebGLRenderTarget(reflSize, reflSize, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: true,
      });
      uniforms.uReflectionTex.value = reflectionRT.texture;
    }
    if (!reflectionEnabled) {
      uniforms.uHasRefl.value = 0.0;
    } else {
      reflFrame = 0;
    }
  }

  function setQualityTier(presetName = 'medium') {
    const isLow = presetName === 'low' || presetName === 'super-low';
    uniforms.uQuality.value = isLow ? 0.0 : ((presetName === 'high' || presetName === 'ultra') ? 1.0 : 0.5);
  }

  return { waterMat, waterTex: heightMapTex, ready, update, dispose, setReflectionEnabled, setQualityTier };
}

function computeTerrainColorAt(vx, vy, vz, ny, pal, out, pathTmp) {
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
  if (pf > 0.02) out.lerp(pathTmp.copy(pal.path).lerp(pal.pathDark, fine * 0.35), pf * 0.88);
  return out;
}

function createSculptedTerrainGroup(snowUniform = null, groundTex = null) {
  const group = new THREE.Group();
  const terrainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  if (snowUniform) enhanceTerrainMaterial(terrainMat, snowUniform, groundTex);
  const pal = {
    seabed: new THREE.Color(0x4b7f8c), wetSand: new THREE.Color(0xcab68b), beach: new THREE.Color(0xe8d7af),
    meadow: new THREE.Color(0x74ae64), sunlitGrass: new THREE.Color(0x8bc26f), moss: new THREE.Color(0x5c9658),
    hilltop: new THREE.Color(0x82b969), cliff: new THREE.Color(0x8d8779), path: new THREE.Color(0xdccdb0), pathDark: new THREE.Color(0xcab999),
  };
  const out = new THREE.Color();
  const pathTmp = new THREE.Color();

  // Seamless 4x4 terrain tile grid (105m x 105m per tile, analytical normals prevent edge seams)
  const tilesPerSide = 4;
  const totalSpan = 420;
  const tileSpan = totalSpan / tilesPerSide;
  const segsPerTile = 42;
  const eps = 1.25;
  const terrainTiles = [];

  for (let tz = 0; tz < tilesPerSide; tz++) {
    for (let tx = 0; tx < tilesPerSide; tx++) {
      const cx = -totalSpan * 0.5 + (tx + 0.5) * tileSpan;
      const cz = -totalSpan * 0.5 + (tz + 0.5) * tileSpan;
      const geo = new THREE.PlaneGeometry(tileSpan, tileSpan, segsPerTile, segsPerTile);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.getAttribute('position');
      const norm = geo.getAttribute('normal');
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const wx = cx + pos.getX(i);
        const wz = cz + pos.getZ(i);
        const wy = sampleTerrainHeight(wx, wz);
        pos.setY(i, wy);
        const hL = sampleTerrainHeight(wx - eps, wz);
        const hR = sampleTerrainHeight(wx + eps, wz);
        const hD = sampleTerrainHeight(wx, wz - eps);
        const hU = sampleTerrainHeight(wx, wz + eps);
        const nx = hL - hR;
        const ny = 2 * eps;
        const nz = hD - hU;
        const nl = Math.hypot(nx, ny, nz) || 1;
        const nny = ny / nl;
        norm.setXYZ(i, nx / nl, nny, nz / nl);
        computeTerrainColorAt(wx, wy, wz, nny, pal, out, pathTmp);
        colors[i * 3] = out.r; colors[i * 3 + 1] = out.g; colors[i * 3 + 2] = out.b;
      }
      pos.needsUpdate = true;
      norm.needsUpdate = true;
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeBoundingSphere();

      const tile = new THREE.Mesh(geo, terrainMat);
      tile.name = `Terrain_Archipelago_Tile_${tx}_${tz}`;
      tile.position.set(cx, 0, cz);
      tile.receiveShadow = true;
      tile.castShadow = false;
      tile.layers.enable(REFLECTION_LAYER);
      group.add(tile);
      terrainTiles.push({
        obj: tile,
        x: cx,
        y: 1.5,
        z: cz,
        radius: Math.hypot(tileSpan * 0.5, tileSpan * 0.5) + 4,
      });
    }
  }
  // Compact seafloor apron beneath the active lagoon (2D horizon ring covers beyond 192m)
  const seabedMat = new THREE.MeshStandardMaterial({ color: 0x205266, roughness: 1.0, metalness: 0.0 });
  const seabedApron = new THREE.Mesh(new THREE.CircleGeometry(224, 56), seabedMat);
  seabedApron.rotation.x = -Math.PI / 2;
  seabedApron.position.y = -2.68;
  seabedApron.receiveShadow = false;
  seabedApron.name = 'Terrain_SeabedApron';
  group.add(seabedApron);

  // Subtle single shoreline foam ring hugging only the central plaza island (no oversized ocean ovals)
  const foamRings = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xf4fcff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
  const foam = new THREE.Mesh(new THREE.RingGeometry(0.985, 1.02, 64), ringMat);
  foam.rotation.x = -Math.PI / 2; foam.scale.set(23.8, 23.8, 1); foam.position.set(0, -0.01, 0);
  group.add(foam);
  foamRings.push({ mesh: foam, mat: ringMat, rx: 23.8, rz: 23.8, phase: 0 });
  return { group, foamRings, terrainTiles };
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
  const CELL = 16;
  const grid = new Map();
  let stamp = 0;

  const cellKey = (cx, cz) => ((cx + 1024) << 12) | (cz + 1024);
  const insertGrid = (item, minX, maxX, minZ, maxZ) => {
    const x0 = Math.floor((minX - PLAYER_RADIUS) / CELL);
    const x1 = Math.floor((maxX + PLAYER_RADIUS) / CELL);
    const z0 = Math.floor((minZ - PLAYER_RADIUS) / CELL);
    const z1 = Math.floor((maxZ + PLAYER_RADIUS) / CELL);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = cellKey(cx, cz);
        let bucket = grid.get(k);
        if (!bucket) { bucket = []; grid.set(k, bucket); }
        bucket.push(item);
      }
    }
  };

  const addCircle = (x, z, r, h, minY = -Infinity) => {
    const item = { kind: 'circle', x, z, r: r + PLAYER_RADIUS, h: h ?? sampleTerrainHeight(x, z) + 4.5, minY, active: true, _stamp: 0 };
    insertGrid(item, x - r, x + r, z - r, z + r);
    return item;
  };
  const addBox = (x, z, halfW, halfD, ry = 0, h, minY = -Infinity) => {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const extX = Math.abs(c) * halfW + Math.abs(s) * halfD;
    const extZ = Math.abs(s) * halfW + Math.abs(c) * halfD;
    const item = {
      kind: 'box', x, z, hx: halfW, hz: halfD, cos: Math.cos(-ry), sin: Math.sin(-ry),
      cosInv: c, sinInv: s, h: h ?? sampleTerrainHeight(x, z) + 4.5, minY, active: true, _stamp: 0,
    };
    insertGrid(item, x - extX, x + extX, z - extZ, z + extZ);
    return item;
  };
  function resolve(pos, vel) {
    for (let pass = 0; pass < 2; pass++) {
      const cx = Math.floor(pos.x / CELL);
      const cz = Math.floor(pos.z / CELL);
      stamp += 1;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oz = -1; oz <= 1; oz++) {
          const bucket = grid.get(cellKey(cx + ox, cz + oz));
          if (!bucket) continue;
          for (let i = 0; i < bucket.length; i++) {
            const c = bucket[i];
            if (!c.active || c._stamp === stamp || pos.y >= c.h || pos.y < c.minY) continue;
            c._stamp = stamp;
            if (c.kind === 'circle') resolveCircleCollider(c, pos, vel);
            else resolveBoxCollider(c, pos, vel);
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
      m.transparent = false;
      m.depthWrite = true;
      m.opacity = 1;
    }
  });
}

function setObjectFade(obj, opacity) {
  const isTransparent = opacity < 0.99;
  obj.traverse(child => {
    if (!child.isMesh || !child.material) return;
    const activeMats = Array.isArray(child.material) ? child.material : [child.material];
    for (const m of activeMats) {
      if (m.transparent !== isTransparent) {
        m.transparent = isTransparent;
        m.depthWrite = !isTransparent;
        m.needsUpdate = true;
      }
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

function addWarmHalo(parent, glowEffects, glowTex, x, y, z, {
  scale = 3.0,
  color = 0xffbc63,
  baseSprite = 0.65,
  poolRadius = 0,
  poolY = 0.06,
  basePool = 0.34,
  phase = 0,
} = {}) {
  const sprite = createGlowSprite(glowTex, scale, color, baseSprite * 0.5);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  let pool = null;
  if (poolRadius > 0) {
    pool = createLightPoolDisc(glowTex, poolRadius, color, basePool * 0.5);
    pool.position.set(x, poolY, z);
    parent.add(pool);
  }
  glowEffects?.push({ sprite, pool, baseSprite, basePool, baseScale: scale, phase });
  return { sprite, pool };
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
  const { grp, colliders, hall, floorH, wallH, mats } = ctx;
  const h = box.h ?? wallH;
  const geo = applyWorldBoxUvs(new THREE.BoxGeometry(box.w, h, box.d), box.w, h, box.d, 2.4);
  const mesh = new THREE.Mesh(geo, box.mat || mats.plasterMat);
  mesh.position.set(box.lx, h * 0.5 + 0.12, box.lz);
  mesh.castShadow = true; mesh.receiveShadow = true;
  (box.target || grp).add(mesh);
  const wp = fromHallLocal(hall, box.lx, box.lz);
  colliders.addBox(wp.x, wp.z, box.w * 0.5, box.d * 0.5, -(hall.rotY || 0), floorH + h + 0.5);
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
  const { grp, colliders, hall, floorH, wallH, hw, hd, mats, propPromises } = ctx;
  const hearth = new THREE.Group();
  hearth.position.set(0, 0.14, -hd + 1.55);
  const chimneyH = wallH + 2.8;
  const chimney = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(4.0, chimneyH, 1.7), 4.0, chimneyH, 1.7, 2.2), mats.stoneMat); chimney.position.y = chimneyH * 0.5;
  const mantel = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(4.6, 0.36, 2.0), 4.6, 0.36, 2.0, 2.0), mats.timberMat); mantel.position.y = 2.6;
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.85, 0.85), new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.95 })); firebox.position.set(0, 0.98, 0.58);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.32, 7), new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff6e1a, emissiveIntensity: 2.3, roughness: 0.2 }));
  flame.position.set(0, 0.82, 0.68);
  hearth.add(chimney, mantel, firebox, flame); grp.add(hearth);
  const flameWorld = fromHallLocal(hall, 0, -hd + 3.0);
  hearthFlames.push({ flame, light: null, x: flameWorld.x, y: floorH + 1.5, z: flameWorld.z, phase: hall.x * 0.1 });
  const hearthCol = fromHallLocal(hall, 0, -hd + 1.55);
  colliders.addBox(hearthCol.x, hearthCol.z, 2.05, 1.0, -(hall.rotY || 0), floorH + 3.2);

  const tableW = isMain ? 4.8 : 3.8; const tableD = isMain ? 2.8 : 2.4;
  const tableTop = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(tableW, 0.24, tableD), tableW, 0.24, tableD, 1.6), mats.timberMat);
  tableTop.position.set(0, 1.06, 0.2); tableTop.castShadow = true; tableTop.receiveShadow = true; grp.add(tableTop);
  for (const lx of [-tableW * 0.42, tableW * 0.42]) {
    for (const lz of [-tableD * 0.38, tableD * 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.0, 0.26), mats.timberMat);
      leg.position.set(lx, 0.54, 0.2 + lz); grp.add(leg);
    }
  }
  const tableCol = fromHallLocal(hall, 0, 0.2);
  colliders.addBox(tableCol.x, tableCol.z, tableW * 0.5, tableD * 0.5, -(hall.rotY || 0), floorH + 1.5);

  if (isMain) {
    const mapPlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 2.0), new THREE.MeshStandardMaterial({ color: 0x1c4a3b, roughness: 0.5 }));
    mapPlate.position.set(0, 1.22, 0.2);
    const orb = createGenshinStarMarker({ radius: 0.34, haloScale: 3.1 });
    orb.position.set(0, 1.76, 0.2);
    grp.add(mapPlate, orb);
    for (const sx of [-1, 1]) {
      propPromises.push(spawnGlbProp('crate.glb', { targetHeight: 1.1 }).then(c => { c.position.set(sx * (hw - 2.4), 0.14, -hd + 2.6); grp.add(c); }));
      propPromises.push(spawnGlbProp('barrel.glb', { targetHeight: 1.05 }).then(b => { b.position.set(sx * (hw - 4.0), 0.14, -hd + 2.4); grp.add(b); }));
    }
  } else {
    propPromises.push(spawnGlbProp('cup-tea.glb', { targetHeight: 0.36, cast: false }).then(m => { m.position.set(-0.9, 1.18, 0.2); grp.add(m); }));
    propPromises.push(spawnGlbProp('cup-tea.glb', { targetHeight: 0.36, cast: false }).then(m => { m.position.set(0.9, 1.18, 0.2); grp.add(m); }));
    propPromises.push(spawnGlbProp('bowl-soup.glb', { targetHeight: 0.46, cast: false }).then(m => { m.position.set(0, 1.18, 0.2); grp.add(m); }));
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
  const { grp, colliders, hall, floorH, wallH, hw, hd, mats, pbr, glowEffects } = ctx;
  const { width: W, depth: D, doorWidth } = hall;
  // Exact match to KayKit wall thickness (1.0m centered at ±(hw-0.32) / ±(hd-0.32)) + 4 square corner pillars
  const wallT = 1.0;
  const addBoxCol = (lx, lz, w, d, h = wallH, localRy = 0) => {
    const wp = fromHallLocal(hall, lx, lz);
    const topH = h >= wallH ? floorH + wallH - 0.18 : floorH + h;
    colliders.addBox(wp.x, wp.z, w * 0.5, d * 0.5, -((hall.rotY || 0) + localRy), topH);
  };
  const addCircCol = (lx, lz, r, h = 2.0) => {
    const wp = fromHallLocal(hall, lx, lz);
    colliders.addCircle(wp.x, wp.z, r, floorH + h);
  };
  addBoxCol(0, -hd + 0.32, W + 0.36, wallT);
  addBoxCol(-hw + 0.32, 0, wallT, D + 0.36);
  addBoxCol(hw - 0.32, 0, wallT, D + 0.36);
  const sideW = (W - doorWidth) * 0.5;
  addBoxCol(-hw + sideW * 0.5, hd - 0.32, sideW + 0.18, wallT);
  addBoxCol(hw - sideW * 0.5, hd - 0.32, sideW + 0.18, wallT);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBoxCol(sx * (hw - 0.12), sz * (hd - 0.12), 1.44, 1.44);
    }
  }
  addBoxCol(0, -hd + 1.55, 4.1, 2.0, 3.2);
  const tableW = isMain ? 4.8 : 3.8; const tableD = isMain ? 2.8 : 2.4;
  addBoxCol(0, 0.2, tableW, tableD, 1.5);

  // Solid colliders for all interior standing lamps & themed furniture across all 6 Grand Halls
  addCircCol(-hw + 2.2, hd - 2.6, 0.42, 2.6);
  addCircCol(hw - 2.2, hd - 2.6, 0.42, 2.6);
  if (hall.id === 'grand-hall') {
    for (const lx of [-1.6, 0, 1.6]) {
      addBoxCol(lx, -1.7, 0.72, 0.78, 1.2);
      addBoxCol(lx, 2.1, 0.72, 0.78, 1.2);
    }
    for (const sx of [-1, 1]) {
      addBoxCol(sx * 9.2, -1.4, 3.2, 1.65, 1.3, sx * -Math.PI * 0.5);
      addBoxCol(sx * 7.4, -4.4, 1.8, 1.55, 1.3, sx * -0.5);
      addBoxCol(sx * 7.0, -1.4, 1.65, 1.65, 1.4);
      addBoxCol(sx * 11.4, 2.6, 2.65, 0.78, 2.2, sx * -Math.PI * 0.5);
      addBoxCol(sx * 7.2, -8.4, 2.45, 1.2, 2.1);
    }
    addBoxCol(-10.8, -7.8, 1.65, 1.85, 1.3, 0.45);
    addBoxCol(10.6, -7.8, 3.3, 1.9, 2.0);
    addBoxCol(10.2, 6.2, 1.85, 2.0, 2.0, -0.35);
  } else if (hall.id === 'culinary-house') {
    for (const sx of [-1, 1]) {
      addBoxCol(sx * 6.8, -6.4, 2.2, 2.25, 1.8);
      addBoxCol(sx * 8.4, -1.6, 2.05, 2.2, 2.0, sx * -Math.PI * 0.5);
      addCircCol(sx * 5.8, 3.8, 1.42, 1.1);
      addCircCol(sx * 4.4, 3.8, 0.42, 1.2);
      addCircCol(sx * 7.2, 3.8, 0.42, 1.2);
    }
    addBoxCol(-8.2, -6.4, 1.85, 1.95, 2.0, 0.2);
    addCircCol(8.4, -6.2, 0.88, 2.2);
  } else if (hall.id === 'sakura-house') {
    for (const sx of [-1, 1]) {
      addBoxCol(sx * 9.2, 1.8, 2.4, 0.72, 2.0, sx * -Math.PI * 0.5);
      addBoxCol(sx * 6.8, -6.6, 2.2, 1.1, 2.0);
    }
  } else if (hall.id === 'windmill-house') {
    for (const sx of [-1, 1]) {
      addBoxCol(sx * 1.8, 0.2, 0.75, 0.82, 1.2, sx * -Math.PI * 0.5);
      addBoxCol(sx * 7.8, -5.8, 1.95, 2.05, 2.0, sx * 0.4);
      addCircCol(sx * 8.2, 2.2, 0.9, 2.2);
      addBoxCol(sx * 8.2, -1.6, 2.4, 0.72, 2.0, sx * -Math.PI * 0.5);
    }
  } else if (hall.id === 'observatory-house') {
    for (const sx of [-1, 1]) {
      addBoxCol(sx * 8.2, -1.4, 2.55, 0.76, 2.1, sx * -Math.PI * 0.5);
      addBoxCol(sx * 8.2, 2.8, 2.55, 0.76, 2.1, sx * -Math.PI * 0.5);
      addBoxCol(sx * 6.4, -6.5, 2.3, 1.15, 2.0);
      addBoxCol(sx * 4.2, 1.6, 1.75, 1.5, 1.3, sx * -0.9);
    }
    addBoxCol(-7.8, -6.0, 1.5, 1.7, 1.2, 0.4);
  } else if (hall.id === 'harbor-house') {
    for (const sx of [-1, 1]) {
      addBoxCol(sx * 6.8, -5.8, 1.55, 1.35, 1.1, sx * 0.3);
      addBoxCol(sx * 8.0, 2.6, 3.3, 1.9, 2.0);
      addBoxCol(sx * 8.2, -1.8, 1.85, 1.95, 2.0, sx * -0.35);
      addBoxCol(sx * 1.9, 0.2, 0.75, 0.82, 1.2, sx * -Math.PI * 0.5);
    }
    addBoxCol(-7.2, -6.4, 1.6, 1.75, 1.2, 0.5);
    addBoxCol(6.2, -6.6, 2.3, 0.7, 2.0);
  }

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.65, 1.32, 7),
    new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff6e1a, emissiveIntensity: 2.3, roughness: 0.2 }),
  );
  flame.position.set(0, 0.96, -hd + 2.23);
  grp.add(flame);
  const flameWorld = fromHallLocal(hall, 0, -hd + 3.0);
  hearthFlames.push({ flame, light: null, x: flameWorld.x, y: floorH + 1.5, z: flameWorld.z, phase: hall.x * 0.1 });

  if (isMain) {
    const orb = createGenshinStarMarker({ radius: 0.34, haloScale: 3.1 });
    orb.position.set(0, 1.76, 0.2);
    grp.add(orb);
  } else if (hall.id === 'observatory-house') {
    const bookDesk = new THREE.Group();
    bookDesk.name = 'ObservatoryQuizBook';
    bookDesk.position.set(0, 1.18, 0.72);
    const lectern = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.12, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x6f4322, roughness: 0.65 }),
    );
    lectern.position.y = 0.06;
    const coverMat = new THREE.MeshStandardMaterial({ color: 0x174538, roughness: 0.45, metalness: 0.2 });
    const pageMat = new THREE.MeshStandardMaterial({ color: 0xf7ecd2, emissive: 0xffd58a, emissiveIntensity: 0.22, roughness: 0.75 });
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.54), coverMat);
    cover.position.set(0, 0.15, 0.02);
    cover.rotation.x = 0.18;
    const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.46), pageMat);
    leftPage.position.set(-0.19, 0.19, 0.02);
    leftPage.rotation.set(0.18, 0, -0.09);
    const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.46), pageMat);
    rightPage.position.set(0.19, 0.19, 0.02);
    rightPage.rotation.set(0.18, 0, 0.09);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.48), mats.trimGoldMat);
    spine.position.set(0, 0.175, 0.02);
    spine.rotation.x = 0.18;
    bookDesk.add(lectern, cover, leftPage, rightPage, spine);
    grp.add(bookDesk);
  } else if (hall.id === 'harbor-house') {
    const parcel = new THREE.Group();
    parcel.name = 'HarborCourierParcel';
    parcel.position.set(0, 1.18, 0.72);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xb98249, roughness: 0.78 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xf0d6a2, roughness: 0.65 });
    const sealMat = new THREE.MeshStandardMaterial({ color: 0xb92f2b, emissive: 0x5c100e, emissiveIntensity: 0.35, roughness: 0.35 });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.56), boxMat);
    crate.position.y = 0.22;
    const bandA = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.46, 0.08), ropeMat);
    bandA.position.y = 0.22;
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.59), ropeMat);
    bandB.position.y = 0.22;
    const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), sealMat);
    waxSeal.position.set(0, 0.46, 0);
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 10), ropeMat);
    scroll.rotation.z = Math.PI / 2;
    scroll.position.set(0.56, 0.07, 0.08);
    parcel.add(crate, bandA, bandB, waxSeal, scroll);
    grp.add(parcel);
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

function stripHallDoorwayPlanks(glbScene, hall) {
  const hd = hall.depth * 0.5;
  const maxAbsX = Math.min(2.45, hall.doorWidth * 0.52);
  glbScene.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(glbScene.matrixWorld).invert();
  const toHall = new THREE.Matrix4();
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  glbScene.traverse(obj => {
    if (!obj.isMesh || !obj.geometry?.attributes?.position) return;
    const matName = Array.isArray(obj.material) ? obj.material.map(m => m?.name || '').join(',') : (obj.material?.name || '');
    if (matName !== 'texture') return;
    const pos = obj.geometry.attributes.position;
    const idx = obj.geometry.index;
    if (!idx) return;
    toHall.multiplyMatrices(invRoot, obj.matrixWorld);
    const src = idx.array;
    const kept = [];
    for (let i = 0; i < src.length; i += 3) {
      const a = src[i];
      const b = src[i + 1];
      const c = src[i + 2];
      v0.fromBufferAttribute(pos, a).applyMatrix4(toHall);
      v1.fromBufferAttribute(pos, b).applyMatrix4(toHall);
      v2.fromBufferAttribute(pos, c).applyMatrix4(toHall);
      const cx = (v0.x + v1.x + v2.x) / 3;
      const cy = (v0.y + v1.y + v2.y) / 3;
      const cz = (v0.z + v1.z + v2.z) / 3;
      const isStrayDoorPlank = Math.abs(cx) <= maxAbsX && cy >= -0.35 && cy <= 0.65 && cz >= hd + 0.9;
      if (!isStrayDoorPlank) kept.push(a, b, c);
    }
    if (kept.length < src.length) {
      const next = obj.geometry.clone();
      next.setIndex(kept);
      obj.geometry.dispose();
      obj.geometry = next;
    }
  });
}

/* Enterable grand halls loaded from Blender+KayKit GLBs with procedural PBR upgrade and roof cutouts. */
function buildEnterableGrandHall(parent, colliders, hall, { windowGlowMats, roofGroups, hearthFlames, spinningWheels, pbr, glowEffects }) {
  const { x, z, width: W, depth: D, floorH } = hall;
  const isMain = hall.id === 'grand-hall';
  const grp = new THREE.Group(); grp.name = `Hall_${hall.id}`; grp.position.set(x, floorH, z); grp.rotation.y = hall.rotY || 0; parent.add(grp);
  const cutoutGrp = new THREE.Group(); cutoutGrp.name = `Cutout_${hall.id}`; grp.add(cutoutGrp);
  const ctx = {
    grp, colliders, hall, x, z, floorH, wallH: isMain ? 5.6 : 4.8, hw: W * 0.5, hd: D * 0.5,
    mats: createHallMaterials(hall, isMain, windowGlowMats, pbr), propPromises: [], pbr, glowEffects,
  };
  const flame = addHallCollidersAndLiveProps(ctx, cutoutGrp, isMain, hearthFlames, spinningWheels);
  const glbPromise = spawnWorldGlbScene(`hall-${hall.id}.glb`)
    .then(glbScene => {
      upgradeHallGlbMaterials(glbScene, windowGlowMats, pbr);
      stripHallDoorwayPlanks(glbScene, hall);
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
  const tblWorld = fromHallLocal(hall, 0, 0.2);
  return {
    id: `interior-${hall.id}`, kind: hall.interactKind || 'toybox', hallId: hall.id,
    label: hall.interactLabel || `Meja ${hall.name}`, x: tblWorld.x, z: tblWorld.z, y: floorH + 0.16, radius: 4.4,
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
  const railOffset = br.halfW + 0.16;
  const maxH = Math.max(yA, yB) + br.arch + 1.6;
  const railMinY = Math.min(yA, yB) - 0.25;
  const px = -dz / len; const pz = dx / len;
  for (const side of [-1, 1]) {
    colliders.addBox((br.x1 + br.x2) * 0.5 + px * side * railOffset, (br.z1 + br.z2) * 0.5 + pz * side * railOffset, len * 0.48, 0.18, -ry, maxH, railMinY);
    const pilingOff = side * (br.halfW - 0.12) * 0.92;
    for (const pt of [0.2, 0.42, 0.58, 0.8]) {
      colliders.addCircle(br.x1 + dx * pt + px * pilingOff, br.z1 + dz * pt + pz * pilingOff, 0.28, archY(pt) + 0.1);
    }
  }
}

const VILLAGE_BANNER_SPOTS = [
  ['banner-red.glb', 12.5, -12.5, Math.PI / 4], ['banner-green.glb', -12.5, -12.5, -Math.PI / 4],
  ['banner-red.glb', 12.5, 12.5, -Math.PI / 4], ['banner-green.glb', -14.8, 12.2, Math.PI / 4],
  ['banner-red.glb', 9.0, -48.0, 0], ['banner-green.glb', -9.0, -48.0, 0],
  ['banner-red.glb', 48.0, -8.5, Math.PI / 2], ['banner-green.glb', 48.0, 8.5, Math.PI / 2],
  ['banner-red.glb', -48.0, -8.5, Math.PI / 2], ['banner-green.glb', -48.0, 8.5, Math.PI / 2],
];
const VILLAGE_MARKET_PROPS = [
  ['cart-high.glb', -70.5, -13, -0.25, 1.9, 1.1, 0.8], ['cart.glb', -82, 24, 0.35, 1.65, 1.0, 0.75],
  ['cart-high.glb', -14, 118, -0.3, 1.9, 1.1, 0.8], ['crate.glb', -78, 25, 0.3, 1.1, 0.6, 0.6],
  ['barrel.glb', -81, 21, 0, 1.05, 0.5, 0.5], ['crate.glb', 14, 118, -0.3, 1.1, 0.6, 0.6],
  ['barrel.glb', 17, 121, 0, 1.05, 0.5, 0.5],
];
let cachedAvenueTreeSlots = null;
function generateAvenueTreeSlots() {
  if (cachedAvenueTreeSlots) return cachedAvenueTreeSlots;
  const slots = [];
  const fixedClear = [
    [0, 0, 21.0], [-56, -10, 4.8], [-15, -50, 4.6], [-72, 22, 4.8], [12, 76, 3.8],
    [-94, 34, 11.4], [-116, 17, 7.6], [-108, -38, 7.6], [-32, 104, 11.0], [-27.5, 93.5, 3.0], [-36.5, 93.5, 3.0], [-20, 104, 3.6],
    [0, 52, 5.2], [52, 0, 5.2], [-146, -24, 4.8],
    [122, -16, 5.6], [38, -110, 5.2], [-126, 36, 5.2], [45, 92, 5.8],
    // District secondary buildings (Pagoda, Kuil Jing'an, Lighthouse, Pavilions, Cottages)
    [98, 26, 8.2], [34, -84, 12.2], [76, 30, 6.8], [80, -36, 7.6],
    [38, 110, 6.8], [34, 72, 8.5],
    [24, -116, 7.2], [-74, 52, 7.0],
    [-34, 74, 8.5], [-60, -22, 4.2], [18, 114, 4.2],
    // Konsep 2: 1 Pulau = 1 Negara landmarks (Indonesia, Jepang, Tiongkok, India)
    [-24, 125, 6.4], [11.5, 110, 4.6], [-32, 93.8, 3.0], [-26.8, 112.8, 3.2], [-37.2, 112.8, 3.4],
    [114, 14, 7.6], [106, 4.5, 5.2], [58.5, 11.0, 3.6], [63.5, -18.5, 5.5], [69.5, -14.0, 3.2],
    [0, -51.5, 6.2], [-22, -98, 6.8], [8, -108, 6.0], [-58, 12.5, 7.6],
  ];
  const insideHallZone = (x, z, padX, padBack, padFront) => GRAND_HALLS.some(hl => {
    const { lx, lz } = toHallLocal(hl, x, z);
    return Math.abs(lx) <= hl.width * 0.5 + padX && lz >= -hl.depth * 0.5 - padBack && lz <= hl.depth * 0.5 + padFront;
  });
  const tryPush = (file, x, z, h, idx) => {
    const y = sampleTerrainHeight(x, z);
    if (y < 1.32) return;
    if (AVENUE_SPECS.some(o => distToSegment(x, z, o.x1, o.z1, o.x2, o.z2) < o.halfW + 2.4)) return;
    if (insideHallZone(x, z, 3.6, 3.6, 6.8)) return;
    if (fixedClear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) return;
    if (LANTERN_COORDS.some(l => Math.hypot(x - l.x, z - l.z) < 3.4)) return;
    if (slots.some(s => Math.hypot(x - s.x, z - s.z) < 5.0)) return;
    const scaleVar = 0.90 + ((idx * 37) % 100) / 420;
    const minY = sampleMinGroundY(x, z, 0.95);
    slots.push({ file, x, z, y: minY - 0.28, h: h * scaleVar, ry: (idx * 2.39996) % (Math.PI * 2) });
  };
  let seedIdx = 0;
  for (const av of AVENUE_SPECS) {
    const dx = av.x2 - av.x1;
    const dz = av.z2 - av.z1;
    const len = Math.hypot(dx, dz);
    if (len < 12) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    for (let d = av.skipA; d <= len - av.skipB; d += av.step) {
      for (const side of [-1, 1]) {
        seedIdx += 1;
        tryPush(av.tree, av.x1 + ux * d + nx * av.offset * side, av.z1 + uz * d + nz * av.offset * side, av.height, seedIdx);
      }
    }
  }
  // Scenic waterfront canal-bank trees framing the outer moat rim from the central Spawn Island
  const bankAccents = [
    ['asia-rain-tree.glb', -18, -48, 8.8], ['asia-rain-tree.glb', 18, -48, 8.8],
    ['asia-sakura-tree.glb', 48, -16, 8.8], ['asia-sakura-tree.glb', 48, 16, 8.8],
    ['asia-sakura-tree.glb', 68, -28, 9.0], ['asia-sakura-tree.glb', 68, 28, 9.0],
    ['asia-coconut-palm.glb', -17, 56, 11.2], ['asia-coconut-palm.glb', 17, 48, 11.2],
    ['asia-coconut-palm.glb', -32, 92, 11.2], ['asia-coconut-palm.glb', 36, 92, 11.2],
    ['asia-mango-tree.glb', -48, -20, 8.2], ['asia-mango-tree.glb', -48, 20, 8.2],
    ['asia-bamboo-clump.glb', -24, -68, 9.0], ['asia-bamboo-clump.glb', -36, -82, 9.2],
    ['asia-bamboo-clump.glb', 28, -78, 8.8], ['asia-bamboo-clump.glb', 44, -92, 9.0],
    ['asia-rain-tree.glb', -76, -62, 8.6], ['asia-rain-tree.glb', -126, 20, 8.6],
    ['asia-sakura-tree.glb', 98, -32, 9.2], ['asia-sakura-tree.glb', 98, 32, 9.2],
    ['asia-coconut-palm.glb', -22, 128, 11.0], ['asia-coconut-palm.glb', 22, 128, 11.0],
  ];
  for (const [f, bx, bz, bh] of bankAccents) {
    seedIdx += 1;
    tryPush(f, bx, bz, bh, seedIdx);
  }
  // Lush deterministic forest groves populating outer meadows of all 4 organic islands
  const tryForest = (file, x, z, h, idx) => {
    const y = sampleTerrainHeight(x, z);
    if (y < 1.48) return false;
    if (AVENUE_SPECS.some(o => distToSegment(x, z, o.x1, o.z1, o.x2, o.z2) < o.halfW + 3.4)) return false;
    if (insideHallZone(x, z, 4.6, 4.6, 7.6)) return false;
    if (fixedClear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + 1.2)) return false;
    if (LANTERN_COORDS.some(l => Math.hypot(x - l.x, z - l.z) < 4.2)) return false;
    if (SEAT_SPOTS.some(s => Math.hypot(x - s.x, z - s.z) < 3.6)) return false;
    if (slots.some(s => Math.hypot(x - s.x, z - s.z) < 8.4)) return false;
    const scaleVar = 0.84 + ((idx * 53) % 100) / 310;
    const minY = sampleMinGroundY(x, z, 0.95);
    slots.push({ file, x, z, y: minY - 0.28, h: h * scaleVar, ry: (idx * 2.39996) % (Math.PI * 2) });
    return true;
  };
  let fSeed = 202612;
  const frand = () => { fSeed = (fSeed * 1664525 + 1013904223) >>> 0; return fSeed / 4294967296; };
  const groves = [
    { id: 'north-isle', x0: -94, x1: 72, z0: -146, z1: -50, target: 18, pick: r => (r < 0.56 ? ['asia-bamboo-clump.glb', 9.0] : ['asia-rain-tree.glb', 8.8]) },
    { id: 'east-isle', x0: 48, x1: 158, z0: -78, z1: 72, target: 20, pick: r => (r < 0.82 ? ['asia-sakura-tree.glb', 8.8] : ['asia-bamboo-clump.glb', 8.2]) },
    { id: 'south-isle', x0: -74, x1: 74, z0: 48, z1: 148, target: 18, pick: r => (r < 0.78 ? ['asia-coconut-palm.glb', 11.2] : ['asia-mango-tree.glb', 8.0]) },
    { id: 'west-isle', x0: -176, x1: -48, z0: -80, z1: 76, target: 20, pick: r => (r < 0.52 ? ['asia-mango-tree.glb', 8.2] : ['asia-rain-tree.glb', 8.8]) },
  ];
  for (const gr of groves) {
    let added = 0;
    for (let i = 0; i < 650 && added < gr.target; i++) {
      const gx = gr.x0 + frand() * (gr.x1 - gr.x0);
      const gz = gr.z0 + frand() * (gr.z1 - gr.z0);
      if (classifyOrganicIsland(gx, gz).id !== gr.id) continue;
      const [file, baseH] = gr.pick(frand());
      seedIdx += 1;
      if (tryForest(file, gx, gz, baseH, seedIdx)) added += 1;
    }
  }
  cachedAvenueTreeSlots = slots;
  return slots;
}

function buildSignpostTexture(label) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#244137';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#e5be6b';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#f8f0dc';
  ctx.font = 'bold 23px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHubSignposts(g, colliders, pbr) {
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3821, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.04, roughness: 0.88 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.32, metalness: 0.72 });
  // Place 4 crisp country signposts flanking the 4 bridge heads around the central Spawn Island
  const entries = [
    { id: 'north', label: 'Pulau Tiongkok', x: 6.4, z: -16.8 },
    { id: 'east', label: 'Pulau Jepang', x: 16.8, z: 6.4 },
    { id: 'south', label: 'Pulau Indonesia', x: -6.4, z: 16.8 },
    { id: 'west', label: 'Pulau India', x: -16.8, z: -6.4 },
  ];
  for (const s of entries) {
    const sy = sampleTerrainHeight(s.x, s.z);
    const post = new THREE.Group();
    post.name = `Signpost_${s.id}`;
    post.position.set(s.x, sy, s.z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.22, 8), postMat);
    pole.position.y = 1.11;
    pole.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), capMat);
    cap.position.y = 2.86;
    const tex = buildSignpostTexture(s.label);
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.05 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.58, 0.14), [postMat, postMat, postMat, postMat, boardMat, boardMat]);
    board.position.y = 2.50;
    board.rotation.y = Math.atan2(-s.x, -s.z);
    board.castShadow = true;
    post.add(pole, cap, board);
    g.add(post);
    colliders.addCircle(s.x, s.z, 0.34, sy + 2.9);
  }
}

function buildAvenueCurbs(g, pbr) {
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xb9af9a,
    map: pbr.stone.map,
    bumpMap: pbr.stone.bumpMap,
    bumpScale: 0.04,
    roughnessMap: pbr.stone.roughnessMap,
    roughness: 1.0,
  });
  const blockLen = 3.6;
  const curbW = 0.42;
  const curbH = 0.38;
  const blockGeo = applyWorldBoxUvs(new THREE.BoxGeometry(curbW, curbH, blockLen + 0.14), curbW, curbH, blockLen, 1.8);
  const matrices = [];
  const dummy = new THREE.Object3D();

  for (const av of AVENUE_SPECS) {
    const dx = av.x2 - av.x1;
    const dz = av.z2 - av.z1;
    const len = Math.hypot(dx, dz);
    if (len < 10) continue;
    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    const ry = Math.atan2(ux, uz);
    const steps = Math.max(1, Math.floor(len / blockLen));
    for (let i = 0; i < steps; i++) {
      const dist = (i + 0.5) * (len / steps);
      const cx = av.x1 + ux * dist;
      const cz = av.z1 + uz * dist;
      if (Math.hypot(cx, cz) < 43.0) continue;
      for (const side of [-1, 1]) {
        const px = cx + nx * (av.halfW + 0.18) * side;
        const pz = cz + nz * (av.halfW + 0.18) * side;
        const hitsOther = AVENUE_SPECS.some(other => other !== av && distToSegment(px, pz, other.x1, other.z1, other.x2, other.z2) < other.halfW + 0.72);
        if (hitsOther) continue;
        const hitsHall = GRAND_HALLS.some(hl => {
          const { lx, lz } = toHallLocal(hl, px, pz);
          return Math.abs(lx) <= hl.width * 0.5 + 1.0 && Math.abs(lz) <= hl.depth * 0.5 + 2.8;
        });
        if (hitsHall) continue;
        const hitsPlateau = (Math.abs(px + 94) <= 7.8 && Math.abs(pz - 34) <= 7.8)
          || (Math.abs(px + 108) <= 6.0 && Math.abs(pz + 40) <= 6.4);
        if (hitsPlateau) continue;
        const py = sampleTerrainHeight(px, pz);
        if (py < 1.35) continue;
        const yNext = sampleTerrainHeight(px + ux * 1.4, pz + uz * 1.4);
        const yPrev = sampleTerrainHeight(px - ux * 1.4, pz - uz * 1.4);
        dummy.position.set(px, py - 0.06, pz);
        dummy.rotation.set(0, ry, 0);
        dummy.rotateX(-Math.atan2(yNext - yPrev, 2.8));
        dummy.updateMatrix();
        matrices.push({ x: px, y: py, z: pz, m: dummy.matrix.clone() });
      }
    }
  }
  if (!matrices.length) return [];
  const curbsRoot = new THREE.Group();
  curbsRoot.name = 'Asia3D_AvenueCurbs';
  g.add(curbsRoot);
  const CELL = 64;
  const cells = new Map();
  for (const item of matrices) {
    const key = `${Math.floor(item.x / CELL)}_${Math.floor(item.z / CELL)}`;
    let list = cells.get(key);
    if (!list) { list = []; cells.set(key, list); }
    list.push(item);
  }
  const cullChunks = [];
  for (const [key, list] of cells.entries()) {
    const inst = new THREE.InstancedMesh(blockGeo, curbMat, list.length);
    inst.name = `AvenueCurbs_${key}`;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    list.forEach((it, idx) => {
      inst.setMatrixAt(idx, it.m);
      if (it.x < minX) minX = it.x; if (it.x > maxX) maxX = it.x;
      if (it.y < minY) minY = it.y; if (it.y > maxY) maxY = it.y;
      if (it.z < minZ) minZ = it.z; if (it.z > maxZ) maxZ = it.z;
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.receiveShadow = true;
    inst.castShadow = false;
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const rad = Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + 3.0;
    inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);
    curbsRoot.add(inst);
    cullChunks.push({ obj: inst, x: cx, y: cy, z: cz, radius: rad });
  }
  return cullChunks;
}

function applyCameraOcclusionDither(mat, occUniforms) {
  if (!mat || !occUniforms) return;
  const prevCompile = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'mg-tree-cam-occlude-v1';
  mat.onBeforeCompile = (shader, renderer) => {
    if (typeof prevCompile === 'function') prevCompile(shader, renderer);
    shader.uniforms.uOccCamPos = occUniforms.uOccCamPos;
    shader.uniforms.uOccPlayerPos = occUniforms.uOccPlayerPos;
    shader.uniforms.uOccEnabled = occUniforms.uOccEnabled;
    shader.vertexShader = `varying vec3 vOccWorldPos;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      `vec4 occWp = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        occWp = instanceMatrix * occWp;
      #endif
      occWp = modelMatrix * occWp;
      vOccWorldPos = occWp.xyz;
      #include <project_vertex>`,
    );
    shader.fragmentShader = `varying vec3 vOccWorldPos;
uniform vec3 uOccCamPos;
uniform vec3 uOccPlayerPos;
uniform float uOccEnabled;
${shader.fragmentShader}`.replace(
      '#include <alphatest_fragment>',
      `#include <alphatest_fragment>
      if (uOccEnabled > 0.5) {
        vec3 occSeg = uOccPlayerPos - uOccCamPos;
        float occLen = max(0.001, length(occSeg));
        vec3 occDir = occSeg / occLen;
        vec3 occRel = vOccWorldPos - uOccCamPos;
        float occProj = dot(occRel, occDir);
        if (occProj > 0.25 && occProj < occLen + 0.65) {
          vec3 occClosest = uOccCamPos + occDir * occProj;
          float occPerp = length(vOccWorldPos - occClosest);
          float occT = clamp(occProj / occLen, 0.0, 1.0);
          float occRadius = mix(2.1, 3.4, occT);
          float occKeep = smoothstep(occRadius * 0.48, occRadius * 1.12, occPerp);
          if (occKeep < 0.999) {
            float occNoise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            if (occKeep < occNoise) discard;
          }
        }
      }`,
    );
  };
  mat.needsUpdate = true;
}

const TREE_TRUNK_COLLIDERS = {
  'asia-coconut-palm.glb': { ox: -0.132, oz: 0.009, r: 0.58 },
  'asia-sakura-tree.glb': { ox: -0.048, oz: 0.048, r: 0.94 },
  'asia-rain-tree.glb': { ox: -0.048, oz: 0.048, r: 0.94 },
  'asia-mango-tree.glb': { ox: -0.001, oz: -0.01, r: 0.78 },
  'asia-bamboo-clump.glb': { ox: 0.002, oz: 0.046, r: 1.65 },
};

function buildInstancedAvenueTrees(g, colliders, propPromises, occUniforms = null) {
  const slots = generateAvenueTreeSlots();
  const byFile = new Map();
  for (const s of slots) {
    if (!byFile.has(s.file)) byFile.set(s.file, []);
    byFile.get(s.file).push(s);
  }
  const treesRoot = new THREE.Group();
  treesRoot.name = 'Asia3D_AvenueTrees';
  g.add(treesRoot);
  const dummy = new THREE.Object3D();
  const partMat = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();
  const CELL = 64;
  const treeCullChunks = [];
  const treeInstEntries = [];
  const treeCellColliders = [];

  for (const [file, list] of byFile.entries()) {
    const cellGroups = new Map();
    for (const slot of list) {
      const key = `${Math.floor(slot.x / CELL)}_${Math.floor(slot.z / CELL)}`;
      let bucket = cellGroups.get(key);
      if (!bucket) { bucket = []; cellGroups.set(key, bucket); }
      bucket.push(slot);
    }
    const spec = TREE_TRUNK_COLLIDERS[file] || { ox: 0, oz: 0, r: 0.72 };
    for (const cellList of cellGroups.values()) {
      const cols = cellList.map(s => {
        const c = Math.cos(s.ry);
        const sn = Math.sin(s.ry);
        const tx = s.x + (spec.ox * c + spec.oz * sn) * s.h;
        const tz = s.z + (-spec.ox * sn + spec.oz * c) * s.h;
        return colliders.addCircle(tx, tz, spec.r, s.y + s.h);
      });
      treeCellColliders.push(cols);
    }
    const p = spawnGlbProp(file, { targetHeight: 1.0, cast: true, receive: true })
      .then(template => {
        template.updateMatrixWorld(true);
        const inv = template.matrixWorld.clone().invert();
        const parts = [];
        template.traverse(obj => {
          if (!obj.isMesh || !obj.geometry || !obj.material) return;
          const geo = obj.geometry.clone();
          partMat.multiplyMatrices(inv, obj.matrixWorld);
          geo.applyMatrix4(partMat);
          const mat = obj.material.clone();
          const mName = (mat.name || '').toLowerCase();
          if (mName.includes('leaf') || mName.includes('sakura')) {
            mat.alphaTest = 0.42;
            mat.transparent = false;
            mat.depthWrite = true;
            mat.side = THREE.DoubleSide;
          }
          applyCameraOcclusionDither(mat, occUniforms);
          parts.push({ geo, mat });
        });
        for (const [cellKey, cellList] of cellGroups.entries()) {
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
          for (const slot of cellList) {
            if (slot.x < minX) minX = slot.x; if (slot.x > maxX) maxX = slot.x;
            if (slot.y < minY) minY = slot.y; if (slot.y + slot.h > maxY) maxY = slot.y + slot.h;
            if (slot.z < minZ) minZ = slot.z; if (slot.z > maxZ) maxZ = slot.z;
          }
          const cx = (minX + maxX) * 0.5;
          const cy = (minY + maxY) * 0.5;
          const cz = (minZ + maxZ) * 0.5;
          const rad = Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + 6.5;
          const chunkGroup = new THREE.Group();
          chunkGroup.name = `TreeChunk_${file.replace(/\.glb$/, '')}_${cellKey}`;
          for (const { geo, mat } of parts) {
            const mName = (mat.name || '').toLowerCase();
            const isTrunk = mName.includes('bark') || mName.includes('trunk') || mName.includes('wood') || mName.includes('stem');
            const inst = new THREE.InstancedMesh(geo, mat, cellList.length);
            inst.castShadow = false;
            inst.receiveShadow = true;
            cellList.forEach((slot, idx) => {
              dummy.position.set(slot.x, slot.y, slot.z);
              dummy.rotation.set(0, slot.ry, 0);
              dummy.scale.setScalar(slot.h);
              dummy.updateMatrix();
              worldMat.copy(dummy.matrix);
              inst.setMatrixAt(idx, worldMat);
            });
            inst.instanceMatrix.needsUpdate = true;
            inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);
            chunkGroup.add(inst);
            treeInstEntries.push({ inst, total: cellList.length, isTrunk });
          }
          treesRoot.add(chunkGroup);
          treeCullChunks.push({ obj: chunkGroup, x: cx, y: cy, z: cz, radius: rad });
        }
      })
      .catch(() => undefined);
    propPromises.push(p);
  }
  return {
    chunks: treeCullChunks,
    applyDetail(density = 1.0, castLeafShadows = false) {
      const rawD = Number(density);
      const ratio = Math.max(0.28, Math.min(1, Number.isFinite(rawD) ? rawD : 1));
      for (const entry of treeInstEntries) {
        entry.inst.count = Math.max(1, Math.round(entry.total * ratio));
        entry.inst.castShadow = !entry.isTrunk && Boolean(castLeafShadows);
      }
      // Keep tree colliders 1:1 with visible instance count so hidden trees never create invisible walls
      for (const cols of treeCellColliders) {
        const activeCount = Math.max(1, Math.round(cols.length * ratio));
        for (let i = 0; i < cols.length; i++) {
          if (cols[i]) cols[i].active = i < activeCount;
        }
      }
    },
  };
}
const VILLAGE_ROCKS = [
  ['rock-small.glb', 22, -62, 1.1, 0.8], ['rock-wide.glb', -22, -65.5, 1.3, 1.0],
  ['rock-small.glb', 66, 22, 1.3, 0.9], ['rock-wide.glb', -68, -42, 1.35, 1.05],
  ['rock-small.glb', 112, 18, 1.3, 0.9], ['rock-wide.glb', -142, 22, 1.4, 1.1],
  ['rock-small.glb', -24, 118, 1.25, 0.85], ['rock-wide.glb', 26, 118, 1.35, 1.05],
];
const VILLAGE_FLORA = [
  ['flowers.glb', 11.5, -6.0, 0.24], ['flowers.glb', -11.5, -6.0, 0.24], ['flowers.glb', 11.5, 6.0, 0.24],
  ['flowers.glb', -11.5, 6.0, 0.24], ['flowers.glb', 62, -14, 0.26], ['flowers.glb', -66, -18, 0.26],
  ['flowers.glb', -22, -84, 0.26], ['flowers.glb', 18, 74, 0.26],
  ['pf-white-clover.glb', 58, 18, 0.48], ['pf-common-daisy.glb', -58, 28, 0.56],
  ['pf-white-clover.glb', 82, -24, 0.48], ['pf-common-daisy.glb', -118, 16, 0.56],
  ['pf-common-daisy.glb', -26, 70, 0.55], ['pf-white-clover.glb', -41, 78, 0.50],
  ['pf-common-daisy.glb', 88, 15.5, 0.54], ['pf-white-clover.glb', -84, 24, 0.48],
  ['pf-round-bush.glb', 56, -18, 1.05], ['pf-round-bush.glb', 60, 20, 0.92],
  ['pf-round-bush.glb', -58, -14, 1.02], ['pf-round-bush.glb', -60, 20, 0.96],
  ['pf-round-bush.glb', -26, 65, 0.95], ['pf-round-bush.glb', -44, 68, 1.12],
  ['pf-round-bush.glb', -21.0, -73.0, 1.04], ['pf-round-bush.glb', 21.0, -73.0, 1.00],
  ['pf-round-bush.glb', 22, 66, 0.96], ['pf-round-bush.glb', 94, -18, 1.02],
  // Stepping stone garden path leading from South avenue to Campfire clearing (-34, 74)
  ['pf-stepping-stone.glb', -8, 70, 0.14], ['pf-stepping-stone.glb', -12.5, 70.8, 0.14],
  ['pf-stepping-stone.glb', -17, 71.8, 0.14], ['pf-stepping-stone.glb', -21.5, 72.7, 0.14],
  ['pf-stepping-stone.glb', -26, 73.5, 0.14], ['pf-stepping-stone.glb', -29.8, 74.0, 0.14],
  // Stepping stones guiding West bazaar corner, East tea garden, Jing'an Temple, Octagonal Pagoda & Lighthouse
  ['pf-stepping-stone.glb', -64, 26, 0.14], ['pf-stepping-stone.glb', -68, 22, 0.14],
  ['pf-stepping-stone.glb', -72, 18.5, 0.14], ['pf-stepping-stone.glb', -75.5, 16, 0.14],
  ['pf-stepping-stone.glb', 86, 14.5, 0.14], ['pf-stepping-stone.glb', 89.5, 18, 0.14],
  ['pf-stepping-stone.glb', 92.5, 20.8, 0.14],
  ['pf-stepping-stone.glb', 97, -14, 0.14], ['pf-stepping-stone.glb', 100.5, -20, 0.14],
  ['pf-stepping-stone.glb', 103.5, -25.5, 0.14], ['pf-stepping-stone.glb', 105.5, -28.0, 0.14],
  ['pf-stepping-stone.glb', 12, -94, 0.14], ['pf-stepping-stone.glb', 16, -101, 0.14],
  ['pf-stepping-stone.glb', 20, -108, 0.14],
  ['pf-stepping-stone.glb', 12, 106, 0.14], ['pf-stepping-stone.glb', 19, 107.5, 0.14],
  ['pf-stepping-stone.glb', 26, 108.5, 0.14], ['pf-stepping-stone.glb', 31.5, 109.2, 0.14],
];

function buildFountainWaterEffect(g, centerY, pbr) {
  const fGroup = new THREE.Group();
  fGroup.name = 'GlowPool_FountainShowcase';
  g.add(fGroup);

  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xc2f6ff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Soft mist glow hovering at the apex of Polyfork's Tiered Circular Civic Plaza Fountain
  const plumeHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: pbr?.lanternGlow || null,
    color: 0xe6fcff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  plumeHalo.position.set(0, centerY + 3.65, 0);
  plumeHalo.scale.set(1.85, 1.85, 1);
  fGroup.add(plumeHalo);

  // Subtle concentric ripple rings skimming inside the wide stone fountain basin
  const ripples = [];
  for (let i = 0; i < 3; i++) {
    const rm = rippleMat.clone();
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.76, 28), rm);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, centerY + 0.78, 0);
    fGroup.add(ring);
    ripples.push({ mesh: ring, mat: rm, phase: i / 3 });
  }

  // Sparkling high-arc droplet spray dancing over the tiered water jets
  const dropCount = 96;
  const posArr = new Float32Array(dropCount * 3);
  const seeds = [];
  for (let i = 0; i < dropCount; i++) {
    const ang = (i / dropCount) * Math.PI * 2;
    seeds.push({ ang, phase: (i / dropCount) * 1.2, rad: 0.85 + (i % 6) * 0.34, spd: 0.78 + (i % 4) * 0.16 });
  }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  const dropMat = new THREE.PointsMaterial({
    color: 0xf4feff,
    map: pbr?.lanternGlow || null,
    size: 0.34,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    alphaTest: 0.03,
  });
  const drops = new THREE.Points(dropGeo, dropMat);
  drops.name = 'FountainSpray';
  fGroup.add(drops);

  const fountainEmitter = { x: 0, y: centerY + 3.4, z: 0, color: 0xbceeff, intensity: 3.4, distance: 34, decay: 1.15 };

  return {
    lightSource: fountainEmitter,
    update(elapsed, camPos = null, nightVal = 0) {
      const n = Math.max(0, Math.min(1, Number(nightVal) || 0));
      const pulse = Math.sin(elapsed * 2.8);
      fountainEmitter.intensity = 2.6 + n * 6.2 + pulse * 0.35;
      plumeHalo.position.y = centerY + 3.65 + Math.sin(elapsed * 4.2) * 0.12;
      plumeHalo.material.opacity = 0.46 + n * 0.28 + pulse * 0.08;
      for (const rp of ripples) {
        const t = (elapsed * 0.40 + rp.phase) % 1;
        rp.mesh.scale.setScalar(0.9 + t * 2.8);
        rp.mat.opacity = (1 - t) * (0.40 + n * 0.22);
      }
      const camDist = camPos ? Math.hypot(camPos.x, camPos.z) : 20;
      const fade = Math.max(0.25, Math.min(1, (camDist - 2.0) / 3.0));
      dropMat.opacity = 0.88 * fade;
      if (camDist > 75) return;
      for (let i = 0; i < dropCount; i++) {
        const s = seeds[i];
        const t = ((elapsed * s.spd) + s.phase) % 1;
        const r = s.rad * (0.25 + t * 1.02);
        const y = centerY + 2.95 + Math.sin(t * Math.PI) * 1.45 - t * 2.15;
        posArr[i * 3] = Math.cos(s.ang + elapsed * 0.35) * r;
        posArr[i * 3 + 1] = y;
        posArr[i * 3 + 2] = Math.sin(s.ang + elapsed * 0.35) * r;
      }
      dropGeo.attributes.position.needsUpdate = true;
    },
  };
}

function buildCampfireClearing(g, colliders, pbr, propPromises, glowEffects) {
  const cx = -34;
  const cz = 74;
  const cy = sampleTerrainHeight(cx, cz);
  const campGrp = new THREE.Group();
  campGrp.name = 'GlowPool_CampfireZone';
  campGrp.position.set(cx, cy, cz);
  g.add(campGrp);

  // Slightly raised compacted earth terrace so sloping meadow grass never pokes through
  const earthMat = new THREE.MeshStandardMaterial({
    color: 0x6f5a44,
    map: pbr.stone.map,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.36, 28), earthMat);
  pad.position.y = -0.06;
  pad.receiveShadow = true;
  pad.castShadow = false;
  campGrp.add(pad);

  // Center Stone-Ring Campfire (Polyfork CC BY 4.0)
  propPromises.push(
    spawnGlbProp('pf-stone-ring-campfire.glb', { targetHeight: 1.55, cast: true, receive: true })
      .then(m => {
        m.name = 'Asia3D_PF_Campfire';
        m.position.set(0, 0.11, 0);
        campGrp.add(m);
      })
      .catch(() => {})
  );
  colliders.addCircle(cx, cz, 1.35, cy + 1.6);

  // 3 Cozy Hearth Log Benches arranged cleanly around the fire facing inward (all sittable with E)
  const benchAngles = [0.35, 2.38, -1.65];
  const campfireSeats = [];
  benchAngles.forEach((ang, idx) => {
    const bx = Math.cos(ang) * 3.35;
    const bz = Math.sin(ang) * 3.35;
    const rotY = Math.atan2(-bx, -bz);
    propPromises.push(
      spawnGlbProp('pf-hearth-log-bench.glb', { targetHeight: 0.72, cast: true, receive: true })
        .then(m => {
          m.name = `Asia3D_PF_LogBench_${idx}`;
          m.position.set(bx, 0.11, bz);
          m.rotation.y = rotY;
          campGrp.add(m);
        })
        .catch(() => {})
    );
    colliders.addCircle(cx + bx, cz + bz, 0.85, cy + 0.9);
    campfireSeats.push({
      id: `seat-campfire-${idx + 1}`,
      kind: 'seat',
      campfire: true,
      fireX: cx,
      fireZ: cz,
      label: 'Bangku Api Unggun Pulau Indonesia',
      x: cx + bx,
      z: cz + bz,
      y: cy + 0.11,
      ry: rotY,
      seatOffset: 0.68,
      standX: cx + Math.cos(ang) * 4.55,
      standZ: cz + Math.sin(ang) * 4.55,
      radius: 2.9,
      group: campGrp,
    });
  });

  // Explorer Canvas Wall Tent pitched behind the campfire facing the warm hearth
  const tx = -7.2;
  const tz = -3.8;
  const tRot = Math.atan2(-tx, -tz);
  propPromises.push(
    spawnGlbProp('pf-canvas-tent.glb', { targetHeight: 3.15, cast: true, receive: false })
      .then(m => {
        m.name = 'Asia3D_PF_CampTent';
        m.position.set(tx, -0.04, tz);
        m.rotation.y = tRot;
        campGrp.add(m);
      })
      .catch(() => {})
  );
  colliders.addBox(cx + tx, cz + tz, 2.3, 1.9, tRot, cy + 3.2);

  // Warm stone lantern + firewood crate flanking the camp entrance & tent
  propPromises.push(
    spawnGlbProp('pf-stone-lantern.glb', { targetHeight: 2.0, cast: true, receive: true })
      .then(m => {
        m.name = 'Asia3D_PF_CampLantern';
        m.position.set(4.9, 0.08, -3.2);
        const core = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.28, 0.24),
          new THREE.MeshBasicMaterial({ color: 0xffd07a })
        );
        core.position.set(0, 1.32, 0);
        m.add(core);
        campGrp.add(m);
        addWarmHalo(campGrp, glowEffects, pbr.lanternGlow, 4.9, 1.4, -3.2, {
          scale: 3.1, color: 0xffb357, baseSprite: 0.72, poolRadius: 2.8, poolY: 0.14, basePool: 0.36, phase: 0.7,
        });
      })
      .catch(() => {})
  );
  propPromises.push(placeProp(g, 'crate.glb', { x: cx - 5.2, z: cz - 1.2, yOffset: 0.06, ry: 0.4, targetHeight: 0.9 }));
  colliders.addCircle(cx + 4.9, cz - 3.2, 0.48, cy + 2.1);
  colliders.addBox(cx - 5.2, cz - 1.2, 0.52, 0.52, -0.4, cy + 1.1);

  const fireEmitter = { x: cx, y: cy + 1.55, z: cz, color: 0xff8e36, intensity: 4.8, distance: 26, decay: 1.25 };
  const fireGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: pbr?.lanternGlow || null,
    color: 0xffb357,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  fireGlow.position.set(0, 1.15, 0);
  fireGlow.scale.set(2.8, 2.8, 1);
  campGrp.add(fireGlow);

  const sparkCount = 42;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkSeeds = Array.from({ length: sparkCount }, (_, i) => ({
    ang: i * 2.3999,
    phase: i / sparkCount,
    spd: 0.28 + (i % 5) * 0.08,
    rad: 0.16 + (i % 4) * 0.16,
  }));
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0xffc668,
    map: pbr?.lanternGlow || null,
    size: 0.24,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  campGrp.add(sparks);

  return {
    lightSource: fireEmitter,
    seats: campfireSeats,
    update(elapsed, nightVal = 0, camPos = null) {
      const n = Math.max(0, Math.min(1, Number(nightVal) || 0));
      const flick = Math.sin(elapsed * 9.5) * 0.45 + Math.sin(elapsed * 15.2) * 0.25;
      fireEmitter.intensity = 3.2 + n * 6.8 + flick;
      fireGlow.scale.set(2.5 + flick * 0.22, 2.5 + flick * 0.28, 1);
      fireGlow.material.opacity = 0.42 + n * 0.36;
      if (camPos && Math.hypot(camPos.x - cx, camPos.z - cz) > 80) return;
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const t = (elapsed * s.spd + s.phase) % 1;
        const r = s.rad + Math.sin(elapsed * 2.4 + s.ang) * 0.28 * t;
        sparkPos[i * 3] = Math.cos(s.ang + elapsed * 0.45) * r;
        sparkPos[i * 3 + 1] = 0.72 + t * 3.8;
        sparkPos[i * 3 + 2] = Math.sin(s.ang + elapsed * 0.45) * r;
      }
      sparkGeo.attributes.position.needsUpdate = true;
    },
  };
}

function buildNoticeBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f3e34';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#e5be6b';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 148);
  ctx.fillStyle = '#e5be6b';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KOTA KANAL NUSANTARA', 128, 38, 224);
  ctx.fillStyle = '#f8f0dc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Utara · Balai & Kincir', 128, 72);
  ctx.fillText('Timur · Sakura & Pagoda', 128, 94);
  ctx.fillText('Selatan · Candi & Dermaga', 128, 116);
  ctx.fillText('Barat · Bazar & Rempah', 128, 138);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCentralPlazaShowcase(g, colliders, pbr, windowGlowMats, propPromises, glowEffects) {
  const cy = sampleTerrainHeight(0, 0);
  const stoneDark = new THREE.MeshStandardMaterial({ color: 0x264c40, map: pbr.stone.map, bumpMap: pbr.stone.bumpMap, bumpScale: 0.02, roughness: 0.85 });
  const stoneTrim = new THREE.MeshStandardMaterial({ color: 0xa69b86, map: pbr.stone.map, bumpMap: pbr.stone.bumpMap, bumpScale: 0.04, roughness: 0.94 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b858, roughness: 0.30, metalness: 0.72 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3620, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.04, roughness: 0.86 });
  const vermMat = new THREE.MeshStandardMaterial({ color: 0xb63729, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.03, roughness: 0.58 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b7a4f, roughness: 0.86 });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffb347, emissiveIntensity: 1.35, roughness: 0.3 });
  const lanternRedMat = new THREE.MeshStandardMaterial({ color: 0xe25b41, emissive: 0xff6e3b, emissiveIntensity: 0.95, roughness: 0.42 });
  const petalCols = [0xffb7c9, 0xffe066, 0xff8c66, 0xd4b6ff];
  windowGlowMats.push(glowMat, lanternRedMat);

  const hubGrp = new THREE.Group();
  hubGrp.name = 'Plaza_Showcase';
  g.add(hubGrp);

  // 1. Compass Rose inlaid floor medallion encircling the central fountain
  const compassRing = new THREE.Mesh(new THREE.RingGeometry(2.85, 8.2, 48), stoneDark);
  compassRing.rotation.x = -Math.PI / 2;
  compassRing.position.set(0, cy + 0.042, 0);
  compassRing.receiveShadow = true;
  hubGrp.add(compassRing);
  const innerRim = new THREE.Mesh(new THREE.RingGeometry(7.9, 8.45, 48), goldMat);
  innerRim.rotation.x = -Math.PI / 2;
  innerRim.position.set(0, cy + 0.048, 0);
  hubGrp.add(innerRim);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 8.8), i === 0 ? goldMat : stoneTrim);
    arm.position.set(Math.sin(a) * 12.6, cy + 0.044, -Math.cos(a) * 12.6);
    arm.rotation.y = -a;
    arm.receiveShadow = true;
    hubGrp.add(arm);
    // Compass arrow point pointing straight toward each bridge
    const tipGeo = new THREE.ConeGeometry(0.95, 2.2, 3);
    tipGeo.rotateX(-Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, i === 0 ? goldMat : vermMat);
    tip.scale.set(1, 0.06, 1);
    tip.position.set(Math.sin(a) * 9.0, cy + 0.056, -Math.cos(a) * 9.0);
    tip.rotation.y = -a;
    hubGrp.add(tip);
  }

  // 2. Clean open compass ring: 4 Tōrō stone lanterns just outside the gold ring, compact planters & azalea hedges on the outer brick plaza
  for (const [idx, [sx, sz]] of [[-1, -1], [1, -1], [-1, 1], [1, 1]].entries()) {
    const faceAng = Math.atan2(-sx, -sz);
    const lx = sx * 6.95;
    const lz = sz * 6.95;
    propPromises.push(
      spawnGlbProp('pf-stone-lantern.glb', { targetHeight: 2.35, cast: true, receive: true })
        .then(m => {
          m.name = `Asia3D_PF_StoneLantern_${idx}`;
          m.position.set(lx, cy - 0.01, lz);
          m.rotation.y = faceAng;
          const flame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.28), glowMat);
          flame.position.set(0, 1.56, 0);
          m.add(flame);
          hubGrp.add(m);
          addWarmHalo(hubGrp, glowEffects, pbr.lanternGlow, lx, cy + 1.56, lz, {
            scale: 3.4, color: 0xffbc63, baseSprite: 0.78, poolRadius: 3.0, poolY: cy + 0.08, basePool: 0.42, phase: idx * 1.4,
          });
        })
        .catch(() => {})
    );
    colliders.addCircle(lx, lz, 0.52, cy + 2.4);
    // Leave SW Bedug Nusantara (-11, 11) corner completely clear of overlapping planters & bushes
    if (sx === -1 && sz === 1) continue;
    // Compact flower planter tucked tangentially outside the stone lanterns on brick paving (leaves jade ring 100% open)
    const px = sx * 8.95;
    const pz = sz * 8.95;
    propPromises.push(
      spawnGlbProp('pf-flower-planter.glb', { targetHeight: 0.85, cast: false, receive: true })
        .then(m => {
          m.name = `Asia3D_PF_FlowerPlanter_${idx}`;
          m.position.set(px, cy - 0.01, pz);
          m.rotation.y = faceAng;
          hubGrp.add(m);
        })
        .catch(() => {})
    );
    // Low flowering azalea hedge framing the outer quadrant rim
    const hx = sx * 11.4;
    const hz = sz * 11.4;
    propPromises.push(
      spawnGlbProp('pf-azalea-hedge.glb', { targetHeight: 1.05, cast: false, receive: true })
        .then(m => {
          m.name = `Asia3D_PF_AzaleaHedge_${idx}`;
          m.position.set(hx, cy - 0.01, hz);
          m.rotation.y = faceAng + Math.PI * 0.5;
          hubGrp.add(m);
        })
        .catch(() => {})
    );
    colliders.addCircle(px, pz, 0.95, cy + 1.0);
    colliders.addBox(hx, hz, 1.05, 0.52, -(faceAng + Math.PI * 0.5), cy + 1.15);
  }

  // 3. 4 Bridgehead Overhead Festival Lantern Arches (wide, airy, zero sightline blocking)
  for (const [ang, dist] of [[0, 19.6], [Math.PI / 2, 19.6], [Math.PI, 19.6], [-Math.PI / 2, 19.6]]) {
    const ag = new THREE.Group();
    ag.position.set(Math.sin(ang) * dist, cy, -Math.cos(ang) * dist);
    ag.rotation.y = -ang;
    for (const px of [-3.9, 3.9]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.7, 8), vermMat);
      col.position.set(px, 2.35, 0); col.castShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.62), stoneTrim);
      base.position.set(px, 0.18, 0);
      ag.add(col, base);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.34, 0.42), timberMat);
    beam.position.y = 4.68; beam.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 0.52), vermMat);
    trim.position.y = 4.92; trim.castShadow = true;
    ag.add(beam, trim);
    for (let li = -2; li <= 2; li++) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.48, 4), timberMat);
      cord.position.set(li * 1.45, 4.35, 0);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), li % 2 === 0 ? lanternRedMat : glowMat);
      bulb.scale.set(0.95, 1.18, 0.95);
      bulb.position.set(li * 1.45, 3.95, 0);
      ag.add(cord, bulb);
    }
    hubGrp.add(ag);
    const gx = Math.sin(ang) * dist;
    const gz = -Math.cos(ang) * dist;
    const nx = Math.cos(ang);
    const nz = Math.sin(ang);
    colliders.addCircle(gx + nx * 3.9, gz + nz * 3.9, 0.35, cy + 4.8);
    colliders.addCircle(gx - nx * 3.9, gz - nz * 3.9, 0.35, cy + 4.8);
  }

  // 4. 4 Lively Diagonal Plaza Corners (clear of benches, spawn, banners & signposts)
  // SW: ceremonial timber mat beneath Bedug Nusantara (-11, 11)
  const bedugMat = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 2.8), timberMat);
  bedugMat.position.set(-11, cy + 0.08, 11); bedugMat.receiveShadow = true; hubGrp.add(bedugMat);
  // NE: Festival Notice Board facing plaza center
  const boardGrp = new THREE.Group();
  boardGrp.position.set(14.2, cy, -10.8);
  boardGrp.rotation.y = Math.atan2(-14.2, 10.8);
  for (const bx of [-1.2, 1.2]) {
    const bp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.5, 6), timberMat);
    bp.position.set(bx, 1.25, 0); bp.castShadow = true; boardGrp.add(bp);
  }
  const boardTex = buildNoticeBoardTexture();
  const bFace = new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 0.14), [timberMat, timberMat, timberMat, timberMat, bFace, bFace]);
  board.position.y = 1.95; board.castShadow = true; boardGrp.add(board);
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.22, 0.85), vermMat);
  bRoof.position.y = 2.88; bRoof.castShadow = true; boardGrp.add(bRoof);
  hubGrp.add(boardGrp);
  colliders.addBox(14.2, -10.8, 1.35, 0.45, boardGrp.rotation.y, cy + 2.9);

  // NW: Cozy tea table corner beside the west plaza bench
  const teaTbl = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.68, 0.9), timberMat);
  teaTbl.position.set(-14.0, cy + 0.34, -10.2); teaTbl.castShadow = true; teaTbl.receiveShadow = true;
  hubGrp.add(teaTbl);
  propPromises.push(placeProp(g, 'cup-tea.glb', { x: -14.35, z: -10.2, y: cy + 0.68, targetHeight: 0.32 }));
  propPromises.push(placeProp(g, 'bowl-soup.glb', { x: -13.65, z: -10.2, y: cy + 0.68, targetHeight: 0.36 }));
  colliders.addBox(-14.0, -10.2, 0.8, 0.55, 0, cy + 1.0);

  // SE: Festival flower cart corner
  propPromises.push(placeProp(g, 'cart.glb', { x: 14.0, z: 9.8, y: cy, ry: -0.75, targetHeight: 1.55 }));
  propPromises.push(placeProp(g, 'flowers.glb', { x: 14.0, z: 9.8, y: cy + 0.82, targetHeight: 0.32, cast: false }));
  colliders.addBox(14.0, 9.8, 0.9, 0.75, -0.75, cy + 1.6);

  // 5. Floating lotus pads & glowing water lanterns drifting in the central canal moat
  const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7c4a, roughness: 0.72, side: THREE.DoubleSide });
  const padGeo = new THREE.CircleGeometry(0.95, 10, 0.15, Math.PI * 1.88);
  for (let i = 0; i < 4; i++) {
    const baseAng = i * (Math.PI / 2) + Math.PI / 4;
    for (let k = -1; k <= 1; k++) {
      const ang = baseAng + k * 0.24;
      const rad = 28.5 + (k === 0 ? 4.2 : 1.5);
      const wx = Math.cos(ang) * rad;
      const wz = Math.sin(ang) * rad;
      const lan = new THREE.Group();
      lan.position.set(wx, -0.02, wz);
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = ang;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.14, 6), timberMat);
      base.position.y = 0.08;
      const shade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.46), k === 0 ? glowMat : lanternRedMat);
      shade.position.y = 0.38;
      lan.add(pad, base, shade);
      hubGrp.add(lan);
    }
  }
}

function buildSouthernHarborPier(g, colliders, pbr, windowGlowMats, propPromises) {
  const pierGrp = new THREE.Group();
  pierGrp.name = 'Asia3D_HarborPier';
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xa47449,
    map: pbr.timber.map,
    bumpMap: pbr.timber.bumpMap,
    bumpScale: 0.05,
    roughnessMap: pbr.timber.roughnessMap,
    roughness: 0.88,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x563520,
    map: pbr.timber.map,
    bumpMap: pbr.timber.bumpMap,
    bumpScale: 0.06,
    roughness: 0.92,
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc8ab78, roughness: 0.94 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.65, roughness: 0.45 });
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffe4a8,
    emissive: 0xffa63a,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  windowGlowMats.push(lanternGlow);

  const zStart = 131.5;
  const zEnd = 162.5;
  const pierLen = zEnd - zStart;
  const pierMidZ = (zStart + zEnd) * 0.5;
  const halfW = 3.4;
  const deckTopY = 1.66;

  // Textured individual timber deck planks running lengthwise
  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.22, pierLen), deckMat);
  deckSlab.position.set(0, deckTopY - 0.11, pierMidZ);
  deckSlab.castShadow = true;
  deckSlab.receiveShadow = true;
  pierGrp.add(deckSlab);

  for (let z = zStart + 0.4; z <= zEnd - 0.2; z += 0.92) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.18, 0.05, 0.72), deckMat);
    slat.position.set(0, deckTopY - 0.02, z);
    slat.receiveShadow = true;
    pierGrp.add(slat);
  }

  // Heavy longitudinal curb stringers
  for (const sx of [-halfW + 0.12, halfW - 0.12]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, pierLen), darkWoodMat);
    beam.position.set(sx, deckTopY - 0.30, pierMidZ);
    beam.castShadow = true;
    pierGrp.add(beam);
  }

  // Vertical timber pilings descending firmly into the seabed (-3.2m) + rope wraps + cross-bracing
  const pilingZ = [133.5, 139.0, 144.5, 150.0, 155.5, 161.2];
  const pilingGeo = new THREE.CylinderGeometry(0.24, 0.29, 5.4, 10);
  const bollardCapGeo = new THREE.CylinderGeometry(0.29, 0.26, 0.14, 10);
  const ropeRingGeo = new THREE.TorusGeometry(0.265, 0.048, 6, 12);
  pilingZ.forEach((pz, idx) => {
    for (const sx of [-halfW + 0.15, halfW - 0.15]) {
      const postH = idx === 0 || idx === 5 ? 0.55 : 0.35;
      const post = new THREE.Mesh(pilingGeo, darkWoodMat);
      post.position.set(sx, deckTopY + postH - 2.7, pz);
      post.castShadow = true;
      pierGrp.add(post);
      const cap = new THREE.Mesh(bollardCapGeo, darkWoodMat);
      cap.position.set(sx, deckTopY + postH, pz);
      pierGrp.add(cap);
      const collar = new THREE.Mesh(ropeRingGeo, ropeMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(sx, deckTopY + postH - 0.22, pz);
      pierGrp.add(collar);
    }
    // Underwater cross-beam bracing
    const brace = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.24, 0.24), darkWoodMat);
    brace.position.set(0, 0.65, pz);
    pierGrp.add(brace);
  });

  // 4 warm harbor lantern posts lining the pier
  for (const lz of [139.0, 150.0, 161.2]) {
    for (const sx of [-halfW + 0.15, halfW - 0.15]) {
      if (lz === 150.0 && sx > 0) continue;
      if (lz === 139.0 && sx < 0) continue;
      const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.35, 8), darkWoodMat);
      lp.position.set(sx, deckTopY + 1.15, lz);
      lp.castShadow = true;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.08), darkWoodMat);
      arm.position.set(sx + (sx > 0 ? -0.26 : 0.26), deckTopY + 2.25, lz);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), lanternGlow);
      bulb.position.set(sx + (sx > 0 ? -0.44 : 0.44), deckTopY + 1.98, lz);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 4), ironMat);
      cap.position.set(bulb.position.x, deckTopY + 2.22, lz);
      cap.rotation.y = Math.PI / 4;
      pierGrp.add(lp, arm, bulb, cap);
    }
  }

  // Harbor wooden cargo davit crane + hanging lantern on East pier head
  const cranePost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.1, 8), darkWoodMat);
  cranePost.position.set(2.35, deckTopY + 2.05, 158.6);
  cranePost.castShadow = true;
  const craneArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 3.2), darkWoodMat);
  craneArm.position.set(2.35, deckTopY + 3.65, 160.1);
  craneArm.rotation.x = -0.24;
  const craneLine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.1, 6), ropeMat);
  craneLine.position.set(2.35, deckTopY + 2.85, 161.45);
  pierGrp.add(cranePost, craneArm, craneLine);

  // Stacked cargo crates & barrels cleanly along pier edges (center lane stays open!)
  const pierCargo = [
    ['crate.glb', -1.95, 156.2, 0.25, 1.05],
    ['crate.glb', -1.9, 154.9, -0.15, 0.85],
    ['barrel.glb', 2.05, 155.2, 0.4, 1.0],
    ['barrel.glb', 1.95, 146.5, 1.2, 0.95],
    ['crate.glb', -1.95, 143.0, 0.1, 0.9],
  ];
  for (const [f, cx, cz, cry, ch] of pierCargo) {
    propPromises.push(placeProp(g, f, { x: cx, z: cz, y: deckTopY - 0.01, ry: cry, targetHeight: ch }));
    colliders.addCircle(cx, cz, 0.52, deckTopY + ch + 0.15);
  }
  // Solid colliders for pier pilings, lantern posts, cargo davit crane & side railings
  for (const pz of pilingZ) {
    for (const sx of [-halfW + 0.15, halfW - 0.15]) {
      colliders.addCircle(sx, pz, 0.34, deckTopY + 2.5);
    }
  }
  colliders.addCircle(2.35, 158.6, 0.32, deckTopY + 4.1);

  // Polyfork wooden rope railings lining both pier sides
  for (const sx of [-3.12, 3.12]) {
    for (const rz of [141.5, 152.2]) {
      colliders.addBox(sx, rz, 0.28, 3.6, 0, deckTopY + 1.35);
      propPromises.push(
        spawnGlbProp('pf-pier-railing.glb', { targetHeight: 1.25, cast: true, receive: true })
          .then(m => {
            m.name = 'Asia3D_PF_PierRailing';
            m.position.set(sx, deckTopY - 0.01, rz);
            m.rotation.y = Math.PI / 2;
            pierGrp.add(m);
          })
          .catch(() => {})
      );
    }
  }

  g.add(pierGrp);
}

function placeArchipelagoToriiAndProps(g, colliders, propPromises, pbr, windowGlowMats, glowEffects) {
  buildSouthernHarborPier(g, colliders, pbr, windowGlowMats, propPromises);
  const centerY = sampleTerrainHeight(0, 0);
  const ringGeo = new THREE.RingGeometry(2.75, 19.8, 56);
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
  plazaRing.rotation.x = -Math.PI / 2; plazaRing.position.set(0, centerY + 0.03, 0); plazaRing.receiveShadow = true; g.add(plazaRing);
  const curbGeo = new THREE.TorusGeometry(19.95, 0.34, 8, 64);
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
  plazaCurb.scale.set(1, 1, 0.45);
  plazaCurb.position.set(0, centerY + 0.03, 0);
  plazaCurb.receiveShadow = true;
  plazaCurb.castShadow = true;
  g.add(plazaCurb);
  const baseFountainFx = buildFountainWaterEffect(g, centerY, pbr);
  const campfireFx = buildCampfireClearing(g, colliders, pbr, propPromises, glowEffects);
  const fountainFx = {
    lightSources: [baseFountainFx.lightSource, campfireFx.lightSource],
    campfireSeats: campfireFx.seats || [],
    update(elapsed, camPos = null, nightVal = 0) {
      baseFountainFx.update(elapsed, camPos, nightVal);
      campfireFx.update(elapsed, nightVal, camPos);
    },
  };
  propPromises.push(
    spawnGlbProp('pf-tiered-fountain.glb', { targetHeight: 3.9, cast: true, receive: true })
      .then(m => {
        m.name = 'Asia3D_PF_TieredFountain';
        m.position.set(0, centerY - 0.04, 0);
        g.add(m);
      })
      .catch(() => {})
  );
  colliders.addCircle(0, 0, 3.6, centerY + 3.9);
  buildCentralPlazaShowcase(g, colliders, pbr, windowGlowMats, propPromises, glowEffects);
  VILLAGE_BANNER_SPOTS.forEach(([f, x, z, ry], idx) => {
    const by = sampleTerrainHeight(x, z);
    const glb = f === 'banner-red.glb' ? 'pf-nobori-banner.glb' : 'pf-faction-banner.glb';
    const th = f === 'banner-red.glb' ? 4.35 : 4.45;
    propPromises.push(
      spawnGlbProp(glb, { targetHeight: th, cast: true, receive: true })
        .then(m => {
          m.name = `Asia3D_PF_Banner_${idx}`;
          m.position.set(x, by - 0.02, z);
          m.rotation.y = ry;
          g.add(m);
        })
        .catch(() => {})
    );
    colliders.addCircle(x, z, 0.55, by + th);
  });
  VILLAGE_MARKET_PROPS.forEach(([f, x, z, ry, h, hx, hz]) => { propPromises.push(placeProp(g, f, { x, z, ry, targetHeight: h })); colliders.addBox(x, z, hx, hz, ry, sampleTerrainHeight(x, z) + h); });
  // Polyfork curved vermilion Torii framing the East Sakura Bridge landing
  const toriiY = sampleTerrainHeight(52, 0);
  propPromises.push(
    spawnGlbProp('pf-torii-gate.glb', { targetHeight: 6.4, cast: true, receive: true })
      .then(m => {
        m.name = 'Asia3D_PF_ToriiGate';
        m.position.set(52, toriiY - 0.06, 0);
        m.rotation.y = Math.PI / 2;
        g.add(m);
      })
      .catch(() => {})
  );
  colliders.addCircle(52, -2.6, 0.48, toriiY + 6.4);
  colliders.addCircle(52, 2.6, 0.48, toriiY + 6.4);
  return fountainFx;
}

function placeAsia3dLandmarks(g, colliders, propPromises, pbr, windowGlowMats, glowEffects, spinningWheels = null) {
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
      if (opts.onModel) opts.onModel(m);
      g.add(m);
      if (colFn) colFn(baseY);
    } catch {
      // Optional CC BY 4.0 showcase prop skipped cleanly if unavailable
    }
  };

  // Candi Bentar gateway framing the southern bridge landing (with warm evening uplight halos)
  propPromises.push(addAsiaProp('asia-split-gate.glb', { x: 0, z: 52, yOffset: -0.08, ry: 0, targetHeight: 8.6 }, by => {
    colliders.addBox(-3.6, 52, 1.3, 1.4, 0, by + 8.6);
    colliders.addBox(3.6, 52, 1.3, 1.4, 0, by + 8.6);
    for (const [sx, ph] of [[-2.9, 0.3], [2.9, 1.4]]) {
      addWarmHalo(g, glowEffects, pbr.lanternGlow, sx, by + 2.5, 51.2, {
        scale: 4.4, color: 0xffbe64, baseSprite: 0.52, poolRadius: 4.8, poolY: by + 0.10, basePool: 0.34, phase: ph,
      });
    }
  }));

  // Pendopo Joglo Nusantara on Pulau Indonesia (South-West cultural terrace, taller airy roof + solid pillars)
  propPromises.push(addAsiaProp('asia-joglo.glb', { x: -32, z: 104, yOffset: -0.08, ry: 0, targetHeight: 10.6 }, by => {
    const outerX = [-6.35, -2.12, 2.12, 6.35];
    const outerZ = [-6.85, 6.85];
    for (const sx of outerX) {
      for (const sz of outerZ) colliders.addCircle(-32 + sx, 104 + sz, 0.34, by + 5.2);
    }
    for (const sx of [-6.35, 6.35]) {
      for (const sz of [-2.3, 2.3]) colliders.addCircle(-32 + sx, 104 + sz, 0.34, by + 5.2);
    }
    for (const sx of [-2.12, 2.12]) {
      for (const sz of [-2.3, 2.3]) colliders.addCircle(-32 + sx, 104 + sz, 0.38, by + 6.4);
    }
  }));

  // Sudut Gamelan Jawa around Pendopo Joglo is spawned interactively inside buildToyboxProps() so every instrument can be played!

  // Stupa Borobudur landmark on Pulau Indonesia South-West stone terrace
  propPromises.push(addAsiaProp('asia-borobudur-stupa.glb', { x: -24, z: 125, yOffset: -0.04, ry: 0.28, targetHeight: 5.8 }, by => {
    const pMat = new THREE.MeshStandardMaterial({ color: 0xa69f90, roughness: 0.94 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.8, 6.6), pMat);
    plinth.name = 'Asia3D_BorobudurPlinth';
    plinth.position.set(-24, by - 0.88, 125);
    plinth.receiveShadow = true;
    g.add(plinth);
    colliders.addCircle(-24, 125, 3.15, by + 5.8);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -24, by + 3.2, 125, {
      scale: 5.4, color: 0xffc470, baseSprite: 0.44, poolRadius: 6.4, poolY: by + 0.12, basePool: 0.30, phase: 0.7,
    });
  }));

  // Traditional Nusantara Delman parked beside the South Harbor avenue on Pulau Indonesia
  propPromises.push(addAsiaProp('asia-delman.glb', { x: 11.5, z: 110, yOffset: -0.03, ry: -0.35, targetHeight: 2.35 }, by => {
    colliders.addBox(11.5, 110, 1.0, 2.2, 0.35, by + 2.35);
  }));

  // Bubble tea stand on Pulau Tiongkok entrance (warm wooden festival stall)
  propPromises.push(addAsiaProp('asia-bubble-tea.glb', {
    x: -15,
    z: -50,
    yOffset: -0.04,
    ry: Math.PI * 0.15,
    targetHeight: 3.4,
    onModel(model) {
      model.traverse(child => {
        if (!child.isMesh || !child.material) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        const next = mats.map(orig => {
          const name = orig?.name || '';
          if (name === 'lavender') {
            const m = orig.clone();
            m.color.setHex(0x7c4a27);
            m.map = pbr.timber.map;
            m.bumpMap = pbr.timber.bumpMap;
            m.bumpScale = 0.03;
            m.roughness = 0.82;
            return m;
          }
          if (name === 'pink') {
            const m = orig.clone();
            m.color.setHex(0xa23724);
            m.roughness = 0.7;
            return m;
          }
          if (name === 'cap_white') {
            const m = orig.clone();
            m.color.setHex(0xf0e4cc);
            m.roughness = 0.74;
            return m;
          }
          return orig;
        });
        child.material = Array.isArray(child.material) ? next : next[0];
      });
    },
  }, by => {
    colliders.addBox(-15, -50, 1.5, 1.2, -(Math.PI * 0.15), by + 3.4);
  }));

  // Parked Nusantara becak beside the avenue on Pulau Indonesia
  propPromises.push(addAsiaProp('asia-becak.glb', { x: 12, z: 76, yOffset: -0.03, ry: -0.55, targetHeight: 1.95 }, by => {
    colliders.addBox(12, 76, 1.0, 1.3, 0.55, by + 1.95);
  }));

  // Gateway of India Monumental Arch (replaces concrete Monas spire on West Bazaar terrace)
  propPromises.push(addAsiaProp('pf-gateway-india.glb', { x: -94, z: 34, yOffset: -0.14, ry: Math.PI, targetHeight: 13.5 }, by => {
    const skirtMat = new THREE.MeshStandardMaterial({ color: 0xb7ab98, roughness: 0.92 });
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.6, 15.2), skirtMat);
    skirt.name = 'Asia3D_PF_GatewaySkirt';
    skirt.position.set(-94, by - 1.32, 34);
    skirt.receiveShadow = true;
    g.add(skirt);
    // 4 solid masonry piers leaving the grand central arch & both side arches open to walk through
    colliders.addBox(-100.62, 34, 0.78, 2.6, 0, by + 13.5);
    colliders.addBox(-97.15, 34, 1.1, 2.9, 0, by + 13.5);
    colliders.addBox(-90.85, 34, 1.1, 2.9, 0, by + 13.5);
    colliders.addBox(-87.38, 34, 0.78, 2.6, 0, by + 13.5);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -94, by + 4.8, 34, {
      scale: 7.4, color: 0xffc26b, baseSprite: 0.56, poolRadius: 11.0, poolY: by + 0.14, basePool: 0.36, phase: 0.6,
    });
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -94, by + 9.2, 34, {
      scale: 4.8, color: 0xffcf7e, baseSprite: 0.48, phase: 1.9,
    });
  }));

  // Khan el-Khalili Brass Lantern Bazaar Stall (West Spice & Lantern Quarter, open arch facing East/SE boulevard)
  propPromises.push(addAsiaProp('pf-khan-bazaar.glb', { x: -80, z: 14, yOffset: -0.05, ry: Math.PI * 0.55, targetHeight: 5.2 }, by => {
    colliders.addBox(-80, 14, 1.8, 2.8, -(Math.PI * 0.55), by + 5.2);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -78.8, by + 2.5, 14.4, {
      scale: 4.8, color: 0xffb852, baseSprite: 0.72, poolRadius: 6.2, poolY: by + 0.1, basePool: 0.46, phase: 0.5,
    });
  }));

  // Cozy Cairo Ahwa Street Cafe table sets beside Chai Kiosk & Lantern Bazaar
  propPromises.push(addAsiaProp('pf-cairo-cafe.glb', { x: -66.5, z: 37.5, yOffset: -0.02, ry: 0.45, targetHeight: 1.15 }, by => {
    colliders.addCircle(-66.5, 37.5, 0.9, by + 1.2);
  }));
  propPromises.push(addAsiaProp('pf-cairo-cafe.glb', { x: -75.5, z: 18.5, yOffset: -0.02, ry: -0.35, targetHeight: 1.15 }, by => {
    colliders.addCircle(-75.5, 18.5, 0.9, by + 1.2);
  }));

  // Harbour Lighthouse (South Harbor Island — replaces plain procedural cylinder lighthouse)
  propPromises.push(addAsiaProp('pf-harbour-lighthouse.glb', { x: 38, z: 110, yOffset: -0.18, ry: -0.65, targetHeight: 16.0 }, by => {
    colliders.addCircle(38, 110, 4.2, by + 16.0);
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0xfff5cf, emissive: 0xffc65c, emissiveIntensity: 1.8, roughness: 0.25 });
    windowGlowMats.push(beaconMat);
    const beaconCore = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), beaconMat);
    beaconCore.position.set(38, by + 12.15, 110);
    g.add(beaconCore);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 38, by + 12.15, 110, {
      scale: 8.5, color: 0xffcf73, baseSprite: 0.85, poolRadius: 10.5, poolY: by + 0.16, basePool: 0.34, phase: 0.2,
    });
  }));

  // Polyfork CC BY 4.0 landmarks replacing plain procedural placeholders
  const addPlinth = (px, pz, w, d, by) => {
    const pMat = new THREE.MeshStandardMaterial({ color: 0xb5aa96, roughness: 0.94 });
    const pl = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), pMat);
    pl.name = 'Asia3D_PF_Plinth';
    pl.position.set(px, by - 1.18, pz);
    pl.receiveShadow = true;
    g.add(pl);
  };

  // Five-Storey Pagoda (East Sakura Island) + warm ascending tier lantern glow
  propPromises.push(addAsiaProp('pf-five-storey-pagoda.glb', { x: 98, z: 26, yOffset: -0.08, ry: -0.35, targetHeight: 17.5 }, by => {
    addPlinth(98, 26, 8.8, 8.8, by);
    colliders.addBox(98, 26, 4.4, 4.4, -0.35, by + 17.5);
    [2.6, 5.1, 7.6, 10.1, 12.6].forEach((hy, ti) => {
      addWarmHalo(g, glowEffects, pbr.lanternGlow, 98, by + hy, 26, {
        scale: 5.2 - ti * 0.45, color: 0xffb357, baseSprite: 0.56, poolRadius: ti === 0 ? 7.5 : 0, poolY: by + 0.14, basePool: 0.36, phase: ti * 0.8,
      });
    });
  }));

  // Chinese Octagonal Pagoda (North Highland ridge) + warm ascending amber glow
  propPromises.push(addAsiaProp('pf-octagonal-pagoda.glb', { x: 24, z: -116, yOffset: -0.08, ry: 0.25, targetHeight: 16.0 }, by => {
    addPlinth(24, -116, 7.2, 7.2, by);
    colliders.addCircle(24, -116, 3.6, by + 16.0);
    [2.6, 5.6, 8.6, 11.4].forEach((hy, ti) => {
      addWarmHalo(g, glowEffects, pbr.lanternGlow, 24, by + hy, -116, {
        scale: 4.8 - ti * 0.4, color: 0xffc470, baseSprite: 0.54, poolRadius: ti === 0 ? 6.8 : 0, poolY: by + 0.14, basePool: 0.34, phase: ti * 1.1,
      });
    });
  }));

  // Golden Jing'an Temple complex on Pulau Tiongkok (North-East ridge beside Octagonal Pagoda)
  propPromises.push(addAsiaProp('pf-jing-an-temple.glb', { x: 34, z: -84, yOffset: -0.10, ry: -0.22, targetHeight: 13.5 }, by => {
    addPlinth(34, -84, 17.5, 17.5, by);
    colliders.addBox(34, -84, 8.6, 8.6, 0.22, by + 13.5);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 34, by + 3.4, -79, {
      scale: 6.8, color: 0xffbf5e, baseSprite: 0.58, poolRadius: 10.0, poolY: by + 0.16, basePool: 0.38, phase: 0.4,
    });
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 37, by + 8.6, -86, { scale: 5.0, color: 0xffd175, baseSprite: 0.56, phase: 1.8 });
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 34, by + 12.2, -84, { scale: 4.2, color: 0xffe08a, baseSprite: 0.48, phase: 2.5 });
  }));

  // Mumbai Paan & Chai Kiosk (Pulau India — warm pendant counter lamp)
  propPromises.push(addAsiaProp('pf-mumbai-chai-kiosk.glb', { x: -64, z: 34, yOffset: -0.04, ry: Math.PI * 0.15, targetHeight: 3.4 }, by => {
    colliders.addBox(-64, 34, 1.5, 1.2, Math.PI * 0.15, by + 3.4);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffb347, emissiveIntensity: 1.6, roughness: 0.3 });
    windowGlowMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), bulbMat);
    bulb.position.set(-63.5, by + 1.95, 34.8);
    g.add(bulb);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -63.5, by + 1.95, 34.8, {
      scale: 3.2, color: 0xffbc63, baseSprite: 0.72, poolRadius: 3.8, poolY: by + 0.08, basePool: 0.44, phase: 0.9,
    });
  }));

  // Konsep 2 · Pulau Jepang: Rumah Teh Taman, Kolam Koi Sakura & Kuil Jizo Kyoto
  propPromises.push(addAsiaProp('pf-japanese-teahouse.glb', { x: 114, z: 14, yOffset: -0.06, ry: -Math.PI * 0.62, targetHeight: 5.4 }, by => {
    addPlinth(114, 14, 7.6, 7.6, by);
    colliders.addBox(114, 14, 3.65, 3.65, Math.PI * 0.62, by + 5.4);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 112.5, by + 2.4, 12.6, {
      scale: 4.4, color: 0xffbe68, baseSprite: 0.62, poolRadius: 5.6, poolY: by + 0.12, basePool: 0.36, phase: 0.6,
    });
  }));
  propPromises.push(addAsiaProp('pf-japanese-koi-pond.glb', { x: 106, z: 4.5, yOffset: -0.02, ry: 0.35, targetHeight: 1.15 }, by => {
    colliders.addBox(106, 4.5, 2.65, 1.85, -0.35, by + 0.65);
  }));
  propPromises.push(addAsiaProp('pf-kyoto-jizo-shrine.glb', { x: 58.5, z: 11.0, yOffset: -0.03, ry: -Math.PI * 0.75, targetHeight: 2.35 }, by => {
    colliders.addBox(58.5, 11.0, 0.72, 0.68, Math.PI * 0.75, by + 2.4);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 58.5, by + 1.35, 11.0, {
      scale: 2.4, color: 0xffc068, baseSprite: 0.64, poolRadius: 2.4, poolY: by + 0.08, basePool: 0.32, phase: 1.4,
    });
  }));

  // Konsep 2 · Pulau Tiongkok: Gerbang Paifang, Paviliun Heksagonal & Jembatan Zigzag
  propPromises.push(addAsiaProp('pf-chinese-paifang.glb', { x: 0, z: -51.5, yOffset: -0.06, ry: 0, targetHeight: 8.6 }, by => {
    colliders.addCircle(-4.1, -51.5, 0.72, by + 8.6);
    colliders.addCircle(4.1, -51.5, 0.72, by + 8.6);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, 0, by + 5.6, -51.5, {
      scale: 5.0, color: 0xffb852, baseSprite: 0.56, poolRadius: 6.2, poolY: by + 0.12, basePool: 0.34, phase: 0.3,
    });
  }));
  propPromises.push(addAsiaProp('pf-chinese-pavilion.glb', { x: -22, z: -98, yOffset: -0.06, ry: 0.25, targetHeight: 6.4 }, by => {
    addPlinth(-22, -98, 6.8, 6.8, by);
    colliders.addCircle(-22, -98, 3.1, by + 6.4);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -22, by + 2.8, -98, {
      scale: 4.6, color: 0xffae4a, baseSprite: 0.60, poolRadius: 5.8, poolY: by + 0.12, basePool: 0.36, phase: 1.1,
    });
  }));
  propPromises.push(addAsiaProp('pf-chinese-zigzag-bridge.glb', { x: 8, z: -108, yOffset: 0.02, ry: 0.35, targetHeight: 2.2 }, by => {
    const pondMat = new THREE.MeshStandardMaterial({ color: 0x2a6f74, roughness: 0.18, metalness: 0.15 });
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.10, 24), pondMat);
    pond.name = 'Asia3D_PF_LotusPond';
    pond.scale.set(1.15, 1, 0.78);
    pond.rotation.y = 0.35;
    pond.position.set(8, by + 0.03, -108);
    pond.receiveShadow = true;
    g.add(pond);
    colliders.addBox(8, -108, 2.55, 1.15, -0.35, by + 2.2);
  }));

  // Konsep 2 · Pulau India: Gerbang Kerala Tradisional di tepi jalur masuk jembatan barat
  propPromises.push(addAsiaProp('asia-kerala-gatehouse.glb', { x: -58, z: 12.5, yOffset: -0.06, ry: Math.PI * 0.85, targetHeight: 8.2 }, by => {
    addPlinth(-58, 12.5, 8.6, 6.8, by);
    colliders.addBox(-58, 12.5, 4.1, 3.2, -(Math.PI * 0.85), by + 8.2);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, -57.2, by + 2.8, 10.6, {
      scale: 4.8, color: 0xffc062, baseSprite: 0.62, poolRadius: 6.0, poolY: by + 0.12, basePool: 0.36, phase: 1.6,
    });
  }));

  // Jantar Mantar Jaipur (Samrat Yantra Giant Sundial + Spinning Brass Armillary Sphere) on Pulau India
  {
    const jx = -116;
    const jz = 17;
    const jy = sampleTerrainHeight(jx, jz);
    const jmGrp = new THREE.Group();
    jmGrp.name = 'Asia3D_JantarMantarMonument';
    jmGrp.position.set(jx, jy, jz);
    jmGrp.rotation.y = Math.PI * 0.14;

    const terraMat = new THREE.MeshStandardMaterial({ color: 0xc65b3c, map: pbr.stone.map, roughness: 0.82 });
    const ochreMat = new THREE.MeshStandardMaterial({ color: 0xdca468, map: pbr.stone.map, roughness: 0.78 });
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf4ecd8, roughness: 0.48 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xe8ba52, roughness: 0.28, metalness: 0.78 });

    // Stepped Jaipur sandstone & marble terrace plinth
    const baseLow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 5.8), terraMat);
    baseLow.position.y = -0.35;
    baseLow.receiveShadow = true;
    const baseTop = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.36, 5.0), marbleMat);
    baseTop.position.y = 0.52;
    baseTop.receiveShadow = true;
    jmGrp.add(baseLow, baseTop);

    // Iconic Samrat Yantra triangular gnomon ramp rising 7.6m high
    const triShape = new THREE.Shape();
    triShape.moveTo(-2.4, 0);
    triShape.lineTo(2.2, 0);
    triShape.lineTo(-2.4, 6.8);
    triShape.closePath();
    const gnomonGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.88, bevelEnabled: false });
    gnomonGeo.translate(0, 0, -0.44);
    const gnomon = new THREE.Mesh(gnomonGeo, terraMat);
    gnomon.position.set(0, 0.7, -0.6);
    gnomon.castShadow = true;
    gnomon.receiveShadow = true;
    jmGrp.add(gnomon);

    // White marble staircase hypotenuse edge + summit chhatri cupola
    const rampEdge = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.22, 0.98), marbleMat);
    rampEdge.position.set(-0.08, 4.12, -0.6);
    rampEdge.rotation.z = -Math.atan2(6.8, 4.6);
    jmGrp.add(rampEdge);

    const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.22, 8), marbleMat);
    towerCap.position.set(-2.05, 7.55, -0.6);
    const cupolaDome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), ochreMat);
    cupolaDome.position.set(-2.05, 8.32, -0.6);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 8), brassMat);
    finial.position.set(-2.05, 9.12, -0.6);
    jmGrp.add(towerCap, cupolaDome, finial);
    for (let pi = 0; pi < 4; pi++) {
      const ang = (pi * Math.PI) / 2 + Math.PI / 4;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.78, 6), marbleMat);
      pil.position.set(-2.05 + Math.cos(ang) * 0.44, 7.98, -0.6 + Math.sin(ang) * 0.44);
      jmGrp.add(pil);
    }

    // Twin curved marble quadrant sundial arcs flanking the gnomon
    for (const side of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 8, 18, Math.PI * 0.54), marbleMat);
      arc.position.set(0.35, 2.8, -0.6 + side * 1.48);
      arc.rotation.z = Math.PI * 1.08;
      arc.castShadow = true;
      jmGrp.add(arc);
      const support = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 0.46), ochreMat);
      support.position.set(0.45, 1.38, -0.6 + side * 1.48);
      jmGrp.add(support);
    }

    // Pedestal + Slowly Rotating Golden Brass Armillary Sphere in front
    const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.7, 1.15, 10), marbleMat);
    armBase.position.set(1.9, 1.25, 1.35);
    const armPivot = new THREE.Group();
    armPivot.position.set(1.9, 2.65, 1.35);
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.06, 8, 28), brassMat);
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.055, 8, 28), brassMat);
    ringB.rotation.y = Math.PI / 2;
    const ringC = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.05, 8, 24), brassMat);
    ringC.rotation.x = Math.PI / 2.6;
    const coreSun = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffe494, emissive: 0xffb63b, emissiveIntensity: 1.2, roughness: 0.25 }),
    );
    armPivot.add(ringA, ringB, ringC, coreSun);
    jmGrp.add(armBase, armPivot);
    if (spinningWheels) spinningWheels.push({ pivot: armPivot, axis: 'y', speed: 0.45 });

    g.add(jmGrp);
    colliders.addBox(jx, jz, 3.7, 3.0, -Math.PI * 0.14, jy + 9.2);
    addWarmHalo(g, glowEffects, pbr.lanternGlow, jx + 1.6, jy + 2.7, jz + 1.4, {
      scale: 4.8, color: 0xffc468, baseSprite: 0.62, poolRadius: 6.4, poolY: jy + 0.14, basePool: 0.36, phase: 0.8,
    });
  }

  // 6 Stone Tōrō Trail Lanterns softly guiding night walks to Campfire, Pagoda & Jing'an Temple
  const trailGlowMat = new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xffb347, emissiveIntensity: 1.5, roughness: 0.3 });
  windowGlowMats.push(trailGlowMat);
  const trailSpots = [
    [-14, 72], [-24, 74],   // To Wilayah Campfire (Pulau Indonesia)
    [88, 14], [94, 21],     // To Five-Storey Pagoda (Pulau Jepang)
    [22, -74], [26, -80],   // To Kuil Jing'an (Pulau Tiongkok)
  ];
  trailSpots.forEach(([tx, tz], idx) => {
    const ty = sampleTerrainHeight(tx, tz);
    if (ty < 1.35) return;
    propPromises.push(
      spawnGlbProp('pf-stone-lantern.glb', { targetHeight: 2.15, cast: true, receive: true })
        .then(m => {
          m.name = `Asia3D_PF_TrailLantern_${idx}`;
          m.position.set(tx, ty - 0.02, tz);
          m.rotation.y = idx * 0.9;
          const core = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.24), trailGlowMat);
          core.position.set(0, 1.42, 0);
          m.add(core);
          g.add(m);
          addWarmHalo(g, glowEffects, pbr.lanternGlow, tx, ty + 1.42, tz, {
            scale: 3.0, color: 0xffb357, baseSprite: 0.72, poolRadius: 2.8, poolY: ty + 0.08, basePool: 0.38, phase: idx * 0.95,
          });
        })
        .catch(() => {})
    );
    colliders.addCircle(tx, tz, 0.48, ty + 2.2);
  });
}

function buildDistrictBuildings(g, colliders, pbr, windowGlowMats) {
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa69f90, map: pbr.stone.map, bumpMap: pbr.stone.bumpMap, bumpScale: 0.05, roughnessMap: pbr.stone.roughnessMap, roughness: 1.0 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3720, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.04, roughness: 0.86 });
  const vermMat = new THREE.MeshStandardMaterial({ color: 0xa63126, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.03, roughness: 0.62 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xece3cf, map: pbr.plaster.map, bumpMap: pbr.plaster.bumpMap, bumpScale: 0.03, roughness: 0.90 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.28, metalness: 0.78 });
  const makeRoofMat = hex => new THREE.MeshStandardMaterial({ color: hex, map: pbr.roofTile.map, bumpMap: pbr.roofTile.bumpMap, bumpScale: 0.05, roughness: 0.72 });
  const makeWinMat = () => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xfff0c8,
      map: pbr.shojiWindow.map,
      emissive: 0xffba5c,
      emissiveMap: pbr.shojiWindow.emissiveMap,
      emissiveIntensity: 0.55,
      roughness: 0.45,
    });
    windowGlowMats.push(m);
    return m;
  };
  const winMat = makeWinMat();

  const addGroundedBox = (grp, w, h, d, y, mat) => {
    const m = new THREE.Mesh(applyWorldBoxUvs(new THREE.BoxGeometry(w, h, d), w, h, d, 2.2), mat);
    m.position.y = y; m.castShadow = true; m.receiveShadow = true;
    grp.add(m);
    return m;
  };

  // 1. 3-tier Pagoda Sakura (East Island)
  const addPagoda = (x, z, roofHex) => {
    const by = sampleTerrainHeight(x, z);
    const grp = new THREE.Group(); grp.name = 'Landmark_PagodaSakura';
    grp.position.set(x, by, z);
    addGroundedBox(grp, 8.2, 2.8, 8.2, -0.9, stoneMat);
    const rMat = makeRoofMat(roofHex);
    let cy = 0.5;
    for (let t = 0; t < 3; t++) {
      const w = 6.2 - t * 1.45;
      const h = 3.0 - t * 0.35;
      addGroundedBox(grp, w, h, w, cy + h * 0.5, t % 2 === 0 ? vermMat : plasterMat);
      const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, h * 0.54, w + 0.14), winMat);
      win.position.y = cy + h * 0.52; grp.add(win);
      const win2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h * 0.54, w * 0.42), winMat);
      win2.position.y = cy + h * 0.52; grp.add(win2);
      const roofGeo = applyPyramidRoofUvs(new THREE.ConeGeometry(w * 0.96, 1.85, 4), w * 0.96, 1.85, 1, 1, 1.5);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, rMat);
      roof.position.y = cy + h + 0.65; roof.castShadow = true; roof.receiveShadow = true;
      grp.add(roof);
      cy += h + 1.05;
    }
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 2.8, 8), goldMat);
    spire.position.y = cy + 1.65; spire.castShadow = true; grp.add(spire);
    g.add(grp);
    colliders.addBox(x, z, 4.1, 4.1, 0, by + 13.5);
  };

  // 2. Harbor Lighthouse (South Island)
  const addLighthouse = (x, z) => {
    const by = sampleTerrainHeight(x, z);
    const grp = new THREE.Group(); grp.name = 'Landmark_Lighthouse';
    grp.position.set(x, by, z);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.6, 3.0, 12), stoneMat);
    plinth.position.y = -0.7; plinth.receiveShadow = true; plinth.castShadow = true; grp.add(plinth);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 3.1, 9.6, 14), plasterMat);
    body.position.y = 5.5; body.castShadow = true; body.receiveShadow = true; grp.add(body);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.66, 2.2, 14), vermMat);
    stripe.position.y = 6.2; grp.add(stripe);
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.35, 0.55, 14), timberMat);
    gallery.position.y = 10.4; grp.add(gallery);
    const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfff4cc, emissive: 0xffc65c, emissiveIntensity: 1.4, roughness: 0.25 });
    windowGlowMats.push(lanternMat);
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 2.0, 12), lanternMat);
    beacon.position.y = 11.6; grp.add(beacon);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.8, 12), vermMat);
    cap.position.y = 13.45; cap.castShadow = true; grp.add(cap);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), goldMat);
    tip.position.y = 14.5; grp.add(tip);
    g.add(grp);
    colliders.addCircle(x, z, 3.8, by + 14.5);
  };

  // 3. Open-sided Tea / Meeting Pavilion
  const addPavilion = (name, x, z, roofHex, ry = 0) => {
    const by = sampleTerrainHeight(x, z);
    const grp = new THREE.Group(); grp.name = name;
    grp.position.set(x, by, z); grp.rotation.y = ry;
    addGroundedBox(grp, 6.8, 2.4, 6.8, -0.8, stoneMat);
    addGroundedBox(grp, 6.2, 0.22, 6.2, 0.45, timberMat);
    for (const sx of [-2.4, 2.4]) {
      for (const sz of [-2.4, 2.4]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.4, 8), vermMat);
        col.position.set(sx, 2.2, sz); col.castShadow = true; grp.add(col);
      }
    }
    const rGeo = applyPyramidRoofUvs(new THREE.ConeGeometry(5.6, 2.2, 4), 5.6, 2.2, 1, 1, 1.5);
    rGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(rGeo, makeRoofMat(roofHex));
    roof.position.y = 4.85; roof.castShadow = true; roof.receiveShadow = true; grp.add(roof);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), winMat);
    lamp.position.y = 3.15; grp.add(lamp);
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), goldMat);
    fin.position.y = 6.0; grp.add(fin);
    g.add(grp);
    colliders.addBox(x, z, 3.4, 3.4, -ry, by + 6.0);
  };

  // 4. Cozy Timber-and-Plaster Cottage / Warehouse
  const addCottage = (name, x, z, w, d, h, roofHex, ry = 0) => {
    const by = sampleTerrainHeight(x, z);
    const grp = new THREE.Group(); grp.name = name;
    grp.position.set(x, by, z); grp.rotation.y = ry;
    addGroundedBox(grp, w + 1.0, 2.6, d + 1.2, -0.9, stoneMat);
    addGroundedBox(grp, w, h, d, 0.4 + h * 0.5, plasterMat);
    // Exposed timber corner posts & mid band
    for (const sx of [-w / 2, w / 2]) {
      for (const sz of [-d / 2, d / 2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, h + 0.1, 0.32), timberMat);
        post.position.set(sx, 0.4 + h * 0.5, sz); post.castShadow = true; grp.add(post);
      }
    }
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.5, h * 0.62, 0.18), timberMat);
    door.position.set(0, 0.4 + h * 0.31, d / 2 + 0.05); grp.add(door);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.18, 1.4), makeRoofMat(roofHex));
    awning.position.set(0, 0.4 + h * 0.68, d / 2 + 0.68); awning.rotation.x = 0.25; awning.castShadow = true; grp.add(awning);
    for (const sx of [-w * 0.3, w * 0.3]) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.2, 0.16), winMat);
      wf.position.set(sx, 0.4 + h * 0.55, d / 2 + 0.04); grp.add(wf);
      const wb = wf.clone(); wb.position.z = -d / 2 - 0.04; grp.add(wb);
    }
    const rScaleX = Math.max(w, d) * 0.88;
    const rGeo = applyPyramidRoofUvs(new THREE.ConeGeometry(rScaleX, 2.8, 4), rScaleX, 2.8, 1, 1, 1.6);
    rGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(rGeo, makeRoofMat(roofHex));
    roof.scale.set(w / Math.max(w, d) * 1.12, 1, d / Math.max(w, d) * 1.12);
    roof.position.y = 0.4 + h + 1.25; roof.castShadow = true; roof.receiveShadow = true; grp.add(roof);
    g.add(grp);
    colliders.addBox(x, z, w * 0.5 + 0.4, d * 0.5 + 0.5, -ry, by + h + 3.2);
  };

  // Pulau Jepang (Timur) — pure Japanese tea gazebo & tea house around Five-Storey Pagoda
  addPavilion('Landmark_GazeboTehTimur', 76, 30, 0x265445, 0.25);
  addCottage('Cottage_PondokTehUtara', 80, -36, 7.6, 5.8, 3.6, 0x7c2d37, -0.2);

  // Pulau Indonesia (Selatan) — Coastal Spice Warehouse flanking Harbor Lighthouse (Pendopo Joglo sits at -32, 104)
  addCottage('Cottage_GudangRempah', 34, 72, 8.2, 6.0, 3.6, 0x8c3f26, -0.35);

  // Pulau India (Barat) — Bazaar Pavilion & NW Jantar Mantar Garden Pavilion
  addPavilion('Landmark_PaviliunPasarBarat', -74, 52, 0x9b3b24, 0.1);
  addPavilion('Landmark_PaviliunJantarMantar', -108, -38, 0xa14a26, 0);
}

function buildDistrictDecoProps(g, colliders, propPromises) {
  const decoList = [
    // East Sakura Tea Garden: matcha stall, hedges, tea crates & overlook fences
    ['stall-red.glb', 76, -24, 0, 3.8, 1.7, 1.4],
    ['hedge.glb', 72, -10, Math.PI / 2, 1.3, 0.7, 1.8], ['hedge.glb', 72, 10, Math.PI / 2, 1.3, 0.7, 1.8],
    ['hedge.glb', 102, -14, 0, 1.3, 1.8, 0.7], ['hedge.glb', 102, 14, 0, 1.3, 1.8, 0.7],
    ['cart-high.glb', 108, -16, -0.5, 1.85, 1.0, 0.8], ['crate.glb', 81, -24, 0.2, 1.0, 0.55, 0.55],
    ['barrel.glb', 83, -22, 0, 1.0, 0.45, 0.45], ['fence.glb', 124, -10, Math.PI / 2, 1.25, 0.4, 1.7],
    ['fence.glb', 124, 10, Math.PI / 2, 1.25, 0.4, 1.7], ['banner-red.glb', 76, -12, Math.PI / 2, 2.7, 0.4, 0.4],
    ['banner-red.glb', 76, 12, Math.PI / 2, 2.7, 0.4, 0.4],
    // Pulau Tiongkok (Utara): hedges, trail supply booth, fences & barrels
    ['stall-green.glb', -24, -110, 0.35, 3.7, 1.7, 1.4],
    ['hedge.glb', -19.5, -67.5, 0, 1.3, 1.8, 0.7], ['hedge.glb', 19.5, -67.5, 0, 1.3, 1.8, 0.7],
    ['cart.glb', 20, -86, -0.4, 1.65, 1.0, 0.75], ['crate.glb', 18, -90, 0.2, 1.0, 0.55, 0.55],
    ['barrel.glb', -20, -112, 0, 1.0, 0.45, 0.45], ['crate.glb', -60.5, -92, 0.4, 1.05, 0.55, 0.55],
    ['fence.glb', -62, -116, 0.5, 1.25, 1.7, 0.4], ['fence.glb', 30, -114, -0.35, 1.25, 1.7, 0.4],
    ['banner-green.glb', 22, -96, 0.2, 2.7, 0.4, 0.4], ['banner-red.glb', -32, -88, -0.3, 2.7, 0.4, 0.4],
    // South Harbor Market: twin dockside stalls, cargo stacks, carts & railings
    ['stall-green.glb', -22, 92, 0.3, 3.75, 1.7, 1.4], ['stall-red.glb', 18, 114, -0.3, 3.75, 1.7, 1.4],
    ['crate.glb', -16, 98, 0.2, 1.1, 0.6, 0.6], ['crate.glb', -14, 96, 0.7, 0.9, 0.5, 0.5],
    ['barrel.glb', 12, 108, 0, 1.05, 0.45, 0.45], ['barrel.glb', 14, 110, 0, 0.95, 0.45, 0.45],
    ['cart.glb', -28, 78, 0.6, 1.65, 1.0, 0.75], ['cart-high.glb', 28, 78, -0.5, 1.85, 1.0, 0.8],
    ['fence.glb', -22, 128, 0.2, 1.25, 1.7, 0.4], ['fence.glb', 22, 128, -0.2, 1.25, 1.7, 0.4],
    ['hedge.glb', -14, 62, 0, 1.3, 1.8, 0.7], ['hedge.glb', 14, 62, 0, 1.3, 1.8, 0.7],
    ['banner-red.glb', -18, 68, 0, 2.7, 0.4, 0.4], ['banner-green.glb', 18, 68, 0, 2.7, 0.4, 0.4],
    // West Cultural, Bazaar & Observatory Quarter: formal courtyard hedges, spice booths & bluff fence
    ['stall-red.glb', -60, -22, 0, 3.7, 1.7, 1.4], ['stall-green.glb', -74, 38, Math.PI, 3.7, 1.7, 1.4],
    ['hedge.glb', -84, 18, 0, 1.3, 1.8, 0.7], ['hedge.glb', -106, 22, 0, 1.3, 1.8, 0.7],
    ['hedge.glb', -84, 46, 0, 1.3, 1.8, 0.7], ['hedge.glb', -106, 46, 0, 1.3, 1.8, 0.7],
    ['cart.glb', -68, -14, 0.2, 1.65, 1.0, 0.75], ['barrel.glb', -62, -16, 0, 1.0, 0.45, 0.45],
    ['crate.glb', -78, 42, 0.4, 1.05, 0.55, 0.55], ['fence.glb', -142, 12, Math.PI / 2, 1.25, 0.4, 1.7],
    ['fence.glb', -142, -12, Math.PI / 2, 1.25, 0.4, 1.7], ['banner-red.glb', -86, 20, 0, 2.7, 0.4, 0.4],
    ['banner-green.glb', -102, 20, 0, 2.7, 0.4, 0.4],
  ];
  decoList.forEach(([file, x, z, ry, h, hx, hz], idx) => {
    const y = sampleTerrainHeight(x, z);
    if (y < 1.45) return;
    if (file.startsWith('banner-')) {
      const glb = file === 'banner-red.glb' ? 'pf-nobori-banner.glb' : 'pf-faction-banner.glb';
      const th = file === 'banner-red.glb' ? 4.25 : 4.35;
      propPromises.push(
        spawnGlbProp(glb, { targetHeight: th, cast: true, receive: true })
          .then(m => {
            m.name = `Asia3D_PF_DistBanner_${idx}`;
            m.position.set(x, y - 0.02, z);
            m.rotation.y = ry;
            g.add(m);
          })
          .catch(() => {})
      );
      colliders.addCircle(x, z, 0.55, y + th);
      return;
    }
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.06, ry, targetHeight: h }));
    colliders.addBox(x, z, hx, hz, -ry, y + h);
  });
  const floraPairs = [
    ['flowers.glb', 62, -26], ['flowers.glb', 88, -32], ['flowers.glb', 92, 28], ['flowers.glb', 114, -22],
    ['flowers.glb', 24, -76], ['flowers.glb', -28, -74], ['flowers.glb', 36, -98], ['flowers.glb', -60, -108],
    ['flowers.glb', -26, 106], ['flowers.glb', 26, 106], ['flowers.glb', -38, 96], ['flowers.glb', 38, 96],
    ['flowers.glb', -82, 34], ['flowers.glb', -108, 34], ['flowers.glb', -92, -32], ['flowers.glb', -124, -18],
    ['rock-wide.glb', 116, 28], ['rock-small.glb', 102, -48], ['rock-wide.glb', 42, -108], ['rock-small.glb', -68, -112],
    ['rock-wide.glb', -42, 118], ['rock-small.glb', 44, 114], ['rock-wide.glb', -144, 28], ['rock-small.glb', -118, -56],
  ];
  floraPairs.forEach(([file, x, z], i) => {
    const ty = sampleTerrainHeight(x, z);
    if (ty < 1.4) return;
    const isRock = file.startsWith('rock');
    propPromises.push(placeProp(g, file, { x, z, yOffset: isRock ? -0.14 : -0.06, ry: i * 1.15, targetHeight: isRock ? 1.25 : 0.28, cast: isRock }));
    if (isRock) colliders.addCircle(x, z, file === 'rock-wide.glb' ? 1.05 : 0.78, ty + 1.25);
  });
}

const MTN_RING_VERT = /* glsl */`
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vFogDepth;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec4 mvPos = viewMatrix * wp;
    vFogDepth = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MTN_RING_FRAG = /* glsl */`
  uniform sampler2D uMap;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uFogColor;
  uniform float uNight;
  uniform float uHazeStrength;
  uniform float uEdgeFade;
  uniform float uTintStrength;
  uniform float uSnowGlow;
  uniform float uMirrorU;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vFogDepth;

  void main() {
    vec2 uv = vec2(uMirrorU > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y);
    vec4 tex = texture2D(uMap, uv);
    float edgeMask = smoothstep(0.0, uEdgeFade, vUv.x) * smoothstep(1.0, 1.0 - uEdgeFade, vUv.x);
    float alpha = tex.a * edgeMask;
    if (alpha < 0.04) discard;

    // Painted neutral-daylight matte texture -> live 3D sky/sun/moon grading
    vec3 baseCol = tex.rgb;
    float lum = dot(baseCol, vec3(0.299, 0.587, 0.114));
    float snowMask = smoothstep(0.50, 0.80, lum);

    // Cylindrical directional shading gives 2D artwork unmistakable 3D volume around camera
    vec2 radDir = normalize(vWorldPos.xz + vec2(0.0001));
    vec2 sunXZ = normalize(uSunDir.xz + vec2(0.0001));
    float sideLit = dot(radDir, sunXZ) * 0.5 + 0.5;
    float volShade = mix(0.76, 1.12, sideLit);

    // Cool shadows in twilight/night vs warm sunlit sky illumination
    vec3 shadowTint = mix(vec3(0.84, 0.91, 1.0), mix(uSkyZenith, vec3(0.36, 0.34, 0.54), 0.42), 0.42 + uNight * 0.35);
    vec3 sunTint = mix(uSunColor, vec3(0.76, 0.88, 1.0), uNight * 0.72);
    vec3 dayCol = baseCol * volShade * mix(1.12, 1.0, uNight);
    vec3 graded = dayCol * mix(shadowTint, sunTint * 1.24, clamp(sideLit * 0.68 + snowMask * 0.38, 0.0, 1.0));
    vec3 col = mix(dayCol, graded, uTintStrength);

    // Brighten snowy peaks with warm sunset alpenglow & silver moonlight glow
    col += uSunColor * snowMask * uSnowGlow * (0.36 * (1.0 - uNight * 0.72)) * (0.48 + 0.52 * sideLit);
    col = mix(col, mix(vec3(0.08, 0.13, 0.24), vec3(0.46, 0.62, 0.86), snowMask * 0.72 + sideLit * 0.18), uNight * 0.58);

    // Soft sea-mist wrapping lower foothills into water horizon seamlessly
    float baseMist = (1.0 - smoothstep(0.0, 0.22, vUv.y)) * (0.56 + uHazeStrength * 0.24);
    vec3 hazeCol = mix(uSkyHorizon, mix(uSkyZenith, uFogColor, 0.45), 0.22 + uNight * 0.34);
    col = mix(col, hazeCol, clamp(baseMist, 0.0, 0.88));

    // Layered aerial perspective haze pulling far parallax arcs smoothly into the sky
    col = mix(col, hazeCol, clamp(uHazeStrength, 0.0, 0.82));

    gl_FragColor = vec4(col, alpha);
  }
`;

function createCurvedMountainArcMesh({ radius, centerDeg, spanDeg, height, yBase, segs = 40 }, mat) {
  const geo = new THREE.PlaneGeometry(1, 1, segs, 4);
  const pos = geo.getAttribute('position');
  const startRad = ((centerDeg - spanDeg * 0.5) * Math.PI) / 180;
  const spanRad = (spanDeg * Math.PI) / 180;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5;
    const v = pos.getY(i) + 0.5;
    const ang = startRad + u * spanRad;
    const x = Math.sin(ang) * radius;
    const z = -Math.cos(ang) * radius;
    const y = yBase + v * height;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function buildHorizonMountainRange(scene, preset) {
  const grp = new THREE.Group();
  grp.name = 'Asia3D_HorizonMountainRange';

  const initSunDir = preset.sunDir
    ? new THREE.Vector3(preset.sunDir.x, preset.sunDir.y, preset.sunDir.z).normalize()
    : new THREE.Vector3(36, 62, 34).normalize();

  const blankTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat);
  blankTex.needsUpdate = true;

  const loader = new THREE.TextureLoader();
  const loadLayerTex = url => new Promise(resolve => {
    loader.load(
      url,
      tex => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      () => resolve(blankTex),
    );
  });

  const mats = [];
  const makeMat = (hazeStrength, edgeFade, tintStrength, snowGlow, mirrorU = 0.0) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: blankTex },
        uSunDir: { value: initSunDir.clone() },
        uSunColor: { value: new THREE.Color(preset.sun) },
        uSkyHorizon: { value: new THREE.Color(preset.horizon) },
        uSkyZenith: { value: new THREE.Color(preset.zenith) },
        uFogColor: { value: new THREE.Color(preset.fog) },
        uNight: { value: preset.night || 0 },
        uHazeStrength: { value: hazeStrength },
        uEdgeFade: { value: edgeFade },
        uTintStrength: { value: tintStrength },
        uSnowGlow: { value: snowGlow },
        uMirrorU: { value: mirrorU },
      },
      vertexShader: MTN_RING_VERT,
      fragmentShader: MTN_RING_FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    mats.push(mat);
    return mat;
  };

  // Layer 3 (Far Distant Alpine 360° Misty Ring, leaving open South sea behind Phinisi)
  const alpineMats = [
    makeMat(0.46, 0.14, 0.80, 0.85, 0.0),
    makeMat(0.50, 0.16, 0.84, 0.72, 1.0),
    makeMat(0.50, 0.16, 0.84, 0.72, 0.0),
    makeMat(0.58, 0.22, 0.88, 0.55, 1.0),
    makeMat(0.58, 0.22, 0.88, 0.55, 0.0),
  ];
  const alpineSpecs = [
    { radius: 810, centerDeg: 0, spanDeg: 112, height: 218, yBase: -16, mat: alpineMats[0] },
    { radius: 815, centerDeg: 86, spanDeg: 102, height: 186, yBase: -14, mat: alpineMats[1] },
    { radius: 815, centerDeg: -86, spanDeg: 102, height: 184, yBase: -14, mat: alpineMats[2] },
    { radius: 825, centerDeg: 136, spanDeg: 64, height: 118, yBase: -12, mat: alpineMats[3] },
    { radius: 825, centerDeg: -136, spanDeg: 64, height: 118, yBase: -12, mat: alpineMats[4] },
  ];
  alpineSpecs.forEach((s, i) => {
    const m = createCurvedMountainArcMesh(s, s.mat);
    m.name = `Asia3D_MtnFar_${i}`;
    m.renderOrder = -3;
    grp.add(m);
  });

  // Layer 2 (Mid Hero Snow-Capped Stratovolcano + East/West Flanking Peaks)
  const heroMats = [
    makeMat(0.14, 0.10, 0.62, 1.25, 0.0),
    makeMat(0.24, 0.12, 0.70, 0.92, 1.0),
    makeMat(0.24, 0.12, 0.70, 0.92, 0.0),
  ];
  const heroSpecs = [
    { radius: 605, centerDeg: 4, spanDeg: 118, height: 248, yBase: -24, mat: heroMats[0] },
    { radius: 625, centerDeg: 102, spanDeg: 88, height: 150, yBase: -18, mat: heroMats[1] },
    { radius: 625, centerDeg: -100, spanDeg: 88, height: 146, yBase: -18, mat: heroMats[2] },
  ];
  heroSpecs.forEach((s, i) => {
    const m = createCurvedMountainArcMesh(s, s.mat);
    m.name = `Asia3D_MtnHero_${i}`;
    m.renderOrder = -2;
    grp.add(m);
  });

  // Layer 1 (Near Lush Tropical Coastal Hills framing East/West while leaving center North vista open)
  const coastalMats = [
    makeMat(0.10, 0.16, 0.62, 0.0, 0.0),
    makeMat(0.10, 0.16, 0.62, 0.0, 1.0),
    makeMat(0.14, 0.18, 0.66, 0.0, 1.0),
    makeMat(0.14, 0.18, 0.66, 0.0, 0.0),
  ];
  const coastalSpecs = [
    { radius: 448, centerDeg: 58, spanDeg: 68, height: 106, yBase: -14, mat: coastalMats[0] },
    { radius: 448, centerDeg: -56, spanDeg: 68, height: 104, yBase: -14, mat: coastalMats[1] },
    { radius: 465, centerDeg: 110, spanDeg: 68, height: 92, yBase: -14, mat: coastalMats[2] },
    { radius: 465, centerDeg: -110, spanDeg: 68, height: 90, yBase: -14, mat: coastalMats[3] },
  ];
  coastalSpecs.forEach((s, i) => {
    const m = createCurvedMountainArcMesh(s, s.mat);
    m.name = `Asia3D_MtnCoastal_${i}`;
    m.renderOrder = -1;
    grp.add(m);
  });

  enableReflectionLayer(grp);
  scene.add(grp);

  const ready = Promise.all([
    loadLayerTex('/landing/media/minigame/world/mtn-hero-volcano.webp'),
    loadLayerTex('/landing/media/minigame/world/mtn-coastal-hills.webp'),
    loadLayerTex('/landing/media/minigame/world/mtn-distant-alpine.webp'),
  ]).then(([heroTex, coastalTex, alpineTex]) => {
    heroMats.forEach(m => { m.uniforms.uMap.value = heroTex; });
    coastalMats.forEach(m => { m.uniforms.uMap.value = coastalTex; });
    alpineMats.forEach(m => { m.uniforms.uMap.value = alpineTex; });
    return true;
  });

  const tmpC = new THREE.Color();
  const tmpSun = new THREE.Vector3();
  function update(targetSky, blend, nightVal) {
    for (const mat of mats) {
      const u = mat.uniforms;
      u.uNight.value = nightVal;
      tmpC.setHex(targetSky.sun); u.uSunColor.value.lerp(tmpC, blend);
      tmpC.setHex(targetSky.horizon); u.uSkyHorizon.value.lerp(tmpC, blend);
      tmpC.setHex(targetSky.zenith); u.uSkyZenith.value.lerp(tmpC, blend);
      tmpC.setHex(targetSky.fog); u.uFogColor.value.lerp(tmpC, blend);
      if (targetSky.sunDir) {
        tmpSun.set(targetSky.sunDir.x, targetSky.sunDir.y, targetSky.sunDir.z).normalize();
        u.uSunDir.value.lerp(tmpSun, blend).normalize();
      }
    }
  }

  return { ready, update };
}

function populateBigVillage(parent, colliders, spinningWheels, windowGlowMats, roofGroups, hearthFlames, pbr, glowEffects, occUniforms = null) {
  const g = new THREE.Group(); g.name = 'Archipelago_Structures'; parent.add(g);
  const propPromises = [];
  for (const br of BRIDGES) buildFestivalBridge(g, colliders, br, windowGlowMats, pbr, glowEffects);
  const hallInteractables = GRAND_HALLS.map(h => buildEnterableGrandHall(g, colliders, h, { windowGlowMats, roofGroups, hearthFlames, spinningWheels, pbr, glowEffects }));
  hallInteractables.forEach(h => { if (h.ready) propPromises.push(h.ready); });
  const fountainFx = placeArchipelagoToriiAndProps(g, colliders, propPromises, pbr, windowGlowMats, glowEffects);
  placeAsia3dLandmarks(g, colliders, propPromises, pbr, windowGlowMats, glowEffects, spinningWheels);
  buildDistrictBuildings(g, colliders, pbr, windowGlowMats);
  buildDistrictDecoProps(g, colliders, propPromises, pbr);
  const curbChunks = buildAvenueCurbs(g, pbr);
  buildHubSignposts(g, colliders, pbr);
  const treeBundle = buildInstancedAvenueTrees(g, colliders, propPromises, occUniforms);
  VILLAGE_ROCKS.forEach(([file, x, z, h, r], i) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.14, ry: i * 0.9, targetHeight: h }));
    colliders.addCircle(x, z, r, sampleTerrainHeight(x, z) + h);
  });
  VILLAGE_FLORA.forEach(([file, x, z, h], i) => {
    propPromises.push(placeProp(g, file, { x, z, yOffset: -0.06, ry: i * 0.85, targetHeight: h, cast: false }));
    if (file === 'pf-round-bush.glb') colliders.addCircle(x, z, 0.68, sampleTerrainHeight(x, z) + h);
  });
  return { group: g, hallInteractables, fountainFx, curbChunks, treeChunks: treeBundle.chunks, applyTreeDetail: treeBundle.applyDetail, ready: Promise.allSettled(propPromises) };
}

function buildRamenStall3D(colliders, pbr, glowEffects) {
  const x = -56;
  const z = -10;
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
      return spawnGlbProp('bowl-broth.glb', { targetHeight: 0.42, cast: false }).then(m => { if (seq === dishSeq) dishStage.add(m); });
    }
    const baseFile = stepColors.length >= 2 ? 'bowl-soup.glb' : 'bowl-broth.glb';
    void spawnGlbProp(baseFile, { targetHeight: 0.46, tint: stepColors[0], tintStrength: 0.25, cast: false }).then(m => { if (seq === dishSeq) dishStage.add(m); });
    if (stepColors.length >= 2) {
      void spawnGlbProp('cup-tea.glb', { targetHeight: 0.34, cast: false }).then(m => {
        if (seq !== dishSeq) return;
        m.position.set(0.62, 0, 0.12);
        dishStage.add(m);
      });
    }
    if (stepColors.length >= 3) {
      void spawnGlbProp('egg-half.glb', { targetHeight: 0.22, cast: false }).then(m => {
        if (seq !== dishSeq) return;
        m.position.set(0.12, 0.34, 0.05);
        dishStage.add(m);
      });
      void spawnGlbProp('chopsticks.glb', { targetHeight: 0.16, cast: false }).then(m => {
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
  const x = -72;
  const z = 22;
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const p1 = spawnGlbProp('stall-green.glb', { targetHeight: 3.85 }).then(stall => group.add(stall));
  colliders.addBox(x, z, 1.8, 1.5, 0, y + 3.85);
  const p2 = spawnGlbProp('cash-register.glb', { targetHeight: 0.56, cast: false }).then(reg => {
    reg.position.set(-0.92, 1.05, 0.15);
    group.add(reg);
  });
  const p3 = spawnGlbProp('food-box.glb', { targetHeight: 0.46, cast: false }).then(box => {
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
      void spawnGlbProp('coin-gold.glb', { targetHeight: 0.22, cast: false }).then(coin => {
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
    state.setAnim('idle');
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
  const marker = createGenshinStarMarker({ radius: 0.24, haloScale: 3.4 });
  marker.position.y = 2.65; group.add(marker);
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
    faceToward: (tx, tz) => {
      const yaw = Math.atan2(tx - npc.x, tz - npc.z);
      if (Number.isFinite(yaw)) npc.group.rotation.y = yaw;
      state.setAnim('idle');
    },
    cameraPose: (playerPos = null) => {
      if (playerPos && Math.hypot(playerPos.x - npc.x, playerPos.z - npc.z) < 9.5) {
        const dx = playerPos.x - npc.x;
        const dz = playerPos.z - npc.z;
        const len = Math.hypot(dx, dz) || 1;
        const ux = dx / len;
        const uz = dz / len;
        const px = -uz;
        const pz = ux;
        const mx = (npc.x + playerPos.x) * 0.5;
        const mz = (npc.z + playerPos.z) * 0.5;
        return {
          position: new THREE.Vector3(mx + px * 4.5, npc.y + 1.68, mz + pz * 4.5),
          lookAt: new THREE.Vector3(mx, npc.y + 1.18, mz),
        };
      }
      const rawFwd = Number(npc.group?.rotation?.y);
      const fwd = Number.isFinite(rawFwd) ? rawFwd : 0;
      const fx = Math.sin(fwd);
      const fz = Math.cos(fwd);
      const rx = Math.cos(fwd);
      const rz = -Math.sin(fwd);
      return {
        position: new THREE.Vector3(npc.x + fx * 3.15 + rx * 0.55, npc.y + 1.48, npc.z + fz * 3.15 + rz * 0.55),
        lookAt: new THREE.Vector3(npc.x + rx * 0.42, npc.y + 1.12, npc.z + rz * 0.42),
      };
    },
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
  const starHint = createGenshinStarMarker({ radius: 0.23, haloScale: 3.3 });
  starHint.position.y = 1.38;
  bobGroup.add(starHint);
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

function createSailclothTexture(variant = 'phinisi') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (variant === 'junk') {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#b8422b');
    g.addColorStop(0.55, '#9d3221');
    g.addColorStop(1, '#7a2518');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    // Bamboo batten ribs across sail
    ctx.fillStyle = 'rgba(42, 22, 12, 0.72)';
    for (let y = 26; y < 256; y += 30) ctx.fillRect(0, y, 256, 5);
    ctx.fillStyle = 'rgba(255, 210, 165, 0.14)';
    for (let y = 24; y < 256; y += 30) ctx.fillRect(0, y, 256, 2);
  } else {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, '#f5ebd4');
    g.addColorStop(0.55, '#ebe0c4');
    g.addColorStop(1, '#dfd0ad');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(130, 104, 72, 0.24)';
    ctx.lineWidth = 2;
    for (let y = 24; y < 256; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }
    for (let x = 32; x < 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
    }
    // Subtle crimson-gold Nusantara emblem stripe near bottom
    ctx.fillStyle = 'rgba(155, 42, 34, 0.72)';
    ctx.fillRect(0, 220, 256, 12);
    ctx.fillStyle = 'rgba(214, 164, 62, 0.72)';
    ctx.fillRect(0, 232, 256, 5);
  }
  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLoftedHullGeometry(length, halfBeam, draft, freeboard, { bowRise = 1.6, sternRise = 1.15, bowSharp = 1.8, sternPinch = 0.55 } = {}) {
  const segL = 20;
  const segV = 8;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segL; i++) {
    const u = i / segL; // 0 = stern (-Z), 1 = bow (+Z)
    const z = (u - 0.5) * length;
    const beamT = u < 0.5
      ? Math.pow(Math.sin(u * Math.PI), 0.55) * (sternPinch + (1 - sternPinch) * Math.min(1, u * 3.0))
      : Math.pow(Math.max(0, Math.cos((u - 0.5) * Math.PI)), 1 / bowSharp);
    const w = halfBeam * Math.max(0.015, beamT);
    const sheer = (u > 0.5 ? Math.pow((u - 0.5) * 2, 2.0) * bowRise : Math.pow((0.5 - u) * 2, 2.0) * sternRise);
    const keelY = -draft * (0.65 + 0.35 * Math.sin(u * Math.PI)) + (u > 0.85 ? (u - 0.85) * 4.5 : 0);
    const topY = freeboard + sheer;

    for (let j = 0; j <= segV; j++) {
      const s = (j / segV) * 2 - 1; // -1 port gunwale -> 0 keel -> +1 starboard gunwale
      const absS = Math.abs(s);
      const x = Math.sign(s) * w * Math.pow(absS, 0.72);
      const y = keelY + (topY - keelY) * Math.pow(absS, 1.55);
      positions.push(x, y, z);
      uvs.push(u * 3.0, absS);
    }
  }
  const stride = segV + 1;
  for (let i = 0; i < segL; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createBillowingQuadSail(botLen, topLen, height, gaffRise, belly, mat) {
  const geo = new THREE.PlaneGeometry(1, 1, 8, 8);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5; // 0 = luff (mast), 1 = leech (trailing)
    const v = pos.getY(i) + 0.5; // 0 = foot (bottom), 1 = head (top)
    const span = botLen + (topLen - botLen) * v;
    const z = -u * span;
    const y = v * (height + gaffRise * u);
    const bulge = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * belly;
    pos.setXYZ(i, bulge, y, z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function createBillowingTriSail(p0, p1, p2, belly, mat) {
  const seg = 6;
  const positions = [];
  const uvs = [];
  const indices = [];
  const normal = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    for (let j = 0; j <= seg - i; j++) {
      const v = j / seg;
      const w = 1 - u - v;
      const x = p0.x * w + p1.x * u + p2.x * v + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * belly * 1.4 * normal.x;
      const y = p0.y * w + p1.y * u + p2.y * v;
      const z = p0.z * w + p1.z * u + p2.z * v;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }
  const rowStart = r => {
    let idx = 0;
    for (let k = 0; k < r; k++) idx += (seg - k + 1);
    return idx;
  };
  for (let i = 0; i < seg; i++) {
    const r0 = rowStart(i);
    const r1 = rowStart(i + 1);
    for (let j = 0; j < seg - i; j++) {
      indices.push(r0 + j, r1 + j, r0 + j + 1);
      if (j < seg - i - 1) indices.push(r0 + j + 1, r1 + j, r1 + j + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function addRiggingLines(grp, pairs, color = 0x2c221b) {
  const pts = [];
  for (const [a, b] of pairs) pts.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.78 }));
  grp.add(lines);
}

function buildHeroPhinisiShip(pbr, windowGlowMats) {
  const ship = new THREE.Group();
  ship.name = 'Asia3D_HeroPhinisi';

  const teakDark = new THREE.MeshStandardMaterial({
    color: 0x4b2a19, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.05, roughness: 0.80, side: THREE.DoubleSide,
  });
  const teakDeck = new THREE.MeshStandardMaterial({
    color: 0x9c6c41, map: pbr.timber.map, bumpMap: pbr.timber.bumpMap, bumpScale: 0.04, roughness: 0.88,
  });
  const trimGold = new THREE.MeshStandardMaterial({ color: 0xdca03f, roughness: 0.34, metalness: 0.62 });
  const trimCrimson = new THREE.MeshStandardMaterial({ color: 0x8f241f, roughness: 0.68 });
  const sailTex = createSailclothTexture('phinisi');
  const sailMat = new THREE.MeshStandardMaterial({
    map: sailTex, color: 0xfff8eb, roughness: 0.86, side: THREE.DoubleSide,
  });
  const lanternGlow = new THREE.MeshStandardMaterial({
    color: 0xffebb8, emissive: 0xffaa38, emissiveIntensity: 1.5, roughness: 0.25,
  });
  windowGlowMats.push(lanternGlow);

  // Sweeping Makassar curved hull (~24m long, 5.6m beam)
  const hullGeo = createLoftedHullGeometry(24.0, 2.8, 1.35, 2.3, { bowRise: 2.15, sternRise: 1.65, bowSharp: 1.9, sternPinch: 0.56 });
  const hull = new THREE.Mesh(hullGeo, teakDark);
  hull.castShadow = true;
  hull.receiveShadow = true;
  ship.add(hull);

  // Crimson waterline band + gold sheer trim strip along sides
  for (const sx of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.28, 18.6), trimCrimson);
    stripe.position.set(sx * 2.48, 0.72, -0.8);
    ship.add(stripe);
    const goldRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 17.5), trimGold);
    goldRail.position.set(sx * 2.66, 2.28, -0.6);
    ship.add(goldRail);
  }

  // Main wooden deck + raised stern captain's quarterdeck
  const deckGeo = new THREE.CylinderGeometry(2.35, 2.35, 0.18, 14);
  deckGeo.scale(1.0, 1.0, 4.45);
  const deck = new THREE.Mesh(deckGeo, teakDeck);
  deck.position.set(0, 1.98, 0.1);
  deck.receiveShadow = true;
  ship.add(deck);

  // Carved stern captain's cabin with glowing amber windows
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.05, 5.4), teakDark);
  cabin.position.set(0, 3.05, -7.2);
  cabin.castShadow = true;
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.22, 6.0), trimCrimson);
  cabinRoof.position.set(0, 4.16, -7.2);
  const sternRail = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.55, 0.14), trimGold);
  sternRail.position.set(0, 4.5, -10.1);
  ship.add(cabin, cabinRoof, sternRail);
  for (const wx of [-1.25, 0, 1.25]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.14), lanternGlow);
    win.position.set(wx, 3.22, -9.93);
    ship.add(win);
  }
  for (const wz of [-8.4, -6.2]) {
    for (const sx of [-1.92, 1.92]) {
      const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.72), lanternGlow);
      sWin.position.set(sx, 3.22, wz);
      ship.add(sWin);
    }
  }

  // Long sweeping Phinisi bowsprit extending forward + golden finial
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.20, 7.6, 8), teakDark);
  bowsprit.rotation.x = Math.PI * 0.42;
  bowsprit.position.set(0, 4.45, 13.8);
  bowsprit.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), trimGold);
  finial.position.set(0, 5.4, 17.4);
  ship.add(bowsprit, finial);

  // Twin tall teak masts (Mainmast forward-center & Mizzen aft)
  const makeMast = (zPos, height, rBot, rTop) => {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, height, 10), teakDark);
    mast.position.set(0, 2.0 + height * 0.5, zPos);
    mast.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(rTop * 1.45, 8, 8), trimGold);
    cap.position.set(0, 2.0 + height + 0.1, zPos);
    const tree = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.42), teakDark);
    tree.position.set(0, 2.0 + height * 0.70, zPos);
    ship.add(mast, cap, tree);
  };
  makeMast(3.2, 16.5, 0.26, 0.12);   // Mainmast (top y=18.5)
  makeMast(-3.6, 13.2, 0.22, 0.10);  // Mizzenmast (top y=15.2)

  // Booms & Gaff spars
  const addSpar = (y, zStart, zEnd, r = 0.085) => {
    const len = Math.abs(zEnd - zStart);
    const spar = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, len, 8), teakDark);
    spar.rotation.x = Math.PI / 2;
    spar.position.set(0, y, (zStart + zEnd) * 0.5);
    ship.add(spar);
  };
  const addAngledGaff = (y0, z0, y1, z1, r = 0.075) => {
    const pA = new THREE.Vector3(0, y0, z0);
    const pB = new THREE.Vector3(0, y1, z1);
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const gaff = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, dir.length(), 8), teakDark);
    gaff.position.copy(pA).addScaledVector(dir, 0.5);
    gaff.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    ship.add(gaff);
  };

  addSpar(5.0, 3.0, -3.2);
  addAngledGaff(12.2, 3.0, 14.3, -2.6);
  addSpar(5.2, -3.8, -9.8);
  addAngledGaff(10.6, -3.8, 12.6, -8.8);

  // Authentic 7-sail Phinisi rig (animated gently with breeze!)
  const animatedSails = [];
  const mainSail = createBillowingQuadSail(6.1, 5.5, 7.1, 2.0, 0.78, sailMat);
  mainSail.position.set(0, 5.05, 3.0);
  ship.add(mainSail); animatedSails.push(mainSail);

  const mizzenSail = createBillowingQuadSail(5.9, 5.0, 5.4, 1.9, 0.65, sailMat);
  mizzenSail.position.set(0, 5.25, -3.8);
  ship.add(mizzenSail); animatedSails.push(mizzenSail);

  // 2 upper triangular topsails
  const mainTop = createBillowingTriSail(
    new THREE.Vector3(0, 12.4, 3.0),
    new THREE.Vector3(0, 17.6, 3.1),
    new THREE.Vector3(0, 14.3, -2.6),
    0.42, sailMat,
  );
  const mizTop = createBillowingTriSail(
    new THREE.Vector3(0, 10.8, -3.8),
    new THREE.Vector3(0, 14.8, -3.7),
    new THREE.Vector3(0, 12.6, -8.8),
    0.34, sailMat,
  );
  ship.add(mainTop, mizTop); animatedSails.push(mainTop, mizTop);

  // 3 forward triangular jib sails connecting bowsprit to mainmast
  const jib1 = createBillowingTriSail(new THREE.Vector3(0, 4.9, 12.0), new THREE.Vector3(0, 12.0, 3.3), new THREE.Vector3(0, 4.2, 8.2), 0.50, sailMat);
  const jib2 = createBillowingTriSail(new THREE.Vector3(0, 5.1, 14.8), new THREE.Vector3(0, 14.8, 3.3), new THREE.Vector3(0, 5.2, 9.6), 0.55, sailMat);
  const jib3 = createBillowingTriSail(new THREE.Vector3(0, 5.4, 17.3), new THREE.Vector3(0, 17.6, 3.3), new THREE.Vector3(0, 6.2, 11.2), 0.52, sailMat);
  ship.add(jib1, jib2, jib3); animatedSails.push(jib1, jib2, jib3);

  // Fluttering crimson-gold masthead pennants
  const pennantGeo = new THREE.PlaneGeometry(2.6, 0.42, 4, 1);
  pennantGeo.translate(-1.3, 0, 0);
  const pMain = new THREE.Mesh(pennantGeo, trimCrimson);
  pMain.position.set(0, 18.2, 3.15);
  pMain.rotation.y = Math.PI / 2;
  const pMiz = new THREE.Mesh(pennantGeo, trimGold);
  pMiz.scale.setScalar(0.8);
  pMiz.position.set(0, 14.9, -3.65);
  pMiz.rotation.y = Math.PI / 2;
  ship.add(pMain, pMiz);

  // Taut standing rigging (forestays, masthead ties, shrouds)
  addRiggingLines(ship, [
    [[0, 5.4, 17.3], [0, 17.8, 3.2]],
    [[0, 5.1, 14.8], [0, 14.9, 3.2]],
    [[0, 4.9, 12.0], [0, 12.1, 3.2]],
    [[0, 17.8, 3.2], [0, 14.6, -3.6]],
    [[0, 14.6, -3.6], [0, 4.2, -10.1]],
    [[-2.5, 2.2, 3.2], [0, 13.6, 3.2]],
    [[2.5, 2.2, 3.2], [0, 13.6, 3.2]],
    [[-2.5, 2.2, 1.4], [0, 13.6, 3.2]],
    [[2.5, 2.2, 1.4], [0, 13.6, 3.2]],
    [[-2.3, 2.2, -3.6], [0, 11.4, -3.6]],
    [[2.3, 2.2, -3.6], [0, 11.4, -3.6]],
    [[-2.1, 2.2, -5.6], [0, 11.4, -3.6]],
    [[2.1, 2.2, -5.6], [0, 11.4, -3.6]],
  ]);

  // 3 warm hanging lanterns (bow, stern port, stern starboard) for gorgeous water reflection!
  for (const [lx, ly, lz] of [[0, 4.85, 11.6], [-1.8, 4.65, -9.9], [1.8, 4.65, -9.9]]) {
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.32), lanternGlow);
    lBox.position.set(lx, ly, lz);
    ship.add(lBox);
  }

  // Subtle white waterline wake collar hugging the hull
  const wakeGeo = new THREE.RingGeometry(3.2, 4.1, 28);
  wakeGeo.scale(1.05, 3.35, 1.0);
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xe8f7fb, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
  const wake = new THREE.Mesh(wakeGeo, wakeMat);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(0, 0.14, 0.6);
  ship.add(wake);

  ship.userData.sails = animatedSails;
  ship.userData.pennants = [pMain, pMiz];
  return ship;
}

function buildPerahuJukung(hullColor, trimColor, pbr, windowGlowMats) {
  const boat = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, map: pbr.timber.map, roughness: 0.72, side: THREE.DoubleSide });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.58 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xb99d62, roughness: 0.82 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xd9bf8c, roughness: 0.92, side: THREE.DoubleSide });
  const lanternGlow = new THREE.MeshStandardMaterial({ color: 0xffe4a8, emissive: 0xffaa38, emissiveIntensity: 1.4, roughness: 0.3 });
  windowGlowMats.push(lanternGlow);

  const hullGeo = createLoftedHullGeometry(7.2, 0.72, 0.38, 0.72, { bowRise: 0.88, sternRise: 0.72, bowSharp: 2.2, sternPinch: 0.25 });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  boat.add(hull);

  // Twin curved bamboo outrigger arms (katir) + pontoons
  for (const bz of [-1.2, 1.1]) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 6), bambooMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 0.62, bz);
    boat.add(beam);
  }
  for (const sx of [-1.85, 1.85]) {
    const float = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 8), bambooMat);
    float.rotation.x = Math.PI / 2;
    float.position.set(sx, 0.14, -0.05);
    boat.add(float);
  }

  // Woven arched canopy midship (oriented strictly as an inverted-U roof arch over hull)
  const canopyGeo = new THREE.CylinderGeometry(0.76, 0.76, 2.3, 12, 1, true, 0, Math.PI);
  canopyGeo.rotateZ(Math.PI / 2);
  canopyGeo.rotateY(Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.set(0, 0.62, -0.2);
  const bowTip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 6), trimMat);
  bowTip.rotation.x = Math.PI / 2;
  bowTip.position.set(0, 1.48, 3.5);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.18), lanternGlow);
  lamp.position.set(0, 1.18, 2.9);
  boat.add(canopy, bowTip, lamp);
  return boat;
}

function buildAsianJunkShip(pbr, windowGlowMats) {
  const junk = new THREE.Group();
  junk.name = 'Asia3D_MerchantJunk';
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x3b2216, map: pbr.timber.map, roughness: 0.84, side: THREE.DoubleSide });
  const redTrim = new THREE.MeshStandardMaterial({ color: 0x9b2d22, roughness: 0.65 });
  const sailTex = createSailclothTexture('junk');
  const sailMat = new THREE.MeshStandardMaterial({ map: sailTex, roughness: 0.84, side: THREE.DoubleSide });
  const lanternGlow = new THREE.MeshStandardMaterial({ color: 0xffebb8, emissive: 0xffa63a, emissiveIntensity: 1.5, roughness: 0.25 });
  windowGlowMats.push(lanternGlow);

  const hullGeo = createLoftedHullGeometry(18.5, 2.65, 1.15, 2.15, { bowRise: 1.45, sternRise: 2.35, bowSharp: 1.5, sternPinch: 0.74 });
  junk.add(new THREE.Mesh(hullGeo, hullMat));

  const sternCabin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 4.4), hullMat);
  sternCabin.position.set(0, 3.1, -5.8);
  const cabinTrim = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.18, 4.6), redTrim);
  cabinTrim.position.set(0, 2.2, -5.8);
  // Overhanging curved pagoda-style cabin roof + warm glowing windows
  const roofGeo = new THREE.ConeGeometry(3.4, 1.3, 4);
  roofGeo.rotateY(Math.PI / 4);
  roofGeo.scale(1.02, 0.65, 1.24);
  const cabinRoof = new THREE.Mesh(roofGeo, redTrim);
  cabinRoof.position.set(0, 4.55, -5.8);
  const sternLamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.42), lanternGlow);
  sternLamp.position.set(0, 4.25, -8.35);
  junk.add(sternCabin, cabinTrim, cabinRoof, sternLamp);
  for (const wx of [-1.05, 0, 1.05]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.58, 0.14), lanternGlow);
    win.position.set(wx, 3.25, -8.02);
    junk.add(win);
  }
  for (const sx of [-1.92, 1.92]) {
    const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.72), lanternGlow);
    sWin.position.set(sx, 3.25, -5.8);
    junk.add(sWin);
  }

  // 3 classic bamboo-battened terracotta batwing sails
  const rigs = [
    { z: 4.8, h: 9.8, w: 4.8, sy: 3.1 },
    { z: -0.2, h: 13.8, w: 6.4, sy: 3.3 },
    { z: -5.4, h: 8.6, w: 4.0, sy: 4.6 },
  ];
  for (const r of rigs) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.20, r.h, 8), hullMat);
    mast.position.set(0, 2.2 + r.h * 0.5, r.z);
    const sail = createBillowingQuadSail(r.w, r.w * 0.86, r.h * 0.74, 0.45, 0.72, sailMat);
    sail.position.set(0, r.sy, r.z + r.w * 0.42);
    junk.add(mast, sail);
  }
  return junk;
}

function buildToyboxProps(colliders, pbr, windowGlowMats, glowEffects) {
  const items = [];
  const brass = new THREE.MeshStandardMaterial({ color: 0xe3a844, roughness: 0.28, metalness: 0.72 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.82 });

  // 1. Hero Sailing Galleon + Harbor Armada (Polyfork CC BY 4.0 GLB Fleet)
  const boatGrp = new THREE.Group();
  boatGrp.position.set(3.5, -0.18, 174.5);
  boatGrp.rotation.y = Math.PI * 0.44;
  const heroPhinisi = new THREE.Group();
  heroPhinisi.name = 'Asia3D_PF_HeroShip';
  boatGrp.add(heroPhinisi);

  // Polyfork CC BY 4.0 River Boat flanking Southern Harbor Pier (West side)
  const riverBoat = new THREE.Group();
  riverBoat.name = 'Asia3D_PF_RiverBoat';
  riverBoat.position.set(-14.5, -0.10, 148.5);
  riverBoat.rotation.y = 0.42;

  // Polyfork CC BY 4.0 Yakatabune lantern boat gliding in East Sakura canal
  const yakatabune = new THREE.Group();
  yakatabune.name = 'Asia3D_PF_Yakatabune';
  yakatabune.position.set(34.5, -0.10, 22.5);
  yakatabune.rotation.y = -0.78;

  // Polyfork CC BY 4.0 Painted Rowing Boat moored in West canal
  const rowboat = new THREE.Group();
  rowboat.name = 'Asia3D_PF_Rowboat';
  rowboat.position.set(-33.5, -0.10, 18.0);
  rowboat.rotation.y = 0.65;

  // Polyfork CC BY 4.0 Felucca lateen sailboat flanking Southern Harbor Pier (East side)
  const jukungE = new THREE.Group();
  jukungE.name = 'Asia3D_PF_FeluccaSouth';
  jukungE.position.set(15.2, -0.14, 152.5);
  jukungE.rotation.y = -0.52;

  // Polyfork CC BY 4.0 tall lateen sailboat anchored off Pulau Tiongkok North-East bay
  const junkShip = new THREE.Group();
  junkShip.name = 'Asia3D_PF_FeluccaNorth';
  junkShip.position.set(66.0, -0.14, -122.0);
  junkShip.rotation.y = Math.PI * 0.28;

  const fleetGroup = new THREE.Group();
  fleetGroup.name = 'Asia3D_HarborFleet';
  fleetGroup.add(riverBoat, yakatabune, rowboat, jukungE, junkShip);

  // Solid hull colliders so swimmers and players cannot clip through ships or boats
  colliders.addBox(3.5, 174.5, 3.3, 12.2, -(Math.PI * 0.44), 7.5);
  colliders.addBox(-14.5, 148.5, 2.2, 5.2, -0.42, 4.8);
  colliders.addBox(34.5, 22.5, 2.4, 5.4, 0.78, 4.6);
  colliders.addBox(-33.5, 18.0, 1.35, 2.8, -0.65, 2.4);
  colliders.addBox(15.2, 152.5, 1.7, 3.6, 0.52, 3.5);
  colliders.addBox(66.0, -122.0, 2.2, 6.2, -(Math.PI * 0.28), 6.5);

  const fleetReady = Promise.allSettled([
    spawnGlbProp('pf-pirate-galleon.glb', { targetHeight: 14.5, cast: true, receive: true }).then(m => {
      m.position.y = -0.85;
      enableReflectionLayer(m);
      heroPhinisi.add(m);
      addWarmHalo(heroPhinisi, glowEffects, pbr.lanternGlow, 0, 5.0, -9.2, { scale: 4.4, color: 0xffbc5e, baseSprite: 0.74, phase: 0.2 });
      addWarmHalo(heroPhinisi, glowEffects, pbr.lanternGlow, 0, 3.6, 7.2, { scale: 3.4, color: 0xffcc70, baseSprite: 0.62, phase: 1.5 });
    }),
    spawnGlbProp('pf-felucca.glb', { targetHeight: 6.4, cast: true, receive: true }).then(m => {
      m.position.y = -0.25;
      enableReflectionLayer(m);
      jukungE.add(m);
      addWarmHalo(jukungE, glowEffects, pbr.lanternGlow, 0, 1.25, 2.1, { scale: 2.2, color: 0xffb85c, baseSprite: 0.64, phase: 0.8 });
    }),
    spawnGlbProp('pf-felucca.glb', { targetHeight: 10.8, cast: true, receive: true }).then(m => {
      m.position.y = -0.45;
      enableReflectionLayer(m);
      junkShip.add(m);
      addWarmHalo(junkShip, glowEffects, pbr.lanternGlow, 0, 2.1, 3.4, { scale: 3.2, color: 0xffa84c, baseSprite: 0.70, phase: 1.9 });
    }),
    spawnGlbProp('pf-river-boat.glb', { targetHeight: 4.8, cast: true, receive: true }).then(m => {
      riverBoat.add(m);
      const bowLampMat = new THREE.MeshStandardMaterial({ color: 0xffebb8, emissive: 0xffb347, emissiveIntensity: 1.6, roughness: 0.25 });
      windowGlowMats.push(bowLampMat);
      const bowBulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.24), bowLampMat);
      bowBulb.position.set(0, 2.25, 3.6);
      riverBoat.add(bowBulb);
      addWarmHalo(riverBoat, glowEffects, pbr.lanternGlow, 0, 2.25, 3.6, { scale: 2.8, color: 0xffb85c, baseSprite: 0.72, phase: 0.4 });
      addWarmHalo(riverBoat, glowEffects, pbr.lanternGlow, 0, 3.15, -2.1, { scale: 3.4, color: 0xffc46b, baseSprite: 0.56, phase: 1.3 });
    }),
    spawnGlbProp('pf-yakatabune-boat.glb', { targetHeight: 4.4, cast: true, receive: true }).then(m => {
      yakatabune.add(m);
      for (const [lx, lz, ph] of [[-1.65, -2.2, 0.2], [1.65, -2.2, 0.9], [-1.65, 2.0, 1.6], [1.65, 2.0, 2.3]]) {
        addWarmHalo(yakatabune, glowEffects, pbr.lanternGlow, lx, 2.25, lz, {
          scale: 2.7, color: 0xff8d4f, baseSprite: 0.76, phase: ph,
        });
      }
      addWarmHalo(yakatabune, glowEffects, pbr.lanternGlow, 0, 1.9, 0.0, {
        scale: 4.6, color: 0xffc268, baseSprite: 0.62, phase: 0.6,
      });
    }),
    spawnGlbProp('pf-rowboat.glb', { targetHeight: 1.55, cast: true, receive: true }).then(m => rowboat.add(m)),
  ]);

  items.push({
    id: 'toy-boat', kind: 'toybox', label: 'Perahu Layar Phinisi Nusantara',
    nonInteractive: true,
    x: 0, z: 162, y: 1.5, radius: 7.5,
    group: boatGrp, animMesh: heroPhinisi, extraFleet: fleetGroup, fleetBoats: [riverBoat, yakatabune, rowboat, jukungE, junkShip],
    pulse: 0, ready: fleetReady,
  });

  // 2. Gong Nusantara (Pulau Indonesia beside Pendopo Joglo — CC BY 4.0 Asia 3D Assets)
  const gx = -20, gz = 104, gy = sampleTerrainHeight(gx, gz);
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

  // 2b. 5 Alat Musik Gamelan Jawa interaktif di sekitar Pendopo Joglo (Pulau Indonesia)
  const gamelanSpecs = [
    { id: 'toy-gambang', label: 'Gambang Jawa', file: 'asia-gambang.glb', x: -27.5, z: 93.5, ry: 0.18, targetHeight: 1.05, cw: 1.15, cd: 0.55, ch: 1.2 },
    { id: 'toy-saron', label: 'Saron Perunggu', file: 'asia-saron.glb', x: -36.5, z: 93.5, ry: -0.18, targetHeight: 0.88, cw: 0.95, cd: 0.45, ch: 1.1 },
    { id: 'toy-kendang', label: 'Kendang Jawa', file: 'asia-kendang.glb', x: -32.0, z: 93.8, ry: 0, targetHeight: 0.92, cw: 1.15, cd: 0.55, ch: 1.05 },
    { id: 'toy-bonang', label: 'Bonang Barung', file: 'asia-bonang.glb', x: -26.8, z: 112.8, ry: Math.PI - 0.18, targetHeight: 0.78, cw: 1.5, cd: 0.7, ch: 0.95 },
    { id: 'toy-kenong', label: 'Kenong Jawa', file: 'asia-kenong.glb', x: -37.2, z: 112.8, ry: Math.PI + 0.18, targetHeight: 0.80, cw: 1.85, cd: 0.7, ch: 0.95 },
  ];
  for (const gs of gamelanSpecs) {
    const iy = sampleTerrainHeight(gs.x, gs.z);
    const grp = new THREE.Group();
    grp.name = `Asia3D_${gs.id}`;
    grp.position.set(gs.x, iy - 0.02, gs.z);
    grp.rotation.y = gs.ry;
    colliders.addBox(gs.x, gs.z, gs.cw, gs.cd, -gs.ry, iy + gs.ch);
    const modelSlot = new THREE.Group();
    grp.add(modelSlot);
    const ready = spawnGlbProp(gs.file, { targetHeight: gs.targetHeight, cast: true, receive: true })
      .then(m => modelSlot.add(m))
      .catch(() => {});
    const instWave = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.82, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd175, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
    );
    instWave.rotation.x = -Math.PI / 2;
    instWave.position.y = 0.12;
    grp.add(instWave);
    items.push({ id: gs.id, kind: 'toybox', label: gs.label, x: gs.x, z: gs.z, y: iy, radius: 3.4, group: grp, animMesh: modelSlot, wave: instWave, pulse: 0, ready });
  }

  // 3. Teleskop Observasi (West district near Observatory)
  const tx = -128, tz = -22, ty = sampleTerrainHeight(tx, tz);
  const teleGrp = new THREE.Group();
  teleGrp.position.set(tx, ty, tz);
  colliders.addCircle(tx, tz, 0.45, ty + 1.8);
  const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.26, 1.3, 6), wood);
  tripod.position.y = 0.65;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.25, 10), brass);
  tube.rotation.z = 1.22;
  tube.position.y = 1.4;
  const scopeMarker = createGenshinStarMarker({ radius: 0.22, haloScale: 2.8 });
  scopeMarker.position.y = 2.35;
  teleGrp.add(tripod, tube, scopeMarker);
  items.push({ id: 'toy-telescope', kind: 'telescope', label: 'Teleskop Observasi Asia', x: tx, z: tz, y: ty, radius: 3.6, group: teleGrp, animMesh: tube, pulse: 0 });

  // 4. Kucing Kuil (Pulau Jepang — Polyfork CC BY 4.0 Sacred Temple Cat on shrine plinth)
  const cx = 69.5, cz = -14.0, cy = sampleTerrainHeight(cx, cz);
  const catGrp = new THREE.Group();
  catGrp.name = 'Asia3D_PF_TempleCat';
  catGrp.position.set(cx, cy, cz);
  catGrp.rotation.y = -0.55;
  colliders.addCircle(cx, cz, 0.75, cy + 1.65);
  const stoneBase = new THREE.MeshStandardMaterial({ color: 0x7c7b75, roughness: 0.88 });
  const catPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.28, 8), stoneBase);
  catPlinth.position.y = 0.14;
  catPlinth.castShadow = true;
  catPlinth.receiveShadow = true;
  catGrp.add(catPlinth);
  const catReady = spawnGlbProp('pf-sacred-temple-cat.glb', { targetHeight: 1.15, cast: true, receive: true })
    .then(m => {
      m.position.y = 0.27;
      catGrp.add(m);
    })
    .catch(() => {});
  items.push({ id: 'toy-cat', kind: 'toybox', label: 'Kucing Kuil Maneki-neko', x: cx, z: cz, y: cy, radius: 3.6, group: catGrp, animMesh: catGrp, pulse: 0, ready: catReady });

  // 5. Lonceng Angin (North Windmill district)
  const wx = -34, wz = -92, wy = sampleTerrainHeight(wx, wz);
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
  { x: 10.5, z: 10.5, region: 'Alun-Alun Tenggara' },
  { x: -15.6, z: 6.2, region: 'Alun-Alun Barat Daya' },
  { x: -50.0, z: -18.0, region: 'Pulau India · Pasar Rempah' },
  { x: 48.0, z: -12.0, region: 'Pulau Jepang · Gerbang Torii' },
  { x: -78.0, z: 22.0, region: 'Pulau India · Kios Suvenir' },
  { x: -102.0, z: 10.0, region: 'Pulau India · Gerbang Bazar' },
  { x: 76.0, z: -18.0, region: 'Pulau Jepang · Tanjung Sakura' },
  { x: -116.0, z: -16.0, region: 'Pulau India · Observatorium' },
  { x: -24.0, z: -78.0, region: 'Pulau Tiongkok · Bukit Bambu' },
  { x: 16.0, z: 72.0, region: 'Pulau Indonesia · Dermaga Nusantara' },
];

export const ARTIFACT_COORDS = [
  { x: 0, z: -13.0, title: 'Kompas Pelaut Nusantara' },
  { x: 64, z: 26, title: 'Kipas Lipat Ukiyo-e' },
  { x: 94, z: 32, title: 'Teko Teh Keramik Kyoto' },
  { x: -64, z: 36, title: 'Kerang Mutiara Raja Ampat' },
  { x: -94, z: -18, title: 'Canting Batik Emas' },
  { x: 16, z: 112, title: 'Astrolab Jalur Sutra' },
  { x: -16, z: 112, title: 'Sitar Miniatur Selatan' },
  { x: 106, z: -20, title: 'Pelana Kuda Stepa' },
  { x: -138, z: -22, title: 'Piring Keramik Samarkand' },
  { x: -42, z: -84, title: 'Lentera Kuningan Levant' },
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
  const gpuSnow = createGpuSnowPoints(scene, snowTex, 1350);

  let cloudsVisible = true;
  return {
    cloudMat: fgClouds.cloudMat,
    cloudFgMat: fgClouds.cloudMat,
    cloudBgMat: bgClouds.cloudMat,
    snowTex,
    setSnowAmount: gpuSnow.setSnowAmount,
    setCloudsVisible(visible) {
      cloudsVisible = Boolean(visible);
      if (fgClouds.mesh) fgClouds.mesh.visible = cloudsVisible;
      if (bgClouds.mesh) bgClouds.mesh.visible = cloudsVisible;
    },
    update(dt, elapsed, focusPos, pixelRatio = 1) {
      if (cloudsVisible) {
        fgClouds.update(dt, elapsed);
        bgClouds.update(dt, elapsed);
      }
      gpuSnow.update(elapsed, focusPos, pixelRatio);
    },
    dispose() {
      fgClouds.dispose();
      bgClouds.dispose();
    },
  };
}

function createTerrainGouacheTextures(maxAniso = 4) {
  const mkFallback = (r, g, b) => {
    const tex = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  };
  const grassMap = mkFallback(116, 174, 100);
  const soilMap = mkFallback(182, 134, 96);
  const sandMap = mkFallback(232, 215, 175);
  const grassNrm = mkFallback(128, 128, 255);
  const soilNrm = mkFallback(128, 128, 255);
  const sandNrm = mkFallback(128, 128, 255);

  const uniforms = {
    uGrassMap: { value: grassMap },
    uSoilMap: { value: soilMap },
    uSandMap: { value: sandMap },
    uGrassNrm: { value: grassNrm },
    uSoilNrm: { value: soilNrm },
    uSandNrm: { value: sandNrm },
    uHasGroundTex: { value: 0.0 },
    uTerrainNrm: { value: 1.0 },
  };
  const loaded = [];
  const loader = new THREE.TextureLoader();
  const loadOne = (url, targetUniform, isColor) => new Promise(resolve => {
    loader.load(url, tex => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = maxAniso;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      else if ('NoColorSpace' in THREE) tex.colorSpace = THREE.NoColorSpace;
      tex.needsUpdate = true;
      loaded.push(tex);
      targetUniform.value = tex;
      resolve(true);
    }, undefined, () => resolve(false));
  });

  const ready = Promise.all([
    loadOne('/landing/media/minigame/world/ground-grass.webp', uniforms.uGrassMap, true),
    loadOne('/landing/media/minigame/world/ground-soil.webp', uniforms.uSoilMap, true),
    loadOne('/landing/media/minigame/world/ground-sand.webp', uniforms.uSandMap, true),
    loadOne('/landing/media/minigame/world/ground-grass-nrm.webp', uniforms.uGrassNrm, false),
    loadOne('/landing/media/minigame/world/ground-soil-nrm.webp', uniforms.uSoilNrm, false),
    loadOne('/landing/media/minigame/world/ground-sand-nrm.webp', uniforms.uSandNrm, false),
  ]).then(results => {
    if (results.every(Boolean)) uniforms.uHasGroundTex.value = 1.0;
    return results.every(Boolean);
  });

  return {
    uniforms,
    ready,
    dispose() {
      [grassMap, soilMap, sandMap, grassNrm, soilNrm, sandNrm, ...loaded].forEach(t => t?.dispose?.());
    },
  };
}

function enhanceTerrainMaterial(mat, snowUniform, groundTex = null) {
  if (!mat || mat.userData._mgTerrainEnhanced) return;
  mat.userData._mgTerrainEnhanced = true;
  mat.roughness = 0.90;
  mat.metalness = 0.0;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uSnowCover = snowUniform;
    if (groundTex) Object.assign(shader.uniforms, groundTex.uniforms);
    else {
      const f = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
      shader.uniforms.uGrassMap = { value: f };
      shader.uniforms.uSoilMap = { value: f };
      shader.uniforms.uSandMap = { value: f };
      shader.uniforms.uGrassNrm = { value: f };
      shader.uniforms.uSoilNrm = { value: f };
      shader.uniforms.uSandNrm = { value: f };
      shader.uniforms.uHasGroundTex = { value: 0.0 };
      shader.uniforms.uTerrainNrm = { value: 1.0 };
    }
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
uniform sampler2D uGrassMap;
uniform sampler2D uSoilMap;
uniform sampler2D uSandMap;
uniform sampler2D uGrassNrm;
uniform sampler2D uSoilNrm;
uniform sampler2D uSandNrm;
uniform float uHasGroundTex;
uniform float uTerrainNrm;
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
}
vec3 mgSampleDual(sampler2D tex, vec2 xz, float scale, float blendNoise) {
  mat2 r = mat2(0.80, -0.60, 0.60, 0.80);
  vec3 a = texture2D(tex, xz * scale).rgb;
  vec3 b = texture2D(tex, (r * xz) * (scale * 0.41) + vec2(3.7, 1.9)).rgb;
  return mix(a, b, smoothstep(0.28, 0.72, blendNoise));
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec2 xz = vMgWPos.xz;
  float nMacro = mgNoise(xz * 0.085);
  float nMed = mgNoise(xz * 0.42);
  float nFine = mgNoise(xz * 2.25);
  float nMicro = mgNoise(xz * 6.5);

  // 1. Crisp hand-laid cobblestone & sandstone pavers on roads & plazas + warm dirt shoulder feather
  float warmPath = smoothstep(0.025, 0.12, diffuseColor.r - diffuseColor.g) * smoothstep(1.15, 1.55, vMgWPos.y);
  float dirtShoulder = smoothstep(0.008, 0.055, diffuseColor.r - diffuseColor.g * 0.92) * (1.0 - warmPath) * smoothstep(1.15, 1.55, vMgWPos.y);
  if (warmPath > 0.01) {
    vec2 cobUv = xz * 0.82;
    float row = floor(cobUv.y);
    cobUv.x += mod(row, 2.0) * 0.48;
    vec2 cell = floor(cobUv);
    vec2 f = fract(cobUv);
    float edge = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y));
    float stoneMask = smoothstep(0.045, 0.13, edge + (nFine - 0.5) * 0.05);
    float stoneTint = 0.88 + 0.22 * mgHash(cell);
    vec3 soilMortar = uHasGroundTex > 0.5 ? mgSampleDual(uSoilMap, xz, 0.16, nMacro) * 0.82 : diffuseColor.rgb * vec3(0.58, 0.56, 0.48);
    vec3 stoneCol = diffuseColor.rgb * stoneTint * (0.94 + 0.12 * nMicro);
    vec3 mortarCol = mix(soilMortar, vec3(0.76, 0.84, 0.92), uSnowCover * 0.58);
    vec3 paved = mix(mortarCol, stoneCol, stoneMask);
    diffuseColor.rgb = mix(diffuseColor.rgb, paved, warmPath * 0.88);
  }

  // 2. Seamless hand-painted gouache meadow grass + warm earth patches breaking flat expanses
  float lushGrass = smoothstep(0.015, 0.10, diffuseColor.g - diffuseColor.r) * smoothstep(0.82, 0.94, vMgWNorm.y);
  if (lushGrass > 0.01) {
    vec3 painted;
    if (uHasGroundTex > 0.5) {
      vec3 gTex = mgSampleDual(uGrassMap, xz, 0.135, nMacro);
      vec3 sTex = mgSampleDual(uSoilMap, xz, 0.145, nMed);
      float soilPatch = smoothstep(0.68, 0.88, mgNoise(xz * 0.13 + vec2(11.3, -4.7))) * 0.34;
      float edgeDirt = clamp(dirtShoulder * 0.85, 0.0, 0.72);
      float sunPatch = smoothstep(0.24, 0.78, nMacro);
      vec3 tintedGrass = mix(gTex * vec3(0.82, 0.92, 0.90), gTex * vec3(1.10, 1.08, 0.88), sunPatch);
      painted = mix(tintedGrass, sTex * vec3(1.02, 0.96, 0.88), max(soilPatch, edgeDirt));
    } else {
      float meadowPatch = smoothstep(0.28, 0.76, mgNoise(xz * 0.16));
      float bladeGrain = (nMicro - 0.5) * 0.18 + (nFine - 0.5) * 0.14;
      vec3 sunTip = diffuseColor.rgb * vec3(1.12, 1.10, 0.92);
      vec3 coolShade = diffuseColor.rgb * vec3(0.72, 0.86, 0.80);
      painted = mix(coolShade, sunTip, meadowPatch) * (1.0 + bladeGrain);
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, painted, lushGrass * 0.94);
  }

  // 3. Layered stratified cliff rock ledges on steep slopes blended with painted soil crevices
  float cliffAmt = smoothstep(0.90, 0.72, vMgWNorm.y) * smoothstep(0.5, 1.4, vMgWPos.y);
  if (cliffAmt > 0.01) {
    float strata = sin(vMgWPos.y * 3.6 + nMed * 2.8) * 0.5 + 0.5;
    vec3 rockDark = uHasGroundTex > 0.5 ? mgSampleDual(uSoilMap, xz + vec2(vMgWPos.y * 0.4, 0.0), 0.18, nFine) * vec3(0.55, 0.54, 0.56) : vec3(0.18, 0.19, 0.21);
    vec3 rockLight = vec3(0.42, 0.41, 0.40);
    vec3 cliffCol = mix(rockDark, rockLight, strata * 0.72 + nFine * 0.28);
    diffuseColor.rgb = mix(diffuseColor.rgb, cliffCol, cliffAmt * 0.88);
  }

  // 4. Hand-painted rippled beach sand & glistening wet shoreline
  float beachAmt = (1.0 - smoothstep(0.65, 1.45, vMgWPos.y)) * smoothstep(-0.35, 0.20, vMgWPos.y);
  if (beachAmt > 0.01) {
    float wet = 1.0 - smoothstep(0.0, 0.45, vMgWPos.y);
    vec3 sandBase = uHasGroundTex > 0.5
      ? mgSampleDual(uSandMap, xz, 0.12, nMacro) * 1.02
      : diffuseColor.rgb * (1.0 + sin((xz.x * 2.2 + xz.y * 2.0) + nFine * 3.2) * 0.055);
    vec3 sandCol = sandBase * mix(1.0, 0.72, wet);
    diffuseColor.rgb = mix(diffuseColor.rgb, sandCol, beachAmt);
  }

  // 5. Crisp Ghibli winter snow blanket with cool periwinkle shadows & sunlit cream crests
  if (uSnowCover > 0.02) {
    float snowDrift = mgNoise(xz * 0.095) * 0.58 + nMed * 0.42;
    float elevBoost = smoothstep(1.35, 5.2, vMgWPos.y) * 0.34;
    float flatSnow = smoothstep(0.68, 0.92, vMgWNorm.y);
    float aboveShore = smoothstep(0.95, 1.55, vMgWPos.y);
    float rawSnow = smoothstep(0.30, 0.66, snowDrift + elevBoost) * flatSnow * aboveShore;
    float roadClear = 1.0 - warmPath * 0.94;
    float snowMask = clamp(rawSnow * roadClear * uSnowCover, 0.0, 0.96);
    float glCell = mgHash(floor(xz * 15.0));
    float glDot = 1.0 - smoothstep(0.08, 0.34, length(fract(xz * 15.0) - 0.5));
    float sparkle = step(0.965, glCell) * glDot * 0.42;
    vec3 shadowSnow = vec3(0.68, 0.78, 0.92);
    vec3 sunlitSnow = vec3(0.96, 0.98, 1.0);
    vec3 snowCol = mix(shadowSnow, sunlitSnow, smoothstep(0.28, 0.78, nMacro * 0.55 + nFine * 0.45)) + vec3(sparkle);
    diffuseColor.rgb = mix(diffuseColor.rgb, snowCol, snowMask);
  }
}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
if (uHasGroundTex > 0.5 && uTerrainNrm > 0.5 && vMgWPos.y > 0.05) {
  float nM = mgNoise(vMgWPos.xz * 0.085);
  float gW = smoothstep(0.82, 0.94, vMgWNorm.y) * smoothstep(1.15, 1.55, vMgWPos.y);
  float bW = 1.0 - smoothstep(0.65, 1.45, vMgWPos.y);
  vec3 ng = mgSampleDual(uGrassNrm, vMgWPos.xz, 0.135, nM) * 2.0 - 1.0;
  vec3 ns = mgSampleDual(uSoilNrm, vMgWPos.xz, 0.145, nM) * 2.0 - 1.0;
  vec3 nd = mgSampleDual(uSandNrm, vMgWPos.xz, 0.12, nM) * 2.0 - 1.0;
  vec3 nBlend = mix(ns, ng, gW);
  nBlend = mix(nBlend, nd, bW);
  vec3 perturbW = vec3(nBlend.x, 0.0, nBlend.y) * mix(0.28, 0.34, gW);
  normal = normalize(normal + mat3(viewMatrix) * perturbW);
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
  if (Math.hypot(x, z) < 25.0 || samplePathFactor(x, z) > 0.25) return true;
  const f = terrainFootSpread(x, z, 2.2);
  if (f.lo < 1.32 || f.spread > 0.42) return true;
  for (const h of GRAND_HALLS) {
    const { lx, lz } = toHallLocal(h, x, z);
    if (Math.abs(lx) <= h.width * 0.5 + 4.0 && Math.abs(lz) <= h.depth * 0.5 + 4.8) return true;
  }
  for (const [cx, cz, cr] of clearZones) {
    if (Math.hypot(x - cx, z - cz) < cr) return true;
  }
  return false;
}

function buildSnowClearZones() {
  const zones = [
    [0, 0, 23.0], [0, -10, 3.8], [-56, -10, 5.8], [-72, 22, 5.8], [52, 0, 5.8],
    [0, 52, 9.5], [-32, 104, 11.5], [-27.5, 93.5, 3.2], [-36.5, 93.5, 3.2], [-20, 104, 4.2],
    [-15, -50, 4.6], [12, 76, 3.8], [-94, 34, 13.5], [-116, 17, 8.0], [34, -84, 12.0],
  ];
  for (const s of SEAT_SPOTS) zones.push([s.x, s.z, 4.4]);
  for (const l of LANTERN_COORDS) zones.push([l.x, l.z, 4.0]);
  for (const a of ARTIFACT_COORDS) zones.push([a.x, a.z, 3.0]);
  for (const c of CATAPULT_SPOTS) zones.push([c.x, c.z, 5.2]);
  for (const n of OUTER_NPC_SPECS) zones.push([n.x, n.z, 4.0]);
  for (const [, x, z] of VILLAGE_BANNER_SPOTS) zones.push([x, z, 3.4]);
  zones.push([-34, 74, 12.0]); // Keep Campfire clearing & explorer tent open
  for (const [, x, z] of VILLAGE_MARKET_PROPS) zones.push([x, z, 3.4]);
  for (const [, x, z] of VILLAGE_FLORA) zones.push([x, z, 2.8]);
  for (const s of generateAvenueTreeSlots()) zones.push([s.x, s.z, 2.8]);
  for (const [, x, z] of VILLAGE_ROCKS) zones.push([x, z, 2.8]);
  return zones;
}

function createSnowdrifts(scene, colliders = null, occUniforms = null) {
  // Replace lumpy white SphereGeometry blobs with curated Polyfork CC BY 4.0 winter assets
  const group = new THREE.Group();
  group.name = 'WinterShowcase_Props';
  scene.add(group);

  const specs = [
    // Central Plaza welcome snowman (clear of compass ring & bridges)
    ['pf-snowman.glb', 9.2, -13.0, -0.65, 2.05],
    // Campfire clearing winter storytelling (firewood stack + snowman)
    ['pf-snow-logs.glb', -28.0, 72.8, 0.4, 1.15],
    ['pf-snowman.glb', -39.0, 69.5, 0.75, 2.0],
    // Pulau Tiongkok (Utara) — mini snow fort + snow-laden spruces
    ['pf-snow-fort.glb', 22.5, -70.0, -0.35, 1.85],
    ['pf-snow-spruce.glb', -24.0, -72.0, 0.3, 7.6],
    ['pf-snow-spruce.glb', 20.0, -102.0, 1.4, 8.2],
    ['pf-snow-spruce.glb', 48.0, -102.0, 2.1, 7.4],
    ['pf-snow-spruce.glb', -62.0, -116.0, 0.8, 8.6],
    // Pulau Jepang (Timur) — spruces + snowman
    ['pf-snowman.glb', 62.5, 12.0, -1.8, 1.95],
    ['pf-snow-spruce.glb', 82.0, 38.0, 0.5, 8.0],
    ['pf-snow-spruce.glb', 112.0, 14.0, 1.7, 7.5],
    ['pf-snow-spruce.glb', 96.0, -22.0, 2.6, 8.4],
    // Pulau India (Barat) — winter corner
    ['pf-snowman.glb', -84.5, 28.5, 0.45, 2.0],
    ['pf-snow-spruce.glb', -116.0, 26.0, 0.9, 8.2],
    ['pf-snow-spruce.glb', -126.0, -24.0, 2.2, 8.6],
    // Pulau Indonesia (Selatan) — winter pines & firewood
    ['pf-snow-logs.glb', -44.0, 96.0, -0.5, 1.15],
    ['pf-snow-spruce.glb', 26.0, 118.0, 0.4, 7.8],
    ['pf-snow-spruce.glb', -42.0, 118.0, 1.9, 8.0],
  ];

  const SNOW_RADII = {
    'pf-snow-spruce.glb': 1.15,
    'pf-snowman.glb': 0.72,
    'pf-snow-logs.glb': 0.85,
    'pf-snow-fort.glb': 1.45,
  };
  const snowColliders = [];
  const promises = specs.map(([file, x, z, ry, targetHeight], idx) => {
    const y = file === 'pf-snow-spruce.glb' ? sampleMinGroundY(x, z, 0.85) : sampleTerrainHeight(x, z);
    if (y < 1.35) return Promise.resolve();
    const col = colliders?.addCircle?.(x, z, SNOW_RADII[file] || 0.9, y + targetHeight);
    if (col) snowColliders.push(col);
    const yOff = file === 'pf-snow-spruce.glb' ? -0.2 : -0.04;
    return spawnGlbProp(file, { targetHeight, cast: true, receive: true })
      .then(m => {
        m.name = `WinterPF_${idx}_${file.replace(/\.glb$/, '')}`;
        m.position.set(x, y + yOff, z);
        m.rotation.y = ry;
        if (file === 'pf-snow-spruce.glb' && occUniforms) {
          m.traverse(child => {
            if (!child.isMesh || !child.material) return;
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            const next = mats.map(orig => {
              const cloned = orig.clone();
              applyCameraOcclusionDither(cloned, occUniforms);
              return cloned;
            });
            child.material = Array.isArray(child.material) ? next : next[0];
          });
        }
        group.add(m);
      })
      .catch(() => {});
  });

  return {
    mesh: group,
    maxCount: specs.length,
    ready: Promise.allSettled(promises),
    setCoverage(ratio = 0) {
      const vis = (Number(ratio) || 0) > 0.15;
      group.visible = vis;
      for (const col of snowColliders) col.active = vis;
    },
  };
}

function buildMeadowGrassAssets(snowUniform = null) {
  const positions = []; const normals = []; const colors = [];
  // Delicate slender blades matched to painted ground-grass.png so tufts blend seamlessly into terrain
  const cRoot = new THREE.Color(0x5b9146); const cTip = new THREE.Color(0xaad670); const cMid = cRoot.clone().lerp(cTip, 0.52);
  const addTri = (a, b, c, caCol, cbCol, ccCol) => {
    positions.push(...a, ...b, ...c);
    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    colors.push(caCol.r, caCol.g, caCol.b, cbCol.r, cbCol.g, cbCol.b, ccCol.r, ccCol.g, ccCol.b);
  };
  const blades = [
    [0.0, 0.0, 0.052, 0.42, 0.14],
    [1.26, 0.06, 0.048, 0.34, -0.11],
    [2.51, -0.05, 0.050, 0.38, 0.12],
    [3.77, 0.04, 0.046, 0.32, 0.13],
    [5.03, -0.03, 0.044, 0.28, -0.09],
  ];
  for (const [ang, ox, w, h, lean] of blades) {
    const ca = Math.cos(ang); const sa = Math.sin(ang);
    const xm = ox + lean * ca; const zm = lean * sa;
    const bL = [ox - ca * w, 0, -sa * w]; const bR = [ox + ca * w, 0, sa * w];
    const mL = [xm - ca * w * 0.54, h * 0.56, zm - sa * w * 0.54]; const mR = [xm + ca * w * 0.54, h * 0.56, zm + sa * w * 0.54];
    const tip = [ox + lean * 1.95 * ca, h, lean * 1.95 * sa];
    addTri(bL, bR, mR, cRoot, cRoot, cMid); addTri(bL, mR, mL, cRoot, cMid, cMid); addTri(mL, mR, tip, cMid, cMid, cTip);
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  grassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  grassGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const windUniform = { value: 0 };
  const snowRef = snowUniform || { value: 0 };
  const grassMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });
  grassMat.onBeforeCompile = shader => {
    shader.uniforms.uWindTime = windUniform;
    shader.uniforms.uSnowCover = snowRef;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWindTime;\nuniform float uSnowCover;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat tipW = clamp(position.y / 0.42, 0.0, 1.0);\nvec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);\nfloat wave = sin(uWindTime * 1.65 + instOrigin.x * 0.14 + instOrigin.z * 0.11) * 0.13;\nfloat flutter = cos(uWindTime * 2.9 - instOrigin.x * 0.36 + instOrigin.z * 0.28) * 0.045;\ntransformed.y *= mix(1.0, 0.06, smoothstep(0.22, 0.78, clamp(uSnowCover, 0.0, 1.0)));\ntransformed.x += (wave + flutter) * tipW * tipW;\ntransformed.z += (wave * 0.62 - flutter * 0.4) * tipW * tipW;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uSnowCover;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.90, 0.94), clamp(uSnowCover * 0.55, 0.0, 0.55));')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n// Force upward terrain normal on both sides of DoubleSide blades (zero black backfaces)\nnormal = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0));');
  };
  return { grassGeo, grassMat, windUniform };
}

function scatterMeadowSlots(paletteCount) {
  let seed = 4219;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grassSlots = []; const flowerSlots = [];
  const nearHallApron = (x, z) => GRAND_HALLS.some(h => {
    const { lx, lz } = toHallLocal(h, x, z);
    return Math.abs(lx) <= h.width * 0.5 + 2.8 && Math.abs(lz) <= h.depth * 0.5 + 3.4;
  });
  const clearPts = [
    [-34, 74, 8.2],    // Campfire clearing (Pulau Indonesia)
    [-94, 34, 9.6],    // Gateway of India plinth (Pulau India)
    [-116, 17, 7.6],   // Jantar Mantar sundial observatory monument (Pulau India)
    [-32, 104, 10.2],  // Pendopo Joglo courtyard (Pulau Indonesia)
    [98, 26, 6.4],     // Five-Storey Pagoda plinth (Pulau Jepang)
    [34, -84, 10.6],   // Jing'an Temple plinth (Pulau Tiongkok)
    [24, -116, 5.2],   // Octagonal Pagoda plinth (Pulau Tiongkok)
    [38, 110, 5.6],    // Harbour Lighthouse base (Pulau Indonesia)
    [-80, 14, 4.2],    // Bazaar stall (Pulau India)
    [-64, 34, 3.6],    // Mumbai Chai kiosk (Pulau India)
    [-108, -38, 5.6],  // Jantar Mantar pavilion (Pulau India)
  ];
  const isClear = (x, z) => Math.hypot(x, z) < 22.5 || nearHallApron(x, z) || samplePathFactor(x, z) > 0.22 || clearPts.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr);

  // Per-island dense quotas so every single outer island gets lush wind-swept grass (single draw call!)
  const quotas = [
    { isl: ISLANDS[1], target: 2200, maxTries: 9500 }, // east-isle (Sakura)
    { isl: ISLANDS[2], target: 1900, maxTries: 8500 }, // north-isle (Balai & Kincir)
    { isl: ISLANDS[3], target: 2200, maxTries: 9500 }, // west-isle (Bazar & Observatorium)
    { isl: ISLANDS[4], target: 2000, maxTries: 8800 }, // south-isle (Dermaga & Campfire)
  ];
  for (const { isl, target, maxTries } of quotas) {
    let added = 0;
    for (let i = 0; i < maxTries && added < target; i++) {
      const ang = rand() * Math.PI * 2; const rad = Math.sqrt(rand());
      const x = isl.x + Math.cos(ang) * isl.rx * 0.94 * rad;
      const zc = isl.z + Math.sin(ang) * isl.rz * 0.94 * rad;
      if (isClear(x, zc)) continue;
      const h = sampleTerrainHeight(x, zc);
      if (h < 1.38 || h > 9.5) continue;
      if (Math.hypot(sampleTerrainHeight(x + 1.0, zc) - h, sampleTerrainHeight(x, zc + 1.0) - h) > 0.56) continue;
      const s = 0.78 + rand() * 0.72; const ry = rand() * Math.PI * 2;
      grassSlots.push([x, h - 0.04, zc, s, ry, isl.id]);
      if (rand() < 0.14 && flowerSlots.length < 1100) {
        const cIdx = isl.id === 'east-isle' && rand() < 0.65 ? 2 : Math.floor(rand() * paletteCount);
        flowerSlots.push([x + (rand() - 0.5) * 0.45, h - 0.01, zc + (rand() - 0.5) * 0.45, 0.55 + rand() * 0.48, ry, cIdx]);
      }
      added++;
    }
  }
  return { grassSlots, flowerSlots };
}

function createLivingMeadow(scene, snowUniform = null) {
  const { grassGeo, grassMat, windUniform } = buildMeadowGrassAssets(snowUniform);
  const flowerGeo = new THREE.ConeGeometry(0.14, 0.1, 5); flowerGeo.rotateX(Math.PI); flowerGeo.translate(0, 0.34, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0, side: THREE.DoubleSide });
  const flowerPalette = [0xffcf52, 0xfff7d6, 0xffb3cf, 0xc9b2ff, 0xff9a72].map(hex => new THREE.Color(hex));
  const { grassSlots, flowerSlots } = scatterMeadowSlots(flowerPalette.length);
  const dummy = new THREE.Object3D(); const tintTmp = new THREE.Color();
  const islandTint = {
    'east-isle': [0xdff2c8, 0xbfe6a8, 0xf2e2de],
    'north-isle': [0xc8e8b8, 0xa8d8a2, 0xd8f0c2],
    'west-isle': [0xeef2a8, 0xd2e08e, 0xf5ebb4],
    'south-isle': [0xc2eb9e, 0x9cd886, 0xdbf0a8],
  };

  // Partition grass and flowers into 64m spatial chunks so off-screen sectors frustum-cull tightly
  const CELL = 64;
  const grassByCell = new Map();
  for (const slot of grassSlots) {
    const key = `${Math.floor(slot[0] / CELL)}_${Math.floor(slot[2] / CELL)}`;
    let list = grassByCell.get(key);
    if (!list) { list = []; grassByCell.set(key, list); }
    list.push(slot);
  }
  const grassMeshes = [];
  const cullChunks = [];
  for (const [key, slots] of grassByCell.entries()) {
    const inst = new THREE.InstancedMesh(grassGeo, grassMat, slots.length);
    inst.name = `MeadowGrass_${key}`;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    slots.forEach(([x, y, z, s, ry, islId], idx) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(s, s * (0.82 + (idx % 5) * 0.10), s); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      const pal = islandTint[islId] || [0xd9f2a8, 0xbce692, 0xffffff];
      tintTmp.setHex(pal[idx % pal.length]);
      inst.setColorAt(idx, tintTmp);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.receiveShadow = true;
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5 + 0.3;
    const cz = (minZ + maxZ) * 0.5;
    const rad = Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + 2.0;
    inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);
    scene.add(inst);
    grassMeshes.push({ mesh: inst, total: slots.length });
    cullChunks.push({ obj: inst, x: cx, y: cy, z: cz, radius: rad });
  }

  const flowerByCell = new Map();
  for (const slot of flowerSlots) {
    const key = `${Math.floor(slot[0] / CELL)}_${Math.floor(slot[2] / CELL)}`;
    let list = flowerByCell.get(key);
    if (!list) { list = []; flowerByCell.set(key, list); }
    list.push(slot);
  }
  const flowerMeshes = [];
  let flowersHiddenBySnow = false;
  for (const [key, slots] of flowerByCell.entries()) {
    const inst = new THREE.InstancedMesh(flowerGeo, flowerMat, slots.length);
    inst.name = `MeadowFlowers_${key}`;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    slots.forEach(([x, y, z, s, ry, cIdx], idx) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix); inst.setColorAt(idx, flowerPalette[cIdx]);
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5 + 0.3;
    const cz = (minZ + maxZ) * 0.5;
    const rad = Math.hypot((maxX - minX) * 0.5, (maxY - minY) * 0.5, (maxZ - minZ) * 0.5) + 2.0;
    inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);
    scene.add(inst);
    flowerMeshes.push({ mesh: inst, total: slots.length });
    cullChunks.push({ obj: inst, x: cx, y: cy, z: cz, radius: rad, isForceHidden: () => flowersHiddenBySnow });
  }

  return {
    grassInst: grassMeshes[0]?.mesh || null,
    grassMeshes: grassMeshes.map(g => g.mesh),
    flowerInst: flowerMeshes[0]?.mesh || null,
    flowerMeshes: flowerMeshes.map(f => f.mesh),
    cullChunks,
    update(elapsed) {
      windUniform.value = elapsed;
      const snowHide = Math.max(0, Math.min(1, ((snowUniform?.value ?? 0) - 0.35) / 0.4));
      flowersHiddenBySnow = snowHide >= 0.7;
      if (flowersHiddenBySnow) {
        for (const fm of flowerMeshes) fm.mesh.visible = false;
      }
    },
    setDensity(ratio = 1.0) {
      const rawR = Number(ratio);
      const r = Math.max(0, Math.min(1, Number.isFinite(rawR) ? rawR : 1));
      for (const gm of grassMeshes) {
        gm.mesh.count = Math.round(gm.total * r);
        gm.mesh.visible = gm.mesh.count > 0;
      }
      for (const fm of flowerMeshes) {
        fm.mesh.count = Math.round(fm.total * r);
        fm.mesh.visible = fm.mesh.count > 0;
      }
    },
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
  const isLowPowerMobile = graphics?.preset === 'super-low'
    || (typeof navigator !== 'undefined' && /android|mobile/i.test(navigator.userAgent || '') && graphics?.preset === 'low');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isLowPowerMobile,
    powerPreference: graphics?.preset === 'super-low' ? 'low-power' : 'high-performance',
    preserveDrawingBuffer: false,
  });
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy?.() || 1);
  const resolveDpr = scaleVal => {
    const nativeDpr = window.devicePixelRatio || 1;
    if (scaleVal === 'auto' || scaleVal == null) return Math.min(1.0, nativeDpr);
    const num = Number(scaleVal) || 1.0;
    if (num <= 1.0) return Math.max(0.5, Math.min(nativeDpr, num));
    return Math.min(2.5, Math.min(nativeDpr, 2) * num);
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
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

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
  // Single consolidated 4-PointLight proximity pool (serves fountain, campfire, yakatabune, hearths, doorways & lanterns)
  const dynamicLightPool = Array.from({ length: 4 }, () => new THREE.PointLight(0xffb357, 0, 30, 1.35));
  scene.add(hemiLight, sunLight, sunLight.target, fillLight, ...dynamicLightPool);

  const pbr = createWorldPbrTextures();
  const snowUniform = { value: (currentWeather === 'berawan' && currentSnowEnabled) ? (graphics?.snowAmount ?? 0.85) : 0 };
  const skyDome = createSkyDomeAndStars(scene, preset, currentSkyMood);
  const mountainRange = buildHorizonMountainRange(scene, preset);
  const horizonVolcanoesReady = mountainRange.ready;
  const atmosphere = createCloudsAndSnow(scene, preset);
  const groundTex = createTerrainGouacheTextures(maxAniso);
  const livingMeadow = createLivingMeadow(scene, snowUniform);
  const reflSkip = [...livingMeadow.grassMeshes, ...livingMeadow.flowerMeshes];
  const initPreset = graphics?.preset ?? 'medium';
  const reflRes = initPreset === 'ultra' ? 320 : 256;
  const ocean = createAnimatedOcean(scene, preset, initPreset === 'high' || initPreset === 'ultra', reflSkip, reflRes);
  const treeOccludeUniforms = {
    uOccCamPos: { value: new THREE.Vector3(0, 10, 30) },
    uOccPlayerPos: { value: new THREE.Vector3(0, 3, 12) },
    uOccEnabled: { value: 0 },
  };
  const colliders = createColliderWorld();
  const snowdrifts = createSnowdrifts(scene, colliders, treeOccludeUniforms);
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
  const sculptedTerrain = createSculptedTerrainGroup(snowUniform, groundTex);
  mountedWorldRoot.add(sculptedTerrain.group);
  for (const tileEntry of sculptedTerrain.terrainTiles) cullables.push(tileEntry);
  for (const meadowEntry of livingMeadow.cullChunks) cullables.push(meadowEntry);
  const village = populateBigVillage(mountedWorldRoot, colliders, spinningWheels, windowGlowMats, roofGroups, hearthFlames, pbr, glowEffects, treeOccludeUniforms);
  const hallInteractables = village.hallInteractables;
  for (const curbEntry of village.curbChunks) cullables.push(curbEntry);

  const museumExhibits = createMuseumExhibits(scene, GRAND_HALLS[0], foundArtifactIds, colliders);
  const sparkRun = createSparkGlideRun(scene, sampleTerrainHeight);
  const fireworks = createFestivalFireworks(scene);
  const fauna = createLivingFauna(scene);
  const questBeacon = createQuestWaypointBeacon(scene, sampleIslandGround);
  const sealPillars = createFestivalSealPillars(scene, sampleTerrainHeight);
  const worldRelics = createFestivalWorldRelics(scene, sampleTerrainHeight);
  const stormFx = createStormEffects(scene);
  const catapults = createCatapults(scene, colliders, sampleIslandGround, spawnGlbProp);
  const oceanBoundary = createOceanBoundaryRing(scene, OCEAN_BOUNDARY_RADIUS);
  const seatBundle = createSittableSeats(scene, colliders, sampleIslandGround, spawnGlbProp);
  seatBundle.seats.forEach(s => {
    cullables.push({ obj: s.group, x: s.x, y: s.y + 0.6, z: s.z, radius: 3.0 });
  });
  const seats = [...seatBundle.seats, ...(village.fountainFx?.campfireSeats || [])];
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
      cellSize: 64,
    });
    const tmpBox = new THREE.Box3();
    const tmpSphere = new THREE.Sphere();
    for (const grp of mergeResult.islandGroups.values()) {
      enableReflectionLayer(grp);
      tmpBox.setFromObject(grp);
      if (tmpBox.isEmpty()) continue;
      tmpBox.getBoundingSphere(tmpSphere);
      cullables.push({
        obj: grp,
        x: tmpSphere.center.x,
        y: tmpSphere.center.y,
        z: tmpSphere.center.z,
        radius: Math.max(4, tmpSphere.radius + 2),
      });
    }
    // Register all spatial tree chunks in cullables & apply active density/shadow tier
    for (const treeEntry of village.treeChunks) cullables.push(treeEntry);
    village.applyTreeDetail?.(gfxState.detailDensity, gfxState.shadowQuality === 'high' || gfxState.shadowQuality === 'ultra');
    renderer.shadowMap.needsUpdate = true;
    // Enable planar reflections & distance/frustum culling for all 6 Grand Halls
    for (const h of hallInteractables) {
      const hallMeta = GRAND_HALLS.find(item => item.id === h.hallId);
      if (!hallMeta || !h.group) continue;
      enableReflectionLayer(h.group);
      cullables.push({
        obj: h.group,
        x: hallMeta.x,
        y: hallMeta.floorH + 5,
        z: hallMeta.z,
        radius: Math.max(hallMeta.width, hallMeta.depth) * 0.78 + 4,
      });
    }
    // Register all individual Asia3D_* landmarks, lanterns, planters, banners, pier & campfire props in cullables
    const registeredAsia = new Set();
    mountedWorldRoot.traverse(obj => {
      if (!obj.name.startsWith('Asia3D_')) return;
      if (obj.name === 'Asia3D_AvenueTrees' || obj.name === 'Asia3D_AvenueCurbs') return;
      let p = obj.parent;
      while (p) { if (registeredAsia.has(p)) return; p = p.parent; }
      registeredAsia.add(obj);
      if (!obj.name.includes('FlowerPlanter') && !obj.name.includes('AzaleaHedge')) {
        enableReflectionLayer(obj);
      }
      tmpBox.setFromObject(obj);
      if (tmpBox.isEmpty()) return;
      tmpBox.getBoundingSphere(tmpSphere);
      cullables.push({
        obj,
        x: tmpSphere.center.x,
        y: tmpSphere.center.y,
        z: tmpSphere.center.z,
        radius: Math.max(2.5, tmpSphere.radius + 1.5),
      });
    });
    // Register each winter snowdrift prop individually
    snowdrifts.ready.then(() => {
      snowdrifts.mesh.updateMatrixWorld(true);
      for (const child of snowdrifts.mesh.children) {
        tmpBox.setFromObject(child);
        if (tmpBox.isEmpty()) continue;
        tmpBox.getBoundingSphere(tmpSphere);
        cullables.push({
          obj: child,
          x: tmpSphere.center.x,
          y: tmpSphere.center.y,
          z: tmpSphere.center.z,
          radius: Math.max(2.5, tmpSphere.radius + 1.5),
        });
      }
    });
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
    buildGlbNpc(colliders, { x: 2.4, z: 8.4, glbFile: 'char-nara.glb', label: 'Nara · Pemandu Alun-Alun', id: 'npc-nara', role: 'guide', ry: -0.35 }),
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

  const extraToyboxes = createExtraToyboxes(scene, colliders, sampleTerrainHeight, spawnGlbProp);
  const hallSet = new Set(hallInteractables);
  const toyboxes = [...buildToyboxProps(colliders, pbr, windowGlowMats, glowEffects), ...extraToyboxes, ...hallInteractables];
  toyboxes.forEach(t => {
    if (t.extraFleet) {
      enableReflectionLayer(t.extraFleet);
      scene.add(t.extraFleet);
      for (const boat of (t.fleetBoats || [])) {
        cullables.push({
          obj: boat,
          x: boat.position.x,
          y: boat.position.y + 2.5,
          z: boat.position.z,
          radius: 12,
        });
      }
    }
  });
  toyboxes.forEach(t => {
    if (t.id === 'toy-boat') enableReflectionLayer(t.group);
    if (!t.group.parent) scene.add(t.group);
    if (!hallSet.has(t) && t.group) {
      cullables.push({
        obj: t.group,
        x: t.x,
        y: (t.y || 1) + 2,
        z: t.z,
        radius: t.id === 'toy-boat' ? 16 : 6.5,
      });
    }
  });

  const landmarkPlaques = createLandmarkPlaques(scene, sampleTerrainHeight, LANDMARK_LORE, colliders);
  landmarkPlaques.items.forEach(p => {
    cullables.push({ obj: p.group, x: p.x, y: p.y + 1.4, z: p.z, radius: 4.5 });
  });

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
    const densityRatio = Number.isFinite(Number(gfxState.detailDensity)) ? Number(gfxState.detailDensity) : 1;
    snowUniform.value = snowRatio;
    atmosphere.setSnowAmount(snowRatio * (0.55 + 0.45 * densityRatio));
    snowdrifts.setCoverage(snowRatio * densityRatio);
  }

  function applyGraphicsSettings(next = {}) {
    Object.assign(gfxState, next);
    currentDpr = resolveDpr(gfxState.renderScale);
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(lastSizeW, lastSizeH, false);

    const sq = gfxState.shadowQuality || 'medium';
    const prevShadowEnabled = renderer.shadowMap.enabled;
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
    if (prevShadowEnabled !== renderer.shadowMap.enabled) {
      scene.traverse(obj => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) m.needsUpdate = true;
      });
    }

    const vd = Math.max(90, Math.min(640, Number(gfxState.viewDistance) || 320));
    camera.far = Math.max(1100, vd + 360);
    camera.updateProjectionMatrix();
    const fogD = vd <= 115 ? 0.0052 : (vd <= 180 ? 0.0038 : (vd <= 300 ? 0.0022 : (vd <= 440 ? 0.00145 : 0.0011)));
    scene.fog.density = fogD;
    if (ocean.waterMat.uniforms?.uFogDensity) ocean.waterMat.uniforms.uFogDensity.value = fogD;

    const isLowTier = gfxState.preset === 'low' || gfxState.preset === 'super-low';
    const isSuperLow = gfxState.preset === 'super-low';
    livingMeadow.setDensity(gfxState.detailDensity);
    const highShadows = sq === 'high' || sq === 'ultra';
    village.applyTreeDetail?.(gfxState.detailDensity, highShadows);
    ocean.setReflectionEnabled(gfxState.preset === 'high' || gfxState.preset === 'ultra');
    ocean.setQualityTier(gfxState.preset);
    atmosphere.setCloudsVisible?.(!isSuperLow);
    if (groundTex.uniforms?.uTerrainNrm) {
      groundTex.uniforms.uTerrainNrm.value = isLowTier ? 0.0 : 1.0;
    }
    syncWeatherSnow();
    if (mountedWorldRoot) setTextureAnisotropyByPreset(mountedWorldRoot, gfxState.preset, maxAniso);
    renderer.shadowMap.needsUpdate = true;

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
    ...worldRelics.groundInteractables,
    ...landmarkPlaques.items,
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
  let airRelicCb = null;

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
      if (distP < 6 + Math.min(8, c.radius * 0.16)) {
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

  let skySettled = false;
  function setSkyMood(mood) {
    currentSkyMood = ['pagi', 'senja', 'malam'].includes(mood) ? mood : 'senja';
    targetSky = resolveSkyPreset();
    skySettled = false;
    updateSkyEnvironment(targetSky);
  }

  function setWeatherMode(mode) {
    currentWeather = ['berawan', 'cerah'].includes(mode) ? mode : 'berawan';
    targetSky = resolveSkyPreset();
    skySettled = false;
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
    skySettled = false;
    updateSkyEnvironment(targetSky);
    syncWeatherSnow();
  }

  function updateRoofCutouts(focusPos, dt) {
    if (!focusPos) return;
    const px = focusPos.x;
    const py = focusPos.y;
    const pz = focusPos.z;
    for (const entry of roofGroups) {
      const h = entry.hall;
      const wallH = h.id === 'grand-hall' ? 5.6 : 4.8;
      const { lx, lz } = toHallLocal(h, px, pz);
      const inside = Math.abs(lx) <= h.width * 0.54
        && Math.abs(lz) <= h.depth * 0.56
        && py < h.floorH + wallH - 0.55;
      const goal = inside ? 0.0 : 1.0;
      if (Math.abs(entry.opacity - goal) > 0.004) {
        entry.opacity += (goal - entry.opacity) * Math.min(1, dt * 9);
        if (Math.abs(entry.opacity - goal) <= 0.008) entry.opacity = goal;
        entry.roofGrp.visible = entry.opacity > 0.04;
        if (entry.roofGrp.visible) setObjectFade(entry.roofGrp, entry.opacity);
      }
    }
  }

  const topLights = Array.from({ length: dynamicLightPool.length }, () => ({
    dist: Infinity, x: 0, y: 0, z: 0, color: 0xffb357, intensity: 0, distance: 30, decay: 1.35,
  }));
  const yakatabuneEmitter = { x: 34.5, y: 2.8, z: 22.5, color: 0xff9b42, distance: 20, decay: 1.3 };

  function considerPoolLight(dist, x, y, z, color, intensity, distance, decay) {
    if (intensity <= 0.02 || dist >= 64) return;
    let worstIdx = 0;
    let worstDist = topLights[0].dist;
    for (let i = 1; i < topLights.length; i++) {
      if (topLights[i].dist > worstDist) {
        worstDist = topLights[i].dist;
        worstIdx = i;
      }
    }
    if (dist < worstDist) {
      const slot = topLights[worstIdx];
      slot.dist = dist;
      slot.x = x; slot.y = y; slot.z = z;
      slot.color = color;
      slot.intensity = intensity;
      slot.distance = distance;
      slot.decay = decay;
    }
  }

  function stepHearthAndLanternLights(focusPos, elapsed) {
    for (let i = 0; i < topLights.length; i++) topLights[i].dist = Infinity;

    for (const hf of hearthFlames) {
      const flicker = 0.88 + Math.sin(elapsed * 9.5 + hf.phase) * 0.14 + Math.cos(elapsed * 15.2 + hf.phase) * 0.08;
      hf.flame.scale.set(0.95 + (flicker - 0.9) * 0.6, flicker, 0.95 + (flicker - 0.9) * 0.6);
      if (hf.light) { hf.light.intensity = 3.2 * flicker; continue; }
      if (focusPos) {
        const dh = Math.hypot(focusPos.x - hf.x, focusPos.z - hf.z);
        if (dh < 36) considerPoolLight(dh * 0.8, hf.x, hf.y, hf.z, 0xff9b42, 4.2 * flicker, 28, 1.45);
      }
    }

    const glowMood = 0.42 + nightFactor * 0.68;
    for (const ge of glowEffects) {
      const pulse = 0.93 + Math.sin(elapsed * 3.1 + ge.phase) * 0.07;
      ge.sprite.material.opacity = Math.min(1, ge.baseSprite * glowMood * pulse);
      const sc = ge.baseScale * (0.94 + nightFactor * 0.25) * pulse;
      ge.sprite.scale.set(sc, sc, 1);
      if (ge.pool) ge.pool.material.opacity = Math.min(0.85, ge.basePool * glowMood * pulse);
    }

    if (focusPos) {
      const sceneSources = village.fountainFx?.lightSources || [];
      for (let i = 0; i < sceneSources.length; i++) {
        const src = sceneSources[i];
        const ds = Math.hypot(focusPos.x - src.x, focusPos.z - src.z);
        considerPoolLight(ds, src.x, src.y, src.z, src.color, src.intensity, src.distance, src.decay);
      }
      const dyk = Math.hypot(focusPos.x - yakatabuneEmitter.x, focusPos.z - yakatabuneEmitter.z);
      considerPoolLight(dyk, yakatabuneEmitter.x, yakatabuneEmitter.y, yakatabuneEmitter.z, yakatabuneEmitter.color, 2.2 + nightFactor * 4.2, yakatabuneEmitter.distance, yakatabuneEmitter.decay);

      let bestHall = null; let bestHDist = 42;
      for (const h of GRAND_HALLS) {
        const dh = Math.hypot(focusPos.x - h.x, focusPos.z - (h.z + h.depth * 0.5 + 1.8));
        if (dh < bestHDist) { bestHDist = dh; bestHall = h; }
      }
      if (bestHall) {
        considerPoolLight(bestHDist * 0.9, bestHall.x, bestHall.floorH + 3.0, bestHall.z + bestHall.depth * 0.5 + 2.6, 0xffaf58, 1.6 + nightFactor * 5.8, 30, 1.35);
      }
    }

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
        if (dl < 58) considerPoolLight(dl, l.x, l.y + 2.25, l.z, 0xffb357, (2.8 + nightFactor * 2.2) * pulse, 30, 1.4);
      }
    }

    for (let i = 0; i < dynamicLightPool.length; i++) {
      const pt = dynamicLightPool[i];
      const slot = topLights[i];
      if (!Number.isFinite(slot.dist)) {
        pt.intensity = 0;
        continue;
      }
      pt.position.set(slot.x, slot.y, slot.z);
      pt.color.setHex(slot.color);
      pt.distance = slot.distance;
      pt.decay = slot.decay;
      pt.intensity = slot.intensity;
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
      if (t.id === 'toy-boat') {
        t.group.rotation.z = Math.sin(elapsed * 1.15) * 0.032 + t.pulse * 0.10;
        t.group.rotation.x = Math.sin(elapsed * 0.85 + 0.7) * 0.018;
        t.group.position.y = -0.06 + Math.sin(elapsed * 1.35) * 0.14;
        t.animMesh?.userData?.pennants?.forEach((p, pi) => { p.rotation.y = Math.PI / 2 + Math.sin(elapsed * 4.5 + pi) * 0.18; });
        t.fleetBoats?.forEach((fb, fi) => {
          fb.rotation.z = Math.sin(elapsed * 1.35 + fi * 1.7) * 0.045;
          fb.position.y = -0.08 + Math.sin(elapsed * 1.55 + fi * 2.1) * 0.09;
        });
      }
      if (t.pulse <= 0) return;
      t.pulse = Math.max(0, t.pulse - dt * 1.8);
      if (t.id === 'toy-gong' && t.wave) { t.wave.scale.setScalar(1 + (1 - t.pulse) * 3.6); t.wave.material.opacity = t.pulse * 0.85; t.animMesh.rotation.z = Math.sin(elapsed * 26) * t.pulse * 0.12; }
      else if (t.id === 'toy-gambang' || t.id === 'toy-saron' || t.id === 'toy-kendang' || t.id === 'toy-bonang' || t.id === 'toy-kenong') {
        if (t.wave) { t.wave.scale.setScalar(1 + (1 - t.pulse) * 2.8); t.wave.material.opacity = t.pulse * 0.8; }
        t.animMesh.scale.setScalar(1 + Math.sin(t.pulse * Math.PI * 3) * 0.07 * t.pulse);
      }
      else if (t.id === 'toy-cat') t.animMesh.position.y = t.y + Math.sin(t.pulse * Math.PI) * 0.85;
      else if (t.id === 'toy-chime' || t.id === 'toy-bell') {
        t.animMesh.rotation.z = Math.sin(elapsed * 14) * t.pulse * 0.22;
        if (t.strikerMesh) t.strikerMesh.rotation.z = -Math.sin(elapsed * 14) * t.pulse * 0.35;
      }
      else if (t.id === 'toy-bedug') t.animMesh.scale.setScalar(1 + Math.sin(t.pulse * Math.PI * 3) * 0.08 * t.pulse);
      else if (t.id === 'toy-prayer-wheel') t.animMesh.rotation.y += dt * 12 * t.pulse;
    });
    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const sl = skyLanterns[i]; sl.life -= dt; sl.mesh.position.y += sl.speed * dt; sl.mesh.position.x += Math.sin(elapsed + sl.drift) * 0.45 * dt;
      if (sl.life <= 0) { scene.remove(sl.mesh); skyLanterns.splice(i, 1); }
    }
  }

  let lastShadowX = 9999;
  let lastShadowZ = 9999;
  let shadowFrameCount = 0;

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
    if (!skySettled) {
      sunDirGoal.set(targetSky.sunDir.x, targetSky.sunDir.y, targetSky.sunDir.z).normalize();
      sunDirCur.lerp(sunDirGoal, blend).normalize();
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
      const winGlow = 0.55 + nightFactor * 1.85;
      for (const mat of windowGlowMats) mat.emissiveIntensity = winGlow;
      if (
        Math.abs(targetSky.night - nightFactor) < 0.002
        && Math.abs(targetSky.sunInt - sunLight.intensity) < 0.005
        && Math.abs(goalExp - renderer.toneMappingExposure) < 0.002
        && sunDirCur.distanceToSquared(sunDirGoal) < 0.0001
      ) {
        skySettled = true;
      }
    }
    if (focusPos && sunLight.castShadow) {
      shadowFrameCount += 1;
      const movedShadow = Math.hypot(focusPos.x - lastShadowX, focusPos.z - lastShadowZ) > 0.05;
      if (!skySettled || movedShadow || shadowFrameCount % 6 === 0) {
        snapShadowCameraToTexels(sunLight, focusPos, shadowMapDim, shadowBound, sunDirCur);
        lastShadowX = focusPos.x;
        lastShadowZ = focusPos.z;
        renderer.shadowMap.needsUpdate = true;
      }
    }

    skyDome.update(targetSky, skySettled ? 0 : blend, nightFactor, elapsed, targetSky.skyCloudOpacity ?? 0.6, currentSkyMood);
    atmosphere.update(dt, elapsed, focusPos, currentDpr);
    ocean.update(dt, elapsed, targetSky, skySettled ? 0 : blend, nightFactor);
    if (!skySettled) mountainRange.update(targetSky, blend, nightFactor);
    livingMeadow.update(elapsed);
    village.fountainFx?.update(elapsed, camera.position, nightFactor);
    museumExhibits.update(elapsed);
    sparkRun.update(dt, elapsed, focusPos, sparkCollectCb);
    fireworks.update(dt);
    fauna.update(dt, elapsed);
    questBeacon.update(elapsed, focusPos);
    sealPillars.update(elapsed);
    worldRelics.update(elapsed, focusPos, airRelicCb);
    landmarkPlaques.update(elapsed);
    stormFx.update(dt, elapsed, camera.position);
    catapults.update(dt, elapsed, focusPos, catapultCb);
    oceanBoundary.update(elapsed);
    updateViewCulling(focusPos);
    updateRoofCutouts(focusPos, dt);
    if (focusPos) {
      treeOccludeUniforms.uOccCamPos.value.copy(camera.position);
      treeOccludeUniforms.uOccPlayerPos.value.set(focusPos.x, focusPos.y + 1.35, focusPos.z);
      treeOccludeUniforms.uOccEnabled.value = 1;
    } else {
      treeOccludeUniforms.uOccEnabled.value = 0;
    }

    if (focusPos && currentSkyMood === 'malam') {
      ambientLanternTimer += dt;
      if (shouldSpawnAmbientLantern(currentSkyMood, skyLanterns.length, ambientLanternTimer)) {
        ambientLanternTimer = 0;
        launchSkyLanterns(focusPos.x + (Math.random() - 0.5) * 40, 2.5, focusPos.z + (Math.random() - 0.5) * 40, 1);
      }
    } else {
      ambientLanternTimer = 0;
    }
    stepHearthAndLanternLights(focusPos, elapsed);
    stepActorsAndToyboxes(dt, elapsed, focusPos);
  }

  function findNearestInteractable(px, pz) {
    let best = null;
    let bestDist = Infinity;
    for (const item of interactables) {
      if (item.nonInteractive) continue;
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
    const look = target?.lookAt || [0, 8, 0];
    if (Array.isArray(target?.camPos) && target.camPos.length === 3) {
      return {
        position: new THREE.Vector3(target.camPos[0], target.camPos[1], target.camPos[2]),
        lookAt: new THREE.Vector3(look[0], look[1], look[2]),
      };
    }
    const tx = -128;
    const tz = -22;
    const ty = sampleTerrainHeight(tx, tz) + 16;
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
    ocean.dispose();
    groundTex.dispose();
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
    ocean.ready,
    groundTex.ready,
    snowdrifts.ready,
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
    setQuestWaypoint: (x, z, colorHex) => questBeacon.setTarget(x, z, colorHex),
    clearQuestWaypoint: () => questBeacon.clear(),
    setQuestWaypointHidden: flag => questBeacon.setCutsceneHidden(flag),
    syncFestivalSeals: (seals, collectedRelics) => sealPillars.sync(seals, collectedRelics),
    syncFestivalRelics: (collectedRelics, unlockFlags) => worldRelics.sync(collectedRelics, unlockFlags),
    setCutsceneShowcaseRelic: relicId => worldRelics.setShowcaseRelic(relicId),
    setAltarStormPhase: (mode, progress) => sealPillars.setStormPhase(mode, progress),
    setStormMode: flag => stormFx.setActive(flag),
    triggerStormFlash: () => stormFx.triggerFlash(),
    faceNpc: (npcId, tx, tz) => {
      const n = npcs.find(item => item.id === npcId);
      n?.faceToward?.(tx, tz);
    },
    setAirRelicCallback: fn => { airRelicCb = fn; },
    relics: worldRelics.items,
    landmarkPlaques: landmarkPlaques.items,
    syncReadLandmarks: ids => landmarkPlaques.syncRead(ids),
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
