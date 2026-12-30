import { hubArtHtml, iconHtml } from '../icons.mjs';
import { getLocale } from '../../i18n.mjs';
import { escapeHtml } from '../shell.mjs';
import {
  ACHIEVEMENT_BY_ID,
  ACHIEVEMENTS,
  CONTROL_LINES,
  CREDIT_LINES,
  DIFFICULTIES,
  DIFFICULTY_BY_ID,
  MODE_BY_ID,
  MODES,
  PITS_PER_SIDE,
  RULE_LINES,
  SPEEDS,
  THEMES,
  TOTAL_SEEDS,
  TUTORIAL_STEPS,
} from './data.mjs';
import { describeMove, getLegalMoves, totalSeeds } from './engine.mjs';
import { getAchievementCount, getWinRate } from './storage.mjs';

export function renderTopBar({ screen, state, mode, paused }) {
  const muted = Boolean(state?.settings?.muted);
  const modeLabel = MODE_BY_ID[mode]?.shortLabel || 'Menu';
  const showBack = screen !== 'menu';
  return `
    <header class="congklak-topbar">
      <div class="congklak-brand">
        <span class="congklak-brand-icon">${iconHtml('congklak', 'h-5 w-5')}</span>
        <div>
          <strong class="congklak-brand-title">Congklak Challenge</strong>
        </div>
      </div>
      <div class="congklak-top-actions">
        <span class="congklak-pill" data-test="congklak-screen-pill">${escapeHtml(
          screen === 'playing' ? (paused ? 'Jeda' : modeLabel) : modeLabel,
        )}</span>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="toggle-mute" data-test="congklak-mute-btn" aria-pressed="${muted ? 'true' : 'false'}" aria-label="${muted ? 'Aktifkan suara congklak' : 'Bisukan suara congklak'}">
          ${iconHtml(muted ? 'volumeX' : 'volume2', 'h-4 w-4')}
          <span>${muted ? 'Bisu' : 'Suara'}</span>
        </button>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="open-settings" data-test="congklak-top-settings">
          ${iconHtml('settings', 'h-4 w-4')}
          <span>Setelan</span>
        </button>
        ${
          showBack
            ? `<button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="go-menu" data-test="congklak-top-menu">${iconHtml('arrowLeft', 'h-4 w-4')}<span>Menu</span></button>`
            : ''
        }
      </div>
    </header>
  `;
}

export function renderStorageNotice(storageStatus, errorNotice) {
  const parts = [];
  if (errorNotice) {
    parts.push(`
      <div class="congklak-alert congklak-alert-error" role="alert" data-test="congklak-error-banner">
        <div>
          <strong>Terjadi kendala</strong>
          <p>${escapeHtml(errorNotice)}</p>
        </div>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="retry-storage" data-test="congklak-retry-btn">Coba Lagi</button>
      </div>
    `);
  }
  if (storageStatus?.status === 'unavailable') {
    parts.push(`
      <div class="congklak-alert congklak-alert-warn" data-test="congklak-storage-warn">
        <strong>Penyimpanan lokal tidak tersedia</strong>
        <p>Progres statistik dan simpanan pertandingan hanya bertahan selama tab ini terbuka.</p>
      </div>
    `);
  } else if (storageStatus?.status === 'partial') {
    parts.push(`
      <div class="congklak-alert congklak-alert-warn" data-test="congklak-storage-warn">
        <strong>Penyimpanan baca-saja</strong>
        <p>Browser mengizinkan membaca data, tetapi menulis progres baru dibatasi.</p>
      </div>
    `);
  }
  return parts.join('');
}

export function renderMenuPanel({ state, storageStatus, errorNotice }) {
  const s = state.stats;
  const saved = state.savedGame;
  const unlocked = getAchievementCount(state);
  const savedModeLabel = saved ? MODE_BY_ID[saved.mode]?.label || saved.mode : '';
  return `
    <section class="congklak-panel congklak-menu" data-test="congklak-menu-screen">
      ${renderStorageNotice(storageStatus, errorNotice)}
      <div class="congklak-hero">
        <div class="congklak-hero-copy">
          <span class="congklak-kicker">PERMAINAN PAPAN NUSANTARA · 7 × 7</span>
          <h1 class="congklak-title">Congklak Challenge</h1>
          <p class="congklak-lead">Sebar 98 biji di 14 lubang dan 2 lumbung. Kejar giliran ekstra, tangkap biji di lubang seberang, dan taklukkan AI Minimax atau lawan di satu layar.</p>
          <div class="congklak-menu-primary">
            <button type="button" class="congklak-btn congklak-btn-primary congklak-btn-lg" data-congklak-action="open-mode" data-test="congklak-play-btn">
              ${iconHtml('play', 'h-4 w-4')}
              <span>Mulai Bermain</span>
            </button>
            ${
              saved
                ? `<button type="button" class="congklak-btn congklak-btn-gold congklak-btn-lg" data-congklak-action="resume-saved" data-test="congklak-resume-btn">
                    ${iconHtml('rotateCcw', 'h-4 w-4')}
                    <span>Lanjutkan (${escapeHtml(savedModeLabel)} · ${saved.game.stores[0]}-${saved.game.stores[1]})</span>
                  </button>`
                : ''
            }
            <button type="button" class="congklak-btn congklak-btn-lg" data-congklak-action="start-tutorial" data-test="congklak-tutorial-btn">
              ${iconHtml('helpCircle', 'h-4 w-4')}
              <span>Tutorial</span>
            </button>
          </div>
          <div class="congklak-quick-strip" role="group" aria-label="Main cepat 1 klik">
            <button type="button" class="congklak-quick-btn" data-congklak-action="quick-ai" data-test="congklak-quick-ai">
              ${iconHtml('play', 'h-3.5 w-3.5')}
              <span>Cepat: Lawan AI</span>
            </button>
            <button type="button" class="congklak-quick-btn" data-congklak-action="quick-local" data-test="congklak-quick-local">
              ${iconHtml('compass', 'h-3.5 w-3.5')}
              <span>Cepat: 2 Pemain</span>
            </button>
          </div>
        </div>
        <div class="congklak-menu-showcase">
          <div class="congklak-menu-board" aria-hidden="true">
            ${hubArtHtml('congklak-challenge')}
          </div>
          <div class="congklak-menu-stats">
            <div class="congklak-stat-card">
              <span>Total Laga</span>
              <strong>${s.gamesPlayed}</strong>
            </div>
            <div class="congklak-stat-card">
              <span>Kemenangan</span>
              <strong>${s.wins} (${getWinRate(s)}%)</strong>
            </div>
            <div class="congklak-stat-card">
              <span>Lumbung Terbaik</span>
              <strong>${s.bestStore}</strong>
            </div>
            <div class="congklak-stat-card">
              <span>Pencapaian</span>
              <strong>${unlocked}/${ACHIEVEMENTS.length}</strong>
            </div>
          </div>
        </div>
      </div>
      <div class="congklak-menu-links">
        <button type="button" class="congklak-btn" data-congklak-action="open-stats" data-test="congklak-stats-btn">
          ${iconHtml('trophy', 'h-4 w-4')}
          <span>Statistik &amp; Pencapaian</span>
        </button>
        <button type="button" class="congklak-btn" data-congklak-action="open-settings" data-test="congklak-settings-btn">
          ${iconHtml('settings', 'h-4 w-4')}
          <span>Pengaturan &amp; Tema</span>
        </button>
        <button type="button" class="congklak-btn" data-congklak-action="open-rules" data-test="congklak-rules-btn">
          ${iconHtml('book', 'h-4 w-4')}
          <span>Aturan &amp; Kredit</span>
        </button>
      </div>
    </section>
  `;
}

export function renderModePanel({ selectedMode, selectedDifficulty, state }) {
  const settings = state.settings;
  const saved = state.savedGame;
  const modeCards = MODES.map((m) => {
    const active = selectedMode === m.id;
    return `
      <button type="button" class="congklak-choice ${active ? 'is-active' : ''}" data-congklak-mode="${m.id}" data-test="congklak-mode-${m.id}" aria-pressed="${active ? 'true' : 'false'}">
        <strong>${escapeHtml(m.label)}</strong>
        <span>${escapeHtml(m.description)}</span>
      </button>
    `;
  }).join('');

  const diffCards = DIFFICULTIES.map((d) => {
    const active = selectedDifficulty === d.id;
    return `
      <button type="button" class="congklak-choice ${active ? 'is-active' : ''}" data-congklak-diff="${d.id}" data-test="congklak-diff-${d.id}" aria-pressed="${active ? 'true' : 'false'}">
        <strong>${escapeHtml(d.label)}</strong>
        <span>${escapeHtml(d.description)}</span>
      </button>
    `;
  }).join('');

  const themePills = THEMES.map((t) => {
    const active = settings.theme === t.id;
    return `
      <button type="button" class="congklak-pill-btn ${active ? 'is-active' : ''}" data-congklak-theme="${t.id}" data-test="congklak-theme-${t.id}" aria-pressed="${active ? 'true' : 'false'}">
        <span class="congklak-swatch" style="background:${t.palette.boardMid};border-color:${t.palette.boardEdge}"></span>
        <span>${escapeHtml(t.label)}</span>
      </button>
    `;
  }).join('');

  const speedPills = SPEEDS.map((sp) => {
    const active = settings.speed === sp.id;
    return `
      <button type="button" class="congklak-pill-btn ${active ? 'is-active' : ''}" data-congklak-speed="${sp.id}" data-test="congklak-speed-${sp.id}" aria-pressed="${active ? 'true' : 'false'}">
        <span>${escapeHtml(sp.label)}</span>
      </button>
    `;
  }).join('');

  return `
    <section class="congklak-panel" data-test="congklak-mode-screen">
      <div class="congklak-panel-head">
        <div>
          <span class="congklak-kicker">KONFIGURASI PERTANDINGAN</span>
          <h2>Pilih Mode Permainan</h2>
        </div>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="go-menu" data-test="congklak-mode-back">Kembali</button>
      </div>
      <div class="congklak-choice-grid">${modeCards}</div>
      ${
        selectedMode === 'ai'
          ? `<div class="congklak-subblock">
              <h3>Tingkat Kesulitan AI</h3>
              <div class="congklak-choice-grid congklak-choice-grid-3">${diffCards}</div>
            </div>`
          : ''
      }
      <div class="congklak-subblock congklak-split-2">
        <div>
          <h3>Tema Papan</h3>
          <div class="congklak-pill-row">${themePills}</div>
        </div>
        <div>
          <h3>Kecepatan Animasi</h3>
          <div class="congklak-pill-row">${speedPills}</div>
        </div>
      </div>
      <div class="congklak-panel-foot">
        <button type="button" class="congklak-btn congklak-btn-primary congklak-btn-lg" data-congklak-action="start-match" data-test="congklak-start-btn">
          ${iconHtml('play', 'h-4 w-4')}
          <span>${selectedMode === 'tutorial' ? 'Buka Tutorial' : 'Mulai Laga'}</span>
        </button>
        ${
          saved
            ? `<button type="button" class="congklak-btn congklak-btn-gold" data-congklak-action="resume-saved" data-test="congklak-mode-resume">Lanjutkan Simpanan (${saved.game.stores[0]}-${saved.game.stores[1]})</button>`
            : ''
        }
      </div>
    </section>
  `;
}

function renderPauseOverlay({ notice }) {
  return `
    <div class="congklak-overlay" role="dialog" aria-modal="true" aria-label="Menu Jeda" data-test="congklak-pause-overlay">
      <div class="congklak-modal">
        <span class="congklak-kicker">PERMAINAN DIJEDA</span>
        <h2>Menu Jeda</h2>
        ${notice ? `<p class="congklak-modal-note">${escapeHtml(notice)}</p>` : ''}
        <div class="congklak-modal-actions">
          <button type="button" class="congklak-btn congklak-btn-primary" data-congklak-action="toggle-pause" data-test="congklak-resume-play">Lanjutkan</button>
          <button type="button" class="congklak-btn" data-congklak-action="save-now" data-test="congklak-pause-save">Simpan Permainan</button>
          <button type="button" class="congklak-btn" data-congklak-action="restart-match" data-test="congklak-pause-restart">Ulangi dari Awal</button>
          <button type="button" class="congklak-btn" data-congklak-action="open-settings" data-test="congklak-pause-settings">Pengaturan</button>
          <button type="button" class="congklak-btn" data-congklak-action="go-menu" data-test="congklak-pause-menu">Keluar ke Menu</button>
        </div>
      </div>
    </div>
  `;
}

function renderHandoverOverlay(player) {
  const name = player === 0 ? 'Pemain 1 (Baris Bawah)' : 'Pemain 2 (Baris Atas)';
  return `
    <div class="congklak-overlay" role="dialog" aria-modal="true" aria-label="Serah Terima Giliran" data-test="congklak-handover-overlay">
      <div class="congklak-modal">
        <span class="congklak-kicker">MULTIPLAYER LOKAL</span>
        <h2>Giliran ${escapeHtml(name)}</h2>
        <p class="congklak-lead">Serahkan perangkat kepada ${escapeHtml(name)}, lalu tekan tombol di bawah untuk melangkah.</p>
        <div class="congklak-modal-actions">
          <button type="button" class="congklak-btn congklak-btn-primary congklak-btn-lg" data-congklak-action="confirm-handover" data-test="congklak-handover-ready">Siap Bermain</button>
        </div>
      </div>
    </div>
  `;
}

export function renderPlayingPanel({
  game,
  displayState,
  mode,
  difficulty,
  animating,
  paused,
  handoverPlayer,
  hint,
  settings,
  notice,
  movePreviews = {},
}) {
  const shown = displayState || game;
  const p1Label = mode === 'local' ? 'Pemain 1' : 'Kamu';
  const p2Label =
    mode === 'local'
      ? 'Pemain 2'
      : mode === 'practice'
        ? 'AI Latihan'
        : `AI (${DIFFICULTY_BY_ID[difficulty]?.label || 'Sedang'})`;
  const turnText = animating
    ? 'Menyebar biji...'
    : game.finished
      ? 'Pertandingan selesai'
      : game.turn === 0
        ? `Giliran ${p1Label}`
        : `Giliran ${p2Label}`;
  const humanTurn =
    !animating && !paused && handoverPlayer === null && !game.finished && (mode === 'local' || game.turn === 0);
  const legal = humanTurn ? new Set(getLegalMoves(game)) : new Set();
  const showBadges = Boolean(humanTurn && (settings.showHints || mode === 'practice'));
  const rowOffset = mode === 'local' && game.turn === 1 ? PITS_PER_SIDE : 0;
  const pitButtons = Array.from({ length: PITS_PER_SIDE }, (_, i) => {
    const pit = rowOffset + i;
    const count = shown.pits[pit] ?? 0;
    const enabled = legal.has(pit);
    const labelNum = i + 1;
    const prev = showBadges ? movePreviews[pit] : null;
    const tagHtml = prev?.extraTurn
      ? '<span class="congklak-pit-tag is-extra">EKSTRA</span>'
      : prev?.capturedSeeds > 0
        ? `<span class="congklak-pit-tag is-capture">+${prev.capturedSeeds + 1}</span>`
        : '';
    return `
      <button type="button" class="congklak-pit-btn ${hint?.pit === pit ? 'is-hint' : ''} ${prev?.extraTurn ? 'has-extra' : prev?.capturedSeeds > 0 ? 'has-capture' : ''}" data-congklak-pit="${pit}" data-test="congklak-pit-${pit}" ${enabled ? '' : 'disabled'}>
        ${tagHtml}
        <span class="congklak-pit-key">${labelNum}</span>
        <strong>${count}</strong>
      </button>
    `;
  }).join('');
  const s0Pct = Math.round((shown.stores[0] / TOTAL_SEEDS) * 100);
  const s1Pct = Math.round((shown.stores[1] / TOTAL_SEEDS) * 100);

  const canHint = (settings.showHints || mode === 'practice') && humanTurn && !game.finished;
  const historyRows = game.history
    .slice(-8)
    .reverse()
    .map(
      (entry) => `
      <li class="congklak-history-item">
        <span class="congklak-history-num">#${entry.n}</span>
        <span>${escapeHtml(describeMove(entry, mode))}</span>
        <strong>${entry.stores[0]}-${entry.stores[1]}</strong>
      </li>
    `,
    )
    .join('');

  return `
    <section class="congklak-panel congklak-play-panel" data-test="congklak-play-screen">
      <div class="congklak-hud">
        <div class="congklak-player-card ${shown.turn === 0 && !shown.finished ? 'is-active' : ''}" data-test="congklak-p0-card">
          <div>
            <span class="congklak-kicker">BARIS BAWAH</span>
            <strong>${escapeHtml(p1Label)}</strong>
            <small>Tangkapan: ${shown.captures[0]} · Ekstra: ${shown.extraTurns[0]}</small>
          </div>
          <span class="congklak-score-badge" data-test="congklak-store-0">${shown.stores[0]}</span>
        </div>
        <div class="congklak-turn-center">
          <span class="congklak-turn-badge ${humanTurn ? 'is-you' : animating ? 'is-busy' : ''}" data-test="congklak-turn-label">${escapeHtml(turnText)}</span>
          <div class="congklak-tug-bar" aria-hidden="true">
            <span class="congklak-tug-p0" style="width:${s0Pct}%"></span>
            <span class="congklak-tug-p1" style="width:${s1Pct}%"></span>
          </div>
          <span class="congklak-seed-check" data-test="congklak-seed-total">Langkah ${shown.moveCount} · ${totalSeeds(shown)}/${TOTAL_SEEDS} biji</span>
        </div>
        <div class="congklak-player-card ${shown.turn === 1 && !shown.finished ? 'is-active' : ''}" data-test="congklak-p1-card">
          <div>
            <span class="congklak-kicker">BARIS ATAS</span>
            <strong>${escapeHtml(p2Label)}</strong>
            <small>Tangkapan: ${shown.captures[1]} · Ekstra: ${shown.extraTurns[1]}</small>
          </div>
          <span class="congklak-score-badge" data-test="congklak-store-1">${shown.stores[1]}</span>
        </div>
      </div>
      <div class="congklak-stage-wrap">
        <div class="congklak-stage">
          <canvas width="1280" height="720" data-test="congklak-canvas" aria-label="Papan Congklak 7 kali 7"></canvas>
          ${paused ? renderPauseOverlay({ notice }) : ''}
          ${!paused && handoverPlayer !== null ? renderHandoverOverlay(handoverPlayer) : ''}
        </div>
      </div>
      <div class="congklak-controls-bar">
        <div class="congklak-pit-strip" data-test="congklak-pit-row" aria-label="Pilih lubang dengan tombol 1 sampai 7">
          ${pitButtons}
        </div>
        <div class="congklak-action-strip">
          <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="hint" data-test="congklak-hint-btn" ${canHint ? '' : 'disabled'}>
            ${iconHtml('lightbulb', 'h-4 w-4')}
            <span>Petunjuk</span>
          </button>
          <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="save-now" data-test="congklak-save-btn" ${animating ? 'disabled' : ''}>
            ${iconHtml('save', 'h-4 w-4')}
            <span>Simpan</span>
          </button>
          <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="toggle-pause" data-test="congklak-pause-btn">
            ${iconHtml('pause', 'h-4 w-4')}
            <span data-i18n-skip>${paused ? (getLocale() === 'en' ? 'Resume' : 'Lanjut') : (getLocale() === 'en' ? 'Pause' : 'Jeda')}</span>
          </button>
        </div>
      </div>
      ${hint ? `<div class="congklak-notice-bar" data-test="congklak-hint-box"><strong>Saran Lubang ${hint.pit + 1}:</strong> ${escapeHtml(hint.reason)}</div>` : ''}
      ${notice ? `<div class="congklak-notice-bar" data-test="congklak-notice-box">${escapeHtml(notice)}</div>` : ''}
      <div class="congklak-history-box">
        <div class="congklak-history-head">
          <strong>Riwayat Langkah</strong>
          <span>Pintasan keyboard: tombol 1-7 untuk memilih lubang, Esc untuk jeda</span>
        </div>
        ${
          historyRows
            ? `<ul class="congklak-history-list" data-test="congklak-history">${historyRows}</ul>`
            : `<p class="congklak-empty" data-test="congklak-history-empty">Belum ada langkah. Klik lubang di barismu atau tekan angka 1 sampai 7 untuk mulai menyebar biji.</p>`
        }
      </div>
    </section>
  `;
}

export function renderTutorialPanel({ stepIndex, step, stepDone, game, animating }) {
  const total = TUTORIAL_STEPS.length;
  const isLast = stepIndex >= total - 1;
  const canMove = Boolean(step.interactive && !stepDone && !animating);
  const pitBtn =
    step.interactive && Number.isInteger(step.targetPit)
      ? `<button type="button" class="congklak-btn congklak-btn-gold" data-congklak-pit="${step.targetPit}" data-test="congklak-tutorial-move" ${canMove ? '' : 'disabled'}>
          Pilih Lubang ${step.targetPit + 1} (${game?.pits?.[step.targetPit] ?? 0} biji)
        </button>`
      : '';

  return `
    <section class="congklak-panel" data-test="congklak-tutorial-screen">
      <div class="congklak-panel-head">
        <div>
          <span class="congklak-kicker">TUTORIAL · LANGKAH ${stepIndex + 1} DARI ${total}</span>
          <h2>${escapeHtml(step.title)}</h2>
        </div>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="go-menu" data-test="congklak-tutorial-exit">Tutup Tutorial</button>
      </div>
      <div class="congklak-tutorial-box">
        <p class="congklak-lead">${escapeHtml(stepDone && step.afterText ? step.afterText : step.body)}</p>
        <div class="congklak-tutorial-actions">
          ${pitBtn}
          ${
            !step.interactive || stepDone
              ? `<button type="button" class="congklak-btn congklak-btn-primary" data-congklak-action="${isLast ? 'finish-tutorial' : 'next-tutorial'}" data-test="congklak-tutorial-next" ${animating ? 'disabled' : ''}>
                  <span>${isLast ? 'Selesai & Mulai Bermain' : 'Langkah Berikutnya'}</span>
                  ${iconHtml('arrowRight', 'h-4 w-4')}
                </button>`
              : `<span class="congklak-hint">Klik lubang yang berkedip di papan atau tombol emas di samping.</span>`
          }
        </div>
      </div>
      <div class="congklak-stage-wrap">
        <div class="congklak-stage">
          <canvas width="1280" height="720" data-test="congklak-canvas" aria-label="Papan Tutorial Congklak"></canvas>
        </div>
      </div>
    </section>
  `;
}

export function renderSettingsPanel({ settings, storageStatus, notice, resetArmed }) {
  const pct = (v) => Math.round((Number(v) || 0) * 100);
  const themeCards = THEMES.map((t) => {
    const active = settings.theme === t.id;
    return `
      <button type="button" class="congklak-choice ${active ? 'is-active' : ''}" data-congklak-theme="${t.id}" data-test="congklak-setting-theme-${t.id}" aria-pressed="${active ? 'true' : 'false'}">
        <strong>${escapeHtml(t.label)}</strong>
        <span>${escapeHtml(t.description)}</span>
      </button>
    `;
  }).join('');
  const speedCards = SPEEDS.map((sp) => {
    const active = settings.speed === sp.id;
    return `
      <button type="button" class="congklak-pill-btn ${active ? 'is-active' : ''}" data-congklak-speed="${sp.id}" data-test="congklak-setting-speed-${sp.id}" aria-pressed="${active ? 'true' : 'false'}">
        <span>${escapeHtml(sp.label)}</span>
      </button>
    `;
  }).join('');

  return `
    <section class="congklak-panel" data-test="congklak-settings-screen">
      <div class="congklak-panel-head">
        <div>
          <span class="congklak-kicker">PREFERENSI PEMAIN</span>
          <h2>Pengaturan &amp; Tema</h2>
        </div>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="close-settings" data-test="congklak-settings-back">Kembali</button>
      </div>
      ${renderStorageNotice(storageStatus, '')}
      ${notice ? `<div class="congklak-notice-bar" data-test="congklak-settings-notice">${escapeHtml(notice)}</div>` : ''}
      <div class="congklak-settings-grid">
        <label class="congklak-range">
          <span>Volume Utama (${pct(settings.master)}%)</span>
          <input type="range" min="0" max="100" value="${pct(settings.master)}" data-congklak-slider="master" data-test="congklak-slider-master">
        </label>
        <label class="congklak-range">
          <span>Volume Musik Latar (${pct(settings.music)}%)</span>
          <input type="range" min="0" max="100" value="${pct(settings.music)}" data-congklak-slider="music" data-test="congklak-slider-music">
        </label>
        <label class="congklak-range">
          <span>Volume Efek Suara (${pct(settings.sfx)}%)</span>
          <input type="range" min="0" max="100" value="${pct(settings.sfx)}" data-congklak-slider="sfx" data-test="congklak-slider-sfx">
        </label>
      </div>
      <div class="congklak-toggle-row">
        <button type="button" class="congklak-pill-btn ${settings.muted ? 'is-active' : ''}" data-congklak-action="toggle-mute" data-test="congklak-setting-mute" aria-pressed="${settings.muted ? 'true' : 'false'}">
          ${iconHtml(settings.muted ? 'volumeX' : 'volume2', 'h-4 w-4')}
          <span>${settings.muted ? 'Semua Suara Dibisukan' : 'Suara Aktif'}</span>
        </button>
        <button type="button" class="congklak-pill-btn ${settings.showHints ? 'is-active' : ''}" data-congklak-action="toggle-hints" data-test="congklak-setting-hints" aria-pressed="${settings.showHints ? 'true' : 'false'}">
          ${iconHtml('lightbulb', 'h-4 w-4')}
          <span>Petunjuk Langkah: ${settings.showHints ? 'Aktif' : 'Nonaktif'}</span>
        </button>
        <button type="button" class="congklak-pill-btn ${settings.handover ? 'is-active' : ''}" data-congklak-action="toggle-handover" data-test="congklak-setting-handover" aria-pressed="${settings.handover ? 'true' : 'false'}">
          <span>Serah Terima Lokal: ${settings.handover ? 'Aktif' : 'Nonaktif'}</span>
        </button>
      </div>
      <div class="congklak-subblock">
        <h3>Kecepatan Animasi</h3>
        <div class="congklak-pill-row">${speedCards}</div>
      </div>
      <div class="congklak-subblock">
        <h3>Tema Papan Congklak</h3>
        <div class="congklak-choice-grid congklak-choice-grid-3">${themeCards}</div>
      </div>
      <div class="congklak-panel-foot">
        <button type="button" class="congklak-btn ${resetArmed ? 'congklak-btn-danger' : ''}" data-congklak-action="reset-data" data-test="congklak-reset-btn">
          <span>${resetArmed ? 'Klik Sekali Lagi untuk Hapus Semua Data' : 'Reset Statistik & Simpanan'}</span>
        </button>
      </div>
    </section>
  `;
}

export function renderStatsPanel({ state }) {
  const s = state.stats;
  const achCards = ACHIEVEMENTS.map((ach) => {
    const unlocked = Boolean(state.achievements[ach.id]);
    return `
      <div class="congklak-ach-card ${unlocked ? 'is-unlocked' : ''}" data-test="congklak-ach-${ach.id}">
        <span class="congklak-ach-icon">${iconHtml(ach.icon, 'h-5 w-5')}</span>
        <div>
          <strong>${escapeHtml(ach.title)}</strong>
          <p>${escapeHtml(ach.description)}</p>
          <small>${unlocked ? 'Tercapai' : 'Belum terbuka'}</small>
        </div>
      </div>
    `;
  }).join('');

  const aiRows = DIFFICULTIES.map((d) => {
    const row = s.vsAi[d.id];
    return `
      <tr>
        <td>${escapeHtml(d.label)}</td>
        <td>${row.played}</td>
        <td>${row.wins}</td>
        <td>${row.losses}</td>
        <td>${row.draws}</td>
      </tr>
    `;
  }).join('');

  return `
    <section class="congklak-panel" data-test="congklak-stats-screen">
      <div class="congklak-panel-head">
        <div>
          <span class="congklak-kicker">REKAM JEJAK PEMAIN</span>
          <h2>Statistik &amp; Pencapaian</h2>
        </div>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="go-menu" data-test="congklak-stats-back">Kembali</button>
      </div>
      ${
        s.gamesPlayed === 0
          ? `<div class="congklak-empty-box" data-test="congklak-stats-empty">
              <p>Belum ada pertandingan yang selesai. Mainkan satu laga melawan AI atau teman untuk mulai mencatat statistik.</p>
              <button type="button" class="congklak-btn congklak-btn-primary" data-congklak-action="open-mode">Mulai Laga Pertama</button>
            </div>`
          : `<div class="congklak-stats-grid">
              <div class="congklak-stat-card"><span>Total Laga</span><strong>${s.gamesPlayed}</strong></div>
              <div class="congklak-stat-card"><span>Menang / Seri / Kalah</span><strong>${s.wins} / ${s.draws} / ${s.losses}</strong></div>
              <div class="congklak-stat-card"><span>Rasio Menang</span><strong>${getWinRate(s)}%</strong></div>
              <div class="congklak-stat-card"><span>Beruntun Terbaik</span><strong>${s.bestStreak}</strong></div>
              <div class="congklak-stat-card"><span>Lumbung Terbaik</span><strong>${s.bestStore}</strong></div>
              <div class="congklak-stat-card"><span>Total Tangkapan</span><strong>${s.totalCaptures}</strong></div>
              <div class="congklak-stat-card"><span>Giliran Ekstra</span><strong>${s.totalExtraTurns}</strong></div>
              <div class="congklak-stat-card"><span>Kemenangan Tercepat</span><strong>${s.fastestWinMoves ? `${s.fastestWinMoves} langkah` : 'Belum ada'}</strong></div>
            </div>`
      }
      <div class="congklak-subblock">
        <h3>Rekor Melawan AI</h3>
        <div class="congklak-table-wrap">
          <table class="congklak-table">
            <thead>
              <tr><th>Tingkat</th><th>Main</th><th>Menang</th><th>Kalah</th><th>Seri</th></tr>
            </thead>
            <tbody>${aiRows}</tbody>
          </table>
        </div>
      </div>
      <div class="congklak-subblock">
        <h3>Pencapaian (${getAchievementCount(state)}/${ACHIEVEMENTS.length})</h3>
        <div class="congklak-ach-grid">${achCards}</div>
      </div>
    </section>
  `;
}

export function renderRulesPanel() {
  return `
    <section class="congklak-panel" data-test="congklak-rules-screen">
      <div class="congklak-panel-head">
        <div>
          <span class="congklak-kicker">PANDUAN &amp; LISENSI ASET</span>
          <h2>Aturan Congklak &amp; Kredit</h2>
        </div>
        <button type="button" class="congklak-btn congklak-btn-sm" data-congklak-action="go-menu" data-test="congklak-rules-back">Kembali</button>
      </div>
      <div class="congklak-subblock">
        <h3>Aturan Resmi 7 x 7</h3>
        <ol class="congklak-list">${RULE_LINES.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ol>
      </div>
      <div class="congklak-subblock">
        <h3>Kontrol Permainan</h3>
        <ul class="congklak-list">${CONTROL_LINES.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      </div>
      <div class="congklak-subblock">
        <h3>Sumber Aset &amp; Lisensi</h3>
        <ul class="congklak-list">${CREDIT_LINES.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
      </div>
    </section>
  `;
}

export function renderResultPanel({ summary, unlockedAchievements, mode, difficulty }) {
  if (!summary) return '';
  const p1 = mode === 'local' ? 'Pemain 1' : 'Kamu';
  const p2 = mode === 'local' ? 'Pemain 2' : `AI (${DIFFICULTY_BY_ID[difficulty]?.label || 'Sedang'})`;
  const headline =
    summary.winner === 'draw'
      ? 'Pertandingan Seri!'
      : summary.winner === 0
        ? `${p1} Menang!`
        : `${p2} Menang!`;
  const achBadges = (unlockedAchievements || [])
    .map((id) => ACHIEVEMENT_BY_ID[id])
    .filter(Boolean)
    .map(
      (ach) => `
      <div class="congklak-ach-card is-unlocked">
        <span class="congklak-ach-icon">${iconHtml(ach.icon, 'h-5 w-5')}</span>
        <div>
          <strong>Baru Terbuka: ${escapeHtml(ach.title)}</strong>
          <p>${escapeHtml(ach.description)}</p>
        </div>
      </div>
    `,
    )
    .join('');

  return `
    <section class="congklak-panel congklak-result" data-test="congklak-result-screen">
      <div class="congklak-result-head">
        <span class="congklak-kicker">HASIL PERTANDINGAN</span>
        <h2 class="congklak-title congklak-title-sm">${escapeHtml(headline)}</h2>
        <p class="congklak-lead">${escapeHtml(p1)} mengumpulkan ${summary.stores[0]} biji, sedangkan ${escapeHtml(p2)} mengumpulkan ${summary.stores[1]} biji.</p>
      </div>
      <div class="congklak-stats-grid">
        <div class="congklak-stat-card"><span>Lumbung ${escapeHtml(p1)}</span><strong>${summary.stores[0]}</strong></div>
        <div class="congklak-stat-card"><span>Lumbung ${escapeHtml(p2)}</span><strong>${summary.stores[1]}</strong></div>
        <div class="congklak-stat-card"><span>Tangkapan (${escapeHtml(p1)})</span><strong>${summary.captures[0]}</strong></div>
        <div class="congklak-stat-card"><span>Total Langkah</span><strong>${summary.moves}</strong></div>
      </div>
      ${achBadges ? `<div class="congklak-subblock"><h3>Pencapaian Baru</h3><div class="congklak-ach-grid">${achBadges}</div></div>` : ''}
      <div class="congklak-panel-foot">
        <button type="button" class="congklak-btn congklak-btn-primary congklak-btn-lg" data-congklak-action="restart-match" data-test="congklak-play-again">Main Lagi</button>
        <button type="button" class="congklak-btn congklak-btn-gold" data-congklak-action="share-result" data-test="congklak-share-btn">
          ${iconHtml('share2', 'h-4 w-4')}
          <span>Bagikan Kartu</span>
        </button>
        <button type="button" class="congklak-btn" data-congklak-action="open-mode" data-test="congklak-change-mode">Ganti Mode</button>
        <button type="button" class="congklak-btn" data-congklak-action="go-menu" data-test="congklak-result-menu">Menu Utama</button>
      </div>
    </section>
  `;
}
