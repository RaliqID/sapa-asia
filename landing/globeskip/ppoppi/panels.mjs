import { escapeHtml } from '../shell.mjs';
import {
  ACHIEVEMENTS,
  CLASSIC_LEVELS,
  CONTROL_LINES,
  CREDIT_LINES,
  DIFFICULTIES,
  MODES,
  NEEDLE_SKINS,
  NEEDLE_SKIN_BY_ID,
  RULE_LINES,
  SHAPES,
  SHAPE_BY_ID,
  TABLE_THEMES,
  TUTORIAL_STEPS,
} from './data.mjs';
import { getAccuracyPct, getProgressRatio } from './engine.mjs';
import { getShapeSvgPath } from './shapes.mjs';

function starGlyph(filled) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" class="pp-star ${filled ? 'is-filled' : ''}">
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z" fill="${filled ? '#E2A856' : 'none'}" stroke="#4A2E1B" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`;
}

function renderStars(count, max = 3) {
  let out = '';
  for (let i = 1; i <= max; i += 1) {
    out += starGlyph(i <= count);
  }
  return `<span class="pp-stars" aria-label="${count} dari ${max} bintang">${out}</span>`;
}

function shapeBadgeSvg(shapeId, size = 44) {
  const path = getShapeSvgPath(shapeId, 24, 24, 15);
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 48 48" class="pp-shape-svg" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="#E2A856" stroke="#4A2E1B" stroke-width="2.4"/>
      <path d="${path}" fill="none" stroke="#4A2E1B" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>
  `;
}

function iconSvg(name, size = 18) {
  const stroke = 'fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  if (name === 'speaker') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" ${stroke}/><path d="M15.5 9a4.2 4.2 0 010 6" ${stroke}/><path d="M18 6.5a7.6 7.6 0 010 11" ${stroke}/></svg>`;
  }
  if (name === 'muted') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" ${stroke}/><path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5" ${stroke}/></svg>`;
  }
  if (name === 'sliders') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h8M16 7h4M4 12h4M12 12h8M4 17h9M17 17h3" ${stroke}/><path d="M14 5v4M10 10v4M15 15v4" ${stroke}/></svg>`;
  }
  if (name === 'coin') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" class="pp-coin-icon"><circle cx="12" cy="12" r="8.5" fill="#E2A856" stroke="#4A2E1B" stroke-width="1.8"/><circle cx="12" cy="12" r="5" fill="none" stroke="#7A4924" stroke-width="1.4"/><path d="M12 9.6l2.4 2.4-2.4 2.4-2.4-2.4z" fill="#7A4924"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5" ${stroke}/><circle cx="12" cy="12" r="3" ${stroke}/></svg>`;
}

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function getFeaturedShapeId(vm) {
  const { selectedMode, state, selectedPracticeShape } = vm;
  if (selectedMode === 'practice') {
    return state.unlockedShapes[selectedPracticeShape] ? selectedPracticeShape : 'triangle';
  }
  if (selectedMode === 'time-attack') return 'triangle';
  const next =
    [...CLASSIC_LEVELS].find((l) => state.classicLevels[l.level]?.unlocked && !state.classicLevels[l.level]?.completed) ||
    CLASSIC_LEVELS[CLASSIC_LEVELS.length - 1];
  return next.shapeId;
}

export function renderTopBar(vm) {
  const { state, screen, muted } = vm;

  return `
    <header class="pp-topbar">
      <h2 class="pp-title">PPOPPI</h2>

      <div class="pp-top-stats">
        <span class="pp-chip" title="Koin">
          ${iconSvg('coin', 17)}
          <strong data-test="ppoppi-coins">${state.coins}</strong>
        </span>
        <button type="button" class="pp-icon-btn" data-pp-action="toggle-mute" data-test="ppoppi-mute" aria-label="${muted ? 'Nyalakan suara' : 'Bisukan suara'}" aria-pressed="${muted ? 'true' : 'false'}">
          ${iconSvg(muted ? 'muted' : 'speaker')}
        </button>
        <button type="button" class="pp-icon-btn" data-pp-action="open-settings" data-test="ppoppi-settings" aria-label="Pengaturan">
          ${iconSvg('sliders')}
        </button>
        ${
          screen !== 'menu'
            ? `<button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="go-menu" data-test="ppoppi-menu-btn">Menu</button>`
            : ''
        }
      </div>
    </header>
  `;
}

export function renderMainMenu(vm) {
  const { state, selectedMode, selectedDifficulty, selectedPracticeShape, notice } = vm;
  const featuredShapeId = getFeaturedShapeId(vm);
  const featuredShape = SHAPE_BY_ID[featuredShapeId] || SHAPE_BY_ID.triangle;
  const candyPath = getShapeSvgPath(featuredShapeId, 120, 120, 66);
  const needleSkin = NEEDLE_SKIN_BY_ID[state.settings.needleSkin] || NEEDLE_SKIN_BY_ID['bamboo-pin'];

  const modeTabs = MODES.map((m) => {
    const active = selectedMode === m.id;
    return `
      <button type="button" class="pp-mode-tab ${active ? 'is-active' : ''}" data-pp-mode="${m.id}" data-test="ppoppi-mode-${m.id}" aria-pressed="${active ? 'true' : 'false'}">
        ${escapeHtml(m.label)}
      </button>
    `;
  }).join('');

  const diffPills = DIFFICULTIES.map((d) => {
    const active = selectedDifficulty === d.id;
    return `
      <button type="button" class="pp-pill ${active ? 'is-active' : ''}" data-pp-diff="${d.id}" data-test="ppoppi-diff-${d.id}" aria-pressed="${active ? 'true' : 'false'}">
        ${escapeHtml(d.label)}
      </button>
    `;
  }).join('');

  const practiceShapeOptions = SHAPES.map((s) => {
    const unlocked = Boolean(state.unlockedShapes[s.id]);
    const active = selectedPracticeShape === s.id;
    return `
      <button type="button" class="pp-mini-shape ${active ? 'is-active' : ''} ${unlocked ? '' : 'is-locked'}"
        data-pp-practice-shape="${s.id}" data-test="ppoppi-practice-shape-${s.id}" ${unlocked ? '' : 'disabled'} title="${unlocked ? s.name : 'Beli di Toko'}">
        ${shapeBadgeSvg(s.id, 30)}
        <span>${escapeHtml(s.name)}</span>
      </button>
    `;
  }).join('');

  const unlockedCount = Object.keys(state.unlockedShapes).length;

  return `
    <section class="pp-menu">
      <div class="pp-menu-main">
        <p class="pp-lead">Ukir pelan,<br>jangan retak.</p>

        <div class="pp-mode-tabs" role="group" aria-label="Mode permainan">${modeTabs}</div>

        ${
          selectedMode !== 'classic'
            ? `<div class="pp-diff-row">
          <span class="pp-label">Tingkat</span>
          <div class="pp-pill-row">${diffPills}</div>
        </div>`
            : ''
        }

        ${
          selectedMode === 'practice'
            ? `
          <div class="pp-practice-box">
            <div class="pp-practice-toggles">
              <label class="pp-check">
                <input type="checkbox" data-pp-setting="practiceNoCrack" data-test="ppoppi-practice-nocrack" ${state.settings.practiceNoCrack ? 'checked' : ''} />
                <span>Tanpa retak</span>
              </label>
              <label class="pp-check">
                <input type="checkbox" data-pp-setting="showGuide" data-test="ppoppi-practice-guide" ${state.settings.showGuide ? 'checked' : ''} />
                <span>Garis bantu</span>
              </label>
            </div>
            <div class="pp-mini-shape-grid">${practiceShapeOptions}</div>
          </div>`
            : ''
        }

        ${notice ? `<div class="pp-notice" role="status">${escapeHtml(notice)}</div>` : ''}

        <div class="pp-actions">
          <button type="button" class="pp-btn pp-btn-primary pp-btn-lg" data-pp-action="play-selected" data-test="ppoppi-play">Mulai</button>
          <button type="button" class="pp-btn pp-btn-ghost" data-pp-action="open-shop" data-test="ppoppi-open-shop">Toko</button>
          <button type="button" class="pp-btn pp-btn-ghost" data-pp-action="open-howto" data-test="ppoppi-open-howto">Panduan</button>
        </div>

        <footer class="pp-stats-line">
          <span>Skor terbaik <strong>${state.stats.bestScore}</strong></span>
          <span>Bentuk <strong>${unlockedCount} / ${SHAPES.length}</strong></span>
          <span>Time Attack <strong>${state.stats.bestTimeAttackCount}</strong></span>
        </footer>
      </div>

      <div class="pp-candy-card" aria-hidden="true">
        <svg viewBox="0 0 240 240" class="pp-candy-svg">
          <circle cx="120" cy="116" r="106" fill="#B87A44"/>
          <circle cx="120" cy="116" r="98" fill="#E2A856" stroke="#3B2110" stroke-width="5"/>
          <circle cx="120" cy="116" r="82" fill="none" stroke="#F3D7A5" stroke-width="2" opacity="0.7"/>
          <circle cx="120" cy="116" r="69" fill="none" stroke="#C68B59" stroke-width="1.5" stroke-dasharray="3 7" opacity="0.8"/>
          <path d="${candyPath}" fill="none" stroke="#7A431E" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" opacity="0.45"/>
          <path d="${candyPath}" fill="none" stroke="#FFF6E5" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
          <g transform="translate(164 178) rotate(-42.4) scale(0.64)">
            <g class="pp-candy-needle">
              <path d="M0 0L28 -5L28 3Z" fill="${needleSkin.tipColor}" stroke="#4A2E1B" stroke-width="1.8" stroke-linejoin="round"/>
              <rect x="26" y="-6" width="82" height="10" rx="4" fill="${needleSkin.bodyColor}" stroke="#4A2E1B" stroke-width="1.8"/>
              <rect x="74" y="-6" width="12" height="10" fill="${needleSkin.accentColor}"/>
            </g>
          </g>
        </svg>
        <span class="pp-candy-caption">${escapeHtml(featuredShape.name)}</span>
      </div>
    </section>
  `;
}

export function renderShopAndCollection(vm) {
  const { state, notice } = vm;

  const shapeCards = SHAPES.map((s) => {
    const unlocked = Boolean(state.unlockedShapes[s.id]);
    return `
      <div class="pp-shop-card ${unlocked ? 'is-owned' : ''}" title="${escapeHtml(s.hint)}">
        ${shapeBadgeSvg(s.id, 42)}
        <div class="pp-shop-info">
          <strong>${escapeHtml(s.name)}</strong>
        </div>
        ${
          unlocked
            ? `<span class="pp-owned-badge">Terbuka</span>`
            : `<button type="button" class="pp-btn pp-btn-secondary pp-btn-sm" data-pp-buy="shape:${s.id}" data-test="ppoppi-buy-shape-${s.id}">${s.cost} koin</button>`
        }
      </div>
    `;
  }).join('');

  const skinCards = NEEDLE_SKINS.map((sk) => {
    const owned = Boolean(state.unlockedSkins[sk.id]);
    const equipped = state.settings.needleSkin === sk.id;
    return `
      <div class="pp-shop-card ${equipped ? 'is-active' : ''}" title="${escapeHtml(sk.description)}">
        <span class="pp-swatch" style="background:${sk.bodyColor};border-color:${sk.accentColor}"></span>
        <div class="pp-shop-info">
          <strong>${escapeHtml(sk.name)}</strong>
        </div>
        ${
          equipped
            ? `<span class="pp-owned-badge">Dipakai</span>`
            : owned
              ? `<button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-equip="skin:${sk.id}">Pakai</button>`
              : `<button type="button" class="pp-btn pp-btn-secondary pp-btn-sm" data-pp-buy="skin:${sk.id}">${sk.cost} koin</button>`
        }
      </div>
    `;
  }).join('');

  const themeCards = TABLE_THEMES.map((th) => {
    const owned = Boolean(state.unlockedThemes[th.id]);
    const equipped = state.settings.tableTheme === th.id;
    return `
      <div class="pp-shop-card ${equipped ? 'is-active' : ''}" title="${escapeHtml(th.description)}">
        <span class="pp-swatch" style="background:${th.woodTop};border-color:${th.clothAccent}"></span>
        <div class="pp-shop-info">
          <strong>${escapeHtml(th.name)}</strong>
        </div>
        ${
          equipped
            ? `<span class="pp-owned-badge">Dipakai</span>`
            : owned
              ? `<button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-equip="theme:${th.id}">Pakai</button>`
              : `<button type="button" class="pp-btn pp-btn-secondary pp-btn-sm" data-pp-buy="theme:${th.id}">${th.cost} koin</button>`
        }
      </div>
    `;
  }).join('');

  const achCards = ACHIEVEMENTS.map((a) => {
    const done = Boolean(state.achievements[a.id]);
    return `
      <div class="pp-ach-card ${done ? 'is-done' : ''}" title="${escapeHtml(a.description)}">
        <span class="pp-ach-dot" aria-hidden="true"></span>
        <strong>${escapeHtml(a.title)}</strong>
      </div>
    `;
  }).join('');

  return `
    <section class="pp-panel">
      <div class="pp-panel-header">
        <h3>Toko</h3>
        <button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="go-menu">Kembali</button>
      </div>
      ${notice ? `<div class="pp-notice" role="status">${escapeHtml(notice)}</div>` : ''}
      <div class="pp-shop-section">
        <h4>Bentuk</h4>
        <div class="pp-shop-grid">${shapeCards}</div>
      </div>
      <div class="pp-shop-split">
        <div>
          <h4>Jarum</h4>
          <div class="pp-shop-stack">${skinCards}</div>
        </div>
        <div>
          <h4>Meja</h4>
          <div class="pp-shop-stack">${themeCards}</div>
        </div>
      </div>
      <div class="pp-shop-section">
        <h4>Pencapaian <span class="pp-count">${Object.keys(state.achievements).length} / ${ACHIEVEMENTS.length}</span></h4>
        <div class="pp-ach-grid">${achCards}</div>
      </div>
    </section>
  `;
}

export function renderPlayingScreen(vm) {
  const { session, paused, timeAttackSolved } = vm;
  const pct = Math.round(getProgressRatio(session) * 100);
  const acc = getAccuracyPct(session);
  const integrity = session.practiceNoCrack ? 100 : session.damage.integrityPct;
  const status = session.practiceNoCrack ? 'safe' : session.damage.status;
  const statusLabel = session.practiceNoCrack
    ? 'Bebas'
    : status === 'critical'
      ? 'Kritis'
      : status === 'warning'
        ? 'Waspada'
        : status === 'shattered'
          ? 'Pecah'
          : 'Aman';

  const modeTitle =
    session.mode === 'classic'
      ? 'Klasik'
      : session.mode === 'time-attack'
        ? `Time Attack · ${timeAttackSolved}`
        : 'Latihan';

  const timeLabel =
    session.timeLimitSec > 0 ? formatClock(session.timeRemainingSec) : formatClock(session.elapsedSec);

  return `
    <section class="pp-play-wrap">
      <div class="pp-hud">
        <div class="pp-hud-group">
          <span class="pp-tag">${escapeHtml(modeTitle)}</span>
          <span class="pp-hud-item"><span class="pp-hud-k">Waktu</span> <strong data-test="ppoppi-timer">${timeLabel}</strong></span>
          <span class="pp-hud-item"><span class="pp-hud-k">Progres</span> <strong data-test="ppoppi-progress">${pct}%</strong></span>
          <span class="pp-hud-item pp-sr-only">Akurasi <strong data-test="ppoppi-accuracy">${acc}%</strong></span>
        </div>

        <div class="pp-crack-meter" data-status="${status}">
          <div class="pp-crack-label">
            <span>Integritas</span>
            <strong data-test="ppoppi-integrity">${integrity}% · ${statusLabel}</strong>
          </div>
          <div class="pp-crack-track"><span style="width:${integrity}%"></span></div>
        </div>

        <div class="pp-hud-actions">
          ${
            session.mode === 'practice'
              ? `<button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="restart-run" data-test="ppoppi-practice-reset">Reset</button>`
              : ''
          }
          <button type="button" class="pp-btn pp-btn-secondary pp-btn-sm" data-pp-action="toggle-pause" data-test="ppoppi-pause">
            ${paused ? 'Lanjutkan' : 'Jeda'}
          </button>
        </div>
      </div>

      <div class="pp-stage">
        <canvas width="1280" height="720" class="pp-canvas" data-test="ppoppi-canvas" aria-label="Kanvas ukir dalgona Ppoppi"></canvas>

        ${
          paused
            ? `
          <div class="pp-overlay" role="dialog" aria-label="Permainan Dijeda" data-test="ppoppi-pause-modal">
            <div class="pp-modal">
              <h3>Dijeda</h3>
              <p>Progres aman.</p>
              <div class="pp-modal-actions">
                <button type="button" class="pp-btn pp-btn-primary" data-pp-action="toggle-pause" data-test="ppoppi-resume">Lanjutkan</button>
                <button type="button" class="pp-btn pp-btn-secondary" data-pp-action="restart-run">Ulangi</button>
                <button type="button" class="pp-btn pp-btn-ghost" data-pp-action="go-menu">Menu Utama</button>
              </div>
            </div>
          </div>`
            : ''
        }
      </div>
    </section>
  `;
}

export function renderResultScreen(vm) {
  const { lastResult, state } = vm;
  if (!lastResult) return renderMainMenu(vm);

  const s = lastResult.scoreSummary;
  const shape = SHAPE_BY_ID[lastResult.shapeId] || SHAPE_BY_ID.triangle;
  const hasNextLevel =
    lastResult.mode === 'classic' &&
    lastResult.completed &&
    lastResult.level < CLASSIC_LEVELS.length &&
    state.classicLevels[lastResult.level + 1]?.unlocked;

  const title = lastResult.completed
    ? `${shape.name} Utuh`
    : lastResult.failReason === 'timeout'
      ? 'Waktu Habis'
      : 'Permen Pecah';

  return `
    <section class="pp-panel pp-result" data-test="ppoppi-result">
      <div class="pp-result-head">
        ${shapeBadgeSvg(lastResult.shapeId, 72)}
        <div class="pp-result-title">
          <h3>${escapeHtml(title)}</h3>
          <div class="pp-result-stars">${renderStars(s.stars)}</div>
        </div>
        <div class="pp-result-total">
          <span>Skor</span>
          <strong data-test="ppoppi-final-score">${s.total}</strong>
        </div>
      </div>

      <div class="pp-score-grid">
        <div><span>Dasar</span><strong>${s.base}</strong></div>
        <div><span>Akurasi ${lastResult.accuracyPct}%</span><strong>+${s.accuracyBonus}</strong></div>
        <div><span>Integritas ${lastResult.integrityPct}%</span><strong>+${s.integrityBonus}</strong></div>
        <div><span>Waktu ${lastResult.elapsedSec.toFixed(1)}d</span><strong>+${s.timeBonus}</strong></div>
        <div><span>Kesalahan ${lastResult.mistakes}x</span><strong>-${s.mistakePenalty}</strong></div>
      </div>

      <div class="pp-reward-strip">
        <span>+${s.coins} koin</span>
        <span>+${s.xp} XP</span>
        ${
          lastResult.unlockedAchievements?.length
            ? `<span>${lastResult.unlockedAchievements.length} pencapaian baru</span>`
            : ''
        }
      </div>

      <div class="pp-modal-actions pp-result-actions">
        ${
          hasNextLevel
            ? `<button type="button" class="pp-btn pp-btn-primary" data-pp-action="next-level" data-test="ppoppi-next-level">Lanjut</button>`
            : ''
        }
        <button type="button" class="pp-btn ${hasNextLevel ? 'pp-btn-secondary' : 'pp-btn-primary'}" data-pp-action="restart-run" data-test="ppoppi-retry">Ulangi</button>
        <button type="button" class="pp-btn pp-btn-ghost" data-pp-action="share-result" data-test="ppoppi-share">Bagikan</button>
        <button type="button" class="pp-btn pp-btn-ghost" data-pp-action="go-menu">Menu</button>
      </div>
    </section>
  `;
}

export function renderSettingsScreen(vm) {
  const { state, resetArmed, settingsReturn } = vm;
  const { settings } = state;

  return `
    <section class="pp-panel">
      <div class="pp-panel-header">
        <h3>Pengaturan</h3>
        <button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="close-settings">Kembali</button>
      </div>

      <div class="pp-settings-grid">
        <div class="pp-slider-row">
          <label for="pp-master">Utama <strong>${Math.round(settings.master * 100)}%</strong></label>
          <input id="pp-master" type="range" min="0" max="100" value="${Math.round(settings.master * 100)}" data-pp-volume="master" data-test="ppoppi-vol-master" />
        </div>
        <div class="pp-slider-row">
          <label for="pp-music">Musik <strong>${Math.round(settings.music * 100)}%</strong></label>
          <input id="pp-music" type="range" min="0" max="100" value="${Math.round(settings.music * 100)}" data-pp-volume="music" data-test="ppoppi-vol-music" />
        </div>
        <div class="pp-slider-row">
          <label for="pp-sfx">Efek <strong>${Math.round(settings.sfx * 100)}%</strong></label>
          <input id="pp-sfx" type="range" min="0" max="100" value="${Math.round(settings.sfx * 100)}" data-pp-volume="sfx" data-test="ppoppi-vol-sfx" />
        </div>
      </div>

      <div class="pp-practice-toggles pp-settings-checks">
        <label class="pp-check">
          <input type="checkbox" data-pp-setting="muted" ${settings.muted ? 'checked' : ''} />
          <span>Bisukan suara</span>
        </label>
        <label class="pp-check">
          <input type="checkbox" data-pp-setting="showGuide" ${settings.showGuide ? 'checked' : ''} />
          <span>Tampilkan arah ukir</span>
        </label>
      </div>

      <div class="pp-danger-box">
        <span>Reset progres lokal</span>
        ${
          resetArmed
            ? `<div class="pp-hud-actions">
                <button type="button" class="pp-btn pp-btn-danger pp-btn-sm" data-pp-action="confirm-reset" data-test="ppoppi-confirm-reset">Ya, hapus</button>
                <button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="cancel-reset">Batal</button>
              </div>`
            : `<button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="arm-reset" data-test="ppoppi-arm-reset">Reset data</button>`
        }
      </div>
    </section>
  `;
}

export function renderHowToScreen() {
  const steps = TUTORIAL_STEPS.map(
    (s) => `
    <div class="pp-howto-card">
      <span class="pp-step-num">${s.step}</span>
      <strong>${escapeHtml(s.title)}</strong>
      <p>${escapeHtml(s.body)}</p>
    </div>`,
  ).join('');

  return `
    <section class="pp-panel">
      <div class="pp-panel-header">
        <h3>Panduan</h3>
        <button type="button" class="pp-btn pp-btn-ghost pp-btn-sm" data-pp-action="go-menu">Kembali</button>
      </div>
      <div class="pp-howto-grid">${steps}</div>
      <div class="pp-info-cols">
        <div>
          <h4>Kontrol</h4>
          <ul>${CONTROL_LINES.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
        </div>
        <div>
          <h4>Aturan</h4>
          <ul>${RULE_LINES.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
        </div>
        <div>
          <h4>Kredit</h4>
          <ul>${CREDIT_LINES.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>
  `;
}

export function renderPpoppiShell(vm) {
  let body = '';
  if (vm.screen === 'shop') body = renderShopAndCollection(vm);
  else if (vm.screen === 'playing') body = renderPlayingScreen(vm);
  else if (vm.screen === 'result') body = renderResultScreen(vm);
  else if (vm.screen === 'settings') body = renderSettingsScreen(vm);
  else if (vm.screen === 'howto') body = renderHowToScreen();
  else body = renderMainMenu(vm);

  return `
    <div class="ppoppi-shell" data-screen="${escapeHtml(vm.screen)}">
      ${renderTopBar(vm)}
      ${body}
    </div>
  `;
}
