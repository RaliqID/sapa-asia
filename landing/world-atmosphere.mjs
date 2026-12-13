import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, Color,
  ConeGeometry, CylinderGeometry, DataTexture, DoubleSide, Float32BufferAttribute, Group,
  Line, LineBasicMaterial, LinearFilter, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Quaternion, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
  Vector3,
} from './vendor/three.module.js';

const cloudForms = [
  [[0.18, 0.37, 0.15, 0.20], [0.29, 0.48, 0.19, 0.30], [0.44, 0.56, 0.18, 0.36],
    [0.57, 0.49, 0.18, 0.28], [0.70, 0.51, 0.15, 0.29], [0.81, 0.37, 0.16, 0.21]],
  [[0.18, 0.50, 0.13, 0.29], [0.32, 0.39, 0.20, 0.24], [0.45, 0.54, 0.17, 0.34],
    [0.58, 0.62, 0.17, 0.33], [0.73, 0.48, 0.17, 0.28], [0.83, 0.37, 0.14, 0.21]],
  [[0.16, 0.42, 0.15, 0.22], [0.31, 0.53, 0.18, 0.31], [0.48, 0.60, 0.20, 0.35],
    [0.64, 0.52, 0.17, 0.30], [0.78, 0.44, 0.16, 0.23]],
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
      const density = cloudDensity(x + low * 0.014, y + high * 0.08, form) + low * 0.23 + high * 0.10;
      const frame = MathUtils.smoothstep(Math.min(x, 1 - x, y, 1 - y), 0.015, 0.10);
      const alpha = MathUtils.smoothstep(density, -0.10, 0.40) * frame;
      const light = MathUtils.clamp(0.04 + y * 1.14 + low * 0.30 + high * 0.19 + density * 0.21, 0, 1);
      const offset = (row * width + column) * 4;
      bytes[offset] = MathUtils.lerp(146, 255, light);
      bytes[offset + 1] = MathUtils.lerp(178, 254, light);
      bytes[offset + 2] = MathUtils.lerp(182, 249, light);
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
  const tint = new Color('#fffdf6');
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
    return { sprite, initialX: sprite.position.x, opacity, drift: (index % 4 + 1) * 0.26 };
  });

  return {
    group,
    setProgress(progress) {
      const dim = 1 - MathUtils.smoothstep(progress, 0.76, 1) * 0.26;
      for (const { sprite, initialX, opacity, drift } of clouds) {
        sprite.position.x = initialX + progress * drift;
        sprite.material.opacity = opacity * dim;
      }
    },
    dispose() {
      for (const { sprite } of clouds) sprite.material.dispose();
      for (const texture of textures) texture.dispose();
    },
  };
}

export function createExpeditionPlane(centerX, centerZ) {
  const group = new Group();
  group.name = 'Sapa Asia Expedition Propeller Plane';

  const geometries = [];
  const materials = [];
  const trackGeo = (g) => { geometries.push(g); return g; };
  const trackMat = (m) => { materials.push(m); return m; };

  const creamMat = trackMat(new MeshStandardMaterial({ color: '#fbf5e6', roughness: 0.34, metalness: 0.06 }));
  const forestMat = trackMat(new MeshStandardMaterial({ color: '#17342b', roughness: 0.38, metalness: 0.14 }));
  const amberMat = trackMat(new MeshStandardMaterial({ color: '#ebad57', roughness: 0.3, metalness: 0.24 }));
  const brassMat = trackMat(new MeshStandardMaterial({ color: '#d4963a', roughness: 0.24, metalness: 0.55 }));
  const glassMat = trackMat(new MeshStandardMaterial({ color: '#162d2a', roughness: 0.12, metalness: 0.48 }));
  const darkMetalMat = trackMat(new MeshStandardMaterial({ color: '#1d2422', roughness: 0.46, metalness: 0.42 }));
  const tireMat = trackMat(new MeshStandardMaterial({ color: '#1a1e1d', roughness: 0.88, metalness: 0.04 }));
  const propBlurMat = trackMat(new MeshBasicMaterial({
    color: '#fffdf7', transparent: true, opacity: 0.22, side: DoubleSide, depthWrite: false,
  }));
  const portLightMat = trackMat(new MeshBasicMaterial({ color: '#e65040' }));
  const starboardLightMat = trackMat(new MeshBasicMaterial({ color: '#39c77b' }));

  const plane = new Group();
  plane.scale.setScalar(1.04);

  // 1. Main Cabin Fuselage (boxy-rounded bush plane cabin + tapered rear boom)
  const cabinBody = new Mesh(trackGeo(new BoxGeometry(0.32, 0.3, 0.72)), creamMat);
  cabinBody.position.set(0, 0.02, 0.06);
  cabinBody.castShadow = true;
  plane.add(cabinBody);

  // Rounded cabin roof fairing
  const cabinRoof = new Mesh(trackGeo(new CylinderGeometry(0.16, 0.16, 0.72, 16)), creamMat);
  cabinRoof.rotation.x = Math.PI / 2;
  cabinRoof.scale.set(1, 1, 0.58);
  cabinRoof.position.set(0, 0.14, 0.06);
  plane.add(cabinRoof);

  // Tapered rear fuselage boom
  const rearBoom = new Mesh(trackGeo(new CylinderGeometry(0.065, 0.16, 0.92, 14)), creamMat);
  rearBoom.rotation.x = -Math.PI / 2;
  rearBoom.scale.set(0.95, 1, 1.06);
  rearBoom.position.set(0, 0.02, -0.74);
  rearBoom.castShadow = true;
  plane.add(rearBoom);

  // Forest-green forward engine cowling + rounded intake nose
  const cowling = new Mesh(trackGeo(new CylinderGeometry(0.125, 0.165, 0.4, 16)), forestMat);
  cowling.rotation.x = Math.PI / 2;
  cowling.position.set(0, 0.005, 0.6);
  cowling.castShadow = true;
  plane.add(cowling);

  const noseGrill = new Mesh(trackGeo(new CylinderGeometry(0.118, 0.125, 0.06, 16)), darkMetalMat);
  noseGrill.rotation.x = Math.PI / 2;
  noseGrill.position.set(0, 0.005, 0.81);
  plane.add(noseGrill);

  // Twin side exhaust stubs on cowling
  const exhaustGeo = trackGeo(new CylinderGeometry(0.018, 0.018, 0.16, 8));
  for (const side of [-1, 1]) {
    const pipe = new Mesh(exhaustGeo, darkMetalMat);
    pipe.rotation.z = side * 0.45;
    pipe.rotation.x = Math.PI / 2 - 0.18;
    pipe.position.set(side * 0.15, -0.075, 0.56);
    plane.add(pipe);
  }

  // Dual livery stripes running along both sides of fuselage
  const sideStripeGeo = trackGeo(new BoxGeometry(0.335, 0.042, 0.74));
  const amberStripe = new Mesh(sideStripeGeo, amberMat);
  amberStripe.position.set(0, -0.035, 0.05);
  plane.add(amberStripe);

  const boomStripe = new Mesh(trackGeo(new CylinderGeometry(0.072, 0.165, 0.86, 12)), amberMat);
  boomStripe.rotation.x = -Math.PI / 2;
  boomStripe.scale.set(1.01, 1, 0.24);
  boomStripe.position.set(0, -0.02, -0.71);
  plane.add(boomStripe);

  // 2. Panoramic Cockpit Windshield & 3 Side Cabin Windows per side
  const windshield = new Mesh(trackGeo(new BoxGeometry(0.285, 0.15, 0.18)), glassMat);
  windshield.position.set(0, 0.13, 0.39);
  windshield.rotation.x = -0.52;
  plane.add(windshield);

  const windowGeo = trackGeo(new BoxGeometry(0.336, 0.11, 0.145));
  for (const zPos of [0.22, 0.03, -0.15]) {
    const pane = new Mesh(windowGeo, glassMat);
    pane.position.set(0, 0.075, zPos);
    plane.add(pane);
  }

  // 3. Spinning 3-Blade Propeller Assembly + Motion Blur Disc
  const propHub = new Group();
  propHub.position.set(0, 0.005, 0.86);

  const spinner = new Mesh(trackGeo(new ConeGeometry(0.068, 0.18, 16)), brassMat);
  spinner.rotation.x = Math.PI / 2;
  spinner.position.z = 0.06;
  propHub.add(spinner);

  const bladeGeo = trackGeo(new BoxGeometry(0.052, 0.36, 0.016));
  const bladeTipGeo = trackGeo(new BoxGeometry(0.048, 0.075, 0.018));
  for (let b = 0; b < 3; b++) {
    const bladePivot = new Group();
    bladePivot.rotation.z = (b * Math.PI * 2) / 3;
    const blade = new Mesh(bladeGeo, darkMetalMat);
    blade.position.y = 0.2;
    blade.rotation.y = 0.24;
    const tip = new Mesh(bladeTipGeo, amberMat);
    tip.position.y = 0.37;
    tip.rotation.y = 0.24;
    bladePivot.add(blade, tip);
    propHub.add(bladePivot);
  }

  const propDisc = new Mesh(trackGeo(new CircleGeometry(0.41, 24)), propBlurMat);
  propDisc.position.z = 0.01;
  propHub.add(propDisc);
  plane.add(propHub);

  // 4. High-Mounted Expedition Main Wing + Flaps + Wingtips + Nav Lights + V-Struts
  const mainWing = new Mesh(trackGeo(new BoxGeometry(2.38, 0.058, 0.44)), creamMat);
  mainWing.position.set(0, 0.225, 0.1);
  mainWing.castShadow = true;
  plane.add(mainWing);

  // Wing top amber expedition band & dark forest trailing-edge flaps
  const wingStripe = new Mesh(trackGeo(new BoxGeometry(2.36, 0.062, 0.085)), forestMat);
  wingStripe.position.set(0, 0.226, -0.085);
  plane.add(wingStripe);

  const wingTipGeo = trackGeo(new CapsuleGeometry(0.036, 0.36, 6, 10));
  const navLightGeo = trackGeo(new SphereGeometry(0.032, 10, 8));
  const strutGeo = trackGeo(new CylinderGeometry(0.016, 0.016, 0.68, 8));

  for (const side of [-1, 1]) {
    // Rounded amber wingtip fairings
    const fairing = new Mesh(wingTipGeo, amberMat);
    fairing.rotation.x = Math.PI / 2;
    fairing.position.set(side * 1.2, 0.225, 0.1);
    plane.add(fairing);

    // Wingtip navigation light (red left / green right)
    const navLight = new Mesh(navLightGeo, side < 0 ? portLightMat : starboardLightMat);
    navLight.position.set(side * 1.24, 0.228, 0.2);
    plane.add(navLight);

    // Diagonal classic bush-plane wing strut (fuselage bottom -> mid wing)
    const strut = new Mesh(strutGeo, forestMat);
    strut.position.set(side * 0.43, 0.05, 0.12);
    strut.rotation.z = side * -1.04;
    plane.add(strut);

    // Secondary rear strut brace
    const rearStrut = new Mesh(strutGeo, forestMat);
    rearStrut.scale.set(0.78, 0.94, 0.78);
    rearStrut.position.set(side * 0.41, 0.05, -0.02);
    rearStrut.rotation.z = side * -1.04;
    plane.add(rearStrut);
  }

  // 5. Classic Empennage (Forest Vertical Fin + Amber Rudder + Cream Stabilizer)
  const verticalFin = new Mesh(trackGeo(new BoxGeometry(0.044, 0.44, 0.34)), forestMat);
  verticalFin.position.set(0, 0.24, -1.04);
  verticalFin.rotation.x = -0.24;
  verticalFin.castShadow = true;
  plane.add(verticalFin);

  const rudderTip = new Mesh(trackGeo(new BoxGeometry(0.05, 0.11, 0.3)), amberMat);
  rudderTip.position.set(0, 0.37, -1.08);
  rudderTip.rotation.x = -0.24;
  plane.add(rudderTip);

  const horizStab = new Mesh(trackGeo(new BoxGeometry(0.84, 0.036, 0.24)), creamMat);
  horizStab.position.set(0, 0.075, -1.06);
  horizStab.castShadow = true;
  plane.add(horizStab);

  const elevatorEdge = new Mesh(trackGeo(new BoxGeometry(0.82, 0.038, 0.055)), forestMat);
  elevatorEdge.position.set(0, 0.075, -1.16);
  plane.add(elevatorEdge);

  // 6. Fixed Bush Landing Gear (angled struts + chunky tundra tires + tailwheel)
  const gearLegGeo = trackGeo(new CylinderGeometry(0.018, 0.018, 0.36, 8));
  const tireGeo = trackGeo(new CylinderGeometry(0.092, 0.092, 0.068, 16));
  const hubGeo = trackGeo(new CylinderGeometry(0.042, 0.042, 0.074, 12));

  for (const side of [-1, 1]) {
    const leg = new Mesh(gearLegGeo, forestMat);
    leg.position.set(side * 0.2, -0.18, 0.24);
    leg.rotation.z = side * 0.48;
    plane.add(leg);

    const tire = new Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(side * 0.3, -0.31, 0.26);
    plane.add(tire);

    const wheelHub = new Mesh(hubGeo, brassMat);
    wheelHub.rotation.z = Math.PI / 2;
    wheelHub.position.set(side * 0.3, -0.31, 0.26);
    plane.add(wheelHub);
  }

  const tailWheel = new Mesh(trackGeo(new CylinderGeometry(0.038, 0.038, 0.032, 12)), tireMat);
  tailWheel.rotation.z = Math.PI / 2;
  tailWheel.position.set(0, -0.075, -1.14);
  plane.add(tailWheel);

  group.add(plane);

  // Sweeping high-altitude closed flight path gliding serenely above Asia & clouds
  const flightCurve = new CatmullRomCurve3(
    [
      new Vector3(centerX - 1.5, 6.2, centerZ + 5.2),
      new Vector3(centerX + 5.6, 5.8, centerZ + 6.8),
      new Vector3(centerX + 10.8, 6.4, centerZ + 0.6),
      new Vector3(centerX + 5.2, 7.0, centerZ - 6.0),
      new Vector3(centerX - 4.8, 6.8, centerZ - 5.0),
      new Vector3(centerX - 10.2, 6.0, centerZ + 0.8),
    ],
    true,
    'centripetal',
    0.5,
  );

  // Twin subtle air-wake trails streaming behind both wingtips
  const TRAIL_POINTS = 40;
  const TRAIL_SPAN = 0.1;
  const contrailMat = trackMat(new LineBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  }));

  function makeTrail() {
    const geo = trackGeo(new BufferGeometry());
    geo.setAttribute('position', new Float32BufferAttribute(new Float32Array(TRAIL_POINTS * 3), 3));
    const line = new Line(geo, contrailMat);
    line.frustumCulled = false;
    group.add(line);
    return { geo, line };
  }

  const trailLeft = makeTrail();
  const trailRight = makeTrail();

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
  const trailSample = new Vector3();
  const trailTang = new Vector3();
  const trailSide = new Vector3();

  let phase = 0.04;
  let propAngle = 0;

  function updateTransform(t) {
    const u = ((t % 1) + 1) % 1;
    flightCurve.getPointAt(u, pos);
    flightCurve.getTangentAt(u, tangent).normalize();
    flightCurve.getTangentAt((u + 0.015) % 1, nextTangent).normalize();

    crossVec.crossVectors(tangent, nextTangent);
    const bank = MathUtils.clamp(crossVec.y * 16, -0.5, 0.5);

    plane.position.copy(pos);
    lookTarget.copy(pos).add(tangent);
    rotMat.lookAt(lookTarget, pos, upVec);
    targetQuat.setFromRotationMatrix(rotMat);
    rollQuat.setFromAxisAngle(zAxis, -bank);
    plane.quaternion.copy(targetQuat).multiply(rollQuat);

    propHub.rotation.z = propAngle;

    const leftArr = trailLeft.geo.attributes.position.array;
    const rightArr = trailRight.geo.attributes.position.array;
    for (let i = 0; i < TRAIL_POINTS; i++) {
      const frac = i / (TRAIL_POINTS - 1);
      const su = ((u - frac * TRAIL_SPAN) % 1 + 1) % 1;
      flightCurve.getPointAt(su, trailSample);
      flightCurve.getTangentAt(su, trailTang).normalize();
      trailSide.crossVectors(trailTang, upVec).normalize();
      const spread = 1.18 + frac * 0.2;
      const lift = 0.22 - frac * 0.14;
      const idx = i * 3;
      leftArr[idx] = trailSample.x - trailSide.x * spread;
      leftArr[idx + 1] = trailSample.y + lift;
      leftArr[idx + 2] = trailSample.z - trailSide.z * spread;
      rightArr[idx] = trailSample.x + trailSide.x * spread;
      rightArr[idx + 1] = trailSample.y + lift;
      rightArr[idx + 2] = trailSample.z + trailSide.z * spread;
    }
    trailLeft.geo.attributes.position.needsUpdate = true;
    trailRight.geo.attributes.position.needsUpdate = true;
  }

  updateTransform(phase);

  return {
    group,
    update(dt) {
      phase = (phase + dt * 0.022) % 1;
      propAngle = (propAngle + dt * 34) % (Math.PI * 2);
      updateTransform(phase);
    },
    setProgress(progress) {
      const fade = 1 - MathUtils.smoothstep(progress, 0.72, 0.96) * 0.45;
      contrailMat.opacity = 0.44 * fade;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
