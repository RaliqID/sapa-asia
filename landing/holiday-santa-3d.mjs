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
      const u = col / (w - 1); // 0 = runner head, 1 = fading tail
      const headIn = MathUtils.smoothstep(u, 0, 0.06);
      const tailOut = (1 - u) ** 1.65;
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

export function createHolidaySanta3D(centerX, centerZ, options = {}) {
  const sampleSurface = typeof options?.sampleSurface === 'function' ? options.sampleSurface : null;
  const group = new Group();
  group.name = 'Sapa Asia 3D Holiday Santa Sleigh';

  const geometries = [];
  const materials = [];
  const textures = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };
  const trackTex = t => { textures.push(t); return t; };

  // Heirloom botanical diorama materials
  const crimsonMat = trackMat(new MeshStandardMaterial({ color: '#a8231d', roughness: 0.24, metalness: 0.14 }));
  const crimsonDeepMat = trackMat(new MeshStandardMaterial({ color: '#6f1511', roughness: 0.34, metalness: 0.12 }));
  const velvetMat = trackMat(new MeshStandardMaterial({ color: '#7d1b20', roughness: 0.68, metalness: 0.04 }));
  const brassMat = trackMat(new MeshStandardMaterial({ color: '#e5b14c', roughness: 0.22, metalness: 0.72 }));
  const brassBrightMat = trackMat(new MeshStandardMaterial({
    color: '#f7d27a',
    emissive: '#a66d18',
    emissiveIntensity: 0.18,
    roughness: 0.2,
    metalness: 0.65,
  }));
  const creamMat = trackMat(new MeshStandardMaterial({ color: '#fffcf3', roughness: 0.68, metalness: 0.02 }));
  const pineMat = trackMat(new MeshStandardMaterial({ color: '#1b5a42', roughness: 0.64, metalness: 0.05 }));
  const pineDeepMat = trackMat(new MeshStandardMaterial({ color: '#134230', roughness: 0.7, metalness: 0.04 }));
  const skinMat = trackMat(new MeshStandardMaterial({ color: '#f4c5a3', roughness: 0.56, metalness: 0.02 }));
  const cheekMat = trackMat(new MeshStandardMaterial({ color: '#e88e7c', roughness: 0.65, metalness: 0.02 }));
  const leatherMat = trackMat(new MeshStandardMaterial({ color: '#1e1c1a', roughness: 0.48, metalness: 0.16 }));
  const giftNavyMat = trackMat(new MeshStandardMaterial({ color: '#245873', roughness: 0.42, metalness: 0.1 }));
  const deerCoatMat = trackMat(new MeshStandardMaterial({ color: '#7c4c2b', roughness: 0.72, metalness: 0.04 }));
  const deerNeckRuffMat = trackMat(new MeshStandardMaterial({ color: '#c8a57d', roughness: 0.82, metalness: 0.02 }));
  const deerHoofMat = trackMat(new MeshStandardMaterial({ color: '#2d1c12', roughness: 0.52, metalness: 0.12 }));
  const antlerMat = trackMat(new MeshStandardMaterial({ color: '#d4be98', roughness: 0.62, metalness: 0.06 }));
  const eyeMat = trackMat(new MeshStandardMaterial({ color: '#161412', roughness: 0.2, metalness: 0.1 }));
  const rudolphNoseMat = trackMat(new MeshBasicMaterial({ color: '#ff382b', toneMapped: false }));
  const lanternGlassMat = trackMat(new MeshBasicMaterial({ color: '#fff0b8', toneMapped: false }));

  const sparkleTex = trackTex(makeSparkleTexture());
  const redGlowTex = trackTex(makeWarmGlowTexture(255, 76, 60));
  const lanternGlowTex = trackTex(makeWarmGlowTexture(255, 204, 96));
  const ribbonTex = trackTex(makeRibbonTexture());

  const rudolphHaloMat = trackMat(new SpriteMaterial({
    map: redGlowTex,
    transparent: true,
    opacity: 0.86,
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
  rig.scale.setScalar(1.32);

  // ==============================================================
  // 1. SCULPTED VICTORIAN CRIMSON & GILDED BRASS SLEIGH
  // ==============================================================
  const sleigh = new Group();
  sleigh.position.set(0, 0, -0.45);

  // Graceful S-curve side silhouette (Shape X -> +Z forward, Shape Y -> +Y up)
  const sideShape = new Shape();
  sideShape.moveTo(-0.74, -0.02);
  sideShape.quadraticCurveTo(-0.84, 0.34, -0.72, 0.60); // flared high backrest
  sideShape.quadraticCurveTo(-0.56, 0.62, -0.44, 0.44);
  sideShape.bezierCurveTo(-0.22, 0.26, 0.18, 0.22, 0.44, 0.36); // scooped waist dip
  sideShape.quadraticCurveTo(0.68, 0.50, 0.78, 0.40); // swan-neck prow crest
  sideShape.quadraticCurveTo(0.72, 0.12, 0.56, -0.02); // sweeping lower prow
  sideShape.closePath();

  const sidePanelGeo = trackGeo(new ExtrudeGeometry(sideShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 16,
  }));
  sidePanelGeo.translate(0, 0, -0.0275);

  // Ornate gilded brass top rail following the exact curve of each side wall
  const topTrimCurve = new CatmullRomCurve3([
    new Vector3(0, 0.60, -0.72),
    new Vector3(0, 0.46, -0.46),
    new Vector3(0, 0.28, -0.10),
    new Vector3(0, 0.30, 0.28),
    new Vector3(0, 0.43, 0.60),
    new Vector3(0, 0.40, 0.78),
  ]);
  const topTrimGeo = trackGeo(new TubeGeometry(topTrimCurve, 26, 0.026, 8, false));

  // Sweeping gilded brass runners with dramatic curled front scroll
  const runnerCurve = new CatmullRomCurve3([
    new Vector3(0, -0.22, -0.84),
    new Vector3(0, -0.25, -0.25),
    new Vector3(0, -0.24, 0.44),
    new Vector3(0, -0.14, 0.84),
    new Vector3(0, 0.08, 0.96),
    new Vector3(0, 0.22, 0.84),
    new Vector3(0, 0.14, 0.72),
  ]);
  const runnerGeo = trackGeo(new TubeGeometry(runnerCurve, 32, 0.028, 8, false));

  // Curved brass support struts connecting runners to sleigh hull
  const strutSpecs = [
    [new Vector3(0, -0.24, -0.54), new Vector3(0, -0.10, -0.58), new Vector3(0, 0.04, -0.48)],
    [new Vector3(0, -0.24, 0.02), new Vector3(0, -0.10, 0.08), new Vector3(0, 0.04, 0.02)],
    [new Vector3(0, -0.21, 0.54), new Vector3(0, -0.08, 0.60), new Vector3(0, 0.06, 0.52)],
  ];
  const strutGeos = strutSpecs.map(pts => trackGeo(new TubeGeometry(new CatmullRomCurve3(pts), 10, 0.02, 6, false)));

  for (const side of [-1, 1]) {
    const panel = new Mesh(sidePanelGeo, crimsonMat);
    panel.rotation.y = -Math.PI / 2;
    panel.position.set(side * 0.38, 0, 0);
    panel.castShadow = true;
    sleigh.add(panel);

    const trim = new Mesh(topTrimGeo, brassBrightMat);
    trim.position.set(side * 0.385, 0.01, 0);
    sleigh.add(trim);

    const runner = new Mesh(runnerGeo, brassMat);
    runner.position.set(side * 0.38, 0, 0);
    runner.castShadow = true;
    sleigh.add(runner);

    for (const geo of strutGeos) {
      const strut = new Mesh(geo, brassMat);
      strut.position.set(side * 0.37, 0, 0);
      sleigh.add(strut);
    }

    // Subtle brass filigree medallion along the sleigh flank
    const medallion = new Mesh(trackGeo(new TorusGeometry(0.085, 0.015, 6, 14)), brassBrightMat);
    medallion.rotation.y = Math.PI / 2;
    medallion.position.set(side * 0.422, 0.14, -0.08);
    sleigh.add(medallion);
  }

  // Cross-braces, lacquered cabin floor, velvet seat, curved prow & royal backrest
  const crossBraceGeo = trackGeo(new CylinderGeometry(0.018, 0.018, 0.76, 8));
  for (const cz of [-0.54, 0.02, 0.52]) {
    const brace = new Mesh(crossBraceGeo, brassMat);
    brace.rotation.z = Math.PI / 2;
    brace.position.set(0, -0.23, cz);
    sleigh.add(brace);
  }

  const floor = new Mesh(trackGeo(new BoxGeometry(0.76, 0.09, 1.32)), crimsonDeepMat);
  floor.position.set(0, 0.02, -0.08);
  floor.castShadow = true;
  sleigh.add(floor);

  const seat = new Mesh(trackGeo(new BoxGeometry(0.70, 0.14, 0.44)), velvetMat);
  seat.position.set(0, 0.12, 0.10);
  sleigh.add(seat);

  const prow = new Mesh(trackGeo(new BoxGeometry(0.76, 0.42, 0.075)), crimsonMat);
  prow.position.set(0, 0.21, 0.64);
  prow.rotation.x = 0.34;
  prow.castShadow = true;
  sleigh.add(prow);

  const prowScroll = new Mesh(trackGeo(new CylinderGeometry(0.04, 0.04, 0.80, 12)), brassBrightMat);
  prowScroll.rotation.z = Math.PI / 2;
  prowScroll.position.set(0, 0.40, 0.73);
  sleigh.add(prowScroll);

  const backRest = new Mesh(trackGeo(new BoxGeometry(0.76, 0.62, 0.08)), crimsonMat);
  backRest.position.set(0, 0.29, -0.71);
  backRest.rotation.x = -0.20;
  backRest.castShadow = true;
  sleigh.add(backRest);

  const backRoll = new Mesh(trackGeo(new CylinderGeometry(0.052, 0.052, 0.82, 12)), creamMat);
  backRoll.rotation.z = Math.PI / 2;
  backRoll.position.set(0, 0.59, -0.77);
  sleigh.add(backRoll);

  // ==============================================================
  // 1B. WARM GLOWING BRASS PROW LANTERN (Lights up sleigh & night sky!)
  // ==============================================================
  const lanternGroup = new Group();
  lanternGroup.position.set(0, 0.46, 0.82);

  const bracket = new Mesh(trackGeo(new CylinderGeometry(0.015, 0.015, 0.14, 6)), brassMat);
  bracket.rotation.x = Math.PI / 2;
  bracket.position.set(0, -0.02, -0.06);
  lanternGroup.add(bracket);

  const lanternCap = new Mesh(trackGeo(new ConeGeometry(0.075, 0.07, 6)), brassMat);
  lanternCap.position.y = 0.085;
  lanternGroup.add(lanternCap);

  const lanternBase = new Mesh(trackGeo(new CylinderGeometry(0.06, 0.045, 0.035, 6)), brassMat);
  lanternBase.position.y = -0.075;
  lanternGroup.add(lanternBase);

  const lanternCore = new Mesh(trackGeo(new CylinderGeometry(0.055, 0.048, 0.12, 8)), lanternGlassMat);
  lanternGroup.add(lanternCore);

  const lanternHalo = new Sprite(lanternHaloMat);
  lanternHalo.scale.set(0.74, 0.74, 1);
  lanternGroup.add(lanternHalo);

  const lanternLight = new PointLight('#ffd37a', 1.2, 7.5, 1.8);
  lanternLight.position.set(0, 0.04, 0.12);
  lanternGroup.add(lanternLight);

  sleigh.add(lanternGroup);

  // ==============================================================
  // 1C. BRIMMING GIFT SACK & RIBBONED PRESENTS IN REAR COMPARTMENT
  // ==============================================================
  const sack = new Mesh(trackGeo(new SphereGeometry(0.32, 14, 10)), pineMat);
  sack.scale.set(1.08, 0.96, 0.94);
  sack.position.set(0, 0.34, -0.40);
  sack.castShadow = true;
  sleigh.add(sack);

  const sackNeck = new Mesh(trackGeo(new ConeGeometry(0.14, 0.16, 10)), pineDeepMat);
  sackNeck.rotation.x = Math.PI;
  sackNeck.position.set(0, 0.62, -0.41);
  sleigh.add(sackNeck);

  const sackTie = new Mesh(trackGeo(new TorusGeometry(0.105, 0.024, 8, 14)), brassBrightMat);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(0, 0.59, -0.41);
  sleigh.add(sackTie);

  const miniGiftSpecs = [
    { pos: [-0.22, 0.48, -0.28], rot: [0.16, 0.38, 0.2], size: [0.19, 0.17, 0.19], mat: brassBrightMat, rib: crimsonMat },
    { pos: [0.22, 0.49, -0.32], rot: [-0.12, -0.32, -0.18], size: [0.18, 0.19, 0.18], mat: giftNavyMat, rib: brassBrightMat },
    { pos: [0.02, 0.62, -0.32], rot: [0.1, 0.55, -0.08], size: [0.16, 0.15, 0.16], mat: creamMat, rib: crimsonMat },
    { pos: [-0.12, 0.58, -0.52], rot: [-0.2, 0.25, 0.12], size: [0.15, 0.16, 0.15], mat: crimsonMat, rib: brassBrightMat },
  ];
  for (const spec of miniGiftSpecs) {
    const g = new Group();
    g.position.set(...spec.pos);
    g.rotation.set(...spec.rot);
    const b = new Mesh(trackGeo(new BoxGeometry(...spec.size)), spec.mat);
    b.castShadow = true;
    g.add(b);
    const r1 = new Mesh(trackGeo(new BoxGeometry(spec.size[0] + 0.014, spec.size[1] + 0.014, 0.036)), spec.rib);
    const r2 = new Mesh(trackGeo(new BoxGeometry(0.036, spec.size[1] + 0.014, spec.size[2] + 0.014)), spec.rib);
    g.add(r1, r2);
    sleigh.add(g);
  }

  // ==============================================================
  // 2. EXPRESSIVE HEIRLOOM SANTA CLAUS
  // ==============================================================
  const santa = new Group();
  santa.position.set(0, 0.24, 0.13);

  const torso = new Mesh(trackGeo(new CylinderGeometry(0.17, 0.24, 0.36, 14)), crimsonMat);
  torso.position.y = 0.16;
  torso.castShadow = true;
  santa.add(torso);

  // Fleece front coat trim strip
  const coatTrim = new Mesh(trackGeo(new BoxGeometry(0.075, 0.34, 0.06)), creamMat);
  coatTrim.position.set(0, 0.16, 0.18);
  santa.add(coatTrim);

  const belt = new Mesh(trackGeo(new CylinderGeometry(0.215, 0.222, 0.068, 14)), leatherMat);
  belt.position.y = 0.10;
  santa.add(belt);

  const buckle = new Mesh(trackGeo(new BoxGeometry(0.10, 0.082, 0.055)), brassBrightMat);
  buckle.position.set(0, 0.10, 0.21);
  santa.add(buckle);

  const collar = new Mesh(trackGeo(new TorusGeometry(0.165, 0.048, 8, 14)), creamMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.33;
  santa.add(collar);

  const head = new Mesh(trackGeo(new SphereGeometry(0.145, 14, 12)), skinMat);
  head.position.set(0, 0.45, 0.01);
  head.castShadow = true;
  santa.add(head);

  // Rosy cheeks + warm nose
  for (const side of [-1, 1]) {
    const cheek = new Mesh(trackGeo(new SphereGeometry(0.034, 8, 6)), cheekMat);
    cheek.position.set(side * 0.072, 0.43, 0.118);
    santa.add(cheek);
  }
  const santaNose = new Mesh(trackGeo(new SphereGeometry(0.03, 8, 6)), cheekMat);
  santaNose.position.set(0, 0.44, 0.145);
  santa.add(santaNose);

  // Flowing sculpted beard & mustache
  const beard = new Mesh(trackGeo(new SphereGeometry(0.135, 12, 10)), creamMat);
  beard.scale.set(1.06, 1.12, 0.88);
  beard.position.set(0, 0.36, 0.095);
  santa.add(beard);

  for (const side of [-1, 1]) {
    const stache = new Mesh(trackGeo(new CapsuleGeometry(0.026, 0.06, 4, 6)), creamMat);
    stache.position.set(side * 0.055, 0.405, 0.14);
    stache.rotation.z = side * -1.25;
    santa.add(stache);
  }

  // Curved draped Santa hat with gently bobbing pom-pom
  const hatPivot = new Group();
  hatPivot.position.set(0, 0.54, 0);

  const hatBrim = new Mesh(trackGeo(new TorusGeometry(0.142, 0.042, 8, 16)), creamMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.18;
  hatPivot.add(hatBrim);

  const hatSpine = new CatmullRomCurve3([
    new Vector3(0, 0.02, 0.01),
    new Vector3(0, 0.14, -0.04),
    new Vector3(0, 0.24, -0.15),
    new Vector3(0, 0.21, -0.28),
  ]);
  const hatTail = new Mesh(trackGeo(new TubeGeometry(hatSpine, 14, 0.075, 10, false)), crimsonMat);
  hatTail.castShadow = true;
  hatPivot.add(hatTail);

  const hatBase = new Mesh(trackGeo(new ConeGeometry(0.138, 0.22, 12)), crimsonMat);
  hatBase.position.set(0, 0.10, -0.02);
  hatBase.rotation.x = -0.35;
  hatPivot.add(hatBase);

  const hatPom = new Mesh(trackGeo(new SphereGeometry(0.056, 10, 8)), creamMat);
  hatPom.position.set(0, 0.205, -0.31);
  hatPivot.add(hatPom);
  santa.add(hatPivot);

  // Arms + fleece cuffs + leather mittens holding reins
  const armGeo = trackGeo(new CapsuleGeometry(0.052, 0.19, 6, 8));
  const cuffGeo = trackGeo(new TorusGeometry(0.052, 0.02, 6, 10));
  const mittenGeo = trackGeo(new SphereGeometry(0.048, 8, 6));
  for (const side of [-1, 1]) {
    const arm = new Mesh(armGeo, crimsonMat);
    arm.position.set(side * 0.21, 0.23, 0.14);
    arm.rotation.x = 1.18;
    arm.rotation.z = side * -0.22;
    santa.add(arm);

    const cuff = new Mesh(cuffGeo, creamMat);
    cuff.position.set(side * 0.23, 0.27, 0.25);
    cuff.rotation.x = 0.2;
    santa.add(cuff);

    const mitten = new Mesh(mittenGeo, leatherMat);
    mitten.position.set(side * 0.23, 0.28, 0.30);
    santa.add(mitten);
  }
  sleigh.add(santa);
  rig.add(sleigh);

  // ==============================================================
  // 3. FOUR SCULPTED GALLOPING REINDEER (Branching Antlers + Articulated Stride)
  // ==============================================================
  const deerBodyGeo = trackGeo(new CapsuleGeometry(0.125, 0.38, 6, 12));
  const deerChestGeo = trackGeo(new SphereGeometry(0.135, 10, 8));
  const deerNeckGeo = trackGeo(new CylinderGeometry(0.062, 0.102, 0.30, 10));
  const deerHeadCrownGeo = trackGeo(new SphereGeometry(0.088, 10, 8));
  const deerMuzzleGeo = trackGeo(new CylinderGeometry(0.042, 0.068, 0.18, 8));
  const deerEarGeo = trackGeo(new ConeGeometry(0.032, 0.095, 6));
  const deerTailGeo = trackGeo(new ConeGeometry(0.046, 0.12, 6));
  const deerSaddleGeo = trackGeo(new CylinderGeometry(0.134, 0.134, 0.24, 12, 1, false, -Math.PI * 0.72, Math.PI * 1.44));
  const deerUpperLegGeo = trackGeo(new CapsuleGeometry(0.032, 0.16, 4, 6));
  const deerLowerLegGeo = trackGeo(new CylinderGeometry(0.022, 0.018, 0.18, 6));
  const deerHoofGeo = trackGeo(new CylinderGeometry(0.024, 0.028, 0.045, 6));
  const collarGeo = trackGeo(new TorusGeometry(0.098, 0.024, 6, 12));
  const bellGeo = trackGeo(new SphereGeometry(0.04, 8, 6));
  const noseGeo = trackGeo(new SphereGeometry(0.046, 10, 8));
  const eyeGeo = trackGeo(new SphereGeometry(0.015, 6, 6));

  // Sweeping branching antler geometry via TubeGeometry
  const antlerBeamCurve = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0.055, 0.13, -0.02),
    new Vector3(0.11, 0.27, -0.07),
    new Vector3(0.13, 0.35, 0.02),
  ]);
  const antlerBeamGeo = trackGeo(new TubeGeometry(antlerBeamCurve, 12, 0.015, 6, false));
  const antlerTine1Geo = trackGeo(new CylinderGeometry(0.008, 0.013, 0.14, 5));
  const antlerTine2Geo = trackGeo(new CylinderGeometry(0.007, 0.012, 0.11, 5));

  const reindeerUnits = [];

  function buildReindeer({ x, z, isRudolph, phaseOffset, saddleMat }) {
    const deer = new Group();
    deer.position.set(x, 0.08, z);

    const body = new Mesh(deerBodyGeo, deerCoatMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    deer.add(body);

    const chest = new Mesh(deerChestGeo, deerNeckRuffMat);
    chest.scale.set(0.92, 0.96, 1.08);
    chest.position.set(0, -0.01, 0.16);
    deer.add(chest);

    // Festive embroidered harness blanket on the reindeer's back
    const saddle = new Mesh(deerSaddleGeo, saddleMat);
    saddle.rotation.x = Math.PI / 2;
    saddle.rotation.y = Math.PI;
    saddle.position.set(0, 0.012, -0.01);
    deer.add(saddle);

    const tail = new Mesh(deerTailGeo, creamMat);
    tail.rotation.x = -0.78;
    tail.position.set(0, 0.09, -0.29);
    deer.add(tail);

    const neck = new Mesh(deerNeckGeo, deerCoatMat);
    neck.position.set(0, 0.18, 0.25);
    neck.rotation.x = 0.34;
    neck.castShadow = true;
    deer.add(neck);

    const harnessCollar = new Mesh(collarGeo, crimsonMat);
    harnessCollar.position.set(0, 0.13, 0.23);
    harnessCollar.rotation.x = Math.PI / 2 + 0.34;
    deer.add(harnessCollar);

    const bell = new Mesh(bellGeo, brassBrightMat);
    bell.position.set(0, 0.04, 0.31);
    deer.add(bell);

    // Sculpted head + tapered muzzle + ears + eyes
    const headGroup = new Group();
    headGroup.position.set(0, 0.32, 0.33);

    const crown = new Mesh(deerHeadCrownGeo, deerCoatMat);
    crown.castShadow = true;
    headGroup.add(crown);

    const muzzle = new Mesh(deerMuzzleGeo, deerCoatMat);
    muzzle.rotation.x = Math.PI / 2 + 0.18;
    muzzle.position.set(0, -0.025, 0.11);
    headGroup.add(muzzle);

    for (const side of [-1, 1]) {
      const ear = new Mesh(deerEarGeo, deerCoatMat);
      ear.position.set(side * 0.072, 0.068, -0.03);
      ear.rotation.z = side * -0.72;
      ear.rotation.x = -0.25;
      headGroup.add(ear);

      const eye = new Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.062, 0.018, 0.062);
      headGroup.add(eye);

      // Branching majestic antler pair
      const antlerSide = new Group();
      antlerSide.position.set(side * 0.042, 0.075, -0.015);
      antlerSide.scale.x = side;
      const beam = new Mesh(antlerBeamGeo, antlerMat);
      antlerSide.add(beam);

      const tine1 = new Mesh(antlerTine1Geo, antlerMat);
      tine1.position.set(0.075, 0.19, 0.03);
      tine1.rotation.set(0.65, 0, -0.35);
      antlerSide.add(tine1);

      const tine2 = new Mesh(antlerTine2Geo, antlerMat);
      tine2.position.set(0.12, 0.30, -0.01);
      tine2.rotation.set(0.5, 0, -0.22);
      antlerSide.add(tine2);

      headGroup.add(antlerSide);
    }

    const nose = new Mesh(noseGeo, isRudolph ? rudolphNoseMat : deerHoofMat);
    nose.position.set(0, -0.032, 0.21);
    headGroup.add(nose);

    let glowSprite = null;
    if (isRudolph) {
      glowSprite = new Sprite(rudolphHaloMat);
      glowSprite.position.set(0, -0.032, 0.23);
      glowSprite.scale.set(0.58, 0.58, 1);
      headGroup.add(glowSprite);
    }

    deer.add(headGroup);

    // 4 articulated 2-joint legs (upper + lower shin + hoof)
    const legs = [];
    const legSpecs = [
      { lx: -0.08, lz: 0.17, front: true, sideBias: 0 },
      { lx: 0.08, lz: 0.17, front: true, sideBias: 0.38 },
      { lx: -0.08, lz: -0.17, front: false, sideBias: 0.22 },
      { lx: 0.08, lz: -0.17, front: false, sideBias: 0.58 },
    ];
    for (const spec of legSpecs) {
      const upperPivot = new Group();
      upperPivot.position.set(spec.lx, -0.04, spec.lz);
      const upper = new Mesh(deerUpperLegGeo, deerCoatMat);
      upper.position.y = -0.085;
      upperPivot.add(upper);

      const kneePivot = new Group();
      kneePivot.position.y = -0.165;
      const lower = new Mesh(deerLowerLegGeo, deerCoatMat);
      lower.position.y = -0.085;
      kneePivot.add(lower);

      const hoof = new Mesh(deerHoofGeo, deerHoofMat);
      hoof.position.y = -0.18;
      kneePivot.add(hoof);

      upperPivot.add(kneePivot);
      deer.add(upperPivot);
      legs.push({ upperPivot, kneePivot, front: spec.front, sideBias: spec.sideBias });
    }

    rig.add(deer);
    reindeerUnits.push({ deer, headGroup, legs, baseY: 0.08, phaseOffset, glowSprite });
  }

  buildReindeer({ x: -0.34, z: 1.18, isRudolph: false, phaseOffset: 0.0, saddleMat: pineMat });
  buildReindeer({ x: 0.34, z: 1.18, isRudolph: false, phaseOffset: 0.55, saddleMat: crimsonMat });
  buildReindeer({ x: -0.30, z: 2.38, isRudolph: false, phaseOffset: 1.15, saddleMat: crimsonMat });
  buildReindeer({ x: 0.30, z: 2.38, isRudolph: true, phaseOffset: 1.7, saddleMat: pineMat });

  // Gracefully draped catenary golden reins from Santa's mittens through both reindeer pairs
  for (const side of [-1, 1]) {
    const reinCurve = new CatmullRomCurve3([
      new Vector3(side * 0.23, 0.52, -0.04),
      new Vector3(side * 0.34, 0.26, 0.58),
      new Vector3(side * 0.34, 0.24, 1.38),
      new Vector3(side * 0.31, 0.16, 1.92),
      new Vector3(side * 0.30, 0.24, 2.58),
    ]);
    const rein = new Mesh(trackGeo(new TubeGeometry(reinCurve, 28, 0.012, 6, false)), brassBrightMat);
    rig.add(rein);
  }

  // Generous invisible hitbox so clicking moving 3D Santa feels effortless
  const hitMat = trackMat(new MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  }));
  const hitMesh = new Mesh(trackGeo(new BoxGeometry(2.35, 1.75, 5.15)), hitMat);
  hitMesh.position.set(0, 0.32, 0.80);
  hitMesh.name = 'SapaHolidaySantaHitbox';
  rig.add(hitMesh);

  group.add(rig);

  // ==============================================================
  // 4. GRAND SCENIC FLIGHT ARC OVER ASIA (Framed clear of right card!)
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
      opacity: 0.62,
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
    { box: creamMat, ribbon: crimsonMat },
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
      origin.x - dir.x * 0.72 + emitSide.x * sideOffset,
      origin.y + 0.22,
      origin.z - dir.z * 0.72 + emitSide.z * sideOffset,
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
  const SPARK_COUNT = 38;
  const SPARK_LIFE = 2.4;
  const SPARK_INTERVAL = 0.062;
  const FLIGHT_SPEED = 0.025;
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

  // Start gracefully over central-eastern Asia so sleigh + trail are heroically visible on load
  let phase = 0.14;
  let elapsed = 0;
  let emitTimer = 0;
  let trailTimer = 0;
  let nextSparkIdx = 0;

  // Dynamic sky mood luminosity tuning (brighter lantern + wake in Senja & Malam!)
  let moodLanternIntensity = 1.2;
  let moodHaloScale = 0.72;
  let moodHaloOpacity = 0.72;
  let moodRibbonOpacity = 0.56;
  let moodSparkBoost = 0.88;

  function applySkyMood(mood) {
    if (mood === 'malam') {
      moodLanternIntensity = 3.4;
      moodHaloScale = 1.18;
      moodHaloOpacity = 0.96;
      moodRibbonOpacity = 0.94;
      moodSparkBoost = 1.0;
    } else if (mood === 'senja') {
      moodLanternIntensity = 2.2;
      moodHaloScale = 0.96;
      moodHaloOpacity = 0.90;
      moodRibbonOpacity = 0.84;
      moodSparkBoost = 0.95;
    } else {
      moodLanternIntensity = 1.35;
      moodHaloScale = 0.78;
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
    const spread = 0.36 + (nextSparkIdx % 4) * 0.09;
    emitSide.crossVectors(dir, upVec).normalize();

    spark.age = initialAge;
    spark.baseScale = 0.30 + (nextSparkIdx % 4) * 0.10;
    spark.vel.set(
      -dir.x * 0.26 + emitSide.x * sideSign * 0.11,
      -0.05 + ((nextSparkIdx % 3) - 1) * 0.08,
      -dir.z * 0.26 + emitSide.z * sideSign * 0.11,
    );

    spark.sprite.position.set(
      origin.x - dir.x * 1.68 + emitSide.x * sideSign * spread + spark.vel.x * initialAge,
      origin.y - 0.24 + ((nextSparkIdx % 5) - 2) * 0.06 + spark.vel.y * initialAge,
      origin.z - dir.z * 1.68 + emitSide.z * sideSign * spread + spark.vel.z * initialAge,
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
      localRunnerOffset.set(r.sideSign * 0.38, -0.22, -1.26);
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

    // Subtle wind flutter on Santa's floppy hat & warm lantern flicker
    hatPivot.rotation.z = Math.sin(elapsed * 4.2) * 0.06;
    hatPivot.rotation.x = Math.cos(elapsed * 3.6) * 0.04;
    const lanternPulse = moodHaloScale * (0.94 + 0.09 * Math.sin(elapsed * 7.2));
    lanternHalo.scale.set(lanternPulse, lanternPulse, 1);

    // Animate reindeer articulated galloping stride & Rudolph nose pulse
    for (const unit of reindeerUnits) {
      const gallop = elapsed * 8.2 + unit.phaseOffset;
      unit.deer.position.y = unit.baseY + Math.sin(gallop) * 0.10;
      unit.deer.rotation.x = Math.cos(gallop) * 0.14;
      unit.headGroup.rotation.x = -Math.cos(gallop) * 0.08;
      for (const leg of unit.legs) {
        const g = gallop + leg.sideBias;
        const swing = leg.front ? Math.sin(g) * 0.78 : -Math.sin(g) * 0.74;
        leg.upperPivot.rotation.x = swing;
        // Articulated knee fold during recovery stroke
        leg.kneePivot.rotation.x = leg.front
          ? Math.max(0, -Math.cos(g)) * 0.85
          : -Math.max(0, Math.cos(g)) * 0.75;
      }
      if (unit.glowSprite) {
        const pulse = (moodHaloScale * 0.78) + 0.14 * Math.sin(elapsed * 6.5);
        unit.glowSprite.scale.set(pulse, pulse, 1);
      }
    }
  }

  function seedInitialTrailAndGifts() {
    // Pre-seed ribbon trail cleanly along Santa's recent flight arc so frame 1 has a luminous wake
    for (let i = TRAIL_POINTS - 1; i >= 0; i--) {
      const pastAge = i * TRAIL_STEP;
      const pastPhase = ((phase - pastAge * FLIGHT_SPEED) % 1 + 1) % 1;
      computeRigTransformAt(pastPhase, elapsed - pastAge);
      worldRightVec.copy(xAxis).applyQuaternion(rig.quaternion).normalize();
      for (const r of ribbons) {
        localRunnerOffset.set(r.sideSign * 0.38, -0.22, -1.26);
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

    // Pre-seed 2 parachute gifts along recent trail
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
