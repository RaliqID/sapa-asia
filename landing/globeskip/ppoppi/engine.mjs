import { CANDY_CENTER, DIFFICULTY_BY_ID, SHAPE_BY_ID } from './data.mjs';
import { applyCarveDamage, createDamageState, decayShake } from './damage.mjs';
import { computePpoppiScore } from './scoring.mjs';
import { getShapeGeometry } from './shapes.mjs';

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function wrapIndex(idx, n) {
  return ((idx % n) + n) % n;
}

function forwardStepDistance(fromIdx, toIdx, dir, n) {
  if (dir >= 0) return (toIdx - fromIdx + n) % n;
  return (fromIdx - toIdx + n) % n;
}

export function createCarveSession({
  shapeId = 'triangle',
  difficulty = 'medium',
  mode = 'classic',
  level = 1,
  timeLimitSec = 0,
  practiceNoCrack = false,
  showGuide = true,
  seed = 1337,
} = {}) {
  const diff = DIFFICULTY_BY_ID[difficulty] || DIFFICULTY_BY_ID.medium;
  const shapeMeta = SHAPE_BY_ID[shapeId] || SHAPE_BY_ID.triangle;
  const geometry = getShapeGeometry(shapeMeta.id);
  const pointCount = geometry.pointCount;
  const visited = new Uint8Array(pointCount);
  const damage = createDamageState(diff.crackCapacity);
  damage.seed = seed >>> 0;

  return {
    mode,
    level,
    shapeId: shapeMeta.id,
    difficulty: diff.id,
    diffConfig: diff,
    geometry,
    pointCount,
    visited,
    carvedCount: 0,
    headIndex: 0,
    dir: 0, // 0 = undecided, +1 = forward index, -1 = backward index
    lastValidPoint: { x: geometry.points[0].x, y: geometry.points[0].y },
    isScratching: false,
    cursor: { x: CANDY_CENTER.x, y: CANDY_CENTER.y },
    lastSamplePoint: null,
    lastSampleAtMs: 0,
    lastMistakeAtMs: -1000,
    elapsedSec: 0,
    timeLimitSec: Math.max(0, Number(timeLimitSec) || 0),
    timeRemainingSec: Math.max(0, Number(timeLimitSec) || 0),
    totalSamples: 0,
    inBoundsSamples: 0,
    speedWarning: false,
    offPathActive: false,
    antiSkipNotice: '',
    antiSkipUntilMs: 0,
    practiceNoCrack: Boolean(practiceNoCrack && mode === 'practice'),
    showGuide: Boolean(showGuide),
    damage,
    phase: 'carving', // 'carving' | 'extracting' | 'extracted' | 'shattered' | 'timeout'
    failReason: '',
    extractionProgress: 0,
    scoreSummary: null,
    particles: [],
  };
}

export function getProgressRatio(session) {
  if (!session || !session.pointCount) return 0;
  return Math.min(1, session.carvedCount / session.pointCount);
}

export function getAccuracyPct(session) {
  if (!session || session.totalSamples === 0) return 100;
  return Math.round((session.inBoundsSamples / session.totalSamples) * 100);
}

function spawnCrumbs(session, pt, count = 2, burst = false) {
  if (session.particles.length > 140) {
    session.particles.splice(0, session.particles.length - 100);
  }
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const spd = burst ? 45 + Math.random() * 140 : 18 + Math.random() * 48;
    session.particles.push({
      x: pt.x + (Math.random() - 0.5) * 4,
      y: pt.y + (Math.random() - 0.5) * 4,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - (burst ? 35 : 15),
      size: burst ? 2.5 + Math.random() * 4 : 1.6 + Math.random() * 2.2,
      life: 0,
      maxLife: burst ? 0.55 + Math.random() * 0.35 : 0.32 + Math.random() * 0.24,
      color: burst ? '#C68B59' : '#FFF6E5',
    });
  }
}

function findNextTargetStep(session, pt) {
  const n = session.pointCount;
  const pts = session.geometry.points;
  const tol = session.diffConfig.tolerance;

  if (session.dir === 0) {
    // Allow choosing either +1 or -1 from index 0
    let bestFwd = { idx: 0, dist: Infinity, dir: 1, steps: 0 };
    let bestBwd = { idx: 0, dist: Infinity, dir: -1, steps: 0 };
    for (let s = 0; s <= 7; s += 1) {
      const fi = wrapIndex(session.headIndex + s, n);
      const fd = dist(pt, pts[fi]);
      if (fd < bestFwd.dist) bestFwd = { idx: fi, dist: fd, dir: 1, steps: s };

      const bi = wrapIndex(session.headIndex - s, n);
      const bd = dist(pt, pts[bi]);
      if (bd < bestBwd.dist) bestBwd = { idx: bi, dist: bd, dir: -1, steps: s };
    }
    return bestFwd.dist <= bestBwd.dist ? bestFwd : bestBwd;
  }

  let best = { idx: session.headIndex, dist: Infinity, dir: session.dir, steps: 0 };
  for (let s = 0; s <= 8; s += 1) {
    const idx = wrapIndex(session.headIndex + session.dir * s, n);
    const d = dist(pt, pts[idx]);
    if (d < best.dist) {
      best = { idx, dist: d, dir: session.dir, steps: s };
    }
  }
  // Also allow tiny backward wiggle without penalty if within tolerance
  if (best.dist > tol) {
    for (let b = 1; b <= 3; b += 1) {
      const idx = wrapIndex(session.headIndex - session.dir * b, n);
      const d = dist(pt, pts[idx]);
      if (d < best.dist) {
        best = { idx, dist: d, dir: session.dir, steps: 0 };
      }
    }
  }
  return best;
}

function findGlobalNearest(session, pt) {
  const pts = session.geometry.points;
  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < pts.length; i += 1) {
    const d = dist(pt, pts[i]);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return { idx: bestIdx, dist: bestDist };
}

function markCompleted(session) {
  session.isScratching = false;
  session.phase = 'extracting';
  session.extractionProgress = 0;
  session.offPathActive = false;
  session.speedWarning = false;
  const accuracyPct = getAccuracyPct(session);
  session.scoreSummary = computePpoppiScore({
    completed: true,
    accuracyPct,
    integrityPct: session.damage.integrityPct,
    elapsedSec: session.elapsedSec,
    parTimeSec: session.diffConfig.parTimeSec,
    mistakes: session.damage.mistakes,
    difficultyMultiplier: session.diffConfig.scoreMultiplier,
    practiceNoCrack: session.practiceNoCrack,
  });
  spawnCrumbs(session, session.lastValidPoint, 18, true);
}

export function beginScratch(session, point, nowMs = 0) {
  const events = { crack: false, shattered: false, completed: false, crumb: false, antiSkip: false };
  if (!session || session.phase !== 'carving') return events;

  session.cursor = { x: point.x, y: point.y };
  const resumeRadius = Math.max(30, session.diffConfig.tolerance * 1.9);
  const dToValid = dist(point, session.lastValidPoint);

  if (dToValid > resumeRadius) {
    // Reject jumping ahead on click down
    session.isScratching = false;
    session.antiSkipNotice = 'Mulai ulang dari titik terakhir yang menyala.';
    session.antiSkipUntilMs = nowMs + 1400;
    events.antiSkip = true;
    return events;
  }

  session.isScratching = true;
  session.lastSamplePoint = { x: point.x, y: point.y };
  session.lastSampleAtMs = nowMs;
  if (session.visited[session.headIndex] === 0) {
    session.visited[session.headIndex] = 1;
    session.carvedCount += 1;
  }
  return events;
}

export function endScratch(session) {
  if (!session) return;
  session.isScratching = false;
  session.lastSamplePoint = null;
  session.offPathActive = false;
  session.speedWarning = false;
}

export function stepScratch(session, point, nowMs = 0) {
  const events = { crack: false, shattered: false, completed: false, crumb: false, antiSkip: false };
  if (!session || session.phase !== 'carving') return events;

  session.cursor = { x: point.x, y: point.y };
  if (!session.isScratching) return events;

  const prev = session.lastSamplePoint || session.lastValidPoint;
  const moveDist = dist(prev, point);
  if (moveDist < 1.2) return events;

  // Anti-teleport guard: huge single jump across screen
  if (moveDist > 125) {
    session.isScratching = false;
    session.lastSamplePoint = null;
    session.antiSkipNotice = 'Gerakan terlalu melompat! Lanjutkan dari titik terakhir.';
    session.antiSkipUntilMs = nowMs + 1500;
    events.antiSkip = true;
    return events;
  }

  const dtSec = Math.max(0.012, (nowMs - (session.lastSampleAtMs || nowMs - 16)) / 1000);
  const speed = moveDist / dtSec;
  const diff = session.diffConfig;

  const substeps = Math.max(1, Math.min(12, Math.ceil(moveDist / 7)));
  const dtSub = dtSec / substeps;

  session.speedWarning = speed > diff.speedLimit;
  if (session.speedWarning && !session.practiceNoCrack) {
    const excessRatio = (speed - diff.speedLimit) / 180;
    const speedDamage = Math.min(12, excessRatio * diff.speedPenalty * dtSec * 22);
    const res = applyCarveDamage(session.damage, speedDamage, {
      point,
      countMistake: nowMs - session.lastMistakeAtMs > 550,
      nowMs,
    });
    if (res.damageState.mistakes > 0 && nowMs - session.lastMistakeAtMs > 550) {
      session.lastMistakeAtMs = nowMs;
    }
    if (res.newCrack) events.crack = true;
    if (res.shatteredNow) {
      session.phase = 'shattered';
      session.failReason = 'shattered';
      session.isScratching = false;
      spawnCrumbs(session, point, 26, true);
      events.shattered = true;
      return events;
    }
  }

  for (let s = 1; s <= substeps; s += 1) {
    const t = s / substeps;
    const subPt = {
      x: prev.x + (point.x - prev.x) * t,
      y: prev.y + (point.y - prev.y) * t,
    };

    const candidate = findNextTargetStep(session, subPt);
    session.totalSamples += 1;

    if (candidate.dist <= diff.tolerance) {
      session.inBoundsSamples += 1;
      session.offPathActive = false;

      if (candidate.steps > 0) {
        for (let k = 1; k <= candidate.steps; k += 1) {
          const markIdx = wrapIndex(session.headIndex + candidate.dir * k, session.pointCount);
          if (session.visited[markIdx] === 0) {
            session.visited[markIdx] = 1;
            session.carvedCount += 1;
          }
        }
        session.headIndex = candidate.idx;
        if (session.dir === 0 && session.carvedCount >= 3) {
          session.dir = candidate.dir;
        }
        const ptOnPath = session.geometry.points[session.headIndex];
        session.lastValidPoint = { x: ptOnPath.x, y: ptOnPath.y };
        if (s === substeps) {
          spawnCrumbs(session, subPt, 2, false);
          events.crumb = true;
        }
      }

      if (
        session.carvedCount >= Math.ceil(session.pointCount * 0.98) &&
        forwardStepDistance(session.headIndex, 0, session.dir || 1, session.pointCount) <= 6
      ) {
        // Fill final remaining tiny cap
        for (let i = 0; i < session.pointCount; i += 1) session.visited[i] = 1;
        session.carvedCount = session.pointCount;
        markCompleted(session);
        events.completed = true;
        break;
      }
    } else {
      // Check if user jumped far ahead on another part of the shape
      const global = findGlobalNearest(session, subPt);
      const aheadDist = forwardStepDistance(session.headIndex, global.idx, session.dir || 1, session.pointCount);
      if (global.dist <= diff.tolerance && aheadDist > 12 && aheadDist < session.pointCount - 10) {
        session.antiSkipNotice = 'Jangan melompati jalur! Ikuti garis secara berurutan.';
        session.antiSkipUntilMs = nowMs + 1400;
        events.antiSkip = true;
      }

      session.offPathActive = true;
      if (!session.practiceNoCrack) {
        const devFactor = Math.min(2.6, Math.max(0.45, (candidate.dist - diff.tolerance) / diff.tolerance));
        const rawDmg = diff.offPathDamage * devFactor * dtSub * 1.15;
        const isNewMistake = nowMs - session.lastMistakeAtMs > 460;
        if (isNewMistake) session.lastMistakeAtMs = nowMs;
        const res = applyCarveDamage(session.damage, rawDmg, {
          point: subPt,
          countMistake: isNewMistake,
          nowMs,
        });
        if (res.newCrack) events.crack = true;
        if (res.shatteredNow) {
          session.phase = 'shattered';
          session.failReason = 'shattered';
          session.isScratching = false;
          spawnCrumbs(session, subPt, 28, true);
          events.shattered = true;
          break;
        }
      } else if (nowMs - session.lastMistakeAtMs > 460) {
        session.lastMistakeAtMs = nowMs;
        session.damage.mistakes += 1;
      }
    }
  }

  session.lastSamplePoint = { x: point.x, y: point.y };
  session.lastSampleAtMs = nowMs;
  return events;
}

export function tickSession(session, dtSec) {
  if (!session) return { timeout: false, extractedDone: false };
  const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));

  decayShake(session.damage, dt);

  // Update sugar particles
  for (let i = session.particles.length - 1; i >= 0; i -= 1) {
    const p = session.particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      session.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 210 * dt;
  }

  if (session.phase === 'carving') {
    session.elapsedSec += dt;
    if (session.timeLimitSec > 0) {
      session.timeRemainingSec = Math.max(0, session.timeRemainingSec - dt);
      if (session.timeRemainingSec <= 0) {
        session.phase = 'timeout';
        session.failReason = 'timeout';
        session.isScratching = false;
        session.scoreSummary = computePpoppiScore({ completed: false });
        return { timeout: true, extractedDone: false };
      }
    }
  } else if (session.phase === 'extracting') {
    session.extractionProgress = Math.min(1, session.extractionProgress + dt * 1.15);
    if (session.extractionProgress >= 1) {
      session.phase = 'extracted';
      return { timeout: false, extractedDone: true };
    }
  }

  return { timeout: false, extractedDone: false };
}
