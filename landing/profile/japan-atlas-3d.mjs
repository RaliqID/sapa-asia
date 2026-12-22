// Three.js 3D Relief Map Engine for Japan (/profil/jepang)
// Renders the real Japanese archipelago from asia-admin0.geojson + Mapzen elevation data,
// sculpted 3D destination beacons, Golden Route Shinkansen arc with moving luminous train,
// heavy damped orbit/zoom, raycast clicking, and cinematic dive-in transitions.

import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  FogExp2,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  LineLoop,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Points,
  PointsMaterial,
  Raycaster,
  RingGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  ShapeUtils,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from '../vendor/three.module.js';

const GEO_URL = '/assets/geo/asia-admin0.geojson';
const ELEV_URL = '/landing/world-elevation.json';

// Projection centered cleanly on Honshu / Golden Route
const LON0 = 137.4;
const LAT0 = 36.1;
const SCALE_X = 0.62;
const SCALE_Z = 0.76;

function project([lon, lat]) {
  return [(lon - LON0) * SCALE_X, (LAT0 - lat) * SCALE_Z];
}

function createElevationSampler({ bounds: [west, south, east, north], width, height, elevation }) {
  const bytes = Uint8Array.from(atob(elevation), c => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const sample = (x, y) => view.getInt16((y * width + x) * 2, true);
  return (lon, lat) => {
    const x = MathUtils.clamp(((lon - west) / (east - west)) * (width - 1), 0, width - 1);
    const y = MathUtils.clamp(((north - lat) / (north - south)) * (height - 1), 0, height - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, width - 1), y1 = Math.min(y0 + 1, height - 1);
    return MathUtils.lerp(
      MathUtils.lerp(sample(x0, y0), sample(x1, y0), x - x0),
      MathUtils.lerp(sample(x0, y1), sample(x1, y1), x - x0),
      y - y0,
    );
  };
}

function polygonArea(ring) {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area * 0.5);
}

function simplifyRing(ring, minDist = 0.045) {
  const out = [];
  for (const pt of ring) {
    if (!out.length) {
      out.push(pt);
      continue;
    }
    const prev = out[out.length - 1];
    if (Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) >= minDist) {
      out.push(pt);
    }
  }
  if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < minDist * 0.5) {
    out.pop();
  }
  return out;
}

function heightAt(lon, lat, sampleElev) {
  const raw = Math.max(0, sampleElev(lon, lat));
  // Smooth subtle mountain relief without jagged single-vertex spikes
  const dAlps = Math.hypot((lon - 137.75) * 0.65, (lat - 36.25) * 0.78);
  const alpsBoost = Math.exp(-dAlps * dAlps * 1.9) * 0.14;
  return 0.15 + Math.pow(raw / 3400, 0.85) * 0.32 + alpsBoost;
}

function reliefColor(y) {
  // Warm Japanese twilight terrain ramp: slate -> cedar moss -> twilight ridge
  const cCoast = new Color('#293645');
  const cMid = new Color('#394b48');
  const cRidge = new Color('#625b74');

  if (y > 0.34) {
    const t = MathUtils.clamp((y - 0.34) / 0.24, 0, 1);
    return cMid.clone().lerp(cRidge, t);
  }
  const t = MathUtils.clamp((y - 0.15) / 0.19, 0, 1);
  return cCoast.clone().lerp(cMid, t);
}

function createFujiSculpture(worldPos) {
  const fuji = new Group();
  fuji.position.set(worldPos.x, worldPos.y - 0.02, worldPos.z);

  // Smooth volcanic base slope
  const baseCone = new Mesh(
    new ConeGeometry(0.28, 0.34, 32, 1),
    new MeshStandardMaterial({ color: 0x3b4057, roughness: 0.85, metalness: 0.06 }),
  );
  baseCone.position.y = 0.16;
  fuji.add(baseCone);

  // Crisp snow-capped summit sitting cleanly over the volcanic slope
  const snowCap = new Mesh(
    new ConeGeometry(0.125, 0.155, 32, 1),
    new MeshStandardMaterial({ color: 0xf1e9dd, roughness: 0.55, metalness: 0.04 }),
  );
  snowCap.position.y = 0.265;
  fuji.add(snowCap);

  return fuji;
}

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i];
    const [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function buildIslandMeshes(polygons, sampleElev) {
  const landGroup = new Group();
  const topPositions = [];
  const topColors = [];
  const topIndices = [];
  const cliffPositions = [];
  const cliffColors = [];
  const cliffIndices = [];
  const coastLines = [];

  // Sort by area and keep Japan's primary + notable islands (Honshu, Hokkaido, Kyushu, Shikoku, Okinawa, etc.)
  const ranked = polygons
    .map(coords => {
      const outer = coords[0];
      return { outer, area: polygonArea(outer) };
    })
    .filter(item => item.area > 0.008)
    .sort((a, b) => b.area - a.area)
    .slice(0, 26);

  const cCliffTop = new Color('#26303d');
  const cCliffBot = new Color('#0e121f');
  const unproject = (x, z) => [LON0 + x / SCALE_X, LAT0 - z / SCALE_Z];

  for (const { outer, area } of ranked) {
    const projected = simplifyRing(outer.map(project), area > 1 ? 0.045 : 0.032);
    if (projected.length < 3) continue;

    // Coastline highlight loop
    const coastPts = projected.map(([x, z]) => {
      const [lon, lat] = unproject(x, z);
      return new Vector3(x, heightAt(lon, lat, sampleElev) + 0.012, z);
    });
    coastLines.push(coastPts);

    // Subdivided interior terrain for large islands so mountains (Fuji, Alps, Hokkaido) rise smoothly
    const shapePts = projected.map(([x, z]) => new Vector2(x, z));
    const tris = ShapeUtils.triangulateShape(shapePts, []);

    const baseVertex = topPositions.length / 3;
    const islandPts = projected.slice();

    // If major island, generate an interior grid + refine triangles via barycentric subdivision
    if (area > 0.35) {
      const subdivEdge = (aIdx, bIdx, cIdx, depth) => {
        const ax = islandPts[aIdx][0], az = islandPts[aIdx][1];
        const bx = islandPts[bIdx][0], bz = islandPts[bIdx][1];
        const cx = islandPts[cIdx][0], cz = islandPts[cIdx][1];
        const maxLen = Math.max(
          Math.hypot(bx - ax, bz - az),
          Math.hypot(cx - bx, cz - bz),
          Math.hypot(ax - cx, az - cz),
        );
        if (depth <= 0 || maxLen < 0.32) {
          topIndices.push(baseVertex + aIdx, baseVertex + cIdx, baseVertex + bIdx);
          return;
        }
        const ab = islandPts.length;
        islandPts.push([(ax + bx) * 0.5, (az + bz) * 0.5]);
        const bc = islandPts.length;
        islandPts.push([(bx + cx) * 0.5, (bz + cz) * 0.5]);
        const ca = islandPts.length;
        islandPts.push([(cx + ax) * 0.5, (cz + az) * 0.5]);
        subdivEdge(aIdx, ab, ca, depth - 1);
        subdivEdge(ab, bIdx, bc, depth - 1);
        subdivEdge(ca, bc, cIdx, depth - 1);
        subdivEdge(ab, bc, ca, depth - 1);
      };
      for (const [a, b, c] of tris) {
        subdivEdge(a, b, c, 2);
      }
    } else {
      for (const [a, b, c] of tris) {
        topIndices.push(baseVertex + a, baseVertex + c, baseVertex + b);
      }
    }

    for (const [x, z] of islandPts) {
      const [lon, lat] = unproject(x, z);
      const y = heightAt(lon, lat, sampleElev);
      const col = reliefColor(y, lon, lat);
      topPositions.push(x, y, z);
      topColors.push(col.r, col.g, col.b);
    }

    // Extruded cliff skirt down into the twilight sea
    const skirtBase = cliffPositions.length / 3;
    const count = projected.length;
    for (let i = 0; i < count; i++) {
      const [x, z] = projected[i];
      const [lon, lat] = unproject(x, z);
      const y = heightAt(lon, lat, sampleElev);
      cliffPositions.push(x, y, z, x, -0.26, z);
      cliffColors.push(cCliffTop.r, cCliffTop.g, cCliffTop.b, cCliffBot.r, cCliffBot.g, cCliffBot.b);
    }
    for (let i = 0; i < count; i++) {
      const next = (i + 1) % count;
      const t0 = skirtBase + i * 2;
      const b0 = t0 + 1;
      const t1 = skirtBase + next * 2;
      const b1 = t1 + 1;
      cliffIndices.push(t0, b0, t1, t1, b0, b1);
    }
  }

  const topGeo = new BufferGeometry();
  topGeo.setAttribute('position', new Float32BufferAttribute(topPositions, 3));
  topGeo.setAttribute('color', new Float32BufferAttribute(topColors, 3));
  topGeo.setIndex(topIndices);
  topGeo.computeVertexNormals();

  const topMesh = new Mesh(
    topGeo,
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.08,
      flatShading: false,
      side: DoubleSide,
    }),
  );
  landGroup.add(topMesh);

  const cliffGeo = new BufferGeometry();
  cliffGeo.setAttribute('position', new Float32BufferAttribute(cliffPositions, 3));
  cliffGeo.setAttribute('color', new Float32BufferAttribute(cliffColors, 3));
  cliffGeo.setIndex(cliffIndices);
  cliffGeo.computeVertexNormals();

  const cliffMesh = new Mesh(
    cliffGeo,
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.05,
      side: DoubleSide,
    }),
  );
  landGroup.add(cliffMesh);

  const coastMat = new LineBasicMaterial({
    color: 0xd9ad62,
    transparent: true,
    opacity: 0.42,
  });
  for (const pts of coastLines) {
    const geo = new BufferGeometry().setFromPoints(pts);
    landGroup.add(new LineLoop(geo, coastMat));
  }

  return landGroup;
}

function createBeaconMesh(place, worldPos) {
  const group = new Group();
  group.position.copy(worldPos);
  group.userData.placeId = place.id;

  // Base glowing ring sitting on terrain
  const ringGeo = new RingGeometry(0.068, 0.098, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new MeshBasicMaterial({
    color: 0xe3b15b,
    transparent: true,
    opacity: 0.78,
    side: DoubleSide,
  });
  const ring = new Mesh(ringGeo, ringMat);
  ring.position.y = 0.025;
  group.add(ring);

  // Expanding pulse wave ring
  const pulseGeo = new RingGeometry(0.1, 0.125, 32);
  pulseGeo.rotateX(-Math.PI / 2);
  const pulseMat = new MeshBasicMaterial({
    color: 0xd94b38,
    transparent: true,
    opacity: 0.55,
    side: DoubleSide,
  });
  const pulse = new Mesh(pulseGeo, pulseMat);
  pulse.position.y = 0.03;
  group.add(pulse);

  // Slender golden pin stem
  const stemHeight = place.beaconType === 'peak' ? 0.5 : 0.34;
  const stem = new Mesh(
    new CylinderGeometry(0.008, 0.008, stemHeight, 8),
    new MeshStandardMaterial({ color: 0xe6bc73, roughness: 0.32, metalness: 0.7 }),
  );
  stem.position.y = stemHeight * 0.5 + 0.02;
  group.add(stem);

  // Sculpted vermilion lantern orb / jewel top
  const orbMat = new MeshStandardMaterial({
    color: 0xd94b38,
    emissive: 0xb63322,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.15,
  });
  const orb = new Mesh(new SphereGeometry(0.052, 18, 18), orbMat);
  orb.position.y = stemHeight + 0.04;
  group.add(orb);
  group.userData.baseOrbY = stemHeight + 0.04;

  // Invisible generous hit sphere so clicking pins feels effortless
  const hitMesh = new Mesh(
    new SphereGeometry(0.28, 12, 12),
    new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitMesh.position.y = stemHeight * 0.65;
  hitMesh.userData.placeId = place.id;
  group.add(hitMesh);

  return { group, ring, ringMat, pulse, pulseMat, orb, orbMat, hitMesh, baseOrbY: stemHeight + 0.04 };
}

function buildRouteSegments(placePositions) {
  const segments = [];
  for (let i = 0; i < placePositions.length - 1; i++) {
    const start = placePositions[i].clone();
    const end = placePositions[i + 1].clone();
    const mid = start.clone().lerp(end, 0.5);
    const dist = start.distanceTo(end);
    mid.y = Math.max(start.y, end.y) + Math.min(0.42, 0.14 + dist * 0.09);

    const curve = new CatmullRomCurve3([
      start.clone().add(new Vector3(0, 0.07, 0)),
      mid,
      end.clone().add(new Vector3(0, 0.07, 0)),
    ]);

    const tubeGeo = new TubeGeometry(curve, 44, 0.015, 8, false);
    const mat = new MeshBasicMaterial({
      color: 0xe4b560,
      transparent: true,
      opacity: 0.42,
    });
    const mesh = new Mesh(tubeGeo, mat);
    segments.push({ curve, mesh, mat, from: i, to: i + 1 });
  }
  return segments;
}

export async function createJapanAtlas3D({
  canvas,
  places,
  onSelectPlace,
  onDivePlace,
  onProjectLabels,
  reducedMotion = false,
}) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = new Color('#0c0f1c');
  scene.fog = new FogExp2('#101324', 0.044);

  const camera = new PerspectiveCamera(38, 1, 0.1, 90);

  // Calibrated twilight lighting: cool indigo zenith + warm amber sunset key + subtle crimson rim
  scene.add(new AmbientLight(0x8891bc, 0.72));
  scene.add(new HemisphereLight(0xa4b0e0, 0x221b2e, 1.05));

  const sunKey = new DirectionalLight(0xffbe88, 2.05);
  sunKey.position.set(-8, 11, 7);
  scene.add(sunKey);

  const rimLight = new DirectionalLight(0x7c9bff, 0.8);
  rimLight.position.set(10, 6, -9);
  scene.add(rimLight);

  const focusGlow = new PointLight(0xff8e5a, 1.4, 5.5, 1.6);
  focusGlow.position.set(0, 2, 0);
  scene.add(focusGlow);

  // Calm twilight sea plane + subtle latitude/longitude water lines
  const sea = new Mesh(
    new PlaneGeometry(70, 70),
    new MeshStandardMaterial({
      color: 0x0b0f1d,
      roughness: 0.88,
      metalness: 0.18,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.18;
  scene.add(sea);

  // Delicate concentric sea rings centered around Honshu (Japanese chart motif)
  const chartGroup = new Group();
  for (const radius of [3.2, 6.4, 9.8, 13.4]) {
    const rGeo = new RingGeometry(radius - 0.008, radius + 0.008, 96);
    rGeo.rotateX(-Math.PI / 2);
    const rMesh = new Mesh(
      rGeo,
      new MeshBasicMaterial({
        color: 0xc99c58,
        transparent: true,
        opacity: 0.11,
        side: DoubleSide,
      }),
    );
    rMesh.position.y = -0.165;
    chartGroup.add(rMesh);
  }
  scene.add(chartGroup);

  // Subtle floating dusk petals / golden embers above archipelago
  const petalCount = reducedMotion ? 24 : 95;
  const petalPositions = new Float32Array(petalCount * 3);
  const petalSpeeds = new Float32Array(petalCount);
  for (let i = 0; i < petalCount; i++) {
    petalPositions[i * 3] = (Math.random() - 0.5) * 18;
    petalPositions[i * 3 + 1] = 0.5 + Math.random() * 4.5;
    petalPositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    petalSpeeds[i] = 0.15 + Math.random() * 0.25;
  }
  const petalGeo = new BufferGeometry();
  petalGeo.setAttribute('position', new Float32BufferAttribute(petalPositions, 3));
  const petalPoints = new Points(
    petalGeo,
    new PointsMaterial({
      color: 0xf4c7a4,
      size: 0.065,
      transparent: true,
      opacity: 0.58,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(petalPoints);

  // Fetch GeoJSON + Elevation in parallel
  const [geoResp, elevResp] = await Promise.all([fetch(GEO_URL), fetch(ELEV_URL)]);
  if (!geoResp.ok || !elevResp.ok) {
    throw new Error('Gagal memuat data peta 3D Jepang.');
  }
  const [geoData, elevData] = await Promise.all([geoResp.json(), elevResp.json()]);
  const jpnFeature = geoData.features.find(f => f.properties?.id === 'JPN');
  if (!jpnFeature) throw new Error('Geometri Jepang tidak ditemukan.');

  const sampleElev = createElevationSampler(elevData);
  const polygons = jpnFeature.geometry.type === 'Polygon'
    ? [jpnFeature.geometry.coordinates]
    : jpnFeature.geometry.coordinates;

  const archipelago = buildIslandMeshes(polygons, sampleElev);
  scene.add(archipelago);

  // Place beacons on true geographic coordinates
  const placePositions = places.map(place => {
    const [x, z] = project(place.coords);
    const y = heightAt(place.coords[0], place.coords[1], sampleElev);
    return new Vector3(x, y, z);
  });

  const beacons = places.map((place, idx) => {
    const b = createBeaconMesh(place, placePositions[idx]);
    scene.add(b.group);
    if (place.beaconType === 'peak') {
      scene.add(createFujiSculpture(placePositions[idx]));
    }
    return b;
  });

  const hitMeshes = beacons.map(b => b.hitMesh);

  // Golden Route Shinkansen arcs
  const routeSegments = buildRouteSegments(placePositions);
  for (const seg of routeSegments) scene.add(seg.mesh);

  // Luminous Shinkansen pulse travelling between active stops
  const trainGroup = new Group();
  const trainHead = new Mesh(
    new SphereGeometry(0.075, 16, 16),
    new MeshBasicMaterial({ color: 0xfff0cc }),
  );
  const trainHalo = new Mesh(
    new SphereGeometry(0.16, 16, 16),
    new MeshBasicMaterial({
      color: 0xf0aa4f,
      transparent: true,
      opacity: 0.42,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  trainGroup.add(trainHead, trainHalo);
  trainGroup.visible = false;
  scene.add(trainGroup);

  // Camera state (heavy damped spherical orbit around active target)
  const overviewTarget = new Vector3(-0.4, 0.25, 0.35);
  const targetLook = overviewTarget.clone();
  const currentLook = overviewTarget.clone();

  let targetYaw = 0.24;
  let currentYaw = 0.24;
  let targetPitch = 0.72;
  let currentPitch = 0.72;
  let targetDist = 8.4;
  let currentDist = 11.4; // smooth opening glide-in!

  let activeIndex = 0;
  let hoveredPlaceId = null;
  let visitedSet = new Set();
  let isDiving = false;
  let isOverview = false;

  // Train travel animation state
  let travelAnim = null;

  function focusPlace(index, { animateTrain = true, immediate = false } = {}) {
    const prevIndex = activeIndex;
    activeIndex = MathUtils.clamp(index, 0, places.length - 1);
    isOverview = false;
    isDiving = false;

    const dest = placePositions[activeIndex];
    targetLook.copy(dest).add(new Vector3(0, 0.14, 0));
    targetDist = 5.65;
    targetPitch = 0.68;
    // Slight varied viewing angle per place so each city feels fresh while keeping archipelago visible
    const yawAngles = [0.28, 0.12, -0.14, 0.22, -0.26];
    targetYaw = yawAngles[activeIndex % yawAngles.length];

    if (immediate) {
      currentLook.copy(targetLook);
      currentDist = targetDist;
      currentPitch = targetPitch;
      currentYaw = targetYaw;
    }

    if (animateTrain && prevIndex !== activeIndex && !reducedMotion) {
      // Build chained curve segments from prevIndex to activeIndex
      const step = activeIndex > prevIndex ? 1 : -1;
      const segs = [];
      for (let i = prevIndex; i !== activeIndex; i += step) {
        const segIdx = step > 0 ? i : i - 1;
        segs.push({ curve: routeSegments[segIdx].curve, reverse: step < 0 });
      }
      travelAnim = {
        segs,
        progress: 0,
        duration: Math.min(1.55, 0.65 + segs.length * 0.28),
      };
      trainGroup.visible = true;
    }
  }

  function resetOverview() {
    isOverview = true;
    isDiving = false;
    targetLook.copy(overviewTarget);
    targetDist = 9.2;
    targetPitch = 0.78;
    targetYaw = 0.22;
  }

  function startDiveIn(index) {
    activeIndex = MathUtils.clamp(index, 0, places.length - 1);
    isDiving = true;
    isOverview = false;
    const dest = placePositions[activeIndex];
    targetLook.copy(dest).add(new Vector3(0, 0.35, 0));
    targetDist = 1.12;
    targetPitch = 0.34;
  }

  function exitDive() {
    isDiving = false;
    focusPlace(activeIndex, { animateTrain: false });
  }

  function setVisited(ids) {
    visitedSet = new Set(ids);
    for (const seg of routeSegments) {
      const fromVisited = visitedSet.has(places[seg.from].id);
      const toVisited = visitedSet.has(places[seg.to].id);
      if (fromVisited && toVisited) {
        seg.mat.color.setHex(0xf3c66c);
        seg.mat.opacity = 0.92;
      } else if (fromVisited || toVisited) {
        seg.mat.color.setHex(0xe4b560);
        seg.mat.opacity = 0.62;
      } else {
        seg.mat.color.setHex(0xd6a75a);
        seg.mat.opacity = 0.3;
      }
    }
  }

  // Smooth heavy orbit pointer controls + click raycasting
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  let dragging = false;
  let dragMoved = 0;
  let lastX = 0;
  let lastY = 0;

  function updatePointer(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || isDiving) return;
    dragging = true;
    dragMoved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', e => {
    updatePointer(e);
    if (dragging) {
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMoved += Math.hypot(dx, dy);
      targetYaw -= dx * 0.0046;
      targetPitch = MathUtils.clamp(targetPitch - dy * 0.0038, 0.28, 1.32);
      canvas.style.cursor = 'grabbing';
      return;
    }

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(hitMeshes, false);
    const nextHover = hits.length ? hits[0].object.userData.placeId : null;
    hoveredPlaceId = nextHover;
    canvas.style.cursor = nextHover ? 'pointer' : 'grab';
  });

  canvas.addEventListener('pointerup', e => {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    canvas.style.cursor = hoveredPlaceId ? 'pointer' : 'grab';

    if (dragMoved < 7 && !isDiving) {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length) {
        const clickedId = hits[0].object.userData.placeId;
        const idx = places.findIndex(p => p.id === clickedId);
        if (idx >= 0) {
          if (idx === activeIndex && !isOverview) {
            onDivePlace?.(idx);
          } else {
            onSelectPlace?.(idx);
          }
        }
      }
    }
  });

  canvas.addEventListener('wheel', e => {
    if (isDiving) return;
    e.preventDefault();
    targetDist = MathUtils.clamp(targetDist + e.deltaY * 0.0045, 2.25, 13.2);
  }, { passive: false });

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Focus initial place smoothly
  focusPlace(0, { animateTrain: false, immediate: false });

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  const projVec = new Vector3();

  function tick(now) {
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.005, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    // Smooth heavy damping
    const damp = isDiving ? 1 - Math.exp(-dt * 5.8) : 1 - Math.exp(-dt * 3.8);
    currentLook.lerp(targetLook, damp);
    currentYaw = MathUtils.lerp(currentYaw, targetYaw, damp);
    currentPitch = MathUtils.lerp(currentPitch, targetPitch, damp);
    currentDist = MathUtils.lerp(currentDist, targetDist, damp);

    // Subtle organic breathing when idle
    const breatheYaw = reducedMotion || dragging ? 0 : Math.sin(elapsed * 0.28) * 0.015;
    const yaw = currentYaw + breatheYaw;

    const camX = currentLook.x + Math.sin(yaw) * Math.cos(currentPitch) * currentDist;
    const camY = currentLook.y + Math.sin(currentPitch) * currentDist;
    const camZ = currentLook.z + Math.cos(yaw) * Math.cos(currentPitch) * currentDist;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(currentLook);

    // Move warm point light smoothly with active destination
    focusGlow.position.lerp(
      placePositions[activeIndex].clone().add(new Vector3(0, 1.25, 0)),
      1 - Math.exp(-dt * 4),
    );

    // Animate Shinkansen luminous pulse along route curve
    if (travelAnim) {
      travelAnim.progress += dt / travelAnim.duration;
      if (travelAnim.progress >= 1) {
        travelAnim = null;
        trainGroup.visible = false;
      } else {
        const eased = travelAnim.progress < 0.5
          ? 2 * travelAnim.progress * travelAnim.progress
          : 1 - Math.pow(-2 * travelAnim.progress + 2, 2) / 2;
        const totalSegs = travelAnim.segs.length;
        const scaled = eased * totalSegs;
        const segIdx = Math.min(totalSegs - 1, Math.floor(scaled));
        const localT = scaled - segIdx;
        const { curve, reverse } = travelAnim.segs[segIdx];
        const pt = curve.getPoint(reverse ? 1 - localT : localT);
        trainGroup.position.copy(pt);
        const pulseScale = 0.85 + Math.sin(elapsed * 18) * 0.2;
        trainHalo.scale.setScalar(pulseScale);
      }
    }

    // Animate beacons (active lift, hover scale, stamp gold glow, pulse ring)
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const place = places[i];
      const isActive = i === activeIndex && !isOverview;
      const isHover = hoveredPlaceId === place.id;
      const isStamped = visitedSet.has(place.id);

      const targetOrbY = isActive ? b.baseOrbY + 0.06 + Math.sin(elapsed * 2.8) * 0.025 : (isHover ? b.baseOrbY + 0.04 : b.baseOrbY);
      b.orb.position.y = MathUtils.lerp(b.orb.position.y, targetOrbY, 0.14);

      const targetScale = isActive ? 1.25 : (isHover ? 1.15 : 0.92);
      b.orb.scale.setScalar(MathUtils.lerp(b.orb.scale.x, targetScale, 0.14));

      b.orbMat.color.setHex(isStamped ? 0xf0be62 : (isActive ? 0xe8503c : 0xc84333));
      b.orbMat.emissive.setHex(isStamped ? 0xc78926 : (isActive ? 0xc83824 : 0x7a2117));
      b.orbMat.emissiveIntensity = isActive ? 1.2 : (isStamped ? 0.9 : 0.55);

      const wave = (elapsed * (isActive ? 0.85 : 0.45) + i * 0.21) % 1;
      b.pulse.scale.setScalar(0.8 + wave * (isActive ? 2.2 : 1.35));
      b.pulseMat.opacity = (1 - wave) * (isActive ? 0.62 : 0.28);
      b.pulseMat.color.setHex(isStamped ? 0xf0be62 : 0xe05542);
    }

    // Drift dusk petals gently
    if (!reducedMotion) {
      const arr = petalGeo.attributes.position.array;
      for (let i = 0; i < petalCount; i++) {
        arr[i * 3] += Math.sin(elapsed * 0.4 + i) * 0.0025;
        arr[i * 3 + 1] -= petalSpeeds[i] * dt * 0.42;
        if (arr[i * 3 + 1] < 0.15) arr[i * 3 + 1] = 4.6;
      }
      petalGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);

    // Project 3D pin screen coordinates for crisp HTML pin labels
    if (onProjectLabels) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const projected = placePositions.map((pos, i) => {
        const yOff = places[i].beaconType === 'peak' ? 0.68 : 0.52;
        projVec.copy(pos).add(new Vector3(0, yOff, 0));
        projVec.project(camera);
        return {
          id: places[i].id,
          x: (projVec.x * 0.5 + 0.5) * w,
          y: (-projVec.y * 0.5 + 0.5) * h,
          visible: projVec.z < 1 && projVec.x > -1.08 && projVec.x < 1.08 && projVec.y > -1.08 && projVec.y < 1.08,
        };
      });
      onProjectLabels(projected);
    }
  }

  rafId = requestAnimationFrame(tick);

  return {
    focusPlace,
    resetOverview,
    startDiveIn,
    exitDive,
    setVisited,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      renderer.dispose();
    },
  };
}
