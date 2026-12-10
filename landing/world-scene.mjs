import {
  ACESFilmicToneMapping, BufferGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute,
  Fog, HemisphereLight, LineBasicMaterial, LineSegments, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, Raycaster,
  RepeatWrapping, Scene, ShapeUtils, SRGBColorSpace, TextureLoader, Vector2, Vector3,
  WebGLRenderer,
} from './vendor/three.module.js';
import { coastSignature, terrainCaps } from './vendor/asia-relief-cap.mjs';
import { createCloudBank } from './world-atmosphere.mjs';
import { countrySilhouette, createCountryIndex, createSurfaceSampler, unwrapLongitude } from './world-country-geometry.mjs';

const countriesUrl = new URL('../assets/geo/asia-admin0.geojson', import.meta.url);
const shorelineUrl = new URL('./world-elevation.json', import.meta.url);
const surfaceUrl = new URL('./media/asia-landcover.jpg', import.meta.url);
const rockUrl = new URL('./media/asia-rock.jpg', import.meta.url);
const sectionLevels = [0, 0.18, 0.43, 0.72, 1];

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
  return { positions: [], uvs: [], indices: [] };
}

function bufferGeometry({ positions, uvs, indices }) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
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

function appendLand(output, rings, [encodedInfill, encodedFaces], modelHeight) {
  const points = rings.flat(1);
  const infill = capView(encodedInfill);
  for (let offset = 0; offset < infill.byteLength; offset += 8) {
    points.push([infill.getFloat32(offset, true), infill.getFloat32(offset + 4, true)]);
  }
  const start = output.positions.length / 3;
  for (const [x, z] of points) {
    const [longitude, latitude] = unproject(x, z);
    output.positions.push(x, modelHeight(longitude, latitude), z);
    output.uvs.push((longitude + 180) / 360, (latitude + 90) / 180);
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
  const roll = 0.64 * Math.sin(x * 0.92 + z * 0.31) + 0.36 * Math.cos(z * 1.04 - x * 0.54);
  const variation = Math.cos(x * 1.71 - z * 1.3) * Math.sin(z * 2.29 + x * 0.57);
  let inset = Math.min(0.51, depth * 0.2) * (0.89 + 0.22 * roll);
  for (const fraction of [0.35, 0.67, 1]) {
    if (landContains(x + dx * inset * fraction, z + dz * inset * fraction, rings)) continue;
    inset *= fraction * 0.35;
    break;
  }
  const footing = -depth * (0.88 + 0.13 * roll + 0.06 * variation);
  return sectionLevels.map(t => {
    const shrink = inset * (0.15 * t + 0.85 * t * t);
    const y = MathUtils.lerp(coastY, footing, t) + 0.09 * Math.sin(Math.PI * t) * variation;
    return [x + dx * shrink, y, z + dz * shrink];
  });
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
      for (const [x, y, z] of column) {
        output.positions.push(x, y, z);
        output.uvs.push(perimeter * 0.76, y * 0.74 + 0.036 * Math.sin(x * 1.05 + z * 0.79));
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
    output.uvs.push(x * 0.52, z * 0.52);
  }
  for (const face of triangulation(rings)) {
    const indices = triangle(...face, points, false);
    if (indices) output.indices.push(...indices.map(index => start + index));
  }
}

function terrainGeometry(islands, modelHeight) {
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
    const depth = MathUtils.clamp(0.17 + span * 0.16, 0.2, 3.05);
    appendLand(land, rings, terrainCaps[islandIndex], modelHeight);
    appendCliff(rock, rings, depth, modelHeight);
  }
  return {
    land: bufferGeometry(land),
    rock: bufferGeometry(rock),
    bounds: shapeBounds(ringsList.flat(2)),
  };
}

function drapedCountryOutline(rings, sampleSurface) {
  const segments = [];
  for (const ring of rings) {
    const points = ring.map(project);
    let previous = null;
    for (let index = 1; index < points.length; index++) {
      const [x, z] = points[index - 1], [endX, endZ] = points[index];
      const steps = Math.max(1, Math.ceil(Math.hypot(endX - x, endZ - z) / 0.072));
      for (let step = index === 1 ? 0 : 1; step <= steps; step++) {
        const px = MathUtils.lerp(x, endX, step / steps);
        const pz = MathUtils.lerp(z, endZ, step / steps);
        // Country coastlines are more detailed than the visual terrain mask.
        const y = sampleSurface(px, pz)
          ?? sampleSurface(px - 0.023, pz) ?? sampleSurface(px + 0.023, pz)
          ?? sampleSurface(px, pz - 0.023) ?? sampleSurface(px, pz + 0.023);
        const point = y === null ? null : [px, y + 0.026, pz];
        if (previous && point) segments.push(...previous, ...point);
        previous = point;
      }
    }
  }
  const outline = new BufferGeometry();
  outline.setAttribute('position', new Float32BufferAttribute(segments, 3));
  return outline;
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
    { at: 0, eye: [centerX + 7, 22.5, centerZ + 32], focus: [centerX, -0.55, centerZ] },
    { at: 0.32, eye: [indiaX + 4, 5.3, indiaZ + 12.4], focus: [indiaX + 0.6, 0.5, indiaZ - 1.1] },
    { at: 0.65, eye: [indiaX + 2.1, 3.6, indiaZ + 5.4], focus: [ridgeX + 0.3, 1.05, ridgeZ] },
    { at: 1, eye: [centerX, 33, centerZ + 25], focus: [centerX, -0.5, centerZ] },
  ];
}

function configureTexture(texture, renderer, repeatY = false) {
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  if (repeatY) texture.wrapT = RepeatWrapping;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
}

export async function mountWorld(canvas) {
  const loader = new TextureLoader();
  const [data, landMap, rockMap] = await Promise.all([
    readTerrain(), loader.loadAsync(surfaceUrl.href), loader.loadAsync(rockUrl.href),
  ]);
  const elevation = sourceElevation(data);
  // Preserve the source elevations for interaction; amplify only the visual relief.
  const modelHeight = (longitude, latitude) => 0.16 + Math.max(0, elevation(longitude, latitude)) * 0.00038;
  const terrain = terrainGeometry(data.islands, modelHeight);
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  configureTexture(landMap, renderer);
  configureTexture(rockMap, renderer, true);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.setClearColor('#e2efee', 0);
  const scene = new Scene();
  scene.fog = new Fog('#e2eef0', 45, 113);
  scene.add(new HemisphereLight('#e7f3ff', '#9e826e', 1.85));
  const sunlight = new DirectionalLight('#fff1d8', 2.75);
  sunlight.position.set(-25, 29, 14);
  scene.add(sunlight);
  const surfaceMaterial = new MeshStandardMaterial({ map: landMap, roughness: 0.91, side: DoubleSide });
  const baseMaterial = new MeshStandardMaterial({
    map: rockMap, bumpMap: rockMap, bumpScale: 0.052, roughness: 0.96, side: DoubleSide, color: '#c5b6a8',
  });
  const surface = new Mesh(terrain.land, surfaceMaterial);
  const base = new Mesh(terrain.rock, baseMaterial);
  scene.add(surface, base);
  const camera = new PerspectiveCamera(37.5, 1, 0.15, 156);
  const stops = cameraStops(terrain.bounds);
  const focus = new Vector3(), next = new Vector3(), relative = new Vector3(), projected = new Vector3();
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const drift = new Vector2();
  const pickable = [surface, base];
  const cloudBank = createCloudBank(
    (terrain.bounds[0] + terrain.bounds[2]) / 2,
    (terrain.bounds[1] + terrain.bounds[3]) / 2,
  );
  scene.add(cloudBank.group);
  const sampleSurface = createSurfaceSampler(terrain.land.getAttribute('position'), terrain.land.index);
  const outlineMaterial = new LineBasicMaterial({ color: '#ffd17b', fog: false, toneMapped: false });
  const outlineCache = new Map();
  const silhouetteCache = new Map();
  const outline = new LineSegments(new BufferGeometry(), outlineMaterial);
  outline.visible = false;
  outline.frustumCulled = false;
  outline.renderOrder = 2;
  scene.add(outline);
  const emptyOutline = outline.geometry;
  let activeCountry = null;
  let countries = null;
  let progress = 0, width = 1, height = 1, disposed = false;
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
      return true;
    })
    .catch(() => false);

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
    const wideShot = 1 - MathUtils.smoothstep(progress, 0.07, 0.34) + MathUtils.smoothstep(progress, 0.78, 1);
    const portraitFit = MathUtils.lerp(1, Math.max(1, 1.17 / aspect), wideShot);
    const intro = 1 - MathUtils.smoothstep(progress, 0.07, 0.34);
    const parallax = 1 - MathUtils.smoothstep(progress, 0.42, 0.65);
    const desktop = MathUtils.smoothstep(width, 870, 1250);
    const frameX = width * (0.09 * desktop * intro + 0.012 * drift.x * parallax);
    const frameY = height * (0.045 * intro + 0.008 * drift.y * parallax);
    camera.setViewOffset(width, height, -frameX, -frameY, width, height);
    scene.fog.near = 45 * portraitFit;
    scene.fog.far = 113 * portraitFit;
    relative.copy(camera.position).sub(focus).multiplyScalar(portraitFit);
    camera.position.copy(focus).add(relative);
    camera.position.x += drift.x * parallax * 0.85;
    camera.position.y += drift.y * parallax * 0.46;
    camera.lookAt(focus);
    cloudBank.setProgress(progress);
    renderer.render(scene, camera);
  }

  function resize() {
    if (disposed) return;
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(1.55, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
  }

  resize();
  render();
  return {
    setProgress(value, offsetX = 0, offsetY = 0) {
      progress = MathUtils.clamp(value, 0, 1);
      drift.set(offsetX, offsetY);
      render();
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
      cloudBank.dispose();
      terrain.land.dispose();
      terrain.rock.dispose();
      surfaceMaterial.dispose();
      baseMaterial.dispose();
      landMap.dispose();
      rockMap.dispose();
      renderer.dispose();
    },
  };
}
