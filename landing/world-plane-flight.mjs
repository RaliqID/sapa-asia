import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DataTexture, DoubleSide,
  InstancedBufferAttribute, InstancedMesh, LinearFilter, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector3,
} from './vendor/three.module.js';

const ASIA_FLIGHT_HUBS = [
  { name: 'Nusantara', x: 3.1, y: 3.9, z: 4.9 },
  { name: 'Indochina', x: 1.5, y: 4.1, z: 2.4 },
  { name: 'India', x: -3.3, y: 4.2, z: 3.4 },
  { name: 'Arabia', x: -9.6, y: 4.4, z: 1.5 },
  { name: 'Anatolia', x: -9.5, y: 4.8, z: -2.5 },
  { name: 'SilkRoad', x: -5.5, y: 4.9, z: -3.6 },
  { name: 'Himalaya', x: -1.1, y: 5.6, z: -0.4 },
  { name: 'Mongolia', x: 1.8, y: 5.0, z: -4.2 },
  { name: 'EastChina', x: 5.4, y: 4.5, z: -1.5 },
  { name: 'Japan', x: 8.1, y: 4.7, z: -0.3 },
  { name: 'SouthChinaSea', x: 5.8, y: 4.0, z: 3.2 },
  { name: 'PersianGulf', x: -6.7, y: 4.3, z: 0.2 },
];

function makeHubPoint(hub, centerX, centerZ, jitter = 0) {
  const jx = jitter ? (Math.random() * 2 - 1) * jitter : 0;
  const jy = jitter ? (Math.random() * 2 - 1) * (jitter * 0.28) : 0;
  const jz = jitter ? (Math.random() * 2 - 1) * jitter : 0;
  return new Vector3(
    centerX + hub.x + jx,
    MathUtils.clamp(hub.y + jy, 3.6, 5.9),
    centerZ + hub.z + jz,
  );
}

function pickNextHubIndex(currentIdx, recentIndices, currentDir, currentPos, centerX, centerZ) {
  const recentSet = new Set(recentIndices);
  const toCand = new Vector3();
  let bestIdx = (currentIdx + 1) % ASIA_FLIGHT_HUBS.length;
  let bestScore = -Infinity;

  for (let i = 0; i < ASIA_FLIGHT_HUBS.length; i++) {
    if (recentSet.has(i)) continue;
    const h = ASIA_FLIGHT_HUBS[i];
    toCand.set(centerX + h.x - currentPos.x, 0, centerZ + h.z - currentPos.z);
    const dist = toCand.length();
    if (dist < 4.4) continue;
    toCand.divideScalar(dist);
    const alignment = currentDir.x * toCand.x + currentDir.z * toCand.z;
    if (alignment < -0.32) continue;

    const distSweetSpot = 1 - Math.abs(dist - 9.2) / 11;
    const sweepBonus = alignment > 0.15 ? 0.55 : 0.25;
    const randomVariety = Math.random() * 0.95;
    const score = distSweetSpot + sweepBonus + randomVariety;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function evalCatmullRomSegment(pts, t, outPos, outTan) {
  const [p0, p1, p2, p3] = pts;
  const t2 = t * t;
  const t3 = t2 * t;
  const h0 = -0.5 * t3 + t2 - 0.5 * t;
  const h1 = 1.5 * t3 - 2.5 * t2 + 1.0;
  const h2 = -1.5 * t3 + 2.0 * t2 + 0.5 * t;
  const h3 = 0.5 * t3 - 0.5 * t2;
  outPos.set(
    p0.x * h0 + p1.x * h1 + p2.x * h2 + p3.x * h3,
    p0.y * h0 + p1.y * h1 + p2.y * h2 + p3.y * h3,
    p0.z * h0 + p1.z * h1 + p2.z * h2 + p3.z * h3,
  );

  const d0 = -1.5 * t2 + 2.0 * t - 0.5;
  const d1 = 4.5 * t2 - 5.0 * t;
  const d2 = -4.5 * t2 + 4.0 * t + 0.5;
  const d3 = 1.5 * t2 - t;
  outTan.set(
    p0.x * d0 + p1.x * d1 + p2.x * d2 + p3.x * d3,
    p0.y * d0 + p1.y * d1 + p2.y * d2 + p3.y * d3,
    p0.z * d0 + p1.z * d1 + p2.z * d2 + p3.z * d3,
  );
  if (outTan.lengthSq() > 1e-6) outTan.normalize();
  else outTan.set(1, 0, 0);
}

export function createFreeRoamFlight(centerX, centerZ) {
  const CRUISE_SPEED = 3.35;
  const recent = [0, 1, 2, 6];
  const pts = [
    makeHubPoint(ASIA_FLIGHT_HUBS[0], centerX, centerZ, 0),
    makeHubPoint(ASIA_FLIGHT_HUBS[1], centerX, centerZ, 0),
    makeHubPoint(ASIA_FLIGHT_HUBS[2], centerX, centerZ, 0),
    makeHubPoint(ASIA_FLIGHT_HUBS[6], centerX, centerZ, 0),
  ];

  const fallbackCurve = new CatmullRomCurve3(
    ASIA_FLIGHT_HUBS.map(h => makeHubPoint(h, centerX, centerZ, 0)),
    true,
    'centripetal',
    0.5,
  );

  const tmpA = new Vector3();
  const tmpB = new Vector3();
  const tmpTan = new Vector3();
  const dirVec = new Vector3();

  let segT = 0.08;
  let segLength = 6.5;

  function recomputeSegmentLength() {
    let total = 0;
    evalCatmullRomSegment(pts, 0, tmpA, tmpTan);
    for (let i = 1; i <= 10; i++) {
      evalCatmullRomSegment(pts, i / 10, tmpB, tmpTan);
      total += tmpA.distanceTo(tmpB);
      tmpA.copy(tmpB);
    }
    segLength = Math.max(3.2, total);
  }

  function advanceWaypoint() {
    dirVec.subVectors(pts[3], pts[2]).setY(0);
    if (dirVec.lengthSq() > 1e-5) dirVec.normalize();
    else dirVec.set(1, 0, 0);
    const nextIdx = pickNextHubIndex(recent[recent.length - 1], recent.slice(-4), dirVec, pts[3], centerX, centerZ);
    recent.push(nextIdx);
    if (recent.length > 6) recent.shift();
    pts[0].copy(pts[1]);
    pts[1].copy(pts[2]);
    pts[2].copy(pts[3]);
    pts[3].copy(makeHubPoint(ASIA_FLIGHT_HUBS[nextIdx], centerX, centerZ, 0.85));
    recomputeSegmentLength();
  }

  recomputeSegmentLength();

  return {
    sample(outPos, outTan, outNextTan) {
      evalCatmullRomSegment(pts, segT, outPos, outTan);
      const ahead = Math.min(1, segT + 0.045);
      evalCatmullRomSegment(pts, ahead, tmpA, outNextTan);
    },
    step(dt) {
      segT += (dt * CRUISE_SPEED) / segLength;
      while (segT >= 1) {
        segT -= 1;
        advanceWaypoint();
      }
    },
    sampleDeterministic(u, outPos, outTan, outNextTan) {
      const nu = ((u % 1) + 1) % 1;
      fallbackCurve.getPointAt(nu, outPos);
      fallbackCurve.getTangentAt(nu, outTan).normalize();
      fallbackCurve.getTangentAt((nu + 0.015) % 1, outNextTan).normalize();
    },
  };
}

function makeWingtipRibbonTexture() {
  const w = 64;
  const h = 16;
  const bytes = new Uint8Array(w * h * 4);
  for (let row = 0; row < h; row++) {
    const v = row / (h - 1);
    const cross = Math.exp(-Math.pow((v - 0.5) * 2.8, 2));
    for (let col = 0; col < w; col++) {
      const u = col / (w - 1);
      const along = MathUtils.smoothstep(u, 0, 0.08) * Math.pow(1 - u, 1.55);
      const alpha = MathUtils.clamp(cross * along * 0.72, 0, 1);
      const idx = (row * w + col) * 4;
      bytes[idx] = 255;
      bytes[idx + 1] = 252;
      bytes[idx + 2] = 242;
      bytes[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new DataTexture(bytes, w, h);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function buildWingtipRibbon(sideSign, points, ribbonMat, group, trackGeo) {
  const positions = new Float32Array(points * 2 * 3);
  const uvs = new Float32Array(points * 2 * 2);
  const indices = [];
  for (let i = 0; i < points; i++) {
    const u = i / (points - 1);
    uvs[i * 4] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
    if (i < points - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = trackGeo(new BufferGeometry());
  geo.setAttribute('position', new BufferAttribute(positions, 3));
  geo.setAttribute('uv', new BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const mesh = new Mesh(geo, ribbonMat);
  mesh.frustumCulled = false;
  group.add(mesh);
  const history = Array.from({ length: points }, () => ({ pos: new Vector3(), side: new Vector3(1, 0, 0) }));
  return { sideSign, geo, positions, history };
}

function syncWingtipRibbon(r, points) {
  for (let i = 0; i < points; i++) {
    const u = i / (points - 1);
    const halfW = MathUtils.lerp(0.042, 0.165, Math.sqrt(u)) * (1 - u * 0.42);
    const h = r.history[i];
    const base = i * 6;
    r.positions[base] = h.pos.x - h.side.x * halfW;
    r.positions[base + 1] = h.pos.y - h.side.y * halfW;
    r.positions[base + 2] = h.pos.z - h.side.z * halfW;
    r.positions[base + 3] = h.pos.x + h.side.x * halfW;
    r.positions[base + 4] = h.pos.y + h.side.y * halfW;
    r.positions[base + 5] = h.pos.z + h.side.z * halfW;
  }
  r.geo.attributes.position.needsUpdate = true;
}

function syncWingtipHead(r) {
  const h = r.history[0];
  const halfW = 0.042;
  r.positions[0] = h.pos.x - h.side.x * halfW;
  r.positions[1] = h.pos.y - h.side.y * halfW;
  r.positions[2] = h.pos.z - h.side.z * halfW;
  r.positions[3] = h.pos.x + h.side.x * halfW;
  r.positions[4] = h.pos.y + h.side.y * halfW;
  r.positions[5] = h.pos.z + h.side.z * halfW;
  r.geo.attributes.position.needsUpdate = true;
}

export function createPlaneWingtipTrails(group, trackGeo, trackMat) {
  const POINTS = 30;
  const SAMPLE_INTERVAL = 0.062;
  const ribbonTex = makeWingtipRibbonTexture();
  const ribbonMat = trackMat(new MeshBasicMaterial({
    map: ribbonTex,
    transparent: true,
    opacity: 0.74,
    side: DoubleSide,
    depthWrite: false,
    toneMapped: false,
  }));
  const ribbons = [
    buildWingtipRibbon(-1, POINTS, ribbonMat, group, trackGeo),
    buildWingtipRibbon(1, POINTS, ribbonMat, group, trackGeo),
  ];
  const localTip = new Vector3();
  const worldTip = new Vector3();
  const rightVec = new Vector3();
  const xAxis = new Vector3(1, 0, 0);
  let sampleTimer = 0;

  function writeTipHead(plane) {
    rightVec.copy(xAxis).applyQuaternion(plane.quaternion).normalize();
    for (const r of ribbons) {
      localTip.set(r.sideSign * 1.22, 0.23, -0.09);
      worldTip.copy(localTip).applyMatrix4(plane.matrixWorld);
      r.history[0].pos.copy(worldTip);
      r.history[0].side.copy(rightVec);
    }
  }

  return {
    resetToPlane(plane, backwardDir) {
      plane.updateMatrixWorld(true);
      rightVec.copy(xAxis).applyQuaternion(plane.quaternion).normalize();
      for (const r of ribbons) {
        localTip.set(r.sideSign * 1.22, 0.23, -0.09);
        worldTip.copy(localTip).applyMatrix4(plane.matrixWorld);
        for (let i = 0; i < POINTS; i++) {
          r.history[i].pos.copy(worldTip).addScaledVector(backwardDir, i * 0.20);
          r.history[i].side.copy(rightVec);
        }
        syncWingtipRibbon(r, POINTS);
      }
    },
    update(dt, plane) {
      plane.updateMatrixWorld(true);
      sampleTimer += dt;
      const stepped = sampleTimer >= SAMPLE_INTERVAL;
      if (stepped) {
        sampleTimer %= SAMPLE_INTERVAL;
        for (const r of ribbons) {
          for (let i = POINTS - 1; i > 0; i--) {
            r.history[i].pos.copy(r.history[i - 1].pos);
            r.history[i].side.copy(r.history[i - 1].side);
          }
        }
      }
      writeTipHead(plane);
      if (stepped) { for (const r of ribbons) syncWingtipRibbon(r, POINTS); }
      else { for (const r of ribbons) syncWingtipHead(r); }
    },
    dispose() {
      ribbonTex.dispose();
    },
  };
}

function makeSmokePuffTexture() {
  const size = 64;
  const bytes = new Uint8Array(size * size * 4);
  const lobes = [
    [0.5, 0.5, 0.34, 1.0],
    [0.37, 0.46, 0.24, 0.78],
    [0.63, 0.47, 0.24, 0.76],
    [0.48, 0.36, 0.23, 0.74],
    [0.53, 0.62, 0.23, 0.72],
  ];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const x = col / (size - 1);
      const y = row / (size - 1);
      let d = 0;
      for (const [cx, cy, r, w] of lobes) {
        const dist = Math.hypot(x - cx, y - cy) / r;
        if (dist < 1) d = Math.max(d, (1 - dist * dist) * w);
      }
      const alpha = MathUtils.smoothstep(d, 0.04, 0.85);
      const shade = MathUtils.lerp(0.88, 1.0, MathUtils.clamp(y * 0.6 + d * 0.5, 0, 1));
      const idx = (row * size + col) * 4;
      bytes[idx] = Math.round(255 * shade);
      bytes[idx + 1] = Math.round(252 * shade);
      bytes[idx + 2] = Math.round(244 * shade);
      bytes[idx + 3] = Math.round(alpha * 255);
    }
  }
  const tex = new DataTexture(bytes, size, size);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

const SMOKE_BILLBOARD_VERT = `
  attribute vec3 aCenter;
  attribute vec2 aScale;
  attribute float aAlpha;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(aCenter, 1.0);
    mvPos.xy += position.xy * aScale * step(0.005, aAlpha);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SMOKE_BILLBOARD_FRAG = `
  uniform sampler2D uMap;
  uniform vec3 uTint;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.005) discard;
    vec4 tex = texture2D(uMap, vUv);
    float alpha = tex.a * vAlpha;
    if (alpha <= 0.004) discard;
    gl_FragColor = vec4(tex.rgb * uTint, alpha);
    #include <colorspace_fragment>
  }
`;

export function createPlaneSmokeSystem(group, trackMat) {
  const PUFF_COUNT = 26;
  const PUFF_LIFE = 2.1;
  const PUFF_INTERVAL = 0.085;
  const puffTexture = makeSmokePuffTexture();
  const puffTint = new Color('#fffdf6');
  const upVec = new Vector3(0, 1, 0);
  const emitSide = new Vector3();

  const geo = new PlaneGeometry(1, 1);
  const centers = new Float32Array(PUFF_COUNT * 3);
  const scales = new Float32Array(PUFF_COUNT * 2);
  const alphas = new Float32Array(PUFF_COUNT);
  const centerAttr = new InstancedBufferAttribute(centers, 3);
  const scaleAttr = new InstancedBufferAttribute(scales, 2);
  const alphaAttr = new InstancedBufferAttribute(alphas, 1);
  geo.setAttribute('aCenter', centerAttr);
  geo.setAttribute('aScale', scaleAttr);
  geo.setAttribute('aAlpha', alphaAttr);

  const mat = trackMat(new ShaderMaterial({
    uniforms: { uMap: { value: puffTexture }, uTint: { value: puffTint } },
    vertexShader: SMOKE_BILLBOARD_VERT,
    fragmentShader: SMOKE_BILLBOARD_FRAG,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  }));
  const mesh = new InstancedMesh(geo, mat, PUFF_COUNT);
  const idMat = new Matrix4();
  for (let i = 0; i < PUFF_COUNT; i++) mesh.setMatrixAt(i, idMat);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  group.add(mesh);

  const puffs = Array.from({ length: PUFF_COUNT }, (_, idx) => ({
    idx, pos: new Vector3(), age: PUFF_LIFE + 1, vel: new Vector3(), baseScale: 0.22, maxScale: 0.96,
  }));
  let emitTimer = 0;
  let nextPuffIdx = 0;

  function applyPuffVisual(puff) {
    const i = puff.idx;
    if (puff.age >= PUFF_LIFE) { alphas[i] = 0; scales[i * 2] = 0; scales[i * 2 + 1] = 0; return; }
    const t = puff.age / PUFF_LIFE;
    const scale = MathUtils.lerp(puff.baseScale, puff.maxScale, 1 - Math.pow(1 - t, 2.2));
    const opacity = 0.52 * MathUtils.smoothstep(t, 0, 0.09) * (1 - MathUtils.smoothstep(t, 0.18, 1));
    centers[i * 3] = puff.pos.x;
    centers[i * 3 + 1] = puff.pos.y;
    centers[i * 3 + 2] = puff.pos.z;
    scales[i * 2] = opacity > 0.01 ? scale : 0;
    scales[i * 2 + 1] = opacity > 0.01 ? scale * 0.88 : 0;
    alphas[i] = opacity > 0.01 ? opacity : 0;
  }

  function flush() {
    centerAttr.needsUpdate = true;
    scaleAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  function spawnPuffAt(origin, dir, initialAge = 0) {
    const puff = puffs[nextPuffIdx];
    nextPuffIdx = (nextPuffIdx + 1) % PUFF_COUNT;
    const jitter = (nextPuffIdx % 5 - 2) * 0.03;
    emitSide.crossVectors(dir, upVec).normalize();
    puff.age = initialAge;
    puff.baseScale = 0.24 + (nextPuffIdx % 3) * 0.035;
    puff.maxScale = 0.92 + (nextPuffIdx % 4) * 0.12;
    puff.vel.set(-dir.x * 0.26 + emitSide.x * jitter * 4, 0.14 + (nextPuffIdx % 3) * 0.035, -dir.z * 0.26 + emitSide.z * jitter * 4);
    puff.pos.set(
      origin.x - dir.x * 1.1 + emitSide.x * jitter + puff.vel.x * initialAge,
      origin.y - 0.03 + puff.vel.y * initialAge,
      origin.z - dir.z * 1.1 + emitSide.z * jitter + puff.vel.z * initialAge,
    );
    applyPuffVisual(puff);
  }

  function seedBehind(origin, dir) {
    for (let i = 10; i >= 1; i--) {
      const age = i * PUFF_INTERVAL;
      const pastPos = origin.clone().addScaledVector(dir, -i * 0.28);
      spawnPuffAt(pastPos, dir, age);
    }
    flush();
  }

  function update(dt, pos, tangent) {
    for (const puff of puffs) {
      if (puff.age < PUFF_LIFE) {
        puff.age += dt;
        puff.pos.addScaledVector(puff.vel, dt);
        applyPuffVisual(puff);
      }
    }
    emitTimer += dt;
    while (emitTimer >= PUFF_INTERVAL) { emitTimer -= PUFF_INTERVAL; spawnPuffAt(pos, tangent, 0); }
    flush();
  }

  return { seedBehind, update, dispose: () => { geo.dispose(); puffTexture.dispose(); } };
}
