import {
  AnimationMixer, BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3,
  Color, DataTexture, DoubleSide, Group, LinearFilter, LoopRepeat, MathUtils,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PointLight, Quaternion,
  SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector3,
} from './vendor/three.module.js';
import { GLTFLoader } from './vendor/expedition-gltf.mjs';

const SLEIGH_GLB_URL = '/landing/media/minigame/props/pf-santa-sleigh-seated.glb';
const REINDEER_GLB_URL = '/landing/media/minigame/props/pf-reindeer-run.glb';
const SLEIGH_SCALE = 0.78;
const SLEIGH_OFFSET = new Vector3(0, -0.45, -0.85);
const REINDEER_SPECS = [
  { x: -0.54, y: -0.05, z: 1.65, phase: 0.0, isRudolph: false },
  { x: 0.54, y: -0.05, z: 1.65, phase: 0.34, isRudolph: false },
  { x: -0.50, y: -0.05, z: 3.25, phase: 0.62, isRudolph: false },
  { x: 0.50, y: -0.05, z: 3.25, phase: 0.91, isRudolph: true },
];

const TRAIL_POINTS = 52;
const TRAIL_STEP = 0.056;
const GIFT_POOL = 9;
const GIFT_DROP_INTERVAL = 1.85;
const GIFT_REST_DURATION = 2.6;
const BURST_COUNT = 24;
const BURST_LIFE = 0.85;
const SPARK_COUNT = 42;
const SPARK_LIFE = 2.4;
const SPARK_INTERVAL = 0.058;
const FLIGHT_SPEED = 0.024;

function makeSparkleTexture() {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const dx = (col - half) / half;
      const dy = (row - half) / half;
      const r = Math.hypot(dx, dy);
      const glow = Math.max(0, 1 - r) ** 2.2;
      const cross = Math.exp(-Math.abs(dx) * 8.5) * Math.exp(-Math.abs(dy) * 2.3)
        + Math.exp(-Math.abs(dy) * 8.5) * Math.exp(-Math.abs(dx) * 2.3);
      const intensity = MathUtils.clamp(glow * 0.88 + cross * 0.55 * Math.max(0, 1 - r), 0, 1);
      const idx = (row * size + col) * 4;
      bytes[idx] = 255;
      bytes[idx + 1] = Math.round(MathUtils.lerp(212, 255, intensity));
      bytes[idx + 2] = Math.round(MathUtils.lerp(112, 238, intensity));
      bytes[idx + 3] = Math.round(intensity * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeWarmGlowTexture(rCol, gCol, bCol) {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const r = Math.hypot((col - half) / half, (row - half) / half);
      const a = Math.max(0, 1 - r) ** 2.3;
      const core = Math.max(0, 1 - r * 2.4) ** 2;
      const idx = (row * size + col) * 4;
      bytes[idx] = Math.round(MathUtils.lerp(rCol, 255, core));
      bytes[idx + 1] = Math.round(MathUtils.lerp(gCol, 250, core));
      bytes[idx + 2] = Math.round(MathUtils.lerp(bCol, 228, core));
      bytes[idx + 3] = Math.round(a * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeRibbonTexture() {
  const w = 64;
  const h = 32;
  const bytes = new Uint8Array(w * h * 4);
  for (let row = 0; row < h; row++) {
    const v = row / (h - 1);
    const edgeSoft = Math.sin(v * Math.PI) ** 1.7;
    const core = Math.sin(v * Math.PI) ** 4;
    for (let col = 0; col < w; col++) {
      const u = col / (w - 1);
      const headIn = MathUtils.smoothstep(u, 0, 0.06);
      const tailOut = (1 - u) ** 1.6;
      const shimmer = 0.84 + 0.16 * Math.sin(u * Math.PI * 10);
      const alpha = MathUtils.clamp(edgeSoft * headIn * tailOut * shimmer, 0, 1);
      const idx = (row * w + col) * 4;
      bytes[idx] = Math.round(MathUtils.lerp(236, 255, core));
      bytes[idx + 1] = Math.round(MathUtils.lerp(176, 245, core));
      bytes[idx + 2] = Math.round(MathUtils.lerp(72, 206, core));
      bytes[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new DataTexture(bytes, w, h);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createSantaAssets(trackTex, trackMat) {
  const std = (color, roughness, metalness) => trackMat(new MeshStandardMaterial({ color, roughness, metalness }));
  const sparkleTex = trackTex(makeSparkleTexture());
  const redGlowTex = trackTex(makeWarmGlowTexture(255, 76, 60));
  const lanternGlowTex = trackTex(makeWarmGlowTexture(255, 204, 96));
  const ribbonTex = trackTex(makeRibbonTexture());

  return {
    sparkleTex,
    ribbonTex,
    crimsonMat: std('#a8221c', 0.28, 0.12),
    brassMat: std('#dfb04c', 0.26, 0.72),
    brassBrightMat: trackMat(new MeshStandardMaterial({
      color: '#fae08c', emissive: '#a66b14', emissiveIntensity: 0.22, roughness: 0.22, metalness: 0.72,
    })),
    furMat: std('#fffcf5', 0.78, 0.01),
    pineMat: std('#1a5a41', 0.62, 0.05),
    giftNavyMat: std('#21546e', 0.38, 0.12),
    rudolphNoseMat: trackMat(new MeshBasicMaterial({ color: '#ff3428', toneMapped: false })),
    rudolphHaloMat: trackMat(new SpriteMaterial({
      map: redGlowTex, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false,
    })),
    lanternHaloMat: trackMat(new SpriteMaterial({
      map: lanternGlowTex, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false,
    })),
    hitMat: trackMat(new MeshBasicMaterial({
      transparent: true, opacity: 0, depthWrite: false, colorWrite: false,
    })),
  };
}

function trackObjectResources(root, trackGeo, trackMat) {
  root.traverse(obj => {
    if (obj.isMesh || obj.isSkinnedMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;
      if (obj.geometry) trackGeo(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        trackMat(mat);
        if (mat.roughness !== undefined && obj.name.includes('lantern-glass')) {
          mat.emissive?.set('#ffcf6c');
          mat.emissiveIntensity = 1.6;
        }
      }
    }
  });
}

function buildReinsAndLanterns(rig, trackGeo, m) {
  const lanternHalos = [];
  const lanternOffsets = [
    [-0.86, 1.02, 1.38], [0.86, 1.02, 1.38],
    [-0.88, 1.56, -1.10], [0.88, 1.56, -1.10],
  ];
  for (const [lx, ly, lz] of lanternOffsets) {
    const halo = new Sprite(m.lanternHaloMat);
    halo.position.set(SLEIGH_OFFSET.x + lx * SLEIGH_SCALE, SLEIGH_OFFSET.y + ly * SLEIGH_SCALE, SLEIGH_OFFSET.z + lz * SLEIGH_SCALE);
    halo.scale.set(0.68, 0.68, 1);
    rig.add(halo);
    lanternHalos.push(halo);
  }
  const lanternLight = new PointLight('#ffd37a', 1.4, 9.0, 1.6);
  lanternLight.position.set(0, 0.42, 0.45);
  rig.add(lanternLight);

  for (const side of [-1, 1]) {
    const reinCurve = new CatmullRomCurve3([
      new Vector3(SLEIGH_OFFSET.x + side * 0.484 * SLEIGH_SCALE, SLEIGH_OFFSET.y + 1.351 * SLEIGH_SCALE, SLEIGH_OFFSET.z + 0.143 * SLEIGH_SCALE),
      new Vector3(side * 0.56, 0.56, 0.45),
      new Vector3(side * 0.68, 0.56, 1.85),
      new Vector3(side * 0.64, 0.60, 3.45),
    ]);
    rig.add(new Mesh(trackGeo(new TubeGeometry(reinCurve, 28, 0.014, 6, false)), m.brassBrightMat));

    const shaftCurve = new CatmullRomCurve3([
      new Vector3(side * 0.34, -0.22, 0.55),
      new Vector3(side * 0.50, 0.14, 1.55),
    ]);
    rig.add(new Mesh(trackGeo(new TubeGeometry(shaftCurve, 10, 0.018, 6, false)), m.crimsonMat));
  }
  return { lanternHalos, lanternLight };
}

async function loadPolyforkSantaTeam({ rig, state, m, trackGeo, trackMat }) {
  const loader = new GLTFLoader();
  const [sleighGltf, deerBuf] = await Promise.all([
    loader.loadAsync(SLEIGH_GLB_URL),
    fetch(REINDEER_GLB_URL).then(r => {
      if (!r.ok) throw new Error(`Gagal memuat rusa (${r.status}).`);
      return r.arrayBuffer();
    }),
  ]);
  if (state.disposed) return;

  const sleighRoot = sleighGltf.scene;
  sleighRoot.scale.setScalar(SLEIGH_SCALE);
  sleighRoot.position.copy(SLEIGH_OFFSET);
  trackObjectResources(sleighRoot, trackGeo, trackMat);
  rig.add(sleighRoot);

  const noseGeo = trackGeo(new SphereGeometry(0.052, 10, 8));
  for (const spec of REINDEER_SPECS) {
    const deerGltf = await loader.parseAsync(deerBuf.slice(0), '');
    if (state.disposed) return;
    const deerRoot = deerGltf.scene;
    deerRoot.scale.setScalar(SLEIGH_SCALE);
    deerRoot.position.set(spec.x, spec.y, spec.z);
    trackObjectResources(deerRoot, trackGeo, trackMat);
    rig.add(deerRoot);

    const clip = deerGltf.animations?.[0];
    let mixer = null;
    if (clip) {
      mixer = new AnimationMixer(deerRoot);
      const action = mixer.clipAction(clip);
      action.setLoop(LoopRepeat, Infinity);
      action.play();
      mixer.setTime(spec.phase * clip.duration);
    }

    let glowSprite = null;
    if (spec.isRudolph) {
      let headBone = null;
      deerRoot.traverse(o => { if (o.isBone && o.name === 'Head') headBone = o; });
      const noseMount = new Group();
      if (headBone) {
        noseMount.position.set(0, 0.0, 0.36);
        headBone.add(noseMount);
      } else {
        noseMount.position.set(spec.x, spec.y + 0.94, spec.z + 0.72);
        rig.add(noseMount);
      }
      noseMount.add(new Mesh(noseGeo, m.rudolphNoseMat));
      glowSprite = new Sprite(m.rudolphHaloMat);
      glowSprite.scale.set(0.64, 0.64, 1);
      noseMount.add(glowSprite);
    }

    state.reindeer.push({ root: deerRoot, mixer, baseY: spec.y, phase: spec.phase * Math.PI * 2, glowSprite });
  }
  state.modelsReady = true;
}

function createTrailSystem(group, trackGeo, trackMat, ribbonTex) {
  const makeRibbon = sideSign => {
    const positions = new Float32Array(TRAIL_POINTS * 2 * 3);
    const uvs = new Float32Array(TRAIL_POINTS * 2 * 2);
    const indices = [];
    for (let i = 0; i < TRAIL_POINTS; i++) {
      const u = i / (TRAIL_POINTS - 1);
      uvs[i * 4 + 0] = u; uvs[i * 4 + 1] = 0; uvs[i * 4 + 2] = u; uvs[i * 4 + 3] = 1;
      if (i < TRAIL_POINTS - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = trackGeo(new BufferGeometry());
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('uv', new BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mat = trackMat(new MeshBasicMaterial({
      map: ribbonTex, transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false, toneMapped: false,
    }));
    const mesh = new Mesh(geo, mat);
    mesh.frustumCulled = false; mesh.renderOrder = 4;
    group.add(mesh);
    const history = Array.from({ length: TRAIL_POINTS }, () => ({ pos: new Vector3(), side: new Vector3(1, 0, 0) }));
    return { geo, mat, mesh, history, sideSign };
  };

  const ribbons = [makeRibbon(-1), makeRibbon(1)];
  const localOffset = new Vector3(), worldPos = new Vector3(), worldRight = new Vector3(), xAxis = new Vector3(1, 0, 0);

  const syncRibbon = ribbon => {
    const posAttr = ribbon.geo.getAttribute('position');
    const arr = posAttr.array;
    for (let i = 0; i < TRAIL_POINTS; i++) {
      const u = i / (TRAIL_POINTS - 1);
      const halfW = MathUtils.lerp(0.14, 0.44, u) * (1 - u * 0.42);
      const h = ribbon.history[i];
      const base = i * 6;
      arr[base + 0] = h.pos.x - h.side.x * halfW;
      arr[base + 1] = h.pos.y - h.side.y * halfW;
      arr[base + 2] = h.pos.z - h.side.z * halfW;
      arr[base + 3] = h.pos.x + h.side.x * halfW;
      arr[base + 4] = h.pos.y + h.side.y * halfW;
      arr[base + 5] = h.pos.z + h.side.z * halfW;
    }
    posAttr.needsUpdate = true;
  };

  const sampleEndpointsAt = (rig, index) => {
    worldRight.copy(xAxis).applyQuaternion(rig.quaternion).normalize();
    for (const r of ribbons) {
      localOffset.set(r.sideSign * 0.52, -0.40, -2.02);
      worldPos.copy(localOffset).applyMatrix4(rig.matrixWorld);
      r.history[index].pos.copy(worldPos);
      r.history[index].side.copy(worldRight);
    }
  };

  return {
    ribbons,
    syncAll: () => ribbons.forEach(syncRibbon),
    sampleEndpointsAt,
    pushSample(rig) {
      for (const r of ribbons) {
        for (let i = TRAIL_POINTS - 1; i > 0; i--) {
          r.history[i].pos.copy(r.history[i - 1].pos);
          r.history[i].side.copy(r.history[i - 1].side);
        }
      }
      sampleEndpointsAt(rig, 0);
      ribbons.forEach(syncRibbon);
    },
  };
}

function buildGiftMeshes(group, { trackGeo, trackMat, m }) {
  const giftBoxGeo = trackGeo(new BoxGeometry(0.36, 0.30, 0.36));
  const giftRibbonXGeo = trackGeo(new BoxGeometry(0.385, 0.32, 0.08));
  const giftRibbonZGeo = trackGeo(new BoxGeometry(0.08, 0.32, 0.385));
  const giftBowGeo = trackGeo(new BoxGeometry(0.09, 0.05, 0.09));
  const chuteCanopyGeo = trackGeo(new SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const chuteCordGeo = trackGeo(new BoxGeometry(0.015, 0.46, 0.015));
  const giftHitGeo = trackGeo(new BoxGeometry(0.88, 1.05, 0.88));
  const chuteCreamMat = trackMat(new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.68, metalness: 0.02 }));
  const cordMat = trackMat(new MeshBasicMaterial({ color: '#f3e5c5' }));

  const palettes = [
    { box: m.crimsonMat, ribbon: m.brassBrightMat },
    { box: m.pineMat, ribbon: m.brassBrightMat },
    { box: m.brassBrightMat, ribbon: m.crimsonMat },
    { box: m.furMat, ribbon: m.crimsonMat },
    { box: m.giftNavyMat, ribbon: m.brassBrightMat },
  ];

  const fallingGifts = [];
  for (let i = 0; i < GIFT_POOL; i++) {
    const pal = palettes[i % palettes.length];
    const root = new Group(); root.visible = false;
    const boxGroup = new Group();
    const box = new Mesh(giftBoxGeo, pal.box); box.castShadow = true;
    const bow = new Mesh(giftBowGeo, pal.ribbon); bow.position.y = 0.17;
    boxGroup.add(box, new Mesh(giftRibbonXGeo, pal.ribbon), new Mesh(giftRibbonZGeo, pal.ribbon), bow);

    const chute = new Group(); chute.position.y = 0.55;
    const canopy = new Mesh(chuteCanopyGeo, chuteCreamMat); canopy.castShadow = true;
    chute.add(canopy);
    for (const [cx, cz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
      const cord = new Mesh(chuteCordGeo, cordMat);
      cord.position.set(cx * 0.72, -0.21, cz * 0.72); cord.rotation.z = cx * 0.88; cord.rotation.x = -cz * 0.88;
      chute.add(cord);
    }

    const giftHit = new Mesh(giftHitGeo, m.hitMat);
    giftHit.position.y = 0.25; giftHit.name = 'SapaHolidayGiftHitbox';
    root.add(boxGroup, chute, giftHit);
    group.add(root);
    fallingGifts.push({
      root, boxGroup, chute, hitMesh: giftHit,
      state: 'idle', age: 0, landAge: 0, groundY: 0.25,
      swayPhase: i * 1.43,
      spinSpeed: (i % 2 === 0 ? 1 : -1) * (0.95 + (i % 3) * 0.35),
      vel: new Vector3(),
    });
  }
  return fallingGifts;
}

function stepGiftInstance(gift, dt, { sampleSurface, onBurst, allowBurst }) {
  if (gift.state === 'idle') return;
  if (gift.state === 'falling') {
    gift.age += dt;
    const chuteOpen = MathUtils.smoothstep(gift.age, 0.16, 0.52);
    gift.chute.visible = chuteOpen > 0.02;
    gift.chute.scale.set(chuteOpen, chuteOpen * (0.9 + 0.1 * Math.sin(gift.age * 5)), chuteOpen);
    const targetFall = MathUtils.lerp(-2.4, -1.12, chuteOpen);
    gift.vel.y = MathUtils.lerp(gift.vel.y, targetFall, 1 - Math.exp(-dt * (chuteOpen > 0.3 ? 4.8 : 2.6)));
    gift.vel.x *= Math.exp(-dt * 0.55);
    gift.vel.z *= Math.exp(-dt * 0.55);
    gift.root.position.addScaledVector(gift.vel, dt);
    gift.root.rotation.z = Math.sin(gift.age * 3.1 + gift.swayPhase) * 0.24 * chuteOpen;
    gift.root.rotation.x = Math.cos(gift.age * 2.4 + gift.swayPhase) * 0.15 * chuteOpen;
    gift.boxGroup.rotation.y += gift.spinSpeed * dt;
    if (sampleSurface) {
      const s = sampleSurface(gift.root.position.x, gift.root.position.z);
      gift.groundY = (s !== null ? s : 0.06) + 0.16;
    }
    if (gift.root.position.y <= gift.groundY) {
      gift.root.position.y = gift.groundY;
      gift.root.rotation.set(0, gift.root.rotation.y, 0);
      gift.state = 'landed'; gift.landAge = 0;
    }
    return;
  }
  gift.landAge += dt;
  const collapse = 1 - MathUtils.smoothstep(gift.landAge, 0, 0.28);
  gift.chute.visible = collapse > 0.02;
  if (gift.chute.visible) {
    gift.chute.scale.set(collapse, collapse * 0.65, collapse);
    gift.chute.position.y = MathUtils.lerp(0.15, 0.55, collapse);
  } else {
    gift.chute.position.y = 0.55;
  }
  if (gift.landAge < 0.42) {
    const b = Math.sin((gift.landAge / 0.42) * Math.PI);
    gift.boxGroup.scale.set(1 + b * 0.18, 1 - b * 0.16, 1 + b * 0.18);
  } else {
    gift.boxGroup.scale.setScalar(1);
  }
  if (gift.landAge > GIFT_REST_DURATION - 0.35) {
    gift.root.scale.setScalar(Math.max(0.01, (GIFT_REST_DURATION - gift.landAge) / 0.35));
  }
  if (gift.landAge >= GIFT_REST_DURATION) {
    if (allowBurst) onBurst(gift.root.position);
    gift.state = 'idle'; gift.root.visible = false;
  }
}

function makeSpritePool(group, { trackMat, tex, count, life, colorFn, baseScale }) {
  return Array.from({ length: count }, (_, i) => {
    const mat = trackMat(new SpriteMaterial({
      map: tex, color: colorFn(i), transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
    }));
    const sprite = new Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    return { sprite, mat, age: life + 1, vel: new Vector3(), baseScale, twinkleOffset: i * 1.17 };
  });
}

function createSparkSystem(group, { trackMat, sparkleTex, goldTint, frostTint }) {
  const sparks = makeSpritePool(group, {
    trackMat, tex: sparkleTex, count: SPARK_COUNT, life: SPARK_LIFE,
    colorFn: i => (i % 3 === 0 ? frostTint : goldTint), baseScale: 0.36,
  });
  const upVec = new Vector3(0, 1, 0), emitSide = new Vector3();
  let nextSparkIdx = 0;

  const applyVisual = (spark, elapsed, boost) => {
    if (spark.age >= SPARK_LIFE) { spark.sprite.visible = false; spark.mat.opacity = 0; return; }
    const t = spark.age / SPARK_LIFE;
    const fade = MathUtils.smoothstep(t, 0, 0.08) * (1 - MathUtils.smoothstep(t, 0.16, 1));
    const twinkle = 0.78 + 0.22 * Math.sin(elapsed * 9.5 + spark.twinkleOffset);
    const scale = spark.baseScale * (1.12 - t * 0.52) * twinkle;
    spark.sprite.scale.set(scale, scale, 1);
    spark.mat.opacity = boost * fade * twinkle;
    spark.sprite.visible = spark.mat.opacity > 0.015;
  };

  return {
    spawnAt(origin, dir, { initialAge = 0, elapsed = 0, boost = 0.88 }) {
      const spark = sparks[nextSparkIdx];
      nextSparkIdx = (nextSparkIdx + 1) % SPARK_COUNT;
      const sideSign = nextSparkIdx % 2 === 0 ? 1 : -1;
      const spread = 0.44 + (nextSparkIdx % 4) * 0.09;
      emitSide.crossVectors(dir, upVec).normalize();
      spark.age = initialAge; spark.baseScale = 0.30 + (nextSparkIdx % 4) * 0.10;
      spark.vel.set(-dir.x * 0.26 + emitSide.x * sideSign * 0.11, -0.05 + ((nextSparkIdx % 3) - 1) * 0.08, -dir.z * 0.26 + emitSide.z * sideSign * 0.11);
      spark.sprite.position.set(
        origin.x - dir.x * 2.05 + emitSide.x * sideSign * spread + spark.vel.x * initialAge,
        origin.y - 0.32 + ((nextSparkIdx % 5) - 2) * 0.06 + spark.vel.y * initialAge,
        origin.z - dir.z * 2.05 + emitSide.z * sideSign * spread + spark.vel.z * initialAge,
      );
      spark.sprite.visible = true;
      applyVisual(spark, elapsed, boost);
    },
    step(dt, elapsed, boost) {
      for (const s of sparks) {
        if (s.age < SPARK_LIFE) { s.age += dt; s.sprite.position.addScaledVector(s.vel, dt); applyVisual(s, elapsed, boost); }
      }
    },
  };
}

function createGiftSystem(group, { trackGeo, trackMat, m, sampleSurface, goldTint, frostTint }) {
  const fallingGifts = buildGiftMeshes(group, { trackGeo, trackMat, m });
  const bursts = makeSpritePool(group, {
    trackMat, tex: m.sparkleTex, count: BURST_COUNT, life: BURST_LIFE,
    colorFn: i => (i % 2 === 0 ? goldTint : frostTint), baseScale: 0.42,
  });
  const upVec = new Vector3(0, 1, 0), emitSide = new Vector3();
  let nextBurstIdx = 0, nextGiftIdx = 0;

  const triggerBurst = origin => {
    for (let k = 0; k < 6; k++) {
      const b = bursts[nextBurstIdx];
      nextBurstIdx = (nextBurstIdx + 1) % BURST_COUNT;
      const angle = (k / 6) * Math.PI * 2 + (nextBurstIdx * 0.37);
      const speed = 0.65 + (k % 3) * 0.32;
      b.age = 0; b.baseScale = 0.38 + (k % 3) * 0.1;
      b.vel.set(Math.cos(angle) * speed, 0.95 + (k % 2) * 0.45, Math.sin(angle) * speed);
      b.sprite.position.set(origin.x, origin.y + 0.18, origin.z);
      b.sprite.scale.setScalar(b.baseScale); b.mat.opacity = 0.95; b.sprite.visible = true;
    }
  };

  return {
    fallingGifts,
    dropFrom(origin, dir, initialAge = 0) {
      const gift = fallingGifts[nextGiftIdx];
      nextGiftIdx = (nextGiftIdx + 1) % GIFT_POOL;
      emitSide.crossVectors(dir, upVec).normalize();
      const sideOffset = ((nextGiftIdx % 2 === 0) ? 1 : -1) * (0.30 + (nextGiftIdx % 3) * 0.14);
      gift.state = 'falling'; gift.age = 0; gift.landAge = 0;
      gift.root.position.set(origin.x - dir.x * 0.85 + emitSide.x * sideOffset, origin.y + 0.24, origin.z - dir.z * 0.85 + emitSide.z * sideOffset);
      gift.vel.set(dir.x * 0.42 + emitSide.x * sideOffset * 0.55, 0.58, dir.z * 0.42 + emitSide.z * sideOffset * 0.55);
      const sampled = sampleSurface ? sampleSurface(gift.root.position.x, gift.root.position.z) : null;
      gift.groundY = (sampled !== null ? sampled : 0.06) + 0.16;
      gift.root.rotation.set(0, nextGiftIdx * 0.9, 0); gift.root.scale.setScalar(1); gift.boxGroup.scale.setScalar(1);
      gift.chute.visible = true; gift.chute.scale.setScalar(0.01); gift.root.visible = true;
      if (initialAge > 0) {
        const steps = Math.max(1, Math.ceil(initialAge / 0.05));
        const stepDt = initialAge / steps;
        for (let s = 0; s < steps; s++) stepGiftInstance(gift, stepDt, { sampleSurface, onBurst: triggerBurst, allowBurst: false });
      }
    },
    step(dt) {
      for (const gift of fallingGifts) stepGiftInstance(gift, dt, { sampleSurface, onBurst: triggerBurst, allowBurst: true });
      for (const b of bursts) {
        if (b.age >= BURST_LIFE) continue;
        b.age += dt; b.vel.y -= 1.8 * dt; b.sprite.position.addScaledVector(b.vel, dt);
        const t = b.age / BURST_LIFE;
        const sc = b.baseScale * (1 - t * 0.72);
        b.sprite.scale.set(sc, sc, 1); b.mat.opacity = 0.92 * (1 - t);
        if (b.age >= BURST_LIFE) b.sprite.visible = false;
      }
    },
  };
}

function createRigTransformUpdater(flightCurve, rig) {
  const pos = new Vector3(), tangent = new Vector3(), nextTangent = new Vector3();
  const upVec = new Vector3(0, 1, 0), crossVec = new Vector3(), lookTarget = new Vector3();
  const rotMat = new Matrix4(), targetQuat = new Quaternion(), rollQuat = new Quaternion(), zAxis = new Vector3(0, 0, 1);

  return {
    tangent,
    computeAt(t, simTime) {
      const u = ((t % 1) + 1) % 1;
      flightCurve.getPointAt(u, pos);
      flightCurve.getTangentAt(u, tangent).normalize();
      flightCurve.getTangentAt((u + 0.016) % 1, nextTangent).normalize();
      crossVec.crossVectors(tangent, nextTangent);
      const bank = MathUtils.clamp(crossVec.y * 13.5, -0.46, 0.46);
      rig.position.set(pos.x, pos.y + Math.sin(simTime * 2.0) * 0.16, pos.z);
      lookTarget.copy(pos).add(tangent);
      rotMat.lookAt(lookTarget, pos, upVec);
      targetQuat.setFromRotationMatrix(rotMat);
      rollQuat.setFromAxisAngle(zAxis, -bank);
      rig.quaternion.copy(targetQuat).multiply(rollQuat);
      rig.updateMatrixWorld(true);
    },
  };
}

function seedSantaFlight({ phase, elapsed, mood, rig, flightCurve, computeRigAt, trail, sparks, gifts }) {
  const emitPos = new Vector3(), emitTang = new Vector3();
  for (let i = TRAIL_POINTS - 1; i >= 0; i--) {
    const pastAge = i * TRAIL_STEP;
    computeRigAt(((phase - pastAge * FLIGHT_SPEED) % 1 + 1) % 1, elapsed - pastAge);
    trail.sampleEndpointsAt(rig, i);
  }
  computeRigAt(phase, elapsed);
  trail.syncAll();
  for (let i = SPARK_COUNT - 1; i >= 1; i--) {
    const age = i * SPARK_INTERVAL;
    if (age >= SPARK_LIFE) continue;
    const pastPhase = ((phase - age * FLIGHT_SPEED) % 1 + 1) % 1;
    flightCurve.getPointAt(pastPhase, emitPos);
    flightCurve.getTangentAt(pastPhase, emitTang).normalize();
    sparks.spawnAt(emitPos, emitTang, { initialAge: age, elapsed, boost: mood.sparkBoost });
  }
  for (const pastAge of [2.6, 0.85]) {
    const pastPhase = ((phase - pastAge * FLIGHT_SPEED) % 1 + 1) % 1;
    flightCurve.getPointAt(pastPhase, emitPos);
    flightCurve.getTangentAt(pastPhase, emitTang).normalize();
    gifts.dropFrom(emitPos, emitTang, pastAge);
  }
}

export function createHolidaySanta3D(centerX, centerZ, options = {}) {
  const sampleSurface = typeof options?.sampleSurface === 'function' ? options.sampleSurface : null;
  const group = new Group();
  group.name = 'Sapa Asia 3D Seated Santa Sleigh';

  const geometries = new Set(), materials = new Set(), textures = new Set();
  const trackGeo = g => { geometries.add(g); return g; };
  const trackMat = mat => { materials.add(mat); return mat; };
  const trackTex = t => { textures.add(t); return t; };

  const m = createSantaAssets(trackTex, trackMat);
  const rig = new Group();
  rig.scale.setScalar(1.06);
  const { lanternHalos, lanternLight } = buildReinsAndLanterns(rig, trackGeo, m);
  const hitMesh = new Mesh(trackGeo(new BoxGeometry(2.55, 2.2, 6.4)), m.hitMat);
  hitMesh.position.set(0, 0.42, 0.85);
  hitMesh.name = 'SapaHolidaySantaHitbox';
  rig.add(hitMesh);
  group.add(rig);

  const state = { disposed: false, modelsReady: false, reindeer: [] };
  void loadPolyforkSantaTeam({ rig, state, m, trackGeo, trackMat }).catch(err => {
    console.warn('Gagal memuat model Santa 3D:', err);
  });

  const flightCurve = new CatmullRomCurve3([
    new Vector3(centerX - 10.4, 5.0, centerZ - 1.8), new Vector3(centerX - 3.6, 5.5, centerZ - 2.9),
    new Vector3(centerX + 3.4, 5.0, centerZ - 1.2), new Vector3(centerX + 2.8, 4.6, centerZ + 3.4),
    new Vector3(centerX - 4.2, 5.0, centerZ + 4.1), new Vector3(centerX - 10.8, 4.8, centerZ + 1.4),
  ], true, 'centripetal', 0.5);

  const goldTint = new Color('#ffd97d'), frostTint = new Color('#fffdf6');
  const trail = createTrailSystem(group, trackGeo, trackMat, m.ribbonTex);
  const sparks = createSparkSystem(group, { trackMat, sparkleTex: m.sparkleTex, goldTint, frostTint });
  const gifts = createGiftSystem(group, { trackGeo, trackMat, m, sampleSurface, goldTint, frostTint });
  const rigFlight = createRigTransformUpdater(flightCurve, rig);

  let phase = 0.14, elapsed = 0, emitTimer = 0, trailTimer = 0, dropTimer = 0.55;
  let mood = { lantern: 1.4, haloScale: 0.72, haloOpacity: 0.78, ribbonOpacity: 0.72, sparkBoost: 0.88 };

  const applySkyMood = nextMood => {
    mood = nextMood === 'malam'
      ? { lantern: 3.6, haloScale: 1.15, haloOpacity: 0.96, ribbonOpacity: 0.94, sparkBoost: 1.0 }
      : { lantern: 1.4, haloScale: 0.72, haloOpacity: 0.78, ribbonOpacity: 0.72, sparkBoost: 0.88 };
    lanternLight.intensity = mood.lantern;
    m.lanternHaloMat.opacity = mood.haloOpacity;
    for (const r of trail.ribbons) r.mat.opacity = mood.ribbonOpacity;
  };

  applySkyMood('pagi');
  seedSantaFlight({ phase, elapsed, mood, rig, flightCurve, computeRigAt: rigFlight.computeAt, trail, sparks, gifts });

  return {
    group, hitMesh, setSkyMood: applySkyMood,
    getActiveGiftHitMeshes: () => gifts.fallingGifts.filter(g => g.state !== 'idle' && g.root.visible).map(g => g.hitMesh),
    getPosition: target => target.copy(rig.position),
    update(dt) {
      const clamped = Math.min(0.06, dt);
      elapsed += clamped;
      phase = (phase + clamped * FLIGHT_SPEED) % 1;
      rigFlight.computeAt(phase, elapsed);

      const lanternPulse = mood.haloScale * (0.94 + 0.09 * Math.sin(elapsed * 7.2));
      for (const halo of lanternHalos) halo.scale.set(lanternPulse, lanternPulse, 1);
      for (const unit of state.reindeer) {
        unit.mixer?.update(clamped * 1.15);
        unit.root.position.y = unit.baseY + Math.sin(elapsed * 6.5 + unit.phase) * 0.08;
        if (unit.glowSprite) {
          const pulse = (mood.haloScale * 0.82) + 0.14 * Math.sin(elapsed * 6.5);
          unit.glowSprite.scale.set(pulse, pulse, 1);
        }
      }

      trailTimer += clamped;
      if (trailTimer >= TRAIL_STEP) { trailTimer %= TRAIL_STEP; trail.pushSample(rig); }
      else { trail.sampleEndpointsAt(rig, 0); trail.syncAll(); }
      emitTimer += clamped;
      while (emitTimer >= SPARK_INTERVAL) {
        emitTimer -= SPARK_INTERVAL;
        sparks.spawnAt(rig.position, rigFlight.tangent, { initialAge: 0, elapsed, boost: mood.sparkBoost });
      }
      dropTimer += clamped;
      if (dropTimer >= GIFT_DROP_INTERVAL) { dropTimer -= GIFT_DROP_INTERVAL; gifts.dropFrom(rig.position, rigFlight.tangent, 0); }
      sparks.step(clamped, elapsed, mood.sparkBoost);
      gifts.step(clamped);
    },
    dispose() {
      state.disposed = true;
      for (const unit of state.reindeer) unit.mixer?.stopAllAction();
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const mat of materials) mat.dispose();
    },
  };
}
