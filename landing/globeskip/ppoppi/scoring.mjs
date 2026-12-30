import { SCORE_CONFIG } from './data.mjs';

export function computePpoppiScore({
  completed = false,
  accuracyPct = 0,
  integrityPct = 0,
  elapsedSec = 0,
  parTimeSec = 24,
  mistakes = 0,
  difficultyMultiplier = 1,
  practiceNoCrack = false,
} = {}) {
  if (!completed) {
    return {
      base: 0,
      accuracyBonus: 0,
      integrityBonus: 0,
      timeBonus: 0,
      mistakePenalty: 0,
      total: 0,
      stars: 0,
      coins: 10,
      xp: 15,
    };
  }

  const acc = Math.max(0, Math.min(100, Number(accuracyPct) || 0));
  const integrity = practiceNoCrack ? 100 : Math.max(0, Math.min(100, Number(integrityPct) || 0));
  const elapsed = Math.max(0.5, Number(elapsedSec) || parTimeSec);
  const par = Math.max(5, Number(parTimeSec) || 24);

  const base = SCORE_CONFIG.baseSuccess;
  const accuracyBonus = Math.round((acc / 100) * SCORE_CONFIG.maxAccuracyBonus);
  const integrityBonus = Math.round((integrity / 100) * SCORE_CONFIG.maxIntegrityBonus);

  // Full time bonus when <= parTimeSec; tapers smoothly down to 0 at 2.5x parTimeSec
  const timeRatio = elapsed <= par ? 1 : Math.max(0, 1 - (elapsed - par) / (par * 1.5));
  const timeBonus = Math.round(timeRatio * SCORE_CONFIG.maxTimeBonus);

  const mistakePenalty = Math.max(0, Math.floor(mistakes) * SCORE_CONFIG.mistakePenalty);
  const rawTotal = Math.max(0, base + accuracyBonus + integrityBonus + timeBonus - mistakePenalty);
  const total = Math.round(rawTotal * Math.max(1, Number(difficultyMultiplier) || 1));

  const stars =
    rawTotal >= SCORE_CONFIG.starThresholds.three
      ? 3
      : rawTotal >= SCORE_CONFIG.starThresholds.two
        ? 2
        : 1;

  const coins = 25 + stars * 18 + Math.round(integrity / 10);
  const xp = 40 + stars * 25 + Math.round(accuracyBonus / 20);

  return {
    base,
    accuracyBonus,
    integrityBonus,
    timeBonus,
    mistakePenalty,
    total,
    stars,
    coins,
    xp,
  };
}
