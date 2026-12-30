import {
  BRIDGES,
  GRAND_HALLS,
  ISLANDS,
  OCEAN_BOUNDARY_RADIUS,
  WORLD_SPAN,
} from './mg-world-3d.mjs';
import { CATAPULT_SPOTS } from './mg-world-extras.mjs';
import { getLocale } from '../i18n.mjs';

const MAP_SPAN = Math.max(410, OCEAN_BOUNDARY_RADIUS * 2.18);
const HALF_SPAN = MAP_SPAN * 0.5;

export const MINIMAP_PLAYER_MARKER = 'chevron';
export const MINIMAP_PIN_MARKER = 'pin';
export const MINIMAP_PIN_REMOVE_RADIUS = 28;

export function clampMapPoint(px, py, size) {
  const safeSize = Math.max(1, Number(size) || 1);
  const limit = OCEAN_BOUNDARY_RADIUS - 8;
  return {
    x: Math.max(-limit, Math.min(limit, (px / safeSize) * MAP_SPAN - HALF_SPAN)),
    z: Math.max(-limit, Math.min(limit, (py / safeSize) * MAP_SPAN - HALF_SPAN)),
  };
}

export function isPinRemoval(pin, worldPt, radius = MINIMAP_PIN_REMOVE_RADIUS) {
  if (!pin || !worldPt) return false;
  return Math.hypot(pin.x - worldPt.x, pin.z - worldPt.z) < radius;
}

export function resolveMinimapPin({ activeCourier = null, customPin = null, activeQuest = null } = {}) {
  if (activeCourier) {
    return {
      x: activeCourier.targetX,
      z: activeCourier.targetZ,
      label: activeCourier.targetLabel || activeCourier.item || 'Kurir',
      kind: 'courier',
      isCourier: true,
    };
  }
  if (customPin) {
    return { ...customPin, kind: 'custom' };
  }
  if (activeQuest) {
    return { x: activeQuest.targetX, z: activeQuest.targetZ, label: activeQuest.title, kind: 'quest', isQuest: true };
  }
  return null;
}

export function computeMinimapHash({ litCount = 0, pin = null, playerPos = null, facingYaw = 0, cssSize = 0, dpr = 1 } = {}) {
  const pinKey = pin ? `${pin.kind || 'custom'}:${Math.round(pin.x)},${Math.round(pin.z)}` : '';
  const py = playerPos ? `${Math.round(playerPos.x)},${Math.round(playerPos.z)},${Math.round((facingYaw || 0) * 10)}` : '';
  return `${litCount}|${pinKey}|${py}|${cssSize}x${dpr}`;
}

export function createIslandMinimap({ canvas, onSetPin, onOpenMap, isLocked }) {
  const ctx = canvas?.getContext?.('2d');
  let lastHash = '';
  let lastX = Infinity;
  let lastZ = Infinity;
  let lastYaw = Infinity;
  let customPin = null;

  function toPx(wx, wz, size) {
    return [
      ((wx + HALF_SPAN) / MAP_SPAN) * size,
      ((wz + HALF_SPAN) / MAP_SPAN) * size,
    ];
  }

  function toWorld(px, py, size) {
    return clampMapPoint(px, py, size);
  }

  if (canvas) {
    let lastPointerType = 'mouse';
    canvas.addEventListener('pointerdown', ev => {
      lastPointerType = ev.pointerType || 'mouse';
    });
    canvas.addEventListener('click', ev => {
      if (lastPointerType === 'touch' || lastPointerType === 'pen') {
        lastPointerType = 'mouse';
        onOpenMap?.();
        return;
      }
      if (isLocked?.()) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return;
      const mx = ev.clientX - rect.left;
      const my = ev.clientY - rect.top;
      const worldPt = toWorld(mx, my, rect.width);
      if (isPinRemoval(customPin, worldPt)) {
        customPin = null;
      } else {
        customPin = { x: worldPt.x, z: worldPt.z, label: 'Tujuan' };
      }
      lastHash = '';
      onSetPin?.(customPin);
    });
  }

  let cachedCssSize = 0;
  function draw({ playerPos, facingYaw = 0, lanterns = [], litIds = [], activeCourier = null, activeQuest = null, force = false }) {
    if (!ctx || !canvas || !playerPos) return;
    if (!Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) return;
    const safeYaw = Number.isFinite(facingYaw) ? facingYaw : 0;
    if (!cachedCssSize || force) {
      const rect = canvas.getBoundingClientRect();
      cachedCssSize = Math.max(96, Math.round(rect.width || 168));
    }
    const size = cachedCssSize;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backing = Math.round(size * dpr);
    if (canvas.width !== backing || canvas.height !== backing) {
      canvas.width = backing;
      canvas.height = backing;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const loc = getLocale();
    const pin = resolveMinimapPin({ activeCourier, customPin, activeQuest });
    const hash = `${computeMinimapHash({
      litCount: litIds.length,
      pin,
      playerPos,
      facingYaw: safeYaw,
      cssSize: size,
      dpr,
    })}|${loc}`;
    if (
      !force
      && hash === lastHash
      && Math.hypot(playerPos.x - lastX, playerPos.z - lastZ) < 0.85
      && Math.abs(safeYaw - lastYaw) < 0.08
    ) {
      return;
    }
    lastX = playerPos.x;
    lastZ = playerPos.z;
    lastYaw = safeYaw;
    lastHash = hash;

    ctx.clearRect(0, 0, size, size);

    // Radial ocean dial backdrop matched to the circular compass minimap
    const oceanGrad = ctx.createRadialGradient(size * 0.48, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.54);
    oceanGrad.addColorStop(0, '#1d4653');
    oceanGrad.addColorStop(0.7, '#102a38');
    oceanGrad.addColorStop(1, '#0b1f29');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, size, size);

    const [ox, oy] = toPx(0, 0, size);
    const boundR = (OCEAN_BOUNDARY_RADIUS / MAP_SPAN) * size;
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 173, 87, 0.14)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, size);
    ctx.moveTo(0, oy);
    ctx.lineTo(size, oy);
    ctx.stroke();

    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(235, 173, 87, 0.36)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ox, oy, boundR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5 Crescent Islands
    for (const isl of ISLANDS) {
      const [cx, cy] = toPx(isl.x, isl.z, size);
      const rx = (isl.rx / MAP_SPAN) * size;
      const ry = (isl.rz / MAP_SPAN) * size;
      ctx.fillStyle = isl.id === 'main' ? '#3d765c' : '#2f654e';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d8c59e';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // 4 Diagonal Bridges
    ctx.strokeStyle = '#d4a367';
    ctx.lineWidth = 2.4;
    for (const br of BRIDGES) {
      const [ax, ay] = toPx(br.x1, br.z1, size);
      const [bx, by] = toPx(br.x2, br.z2, size);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }

    // 6 Walk-In Houses
    for (const h of GRAND_HALLS) {
      const [hx, hy] = toPx(h.x, h.z, size);
      ctx.fillStyle = h.id === 'grand-hall' ? '#f7e5be' : '#f3c18c';
      ctx.fillRect(hx - 2.6, hy - 2.2, 5.2, 4.4);
    }

    // 3 Catapults (bright orange diamonds)
    ctx.fillStyle = '#ff8a3d';
    for (const c of CATAPULT_SPOTS) {
      const [cx, cy] = toPx(c.x, c.z, size);
      ctx.beginPath();
      ctx.moveTo(cx, cy - 3.2);
      ctx.lineTo(cx + 3.0, cy);
      ctx.lineTo(cx, cy + 3.2);
      ctx.lineTo(cx - 3.0, cy);
      ctx.closePath();
      ctx.fill();
    }

    // Lantern markers
    for (const l of lanterns) {
      const [lx, ly] = toPx(l.x, l.z, size);
      const isLit = litIds.includes(l.id);
      ctx.fillStyle = isLit ? '#ffd25c' : 'rgba(244, 236, 214, 0.42)';
      ctx.beginPath();
      ctx.arc(lx, ly, isLit ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Destination pin (diamond + center dot + short stem) - distinct from player chevron
    if (pin) {
      const [px, py] = toPx(pin.x, pin.z, size);
      const pinColor = pin.kind === 'quest' ? '#6be8b8' : '#ffb84d';
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 36, 29, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py + 1.5);
      ctx.lineTo(px, py + 8.5);
      ctx.stroke();
      ctx.strokeStyle = pinColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py - 7.5);
      ctx.lineTo(px + 5.2, py - 1.5);
      ctx.lineTo(px, py + 4.5);
      ctx.lineTo(px - 5.2, py - 1.5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 36, 29, 0.78)';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pinColor;
      ctx.beginPath();
      ctx.arc(px, py - 1.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Player chevron: always drawn on top, soft halo + dark outline
    const [ux, uy] = toPx(playerPos.x, playerPos.z, size);
    ctx.save();
    ctx.translate(ux, uy);
    ctx.rotate(-safeYaw + Math.PI);
    ctx.fillStyle = 'rgba(255, 249, 230, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9e6';
    ctx.strokeStyle = '#10241d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -6.6);
    ctx.lineTo(4.5, 4.6);
    ctx.lineTo(0, 2.0);
    ctx.lineTo(-4.5, 4.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cardinal N marker inside compact backing pill for consistent AA contrast
    ctx.save();
    ctx.fillStyle = 'rgba(18, 41, 34, 0.9)';
    ctx.strokeStyle = 'rgba(235, 173, 87, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(size * 0.5, 11.5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd17b';
    ctx.font = 'bold 8.5px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(loc === 'en' ? 'N' : 'U', size * 0.5, 12);
    ctx.restore();
  }

  return {
    draw,
    getPin: () => customPin,
    setPin(pin) {
      customPin = pin || null;
      lastHash = '';
    },
  };
}
