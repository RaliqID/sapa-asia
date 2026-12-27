// Zoomed-In 2D Cultural Art Cartography World + Progressive Volumetric Cloud Fog-of-War
// Pure HiDPI 2D vector art & 48-country cultural landmarks on real GeoJSON borders + elevation contours + 60fps ambient motion.
// Drag-to-pan / scroll horizontally left -> right across 10 complete expedition stops; Pos 02..10 unveil step-by-step from beneath clouds!

import { createCountryIndex, unwrapLongitude } from './world-country-geometry.mjs';
import { drawCulturalLandmark, drawTerrainCluster } from './quest-art-landmarks.mjs';
import { getCountryWorldSpec } from './quest-country-worlds.mjs';

export const PANORAMA_W = 3680;
export const PANORAMA_H = 540;

export const PANORAMA_POINTS = [
  { x: 300, y: 288, tier: 'root', branch: 'Pendaratan' },
  { x: 642, y: 220, tier: 'branch', branch: 'Sapaan' },
  { x: 985, y: 318, tier: 'branch', branch: 'Etika' },
  { x: 1328, y: 222, tier: 'branch', branch: 'Destinasi' },
  { x: 1670, y: 316, tier: 'branch', branch: 'Galeri' },
  { x: 2012, y: 222, tier: 'deep', branch: 'Budaya' },
  { x: 2355, y: 316, tier: 'deep', branch: 'Percakapan' },
  { x: 2698, y: 224, tier: 'deep', branch: 'Ekonomi' },
  { x: 3040, y: 312, tier: 'deep', branch: 'Wilayah' },
  { x: 3380, y: 274, tier: 'seal', branch: 'Segel Paspor' },
];

export const PANORAMA_EDGES = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
];

const countriesUrl = new URL('../assets/geo/asia-admin0.geojson', import.meta.url);
const contextUrl = new URL('../assets/geo/asia-context.geojson', import.meta.url);
const elevationUrl = new URL('./world-elevation.json', import.meta.url);

// =========================================================================
// 8 CULTURAL 2D ILLUSTRATED ART WORLDS (COVERING ALL 48 ASIAN COUNTRIES)
// =========================================================================
const ART_PROFILES = {
  ukiyoe: {
    label: 'Seni 2D Ukiyo-e · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'seigaiha',
    light: {
      seaTop: '#cadbe2', seaMid: '#d5e4ea', seaBot: '#c1d5de',
      pattern: 'rgba(34, 72, 98, 0.16)',
      bathy: ['rgba(155, 190, 206, 0.34)', 'rgba(136, 176, 196, 0.42)', 'rgba(112, 158, 182, 0.48)'],
      neighbor: '#ede6d3', neighborLine: 'rgba(146, 134, 112, 0.55)',
      border: '#1e4258', ink: '#1e3240', accent: '#c4462e', accent2: '#275978', foliage: '#4a7554', blossom: '#e59ba4',
      contourMajor: 'rgba(36, 70, 92, 0.32)', contourMinor: 'rgba(44, 78, 98, 0.17)',
      hypso: [
        { m: 0, rgb: [236, 229, 208] },
        { m: 350, rgb: [223, 224, 196] },
        { m: 950, rgb: [215, 208, 179] },
        { m: 1900, rgb: [199, 189, 161] },
        { m: 3200, rgb: [238, 236, 228] },
      ],
    },
    dark: {
      seaTop: '#0d1d26', seaMid: '#122530', seaBot: '#0a1820',
      pattern: 'rgba(124, 178, 204, 0.12)',
      bathy: ['rgba(30, 66, 86, 0.28)', 'rgba(42, 86, 110, 0.34)', 'rgba(58, 110, 138, 0.38)'],
      neighbor: '#16252c', neighborLine: 'rgba(84, 124, 146, 0.40)',
      border: '#6db5cf', ink: '#e7dfd0', accent: '#e0674c', accent2: '#5ea7c7', foliage: '#528f6a', blossom: '#f0a5b0',
      contourMajor: 'rgba(164, 210, 228, 0.30)', contourMinor: 'rgba(138, 186, 206, 0.16)',
      hypso: [
        { m: 0, rgb: [27, 49, 58] },
        { m: 350, rgb: [35, 62, 70] },
        { m: 950, rgb: [46, 74, 80] },
        { m: 1900, rgb: [62, 88, 92] },
        { m: 3200, rgb: [108, 134, 142] },
      ],
    },
    landmarks: ['torii', 'castle', 'sakura', 'pagoda', 'pine', 'zenbridge', 'fuji', 'sakura', 'castle', 'pine', 'pagoda', 'torii'],
  },
  minhwa: {
    label: 'Seni 2D Minhwa · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'ripples',
    light: {
      seaTop: '#c9ddde', seaMid: '#d6e6e6', seaBot: '#c2d7d9',
      pattern: 'rgba(34, 84, 84, 0.15)',
      bathy: ['rgba(154, 194, 194, 0.34)', 'rgba(134, 180, 182, 0.42)', 'rgba(114, 166, 168, 0.46)'],
      neighbor: '#eee8d8', neighborLine: 'rgba(148, 138, 118, 0.54)',
      border: '#1f5550', ink: '#223638', accent: '#bd4a34', accent2: '#236e66', foliage: '#3e7355', blossom: '#e08d98',
      contourMajor: 'rgba(34, 82, 76, 0.32)', contourMinor: 'rgba(46, 94, 88, 0.17)',
      hypso: [
        { m: 0, rgb: [224, 232, 212] },
        { m: 320, rgb: [211, 222, 198] },
        { m: 850, rgb: [222, 216, 188] },
        { m: 1700, rgb: [204, 193, 164] },
        { m: 2800, rgb: [232, 229, 220] },
      ],
    },
    dark: {
      seaTop: '#0d2021', seaMid: '#11292a', seaBot: '#0a1a1b',
      pattern: 'rgba(128, 192, 188, 0.12)',
      bathy: ['rgba(28, 70, 72, 0.26)', 'rgba(38, 92, 92, 0.32)', 'rgba(54, 116, 114, 0.38)'],
      neighbor: '#152726', neighborLine: 'rgba(84, 132, 128, 0.40)',
      border: '#66c2b8', ink: '#e8e4d8', accent: '#df6c53', accent2: '#53b8ac', foliage: '#4e916d', blossom: '#eb9aa6',
      contourMajor: 'rgba(154, 214, 206, 0.30)', contourMinor: 'rgba(130, 190, 184, 0.16)',
      hypso: [
        { m: 0, rgb: [24, 54, 52] },
        { m: 320, rgb: [32, 68, 63] },
        { m: 850, rgb: [44, 80, 73] },
        { m: 1700, rgb: [58, 94, 84] },
        { m: 2800, rgb: [96, 128, 120] },
      ],
    },
    landmarks: ['hanok', 'inkpeak', 'pine', 'pagoda', 'sakura', 'hanok', 'inkpeak', 'pine', 'pagoda', 'hanok', 'inkpeak', 'pine'],
  },
  shanshui: {
    label: 'Seni 2D Shan-Shui · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'ripples',
    light: {
      seaTop: '#d0e0dc', seaMid: '#dbe8e4', seaBot: '#c6d8d4',
      pattern: 'rgba(38, 78, 70, 0.14)',
      bathy: ['rgba(164, 198, 190, 0.34)', 'rgba(146, 184, 176, 0.42)', 'rgba(126, 170, 162, 0.46)'],
      neighbor: '#efe9d8', neighborLine: 'rgba(152, 142, 120, 0.54)',
      border: '#245244', ink: '#22352f', accent: '#b83f2c', accent2: '#376b5a', foliage: '#457053', blossom: '#d89c6a',
      contourMajor: 'rgba(38, 78, 66, 0.32)', contourMinor: 'rgba(50, 90, 78, 0.17)',
      hypso: [
        { m: 0, rgb: [228, 232, 212] },
        { m: 400, rgb: [215, 223, 200] },
        { m: 1200, rgb: [223, 216, 188] },
        { m: 2600, rgb: [206, 194, 168] },
        { m: 4500, rgb: [238, 236, 228] },
      ],
    },
    dark: {
      seaTop: '#0d1f1c', seaMid: '#122824', seaBot: '#0a1917',
      pattern: 'rgba(132, 188, 174, 0.12)',
      bathy: ['rgba(28, 68, 60, 0.26)', 'rgba(38, 88, 78, 0.32)', 'rgba(52, 112, 98, 0.38)'],
      neighbor: '#162722', neighborLine: 'rgba(84, 130, 114, 0.40)',
      border: '#66bf9c', ink: '#e9e3d5', accent: '#dc624c', accent2: '#5cb494', foliage: '#4c8c68', blossom: '#e5a874',
      contourMajor: 'rgba(162, 216, 196, 0.30)', contourMinor: 'rgba(136, 190, 172, 0.16)',
      hypso: [
        { m: 0, rgb: [24, 54, 46] },
        { m: 400, rgb: [33, 68, 57] },
        { m: 1200, rgb: [45, 82, 68] },
        { m: 2600, rgb: [60, 96, 80] },
        { m: 4500, rgb: [104, 136, 122] },
      ],
    },
    landmarks: ['pagoda', 'karst', 'bamboo', 'greatwall', 'pine', 'pagoda', 'karst', 'bamboo', 'greatwall', 'karst', 'pagoda', 'pine'],
  },
  nusantara: {
    label: 'Seni 2D Nusantara · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'batik',
    light: {
      seaTop: '#c4e0de', seaMid: '#d1e8e5', seaBot: '#bbd8d6',
      pattern: 'rgba(26, 92, 86, 0.15)',
      bathy: ['rgba(146, 198, 194, 0.36)', 'rgba(126, 184, 180, 0.44)', 'rgba(104, 170, 166, 0.50)'],
      neighbor: '#efe9d8', neighborLine: 'rgba(150, 138, 116, 0.54)',
      border: '#195442', ink: '#26362e', accent: '#b45c2c', accent2: '#1f7a6c', foliage: '#35734b', blossom: '#d99a3c',
      contourMajor: 'rgba(30, 84, 62, 0.34)', contourMinor: 'rgba(42, 96, 74, 0.18)',
      hypso: [
        { m: 0, rgb: [212, 230, 202] },
        { m: 320, rgb: [197, 220, 186] },
        { m: 900, rgb: [219, 218, 184] },
        { m: 1850, rgb: [208, 192, 160] },
        { m: 3200, rgb: [230, 224, 212] },
      ],
    },
    dark: {
      seaTop: '#0b201f', seaMid: '#0f2928', seaBot: '#091a1a',
      pattern: 'rgba(110, 192, 184, 0.12)',
      bathy: ['rgba(24, 72, 70, 0.28)', 'rgba(34, 94, 90, 0.34)', 'rgba(48, 118, 112, 0.40)'],
      neighbor: '#142721', neighborLine: 'rgba(78, 128, 112, 0.40)',
      border: '#5dc9a2', ink: '#ece5d6', accent: '#de8047', accent2: '#48b8a6', foliage: '#499966', blossom: '#ebb55a',
      contourMajor: 'rgba(156, 220, 192, 0.32)', contourMinor: 'rgba(128, 194, 168, 0.17)',
      hypso: [
        { m: 0, rgb: [22, 56, 44] },
        { m: 320, rgb: [30, 72, 55] },
        { m: 900, rgb: [44, 86, 66] },
        { m: 1850, rgb: [60, 98, 76] },
        { m: 3200, rgb: [98, 128, 112] },
      ],
    },
    landmarks: ['candi', 'volcano', 'palm', 'rumahadat', 'phinisi', 'candi', 'palm', 'volcano', 'rumahadat', 'phinisi', 'candi', 'palm'],
  },
  mekong: {
    label: 'Seni 2D Stupa & Mekong · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'batik',
    light: {
      seaTop: '#c9e0dc', seaMid: '#d5e8e4', seaBot: '#c0d9d5',
      pattern: 'rgba(30, 88, 78, 0.14)',
      bathy: ['rgba(150, 196, 188, 0.34)', 'rgba(132, 182, 174, 0.42)', 'rgba(112, 168, 160, 0.48)'],
      neighbor: '#efe8d6', neighborLine: 'rgba(150, 138, 116, 0.54)',
      border: '#1d5642', ink: '#26352c', accent: '#be8422', accent2: '#b34b30', foliage: '#3b754a', blossom: '#e2a93b',
      contourMajor: 'rgba(34, 84, 62, 0.33)', contourMinor: 'rgba(46, 96, 74, 0.18)',
      hypso: [
        { m: 0, rgb: [215, 230, 202] },
        { m: 300, rgb: [202, 221, 187] },
        { m: 850, rgb: [226, 220, 186] },
        { m: 1750, rgb: [212, 198, 164] },
        { m: 3000, rgb: [232, 226, 214] },
      ],
    },
    dark: {
      seaTop: '#0b201d', seaMid: '#102925', seaBot: '#091a18',
      pattern: 'rgba(122, 190, 174, 0.12)',
      bathy: ['rgba(26, 70, 62, 0.28)', 'rgba(36, 92, 82, 0.34)', 'rgba(50, 114, 102, 0.40)'],
      neighbor: '#142721', neighborLine: 'rgba(82, 128, 112, 0.40)',
      border: '#63c69d', ink: '#eee6d4', accent: '#e5ae49', accent2: '#d96f52', foliage: '#4d9664', blossom: '#f0be5e',
      contourMajor: 'rgba(164, 218, 192, 0.31)', contourMinor: 'rgba(136, 192, 168, 0.16)',
      hypso: [
        { m: 0, rgb: [23, 56, 44] },
        { m: 300, rgb: [32, 70, 54] },
        { m: 850, rgb: [46, 84, 65] },
        { m: 1750, rgb: [62, 96, 75] },
        { m: 3000, rgb: [100, 130, 112] },
      ],
    },
    landmarks: ['wat', 'terraces', 'palm', 'stupa', 'inkpeak', 'wat', 'palm', 'terraces', 'stupa', 'palm', 'wat', 'stupa'],
  },
  silkroad: {
    label: 'Seni 2D Jalur Sutra · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'nautical',
    light: {
      seaTop: '#cfdce0', seaMid: '#dbe5e8', seaBot: '#c6d5da',
      pattern: 'rgba(42, 78, 98, 0.14)',
      bathy: ['rgba(160, 188, 198, 0.34)', 'rgba(142, 174, 186, 0.42)', 'rgba(122, 160, 174, 0.48)'],
      neighbor: '#f0e9d8', neighborLine: 'rgba(154, 140, 116, 0.56)',
      border: '#255568', ink: '#382c21', accent: '#246b8a', accent2: '#b8612a', foliage: '#4a6e4c', blossom: '#d49a3a',
      contourMajor: 'rgba(84, 66, 44, 0.32)', contourMinor: 'rgba(98, 78, 54, 0.17)',
      hypso: [
        { m: 0, rgb: [224, 230, 206] },
        { m: 450, rgb: [232, 224, 194] },
        { m: 1200, rgb: [226, 211, 178] },
        { m: 2400, rgb: [212, 191, 158] },
        { m: 4200, rgb: [240, 236, 228] },
      ],
    },
    dark: {
      seaTop: '#0e1d22', seaMid: '#13252b', seaBot: '#0b181d',
      pattern: 'rgba(130, 178, 196, 0.11)',
      bathy: ['rgba(30, 64, 78, 0.28)', 'rgba(42, 84, 100, 0.34)', 'rgba(56, 108, 126, 0.40)'],
      neighbor: '#182421', neighborLine: 'rgba(96, 126, 114, 0.40)',
      border: '#68b9cc', ink: '#efe6d5', accent: '#4eb2cf', accent2: '#df8548', foliage: '#548c62', blossom: '#e8b354',
      contourMajor: 'rgba(208, 192, 160, 0.30)', contourMinor: 'rgba(182, 166, 138, 0.16)',
      hypso: [
        { m: 0, rgb: [30, 54, 44] },
        { m: 450, rgb: [42, 64, 52] },
        { m: 1200, rgb: [56, 74, 59] },
        { m: 2400, rgb: [74, 88, 71] },
        { m: 4200, rgb: [118, 132, 122] },
      ],
    },
    landmarks: ['iwan', 'himalaya', 'cypress', 'minaret', 'citadel', 'iwan', 'himalaya', 'cypress', 'minaret', 'himalaya', 'iwan', 'citadel'],
  },
  samarkand: {
    label: 'Seni 2D Samarkand · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'nautical',
    light: {
      seaTop: '#c8dfe0', seaMid: '#d5e7e8', seaBot: '#bed8da',
      pattern: 'rgba(28, 92, 102, 0.14)',
      bathy: ['rgba(150, 192, 196, 0.34)', 'rgba(130, 178, 184, 0.42)', 'rgba(110, 164, 170, 0.48)'],
      neighbor: '#f0ead9', neighborLine: 'rgba(154, 140, 116, 0.56)',
      border: '#1d6974', ink: '#342c22', accent: '#1b7f8c', accent2: '#bf7c26', foliage: '#4a7254', blossom: '#d9a13c',
      contourMajor: 'rgba(78, 66, 46, 0.32)', contourMinor: 'rgba(92, 78, 56, 0.17)',
      hypso: [
        { m: 0, rgb: [232, 226, 199] },
        { m: 450, rgb: [224, 217, 186] },
        { m: 1300, rgb: [217, 203, 172] },
        { m: 2600, rgb: [204, 188, 158] },
        { m: 4400, rgb: [239, 236, 228] },
      ],
    },
    dark: {
      seaTop: '#0c1f22', seaMid: '#11282c', seaBot: '#09191c',
      pattern: 'rgba(118, 188, 196, 0.11)',
      bathy: ['rgba(26, 68, 76, 0.28)', 'rgba(38, 88, 98, 0.34)', 'rgba(52, 112, 124, 0.40)'],
      neighbor: '#172524', neighborLine: 'rgba(90, 128, 124, 0.40)',
      border: '#57c4cc', ink: '#f0e7d6', accent: '#42bfcc', accent2: '#e2a046', foliage: '#52906a', blossom: '#ecb85a',
      contourMajor: 'rgba(196, 188, 158, 0.30)', contourMinor: 'rgba(170, 164, 138, 0.16)',
      hypso: [
        { m: 0, rgb: [33, 56, 49] },
        { m: 450, rgb: [44, 67, 57] },
        { m: 1300, rgb: [58, 78, 65] },
        { m: 2600, rgb: [74, 90, 76] },
        { m: 4400, rgb: [116, 134, 126] },
      ],
    },
    landmarks: ['iwan', 'yurt', 'himalaya', 'minaret', 'cypress', 'yurt', 'iwan', 'himalaya', 'cypress', 'yurt', 'iwan', 'minaret'],
  },
  levant: {
    label: 'Seni 2D Kartografi Timur Tengah · Peta Negara · Geser Kiri–Kanan',
    seaPattern: 'nautical',
    light: {
      seaTop: '#c9dce2', seaMid: '#d6e5ea', seaBot: '#c0d5dc',
      pattern: 'rgba(34, 78, 102, 0.15)',
      bathy: ['rgba(154, 188, 200, 0.34)', 'rgba(136, 174, 188, 0.42)', 'rgba(116, 160, 176, 0.48)'],
      neighbor: '#f1ead9', neighborLine: 'rgba(156, 140, 114, 0.56)',
      border: '#25546e', ink: '#382a1e', accent: '#235c82', accent2: '#ba5e29', foliage: '#497349', blossom: '#d89b3b',
      contourMajor: 'rgba(92, 68, 42, 0.31)', contourMinor: 'rgba(108, 82, 54, 0.16)',
      hypso: [
        { m: 0, rgb: [238, 228, 200] },
        { m: 400, rgb: [232, 217, 184] },
        { m: 1000, rgb: [222, 203, 169] },
        { m: 2000, rgb: [208, 186, 152] },
        { m: 3500, rgb: [234, 228, 216] },
      ],
    },
    dark: {
      seaTop: '#0d1d24', seaMid: '#12252e', seaBot: '#0a181e',
      pattern: 'rgba(126, 178, 202, 0.11)',
      bathy: ['rgba(28, 64, 82, 0.28)', 'rgba(40, 84, 106, 0.34)', 'rgba(54, 108, 132, 0.40)'],
      neighbor: '#182422', neighborLine: 'rgba(96, 126, 118, 0.40)',
      border: '#66b5d4', ink: '#f2e8d6', accent: '#53a9cf', accent2: '#e28347', foliage: '#549160', blossom: '#ebb556',
      contourMajor: 'rgba(214, 192, 156, 0.30)', contourMinor: 'rgba(186, 166, 134, 0.16)',
      hypso: [
        { m: 0, rgb: [38, 56, 46] },
        { m: 400, rgb: [49, 66, 54] },
        { m: 1000, rgb: [62, 76, 61] },
        { m: 2000, rgb: [78, 90, 72] },
        { m: 3500, rgb: [116, 130, 118] },
      ],
    },
    landmarks: ['archdome', 'dunes', 'palm', 'minaret', 'citadel', 'dunes', 'archdome', 'palm', 'minaret', 'dunes', 'archdome', 'citadel'],
  },
};

function resolveArtKey(countryId = '', region = '') {
  return getCountryWorldSpec(countryId, region).art || 'silkroad';
}

function customizeLandmarks(artKey, countryId = '', region = '') {
  return getCountryWorldSpec(countryId, region).landmarks || [];
}

// Progressive sequential unlock: at 0/10 stars -> maxUnlocked = 0 (Pos 02..10 veiled by clouds).
export function getMaxUnlockedStopIdx(doneStars = []) {
  for (let i = 0; i < PANORAMA_POINTS.length; i++) {
    if (!doneStars.includes(i)) return i;
  }
  return PANORAMA_POINTS.length - 1;
}

export function getCountrySceneryTheme(countryId, region = '') {
  return resolveArtKey(countryId, region);
}

export function getSceneryThemeLabel(themeKey = 'silkroad') {
  const base = ART_PROFILES[themeKey]?.label || 'Seni 2D Kartografi · Peta Negara · Geser Kiri–Kanan';
  return base.replace('Geser Kiri–Kanan', 'Awan Bertahap');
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

// Sweeping zoomed-in asphalt highway SVG spanning the 2760px illustrated 2D cartographic world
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
        <ellipse cx="26" cy="18" rx="22" ry="11" fill="rgba(10,22,18,.38)"/>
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
// HAND-CRAFTED 2D ILLUSTRATED CULTURAL LANDMARKS & SEA PATTERNS
// (Crisp woodblock / editorial line-art with layered highlights & ink strokes)
// =========================================================================
let cachedPaperPatternCanvas = null;
function getPaperGrainCanvas() {
  if (cachedPaperPatternCanvas) return cachedPaperPatternCanvas;
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < 128 * 128; i++) {
    const s = Math.sin(i * 12.9898 + (i % 128) * 78.233) * 43758.5453;
    const f = s - Math.floor(s);
    const v = f > 0.5 ? 255 : 42;
    const off = i * 4;
    d[off] = v;
    d[off + 1] = v - (f > 0.5 ? 4 : 6);
    d[off + 2] = v - (f > 0.5 ? 14 : 10);
    d[off + 3] = Math.round(6 + f * 9);
  }
  ctx.putImageData(img, 0, 0);
  cachedPaperPatternCanvas = cv;
  return cv;
}

function drawSeaPattern(ctx, vw, vh, scrollX, patternType, strokeColor) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.05;
  ctx.beginPath();

  if (patternType === 'seigaiha') {
    // Traditional Japanese Seigaiha concentric wave arcs
    const r = 24;
    const stepX = r * 2;
    const stepY = r * 0.72;
    const startCol = Math.floor((scrollX - stepX) / stepX);
    const endCol = Math.ceil((scrollX + vw + stepX) / stepX);
    for (let row = 0; row * stepY < vh + r * 2; row++) {
      const oy = row * stepY;
      const shift = (row % 2) * r;
      for (let col = startCol; col <= endCol; col++) {
        const ox = col * stepX + shift - scrollX;
        for (const rr of [r, r * 0.66, r * 0.34]) {
          ctx.moveTo(ox - rr, oy);
          ctx.arc(ox, oy, rr, Math.PI, 0, false);
        }
      }
    }
  } else if (patternType === 'batik') {
    // Flowing Nusantara / Mekong scalloped wave scrolls
    const waveW = 54;
    const rowH = 28;
    const offset = -(scrollX % waveW);
    for (let y = 18; y < vh + rowH; y += rowH) {
      const stagger = ((Math.round(y / rowH) % 2) * waveW) * 0.5;
      for (let x = offset - waveW; x < vw + waveW; x += waveW) {
        const px = x + stagger;
        ctx.moveTo(px, y);
        ctx.bezierCurveTo(px + 14, y - 9, px + 26, y - 9, px + 36, y);
        ctx.bezierCurveTo(px + 42, y + 5, px + 48, y + 5, px + 54, y);
      }
    }
  } else if (patternType === 'nautical') {
    // Classical cartographic engraving wave dashes & astrolabe rhumb lines
    const stepX = 68;
    const stepY = 26;
    const offset = -(scrollX % stepX);
    for (let y = 16; y < vh; y += stepY) {
      const shift = ((Math.round(y / stepY) % 2) * 34);
      for (let x = offset - stepX; x < vw + stepX; x += stepX) {
        const px = x + shift;
        ctx.moveTo(px, y);
        ctx.quadraticCurveTo(px + 12, y - 3.5, px + 24, y);
      }
    }
  } else {
    // Shan-Shui / Minhwa ink-wash water ripples
    const stepX = 82;
    const stepY = 28;
    const offset = -(scrollX % stepX);
    for (let y = 18; y < vh; y += stepY) {
      const shift = ((Math.round(y / stepY) % 2) * 41);
      for (let x = offset - stepX; x < vw + stepX; x += stepX) {
        const px = x + shift;
        ctx.moveTo(px, y);
        ctx.bezierCurveTo(px + 16, y - 4, px + 32, y + 4, px + 48, y);
      }
    }
  }

  ctx.stroke();
  ctx.restore();
}

// =========================================================================
// REAL GEOJSON + ELEVATION DATA LOADER (CACHED ONCE PER SESSION)
// =========================================================================
function createElevationSampler({ bounds: [west, south, east, north], width, height, elevation }) {
  const bin = atob(elevation);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const read = (ix, iy) => view.getInt16((iy * width + ix) * 2, true);
  return (lon, lat) => {
    const uLon = unwrapLongitude(lon);
    const fx = Math.max(0, Math.min(width - 1, ((uLon - west) / (east - west)) * (width - 1)));
    const fy = Math.max(0, Math.min(height - 1, ((north - lat) / (north - south)) * (height - 1)));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(width - 1, x0 + 1);
    const y1 = Math.min(height - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const top = read(x0, y0) * (1 - tx) + read(x1, y0) * tx;
    const bot = read(x0, y1) * (1 - tx) + read(x1, y1) * tx;
    return top * (1 - ty) + bot * ty;
  };
}

function collectGeoRings(collection) {
  const rings = [];
  for (const feature of collection?.features || []) {
    const geom = feature?.geometry;
    if (!geom) continue;
    const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
    for (const poly of polys) {
      for (const ring of poly) {
        if (!Array.isArray(ring) || ring.length < 4) continue;
        let anchor = 103;
        rings.push(ring.map(([lon, lat]) => {
          anchor = unwrapLongitude(lon, anchor);
          return [anchor, lat];
        }));
      }
    }
  }
  return rings;
}

let cartoPromise = null;
function loadCartographyData() {
  if (!cartoPromise) {
    cartoPromise = Promise.all([
      fetch(countriesUrl).then(r => (r.ok ? r.json() : null)),
      fetch(contextUrl).then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch(elevationUrl).then(r => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([adminData, contextData, elevData]) => {
      if (!adminData) throw new Error('Data GeoJSON Asia tidak tersedia.');
      const countryIndex = createCountryIndex(adminData);
      const countries = [];
      for (const feature of adminData.features || []) {
        const id = feature.properties?.id;
        if (!id) continue;
        const polygons = countryIndex.polygonsFor(id);
        const rings = countryIndex.ringsFor(id);
        let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
        let bestArea = -1;
        let labelLon = 0, labelLat = 0;
        for (const poly of polygons) {
          let a2 = 0, sx = 0, sy = 0;
          const ring = poly.outer;
          for (let i = 0; i < ring.length; i++) {
            const [lon, lat] = ring[i];
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
            sx += lon;
            sy += lat;
            if (i > 0) a2 += ring[i - 1][0] * lat - lon * ring[i - 1][1];
          }
          const area = Math.abs(a2) * 0.5;
          if (area > bestArea && ring.length) {
            bestArea = area;
            labelLon = sx / ring.length;
            labelLat = sy / ring.length;
          }
        }
        countries.push({ id, polygons, rings, minLon, maxLon, minLat, maxLat, labelLon, labelLat });
      }
      const contextRings = contextData ? collectGeoRings(contextData) : [];
      const sampleElev = elevData ? createElevationSampler(elevData) : () => 250;
      return { countries, countriesById: new Map(countries.map(c => [c.id, c])), contextRings, sampleElev };
    });
  }
  return cartoPromise;
}

// =========================================================================
// PRINCIPAL-AXIS LANDSCAPE PROJECTION & CRISP VECTOR CONTOUR EXTRACTION
// =========================================================================
function buildCountryProjection(record) {
  const parts = [];
  let maxArea = 0;
  for (const poly of record.polygons) {
    const ring = poly.outer;
    let a2 = 0, sx = 0, sy = 0;
    for (let i = 0; i < ring.length; i++) {
      const [lon, lat] = ring[i];
      sx += lon;
      sy += lat;
      if (i > 0) a2 += ring[i - 1][0] * lat - lon * ring[i - 1][1];
    }
    const area = Math.abs(a2) * 0.5;
    if (area > maxArea) maxArea = area;
    parts.push({ ring, area, cx: sx / ring.length, cy: sy / ring.length });
  }
  const mainParts = parts.filter(p => p.area >= maxArea * 0.03);
  const chosen = mainParts.length ? mainParts : parts;

  let wSum = 0, meanLon = 0, meanLat = 0;
  for (const p of chosen) {
    const w = Math.max(p.area, 1e-4);
    wSum += w;
    meanLon += p.cx * w;
    meanLat += p.cy * w;
  }
  meanLon /= wSum || 1;
  meanLat /= wSum || 1;
  const cosLat = Math.max(0.35, Math.cos((meanLat * Math.PI) / 180));

  let sXX = 0, sYY = 0, sXY = 0, count = 0;
  for (const p of chosen) {
    for (const [lon, lat] of p.ring) {
      const lx = (lon - meanLon) * cosLat;
      const ly = -(lat - meanLat);
      sXX += lx * lx;
      sYY += ly * ly;
      sXY += lx * ly;
      count += 1;
    }
  }
  let theta = count > 2 ? 0.5 * Math.atan2(2 * sXY, sXX - sYY) : 0;
  while (theta > Math.PI / 2) theta -= Math.PI;
  while (theta < -Math.PI / 2) theta += Math.PI;
  const maxRot = (72 * Math.PI) / 180;
  if (theta > maxRot) theta = maxRot;
  if (theta < -maxRot) theta = -maxRot;

  const cosT = Math.cos(-theta);
  const sinT = Math.sin(-theta);

  const toUV = (lon, lat) => {
    const uLon = unwrapLongitude(lon, meanLon);
    const lx = (uLon - meanLon) * cosLat;
    const ly = -(lat - meanLat);
    return [lx * cosT - ly * sinT, lx * sinT + ly * cosT];
  };

  let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
  for (const p of chosen) {
    for (const [lon, lat] of p.ring) {
      const [u, v] = toUV(lon, lat);
      if (u < uMin) uMin = u;
      if (u > uMax) uMax = u;
      if (v < vMin) vMin = v;
      if (v > vMax) vMax = v;
    }
  }

  const uSpan = Math.max(0.06, uMax - uMin);
  const uMid = (uMin + uMax) * 0.5;
  const vMid = (vMin + vMax) * 0.5;
  const scale = 3500 / uSpan;
  const worldCenterX = PANORAMA_W * 0.5;
  const worldCenterY = PANORAMA_H * 0.5;

  const projectWorld = (lon, lat) => {
    const [u, v] = toUV(lon, lat);
    return [worldCenterX + (u - uMid) * scale, worldCenterY + (v - vMid) * scale];
  };

  const unprojectWorld = (wx, wy) => {
    const u = (wx - worldCenterX) / scale + uMid;
    const v = (wy - worldCenterY) / scale + vMid;
    const lx = u * cosT + v * sinT;
    const ly = -u * sinT + v * cosT;
    return [meanLon + lx / cosLat, meanLat - ly];
  };

  return { meanLon, meanLat, cosLat, theta, scale, kmPerPx: 111.32 / scale, projectWorld, unprojectWorld };
}

function evalHypsoRgb(meters, stops) {
  const m = Math.max(0, meters);
  if (m <= stops[0].m) return stops[0].rgb;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (m <= b.m) {
      const t = (m - a.m) / (b.m - a.m);
      return [
        Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * t),
        Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * t),
        Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * t),
      ];
    }
  }
  return stops[stops.length - 1].rgb;
}

function extractContours(grid, cols, rows, levels, x0, y0, cellW, cellH) {
  const out = [];
  for (let li = 0; li < levels.length; li++) {
    const level = levels[li];
    const segments = [];
    const interp = (a, b, va, vb) => {
      const d = vb - va;
      if (Math.abs(d) < 1e-6) return (a + b) * 0.5;
      return a + ((level - va) / d) * (b - a);
    };
    for (let r = 0; r < rows - 1; r++) {
      const rowOff = r * cols;
      const nextOff = (r + 1) * cols;
      const py0 = y0 + r * cellH;
      const py1 = py0 + cellH;
      for (let c = 0; c < cols - 1; c++) {
        const vTL = grid[rowOff + c];
        const vTR = grid[rowOff + c + 1];
        const vBR = grid[nextOff + c + 1];
        const vBL = grid[nextOff + c];
        let mask = 0;
        if (vTL >= level) mask |= 8;
        if (vTR >= level) mask |= 4;
        if (vBR >= level) mask |= 2;
        if (vBL >= level) mask |= 1;
        if (mask === 0 || mask === 15) continue;

        const px0 = x0 + c * cellW;
        const px1 = px0 + cellW;
        const top = [interp(px0, px1, vTL, vTR), py0];
        const right = [px1, interp(py0, py1, vTR, vBR)];
        const bottom = [interp(px0, px1, vBL, vBR), py1];
        const left = [px0, interp(py0, py1, vTL, vBL)];

        switch (mask) {
          case 1: case 14: segments.push(left, bottom); break;
          case 2: case 13: segments.push(bottom, right); break;
          case 3: case 12: segments.push(left, right); break;
          case 4: case 11: segments.push(top, right); break;
          case 5: segments.push(left, top, bottom, right); break;
          case 6: case 9: segments.push(top, bottom); break;
          case 7: case 8: segments.push(left, top); break;
          case 10: segments.push(left, bottom, top, right); break;
          default: break;
        }
      }
    }
    if (segments.length) out.push({ level, isMajor: li % 2 === 0, segments });
  }
  return out;
}

function buildElevationLayers(proj, sampleElev, profile) {
  const padY = 260;
  const cols = 138;
  const rows = 54;
  const x0 = 0;
  const y0 = -padY;
  const totalW = PANORAMA_W;
  const totalH = PANORAMA_H + padY * 2;
  const cellW = totalW / (cols - 1);
  const cellH = totalH / (rows - 1);

  const grid = new Float32Array(cols * rows);
  let minE = Infinity;
  let maxE = -Infinity;
  for (let r = 0; r < rows; r++) {
    const wy = y0 + r * cellH;
    for (let c = 0; c < cols; c++) {
      const wx = x0 + c * cellW;
      const [lon, lat] = proj.unprojectWorld(wx, wy);
      const elev = Math.max(0, sampleElev(lon, lat));
      grid[r * cols + c] = elev;
      if (elev < minE) minE = elev;
      if (elev > maxE) maxE = elev;
    }
  }

  const tmp = new Float32Array(cols * rows);
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let sum = 0, n = 0;
        for (let dr = -1; dr <= 1; dr++) {
          const rr = r + dr;
          if (rr < 0 || rr >= rows) continue;
          for (let dc = -1; dc <= 1; dc++) {
            const cc = c + dc;
            if (cc < 0 || cc >= cols) continue;
            sum += grid[rr * cols + cc];
            n += 1;
          }
        }
        tmp[r * cols + c] = sum / n;
      }
    }
    grid.set(tmp);
  }

  const makeFillCanvas = stops => {
    const cv = document.createElement('canvas');
    cv.width = cols;
    cv.height = rows;
    const cx = cv.getContext('2d');
    const img = cx.createImageData(cols, rows);
    const data = img.data;
    for (let i = 0; i < grid.length; i++) {
      const [r, g, b] = evalHypsoRgb(grid[i], stops);
      const off = i * 4;
      data[off] = r;
      data[off + 1] = g;
      data[off + 2] = b;
      data[off + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return cv;
  };

  const span = Math.max(100, maxE - minE);
  let step = 250;
  if (span < 350) step = 60;
  else if (span < 900) step = 150;
  else if (span < 2000) step = 300;
  else if (span < 3800) step = 500;
  else step = 750;

  const levels = [];
  const startLevel = Math.max(step, Math.ceil(minE / step) * step);
  for (let lv = startLevel; lv < maxE - step * 0.25 && levels.length < 10; lv += step) {
    levels.push(lv);
  }

  return {
    x0,
    y0,
    totalW,
    totalH,
    lightFill: makeFillCanvas(profile.light.hypso),
    darkFill: makeFillCanvas(profile.dark.hypso),
    contours: extractContours(grid, cols, rows, levels, x0, y0, cellW, cellH),
    isFlat: span < 160,
  };
}

function ringsToWorldPath2D(rings, projectWorld) {
  const path = new Path2D();
  for (const ring of rings) {
    if (!ring || ring.length < 3) continue;
    let started = false;
    let prevX = -99999;
    let prevY = -99999;
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = projectWorld(ring[i][0], ring[i][1]);
      if (started && i < ring.length - 1 && Math.hypot(x - prevX, y - prevY) < 0.7) continue;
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

// Curated landmark vignette anchors staggered gracefully above & below the 10-stop highway
const LANDMARK_SLOTS = [
  { x: 265, y: 118, scale: 1.08 },
  { x: 465, y: 146, scale: 1.06 },
  { x: 455, y: 422, scale: 1.00 },
  { x: 760, y: 416, scale: 1.06 },
  { x: 890, y: 122, scale: 1.06 },
  { x: 1165, y: 126, scale: 1.10 },
  { x: 1425, y: 416, scale: 1.08 },
  { x: 1620, y: 124, scale: 1.10 },
  { x: 1865, y: 420, scale: 1.05 },
  { x: 2135, y: 416, scale: 1.08 },
  { x: 2305, y: 126, scale: 1.10 },
  { x: 2560, y: 420, scale: 1.05 },
  { x: 2820, y: 128, scale: 1.08 },
  { x: 3120, y: 124, scale: 1.10 },
  { x: 3440, y: 414, scale: 1.08 },
];

function niceScaleKm(kmPerPx) {
  const targetKm = kmPerPx * 116;
  const steps = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  let best = steps[0];
  for (const s of steps) {
    if (s <= targetKm * 1.28) best = s;
  }
  return { km: best, px: Math.max(46, Math.min(148, Math.round(best / kmPerPx))) };
}

function chooseGraticuleStep(kmPerPx) {
  const degPer160Px = (kmPerPx * 160) / 111.32;
  if (degPer160Px < 0.45) return 0.5;
  if (degPer160Px < 1.1) return 1;
  if (degPer160Px < 2.4) return 2;
  if (degPer160Px < 5.5) return 5;
  return 10;
}

function formatCoordTick(val, isLat) {
  const abs = Math.abs(val);
  const str = Number.isInteger(abs) ? `${abs}°` : `${abs.toFixed(1)}°`;
  if (isLat) return `${str} ${val >= 0 ? 'U' : 'S'}`;
  return `${str} ${val >= 0 ? 'T' : 'B'}`;
}

// =========================================================================
// INTERACTIVE 2D CULTURAL ART MAP + PANNING + GLIDING CAMPER + CLOUDS
// =========================================================================
export function attachZoomPanoramaController(host, {
  countryId = 'JPN',
  countryName = '',
  region = '',
  capitalName = '',
  capitalLon = null,
  capitalLat = null,
  neighborNames = {},
  doneStars = [],
  selectedStopIdx = 0,
}) {
  if (!host) return { update() {}, panToStop() {}, panBy() {}, dispose() {} };
  const scroller = host.querySelector('[data-qt-pan-scroll]');
  const world = host.querySelector('[data-qt-pan-world]');
  const track = host.querySelector('[data-qt-highway-track]');
  const cruiser = host.querySelector('[data-qt-cruiser]');
  const mapCanvas = host.querySelector('[data-qt-map-canvas]');
  const cloudCanvas = host.querySelector('[data-qt-cloud-canvas]');
  const scaleEl = host.querySelector('[data-qt-map-scale]');
  const northNeedle = host.querySelector('[data-qt-north-needle]');
  if (!scroller || !world) return { update() {}, panToStop() {}, panBy() {}, dispose() {} };

  const artKey = resolveArtKey(countryId, region);
  const profile = ART_PROFILES[artKey] || ART_PROFILES.silkroad;
  const landmarkKinds = customizeLandmarks(artKey, countryId, region);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDarkNow = () => document.documentElement.getAttribute('data-theme') === 'dark';

  let disposed = false;
  let rafId = 0;
  let curDoneStars = [...doneStars];
  let curSelectedIdx = selectedStopIdx;
  let maxUnlocked = getMaxUnlockedStopIdx(curDoneStars);

  function frontierFor(unlockedIdx) {
    if (unlockedIdx >= PANORAMA_POINTS.length - 1 && curDoneStars.includes(PANORAMA_POINTS.length - 1)) {
      return PANORAMA_W + 420;
    }
    const curPt = PANORAMA_POINTS[Math.min(PANORAMA_POINTS.length - 1, unlockedIdx)];
    const nextPt = PANORAMA_POINTS[Math.min(PANORAMA_POINTS.length - 1, unlockedIdx + 1)];
    if (unlockedIdx >= PANORAMA_POINTS.length - 1) {
      return PANORAMA_W + 380;
    }
    return curPt.x + (nextPt.x - curPt.x) * 0.50;
  }

  let frontierX = frontierFor(maxUnlocked);
  let targetFrontierX = frontierX;

  const cloudPuffs = [];
  for (let i = 0; i < 88; i++) {
    const col = i % 22;
    const row = Math.floor(i / 22);
    const seed = Math.sin(i * 12.9898) * 43758.5453;
    const frac = seed - Math.floor(seed);
    cloudPuffs.push({
      x: 380 + col * 158 + (frac - 0.5) * 86,
      yRatio: 0.10 + (row / 3) * 0.80 + (frac - 0.5) * 0.14,
      r: 86 + (i % 5) * 26,
      speed: 0.22 + (i % 4) * 0.08,
      phase: i * 1.17,
      layer: row % 3,
    });
  }

  let scene = null;
  let mapDirty = true;
  let lastDrawScroll = -1;
  let lastDrawDark = null;
  let lastDrawW = 0;
  let lastDrawH = 0;

  loadCartographyData()
    .then(data => {
      if (disposed) return;
      const target = data.countriesById.get(countryId) || data.countries[0];
      if (!target) return;
      const proj = buildCountryProjection(target);

      const corners = [
        proj.unprojectWorld(-280, -320),
        proj.unprojectWorld(PANORAMA_W + 280, -320),
        proj.unprojectWorld(-280, PANORAMA_H + 320),
        proj.unprojectWorld(PANORAMA_W + 280, PANORAMA_H + 320),
      ];
      let gMinLon = Infinity, gMaxLon = -Infinity, gMinLat = Infinity, gMaxLat = -Infinity;
      for (const [lo, la] of corners) {
        if (lo < gMinLon) gMinLon = lo;
        if (lo > gMaxLon) gMaxLon = lo;
        if (la < gMinLat) gMinLat = la;
        if (la > gMaxLat) gMaxLat = la;
      }

      const targetPath = ringsToWorldPath2D(target.rings, proj.projectWorld);

      const neighborItems = [];
      for (const c of data.countries) {
        if (c.id === target.id) continue;
        if (c.maxLon < gMinLon - 4 || c.minLon > gMaxLon + 4 || c.maxLat < gMinLat - 4 || c.minLat > gMaxLat + 4) {
          continue;
        }
        const path = ringsToWorldPath2D(c.rings, proj.projectWorld);
        const [lx, ly] = proj.projectWorld(c.labelLon, c.labelLat);
        neighborItems.push({
          id: c.id,
          name: (neighborNames[c.id] || c.id).toUpperCase(),
          path,
          lx,
          ly,
        });
      }

      const contextPath = ringsToWorldPath2D(data.contextRings, proj.projectWorld);
      const elevLayers = buildElevationLayers(proj, data.sampleElev, profile);

      const capLon = Number.isFinite(capitalLon) ? capitalLon : proj.meanLon;
      const capLat = Number.isFinite(capitalLat) ? capitalLat : proj.meanLat;
      const [capX, capY] = proj.projectWorld(capLon, capLat);

      // Snap every 2D cultural landmark strictly onto this country's real land polygon (never floating in the ocean!)
      // Sailboats (phinisi) stay strictly on open water outside land!
      const hitCanvas = document.createElement('canvas');
      hitCanvas.width = 2;
      hitCanvas.height = 2;
      const hitCtx = hitCanvas.getContext('2d');
      const roadYAt = x => {
        for (let s = 0; s < PANORAMA_POINTS.length - 1; s++) {
          const a = PANORAMA_POINTS[s];
          const b = PANORAMA_POINTS[s + 1];
          if (x >= a.x && x <= b.x) {
            const t = (x - a.x) / Math.max(1, b.x - a.x);
            return a.y + (b.y - a.y) * t;
          }
        }
        return x < PANORAMA_POINTS[0].x ? PANORAMA_POINTS[0].y : PANORAMA_POINTS[PANORAMA_POINTS.length - 1].y;
      };
      const isClearOfUi = (x, y, placed) => {
        if (y < 76 || y > PANORAMA_H - 78) return false;
        if (Math.abs(y - roadYAt(x)) < 54) return false;
        for (const p of PANORAMA_POINTS) {
          if (Math.hypot(x - p.x, y - p.y) < 104) return false;
        }
        for (const prev of placed) {
          if (Math.hypot(x - prev.x, y - prev.y) < 118) return false;
        }
        return true;
      };
      const isOnCountryLand = (x, y) => (
        hitCtx.isPointInPath(targetPath, x, y)
        && hitCtx.isPointInPath(targetPath, x - 14, y)
        && hitCtx.isPointInPath(targetPath, x + 14, y)
      );
      const isOnOpenSea = (x, y) => {
        if (hitCtx.isPointInPath(targetPath, x, y)) return false;
        if (hitCtx.isPointInPath(contextPath, x, y)) return false;
        for (const nb of neighborItems) {
          if (hitCtx.isPointInPath(nb.path, x, y)) return false;
        }
        return true;
      };

      const placedLandmarks = [];
      for (let i = 0; i < LANDMARK_SLOTS.length; i++) {
        const slot = LANDMARK_SLOTS[i];
        const spec = landmarkKinds[i % landmarkKinds.length];
        const kind = typeof spec === 'string' ? spec : spec.kind;
        const label = typeof spec === 'string' ? '' : (spec.label || '');
        const wantsSea = kind === 'phinisi' || kind === 'karstisles';
        const validFn = wantsSea ? isOnOpenSea : isOnCountryLand;

        let chosen = null;
        if (isClearOfUi(slot.x, slot.y, placedLandmarks) && validFn(slot.x, slot.y)) {
          chosen = { x: slot.x, y: slot.y };
        } else {
          const dxList = [0, 36, -36, 74, -74, 114, -114];
          const dyList = [0, -28, 28, -58, 58, -92, 92, -130, 130, -170, 170, -210, 210, -250, 250];
          outer: for (const dx of dxList) {
            const cx = slot.x + dx;
            if (cx < 90 || cx > PANORAMA_W - 90) continue;
            for (const dy of dyList) {
              const cy = slot.y + dy;
              if (isClearOfUi(cx, cy, placedLandmarks) && validFn(cx, cy)) {
                chosen = { x: cx, y: cy };
                break outer;
              }
            }
          }
        }
        if (chosen) {
          placedLandmarks.push({ x: chosen.x, y: chosen.y, scale: slot.scale, kind, label });
        }
      }

      // Populate organic background terrain clusters (rolling hills, groves, tiny hamlets, steppe tufts)
      // strictly inside the country's landmass so wide plains feel rich, textured, and alive!
      const placedClusters = [];
      const clusterKinds = ['hills', 'grove', 'hamlet', 'grass', 'hills', 'grove'];
      for (let ci = 0; ci < 32; ci++) {
        const seed1 = Math.sin(ci * 17.31 + countryId.charCodeAt(0) * 3.1) * 43758.5453;
        const f1 = seed1 - Math.floor(seed1);
        const seed2 = Math.sin(ci * 29.73 + 91.7) * 43758.5453;
        const f2 = seed2 - Math.floor(seed2);
        const cx = 130 + (ci / 31) * (PANORAMA_W - 260) + (f1 - 0.5) * 60;
        const cy = (ci % 2 === 0 ? 78 + f2 * 105 : 352 + f2 * 118);
        if (Math.abs(cy - roadYAt(cx)) < 50) continue;
        let blocked = false;
        for (const p of PANORAMA_POINTS) {
          if (Math.hypot(cx - p.x, cy - p.y) < 92) { blocked = true; break; }
        }
        if (blocked) continue;
        for (const lm of placedLandmarks) {
          if (Math.hypot(cx - lm.x, cy - lm.y) < 92) { blocked = true; break; }
        }
        if (blocked) continue;
        for (const cl of placedClusters) {
          if (Math.hypot(cx - cl.x, cy - cl.y) < 76) { blocked = true; break; }
        }
        if (blocked) continue;
        if (!isOnCountryLand(cx, cy)) continue;
        placedClusters.push({
          x: cx,
          y: cy,
          scale: 0.78 + f1 * 0.34,
          kind: clusterKinds[ci % clusterKinds.length],
        });
      }

      // Build organic meandering scenic river path & lush valley oasis patches inside the country
      const riverPts = [];
      const phase = (countryId.charCodeAt(0) + countryId.charCodeAt(1)) * 0.41;
      for (let rx = 120; rx <= PANORAMA_W - 120; rx += 170) {
        const ry = 270 + Math.sin(rx * 0.0026 + phase) * 145 + Math.cos(rx * 0.0054) * 34;
        riverPts.push([rx, ry]);
      }

      // Avoid capital label colliding with the asphalt highway
      let adjCapY = capY;
      const capRoadY = roadYAt(capX);
      if (Math.abs(adjCapY - capRoadY) < 34) {
        adjCapY = capRoadY > PANORAMA_H * 0.5 ? capRoadY - 40 : capRoadY + 40;
      }

      scene = {
        proj,
        targetPath,
        neighborItems,
        contextPath,
        elevLayers,
        placedLandmarks,
        placedClusters,
        riverPts,
        gMinLon,
        gMaxLon,
        gMinLat,
        gMaxLat,
        capX,
        capY: adjCapY,
        capitalLabel: capitalName ? capitalName.toUpperCase() : '',
        countryLabel: countryName ? countryName.toUpperCase() : '',
      };

      if (scaleEl) {
        const { km, px } = niceScaleKm(proj.kmPerPx);
        const barEl = scaleEl.querySelector('[data-qt-scale-bar]');
        const txtEl = scaleEl.querySelector('[data-qt-scale-label]');
        if (barEl) barEl.style.width = `${px}px`;
        if (txtEl) txtEl.textContent = `${km} km`;
        scaleEl.classList.add('is-ready');
      }
      if (northNeedle) {
        const deg = (-proj.theta * 180) / Math.PI;
        northNeedle.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }

      mapDirty = true;
    })
    .catch(() => {
      mapDirty = true;
    });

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

  function panToStop(idx, smooth = true) {
    const pt = PANORAMA_POINTS[Math.max(0, Math.min(PANORAMA_POINTS.length - 1, idx))];
    if (!pt) return;
    const vw = scroller.clientWidth || 1000;
    const desired = Math.max(0, Math.min(PANORAMA_W - vw, pt.x - vw * 0.36));
    scroller.scrollTo({ left: desired, behavior: smooth && !reducedMotion ? 'smooth' : 'auto' });
  }

  function panBy(deltaPx) {
    const vw = scroller.clientWidth || 1000;
    const next = Math.max(0, Math.min(PANORAMA_W - vw, scroller.scrollLeft + deltaPx));
    scroller.scrollTo({ left: next, behavior: reducedMotion ? 'auto' : 'smooth' });
  }

  panToStop(curSelectedIdx, false);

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

  const mapCtx = mapCanvas ? mapCanvas.getContext('2d') : null;
  const cloudCtx = cloudCanvas ? cloudCanvas.getContext('2d') : null;
  const mapCacheCanvas = document.createElement('canvas');
  const mapCacheCtx = mapCacheCanvas.getContext('2d');
  const paperPattern = mapCacheCtx ? mapCacheCtx.createPattern(getPaperGrainCanvas(), 'repeat') : null;
  let lastNow = performance.now();
  let elapsed = 0;

  // Deterministic living ambient actors (soaring birds, cultural wind/petals/leaves, water glints)
  const ambientBirds = Array.from({ length: 9 }, (_, i) => ({
    baseX: 160 + i * 405,
    yRatio: 0.14 + ((i * 37) % 66) / 100,
    speed: 18 + (i % 3) * 7,
    phase: i * 1.9,
    scale: 0.8 + (i % 3) * 0.22,
  }));
  const ambientMotes = Array.from({ length: 32 }, (_, i) => {
    const s1 = Math.sin(i * 41.7) * 43758.5453;
    const f1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 93.1) * 43758.5453;
    const f2 = s2 - Math.floor(s2);
    return {
      x: f1 * PANORAMA_W,
      yRatio: 0.08 + f2 * 0.84,
      vx: 11 + (i % 4) * 5,
      vy: 3 + (i % 3) * 2.5,
      phase: i * 1.37,
      size: 2.6 + (i % 3) * 1.1,
    };
  });

  function resizeCanvases() {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.max(1, Math.round(rect.width * dpr));
    const ph = Math.max(1, Math.round(rect.height * dpr));
    if (mapCanvas) {
      mapCanvas.width = pw;
      mapCanvas.height = ph;
    }
    if (cloudCanvas) {
      cloudCanvas.width = pw;
      cloudCanvas.height = ph;
    }
    mapCacheCanvas.width = pw;
    mapCacheCanvas.height = ph;
    mapDirty = true;
  }
  resizeCanvases();
  const ro = new ResizeObserver(resizeCanvases);
  ro.observe(host);

  function renderStaticMap(vw, vh, dpr, scrollX, dark) {
    if (!mapCacheCtx) return;
    const ctx = mapCacheCtx;
    const pal = dark ? profile.dark : profile.light;
    const yScale = vh / PANORAMA_H;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Cultural palette sea base + traditional 2D sea wave line-art
    const seaGrad = ctx.createLinearGradient(0, 0, 0, vh);
    seaGrad.addColorStop(0, pal.seaTop);
    seaGrad.addColorStop(0.52, pal.seaMid);
    seaGrad.addColorStop(1, pal.seaBot);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, vw, vh);

    drawSeaPattern(ctx, vw, vh, scrollX, profile.seaPattern, pal.pattern);

    if (!scene) return;

    const { proj, targetPath, neighborItems, contextPath, elevLayers, riverPts } = scene;

    // Enter world transform for vector geographic shapes
    ctx.save();
    ctx.translate(-scrollX, 0);
    ctx.scale(1, yScale);

    // 2. Bathymetric coastal ripples
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const widths = [34, 18, 7];
    for (let i = 0; i < widths.length; i++) {
      ctx.strokeStyle = pal.bathy[i];
      ctx.lineWidth = widths[i];
      ctx.stroke(targetPath);
    }

    // 3. Geographic Lat/Lon Graticule
    const gStep = chooseGraticuleStep(proj.kmPerPx);
    const lonStart = Math.floor((scene.gMinLon - 4) / gStep) * gStep;
    const lonEnd = Math.ceil((scene.gMaxLon + 4) / gStep) * gStep;
    const latStart = Math.floor((scene.gMinLat - 4) / gStep) * gStep;
    const latEnd = Math.ceil((scene.gMaxLat + 4) / gStep) * gStep;

    ctx.save();
    ctx.strokeStyle = dark ? 'rgba(138, 188, 174, 0.09)' : 'rgba(36, 72, 64, 0.08)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let lon = lonStart; lon <= lonEnd; lon += gStep) {
      const [x1, y1] = proj.projectWorld(lon, latStart);
      const [x2, y2] = proj.projectWorld(lon, latEnd);
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    }
    for (let lat = latStart; lat <= latEnd; lat += gStep) {
      const [x1, y1] = proj.projectWorld(lonStart, lat);
      const [x2, y2] = proj.projectWorld(lonEnd, lat);
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.restore();

    // 4. Context landmasses & neighboring Asian countries
    ctx.fillStyle = pal.neighbor;
    ctx.strokeStyle = pal.neighborLine;
    ctx.lineWidth = 1.1;
    ctx.fill(contextPath);
    ctx.stroke(contextPath);

    for (const nb of neighborItems) {
      ctx.fillStyle = pal.neighbor;
      ctx.fill(nb.path);
      ctx.strokeStyle = pal.neighborLine;
      ctx.lineWidth = 1.15;
      ctx.setLineDash([4, 4]);
      ctx.stroke(nb.path);
      ctx.setLineDash([]);
    }

    // 5. HERO TARGET COUNTRY — Soft lift shadow + cultural hypsometric fill + meandering valley river + contours
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(3, 12, 9, 0.55)' : 'rgba(28, 42, 34, 0.18)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = dark ? '#1d3c32' : '#e4dec6';
    ctx.fill(targetPath);
    ctx.restore();

    ctx.save();
    ctx.clip(targetPath);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      dark ? elevLayers.darkFill : elevLayers.lightFill,
      elevLayers.x0,
      elevLayers.y0,
      elevLayers.totalW,
      elevLayers.totalH,
    );

    // 5a. Meandering illustrated river & lush oasis valley greenery (banishes flat empty beige!)
    if (riverPts && riverPts.length > 2) {
      const traceRiver = () => {
        ctx.beginPath();
        ctx.moveTo(riverPts[0][0], riverPts[0][1]);
        for (let i = 1; i < riverPts.length - 1; i++) {
          const mx = (riverPts[i][0] + riverPts[i + 1][0]) * 0.5;
          const my = (riverPts[i][1] + riverPts[i + 1][1]) * 0.5;
          ctx.quadraticCurveTo(riverPts[i][0], riverPts[i][1], mx, my);
        }
      };
      // Soft green fertile riverbank wash
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      traceRiver();
      ctx.strokeStyle = dark ? 'rgba(54, 108, 78, 0.24)' : 'rgba(136, 174, 124, 0.24)';
      ctx.lineWidth = 46;
      ctx.stroke();

      // River water channel + crisp shore banks + bright water highlight
      traceRiver();
      ctx.strokeStyle = dark ? 'rgba(24, 72, 84, 0.72)' : 'rgba(62, 134, 152, 0.52)';
      ctx.lineWidth = 10.5;
      ctx.stroke();
      traceRiver();
      ctx.strokeStyle = dark ? 'rgba(72, 154, 174, 0.62)' : 'rgba(116, 188, 204, 0.68)';
      ctx.lineWidth = 5.5;
      ctx.stroke();
      traceRiver();
      ctx.strokeStyle = dark ? 'rgba(180, 232, 240, 0.28)' : 'rgba(248, 252, 250, 0.58)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 5b. Crisp HiDPI Vector Marching-Squares Topographic Contours
    for (const c of elevLayers.contours) {
      ctx.beginPath();
      const segs = c.segments;
      for (let i = 0; i < segs.length; i += 2) {
        ctx.moveTo(segs[i][0], segs[i][1]);
        ctx.lineTo(segs[i + 1][0], segs[i + 1][1]);
      }
      ctx.strokeStyle = c.isMajor ? pal.contourMajor : pal.contourMinor;
      ctx.lineWidth = c.isMajor ? 1.3 : 0.78;
      ctx.stroke();
    }

    if (elevLayers.isFlat) {
      for (const ring of [{ w: 24, a: dark ? 0.14 : 0.12 }, { w: 48, a: dark ? 0.09 : 0.08 }]) {
        ctx.strokeStyle = dark ? `rgba(148, 208, 184, ${ring.a})` : `rgba(38, 86, 68, ${ring.a})`;
        ctx.lineWidth = ring.w;
        ctx.stroke(targetPath);
      }
    }

    // Crisp inner coastline woodblock highlight
    ctx.strokeStyle = dark ? 'rgba(176, 232, 212, 0.18)' : 'rgba(255, 253, 244, 0.58)';
    ctx.lineWidth = 4.2;
    ctx.stroke(targetPath);

    ctx.restore();

    // Crisp editorial cultural ink border around target country
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2.2;
    ctx.stroke(targetPath);

    ctx.restore(); // Exit world transform -> draw crisp 1:1 terrain clusters, hero landmarks & typography!

    // 6a. Organic rolling hills, orchard groves, tiny hamlets & steppe grass filling out the land naturally
    for (const cl of scene.placedClusters || []) {
      const sx = cl.x - scrollX;
      if (sx < -80 || sx > vw + 80) continue;
      drawTerrainCluster(ctx, cl.kind, sx, cl.y * yScale, cl.scale, pal, dark);
    }

    // 6b. Hand-Crafted Fine-Line 2D Cultural Architecture & Wonders with editorial serif nameplates
    for (const item of scene.placedLandmarks || []) {
      const sx = item.x - scrollX;
      if (sx < -120 || sx > vw + 120) continue;
      drawCulturalLandmark(ctx, item.kind, sx, item.y * yScale, item.scale, pal, dark, item.label);
    }

    // 7. Subtle Washi / Cotton Paper Print Grain Overlay
    if (paperPattern) {
      ctx.save();
      ctx.globalAlpha = dark ? 0.25 : 0.45;
      ctx.fillStyle = paperPattern;
      ctx.fillRect(0, 0, vw, vh);
      ctx.restore();
    }

    // 8. Neighbor country labels, Capital star marker & Top coordinate ticks
    ctx.save();
    ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const nb of neighborItems) {
      const sx = nb.lx - scrollX;
      const sy = nb.ly * yScale;
      if (sx < 40 || sx > vw - 40 || sy < 24 || sy > vh - 46) continue;
      ctx.fillStyle = dark ? 'rgba(154, 190, 178, 0.48)' : 'rgba(98, 90, 74, 0.58)';
      ctx.fillText(nb.name, sx, sy);
    }

    const capSX = scene.capX - scrollX;
    const capSY = scene.capY * yScale;
    if (scene.capitalLabel && capSX > 24 && capSX < vw - 24 && capSY > 24 && capSY < vh - 44) {
      ctx.beginPath();
      ctx.arc(capSX, capSY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.accent;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = dark ? '#0d1f1a' : '#faf4e4';
      ctx.stroke();

      ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const tx = capSX + 9;
      ctx.lineWidth = 3;
      ctx.strokeStyle = dark ? 'rgba(13, 31, 26, 0.84)' : 'rgba(246, 241, 228, 0.90)';
      ctx.strokeText(scene.capitalLabel, tx, capSY);
      ctx.fillStyle = dark ? '#f5e4bc' : pal.ink;
      ctx.fillText(scene.capitalLabel, tx, capSY);
    }

    ctx.font = '600 9.5px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = dark ? 'rgba(160, 200, 186, 0.44)' : 'rgba(46, 72, 64, 0.50)';
    for (let x = 90; x < vw - 60; x += 220) {
      const [lon, lat] = proj.unprojectWorld(scrollX + x, 24 / yScale);
      if (Number.isFinite(lon) && Number.isFinite(lat)) {
        ctx.fillText(`${formatCoordTick(lat, true)} · ${formatCoordTick(lon, false)}`, x, 9);
      }
    }
    ctx.restore();
  }

  // Silky 60fps living ambient motion layer (soaring birds, drifting sakura/wind ribbons/leaves, river glints & sunlit sweeps)
  function renderAmbientLife(vw, vh, dpr, scrollX, dark) {
    if (!mapCanvas || !mapCtx) return;
    mapCtx.setTransform(1, 0, 0, 1, 0, 0);
    mapCtx.drawImage(mapCacheCanvas, 0, 0);
    if (reducedMotion || !scene) return;

    const pal = dark ? profile.dark : profile.light;
    const yScale = vh / PANORAMA_H;
    mapCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Soft drifting high-altitude sunlight / cloud-shadow sweep (subtle atmospheric depth)
    for (let s = 0; s < 2; s++) {
      const wx = ((elapsed * (14 + s * 6) + s * 1380) % (PANORAMA_W + 600)) - 300;
      const sx = wx - scrollX;
      if (sx < -360 || sx > vw + 360) continue;
      const sy = (0.28 + s * 0.44) * vh;
      const grad = mapCtx.createRadialGradient(sx, sy, 20, sx, sy, 240);
      if (dark) {
        grad.addColorStop(0, 'rgba(130, 196, 178, 0.045)');
        grad.addColorStop(1, 'rgba(130, 196, 178, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 250, 232, 0.22)');
        grad.addColorStop(1, 'rgba(255, 250, 232, 0)');
      }
      mapCtx.fillStyle = grad;
      mapCtx.beginPath();
      mapCtx.ellipse(sx, sy, 260, 110, -0.18, 0, Math.PI * 2);
      mapCtx.fill();
    }

    // 2. Shimmering animated water glints along the winding scenic river
    if (scene.riverPts && scene.riverPts.length > 2) {
      mapCtx.strokeStyle = dark ? 'rgba(210, 244, 248, 0.44)' : 'rgba(255, 254, 248, 0.78)';
      mapCtx.lineWidth = 1.4;
      mapCtx.lineCap = 'round';
      for (let i = 0; i < scene.riverPts.length - 1; i++) {
        const [x1, y1] = scene.riverPts[i];
        const [x2, y2] = scene.riverPts[i + 1];
        const t = (elapsed * 0.28 + i * 0.37) % 1;
        const gx = x1 + (x2 - x1) * t - scrollX;
        if (gx < -30 || gx > vw + 30) continue;
        const gy = (y1 + (y2 - y1) * t) * yScale;
        const pulse = Math.sin(t * Math.PI);
        mapCtx.globalAlpha = pulse * 0.7;
        mapCtx.beginPath();
        mapCtx.moveTo(gx - 6, gy);
        mapCtx.lineTo(gx + 6, gy);
        mapCtx.stroke();
      }
      mapCtx.globalAlpha = 1;
    }

    // 3. Rising gentle steam wisps over Onsen & Volcano landmarks
    for (const item of scene.placedLandmarks || []) {
      if (item.kind !== 'onsen' && item.kind !== 'volcano') continue;
      const sx = item.x - scrollX;
      if (sx < -60 || sx > vw + 60) continue;
      const sy = item.y * yScale;
      mapCtx.strokeStyle = dark ? 'rgba(214, 238, 234, 0.34)' : 'rgba(255, 253, 246, 0.68)';
      mapCtx.lineWidth = 1.6;
      for (let w = 0; w < 2; w++) {
        const p = (elapsed * 0.42 + w * 0.5) % 1;
        const ox = sx + (item.kind === 'onsen' ? 16 : 0) + Math.sin(elapsed * 1.8 + w * 2) * 5;
        const oy = sy - (item.kind === 'onsen' ? 4 : 26) - p * 26;
        mapCtx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
        mapCtx.beginPath();
        mapCtx.arc(ox, oy, 4 + p * 6, 0, Math.PI * 2);
        mapCtx.stroke();
      }
      mapCtx.globalAlpha = 1;
    }

    // 4. Cultural drifting ambient particles (Sakura petals / Silk Road golden wind ribbons / Tropical leaves)
    const isBlossom = artKey === 'ukiyoe' || artKey === 'minhwa';
    const isWind = artKey === 'silkroad' || artKey === 'samarkand' || artKey === 'levant';
    for (const m of ambientMotes) {
      const wx = (m.x + elapsed * m.vx) % PANORAMA_W;
      const sx = wx - scrollX;
      if (sx < -40 || sx > vw + 40) continue;
      const sy = ((m.yRatio * vh + elapsed * m.vy + Math.sin(elapsed * 1.4 + m.phase) * 10) % vh + vh) % vh;
      if (isBlossom) {
        mapCtx.save();
        mapCtx.translate(sx, sy);
        mapCtx.rotate(elapsed * 1.2 + m.phase);
        mapCtx.fillStyle = pal.blossom;
        mapCtx.globalAlpha = dark ? 0.58 : 0.72;
        mapCtx.beginPath();
        mapCtx.ellipse(0, 0, m.size * 1.25, m.size * 0.65, 0, 0, Math.PI * 2);
        mapCtx.fill();
        mapCtx.restore();
      } else if (isWind) {
        const wave = Math.sin(elapsed * 1.5 + m.phase) * 4;
        mapCtx.strokeStyle = dark ? 'rgba(232, 210, 158, 0.22)' : 'rgba(182, 134, 72, 0.24)';
        mapCtx.lineWidth = 1.1;
        mapCtx.beginPath();
        mapCtx.moveTo(sx - 16, sy);
        mapCtx.quadraticCurveTo(sx, sy - 4 + wave, sx + 16, sy + wave * 0.4);
        mapCtx.stroke();
      } else {
        mapCtx.save();
        mapCtx.translate(sx, sy);
        mapCtx.rotate(elapsed * 0.9 + m.phase);
        mapCtx.fillStyle = pal.foliage;
        mapCtx.globalAlpha = dark ? 0.42 : 0.46;
        mapCtx.beginPath();
        mapCtx.ellipse(0, 0, m.size * 1.3, m.size * 0.52, 0, 0, Math.PI * 2);
        mapCtx.fill();
        mapCtx.restore();
      }
    }

    // 5. Graceful soaring ink birds gliding across the valleys
    mapCtx.strokeStyle = dark ? 'rgba(220, 236, 228, 0.58)' : 'rgba(42, 56, 52, 0.55)';
    mapCtx.lineWidth = 1.15;
    mapCtx.lineCap = 'round';
    for (const b of ambientBirds) {
      const wx = (b.baseX + elapsed * b.speed) % (PANORAMA_W + 140) - 70;
      const sx = wx - scrollX;
      if (sx < -40 || sx > vw + 40) continue;
      const sy = b.yRatio * vh + Math.sin(elapsed * 0.9 + b.phase) * 14;
      const flap = Math.sin(elapsed * 5.2 + b.phase) * 3.2 * b.scale;
      const w = 6.5 * b.scale;
      mapCtx.beginPath();
      mapCtx.moveTo(sx - w, sy - flap);
      mapCtx.quadraticCurveTo(sx - w * 0.45, sy - 2.6 * b.scale, sx, sy);
      mapCtx.quadraticCurveTo(sx + w * 0.45, sy - 2.6 * b.scale, sx + w, sy - flap);
      mapCtx.stroke();
    }
  }

  function tick(now) {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
    lastNow = now;
    elapsed += dt;

    if (isDriving) {
      const t = Math.min(1, (now - driveStart) / 680);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      curLen = startLen + (targetLen - startLen) * eased;
      placeCruiser(curLen, driveDir);
      if (t >= 1) isDriving = false;
    }

    frontierX += (targetFrontierX - frontierX) * (reducedMotion ? 1 : 1 - Math.exp(-3.4 * dt));

    const vw = host.clientWidth || 1;
    const vh = host.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scrollX = scroller.scrollLeft;
    const dark = isDarkNow();

    if (
      mapDirty ||
      Math.abs(scrollX - lastDrawScroll) > 0.25 ||
      dark !== lastDrawDark ||
      vw !== lastDrawW ||
      vh !== lastDrawH
    ) {
      renderStaticMap(vw, vh, dpr, scrollX, dark);
      mapDirty = false;
      lastDrawScroll = scrollX;
      lastDrawDark = dark;
      lastDrawW = vw;
      lastDrawH = vh;
    }

    renderAmbientLife(vw, vh, dpr, scrollX, dark);

    // Render Volumetric Progressive Fog-of-War Cloud Wall over locked stops (Pos 02..10 unveil step-by-step!)
    if (cloudCanvas && cloudCtx) {
      cloudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cloudCtx.clearRect(0, 0, vw, vh);

      const screenFrontier = frontierX - scrollX;
      if (screenFrontier < vw + 280) {
        const fogStart = screenFrontier - 72;
        const fogSolid = screenFrontier + 185;
        const fogGrad = cloudCtx.createLinearGradient(fogStart, 0, fogSolid, 0);
        if (dark) {
          fogGrad.addColorStop(0, 'rgba(12, 29, 24, 0)');
          fogGrad.addColorStop(0.45, 'rgba(15, 36, 29, 0.72)');
          fogGrad.addColorStop(1, 'rgba(11, 28, 22, 0.88)');
        } else {
          fogGrad.addColorStop(0, 'rgba(246, 242, 232, 0)');
          fogGrad.addColorStop(0.45, 'rgba(245, 241, 230, 0.74)');
          fogGrad.addColorStop(1, 'rgba(239, 235, 222, 0.88)');
        }
        cloudCtx.fillStyle = fogGrad;
        cloudCtx.fillRect(Math.max(0, fogStart), 0, vw - Math.max(0, fogStart) + 4, vh);

        const drawLobe = (cx, cy, rad, alpha) => {
          const grad = cloudCtx.createRadialGradient(cx - rad * 0.18, cy - rad * 0.28, rad * 0.08, cx, cy, rad);
          if (dark) {
            grad.addColorStop(0, `rgba(126, 168, 154, ${(0.34 * alpha).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(38, 74, 63, ${(0.36 * alpha).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(11, 28, 22, 0)');
          } else {
            grad.addColorStop(0, `rgba(255, 254, 250, ${(0.94 * alpha).toFixed(3)})`);
            grad.addColorStop(0.58, `rgba(244, 240, 229, ${(0.76 * alpha).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(236, 232, 220, 0)');
          }
          cloudCtx.fillStyle = grad;
          cloudCtx.beginPath();
          cloudCtx.arc(cx, cy, rad, 0, Math.PI * 2);
          cloudCtx.fill();
        };

        for (const pf of cloudPuffs) {
          if (pf.x < frontierX - 55) continue;
          const drift = reducedMotion ? 0 : Math.sin(elapsed * pf.speed + pf.phase) * 18;
          const sx = pf.x + drift - scrollX;
          const rx = pf.r * 1.65;
          if (sx < -rx * 1.4 || sx > vw + rx * 1.4) continue;
          const sy = pf.yRatio * vh + (reducedMotion ? 0 : Math.cos(elapsed * pf.speed * 0.75 + pf.phase) * 5);
          const edgeAlpha = Math.max(0, Math.min(1, (pf.x - (frontierX - 55)) / 145));

          cloudCtx.save();
          cloudCtx.translate(sx, sy);
          cloudCtx.scale(1.42, 0.76);
          const rad = pf.r;
          drawLobe(-rad * 0.44, rad * 0.10, rad * 0.78, edgeAlpha);
          drawLobe(rad * 0.46, rad * 0.12, rad * 0.74, edgeAlpha);
          drawLobe(0, -rad * 0.08, rad * 0.96, edgeAlpha);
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
