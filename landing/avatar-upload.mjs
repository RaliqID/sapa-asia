const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SAFE_DATA_AVATAR_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const MAX_DATA_URL_LEN = 150_000;
const ENCODE_STEPS = [
  { size: 256, mime: 'image/webp', quality: 0.84 },
  { size: 256, mime: 'image/jpeg', quality: 0.82 },
  { size: 192, mime: 'image/jpeg', quality: 0.76 },
  { size: 128, mime: 'image/jpeg', quality: 0.72 },
];

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Foto tidak dapat dibaca.'));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressAvatarFile(file) {
  if (!file || !ALLOWED_AVATAR_TYPES.has(file.type)) {
    throw new Error('Pilih foto berformat JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('Ukuran foto maksimal 10 MB.');
  }
  const img = await loadImage(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new Error('Dimensi foto tidak valid.');

  const side = Math.min(srcW, srcH);
  const sx = Math.floor((srcW - side) / 2);
  const sy = Math.floor((srcH - side) / 2);

  for (const step of ENCODE_STEPS) {
    const canvas = document.createElement('canvas');
    canvas.width = step.size;
    canvas.height = step.size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia di peramban ini.');
    if (step.mime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, step.size, step.size);
    }
    ctx.drawImage(img, sx, sy, side, side, 0, 0, step.size, step.size);
    const dataUrl = canvas.toDataURL(step.mime, step.quality);
    if (SAFE_DATA_AVATAR_RE.test(dataUrl) && dataUrl.length <= MAX_DATA_URL_LEN) {
      return {
        dataUrl,
        bytes: Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75),
      };
    }
  }
  throw new Error('Foto terlalu kompleks setelah dikompresi. Coba foto lain.');
}
