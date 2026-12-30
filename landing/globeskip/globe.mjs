import { assetUrl, findCountryAtCoord, findPolygonAtCoord, getLoadedData } from './data-loader.mjs';
import { onLocaleChange, translateString } from '../i18n.mjs';
import { iconHtml } from './icons.mjs';
import { drawRipple, drawSkippy, onSkippyLoaded } from './skippy.mjs';

const DEG2RAD = Math.PI / 180;
const readLatLon = (o) => (o && o.coord ? o.coord : o);

const ASIA_LON_SPAN = 145.8 - 26;
const ASIA_LAT_SPAN = 55.4 - -10.9;
const ZOOM_MIN = 0.85;
const ZOOM_MAX = 5;
const VIEW_LON_MIN = 18;
const VIEW_LON_MAX = 154;
const VIEW_LAT_MIN = -18;
const VIEW_LAT_MAX = 62;

const HIGHLIGHT_FILLS = {
  living: { accent: '#F7E08A', correct: '#9FD39A', visited: '#C7E0AE', wrong: '#F2B8A8' },
  quiz: { accent: '#FFE600', correct: '#B8E3B4', wrong: '#F6C7C0', visited: '#D6E4EC' },
};
const HIGHLIGHT_STROKES = {
  living: { accent: '#7A5B12', correct: '#2F6B3F', visited: '#4C6B3C', wrong: '#8C3A2C' },
  quiz: { accent: '#0b0b0b', correct: '#1F7A45', wrong: '#B23A2E', visited: '#3F5D73' },
};

function clampViewLon(lon) {
  if (!Number.isFinite(lon)) return 95;
  return Math.max(VIEW_LON_MIN, Math.min(VIEW_LON_MAX, lon));
}

function clampViewLat(lat) {
  if (!Number.isFinite(lat)) return 26;
  return Math.max(VIEW_LAT_MIN, Math.min(VIEW_LAT_MAX, lat));
}

function clampZoom(zoom) {
  const z = Number.isFinite(zoom) ? zoom : 1.22;
  return Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Number(z.toFixed(3))));
}

function isCssColor(value) {
  return typeof value === 'string' && (value.startsWith('#') || value.startsWith('rgb') || value.startsWith('hsl'));
}

function resolveHighlightFill(map, value) {
  if (!value) return null;
  if (isCssColor(value)) return value;
  return map[value] ?? null;
}

function resolveHighlightStroke(map, value) {
  if (!value) return null;
  if (isCssColor(value)) return value;
  return map[value] ?? null;
}

const COUNTRY_BIOMES = {
  CHN: { fill: '#A3C579', masteredFill: '#93BA67', flora: 'ginkgo' },
  JPN: { fill: '#A8CA82', masteredFill: '#98BF70', flora: 'sakura' },
  KOR: { fill: '#A5C77E', masteredFill: '#95BC6D', flora: 'sakura' },
  IND: { fill: '#94BD72', masteredFill: '#83B061', flora: 'lotus' },
  NPL: { fill: '#99BE7E', masteredFill: '#87B06A', flora: 'alpine' },
  BTN: { fill: '#99BE7E', masteredFill: '#87B06A', flora: 'alpine' },
  LKA: { fill: '#88BA78', masteredFill: '#76AC65', flora: 'lotus' },
  BGD: { fill: '#8CBB76', masteredFill: '#7AAD63', flora: 'lotus' },
  THA: { fill: '#8AB976', masteredFill: '#78AB63', flora: 'bamboo' },
  VNM: { fill: '#87B874', masteredFill: '#75AA61', flora: 'bamboo' },
  IDN: { fill: '#7FB372', masteredFill: '#6DA45F', flora: 'tropical' },
  PHL: { fill: '#84B775', masteredFill: '#72A962', flora: 'tropical' },
  MYS: { fill: '#80B473', masteredFill: '#6EA560', flora: 'tropical' },
  MMR: { fill: '#8BB976', masteredFill: '#79AB63', flora: 'bamboo' },
  KAZ: { fill: '#B6C982', masteredFill: '#A4BB6E', flora: 'tulip' },
  MNG: { fill: '#BCC985', masteredFill: '#AABB71', flora: 'alpine' },
  TUR: { fill: '#C5CA86', masteredFill: '#B5BC72', flora: 'tulip' },
  IRN: { fill: '#D5CB8B', masteredFill: '#C7BC76', flora: 'tulip' },
  SAU: { fill: '#E8D598', masteredFill: '#DDC780', flora: 'oasis' },
  ARE: { fill: '#E8D598', masteredFill: '#DDC780', flora: 'oasis' },
  OMN: { fill: '#E5D294', masteredFill: '#DAC37C', flora: 'oasis' },
  RUS: { fill: '#95BC7F', masteredFill: '#83AE6C', flora: 'taiga' },
  NOR: { fill: '#93BB82', masteredFill: '#81AC6E', flora: 'taiga' },
  SWE: { fill: '#94BC81', masteredFill: '#82AD6D', flora: 'taiga' },
  FIN: { fill: '#92BB82', masteredFill: '#80AC6E', flora: 'taiga' },
  ISL: { fill: '#A4C18A', masteredFill: '#92B376', flora: 'alpine' },
  DEU: { fill: '#A3C47D', masteredFill: '#91B669', flora: 'rose' },
  FRA: { fill: '#ACC982', masteredFill: '#9CBF71', flora: 'lavender' },
  ITA: { fill: '#B8CC84', masteredFill: '#A7BF71', flora: 'lavender' },
  ESP: { fill: '#C8CB84', masteredFill: '#B9BD70', flora: 'lavender' },
  PRT: { fill: '#C3CA84', masteredFill: '#B3BC70', flora: 'lavender' },
  GRC: { fill: '#C2CF8A', masteredFill: '#B1C276', flora: 'lavender' },
  GBR: { fill: '#9AC07A', masteredFill: '#88B367', flora: 'rose' },
  NLD: { fill: '#A2C57E', masteredFill: '#90B76B', flora: 'tulip' },
  CHE: { fill: '#A2C482', masteredFill: '#90B66E', flora: 'alpine' },
  AUT: { fill: '#A4C480', masteredFill: '#92B66D', flora: 'alpine' },
  UKR: { fill: '#B2CA7E', masteredFill: '#A0BC6B', flora: 'tulip' },
  POL: { fill: '#A7C67E', masteredFill: '#95B86A', flora: 'rose' },
  USA: { fill: '#9EC27C', masteredFill: '#8CB66B', flora: 'maple' },
  CAN: { fill: '#91BB81', masteredFill: '#7FAD6F', flora: 'taiga' },
  GRL: { fill: '#B6CCB8', masteredFill: '#A2BEA5', flora: 'taiga' },
  MEX: { fill: '#D0C684', masteredFill: '#C2B771', flora: 'cactus' },
  CRI: { fill: '#7FB474', masteredFill: '#6DA661', flora: 'tropical' },
  CUB: { fill: '#86B978', masteredFill: '#74AB65', flora: 'tropical' },
  BRA: { fill: '#82B474', masteredFill: '#71A763', flora: 'tropical' },
  COL: { fill: '#82B676', masteredFill: '#70A863', flora: 'tropical' },
  PER: { fill: '#AAC27E', masteredFill: '#98B46B', flora: 'alpine' },
  CHL: { fill: '#AEC284', masteredFill: '#9CB471', flora: 'alpine' },
  ARG: { fill: '#AEC482', masteredFill: '#9CB66E', flora: 'savanna' },
  EGY: { fill: '#E6D496', masteredFill: '#DBC57E', flora: 'oasis' },
  MAR: { fill: '#DFCD8E', masteredFill: '#D2BD77', flora: 'oasis' },
  DZA: { fill: '#E2D091', masteredFill: '#D6C17A', flora: 'oasis' },
  NGA: { fill: '#9EC076', masteredFill: '#8CB263', flora: 'tropical' },
  ETH: { fill: '#B8C47E', masteredFill: '#A6B66A', flora: 'savanna' },
  KEN: { fill: '#C7C67E', masteredFill: '#B6B66A', flora: 'savanna' },
  TZA: { fill: '#BEC47D', masteredFill: '#ACB569', flora: 'savanna' },
  ZAF: { fill: '#C2C482', masteredFill: '#B1B46E', flora: 'savanna' },
  MDG: { fill: '#99BF78', masteredFill: '#87B165', flora: 'tropical' },
  AUS: { fill: '#CCC886', masteredFill: '#BDB872', flora: 'wattle' },
  NZL: { fill: '#94BF7E', masteredFill: '#82B16B', flora: 'bamboo' },
};

const CONTINENT_BIOMES = {
  Asia: { fill: '#A2C47B', masteredFill: '#91B868', stroke: '#435437', flora: 'sakura' },
  Europe: { fill: '#ABC882', masteredFill: '#99BC6F', stroke: '#46573A', flora: 'rose' },
  'North America': { fill: '#97BF80', masteredFill: '#85B26D', stroke: '#3E5439', flora: 'maple' },
  'South America': { fill: '#84B577', masteredFill: '#73A866', stroke: '#355232', flora: 'tropical' },
  Africa: { fill: '#C9C682', masteredFill: '#B8B46D', stroke: '#595532', flora: 'savanna' },
  Oceania: { fill: '#AEC685', masteredFill: '#9CB972', stroke: '#42573C', flora: 'wattle' },
};
const DEFAULT_BIOME = { fill: '#A2C47C', masteredFill: '#90B769', stroke: '#435437', flora: 'sakura' };

export function getBiomeStyle(countryId, continent, subregion = '') {
  const base = CONTINENT_BIOMES[continent] ?? DEFAULT_BIOME;
  if (COUNTRY_BIOMES[countryId]) return { ...base, ...COUNTRY_BIOMES[countryId] };
  const s = subregion.toLowerCase();
  if (s.includes('northern europe')) return { ...base, fill: '#96BD82', flora: 'taiga' };
  if (s.includes('southern europe')) return { ...base, flora: 'lavender', fill: '#B8CA84' };
  if (s.includes('central asia')) return { ...base, fill: '#B9C984', flora: 'tulip' };
  if (s.includes('northern africa') || s.includes('western asia')) {
    return { ...base, fill: '#E5D395', stroke: '#665A36', flora: 'oasis' };
  }
  if (s.includes('south-eastern asia')) return { ...base, fill: '#85B876', flora: 'bamboo' };
  if (s.includes('caribbean') || s.includes('central america')) {
    return { ...base, fill: '#88BA7A', flora: 'tropical' };
  }
  if (s.includes('southern asia')) return { ...base, flora: 'lotus' };
  return base;
}

export function hashCountryPhase(id) {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x1000193);
  }
  return (h >>> 0) % 10000;
}

const tuftCache = new Map();
export function getCountryFloraPoints(countryId, fallbackCoord, maxPoints = 4) {
  const key = `${countryId}:${maxPoints}`;
  if (tuftCache.has(key)) return tuftCache.get(key);
  const data = getLoadedData();
  const poly = data?.polyById.get(countryId);
  if (!poly || !poly.rings.length) {
    const out = [fallbackCoord];
    tuftCache.set(key, out);
    return out;
  }
  let biggest = poly.rings[0];
  for (const r of poly.rings) if (r.length > biggest.length) biggest = r;
  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;
  for (let i = 0; i < biggest.length / 2; i++) {
    const x = biggest[2 * i] / 10;
    const y = biggest[2 * i + 1] / 10;
    if (x < minLon) minLon = x;
    if (x > maxLon) maxLon = x;
    if (y < minLat) minLat = y;
    if (y > maxLat) maxLat = y;
  }
  const lonSpan = maxLon - minLon;
  const span = Math.max(lonSpan, maxLat - minLat);
  const target =
    span > 55
      ? Math.min(maxPoints, 6)
      : span > 32
      ? Math.min(maxPoints, 4)
      : span > 15
      ? Math.min(maxPoints, 3)
      : span > 7
      ? Math.min(maxPoints, 2)
      : 1;

  const pts = [];
  const seed = hashCountryPhase(countryId);
  let x0 = minLon;
  let x1 = maxLon;
  let y0 = minLat;
  let y1 = maxLat;
  if (countryId === 'RUS') {
    x0 = 32;
    x1 = 162;
    y0 = 51;
    y1 = 69;
  } else if (countryId === 'USA') {
    x0 = -123;
    x1 = -70;
    y0 = 28;
    y1 = 47;
  } else if (countryId === 'CAN') {
    x0 = -134;
    x1 = -62;
    y0 = 46;
    y1 = 67;
  } else if (lonSpan > 170) {
    x0 = Math.max(-170, fallbackCoord.lon - 32);
    x1 = Math.min(170, fallbackCoord.lon + 32);
  }

  if (target > 1) {
    const cols = target >= 5 ? 5 : target >= 4 ? 4 : 3;
    const rows = target >= 4 ? 3 : 2;
    const box = Math.max(x1 - x0, y1 - y0);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols && pts.length < target; c++) {
        const jx = (((seed + 37 * r + 73 * c) % 100) / 100 - 0.5) * 0.24;
        const jy = (((seed + 53 * r + 29 * c) % 100) / 100 - 0.5) * 0.24;
        const lon = x0 + (x1 - x0) * Math.max(0.1, Math.min(0.9, (c + 0.5) / cols + jx));
        const lat = y0 + (y1 - y0) * Math.max(0.14, Math.min(0.86, (r + 0.5) / rows + jy));
        const hit = findPolygonAtCoord(lat, lon);
        if (hit && hit.id === countryId) {
          if (!pts.some((p) => Math.hypot(p.lon - lon, p.lat - lat) < Math.max(4, Math.min(0.2 * box, 14)))) {
            pts.push({ lat: Math.round(10 * lat) / 10, lon: Math.round(10 * lon) / 10 });
          }
        }
      }
    }
  }
  if (pts.length === 0) pts.push(fallbackCoord);
  tuftCache.set(key, pts);
  return pts;
}

const OCEAN_SPARKLES = [
  { lat: 15, lon: 63, phase: 0.2 },
  { lat: 14, lon: 88.5, phase: 2.5 },
  { lat: 13, lon: 114, phase: 0.8 },
  { lat: 22, lon: 131, phase: 3.1 },
  { lat: -5, lon: 110, phase: 2.1 },
  { lat: 39, lon: 135.5, phase: 1 },
  { lat: 29, lon: 125, phase: 2.9 },
  { lat: 10, lon: 95, phase: 0.5 },
  { lat: -11.5, lon: 125, phase: 5.6 },
];

const CLOUDS = [
  { lat: 46, baseLon: 44, speedDegPerSec: 1, scale: 0.95 },
  { lat: 32, baseLon: 78, speedDegPerSec: 0.8, scale: 1.05 },
  { lat: 14, baseLon: 118, speedDegPerSec: 1.15, scale: 0.9 },
  { lat: 52, baseLon: 128, speedDegPerSec: 0.9, scale: 0.95 },
  { lat: 24, baseLon: 58, speedDegPerSec: 0.95, scale: 1 },
  { lat: -6, baseLon: 100, speedDegPerSec: 0.85, scale: 0.85 },
];

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function lerpRgb(c1, c2, t) {
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${lerp(c1[0], c2[0], k)}, ${lerp(c1[1], c2[1], k)}, ${lerp(c1[2], c2[2], k)})`;
}

function pxRect(ctx, ox, oy, x, y, s, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(
    Math.round(ox + x * s),
    Math.round(oy + y * s),
    Math.max(1, Math.round(w * s)),
    Math.max(1, Math.round(h * s))
  );
}

function drawSeedSprout(ctx, x, y, alpha) {
  const ox = Math.round(x - 3);
  const oy = Math.round(y - 4);
  ctx.save();
  ctx.globalAlpha = 0.72 * alpha;
  pxRect(ctx, ox, oy, 1, 2, 2, '#5A7F54', 1, 2);
  pxRect(ctx, ox, oy, 0, 2, 2, '#86A975', 1, 1);
  pxRect(ctx, ox, oy, 2, 2, 2, '#86A975', 1, 1);
  pxRect(ctx, ox, oy, 1, 1, 2, '#E28BA6', 1, 1);
  ctx.restore();
}

function drawFlora(ctx, x, y, tuft, zoom, alpha, now, reducedMotion) {
  const s = Math.max(1.85, Math.min(3.6, (2.1 + (zoom - 1) * 0.65) * tuft.scale));
  const sway = reducedMotion ? 0 : Math.round(0.9 * Math.sin(0.0022 * now + tuft.phase));
  const ox = Math.round(x - 4 * s);
  const oy = Math.round(y - 5.8 * s);
  ctx.save();
  ctx.globalAlpha = alpha;
  pxRect(ctx, ox, oy, 1.2, 5.4, s, 'rgba(34, 54, 30, 0.28)', 5.6, 1.1);
  pxRect(ctx, ox, oy, 0.8, 4.7, s, '#4C8448', 6.4, 1.1);

  const ax = ox + sway;
  switch (tuft.style) {
    case 'sakura':
      pxRect(ctx, ox, oy, 2.5, 3.6, s, '#613E26', 1, 1.8);
      pxRect(ctx, ox, oy, 5.1, 4, s, '#613E26', 0.9, 1.4);
      pxRect(ctx, ax, oy, 1, 1, s, '#69364F', 4, 3.1);
      pxRect(ctx, ax, oy, 1.3, 1.2, s, '#F599C0', 3.4, 2.7);
      pxRect(ctx, ax, oy, 0.8, 1.9, s, '#FBC4DC', 4.4, 1.3);
      pxRect(ctx, ax, oy, 2.4, 2, s, '#FFF4F8', 1.2, 1);
      pxRect(ctx, ax, oy, 2.7, 2.2, s, '#DE528C', 0.8, 0.8);
      pxRect(ctx, ax, oy, 4.4, 2.2, s, '#F599C0', 2.4, 2);
      pxRect(ctx, ax, oy, 5, 2.6, s, '#FFF4F8', 1.1, 1);
      break;
    case 'ginkgo':
      pxRect(ctx, ox, oy, 2.8, 3, s, '#3E753F', 0.9, 2.4);
      pxRect(ctx, ox, oy, 5.4, 3.6, s, '#3E753F', 0.9, 1.8);
      pxRect(ctx, ax, oy, 1.1, 1, s, '#785718', 4.1, 2.5);
      pxRect(ctx, ax, oy, 1.3, 1.2, s, '#F5CE3E', 3.7, 2.1);
      pxRect(ctx, ax, oy, 2, 0.7, s, '#FAEA82', 2.3, 1.1);
      pxRect(ctx, ax, oy, 4.5, 2.2, s, '#F5CE3E', 2.5, 1.7);
      pxRect(ctx, ax, oy, 5, 1.9, s, '#FAEA82', 1.4, 0.9);
      break;
    case 'lotus':
      pxRect(ctx, ox, oy, 0.6, 4.4, s, '#2F7A47', 6.8, 1.3);
      pxRect(ctx, ax, oy, 1.2, 2.1, s, '#70304F', 3.9, 2.3);
      pxRect(ctx, ax, oy, 1.4, 2.3, s, '#F075AE', 3.5, 1.9);
      pxRect(ctx, ax, oy, 2.1, 1.3, s, '#F8B0D3', 2.1, 1.4);
      pxRect(ctx, ax, oy, 2.7, 2.3, s, '#F7DC54', 1.1, 0.9);
      pxRect(ctx, ax, oy, 5.1, 2.9, s, '#F075AE', 1.8, 1.5);
      pxRect(ctx, ax, oy, 5.5, 2.6, s, '#F8B0D3', 1, 0.9);
      break;
    case 'lavender':
      pxRect(ctx, ox, oy, 1.4, 3.6, s, '#3E7348', 0.8, 1.8);
      pxRect(ctx, ox, oy, 2.8, 3.2, s, '#3E7348', 0.8, 2.2);
      pxRect(ctx, ox, oy, 4.2, 3.4, s, '#3E7348', 0.8, 2);
      pxRect(ctx, ox, oy, 5.6, 3.7, s, '#3E7348', 0.8, 1.7);
      pxRect(ctx, ax, oy, 1.2, 1.8, s, '#8E6BE0', 1.2, 2.1);
      pxRect(ctx, ax, oy, 2.6, 0.8, s, '#7852CC', 1.2, 2.8);
      pxRect(ctx, ax, oy, 4, 1.3, s, '#9B7BE8', 1.2, 2.4);
      pxRect(ctx, ax, oy, 5.4, 2, s, '#B296F0', 1.2, 1.9);
      pxRect(ctx, ax, oy, 2.8, 0.6, s, '#DED0FA', 0.9, 0.9);
      pxRect(ctx, ax, oy, 4.2, 1.1, s, '#DED0FA', 0.9, 0.8);
      break;
    case 'rose':
      pxRect(ctx, ox, oy, 0.8, 3.4, s, '#377542', 6.4, 2);
      pxRect(ctx, ox, oy, 1.6, 2.7, s, '#529658', 4.8, 1.3);
      pxRect(ctx, ax, oy, 1.3, 1.3, s, '#61222A', 2.9, 2.3);
      pxRect(ctx, ax, oy, 1.5, 1.5, s, '#E04854', 2.5, 1.9);
      pxRect(ctx, ax, oy, 2.1, 1.9, s, '#FCF6EB', 1.3, 1);
      pxRect(ctx, ax, oy, 4.5, 2.1, s, '#E04854', 2.2, 1.8);
      pxRect(ctx, ax, oy, 5, 2.5, s, '#F5D34B', 1, 0.9);
      break;
    case 'maple':
      pxRect(ctx, ox, oy, 2.7, 3.7, s, '#5E3B23', 0.9, 1.8);
      pxRect(ctx, ox, oy, 5.3, 4, s, '#5E3B23', 0.8, 1.5);
      pxRect(ctx, ax, oy, 1, 1.4, s, '#61241C', 4.2, 2.6);
      pxRect(ctx, ax, oy, 1.2, 1.6, s, '#DC493A', 3.8, 2.2);
      pxRect(ctx, ax, oy, 1.9, 0.7, s, '#F0753F', 2.4, 1.5);
      pxRect(ctx, ax, oy, 4.4, 2.4, s, '#F0A83C', 2.5, 1.8);
      pxRect(ctx, ax, oy, 4.9, 1.9, s, '#F7CC52', 1.5, 1);
      break;
    case 'cactus':
      pxRect(ctx, ox, oy, 2.1, 1.2, s, '#2B5E38', 1.7, 4.2);
      pxRect(ctx, ox, oy, 2.3, 1.4, s, '#4C9658', 1.3, 3.9);
      pxRect(ctx, ox, oy, 1, 2.5, s, '#3F844D', 1.2, 1.1);
      pxRect(ctx, ox, oy, 1, 1.8, s, '#5EA866', 0.9, 1.1);
      pxRect(ctx, ox, oy, 3.7, 2.7, s, '#3F844D', 1.1, 1);
      pxRect(ctx, ox, oy, 4, 2.1, s, '#5EA866', 0.9, 1);
      pxRect(ctx, ox, oy, 2.3, 0.6, s, '#F7DA47', 1.3, 0.9);
      pxRect(ctx, ox, oy, 5.4, 3.4, s, '#4C9658', 1.4, 1.9);
      pxRect(ctx, ox, oy, 5.6, 2.8, s, '#F07556', 1, 0.8);
      break;
    case 'tropical':
      pxRect(ctx, ox, oy, 0.7, 3.2, s, '#2D7544', 6.4, 1.5);
      pxRect(ctx, ox, oy, 1.5, 2.3, s, '#46995C', 4.6, 1.4);
      pxRect(ctx, ax, oy, 1.5, 1.2, s, '#63222B', 2.8, 2.1);
      pxRect(ctx, ax, oy, 1.7, 1.4, s, '#EB5260', 2.4, 1.7);
      pxRect(ctx, ax, oy, 2.4, 1.8, s, '#F7DA4B', 1, 0.9);
      pxRect(ctx, ax, oy, 4.6, 2.2, s, '#F5AE3B', 2.1, 1.7);
      pxRect(ctx, ax, oy, 5.2, 2.6, s, '#FCF6E8', 0.9, 0.9);
      break;
    case 'savanna':
      pxRect(ctx, ox, oy, 3.2, 2.9, s, '#613B20', 0.9, 2.5);
      pxRect(ctx, ox, oy, 2, 2.4, s, '#613B20', 3.2, 0.7);
      pxRect(ctx, ax, oy, 0.6, 1.1, s, '#31592E', 6.2, 1.5);
      pxRect(ctx, ax, oy, 0.8, 1.2, s, '#59914C', 5.8, 1.2);
      pxRect(ctx, ax, oy, 1.7, 0.7, s, '#7BB063', 4, 0.8);
      pxRect(ctx, ox, oy, 1.3, 4.2, s, '#F2CA46', 1.2, 1.1);
      pxRect(ctx, ox, oy, 5.4, 4.1, s, '#F2CA46', 1.2, 1.1);
      break;
    case 'wattle':
      pxRect(ctx, ox, oy, 1, 3.5, s, '#3D7D59', 5.8, 1.6);
      pxRect(ctx, ax, oy, 1.1, 1.8, s, '#735B1A', 1.9, 1.9);
      pxRect(ctx, ax, oy, 1.2, 1.9, s, '#F5D342', 1.7, 1.7);
      pxRect(ctx, ax, oy, 3.1, 1, s, '#FAE675', 1.9, 1.9);
      pxRect(ctx, ax, oy, 5, 2, s, '#F5D342', 1.8, 1.8);
      pxRect(ctx, ax, oy, 3.6, 2.6, s, '#E3BE2E', 1.5, 1.5);
      break;
    case 'taiga':
      pxRect(ctx, ox, oy, 2.4, 4.1, s, '#5B3A24', 1, 1.4);
      pxRect(ctx, ox, oy, 5.1, 4.3, s, '#5B3A24', 0.9, 1.2);
      pxRect(ctx, ox, oy, 1, 3.1, s, '#275940', 3.8, 1.3);
      pxRect(ctx, ox, oy, 1.5, 2, s, '#337552', 2.8, 1.3);
      pxRect(ctx, ox, oy, 2, 0.9, s, '#448F64', 1.8, 1.3);
      pxRect(ctx, ox, oy, 2.4, 0.5, s, '#EEF7F2', 1, 0.8);
      pxRect(ctx, ox, oy, 4.1, 3.3, s, '#275940', 2.8, 1.2);
      pxRect(ctx, ox, oy, 4.6, 2.2, s, '#3B825B', 1.9, 1.2);
      pxRect(ctx, ox, oy, 5, 1.6, s, '#EEF7F2', 1, 0.7);
      break;
    case 'tulip':
      pxRect(ctx, ox, oy, 1.8, 3, s, '#377A44', 0.8, 2.3);
      pxRect(ctx, ox, oy, 3.7, 2.6, s, '#377A44', 0.8, 2.7);
      pxRect(ctx, ox, oy, 5.6, 3.2, s, '#377A44', 0.8, 2.1);
      pxRect(ctx, ax, oy, 1.1, 1.7, s, '#6E1E28', 2.2, 1.7);
      pxRect(ctx, ax, oy, 1.3, 1.8, s, '#E8424F', 1.8, 1.4);
      pxRect(ctx, ax, oy, 2.9, 1.1, s, '#784812', 2.4, 1.9);
      pxRect(ctx, ax, oy, 3.1, 1.2, s, '#F5BD38', 2, 1.6);
      pxRect(ctx, ax, oy, 4.9, 1.9, s, '#E8424F', 2, 1.6);
      pxRect(ctx, ax, oy, 5.4, 1.6, s, '#FBE26B', 0.9, 0.8);
      break;
    case 'oasis':
      pxRect(ctx, ox, oy, 1.4, 4.7, s, '#59A6B8', 5.2, 0.9);
      pxRect(ctx, ox, oy, 3.4, 2.1, s, '#7A5028', 1.1, 3.2);
      pxRect(ctx, ax, oy, 1, 1.4, s, '#367A42', 2.6, 1);
      pxRect(ctx, ax, oy, 4.3, 1.4, s, '#367A42', 2.6, 1);
      pxRect(ctx, ax, oy, 2, 0.7, s, '#519E59', 3.9, 1.1);
      pxRect(ctx, ax, oy, 3.1, 2.2, s, '#E6A029', 1.7, 1.1);
      break;
    case 'alpine':
      pxRect(ctx, ox, oy, 1.3, 2.8, s, '#2F6B4E', 2.8, 2.2);
      pxRect(ctx, ox, oy, 1.8, 1.7, s, '#408261', 1.8, 1.3);
      pxRect(ctx, ox, oy, 2.2, 1.1, s, '#F2F7F4', 1, 0.8);
      pxRect(ctx, ax, oy, 4.2, 2.6, s, '#6E695B', 2.6, 2.3);
      pxRect(ctx, ax, oy, 4.4, 2.8, s, '#FAF6EA', 2.2, 1.9);
      pxRect(ctx, ax, oy, 5.1, 3.3, s, '#F2C944', 0.9, 0.9);
      break;
    case 'bamboo':
    default:
      pxRect(ctx, ox, oy, 1.8, 1.1, s, '#2C7545', 1.1, 4.3);
      pxRect(ctx, ox, oy, 3.7, 0.8, s, '#3D9156', 1.1, 4.6);
      pxRect(ctx, ox, oy, 5.5, 1.6, s, '#2C7545', 1, 3.8);
      pxRect(ctx, ox, oy, 1.8, 2.5, s, '#8CD17D', 1.1, 0.5);
      pxRect(ctx, ox, oy, 3.7, 2.1, s, '#8CD17D', 1.1, 0.5);
      pxRect(ctx, ax, oy, 0.7, 1.7, s, '#52A865', 1.6, 0.9);
      pxRect(ctx, ax, oy, 4.6, 1.1, s, '#52A865', 1.8, 0.9);
      pxRect(ctx, ax, oy, 4.8, 2.7, s, '#6EC47A', 1.7, 0.9);
      break;
  }

  if (!reducedMotion && alpha > 0.45) {
    const t = (((26e-5 * now + 0.37 * tuft.phase) % 1) + 1) % 1;
    if (t < 0.72) {
      const p = t / 0.72;
      const px = x + 7 * Math.sin(p * Math.PI * 2 + tuft.phase) + 8 * p;
      const py = oy - 13 * p;
      const pa = alpha * Math.sin(p * Math.PI) * 0.82;
      const particleColor =
        tuft.style === 'lavender'
          ? '#A98CE6'
          : tuft.style === 'ginkgo' ||
            tuft.style === 'wattle' ||
            tuft.style === 'savanna' ||
            tuft.style === 'oasis'
          ? '#F5D342'
          : tuft.style === 'maple' ||
            tuft.style === 'tropical' ||
            tuft.style === 'rose' ||
            tuft.style === 'tulip'
          ? '#EB5C68'
          : tuft.style === 'taiga' || tuft.style === 'alpine'
          ? '#F7FAF7'
          : tuft.style === 'bamboo'
          ? '#6EC47A'
          : '#F59CC2';
      ctx.globalAlpha = pa;
      ctx.fillStyle = particleColor;
      ctx.fillRect(Math.round(px), Math.round(py), 2.5, 2.5);
    }
  }
  ctx.restore();
}

function drawPill(ctx, x, y, text, bg, fg, w, h) {
  const textColor = !fg || (bg === '#0b0b0b' && fg === '#0b0b0b') ? '#fffdf5' : fg;
  ctx.save();
  ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
  const pw = ctx.measureText(text).width + 14;
  const px = Math.max(8, Math.min(w - pw - 8, x - pw / 2));
  let py = y - 30;
  if (py < 8) py = Math.min(h - 28, y + 12);
  ctx.beginPath();
  ctx.roundRect(px, py, pw, 20, 999);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = '#0b0b0b';
  ctx.stroke();
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + pw / 2, py + 10.5);
  ctx.restore();
}

let precomputedPolys = null;
function getGlobePolys() {
  if (precomputedPolys) return precomputedPolys;
  const data = getLoadedData();
  if (!data) return [];
  precomputedPolys = data.polygons.map((poly) => {
    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    const rings = poly.rings.map((ring) => {
      const flat = [];
      const n = ring.length / 2;
      for (let i = 0; i < n; i++) {
        const lon1 = ring[2 * i] / 10;
        const lat1 = ring[2 * i + 1] / 10;
        const j = (i + 1) % n;
        const lon2 = ring[2 * j] / 10;
        const lat2 = ring[2 * j + 1] / 10;
        flat.push(lon1, lat1);
        if (lon1 < minLon) minLon = lon1;
        if (lon1 > maxLon) maxLon = lon1;
        if (lat1 < minLat) minLat = lat1;
        if (lat1 > maxLat) maxLat = lat1;
        const d = Math.hypot(lon2 - lon1, lat2 - lat1);
        if (d > 5 && Math.abs(lon2 - lon1) < 180) {
          const steps = Math.ceil(d / 5);
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            flat.push(lon1 + (lon2 - lon1) * t, lat1 + (lat2 - lat1) * t);
          }
        }
      }
      return flat;
    });
    return { code: poly.code, id: poly.id, rings, bbox: [minLon, minLat, maxLon, maxLat] };
  });
  return precomputedPolys;
}

const spriteImageCache = new Map();
function getSpriteImage(url, onLoad) {
  const resolved = assetUrl(url);
  let img = spriteImageCache.get(resolved);
  if (img) return img.complete && img.naturalWidth > 0 ? img : null;
  img = new window.Image();
  img.decoding = 'async';
  img.onload = () => onLoad();
  img.src = resolved;
  spriteImageCache.set(resolved, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export class GlobeCanvas {
  constructor(container, opts = {}) {
    this.container = container;
    this.opts = {
      theme: opts.theme ?? 'quiz',
      pins: opts.pins ?? [],
      arcs: opts.arcs ?? [],
      rings: opts.rings ?? [],
      botanicalTufts: opts.botanicalTufts ?? [],
      spriteMarkers: opts.spriteMarkers ?? [],
      explorer: opts.explorer ?? null,
      ripple: opts.ripple ?? null,
      highlightedCountries: opts.highlightedCountries ?? {},
      highlightedStrokes: opts.highlightedStrokes ?? {},
      focusTarget: opts.focusTarget ?? null,
      initialCenter: opts.initialCenter ?? { lon: 95, lat: 26, zoom: 1.22 },
      interactiveClick: opts.interactiveClick ?? false,
      onClickGlobe: opts.onClickGlobe ?? null,
      onClickSprite: opts.onClickSprite ?? null,
      onDraggingChange: opts.onDraggingChange ?? null,
      heightClass: opts.heightClass ?? 'gs-map-frame h-[440px] sm:h-[520px]',
      ariaLabel: opts.ariaLabel ?? 'Peta Asia interaktif',
      dataTest: opts.dataTest ?? 'simple-globe-canvas',
    };

    this.view = {
      lon: clampViewLon(this.opts.initialCenter.lon ?? 95),
      lat: clampViewLat(this.opts.initialCenter.lat ?? 26),
      zoom: clampZoom(this.opts.initialCenter.zoom ?? 1.22),
    };
    this.size = { width: 800, height: 500 };
    this.isDragging = false;
    this.hoveredSpriteId = null;
    this.pointers = new Map();
    this.dragState = null;
    this.pinchState = null;
    this.pinching = false;
    this.spriteHitboxes = [];
    this.ripples = [];
    this.arcStartTimes = new Map();
    this.focusAnim = null;
    this.focusRaf = 0;
    this.lastFocusSeq = -1;
    this.lastRippleSeq = -1;
    this.lastJumpSeq = -1;
    this.explorerHop = null;
    this.explorerHopEndMs = 0;
    this.explorerFacing = 1;
    this.baseDirty = true;
    this.rafId = 0;
    this.spriteNeedsRedraw = false;
    this.destroyed = false;

    this.baseCanvas = document.createElement('canvas');
    this.buildDom();
    this.bindEvents();
    this.unsubLocale = onLocaleChange(() => this.refreshLabels());
    this.applyPropSideEffects();
    this.drawLoop(performance.now());
  }

  refreshLabels() {
    if (!this.canvas || !this.controlsEl) return;
    this.canvas.setAttribute('aria-label', translateString(this.opts.ariaLabel));
    const map = { in: 'Perbesar peta', out: 'Perkecil peta', reset: 'Atur ulang tampilan peta' };
    for (const [key, txt] of Object.entries(map)) {
      this.controlsEl.querySelector(`[data-globe-ctrl="${key}"]`)?.setAttribute('aria-label', translateString(txt));
    }
  }

  buildDom() {
    const isLiving = this.opts.theme === 'living';
    this.wrapper = document.createElement('div');
    this.wrapper.dataset.test = this.opts.dataTest;
    this.wrapper.className = `relative w-full overflow-hidden overscroll-contain select-none ${this.opts.heightClass}`;

    const t = (s) => translateString(s);
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('translate', 'no');
    this.canvas.setAttribute('aria-label', t(this.opts.ariaLabel));
    this.canvas.dataset.zoom = this.view.zoom.toFixed(2);
    this.canvas.className = 'notranslate absolute inset-0 block h-full w-full touch-none cursor-grab';
    this.updateCursor();

    const controls = document.createElement('div');
    controls.className = 'pointer-events-auto absolute bottom-3 left-3 z-10 flex items-center gap-1.5';
    controls.innerHTML = `
      <button type="button" translate="no" data-globe-ctrl="in" aria-label="${t('Perbesar peta')}" class="gt-icon-btn notranslate">${iconHtml('plus', 'h-4 w-4', 2)}</button>
      <button type="button" translate="no" data-globe-ctrl="out" aria-label="${t('Perkecil peta')}" class="gt-icon-btn notranslate">${iconHtml('minus', 'h-4 w-4', 2)}</button>
      <button type="button" translate="no" data-globe-ctrl="reset" aria-label="${t('Atur ulang tampilan peta')}" class="gt-icon-btn notranslate">${iconHtml('rotateCcw', 'h-3.5 w-3.5', 2)}</button>
      ${
        this.opts.interactiveClick
          ? `<span class="gt-chip hidden sm:inline-flex">${iconHtml('compass', 'h-3 w-3', 2)}${t(
              isLiving ? 'GESER UNTUK LIHAT PETA · KLIK UNTUK INSPECT' : 'GESER UNTUK LIHAT PETA · KLIK UNTUK PIN'
            )}</span>`
          : ''
      }
    `;
    this.controlsEl = controls;

    this.wrapper.appendChild(this.canvas);
    this.wrapper.appendChild(controls);
    this.container.innerHTML = '';
    this.container.appendChild(this.wrapper);
  }

  updateCursor() {
    if (!this.canvas) return;
    const isLiving = this.opts.theme === 'living';
    const cursor = this.isDragging
      ? 'cursor-grabbing'
      : isLiving && this.hoveredSpriteId
      ? 'cursor-pointer'
      : this.opts.interactiveClick
      ? isLiving
        ? 'cursor-grab'
        : 'cursor-crosshair'
      : 'cursor-grab';
    this.canvas.className = `notranslate absolute inset-0 block h-full w-full touch-none ${cursor}`;
  }

  projection(w, h, zoom) {
    const base = Math.min(w / (ASIA_LON_SPAN * 1.18), h / (ASIA_LAT_SPAN * 1.28));
    return { scale: base * zoom, cx: w / 2, cy: h / 2 };
  }

  update(nextOpts = {}) {
    if (this.destroyed) return;
    const prevHeight = this.opts.heightClass;
    Object.assign(this.opts, nextOpts);
    if (nextOpts.heightClass && nextOpts.heightClass !== prevHeight) {
      this.wrapper.className = `relative w-full overflow-hidden overscroll-contain select-none ${this.opts.heightClass}`;
    }
    this.refreshLabels();
    this.baseDirty = true;
    this.applyPropSideEffects();
    this.updateCursor();
    this.scheduleRender();
  }

  applyPropSideEffects() {
    const now = performance.now();
    const { focusTarget, explorer, ripple, arcs } = this.opts;

    if (focusTarget && focusTarget.seq !== this.lastFocusSeq) {
      this.lastFocusSeq = focusTarget.seq;
      this.animateFocus(focusTarget);
    }

    const expCoord = readLatLon(explorer);
    const expFrom = readLatLon(explorer?.fromCoord ?? explorer?.from);
    if (explorer && expCoord && expCoord.lat != null) {
      if (explorer.jumpSeq !== this.lastJumpSeq) {
        this.lastJumpSeq = explorer.jumpSeq;
        const to = { lat: expCoord.lat, lon: expCoord.lon };
        const hasFrom =
          expFrom &&
          expFrom.lat != null &&
          (Math.abs(expFrom.lat - to.lat) > 0.05 || Math.abs(expFrom.lon - to.lon) > 0.05);
        const from = hasFrom ? { lat: expFrom.lat, lon: expFrom.lon } : null;
        if (from) {
          if (to.lon < from.lon - 0.01) this.explorerFacing = -1;
          else if (to.lon > from.lon + 0.01) this.explorerFacing = 1;
        }
        const durationMs = hasFrom ? 480 : 340;
        this.explorerHop = {
          seq: explorer.jumpSeq,
          startMs: now,
          from,
          to,
          durationMs,
        };
        this.explorerHopEndMs = now + durationMs;
        this.ripples.push({
          lat: to.lat,
          lon: to.lon,
          color: explorer.celebrating ? '#10b25a' : '#ffe600',
          sparkle: Boolean(explorer.celebrating),
          startMs: now + (hasFrom ? 390 : 120),
          durationMs: 560,
        });
      }
    } else {
      this.explorerHop = null;
    }

    const ripCoord = readLatLon(ripple);
    if (ripple && ripCoord && ripCoord.lat != null && ripple.seq !== this.lastRippleSeq) {
      this.lastRippleSeq = ripple.seq;
      this.ripples.push({
        lat: ripCoord.lat,
        lon: ripCoord.lon,
        color: ripple.color,
        sparkle: Boolean(ripple.sparkle),
        startMs: now,
        durationMs: 540,
      });
    }

    for (const arc of arcs) {
      if (arc.animateSeq === undefined) continue;
      const prev = this.arcStartTimes.get(arc.id);
      if (!prev || prev.seq !== arc.animateSeq) {
        this.arcStartTimes.set(arc.id, { seq: arc.animateSeq, startMs: now });
      }
    }
  }

  animateFocus(target) {
    const tc = readLatLon(target);
    if (!tc || !Number.isFinite(tc.lat) || !Number.isFinite(tc.lon)) return;
    if (this.focusRaf) {
      cancelAnimationFrame(this.focusRaf);
      this.focusRaf = 0;
    }
    this.focusAnim = {
      fromLon: this.view.lon,
      fromLat: this.view.lat,
      fromZoom: this.view.zoom,
      toLon: clampViewLon(tc.lon),
      toLat: clampViewLat(tc.lat),
      toZoom: clampZoom(target.zoom ?? this.view.zoom),
      startMs: performance.now(),
      durationMs: 520,
    };
    this.scheduleRender();
  }

  setView(next) {
    this.view = {
      lon: clampViewLon(Number(next.lon)),
      lat: clampViewLat(Number(next.lat)),
      zoom: clampZoom(Number(next.zoom)),
    };
    this.canvas.dataset.zoom = this.view.zoom.toFixed(2);
    this.baseDirty = true;
    this.scheduleRender();
  }

  bindEvents() {
    this.unsubSkippy = onSkippyLoaded(() => this.scheduleRender());

    const measure = () => {
      if (!this.wrapper) return;
      const rect = this.wrapper.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (w !== this.size.width || h !== this.size.height) {
          this.size = { width: w, height: h };
          this.baseDirty = true;
          this.scheduleRender();
        }
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(measure);
      this.resizeObs.observe(this.wrapper);
    }

    this.onControlsClick = (e) => {
      const btn = e.target.closest('[data-globe-ctrl]');
      if (!btn) return;
      const kind = btn.dataset.globeCtrl;
      this.focusAnim = null;
      if (kind === 'in') this.setView({ ...this.view, zoom: this.view.zoom * 1.25 });
      else if (kind === 'out') this.setView({ ...this.view, zoom: this.view.zoom * 0.8 });
      else if (kind === 'reset') {
        this.setView({
          lon: this.opts.initialCenter?.lon ?? 95,
          lat: this.opts.initialCenter?.lat ?? 26,
          zoom: this.opts.initialCenter?.zoom ?? 1.22,
        });
      }
    };
    this.controlsEl.addEventListener('click', this.onControlsClick);

    this.onPointerDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.focusAnim = null;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {}
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = Array.from(this.pointers.values());
        this.pinching = true;
        this.dragState = null;
        this.pinchState = {
          startDist: Math.max(12, Math.hypot(b.x - a.x, b.y - a.y)),
          startMidX: (a.x + b.x) / 2,
          startMidY: (a.y + b.y) / 2,
          origZoom: this.view.zoom,
          origLon: this.view.lon,
          origLat: this.view.lat,
        };
        this.setDragging(true);
      } else if (this.pointers.size === 1) {
        this.dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          moved: false,
        };
      }
    };

    this.onPointerMove = (e) => {
      if (this.pointers.has(e.pointerId)) {
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (this.pointers.size >= 2 && this.pinchState) {
        const [a, b] = Array.from(this.pointers.values());
        const dist = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y));
        const zoom = clampZoom(this.pinchState.origZoom * (dist / this.pinchState.startDist));
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const rect = this.canvas.getBoundingClientRect();
        const oldProj = this.projection(rect.width, rect.height, this.pinchState.origZoom);
        const newProj = this.projection(rect.width, rect.height, zoom);
        const startMidX = this.pinchState.startMidX - rect.left;
        const startMidY = this.pinchState.startMidY - rect.top;
        const geoLon = this.pinchState.origLon + (startMidX - oldProj.cx) / oldProj.scale;
        const geoLat = this.pinchState.origLat - (startMidY - oldProj.cy) / oldProj.scale;
        this.setView({
          lon: geoLon - (midX - rect.left - newProj.cx) / newProj.scale,
          lat: geoLat + (midY - rect.top - newProj.cy) / newProj.scale,
          zoom,
        });
        return;
      }

      if (!this.dragState || this.dragState.pointerId !== e.pointerId) {
        if (this.opts.theme === 'living' && e.pointerType === 'mouse') {
          const rect = this.canvas.getBoundingClientRect();
          const px = e.clientX - rect.left;
          const py = e.clientY - rect.top;
          let hitId = null;
          for (let i = this.spriteHitboxes.length - 1; i >= 0; i--) {
            const box = this.spriteHitboxes[i];
            if (Math.hypot(px - box.cx, py - box.cy) <= box.hitRadius) {
              hitId = box.id;
              break;
            }
          }
          if (hitId !== this.hoveredSpriteId) {
            this.hoveredSpriteId = hitId;
            this.updateCursor();
            this.scheduleRender();
          }
        }
        return;
      }

      const dx = e.clientX - this.dragState.lastX;
      const dy = e.clientY - this.dragState.lastY;
      const distMoved = Math.hypot(e.clientX - this.dragState.startX, e.clientY - this.dragState.startY);
      if (distMoved > (e.pointerType === 'touch' ? 7 : 5) && !this.dragState.moved) {
        this.dragState.moved = true;
        this.setDragging(true);
      }
      if (this.dragState.moved) {
        const scale = this.projection(this.size.width, this.size.height, this.view.zoom).scale;
        this.setView({
          ...this.view,
          lon: this.view.lon - dx / scale,
          lat: this.view.lat + dy / scale,
        });
      }
      this.dragState.lastX = e.clientX;
      this.dragState.lastY = e.clientY;
    };

    const endPointer = (e, allowClick) => {
      this.pointers.delete(e.pointerId);
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {}
      if (this.pointers.size < 2) this.pinchState = null;
      if (this.pointers.size === 1) {
        const [id, pt] = Array.from(this.pointers.entries())[0];
        this.dragState = { pointerId: id, startX: pt.x, startY: pt.y, lastX: pt.x, lastY: pt.y, moved: true };
        return;
      }
      const d = this.dragState;
      const wasPinch = this.pinching;
      this.dragState = null;
      this.pinching = false;
      if (d?.moved || wasPinch) {
        this.setDragging(false);
        return;
      }
      if (!allowClick || !this.opts.interactiveClick) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (this.opts.theme === 'living' && this.opts.onClickSprite && this.spriteHitboxes.length > 0) {
        for (let i = this.spriteHitboxes.length - 1; i >= 0; i--) {
          const box = this.spriteHitboxes[i];
          if (Math.hypot(px - box.cx, py - box.cy) <= box.hitRadius) {
            this.opts.onClickSprite(box.countryId);
            return;
          }
        }
      }

      if (!this.opts.onClickGlobe) return;
      const { scale, cx, cy } = this.projection(rect.width, rect.height, this.view.zoom);
      const lon = this.view.lon + (px - cx) / scale;
      const lat = this.view.lat - (py - cy) / scale;
      const rLat = Math.round(100 * lat) / 100;
      const rLon = Math.round(100 * lon) / 100;
      this.opts.onClickGlobe({
        lat: rLat,
        lon: rLon,
        country: findCountryAtCoord(rLat, rLon),
      });
    };

    this.onPointerUp = (e) => endPointer(e, true);
    this.onPointerCancel = (e) => endPointer(e, false);
    this.onPointerLeave = () => {
      if (this.hoveredSpriteId !== null) {
        this.hoveredSpriteId = null;
        this.updateCursor();
        this.scheduleRender();
      }
    };
    this.onWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.focusAnim = null;
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= 320;
      if (dy === 0) return;
      const factor = Math.exp(-Math.max(-180, Math.min(180, dy)) * (e.ctrlKey ? 0.009 : 0.0018));
      const nextZoom = clampZoom(this.view.zoom * factor);
      if (nextZoom === this.view.zoom) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const oldProj = this.projection(rect.width, rect.height, this.view.zoom);
      const newProj = this.projection(rect.width, rect.height, nextZoom);
      const geoLon = this.view.lon + (px - oldProj.cx) / oldProj.scale;
      const geoLat = this.view.lat - (py - oldProj.cy) / oldProj.scale;
      this.setView({
        lon: geoLon - (px - newProj.cx) / newProj.scale,
        lat: geoLat + (py - newProj.cy) / newProj.scale,
        zoom: nextZoom,
      });
    };

    this.onVisibility = () => {
      if (!document.hidden && !this.rafId) this.scheduleRender();
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  setDragging(dragging) {
    if (this.isDragging === dragging) return;
    this.isDragging = dragging;
    this.baseDirty = true;
    this.updateCursor();
    this.opts.onDraggingChange?.(dragging);
    this.scheduleRender();
  }

  renderBaseLayer() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width: w, height: h } = this.size;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (this.baseCanvas.width !== pw || this.baseCanvas.height !== ph) {
      this.baseCanvas.width = pw;
      this.baseCanvas.height = ph;
    }
    const ctx = this.baseCanvas.getContext('2d');
    if (!ctx) return;

    const isLiving = this.opts.theme === 'living';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { scale, cx, cy } = this.projection(w, h, this.view.zoom);
    const project = (lat, lon) => ({
      x: cx + (lon - this.view.lon) * scale,
      y: cy - (lat - this.view.lat) * scale,
    });
    const geoLeft = this.view.lon - cx / scale;
    const geoRight = this.view.lon + (w - cx) / scale;
    const geoTop = this.view.lat + cy / scale;
    const geoBottom = this.view.lat - (h - cy) / scale;

    const hlCountries = this.opts.highlightedCountries || {};
    const hlStrokes = this.opts.highlightedStrokes || {};
    const hlCount = Object.keys(hlCountries).length;
    const bloom = Math.min(1, hlCount / 65);

    if (isLiving) {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, lerpRgb([232, 234, 226], [190, 220, 217], bloom));
      grad.addColorStop(0.55, lerpRgb([224, 228, 221], [169, 206, 207], bloom));
      grad.addColorStop(1, lerpRgb([212, 219, 213], [148, 190, 195], bloom));
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = '#e5edf2';
    }
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = isLiving ? 'rgba(54, 72, 66, 0.13)' : 'rgba(11, 11, 11, 0.11)';
    ctx.lineWidth = isLiving ? 0.75 : 0.85;
    for (let lon = Math.ceil(geoLeft / 10) * 10; lon <= geoRight; lon += 10) {
      const x = cx + (lon - this.view.lon) * scale;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let lat = Math.ceil(geoBottom / 10) * 10; lat <= geoTop; lat += 10) {
      const y = cy - (lat - this.view.lat) * scale;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const fillMap = HIGHLIGHT_FILLS[isLiving ? 'living' : 'quiz'];
    const strokeMap = HIGHLIGHT_STROKES[isLiving ? 'living' : 'quiz'];
    const visible = [];
    for (const poly of getGlobePolys()) {
      const [minLon, minLat, maxLon, maxLat] = poly.bbox;
      if (maxLon < geoLeft - 1 || minLon > geoRight + 1 || maxLat < geoBottom - 1 || minLat > geoTop + 1) {
        continue;
      }
      const fillOverride = resolveHighlightFill(fillMap, hlCountries[poly.id] ?? hlCountries[poly.code]);
      const strokeOverride = resolveHighlightStroke(strokeMap, hlStrokes[poly.id] ?? hlStrokes[poly.code]);
      const rings = [];
      for (const ring of poly.rings) {
        if (ring.length < 6) continue;
        const pts = [];
        for (let i = 0; i < ring.length; i += 2) {
          pts.push(project(ring[i + 1], ring[i]));
        }
        if (pts.length >= 3) rings.push(pts);
      }
      if (rings.length > 0) {
        visible.push({ id: poly.id, code: poly.code, fillOverride, strokeOverride, rings });
      }
    }

    if (isLiving && hlCount > 0) {
      const zScale = Math.min(1.65, 0.9 + (this.view.zoom - 1) * 0.25);
      const fast = hlCount > 40 && (this.isDragging || this.focusAnim !== null);
      const layers = fast
        ? [{ width: 12 * zScale, color: '#9AC7C6' }]
        : [
            { width: 20 * zScale, color: '#B5D5D2' },
            { width: 10.5 * zScale, color: '#82BDC0' },
            { width: 3.2 * zScale, color: '#DCEEE9' },
          ];
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (const layer of layers) {
        ctx.strokeStyle = layer.color;
        ctx.lineWidth = layer.width;
        for (const item of visible) {
          if (!item.fillOverride) continue;
          for (const ring of item.rings) {
            ctx.beginPath();
            ctx.moveTo(ring[0].x, ring[0].y);
            for (let i = 1; i < ring.length; i++) ctx.lineTo(ring[i].x, ring[i].y);
            ctx.closePath();
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    for (const item of visible) {
      ctx.fillStyle = item.fillOverride ?? (isLiving ? '#F4ECD8' : '#fffdf5');
      ctx.strokeStyle =
        item.strokeOverride ??
        (item.fillOverride
          ? isLiving
            ? '#435437'
            : '#0b0b0b'
          : isLiving
          ? 'rgba(72, 66, 52, 0.45)'
          : 'rgba(11, 11, 11, 0.72)');
      ctx.lineWidth = item.fillOverride ? (isLiving ? 1.15 : 1.45) : 0.85;
      for (const ring of item.rings) {
        ctx.beginPath();
        ctx.moveTo(ring[0].x, ring[0].y);
        for (let i = 1; i < ring.length; i++) ctx.lineTo(ring[i].x, ring[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    if (isLiving) {
      const vig = ctx.createRadialGradient(w * 0.42, h * 0.38, Math.min(w, h) * 0.25, cx, cy, Math.hypot(w, h) * 0.62);
      vig.addColorStop(0, 'rgba(255, 253, 245, 0)');
      vig.addColorStop(0.82, 'rgba(34, 46, 42, 0.03)');
      vig.addColorStop(1, 'rgba(28, 40, 38, 0.13)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    this.baseDirty = false;
  }

  scheduleRender() {
    if (this.destroyed || this.rafId) return;
    this.rafId = requestAnimationFrame((now) => {
      this.rafId = 0;
      this.drawLoop(now);
    });
  }

  drawLoop(now) {
    if (this.destroyed || !this.canvas) return;
    let focusActive = false;
    if (this.focusAnim) {
      const t = Math.min(1, Math.max(0, (now - this.focusAnim.startMs) / this.focusAnim.durationMs));
      const ease = 1 - Math.pow(1 - t, 3);
      const dLon = this.focusAnim.toLon - this.focusAnim.fromLon;
      this.view = {
        lon: clampViewLon(this.focusAnim.fromLon + dLon * ease),
        lat: clampViewLat(this.focusAnim.fromLat + (this.focusAnim.toLat - this.focusAnim.fromLat) * ease),
        zoom: clampZoom(this.focusAnim.fromZoom + (this.focusAnim.toZoom - this.focusAnim.fromZoom) * ease),
      };
      this.canvas.dataset.zoom = this.view.zoom.toFixed(2);
      this.baseDirty = true;
      if (t < 1) {
        focusActive = true;
      } else {
        this.focusAnim = null;
      }
    }
    if (this.baseDirty) this.renderBaseLayer();

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width: w, height: h } = this.size;
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
      this.baseDirty = true;
      this.renderBaseLayer();
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    if (this.baseCanvas.width === pw && this.baseCanvas.height === ph) {
      ctx.drawImage(this.baseCanvas, 0, 0);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { scale, cx, cy } = this.projection(w, h, this.view.zoom);
    const project = (lat, lon) => ({
      x: cx + (lon - this.view.lon) * scale,
      y: cy - (lat - this.view.lat) * scale,
    });
    const inView = (p, pad = 0) => p.x >= -pad && p.x <= w + pad && p.y >= -pad && p.y <= h + pad;
    const isLiving = this.opts.theme === 'living';
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    let needsAnim = focusActive;
    const arcLabels = [];

    if (isLiving) {
      if (!reduced) needsAnim = true;
      for (const sp of OCEAN_SPARKLES) {
        const p = project(sp.lat, sp.lon);
        if (!inView(p, 12)) continue;
        const sx = p.x;
        const sy = p.y;
        const twinkle = reduced ? 0.55 : 0.35 + 0.65 * Math.sin(0.0018 * now + sp.phase);
        const drift = reduced ? 0 : 2 * Math.sin(0.001 * now + sp.phase);
        ctx.save();
        ctx.globalAlpha = 0.25 + 0.3 * twinkle;
        ctx.fillStyle = '#F7F3E3';
        ctx.fillRect(Math.round(sx + drift - 4), Math.round(sy), 8, 2);
        ctx.fillRect(Math.round(sx + drift - 1), Math.round(sy - 2), 4, 2);
        ctx.restore();
      }

      const tufts = this.opts.botanicalTufts || [];
      if (tufts.length > 0) {
        const visTufts = [];
        for (const t of tufts) {
          const tc = readLatLon(t);
          if (!tc || tc.lat == null) continue;
          const p = project(tc.lat, tc.lon);
          if (inView(p, 30)) visTufts.push({ tuft: t, sx: p.x, sy: p.y });
        }
        visTufts.sort((a, b) => a.sy - b.sy);
        for (const vt of visTufts) {
          if (vt.tuft.unlocked) drawFlora(ctx, vt.sx, vt.sy, vt.tuft, this.view.zoom, 1, now, reduced);
          else drawSeedSprout(ctx, vt.sx, vt.sy, 1);
        }
      }
    }

    // Optional range rings (used by Route Hop maxHopKm / arrivalRadius)
    for (const r of this.opts.rings || []) {
      const rc = readLatLon(r);
      const km = r.km ?? r.radiusKm ?? 0;
      if (!rc || rc.lat == null || !km) continue;
      const dLat = km / 111.32;
      const dLon = km / (111.32 * Math.max(0.2, Math.cos(rc.lat * DEG2RAD)));
      ctx.save();
      ctx.strokeStyle = r.color || '#0b0b0b';
      ctx.lineWidth = r.lineWidth || 1.75;
      if (r.dashed) ctx.setLineDash(r.dashed);
      ctx.beginPath();
      const segs = 72;
      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const p = project(rc.lat + dLat * Math.sin(th), rc.lon + dLon * Math.cos(th));
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    for (const arc of this.opts.arcs || []) {
      const fc = readLatLon(arc.from);
      const tc = readLatLon(arc.to);
      if (!fc || !tc || fc.lat == null || tc.lat == null) continue;
      let prog = 1;
      if (!reduced && arc.animateSeq !== undefined) {
        const rec = this.arcStartTimes.get(arc.id);
        if (rec && rec.seq === arc.animateSeq) {
          const t = Math.max(0, Math.min(1, (now - rec.startMs) / 420));
          prog = 1 - Math.pow(1 - t, 3);
          if (t < 1) needsAnim = true;
        }
      }
      const steps = Math.max(1, Math.round(40 * prog));
      ctx.save();
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 2.6;
      if (arc.dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      let mid = null;
      for (let i = 0; i <= steps; i++) {
        const t = i / 40;
        const p = project(fc.lat + (tc.lat - fc.lat) * t, fc.lon + (tc.lon - fc.lon) * t);
        if (i === 20) mid = { x: p.x, y: p.y };
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
      if (arc.label && mid && prog >= 0.72) {
        arcLabels.push({ x: mid.x, y: mid.y, text: arc.label });
      }
    }

    const hitboxes = [];
    const markers = this.opts.spriteMarkers || [];
    if (isLiving && markers.length > 0) {
      const visSprites = [];
      for (const m of markers) {
        const mc = readLatLon(m);
        if (!mc || mc.lat == null) continue;
        const p = project(mc.lat, mc.lon);
        if (inView(p, 44)) visSprites.push({ marker: m, sx: p.x, sy: p.y });
      }
      visSprites.sort((a, b) => a.sy - b.sy);
      let hoverPill = null;
      for (const vs of visSprites) {
        const img = getSpriteImage(vs.marker.spriteUrl, () => this.scheduleRender());
        if (!img) continue;
        const hovered = this.hoveredSpriteId === vs.marker.id;
        const zoomScale = Math.max(0.8, Math.min(1.45, 0.92 + (this.view.zoom - 1) * 0.22));
        const sz = Math.round(36 * (vs.marker.sizeScale ?? 1) * zoomScale * (hovered ? 1.15 : 1));
        const bob = reduced ? 0 : 2.8 * Math.abs(Math.sin(0.0026 * now + (vs.marker.phase ?? 0)));
        const sx = Math.round(vs.sx);
        const sy = Math.round(vs.sy);
        const gy = Math.round(sy - 0.86 * sz - bob);
        const bx = Math.round(sx - sz / 2);

        hitboxes.push({
          id: vs.marker.id,
          countryId: vs.marker.countryId,
          cx: sx,
          cy: Math.round(sy - 0.42 * sz),
          hitRadius: Math.max(18, Math.round(0.56 * sz)),
        });

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1, 0.34 * sz, 0.11 * sz, 0, 0, 2 * Math.PI);
        ctx.fillStyle = hovered ? 'rgba(255, 230, 0, 0.55)' : 'rgba(15, 42, 28, 0.32)';
        ctx.fill();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(img, bx, gy, sz, sz);
        if (vs.marker.mastered) {
          const mx = bx + sz - 4;
          const my = gy + 3;
          ctx.globalAlpha = reduced ? 1 : 0.55 + 0.45 * Math.sin(0.006 * now + (vs.marker.phase ?? 0));
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(mx - 1, my - 4, 2, 8);
          ctx.fillRect(mx - 4, my - 1, 8, 2);
          ctx.fillStyle = '#FFFDF5';
          ctx.fillRect(mx - 1, my - 1, 2, 2);
        }
        ctx.restore();

        if (hovered) {
          hoverPill = {
            x: sx,
            y: gy,
            text: vs.marker.sublabel ? `${vs.marker.label} · ${vs.marker.sublabel}` : vs.marker.label,
            mastered: Boolean(vs.marker.mastered),
          };
        } else if (!vs.marker.hideZoomLabel && this.view.zoom >= 1.95) {
          drawPill(
            ctx,
            sx,
            gy + 4,
            vs.marker.label,
            vs.marker.mastered ? '#ffe600' : '#fffdf5',
            '#0b0b0b',
            w,
            h
          );
        }
      }
      if (hoverPill) {
        drawPill(
          ctx,
          hoverPill.x,
          hoverPill.y + 2,
          hoverPill.text,
          hoverPill.mastered ? '#ffe600' : '#0b0b0b',
          hoverPill.mastered ? '#0b0b0b' : '#ffe600',
          w,
          h
        );
      }
    }
    this.spriteHitboxes = hitboxes;

    if (isLiving) {
      const tSec = reduced ? 0 : 0.001 * now;
      for (const cl of CLOUDS) {
        let lon = cl.baseLon + tSec * cl.speedDegPerSec;
        lon = 26 + ((((lon - 26) % 120) + 120) % 120);
        const p = project(cl.lat, lon);
        if (!inView(p, 60)) continue;
        const sc = Math.max(1.5, Math.round(2.2 * cl.scale * (0.85 + Math.min(0.4, (this.view.zoom - 1) * 0.25)) * 10) / 10);
        const ox = Math.round(p.x - 4 * sc);
        const oy = Math.round(p.y - 2 * sc);
        ctx.save();
        ctx.globalAlpha = 0.12;
        pxRect(ctx, ox, oy + 4, 1, 2, sc, '#2B3E3D', 6, 1.3);
        ctx.globalAlpha = 0.84;
        pxRect(ctx, ox, oy, 2, 0, sc, '#FAF6E8', 3, 1);
        pxRect(ctx, ox, oy, 1, 1, sc, '#FAF6E8', 6, 1);
        pxRect(ctx, ox, oy, 0, 2, sc, '#FAF6E8', 8, 1.1);
        ctx.globalAlpha = 0.52;
        pxRect(ctx, ox, oy, 1, 3, sc, '#CBD8D2', 6, 0.7);
        ctx.restore();
      }
    }

    if (!reduced && this.ripples.length > 0) {
      const alive = [];
      for (const rp of this.ripples) {
        const dt = now - rp.startMs;
        if (dt < 0) {
          alive.push(rp);
          needsAnim = true;
          continue;
        }
        const prog = dt / rp.durationMs;
        if (prog < 1) {
          alive.push(rp);
          needsAnim = true;
          const p = project(rp.lat, rp.lon);
          if (inView(p, 40)) drawRipple(ctx, p.x, p.y, prog, rp.color, 34, rp.sparkle);
        }
      }
      this.ripples = alive;
    }

    for (const lbl of arcLabels) {
      drawPill(ctx, lbl.x, lbl.y, lbl.text, '#0b0b0b', '#ffe600', w, h);
    }

    for (const pin of this.opts.pins || []) {
      const pc = readLatLon(pin);
      if (!pc || pc.lat == null) continue;
      const p = project(pc.lat, pc.lon);
      if (!inView(p, 40)) continue;
      const px = p.x;
      const py = p.y;
      const fill = pin.fill ?? pin.color ?? '#ffe600';
      const r = typeof pin.size === 'number' ? pin.size : pin.size === 'lg' ? 8.5 : pin.size === 'sm' ? 5 : 6.5;
      if (pin.pulse) {
        const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(now / 280);
        if (!reduced) needsAnim = true;
        ctx.beginPath();
        ctx.arc(px, py, r + 4.5 + 4.5 * pulse, 0, 2 * Math.PI);
        ctx.fillStyle = `${fill}30`;
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = fill;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(px, py, r, 0, 2 * Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0b0b0b';
      ctx.stroke();
      if (pin.label) {
        drawPill(ctx, px, py, pin.label, fill, pin.textColor ?? (fill === '#0b0b0b' ? '#fffdf5' : '#0b0b0b'), w, h);
      }
    }

    const exp = this.opts.explorer;
    const expC = readLatLon(exp);
    if (exp && expC && expC.lat != null) {
      let curLat = expC.lat;
      let curLon = expC.lon;
      let hopY = 0;
      let popScale = 1;
      let hopping = false;
      const hop = this.explorerHop;
      if (!reduced && hop) {
        const t = Math.max(0, Math.min(1, (now - hop.startMs) / hop.durationMs));
        if (t < 1) {
          needsAnim = true;
          if (hop.from) {
            hopping = true;
            const ease = 1 - Math.pow(1 - t, 3);
            curLat = hop.from.lat + (hop.to.lat - hop.from.lat) * ease;
            curLon = hop.from.lon + (hop.to.lon - hop.from.lon) * ease;
            hopY = 34 * Math.sin(Math.PI * t);
          } else {
            hopY = 24 * Math.pow(1 - t, 2);
            popScale = t < 0.65 ? 0.45 + (t / 0.65) * 0.68 : 1.13 - ((t - 0.65) / 0.35) * 0.13;
          }
        } else {
          hopY = 3.5 * Math.abs(Math.sin(Math.max(0, now - this.explorerHopEndMs) / 340));
          needsAnim = true;
        }
      } else if (!reduced) {
        hopY = 3.5 * Math.abs(Math.sin(now / 340));
        needsAnim = true;
      }

      const p = project(curLat, curLon);
      if (inView(p, 70)) {
        drawSkippy(ctx, p.x, p.y, hopY, Boolean(exp.celebrating), 1, popScale, {
          pose: hopping ? 'hop' : exp.pose,
          facing: exp.celebrating ? 1 : this.explorerFacing,
        });
      }
    }

    if (needsAnim && !document.hidden) {
      this.rafId = requestAnimationFrame((t) => {
        this.rafId = 0;
        this.drawLoop(t);
      });
    }
  }

  destroy() {
    this.destroyed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.focusRaf) cancelAnimationFrame(this.focusRaf);
    this.unsubSkippy?.();
    this.unsubLocale?.();
    this.resizeObs?.disconnect();
    this.controlsEl?.removeEventListener('click', this.onControlsClick);
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas?.removeEventListener('pointermove', this.onPointerMove);
    this.canvas?.removeEventListener('pointerup', this.onPointerUp);
    this.canvas?.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas?.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas?.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('visibilitychange', this.onVisibility);
    if (this.container) this.container.innerHTML = '';
  }
}
