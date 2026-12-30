import { assetUrl } from './data-loader.mjs';
import { translateString } from '../i18n.mjs';
import { iconHtml } from './icons.mjs';
import { playTick } from './sfx.mjs';
import { drawSkippy, preloadSkippy } from './skippy.mjs';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function fitFontSize(ctx, text, maxW, startSize = 16, minSize = 12) {
  let sz = startSize;
  while (sz > minSize) {
    ctx.font = `700 ${sz}px "DM Sans", ui-sans-serif, sans-serif`;
    if (ctx.measureText(text).width <= maxW) break;
    sz--;
  }
  return sz;
}

function loadImg(url) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = assetUrl(url);
  });
}

export async function renderShareCardImage(card) {
  await preloadSkippy();
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#edf3f0';
  ctx.fillRect(0, 0, 1200, 630);

  // Soft Sapa Asia shadow & main card
  roundRectPath(ctx, 42, 38, 1120, 560, 22);
  ctx.fillStyle = 'rgba(18, 38, 31, 0.16)';
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, 36, 30, 1120, 560, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();

  // Sapa Asia deep forest emerald header strip
  ctx.fillStyle = '#132a22';
  ctx.fillRect(36, 30, 1120, 88);
  ctx.beginPath();
  ctx.moveTo(36, 118);
  ctx.lineTo(1156, 118);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#eab354';
  ctx.stroke();

  // Brand mark
  roundRectPath(ctx, 64, 52, 46, 46, 12);
  ctx.fillStyle = '#eab354';
  ctx.fill();
  ctx.fillStyle = '#12261f';
  ctx.font = '700 20px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SA', 87, 76);

  // Header title
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "DM Sans", sans-serif';
  ctx.fillText(`SAPA ASIA · ${translateString(String(card.gameLabel || 'Mini Game')).toUpperCase()}`, 124, 75);

  if (card.editionLabel) {
    const editionTxt = translateString(String(card.editionLabel));
    ctx.font = '700 15px "DM Sans", ui-sans-serif, sans-serif';
    const ew = ctx.measureText(editionTxt).width + 28;
    roundRectPath(ctx, 1126 - ew, 56, ew, 36, 999);
    ctx.fillStyle = '#eab354';
    ctx.fill();
    ctx.fillStyle = '#12261f';
    ctx.textAlign = 'center';
    ctx.fillText(editionTxt, 1126 - ew / 2, 75);
  }

  // Perforated stub divider at x=836
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(836, 118);
  ctx.lineTo(836, 590);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#c4d1cb';
  ctx.stroke();
  ctx.restore();

  // Left main area
  ctx.textAlign = 'left';
  ctx.fillStyle = '#596e66';
  ctx.font = '700 13px "DM Sans", ui-sans-serif, sans-serif';
  ctx.fillText(translateString(String(card.eyebrow || 'TIKET NAIK')).toUpperCase(), 68, 158);

  ctx.fillStyle = '#12261f';
  const headlineTxt = translateString(String(card.headline || ''));
  const headlineSize = headlineTxt.length > 26 ? 40 : 50;
  ctx.font = `400 ${headlineSize}px "Instrument Serif", Georgia, serif`;
  ctx.fillText(headlineTxt, 68, 212, 740);

  if (card.scoreValue) {
    ctx.fillStyle = '#12694d';
    ctx.font = '700 44px "DM Sans", sans-serif';
    ctx.fillText(translateString(String(card.scoreValue)), 68, 282, 740);
  }

  if (card.subline) {
    ctx.fillStyle = '#3d544c';
    ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText(translateString(String(card.subline)), 68, 326, 740);
  }

  // Stat boxes
  const stats = Array.isArray(card.stats) ? card.stats.slice(0, 3) : [];
  if (stats.length > 0) {
    const boxW = Math.floor((736 - (stats.length - 1) * 16) / stats.length);
    stats.forEach((st, idx) => {
      const bx = 68 + idx * (boxW + 16);
      const by = 368;
      roundRectPath(ctx, bx, by, boxW, 92, 14);
      ctx.fillStyle = '#f4f8f6';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#c4d1cb';
      ctx.stroke();

      ctx.fillStyle = '#596e66';
      ctx.font = '700 12px "DM Sans", ui-sans-serif, sans-serif';
      ctx.fillText(translateString(String(st.label || '')).toUpperCase(), bx + 16, by + 28, boxW - 32);

      ctx.fillStyle = '#12261f';
      ctx.font = '700 24px "DM Sans", ui-sans-serif, sans-serif';
      ctx.fillText(translateString(String(st.value || '')), bx + 16, by + 64, boxW - 32);
    });
  }

  // Emoji / row summary strip
  if (card.emojiRow) {
    ctx.fillStyle = '#12261f';
    ctx.font = '700 22px "DM Sans", ui-sans-serif, sans-serif';
    ctx.fillText(translateString(card.emojiRow), 68, 514, 740);
  }

  ctx.fillStyle = '#596e66';
  ctx.font = '700 13px "DM Sans", ui-sans-serif, sans-serif';
  ctx.fillText(translateString('SAPA ASIA · PETA ASIA OFFLINE'), 68, 558);

  // Right stub area (x=836..1156, center=996)
  const stubCx = 996;
  const sprites = (await Promise.all((card.spriteUrls ?? []).slice(0, 3).map(loadImg))).filter(Boolean);
  if (sprites.length === 1) {
    ctx.save();
    roundRectPath(ctx, stubCx - 42, 200, 84, 84, 16);
    ctx.fillStyle = '#f4f8f6';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#c4d1cb';
    ctx.stroke();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprites[0], stubCx - 34, 208, 68, 68);
    ctx.restore();
    drawSkippy(ctx, stubCx, 360, 0, card.celebrating ?? true, 1, 1.5, {
      pose: card.celebrating === false ? 'idle' : 'celebrate',
    });
  } else if (sprites.length >= 2) {
    const startX = stubCx - ((sprites.length - 1) * 74) / 2;
    const sy = 324;
    sprites.forEach((img, idx) => {
      const sx = startX + 74 * idx;
      ctx.save();
      roundRectPath(ctx, sx - 30, sy - 30, 60, 60, 12);
      ctx.fillStyle = '#f4f8f6';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#c4d1cb';
      ctx.stroke();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, sx - 24, sy - 24, 48, 48);
      ctx.restore();
    });
  } else {
    drawSkippy(ctx, stubCx, 302, 0, card.celebrating ?? true, 1, 1.95, {
      pose: card.celebrating === false ? 'idle' : 'celebrate',
    });
  }

  const badgeTxt = translateString(String(card.stubBadge || 'RONDE TERVERIFIKASI')).toUpperCase();
  const bSize = fitFontSize(ctx, badgeTxt, 232, 15, 11);
  ctx.font = `700 ${bSize}px "DM Sans", ui-sans-serif, sans-serif`;
  const bw = Math.min(264, Math.max(176, ctx.measureText(badgeTxt).width + 32));
  const bx = stubCx - bw / 2;
  const by = 442;
  roundRectPath(ctx, bx, by + 3, bw, 44, 12);
  ctx.fillStyle = 'rgba(18, 38, 31, 0.14)';
  ctx.fill();
  roundRectPath(ctx, bx, by, bw, 44, 12);
  ctx.fillStyle = '#eab354';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#132a22';
  ctx.stroke();
  ctx.fillStyle = '#12261f';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeTxt, stubCx, by + 23);

  ctx.restore();
  roundRectPath(ctx, 36, 30, 1120, 560, 22);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#132a22';
  ctx.stroke();

  const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
  const dataUrl = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
  return { dataUrl, blob, isObjectUrl: Boolean(blob) };
}

export class ShareCardController {
  constructor(modalRoot) {
    this.modalRoot = modalRoot;
    this.current = null;
    this.imageData = null;
    this.feedback = null;
  }

  revokeImage() {
    if (this.imageData?.isObjectUrl && this.imageData.dataUrl) {
      URL.revokeObjectURL(this.imageData.dataUrl);
    }
  }

  async open(card, shareText, shareUrl = window.location.href) {
    this.revokeImage();
    this.current = { card, shareText, shareUrl };
    this.imageData = null;
    this.feedback = null;
    this.render();
    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (this.current?.card !== card) return;
      const rendered = await renderShareCardImage(card);
      if (this.current?.card === card && rendered) {
        this.imageData = rendered;
        this.render();
      } else if (rendered?.isObjectUrl && rendered.dataUrl) {
        URL.revokeObjectURL(rendered.dataUrl);
      }
    } catch {}
  }

  close() {
    this.revokeImage();
    this.current = null;
    this.imageData = null;
    this.feedback = null;
    this.render();
  }

  async copyText() {
    if (!this.current) return;
    playTick();
    try {
      await navigator.clipboard.writeText(this.current.shareText);
      this.feedback = 'text';
    } catch {
      this.feedback = 'text';
    }
    this.render();
  }

  async copyLink() {
    if (!this.current) return;
    playTick();
    try {
      await navigator.clipboard.writeText(this.current.shareUrl);
      this.feedback = 'link';
    } catch {
      this.feedback = 'link';
    }
    this.render();
  }

  async copyImage() {
    if (!this.imageData?.blob) return;
    playTick();
    try {
      if (window.ClipboardItem && navigator.clipboard?.write) {
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': this.imageData.blob })]);
        this.feedback = 'image';
        this.render();
        return;
      }
    } catch {}
    this.downloadImage();
  }

  downloadImage() {
    if (!this.imageData?.dataUrl) return;
    playTick();
    const a = document.createElement('a');
    a.href = this.imageData.dataUrl;
    a.download = `sapa-asia-${String(this.current?.card?.gameSlug || 'share')}.png`;
    a.click();
    this.feedback = 'download';
    this.render();
  }

  render() {
    if (!this.modalRoot) return;
    if (!this.current) {
      this.modalRoot.innerHTML = '';
      return;
    }

    this.modalRoot.innerHTML = `<div data-test="share-card-modal" role="dialog" aria-modal="true" class="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0b0b]/60 p-4">
      <div class="gt-card gt-anim-pop relative flex w-full max-w-2xl flex-col gap-3.5 bg-[#fffdf5] p-4 sm:p-5">
        <div class="flex items-center justify-between gap-2 border-b border-dashed border-[#0b0b0b] pb-3">
          <span class="gt-chip gt-chip-voltage text-[10px]">${iconHtml('share2', 'h-3 w-3', 2)} KARTU BAGIKAN SAPA ASIA</span>
          <button type="button" data-test="share-card-close-btn" aria-label="Tutup modal kartu bagikan" class="gt-icon-btn h-8 w-8">
            ${iconHtml('x', 'h-4 w-4', 2)}
          </button>
        </div>

        <div class="overflow-hidden rounded-[12px] border border-[#0b0b0b]/20 bg-[#f4efe2]">
          ${
            this.imageData?.dataUrl
              ? `<img data-test="share-card-preview-img" src="${this.imageData.dataUrl}" alt="Sapa Asia share boarding pass" class="block h-auto w-full" />`
              : `<div class="flex h-52 items-center justify-center gt-mono text-xs font-bold text-[#555249]">Membuat kartu boarding pass...</div>`
          }
        </div>

        <div class="flex flex-wrap gap-2">
          <button type="button" data-test="share-card-download-btn" ${this.imageData ? '' : 'disabled'} class="gt-btn gt-btn-sm bg-[#0b0b0b] text-[#ffe600] hover:bg-[#ffe600] hover:text-[#0b0b0b]">
            ${iconHtml('download', 'h-3.5 w-3.5', 2)}
            <span class="gt-btn-label">${this.feedback === 'download' ? 'Tersimpan!' : 'Unduh Kartu (.PNG)'}</span>
          </button>
          <button type="button" data-test="share-card-copy-image-btn" ${this.imageData ? '' : 'disabled'} class="gt-btn gt-btn-sm bg-[#ffe600] text-[#0b0b0b]">
            ${iconHtml('image', 'h-3.5 w-3.5', 2)}
            <span class="gt-btn-label">${this.feedback === 'image' ? 'Gambar Tersalin!' : 'Salin Gambar Kartu'}</span>
          </button>
          <button type="button" data-test="share-card-copy-text-btn" class="gt-btn gt-btn-sm bg-[#fffdf5] text-[#0b0b0b]">
            ${iconHtml('copy', 'h-3.5 w-3.5', 2)}
            <span class="gt-btn-label">${this.feedback === 'text' ? 'Teks Tersalin!' : 'Salin Teks Bagikan'}</span>
          </button>
          <button type="button" data-test="share-card-copy-link-btn" class="gt-btn gt-btn-sm bg-[#fffdf5] text-[#0b0b0b]">
            ${iconHtml('link2', 'h-3.5 w-3.5', 2)}
            <span class="gt-btn-label">${this.feedback === 'link' ? 'Tautan Tersalin!' : 'Salin Tautan'}</span>
          </button>
        </div>
      </div>
    </div>`;

    this.modalRoot.querySelector('[data-test="share-card-close-btn"]')?.addEventListener('click', () => this.close());
    this.modalRoot.querySelector('[data-test="share-card-download-btn"]')?.addEventListener('click', () => this.downloadImage());
    this.modalRoot.querySelector('[data-test="share-card-copy-image-btn"]')?.addEventListener('click', () => this.copyImage());
    this.modalRoot.querySelector('[data-test="share-card-copy-text-btn"]')?.addEventListener('click', () => this.copyText());
    this.modalRoot.querySelector('[data-test="share-card-copy-link-btn"]')?.addEventListener('click', () => this.copyLink());
    this.modalRoot.querySelector('[data-test="share-card-modal"]')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) this.close();
    });
  }
}
