import { recordCollectionReward } from '../collection.mjs';
import { getLocale } from '../../i18n.mjs';
import {
  DIFFICULTY_BY_ID,
  MODE_BY_ID,
  PITS_PER_SIDE,
  SPEED_BY_ID,
  THEME_BY_ID,
  TUTORIAL_STEPS,
} from './data.mjs';
import { chooseAiMove, validateAiMove } from './ai.mjs';
import { CongklakAudio } from './audio.mjs';
import {
  applyMove,
  cloneState,
  createInitialState,
  createStateFromSetup,
  getHintData,
  getLegalMoves,
  isLegalMove,
  pitToRing,
  previewMove,
} from './engine.mjs';
import {
  renderMenuPanel,
  renderModePanel,
  renderPlayingPanel,
  renderResultPanel,
  renderRulesPanel,
  renderSettingsPanel,
  renderStatsPanel,
  renderTopBar,
  renderTutorialPanel,
} from './panels.mjs';
import { BASE_HEIGHT, BASE_WIDTH, CongklakRenderer, getPitAtPoint } from './render.mjs';
import {
  checkCongklakStorage,
  clearCongklakSession,
  markTutorialCompleted,
  readCongklakState,
  recordCongklakResult,
  resetCongklakState,
  saveCongklakSession,
  writeCongklakState,
} from './storage.mjs';

function makeMatchId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class CongklakView {
  constructor(root, { openShare } = {}) {
    this.root = root;
    this.openShare = openShare;
    this.storageStatus = checkCongklakStorage();
    this.state = readCongklakState();
    this.audio = new CongklakAudio(this.state.settings);
    this.screen = 'menu';
    this.settingsReturn = 'menu';
    this.selectedMode = 'ai';
    this.selectedDifficulty = 'medium';
    this.mode = 'ai';
    this.difficulty = 'medium';
    this.matchId = makeMatchId();
    this.game = null;
    this.displayState = null;
    this.behind = [false, false];
    this.paused = false;
    this.handoverPlayer = null;
    this.hint = null;
    this.notice = '';
    this.errorNotice = '';
    this.resetArmed = false;
    this.animating = false;
    this.animToken = 0;
    this.animFrame = null;
    this.banner = null;
    this.celebrationUntil = 0;
    this.hoverPit = -1;
    this.tutorialStep = 0;
    this.tutorialDone = false;
    this.lastSummary = null;
    this.lastUnlocked = [];

    this.destroyed = false;
    this.raf = 0;
    this.lastIdleDraw = 0;
    this.timers = [];
    this.canvas = null;
    this.renderer = null;

    this.onRootClick = (e) => this.handleClick(e);
    this.onRootInput = (e) => this.handleInput(e);
    this.onRootOver = (e) => this.handlePitHover(e);
    this.onRootOut = (e) => this.handlePitLeave(e);
    this.onKeyDown = (e) => this.handleKeyDown(e);
    this.onCanvasMove = (e) => this.handleCanvasMove(e);
    this.onCanvasClick = (e) => this.handleCanvasClick(e);
    this.onCanvasLeave = () => {
      this.hoverPit = -1;
    };
  }

  destroy() {
    this.destroyed = true;
    this.animToken += 1;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.clearTimers();
    this.detachCanvas();
    this.root.removeEventListener('click', this.onRootClick);
    this.root.removeEventListener('input', this.onRootInput);
    this.root.removeEventListener('pointerover', this.onRootOver);
    this.root.removeEventListener('pointerout', this.onRootOut);
    window.removeEventListener('keydown', this.onKeyDown);
    this.audio.destroy();
    this.root.innerHTML = '';
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }

  schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers = this.timers.filter((t) => t !== id);
      if (!this.destroyed) fn();
    }, ms);
    this.timers.push(id);
  }

  detachCanvas() {
    if (!this.canvas) return;
    this.canvas.removeEventListener('pointermove', this.onCanvasMove);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.canvas.removeEventListener('pointerleave', this.onCanvasLeave);
    this.canvas = null;
    this.renderer = null;
  }

  attachCanvas() {
    const nextCanvas = this.root.querySelector('[data-test="congklak-canvas"]');
    if (nextCanvas === this.canvas) return;
    this.detachCanvas();
    if (!nextCanvas) return;
    this.canvas = nextCanvas;
    this.renderer = new CongklakRenderer(nextCanvas);
    this.canvas.addEventListener('pointermove', this.onCanvasMove);
    this.canvas.addEventListener('click', this.onCanvasClick);
    this.canvas.addEventListener('pointerleave', this.onCanvasLeave);
  }

  drawNow(now = performance.now()) {
    if (!this.renderer || !(this.screen === 'playing' || this.screen === 'tutorial')) return;
    const theme = THEME_BY_ID[this.state.settings.theme] || THEME_BY_ID['classic-wood'];
    const state = this.displayState || this.game;
    const interactive =
      this.screen === 'tutorial'
        ? Boolean(TUTORIAL_STEPS[this.tutorialStep]?.interactive && !this.tutorialDone && !this.animating)
        : Boolean(
            state &&
              !state.finished &&
              !this.animating &&
              !this.paused &&
              this.handoverPlayer === null &&
              (this.mode === 'local' || state.turn === 0),
          );
    const legalPits =
      this.screen === 'tutorial'
        ? interactive && Number.isInteger(TUTORIAL_STEPS[this.tutorialStep]?.targetPit)
          ? [TUTORIAL_STEPS[this.tutorialStep].targetPit]
          : []
        : interactive
          ? getLegalMoves(state)
          : [];
    const preview =
      interactive && this.screen === 'playing' && this.hoverPit >= 0 && state && isLegalMove(state, this.hoverPit)
        ? previewMove(state, this.hoverPit)
        : null;
    this.renderer.draw(
      {
        palette: theme.palette,
        state,
        interactive,
        legalPits,
        hoverPit: interactive ? this.hoverPit : -1,
        hintPit: this.hint?.pit ?? -1,
        preview,
        targetPit:
          this.screen === 'tutorial' && !this.tutorialDone
            ? (TUTORIAL_STEPS[this.tutorialStep]?.targetPit ?? -1)
            : -1,
        frame: this.animFrame,
        banner: this.banner,
        celebrationUntil: this.celebrationUntil,
      },
      now / 1000,
    );
  }

  shouldAnimateLoop(now = performance.now()) {
    if (this.destroyed || !this.renderer) return false;
    if (this.screen !== 'playing' && this.screen !== 'tutorial') return false;
    if (this.paused || this.handoverPlayer !== null) return false;
    return true;
  }

  startLoop() {
    if (this.raf || !this.shouldAnimateLoop()) return;
    const tick = (now) => {
      this.raf = 0;
      if (!this.shouldAnimateLoop(now)) return;
      const highRate =
        this.animating ||
        Boolean(this.banner) ||
        (this.celebrationUntil > 0 && now < this.celebrationUntil);
      if (highRate || now - this.lastIdleDraw >= 95) {
        this.lastIdleDraw = now;
        this.drawNow(now);
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  unlockAudio() {
    this.audio.unlock();
    if (!this.audio.bgmWanted) this.audio.startBgm();
  }

  persistState(nextState) {
    try {
      this.state = writeCongklakState(nextState);
      this.storageStatus = checkCongklakStorage();
      this.errorNotice = '';
    } catch {
      this.state = nextState;
      this.errorNotice = 'Gagal menyimpan data ke penyimpanan lokal.';
    }
  }

  render() {
    if (this.destroyed) return;
    const isFresh = !this.root.querySelector('.congklak-shell');
    if (isFresh) {
      this.root.addEventListener('click', this.onRootClick);
      this.root.addEventListener('input', this.onRootInput);
      this.root.addEventListener('pointerover', this.onRootOver);
      this.root.addEventListener('pointerout', this.onRootOut);
      window.addEventListener('keydown', this.onKeyDown);
    }

    let bodyHtml = '';
    if (this.screen === 'menu') {
      bodyHtml = renderMenuPanel({
        state: this.state,
        storageStatus: this.storageStatus,
        errorNotice: this.errorNotice,
      });
    } else if (this.screen === 'mode') {
      bodyHtml = renderModePanel({
        selectedMode: this.selectedMode,
        selectedDifficulty: this.selectedDifficulty,
        state: this.state,
      });
    } else if (this.screen === 'playing') {
      const movePreviews = {};
      if (this.game && !this.game.finished && !this.animating && !this.paused && this.handoverPlayer === null && (this.mode === 'local' || this.game.turn === 0)) {
        for (const p of getLegalMoves(this.game)) {
          movePreviews[p] = previewMove(this.game, p);
        }
      }
      bodyHtml = renderPlayingPanel({
        game: this.game,
        displayState: this.displayState,
        mode: this.mode,
        difficulty: this.difficulty,
        animating: this.animating,
        paused: this.paused,
        handoverPlayer: this.handoverPlayer,
        hint: this.hint,
        settings: this.state.settings,
        notice: this.notice,
        movePreviews,
      });
    } else if (this.screen === 'tutorial') {
      bodyHtml = renderTutorialPanel({
        stepIndex: this.tutorialStep,
        step: TUTORIAL_STEPS[this.tutorialStep],
        stepDone: this.tutorialDone,
        game: this.displayState || this.game,
        animating: this.animating,
      });
    } else if (this.screen === 'settings') {
      bodyHtml = renderSettingsPanel({
        settings: this.state.settings,
        storageStatus: this.storageStatus,
        notice: this.notice,
        resetArmed: this.resetArmed,
      });
    } else if (this.screen === 'stats') {
      bodyHtml = renderStatsPanel({ state: this.state });
    } else if (this.screen === 'rules') {
      bodyHtml = renderRulesPanel();
    } else if (this.screen === 'result') {
      bodyHtml = renderResultPanel({
        summary: this.lastSummary,
        unlockedAchievements: this.lastUnlocked,
        mode: this.mode,
        difficulty: this.difficulty,
      });
    }

    const themeId = this.state.settings.theme || 'classic-wood';
    this.root.innerHTML = `
      <div class="congklak-shell" data-test="congklak-game" data-screen="${this.screen}" data-theme="${themeId}">
        ${renderTopBar({
          screen: this.screen,
          state: this.state,
          mode: this.screen === 'playing' || this.screen === 'result' ? this.mode : this.selectedMode,
          paused: this.paused,
        })}
        <div class="congklak-body">${bodyHtml}</div>
      </div>
    `;
    this.attachCanvas();
    this.drawNow();
    this.startLoop();
  }

  updatePlayingStatsOnly() {
    if (this.screen !== 'playing' || !this.game) return;
    const shown = this.displayState || this.game;
    const s0 = this.root.querySelector('[data-test="congklak-store-0"]');
    const s1 = this.root.querySelector('[data-test="congklak-store-1"]');
    const totalEl = this.root.querySelector('[data-test="congklak-seed-total"]');
    if (s0) s0.textContent = String(shown.stores[0]);
    if (s1) s1.textContent = String(shown.stores[1]);
    if (totalEl) {
      const sum = shown.pits.reduce((a, b) => a + b, 0) + shown.stores[0] + shown.stores[1];
      totalEl.textContent = `Langkah ${shown.moveCount} · ${sum}/98 biji`;
    }
  }

  canvasPoint(event) {
    if (!this.canvas) return null;
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * BASE_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * BASE_HEIGHT,
    };
  }

  handleCanvasMove(event) {
    const prevHover = this.hoverPit;
    const pt = this.canvasPoint(event);
    if (!pt) {
      this.hoverPit = -1;
      if (prevHover !== -1) this.drawNow();
      return;
    }
    const pit = getPitAtPoint(pt.x, pt.y);
    if (pit < 0) {
      this.hoverPit = -1;
      if (prevHover !== -1) this.drawNow();
      return;
    }
    if (this.screen === 'tutorial') {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      this.hoverPit = step?.interactive && !this.tutorialDone && pit === step.targetPit ? pit : -1;
      if (this.hoverPit !== prevHover) this.drawNow();
      return;
    }
    if (this.screen === 'playing' && !this.animating && !this.paused && this.handoverPlayer === null && this.game) {
      const canHuman = this.mode === 'local' || this.game.turn === 0;
      this.hoverPit = canHuman && isLegalMove(this.game, pit) ? pit : -1;
      if (this.hoverPit !== prevHover) this.drawNow();
      return;
    }
    this.hoverPit = -1;
    if (prevHover !== -1) this.drawNow();
  }

  handlePitHover(event) {
    if (this.screen !== 'playing' || this.animating || this.paused || this.handoverPlayer !== null || !this.game) return;
    const btn = event.target?.closest?.('[data-congklak-pit]');
    if (!btn || btn.disabled) return;
    const pit = Number(btn.dataset.congklakPit);
    const canHuman = this.mode === 'local' || this.game.turn === 0;
    if (canHuman && isLegalMove(this.game, pit) && this.hoverPit !== pit) {
      this.hoverPit = pit;
      this.drawNow();
    }
  }

  handlePitLeave(event) {
    if (this.screen !== 'playing') return;
    const btn = event.target?.closest?.('[data-congklak-pit]');
    if (!btn) return;
    if (event.relatedTarget && btn.contains(event.relatedTarget)) return;
    if (this.hoverPit !== -1) {
      this.hoverPit = -1;
      this.drawNow();
    }
  }

  handleCanvasClick(event) {
    this.unlockAudio();
    const pt = this.canvasPoint(event);
    if (!pt) return;
    const pit = getPitAtPoint(pt.x, pt.y);
    if (pit < 0) return;
    this.triggerPit(pit);
  }

  handleKeyDown(event) {
    if (this.destroyed) return;
    if (this.screen !== 'playing' && this.screen !== 'tutorial') return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'Escape' && this.screen === 'playing') {
      event.preventDefault();
      this.togglePause();
      return;
    }

    if (event.key >= '1' && event.key <= '7') {
      const idx = Number(event.key) - 1;
      const offset = this.screen === 'playing' && this.mode === 'local' && this.game?.turn === 1 ? PITS_PER_SIDE : 0;
      const pit = offset + idx;
      event.preventDefault();
      this.triggerPit(pit);
    }
  }

  handleInput(event) {
    const slider = event.target.closest?.('[data-congklak-slider]');
    if (!slider) return;
    this.unlockAudio();
    const key = slider.dataset.congklakSlider;
    const val = Math.max(0, Math.min(1, Number(slider.value) / 100));
    const next = {
      ...this.state,
      settings: {
        ...this.state.settings,
        [key]: val,
      },
    };
    this.persistState(next);
    this.audio.updateSettings(this.state.settings);
    const label = slider.parentElement?.querySelector('span');
    if (label) {
      const names = {
        master: 'Volume Utama',
        music: 'Volume Musik Latar',
        sfx: 'Volume Efek Suara',
      };
      label.textContent = `${names[key] || 'Volume'} (${Math.round(val * 100)}%)`;
    }
  }

  handleClick(event) {
    this.unlockAudio();

    const pitBtn = event.target.closest?.('[data-congklak-pit]');
    if (pitBtn) {
      const pit = Number(pitBtn.dataset.congklakPit);
      this.triggerPit(pit);
      return;
    }

    const modeBtn = event.target.closest?.('[data-congklak-mode]');
    if (modeBtn) {
      this.audio.playSfx('click');
      this.selectedMode = modeBtn.dataset.congklakMode;
      this.render();
      return;
    }

    const diffBtn = event.target.closest?.('[data-congklak-diff]');
    if (diffBtn) {
      this.audio.playSfx('click');
      this.selectedDifficulty = diffBtn.dataset.congklakDiff;
      this.render();
      return;
    }

    const themeBtn = event.target.closest?.('[data-congklak-theme]');
    if (themeBtn) {
      const theme = themeBtn.dataset.congklakTheme;
      if (THEME_BY_ID[theme]) {
        this.audio.playSfx('click');
        this.persistState({
          ...this.state,
          settings: { ...this.state.settings, theme },
        });
        this.render();
      }
      return;
    }

    const speedBtn = event.target.closest?.('[data-congklak-speed]');
    if (speedBtn) {
      const speed = speedBtn.dataset.congklakSpeed;
      if (SPEED_BY_ID[speed]) {
        this.audio.playSfx('click');
        this.persistState({
          ...this.state,
          settings: { ...this.state.settings, speed },
        });
        this.render();
      }
      return;
    }

    const actBtn = event.target.closest?.('[data-congklak-action]');
    if (!actBtn) return;
    const action = actBtn.dataset.congklakAction;
    this.handleAction(action);
  }

  handleAction(action) {
    if (action === 'go-menu') {
      this.audio.playSfx('click');
      this.goMenu();
      return;
    }
    if (action === 'open-mode') {
      this.audio.playSfx('click');
      this.screen = 'mode';
      this.notice = '';
      this.render();
      return;
    }
    if (action === 'quick-ai') {
      this.audio.playSfx('click');
      this.selectedMode = 'ai';
      this.selectedDifficulty = this.selectedDifficulty || 'medium';
      this.startMatch('ai', this.selectedDifficulty);
      return;
    }
    if (action === 'quick-local') {
      this.audio.playSfx('click');
      this.selectedMode = 'local';
      this.startMatch('local', this.selectedDifficulty);
      return;
    }
    if (action === 'open-settings') {
      this.audio.playSfx('click');
      this.settingsReturn = this.screen === 'playing' ? 'playing' : 'menu';
      if (this.screen === 'playing') {
        this.paused = true;
        this.audio.setPaused(true);
      }
      this.notice = '';
      this.resetArmed = false;
      this.screen = 'settings';
      this.render();
      return;
    }
    if (action === 'close-settings') {
      this.audio.playSfx('click');
      this.notice = '';
      this.resetArmed = false;
      this.screen = this.settingsReturn === 'playing' && this.game ? 'playing' : 'menu';
      this.render();
      return;
    }
    if (action === 'open-stats') {
      this.audio.playSfx('click');
      this.screen = 'stats';
      this.render();
      return;
    }
    if (action === 'open-rules') {
      this.audio.playSfx('click');
      this.screen = 'rules';
      this.render();
      return;
    }
    if (action === 'toggle-mute') {
      const muted = !this.state.settings.muted;
      this.persistState({ ...this.state, settings: { ...this.state.settings, muted } });
      this.audio.updateSettings(this.state.settings);
      if (!muted) this.audio.playSfx('click');
      this.render();
      return;
    }
    if (action === 'toggle-hints') {
      this.audio.playSfx('click');
      this.persistState({
        ...this.state,
        settings: { ...this.state.settings, showHints: !this.state.settings.showHints },
      });
      this.render();
      return;
    }
    if (action === 'toggle-handover') {
      this.audio.playSfx('click');
      this.persistState({
        ...this.state,
        settings: { ...this.state.settings, handover: !this.state.settings.handover },
      });
      this.render();
      return;
    }
    if (action === 'reset-data') {
      this.audio.playSfx('click');
      if (!this.resetArmed) {
        this.resetArmed = true;
        this.notice = 'Klik tombol reset sekali lagi untuk mengonfirmasi penghapusan seluruh statistik dan simpanan.';
        this.render();
        return;
      }
      this.state = resetCongklakState();
      this.audio.updateSettings(this.state.settings);
      this.resetArmed = false;
      this.notice = 'Statistik, pencapaian, dan permainan tersimpan berhasil direset.';
      this.render();
      return;
    }
    if (action === 'retry-storage') {
      this.audio.playSfx('click');
      this.storageStatus = checkCongklakStorage();
      this.state = readCongklakState();
      this.errorNotice = '';
      this.render();
      return;
    }
    if (action === 'start-match') {
      this.audio.playSfx('click');
      if (this.selectedMode === 'tutorial') this.startTutorial();
      else this.startMatch(this.selectedMode, this.selectedDifficulty);
      return;
    }
    if (action === 'resume-saved') {
      this.audio.playSfx('click');
      this.resumeSavedMatch();
      return;
    }
    if (action === 'start-tutorial') {
      this.audio.playSfx('click');
      this.startTutorial();
      return;
    }
    if (action === 'next-tutorial') {
      this.audio.playSfx('click');
      if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
        this.loadTutorialStep(this.tutorialStep + 1);
      }
      return;
    }
    if (action === 'finish-tutorial') {
      this.audio.playSfx('victory');
      const next = markTutorialCompleted(this.state);
      this.persistState(next);
      this.selectedMode = 'ai';
      this.screen = 'mode';
      this.render();
      return;
    }
    if (action === 'toggle-pause') {
      this.togglePause();
      return;
    }
    if (action === 'confirm-handover') {
      this.audio.playSfx('click');
      this.handoverPlayer = null;
      this.render();
      return;
    }
    if (action === 'hint') {
      this.showHint();
      return;
    }
    if (action === 'save-now') {
      this.saveCurrentMatch();
      return;
    }
    if (action === 'restart-match') {
      this.audio.playSfx('click');
      this.startMatch(this.mode, this.difficulty);
      return;
    }
    if (action === 'share-result') {
      this.audio.playSfx('click');
      this.shareResult();
    }
  }

  goMenu() {
    this.animToken += 1;
    this.clearTimers();
    this.animating = false;
    this.animFrame = null;
    this.banner = null;
    this.celebrationUntil = 0;
    this.paused = false;
    this.handoverPlayer = null;
    this.hint = null;
    this.notice = '';
    this.resetArmed = false;
    this.audio.setPaused(false);
    this.screen = 'menu';
    this.render();
  }

  startMatch(mode, difficulty = 'medium') {
    this.animToken += 1;
    this.clearTimers();
    this.mode = MODE_BY_ID[mode] && mode !== 'tutorial' ? mode : 'ai';
    this.difficulty = DIFFICULTY_BY_ID[difficulty] ? difficulty : 'medium';
    this.matchId = makeMatchId();
    this.game = createInitialState();
    this.displayState = cloneState(this.game);
    this.behind = [false, false];
    this.paused = false;
    this.handoverPlayer = null;
    this.hint = null;
    this.notice = '';
    this.animating = false;
    this.animFrame = null;
    this.banner = null;
    this.celebrationUntil = 0;
    this.lastSummary = null;
    this.lastUnlocked = [];
    this.screen = 'playing';
    this.audio.setPaused(false);
    this.render();
  }

  resumeSavedMatch() {
    const saved = this.state.savedGame;
    if (!saved || !saved.game || saved.game.finished) {
      this.notice = 'Tidak ada pertandingan tersimpan yang aktif.';
      this.render();
      return;
    }
    this.animToken += 1;
    this.clearTimers();
    this.mode = saved.mode;
    this.difficulty = saved.difficulty;
    this.matchId = makeMatchId();
    this.game = cloneState(saved.game);
    this.displayState = cloneState(this.game);
    this.behind = [...(saved.behind || [false, false])];
    this.paused = false;
    this.handoverPlayer = null;
    this.hint = null;
    this.notice = 'Permainan tersimpan dilanjutkan.';
    this.animating = false;
    this.animFrame = null;
    this.banner = null;
    this.celebrationUntil = 0;
    this.screen = 'playing';
    this.audio.setPaused(false);
    this.render();
    this.maybeQueueAi();
  }

  saveCurrentMatch() {
    if (!this.game || this.game.finished || this.animating) return;
    this.audio.playSfx('click');
    this.state = saveCongklakSession(this.state, {
      mode: this.mode,
      difficulty: this.difficulty,
      game: this.game,
      behind: this.behind,
    });
    this.notice = 'Permainan disimpan. Kamu dapat melanjutkannya kapan saja dari menu utama.';
    this.render();
  }

  togglePause() {
    if (this.screen !== 'playing' || !this.game || this.game.finished) return;
    this.paused = !this.paused;
    this.audio.setPaused(this.paused);
    this.audio.playSfx('click');
    this.render();
    if (!this.paused) this.maybeQueueAi();
  }

  showHint() {
    if (this.screen !== 'playing' || !this.game || this.animating || this.paused || this.handoverPlayer !== null) return;
    if (this.mode !== 'local' && this.game.turn !== 0) return;
    this.audio.playSfx('click');
    this.hint = getHintData(this.game);
    this.render();
  }

  startTutorial() {
    this.animToken += 1;
    this.clearTimers();
    this.screen = 'tutorial';
    this.loadTutorialStep(0);
  }

  loadTutorialStep(index) {
    this.tutorialStep = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, index));
    this.tutorialDone = false;
    this.animating = false;
    this.animFrame = null;
    this.banner = null;
    this.hint = null;
    const step = TUTORIAL_STEPS[this.tutorialStep];
    this.game = step.setup ? createStateFromSetup(step.setup) : createInitialState();
    this.displayState = cloneState(this.game);
    this.render();
  }

  triggerPit(pit) {
    if (this.animating || this.destroyed) return;
    if (this.screen === 'tutorial') {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (!step?.interactive || this.tutorialDone) return;
      if (pit !== step.targetPit) return;
      this.runMove(pit, { isTutorial: true });
      return;
    }
    if (this.screen !== 'playing' || !this.game || this.paused || this.handoverPlayer !== null) return;
    if (this.mode !== 'local' && this.game.turn !== 0) return;
    if (!isLegalMove(this.game, pit)) return;
    this.runMove(pit, { isTutorial: false });
  }

  updateBehindFlags(state) {
    if (!state) return;
    if (state.stores[1] - state.stores[0] >= 10) this.behind[0] = true;
    if (state.stores[0] - state.stores[1] >= 10) this.behind[1] = true;
  }

  async runMove(pit, { isTutorial = false } = {}) {
    const prevState = cloneState(this.game);
    const res = applyMove(this.game, pit);
    if (!res.ok) return;

    this.hint = null;
    this.notice = '';
    this.hoverPit = -1;
    this.animating = true;
    const token = ++this.animToken;
    this.game = res.state;
    this.updateBehindFlags(prevState);
    this.updateBehindFlags(res.state);

    if (!isTutorial) {
      this.render();
    } else {
      this.render();
    }

    const speedCfg = SPEED_BY_ID[this.state.settings.speed] || SPEED_BY_ID.normal;
    const dropMs = isTutorial ? Math.max(85, speedCfg.dropMs || 95) : speedCfg.dropMs;

    await this.playMoveAnimation(prevState, res, dropMs, token);
    if (this.destroyed || token !== this.animToken) return;

    this.displayState = cloneState(this.game);
    this.animFrame = null;
    this.animating = false;

    if (isTutorial) {
      this.tutorialDone = true;
      this.render();
      return;
    }

    if (this.game.finished) {
      this.finishMatch();
      return;
    }

    if (this.mode === 'local' && this.game.turn !== prevState.turn && this.state.settings.handover) {
      this.handoverPlayer = this.game.turn;
    }

    this.render();
    this.maybeQueueAi();
  }

  async playMoveAnimation(prevState, res, dropMs, token) {
    const anim = cloneState(prevState);
    this.displayState = anim;

    if (dropMs <= 0) {
      this.displayState = cloneState(res.state);
      this.audio.playSfx('drop');
      if (res.captureCount > 0) {
        this.audio.playSfx('capture');
        this.banner = {
          kind: 'capture',
          text: 'TANGKAP!',
          sub: `+${res.capturedSeeds + res.captureCount} biji ke lumbung`,
          startedAt: performance.now() / 1000,
          duration: 1.2,
        };
      } else if (res.extraTurn) {
        this.audio.playSfx('extraTurn');
        this.banner = {
          kind: 'extra',
          text: 'GILIRAN EKSTRA!',
          sub: 'Lanjut melangkah lagi',
          startedAt: performance.now() / 1000,
          duration: 1.1,
        };
      }
      if (res.state.finished) {
        this.celebrationUntil = performance.now() + 2600;
      }
      this.updatePlayingStatsOnly();
      return;
    }

    let prevRing = pitToRing(res.move.pit);
    for (const ev of res.events) {
      if (this.destroyed || token !== this.animToken) return;
      if (ev.type === 'pick') {
        anim.pits[ev.pit] = 0;
        prevRing = ev.ring;
        this.audio.playSfx('pick');
        this.updatePlayingStatsOnly();
        await sleep(Math.max(40, Math.round(dropMs * 0.6)));
      } else if (ev.type === 'continue') {
        anim.pits[ev.pit] = 0;
        prevRing = ev.ring;
        this.audio.playSfx('pick');
        this.updatePlayingStatsOnly();
        await sleep(Math.max(45, Math.round(dropMs * 0.65)));
      } else if (ev.type === 'drop') {
        await this.tweenFrame(
          (progress) => {
            this.animFrame = {
              kind: 'drop',
              fromRing: prevRing,
              toRing: ev.ring,
              dropIndex: ev.index,
              progress,
            };
          },
          dropMs,
          token,
        );
        if (this.destroyed || token !== this.animToken) return;
        this.animFrame = null;
        if (ev.kind === 'store') anim.stores[ev.store] += 1;
        else anim.pits[ev.pit] += 1;
        prevRing = ev.ring;
        this.audio.playSfx('drop');
        this.updatePlayingStatsOnly();
      } else if (ev.type === 'extraTurn') {
        this.audio.playSfx('extraTurn');
        this.banner = {
          kind: 'extra',
          text: 'GILIRAN EKSTRA!',
          sub: 'Biji terakhir masuk ke lumbung sendiri',
          startedAt: performance.now() / 1000,
          duration: 1.25,
        };
        await sleep(Math.max(120, Math.round(dropMs * 1.4)));
      } else if (ev.type === 'capture') {
        this.audio.playSfx('capture');
        this.banner = {
          kind: 'capture',
          text: 'TANGKAP!',
          sub: `+${ev.total} biji ke lumbung`,
          startedAt: performance.now() / 1000,
          duration: 1.35,
        };
        await this.tweenFrame(
          (progress) => {
            this.animFrame = {
              kind: 'capture',
              pit: ev.pit,
              opposite: ev.opposite,
              player: ev.player,
              total: ev.total,
              progress,
            };
          },
          Math.max(220, dropMs * 3.2),
          token,
        );
        if (this.destroyed || token !== this.animToken) return;
        anim.pits[ev.pit] = 0;
        anim.pits[ev.opposite] = 0;
        anim.stores[ev.player] += ev.total;
        this.animFrame = null;
        this.updatePlayingStatsOnly();
      } else if (ev.type === 'sweep') {
        const beforeSweep = cloneState(anim);
        await this.tweenFrame(
          (progress) => {
            this.animFrame = {
              kind: 'sweep',
              before: beforeSweep,
              progress,
            };
          },
          Math.max(260, dropMs * 3.5),
          token,
        );
        if (this.destroyed || token !== this.animToken) return;
        anim.pits.fill(0);
        anim.stores[0] += ev.amounts[0];
        anim.stores[1] += ev.amounts[1];
        this.animFrame = null;
        this.updatePlayingStatsOnly();
      } else if (ev.type === 'turn') {
        this.audio.playSfx('turnSwitch');
      } else if (ev.type === 'finish') {
        this.celebrationUntil = performance.now() + 2800;
      }
    }
  }

  tweenFrame(onProgress, durationMs, token) {
    if (durationMs <= 16) {
      onProgress(1);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        if (this.destroyed || token !== this.animToken) {
          resolve();
          return;
        }
        const p = Math.min(1, (now - start) / durationMs);
        onProgress(p);
        if (p >= 1) resolve();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  maybeQueueAi() {
    if (this.destroyed || this.screen !== 'playing' || !this.game) return;
    if (this.paused || this.animating || this.handoverPlayer !== null || this.game.finished) return;
    if (this.mode !== 'ai' && this.mode !== 'practice') return;
    if (this.game.turn !== 1) return;

    const speedCfg = SPEED_BY_ID[this.state.settings.speed] || SPEED_BY_ID.normal;
    const diff = this.mode === 'practice' ? 'easy' : this.difficulty;
    this.schedule(() => {
      if (this.destroyed || this.screen !== 'playing' || !this.game) return;
      if (this.paused || this.animating || this.game.finished || this.game.turn !== 1) return;
      const chosen = chooseAiMove(this.game, diff);
      if (validateAiMove(this.game, chosen)) this.runMove(chosen, { isTutorial: false });
    }, speedCfg.aiDelayMs);
  }

  finishMatch() {
    const g = this.game;
    const summary = {
      mode: this.mode,
      difficulty: this.difficulty,
      winner: g.winner,
      stores: g.stores.slice(),
      captures: g.captures.slice(),
      extraTurns: g.extraTurns.slice(),
      behind: this.behind.slice(),
      moves: g.moveCount,
    };
    this.lastSummary = summary;
    const recorded = recordCongklakResult(this.state, summary);
    this.lastUnlocked = recorded.unlocked;
    const cleared = clearCongklakSession(recorded.state);
    this.persistState(cleared);

    recordCollectionReward({
      source: 'congklak-challenge',
      isDaily: false,
      completedRun: summary.winner === 0,
      eventKey: `congklak-challenge:${this.matchId}`,
    });

    this.audio.playSfx(g.winner === 'draw' ? 'draw' : 'victory');
    this.celebrationUntil = performance.now() + 2800;
    this.schedule(() => {
      if (this.destroyed || this.screen !== 'playing') return;
      this.screen = 'result';
      this.render();
    }, 520);
  }

  shareResult() {
    if (!this.openShare || !this.lastSummary) return;
    const s = this.lastSummary;
    const en = getLocale() === 'en';
    const diffId = DIFFICULTY_BY_ID[this.difficulty]?.label || 'Sedang';
    const diffEn = diffId === 'Mudah' ? 'Easy' : diffId === 'Sulit' ? 'Hard' : 'Medium';
    const p1 = this.mode === 'local' ? (en ? 'Player 1' : 'Pemain 1') : en ? 'You' : 'Kamu';
    const p2 = this.mode === 'local' ? (en ? 'Player 2' : 'Pemain 2') : `AI ${en ? diffEn : diffId}`;
    const outcome =
      s.winner === 'draw'
        ? en ? 'DRAW' : 'SERI'
        : s.winner === 0
          ? `${p1.toUpperCase()} ${en ? 'WINS' : 'MENANG'}`
          : `${p2.toUpperCase()} ${en ? 'WINS' : 'MENANG'}`;
    const editionLabel =
      this.mode === 'local'
        ? en ? '2 PLAYERS' : '2 PEMAIN'
        : this.mode === 'practice'
          ? en ? 'PRACTICE' : 'LATIHAN'
          : `AI ${(en ? diffEn : diffId).toUpperCase()}`;
    const text = en
      ? `Sapa Asia · Congklak Challenge · ${editionLabel}\nStore Score: ${s.stores[0]} - ${s.stores[1]} (${s.moves} moves)`
      : `Sapa Asia · Congklak Challenge · ${editionLabel}\nSkor Lumbung: ${s.stores[0]} - ${s.stores[1]} (${s.moves} langkah)`;
    this.openShare(
      {
        gameSlug: 'congklak-challenge',
        gameLabel: 'Congklak Challenge',
        editionLabel,
        eyebrow: 'PERMAINAN TRADISIONAL NUSANTARA 7 X 7',
        headline: outcome,
        scoreValue: `${s.stores[0]} - ${s.stores[1]} BIJI`,
        subline: `${p1} vs ${p2} · ${s.moves} langkah`,
        stats: [
          { label: `Lumbung ${p1}`, value: String(s.stores[0]) },
          { label: 'Tangkapan', value: String(s.captures[0]) },
          { label: 'Giliran Ekstra', value: String(s.extraTurns[0]) },
        ],
        stubBadge: outcome,
        celebrating: s.winner === 0,
      },
      text,
    );
  }
}
