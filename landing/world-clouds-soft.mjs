import {
  Color, DataTexture, Group, InstancedBufferAttribute, InstancedMesh, LinearFilter,
  MathUtils, Matrix4, PlaneGeometry, ShaderMaterial, SRGBColorSpace,
} from './vendor/three.module.js';

const softCloudForms = [
  [[0.18, 0.37, 0.15, 0.20], [0.29, 0.48, 0.19, 0.30], [0.44, 0.56, 0.18, 0.36],
    [0.57, 0.49, 0.18, 0.28], [0.70, 0.51, 0.15, 0.29], [0.81, 0.37, 0.16, 0.21]],
  [[0.18, 0.50, 0.13, 0.29], [0.32, 0.39, 0.20, 0.24], [0.45, 0.54, 0.17, 0.34],
    [0.58, 0.62, 0.17, 0.33], [0.73, 0.48, 0.17, 0.28], [0.83, 0.37, 0.14, 0.21]],
  [[0.16, 0.42, 0.15, 0.22], [0.31, 0.53, 0.18, 0.31], [0.48, 0.60, 0.20, 0.35],
    [0.64, 0.52, 0.17, 0.30], [0.78, 0.44, 0.16, 0.23]],
  [[0.15, 0.35, 0.16, 0.14], [0.32, 0.43, 0.20, 0.21], [0.47, 0.49, 0.19, 0.29],
    [0.66, 0.46, 0.20, 0.21], [0.83, 0.35, 0.14, 0.14]],
];

const softCloudPositions = [
  [-21, -5.2, -14, 19, 5.4, 0.70], [-4, -4.8, -16, 18, 5.0, 0.66], [14, -4.6, -14, 19, 4.9, 0.72],
  [-17, -3.7, -6, 16, 5.0, 0.82], [-2, -3.4, -7, 17, 4.8, 0.78], [13, -3.3, -5, 16, 5.1, 0.76],
  [-14, -2.9, 1, 15, 4.6, 0.84], [-3, -2.7, 2, 16, 4.7, 0.82], [9, -2.8, 1, 15, 4.5, 0.80],
  [18, -3.1, 4, 13, 4.4, 0.76], [-22, -4.0, 4, 15, 4.8, 0.74], [-11, -3.3, 6, 16, 4.8, 0.86],
  [0, -3.6, 7, 18, 4.9, 0.84], [11, -4.1, 8, 16, 4.8, 0.82], [-17, -4.9, 11, 17, 5.4, 0.78],
  [-6, -5.4, 12, 16, 4.7, 0.76], [5, -5.1, 13, 17, 4.9, 0.78], [15, -5.5, 13, 16, 5.0, 0.74],
  [-12, -6.4, 16, 15, 4.6, 0.68], [2, -6.5, 17, 16, 4.6, 0.66],
];

function hash2(x, y, seed) {
  let n = Math.imul(x + seed * 131, 374761393) + Math.imul(y + seed * 79, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function noise2(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = MathUtils.smoothstep(x - ix, 0, 1), fy = MathUtils.smoothstep(y - iy, 0, 1);
  return MathUtils.lerp(
    MathUtils.lerp(hash2(ix, iy, seed), hash2(ix + 1, iy, seed), fx),
    MathUtils.lerp(hash2(ix, iy + 1, seed), hash2(ix + 1, iy + 1, seed), fx),
    fy,
  );
}

function cloudDensity(x, y, form) {
  let field = -1;
  for (const [cx, cy, rx, ry] of form) {
    field = Math.max(field, 1 - Math.hypot((x - cx) / rx, (y - cy) / ry));
  }
  return field;
}

let cachedSoftAtlasBytes = null;

function makeSoftCloudAtlasTexture() {
  const cellW = 256, cellH = 128;
  const atlasW = cellW * 2, atlasH = cellH * 2;
  if (!cachedSoftAtlasBytes) {
    const bytes = new Uint8Array(atlasW * atlasH * 4);
    for (let variant = 0; variant < 4; variant++) {
      const form = softCloudForms[variant];
      const seed = variant + 4;
      const ox = (variant % 2) * cellW;
      const oy = Math.floor(variant / 2) * cellH;
      for (let row = 0; row < cellH; row++) {
        for (let col = 0; col < cellW; col++) {
          const x = col / (cellW - 1), y = row / (cellH - 1);
          const low = noise2(x * 12.5, y * 5.5, seed) - 0.5;
          const high = noise2(x * 32, y * 16, seed + 2) - 0.5;
          const density = cloudDensity(x + low * 0.021, y + high * 0.07, form) + low * 0.25 + high * 0.12;
          const frame = MathUtils.smoothstep(Math.min(x, 1 - x, y, 1 - y), 0.015, 0.10);
          const alpha = MathUtils.smoothstep(density, -0.10, 0.40) * frame;
          const light = MathUtils.clamp(0.14 + y * 1.08 - x * 0.12 + low * 0.28 + high * 0.19 + density * 0.31, 0, 1);
          const offset = ((oy + row) * atlasW + (ox + col)) * 4;
          bytes[offset] = MathUtils.lerp(153, 255, light);
          bytes[offset + 1] = MathUtils.lerp(173, 254, light);
          bytes[offset + 2] = MathUtils.lerp(178, 251, light);
          bytes[offset + 3] = alpha * 255;
        }
      }
    }
    cachedSoftAtlasBytes = bytes;
  }
  const texture = new DataTexture(cachedSoftAtlasBytes, atlasW, atlasH);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const SOFT_CLOUD_VERT = `
  uniform float uProgress;
  uniform float uOpacityScale;
  attribute vec3 aCenter;
  attribute vec2 aScale;
  attribute vec4 aParams;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float baseOpacity = aParams.x;
    float drift = aParams.y;
    float foreground = aParams.z;
    float variant = aParams.w;
    float dim = 1.0 - smoothstep(0.76, 1.0, uProgress) * 0.26;
    float panorama = 1.0 - smoothstep(0.08, 0.35, uProgress);
    vec3 center = vec3(
      aCenter.x + uProgress * drift,
      aCenter.y - panorama * (0.42 + foreground * 0.9),
      aCenter.z
    );
    vAlpha = baseOpacity * dim * (1.0 - panorama * (0.12 + foreground * 0.16)) * uOpacityScale;
    vec2 cell = vec2(mod(variant, 2.0), floor(variant * 0.5));
    vec2 insetUv = mix(vec2(0.004, 0.008), vec2(0.496, 0.492), uv);
    vUv = cell * 0.5 + insetUv;
    vec4 mvPos = modelViewMatrix * vec4(center, 1.0);
    mvPos.xy += position.xy * aScale * step(0.005, vAlpha);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SOFT_CLOUD_FRAG = `
  uniform sampler2D uAtlas;
  uniform vec3 uTint;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    if (vAlpha <= 0.005) discard;
    vec4 tex = texture2D(uAtlas, vUv);
    float alpha = tex.a * vAlpha;
    if (alpha <= 0.004) discard;
    gl_FragColor = vec4(tex.rgb * uTint, alpha);
    #include <colorspace_fragment>
  }
`;

export function createSoftCloudBank(centerX, centerZ) {
  const group = new Group();
  group.name = 'Soft clouds beneath Asia';
  const tint = new Color('#fffef9');
  const atlasTex = makeSoftCloudAtlasTexture();
  const count = softCloudPositions.length;

  const geo = new PlaneGeometry(1, 1);
  const centers = new Float32Array(count * 3);
  const scales = new Float32Array(count * 2);
  const params = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const [x, y, z, width, height, opacity] = softCloudPositions[i];
    centers[i * 3] = centerX + x;
    centers[i * 3 + 1] = y;
    centers[i * 3 + 2] = centerZ + z;
    scales[i * 2] = width;
    scales[i * 2 + 1] = height;
    params[i * 4] = opacity;
    params[i * 4 + 1] = ((i % 4) + 1) * 0.26;
    params[i * 4 + 2] = MathUtils.smoothstep(z, 0, 17);
    params[i * 4 + 3] = i % 4;
  }
  geo.setAttribute('aCenter', new InstancedBufferAttribute(centers, 3));
  geo.setAttribute('aScale', new InstancedBufferAttribute(scales, 2));
  geo.setAttribute('aParams', new InstancedBufferAttribute(params, 4));

  const uniforms = {
    uAtlas: { value: atlasTex },
    uTint: { value: tint },
    uProgress: { value: 0 },
    uOpacityScale: { value: 1 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: SOFT_CLOUD_VERT,
    fragmentShader: SOFT_CLOUD_FRAG,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new InstancedMesh(geo, material, count);
  const idMat = new Matrix4();
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, idMat);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  group.add(mesh);

  return {
    group,
    setProgress(progress) {
      uniforms.uProgress.value = progress;
    },
    setTint(colorHex, nextOpacityScale = 1) {
      tint.set(colorHex);
      uniforms.uOpacityScale.value = nextOpacityScale;
    },
    dispose() {
      group.remove(mesh);
      geo.dispose();
      material.dispose();
      atlasTex.dispose();
    },
  };
}
