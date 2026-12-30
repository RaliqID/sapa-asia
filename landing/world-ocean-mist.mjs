import {
  Color, DataTexture, DoubleSide, Group, LinearFilter, MathUtils,
  Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector3,
} from './vendor/three.module.js';
import { getSharedNoiseTexture } from './world-terrain-realism.mjs';

let cachedBathyKey = '';
let cachedBathyBytes = null;
const BATHY_SIZE = 512;

function buildBathymetryTexture(elevation, bounds, spanW, spanH, centerX, centerZ) {
  const size = BATHY_SIZE;
  const key = `${bounds.join(',')}|${spanW.toFixed(2)}|${spanH.toFixed(2)}|${centerX.toFixed(2)}|${centerZ.toFixed(2)}`;
  let bytes = cachedBathyKey === key && cachedBathyBytes ? cachedBathyBytes : null;
  if (!bytes) {
    bytes = new Uint8Array(size * size * 4);
    const [eWest, eSouth, eEast, eNorth] = bounds;
    const degToRad = Math.PI / 180;

    for (let row = 0; row < size; row++) {
      const v = row / (size - 1);
      const wz = centerZ + (v - 0.5) * spanH;
      const lat = 35 - wz / 0.218;
      const lonScale = 0.189 * (0.59 + 0.41 * Math.cos(lat * degToRad));
      for (let col = 0; col < size; col++) {
        const u = col / (size - 1);
        const wx = centerX + (u - 0.5) * spanW;
        const lon = 103 + wx / lonScale;
        const inData = lon >= eWest && lon <= eEast && lat >= eSouth && lat <= eNorth;
        const elev = inData ? elevation(lon, lat) : -4200;

        // R: normalized ocean depth (0 = shore/land, 1 = deep basin -4200m)
        const depthNorm = elev >= 0 ? 0 : MathUtils.clamp(-elev / 4200, 0, 1);
        // G: coastal turquoise shelf proximity (1 near shore 0..-360m, smooth fade into open sea)
        const shelfNorm = elev >= 10 ? 1 : MathUtils.clamp(1 - Math.max(0, -elev) / 420, 0, 1);
        // B: crisp coastal surf line hugging immediate shoreline (-10m..-150m)
        const surfNorm = elev < 26 && elev > -165 ? MathUtils.clamp(1 - Math.abs(elev + 26) / 145, 0, 1) : 0;

        const idx = (row * size + col) * 4;
        bytes[idx] = Math.round(depthNorm * 255);
        bytes[idx + 1] = Math.round(shelfNorm * 255);
        bytes[idx + 2] = Math.round(surfNorm * 255);
        bytes[idx + 3] = 255;
      }
    }
    cachedBathyKey = key;
    cachedBathyBytes = bytes;
  }
  const tex = new DataTexture(bytes, size, size);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

const OCEAN_VERTEX_GLSL = /* glsl */ `
varying vec2 vOceanUv;
varying vec3 vWorldPos;
void main() {
  vOceanUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const OCEAN_FRAGMENT_GLSL = /* glsl */ `
uniform sampler2D uBathyMap;
uniform sampler2D uNoiseMap;
uniform float uTime;
uniform float uNight;
uniform float uDusk;
uniform float uZoomBoost;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uHorizonColor;
uniform vec2 uCenter;
uniform vec2 uHalfSpan;

varying vec2 vOceanUv;
varying vec3 vWorldPos;

void main() {
  // Early-out outside Asia's elliptical maritime basin BEFORE any texture/wave work.
  vec2 rel = (vWorldPos.xz - uCenter) / uHalfSpan;
  float radial = length(rel * vec2(1.0, 1.08));
  float edgeFade = 1.0 - smoothstep(0.46, 0.96, radial);
  if (edgeFade <= 0.004) discard;

  vec3 bathy = texture2D(uBathyMap, vOceanUv).rgb;
  float shelf = bathy.g;
  float surf = bathy.b;

  // Hardware-filtered periodic wave atlas (4 cheap bilinear reads replace 24 procedural hashes per pixel!).
  vec2 p = vWorldPos.xz;
  vec2 uv1 = p * 0.24 + vec2(uTime * 0.042, uTime * 0.024);
  vec2 uv2 = p * 0.62 + vec2(-uTime * 0.056, uTime * 0.038);
  float w1 = texture2D(uNoiseMap, uv1).a;
  float w2 = texture2D(uNoiseMap, uv2).a;
  float hC = w1 * 0.60 + w2 * 0.40;
  float hX = w1 * 0.60 + texture2D(uNoiseMap, uv2 + vec2(0.055, 0.0)).a * 0.40;
  float hZ = w1 * 0.60 + texture2D(uNoiseMap, uv2 + vec2(0.0, 0.055)).a * 0.40;
  vec3 n = normalize(vec3((hC - hX) * 2.15, 1.0, (hC - hZ) * 2.15));

  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 sunDir = normalize(uSunDir);
  vec3 halfVec = normalize(sunDir + viewDir);
  float fresnel = pow(1.0 - clamp(dot(viewDir, n), 0.0, 1.0), 3.3);
  float specTight = pow(max(dot(n, halfVec), 0.0), 104.0);
  float specBroad = pow(max(dot(n, halfVec), 0.0), 22.0);

  // Beloved translucent museum-grade turquoise coastal shelf -> serene deep ocean palette.
  vec3 shallowDay = vec3(0.28, 0.63, 0.62);
  vec3 deepDay = vec3(0.20, 0.42, 0.49);
  vec3 shallowNight = vec3(0.08, 0.22, 0.26);
  vec3 deepNight = vec3(0.04, 0.11, 0.17);
  vec3 shallowCol = mix(shallowDay, shallowNight, uNight);
  vec3 deepCol = mix(deepDay, deepNight, uNight);
  shallowCol = mix(shallowCol, vec3(0.35, 0.50, 0.49), uDusk * 0.45);
  deepCol = mix(deepCol, vec3(0.18, 0.26, 0.34), uDusk * 0.45);

  vec3 waterRgb = mix(deepCol, shallowCol, smoothstep(0.08, 0.90, shelf));
  waterRgb = mix(waterRgb, uHorizonColor, clamp(fresnel * 0.46 + (1.0 - edgeFade) * 0.54, 0.0, 0.80));

  // Delicate animated coastal surf foam hugging island & continental shorelines.
  float surfWave = sin(shelf * 22.0 - uTime * 1.70 + hC * 4.2) * 0.5 + 0.5;
  float foam = surf * smoothstep(0.50, 0.92, surfWave) * mix(0.54, 0.22, uNight);
  vec3 foamColor = mix(vec3(0.96, 0.99, 0.98), vec3(0.66, 0.76, 0.85), uNight);
  waterRgb = mix(waterRgb, foamColor, foam * 0.66);

  // Sunlit/moonlit specular glint on ripples.
  float specScale = mix(0.56, 0.32, uNight) + uDusk * 0.38;
  waterRgb += uSunColor * (specTight * 0.88 + specBroad * 0.13) * specScale;

  // Airy translucent sea that frames Asia cleanly without ever obscuring the continent.
  float coastPresence = smoothstep(0.0, 0.78, shelf);
  float baseAlpha = mix(0.20, 0.66, coastPresence) + foam * 0.16 + uZoomBoost * 0.10 + uNight * 0.18;
  float alpha = clamp(baseAlpha, 0.0, 0.84) * edgeFade;
  gl_FragColor = vec4(waterRgb, alpha);
}
`;

export function createLivingOcean({ elevation, elevationBounds, terrainBounds }) {
  const [west, south, east, north] = terrainBounds;
  const centerX = (west + east) * 0.5;
  const centerZ = (south + north) * 0.5;
  const spanW = (east - west) * 1.48;
  const spanH = (north - south) * 1.56;

  const bathyTex = buildBathymetryTexture(elevation, elevationBounds, spanW, spanH, centerX, centerZ);
  const geo = new PlaneGeometry(spanW, spanH, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const uniforms = {
    uBathyMap: { value: bathyTex },
    uNoiseMap: { value: getSharedNoiseTexture() },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDusk: { value: 0 },
    uZoomBoost: { value: 0 },
    uSunDir: { value: new Vector3(0.55, 0.72, 0.42).normalize() },
    uSunColor: { value: new Color('#fff3d4') },
    uHorizonColor: { value: new Color('#d5e6e0') },
    uCenter: { value: new Vector2(centerX, centerZ) },
    uHalfSpan: { value: new Vector2(spanW * 0.5, spanH * 0.5) },
  };

  const mat = new ShaderMaterial({
    uniforms,
    vertexShader: OCEAN_VERTEX_GLSL,
    fragmentShader: OCEAN_FRAGMENT_GLSL,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });

  const mesh = new Mesh(geo, mat);
  mesh.name = 'Asia Living Bathymetry Ocean';
  mesh.position.set(centerX, 0.132, centerZ);
  mesh.renderOrder = -1;

  return {
    mesh,
    update(dt) {
      uniforms.uTime.value += dt;
    },
    setContext({ progress = 1, countryZoom = 0 }) {
      const reliefPeak = Math.exp(-Math.pow((progress - 0.65) / 0.24, 2));
      uniforms.uZoomBoost.value = MathUtils.clamp(Math.max(countryZoom * 0.75, reliefPeak * 0.65), 0, 1);
    },
    setMood({ sunDir, sunColor, horizonColor, nightFactor = 0, duskFactor = 0 }) {
      if (sunDir) uniforms.uSunDir.value.copy(sunDir).normalize();
      if (sunColor) uniforms.uSunColor.value.copy(sunColor);
      if (horizonColor) uniforms.uHorizonColor.value.copy(horizonColor);
      uniforms.uNight.value = nightFactor;
      uniforms.uDusk.value = duskFactor;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      bathyTex.dispose();
    },
  };
}

// Keep mountain peaks 100% razor-sharp & unobstructed (zero hazy white mist patches covering peaks).
export function createHimalayanMist() {
  const group = new Group();
  group.name = 'Alpine Mist Slot';
  return {
    group,
    update() {},
    setContext() {},
    setMood() {},
    dispose() {},
  };
}
