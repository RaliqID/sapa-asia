import { INGREDIENT_BY_ID, RECIPE_BY_ID, SPRITE_BASE } from './data.mjs';
import { translateString } from '../../i18n.mjs';

export const BASE_WIDTH = 1280;
export const BASE_HEIGHT = 720;
export const OUTPUT_WIDTH = 1920;
export const OUTPUT_HEIGHT = 1080;

const SPRITE_FILES = [
  'chef.png',
  'waiter.png',
  'customer-1.png',
  'customer-2.png',
  'customer-3.png',
  'customer-4.png',
  'customer-5.png',
  'customer-6.png',
  'customer-7.png',
  'customer-8.png',
  'roll-1.png',
  'roll-2.png',
  'roll-3.png',
  'roll-4.png',
  'roll-5.png',
  'roll-6.png',
  'roll-7.png',
  'roll-8.png',
  'knife.png',
  'nigiri-1.png',
  'nigiri-2.png',
  'nigiri-3.png',
  'nigiri-4.png',
  'onigiri.png',
  'tray-1.png',
  'tray-2.png',
  'wasabi.png',
  'soy.png',
  'sauce-bowl.png',
  'sake.png',
  'sticks.png',
];

const WALL_BOTTOM = 404;
const COUNTER_TOP = 430;
const COUNTER_FRONT = 486;
const COUNTER_BASE = 604;
const BOARD = { x: 444, y: 438, w: 392, h: 42 };
const PREP_BASE_Y = 452;
const CUT_SPACING = 70;
const PIECE_W = 62;
const PIECE_H = 70;

export function cutTargetBounds(cutCount = 0) {
  const count = Math.min(Math.max(0, Number(cutCount) || 0), 2) + 1;
  const start = 640 - ((count - 1) * CUT_SPACING) / 2;
  const cx = start + (count - 1) * CUT_SPACING;
  return { cx, top: PREP_BASE_Y - PIECE_H, bottom: PREP_BASE_Y, halfW: PIECE_W / 2 };
}
const CHEF_X = 600;
const CHEF_Y = 273;
const SHELF_Y = 356;
const CUSTOMER_W = 96;
const CUSTOMER_H = 192;
const CUSTOMER_SEATS = [
  { cx: 152, bottom: 706 },
  { cx: 1128, bottom: 706 },
  { cx: 384, bottom: 706 },
];
const BUBBLE_W = 74;
const BUBBLE_H = 68;

const DECOR_PALETTE = {
  classic: { lantern: '#d43b2f', noren: '#b9342b', glow: '#ffb15c' },
  sakura: { lantern: '#e98aa8', noren: '#c96d8a', glow: '#ffd0de' },
  indigo: { lantern: '#3d57b8', noren: '#263b7a', glow: '#9fb6ff' },
  neko: { lantern: '#d9a441', noren: '#8a5a2b', glow: '#ffe0a3' },
  bonsai: { lantern: '#5fa46a', noren: '#3f7a4a', glow: '#c8f0c2' },
};

function palette(decor) {
  return DECOR_PALETTE[decor] || DECOR_PALETTE.classic;
}

function rgba(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export class SushiRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.images = new Map();
    this.failed = [];
    this.loadToken = 0;
    this.canvas.width = OUTPUT_WIDTH;
    this.canvas.height = OUTPUT_HEIGHT;
    const scale = OUTPUT_WIDTH / BASE_WIDTH;
    if (this.ctx) {
      this.ctx.setTransform(scale, 0, 0, scale, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  load() {
    const token = ++this.loadToken;
    this.failed = [];
    const jobs = SPRITE_FILES.map(
      (file) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            if (token === this.loadToken) this.images.set(file, img);
            resolve({ file, ok: true });
          };
          img.onerror = () => {
            if (token === this.loadToken) this.failed.push(file);
            resolve({ file, ok: false });
          };
          img.src = `${SPRITE_BASE}${file}`;
        })
    );
    return Promise.all(jobs).then((rows) => {
      if (token !== this.loadToken) return { loaded: 0, failed: 0, stale: true };
      const loaded = rows.filter((r) => r.ok).length;
      return { loaded, failed: rows.length - loaded, total: rows.length };
    });
  }

  image(name) {
    if (!name) return null;
    const key = name.startsWith(SPRITE_BASE) ? name.slice(SPRITE_BASE.length) : name;
    return this.images.get(key) || null;
  }

  drawSprite(name, x, y, w, h, opts = {}) {
    const { flip = false, alpha = 1 } = opts;
    const img = this.image(name);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (img) {
      if (flip) {
        ctx.translate(Math.round(x + w), Math.round(y));
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, Math.round(w), Math.round(h));
      } else {
        ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      }
    } else {
      ctx.fillStyle = '#8d6a5a';
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      ctx.fillStyle = '#f6e7d8';
      ctx.fillRect(Math.round(x + w * 0.2), Math.round(y + h * 0.2), Math.round(w * 0.6), Math.round(h * 0.6));
    }
    ctx.restore();
  }

  drawSpriteFit(name, cx, cy, maxW, maxH) {
    const img = this.image(name);
    const nw = img?.naturalWidth || 16;
    const nh = img?.naturalHeight || 16;
    const scale = Math.min(maxW / nw, maxH / nh);
    const w = Math.max(4, Math.round(nw * scale));
    const h = Math.max(4, Math.round(nh * scale));
    this.drawSprite(name, cx - w / 2, cy - h / 2, w, h);
  }

  drawSpriteBottom(name, cx, bottom, maxW, maxH) {
    const img = this.image(name);
    const nw = img?.naturalWidth || 16;
    const nh = img?.naturalHeight || 16;
    const scale = Math.min(maxW / nw, maxH / nh);
    const w = Math.max(4, Math.round(nw * scale));
    const h = Math.max(4, Math.round(nh * scale));
    this.drawSprite(name, cx - w / 2, bottom - h, w, h);
  }

  drawEllipse(cx, cy, rx, ry, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPixelCircle(cx, cy, radius, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (let dy = -radius; dy < radius; dy += 4) {
      const yMid = dy + 2;
      const span = radius * radius - yMid * yMid;
      if (span <= 0) continue;
      const half = Math.floor(Math.sqrt(span) / 4) * 4;
      if (half > 0) ctx.fillRect(cx - half, cy + dy, half * 2, 4);
    }
  }

  drawBackground(time, decor = 'classic', variant = 'classic') {
    const pal = palette(decor);
    this.drawWall();
    this.drawShoji(66, 124, 210, 186);
    this.drawShoji(1004, 124, 210, 186);
    this.drawPlaque(334, 118, pal);
    this.drawPlaque(886, 118, pal);
    this.drawLantern(148, 42, time, pal, 0);
    this.drawLantern(1132, 42, time, pal, 1.7);
    this.drawNoren(pal, time);
    this.drawShelf(306, 'left', pal, decor, time);
    this.drawShelf(802, 'right', pal, decor, time);
    this.drawChef(time, variant);
    this.drawCounter();
    this.drawSteamPot(time);
    this.drawSakura(time, decor);
  }

  drawWall() {
    const ctx = this.ctx;
    ctx.fillStyle = '#2a1610';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    for (let x = 0; x < BASE_WIDTH; x += 80) {
      ctx.fillStyle = Math.floor(x / 80) % 2 === 0 ? '#301b13' : '#2b1610';
      ctx.fillRect(x, 34, 78, WALL_BOTTOM - 34);
      ctx.fillStyle = '#1c0d08';
      ctx.fillRect(x + 78, 34, 2, WALL_BOTTOM - 34);
    }
    ctx.fillStyle = '#150a06';
    ctx.fillRect(0, 0, BASE_WIDTH, 30);
    ctx.fillStyle = '#4a2a1c';
    ctx.fillRect(0, 30, BASE_WIDTH, 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 34, BASE_WIDTH, 10);
    ctx.fillStyle = '#150a06';
    ctx.fillRect(0, WALL_BOTTOM - 8, BASE_WIDTH, 8);
    ctx.fillStyle = '#5a3220';
    ctx.fillRect(0, WALL_BOTTOM - 10, BASE_WIDTH, 3);
    ctx.fillStyle = '#1b0d08';
    ctx.fillRect(0, WALL_BOTTOM, BASE_WIDTH, COUNTER_TOP - WALL_BOTTOM);
    for (let x = 20; x < BASE_WIDTH; x += 96) {
      ctx.fillStyle = '#24120c';
      ctx.fillRect(x, WALL_BOTTOM, 3, COUNTER_TOP - WALL_BOTTOM);
    }
  }

  drawShoji(x, y, w, h) {
    const ctx = this.ctx;
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
    ctx.fillStyle = '#7a4f2c';
    ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
    ctx.fillStyle = '#f1dcae';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f8ebc8';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = 'rgba(120, 70, 30, 0.08)';
    ctx.fillRect(x + 4, y + 4, w - 8, 18);
    ctx.fillRect(x + 4, y + h - 22, w - 8, 18);
    for (let col = 1; col < 3; col += 1) {
      ctx.fillStyle = '#2a160f';
      ctx.fillRect(x + (w / 3) * col - 4, y, 8, h);
      ctx.fillStyle = '#7a4f2c';
      ctx.fillRect(x + (w / 3) * col - 2, y, 4, h);
    }
    for (let row = 1; row < 4; row += 1) {
      ctx.fillStyle = '#2a160f';
      ctx.fillRect(x, y + (h / 4) * row - 4, w, 8);
      ctx.fillStyle = '#7a4f2c';
      ctx.fillRect(x, y + (h / 4) * row - 2, w, 4);
    }
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 14, y + h + 10, w + 28, 9);
    ctx.fillStyle = '#6b4526';
    ctx.fillRect(x - 10, y + h + 10, w + 20, 3);
  }

  drawPlaque(x, y, pal) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(x + 4, y + 6, 60, 104);
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 3, y - 3, 66, 106);
    ctx.fillStyle = '#c9a877';
    ctx.fillRect(x, y, 60, 100);
    ctx.fillStyle = '#f1dcae';
    ctx.fillRect(x + 3, y + 3, 54, 94);
    ctx.fillStyle = '#7a4a29';
    ctx.fillRect(x + 11, y + 16, 34, 5);
    ctx.fillRect(x + 11, y + 30, 24, 5);
    ctx.fillRect(x + 11, y + 44, 30, 5);
    ctx.fillRect(x + 11, y + 58, 20, 5);
    ctx.fillStyle = pal.noren;
    ctx.fillRect(x + 14, y + 74, 14, 14);
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x + 28, y - 10, 4, 8);
  }

  drawLantern(x, top, time, pal, phase = 0) {
    const ctx = this.ctx;
    const cx = x + Math.round(Math.sin(time * 1.3 + phase) * 2);
    const glow = ctx.createRadialGradient(cx, top + 30, 8, cx, top + 30, 86);
    glow.addColorStop(0, rgba(pal.glow, 0.24));
    glow.addColorStop(1, rgba(pal.glow, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 90, top - 60, 180, 180);
    ctx.fillStyle = '#120805';
    ctx.fillRect(cx - 2, 30, 4, top - 28);
    ctx.fillRect(cx - 22, top - 5, 44, 8);
    ctx.fillRect(cx - 22, top + 55, 44, 8);
    ctx.fillStyle = pal.lantern;
    ctx.fillRect(cx - 24, top, 48, 4);
    ctx.fillRect(cx - 28, top + 4, 56, 48);
    ctx.fillRect(cx - 24, top + 52, 48, 4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(cx - 15, top + 4, 3, 48);
    ctx.fillRect(cx + 12, top + 4, 3, 48);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    ctx.fillRect(cx - 26, top + 18, 52, 2);
    ctx.fillRect(cx - 26, top + 36, 52, 2);
    ctx.fillStyle = pal.glow;
    ctx.fillRect(cx - 9, top + 10, 18, 36);
    ctx.fillStyle = '#fff3d4';
    ctx.fillRect(cx - 4, top + 16, 8, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(cx - 23, top + 7, 4, 42);
  }

  drawNoren(pal, time) {
    const ctx = this.ctx;
    ctx.fillStyle = '#140a06';
    ctx.fillRect(462, 66, 356, 10);
    ctx.fillRect(452, 60, 12, 22);
    ctx.fillRect(816, 60, 12, 22);
    const panelW = 75;
    for (let i = 0; i < 4; i += 1) {
      const px = 486 + i * (panelW + 3);
      const ph = 86 + Math.round(Math.sin(time * 1.6 + i * 0.8) * 2);
      ctx.fillStyle = pal.noren;
      ctx.fillRect(px, 76, panelW, ph);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(px, 76, panelW, 4);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.fillRect(px + panelW - 9, 76, 9, ph);
      ctx.fillRect(px, 76 + ph - 10, panelW, 10);
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, 76, panelW, ph);
      ctx.clip();
      this.drawCrest(640, 118, 24, '#fff1d6', pal.noren);
      ctx.restore();
    }
  }

  drawCrest(cx, cy, radius, paperColor, inkColor) {
    const ctx = this.ctx;
    this.drawPixelCircle(cx, cy, radius, paperColor);
    const fish = '#c8322a';
    ctx.fillStyle = fish;
    this.drawPixelCircle(cx + 3, cy, 9, fish);
    ctx.fillRect(cx - 18, cy - 9, 5, 18);
    ctx.fillRect(cx - 13, cy - 6, 5, 12);
    ctx.fillRect(cx - 8, cy - 3, 5, 6);
    ctx.fillStyle = paperColor;
    ctx.fillRect(cx + 6, cy - 4, 3, 3);
    ctx.fillStyle = inkColor;
    ctx.fillRect(cx - 2, cy - 9, 2, 3);
  }

  drawShelf(x, side, pal, decor, time) {
    const ctx = this.ctx;
    const w = 172;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(x + 4, SHELF_Y + 12, w, 10);
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x, SHELF_Y, w, 10);
    ctx.fillStyle = '#6b4023';
    ctx.fillRect(x + 2, SHELF_Y, w - 4, 6);
    ctx.fillStyle = '#8f5c36';
    ctx.fillRect(x + 2, SHELF_Y, w - 4, 2);
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x + 14, SHELF_Y + 10, 10, 12);
    ctx.fillRect(x + w - 26, SHELF_Y + 10, 10, 12);
    if (side === 'left') {
      this.drawSpriteBottom('sake.png', x + 36, SHELF_Y, 34, 46);
      this.drawSpriteBottom('soy.png', x + 84, SHELF_Y, 38, 22);
      this.drawSpriteBottom('wasabi.png', x + 132, SHELF_Y, 42, 24);
      return;
    }
    this.drawSpriteBottom('sauce-bowl.png', x + 34, SHELF_Y, 38, 20);
    this.drawSpriteBottom('sticks.png', x + 80, SHELF_Y, 46, 36);
    if (decor === 'neko') this.drawNeko(x + 114, SHELF_Y - 44, time, pal);
    else if (decor === 'bonsai') this.drawBonsai(x + 112, SHELF_Y - 58, time);
    else this.drawDaruma(x + 126, SHELF_Y - 36, pal);
  }

  drawDaruma(x, y, pal) {
    const ctx = this.ctx;
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 2, y - 2, 32, 38);
    ctx.fillStyle = pal.lantern;
    ctx.fillRect(x + 2, y, 24, 34);
    ctx.fillRect(x, y + 4, 28, 26);
    ctx.fillStyle = '#f7ead0';
    ctx.fillRect(x + 6, y + 9, 16, 14);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(x + 8, y + 13, 4, 4);
    ctx.fillRect(x + 16, y + 13, 4, 4);
    ctx.fillStyle = '#1b0c07';
    ctx.fillRect(x + 10, y + 25, 8, 2);
  }

  drawNeko(x, y, time, pal) {
    const ctx = this.ctx;
    const wave = Math.round(Math.sin(time * 3) * 4);
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 2, y - 2, 48, 46);
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(x + 4, y + 20, 34, 22);
    ctx.fillRect(x, y + 8, 42, 20);
    ctx.fillRect(x + 4, y, 10, 12);
    ctx.fillRect(x + 28, y, 10, 12);
    ctx.fillStyle = pal.lantern;
    ctx.fillRect(x + 14, y + 12, 14, 4);
    ctx.fillRect(x + 18, y + 24, 6, 8);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(x + 8, y + 16, 4, 4);
    ctx.fillRect(x + 30, y + 16, 4, 4);
    ctx.fillRect(x + 42, y + 4 + wave, 6, 22);
  }

  drawBonsai(x, y, time) {
    const ctx = this.ctx;
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 2, y + 50, 52, 22);
    ctx.fillStyle = '#5c3520';
    ctx.fillRect(x, y + 52, 48, 18);
    ctx.fillStyle = '#3a2417';
    ctx.fillRect(x + 22, y + 32, 8, 20);
    ctx.fillStyle = '#2f6b3a';
    ctx.fillRect(x + 12, y + 2, 34, 20);
    ctx.fillRect(x + 4, y + 16, 48, 16);
    ctx.fillRect(x + 14, y + 28, 26, 10);
    ctx.fillStyle = '#4b8f54';
    ctx.fillRect(x + 18, y + 6, 16, 6);
    const sway = Math.round(Math.sin(time * 1.8) * 2);
    ctx.fillStyle = '#6fbf73';
    ctx.fillRect(x + 10 + sway, y + 12, 6, 6);
  }

  drawSakura(time, decor) {
    if (decor !== 'sakura') return;
    const ctx = this.ctx;
    for (let i = 0; i < 14; i += 1) {
      const x = ((i * 137 + time * 26) % (BASE_WIDTH + 80)) - 40;
      const y = ((i * 91 + time * 34) % 360) + 40;
      ctx.fillStyle = i % 2 ? '#ffc7da' : '#f29bb9';
      ctx.fillRect(Math.round(x), Math.round(y), 7, 5);
      ctx.fillRect(Math.round(x + 2), Math.round(y - 3), 4, 3);
    }
  }

  drawChef(time, variant = 'classic') {
    const ctx = this.ctx;
    const bob = Math.round(Math.sin(time * 2.6) * 1.5);
    const x = CHEF_X;
    const y = CHEF_Y + bob;
    this.drawSprite('chef.png', x, y, 80, 165);
    if (variant === 'headband') {
      ctx.fillStyle = '#d33a30';
      ctx.fillRect(x + 23, y + 31, 30, 7);
      ctx.fillStyle = '#f05a4a';
      ctx.fillRect(x + 23, y + 31, 30, 2);
      ctx.fillRect(x + 52, y + 33, 10, 5);
      ctx.fillRect(x + 56, y + 37, 8, 4);
    } else if (variant === 'navy') {
      ctx.fillStyle = '#16264d';
      ctx.fillRect(x + 24, y + 74, 32, 4);
      ctx.fillStyle = '#243a70';
      ctx.fillRect(x + 24, y + 78, 32, 42);
      ctx.fillStyle = '#34508f';
      ctx.fillRect(x + 24, y + 78, 4, 42);
      ctx.fillStyle = '#f7ead0';
      ctx.fillRect(x + 39, y + 90, 4, 28);
    }
  }

  drawCounter() {
    const ctx = this.ctx;
    ctx.fillStyle = '#b47a41';
    ctx.fillRect(0, COUNTER_TOP, BASE_WIDTH, COUNTER_FRONT - COUNTER_TOP);
    ctx.fillStyle = '#d59c5d';
    ctx.fillRect(0, COUNTER_TOP, BASE_WIDTH, 5);
    ctx.fillStyle = '#94623a';
    for (let x = 160; x < BASE_WIDTH; x += 160) ctx.fillRect(x, COUNTER_TOP + 5, 2, 39);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.fillRect(0, COUNTER_TOP + 38, BASE_WIDTH, 10);
    ctx.fillStyle = '#6b3f22';
    ctx.fillRect(0, 478, BASE_WIDTH, 8);
    ctx.fillStyle = '#8a5630';
    ctx.fillRect(0, 478, BASE_WIDTH, 2);
    ctx.fillStyle = '#45261a';
    ctx.fillRect(0, COUNTER_FRONT, BASE_WIDTH, COUNTER_BASE - COUNTER_FRONT);
    ctx.fillStyle = '#321a11';
    for (let x = 104; x < BASE_WIDTH; x += 104) ctx.fillRect(x, COUNTER_FRONT, 4, COUNTER_BASE - COUNTER_FRONT);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let x = 108; x < BASE_WIDTH; x += 104) ctx.fillRect(x, COUNTER_FRONT + 4, 2, COUNTER_BASE - COUNTER_FRONT - 10);
    const shade = ctx.createLinearGradient(0, COUNTER_FRONT, 0, COUNTER_FRONT + 22);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, COUNTER_FRONT, BASE_WIDTH, 22);
    ctx.fillStyle = '#24120c';
    ctx.fillRect(0, COUNTER_BASE - 8, BASE_WIDTH, 8);
    ctx.fillStyle = '#3a1e14';
    ctx.fillRect(0, COUNTER_BASE - 10, BASE_WIDTH, 2);
    this.drawFloor();
  }

  drawFloor() {
    const ctx = this.ctx;
    ctx.fillStyle = '#1d0f0a';
    ctx.fillRect(0, COUNTER_BASE, BASE_WIDTH, BASE_HEIGHT - COUNTER_BASE);
    const sheen = ctx.createLinearGradient(0, COUNTER_BASE, 0, COUNTER_BASE + 46);
    sheen.addColorStop(0, 'rgba(255, 170, 100, 0.07)');
    sheen.addColorStop(1, 'rgba(255, 170, 100, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, COUNTER_BASE, BASE_WIDTH, 46);
    const rows = [630, 656, 682, 706];
    for (let r = 0; r < rows.length; r += 1) {
      const y = rows[r];
      ctx.fillStyle = '#150a06';
      ctx.fillRect(0, y, BASE_WIDTH, 2);
      ctx.fillStyle = '#28160f';
      for (let x = (r % 2) * 110 + 60; x < BASE_WIDTH; x += 220) {
        ctx.fillRect(x, y, 2, r === rows.length - 1 ? BASE_HEIGHT - y : rows[r + 1] - y);
      }
    }
  }

  drawBoard() {
    const ctx = this.ctx;
    const { x, y, w, h } = BOARD;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(x + 6, y + h - 2, w - 12, 8);
    ctx.fillStyle = '#5d3a1f';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#e6c792';
    ctx.fillRect(x, y, w, h - 10);
    ctx.fillStyle = '#b98d55';
    ctx.fillRect(x, y + h - 12, w, 12);
    ctx.fillStyle = '#f5dfb4';
    ctx.fillRect(x + 4, y + 2, w - 8, 3);
    ctx.fillStyle = 'rgba(150, 105, 55, 0.3)';
    ctx.fillRect(x + 24, y + 10, 120, 2);
    ctx.fillRect(x + 200, y + 16, 150, 2);
    ctx.fillRect(x + 60, y + 22, 90, 2);
    ctx.fillRect(x + 280, y + 8, 70, 2);
  }

  drawSteamPot(time) {
    const ctx = this.ctx;
    const cx = 968;
    this.drawEllipse(cx, 452, 48, 9, 'rgba(0, 0, 0, 0.3)');
    ctx.fillStyle = '#1a1013';
    ctx.fillRect(cx - 46, 426, 10, 8);
    ctx.fillRect(cx + 36, 426, 10, 8);
    ctx.fillStyle = '#38333a';
    ctx.fillRect(cx - 38, 420, 76, 30);
    ctx.fillRect(cx - 34, 414, 68, 8);
    ctx.fillStyle = '#57505a';
    ctx.fillRect(cx - 34, 422, 5, 22);
    ctx.fillStyle = '#221d22';
    ctx.fillRect(cx - 38, 446, 76, 4);
    ctx.fillStyle = '#1a1013';
    ctx.fillRect(cx - 42, 410, 84, 8);
    ctx.fillStyle = '#6a6068';
    ctx.fillRect(cx - 40, 410, 80, 2);
    ctx.fillStyle = '#8a5630';
    ctx.fillRect(cx - 32, 402, 64, 8);
    ctx.fillStyle = '#b17843';
    ctx.fillRect(cx - 30, 402, 60, 2);
    ctx.fillStyle = '#1a0d08';
    ctx.fillRect(cx - 6, 396, 12, 7);
    for (let i = 0; i < 3; i += 1) {
      const t = (time * 0.45 + i * 0.33) % 1;
      const alpha = Math.max(0, 0.4 * (1 - t));
      const wx = cx - 20 + i * 16 + Math.round(Math.sin(time * 1.8 + i * 1.7) * 5);
      const wy = 390 - t * 46;
      ctx.fillStyle = `rgba(255, 244, 226, ${alpha.toFixed(3)})`;
      ctx.fillRect(wx, Math.round(wy), 7, 6);
      ctx.fillRect(wx + 3, Math.round(wy) - 5, 5, 5);
    }
  }

  drawPlate(x, y, w, h, style = 'wood') {
    const ctx = this.ctx;
    ctx.fillStyle = '#150a06';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    if (style === 'ceramic') {
      ctx.fillStyle = '#e7eef2';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#395d8f';
      ctx.fillRect(x + 8, y + 7, w - 16, 5);
      ctx.fillRect(x + 8, y + h - 12, w - 16, 5);
    } else if (style === 'lacquer') {
      ctx.fillStyle = '#8f1d1a';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#d84137';
      ctx.fillRect(x + 6, y + 5, w - 12, 5);
      ctx.fillStyle = '#2a0b0a';
      ctx.fillRect(x + 4, y + h - 10, w - 8, 7);
    } else {
      ctx.fillStyle = '#7d4d27';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#b17843';
      ctx.fillRect(x + 6, y + 5, w - 12, 5);
      ctx.fillStyle = '#4e2e16';
      ctx.fillRect(x + 4, y + h - 10, w - 8, 7);
    }
  }

  drawPrep(session, ui = {}) {
    const ctx = this.ctx;
    this.drawBoard();
    const order = session?.orders?.find((o) => o.id === session.activeOrderId) || null;
    if (!order) {
      const text = translateString('Pilih kartu pesanan untuk mulai memasak');
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#150a06';
      ctx.fillText(text, 641, 413);
      ctx.fillText(text, 639, 411);
      ctx.fillText(text, 640, 414);
      ctx.fillStyle = '#fff4dc';
      ctx.fillText(text, 640, 412);
      return;
    }
    const prep = session.prep;
    const recipe = RECIPE_BY_ID[order.recipeId];
    const rollName = order.recipeSprite || recipe?.sprite || 'roll-1.png';
    if (prep.stageIndex === 0) {
      this.drawRiceBowl(640, PREP_BASE_Y);
      return;
    }
    if (prep.stageIndex === 1) {
      this.drawNoriMat(640, PREP_BASE_Y, prep.addedIngredients);
      return;
    }
    const pieces = prep.stageIndex === 2 ? 1 : Math.min(prep.cutCount + 1, 4);
    const cut = prep.stageIndex >= 3;
    this.drawEllipse(640, PREP_BASE_Y, cut ? 132 : 50, 6, 'rgba(0, 0, 0, 0.18)');
    if (!cut) {
      this.drawSpriteBottom(rollName, 640, PREP_BASE_Y, 134, 100);
    } else {
      this.drawPieces(rollName, pieces, PREP_BASE_Y);
      if (prep.stageIndex === 3) this.drawCutStage(prep.cutCount, ui);
      if (prep.stageIndex === 4) this.drawSparkles();
    }
    if (ui.rolling && prep.stageIndex === 2) {
      ctx.fillStyle = 'rgba(255, 243, 208, 0.7)';
      ctx.fillRect(575, 372, 7, 58);
      ctx.fillRect(640, 362, 7, 68);
      ctx.fillRect(703, 372, 7, 58);
    }
  }

  drawRiceBowl(cx, baseY) {
    const ctx = this.ctx;
    this.drawEllipse(cx, baseY - 1, 86, 8, 'rgba(0, 0, 0, 0.2)');
    const rows = [
      [136, 8],
      [124, 8],
      [104, 8],
      [80, 8],
      [52, 8],
    ];
    let y = baseY - 40;
    rows.forEach(([w, h], index) => {
      ctx.fillStyle = index === 0 ? '#e4d8bf' : '#f7f0df';
      ctx.fillRect(cx - w / 2, y, w, h);
      y -= h;
    });
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(cx - 18, baseY - 78, 36, 5);
    ctx.fillStyle = '#d0c3a8';
    const grains = [
      [-44, -54], [-16, -64], [20, -58], [42, -46], [-28, -44], [8, -40], [32, -36],
    ];
    for (const [gx, gy] of grains) ctx.fillRect(cx + gx, baseY + gy, 5, 5);
    ctx.fillStyle = '#5d3a1f';
    ctx.fillRect(cx - 82, baseY - 32, 164, 32);
    ctx.fillStyle = '#8a5630';
    ctx.fillRect(cx - 78, baseY - 28, 156, 22);
    ctx.fillStyle = '#b17843';
    ctx.fillRect(cx - 74, baseY - 26, 148, 4);
    ctx.fillStyle = '#6b3f22';
    for (let i = -64; i <= 64; i += 16) ctx.fillRect(cx + i, baseY - 22, 2, 16);
    ctx.fillStyle = '#4e2e16';
    ctx.fillRect(cx - 82, baseY - 32, 164, 8);
    ctx.fillStyle = '#a56b3b';
    ctx.fillRect(cx - 80, baseY - 32, 160, 2);
  }

  drawNoriMat(cx, baseY, ingredientIds) {
    const ctx = this.ctx;
    this.drawEllipse(cx, baseY - 1, 108, 7, 'rgba(0, 0, 0, 0.2)');
    const matY = baseY - 62;
    ctx.fillStyle = '#5d3a1f';
    ctx.fillRect(cx - 106, matY - 2, 212, 66);
    for (let row = 0; row < 10; row += 1) {
      ctx.fillStyle = row % 2 === 0 ? '#d8ab66' : '#c39450';
      ctx.fillRect(cx - 104, matY + row * 6, 208, 6);
      ctx.fillStyle = '#8a6234';
      ctx.fillRect(cx - 104, matY + row * 6 + 5, 208, 1);
    }
    ctx.fillStyle = '#6b3f22';
    for (const sx of [-82, -50, 50, 82]) ctx.fillRect(cx + sx, matY, 3, 62);
    ctx.fillStyle = '#b98d55';
    ctx.fillRect(cx - 104, matY, 14, 62);
    ctx.fillStyle = '#e6c792';
    ctx.fillRect(cx - 102, matY, 4, 62);
    ctx.fillStyle = '#143322';
    ctx.fillRect(cx - 72, matY + 3, 144, 55);
    ctx.fillStyle = '#1b3d2a';
    ctx.fillRect(cx - 68, matY + 7, 136, 47);
    ctx.fillStyle = '#24503a';
    ctx.fillRect(cx - 68, matY + 7, 136, 4);
    ctx.fillRect(cx - 60, matY + 20, 60, 2);
    ctx.fillRect(cx + 6, matY + 36, 52, 2);
    let index = 0;
    for (const id of ingredientIds) {
      const info = INGREDIENT_BY_ID[id];
      if (!info) continue;
      const col = index % 4;
      const row = Math.floor(index / 4);
      const px = cx - 62 + col * 31;
      const py = matY + 12 + row * 21;
      ctx.fillStyle = '#0c1f15';
      ctx.fillRect(px - 2, py - 2, 29, 21);
      ctx.fillStyle = info.color;
      ctx.fillRect(px, py, 25, 17);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.fillRect(px + 2, py + 2, 10, 4);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(px, py + 12, 25, 5);
      index += 1;
    }
  }

  drawPieces(rollName, count, baseY) {
    const start = 640 - ((count - 1) * CUT_SPACING) / 2;
    for (let i = 0; i < count; i += 1) {
      this.drawSpriteBottom(rollName, start + i * CUT_SPACING, baseY, PIECE_W, PIECE_H + 4);
    }
  }

  drawCutStage(cutCount, ui = {}) {
    const ctx = this.ctx;
    const time = ui.time ?? 0;
    const target = cutTargetBounds(cutCount);
    const tolX = Math.max(6, Number(ui.cutTolX) || 10);
    const tolY = Math.max(6, Number(ui.cutTolY) || 12);
    const pulse = 0.55 + Math.sin(time * 6) * 0.25;
    this.drawCutGuide(target, tolX, tolY, pulse);
    this.drawTargetBrackets(target, pulse);
    ctx.fillStyle = '#1b0d08';
    for (let y = target.top - 14; y < target.bottom + 12; y += 12) ctx.fillRect(target.cx - 2, y - 1, 4, 8);
    ctx.fillStyle = `rgba(255, 210, 63, ${pulse.toFixed(3)})`;
    for (let y = target.top - 14; y < target.bottom + 12; y += 12) ctx.fillRect(target.cx - 1, y, 2, 6);
    if (ui.cutDrag && ui.cutDrag.trail && ui.cutDrag.trail.length > 1) this.drawCutTrail(ui.cutDrag.trail);
    const pos = ui.cutPos || {
      x: target.cx + 18,
      y: target.top + 8 + Math.round(Math.sin(time * 3) * 3),
    };
    const angle = ui.cutDrag ? -Math.PI / 2 + 0.08 : -Math.PI / 2 + 0.4;
    this.drawKnifeSprite(pos.x, pos.y, angle);
  }

  drawCutGuide(bounds, tolX, tolY, pulse) {
    const ctx = this.ctx;
    const { cx, top, bottom } = bounds;
    const midY = Math.round((top + bottom) / 2);
    const h = bottom - top;
    ctx.fillStyle = 'rgba(255, 210, 63, 0.08)';
    ctx.fillRect(cx - tolX, top, tolX * 2, h);
    ctx.fillStyle = `rgba(255, 210, 63, ${(0.3 + pulse * 0.2).toFixed(3)})`;
    ctx.fillRect(cx - tolX, top, 1, h);
    ctx.fillRect(cx + tolX, top, 1, h);
    ctx.fillStyle = 'rgba(27, 13, 8, 0.55)';
    ctx.fillRect(cx - tolX - 1, midY - 1, tolX * 2 + 2, 2);
    ctx.fillRect(cx - 1, midY - tolY - 1, 2, tolY * 2 + 2);
    ctx.fillStyle = `rgba(255, 210, 63, ${(0.6 + pulse * 0.3).toFixed(3)})`;
    ctx.fillRect(cx - tolX, midY, tolX * 2 + 1, 1);
    ctx.fillRect(cx, midY - tolY, 1, tolY * 2 + 1);
    ctx.fillStyle = 'rgba(255, 210, 63, 0.2)';
    ctx.fillRect(cx - tolX, midY - tolY, tolX * 2 + 1, tolY * 2 + 1);
    ctx.fillStyle = '#1b0d08';
    ctx.fillRect(cx - 3, midY - 3, 7, 7);
    ctx.fillStyle = `rgba(255, 210, 63, ${pulse.toFixed(3)})`;
    ctx.fillRect(cx - 2, midY - 2, 5, 5);
    ctx.fillStyle = '#1b0d08';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(cx - 6 + i, top - 28 + i * 2, 12 - i * 2, 4);
    ctx.fillStyle = `rgba(255, 210, 63, ${pulse.toFixed(3)})`;
    for (let i = 0; i < 4; i += 1) ctx.fillRect(cx - 4 + i, top - 27 + i * 2, 8 - i * 2, 2);
  }

  drawTargetBrackets(bounds, pulse) {
    const ctx = this.ctx;
    const { cx, top, bottom, halfW } = bounds;
    const len = 12;
    const thick = 4;
    const x1 = cx - halfW - 6;
    const x2 = cx + halfW + 6;
    const y1 = top - 8;
    const y2 = bottom + 6;
    ctx.fillStyle = 'rgba(27, 13, 8, 0.85)';
    const bars = [
      [x1 - 1, y1 - 1, len + 2, thick + 2], [x1 - 1, y1 - 1, thick + 2, len + 2],
      [x2 - len - 1, y1 - 1, len + 2, thick + 2], [x2 - thick - 1, y1 - 1, thick + 2, len + 2],
      [x1 - 1, y2 - thick - 1, len + 2, thick + 2], [x1 - 1, y2 - len - 1, thick + 2, len + 2],
      [x2 - len - 1, y2 - thick - 1, len + 2, thick + 2], [x2 - len - 1, y2 - len - 1, thick + 2, len + 2],
    ];
    for (const [bx, by, bw, bh] of bars) ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = `rgba(255, 210, 63, ${pulse.toFixed(3)})`;
    const inner = [
      [x1, y1, len, thick], [x1, y1, thick, len],
      [x2 - len, y1, len, thick], [x2 - thick, y1, thick, len],
      [x1, y2 - thick, len, thick], [x1, y2 - len, thick, len],
      [x2 - len, y2 - thick, len, thick], [x2 - thick, y2 - len, thick, len],
    ];
    for (const [bx, by, bw, bh] of inner) ctx.fillRect(bx, by, bw, bh);
  }

  drawCutTrail(trail) {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i += 1) ctx.lineTo(trail[i].x, trail[i].y);
    ctx.strokeStyle = 'rgba(27, 13, 8, 0.5)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 248, 234, 0.92)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  drawSparkles() {
    const ctx = this.ctx;
    ctx.fillStyle = '#ffd86b';
    ctx.fillRect(520, 368, 9, 9);
    ctx.fillRect(530, 358, 5, 5);
    ctx.fillRect(748, 372, 9, 9);
    ctx.fillRect(740, 360, 5, 5);
    ctx.fillRect(640, 344, 7, 7);
  }

  drawKnifeSprite(x, y, angle = -Math.PI / 2 + 0.4) {
    const ctx = this.ctx;
    const img = this.image('knife.png');
    const w = 56;
    const h = 21;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    if (img) {
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#1b0d08';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#8a5630';
      ctx.fillRect(w * 0.2, -h / 2 + 3, w * 0.3, h - 6);
      ctx.fillStyle = '#dfe8ee';
      ctx.fillRect(-w / 2 + 2, -h / 2 + 4, w * 0.6, h - 8);
    }
    ctx.restore();
  }

  drawCustomers(session, time) {
    if (!session) return;
    session.orders.forEach((order, index) => {
      const seat = CUSTOMER_SEATS[index % CUSTOMER_SEATS.length];
      const enter = order.age < 0.45 ? 1 - order.age / 0.45 : 0;
      const dir = seat.cx < 640 ? -1 : 1;
      const slide = dir * enter * 120;
      const active = session.activeOrderId === order.id;
      const bob = Math.round(Math.sin(time * 2.4 + index * 1.3) * (active ? 2.5 : 1));
      const cx = seat.cx + slide;
      const top = seat.bottom - CUSTOMER_H + bob;
      this.drawEllipse(cx, seat.bottom - 3, 42, 9, 'rgba(0, 0, 0, 0.38)');
      if (active) this.drawEllipse(cx, seat.bottom - 4, 58, 13, 'rgba(255, 210, 63, 0.24)');
      this.drawSprite(order.customerSprite, cx - CUSTOMER_W / 2, top, CUSTOMER_W, CUSTOMER_H);
      this.drawOrderBubble(order, cx, seat.bottom - CUSTOMER_H, active, time);
    });
  }

  drawOrderBubble(order, cx, customerTop, active, time) {
    const ctx = this.ctx;
    const bx = Math.round(cx - BUBBLE_W / 2);
    const by = Math.round(customerTop - 88);
    if (active) {
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(bx - 6, by - 6, BUBBLE_W + 12, BUBBLE_H + 12);
    }
    ctx.fillStyle = '#1b0c07';
    ctx.fillRect(bx, by, BUBBLE_W, BUBBLE_H);
    ctx.fillStyle = '#fff6e2';
    ctx.fillRect(bx + 4, by + 4, BUBBLE_W - 8, BUBBLE_H - 8);
    ctx.fillStyle = '#1b0c07';
    ctx.fillRect(bx + BUBBLE_W / 2 - 9, by + BUBBLE_H - 2, 18, 7);
    ctx.fillRect(bx + BUBBLE_W / 2 - 5, by + BUBBLE_H + 5, 10, 5);
    ctx.fillStyle = '#fff6e2';
    ctx.fillRect(bx + BUBBLE_W / 2 - 5, by + BUBBLE_H - 4, 10, 7);
    const recipe = RECIPE_BY_ID[order.recipeId];
    if (recipe) this.drawSpriteFit(recipe.sprite, cx, by + BUBBLE_H / 2, 52, 44);
    this.drawPatienceBar(order, bx, by - 18);
    if (active) {
      const bounce = Math.round(Math.abs(Math.sin(time * 5)) * 3);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(cx - 8, by - 44 - bounce, 16, 5);
      ctx.fillRect(cx - 5, by - 39 - bounce, 10, 5);
      ctx.fillRect(cx - 2, by - 34 - bounce, 4, 4);
    }
  }

  drawPatienceBar(order, bx, barY) {
    const ctx = this.ctx;
    const finite = Number.isFinite(order.patienceMax) && order.patienceMax > 0;
    const ratio = finite ? Math.max(0, Math.min(1, order.patienceLeft / order.patienceMax)) : 1;
    ctx.fillStyle = '#1b0c07';
    ctx.fillRect(bx - 2, barY, BUBBLE_W + 4, 12);
    ctx.fillStyle = '#3b2316';
    ctx.fillRect(bx + 2, barY + 3, BUBBLE_W - 4, 6);
    if (finite) {
      ctx.fillStyle = ratio > 0.5 ? '#48c774' : ratio > 0.25 ? '#ffd23f' : '#ff5a4f';
      ctx.fillRect(bx + 2, barY + 3, Math.round((BUBBLE_W - 4) * ratio), 6);
    } else {
      ctx.fillStyle = '#9fe3b5';
      ctx.fillRect(bx + 2, barY + 3, BUBBLE_W - 4, 6);
    }
  }

  drawMenu(time, ui = {}) {
    const decor = ui.decor || 'classic';
    const plate = ui.plate || 'wood';
    this.drawBackground(time, decor, ui.variant || 'classic');
    this.drawPlate(70, 434, 300, 42, plate);
    for (let i = 0; i < 4; i += 1) {
      this.drawSpriteBottom(`nigiri-${(i % 4) + 1}.png`, 118 + i * 66, 440, 60, 38);
    }
    this.drawSpriteBottom('tray-2.png', 1040, 430, 190, 44);
  }

  drawGame(ui = {}) {
    const session = ui.session;
    const time = ui.time ?? 0;
    this.drawBackground(time, ui.decor || 'classic', ui.variant || 'classic');
    this.drawPrep(session, ui);
    this.drawCustomers(session, time);
  }
}
