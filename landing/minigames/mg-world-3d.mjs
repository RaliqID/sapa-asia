import * as THREE from '../vendor/three.module.js';
import { disposeObject3D, loadAnimatedGlbCharacter, spawnGlbProp, spawnWorldGlbScene } from './mg-assets.mjs';

const PLAYER_RADIUS = 0.52;

// 5x area expansion (~2.25x linear scale across a 420x420 sculpted archipelago)
export const ISLANDS = [
  { id: 'main', name: 'Alun-Alun Desa Festival', region: 'Pusat Festival', x: 0, z: 0, rx: 102, rz: 96, baseH: 1.6 },
  { id: 'east-isle', name: 'Pulau Taman Sakura', region: 'Asia Timur', x: 150, z: 0, rx: 38, rz: 38, baseH: 1.65 },
  { id: 'west-isle', name: 'Pulau Menara Observasi', region: 'Asia Barat', x: -150, z: 0, rx: 38, rz: 38, baseH: 1.65 },
  { id: 'north-isle', name: 'Pulau Kincir & Lentera Utara', region: 'Asia Tengah', x: 0, z: -144, rx: 36, rz: 35, baseH: 1.7 },
  { id: 'south-isle', name: 'Pulau Pelabuhan Jalur Sutra', region: 'Asia Selatan', x: 0, z: 144, rx: 36, rz: 35, baseH: 1.55 },
];

// Enterable Grand Hall footprints (flat leveled plateaus + roof auto-hide + walkable interiors)
export const GRAND_HALLS = [
  {
    id: 'grand-hall',
    name: 'Balai Agung Sapa Asia',
    x: 0,
    z: -32,
    width: 20,
    depth: 16,
    doorWidth: 4.4,
    floorH: 2.35,
  },
  {
    id: 'sakura-house',
    name: 'Rumah Teh Sakura',
    x: 152,
    z: -15,
    width: 16,
    depth: 12,
    doorWidth: 4.0,
    floorH: 2.3,
  },
];

const TERRAIN_HILLS = [
  // Dramatic Lantern-Valley highlands, NW Waterfall Cliff & NE Windmill Ridge
  { x: -44, z: -64, h: 11.5, r: 32 },
  { x: 44, z: -64, h: 10.2, r: 32 },
  { x: 68, z: -36, h: 6.8, r: 28 },
  { x: -68, z: -36, h: 7.2, r: 28 },
  { x: 64, z: 48, h: 6.2, r: 30 },
  { x: -60, z: 50, h: 5.8, r: 28 },
  { x: 0, z: 66, h: 3.4, r: 24 },
  { x: 32, z: -10, h: 0.75, r: 16 },
  { x: -32, z: -10, h: 0.7, r: 16 },
  // Outer island peaks
  { x: 168, z: 16, h: 6.4, r: 22 },
  { x: -166, z: -12, h: 8.6, r: 23 },
  { x: 0, z: -164, h: 6.8, r: 22 },
  { x: -20, z: 160, h: 4.8, r: 19 },
  { x: 20, z: 160, h: 4.8, r: 19 },
];

export const BRIDGES = [
  { id: 'bridge-east', axis: 'x', a: 94.0, b: 118.0, fixed: 0, halfW: 2.6, arch: 1.35 },
  { id: 'bridge-west', axis: 'x', a: -118.0, b: -94.0, fixed: 0, halfW: 2.6, arch: 1.35 },
  { id: 'bridge-north', axis: 'z', a: -114.5, b: -89.5, fixed: 0, halfW: 2.6, arch: 1.35 },
  { id: 'bridge-south', axis: 'z', a: 89.5, b: 114.5, fixed: 0, halfW: 2.6, arch: 1.35 },
];

const PATH_SEGMENTS = [
  // Grand cross-archipelago highways across all 5 islands
  [0, 0, 174, 0, 3.1],
  [0, 0, -174, 0, 3.1],
  [0, 0, 0, -162, 3.1],
  [0, 0, 0, 162, 3.1],
  // Scenic inner ring road around the Main Island valley
  [0, 48, 44, 34, 2.5],
  [44, 34, 56, 0, 2.5],
  [56, 0, 42, -32, 2.5],
  [42, -32, 0, -48, 2.5],
  [0, -48, -42, -32, 2.5],
  [-42, -32, -56, 0, 2.5],
  [-56, 0, -44, 34, 2.5],
  [-44, 34, 0, 48, 2.5],
  // Spurs to Ramen Stall, Souvenir Kiosk, West Pier, and Sakura Tea House
  [24, 0, 32, -10, 2.5],
  [-24, 0, -32, -10, 2.5],
  [-56, 0, -78, 34, 2.4],
  [-78, 34, -90, 36, 2.4],
  [152, 0, 152, -15, 2.6],
];

const SKY_PRESETS = {
  pagi: {
    zenith: 0x26354a,
    mid: 0x43566e,
    horizon: 0x7b8ea3,
    cloudDark: 0x283649,
    cloudLight: 0x8ea3b8,
    fog: 0x7b8da0,
    sun: 0xe6f0fa,
    sunInt: 2.15,
    hemiSky: 0xaec2d6,
    hemiGnd: 0x5c6f6a,
    hemiInt: 1.25,
    fillInt: 0.62,
    water: 0x1e5c82,
    waterShallow: 0x4caab8,
    waterMid: 0x1a5f85,
    waterDeep: 0x0b2d4d,
    cloud: 0x627488,
    cloudEmissive: 0x3b4d61,
    night: 0,
  },
  senja: {
    zenith: 0x1b2338,
    mid: 0x4e4257,
    horizon: 0xb8765c,
    cloudDark: 0x22263b,
    cloudLight: 0xd48e6a,
    fog: 0x785f66,
    sun: 0xffb87a,
    sunInt: 2.1,
    hemiSky: 0xd2a898,
    hemiGnd: 0x4c4448,
    hemiInt: 1.0,
    fillInt: 0.52,
    water: 0x1d4768,
    waterShallow: 0x4d8694,
    waterMid: 0x1d4e6e,
    waterDeep: 0x102642,
    cloud: 0x5b4d5f,
    cloudEmissive: 0x7a4f4a,
    night: 0.48,
  },
  malam: {
    zenith: 0x070e1c,
    mid: 0x121f33,
    horizon: 0x1e3247,
    cloudDark: 0x08101f,
    cloudLight: 0x29415c,
    fog: 0x152536,
    sun: 0xa8c6eb,
    sunInt: 1.28,
    hemiSky: 0x456685,
    hemiGnd: 0x19282c,
    hemiInt: 0.92,
    fillInt: 0.44,
    water: 0x0e2842,
    waterShallow: 0x1c4b61,
    waterMid: 0x0f2f4d,
    waterDeep: 0x061529,
    cloud: 0x223347,
    cloudEmissive: 0x111f2e,
    night: 1,
  },
};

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
  let f = 1 - smoothstep(9.0, 11.8, plazaDist);
  // Paved courtyard in front of Grand Hall
  const hallYard = Math.hypot((x - 0) / 12, (z + 20) / 6.5);
  f = Math.max(f, 1 - smoothstep(0.75, 1.15, hallYard));
  for (const [ax, az, bx, bz, halfW] of PATH_SEGMENTS) {
    const d = distToSegment(x, z, ax, az, bx, bz);
    const w = 1 - smoothstep(halfW - 0.7, halfW + 1.1, d);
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
  let baseLand = 1.6;
  for (const isl of ISLANDS) {
    const warp = Math.sin(x * 0.045 + isl.z * 0.02) * 0.045 + Math.cos(z * 0.045 - isl.x * 0.02) * 0.045;
    const r = Math.hypot((x - isl.x) / isl.rx, (z - isl.z) / isl.rz) + warp;
    const mask = 1 - smoothstep(0.72, 1.07, r);
    if (mask > maxMask) {
      maxMask = mask;
      baseLand = isl.baseH;
    }
  }
  if (maxMask <= 0.001) return -2.4;

  let h = -2.4 + (baseLand + 2.4) * maxMask;

  const interior = smoothstep(0.32, 0.85, maxMask);
  if (interior > 0.001) {
    let hillBoost = 0;
    for (const hill of TERRAIN_HILLS) {
      const d = Math.hypot(x - hill.x, z - hill.z);
      if (d < hill.r) {
        const w = 1 - smoothstep(0, hill.r, d);
        hillBoost += hill.h * (w * w * 0.55 + w * 0.45);
      }
    }
    const plazaFlat = smoothstep(10.5, 19.0, Math.hypot(x, z));
    const roadTame = 1 - samplePathFactor(x, z) * 0.42;
    const micro = (
      Math.sin(x * 0.055) * Math.cos(z * 0.055) * 0.42
      + Math.sin((x + z) * 0.095) * 0.20
    ) * plazaFlat;
    h += (hillBoost * roadTame + micro) * interior;
  }

  // Smoothly level flat plateaus underneath both Grand Enterable Halls
  for (const hall of GRAND_HALLS) {
    const padX = Math.max(0, Math.abs(x - hall.x) - hall.width * 0.56);
    const padZ = Math.max(0, Math.abs(z - hall.z) - hall.depth * 0.56);
    const distOutside = Math.hypot(padX, padZ);
    const flatBlend = 1 - smoothstep(0, 9.5, distOutside);
    if (flatBlend > 0.001) {
      h = h + (hall.floorH - h) * flatBlend;
    }
  }
  return h;
}

function getBridgeEndpoints(br) {
  const yA = br.axis === 'x'
    ? Math.max(1.3, sampleTerrainHeight(br.a, br.fixed))
    : Math.max(1.3, sampleTerrainHeight(br.fixed, br.a));
  const yB = br.axis === 'x'
    ? Math.max(1.3, sampleTerrainHeight(br.b, br.fixed))
    : Math.max(1.3, sampleTerrainHeight(br.fixed, br.b));
  return { yA, yB };
}

function resolveZoneName(x, z) {
  const inside = isInsideGrandHall(x, z);
  if (inside) return `Di Dalam ${inside.name}`;
  if (x > 106) return 'Pulau Taman Sakura';
  if (x < -106) return 'Pulau Menara Observasi';
  if (z < -102) return 'Pulau Kincir & Lentera Utara';
  if (z > 102) return 'Pulau Pelabuhan Jalur Sutra';
  if (Math.abs(x) < 20 && z < -16 && z > -48) return 'Halaman Balai Agung Sapa Asia';
  if (x > 22 && Math.abs(z) < 28) return 'Pasar Kuliner & Kedai Ramen';
  if (x < -22 && Math.abs(z) < 28) return 'Kios Suvenir & Dermaga Barat';
  if (z > 24) return 'Bazar Detektif Selatan';
  if (z < -42) return 'Dataran Tinggi Kincir Utara';
  return 'Alun-Alun Desa Festival';
}

export function sampleIslandGround(x, z) {
  // Elevated polished interior floorboards inside enterable Grand Halls
  for (const hall of GRAND_HALLS) {
    if (
      Math.abs(x - hall.x) <= hall.width * 0.5 + 0.5
      && Math.abs(z - hall.z) <= hall.depth * 0.5 + 1.2
    ) {
      const insideRoom = Math.abs(x - hall.x) <= hall.width * 0.5 && Math.abs(z - hall.z) <= hall.depth * 0.5;
      const onPorch = Math.abs(x - hall.x) <= hall.doorWidth * 0.72 && z >= hall.z + hall.depth * 0.5 && z <= hall.z + hall.depth * 0.5 + 2.2;
      if (insideRoom) {
        return { walkable: true, height: hall.floorH + 0.14, zone: { id: hall.id, name: `Di Dalam ${hall.name}` } };
      }
      if (onPorch) {
        const t = 1 - Math.max(0, Math.min(1, (z - (hall.z + hall.depth * 0.5)) / 2.2));
        return { walkable: true, height: hall.floorH + t * 0.14, zone: { id: hall.id, name: `Serambi ${hall.name}` } };
      }
    }
  }

  for (const br of BRIDGES) {
    if (br.axis === 'x') {
      if (x >= br.a && x <= br.b && Math.abs(z - br.fixed) <= br.halfW) {
        const t = Math.max(0, Math.min(1, (x - br.a) / (br.b - br.a)));
        const { yA, yB } = getBridgeEndpoints(br);
        const h = yA + (yB - yA) * t + Math.sin(t * Math.PI) * br.arch + 0.08;
        return { walkable: true, height: h, zone: { id: br.id, name: x > 0 ? 'Jembatan Timur' : 'Jembatan Barat' } };
      }
    } else if (z >= br.a && z <= br.b && Math.abs(x - br.fixed) <= br.halfW) {
      const t = Math.max(0, Math.min(1, (z - br.a) / (br.b - br.a)));
      const { yA, yB } = getBridgeEndpoints(br);
      const h = yA + (yB - yA) * t + Math.sin(t * Math.PI) * br.arch + 0.08;
      return { walkable: true, height: h, zone: { id: br.id, name: z < 0 ? 'Jembatan Utara' : 'Jembatan Selatan' } };
    }
  }
  // West Wooden Pier Extension to Moored Sailing Ship
  if (x >= -106.0 && x <= -84.0 && z >= 33.0 && z <= 39.2) {
    return { walkable: true, height: 1.62, zone: { id: 'pier', name: 'Dermaga Phinisi' } };
  }
  const h = sampleTerrainHeight(x, z);
  if (h >= 0.24) {
    return { walkable: true, height: h, zone: { id: 'terrain', name: resolveZoneName(x, z) } };
  }
  return { walkable: false, height: h, zone: ISLANDS[0] };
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

    // Full 360-degree overcast dark storm-cloud canopy projected across upper hemisphere
    if (d.y > -0.04) {
      vec2 proj = d.xz / (max(d.y, 0.09) + 0.18);
      vec2 drift = vec2(uTime * 0.016, uTime * 0.009);
      float c1 = sFbm(proj * 1.15 + drift);
      float c2 = sFbm(proj * 2.35 - drift * 1.35 + vec2(4.2, 7.1));
      float cloudCover = smoothstep(0.16, 0.78, c1 * 0.68 + c2 * 0.46);
      float billow = smoothstep(0.32, 0.88, c1 * 0.55 + c2 * 0.55);
      // Dark brooding cloud bellies + silver/warm glowing cloud rims
      vec3 cloudCol = mix(uCloudDark, uCloudLight, smoothstep(0.25, 0.85, c2 * 0.72 + (1.0 - ny) * 0.38));
      cloudCol = mix(cloudCol, uCloudDark * 0.78, billow * 0.45);
      float horizonFade = smoothstep(-0.02, 0.24, d.y);
      baseSky = mix(baseSky, cloudCol, clamp(cloudCover * 0.92 * horizonFade, 0.0, 0.94));
    }

    gl_FragColor = vec4(baseSky, 1.0);
  }
`;

function createSkyDomeAndStars(scene, preset) {
  const radius = 560;
  const skyGeo = new THREE.SphereGeometry(radius, 36, 22);
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new THREE.Color(preset.zenith) },
    uMid: { value: new THREE.Color(preset.mid) },
    uHorizon: { value: new THREE.Color(preset.horizon) },
    uCloudDark: { value: new THREE.Color(preset.cloudDark || 0x283649) },
    uCloudLight: { value: new THREE.Color(preset.cloudLight || 0x8ea3b8) },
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
  return {
    update(target, blend, nightFactor, elapsed) {
      uniforms.uTime.value = elapsed;
      tmp.setHex(target.zenith); uniforms.uZenith.value.lerp(tmp, blend);
      tmp.setHex(target.mid); uniforms.uMid.value.lerp(tmp, blend);
      tmp.setHex(target.horizon); uniforms.uHorizon.value.lerp(tmp, blend);
      tmp.setHex(target.cloudDark || 0x283649); uniforms.uCloudDark.value.lerp(tmp, blend);
      tmp.setHex(target.cloudLight || 0x8ea3b8); uniforms.uCloudLight.value.lerp(tmp, blend);
      starMat.opacity = Math.max(0, (nightFactor - 0.35) / 0.65) * (0.62 + Math.sin(elapsed * 2.2) * 0.18);
      stars.rotation.y = elapsed * 0.005;
    },
  };
}

function buildTerrainHeightMapTexture() {
  const size = 256;
  const span = 430;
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
    vec2 uv = (xz + 215.0) / 430.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -2.4;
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
    vec2 uv = (xz + 215.0) / 430.0;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return -2.4;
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
  const waterGeo = new THREE.PlaneGeometry(1200, 1200, 84, 84);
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

function createSculptedTerrainGroup() {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(430, 430, 180, 180);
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

    const mottling = Math.sin(vx * 0.14) * Math.cos(vz * 0.15) * 0.5 + 0.5;
    const fine = Math.sin(vx * 0.42 + vz * 0.38) * 0.5 + 0.5;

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
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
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

function setObjectFade(obj, opacity) {
  obj.traverse(child => {
    if (!child.isMesh || !child.material) return;
    if (opacity < 0.99 && !child.userData._mgFadeCloned) {
      child.material = Array.isArray(child.material)
        ? child.material.map(mm => mm.clone())
        : child.material.clone();
      child.userData._mgFadeCloned = true;
    }
    const activeMats = Array.isArray(child.material) ? child.material : [child.material];
    for (const m of activeMats) {
      m.transparent = opacity < 0.99;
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

// =========================================================================
// GRAND ENTERABLE HALLS (Walk straight inside through wide open doorways!)
// =========================================================================
function buildEnterableGrandHall(parent, colliders, hall, { windowGlowMats, roofGroups, hearthFlames }) {
  const { x, z, width: W, depth: D, doorWidth, floorH } = hall;
  const isMain = hall.id === 'grand-hall';
  const wallH = isMain ? 5.2 : 4.4;
  const wallT = 0.55;
  const hw = W * 0.5;
  const hd = D * 0.5;

  const grp = new THREE.Group();
  grp.position.set(x, floorH, z);
  parent.add(grp);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b9282, roughness: 0.9 });
  const floorMat = new THREE.MeshStandardMaterial({ color: isMain ? 0xb47c48 : 0xc69e63, roughness: 0.72 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: isMain ? 0x9d2b24 : 0x2b6e56, roughness: 0.85 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xe6b655, roughness: 0.38, metalness: 0.45 });
  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.86 });
  const timberMat = new THREE.MeshStandardMaterial({ color: 0x5c3720, roughness: 0.82 });
  const pillarRedMat = new THREE.MeshStandardMaterial({ color: 0xa63125, roughness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: isMain ? 0x214a3e : 0x8d2d26, roughness: 0.65 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffb347, emissiveIntensity: 0.75, roughness: 0.3 });
  windowGlowMats.push(windowMat);

  // 1. Stone foundation + polished timber interior floor + front porch ramp
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(W + 1.2, 1.5, D + 1.2), stoneMat);
  foundation.position.y = -0.68;
  foundation.receiveShadow = true;
  grp.add(foundation);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.18, D - 0.1), floorMat);
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  grp.add(floor);

  const porch = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 2.4, 0.24, 2.5), stoneMat);
  porch.position.set(0, -0.02, hd + 1.2);
  porch.receiveShadow = true;
  grp.add(porch);

  // Woven festival runner carpet leading from entrance into interior
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(doorWidth - 1.1, 0.04, D - 2.6), carpetMat);
  carpet.position.set(0, 0.15, 0.5);
  carpet.receiveShadow = true;
  grp.add(carpet);

  // 2. Solid Perimeter Walls WITH WIDE OPEN FRONT DOORWAY (South side: +Z)
  const cutoutGrp = new THREE.Group();
  grp.add(cutoutGrp);

  const addWall = (lx, lz, w, d, h = wallH, mat = plasterMat, targetGrp = grp) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(lx, h * 0.5 + 0.12, lz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    targetGrp.add(mesh);
    colliders.addBox(x + lx, z + lz, w * 0.5, d * 0.5, 0, floorH + h + 0.5);
  };

  // Back wall (-Z), Left wall (-X), Right wall (+X)
  addWall(0, -hd + wallT * 0.5, W, wallT);
  addWall(-hw + wallT * 0.5, 0, wallT, D);
  addWall(hw - wallT * 0.5, 0, wallT, D);

  // Front wall (+Z) split cleanly around open doorway (fades cleanly with roof when inside!)
  const sideWallW = (W - doorWidth) * 0.5;
  addWall(-hw + sideWallW * 0.5, hd - wallT * 0.5, sideWallW, wallT, wallH, plasterMat, cutoutGrp);
  addWall(hw - sideWallW * 0.5, hd - wallT * 0.5, sideWallW, wallT, wallH, plasterMat, cutoutGrp);

  // Timber beams & header lintel above the open doorway (high enough to walk cleanly under)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 0.8, 0.9, wallT + 0.25), timberMat);
  lintel.position.set(0, wallH - 0.35, hd - wallT * 0.5);
  lintel.castShadow = true;
  cutoutGrp.add(lintel);

  // Ornate glowing entrance pillars + lanterns flanking the open doorway
  for (const s of [-1, 1]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, wallH + 0.2, 12), pillarRedMat);
    col.position.set(s * (doorWidth * 0.5 + 0.12), wallH * 0.5 + 0.1, hd + 0.18);
    col.castShadow = true;
    cutoutGrp.add(col);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.42), windowMat);
    lamp.position.set(s * (doorWidth * 0.5 + 0.12), 3.25, hd + 0.85);
    cutoutGrp.add(lamp);
  }

  // Timber frame corner columns + warm glowing side windows
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.68, wallH + 0.2, 0.68), timberMat);
      post.position.set(sx * (hw - 0.15), wallH * 0.5 + 0.1, sz * (hd - 0.15));
      post.castShadow = true;
      grp.add(post);
    }
    // Two glowing framed windows on left & right walls
    for (const wz of [-D * 0.22, D * 0.22]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(wallT + 0.14, 1.85, 2.2), windowMat);
      pane.position.set(sx * (hw - wallT * 0.5), 2.45, wz);
      grp.add(pane);
    }
  }

  // 3. GRAND INTERIOR FURNISHINGS (Firelit Stone Hearth + Map/Tea Table + Benches + Lanterns!)
  // Warm interior chandelier point light
  const roomLight = new THREE.PointLight(0xffc978, 2.6, 26, 1.5);
  roomLight.position.set(0, wallH - 0.7, 0);
  grp.add(roomLight);

  // Crackling Stone Hearth Fireplace on the back wall (-Z)
  const hearth = new THREE.Group();
  hearth.position.set(0, 0.14, -hd + 1.45);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(3.8, wallH + 2.6, 1.6), stoneMat);
  chimney.position.y = (wallH + 2.6) * 0.5;
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.34, 1.9), timberMat);
  mantel.position.y = 2.45;
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.8, 0.8), new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.95 }));
  firebox.position.set(0, 0.95, 0.55);
  const flameMat = new THREE.MeshStandardMaterial({ color: 0xffd26a, emissive: 0xff6e1a, emissiveIntensity: 2.2, roughness: 0.2 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.25, 7), flameMat);
  flame.position.set(0, 0.78, 0.65);
  const fireLight = new THREE.PointLight(0xff8a30, 3.2, 18, 1.6);
  fireLight.position.set(0, 1.25, 1.4);
  hearth.add(chimney, mantel, firebox, flame, fireLight);
  grp.add(hearth);
  hearthFlames.push({ flame, light: fireLight, phase: x * 0.1 });
  colliders.addBox(x, z - hd + 1.45, 1.95, 0.95, 0, floorH + 3.0);

  // Central Interior Table (Expedition Map Table in Main Hall / Tea Feast Table in Sakura House)
  const tableW = isMain ? 4.4 : 3.2;
  const tableD = isMain ? 2.6 : 2.2;
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(tableW, 0.22, tableD), timberMat);
  tableTop.position.set(0, 1.05, 0.2);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  grp.add(tableTop);
  for (const lx of [-tableW * 0.42, tableW * 0.42]) {
    for (const lz of [-tableD * 0.38, tableD * 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.98, 0.24), timberMat);
      leg.position.set(lx, 0.54, 0.2 + lz);
      grp.add(leg);
    }
  }
  colliders.addBox(x, z + 0.2, tableW * 0.5, tableD * 0.5, 0, floorH + 1.5);

  if (isMain) {
    // Glowing golden compass & emerald Asia relief centerpiece on the hall table
    const mapPlate = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.85), new THREE.MeshStandardMaterial({ color: 0x1c4a3b, roughness: 0.5 }));
    mapPlate.position.set(0, 1.2, 0.2);
    const compassOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trimGoldMat);
    compassOrb.position.set(0, 1.65, 0.2);
    grp.add(mapPlate, compassOrb);
    // Side cozy wooden benches inside the Grand Hall
    for (const sx of [-1, 1]) {
      void spawnGlbProp('stall-bench.glb', { targetHeight: 0.92 }).then(b => {
        b.position.set(sx * (hw - 2.6), 0.14, 0.5);
        b.rotation.y = sx * (Math.PI / 2);
        grp.add(b);
      });
      void spawnGlbProp('crate.glb', { targetHeight: 1.05 }).then(c => {
        c.position.set(sx * (hw - 2.2), 0.14, -hd + 2.4);
        grp.add(c);
      });
      void spawnGlbProp('barrel.glb', { targetHeight: 1.0 }).then(b => {
        b.position.set(sx * (hw - 3.6), 0.14, -hd + 2.2);
        grp.add(b);
      });
    }
  } else {
    // Sakura Tea House interior cups & bowls on the central table
    void spawnGlbProp('cup-tea.glb', { targetHeight: 0.34 }).then(m => { m.position.set(-0.7, 1.16, 0.2); grp.add(m); });
    void spawnGlbProp('cup-tea.glb', { targetHeight: 0.34 }).then(m => { m.position.set(0.7, 1.16, 0.2); grp.add(m); });
    void spawnGlbProp('bowl-soup.glb', { targetHeight: 0.44 }).then(m => { m.position.set(0, 1.16, 0.2); grp.add(m); });
    for (const sx of [-1, 1]) {
      void spawnGlbProp('stall-bench.glb', { targetHeight: 0.85 }).then(b => {
        b.position.set(sx * (hw - 2.3), 0.14, 0.2);
        b.rotation.y = sx * (Math.PI / 2);
        grp.add(b);
      });
    }
  }

  // 4. GRAND DOUBLE-TIER ROOF GROUP (Fades cleanly together with front facade when player walks inside!)
  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.78, 2.8, 4), roofMat);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.scale.set(W / Math.max(W, D) * 1.12, 1, D / Math.max(W, D) * 1.12);
  roofLower.position.y = wallH + 1.45;
  roofLower.castShadow = true;

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(Math.max(W, D) * 0.44, 1.9, 4), roofMat);
  roofUpper.rotation.y = Math.PI / 4;
  roofUpper.scale.set(W / Math.max(W, D) * 1.12, 1, D / Math.max(W, D) * 1.12);
  roofUpper.position.y = wallH + 3.25;
  roofUpper.castShadow = true;

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(W * 0.42, 0.26, 0.34), trimGoldMat);
  ridgeBeam.position.y = wallH + 4.18;

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.85, 0.22), trimGoldMat);
  signBoard.position.set(0, wallH + 0.25, hd + 0.35);

  cutoutGrp.add(roofLower, roofUpper, ridgeBeam, signBoard);
  roofGroups.push({ hall, roofGrp: cutoutGrp, opacity: 1 });

  return {
    id: `interior-${hall.id}`,
    kind: 'toybox',
    label: isMain ? 'Meja Peta & Perapian Balai Agung' : 'Meja Jamuan Teh Sakura',
    x,
    z: z + 0.2,
    y: floorH + 0.14,
    radius: 3.6,
    group: grp,
    animMesh: flame,
    pulse: 0,
  };
}

function buildStorybookCottage(parent, colliders, { x, z, ry = 0, scale = 3.8, withWindmill = false, withWatermill = false, spinningWheels, windowGlowMats, occluders }) {
  const groundY = sampleTerrainHeight(x, z) - 0.16;
  const house = new THREE.Group();
  house.position.set(x, groundY, z);
  house.rotation.y = ry;
  parent.add(house);

  const half = scale * 0.5;
  colliders.addBox(x, z, half + 0.14, half + 0.14, ry, groundY + scale * 1.45);
  occluders.push({ obj: house, x, z, r: half + 1.2, opacity: 1 });

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(scale + 0.24, 1.5, scale + 0.24),
    new THREE.MeshStandardMaterial({ color: 0x8d8678, roughness: 0.92 }),
  );
  plinth.position.y = -0.68;
  plinth.receiveShadow = true;
  house.add(plinth);

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffd584,
    emissive: 0xffab3b,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  windowGlowMats.push(glowMat);
  const glowCore = new THREE.Mesh(new THREE.BoxGeometry(scale * 0.86, scale * 0.62, scale * 0.86), glowMat);
  glowCore.position.y = scale * 0.48;
  house.add(glowCore);

  void placeProp(house, 'wall-wood-door.glb', { x: 0, z: half, y: 0, ry: Math.PI / 2, scale });
  void placeProp(house, 'wall-wood-window-shutters.glb', { x: 0, z: -half, y: 0, ry: Math.PI / 2, scale });
  void placeProp(house, 'wall-wood-window-shutters.glb', { x: -half, z: 0, y: 0, ry: 0, scale });
  void placeProp(house, 'wall-wood.glb', { x: half, z: 0, y: 0, ry: 0, scale });
  void placeProp(house, 'roof-gable-detail.glb', { x: 0, z: 0, y: scale * 0.96, ry: Math.PI / 2, scale });

  if (withWindmill) {
    void spawnGlbProp('windmill.glb', { scale: scale * 0.62 }).then(mill => {
      const pivot = new THREE.Group();
      pivot.position.set(0, scale * 1.12, half + 0.38);
      mill.rotation.y = Math.PI / 2;
      mill.position.set(0, -scale * 0.96, 0);
      pivot.add(mill);
      house.add(pivot);
      spinningWheels.push({ pivot, axis: 'z', speed: 0.72 });
    });
  }
  if (withWatermill) {
    void spawnGlbProp('watermill.glb', { scale: scale * 0.72 }).then(mill => {
      const pivot = new THREE.Group();
      pivot.position.set(half + 0.45, scale * 0.42, 0);
      mill.position.set(0, -scale * 0.65, 0);
      pivot.add(mill);
      house.add(pivot);
      spinningWheels.push({ pivot, axis: 'x', speed: 0.88 });
    });
  }
}

function buildFestivalBridge(parent, colliders, br, windowGlowMats) {
  const len = br.b - br.a;
  const mid = (br.a + br.b) * 0.5;
  const width = br.halfW * 2;
  const { yA, yB } = getBridgeEndpoints(br);
  const bridgeGrp = new THREE.Group();
  if (br.axis === 'x') {
    bridgeGrp.position.set(mid, 0, br.fixed);
  } else {
    bridgeGrp.position.set(br.fixed, 0, mid);
    bridgeGrp.rotation.y = Math.PI / 2;
  }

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

  const plankCount = 38;
  const plankStep = len / plankCount;
  const plankGeo = new THREE.BoxGeometry(plankStep * 1.07, 0.18, width - 0.18);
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

  const abutGeo = new THREE.BoxGeometry(1.5, 2.2, width + 0.52);
  for (const [dir, endY] of [[-1, yA], [1, yB]]) {
    const abut = new THREE.Mesh(abutGeo, stoneMat);
    abut.position.set(dir * (len * 0.5 + 0.25), endY - 1.02, 0);
    abut.receiveShadow = true;
    abut.castShadow = true;
    bridgeGrp.add(abut);
  }

  const segCount = 14;
  const pilingGeo = new THREE.CylinderGeometry(0.2, 0.25, 4.2, 8);
  for (const side of [-1, 1]) {
    const sz = side * (br.halfW - 0.12);
    for (let i = 0; i < segCount; i++) {
      const t0 = i / segCount;
      const t1 = (i + 1) / segCount;
      const x0 = (t0 - 0.5) * len;
      const y0 = archY(t0);
      const x1 = (t1 - 0.5) * len;
      const y1 = archY(t1);
      const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.04;
      const angle = Math.atan2(y1 - y0, x1 - x0);

      const stringer = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.32, 0.24), beamMat);
      stringer.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.1, sz);
      stringer.rotation.z = angle;
      stringer.castShadow = true;
      bridgeGrp.add(stringer);

      const topRail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.15, 0.16), railMat);
      topRail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 1.0, sz);
      topRail.rotation.z = angle;
      topRail.castShadow = true;
      bridgeGrp.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.09, 0.11), beamMat);
      midRail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.54, sz);
      midRail.rotation.z = angle;
      bridgeGrp.add(midRail);
    }

    const postCount = 12;
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const lx = (t - 0.5) * len;
      const ly = archY(t);
      const isEnd = i === 0 || i === postCount || i === postCount / 2;
      const postH = isEnd ? 1.48 : 1.1;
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

    for (const pt of [0.18, 0.38, 0.62, 0.82]) {
      const lx = (pt - 0.5) * len;
      const piling = new THREE.Mesh(pilingGeo, beamMat);
      piling.position.set(lx, archY(pt) - 2.0, sz * 0.92);
      bridgeGrp.add(piling);
    }
  }

  parent.add(bridgeGrp);

  const railOffset = br.halfW + 0.14;
  const maxBridgeH = Math.max(yA, yB) + br.arch + 1.5;
  for (const side of [-1, 1]) {
    if (br.axis === 'x') {
      colliders.addBox(mid, br.fixed + side * railOffset, len * 0.48, 0.18, 0, maxBridgeH);
    } else {
      colliders.addBox(br.fixed + side * railOffset, mid, 0.18, len * 0.48, 0, maxBridgeH);
    }
  }
}

function populateBigVillage(scene, colliders, spinningWheels, windowGlowMats, occluders, roofGroups, hearthFlames) {
  const g = new THREE.Group();
  scene.add(g);

  // 1. 4 GRAND ARCHED BRIDGES SPANNING THE 5x ARCHIPELAGO
  for (const br of BRIDGES) {
    buildFestivalBridge(g, colliders, br, windowGlowMats);
  }

  // 2. 2 GRAND ENTERABLE HALLS (Balai Agung Sapa Asia + Rumah Teh Sakura)
  const hallInteractables = GRAND_HALLS.map(h =>
    buildEnterableGrandHall(g, colliders, h, { windowGlowMats, roofGroups, hearthFlames }),
  );

  // West Pier Decking leading to Moored Nusantara Sailing Ship
  for (let i = 0; i < 6; i++) {
    void placeProp(g, 'planks.glb', { x: -85.5 - i * 3.1, z: 36.0, y: 1.56, scale: 3.1, cast: false, receive: true });
  }

  // 3. CENTRAL PLAZA FOUNTAIN + STONE PAVING + BANNERS + HEDGES
  const centerY = sampleTerrainHeight(0, 0);
  const plazaRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 9.2, 40),
    new THREE.MeshStandardMaterial({ color: 0xd9cbb0, roughness: 0.9 }),
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(0, centerY + 0.03, 0);
  plazaRing.receiveShadow = true;
  g.add(plazaRing);

  void placeProp(g, 'fountain.glb', { x: 0, z: 0, y: centerY, scale: 2.8 });
  colliders.addCircle(0, 0, 2.8, centerY + 1.5);

  const banners = [
    ['banner-red.glb', 8.8, -8.8, Math.PI / 4],
    ['banner-green.glb', -8.8, -8.8, -Math.PI / 4],
    ['banner-red.glb', 8.8, 8.8, -Math.PI / 4],
    ['banner-green.glb', -8.8, 8.8, Math.PI / 4],
    ['banner-red.glb', 6.5, -21.0, 0],
    ['banner-green.glb', -6.5, -21.0, 0],
    ['banner-red.glb', 136, 7.5, -0.5],
    ['banner-green.glb', -136, 7.5, 0.5],
    ['banner-red.glb', 7.5, -132, 0.4],
    ['banner-green.glb', -7.5, 132, -0.4],
  ];
  banners.forEach(([file, x, z, ry]) => {
    void placeProp(g, file, { x, z, ry, targetHeight: 3.4 });
    colliders.addCircle(x, z, 0.45, sampleTerrainHeight(x, z) + 3.4);
  });

  const hedges = [
    [10.2, 4.8, 0], [-10.2, 4.8, 0], [10.2, -4.8, 0], [-10.2, -4.8, 0],
    [15.5, 3.6, Math.PI / 2], [19.0, 3.6, Math.PI / 2], [58.0, 3.6, Math.PI / 2], [62.0, 3.6, Math.PI / 2],
    [-15.5, 3.6, Math.PI / 2], [-19.0, 3.6, Math.PI / 2], [-58.0, 3.6, Math.PI / 2], [-62.0, 3.6, Math.PI / 2],
    [3.6, 14.5, 0], [-3.6, 14.5, 0], [3.6, 18.0, 0], [-3.6, 18.0, 0],
    [3.6, -14.5, 0], [-3.6, -14.5, 0],
  ];
  hedges.forEach(([x, z, ry]) => {
    void placeProp(g, 'hedge.glb', { x, z, ry, scale: 3.2 });
    colliders.addBox(x, z, 0.42, 1.6, ry, sampleTerrainHeight(x, z) + 1.0);
  });

  // 4. EXPANDED STORYBOOK VILLAGE COTTAGES ACROSS THE 5x ARCHIPELAGO
  const cottageOpts = { spinningWheels, windowGlowMats, occluders };
  // Main Island Districts (North Highlands, East Market, West Harbor, South Bazaar)
  buildStorybookCottage(g, colliders, { x: -24, z: -48, ry: 0.3, scale: 4.1, withWindmill: true, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 24, z: -48, ry: -0.3, scale: 4.0, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -46, z: -54, ry: 0.45, scale: 3.9, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 46, z: -54, ry: -0.45, scale: 3.9, withWindmill: true, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -24, z: 46, ry: 0.35, scale: 3.9, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 24, z: 46, ry: -0.35, scale: 3.9, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 48, z: -20, ry: -0.4, scale: 3.8, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 64, z: -32, ry: -0.6, scale: 3.8, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 52, z: 26, ry: -2.4, scale: 3.7, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -50, z: 28, ry: 0.55, scale: 3.9, withWatermill: true, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -52, z: -22, ry: 0.35, scale: 3.8, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -68, z: -34, ry: 0.65, scale: 3.7, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 60, z: 48, ry: -2.2, scale: 3.7, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -56, z: 50, ry: 2.3, scale: 3.7, ...cottageOpts });
  // Outer Islands Settlements
  buildStorybookCottage(g, colliders, { x: 0, z: -162, ry: 0, scale: 4.2, withWindmill: true, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -16, z: -148, ry: 0.4, scale: 3.7, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 16, z: -148, ry: -0.4, scale: 3.7, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -16, z: 156, ry: 0.4, scale: 3.8, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 16, z: 156, ry: -0.4, scale: 3.8, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: 164, z: 16, ry: -0.8, scale: 3.8, ...cottageOpts });
  buildStorybookCottage(g, colliders, { x: -144, z: 18, ry: 0.6, scale: 3.8, ...cottageOpts });

  // Solid Benches, Stools, Carts, Crates & Barrels
  const props = [
    ['stall-bench.glb', 22, 6.5, Math.PI, 0.92, 1.0, 0.45],
    ['stall-bench.glb', -22, 6.5, Math.PI, 0.92, 1.0, 0.45],
    ['stall-bench.glb', 142, 6.5, 0.3, 0.92, 1.0, 0.45],
    ['stall-bench.glb', 10, -21, 0, 0.92, 1.0, 0.45],
    ['stall-bench.glb', -10, -21, 0, 0.92, 1.0, 0.45],
    ['stall-stool.glb', 30.8, -7.2, 0, 0.68, 0.36, 0.36],
    ['stall-stool.glb', 33.2, -7.2, 0, 0.68, 0.36, 0.36],
    ['cart-high.glb', 12, 34, -0.5, 1.9, 1.1, 0.8],
    ['cart.glb', -14, 140, 0.4, 1.65, 1.0, 0.75],
    ['cart-high.glb', 44, -6, -0.3, 1.9, 1.1, 0.8],
    ['crate.glb', -42, -7.5, 0.3, 1.1, 0.6, 0.6],
    ['barrel.glb', -44, -6.5, 0, 1.05, 0.5, 0.5],
    ['crate.glb', 14, 142, -0.3, 1.1, 0.6, 0.6],
    ['barrel.glb', 16, 141, 0, 1.05, 0.5, 0.5],
  ];
  props.forEach(([file, x, z, ry, h, hx, hz]) => {
    void placeProp(g, file, { x, z, ry, targetHeight: h });
    colliders.addBox(x, z, hx, hz, ry, sampleTerrainHeight(x, z) + h);
  });

  // 5. OUTER ISLAND LANDMARKS (Grand Torii Gate East, High Observatory Tower West)
  const vermilion = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.56 });
  const toriiY = sampleTerrainHeight(124, 0);
  const torii = new THREE.Group();
  torii.position.set(124, toriiY, 0);
  torii.rotation.y = Math.PI / 2;
  for (const s of [-2.4, 2.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 5.0, 12), vermilion);
    col.position.set(s, 2.5, 0);
    col.castShadow = true;
    torii.add(col);
    colliders.addCircle(124, s, 0.38, toriiY + 5.0);
  }
  const beamTop = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.38, 0.54), vermilion);
  beamTop.position.y = 4.95;
  const beamSub = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.26, 0.36), vermilion);
  beamSub.position.y = 4.05;
  torii.add(beamTop, beamSub);
  g.add(torii);

  void placeProp(g, 'tower-small.glb', { x: -164, z: -12, yOffset: -0.25, ry: 0.6, targetHeight: 9.2 }).then(m => {
    if (m) occluders.push({ obj: m, x: -164, z: -12, r: 3.2, opacity: 1 });
  });
  colliders.addCircle(-164, -12, 2.8, sampleTerrainHeight(-164, -12) + 9.2);

  // 6. SOLID COASTAL FENCES
  const fences = [
    [-34, -76, 0.45], [-28, -78, 0.4], [28, -78, -0.4], [34, -76, -0.45],
    [-34, 76, -0.45], [34, 76, 0.45],
    [168, 22, -0.4], [168, -22, 0.4], [-168, 22, 0.4], [-168, -22, -0.4],
  ];
  fences.forEach(([x, z, ry]) => {
    void placeProp(g, 'fence.glb', { x, z, ry, scale: 3.3 });
    colliders.addBox(x, z, 0.24, 1.65, ry, sampleTerrainHeight(x, z) + 1.4);
  });

  // 7. LUSH FORESTS & SAKURA GROVES ACROSS THE HUGE 5x WORLD
  const trees = [
    // Main Island Groves (Sakura East, Pines North/West, Oaks South)
    ['tree-high-round.glb', 28, -36, 6.4, 0xf2a5b6, 0.48],
    ['tree-high-round.glb', 54, -18, 6.0, 0xf2a5b6, 0.48],
    ['tree-high-round.glb', 72, -16, 6.2, 0xf2a5b6, 0.5],
    ['tree-high.glb', 68, 16, 6.4],
    ['tree.glb', 42, 32, 5.6],
    ['tree-high.glb', 74, 34, 6.2],
    ['tree-high.glb', -32, -36, 6.5],
    ['tree-high.glb', -62, -18, 6.2],
    ['tree.glb', -74, -14, 5.6],
    ['tree-crooked.glb', -48, 44, 5.4],
    ['tree-high.glb', -72, 22, 6.0],
    ['tree-high-round.glb', -14, -64, 5.8],
    ['tree-high-round.glb', 14, -64, 5.8],
    ['tree-high.glb', 38, -68, 6.2],
    ['tree-high.glb', -38, -68, 6.2],
    ['tree-high.glb', 62, -52, 6.0],
    ['tree-high.glb', -62, -52, 6.0],
    ['tree.glb', 46, 56, 5.5],
    ['tree-high.glb', -34, 66, 6.0],
    ['tree-high.glb', 34, 66, 6.0],
    ['tree-high-round.glb', 14, 68, 5.6],
    ['tree-high-round.glb', -14, 68, 5.6],
    ['tree-crooked.glb', 82, 12, 5.4],
    ['tree-crooked.glb', -82, -12, 5.4],
    // East Sakura Island Grove
    ['tree-high-round.glb', 136, -18, 6.4, 0xf2a5b6, 0.55],
    ['tree-high-round.glb', 168, -14, 6.6, 0xf2a5b6, 0.55],
    ['tree-high-round.glb', 164, 22, 6.4, 0xf2a5b6, 0.54],
    ['tree.glb', 138, 20, 5.6, 0xf2a5b6, 0.5],
    ['tree-high-round.glb', 176, 4, 6.2, 0xf2a5b6, 0.55],
    // West Observatory Island
    ['tree-high.glb', -138, -20, 6.2],
    ['tree.glb', -168, 16, 5.8],
    ['tree-crooked.glb', -142, 22, 5.4],
    ['tree-high.glb', -174, 4, 6.2],
    // North Windmill Island
    ['tree-high.glb', -20, -152, 6.2],
    ['tree-high.glb', 20, -152, 6.2],
    ['tree.glb', -18, -130, 5.4],
    ['tree.glb', 18, -130, 5.4],
    // South Harbor Island
    ['tree-high-round.glb', -22, 138, 5.8],
    ['tree-high-round.glb', 22, 138, 5.8],
    ['tree.glb', -24, 158, 5.4],
    ['tree.glb', 24, 158, 5.4],
  ];
  trees.forEach(([file, x, z, h, tint, ts], idx) => {
    void placeProp(g, file, { x, z, yOffset: -0.16, ry: idx * 1.1, targetHeight: h, tint: tint || null, tintStrength: ts || 0.35 })
      .then(m => { if (m) occluders.push({ obj: m, x, z, r: 2.2, opacity: 1 }); });
    colliders.addCircle(x, z, 0.78, sampleTerrainHeight(x, z) + h);
  });

  const rocks = [
    ['rock-small.glb', 16, -14, 1.05, 0.75], ['rock-wide.glb', -16, -14, 1.25, 1.0],
    ['rock-small.glb', 72, 38, 1.2, 0.85], ['rock-wide.glb', -76, 14, 1.25, 1.0],
    ['rock-small.glb', 176, -6, 1.2, 0.85], ['rock-wide.glb', -176, 6, 1.3, 1.0],
    ['rock-small.glb', 22, -162, 1.15, 0.8], ['rock-wide.glb', -22, 162, 1.25, 1.0],
    ['rock-wide.glb', 48, -62, 1.35, 1.05], ['rock-wide.glb', -48, -62, 1.35, 1.05],
  ];
  rocks.forEach(([file, x, z, h, r], i) => {
    void placeProp(g, file, { x, z, yOffset: -0.14, ry: i * 0.9, targetHeight: h });
    colliders.addCircle(x, z, r, sampleTerrainHeight(x, z) + h);
  });

  const flora = [
    ['flowers.glb', 11, 10, 0.6], ['flowers.glb', -11, 10, 0.6],
    ['flowers.glb', 11, -10, 0.6], ['flowers.glb', -11, -10, 0.6],
    ['flowers.glb', 142, 12, 0.65], ['flowers.glb', -142, -12, 0.65],
    ['flowers.glb', 12, -140, 0.65], ['flowers.glb', -12, 140, 0.65],
    ['grass.glb', 24, 14, 0.6], ['grass.glb', -24, 14, 0.6],
    ['grass.glb', 48, 12, 0.6], ['grass.glb', -48, -14, 0.6],
    ['grass.glb', 152, 14, 0.6], ['grass.glb', -152, 12, 0.6],
    ['flowers.glb', 30, -34, 0.62], ['flowers.glb', -30, -34, 0.62],
    ['grass.glb', 22, -46, 0.62], ['grass.glb', -22, 46, 0.62],
  ];
  flora.forEach(([file, x, z, h], i) => {
    void placeProp(g, file, { x, z, yOffset: -0.06, ry: i * 0.85, targetHeight: h, cast: false });
  });

  return hallInteractables;
}

function buildRamenStall3D(colliders) {
  const x = 32;
  const z = -10.5;
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  void spawnGlbProp('stall-red.glb', { targetHeight: 3.9 }).then(stall => group.add(stall));
  colliders.addBox(x, z, 1.8, 1.5, 0, y + 3.9);

  const dishStage = new THREE.Group();
  dishStage.position.set(0, 1.05, 0.35);
  group.add(dishStage);

  const stallLight = new THREE.PointLight(0xffbe63, 1.8, 14, 1.7);
  stallLight.position.set(0, 2.5, 0.7);
  group.add(stallLight);

  let dishSeq = 0;
  function setBowlLayers(stepColors = [], hasEtiquetteOk = false) {
    const seq = ++dishSeq;
    while (dishStage.children.length) dishStage.remove(dishStage.children[0]);
    if (!stepColors.length) {
      void spawnGlbProp('bowl-broth.glb', { targetHeight: 0.42 }).then(m => { if (seq === dishSeq) dishStage.add(m); });
      return;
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
  }
  setBowlLayers([], false);

  return {
    id: 'station-kitchen',
    kind: 'kitchen',
    label: 'Kedai Ramen & Jamuan 3D',
    x,
    z,
    y,
    radius: 5.0,
    group,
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
  const x = -32;
  const z = -10.5;
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  void spawnGlbProp('stall-green.glb', { targetHeight: 3.85 }).then(stall => group.add(stall));
  colliders.addBox(x, z, 1.8, 1.5, 0, y + 3.85);
  void spawnGlbProp('cash-register.glb', { targetHeight: 0.56 }).then(reg => {
    reg.position.set(-0.92, 1.05, 0.15);
    group.add(reg);
  });
  void spawnGlbProp('food-box.glb', { targetHeight: 0.46 }).then(box => {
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

function buildGlbNpc(colliders, x, z, glbFile, label, id, role, ry = 0) {
  const y = sampleIslandGround(x, z).height;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = ry;
  colliders.addCircle(x, z, 0.42, y + 2.1);

  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({ color: 0xffcf6e, emissive: 0xebad57, emissiveIntensity: 0.75, roughness: 0.25 }),
  );
  marker.position.y = 2.6;
  group.add(marker);

  let mixer = null;
  const ready = loadAnimatedGlbCharacter(glbFile, { targetHeight: 2.05 })
    .then(loaded => {
      group.add(loaded.holder);
      mixer = loaded.mixer;
      loaded.play('idle', 0);
    })
    .catch(() => undefined);

  return {
    id,
    kind: 'npc',
    role,
    label,
    x,
    z,
    y,
    radius: 3.6,
    group,
    marker,
    ready,
    update: dt => { mixer?.update(dt); },
    cameraPose: () => ({
      position: new THREE.Vector3(x + 2.0, y + 2.05, z + 3.0),
      lookAt: new THREE.Vector3(x, y + 1.35, z),
    }),
  };
}

function buildLanternNode(colliders, idx, x, z, regionName) {
  const y = sampleTerrainHeight(x, z) - 0.04;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  colliders.addCircle(x, z, 0.34, y + 2.55);

  void spawnGlbProp('lantern.glb', { targetHeight: 2.55 }).then(m => group.add(m));

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x617069,
    emissive: 0xffaa38,
    emissiveIntensity: 0.08,
    roughness: 0.3,
  });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), coreMat);
  orb.position.y = 2.08;
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.78, 22),
    new THREE.MeshBasicMaterial({ color: 0xebad57, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.08;
  const light = new THREE.PointLight(0xffb44c, 0, 18, 1.8);
  light.position.y = 2.15;
  group.add(orb, halo, light);

  let isLit = false;
  function setLit(flag) {
    isLit = Boolean(flag);
    coreMat.color.setHex(isLit ? 0xffe49e : 0x617069);
    coreMat.emissiveIntensity = isLit ? 2.1 : 0.08;
    light.intensity = isLit ? 2.9 : 0;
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
    setLit,
    isLit: () => isLit,
  };
}

function buildArtifactNode(idx, x, z, title) {
  const y = sampleIslandGround(x, z).height;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const bobGroup = new THREE.Group();
  void spawnGlbProp('chest.glb', { targetHeight: 0.88 }).then(chest => bobGroup.add(chest));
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
    setFound,
    isFound: () => found,
  };
}

function buildToyboxProps(colliders) {
  const items = [];
  const brass = new THREE.MeshStandardMaterial({ color: 0xe3a844, roughness: 0.28, metalness: 0.72 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.82 });

  // 1. Sailing Ship moored off West Pier
  const boatGrp = new THREE.Group();
  boatGrp.position.set(-109, -0.04, 38.5);
  boatGrp.rotation.y = 0.7;
  void spawnGlbProp('ship-medium.glb', { targetHeight: 7.4 }).then(ship => boatGrp.add(ship));
  items.push({ id: 'toy-boat', kind: 'toybox', label: 'Perahu Layar Nusantara', x: -101, z: 36.0, y: 1.62, radius: 5.5, group: boatGrp, animMesh: boatGrp, pulse: 0 });

  // 2. Gong Nusantara (West Observatory Island)
  const gx = -146, gz = 14, gy = sampleTerrainHeight(gx, gz);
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
  items.push({ id: 'toy-gong', kind: 'toybox', label: 'Gong Nusantara', x: gx, z: gz, y: gy, radius: 3.6, group: gongGrp, animMesh: disc, wave, pulse: 0 });

  // 3. Teleskop Observasi (West Observatory Peak)
  const tx = -152, tz = -6, ty = sampleTerrainHeight(tx, tz);
  const teleGrp = new THREE.Group();
  teleGrp.position.set(tx, ty, tz);
  colliders.addCircle(tx, tz, 0.45, ty + 1.8);
  const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.26, 1.3, 6), wood);
  tripod.position.y = 0.65;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 1.25, 10), brass);
  tube.rotation.z = 1.22;
  tube.position.y = 1.4;
  teleGrp.add(tripod, tube);
  items.push({ id: 'toy-telescope', kind: 'toybox', label: 'Teleskop Observasi Asia', x: tx, z: tz, y: ty, radius: 3.4, group: teleGrp, animMesh: tube, pulse: 0 });

  // 4. Kucing Kuil Maneki-neko (East Sakura Island)
  const cx = 148, cz = 10, cy = sampleTerrainHeight(cx, cz);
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
  items.push({ id: 'toy-cat', kind: 'toybox', label: 'Kucing Kuil Maneki-neko', x: cx, z: cz, y: cy, radius: 3.4, group: catGrp, animMesh: catGrp, pulse: 0 });

  // 5. Lonceng Angin (North Windmill Island)
  const wx = 12, wz = -144, wy = sampleTerrainHeight(wx, wz);
  const windGrp = new THREE.Group();
  windGrp.position.set(wx, wy, wz);
  colliders.addCircle(wx, wz, 0.35, wy + 2.4);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 8), wood);
  pole.position.y = 1.15;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.52, 10), brass);
  bell.position.set(0.4, 1.8, 0);
  windGrp.add(pole, bell);
  items.push({ id: 'toy-chime', kind: 'toybox', label: 'Lonceng Angin Stepa', x: wx, z: wz, y: wy, radius: 3.4, group: windGrp, animMesh: bell, pulse: 0 });

  return items;
}

export const LANTERN_COORDS = [
  { x: 9.5, z: 9.5, region: 'Alun-Alun Tenggara' },
  { x: -9.5, z: 9.5, region: 'Alun-Alun Barat Daya' },
  { x: 26.0, z: -4.2, region: 'Pasar Kuliner' },
  { x: 82.0, z: 4.5, region: 'Gerbang Jembatan Timur' },
  { x: -26.0, z: -4.2, region: 'Kios Suvenir' },
  { x: -82.0, z: 4.5, region: 'Gerbang Jembatan Barat' },
  { x: 158.0, z: 6.5, region: 'Pulau Taman Sakura' },
  { x: -156.0, z: -4.5, region: 'Pulau Menara Observasi' },
  { x: -6.5, z: -138.0, region: 'Pulau Kincir Utara' },
  { x: 6.5, z: 138.0, region: 'Pulau Pelabuhan Selatan' },
];

export const ARTIFACT_COORDS = [
  { x: 0, z: -18.0, title: 'Kompas Pelaut Nusantara' },
  { x: 56, z: -34, title: 'Kipas Lipat Ukiyo-e' },
  { x: 54, z: 42, title: 'Teko Teh Keramik Kyoto' },
  { x: -66, z: 24, title: 'Kerang Mutiara Raja Ampat' },
  { x: -58, z: -38, title: 'Canting Batik Emas' },
  { x: 16, z: 62, title: 'Astrolab Jalur Sutra' },
  { x: -16, z: 62, title: 'Sitar Miniatur Selatan' },
  { x: 168, z: 0, title: 'Pelana Kuda Stepa' },
  { x: -168, z: 6, title: 'Piring Keramik Samarkand' },
  { x: 0, z: -170, title: 'Lentera Kuningan Levant' },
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
  const cloudMat = new THREE.MeshStandardMaterial({
    color: preset.cloud,
    emissive: preset.cloudEmissive,
    emissiveIntensity: 0.38,
    roughness: 0.98,
    metalness: 0,
  });
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const cloudsGroup = new THREE.Group();
  const clouds = [];

  // Dense dark-overcast volumetric cloud ceiling hanging low across the entire archipelago!
  const cloudSeeds = [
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

  cloudSeeds.forEach(([x, y, z, scale, speed], idx) => {
    const cGrp = new THREE.Group();
    cGrp.position.set(x, y, z);
    const lobes = [
      [0, 0.12, 0, 1.55, 0.72, 1.25],
      [-1.18, -0.06, 0.15, 1.15, 0.58, 0.95],
      [1.22, -0.04, -0.10, 1.20, 0.62, 1.00],
      [0.36, 0.42, 0.30, 0.98, 0.54, 0.86],
      [-0.48, 0.34, -0.28, 0.92, 0.50, 0.84],
    ];
    for (const [lx, ly, lz, sx, sy, sz] of lobes) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(lx, ly, lz);
      m.scale.set(sx, sy, sz);
      cGrp.add(m);
    }
    cGrp.scale.setScalar(scale);
    cGrp.rotation.y = idx * 0.7;
    cloudsGroup.add(cGrp);
    clouds.push({ group: cGrp, baseY: y, speed, phase: idx * 1.1 });
  });
  scene.add(cloudsGroup);

  // Heavy layered winter snowfall swirling smoothly around the player!
  const snowCount = 1050;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowMeta = [];
  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 140;
    snowPositions[i * 3 + 1] = Math.random() * 32;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    snowMeta.push({
      vy: 2.0 + Math.random() * 2.1,
      swayAmp: 0.55 + Math.random() * 1.1,
      swayFreq: 0.75 + Math.random() * 1.25,
      phase: Math.random() * Math.PI * 2,
    });
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  const snowTex = createSnowflakeTexture();
  const snowMat = new THREE.PointsMaterial({
    map: snowTex,
    color: 0xf4f9ff,
    size: 0.56,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  scene.add(snowPoints);

  let activeSnowCount = snowCount;
  function setSnowAmount(ratio = 1.0) {
    const r = Math.max(0, Math.min(1, Number(ratio) || 0));
    activeSnowCount = Math.round(snowCount * r);
    snowGeo.setDrawRange(0, activeSnowCount);
    snowPoints.visible = activeSnowCount > 0;
  }

  return {
    cloudMat,
    snowTex,
    setSnowAmount,
    update(dt, elapsed, focusPos) {
      for (const cl of clouds) {
        cl.group.position.x += cl.speed * dt;
        if (cl.group.position.x > 250) cl.group.position.x = -250;
        cl.group.position.y = cl.baseY + Math.sin(elapsed * 0.45 + cl.phase) * 0.55;
      }
      if (focusPos) {
        snowPoints.position.set(focusPos.x, 0, focusPos.z);
      }
      if (activeSnowCount <= 0) return;
      const posAttr = snowGeo.getAttribute('position');
      for (let i = 0; i < activeSnowCount; i++) {
        const m = snowMeta[i];
        let x = posAttr.getX(i) + Math.sin(elapsed * m.swayFreq + m.phase) * m.swayAmp * dt + 0.85 * dt;
        let y = posAttr.getY(i) - m.vy * dt;
        let z = posAttr.getZ(i) + Math.cos(elapsed * m.swayFreq * 0.8 + m.phase) * m.swayAmp * 0.7 * dt + 0.25 * dt;
        if (y < 0.2) {
          y = 28 + Math.random() * 5;
          x = (Math.random() - 0.5) * 140;
          z = (Math.random() - 0.5) * 140;
        }
        if (x > 70) x = -70;
        if (z > 70) z = -70;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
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

  // Warm interior chandelier light + crackling animated hearth flame matching Blender stone fireplace
  const fxGrp = new THREE.Group();
  fxGrp.position.set(x, floorH, z);
  const roomLight = new THREE.PointLight(0xffcb7a, 2.7, 28, 1.45);
  roomLight.position.set(0, 4.3, 0);
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xffd56e,
    emissive: 0xff6e1a,
    emissiveIntensity: 2.3,
    roughness: 0.2,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.15, 7), flameMat);
  flame.position.set(0, 0.92, -hd + 1.85);
  const fireLight = new THREE.PointLight(0xff8a30, 3.4, 19, 1.55);
  fireLight.position.set(0, 1.45, -hd + 2.55);
  fxGrp.add(roomLight, flame, fireLight);
  scene.add(fxGrp);
  hearthFlames.push({ flame, light: fireLight, phase: x * 0.1 });

  return {
    id: `interior-${hall.id}`,
    kind: 'toybox',
    label: isMain ? 'Meja Peta & Perapian Balai Agung' : 'Meja Jamuan Teh Sakura',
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

  // Curated hero snowdrifts around Balai Agung, Plaza, Cottages, Torii & Bridges + organic scatter
  const slots = [
    // Framing Balai Agung Sapa Asia courtyard & walls
    [-8.5, -22.5, 1.35, 0.2], [8.5, -22.5, 1.3, -0.25],
    [-11.8, -28.0, 1.5, 1.4], [11.8, -28.0, 1.45, -1.3],
    [-11.5, -36.5, 1.6, 0.9], [11.5, -36.5, 1.55, -0.9],
    [-4.5, -21.8, 0.95, 0.15], [4.5, -21.8, 0.92, -0.15],
    // Alun-Alun plaza borders & lantern bases
    [-11.5, -10.5, 1.3, 0.6], [11.5, -10.5, 1.35, -0.6],
    [-11.5, 10.5, 1.25, -0.5], [11.5, 10.5, 1.25, 0.5],
    [-14.5, 5.5, 1.15, 0.3], [14.5, 5.5, 1.2, -0.3],
    [-16.0, -14.5, 1.4, 0.8], [16.0, -14.5, 1.45, -0.8],
    // Ramen Stall, Souvenir Kiosk & Bazaar
    [28.5, -12.5, 1.15, 0.4], [35.8, -12.2, 1.2, -0.3],
    [-28.5, -12.5, 1.15, -0.4], [-35.8, -12.2, 1.2, 0.3],
    // East Sakura Island & Rumah Teh Sakura
    [126.5, -5.2, 1.3, 0.2], [126.5, 5.2, 1.3, -0.2],
    [143.0, -10.5, 1.35, 0.4], [161.0, -10.5, 1.35, -0.4],
    [142.5, -19.5, 1.45, 1.1], [161.5, -19.5, 1.45, -1.1],
    // Bridge approaches & outer islands
    [88.0, -5.0, 1.35, 0.1], [88.0, 5.0, 1.35, -0.1],
    [-88.0, -5.0, 1.35, -0.1], [-88.0, 5.0, 1.35, 0.1],
    [-5.0, -84.0, 1.3, 1.5], [5.0, -84.0, 1.3, -1.5],
    [-5.0, 84.0, 1.3, -1.5], [5.0, 84.0, 1.3, 1.5],
  ];

  // Add deterministic natural snowdrifts across hills & meadows across all 5 islands
  let seed = 8831;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const zones = [
    { cx: 0, cz: 0, rx: 88, rz: 82, count: 120 },
    { cx: 150, cz: 0, rx: 30, rz: 30, count: 22 },
    { cx: -150, cz: 0, rx: 30, rz: 30, count: 20 },
    { cx: 0, cz: -144, rx: 28, rz: 27, count: 16 },
    { cx: 0, cz: 144, rx: 28, rz: 27, count: 16 },
  ];
  for (const z of zones) {
    let added = 0;
    for (let i = 0; i < z.count * 5 && added < z.count; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand());
      const x = z.cx + Math.cos(a) * z.rx * r;
      const zc = z.cz + Math.sin(a) * z.rz * r;
      if (Math.hypot(x, zc) < 12.0 || isInsideGrandHall(x, zc)) continue;
      if (Math.abs(x) < 11.2 && zc < -19 && zc > -41) continue;
      if (samplePathFactor(x, zc) > 0.32) continue;
      const h = sampleTerrainHeight(x, zc);
      if (h < 1.35) continue;
      slots.push([x, zc, 0.95 + rand() * 1.45, rand() * Math.PI * 2]);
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
  // Build crossed 3-blade tapered 3D grass tuft geometry (18 tris per clump)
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
    // Lower quad (2 tris) + upper tip tri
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

  // Wildflower blossom geometry (tiny 5-sided flower cap atop a slender stalk)
  const flowerGeo = new THREE.ConeGeometry(0.16, 0.12, 5);
  flowerGeo.rotateX(Math.PI);
  flowerGeo.translate(0, 0.46, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.65,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  // Deterministic pseudo-random meadow scatter across all 5 islands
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

  const zones = [
    { cx: 0, cz: 0, rx: 92, rz: 86, attempts: 3800 },
    { cx: 150, cz: 0, rx: 32, rz: 32, attempts: 650 },
    { cx: -150, cz: 0, rx: 32, rz: 32, attempts: 550 },
    { cx: 0, cz: -144, rx: 30, rz: 29, attempts: 450 },
    { cx: 0, cz: 144, rx: 30, rz: 29, attempts: 450 },
  ];

  for (const z of zones) {
    for (let i = 0; i < z.attempts; i++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand());
      const x = z.cx + Math.cos(ang) * z.rx * rad;
      const zc = z.cz + Math.sin(ang) * z.rz * rad;
      if (Math.hypot(x, zc) < 12.2) continue;
      if (isInsideGrandHall(x, zc)) continue;
      if (Math.abs(x) < 11.5 && zc < -19 && zc > -42) continue;
      if (samplePathFactor(x, zc) > 0.24) continue;
      const h = sampleTerrainHeight(x, zc);
      if (h < 1.32 || h > 9.5) continue;
      // Avoid very steep rock cliffs
      const slope = Math.hypot(sampleTerrainHeight(x + 1.0, zc) - h, sampleTerrainHeight(x, zc + 1.0) - h);
      if (slope > 0.58) continue;

      const s = 0.72 + rand() * 0.78;
      const ry = rand() * Math.PI * 2;
      grassSlots.push([x, h - 0.04, zc, s, ry]);
      if (rand() < 0.24 && flowerSlots.length < 720) {
        flowerSlots.push([x + (rand() - 0.5) * 0.4, h - 0.02, zc + (rand() - 0.5) * 0.4, 0.8 + rand() * 0.65, ry, Math.floor(rand() * flowerPalette.length)]);
      }
      if (grassSlots.length >= 2650) break;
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

function sharpenMeshTextures(root, maxAniso) {
  if (!maxAniso || maxAniso <= 1) return;
  root.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) {
        if (m[k] && m[k].isTexture) {
          m[k].anisotropy = maxAniso;
          m[k].needsUpdate = true;
        }
      }
    }
  });
}

function attachBlenderWorldHooks(worldRoot, roofGroups, spinningWheels, occluders, cullables, snowUniform, maxAniso) {
  const cutoutMap = new Map([
    ['Cutout_grand_hall', GRAND_HALLS[0]],
    ['Cutout_sakura_house', GRAND_HALLS[1]],
  ]);
  const wp = new THREE.Vector3();
  worldRoot.updateMatrixWorld(true);
  sharpenMeshTextures(worldRoot, maxAniso);

  worldRoot.traverse(obj => {
    if (obj.isMesh && obj.name.includes('Terrain_Archipelago')) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => enhanceTerrainMaterial(m, snowUniform));
    }
    if (cutoutMap.has(obj.name)) {
      roofGroups.push({ hall: cutoutMap.get(obj.name), roofGrp: obj, opacity: 1 });
    }
    if (obj.isMesh && obj.name.includes('building_windmill_top_fan')) {
      spinningWheels.push({ pivot: obj, axis: 'z', speed: 0.78 });
    } else if (obj.isMesh && obj.name.includes('building_watermill_wheel')) {
      spinningWheels.push({ pivot: obj, axis: 'x', speed: 0.95 });
    }
    if (/^(Windmill_|Tavern_|Cottage_|Market_|Blacksmith_|HarborMarket_|HarborTavern_|Observatory_|Tree_|Bush_|Boulder_|Garland_|Tent_|Well_|Fence_|WaterLily_|Bridge_)/.test(obj.name) && (!obj.isMesh || /^(Bush_|Boulder_)/.test(obj.name))) {
      obj.getWorldPosition(wp);
      const isTree = obj.name.startsWith('Tree_');
      const isBuilding = /^(Windmill_|Tavern_|Cottage_|Market_|Blacksmith_|HarborMarket_|HarborTavern_|Observatory_|Bridge_)/.test(obj.name);
      if (isTree || isBuilding) {
        occluders.push({ obj, x: wp.x, z: wp.z, r: isTree ? 3.2 : 4.0, opacity: 1 });
      }
      cullables.push({
        obj,
        x: wp.x,
        y: wp.y + (isBuilding ? 4.0 : 2.5),
        z: wp.z,
        radius: obj.name.startsWith('Bridge_') ? 18 : (isBuilding ? 10.5 : (isTree ? 8.0 : 4.5)),
      });
    }
  });
}

export function createFestivalWorld3D({ canvas, litLanternIds = [], foundArtifactIds = [], skyMood = 'pagi', graphics = null }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy?.() || 1);
  const resolveDpr = scaleVal => {
    const nativeDpr = window.devicePixelRatio || 1;
    if (scaleVal === 'auto' || scaleVal == null) return Math.min(1.25, nativeDpr);
    const num = Number(scaleVal) || 1.0;
    return Math.min(2.5, Math.max(0.6, Math.min(nativeDpr, 2) * num));
  };
  renderer.setPixelRatio(resolveDpr(graphics?.renderScale ?? 'auto'));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const preset = SKY_PRESETS[skyMood] || SKY_PRESETS.pagi;
  scene.background = new THREE.Color(preset.fog);
  scene.fog = new THREE.FogExp2(preset.fog, 0.0018);

  const camera = new THREE.PerspectiveCamera(46, 16 / 9, 0.25, 760);

  const hemiLight = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGnd, preset.hemiInt);
  const sunLight = new THREE.DirectionalLight(preset.sun, preset.sunInt);
  sunLight.position.set(36, 62, 34);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 210;
  const sBound = 68;
  sunLight.shadow.camera.left = -sBound;
  sunLight.shadow.camera.right = sBound;
  sunLight.shadow.camera.top = sBound;
  sunLight.shadow.camera.bottom = -sBound;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.028;

  const fillLight = new THREE.DirectionalLight(0xd8e8fa, preset.fillInt);
  fillLight.position.set(-34, 28, -28);
  scene.add(hemiLight, sunLight, sunLight.target, fillLight);

  const snowUniform = { value: graphics?.snowAmount ?? 1.0 };
  const skyDome = createSkyDomeAndStars(scene, preset);
  const atmosphere = createCloudsAndSnow(scene, preset);
  const ocean = createAnimatedOcean(scene, preset);
  const livingMeadow = createLivingMeadow(scene);
  const snowdrifts = createSnowdrifts(scene);

  const colliders = createColliderWorld();
  const spinningWheels = [];
  const windowGlowMats = [];
  const occluders = [];
  const roofGroups = [];
  const hearthFlames = [];
  const cullables = [];
  const hallInteractables = registerBlenderWorldCollidersAndExtras(scene, colliders, hearthFlames);

  const worldMountReady = spawnWorldGlbScene('festival-island.glb')
    .then(blenderWorld => {
      scene.add(blenderWorld);
      attachBlenderWorldHooks(blenderWorld, roofGroups, spinningWheels, occluders, cullables, snowUniform, maxAniso);
    })
    .catch(() => {
      const fallbackTerrain = createSculptedTerrainGroup();
      scene.add(fallbackTerrain.group);
      populateBigVillage(scene, colliders, spinningWheels, windowGlowMats, occluders, roofGroups, hearthFlames);
    });

  const kitchenStall = buildRamenStall3D(colliders);
  const souvenirKiosk = buildSouvenirKiosk3D(colliders);
  scene.add(kitchenStall.group, souvenirKiosk.group);
  cullables.push({ obj: kitchenStall.group, x: kitchenStall.x, y: kitchenStall.y + 2, z: kitchenStall.z, radius: 6.5 });
  cullables.push({ obj: souvenirKiosk.group, x: souvenirKiosk.x, y: souvenirKiosk.y + 2, z: souvenirKiosk.z, radius: 6.5 });

  const npcs = [
    buildGlbNpc(colliders, 0, -5.2, 'char-nara.glb', 'Nara · Pemandu Desa Festival', 'npc-nara', 'guide', 0),
    buildGlbNpc(colliders, -8.5, 34.0, 'char-witness-0.glb', 'Saksi 1 · Pedagang Rempah Bazar', 'npc-witness-0', 'witness', 0.4),
    buildGlbNpc(colliders, -74.0, 30.0, 'char-witness-1.glb', 'Saksi 2 · Nakhoda Dermaga', 'npc-witness-1', 'witness', 0.8),
    buildGlbNpc(colliders, 44.0, -5.5, 'char-witness-2.glb', 'Saksi 3 · Penjaga Gerbang Timur', 'npc-witness-2', 'witness', -0.9),
    buildGlbNpc(colliders, -142.0, -4.0, 'char-witness-3.glb', 'Saksi 4 · Kurator Observatorium', 'npc-witness-3', 'witness', 1.1),
  ];
  npcs.forEach(n => {
    scene.add(n.group);
    cullables.push({ obj: n.group, x: n.x, y: n.y + 1.5, z: n.z, radius: 4.5 });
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

  const toyboxes = [...buildToyboxProps(colliders), ...hallInteractables];
  toyboxes.forEach(t => { if (t.group.parent !== scene) scene.add(t.group); });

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

  // Live Graphics Settings & Behind-Camera + Frustum Culling State
  const gfxState = {
    preset: 'medium',
    renderScale: 'auto',
    shadowQuality: 'medium',
    detailDensity: 0.7,
    viewDistance: 240,
    backCull: true,
    snowAmount: 0.85,
  };
  let lastSizeW = 1280;
  let lastSizeH = 720;

  function applyGraphicsSettings(next = {}) {
    Object.assign(gfxState, next);
    renderer.setPixelRatio(resolveDpr(gfxState.renderScale));
    renderer.setSize(lastSizeW, lastSizeH, false);

    // Shadow quality tier (off / 1K / 2K / 4K crisp soft shadows)
    const sq = gfxState.shadowQuality || 'medium';
    if (sq === 'off') {
      renderer.shadowMap.enabled = false;
      sunLight.castShadow = false;
    } else {
      renderer.shadowMap.enabled = true;
      sunLight.castShadow = true;
      const mapDim = sq === 'ultra' ? 4096 : (sq === 'high' ? 2048 : 1024);
      const bound = sq === 'ultra' ? 78 : (sq === 'high' ? 62 : 46);
      if (sunLight.shadow.mapSize.x !== mapDim) {
        sunLight.shadow.map?.dispose?.();
        sunLight.shadow.map = null;
        sunLight.shadow.mapSize.set(mapDim, mapDim);
      }
      sunLight.shadow.camera.left = -bound;
      sunLight.shadow.camera.right = bound;
      sunLight.shadow.camera.top = bound;
      sunLight.shadow.camera.bottom = -bound;
      sunLight.shadow.camera.updateProjectionMatrix();
    }

    // View distance & synchronized fog density
    const vd = Math.max(100, Math.min(560, Number(gfxState.viewDistance) || 400));
    camera.far = Math.max(760, vd + 260);
    camera.updateProjectionMatrix();
    const fogD = vd <= 170 ? 0.0046 : (vd <= 270 ? 0.0028 : (vd <= 400 ? 0.0019 : 0.00155));
    scene.fog.density = fogD;
    if (ocean.waterMat.uniforms?.uFogDensity) ocean.waterMat.uniforms.uFogDensity.value = fogD;

    // Detail density (3D grass, flowers, snowdrifts) & snowfall
    livingMeadow.setDensity(gfxState.detailDensity);
    const snowRatio = Math.max(0, Math.min(1, Number(gfxState.snowAmount ?? 1.0)));
    snowUniform.value = snowRatio;
    atmosphere.setSnowAmount(snowRatio * (0.4 + 0.6 * (gfxState.detailDensity || 1)));
    snowdrifts.setCoverage(snowRatio * (gfxState.detailDensity || 1));

    // If culling turned off, restore visibility of all non-collected cullables immediately
    if (!gfxState.backCull) {
      for (const c of cullables) {
        c.obj.visible = !(c.isForceHidden?.());
      }
    }
  }
  applyGraphicsSettings(graphics || gfxState);

  const interactables = [kitchenStall, souvenirKiosk, ...npcs, ...lanterns, ...artifacts, ...toyboxes];
  let targetSky = SKY_PRESETS[skyMood] || SKY_PRESETS.pagi;
  let nightFactor = targetSky.night;
  const tmpColor = new THREE.Color();

  // Camera Back-Hemisphere + Frustum Culling engine (hides objects behind camera to save GPU/CPU!)
  const cullFrustum = new THREE.Frustum();
  const cullProjMatrix = new THREE.Matrix4();
  const cullSphere = new THREE.Sphere();
  const camForward = new THREE.Vector3();
  const perfStats = { fps: 60, visibleObjects: 0, culledObjects: 0, totalObjects: 0 };
  let fpsAccum = 0;
  let fpsFrames = 0;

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
    const maxDist = gfxState.viewDistance || 400;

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
      // Keep immediate halo around player visible so close shadows never pop
      if (distP < 18 + c.radius * 0.4) {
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
      // Back-hemisphere check: strictly hide objects behind the camera's viewing direction!
      const dot = (dxC * fx + dzC * fz) / (distC || 1);
      if (dot < -0.14 && distC > c.radius + 14) {
        c.obj.visible = false;
        culled++;
        continue;
      }
      // Exact camera frustum check for side/vertical off-screen objects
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

  function setSkyMood(mood) { targetSky = SKY_PRESETS[mood] || SKY_PRESETS.pagi; }

  function updateCameraSeeThrough(focusPos, dt) {
    if (!focusPos) return;
    const camX = camera.position.x;
    const camZ = camera.position.z;
    const px = focusPos.x;
    const pz = focusPos.z;
    const segLen = Math.hypot(px - camX, pz - camZ);
    if (segLen >= 1) {
      for (const oc of occluders) {
        if (!oc.obj.visible) continue;
        const t = ((oc.x - camX) * (px - camX) + (oc.z - camZ) * (pz - camZ)) / (segLen * segLen);
        let blocked = false;
        if (t > 0.08 && t < 0.94) {
          const projX = camX + (px - camX) * t;
          const projZ = camZ + (pz - camZ) * t;
          if (Math.hypot(oc.x - projX, oc.z - projZ) < oc.r) blocked = true;
        }
        const goal = blocked ? 0.34 : 1;
        if (Math.abs(oc.opacity - goal) > 0.015) {
          oc.opacity += (goal - oc.opacity) * Math.min(1, dt * 8);
          setObjectFade(oc.obj, oc.opacity);
        }
      }
    }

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
      fpsAccum = 0;
      fpsFrames = 0;
    }

    if (focusPos) {
      sunLight.position.set(focusPos.x + 36, 62, focusPos.z + 34);
      sunLight.target.position.set(focusPos.x, 0, focusPos.z);
    }
    const blend = Math.min(1, dt * 2.4);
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
    tmpColor.setHex(targetSky.cloud);
    atmosphere.cloudMat.color.lerp(tmpColor, blend);
    tmpColor.setHex(targetSky.cloudEmissive);
    atmosphere.cloudMat.emissive.lerp(tmpColor, blend);

    nightFactor += (targetSky.night - nightFactor) * blend;
    skyDome.update(targetSky, blend, nightFactor, elapsed);
    atmosphere.update(dt, elapsed, focusPos);
    ocean.update(dt, elapsed, targetSky, blend, nightFactor);
    livingMeadow.update(elapsed);
    updateViewCulling(focusPos);
    updateCameraSeeThrough(focusPos, dt);

    const winGlow = 0.25 + nightFactor * 2.1;
    for (const mat of windowGlowMats) mat.emissiveIntensity = winGlow;

    for (const hf of hearthFlames) {
      const flicker = 0.88 + Math.sin(elapsed * 9.5 + hf.phase) * 0.14 + Math.cos(elapsed * 15.2 + hf.phase) * 0.08;
      hf.flame.scale.set(0.95 + (flicker - 0.9) * 0.6, flicker, 0.95 + (flicker - 0.9) * 0.6);
      hf.light.intensity = 2.8 * flicker;
    }

    spinningWheels.forEach(w => { w.pivot.rotation[w.axis] += dt * w.speed; });

    npcs.forEach((n, idx) => {
      if (!n.group.visible) return;
      n.update(dt);
      n.marker.position.y = 2.6 + Math.sin(elapsed * 2.8 + idx) * 0.14;
      n.marker.rotation.y = elapsed * 1.5;
    });
    artifacts.forEach((a, idx) => {
      if (!a.group.visible) return;
      a.bobGroup.rotation.y = elapsed * 1.2 + idx;
      a.bobGroup.position.y = 0.14 + Math.sin(elapsed * 2.8 + idx) * 0.08;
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
        } else if (t.id === 'toy-chime') {
          t.animMesh.rotation.z = Math.sin(elapsed * 14) * t.pulse * 0.55;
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
    disposeObject3D(scene);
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
    ...npcs.map(n => n.ready),
    new Promise(resolve => setTimeout(resolve, 60)),
  ]);

  return {
    renderer,
    scene,
    camera,
    ready,
    kitchenStall,
    souvenirKiosk,
    npcs,
    lanterns,
    artifacts,
    toyboxes,
    getNightFactor: () => nightFactor,
    getPerfStats: () => ({ ...perfStats }),
    getGraphicsSettings: () => ({ ...gfxState }),
    applyGraphicsSettings,
    capturePhotoDataUrl,
    resolveObstacles: colliders.resolve,
    setSkyMood,
    launchSkyLanterns,
    findNearestInteractable,
    findNearestArtifact,
    update,
    resize,
    dispose,
  };
}
