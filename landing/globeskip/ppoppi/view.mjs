import { recordCollectionReward } from '../collection.mjs';
import { getLocale, translateString } from '../../i18n.mjs';
import { todayIso } from '../data-loader.mjs';
import { recordDailyGameCompletion } from '../storage.mjs';
import { PpoppiAudio } from './audio.mjs';
import {
  CLASSIC_LEVELS,
  DIFFICULTY_BY_ID,
  NEEDLE_SKIN_BY_ID,
  SHAPES,
  SHAPE_BY_ID,
  TABLE_THEME_BY_ID,
} from './data.mjs';
import {
  beginScratch,
  createCarveSession,
  endScratch,
  getAccuracyPct,
  getProgressRatio,
  stepScratch,
  tickSession,
} from './engine.mjs';
import { renderPpoppiShell } from './panels.mjs';
import { getCanvasPoint, renderPpoppiCanvas } from './render.mjs';
import { computePpoppiScore } from './scoring.mjs';
import {
  loadPpoppiState,
  recordPpoppiOutcome,
  resetPpoppiState,
  savePpoppiState,
  unlockItemWithCoins,
} from './storage.mjs';

function makeRunId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export class PpoppiView {
  constructor(root, { onBack, openShare } = {}) {
    this.root = root;
    this.onBack = onBack;
    this.openShare = openShare;
    this.destroyed = false;

    this.state = loadPpoppiState();
    this.audio = new PpoppiAudio(this.state.settings);

    this.screen = 'menu'; // 'menu' | 'shop' | 'playing' | 'result' | 'settings' | 'howto'
    this.settingsReturn = 'menu';
    this.selectedMode = 'classic';
    this.selectedDifficulty = 'medium';
    this.selectedPracticeShape = 'triangle';
    this.currentLevel = 1;
    this.paused = false;
    this.resetArmed = false;
    this.notice = '';
    this.todayIso = todayIso();

    this.session = null;
    this.runId = makeRunId();
    this.timeAttackSolved = 0;
    this.timeAttackScore = 0;
    this.lastResult = null;

    this.canvas = null;
    this.ctx = null;
    this.rafId = null;
    this.lastFrameMs = 0;
    this.lastHudSyncMs = 0;

    this.handleClick = this.handleClick.bind(this);
    this.handleInput = this.handleInput.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.loop = this.loop.bind(this);

    this.root.addEventListener('click', this.handleClick);
    this.root.addEventListener('input', this.handleInput);
    this.root.addEventListener('change', this.handleInput);
    globalThis.addEventListener('keydown', this.handleKeyDown);
    globalThis.addEventListener('pointerup', this.handlePointerUp);
    globalThis.addEventListener('pointercancel', this.handlePointerUp);

    this.render();
  }

  destroy() {
    this.destroyed = true;
    this.stopLoop();
    this.detachCanvasEvents();
    this.root.removeEventListener('click', this.handleClick);
    this.root.removeEventListener('input', this.handleInput);
    this.root.removeEventListener('change', this.handleInput);
    globalThis.removeEventListener('keydown', this.handleKeyDown);
    globalThis.removeEventListener('pointerup', this.handlePointerUp);
    globalThis.removeEventListener('pointercancel', this.handlePointerUp);
    this.audio.destroy();
  }

  persist(nextState) {
    this.state = savePpoppiState(nextState);
    this.audio.updateSettings(this.state.settings);
  }

  stopLoop() {
    if (this.rafId !== null) {
      globalThis.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  startLoop() {
    this.stopLoop();
    this.lastFrameMs = performance.now();
    this.rafId = globalThis.requestAnimationFrame(this.loop);
  }

  detachCanvasEvents() {
    if (!this.canvas) return;
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas = null;
    this.ctx = null;
  }

  attachCanvas() {
    this.detachCanvasEvents();
    const canvas = this.root.querySelector('[data-test="ppoppi-canvas"]');
    if (!canvas) return;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    renderPpoppiCanvas(this.ctx, {
      session: this.session,
      settings: this.state.settings,
      timeMs: performance.now(),
    });
  }

  render() {
    if (this.destroyed) return;
    this.todayIso = todayIso();
    this.root.innerHTML = renderPpoppiShell({
      state: this.state,
      screen: this.screen,
      settingsReturn: this.settingsReturn,
      selectedMode: this.selectedMode,
      selectedDifficulty: this.selectedDifficulty,
      selectedPracticeShape: this.selectedPracticeShape,
      paused: this.paused,
      resetArmed: this.resetArmed,
      notice: this.notice,
      todayIso: this.todayIso,
      muted: this.state.settings.muted,
      session: this.session,
      timeAttackSolved: this.timeAttackSolved,
      lastResult: this.lastResult,
    });

    if (this.screen === 'playing') {
      this.attachCanvas();
      this.startLoop();
    } else {
      this.detachCanvasEvents();
      this.stopLoop();
    }
  }

  updateHudNumbers() {
    if (!this.session || this.screen !== 'playing') return;
    const timerEl = this.root.querySelector('[data-test="ppoppi-timer"]');
    const progEl = this.root.querySelector('[data-test="ppoppi-progress"]');
    const accEl = this.root.querySelector('[data-test="ppoppi-accuracy"]');
    const misEl = this.root.querySelector('[data-test="ppoppi-mistakes"]');
    const intEl = this.root.querySelector('[data-test="ppoppi-integrity"]');
    const meterWrap = this.root.querySelector('.pp-crack-meter');
    const meterFill = this.root.querySelector('.pp-crack-track > span');

    const s = this.session;
    const sec = Math.max(0, Math.ceil(s.timeLimitSec > 0 ? s.timeRemainingSec : s.elapsedSec));
    const clock = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    if (timerEl) timerEl.textContent = clock;
    if (progEl) progEl.textContent = `${Math.round(getProgressRatio(s) * 100)}%`;
    if (accEl) accEl.textContent = `${getAccuracyPct(s)}%`;
    if (misEl) misEl.textContent = String(s.damage.mistakes);

    const integrity = s.practiceNoCrack ? 100 : s.damage.integrityPct;
    const status = s.practiceNoCrack ? 'safe' : s.damage.status;
    const label = s.practiceNoCrack
      ? 'Bebas'
      : status === 'critical'
        ? 'Kritis'
        : status === 'warning'
          ? 'Waspada'
          : status === 'shattered'
            ? 'Pecah'
            : 'Aman';
    if (intEl) intEl.textContent = `${integrity}% · ${label}`;
    if (meterWrap) meterWrap.dataset.status = status;
    if (meterFill) meterFill.style.width = `${integrity}%`;
  }

  loop(nowMs) {
    if (this.destroyed || this.screen !== 'playing') return;
    const dtSec = Math.min(0.06, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (!this.paused && this.session) {
      const tickRes = tickSession(this.session, dtSec);
      if (tickRes.timeout) {
        this.audio.playSfx('shatter');
        this.completeRun(false);
        return;
      }
      if (tickRes.extractedDone) {
        if (this.session.mode === 'time-attack' && this.session.timeRemainingSec > 1) {
          this.advanceTimeAttack();
        } else {
          this.completeRun(true);
          return;
        }
      }
    }

    if (this.ctx) {
      renderPpoppiCanvas(this.ctx, {
        session: this.session,
        settings: this.state.settings,
        timeMs: nowMs,
      });
    }

    if (nowMs - this.lastHudSyncMs > 110) {
      this.lastHudSyncMs = nowMs;
      this.updateHudNumbers();
    }

    this.rafId = globalThis.requestAnimationFrame(this.loop);
  }

  advanceTimeAttack() {
    this.timeAttackSolved += 1;
    this.timeAttackScore += this.session.scoreSummary?.total || 1000;
    this.audio.playSfx('victory');
    const unlockedIds = SHAPES.filter((s) => this.state.unlockedShapes[s.id]).map((s) => s.id);
    const nextShapeId = unlockedIds[this.timeAttackSolved % unlockedIds.length] || 'triangle';
    const remaining = Math.min(90, this.session.timeRemainingSec + 8);
    this.session = createCarveSession({
      shapeId: nextShapeId,
      difficulty: this.selectedDifficulty,
      mode: 'time-attack',
      timeLimitSec: remaining,
      showGuide: this.state.settings.showGuide,
      seed: Date.now() & 0xffff,
    });
    this.render();
  }

  completeRun(completed) {
    if (!this.session || this.screen !== 'playing') return;
    const s = this.session;
    const accuracyPct = getAccuracyPct(s);
    const integrityPct = s.practiceNoCrack ? 100 : s.damage.integrityPct;

    let scoreSummary = s.scoreSummary;
    if (!scoreSummary) {
      scoreSummary = computePpoppiScore({
        completed,
        accuracyPct,
        integrityPct,
        elapsedSec: s.elapsedSec,
        parTimeSec: s.diffConfig.parTimeSec,
        mistakes: s.damage.mistakes,
        difficultyMultiplier: s.diffConfig.scoreMultiplier,
        practiceNoCrack: s.practiceNoCrack,
      });
    }

    if (s.mode === 'time-attack') {
      const totalSolved = this.timeAttackSolved + (completed ? 1 : 0);
      const totalScore = this.timeAttackScore + (completed ? scoreSummary.total : 0);
      scoreSummary = {
        ...scoreSummary,
        total: totalScore,
        stars: totalSolved >= 3 ? 3 : totalSolved >= 2 ? 2 : totalSolved >= 1 ? 1 : 0,
        coins: 20 + totalSolved * 28,
        xp: 35 + totalSolved * 40,
      };
    }

    const outcome = {
      mode: s.mode,
      level: s.level,
      shapeId: s.shapeId,
      difficulty: s.difficulty,
      completed: s.mode === 'time-attack' ? this.timeAttackSolved > 0 || completed : completed,
      failReason: s.failReason,
      accuracyPct,
      integrityPct,
      elapsedSec: s.elapsedSec,
      mistakes: s.damage.mistakes,
      timeAttackCount: this.timeAttackSolved + (completed ? 1 : 0),
      dateIso: this.todayIso,
      scoreSummary,
      ...scoreSummary,
    };

    const recorded = recordPpoppiOutcome(this.state, outcome);
    this.persist(recorded.state);
    this.lastResult = {
      ...outcome,
      unlockedAchievements: recorded.unlockedAchievements,
    };

    if (outcome.completed && s.mode !== 'practice') {
      this.audio.playSfx('victory');
      recordDailyGameCompletion('ppoppi', this.todayIso);
      recordCollectionReward({
        source: 'ppoppi',
        isDaily: true,
        completedRun: true,
        statDelta: { ppoppiExtracted: Math.max(1, outcome.timeAttackCount || 1) },
        eventKey: `ppoppi:${this.runId}`,
      });
    } else if (outcome.completed) {
      this.audio.playSfx('victory');
    }

    this.screen = 'result';
    this.paused = false;
    this.render();
  }

  startClassicLevel(levelNum) {
    const lvl = CLASSIC_LEVELS.find((l) => l.level === Number(levelNum)) || CLASSIC_LEVELS[0];
    this.selectedMode = 'classic';
    this.currentLevel = lvl.level;
    this.runId = makeRunId();
    this.paused = false;
    this.notice = '';
    this.session = createCarveSession({
      shapeId: lvl.shapeId,
      difficulty: lvl.difficulty,
      mode: 'classic',
      level: lvl.level,
      timeLimitSec: lvl.timeLimitSec,
      showGuide: this.state.settings.showGuide,
      seed: 1000 + lvl.level * 97,
    });
    this.audio.ensureContext();
    this.audio.startBgm();
    this.audio.playSfx('start');
    this.screen = 'playing';
    this.render();
  }

  startMode(mode) {
    this.selectedMode = mode;
    this.runId = makeRunId();
    this.paused = false;
    this.notice = '';
    this.audio.ensureContext();
    this.audio.startBgm();
    this.audio.playSfx('start');

    if (mode === 'classic') {
      const highestUnlocked =
        [...CLASSIC_LEVELS]
          .reverse()
          .find((l) => this.state.classicLevels[l.level]?.unlocked && !this.state.classicLevels[l.level]?.completed)
          ?.level || 1;
      this.startClassicLevel(highestUnlocked);
      return;
    }

    if (mode === 'time-attack') {
      this.timeAttackSolved = 0;
      this.timeAttackScore = 0;
      this.session = createCarveSession({
        shapeId: 'triangle',
        difficulty: this.selectedDifficulty,
        mode: 'time-attack',
        timeLimitSec: 90,
        showGuide: this.state.settings.showGuide,
        seed: Date.now() & 0xffff,
      });
    } else {
      const shapeId = this.state.unlockedShapes[this.selectedPracticeShape]
        ? this.selectedPracticeShape
        : 'triangle';
      this.session = createCarveSession({
        shapeId,
        difficulty: this.selectedDifficulty,
        mode: 'practice',
        timeLimitSec: 0,
        practiceNoCrack: this.state.settings.practiceNoCrack,
        showGuide: this.state.settings.showGuide,
        seed: 2026,
      });
    }

    this.screen = 'playing';
    this.render();
  }

  handlePointerDown(event) {
    if (this.screen !== 'playing' || this.paused || !this.session || !this.canvas) return;
    if (event.button !== undefined && event.button !== 0) return;
    this.audio.ensureContext();
    this.audio.startBgm();
    const pt = getCanvasPoint(this.canvas, event.clientX, event.clientY);
    const ev = beginScratch(this.session, pt, performance.now());
    if (ev.antiSkip) this.audio.playSfx('antiSkip');
    else this.audio.playSfx('resume');
  }

  handlePointerMove(event) {
    if (this.screen !== 'playing' || this.paused || !this.session || !this.canvas) return;
    const pt = getCanvasPoint(this.canvas, event.clientX, event.clientY);
    const ev = stepScratch(this.session, pt, performance.now());
    if (ev.crumb) this.audio.playSfx('scratch');
    if (ev.antiSkip) this.audio.playSfx('antiSkip');
    if (ev.crack) this.audio.playSfx('crack');
    if (ev.shattered) {
      this.audio.playSfx('shatter');
      globalThis.setTimeout(() => {
        if (!this.destroyed && this.screen === 'playing') this.completeRun(false);
      }, 650);
    } else if (ev.completed) {
      this.audio.playSfx('extract');
    }
  }

  handlePointerUp() {
    if (this.screen !== 'playing' || !this.session) return;
    if (this.session.isScratching) {
      endScratch(this.session);
      this.audio.playSfx('pause');
    }
  }

  handleKeyDown(event) {
    if (this.destroyed || this.screen !== 'playing') return;
    if (event.key === 'Escape' || event.key === ' ') {
      event.preventDefault();
      this.paused = !this.paused;
      this.audio.setPaused(this.paused);
      if (this.session) endScratch(this.session);
      this.render();
    } else if ((event.key === 'r' || event.key === 'R') && this.session?.mode === 'practice') {
      event.preventDefault();
      this.startMode('practice');
    }
  }

  handleInput(event) {
    const volKey = event.target?.dataset?.ppVolume;
    if (volKey) {
      const val = Math.max(0, Math.min(1, Number(event.target.value) / 100));
      this.persist({
        ...this.state,
        settings: { ...this.state.settings, [volKey]: val },
      });
      const labelStrong = event.target.parentElement?.querySelector('label strong');
      if (labelStrong) labelStrong.textContent = `${Math.round(val * 100)}%`;
      return;
    }

    const settingKey = event.target?.dataset?.ppSetting;
    if (settingKey) {
      const checked = Boolean(event.target.checked);
      this.persist({
        ...this.state,
        settings: { ...this.state.settings, [settingKey]: checked },
      });
      if (this.session) {
        if (settingKey === 'showGuide') this.session.showGuide = checked;
        if (settingKey === 'practiceNoCrack' && this.session.mode === 'practice') {
          this.session.practiceNoCrack = checked;
        }
      }
      this.render();
    }
  }

  handleClick(event) {
    const modeBtn = event.target.closest?.('[data-pp-mode]');
    if (modeBtn) {
      this.audio.playSfx('click');
      this.selectedMode = modeBtn.dataset.ppMode;
      this.notice = '';
      this.render();
      return;
    }

    const diffBtn = event.target.closest?.('[data-pp-diff]');
    if (diffBtn) {
      this.audio.playSfx('click');
      this.selectedDifficulty = diffBtn.dataset.ppDiff;
      this.render();
      return;
    }

    const shapeBtn = event.target.closest?.('[data-pp-practice-shape]');
    if (shapeBtn && !shapeBtn.disabled) {
      this.audio.playSfx('click');
      this.selectedPracticeShape = shapeBtn.dataset.ppPracticeShape;
      this.render();
      return;
    }

    const buyBtn = event.target.closest?.('[data-pp-buy]');
    if (buyBtn) {
      const [kind, id] = buyBtn.dataset.ppBuy.split(':');
      const catalog = { shape: SHAPE_BY_ID, skin: NEEDLE_SKIN_BY_ID, theme: TABLE_THEME_BY_ID }[kind];
      const res = unlockItemWithCoins(this.state, kind, id, catalog?.[id]?.cost || 0);
      if (res.ok) {
        this.audio.playSfx('unlock');
        this.persist(res.state);
        this.notice = 'Item berhasil dibuka dan disimpan!';
      } else {
        this.audio.playSfx('antiSkip');
        this.notice = res.reason;
      }
      this.render();
      return;
    }

    const equipBtn = event.target.closest?.('[data-pp-equip]');
    if (equipBtn) {
      const [kind, id] = equipBtn.dataset.ppEquip.split(':');
      this.audio.playSfx('click');
      const key = kind === 'skin' ? 'needleSkin' : 'tableTheme';
      this.persist({
        ...this.state,
        settings: { ...this.state.settings, [key]: id },
      });
      this.notice = 'Tampilan diperbarui.';
      this.render();
      return;
    }

    const actBtn = event.target.closest?.('[data-pp-action]');
    if (!actBtn) return;
    this.handleAction(actBtn.dataset.ppAction);
  }

  handleAction(action) {
    this.audio.ensureContext();
    switch (action) {
      case 'go-menu':
        this.audio.playSfx('click');
        this.paused = false;
        this.audio.setPaused(false);
        this.screen = 'menu';
        this.notice = '';
        this.render();
        break;
      case 'play-selected':
        this.startMode(this.selectedMode);
        break;
      case 'open-shop':
        this.audio.playSfx('click');
        this.notice = '';
        this.screen = 'shop';
        this.render();
        break;
      case 'open-howto':
        this.audio.playSfx('click');
        this.screen = 'howto';
        this.render();
        break;
      case 'open-settings':
        this.audio.playSfx('click');
        this.settingsReturn = this.screen === 'playing' ? 'playing' : 'menu';
        if (this.screen === 'playing') {
          this.paused = true;
          this.audio.setPaused(true);
        }
        this.resetArmed = false;
        this.screen = 'settings';
        this.render();
        break;
      case 'close-settings':
        this.audio.playSfx('click');
        this.screen = this.settingsReturn === 'playing' ? 'playing' : 'menu';
        if (this.screen === 'playing') {
          this.paused = false;
          this.audio.setPaused(false);
        }
        this.render();
        break;
      case 'toggle-mute':
        this.persist({
          ...this.state,
          settings: { ...this.state.settings, muted: !this.state.settings.muted },
        });
        this.render();
        break;
      case 'toggle-pause':
        this.audio.playSfx(this.paused ? 'resume' : 'pause');
        this.paused = !this.paused;
        this.audio.setPaused(this.paused);
        if (this.session) endScratch(this.session);
        this.render();
        break;
      case 'restart-run':
        if (this.session?.mode === 'classic' || this.lastResult?.mode === 'classic') {
          this.startClassicLevel(this.currentLevel);
        } else {
          this.startMode(this.session?.mode || this.lastResult?.mode || this.selectedMode);
        }
        break;
      case 'next-level':
        this.startClassicLevel(this.currentLevel + 1);
        break;
      case 'arm-reset':
        this.audio.playSfx('click');
        this.resetArmed = true;
        this.render();
        break;
      case 'cancel-reset':
        this.audio.playSfx('click');
        this.resetArmed = false;
        this.render();
        break;
      case 'confirm-reset':
        this.audio.playSfx('click');
        this.state = resetPpoppiState();
        this.audio.updateSettings(this.state.settings);
        this.resetArmed = false;
        this.notice = 'Progres PPOPPI telah direset.';
        this.screen = 'menu';
        this.render();
        break;
      case 'share-result':
        this.shareResult();
        break;
      default:
        break;
    }
  }

  shareResult() {
    if (!this.openShare || !this.lastResult) return;
    const r = this.lastResult;
    const shape = SHAPE_BY_ID[r.shapeId] || SHAPE_BY_ID.triangle;
    const diffLabel = DIFFICULTY_BY_ID[r.difficulty]?.label || 'Sedang';
    const text =
      getLocale() === 'en'
        ? `Sapa Asia · PPOPPI (${translateString(shape.name)}) · Score ${r.scoreSummary.total} (${r.scoreSummary.stars}★)`
        : `Sapa Asia · PPOPPI (${shape.name}) · Skor ${r.scoreSummary.total} (${r.scoreSummary.stars}★)`;
    this.openShare(
      {
        gameSlug: 'ppoppi',
        gameLabel: 'PPOPPI',
        editionLabel: diffLabel.toUpperCase(),
        eyebrow: 'PPOPPI · DALGONA',
        headline: r.completed ? `${shape.name.toUpperCase()} UTUH` : 'PERMEN RETAK',
        scoreValue: `${r.scoreSummary.total} POIN`,
        subline: `Akurasi ${r.accuracyPct}% · Integritas ${r.integrityPct}%`,
        stats: [
          { label: 'Bintang', value: `${r.scoreSummary.stars}/3` },
          { label: 'Integritas', value: `${r.integrityPct}%` },
          { label: 'Waktu', value: `${r.elapsedSec.toFixed(1)}d` },
        ],
        stubBadge: r.completed ? `${r.scoreSummary.stars} BINTANG` : 'COBA LAGI',
        celebrating: r.completed,
      },
      text,
    );
  }
}
