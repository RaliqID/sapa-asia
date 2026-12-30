import * as THREE from '../vendor/three.module.js';

let cachedStarGlowTex = null;

function getGenshinStarGlowTexture() {
  if (cachedStarGlowTex) return cachedStarGlowTex;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const cx = 64;
  const cy = 64;
  const rad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
  rad.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
  rad.addColorStop(0.24, 'rgba(255, 220, 118, 0.58)');
  rad.addColorStop(0.55, 'rgba(245, 178, 66, 0.16)');
  rad.addColorStop(1, 'rgba(245, 178, 66, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, 128, 128);
  // Crisp 4-pointed Genshin sparkle cross flare
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(255, 252, 236, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, -60);
  ctx.quadraticCurveTo(3, -5, 52, 0);
  ctx.quadraticCurveTo(3, 5, 0, 60);
  ctx.quadraticCurveTo(-3, 5, -52, 0);
  ctx.quadraticCurveTo(-3, -5, 0, -60);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  cachedStarGlowTex = new THREE.CanvasTexture(c);
  cachedStarGlowTex.colorSpace = THREE.SRGBColorSpace;
  return cachedStarGlowTex;
}

/**
 * Faceted 3D 4-pointed Genshin-style star crystal (16 sharp triangles).
 */
export function createGenshinFourStarGeometry(radius = 0.28, { verticalAspect = 1.24, horizontalAspect = 0.94, innerRatio = 0.20, depthRatio = 0.26 } = {}) {
  const rv = radius * verticalAspect;
  const rh = radius * horizontalAspect;
  const ri = radius * innerRatio;
  const d = radius * depthRatio;
  const ring = [
    [0, rv, 0],
    [ri, ri, 0],
    [rh, 0, 0],
    [ri, -ri, 0],
    [0, -rv, 0],
    [-ri, -ri, 0],
    [-rh, 0, 0],
    [-ri, ri, 0],
  ];
  const front = [0, 0, d];
  const back = [0, 0, -d];
  const pos = [];
  const pushTri = (a, b, c) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  for (let i = 0; i < 8; i++) {
    const cur = ring[i];
    const nxt = ring[(i + 1) % 8];
    // Front crystal facet (+Z)
    pushTri(front, nxt, cur);
    // Back crystal facet (-Z)
    pushTri(back, cur, nxt);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Reusable luminous 4-pointed Genshin star marker (faceted crystal + soft 4-point starflare halo).
 */
export function createGenshinStarMarker({
  radius = 0.24,
  color = 0xfff3c4,
  emissive = 0xffba42,
  emissiveIntensity = 0.95,
  withHalo = true,
  haloScale = 3.2,
} = {}) {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(
    createGenshinFourStarGeometry(radius),
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity,
      roughness: 0.16,
      metalness: 0.38,
    }),
  );
  grp.add(core);

  if (withHalo) {
    const tex = getGenshinStarGlowTexture();
    if (tex) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: tex,
        color: 0xffe49e,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }));
      sp.scale.setScalar(radius * haloScale);
      grp.add(sp);
    }
  }
  return grp;
}

export const EXTRA_ARTIFACT_COORDS = [
  { x: 112, z: -20, title: 'Stempel Giok Dinasti' },
  { x: -24, z: 108, title: 'Kain Tenun Pashmina Himalaya' },
  { x: 24, z: 108, title: 'Cangkir Perak Teh Ceylon' },
  { x: -58, z: -120, title: 'Kecapi Dombyra Miniatur' },
  { x: -138, z: 22, title: 'Tembikar Pirus Anatolia' },
];

export const OUTER_NPC_SPECS = [
  {
    x: 68, z: 12, file: 'char-witness-2.glb', label: 'Sensei Hana · Pulau Jepang', id: 'npc-tea-master', kind: 'npc', role: 'tea', ry: -Math.PI / 2,
    patrol: [[68, 12], [68, -12], [74, -14], [74, 14]],
  },
  {
    x: 7, z: 88, file: 'char-witness-1.glb', label: 'Nakhoda Bima · Pulau Indonesia', id: 'npc-harbor-captain', kind: 'npc', role: 'courier', ry: -Math.PI / 2,
    patrol: [[7, 88], [8, 96], [4, 96], [4, 86]],
  },
  {
    x: -36, z: -88, file: 'char-nara.glb', label: 'Penjaga Angin Tenzin · Pulau Tiongkok', id: 'npc-north-keeper', kind: 'npc', role: 'spark-guide', ry: 0.6,
    patrol: [[-36, -88], [-28, -96], [-46, -92]],
  },
  {
    x: -110, z: 14, file: 'char-witness-3.glb', label: 'Astronom Farid · Pulau India', id: 'npc-astro-guide', kind: 'npc', role: 'telescope', ry: 1.4,
    patrol: [[-110, 14], [-116, 6], [-114, -10], [-102, 12]],
  },
];

export const CATAPULT_SPOTS = [
  {
    id: 'catapult-plaza',
    label: 'Katapel Alun-Alun Sapa Asia',
    targetName: 'Pulau Jepang (Timur)',
    x: 15.8,
    z: 6.8,
    ry: 1.51,
    launchVel: { vx: 32, vy: 38, vz: -2 },
    aimTarget: [96, 0],
  },
  {
    id: 'catapult-sakura',
    label: 'Katapel Pulau Jepang',
    targetName: 'Pulau Tiongkok (Utara)',
    x: 122,
    z: -16,
    ry: -2.15,
    launchVel: { vx: -30, vy: 38, vz: -19 },
    aimTarget: [-34, -96],
  },
  {
    id: 'catapult-north',
    label: 'Katapel Pulau Tiongkok',
    targetName: 'Alun-Alun Sapa Asia',
    x: 38,
    z: -110,
    ry: 0.34,
    launchVel: { vx: -11, vy: 37, vz: 30 },
    aimTarget: [0, 0],
  },
  {
    id: 'catapult-west',
    label: 'Katapel Pulau India',
    targetName: 'Alun-Alun & Pulau Indonesia',
    x: -126,
    z: 36,
    ry: 1.85,
    launchVel: { vx: 33, vy: 38, vz: -9 },
    aimTarget: [0, 0],
  },
  {
    id: 'catapult-south',
    label: 'Katapel Pulau Indonesia',
    targetName: 'Pulau Jepang (Timur)',
    x: 45,
    z: 92,
    ry: 2.68,
    launchVel: { vx: 16, vy: 38, vz: -32 },
    aimTarget: [96, 0],
  },
];

function createCatapultMaterials() {
  return {
    ringMat: new THREE.MeshBasicMaterial({ color: 0xffd56b, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
  };
}

function buildSingleCatapult(sp, y, mats, spawnGlbProp) {
  const { ringMat } = mats;
  const grp = new THREE.Group();
  grp.name = `Catapult_${sp.id}`;
  grp.position.set(sp.x, y, sp.z);
  grp.rotation.y = sp.ry;

  const modelSlot = new THREE.Group();
  grp.add(modelSlot);

  // Subtle ground ring under the giant wooden catapult bowl
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.42, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.06, -2.55);
  grp.add(ring);

  const fallbackArm = new THREE.Group();
  const entry = {
    id: sp.id, kind: 'catapult', label: `${sp.label} (→ ${sp.targetName})`, targetName: sp.targetName,
    x: sp.x - Math.sin(sp.ry) * 2.55, z: sp.z - Math.cos(sp.ry) * 2.55,
    baseX: sp.x, baseZ: sp.z, y, ry: sp.ry, radius: 3.6,
    launchVel: sp.launchVel, aimTarget: sp.aimTarget, group: grp, armPivot: fallbackArm,
    armBaseRx: 0, armSign: -1, ring, swingTimer: 0, cooldown: 0,
  };

  if (typeof spawnGlbProp === 'function') {
    spawnGlbProp('pf-traction-trebuchet.glb', { targetHeight: 5.2, cast: true, receive: true })
      .then(m => {
        m.rotation.y = Math.PI;
        m.position.set(0, -0.04, 0.65);
        const arm = m.getObjectByName('arm');
        if (arm) {
          entry.armPivot = arm;
          entry.armBaseRx = arm.rotation.x;
          entry.armSign = -1;
        }
        modelSlot.add(m);
        // Align trigger & subtle ground ring dead-center with the giant wooden launch bowl
        const bowl = m.getObjectByName('launch-bowl');
        if (bowl) {
          grp.updateMatrixWorld(true);
          const bowlBox = new THREE.Box3().setFromObject(bowl);
          const worldCenter = new THREE.Vector3();
          bowlBox.getCenter(worldCenter);
          const localCenter = grp.worldToLocal(worldCenter.clone());
          ring.position.set(localCenter.x, 0.06, localCenter.z);
          entry.x = worldCenter.x;
          entry.z = worldCenter.z;
        }
      })
      .catch(() => {});
  }

  return entry;
}

export function createCatapults(scene, colliders, sampleGroundFn, spawnGlbProp = null) {
  const mats = createCatapultMaterials();
  const catapults = [];
  for (const sp of CATAPULT_SPOTS) {
    const gInfo = sampleGroundFn(sp.x, sp.z);
    const y = typeof gInfo === 'number' ? gInfo : (gInfo?.height ?? 1.8);
    const cat = buildSingleCatapult(sp, y, mats, spawnGlbProp);
    scene.add(cat.group);
    colliders?.addCircle?.(sp.x + Math.sin(sp.ry) * 1.1, sp.z + Math.cos(sp.ry) * 1.1, 1.35, y + 4.5);
    catapults.push(cat);
  }

  return {
    items: catapults,
    catapults,
    triggerSwing(catOrId) {
      const cat = typeof catOrId === 'string' ? catapults.find(c => c.id === catOrId) : catOrId;
      if (!cat) return;
      cat.swingTimer = 0.72;
      cat.cooldown = 1.6;
    },
    update(dt, elapsed, playerPos, onAutoLaunch) {
      for (const c of catapults) {
        if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
        if (c.swingTimer > 0) {
          c.swingTimer = Math.max(0, c.swingTimer - dt);
          const p = 1 - c.swingTimer / 0.72;
          const arc = p < 0.28 ? (p / 0.28) : Math.max(0, 1 - (p - 0.28) / 0.72);
          c.armPivot.rotation.x = c.armBaseRx + c.armSign * arc * 1.05;
        } else {
          c.armPivot.rotation.x = c.armBaseRx + Math.sin(elapsed * 2.2) * 0.025;
        }
        const scale = 0.95 + Math.sin(elapsed * 3.8) * 0.08;
        c.ring.scale.setScalar(scale);

        // Auto-launch when player walks right onto the catapult launch pad!
        if (playerPos && c.cooldown <= 0) {
          const d = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
          if (d < 1.9 && Math.abs(playerPos.y - c.y) < 1.8) {
            c.swingTimer = 0.72;
            c.cooldown = 1.8;
            onAutoLaunch?.(c);
          }
        }
      }
    },
  };
}

export function createOceanBoundaryRing(scene, radius = 192) {
  const count = 48;
  const buoyGeo = new THREE.CylinderGeometry(0.45, 0.72, 1.9, 8);
  const buoyMat = new THREE.MeshStandardMaterial({
    color: 0xd94832,
    emissive: 0x8a2414,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });
  const inst = new THREE.InstancedMesh(buoyGeo, buoyMat, count);
  inst.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const baseAngles = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    baseAngles.push(a);
    dummy.position.set(Math.cos(a) * radius, 0.35, Math.sin(a) * radius);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  scene.add(inst);

  // Subtle boundary ring line at water surface
  const ringGeo = new THREE.RingGeometry(radius - 0.9, radius + 0.9, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffd782,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const waterRing = new THREE.Mesh(ringGeo, ringMat);
  waterRing.rotation.x = -Math.PI / 2;
  waterRing.position.y = 0.08;
  scene.add(waterRing);

  let lastBuoyUpdate = -1;
  return {
    mesh: inst,
    radius,
    update(elapsed) {
      if (lastBuoyUpdate >= 0 && elapsed - lastBuoyUpdate < 0.08) return;
      lastBuoyUpdate = elapsed;
      for (let i = 0; i < count; i++) {
        const a = baseAngles[i];
        const bob = Math.sin(elapsed * 2.1 + i * 0.7) * 0.16;
        dummy.position.set(Math.cos(a) * radius, 0.35 + bob, Math.sin(a) * radius);
        dummy.rotation.set(Math.sin(elapsed * 1.6 + i) * 0.12, a, Math.cos(elapsed * 1.4 + i) * 0.1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createMuseumExhibits(scene, grandHall, initialFoundIds = [], colliders = null) {
  const group = new THREE.Group();
  group.name = 'BalaiAgungMuseum';
  const { x: hx, z: hz, floorH, width: W = 28, depth: D = 22 } = grandHall;
  const baseY = floorH + 0.14;
  const sideOffset = W * 0.5 - 3.2;

  const pedGeo = new THREE.CylinderGeometry(0.34, 0.4, 0.88, 8);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xebad57, roughness: 0.38, metalness: 0.45 });
  const relicGeo = createGenshinFourStarGeometry(0.28);
  const relicMat = new THREE.MeshStandardMaterial({
    color: 0xfff2c2,
    emissive: 0xffb738,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.45,
  });

  const relicMeshes = [];
  for (let i = 0; i < 15; i++) {
    const side = i < 8 ? -1 : 1;
    const rowIdx = i < 8 ? i : i - 8;
    const px = hx + side * sideOffset;
    const pz = hz - (D * 0.34) + rowIdx * 1.95;

    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.set(px, baseY + 0.44, pz);
    group.add(ped);
    colliders?.addCircle?.(px, pz, 0.42, baseY + 1.4);

    const relic = new THREE.Mesh(relicGeo, relicMat);
    relic.position.set(px, baseY + 1.18, pz);
    relic.visible = initialFoundIds.includes(`artifact-${i}`);
    group.add(relic);
    relicMeshes.push({ id: `artifact-${i}`, mesh: relic, baseY: baseY + 1.18, phase: i * 0.6 });
  }

  // Daily Mission Notice Board inside Balai Agung beside the hearth
  const boardGrp = new THREE.Group();
  boardGrp.position.set(hx + 6.4, baseY, hz - D * 0.5 + 2.4);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.55, 0.16), pedMat);
  frame.position.y = 1.7;
  const parchment = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 1.28, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf6ebd2, roughness: 0.85 }),
  );
  parchment.position.y = 1.7;
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), rimMat);
  postL.position.set(-0.92, 0.72, 0);
  const postR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), rimMat);
  postR.position.set(0.92, 0.72, 0);
  boardGrp.add(frame, parchment, postL, postR);
  group.add(boardGrp);
  colliders?.addBox?.(hx + 6.4, hz - D * 0.5 + 2.4, 1.15, 0.28, 0, baseY + 2.4);

  scene.add(group);

  const interactable = {
    id: 'daily-board',
    kind: 'daily-board',
    label: 'Papan Misi Harian & Museum Balai Agung',
    x: hx + 6.4,
    z: hz - D * 0.5 + 3.2,
    y: baseY,
    radius: 3.8,
    group: boardGrp,
  };

  return {
    group,
    interactable,
    syncFound(foundIds = []) {
      for (const r of relicMeshes) {
        r.mesh.visible = foundIds.includes(r.id);
      }
    },
    update(elapsed) {
      for (const r of relicMeshes) {
        if (!r.mesh.visible) continue;
        r.mesh.rotation.y = elapsed * 1.4 + r.phase;
        r.mesh.position.y = r.baseY + Math.sin(elapsed * 2.5 + r.phase) * 0.06;
      }
    },
  };
}

export function createSparkGlideRun(scene, sampleTerrainHeight) {
  // 10 glowing sparks along the North bridge & L-path toward Balai Kincir
  const waypoints = [
    [0, -24, 2.2], [0, -32, 2.6], [0, -40, 2.8], [0, -48, 2.4], [0, -56, 2.4],
    [-14, -58, 2.4], [-28, -58, 2.5], [-44, -58, 2.5], [-46, -74, 2.6], [-46, -88, 2.6],
  ];

  const geo = createGenshinFourStarGeometry(0.56);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfff4c8,
    emissive: 0xffbe3d,
    emissiveIntensity: 1.05,
    roughness: 0.16,
    metalness: 0.35,
  });
  const inst = new THREE.InstancedMesh(geo, mat, waypoints.length);
  inst.name = 'SparkGlideRunStars';
  inst.frustumCulled = false;
  inst.visible = false;
  scene.add(inst);

  const sparks = waypoints.map(([x, z, yOff], idx) => ({
    x,
    z,
    baseY: Math.max(2.1, sampleTerrainHeight(x, z)) + yOff,
    collected: true,
    phase: idx * 0.7,
  }));

  let combo = 0;

  function resetAll() {
    combo = 0;
    inst.visible = false;
  }

  return {
    mesh: inst,
    total: sparks.length,
    resetAll,
    getCombo: () => combo,
    update() {
      inst.visible = false;
    },
  };
}

export function createFestivalFireworks(scene) {
  const MAX_PARTICLES = 144;
  const positions = new Float32Array(MAX_PARTICLES * 3);
  const colors = new Float32Array(MAX_PARTICLES * 3);
  const velocities = new Float32Array(MAX_PARTICLES * 3);
  const life = new Float32Array(MAX_PARTICLES);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.72,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);

  const palette = [
    new THREE.Color(0xffcf5c),
    new THREE.Color(0xff7d66),
    new THREE.Color(0x63e6b8),
    new THREE.Color(0x7cc8ff),
    new THREE.Color(0xff9ed2),
  ];

  let activeCount = 0;
  function launch(originX = 0, originZ = 0) {
    points.visible = true;
    activeCount = MAX_PARTICLES;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const burstIdx = Math.floor(i / 48);
      const bx = originX + (burstIdx - 1) * 14;
      const by = 18 + burstIdx * 4.5;
      const bz = originZ + (burstIdx === 1 ? -10 : 8);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 6 + Math.random() * 11;
      positions[i * 3] = bx;
      positions[i * 3 + 1] = by;
      positions[i * 3 + 2] = bz;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      velocities[i * 3 + 1] = Math.cos(phi) * spd + 4.5;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
      life[i] = 1.7 + Math.random() * 1.1;
      const col = palette[(burstIdx + (i % 3)) % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
  }

  return {
    points,
    launch,
    update(dt) {
      if (activeCount <= 0) return;
      let alive = 0;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (life[i] <= 0) {
          positions[i * 3 + 1] = -999;
          continue;
        }
        alive++;
        velocities[i * 3 + 1] -= 9.5 * dt;
        positions[i * 3] += velocities[i * 3] * dt;
        positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
        positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      }
      activeCount = alive;
      points.visible = alive > 0;
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function createFaunaSeeds(scene) {
  const gullGeo = new THREE.ConeGeometry(0.28, 1.05, 4);
  gullGeo.rotateZ(Math.PI / 2);
  const gulls = new THREE.InstancedMesh(gullGeo, new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.7 }), 14);
  gulls.frustumCulled = false;
  scene.add(gulls);
  const gullSeeds = Array.from({ length: 14 }, (_, i) => ({
    cx: i < 7 ? 0 : 28, cz: i < 7 ? 124 : -48, r: 22 + (i % 5) * 8, h: 17 + (i % 4) * 3.5, spd: 0.24 + (i % 4) * 0.07, phase: i * 1.1,
  }));

  const petals = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.24, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xffb7d1, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    44,
  );
  petals.frustumCulled = false;
  scene.add(petals);
  const petalSeeds = Array.from({ length: 44 }, (_, i) => ({
    x: 84 + Math.cos(i * 1.7) * (10 + (i % 9) * 4.4), z: Math.sin(i * 2.1) * (10 + (i % 8) * 4.6),
    y0: 3.0 + (i % 9) * 1.2, spd: 0.45 + (i % 5) * 0.12, phase: i * 0.8,
  }));

  const butterflies = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.26, 0.2),
    new THREE.MeshBasicMaterial({ color: 0xffe074, side: THREE.DoubleSide }),
    18,
  );
  butterflies.frustumCulled = false;
  scene.add(butterflies);
  const bflySeeds = Array.from({ length: 18 }, (_, i) => ({
    cx: i < 9 ? 66 : -68, cz: i < 9 ? 0 : 8, r: 5 + (i % 6) * 2.4, phase: i * 1.3,
  }));
  return { gulls, gullSeeds, petals, petalSeeds, butterflies, bflySeeds };
}

function updateFaunaGroup(mesh, seeds, dummy, placeFn) {
  for (let i = 0; i < seeds.length; i++) {
    placeFn(seeds[i], dummy);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function createLivingFauna(scene) {
  const dummy = new THREE.Object3D();
  const { gulls, gullSeeds, petals, petalSeeds, butterflies, bflySeeds } = createFaunaSeeds(scene);
  let lastFaunaUpdate = -1;
  return {
    update(_dt, elapsed) {
      if (lastFaunaUpdate >= 0 && elapsed - lastFaunaUpdate < 0.042) return;
      lastFaunaUpdate = elapsed;
      updateFaunaGroup(gulls, gullSeeds, dummy, (g, d) => {
        const ang = elapsed * g.spd + g.phase;
        d.position.set(g.cx + Math.cos(ang) * g.r, g.h + Math.sin(elapsed * 2.0 + g.phase) * 1.1, g.cz + Math.sin(ang) * g.r);
        d.rotation.set(0, -ang, Math.sin(elapsed * 5.2 + g.phase) * 0.2);
        d.scale.set(1, 0.35, 1.3);
      });
      updateFaunaGroup(petals, petalSeeds, dummy, (p, d) => {
        const fall = (elapsed * p.spd + p.phase) % 10.5;
        d.position.set(p.x + Math.sin(elapsed * 1.3 + p.phase) * 2.2, Math.max(1.7, p.y0 + 10.5 - fall), p.z + Math.cos(elapsed * 1.1 + p.phase) * 1.9);
        d.rotation.set(elapsed * 1.8 + p.phase, elapsed * 1.2, elapsed * 0.9);
        d.scale.setScalar(1);
      });
      updateFaunaGroup(butterflies, bflySeeds, dummy, (b, d) => {
        const ang = elapsed * 0.75 + b.phase;
        d.position.set(b.cx + Math.cos(ang) * b.r, 2.6 + Math.sin(elapsed * 4.5 + b.phase) * 0.45, b.cz + Math.sin(ang * 1.4) * b.r);
        d.rotation.set(Math.sin(elapsed * 14 + b.phase) * 0.6, -ang, 0);
        d.scale.setScalar(1);
      });
    },
  };
}

export function createExtraToyboxes(scene, colliders, sampleTerrainHeight, spawnGlbProp = null) {
  const items = [];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdba548, roughness: 0.35, metalness: 0.55 });

  // 1. Lonceng Kuil Sakura (Pulau Jepang — Polyfork CC BY 4.0 Temple Bell Pavilion)
  {
    const x = 63.5;
    const z = -18.5;
    const ry = 0.25;
    const y = sampleTerrainHeight(x, z);
    const grp = new THREE.Group();
    grp.name = 'Asia3D_PF_TempleBell';
    grp.position.set(x, y, z);
    grp.rotation.y = ry;
    const bellHolder = new THREE.Group();
    grp.add(bellHolder);
    scene.add(grp);
    colliders.addBox(x, z, 2.35, 2.35, -ry, y + 4.8);
    const entry = {
      id: 'toy-bell', kind: 'toybox', label: 'Lonceng Kuil Sakura',
      x, z, y, radius: 4.5, group: grp, animMesh: bellHolder, strikerMesh: null, pulse: 0,
    };
    if (typeof spawnGlbProp === 'function') {
      entry.ready = spawnGlbProp('pf-temple-bell-pavilion.glb', { targetHeight: 4.6, cast: true, receive: true })
        .then(m => {
          m.position.y = -0.05;
          bellHolder.add(m);
          const bellNode = m.getObjectByName('bell');
          const strikerNode = m.getObjectByName('striker');
          if (bellNode) entry.animMesh = bellNode;
          if (strikerNode) entry.strikerMesh = strikerNode;
        })
        .catch(() => {});
    }
    items.push(entry);
  }

  // 2. Bedug Nusantara (Alun-Alun SW — Polyfork CC BY 4.0 War Drum on Frame)
  {
    const x = -11;
    const z = 11;
    const ry = -Math.PI * 0.25;
    const y = sampleTerrainHeight(x, z);
    const grp = new THREE.Group();
    grp.name = 'Asia3D_PF_BedugNusantara';
    grp.position.set(x, y, z);
    grp.rotation.y = ry;
    const drumHolder = new THREE.Group();
    grp.add(drumHolder);
    scene.add(grp);
    colliders.addBox(x, z, 1.35, 1.05, -ry, y + 2.7);
    const entry = {
      id: 'toy-bedug', kind: 'toybox', label: 'Bedug Nusantara',
      x, z, y, radius: 3.4, group: grp, animMesh: drumHolder, pulse: 0,
    };
    if (typeof spawnGlbProp === 'function') {
      entry.ready = spawnGlbProp('pf-war-drum-frame.glb', { targetHeight: 2.55, cast: true, receive: true })
        .then(m => {
          m.position.y = -0.04;
          drumHolder.add(m);
        })
        .catch(() => {});
    }
    items.push(entry);
  }

  // 3. Kincir Doa Himalaya (Pulau Tiongkok)
  {
    const x = -56;
    const z = -88;
    const y = sampleTerrainHeight(x, z);
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.7, 10), woodMat);
    base.position.y = 0.35;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.15, 12), brassMat);
    wheel.position.y = 1.3;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.45, 12), brassMat);
    cap.position.y = 2.08;
    grp.add(base, wheel, cap);
    scene.add(grp);
    colliders.addCircle(x, z, 0.9, y + 2.5);
    items.push({ id: 'toy-prayer-wheel', kind: 'toybox', label: 'Kincir Doa Himalaya', x, z, y, radius: 3.0, group: grp, animMesh: wheel, pulse: 0 });
  }

  return items;
}

export const SEAT_SPOTS = [
  { id: 'seat-alun-1', label: 'Bangku Alun-Alun Barat', x: -10.5, z: -7.5, ry: 0.72, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-alun-2', label: 'Bangku Alun-Alun Timur', x: 10.5, z: -7.5, ry: -0.72, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-hall-1', label: 'Kursi Balai Agung Barat', x: -6.8, z: -72.2, ry: Math.PI / 2, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-hall-2', label: 'Kursi Balai Agung Timur', x: 6.8, z: -72.2, ry: -Math.PI / 2, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-culinary-1', label: 'Kursi Rumah Jamuan Asia', x: -84.0, z: -28.0, ry: Math.PI / 2, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-ramen-2', label: 'Kursi Stool Kedai Ramen', x: -53.5, z: -13.5, ry: -0.45, model: 'stall-stool.glb', height: 0.44, seatOffset: 0.44 },
  { id: 'seat-shop-1', label: 'Bangku Kios Suvenir', x: -75.5, z: 27.5, ry: 0.45, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-sakura-1', label: 'Kursi Rumah Teh Sakura', x: 88.0, z: -6.0, ry: 0, model: 'stall-bench.glb', height: 0.46, seatOffset: 0.46 },
  { id: 'seat-sakura-2', label: 'Bangku Taman Sakura', x: 64.0, z: 14.0, ry: 2.3, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-west-1', label: 'Kursi Rumah Astronom Barat', x: -122.0, z: -5.5, ry: 0, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-north-1', label: 'Kursi Balai Kincir Utara', x: -41.0, z: -104.0, ry: -Math.PI / 2, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
  { id: 'seat-south-1', label: 'Kursi Rumah Nakhoda Senja', x: 22.0, z: 86.5, ry: 0, model: 'stall-bench.glb', height: 0.48, seatOffset: 0.48 },
];

export function resolveSeatSurface(seat) {
  if (!seat) return 0;
  return (seat.y ?? 0) + (seat.seatOffset ?? 0.48) + 0.085;
}

export function computeSeatStandPoint(seat) {
  if (!seat) return { x: 0, z: 0 };
  const ry = seat.ry || 0;
  return {
    x: seat.x + Math.sin(ry) * 1.45,
    z: seat.z + Math.cos(ry) * 1.45,
  };
}

export function createSittableSeats(scene, colliders, sampleGroundFn, spawnGlbProp) {
  const ringGeo = new THREE.RingGeometry(0.68, 0.8, 18);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe6be70,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.42,
  });
  const fallbackWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a28, roughness: 0.78 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x1d4d3e, roughness: 0.65 });

  const seats = [];
  const readyList = [];

  for (const sp of SEAT_SPOTS) {
    const gInfo = sampleGroundFn(sp.x, sp.z);
    const y = typeof gInfo === 'number' ? gInfo : (gInfo?.height ?? 1.5);
    const grp = new THREE.Group();
    grp.name = `Seat_${sp.id}`;
    grp.position.set(sp.x, y, sp.z);
    grp.rotation.y = sp.ry;

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    grp.add(ring);

    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(sp.model === 'stall-stool.glb' ? 0.48 : 1.72, 0.09, 0.48),
      cushionMat,
    );
    cushion.position.set(0, sp.seatOffset + 0.04, 0);
    grp.add(cushion);

    const loadP = typeof spawnGlbProp === 'function'
      ? spawnGlbProp(sp.model, { targetHeight: sp.height }).then(m => {
        // KayKit stall-bench long axis is Z; rotate so it aligns along local X with the cushion.
        if (sp.model === 'stall-bench.glb') m.rotation.y = Math.PI / 2;
        grp.add(m);
      }).catch(() => {
        const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.56), fallbackWoodMat);
        seatPlank.position.y = sp.seatOffset;
        grp.add(seatPlank);
      })
      : Promise.resolve();
    readyList.push(loadP);

    scene.add(grp);
    colliders?.addCircle?.(sp.x, sp.z, 0.58, y + 1.0);

    const { x: standX, z: standZ } = computeSeatStandPoint(sp);
    seats.push({
      id: sp.id,
      kind: 'seat',
      label: sp.label,
      x: sp.x,
      z: sp.z,
      y,
      ry: sp.ry,
      seatY: y + sp.seatOffset + 0.085,
      seatSurfaceY: y + sp.seatOffset + 0.085,
      seatOffset: sp.seatOffset,
      model: sp.model,
      standX,
      standZ,
      radius: 2.9,
      group: grp,
    });
  }

  return {
    seats,
    ready: Promise.allSettled(readyList),
  };
}

// Paved road & bridge graph matching AVENUE_SPECS, BRIDGES, and Grand Hall porches
const ROAD_NODES = [
  { id: 'c-n',   x: 0,     z: -17 },
  { id: 'c-ne',  x: 12.5,  z: -12.5 },
  { id: 'c-e',   x: 17,    z: 0 },
  { id: 'c-se',  x: 12.5,  z: 12.5 },
  { id: 'c-s',   x: 0,     z: 17 },
  { id: 'c-sw',  x: -12.5, z: 12.5 },
  { id: 'c-w',   x: -17,   z: 0 },
  { id: 'c-nw',  x: -12.5, z: -12.5 },

  { id: 'n-b',   x: 0,     z: -48 },
  { id: 'n-x',   x: 0,     z: -58 },
  { id: 'n-h',   x: 0,     z: -62.5, porch: true },
  { id: 'n-wl',  x: -46,   z: -58 },
  { id: 'n-wh',  x: -46,   z: -92,   porch: true },
  { id: 'n-e1',  x: 19.5,  z: -58 },
  { id: 'n-e2',  x: 19.5,  z: -97 },
  { id: 'n-e3',  x: 38,    z: -102 },
  { id: 'n-cat', x: 38,    z: -110 },

  { id: 'e-b',   x: 48,    z: 0 },
  { id: 'e-h',   x: 76,    z: 0,     porch: true },
  { id: 'e-rel', x: 76,    z: 14 },

  { id: 's-b',   x: 0,     z: 48 },
  { id: 's-h',   x: 0,     z: 92 },
  { id: 's-hd',  x: 11,    z: 92,    porch: true },
  { id: 's-j',   x: 0,     z: 104 },
  { id: 's-rel', x: -14,   z: 104 },
  { id: 's-p',   x: 0,     z: 142 },

  { id: 'w-b',   x: -48,   z: 0 },
  { id: 'w-c',   x: -78,   z: 0 },
  { id: 'w-cd',  x: -78,   z: -16.5, porch: true },
  { id: 'w-g',   x: -94,   z: 0 },
  { id: 'w-gd',  x: -94,   z: 22 },
  { id: 'w-o',   x: -114,  z: 0,     porch: true },
];

const ROAD_EDGE_PAIRS = [
  ['c-n', 'c-ne'], ['c-ne', 'c-e'], ['c-e', 'c-se'], ['c-se', 'c-s'],
  ['c-s', 'c-sw'], ['c-sw', 'c-w'], ['c-w', 'c-nw'], ['c-nw', 'c-n'],
  ['c-n', 'n-b'], ['n-b', 'n-x'], ['n-x', 'n-h'], ['n-x', 'n-wl'], ['n-wl', 'n-wh'], ['n-x', 'n-e1'], ['n-e1', 'n-e2'], ['n-e2', 'n-e3'], ['n-e3', 'n-cat'],
  ['c-e', 'e-b'], ['e-b', 'e-h'], ['e-h', 'e-rel'],
  ['c-s', 's-b'], ['s-b', 's-h'], ['s-h', 's-hd'], ['s-h', 's-j'], ['s-j', 's-rel'], ['s-j', 's-p'],
  ['c-w', 'w-b'], ['w-b', 'w-c'], ['w-c', 'w-cd'], ['w-c', 'w-g'], ['w-g', 'w-gd'], ['w-g', 'w-o'],
];

const ROAD_NODE_INDEX = new Map(ROAD_NODES.map((n, i) => [n.id, i]));
const ROAD_EDGES = ROAD_EDGE_PAIRS.map(([aId, bId]) => {
  const a = ROAD_NODE_INDEX.get(aId);
  const b = ROAD_NODE_INDEX.get(bId);
  const na = ROAD_NODES[a];
  const nb = ROAD_NODES[b];
  return { a, b, len: Math.hypot(nb.x - na.x, nb.z - na.z) };
});

function projectOntoRoadNetwork(x, z) {
  let best = { edgeIdx: 0, t: 0, px: ROAD_NODES[0].x, pz: ROAD_NODES[0].z, dist: Infinity };
  for (let i = 0; i < ROAD_EDGES.length; i++) {
    const e = ROAD_EDGES[i];
    const na = ROAD_NODES[e.a];
    const nb = ROAD_NODES[e.b];
    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    const len2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - na.x) * dx + (z - na.z) * dz) / len2));
    const px = na.x + dx * t;
    const pz = na.z + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best.dist) best = { edgeIdx: i, t, px, pz, dist: d };
  }
  return best;
}

export function buildStarRouteWaypoints(fx, fz, tx, tz) {
  const direct = Math.hypot(tx - fx, tz - fz);
  if (direct < 10) return [[fx, fz], [tx, tz]];

  const startProj = projectOntoRoadNetwork(fx, fz);
  const endProj = projectOntoRoadNetwork(tx, tz);

  // If both points sit right on the same road edge, run straight along that road segment
  if (startProj.edgeIdx === endProj.edgeIdx) {
    const out = [[startProj.px, startProj.pz], [endProj.px, endProj.pz]];
    if (endProj.dist > 3.5 && !ROAD_NODES[ROAD_EDGES[endProj.edgeIdx].b]?.porch) {
      out.push([tx, tz]);
    }
    return out;
  }

  // Tiny Dijkstra over the 30-node road graph with virtual start (S) and end (E) nodes
  const nBase = ROAD_NODES.length;
  const S = nBase;
  const E = nBase + 1;
  const coords = ROAD_NODES.map(n => [n.x, n.z]);
  coords.push([startProj.px, startProj.pz], [endProj.px, endProj.pz]);
  const adj = Array.from({ length: nBase + 2 }, () => []);
  for (const e of ROAD_EDGES) {
    adj[e.a].push([e.b, e.len]);
    adj[e.b].push([e.a, e.len]);
  }
  const connectVirtual = (vIdx, proj) => {
    const e = ROAD_EDGES[proj.edgeIdx];
    const dA = proj.t * e.len;
    const dB = (1 - proj.t) * e.len;
    adj[vIdx].push([e.a, dA]); adj[e.a].push([vIdx, dA]);
    adj[vIdx].push([e.b, dB]); adj[e.b].push([vIdx, dB]);
  };
  connectVirtual(S, startProj);
  connectVirtual(E, endProj);

  const dist = new Float64Array(nBase + 2).fill(Infinity);
  const prev = new Int32Array(nBase + 2).fill(-1);
  const used = new Uint8Array(nBase + 2);
  dist[S] = 0;
  for (let step = 0; step < nBase + 2; step++) {
    let u = -1;
    let bestD = Infinity;
    for (let i = 0; i < nBase + 2; i++) {
      if (!used[i] && dist[i] < bestD) { bestD = dist[i]; u = i; }
    }
    if (u < 0 || u === E) break;
    used[u] = 1;
    for (const [v, w] of adj[u]) {
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w;
        prev[v] = u;
      }
    }
  }

  const pts = [];
  let cur = E;
  while (cur !== -1) {
    pts.push(coords[cur]);
    cur = prev[cur];
  }
  pts.reverse();
  if (pts.length < 2) return [[fx, fz], [tx, tz]];

  // Only append final off-road leg if destination is outdoors (not inside a Grand Hall behind a wall)
  const endEdge = ROAD_EDGES[endProj.edgeIdx];
  const nearPorch = (endProj.t > 0.7 && ROAD_NODES[endEdge.b]?.porch)
    || (endProj.t < 0.3 && ROAD_NODES[endEdge.a]?.porch);
  if (!nearPorch && endProj.dist > 3.5 && endProj.dist < 28) {
    pts.push([tx, tz]);
  }
  // Deduplicate tiny segments
  const clean = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const last = clean[clean.length - 1];
    if (Math.hypot(pts[i][0] - last[0], pts[i][1] - last[1]) > 0.25) clean.push(pts[i]);
  }
  return clean.length >= 2 ? clean : [[fx, fz], [tx, tz]];
}

function samplePolylineWithTangent(pts, distAlong) {
  let rem = distAlong;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const seg = Math.hypot(dx, dz);
    if (seg < 1e-4) continue;
    if (rem <= seg) {
      const t = rem / seg;
      return { x: x1 + dx * t, z: z1 + dz * t, dx: dx / seg, dz: dz / seg };
    }
    rem -= seg;
  }
  const n = pts.length;
  const dx = pts[n - 1][0] - pts[n - 2][0];
  const dz = pts[n - 1][1] - pts[n - 2][1];
  const seg = Math.hypot(dx, dz) || 1;
  return { x: pts[n - 1][0], z: pts[n - 1][1], dx: dx / seg, dz: dz / seg };
}

function createRoadChevronStarMarker(colorHex = 0xffd56e) {
  const grp = new THREE.Group();
  // Sleek ground-hugging directional chevron arrow pointing along +Z
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.56);
  shape.lineTo(0.56, -0.26);
  shape.lineTo(0.32, -0.44);
  shape.lineTo(0, 0.06);
  shape.lineTo(-0.32, -0.44);
  shape.lineTo(-0.56, -0.26);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(Math.PI / 2);
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const arrow = new THREE.Mesh(geo, arrowMat);
  grp.add(arrow);

  const glowGeo = new THREE.ShapeGeometry(shape);
  glowGeo.rotateX(Math.PI / 2);
  const glowMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.scale.set(1.26, 1, 1.26);
  glow.position.y = -0.02;
  grp.add(glow);

  grp.userData.arrowMat = arrowMat;
  grp.userData.glowMat = glowMat;
  return grp;
}

const HALL_INDOOR_GUIDES = [
  { id: 'observatory-house', cx: -126, cz: 0, rotY: Math.PI / 2, halfW: 11, halfD: 9, porchX: -114, porchZ: 0, doorX: -117, doorZ: 0, deskX: -123.5, deskZ: 0, tableX: -125.8, tableZ: 0 },
  { id: 'sakura-house', cx: 88, cz: 0, rotY: -Math.PI / 2, halfW: 12, halfD: 9, porchX: 76, porchZ: 0, doorX: 79, doorZ: 0, deskX: 85.5, deskZ: 0, tableX: 87.8, tableZ: 0 },
  { id: 'harbor-house', cx: 22, cz: 92, rotY: -Math.PI / 2, halfW: 11, halfD: 9, porchX: 11, porchZ: 92, doorX: 13, doorZ: 92, deskX: 19.5, deskZ: 92, tableX: 21.8, tableZ: 92 },
  { id: 'culinary-house', cx: -78, cz: -28, rotY: 0, halfW: 11, halfD: 9, porchX: -78, porchZ: -16.5, doorX: -78, doorZ: -19, deskX: -78, deskZ: -25.5, tableX: -78, tableZ: -27.8 },
  { id: 'windmill-house', cx: -46, cz: -104, rotY: 0, halfW: 11, halfD: 9, porchX: -46, porchZ: -92, doorX: -46, doorZ: -95, deskX: -46, deskZ: -101.5, tableX: -46, tableZ: -103.8 },
  { id: 'grand-hall', cx: 0, cz: -76, rotY: 0, halfW: 13, halfD: 11, porchX: 0, porchZ: -62.5, doorX: 0, doorZ: -65, deskX: 0, deskZ: -73.0, tableX: 0, tableZ: -75.8 },
];

function toGuideLocal(guide, x, z) {
  const dx = x - guide.cx;
  const dz = z - guide.cz;
  const ry = guide.rotY || 0;
  if (!ry) return { lx: dx, lz: dz };
  const c = Math.cos(ry);
  const s = Math.sin(ry);
  return { lx: dx * c - dz * s, lz: dx * s + dz * c };
}

export function resolveHallIndoorGuide(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  for (const g of HALL_INDOOR_GUIDES) {
    const { lx, lz } = toGuideLocal(g, x, z);
    if (Math.abs(lx) <= g.halfW + 0.6 && Math.abs(lz) <= g.halfD + 0.6) return g;
  }
  return null;
}

function computeIndoorTrailConfig(guide, focusPos) {
  const { lx, lz } = toGuideLocal(guide, focusPos.x, focusPos.z);
  const insideRoom = Math.abs(lx) <= guide.halfW - 0.3 && lz <= guide.halfD - 0.8 && lz >= -guide.halfD;
  if (insideRoom) {
    return {
      pts: [[focusPos.x, focusPos.z], [guide.deskX, guide.deskZ]],
      minDistAhead: 0.9,
      endMargin: 0.95,
    };
  }
  const cdx = guide.deskX - guide.porchX;
  const cdz = guide.deskZ - guide.porchZ;
  const cLen = Math.hypot(cdx, cdz) || 1;
  const along = Math.max(0, Math.min(cLen, ((focusPos.x - guide.porchX) * cdx + (focusPos.z - guide.porchZ) * cdz) / cLen));
  return {
    pts: [[guide.porchX, guide.porchZ], [guide.doorX, guide.doorZ], [guide.deskX, guide.deskZ]],
    minDistAhead: Math.max(0.8, along + 0.75),
    endMargin: 0.95,
  };
}

function paintDirectionalTrail(trailStars, trailRoot, sampleY, pts, opts) {
  const { elapsed, step, minDistAhead, endMargin, yLift, scale, slopeFollow } = opts;
  let totalLen = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    totalLen += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  }
  const count = trailStars.length;
  const maxK = Math.floor(Math.max(0, totalLen - minDistAhead - endMargin) / step);
  const startK = Math.max(0, maxK - (count - 1));
  let visibleCount = 0;
  for (let i = 0; i < count; i++) {
    const ts = trailStars[i];
    const k = maxK - i;
    if (k < startK || k < 0) {
      ts.visible = false;
      continue;
    }
    const distFromStart = totalLen - endMargin - k * step;
    if (distFromStart < minDistAhead || distFromStart > totalLen - 0.65) {
      ts.visible = false;
      continue;
    }
    const sample = samplePolylineWithTangent(pts, distFromStart);
    const groundY = sampleY(sample.x, sample.z);
    let slopePitch = 0;
    if (slopeFollow) {
      const aheadY = sampleY(sample.x + sample.dx * 1.5, sample.z + sample.dz * 1.5);
      slopePitch = Math.max(-0.35, Math.min(0.35, Math.atan2(-(aheadY - groundY), 1.5)));
    }
    ts.visible = true;
    visibleCount += 1;
    ts.scale.setScalar(scale);
    ts.position.set(sample.x, groundY + yLift, sample.z);
    ts.rotation.set(0, Math.atan2(sample.dx, sample.dz), 0);
    if (slopePitch) ts.rotateX(slopePitch);

    const wave = 0.55 + 0.45 * Math.sin(elapsed * 4.4 - i * 0.72);
    ts.userData.arrowMat.opacity = 0.6 + 0.36 * wave;
    ts.userData.glowMat.opacity = 0.26 + 0.44 * wave;
  }
  trailRoot.visible = visibleCount > 0;
}

/**
 * 3D Golden Sky Pillar + 2 Target Stars + 18 Stationary Road-Anchored Directional Chevron-Stars.
 * When targeting an indoor Grand Hall station, stands outside the doorway first, then hands off to
 * glowing indoor floor arrows straight into the hall's interactive book/table area on arrival.
 */
export function createQuestWaypointBeacon(scene, sampleGroundFn) {
  const grp = new THREE.Group();
  grp.name = 'QuestWaypointBeacon';
  grp.visible = false;

  const sampleY = (x, z) => {
    const res = sampleGroundFn(x, z);
    const h = typeof res === 'number' ? res : (res?.walkable ? res.height : 1.2);
    return Math.max(1.2, Number.isFinite(h) ? h : 1.4);
  };

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffd56e,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.05, 58, 12, 1, true), beamMat);
  beam.position.y = 29;
  grp.add(beam);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe28a,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.85, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  grp.add(ring);

  const star = createGenshinStarMarker({ radius: 1.05, haloScale: 3.6 });
  star.position.y = 11.2;
  grp.add(star);

  const lowStar = createGenshinStarMarker({ radius: 0.44, haloScale: 2.6 });
  lowStar.position.y = 3.0;
  grp.add(lowStar);

  scene.add(grp);

  const TRAIL_COUNT = 18;
  const ROAD_STEP = 6.5;
  const INDOOR_STEP = 2.05;
  const trailRoot = new THREE.Group();
  trailRoot.name = 'QuestGuidingStarTrail';
  trailRoot.visible = false;
  const trailStars = [];
  for (let i = 0; i < TRAIL_COUNT; i++) {
    const marker = createRoadChevronStarMarker(0xffd56e);
    trailRoot.add(marker);
    trailStars.push(marker);
  }
  scene.add(trailRoot);

  let active = false;
  let cutsceneHidden = false;
  let tx = 0;
  let tz = 0;
  let baseY = 2;
  let activeHallGuide = null;
  let inIndoorStage = false;

  return {
    setCutsceneHidden(flag) {
      cutsceneHidden = Boolean(flag);
      if (cutsceneHidden) {
        grp.visible = false;
        trailRoot.visible = false;
      }
    },
    isIndoorGuideActive() {
      return Boolean(active && activeHallGuide && inIndoorStage);
    },
    setTarget(x, z, colorHex = 0xffd56e) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) {
        active = false;
        activeHallGuide = null;
        inIndoorStage = false;
        grp.visible = false;
        trailRoot.visible = false;
        return;
      }
      active = true;
      tx = x;
      tz = z;
      activeHallGuide = resolveHallIndoorGuide(x, z);
      inIndoorStage = false;
      const bx = activeHallGuide ? activeHallGuide.porchX : tx;
      const bz = activeHallGuide ? activeHallGuide.porchZ : tz;
      baseY = sampleY(bx, bz);
      grp.position.set(bx, baseY, bz);
      beamMat.color.setHex(colorHex);
      ringMat.color.setHex(colorHex);
      for (const ts of trailStars) {
        ts.userData.glowMat?.color.setHex(colorHex);
        if (ts.userData.starGem?.children[0]?.material?.emissive) {
          ts.userData.starGem.children[0].material.emissive.setHex(colorHex);
        }
      }
      grp.visible = !cutsceneHidden;
      trailRoot.visible = !cutsceneHidden;
    },
    clear() {
      active = false;
      activeHallGuide = null;
      inIndoorStage = false;
      grp.visible = false;
      trailRoot.visible = false;
    },
    update(elapsed, focusPos = null) {
      if (!active || cutsceneHidden) {
        grp.visible = false;
        trailRoot.visible = false;
        return;
      }

      if (activeHallGuide && focusPos) {
        const porchDist = Math.hypot(activeHallGuide.porchX - focusPos.x, activeHallGuide.porchZ - focusPos.z);
        const { lx, lz } = toGuideLocal(activeHallGuide, focusPos.x, focusPos.z);
        const insideHall = Math.abs(lx) <= activeHallGuide.halfW + 0.5 && Math.abs(lz) <= activeHallGuide.halfD + 0.5;
        if (!inIndoorStage && (porchDist <= 5.6 || insideHall)) inIndoorStage = true;
        else if (inIndoorStage && !insideHall && porchDist > 8.4) inIndoorStage = false;
      } else {
        inIndoorStage = false;
      }

      if (activeHallGuide && inIndoorStage && focusPos) {
        const g = activeHallGuide;
        const deskY = sampleY(g.deskX, g.deskZ);
        const distToDesk = Math.hypot(g.deskX - focusPos.x, g.deskZ - focusPos.z);
        grp.position.set(g.deskX, deskY, g.deskZ);
        grp.visible = true;
        beam.visible = false;
        star.visible = false;
        ring.visible = distToDesk > 0.7;
        ringMat.opacity = 0.72 * Math.min(1, Math.max(0.25, distToDesk / 2.6));
        ring.scale.setScalar(0.72 + Math.sin(elapsed * 3.1) * 0.08);
        lowStar.visible = true;
        lowStar.position.set(
          g.tableX - g.deskX,
          1.92 + Math.sin(elapsed * 3.0 + 1.2) * 0.16,
          g.tableZ - g.deskZ,
        );
        lowStar.rotation.y = -elapsed * 1.8;
        lowStar.scale.setScalar(0.84);

        if (distToDesk < 1.65) {
          trailRoot.visible = false;
          return;
        }
        const cfg = computeIndoorTrailConfig(g, focusPos);
        paintDirectionalTrail(trailStars, trailRoot, sampleY, cfg.pts, {
          elapsed,
          step: INDOOR_STEP,
          minDistAhead: cfg.minDistAhead,
          endMargin: cfg.endMargin,
          yLift: 0.16,
          scale: 0.78,
          slopeFollow: false,
        });
        return;
      }

      const bx = activeHallGuide ? activeHallGuide.porchX : tx;
      const bz = activeHallGuide ? activeHallGuide.porchZ : tz;
      baseY = sampleY(bx, bz);
      grp.position.set(bx, baseY, bz);
      beam.visible = true;
      star.visible = true;
      ring.visible = true;
      lowStar.visible = true;

      const dx = focusPos ? bx - focusPos.x : 40;
      const dz = focusPos ? bz - focusPos.z : 0;
      const directDist = Math.hypot(dx, dz);
      const fade = activeHallGuide
        ? Math.min(1, Math.max(0.35, (directDist - 3.2) / 4.8))
        : (directDist < 3.5 ? 0 : Math.min(1, (directDist - 3.5) / 5.0));
      grp.visible = fade > 0.02;
      if (grp.visible) {
        const pulse = 0.88 + Math.sin(elapsed * 2.8) * 0.14;
        beamMat.opacity = 0.34 * fade * pulse;
        ringMat.opacity = 0.72 * fade;
        ring.scale.setScalar(0.95 + Math.sin(elapsed * 3.1) * 0.12);
        star.position.y = 11.2 + Math.sin(elapsed * 2.2) * 0.55;
        star.rotation.y = elapsed * 1.4;
        star.scale.setScalar(Math.max(0.01, fade));
        lowStar.position.set(0, 3.0 + Math.sin(elapsed * 3.0 + 1.2) * 0.22, 0);
        lowStar.rotation.y = -elapsed * 1.8;
        lowStar.scale.setScalar(Math.max(0.01, fade));
      }

      if (!focusPos || directDist < 6.5) {
        trailRoot.visible = false;
        return;
      }
      const pts = buildStarRouteWaypoints(focusPos.x, focusPos.z, tx, tz);
      paintDirectionalTrail(trailStars, trailRoot, sampleY, pts, {
        elapsed,
        step: ROAD_STEP,
        minDistAhead: 3.2,
        endMargin: 2.6,
        yLift: 0.34,
        scale: 1.0,
        slopeFollow: true,
      });
    },
  };
}

export const FESTIVAL_RELIC_SPECS = [
  {
    id: 'north',
    questId: 'quest-1',
    name: 'Lentera Naga Emas',
    country: 'Tiongkok',
    island: 'Pulau Tiongkok · Bukit Bambu',
    short: 'CHN',
    color: 0x4fd1a5,
    hex: '#4fd1a5',
    mode: 'airborne',
    x: 18.5,
    y: 34.5,
    z: -61.5,
    catapultId: 'catapult-north',
    catapultX: 38,
    catapultZ: -110,
    guideRings: [
      [28.0, 26.5, -89.5],
      [23.2, 33.8, -75.5],
      [18.5, 34.5, -61.5],
    ],
    catchRadius: 7.8,
    unlockHint: 'Lentera Naga tersangkut pusaran angin tinggi! Naik Katapel Pulau Tiongkok di utara, tahan SPASI untuk membuka Payung Angin Bangasa, lalu sambar di udara!',
  },
  {
    id: 'east',
    questId: 'quest-4',
    name: 'Cawan Teh Sakura',
    country: 'Jepang',
    island: 'Pulau Jepang · Tanjung Sakura',
    short: 'JPN',
    color: 0xff9eb8,
    hex: '#f094ae',
    mode: 'ground',
    x: 76,
    z: 14,
    challengeX: 88,
    challengeZ: 0,
    unlockHint: 'Segel Cawan Teh Sakura masih tertutup. Selesaikan 1 Upacara Seduh Teh di Rumah Teh Sakura bersama Sensei Hana untuk membukanya!',
  },
  {
    id: 'west',
    questId: 'quest-3',
    name: 'Astrolab Rempah',
    country: 'India',
    island: 'Pulau India · Bazar Rempah',
    short: 'IND',
    color: 0xffb347,
    hex: '#f09a44',
    mode: 'ground',
    x: -94,
    z: 22,
    challengeX: -125.8,
    challengeZ: 0,
    unlockHint: 'Segel Astrolab Rempah masih tertutup. Masuk ke Rumah Astronom (ikuti panah lantai ke area buku / Meja Kuis) atau temui Astronom Farid untuk menjawab 4 soal Kuis Budaya & Sejarah India!',
  },
  {
    id: 'south',
    questId: 'quest-5',
    name: 'Mahkota Stupa Nusantara',
    country: 'Indonesia',
    island: 'Pulau Indonesia · Dermaga Nusantara',
    short: 'IDN',
    color: 0xff6b57,
    hex: '#ef6c57',
    mode: 'ground',
    x: -14,
    z: 104,
    challengeX: 22,
    challengeZ: 92,
    unlockHint: 'Segel Mahkota Stupa masih tertutup. Bicara dulu dengan Nakhoda Bima di depan Rumah Nakhoda, lalu ambil & antarkan seluruh 4 rute paket dari dalam Rumah Nakhoda untuk membukanya!',
  },
];

export function buildRelicMesh(relicId, colorHex = 0xffd56e, scale = 1) {
  const grp = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d57a,
    emissive: colorHex,
    emissiveIntensity: 0.55,
    roughness: 0.24,
    metalness: 0.68,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: colorHex,
    emissiveIntensity: 1.35,
    roughness: 0.16,
    metalness: 0.28,
  });

  if (relicId === 'north') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.72, 8), coreMat);
    const topCap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.22, 8), goldMat);
    topCap.position.y = 0.45;
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.12, 8), goldMat);
    botCap.position.y = -0.40;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 8, 24), goldMat);
    ring.rotation.x = Math.PI * 0.35;
    grp.add(body, topCap, botCap, ring);
  } else if (relicId === 'east') {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.22, 0.36, 14), coreMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 20), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.17;
    const blossom = new THREE.Mesh(createGenshinFourStarGeometry(0.26), coreMat);
    blossom.position.y = 0.46;
    grp.add(bowl, rim, blossom);
  } else if (relicId === 'west') {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 24), goldMat);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24), goldMat);
    r2.rotation.y = Math.PI / 2;
    const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.03, 8, 20), goldMat);
    r3.rotation.x = Math.PI / 2;
    const sun = new THREE.Mesh(createGenshinFourStarGeometry(0.2), coreMat);
    grp.add(r1, r2, r3, sun);
  } else {
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.18, 10), goldMat);
    tier1.position.y = -0.24;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), coreMat);
    bell.position.y = -0.14;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 8), goldMat);
    spire.position.y = 0.36;
    grp.add(tier1, bell, spire);
  }

  const halo = createGenshinStarMarker({ radius: 0.2, color: 0xfff7dc, emissive: colorHex, emissiveIntensity: 1.1, haloScale: 4.2 });
  halo.position.y = 0.08;
  grp.add(halo);
  grp.scale.setScalar(scale);
  return grp;
}

/**
 * 5 Stone-and-Gold Festival Seal Pillars encircling the Alun-Alun Central Fountain.
 * The 4 cardinal pedestals hold sculpted 3D Relics and animate during the opening storm cutscene.
 */
export function createFestivalSealPillars(scene, sampleTerrainHeight) {
  const cy = sampleTerrainHeight(0, 0);
  const root = new THREE.Group();
  root.name = 'AlunAlun_FestivalSealPillars';

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8e8676, roughness: 0.88 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcca14e, roughness: 0.36, metalness: 0.62 });

  const defs = [
    { id: 'north',  x: 0.0,  z: -5.5, color: 0x4fd1a5, dirX: 0.12,  dirZ: -1.0 },
    { id: 'east',   x: 5.5,  z: 0.0,  color: 0xff9eb8, dirX: 1.0,   dirZ: 0.15 },
    { id: 'south',  x: 0.0,  z: 5.5,  color: 0xff6b57, dirX: -0.22, dirZ: 1.0 },
    { id: 'west',   x: -5.5, z: 0.0,  color: 0xffb347, dirX: -1.0,  dirZ: 0.2 },
    { id: 'center', x: 3.9,  z: -3.9, color: 0xffe073, dirX: 0,     dirZ: 0 },
  ];

  const pillars = defs.map((def, idx) => {
    const grp = new THREE.Group();
    grp.position.set(def.x, cy, def.z);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.24, 8), stoneMat);
    base.position.y = 0.12;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 1.35, 8), stoneMat);
    shaft.position.y = 0.88;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.16, 8), trimMat);
    collar.position.y = 1.60;
    grp.add(base, shaft, collar);

    const isRelic = def.id !== 'center';
    const starMat = new THREE.MeshStandardMaterial({
      color: 0x56605a,
      emissive: def.color,
      emissiveIntensity: 0.06,
      roughness: 0.25,
      metalness: 0.45,
    });
    const starMesh = new THREE.Mesh(createGenshinFourStarGeometry(isRelic ? 0.18 : 0.32), starMat);
    starMesh.position.y = 2.02;
    grp.add(starMesh);

    let relicHolder = null;
    let trailMesh = null;
    if (isRelic) {
      relicHolder = buildRelicMesh(def.id, def.color, 0.82);
      relicHolder.position.set(def.x, cy + 2.35, def.z);
      relicHolder.visible = false;
      root.add(relicHolder);

      const trailMat = new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      trailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.24, 3.8, 8), trailMat);
      trailMesh.visible = false;
      relicHolder.add(trailMesh);
    }

    const auraMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.32, 6.8, 10, 1, true), auraMat);
    aura.position.y = 5.1;
    aura.visible = false;
    grp.add(aura);

    root.add(grp);
    return {
      id: def.id,
      baseX: def.x,
      baseZ: def.z,
      dirX: def.dirX,
      dirZ: def.dirZ,
      color: def.color,
      phase: idx * 1.15,
      starMesh,
      starMat,
      relicHolder,
      trailMesh,
      aura,
      auraMat,
      lit: false,
    };
  });

  const crownMat = new THREE.MeshBasicMaterial({
    color: 0xffdf78,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crownBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 1.1, 34, 14, 1, true), crownMat);
  crownBeam.position.set(0, cy + 19, 0);
  crownBeam.visible = false;
  root.add(crownBeam);

  scene.add(root);
  let allRelicsLit = false;
  let stormMode = 'normal'; // 'normal' | 'calm' | 'scatter'
  let stormProgress = 0;

  function applyPillarVisuals() {
    let relicCount = 0;
    for (const p of pillars) {
      const showOnAltar = stormMode === 'calm' || stormMode === 'scatter' || p.lit;
      if (p.relicHolder) {
        p.relicHolder.visible = showOnAltar;
        if (stormMode === 'normal') {
          p.relicHolder.position.set(p.baseX, cy + 2.35, p.baseZ);
          p.relicHolder.scale.setScalar(0.82);
          if (p.trailMesh) p.trailMesh.visible = false;
        }
        p.starMesh.visible = !showOnAltar;
      }
      if (p.id !== 'center' && p.lit) relicCount += 1;
      p.starMat.color.setHex(p.lit ? 0xfff5d4 : 0x56605a);
      p.starMat.emissiveIntensity = p.lit ? 1.1 : 0.06;
      // Keep pedestals clean without harsh vertical beam curtains cutting across cutscenes & Nara
      p.aura.visible = false;
    }
    allRelicsLit = stormMode === 'normal' && relicCount >= 4;
    crownBeam.visible = false;
  }

  return {
    group: root,
    sync(sealsObj = {}, collectedRelics = []) {
      const relicSet = new Set(Array.isArray(collectedRelics) ? collectedRelics : []);
      for (const p of pillars) {
        p.lit = p.id === 'center'
          ? (Boolean(sealsObj?.center?.lit) || relicSet.size >= 4)
          : (relicSet.has(p.id) || Boolean(sealsObj?.[p.id]?.lit));
      }
      applyPillarVisuals();
    },
    setStormPhase(mode = 'normal', progress = 0) {
      stormMode = mode;
      stormProgress = Math.max(0, Math.min(1, Number(progress) || 0));
      applyPillarVisuals();
    },
    update(elapsed) {
      for (const p of pillars) {
        if (p.relicHolder && p.relicHolder.visible) {
          if (stormMode === 'calm') {
            p.relicHolder.position.set(p.baseX, cy + 2.4 + Math.sin(elapsed * 2.4 + p.phase) * 0.14, p.baseZ);
            p.relicHolder.rotation.y = elapsed * 1.4 + p.phase;
            p.relicHolder.scale.setScalar(0.92);
            if (p.trailMesh) p.trailMesh.visible = false;
            p.auraMat.opacity = 0.20 + Math.sin(elapsed * 3 + p.phase) * 0.06;
          } else if (stormMode === 'scatter') {
            const t = stormProgress;
            if (t < 0.36) {
              const lift = t / 0.36;
              const swirlAng = Math.atan2(p.baseZ, p.baseX) + lift * Math.PI * 3.4;
              const rad = 5.5 * (1 - lift * 0.52);
              p.relicHolder.position.set(
                Math.cos(swirlAng) * rad + Math.sin(elapsed * 22 + p.phase) * 0.22 * lift,
                cy + 2.4 + lift * lift * 10.5,
                Math.sin(swirlAng) * rad + Math.cos(elapsed * 22 + p.phase) * 0.22 * lift,
              );
              p.relicHolder.rotation.y = elapsed * 7.5 + p.phase;
              p.relicHolder.scale.setScalar(0.92 + lift * 0.38);
              if (p.trailMesh) p.trailMesh.visible = false;
            } else {
              const fly = (t - 0.36) / 0.64;
              const ease = fly * fly;
              const dist = 2.6 + ease * 98;
              const wobble = Math.sin(fly * 14 + p.phase) * 4.5 * fly;
              const perpX = -p.dirZ;
              const perpZ = p.dirX;
              p.relicHolder.position.set(
                p.dirX * dist + perpX * wobble,
                cy + 12.9 + fly * 28 + Math.sin(fly * 9 + p.phase) * 3.2,
                p.dirZ * dist + perpZ * wobble,
              );
              p.relicHolder.rotation.y = elapsed * 10 + p.phase;
              p.relicHolder.scale.setScalar(1.3 * Math.max(0.25, 1 - fly * 0.45));
              if (p.trailMesh) {
                p.trailMesh.visible = true;
                p.trailMesh.rotation.set(Math.PI / 2, 0, Math.atan2(p.dirX, p.dirZ));
                p.trailMesh.position.set(-p.dirX * 1.4, -0.6, -p.dirZ * 1.4);
              }
            }
          } else {
            p.relicHolder.position.set(p.baseX, cy + 2.38 + Math.sin(elapsed * 2.5 + p.phase) * 0.14, p.baseZ);
            p.relicHolder.rotation.y = elapsed * 1.5 + p.phase;
            p.auraMat.opacity = 0.18 + Math.sin(elapsed * 2.1 + p.phase) * 0.05;
          }
        } else if (p.lit) {
          p.starMesh.position.y = 2.28 + Math.sin(elapsed * 2.5 + p.phase) * 0.14;
          p.starMesh.rotation.y = elapsed * 1.6 + p.phase;
          p.auraMat.opacity = 0.16 + Math.sin(elapsed * 2.1 + p.phase) * 0.05;
        } else {
          p.starMesh.position.y = 2.02;
          p.starMesh.rotation.y = elapsed * 0.35 + p.phase;
        }
      }
      if (allRelicsLit || stormMode === 'calm') {
        crownMat.opacity = 0.18 + Math.sin(elapsed * 2.4) * 0.06;
      }
    },
  };
}

/**
 * 3D Monsoon Storm Rain Streaks + Lightning Flash Light (active only during storm cutscenes).
 */
export function createStormEffects(scene) {
  const COUNT = 320;
  const positions = new Float32Array(COUNT * 6);
  const seeds = Array.from({ length: COUNT }, () => ({
    ox: (Math.random() - 0.5) * 44,
    oy: Math.random() * 28,
    oz: (Math.random() - 0.5) * 44,
    spd: 24 + Math.random() * 12,
    len: 1.5 + Math.random() * 1.1,
  }));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xcbe2ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(geo, mat);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  const lightning = new THREE.DirectionalLight(0xd9ecff, 0);
  lightning.position.set(-18, 45, 22);
  scene.add(lightning);

  let active = false;
  let flashTimer = 0;

  return {
    setActive(flag) {
      active = Boolean(flag);
      rain.visible = active;
      if (!active) {
        lightning.intensity = 0;
        flashTimer = 0;
      }
    },
    triggerFlash() {
      flashTimer = 0.48;
    },
    update(dt, elapsed, camPos) {
      if (!active) return;
      const cx = camPos?.x || 0;
      const cy = camPos?.y || 10;
      const cz = camPos?.z || 0;
      const windX = 5.4 + Math.sin(elapsed * 2.2) * 1.6;
      const windZ = -2.8;
      for (let i = 0; i < COUNT; i++) {
        const s = seeds[i];
        s.oy -= s.spd * dt;
        s.ox += windX * dt;
        s.oz += windZ * dt;
        if (s.oy < -8) { s.oy = 22 + Math.random() * 8; s.ox = (Math.random() - 0.5) * 44; s.oz = (Math.random() - 0.5) * 44; }
        const x1 = cx + s.ox;
        const y1 = Math.max(0.5, cy - 8 + s.oy);
        const z1 = cz + s.oz;
        const idx = i * 6;
        positions[idx] = x1;
        positions[idx + 1] = y1;
        positions[idx + 2] = z1;
        positions[idx + 3] = x1 - windX * 0.055 * s.len;
        positions[idx + 4] = y1 + s.len;
        positions[idx + 5] = z1 - windZ * 0.055 * s.len;
      }
      geo.attributes.position.needsUpdate = true;

      if (flashTimer > 0) {
        flashTimer = Math.max(0, flashTimer - dt);
        const flicker = flashTimer > 0.32 ? 3.8 : (flashTimer > 0.22 ? 0.6 : (flashTimer > 0.1 ? 2.4 : 0));
        lightning.intensity = flicker;
      } else {
        lightning.intensity = 0;
      }
    },
  };
}

/**
 * Places the 4 missing Festival Relics across the 4 islands.
 * - North (Tiongkok): Airborne Dragon Lantern + 3 Wind Guide Rings along the North Catapult arc.
 * - East/West/South: Ground relics in protective seal domes that open once the island mini-challenge is done.
 */
export function createFestivalWorldRelics(scene, sampleTerrainHeight) {
  const root = new THREE.Group();
  root.name = 'FestivalWorldRelics';
  scene.add(root);

  const items = [];
  const groundInteractables = [];

  for (const spec of FESTIVAL_RELIC_SPECS) {
    const grp = new THREE.Group();
    grp.name = `WorldRelic_${spec.id}`;
    const groundY = sampleTerrainHeight(spec.x, spec.z);
    const baseY = spec.mode === 'airborne' ? spec.y : groundY + 2.15;
    grp.position.set(spec.x, baseY, spec.z);

    const mesh = buildRelicMesh(spec.id, spec.color, spec.mode === 'airborne' ? 2.2 : 1.85);
    grp.add(mesh);

    let vortexRingA = null;
    let vortexRingB = null;
    const guideRingMeshes = [];
    let sealDome = null;
    let openBeam = null;
    let openBeamMat = null;
    let skyStar = null;

    if (spec.mode === 'airborne') {
      const vortexMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      vortexRingA = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 10, 32), vortexMat);
      vortexRingB = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.11, 8, 32), vortexMat);
      vortexRingB.rotation.x = Math.PI * 0.42;
      grp.add(vortexRingA, vortexRingB);

      const guideMat = new THREE.MeshBasicMaterial({
        color: 0xffdf78,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const dx = spec.x - spec.catapultX;
      const dz = spec.z - spec.catapultZ;
      const yaw = Math.atan2(dx, dz);
      for (const [gx, gy, gz] of (spec.guideRings || [])) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.12, 8, 28), guideMat);
        ring.position.set(gx, gy, gz);
        ring.rotation.y = yaw;
        root.add(ring);
        guideRingMeshes.push(ring);
      }
    } else {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x948c7a, roughness: 0.86 });
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.34, metalness: 0.65 });
      const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 0.36, 8), stoneMat);
      pedBase.position.y = -1.97;
      const pedCol = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.96, 8), stoneMat);
      pedCol.position.y = -1.32;
      const pedCap = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.68, 0.18, 8), goldTrimMat);
      pedCap.position.y = -0.8;
      grp.add(pedBase, pedCol, pedCap);

      const ringMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.74,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const groundRing = new THREE.Mesh(new THREE.RingGeometry(1.55, 2.02, 32), ringMat);
      groundRing.rotation.x = -Math.PI / 2;
      groundRing.position.y = -2.06;
      grp.add(groundRing);

      const domeMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.34,
        wireframe: true,
        depthWrite: false,
      });
      sealDome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.72, 1), domeMat);
      grp.add(sealDome);

      openBeamMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      openBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 28, 12, 1, true), openBeamMat);
      openBeam.position.y = 12.2;
      openBeam.visible = true;
      grp.add(openBeam);

      skyStar = createGenshinStarMarker({ radius: 0.56, color: 0xfff6d4, emissive: spec.color, emissiveIntensity: 1.35, haloScale: 4.0 });
      skyStar.position.y = 4.8;
      grp.add(skyStar);
    }

    root.add(grp);

    const entry = {
      id: `relic-${spec.id}`,
      relicId: spec.id,
      kind: 'relic',
      mode: spec.mode,
      spec,
      label: `Pusaka ${spec.name}`,
      x: spec.x,
      y: baseY,
      z: spec.z,
      radius: spec.mode === 'airborne' ? spec.catchRadius : 4.2,
      group: grp,
      mesh,
      vortexRingA,
      vortexRingB,
      guideRingMeshes,
      sealDome,
      openBeam,
      openBeamMat,
      skyStar,
      collected: false,
      unlocked: spec.mode === 'airborne',
      nonInteractive: spec.mode === 'airborne',
      phase: items.length * 1.3,
    };
    items.push(entry);
    if (spec.mode === 'ground') groundInteractables.push(entry);
  }

  let showcaseRelicId = null;
  let showcaseElapsed = 0;

  function applyRelicVisibility(it) {
    const isShowcase = Boolean(showcaseRelicId && showcaseRelicId === it.relicId);
    const shouldShow = !it.collected || isShowcase;
    it.group.visible = shouldShow;
    it.nonInteractive = it.mode === 'airborne' || it.collected || isShowcase;
    for (const gr of it.guideRingMeshes) gr.visible = !it.collected;
    if (it.sealDome) it.sealDome.visible = !it.collected && !it.unlocked && !isShowcase;
    if (it.openBeam) {
      it.openBeam.visible = shouldShow;
      if (it.openBeamMat) {
        it.openBeamMat.color.setHex((it.unlocked || isShowcase) ? 0xffe07d : it.spec.color);
        it.openBeamMat.opacity = isShowcase ? 0.36 : (it.unlocked ? 0.30 : 0.14);
      }
    }
    if (!isShowcase && it.mode === 'ground') {
      it.mesh.scale.setScalar(1.85);
    }
  }

  return {
    group: root,
    items,
    groundInteractables,
    setShowcaseRelic(relicId = null) {
      showcaseRelicId = relicId || null;
      showcaseElapsed = 0;
      for (const it of items) applyRelicVisibility(it);
    },
    sync(collectedIds = [], unlockFlags = {}) {
      const set = new Set(Array.isArray(collectedIds) ? collectedIds : []);
      for (const it of items) {
        it.collected = set.has(it.relicId);
        it.unlocked = it.mode === 'airborne' ? true : Boolean(unlockFlags?.[it.relicId]);
        applyRelicVisibility(it);
        it.label = it.unlocked
          ? `Ambil Pusaka: ${it.spec.name}`
          : `Segel Pusaka: ${it.spec.name}`;
      }
    },
    update(elapsed, focusPos, onAirRelicCatch) {
      if (showcaseRelicId) showcaseElapsed += 0.016;
      for (const it of items) {
        const isShowcase = Boolean(showcaseRelicId && showcaseRelicId === it.relicId);
        if (it.collected && !isShowcase) continue;
        it.mesh.rotation.y = elapsed * (isShowcase ? 2.4 : (it.mode === 'airborne' ? 1.8 : 1.3)) + it.phase;
        if (it.mode === 'airborne') {
          const lift = isShowcase ? Math.min(2.2, showcaseElapsed * 0.45) : 0;
          const curY = it.y + lift + Math.sin(elapsed * 2.1 + it.phase) * 0.85;
          it.group.position.set(it.x, curY, it.z);
          if (it.vortexRingA) it.vortexRingA.rotation.set(elapsed * 1.9, elapsed * 1.2, 0);
          if (it.vortexRingB) it.vortexRingB.rotation.set(-elapsed * 1.4, elapsed * 1.7, elapsed * 0.6);
          for (let i = 0; i < it.guideRingMeshes.length; i++) {
            const gr = it.guideRingMeshes[i];
            gr.scale.setScalar(0.94 + Math.sin(elapsed * 3.4 - i * 0.9) * 0.08);
          }
          if (!isShowcase && !it.collected && focusPos && focusPos.y > 10) {
            const d3 = Math.hypot(focusPos.x - it.x, focusPos.y - curY, focusPos.z - it.z);
            if (d3 <= it.radius) {
              it.collected = true;
              applyRelicVisibility(it);
              onAirRelicCatch?.(it.spec);
            }
          }
        } else {
          const rise = isShowcase ? Math.min(1.6, showcaseElapsed * 0.42) : 0;
          it.mesh.position.y = rise + Math.sin(elapsed * 2.4 + it.phase) * 0.18;
          if (isShowcase) it.mesh.scale.setScalar(2.15 + Math.sin(elapsed * 3.2) * 0.12);
          if (it.skyStar) {
            it.skyStar.position.y = 4.9 + rise + Math.sin(elapsed * 2.6 + it.phase) * 0.35;
            it.skyStar.rotation.y = elapsed * 1.6 + it.phase;
          }
          if (it.sealDome && it.sealDome.visible) {
            it.sealDome.rotation.y = -elapsed * 0.7;
            it.sealDome.rotation.x = Math.sin(elapsed * 0.9) * 0.2;
          }
        }
      }
    },
  };
}

/**
 * Interactive 3D Heritage Information Plaques placed beside iconic buildings and cultural objects.
 * Unread plaques glow with a cyan-gold crest; read plaques shift to a calm emerald check glow.
 */
export function createLandmarkPlaques(scene, sampleTerrainHeight, specs = [], colliders = null) {
  const root = new THREE.Group();
  root.name = 'LandmarkHeritagePlaques';
  scene.add(root);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.34, metalness: 0.62 });
  const tabletMat = new THREE.MeshStandardMaterial({ color: 0xf4ead3, roughness: 0.62 });
  const inkLineMat = new THREE.MeshStandardMaterial({ color: 0x2b433a, roughness: 0.7 });

  const baseGeo = new THREE.BoxGeometry(0.92, 0.16, 0.52);
  const postGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.96, 6);
  const frameGeo = new THREE.BoxGeometry(1.06, 0.68, 0.08);
  const tabletGeo = new THREE.BoxGeometry(0.94, 0.56, 0.09);
  const headerBarGeo = new THREE.BoxGeometry(0.72, 0.07, 0.02);
  const textBarGeo = new THREE.BoxGeometry(0.76, 0.04, 0.02);
  const ringGeo = new THREE.RingGeometry(0.68, 0.86, 20);

  const items = [];
  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const groundY = typeof sampleTerrainHeight === 'function' ? sampleTerrainHeight(spec.x, spec.z) : 1.85;
    const grp = new THREE.Group();
    grp.name = `HeritagePlaque_${spec.id}`;
    grp.position.set(spec.x, groundY, spec.z);

    // Orient the plaque board to face outward away from the landmark toward approaching players
    const look = Array.isArray(spec.lookAt) ? spec.lookAt : [0, 4, 0];
    const outYaw = Math.atan2(spec.x - look[0], spec.z - look[2]);
    grp.rotation.y = outYaw;

    const base = new THREE.Mesh(baseGeo, woodMat);
    base.position.y = 0.08;
    const postL = new THREE.Mesh(postGeo, woodMat);
    postL.position.set(-0.32, 0.56, 0);
    const postR = new THREE.Mesh(postGeo, woodMat);
    postR.position.set(0.32, 0.56, 0);

    const boardTilt = new THREE.Group();
    boardTilt.position.set(0, 1.12, 0.04);
    boardTilt.rotation.x = -0.36;

    const frame = new THREE.Mesh(frameGeo, brassMat);
    const tablet = new THREE.Mesh(tabletGeo, tabletMat);
    const bar1 = new THREE.Mesh(headerBarGeo, brassMat);
    bar1.position.set(0, 0.14, 0.05);
    const bar2 = new THREE.Mesh(textBarGeo, inkLineMat);
    bar2.position.set(0, 0.02, 0.05);
    const bar3 = new THREE.Mesh(textBarGeo, inkLineMat);
    bar3.position.set(-0.04, -0.1, 0.05);
    boardTilt.add(frame, tablet, bar1, bar2, bar3);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x57d6f2,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const groundRing = new THREE.Mesh(ringGeo, ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.04;

    const marker = createGenshinStarMarker({
      radius: 0.24,
      color: 0xe6fbff,
      emissive: 0x38c9e8,
      emissiveIntensity: 1.15,
      haloScale: 2.5,
    });
    marker.position.y = 2.15;

    grp.add(base, postL, postR, boardTilt, groundRing, marker);
    root.add(grp);
    colliders?.addCircle?.(spec.x, spec.z, 0.42, groundY + 1.5);

    let read = false;
    function setRead(flag) {
      read = Boolean(flag);
      ringMat.color.setHex(read ? 0x62d6a0 : 0x57d6f2);
      ringMat.opacity = read ? 0.24 : 0.46;
      marker.scale.setScalar(read ? 0.72 : 1.0);
      marker.traverse(ch => {
        if (ch.isMesh && ch.material) {
          ch.material.color?.setHex(read ? 0xd8fce9 : 0xe6fbff);
          ch.material.emissive?.setHex(read ? 0x2ca870 : 0x38c9e8);
          ch.material.emissiveIntensity = read ? 0.55 : 1.15;
        } else if (ch.isSprite && ch.material) {
          ch.material.color?.setHex(read ? 0x59d69b : 0x45d2f0);
          ch.material.opacity = read ? 0.32 : 0.62;
        }
      });
    }

    function cameraPose() {
      const cp = Array.isArray(spec.camPos) && spec.camPos.length === 3
        ? spec.camPos
        : [spec.x + Math.sin(outYaw) * 6.5, groundY + 4.8, spec.z + Math.cos(outYaw) * 6.5];
      return {
        position: new THREE.Vector3(cp[0], cp[1], cp[2]),
        lookAt: new THREE.Vector3(look[0], look[1], look[2]),
      };
    }

    items.push({
      id: spec.id,
      loreId: spec.id,
      kind: 'landmark-lore',
      label: spec.name,
      country: spec.country,
      x: spec.x,
      y: groundY,
      z: spec.z,
      radius: 3.8,
      group: grp,
      marker,
      phase: i * 0.75,
      isRead: () => read,
      setRead,
      cameraPose,
    });
  }

  return {
    group: root,
    items,
    syncRead(readIds = []) {
      const set = new Set(Array.isArray(readIds) ? readIds : []);
      for (const it of items) it.setRead(set.has(it.loreId));
    },
    update(elapsed) {
      for (const it of items) {
        if (!it.group.visible) continue;
        it.marker.position.y = 2.15 + Math.sin(elapsed * 2.5 + it.phase) * 0.12;
        it.marker.rotation.y = elapsed * (it.isRead() ? 0.75 : 1.55) + it.phase;
      }
    },
  };
}
