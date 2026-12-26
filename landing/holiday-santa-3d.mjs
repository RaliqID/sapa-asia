import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3,
  Color, ConeGeometry, CylinderGeometry, DataTexture, DoubleSide, ExtrudeGeometry,
  Group, LinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PointLight, Quaternion, Shape, SphereGeometry, Sprite,
  SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3,
} from './vendor/three.module.js';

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

export function createHolidaySanta3D(centerX, centerZ, options = {}) {
  const sampleSurface = typeof options?.sampleSurface === 'function' ? options.sampleSurface : null;
  const group = new Group();
  group.name = 'Sapa Asia 3D Heirloom Santa Sleigh';

  const geometries = [];
  const materials = [];
  const textures = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };
  const trackTex = t => { textures.push(t); return t; };

  // Heirloom handcrafted miniature diorama materials
  const crimsonMat = trackMat(new MeshStandardMaterial({ color: '#a8221c', roughness: 0.22, metalness: 0.14 }));
  const crimsonRichMat = trackMat(new MeshStandardMaterial({ color: '#871814', roughness: 0.30, metalness: 0.12 }));
  const walnutMat = trackMat(new MeshStandardMaterial({ color: '#3f2014', roughness: 0.44, metalness: 0.08 }));
  const velvetMat = trackMat(new MeshStandardMaterial({ color: '#6b141a', roughness: 0.72, metalness: 0.04 }));
  const brassMat = trackMat(new MeshStandardMaterial({ color: '#dfb04c', roughness: 0.22, metalness: 0.76 }));
  const brassBrightMat = trackMat(new MeshStandardMaterial({
    color: '#fae08c',
    emissive: '#a66b14',
    emissiveIntensity: 0.22,
    roughness: 0.18,
    metalness: 0.72,
  }));
  const furMat = trackMat(new MeshStandardMaterial({ color: '#fffcf5', roughness: 0.78, metalness: 0.01 }));
  const pineMat = trackMat(new MeshStandardMaterial({ color: '#1a5a41', roughness: 0.62, metalness: 0.05 }));
  const pineBrightMat = trackMat(new MeshStandardMaterial({ color: '#247353', roughness: 0.56, metalness: 0.05 }));
  const burlapMat = trackMat(new MeshStandardMaterial({ color: '#9c7848', roughness: 0.88, metalness: 0.02 }));
  const skinMat = trackMat(new MeshStandardMaterial({ color: '#f5c6a5', roughness: 0.54, metalness: 0.02 }));
  const cheekMat = trackMat(new MeshStandardMaterial({ color: '#e68372', roughness: 0.62, metalness: 0.02 }));
  const leatherMat = trackMat(new MeshStandardMaterial({ color: '#1b1817', roughness: 0.42, metalness: 0.18 }));
  const giftNavyMat = trackMat(new MeshStandardMaterial({ color: '#21546e', roughness: 0.38, metalness: 0.12 }));
  const giftPlumMat = trackMat(new MeshStandardMaterial({ color: '#69345a', roughness: 0.42, metalness: 0.10 }));
  const deerCoatMat = trackMat(new MeshStandardMaterial({ color: '#7e4e2d', roughness: 0.70, metalness: 0.04 }));
  const deerDarkMat = trackMat(new MeshStandardMaterial({ color: '#5c361c', roughness: 0.74, metalness: 0.04 }));
  const deerRuffMat = trackMat(new MeshStandardMaterial({ color: '#d7be9a', roughness: 0.84, metalness: 0.02 }));
  const deerInnerEarMat = trackMat(new MeshStandardMaterial({ color: '#c48d76', roughness: 0.78, metalness: 0.02 }));
  const hoofMat = trackMat(new MeshStandardMaterial({ color: '#241710', roughness: 0.46, metalness: 0.14 }));
  const antlerMat = trackMat(new MeshStandardMaterial({ color: '#e2cea8', roughness: 0.58, metalness: 0.06 }));
  const eyeMat = trackMat(new MeshStandardMaterial({ color: '#121010', roughness: 0.14, metalness: 0.18 }));
  const rudolphNoseMat = trackMat(new MeshBasicMaterial({ color: '#ff3428', toneMapped: false }));
  const lanternGlassMat = trackMat(new MeshBasicMaterial({ color: '#fff3c4', toneMapped: false }));

  const candyTex = trackTex(makeCandyCaneTexture());
  const candyMat = trackMat(new MeshStandardMaterial({ map: candyTex, roughness: 0.32, metalness: 0.05 }));

  const sparkleTex = trackTex(makeSparkleTexture());
  const redGlowTex = trackTex(makeWarmGlowTexture(255, 76, 60));
  const lanternGlowTex = trackTex(makeWarmGlowTexture(255, 204, 96));
  const ribbonTex = trackTex(makeRibbonTexture());

  const rudolphHaloMat = trackMat(new SpriteMaterial({
    map: redGlowTex,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    toneMapped: false,
  }));
  const lanternHaloMat = trackMat(new SpriteMaterial({
    map: lanternGlowTex,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    toneMapped: false,
  }));

  // Main articulated flight rig (+Z = forward, -Z = rear)
  const rig = new Group();
  rig.scale.setScalar(1.26);

  // ==============================================================
  // 1. ORNATE BAROQUE CRIMSON, WALNUT & GILDED BRASS SLEIGH
  // ==============================================================
  const sleigh = new Group();
  sleigh.position.set(0, 0, -0.65);

  // Sculpted S-curve outer flank silhouette (Shape X -> +Z forward, Shape Y -> +Y up)
  const outerShape = new Shape();
  outerShape.moveTo(-0.82, -0.02);
  outerShape.quadraticCurveTo(-0.96, 0.36, -0.82, 0.68); // royal high flared backrest
  outerShape.quadraticCurveTo(-0.64, 0.72, -0.50, 0.50);
  outerShape.bezierCurveTo(-0.24, 0.28, 0.18, 0.24, 0.48, 0.40); // scooped waist
  outerShape.quadraticCurveTo(0.76, 0.56, 0.88, 0.44); // swan-neck prow crest
  outerShape.quadraticCurveTo(0.82, 0.14, 0.62, -0.02);
  outerShape.closePath();

  const sidePanelGeo = trackGeo(new ExtrudeGeometry(outerShape, {
    depth: 0.058,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 20,
  }));
  sidePanelGeo.translate(0, 0, -0.029);

  // Recessed walnut wood side inlay panel
  const inlayShape = new Shape();
  inlayShape.moveTo(-0.64, 0.06);
  inlayShape.quadraticCurveTo(-0.74, 0.28, -0.62, 0.46);
  inlayShape.bezierCurveTo(-0.34, 0.26, 0.18, 0.22, 0.56, 0.34);
  inlayShape.quadraticCurveTo(0.64, 0.18, 0.52, 0.06);
  inlayShape.closePath();

  const inlayGeo = trackGeo(new ExtrudeGeometry(inlayShape, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 14,
  }));
  inlayGeo.translate(0, 0, -0.011);

  // Gilded brass top rail trim hugging the side silhouette
  const topTrimCurve = new CatmullRomCurve3([
    new Vector3(0, 0.68, -0.82),
    new Vector3(0, 0.52, -0.52),
    new Vector3(0, 0.32, -0.14),
    new Vector3(0, 0.32, 0.26),
    new Vector3(0, 0.46, 0.64),
    new Vector3(0, 0.44, 0.88),
  ]);
  const topTrimGeo = trackGeo(new TubeGeometry(topTrimCurve, 30, 0.028, 8, false));

  // Baroque gilded C-scroll filigree flourish along each flank
  const flourishCurveA = new CatmullRomCurve3([
    new Vector3(0, 0.26, -0.52),
    new Vector3(0, 0.16, -0.26),
    new Vector3(0, 0.14, 0.10),
    new Vector3(0, 0.24, 0.42),
    new Vector3(0, 0.17, 0.50),
  ]);
  const flourishGeoA = trackGeo(new TubeGeometry(flourishCurveA, 22, 0.014, 6, false));

  // Double-rail gilded brass runners with extravagant front spiral & rear curl
  const mainRunnerCurve = new CatmullRomCurve3([
    new Vector3(0, -0.16, -1.04),
    new Vector3(0, -0.24, -0.86),
    new Vector3(0, -0.27, -0.15),
    new Vector3(0, -0.26, 0.52),
    new Vector3(0, -0.14, 0.96),
    new Vector3(0, 0.12, 1.10),
    new Vector3(0, 0.29, 0.96),
    new Vector3(0, 0.20, 0.82),
    new Vector3(0, 0.11, 0.89),
  ]);
  const mainRunnerGeo = trackGeo(new TubeGeometry(mainRunnerCurve, 40, 0.028, 8, false));

  const upperRailCurve = new CatmullRomCurve3([
    new Vector3(0, -0.18, -0.78),
    new Vector3(0, -0.19, 0.0),
    new Vector3(0, -0.17, 0.62),
    new Vector3(0, -0.02, 0.94),
  ]);
  const upperRailGeo = trackGeo(new TubeGeometry(upperRailCurve, 22, 0.016, 6, false));

  // Sculpted S-curved brass struts
  const strutSpecs = [
    [new Vector3(0, -0.26, -0.64), new Vector3(0, -0.11, -0.70), new Vector3(0, 0.05, -0.58)],
    [new Vector3(0, -0.26, -0.04), new Vector3(0, -0.10, 0.04), new Vector3(0, 0.04, -0.02)],
    [new Vector3(0, -0.23, 0.56), new Vector3(0, -0.08, 0.66), new Vector3(0, 0.07, 0.56)],
  ];
  const strutGeos = strutSpecs.map(pts => trackGeo(new TubeGeometry(new CatmullRomCurve3(pts), 12, 0.021, 6, false)));
  const finialGeo = trackGeo(new SphereGeometry(0.045, 10, 8));
  const rivetGeo = trackGeo(new SphereGeometry(0.015, 6, 6));

  for (const side of [-1, 1]) {
    const panel = new Mesh(sidePanelGeo, crimsonMat);
    panel.rotation.y = -Math.PI / 2;
    panel.position.set(side * 0.42, 0, 0);
    panel.castShadow = true;
    sleigh.add(panel);

    const inlay = new Mesh(inlayGeo, walnutMat);
    inlay.rotation.y = -Math.PI / 2;
    inlay.position.set(side * 0.452, 0, 0);
    sleigh.add(inlay);

    const trim = new Mesh(topTrimGeo, brassBrightMat);
    trim.position.set(side * 0.426, 0.01, 0);
    sleigh.add(trim);

    const flourish = new Mesh(flourishGeoA, brassBrightMat);
    flourish.position.set(side * 0.464, 0, 0);
    sleigh.add(flourish);

    // Tiny golden brass studs along the side beltline
    for (const rz of [-0.56, -0.26, 0.04, 0.34]) {
      const stud = new Mesh(rivetGeo, brassBrightMat);
      stud.position.set(side * 0.466, 0.09, rz);
      sleigh.add(stud);
    }

    const runner = new Mesh(mainRunnerGeo, brassMat);
    runner.position.set(side * 0.42, 0, 0);
    runner.castShadow = true;
    sleigh.add(runner);

    const upperRail = new Mesh(upperRailGeo, brassBrightMat);
    upperRail.position.set(side * 0.42, 0, 0);
    sleigh.add(upperRail);

    for (const geo of strutGeos) {
      const strut = new Mesh(geo, brassMat);
      strut.position.set(side * 0.41, 0, 0);
      sleigh.add(strut);
    }

    // Ornate brass corner finials at backrest crest & prow tip
    const backFinial = new Mesh(finialGeo, brassBrightMat);
    backFinial.position.set(side * 0.43, 0.70, -0.84);
    sleigh.add(backFinial);

    const prowFinial = new Mesh(finialGeo, brassBrightMat);
    prowFinial.position.set(side * 0.43, 0.46, 0.88);
    sleigh.add(prowFinial);
  }

  // Cross-braces, lacquered hull floor, plush tufted velvet bench & backrest
  const crossBraceGeo = trackGeo(new CylinderGeometry(0.019, 0.019, 0.84, 8));
  for (const cz of [-0.62, -0.02, 0.56]) {
    const brace = new Mesh(crossBraceGeo, brassMat);
    brace.rotation.z = Math.PI / 2;
    brace.position.set(0, -0.25, cz);
    sleigh.add(brace);
  }

  const floor = new Mesh(trackGeo(new BoxGeometry(0.84, 0.09, 1.48)), crimsonRichMat);
  floor.position.set(0, 0.02, -0.08);
  floor.castShadow = true;
  sleigh.add(floor);

  const footMat = new Mesh(trackGeo(new BoxGeometry(0.74, 0.03, 0.52)), walnutMat);
  footMat.position.set(0, 0.075, 0.36);
  sleigh.add(footMat);

  // Plush tufted seat + cushion roll
  const seatBase = new Mesh(trackGeo(new BoxGeometry(0.78, 0.16, 0.48)), velvetMat);
  seatBase.position.set(0, 0.14, 0.08);
  sleigh.add(seatBase);

  const seatRoll = new Mesh(trackGeo(new CylinderGeometry(0.068, 0.068, 0.78, 12)), velvetMat);
  seatRoll.rotation.z = Math.PI / 2;
  seatRoll.position.set(0, 0.18, 0.31);
  sleigh.add(seatRoll);

  // Curved multi-segment swan-neck prow apron
  const prowLower = new Mesh(trackGeo(new BoxGeometry(0.84, 0.24, 0.08)), crimsonMat);
  prowLower.position.set(0, 0.14, 0.66);
  prowLower.rotation.x = 0.26;
  prowLower.castShadow = true;
  sleigh.add(prowLower);

  const prowUpper = new Mesh(trackGeo(new BoxGeometry(0.84, 0.26, 0.08)), crimsonMat);
  prowUpper.position.set(0, 0.34, 0.76);
  prowUpper.rotation.x = 0.54;
  prowUpper.castShadow = true;
  sleigh.add(prowUpper);

  const prowCrownBar = new Mesh(trackGeo(new CylinderGeometry(0.042, 0.042, 0.88, 12)), brassBrightMat);
  prowCrownBar.rotation.z = Math.PI / 2;
  prowCrownBar.position.set(0, 0.45, 0.85);
  sleigh.add(prowCrownBar);

  // Festive evergreen holly wreath + red berries mounted on front prow!
  const wreath = new Mesh(trackGeo(new TorusGeometry(0.14, 0.042, 8, 16)), pineBrightMat);
  wreath.position.set(0, 0.24, 0.79);
  wreath.rotation.x = 0.38;
  sleigh.add(wreath);

  const berryGeo = trackGeo(new SphereGeometry(0.025, 8, 6));
  for (const [bx, by] of [[0, 0.11], [-0.09, 0.05], [0.09, 0.05], [-0.07, -0.09], [0.07, -0.09]]) {
    const berry = new Mesh(berryGeo, crimsonMat);
    berry.position.set(bx, 0.24 + by, 0.835 - by * 0.2);
    sleigh.add(berry);
  }
  const wreathBow = new Mesh(trackGeo(new BoxGeometry(0.11, 0.05, 0.04)), brassBrightMat);
  wreathBow.position.set(0, 0.37, 0.85);
  sleigh.add(wreathBow);

  // High curved royal backrest + plush ermine fur crown roll
  const backRest = new Mesh(trackGeo(new BoxGeometry(0.84, 0.70, 0.085)), crimsonMat);
  backRest.position.set(0, 0.34, -0.80);
  backRest.rotation.x = -0.22;
  backRest.castShadow = true;
  sleigh.add(backRest);

  const backInlay = new Mesh(trackGeo(new BoxGeometry(0.66, 0.50, 0.03)), velvetMat);
  backInlay.position.set(0, 0.35, -0.76);
  backInlay.rotation.x = -0.22;
  sleigh.add(backInlay);

  const backFurRoll = new Mesh(trackGeo(new CylinderGeometry(0.062, 0.062, 0.90, 14)), furMat);
  backFurRoll.rotation.z = Math.PI / 2;
  backFurRoll.position.set(0, 0.67, -0.87);
  sleigh.add(backFurRoll);

  // ==============================================================
  // 1B. TWIN CAGED BRASS CARRIAGE LANTERNS (Left & Right Prow!)
  // ==============================================================
  const lanternHalos = [];
  const lanternCapGeo = trackGeo(new ConeGeometry(0.065, 0.068, 6));
  const lanternBaseGeo = trackGeo(new CylinderGeometry(0.052, 0.038, 0.032, 6));
  const lanternGlassGeo = trackGeo(new CylinderGeometry(0.048, 0.040, 0.11, 8));
  const lanternRibGeo = trackGeo(new CylinderGeometry(0.007, 0.007, 0.12, 4));
  const lanternBracketGeo = trackGeo(new CylinderGeometry(0.013, 0.013, 0.15, 6));

  for (const side of [-1, 1]) {
    const lGroup = new Group();
    lGroup.position.set(side * 0.45, 0.50, 0.86);

    const arm = new Mesh(lanternBracketGeo, brassMat);
    arm.rotation.z = side * 0.65;
    arm.position.set(-side * 0.04, -0.05, -0.02);
    lGroup.add(arm);

    const cap = new Mesh(lanternCapGeo, brassMat);
    cap.position.y = 0.082;
    lGroup.add(cap);

    const base = new Mesh(lanternBaseGeo, brassMat);
    base.position.y = -0.070;
    lGroup.add(base);

    const glass = new Mesh(lanternGlassGeo, lanternGlassMat);
    lGroup.add(glass);

    // 4 tiny brass cage bars around lantern glass
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + Math.PI / 4;
      const rib = new Mesh(lanternRibGeo, brassMat);
      rib.position.set(Math.cos(a) * 0.048, 0, Math.sin(a) * 0.048);
      lGroup.add(rib);
    }

    const halo = new Sprite(lanternHaloMat);
    halo.scale.set(0.68, 0.68, 1);
    lGroup.add(halo);
    lanternHalos.push(halo);

    sleigh.add(lGroup);
  }

  const lanternLight = new PointLight('#ffd37a', 1.4, 8.5, 1.7);
  lanternLight.position.set(0, 0.56, 0.96);
  sleigh.add(lanternLight);

  // ==============================================================
  // 1C. OVERFLOWING TOY SACK, RIBBONED GIFTS, CANDY CANE & MINI FIR
  // ==============================================================
  const sack = new Mesh(trackGeo(new SphereGeometry(0.36, 16, 12)), pineMat);
  sack.scale.set(1.08, 0.96, 0.96);
  sack.position.set(-0.04, 0.36, -0.46);
  sack.castShadow = true;
  sleigh.add(sack);

  // Companion woven burlap sack tucked on the right
  const burlapSack = new Mesh(trackGeo(new SphereGeometry(0.24, 12, 10)), burlapMat);
  burlapSack.scale.set(0.95, 1.05, 0.92);
  burlapSack.position.set(0.24, 0.34, -0.52);
  burlapSack.castShadow = true;
  sleigh.add(burlapSack);

  const sackRuffle = new Mesh(trackGeo(new ConeGeometry(0.16, 0.16, 12)), pineBrightMat);
  sackRuffle.rotation.x = Math.PI;
  sackRuffle.position.set(-0.04, 0.68, -0.47);
  sleigh.add(sackRuffle);

  const sackTie = new Mesh(trackGeo(new TorusGeometry(0.11, 0.025, 8, 14)), brassBrightMat);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(-0.04, 0.64, -0.47);
  sleigh.add(sackTie);

  // Giant striped peppermint candy cane poking playfully out of the toy sack!
  const caneCurve = new CatmullRomCurve3([
    new Vector3(-0.24, 0.42, -0.50),
    new Vector3(-0.29, 0.72, -0.56),
    new Vector3(-0.30, 0.85, -0.60),
    new Vector3(-0.24, 0.91, -0.65),
    new Vector3(-0.18, 0.85, -0.68),
  ]);
  const candyCane = new Mesh(trackGeo(new TubeGeometry(caneCurve, 20, 0.028, 8, false)), candyMat);
  sleigh.add(candyCane);

  // Mini decorated fir sapling peeking from rear right
  const miniTree = new Group();
  miniTree.position.set(0.26, 0.56, -0.58);
  miniTree.rotation.set(-0.18, 0, -0.15);
  const t1 = new Mesh(trackGeo(new ConeGeometry(0.13, 0.22, 8)), pineBrightMat);
  const t2 = new Mesh(trackGeo(new ConeGeometry(0.095, 0.18, 8)), pineBrightMat);
  t2.position.y = 0.12;
  const tStar = new Mesh(trackGeo(new SphereGeometry(0.032, 8, 6)), brassBrightMat);
  tStar.position.y = 0.23;
  miniTree.add(t1, t2, tStar);
  sleigh.add(miniTree);

  // Wrapped gifts with criss-cross ribbons & double-loop bows
  const cargoBowGeo = trackGeo(new TorusGeometry(0.042, 0.014, 6, 10));
  const miniGiftSpecs = [
    { pos: [-0.24, 0.52, -0.26], rot: [0.16, 0.38, 0.20], size: [0.20, 0.18, 0.20], mat: brassBrightMat, rib: crimsonMat },
    { pos: [0.22, 0.54, -0.32], rot: [-0.12, -0.32, -0.18], size: [0.19, 0.20, 0.19], mat: giftNavyMat, rib: brassBrightMat },
    { pos: [-0.01, 0.69, -0.32], rot: [0.10, 0.55, -0.08], size: [0.17, 0.16, 0.17], mat: furMat, rib: crimsonMat },
    { pos: [-0.15, 0.62, -0.58], rot: [-0.20, 0.25, 0.12], size: [0.16, 0.17, 0.16], mat: giftPlumMat, rib: brassBrightMat },
    { pos: [0.12, 0.64, -0.46], rot: [0.08, -0.45, 0.14], size: [0.15, 0.14, 0.15], mat: crimsonMat, rib: brassBrightMat },
  ];
  for (const spec of miniGiftSpecs) {
    const g = new Group();
    g.position.set(...spec.pos);
    g.rotation.set(...spec.rot);
    const b = new Mesh(trackGeo(new BoxGeometry(...spec.size)), spec.mat);
    b.castShadow = true;
    g.add(b);
    g.add(new Mesh(trackGeo(new BoxGeometry(spec.size[0] + 0.015, spec.size[1] + 0.015, 0.038)), spec.rib));
    g.add(new Mesh(trackGeo(new BoxGeometry(0.038, spec.size[1] + 0.015, spec.size[2] + 0.015)), spec.rib));
    const bowA = new Mesh(cargoBowGeo, spec.rib);
    bowA.position.set(-0.032, spec.size[1] * 0.5 + 0.02, 0);
    bowA.rotation.set(0.2, 0.35, 0.5);
    const bowB = new Mesh(cargoBowGeo, spec.rib);
    bowB.position.set(0.032, spec.size[1] * 0.5 + 0.02, 0);
    bowB.rotation.set(0.2, -0.35, -0.5);
    g.add(bowA, bowB);
    sleigh.add(g);
  }

  // ==============================================================
  // 2. ULTRA-DETAILED HEIRLOOM SANTA CLAUS (Spectacles, Capelet, Sculpted Beard, Wave!)
  // ==============================================================
  const santa = new Group();
  santa.position.set(0, 0.24, 0.12);

  // Coat skirt & plump velvet torso
  const coatSkirt = new Mesh(trackGeo(new CylinderGeometry(0.21, 0.27, 0.16, 16)), crimsonMat);
  coatSkirt.position.y = 0.04;
  santa.add(coatSkirt);

  const torso = new Mesh(trackGeo(new CylinderGeometry(0.175, 0.245, 0.36, 16)), crimsonMat);
  torso.position.y = 0.20;
  torso.castShadow = true;
  santa.add(torso);

  // Shoulder fur-trimmed velvet capelet
  const capelet = new Mesh(trackGeo(new CylinderGeometry(0.165, 0.255, 0.14, 16)), crimsonRichMat);
  capelet.position.y = 0.33;
  santa.add(capelet);

  const capeTrim = new Mesh(trackGeo(new TorusGeometry(0.25, 0.028, 8, 18)), furMat);
  capeTrim.rotation.x = Math.PI / 2;
  capeTrim.position.y = 0.265;
  santa.add(capeTrim);

  // Plush vertical coat placket & belt with framed golden buckle
  const placket = new Mesh(trackGeo(new BoxGeometry(0.075, 0.34, 0.065)), furMat);
  placket.position.set(0, 0.18, 0.19);
  santa.add(placket);

  const belt = new Mesh(trackGeo(new CylinderGeometry(0.228, 0.236, 0.072, 16)), leatherMat);
  belt.position.y = 0.12;
  santa.add(belt);

  const buckleFrame = new Mesh(trackGeo(new TorusGeometry(0.052, 0.015, 6, 4)), brassBrightMat);
  buckleFrame.rotation.z = Math.PI / 4;
  buckleFrame.position.set(0, 0.12, 0.238);
  santa.add(buckleFrame);

  // Visible black leather boots resting in the sleigh footwell
  for (const side of [-1, 1]) {
    const boot = new Mesh(trackGeo(new CapsuleGeometry(0.06, 0.11, 6, 8)), leatherMat);
    boot.rotation.x = Math.PI / 2 - 0.18;
    boot.position.set(side * 0.12, -0.05, 0.30);
    santa.add(boot);
  }

  const collar = new Mesh(trackGeo(new TorusGeometry(0.168, 0.052, 10, 18)), furMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.38;
  santa.add(collar);

  // Expressive head with eyes, eyebrows, spectacles, rosy cheeks & multi-cluster beard
  const head = new Mesh(trackGeo(new SphereGeometry(0.15, 16, 14)), skinMat);
  head.position.set(0, 0.50, 0.01);
  head.castShadow = true;
  santa.add(head);

  const specLensGeo = trackGeo(new TorusGeometry(0.036, 0.006, 6, 14));
  for (const side of [-1, 1]) {
    const cheek = new Mesh(trackGeo(new SphereGeometry(0.036, 8, 6)), cheekMat);
    cheek.position.set(side * 0.076, 0.48, 0.122);
    santa.add(cheek);

    const eye = new Mesh(trackGeo(new SphereGeometry(0.016, 8, 6)), eyeMat);
    eye.position.set(side * 0.052, 0.515, 0.136);
    santa.add(eye);

    const brow = new Mesh(trackGeo(new CapsuleGeometry(0.013, 0.036, 4, 6)), furMat);
    brow.position.set(side * 0.054, 0.548, 0.138);
    brow.rotation.z = side * -1.42;
    santa.add(brow);

    // Tiny golden wire-frame spectacles!
    const lens = new Mesh(specLensGeo, brassBrightMat);
    lens.position.set(side * 0.052, 0.508, 0.152);
    santa.add(lens);
  }
  const specBridge = new Mesh(trackGeo(new CylinderGeometry(0.005, 0.005, 0.036, 6)), brassBrightMat);
  specBridge.rotation.z = Math.PI / 2;
  specBridge.position.set(0, 0.512, 0.154);
  santa.add(specBridge);

  const santaNose = new Mesh(trackGeo(new SphereGeometry(0.032, 10, 8)), cheekMat);
  santaNose.position.set(0, 0.492, 0.154);
  santa.add(santaNose);

  // Multi-cluster flowing sculpted beard & bushy curled mustache
  const beardCenter = new Mesh(trackGeo(new SphereGeometry(0.132, 12, 10)), furMat);
  beardCenter.scale.set(0.95, 1.25, 0.85);
  beardCenter.position.set(0, 0.38, 0.105);
  santa.add(beardCenter);

  for (const side of [-1, 1]) {
    const beardSide = new Mesh(trackGeo(new SphereGeometry(0.095, 10, 8)), furMat);
    beardSide.scale.set(0.92, 1.1, 0.82);
    beardSide.position.set(side * 0.075, 0.42, 0.088);
    santa.add(beardSide);

    const stache = new Mesh(trackGeo(new CapsuleGeometry(0.028, 0.068, 5, 8)), furMat);
    stache.position.set(side * 0.058, 0.455, 0.148);
    stache.rotation.z = side * -1.24;
    santa.add(stache);
  }

  // Curved flowing Santa hat with plush fur trim & bobbing pom-pom
  const hatPivot = new Group();
  hatPivot.position.set(0, 0.59, 0);

  const hatBrim = new Mesh(trackGeo(new TorusGeometry(0.148, 0.046, 10, 18)), furMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.18;
  hatPivot.add(hatBrim);

  const hatCrown = new Mesh(trackGeo(new ConeGeometry(0.142, 0.24, 14)), crimsonMat);
  hatCrown.position.set(0, 0.11, -0.02);
  hatCrown.rotation.x = -0.35;
  hatCrown.castShadow = true;
  hatPivot.add(hatCrown);

  const hatSpine = new CatmullRomCurve3([
    new Vector3(0, 0.04, 0.0),
    new Vector3(0, 0.18, -0.06),
    new Vector3(0, 0.27, -0.18),
    new Vector3(0, 0.22, -0.33),
  ]);
  const hatTail = new Mesh(trackGeo(new TubeGeometry(hatSpine, 16, 0.072, 10, false)), crimsonMat);
  hatPivot.add(hatTail);

  const hatPom = new Mesh(trackGeo(new SphereGeometry(0.062, 12, 10)), furMat);
  hatPom.position.set(0, 0.215, -0.36);
  hatPivot.add(hatPom);
  santa.add(hatPivot);

  // Left arm holding reins firmly + Right arm articulated for joyful waving/steering!
  const armGeo = trackGeo(new CapsuleGeometry(0.056, 0.20, 6, 10));
  const cuffGeo = trackGeo(new TorusGeometry(0.056, 0.024, 8, 12));
  const mittenGeo = trackGeo(new SphereGeometry(0.052, 10, 8));

  const leftArm = new Group();
  leftArm.position.set(-0.22, 0.30, 0.08);
  const lLimb = new Mesh(armGeo, crimsonMat);
  lLimb.rotation.x = 1.18;
  lLimb.rotation.z = 0.20;
  lLimb.position.set(-0.02, -0.03, 0.08);
  const lCuff = new Mesh(cuffGeo, furMat);
  lCuff.position.set(-0.04, 0.0, 0.20);
  const lMitten = new Mesh(mittenGeo, leatherMat);
  lMitten.position.set(-0.04, 0.01, 0.25);
  leftArm.add(lLimb, lCuff, lMitten);
  santa.add(leftArm);

  const rightArm = new Group();
  rightArm.position.set(0.22, 0.30, 0.08);
  const rLimb = new Mesh(armGeo, crimsonMat);
  rLimb.rotation.x = 1.15;
  rLimb.rotation.z = -0.22;
  rLimb.position.set(0.02, -0.02, 0.08);
  const rCuff = new Mesh(cuffGeo, furMat);
  rCuff.position.set(0.04, 0.01, 0.20);
  const rMitten = new Mesh(mittenGeo, leatherMat);
  rMitten.position.set(0.04, 0.02, 0.25);
  rightArm.add(rLimb, rCuff, rMitten);
  santa.add(rightArm);

  sleigh.add(santa);
  rig.add(sleigh);

  // ==============================================================
  // 3. SIX MAJESTIC SCULPTED REINDEER (3 Pairs, Branching Antlers, Articulated Legs)
  // ==============================================================
  const deerTorsoGeo = trackGeo(new CapsuleGeometry(0.118, 0.36, 8, 12));
  const deerChestGeo = trackGeo(new SphereGeometry(0.136, 12, 10));
  const deerRumpGeo = trackGeo(new SphereGeometry(0.124, 12, 10));
  const deerNeckGeo = trackGeo(new CylinderGeometry(0.060, 0.104, 0.32, 12));
  const deerCrownGeo = trackGeo(new SphereGeometry(0.088, 12, 10));
  const deerMuzzleGeo = trackGeo(new CylinderGeometry(0.038, 0.068, 0.19, 10));
  const deerEarGeo = trackGeo(new ConeGeometry(0.034, 0.105, 6));
  const deerInnerEarGeo = trackGeo(new ConeGeometry(0.020, 0.075, 6));
  const deerTailGeo = trackGeo(new ConeGeometry(0.048, 0.13, 8));
  const deerSaddleGeo = trackGeo(new CylinderGeometry(0.130, 0.130, 0.25, 14, 1, false, -Math.PI * 0.72, Math.PI * 1.44));
  const deerSaddleTrimGeo = trackGeo(new CylinderGeometry(0.132, 0.132, 0.28, 14, 1, false, -Math.PI * 0.75, Math.PI * 1.50));
  const deerUpperLegGeo = trackGeo(new CapsuleGeometry(0.034, 0.16, 5, 8));
  const deerLowerLegGeo = trackGeo(new CylinderGeometry(0.021, 0.017, 0.19, 6));
  const deerHoofGeo = trackGeo(new CylinderGeometry(0.024, 0.030, 0.048, 6));
  const collarGeo = trackGeo(new TorusGeometry(0.102, 0.024, 8, 14));
  const breastStrapGeo = trackGeo(new TorusGeometry(0.134, 0.015, 6, 14, Math.PI * 1.15));
  const bellGeo = trackGeo(new SphereGeometry(0.032, 8, 6));
  const noseGeo = trackGeo(new SphereGeometry(0.044, 10, 8));
  const deerEyeGeo = trackGeo(new SphereGeometry(0.015, 8, 6));

  // Majestic multi-tine antler beam + brow/bez/crown tines
  const antlerBeamCurve = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.055, 0.13, -0.02),
    new Vector3(0.115, 0.28, -0.08),
    new Vector3(0.145, 0.39, 0.01),
  ]);
  const antlerBeamGeo = trackGeo(new TubeGeometry(antlerBeamCurve, 14, 0.015, 6, false));
  const antlerBrowGeo = trackGeo(new CylinderGeometry(0.007, 0.012, 0.11, 5));
  const antlerMidGeo = trackGeo(new CylinderGeometry(0.008, 0.013, 0.15, 5));
  const antlerCrownGeo = trackGeo(new CylinderGeometry(0.007, 0.011, 0.12, 5));

  const reindeerUnits = [];

  function buildReindeer({ x, z, isRudolph, phaseOffset, saddleMat }) {
    const deer = new Group();
    deer.position.set(x, 0.08, z);

    // Sculpted 3-part muscular body
    const body = new Mesh(deerTorsoGeo, deerCoatMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    deer.add(body);

    const chest = new Mesh(deerChestGeo, deerRuffMat);
    chest.scale.set(0.94, 1.0, 1.08);
    chest.position.set(0, -0.01, 0.17);
    deer.add(chest);

    const rump = new Mesh(deerRumpGeo, deerDarkMat);
    rump.scale.set(0.94, 0.96, 1.06);
    rump.position.set(0, 0.01, -0.17);
    deer.add(rump);

    // Gold-bordered embroidered velvet harness blanket
    const saddleTrim = new Mesh(deerSaddleTrimGeo, brassBrightMat);
    saddleTrim.rotation.x = Math.PI / 2;
    saddleTrim.rotation.y = Math.PI;
    saddleTrim.position.set(0, 0.012, -0.01);
    deer.add(saddleTrim);

    const saddle = new Mesh(deerSaddleGeo, saddleMat);
    saddle.rotation.x = Math.PI / 2;
    saddle.rotation.y = Math.PI;
    saddle.position.set(0, 0.018, -0.01);
    deer.add(saddle);

    const breastStrap = new Mesh(breastStrapGeo, leatherMat);
    breastStrap.rotation.x = Math.PI / 2;
    breastStrap.rotation.z = -0.08;
    breastStrap.position.set(0, 0.02, 0.16);
    deer.add(breastStrap);

    const tail = new Mesh(deerTailGeo, furMat);
    tail.rotation.x = -0.78;
    tail.position.set(0, 0.09, -0.31);
    deer.add(tail);

    const neck = new Mesh(deerNeckGeo, deerCoatMat);
    neck.position.set(0, 0.19, 0.25);
    neck.rotation.x = 0.34;
    neck.castShadow = true;
    deer.add(neck);

    const harnessCollar = new Mesh(collarGeo, crimsonMat);
    harnessCollar.position.set(0, 0.14, 0.23);
    harnessCollar.rotation.x = Math.PI / 2 + 0.34;
    deer.add(harnessCollar);

    // Row of 3 gleaming brass sleigh bells on collar
    for (const [bx, by, bz] of [[0, 0.04, 0.32], [-0.075, 0.08, 0.29], [0.075, 0.08, 0.29]]) {
      const bell = new Mesh(bellGeo, brassBrightMat);
      bell.position.set(bx, by, bz);
      deer.add(bell);
    }

    // Sculpted noble head, two-tone ears, eyes & multi-tine branching antlers
    const headGroup = new Group();
    headGroup.position.set(0, 0.34, 0.34);

    const crown = new Mesh(deerCrownGeo, deerCoatMat);
    crown.castShadow = true;
    headGroup.add(crown);

    const muzzle = new Mesh(deerMuzzleGeo, deerCoatMat);
    muzzle.rotation.x = Math.PI / 2 + 0.18;
    muzzle.position.set(0, -0.025, 0.115);
    headGroup.add(muzzle);

    for (const side of [-1, 1]) {
      const ear = new Mesh(deerEarGeo, deerCoatMat);
      ear.position.set(side * 0.074, 0.072, -0.03);
      ear.rotation.z = side * -0.74;
      ear.rotation.x = -0.22;
      headGroup.add(ear);

      const innerEar = new Mesh(deerInnerEarGeo, deerInnerEarMat);
      innerEar.position.set(side * 0.072, 0.068, -0.015);
      innerEar.rotation.z = side * -0.74;
      innerEar.rotation.x = -0.22;
      headGroup.add(innerEar);

      const eye = new Mesh(deerEyeGeo, eyeMat);
      eye.position.set(side * 0.064, 0.018, 0.064);
      headGroup.add(eye);

      // 4-point branching antler pair
      const antlerSide = new Group();
      antlerSide.position.set(side * 0.042, 0.076, -0.015);
      antlerSide.scale.x = side;
      antlerSide.add(new Mesh(antlerBeamGeo, antlerMat));

      const browTine = new Mesh(antlerBrowGeo, antlerMat);
      browTine.position.set(0.04, 0.10, 0.045);
      browTine.rotation.set(0.95, 0, -0.22);
      antlerSide.add(browTine);

      const midTine = new Mesh(antlerMidGeo, antlerMat);
      midTine.position.set(0.08, 0.21, 0.03);
      midTine.rotation.set(0.62, 0, -0.35);
      antlerSide.add(midTine);

      const crownTine = new Mesh(antlerCrownGeo, antlerMat);
      crownTine.position.set(0.135, 0.34, -0.03);
      crownTine.rotation.set(-0.35, 0, -0.45);
      antlerSide.add(crownTine);

      headGroup.add(antlerSide);
    }

    const nose = new Mesh(noseGeo, isRudolph ? rudolphNoseMat : hoofMat);
    nose.position.set(0, -0.032, 0.218);
    headGroup.add(nose);

    let glowSprite = null;
    if (isRudolph) {
      glowSprite = new Sprite(rudolphHaloMat);
      glowSprite.position.set(0, -0.032, 0.24);
      glowSprite.scale.set(0.62, 0.62, 1);
      headGroup.add(glowSprite);
    }

    deer.add(headGroup);

    // 4 articulated 2-joint bounding legs + hooves
    const legs = [];
    const legSpecs = [
      { lx: -0.082, lz: 0.175, front: true, sideBias: 0 },
      { lx: 0.082, lz: 0.175, front: true, sideBias: 0.38 },
      { lx: -0.082, lz: -0.175, front: false, sideBias: 0.22 },
      { lx: 0.082, lz: -0.175, front: false, sideBias: 0.58 },
    ];
    for (const spec of legSpecs) {
      const upperPivot = new Group();
      upperPivot.position.set(spec.lx, -0.04, spec.lz);
      const upper = new Mesh(deerUpperLegGeo, deerCoatMat);
      upper.position.y = -0.085;
      upperPivot.add(upper);

      const kneePivot = new Group();
      kneePivot.position.y = -0.165;
      const lower = new Mesh(deerLowerLegGeo, deerDarkMat);
      lower.position.y = -0.09;
      kneePivot.add(lower);

      const hoof = new Mesh(deerHoofGeo, hoofMat);
      hoof.position.y = -0.19;
      kneePivot.add(hoof);

      upperPivot.add(kneePivot);
      deer.add(upperPivot);
      legs.push({ upperPivot, kneePivot, front: spec.front, sideBias: spec.sideBias });
    }

    rig.add(deer);
    reindeerUnits.push({ deer, headGroup, legs, baseY: 0.08, phaseOffset, glowSprite });
  }

  // 6 Majestic Reindeer in 3 staggered pairs (Wheelers, Swingers, Leaders w/ Rudolph!)
  buildReindeer({ x: -0.36, z: 1.05, isRudolph: false, phaseOffset: 0.0, saddleMat: pineMat });
  buildReindeer({ x: 0.36, z: 1.05, isRudolph: false, phaseOffset: 0.45, saddleMat: crimsonMat });
  buildReindeer({ x: -0.34, z: 2.15, isRudolph: false, phaseOffset: 0.95, saddleMat: crimsonMat });
  buildReindeer({ x: 0.34, z: 2.15, isRudolph: false, phaseOffset: 1.40, saddleMat: pineMat });
  buildReindeer({ x: -0.30, z: 3.25, isRudolph: false, phaseOffset: 1.90, saddleMat: pineMat });
  buildReindeer({ x: 0.30, z: 3.25, isRudolph: true, phaseOffset: 2.35, saddleMat: crimsonMat });

  // Gracefully draped catenary golden reins from Santa's hands through all 3 pairs
  for (const side of [-1, 1]) {
    const reinCurve = new CatmullRomCurve3([
      new Vector3(side * 0.25, 0.56, -0.20),
      new Vector3(side * 0.36, 0.25, 0.46),
      new Vector3(side * 0.36, 0.24, 1.28),
      new Vector3(side * 0.35, 0.16, 1.78),
      new Vector3(side * 0.34, 0.24, 2.38),
      new Vector3(side * 0.32, 0.16, 2.86),
      new Vector3(side * 0.30, 0.25, 3.48),
    ]);
    const rein = new Mesh(trackGeo(new TubeGeometry(reinCurve, 38, 0.012, 6, false)), brassBrightMat);
    rig.add(rein);
  }

  // Generous invisible hitbox so clicking moving 3D Santa feels effortless
  const hitMat = trackMat(new MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  }));
  const hitMesh = new Mesh(trackGeo(new BoxGeometry(2.55, 1.85, 6.2)), hitMat);
  hitMesh.position.set(0, 0.34, 1.12);
  hitMesh.name = 'SapaHolidaySantaHitbox';
  rig.add(hitMesh);

  group.add(rig);

  // ==============================================================
  // 4. GRAND SCENIC FLIGHT ARC OVER ASIA
  // ==============================================================
  const flightCurve = new CatmullRomCurve3(
    [
      new Vector3(centerX - 10.4, 5.0, centerZ - 1.8),
      new Vector3(centerX - 3.6, 5.5, centerZ - 2.9),
      new Vector3(centerX + 3.4, 5.0, centerZ - 1.2),
      new Vector3(centerX + 2.8, 4.6, centerZ + 3.4),
      new Vector3(centerX - 4.2, 5.0, centerZ + 4.1),
      new Vector3(centerX - 10.8, 4.8, centerZ + 1.4),
    ],
    true,
    'centripetal',
    0.5,
  );

  // ==============================================================
  // 4B. TWIN LUMINOUS GOLDEN STARDUST RIBBON WAKE BEHIND RUNNERS
  // ==============================================================
  const TRAIL_POINTS = 52;
  const TRAIL_STEP = 0.056;

  function createTrailRibbon(sideSign) {
    const positions = new Float32Array(TRAIL_POINTS * 2 * 3);
    const uvs = new Float32Array(TRAIL_POINTS * 2 * 2);
    const indices = [];
    for (let i = 0; i < TRAIL_POINTS; i++) {
      const u = i / (TRAIL_POINTS - 1);
      uvs[i * 4 + 0] = u;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = u;
      uvs[i * 4 + 3] = 1;
      if (i < TRAIL_POINTS - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }
    const geo = trackGeo(new BufferGeometry());
    geo.setAttribute('position', new BufferAttribute(positions, 3));
    geo.setAttribute('uv', new BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = trackMat(new MeshBasicMaterial({
      map: ribbonTex,
      transparent: true,
      opacity: 0.72,
      side: DoubleSide,
      depthWrite: false,
      toneMapped: false,
    }));

    const mesh = new Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    group.add(mesh);

    const history = Array.from({ length: TRAIL_POINTS }, () => ({
      pos: new Vector3(),
      side: new Vector3(1, 0, 0),
    }));

    return { geo, mat, mesh, history, sideSign };
  }

  const leftRibbon = createTrailRibbon(-1);
  const rightRibbon = createTrailRibbon(1);
  const ribbons = [leftRibbon, rightRibbon];
  const localRunnerOffset = new Vector3();
  const worldRunnerPos = new Vector3();
  const worldRightVec = new Vector3();

  function syncRibbonGeometry(ribbon) {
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
  }

  // ==============================================================
  // 5. DROPPED 3D WRAPPED PRESENTS WITH MINIATURE PARACHUTES
  // ==============================================================
  const goldTint = new Color('#ffd97d');
  const frostTint = new Color('#fffdf6');

  const GIFT_POOL = 9;
  const GIFT_DROP_INTERVAL = 1.85;
  const GIFT_REST_DURATION = 2.6;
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

  const giftPalettes = [
    { box: crimsonMat, ribbon: brassBrightMat },
    { box: pineMat, ribbon: brassBrightMat },
    { box: brassBrightMat, ribbon: crimsonMat },
    { box: furMat, ribbon: crimsonMat },
    { box: giftNavyMat, ribbon: brassBrightMat },
  ];

  const fallingGifts = [];

  for (let i = 0; i < GIFT_POOL; i++) {
    const pal = giftPalettes[i % giftPalettes.length];
    const root = new Group();
    root.visible = false;

    const boxGroup = new Group();
    const box = new Mesh(giftBoxGeo, pal.box);
    box.castShadow = true;
    boxGroup.add(box);
    boxGroup.add(new Mesh(giftRibbonXGeo, pal.ribbon));
    boxGroup.add(new Mesh(giftRibbonZGeo, pal.ribbon));

    const bowA = new Mesh(giftBowGeo, pal.ribbon);
    bowA.position.set(-0.052, 0.18, 0);
    bowA.rotation.set(0.2, 0.4, 0.5);
    const bowB = new Mesh(giftBowGeo, pal.ribbon);
    bowB.position.set(0.052, 0.18, 0);
    bowB.rotation.set(0.2, -0.4, -0.5);
    boxGroup.add(bowA, bowB);
    root.add(boxGroup);

    const chute = new Group();
    chute.position.y = 0.55;
    const canopy = new Mesh(chuteCanopyGeo, chuteCreamMat);
    canopy.castShadow = true;
    chute.add(canopy);
    const rim = new Mesh(chuteRimGeo, chuteRedRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    chute.add(rim);

    for (const [cx, cz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
      const cord = new Mesh(chuteCordGeo, cordMat);
      cord.position.set(cx * 0.72, -0.21, cz * 0.72);
      cord.rotation.z = cx * 0.88;
      cord.rotation.x = -cz * 0.88;
      chute.add(cord);
    }
    root.add(chute);

    const giftHit = new Mesh(giftHitGeo, hitMat);
    giftHit.position.y = 0.25;
    giftHit.name = 'SapaHolidayGiftHitbox';
    root.add(giftHit);

    group.add(root);
    fallingGifts.push({
      root,
      boxGroup,
      chute,
      hitMesh: giftHit,
      state: 'idle',
      age: 0,
      landAge: 0,
      groundY: 0.25,
      swayPhase: i * 1.43,
      spinSpeed: (i % 2 === 0 ? 1 : -1) * (0.95 + (i % 3) * 0.35),
      vel: new Vector3(),
    });
  }

  const BURST_COUNT = 24;
  const BURST_LIFE = 0.85;
  const bursts = [];
  for (let i = 0; i < BURST_COUNT; i++) {
    const mat = trackMat(new SpriteMaterial({
      map: sparkleTex,
      color: i % 2 === 0 ? goldTint : frostTint,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }));
    const sprite = new Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    bursts.push({ sprite, mat, age: BURST_LIFE + 1, vel: new Vector3(), baseScale: 0.42 });
  }
  let nextBurstIdx = 0;

  function triggerGiftBurst(origin) {
    for (let k = 0; k < 6; k++) {
      const b = bursts[nextBurstIdx];
      nextBurstIdx = (nextBurstIdx + 1) % BURST_COUNT;
      const angle = (k / 6) * Math.PI * 2 + (nextBurstIdx * 0.37);
      const speed = 0.65 + (k % 3) * 0.32;
      b.age = 0;
      b.baseScale = 0.38 + (k % 3) * 0.1;
      b.vel.set(Math.cos(angle) * speed, 0.95 + (k % 2) * 0.45, Math.sin(angle) * speed);
      b.sprite.position.set(origin.x, origin.y + 0.18, origin.z);
      b.sprite.scale.setScalar(b.baseScale);
      b.mat.opacity = 0.95;
      b.sprite.visible = true;
    }
  }

  let nextGiftIdx = 0;
  let dropTimer = 0.55;

  function dropGiftFrom(origin, dir, initialAge = 0) {
    const gift = fallingGifts[nextGiftIdx];
    nextGiftIdx = (nextGiftIdx + 1) % GIFT_POOL;
    emitSide.crossVectors(dir, upVec).normalize();
    const sideOffset = ((nextGiftIdx % 2 === 0) ? 1 : -1) * (0.30 + (nextGiftIdx % 3) * 0.14);

    gift.state = 'falling';
    gift.age = 0;
    gift.landAge = 0;
    gift.root.position.set(
      origin.x - dir.x * 0.85 + emitSide.x * sideOffset,
      origin.y + 0.24,
      origin.z - dir.z * 0.85 + emitSide.z * sideOffset,
    );
    gift.vel.set(
      dir.x * 0.42 + emitSide.x * sideOffset * 0.55,
      0.58,
      dir.z * 0.42 + emitSide.z * sideOffset * 0.55,
    );
    const sampled = sampleSurface ? sampleSurface(gift.root.position.x, gift.root.position.z) : null;
    gift.groundY = (sampled !== null ? sampled : 0.06) + 0.16;
    gift.root.rotation.set(0, nextGiftIdx * 0.9, 0);
    gift.root.scale.setScalar(1);
    gift.boxGroup.scale.setScalar(1);
    gift.chute.visible = true;
    gift.chute.scale.setScalar(0.01);
    gift.root.visible = true;

    if (initialAge > 0) {
      const steps = Math.max(1, Math.ceil(initialAge / 0.05));
      const stepDt = initialAge / steps;
      for (let s = 0; s < steps; s++) stepSingleGift(gift, stepDt, false);
    }
  }

  function stepSingleGift(gift, dt, allowBurst = true) {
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
      const sway = Math.sin(gift.age * 3.1 + gift.swayPhase) * 0.24 * chuteOpen;
      gift.root.rotation.z = sway;
      gift.root.rotation.x = Math.cos(gift.age * 2.4 + gift.swayPhase) * 0.15 * chuteOpen;
      gift.boxGroup.rotation.y += gift.spinSpeed * dt;

      if (sampleSurface) {
        const s = sampleSurface(gift.root.position.x, gift.root.position.z);
        gift.groundY = (s !== null ? s : 0.06) + 0.16;
      }
      if (gift.root.position.y <= gift.groundY) {
        gift.root.position.y = gift.groundY;
        gift.root.rotation.set(0, gift.root.rotation.y, 0);
        gift.state = 'landed';
        gift.landAge = 0;
      }
    } else if (gift.state === 'landed') {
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
        const shrink = Math.max(0.01, (GIFT_REST_DURATION - gift.landAge) / 0.35);
        gift.root.scale.setScalar(shrink);
      }
      if (gift.landAge >= GIFT_REST_DURATION) {
        if (allowBurst) triggerGiftBurst(gift.root.position);
        gift.state = 'idle';
        gift.root.visible = false;
      }
    }
  }

  // ==============================================================
  // 6. DRIFTING GOLDEN STARDUST MOTES
  // ==============================================================
  const SPARK_COUNT = 42;
  const SPARK_LIFE = 2.4;
  const SPARK_INTERVAL = 0.058;
  const FLIGHT_SPEED = 0.024;
  const sparks = [];

  for (let i = 0; i < SPARK_COUNT; i++) {
    const mat = trackMat(new SpriteMaterial({
      map: sparkleTex,
      color: i % 3 === 0 ? frostTint : goldTint,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }));
    const sprite = new Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    sparks.push({
      sprite,
      mat,
      age: SPARK_LIFE + 1,
      vel: new Vector3(),
      baseScale: 0.36,
      twinkleOffset: i * 1.17,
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
  const xAxis = new Vector3(1, 0, 0);
  const emitPos = new Vector3();
  const emitTang = new Vector3();
  const emitSide = new Vector3();

  let phase = 0.14;
  let elapsed = 0;
  let emitTimer = 0;
  let trailTimer = 0;
  let nextSparkIdx = 0;

  let moodLanternIntensity = 1.4;
  let moodHaloScale = 0.72;
  let moodHaloOpacity = 0.78;
  let moodRibbonOpacity = 0.72;
  let moodSparkBoost = 0.88;

  function applySkyMood(mood) {
    if (mood === 'malam') {
      moodLanternIntensity = 3.6;
      moodHaloScale = 1.15;
      moodHaloOpacity = 0.96;
      moodRibbonOpacity = 0.94;
      moodSparkBoost = 1.0;
    } else {
      moodLanternIntensity = 1.4;
      moodHaloScale = 0.72;
      moodHaloOpacity = 0.78;
      moodRibbonOpacity = 0.72;
      moodSparkBoost = 0.88;
    }
    lanternLight.intensity = moodLanternIntensity;
    lanternHaloMat.opacity = moodHaloOpacity;
    for (const r of ribbons) r.mat.opacity = moodRibbonOpacity;
  }

  function applySparkVisual(spark) {
    if (spark.age >= SPARK_LIFE) {
      spark.sprite.visible = false;
      spark.mat.opacity = 0;
      return;
    }
    const t = spark.age / SPARK_LIFE;
    const fadeIn = MathUtils.smoothstep(t, 0, 0.08);
    const fadeOut = 1 - MathUtils.smoothstep(t, 0.16, 1);
    const twinkle = 0.78 + 0.22 * Math.sin(elapsed * 9.5 + spark.twinkleOffset);
    const scale = spark.baseScale * (1.12 - t * 0.52) * twinkle;
    spark.sprite.scale.set(scale, scale, 1);
    spark.mat.opacity = moodSparkBoost * fadeIn * fadeOut * twinkle;
    spark.sprite.visible = spark.mat.opacity > 0.015;
  }

  function spawnSparkAt(origin, dir, initialAge = 0) {
    const spark = sparks[nextSparkIdx];
    nextSparkIdx = (nextSparkIdx + 1) % SPARK_COUNT;
    const sideSign = nextSparkIdx % 2 === 0 ? 1 : -1;
    const spread = 0.40 + (nextSparkIdx % 4) * 0.09;
    emitSide.crossVectors(dir, upVec).normalize();

    spark.age = initialAge;
    spark.baseScale = 0.30 + (nextSparkIdx % 4) * 0.10;
    spark.vel.set(
      -dir.x * 0.26 + emitSide.x * sideSign * 0.11,
      -0.05 + ((nextSparkIdx % 3) - 1) * 0.08,
      -dir.z * 0.26 + emitSide.z * sideSign * 0.11,
    );

    spark.sprite.position.set(
      origin.x - dir.x * 1.95 + emitSide.x * sideSign * spread + spark.vel.x * initialAge,
      origin.y - 0.26 + ((nextSparkIdx % 5) - 2) * 0.06 + spark.vel.y * initialAge,
      origin.z - dir.z * 1.95 + emitSide.z * sideSign * spread + spark.vel.z * initialAge,
    );
    spark.sprite.visible = true;
    applySparkVisual(spark);
  }

  function computeRigTransformAt(t, simTime) {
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
  }

  function sampleRunnerEndpoints() {
    worldRightVec.copy(xAxis).applyQuaternion(rig.quaternion).normalize();
    for (const r of ribbons) {
      localRunnerOffset.set(r.sideSign * 0.42, -0.22, -1.68);
      worldRunnerPos.copy(localRunnerOffset).applyMatrix4(rig.matrixWorld);
      r.history[0].pos.copy(worldRunnerPos);
      r.history[0].side.copy(worldRightVec);
    }
  }

  function pushTrailSample() {
    for (const r of ribbons) {
      for (let i = TRAIL_POINTS - 1; i > 0; i--) {
        r.history[i].pos.copy(r.history[i - 1].pos);
        r.history[i].side.copy(r.history[i - 1].side);
      }
    }
    sampleRunnerEndpoints();
    for (const r of ribbons) syncRibbonGeometry(r);
  }

  function updateTransform(t) {
    computeRigTransformAt(t, elapsed);

    // Subtle wind flutter on Santa's hat, gentle reins sway & twin warm lantern flicker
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
        const swing = leg.front ? Math.sin(g) * 0.78 : -Math.sin(g) * 0.74;
        leg.upperPivot.rotation.x = swing;
        leg.kneePivot.rotation.x = leg.front
          ? Math.max(0, -Math.cos(g)) * 0.88
          : -Math.max(0, Math.cos(g)) * 0.76;
      }
      if (unit.glowSprite) {
        const pulse = (moodHaloScale * 0.80) + 0.14 * Math.sin(elapsed * 6.5);
        unit.glowSprite.scale.set(pulse, pulse, 1);
      }
    }
  }

  function seedInitialTrailAndGifts() {
    for (let i = TRAIL_POINTS - 1; i >= 0; i--) {
      const pastAge = i * TRAIL_STEP;
      const pastPhase = ((phase - pastAge * FLIGHT_SPEED) % 1 + 1) % 1;
      computeRigTransformAt(pastPhase, elapsed - pastAge);
      worldRightVec.copy(xAxis).applyQuaternion(rig.quaternion).normalize();
      for (const r of ribbons) {
        localRunnerOffset.set(r.sideSign * 0.42, -0.22, -1.68);
        worldRunnerPos.copy(localRunnerOffset).applyMatrix4(rig.matrixWorld);
        r.history[i].pos.copy(worldRunnerPos);
        r.history[i].side.copy(worldRightVec);
      }
    }
    computeRigTransformAt(phase, elapsed);
    for (const r of ribbons) syncRibbonGeometry(r);

    for (let i = SPARK_COUNT - 1; i >= 1; i--) {
      const age = i * SPARK_INTERVAL;
      if (age >= SPARK_LIFE) continue;
      const pastPhase = ((phase - age * FLIGHT_SPEED) % 1 + 1) % 1;
      flightCurve.getPointAt(pastPhase, emitPos);
      flightCurve.getTangentAt(pastPhase, emitTang).normalize();
      spawnSparkAt(emitPos, emitTang, age);
    }

    for (const pastAge of [2.6, 0.85]) {
      const pastPhase = ((phase - pastAge * FLIGHT_SPEED) % 1 + 1) % 1;
      flightCurve.getPointAt(pastPhase, emitPos);
      flightCurve.getTangentAt(pastPhase, emitTang).normalize();
      dropGiftFrom(emitPos, emitTang, pastAge);
    }
  }

  applySkyMood('pagi');
  updateTransform(phase);
  seedInitialTrailAndGifts();

  return {
    group,
    hitMesh,
    setSkyMood: applySkyMood,
    getActiveGiftHitMeshes() {
      return fallingGifts.filter(g => g.state !== 'idle' && g.root.visible).map(g => g.hitMesh);
    },
    getPosition(target) {
      return target.copy(rig.position);
    },
    update(dt) {
      const clamped = Math.min(0.06, dt);
      elapsed += clamped;
      phase = (phase + clamped * FLIGHT_SPEED) % 1;
      updateTransform(phase);

      trailTimer += clamped;
      if (trailTimer >= TRAIL_STEP) {
        trailTimer %= TRAIL_STEP;
        pushTrailSample();
      } else {
        sampleRunnerEndpoints();
        for (const r of ribbons) syncRibbonGeometry(r);
      }

      for (const spark of sparks) {
        if (spark.age < SPARK_LIFE) {
          spark.age += clamped;
          spark.sprite.position.addScaledVector(spark.vel, clamped);
          applySparkVisual(spark);
        }
      }

      emitTimer += clamped;
      while (emitTimer >= SPARK_INTERVAL) {
        emitTimer -= SPARK_INTERVAL;
        spawnSparkAt(rig.position, tangent, 0);
      }

      dropTimer += clamped;
      if (dropTimer >= GIFT_DROP_INTERVAL) {
        dropTimer -= GIFT_DROP_INTERVAL;
        dropGiftFrom(rig.position, tangent, 0);
      }
      for (const gift of fallingGifts) stepSingleGift(gift, clamped, true);

      for (const b of bursts) {
        if (b.age < BURST_LIFE) {
          b.age += clamped;
          b.vel.y -= 1.8 * clamped;
          b.sprite.position.addScaledVector(b.vel, clamped);
          const t = b.age / BURST_LIFE;
          const s = b.baseScale * (1 - t * 0.72);
          b.sprite.scale.set(s, s, 1);
          b.mat.opacity = 0.92 * (1 - t);
          if (b.age >= BURST_LIFE) b.sprite.visible = false;
        }
      }
    },
    dispose() {
      for (const t of textures) t.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
