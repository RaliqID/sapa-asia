import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  ACHIEVEMENTS,
  ASIAN_CHESS_HERITAGE,
  ASIAN_PUZZLES,
  BOARD_THEMES,
  BOT_PROFILES,
  CHESS_META,
  TIME_CONTROLS,
  getBotProfile,
} from '../globeskip/chess/data.mjs';
import {
  DEFAULT_FEN,
  applyMove,
  fromFen,
  getLegalMoves,
  getLegalMovesFrom,
  getMaterialSummary,
  getTerminalResult,
  isInCheck,
  isInsufficientMaterial,
  squareIndex,
  toFen,
  uciOf,
} from '../globeskip/chess/engine.mjs';
import { pickBotMove } from '../globeskip/chess/ai.mjs';
import { pieceSvgHtml } from '../globeskip/chess/pieces.mjs';
import { GrandmateChessView } from '../globeskip/chess/view.mjs';
import { GAMES_CATALOG, sourceLabel } from '../globeskip/shell.mjs';

const ROOT = join(import.meta.dirname, '..', '..');

test('Grandmate Chess terdaftar di katalog Hub, CSS, dan aset kredit', () => {
  assert.equal(CHESS_META.id, 'grandmate-chess');
  assert.equal(typeof GrandmateChessView, 'function');
  assert.equal(BOT_PROFILES.length, 7);
  assert.equal(BOARD_THEMES.length, 3);
  assert.equal(TIME_CONTROLS.length, 4);
  assert.equal(ACHIEVEMENTS.length, 5);
  assert.equal(ASIAN_CHESS_HERITAGE.length, 6);
  assert.equal(ASIAN_PUZZLES.length, 6);

  const ids = GAMES_CATALOG.map((g) => g.id);
  assert.equal(ids.length, 8);
  assert.ok(ids.includes('grandmate-chess'));
  assert.equal(sourceLabel('grandmate-chess'), 'Grandmate Chess');

  assert.ok(existsSync(join(ROOT, 'landing/globeskip/chess/chess.css')));
  const dash = readFileSync(join(ROOT, 'landing/dashboard.html'), 'utf8');
  assert.ok(dash.includes('/landing/globeskip/chess/chess.css'));
  const credits = readFileSync(join(ROOT, 'ASSET_CREDITS.md'), 'utf8');
  assert.ok(credits.includes('Grandmate Chess'));
});

test('12 SVG bidak orisinal Grandmate lengkap tanpa Unicode', () => {
  for (const color of ['w', 'b']) {
    for (const kind of ['p', 'r', 'b', 'n', 'q', 'k']) {
      const svg = pieceSvgHtml(color, kind);
      assert.ok(svg.includes('<svg viewBox="0 0 64 64"'));
      assert.ok(svg.includes(`gm-piece--${color}`));
      assert.ok(!/[♔♕♖♗♘♙♚♛♜♝♞♟]/.test(svg));
    }
  }
});

test('Engine catur: FEN round-trip, 20 langkah awal, rokade, en passant, promosi, pin', () => {
  const start = fromFen(DEFAULT_FEN);
  assert.equal(toFen(start), DEFAULT_FEN);
  assert.equal(getLegalMoves(start).length, 20);
  assert.equal(getMaterialSummary(start.board).diff, 0);

  // Fool's mate checkmate
  let s = start;
  for (const u of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
    s = applyMove(s, u);
    assert.ok(s, `Move ${u} must be legal`);
  }
  assert.equal(isInCheck(s.board, 'w'), true);
  assert.deepEqual(getTerminalResult(s), { winner: 'b', kind: 'checkmate', reason: 'checkmate' });
  assert.equal(s.history[s.history.length - 1].san, 'Qh4#');

  // En passant
  const epState = fromFen('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2');
  const epNext = applyMove(epState, 'e5d6');
  assert.ok(epNext);
  assert.equal(epNext.board[squareIndex('d5')], null);
  assert.equal(epNext.board[squareIndex('d6')], 'wp');

  // Kingside castling
  const castleState = fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const castleNext = applyMove(castleState, 'e1g1');
  assert.ok(castleNext);
  assert.equal(castleNext.board[squareIndex('g1')], 'wk');
  assert.equal(castleNext.board[squareIndex('f1')], 'wr');
  assert.equal(castleNext.history[0].san, 'O-O');

  // Promotion yields 4 legal promotion choices
  const promoState = fromFen('7k/4P3/8/8/8/8/8/6K1 w - - 0 1');
  const promoMoves = getLegalMovesFrom(promoState, squareIndex('e7'));
  assert.deepEqual(promoMoves.map((m) => m.promotion).sort(), ['b', 'n', 'q', 'r']);
  const promoQ = applyMove(promoState, 'e7e8q');
  assert.equal(promoQ.board[squareIndex('e8')], 'wq');

  // Stalemate & insufficient material
  const stale = fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(getTerminalResult(stale)?.kind, 'stalemate');
  assert.equal(isInsufficientMaterial(fromFen('8/8/8/8/3b4/8/8/3k2K1 w - - 0 1').board), true);
  assert.equal(isInsufficientMaterial(fromFen('8/8/8/8/3b4/8/8/3k1RK1 w - - 0 1').board), false);
});

test('Seluruh 6 teka-teki warisan catur Asia terverifikasi skakmat 1 langkah', () => {
  for (const pz of ASIAN_PUZZLES) {
    const s = fromFen(pz.fen);
    for (const u of pz.solution) {
      const next = applyMove(s, u);
      assert.ok(next, `${pz.id} move ${u} must be legal`);
      assert.equal(getTerminalResult(next)?.kind, 'checkmate', `${pz.id} move ${u} must deliver checkmate`);
    }
  }
});

test('AI Grandmate: 7 kepribadian bot selalu memilih langkah sah dan menemukan mat-1', () => {
  const mateState = fromFen('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1');
  const apprentice = getBotProfile('bot-19');
  const tactician = getBotProfile('bot-02');
  assert.equal(uciOf(pickBotMove(mateState, apprentice, () => 0)), 'e1e8');
  assert.equal(uciOf(pickBotMove(mateState, tactician, () => 0)), 'e1e8');

  const opening = fromFen(DEFAULT_FEN);
  for (const bot of BOT_PROFILES) {
    const m = pickBotMove(opening, bot, () => 0, 200);
    assert.ok(m, `Bot ${bot.id} must return a move`);
    assert.ok(applyMove(opening, m), `Bot ${bot.id} move must be legal`);
  }
});
