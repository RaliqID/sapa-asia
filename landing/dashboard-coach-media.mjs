export const SVG_IMAGE = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"/><circle cx="7" cy="8" r="1.4"/><path d="m17.5 13.5-4.2-4.2-6.8 7.2"/></svg>';
export const SVG_CLOSE = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9"/></svg>';
export const SAFE_DATA_IMAGE_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const MAX_SOURCE_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_ENCODED_DATA_URL_LEN = 1_200_000;
const COMPRESSION_ATTEMPTS = [
  { maxEdge: 1024, mime: 'image/webp', quality: 0.82 },
  { maxEdge: 840, mime: 'image/jpeg', quality: 0.80 },
  { maxEdge: 640, mime: 'image/jpeg', quality: 0.72 },
];

export function formatBytesKb(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function estimateDataUrlBytes(dataUrl) {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  return Math.floor((dataUrl.length - comma - 1) * 0.75);
}

async function loadImageElement(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Gambar gagal dibaca'));
      img.src = objectUrl;
    });
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function compressImageFile(file) {
  if (!file || !ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Pilih gambar berformat JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error('Ukuran gambar maksimal 12 MB.');
  }
  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new Error('Dimensi gambar tidak valid.');

  for (const cfg of COMPRESSION_ATTEMPTS) {
    const scale = Math.min(1, cfg.maxEdge / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia di peramban ini.');
    if (cfg.mime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL(cfg.mime, cfg.quality);
    if (SAFE_DATA_IMAGE_RE.test(dataUrl) && dataUrl.length <= MAX_ENCODED_DATA_URL_LEN) {
      return {
        dataUrl,
        name: String(file.name || 'gambar-tempel.webp').slice(0, 64),
        bytes: estimateDataUrlBytes(dataUrl),
      };
    }
  }
  throw new Error('Gambar terlalu besar setelah dikompresi. Coba potong bagian yang penting.');
}

export function renderSentImageHtml() {
  return `<div class="na-sent-image" id="nc-sent-image" hidden>
    <button type="button" class="na-sent-thumb-btn" id="nc-sent-zoom" aria-label="Perbesar gambar lampiran">
      <img id="nc-sent-thumb" alt="Gambar yang dikirim ke Nara">
    </button>
    <span id="nc-sent-caption"></span>
  </div>`;
}

export function renderAttachmentPreviewHtml() {
  return `<div class="na-attach-preview" id="nc-attach-preview" hidden>
    <img id="nc-attach-thumb" alt="Pratinjau gambar lampiran">
    <div class="na-attach-meta">
      <span class="na-attach-name" id="nc-attach-name"></span>
      <span class="na-attach-size" id="nc-attach-meta"></span>
    </div>
    <button type="button" class="na-attach-clear" id="nc-image-clear" aria-label="Hapus gambar lampiran">${SVG_CLOSE}</button>
  </div>`;
}

export function renderLightboxHtml() {
  return `<div class="na-lightbox" id="nc-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau gambar penuh" hidden>
    <div class="na-lightbox-inner">
      <button type="button" class="na-lightbox-close" id="nc-lightbox-close">Tutup</button>
      <img id="nc-lightbox-img" alt="Pratinjau penuh gambar lampiran">
    </div>
  </div>`;
}

export function closeCoachLightbox(coach) {
  const lb = coach?.querySelector('#nc-lightbox');
  if (!lb || lb.hidden) return false;
  lb.hidden = true;
  coach.querySelector('#nc-lightbox-img')?.removeAttribute('src');
  coach.querySelector('#nc-sent-zoom')?.focus();
  return true;
}

function bindDropZone(chatCard, attachFile, status) {
  if (!chatCard) return;
  let dragDepth = 0;
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  chatCard.addEventListener('dragenter', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth += 1;
    chatCard.classList.add('is-drop-target');
  });
  chatCard.addEventListener('dragover', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
  });
  chatCard.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) chatCard.classList.remove('is-drop-target');
  });
  chatCard.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    dragDepth = 0;
    chatCard.classList.remove('is-drop-target');
    const file = [...(e.dataTransfer?.files || [])].find(f => ALLOWED_IMAGE_TYPES.has(f.type));
    if (file) void attachFile(file);
    else if (status) status.textContent = 'Gunakan gambar JPG, PNG, atau WebP.';
  });
}

function bindLightboxControls(coach, getLastSent) {
  const sentZoomBtn = coach.querySelector('#nc-sent-zoom');
  const lightbox = coach.querySelector('#nc-lightbox');
  const lightboxImg = coach.querySelector('#nc-lightbox-img');
  const lightboxClose = coach.querySelector('#nc-lightbox-close');
  sentZoomBtn?.addEventListener('click', () => {
    const entry = getLastSent();
    if (!lightbox || !lightboxImg || !entry || !SAFE_DATA_IMAGE_RE.test(entry.dataUrl)) return;
    lightboxImg.src = entry.dataUrl;
    lightbox.hidden = false;
    lightboxClose?.focus();
  });
  lightboxClose?.addEventListener('click', () => closeCoachLightbox(coach));
  lightbox?.addEventListener('click', e => { if (e.target === lightbox) closeCoachLightbox(coach); });
}

export function bindCoachMediaControls({ coach, goalInput, status, countryName, getPending, setPending, getLastSent }) {
  const attachBtn = coach.querySelector('#nc-attach-btn');
  const fileInput = coach.querySelector('#nc-image-input');
  const previewBar = coach.querySelector('#nc-attach-preview');
  const previewImg = coach.querySelector('#nc-attach-thumb');
  const previewName = coach.querySelector('#nc-attach-name');
  const previewMeta = coach.querySelector('#nc-attach-meta');
  const clearBtn = coach.querySelector('#nc-image-clear');
  const sentBox = coach.querySelector('#nc-sent-image');
  const sentImg = coach.querySelector('#nc-sent-thumb');
  const sentCaption = coach.querySelector('#nc-sent-caption');

  const paintPending = () => {
    const entry = getPending();
    if (!previewBar || !goalInput) return;
    if (!entry || !SAFE_DATA_IMAGE_RE.test(entry.dataUrl)) {
      previewBar.hidden = true;
      previewImg?.removeAttribute('src');
      goalInput.placeholder = `Tulis targetmu untuk ${countryName}...`;
      return;
    }
    if (previewImg) previewImg.src = entry.dataUrl;
    if (previewName) previewName.textContent = entry.name;
    if (previewMeta) previewMeta.textContent = formatBytesKb(entry.bytes);
    previewBar.hidden = false;
    goalInput.placeholder = 'Tanyakan isi gambar ini...';
  };

  const paintSent = entry => {
    if (!sentBox || !sentImg || !sentCaption) return;
    if (!entry || !SAFE_DATA_IMAGE_RE.test(entry.dataUrl)) {
      sentBox.hidden = true;
      sentImg.removeAttribute('src');
      return;
    }
    sentImg.src = entry.dataUrl;
    sentCaption.textContent = entry.caption;
    sentBox.hidden = false;
  };

  const attachFile = async file => {
    if (!file) return;
    try {
      setPending(await compressImageFile(file));
      paintPending();
      if (status) status.textContent = '';
      goalInput?.focus({ preventScroll: true });
    } catch (err) {
      if (status) status.textContent = err?.message || 'Gambar gagal dimuat.';
    }
  };

  paintPending();
  paintSent(getLastSent());
  bindLightboxControls(coach, getLastSent);
  bindDropZone(coach.querySelector('.na-chat'), attachFile, status);

  attachBtn?.addEventListener('click', () => fileInput?.click());
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (file) void attachFile(file);
  });
  clearBtn?.addEventListener('click', () => {
    setPending(null);
    paintPending();
    goalInput?.focus({ preventScroll: true });
  });
  goalInput?.addEventListener('paste', event => {
    const items = [...(event.clipboardData?.items || [])];
    const imgItem = items.find(item => item.kind === 'file' && ALLOWED_IMAGE_TYPES.has(item.type));
    const file = imgItem?.getAsFile();
    if (!file) return;
    event.preventDefault();
    void attachFile(file);
  });

  return { attachBtn, paintPending, paintSent };
}
