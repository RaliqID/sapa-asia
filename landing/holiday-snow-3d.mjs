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
  gl_PointSize = clamp(aSize * (uPixelRatio * 240.0 / dist), 2.0, 16.0);
  vAlpha = aAlpha;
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

export function createHolidaySnow3D(bounds, options = {}) {
  const [west, south, east, north] = bounds;
  const sampleSurface = typeof options?.sampleSurface === 'function' ? options.sampleSurface : null;

  const root = new Group();
  root.name = 'Sapa Asia 3D Volumetric Snowfall';

  // ==============================================================
  // 1. 1,240 VOLUMETRIC 3D FALLING SNOWFLAKES LANDING ON ASIA
  // ==============================================================
  const COUNT = 1240;
  const SKY_MIN_Y = 6.2;
  const SKY_MAX_Y = 12.6;
  const OCEAN_FLOOR_Y = -0.45;
  const PAD_X = 3.6;
  const PAD_Z = 2.8;

  const positions = new Float32Array(COUNT * 3);
  const sizes = new Float32Array(COUNT);
  const alphas = new Float32Array(COUNT);
  const twinkles = new Float32Array(COUNT);

  const flakes = new Array(COUNT);

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickSpawnXZ(preferLand) {
    if (preferLand && sampleSurface) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const x = randomRange(west, east);
        const z = randomRange(south, north);
        const y = sampleSurface(x, z);
        if (y !== null) return { x, z, landY: y };
      }
    }
    const x = randomRange(west - PAD_X, east + PAD_X);
    const z = randomRange(south - PAD_Z, north + PAD_Z);
    const landY = sampleSurface ? sampleSurface(x, z) : null;
    return { x, z, landY };
  }

  function initFlake(i, randomProgress) {
    const preferLand = i < Math.floor(COUNT * 0.80);
    const { x, z, landY } = pickSpawnXZ(preferLand);
    const spawnY = randomRange(SKY_MIN_Y, SKY_MAX_Y);
    const vy = randomRange(0.72, 1.38);
    const size = randomRange(0.15, 0.34);
    const restDuration = randomRange(2.8, 5.2);
    const driftPhase = Math.random() * Math.PI * 2;
    const driftAmp = randomRange(0.22, 0.56);
    const driftFreq = randomRange(0.55, 1.15);
    const windX = randomRange(0.10, 0.28);
    const windZ = randomRange(-0.08, 0.14);

    let state = 0;
    let y = spawnY;
    let restAge = 0;

    if (randomProgress) {
      if (landY !== null && Math.random() < 0.38) {
        state = 1;
        y = landY + 0.032;
        restAge = Math.random() * restDuration;
      } else {
        const bottom = landY !== null ? landY + 0.04 : OCEAN_FLOOR_Y;
        y = randomRange(bottom, spawnY);
      }
    }

    flakes[i] = {
      preferLand,
      x,
      y,
      z,
      spawnY,
      vy,
      size,
      landY,
      state,
      restAge,
      restDuration,
      driftPhase,
      driftAmp,
      driftFreq,
      windX,
      windZ,
    };

    positions[i * 3 + 0] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    sizes[i] = state === 1 ? size * 0.9 : size;
    alphas[i] = state === 1 ? 0.9 : 0.94;
    twinkles[i] = Math.random() * Math.PI * 2;
  }

  for (let i = 0; i < COUNT; i++) {
    initFlake(i, true);
  }

  const geometry = new BufferGeometry();
  const posAttr = new BufferAttribute(positions, 3);
  const sizeAttr = new BufferAttribute(sizes, 1);
  const alphaAttr = new BufferAttribute(alphas, 1);
  const twinkleAttr = new BufferAttribute(twinkles, 1);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('aSize', sizeAttr);
  geometry.setAttribute('aAlpha', alphaAttr);
  geometry.setAttribute('aTwinkle', twinkleAttr);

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

  function setNightFactor(nightFactor) {
    const f = MathUtils.clamp(nightFactor, 0, 1);
    material.uniforms.uColor.value.copy(dayFlakeColor).lerp(nightFlakeColor, f);
    material.uniforms.uOpacity.value = MathUtils.lerp(0.94, 0.99, f);
  }

  function setSkyMood(mood) {
    setNightFactor(mood === 'malam' ? 1 : 0);
  }

  function update(dt) {
    const clamped = Math.min(0.06, dt);
    elapsed += clamped;
    material.uniforms.uTime.value = elapsed;
    material.uniforms.uPixelRatio.value = Math.min(2, window.devicePixelRatio || 1);

    for (let i = 0; i < COUNT; i++) {
      const f = flakes[i];
      if (f.state === 0) {
        f.y -= f.vy * clamped;
        const sway = Math.sin(elapsed * f.driftFreq + f.driftPhase) * f.driftAmp;
        const swayZ = Math.cos(elapsed * f.driftFreq * 0.82 + f.driftPhase) * (f.driftAmp * 0.72);
        f.x += (f.windX + sway) * clamped;
        f.z += (f.windZ + swayZ) * clamped;

        const fadeIn = MathUtils.smoothstep(f.spawnY - f.y, 0, 1.35);

        if (f.y <= 2.35 && sampleSurface) {
          const exactLand = sampleSurface(f.x, f.z);
          if (exactLand !== null && f.y <= exactLand + 0.032) {
            f.y = exactLand + 0.032;
            f.landY = exactLand;
            f.state = 1;
            f.restAge = 0;
            sizes[i] = f.size * 0.88;
            alphas[i] = 0.94;
            positions[i * 3 + 0] = f.x;
            positions[i * 3 + 1] = f.y;
            positions[i * 3 + 2] = f.z;
            continue;
          }
        }

        if (f.y <= OCEAN_FLOOR_Y) {
          initFlake(i, false);
          continue;
        }

        const oceanFade = f.y < 0.25 ? MathUtils.smoothstep(f.y, OCEAN_FLOOR_Y, 0.25) : 1;
        alphas[i] = fadeIn * oceanFade * 0.94;
        sizes[i] = f.size;
        positions[i * 3 + 0] = f.x;
        positions[i * 3 + 1] = f.y;
        positions[i * 3 + 2] = f.z;
      } else {
        f.restAge += clamped;
        if (f.restAge >= f.restDuration) {
          initFlake(i, false);
          continue;
        }
        const t = f.restAge / f.restDuration;
        const meltFade = 1 - MathUtils.smoothstep(t, 0.6, 1.0);
        alphas[i] = 0.92 * meltFade;
        sizes[i] = f.size * MathUtils.lerp(0.9, 0.56, t);
      }
    }

    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  return {
    object: root,
    setSkyMood,
    setNightFactor,
    update,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
