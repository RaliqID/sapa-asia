import {
  ACESFilmicToneMapping, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera,
  Raycaster, RingGeometry, Scene, ShapeUtils, SphereGeometry, SRGBColorSpace, Texture,
  Vector2, Vector3, WebGLRenderer,
} from './vendor/three.module.js';
import { coastSignature, terrainCaps } from './vendor/asia-relief-cap.mjs';
import { createCloudBank, createExpeditionPlane, createPropellerAudio } from './world-atmosphere.mjs';
import { createSoftCloudBank } from './world-clouds-soft.mjs';
import { createLivingEcosystem } from './world-ecosystem.mjs';
import {
  applyAsiaRealismTerrainShader, applyCoastalPlinthShader, buildAsiaSkyEnvironment,
  createSculptedHeightSampler, subdivideAndSculptLandGeometry,
} from './world-terrain-realism.mjs';
import { createHolidaySanta3D } from './holiday-santa-3d.mjs';
import { createHolidaySnow3D } from './holiday-snow-3d.mjs';
import { createCelestialSystem3D } from './world-celestial-3d.mjs';
import { countrySilhouette, createCountryIndex, createSurfaceSampler, unwrapLongitude } from './world-country-geometry.mjs';

const countriesUrl = new URL('../assets/geo/asia-admin0.geojson', import.meta.url);
const shorelineUrl = new URL('./world-elevation.json', import.meta.url);
const surfaceUrl = new URL('./media/asia-natural-earth.webp', import.meta.url);
const sectionLevels = [0, 0.16, 1];
const panoramaPlaneEnd = 0.46;

function longitudeScale(latitude) {
  return 0.189 * (0.59 + 0.41 * Math.cos(MathUtils.degToRad(latitude)));
}

function project([longitude, latitude]) {
  return [(longitude - 103) * longitudeScale(latitude), (35 - latitude) * 0.218];
}

function unproject(x, z) {
  const latitude = 35 - z / 0.218;
  return [103 + x / longitudeScale(latitude), latitude];
}

function sourceElevation({ bounds: [west, south, east, north], width, height, elevation }) {
  const bytes = Uint8Array.from(atob(elevation), character => character.charCodeAt(0));
  if (bytes.length !== width * height * 2) throw new Error('Ukuran raster elevasi Asia tidak cocok.');
  const values = new DataView(bytes.buffer);
  const sample = (x, y) => values.getInt16((y * width + x) * 2, true);
  return (longitude, latitude) => {
    const x = MathUtils.clamp((longitude - west) / (east - west) * (width - 1), 0, width - 1);
    const y = MathUtils.clamp((north - latitude) / (north - south) * (height - 1), 0, height - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const x1 = Math.min(x0 + 1, width - 1), y1 = Math.min(y0 + 1, height - 1);
    return MathUtils.lerp(
      MathUtils.lerp(sample(x0, y0), sample(x1, y0), x - x0),
      MathUtils.lerp(sample(x0, y1), sample(x1, y1), x - x0), y - y0,
    );
  };
}

function shapeBounds(points) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const [x, z] of points) {
    west = Math.min(west, x);
    south = Math.min(south, z);
    east = Math.max(east, x);
    north = Math.max(north, z);
  }
  return [west, south, east, north];
}

function ringInModel(ring) {
  const points = ring.map(project);
  if (points.length > 1 && points[0].every((value, i) => value === points.at(-1)[i])) points.pop();
  const clean = points.filter((point, i) => !i || point.some((value, j) => value !== points[i - 1][j]));
  return clean.flatMap(([x, z], i) => {
    const [endX, endZ] = clean[(i + 1) % clean.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(endX - x, endZ - z) / 0.66));
    return Array.from({ length: steps }, (_, j) => [x + (endX - x) * j / steps, z + (endZ - z) * j / steps]);
  });
}

function pointCross(a, b, c) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function triangle(a, b, c, points, upward) {
  const cross = pointCross(points[a], points[b], points[c]);
  if (Math.abs(cross) <= 1e-9) return null;
  return (cross < 0) === upward ? [a, b, c] : [a, c, b];
}

function geometryBuffers() {
  return { positions: [], uvs: [], uv1s: [], colors: [], indices: [] };
}

function bufferGeometry({ positions, uvs, uv1s, colors, indices }) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  if (uv1s.length) geometry.setAttribute('uv1', new Float32BufferAttribute(uv1s, 2));
  if (colors.length) geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function triangulation(rings) {
  const [outer, ...holes] = rings.map(ring => ring.map(point => new Vector2(...point)));
  return ShapeUtils.triangulateShape(outer, holes);
}

function capView(encoded) {
  const data = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
  return new DataView(data.buffer);
}

function appendLand(output, rings, [encodedInfill, encodedFaces], modelHeight, elevation, elevationBounds) {
  const [west, south, east, north] = elevationBounds;
  const points = rings.flat(1);
  const infill = capView(encodedInfill);
  for (let offset = 0; offset < infill.byteLength; offset += 8) {
    points.push([infill.getFloat32(offset, true), infill.getFloat32(offset + 4, true)]);
  }
  const start = output.positions.length / 3;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    const [longitude, latitude] = unproject(x, z);
    output.positions.push(x, modelHeight(longitude, latitude), z);
    output.uvs.push(
      MathUtils.clamp((longitude - west) / (east - west), 0, 1),
      MathUtils.clamp((north - latitude) / (north - south), 0, 1),
    );
    output.uv1s.push(longitude, latitude);
  }
  const faces = capView(encodedFaces);
  for (let offset = 0; offset < faces.byteLength; offset += 2) {
    const index = faces.getUint16(offset, true);
    if (index >= points.length) throw new Error('Indeks permukaan Asia tidak cocok.');
    output.indices.push(start + index);
  }
}

function cliffColumn(rings, ringIndex, index, depth, modelHeight) {
  const ring = rings[ringIndex];
  const [x, z] = ring[index];
  const [longitude, latitude] = unproject(x, z);
  const coastY = modelHeight(longitude, latitude);
  const footing = -depth;
  return sectionLevels.map(t => {
    const y = MathUtils.lerp(coastY, footing, t);
    return [x, y, z];
  });
}

function cliffColor(t) {
  const r = MathUtils.lerp(0.56, 0.22, t);
  const g = MathUtils.lerp(0.59, 0.29, t);
  const b = MathUtils.lerp(0.52, 0.25, t);
  return [r, g, b];
}

function appendCliff(output, rings, depth, modelHeight) {
  const floor = [];
  for (const [ringIndex, ring] of rings.entries()) {
    const area = ring.reduce((sum, [x, z], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length];
      return sum + x * bz - bx * z;
    }, 0);
    const columns = ring.map((_, i) => cliffColumn(rings, ringIndex, i, depth, modelHeight));
    floor.push(columns.map(column => column.at(-1)));
    const start = output.positions.length / 3;
    let perimeter = 0;
    for (let i = 0; i <= ring.length; i++) {
      const column = columns[i % ring.length];
      for (let row = 0; row < column.length; row++) {
        const [x, y, z] = column[row];
        output.positions.push(x, y, z);
        output.uvs.push(perimeter * 0.5, sectionLevels[row]);
        output.colors.push(...cliffColor(sectionLevels[row]));
      }
      if (i < ring.length) {
        const [x, z] = ring[i], [nx, nz] = ring[(i + 1) % ring.length];
        perimeter += Math.hypot(nx - x, nz - z);
      }
    }
    for (let i = 0; i < ring.length; i++) {
      for (let row = 0; row < sectionLevels.length - 1; row++) {
        const a = start + i * sectionLevels.length + row;
        const b = a + sectionLevels.length;
        const face = [a, a + 1, b, b, a + 1, b + 1];
        output.indices.push(...(area < 0 ? face : face.reverse()));
      }
    }
  }

  const points = rings.flat(1);
  const start = output.positions.length / 3;
  for (const [x, y, z] of floor.flat(1)) {
    output.positions.push(x, y, z);
    output.uvs.push(x * 0.4, z * 0.4);
    output.colors.push(0.16, 0.24, 0.21);
  }
  for (const face of triangulation(rings)) {
    const indices = triangle(...face, points, false);
    if (indices) output.indices.push(...indices.map(index => start + index));
  }
}

function terrainGeometry(islands, modelHeight, elevation, elevationBounds) {
  const land = geometryBuffers();
  const rock = geometryBuffers();
  const ringsList = islands
    .map(({ rings }) => rings.map(ringInModel).filter(ring => ring.length >= 3));
  if (ringsList.length !== terrainCaps.length || ringsList.some(rings => !rings.length)) {
    throw new Error('Garis pantai dan permukaan Asia tidak cocok.');
  }
  for (const [islandIndex, rings] of ringsList.entries()) {
    const depth = 0.02;
    appendLand(land, rings, terrainCaps[islandIndex], modelHeight, elevation, elevationBounds);
    appendCliff(rock, rings, depth, modelHeight);
  }
  const baseLand = bufferGeometry(land);
  const pickLand = new BufferGeometry();
  pickLand.setAttribute('position', new Float32BufferAttribute(new Float32Array(baseLand.getAttribute('position').array), 3));
  pickLand.setIndex(new BufferAttribute(baseLand.index.array.slice(), 1));
  pickLand.boundingSphere = baseLand.boundingSphere.clone();
  return {
    land: subdivideAndSculptLandGeometry(baseLand, {
      modelHeight, elevationBounds, passes: 2,
    }),
    pickLand,
    rock: bufferGeometry(rock),
    bounds: shapeBounds(ringsList.flat(2)),
  };
}

function cloneCachedTerrain(cached) {
  const land = new BufferGeometry();
  land.setAttribute('position', new Float32BufferAttribute(cached.landPos, 3));
  land.setAttribute('uv', new Float32BufferAttribute(cached.landUv, 2));
  land.setAttribute('normal', new Float32BufferAttribute(cached.landNorm, 3));
  land.setIndex(new BufferAttribute(cached.landIdx, 1));
  land.boundingSphere = cached.landSphere.clone();

  const pickLand = new BufferGeometry();
  pickLand.setAttribute('position', new Float32BufferAttribute(cached.pickPos, 3));
  pickLand.setIndex(new BufferAttribute(cached.pickIdx, 1));
  pickLand.boundingSphere = cached.pickSphere.clone();

  const rock = new BufferGeometry();
  rock.setAttribute('position', new Float32BufferAttribute(cached.rockPos, 3));
  rock.setAttribute('uv', new Float32BufferAttribute(cached.rockUv, 2));
  rock.setAttribute('color', new Float32BufferAttribute(cached.rockCol, 3));
  rock.setAttribute('normal', new Float32BufferAttribute(cached.rockNorm, 3));
  rock.setIndex(new BufferAttribute(cached.rockIdx, 1));
  rock.boundingSphere = cached.rockSphere.clone();

  return { land, pickLand, rock, bounds: cached.bounds };
}

function simplifyProjectedRing(points, minChord) {
  if (!minChord || points.length <= 4) return points;
  const kept = [points[0]];
  let lastX = points[0][0], lastZ = points[0][1];
  const minSq = minChord * minChord;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, z] = points[i];
    const dx = x - lastX, dz = z - lastZ;
    if (dx * dx + dz * dz >= minSq) {
      kept.push(points[i]);
      lastX = x; lastZ = z;
    }
  }
  kept.push(points[points.length - 1]);
  return kept.length >= 3 ? kept : points;
}

function drapedCountryOutline(rings, sampleSurface, lift = 0.032, stepSize = 0.072, minChord = 0) {
  const segments = [];
  for (const ring of rings) {
    const points = simplifyProjectedRing(ring.map(project), minChord);
    let previous = null;
    for (let index = 1; index < points.length; index++) {
      const [x, z] = points[index - 1], [endX, endZ] = points[index];
      const steps = Math.max(1, Math.ceil(Math.hypot(endX - x, endZ - z) / stepSize));
      for (let step = index === 1 ? 0 : 1; step <= steps; step++) {
        const px = MathUtils.lerp(x, endX, step / steps);
        const pz = MathUtils.lerp(z, endZ, step / steps);
        // Country coastlines are more detailed than the visual terrain mask.
        const y = sampleSurface(px, pz)
          ?? sampleSurface(px - 0.023, pz) ?? sampleSurface(px + 0.023, pz)
          ?? sampleSurface(px, pz - 0.023) ?? sampleSurface(px, pz + 0.023);
        const point = y === null ? null : [px, y + lift, pz];
        if (previous && point) segments.push(...previous, ...point);
        previous = point;
      }
    }
  }
  const outline = new BufferGeometry();
  outline.setAttribute('position', new Float32BufferAttribute(segments, 3));
  return outline;
}

function buildAllCountryBorders(geojson, sampleSurface) {
  const allRings = [];
  for (const feature of geojson.features ?? []) {
    const { type, coordinates } = feature.geometry ?? {};
    const polygons = type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : [];
    for (const polygon of polygons) {
      if (polygon[0]?.length > 3) allRings.push(polygon[0]);
    }
  }
  return drapedCountryOutline(allRings, sampleSurface, 0.018, 0.36, 0.075);
}

async function readTerrain() {
  const response = await fetch(shorelineUrl);
  if (!response.ok) throw new Error('Data elevasi Asia tidak dapat dimuat.');
  const data = await response.json();
  if (!Array.isArray(data.islands) || !Array.isArray(data.bounds) || data.bounds.length !== 4
    || !Number.isInteger(data.width) || data.width < 2 || !Number.isInteger(data.height) || data.height < 2) {
    throw new Error('Format data elevasi Asia tidak valid.');
  }
  const outline = JSON.stringify(data.islands);
  let signature = 2166136261;
  for (let i = 0; i < outline.length; i++) {
    signature = Math.imul(signature ^ outline.charCodeAt(i), 16777619);
  }
  if ((signature >>> 0) !== coastSignature) throw new Error('Garis pantai dan permukaan Asia tidak cocok.');
  return data;
}

function cameraStops(bounds) {
  const [west, south, east, north] = bounds;
  const centerX = (west + east) / 2, centerZ = (south + north) / 2;
  const [indiaX, indiaZ] = project([81.1, 16.3]);
  const [ridgeX, ridgeZ] = project([87.8, 28.6]);
  return [
    { at: 0, eye: [centerX + 6.3, 19.8, centerZ + 28.2], focus: [centerX - 0.7, -0.5, centerZ + 0.1] },
    { at: 0.32, eye: [indiaX + 4, 5.3, indiaZ + 12.4], focus: [indiaX + 0.6, 0.5, indiaZ - 1.1] },
    { at: 0.65, eye: [indiaX + 2.1, 3.6, indiaZ + 5.4], focus: [ridgeX + 0.3, 1.05, ridgeZ] },
    { at: 1, eye: [centerX, 33, centerZ + 25], focus: [centerX, -0.5, centerZ] },
  ];
}

export function projectAsiaCoords(longitude, latitude) {
  return project([longitude, latitude]);
}

let sharedTerrainPromise = null;
let sharedSurfaceImgPromise = null;

function loadSharedAsiaSurfaceImage() {
  if (!sharedSurfaceImgPromise) {
    sharedSurfaceImgPromise = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => {
        sharedSurfaceImgPromise = null;
        reject(new Error('Peta permukaan Asia tidak dapat dimuat.'));
      };
      img.src = surfaceUrl.href;
    }).then(async img => {
      try { await img.decode(); } catch { /* Safari/older fallback */ }
      return img;
    });
  }
  return sharedSurfaceImgPromise;
}

export async function loadSharedAsiaSurfaceTexture() {
  const img = await loadSharedAsiaSurfaceImage();
  const texture = new Texture(img);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

export function getSharedAsiaTerrainData() {
  if (!sharedTerrainPromise) {
    sharedTerrainPromise = readTerrain().then(data => {
      const elevation = sourceElevation(data);
      const modelHeight = createSculptedHeightSampler(elevation);
      let cachedTerrain = null;
      let cachedSampler = null;
      const ensureCached = () => {
        if (!cachedTerrain) {
          const built = terrainGeometry(data.islands, modelHeight, elevation, data.bounds);
          cachedTerrain = {
            landPos: built.land.getAttribute('position').array,
            landUv: built.land.getAttribute('uv').array,
            landNorm: built.land.getAttribute('normal').array,
            landIdx: built.land.index.array,
            landSphere: built.land.boundingSphere.clone(),
            pickPos: built.pickLand.getAttribute('position').array,
            pickIdx: built.pickLand.index.array,
            pickSphere: built.pickLand.boundingSphere.clone(),
            rockPos: built.rock.getAttribute('position').array,
            rockUv: built.rock.getAttribute('uv').array,
            rockCol: built.rock.getAttribute('color').array,
            rockNorm: built.rock.getAttribute('normal').array,
            rockIdx: built.rock.index.array,
            rockSphere: built.rock.boundingSphere.clone(),
            bounds: built.bounds,
          };
          // Build spatial height sampler on 7,122-tri base mesh (16x faster boot & lookup, exact sculpted modelHeight!).
          cachedSampler = createSurfaceSampler(
            built.pickLand.getAttribute('position'),
            built.pickLand.index,
            (x, z) => {
              const [lon, lat] = unproject(x, z);
              return modelHeight(lon, lat);
            },
          );
          built.land.dispose();
          built.pickLand.dispose();
          built.rock.dispose();
        }
        return cachedTerrain;
      };
      return {
        data,
        elevation,
        modelHeight,
        surfaceHref: surfaceUrl.href,
        buildTerrain: () => cloneCachedTerrain(ensureCached()),
        getSampleSurface: () => { ensureCached(); return cachedSampler; },
      };
    });
  }
  return sharedTerrainPromise;
}

function buildWorldOverlaysAndPins(scene) {
  const allBordersMaterial = new LineBasicMaterial({ color: '#17342b', transparent: true, opacity: 0.40, fog: false, depthWrite: false });
  const allBorders = new LineSegments(new BufferGeometry(), allBordersMaterial);
  allBorders.visible = false; allBorders.frustumCulled = false; allBorders.renderOrder = 1;
  const outlineMaterial = new LineBasicMaterial({ color: '#fff0a6', fog: false, toneMapped: false });
  const outline = new LineSegments(new BufferGeometry(), outlineMaterial);
  outline.visible = false; outline.frustumCulled = false; outline.renderOrder = 3;
  const fillMaterial = new MeshBasicMaterial({ color: '#ffcf5c', transparent: true, opacity: 0.36, side: DoubleSide, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const countryFill = new Mesh(new BufferGeometry(), fillMaterial);
  countryFill.visible = false; countryFill.frustumCulled = false; countryFill.renderOrder = 2;

  const focusBeacon = new Group();
  focusBeacon.visible = false; focusBeacon.renderOrder = 6;
  const beaconStem = new Mesh(new ConeGeometry(0.044, 0.088, 6), new MeshBasicMaterial({ color: '#d49a38', fog: false, toneMapped: false }));
  beaconStem.rotation.x = Math.PI; beaconStem.position.y = 0.044;
  const beaconHead = new Mesh(new ConeGeometry(0.044, 0.074, 6), new MeshBasicMaterial({ color: '#ffe394', fog: false, toneMapped: false }));
  beaconHead.position.y = 0.125;
  const beaconRingMat = new MeshBasicMaterial({ color: '#ffe082', transparent: true, opacity: 0.85, side: DoubleSide, depthWrite: false, fog: false, toneMapped: false });
  const beaconRing = new Mesh(new RingGeometry(0.062, 0.088, 24), beaconRingMat);
  beaconRing.rotation.x = -Math.PI / 2; beaconRing.position.y = 0.088;
  focusBeacon.add(beaconStem, beaconHead, beaconRing);

  const conqueredPinsGroup = new Group();
  conqueredPinsGroup.name = 'Quest Conquered Golden Medals';
  const conqueredPinAssets = {
    stemGeo: new CylinderGeometry(0.022, 0.012, 0.44, 8), headGeo: new SphereGeometry(0.095, 14, 10), haloGeo: new RingGeometry(0.14, 0.21, 24),
    stemMat: new MeshStandardMaterial({ color: '#e5b14c', roughness: 0.24, metalness: 0.72 }),
    headMat: new MeshStandardMaterial({ color: '#ffd666', emissive: '#b8720c', emissiveIntensity: 0.42, roughness: 0.20, metalness: 0.65 }),
    haloMat: new MeshBasicMaterial({ color: '#ffe082', transparent: true, opacity: 0.72, side: DoubleSide, depthWrite: false, toneMapped: false }),
  };
  scene.add(allBorders, outline, countryFill, focusBeacon, conqueredPinsGroup);
  return {
    conqueredPinsGroup, conqueredPinAssets, allBordersMaterial, allBorders, emptyBorders: allBorders.geometry,
    outlineMaterial, outline, emptyOutline: outline.geometry, fillMaterial, countryFill, emptyFill: countryFill.geometry,
    focusBeacon, beaconStem, beaconHead, beaconRing, beaconRingMat,
  };
}

function buildWorldSceneObjects(canvas, terrain, asiaMap, shared, holidaySanta = false, holidayAtmosphere = holidaySanta, cloudStyle = 'volumetric') {
  const { elevation, modelHeight, data } = shared;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'default' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  asiaMap.colorSpace = SRGBColorSpace; asiaMap.flipY = false;
  asiaMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); asiaMap.needsUpdate = true;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 0.96; renderer.setClearColor('#c2dad0', 0);

  const scene = new Scene();
  const skyEnv = buildAsiaSkyEnvironment(renderer);
  scene.environment = skyEnv.texture;
  scene.environmentIntensity = 0.42;
  scene.fog = new Fog('#c8ded7', 52, 128);
  const hemiLight = new HemisphereLight('#f4faff', '#566f63', 0.68);
  const [bWest, bSouth, bEast, bNorth] = terrain.bounds;
  const bCenterX = (bWest + bEast) / 2, bCenterZ = (bSouth + bNorth) / 2;
  const sunlight = new DirectionalLight('#fff1d2', 2.55);
  sunlight.position.set(bCenterX + 24, 18.5, bCenterZ + 14); sunlight.target.position.set(bCenterX, 0, bCenterZ);
  sunlight.castShadow = true; sunlight.shadow.mapSize.set(1024, 1024); sunlight.shadow.camera.near = 6; sunlight.shadow.camera.far = 84;
  const shadowSpan = Math.max(bEast - bWest, bNorth - bSouth) * 0.65;
  Object.assign(sunlight.shadow.camera, { left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan });
  sunlight.shadow.bias = -0.0004; sunlight.shadow.normalBias = 0.025;
  const fillLight = new DirectionalLight('#cbe4ec', 0.34);
  fillLight.position.set(bCenterX - 18, 15, bCenterZ - 14);
  scene.add(hemiLight, sunlight, sunlight.target, fillLight);

  const sunDir = new Vector3(24, 19, 14).normalize();
  const surfaceMaterial = new MeshStandardMaterial({ map: asiaMap, roughness: 0.86, metalness: 0.0 });
  const terrainRealism = applyAsiaRealismTerrainShader(surfaceMaterial, {
    renderer, holidaySnow: holidayAtmosphere, sunDir, horizonColor: scene.fog.color,
  });
  const baseMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.0, side: DoubleSide });
  applyCoastalPlinthShader(baseMaterial);
  const surface = new Mesh(terrain.land, surfaceMaterial); surface.castShadow = true; surface.receiveShadow = true;
  const pickSurface = new Mesh(terrain.pickLand, baseMaterial);
  pickSurface.updateMatrixWorld(true);
  const base = new Mesh(terrain.rock, baseMaterial); base.castShadow = false; base.receiveShadow = true;
  const cloudBank = cloudStyle === 'soft'
    ? createSoftCloudBank(bCenterX, bCenterZ)
    : createCloudBank(bCenterX, bCenterZ);
  // Skip building the Landing red propeller plane on Dashboard Atlas where it is never displayed.
  const expeditionPlane = holidaySanta ? null : createExpeditionPlane(bCenterX, bCenterZ);
  const sampleSurface = shared.getSampleSurface();
  const ecosystem = createLivingEcosystem({
    project, sampleSurface, modelHeight, bounds: terrain.bounds,
    elevation, elevationBounds: data.bounds,
  });
  const holidaySanta3D = holidaySanta ? createHolidaySanta3D(bCenterX, bCenterZ, { sampleSurface }) : null;
  const holidaySnow3D = holidayAtmosphere ? createHolidaySnow3D(terrain.bounds, { sampleSurface, project }) : null;
  const celestial3D = holidayAtmosphere ? createCelestialSystem3D(bCenterX, bCenterZ) : null;
  scene.add(surface, base, cloudBank.group, ecosystem.group);
  if (expeditionPlane) scene.add(expeditionPlane.group);
  if (holidaySanta3D) scene.add(holidaySanta3D.group);
  if (holidaySnow3D) scene.add(holidaySnow3D.object);
  if (celestial3D) scene.add(celestial3D.group);

  return {
    renderer, scene, skyEnv, terrainRealism, hemiLight, sunlight, fillLight, bCenterX, bCenterZ, surfaceMaterial, baseMaterial, surface, pickSurface, base,
    cloudBank, expeditionPlane, sampleSurface, ecosystem, holidaySanta3D, holidaySnow3D, celestial3D,
    ...buildWorldOverlaysAndPins(scene),
    panLimitX: (bEast - bWest) * 0.42, panLimitZ: (bNorth - bSouth) * 0.42,
  };
}

function buildWorldCountryFillGeometry(countries, landPosAttr, landIndexAttr, emptyFill, id, box) {
  if (!countries || !landPosAttr || !landIndexAttr || !box) return emptyFill;
  const verts = [];
  const pad = 0.55;
  const minX = box.allMinX - pad, maxX = box.allMaxX + pad, minZ = box.allMinZ - pad, maxZ = box.allMaxZ + pad;
  for (let i = 0; i < landIndexAttr.count; i += 3) {
    const a = landIndexAttr.getX(i), b = landIndexAttr.getX(i + 1), c = landIndexAttr.getX(i + 2);
    const ax = landPosAttr.getX(a), ay = landPosAttr.getY(a), az = landPosAttr.getZ(a);
    const bx = landPosAttr.getX(b), by = landPosAttr.getY(b), bz = landPosAttr.getZ(b);
    const cx = landPosAttr.getX(c), cy = landPosAttr.getY(c), cz = landPosAttr.getZ(c);
    const mx = (ax + bx + cx) / 3, mz = (az + bz + cz) / 3;
    if (mx < minX || mx > maxX || mz < minZ || mz > maxZ) continue;
    const [lon, lat] = unproject(mx, mz);
    if (countries.containsCountry(id, lon, lat)) verts.push(ax, ay + 0.052, az, bx, by + 0.052, bz, cx, cy + 0.052, cz);
  }
  const geometry = new BufferGeometry();
  if (verts.length) geometry.setAttribute('position', new Float32BufferAttribute(verts, 3));
  return geometry;
}

function computeWorldCountryBox(countries, sampleSurface, cache, id) {
  if (!countries || !id) return null;
  if (cache.has(id)) return cache.get(id);
  const polygons = countries.polygonsFor ? countries.polygonsFor(id) : [];
  const rings = polygons.length ? polygons.map(p => p.outer) : countries.ringsFor(id);
  if (!rings.length) return null;
  let allMinX = Infinity, allMaxX = -Infinity, allMinZ = Infinity, allMaxZ = -Infinity, largestArea = 0;
  const parts = [];
  for (const ring of rings) {
    let rMinX = Infinity, rMaxX = -Infinity, rMinZ = Infinity, rMaxZ = -Infinity, area2 = 0, prevX = 0, prevZ = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = project(ring[i]);
      if (x < rMinX) rMinX = x; if (x > rMaxX) rMaxX = x; if (z < rMinZ) rMinZ = z; if (z > rMaxZ) rMaxZ = z;
      if (x < allMinX) allMinX = x; if (x > allMaxX) allMaxX = x; if (z < allMinZ) allMinZ = z; if (z > allMaxZ) allMaxZ = z;
      if (i > 0) area2 += prevX * z - x * prevZ;
      prevX = x; prevZ = z;
    }
    const area = Math.abs(area2) * 0.5;
    if (area > largestArea) largestArea = area;
    parts.push({ minX: rMinX, maxX: rMaxX, minZ: rMinZ, maxZ: rMaxZ, area });
  }
  if (!Number.isFinite(allMinX)) return null;
  const mainParts = parts.filter(p => p.area >= largestArea * 0.045);
  const chosen = mainParts.length ? mainParts : parts;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, sumArea = 0, weightedX = 0, weightedZ = 0;
  for (const p of chosen) {
    if (p.minX < minX) minX = p.minX; if (p.maxX > maxX) maxX = p.maxX; if (p.minZ < minZ) minZ = p.minZ; if (p.maxZ > maxZ) maxZ = p.maxZ;
    const w = Math.max(p.area, 1e-4);
    sumArea += w; weightedX += ((p.minX + p.maxX) * 0.5) * w; weightedZ += ((p.minZ + p.maxZ) * 0.5) * w;
  }
  const cx = sumArea > 0 ? weightedX / sumArea : (minX + maxX) * 0.5;
  const cz = sumArea > 0 ? weightedZ / sumArea : (minZ + maxZ) * 0.5;
  const box = { cx, cy: sampleSurface(cx, cz) ?? 0.35, cz, spanX: maxX - minX, spanZ: maxZ - minZ, allMinX, allMaxX, allMinZ, allMaxZ };
  cache.set(id, box);
  return box;
}

function attachWorldOrbitControls({ canvas, state, panLimitX, panLimitZ, reducedMotion, isOrbitModified, resetOrbit, notifyOrbitIfChanged, render, startPlaneLoop }) {
  const activePointers = new Map();
  let dragMode = null, prevX = 0, prevY = 0, prevPinchDist = 0, prevPinchMidX = 0, prevPinchMidY = 0;
  const applyPanDelta = (dx, dy) => {
    const panScale = 0.017 * MathUtils.clamp(state.orbitZoomTarget, 0.3, 1.15);
    const cosY = Math.cos(state.orbitYawTarget), sinY = Math.sin(state.orbitYawTarget);
    state.orbitPanTarget.x = MathUtils.clamp(state.orbitPanTarget.x + (-dx * cosY - dy * sinY) * panScale, -panLimitX, panLimitX);
    state.orbitPanTarget.y = MathUtils.clamp(state.orbitPanTarget.y + (dx * sinY - dy * cosY) * panScale, -panLimitZ, panLimitZ);
  };
  const onPointerDown = e => {
    if (state.disposed) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    if (activePointers.size === 1) {
      dragMode = (e.button === 2 || e.button === 1 || e.shiftKey) ? 'pan' : 'orbit';
      prevX = e.clientX; prevY = e.clientY; canvas.classList.add('is-dragging');
    } else if (activePointers.size === 2) {
      dragMode = 'pinch';
      const pts = [...activePointers.values()];
      prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      prevPinchMidX = (pts[0].x + pts[1].x) * 0.5; prevPinchMidY = (pts[0].y + pts[1].y) * 0.5;
    }
  };
  const onPointerMove = e => {
    if (state.disposed || !activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dragMode === 'pinch' && activePointers.size >= 2) {
      const pts = [...activePointers.values()], dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) * 0.5, midY = (pts[0].y + pts[1].y) * 0.5;
      state.orbitZoomTarget = MathUtils.clamp(state.orbitZoomTarget * (prevPinchDist / dist), state.focusedCountry ? 0.45 : 0.24, state.focusedCountry ? 1.55 : 1.18);
      applyPanDelta(midX - prevPinchMidX, midY - prevPinchMidY);
      prevPinchDist = dist; prevPinchMidX = midX; prevPinchMidY = midY;
      notifyOrbitIfChanged(); startPlaneLoop(); return;
    }
    const dx = e.clientX - prevX, dy = e.clientY - prevY; prevX = e.clientX; prevY = e.clientY;
    if (dragMode === 'pan') applyPanDelta(dx, dy);
    else if (dragMode === 'orbit') {
      const zoomSense = MathUtils.lerp(0.68, 1.0, MathUtils.clamp(state.orbitZoomTarget, 0.25, 1.0));
      state.orbitYawTarget -= dx * 0.0024 * zoomSense;
      state.orbitPitchTarget = MathUtils.clamp(state.orbitPitchTarget - dy * 0.0020 * zoomSense, -0.44, 0.46);
    }
    if (reducedMotion.matches) { state.orbitYaw = state.orbitYawTarget; state.orbitPitch = state.orbitPitchTarget; state.orbitPan.copy(state.orbitPanTarget); render(); }
    notifyOrbitIfChanged(); startPlaneLoop();
  };
  const onPointerUp = e => {
    activePointers.delete(e.pointerId);
    try { canvas.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (activePointers.size === 0) { dragMode = null; canvas.classList.remove('is-dragging'); }
    else if (activePointers.size === 1) { const pt = [...activePointers.values()][0]; dragMode = 'orbit'; prevX = pt.x; prevY = pt.y; }
  };
  const onWheel = e => {
    if (state.disposed) return;
    e.preventDefault();
    const factor = Math.exp(MathUtils.clamp(e.deltaY, -180, 180) * 0.00125);
    state.orbitZoomTarget = MathUtils.clamp(state.orbitZoomTarget * factor, state.focusedCountry ? 0.42 : 0.22, state.focusedCountry ? 1.65 : 1.22);
    if (reducedMotion.matches) { state.orbitZoom = state.orbitZoomTarget; render(); }
    notifyOrbitIfChanged(); startPlaneLoop();
  };
  const onContextMenu = e => e.preventDefault();
  const onDblClick = () => { if (isOrbitModified()) resetOrbit(false); };
  canvas.addEventListener('pointerdown', onPointerDown); canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp); canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false }); canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('dblclick', onDblClick);
  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown); canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp); canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('wheel', onWheel); canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('dblclick', onDblClick);
  };
}

function renderWorldCameraFrame({ objs, state, stops, overviewDist, camera, sideBySidePanorama, interactiveOrbit, vecs }) {
  if (state.disposed) return;
  const { focus, next, relative, drift, zoomCurrentFocus, zoomCurrentEye } = vecs;
  const i = Math.max(0, stops.findIndex(shot => shot.at >= state.progress) - 1);
  const from = stops[i], to = stops[i + 1];
  const t = MathUtils.smoothstep(state.progress, from.at, to.at);
  focus.set(...from.focus).lerp(next.set(...to.focus), t);
  camera.position.set(...from.eye).lerp(next.set(...to.eye), t);

  const aspect = state.width / state.height;
  const intro = 1 - MathUtils.smoothstep(state.progress, 0.07, 0.34);
  const parallax = 1 - MathUtils.smoothstep(state.progress, 0.42, 0.65);
  const desktop = MathUtils.smoothstep(state.width, 760, 1280);
  const tablet = MathUtils.smoothstep(state.width, 420, 720);
  const sideBySide = sideBySidePanorama.matches;
  const panoramaDistance = Math.max(1.055, (sideBySide ? 1.98 : 1.19) / aspect);
  const atlasDistance = Math.max(1, 1.17 / aspect);
  const portraitFit = 1 + (panoramaDistance - 1) * intro + (atlasDistance - 1) * MathUtils.smoothstep(state.progress, 0.78, 1);
  const countryZoom = state.zoomHasTarget ? state.zoomBlend : 0;
  const zoomPortraitFit = MathUtils.lerp(1, Math.max(1, 0.95 / aspect), countryZoom);
  const effectiveFit = MathUtils.lerp(portraitFit, zoomPortraitFit, countryZoom);

  relative.copy(camera.position).sub(focus).multiplyScalar(portraitFit);
  camera.position.copy(focus).add(relative);
  camera.position.x += drift.x * parallax * 0.64;
  camera.position.y += drift.y * parallax * 0.34;
  if (countryZoom > 0.0005) {
    const zt = countryZoom * countryZoom * (3 - 2 * countryZoom);
    next.copy(zoomCurrentEye).sub(zoomCurrentFocus).multiplyScalar(zoomPortraitFit).add(zoomCurrentFocus);
    camera.position.lerp(next, zt);
    focus.lerp(zoomCurrentFocus, zt);
  }
  if (interactiveOrbit) {
    const panWeight = 1 - countryZoom;
    focus.x += state.orbitPan.x * panWeight; focus.z += state.orbitPan.y * panWeight;
    relative.copy(camera.position).sub(focus);
    const baseRadius = Math.max(0.5, relative.length());
    const polar = MathUtils.clamp(Math.acos(MathUtils.clamp(relative.y / baseRadius, -1, 1)) + state.orbitPitch, MathUtils.degToRad(18), MathUtils.degToRad(69));
    const azimuth = Math.atan2(relative.x, relative.z) + state.orbitYaw;
    const radius = MathUtils.clamp(baseRadius * state.orbitZoom, MathUtils.lerp(4.6, 2.6, countryZoom), MathUtils.lerp(overviewDist * 1.18, overviewDist * 0.82, countryZoom));
    camera.position.set(focus.x + radius * Math.sin(polar) * Math.sin(azimuth), focus.y + radius * Math.cos(polar), focus.z + radius * Math.sin(polar) * Math.cos(azimuth));
  }
  const panoramaX = sideBySide ? 0.177 : -0.05;
  const shortPortrait = MathUtils.smoothstep(aspect, 0.81, 1) * 0.11 + (1 - MathUtils.smoothstep(state.height, 550, 690)) * 0.03;
  const panoramaY = sideBySide ? -0.08 : MathUtils.lerp(0.043, 0.008, tablet) + shortPortrait;
  const frameX = state.width * (panoramaX * intro + 0.008 * drift.x * parallax);
  const frameY = state.height * (panoramaY * intro + 0.006 * drift.y * parallax);
  camera.setViewOffset(state.width, state.height, -frameX + state.width * 0.145 * desktop * countryZoom, -frameY + state.height * 0.155 * (1 - desktop) * countryZoom, state.width, state.height);
  const orbitFogScale = interactiveOrbit ? MathUtils.clamp(state.orbitZoom, 0.55, 1.25) : 1;
  objs.scene.fog.near = 38 * effectiveFit * orbitFogScale;
  objs.scene.fog.far = 102 * effectiveFit * orbitFogScale;
  camera.lookAt(focus);
  objs.cloudBank.setProgress(state.progress);
  if (objs.expeditionPlane) objs.expeditionPlane.group.visible = state.progress < panoramaPlaneEnd;
  objs.ecosystem.setContext({ progress: state.progress, countryZoom: MathUtils.clamp(Math.max(countryZoom, interactiveOrbit ? (1 - state.orbitZoom) * 1.1 : 0), 0, 1), activeCountry: state.focusedCountry || state.activeCountry });
  if (state.allBordersGeometry) objs.allBordersMaterial.opacity = MathUtils.lerp(0.24, 0.44, MathUtils.smoothstep(state.progress, 0.72, 1)) * (state.borderOpacityScale ?? 1);
  objs.renderer.render(objs.scene, camera);
}

function buildSkyMoodPalettes(bCenterX, bCenterZ) {
  return {
    pagi: {
      sunColor: new Color('#fff1d2'), sunIntensity: 2.55, sunPos: new Vector3(bCenterX + 24, 18.5, bCenterZ + 14),
      hemiSky: new Color('#f4faff'), hemiGround: new Color('#566f63'), hemiIntensity: 0.68,
      fillColor: new Color('#cbe4ec'), fillIntensity: 0.34, fogColor: new Color('#c8ded7'),
      cloudTint: new Color('#fffef9'), cloudOpacity: 1, borderColor: new Color('#17342b'), borderScale: 1, exposure: 0.96, envIntensity: 0.42,
    },
    senja: {
      sunColor: new Color('#ffa858'), sunIntensity: 2.35, sunPos: new Vector3(bCenterX + 29, 13, bCenterZ + 9),
      hemiSky: new Color('#ffe0bd'), hemiGround: new Color('#595868'), hemiIntensity: 0.82,
      fillColor: new Color('#ffcf9e'), fillIntensity: 0.48, fogColor: new Color('#d9b998'),
      cloudTint: new Color('#ffd6ad'), cloudOpacity: 0.92, borderColor: new Color('#2c1d15'), borderScale: 1.02, exposure: 0.94, envIntensity: 0.50,
    },
    malam: {
      sunColor: new Color('#b7d7ff'), sunIntensity: 1.28, sunPos: new Vector3(bCenterX + 16, 29, bCenterZ - 14),
      hemiSky: new Color('#6a8fb3'), hemiGround: new Color('#13242b'), hemiIntensity: 0.68,
      fillColor: new Color('#7ca5c7'), fillIntensity: 0.36, fogColor: new Color('#112529'),
      cloudTint: new Color('#63879b'), cloudOpacity: 0.52, borderColor: new Color('#b9ded0'), borderScale: 0.74, exposure: 0.90, envIntensity: 0.34,
    },
  };
}

function applySkyMoodBlend(objs, state, moods, scratch, p) {
  const { sunlight, hemiLight, fillLight, scene, cloudBank, allBordersMaterial, renderer, celestial3D, holidaySnow3D, terrainRealism, ecosystem } = objs;
  const day = moods.pagi, dusk = moods.senja, night = moods.malam;
  const eased = p * p * (3 - 2 * p), duskWeight = Math.sin(eased * Math.PI) * 0.78;
  sunlight.color.copy(scratch.a.copy(day.sunColor).lerp(night.sunColor, eased)).lerp(dusk.sunColor, duskWeight);
  sunlight.intensity = MathUtils.lerp(MathUtils.lerp(day.sunIntensity, night.sunIntensity, eased), dusk.sunIntensity * 0.85, duskWeight);
  sunlight.position.set(
    MathUtils.lerp(day.sunPos.x, night.sunPos.x, eased) + Math.sin(eased * Math.PI) * 9,
    MathUtils.lerp(day.sunPos.y, night.sunPos.y, eased) - Math.sin(eased * Math.PI) * 10,
    MathUtils.lerp(day.sunPos.z, night.sunPos.z, eased),
  );
  hemiLight.color.copy(scratch.a.copy(day.hemiSky).lerp(night.hemiSky, eased)).lerp(dusk.hemiSky, duskWeight * 0.7);
  hemiLight.groundColor.copy(scratch.b.copy(day.hemiGround).lerp(night.hemiGround, eased)).lerp(dusk.hemiGround, duskWeight * 0.5);
  hemiLight.intensity = MathUtils.lerp(day.hemiIntensity, night.hemiIntensity, eased);
  fillLight.color.copy(scratch.a.copy(day.fillColor).lerp(night.fillColor, eased)).lerp(dusk.fillColor, duskWeight * 0.6);
  fillLight.intensity = MathUtils.lerp(day.fillIntensity, night.fillIntensity, eased);
  scene.fog.color.copy(scratch.a.copy(day.fogColor).lerp(night.fogColor, eased)).lerp(dusk.fogColor, duskWeight * 0.75);
  scene.environmentIntensity = MathUtils.lerp(MathUtils.lerp(day.envIntensity, night.envIntensity, eased), dusk.envIntensity, duskWeight);
  scratch.cloud.copy(scratch.a.copy(day.cloudTint).lerp(night.cloudTint, eased)).lerp(dusk.cloudTint, duskWeight * 0.75);
  scratch.sunDir.set(sunlight.position.x - objs.bCenterX, sunlight.position.y, sunlight.position.z - objs.bCenterZ);
  cloudBank.setTint(scratch.cloud, MathUtils.lerp(day.cloudOpacity, night.cloudOpacity, eased), scratch.sunDir);
  allBordersMaterial.color.copy(day.borderColor).lerp(night.borderColor, eased);
  state.borderOpacityScale = MathUtils.lerp(day.borderScale, night.borderScale, eased);
  renderer.toneMappingExposure = MathUtils.lerp(day.exposure, night.exposure, eased);
  terrainRealism?.setMood({ sunDir: scratch.sunDir, horizonColor: scene.fog.color, nightFactor: eased, duskFactor: duskWeight });
  ecosystem?.setMood?.({
    sunDir: scratch.sunDir,
    sunColor: sunlight.color,
    horizonColor: scene.fog.color,
    mistColor: scratch.cloud,
    nightFactor: eased,
    duskFactor: duskWeight,
  });
  celestial3D?.setProgress(eased);
  holidaySnow3D?.setNightFactor?.(eased);
}

function createWorldSkyController({ objs, state, reducedMotion, render, startPlaneLoop }) {
  const moods = buildSkyMoodPalettes(objs.bCenterX, objs.bCenterZ);
  const scratch = { cloud: new Color('#fffef9'), a: new Color(), b: new Color(), sunDir: new Vector3() };
  let targetSkyProgress = 0, skyProgress = 0, skySettling = false;
  return {
    isSettling: () => skySettling,
    step(dt) {
      const delta = targetSkyProgress - skyProgress, step = Math.min(0.25, dt) / 1.65;
      if (Math.abs(delta) <= step) { skyProgress = targetSkyProgress; skySettling = false; }
      else skyProgress += Math.sign(delta) * step;
      applySkyMoodBlend(objs, state, moods, scratch, skyProgress);
    },
    setSkyMood(mood, instant = false) {
      if (state.disposed) return;
      const mode = mood === 'malam' ? 'malam' : (mood === 'senja' ? 'senja' : 'pagi');
      targetSkyProgress = mode === 'malam' ? 1 : (mode === 'senja' ? 0.5 : 0);
      objs.holidaySanta3D?.setSkyMood?.(mode);
      if (instant || reducedMotion.matches) {
        skyProgress = targetSkyProgress; skySettling = false;
        applySkyMoodBlend(objs, state, moods, scratch, skyProgress); render();
      } else { skySettling = true; startPlaneLoop(); }
    },
  };
}

function rebuildConqueredPins(objs, state, getCountryBox, ids) {
  while (objs.conqueredPinsGroup.children.length) objs.conqueredPinsGroup.remove(objs.conqueredPinsGroup.children[0]);
  if (!state.countries || !ids.length) return;
  const { stemGeo, headGeo, haloGeo, stemMat, headMat, haloMat } = objs.conqueredPinAssets;
  for (const cid of ids) {
    const box = getCountryBox(cid);
    if (!box) continue;
    const lm = objs.ecosystem.getLandmarkTarget?.(cid) || null;
    const px = lm ? lm.x + (lm.plinthR || 0.14) + 0.14 : box.cx;
    const pz = lm ? lm.z + 0.10 : box.cz;
    const py = (objs.sampleSurface(px, pz) ?? (lm ? lm.y : box.cy)) + 0.02;
    const pin = new Group();
    pin.position.set(px, py, pz);
    const stem = new Mesh(stemGeo, stemMat); stem.position.y = 0.22;
    const head = new Mesh(headGeo, headMat); head.position.y = 0.46;
    const halo = new Mesh(haloGeo, haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03;
    pin.add(stem, head, halo);
    objs.conqueredPinsGroup.add(pin);
  }
}

function createWorldOverlayManager({ objs, state, terrain, vecs, overviewDist, reducedMotion, render, startPlaneLoop }) {
  const outlineCache = new Map(), fillCache = new Map(), silhouetteCache = new Map(), countryBoxCache = new Map();
  const landPosAttr = terrain.pickLand.getAttribute('position'), landIndexAttr = terrain.pickLand.index;
  const getCountryBox = id => computeWorldCountryBox(state.countries, objs.sampleSurface, countryBoxCache, id);
  let pendingConqueredIds = [];

  function computeCountryFocus(id) {
    const box = getCountryBox(id);
    if (!box) return false;
    const span = Math.max(box.spanX, box.spanZ * 1.12);
    const dist = MathUtils.clamp(span * 1.02 + 3.6, 4.8, Math.min(13.2, overviewDist * 0.56));
    const lm = objs.ecosystem.getLandmarkTarget?.(id) || null;
    const focusX = lm ? MathUtils.lerp(box.cx, lm.x, span < 4.5 ? 0.55 : 0.25) : box.cx;
    const focusZ = lm ? MathUtils.lerp(box.cz, lm.z, span < 4.5 ? 0.55 : 0.25) : box.cz;
    const focusY = lm ? Math.max(box.cy, lm.y) : box.cy;
    vecs.zoomTargetFocus.set(focusX, focusY, focusZ);
    vecs.zoomTargetEye.set(focusX, focusY + dist * 0.86, focusZ + dist * 0.72);
    objs.focusBeacon.position.set(lm ? lm.x : box.cx, lm ? lm.peakY + 0.035 : box.cy + 0.28, lm ? lm.z : box.cz);
    objs.focusBeacon.scale.setScalar(MathUtils.clamp(dist / 12.2, 0.48, 0.76));
    objs.focusBeacon.visible = true;
    if (!state.zoomHasTarget) { vecs.zoomCurrentFocus.copy(vecs.zoomTargetFocus); vecs.zoomCurrentEye.copy(vecs.zoomTargetEye); state.zoomHasTarget = true; }
    if (reducedMotion.matches) { vecs.zoomCurrentFocus.copy(vecs.zoomTargetFocus); vecs.zoomCurrentEye.copy(vecs.zoomTargetEye); state.zoomBlend = 1; render(); }
    else { state.zoomMoving = true; startPlaneLoop(); }
    return true;
  }

  function updateOutline() {
    objs.outline.visible = false; objs.outline.geometry = objs.emptyOutline;
    objs.countryFill.visible = false; objs.countryFill.geometry = objs.emptyFill;
    const targetId = state.activeCountry || state.focusedCountry;
    if (!targetId || !state.countries || state.disposed) return;
    let geometry = outlineCache.get(targetId);
    if (geometry) outlineCache.delete(targetId);
    else { const rings = state.countries.ringsFor(targetId); if (!rings.length) return; geometry = drapedCountryOutline(rings, objs.sampleSurface); }
    outlineCache.set(targetId, geometry);
    if (outlineCache.size > 10) { const oldest = outlineCache.keys().next().value; outlineCache.get(oldest).dispose(); outlineCache.delete(oldest); }
    objs.outline.geometry = geometry; objs.outline.visible = true;

    let fillGeom = fillCache.get(targetId);
    if (fillGeom) fillCache.delete(targetId);
    else fillGeom = buildWorldCountryFillGeometry(state.countries, landPosAttr, landIndexAttr, objs.emptyFill, targetId, getCountryBox(targetId));
    fillCache.set(targetId, fillGeom);
    if (fillCache.size > 10) { const oldest = fillCache.keys().next().value; const old = fillCache.get(oldest); if (old !== objs.emptyFill) old.dispose(); fillCache.delete(oldest); }
    if (fillGeom.attributes.position?.count > 0) {
      objs.countryFill.geometry = fillGeom; objs.fillMaterial.opacity = state.focusedCountry === targetId ? 0.30 : 0.18; objs.countryFill.visible = true;
    }
  }

  return {
    computeCountryFocus, updateOutline, silhouetteCache,
    syncConqueredPins(nextIds) { if (Array.isArray(nextIds)) pendingConqueredIds = [...new Set(nextIds)]; rebuildConqueredPins(objs, state, getCountryBox, pendingConqueredIds); },
    disposeCaches() { for (const g of outlineCache.values()) g.dispose(); for (const g of fillCache.values()) if (g !== objs.emptyFill) g.dispose(); },
  };
}

function isWorldOrbitSettling(state, interactiveOrbit) {
  if (!interactiveOrbit) return false;
  return (
    Math.abs(state.orbitYawTarget - state.orbitYaw) > 0.0004
    || Math.abs(state.orbitPitchTarget - state.orbitPitch) > 0.0004
    || Math.abs(state.orbitZoomTarget - state.orbitZoom) > 0.0004
    || state.orbitPan.distanceToSquared(state.orbitPanTarget) > 0.00001
  );
}

function stepWorldZoom(state, vecs, amount) {
  const targetBlend = state.focusedCountry && state.zoomHasTarget ? 1 : 0;
  if (state.zoomHasTarget) { vecs.zoomCurrentFocus.lerp(vecs.zoomTargetFocus, amount); vecs.zoomCurrentEye.lerp(vecs.zoomTargetEye, amount); }
  state.zoomBlend += (targetBlend - state.zoomBlend) * amount;
  if (Math.abs(targetBlend - state.zoomBlend) < 0.001) {
    state.zoomBlend = targetBlend;
    if (targetBlend === 0) { state.zoomHasTarget = false; state.zoomMoving = false; }
    else if (vecs.zoomCurrentFocus.distanceToSquared(vecs.zoomTargetFocus) < 1e-6 && vecs.zoomCurrentEye.distanceToSquared(vecs.zoomTargetEye) < 1e-6) {
      vecs.zoomCurrentFocus.copy(vecs.zoomTargetFocus); vecs.zoomCurrentEye.copy(vecs.zoomTargetEye); state.zoomMoving = false;
    }
  }
}

function stepWorldOrbit(state, interactiveOrbit, dt = Infinity) {
  if (!interactiveOrbit) return;
  const ok = dt === Infinity ? 1 : (1 - Math.exp(-Math.min(dt, 0.1) * 8.5));
  state.orbitYaw += (state.orbitYawTarget - state.orbitYaw) * ok;
  state.orbitPitch += (state.orbitPitchTarget - state.orbitPitch) * ok;
  state.orbitZoom += (state.orbitZoomTarget - state.orbitZoom) * ok;
  state.orbitPan.lerp(state.orbitPanTarget, ok);
  if (Math.abs(state.orbitYawTarget - state.orbitYaw) <= 0.0004) state.orbitYaw = state.orbitYawTarget;
  if (Math.abs(state.orbitPitchTarget - state.orbitPitch) <= 0.0004) state.orbitPitch = state.orbitPitchTarget;
  if (Math.abs(state.orbitZoomTarget - state.orbitZoom) <= 0.0004) state.orbitZoom = state.orbitZoomTarget;
  if (state.orbitPan.distanceToSquared(state.orbitPanTarget) <= 0.00001) state.orbitPan.copy(state.orbitPanTarget);
}

function animateWorldBeacon(objs, now) {
  if (!objs.focusBeacon.visible) return;
  const bob = Math.sin(now * 0.0036) * 0.022, pulse = (now * 0.0011) % 1, ringScale = 0.92 + pulse * 0.62;
  objs.beaconStem.position.y = 0.044 + bob;
  objs.beaconHead.position.y = 0.125 + bob;
  objs.beaconStem.rotation.y = objs.beaconHead.rotation.y = now * 0.0012;
  objs.beaconRing.position.y = 0.088 + bob;
  objs.beaconRing.scale.set(ringScale, ringScale, 1);
  objs.beaconRingMat.opacity = (1 - pulse) * 0.68;
}

function createWorldPlaneAudioRig({ objs, state, camera, interactiveOrbit, mutePlane, reducedMotion, isVisible }) {
  const planeAudio = createPropellerAudio(), planePos = new Vector3(), planeNdc = new Vector3();
  const audioBtn = mutePlane ? null : document.getElementById('plane-audio-btn');
  const audioLabel = audioBtn?.querySelector('.hud-audio-label');
  let externalAudioMuted = false;
  const syncAudioButton = () => {
    if (!audioBtn) return;
    const on = planeAudio.isActive();
    audioBtn.setAttribute('aria-pressed', String(on));
    audioBtn.setAttribute('aria-label', on ? 'Matikan suara baling-baling pesawat' : 'Nyalakan suara baling-baling pesawat');
    if (audioLabel) audioLabel.textContent = on ? 'Suara aktif' : 'Suara pesawat';
  };
  const updateSpatial = () => {
    if (!objs.expeditionPlane || !planeAudio.isActive()) return;
    objs.expeditionPlane.getPosition(planePos);
    planeNdc.copy(planePos).project(camera);
    const proximity = MathUtils.clamp(1 - (camera.position.distanceTo(planePos) - 14) / 38, 0.22, 1);
    const scrollFade = interactiveOrbit ? 0.92 : (1 - MathUtils.smoothstep(state.progress, 0.26, panoramaPlaneEnd));
    planeAudio.updateSpatial({ pan: planeNdc.x * 0.82, proximity, visibleFactor: isVisible() && !document.hidden && !externalAudioMuted ? scrollFade : 0 });
  };
  const toggleAudio = async () => { if (planeAudio.isActive()) planeAudio.disable(true); else { await planeAudio.enable(true); updateSpatial(); } syncAudioButton(); };
  const unlockOnGesture = () => {
    if (mutePlane || state.disposed || reducedMotion.matches || planeAudio.isUserMuted() || !isVisible() || externalAudioMuted) return;
    planeAudio.enable(false).then(started => {
      if (!started) return;
      updateSpatial(); syncAudioButton();
      for (const evt of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(evt, unlockOnGesture);
    });
  };
  for (const evt of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(evt, unlockOnGesture, { passive: true });
  audioBtn?.addEventListener('click', toggleAudio);
  document.addEventListener('visibilitychange', updateSpatial);
  return {
    updateSpatial,
    muteNow: () => planeAudio.updateSpatial({ visibleFactor: 0 }),
    disableOnReducedMotion: () => { planeAudio.disable(false); syncAudioButton(); },
    setPaused: paused => { externalAudioMuted = Boolean(paused); updateSpatial(); },
    dispose() {
      for (const evt of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(evt, unlockOnGesture);
      audioBtn?.removeEventListener('click', toggleAudio);
      document.removeEventListener('visibilitychange', updateSpatial);
      planeAudio.dispose();
    },
  };
}

function createWorldAudioAndLoop({ canvas, objs, state, vecs, camera, interactiveOrbit, mutePlane, reducedMotion, onZoomFrame, render, getSky, onAdaptiveDownscale }) {
  let planeVisible = true, loopPaused = false, planeRaf = 0, lastPlaneNow = 0, lastAmbientRender = 0, shadowTick = 0;
  let slowFrames = 0, downscaleStep = 0;
  const audio = createWorldPlaneAudioRig({ objs, state, camera, interactiveOrbit, mutePlane, reducedMotion, isVisible: () => planeVisible && !loopPaused });
  // Keep ocean waves, currents, ships, whales, lighthouses & mist gliding smoothly while visible.
  const shouldKeepRunning = () => planeVisible && !loopPaused && !document.hidden && !reducedMotion.matches;
  const tickPlane = now => {
    planeRaf = 0;
    if (state.disposed || !planeVisible || loopPaused || document.hidden || reducedMotion.matches) return;
    const planeActive = Boolean(objs.expeditionPlane) && state.progress < panoramaPlaneEnd;
    const zoomChanged = state.zoomMoving, orbitChanged = isWorldOrbitSettling(state, interactiveOrbit);
    const skySettling = Boolean(getSky()?.isSettling());
    const liteMode = state.graphicsMode === 'lite';
    const highMotion = planeActive || zoomChanged || orbitChanged || skySettling || (!liteMode && Boolean(objs.holidaySanta3D));
    // Pace stationary ambient or Lite mode smoothly at ~30fps to save GPU/battery.
    if (!highMotion && !state.renderDirty && lastAmbientRender && (now - lastAmbientRender) < 32) {
      if (shouldKeepRunning()) planeRaf = requestAnimationFrame(tickPlane);
      return;
    }
    lastAmbientRender = now;
    const rawDt = lastPlaneNow ? (now - lastPlaneNow) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastPlaneNow = now;
    if (state.graphicsMode === 'auto' && highMotion && downscaleStep < 2 && rawDt > 0.028 && rawDt < 0.25) {
      slowFrames++;
      if (slowFrames >= 18) { slowFrames = 0; downscaleStep++; onAdaptiveDownscale?.(downscaleStep); }
    } else if (slowFrames > 0) {
      slowFrames--;
    }
    if (planeActive) objs.expeditionPlane.update(dt);
    objs.ecosystem.update(dt);
    objs.holidaySanta3D?.update(dt);
    if (!liteMode) objs.holidaySnow3D?.update(dt);
    objs.celestial3D?.update(dt);
    if (zoomChanged) stepWorldZoom(state, vecs, 1 - Math.exp(-dt * 5.8));
    if (orbitChanged) stepWorldOrbit(state, interactiveOrbit, dt);
    if (skySettling) getSky().step(dt);
    animateWorldBeacon(objs, now);
    // Terrain shadows are static unless sun angle transitions during skySettling (eliminates 113k-tri shadow re-bake every 6 frames!).
    if (skySettling) {
      shadowTick = (shadowTick + 1) % 4;
      if (shadowTick === 0) objs.renderer.shadowMap.needsUpdate = true;
    }
    state.renderDirty = false;
    render();
    if (zoomChanged || orbitChanged) onZoomFrame?.();
    audio.updateSpatial();
    if (shouldKeepRunning()) planeRaf = requestAnimationFrame(tickPlane);
  };
  const startPlaneLoop = () => {
    if (!state.disposed && planeVisible && !loopPaused && !document.hidden && !reducedMotion.matches && !planeRaf && shouldKeepRunning()) { lastPlaneNow = 0; planeRaf = requestAnimationFrame(tickPlane); }
  };
  const setLoopPaused = paused => {
    const next = Boolean(paused);
    if (loopPaused === next) return;
    loopPaused = next;
    if (loopPaused) {
      if (planeRaf) { cancelAnimationFrame(planeRaf); planeRaf = 0; }
      audio.muteNow();
    } else {
      startPlaneLoop();
      audio.updateSpatial();
    }
  };
  const onVisibility = () => {
    if (document.hidden) { if (planeRaf) { cancelAnimationFrame(planeRaf); planeRaf = 0; } }
    else startPlaneLoop();
  };
  document.addEventListener('visibilitychange', onVisibility);
  const planeObserver = new IntersectionObserver(entries => {
    planeVisible = entries.some(e => e.isIntersecting);
    if (planeVisible) { startPlaneLoop(); audio.updateSpatial(); }
    else { if (planeRaf) { cancelAnimationFrame(planeRaf); planeRaf = 0; } audio.muteNow(); }
  }, { rootMargin: '0px' });
  planeObserver.observe(canvas);
  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) { startPlaneLoop(); return; }
    if (planeRaf) { cancelAnimationFrame(planeRaf); planeRaf = 0; }
    audio.disableOnReducedMotion();
    if (state.zoomMoving) { stepWorldZoom(state, vecs, 1); stepWorldOrbit(state, interactiveOrbit, Infinity); render(); onZoomFrame?.(); }
  });
  return {
    startPlaneLoop, setLoopPaused, isRunning: () => Boolean(planeRaf), updatePlaneAudioSpatial: audio.updateSpatial, setAudioPaused: audio.setPaused,
    destroy() { if (planeRaf) cancelAnimationFrame(planeRaf); document.removeEventListener('visibilitychange', onVisibility); planeObserver.disconnect(); audio.dispose(); },
  };
}

function disposeWorldResources(objs, state, terrain, asiaMap) {
  const cp = objs.conqueredPinAssets;
  for (const item of [
    objs.emptyOutline, objs.outlineMaterial, objs.emptyFill, objs.fillMaterial,
    cp.stemGeo, cp.headGeo, cp.haloGeo, cp.stemMat, cp.headMat, cp.haloMat,
    objs.beaconStem.geometry, objs.beaconStem.material, objs.beaconHead.geometry, objs.beaconHead.material,
    objs.beaconRing.geometry, objs.beaconRingMat, state.allBordersGeometry, objs.emptyBorders, objs.allBordersMaterial,
    objs.cloudBank, objs.expeditionPlane, objs.ecosystem, objs.skyEnv, objs.holidaySanta3D, objs.holidaySnow3D, objs.celestial3D,
    terrain.land, terrain.pickLand, terrain.rock, objs.surfaceMaterial, objs.baseMaterial, asiaMap, objs.renderer,
  ]) item?.dispose?.();
}

function createWorldPublicApi({ canvas, objs, state, vecs, terrain, asiaMap, elevation, modelHeight, camera, interactiveOrbit, reducedMotion, pendingCountries, countriesReady, overlays, loop, sky, orbitCleanup, isOrbitModified, resetOrbit, notifyOrbitIfChanged, render, resize, setGraphicsMode, getRenderStats }) {
  // Raycast against 7,122-tri pickSurface instead of 113,952-tri sculpted mesh (16x faster instant hover & click!).
  const raycaster = new Raycaster(), pointer = new Vector2(), pickable = [objs.pickSurface, objs.base];
  const scheduleRender = () => {
    state.renderDirty = true;
    if (loop.isRunning() && !reducedMotion.matches) return;
    render();
    state.renderDirty = false;
  };
  const setRayFromClient = (clientX, clientY) => {
    if (state.disposed) return false;
    const rect = canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom || rect.width < 1 || rect.height < 1) return false;
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    return true;
  };
  const projectWorldVec = vec => {
    vec.project(camera);
    if (Math.max(Math.abs(vec.x), Math.abs(vec.y), Math.abs(vec.z)) > 1) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: rect.left + (vec.x + 1) * rect.width / 2, y: rect.top + (1 - vec.y) * rect.height / 2 };
  };
  return {
    setProgress(value, offsetX = 0, offsetY = 0) { state.progress = MathUtils.clamp(value, 0, 1); vecs.drift.set(offsetX, offsetY); scheduleRender(); loop.updatePlaneAudioSpatial(); loop.startPlaneLoop(); },
    resize, countriesReady, resetOrbit, isOrbitModified, setAudioPaused: loop.setAudioPaused, setPaused: loop.setLoopPaused,
    setSkyMood: (mood, instant = false) => sky.setSkyMood(mood, instant),
    setGraphicsMode,
    getRenderStats,
    setConqueredCountries(ids) { if (!state.disposed) { overlays.syncConqueredPins(Array.isArray(ids) ? ids : []); scheduleRender(); } },
    pick(clientX, clientY) {
      if (!setRayFromClient(clientX, clientY)) return null;
      const hit = raycaster.intersectObjects(pickable, false)[0];
      if (!hit) return null;
      const { x, y, z } = hit.point, [cLon, lat] = unproject(x, z);
      return { longitude: MathUtils.euclideanModulo(cLon + 180, 360) - 180, latitude: lat, elevation: elevation(cLon, lat), point: { x, y, z } };
    },
    pickCountry(clientX, clientY) {
      if (!state.countries || !setRayFromClient(clientX, clientY)) return null;
      const hit = raycaster.intersectObjects(pickable, false)[0];
      if (!hit || hit.object !== objs.pickSurface) return null;
      const [lon, lat] = unproject(hit.point.x, hit.point.z);
      return state.countries.countryAt(lon, lat);
    },
    pickHolidaySanta(clientX, clientY) {
      if (!objs.holidaySanta3D || !setRayFromClient(clientX, clientY)) return null;
      if (raycaster.intersectObject(objs.holidaySanta3D.hitMesh, false).length > 0) return 'santa';
      const giftHits = objs.holidaySanta3D.getActiveGiftHitMeshes?.() ?? [];
      return giftHits.length && raycaster.intersectObjects(giftHits, false).length > 0 ? 'gift' : null;
    },
    projectHolidaySanta() {
      if (state.disposed || !objs.holidaySanta3D) return null;
      return projectWorldVec(objs.holidaySanta3D.getPosition(vecs.projected));
    },
    setActiveCountry(id) { if (state.activeCountry !== id && !state.disposed) { state.activeCountry = id; overlays.updateOutline(); scheduleRender(); } },
    focusCountry(id) {
      if (state.disposed) return;
      const nextId = id || null;
      if (state.focusedCountry === nextId && (nextId === null || state.zoomHasTarget)) return;
      state.focusedCountry = nextId;
      if (interactiveOrbit && state.focusedCountry) { state.orbitZoomTarget = 1; state.orbitPanTarget.set(0, 0); notifyOrbitIfChanged(); }
      if (state.focusedCountry) overlays.computeCountryFocus(state.focusedCountry);
      else {
        objs.focusBeacon.visible = false;
        if (reducedMotion.matches) { state.zoomBlend = 0; state.zoomHasTarget = false; state.zoomMoving = false; render(); }
        else { state.zoomMoving = state.zoomHasTarget; loop.startPlaneLoop(); }
      }
      overlays.updateOutline(); scheduleRender(); loop.startPlaneLoop();
    },
    getCountrySilhouette(id) {
      if (!state.countries || state.disposed) return '';
      if (!overlays.silhouetteCache.has(id)) overlays.silhouetteCache.set(id, countrySilhouette(state.countries.ringsFor(id), project));
      return overlays.silhouetteCache.get(id);
    },
    projectCountryPoint(longitude, latitude) {
      if (state.disposed || !Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
      const cLon = unwrapLongitude(longitude), [x, z] = project([cLon, latitude]);
      return projectWorldVec(vecs.projected.set(x, objs.sampleSurface(x, z) ?? modelHeight(cLon, latitude), z));
    },
    destroy() {
      if (state.disposed) return;
      state.disposed = true;
      delete canvas.__sapaWorldStats;
      pendingCountries.abort(); overlays.disposeCaches(); orbitCleanup?.(); loop.destroy();
      disposeWorldResources(objs, state, terrain, asiaMap);
    },
  };
}

export async function mountWorld(canvas, options = {}) {
  const mutePlane = Boolean(options?.mutePlane);
  const interactiveOrbit = Boolean(options?.interactiveOrbit);
  const holidaySanta = Boolean(options?.holidaySanta);
  const holidayAtmosphere = options?.holidayAtmosphere === undefined ? holidaySanta : Boolean(options.holidayAtmosphere);
  const cloudStyle = options?.cloudStyle === 'soft' ? 'soft' : 'volumetric';
  const onOrbitChange = typeof options?.onOrbitChange === 'function' ? options.onOrbitChange : null;
  const onZoomFrame = options?.onZoomFrame;
  const [shared, asiaMap] = await Promise.all([getSharedAsiaTerrainData(), loadSharedAsiaSurfaceTexture()]);
  const { elevation, modelHeight } = shared;
  const terrain = shared.buildTerrain();
  const objs = buildWorldSceneObjects(canvas, terrain, asiaMap, shared, holidaySanta, holidayAtmosphere, cloudStyle);
  const camera = new PerspectiveCamera(37.5, 1, 0.15, 156);
  const sideBySidePanorama = window.matchMedia('(min-width: 801px), (min-width: 641px) and (orientation: landscape)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const stops = cameraStops(terrain.bounds);
  const atlasStop = stops[stops.length - 1];
  const overviewDist = new Vector3(...atlasStop.eye).distanceTo(new Vector3(...atlasStop.focus));
  const vecs = {
    focus: new Vector3(), next: new Vector3(), relative: new Vector3(), projected: new Vector3(), drift: new Vector2(),
    zoomTargetFocus: new Vector3(), zoomTargetEye: new Vector3(), zoomCurrentFocus: new Vector3(), zoomCurrentEye: new Vector3(),
  };
  const initialGraphicsMode = options?.graphicsMode === 'hd' ? 'hd' : (options?.graphicsMode === 'lite' ? 'lite' : 'auto');
  const state = {
    activeCountry: null, focusedCountry: null, countries: null, allBordersGeometry: null, borderOpacityScale: 1,
    progress: 0, width: 1, height: 1, disposed: false, renderDirty: false, zoomBlend: 0, zoomHasTarget: false, zoomMoving: false,
    orbitYaw: 0, orbitYawTarget: 0, orbitPitch: 0, orbitPitchTarget: 0, orbitZoom: 1, orbitZoomTarget: 1,
    orbitPan: new Vector2(0, 0), orbitPanTarget: new Vector2(0, 0), lastOrbitModified: false,
    graphicsMode: initialGraphicsMode,
  };

  let skyRef = null;
  let dprCap = initialGraphicsMode === 'hd' ? 2.0 : (initialGraphicsMode === 'lite' ? 1.0 : 1.5);
  const render = () => renderWorldCameraFrame({ objs, state, stops, overviewDist, camera, sideBySidePanorama, interactiveOrbit, vecs });
  const resize = () => {
    if (state.disposed) return;
    state.width = Math.max(1, canvas.clientWidth); state.height = Math.max(1, canvas.clientHeight);
    const maxDpr = state.width >= 900 ? dprCap : Math.min(dprCap, 1.25);
    objs.renderer.setPixelRatio(Math.min(maxDpr, window.devicePixelRatio || 1));
    objs.renderer.setSize(state.width, state.height, false);
  };
  const applyGraphicsMode = mode => {
    if (state.disposed) return;
    const next = mode === 'hd' ? 'hd' : (mode === 'lite' ? 'lite' : 'auto');
    const isLite = next === 'lite';
    state.graphicsMode = next;
    dprCap = next === 'hd' ? 2.0 : (isLite ? 1.0 : 1.5);
    if (objs.cloudBank) objs.cloudBank.group.visible = !isLite;
    if (objs.holidaySnow3D) objs.holidaySnow3D.object.visible = !isLite;
    objs.sunlight.castShadow = !isLite;
    objs.renderer.shadowMap.enabled = !isLite;
    if (!isLite) objs.renderer.shadowMap.needsUpdate = true;
    objs.surfaceMaterial.needsUpdate = true;
    objs.baseMaterial.needsUpdate = true;
    resize();
    render();
  };
  const getRenderStats = () => ({
    ...objs.renderer.info.render,
    ...objs.renderer.info.memory,
    pixelRatio: objs.renderer.getPixelRatio(),
    graphicsMode: state.graphicsMode,
  });
  canvas.__sapaWorldStats = getRenderStats;
  const loop = createWorldAudioAndLoop({
    canvas, objs, state, vecs, camera, interactiveOrbit, mutePlane, reducedMotion, onZoomFrame, render,
    getSky: () => skyRef,
    onAdaptiveDownscale: step => { if (state.graphicsMode !== 'auto') return; dprCap = step >= 2 ? 1.0 : 1.25; resize(); },
  });
  const sky = createWorldSkyController({ objs, state, reducedMotion, render, startPlaneLoop: loop.startPlaneLoop });
  skyRef = sky;
  const overlays = createWorldOverlayManager({ objs, state, terrain, vecs, overviewDist, reducedMotion, render, startPlaneLoop: loop.startPlaneLoop });

  const isOrbitModified = () => Math.abs(state.orbitYawTarget) > 0.015 || Math.abs(state.orbitPitchTarget) > 0.015 || Math.abs(state.orbitZoomTarget - 1) > 0.025 || state.orbitPanTarget.lengthSq() > 0.04;
  const notifyOrbitIfChanged = () => { if (!onOrbitChange) return; const mod = isOrbitModified(); if (mod !== state.lastOrbitModified) { state.lastOrbitModified = mod; onOrbitChange(mod); } };
  const resetOrbit = (immediate = false) => {
    state.orbitYawTarget = state.orbitPitchTarget = 0; state.orbitZoomTarget = 1; state.orbitPanTarget.set(0, 0);
    if (immediate || reducedMotion.matches) { state.orbitYaw = state.orbitPitch = 0; state.orbitZoom = 1; state.orbitPan.set(0, 0); }
    notifyOrbitIfChanged(); render(); loop.startPlaneLoop();
  };
  const orbitCleanup = interactiveOrbit
    ? attachWorldOrbitControls({ canvas, state, panLimitX: objs.panLimitX, panLimitZ: objs.panLimitZ, reducedMotion, isOrbitModified, resetOrbit, notifyOrbitIfChanged, render, startPlaneLoop: loop.startPlaneLoop })
    : null;

  const pendingCountries = new AbortController();
  const countriesReady = fetch(countriesUrl, { signal: pendingCountries.signal })
    .then(r => { if (!r.ok) throw new Error('Peta negara Asia tidak dapat dimuat.'); return r.json(); })
    .then(data => {
      if (data.features?.length !== 48) throw new Error('Peta negara Asia belum lengkap.');
      if (state.disposed) return false;
      state.countries = createCountryIndex(data);
      overlays.updateOutline();
      overlays.syncConqueredPins();
      if (state.focusedCountry) overlays.computeCountryFocus(state.focusedCountry);
      setTimeout(() => { if (state.disposed) return; state.allBordersGeometry = buildAllCountryBorders(data, objs.sampleSurface); objs.allBorders.geometry = state.allBordersGeometry; objs.allBorders.visible = true; render(); }, 0);
      return true;
    }).catch(() => false);

  applyGraphicsMode(initialGraphicsMode); loop.startPlaneLoop();
  return createWorldPublicApi({
    canvas, objs, state, vecs, terrain, asiaMap, elevation, modelHeight, camera, interactiveOrbit,
    reducedMotion, pendingCountries, countriesReady, overlays, loop, sky, orbitCleanup, isOrbitModified,
    resetOrbit, notifyOrbitIfChanged, render, resize, setGraphicsMode: applyGraphicsMode, getRenderStats,
  });
}
