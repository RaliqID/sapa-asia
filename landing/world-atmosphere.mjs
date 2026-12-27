import {
  BoxGeometry, CapsuleGeometry, CircleGeometry, Color, ConeGeometry,
  CylinderGeometry, DataTexture, DoubleSide, Group, LinearFilter, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, Sprite, SpriteMaterial,
  SRGBColorSpace, Vector3,
} from './vendor/three.module.js';
import { createFreeRoamFlight, createPlaneSmokeSystem, createPlaneWingtipTrails } from './world-plane-flight.mjs';

const cloudForms = [
  [[0.18, 0.37, 0.15, 0.20], [0.29, 0.48, 0.19, 0.30], [0.44, 0.56, 0.18, 0.36],
    [0.57, 0.49, 0.18, 0.28], [0.70, 0.51, 0.15, 0.29], [0.81, 0.37, 0.16, 0.21]],
  [[0.18, 0.50, 0.13, 0.29], [0.32, 0.39, 0.20, 0.24], [0.45, 0.54, 0.17, 0.34],
    [0.58, 0.62, 0.17, 0.33], [0.73, 0.48, 0.17, 0.28], [0.83, 0.37, 0.14, 0.21]],
  [[0.16, 0.42, 0.15, 0.22], [0.31, 0.53, 0.18, 0.31], [0.48, 0.60, 0.20, 0.35],
    [0.64, 0.52, 0.17, 0.30], [0.78, 0.44, 0.16, 0.23]],
  [[0.15, 0.35, 0.16, 0.14], [0.32, 0.43, 0.20, 0.21], [0.47, 0.49, 0.19, 0.29],
    [0.66, 0.46, 0.20, 0.21], [0.83, 0.35, 0.14, 0.14]],
];

const positions = [
  [-21, -5.2, -14, 19, 5.4, 0.70], [-4, -4.8, -16, 18, 5.0, 0.66], [14, -4.6, -14, 19, 4.9, 0.72],
  [-17, -3.7, -6, 16, 5.0, 0.82], [-2, -3.4, -7, 17, 4.8, 0.78], [13, -3.3, -5, 16, 5.1, 0.76],
  [-14, -2.9, 1, 15, 4.6, 0.84], [-3, -2.7, 2, 16, 4.7, 0.82], [9, -2.8, 1, 15, 4.5, 0.80],
  [18, -3.1, 4, 13, 4.4, 0.76], [-11, -3.3, 6, 16, 4.8, 0.86], [0, -3.6, 7, 18, 4.9, 0.84],
  [11, -4.1, 8, 16, 4.8, 0.82], [-17, -4.9, 11, 17, 5.4, 0.78], [-6, -5.4, 12, 16, 4.7, 0.76],
  [5, -5.1, 13, 17, 4.9, 0.78], [15, -5.5, 13, 16, 5.0, 0.74], [-12, -6.4, 16, 15, 4.6, 0.68],
  [2, -6.5, 17, 16, 4.6, 0.66], [-22, -4.0, 4, 15, 4.8, 0.74],
];

function hash(x, y, seed) {
  let n = Math.imul(x + seed * 131, 374761393) + Math.imul(y + seed * 79, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noise(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = MathUtils.smoothstep(x - ix, 0, 1), fy = MathUtils.smoothstep(y - iy, 0, 1);
  return MathUtils.lerp(
    MathUtils.lerp(hash(ix, iy, seed), hash(ix + 1, iy, seed), fx),
    MathUtils.lerp(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), fx),
    fy,
  );
}

function cloudDensity(x, y, form) {
  let field = -1;
  for (const [cx, cy, rx, ry] of form) {
    field = Math.max(field, 1 - Math.hypot((x - cx) / rx, (y - cy) / ry));
  }
  return field;
}

function makeCloudTexture(form, seed) {
  const width = 256, height = 128;
  const bytes = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = column / (width - 1), y = row / (height - 1);
      const low = noise(x * 12.5, y * 5.5, seed) - 0.5;
      const high = noise(x * 32, y * 16, seed + 2) - 0.5;
      const density = cloudDensity(x + low * 0.021, y + high * 0.07, form) + low * 0.25 + high * 0.12;
      const frame = MathUtils.smoothstep(Math.min(x, 1 - x, y, 1 - y), 0.015, 0.10);
      const alpha = MathUtils.smoothstep(density, -0.10, 0.40) * frame;
      const light = MathUtils.clamp(0.14 + y * 1.08 - x * 0.12 + low * 0.28 + high * 0.19 + density * 0.31, 0, 1);
      const offset = (row * width + column) * 4;
      bytes[offset] = MathUtils.lerp(153, 255, light);
      bytes[offset + 1] = MathUtils.lerp(173, 254, light);
      bytes[offset + 2] = MathUtils.lerp(178, 251, light);
      bytes[offset + 3] = alpha * 255;
    }
  }
  const texture = new DataTexture(bytes, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createCloudBank(centerX, centerZ) {
  const group = new Group();
  group.name = 'Clouds beneath Asia';
  const tint = new Color('#fffef9');
  const textures = cloudForms.map((form, index) => makeCloudTexture(form, index + 4));
  const clouds = positions.map(([x, y, z, width, height, opacity], index) => {
    const material = new SpriteMaterial({
      map: textures[index % textures.length],
      color: tint,
      opacity,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const sprite = new Sprite(material);
    sprite.position.set(centerX + x, y, centerZ + z);
    sprite.scale.set(width, height, 1);
    group.add(sprite);
    return { sprite, initialX: sprite.position.x, y, z, opacity, drift: (index % 4 + 1) * 0.26 };
  });

  let opacityScale = 1;
  let lastProgress = 0;

  function applyClouds(progress) {
    lastProgress = progress;
    const dim = 1 - MathUtils.smoothstep(progress, 0.76, 1) * 0.26;
    const panorama = 1 - MathUtils.smoothstep(progress, 0.08, 0.35);
    for (const { sprite, initialX, y, z, opacity, drift } of clouds) {
      const foreground = MathUtils.smoothstep(z, 0, 17);
      sprite.position.x = initialX + progress * drift;
      sprite.position.y = y - panorama * (0.42 + foreground * 0.9);
      sprite.material.opacity = opacity * dim * (1 - panorama * (0.12 + foreground * 0.16)) * opacityScale;
    }
  }

  return {
    group,
    setProgress(progress) {
      applyClouds(progress);
    },
    setTint(colorHex, nextOpacityScale = 1) {
      tint.set(colorHex);
      opacityScale = nextOpacityScale;
      applyClouds(lastProgress);
    },
    dispose() {
      for (const { sprite } of clouds) sprite.material.dispose();
      for (const texture of textures) texture.dispose();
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

function buildPlaneFuselageAndProp(plane, mats, trackGeo) {
  const { redMat, redDeepMat, creamMat, brassMat, glassMat, darkMetalMat, propBlurMat } = mats;
  const addMesh = (geo, mat, [x, y, z], opts = {}) => {
    const mesh = new Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.rz) mesh.rotation.z = opts.rz;
    if (opts.scale) mesh.scale.set(...opts.scale);
    if (opts.cast) mesh.castShadow = true;
    plane.add(mesh);
    return mesh;
  };

  addMesh(trackGeo(new BoxGeometry(0.33, 0.31, 0.74)), redMat, [0, 0.02, 0.06], { cast: true });
  addMesh(trackGeo(new CylinderGeometry(0.165, 0.165, 0.74, 16)), redMat, [0, 0.145, 0.06], { rx: Math.PI / 2, scale: [1, 1, 0.58] });
  addMesh(trackGeo(new CylinderGeometry(0.066, 0.162, 0.94, 14)), redMat, [0, 0.02, -0.75], { rx: -Math.PI / 2, scale: [0.95, 1, 1.06], cast: true });
  addMesh(trackGeo(new CylinderGeometry(0.128, 0.168, 0.42, 16)), redDeepMat, [0, 0.005, 0.61], { rx: Math.PI / 2, cast: true });
  addMesh(trackGeo(new CylinderGeometry(0.169, 0.169, 0.055, 16)), creamMat, [0, 0.005, 0.43], { rx: Math.PI / 2 });
  addMesh(trackGeo(new CylinderGeometry(0.12, 0.128, 0.06, 16)), darkMetalMat, [0, 0.005, 0.82], { rx: Math.PI / 2 });
  const exhaustGeo = trackGeo(new CylinderGeometry(0.019, 0.019, 0.17, 8));
  for (const side of [-1, 1]) addMesh(exhaustGeo, darkMetalMat, [side * 0.155, -0.075, 0.57], { rx: Math.PI / 2 - 0.18, rz: side * 0.45 });
  addMesh(trackGeo(new BoxGeometry(0.345, 0.048, 0.76)), creamMat, [0, -0.032, 0.05]);
  addMesh(trackGeo(new CylinderGeometry(0.074, 0.168, 0.88, 12)), creamMat, [0, -0.02, -0.72], { rx: -Math.PI / 2, scale: [1.01, 1, 0.25] });
  addMesh(trackGeo(new BoxGeometry(0.29, 0.155, 0.18)), glassMat, [0, 0.132, 0.39], { rx: -0.52 });
  const windowGeo = trackGeo(new BoxGeometry(0.346, 0.112, 0.148));
  for (const zPos of [0.22, 0.03, -0.15]) addMesh(windowGeo, glassMat, [0, 0.078, zPos]);

  const propHub = new Group();
  propHub.position.set(0, 0.005, 0.87);
  const spinner = new Mesh(trackGeo(new ConeGeometry(0.07, 0.19, 16)), brassMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.065;
  propHub.add(spinner);
  const bladeGeo = trackGeo(new BoxGeometry(0.056, 0.38, 0.017));
  const bladeTipGeo = trackGeo(new BoxGeometry(0.052, 0.08, 0.019));
  for (let b = 0; b < 3; b++) {
    const pivot = new Group();
    pivot.rotation.z = (b * Math.PI * 2) / 3;
    const blade = new Mesh(bladeGeo, darkMetalMat);
    blade.position.y = 0.21;
    blade.rotation.y = 0.24;
    const tip = new Mesh(bladeTipGeo, brassMat);
    tip.position.y = 0.39;
    tip.rotation.y = 0.24;
    pivot.add(blade, tip);
    propHub.add(pivot);
  }
  const propDisc = new Mesh(trackGeo(new CircleGeometry(0.43, 24)), propBlurMat);
  propDisc.position.z = 0.01;
  propHub.add(propDisc);
  plane.add(propHub);
  return propHub;
}

function buildPlaneWingsAndGear(plane, mats, trackGeo) {
  const { redMat, redDeepMat, creamMat, brassMat, darkMetalMat, tireMat, portLightMat, starboardLightMat } = mats;
  const addMesh = (geo, mat, [x, y, z], opts = {}) => {
    const mesh = new Mesh(geo, mat);
    mesh.position.set(x, y, z);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.rz) mesh.rotation.z = opts.rz;
    if (opts.scale) mesh.scale.set(...opts.scale);
    if (opts.cast) mesh.castShadow = true;
    plane.add(mesh);
  };

  addMesh(trackGeo(new BoxGeometry(2.44, 0.06, 0.45)), redMat, [0, 0.23, 0.1], { cast: true });
  addMesh(trackGeo(new BoxGeometry(2.42, 0.063, 0.085)), redDeepMat, [0, 0.231, -0.09]);
  const wingBandGeo = trackGeo(new BoxGeometry(0.14, 0.065, 0.455));
  const wingTipGeo = trackGeo(new CapsuleGeometry(0.038, 0.37, 6, 10));
  const navLightGeo = trackGeo(new SphereGeometry(0.034, 10, 8));
  const strutGeo = trackGeo(new CylinderGeometry(0.017, 0.017, 0.7, 8));
  for (const side of [-1, 1]) {
    addMesh(wingBandGeo, creamMat, [side * 0.78, 0.232, 0.1]);
    addMesh(wingTipGeo, creamMat, [side * 1.23, 0.23, 0.1], { rx: Math.PI / 2 });
    addMesh(navLightGeo, side < 0 ? portLightMat : starboardLightMat, [side * 1.27, 0.234, 0.2]);
    addMesh(strutGeo, darkMetalMat, [side * 0.44, 0.052, 0.12], { rz: side * -1.04 });
    addMesh(strutGeo, darkMetalMat, [side * 0.42, 0.052, -0.02], { rz: side * -1.04, scale: [0.78, 0.94, 0.78] });
  }

  addMesh(trackGeo(new BoxGeometry(0.046, 0.46, 0.35)), redMat, [0, 0.245, -1.05], { rx: -0.24, cast: true });
  addMesh(trackGeo(new BoxGeometry(0.052, 0.11, 0.31)), creamMat, [0, 0.38, -1.09], { rx: -0.24 });
  addMesh(trackGeo(new BoxGeometry(0.86, 0.038, 0.24)), redMat, [0, 0.075, -1.07], { cast: true });
  addMesh(trackGeo(new BoxGeometry(0.84, 0.04, 0.055)), creamMat, [0, 0.075, -1.17]);

  const gearLegGeo = trackGeo(new CylinderGeometry(0.019, 0.019, 0.37, 8));
  const tireGeo = trackGeo(new CylinderGeometry(0.096, 0.096, 0.072, 16));
  const hubGeo = trackGeo(new CylinderGeometry(0.045, 0.045, 0.078, 12));
  for (const side of [-1, 1]) {
    addMesh(gearLegGeo, darkMetalMat, [side * 0.2, -0.185, 0.24], { rz: side * 0.48 });
    addMesh(tireGeo, tireMat, [side * 0.31, -0.32, 0.26], { rz: Math.PI / 2 });
    addMesh(hubGeo, brassMat, [side * 0.31, -0.32, 0.26], { rz: Math.PI / 2 });
  }
  addMesh(trackGeo(new CylinderGeometry(0.04, 0.04, 0.034, 12)), tireMat, [0, -0.075, -1.16], { rz: Math.PI / 2 });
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
  const propHub = buildPlaneFuselageAndProp(plane, mats, trackGeo);
  buildPlaneWingsAndGear(plane, mats, trackGeo);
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
