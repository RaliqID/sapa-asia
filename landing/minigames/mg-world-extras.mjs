import * as THREE from '../vendor/three.module.js';

export const EXTRA_ARTIFACT_COORDS = [
  { x: 228, z: -74, title: 'Stempel Giok Dinasti' },
  { x: 148, z: 204, title: 'Kain Tenun Pashmina Himalaya' },
  { x: 192, z: 170, title: 'Cangkir Perak Teh Ceylon' },
  { x: -124, z: -206, title: 'Kecapi Dombyra Miniatur' },
  { x: -242, z: 54, title: 'Tembikar Pirus Anatolia' },
];

export const OUTER_NPC_SPECS = [
  {
    x: 196, z: -80, file: 'char-witness-2.glb', label: 'Sensei Hana · Rumah Teh Sakura', id: 'npc-tea-master', kind: 'npc', role: 'tea', ry: 0.45,
    patrol: [[196, -80], [208, -76], [218, -84], [206, -86]],
  },
  {
    x: 152, z: 168, file: 'char-witness-1.glb', label: 'Nakhoda Bima · Pelabuhan Jalur Sutra', id: 'npc-harbor-captain', kind: 'npc', role: 'courier', ry: -0.5,
    patrol: [[152, 168], [166, 162], [178, 168], [164, 174]],
  },
  {
    x: -94, z: -176, file: 'char-nara.glb', label: 'Penjaga Angin Tenzin · Balai Kincir Utara', id: 'npc-north-keeper', kind: 'npc', role: 'spark-guide', ry: 2.5,
    patrol: [[-94, -176], [-108, -172], [-114, -182], [-96, -184]],
  },
  {
    x: -208, z: 42, file: 'char-witness-3.glb', label: 'Astronom Farid · Observatorium Barat', id: 'npc-astro-guide', kind: 'npc', role: 'telescope', ry: 1.15,
    patrol: [[-208, 42], [-218, 46], [-212, 54], [-202, 46]],
  },
];

export const CATAPULT_SPOTS = [
  {
    id: 'catapult-sakura',
    label: 'Katapel Tanjung Sakura',
    targetName: 'Dataran Tinggi Kincir & Teluk Utara',
    x: 170,
    z: -116,
    ry: -1.92,
    launchVel: { vx: -29, vy: 27, vz: -10 },
    aimTarget: [-95, -170],
  },
  {
    id: 'catapult-north',
    label: 'Katapel Bukit Kincir Utara',
    targetName: 'Kota Festival Nusantara (Pusat)',
    x: -68,
    z: -146,
    ry: 0.44,
    launchVel: { vx: 13, vy: 27, vz: 27 },
    aimTarget: [14, 18],
  },
  {
    id: 'catapult-west',
    label: 'Katapel Menara Observasi Barat',
    targetName: 'Alun-Alun & Dermaga Tenggara',
    x: -182,
    z: 66,
    ry: 1.72,
    launchVel: { vx: 31, vy: 27, vz: -5 },
    aimTarget: [20, 34],
  },
];

export function createCatapults(scene, colliders, sampleGroundFn) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e22, roughness: 0.8 });
  const timberDarkMat = new THREE.MeshStandardMaterial({ color: 0x452614, roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe8b24d, roughness: 0.35, metalness: 0.6 });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xffd566,
    emissive: 0xff9d2e,
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffcf5c,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });

  const catapults = [];
  for (const sp of CATAPULT_SPOTS) {
    const gInfo = sampleGroundFn(sp.x, sp.z);
    const y = typeof gInfo === 'number' ? gInfo : (gInfo?.height ?? 1.8);
    const grp = new THREE.Group();
    grp.name = `Catapult_${sp.id}`;
    grp.position.set(sp.x, y, sp.z);
    grp.rotation.y = sp.ry;

    // Heavy wooden base sled + 4 wheels
    const baseL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 4.4), woodMat);
    baseL.position.set(-1.35, 0.36, 0);
    const baseR = baseL.clone();
    baseR.position.x = 1.35;
    const crossF = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.36, 0.45), timberDarkMat);
    crossF.position.set(0, 0.36, 1.75);
    const crossB = crossF.clone();
    crossB.position.z = -1.75;
    grp.add(baseL, baseR, crossF, crossB);

    const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wx of [-1.62, 1.62]) {
      for (const wz of [-1.45, 1.45]) {
        const wheel = new THREE.Mesh(wheelGeo, timberDarkMat);
        wheel.position.set(wx, 0.46, wz);
        grp.add(wheel);
      }
    }

    // Upright A-frame posts + crossbar
    for (const px of [-1.25, 1.25]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.35, 0.36), woodMat);
      post.position.set(px, 1.55, 0.4);
      post.castShadow = true;
      grp.add(post);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.32, 0.38), brassMat);
    topBar.position.set(0, 2.65, 0.4);
    grp.add(topBar);

    // Animated throwing arm + glowing bucket pad
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 1.15, 0.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 3.8), woodMat);
    beam.position.set(0, 0, -1.35);
    beam.castShadow = true;
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.85, 0.38, 12), padMat);
    bucket.position.set(0, 0.22, -2.9);
    armPivot.add(beam, bucket);
    armPivot.rotation.x = 0.24;
    grp.add(armPivot);

    // Ground glow pad where player steps to launch
    const padX = sp.x - Math.sin(sp.ry) * 2.5;
    const padZ = sp.z - Math.cos(sp.ry) * 2.5;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.65, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.08, -2.5);
    grp.add(ring);

    scene.add(grp);
    colliders?.addCircle?.(sp.x + Math.sin(sp.ry) * 0.9, sp.z + Math.cos(sp.ry) * 0.9, 1.15, y + 2.8);

    catapults.push({
      id: sp.id,
      kind: 'catapult',
      label: `${sp.label} (→ ${sp.targetName})`,
      targetName: sp.targetName,
      x: padX,
      z: padZ,
      baseX: sp.x,
      baseZ: sp.z,
      y,
      ry: sp.ry,
      radius: 3.4,
      launchVel: sp.launchVel,
      aimTarget: sp.aimTarget,
      group: grp,
      armPivot,
      ring,
      swingTimer: 0,
      cooldown: 0,
    });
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
          c.armPivot.rotation.x = 0.24 - arc * 1.45;
        } else {
          c.armPivot.rotation.x = 0.24 + Math.sin(elapsed * 2.2) * 0.03;
        }
        const scale = 0.95 + Math.sin(elapsed * 3.8) * 0.08;
        c.ring.scale.setScalar(scale);

        // Auto-launch when player walks right onto the catapult launch bucket!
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

export function createOceanBoundaryRing(scene, radius = 372) {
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

  return {
    mesh: inst,
    radius,
    update(elapsed) {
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

export function createMuseumExhibits(scene, grandHall, initialFoundIds = []) {
  const group = new THREE.Group();
  group.name = 'BalaiAgungMuseum';
  const { x: hx, z: hz, floorH, width: W = 28, depth: D = 22 } = grandHall;
  const baseY = floorH + 0.14;
  const sideOffset = W * 0.5 - 3.2;

  const pedGeo = new THREE.CylinderGeometry(0.34, 0.4, 0.88, 8);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xebad57, roughness: 0.38, metalness: 0.45 });
  const relicGeo = new THREE.OctahedronGeometry(0.26, 0);
  const relicMat = new THREE.MeshStandardMaterial({
    color: 0xffd46b,
    emissive: 0xee9922,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.55,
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
  // 10 glowing sparks along the NW Windmill Bridge from North Highlands to Kota Festival
  const waypoints = [
    [-86, -152, 2.4],
    [-82, -142, 2.8],
    [-77, -132, 3.2],
    [-71, -120, 3.8],
    [-66, -108, 4.4],
    [-60, -96, 4.4],
    [-54, -84, 3.8],
    [-48, -72, 3.2],
    [-42, -60, 2.8],
    [-34, -48, 2.4],
  ];

  const geo = new THREE.OctahedronGeometry(0.46, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd766 });
  const inst = new THREE.InstancedMesh(geo, mat, waypoints.length);
  inst.frustumCulled = false;
  scene.add(inst);

  const sparks = waypoints.map(([x, z, yOff], idx) => ({
    x,
    z,
    baseY: Math.max(2.1, sampleTerrainHeight(x, z)) + yOff,
    collected: false,
    phase: idx * 0.7,
  }));

  const dummy = new THREE.Object3D();
  let combo = 0;
  let idleResetTimer = 0;

  function resetAll() {
    for (const s of sparks) s.collected = false;
    combo = 0;
    idleResetTimer = 0;
  }

  return {
    mesh: inst,
    total: sparks.length,
    resetAll,
    getCombo: () => combo,
    update(dt, elapsed, playerPos, onCollect) {
      if (combo > 0) {
        idleResetTimer += dt;
        if (idleResetTimer > 16) resetAll();
      }
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (!s.collected && playerPos) {
          const d = Math.hypot(playerPos.x - s.x, playerPos.z - s.z);
          if (d < 3.0 && Math.abs(playerPos.y - s.baseY) < 4.0) {
            s.collected = true;
            combo += 1;
            idleResetTimer = 0;
            onCollect?.({ index: i, combo, total: sparks.length, completed: combo >= sparks.length });
          }
        }
        if (s.collected) {
          dummy.position.set(0, -100, 0);
          dummy.scale.setScalar(0.001);
        } else {
          const pulse = 0.92 + Math.sin(elapsed * 4.2 + s.phase) * 0.16;
          dummy.position.set(s.x, s.baseY + Math.sin(elapsed * 2.8 + s.phase) * 0.25, s.z);
          dummy.rotation.set(elapsed * 1.1, elapsed * 2.4 + s.phase, 0);
          dummy.scale.setScalar(pulse);
        }
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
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

export function createLivingFauna(scene) {
  const dummy = new THREE.Object3D();

  // 1. 14 circling white seagulls above Southeast Harbor & Central Bay
  const gullGeo = new THREE.ConeGeometry(0.28, 1.05, 4);
  gullGeo.rotateZ(Math.PI / 2);
  const gullMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.7 });
  const gulls = new THREE.InstancedMesh(gullGeo, gullMat, 14);
  gulls.frustumCulled = false;
  scene.add(gulls);
  const gullSeeds = Array.from({ length: 14 }, (_, i) => ({
    cx: i < 7 ? 164 : 18,
    cz: i < 7 ? 186 : -28,
    r: 22 + (i % 5) * 9,
    h: 17 + (i % 4) * 3.5,
    spd: 0.24 + (i % 4) * 0.07,
    phase: i * 1.1,
  }));

  // 2. 44 drifting pink sakura petals around NE Tanjung Sakura
  const petalGeo = new THREE.PlaneGeometry(0.24, 0.16);
  const petalMat = new THREE.MeshBasicMaterial({ color: 0xffb7d1, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, 44);
  petals.frustumCulled = false;
  scene.add(petals);
  const petalSeeds = Array.from({ length: 44 }, (_, i) => ({
    x: 204 + Math.cos(i * 1.7) * (10 + (i % 9) * 5.2),
    z: -86 + Math.sin(i * 2.1) * (10 + (i % 8) * 5.0),
    y0: 3.0 + (i % 9) * 1.2,
    spd: 0.45 + (i % 5) * 0.12,
    phase: i * 0.8,
  }));

  // 3. 18 meadow butterflies fluttering near Tanjung Sakura & Alun-Alun
  const bflyGeo = new THREE.PlaneGeometry(0.26, 0.2);
  const bflyMat = new THREE.MeshBasicMaterial({ color: 0xffe074, side: THREE.DoubleSide });
  const butterflies = new THREE.InstancedMesh(bflyGeo, bflyMat, 18);
  butterflies.frustumCulled = false;
  scene.add(butterflies);
  const bflySeeds = Array.from({ length: 18 }, (_, i) => ({
    cx: i < 9 ? 194 : 26,
    cz: i < 9 ? -72 : 34,
    r: 5 + (i % 6) * 2.6,
    phase: i * 1.3,
  }));

  return {
    update(dt, elapsed) {
      for (let i = 0; i < gullSeeds.length; i++) {
        const g = gullSeeds[i];
        const ang = elapsed * g.spd + g.phase;
        const x = g.cx + Math.cos(ang) * g.r;
        const z = g.cz + Math.sin(ang) * g.r;
        const y = g.h + Math.sin(elapsed * 2.0 + g.phase) * 1.1;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, -ang, Math.sin(elapsed * 5.2 + g.phase) * 0.2);
        dummy.scale.set(1, 0.35, 1.3);
        dummy.updateMatrix();
        gulls.setMatrixAt(i, dummy.matrix);
      }
      gulls.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < petalSeeds.length; i++) {
        const p = petalSeeds[i];
        const fall = ((elapsed * p.spd + p.phase) % 10.5);
        const y = Math.max(1.7, p.y0 + 10.5 - fall);
        const x = p.x + Math.sin(elapsed * 1.3 + p.phase) * 2.2;
        const z = p.z + Math.cos(elapsed * 1.1 + p.phase) * 1.9;
        dummy.position.set(x, y, z);
        dummy.rotation.set(elapsed * 1.8 + p.phase, elapsed * 1.2, elapsed * 0.9);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < bflySeeds.length; i++) {
        const b = bflySeeds[i];
        const ang = elapsed * 0.75 + b.phase;
        const x = b.cx + Math.cos(ang) * b.r;
        const z = b.cz + Math.sin(ang * 1.4) * b.r;
        const y = 2.6 + Math.sin(elapsed * 4.5 + b.phase) * 0.45;
        dummy.position.set(x, y, z);
        dummy.rotation.set(Math.sin(elapsed * 14 + b.phase) * 0.6, -ang, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        butterflies.setMatrixAt(i, dummy.matrix);
      }
      butterflies.instanceMatrix.needsUpdate = true;
    },
  };
}

export function createExtraToyboxes(scene, colliders, sampleTerrainHeight) {
  const items = [];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdba548, roughness: 0.35, metalness: 0.55 });
  const drumMat = new THREE.MeshStandardMaterial({ color: 0xe6d4b2, roughness: 0.72 });

  // 1. Lonceng Kuil Sakura (NE Sakura Island)
  {
    const x = 186;
    const z = -66;
    const y = sampleTerrainHeight(x, z);
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.24), woodMat);
    p1.position.set(-0.9, 1.5, 0);
    const p2 = p1.clone();
    p2.position.x = 0.9;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.26, 0.34), woodMat);
    beam.position.y = 3.0;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 0.95, 12), brassMat);
    bell.position.y = 2.15;
    grp.add(p1, p2, beam, bell);
    scene.add(grp);
    colliders.addCircle(x, z, 1.1, y + 3.2);
    items.push({ id: 'toy-bell', kind: 'toybox', label: 'Lonceng Kuil Sakura', x, z, y, radius: 3.1, group: grp, animMesh: bell, pulse: 0 });
  }

  // 2. Bedug Nusantara (Central Alun-Alun SW)
  {
    const x = -22;
    const z = 44;
    const y = sampleTerrainHeight(x, z);
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.9), woodMat);
    stand.position.y = 0.45;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 1.55, 14), woodMat);
    body.rotation.z = Math.PI / 2;
    body.position.y = 1.25;
    const headL = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 14), drumMat);
    headL.rotation.z = Math.PI / 2;
    headL.position.set(-0.78, 1.25, 0);
    const headR = headL.clone();
    headR.position.x = 0.78;
    grp.add(stand, body, headL, headR);
    scene.add(grp);
    colliders.addCircle(x, z, 1.1, y + 2.2);
    items.push({ id: 'toy-bedug', kind: 'toybox', label: 'Bedug Nusantara', x, z, y, radius: 3.1, group: grp, animMesh: body, pulse: 0 });
  }

  // 3. Kincir Doa Himalaya (North Windmill Highlands)
  {
    const x = -126;
    const z = -172;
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
  { id: 'seat-alun-1', label: 'Bangku Alun-Alun Barat', x: -11.5, z: 22.0, ry: 0.72, model: 'stall-bench.glb', height: 0.92, seatOffset: 0.48 },
  { id: 'seat-alun-2', label: 'Bangku Alun-Alun Timur', x: 11.5, z: 22.0, ry: -0.72, model: 'stall-bench.glb', height: 0.92, seatOffset: 0.48 },
  { id: 'seat-hall-1', label: 'Kursi Balai Agung Barat', x: -7.2, z: -17.0, ry: Math.PI / 2, model: 'stall-bench.glb', height: 0.9, seatOffset: 0.48 },
  { id: 'seat-hall-2', label: 'Kursi Balai Agung Timur', x: 7.2, z: -17.0, ry: -Math.PI / 2, model: 'stall-bench.glb', height: 0.9, seatOffset: 0.48 },
  { id: 'seat-culinary-1', label: 'Kursi Rumah Jamuan Asia', x: 50.0, z: 42.0, ry: Math.PI / 2, model: 'stall-bench.glb', height: 0.9, seatOffset: 0.48 },
  { id: 'seat-ramen-2', label: 'Kursi Stool Kedai Ramen', x: 39.5, z: 24.5, ry: -0.45, model: 'stall-stool.glb', height: 0.74, seatOffset: 0.44 },
  { id: 'seat-shop-1', label: 'Bangku Kios Suvenir', x: -46.5, z: 36.5, ry: 0.45, model: 'stall-bench.glb', height: 0.9, seatOffset: 0.48 },
  { id: 'seat-sakura-1', label: 'Kursi Rumah Teh Sakura', x: 201.5, z: -95.0, ry: Math.PI / 2, model: 'stall-bench.glb', height: 0.88, seatOffset: 0.46 },
  { id: 'seat-sakura-2', label: 'Bangku Taman Sakura', x: 192.0, z: -72.0, ry: 2.3, model: 'stall-bench.glb', height: 0.92, seatOffset: 0.48 },
  { id: 'seat-west-1', label: 'Kursi Rumah Astronom Barat', x: -220.5, z: 22.0, ry: -Math.PI / 2, model: 'stall-bench.glb', height: 0.92, seatOffset: 0.48 },
  { id: 'seat-north-1', label: 'Kursi Balai Kincir Utara', x: -98.5, z: -194.0, ry: -Math.PI / 2, model: 'stall-bench.glb', height: 0.92, seatOffset: 0.48 },
  { id: 'seat-south-1', label: 'Kursi Rumah Nakhoda Senja', x: 160.5, z: 180.0, ry: Math.PI / 2, model: 'stall-bench.glb', height: 0.92, seatOffset: 0.48 },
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
      new THREE.BoxGeometry(sp.model === 'stall-stool.glb' ? 0.62 : 1.38, 0.09, 0.48),
      cushionMat,
    );
    cushion.position.set(0, sp.seatOffset + 0.04, 0);
    grp.add(cushion);

    const loadP = typeof spawnGlbProp === 'function'
      ? spawnGlbProp(sp.model, { targetHeight: sp.height }).then(m => {
        grp.add(m);
      }).catch(() => {
        const seatPlank = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.56), fallbackWoodMat);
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
