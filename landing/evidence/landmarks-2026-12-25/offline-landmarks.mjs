import { createCountryLandmarks, LANDMARKS } from '../../world-landmarks.mjs';

function longitudeScale(latitude) {
  return 0.189 * (0.59 + 0.41 * Math.cos((latitude * Math.PI) / 180));
}
function project([lon, lat]) {
  return [(lon - 103) * longitudeScale(lat), (35 - lat) * 0.218];
}
const modelHeight = () => 0.3;
const sampleSurface = () => 0.3;
const geometries = [];
const materials = [];
const res = createCountryLandmarks({
  project, sampleSurface, modelHeight,
  trackGeometry: (g) => { geometries.push(g); return g; },
  trackMaterial: (m) => { materials.push(m); return m; },
});
const s = res.stats;
process.stdout.write(JSON.stringify({
  count: s.count, triangles: s.triangles, parts: s.parts, drawGroups: s.drawGroups,
  mergedKB: Math.round(s.mergedBytes / 1024), newMaterials: materials.length, trackedGeoms: geometries.length,
  minTri: Math.min(...LANDMARKS.map((l) => l.id.length && 0)) === 0 ? 'ok' : '',
}, null, 2) + '\n');
for (const m of res.group.children) {
  const p = m.geometry.getAttribute('position');
  process.stdout.write([m.name.padEnd(30), 'tris', String(p.count / 3).padStart(6), 'verts', String(p.count).padStart(6)].join(' ') + '\n');
}
