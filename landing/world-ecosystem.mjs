import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, ConeGeometry,
  CylinderGeometry, DataTexture, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group,
  LinearFilter, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, QuadraticBezierCurve3, RingGeometry, Shape, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector3,
} from './vendor/three.module.js';
import { createCountryLandmarks } from './world-landmarks.mjs';

function makeSoftDotTexture(r, g, b) {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  const mid = (size - 1) * 0.5;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const dist = Math.hypot((col - mid) / mid, (row - mid) / mid);
      const alpha = Math.pow(Math.max(0, 1 - dist), 2.1);
      const idx = (row * size + col) * 4;
      bytes[idx] = r;
      bytes[idx + 1] = g;
      bytes[idx + 2] = b;
      bytes[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeWakeTexture() {
  const w = 128, h = 128;
  const bytes = new Uint8Array(w * h * 4);
  for (let row = 0; row < h; row++) {
    const v = row / (h - 1);
    const fadeLength = Math.pow(Math.max(0, 1 - v), 1.35) * MathUtils.smoothstep(v, 0.0, 0.08);
    for (let col = 0; col < w; col++) {
      const u = (col / (w - 1)) * 2 - 1;
      const crestOffset = 0.08 + v * 0.68;
      const crestBand = Math.exp(-Math.pow((Math.abs(u) - crestOffset) / (0.075 + v * 0.07), 2));
      const centerFoam = Math.exp(-Math.pow(u / (0.14 + v * 0.25), 2)) * 0.34;
      const alpha = MathUtils.clamp((crestBand * 0.92 + centerFoam) * fadeLength, 0, 1);
      const idx = (row * w + col) * 4;
      bytes[idx] = 248; bytes[idx + 1] = 252; bytes[idx + 2] = 250;
      bytes[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new DataTexture(bytes, w, h);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeBillowingSailGeo(width, height, belly, trackGeo) {
  const geo = new PlaneGeometry(width, height, 6, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const nx = x / (width * 0.5), ny = y / (height * 0.5);
    const bulge = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.48) * belly;
    pos.setX(i, x * (1 - Math.max(0, ny) * 0.14));
    pos.setZ(i, pos.getZ(i) + bulge);
  }
  geo.computeVertexNormals();
  return trackGeo(geo);
}

function makeHullShape(scale = 1) {
  const s = new Shape();
  s.moveTo(0, 0.24 * scale);
  s.bezierCurveTo(0.068 * scale, 0.17 * scale, 0.088 * scale, 0.05 * scale, 0.076 * scale, -0.10 * scale);
  s.bezierCurveTo(0.068 * scale, -0.17 * scale, 0.046 * scale, -0.21 * scale, 0, -0.215 * scale);
  s.bezierCurveTo(-0.046 * scale, -0.21 * scale, -0.068 * scale, -0.17 * scale, -0.076 * scale, -0.10 * scale);
  s.bezierCurveTo(-0.088 * scale, 0.05 * scale, -0.068 * scale, 0.17 * scale, 0, 0.24 * scale);
  return s;
}

function buildCartographicChart(project, trackGeo, trackMat) {
  const chartGroup = new Group();
  chartGroup.name = 'Cartographic Graticule & Compass Rose';
  const chartY = -0.92;
  const gridLineMat = trackMat(new LineBasicMaterial({ color: '#5f7c72', transparent: true, opacity: 0.24, depthWrite: false }));
  const accentLineMat = trackMat(new LineBasicMaterial({ color: '#9c7c3e', transparent: true, opacity: 0.36, depthWrite: false }));
  const compassFillMat = trackMat(new MeshBasicMaterial({ color: '#9e7d3e', transparent: true, opacity: 0.34, side: DoubleSide, depthWrite: false }));
  const compassDarkMat = trackMat(new MeshBasicMaterial({ color: '#2c4c40', transparent: true, opacity: 0.28, side: DoubleSide, depthWrite: false }));

  const gridSegs = [], accentSegs = [];
  for (const lat of [-10, 0, 23.5, 45, 65]) {
    const target = (lat === 0 || lat === 23.5) ? accentSegs : gridSegs;
    for (let lon = 22; lon < 176; lon += 4) {
      const [x0, z0] = project([lon, lat]), [x1, z1] = project([lon + 4, lat]);
      target.push(x0, chartY, z0, x1, chartY, z1);
    }
  }
  for (const lon of [40, 60, 80, 100, 120, 140, 160]) {
    for (let lat = -14; lat < 72; lat += 4) {
      const [x0, z0] = project([lon, lat]), [x1, z1] = project([lon, lat + 4]);
      gridSegs.push(x0, chartY, z0, x1, chartY, z1);
    }
  }
  const addLines = (segs, mat, parent) => {
    const g = trackGeo(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(segs, 3));
    parent.add(new LineSegments(g, mat));
  };
  addLines(gridSegs, gridLineMat, chartGroup);
  addLines(accentSegs, accentLineMat, chartGroup);

  const compassGroup = new Group();
  const [compX, compZ] = project([55, 2]);
  compassGroup.position.set(compX, chartY + 0.02, compZ);
  for (const [r0, r1, seg, mat] of [[2.15, 2.24, 64, compassFillMat], [1.52, 1.57, 48, compassDarkMat], [0.28, 0.34, 32, compassFillMat]]) {
    const m = new Mesh(trackGeo(new RingGeometry(r0, r1, seg)), mat);
    m.rotation.x = -Math.PI / 2;
    compassGroup.add(m);
  }
  const bezelGroup = new Group();
  const tickSegs = [];
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = MathUtils.degToRad(deg), r0 = deg % 45 === 0 ? 1.85 : 2.0;
    tickSegs.push(Math.cos(rad) * r0, 0, Math.sin(rad) * r0, Math.cos(rad) * 2.15, 0, Math.sin(rad) * 2.15);
  }
  addLines(tickSegs, accentLineMat, bezelGroup);
  compassGroup.add(bezelGroup);

  const makeTri = verts => { const g = trackGeo(new BufferGeometry()); g.setAttribute('position', new Float32BufferAttribute(verts, 3)); return g; };
  const cardRightGeo = makeTri([0, 0, -1.88, 0.22, 0, 0, 0, 0, 0]);
  const cardLeftGeo = makeTri([0, 0, -1.88, 0, 0, 0, -0.22, 0, 0]);
  const interGeo = makeTri([0, 0, -1.24, 0.14, 0, 0, 0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const arm = new Group();
    arm.rotation.y = (i * Math.PI) / 2;
    arm.add(new Mesh(cardRightGeo, compassFillMat), new Mesh(cardLeftGeo, compassDarkMat));
    compassGroup.add(arm);
    const sub = new Mesh(interGeo, compassDarkMat);
    sub.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    compassGroup.add(sub);
  }
  chartGroup.add(compassGroup);

  const seMarker = new Group();
  const [seX, seZ] = project([146, -4]);
  seMarker.position.set(seX, chartY + 0.02, seZ);
  for (const [r0, r1, seg, mat] of [[1.18, 1.23, 48, compassDarkMat], [0.18, 0.24, 24, compassFillMat]]) {
    const m = new Mesh(trackGeo(new RingGeometry(r0, r1, seg)), mat);
    m.rotation.x = -Math.PI / 2;
    seMarker.add(m);
  }
  addLines([-1.45, 0, 0, 1.45, 0, 0, 0, 0, -1.45, 0, 0, 1.45], gridLineMat, seMarker);
  chartGroup.add(seMarker);
  return { chartGroup, bezelGroup, gridLineMat, accentLineMat, compassFillMat, compassDarkMat };
}

function buildAirRoutes(placeOnLand, trackGeo, trackMat, trackTex) {
  const routesGroup = new Group();
  routesGroup.name = 'Golden Air Routes';
  const routeMat = trackMat(new MeshBasicMaterial({ color: '#b48b3c', transparent: true, opacity: 0.24, depthWrite: false }));
  const pipMat = trackMat(new MeshBasicMaterial({ color: '#fff8e6', transparent: true, opacity: 0.72 }));
  const pipHaloTex = trackTex(makeSoftDotTexture(244, 212, 138));
  const pipHaloMat = trackMat(new SpriteMaterial({ map: pipHaloTex, transparent: true, opacity: 0.30, depthWrite: false, toneMapped: false }));
  const routePairs = [
    [[139.69, 35.69], [126.98, 37.57], 1.15, 0.055],
    [[126.98, 37.57], [103.85, 1.29], 2.25, 0.036],
    [[103.85, 1.29], [110.20, -7.61], 0.95, 0.062],
    [[103.85, 1.29], [72.87, 19.08], 2.1, 0.038],
    [[72.87, 19.08], [28.98, 41.01], 2.45, 0.032],
  ];
  const pipGeo = trackGeo(new SphereGeometry(0.032, 8, 6));
  const routeTravelers = routePairs.map(([fromLL, toLL, arcHeight, speed], i) => {
    const start = placeOnLand(fromLL[0], fromLL[1], 0.08);
    const end = placeOnLand(toLL[0], toLL[1], 0.08);
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + arcHeight;
    const curve = new QuadraticBezierCurve3(start, mid, end);
    routesGroup.add(new Mesh(trackGeo(new TubeGeometry(curve, 36, 0.011, 6, false)), routeMat));
    const traveler = new Group();
    const halo = new Sprite(pipHaloMat);
    halo.scale.set(0.18, 0.18, 1);
    traveler.add(new Mesh(pipGeo, pipMat), halo);
    routesGroup.add(traveler);
    return { curve, node: traveler, phase: (i * 0.23) % 1, speed };
  });
  return { routesGroup, routeTravelers, routeMat, pipMat, pipHaloMat };
}

function createVesselSharedAssets(vermilionMat, trackGeo, trackMat, trackTex) {
  const mats = {
    hullDarkMat: trackMat(new MeshStandardMaterial({ color: '#4a2d1b', roughness: 0.72, metalness: 0.05 })),
    hullTrimMat: trackMat(new MeshStandardMaterial({ color: '#efe5d2', roughness: 0.68, metalness: 0.04 })),
    deckWoodMat: trackMat(new MeshStandardMaterial({ color: '#9c7149', roughness: 0.80, metalness: 0.02 })),
    cabinRoofMat: trackMat(new MeshStandardMaterial({ color: '#334d43', roughness: 0.65, metalness: 0.06 })),
    sparMat: trackMat(new MeshStandardMaterial({ color: '#61412a', roughness: 0.76, metalness: 0.04 })),
    sailClothMat: trackMat(new MeshStandardMaterial({ color: '#faf3e4', roughness: 0.74, metalness: 0.0, side: DoubleSide })),
    sailAccentMat: trackMat(new MeshStandardMaterial({ color: '#f3e4c7', roughness: 0.76, metalness: 0.0, side: DoubleSide })),
    portholeMat: trackMat(new MeshBasicMaterial({ color: '#f6cb6d' })),
    riggingMat: trackMat(new LineBasicMaterial({ color: '#4f3f31', transparent: true, opacity: 0.52 })),
    wakeMat: trackMat(new MeshBasicMaterial({ map: trackTex(makeWakeTexture()), transparent: true, opacity: 0.56, side: DoubleSide, depthWrite: false })),
    vermilionMat,
  };
  const extrudeHull = (scale, opts) => { const g = trackGeo(new ExtrudeGeometry(makeHullShape(scale), opts)); g.rotateX(Math.PI / 2); return g; };
  const jibSailGeo = trackGeo(new BufferGeometry());
  jibSailGeo.setAttribute('position', new Float32BufferAttribute([0, 0.32, 0.055, 0, 0.11, 0.36, 0.018, 0.15, 0.155], 3));
  jibSailGeo.computeVertexNormals();
  const riggingGeo = trackGeo(new BufferGeometry());
  riggingGeo.setAttribute('position', new Float32BufferAttribute([
    0, 0.37, 0.04, 0, 0.11, 0.36, 0, 0.37, 0.04, 0, 0.30, -0.09,
    0, 0.30, -0.09, 0, 0.11, -0.19, 0, 0.33, 0.04, -0.068, 0.07, 0.02, 0, 0.33, 0.04, 0.068, 0.07, 0.02,
  ], 3));
  const geos = {
    lowerHullGeo: extrudeHull(1.0, { depth: 0.052, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.012, bevelThickness: 0.014 }),
    trimBandGeo: extrudeHull(1.035, { depth: 0.013, bevelEnabled: false, steps: 1 }),
    deckGeo: extrudeHull(0.88, { depth: 0.01, bevelEnabled: false, steps: 1 }),
    mainMastGeo: trackGeo(new CylinderGeometry(0.0055, 0.009, 0.36, 8)),
    mizzenMastGeo: trackGeo(new CylinderGeometry(0.0045, 0.0075, 0.27, 8)),
    bowspritGeo: trackGeo(new CylinderGeometry(0.004, 0.007, 0.17, 6)),
    mainYardGeo: trackGeo(new CylinderGeometry(0.004, 0.004, 0.23, 6)),
    topYardGeo: trackGeo(new CylinderGeometry(0.0035, 0.0035, 0.16, 6)),
    mizzenYardGeo: trackGeo(new CylinderGeometry(0.0035, 0.0035, 0.15, 6)),
    mainSailGeo: makeBillowingSailGeo(0.21, 0.145, 0.048, trackGeo),
    topSailGeo: makeBillowingSailGeo(0.145, 0.10, 0.036, trackGeo),
    mizzenSailGeo: makeBillowingSailGeo(0.135, 0.125, 0.034, trackGeo),
    jibSailGeo, riggingGeo,
    cabinBodyGeo: trackGeo(new BoxGeometry(0.095, 0.044, 0.115)),
    cabinRoofGeo: trackGeo(new BoxGeometry(0.106, 0.012, 0.128)),
    portholeGeo: trackGeo(new CircleGeometry(0.008, 8)),
    flagGeo: trackGeo(new PlaneGeometry(0.065, 0.024)),
    wakeGeo: trackGeo(new PlaneGeometry(0.36, 0.72)),
  };
  return { mats, geos };
}

function buildMaritimeVessels(placeAtSea, vermilionMat, trackGeo, trackMat, trackTex) {
  const shipsGroup = new Group();
  shipsGroup.name = 'Asian Maritime Vessels';
  const { mats, geos } = createVesselSharedAssets(vermilionMat, trackGeo, trackMat, trackTex);
  const placeMesh = (geo, mat, pos, rot = {}, cast = false) => {
    const m = new Mesh(geo, mat);
    m.position.set(...pos);
    if (rot.x) m.rotation.x = rot.x;
    if (rot.y) m.rotation.y = rot.y;
    if (rot.z) m.rotation.z = rot.z;
    if (cast) m.castShadow = true;
    return m;
  };
  const buildVessel = () => {
    const vessel = new Group();
    vessel.rotation.order = 'YXZ';
    for (const side of [-1, 1]) {
      for (const pz of [-0.08, -0.135]) vessel.add(placeMesh(geos.portholeGeo, mats.portholeMat, [side * 0.0485, 0.096, pz], { y: side * Math.PI / 2 }));
    }
    const wake = placeMesh(geos.wakeGeo, mats.wakeMat, [0, 0.012, -0.54], { x: -Math.PI / 2, z: Math.PI });
    vessel.add(
      placeMesh(geos.lowerHullGeo, mats.hullDarkMat, [0, 0.064, 0], {}, true),
      placeMesh(geos.trimBandGeo, mats.hullTrimMat, [0, 0.068, 0]),
      placeMesh(geos.deckGeo, mats.deckWoodMat, [0, 0.072, 0]),
      placeMesh(geos.cabinBodyGeo, mats.deckWoodMat, [0, 0.094, -0.11], {}, true),
      placeMesh(geos.cabinRoofGeo, mats.cabinRoofMat, [0, 0.121, -0.11]),
      placeMesh(geos.bowspritGeo, mats.sparMat, [0, 0.095, 0.285], { x: Math.PI * 0.36 }),
      placeMesh(geos.mainMastGeo, mats.sparMat, [0, 0.24, 0.04], {}, true),
      placeMesh(geos.mainYardGeo, mats.sparMat, [0, 0.23, 0.052], { z: Math.PI / 2 }),
      placeMesh(geos.mainSailGeo, mats.sailClothMat, [0, 0.165, 0.058], { y: 0.14 }, true),
      placeMesh(geos.topYardGeo, mats.sparMat, [0, 0.34, 0.052], { z: Math.PI / 2 }),
      placeMesh(geos.topSailGeo, mats.sailAccentMat, [0, 0.292, 0.058], { y: 0.14 }, true),
      placeMesh(geos.mizzenMastGeo, mats.sparMat, [0, 0.20, -0.09]),
      placeMesh(geos.mizzenYardGeo, mats.sparMat, [0, 0.275, -0.08], { z: Math.PI / 2 }),
      placeMesh(geos.mizzenSailGeo, mats.sailClothMat, [0, 0.212, -0.076], { y: 0.18 }, true),
      new Mesh(geos.jibSailGeo, mats.sailAccentMat),
      new LineSegments(geos.riggingGeo, mats.riggingMat),
      placeMesh(geos.flagGeo, mats.vermilionMat, [0, 0.405, 0.012], { y: Math.PI / 2 }),
      wake,
    );
    return { vessel, wake };
  };
  const seaRoutes = [
    { speed: 0.015, points: [[84, 6], [89, 12], [93, 9], [89, 3], [83, 2]] },
    { speed: 0.014, points: [[111, 8], [116, 15], [119, 11], [114, 4]] },
    { speed: 0.013, points: [[133, 27], [142, 32], [145, 25], [137, 21]] },
    { speed: 0.016, points: [[112, -10.5], [122, -10.2], [126, -6.5], [118, -5.8]] },
    { speed: 0.014, points: [[61, 15], [68, 17], [68, 9], [60, 10]] },
  ];
  const vessels = seaRoutes.map((route, i) => {
    const curve = new CatmullRomCurve3(route.points.map(([lon, lat]) => placeAtSea(lon, lat, -0.22)), true, 'centripetal');
    const { vessel, wake } = buildVessel();
    vessel.scale.setScalar(0.92);
    shipsGroup.add(vessel);
    return { curve, vessel, wake, phase: (i * 0.21) % 1, speed: route.speed, bobPhase: i * 1.4 };
  });
  return { shipsGroup, vessels };
}

function buildSkyWildlife({ project, placeOnLand, snowMat, charcoalMat, trackGeo, trackMat }) {
  const birdsGroup = new Group();
  birdsGroup.name = 'Coastal Bird Flocks';
  const birdMat = trackMat(new MeshBasicMaterial({ color: '#f4f1e6', transparent: true, opacity: 0.86, side: DoubleSide }));
  const wingGeo = trackGeo(new BufferGeometry());
  wingGeo.setAttribute('position', new Float32BufferAttribute([
    0, 0, 0.012,
    0, 0, -0.010,
    0.064, 0.004, -0.018,
  ], 3));
  wingGeo.computeVertexNormals();
  const flockConfigs = [
    { center: [115, -3], rx: 2.4, rz: 1.7, y: 1.85, speed: 0.16, count: 3 },
    { center: [135, 31], rx: 2.1, rz: 1.6, y: 2.1, speed: 0.19, count: 3 },
    { center: [79, 8], rx: 2.2, rz: 1.5, y: 1.9, speed: 0.15, count: 3 },
  ];
  const birdFlocks = flockConfigs.map((cfg, fIdx) => {
    const [cx, cz] = project(cfg.center);
    const flockNode = new Group();
    const birds = Array.from({ length: cfg.count }, (_, b) => {
      const bird = new Group();
      const side = b === 0 ? 0 : (b % 2 === 1 ? -1 : 1), rank = Math.ceil(b / 2);
      bird.position.set(side * rank * 0.18, (b % 2) * 0.03, -rank * 0.16);
      const leftWing = new Mesh(wingGeo, birdMat);
      leftWing.rotation.y = Math.PI;
      const rightWing = new Mesh(wingGeo, birdMat);
      bird.add(leftWing, rightWing);
      flockNode.add(bird);
      return { leftWing, rightWing, offset: b * 0.85 + fIdx };
    });
    birdsGroup.add(flockNode);
    return { node: flockNode, birds, cx, cz, rx: cfg.rx, rz: cfg.rz, y: cfg.y, speed: cfg.speed, angle: fIdx * 2.1 };
  });

  const balloonsGroup = new Group();
  balloonsGroup.name = 'Expedition Hot-Air Balloons';
  const basketMat = trackMat(new MeshStandardMaterial({ color: '#6b4c32', roughness: 0.88 }));
  const envGeo = trackGeo(new SphereGeometry(0.145, 14, 12));
  const skirtGeo = trackGeo(new ConeGeometry(0.105, 0.135, 12));
  const basketGeo = trackGeo(new BoxGeometry(0.05, 0.044, 0.05));
  const ropeGeo = trackGeo(new CylinderGeometry(0.0038, 0.0038, 0.075, 4));
  const stripeGeo = trackGeo(new CylinderGeometry(0.147, 0.147, 0.034, 18, 1, true));
  const balloonSpecs = [
    { lon: 34.8, lat: 38.6, lift: 1.45, color: '#c96342', phase: 0.0 },
    { lon: 36.1, lat: 39.4, lift: 1.85, color: '#d99e43', phase: 2.1 },
    { lon: 66.9, lat: 39.6, lift: 1.55, color: '#3b6d5b', phase: 4.0 },
  ];
  const balloons = balloonSpecs.map(spec => {
    const basePos = placeOnLand(spec.lon, spec.lat, spec.lift);
    const node = new Group();
    node.position.copy(basePos);
    node.scale.setScalar(0.84);
    const envMat = trackMat(new MeshStandardMaterial({ color: spec.color, roughness: 0.65, metalness: 0.04 }));
    const env = new Mesh(envGeo, envMat); env.scale.set(1, 1.12, 1); env.position.y = 0.20; env.castShadow = true;
    const skirt = new Mesh(skirtGeo, envMat); skirt.rotation.x = Math.PI; skirt.position.y = 0.082;
    const band = new Mesh(stripeGeo, snowMat); band.position.y = 0.20;
    const basket = new Mesh(basketGeo, basketMat); basket.position.y = -0.022;
    const rope = new Mesh(ropeGeo, charcoalMat); rope.position.y = 0.018;
    node.add(env, skirt, band, basket, rope);
    balloonsGroup.add(node);
    return { node, basePos, phase: spec.phase };
  });

  return { birdsGroup, birdFlocks, balloonsGroup, balloons };
}

function updateEcosystemFrame({ routeTravelers, vessels, birdFlocks, balloons, bezelGroup, elapsed, scratch }) {
  const { tmpPos, tmpTan } = scratch;
  for (const tr of routeTravelers) { tr.curve.getPointAt(tr.phase, tmpPos); tr.node.position.copy(tmpPos); }
  for (const v of vessels) {
    v.curve.getPointAt(v.phase, tmpPos);
    v.curve.getTangentAt(v.phase, tmpTan);
    v.vessel.position.set(tmpPos.x, tmpPos.y + Math.sin(elapsed * 2.1 + v.bobPhase) * 0.018, tmpPos.z);
    const heading = Math.atan2(tmpTan.x, tmpTan.z);
    const roll = Math.sin(elapsed * 1.8 + v.bobPhase) * 0.06;
    const pitch = Math.cos(elapsed * 1.4 + v.bobPhase) * 0.025;
    v.vessel.rotation.set(pitch, heading, roll);
    const wakePulse = 0.90 + Math.sin(elapsed * 3.0 + v.bobPhase) * 0.10;
    v.wake.scale.set(wakePulse, wakePulse, 1);
  }
  for (const flock of birdFlocks) {
    const a = flock.angle;
    flock.node.position.set(flock.cx + Math.cos(a) * flock.rx, flock.y + Math.sin(a * 2) * 0.14, flock.cz + Math.sin(a) * flock.rz);
    flock.node.rotation.y = Math.atan2(-Math.sin(a) * flock.rx, Math.cos(a) * flock.rz);
    for (const b of flock.birds) {
      const flap = Math.sin(elapsed * 6.8 + b.offset) * 0.44;
      b.leftWing.rotation.z = -flap;
      b.rightWing.rotation.z = flap;
    }
  }
  for (const b of balloons) {
    b.node.position.set(b.basePos.x + Math.cos(elapsed * 0.35 + b.phase) * 0.12, b.basePos.y + Math.sin(elapsed * 0.85 + b.phase) * 0.11, b.basePos.z + Math.sin(elapsed * 0.3 + b.phase) * 0.10);
    b.node.rotation.y = elapsed * 0.14 + b.phase;
  }
  bezelGroup.rotation.y = elapsed * 0.03;
}

export function createLivingEcosystem({ project, sampleSurface, modelHeight }) {
  const root = new Group();
  root.name = 'Asia Living Ecosystem';
  const geometries = [], materials = [], textures = [];
  const trackGeo = g => { geometries.push(g); return g; };
  const trackMat = m => { materials.push(m); return m; };
  const trackTex = t => { textures.push(t); return t; };

  const placeOnLand = (lon, lat, lift = 0.014) => {
    const [x, z] = project([lon, lat]);
    return new Vector3(x, (sampleSurface(x, z) ?? modelHeight(lon, lat)) + lift, z);
  };
  const placeAtSea = (lon, lat, y = -0.34) => { const [x, z] = project([lon, lat]); return new Vector3(x, y, z); };

  const sharedMats = {
    vermilion: trackMat(new MeshStandardMaterial({ color: '#a93429', roughness: 0.52, metalness: 0.06 })),
    charcoal: trackMat(new MeshStandardMaterial({ color: '#262b2a', roughness: 0.78, metalness: 0.08 })),
    volcanicStone: trackMat(new MeshStandardMaterial({ color: '#70695e', roughness: 0.88, metalness: 0.03 })),
    paleStone: trackMat(new MeshStandardMaterial({ color: '#d7cfc0', roughness: 0.82, metalness: 0.04 })),
    celadonRoof: trackMat(new MeshStandardMaterial({ color: '#31544a', roughness: 0.62, metalness: 0.08 })),
    glassTower: trackMat(new MeshStandardMaterial({ color: '#789894', roughness: 0.35, metalness: 0.25 })),
    warmBrass: trackMat(new MeshStandardMaterial({ color: '#c49a4c', roughness: 0.38, metalness: 0.52 })),
    terracotta: trackMat(new MeshStandardMaterial({ color: '#be835b', roughness: 0.78, metalness: 0.04 })),
    domeLead: trackMat(new MeshStandardMaterial({ color: '#838d89', roughness: 0.68, metalness: 0.14 })),
    roseRock: trackMat(new MeshStandardMaterial({ color: '#ba7359', roughness: 0.84, metalness: 0.03 })),
    deepRose: trackMat(new MeshStandardMaterial({ color: '#8f523e', roughness: 0.88, metalness: 0.02 })),
    snow: trackMat(new MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.82, metalness: 0.0 })),
  };

  const landmarks = createCountryLandmarks({ project, sampleSurface, modelHeight, materials: sharedMats, trackGeometry: trackGeo, trackMaterial: trackMat });
  const chart = buildCartographicChart(project, trackGeo, trackMat);
  const routes = buildAirRoutes(placeOnLand, trackGeo, trackMat, trackTex);
  const maritime = buildMaritimeVessels(placeAtSea, sharedMats.vermilion, trackGeo, trackMat, trackTex);
  const wildlife = buildSkyWildlife({ project, placeOnLand, snowMat: sharedMats.snow, charcoalMat: sharedMats.charcoal, trackGeo, trackMat });
  root.add(landmarks.group, chart.chartGroup, routes.routesGroup, maritime.shipsGroup, wildlife.birdsGroup, wildlife.balloonsGroup);

  const scratch = { tmpPos: new Vector3(), tmpTan: new Vector3() };
  let elapsed = 0, activeLandmarkId = null, activeLandmarkZoom = 0;
  const applyPositions = () => updateEcosystemFrame({
    routeTravelers: routes.routeTravelers, vessels: maritime.vessels, birdFlocks: wildlife.birdFlocks,
    balloons: wildlife.balloons, bezelGroup: chart.bezelGroup, elapsed, scratch,
  });
  applyPositions();

  return {
    group: root,
    update(dt) {
      elapsed += dt;
      for (const tr of routes.routeTravelers) tr.phase = (tr.phase + dt * tr.speed) % 1;
      for (const v of maritime.vessels) v.phase = (v.phase + dt * v.speed) % 1;
      for (const flock of wildlife.birdFlocks) flock.angle = (flock.angle + dt * flock.speed) % (Math.PI * 2);
      applyPositions();
      if (activeLandmarkId) landmarks.setActive(activeLandmarkId, elapsed, activeLandmarkZoom);
    },
    setContext({ progress = 1, countryZoom = 0, activeCountry = null }) {
      const chartFade = (1 - countryZoom * 0.55) * (0.72 + MathUtils.smoothstep(progress, 0.35, 1) * 0.28);
      const reliefDim = 1 - 0.85 * Math.exp(-Math.pow((progress - 0.65) / 0.17, 2));
      chart.gridLineMat.opacity = 0.24 * chartFade;
      chart.accentLineMat.opacity = 0.36 * chartFade;
      chart.compassFillMat.opacity = 0.34 * chartFade;
      chart.compassDarkMat.opacity = 0.28 * chartFade;
      routes.routeMat.opacity = 0.24 * (1 - countryZoom * 0.72) * reliefDim;
      routes.pipMat.opacity = 0.72 * (1 - countryZoom * 0.65) * reliefDim;
      routes.pipHaloMat.opacity = 0.30 * (1 - countryZoom * 0.65) * reliefDim;
      activeLandmarkId = activeCountry;
      activeLandmarkZoom = countryZoom;
      landmarks.setActive(activeCountry, elapsed, countryZoom);
    },
    getLandmarkTarget: countryId => landmarks.getTarget(countryId),
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
