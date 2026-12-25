import {
  BoxGeometry, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry,
  DataTexture, Group, LinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Quaternion, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
  TorusGeometry, Vector3,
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
      const cross = Math.exp(-Math.abs(dx) * 9) * Math.exp(-Math.abs(dy) * 2.4)
        + Math.exp(-Math.abs(dy) * 9) * Math.exp(-Math.abs(dx) * 2.4);
      const intensity = MathUtils.clamp(glow * 0.85 + cross * 0.55 * Math.max(0, 1 - r), 0, 1);
      const idx = (row * size + col) * 4;
      bytes[idx] = 255;
      bytes[idx + 1] = Math.round(MathUtils.lerp(222, 255, intensity));
      bytes[idx + 2] = Math.round(MathUtils.lerp(136, 245, intensity));
      bytes[idx + 3] = Math.round(intensity * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeRedGlowTexture() {
  const size = 48;
  const bytes = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const r = Math.hypot((col - half) / half, (row - half) / half);
      const a = Math.max(0, 1 - r) ** 2.4;
      const idx = (row * size + col) * 4;
      bytes[idx] = 255;
      bytes[idx + 1] = 74;
      bytes[idx + 2] = 62;
      bytes[idx + 3] = Math.round(a * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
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
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };

  // Handcrafted miniature diorama materials matching Sapa Asia's botanical palette
  const crimsonMat = trackMat(new MeshStandardMaterial({ color: '#b52d26', roughness: 0.34, metalness: 0.12 }));
  const crimsonDeepMat = trackMat(new MeshStandardMaterial({ color: '#841c17', roughness: 0.42, metalness: 0.14 }));
  const goldMat = trackMat(new MeshStandardMaterial({ color: '#e5ac47', roughness: 0.24, metalness: 0.62 }));
  const creamMat = trackMat(new MeshStandardMaterial({ color: '#fffcf2', roughness: 0.62, metalness: 0.02 }));
  const sackMat = trackMat(new MeshStandardMaterial({ color: '#1b5c43', roughness: 0.72, metalness: 0.04 }));
  const skinMat = trackMat(new MeshStandardMaterial({ color: '#f4c7a6', roughness: 0.58, metalness: 0.02 }));
  const beltMat = trackMat(new MeshStandardMaterial({ color: '#1b201e', roughness: 0.55, metalness: 0.18 }));
  const giftBlueMat = trackMat(new MeshStandardMaterial({ color: '#2b6d8a', roughness: 0.48, metalness: 0.08 }));
  const deerCoatMat = trackMat(new MeshStandardMaterial({ color: '#7b4b2a', roughness: 0.78, metalness: 0.03 }));
  const deerBellyMat = trackMat(new MeshStandardMaterial({ color: '#b48358', roughness: 0.82, metalness: 0.02 }));
  const antlerMat = trackMat(new MeshStandardMaterial({ color: '#422816', roughness: 0.85, metalness: 0.02 }));
  const darkNoseMat = trackMat(new MeshStandardMaterial({ color: '#241812', roughness: 0.5, metalness: 0.1 }));
  const rudolphNoseMat = trackMat(new MeshBasicMaterial({ color: '#ff3429', toneMapped: false }));

  const sparkleTex = makeSparkleTexture();
  const redGlowTex = makeRedGlowTexture();
  const rudolphHaloMat = trackMat(new SpriteMaterial({
    map: redGlowTex,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    toneMapped: false,
  }));

  // Main articulated flight rig (+Z = forward, -Z = rear)
  const rig = new Group();
  rig.scale.setScalar(1.22);

  // ==============================================================
  // 1. CRIMSON & BRASS SLEIGH (z = -0.85 .. +0.62)
  // ==============================================================
  const sleigh = new Group();
  sleigh.position.set(0, 0, -0.35);

  const runnerBarGeo = trackGeo(new BoxGeometry(0.055, 0.055, 1.48));
  const runnerScrollGeo = trackGeo(new TorusGeometry(0.16, 0.03, 8, 16, Math.PI * 1.2));
  const strutGeo = trackGeo(new CylinderGeometry(0.024, 0.024, 0.24, 8));
  const sideWallGeo = trackGeo(new BoxGeometry(0.06, 0.30, 1.12));
  const sideTrimGeo = trackGeo(new BoxGeometry(0.072, 0.05, 1.16));

  for (const side of [-1, 1]) {
    const runner = new Mesh(runnerBarGeo, goldMat);
    runner.position.set(side * 0.35, -0.24, -0.04);
    runner.castShadow = true;
    sleigh.add(runner);

    const scroll = new Mesh(runnerScrollGeo, goldMat);
    scroll.rotation.y = Math.PI / 2;
    scroll.rotation.z = -0.45;
    scroll.position.set(side * 0.35, -0.09, 0.68);
    sleigh.add(scroll);

    for (const sz of [-0.46, 0.02, 0.44]) {
      const strut = new Mesh(strutGeo, goldMat);
      strut.position.set(side * 0.34, -0.12, sz);
      sleigh.add(strut);
    }

    const wall = new Mesh(sideWallGeo, crimsonMat);
    wall.position.set(side * 0.36, 0.14, -0.04);
    wall.castShadow = true;
    sleigh.add(wall);

    const trim = new Mesh(sideTrimGeo, goldMat);
    trim.position.set(side * 0.365, 0.295, -0.04);
    sleigh.add(trim);
  }

  const floor = new Mesh(trackGeo(new BoxGeometry(0.76, 0.12, 1.14)), crimsonDeepMat);
  floor.position.set(0, 0.01, -0.04);
  floor.castShadow = true;
  sleigh.add(floor);

  // Curved front dash & high sculpted backrest
  const frontDash = new Mesh(trackGeo(new BoxGeometry(0.78, 0.34, 0.08)), crimsonMat);
  frontDash.position.set(0, 0.19, 0.54);
  frontDash.rotation.x = 0.28;
  frontDash.castShadow = true;
  sleigh.add(frontDash);

  const dashTrim = new Mesh(trackGeo(new CylinderGeometry(0.036, 0.036, 0.80, 10)), goldMat);
  dashTrim.rotation.z = Math.PI / 2;
  dashTrim.position.set(0, 0.35, 0.59);
  sleigh.add(dashTrim);

  const backRest = new Mesh(trackGeo(new BoxGeometry(0.78, 0.46, 0.085)), crimsonMat);
  backRest.position.set(0, 0.24, -0.62);
  backRest.rotation.x = -0.22;
  backRest.castShadow = true;
  sleigh.add(backRest);

  const backTrim = new Mesh(trackGeo(new CylinderGeometry(0.045, 0.045, 0.82, 12)), creamMat);
  backTrim.rotation.z = Math.PI / 2;
  backTrim.position.set(0, 0.46, -0.67);
  sleigh.add(backTrim);

  // Emerald gift sack + festive wrapped presents tucked behind Santa
  const sack = new Mesh(trackGeo(new SphereGeometry(0.29, 14, 10)), sackMat);
  sack.scale.set(1.06, 0.94, 0.92);
  sack.position.set(0, 0.31, -0.34);
  sack.castShadow = true;
  sleigh.add(sack);

  const sackTie = new Mesh(trackGeo(new TorusGeometry(0.11, 0.025, 8, 14)), goldMat);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(0, 0.55, -0.34);
  sleigh.add(sackTie);

  const gift1 = new Mesh(trackGeo(new BoxGeometry(0.18, 0.16, 0.18)), goldMat);
  gift1.position.set(-0.21, 0.44, -0.25);
  gift1.rotation.set(0.15, 0.35, 0.18);
  sleigh.add(gift1);

  const gift2 = new Mesh(trackGeo(new BoxGeometry(0.16, 0.18, 0.16)), giftBlueMat);
  gift2.position.set(0.20, 0.45, -0.30);
  gift2.rotation.set(-0.12, -0.3, -0.15);
  sleigh.add(gift2);

  const gift3 = new Mesh(trackGeo(new BoxGeometry(0.15, 0.14, 0.15)), creamMat);
  gift3.position.set(0.02, 0.57, -0.36);
  gift3.rotation.y = 0.5;
  sleigh.add(gift3);

  // ==============================================================
  // 2. SANTA CLAUS (seated in front seat holding golden reins)
  // ==============================================================
  const santa = new Group();
  santa.position.set(0, 0.24, 0.14);

  const torso = new Mesh(trackGeo(new CylinderGeometry(0.165, 0.22, 0.34, 12)), crimsonMat);
  torso.position.y = 0.15;
  torso.castShadow = true;
  santa.add(torso);

  const belt = new Mesh(trackGeo(new CylinderGeometry(0.205, 0.21, 0.065, 12)), beltMat);
  belt.position.y = 0.10;
  santa.add(belt);

  const buckle = new Mesh(trackGeo(new BoxGeometry(0.09, 0.075, 0.05)), goldMat);
  buckle.position.set(0, 0.10, 0.20);
  santa.add(buckle);

  const collar = new Mesh(trackGeo(new TorusGeometry(0.155, 0.042, 8, 14)), creamMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.31;
  santa.add(collar);

  const head = new Mesh(trackGeo(new SphereGeometry(0.135, 12, 10)), skinMat);
  head.position.set(0, 0.43, 0.01);
  head.castShadow = true;
  santa.add(head);

  const beard = new Mesh(trackGeo(new SphereGeometry(0.125, 10, 8)), creamMat);
  beard.scale.set(1.02, 0.96, 0.84);
  beard.position.set(0, 0.37, 0.09);
  santa.add(beard);

  const hatBrim = new Mesh(trackGeo(new TorusGeometry(0.132, 0.036, 8, 14)), creamMat);
  hatBrim.rotation.x = Math.PI / 2 - 0.16;
  hatBrim.position.set(0, 0.515, 0);
  santa.add(hatBrim);

  const hatCone = new Mesh(trackGeo(new ConeGeometry(0.128, 0.28, 12)), crimsonMat);
  hatCone.position.set(0, 0.63, -0.06);
  hatCone.rotation.x = -0.38;
  hatCone.castShadow = true;
  santa.add(hatCone);

  const hatPom = new Mesh(trackGeo(new SphereGeometry(0.052, 10, 8)), creamMat);
  hatPom.position.set(0, 0.75, -0.13);
  santa.add(hatPom);

  // Arms reaching forward toward reins
  const armGeo = trackGeo(new CapsuleGeometry(0.05, 0.18, 5, 8));
  for (const side of [-1, 1]) {
    const arm = new Mesh(armGeo, crimsonMat);
    arm.position.set(side * 0.21, 0.22, 0.13);
    arm.rotation.x = 1.15;
    arm.rotation.z = side * -0.22;
    santa.add(arm);
  }
  sleigh.add(santa);
  rig.add(sleigh);

  // ==============================================================
  // 3. FOUR GALLOPING 3D REINDEER (2 pairs, Rudolph in lead!)
  // ==============================================================
  const deerBodyGeo = trackGeo(new CapsuleGeometry(0.125, 0.34, 6, 10));
  const deerNeckGeo = trackGeo(new CylinderGeometry(0.065, 0.095, 0.26, 8));
  const deerHeadGeo = trackGeo(new BoxGeometry(0.115, 0.115, 0.22));
  const deerLegGeo = trackGeo(new CylinderGeometry(0.028, 0.022, 0.28, 6));
  const deerTailGeo = trackGeo(new ConeGeometry(0.042, 0.11, 6));
  const collarGeo = trackGeo(new TorusGeometry(0.092, 0.022, 6, 12));
  const bellGeo = trackGeo(new SphereGeometry(0.036, 8, 6));
  const noseGeo = trackGeo(new SphereGeometry(0.042, 10, 8));
  const antlerMainGeo = trackGeo(new CylinderGeometry(0.015, 0.018, 0.24, 6));
  const antlerTineGeo = trackGeo(new CylinderGeometry(0.011, 0.014, 0.12, 5));

  const reindeerUnits = [];

  function buildReindeer({ x, z, isRudolph, phaseOffset }) {
    const deer = new Group();
    deer.position.set(x, 0.08, z);

    const body = new Mesh(deerBodyGeo, deerCoatMat);
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    deer.add(body);

    const belly = new Mesh(trackGeo(new SphereGeometry(0.11, 8, 6)), deerBellyMat);
    belly.scale.set(0.95, 0.72, 1.85);
    belly.position.set(0, -0.05, 0);
    deer.add(belly);

    const tail = new Mesh(deerTailGeo, creamMat);
    tail.rotation.x = -0.85;
    tail.position.set(0, 0.08, -0.27);
    deer.add(tail);

    const neck = new Mesh(deerNeckGeo, deerCoatMat);
    neck.position.set(0, 0.15, 0.23);
    neck.rotation.x = 0.36;
    neck.castShadow = true;
    deer.add(neck);

    const harnessCollar = new Mesh(collarGeo, crimsonMat);
    harnessCollar.position.set(0, 0.11, 0.21);
    harnessCollar.rotation.x = Math.PI / 2 + 0.35;
    deer.add(harnessCollar);

    const bell = new Mesh(bellGeo, goldMat);
    bell.position.set(0, 0.03, 0.29);
    deer.add(bell);

    const headMesh = new Mesh(deerHeadGeo, deerCoatMat);
    headMesh.position.set(0, 0.28, 0.34);
    headMesh.rotation.x = 0.12;
    headMesh.castShadow = true;
    deer.add(headMesh);

    const nose = new Mesh(noseGeo, isRudolph ? rudolphNoseMat : darkNoseMat);
    nose.position.set(0, 0.275, 0.465);
    deer.add(nose);

    let glowSprite = null;
    if (isRudolph) {
      glowSprite = new Sprite(rudolphHaloMat);
      glowSprite.position.set(0, 0.275, 0.48);
      glowSprite.scale.set(0.46, 0.46, 1);
      deer.add(glowSprite);
    }

    for (const side of [-1, 1]) {
      const mainAntler = new Mesh(antlerMainGeo, antlerMat);
      mainAntler.position.set(side * 0.075, 0.43, 0.29);
      mainAntler.rotation.z = side * -0.34;
      mainAntler.rotation.x = -0.22;
      deer.add(mainAntler);

      const tine = new Mesh(antlerTineGeo, antlerMat);
      tine.position.set(side * 0.115, 0.46, 0.34);
      tine.rotation.z = side * -0.58;
      tine.rotation.x = 0.48;
      deer.add(tine);
    }

    // 4 animated legs pivoted from shoulders & hips
    const legs = [];
    const legSpecs = [
      { lx: -0.075, lz: 0.16, front: true },
      { lx: 0.075, lz: 0.16, front: true },
      { lx: -0.075, lz: -0.16, front: false },
      { lx: 0.075, lz: -0.16, front: false },
    ];
    for (const spec of legSpecs) {
      const pivot = new Group();
      pivot.position.set(spec.lx, -0.04, spec.lz);
      const limb = new Mesh(deerLegGeo, deerCoatMat);
      limb.position.y = -0.14;
      pivot.add(limb);
      deer.add(pivot);
      legs.push({ pivot, front: spec.front });
    }

    rig.add(deer);
    reindeerUnits.push({ deer, legs, baseY: 0.08, phaseOffset, glowSprite });
  }

  buildReindeer({ x: -0.30, z: 1.08, isRudolph: false, phaseOffset: 0.0 });
  buildReindeer({ x: 0.30, z: 1.08, isRudolph: false, phaseOffset: 0.55 });
  buildReindeer({ x: -0.28, z: 2.18, isRudolph: false, phaseOffset: 1.1 });
  buildReindeer({ x: 0.28, z: 2.18, isRudolph: true, phaseOffset: 1.65 });

  // Twin slender golden reins running from sleigh front to lead reindeer
  const reinGeo = trackGeo(new CylinderGeometry(0.012, 0.012, 2.32, 6));
  for (const side of [-1, 1]) {
    const rein = new Mesh(reinGeo, goldMat);
    rein.rotation.x = Math.PI / 2;
    rein.position.set(side * 0.28, 0.24, 1.18);
    rig.add(rein);
  }

  // Generous invisible hitbox so clicking moving 3D Santa feels effortless
  const hitMat = trackMat(new MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  }));
  const hitMesh = new Mesh(trackGeo(new BoxGeometry(2.15, 1.55, 4.75)), hitMat);
  hitMesh.position.set(0, 0.25, 0.72);
  hitMesh.name = 'SapaHolidaySantaHitbox';
  rig.add(hitMesh);

  group.add(rig);

  // ==============================================================
  // 4. SWEEPING 3D FLIGHT CURVE OVER THE ASIA CONTINENT
  // ==============================================================
  const flightCurve = new CatmullRomCurve3(
    [
      new Vector3(centerX - 7.8, 5.1, centerZ - 4.4),
      new Vector3(centerX + 0.4, 5.7, centerZ - 5.1),
      new Vector3(centerX + 8.4, 5.0, centerZ - 2.2),
      new Vector3(centerX + 6.4, 4.4, centerZ + 3.6),
      new Vector3(centerX - 2.0, 4.8, centerZ + 4.4),
      new Vector3(centerX - 9.4, 4.7, centerZ + 0.4),
    ],
    true,
    'centripetal',
    0.5,
  );

  const goldTint = new Color('#ffd97d');
  const frostTint = new Color('#fffdf6');

  // ==============================================================
  // 5B. DROPPED 3D WRAPPED PRESENTS WITH MINIATURE PARACHUTES
  // ==============================================================
  const GIFT_POOL = 9;
  const GIFT_DROP_INTERVAL = 1.65;
  const GIFT_REST_DURATION = 2.6;
  const giftBoxGeo = trackGeo(new BoxGeometry(0.38, 0.32, 0.38));
  const giftRibbonXGeo = trackGeo(new BoxGeometry(0.405, 0.34, 0.085));
  const giftRibbonZGeo = trackGeo(new BoxGeometry(0.085, 0.34, 0.405));
  const giftBowGeo = trackGeo(new TorusGeometry(0.075, 0.024, 6, 10));
  const chuteCanopyGeo = trackGeo(new SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const chuteRimGeo = trackGeo(new TorusGeometry(0.35, 0.024, 6, 14));
  const chuteCordGeo = trackGeo(new CylinderGeometry(0.009, 0.009, 0.48, 5));
  const giftHitGeo = trackGeo(new BoxGeometry(0.88, 1.05, 0.88));
  const chuteCreamMat = trackMat(new MeshStandardMaterial({ color: '#fffaf0', roughness: 0.68, metalness: 0.02 }));
  const chuteRedRimMat = trackMat(new MeshStandardMaterial({ color: '#c4312b', roughness: 0.45, metalness: 0.08 }));
  const cordMat = trackMat(new MeshBasicMaterial({ color: '#f3e5c5' }));

  const giftPalettes = [
    { box: crimsonMat, ribbon: goldMat },
    { box: sackMat, ribbon: goldMat },
    { box: goldMat, ribbon: crimsonMat },
    { box: creamMat, ribbon: crimsonMat },
    { box: giftBlueMat, ribbon: goldMat },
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
    bowA.position.set(-0.055, 0.19, 0);
    bowA.rotation.set(0.2, 0.4, 0.5);
    const bowB = new Mesh(giftBowGeo, pal.ribbon);
    bowB.position.set(0.055, 0.19, 0);
    bowB.rotation.set(0.2, -0.4, -0.5);
    boxGroup.add(bowA, bowB);
    root.add(boxGroup);

    // Cute miniature parachute canopy that pops open shortly after leaving the sleigh
    const chute = new Group();
    chute.position.y = 0.58;
    const canopy = new Mesh(chuteCanopyGeo, chuteCreamMat);
    canopy.castShadow = true;
    chute.add(canopy);
    const rim = new Mesh(chuteRimGeo, chuteRedRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    chute.add(rim);

    for (const [cx, cz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
      const cord = new Mesh(chuteCordGeo, cordMat);
      cord.position.set(cx * 0.72, -0.22, cz * 0.72);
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
      state: 'idle', // 'idle' | 'falling' | 'landed'
      age: 0,
      landAge: 0,
      groundY: 0.25,
      swayPhase: i * 1.43,
      spinSpeed: (i % 2 === 0 ? 1 : -1) * (0.95 + (i % 3) * 0.35),
      vel: new Vector3(),
    });
  }

  // Festive golden burst particles when a landed gift pops away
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
      b.baseScale = 0.36 + (k % 3) * 0.1;
      b.vel.set(Math.cos(angle) * speed, 0.95 + (k % 2) * 0.45, Math.sin(angle) * speed);
      b.sprite.position.set(origin.x, origin.y + 0.18, origin.z);
      b.sprite.scale.setScalar(b.baseScale);
      b.mat.opacity = 0.95;
      b.sprite.visible = true;
    }
  }

  let nextGiftIdx = 0;
  let dropTimer = 0.45;

  function dropGiftFrom(origin, dir, initialAge = 0) {
    const gift = fallingGifts[nextGiftIdx];
    nextGiftIdx = (nextGiftIdx + 1) % GIFT_POOL;
    emitSide.crossVectors(dir, upVec).normalize();
    const sideOffset = ((nextGiftIdx % 2 === 0) ? 1 : -1) * (0.28 + (nextGiftIdx % 3) * 0.14);

    gift.state = 'falling';
    gift.age = 0;
    gift.landAge = 0;
    gift.root.position.set(
      origin.x - dir.x * 0.68 + emitSide.x * sideOffset,
      origin.y + 0.18,
      origin.z - dir.z * 0.68 + emitSide.z * sideOffset,
    );
    gift.vel.set(
      dir.x * 0.42 + emitSide.x * sideOffset * 0.55,
      0.58,
      dir.z * 0.42 + emitSide.z * sideOffset * 0.55,
    );
    const sampled = sampleSurface ? sampleSurface(gift.root.position.x, gift.root.position.z) : null;
    gift.groundY = (sampled !== null ? sampled : 0.06) + 0.17;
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
      // Brief upward pop out of Santa's sack, then parachute deploys smoothly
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

      // Refresh landing elevation as gift drifts slightly horizontally
      if (sampleSurface) {
        const s = sampleSurface(gift.root.position.x, gift.root.position.z);
        gift.groundY = (s !== null ? s : 0.06) + 0.17;
      }
      if (gift.root.position.y <= gift.groundY) {
        gift.root.position.y = gift.groundY;
        gift.root.rotation.set(0, gift.root.rotation.y, 0);
        gift.state = 'landed';
        gift.landAge = 0;
      }
    } else if (gift.state === 'landed') {
      gift.landAge += dt;
      // Parachute collapses cleanly on touchdown
      const collapse = 1 - MathUtils.smoothstep(gift.landAge, 0, 0.28);
      gift.chute.visible = collapse > 0.02;
      if (gift.chute.visible) {
        gift.chute.scale.set(collapse, collapse * 0.65, collapse);
        gift.chute.position.y = MathUtils.lerp(0.16, 0.58, collapse);
      } else {
        gift.chute.position.y = 0.58;
      }
      // Cute miniature elastic squash-and-bounce on landing
      if (gift.landAge < 0.42) {
        const b = Math.sin((gift.landAge / 0.42) * Math.PI);
        gift.boxGroup.scale.set(1 + b * 0.18, 1 - b * 0.16, 1 + b * 0.18);
      } else {
        gift.boxGroup.scale.setScalar(1);
      }
      // Shrink cleanly at end of rest & burst into golden holiday sparkles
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
  // 5. GOLDEN STARDUST TRAIL BEHIND SLEIGH RUNNERS
  // ==============================================================
  const SPARK_COUNT = 30;
  const SPARK_LIFE = 2.1;
  const SPARK_INTERVAL = 0.072;
  const FLIGHT_SPEED = 0.026;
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
      baseScale: 0.34,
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
  const emitPos = new Vector3();
  const emitTang = new Vector3();
  const emitSide = new Vector3();

  // Start over northern/central Asia heading east so Santa is immediately visible on load
  let phase = 0.06;
  let elapsed = 0;
  let emitTimer = 0;
  let nextSparkIdx = 0;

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
    const scale = spark.baseScale * (1.08 - t * 0.52) * twinkle;
    spark.sprite.scale.set(scale, scale, 1);
    spark.mat.opacity = 0.88 * fadeIn * fadeOut * twinkle;
    spark.sprite.visible = spark.mat.opacity > 0.015;
  }

  function spawnSparkAt(origin, dir, initialAge = 0) {
    const spark = sparks[nextSparkIdx];
    nextSparkIdx = (nextSparkIdx + 1) % SPARK_COUNT;
    const sideSign = nextSparkIdx % 2 === 0 ? 1 : -1;
    const spread = 0.24 + (nextSparkIdx % 4) * 0.08;
    emitSide.crossVectors(dir, upVec).normalize();

    spark.age = initialAge;
    spark.baseScale = 0.28 + (nextSparkIdx % 4) * 0.095;
    spark.vel.set(
      -dir.x * 0.24 + emitSide.x * sideSign * 0.09,
      -0.06 + ((nextSparkIdx % 3) - 1) * 0.07,
      -dir.z * 0.24 + emitSide.z * sideSign * 0.09,
    );

    spark.sprite.position.set(
      origin.x - dir.x * 1.45 + emitSide.x * sideSign * spread + spark.vel.x * initialAge,
      origin.y - 0.18 + ((nextSparkIdx % 5) - 2) * 0.05 + spark.vel.y * initialAge,
      origin.z - dir.z * 1.45 + emitSide.z * sideSign * spread + spark.vel.z * initialAge,
    );
    spark.sprite.visible = true;
    applySparkVisual(spark);
  }

  function updateTransform(t) {
    const u = ((t % 1) + 1) % 1;
    flightCurve.getPointAt(u, pos);
    flightCurve.getTangentAt(u, tangent).normalize();
    flightCurve.getTangentAt((u + 0.016) % 1, nextTangent).normalize();

    crossVec.crossVectors(tangent, nextTangent);
    const bank = MathUtils.clamp(crossVec.y * 12.5, -0.44, 0.44);

    // Gentle magical floating bob along Y
    rig.position.set(pos.x, pos.y + Math.sin(elapsed * 2.1) * 0.14, pos.z);
    lookTarget.copy(pos).add(tangent);
    rotMat.lookAt(lookTarget, pos, upVec);
    targetQuat.setFromRotationMatrix(rotMat);
    rollQuat.setFromAxisAngle(zAxis, -bank);
    rig.quaternion.copy(targetQuat).multiply(rollQuat);

    // Animate reindeer galloping stride & Rudolph nose pulse
    for (const unit of reindeerUnits) {
      const gallop = elapsed * 8.4 + unit.phaseOffset;
      unit.deer.position.y = unit.baseY + Math.sin(gallop) * 0.085;
      unit.deer.rotation.x = Math.cos(gallop) * 0.12;
      for (const leg of unit.legs) {
        leg.pivot.rotation.x = leg.front
          ? Math.sin(gallop + 0.4) * 0.72
          : -Math.sin(gallop + 0.4) * 0.68;
      }
      if (unit.glowSprite) {
        const pulse = 0.42 + 0.14 * Math.sin(elapsed * 6.5);
        unit.glowSprite.scale.set(pulse, pulse, 1);
      }
    }
  }

  function seedInitialSparks() {
    for (let i = SPARK_COUNT - 1; i >= 1; i--) {
      const age = i * SPARK_INTERVAL;
      if (age >= SPARK_LIFE) continue;
      const pastPhase = ((phase - age * FLIGHT_SPEED) % 1 + 1) % 1;
      flightCurve.getPointAt(pastPhase, emitPos);
      flightCurve.getTangentAt(pastPhase, emitTang).normalize();
      spawnSparkAt(emitPos, emitTang, age);
    }
    // Pre-seed 3 falling parachute gifts staggered along Santa's recent trail so frame 1 is alive
    for (const pastAge of [3.2, 1.85, 0.55]) {
      const pastPhase = ((phase - pastAge * FLIGHT_SPEED) % 1 + 1) % 1;
      flightCurve.getPointAt(pastPhase, emitPos);
      flightCurve.getTangentAt(pastPhase, emitTang).normalize();
      dropGiftFrom(emitPos, emitTang, pastAge);
    }
  }

  updateTransform(phase);
  seedInitialSparks();

  return {
    group,
    hitMesh,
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
      sparkleTex.dispose();
      redGlowTex.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
