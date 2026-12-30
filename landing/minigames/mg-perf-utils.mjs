import * as THREE from '../vendor/three.module.js';

const GPU_SNOW_VERT = /* glsl */`
  attribute vec4 aSeed;
  uniform float uTime;
  uniform vec2 uFocusXZ;
  uniform float uPointScale;
  varying float vAlpha;

  void main() {
    float span = 68.0;
    float halfSpan = 34.0;
    float heightSpan = 22.0;

    float vy = aSeed.x;
    float swayAmp = aSeed.y;
    float swayFreq = aSeed.z;
    float phase = aSeed.w;

    float rx = mod(position.x + uTime * 0.85 - uFocusXZ.x + halfSpan, span) - halfSpan;
    float rz = mod(position.z + uTime * 0.25 - uFocusXZ.y + halfSpan, span) - halfSpan;
    float ry = mod(position.y - uTime * vy, heightSpan) + 0.35;

    rx += sin(uTime * swayFreq + phase) * swayAmp;
    rz += cos(uTime * swayFreq * 0.8 + phase) * swayAmp * 0.7;

    vec3 worldPos = vec3(uFocusXZ.x + rx, ry, uFocusXZ.y + rz);
    vec4 mvPos = viewMatrix * vec4(worldPos, 1.0);
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = clamp((uPointScale * 255.0) / dist, 2.0, 18.0);
    float edgeFade = 1.0 - smoothstep(23.0, 33.5, max(abs(rx), abs(rz)));
    float groundFade = smoothstep(0.25, 1.5, ry);
    vAlpha = edgeFade * groundFade * 0.95;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GPU_SNOW_FRAG = /* glsl */`
  uniform sampler2D uSnowTex;
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    vec4 tex = texture2D(uSnowTex, gl_PointCoord);
    float alpha = tex.a * vAlpha;
    if (alpha < 0.04) discard;
    gl_FragColor = vec4(uColor * tex.rgb, alpha);
  }
`;

export function createGpuSnowPoints(scene, snowTex, snowCount = 1050) {
  const positions = new Float32Array(snowCount * 3);
  const seeds = new Float32Array(snowCount * 4);
  let rng = 7919;
  const nextRand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  for (let i = 0; i < snowCount; i++) {
    positions[i * 3] = (nextRand() - 0.5) * 68;
    positions[i * 3 + 1] = nextRand() * 22;
    positions[i * 3 + 2] = (nextRand() - 0.5) * 68;
    seeds[i * 4] = 1.9 + nextRand() * 2.0;
    seeds[i * 4 + 1] = 0.45 + nextRand() * 0.95;
    seeds[i * 4 + 2] = 0.75 + nextRand() * 1.25;
    seeds[i * 4 + 3] = nextRand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 15, 0), 500);

  const uniforms = {
    uTime: { value: 0 },
    uFocusXZ: { value: new THREE.Vector2(0, 0) },
    uPointScale: { value: 0.78 },
    uSnowTex: { value: snowTex },
    uColor: { value: new THREE.Color(0xf6fbff) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: GPU_SNOW_VERT,
    fragmentShader: GPU_SNOW_FRAG,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);

  let activeCount = snowCount;
  return {
    points,
    material: mat,
    setSnowAmount(ratio = 1.0) {
      const r = Math.max(0, Math.min(1, Number(ratio) || 0));
      activeCount = Math.round(snowCount * r);
      geo.setDrawRange(0, activeCount);
      points.visible = activeCount > 0;
    },
    update(elapsed, focusPos, pixelRatio = 1) {
      if (activeCount <= 0) return;
      uniforms.uTime.value = elapsed;
      uniforms.uPointScale.value = 0.78 * Math.min(1.6, Math.max(0.85, pixelRatio));
      if (focusPos) uniforms.uFocusXZ.value.set(focusPos.x, focusPos.z);
    },
  };
}

export function createInstancedClouds(scene, preset, cloudSeeds, options = {}) {
  const cloudMat = new THREE.MeshStandardMaterial({
    color: options.color ?? preset.cloud,
    emissive: options.emissive ?? preset.cloudEmissive,
    emissiveIntensity: options.emissiveIntensity ?? 0.38,
    roughness: 0.98,
    metalness: 0,
    transparent: Boolean(options.transparent),
    opacity: options.opacity ?? 1,
    depthWrite: options.depthWrite ?? true,
  });
  const speedScale = options.speedScale ?? 1;
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const lobes = [
    [0, 0.12, 0, 1.55, 0.72, 1.25],
    [-1.18, -0.06, 0.15, 1.15, 0.58, 0.95],
    [1.22, -0.04, -0.10, 1.20, 0.62, 1.00],
    [0.36, 0.42, 0.30, 0.98, 0.54, 0.86],
    [-0.48, 0.34, -0.28, 0.92, 0.50, 0.84],
  ];

  const totalInstances = cloudSeeds.length * lobes.length;
  const inst = new THREE.InstancedMesh(puffGeo, cloudMat, totalInstances);
  inst.frustumCulled = false;
  inst.renderOrder = options.renderOrder ?? 0;
  inst.castShadow = false;
  inst.receiveShadow = false;
  scene.add(inst);

  const cloudEntries = cloudSeeds.map(([x, y, z, scale, speed], idx) => ({
    x,
    baseY: y,
    z,
    scale,
    speed,
    ry: idx * 0.7,
    phase: idx * 1.1,
  }));

  const grpMat = new THREE.Matrix4();
  const finalMat = new THREE.Matrix4();
  const posV = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scaleV = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const lobeMatrices = lobes.map(([lx, ly, lz, sx, sy, sz]) => {
    const m = new THREE.Matrix4();
    m.compose(new THREE.Vector3(lx, ly, lz), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
    return m;
  });

  function writeMatrices(elapsed) {
    let cursor = 0;
    for (const cl of cloudEntries) {
      const cy = cl.baseY + Math.sin(elapsed * 0.45 + cl.phase) * 0.55;
      posV.set(cl.x, cy, cl.z);
      quat.setFromAxisAngle(yAxis, cl.ry);
      scaleV.setScalar(cl.scale);
      grpMat.compose(posV, quat, scaleV);
      for (const lm of lobeMatrices) {
        finalMat.multiplyMatrices(grpMat, lm);
        inst.setMatrixAt(cursor++, finalMat);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  writeMatrices(0);
  let accum = 0;

  return {
    mesh: inst,
    cloudMat,
    update(dt, elapsed) {
      for (const cl of cloudEntries) {
        const r = Math.hypot(cl.x, cl.z) || 1;
        const a = Math.atan2(cl.z, cl.x) + (cl.speed * speedScale / r) * dt;
        cl.x = Math.cos(a) * r;
        cl.z = Math.sin(a) * r;
      }
      accum += dt;
      if (accum >= 0.08) {
        accum = 0;
        writeMatrices(elapsed);
      }
    },
    dispose() {
      scene.remove(inst);
      puffGeo.dispose();
      cloudMat.dispose();
    },
  };
}

function classifyIslandBucket(x, z, islands) {
  let bestId = islands[0]?.id || 'main';
  let bestDist = Infinity;
  for (const isl of islands) {
    const d = Math.hypot((x - isl.x) / (isl.rx || 40), (z - isl.z) / (isl.rz || 40));
    if (d < bestDist) {
      bestDist = d;
      bestId = isl.id;
    }
  }
  return bestId;
}

function isDescendantOfSkipped(obj, skipSet) {
  let cur = obj;
  while (cur) {
    if (skipSet.has(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

function measureBatchAttributes(items) {
  let totalVerts = 0, totalIndices = 0, hasUv = true, hasColor = true;
  for (const it of items) {
    const pos = it.geo.getAttribute('position');
    if (!pos) continue;
    totalVerts += pos.count;
    totalIndices += it.geo.index ? it.geo.index.count : pos.count;
    if (!it.geo.getAttribute('uv')) hasUv = false;
    if (!it.geo.getAttribute('color')) hasColor = false;
  }
  return { totalVerts, totalIndices, hasUv, hasColor };
}

function appendGeometryIndices(indices, iOffset, g, posAttr, vOffset, flipWinding) {
  let cursor = iOffset;
  if (g.index) {
    const idxAttr = g.index;
    for (let i = 0; i < idxAttr.count; i += 3) {
      indices[cursor++] = vOffset + idxAttr.getX(i);
      indices[cursor++] = vOffset + idxAttr.getX(i + (flipWinding ? 2 : 1));
      indices[cursor++] = vOffset + idxAttr.getX(i + (flipWinding ? 1 : 2));
    }
    return cursor;
  }
  for (let i = 0; i < posAttr.count; i += 3) {
    indices[cursor++] = vOffset + i;
    indices[cursor++] = vOffset + i + (flipWinding ? 2 : 1);
    indices[cursor++] = vOffset + i + (flipWinding ? 1 : 2);
  }
  return cursor;
}

function mergeGeometryList(items) {
  const { totalVerts, totalIndices, hasUv, hasColor } = measureBatchAttributes(items);
  if (totalVerts === 0) return null;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);
  const vTmp = new THREE.Vector3(), nTmp = new THREE.Vector3(), normMat = new THREE.Matrix3();
  let vOffset = 0, iOffset = 0;

  for (const it of items) {
    const g = it.geo;
    const posAttr = g.getAttribute('position');
    if (!posAttr) continue;
    const normAttr = g.getAttribute('normal'), uvAttr = hasUv ? g.getAttribute('uv') : null, colAttr = hasColor ? g.getAttribute('color') : null;
    normMat.getNormalMatrix(it.matrixWorld);
    const flipWinding = it.matrixWorld.determinant() < 0;
    for (let i = 0; i < posAttr.count; i++) {
      vTmp.fromBufferAttribute(posAttr, i).applyMatrix4(it.matrixWorld);
      const p3 = (vOffset + i) * 3;
      positions[p3] = vTmp.x; positions[p3 + 1] = vTmp.y; positions[p3 + 2] = vTmp.z;
      if (normAttr) { nTmp.fromBufferAttribute(normAttr, i).applyMatrix3(normMat).normalize(); normals[p3] = nTmp.x; normals[p3 + 1] = nTmp.y; normals[p3 + 2] = nTmp.z; }
      else normals[p3 + 1] = 1;
      if (uvs && uvAttr) { const p2 = (vOffset + i) * 2; uvs[p2] = uvAttr.getX(i); uvs[p2 + 1] = uvAttr.getY(i); }
      if (colors && colAttr) { colors[p3] = colAttr.getX(i); colors[p3 + 1] = colAttr.getY(i); colors[p3 + 2] = colAttr.getZ(i); }
    }
    iOffset = appendGeometryIndices(indices, iOffset, g, posAttr, vOffset, flipWinding);
    vOffset += posAttr.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

const SHADOW_CASTER_TOP_RE = /^(Windmill_|Watermill_|Tavern_|Cottage_|Market_|Blacksmith_|HarborMarket_|HarborTavern_|Observatory_|Tree_|Bridge_|Landmark_|Tent_|Hall_)/;

function resolveTopNodeName(obj, stopAt) {
  let cur = obj;
  while (cur && cur.parent && cur.parent !== stopAt) cur = cur.parent;
  return cur?.name || obj.name || '';
}

export function mergeStaticWorldByIslandAndMaterial(worldRoot, { islands = [], keepPredicate = null, cellSize = 0 } = {}) {
  worldRoot.updateMatrixWorld(true);
  const skipSet = new Set();
  worldRoot.traverse(obj => {
    if (keepPredicate?.(obj)) skipSet.add(obj);
  });

  const buckets = new Map();
  const sourceMeshes = [];
  const wp = new THREE.Vector3();
  const invRoot = worldRoot.matrixWorld.clone().invert();

  worldRoot.traverse(obj => {
    if (!obj.isMesh || !obj.geometry || !obj.material) return;
    if (Array.isArray(obj.material)) return;
    if (isDescendantOfSkipped(obj, skipSet)) return;
    const posAttr = obj.geometry.getAttribute('position');
    if (!posAttr || posAttr.count === 0) return;

    obj.getWorldPosition(wp);
    const islandId = cellSize > 0
      ? `c_${Math.floor(wp.x / cellSize)}_${Math.floor(wp.z / cellSize)}`
      : classifyIslandBucket(wp.x, wp.z, islands);
    const topName = resolveTopNodeName(obj, worldRoot);
    const castShadow = SHADOW_CASTER_TOP_RE.test(topName) && !topName.includes('Interior');
    const hasUv = Boolean(obj.geometry.getAttribute('uv'));
    const hasColor = Boolean(obj.geometry.getAttribute('color'));
    const key = `${islandId}|${obj.material.uuid}|${hasUv ? 1 : 0}|${hasColor ? 1 : 0}|${castShadow ? 1 : 0}`;
    if (!buckets.has(key)) {
      buckets.set(key, { islandId, material: obj.material, castShadow, items: [] });
    }
    const relMatrix = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    buckets.get(key).items.push({ geo: obj.geometry, matrixWorld: relMatrix });
    sourceMeshes.push(obj);
  });

  for (const mesh of sourceMeshes) {
    if (mesh.parent) mesh.parent.remove(mesh);
  }

  const mergedRoot = new THREE.Group();
  mergedRoot.name = 'MergedStaticArchipelago';
  const islandGroups = new Map();
  const mergedMeshes = [];

  for (const bucket of buckets.values()) {
    const geo = mergeGeometryList(bucket.items);
    if (!geo) continue;
    const m = new THREE.Mesh(geo, bucket.material);
    m.name = `Merged_${bucket.islandId}_${mergedMeshes.length}`;
    m.castShadow = bucket.castShadow;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();

    if (!islandGroups.has(bucket.islandId)) {
      const grp = new THREE.Group();
      grp.name = `IslandChunk_${bucket.islandId}`;
      mergedRoot.add(grp);
      islandGroups.set(bucket.islandId, grp);
    }
    islandGroups.get(bucket.islandId).add(m);
    mergedMeshes.push(m);
  }

  worldRoot.add(mergedRoot);
  return {
    mergedRoot,
    mergedMeshes,
    islandGroups,
    stats: {
      sourceMeshes: sourceMeshes.length,
      mergedDrawCalls: mergedMeshes.length,
    },
  };
}

export function snapShadowCameraToTexels(sunLight, focusPos, shadowMapDim, bound, sunDir = null) {
  if (!focusPos) return;
  const texelSize = (bound * 2) / Math.max(256, shadowMapDim || 1024);
  const snapX = Math.round(focusPos.x / texelSize) * texelSize;
  const snapZ = Math.round(focusPos.z / texelSize) * texelSize;
  const dx = sunDir ? sunDir.x * 90 : 36;
  const dy = sunDir ? sunDir.y * 90 : 62;
  const dz = sunDir ? sunDir.z * 90 : 34;
  sunLight.position.set(snapX + dx, dy, snapZ + dz);
  sunLight.target.position.set(snapX, 0, snapZ);
  sunLight.target.updateMatrixWorld();
}

export function setTextureAnisotropyByPreset(root, preset, maxDeviceAniso) {
  const cap = preset === 'ultra' ? 16 : (preset === 'high' ? 8 : (preset === 'medium' ? 4 : 1));
  const target = Math.min(maxDeviceAniso || 1, cap);
  root.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'emissiveMap']) {
        if (m[k] && m[k].isTexture && m[k].anisotropy !== target) {
          m[k].anisotropy = target;
          m[k].needsUpdate = true;
        }
      }
    }
  });
}

function nextFrame() {
  if (typeof requestAnimationFrame === 'function') {
    return new Promise(resolve => requestAnimationFrame(resolve));
  }
  return Promise.resolve();
}

export async function warmUpSceneGpu(renderer, scene, camera, { cullables = [], onProgress = null } = {}) {
  if (!renderer || !scene || !camera) return;

  const uniqueTextures = new Set();
  const savedFrustum = [];
  scene.traverse(obj => {
    if (obj.isMesh || obj.isPoints) {
      savedFrustum.push([obj, obj.frustumCulled]);
      obj.frustumCulled = false;
    }
    const mats = obj.material ? (Array.isArray(obj.material) ? obj.material : [obj.material]) : [];
    for (const m of mats) {
      if (!m) continue;
      for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap']) {
        if (m[k] && m[k].isTexture) uniqueTextures.add(m[k]);
      }
    }
  });

  const savedCullVis = cullables.map(c => [c.obj, c.obj.visible]);
  for (const c of cullables) {
    c.obj.visible = !(c.isForceHidden?.());
  }

  const savedPos = camera.position.clone();
  const savedQuat = camera.quaternion.clone();

  try {
    const texList = [...uniqueTextures];
    const chunkSize = 10;
    for (let i = 0; i < texList.length; i += chunkSize) {
      const end = Math.min(texList.length, i + chunkSize);
      for (let j = i; j < end; j++) {
        try {
          renderer.initTexture?.(texList[j]);
        } catch {
          // Safe ignore on headless/mock textures.
        }
      }
      onProgress?.({ phase: 'textures', done: end, total: texList.length });
      await nextFrame();
    }

    const warmAngles = [
      { pos: [0, 14, 24], look: [0, 2, -28] },
      { pos: [24, 14, 0], look: [152, 4, -15] },
      { pos: [0, 14, -24], look: [0, 4, 144] },
      { pos: [-24, 14, 0], look: [-150, 4, 0] },
      { pos: [0, 130, 18], look: [0, 0, 0] },
    ];

    camera.position.set(0, 14, 24);
    camera.lookAt(0, 2, -28);
    renderer.compile(scene, camera);
    await nextFrame();

    for (let i = 0; i < warmAngles.length; i++) {
      const a = warmAngles[i];
      camera.position.set(a.pos[0], a.pos[1], a.pos[2]);
      camera.lookAt(a.look[0], a.look[1], a.look[2]);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      onProgress?.({ phase: 'render', done: i + 1, total: warmAngles.length });
      await nextFrame();
    }
  } finally {
    camera.position.copy(savedPos);
    camera.quaternion.copy(savedQuat);
    camera.updateMatrixWorld();
    for (const [obj, prev] of savedFrustum) obj.frustumCulled = prev;
    for (const [obj, prev] of savedCullVis) obj.visible = prev;
  }
}

function makeTexCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function periodicHash(ix, iy, px, py, seed) {
  const wx = ((ix % px) + px) % px;
  const wy = ((iy % py) + py) % py;
  let n = (wx * 374761393 + wy * 668265263 + seed * 1442695041) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function periodicNoise(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = periodicHash(x0, y0, period, period, seed);
  const b = periodicHash(x0 + 1, y0, period, period, seed);
  const c = periodicHash(x0, y0 + 1, period, period, seed);
  const d = periodicHash(x0 + 1, y0 + 1, period, period, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function periodicFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += periodicNoise(u, v, basePeriod << i, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

function finishTexture(canvas, { srgb = false, repeat = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildPlasterSet(size = 256) {
  const cAlb = makeTexCanvas(size, size);
  const cBmp = makeTexCanvas(size, size);
  const cRgh = makeTexCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBmp.getContext('2d');
  const ctxR = cRgh.getContext('2d');
  const imgA = ctxA.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const damp = Math.pow(1 - Math.abs(v * 2 - 1), 3) * 0.04;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = periodicFbm(u, v, 4, 4, 17);
      const n2 = periodicFbm(u * 1.0, v * 1.0, 16, 2, 53);
      const streak = periodicNoise(u + n1 * 0.08, v, 6, 91);
      const tone = 0.87 + n1 * 0.11 + (n2 - 0.5) * 0.06 - damp;
      const r = Math.min(255, Math.max(0, Math.round((248 * tone + (streak - 0.5) * 10))));
      const g = Math.min(255, Math.max(0, Math.round((241 * tone + (streak - 0.5) * 8))));
      const b = Math.min(255, Math.max(0, Math.round((226 * tone))));
      const bump = Math.min(255, Math.max(0, Math.round(90 + n2 * 110 + (n1 - 0.5) * 60)));
      const rough = Math.min(255, Math.max(0, Math.round(198 + (1 - n1) * 44)));
      const i = (y * size + x) * 4;
      imgA.data[i] = r; imgA.data[i + 1] = g; imgA.data[i + 2] = b; imgA.data[i + 3] = 255;
      imgB.data[i] = bump; imgB.data[i + 1] = bump; imgB.data[i + 2] = bump; imgB.data[i + 3] = 255;
      imgR.data[i] = rough; imgR.data[i + 1] = rough; imgR.data[i + 2] = rough; imgR.data[i + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  return {
    map: finishTexture(cAlb, { srgb: true }),
    bumpMap: finishTexture(cBmp),
    roughnessMap: finishTexture(cRgh),
  };
}

function buildRoofTileSet(size = 512) {
  const cAlb = makeTexCanvas(size, size);
  const cBmp = makeTexCanvas(size, size);
  const cRgh = makeTexCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBmp.getContext('2d');
  const ctxR = cRgh.getContext('2d');
  const imgA = ctxA.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const cols = 6;
  const rows = 8;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const ry = v * rows;
    const rowIdx = Math.floor(ry);
    const fy = ry - rowIdx;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const rx = u * cols + (rowIdx % 2) * 0.5;
      const colIdx = Math.floor(rx);
      const fx = rx - colIdx;
      const cellHash = periodicHash(colIdx, rowIdx, cols, rows, 211);
      const grain = periodicFbm(u, v, 8, 3, 79);

      const arch = Math.sin(fx * Math.PI);
      const lipCurve = fy + (1 - arch) * 0.16;
      const underOverlap = lipCurve < 0.14 ? 0.68 + (lipCurve / 0.14) * 0.32 : 1.0;
      const groove = Math.min(fx, 1 - fx) < 0.08 ? 0.78 + (Math.min(fx, 1 - fx) / 0.08) * 0.22 : 1.0;
      const crownShade = 0.84 + arch * 0.24;
      const rowSlope = 0.88 + fy * 0.16;
      const val = Math.min(255, Math.max(70, Math.round(
        (226 + (cellHash - 0.5) * 28 + (grain - 0.5) * 22) * underOverlap * groove * crownShade * rowSlope
      )));
      const bump = Math.min(255, Math.max(0, Math.round(
        (36 + arch * 145 + fy * 52) * underOverlap * groove
      )));
      const rough = Math.min(255, Math.max(72, Math.round(
        172 - arch * 62 + (1 - underOverlap) * 58 + (grain - 0.5) * 20
      )));
      const i = (y * size + x) * 4;
      imgA.data[i] = val; imgA.data[i + 1] = val; imgA.data[i + 2] = Math.min(255, val + 3); imgA.data[i + 3] = 255;
      imgB.data[i] = bump; imgB.data[i + 1] = bump; imgB.data[i + 2] = bump; imgB.data[i + 3] = 255;
      imgR.data[i] = rough; imgR.data[i + 1] = rough; imgR.data[i + 2] = rough; imgR.data[i + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  return {
    map: finishTexture(cAlb, { srgb: true }),
    bumpMap: finishTexture(cBmp),
    roughnessMap: finishTexture(cRgh),
  };
}

function buildTimberSet(size = 512) {
  const cAlb = makeTexCanvas(size, size);
  const cBmp = makeTexCanvas(size, size);
  const cRgh = makeTexCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBmp.getContext('2d');
  const ctxR = cRgh.getContext('2d');
  const imgA = ctxA.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const plankRows = 5;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const py = v * plankRows;
    const rowIdx = Math.floor(py);
    const fy = py - rowIdx;
    const rowTone = 0.89 + periodicHash(0, rowIdx, 4, plankRows, 307) * 0.16;
    const seamY = Math.min(fy, 1 - fy);
    const seamShade = seamY < 0.045 ? 0.42 + (seamY / 0.045) * 0.58 : 1.0;

    for (let x = 0; x < size; x++) {
      const u = x / size;
      const offsetU = (u + (rowIdx % 2) * 0.43) % 1;
      const jointDist = Math.min(offsetU, 1 - offsetU);
      const jointShade = jointDist < 0.01 ? 0.52 + (jointDist / 0.01) * 0.48 : 1.0;
      const warp = periodicFbm(u, v, 3, 3, 131) * 0.25;
      const fibers = Math.sin((fy * 11 + warp * 9) * Math.PI) * 0.5 + 0.5;
      const micro = periodicNoise(u, v, 24, 419);
      const grain = 0.86 + fibers * 0.14 + (micro - 0.5) * 0.08;
      const bevel = seamY < 0.085 ? 0.88 + (seamY / 0.085) * 0.12 : 1.0;

      const base = 242 * rowTone * grain * seamShade * jointShade * bevel;
      const r = Math.min(255, Math.max(40, Math.round(base)));
      const g = Math.min(255, Math.max(36, Math.round(base * 0.96)));
      const b = Math.min(255, Math.max(32, Math.round(base * 0.90)));
      const bump = Math.min(255, Math.max(0, Math.round((95 + fibers * 75 + micro * 35) * seamShade * jointShade)));
      const rough = Math.min(255, Math.max(115, Math.round(158 + (1 - fibers) * 42 + (1 - seamShade) * 65)));
      const i = (y * size + x) * 4;
      imgA.data[i] = r; imgA.data[i + 1] = g; imgA.data[i + 2] = b; imgA.data[i + 3] = 255;
      imgB.data[i] = bump; imgB.data[i + 1] = bump; imgB.data[i + 2] = bump; imgB.data[i + 3] = 255;
      imgR.data[i] = rough; imgR.data[i + 1] = rough; imgR.data[i + 2] = rough; imgR.data[i + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  return {
    map: finishTexture(cAlb, { srgb: true }),
    bumpMap: finishTexture(cBmp),
    roughnessMap: finishTexture(cRgh),
  };
}

function buildStoneSet(size = 512) {
  const cAlb = makeTexCanvas(size, size);
  const cBmp = makeTexCanvas(size, size);
  const cRgh = makeTexCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBmp.getContext('2d');
  const ctxR = cRgh.getContext('2d');
  const imgA = ctxA.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);
  const imgR = ctxR.createImageData(size, size);
  const rows = 4;
  const cols = 3;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const ry = v * rows;
    const rowIdx = Math.floor(ry);
    const fy = ry - rowIdx;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const rx = u * cols + (rowIdx % 2) * 0.5;
      const colIdx = Math.floor(rx);
      const fx = rx - colIdx;
      const jitter = (periodicFbm(u, v, 12, 2, 173) - 0.5) * 0.045;
      const edgeX = Math.min(fx, 1 - fx) + jitter;
      const edgeY = Math.min(fy, 1 - fy) + jitter;
      const mortarEdge = Math.min(edgeX, edgeY);
      const mortar = mortarEdge < 0.045 ? 0 : Math.min(1, (mortarEdge - 0.045) / 0.06);
      const blkTone = 0.80 + periodicHash(colIdx, rowIdx, cols, rows, 463) * 0.28;
      const speck = periodicFbm(u, v, 10, 3, 251);
      const stoneVal = (218 * blkTone) * (0.86 + speck * 0.22);
      const mortarVal = 112 + speck * 28;
      const val = Math.min(255, Math.max(40, Math.round(mortarVal + (stoneVal - mortarVal) * mortar)));
      const bump = Math.min(255, Math.max(0, Math.round(28 + mortar * (135 + speck * 70))));
      const rough = Math.min(255, Math.max(165, Math.round(244 - mortar * 48 + (0.5 - speck) * 26)));
      const i = (y * size + x) * 4;
      imgA.data[i] = val; imgA.data[i + 1] = Math.round(val * 0.98); imgA.data[i + 2] = Math.round(val * 0.94); imgA.data[i + 3] = 255;
      imgB.data[i] = bump; imgB.data[i + 1] = bump; imgB.data[i + 2] = bump; imgB.data[i + 3] = 255;
      imgR.data[i] = rough; imgR.data[i + 1] = rough; imgR.data[i + 2] = rough; imgR.data[i + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  ctxR.putImageData(imgR, 0, 0);
  return {
    map: finishTexture(cAlb, { srgb: true }),
    bumpMap: finishTexture(cBmp),
    roughnessMap: finishTexture(cRgh),
  };
}

function buildCarpetSet(size = 256) {
  const cAlb = makeTexCanvas(size, size);
  const cBmp = makeTexCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBmp.getContext('2d');
  const imgA = ctxA.createImageData(size, size);
  const imgB = ctxB.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const warp = Math.sin(u * Math.PI * 64) * 0.5 + 0.5;
      const weft = Math.sin(v * Math.PI * 64) * 0.5 + 0.5;
      const weave = 0.88 + ((x + y) % 2 ? warp : weft) * 0.12;
      const du = Math.abs(((u * 4) % 1) - 0.5);
      const dv = Math.abs(((v * 4) % 1) - 0.5);
      const diamond = Math.abs(du + dv - 0.36) < 0.045 ? 1.12 : 1.0;
      const val = Math.min(255, Math.round(218 * weave * diamond));
      const bump = Math.min(255, Math.round(100 + weave * 95));
      const i = (y * size + x) * 4;
      imgA.data[i] = val; imgA.data[i + 1] = Math.round(val * 0.96); imgA.data[i + 2] = Math.round(val * 0.90); imgA.data[i + 3] = 255;
      imgB.data[i] = bump; imgB.data[i + 1] = bump; imgB.data[i + 2] = bump; imgB.data[i + 3] = 255;
    }
  }
  ctxA.putImageData(imgA, 0, 0);
  ctxB.putImageData(imgB, 0, 0);
  return {
    map: finishTexture(cAlb, { srgb: true }),
    bumpMap: finishTexture(cBmp),
  };
}

function buildShojiWindowSet(size = 256) {
  const cAlb = makeTexCanvas(size, size);
  const cEmi = makeTexCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxE = cEmi.getContext('2d');

  const paperGrad = ctxA.createLinearGradient(0, 0, 0, size);
  paperGrad.addColorStop(0, '#f3d9a8');
  paperGrad.addColorStop(0.6, '#fff0cc');
  paperGrad.addColorStop(1, '#f8d28d');
  ctxA.fillStyle = paperGrad;
  ctxA.fillRect(0, 0, size, size);

  const glowGrad = ctxE.createRadialGradient(size * 0.5, size * 0.62, size * 0.05, size * 0.5, size * 0.55, size * 0.65);
  glowGrad.addColorStop(0, '#ffe49e');
  glowGrad.addColorStop(0.55, '#ffbb5c');
  glowGrad.addColorStop(1, '#b86a24');
  ctxE.fillStyle = glowGrad;
  ctxE.fillRect(0, 0, size, size);

  ctxA.fillStyle = 'rgba(130, 88, 40, 0.08)';
  for (let i = 0; i < 90; i++) {
    const ry = ((i * 37) % size);
    ctxA.fillRect(0, ry, size, 1);
  }

  const drawFrame = (ctx, col) => {
    ctx.fillStyle = col;
    const outer = Math.round(size * 0.075);
    const mull = Math.round(size * 0.028);
    ctx.fillRect(0, 0, size, outer);
    ctx.fillRect(0, size - outer, size, outer);
    ctx.fillRect(0, 0, outer, size);
    ctx.fillRect(size - outer, 0, outer, size);
    for (let i = 1; i < 4; i++) {
      const p = Math.round((size / 4) * i - mull * 0.5);
      ctx.fillRect(p, 0, mull, size);
      ctx.fillRect(0, p, size, mull);
    }
  };
  drawFrame(ctxA, '#3d2415');
  drawFrame(ctxE, '#000000');

  return {
    map: finishTexture(cAlb, { srgb: true, repeat: false }),
    emissiveMap: finishTexture(cEmi, { srgb: true, repeat: false }),
  };
}

function buildLanternGlowTexture(size = 128) {
  const c = makeTexCanvas(size, size);
  const ctx = c.getContext('2d');
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0.0, 'rgba(255, 250, 224, 1.0)');
  g.addColorStop(0.22, 'rgba(255, 214, 132, 0.88)');
  g.addColorStop(0.5, 'rgba(255, 174, 78, 0.42)');
  g.addColorStop(0.78, 'rgba(255, 140, 46, 0.14)');
  g.addColorStop(1.0, 'rgba(255, 120, 28, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return finishTexture(c, { srgb: true, repeat: false });
}

let cachedPbrCanvases = null;

function wrapCanvasSet(set) {
  const out = {};
  for (const [k, entry] of Object.entries(set)) {
    out[k] = finishTexture(entry.canvas, entry.opts);
  }
  return out;
}

export function createWorldPbrTextures() {
  if (!cachedPbrCanvases) {
    const plaster = buildPlasterSet(256);
    const roofTile = buildRoofTileSet(256);
    const timber = buildTimberSet(256);
    const stone = buildStoneSet(256);
    const carpet = buildCarpetSet(256);
    const shojiWindow = buildShojiWindowSet(256);
    const lanternGlow = buildLanternGlowTexture(128);
    cachedPbrCanvases = {
      plaster: { map: { canvas: plaster.map.image, opts: { srgb: true } }, bumpMap: { canvas: plaster.bumpMap.image, opts: {} }, roughnessMap: { canvas: plaster.roughnessMap.image, opts: {} } },
      roofTile: { map: { canvas: roofTile.map.image, opts: { srgb: true } }, bumpMap: { canvas: roofTile.bumpMap.image, opts: {} }, roughnessMap: { canvas: roofTile.roughnessMap.image, opts: {} } },
      timber: { map: { canvas: timber.map.image, opts: { srgb: true } }, bumpMap: { canvas: timber.bumpMap.image, opts: {} }, roughnessMap: { canvas: timber.roughnessMap.image, opts: {} } },
      stone: { map: { canvas: stone.map.image, opts: { srgb: true } }, bumpMap: { canvas: stone.bumpMap.image, opts: {} }, roughnessMap: { canvas: stone.roughnessMap.image, opts: {} } },
      carpet: { map: { canvas: carpet.map.image, opts: { srgb: true } }, bumpMap: { canvas: carpet.bumpMap.image, opts: {} } },
      shojiWindow: { map: { canvas: shojiWindow.map.image, opts: { srgb: true, repeat: false } }, emissiveMap: { canvas: shojiWindow.emissiveMap.image, opts: { srgb: true, repeat: false } } },
      lanternGlow: { canvas: lanternGlow.image, opts: { srgb: true, repeat: false } },
    };
    const all = [
      plaster.map, plaster.bumpMap, plaster.roughnessMap,
      roofTile.map, roofTile.bumpMap, roofTile.roughnessMap,
      timber.map, timber.bumpMap, timber.roughnessMap,
      stone.map, stone.bumpMap, stone.roughnessMap,
      carpet.map, carpet.bumpMap,
      shojiWindow.map, shojiWindow.emissiveMap,
      lanternGlow,
    ];
    return {
      plaster,
      roofTile,
      timber,
      stone,
      carpet,
      shojiWindow,
      lanternGlow,
      dispose() {
        for (const tex of all) tex.dispose?.();
      },
    };
  }
  const plaster = wrapCanvasSet(cachedPbrCanvases.plaster);
  const roofTile = wrapCanvasSet(cachedPbrCanvases.roofTile);
  const timber = wrapCanvasSet(cachedPbrCanvases.timber);
  const stone = wrapCanvasSet(cachedPbrCanvases.stone);
  const carpet = wrapCanvasSet(cachedPbrCanvases.carpet);
  const shojiWindow = wrapCanvasSet(cachedPbrCanvases.shojiWindow);
  const lanternGlow = finishTexture(cachedPbrCanvases.lanternGlow.canvas, cachedPbrCanvases.lanternGlow.opts);
  const all = [
    plaster.map, plaster.bumpMap, plaster.roughnessMap,
    roofTile.map, roofTile.bumpMap, roofTile.roughnessMap,
    timber.map, timber.bumpMap, timber.roughnessMap,
    stone.map, stone.bumpMap, stone.roughnessMap,
    carpet.map, carpet.bumpMap,
    shojiWindow.map, shojiWindow.emissiveMap,
    lanternGlow,
  ];
  return {
    plaster,
    roofTile,
    timber,
    stone,
    carpet,
    shojiWindow,
    lanternGlow,
    dispose() {
      for (const tex of all) tex.dispose?.();
    },
  };
}

export function applyWorldBoxUvs(geo, w, h, d, tileMeters = 2.0, { vertical = false } = {}) {
  const uv = geo?.getAttribute?.('uv');
  if (!uv || uv.count < 24) return geo;
  const dims = [
    [d / tileMeters, h / tileMeters],
    [d / tileMeters, h / tileMeters],
    [w / tileMeters, d / tileMeters],
    [w / tileMeters, d / tileMeters],
    [w / tileMeters, h / tileMeters],
    [w / tileMeters, h / tileMeters],
  ];
  for (let face = 0; face < 6; face++) {
    const [su, sv] = dims[face];
    const base = face * 4;
    for (let k = 0; k < 4; k++) {
      const idx = base + k;
      const u = uv.getX(idx) * su;
      const v = uv.getY(idx) * sv;
      if (vertical) uv.setXY(idx, v, u);
      else uv.setXY(idx, u, v);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function applyCylinderUvs(geo, radius, height, tileMeters = 2.0) {
  const uv = geo?.getAttribute?.('uv');
  if (!uv) return geo;
  const circ = Math.max(0.5, 2 * Math.PI * radius);
  const su = circ / tileMeters;
  const sv = height / tileMeters;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

export function applyPyramidRoofUvs(geo, radius, height, scaleX = 1, scaleZ = 1, tileMeters = 1.65) {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  const pos = nonIdx.getAttribute('position');
  const uv = nonIdx.getAttribute('uv');
  if (!pos || !uv) return nonIdx;
  const slant = Math.hypot(radius * Math.max(scaleX, scaleZ), height);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const n = new THREE.Vector3();
  const t = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    e1.subVectors(b, a);
    e2.subVectors(c, a);
    n.crossVectors(e1, e2);
    if (n.y < -0.5) continue;
    t.set(-n.z, 0, n.x);
    if (t.lengthSq() < 1e-6) t.set(1, 0, 0);
    t.normalize();
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      const px = pos.getX(idx) * scaleX;
      const py = pos.getY(idx);
      const pz = pos.getZ(idx) * scaleZ;
      const u = (px * t.x + pz * t.z) / tileMeters;
      const v = ((py + height * 0.5) / Math.max(0.01, height)) * (slant / tileMeters);
      uv.setXY(idx, u, v);
    }
  }
  uv.needsUpdate = true;
  return nonIdx;
}

