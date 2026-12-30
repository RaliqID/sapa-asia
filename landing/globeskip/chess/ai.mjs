import {
  applyMove,
  findKing,
  getLegalMoves,
  getTerminalResult,
  isInCheck,
  opposite,
  uciOf,
} from './engine.mjs';

const MAT_CP = Object.freeze({ p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 });
const MATE_SCORE = 30000;

// Piece-square tables oriented from White's perspective (index 0 = a8, index 63 = h1)
const PST_PAWN = [
  0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
  5,  5, 10, 27, 27, 10,  5,  5,
  0,  0,  0, 22, 22,  0,  0,  0,
  5, -5,-10,  0,  0,-10, -5,  5,
  5, 10, 10,-20,-20, 10, 10,  5,
  0,  0,  0,  0,  0,  0,  0,  0,
];
const PST_KNIGHT = [
 -50,-40,-30,-30,-30,-30,-40,-50,
 -40,-20,  0,  0,  0,  0,-20,-40,
 -30,  0, 10, 15, 15, 10,  0,-30,
 -30,  5, 15, 20, 20, 15,  5,-30,
 -30,  0, 15, 20, 20, 15,  0,-30,
 -30,  5, 10, 15, 15, 10,  5,-30,
 -40,-20,  0,  5,  5,  0,-20,-40,
 -50,-40,-30,-30,-30,-30,-40,-50,
];
const PST_BISHOP = [
 -20,-10,-10,-10,-10,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5, 10, 10,  5,  0,-10,
 -10,  5,  5, 10, 10,  5,  5,-10,
 -10,  0, 10, 10, 10, 10,  0,-10,
 -10, 10, 10, 10, 10, 10, 10,-10,
 -10,  5,  0,  0,  0,  0,  5,-10,
 -20,-10,-10,-10,-10,-10,-10,-20,
];
const PST_ROOK = [
  0,  0,  0,  0,  0,  0,  0,  0,
  5, 10, 10, 10, 10, 10, 10,  5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
 -5,  0,  0,  0,  0,  0,  0, -5,
  0,  0,  0,  5,  5,  0,  0,  0,
];
const PST_QUEEN = [
 -20,-10,-10, -5, -5,-10,-10,-20,
 -10,  0,  0,  0,  0,  0,  0,-10,
 -10,  0,  5,  5,  5,  5,  0,-10,
  -5,  0,  5,  5,  5,  5,  0, -5,
   0,  0,  5,  5,  5,  5,  0, -5,
 -10,  5,  5,  5,  5,  5,  0,-10,
 -10,  0,  5,  0,  0,  0,  0,-10,
 -20,-10,-10, -5, -5,-10,-10,-20,
];
const PST_KING_MID = [
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -30,-40,-40,-50,-50,-40,-40,-30,
 -20,-30,-30,-40,-40,-30,-30,-20,
 -10,-20,-20,-20,-20,-20,-20,-10,
  20, 20,  0,  0,  0,  0, 20, 20,
  20, 30, 10,  0,  0, 10, 30, 20,
];
const PST_KING_END = [
 -50,-40,-30,-20,-20,-30,-40,-50,
 -30,-20,-10,  0,  0,-10,-20,-30,
 -30,-10, 20, 30, 30, 20,-10,-30,
 -30,-10, 30, 40, 40, 30,-10,-30,
 -30,-10, 30, 40, 40, 30,-10,-30,
 -30,-10, 20, 30, 30, 20,-10,-30,
 -30,-30,  0,  0,  0,  0,-30,-30,
 -50,-30,-30,-30,-30,-30,-30,-50,
];

function pstValue(kind, sq, color, isEndgame) {
  const idx = color === 'w' ? sq : ((7 - Math.floor(sq / 8)) * 8 + (sq % 8));
  if (kind === 'p') return PST_PAWN[idx];
  if (kind === 'n') return PST_KNIGHT[idx];
  if (kind === 'b') return PST_BISHOP[idx];
  if (kind === 'r') return PST_ROOK[idx];
  if (kind === 'q') return PST_QUEEN[idx];
  return isEndgame ? PST_KING_END[idx] : PST_KING_MID[idx];
}

export function evaluatePosition(state, styleWeights = null) {
  const board = state.board;
  let nonPawnMaterial = 0;
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (p && p[1] !== 'p' && p[1] !== 'k') nonPawnMaterial += MAT_CP[p[1]];
  }
  const isEndgame = nonPawnMaterial <= 2600;
  const posMult = styleWeights ? (0.75 + styleWeights.positionalPreference * 0.65) : 1;
  const endBonus = styleWeights && isEndgame ? Math.round(styleWeights.endgamePreference * 20) : 0;

  let score = 0;
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p) continue;
    const color = p[0];
    const kind = p[1];
    const val = MAT_CP[kind] + Math.round(pstValue(kind, i, color, isEndgame) * posMult);
    score += color === 'w' ? val : -val;
  }

  // Slight bishop pair bonus
  let wb = 0;
  let bb = 0;
  for (let i = 0; i < 64; i += 1) {
    if (board[i] === 'wb') wb += 1;
    else if (board[i] === 'bb') bb += 1;
  }
  if (wb >= 2) score += 28;
  if (bb >= 2) score -= 28;

  if (endBonus) {
    const wk = findKing(board, 'w');
    const bk = findKing(board, 'b');
    if (wk >= 0 && bk >= 0) {
      const wDist = Math.abs(Math.floor(wk / 8) - 3.5) + Math.abs((wk % 8) - 3.5);
      const bDist = Math.abs(Math.floor(bk / 8) - 3.5) + Math.abs((bk % 8) - 3.5);
      score += Math.round((bDist - wDist) * (endBonus / 6));
    }
  }

  return score;
}

function orderMoves(moves, board) {
  return moves.slice().sort((a, b) => {
    const scoreOf = (m) => {
      let s = 0;
      if (m.captured) s += 10 * MAT_CP[m.captured[1]] - MAT_CP[m.piece[1]];
      if (m.promotion) s += MAT_CP[m.promotion];
      if (m.castle) s += 80;
      const to = board[m.to];
      if (to) s += 20;
      return s;
    };
    return scoreOf(b) - scoreOf(a);
  });
}

function styleBiasForMove(state, nextState, move, botColor, styleWeights) {
  if (!styleWeights) return 0;
  let bias = 0;
  if (move.captured) bias += Math.round((styleWeights.tacticalPreference - 0.4) * 18);
  if (isInCheck(nextState.board, opposite(botColor))) {
    bias += Math.round(styleWeights.aggression * 24 + styleWeights.initiativePreference * 12);
  }
  if (move.castle) bias += Math.round((styleWeights.positionalPreference - 0.3) * 18);
  if (move.captured && move.piece[1] === move.captured[1]) {
    const mat = evaluatePosition(state);
    const ahead = botColor === 'w' ? mat > 120 : mat < -120;
    if (ahead) bias += Math.round(styleWeights.simplificationPreference * 22);
    else bias -= Math.round((1 - styleWeights.simplificationPreference) * 10);
  }
  return bias;
}

function negamax(state, depth, alpha, beta, colorSign, deadline) {
  const term = getTerminalResult(state);
  if (term) {
    if (term.winner === null) return 0;
    return term.winner === (colorSign > 0 ? 'w' : 'b') ? MATE_SCORE + depth : -(MATE_SCORE + depth);
  }
  if (depth === 0 || (deadline && Date.now() > deadline)) {
    return colorSign * evaluatePosition(state);
  }
  const moves = orderMoves(getLegalMoves(state), state.board);
  let best = -Infinity;
  for (const move of moves) {
    const next = applyMove(state, move);
    if (!next) continue;
    const val = -negamax(next, depth - 1, -beta, -alpha, -colorSign, deadline);
    if (val > best) best = val;
    if (val > alpha) alpha = val;
    if (alpha >= beta) break;
    if (deadline && Date.now() > deadline) break;
  }
  return best === -Infinity ? colorSign * evaluatePosition(state) : best;
}

export function pickBotMove(state, botProfile = null, rng = Math.random, maxMs = 450) {
  const legal = orderMoves(getLegalMoves(state), state.board);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const depth = Math.max(1, Math.min(3, botProfile?.depth ?? 2));
  const randomness = botProfile?.randomness ?? 20;
  const styleWeights = botProfile?.style ?? null;
  const botColor = state.turn;
  const colorSign = botColor === 'w' ? 1 : -1;
  const deadline = Date.now() + maxMs;

  const scored = [];
  for (const move of legal) {
    const next = applyMove(state, move);
    if (!next) continue;
    let score = -negamax(next, depth - 1, -Infinity, Infinity, -colorSign, deadline);
    score += styleBiasForMove(state, next, move, botColor, styleWeights);
    scored.push({ move, score, uci: uciOf(move) });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored[0].score;
  // Never miss a forced checkmate when selecting with style variance
  if (top >= MATE_SCORE - 10 || randomness <= 0) return scored[0].move;
  const band = scored.filter((item) => top - item.score <= randomness);
  const pick = band[Math.floor(rng() * band.length)] || scored[0];
  return pick.move;
}

export function getHintMove(state) {
  return pickBotMove(state, { depth: 3, randomness: 0, style: null }, () => 0, 380);
}
