import * as THREE from '../vendor/three.module.js';

const GPU_SNOW_VERT = /* glsl */`
  attribute vec4 aSeed;
  uniform float uTime;
  uniform vec2 uFocusXZ;
  uniform float uPointScale;
  varying float vAlpha;

  void main() {
    float span = 140.0;
    float halfSpan = 70.0;
    float heightSpan = 30.0;

    float vy = aSeed.x;
    float swayAmp = aSeed.y;
    float swayFreq = aSeed.z;
    float phase = aSeed.w;

    float rx = mod(position.x + uTime * 0.85 - uFocusXZ.x + halfSpan, span) - halfSpan;
    float rz = mod(position.z + uTime * 0.25 - uFocusXZ.y + halfSpan, span) - halfSpan;
    float ry = mod(position.y - uTime * vy, heightSpan) + 0.4;

    rx += sin(uTime * swayFreq + phase) * swayAmp;
    rz += cos(uTime * swayFreq * 0.8 + phase) * swayAmp * 0.7;

    vec3 worldPos = vec3(uFocusXZ.x + rx, ry, uFocusXZ.y + rz);
    vec4 mvPos = viewMatrix * vec4(worldPos, 1.0);
    float dist = max(1.0, -mvPos.z);
    gl_PointSize = clamp((uPointScale * 220.0) / dist, 1.5, 16.0);
    float edgeFade = 1.0 - smoothstep(46.0, 69.0, max(abs(rx), abs(rz)));
    float groundFade = smoothstep(0.3, 1.8, ry);
    vAlpha = edgeFade * groundFade * 0.92;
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
    positions[i * 3] = (nextRand() - 0.5) * 140;
    positions[i * 3 + 1] = nextRand() * 30;
    positions[i * 3 + 2] = (nextRand() - 0.5) * 140;
    seeds[i * 4] = 2.0 + nextRand() * 2.1;
    seeds[i * 4 + 1] = 0.55 + nextRand() * 1.1;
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
    uPointScale: { value: 0.58 },
    uSnowTex: { value: snowTex },
    uColor: { value: new THREE.Color(0xf4f9ff) },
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
      uniforms.uPointScale.value = 0.56 * Math.min(1.6, Math.max(0.75, pixelRatio));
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
      if (accum >= 0.032) {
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

export function mergeStaticWorldByIslandAndMaterial(worldRoot, { islands = [], keepPredicate = null } = {}) {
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
    const islandId = classifyIslandBucket(wp.x, wp.z, islands);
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
      for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) {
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

