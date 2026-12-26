import {
  ACESFilmicToneMapping, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera,
  Raycaster, RingGeometry, Scene, ShapeUtils, SphereGeometry, SRGBColorSpace, TextureLoader,
  Vector2, Vector3, WebGLRenderer,
} from './vendor/three.module.js';
import { coastSignature, terrainCaps } from './vendor/asia-relief-cap.mjs';
import { createCloudBank, createExpeditionPlane, createPropellerAudio } from './world-atmosphere.mjs';
import { createLivingEcosystem } from './world-ecosystem.mjs';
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
    // Sleek uniform architectural relief plinth shared across the continent and every island
    const depth = 0.02;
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
  float band = pNoise(vec2((vPlinthPos.x + vPlinthPos.z) * 1.4, vPlinthPos.y * 26.0));
  float stoneShift = (band - 0.5) * 0.032;
  diffuseColor.rgb = clamp(diffuseColor.rgb + vec3(stoneShift, stoneShift * 0.97, stoneShift * 0.90), 0.0, 1.0);
}`);
  };
  material.customProgramCacheKey = () => 'sapa-asia-plinth-detail-v1';
}

function applyContinentSnowShader(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vSnowPos;
varying vec3 vSnowNormal;
float svHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float svNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(svHash(i), svHash(i + vec2(1.0, 0.0)), u.x),
    mix(svHash(i + vec2(0.0, 1.0)), svHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSnowPos = position;
vSnowNormal = normalize(normal);
{
  // Tasteful snow thickness only on high alpine peaks & far northern Siberian rim
  float svBroad = svNoise(position.xz * 0.48 + vec2(3.1, -1.4)) * 0.62
    + svNoise(position.xz * 1.25 + vec2(-2.2, 4.7)) * 0.38;
  float svElev = smoothstep(0.56, 1.05, position.y);
  float svNorth = smoothstep(-3.8, -6.8, position.z) * smoothstep(0.42, 0.78, svBroad);
  float svSlope = smoothstep(0.48, 0.88, vSnowNormal.y);
  float svDepth = clamp(max(svElev, svNorth * 0.85), 0.0, 1.0);
  svDepth = smoothstep(0.32, 0.82, svDepth) * svSlope;
  float svCoastGuard = smoothstep(0.165, 0.22, position.y);
  transformed.y += svDepth * (0.015 + 0.045 * svCoastGuard);
}`);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vSnowPos;
varying vec3 vSnowNormal;
float sHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float sNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(sHash(i), sHash(i + vec2(1.0, 0.0)), u.x),
    mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}
float sFbm(vec2 p) {
  float v = 0.0;
  float a = 0.52;
  for (int i = 0; i < 4; i++) {
    v += a * sNoise(p);
    p *= 2.06;
    a *= 0.5;
  }
  return v;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float nBroad = sFbm(vSnowPos.xz * 0.48 + vec2(4.2, -1.7));
  float nDrift = sFbm(vSnowPos.xz * vec2(1.45, 2.45) + vec2(nBroad * 1.1, -0.8));
  float nGlint = sNoise(vSnowPos.xz * 7.5);
  float elevMask = smoothstep(0.54, 1.02, vSnowPos.y);
  float northRim = smoothstep(-3.6, -6.7, vSnowPos.z) * smoothstep(0.40, 0.76, nBroad);
  float slopeMask = smoothstep(0.46, 0.86, vSnowNormal.y);
  float snowCover = clamp(max(elevMask * 1.05, northRim * 0.88) + (nBroad - 0.52) * 0.24 * step(0.12, max(elevMask, northRim)), 0.0, 1.0);
  snowCover = smoothstep(0.24, 0.76, snowCover) * slopeMask;
  vec3 snowShadow = vec3(0.82, 0.88, 0.94);
  vec3 snowCrest = vec3(0.98, 0.99, 1.0);
  vec3 snowRgb = mix(snowShadow, snowCrest, smoothstep(0.26, 0.78, nDrift * 0.82 + nGlint * 0.18));
  diffuseColor.rgb = mix(diffuseColor.rgb, snowRgb, snowCover * 0.78);
}`);
  };
  material.customProgramCacheKey = () => 'sapa-asia-continent-snow-v3';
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
  const interactiveOrbit = Boolean(options?.interactiveOrbit);
  const holidaySanta = Boolean(options?.holidaySanta);
  const onOrbitChange = typeof options?.onOrbitChange === 'function' ? options.onOrbitChange : null;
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
  const hemiLight = new HemisphereLight('#ffffff', '#84a094', 0.96);
  scene.add(hemiLight);
  const [bWest, bSouth, bEast, bNorth] = terrain.bounds;
  const bCenterX = (bWest + bEast) / 2;
  const bCenterZ = (bSouth + bNorth) / 2;
  const sunlight = new DirectionalLight('#fff6e5', 1.55);
  sunlight.position.set(bCenterX + 18, 34, bCenterZ + 18);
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
  if (holidaySanta) applyContinentSnowShader(surfaceMaterial);
  const baseMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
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
  const ecosystem = createLivingEcosystem({
    project,
    sampleSurface,
    modelHeight,
    bounds: terrain.bounds,
  });
  scene.add(ecosystem.group);
  const holidaySanta3D = holidaySanta ? createHolidaySanta3D(bCenterX, bCenterZ, { sampleSurface }) : null;
  if (holidaySanta3D) scene.add(holidaySanta3D.group);
  const holidaySnow3D = holidaySanta ? createHolidaySnow3D(terrain.bounds, { sampleSurface, project }) : null;
  if (holidaySnow3D) scene.add(holidaySnow3D.object);
  const celestial3D = holidaySanta ? createCelestialSystem3D(bCenterX, bCenterZ) : null;
  if (celestial3D) scene.add(celestial3D.group);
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
  const outlineMaterial = new LineBasicMaterial({ color: '#fff0a6', fog: false, toneMapped: false });
  const outlineCache = new Map();
  const fillCache = new Map();
  const silhouetteCache = new Map();
  const outline = new LineSegments(new BufferGeometry(), outlineMaterial);
  outline.visible = false;
  outline.frustumCulled = false;
  outline.renderOrder = 3;
  scene.add(outline);
  const emptyOutline = outline.geometry;

  // Terrain-hugging glowing territory overlay for unmistakable country selection
  const fillMaterial = new MeshBasicMaterial({
    color: '#ffcf5c',
    transparent: true,
    opacity: 0.36,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const countryFill = new Mesh(new BufferGeometry(), fillMaterial);
  countryFill.visible = false;
  countryFill.frustumCulled = false;
  countryFill.renderOrder = 2;
  scene.add(countryFill);
  const emptyFill = countryFill.geometry;

  // 3D Location Beacon + Pulsing Ring on focused country
  const focusBeacon = new Group();
  focusBeacon.visible = false;
  focusBeacon.renderOrder = 4;
  const beaconStem = new Mesh(
    new CylinderGeometry(0.032, 0.016, 0.72, 10),
    new MeshBasicMaterial({ color: '#fff3b8', fog: false, toneMapped: false }),
  );
  beaconStem.position.y = 0.36;
  const beaconHead = new Mesh(
    new SphereGeometry(0.115, 16, 12),
    new MeshBasicMaterial({ color: '#ffb703', fog: false, toneMapped: false }),
  );
  beaconHead.position.y = 0.74;
  const beaconRingMat = new MeshBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.85,
    side: DoubleSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const beaconRing = new Mesh(new RingGeometry(0.22, 0.34, 32), beaconRingMat);
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.055;
  focusBeacon.add(beaconStem, beaconHead, beaconRing);
  scene.add(focusBeacon);

  // Permanent 3D Golden Passport Monument Pins for countries conquered in Quest!
  const conqueredPinsGroup = new Group();
  conqueredPinsGroup.name = 'Quest Conquered Golden Medals';
  scene.add(conqueredPinsGroup);
  const conqueredPinStemGeo = new CylinderGeometry(0.022, 0.012, 0.44, 8);
  const conqueredPinHeadGeo = new SphereGeometry(0.095, 14, 10);
  const conqueredPinHaloGeo = new RingGeometry(0.14, 0.21, 24);
  const conqueredPinStemMat = new MeshStandardMaterial({ color: '#e5b14c', roughness: 0.24, metalness: 0.72 });
  const conqueredPinHeadMat = new MeshStandardMaterial({
    color: '#ffd666',
    emissive: '#b8720c',
    emissiveIntensity: 0.42,
    roughness: 0.20,
    metalness: 0.65,
  });
  const conqueredPinHaloMat = new MeshBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.72,
    side: DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  let pendingConqueredIds = [];

  function syncConqueredPins() {
    while (conqueredPinsGroup.children.length) {
      conqueredPinsGroup.remove(conqueredPinsGroup.children[0]);
    }
    if (!countries || !pendingConqueredIds.length) return;
    for (const cid of pendingConqueredIds) {
      const box = getCountryBox(cid);
      if (!box) continue;
      const pin = new Group();
      pin.position.set(box.cx, box.cy + 0.02, box.cz);

      const stem = new Mesh(conqueredPinStemGeo, conqueredPinStemMat);
      stem.position.y = 0.22;
      const head = new Mesh(conqueredPinHeadGeo, conqueredPinHeadMat);
      head.position.y = 0.46;
      const halo = new Mesh(conqueredPinHaloGeo, conqueredPinHaloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.03;
      pin.add(stem, head, halo);
      conqueredPinsGroup.add(pin);
    }
  }

  const atlasStop = stops[stops.length - 1];
  const overviewDist = new Vector3(...atlasStop.eye).distanceTo(new Vector3(...atlasStop.focus));

  // Pre-indexed terrain land triangles for fast per-country territory fill
  const landPosAttr = terrain.land.getAttribute('position');
  const landIndexAttr = terrain.land.index;

  function buildCountryFillGeometry(id, box) {
    if (!countries || !landPosAttr || !landIndexAttr || !box) return emptyFill;
    const verts = [];
    const pad = 0.55;
    const minX = box.allMinX - pad, maxX = box.allMaxX + pad;
    const minZ = box.allMinZ - pad, maxZ = box.allMaxZ + pad;

    for (let i = 0; i < landIndexAttr.count; i += 3) {
      const a = landIndexAttr.getX(i);
      const b = landIndexAttr.getX(i + 1);
      const c = landIndexAttr.getX(i + 2);
      const ax = landPosAttr.getX(a), ay = landPosAttr.getY(a), az = landPosAttr.getZ(a);
      const bx = landPosAttr.getX(b), by = landPosAttr.getY(b), bz = landPosAttr.getZ(b);
      const cx = landPosAttr.getX(c), cy = landPosAttr.getY(c), cz = landPosAttr.getZ(c);
      const mx = (ax + bx + cx) / 3;
      const mz = (az + bz + cz) / 3;
      if (mx < minX || mx > maxX || mz < minZ || mz > maxZ) continue;
      const [lon, lat] = unproject(mx, mz);
      if (countries.containsCountry(id, lon, lat)) {
        verts.push(
          ax, ay + 0.036, az,
          bx, by + 0.036, bz,
          cx, cy + 0.036, cz,
        );
      }
    }
    const geometry = new BufferGeometry();
    if (verts.length) {
      geometry.setAttribute('position', new Float32BufferAttribute(verts, 3));
    }
    return geometry;
  }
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

  // Bounded 3D Diorama Orbit, Pan & Zoom state (enabled in Dashboard Atlas via interactiveOrbit)
  let orbitYaw = 0;
  let orbitYawTarget = 0;
  let orbitPitch = 0;
  let orbitPitchTarget = 0;
  let orbitZoom = 1;
  let orbitZoomTarget = 1;
  const orbitPan = new Vector2(0, 0);
  const orbitPanTarget = new Vector2(0, 0);
  let lastOrbitModified = false;
  const panLimitX = (bEast - bWest) * 0.42;
  const panLimitZ = (bNorth - bSouth) * 0.42;
  const MIN_POLAR = MathUtils.degToRad(18);
  const MAX_POLAR = MathUtils.degToRad(69);

  function isOrbitModified() {
    return (
      Math.abs(orbitYawTarget) > 0.015
      || Math.abs(orbitPitchTarget) > 0.015
      || Math.abs(orbitZoomTarget - 1) > 0.025
      || orbitPanTarget.lengthSq() > 0.04
    );
  }

  function isOrbitSettling() {
    if (!interactiveOrbit) return false;
    return (
      Math.abs(orbitYawTarget - orbitYaw) > 0.0004
      || Math.abs(orbitPitchTarget - orbitPitch) > 0.0004
      || Math.abs(orbitZoomTarget - orbitZoom) > 0.0004
      || orbitPan.distanceToSquared(orbitPanTarget) > 0.00001
    );
  }

  function notifyOrbitIfChanged() {
    if (!onOrbitChange) return;
    const mod = isOrbitModified();
    if (mod !== lastOrbitModified) {
      lastOrbitModified = mod;
      onOrbitChange(mod);
    }
  }

  function resetOrbit(immediate = false) {
    orbitYawTarget = 0;
    orbitPitchTarget = 0;
    orbitZoomTarget = 1;
    orbitPanTarget.set(0, 0);
    if (immediate || reducedMotion.matches) {
      orbitYaw = 0;
      orbitPitch = 0;
      orbitZoom = 1;
      orbitPan.set(0, 0);
    }
    notifyOrbitIfChanged();
    render();
    startPlaneLoop();
  }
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
      syncConqueredPins();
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
    const polygons = countries.polygonsFor ? countries.polygonsFor(id) : [];
    const rings = polygons.length ? polygons.map(p => p.outer) : countries.ringsFor(id);
    if (!rings.length) return null;

    let allMinX = Infinity, allMaxX = -Infinity, allMinZ = Infinity, allMaxZ = -Infinity;
    const parts = [];
    let largestArea = 0;

    for (const ring of rings) {
      let rMinX = Infinity, rMaxX = -Infinity, rMinZ = Infinity, rMaxZ = -Infinity;
      let area2 = 0;
      let prevX = 0, prevZ = 0;
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = project(ring[i]);
        if (x < rMinX) rMinX = x;
        if (x > rMaxX) rMaxX = x;
        if (z < rMinZ) rMinZ = z;
        if (z > rMaxZ) rMaxZ = z;
        if (x < allMinX) allMinX = x;
        if (x > allMaxX) allMaxX = x;
        if (z < allMinZ) allMinZ = z;
        if (z > allMaxZ) allMaxZ = z;
        if (i > 0) area2 += prevX * z - x * prevZ;
        prevX = x;
        prevZ = z;
      }
      const area = Math.abs(area2) * 0.5;
      if (area > largestArea) largestArea = area;
      parts.push({ minX: rMinX, maxX: rMaxX, minZ: rMinZ, maxZ: rMaxZ, area });
    }
    if (!Number.isFinite(allMinX)) return null;

    // Filter out tiny distant outlier specks so China/Indonesia/Japan stay centered on main landmasses
    const mainParts = parts.filter(p => p.area >= largestArea * 0.045);
    const chosen = mainParts.length ? mainParts : parts;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    let sumArea = 0, weightedX = 0, weightedZ = 0;
    for (const p of chosen) {
      if (p.minX < minX) minX = p.minX;
      if (p.maxX > maxX) maxX = p.maxX;
      if (p.minZ < minZ) minZ = p.minZ;
      if (p.maxZ > maxZ) maxZ = p.maxZ;
      const w = Math.max(p.area, 1e-4);
      sumArea += w;
      weightedX += ((p.minX + p.maxX) * 0.5) * w;
      weightedZ += ((p.minZ + p.maxZ) * 0.5) * w;
    }

    const cx = sumArea > 0 ? weightedX / sumArea : (minX + maxX) * 0.5;
    const cz = sumArea > 0 ? weightedZ / sumArea : (minZ + maxZ) * 0.5;
    const cy = sampleSurface(cx, cz) ?? 0.35;
    const spanX = maxX - minX;
    const spanZ = maxZ - minZ;
    const box = { cx, cy, cz, spanX, spanZ, allMinX, allMaxX, allMinZ, allMaxZ };
    countryBoxCache.set(id, box);
    return box;
  }

  function computeCountryFocus(id) {
    const box = getCountryBox(id);
    if (!box) return false;
    const span = Math.max(box.spanX, box.spanZ * 1.12);
    // Strictly closer than the Asia overview camera so selecting ANY country always zooms IN!
    const maxDist = Math.min(13.2, overviewDist * 0.56);
    const dist = MathUtils.clamp(span * 1.02 + 3.6, 4.8, maxDist);
    zoomTargetFocus.set(box.cx, box.cy, box.cz);
    zoomTargetEye.set(box.cx, box.cy + dist * 0.86, box.cz + dist * 0.72);
    focusBeacon.position.set(box.cx, box.cy, box.cz);
    const beaconScale = MathUtils.clamp(dist / 9.2, 0.72, 1.35);
    focusBeacon.scale.setScalar(beaconScale);
    focusBeacon.visible = true;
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
    countryFill.visible = false;
    countryFill.geometry = emptyFill;
    const targetId = activeCountry || focusedCountry;
    if (!targetId || !countries || disposed) return;

    let geometry = outlineCache.get(targetId);
    if (geometry) {
      outlineCache.delete(targetId);
    } else {
      const rings = countries.ringsFor(targetId);
      if (!rings.length) return;
      geometry = drapedCountryOutline(rings, sampleSurface);
    }
    outlineCache.set(targetId, geometry);
    if (outlineCache.size > 10) {
      const oldest = outlineCache.keys().next().value;
      outlineCache.get(oldest).dispose();
      outlineCache.delete(oldest);
    }
    outline.geometry = geometry;
    outline.visible = true;

    let fillGeom = fillCache.get(targetId);
    if (fillGeom) {
      fillCache.delete(targetId);
    } else {
      fillGeom = buildCountryFillGeometry(targetId, getCountryBox(targetId));
    }
    fillCache.set(targetId, fillGeom);
    if (fillCache.size > 10) {
      const oldest = fillCache.keys().next().value;
      const oldGeom = fillCache.get(oldest);
      if (oldGeom !== emptyFill) oldGeom.dispose();
      fillCache.delete(oldest);
    }
    if (fillGeom.attributes.position?.count > 0) {
      countryFill.geometry = fillGeom;
      fillMaterial.opacity = focusedCountry === targetId ? 0.42 : 0.24;
      countryFill.visible = true;
    }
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

    if (interactiveOrbit) {
      const panWeight = 1 - countryZoom;
      focus.x += orbitPan.x * panWeight;
      focus.z += orbitPan.y * panWeight;
      relative.copy(camera.position).sub(focus);
      const baseRadius = Math.max(0.5, relative.length());
      const basePolar = Math.acos(MathUtils.clamp(relative.y / baseRadius, -1, 1));
      const baseAzimuth = Math.atan2(relative.x, relative.z);
      const polar = MathUtils.clamp(basePolar + orbitPitch, MIN_POLAR, MAX_POLAR);
      const azimuth = baseAzimuth + orbitYaw;
      const minRadius = MathUtils.lerp(4.6, 2.6, countryZoom);
      const maxRadius = MathUtils.lerp(overviewDist * 1.18, overviewDist * 0.82, countryZoom);
      const radius = MathUtils.clamp(baseRadius * orbitZoom, minRadius, maxRadius);
      camera.position.set(
        focus.x + radius * Math.sin(polar) * Math.sin(azimuth),
        focus.y + radius * Math.cos(polar),
        focus.z + radius * Math.sin(polar) * Math.cos(azimuth),
      );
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
    const orbitFogScale = interactiveOrbit ? MathUtils.clamp(orbitZoom, 0.55, 1.25) : 1;
    scene.fog.near = 38 * effectiveFit * orbitFogScale;
    scene.fog.far = 102 * effectiveFit * orbitFogScale;
    camera.lookAt(focus);
    cloudBank.setProgress(progress);
    expeditionPlane.group.visible = progress < panoramaPlaneEnd;
    const visualZoom = MathUtils.clamp(Math.max(countryZoom, interactiveOrbit ? (1 - orbitZoom) * 1.1 : 0), 0, 1);
    ecosystem.setContext({ progress, countryZoom: visualZoom });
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

  let externalAudioMuted = false;

  function updatePlaneAudioSpatial() {
    if (!planeAudio.isActive()) return;
    expeditionPlane.getPosition(planePos);
    planeNdc.copy(planePos).project(camera);
    const dist = camera.position.distanceTo(planePos);
    const proximity = MathUtils.clamp(1 - (dist - 14) / 38, 0.22, 1);
    const scrollFade = interactiveOrbit ? 0.92 : (1 - MathUtils.smoothstep(progress, 0.26, panoramaPlaneEnd));
    const visibleFactor = planeVisible && !document.hidden && !externalAudioMuted ? scrollFade : 0;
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

  // Unlock soft propeller hum automatically on the visitor's first interaction over the hero/atlas
  function unlockAudioOnGesture() {
    if (mutePlane || disposed || reducedMotion.matches || planeAudio.isUserMuted() || !planeVisible || externalAudioMuted) return;
    planeAudio.enable(false).then((started) => {
      if (started) {
        updatePlaneAudioSpatial();
        syncAudioButton();
        window.removeEventListener('pointerdown', unlockAudioOnGesture);
        window.removeEventListener('keydown', unlockAudioOnGesture);
        window.removeEventListener('wheel', unlockAudioOnGesture);
      }
    });
  }
  window.addEventListener('pointerdown', unlockAudioOnGesture, { passive: true });
  window.addEventListener('keydown', unlockAudioOnGesture, { passive: true });
  window.addEventListener('wheel', unlockAudioOnGesture, { passive: true });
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

  function stepOrbit(dt) {
    if (!interactiveOrbit) return;
    const ok = dt === Infinity ? 1 : (1 - Math.exp(-Math.min(dt, 0.1) * 8.5));
    orbitYaw += (orbitYawTarget - orbitYaw) * ok;
    orbitPitch += (orbitPitchTarget - orbitPitch) * ok;
    orbitZoom += (orbitZoomTarget - orbitZoom) * ok;
    orbitPan.lerp(orbitPanTarget, ok);
    if (Math.abs(orbitYawTarget - orbitYaw) <= 0.0004) orbitYaw = orbitYawTarget;
    if (Math.abs(orbitPitchTarget - orbitPitch) <= 0.0004) orbitPitch = orbitPitchTarget;
    if (Math.abs(orbitZoomTarget - orbitZoom) <= 0.0004) orbitZoom = orbitZoomTarget;
    if (orbitPan.distanceToSquared(orbitPanTarget) <= 0.00001) orbitPan.copy(orbitPanTarget);
  }

  // Interactive Pointer / Touch / Wheel Bounded Diorama Controls (Dashboard Atlas only)
  const orbitCleanups = [];
  if (interactiveOrbit) {
    const activePointers = new Map();
    let dragMode = null; // 'orbit' | 'pan' | 'pinch'
    let prevX = 0;
    let prevY = 0;
    let prevPinchDist = 0;
    let prevPinchMidX = 0;
    let prevPinchMidY = 0;

    function applyPanDelta(dx, dy) {
      const panScale = 0.017 * MathUtils.clamp(orbitZoomTarget, 0.3, 1.15);
      const yaw = orbitYawTarget;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      // Screen-aligned horizontal pan projected onto XZ continent plane
      const worldDx = (-dx * cosY - dy * sinY) * panScale;
      const worldDz = (dx * sinY - dy * cosY) * panScale;
      orbitPanTarget.x = MathUtils.clamp(orbitPanTarget.x + worldDx, -panLimitX, panLimitX);
      orbitPanTarget.y = MathUtils.clamp(orbitPanTarget.y + worldDz, -panLimitZ, panLimitZ);
    }

    function onPointerDown(e) {
      if (disposed) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      if (activePointers.size === 1) {
        dragMode = (e.button === 2 || e.button === 1 || e.shiftKey) ? 'pan' : 'orbit';
        prevX = e.clientX;
        prevY = e.clientY;
        canvas.classList.add('is-dragging');
      } else if (activePointers.size === 2) {
        dragMode = 'pinch';
        const pts = [...activePointers.values()];
        prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        prevPinchMidX = (pts[0].x + pts[1].x) * 0.5;
        prevPinchMidY = (pts[0].y + pts[1].y) * 0.5;
      }
    }

    function onPointerMove(e) {
      if (disposed || !activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dragMode === 'pinch' && activePointers.size >= 2) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        const ratio = prevPinchDist / dist;
        const minZ = focusedCountry ? 0.45 : 0.24;
        const maxZ = focusedCountry ? 1.55 : 1.18;
        orbitZoomTarget = MathUtils.clamp(orbitZoomTarget * ratio, minZ, maxZ);
        applyPanDelta(midX - prevPinchMidX, midY - prevPinchMidY);
        prevPinchDist = dist;
        prevPinchMidX = midX;
        prevPinchMidY = midY;
        notifyOrbitIfChanged();
        startPlaneLoop();
        return;
      }

      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      if (dragMode === 'pan') {
        applyPanDelta(dx, dy);
      } else if (dragMode === 'orbit') {
        // Deliberate, weighty diorama rotation (less twitchy when zoomed in too)
        const zoomSense = MathUtils.lerp(0.68, 1.0, MathUtils.clamp(orbitZoomTarget, 0.25, 1.0));
        orbitYawTarget -= dx * 0.0024 * zoomSense;
        // Clamp pitch offset so camera stays strictly above the clouds & cliffs (18deg..69deg)
        orbitPitchTarget = MathUtils.clamp(orbitPitchTarget - dy * 0.0020 * zoomSense, -0.44, 0.46);
      }
      if (reducedMotion.matches) {
        orbitYaw = orbitYawTarget;
        orbitPitch = orbitPitchTarget;
        orbitPan.copy(orbitPanTarget);
        render();
      }
      notifyOrbitIfChanged();
      startPlaneLoop();
    }

    function onPointerUp(e) {
      activePointers.delete(e.pointerId);
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
      if (activePointers.size === 0) {
        dragMode = null;
        canvas.classList.remove('is-dragging');
      } else if (activePointers.size === 1) {
        const pt = [...activePointers.values()][0];
        dragMode = 'orbit';
        prevX = pt.x;
        prevY = pt.y;
      }
    }

    function onWheel(e) {
      if (disposed) return;
      e.preventDefault();
      const delta = MathUtils.clamp(e.deltaY, -180, 180);
      const factor = Math.exp(delta * 0.00125);
      const minZ = focusedCountry ? 0.42 : 0.22;
      const maxZ = focusedCountry ? 1.65 : 1.22;
      orbitZoomTarget = MathUtils.clamp(orbitZoomTarget * factor, minZ, maxZ);
      if (reducedMotion.matches) {
        orbitZoom = orbitZoomTarget;
        render();
      }
      notifyOrbitIfChanged();
      startPlaneLoop();
    }

    function onContextMenu(e) {
      e.preventDefault();
    }

    function onDblClick() {
      if (isOrbitModified()) resetOrbit(false);
    }

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('dblclick', onDblClick);

    orbitCleanups.push(() => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('dblclick', onDblClick);
    });
  }

  const SKY_MOODS = {
    pagi: {
      sunColor: new Color('#fff6e5'),
      sunIntensity: 1.58,
      sunPos: new Vector3(bCenterX + 18, 34, bCenterZ + 18),
      hemiSky: new Color('#ffffff'),
      hemiGround: new Color('#84a094'),
      hemiIntensity: 0.96,
      fillColor: new Color('#eef8f3'),
      fillIntensity: 0.35,
      fogColor: new Color('#c2dad0'),
      cloudTint: new Color('#fffef9'),
      cloudOpacity: 1,
      borderColor: new Color('#17342b'),
      borderOpacity: 0.40,
      exposure: 0.96,
    },
    senja: {
      sunColor: new Color('#ffaa5c'),
      sunIntensity: 2.05,
      sunPos: new Vector3(bCenterX + 29, 14, bCenterZ + 9),
      hemiSky: new Color('#ffe0bd'),
      hemiGround: new Color('#595868'),
      hemiIntensity: 0.86,
      fillColor: new Color('#ffcf9e'),
      fillIntensity: 0.48,
      fogColor: new Color('#d9b998'),
      cloudTint: new Color('#ffd6ad'),
      cloudOpacity: 0.92,
      borderColor: new Color('#2c1d15'),
      borderOpacity: 0.42,
      exposure: 0.92,
    },
    malam: {
      sunColor: new Color('#b7d7ff'),
      sunIntensity: 1.12,
      sunPos: new Vector3(bCenterX + 16, 29, bCenterZ - 14),
      hemiSky: new Color('#6a8fb3'),
      hemiGround: new Color('#13242b'),
      hemiIntensity: 0.74,
      fillColor: new Color('#7ca5c7'),
      fillIntensity: 0.38,
      fogColor: new Color('#112529'),
      cloudTint: new Color('#4f6d7a'),
      cloudOpacity: 0.64,
      borderColor: new Color('#b9ded0'),
      borderOpacity: 0.30,
      exposure: 0.88,
    },
  };
  let targetSkyProgress = 0; // 0 = Pagi, 1 = Malam
  let skyProgress = 0;
  let skySettling = false;
  const SKY_TRANSITION_SECONDS = 1.65;
  const curCloudTint = new Color('#fffef9');
  const tmpColorA = new Color();
  const tmpColorB = new Color();

  function applySkyAtProgress(p) {
    const day = SKY_MOODS.pagi;
    const dusk = SKY_MOODS.senja;
    const night = SKY_MOODS.malam;
    // Smooth eased progression + golden twilight arc peaking mid-transition as Sun sets & Moon rises
    const eased = p * p * (3 - 2 * p);
    const duskWeight = Math.sin(eased * Math.PI) * 0.78;

    tmpColorA.copy(day.sunColor).lerp(night.sunColor, eased);
    sunlight.color.copy(tmpColorA).lerp(dusk.sunColor, duskWeight);
    sunlight.intensity = MathUtils.lerp(
      MathUtils.lerp(day.sunIntensity, night.sunIntensity, eased),
      dusk.sunIntensity * 0.82,
      duskWeight,
    );

    // Sweeping directional light arc synced with Sun descending and Moon rising
    const arcLift = Math.sin(eased * Math.PI) * 10;
    sunlight.position.set(
      MathUtils.lerp(day.sunPos.x, night.sunPos.x, eased) + Math.sin(eased * Math.PI) * 9,
      MathUtils.lerp(day.sunPos.y, night.sunPos.y, eased) - arcLift,
      MathUtils.lerp(day.sunPos.z, night.sunPos.z, eased),
    );

    tmpColorA.copy(day.hemiSky).lerp(night.hemiSky, eased);
    hemiLight.color.copy(tmpColorA).lerp(dusk.hemiSky, duskWeight * 0.7);
    tmpColorB.copy(day.hemiGround).lerp(night.hemiGround, eased);
    hemiLight.groundColor.copy(tmpColorB).lerp(dusk.hemiGround, duskWeight * 0.5);
    hemiLight.intensity = MathUtils.lerp(day.hemiIntensity, night.hemiIntensity, eased);

    tmpColorA.copy(day.fillColor).lerp(night.fillColor, eased);
    fillLight.color.copy(tmpColorA).lerp(dusk.fillColor, duskWeight * 0.6);
    fillLight.intensity = MathUtils.lerp(day.fillIntensity, night.fillIntensity, eased);

    tmpColorA.copy(day.fogColor).lerp(night.fogColor, eased);
    scene.fog.color.copy(tmpColorA).lerp(dusk.fogColor, duskWeight * 0.75);

    tmpColorA.copy(day.cloudTint).lerp(night.cloudTint, eased);
    curCloudTint.copy(tmpColorA).lerp(dusk.cloudTint, duskWeight * 0.75);
    cloudBank.setTint(curCloudTint, MathUtils.lerp(day.cloudOpacity, night.cloudOpacity, eased));

    allBordersMaterial.color.copy(day.borderColor).lerp(night.borderColor, eased);
    allBordersMaterial.opacity = MathUtils.lerp(day.borderOpacity, night.borderOpacity, eased);
    renderer.toneMappingExposure = MathUtils.lerp(day.exposure, night.exposure, eased);

    celestial3D?.setProgress(eased);
    holidaySnow3D?.setNightFactor?.(eased);
  }

  function stepSkyMood(dt) {
    const delta = targetSkyProgress - skyProgress;
    const step = Math.min(0.25, dt) / SKY_TRANSITION_SECONDS;
    if (Math.abs(delta) <= step) {
      skyProgress = targetSkyProgress;
      skySettling = false;
    } else {
      skyProgress += Math.sign(delta) * step;
    }
    applySkyAtProgress(skyProgress);
  }

  function tickPlane(now) {
    planeRaf = 0;
    if (disposed || !planeVisible || reducedMotion.matches) return;
    const dt = lastPlaneNow ? Math.max(0, (now - lastPlaneNow) / 1000) : 0.016;
    lastPlaneNow = now;
    if (progress < panoramaPlaneEnd) expeditionPlane.update(Math.min(0.06, dt));
    ecosystem.update(dt);
    holidaySanta3D?.update(dt);
    holidaySnow3D?.update(dt);
    celestial3D?.update(dt);
    const zoomChanged = zoomMoving;
    const orbitChanged = isOrbitSettling();
    if (zoomChanged) stepCountryZoom(1 - Math.exp(-dt * 5.8));
    if (orbitChanged) stepOrbit(dt);
    if (skySettling) stepSkyMood(dt);
    if (focusBeacon.visible) {
      const pulse = (now * 0.0014) % 1;
      const ringScale = 0.85 + pulse * 1.55;
      beaconRing.scale.set(ringScale, ringScale, 1);
      beaconRingMat.opacity = (1 - pulse) * 0.85;
      beaconHead.position.y = 0.74 + Math.sin(now * 0.0045) * 0.055;
    }
    render();
    if (zoomChanged || orbitChanged) onZoomFrame?.();
    updatePlaneAudioSpatial();
    if (progress < panoramaPlaneEnd || zoomMoving || isOrbitSettling() || skySettling || interactiveOrbit) {
      planeRaf = requestAnimationFrame(tickPlane);
    }
  }

  function startPlaneLoop() {
    if (!disposed && planeVisible && !reducedMotion.matches && !planeRaf
      && (progress < panoramaPlaneEnd || zoomMoving || isOrbitSettling() || skySettling || interactiveOrbit)) {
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
    pickHolidaySanta(clientX, clientY) {
      if (disposed || !holidaySanta3D) return null;
      const rect = canvas.getBoundingClientRect();
      if (clientX < rect.left || clientX >= rect.right || clientY < rect.top || clientY >= rect.bottom
        || rect.width < 1 || rect.height < 1) return null;
      pointer.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.intersectObject(holidaySanta3D.hitMesh, false).length > 0) return 'santa';
      const giftHits = holidaySanta3D.getActiveGiftHitMeshes?.() ?? [];
      if (giftHits.length && raycaster.intersectObjects(giftHits, false).length > 0) return 'gift';
      return null;
    },
    projectHolidaySanta() {
      if (disposed || !holidaySanta3D) return null;
      holidaySanta3D.getPosition(projected).project(camera);
      if (Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z)) > 1) return null;
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + (projected.x + 1) * rect.width / 2, y: rect.top + (1 - projected.y) * rect.height / 2 };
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
      if (interactiveOrbit && focusedCountry) {
        // Preserve the user's current yaw & pitch so zoom flies straight in from their current angle!
        orbitZoomTarget = 1;
        orbitPanTarget.set(0, 0);
        notifyOrbitIfChanged();
      }
      if (focusedCountry) {
        computeCountryFocus(focusedCountry);
      } else {
        focusBeacon.visible = false;
        if (reducedMotion.matches) {
          zoomBlend = 0;
          zoomHasTarget = false;
          zoomMoving = false;
          render();
        } else {
          zoomMoving = zoomHasTarget;
          startPlaneLoop();
        }
      }
      updateOutline();
      render();
      startPlaneLoop();
    },
    resetOrbit,
    isOrbitModified,
    setConqueredCountries(ids) {
      if (disposed) return;
      pendingConqueredIds = Array.isArray(ids) ? [...new Set(ids)] : [];
      syncConqueredPins();
      render();
    },
    setSkyMood(mood, instant = false) {
      if (disposed) return;
      const isNight = mood === 'malam';
      targetSkyProgress = isNight ? 1 : 0;
      holidaySanta3D?.setSkyMood?.(isNight ? 'malam' : 'pagi');
      if (instant || reducedMotion.matches) {
        skyProgress = targetSkyProgress;
        skySettling = false;
        applySkyAtProgress(skyProgress);
        render();
      } else {
        skySettling = true;
        startPlaneLoop();
      }
    },
    setAudioPaused(paused) {
      externalAudioMuted = Boolean(paused);
      updatePlaneAudioSpatial();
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
      for (const geometry of fillCache.values()) {
        if (geometry !== emptyFill) geometry.dispose();
      }
      emptyFill.dispose();
      fillMaterial.dispose();
      conqueredPinStemGeo.dispose();
      conqueredPinHeadGeo.dispose();
      conqueredPinHaloGeo.dispose();
      conqueredPinStemMat.dispose();
      conqueredPinHeadMat.dispose();
      conqueredPinHaloMat.dispose();
      beaconStem.geometry.dispose();
      beaconStem.material.dispose();
      beaconHead.geometry.dispose();
      beaconHead.material.dispose();
      beaconRing.geometry.dispose();
      beaconRingMat.dispose();
      allBordersGeometry?.dispose();
      emptyBorders.dispose();
      allBordersMaterial.dispose();
      if (planeRaf) cancelAnimationFrame(planeRaf);
      planeObserver.disconnect();
      for (const cleanup of orbitCleanups) cleanup();
      window.removeEventListener('pointerdown', unlockAudioOnGesture);
      window.removeEventListener('keydown', unlockAudioOnGesture);
      window.removeEventListener('wheel', unlockAudioOnGesture);
      audioBtn?.removeEventListener('click', toggleAudio);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      cloudBank.dispose();
      expeditionPlane.dispose();
      ecosystem.dispose();
      holidaySanta3D?.dispose();
      holidaySnow3D?.dispose();
      celestial3D?.dispose();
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
