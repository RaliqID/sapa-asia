import { recordCollectionReward } from '../collection.mjs';
import { iconHtml } from '../icons.mjs';
import { escapeHtml } from '../shell.mjs';
import { SushiAudio } from './audio.mjs';
import {
  ACHIEVEMENTS,
  CAREER_LEVELS,
  INGREDIENTS,
  INGREDIENT_BY_ID,
  INGREDIENT_ICONS,
  PREMIUM_RECIPE_IDS,
  RECIPES,
  RECIPE_BY_ID,
  SHOP_CATEGORIES,
  SHOP_ITEMS,
  SPRITE_BASE,
} from './data.mjs';
import {
  CUT_TARGET,
  PREP_STAGES,
  addIngredient,
  confirmIngredients,
  createSession,
  cutSushi,
  getActiveOrder,
  prepareRice,
  removeIngredient,
  rollSushi,
  selectOrder,
  serveSushi,
  summarizeSession,
  tick,
} from './engine.mjs';
import { BASE_HEIGHT, BASE_WIDTH, SushiRenderer, cutTargetBounds } from './render.mjs';
import {
  applySushiResult,
  equipSushiItem,
  isSushiItemOwned,
  isSushiLevelUnlocked,
  purchaseSushiItem,
  readSushiState,
  resetSushiState,
  updateSushiSettings,
} from './storage.mjs';

const STAR_PATH = 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z';
const STAGE_SHORT = { rice: 'Nasi', ingredients: 'Bahan', roll: 'Gulung', cut: 'Potong', serve: 'Sajikan' };
const STAGE_HINTS = {
  rice: 'Tekan Siapkan Nasi untuk mulai memasak.',
  ingredients: 'Pilih semua bahan resep lalu tekan Konfirmasi Bahan.',
  roll: 'Tekan Gulung Sushi untuk membentuk gulungan.',
  cut: 'Tahan dan geser pisau tepat melalui titik tengah potongan.',
  serve: 'Tekan Sajikan Sushi untuk mengantar pesanan.',
};
const CUT_TOL_X = 10;
const CUT_TOL_Y = 12;
const CUT_MIN_DRAG = 20;
const SHOP_ICONS = {
  'decor-classic': '<rect x="10" y="4" width="12" height="2" fill="#1b0c07"/><rect x="7" y="6" width="18" height="2" fill="#1b0c07"/><rect x="7" y="8" width="18" height="18" fill="#d43b2f"/><rect x="11" y="8" width="2" height="18" fill="#a82a21"/><rect x="19" y="8" width="2" height="18" fill="#a82a21"/><rect x="13" y="12" width="6" height="10" fill="#ffe9b8"/><rect x="7" y="26" width="18" height="2" fill="#1b0c07"/>',
  'decor-sakura': '<rect x="10" y="4" width="12" height="2" fill="#1b0c07"/><rect x="7" y="6" width="18" height="2" fill="#1b0c07"/><rect x="7" y="8" width="18" height="18" fill="#e98aa8"/><rect x="11" y="8" width="2" height="18" fill="#c96d8a"/><rect x="19" y="8" width="2" height="18" fill="#c96d8a"/><rect x="13" y="12" width="6" height="10" fill="#fff0f5"/><rect x="7" y="26" width="18" height="2" fill="#1b0c07"/>',
  'decor-indigo': '<rect x="4" y="5" width="24" height="3" fill="#1b0c07"/><rect x="6" y="8" width="6" height="18" fill="#263b7a"/><rect x="13" y="8" width="6" height="18" fill="#2f4a94"/><rect x="20" y="8" width="6" height="18" fill="#263b7a"/><rect x="10" y="8" width="2" height="18" fill="#1a2a5c"/><rect x="17" y="8" width="2" height="18" fill="#1a2a5c"/><rect x="14" y="14" width="4" height="4" fill="#e7c25c"/>',
  'decor-neko': '<rect x="6" y="4" width="4" height="4" fill="#f6efe0"/><rect x="22" y="4" width="4" height="4" fill="#f6efe0"/><rect x="6" y="8" width="20" height="14" fill="#f6efe0"/><rect x="8" y="22" width="16" height="6" fill="#f6efe0"/><rect x="10" y="12" width="2" height="2" fill="#1b1b1b"/><rect x="20" y="12" width="2" height="2" fill="#1b1b1b"/><rect x="15" y="15" width="2" height="2" fill="#e98aa8"/><rect x="8" y="20" width="16" height="2" fill="#d43b2f"/><rect x="15" y="23" width="4" height="4" fill="#e7c25c"/><rect x="25" y="8" width="3" height="11" fill="#f6efe0"/><rect x="25" y="6" width="3" height="2" fill="#f6efe0"/>',
  'decor-bonsai': '<rect x="14" y="12" width="4" height="10" fill="#5c3520"/><rect x="6" y="5" width="12" height="5" fill="#2f6b3a"/><rect x="11" y="8" width="16" height="6" fill="#3f8a4a"/><rect x="9" y="3" width="7" height="3" fill="#4b9f58"/><rect x="6" y="22" width="20" height="4" fill="#8a5630"/><rect x="8" y="26" width="16" height="2" fill="#5c3520"/><rect x="6" y="22" width="20" height="1" fill="#b17843"/>',
  'variant-classic': '<rect x="9" y="5" width="14" height="19" fill="#fff8ea"/><rect x="13" y="5" width="6" height="4" fill="#e6d7bf"/><rect x="15" y="9" width="2" height="13" fill="#c9b89a"/><rect x="11" y="10" width="2" height="2" fill="#e7c25c"/><rect x="19" y="10" width="2" height="2" fill="#e7c25c"/><rect x="9" y="24" width="14" height="2" fill="#d8c9b0"/>',
  'variant-headband': '<rect x="9" y="4" width="5" height="4" fill="#fff8ea"/><rect x="18" y="4" width="5" height="4" fill="#fff8ea"/><rect x="7" y="7" width="18" height="9" fill="#fff8ea"/><rect x="9" y="16" width="14" height="4" fill="#d33a30"/><rect x="21" y="18" width="5" height="2" fill="#d33a30"/><rect x="9" y="20" width="14" height="3" fill="#f2e6cf"/><rect x="7" y="24" width="18" height="2" fill="#1b0c07"/>',
  'variant-navy': '<rect x="9" y="5" width="14" height="19" fill="#243a70"/><rect x="13" y="5" width="6" height="4" fill="#16264d"/><rect x="15" y="9" width="2" height="13" fill="#e9e2cf"/><rect x="11" y="10" width="2" height="2" fill="#e7c25c"/><rect x="19" y="10" width="2" height="2" fill="#e7c25c"/><rect x="9" y="24" width="14" height="2" fill="#16264d"/>',
  'plate-wood': '<rect x="4" y="11" width="24" height="10" fill="#b47a41"/><rect x="4" y="11" width="24" height="2" fill="#d59c5d"/><rect x="6" y="15" width="20" height="1" fill="#94623a"/><rect x="4" y="21" width="24" height="2" fill="#6b3f22"/>',
  'plate-ceramic': '<rect x="5" y="8" width="22" height="4" fill="#e7eef2"/><rect x="3" y="12" width="26" height="8" fill="#e7eef2"/><rect x="7" y="20" width="18" height="3" fill="#c9d8e4"/><rect x="8" y="13" width="16" height="2" fill="#395d8f"/><rect x="10" y="17" width="12" height="1" fill="#395d8f"/>',
  'plate-lacquer': '<rect x="5" y="8" width="22" height="4" fill="#d84137"/><rect x="3" y="12" width="26" height="8" fill="#8f1d1a"/><rect x="7" y="20" width="18" height="3" fill="#5c1210"/><rect x="8" y="13" width="16" height="2" fill="#e7c25c"/>',
};

function fmtTime(sec) {
  const total = Math.max(0, Math.ceil(Number(sec) || 0));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function starSvg(filled, cls = 'sushi-star-icon') {
  return `<svg class="${cls} ${filled ? 'is-on' : ''}" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${STAR_PATH}" fill="${filled ? '#ffd23f' : '#3b2a4a'}" stroke="#1b0c07" stroke-width="1.6"/></svg>`;
}

function starRow(count, max = 3) {
  let out = '';
  for (let i = 0; i < max; i += 1) out += starSvg(i < count);
  return out;
}

function ingredientIcon(id) {
  const body = INGREDIENT_ICONS[id] || '';
  return `<svg class="sushi-ing-icon" viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">${body}</svg>`;
}

function ingredientChips(ids) {
  return ids
    .map((id) => {
      const info = INGREDIENT_BY_ID[id];
      return `<span class="sushi-chip">${ingredientIcon(id)}<span>${escapeHtml(info ? info.short : id)}</span></span>`;
    })
    .join('');
}

function shopThumbHtml(item) {
  if (item.recipeId) {
    const recipe = RECIPE_BY_ID[item.recipeId];
    if (recipe) {
      return `<img class="sushi-item-thumb" src="${SPRITE_BASE}${escapeHtml(recipe.sprite)}" alt="" width="48" height="48" />`;
    }
  }
  const body = SHOP_ICONS[item.id] || SHOP_ICONS['decor-classic'];
  return `<span class="sushi-item-thumb sushi-item-icon" aria-hidden="true"><svg viewBox="0 0 32 32" width="36" height="36" shape-rendering="crispEdges">${body}</svg></span>`;
}

function modeLabel(session) {
  if (!session) return '';
  if (session.mode === 'career') return `Karir · Level ${session.levelId}`;
  return 'Tanpa Batas';
}

function orderReward(order, session) {
  return Math.round(order.rewardBase * order.quantity * session.config.rewardMult);
}

function renderOrdersHtml(session) {
  if (!session.orders.length) {
    return `
      <div class="sushi-empty" data-test="sushi-orders-empty">
        <strong>Dapur menunggu pelanggan...</strong>
        <span>Pesanan baru akan muncul sebentar lagi.</span>
      </div>`;
  }
  return `
    <div class="sushi-orders" data-test="sushi-orders">
      ${session.orders
        .map((order) => {
          const active = session.activeOrderId === order.id;
          const finite = Number.isFinite(order.patienceMax);
          const ratio = finite ? Math.max(0, Math.min(1, order.patienceLeft / order.patienceMax)) : 1;
          const pct = Math.round(ratio * 100);
          const fillColor = ratio > 0.5 ? '#48c774' : ratio > 0.25 ? '#ffd23f' : '#ff5a4f';
          return `
            <button type="button" class="sushi-order ${active ? 'is-active' : ''}"
              data-sushi-action="select-order" data-order="${order.id}" data-test="sushi-order-card"
              aria-pressed="${active ? 'true' : 'false'}">
              <span class="sushi-order-head">
                <img class="sushi-customer" src="${escapeHtml(order.customerSprite)}" alt="" width="32" height="64" />
                <span class="sushi-order-title">
                  <strong>${escapeHtml(order.customerName)}</strong>
                  <span>${escapeHtml(order.recipeName)} x${order.quantity}</span>
                </span>
                <img class="sushi-recipe-thumb" src="${SPRITE_BASE}${escapeHtml(order.recipeSprite)}" alt="" width="36" height="36" />
              </span>
              <span class="sushi-order-ingredients">${ingredientChips(order.ingredients)}</span>
              <span class="sushi-order-meta">
                <span>+${orderReward(order, session)} koin</span>
                <span>+${Math.round(order.pointsBase * order.quantity)} poin</span>
                <span class="sushi-order-state">${active ? 'Sedang dimasak' : 'Ketuk untuk pilih'}</span>
              </span>
              ${
                finite
                  ? `<span class="sushi-patience" role="progressbar" aria-label="Kesabaran ${escapeHtml(order.customerName)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
                      <span class="sushi-patience-fill" data-sushi-patience="${order.id}" style="width:${pct}%;background-color:${fillColor}"></span>
                    </span>`
                  : '<span class="sushi-patience-free">Tanpa batas waktu</span>'
              }
            </button>`;
        })
        .join('')}
    </div>`;
}

function renderStageChips(session) {
  const stage = session.prep.stageIndex;
  const active = PREP_STAGES[stage] || PREP_STAGES[0];
  return `
    <div class="sushi-prep-head">
      <span class="sushi-kicker">Tahap ${stage + 1} dari ${PREP_STAGES.length}</span>
      <strong>${escapeHtml(active.label)}</strong>
    </div>
    <ol class="sushi-stages" aria-label="Tahap membuat sushi">
      ${PREP_STAGES.map(
        (item, index) => `
          <li class="sushi-stage ${index < stage ? 'is-done' : index === stage ? 'is-active' : ''}"
            data-test="sushi-stage-${item.id}" aria-current="${index === stage ? 'step' : 'false'}"
            title="${escapeHtml(item.label)}" aria-label="Tahap ${index + 1}: ${escapeHtml(item.label)}">
            <span class="sushi-stage-num">${index + 1}</span>
            <span class="sushi-stage-label">${escapeHtml(STAGE_SHORT[item.id] || item.label)}</span>
          </li>`
      ).join('')}
    </ol>`;
}

function renderIngredientTray(session) {
  const added = new Set(session.prep.addedIngredients);
  return `
    <div class="sushi-ingredients" data-test="sushi-ingredients">
      ${INGREDIENTS.map(
        (item) => `
          <button type="button" class="sushi-ing ${added.has(item.id) ? 'is-selected' : ''}"
            data-sushi-action="ingredient" data-ingredient="${item.id}" data-test="sushi-ingredient-${item.id}"
            aria-pressed="${added.has(item.id) ? 'true' : 'false'}">
            ${ingredientIcon(item.id)}
            <span>${escapeHtml(item.short)}</span>
            <span class="sushi-ing-mark">${added.has(item.id) ? 'Ditambah' : 'Tambah'}</span>
          </button>`
      ).join('')}
    </div>`;
}

function renderStageControls(order, session) {
  const stage = session.prep.stageIndex;
  if (stage === 0) {
    return `<button type="button" class="sushi-btn sushi-btn-primary" data-sushi-action="prep-rice" data-test="sushi-action-primary">${iconHtml('play', 'h-4 w-4', 2)} Siapkan Nasi</button>`;
  }
  if (stage === 1) {
    return `
      ${renderIngredientTray(session)}
      <button type="button" class="sushi-btn sushi-btn-primary" data-sushi-action="confirm-ingredients" data-test="sushi-action-primary">
        Konfirmasi Bahan (${session.prep.addedIngredients.length}/${order.ingredients.length})
      </button>`;
  }
  if (stage === 2) {
    return `<button type="button" class="sushi-btn sushi-btn-primary" data-sushi-action="roll" data-test="sushi-action-primary">Gulung Sushi</button>`;
  }
  if (stage === 3) {
    const cutCount = session.prep.cutCount;
    const pips = Array.from(
      { length: CUT_TARGET },
      (_, index) => `<span class="sushi-cut-pip ${index < cutCount ? 'is-done' : ''}" aria-hidden="true"></span>`
    ).join('');
    return `
      <div class="sushi-cut-box" data-test="sushi-cut-hint">
        <div class="sushi-cut-head">
          <strong>Potong manual</strong>
          <span data-test="sushi-cut-progress">${cutCount}/${CUT_TARGET} potongan</span>
        </div>
        <div class="sushi-cut-pips" aria-hidden="true">${pips}</div>
        <p>Tahan dan geser pisau tepat melalui titik tengah potongan. Goyangan kecil masih diterima; bisa juga tekan Spasi atau Enter.</p>
      </div>`;
  }
  return `<button type="button" class="sushi-btn sushi-btn-primary" data-sushi-action="serve" data-test="sushi-action-primary">Sajikan Sushi</button>`;
}

function renderPrepPanel(session, feedback) {
  const order = getActiveOrder(session);
  const stageId = PREP_STAGES[session.prep.stageIndex]?.id || 'rice';
  const feedbackHtml = feedback
    ? `<p class="sushi-feedback sushi-feedback-${escapeHtml(feedback.type)}" data-test="sushi-feedback" role="status" aria-live="polite">${escapeHtml(feedback.text)}</p>`
    : order
      ? `<p class="sushi-feedback sushi-feedback-info" data-test="sushi-feedback" role="status" aria-live="polite">${escapeHtml(STAGE_HINTS[stageId] || '')}</p>`
      : '';
  return `
    <div class="sushi-panel sushi-prep" data-test="sushi-prep">
      ${renderStageChips(session)}
      ${feedbackHtml}
      ${
        order
          ? `<div class="sushi-active-order" data-test="sushi-active-order">
              <div class="sushi-active-info">
                <span class="sushi-kicker">Pesanan aktif</span>
                <strong>${escapeHtml(order.customerName)} · ${escapeHtml(order.recipeName)} x${order.quantity}</strong>
                <div class="sushi-active-ingredients">${ingredientChips(order.ingredients)}</div>
              </div>
              <div class="sushi-stage-controls" data-test="sushi-stage-controls">
                ${renderStageControls(order, session)}
              </div>
            </div>`
          : `<div class="sushi-empty sushi-prep-empty" data-test="sushi-prep-empty">
              <span class="sushi-prep-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 32 32" width="34" height="34" shape-rendering="crispEdges">
                  <rect x="11" y="5" width="10" height="7" fill="#e8543f"/>
                  <rect x="13" y="3" width="6" height="3" fill="#e8543f"/>
                  <rect x="6" y="11" width="20" height="12" fill="#1b0c07"/>
                  <rect x="8" y="13" width="16" height="8" fill="#fff4dc"/>
                  <rect x="13" y="15" width="6" height="4" fill="#e8543f"/>
                  <rect x="4" y="23" width="24" height="4" fill="#8a5630"/>
                  <rect x="6" y="23" width="20" height="1" fill="#d59c5d"/>
                </svg>
              </span>
              <span class="sushi-prep-empty-copy">
                <strong>Belum ada pesanan dipilih</strong>
                <span>Ketuk kartu pelanggan di atas, lalu ikuti lima tahap memasak.</span>
              </span>
            </div>`
      }
    </div>`;
}

function renderHudHtml(session) {
  const cfg = session.config;
  const target = Number.isFinite(cfg.targetIncome) && cfg.targetIncome > 0 ? ` / ${cfg.targetIncome}` : '';
  const servedMax = Number.isFinite(cfg.customers) ? ` / ${cfg.customers}` : '';
  const timeText = session.remainingTime === null ? 'Bebas' : fmtTime(session.remainingTime);
  return `
    <div class="sushi-hud" data-test="sushi-hud">
      <div class="sushi-hud-head">
        <div class="sushi-hud-title">
          <span class="sushi-mode-chip">${escapeHtml(modeLabel(session))}</span>
          <strong>${escapeHtml(cfg.name)}</strong>
        </div>
        <button type="button" class="sushi-btn sushi-btn-sm sushi-btn-ghost" data-sushi-action="pause" data-test="sushi-pause-btn">
          ${iconHtml('menu', 'h-4 w-4', 2)} Jeda
        </button>
      </div>
      <div class="sushi-stats">
        <div class="sushi-stat"><span>Waktu</span><strong data-sushi-hud="time">${timeText}</strong></div>
        <div class="sushi-stat"><span>Pendapatan</span><strong data-sushi-hud="income">${session.income}${target}</strong></div>
        <div class="sushi-stat"><span>Skor</span><strong data-sushi-hud="score">${session.score}</strong></div>
        <div class="sushi-stat"><span>Kombo</span><strong data-sushi-hud="combo">x${session.combo}</strong></div>
        <div class="sushi-stat"><span>Koin sesi</span><strong data-sushi-hud="coins">${session.stats.coinsEarned}</strong></div>
        <div class="sushi-stat"><span>Pelanggan</span><strong data-sushi-hud="served">${session.stats.served}${servedMax}</strong></div>
      </div>
    </div>`;
}

function renderMenuHtml(state) {
  const achCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  return `
    <div class="sushi-panel sushi-menu" data-test="sushi-menu">
      <div class="sushi-menu-copy">
        <h1 class="sushi-title">Sushi Master</h1>
        <p class="sushi-lead">Potong, gulung, dan sajikan sushi tepat waktu. Ikuti lima tahap dapur, jaga pelanggan tersenyum, dan kumpulkan bintang di lima level karir.</p>
      </div>
      <div class="sushi-menu-actions">
        <button type="button" class="sushi-btn sushi-btn-primary sushi-btn-lg" data-sushi-action="menu-career" data-test="sushi-menu-career">
          ${iconHtml('award', 'h-5 w-5', 2)} Mulai Karir · 5 Level
        </button>
        <button type="button" class="sushi-btn sushi-btn-gold" data-sushi-action="menu-endless" data-test="sushi-menu-endless">
          ${iconHtml('flame', 'h-4 w-4', 2)} Mode Tanpa Batas
        </button>
      </div>
      <div class="sushi-menu-links">
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="open-shop" data-test="sushi-menu-shop">${iconHtml('sparkles', 'h-4 w-4', 2)} Toko</button>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="open-recipes" data-test="sushi-menu-recipes">${iconHtml('book', 'h-4 w-4', 2)} Resep</button>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="open-achievements" data-test="sushi-menu-achievements">${iconHtml('trophy', 'h-4 w-4', 2)} Pencapaian</button>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="open-settings" data-test="sushi-menu-settings">${iconHtml('menu', 'h-4 w-4', 2)} Pengaturan</button>
      </div>
      <div class="sushi-menu-stats">
        <div class="sushi-stat"><span>Koin</span><strong data-test="sushi-menu-coins">${state.coins}</strong></div>
        <div class="sushi-stat"><span>Skor tertinggi</span><strong data-test="sushi-menu-highscore">${state.highScore}</strong></div>
        <div class="sushi-stat"><span>Pesanan disajikan</span><strong>${state.totalServed}</strong></div>
        <div class="sushi-stat"><span>Pencapaian</span><strong>${achCount}/${ACHIEVEMENTS.length}</strong></div>
      </div>
    </div>`;
}

function renderLevelCard(level, state, selected) {
  const unlocked = isSushiLevelUnlocked(state, level.id);
  const record = state.levels[level.id] || { stars: 0, bestIncome: 0 };
  return `
    <button type="button" class="sushi-level ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}"
      data-sushi-action="select-level" data-level="${level.id}" data-test="sushi-level-${level.id}"
      ${unlocked ? '' : 'disabled'} aria-pressed="${selected ? 'true' : 'false'}">
      <span class="sushi-level-top">
        <span class="sushi-level-num">${level.id}</span>
        <span class="sushi-level-name">${escapeHtml(level.name)}</span>
      </span>
      <span class="sushi-level-sub">${escapeHtml(level.subtitle)}</span>
      <span class="sushi-level-stars">${starRow(record.stars)}<span>${record.stars}/3 bintang</span></span>
      <span class="sushi-level-meta">
        <span>Target ${level.targetIncome} koin</span>
        <span>${level.customers} pelanggan</span>
        <span>${fmtTime(level.timeLimit)}</span>
      </span>
      <span class="sushi-level-foot">
        ${unlocked ? `Terbaik ${record.bestIncome} koin` : 'Kunci: raih minimal 1 bintang di level sebelumnya'}
      </span>
    </button>`;
}

function renderLevelsHtml(state, selectedLevel) {
  return `
    <div class="sushi-panel" data-test="sushi-levels">
      <div class="sushi-panel-head">
        <div>
          <span class="sushi-kicker">Mode Karir</span>
          <h2>Pilih Level</h2>
        </div>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="back" data-test="sushi-levels-back">Kembali</button>
      </div>
      <div class="sushi-levels">
        ${CAREER_LEVELS.map((level) => renderLevelCard(level, state, level.id === selectedLevel)).join('')}
      </div>
      <div class="sushi-levels-actions">
        <button type="button" class="sushi-btn sushi-btn-primary sushi-btn-lg" data-sushi-action="start-career" data-test="sushi-start-level"
          ${isSushiLevelUnlocked(state, selectedLevel) ? '' : 'disabled'}>
          Mulai Level ${selectedLevel}
        </button>
      </div>
    </div>`;
}

function renderPauseHtml(session) {
  return `
    <div class="sushi-panel sushi-pause" data-test="sushi-pause">
      <span class="sushi-kicker">Jeda</span>
      <h2>Dapur Dihentikan Sementara</h2>
      <p class="sushi-lead">Skor saat ini ${session.score} · kombo x${session.combo} · pendapatan ${session.income} koin.</p>
      <div class="sushi-menu-actions">
        <button type="button" class="sushi-btn sushi-btn-primary" data-sushi-action="resume" data-test="sushi-resume">Lanjutkan</button>
        <button type="button" class="sushi-btn" data-sushi-action="restart" data-test="sushi-restart">Ulangi Level</button>
        <button type="button" class="sushi-btn" data-sushi-action="open-settings" data-test="sushi-pause-settings">Pengaturan</button>
        <button type="button" class="sushi-btn sushi-btn-ghost" data-sushi-action="quit-menu" data-test="sushi-quit-menu">Menu Utama</button>
      </div>
    </div>`;
}

function renderSettingsHtml(settings, notice, resetArmed) {
  const pct = (v) => `${Math.round(v * 100)}%`;
  return `
    <div class="sushi-panel sushi-settings" data-test="sushi-settings">
      <div class="sushi-panel-head">
        <div>
          <span class="sushi-kicker">Pengaturan</span>
          <h2>Suara, Layar, dan Kontrol</h2>
        </div>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="back" data-test="sushi-settings-back">Kembali</button>
      </div>
      ${notice ? `<p class="sushi-feedback sushi-feedback-correct" role="status">${escapeHtml(notice)}</p>` : ''}
      <div class="sushi-settings-grid">
        <label class="sushi-field">
          <span>Volume Master</span>
          <input type="range" min="0" max="100" value="${Math.round(settings.master * 100)}" data-sushi-setting="master" data-test="sushi-setting-master" />
          <output>${pct(settings.master)}</output>
        </label>
        <label class="sushi-field">
          <span>Volume Musik</span>
          <input type="range" min="0" max="100" value="${Math.round(settings.music * 100)}" data-sushi-setting="music" data-test="sushi-setting-music" />
          <output>${pct(settings.music)}</output>
        </label>
        <label class="sushi-field">
          <span>Volume SFX</span>
          <input type="range" min="0" max="100" value="${Math.round(settings.sfx * 100)}" data-sushi-setting="sfx" data-test="sushi-setting-sfx" />
          <output>${pct(settings.sfx)}</output>
        </label>
        <div class="sushi-field">
          <span>Bisu</span>
          <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="toggle-mute" data-test="sushi-setting-mute" aria-pressed="${settings.muted ? 'true' : 'false'}">
            ${settings.muted ? 'Suara Mati' : 'Suara Aktif'}
          </button>
        </div>
        <div class="sushi-field">
          <span>Layar Penuh</span>
          <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="toggle-fullscreen" data-test="sushi-setting-fullscreen" aria-pressed="${settings.fullscreen ? 'true' : 'false'}">
            ${settings.fullscreen ? 'Keluar Layar Penuh' : 'Aktifkan Layar Penuh'}
          </button>
        </div>
        <label class="sushi-field">
          <span>Kontrol</span>
          <select data-sushi-setting="controls" data-test="sushi-setting-controls">
            <option value="mouse-touch" ${settings.controls === 'mouse-touch' ? 'selected' : ''}>Mouse / Sentuh</option>
            <option value="keyboard-mouse" ${settings.controls === 'keyboard-mouse' ? 'selected' : ''}>Keyboard + Mouse</option>
          </select>
        </label>
      </div>
      <p class="sushi-hint">Keyboard + Mouse: Q/W/E pilih pesanan, 1-9 pilih bahan, Spasi/Enter aksi utama, P atau Esc untuk jeda. Mouse / Sentuh memakai tombol di layar.</p>
      <div class="sushi-settings-danger">
        <button type="button" class="sushi-btn sushi-btn-sm sushi-btn-danger" data-sushi-action="reset-progress" data-test="sushi-reset-progress">
          ${resetArmed ? 'Tekan Lagi untuk Hapus Semua Progres' : 'Reset Progres'}
        </button>
      </div>
    </div>`;
}

function resultTitle(summary) {
  if (summary.passed) return summary.mode === 'career' ? 'Level Selesai!' : 'Rekor Baru Tercatat';
  if (summary.endReason === 'time') return 'Waktu Habis';
  if (summary.endReason === 'failed') return 'Terlalu Banyak Pelanggan Pergi';
  return 'Belum Lulus Target';
}

function renderResultHtml(summary, rewards, state) {
  const career = summary.mode === 'career';
  const nextLevel = career && summary.passed && summary.levelId < CAREER_LEVELS.length ? summary.levelId + 1 : null;
  const achHtml = rewards.newAchievements.length
    ? `<div class="sushi-reward-list" data-test="sushi-result-achievements">
        <span class="sushi-kicker">Pencapaian baru</span>
        ${rewards.newAchievements.map((a) => `<div class="sushi-reward"><strong>${escapeHtml(a.name)}</strong><span>${escapeHtml(a.desc)}</span></div>`).join('')}
      </div>`
    : '';
  return `
    <div class="sushi-panel sushi-result" data-test="sushi-result" data-passed="${summary.passed ? 'true' : 'false'}">
      <div class="sushi-result-head">
        <span class="sushi-kicker">${escapeHtml(modeLabel(summary))} · ${escapeHtml(summary.levelName)}</span>
        <h2>${escapeHtml(resultTitle(summary))}</h2>
        ${
          career
            ? `<div class="sushi-result-stars" data-test="sushi-result-stars" aria-label="${summary.stars} dari 3 bintang">
                ${[0, 1, 2]
                  .map(
                    (i) => `<span class="sushi-result-star ${i < summary.stars ? 'is-earned' : ''}" style="--d:${i * 170 + 120}ms">
                      ${starSvg(i < summary.stars, 'sushi-star-icon sushi-star-big')}
                    </span>`
                  )
                  .join('')}
              </div>`
            : `<p class="sushi-lead">Skor akhir ${summary.score}${rewards.newBest ? ' · rekor baru!' : ''}. Skor tertinggi ${state.highScore}.</p>`
        }
      </div>
      <div class="sushi-result-grid">
        <div class="sushi-stat"><span>Pendapatan</span><strong>${summary.income}${summary.targetIncome ? ` / ${summary.targetIncome}` : ''}</strong></div>
        <div class="sushi-stat"><span>Skor</span><strong>${summary.score}</strong></div>
        <div class="sushi-stat"><span>Disajikan</span><strong>${summary.served}</strong></div>
        <div class="sushi-stat"><span>Pelanggan pergi</span><strong>${summary.left}</strong></div>
        <div class="sushi-stat"><span>Resep salah</span><strong>${summary.wrong}</strong></div>
        <div class="sushi-stat"><span>Bonus cepat</span><strong>${summary.fast}</strong></div>
        <div class="sushi-stat"><span>Kombo terbaik</span><strong>x${summary.bestCombo}</strong></div>
        <div class="sushi-stat"><span>Koin didapat</span><strong>+${summary.coins}</strong></div>
      </div>
      ${summary.bonusCoins ? `<p class="sushi-reward-note">Termasuk bonus lulus level ${summary.bonusCoins} koin.</p>` : ''}
      ${rewards.unlockedNext ? `<p class="sushi-reward-note" data-test="sushi-unlocked-next">Level ${rewards.unlockedNext} terbuka.</p>` : ''}
      ${achHtml}
      <div class="sushi-result-actions">
        <button type="button" class="sushi-btn sushi-btn-primary" data-sushi-action="retry" data-test="sushi-retry">Main Lagi</button>
        ${nextLevel ? `<button type="button" class="sushi-btn sushi-btn-gold" data-sushi-action="next-level" data-test="sushi-next-level">Lanjut ke Level ${nextLevel}</button>` : ''}
        <button type="button" class="sushi-btn" data-sushi-action="open-shop" data-test="sushi-result-shop">Toko</button>
        <button type="button" class="sushi-btn sushi-btn-ghost" data-sushi-action="quit-menu" data-test="sushi-result-menu">Menu Utama</button>
      </div>
    </div>`;
}

function renderShopItem(item, state) {
  const owned = isSushiItemOwned(state, item);
  const equipped = item.slot && item.slot !== 'recipe' && state.selected[item.slot] === item.value;
  let action;
  if (equipped) action = '<span class="sushi-owned-tag" data-test="sushi-item-equipped">Dipakai</span>';
  else if (item.recipeId && owned) action = '<span class="sushi-owned-tag">Resep terbuka</span>';
  else if (owned) {
    action = `<button type="button" class="sushi-btn sushi-btn-sm sushi-btn-gold" data-sushi-action="equip-item" data-item="${item.id}" data-test="sushi-equip-${item.id}">Pakai</button>`;
  } else {
    const canAfford = state.coins >= item.cost;
    action = `<button type="button" class="sushi-btn sushi-btn-sm ${canAfford ? 'sushi-btn-primary' : ''}" data-sushi-action="buy-item" data-item="${item.id}" data-test="sushi-buy-${item.id}"
      ${canAfford ? '' : 'disabled aria-disabled="true"'}>${canAfford ? `Beli · ${item.cost} koin` : `Koin kurang ${item.cost - state.coins}`}</button>`;
  }
  return `
    <article class="sushi-shop-item ${owned ? 'is-owned' : ''} ${equipped ? 'is-equipped' : ''}" data-test="sushi-shop-item-${item.id}">
      ${shopThumbHtml(item)}
      <div class="sushi-shop-copy">
        <strong>${escapeHtml(item.name)}</strong>
        <span>${escapeHtml(item.desc)}</span>
        <span class="sushi-shop-cost">${owned ? 'Sudah dimiliki' : `${item.cost} koin`}</span>
      </div>
      <div class="sushi-shop-action">${action}</div>
    </article>`;
}

function renderShopHtml(state, category, notice) {
  const items = SHOP_ITEMS.filter((item) => item.category === category);
  const equippedCount = state.purchases.filter((id) => !SHOP_ITEMS.find((i) => i.id === id)?.default).length;
  return `
    <div class="sushi-panel" data-test="sushi-shop">
      <div class="sushi-panel-head">
        <div>
          <span class="sushi-kicker">Toko Restoran</span>
          <h2>Toko &amp; Perlengkapan</h2>
        </div>
        <div class="sushi-shop-head-right">
          <span class="sushi-coin-badge" data-test="sushi-shop-coins">${iconHtml('sparkles', 'h-4 w-4', 2)} ${state.coins} koin</span>
          <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="back" data-test="sushi-shop-back">Kembali</button>
        </div>
      </div>
      ${notice ? `<p class="sushi-feedback sushi-feedback-correct" data-test="sushi-shop-notice" role="status">${escapeHtml(notice)}</p>` : ''}
      <p class="sushi-hint">${equippedCount} item toko sudah dimiliki. Beli resep premium, dekorasi restoran, atau varian seragam dan piring.</p>
      <div class="sushi-tabs" role="tablist" aria-label="Kategori toko">
        ${SHOP_CATEGORIES.map(
          (cat) => `<button type="button" role="tab" aria-selected="${cat.id === category ? 'true' : 'false'}"
            class="sushi-tab ${cat.id === category ? 'is-active' : ''}" data-sushi-action="shop-category" data-category="${cat.id}"
            data-test="sushi-shop-tab-${cat.id}">${escapeHtml(cat.label)}</button>`
        ).join('')}
      </div>
      ${
        items.length
          ? `<div class="sushi-shop-grid">${items.map((item) => renderShopItem(item, state)).join('')}</div>`
          : '<div class="sushi-empty" data-test="sushi-shop-empty"><strong>Belum ada item di kategori ini.</strong><span>Coba kategori lain.</span></div>'
      }
    </div>`;
}

function renderRecipesHtml(state) {
  return `
    <div class="sushi-panel" data-test="sushi-recipes">
      <div class="sushi-panel-head">
        <div>
          <span class="sushi-kicker">Buku Resep</span>
          <h2>Koleksi Resep</h2>
        </div>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="back" data-test="sushi-recipes-back">Kembali</button>
      </div>
      <p class="sushi-hint">${state.unlockedRecipes.length} dari ${RECIPES.length} resep terbuka. Resep premium dibeli di Toko.</p>
      <div class="sushi-recipe-grid">
        ${RECIPES.map((recipe) => {
          const unlocked = state.unlockedRecipes.includes(recipe.id);
          const premium = PREMIUM_RECIPE_IDS.includes(recipe.id);
          return `
            <article class="sushi-recipe ${unlocked ? '' : 'is-locked'}" data-test="sushi-recipe-${recipe.id}">
              <img class="sushi-recipe-img" src="${SPRITE_BASE}${escapeHtml(recipe.sprite)}" alt="" width="56" height="56" />
              <div class="sushi-recipe-copy">
                <div class="sushi-recipe-title">
                  <strong>${escapeHtml(recipe.name)}</strong>
                  <span class="sushi-chip ${premium ? 'sushi-chip-gold' : ''}">${premium ? 'Premium' : 'Dasar'}</span>
                </div>
                <p>${escapeHtml(recipe.desc)}</p>
                <div class="sushi-active-ingredients">${ingredientChips(recipe.ingredients)}</div>
                <span class="sushi-recipe-meta">${unlocked ? `Hadiah ${recipe.reward} koin · ${recipe.points} poin` : 'Terkunci · beli di Toko'}</span>
              </div>
            </article>`;
        }).join('')}
      </div>
    </div>`;
}

function renderAchievementsHtml(state) {
  const unlockedCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;
  return `
    <div class="sushi-panel" data-test="sushi-achievements">
      <div class="sushi-panel-head">
        <div>
          <span class="sushi-kicker">Pencapaian</span>
          <h2>Lencana Chef</h2>
        </div>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="back" data-test="sushi-achievements-back">Kembali</button>
      </div>
      <p class="sushi-hint">${unlockedCount} dari ${ACHIEVEMENTS.length} lencana terbuka.</p>
      <div class="sushi-ach-grid">
        ${ACHIEVEMENTS.map((ach) => {
          const done = Boolean(state.achievements[ach.id]);
          return `
            <article class="sushi-ach ${done ? 'is-done' : ''}" data-test="sushi-ach-${ach.id}">
              <span class="sushi-ach-icon">${iconHtml(done ? 'trophy' : 'award', 'h-5 w-5', 2)}</span>
              <div>
                <strong>${escapeHtml(ach.name)}</strong>
                <span>${escapeHtml(ach.desc)}</span>
              </div>
              <span class="sushi-ach-state">${done ? 'Terbuka' : 'Terkunci'}</span>
            </article>`;
        }).join('')}
      </div>
    </div>`;
}

export class SushiMasterView {
  constructor(root, { openShare } = {}) {
    this.root = root;
    this.openShare = openShare;
    this.state = readSushiState();
    this.audio = new SushiAudio(this.state.settings);
    this.screen = 'menu';
    this.paused = false;
    this.session = null;
    this.summary = null;
    this.rewards = null;
    this.resultized = false;
    this.selectedLevel = 1;
    this.shopCategory = 'resep';
    this.shopReturn = 'menu';
    this.settingsReturn = 'menu';
    this.shopNotice = '';
    this.settingsNotice = '';
    this.resetArmed = false;
    this.flash = null;
    this.rollingPulse = 0;
    this.cuttingPulse = 0;
    this.cutDrag = null;
    this.cutPos = null;
    this.eventCursor = 0;
    this.uiSig = '';
    this.mounted = false;
    this.destroyed = false;
    this.raf = 0;
    this.lastTs = 0;
    this.timers = [];
    this.renderer = null;
    this.canvas = null;
    this.topEl = null;
    this.uiEl = null;
    this.assetEl = null;
    this.assetState = { status: 'loading', loaded: 0, failed: 0, total: 0 };
    this.live = null;
    this.onRootClick = (e) => this.handleClick(e);
    this.onRootInput = (e) => this.handleInput(e);
    this.onRootChange = (e) => this.handleChange(e);
    this.onKeyDown = (e) => this.handleKeyDown(e);
    this.onPointerDown = () => this.unlockAudio();
    this.onCanvasPointerDown = (e) => this.handleCutPointerDown(e);
    this.onCanvasPointerMove = (e) => this.handleCutPointerMove(e);
    this.onCanvasPointerUp = (e) => this.handleCutPointerUp(e);
    this.onCanvasPointerCancel = (e) => this.handleCutPointerUp(e);
    this.onCanvasPointerLeave = () => {
      if (!this.cutDrag) this.cutPos = null;
    };
    this.onFullscreenChange = () => this.handleFullscreenChange();
  }

  destroy() {
    this.destroyed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.root.removeEventListener('click', this.onRootClick);
    this.root.removeEventListener('input', this.onRootInput);
    this.root.removeEventListener('change', this.onRootChange);
    this.root.removeEventListener('pointerdown', this.onPointerDown);
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
      this.canvas.removeEventListener('pointermove', this.onCanvasPointerMove);
      this.canvas.removeEventListener('pointerup', this.onCanvasPointerUp);
      this.canvas.removeEventListener('pointercancel', this.onCanvasPointerCancel);
      this.canvas.removeEventListener('pointerleave', this.onCanvasPointerLeave);
    }
    window.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('fullscreenchange', this.onFullscreenChange);
    this.audio.destroy();
    this.root.innerHTML = '';
  }

  render() {
    if (this.destroyed) return;
    if (!this.mounted) this.mountShell();
    this.root.querySelector('.sushi-shell')?.setAttribute('data-screen', this.screen);
    this.root.querySelector('.sushi-shell')?.setAttribute('data-paused', this.paused ? 'true' : 'false');
    const hudHtml = this.screen === 'playing' && this.session ? renderHudHtml(this.session) : '';
    const ordersHtml = this.screen === 'playing' && this.session && !this.paused ? renderOrdersHtml(this.session) : '';
    this.topEl.innerHTML = hudHtml + ordersHtml;
    this.uiEl.innerHTML = this.renderScreenHtml();
    this.refreshLiveRefs();
    this.syncCanvasCutState();
    this.uiSig = this.computeSignature();
  }

  mountShell() {
    this.mounted = true;
    this.root.innerHTML = `
      <section class="sushi-shell" data-test="sushi-master-game" data-screen="${this.screen}">
        <div class="sushi-asset-state" data-sushi-asset-state></div>
        <div data-sushi-top></div>
        <div class="sushi-stagewrap">
          <div class="sushi-frame">
            <canvas class="sushi-canvas" data-test="sushi-canvas" width="1920" height="1080" aria-label="Restoran sushi pixel art"></canvas>
          </div>
          <div data-sushi-ui></div>
        </div>
      </section>`;
    this.topEl = this.root.querySelector('[data-sushi-top]');
    this.uiEl = this.root.querySelector('[data-sushi-ui]');
    this.assetEl = this.root.querySelector('[data-sushi-asset-state]');
    this.canvas = this.root.querySelector('[data-test="sushi-canvas"]');
    this.renderer = new SushiRenderer(this.canvas);
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    this.canvas.addEventListener('pointermove', this.onCanvasPointerMove);
    this.canvas.addEventListener('pointerup', this.onCanvasPointerUp);
    this.canvas.addEventListener('pointercancel', this.onCanvasPointerCancel);
    this.canvas.addEventListener('pointerleave', this.onCanvasPointerLeave);
    this.root.addEventListener('click', this.onRootClick);
    this.root.addEventListener('input', this.onRootInput);
    this.root.addEventListener('change', this.onRootChange);
    this.root.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    window.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('fullscreenchange', this.onFullscreenChange);
    this.updateAssetState({ status: 'loading', loaded: 0, failed: 0, total: 0 });
    this.loadAssets();
    this.audio.startBgm();
    this.lastTs = performance.now();
    this.raf = requestAnimationFrame((ts) => this.loop(ts));
  }

  loadAssets() {
    if (!this.renderer) return;
    this.updateAssetState({ status: 'loading', loaded: 0, failed: 0, total: 0 });
    this.renderer.load().then((res) => {
      if (this.destroyed || res.stale) return;
      if (res.failed === 0) this.updateAssetState({ status: 'ready', ...res });
      else if (res.loaded > 0) this.updateAssetState({ status: 'partial', ...res });
      else this.updateAssetState({ status: 'error', ...res });
    });
  }

  updateAssetState(next) {
    this.assetState = next;
    if (!this.assetEl) return;
    if (next.status === 'ready') {
      this.assetEl.innerHTML = '';
      this.assetEl.hidden = true;
      return;
    }
    this.assetEl.hidden = false;
    if (next.status === 'loading') {
      this.assetEl.innerHTML = '<span class="sushi-asset-badge" data-test="sushi-loading">Memuat aset restoran...</span>';
      return;
    }
    if (next.status === 'partial') {
      this.assetEl.innerHTML = `<span class="sushi-asset-badge sushi-asset-warn" data-test="sushi-asset-partial">${next.failed} dari ${next.total} aset gagal dimuat, permainan tetap jalan.</span>
        <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="reload-assets">Muat Ulang Aset</button>`;
      return;
    }
    this.assetEl.innerHTML = `<span class="sushi-asset-badge sushi-asset-error" data-test="sushi-asset-error" role="alert">Aset gagal dimuat. Periksa koneksi lalu coba lagi.</span>
      <button type="button" class="sushi-btn sushi-btn-sm" data-sushi-action="reload-assets">Coba Lagi</button>`;
  }

  renderScreenHtml() {
    if (this.screen === 'playing') {
      if (!this.session) return '';
      if (this.paused) return renderPauseHtml(this.session);
      return renderPrepPanel(this.session, this.currentFeedback());
    }
    if (this.screen === 'levels') return renderLevelsHtml(this.state, this.selectedLevel);
    if (this.screen === 'settings') return renderSettingsHtml(this.state.settings, this.settingsNotice, this.resetArmed);
    if (this.screen === 'result' && this.summary) return renderResultHtml(this.summary, this.rewards, this.state);
    if (this.screen === 'shop') return renderShopHtml(this.state, this.shopCategory, this.shopNotice);
    if (this.screen === 'recipes') return renderRecipesHtml(this.state);
    if (this.screen === 'achievements') return renderAchievementsHtml(this.state);
    return renderMenuHtml(this.state);
  }

  refreshLiveRefs() {
    this.live = null;
    if (this.screen !== 'playing' || !this.session || this.paused) return;
    const q = (sel) => this.topEl.querySelector(sel) || this.uiEl.querySelector(sel);
    const patience = new Map();
    for (const el of this.root.querySelectorAll('[data-sushi-patience]')) {
      patience.set(el.dataset.sushiPatience, el);
    }
    const feedbackEl = this.uiEl.querySelector('[data-test="sushi-feedback"]');
    this.live = {
      time: q('[data-sushi-hud="time"]'),
      income: q('[data-sushi-hud="income"]'),
      score: q('[data-sushi-hud="score"]'),
      combo: q('[data-sushi-hud="combo"]'),
      coins: q('[data-sushi-hud="coins"]'),
      served: q('[data-sushi-hud="served"]'),
      patience,
      feedbackEl,
      feedbackText: feedbackEl ? feedbackEl.textContent : '',
    };
  }

  computeSignature() {
    if (!this.session) return `${this.screen}|${this.paused}`;
    const s = this.session;
    return [
      this.screen,
      this.paused,
      s.status,
      s.activeOrderId || '',
      s.prep.stageIndex,
      s.prep.addedIngredients.join(','),
      s.prep.cutCount,
      s.orders.map((o) => o.id).join(','),
      this.currentFeedback()?.text || '',
    ].join('|');
  }

  currentFeedback() {
    const session = this.session;
    if (!session) return null;
    const last = session.feedback || null;
    if (this.flash && (!last || this.flash.at >= last.at)) return this.flash;
    if (last && session.elapsed - last.at <= 2.2) return last;
    return null;
  }

  loop(ts) {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame((next) => this.loop(next));
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    const playing = this.screen === 'playing' && this.session;
    const frozenSettings = this.screen === 'settings' && this.settingsReturn === 'playing' && this.session;
    if (playing && !this.paused && this.session.status === 'playing') {
      tick(this.session, dt);
      this.consumeEvents();
      this.rollingPulse = Math.max(0, this.rollingPulse - dt);
      this.cuttingPulse = Math.max(0, this.cuttingPulse - dt);
      if (this.session.status !== 'playing') this.finishSession();
    }
    if (playing || frozenSettings) {
      if (this.session) this.drawGameScene(ts / 1000);
      if (playing && !this.paused) {
        this.updateLiveDom();
        const sig = this.computeSignature();
        if (sig !== this.uiSig) this.render();
      }
    } else if (this.renderer) {
      this.renderer.drawMenu(ts / 1000, { decor: this.state.selected.decor, plate: this.state.selected.plate });
    }
  }

  isCutReady() {
    const session = this.session;
    return (
      this.screen === 'playing' &&
      !this.paused &&
      Boolean(session) &&
      session.status === 'playing' &&
      session.prep.stageIndex === 3
    );
  }

  syncCanvasCutState() {
    if (!this.canvas) return;
    const ready = this.isCutReady();
    this.canvas.classList.toggle('is-cutting', ready);
    if (!ready) {
      delete this.canvas.dataset.cutCx;
      delete this.canvas.dataset.cutTop;
      delete this.canvas.dataset.cutBottom;
      if (!this.cutDrag) this.cutPos = null;
      return;
    }
    const bounds = cutTargetBounds(this.session.prep.cutCount);
    this.canvas.dataset.cutCx = String(Math.round(bounds.cx));
    this.canvas.dataset.cutTop = String(Math.round(bounds.top));
    this.canvas.dataset.cutBottom = String(Math.round(bounds.bottom));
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

  cutStrokeHitsCenter(from, to, bounds) {
    const midY = (bounds.top + bounds.bottom) / 2;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, ((bounds.cx - from.x) * dx + (midY - from.y) * dy) / len2)) : 0;
    const px = from.x + dx * t;
    const py = from.y + dy * t;
    const nx = (px - bounds.cx) / CUT_TOL_X;
    const ny = (py - midY) / CUT_TOL_Y;
    return nx * nx + ny * ny <= 1;
  }

  handleCutPointerDown(event) {
    this.unlockAudio();
    if (!this.isCutReady()) return;
    if (event.button !== undefined && event.button !== 0) return;
    const pt = this.canvasPoint(event);
    if (!pt) return;
    event.preventDefault();
    this.cutPos = pt;
    const drag = { pointerId: event.pointerId, start: pt, trail: [pt], cutDone: false, captured: false };
    this.cutDrag = drag;
    if (this.canvas.setPointerCapture) {
      try {
        this.canvas.setPointerCapture(event.pointerId);
        drag.captured = true;
      } catch {
        drag.captured = false;
      }
    }
  }

  handleCutPointerMove(event) {
    if (!this.isCutReady()) return;
    const pt = this.canvasPoint(event);
    if (!pt) return;
    this.cutPos = pt;
    const drag = this.cutDrag;
    if (!drag || drag.pointerId !== event.pointerId || drag.cutDone) return;
    event.preventDefault();
    const last = drag.trail[drag.trail.length - 1];
    if (Math.hypot(pt.x - last.x, pt.y - last.y) < 3) return;
    drag.trail.push(pt);
    if (drag.trail.length > 48) drag.trail.shift();
    if (Math.hypot(pt.x - drag.start.x, pt.y - drag.start.y) < CUT_MIN_DRAG) return;
    const bounds = cutTargetBounds(this.session.prep.cutCount);
    if (!this.cutStrokeHitsCenter(last, pt, bounds)) return;
    drag.cutDone = true;
    drag.trail = [pt];
    this.applyResult(cutSushi(this.session));
    if (this.session.prep.stageIndex !== 3) {
      this.cutDrag = null;
      this.cutPos = null;
    }
  }

  handleCutPointerUp(event) {
    const drag = this.cutDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.captured && this.canvas?.releasePointerCapture) {
      try {
        this.canvas.releasePointerCapture(event.pointerId);
      } catch {
        drag.captured = false;
      }
    }
    const end = drag.trail[drag.trail.length - 1] || drag.start;
    const moved = Math.hypot(end.x - drag.start.x, end.y - drag.start.y);
    this.cutDrag = null;
    this.cutPos = null;
    if (!drag.cutDone && moved >= CUT_MIN_DRAG && this.isCutReady()) {
      this.flash = { type: 'info', text: 'Potong harus tepat di tengah potongan.', at: this.session.elapsed };
      this.audio.playSfx('wrong');
      this.render();
    }
  }

  drawGameScene(time) {
    if (!this.renderer || !this.session) return;
    const feedback = this.currentFeedback();
    const msFeedback = feedback ? { ...feedback, at: feedback.at * 1000 } : null;
    const ready = this.isCutReady();
    this.renderer.drawGame({
      session: this.session,
      time,
      now: this.session.elapsed * 1000,
      feedback: msFeedback,
      decor: this.state.selected.decor,
      variant: this.state.selected.variant,
      plate: this.state.selected.plate,
      rolling: this.rollingPulse > 0,
      cutting: this.cuttingPulse > 0,
      cutDrag: ready && this.cutDrag ? { trail: this.cutDrag.trail } : null,
      cutPos: ready ? this.cutPos : null,
      cutTolX: CUT_TOL_X,
      cutTolY: CUT_TOL_Y,
    });
  }

  updateLiveDom() {
    if (!this.live || !this.session) return;
    const s = this.session;
    const cfg = s.config;
    const set = (el, text) => {
      if (el && el.textContent !== text) el.textContent = text;
    };
    const target = Number.isFinite(cfg.targetIncome) && cfg.targetIncome > 0 ? ` / ${cfg.targetIncome}` : '';
    const servedMax = Number.isFinite(cfg.customers) ? ` / ${cfg.customers}` : '';
    set(this.live.time, s.remainingTime === null ? 'Bebas' : fmtTime(s.remainingTime));
    set(this.live.income, `${s.income}${target}`);
    set(this.live.score, String(s.score));
    set(this.live.combo, `x${s.combo}`);
    set(this.live.coins, String(s.stats.coinsEarned));
    set(this.live.served, `${s.stats.served}${servedMax}`);
    for (const order of s.orders) {
      const el = this.live.patience.get(order.id);
      if (!el || !Number.isFinite(order.patienceMax)) continue;
      const ratio = Math.max(0, Math.min(1, order.patienceLeft / order.patienceMax));
      el.style.width = `${Math.round(ratio * 100)}%`;
      el.style.backgroundColor = ratio > 0.5 ? '#48c774' : ratio > 0.25 ? '#ffd23f' : '#ff5a4f';
      const bar = el.parentElement;
      if (bar) bar.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    }
    const fb = this.currentFeedback();
    if (this.live.feedbackEl && fb && this.live.feedbackText !== fb.text) {
      this.live.feedbackEl.textContent = fb.text;
      this.live.feedbackEl.className = `sushi-feedback sushi-feedback-${fb.type}`;
      this.live.feedbackText = fb.text;
    }
  }

  consumeEvents() {
    const s = this.session;
    if (!s) return;
    while (this.eventCursor < s.events.length) {
      const ev = s.events[this.eventCursor];
      this.eventCursor += 1;
      this.handleEngineEvent(ev);
    }
    if (s.events.length > 30 && this.eventCursor > 20) {
      this.eventCursor -= 20;
      s.events.splice(0, 20);
      this.eventCursor = Math.max(0, this.eventCursor - 20);
    }
  }

  handleEngineEvent(ev) {
    const type = ev.type;
    if (type === 'order') this.audio.playSfx('customer');
    else if (type === 'rice') this.audio.playSfx('rice');
    else if (type === 'ingredient') this.audio.playSfx('ingredient');
    else if (type === 'correct') this.audio.playSfx('correct');
    else if (type === 'roll') {
      this.audio.playSfx('roll');
      this.rollingPulse = 0.35;
    } else if (type === 'cut' || type === 'cut-done') {
      this.audio.playSfx('cut');
      this.cuttingPulse = 0.25;
    } else if (type === 'serve') {
      this.audio.playSfx('serve');
      this.audio.cue('coin');
    } else if (type === 'wrong' || type === 'incomplete') this.audio.playSfx('wrong');
    else if (type === 'leave') this.audio.playSfx('leave');
  }

  unlockAudio() {
    this.audio.unlock();
    if (!this.audio.bgmWanted) this.audio.startBgm();
  }

  startSession(mode, levelId) {
    this.session = createSession(mode, levelId, { unlockedRecipes: this.state.unlockedRecipes });
    this.screen = 'playing';
    this.paused = false;
    this.summary = null;
    this.rewards = null;
    this.resultized = false;
    this.flash = null;
    this.shopNotice = '';
    this.eventCursor = 0;
    this.rollingPulse = 0;
    this.cuttingPulse = 0;
    this.cutDrag = null;
    this.cutPos = null;
    this.uiSig = '';
    this.audio.setPaused(false);
    this.audio.playSfx('order');
    this.unlockAudio();
    this.render();
  }

  finishSession() {
    if (!this.session || this.session.status === 'playing' || this.resultized) return;
    this.resultized = true;
    this.consumeEvents();
    this.summary = summarizeSession(this.session);
    const applied = applySushiResult(this.state, this.summary);
    this.state = applied.state;
    this.rewards = applied.rewards;
    const completedDaily = this.summary.mode === 'career' && this.summary.passed;
    recordCollectionReward({
      source: 'sushi-master',
      isDaily: true,
      completedRun: completedDaily,
      statDelta: { sushiServed: this.summary.served },
      eventKey: `sushi-master:${this.session.id}`,
    });
    this.screen = 'result';
    this.paused = false;
    this.audio.setPaused(false);
    this.render();
    this.schedule(() => {
      if (!this.destroyed) this.audio.playSfx(this.summary?.passed ? 'star' : 'leave');
    }, 450);
  }

  schedule(fn, ms) {
    const id = setTimeout(() => {
      this.timers = this.timers.filter((t) => t !== id);
      fn();
    }, ms);
    this.timers.push(id);
  }

  goMenu() {
    this.session = null;
    this.summary = null;
    this.rewards = null;
    this.resultized = false;
    this.screen = 'menu';
    this.paused = false;
    this.cutDrag = null;
    this.cutPos = null;
    this.flash = null;
    this.shopNotice = '';
    this.settingsNotice = '';
    this.resetArmed = false;
    this.audio.setPaused(false);
    this.render();
  }

  restartCurrent() {
    if (!this.session) return;
    const { mode, levelId } = this.session;
    this.startSession(mode, levelId);
  }

  setLevelSelection(levelId) {
    const level = Number(levelId);
    if (!Number.isFinite(level)) return;
    if (!isSushiLevelUnlocked(this.state, level)) return;
    this.selectedLevel = level;
    this.render();
  }

  applyResult(res, fallbackType = '') {
    if (!res) return;
    if (!res.ok) {
      if (res.message) {
        const at = this.session ? this.session.elapsed : 0;
        this.flash = { type: res.reason || 'wrong', text: res.message, at };
        if (!this.session?.events?.length || this.session.events[this.session.events.length - 1]?.text !== res.message) {
          this.audio.playSfx(res.reason === 'incomplete' || res.reason === 'wrong' ? 'wrong' : 'click');
        }
      }
    } else if (fallbackType) {
      this.audio.playSfx(fallbackType);
    }
    if (this.session && this.session.status !== 'playing') {
      this.finishSession();
      return;
    }
    this.render();
  }

  runPrimary() {
    const s = this.session;
    if (!s || s.status !== 'playing' || this.paused) return;
    const stage = s.prep.stageIndex;
    if (stage === 0) this.applyResult(prepareRice(s));
    else if (stage === 1) this.applyResult(confirmIngredients(s));
    else if (stage === 2) this.applyResult(rollSushi(s));
    else if (stage === 3) this.applyResult(cutSushi(s));
    else if (stage === 4) this.applyResult(serveSushi(s));
  }

  toggleIngredient(id) {
    const s = this.session;
    if (!s || s.status !== 'playing' || this.paused) return;
    if (s.prep.addedIngredients.includes(id)) this.applyResult(removeIngredient(s, id), 'ingredient');
    else this.applyResult(addIngredient(s, id));
  }

  selectOrderById(orderId) {
    const s = this.session;
    if (!s || s.status !== 'playing' || this.paused) return;
    const res = selectOrder(s, orderId);
    if (res.ok) this.audio.playSfx('click');
    else if (res.message) {
      this.flash = { type: 'wrong', text: res.message, at: s.elapsed };
      this.audio.playSfx('click');
    }
    this.render();
  }

  togglePause() {
    if (this.screen !== 'playing' || !this.session) return;
    if (this.session.status !== 'playing') return;
    this.paused = !this.paused;
    if (this.paused) {
      this.cutDrag = null;
      this.cutPos = null;
    }
    this.audio.setPaused(this.paused);
    this.audio.playSfx('pause');
    this.render();
  }

  openSettings() {
    this.settingsReturn = this.screen === 'playing' ? 'playing' : 'menu';
    this.settingsNotice = '';
    this.resetArmed = false;
    if (this.screen === 'playing') this.paused = true;
    this.audio.setPaused(true);
    this.screen = 'settings';
    this.render();
  }

  closeSettings() {
    this.settingsNotice = '';
    this.resetArmed = false;
    if (this.settingsReturn === 'playing') {
      this.screen = 'playing';
      this.paused = true;
      this.audio.setPaused(true);
    } else {
      this.screen = 'menu';
      this.paused = false;
      this.audio.setPaused(false);
    }
    this.render();
  }

  applySetting(patch) {
    this.state = updateSushiSettings(patch);
    this.audio.updateSettings(this.state.settings);
  }

  handleFullscreenChange() {
    if (this.destroyed) return;
    const isFullscreen = Boolean(document.fullscreenElement);
    if (this.state.settings.fullscreen !== isFullscreen) {
      this.state = updateSushiSettings({ fullscreen: isFullscreen });
      if (this.screen === 'settings') this.render();
    }
  }

  toggleFullscreen() {
    const shell = this.root.querySelector('.sushi-shell') || this.root;
    const run = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await shell.requestFullscreen();
        this.settingsNotice = '';
      } catch {
        this.settingsNotice = 'Mode layar penuh tidak tersedia di browser ini.';
      }
      this.handleFullscreenChange();
      if (this.screen === 'settings') this.render();
    };
    run();
  }

  handleBuy(itemId) {
    const res = purchaseSushiItem(this.state, itemId);
    if (res.ok) {
      this.state = res.state;
      this.shopNotice = `${res.item.name} berhasil dibeli dan langsung aktif.`;
      this.audio.playSfx(res.item.recipeId ? 'unlock' : 'coin');
    } else {
      this.shopNotice = res.message;
      this.audio.playSfx('wrong');
    }
    this.render();
  }

  handleEquip(itemId) {
    const res = equipSushiItem(this.state, itemId);
    if (res.ok) {
      this.state = res.state;
      this.shopNotice = `${res.item.name} dipakai.`;
      this.audio.playSfx('click');
    } else {
      this.shopNotice = res.message;
      this.audio.playSfx('wrong');
    }
    this.render();
  }

  handleResetProgress() {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.settingsNotice = 'Tekan tombol reset sekali lagi untuk menghapus semua progres Sushi Master.';
      this.audio.playSfx('click');
      this.render();
      return;
    }
    this.state = resetSushiState();
    this.audio.updateSettings(this.state.settings);
    this.resetArmed = false;
    this.settingsNotice = 'Progres Sushi Master sudah direset.';
    this.audio.playSfx('wrong');
    this.render();
  }

  handleClick(event) {
    const el = event.target.closest?.('[data-sushi-action]');
    if (!el || el.disabled) return;
    const action = el.dataset.sushiAction;
    this.unlockAudio();
    if (action === 'menu-career') {
      const firstOpen = CAREER_LEVELS.find((l) => isSushiLevelUnlocked(this.state, l.id) && (this.state.levels[l.id]?.stars ?? 0) === 0);
      this.selectedLevel = firstOpen ? firstOpen.id : 1;
      this.screen = 'levels';
      this.audio.playSfx('click');
      this.render();
    } else if (action === 'menu-endless') this.startSession('endless');
    else if (action === 'open-shop') {
      this.shopReturn = this.screen === 'result' ? 'result' : 'menu';
      this.shopNotice = '';
      this.screen = 'shop';
      this.audio.playSfx('click');
      this.render();
    } else if (action === 'open-recipes') this.openSimple('recipes');
    else if (action === 'open-achievements') this.openSimple('achievements');
    else if (action === 'open-settings') this.openSettings();
    else if (action === 'back') this.goBack();
    else if (action === 'select-level') this.setLevelSelection(el.dataset.level);
    else if (action === 'start-career') this.startSession('career', this.selectedLevel);
    else if (action === 'select-order') this.selectOrderById(el.dataset.order);
    else if (action === 'prep-rice') this.applyResult(prepareRice(this.session));
    else if (action === 'ingredient') this.toggleIngredient(el.dataset.ingredient);
    else if (action === 'confirm-ingredients') this.applyResult(confirmIngredients(this.session));
    else if (action === 'roll') this.applyResult(rollSushi(this.session));
    else if (action === 'cut') this.applyResult(cutSushi(this.session));
    else if (action === 'serve') this.applyResult(serveSushi(this.session));
    else if (action === 'pause') this.togglePause();
    else if (action === 'resume') this.togglePause();
    else if (action === 'restart') this.restartCurrent();
    else if (action === 'quit-menu') this.goMenu();
    else if (action === 'retry') this.restartCurrent();
    else if (action === 'next-level') this.startSession('career', Math.min(CAREER_LEVELS.length, (this.summary?.levelId || 1) + 1));
    else if (action === 'shop-category') {
      this.shopCategory = el.dataset.category;
      this.shopNotice = '';
      this.audio.playSfx('click');
      this.render();
    } else if (action === 'buy-item') this.handleBuy(el.dataset.item);
    else if (action === 'equip-item') this.handleEquip(el.dataset.item);
    else if (action === 'toggle-mute') {
      this.applySetting({ muted: !this.state.settings.muted });
      this.audio.playSfx('click');
      this.render();
    } else if (action === 'toggle-fullscreen') this.toggleFullscreen();
    else if (action === 'reset-progress') this.handleResetProgress();
    else if (action === 'reload-assets') this.loadAssets();
  }

  openSimple(screen) {
    this.screen = screen;
    this.audio.playSfx('click');
    this.render();
  }

  goBack() {
    this.audio.playSfx('click');
    if (this.screen === 'settings') {
      this.closeSettings();
      return;
    }
    if (this.screen === 'shop') {
      this.shopNotice = '';
      this.screen = this.shopReturn === 'result' && this.summary ? 'result' : 'menu';
      this.render();
      return;
    }
    if (this.screen === 'levels' || this.screen === 'recipes' || this.screen === 'achievements') {
      this.screen = 'menu';
      this.render();
    }
  }

  handleInput(event) {
    const el = event.target.closest?.('[data-sushi-setting]');
    if (!el || el.tagName !== 'INPUT') return;
    const key = el.dataset.sushiSetting;
    const value = Math.max(0, Math.min(1, Number(el.value) / 100));
    if (!Number.isFinite(value)) return;
    this.applySetting({ [key]: value });
    const out = el.parentElement?.querySelector('output');
    if (out) out.textContent = `${Math.round(value * 100)}%`;
  }

  handleChange(event) {
    const el = event.target.closest?.('[data-sushi-setting]');
    if (!el || el.tagName !== 'SELECT') return;
    const key = el.dataset.sushiSetting;
    this.applySetting({ [key]: el.value });
    this.audio.playSfx('click');
    this.render();
  }

  handleKeyDown(event) {
    if (this.destroyed) return;
    if (event.key === 'Escape') {
      if (this.screen === 'settings') {
        event.preventDefault();
        this.closeSettings();
      } else if (this.screen === 'playing') {
        event.preventDefault();
        this.togglePause();
      } else if (this.screen === 'levels' || this.screen === 'shop' || this.screen === 'recipes' || this.screen === 'achievements') {
        event.preventDefault();
        this.goBack();
      }
      return;
    }
    if (this.screen !== 'playing' || this.paused || !this.session) return;
    if (this.state.settings.controls !== 'keyboard-mouse') return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (event.key === 'p' || event.key === 'P') {
      event.preventDefault();
      this.togglePause();
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'q' || key === 'w' || key === 'e') {
      const idx = { q: 0, w: 1, e: 2 }[key];
      const order = this.session.orders[idx];
      if (order) {
        event.preventDefault();
        this.selectOrderById(order.id);
      }
      return;
    }
    if (this.session.prep.stageIndex === 1 && /^[1-9]$/.test(event.key)) {
      const item = INGREDIENTS[Number(event.key) - 1];
      if (item) {
        event.preventDefault();
        this.toggleIngredient(item.id);
      }
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (event.target?.closest?.('button')) return;
      event.preventDefault();
      this.runPrimary();
    }
  }
}
