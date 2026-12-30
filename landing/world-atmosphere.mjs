import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CircleGeometry, Color, ConeGeometry,
  CylinderGeometry, Data3DTexture, DoubleSide, Euler, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedMesh, LinearFilter, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, RGBAFormat, RepeatWrapping,
  ShaderMaterial, SphereGeometry, UnsignedByteType, Vector3,
} from './vendor/three.module.js';
import { createFreeRoamFlight, createPlaneSmokeSystem, createPlaneWingtipTrails } from './world-plane-flight.mjs';

const cloudForms = [
  [[0.50, 0.30, 0.40, 0.16, 0.8], [0.25, 0.34, 0.13, 0.16, 0.85], [0.37, 0.46, 0.16, 0.22, 1],
    [0.52, 0.55, 0.17, 0.27, 1], [0.67, 0.46, 0.15, 0.20, 0.95], [0.79, 0.34, 0.12, 0.14, 0.85]],
  [[0.50, 0.32, 0.45, 0.14, 0.85], [0.20, 0.34, 0.13, 0.14, 0.8], [0.35, 0.42, 0.16, 0.18, 0.95],
    [0.53, 0.50, 0.18, 0.24, 1], [0.71, 0.40, 0.15, 0.17, 0.9], [0.85, 0.32, 0.10, 0.11, 0.75]],
  [[0.50, 0.30, 0.42, 0.15, 0.8], [0.29, 0.44, 0.17, 0.25, 1], [0.36, 0.55, 0.12, 0.18, 0.9],
    [0.55, 0.37, 0.15, 0.17, 0.85], [0.69, 0.48, 0.16, 0.25, 1], [0.79, 0.36, 0.11, 0.14, 0.8]],
  [[0.47, 0.28, 0.37, 0.13, 0.8], [0.37, 0.43, 0.18, 0.24, 1], [0.42, 0.60, 0.15, 0.24, 1],
    [0.48, 0.72, 0.09, 0.13, 0.9], [0.59, 0.45, 0.15, 0.20, 0.95], [0.72, 0.33, 0.13, 0.13, 0.8]],
  [[0.22, 0.34, 0.12, 0.14, 0.9], [0.38, 0.42, 0.15, 0.19, 1], [0.54, 0.34, 0.12, 0.13, 0.85],
    [0.67, 0.44, 0.14, 0.18, 0.95], [0.81, 0.33, 0.09, 0.10, 0.8], [0.52, 0.27, 0.34, 0.10, 0.65]],
  [[0.50, 0.34, 0.46, 0.12, 0.95], [0.30, 0.42, 0.18, 0.15, 0.9], [0.47, 0.47, 0.20, 0.19, 1],
    [0.68, 0.42, 0.17, 0.14, 0.9], [0.83, 0.34, 0.09, 0.09, 0.75]],
];

const cloudPositions = [
  // Far northern & western horizon bank (clear upper-right celestial window for Sun & Moon)
  [-24.5, -5.8, -15.5, 22, 4.6, 0.56, 0.03, 0, 5, 0.18],
  [-8.5, -5.4, -17.0, 20, 4.2, 0.50, -0.04, 1, 1, 0.28],
  [2.5, -5.8, -16.8, 15, 3.6, 0.42, 0.02, 0, 4, 0.16],
  // Western rim framing Arabian & Central Asia
  [-22.5, -4.6, -7.5, 18, 4.0, 0.64, -0.03, 0, 2, 0.24],
  [-17.0, -4.4, -1.0, 15, 3.6, 0.60, 0.05, 1, 4, 0.30],
  [-25.5, -4.4, 2.5, 17, 3.8, 0.62, 0.02, 1, 5, 0.26],
  [-20.5, -4.6, 9.0, 18, 4.0, 0.68, 0.04, 0, 3, 0.22],
  // Eastern Pacific rim (strictly south of the upper-right Sun/Moon corridor)
  [24.5, -5.0, -2.5, 16, 3.8, 0.54, 0.05, 1, 3, 0.32],
  [21.5, -4.4, 5.5, 15, 3.6, 0.62, 0.06, 1, 4, 0.38],
  [18.5, -4.8, 10.5, 16, 3.8, 0.64, -0.05, 1, 2, 0.36],
  // Subtle low mist wisps beneath southern seas (never covering continent)
  [-11.5, -4.8, 8.0, 13, 3.1, 0.54, -0.04, 0, 0, 0.24],
  [6.5, -4.9, 10.5, 14, 3.2, 0.52, 0.03, 1, 1, 0.28],
  [-21.5, -5.6, 13.5, 17, 4.0, 0.60, 0.03, 1, 1, 0.20],
  [-9.5, -5.8, 14.5, 16, 3.8, 0.62, -0.04, 0, 4, 0.30],
  [2.5, -5.7, 15.0, 18, 4.0, 0.64, 0.02, 1, 0, 0.24],
  [14.5, -5.8, 14.0, 16, 3.8, 0.60, 0.05, 0, 3, 0.28],
  [-1.5, -6.6, 18.0, 17, 4.0, 0.54, -0.03, 1, 2, 0.26],
];

function hash3(x, y, z, seed) {
  let n = Math.imul(x + seed * 131, 374761393) + Math.imul(y + seed * 79, 668265263)
    + Math.imul(z + seed * 197, 1440662683);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function periodicNoise3(x, y, z, period, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = MathUtils.smoothstep(x - ix, 0, 1);
  const fy = MathUtils.smoothstep(y - iy, 0, 1);
  const fz = MathUtils.smoothstep(z - iz, 0, 1);
  const wrap = value => ((value % period) + period) % period;
  const sample = (dx, dy, dz) => hash3(wrap(ix + dx), wrap(iy + dy), wrap(iz + dz), seed);
  const x00 = MathUtils.lerp(sample(0, 0, 0), sample(1, 0, 0), fx);
  const x10 = MathUtils.lerp(sample(0, 1, 0), sample(1, 1, 0), fx);
  const x01 = MathUtils.lerp(sample(0, 0, 1), sample(1, 0, 1), fx);
  const x11 = MathUtils.lerp(sample(0, 1, 1), sample(1, 1, 1), fx);
  return MathUtils.lerp(MathUtils.lerp(x00, x10, fy), MathUtils.lerp(x01, x11, fy), fz);
}

function periodicFbm3(u, v, w, baseFrequency, seed) {
  let sum = 0, amplitude = 0.5, frequency = baseFrequency, total = 0;
  for (let octave = 0; octave < 3; octave++) {
    sum += periodicNoise3(u * frequency, v * frequency, w * frequency, frequency, seed + octave * 17) * amplitude;
    total += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return sum / total;
}

function periodicTurbulence3(u, v, w, baseFrequency, seed) {
  let sum = 0, amplitude = 0.5, frequency = baseFrequency, total = 0;
  for (let octave = 0; octave < 3; octave++) {
    const value = periodicNoise3(u * frequency, v * frequency, w * frequency, frequency, seed + octave * 23);
    sum += (1 - Math.abs(2 * value - 1)) * amplitude;
    total += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return sum / total;
}

let cachedCloudNoiseBytes = null;
const CLOUD_NOISE_SIZE = 24;

function makeCloudNoiseTexture() {
  const size = CLOUD_NOISE_SIZE;
  if (!cachedCloudNoiseBytes) {
    const data = new Uint8Array(size * size * size * 4);
    let offset = 0;
    for (let z = 0; z < size; z++) {
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const u = x / size, v = y / size, w = z / size;
          data[offset++] = Math.round(periodicFbm3(u, v, w, 3, 7) * 255);
          data[offset++] = Math.round(periodicFbm3(u, v, w, 6, 29) * 255);
          data[offset++] = Math.round(periodicTurbulence3(u, v, w, 4, 53) * 255);
          data[offset++] = Math.round(periodicNoise3(u * 14, v * 14, w * 14, 14, 71) * 255);
        }
      }
    }
    cachedCloudNoiseBytes = data;
  }
  const texture = new Data3DTexture(cachedCloudNoiseBytes, size, size, size);
  texture.format = RGBAFormat;
  texture.type = UnsignedByteType;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.wrapR = RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

const cloudVertexShader = `
attribute float aOpacity;
attribute float aPhase;
attribute vec3 aBankMotion;
uniform float uProgress;
uniform float uOpacityScale;
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vOpacity;
varying float vPhase;

void main() {
  float dim = 1.0 - smoothstep(0.76, 1.0, uProgress) * 0.26;
  float panorama = 1.0 - smoothstep(0.08, 0.35, uProgress);
  float foreground = smoothstep(0.0, 17.0, aBankMotion.y);
  vec4 localWorld = instanceMatrix * vec4(position, 1.0);
  localWorld.x += uProgress * aBankMotion.x;
  localWorld.y -= panorama * (0.42 + foreground * 0.9);
  vec4 worldPos = modelMatrix * localWorld;
  vec3 axisX = instanceMatrix[0].xyz;
  vec3 axisY = instanceMatrix[1].xyz;
  vec3 axisZ = instanceMatrix[2].xyz;
  vec3 puffScale = vec3(length(axisX), length(axisY), length(axisZ));
  mat3 puffRot = mat3(axisX / puffScale.x, axisY / puffScale.y, axisZ / puffScale.z);
  vec3 invScale = 1.0 / puffScale;
  vec3 normalLocal = normalize(position * invScale * invScale);
  vNormalW = normalize(mat3(modelMatrix) * (puffRot * normalLocal));
  vWorld = worldPos.xyz;
  vLocal = position;
  vOpacity = aOpacity * dim * (1.0 - panorama * (0.12 + foreground * 0.16)) * uOpacityScale;
  vPhase = aPhase;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const cloudFragmentShader = `
uniform vec3 uTint;
uniform vec3 uSunDir;
uniform sampler3D uNoise;
uniform float uMood;
varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;
varying float vOpacity;
varying float vPhase;

void main() {
  vec3 normal = normalize(vNormalW);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float facing = clamp(dot(normal, viewDir), 0.0, 1.0);
  if (facing < 0.04) discard;
  float rho = sqrt(max(1.0 - facing * facing, 0.0));
  vec3 offset = vec3(vPhase * 3.1, vPhase * 1.7, vPhase * 4.3);
  vec3 coarse = texture(uNoise, vWorld * 0.11 + offset).rgb;
  vec4 fine = texture(uNoise, vWorld * 0.36 + offset);
  float wisp = fine.a * 0.60 + fine.b * 0.40;
  float billow = coarse.r * 0.34 + coarse.g * 0.26 + coarse.b * 0.40;
  billow = clamp(billow + (fine.r - 0.5) * 0.14 + (wisp - 0.5) * 0.10, 0.0, 1.0);
  float erosion = rho + (1.0 - billow) * 0.38 + (0.5 - fine.r) * 0.22 + (0.5 - wisp) * 0.14;
  float softEdge = smoothstep(0.94, 0.30, erosion);
  float angleFade = smoothstep(0.04, 0.38, facing);
  float alpha = softEdge * angleFade * clamp(vOpacity * 1.24, 0.0, 0.92);
  if (alpha < 0.015) discard;
  float sun = clamp(dot(normal, uSunDir) * 0.5 + 0.5, 0.0, 1.0);
  float top = clamp(vLocal.y * 0.5 + 0.5, 0.0, 1.0);
  float sky = top * 0.44 + 0.16;
  float direct = pow(sun, 1.5) * 0.40;
  float detail = coarse.b * 0.45 + fine.g * 0.33 + wisp * 0.22;
  float light = clamp(sky + direct + (billow - 0.5) * 0.72 + (detail - 0.5) * 0.38, 0.0, 1.0);
  float crease = smoothstep(0.76, 0.26, coarse.b + (1.0 - top) * 0.26);
  light *= 1.0 - crease * 0.32;
  vec3 shadowColor = uTint * vec3(0.58, 0.70, 0.81);
  vec3 midColor = uTint * vec3(0.88, 0.92, 0.96);
  vec3 litColor = mix(uTint * 1.06, vec3(1.0, 0.97, 0.90), sun * 0.30);
  vec3 color = mix(shadowColor, midColor, smoothstep(0.08, 0.52, light));
  color = mix(color, litColor, smoothstep(0.50, 0.90, light));
  float rim = pow(1.0 - facing, 2.2) * smoothstep(0.30, 0.88, sun);
  color += uTint * rim * (0.18 + (fine.r - 0.5) * 0.06);
  color *= 0.84 + 0.16 * clamp(vOpacity, 0.0, 1.0);
  color *= 0.34 + 0.66 * pow(clamp(uMood, 0.0, 1.0), 1.25);
  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`;

function buildCloudPuffs(definition, form, seed) {
  const [, , , width, height, , rotation, flip] = definition;
  const mirror = flip ? -1 : 1;
  const puffs = [];
  const addPuff = (x, y, z, radius, flatten, weight, index) => {
    const aspect = 0.84 + hash3(index, seed, 59) * 0.16;
    puffs.push({
      x: x * mirror, y, z,
      rx: radius,
      ry: radius * aspect * flatten,
      rz: radius * (0.86 + hash3(index, seed, 47) * 0.12),
      weight,
      phase: hash3(index, seed, 43),
      yaw: (hash3(index, seed, 53) - 0.5) * 1.2,
    });
  };
  for (let lobe = 0; lobe < form.length; lobe++) {
    const [cx, cy, rx, ry, weight] = form[lobe];
    const jitterX = (hash3(lobe, seed, 23) - 0.5) * 0.05 * width;
    const jitterY = (hash3(lobe, seed, 31) - 0.5) * 0.08 * height;
    const spread = (hash3(lobe, seed, 11) - 0.5) * 0.34 * width;
    const radius = rx * width * 0.68 * (0.94 + hash3(lobe, seed, 19) * 0.12);
    addPuff(
      (cx - 0.5) * width + jitterX,
      (cy - 0.44) * height * 1.7 + jitterY,
      spread,
      radius,
      0.86 + ry * 0.4,
      weight * 0.98,
      lobe,
    );
  }
  addPuff(
    (hash3(0, seed, 61) - 0.5) * 0.3 * width,
    -0.16 * height * 1.7,
    0.06 * width,
    0.26 * width * 0.68,
    0.92,
    0.74,
    8,
  );
  addPuff(
    (hash3(1, seed, 71) - 0.5) * 0.3 * width,
    -0.13 * height * 1.7,
    -0.06 * width,
    0.23 * width * 0.68,
    0.94,
    0.68,
    9,
  );
  return { puffs, yaw: rotation * 5 + (hash3(seed, 3, 7) - 0.5) * 0.6 };
}

export function createCloudBank(centerX, centerZ) {
  const group = new Group();
  group.name = 'Clouds beneath Asia';
  const tint = new Color('#fffef9');
  const noiseTex = makeCloudNoiseTexture();
  const uniforms = {
    uTint: { value: tint },
    uSunDir: { value: new Vector3(18, 34, 18).normalize() },
    uNoise: { value: noiseTex },
    uMood: { value: 1 },
    uProgress: { value: 0 },
    uOpacityScale: { value: 1 },
  };

  // Merge all 17 cloud banks into 1 single InstancedMesh draw call (Icosahedron detail=1: 4x fewer tris, 17x fewer calls).
  const bankBuilds = cloudPositions.map((definition, index) => {
    const [x, y, z, , , opacity, , , formIndex, drift] = definition;
    const { puffs, yaw } = buildCloudPuffs(definition, cloudForms[formIndex % cloudForms.length], index);
    return { x, y, z, opacity, drift, puffs, yaw };
  });
  const totalPuffs = bankBuilds.reduce((sum, b) => sum + b.puffs.length, 0);

  const geometry = new IcosahedronGeometry(1, 1);
  const material = new ShaderMaterial({
    vertexShader: cloudVertexShader,
    fragmentShader: cloudFragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new InstancedMesh(geometry, material, totalPuffs);
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;

  const opacityValues = new Float32Array(totalPuffs);
  const phaseValues = new Float32Array(totalPuffs);
  const bankMotionValues = new Float32Array(totalPuffs * 3);
  const bankMatrix = new Matrix4();
  const puffMatrix = new Matrix4();
  const finalMatrix = new Matrix4();
  const rotation = new Quaternion();
  const bankRot = new Quaternion();
  const axis = new Vector3(0, 1, 0);
  const localPos = new Vector3();
  const localScale = new Vector3();
  const unitScale = new Vector3(1, 1, 1);

  let cursor = 0;
  for (const bank of bankBuilds) {
    bankRot.setFromAxisAngle(axis, bank.yaw);
    bankMatrix.compose(localPos.set(centerX + bank.x, bank.y, centerZ + bank.z), bankRot, unitScale);
    for (const puff of bank.puffs) {
      rotation.setFromAxisAngle(axis, puff.yaw);
      puffMatrix.compose(localPos.set(puff.x, puff.y, puff.z), rotation, localScale.set(puff.rx, puff.ry, puff.rz));
      finalMatrix.multiplyMatrices(bankMatrix, puffMatrix);
      mesh.setMatrixAt(cursor, finalMatrix);
      opacityValues[cursor] = puff.weight * bank.opacity;
      phaseValues[cursor] = puff.phase;
      bankMotionValues[cursor * 3] = bank.drift;
      bankMotionValues[cursor * 3 + 1] = bank.z;
      bankMotionValues[cursor * 3 + 2] = 0;
      cursor++;
    }
  }
  geometry.setAttribute('aOpacity', new InstancedBufferAttribute(opacityValues, 1));
  geometry.setAttribute('aPhase', new InstancedBufferAttribute(phaseValues, 1));
  geometry.setAttribute('aBankMotion', new InstancedBufferAttribute(bankMotionValues, 3));
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);

  return {
    group,
    setProgress(progress) {
      uniforms.uProgress.value = progress;
    },
    setTint(colorHex, nextOpacityScale = 1, sunDirection = null) {
      tint.set(colorHex);
      if (sunDirection) uniforms.uSunDir.value.copy(sunDirection).normalize();
      uniforms.uOpacityScale.value = nextOpacityScale;
      uniforms.uMood.value = nextOpacityScale;
    },
    dispose() {
      group.remove(mesh);
      geometry.dispose();
      material.dispose();
      noiseTex.dispose();
    },
  };
}

function buildPropellerAudioGraph(ctx) {
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.0001;
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (panner) { masterGain.connect(panner); panner.connect(ctx.destination); }
  else { masterGain.connect(ctx.destination); }

  const chopGain = ctx.createGain();
  chopGain.gain.value = 0.68;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 215;
  engineFilter.Q.value = 2.0;

  const engineOsc1 = ctx.createOscillator();
  engineOsc1.type = 'sawtooth';
  engineOsc1.frequency.value = 54;
  const g1 = ctx.createGain();
  g1.gain.value = 0.34;
  engineOsc1.connect(g1);
  g1.connect(engineFilter);

  const engineOsc2 = ctx.createOscillator();
  engineOsc2.type = 'triangle';
  engineOsc2.frequency.value = 81;
  const g2 = ctx.createGain();
  g2.gain.value = 0.24;
  engineOsc2.connect(g2);
  g2.connect(engineFilter);
  engineFilter.connect(chopGain);

  const lfoOsc = ctx.createOscillator();
  lfoOsc.type = 'sine';
  lfoOsc.frequency.value = 19.2;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.28;
  lfoOsc.connect(lfoDepth);
  lfoDepth.connect(chopGain.gain);
  chopGain.connect(masterGain);

  const bufferSize = Math.floor(ctx.sampleRate * 1.5);
  const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const out = noiseBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufferSize; i++) {
    last = (last + 0.06 * (Math.random() * 2 - 1)) / 1.06;
    out[i] = last * 2.4;
  }
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noiseBuf;
  noiseSrc.loop = true;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 340;
  noiseFilter.Q.value = 1.1;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.14;
  noiseSrc.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(chopGain);

  engineOsc1.start();
  engineOsc2.start();
  lfoOsc.start();
  noiseSrc.start();
  return { masterGain, panner, engineOsc1, engineOsc2, engineFilter, noiseFilter };
}

export function createPropellerAudio() {
  let ctx = null;
  let nodes = null;
  let running = false;
  let desiredOn = false;
  let userMuted = false;

  function ensureGraph() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      nodes = buildPropellerAudioGraph(ctx);
      running = true;
      return true;
    } catch {
      ctx = null;
      nodes = null;
      return false;
    }
  }

  const applyGain = (targetVol, nowSec) => {
    if (!ctx || !nodes) return;
    nodes.masterGain.gain.setTargetAtTime(MathUtils.clamp(targetVol, 0.0001, 0.14), nowSec, 0.14);
  };

  return {
    async enable(explicit = false) {
      if (explicit) userMuted = false;
      if (userMuted || !ensureGraph()) return false;
      if (ctx.state === 'suspended') {
        try { await ctx.resume(); } catch { return false; }
      }
      desiredOn = true;
      applyGain(0.08, ctx.currentTime);
      return true;
    },
    disable(explicit = false) {
      if (explicit) userMuted = true;
      desiredOn = false;
      if (ctx && nodes) applyGain(0.0001, ctx.currentTime);
    },
    isActive: () => desiredOn && running && ctx?.state === 'running',
    isUserMuted: () => userMuted,
    updateSpatial({ pan = 0, proximity = 0.65, visibleFactor = 1 }) {
      if (!ctx || !nodes || !running) return;
      const now = ctx.currentTime;
      if (!desiredOn || visibleFactor <= 0.02 || ctx.state !== 'running') {
        nodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
        return;
      }
      nodes.masterGain.gain.setTargetAtTime((0.042 + proximity * 0.068) * visibleFactor, now, 0.09);
      if (nodes.panner) nodes.panner.pan.setTargetAtTime(MathUtils.clamp(pan, -0.82, 0.82), now, 0.08);
      const pitchShift = 0.94 + proximity * 0.14;
      nodes.engineOsc1.frequency.setTargetAtTime(54 * pitchShift, now, 0.12);
      nodes.engineOsc2.frequency.setTargetAtTime(81 * pitchShift, now, 0.12);
      nodes.engineFilter.frequency.setTargetAtTime(175 + proximity * 115, now, 0.12);
      nodes.noiseFilter.frequency.setTargetAtTime(280 + proximity * 160, now, 0.12);
    },
    dispose() {
      desiredOn = false;
      running = false;
      if (ctx) { ctx.close().catch(() => {}); ctx = null; nodes = null; }
    },
  };
}

function mergePlaneBuckets(parent, buckets, trackGeo) {
  const mat4 = new Matrix4(), euler = new Euler(), quat = new Quaternion();
  const posV = new Vector3(), sclV = new Vector3();
  for (const [mat, parts] of buckets) {
    const positions = [], normals = [], indices = [];
    let offset = 0;
    for (const { geo, pos, rx = 0, ry = 0, rz = 0, scale = [1, 1, 1] } of parts) {
      euler.set(rx, ry, rz);
      quat.setFromEuler(euler);
      mat4.compose(posV.set(pos[0], pos[1], pos[2]), quat, sclV.set(scale[0], scale[1], scale[2]));
      const clone = geo.clone();
      clone.applyMatrix4(mat4);
      if (!clone.attributes.normal) clone.computeVertexNormals();
      const pAttr = clone.attributes.position, nAttr = clone.attributes.normal;
      for (let i = 0; i < pAttr.count; i++) {
        positions.push(pAttr.getX(i), pAttr.getY(i), pAttr.getZ(i));
        normals.push(nAttr.getX(i), nAttr.getY(i), nAttr.getZ(i));
      }
      if (clone.index) { for (let i = 0; i < clone.index.count; i++) indices.push(offset + clone.index.getX(i)); }
      else { for (let i = 0; i < pAttr.count; i++) indices.push(offset + i); }
      offset += pAttr.count;
      clone.dispose();
    }
    const merged = trackGeo(new BufferGeometry());
    merged.setAttribute('position', new Float32BufferAttribute(positions, 3));
    merged.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    merged.setIndex(indices);
    parent.add(new Mesh(merged, mat));
  }
}

function createPlanePartCollector() {
  const buckets = new Map();
  const rawGeos = new Set();
  const add = (geo, mat, pos, opts = {}) => {
    rawGeos.add(geo);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push({ geo, pos, ...opts });
  };
  const flush = (parent, trackGeo) => {
    mergePlaneBuckets(parent, buckets, trackGeo);
    for (const g of rawGeos) g.dispose();
  };
  return { add, flush };
}

function buildPlaneFuselageAndProp(plane, mats, trackGeo, body) {
  const { redMat, redDeepMat, creamMat, brassMat, glassMat, darkMetalMat, propBlurMat } = mats;
  body.add(new BoxGeometry(0.33, 0.31, 0.74), redMat, [0, 0.02, 0.06]);
  body.add(new CylinderGeometry(0.165, 0.165, 0.74, 16), redMat, [0, 0.145, 0.06], { rx: Math.PI / 2, scale: [1, 1, 0.58] });
  body.add(new CylinderGeometry(0.066, 0.162, 0.94, 14), redMat, [0, 0.02, -0.75], { rx: -Math.PI / 2, scale: [0.95, 1, 1.06] });
  body.add(new CylinderGeometry(0.128, 0.168, 0.42, 16), redDeepMat, [0, 0.005, 0.61], { rx: Math.PI / 2 });
  body.add(new CylinderGeometry(0.169, 0.169, 0.055, 16), creamMat, [0, 0.005, 0.43], { rx: Math.PI / 2 });
  body.add(new CylinderGeometry(0.12, 0.128, 0.06, 16), darkMetalMat, [0, 0.005, 0.82], { rx: Math.PI / 2 });
  const exhaustGeo = new CylinderGeometry(0.019, 0.019, 0.17, 8);
  for (const side of [-1, 1]) body.add(exhaustGeo, darkMetalMat, [side * 0.155, -0.075, 0.57], { rx: Math.PI / 2 - 0.18, rz: side * 0.45 });
  body.add(new BoxGeometry(0.345, 0.048, 0.76), creamMat, [0, -0.032, 0.05]);
  body.add(new CylinderGeometry(0.074, 0.168, 0.88, 12), creamMat, [0, -0.02, -0.72], { rx: -Math.PI / 2, scale: [1.01, 1, 0.25] });
  body.add(new BoxGeometry(0.29, 0.155, 0.18), glassMat, [0, 0.132, 0.39], { rx: -0.52 });
  const windowGeo = new BoxGeometry(0.346, 0.112, 0.148);
  for (const zPos of [0.22, 0.03, -0.15]) body.add(windowGeo, glassMat, [0, 0.078, zPos]);

  const propHub = new Group();
  propHub.position.set(0, 0.005, 0.87);
  const prop = createPlanePartCollector();
  prop.add(new ConeGeometry(0.07, 0.19, 16), brassMat, [0, 0, 0.065], { rx: Math.PI / 2 });
  const bladeGeo = new BoxGeometry(0.056, 0.38, 0.017);
  const bladeTipGeo = new BoxGeometry(0.052, 0.08, 0.019);
  for (let b = 0; b < 3; b++) {
    const a = (b * Math.PI * 2) / 3;
    const sa = -Math.sin(a), ca = Math.cos(a);
    prop.add(bladeGeo, darkMetalMat, [sa * 0.21, ca * 0.21, 0], { ry: 0.24, rz: a });
    prop.add(bladeTipGeo, brassMat, [sa * 0.39, ca * 0.39, 0], { ry: 0.24, rz: a });
  }
  prop.flush(propHub, trackGeo);
  const propDisc = new Mesh(trackGeo(new CircleGeometry(0.43, 24)), propBlurMat);
  propDisc.position.z = 0.01;
  propHub.add(propDisc);
  plane.add(propHub);
  return propHub;
}

function buildPlaneWingsAndGear(mats, body) {
  const { redMat, redDeepMat, creamMat, brassMat, darkMetalMat, tireMat, portLightMat, starboardLightMat } = mats;
  body.add(new BoxGeometry(2.44, 0.06, 0.45), redMat, [0, 0.23, 0.1]);
  body.add(new BoxGeometry(2.42, 0.063, 0.085), redDeepMat, [0, 0.231, -0.09]);
  const wingBandGeo = new BoxGeometry(0.14, 0.065, 0.455);
  const wingTipGeo = new CapsuleGeometry(0.038, 0.37, 6, 10);
  const navLightGeo = new SphereGeometry(0.034, 10, 8);
  const strutGeo = new CylinderGeometry(0.017, 0.017, 0.7, 8);
  for (const side of [-1, 1]) {
    body.add(wingBandGeo, creamMat, [side * 0.78, 0.232, 0.1]);
    body.add(wingTipGeo, creamMat, [side * 1.23, 0.23, 0.1], { rx: Math.PI / 2 });
    body.add(navLightGeo, side < 0 ? portLightMat : starboardLightMat, [side * 1.27, 0.234, 0.2]);
    body.add(strutGeo, darkMetalMat, [side * 0.44, 0.052, 0.12], { rz: side * -1.04 });
    body.add(strutGeo, darkMetalMat, [side * 0.42, 0.052, -0.02], { rz: side * -1.04, scale: [0.78, 0.94, 0.78] });
  }

  body.add(new BoxGeometry(0.046, 0.46, 0.35), redMat, [0, 0.245, -1.05], { rx: -0.24 });
  body.add(new BoxGeometry(0.052, 0.11, 0.31), creamMat, [0, 0.38, -1.09], { rx: -0.24 });
  body.add(new BoxGeometry(0.86, 0.038, 0.24), redMat, [0, 0.075, -1.07]);
  body.add(new BoxGeometry(0.84, 0.04, 0.055), creamMat, [0, 0.075, -1.17]);

  const gearLegGeo = new CylinderGeometry(0.019, 0.019, 0.37, 8);
  const tireGeo = new CylinderGeometry(0.096, 0.096, 0.072, 16);
  const hubGeo = new CylinderGeometry(0.045, 0.045, 0.078, 12);
  for (const side of [-1, 1]) {
    body.add(gearLegGeo, darkMetalMat, [side * 0.2, -0.185, 0.24], { rz: side * 0.48 });
    body.add(tireGeo, tireMat, [side * 0.31, -0.32, 0.26], { rz: Math.PI / 2 });
    body.add(hubGeo, brassMat, [side * 0.31, -0.32, 0.26], { rz: Math.PI / 2 });
  }
  body.add(new CylinderGeometry(0.04, 0.04, 0.034, 12), tireMat, [0, -0.075, -1.16], { rz: Math.PI / 2 });
}

function createPlaneMaterials(trackMat) {
  return {
    redMat: trackMat(new MeshStandardMaterial({ color: '#c4312b', roughness: 0.3, metalness: 0.12 })),
    redDeepMat: trackMat(new MeshStandardMaterial({ color: '#8f1f1b', roughness: 0.36, metalness: 0.16 })),
    creamMat: trackMat(new MeshStandardMaterial({ color: '#fbf5e6', roughness: 0.34, metalness: 0.06 })),
    brassMat: trackMat(new MeshStandardMaterial({ color: '#e2a342', roughness: 0.24, metalness: 0.55 })),
    glassMat: trackMat(new MeshStandardMaterial({ color: '#16282a', roughness: 0.12, metalness: 0.5 })),
    darkMetalMat: trackMat(new MeshStandardMaterial({ color: '#1b2220', roughness: 0.44, metalness: 0.42 })),
    tireMat: trackMat(new MeshStandardMaterial({ color: '#191d1c', roughness: 0.88, metalness: 0.04 })),
    propBlurMat: trackMat(new MeshBasicMaterial({ color: '#fffdf7', transparent: true, opacity: 0.24, side: DoubleSide, depthWrite: false })),
    portLightMat: trackMat(new MeshBasicMaterial({ color: '#ff4e3e' })),
    starboardLightMat: trackMat(new MeshBasicMaterial({ color: '#39d17f' })),
  };
}

function applyExpeditionPlanePose(plane, propHub, mats, s, dt) {
  s.crossVec.crossVectors(s.tangent, s.nextTangent);
  const targetBank = MathUtils.clamp(s.crossVec.y * 12.5, -0.58, 0.58);
  const bankLerp = dt > 0 ? 1 - Math.exp(-dt * 4.6) : 1;
  s.currentBank = MathUtils.lerp(s.currentBank, targetBank, bankLerp);
  plane.position.set(s.pos.x, s.pos.y + Math.sin(s.elapsed * 2.15) * 0.14, s.pos.z);
  s.lookTarget.copy(plane.position).add(s.tangent);
  s.rotMat.lookAt(s.lookTarget, plane.position, s.upVec);
  s.targetQuat.setFromRotationMatrix(s.rotMat);
  s.rollQuat.setFromAxisAngle(s.zAxis, -s.currentBank);
  plane.quaternion.copy(s.targetQuat).multiply(s.rollQuat);
  propHub.rotation.z = s.propAngle;
  const beacon = Math.sin(s.elapsed * 6.4) > 0.65 ? 1 : 0.48;
  mats.portLightMat.color.setRGB(beacon, 0.31 * beacon, 0.24 * beacon);
  mats.starboardLightMat.color.setRGB(0.22 * beacon, 0.82 * beacon, 0.5 * beacon);
}

export function createExpeditionPlane(centerX, centerZ) {
  const group = new Group();
  group.name = 'Sapa Asia Red Propeller Plane';
  const geometries = [], materials = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };
  const mats = createPlaneMaterials(trackMat);
  const plane = new Group();
  plane.scale.setScalar(0.84);
  const body = createPlanePartCollector();
  const propHub = buildPlaneFuselageAndProp(plane, mats, trackGeo, body);
  buildPlaneWingsAndGear(mats, body);
  body.flush(plane, trackGeo);
  group.add(plane);

  const flight = createFreeRoamFlight(centerX, centerZ);
  const wingTrails = createPlaneWingtipTrails(group, trackGeo, trackMat);
  const smoke = createPlaneSmokeSystem(group, trackMat);
  const s = {
    pos: new Vector3(), tangent: new Vector3(), nextTangent: new Vector3(), backDir: new Vector3(),
    upVec: new Vector3(0, 1, 0), crossVec: new Vector3(), rotMat: new Matrix4(), lookTarget: new Vector3(),
    targetQuat: new Quaternion(), rollQuat: new Quaternion(), zAxis: new Vector3(0, 0, 1),
    elapsed: 0, propAngle: 0, currentBank: 0,
  };
  flight.sample(s.pos, s.tangent, s.nextTangent);
  applyExpeditionPlanePose(plane, propHub, mats, s, 0);
  s.backDir.copy(s.tangent).negate();
  wingTrails.resetToPlane(plane, s.backDir);
  smoke.seedBehind(plane.position, s.tangent);

  return {
    group,
    getPosition: target => target.copy(plane.position),
    setPhase(u) {
      flight.sampleDeterministic(u, s.pos, s.tangent, s.nextTangent);
      applyExpeditionPlanePose(plane, propHub, mats, s, 0);
      s.backDir.copy(s.tangent).negate();
      wingTrails.resetToPlane(plane, s.backDir);
    },
    update(dt) {
      s.elapsed += dt;
      s.propAngle = (s.propAngle + dt * 38) % (Math.PI * 2);
      flight.step(dt);
      flight.sample(s.pos, s.tangent, s.nextTangent);
      applyExpeditionPlanePose(plane, propHub, mats, s, dt);
      wingTrails.update(dt, plane);
      smoke.update(dt, plane.position, s.tangent);
    },
    dispose() {
      wingTrails.dispose(); smoke.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
