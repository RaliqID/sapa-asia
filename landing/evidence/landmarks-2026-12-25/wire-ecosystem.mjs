import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../../world-ecosystem.mjs', import.meta.url);
let src = readFileSync(file, 'utf8');

const importAnchor = "} from './vendor/three.module.js';\n";
if (!src.includes("from './world-landmarks.mjs'")) {
  src = src.replace(importAnchor, importAnchor + "import { createCountryLandmarks } from './world-landmarks.mjs';\n");
}

const plinthBlock = `  const addPlinth = (group, radius = 0.17) => {
    const base = new Mesh(trackGeo(new CylinderGeometry(radius * 0.72, radius * 0.82, 0.014, 18)), plinthMat);
    base.position.y = 0.007;
    base.receiveShadow = true;
    group.add(base);
  };

`;
if (!src.includes(plinthBlock)) throw new Error('addPlinth block not found');
src = src.replace(plinthBlock, '');

const startMarker = '  // =========================================================================\n  // LAYER 1: 6 HANDCRAFTED MINIATURE 3D LANDMARKS AT REAL GEOGRAPHIC COORDS';
const endMarker = '  root.add(landmarksGroup);\n';
const start = src.indexOf(startMarker);
const end = src.indexOf(endMarker);
if (start < 0 || end < 0 || end < start) throw new Error(`landmark block markers not found (${start}, ${end})`);

const replacement = `  // LAYER 1: 48 COUNTRY LANDMARKS (1 iconic miniature per UN M49 Asia country)
  // Registry lives in world-landmarks.mjs; geometry is merged per material.
  const landmarks = createCountryLandmarks({
    project,
    sampleSurface,
    modelHeight,
    materials: {
      plinth: plinthMat,
      vermilion: vermilionMat,
      charcoal: charcoalMat,
      volcanicStone: volcanicStoneMat,
      paleStone: paleStoneMat,
      celadonRoof: celadonRoofMat,
      glassTower: glassTowerMat,
      warmBrass: warmBrassMat,
      terracotta: terracottaMat,
      domeLead: domeLeadMat,
      roseRock: roseRockMat,
      deepRose: deepRoseMat,
      snow: snowMat,
    },
    trackGeometry: trackGeo,
    trackMaterial: trackMat,
  });
  root.add(landmarks.group);
`;

src = src.slice(0, start) + replacement + src.slice(end + endMarker.length);
writeFileSync(file, src);
process.stdout.write('patched world-ecosystem.mjs\n');
