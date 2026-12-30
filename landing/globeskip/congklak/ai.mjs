import { getLegalMoves, isLegalMove, simulateMove } from './engine.mjs';

export const HARD_SEARCH_DEPTH = 5;

function pitSeeds(pits, player) {
  let sum = 0;
  const start = player === 0 ? 0 : 7;
  for (let i = start; i < start + 7; i += 1) sum += pits[i];
  return sum;
}

function terminalScore(state, rootPlayer) {
  if (state.winner === rootPlayer) return 100000 + (state.stores[rootPlayer] - state.stores[1 - rootPlayer]);
  if (state.winner === 'draw') return 0;
  return -100000 + (state.stores[rootPlayer] - state.stores[1 - rootPlayer]);
}

export function evaluateState(state, rootPlayer) {
  if (state.finished) return terminalScore(state, rootPlayer);
  const opponent = 1 - rootPlayer;
  const storeDiff = state.stores[rootPlayer] - state.stores[opponent];
  const pitDiff = pitSeeds(state.pits, rootPlayer) - pitSeeds(state.pits, opponent);
  return storeDiff * 10 + pitDiff * 1.2;
}

function moveScore(before, after, player) {
  if (after.finished) {
    if (after.winner === player) return 10000 + (after.stores[player] - after.stores[1 - player]);
    if (after.winner === 'draw') return 0;
    return -10000;
  }
  const storeGain = after.stores[player] - before.stores[player];
  const capture = after.captures[player] - (before.captures?.[player] ?? 0);
  const extra = after.turn === player ? 1 : 0;
  const pitDiff = pitSeeds(after.pits, player) - pitSeeds(after.pits, 1 - player);
  return storeGain * 10 + capture * 2 + extra * 6 + pitDiff * 0.8;
}

function orderedChildren(state) {
  const player = state.turn;
  const children = [];
  for (const pit of getLegalMoves(state)) {
    const after = simulateMove(state, pit);
    children.push({ pit, after, quick: moveScore(state, after, player) });
  }
  children.sort((a, b) => b.quick - a.quick);
  return children;
}

function minimax(state, depth, alpha, beta, rootPlayer) {
  if (state.finished) return terminalScore(state, rootPlayer);
  if (depth <= 0) return evaluateState(state, rootPlayer);
  const children = orderedChildren(state);
  if (!children.length) return terminalScore(state, rootPlayer);
  const maximizing = state.turn === rootPlayer;
  if (maximizing) {
    let best = -Infinity;
    for (const child of children) {
      const value = minimax(child.after, depth - 1, alpha, beta, rootPlayer);
      if (value > best) best = value;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const child of children) {
    const value = minimax(child.after, depth - 1, alpha, beta, rootPlayer);
    if (value < best) best = value;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

function pickEasy(legal, rng) {
  const index = Math.min(legal.length - 1, Math.max(0, Math.floor(rng() * legal.length)));
  return legal[index];
}

function pickMedium(state, legal) {
  const player = state.turn;
  let best = legal[0];
  let bestScore = -Infinity;
  for (const pit of legal) {
    const after = simulateMove(state, pit);
    const score = moveScore(state, after, player);
    if (score > bestScore) {
      bestScore = score;
      best = pit;
    }
  }
  return best;
}

function pickHard(state, legal) {
  const player = state.turn;
  const children = orderedChildren(state);
  let best = legal[0];
  let bestScore = -Infinity;
  let alpha = -Infinity;
  for (const child of children) {
    const value = minimax(child.after, HARD_SEARCH_DEPTH - 1, alpha, Infinity, player);
    if (value > bestScore) {
      bestScore = value;
      best = child.pit;
    }
    if (value > alpha) alpha = value;
  }
  return best;
}

export function chooseAiMove(state, difficulty = 'medium', rng = Math.random) {
  const legal = getLegalMoves(state);
  if (!legal.length) return null;
  const roll = typeof rng === 'function' ? rng : Math.random;
  if (difficulty === 'easy') return pickEasy(legal, roll);
  if (difficulty === 'hard') return pickHard(state, legal);
  return pickMedium(state, legal);
}

export function validateAiMove(state, pit) {
  return isLegalMove(state, pit);
}
