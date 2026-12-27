import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3,
  Color, ConeGeometry, CylinderGeometry, DataTexture, DoubleSide, ExtrudeGeometry,
  Group, LinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PointLight, Quaternion, Shape, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from './vendor/three.module.js';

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

function makeCandyCaneTexture() {
  const w = 32;
  const h = 32;
  const bytes = new Uint8Array(w * h * 4);
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      const stripe = ((row + col * 2) % 16) < 7;
      const idx = (row * w + col) * 4;
      bytes[idx] = stripe ? 210 : 255;
      bytes[idx + 1] = stripe ? 34 : 250;
      bytes[idx + 2] = stripe ? 32 : 244;
      bytes[idx + 3] = 255;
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
  const candyTex = trackTex(makeCandyCaneTexture());
  const sparkleTex = trackTex(makeSparkleTexture());
  const redGlowTex = trackTex(makeWarmGlowTexture(255, 76, 60));
  const lanternGlowTex = trackTex(makeWarmGlowTexture(255, 204, 96));
  const ribbonTex = trackTex(makeRibbonTexture());

  return {
    sparkleTex,
    ribbonTex,
    crimsonMat: std('#a8221c', 0.22, 0.14),
    crimsonRichMat: std('#871814', 0.30, 0.12),
    walnutMat: std('#3f2014', 0.44, 0.08),
    velvetMat: std('#6b141a', 0.72, 0.04),
    brassMat: std('#dfb04c', 0.22, 0.76),
    brassBrightMat: trackMat(new MeshStandardMaterial({
      color: '#fae08c', emissive: '#a66b14', emissiveIntensity: 0.22, roughness: 0.18, metalness: 0.72,
    })),
    furMat: std('#fffcf5', 0.78, 0.01),
    pineMat: std('#1a5a41', 0.62, 0.05),
    pineBrightMat: std('#247353', 0.56, 0.05),
    burlapMat: std('#9c7848', 0.88, 0.02),
    skinMat: std('#f5c6a5', 0.54, 0.02),
    cheekMat: std('#e68372', 0.62, 0.02),
    leatherMat: std('#1b1817', 0.42, 0.18),
    giftNavyMat: std('#21546e', 0.38, 0.12),
    giftPlumMat: std('#69345a', 0.42, 0.10),
    deerCoatMat: std('#7e4e2d', 0.70, 0.04),
    deerDarkMat: std('#5c361c', 0.74, 0.04),
    deerRuffMat: std('#d7be9a', 0.84, 0.02),
    deerInnerEarMat: std('#c48d76', 0.78, 0.02),
    hoofMat: std('#241710', 0.46, 0.14),
    antlerMat: std('#e2cea8', 0.58, 0.06),
    eyeMat: std('#121010', 0.14, 0.18),
    rudolphNoseMat: trackMat(new MeshBasicMaterial({ color: '#ff3428', toneMapped: false })),
    lanternGlassMat: trackMat(new MeshBasicMaterial({ color: '#fff3c4', toneMapped: false })),
    candyMat: trackMat(new MeshStandardMaterial({ map: candyTex, roughness: 0.32, metalness: 0.05 })),
    rudolphHaloMat: trackMat(new SpriteMaterial({
      map: redGlowTex, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false,
    })),
    lanternHaloMat: trackMat(new SpriteMaterial({
      map: lanternGlowTex, transparent: true, opacity: 0.82, depthWrite: false, toneMapped: false,
    })),
    hitMat: trackMat(new MeshBasicMaterial({
      transparent: true, opacity: 0, depthWrite: false, colorWrite: false,
    })),
  };
}

function createSleighFlankGeometries(trackGeo) {
  const outerShape = new Shape();
  outerShape.moveTo(-0.82, -0.02);
  outerShape.quadraticCurveTo(-0.96, 0.36, -0.82, 0.68);
  outerShape.quadraticCurveTo(-0.64, 0.72, -0.50, 0.50);
  outerShape.bezierCurveTo(-0.24, 0.28, 0.18, 0.24, 0.48, 0.40);
  outerShape.quadraticCurveTo(0.76, 0.56, 0.88, 0.44);
  outerShape.quadraticCurveTo(0.82, 0.14, 0.62, -0.02);
  outerShape.closePath();

  const sidePanelGeo = trackGeo(new ExtrudeGeometry(outerShape, {
    depth: 0.058, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.015, bevelSegments: 2, curveSegments: 20,
  }));
  sidePanelGeo.translate(0, 0, -0.029);

  const inlayShape = new Shape();
  inlayShape.moveTo(-0.64, 0.06);
  inlayShape.quadraticCurveTo(-0.74, 0.28, -0.62, 0.46);
  inlayShape.bezierCurveTo(-0.34, 0.26, 0.18, 0.22, 0.56, 0.34);
  inlayShape.quadraticCurveTo(0.64, 0.18, 0.52, 0.06);
  inlayShape.closePath();

  const inlayGeo = trackGeo(new ExtrudeGeometry(inlayShape, { depth: 0.022, bevelEnabled: false, curveSegments: 14 }));
  inlayGeo.translate(0, 0, -0.011);

  const topTrimGeo = trackGeo(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(0, 0.68, -0.82), new Vector3(0, 0.52, -0.52), new Vector3(0, 0.32, -0.14),
    new Vector3(0, 0.32, 0.26), new Vector3(0, 0.46, 0.64), new Vector3(0, 0.44, 0.88),
  ]), 30, 0.028, 8, false));

  const flourishGeo = trackGeo(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(0, 0.26, -0.52), new Vector3(0, 0.16, -0.26), new Vector3(0, 0.14, 0.10),
    new Vector3(0, 0.24, 0.42), new Vector3(0, 0.17, 0.50),
  ]), 22, 0.014, 6, false));

  const mainRunnerGeo = trackGeo(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(0, -0.16, -1.04), new Vector3(0, -0.24, -0.86), new Vector3(0, -0.27, -0.15),
    new Vector3(0, -0.26, 0.52), new Vector3(0, -0.14, 0.96), new Vector3(0, 0.12, 1.10),
    new Vector3(0, 0.29, 0.96), new Vector3(0, 0.20, 0.82), new Vector3(0, 0.11, 0.89),
  ]), 40, 0.028, 8, false));

  const upperRailGeo = trackGeo(new TubeGeometry(new CatmullRomCurve3([
    new Vector3(0, -0.18, -0.78), new Vector3(0, -0.19, 0.0), new Vector3(0, -0.17, 0.62), new Vector3(0, -0.02, 0.94),
  ]), 22, 0.016, 6, false));

  const strutSpecs = [
    [new Vector3(0, -0.26, -0.64), new Vector3(0, -0.11, -0.70), new Vector3(0, 0.05, -0.58)],
    [new Vector3(0, -0.26, -0.04), new Vector3(0, -0.10, 0.04), new Vector3(0, 0.04, -0.02)],
    [new Vector3(0, -0.23, 0.56), new Vector3(0, -0.08, 0.66), new Vector3(0, 0.07, 0.56)],
  ];
  const strutGeos = strutSpecs.map(pts => trackGeo(new TubeGeometry(new CatmullRomCurve3(pts), 12, 0.021, 6, false)));
  const finialGeo = trackGeo(new SphereGeometry(0.045, 10, 8));
  const rivetGeo = trackGeo(new SphereGeometry(0.015, 6, 6));
  return { sidePanelGeo, inlayGeo, topTrimGeo, flourishGeo, mainRunnerGeo, upperRailGeo, strutGeos, finialGeo, rivetGeo };
}

function buildSleighFlanks(sleigh, trackGeo, m) {
  const g = createSleighFlankGeometries(trackGeo);
  for (const side of [-1, 1]) {
    const panel = new Mesh(g.sidePanelGeo, m.crimsonMat);
    panel.rotation.y = -Math.PI / 2; panel.position.set(side * 0.42, 0, 0); panel.castShadow = true;
    sleigh.add(panel);

    const inlay = new Mesh(g.inlayGeo, m.walnutMat);
    inlay.rotation.y = -Math.PI / 2; inlay.position.set(side * 0.452, 0, 0);
    sleigh.add(inlay);

    const trim = new Mesh(g.topTrimGeo, m.brassBrightMat);
    trim.position.set(side * 0.426, 0.01, 0);
    sleigh.add(trim);

    const flourish = new Mesh(g.flourishGeo, m.brassBrightMat);
    flourish.position.set(side * 0.464, 0, 0);
    sleigh.add(flourish);

    for (const rz of [-0.56, -0.26, 0.04, 0.34]) {
      const stud = new Mesh(g.rivetGeo, m.brassBrightMat);
      stud.position.set(side * 0.466, 0.09, rz);
      sleigh.add(stud);
    }

    const runner = new Mesh(g.mainRunnerGeo, m.brassMat);
    runner.position.set(side * 0.42, 0, 0); runner.castShadow = true;
    sleigh.add(runner);

    const upperRail = new Mesh(g.upperRailGeo, m.brassBrightMat);
    upperRail.position.set(side * 0.42, 0, 0);
    sleigh.add(upperRail);

    for (const geo of g.strutGeos) {
      const strut = new Mesh(geo, m.brassMat);
      strut.position.set(side * 0.41, 0, 0);
      sleigh.add(strut);
    }

    const backFinial = new Mesh(g.finialGeo, m.brassBrightMat);
    backFinial.position.set(side * 0.43, 0.70, -0.84);
    const prowFinial = new Mesh(g.finialGeo, m.brassBrightMat);
    prowFinial.position.set(side * 0.43, 0.46, 0.88);
    sleigh.add(backFinial, prowFinial);
  }
}

function buildSleighBodyAndProw(sleigh, trackGeo, m) {
  const crossBraceGeo = trackGeo(new CylinderGeometry(0.019, 0.019, 0.84, 8));
  for (const cz of [-0.62, -0.02, 0.56]) {
    const brace = new Mesh(crossBraceGeo, m.brassMat);
    brace.rotation.z = Math.PI / 2; brace.position.set(0, -0.25, cz);
    sleigh.add(brace);
  }

  const floor = new Mesh(trackGeo(new BoxGeometry(0.84, 0.09, 1.48)), m.crimsonRichMat);
  floor.position.set(0, 0.02, -0.08); floor.castShadow = true;
  const footMat = new Mesh(trackGeo(new BoxGeometry(0.74, 0.03, 0.52)), m.walnutMat);
  footMat.position.set(0, 0.075, 0.36);
  const seatBase = new Mesh(trackGeo(new BoxGeometry(0.78, 0.16, 0.48)), m.velvetMat);
  seatBase.position.set(0, 0.14, 0.08);
  const seatRoll = new Mesh(trackGeo(new CylinderGeometry(0.068, 0.068, 0.78, 12)), m.velvetMat);
  seatRoll.rotation.z = Math.PI / 2; seatRoll.position.set(0, 0.18, 0.31);

  const prowLower = new Mesh(trackGeo(new BoxGeometry(0.84, 0.24, 0.08)), m.crimsonMat);
  prowLower.position.set(0, 0.14, 0.66); prowLower.rotation.x = 0.26; prowLower.castShadow = true;
  const prowUpper = new Mesh(trackGeo(new BoxGeometry(0.84, 0.26, 0.08)), m.crimsonMat);
  prowUpper.position.set(0, 0.34, 0.76); prowUpper.rotation.x = 0.54; prowUpper.castShadow = true;
  const prowCrownBar = new Mesh(trackGeo(new CylinderGeometry(0.042, 0.042, 0.88, 12)), m.brassBrightMat);
  prowCrownBar.rotation.z = Math.PI / 2; prowCrownBar.position.set(0, 0.45, 0.85);

  const wreath = new Mesh(trackGeo(new TorusGeometry(0.14, 0.042, 8, 16)), m.pineBrightMat);
  wreath.position.set(0, 0.24, 0.79); wreath.rotation.x = 0.38;
  const berryGeo = trackGeo(new SphereGeometry(0.025, 8, 6));
  for (const [bx, by] of [[0, 0.11], [-0.09, 0.05], [0.09, 0.05], [-0.07, -0.09], [0.07, -0.09]]) {
    const berry = new Mesh(berryGeo, m.crimsonMat);
    berry.position.set(bx, 0.24 + by, 0.835 - by * 0.2);
    sleigh.add(berry);
  }
  const wreathBow = new Mesh(trackGeo(new BoxGeometry(0.11, 0.05, 0.04)), m.brassBrightMat);
  wreathBow.position.set(0, 0.37, 0.85);

  const backRest = new Mesh(trackGeo(new BoxGeometry(0.84, 0.70, 0.085)), m.crimsonMat);
  backRest.position.set(0, 0.34, -0.80); backRest.rotation.x = -0.22; backRest.castShadow = true;
  const backInlay = new Mesh(trackGeo(new BoxGeometry(0.66, 0.50, 0.03)), m.velvetMat);
  backInlay.position.set(0, 0.35, -0.76); backInlay.rotation.x = -0.22;
  const backFurRoll = new Mesh(trackGeo(new CylinderGeometry(0.062, 0.062, 0.90, 14)), m.furMat);
  backFurRoll.rotation.z = Math.PI / 2; backFurRoll.position.set(0, 0.67, -0.87);

  sleigh.add(floor, footMat, seatBase, seatRoll, prowLower, prowUpper, prowCrownBar, wreath, wreathBow, backRest, backInlay, backFurRoll);
}

function buildSleighLanterns(sleigh, trackGeo, m) {
  const lanternHalos = [];
  const capGeo = trackGeo(new ConeGeometry(0.065, 0.068, 6));
  const baseGeo = trackGeo(new CylinderGeometry(0.052, 0.038, 0.032, 6));
  const glassGeo = trackGeo(new CylinderGeometry(0.048, 0.040, 0.11, 8));
  const ribGeo = trackGeo(new CylinderGeometry(0.007, 0.007, 0.12, 4));
  const bracketGeo = trackGeo(new CylinderGeometry(0.013, 0.013, 0.15, 6));

  for (const side of [-1, 1]) {
    const lGroup = new Group();
    lGroup.position.set(side * 0.45, 0.50, 0.86);
    const arm = new Mesh(bracketGeo, m.brassMat);
    arm.rotation.z = side * 0.65; arm.position.set(-side * 0.04, -0.05, -0.02);
    const cap = new Mesh(capGeo, m.brassMat); cap.position.y = 0.082;
    const base = new Mesh(baseGeo, m.brassMat); base.position.y = -0.070;
    const glass = new Mesh(glassGeo, m.lanternGlassMat);
    lGroup.add(arm, cap, base, glass);

    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new Mesh(ribGeo, m.brassMat);
      rib.position.set(Math.cos(a) * 0.048, 0, Math.sin(a) * 0.048);
      lGroup.add(rib);
    }

    const halo = new Sprite(m.lanternHaloMat);
    halo.scale.set(0.68, 0.68, 1);
    lGroup.add(halo);
    lanternHalos.push(halo);
    sleigh.add(lGroup);
  }

  const lanternLight = new PointLight('#ffd37a', 1.4, 8.5, 1.7);
  lanternLight.position.set(0, 0.56, 0.96);
  sleigh.add(lanternLight);
  return { lanternHalos, lanternLight };
}

function buildSleighCargo(sleigh, trackGeo, m) {
  const sack = new Mesh(trackGeo(new SphereGeometry(0.36, 16, 12)), m.pineMat);
  sack.scale.set(1.08, 0.96, 0.96); sack.position.set(-0.04, 0.36, -0.46); sack.castShadow = true;
  const burlapSack = new Mesh(trackGeo(new SphereGeometry(0.24, 12, 10)), m.burlapMat);
  burlapSack.scale.set(0.95, 1.05, 0.92); burlapSack.position.set(0.24, 0.34, -0.52); burlapSack.castShadow = true;
  const sackRuffle = new Mesh(trackGeo(new ConeGeometry(0.16, 0.16, 12)), m.pineBrightMat);
  sackRuffle.rotation.x = Math.PI; sackRuffle.position.set(-0.04, 0.68, -0.47);
  const sackTie = new Mesh(trackGeo(new TorusGeometry(0.11, 0.025, 8, 14)), m.brassBrightMat);
  sackTie.rotation.x = Math.PI / 2; sackTie.position.set(-0.04, 0.64, -0.47);

  const caneCurve = new CatmullRomCurve3([
    new Vector3(-0.24, 0.42, -0.50), new Vector3(-0.29, 0.72, -0.56), new Vector3(-0.30, 0.85, -0.60),
    new Vector3(-0.24, 0.91, -0.65), new Vector3(-0.18, 0.85, -0.68),
  ]);
  const candyCane = new Mesh(trackGeo(new TubeGeometry(caneCurve, 20, 0.028, 8, false)), m.candyMat);

  const miniTree = new Group();
  miniTree.position.set(0.26, 0.56, -0.58); miniTree.rotation.set(-0.18, 0, -0.15);
  const t1 = new Mesh(trackGeo(new ConeGeometry(0.13, 0.22, 8)), m.pineBrightMat);
  const t2 = new Mesh(trackGeo(new ConeGeometry(0.095, 0.18, 8)), m.pineBrightMat); t2.position.y = 0.12;
  const tStar = new Mesh(trackGeo(new SphereGeometry(0.032, 8, 6)), m.brassBrightMat); tStar.position.y = 0.23;
  miniTree.add(t1, t2, tStar);
  sleigh.add(sack, burlapSack, sackRuffle, sackTie, candyCane, miniTree);

  const cargoBowGeo = trackGeo(new TorusGeometry(0.042, 0.014, 6, 10));
  const miniGiftSpecs = [
    { pos: [-0.24, 0.52, -0.26], rot: [0.16, 0.38, 0.20], size: [0.20, 0.18, 0.20], mat: m.brassBrightMat, rib: m.crimsonMat },
    { pos: [0.22, 0.54, -0.32], rot: [-0.12, -0.32, -0.18], size: [0.19, 0.20, 0.19], mat: m.giftNavyMat, rib: m.brassBrightMat },
    { pos: [-0.01, 0.69, -0.32], rot: [0.10, 0.55, -0.08], size: [0.17, 0.16, 0.17], mat: m.furMat, rib: m.crimsonMat },
    { pos: [-0.15, 0.62, -0.58], rot: [-0.20, 0.25, 0.12], size: [0.16, 0.17, 0.16], mat: m.giftPlumMat, rib: m.brassBrightMat },
    { pos: [0.12, 0.64, -0.46], rot: [0.08, -0.45, 0.14], size: [0.15, 0.14, 0.15], mat: m.crimsonMat, rib: m.brassBrightMat },
  ];
  for (const spec of miniGiftSpecs) {
    const g = new Group();
    g.position.set(...spec.pos); g.rotation.set(...spec.rot);
    const b = new Mesh(trackGeo(new BoxGeometry(...spec.size)), spec.mat); b.castShadow = true;
    g.add(
      b,
      new Mesh(trackGeo(new BoxGeometry(spec.size[0] + 0.015, spec.size[1] + 0.015, 0.038)), spec.rib),
      new Mesh(trackGeo(new BoxGeometry(0.038, spec.size[1] + 0.015, spec.size[2] + 0.015)), spec.rib),
    );
    const bowA = new Mesh(cargoBowGeo, spec.rib);
    bowA.position.set(-0.032, spec.size[1] * 0.5 + 0.02, 0); bowA.rotation.set(0.2, 0.35, 0.5);
    const bowB = new Mesh(cargoBowGeo, spec.rib);
    bowB.position.set(0.032, spec.size[1] * 0.5 + 0.02, 0); bowB.rotation.set(0.2, -0.35, -0.5);
    g.add(bowA, bowB);
    sleigh.add(g);
  }
}

function buildSantaBody(santa, trackGeo, m) {
  const coatSkirt = new Mesh(trackGeo(new CylinderGeometry(0.21, 0.27, 0.16, 16)), m.crimsonMat);
  coatSkirt.position.y = 0.04;
  const torso = new Mesh(trackGeo(new CylinderGeometry(0.175, 0.245, 0.36, 16)), m.crimsonMat);
  torso.position.y = 0.20; torso.castShadow = true;
  const capelet = new Mesh(trackGeo(new CylinderGeometry(0.165, 0.255, 0.14, 16)), m.crimsonRichMat);
  capelet.position.y = 0.33;
  const capeTrim = new Mesh(trackGeo(new TorusGeometry(0.25, 0.028, 8, 18)), m.furMat);
  capeTrim.rotation.x = Math.PI / 2; capeTrim.position.y = 0.265;
  const placket = new Mesh(trackGeo(new BoxGeometry(0.075, 0.34, 0.065)), m.furMat);
  placket.position.set(0, 0.18, 0.19);
  const belt = new Mesh(trackGeo(new CylinderGeometry(0.228, 0.236, 0.072, 16)), m.leatherMat);
  belt.position.y = 0.12;
  const buckleFrame = new Mesh(trackGeo(new TorusGeometry(0.052, 0.015, 6, 4)), m.brassBrightMat);
  buckleFrame.rotation.z = Math.PI / 4; buckleFrame.position.set(0, 0.12, 0.238);
  const collar = new Mesh(trackGeo(new TorusGeometry(0.168, 0.052, 10, 18)), m.furMat);
  collar.rotation.x = Math.PI / 2; collar.position.y = 0.38;
  santa.add(coatSkirt, torso, capelet, capeTrim, placket, belt, buckleFrame, collar);

  for (const side of [-1, 1]) {
    const boot = new Mesh(trackGeo(new CapsuleGeometry(0.06, 0.11, 6, 8)), m.leatherMat);
    boot.rotation.x = Math.PI / 2 - 0.18; boot.position.set(side * 0.12, -0.05, 0.30);
    santa.add(boot);
  }
}

function buildSantaHeadAndHat(santa, trackGeo, m) {
  const head = new Mesh(trackGeo(new SphereGeometry(0.15, 16, 14)), m.skinMat);
  head.position.set(0, 0.50, 0.01); head.castShadow = true;
  santa.add(head);

  const specLensGeo = trackGeo(new TorusGeometry(0.036, 0.006, 6, 14));
  for (const side of [-1, 1]) {
    const cheek = new Mesh(trackGeo(new SphereGeometry(0.036, 8, 6)), m.cheekMat);
    cheek.position.set(side * 0.076, 0.48, 0.122);
    const eye = new Mesh(trackGeo(new SphereGeometry(0.016, 8, 6)), m.eyeMat);
    eye.position.set(side * 0.052, 0.515, 0.136);
    const brow = new Mesh(trackGeo(new CapsuleGeometry(0.013, 0.036, 4, 6)), m.furMat);
    brow.position.set(side * 0.054, 0.548, 0.138); brow.rotation.z = side * -1.42;
    const lens = new Mesh(specLensGeo, m.brassBrightMat);
    lens.position.set(side * 0.052, 0.508, 0.152);
    const beardSide = new Mesh(trackGeo(new SphereGeometry(0.095, 10, 8)), m.furMat);
    beardSide.scale.set(0.92, 1.1, 0.82); beardSide.position.set(side * 0.075, 0.42, 0.088);
    const stache = new Mesh(trackGeo(new CapsuleGeometry(0.028, 0.068, 5, 8)), m.furMat);
    stache.position.set(side * 0.058, 0.455, 0.148); stache.rotation.z = side * -1.24;
    santa.add(cheek, eye, brow, lens, beardSide, stache);
  }

  const specBridge = new Mesh(trackGeo(new CylinderGeometry(0.005, 0.005, 0.036, 6)), m.brassBrightMat);
  specBridge.rotation.z = Math.PI / 2; specBridge.position.set(0, 0.512, 0.154);
  const santaNose = new Mesh(trackGeo(new SphereGeometry(0.032, 10, 8)), m.cheekMat);
  santaNose.position.set(0, 0.492, 0.154);
  const beardCenter = new Mesh(trackGeo(new SphereGeometry(0.132, 12, 10)), m.furMat);
  beardCenter.scale.set(0.95, 1.25, 0.85); beardCenter.position.set(0, 0.38, 0.105);
  santa.add(specBridge, santaNose, beardCenter);

  const hatPivot = new Group();
  hatPivot.position.set(0, 0.59, 0);
  const hatBrim = new Mesh(trackGeo(new TorusGeometry(0.148, 0.046, 10, 18)), m.furMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.18;
  const hatCrown = new Mesh(trackGeo(new ConeGeometry(0.142, 0.24, 14)), m.crimsonMat);
  hatCrown.position.set(0, 0.11, -0.02); hatCrown.rotation.x = -0.35; hatCrown.castShadow = true;
  const hatSpine = new CatmullRomCurve3([
    new Vector3(0, 0.04, 0.0), new Vector3(0, 0.18, -0.06), new Vector3(0, 0.27, -0.18), new Vector3(0, 0.22, -0.33),
  ]);
  const hatTail = new Mesh(trackGeo(new TubeGeometry(hatSpine, 16, 0.072, 10, false)), m.crimsonMat);
  const hatPom = new Mesh(trackGeo(new SphereGeometry(0.062, 12, 10)), m.furMat);
  hatPom.position.set(0, 0.215, -0.36);
  hatPivot.add(hatBrim, hatCrown, hatTail, hatPom);
  santa.add(hatPivot);
  return hatPivot;
}

function buildSantaArms(santa, trackGeo, m) {
  const armGeo = trackGeo(new CapsuleGeometry(0.056, 0.20, 6, 10));
  const cuffGeo = trackGeo(new TorusGeometry(0.056, 0.024, 8, 12));
  const mittenGeo = trackGeo(new SphereGeometry(0.052, 10, 8));

  const makeArm = (side, rx, rz, yOff) => {
    const arm = new Group();
    arm.position.set(side * 0.22, 0.30, 0.08);
    const limb = new Mesh(armGeo, m.crimsonMat);
    limb.rotation.x = rx; limb.rotation.z = rz; limb.position.set(side * 0.02, yOff, 0.08);
    const cuff = new Mesh(cuffGeo, m.furMat); cuff.position.set(side * 0.04, yOff + 0.03, 0.20);
    const mitten = new Mesh(mittenGeo, m.leatherMat); mitten.position.set(side * 0.04, yOff + 0.04, 0.25);
    arm.add(limb, cuff, mitten);
    santa.add(arm);
    return arm;
  };
  makeArm(-1, 1.18, 0.20, -0.03);
  return makeArm(1, 1.15, -0.22, -0.02);
}

function createReindeerGeometries(trackGeo) {
  const antlerBeamCurve = new CatmullRomCurve3([
    new Vector3(0, 0, 0), new Vector3(0.055, 0.13, -0.02),
    new Vector3(0.115, 0.28, -0.08), new Vector3(0.145, 0.39, 0.01),
  ]);
  return {
    torso: trackGeo(new CapsuleGeometry(0.118, 0.36, 8, 12)),
    chest: trackGeo(new SphereGeometry(0.136, 12, 10)),
    rump: trackGeo(new SphereGeometry(0.124, 12, 10)),
    neck: trackGeo(new CylinderGeometry(0.060, 0.104, 0.32, 12)),
    crown: trackGeo(new SphereGeometry(0.088, 12, 10)),
    muzzle: trackGeo(new CylinderGeometry(0.038, 0.068, 0.19, 10)),
    ear: trackGeo(new ConeGeometry(0.034, 0.105, 6)),
    innerEar: trackGeo(new ConeGeometry(0.020, 0.075, 6)),
    tail: trackGeo(new ConeGeometry(0.048, 0.13, 8)),
    saddle: trackGeo(new CylinderGeometry(0.130, 0.130, 0.25, 14, 1, false, -Math.PI * 0.72, Math.PI * 1.44)),
    saddleTrim: trackGeo(new CylinderGeometry(0.132, 0.132, 0.28, 14, 1, false, -Math.PI * 0.75, Math.PI * 1.50)),
    upperLeg: trackGeo(new CapsuleGeometry(0.034, 0.16, 5, 8)),
    lowerLeg: trackGeo(new CylinderGeometry(0.021, 0.017, 0.19, 6)),
    hoof: trackGeo(new CylinderGeometry(0.024, 0.030, 0.048, 6)),
    collar: trackGeo(new TorusGeometry(0.102, 0.024, 8, 14)),
    breastStrap: trackGeo(new TorusGeometry(0.134, 0.015, 6, 14, Math.PI * 1.15)),
    bell: trackGeo(new SphereGeometry(0.032, 8, 6)),
    nose: trackGeo(new SphereGeometry(0.044, 10, 8)),
    eye: trackGeo(new SphereGeometry(0.015, 8, 6)),
    antlerBeam: trackGeo(new TubeGeometry(antlerBeamCurve, 14, 0.015, 6, false)),
    antlerBrow: trackGeo(new CylinderGeometry(0.007, 0.012, 0.11, 5)),
    antlerMid: trackGeo(new CylinderGeometry(0.008, 0.013, 0.15, 5)),
    antlerCrown: trackGeo(new CylinderGeometry(0.007, 0.011, 0.12, 5)),
  };
}

function buildReindeerHead(g, m, isRudolph) {
  const headGroup = new Group();
  headGroup.position.set(0, 0.34, 0.34);
  const crown = new Mesh(g.crown, m.deerCoatMat); crown.castShadow = true;
  const muzzle = new Mesh(g.muzzle, m.deerCoatMat);
  muzzle.rotation.x = Math.PI / 2 + 0.18; muzzle.position.set(0, -0.025, 0.115);
  headGroup.add(crown, muzzle);

  for (const side of [-1, 1]) {
    const ear = new Mesh(g.ear, m.deerCoatMat);
    ear.position.set(side * 0.074, 0.072, -0.03); ear.rotation.set(-0.22, 0, side * -0.74);
    const innerEar = new Mesh(g.innerEar, m.deerInnerEarMat);
    innerEar.position.set(side * 0.072, 0.068, -0.015); innerEar.rotation.set(-0.22, 0, side * -0.74);
    const eye = new Mesh(g.eye, m.eyeMat); eye.position.set(side * 0.064, 0.018, 0.064);
    const antlerSide = new Group();
    antlerSide.position.set(side * 0.042, 0.076, -0.015); antlerSide.scale.x = side;
    antlerSide.add(new Mesh(g.antlerBeam, m.antlerMat));
    for (const [geo, pos, rot] of [
      [g.antlerBrow, [0.04, 0.10, 0.045], [0.95, 0, -0.22]],
      [g.antlerMid, [0.08, 0.21, 0.03], [0.62, 0, -0.35]],
      [g.antlerCrown, [0.135, 0.34, -0.03], [-0.35, 0, -0.45]],
    ]) {
      const tine = new Mesh(geo, m.antlerMat);
      tine.position.set(...pos); tine.rotation.set(...rot);
      antlerSide.add(tine);
    }
    headGroup.add(ear, innerEar, eye, antlerSide);
  }

  const nose = new Mesh(g.nose, isRudolph ? m.rudolphNoseMat : m.hoofMat);
  nose.position.set(0, -0.032, 0.218);
  headGroup.add(nose);
  let glowSprite = null;
  if (isRudolph) {
    glowSprite = new Sprite(m.rudolphHaloMat);
    glowSprite.position.set(0, -0.032, 0.24);
    glowSprite.scale.set(0.62, 0.62, 1);
    headGroup.add(glowSprite);
  }
  return { headGroup, glowSprite };
}

function buildReindeerLegs(deer, g, m) {
  const legSpecs = [
    { lx: -0.082, lz: 0.175, front: true, sideBias: 0 },
    { lx: 0.082, lz: 0.175, front: true, sideBias: 0.38 },
    { lx: -0.082, lz: -0.175, front: false, sideBias: 0.22 },
    { lx: 0.082, lz: -0.175, front: false, sideBias: 0.58 },
  ];
  return legSpecs.map(spec => {
    const upperPivot = new Group();
    upperPivot.position.set(spec.lx, -0.04, spec.lz);
    const upper = new Mesh(g.upperLeg, m.deerCoatMat); upper.position.y = -0.085;
    const kneePivot = new Group(); kneePivot.position.y = -0.165;
    const lower = new Mesh(g.lowerLeg, m.deerDarkMat); lower.position.y = -0.09;
    const hoof = new Mesh(g.hoof, m.hoofMat); hoof.position.y = -0.19;
    kneePivot.add(lower, hoof);
    upperPivot.add(upper, kneePivot);
    deer.add(upperPivot);
    return { upperPivot, kneePivot, front: spec.front, sideBias: spec.sideBias };
  });
}

function buildReindeerSquad(rig, trackGeo, m) {
  const g = createReindeerGeometries(trackGeo);
  const specs = [
    { x: -0.36, z: 1.05, isRudolph: false, phaseOffset: 0.0, saddleMat: m.pineMat },
    { x: 0.36, z: 1.05, isRudolph: false, phaseOffset: 0.45, saddleMat: m.crimsonMat },
    { x: -0.34, z: 2.15, isRudolph: false, phaseOffset: 0.95, saddleMat: m.crimsonMat },
    { x: 0.34, z: 2.15, isRudolph: false, phaseOffset: 1.40, saddleMat: m.pineMat },
    { x: -0.30, z: 3.25, isRudolph: false, phaseOffset: 1.90, saddleMat: m.pineMat },
    { x: 0.30, z: 3.25, isRudolph: true, phaseOffset: 2.35, saddleMat: m.crimsonMat },
  ];

  const reindeerUnits = specs.map(({ x, z, isRudolph, phaseOffset, saddleMat }) => {
    const deer = new Group();
    deer.position.set(x, 0.08, z);
    const body = new Mesh(g.torso, m.deerCoatMat); body.rotation.x = Math.PI / 2; body.castShadow = true;
    const chest = new Mesh(g.chest, m.deerRuffMat); chest.scale.set(0.94, 1.0, 1.08); chest.position.set(0, -0.01, 0.17);
    const rump = new Mesh(g.rump, m.deerDarkMat); rump.scale.set(0.94, 0.96, 1.06); rump.position.set(0, 0.01, -0.17);
    const saddleTrim = new Mesh(g.saddleTrim, m.brassBrightMat);
    saddleTrim.rotation.set(Math.PI / 2, Math.PI, 0); saddleTrim.position.set(0, 0.012, -0.01);
    const saddle = new Mesh(g.saddle, saddleMat);
    saddle.rotation.set(Math.PI / 2, Math.PI, 0); saddle.position.set(0, 0.018, -0.01);
    const breastStrap = new Mesh(g.breastStrap, m.leatherMat);
    breastStrap.rotation.set(Math.PI / 2, 0, -0.08); breastStrap.position.set(0, 0.02, 0.16);
    const tail = new Mesh(g.tail, m.furMat); tail.rotation.x = -0.78; tail.position.set(0, 0.09, -0.31);
    const neck = new Mesh(g.neck, m.deerCoatMat); neck.position.set(0, 0.19, 0.25); neck.rotation.x = 0.34; neck.castShadow = true;
    const collar = new Mesh(g.collar, m.crimsonMat); collar.position.set(0, 0.14, 0.23); collar.rotation.x = Math.PI / 2 + 0.34;
    deer.add(body, chest, rump, saddleTrim, saddle, breastStrap, tail, neck, collar);

    for (const [bx, by, bz] of [[0, 0.04, 0.32], [-0.075, 0.08, 0.29], [0.075, 0.08, 0.29]]) {
      const bell = new Mesh(g.bell, m.brassBrightMat); bell.position.set(bx, by, bz); deer.add(bell);
    }
    const { headGroup, glowSprite } = buildReindeerHead(g, m, isRudolph);
    deer.add(headGroup);
    const legs = buildReindeerLegs(deer, g, m);
    rig.add(deer);
    return { deer, headGroup, legs, baseY: 0.08, phaseOffset, glowSprite };
  });

  for (const side of [-1, 1]) {
    const reinCurve = new CatmullRomCurve3([
      new Vector3(side * 0.25, 0.56, -0.20), new Vector3(side * 0.36, 0.25, 0.46),
      new Vector3(side * 0.36, 0.24, 1.28), new Vector3(side * 0.35, 0.16, 1.78),
      new Vector3(side * 0.34, 0.24, 2.38), new Vector3(side * 0.32, 0.16, 2.86),
      new Vector3(side * 0.30, 0.25, 3.48),
    ]);
    rig.add(new Mesh(trackGeo(new TubeGeometry(reinCurve, 38, 0.012, 6, false)), m.brassBrightMat));
  }
  return reindeerUnits;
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
  const localOffset = new Vector3();
  const worldPos = new Vector3();
  const worldRight = new Vector3();
  const xAxis = new Vector3(1, 0, 0);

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
      localOffset.set(r.sideSign * 0.42, -0.22, -1.68);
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
  const giftBowGeo = trackGeo(new TorusGeometry(0.072, 0.022, 6, 10));
  const chuteCanopyGeo = trackGeo(new SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const chuteRimGeo = trackGeo(new TorusGeometry(0.33, 0.022, 6, 14));
  const chuteCordGeo = trackGeo(new CylinderGeometry(0.009, 0.009, 0.46, 5));
  const giftHitGeo = trackGeo(new BoxGeometry(0.88, 1.05, 0.88));
  const chuteCreamMat = trackMat(new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.68, metalness: 0.02 }));
  const chuteRedRimMat = trackMat(new MeshStandardMaterial({ color: '#b52a24', roughness: 0.42, metalness: 0.08 }));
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
    const bowA = new Mesh(giftBowGeo, pal.ribbon); bowA.position.set(-0.052, 0.18, 0); bowA.rotation.set(0.2, 0.4, 0.5);
    const bowB = new Mesh(giftBowGeo, pal.ribbon); bowB.position.set(0.052, 0.18, 0); bowB.rotation.set(0.2, -0.4, -0.5);
    boxGroup.add(box, new Mesh(giftRibbonXGeo, pal.ribbon), new Mesh(giftRibbonZGeo, pal.ribbon), bowA, bowB);

    const chute = new Group(); chute.position.y = 0.55;
    const canopy = new Mesh(chuteCanopyGeo, chuteCreamMat); canopy.castShadow = true;
    const rim = new Mesh(chuteRimGeo, chuteRedRimMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.02;
    chute.add(canopy, rim);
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
  const upVec = new Vector3(0, 1, 0);
  const emitSide = new Vector3();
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
      const spread = 0.40 + (nextSparkIdx % 4) * 0.09;
      emitSide.crossVectors(dir, upVec).normalize();
      spark.age = initialAge; spark.baseScale = 0.30 + (nextSparkIdx % 4) * 0.10;
      spark.vel.set(-dir.x * 0.26 + emitSide.x * sideSign * 0.11, -0.05 + ((nextSparkIdx % 3) - 1) * 0.08, -dir.z * 0.26 + emitSide.z * sideSign * 0.11);
      spark.sprite.position.set(
        origin.x - dir.x * 1.95 + emitSide.x * sideSign * spread + spark.vel.x * initialAge,
        origin.y - 0.26 + ((nextSparkIdx % 5) - 2) * 0.06 + spark.vel.y * initialAge,
        origin.z - dir.z * 1.95 + emitSide.z * sideSign * spread + spark.vel.z * initialAge,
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
  const upVec = new Vector3(0, 1, 0);
  const emitSide = new Vector3();
  let nextBurstIdx = 0;
  let nextGiftIdx = 0;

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

function animateSleighTeam({ elapsed, moodHaloScale, hatPivot, rightArm, lanternHalos, reindeerUnits }) {
  hatPivot.rotation.z = Math.sin(elapsed * 4.2) * 0.065;
  hatPivot.rotation.x = Math.cos(elapsed * 3.6) * 0.045;
  rightArm.rotation.x = Math.sin(elapsed * 3.1) * 0.12;
  const lanternPulse = moodHaloScale * (0.94 + 0.09 * Math.sin(elapsed * 7.2));
  for (const halo of lanternHalos) halo.scale.set(lanternPulse, lanternPulse, 1);

  for (const unit of reindeerUnits) {
    const gallop = elapsed * 8.2 + unit.phaseOffset;
    unit.deer.position.y = unit.baseY + Math.sin(gallop) * 0.105;
    unit.deer.rotation.x = Math.cos(gallop) * 0.14;
    unit.headGroup.rotation.x = -Math.cos(gallop) * 0.09;
    for (const leg of unit.legs) {
      const g = gallop + leg.sideBias;
      leg.upperPivot.rotation.x = leg.front ? Math.sin(g) * 0.78 : -Math.sin(g) * 0.74;
      leg.kneePivot.rotation.x = leg.front ? Math.max(0, -Math.cos(g)) * 0.88 : -Math.max(0, Math.cos(g)) * 0.76;
    }
    if (unit.glowSprite) {
      const pulse = (moodHaloScale * 0.80) + 0.14 * Math.sin(elapsed * 6.5);
      unit.glowSprite.scale.set(pulse, pulse, 1);
    }
  }
}

function assembleSantaRig(group, trackGeo, m) {
  const rig = new Group();
  rig.scale.setScalar(1.26);

  const sleigh = new Group();
  sleigh.position.set(0, 0, -0.65);
  buildSleighFlanks(sleigh, trackGeo, m);
  buildSleighBodyAndProw(sleigh, trackGeo, m);
  const { lanternHalos, lanternLight } = buildSleighLanterns(sleigh, trackGeo, m);
  buildSleighCargo(sleigh, trackGeo, m);

  const santa = new Group();
  santa.position.set(0, 0.24, 0.12);
  buildSantaBody(santa, trackGeo, m);
  const hatPivot = buildSantaHeadAndHat(santa, trackGeo, m);
  const rightArm = buildSantaArms(santa, trackGeo, m);
  sleigh.add(santa);
  rig.add(sleigh);

  const reindeerUnits = buildReindeerSquad(rig, trackGeo, m);
  const hitMesh = new Mesh(trackGeo(new BoxGeometry(2.55, 1.85, 6.2)), m.hitMat);
  hitMesh.position.set(0, 0.34, 1.12); hitMesh.name = 'SapaHolidaySantaHitbox';
  rig.add(hitMesh);
  group.add(rig);
  return { rig, hitMesh, lanternHalos, lanternLight, hatPivot, rightArm, reindeerUnits };
}

function seedSantaFlight({ phase, elapsed, mood, rig, flightCurve, computeRigAt, trail, sparks, gifts }) {
  const emitPos = new Vector3();
  const emitTang = new Vector3();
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

export function createHolidaySanta3D(centerX, centerZ, options = {}) {
  const sampleSurface = typeof options?.sampleSurface === 'function' ? options.sampleSurface : null;
  const group = new Group();
  group.name = 'Sapa Asia 3D Heirloom Santa Sleigh';

  const geometries = [], materials = [], textures = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = mat => { materials.push(mat); return mat; };
  const trackTex = t => { textures.push(t); return t; };

  const m = createSantaAssets(trackTex, trackMat);
  const { rig, hitMesh, lanternHalos, lanternLight, hatPivot, rightArm, reindeerUnits } = assembleSantaRig(group, trackGeo, m);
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
  animateSleighTeam({ elapsed, moodHaloScale: mood.haloScale, hatPivot, rightArm, lanternHalos, reindeerUnits });

  return {
    group, hitMesh, setSkyMood: applySkyMood,
    getActiveGiftHitMeshes: () => gifts.fallingGifts.filter(g => g.state !== 'idle' && g.root.visible).map(g => g.hitMesh),
    getPosition: target => target.copy(rig.position),
    update(dt) {
      const clamped = Math.min(0.06, dt);
      elapsed += clamped;
      phase = (phase + clamped * FLIGHT_SPEED) % 1;
      rigFlight.computeAt(phase, elapsed);
      animateSleighTeam({ elapsed, moodHaloScale: mood.haloScale, hatPivot, rightArm, lanternHalos, reindeerUnits });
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
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const mat of materials) mat.dispose();
    },
  };
}
