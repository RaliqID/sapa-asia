import { CANDY_CENTER, CANDY_RADIUS } from './data.mjs';

export function createDamageState(crackCapacity = 100) {
  const cap = Math.max(20, Number(crackCapacity) || 100);
  return {
    capacity: cap,
    damage: 0,
    integrityPct: 100,
    status: 'safe', // 'safe' | 'warning' | 'critical' | 'shattered'
    shattered: false,
    cracks: [],
    shakeIntensity: 0,
    lastCrackAt: 0,
    mistakes: 0,
    seed: 1337,
  };
}

function nextPseudoRand(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 0x100000000;
}

function buildCrackBranch(state, origin, directionAngle, length, depth = 0) {
  const segments = [];
  let cx = origin.x;
  let cy = origin.y;
  const steps = depth === 0 ? 5 : 3;
  const stepLen = length / steps;
  let angle = directionAngle;

  for (let i = 0; i < steps; i += 1) {
    angle += (nextPseudoRand(state) - 0.5) * 0.65;
    const nx = cx + Math.cos(angle) * stepLen;
    const ny = cy + Math.sin(angle) * stepLen;
    const distFromCenter = Math.hypot(nx - CANDY_CENTER.x, ny - CANDY_CENTER.y);
    const clampedX =
      distFromCenter > CANDY_RADIUS - 4
        ? CANDY_CENTER.x + ((nx - CANDY_CENTER.x) / distFromCenter) * (CANDY_RADIUS - 4)
        : nx;
    const clampedY =
      distFromCenter > CANDY_RADIUS - 4
        ? CANDY_CENTER.y + ((ny - CANDY_CENTER.y) / distFromCenter) * (CANDY_RADIUS - 4)
        : ny;
    segments.push({ x1: cx, y1: cy, x2: clampedX, y2: clampedY });
    cx = clampedX;
    cy = clampedY;
  }

  return {
    segments,
    width: depth === 0 ? 2.2 : 1.35,
    alpha: depth === 0 ? 0.88 : 0.66,
  };
}

export function getCrackStatus(integrityPct) {
  if (integrityPct <= 0) return 'shattered';
  if (integrityPct <= 30) return 'critical';
  if (integrityPct <= 60) return 'warning';
  return 'safe';
}

export function applyCarveDamage(
  damageState,
  rawAmount,
  { point = CANDY_CENTER, countMistake = false, nowMs = 0, spawnCrack = true } = {},
) {
  if (damageState.shattered) {
    return {
      damageState,
      statusChanged: false,
      newCrack: false,
      shatteredNow: false,
    };
  }

  const prevStatus = damageState.status;
  const amount = Math.max(0, Number(rawAmount) || 0);
  const nextDamage = Math.min(damageState.capacity, damageState.damage + amount);
  const integrityPct = Math.max(0, Math.round(((damageState.capacity - nextDamage) / damageState.capacity) * 100));
  const nextStatus = getCrackStatus(integrityPct);

  damageState.damage = nextDamage;
  damageState.integrityPct = integrityPct;
  damageState.status = nextStatus;
  if (countMistake) damageState.mistakes += 1;
  damageState.shakeIntensity = Math.min(14, Math.max(damageState.shakeIntensity, 2.5 + amount * 0.35));

  let newCrack = false;
  const thresholdStep = Math.floor((100 - integrityPct) / 11);
  if (spawnCrack && (damageState.cracks.length < thresholdStep || integrityPct <= 0)) {
    const outAngle = Math.atan2(point.y - CANDY_CENTER.y, point.x - CANDY_CENTER.x) + (nextPseudoRand(damageState) - 0.5) * 0.9;
    const len = 34 + nextPseudoRand(damageState) * 58;
    const main = buildCrackBranch(damageState, point, outAngle, len, 0);
    damageState.cracks.push(main);
    if (nextPseudoRand(damageState) > 0.35 && main.segments.length >= 2) {
      const forkPt = main.segments[1];
      const forkAngle = outAngle + (nextPseudoRand(damageState) > 0.5 ? 0.72 : -0.72);
      damageState.cracks.push(buildCrackBranch(damageState, { x: forkPt.x2, y: forkPt.y2 }, forkAngle, len * 0.58, 1));
    }
    damageState.lastCrackAt = nowMs;
    newCrack = true;
  }

  if (integrityPct <= 0) {
    damageState.shattered = true;
    damageState.shakeIntensity = 14;
    // Add final burst cracks across disc
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2 + nextPseudoRand(damageState) * 0.5;
      damageState.cracks.push(buildCrackBranch(damageState, point, ang, 110, 0));
    }
  }

  return {
    damageState,
    statusChanged: prevStatus !== nextStatus,
    newCrack,
    shatteredNow: nextStatus === 'shattered',
  };
}

export function decayShake(damageState, dtSec) {
  if (!damageState) return 0;
  damageState.shakeIntensity = Math.max(0, damageState.shakeIntensity - dtSec * 28);
  return damageState.shakeIntensity;
}
