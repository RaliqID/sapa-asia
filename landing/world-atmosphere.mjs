import {
  BoxGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry,
  CylinderGeometry, DataTexture, DoubleSide, Group, LinearFilter, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, Sprite, SpriteMaterial,
  SRGBColorSpace, Vector3,
} from './vendor/three.module.js';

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

export function createPropellerAudio() {
  let ctx = null;
  let masterGain = null;
  let panner = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineFilter = null;
  let noiseFilter = null;
  let lfoOsc = null;
  let running = false;
  let desiredOn = false;
  let userMuted = false;

  function ensureGraph() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (panner) {
        masterGain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        masterGain.connect(ctx.destination);
      }

      // Layer 1: Warm vintage piston engine oscillators (low fundamental + 5th harmonic)
      const chopGain = ctx.createGain();
      chopGain.gain.value = 0.68;

      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 215;
      engineFilter.Q.value = 2.0;

      engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 54;
      const g1 = ctx.createGain();
      g1.gain.value = 0.34;
      engineOsc1.connect(g1);
      g1.connect(engineFilter);

      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'triangle';
      engineOsc2.frequency.value = 81;
      const g2 = ctx.createGain();
      g2.gain.value = 0.24;
      engineOsc2.connect(g2);
      g2.connect(engineFilter);

      engineFilter.connect(chopGain);

      // Layer 2: 3-blade propeller rhythmic amplitude modulation (~19 Hz chop)
      lfoOsc = ctx.createOscillator();
      lfoOsc.type = 'sine';
      lfoOsc.frequency.value = 19.2;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.28;
      lfoOsc.connect(lfoDepth);
      lfoDepth.connect(chopGain.gain);

      chopGain.connect(masterGain);

      // Layer 3: Soft propwash airflow noise
      const bufferSize = Math.floor(ctx.sampleRate * 1.5);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.06 * white) / 1.06;
        out[i] = last * 2.4;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      noiseFilter = ctx.createBiquadFilter();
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
      running = true;
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function applyGain(targetVol, nowSec) {
    if (!ctx || !masterGain) return;
    const clamped = MathUtils.clamp(targetVol, 0.0001, 0.14);
    masterGain.gain.setTargetAtTime(clamped, nowSec, 0.14);
  }

  return {
    async enable(explicit = false) {
      if (explicit) userMuted = false;
      if (userMuted) return false;
      if (!ensureGraph()) return false;
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          return false;
        }
      }
      desiredOn = true;
      applyGain(0.08, ctx.currentTime);
      return true;
    },
    disable(explicit = false) {
      if (explicit) userMuted = true;
      desiredOn = false;
      if (ctx && masterGain) {
        applyGain(0.0001, ctx.currentTime);
      }
    },
    isActive() {
      return desiredOn && running && ctx?.state === 'running';
    },
    isUserMuted() {
      return userMuted;
    },
    updateSpatial({ pan = 0, proximity = 0.65, visibleFactor = 1 }) {
      if (!ctx || !masterGain || !running) return;
      const now = ctx.currentTime;
      if (!desiredOn || visibleFactor <= 0.02 || ctx.state !== 'running') {
        masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
        return;
      }
      const vol = (0.042 + proximity * 0.068) * visibleFactor;
      masterGain.gain.setTargetAtTime(vol, now, 0.09);
      if (panner) {
        panner.pan.setTargetAtTime(MathUtils.clamp(pan, -0.82, 0.82), now, 0.08);
      }
      // Subtle Doppler pitch & filter shift as plane swoops closer
      const pitchShift = 0.94 + proximity * 0.14;
      engineOsc1.frequency.setTargetAtTime(54 * pitchShift, now, 0.12);
      engineOsc2.frequency.setTargetAtTime(81 * pitchShift, now, 0.12);
      engineFilter.frequency.setTargetAtTime(175 + proximity * 115, now, 0.12);
      noiseFilter.frequency.setTargetAtTime(280 + proximity * 160, now, 0.12);
    },
    dispose() {
      desiredOn = false;
      running = false;
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}

function makeSmokePuffTexture() {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  const lobes = [
    [0.5, 0.5, 0.34, 1.0],
    [0.37, 0.46, 0.24, 0.78],
    [0.63, 0.47, 0.24, 0.76],
    [0.48, 0.36, 0.23, 0.74],
    [0.53, 0.62, 0.23, 0.72],
  ];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = col / (size - 1);
      const y = row / (size - 1);
      let d = 0;
      for (const [cx, cy, r, w] of lobes) {
        const dist = Math.hypot(x - cx, y - cy) / r;
        if (dist < 1) d = Math.max(d, (1 - dist * dist) * w);
      }
      const alpha = MathUtils.smoothstep(d, 0.04, 0.85);
      const shade = MathUtils.lerp(0.88, 1.0, MathUtils.clamp(y * 0.6 + d * 0.5, 0, 1));
      const idx = (row * size + col) * 4;
      bytes[idx] = Math.round(255 * shade);
      bytes[idx + 1] = Math.round(252 * shade);
      bytes[idx + 2] = Math.round(244 * shade);
      bytes[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createExpeditionPlane(centerX, centerZ) {
  const group = new Group();
  group.name = 'Sapa Asia Red Propeller Plane';

  const geometries = [];
  const materials = [];
  const trackGeo = (g) => { geometries.push(g); return g; };
  const trackMat = (m) => { materials.push(m); return m; };

  // Classic Expedition Crimson Red livery with vintage cream stripes & brass accents
  const redMat = trackMat(new MeshStandardMaterial({ color: '#c4312b', roughness: 0.3, metalness: 0.12 }));
  const redDeepMat = trackMat(new MeshStandardMaterial({ color: '#8f1f1b', roughness: 0.36, metalness: 0.16 }));
  const creamMat = trackMat(new MeshStandardMaterial({ color: '#fbf5e6', roughness: 0.34, metalness: 0.06 }));
  const brassMat = trackMat(new MeshStandardMaterial({ color: '#e2a342', roughness: 0.24, metalness: 0.55 }));
  const glassMat = trackMat(new MeshStandardMaterial({ color: '#16282a', roughness: 0.12, metalness: 0.5 }));
  const darkMetalMat = trackMat(new MeshStandardMaterial({ color: '#1b2220', roughness: 0.44, metalness: 0.42 }));
  const tireMat = trackMat(new MeshStandardMaterial({ color: '#191d1c', roughness: 0.88, metalness: 0.04 }));
  const propBlurMat = trackMat(new MeshBasicMaterial({
    color: '#fffdf7', transparent: true, opacity: 0.24, side: DoubleSide, depthWrite: false,
  }));
  const portLightMat = trackMat(new MeshBasicMaterial({ color: '#ff4e3e' }));
  const starboardLightMat = trackMat(new MeshBasicMaterial({ color: '#39d17f' }));

  const plane = new Group();
  plane.scale.setScalar(0.81);

  // 1. Main Cabin Fuselage (rich crimson red + vintage cream stripe)
  const cabinBody = new Mesh(trackGeo(new BoxGeometry(0.33, 0.31, 0.74)), redMat);
  cabinBody.position.set(0, 0.02, 0.06);
  cabinBody.castShadow = true;
  plane.add(cabinBody);

  const cabinRoof = new Mesh(trackGeo(new CylinderGeometry(0.165, 0.165, 0.74, 16)), redMat);
  cabinRoof.rotation.x = Math.PI / 2;
  cabinRoof.scale.set(1, 1, 0.58);
  cabinRoof.position.set(0, 0.145, 0.06);
  plane.add(cabinRoof);

  const rearBoom = new Mesh(trackGeo(new CylinderGeometry(0.066, 0.162, 0.94, 14)), redMat);
  rearBoom.rotation.x = -Math.PI / 2;
  rearBoom.scale.set(0.95, 1, 1.06);
  rearBoom.position.set(0, 0.02, -0.75);
  rearBoom.castShadow = true;
  plane.add(rearBoom);

  // Deep crimson forward engine cowling + dark radial intake grille
  const cowling = new Mesh(trackGeo(new CylinderGeometry(0.128, 0.168, 0.42, 16)), redDeepMat);
  cowling.rotation.x = Math.PI / 2;
  cowling.position.set(0, 0.005, 0.61);
  cowling.castShadow = true;
  plane.add(cowling);

  const cowlingRing = new Mesh(trackGeo(new CylinderGeometry(0.169, 0.169, 0.055, 16)), creamMat);
  cowlingRing.rotation.x = Math.PI / 2;
  cowlingRing.position.set(0, 0.005, 0.43);
  plane.add(cowlingRing);

  const noseGrill = new Mesh(trackGeo(new CylinderGeometry(0.12, 0.128, 0.06, 16)), darkMetalMat);
  noseGrill.rotation.x = Math.PI / 2;
  noseGrill.position.set(0, 0.005, 0.82);
  plane.add(noseGrill);

  // Twin side exhaust pipes
  const exhaustGeo = trackGeo(new CylinderGeometry(0.019, 0.019, 0.17, 8));
  for (const side of [-1, 1]) {
    const pipe = new Mesh(exhaustGeo, darkMetalMat);
    pipe.rotation.z = side * 0.45;
    pipe.rotation.x = Math.PI / 2 - 0.18;
    pipe.position.set(side * 0.155, -0.075, 0.57);
    plane.add(pipe);
  }

  // Vintage cream racing stripes along both sides of red fuselage
  const sideStripe = new Mesh(trackGeo(new BoxGeometry(0.345, 0.048, 0.76)), creamMat);
  sideStripe.position.set(0, -0.032, 0.05);
  plane.add(sideStripe);

  const boomStripe = new Mesh(trackGeo(new CylinderGeometry(0.074, 0.168, 0.88, 12)), creamMat);
  boomStripe.rotation.x = -Math.PI / 2;
  boomStripe.scale.set(1.01, 1, 0.25);
  boomStripe.position.set(0, -0.02, -0.72);
  plane.add(boomStripe);

  // 2. Panoramic Cockpit Windshield & 3 Side Cabin Windows per side
  const windshield = new Mesh(trackGeo(new BoxGeometry(0.29, 0.155, 0.18)), glassMat);
  windshield.position.set(0, 0.132, 0.39);
  windshield.rotation.x = -0.52;
  plane.add(windshield);

  const windowGeo = trackGeo(new BoxGeometry(0.346, 0.112, 0.148));
  for (const zPos of [0.22, 0.03, -0.15]) {
    const pane = new Mesh(windowGeo, glassMat);
    pane.position.set(0, 0.078, zPos);
    plane.add(pane);
  }

  // 3. Spinning 3-Blade Propeller Assembly + Motion Blur Disc
  const propHub = new Group();
  propHub.position.set(0, 0.005, 0.87);

  const spinner = new Mesh(trackGeo(new ConeGeometry(0.07, 0.19, 16)), brassMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.065;
  propHub.add(spinner);

  const bladeGeo = trackGeo(new BoxGeometry(0.056, 0.38, 0.017));
  const bladeTipGeo = trackGeo(new BoxGeometry(0.052, 0.08, 0.019));
  for (let b = 0; b < 3; b++) {
    const bladePivot = new Group();
    bladePivot.rotation.z = (b * Math.PI * 2) / 3;
    const blade = new Mesh(bladeGeo, darkMetalMat);
    blade.position.y = 0.21;
    blade.rotation.y = 0.24;
    const tip = new Mesh(bladeTipGeo, brassMat);
    tip.position.y = 0.39;
    tip.rotation.y = 0.24;
    bladePivot.add(blade, tip);
    propHub.add(bladePivot);
  }

  const propDisc = new Mesh(trackGeo(new CircleGeometry(0.43, 24)), propBlurMat);
  propDisc.position.z = 0.01;
  propHub.add(propDisc);
  plane.add(propHub);

  // 4. High-Mounted Crimson Main Wing + Cream Racing Bands + Flaps + Wingtips + V-Struts
  const mainWing = new Mesh(trackGeo(new BoxGeometry(2.44, 0.06, 0.45)), redMat);
  mainWing.position.set(0, 0.23, 0.1);
  mainWing.castShadow = true;
  plane.add(mainWing);

  // Trailing-edge flaps in deep crimson & two cream roundel/band stripes on wings
  const wingFlap = new Mesh(trackGeo(new BoxGeometry(2.42, 0.063, 0.085)), redDeepMat);
  wingFlap.position.set(0, 0.231, -0.09);
  plane.add(wingFlap);

  const wingBandGeo = trackGeo(new BoxGeometry(0.14, 0.065, 0.455));
  const wingTipGeo = trackGeo(new CapsuleGeometry(0.038, 0.37, 6, 10));
  const navLightGeo = trackGeo(new SphereGeometry(0.034, 10, 8));
  const strutGeo = trackGeo(new CylinderGeometry(0.017, 0.017, 0.7, 8));

  for (const side of [-1, 1]) {
    const band = new Mesh(wingBandGeo, creamMat);
    band.position.set(side * 0.78, 0.232, 0.1);
    plane.add(band);

    const fairing = new Mesh(wingTipGeo, creamMat);
    fairing.rotation.x = Math.PI / 2;
    fairing.position.set(side * 1.23, 0.23, 0.1);
    plane.add(fairing);

    const navLight = new Mesh(navLightGeo, side < 0 ? portLightMat : starboardLightMat);
    navLight.position.set(side * 1.27, 0.234, 0.2);
    plane.add(navLight);

    const strut = new Mesh(strutGeo, darkMetalMat);
    strut.position.set(side * 0.44, 0.052, 0.12);
    strut.rotation.z = side * -1.04;
    plane.add(strut);

    const rearStrut = new Mesh(strutGeo, darkMetalMat);
    rearStrut.scale.set(0.78, 0.94, 0.78);
    rearStrut.position.set(side * 0.42, 0.052, -0.02);
    rearStrut.rotation.z = side * -1.04;
    plane.add(rearStrut);
  }

  // 5. Classic Empennage (Crimson Vertical Fin + Cream Rudder Stripe + Red Stabilizer)
  const verticalFin = new Mesh(trackGeo(new BoxGeometry(0.046, 0.46, 0.35)), redMat);
  verticalFin.position.set(0, 0.245, -1.05);
  verticalFin.rotation.x = -0.24;
  verticalFin.castShadow = true;
  plane.add(verticalFin);

  const rudderTip = new Mesh(trackGeo(new BoxGeometry(0.052, 0.11, 0.31)), creamMat);
  rudderTip.position.set(0, 0.38, -1.09);
  rudderTip.rotation.x = -0.24;
  plane.add(rudderTip);

  const horizStab = new Mesh(trackGeo(new BoxGeometry(0.86, 0.038, 0.24)), redMat);
  horizStab.position.set(0, 0.075, -1.07);
  horizStab.castShadow = true;
  plane.add(horizStab);

  const elevatorEdge = new Mesh(trackGeo(new BoxGeometry(0.84, 0.04, 0.055)), creamMat);
  elevatorEdge.position.set(0, 0.075, -1.17);
  plane.add(elevatorEdge);

  // 6. Fixed Bush Landing Gear (angled struts + chunky tundra tires + brass hubs + tailwheel)
  const gearLegGeo = trackGeo(new CylinderGeometry(0.019, 0.019, 0.37, 8));
  const tireGeo = trackGeo(new CylinderGeometry(0.096, 0.096, 0.072, 16));
  const hubGeo = trackGeo(new CylinderGeometry(0.045, 0.045, 0.078, 12));

  for (const side of [-1, 1]) {
    const leg = new Mesh(gearLegGeo, darkMetalMat);
    leg.position.set(side * 0.2, -0.185, 0.24);
    leg.rotation.z = side * 0.48;
    plane.add(leg);

    const tire = new Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(side * 0.31, -0.32, 0.26);
    plane.add(tire);

    const wheelHub = new Mesh(hubGeo, brassMat);
    wheelHub.rotation.z = Math.PI / 2;
    wheelHub.position.set(side * 0.31, -0.32, 0.26);
    plane.add(wheelHub);
  }

  const tailWheel = new Mesh(trackGeo(new CylinderGeometry(0.04, 0.04, 0.034, 12)), tireMat);
  tailWheel.rotation.z = Math.PI / 2;
  tailWheel.position.set(0, -0.075, -1.16);
  plane.add(tailWheel);

  group.add(plane);

  const flightCurve = new CatmullRomCurve3(
    [
      new Vector3(centerX + 5.6, 5.6, centerZ - 1.8),
      new Vector3(centerX + 7.4, 5.7, centerZ + 4.0),
      new Vector3(centerX + 10.1, 6.2, centerZ + 3.1),
      new Vector3(centerX + 11.2, 6.8, centerZ - 2.8),
      new Vector3(centerX + 8.7, 6.5, centerZ - 5.9),
      new Vector3(centerX + 5.0, 6.0, centerZ - 4.8),
    ],
    true,
    'centripetal',
    0.5,
  );

  // Billowing fluffy 3D exhaust smoke puffs trailing behind the propeller plane
  const PUFF_COUNT = 24;
  const PUFF_LIFE = 2.2;
  const PUFF_INTERVAL = 0.093;
  const FLIGHT_SPEED = 0.06;
  const puffTexture = makeSmokePuffTexture();
  const puffTint = new Color('#fffdf6');
  const puffs = [];
  for (let i = 0; i < PUFF_COUNT; i++) {
    const mat = trackMat(new SpriteMaterial({
      map: puffTexture,
      color: puffTint,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }));
    const sprite = new Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    puffs.push({
      sprite,
      mat,
      age: PUFF_LIFE + 1,
      vel: new Vector3(),
      baseScale: 0.24,
      maxScale: 1.05,
    });
  }

  const pos = new Vector3();
  const tangent = new Vector3();
  const nextTangent = new Vector3();
  const upVec = new Vector3(0, 1, 0);
  const crossVec = new Vector3();
  const rotMat = new Matrix4();
  const lookTarget = new Vector3();
  const targetQuat = new Quaternion();
  const rollQuat = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const emitPos = new Vector3();
  const emitTang = new Vector3();
  const emitSide = new Vector3();

  let phase = 0.0;
  let propAngle = 0;
  let emitTimer = 0;
  let nextPuffIdx = 0;

  function spawnPuffAt(origin, dir, initialAge = 0) {
    const puff = puffs[nextPuffIdx];
    nextPuffIdx = (nextPuffIdx + 1) % PUFF_COUNT;
    const jitter = (nextPuffIdx % 5 - 2) * 0.032;
    emitSide.crossVectors(dir, upVec).normalize();

    puff.age = initialAge;
    puff.baseScale = 0.26 + (nextPuffIdx % 3) * 0.04;
    puff.maxScale = 0.98 + (nextPuffIdx % 4) * 0.14;
    puff.vel.set(
      -dir.x * 0.28 + emitSide.x * jitter * 4,
      0.16 + (nextPuffIdx % 3) * 0.04,
      -dir.z * 0.28 + emitSide.z * jitter * 4,
    );

    // Emit just behind the tail/exhaust with organic drift already applied if pre-seeded
    puff.sprite.position.set(
      origin.x - dir.x * 1.15 + emitSide.x * jitter + puff.vel.x * initialAge,
      origin.y - 0.04 + puff.vel.y * initialAge,
      origin.z - dir.z * 1.15 + emitSide.z * jitter + puff.vel.z * initialAge,
    );
    puff.sprite.visible = true;
    applyPuffVisual(puff);
  }

  function applyPuffVisual(puff) {
    if (puff.age >= PUFF_LIFE) {
      puff.sprite.visible = false;
      puff.mat.opacity = 0;
      return;
    }
    const t = puff.age / PUFF_LIFE;
    const easeGrow = 1 - Math.pow(1 - t, 2.2);
    const scale = MathUtils.lerp(puff.baseScale, puff.maxScale, easeGrow);
    const fadeIn = MathUtils.smoothstep(t, 0, 0.09);
    const fadeOut = 1 - MathUtils.smoothstep(t, 0.18, 1);
    puff.sprite.scale.set(scale, scale * 0.88, 1);
    puff.mat.opacity = 0.58 * fadeIn * fadeOut;
    puff.sprite.visible = puff.mat.opacity > 0.01;
  }

  function updateTransform(t) {
    const u = ((t % 1) + 1) % 1;
    flightCurve.getPointAt(u, pos);
    flightCurve.getTangentAt(u, tangent).normalize();
    flightCurve.getTangentAt((u + 0.015) % 1, nextTangent).normalize();

    crossVec.crossVectors(tangent, nextTangent);
    const bank = MathUtils.clamp(crossVec.y * 15, -0.54, 0.54);

    plane.position.copy(pos);
    lookTarget.copy(pos).add(tangent);
    rotMat.lookAt(lookTarget, pos, upVec);
    targetQuat.setFromRotationMatrix(rotMat);
    rollQuat.setFromAxisAngle(zAxis, -bank);
    plane.quaternion.copy(targetQuat).multiply(rollQuat);

    propHub.rotation.z = propAngle;
  }

  // Pre-seed initial smoke puff ribbon so frame 1 already shows fluffy exhaust trail
  function seedInitialPuffs() {
    for (let i = PUFF_COUNT - 1; i >= 1; i--) {
      const age = i * PUFF_INTERVAL;
      if (age >= PUFF_LIFE) continue;
      const pastPhase = ((phase - age * FLIGHT_SPEED) % 1 + 1) % 1;
      flightCurve.getPointAt(pastPhase, emitPos);
      flightCurve.getTangentAt(pastPhase, emitTang).normalize();
      spawnPuffAt(emitPos, emitTang, age);
    }
  }

  updateTransform(phase);
  seedInitialPuffs();

  return {
    group,
    getPosition(target) {
      return target.copy(plane.position);
    },
    setPhase(u) {
      phase = ((u % 1) + 1) % 1;
      updateTransform(phase);
    },
    update(dt) {
      phase = (phase + dt * FLIGHT_SPEED) % 1;
      propAngle = (propAngle + dt * 38) % (Math.PI * 2);
      updateTransform(phase);

      for (const puff of puffs) {
        if (puff.age < PUFF_LIFE) {
          puff.age += dt;
          puff.sprite.position.addScaledVector(puff.vel, dt);
          applyPuffVisual(puff);
        }
      }

      emitTimer += dt;
      while (emitTimer >= PUFF_INTERVAL) {
        emitTimer -= PUFF_INTERVAL;
        spawnPuffAt(pos, tangent, 0);
      }
    },
    dispose() {
      puffTexture.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
