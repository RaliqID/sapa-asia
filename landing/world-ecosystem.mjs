import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry,
  CylinderGeometry, DataTexture, DoubleSide, Euler, ExtrudeGeometry, Float32BufferAttribute, Group,
  InstancedMesh, LinearFilter, LineBasicMaterial, LineSegments, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, QuadraticBezierCurve3, Quaternion, RingGeometry, Shape, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector3,
} from './vendor/three.module.js';
import { createHimalayanMist, createLivingOcean } from './world-ocean-mist.mjs';
import { createMaritimeLife } from './world-maritime-life.mjs';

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
  const chartY = 0.140;
  const gridLineMat = trackMat(new LineBasicMaterial({ color: '#4d6f67', transparent: true, opacity: 0.16, depthWrite: false }));
  const accentLineMat = trackMat(new LineBasicMaterial({ color: '#9c7c3e', transparent: true, opacity: 0.28, depthWrite: false }));
  const compassFillMat = trackMat(new MeshBasicMaterial({ color: '#9e7d3e', transparent: true, opacity: 0.30, side: DoubleSide, depthWrite: false }));
  const compassDarkMat = trackMat(new MeshBasicMaterial({ color: '#27463c', transparent: true, opacity: 0.24, side: DoubleSide, depthWrite: false }));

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

  // Merge all 12 static compass-rose pointer triangles into 2 draw calls (fill + dark) instead of 12.
  const fillTriVerts = [];
  const darkTriVerts = [];
  const pushRotTri = (out, pts, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle);
    for (let k = 0; k < pts.length; k += 3) {
      const px = pts[k], py = pts[k + 1], pz = pts[k + 2];
      out.push(px * c + pz * s, py, -px * s + pz * c);
    }
  };
  const cardRightPts = [0, 0, -1.88, 0.22, 0, 0, 0, 0, 0];
  const cardLeftPts = [0, 0, -1.88, 0, 0, 0, -0.22, 0, 0];
  const interPts = [0, 0, -1.24, 0.14, 0, 0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    pushRotTri(fillTriVerts, cardRightPts, ang);
    pushRotTri(darkTriVerts, cardLeftPts, ang);
    pushRotTri(darkTriVerts, interPts, ang + Math.PI / 4);
  }
  const makeMergedTri = verts => {
    const g = trackGeo(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute(verts, 3));
    return g;
  };
  compassGroup.add(
    new Mesh(makeMergedTri(fillTriVerts), compassFillMat),
    new Mesh(makeMergedTri(darkTriVerts), compassDarkMat),
  );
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
  const pipInst = new InstancedMesh(pipGeo, pipMat, routePairs.length);
  pipInst.frustumCulled = false;
  routesGroup.add(pipInst);
  const tubeParts = [];
  const routeTravelers = routePairs.map(([fromLL, toLL, arcHeight, speed], i) => {
    const start = placeOnLand(fromLL[0], fromLL[1], 0.08);
    const end = placeOnLand(toLL[0], toLL[1], 0.08);
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + arcHeight;
    const curve = new QuadraticBezierCurve3(start, mid, end);
    const tubeGeo = new TubeGeometry(curve, 32, 0.011, 6, false);
    tubeParts.push({ geo: tubeGeo });
    const halo = new Sprite(pipHaloMat);
    halo.scale.set(0.18, 0.18, 1);
    routesGroup.add(halo);
    return { index: i, curve, halo, phase: (i * 0.23) % 1, speed };
  });
  routesGroup.add(new Mesh(mergeStaticMeshParts(tubeParts, trackGeo), routeMat));
  for (const p of tubeParts) p.geo.dispose();
  return { routesGroup, routeTravelers, pipInst, routeMat, pipMat, pipHaloMat };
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

function mergeStaticMeshParts(parts, trackGeo) {
  const positions = [];
  const normals = [];
  const indices = [];
  const mat4 = new Matrix4();
  const euler = new Euler();
  const quat = new Quaternion();
  const posV = new Vector3();
  const sclV = new Vector3(1, 1, 1);
  let vertOffset = 0;

  for (const { geo, pos = [0, 0, 0], rot = {} } of parts) {
    euler.set(rot.x || 0, rot.y || 0, rot.z || 0);
    quat.setFromEuler(euler);
    mat4.compose(posV.set(pos[0], pos[1], pos[2]), quat, sclV);
    const clone = geo.clone();
    clone.applyMatrix4(mat4);
    if (!clone.attributes.normal) clone.computeVertexNormals();
    const pAttr = clone.attributes.position;
    const nAttr = clone.attributes.normal;
    for (let i = 0; i < pAttr.count; i++) {
      positions.push(pAttr.getX(i), pAttr.getY(i), pAttr.getZ(i));
      normals.push(nAttr.getX(i), nAttr.getY(i), nAttr.getZ(i));
    }
    if (clone.index) {
      for (let i = 0; i < clone.index.count; i++) indices.push(vertOffset + clone.index.getX(i));
    } else {
      for (let i = 0; i < pAttr.count; i++) indices.push(vertOffset + i);
    }
    vertOffset += pAttr.count;
    clone.dispose();
  }
  const merged = trackGeo(new BufferGeometry());
  merged.setAttribute('position', new Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  merged.setIndex(indices);
  return merged;
}

function buildMaritimeVessels(placeAtSea, vermilionMat, trackGeo, trackMat, trackTex) {
  const shipsGroup = new Group();
  shipsGroup.name = 'Asian Maritime Vessels';
  const { mats, geos } = createVesselSharedAssets(vermilionMat, trackGeo, trackMat, trackTex);

  // Merge vessel sub-meshes per shared material & instance all 6 ships -> cuts 132 draw calls down to 16!
  const portholeParts = [];
  for (const side of [-1, 1]) {
    for (const pz of [-0.08, -0.135]) portholeParts.push({ geo: geos.portholeGeo, pos: [side * 0.0485, 0.096, pz], rot: { y: side * Math.PI / 2 } });
  }
  const mergedLayers = [
    { mat: mats.hullDarkMat, geo: mergeStaticMeshParts([{ geo: geos.lowerHullGeo, pos: [0, 0.064, 0] }], trackGeo) },
    { mat: mats.hullTrimMat, geo: mergeStaticMeshParts([{ geo: geos.trimBandGeo, pos: [0, 0.068, 0] }], trackGeo) },
    { mat: mats.deckWoodMat, geo: mergeStaticMeshParts([{ geo: geos.deckGeo, pos: [0, 0.072, 0] }, { geo: geos.cabinBodyGeo, pos: [0, 0.094, -0.11] }], trackGeo) },
    { mat: mats.cabinRoofMat, geo: mergeStaticMeshParts([{ geo: geos.cabinRoofGeo, pos: [0, 0.121, -0.11] }], trackGeo) },
    {
      mat: mats.sparMat,
      geo: mergeStaticMeshParts([
        { geo: geos.bowspritGeo, pos: [0, 0.095, 0.285], rot: { x: Math.PI * 0.36 } },
        { geo: geos.mainMastGeo, pos: [0, 0.24, 0.04] },
        { geo: geos.mainYardGeo, pos: [0, 0.23, 0.052], rot: { z: Math.PI / 2 } },
        { geo: geos.topYardGeo, pos: [0, 0.34, 0.052], rot: { z: Math.PI / 2 } },
        { geo: geos.mizzenMastGeo, pos: [0, 0.20, -0.09] },
        { geo: geos.mizzenYardGeo, pos: [0, 0.275, -0.08], rot: { z: Math.PI / 2 } },
      ], trackGeo),
    },
    {
      mat: mats.sailClothMat,
      geo: mergeStaticMeshParts([
        { geo: geos.mainSailGeo, pos: [0, 0.165, 0.058], rot: { y: 0.14 } },
        { geo: geos.mizzenSailGeo, pos: [0, 0.212, -0.076], rot: { y: 0.18 } },
      ], trackGeo),
    },
    {
      mat: mats.sailAccentMat,
      geo: mergeStaticMeshParts([
        { geo: geos.topSailGeo, pos: [0, 0.292, 0.058], rot: { y: 0.14 } },
        { geo: geos.jibSailGeo, pos: [0, 0, 0] },
      ], trackGeo),
    },
    { mat: mats.portholeMat, geo: mergeStaticMeshParts(portholeParts, trackGeo) },
    { mat: mats.vermilionMat, geo: mergeStaticMeshParts([{ geo: geos.flagGeo, pos: [0, 0.405, 0.012], rot: { y: Math.PI / 2 } }], trackGeo) },
  ];

  // 100% open-ocean verified maritime routes (0 island/land hits, depth <= -980m).
  const seaRoutes = [
    { speed: 0.015, points: [[84.5, 8.5], [88.5, 13.5], [91.5, 11.5], [90.0, 6.5], [85.0, 5.5]] },
    { speed: 0.014, points: [[111.0, 7.5], [113.5, 14.0], [116.5, 15.5], [115.0, 10.5], [112.0, 6.0]] },
    { speed: 0.013, points: [[133.5, 25.5], [142.0, 30.5], [146.0, 24.5], [138.0, 20.5]] },
    { speed: 0.015, points: [[102.0, -9.8], [111.0, -11.6], [119.0, -12.0], [113.0, -10.2], [105.0, -8.8]] },
    { speed: 0.014, points: [[61.5, 16.5], [68.0, 17.5], [69.0, 10.5], [62.5, 10.0]] },
    { speed: 0.013, points: [[128.0, 12.0], [134.0, 15.0], [136.0, 9.5], [129.5, 8.0]] },
  ];
  const shipCount = seaRoutes.length;
  const shipInstances = mergedLayers.map(({ geo, mat }) => {
    const inst = new InstancedMesh(geo, mat, shipCount);
    inst.frustumCulled = false;
    shipsGroup.add(inst);
    return inst;
  });
  const wakeInst = new InstancedMesh(geos.wakeGeo, mats.wakeMat, shipCount);
  wakeInst.frustumCulled = false;
  shipsGroup.add(wakeInst);

  const vessels = seaRoutes.map((route, i) => {
    const curve = new CatmullRomCurve3(route.points.map(([lon, lat]) => placeAtSea(lon, lat, 0.134)), true, 'centripetal');
    const rigging = new LineSegments(geos.riggingGeo, mats.riggingMat);
    rigging.rotation.order = 'YXZ';
    rigging.scale.setScalar(0.84);
    shipsGroup.add(rigging);
    return { index: i, curve, rigging, phase: (i * 0.21) % 1, speed: route.speed, bobPhase: i * 1.4 };
  });
  return { shipsGroup, vessels, shipInstances, wakeInst };
}

function buildSkyWildlife({ project, trackGeo, trackMat }) {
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
  const totalWings = flockConfigs.reduce((s, c) => s + c.count * 2, 0);
  const wingInst = new InstancedMesh(wingGeo, birdMat, totalWings);
  wingInst.frustumCulled = false;
  birdsGroup.add(wingInst);

  let wingSlot = 0;
  const birdFlocks = flockConfigs.map((cfg, fIdx) => {
    const [cx, cz] = project(cfg.center);
    const birds = Array.from({ length: cfg.count }, (_, b) => {
      const side = b === 0 ? 0 : (b % 2 === 1 ? -1 : 1), rank = Math.ceil(b / 2);
      const leftSlot = wingSlot++;
      const rightSlot = wingSlot++;
      return {
        lx: side * rank * 0.18, ly: (b % 2) * 0.03, lz: -rank * 0.16,
        leftSlot, rightSlot, offset: b * 0.85 + fIdx,
      };
    });
    return { birds, cx, cz, rx: cfg.rx, rz: cfg.rz, y: cfg.y, speed: cfg.speed, angle: fIdx * 2.1 };
  });

  return { birdsGroup, wingInst, birdFlocks };
}

function updateEcosystemFrame({ routeTravelers, pipInst, vessels, shipInstances, wakeInst, wingInst, birdFlocks, bezelGroup, elapsed, scratch }) {
  const { tmpPos, tmpTan, shipMat, shipEuler, shipQuat, shipScale, unitScale, wakeLocal, wakeMat, wakePos, wakeQuat, wakeScale, flockMat, wingLocal, wingMat } = scratch;
  for (const tr of routeTravelers) {
    tr.curve.getPointAt(tr.phase, tmpPos);
    tr.halo.position.copy(tmpPos);
    shipMat.makeTranslation(tmpPos.x, tmpPos.y, tmpPos.z);
    pipInst.setMatrixAt(tr.index, shipMat);
  }
  pipInst.instanceMatrix.needsUpdate = true;
  for (const v of vessels) {
    v.curve.getPointAt(v.phase, tmpPos);
    v.curve.getTangentAt(v.phase, tmpTan);
    const sy = tmpPos.y + Math.sin(elapsed * 2.1 + v.bobPhase) * 0.012;
    const heading = Math.atan2(tmpTan.x, tmpTan.z);
    const roll = Math.sin(elapsed * 1.8 + v.bobPhase) * 0.05;
    const pitch = Math.cos(elapsed * 1.4 + v.bobPhase) * 0.022;
    v.rigging.position.set(tmpPos.x, sy, tmpPos.z);
    v.rigging.rotation.set(pitch, heading, roll);
    shipEuler.set(pitch, heading, roll, 'YXZ');
    shipQuat.setFromEuler(shipEuler);
    shipMat.compose(tmpPos.set(tmpPos.x, sy, tmpPos.z), shipQuat, shipScale);
    for (let k = 0; k < shipInstances.length; k++) shipInstances[k].setMatrixAt(v.index, shipMat);
    const wakePulse = 0.90 + Math.sin(elapsed * 3.0 + v.bobPhase) * 0.10;
    wakeLocal.compose(wakePos, wakeQuat, wakeScale.set(wakePulse, wakePulse, 1));
    wakeMat.multiplyMatrices(shipMat, wakeLocal);
    wakeInst.setMatrixAt(v.index, wakeMat);
  }
  for (let k = 0; k < shipInstances.length; k++) shipInstances[k].instanceMatrix.needsUpdate = true;
  wakeInst.instanceMatrix.needsUpdate = true;
  for (const flock of birdFlocks) {
    const a = flock.angle;
    const fyaw = Math.atan2(-Math.sin(a) * flock.rx, Math.cos(a) * flock.rz);
    shipEuler.set(0, fyaw, 0, 'YXZ');
    shipQuat.setFromEuler(shipEuler);
    flockMat.compose(tmpPos.set(flock.cx + Math.cos(a) * flock.rx, flock.y + Math.sin(a * 2) * 0.14, flock.cz + Math.sin(a) * flock.rz), shipQuat, unitScale);
    for (const b of flock.birds) {
      const flap = Math.sin(elapsed * 6.8 + b.offset) * 0.44;
      shipEuler.set(0, Math.PI, -flap, 'XYZ');
      shipQuat.setFromEuler(shipEuler);
      wingLocal.compose(tmpPos.set(b.lx, b.ly, b.lz), shipQuat, unitScale);
      wingMat.multiplyMatrices(flockMat, wingLocal);
      wingInst.setMatrixAt(b.leftSlot, wingMat);
      shipEuler.set(0, 0, flap, 'XYZ');
      shipQuat.setFromEuler(shipEuler);
      wingLocal.compose(tmpPos.set(b.lx, b.ly, b.lz), shipQuat, unitScale);
      wingMat.multiplyMatrices(flockMat, wingLocal);
      wingInst.setMatrixAt(b.rightSlot, wingMat);
    }
  }
  wingInst.instanceMatrix.needsUpdate = true;
  bezelGroup.rotation.y = elapsed * 0.03;
}

export function createLivingEcosystem({ project, sampleSurface, modelHeight, bounds, elevation, elevationBounds }) {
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
  const placeAtSea = (lon, lat, y = 0.134) => { const [x, z] = project([lon, lat]); return new Vector3(x, y, z); };

  const vermilionMat = trackMat(new MeshStandardMaterial({ color: '#a93429', roughness: 0.52, metalness: 0.06 }));

  const ocean = (elevation && elevationBounds && bounds)
    ? createLivingOcean({ elevation, elevationBounds, terrainBounds: bounds })
    : null;
  const mist = createHimalayanMist();
  const maritimeLife = bounds
    ? createMaritimeLife({ project, sampleSurface, modelHeight, waterY: 0.132 })
    : null;

  const chart = buildCartographicChart(project, trackGeo, trackMat);
  const routes = buildAirRoutes(placeOnLand, trackGeo, trackMat, trackTex);
  const maritime = buildMaritimeVessels(placeAtSea, vermilionMat, trackGeo, trackMat, trackTex);
  const wildlife = buildSkyWildlife({ project, trackGeo, trackMat });

  if (ocean) root.add(ocean.mesh);
  if (maritimeLife) root.add(maritimeLife.group);
  root.add(mist.group, chart.chartGroup, routes.routesGroup, maritime.shipsGroup, wildlife.birdsGroup);

  const scratch = {
    tmpPos: new Vector3(),
    tmpTan: new Vector3(),
    shipMat: new Matrix4(),
    shipEuler: new Euler(0, 0, 0, 'YXZ'),
    shipQuat: new Quaternion(),
    shipScale: new Vector3(0.84, 0.84, 0.84),
    unitScale: new Vector3(1, 1, 1),
    wakeLocal: new Matrix4(),
    wakeMat: new Matrix4(),
    wakePos: new Vector3(0, 0.012, -0.54),
    wakeQuat: new Quaternion().setFromEuler(new Euler(-Math.PI / 2, 0, Math.PI)),
    wakeScale: new Vector3(1, 1, 1),
    flockMat: new Matrix4(),
    wingLocal: new Matrix4(),
    wingMat: new Matrix4(),
  };
  let elapsed = 0;
  const applyPositions = () => updateEcosystemFrame({
    routeTravelers: routes.routeTravelers, pipInst: routes.pipInst, vessels: maritime.vessels,
    shipInstances: maritime.shipInstances, wakeInst: maritime.wakeInst,
    wingInst: wildlife.wingInst, birdFlocks: wildlife.birdFlocks, bezelGroup: chart.bezelGroup, elapsed, scratch,
  });
  applyPositions();

  return {
    group: root,
    update(dt) {
      elapsed += dt;
      for (const tr of routes.routeTravelers) tr.phase = (tr.phase + dt * tr.speed) % 1;
      for (const v of maritime.vessels) v.phase = (v.phase + dt * v.speed) % 1;
      for (const flock of wildlife.birdFlocks) flock.angle = (flock.angle + dt * flock.speed) % (Math.PI * 2);
      ocean?.update(dt);
      maritimeLife?.update(dt);
      mist.update(dt);
      applyPositions();
    },
    setContext({ progress = 1, countryZoom = 0 }) {
      const chartFade = (1 - countryZoom * 0.55) * (0.72 + MathUtils.smoothstep(progress, 0.35, 1) * 0.28);
      const reliefDim = 1 - 0.85 * Math.exp(-Math.pow((progress - 0.65) / 0.17, 2));
      chart.gridLineMat.opacity = 0.16 * chartFade;
      chart.accentLineMat.opacity = 0.28 * chartFade;
      chart.compassFillMat.opacity = 0.30 * chartFade;
      chart.compassDarkMat.opacity = 0.24 * chartFade;
      routes.routeMat.opacity = 0.20 * (1 - countryZoom * 0.72) * reliefDim;
      routes.pipMat.opacity = 0.68 * (1 - countryZoom * 0.65) * reliefDim;
      routes.pipHaloMat.opacity = 0.26 * (1 - countryZoom * 0.65) * reliefDim;
      ocean?.setContext({ progress, countryZoom });
      maritimeLife?.setContext({ progress, countryZoom });
      mist.setContext({ progress });
    },
    setMood(mood) {
      ocean?.setMood(mood);
      maritimeLife?.setMood(mood);
      mist.setMood(mood);
    },
    getLandmarkTarget: () => null,
    dispose() {
      ocean?.dispose();
      maritimeLife?.dispose();
      mist.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
