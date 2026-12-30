import { PIT_COUNT } from './data.mjs';
import { translateString } from '../../i18n.mjs';

export const BASE_WIDTH = 1280;
export const BASE_HEIGHT = 720;

export const BOARD = { x: 150, y: 50, w: 980, h: 620 };
export const PIT_RADIUS = 40;

const PIT_AREA_X = BOARD.x + 150;
const PIT_AREA_W = BOARD.w - 300;
const COL_W = PIT_AREA_W / 7;
const TOP_ROW_Y = BOARD.y + 150;
const BOTTOM_ROW_Y = BOARD.y + BOARD.h - 150;
const STORE_W = 112;
const STORE_H = 460;
const STORE_Y = BOARD.y + BOARD.h / 2;
const LEFT_STORE_X = BOARD.x + 78;
const RIGHT_STORE_X = BOARD.x + BOARD.w - 78;
const STORE_PILE_CAP = 30;

export function getPitCenter(pit) {
  const player = pit < 7 ? 0 : 1;
  const col = player === 0 ? pit : 13 - pit;
  const x = PIT_AREA_X + COL_W * (col + 0.5);
  const y = player === 0 ? BOTTOM_ROW_Y : TOP_ROW_Y;
  return { x, y };
}

export function getStoreCenter(player) {
  return {
    x: player === 0 ? RIGHT_STORE_X : LEFT_STORE_X,
    y: STORE_Y,
    w: STORE_W,
    h: STORE_H,
  };
}

export function getRingCenter(ring) {
  if (ring === 7) return { ...getStoreCenter(0), kind: 'store', store: 0 };
  if (ring === 15) return { ...getStoreCenter(1), kind: 'store', store: 1 };
  const pit = ring <= 6 ? ring : ring - 1;
  return { ...getPitCenter(pit), kind: 'pit', pit };
}

export function getPitAtPoint(x, y) {
  for (let pit = 0; pit < PIT_COUNT; pit += 1) {
    const c = getPitCenter(pit);
    const dx = x - c.x;
    const dy = y - c.y;
    if (dx * dx + dy * dy <= (PIT_RADIUS + 8) * (PIT_RADIUS + 8)) return pit;
  }
  return -1;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function ellipsePath(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawSeed(ctx, x, y, r, color, palette, angle = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = palette.seedShadow;
  ellipsePath(ctx, x + r * 0.26, y + r * 0.34, r * 1.02, r * 0.88, angle);
  ctx.fill();
  ctx.fillStyle = color;
  ellipsePath(ctx, x, y, r, r * 0.86, angle);
  ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.18);
  ctx.strokeStyle = palette.seedOutline;
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.82;
  ctx.fillStyle = palette.seedShine;
  ellipsePath(ctx, x - r * 0.3, y - r * 0.32, r * 0.32, r * 0.2, angle - 0.55);
  ctx.fill();
  ctx.restore();
}

const PIT_RINGS = [
  { radius: 0, capacity: 1, seedR: 7.4 },
  { radius: 13.5, capacity: 6, seedR: 6.2 },
  { radius: 24, capacity: 12, seedR: 5.1 },
  { radius: 32, capacity: 22, seedR: 4.2 },
  { radius: 36.5, capacity: 28, seedR: 3.3 },
];

function drawPitSeeds(ctx, cx, cy, count, pit, palette) {
  if (count <= 0) return;
  let remaining = count;
  let seedIndex = 0;
  const colors = palette.seedColors;
  const baseAngle = hash(pit + 3) * Math.PI * 2;
  for (let ringIndex = 0; ringIndex < PIT_RINGS.length && remaining > 0; ringIndex += 1) {
    const ring = PIT_RINGS[ringIndex];
    const take = Math.min(remaining, ring.capacity);
    for (let i = 0; i < take; i += 1) {
      let x = cx;
      let y = cy;
      if (ring.radius > 0) {
        const angle = baseAngle + (i / ring.capacity) * Math.PI * 2 + ringIndex * 0.4;
        const jitter = 0.88 + hash(seedIndex + pit * 17) * 0.2;
        x = cx + Math.cos(angle) * ring.radius * jitter;
        y = cy + Math.sin(angle) * ring.radius * jitter;
      }
      const color = colors[(seedIndex + pit) % colors.length];
      const rot = hash(seedIndex * 3.1 + pit) * Math.PI;
      drawSeed(ctx, x, y, ring.seedR, color, palette, rot, 1);
      seedIndex += 1;
    }
    remaining -= take;
  }
}

function drawStoreSeeds(ctx, cx, cy, count, player, palette) {
  const shown = Math.min(count, STORE_PILE_CAP);
  const baseY = cy + STORE_H / 2 - 36;
  const cols = 5;
  const spacingX = 13;
  const spacingY = 10.5;
  for (let i = 0; i < shown; i += 1) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const offset = row % 2 === 0 ? 0 : spacingX / 2;
    const x = cx - ((cols - 1) * spacingX) / 2 + col * spacingX + offset;
    const y = baseY - row * spacingY;
    const color = palette.seedColors[(i + player * 2) % palette.seedColors.length];
    drawSeed(ctx, x, y, 4.8, color, palette, hash(i + player * 9) * Math.PI, 1);
  }
}

function drawBackground(ctx, palette, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, BASE_HEIGHT);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

  const glow = ctx.createRadialGradient(640, 250, 40, 640, 360, 760);
  glow.addColorStop(0, palette.bgGlow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = palette.bgPattern;
  ctx.lineWidth = 2;
  const drift = (time * 6) % 64;
  for (let i = -8; i < 26; i += 1) {
    const x = i * 64 + drift;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 220, BASE_HEIGHT);
    ctx.stroke();
  }
  ctx.fillStyle = palette.bgPattern;
  for (let row = 0; row < 9; row += 1) {
    for (let col = 0; col < 17; col += 1) {
      const x = col * 80 + (row % 2 === 0 ? 0 : 40);
      const y = row * 82 + 18;
      const pulse = 1 + Math.sin(time * 1.2 + row * 0.6 + col * 0.4) * 0.25;
      ctx.beginPath();
      ctx.arc(x, y, 2.4 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  const vignette = ctx.createRadialGradient(640, 360, 320, 640, 360, 820);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, palette.shadow);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
}

function drawBoard(ctx, palette, time) {
  const { x, y, w, h } = BOARD;
  ctx.save();
  ctx.fillStyle = palette.shadow;
  roundRectPath(ctx, x + 6, y + 14, w, h, 42);
  ctx.fill();

  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, palette.boardTop);
  body.addColorStop(0.55, palette.boardMid);
  body.addColorStop(1, palette.boardBottom);
  ctx.fillStyle = body;
  roundRectPath(ctx, x, y, w, h, 40);
  ctx.fill();

  ctx.lineWidth = 8;
  ctx.strokeStyle = palette.boardEdge;
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.boardRim;
  ctx.globalAlpha = 0.75;
  roundRectPath(ctx, x + 12, y + 12, w - 24, h - 24, 30);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.save();
  roundRectPath(ctx, x + 10, y + 10, w - 20, h - 20, 32);
  ctx.clip();
  for (let i = 0; i < 26; i += 1) {
    const yy = y + 24 + i * 23 + Math.sin(i * 1.7) * 5;
    ctx.strokeStyle = i % 2 === 0 ? palette.grain : palette.grainLight;
    ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 16, yy);
    ctx.bezierCurveTo(x + w * 0.3, yy - 12 + Math.sin(i + time * 0.1) * 3, x + w * 0.7, yy + 14, x + w - 16, yy - 4);
    ctx.stroke();
  }
  ctx.restore();

  const corners = [
    [x + 34, y + 34],
    [x + w - 34, y + 34],
    [x + 34, y + h - 34],
    [x + w - 34, y + h - 34],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = palette.boardRim;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.boardEdge;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawPitBase(ctx, cx, cy, palette, activeRow, includeShell = true) {
  ctx.save();
  if (includeShell) {
    ctx.fillStyle = palette.shadow;
    ellipsePath(ctx, cx + 2, cy + 5, PIT_RADIUS + 6, PIT_RADIUS + 5);
    ctx.fill();

    ctx.fillStyle = palette.pitOuter;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 5, PIT_RADIUS + 5);
    ctx.fill();

    ctx.lineWidth = 3;
    ctx.strokeStyle = palette.pitRim;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 3, PIT_RADIUS + 3);
    ctx.stroke();

    const inner = ctx.createRadialGradient(cx - 10, cy - 12, 6, cx, cy, PIT_RADIUS);
    inner.addColorStop(0, palette.pitInner);
    inner.addColorStop(1, palette.pitOuter);
    ctx.fillStyle = inner;
    ellipsePath(ctx, cx, cy, PIT_RADIUS - 3, PIT_RADIUS - 3);
    ctx.fill();
  }

  if (activeRow) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = palette.highlightSoft;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 9, PIT_RADIUS + 9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPitHighlights(ctx, cx, cy, scene, pit, palette, time) {
  const pulse = 0.5 + Math.sin(time * 4.2) * 0.5;
  if (scene.legalPits?.includes(pit) && scene.interactive) {
    ctx.save();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = palette.highlight;
    ctx.globalAlpha = 0.45 + pulse * 0.25;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 8, PIT_RADIUS + 8);
    ctx.stroke();
    ctx.restore();
  }
  if (scene.hoverPit === pit && scene.interactive) {
    ctx.save();
    ctx.fillStyle = palette.legal;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 2, PIT_RADIUS + 2);
    ctx.fill();
    ctx.restore();
  }
  if (scene.hintPit === pit) {
    ctx.save();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = palette.highlight;
    ctx.globalAlpha = 0.65 + pulse * 0.35;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 11 + pulse * 2, PIT_RADIUS + 11 + pulse * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (scene.targetPit === pit) {
    ctx.save();
    ctx.lineWidth = 5;
    ctx.strokeStyle = palette.capture;
    ctx.globalAlpha = 0.6 + pulse * 0.4;
    ellipsePath(ctx, cx, cy, PIT_RADIUS + 12 + pulse * 3, PIT_RADIUS + 12 + pulse * 3);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPits(ctx, state, scene, palette, time, cached = false) {
  for (let pit = 0; pit < PIT_COUNT; pit += 1) {
    const { x, y } = getPitCenter(pit);
    const activeRow = scene.interactive && state.turn === (pit < 7 ? 0 : 1);
    drawPitBase(ctx, x, y, palette, activeRow, !cached);
    drawPitHighlights(ctx, x, y, scene, pit, palette, time);
    drawPitSeeds(ctx, x, y, state.pits[pit], pit, palette);
    const count = state.pits[pit];
    ctx.save();
    const badgeW = count >= 10 ? 38 : 30;
    const badgeY = y + PIT_RADIUS + 18;
    ctx.fillStyle = palette.badgeBg;
    roundRectPath(ctx, x - badgeW / 2, badgeY - 11, badgeW, 22, 11);
    ctx.fill();
    ctx.fillStyle = palette.badgeText;
    ctx.font = '700 14px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), x, badgeY + 0.5);
    ctx.restore();
  }
}

function drawStoreShell(ctx, player, palette) {
  const s = getStoreCenter(player);
  const x = s.x - STORE_W / 2;
  const y = s.y - STORE_H / 2;
  ctx.save();
  ctx.fillStyle = palette.shadow;
  roundRectPath(ctx, x + 3, y + 7, STORE_W, STORE_H, 46);
  ctx.fill();

  ctx.fillStyle = palette.storeOuter;
  roundRectPath(ctx, x, y, STORE_W, STORE_H, 46);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = palette.storeRim;
  ctx.stroke();

  const inner = ctx.createLinearGradient(x, y, x, y + STORE_H);
  inner.addColorStop(0, palette.storeInner);
  inner.addColorStop(1, palette.storeOuter);
  ctx.fillStyle = inner;
  roundRectPath(ctx, x + 9, y + 10, STORE_W - 18, STORE_H - 20, 38);
  ctx.fill();
  ctx.restore();
}

function drawStores(ctx, state, scene, palette, time, cached = false) {
  for (let player = 0; player < 2; player += 1) {
    const s = getStoreCenter(player);
    const x = s.x - STORE_W / 2;
    const y = s.y - STORE_H / 2;
    if (!cached) drawStoreShell(ctx, player, palette);
    ctx.save();

    const active = scene.interactive && state.turn === player;
    if (active) {
      const pulse = 0.5 + Math.sin(time * 3.4) * 0.5;
      ctx.lineWidth = 3;
      ctx.strokeStyle = palette.highlight;
      ctx.globalAlpha = 0.45 + pulse * 0.35;
      roundRectPath(ctx, x - 5, y - 5, STORE_W + 10, STORE_H + 10, 50);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = palette.badgeText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.globalAlpha = 0.72;
    ctx.fillText(translateString(player === 0 ? 'LUMBUNG 1' : 'LUMBUNG 2'), s.x, y + 44);
    ctx.globalAlpha = 1;
    ctx.font = '800 40px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = palette.highlight;
    ctx.fillText(String(state.stores[player]), s.x, y + 96);

    drawStoreSeeds(ctx, s.x, s.y, state.stores[player], player, palette);
    ctx.restore();
  }
}

function drawFlyingSeed(ctx, frame, palette) {
  if (!frame || frame.kind !== 'drop') return;
  const t = easeInOut(Math.max(0, Math.min(1, frame.progress)));
  const from = getRingCenter(frame.fromRing);
  const to = getRingCenter(frame.toRing);
  const midX = (from.x + to.x) / 2;
  const midY = Math.min(from.y, to.y) - 70;
  const x = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * midX + t * t * to.x;
  const y = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * midY + t * t * to.y;
  const color = palette.seedColors[(frame.dropIndex ?? 0) % palette.seedColors.length];
  drawSeed(ctx, x, y, 8, color, palette, t * 5, 1);
}

function drawCaptureFx(ctx, frame, palette, time) {
  if (!frame || frame.kind !== 'capture') return;
  const t = easeInOut(Math.max(0, Math.min(1, frame.progress)));
  const own = getPitCenter(frame.pit);
  const opp = getPitCenter(frame.opposite);
  const store = getStoreCenter(frame.player);
  const pulse = 0.5 + Math.sin(time * 12) * 0.5;
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = palette.capture;
  ctx.globalAlpha = 0.55 + pulse * 0.35;
  ellipsePath(ctx, own.x, own.y, PIT_RADIUS + 12, PIT_RADIUS + 12);
  ctx.stroke();
  ellipsePath(ctx, opp.x, opp.y, PIT_RADIUS + 12, PIT_RADIUS + 12);
  ctx.stroke();
  ctx.restore();
  const colors = palette.seedColors;
  const total = Math.min(6, Math.max(2, Math.ceil((frame.total || 4) / 2)));
  for (let i = 0; i < total; i += 1) {
    const fromOwn = i % 2 === 0;
    const src = fromOwn ? own : opp;
    const spread = (i - (total - 1) / 2) * 18;
    const x = lerp(src.x + spread * 0.4, store.x, t);
    const y = lerp(src.y, store.y + 60 - i * 10, t) - Math.sin(t * Math.PI) * 40;
    drawSeed(ctx, x, y, 7, colors[i % colors.length], palette, t * 6 + i, 1);
  }
}

function drawSweepFx(ctx, frame, palette) {
  if (!frame || frame.kind !== 'sweep') return;
  const t = easeInOut(Math.max(0, Math.min(1, frame.progress)));
  const before = frame.before;
  if (!before) return;
  let seedCounter = 0;
  for (let pit = 0; pit < PIT_COUNT; pit += 1) {
    const count = before.pits[pit];
    if (count <= 0) continue;
    const owner = pit < 7 ? 0 : 1;
    const from = getPitCenter(pit);
    const store = getStoreCenter(owner);
    const shown = Math.min(4, count);
    for (let i = 0; i < shown; i += 1) {
      const delay = (i / shown) * 0.25;
      const local = Math.max(0, Math.min(1, (t - delay) / (1 - delay)));
      const x = lerp(from.x, store.x, local);
      const y = lerp(from.y, store.y + 40, local) - Math.sin(local * Math.PI) * 60;
      const color = palette.seedColors[seedCounter % palette.seedColors.length];
      drawSeed(ctx, x, y, 7, color, palette, local * 5 + i, local > 0 ? 1 : 0);
      seedCounter += 1;
    }
  }
}

function drawMovePreview(ctx, preview, palette, time) {
  if (!preview || preview.landingRing < 0) return;
  const from = getPitCenter(preview.pit);
  const to = getRingCenter(preview.landingRing);
  const isExtra = preview.extraTurn;
  const isCapture = preview.capturedSeeds > 0;
  const accent = isExtra ? palette.highlight : isCapture ? palette.capture : palette.badgeText;
  const pulse = 0.5 + Math.sin(time * 6.5) * 0.5;

  ctx.save();
  // Smooth dashed trajectory arc from selected pit to final landing spot
  const midX = (from.x + to.x) / 2;
  const midY = Math.min(from.y, to.y) - (Math.abs(from.x - to.x) > 220 ? 96 : 62);
  ctx.lineWidth = 3.2;
  ctx.setLineDash([8, 7]);
  ctx.lineDashOffset = -time * 28;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Highlight opposite pit when a capture happens
  if (isCapture && preview.captureOpposite >= 0) {
    const opp = getPitCenter(preview.captureOpposite);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = palette.capture;
    ctx.globalAlpha = 0.55 + pulse * 0.35;
    ellipsePath(ctx, opp.x, opp.y, PIT_RADIUS + 7, PIT_RADIUS + 7);
    ctx.stroke();
  }

  // Pulsing halo on landing pit or store
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.62 + pulse * 0.32;
  if (preview.landingKind === 'store') {
    roundRectPath(ctx, to.x - STORE_W / 2 - 4, to.y - STORE_H / 2 - 4, STORE_W + 8, STORE_H + 8, 50);
  } else {
    ellipsePath(ctx, to.x, to.y, PIT_RADIUS + 8 + pulse * 2, PIT_RADIUS + 8 + pulse * 2);
  }
  ctx.stroke();

  // Compact floating callout tag at midpoint
  const tagText = isExtra
    ? translateString('EKSTRA')
    : isCapture
      ? `+${preview.capturedSeeds + 1} ${translateString('BIJI')}`
      : preview.storeGain > 0
        ? `+${preview.storeGain}`
        : '';
  if (tagText) {
    const tx = (from.x + 2 * midX + to.x) / 4;
    const ty = Math.max(44, (from.y + 2 * midY + to.y) / 4 - 16);
    ctx.font = '800 13px "JetBrains Mono", ui-monospace, monospace';
    const tw = Math.max(66, ctx.measureText(tagText).width + 20);
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = palette.badgeBg;
    roundRectPath(ctx, tx - tw / 2, ty - 13, tw, 26, 13);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, tx, ty + 0.5);
  }
  ctx.restore();
}

function drawBanner(ctx, banner, palette, time) {
  if (!banner) return;
  const age = time - banner.startedAt;
  const duration = banner.duration ?? 1.4;
  if (age < 0 || age > duration) return;
  const fadeIn = Math.min(1, age / 0.16);
  const fadeOut = Math.min(1, (duration - age) / 0.24);
  const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
  const scale = 0.9 + Math.min(1, age / 0.2) * 0.1;
  const cx = 640;
  const cy = 360;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const w = banner.sub ? 420 : 340;
  const h = banner.sub ? 96 : 72;
  ctx.fillStyle = palette.badgeBg;
  roundRectPath(ctx, -w / 2, -h / 2, w, h, 24);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = banner.kind === 'extra' ? palette.highlight : banner.kind === 'capture' ? palette.capture : palette.boardRim;
  ctx.stroke();
  ctx.fillStyle = banner.kind === 'extra' ? palette.highlight : palette.badgeText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 30px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(translateString(banner.text), 0, banner.sub ? -12 : 2);
  if (banner.sub) {
    ctx.fillStyle = palette.badgeText;
    ctx.globalAlpha = alpha * 0.85;
    ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(translateString(banner.sub), 0, 22);
  }
  ctx.restore();
}

function drawCelebration(ctx, scene, palette, time) {
  if (!scene.celebrationUntil || time * 1000 > scene.celebrationUntil) return;
  ctx.save();
  for (let i = 0; i < 46; i += 1) {
    const seed = hash(i * 7.3);
    const x = 120 + seed * 1040 + Math.sin(time * 1.6 + i) * 26;
    const y = ((time * 90 * (0.6 + hash(i) * 0.8) + i * 53) % 780) - 30;
    const color = palette.seedColors[i % palette.seedColors.length];
    const alpha = 0.65 + Math.sin(time * 3 + i) * 0.25;
    drawSeed(ctx, x, y, 5.5 + hash(i * 2.1) * 2, color, palette, time * 2 + i, alpha);
  }
  ctx.restore();
}

export class CongklakRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = BASE_WIDTH;
    this.height = BASE_HEIGHT;
    this.staticCanvas = null;
    this.staticKey = '';
  }

  ensureStaticLayer(palette) {
    const key = `${palette.bgTop}|${palette.boardTop}|${palette.pitOuter}`;
    if (this.staticCanvas && this.staticKey === key) return true;
    if (typeof document === 'undefined') return false;
    const off = document.createElement('canvas');
    off.width = BASE_WIDTH;
    off.height = BASE_HEIGHT;
    const octx = off.getContext('2d');
    if (!octx) return false;
    drawBackground(octx, palette, 0);
    drawBoard(octx, palette, 0);
    for (let pit = 0; pit < PIT_COUNT; pit += 1) {
      const { x, y } = getPitCenter(pit);
      drawPitBase(octx, x, y, palette, false, true);
    }
    drawStoreShell(octx, 0, palette);
    drawStoreShell(octx, 1, palette);
    this.staticCanvas = off;
    this.staticKey = key;
    return true;
  }

  draw(scene, time = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const palette = scene.palette;
    const cached = this.ensureStaticLayer(palette);
    ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    if (cached) {
      ctx.drawImage(this.staticCanvas, 0, 0);
    } else {
      drawBackground(ctx, palette, time);
      drawBoard(ctx, palette, time);
    }
    const state = scene.state;
    if (state) {
      drawStores(ctx, state, scene, palette, time, cached);
      drawPits(ctx, state, scene, palette, time, cached);
      if (scene.preview && scene.interactive && !scene.frame) {
        drawMovePreview(ctx, scene.preview, palette, time);
      }
      if (scene.frame) {
        drawFlyingSeed(ctx, scene.frame, palette);
        drawCaptureFx(ctx, scene.frame, palette, time);
        drawSweepFx(ctx, scene.frame, palette);
      }
      drawBanner(ctx, scene.banner, palette, time);
      drawCelebration(ctx, scene, palette, time);
    }
  }
}
