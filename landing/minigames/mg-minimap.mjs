import {
  BRIDGES,
  GRAND_HALLS,
  ISLANDS,
  OCEAN_BOUNDARY_RADIUS,
  WORLD_SPAN,
} from './mg-world-3d.mjs';
import { CATAPULT_SPOTS } from './mg-world-extras.mjs';

const MAP_SPAN = WORLD_SPAN * 0.94;
const HALF_SPAN = MAP_SPAN * 0.5;
const toPx = (wx, wz, size) => [((wx + HALF_SPAN) / MAP_SPAN) * size, ((wz + HALF_SPAN) / MAP_SPAN) * size];

function toWorld(px, py, size) {
  const limit = OCEAN_BOUNDARY_RADIUS - 8;
  return {
    x: Math.max(-limit, Math.min(limit, (px / size) * MAP_SPAN - HALF_SPAN)),
    z: Math.max(-limit, Math.min(limit, (py / size) * MAP_SPAN - HALF_SPAN)),
  };
}

function drawMinimapTerrain(ctx, size) {
  ctx.fillStyle = '#0d3047';
  ctx.fillRect(0, 0, size, size);
  const [ox, oy] = toPx(0, 0, size);
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(240, 128, 96, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(ox, oy, (OCEAN_BOUNDARY_RADIUS / MAP_SPAN) * size, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  for (const isl of ISLANDS) {
    const [cx, cy] = toPx(isl.x, isl.z, size);
    ctx.fillStyle = isl.id === 'main' ? '#3d765c' : '#2f654e';
    ctx.beginPath();
    ctx.ellipse(cx, cy, (isl.rx / MAP_SPAN) * size, (isl.rz / MAP_SPAN) * size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8c59e';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.strokeStyle = '#d4a367';
  ctx.lineWidth = 2.4;
  for (const br of BRIDGES) {
    const [ax, ay] = toPx(br.x1, br.z1, size);
    const [bx, by] = toPx(br.x2, br.z2, size);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
}

function drawMinimapMarkers(ctx, size, lanterns, litIds) {
  for (const h of GRAND_HALLS) {
    const [hx, hy] = toPx(h.x, h.z, size);
    ctx.fillStyle = h.id === 'grand-hall' ? '#f7e5be' : '#f3c18c';
    ctx.fillRect(hx - 2.6, hy - 2.2, 5.2, 4.4);
  }
  ctx.fillStyle = '#ff8a3d';
  for (const c of CATAPULT_SPOTS) {
    const [cx, cy] = toPx(c.x, c.z, size);
    ctx.beginPath(); ctx.moveTo(cx, cy - 3.2); ctx.lineTo(cx + 3.0, cy); ctx.lineTo(cx, cy + 3.2); ctx.lineTo(cx - 3.0, cy); ctx.closePath(); ctx.fill();
  }
  for (const l of lanterns) {
    const [lx, ly] = toPx(l.x, l.z, size);
    const isLit = litIds.includes(l.id);
    ctx.fillStyle = isLit ? '#ffd25c' : 'rgba(244, 236, 214, 0.42)';
    ctx.beginPath(); ctx.arc(lx, ly, isLit ? 2.2 : 1.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMinimapPlayerAndPin(ctx, size, playerPos, facingYaw, pin) {
  if (pin) {
    const [px, py] = toPx(pin.x, pin.z, size);
    ctx.strokeStyle = pin.isCourier ? '#6be8b8' : (pin.isQuest ? '#ffb84d' : '#fff08c');
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  const [ux, uy] = toPx(playerPos.x, playerPos.z, size);
  ctx.save();
  ctx.translate(ux, uy);
  ctx.rotate(-facingYaw + Math.PI);
  ctx.fillStyle = '#fff9e6';
  ctx.strokeStyle = '#10241d';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -6.2); ctx.lineTo(4.2, 4.2); ctx.lineTo(0, 1.8); ctx.lineTo(-4.2, 4.2); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(246, 238, 218, 0.85)';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('U', size * 0.5, 10);
}

export function createIslandMinimap({ canvas, onSetPin }) {
  const ctx = canvas?.getContext?.('2d');
  let lastX = Infinity, lastZ = Infinity, lastYaw = Infinity, lastHash = '', customPin = null;

  canvas?.addEventListener('click', ev => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const worldPt = toWorld(ev.clientX - rect.left, ev.clientY - rect.top, rect.width);
    customPin = customPin && Math.hypot(customPin.x - worldPt.x, customPin.z - worldPt.z) < 28 ? null : { x: worldPt.x, z: worldPt.z, label: 'Pin Peta' };
    lastHash = '';
    onSetPin?.(customPin);
  });

  function draw({ playerPos, facingYaw = 0, lanterns = [], litIds = [], activeCourier = null, activeQuest = null, force = false }) {
    if (!ctx || !canvas || !playerPos) return;
    const pin = activeCourier ? { x: activeCourier.targetX, z: activeCourier.targetZ, label: activeCourier.targetLabel, isCourier: true } : customPin || (activeQuest ? { x: activeQuest.targetX, z: activeQuest.targetZ, label: activeQuest.title, isQuest: true } : null);
    const hash = `${litIds.length}|${pin ? `${Math.round(pin.x)},${Math.round(pin.z)},${pin.isQuest ? 1 : 0}` : ''}`;
    if (!force && hash === lastHash && Math.hypot(playerPos.x - lastX, playerPos.z - lastZ) < 0.85 && Math.abs(facingYaw - lastYaw) < 0.08) return;
    lastX = playerPos.x; lastZ = playerPos.z; lastYaw = facingYaw; lastHash = hash;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    drawMinimapTerrain(ctx, size);
    drawMinimapMarkers(ctx, size, lanterns, litIds);
    drawMinimapPlayerAndPin(ctx, size, playerPos, facingYaw, pin);
  }

  return { draw, getPin: () => customPin, setPin(pin) { customPin = pin || null; lastHash = ''; } };
}
