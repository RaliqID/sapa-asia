import {
  ACESFilmicToneMapping, BufferGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, HemisphereLight, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, Raycaster, Scene,
  ShapeUtils, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from './vendor/three.module.js';
import { coastSignature, terrainCaps } from './vendor/asia-relief-cap.mjs';
import { createCloudBank, createExpeditionPlane, createPropellerAudio } from './world-atmosphere.mjs';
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

function insideRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

function landContains(x, z, rings) {
  return insideRing(x, z, rings[0]) && !rings.slice(1).some(ring => insideRing(x, z, ring));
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
    // Store geographic coordinates normalized in uv1 for clean biome shading in shader.
    output.uv1s.push(longitude, latitude);
  }
  const faces = capView(encodedFaces);
  for (let offset = 0; offset < faces.byteLength; offset += 2) {
    const index = faces.getUint16(offset, true);
    if (index >= points.length) throw new Error('Indeks permukaan Asia tidak cocok.');
    output.indices.push(start + index);
  }
}

function averagedEdge(ring, index, direction) {
  const [x, z] = ring[index];
  const size = ring.length;
  for (let step = 1; step <= Math.min(9, size - 2); step++) {
    const point = ring[(index + size + direction * step) % size];
    if (Math.hypot(point[0] - x, point[1] - z) >= 0.18) return point;
  }
  return ring[(index + size + direction) % size];
}

function shoreDirection(ring, index, orientation) {
  const a = averagedEdge(ring, index, -1);
  const b = averagedEdge(ring, index, 1);
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = Math.hypot(dx, dz) || 1;
  return [-orientation * dz / length, orientation * dx / length];
}

function cliffColumn(rings, ringIndex, index, depth, modelHeight, orientation) {
  const ring = rings[ringIndex];
  const [x, z] = ring[index];
  const [dx, dz] = shoreDirection(ring, index, orientation);
  const [longitude, latitude] = unproject(x, z);
  const coastY = modelHeight(longitude, latitude);
  let inset = Math.min(0.08, depth * 0.18);
  for (const fraction of [0.5, 1]) {
    if (landContains(x + dx * inset * fraction, z + dz * inset * fraction, rings)) continue;
    inset = 0;
    break;
  }
  const footing = -depth;
  return sectionLevels.map(t => {
    const shrink = inset * t;
    const y = MathUtils.lerp(coastY, footing, t);
    return [x + dx * shrink, y, z + dz * shrink];
  });
}

function cliffColor(t) {
  const r = MathUtils.lerp(0.30, 0.13, t);
  const g = MathUtils.lerp(0.38, 0.21, t);
  const b = MathUtils.lerp(0.34, 0.18, t);
  return [r, g, b];
}

function appendCliff(output, rings, depth, modelHeight) {
  const floor = [];
  for (const [ringIndex, ring] of rings.entries()) {
    const area = ring.reduce((sum, [x, z], i) => {
      const [bx, bz] = ring[(i + 1) % ring.length];
      return sum + x * bz - bx * z;
    }, 0);
    const orientation = (Math.sign(area) || 1) * (ringIndex ? -1 : 1);
    const columns = ring.map((_, i) => cliffColumn(rings, ringIndex, i, depth, modelHeight, orientation));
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
    const [west, south, east, north] = shapeBounds(rings[0]);
    const span = (east - west) + (north - south);
    const depth = MathUtils.clamp(0.18 + span * 0.012, 0.20, 0.44);
    appendLand(land, rings, terrainCaps[islandIndex], modelHeight, elevation, elevationBounds);
    appendCliff(rock, rings, depth, modelHeight);
  }
  return {
    land: bufferGeometry(land),
    rock: bufferGeometry(rock),
    bounds: shapeBounds(ringsList.flat(2)),
  };
}

function drapedCountryOutline(rings, sampleSurface, lift = 0.032, stepSize = 0.072) {
  const segments = [];
  for (const ring of rings) {
    const points = ring.map(project);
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
  return drapedCountryOutline(allRings, sampleSurface, 0.018, 0.28);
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

function applyPlinthDetailShader(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vPlinthPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vPlinthPos = position;`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vPlinthPos;
float pHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float pNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(pHash(i), pHash(i + vec2(1.0, 0.0)), u.x),
    mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float band = pNoise(vec2((vPlinthPos.x + vPlinthPos.z) * 2.2, vPlinthPos.y * 18.0));
  float fine = pNoise(vec2((vPlinthPos.x - vPlinthPos.z) * 14.0, vPlinthPos.y * 28.0));
  float stoneShift = (band - 0.5) * 0.06 + (fine - 0.5) * 0.035;
  diffuseColor.rgb = clamp(diffuseColor.rgb + vec3(stoneShift, stoneShift * 0.96, stoneShift * 0.88), 0.0, 1.0);
}`);
  };
  material.customProgramCacheKey = () => 'sapa-asia-plinth-detail-v1';
}

export function projectAsiaCoords(longitude, latitude) {
  return project([longitude, latitude]);
}

let sharedTerrainPromise = null;

export function getSharedAsiaTerrainData() {
  if (!sharedTerrainPromise) {
    sharedTerrainPromise = readTerrain().then(data => {
      const elevation = sourceElevation(data);
      const modelHeight = (longitude, latitude) => 0.16 + Math.max(0, elevation(longitude, latitude)) * 0.00038;
      return {
        data,
        elevation,
        modelHeight,
        surfaceHref: surfaceUrl.href,
        buildTerrain: () => terrainGeometry(data.islands, modelHeight, elevation, data.bounds),
      };
    });
  }
  return sharedTerrainPromise;
}

export async function mountWorld(canvas, options = {}) {
  const mutePlane = Boolean(options?.mutePlane);
  const onZoomFrame = options?.onZoomFrame;
  const loader = new TextureLoader();
  const [shared, asiaMap] = await Promise.all([
    getSharedAsiaTerrainData(), loader.loadAsync(surfaceUrl.href),
  ]);
  const { elevation, modelHeight } = shared;
  const terrain = shared.buildTerrain();
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  asiaMap.colorSpace = SRGBColorSpace;
  asiaMap.flipY = false;
  asiaMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  asiaMap.needsUpdate = true;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setClearColor('#c2dad0', 0);
  const scene = new Scene();
  scene.fog = new Fog('#c2dad0', 46, 114);
  scene.add(new HemisphereLight('#ffffff', '#84a094', 0.96));
  const [bWest, bSouth, bEast, bNorth] = terrain.bounds;
  const bCenterX = (bWest + bEast) / 2;
  const bCenterZ = (bSouth + bNorth) / 2;
  const sunlight = new DirectionalLight('#fff6e5', 1.55);
  sunlight.position.set(bCenterX - 20, 36, bCenterZ + 22);
  sunlight.target.position.set(bCenterX, 0, bCenterZ);
  sunlight.castShadow = true;
  sunlight.shadow.mapSize.set(1024, 1024);
  sunlight.shadow.camera.near = 6;
  sunlight.shadow.camera.far = 84;
  const shadowSpan = Math.max(bEast - bWest, bNorth - bSouth) * 0.65;
  sunlight.shadow.camera.left = -shadowSpan;
  sunlight.shadow.camera.right = shadowSpan;
  sunlight.shadow.camera.top = shadowSpan;
  sunlight.shadow.camera.bottom = -shadowSpan;
  sunlight.shadow.bias = -0.0008;
  sunlight.shadow.normalBias = 0.035;
  scene.add(sunlight, sunlight.target);
  const fillLight = new DirectionalLight('#eef8f3', 0.35);
  fillLight.position.set(bCenterX + 14, 18, bCenterZ + 24);
  scene.add(fillLight);
  const surfaceMaterial = new MeshStandardMaterial({
    map: asiaMap,
    roughness: 0.88,
    metalness: 0.0,
    side: DoubleSide,
  });
  const baseMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.80,
    metalness: 0.02,
    side: DoubleSide,
  });
  applyPlinthDetailShader(baseMaterial);
  const surface = new Mesh(terrain.land, surfaceMaterial);
  surface.castShadow = true;
  surface.receiveShadow = true;
  const base = new Mesh(terrain.rock, baseMaterial);
  base.castShadow = true;
  base.receiveShadow = true;
  scene.add(surface, base);
  const camera = new PerspectiveCamera(37.5, 1, 0.15, 156);
  const sideBySidePanorama = window.matchMedia('(min-width: 801px), (min-width: 641px) and (orientation: landscape)');
  const stops = cameraStops(terrain.bounds);
  const focus = new Vector3(), next = new Vector3(), relative = new Vector3(), projected = new Vector3();
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const drift = new Vector2();
  const pickable = [surface, base];
  const cloudBank = createCloudBank(bCenterX, bCenterZ);
  const expeditionPlane = createExpeditionPlane(bCenterX, bCenterZ);
  const planeAudio = createPropellerAudio();
  const planePos = new Vector3();
  const planeNdc = new Vector3();
  scene.add(cloudBank.group, expeditionPlane.group);
  const sampleSurface = createSurfaceSampler(terrain.land.getAttribute('position'), terrain.land.index);
  const allBordersMaterial = new LineBasicMaterial({
    color: '#17342b',
    transparent: true,
    opacity: 0.40,
    fog: false,
    depthWrite: false,
  });
  const allBorders = new LineSegments(new BufferGeometry(), allBordersMaterial);
  allBorders.visible = false;
  allBorders.frustumCulled = false;
  allBorders.renderOrder = 1;
  scene.add(allBorders);
  const emptyBorders = allBorders.geometry;
  let allBordersGeometry = null;
  const outlineMaterial = new LineBasicMaterial({ color: '#ffba42', fog: false, toneMapped: false });
  const outlineCache = new Map();
  const silhouetteCache = new Map();
  const outline = new LineSegments(new BufferGeometry(), outlineMaterial);
  outline.visible = false;
  outline.frustumCulled = false;
  outline.renderOrder = 2;
  scene.add(outline);
  const emptyOutline = outline.geometry;
  let activeCountry = null;
  let focusedCountry = null;
  let countries = null;
  let progress = 0, width = 1, height = 1, disposed = false;
  let zoomBlend = 0;
  let zoomHasTarget = false;
  let zoomMoving = false;
  const zoomTargetFocus = new Vector3();
  const zoomTargetEye = new Vector3();
  const zoomCurrentFocus = new Vector3();
  const zoomCurrentEye = new Vector3();
  const countryBoxCache = new Map();
  const pendingCountries = new AbortController();
  const countriesReady = fetch(countriesUrl, { signal: pendingCountries.signal })
    .then(response => {
      if (!response.ok) throw new Error('Peta negara Asia tidak dapat dimuat.');
      return response.json();
    })
    .then(data => {
      if (data.features?.length !== 48) throw new Error('Peta negara Asia belum lengkap.');
      if (disposed) return false;
      countries = createCountryIndex(data);
      updateOutline();
      if (focusedCountry) computeCountryFocus(focusedCountry);
      setTimeout(() => {
        if (disposed) return;
        allBordersGeometry = buildAllCountryBorders(data, sampleSurface);
        allBorders.geometry = allBordersGeometry;
        allBorders.visible = true;
        render();
      }, 0);
      return true;
    })
    .catch(() => false);

  function getCountryBox(id) {
    if (!countries || !id) return null;
    if (countryBoxCache.has(id)) return countryBoxCache.get(id);
    const rings = countries.ringsFor(id);
    if (!rings.length) return null;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const ring of rings) {
      for (const coord of ring) {
        const [x, z] = project(coord);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
    }
    if (!Number.isFinite(minX)) return null;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;
    const cy = sampleSurface(cx, cz) ?? 0.25;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const box = { cx, cy, cz, spanX, spanZ };
    countryBoxCache.set(id, box);
    return box;
  }

  function computeCountryFocus(id) {
    const box = getCountryBox(id);
    if (!box) return false;
    const span = Math.max(box.spanX, box.spanZ * 1.15);
    const dist = MathUtils.clamp(span * 2.05 + 4.8, 5.6, 21.5);
    zoomTargetFocus.set(box.cx, box.cy, box.cz);
    zoomTargetEye.set(box.cx, box.cy + dist * 0.88, box.cz + dist * 0.74);
    if (!zoomHasTarget) {
      zoomCurrentFocus.copy(zoomTargetFocus);
      zoomCurrentEye.copy(zoomTargetEye);
      zoomHasTarget = true;
    }
    if (reducedMotion.matches) {
      zoomCurrentFocus.copy(zoomTargetFocus);
      zoomCurrentEye.copy(zoomTargetEye);
      zoomBlend = 1;
      render();
    } else {
      zoomMoving = true;
      startPlaneLoop();
    }
    return true;
  }

  function updateOutline() {
    outline.visible = false;
    outline.geometry = emptyOutline;
    if (!activeCountry || !countries || disposed) return;
    let geometry = outlineCache.get(activeCountry);
    if (geometry) {
      outlineCache.delete(activeCountry);
    } else {
      const rings = countries.ringsFor(activeCountry);
      if (!rings.length) return;
      geometry = drapedCountryOutline(rings, sampleSurface);
    }
    outlineCache.set(activeCountry, geometry);
    if (outlineCache.size > 8) {
      const oldest = outlineCache.keys().next().value;
      outlineCache.get(oldest).dispose();
      outlineCache.delete(oldest);
    }
    outline.geometry = geometry;
    outline.visible = true;
  }

  function surfaceHit(clientX, clientY) {
    if (disposed) return null;
    const rect = canvas.getBoundingClientRect();
    if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom
      || rect.width < 1 || rect.height < 1) return null;
    pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObjects(pickable, false)[0] ?? null;
  }

  function render() {
    if (disposed) return;
    const i = Math.max(0, stops.findIndex(shot => shot.at >= progress) - 1);
    const from = stops[i], to = stops[i + 1];
    const t = MathUtils.smoothstep(progress, from.at, to.at);
    focus.set(...from.focus).lerp(next.set(...to.focus), t);
    camera.position.set(...from.eye).lerp(next.set(...to.eye), t);
    const aspect = width / height;
    const intro = 1 - MathUtils.smoothstep(progress, 0.07, 0.34);
    const parallax = 1 - MathUtils.smoothstep(progress, 0.42, 0.65);
    const desktop = MathUtils.smoothstep(width, 760, 1280);
    const tablet = MathUtils.smoothstep(width, 420, 720);
    const sideBySide = sideBySidePanorama.matches;
    const panoramaDistance = Math.max(1.055, (sideBySide ? 1.98 : 1.19) / aspect);
    const atlasDistance = Math.max(1, 1.17 / aspect);
    const atlas = MathUtils.smoothstep(progress, 0.78, 1);
    const portraitFit = 1 + (panoramaDistance - 1) * intro + (atlasDistance - 1) * atlas;
    const countryZoom = zoomHasTarget ? zoomBlend : 0;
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

    const panoramaX = sideBySide ? 0.177 : -0.05;
    const shortPortrait = MathUtils.smoothstep(aspect, 0.81, 1) * 0.11
      + (1 - MathUtils.smoothstep(height, 550, 690)) * 0.03;
    const panoramaY = sideBySide ? -0.08 : MathUtils.lerp(0.043, 0.008, tablet) + shortPortrait;
    const frameX = width * (panoramaX * intro + 0.008 * drift.x * parallax);
    const frameY = height * (panoramaY * intro + 0.006 * drift.y * parallax);
    const zoomShiftX = width * 0.145 * desktop * countryZoom;
    const zoomShiftY = height * 0.155 * (1 - desktop) * countryZoom;
    camera.setViewOffset(width, height, -frameX + zoomShiftX, -frameY + zoomShiftY, width, height);
    scene.fog.near = 38 * effectiveFit;
    scene.fog.far = 102 * effectiveFit;
    camera.lookAt(focus);
    cloudBank.setProgress(progress);
    expeditionPlane.group.visible = progress < panoramaPlaneEnd;
    if (allBordersGeometry) {
      allBordersMaterial.opacity = MathUtils.lerp(0.24, 0.44, MathUtils.smoothstep(progress, 0.72, 1));
    }
    renderer.render(scene, camera);
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const audioBtn = mutePlane ? null : document.getElementById('plane-audio-btn');
  const audioLabel = audioBtn?.querySelector('.hud-audio-label');
  let planeVisible = true;
  let planeRaf = 0;
  let lastPlaneNow = 0;

  function syncAudioButton() {
    if (!audioBtn) return;
    const on = planeAudio.isActive();
    audioBtn.setAttribute('aria-pressed', String(on));
    audioBtn.setAttribute('aria-label', on ? 'Matikan suara baling-baling pesawat' : 'Nyalakan suara baling-baling pesawat');
    if (audioLabel) audioLabel.textContent = on ? 'Suara aktif' : 'Suara pesawat';
  }

  function updatePlaneAudioSpatial() {
    if (!planeAudio.isActive()) return;
    expeditionPlane.getPosition(planePos);
    planeNdc.copy(planePos).project(camera);
    const dist = camera.position.distanceTo(planePos);
    const proximity = MathUtils.clamp(1 - (dist - 16) / 36, 0.15, 1);
    const scrollFade = 1 - MathUtils.smoothstep(progress, 0.26, panoramaPlaneEnd);
    const visibleFactor = planeVisible && !document.hidden ? scrollFade : 0;
    planeAudio.updateSpatial({
      pan: planeNdc.x * 0.82,
      proximity,
      visibleFactor,
    });
  }

  async function toggleAudio() {
    if (planeAudio.isActive()) {
      planeAudio.disable(true);
    } else {
      await planeAudio.enable(true);
      updatePlaneAudioSpatial();
    }
    syncAudioButton();
  }
  audioBtn?.addEventListener('click', toggleAudio);

  function onVisibilityChange() {
    updatePlaneAudioSpatial();
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  function stepCountryZoom(amount) {
    const targetBlend = focusedCountry && zoomHasTarget ? 1 : 0;
    if (zoomHasTarget) {
      zoomCurrentFocus.lerp(zoomTargetFocus, amount);
      zoomCurrentEye.lerp(zoomTargetEye, amount);
    }
    zoomBlend += (targetBlend - zoomBlend) * amount;
    if (Math.abs(targetBlend - zoomBlend) < 0.001) {
      zoomBlend = targetBlend;
      if (targetBlend === 0) {
        zoomHasTarget = false;
        zoomMoving = false;
      } else if (zoomCurrentFocus.distanceToSquared(zoomTargetFocus) < 0.000001
        && zoomCurrentEye.distanceToSquared(zoomTargetEye) < 0.000001) {
        zoomCurrentFocus.copy(zoomTargetFocus);
        zoomCurrentEye.copy(zoomTargetEye);
        zoomMoving = false;
      }
    }
  }

  function tickPlane(now) {
    planeRaf = 0;
    if (disposed || !planeVisible || reducedMotion.matches) return;
    const dt = lastPlaneNow ? Math.max(0, (now - lastPlaneNow) / 1000) : 0.016;
    lastPlaneNow = now;
    if (progress < panoramaPlaneEnd) expeditionPlane.update(Math.min(0.06, dt));
    const zoomChanged = zoomMoving;
    if (zoomChanged) stepCountryZoom(1 - Math.exp(-dt * 5.8));
    render();
    if (zoomChanged) onZoomFrame?.();
    updatePlaneAudioSpatial();
    if (progress < panoramaPlaneEnd || zoomMoving) planeRaf = requestAnimationFrame(tickPlane);
  }

  function startPlaneLoop() {
    if (!disposed && planeVisible && !reducedMotion.matches && !planeRaf
      && (progress < panoramaPlaneEnd || zoomMoving)) {
      lastPlaneNow = 0;
      planeRaf = requestAnimationFrame(tickPlane);
    }
  }

  const planeObserver = new IntersectionObserver(
    (entries) => {
      planeVisible = entries.some((e) => e.isIntersecting);
      if (planeVisible) {
        startPlaneLoop();
        updatePlaneAudioSpatial();
      } else {
        if (planeRaf) {
          cancelAnimationFrame(planeRaf);
          planeRaf = 0;
        }
        planeAudio.updateSpatial({ visibleFactor: 0 });
      }
    },
    { rootMargin: '0px' },
  );
  planeObserver.observe(canvas);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      if (planeRaf) {
        cancelAnimationFrame(planeRaf);
        planeRaf = 0;
      }
      planeAudio.disable(false);
      syncAudioButton();
      if (zoomMoving) {
        stepCountryZoom(1);
        render();
        onZoomFrame?.();
      }
    } else {
      startPlaneLoop();
    }
  });

  function resize() {
    if (disposed) return;
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
  }

  resize();
  render();
  startPlaneLoop();
  return {
    setProgress(value, offsetX = 0, offsetY = 0) {
      progress = MathUtils.clamp(value, 0, 1);
      drift.set(offsetX, offsetY);
      render();
      updatePlaneAudioSpatial();
      startPlaneLoop();
    },
    resize,
    countriesReady,
    pick(clientX, clientY) {
      const hit = surfaceHit(clientX, clientY);
      if (!hit) return null;
      const { x, y, z } = hit.point;
      const [continuousLongitude, latitude] = unproject(x, z);
      const longitude = MathUtils.euclideanModulo(continuousLongitude + 180, 360) - 180;
      return { longitude, latitude, elevation: elevation(continuousLongitude, latitude), point: { x, y, z } };
    },
    pickCountry(clientX, clientY) {
      if (!countries) return null;
      const hit = surfaceHit(clientX, clientY);
      if (!hit || hit.object !== surface) return null;
      const [longitude, latitude] = unproject(hit.point.x, hit.point.z);
      return countries.countryAt(longitude, latitude);
    },
    setActiveCountry(id) {
      if (activeCountry === id || disposed) return;
      activeCountry = id;
      updateOutline();
      render();
    },
    focusCountry(id) {
      if (disposed) return;
      const nextId = id || null;
      if (focusedCountry === nextId && (nextId === null || zoomHasTarget)) return;
      focusedCountry = nextId;
      if (focusedCountry) {
        computeCountryFocus(focusedCountry);
      } else if (reducedMotion.matches) {
        zoomBlend = 0;
        zoomHasTarget = false;
        zoomMoving = false;
        render();
      } else {
        zoomMoving = zoomHasTarget;
        startPlaneLoop();
      }
    },
    getCountrySilhouette(id) {
      if (!countries || disposed) return '';
      if (!silhouetteCache.has(id)) silhouetteCache.set(id, countrySilhouette(countries.ringsFor(id), project));
      return silhouetteCache.get(id);
    },
    projectCountryPoint(longitude, latitude) {
      if (disposed || !Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
      const continuousLongitude = unwrapLongitude(longitude);
      const [x, z] = project([continuousLongitude, latitude]);
      // Small islands can be absent from the terrain mask while still requiring a pin.
      const y = sampleSurface(x, z) ?? modelHeight(continuousLongitude, latitude);
      projected.set(x, y, z).project(camera);
      if (Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z)) > 1) return null;
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + (projected.x + 1) * rect.width / 2, y: rect.top + (1 - projected.y) * rect.height / 2 };
    },
    destroy() {
      if (disposed) return;
      disposed = true;
      pendingCountries.abort();
      for (const geometry of outlineCache.values()) geometry.dispose();
      emptyOutline.dispose();
      outlineMaterial.dispose();
      allBordersGeometry?.dispose();
      emptyBorders.dispose();
      allBordersMaterial.dispose();
      if (planeRaf) cancelAnimationFrame(planeRaf);
      planeObserver.disconnect();
      audioBtn?.removeEventListener('click', toggleAudio);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cloudBank.dispose();
      expeditionPlane.dispose();
      planeAudio.dispose();
      terrain.land.dispose();
      terrain.rock.dispose();
      surfaceMaterial.dispose();
      baseMaterial.dispose();
      asiaMap.dispose();
      renderer.dispose();
    },
  };
}
