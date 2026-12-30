import {
  BufferAttribute, BufferGeometry, Color, Group, MathUtils,
  Points, ShaderMaterial,
} from './vendor/three.module.js';

const VERTEX_SHADER = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
attribute float aTwinkle;

uniform float uPixelRatio;
uniform float uTime;

varying float vAlpha;
varying float vTwinkle;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  float dist = max(1.0, -mvPosition.z);
  float nearFade = smoothstep(5.0, 14.0, dist);
  gl_PointSize = clamp(aSize * (uPixelRatio * 145.0 / dist), 1.6, 6.2);
  vAlpha = aAlpha * nearFade;
  vTwinkle = 0.84 + 0.16 * sin(uTime * 3.8 + aTwinkle);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;

varying float vAlpha;
varying float vTwinkle;

void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float r = length(d) * 2.0;
  if (r > 1.0) discard;

  float soft = pow(1.0 - r, 1.65);
  float core = smoothstep(0.45, 0.0, r) * 0.5;
  float alpha = clamp((soft * 0.88 + core) * vAlpha * vTwinkle * uOpacity, 0.0, 1.0);
  if (alpha < 0.01) discard;

  vec3 col = mix(uColor, vec3(1.0), core * 0.65);
  gl_FragColor = vec4(col, alpha);
}
`;

const SNOW_CFG = { count: 420, skyMinY: 6.2, skyMaxY: 12.6, oceanFloorY: 0.10, padX: 3.6, padZ: 2.8 };

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickSnowSpawnXZ(bounds, sampleSurface, preferLand) {
  const [west, south, east, north] = bounds;
  if (preferLand && sampleSurface) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const x = randomRange(west, east);
      const z = randomRange(south, north);
      const y = sampleSurface(x, z);
      if (y !== null) return { x, z, landY: y };
    }
  }
  const x = randomRange(west - SNOW_CFG.padX, east + SNOW_CFG.padX);
  const z = randomRange(south - SNOW_CFG.padZ, north + SNOW_CFG.padZ);
  return { x, z, landY: sampleSurface ? sampleSurface(x, z) : null };
}

function writeFlakeArrays(ctx, i, f, sizeVal, alphaVal) {
  ctx.positions[i * 3 + 0] = f.x;
  ctx.positions[i * 3 + 1] = f.y;
  ctx.positions[i * 3 + 2] = f.z;
  ctx.sizes[i] = sizeVal;
  ctx.alphas[i] = alphaVal;
}

function initSnowFlake(ctx, i, randomProgress) {
  const preferLand = i < Math.floor(SNOW_CFG.count * 0.80);
  const { x, z, landY } = pickSnowSpawnXZ(ctx.bounds, ctx.sampleSurface, preferLand);
  const spawnY = randomRange(SNOW_CFG.skyMinY, SNOW_CFG.skyMaxY);
  const size = randomRange(0.15, 0.34);
  const restDuration = randomRange(2.8, 5.2);
  let state = 0;
  let y = spawnY;
  let restAge = 0;
  if (randomProgress && landY !== null && Math.random() < 0.38) {
    state = 1;
    y = landY + 0.032;
    restAge = Math.random() * restDuration;
  } else if (randomProgress) {
    y = randomRange(landY !== null ? landY + 0.04 : SNOW_CFG.oceanFloorY, spawnY);
  }
  const flake = {
    preferLand, x, y, z, spawnY, vy: randomRange(0.72, 1.38), size, landY, state, restAge, restDuration,
    driftPhase: Math.random() * Math.PI * 2, driftAmp: randomRange(0.22, 0.56),
    driftFreq: randomRange(0.55, 1.15), windX: randomRange(0.10, 0.28), windZ: randomRange(-0.08, 0.14),
  };
  ctx.flakes[i] = flake;
  writeFlakeArrays(ctx, i, flake, state === 1 ? size * 0.9 : size, state === 1 ? 0.9 : 0.94);
  ctx.twinkles[i] = Math.random() * Math.PI * 2;
}

function stepSnowFlake(ctx, i, clamped, elapsed) {
  const f = ctx.flakes[i];
  if (f.state !== 0) {
    f.restAge += clamped;
    if (f.restAge >= f.restDuration) { initSnowFlake(ctx, i, false); return; }
    const t = f.restAge / f.restDuration;
    ctx.alphas[i] = 0.92 * (1 - MathUtils.smoothstep(t, 0.6, 1.0));
    ctx.sizes[i] = f.size * MathUtils.lerp(0.9, 0.56, t);
    return;
  }
  f.y -= f.vy * clamped;
  f.x += (f.windX + Math.sin(elapsed * f.driftFreq + f.driftPhase) * f.driftAmp) * clamped;
  f.z += (f.windZ + Math.cos(elapsed * f.driftFreq * 0.82 + f.driftPhase) * f.driftAmp * 0.72) * clamped;
  const groundHint = f.landY !== null ? f.landY + 0.14 : 2.35;
  if (f.y <= groundHint && ctx.sampleSurface) {
    const exactLand = ctx.sampleSurface(f.x, f.z);
    if (exactLand !== null && f.y <= exactLand + 0.032) {
      f.y = exactLand + 0.032;
      f.landY = exactLand;
      f.state = 1;
      f.restAge = 0;
      writeFlakeArrays(ctx, i, f, f.size * 0.88, 0.94);
      return;
    }
    f.landY = exactLand;
  }
  if (f.y <= SNOW_CFG.oceanFloorY) { initSnowFlake(ctx, i, false); return; }
  const fadeIn = MathUtils.smoothstep(f.spawnY - f.y, 0, 1.35);
  const oceanFade = f.y < 0.25 ? MathUtils.smoothstep(f.y, SNOW_CFG.oceanFloorY, 0.25) : 1;
  writeFlakeArrays(ctx, i, f, f.size, fadeIn * oceanFade * 0.94);
}

export function createHolidaySnow3D(bounds, options = {}) {
  const sampleSurface = typeof options?.sampleSurface === 'function' ? options.sampleSurface : null;
  const root = new Group();
  root.name = 'Sapa Asia 3D Volumetric Snowfall';
  const ctx = {
    bounds,
    sampleSurface,
    positions: new Float32Array(SNOW_CFG.count * 3),
    sizes: new Float32Array(SNOW_CFG.count),
    alphas: new Float32Array(SNOW_CFG.count),
    twinkles: new Float32Array(SNOW_CFG.count),
    flakes: Array.from({ length: SNOW_CFG.count }),
  };
  for (let i = 0; i < SNOW_CFG.count; i++) initSnowFlake(ctx, i, true);

  const geometry = new BufferGeometry();
  const posAttr = new BufferAttribute(ctx.positions, 3);
  const sizeAttr = new BufferAttribute(ctx.sizes, 1);
  const alphaAttr = new BufferAttribute(ctx.alphas, 1);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('aSize', sizeAttr);
  geometry.setAttribute('aAlpha', alphaAttr);
  geometry.setAttribute('aTwinkle', new BufferAttribute(ctx.twinkles, 1));

  const material = new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) },
      uTime: { value: 0 },
      uColor: { value: new Color('#ffffff') },
      uOpacity: { value: 0.94 },
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
  });

  const points = new Points(geometry, material);
  points.name = 'Sapa Asia 3D Volumetric Snowfall';
  points.frustumCulled = false;
  points.renderOrder = 3;
  root.add(points);

  let elapsed = 0;
  const dayFlakeColor = new Color('#ffffff');
  const nightFlakeColor = new Color('#e8f4ff');
  const setNightFactor = nightFactor => {
    const f = MathUtils.clamp(nightFactor, 0, 1);
    material.uniforms.uColor.value.copy(dayFlakeColor).lerp(nightFlakeColor, f);
    material.uniforms.uOpacity.value = MathUtils.lerp(0.94, 0.99, f);
  };
  const update = dt => {
    const clamped = Math.min(0.06, dt);
    elapsed += clamped;
    material.uniforms.uTime.value = elapsed;
    material.uniforms.uPixelRatio.value = Math.min(2, window.devicePixelRatio || 1);
    for (let i = 0; i < SNOW_CFG.count; i++) stepSnowFlake(ctx, i, clamped, elapsed);
    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  };
  return {
    object: root,
    setSkyMood: mood => setNightFactor(mood === 'malam' ? 1 : 0),
    setNightFactor,
    update,
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
