export const DEFAULT_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PIECE_VALUES = Object.freeze({ p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 });
export const PROMOTION_KINDS = Object.freeze(['q', 'r', 'b', 'n']);

const FILES = 'abcdefgh';
const KNIGHT_DELTAS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const QUEEN_DIRS = [...BISHOP_DIRS, ...ROOK_DIRS];
const KING_DELTAS = QUEEN_DIRS;

export function squareName(idx) {
  const r = Math.floor(idx / 8);
  const f = idx % 8;
  return `${FILES[f]}${8 - r}`;
}

export function squareIndex(name) {
  if (typeof name !== 'string' || name.length !== 2) return -1;
  const f = FILES.indexOf(name[0]);
  const rank = Number(name[1]);
  if (f < 0 || !Number.isInteger(rank) || rank < 1 || rank > 8) return -1;
  return (8 - rank) * 8 + f;
}

export function opposite(color) {
  return color === 'w' ? 'b' : 'w';
}

function positionKeyOf(board, turn, castling, ep) {
  return `${board.map((p) => p || '.').join('')}|${turn}|${castling || '-'}|${ep >= 0 ? ep : '-'}`;
}

export function fromFen(fen = DEFAULT_FEN) {
  const parts = String(fen).trim().split(/\s+/);
  if (parts.length < 4) throw new Error(`Invalid FEN: ${fen}`);
  const board = new Array(64).fill(null);
  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error(`Invalid FEN ranks: ${fen}`);
  for (let r = 0; r < 8; r += 1) {
    let f = 0;
    for (const ch of rows[r]) {
      if (ch >= '1' && ch <= '8') {
        f += Number(ch);
      } else {
        const lower = ch.toLowerCase();
        if (!'pnbrqk'.includes(lower) || f > 7) throw new Error(`Invalid FEN piece: ${ch}`);
        board[r * 8 + f] = ch === lower ? `b${lower}` : `w${lower}`;
        f += 1;
      }
    }
    if (f !== 8) throw new Error(`Invalid FEN rank width: ${rows[r]}`);
  }
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const castling = parts[2] && parts[2] !== '-' ? parts[2] : '';
  const ep = parts[3] && parts[3] !== '-' ? squareIndex(parts[3]) : -1;
  const halfmove = Math.max(0, Number(parts[4]) || 0);
  const fullmove = Math.max(1, Number(parts[5]) || 1);
  const key = positionKeyOf(board, turn, castling, ep);
  return {
    board,
    turn,
    castling,
    ep,
    halfmove,
    fullmove,
    history: [],
    positionCounts: { [key]: 1 },
    captured: { w: [], b: [] },
    lastMove: null,
    forcedResult: null,
  };
}

export function toFen(state) {
  const rows = [];
  for (let r = 0; r < 8; r += 1) {
    let empty = 0;
    let row = '';
    for (let f = 0; f < 8; f += 1) {
      const p = state.board[r * 8 + f];
      if (!p) {
        empty += 1;
      } else {
        if (empty > 0) {
          row += empty;
          empty = 0;
        }
        row += p[0] === 'w' ? p[1].toUpperCase() : p[1];
      }
    }
    if (empty > 0) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} ${state.turn} ${state.castling || '-'} ${state.ep >= 0 ? squareName(state.ep) : '-'} ${state.halfmove} ${state.fullmove}`;
}

export function findKing(board, color) {
  const target = `${color}k`;
  for (let i = 0; i < 64; i += 1) {
    if (board[i] === target) return i;
  }
  return -1;
}

export function isSquareAttacked(board, sq, byColor) {
  const r = Math.floor(sq / 8);
  const f = sq % 8;

  // Pawn attacks
  const pawnRow = byColor === 'w' ? r + 1 : r - 1;
  if (pawnRow >= 0 && pawnRow < 8) {
    const pawn = `${byColor}p`;
    if (f > 0 && board[pawnRow * 8 + (f - 1)] === pawn) return true;
    if (f < 7 && board[pawnRow * 8 + (f + 1)] === pawn) return true;
  }

  // Knight attacks
  const knight = `${byColor}n`;
  for (const [dr, df] of KNIGHT_DELTAS) {
    const nr = r + dr;
    const nf = f + df;
    if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && board[nr * 8 + nf] === knight) return true;
  }

  // King attacks
  const king = `${byColor}k`;
  for (const [dr, df] of KING_DELTAS) {
    const nr = r + dr;
    const nf = f + df;
    if (nr >= 0 && nr < 8 && nf >= 0 && nf < 8 && board[nr * 8 + nf] === king) return true;
  }

  // Bishop / Queen diagonals
  const bishop = `${byColor}b`;
  const queen = `${byColor}q`;
  for (const [dr, df] of BISHOP_DIRS) {
    let nr = r + dr;
    let nf = f + df;
    while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
      const p = board[nr * 8 + nf];
      if (p) {
        if (p === bishop || p === queen) return true;
        break;
      }
      nr += dr;
      nf += df;
    }
  }

  // Rook / Queen orthogonals
  const rook = `${byColor}r`;
  for (const [dr, df] of ROOK_DIRS) {
    let nr = r + dr;
    let nf = f + df;
    while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
      const p = board[nr * 8 + nf];
      if (p) {
        if (p === rook || p === queen) return true;
        break;
      }
      nr += dr;
      nf += df;
    }
  }

  return false;
}

export function isInCheck(board, color) {
  const k = findKing(board, color);
  if (k < 0) return false;
  return isSquareAttacked(board, k, opposite(color));
}

function generatePseudoMoves(state) {
  const { board, turn, castling, ep } = state;
  const moves = [];
  const foe = opposite(turn);
  const dir = turn === 'w' ? -1 : 1;
  const startRank = turn === 'w' ? 6 : 1;
  const promoRank = turn === 'w' ? 0 : 7;

  const pushMove = (from, to, opts = {}) => {
    moves.push({
      from,
      to,
      piece: board[from],
      captured: opts.captured ?? board[to] ?? null,
      promotion: opts.promotion ?? null,
      enPassant: Boolean(opts.enPassant),
      castle: opts.castle ?? null,
    });
  };

  for (let from = 0; from < 64; from += 1) {
    const p = board[from];
    if (!p || p[0] !== turn) continue;
    const kind = p[1];
    const r = Math.floor(from / 8);
    const f = from % 8;

    if (kind === 'p') {
      const nr = r + dir;
      if (nr >= 0 && nr < 8) {
        const fwd = nr * 8 + f;
        if (!board[fwd]) {
          if (nr === promoRank) {
            for (const pr of PROMOTION_KINDS) pushMove(from, fwd, { promotion: pr });
          } else {
            pushMove(from, fwd);
            if (r === startRank) {
              const fwd2 = (r + dir * 2) * 8 + f;
              if (!board[fwd2]) pushMove(from, fwd2);
            }
          }
        }
        for (const df of [-1, 1]) {
          const nf = f + df;
          if (nf < 0 || nf > 7) continue;
          const cap = nr * 8 + nf;
          if (board[cap] && board[cap][0] === foe) {
            if (nr === promoRank) {
              for (const pr of PROMOTION_KINDS) pushMove(from, cap, { promotion: pr });
            } else {
              pushMove(from, cap);
            }
          } else if (cap === ep) {
            pushMove(from, cap, { enPassant: true, captured: `${foe}p` });
          }
        }
      }
    } else if (kind === 'n') {
      for (const [dr, df] of KNIGHT_DELTAS) {
        const nr = r + dr;
        const nf = f + df;
        if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
        const to = nr * 8 + nf;
        if (!board[to] || board[to][0] === foe) pushMove(from, to);
      }
    } else if (kind === 'b' || kind === 'r' || kind === 'q') {
      const dirs = kind === 'b' ? BISHOP_DIRS : kind === 'r' ? ROOK_DIRS : QUEEN_DIRS;
      for (const [dr, df] of dirs) {
        let nr = r + dr;
        let nf = f + df;
        while (nr >= 0 && nr < 8 && nf >= 0 && nf < 8) {
          const to = nr * 8 + nf;
          if (!board[to]) {
            pushMove(from, to);
          } else {
            if (board[to][0] === foe) pushMove(from, to);
            break;
          }
          nr += dr;
          nf += df;
        }
      }
    } else if (kind === 'k') {
      for (const [dr, df] of KING_DELTAS) {
        const nr = r + dr;
        const nf = f + df;
        if (nr < 0 || nr > 7 || nf < 0 || nf > 7) continue;
        const to = nr * 8 + nf;
        if (!board[to] || board[to][0] === foe) pushMove(from, to);
      }
      // Castling
      if (turn === 'w' && from === 60) {
        if (castling.includes('K') && !board[61] && !board[62] && board[63] === 'wr') {
          if (!isSquareAttacked(board, 60, 'b') && !isSquareAttacked(board, 61, 'b') && !isSquareAttacked(board, 62, 'b')) {
            pushMove(60, 62, { castle: 'K' });
          }
        }
        if (castling.includes('Q') && !board[59] && !board[58] && !board[57] && board[56] === 'wr') {
          if (!isSquareAttacked(board, 60, 'b') && !isSquareAttacked(board, 59, 'b') && !isSquareAttacked(board, 58, 'b')) {
            pushMove(60, 58, { castle: 'Q' });
          }
        }
      } else if (turn === 'b' && from === 4) {
        if (castling.includes('k') && !board[5] && !board[6] && board[7] === 'br') {
          if (!isSquareAttacked(board, 4, 'w') && !isSquareAttacked(board, 5, 'w') && !isSquareAttacked(board, 6, 'w')) {
            pushMove(4, 6, { castle: 'k' });
          }
        }
        if (castling.includes('q') && !board[3] && !board[2] && !board[1] && board[0] === 'br') {
          if (!isSquareAttacked(board, 4, 'w') && !isSquareAttacked(board, 3, 'w') && !isSquareAttacked(board, 2, 'w')) {
            pushMove(4, 2, { castle: 'q' });
          }
        }
      }
    }
  }

  return moves;
}

function applyRawMove(board, move) {
  const next = board.slice();
  const color = move.piece[0];
  next[move.from] = null;
  if (move.enPassant) {
    const capSq = color === 'w' ? move.to + 8 : move.to - 8;
    next[capSq] = null;
  }
  next[move.to] = move.promotion ? `${color}${move.promotion}` : move.piece;
  if (move.castle === 'K') { next[63] = null; next[61] = 'wr'; }
  else if (move.castle === 'Q') { next[56] = null; next[59] = 'wr'; }
  else if (move.castle === 'k') { next[7] = null; next[5] = 'br'; }
  else if (move.castle === 'q') { next[0] = null; next[3] = 'br'; }
  return next;
}

function updateCastling(castling, move) {
  if (!castling) return '';
  let c = castling;
  if (move.from === 60 || move.to === 60) c = c.replace(/[KQ]/g, '');
  if (move.from === 4 || move.to === 4) c = c.replace(/[kq]/g, '');
  if (move.from === 63 || move.to === 63) c = c.replace('K', '');
  if (move.from === 56 || move.to === 56) c = c.replace('Q', '');
  if (move.from === 7 || move.to === 7) c = c.replace('k', '');
  if (move.from === 0 || move.to === 0) c = c.replace('q', '');
  return c;
}

export function getLegalMoves(state) {
  if (state.forcedResult) return [];
  const pseudo = generatePseudoMoves(state);
  const legal = [];
  for (const m of pseudo) {
    const nextBoard = applyRawMove(state.board, m);
    if (!isInCheck(nextBoard, state.turn)) legal.push(m);
  }
  return legal;
}

export function getLegalMovesFrom(state, fromIdx) {
  return getLegalMoves(state).filter((m) => m.from === fromIdx);
}

export function uciOf(move) {
  return `${squareName(move.from)}${squareName(move.to)}${move.promotion || ''}`;
}

function formatSan(state, move, allLegal, nextBoard, nextTurn) {
  let san = '';
  if (move.castle === 'K' || move.castle === 'k') {
    san = 'O-O';
  } else if (move.castle === 'Q' || move.castle === 'q') {
    san = 'O-O-O';
  } else {
    const kind = move.piece[1];
    if (kind === 'p') {
      if (move.captured) san += `${FILES[move.from % 8]}x`;
      san += squareName(move.to);
      if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
    } else {
      san += kind.toUpperCase();
      const peers = allLegal.filter((o) => o !== move && o.piece === move.piece && o.to === move.to);
      if (peers.length > 0) {
        const sameFile = peers.some((o) => o.from % 8 === move.from % 8);
        const sameRank = peers.some((o) => Math.floor(o.from / 8) === Math.floor(move.from / 8));
        if (!sameFile) san += FILES[move.from % 8];
        else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
        else san += squareName(move.from);
      }
      if (move.captured) san += 'x';
      san += squareName(move.to);
    }
  }
  if (isInCheck(nextBoard, nextTurn)) {
    const dummy = {
      board: nextBoard,
      turn: nextTurn,
      castling: updateCastling(state.castling, move),
      ep: -1,
      forcedResult: null,
    };
    const replies = getLegalMoves(dummy);
    san += replies.length === 0 ? '#' : '+';
  }
  return san;
}

export function applyMove(state, moveOrUci) {
  const allLegal = getLegalMoves(state);
  const move = typeof moveOrUci === 'string'
    ? allLegal.find((m) => uciOf(m) === moveOrUci.toLowerCase())
    : allLegal.find((m) => m.from === moveOrUci.from && m.to === moveOrUci.to && (m.promotion || null) === (moveOrUci.promotion || null));
  if (!move) return null;

  const nextBoard = applyRawMove(state.board, move);
  const nextTurn = opposite(state.turn);
  const nextCastling = updateCastling(state.castling, move);
  const isDoublePawn = move.piece[1] === 'p' && Math.abs(move.to - move.from) === 16;
  const nextEp = isDoublePawn ? (move.from + move.to) / 2 : -1;
  const nextHalfmove = (move.piece[1] === 'p' || move.captured) ? 0 : state.halfmove + 1;
  const nextFullmove = state.turn === 'b' ? state.fullmove + 1 : state.fullmove;
  const san = formatSan(state, move, allLegal, nextBoard, nextTurn);
  const key = positionKeyOf(nextBoard, nextTurn, nextCastling, nextEp);
  const nextCounts = { ...state.positionCounts, [key]: (state.positionCounts[key] || 0) + 1 };
  const captured = {
    w: state.captured.w.slice(),
    b: state.captured.b.slice(),
  };
  if (move.captured) {
    captured[state.turn].push(move.captured[1]);
  }
  const uci = uciOf(move);
  return {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    ep: nextEp,
    halfmove: nextHalfmove,
    fullmove: nextFullmove,
    history: [
      ...state.history,
      {
        san,
        uci,
        from: move.from,
        to: move.to,
        piece: move.piece,
        captured: move.captured,
        promotion: move.promotion,
        color: state.turn,
      },
    ],
    positionCounts: nextCounts,
    captured,
    lastMove: { from: move.from, to: move.to },
    forcedResult: null,
  };
}

export function isInsufficientMaterial(board) {
  const pieces = [];
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (p && p[1] !== 'k') pieces.push({ piece: p, sq: i });
  }
  if (pieces.length === 0) return true;
  if (pieces.length === 1) {
    const kind = pieces[0].piece[1];
    return kind === 'b' || kind === 'n';
  }
  if (pieces.length === 2 && pieces[0].piece[1] === 'b' && pieces[1].piece[1] === 'b') {
    const c0 = (Math.floor(pieces[0].sq / 8) + (pieces[0].sq % 8)) % 2;
    const c1 = (Math.floor(pieces[1].sq / 8) + (pieces[1].sq % 8)) % 2;
    return c0 === c1;
  }
  return false;
}

export function getTerminalResult(state) {
  if (state.forcedResult) return state.forcedResult;
  const legal = getLegalMoves(state);
  if (legal.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return { winner: opposite(state.turn), kind: 'checkmate', reason: 'checkmate' };
    }
    return { winner: null, kind: 'stalemate', reason: 'stalemate' };
  }
  if (isInsufficientMaterial(state.board)) {
    return { winner: null, kind: 'draw-insufficient-material', reason: 'insufficient material' };
  }
  if (state.halfmove >= 100) {
    return { winner: null, kind: 'draw-fifty-move', reason: 'fifty-move rule' };
  }
  const key = positionKeyOf(state.board, state.turn, state.castling, state.ep);
  if ((state.positionCounts[key] || 0) >= 3) {
    return { winner: null, kind: 'draw-threefold', reason: 'threefold repetition' };
  }
  return null;
}

export function getMaterialSummary(board) {
  let w = 0;
  let b = 0;
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p) continue;
    if (p[0] === 'w') w += PIECE_VALUES[p[1]] || 0;
    else b += PIECE_VALUES[p[1]] || 0;
  }
  return { w, b, diff: w - b };
}
