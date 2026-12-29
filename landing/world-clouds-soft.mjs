import {
  Color, DataTexture, Group, LinearFilter, MathUtils, Sprite, SpriteMaterial, SRGBColorSpace,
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
  [18, -3.1, 4, 13, 4.4, 0.76], [-11, -3.3, 6, 16, 4.8, 0.86], [0, -3.6, 7, 18, 4.9, 0.84],
  [11, -4.1, 8, 16, 4.8, 0.82], [-17, -4.9, 11, 17, 5.4, 0.78], [-6, -5.4, 12, 16, 4.7, 0.76],
  [5, -5.1, 13, 17, 4.9, 0.78], [15, -5.5, 13, 16, 5.0, 0.74], [-12, -6.4, 16, 15, 4.6, 0.68],
  [2, -6.5, 17, 16, 4.6, 0.66], [-22, -4.0, 4, 15, 4.8, 0.74],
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

function makeSoftCloudTexture(form, seed) {
  const width = 256, height = 128;
  const bytes = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = column / (width - 1), y = row / (height - 1);
      const low = noise2(x * 12.5, y * 5.5, seed) - 0.5;
      const high = noise2(x * 32, y * 16, seed + 2) - 0.5;
      const density = cloudDensity(x + low * 0.021, y + high * 0.07, form) + low * 0.25 + high * 0.12;
      const frame = MathUtils.smoothstep(Math.min(x, 1 - x, y, 1 - y), 0.015, 0.10);
      const alpha = MathUtils.smoothstep(density, -0.10, 0.40) * frame;
      const light = MathUtils.clamp(0.14 + y * 1.08 - x * 0.12 + low * 0.28 + high * 0.19 + density * 0.31, 0, 1);
      const offset = (row * width + column) * 4;
      bytes[offset] = MathUtils.lerp(153, 255, light);
      bytes[offset + 1] = MathUtils.lerp(173, 254, light);
      bytes[offset + 2] = MathUtils.lerp(178, 251, light);
      bytes[offset + 3] = alpha * 255;
    }
  }
  const texture = new DataTexture(bytes, width, height);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function createSoftCloudBank(centerX, centerZ) {
  const group = new Group();
  group.name = 'Soft clouds beneath Asia';
  const tint = new Color('#fffef9');
  const textures = softCloudForms.map((form, index) => makeSoftCloudTexture(form, index + 4));
  const clouds = softCloudPositions.map(([x, y, z, width, height, opacity], index) => {
    const material = new SpriteMaterial({
      map: textures[index % textures.length],
      color: tint,
      opacity,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const sprite = new Sprite(material);
    sprite.position.set(centerX + x, y, centerZ + z);
    sprite.scale.set(width, height, 1);
    group.add(sprite);
    return { sprite, initialX: sprite.position.x, y, z, opacity, drift: (index % 4 + 1) * 0.26 };
  });

  let opacityScale = 1;
  let lastProgress = 0;

  function applyClouds(progress) {
    lastProgress = progress;
    const dim = 1 - MathUtils.smoothstep(progress, 0.76, 1) * 0.26;
    const panorama = 1 - MathUtils.smoothstep(progress, 0.08, 0.35);
    for (const { sprite, initialX, y, z, opacity, drift } of clouds) {
      const foreground = MathUtils.smoothstep(z, 0, 17);
      sprite.position.x = initialX + progress * drift;
      sprite.position.y = y - panorama * (0.42 + foreground * 0.9);
      sprite.material.opacity = opacity * dim * (1 - panorama * (0.12 + foreground * 0.16)) * opacityScale;
    }
  }

  return {
    group,
    setProgress(progress) {
      applyClouds(progress);
    },
    setTint(colorHex, nextOpacityScale = 1) {
      tint.set(colorHex);
      opacityScale = nextOpacityScale;
      applyClouds(lastProgress);
    },
    dispose() {
      for (const { sprite } of clouds) {
        group.remove(sprite);
        sprite.material.dispose();
      }
      for (const texture of textures) texture.dispose();
    },
  };
}
