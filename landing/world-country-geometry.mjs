const boundaryTolerance = 1e-9;

export function unwrapLongitude(longitude, anchor = 103) {
  return longitude + 360 * Math.round((anchor - longitude) / 360);
}

function asRing(raw, anchor) {
  if (!Array.isArray(raw) || raw.length < 4) throw new TypeError('Ring GeoJSON negara tidak valid.');
  return raw.map(position => {
    if (!Array.isArray(position) || !position.slice(0, 2).every(Number.isFinite) || position.length < 2) {
      throw new TypeError('Koordinat GeoJSON negara tidak valid.');
    }
    const [longitude, latitude] = position;
    anchor = unwrapLongitude(longitude, anchor);
    return [anchor, latitude];
  });
}

function boundsOf(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    minX = Math.min(x, minX);
    minY = Math.min(y, minY);
    maxX = Math.max(x, maxX);
    maxY = Math.max(y, maxY);
  }
  return [minX, minY, maxX, maxY];
}

function containsBounds(x, y, [minX, minY, maxX, maxY]) {
  return x >= minX - boundaryTolerance && x <= maxX + boundaryTolerance
    && y >= minY - boundaryTolerance && y <= maxY + boundaryTolerance;
}

function ringMembership(x, y, ring) {
  let inside = false;
  for (let previous = ring.length - 1, current = 0; current < ring.length; previous = current++) {
    const [ax, ay] = ring[previous];
    const [bx, by] = ring[current];
    const dx = bx - ax;
    const dy = by - ay;
    if (dx === 0 && dy === 0) continue;
    if (x >= Math.min(ax, bx) - boundaryTolerance && x <= Math.max(ax, bx) + boundaryTolerance
      && y >= Math.min(ay, by) - boundaryTolerance && y <= Math.max(ay, by) + boundaryTolerance
      && Math.abs(dx * (y - ay) - dy * (x - ax)) <= boundaryTolerance * Math.hypot(dx, dy)) {
      return 2;
    }
    if ((ay > y) !== (by > y) && x < ax + dx * (y - ay) / dy) inside = !inside;
  }
  return inside ? 1 : 0;
}

function polygonMembership(x, y, { outer, holes, bounds }) {
  if (!containsBounds(x, y, bounds)) return 0;
  const exterior = ringMembership(x, y, outer);
  if (exterior !== 1) return exterior;
  for (const hole of holes) {
    if (!containsBounds(x, y, hole.bounds)) continue;
    const interior = ringMembership(x, y, hole.ring);
    if (interior) return interior === 2 ? 2 : 0;
  }
  return 1;
}

export function createCountryIndex(collection) {
  if (collection?.type !== 'FeatureCollection' || !Array.isArray(collection.features)) {
    throw new TypeError('Koleksi negara tidak valid.');
  }
  const records = new Map();
  for (const { geometry, properties } of collection.features) {
    const id = properties?.id;
    if (!/^[A-Z]{3}$/.test(id ?? '') || records.has(id)
      || !['Polygon', 'MultiPolygon'].includes(geometry?.type) || !geometry.coordinates?.length) {
      throw new TypeError('Fitur GeoJSON negara tidak valid.');
    }
    const coordinates = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    const polygons = coordinates.map(([rawOuter, ...rawHoles]) => {
      const outer = asRing(rawOuter, 103);
      const bounds = boundsOf(outer);
      const holes = rawHoles.map(rawHole => {
        const ring = asRing(rawHole, outer[0][0]);
        return { ring, bounds: boundsOf(ring) };
      });
      return { outer, holes, bounds };
    });
    const bounds = boundsOf(polygons.flatMap(polygon => [polygon.bounds.slice(0, 2), polygon.bounds.slice(2)]));
    records.set(id, { id, bounds, polygons });
  }
  const ordered = [...records.values()].sort((left, right) => left.id.localeCompare(right.id));
  return {
    countryAt(longitude, latitude) {
      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
      const x = unwrapLongitude(longitude);
      let border = null;
      for (const { id, bounds, polygons } of ordered) {
        if (!containsBounds(x, latitude, bounds)) continue;
        for (const polygon of polygons) {
          const membership = polygonMembership(x, latitude, polygon);
          if (membership === 1) return id;
          if (membership === 2) border ??= id;
        }
      }
      return border;
    },
    containsCountry(id, longitude, latitude) {
      const record = records.get(id);
      if (!record || !Number.isFinite(longitude) || !Number.isFinite(latitude)) return false;
      const x = unwrapLongitude(longitude);
      if (!containsBounds(x, latitude, record.bounds)) return false;
      for (const polygon of record.polygons) {
        if (polygonMembership(x, latitude, polygon)) return true;
      }
      return false;
    },
    ringsFor(id) {
      return records.get(id)?.polygons.flatMap(({ outer, holes }) => [outer, ...holes.map(({ ring }) => ring)]) ?? [];
    },
    polygonsFor(id) {
      return records.get(id)?.polygons ?? [];
    },
  };
}

export function createSurfaceSampler(positions, indices, exactHeightAt = null) {
  const cellSize = 0.55;
  const grid = new Map();
  const cellIndex = value => Math.floor(value / cellSize);
  const cellKey = (cx, cz) => ((cx + 512) << 11) | ((cz + 512) & 2047);

  for (let offset = 0; offset < indices.count; offset += 3) {
    const a = indices.getX(offset), b = indices.getX(offset + 1), c = indices.getX(offset + 2);
    const ax = positions.getX(a), az = positions.getZ(a);
    const bx = positions.getX(b), bz = positions.getZ(b);
    const cx = positions.getX(c), cz = positions.getZ(c);
    const denominator = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(denominator) <= 1e-9) continue;
    const triangle = { a, b, c, ax, az, bx, bz, cx, cz, inverse: 1 / denominator };
    const west = cellIndex(Math.min(ax, bx, cx)), east = cellIndex(Math.max(ax, bx, cx));
    const south = cellIndex(Math.min(az, bz, cz)), north = cellIndex(Math.max(az, bz, cz));
    for (let z = south; z <= north; z++) {
      for (let x = west; x <= east; x++) {
        const key = cellKey(x, z);
        const cell = grid.get(key);
        if (cell) cell.push(triangle);
        else grid.set(key, [triangle]);
      }
    }
  }

  return (x, z) => {
    const candidates = grid.get(cellKey(cellIndex(x), cellIndex(z)));
    if (!candidates) return null;
    for (let i = 0; i < candidates.length; i++) {
      const t = candidates[i];
      const u = ((t.bz - t.cz) * (x - t.cx) + (t.cx - t.bx) * (z - t.cz)) * t.inverse;
      const v = ((t.cz - t.az) * (x - t.cx) + (t.ax - t.cx) * (z - t.cz)) * t.inverse;
      const w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      if (exactHeightAt) return exactHeightAt(x, z);
      return u * positions.getY(t.a) + v * positions.getY(t.b) + w * positions.getY(t.c);
    }
    return null;
  };
}

export function countrySilhouette(rings, project) {
  if (!rings.length) return '';
  const projected = rings.map(ring => ring.map(project));
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const ring of projected) {
    const [west, south, east, north] = boundsOf(ring);
    x0 = Math.min(x0, west);
    z0 = Math.min(z0, south);
    x1 = Math.max(x1, east);
    z1 = Math.max(z1, north);
  }
  const scale = Math.min(144 / (x1 - x0), 84 / (z1 - z0));
  if (!Number.isFinite(scale)) return '';
  const shiftX = 80 - (x0 + x1) * scale / 2;
  const shiftY = 50 - (z0 + z1) * scale / 2;
  return projected.map(ring => {
    let previousX = Infinity, previousY = Infinity;
    let path = '';
    for (let i = 0; i < ring.length - 1; i++) {
      const [x, z] = ring[i];
      const u = Math.round((x * scale + shiftX) * 10) / 10;
      const v = Math.round((z * scale + shiftY) * 10) / 10;
      if (i > 2 && Math.hypot(u - previousX, v - previousY) < 0.35) continue;
      path += `${i === 0 ? 'M' : 'L'}${u} ${v}`;
      previousX = u;
      previousY = v;
    }
    return path + 'Z';
  }).join('');
}
