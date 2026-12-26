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

/**
 * True 3D World-Space Sun, Moon & Starfield fixed in the 3D scene sky
 * (stays anchored in 3D space when orbiting/panning; animates Sun setting
 * and Moon rising smoothly when toggling Pagi <-> Malam).
 */
export function createCelestialSystem3D(centerX, centerZ) {
  const group = new Group();
  group.name = 'Sapa Asia 3D World-Space Celestial Rig';

  const geometries = [];
  const materials = [];
  const textures = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };
  const trackTex = t => { textures.push(t); return t; };

  // ==============================================================
  // 1. TRUE 3D SUN (Fixed in world space; arcs down on Malam!)
  // ==============================================================
  const sunGroup = new Group();
  sunGroup.name = '3D World Sun';

  const sunCoreMat = trackMat(new MeshBasicMaterial({
    color: '#fffdf2',
    fog: false,
    toneMapped: false,
    transparent: true,
    opacity: 0.96,
  }));
  const sunCore = new Mesh(trackGeo(new SphereGeometry(1.18, 24, 18)), sunCoreMat);
  sunCore.renderOrder = 1;
  sunGroup.add(sunCore);

  const sunInnerTex = trackTex(makeSoftGlowTexture([255, 254, 242], [255, 238, 186], [255, 210, 128], 2.0));
  const sunInnerMat = trackMat(new SpriteMaterial({
    map: sunInnerTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }));
  const sunInnerHalo = new Sprite(sunInnerMat);
  sunInnerHalo.scale.set(6.4, 6.4, 1);
  sunGroup.add(sunInnerHalo);

  const sunOuterTex = trackTex(makeSoftGlowTexture([255, 244, 206], [255, 218, 146], [255, 190, 108], 2.6));
  const sunOuterMat = trackMat(new SpriteMaterial({
    map: sunOuterTex,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }));
  const sunOuterHalo = new Sprite(sunOuterMat);
  sunOuterHalo.scale.set(16.5, 16.5, 1);
  sunGroup.add(sunOuterHalo);

  group.add(sunGroup);

  // ==============================================================
  // 2. TRUE 3D MOON (Textured lunar sphere; rises smoothly on Malam!)
  // ==============================================================
  const moonGroup = new Group();
  moonGroup.name = '3D World Moon';

  const moonSurfaceTex = trackTex(makeMoonSurfaceTexture());
  const moonMat = trackMat(new MeshStandardMaterial({
    map: moonSurfaceTex,
    color: '#e8f1fc',
    emissive: '#8db4dc',
    emissiveIntensity: 0.52,
    roughness: 0.92,
    metalness: 0.0,
    fog: false,
    transparent: true,
    opacity: 0,
  }));
  const moonMesh = new Mesh(trackGeo(new SphereGeometry(1.32, 28, 22)), moonMat);
  moonMesh.renderOrder = 1;
  moonGroup.add(moonMesh);

  const moonGlowTex = trackTex(makeSoftGlowTexture([224, 238, 255], [156, 198, 242], [90, 138, 190], 2.4));
  const moonGlowMat = trackMat(new SpriteMaterial({
    map: moonGlowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }));
  const moonHalo = new Sprite(moonGlowMat);
  moonHalo.scale.set(8.6, 8.6, 1);
  moonGroup.add(moonHalo);

  group.add(moonGroup);

  // ==============================================================
  // 3. TRUE 3D NIGHT STARFIELD (World-space sky dome parallax!)
  // ==============================================================
  const STAR_COUNT = 160;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starSize = new Float32Array(STAR_COUNT);
  const starPhase = new Float32Array(STAR_COUNT);
  for (let i = 0; i < STAR_COUNT; i++) {
    const theta = (i * 2.399963) % (Math.PI * 2); // golden angle spread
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
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
    uniforms: {
      uPixelRatio: { value: Math.min(2, window.devicePixelRatio || 1) },
      uTime: { value: 0 },
      uOpacity: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    fog: false,
  }));
  const stars = new Points(starGeo, starMat);
  stars.frustumCulled = false;
  group.add(stars);

  // ==============================================================
  // 4. CELESTIAL ARC POSITIONS & SMOOTH SUN-SET / MOON-RISE STATE
  // ==============================================================
  const sunHighPos = new Vector3(centerX + 14.0, 2.2, centerZ - 12.2);
  const sunSetPos = new Vector3(centerX + 20.5, -16.5, centerZ - 16.5);
  const moonRiseStartPos = new Vector3(centerX + 8.5, -16.5, centerZ - 16.5);
  const moonHighPos = new Vector3(centerX + 14.0, 2.3, centerZ - 12.2);

  const daySunColor = new Color('#fffdf2');
  const sunsetSunColor = new Color('#ffb463');
  const dayInnerTint = new Color('#ffffff');
  const sunsetInnerTint = new Color('#ff9e52');

  let elapsed = 0;
  let nightProgress = 0; // 0 = Pagi, 1 = Malam

  function applyProgress(p) {
    nightProgress = MathUtils.clamp(p, 0, 1);

    // --- 3D SUN DESCENDING ARC (0.0 -> 0.68) ---
    const sunT = MathUtils.smoothstep(nightProgress, 0.0, 0.68);
    const sunEase = sunT * sunT * (3 - 2 * sunT);
    // Gentle outward arc as the sun dips below the horizon
    const sunArcX = Math.sin(sunEase * Math.PI) * 2.2;
    const sunArcY = Math.sin(sunEase * Math.PI) * 1.4;
    sunGroup.position.set(
      MathUtils.lerp(sunHighPos.x, sunSetPos.x, sunEase) + sunArcX,
      MathUtils.lerp(sunHighPos.y, sunSetPos.y, sunEase) + sunArcY,
      MathUtils.lerp(sunHighPos.z, sunSetPos.z, sunEase),
    );
    const sunVis = 1 - MathUtils.smoothstep(nightProgress, 0.42, 0.72);
    const warmShift = MathUtils.smoothstep(nightProgress, 0.08, 0.55);
    sunCoreMat.color.copy(daySunColor).lerp(sunsetSunColor, warmShift);
    sunCoreMat.opacity = 0.96 * sunVis;
    sunInnerMat.color.copy(dayInnerTint).lerp(sunsetInnerTint, warmShift);
    sunInnerMat.opacity = 0.92 * sunVis;
    sunOuterMat.color.copy(dayInnerTint).lerp(sunsetInnerTint, warmShift);
    sunOuterMat.opacity = 0.58 * sunVis;
    sunGroup.visible = sunVis > 0.01;

    // --- 3D MOON ASCENDING ARC (0.28 -> 1.0) ---
    const moonT = MathUtils.smoothstep(nightProgress, 0.28, 1.0);
    const moonEase = moonT * moonT * (3 - 2 * moonT);
    const moonArcX = -Math.sin(moonEase * Math.PI) * 1.8;
    const moonArcY = Math.sin(moonEase * Math.PI) * 1.6;
    moonGroup.position.set(
      MathUtils.lerp(moonRiseStartPos.x, moonHighPos.x, moonEase) + moonArcX,
      MathUtils.lerp(moonRiseStartPos.y, moonHighPos.y, moonEase) + moonArcY,
      MathUtils.lerp(moonRiseStartPos.z, moonHighPos.z, moonEase),
    );
    const moonVis = MathUtils.smoothstep(nightProgress, 0.30, 0.62);
    moonMat.opacity = 0.98 * moonVis;
    moonGlowMat.opacity = 0.78 * moonVis;
    moonGroup.visible = moonVis > 0.01;

    // --- 3D STARS ---
    const starVis = MathUtils.smoothstep(nightProgress, 0.48, 0.92);
    starMat.uniforms.uOpacity.value = starVis * 0.9;
    stars.visible = starVis > 0.01;
  }

  applyProgress(0);

  return {
    group,
    setProgress: applyProgress,
    getSunPosition(target) {
      return target.copy(sunGroup.position);
    },
    getMoonPosition(target) {
      return target.copy(moonGroup.position);
    },
    update(dt) {
      elapsed += Math.min(0.06, dt);
      starMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uPixelRatio.value = Math.min(2, window.devicePixelRatio || 1);
      // Gentle slow axial rotation of the 3D moon
      moonMesh.rotation.y = elapsed * 0.055;
      // Subtle atmospheric solar breath
      const breath = 1 + Math.sin(elapsed * 1.2) * 0.03;
      sunOuterHalo.scale.set(16.5 * breath, 16.5 * breath, 1);
    },
    dispose() {
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
