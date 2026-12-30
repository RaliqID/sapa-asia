import { hubArtHtml } from '../icons.mjs';
import {
  ACHIEVEMENTS,
  ASIAN_CHESS_HERITAGE,
  ASIAN_PUZZLES,
  BOARD_THEMES,
  BOT_PROFILES,
  CHESS_META,
  TIME_CONTROLS,
  getBoardTheme,
  getBotProfile,
} from './data.mjs';
import { findKing, getMaterialSummary, isInCheck, squareName } from './engine.mjs';
import { pieceSvgHtml } from './pieces.mjs';

const FILES = 'abcdefgh';
const STYLE_SHORT_LABELS = Object.freeze([
  ['aggression', 'Agresi'],
  ['positionalPreference', 'Posisi'],
  ['tacticalPreference', 'Taktik'],
  ['endgamePreference', 'Endgame'],
  ['initiativePreference', 'Inisiatif'],
]);

function escapeHtml(val) {
  return String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatClock(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function renderMiniStyleBars(bot) {
  return STYLE_SHORT_LABELS.map(([key, label]) => {
    const pct = Math.round((bot.style[key] || 0) * 100);
    return `
      <div class="gm-style-row">
        <span class="gm-style-name">${label}</span>
        <span class="gm-style-track"><span class="gm-style-fill" style="width:${pct}%;background:${bot.accent}"></span></span>
        <span class="gm-style-val">${pct}</span>
      </div>`;
  }).join('');
}

function renderBotCards(selectedBotId) {
  return BOT_PROFILES.map((bot) => {
    const active = bot.id === selectedBotId;
    const bandLabel = bot.strengthBand === 'beginner' ? 'Pemula' : 'Elite Target';
    return `
      <button type="button" class="gm-bot-card ${active ? 'is-selected' : ''}"
              data-chess-bot="${escapeHtml(bot.id)}" data-test="chess-bot-${escapeHtml(bot.id)}"
              aria-pressed="${active ? 'true' : 'false'}">
        <div class="gm-bot-head">
          <span class="gm-bot-sigil" style="background:${bot.accent}">${escapeHtml(bot.sigil)}</span>
          <div class="gm-bot-id">
            <span class="gm-bot-name">${escapeHtml(bot.displayName)}</span>
            <span class="gm-bot-tag">${escapeHtml(bot.styleTag)} · ${bandLabel}</span>
          </div>
        </div>
        <p class="gm-bot-summary">${escapeHtml(bot.summary)}</p>
        <div class="gm-style-bars">${renderMiniStyleBars(bot)}</div>
      </button>`;
  }).join('');
}

function renderHeritageList() {
  return ASIAN_CHESS_HERITAGE.map((h) => `
    <div class="gm-heritage-item">
      <div class="gm-heritage-meta">
        <span class="gm-heritage-name">${escapeHtml(h.name)}</span>
        <span class="gm-heritage-region">${escapeHtml(h.region)}</span>
      </div>
      <p class="gm-heritage-note">${escapeHtml(h.note)}</p>
    </div>`).join('');
}

function renderAchievementList(unlockedIds) {
  const set = new Set(unlockedIds || []);
  return ACHIEVEMENTS.map((a) => {
    const ok = set.has(a.id);
    return `
      <div class="gm-ach-item ${ok ? 'is-unlocked' : ''}">
        <span class="gm-ach-dot" aria-hidden="true"></span>
        <div>
          <div class="gm-ach-title">${escapeHtml(a.title)}</div>
          <div class="gm-ach-desc">${escapeHtml(a.desc)}</div>
        </div>
      </div>`;
  }).join('');
}

export function renderMenuView({ store, tab = 'play' }) {
  const s = store.settings;
  const st = store.stats;
  const activeBot = getBotProfile(s.botId);
  const winRate = st.played > 0 ? Math.round((st.wins / st.played) * 100) : 0;

  return `
    <section class="gm-shell" data-test="chess-menu-screen">
      <header class="gm-topbar">
        <div class="gm-brand">
          <span class="gm-brand-badge" aria-hidden="true">${pieceSvgHtml('w', 'k', 'gm-brand-piece')}</span>
          <span class="gm-brand-title">${escapeHtml(CHESS_META.title)}</span>
        </div>
        <div class="gm-top-actions">
          <button type="button" class="gm-tab-btn ${tab === 'play' ? 'is-active' : ''}" data-chess-tab="play">Lawan Bot</button>
          <button type="button" class="gm-tab-btn ${tab === 'puzzles' ? 'is-active' : ''}" data-chess-tab="puzzles">Teka-teki (${store.solvedPuzzles.length}/${ASIAN_PUZZLES.length})</button>
          <button type="button" class="gm-tab-btn ${tab === 'heritage' ? 'is-active' : ''}" data-chess-tab="heritage">Sejarah Asia</button>
        </div>
      </header>

      <div class="gm-hero">
        <div class="gm-hero-copy">
          <span class="gm-kicker">GRANDMATE · CATUR KLASIK 8 × 8</span>
          <h1 class="gm-hero-title">Grandmate Chess</h1>
          <p class="gm-hero-desc">
            Engine catur aturan penuh dengan 12 bidak SVG orisinal Grandmate, 7 kepribadian bot berbasis bobot gaya, jam catur, bar evaluasi, dan 6 teka-teki taktik warisan Asia.
          </p>
          <div class="gm-hero-ctas">
            <button type="button" class="gm-btn-primary" data-chess-action="start-bot" data-test="chess-play-btn">
              Main vs ${escapeHtml(activeBot.displayName)}
            </button>
            <button type="button" class="gm-btn-secondary" data-chess-action="start-local" data-test="chess-local-btn">
              2 Pemain Lokal
            </button>
          </div>
          <div class="gm-quick-strip" aria-label="Main cepat 1 klik">
            <button type="button" class="gm-quick-chip" data-chess-action="quick-apprentice">Cepat: The Apprentice</button>
            <button type="button" class="gm-quick-chip" data-chess-action="quick-tactician">Cepat: The Tactician</button>
            <button type="button" class="gm-quick-chip" data-chess-action="start-puzzle-next">Teka-teki Berikutnya</button>
          </div>
        </div>
        <div class="gm-hero-art">
          ${hubArtHtml('grandmate-chess')}
        </div>
      </div>

      <div class="gm-stats-row">
        <div class="gm-stat-card">
          <span class="gm-stat-label">Total Partai</span>
          <span class="gm-stat-value">${st.played}</span>
        </div>
        <div class="gm-stat-card">
          <span class="gm-stat-label">Menang</span>
          <span class="gm-stat-value">${st.wins} (${winRate}%)</span>
        </div>
        <div class="gm-stat-card">
          <span class="gm-stat-label">Skakmat</span>
          <span class="gm-stat-value">${st.checkmates}</span>
        </div>
        <div class="gm-stat-card">
          <span class="gm-stat-label">Teka-teki Asia</span>
          <span class="gm-stat-value">${store.solvedPuzzles.length}/${ASIAN_PUZZLES.length}</span>
        </div>
      </div>

      ${tab === 'play' ? `
        <div class="gm-setup-grid">
          <div class="gm-panel">
            <h2 class="gm-panel-title">Pengaturan Pertandingan</h2>
            <div class="gm-opt-group">
              <span class="gm-opt-label">Warna Bidak</span>
              <div class="gm-seg-row">
                <button type="button" class="gm-seg-btn ${s.playerColor === 'w' ? 'is-active' : ''}" data-chess-color="w">Putih</button>
                <button type="button" class="gm-seg-btn ${s.playerColor === 'random' ? 'is-active' : ''}" data-chess-color="random">Acak</button>
                <button type="button" class="gm-seg-btn ${s.playerColor === 'b' ? 'is-active' : ''}" data-chess-color="b">Hitam</button>
              </div>
            </div>
            <div class="gm-opt-group">
              <span class="gm-opt-label">Kontrol Waktu</span>
              <div class="gm-seg-row">
                ${TIME_CONTROLS.map((tc) => `
                  <button type="button" class="gm-seg-btn ${s.timeControl === tc.id ? 'is-active' : ''}" data-chess-tc="${tc.id}">${escapeHtml(tc.label)}</button>
                `).join('')}
              </div>
            </div>
            <div class="gm-opt-group">
              <span class="gm-opt-label">Tema Papan</span>
              <div class="gm-theme-row">
                ${BOARD_THEMES.map((t) => `
                  <button type="button" class="gm-theme-btn ${s.boardTheme === t.id ? 'is-active' : ''}" data-chess-theme="${t.id}">
                    <span class="gm-swatch" style="background:linear-gradient(135deg,${t.light} 50%,${t.dark} 50%);border-color:${t.border}" aria-hidden="true"></span>
                    <span>${escapeHtml(t.label)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
            <div class="gm-toggle-row">
              <label class="gm-check-label">
                <input type="checkbox" data-chess-toggle="showCoords" ${s.showCoords ? 'checked' : ''}>
                <span>Koordinat papan (a-h, 1-8)</span>
              </label>
              <label class="gm-check-label">
                <input type="checkbox" data-chess-toggle="showLegalHints" ${s.showLegalHints ? 'checked' : ''}>
                <span>Sorot langkah sah</span>
              </label>
            </div>
          </div>

          <div class="gm-panel">
            <h2 class="gm-panel-title">Pencapaian (${store.achievements.length}/${ACHIEVEMENTS.length})</h2>
            <div class="gm-ach-grid">${renderAchievementList(store.achievements)}</div>
          </div>
        </div>

        <div class="gm-panel">
          <div class="gm-panel-head">
            <h2 class="gm-panel-title">Pilih Kepribadian Bot Grandmate</h2>
            <span class="gm-panel-note">Profil gaya rancangan asli (belum dikalibrasi ELO)</span>
          </div>
          <div class="gm-bot-grid">${renderBotCards(s.botId)}</div>
        </div>
      ` : ''}

      ${tab === 'puzzles' ? `
        <div class="gm-panel">
          <div class="gm-panel-head">
            <h2 class="gm-panel-title">6 Teka-teki Taktik Warisan Catur Asia</h2>
            <span class="gm-panel-note">Seluruh posisi terverifikasi skakmat 1 langkah (mate in 1)</span>
          </div>
          <div class="gm-puzzle-grid">
            ${ASIAN_PUZZLES.map((pz, i) => {
              const solved = store.solvedPuzzles.includes(pz.id);
              return `
                <button type="button" class="gm-puzzle-card ${solved ? 'is-solved' : ''}" data-chess-puzzle="${escapeHtml(pz.id)}" data-test="chess-puzzle-${i + 1}">
                  <div class="gm-puzzle-head">
                    <span class="gm-puzzle-idx">0${i + 1}</span>
                    <span class="gm-puzzle-origin">${escapeHtml(pz.origin)}</span>
                    ${solved ? '<span class="gm-puzzle-badge">Selesai</span>' : ''}
                  </div>
                  <div class="gm-puzzle-title">${escapeHtml(pz.title)}</div>
                  <p class="gm-puzzle-desc">${escapeHtml(pz.prompt)}</p>
                </button>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${tab === 'heritage' ? `
        <div class="gm-panel">
          <div class="gm-panel-head">
            <h2 class="gm-panel-title">Jejak Sejarah Catur di Asia</h2>
            <span class="gm-panel-note">Dari Chaturanga abad ke-6 hingga Catur Nusantara</span>
          </div>
          <div class="gm-heritage-grid">${renderHeritageList()}</div>
        </div>
      ` : ''}
    </section>
  `;
}

function renderCapturedStrip(capturedList, color) {
  if (!capturedList || capturedList.length === 0) return '<span class="gm-cap-empty">-</span>';
  const order = { q: 0, r: 1, b: 2, n: 3, p: 4 };
  const sorted = capturedList.slice().sort((a, b) => (order[a] ?? 9) - (order[b] ?? 9));
  return sorted.map((kind) => pieceSvgHtml(color, kind, 'gm-cap-piece')).join('');
}

function renderEvalBar(evalCp) {
  const clamped = Math.max(-900, Math.min(900, evalCp || 0));
  const whitePct = Math.round(50 + (clamped / 900) * 44);
  const label = Math.abs(evalCp) >= 20000
    ? (evalCp > 0 ? '+M' : '-M')
    : `${evalCp >= 0 ? '+' : ''}${(evalCp / 100).toFixed(1)}`;
  return `
    <div class="gm-eval-wrap" aria-label="Evaluasi posisi">
      <div class="gm-eval-bar">
        <div class="gm-eval-white" style="height:${whitePct}%"></div>
      </div>
      <span class="gm-eval-score">${label}</span>
    </div>`;
}

function renderMoveList(history) {
  if (!history || history.length === 0) {
    return '<p class="gm-moves-empty">Belum ada langkah. Pilih bidak untuk memulai permainan.</p>';
  }
  const rows = [];
  for (let i = 0; i < history.length; i += 2) {
    const wMove = history[i];
    const bMove = history[i + 1];
    rows.push(`
      <div class="gm-move-row">
        <span class="gm-move-num">${Math.floor(i / 2) + 1}.</span>
        <span class="gm-move-san">${escapeHtml(wMove?.san || '')}</span>
        <span class="gm-move-san">${escapeHtml(bMove?.san || '')}</span>
      </div>`);
  }
  return rows.join('');
}

function renderBoardHtml({ state, flipped, selectedSq, legalTargets, hintMove, theme, showCoords, showLegalHints }) {
  const inCheckColor = isInCheck(state.board, state.turn) ? state.turn : null;
  const checkKingSq = inCheckColor ? findKing(state.board, inCheckColor) : -1;
  const last = state.lastMove;
  const targetMap = new Map();
  for (const m of legalTargets) {
    targetMap.set(m.to, m);
  }
  const cells = [];
  for (let vr = 0; vr < 8; vr += 1) {
    for (let vf = 0; vf < 8; vf += 1) {
      const r = flipped ? 7 - vr : vr;
      const f = flipped ? 7 - vf : vf;
      const idx = r * 8 + f;
      const isLight = (r + f) % 2 === 0;
      const piece = state.board[idx];
      const isLast = last && (last.from === idx || last.to === idx);
      const isSelected = selectedSq === idx;
      const isCheck = checkKingSq === idx;
      const isHintFrom = hintMove && hintMove.from === idx;
      const isHintTo = hintMove && hintMove.to === idx;
      const target = targetMap.get(idx);

      const classes = [
        'gm-sq',
        isLight ? 'is-light' : 'is-dark',
        isLast ? 'is-last' : '',
        isSelected ? 'is-selected' : '',
        isCheck ? 'is-check' : '',
        isHintFrom ? 'is-hint-from' : '',
        isHintTo ? 'is-hint-to' : '',
      ].filter(Boolean).join(' ');

      const rankLabel = showCoords && vf === 0
        ? `<span class="gm-coord gm-coord-rank">${8 - r}</span>`
        : '';
      const fileLabel = showCoords && vr === 7
        ? `<span class="gm-coord gm-coord-file">${FILES[f]}</span>`
        : '';
      const dotHtml = showLegalHints && target
        ? `<span class="${piece || target.enPassant ? 'gm-legal-ring' : 'gm-legal-dot'}" aria-hidden="true"></span>`
        : '';

      const aria = `${squareName(idx)}${piece ? ` ${piece[0] === 'w' ? 'putih' : 'hitam'} ${piece[1]}` : ''}`;
      cells.push(`
        <button type="button" class="${classes}" data-chess-sq="${idx}" data-test="chess-sq-${squareName(idx)}"
                aria-label="${aria}">
          ${rankLabel}${fileLabel}${piece ? pieceSvgHtml(piece[0], piece[1], 'gm-board-piece') : ''}${dotHtml}
        </button>`);
    }
  }
  const styleVars = `--gm-sq-light:${theme.light};--gm-sq-dark:${theme.dark};--gm-board-border:${theme.border};--gm-last-light:${theme.lastLight};--gm-last-dark:${theme.lastDark};`;
  return `<div class="gm-board" style="${styleVars}" role="grid" aria-label="Papan catur 8 kali 8" data-test="chess-board">${cells.join('')}</div>`;
}

export function renderPlayView({
  mode,
  state,
  store,
  botProfile,
  playerColor,
  flipped,
  selectedSq,
  legalTargets,
  hintMove,
  evalCp,
  thinking,
  clocks,
  timeControlId,
  pendingPromo,
  puzzle,
  puzzleStatus,
  puzzleHintShown,
  result,
  newlyUnlocked,
}) {
  const theme = getBoardTheme(store.settings.boardTheme);
  const mat = getMaterialSummary(state.board);
  const showClock = mode !== 'puzzles' && timeControlId !== 'none';
  const topColor = flipped ? 'w' : 'b';
  const botColorSide = flipped ? 'b' : 'w';

  const sideName = (c) => {
    if (mode === 'puzzles') return c === 'w' ? 'Putih (Pemain)' : 'Hitam (Posisi)';
    if (mode === 'local') return c === 'w' ? 'Pemain Putih' : 'Pemain Hitam';
    if (c === playerColor) return `Kamu (${c === 'w' ? 'Putih' : 'Hitam'})`;
    return `${botProfile.displayName} (${c === 'w' ? 'Putih' : 'Hitam'})`;
  };
  const sideDiff = (c) => {
    const d = c === 'w' ? mat.diff : -mat.diff;
    return d > 0 ? `+${d}` : '';
  };

  const turnLabel = result
    ? 'Permainan selesai'
    : thinking
      ? `${botProfile.displayName} berpikir...`
      : `Giliran ${state.turn === 'w' ? 'Putih' : 'Hitam'}${isInCheck(state.board, state.turn) ? ' · SKAK!' : ''}`;

  const renderPlayerCard = (c) => `
    <div class="gm-player-card ${state.turn === c && !result ? 'is-turn' : ''}">
      <div class="gm-player-left">
        <span class="gm-player-dot gm-dot-${c}" aria-hidden="true"></span>
        <div class="gm-player-info">
          <div class="gm-player-name">${escapeHtml(sideName(c))}</div>
          <div class="gm-cap-strip">
            ${renderCapturedStrip(state.captured[c], c === 'w' ? 'b' : 'w')}
            ${sideDiff(c) ? `<span class="gm-mat-diff">${sideDiff(c)}</span>` : ''}
          </div>
        </div>
      </div>
      ${showClock ? `<span class="gm-clock ${clocks[c] <= 15000 ? 'is-low' : ''}">${formatClock(clocks[c])}</span>` : ''}
    </div>`;

  const resultTitle = () => {
    if (!result) return '';
    if (result.kind === 'checkmate') {
      if (mode === 'local') return `Skakmat! ${result.winner === 'w' ? 'Putih' : 'Hitam'} Menang`;
      return result.winner === playerColor ? 'Skakmat! Kamu Menang' : 'Skakmat! Kamu Kalah';
    }
    if (result.kind === 'stalemate') return 'Seri (Pat / Stalemate)';
    if (result.kind === 'draw-insufficient-material') return 'Seri (Materi Kurang)';
    if (result.kind === 'draw-fifty-move') return 'Seri (Aturan 50 Langkah)';
    if (result.kind === 'draw-threefold') return 'Seri (Pengulangan 3 Kali)';
    if (result.kind === 'resignation') return mode === 'local' ? `${result.winner === 'w' ? 'Putih' : 'Hitam'} Menang (Menyerah)` : 'Kamu Menyerah';
    if (result.kind === 'timeout') return result.winner === playerColor ? 'Menang (Waktu Lawan Habis)' : 'Kalah (Waktu Habis)';
    if (result.kind === 'draw-timeout-insufficient') return 'Seri (Waktu Habis, Materi Kurang)';
    return 'Permainan Selesai';
  };

  return `
    <section class="gm-shell gm-shell--play" data-test="chess-play-screen">
      <header class="gm-topbar">
        <div class="gm-brand">
          <button type="button" class="gm-btn-ghost" data-chess-action="back-menu" data-test="chess-menu-btn">← Menu</button>
          <span class="gm-turn-pill ${thinking ? 'is-thinking' : ''}">${escapeHtml(turnLabel)}</span>
        </div>
        <div class="gm-top-actions">
          ${mode !== 'puzzles' ? `
            <button type="button" class="gm-btn-ghost" data-chess-action="hint" title="Petunjuk langkah terbaik (H)">Petunjuk</button>
            <button type="button" class="gm-btn-ghost" data-chess-action="undo" title="Batalkan langkah terakhir (U)" ${state.history.length === 0 ? 'disabled' : ''}>Urungkan</button>
            <button type="button" class="gm-btn-ghost" data-chess-action="flip" title="Balik papan (F)">Balik</button>
          ` : `
            <button type="button" class="gm-btn-ghost" data-chess-action="puzzle-hint">Petunjuk</button>
            <button type="button" class="gm-btn-ghost" data-chess-action="puzzle-reset">Ulangi</button>
          `}
        </div>
      </header>

      <div class="gm-play-layout">
        <div class="gm-board-col">
          ${renderPlayerCard(topColor)}
          <div class="gm-board-frame">
            ${mode !== 'puzzles' ? renderEvalBar(evalCp) : ''}
            <div class="gm-board-stage">
              ${renderBoardHtml({
                state,
                flipped,
                selectedSq,
                legalTargets,
                hintMove,
                theme,
                showCoords: store.settings.showCoords,
                showLegalHints: store.settings.showLegalHints,
              })}
              ${pendingPromo ? `
                <div class="gm-promo-overlay" role="dialog" aria-label="Pilih bidak promosi">
                  <div class="gm-promo-box">
                    <span class="gm-promo-title">Promosi Pion</span>
                    <div class="gm-promo-choices">
                      ${['q', 'r', 'b', 'n'].map((pk) => `
                        <button type="button" class="gm-promo-btn" data-chess-promo="${pk}" aria-label="${pk}">
                          ${pieceSvgHtml(state.turn, pk, 'gm-promo-piece')}
                        </button>`).join('')}
                    </div>
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
          ${renderPlayerCard(botColorSide)}
        </div>

        <aside class="gm-side-col">
          ${mode === 'puzzles' && puzzle ? `
            <div class="gm-side-card gm-puzzle-panel">
              <span class="gm-kicker">TEKA-TEKI · ${escapeHtml(puzzle.origin.toUpperCase())}</span>
              <h2 class="gm-panel-title">${escapeHtml(puzzle.title)}</h2>
              <p class="gm-puzzle-desc">${escapeHtml(puzzle.prompt)}</p>
              ${puzzleHintShown ? `<div class="gm-hint-box">${escapeHtml(puzzle.hint)}</div>` : ''}
              ${puzzleStatus === 'solved' ? `
                <div class="gm-status-ok">Benar! Skakmat tercapai.</div>
                <button type="button" class="gm-btn-primary gm-w-full" data-chess-action="puzzle-next">Teka-teki Berikutnya</button>
              ` : puzzleStatus === 'wrong' ? `
                <div class="gm-status-err">Belum tepat. Coba langkah skakmat lain.</div>
              ` : ''}
            </div>
          ` : `
            <div class="gm-side-card">
              <div class="gm-panel-head">
                <h2 class="gm-panel-title">Riwayat Langkah</h2>
                <span class="gm-panel-note">${Math.ceil(state.history.length / 2)} langkah</span>
              </div>
              <div class="gm-moves-list">${renderMoveList(state.history)}</div>
            </div>

            <div class="gm-side-card gm-side-actions">
              <button type="button" class="gm-btn-secondary" data-chess-action="rematch">Main Baru</button>
              ${!result ? `<button type="button" class="gm-btn-danger" data-chess-action="resign">Menyerah</button>` : ''}
            </div>
          `}

          ${mode === 'bot' ? `
            <div class="gm-side-card gm-bot-brief">
              <div class="gm-bot-head">
                <span class="gm-bot-sigil" style="background:${botProfile.accent}">${escapeHtml(botProfile.sigil)}</span>
                <div>
                  <div class="gm-bot-name">${escapeHtml(botProfile.displayName)}</div>
                  <div class="gm-bot-tag">${escapeHtml(botProfile.styleTag)}</div>
                </div>
              </div>
              <p class="gm-bot-summary">${escapeHtml(botProfile.strengths)}</p>
            </div>
          ` : ''}
        </aside>
      </div>

      ${result ? `
        <div class="gm-result-overlay" role="dialog" aria-label="Hasil pertandingan" data-test="chess-result-modal">
          <div class="gm-result-card">
            <span class="gm-kicker">${escapeHtml(CHESS_META.title.toUpperCase())}</span>
            <h2 class="gm-result-title">${escapeHtml(resultTitle())}</h2>
            <p class="gm-result-meta">${state.history.length} ply selesai · Materi akhir ${mat.w} - ${mat.b}</p>
            ${newlyUnlocked && newlyUnlocked.length > 0 ? `
              <div class="gm-unlock-banner">
                Pencapaian baru terbuka: ${newlyUnlocked.map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title || id).join(', ')}
              </div>
            ` : ''}
            <div class="gm-result-actions">
              <button type="button" class="gm-btn-primary" data-chess-action="rematch">Main Lagi</button>
              <button type="button" class="gm-btn-secondary" data-chess-action="back-menu">Pilih Lawan</button>
            </div>
          </div>
        </div>
      ` : ''}
    </section>
  `;
}
