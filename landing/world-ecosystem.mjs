import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, ConeGeometry,
  CylinderGeometry, DataTexture, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group,
  LinearFilter, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, QuadraticBezierCurve3, RingGeometry, Shape, SphereGeometry,
  Sprite, SpriteMaterial, SRGBColorSpace, TubeGeometry, Vector3,
} from './vendor/three.module.js';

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

export function createLivingEcosystem({ project, sampleSurface, modelHeight, bounds }) {
  const root = new Group();
  root.name = 'Asia Living Ecosystem';

  const geometries = [];
  const materials = [];
  const textures = [];

  const trackGeo = (g) => { geometries.push(g); return g; };
  const trackMat = (m) => { materials.push(m); return m; };
  const trackTex = (t) => { textures.push(t); return t; };

  function placeOnLand(lon, lat, lift = 0.014) {
    const [x, z] = project([lon, lat]);
    const y = (sampleSurface(x, z) ?? modelHeight(lon, lat)) + lift;
    return new Vector3(x, y, z);
  }

  function placeAtSea(lon, lat, y = -0.34) {
    const [x, z] = project([lon, lat]);
    return new Vector3(x, y, z);
  }

  // Shared muted museum-grade diorama materials (zero neon, matte ceramic/wood/brass)
  const plinthMat = trackMat(new MeshStandardMaterial({
    color: '#34473c',
    roughness: 0.94,
    metalness: 0.02,
    transparent: true,
    opacity: 0.46,
  }));
  const vermilionMat = trackMat(new MeshStandardMaterial({ color: '#a93429', roughness: 0.52, metalness: 0.06 }));
  const charcoalMat = trackMat(new MeshStandardMaterial({ color: '#262b2a', roughness: 0.78, metalness: 0.08 }));
  const volcanicStoneMat = trackMat(new MeshStandardMaterial({ color: '#70695e', roughness: 0.88, metalness: 0.03 }));
  const paleStoneMat = trackMat(new MeshStandardMaterial({ color: '#d7cfc0', roughness: 0.82, metalness: 0.04 }));
  const celadonRoofMat = trackMat(new MeshStandardMaterial({ color: '#31544a', roughness: 0.62, metalness: 0.08 }));
  const glassTowerMat = trackMat(new MeshStandardMaterial({ color: '#789894', roughness: 0.35, metalness: 0.25 }));
  const warmBrassMat = trackMat(new MeshStandardMaterial({ color: '#c49a4c', roughness: 0.38, metalness: 0.52 }));
  const terracottaMat = trackMat(new MeshStandardMaterial({ color: '#be835b', roughness: 0.78, metalness: 0.04 }));
  const domeLeadMat = trackMat(new MeshStandardMaterial({ color: '#838d89', roughness: 0.68, metalness: 0.14 }));
  const roseRockMat = trackMat(new MeshStandardMaterial({ color: '#ba7359', roughness: 0.84, metalness: 0.03 }));
  const deepRoseMat = trackMat(new MeshStandardMaterial({ color: '#8f523e', roughness: 0.88, metalness: 0.02 }));
  const snowMat = trackMat(new MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.82, metalness: 0.0 }));

  const addPlinth = (group, radius = 0.17) => {
    const base = new Mesh(trackGeo(new CylinderGeometry(radius * 0.72, radius * 0.82, 0.014, 18)), plinthMat);
    base.position.y = 0.007;
    base.receiveShadow = true;
    group.add(base);
  };

  // =========================================================================
  // LAYER 1: 6 HANDCRAFTED MINIATURE 3D LANDMARKS AT REAL GEOGRAPHIC COORDS
  // =========================================================================
  const landmarksGroup = new Group();
  landmarksGroup.name = 'Iconic Landmarks';

  // 1. JAPAN - Vermilion Torii Gate + Subtle Snow-Capped Mt. Fuji
  {
    const g = new Group();
    g.position.copy(placeOnLand(138.73, 35.36, 0.01));
    addPlinth(g, 0.25);

    // Miniature Mt. Fuji silhouette behind Torii
    const fuji = new Mesh(trackGeo(new ConeGeometry(0.18, 0.26, 14)), charcoalMat);
    fuji.position.set(-0.07, 0.14, -0.07);
    fuji.castShadow = true;
    const fujiSnow = new Mesh(trackGeo(new ConeGeometry(0.088, 0.125, 14)), snowMat);
    fujiSnow.position.set(-0.07, 0.21, -0.07);
    g.add(fuji, fujiSnow);

    // Torii Gate in foreground
    const pillarGeo = trackGeo(new CylinderGeometry(0.02, 0.024, 0.36, 10));
    const leftP = new Mesh(pillarGeo, vermilionMat);
    leftP.position.set(-0.05, 0.20, 0.06);
    leftP.castShadow = true;
    const rightP = new Mesh(pillarGeo, vermilionMat);
    rightP.position.set(0.13, 0.20, 0.06);
    rightP.castShadow = true;

    const nuki = new Mesh(trackGeo(new BoxGeometry(0.26, 0.026, 0.03)), vermilionMat);
    nuki.position.set(0.04, 0.30, 0.06);
    const kasagi = new Mesh(trackGeo(new BoxGeometry(0.32, 0.032, 0.045)), vermilionMat);
    kasagi.position.set(0.04, 0.37, 0.06);
    kasagi.castShadow = true;
    const cap = new Mesh(trackGeo(new BoxGeometry(0.34, 0.018, 0.052)), charcoalMat);
    cap.position.set(0.04, 0.392, 0.06);
    g.add(leftP, rightP, nuki, kasagi, cap);
    g.rotation.y = -0.35;
    landmarksGroup.add(g);
  }

  // 2. INDONESIA - Stepped Stupa Candi Borobudur (Central Java)
  {
    const g = new Group();
    g.position.copy(placeOnLand(110.20, -7.61, 0.012));
    addPlinth(g, 0.24);

    const tier1 = new Mesh(trackGeo(new BoxGeometry(0.32, 0.06, 0.32)), volcanicStoneMat);
    tier1.position.y = 0.055;
    tier1.castShadow = true;
    const tier2 = new Mesh(trackGeo(new BoxGeometry(0.24, 0.06, 0.24)), volcanicStoneMat);
    tier2.position.y = 0.115;
    tier2.castShadow = true;
    const tier3 = new Mesh(trackGeo(new BoxGeometry(0.16, 0.055, 0.16)), paleStoneMat);
    tier3.position.y = 0.172;
    tier3.castShadow = true;

    // Central bell stupa + spire
    const stupaBase = new Mesh(trackGeo(new CylinderGeometry(0.056, 0.072, 0.07, 14)), volcanicStoneMat);
    stupaBase.position.y = 0.23;
    const stupaDome = new Mesh(trackGeo(new SphereGeometry(0.056, 12, 10)), volcanicStoneMat);
    stupaDome.position.y = 0.265;
    const stupaSpire = new Mesh(trackGeo(new ConeGeometry(0.018, 0.085, 8)), warmBrassMat);
    stupaSpire.position.y = 0.345;
    g.add(tier1, tier2, tier3, stupaBase, stupaDome, stupaSpire);

    // 4 corner mini stupas
    const miniGeo = trackGeo(new ConeGeometry(0.022, 0.055, 8));
    for (const [sx, sz] of [[-0.085, -0.085], [0.085, -0.085], [-0.085, 0.085], [0.085, 0.085]]) {
      const m = new Mesh(miniGeo, paleStoneMat);
      m.position.set(sx, 0.17, sz);
      g.add(m);
    }
    landmarksGroup.add(g);
  }

  // 3. SOUTH KOREA - Gyeongbokgung Pavilion (Seoul)
  {
    const g = new Group();
    g.position.copy(placeOnLand(126.98, 37.58, 0.012));
    addPlinth(g, 0.21);

    const deck = new Mesh(trackGeo(new BoxGeometry(0.28, 0.045, 0.22)), paleStoneMat);
    deck.position.y = 0.048;
    const hall = new Mesh(trackGeo(new BoxGeometry(0.20, 0.11, 0.14)), vermilionMat);
    hall.position.y = 0.125;
    hall.castShadow = true;

    const lowerRoof = new Mesh(trackGeo(new ConeGeometry(0.21, 0.075, 4)), celadonRoofMat);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.position.y = 0.21;
    lowerRoof.castShadow = true;

    const upperHall = new Mesh(trackGeo(new BoxGeometry(0.12, 0.06, 0.09)), vermilionMat);
    upperHall.position.y = 0.25;
    const upperRoof = new Mesh(trackGeo(new ConeGeometry(0.145, 0.065, 4)), celadonRoofMat);
    upperRoof.rotation.y = Math.PI / 4;
    upperRoof.position.y = 0.305;
    upperRoof.castShadow = true;

    const ridge = new Mesh(trackGeo(new BoxGeometry(0.11, 0.016, 0.018)), warmBrassMat);
    ridge.position.y = 0.335;
    g.add(deck, hall, lowerRoof, upperHall, upperRoof, ridge);
    landmarksGroup.add(g);
  }

  // 4. SINGAPORE - Marina Bay Triad + Sky Deck
  {
    const g = new Group();
    g.position.copy(placeOnLand(103.86, 1.28, 0.012));
    addPlinth(g, 0.19);

    const towerGeo = trackGeo(new BoxGeometry(0.046, 0.28, 0.075));
    for (const offset of [-0.085, 0, 0.085]) {
      const t = new Mesh(towerGeo, glassTowerMat);
      t.position.set(offset, 0.165, 0);
      t.castShadow = true;
      g.add(t);
    }
    const skyDeck = new Mesh(trackGeo(new BoxGeometry(0.29, 0.026, 0.095)), paleStoneMat);
    skyDeck.position.set(0.015, 0.315, 0);
    skyDeck.castShadow = true;
    const rim = new Mesh(trackGeo(new BoxGeometry(0.295, 0.01, 0.098)), warmBrassMat);
    rim.position.set(0.015, 0.33, 0);
    g.add(skyDeck, rim);
    g.rotation.y = 0.4;
    landmarksGroup.add(g);
  }

  // 5. TURKEY - Hagia Sophia Dome & 4 Slender Minarets (Istanbul)
  {
    const g = new Group();
    g.position.copy(placeOnLand(29.0, 41.0, 0.012));
    addPlinth(g, 0.24);

    const body = new Mesh(trackGeo(new BoxGeometry(0.24, 0.11, 0.22)), terracottaMat);
    body.position.y = 0.08;
    body.castShadow = true;
    const mainDome = new Mesh(trackGeo(new SphereGeometry(0.095, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), domeLeadMat);
    mainDome.position.y = 0.132;
    mainDome.castShadow = true;
    const finial = new Mesh(trackGeo(new ConeGeometry(0.012, 0.045, 8)), warmBrassMat);
    finial.position.y = 0.245;
    g.add(body, mainDome, finial);

    const minShaftGeo = trackGeo(new CylinderGeometry(0.012, 0.016, 0.27, 8));
    const minTipGeo = trackGeo(new ConeGeometry(0.014, 0.055, 8));
    for (const [mx, mz] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]]) {
      const shaft = new Mesh(minShaftGeo, paleStoneMat);
      shaft.position.set(mx, 0.155, mz);
      shaft.castShadow = true;
      const tip = new Mesh(minTipGeo, domeLeadMat);
      tip.position.set(mx, 0.31, mz);
      g.add(shaft, tip);
    }
    landmarksGroup.add(g);
  }

  // 6. JORDAN - Petra Rose-Sandstone Treasury Facade
  {
    const g = new Group();
    g.position.copy(placeOnLand(35.44, 30.33, 0.012));
    addPlinth(g, 0.21);

    const cliff = new Mesh(trackGeo(new BoxGeometry(0.26, 0.30, 0.12)), deepRoseMat);
    cliff.position.set(0, 0.17, -0.04);
    cliff.castShadow = true;
    const facade = new Mesh(trackGeo(new BoxGeometry(0.21, 0.23, 0.05)), roseRockMat);
    facade.position.set(0, 0.14, 0.03);
    const pediment = new Mesh(trackGeo(new ConeGeometry(0.11, 0.06, 3)), roseRockMat);
    pediment.rotation.y = Math.PI / 6;
    pediment.position.set(0, 0.28, 0.035);
    const urn = new Mesh(trackGeo(new CylinderGeometry(0.026, 0.022, 0.08, 10)), paleStoneMat);
    urn.position.set(0, 0.275, 0.05);
    const door = new Mesh(trackGeo(new BoxGeometry(0.048, 0.09, 0.02)), charcoalMat);
    door.position.set(0, 0.075, 0.054);
    g.add(cliff, facade, pediment, urn, door);
    g.rotation.y = 0.25;
    landmarksGroup.add(g);
  }

  root.add(landmarksGroup);

  // =========================================================================
  // LAYER 2A: ENGRAVED CARTOGRAPHIC COMPASS ROSE & MERIDIAN GRATICULE
  // =========================================================================
  const chartGroup = new Group();
  chartGroup.name = 'Cartographic Graticule & Compass Rose';
  const chartY = -0.92;

  const gridLineMat = trackMat(new LineBasicMaterial({
    color: '#5f7c72',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  }));
  const accentLineMat = trackMat(new LineBasicMaterial({
    color: '#9c7c3e',
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }));
  const compassFillMat = trackMat(new MeshBasicMaterial({
    color: '#9e7d3e',
    transparent: true,
    opacity: 0.34,
    side: DoubleSide,
    depthWrite: false,
  }));
  const compassDarkMat = trackMat(new MeshBasicMaterial({
    color: '#2c4c40',
    transparent: true,
    opacity: 0.28,
    side: DoubleSide,
    depthWrite: false,
  }));

  // Subtle latitude parallels (Equator 0°, Tropic of Cancer 23.5°N, 45°N, 65°N) & meridians
  const gridSegs = [];
  const accentSegs = [];
  for (const lat of [-10, 0, 23.5, 45, 65]) {
    const target = (lat === 0 || lat === 23.5) ? accentSegs : gridSegs;
    for (let lon = 22; lon < 176; lon += 4) {
      const [x0, z0] = project([lon, lat]);
      const [x1, z1] = project([lon + 4, lat]);
      target.push(x0, chartY, z0, x1, chartY, z1);
    }
  }
  for (const lon of [40, 60, 80, 100, 120, 140, 160]) {
    for (let lat = -14; lat < 72; lat += 4) {
      const [x0, z0] = project([lon, lat]);
      const [x1, z1] = project([lon, lat + 4]);
      gridSegs.push(x0, chartY, z0, x1, chartY, z1);
    }
  }

  const gridGeo = trackGeo(new BufferGeometry());
  gridGeo.setAttribute('position', new Float32BufferAttribute(gridSegs, 3));
  chartGroup.add(new LineSegments(gridGeo, gridLineMat));

  const accentGeo = trackGeo(new BufferGeometry());
  accentGeo.setAttribute('position', new Float32BufferAttribute(accentSegs, 3));
  chartGroup.add(new LineSegments(accentGeo, accentLineMat));

  // Handcrafted 8-point Museum Compass Rose in the open SW Indian Ocean
  const compassGroup = new Group();
  const [compX, compZ] = project([55, 2]);
  compassGroup.position.set(compX, chartY + 0.02, compZ);

  const outerRing = new Mesh(trackGeo(new RingGeometry(2.15, 2.24, 64)), compassFillMat);
  outerRing.rotation.x = -Math.PI / 2;
  const innerRing = new Mesh(trackGeo(new RingGeometry(1.52, 1.57, 48)), compassDarkMat);
  innerRing.rotation.x = -Math.PI / 2;
  const coreRing = new Mesh(trackGeo(new RingGeometry(0.28, 0.34, 32)), compassFillMat);
  coreRing.rotation.x = -Math.PI / 2;
  compassGroup.add(outerRing, innerRing, coreRing);

  // Subtle slowly rotating outer degree-tick bezel
  const bezelGroup = new Group();
  const tickSegs = [];
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = MathUtils.degToRad(deg);
    const r0 = deg % 45 === 0 ? 1.85 : 2.0;
    const r1 = 2.15;
    tickSegs.push(Math.cos(rad) * r0, 0, Math.sin(rad) * r0, Math.cos(rad) * r1, 0, Math.sin(rad) * r1);
  }
  const tickGeo = trackGeo(new BufferGeometry());
  tickGeo.setAttribute('position', new Float32BufferAttribute(tickSegs, 3));
  bezelGroup.add(new LineSegments(tickGeo, accentLineMat));
  compassGroup.add(bezelGroup);

  // 8-point sculpted star needles (4 cardinal long + 4 intercardinal shorter)
  const makeNeedle = (len, halfW) => {
    const g = trackGeo(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute([
      0, 0, -len,
      halfW, 0, 0,
      0, 0, 0,
    ], 3));
    return g;
  };
  const cardRightGeo = makeNeedle(1.88, 0.22);
  const cardLeftGeo = trackGeo(new BufferGeometry());
  cardLeftGeo.setAttribute('position', new Float32BufferAttribute([
    0, 0, -1.88,
    0, 0, 0,
    -0.22, 0, 0,
  ], 3));
  const interGeo = makeNeedle(1.24, 0.14);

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

  // Subtle decorative cartographic arc ring in open SE Pacific margin to balance the wide canvas
  const seMarker = new Group();
  const [seX, seZ] = project([146, -4]);
  seMarker.position.set(seX, chartY + 0.02, seZ);
  const seOuter = new Mesh(trackGeo(new RingGeometry(1.18, 1.23, 48)), compassDarkMat);
  seOuter.rotation.x = -Math.PI / 2;
  const seInner = new Mesh(trackGeo(new RingGeometry(0.18, 0.24, 24)), compassFillMat);
  seInner.rotation.x = -Math.PI / 2;
  const crossGeo = trackGeo(new BufferGeometry());
  crossGeo.setAttribute('position', new Float32BufferAttribute([
    -1.45, 0, 0, 1.45, 0, 0,
    0, 0, -1.45, 0, 0, 1.45,
  ], 3));
  seMarker.add(seOuter, seInner, new LineSegments(crossGeo, gridLineMat));
  chartGroup.add(seMarker);

  root.add(chartGroup);

  // =========================================================================
  // LAYER 2B: DELICATE CARTOGRAPHIC BRASS AIR ROUTES + GLIDING TRAVELER PIPS
  // =========================================================================
  const routesGroup = new Group();
  routesGroup.name = 'Golden Air Routes';

  const routeMat = trackMat(new MeshBasicMaterial({
    color: '#b88c38',
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  }));
  const pipMat = trackMat(new MeshBasicMaterial({
    color: '#fff6da',
    transparent: true,
    opacity: 0.92,
  }));
  const pipHaloTex = trackTex(makeSoftDotTexture(244, 206, 118));
  const pipHaloMat = trackMat(new SpriteMaterial({
    map: pipHaloTex,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    toneMapped: false,
  }));

  const routePairs = [
    [[139.69, 35.69], [126.98, 37.57], 1.15, 0.055], // Tokyo -> Seoul
    [[126.98, 37.57], [103.85, 1.29], 2.25, 0.036],  // Seoul -> Singapore
    [[103.85, 1.29], [110.20, -7.61], 0.95, 0.062],  // Singapore -> Java
    [[103.85, 1.29], [72.87, 19.08], 2.1, 0.038],    // Singapore -> Mumbai
    [[72.87, 19.08], [28.98, 41.01], 2.45, 0.032],   // Mumbai -> Istanbul
  ];

  const routeTravelers = [];
  const pipGeo = trackGeo(new SphereGeometry(0.065, 10, 8));

  for (let i = 0; i < routePairs.length; i++) {
    const [fromLL, toLL, arcHeight, speed] = routePairs[i];
    const start = placeOnLand(fromLL[0], fromLL[1], 0.08);
    const end = placeOnLand(toLL[0], toLL[1], 0.08);
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + arcHeight;
    const curve = new QuadraticBezierCurve3(start, mid, end);

    const tube = new Mesh(trackGeo(new TubeGeometry(curve, 36, 0.022, 6, false)), routeMat);
    routesGroup.add(tube);

    const traveler = new Group();
    const core = new Mesh(pipGeo, pipMat);
    const halo = new Sprite(pipHaloMat);
    halo.scale.set(0.42, 0.42, 1);
    traveler.add(core, halo);
    routesGroup.add(traveler);

    routeTravelers.push({
      curve,
      node: traveler,
      phase: (i * 0.23) % 1,
      speed,
    });
  }
  root.add(routesGroup);

  // =========================================================================
  // LAYER 2C: 5 HANDCRAFTED MINIATURE PHINISI / HERITAGE SAILING VESSELS
  // =========================================================================
  const shipsGroup = new Group();
  shipsGroup.name = 'Asian Maritime Vessels';

  function makeWakeTexture() {
    const w = 128, h = 128;
    const bytes = new Uint8Array(w * h * 4);
    for (let row = 0; row < h; row++) {
      // v=0 at bow/stern origin, v=1 at trailing tail
      const v = row / (h - 1);
      const fadeLength = Math.pow(Math.max(0, 1 - v), 1.35) * MathUtils.smoothstep(v, 0.0, 0.08);
      for (let col = 0; col < w; col++) {
        const u = (col / (w - 1)) * 2 - 1; // -1..1
        // Expanding V-crests + soft center foam trail
        const crestOffset = 0.08 + v * 0.68;
        const crestBand = Math.exp(-Math.pow((Math.abs(u) - crestOffset) / (0.075 + v * 0.07), 2));
        const centerFoam = Math.exp(-Math.pow(u / (0.14 + v * 0.25), 2)) * 0.34;
        const alpha = MathUtils.clamp((crestBand * 0.92 + centerFoam) * fadeLength, 0, 1);
        const idx = (row * w + col) * 4;
        bytes[idx] = 248;
        bytes[idx + 1] = 252;
        bytes[idx + 2] = 250;
        bytes[idx + 3] = Math.round(alpha * 255);
      }
    }
    const tex = new DataTexture(bytes, w, h);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = tex.magFilter = LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  function makeBillowingSailGeo(width, height, belly = 0.048) {
    const geo = new PlaneGeometry(width, height, 6, 4);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const nx = x / (width * 0.5);
      const ny = y / (height * 0.5);
      // Graceful wind-filled forward curve, widest at center, anchored at top/bottom yards
      const bulge = Math.cos(nx * Math.PI * 0.5) * Math.cos(ny * Math.PI * 0.48) * belly;
      // Slight subtle taper narrower at top yard than lower foot
      const topTaper = 1 - Math.max(0, ny) * 0.14;
      pos.setX(i, x * topTaper);
      pos.setZ(i, pos.getZ(i) + bulge);
    }
    geo.computeVertexNormals();
    return trackGeo(geo);
  }

  function makeHullShape(scale = 1) {
    const s = new Shape();
    // Local XY in shape -> rotated onto XZ plane (X = width, Y -> Z length, +Y = pointed bow)
    s.moveTo(0, 0.24 * scale);
    s.bezierCurveTo(0.068 * scale, 0.17 * scale, 0.088 * scale, 0.05 * scale, 0.076 * scale, -0.10 * scale);
    s.bezierCurveTo(0.068 * scale, -0.17 * scale, 0.046 * scale, -0.21 * scale, 0, -0.215 * scale);
    s.bezierCurveTo(-0.046 * scale, -0.21 * scale, -0.068 * scale, -0.17 * scale, -0.076 * scale, -0.10 * scale);
    s.bezierCurveTo(-0.088 * scale, 0.05 * scale, -0.068 * scale, 0.17 * scale, 0, 0.24 * scale);
    return s;
  }

  const hullDarkMat = trackMat(new MeshStandardMaterial({ color: '#4a2d1b', roughness: 0.72, metalness: 0.05 }));
  const hullTrimMat = trackMat(new MeshStandardMaterial({ color: '#efe5d2', roughness: 0.68, metalness: 0.04 }));
  const deckWoodMat = trackMat(new MeshStandardMaterial({ color: '#9c7149', roughness: 0.80, metalness: 0.02 }));
  const cabinRoofMat = trackMat(new MeshStandardMaterial({ color: '#334d43', roughness: 0.65, metalness: 0.06 }));
  const sparMat = trackMat(new MeshStandardMaterial({ color: '#61412a', roughness: 0.76, metalness: 0.04 }));
  const sailClothMat = trackMat(new MeshStandardMaterial({ color: '#faf3e4', roughness: 0.74, metalness: 0.0, side: DoubleSide }));
  const sailAccentMat = trackMat(new MeshStandardMaterial({ color: '#f3e4c7', roughness: 0.76, metalness: 0.0, side: DoubleSide }));
  const portholeMat = trackMat(new MeshBasicMaterial({ color: '#f6cb6d' }));
  const riggingMat = trackMat(new LineBasicMaterial({ color: '#4f3f31', transparent: true, opacity: 0.52 }));
  const wakeTex = trackTex(makeWakeTexture());
  const wakeMat = trackMat(new MeshBasicMaterial({
    map: wakeTex,
    transparent: true,
    opacity: 0.56,
    side: DoubleSide,
    depthWrite: false,
  }));

  // Sculpted curved hull geometry (extruded vertically then oriented upright along +Z bow)
  const lowerHullGeo = trackGeo(new ExtrudeGeometry(makeHullShape(1.0), {
    depth: 0.052,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.014,
  }));
  lowerHullGeo.rotateX(Math.PI / 2);

  const trimBandGeo = trackGeo(new ExtrudeGeometry(makeHullShape(1.035), {
    depth: 0.013,
    bevelEnabled: false,
    steps: 1,
  }));
  trimBandGeo.rotateX(Math.PI / 2);

  const deckGeo = trackGeo(new ExtrudeGeometry(makeHullShape(0.88), {
    depth: 0.01,
    bevelEnabled: false,
    steps: 1,
  }));
  deckGeo.rotateX(Math.PI / 2);

  const mainMastGeo = trackGeo(new CylinderGeometry(0.0055, 0.009, 0.36, 8));
  const mizzenMastGeo = trackGeo(new CylinderGeometry(0.0045, 0.0075, 0.27, 8));
  const bowspritGeo = trackGeo(new CylinderGeometry(0.004, 0.007, 0.17, 6));
  const mainYardGeo = trackGeo(new CylinderGeometry(0.004, 0.004, 0.23, 6));
  const topYardGeo = trackGeo(new CylinderGeometry(0.0035, 0.0035, 0.16, 6));
  const mizzenYardGeo = trackGeo(new CylinderGeometry(0.0035, 0.0035, 0.15, 6));

  const mainSailGeo = makeBillowingSailGeo(0.21, 0.145, 0.048);
  const topSailGeo = makeBillowingSailGeo(0.145, 0.10, 0.036);
  const mizzenSailGeo = makeBillowingSailGeo(0.135, 0.125, 0.034);

  // Triangular jib foresail from bowsprit to mainmast
  const jibSailGeo = trackGeo(new BufferGeometry());
  jibSailGeo.setAttribute('position', new Float32BufferAttribute([
    0, 0.32, 0.055,
    0, 0.11, 0.36,
    0.018, 0.15, 0.155,
  ], 3));
  jibSailGeo.computeVertexNormals();

  // Subtle standing rigging stays
  const riggingGeo = trackGeo(new BufferGeometry());
  riggingGeo.setAttribute('position', new Float32BufferAttribute([
    0, 0.37, 0.04, 0, 0.11, 0.36,       // forestay to bowsprit
    0, 0.37, 0.04, 0, 0.30, -0.09,      // mainstay between masts
    0, 0.30, -0.09, 0, 0.11, -0.19,     // backstay to stern
    0, 0.33, 0.04, -0.068, 0.07, 0.02,  // port shroud
    0, 0.33, 0.04, 0.068, 0.07, 0.02,   // starboard shroud
  ], 3));

  const cabinBodyGeo = trackGeo(new BoxGeometry(0.095, 0.044, 0.115));
  const cabinRoofGeo = trackGeo(new BoxGeometry(0.106, 0.012, 0.128));
  const portholeGeo = trackGeo(new CircleGeometry(0.008, 8));
  const flagGeo = trackGeo(new PlaneGeometry(0.065, 0.024));
  const wakeGeo = trackGeo(new PlaneGeometry(0.36, 0.72));

  function buildVessel() {
    const vessel = new Group();
    vessel.rotation.order = 'YXZ';

    // Sculpted wooden hull + ivory gunwale trim + teak deck
    const hull = new Mesh(lowerHullGeo, hullDarkMat);
    hull.position.y = 0.064;
    hull.castShadow = true;

    const trim = new Mesh(trimBandGeo, hullTrimMat);
    trim.position.y = 0.068;

    const deck = new Mesh(deckGeo, deckWoodMat);
    deck.position.y = 0.072;

    // Raised stern quarterdeck cabin with forest-green roof & warm brass portholes
    const cabin = new Mesh(cabinBodyGeo, deckWoodMat);
    cabin.position.set(0, 0.094, -0.11);
    cabin.castShadow = true;
    const roof = new Mesh(cabinRoofGeo, cabinRoofMat);
    roof.position.set(0, 0.121, -0.11);

    for (const side of [-1, 1]) {
      for (const pz of [-0.08, -0.135]) {
        const port = new Mesh(portholeGeo, portholeMat);
        port.rotation.y = side * (Math.PI / 2);
        port.position.set(side * 0.0485, 0.096, pz);
        vessel.add(port);
      }
    }

    // Angled wooden bowsprit jutting gracefully past the prow
    const bowsprit = new Mesh(bowspritGeo, sparMat);
    bowsprit.rotation.x = Math.PI * 0.36;
    bowsprit.position.set(0, 0.095, 0.285);

    // Mainmast + twin yards + billowing main & topsail
    const mainMast = new Mesh(mainMastGeo, sparMat);
    mainMast.position.set(0, 0.24, 0.04);
    mainMast.castShadow = true;

    const mainYard = new Mesh(mainYardGeo, sparMat);
    mainYard.rotation.z = Math.PI / 2;
    mainYard.position.set(0, 0.23, 0.052);
    const mainSail = new Mesh(mainSailGeo, sailClothMat);
    mainSail.position.set(0, 0.165, 0.058);
    mainSail.rotation.y = 0.14;
    mainSail.castShadow = true;

    const topYard = new Mesh(topYardGeo, sparMat);
    topYard.rotation.z = Math.PI / 2;
    topYard.position.set(0, 0.34, 0.052);
    const topSail = new Mesh(topSailGeo, sailAccentMat);
    topSail.position.set(0, 0.292, 0.058);
    topSail.rotation.y = 0.14;
    topSail.castShadow = true;

    // Mizzenmast + billowing aft sail
    const mizzenMast = new Mesh(mizzenMastGeo, sparMat);
    mizzenMast.position.set(0, 0.20, -0.09);
    const mizzenYard = new Mesh(mizzenYardGeo, sparMat);
    mizzenYard.rotation.z = Math.PI / 2;
    mizzenYard.position.set(0, 0.275, -0.08);
    const mizzenSail = new Mesh(mizzenSailGeo, sailClothMat);
    mizzenSail.position.set(0, 0.212, -0.076);
    mizzenSail.rotation.y = 0.18;
    mizzenSail.castShadow = true;

    // Jib foresail + rigging stays + vermilion masthead pennant
    const jib = new Mesh(jibSailGeo, sailAccentMat);
    const rigging = new LineSegments(riggingGeo, riggingMat);
    const pennant = new Mesh(flagGeo, vermilionMat);
    pennant.position.set(0, 0.405, 0.012);
    pennant.rotation.y = Math.PI / 2;

    // Soft feathered V-foam wake trailing smoothly astern
    const wake = new Mesh(wakeGeo, wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.rotation.z = Math.PI;
    wake.position.set(0, 0.012, -0.54);

    vessel.add(
      hull, trim, deck, cabin, roof, bowsprit,
      mainMast, mainYard, mainSail, topYard, topSail,
      mizzenMast, mizzenYard, mizzenSail,
      jib, rigging, pennant, wake,
    );
    return { vessel, wake };
  }

  // Real open-sea routes carefully plotted outside landmasses
  const seaRoutes = [
    { // 1. Bay of Bengal / Indian Ocean
      speed: 0.015,
      points: [[84, 6], [89, 12], [93, 9], [89, 3], [83, 2]],
    },
    { // 2. South China Sea
      speed: 0.014,
      points: [[111, 8], [116, 15], [119, 11], [114, 4]],
    },
    { // 3. East China & Pacific off Japan
      speed: 0.013,
      points: [[133, 27], [142, 32], [145, 25], [137, 21]],
    },
    { // 4. Java / Banda Sea corridor
      speed: 0.016,
      points: [[112, -10.5], [122, -10.2], [126, -6.5], [118, -5.8]],
    },
    { // 5. Arabian Sea
      speed: 0.014,
      points: [[61, 15], [68, 17], [68, 9], [60, 10]],
    },
  ];

  const vessels = seaRoutes.map((route, i) => {
    const curve = new CatmullRomCurve3(
      route.points.map(([lon, lat]) => placeAtSea(lon, lat, -0.22)),
      true,
      'centripetal',
    );
    const { vessel, wake } = buildVessel();
    vessel.scale.setScalar(1.25);
    shipsGroup.add(vessel);
    return {
      curve,
      vessel,
      wake,
      phase: (i * 0.21) % 1,
      speed: route.speed,
      bobPhase: i * 1.4,
    };
  });
  root.add(shipsGroup);

  // =========================================================================
  // LAYER 3A: 3 GENTLE FLOCKS OF TINY IVORY SEA-BIRDS / CRANES (V-FORMATION)
  // =========================================================================
  const birdsGroup = new Group();
  birdsGroup.name = 'Coastal Bird Flocks';

  const birdMat = trackMat(new MeshBasicMaterial({ color: '#faf8f2', side: DoubleSide }));
  const wingGeo = trackGeo(new PlaneGeometry(0.11, 0.042));
  wingGeo.translate(0.055, 0, 0);

  const flockConfigs = [
    { center: [115, -3], rx: 2.4, rz: 1.7, y: 1.75, speed: 0.16, count: 4 },
    { center: [135, 31], rx: 2.1, rz: 1.6, y: 2.05, speed: 0.19, count: 4 },
    { center: [79, 8], rx: 2.2, rz: 1.5, y: 1.85, speed: 0.15, count: 3 },
  ];

  const birdFlocks = flockConfigs.map((cfg, fIdx) => {
    const [cx, cz] = project(cfg.center);
    const flockNode = new Group();
    const birds = [];
    for (let b = 0; b < cfg.count; b++) {
      const bird = new Group();
      const side = b === 0 ? 0 : (b % 2 === 1 ? -1 : 1);
      const rank = Math.ceil(b / 2);
      bird.position.set(side * rank * 0.22, (b % 2) * 0.04, -rank * 0.19);

      const leftWing = new Mesh(wingGeo, birdMat);
      leftWing.rotation.y = Math.PI;
      const rightWing = new Mesh(wingGeo, birdMat);
      bird.add(leftWing, rightWing);
      flockNode.add(bird);
      birds.push({ leftWing, rightWing, offset: b * 0.85 + fIdx });
    }
    birdsGroup.add(flockNode);
    return {
      node: flockNode,
      birds,
      cx,
      cz,
      rx: cfg.rx,
      rz: cfg.rz,
      y: cfg.y,
      speed: cfg.speed,
      angle: fIdx * 2.1,
    };
  });
  root.add(birdsGroup);

  // =========================================================================
  // LAYER 3B: 3 CAPPADOCIA & SILK ROAD HOT-AIR BALLOONS (MATTE HERITAGE TONES)
  // =========================================================================
  const balloonsGroup = new Group();
  balloonsGroup.name = 'Expedition Hot-Air Balloons';

  const basketMat = trackMat(new MeshStandardMaterial({ color: '#6b4c32', roughness: 0.88 }));
  const balloonColors = ['#c96342', '#d99e43', '#3b6d5b'];
  const balloonSpecs = [
    { lon: 34.8, lat: 38.6, lift: 1.45, color: balloonColors[0], phase: 0.0 },   // Cappadocia, Turkey
    { lon: 36.1, lat: 39.4, lift: 1.85, color: balloonColors[1], phase: 2.1 },   // Cappadocia pair
    { lon: 66.9, lat: 39.6, lift: 1.55, color: balloonColors[2], phase: 4.0 },   // Samarkand / Silk Road
  ];

  const envGeo = trackGeo(new SphereGeometry(0.145, 14, 12));
  const skirtGeo = trackGeo(new ConeGeometry(0.105, 0.135, 12));
  const basketGeo = trackGeo(new BoxGeometry(0.05, 0.044, 0.05));
  const ropeGeo = trackGeo(new CylinderGeometry(0.0038, 0.0038, 0.075, 4));
  const stripeGeo = trackGeo(new CylinderGeometry(0.147, 0.147, 0.034, 18, 1, true));

  const balloons = balloonSpecs.map((spec) => {
    const basePos = placeOnLand(spec.lon, spec.lat, spec.lift);
    const node = new Group();
    node.position.copy(basePos);

    const envMat = trackMat(new MeshStandardMaterial({ color: spec.color, roughness: 0.65, metalness: 0.04 }));
    const env = new Mesh(envGeo, envMat);
    env.scale.set(1, 1.12, 1);
    env.position.y = 0.20;
    env.castShadow = true;

    const skirt = new Mesh(skirtGeo, envMat);
    skirt.rotation.x = Math.PI;
    skirt.position.y = 0.082;

    const band = new Mesh(stripeGeo, snowMat);
    band.position.y = 0.20;

    const basket = new Mesh(basketGeo, basketMat);
    basket.position.y = -0.022;
    const rope = new Mesh(ropeGeo, charcoalMat);
    rope.position.y = 0.018;

    node.add(env, skirt, band, basket, rope);
    balloonsGroup.add(node);
    return { node, basePos, phase: spec.phase };
  });
  root.add(balloonsGroup);

  // =========================================================================
  // LAYER 3C: SUBTLE SUNLIT HIMALAYAN ATMOSPHERIC MOTES
  // =========================================================================
  const motesGroup = new Group();
  motesGroup.name = 'Himalayan Sunlit Motes';
  const moteTex = trackTex(makeSoftDotTexture(255, 245, 214));
  const [himX, himZ] = project([86.5, 28.4]);

  const motes = [];
  for (let i = 0; i < 32; i++) {
    const mat = trackMat(new SpriteMaterial({
      map: moteTex,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      toneMapped: false,
    }));
    const sprite = new Sprite(mat);
    const ox = ((i * 73) % 100 / 100 - 0.5) * 6.8;
    const oz = ((i * 41) % 100 / 100 - 0.5) * 3.4;
    const oy = 1.9 + ((i * 29) % 100 / 100) * 1.85;
    const size = 0.14 + (i % 4) * 0.04;
    sprite.position.set(himX + ox, oy, himZ + oz);
    sprite.scale.set(size, size, 1);
    motesGroup.add(sprite);
    motes.push({ sprite, mat, baseX: himX + ox, baseY: oy, baseZ: himZ + oz, phase: i * 0.77 });
  }
  root.add(motesGroup);

  // Reusable scratch vectors for zero-GC 60fps updates
  const tmpPos = new Vector3();
  const tmpTan = new Vector3();
  let elapsed = 0;
  let zoomDim = 1;

  function applyPositions() {
    // 1. Gliding traveler pips along brass air routes
    for (const tr of routeTravelers) {
      tr.curve.getPointAt(tr.phase, tmpPos);
      tr.node.position.copy(tmpPos);
    }

    // 2. Sailing vessels along sea lanes
    for (const v of vessels) {
      v.curve.getPointAt(v.phase, tmpPos);
      v.curve.getTangentAt(v.phase, tmpTan);
      v.vessel.position.set(
        tmpPos.x,
        tmpPos.y + Math.sin(elapsed * 2.1 + v.bobPhase) * 0.018,
        tmpPos.z,
      );
      const heading = Math.atan2(tmpTan.x, tmpTan.z);
      const roll = Math.sin(elapsed * 1.8 + v.bobPhase) * 0.06;
      const pitch = Math.cos(elapsed * 1.4 + v.bobPhase) * 0.025;
      v.vessel.rotation.set(pitch, heading, roll);
      const wakePulse = 0.90 + Math.sin(elapsed * 3.0 + v.bobPhase) * 0.10;
      v.wake.scale.set(wakePulse, wakePulse, 1);
    }

    // 3. Flocking birds circling gently with wing flap
    for (const flock of birdFlocks) {
      const a = flock.angle;
      const nx = flock.cx + Math.cos(a) * flock.rx;
      const nz = flock.cz + Math.sin(a) * flock.rz;
      const dx = -Math.sin(a) * flock.rx;
      const dz = Math.cos(a) * flock.rz;
      flock.node.position.set(nx, flock.y + Math.sin(a * 2) * 0.14, nz);
      flock.node.rotation.y = Math.atan2(dx, dz);
      for (const b of flock.birds) {
        const flap = Math.sin(elapsed * 6.8 + b.offset) * 0.48;
        b.leftWing.rotation.z = -flap;
        b.rightWing.rotation.z = flap;
      }
    }

    // 4. Hot-air balloons bobbing gently
    for (const b of balloons) {
      b.node.position.set(
        b.basePos.x + Math.cos(elapsed * 0.35 + b.phase) * 0.12,
        b.basePos.y + Math.sin(elapsed * 0.85 + b.phase) * 0.11,
        b.basePos.z + Math.sin(elapsed * 0.3 + b.phase) * 0.10,
      );
      b.node.rotation.y = elapsed * 0.14 + b.phase;
    }

    // 5. Himalayan golden motes drifting lazily
    for (const m of motes) {
      m.sprite.position.set(
        m.baseX + Math.sin(elapsed * 0.42 + m.phase) * 0.28,
        m.baseY + Math.cos(elapsed * 0.55 + m.phase) * 0.14,
        m.baseZ + Math.cos(elapsed * 0.36 + m.phase) * 0.22,
      );
      m.mat.opacity = (0.22 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 1.1 + m.phase))) * zoomDim;
    }

    // 6. Slow dignified rotation of compass degree bezel
    bezelGroup.rotation.y = elapsed * 0.03;
  }

  // Initial pose so frame 1 & reduced-motion look composed immediately
  applyPositions();

  return {
    group: root,
    update(dt) {
      elapsed += dt;
      for (const tr of routeTravelers) {
        tr.phase = (tr.phase + dt * tr.speed) % 1;
      }
      for (const v of vessels) {
        v.phase = (v.phase + dt * v.speed) % 1;
      }
      for (const flock of birdFlocks) {
        flock.angle = (flock.angle + dt * flock.speed) % (Math.PI * 2);
      }
      applyPositions();
    },
    setContext({ progress = 1, countryZoom = 0 }) {
      // Gently tone down routes & graticule when zoomed close into a single country
      const chartFade = (1 - countryZoom * 0.55) * (0.72 + MathUtils.smoothstep(progress, 0.35, 1) * 0.28);
      gridLineMat.opacity = 0.24 * chartFade;
      accentLineMat.opacity = 0.36 * chartFade;
      compassFillMat.opacity = 0.34 * chartFade;
      compassDarkMat.opacity = 0.28 * chartFade;
      routeMat.opacity = 0.48 * (1 - countryZoom * 0.65);
      pipMat.opacity = 0.92 * (1 - countryZoom * 0.55);
      pipHaloMat.opacity = 0.58 * (1 - countryZoom * 0.6);
      zoomDim = 1 - countryZoom * 0.35;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
