import { recordCollectionReward } from '../collection.mjs';
import { playTick } from '../sfx.mjs';
import { evaluatePosition, getHintMove, pickBotMove } from './ai.mjs';
import {
  playChessCapture,
  playChessCastle,
  playChessCheck,
  playChessGameOver,
  playChessMove,
  playChessPromote,
  playChessPuzzleOk,
  playChessPuzzleWrong,
} from './audio.mjs';
import { ASIAN_PUZZLES, getBotProfile, getTimeControl } from './data.mjs';
import {
  DEFAULT_FEN,
  applyMove,
  fromFen,
  getLegalMovesFrom,
  getTerminalResult,
  isInCheck,
  isInsufficientMaterial,
  opposite,
  uciOf,
} from './engine.mjs';
import { renderMenuView, renderPlayView } from './panels.mjs';
import {
  loadChessStore,
  markPuzzleSolved,
  recordChessResult,
  updateChessSettings,
} from './storage.mjs';

export class GrandmateChessView {
  constructor(container, opts = {}) {
    this.container = container;
    this.opts = opts;
    this.store = loadChessStore();
    this.screen = 'menu';
    this.menuTab = 'play';
    this.mode = 'bot';
    this.state = fromFen(DEFAULT_FEN);
    this.botProfile = getBotProfile(this.store.settings.botId);
    this.playerColor = 'w';
    this.flipped = false;
    this.selectedSq = -1;
    this.legalTargets = [];
    this.hintMove = null;
    this.pendingPromo = null;
    this.thinking = false;
    this.result = null;
    this.newlyUnlocked = [];
    this.matchPromotions = 0;
    this.matchId = `chess-${Date.now()}`;
    this.clocks = { w: 0, b: 0 };
    this.lastTick = 0;
    this.clockTimer = null;
    this.botTimer = null;
    this.activePuzzle = null;
    this.puzzleStatus = null;
    this.puzzleHintShown = false;
    this.snapshots = [];
    this.destroyed = false;

    this._onClick = (e) => this.handleClick(e);
    this._onChange = (e) => this.handleChange(e);
    this._onKey = (e) => this.handleKey(e);
    this.container.addEventListener('click', this._onClick);
    this.container.addEventListener('change', this._onChange);
    window.addEventListener('keydown', this._onKey);

    this.render();
  }

  destroy() {
    this.destroyed = true;
    this.clearTimers();
    this.container.removeEventListener('click', this._onClick);
    this.container.removeEventListener('change', this._onChange);
    window.removeEventListener('keydown', this._onKey);
  }

  clearTimers() {
    if (this.clockTimer) {
      window.clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.botTimer) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }

  startMatch(mode, overrideBotId = null) {
    this.clearTimers();
    if (overrideBotId) {
      this.store = updateChessSettings({ botId: overrideBotId });
    }
    this.mode = mode;
    this.screen = 'play';
    this.botProfile = getBotProfile(this.store.settings.botId);
    const prefColor = this.store.settings.playerColor;
    this.playerColor = mode === 'local'
      ? 'w'
      : prefColor === 'random'
        ? (Math.random() < 0.5 ? 'w' : 'b')
        : prefColor;
    this.flipped = mode === 'bot' && this.playerColor === 'b';
    this.state = fromFen(DEFAULT_FEN);
    this.snapshots = [];
    this.selectedSq = -1;
    this.legalTargets = [];
    this.hintMove = null;
    this.pendingPromo = null;
    this.result = null;
    this.newlyUnlocked = [];
    this.matchPromotions = 0;
    this.matchId = `chess-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    this.thinking = false;
    this.activePuzzle = null;
    this.puzzleStatus = null;
    this.puzzleHintShown = false;

    const tc = getTimeControl(this.store.settings.timeControl);
    this.clocks = { w: tc.initialSec * 1000, b: tc.initialSec * 1000 };
    if (tc.initialSec > 0) this.startClock();
    this.render();
    this.maybeTriggerBot();
  }

  startPuzzle(puzzleId) {
    this.clearTimers();
    const pz = ASIAN_PUZZLES.find((p) => p.id === puzzleId) || ASIAN_PUZZLES[0];
    this.mode = 'puzzles';
    this.screen = 'play';
    this.activePuzzle = pz;
    this.puzzleStatus = null;
    this.puzzleHintShown = false;
    this.state = fromFen(pz.fen);
    this.playerColor = this.state.turn;
    this.flipped = this.playerColor === 'b';
    this.selectedSq = -1;
    this.legalTargets = [];
    this.hintMove = null;
    this.pendingPromo = null;
    this.result = null;
    this.thinking = false;
    this.render();
  }

  startClock() {
    this.lastTick = Date.now();
    this.clockTimer = window.setInterval(() => {
      if (this.destroyed || this.result || this.screen !== 'play' || this.mode === 'puzzles') return;
      const now = Date.now();
      const dt = Math.max(0, now - this.lastTick);
      this.lastTick = now;
      const side = this.state.turn;
      this.clocks[side] = Math.max(0, this.clocks[side] - dt);
      if (this.clocks[side] === 0) {
        const winner = opposite(side);
        const kind = isInsufficientMaterial(this.state.board) ? 'draw-timeout-insufficient' : 'timeout';
        this.finishMatch({ winner: kind === 'timeout' ? winner : null, kind, reason: kind });
      } else {
        this.render();
      }
    }, 500);
  }

  maybeTriggerBot() {
    if (this.destroyed || this.mode !== 'bot' || this.result || this.screen !== 'play') return;
    if (this.state.turn === this.playerColor) return;
    this.thinking = true;
    this.render();
    this.botTimer = window.setTimeout(() => {
      if (this.destroyed || this.result || this.screen !== 'play') return;
      const move = pickBotMove(this.state, this.botProfile);
      this.thinking = false;
      if (move) this.commitMove(move, { fromBot: true });
      else this.render();
    }, 180);
  }

  commitMove(move, { fromBot = false } = {}) {
    if (this.mode === 'puzzles' && this.activePuzzle) {
      const uci = uciOf(move);
      if (this.activePuzzle.solution.includes(uci)) {
        const next = applyMove(this.state, move);
        if (!next) return;
        this.state = next;
        this.puzzleStatus = 'solved';
        this.selectedSq = -1;
        this.legalTargets = [];
        this.hintMove = null;
        playChessPuzzleOk();
        const saved = markPuzzleSolved(this.activePuzzle.id);
        this.store = saved.store;
        this.newlyUnlocked = saved.newlyUnlocked;
        try {
          recordCollectionReward({
            source: 'grandmate-chess',
            isDaily: false,
            completedRun: true,
            eventKey: `grandmate-chess:puzzle:${this.activePuzzle.id}`,
          });
        } catch {}
        this.render();
      } else {
        this.puzzleStatus = 'wrong';
        this.selectedSq = -1;
        this.legalTargets = [];
        playChessPuzzleWrong();
        this.render();
      }
      return;
    }

    this.snapshots.push({ state: this.state, clocks: { ...this.clocks } });
    const prevSide = this.state.turn;
    const next = applyMove(this.state, move);
    if (!next) return;
    this.state = next;
    this.selectedSq = -1;
    this.legalTargets = [];
    this.hintMove = null;
    this.pendingPromo = null;

    if (move.promotion && !fromBot && prevSide === this.playerColor) this.matchPromotions += 1;

    const tc = getTimeControl(this.store.settings.timeControl);
    if (tc.incSec > 0) this.clocks[prevSide] += tc.incSec * 1000;

    // Sound feedback
    if (isInCheck(next.board, next.turn)) playChessCheck();
    else if (move.promotion) playChessPromote();
    else if (move.castle) playChessCastle();
    else if (move.captured) playChessCapture();
    else playChessMove();

    const term = getTerminalResult(next);
    if (term) {
      this.finishMatch(term);
      return;
    }
    this.render();
    this.maybeTriggerBot();
  }

  finishMatch(term) {
    this.clearTimers();
    this.thinking = false;
    this.result = term;
    const outcome = term.winner === null
      ? 'draw'
      : this.mode === 'local'
        ? 'win'
        : term.winner === this.playerColor
          ? 'win'
          : 'loss';

    playChessGameOver(outcome);
    const saved = recordChessResult({
      outcome,
      kind: term.kind,
      botProfile: this.botProfile,
      vsBot: this.mode === 'bot',
      promotions: this.matchPromotions,
    });
    this.store = saved.store;
    this.newlyUnlocked = saved.newlyUnlocked;

    try {
      recordCollectionReward({
        source: 'grandmate-chess',
        isDaily: false,
        completedRun: outcome === 'win',
        eventKey: `grandmate-chess:${this.matchId}`,
      });
    } catch {}
    this.render();
  }

  handleSquareClick(sq) {
    if (this.result || this.thinking || this.pendingPromo) return;
    if (this.mode === 'bot' && this.state.turn !== this.playerColor) return;
    if (this.mode === 'puzzles' && this.puzzleStatus === 'solved') return;

    if (this.selectedSq === sq) {
      this.selectedSq = -1;
      this.legalTargets = [];
      this.render();
      return;
    }

    const matches = this.legalTargets.filter((m) => m.to === sq);
    if (matches.length > 0) {
      const hasPromo = matches.some((m) => m.promotion);
      if (hasPromo) {
        this.pendingPromo = { from: this.selectedSq, to: sq };
        this.render();
      } else {
        this.commitMove(matches[0]);
      }
      return;
    }

    const piece = this.state.board[sq];
    if (piece && piece[0] === this.state.turn) {
      this.selectedSq = sq;
      this.legalTargets = getLegalMovesFrom(this.state, sq);
      playTick();
    } else {
      this.selectedSq = -1;
      this.legalTargets = [];
    }
    this.render();
  }

  undoMove() {
    if (this.snapshots.length === 0 || this.thinking) return;
    const steps = this.mode === 'bot' && this.snapshots.length >= 2 && this.state.turn === this.playerColor ? 2 : 1;
    let snap = null;
    for (let i = 0; i < steps; i += 1) {
      if (this.snapshots.length > 0) snap = this.snapshots.pop();
    }
    if (!snap) return;
    this.state = snap.state;
    this.clocks = { ...snap.clocks };
    this.selectedSq = -1;
    this.legalTargets = [];
    this.hintMove = null;
    this.pendingPromo = null;
    this.result = null;
    playTick();
    this.render();
  }

  handleClick(event) {
    const t = event.target;
    if (!t || typeof t.closest !== 'function') return;

    const tabBtn = t.closest('[data-chess-tab]');
    if (tabBtn) {
      playTick();
      this.menuTab = tabBtn.dataset.chessTab;
      this.render();
      return;
    }

    const botBtn = t.closest('[data-chess-bot]');
    if (botBtn) {
      playTick();
      this.store = updateChessSettings({ botId: botBtn.dataset.chessBot });
      this.render();
      return;
    }

    const colorBtn = t.closest('[data-chess-color]');
    if (colorBtn) {
      playTick();
      this.store = updateChessSettings({ playerColor: colorBtn.dataset.chessColor });
      this.render();
      return;
    }

    const tcBtn = t.closest('[data-chess-tc]');
    if (tcBtn) {
      playTick();
      this.store = updateChessSettings({ timeControl: tcBtn.dataset.chessTc });
      this.render();
      return;
    }

    const themeBtn = t.closest('[data-chess-theme]');
    if (themeBtn) {
      playTick();
      this.store = updateChessSettings({ boardTheme: themeBtn.dataset.chessTheme });
      this.render();
      return;
    }

    const pzBtn = t.closest('[data-chess-puzzle]');
    if (pzBtn) {
      playTick();
      this.startPuzzle(pzBtn.dataset.chessPuzzle);
      return;
    }

    const promoBtn = t.closest('[data-chess-promo]');
    if (promoBtn && this.pendingPromo) {
      const pk = promoBtn.dataset.chessPromo;
      const move = this.legalTargets.find((m) => m.from === this.pendingPromo.from && m.to === this.pendingPromo.to && m.promotion === pk);
      this.pendingPromo = null;
      if (move) this.commitMove(move);
      else this.render();
      return;
    }

    const sqBtn = t.closest('[data-chess-sq]');
    if (sqBtn) {
      this.handleSquareClick(Number(sqBtn.dataset.chessSq));
      return;
    }

    const actBtn = t.closest('[data-chess-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.chessAction;
    if (act === 'start-bot') { playTick(); this.startMatch('bot'); }
    else if (act === 'start-local') { playTick(); this.startMatch('local'); }
    else if (act === 'quick-apprentice') { playTick(); this.startMatch('bot', 'bot-19'); }
    else if (act === 'quick-tactician') { playTick(); this.startMatch('bot', 'bot-02'); }
    else if (act === 'start-puzzle-next') {
      playTick();
      const unsolved = ASIAN_PUZZLES.find((p) => !this.store.solvedPuzzles.includes(p.id)) || ASIAN_PUZZLES[0];
      this.startPuzzle(unsolved.id);
    } else if (act === 'back-menu') {
      playTick();
      this.clearTimers();
      this.screen = 'menu';
      this.render();
    } else if (act === 'rematch') {
      playTick();
      this.startMatch(this.mode);
    } else if (act === 'flip') {
      playTick();
      this.flipped = !this.flipped;
      this.render();
    } else if (act === 'undo') {
      this.undoMove();
    } else if (act === 'hint') {
      playTick();
      this.hintMove = getHintMove(this.state);
      this.render();
    } else if (act === 'puzzle-hint') {
      playTick();
      this.puzzleHintShown = true;
      this.render();
    } else if (act === 'puzzle-reset' && this.activePuzzle) {
      playTick();
      this.startPuzzle(this.activePuzzle.id);
    } else if (act === 'puzzle-next' && this.activePuzzle) {
      playTick();
      const idx = ASIAN_PUZZLES.findIndex((p) => p.id === this.activePuzzle.id);
      const next = ASIAN_PUZZLES[(idx + 1) % ASIAN_PUZZLES.length];
      this.startPuzzle(next.id);
    } else if (act === 'resign' && !this.result) {
      const winner = opposite(this.mode === 'bot' ? this.playerColor : this.state.turn);
      this.finishMatch({ winner, kind: 'resignation', reason: 'resignation' });
    }
  }

  handleChange(event) {
    const input = event.target.closest?.('[data-chess-toggle]');
    if (!input) return;
    const key = input.dataset.chessToggle;
    this.store = updateChessSettings({ [key]: Boolean(input.checked) });
    this.render();
  }

  handleKey(event) {
    if (this.destroyed || this.screen !== 'play') return;
    if (event.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;
    if (event.key === 'Escape') {
      if (this.pendingPromo) { this.pendingPromo = null; this.render(); }
      else if (this.selectedSq >= 0) { this.selectedSq = -1; this.legalTargets = []; this.render(); }
    } else if (event.key.toLowerCase() === 'f' && this.mode !== 'puzzles') {
      this.flipped = !this.flipped;
      this.render();
    } else if (event.key.toLowerCase() === 'u' && this.mode !== 'puzzles') {
      this.undoMove();
    } else if (event.key.toLowerCase() === 'h' && this.mode !== 'puzzles') {
      this.hintMove = getHintMove(this.state);
      this.render();
    }
  }

  render() {
    if (this.destroyed) return;
    if (this.screen === 'menu') {
      this.container.innerHTML = renderMenuView({ store: this.store, tab: this.menuTab });
      return;
    }
    const evalCp = this.mode === 'puzzles' ? 0 : evaluatePosition(this.state);
    this.container.innerHTML = renderPlayView({
      mode: this.mode,
      state: this.state,
      store: this.store,
      botProfile: this.botProfile,
      playerColor: this.playerColor,
      flipped: this.flipped,
      selectedSq: this.selectedSq,
      legalTargets: this.legalTargets,
      hintMove: this.hintMove,
      evalCp,
      thinking: this.thinking,
      clocks: this.clocks,
      timeControlId: this.store.settings.timeControl,
      pendingPromo: this.pendingPromo,
      puzzle: this.activePuzzle,
      puzzleStatus: this.puzzleStatus,
      puzzleHintShown: this.puzzleHintShown,
      result: this.result,
      newlyUnlocked: this.newlyUnlocked,
    });
  }
}
