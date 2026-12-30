import {
  CANDY_CENTER,
  CANDY_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  NEEDLE_SKIN_BY_ID,
  PALETTE,
  SHAPE_BY_ID,
  TABLE_THEME_BY_ID,
} from './data.mjs';
import { getProgressRatio } from './engine.mjs';
import { translateString } from '../../i18n.mjs';

export function getCanvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return { x: CANDY_CENTER.x, y: CANDY_CENTER.y };
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawWoodTable(ctx, theme) {
  const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  bg.addColorStop(0, theme.woodDark);
  bg.addColorStop(0.28, theme.woodMid);
  bg.addColorStop(1, theme.woodTop);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.strokeStyle = theme.woodGrain;
  ctx.lineWidth = 2;
  for (let y = 110; y < CANVAS_HEIGHT; y += 92) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 18; i += 1) {
    const gy = 35 + i * 38;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.bezierCurveTo(360, gy + ((i % 3) - 1) * 8, 860, gy - ((i % 3) - 1) * 8, CANVAS_WIDTH, gy);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(CANDY_CENTER.x, 260, 40, CANDY_CENTER.x, 360, 560);
  glow.addColorStop(0, theme.ambientGlow);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function drawStallBackdropProps(ctx, theme, timeMs, session) {
  ctx.save();
  ctx.fillStyle = theme.woodDark;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 74);
  ctx.fillStyle = theme.clothAccent;
  ctx.fillRect(0, 70, CANVAS_WIDTH, 8);

  const lanternXs = [110, 235, 1045, 1170];
  lanternXs.forEach((lx, idx) => {
    const sway = Math.sin(timeMs * 0.0016 + idx * 1.4) * 3;
    ctx.save();
    ctx.translate(lx + sway, 94);
    ctx.strokeStyle = PALETTE.darkChocolate;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 0);
    ctx.stroke();

    const lg = ctx.createRadialGradient(0, 26, 4, 0, 26, 40);
    lg.addColorStop(0, '#FFF6E5');
    lg.addColorStop(0.65, idx % 2 === 0 ? '#F3B867' : '#E07A38');
    lg.addColorStop(1, '#B34D2A');
    ctx.fillStyle = lg;
    drawRoundedRect(ctx, -26, 0, 52, 54, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.darkChocolate;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.darkChocolate;
    ctx.fillRect(-14, -4, 28, 6);
    ctx.fillRect(-12, 52, 24, 5);
    ctx.restore();
  });

  const shapeMeta = SHAPE_BY_ID[session?.shapeId || 'triangle'];
  drawRoundedRect(ctx, 410, 14, 460, 74, 14);
  ctx.fillStyle = theme.signBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.signBorder;
  ctx.stroke();

  ctx.fillStyle = PALETTE.mutedRed;
  ctx.font = '700 13px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PPOPPI', 640, 38);

  ctx.fillStyle = PALETTE.darkChocolate;
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.fillText(translateString(shapeMeta.name), 640, 68);
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, 48, 178, 252, 460, 18);
  ctx.fillStyle = theme.clothMain;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();
  ctx.fillStyle = theme.clothAccent;
  ctx.fillRect(68, 178, 18, 460);

  ctx.save();
  ctx.translate(174, 280);
  ctx.fillStyle = 'rgba(74, 46, 27, 0.22)';
  ctx.beginPath();
  ctx.ellipse(6, 72, 58, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  drawRoundedRect(ctx, -54, -48, 108, 114, 18);
  ctx.fillStyle = '#FFF6E5';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();

  drawRoundedRect(ctx, -60, -64, 120, 24, 10);
  ctx.fillStyle = '#C68B59';
  ctx.fill();
  ctx.stroke();

  drawRoundedRect(ctx, -38, -14, 76, 48, 8);
  ctx.fillStyle = '#F3D7A5';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.darkChocolate;
  ctx.font = '700 16px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(translateString('GULA'), 0, 9);
  ctx.font = '600 11px "DM Sans", sans-serif';
  ctx.fillText(translateString('GULA TEBU'), 0, 25);
  ctx.restore();

  for (let i = 0; i < 2; i += 1) {
    ctx.save();
    ctx.translate(176 + i * 10, 505 + i * 10);
    ctx.rotate((i - 0.5) * 0.08);
    drawRoundedRect(ctx, -68, -58, 136, 116, 12);
    ctx.fillStyle = i === 0 ? '#E8C58E' : '#F3D7A5';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = PALETTE.darkChocolate;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 24, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.mutedRed;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.darkChocolate;
    ctx.font = '700 11px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(translateString('CETAK'), 0, 8);
    ctx.restore();
  }
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, 980, 178, 252, 460, 18);
  ctx.fillStyle = theme.clothMain;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();
  ctx.fillStyle = theme.clothAccent;
  ctx.fillRect(1194, 178, 18, 460);

  ctx.save();
  ctx.translate(1106, 278);
  ctx.fillStyle = 'rgba(74, 46, 27, 0.2)';
  ctx.beginPath();
  ctx.ellipse(4, 58, 52, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  drawRoundedRect(ctx, -46, -40, 92, 94, 14);
  ctx.fillStyle = '#E07A38';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();
  drawRoundedRect(ctx, -32, -16, 64, 44, 8);
  ctx.fillStyle = '#FFF6E5';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.darkChocolate;
  ctx.font = '700 15px "DM Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(translateString('SODA'), 0, 5);
  ctx.font = '600 10px "DM Sans", sans-serif';
  ctx.fillText(translateString('BAKING SODA'), 0, 20);
  ctx.restore();

  ctx.save();
  ctx.translate(1106, 488);
  ctx.fillStyle = 'rgba(74, 46, 27, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 58, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#FFF6E5';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 39, 0, Math.PI * 2);
  ctx.fillStyle = '#C68B59';
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 246, 229, 0.65)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let s = -1; s <= 1; s += 2) {
    const shift = Math.sin(timeMs * 0.002 + s) * 6;
    ctx.beginPath();
    ctx.moveTo(s * 14, -14);
    ctx.quadraticCurveTo(s * 18 + shift, -42, s * 10 - shift, -72);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawShatteredCandy(ctx, theme, session) {
  const shards = 6;
  for (let i = 0; i < shards; i += 1) {
    const a0 = (i / shards) * Math.PI * 2;
    const a1 = ((i + 1) / shards) * Math.PI * 2;
    const mid = (a0 + a1) * 0.5;
    const offset = 12 + (i % 2) * 8;
    ctx.save();
    ctx.translate(Math.cos(mid) * offset, Math.sin(mid) * offset);
    ctx.beginPath();
    ctx.moveTo(CANDY_CENTER.x, CANDY_CENTER.y);
    ctx.arc(CANDY_CENTER.x, CANDY_CENTER.y, CANDY_RADIUS - 3, a0, a1 - 0.05);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? theme.candyBase : theme.candyMid;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.darkChocolate;
    ctx.stroke();
    ctx.restore();
  }

  for (const crack of session.damage.cracks) {
    ctx.strokeStyle = 'rgba(54, 24, 10, 0.85)';
    ctx.lineWidth = crack.width;
    ctx.beginPath();
    crack.segments.forEach((seg, idx) => {
      if (idx === 0) ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    });
    ctx.stroke();
  }
}

function drawTrayAndCandy(ctx, theme, session, timeMs) {
  const shake = session?.damage?.shakeIntensity || 0;
  const shakeX = shake > 0.1 ? Math.sin(timeMs * 0.09) * shake * 0.85 : 0;
  const shakeY = shake > 0.1 ? Math.cos(timeMs * 0.11) * shake * 0.65 : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawRoundedRect(ctx, 356, 132, 568, 536, 26);
  ctx.fillStyle = theme.clothMain;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();

  ctx.fillStyle = 'rgba(42, 22, 10, 0.24)';
  ctx.beginPath();
  ctx.arc(CANDY_CENTER.x + 6, CANDY_CENTER.y + 12, CANDY_RADIUS + 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(CANDY_CENTER.x, CANDY_CENTER.y, CANDY_RADIUS + 44, 0, Math.PI * 2);
  ctx.fillStyle = theme.trayRim;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(CANDY_CENTER.x, CANDY_CENTER.y, CANDY_RADIUS + 26, 0, Math.PI * 2);
  ctx.fillStyle = theme.trayBed;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(74, 46, 27, 0.45)';
  ctx.stroke();

  if (!session) {
    ctx.restore();
    return;
  }

  const pts = session.geometry.points;
  const lineWidth = session.diffConfig.lineWidth;
  const extracting = session.phase === 'extracting' || session.phase === 'extracted';
  const extractOffset = extracting ? Math.sin(session.extractionProgress * Math.PI * 0.5) * -22 : 0;
  const extractScale = extracting ? 1 + Math.sin(session.extractionProgress * Math.PI * 0.5) * 0.06 : 1;

  ctx.fillStyle = 'rgba(74, 46, 27, 0.28)';
  ctx.beginPath();
  ctx.arc(CANDY_CENTER.x + 4, CANDY_CENTER.y + 7, CANDY_RADIUS, 0, Math.PI * 2);
  ctx.fill();

  if (session.phase === 'shattered') {
    drawShatteredCandy(ctx, theme, session);
    ctx.restore();
    return;
  }

  ctx.save();
  if (extracting) {
    ctx.globalAlpha = 0.85;
  }
  const discGrad = ctx.createRadialGradient(
    CANDY_CENTER.x - 42,
    CANDY_CENTER.y - 52,
    18,
    CANDY_CENTER.x,
    CANDY_CENTER.y,
    CANDY_RADIUS,
  );
  discGrad.addColorStop(0, '#F0BE6D');
  discGrad.addColorStop(0.58, theme.candyBase);
  discGrad.addColorStop(0.92, theme.candyMid);
  discGrad.addColorStop(1, theme.candyRim);

  ctx.beginPath();
  ctx.arc(CANDY_CENTER.x, CANDY_CENTER.y, CANDY_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = discGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 246, 229, 0.22)';
  for (let i = 0; i < 24; i += 1) {
    const a = i * 2.39996;
    const rad = 32 + ((i * 37) % (CANDY_RADIUS - 44));
    ctx.beginPath();
    ctx.arc(CANDY_CENTER.x + Math.cos(a) * rad, CANDY_CENTER.y + Math.sin(a) * rad, (i % 3) + 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  if (extracting) {
    ctx.translate(CANDY_CENTER.x, CANDY_CENTER.y + extractOffset);
    ctx.scale(extractScale, extractScale);
    ctx.translate(-CANDY_CENTER.x, -CANDY_CENTER.y);

    ctx.save();
    ctx.translate(0, 14);
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(74, 46, 27, 0.36)';
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  if (extracting) {
    const pieceGrad = ctx.createRadialGradient(CANDY_CENTER.x - 18, CANDY_CENTER.y - 24, 10, CANDY_CENTER.x, CANDY_CENTER.y, 120);
    pieceGrad.addColorStop(0, '#FFF1CC');
    pieceGrad.addColorStop(0.55, '#E9B462');
    pieceGrad.addColorStop(1, '#C68B59');
    ctx.fillStyle = pieceGrad;
    ctx.fill();
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(74, 46, 27, 0.32)';
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  ctx.strokeStyle = '#8F5122';
  ctx.lineWidth = 4;
  ctx.stroke();

  if (session.showGuide && session.phase === 'carving') {
    ctx.fillStyle = 'rgba(255, 246, 229, 0.52)';
    const dir = session.dir || 1;
    for (let step = 4; step <= 18; step += 4) {
      const idx = (session.headIndex + dir * step + session.pointCount) % session.pointCount;
      if (session.visited[idx] === 0) {
        const pt = pts[idx];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.strokeStyle = '#FFF6E5';
  ctx.lineWidth = Math.max(4, lineWidth * 0.36);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let drawingRun = false;
  for (let i = 0; i < pts.length; i += 1) {
    const nextIdx = (i + 1) % pts.length;
    if (session.visited[i] && session.visited[nextIdx]) {
      if (!drawingRun) {
        ctx.moveTo(pts[i].x, pts[i].y);
        drawingRun = true;
      }
      ctx.lineTo(pts[nextIdx].x, pts[nextIdx].y);
    } else {
      drawingRun = false;
    }
  }
  ctx.stroke();

  ctx.strokeStyle = PALETTE.softOrange;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (!extracting) {
    for (const crack of session.damage.cracks) {
      ctx.strokeStyle = `rgba(54, 24, 10, ${crack.alpha})`;
      ctx.lineWidth = crack.width;
      ctx.beginPath();
      crack.segments.forEach((seg, idx) => {
        if (idx === 0) ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
      });
      ctx.stroke();
    }
  }

  if (session.phase === 'carving') {
    const pulse = 0.65 + 0.35 * Math.sin(timeMs * 0.007);
    const anchor = session.lastValidPoint;
    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 10 + pulse * 5, 0, Math.PI * 2);
    ctx.fillStyle = session.isScratching ? 'rgba(224, 122, 56, 0.25)' : 'rgba(200, 75, 49, 0.28)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(anchor.x, anchor.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = session.isScratching ? PALETTE.warmCream : PALETTE.mutedRed;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.darkChocolate;
    ctx.stroke();
  }

  ctx.restore();

  const ratio = getProgressRatio(session);
  ctx.beginPath();
  ctx.arc(
    CANDY_CENTER.x,
    CANDY_CENTER.y,
    CANDY_RADIUS + 35,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * ratio,
  );
  ctx.strokeStyle = ratio >= 1 ? '#3A8E5C' : PALETTE.softOrange;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

function drawParticles(ctx, session) {
  if (!session?.particles?.length) return;
  for (const p of session.particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNeedle(ctx, session, settings) {
  if (!session || session.phase === 'shattered' || session.phase === 'timeout') return;
  const skin = NEEDLE_SKIN_BY_ID[settings?.needleSkin] || NEEDLE_SKIN_BY_ID['bamboo-pin'];
  const { x, y } = session.cursor;
  const pressed = session.isScratching;

  ctx.save();
  ctx.translate(x, y);

  if (pressed) {
    ctx.beginPath();
    ctx.arc(0, 0, session.offPathActive ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = session.offPathActive ? 'rgba(200, 75, 49, 0.35)' : 'rgba(255, 246, 229, 0.45)';
    ctx.fill();
  }

  ctx.rotate(pressed ? -0.62 : -0.74);

  ctx.fillStyle = 'rgba(42, 22, 10, 0.25)';
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(96, -8);
  ctx.lineTo(98, 2);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(28, -5);
  ctx.lineTo(28, 3);
  ctx.closePath();
  ctx.fillStyle = skin.tipColor;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = PALETTE.darkChocolate;
  ctx.stroke();

  drawRoundedRect(ctx, 26, -6, 82, 10, 4);
  ctx.fillStyle = skin.bodyColor;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skin.accentColor;
  ctx.fillRect(74, -6, 12, 10);
  ctx.restore();
}

export function renderPpoppiCanvas(ctx, { session, settings, timeMs = 0 }) {
  const theme = TABLE_THEME_BY_ID[settings?.tableTheme] || TABLE_THEME_BY_ID['warm-stall'];
  ctx.save();
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawWoodTable(ctx, theme);
  drawStallBackdropProps(ctx, theme, timeMs, session);
  drawTrayAndCandy(ctx, theme, session, timeMs);
  drawParticles(ctx, session);
  drawNeedle(ctx, session, settings);
  ctx.restore();
}
