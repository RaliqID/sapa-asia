import {
  BufferAttribute, BufferGeometry, Color, DataTexture, Group, LinearFilter,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Points,
  ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3,
} from './vendor/three.module.js';

function makeSoftGlowTexture(innerRgb, midRgb, outerRgb, power = 2.2) {
  const size = 128;
  const bytes = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const dx = (col - half) / half;
      const dy = (row - half) / half;
      const r = Math.hypot(dx, dy);
      const t = MathUtils.clamp(1 - r, 0, 1);
      const a = t ** power;
      const mixMid = MathUtils.smoothstep(r, 0.0, 0.45);
      const mixOut = MathUtils.smoothstep(r, 0.35, 0.95);
      const cR = MathUtils.lerp(MathUtils.lerp(innerRgb[0], midRgb[0], mixMid), outerRgb[0], mixOut);
      const cG = MathUtils.lerp(MathUtils.lerp(innerRgb[1], midRgb[1], mixMid), outerRgb[1], mixOut);
      const cB = MathUtils.lerp(MathUtils.lerp(innerRgb[2], midRgb[2], mixMid), outerRgb[2], mixOut);
      const idx = (row * size + col) * 4;
      bytes[idx] = Math.round(cR);
      bytes[idx + 1] = Math.round(cG);
      bytes[idx + 2] = Math.round(cB);
      bytes[idx + 3] = Math.round(a * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeMoonSurfaceTexture() {
  const w = 128;
  const h = 64;
  const bytes = new Uint8Array(w * h * 4);
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const noise = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    return MathUtils.lerp(
      MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), ux),
      MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), ux),
      uy,
    );
  };

  for (let row = 0; row < h; row++) {
    const v = row / (h - 1);
    for (let col = 0; col < w; col++) {
      const u = col / (w - 1);
      // Tile smoothly in longitude using circular coordinates
      const ang = u * Math.PI * 2;
      const nx = Math.cos(ang) * 2.2 + 4.0;
      const ny = Math.sin(ang) * 2.2 + 4.0;
      const nz = v * 4.4;
      const maria = noise(nx + nz * 0.5, ny + nz * 0.9) * 0.65
        + noise(nx * 2.4 + nz, ny * 2.4 - nz) * 0.35;
      const craters = noise(nx * 6.5, ny * 6.5 + nz * 4.5);
      const shade = MathUtils.clamp(0.76 + (maria - 0.5) * 0.34 + (craters - 0.5) * 0.14, 0.56, 1.0);
      const idx = (row * w + col) * 4;
      bytes[idx] = Math.round(234 * shade);
      bytes[idx + 1] = Math.round(242 * shade);
      bytes[idx + 2] = Math.round(255 * shade);
      bytes[idx + 3] = 255;
    }
  }
  const tex = new DataTexture(bytes, w, h);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const STAR_VERT = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uPixelRatio;
uniform float uTime;
uniform float uOpacity;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(aSize * uPixelRatio, 1.2, 5.5);
  float twinkle = 0.72 + 0.28 * sin(uTime * 2.1 + aPhase);
  vAlpha = uOpacity * twinkle;
  gl_Position = projectionMatrix * mv;
}
`;

const STAR_FRAG = /* glsl */ `
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - vec2(0.5)) * 2.0;
  if (r > 1.0) discard;
  float a = pow(1.0 - r, 2.2) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.95, 0.97, 1.0, a);
}
`;

function buildSunRig(trackGeo, trackMat, trackTex) {
  const sunGroup = new Group();
  sunGroup.name = '3D World Sun';
  const sunCoreMat = trackMat(new MeshBasicMaterial({ color: '#fffdf2', fog: false, toneMapped: false, transparent: true, opacity: 0.96 }));
  const sunCore = new Mesh(trackGeo(new SphereGeometry(1.52, 24, 18)), sunCoreMat);
  sunCore.renderOrder = 3;
  sunGroup.add(sunCore);
  const sunInnerMat = trackMat(new SpriteMaterial({
    map: trackTex(makeSoftGlowTexture([255, 254, 242], [255, 236, 178], [255, 206, 118], 2.1)),
    transparent: true, opacity: 0.9, depthWrite: false, fog: false, toneMapped: false,
  }));
  const sunInnerHalo = new Sprite(sunInnerMat);
  sunInnerHalo.scale.set(7.4, 7.4, 1);
  sunInnerHalo.renderOrder = 2;
  sunGroup.add(sunInnerHalo);
  const sunOuterMat = trackMat(new SpriteMaterial({
    map: trackTex(makeSoftGlowTexture([255, 244, 206], [255, 218, 146], [255, 190, 108], 2.6)),
    transparent: true, opacity: 0.5, depthWrite: false, fog: false, toneMapped: false,
  }));
  const sunOuterHalo = new Sprite(sunOuterMat);
  sunOuterHalo.scale.set(17.5, 17.5, 1);
  sunOuterHalo.renderOrder = 1;
  sunGroup.add(sunOuterHalo);
  return { sunGroup, sunCoreMat, sunInnerMat, sunOuterMat, sunOuterHalo };
}

function buildMoonAndStarsRig(centerX, centerZ, trackGeo, trackMat, trackTex) {
  const moonGroup = new Group();
  moonGroup.name = '3D World Moon';
  const moonMat = trackMat(new MeshStandardMaterial({
    map: trackTex(makeMoonSurfaceTexture()), color: '#e8f1fc', emissive: '#8db4dc',
    emissiveIntensity: 0.52, roughness: 0.92, metalness: 0.0, fog: false, transparent: true, opacity: 0,
  }));
  const moonMesh = new Mesh(trackGeo(new SphereGeometry(1.36, 28, 22)), moonMat);
  moonMesh.renderOrder = 3;
  moonGroup.add(moonMesh);
  const moonGlowMat = trackMat(new SpriteMaterial({
    map: trackTex(makeSoftGlowTexture([224, 238, 255], [156, 198, 242], [90, 138, 190], 2.4)),
    transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false,
  }));
  const moonHalo = new Sprite(moonGlowMat);
  moonHalo.scale.set(8.4, 8.4, 1);
  moonHalo.renderOrder = 2;
  moonGroup.add(moonHalo);

  const count = 160;
  const starPos = new Float32Array(count * 3);
  const starSize = new Float32Array(count);
  const starPhase = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const theta = (i * 2.399963) % (Math.PI * 2);
    const radius = 26 + (i % 19) * 1.45;
    starPos[i * 3 + 0] = centerX + Math.cos(theta) * radius;
    starPos[i * 3 + 1] = -2 + ((i * 7) % 17) * 1.35;
    starPos[i * 3 + 2] = centerZ - 12 - Math.abs(Math.sin(theta)) * 22;
    starSize[i] = 1.4 + (i % 5) * 0.55;
    starPhase[i] = i * 1.37;
  }
  const starGeo = trackGeo(new BufferGeometry());
  starGeo.setAttribute('position', new BufferAttribute(starPos, 3));
  starGeo.setAttribute('aSize', new BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new BufferAttribute(starPhase, 1));
  const starMat = trackMat(new ShaderMaterial({
    vertexShader: STAR_VERT, fragmentShader: STAR_FRAG,
    uniforms: { uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    transparent: true, depthWrite: false, fog: false,
  }));
  const stars = new Points(starGeo, starMat);
  stars.frustumCulled = false;
  return { moonGroup, moonMesh, moonMat, moonGlowMat, stars, starMat };
}

function applyCelestialArc(rig, anchors, colors, nightProgress) {
  const sunT = MathUtils.smoothstep(nightProgress, 0.0, 0.68);
  const sunEase = sunT * sunT * (3 - 2 * sunT);
  rig.sunGroup.position.set(
    MathUtils.lerp(anchors.sunHighPos.x, anchors.sunSetPos.x, sunEase) + Math.sin(sunEase * Math.PI) * 2.2,
    MathUtils.lerp(anchors.sunHighPos.y, anchors.sunSetPos.y, sunEase) + Math.sin(sunEase * Math.PI) * 1.4,
    MathUtils.lerp(anchors.sunHighPos.z, anchors.sunSetPos.z, sunEase),
  );
  const sunVis = 1 - MathUtils.smoothstep(nightProgress, 0.42, 0.72);
  const warmShift = MathUtils.smoothstep(nightProgress, 0.08, 0.55);
  rig.sunCoreMat.color.copy(colors.daySun).lerp(colors.sunsetSun, warmShift);
  rig.sunCoreMat.opacity = 0.96 * sunVis;
  rig.sunInnerMat.color.copy(colors.dayTint).lerp(colors.sunsetTint, warmShift);
  rig.sunInnerMat.opacity = 0.92 * sunVis;
  rig.sunOuterMat.color.copy(colors.dayTint).lerp(colors.sunsetTint, warmShift);
  rig.sunOuterMat.opacity = 0.58 * sunVis;
  rig.sunGroup.visible = sunVis > 0.01;

  const moonT = MathUtils.smoothstep(nightProgress, 0.28, 1.0);
  const moonEase = moonT * moonT * (3 - 2 * moonT);
  rig.moonGroup.position.set(
    MathUtils.lerp(anchors.moonRiseStartPos.x, anchors.moonHighPos.x, moonEase) - Math.sin(moonEase * Math.PI) * 1.8,
    MathUtils.lerp(anchors.moonRiseStartPos.y, anchors.moonHighPos.y, moonEase) + Math.sin(moonEase * Math.PI) * 1.6,
    MathUtils.lerp(anchors.moonRiseStartPos.z, anchors.moonHighPos.z, moonEase),
  );
  const moonVis = MathUtils.smoothstep(nightProgress, 0.30, 0.62);
  rig.moonMat.opacity = 0.98 * moonVis;
  rig.moonGlowMat.opacity = 0.78 * moonVis;
  rig.moonGroup.visible = moonVis > 0.01;

  const starVis = MathUtils.smoothstep(nightProgress, 0.48, 0.92);
  rig.starMat.uniforms.uOpacity.value = starVis * 0.9;
  rig.stars.visible = starVis > 0.01;
}

export function createCelestialSystem3D(centerX, centerZ) {
  const group = new Group();
  group.name = 'Sapa Asia 3D World-Space Celestial Rig';
  const geometries = [], materials = [], textures = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };
  const trackTex = t => { textures.push(t); return t; };

  const sunRig = buildSunRig(trackGeo, trackMat, trackTex);
  const nightRig = buildMoonAndStarsRig(centerX, centerZ, trackGeo, trackMat, trackTex);
  const rig = { ...sunRig, ...nightRig };
  group.add(rig.sunGroup, rig.moonGroup, rig.stars);

  const anchors = {
    sunHighPos: new Vector3(centerX + 15.8, 2.8, centerZ - 12.8),
    sunSetPos: new Vector3(centerX + 22.8, -15.5, centerZ - 16.8),
    moonRiseStartPos: new Vector3(centerX + 9.0, -15.5, centerZ - 16.8),
    moonHighPos: new Vector3(centerX + 14.8, 3.0, centerZ - 12.8),
  };
  const colors = {
    daySun: new Color('#fffdf2'), sunsetSun: new Color('#ffb463'),
    dayTint: new Color('#ffffff'), sunsetTint: new Color('#ff9e52'),
  };

  let elapsed = 0;
  const applyProgress = p => applyCelestialArc(rig, anchors, colors, MathUtils.clamp(p, 0, 1));
  applyProgress(0);

  return {
    group,
    setProgress: applyProgress,
    getSunPosition: target => target.copy(rig.sunGroup.position),
    getMoonPosition: target => target.copy(rig.moonGroup.position),
    update(dt) {
      elapsed += Math.min(0.06, dt);
      rig.starMat.uniforms.uTime.value = elapsed;
      rig.starMat.uniforms.uPixelRatio.value = Math.min(2, window.devicePixelRatio || 1);
      rig.moonMesh.rotation.y = elapsed * 0.055;
      const breath = 1 + Math.sin(elapsed * 1.2) * 0.03;
      rig.sunOuterHalo.scale.set(17.5 * breath, 17.5 * breath, 1);
    },
    dispose() {
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
