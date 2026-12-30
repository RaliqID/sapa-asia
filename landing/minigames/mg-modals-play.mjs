import { escapeHtml } from '../dashboard-prefs.mjs';
import { TOTAL_ARTIFACTS, computeCashDelta } from './mg-storage.mjs';
import { KITCHEN_RECIPES, SHOP_SCENARIOS, buildChangeMakerTask } from './mg-games-data.mjs';
import { buildStructuredNpcDialog, getActiveQuest } from './mg-quests.mjs';
import {
  renderAccessoryQuizModal,
  renderArtifactGalleryGrid,
  renderCourierModal,
  renderDailyMuseumModal,
  renderIndiaRelicQuizModal,
  renderLandmarkLoreModal,
  renderStructuredNpcModal,
  renderTasksAchievementsModal,
  renderTeaCeremonyModal,
  renderTelescopeModal,
} from './mg-modals-ext.mjs';

const SVG_SPEAK = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8v4h3l4 3V5L7 8H4Zm10.5-1.5a5 5 0 0 1 0 7"/></svg>';
const SVG_BACK = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>';

export const WITNESS_INTRO_SPEECH = {
  'npc-witness-0': 'Halo! Aku pedagang rempah di bazar ini. Kamu mencari pemilik kompas itu? Sapa aku dengan ramah dulu ya.',
  'npc-witness-1': 'Salam pelaut! Aku nakhoda dermaga. Kalau kamu sopan, kubantu cek catatan kapal pemilik kompas tadi.',
  'npc-witness-2': 'Selamat datang di gerbang timur. Aku melihat pemilik kompas itu melintas. Bagaimana caramu menyapaku?',
  'npc-witness-3': 'Selamat datang di observatorium. Aku kurator peta Asia. Minta izin dulu dengan baik sebelum melihat catatan petunjukku.',
};

export const FAST_TRAVEL_STATIONS = [
  { id: 'plaza', label: 'Alun-Alun Sapa Asia & Nara', game: 'Pusat · Air Mancur & 4 Jembatan Negara', x: 0, z: 12.0, yaw: Math.PI },
  { id: 'grand-hall', label: 'Pulau Tiongkok · Balai Agung (Walk-In)', game: 'Utara · Kuil Jing\'an, Pagoda & Museum', x: 0, z: -58.0, yaw: Math.PI },
  { id: 'culinary-house', label: 'Pulau India · Rumah Jamuan (Walk-In)', game: 'Barat · Mini-Game 12 Sajian Asia', x: -78.0, z: -12.0, yaw: Math.PI },
  { id: 'shop', label: 'Pulau India · Kios Suvenir & Bazar', game: 'Barat · Gateway of India & 24 Mata Uang', x: -72.0, z: 12.0, yaw: 0 },
  { id: 'sakura-house', label: 'Pulau Jepang · Rumah Teh Sakura (Walk-In)', game: 'Timur · Gerbang Torii, Pagoda & Upacara Teh', x: 70.0, z: 0.0, yaw: -Math.PI / 2 },
  { id: 'windmill-house', label: 'Pulau Tiongkok · Balai Kincir (Walk-In)', game: 'Utara · Hutan Bambu & Spark Run', x: -46.0, z: -86.0, yaw: Math.PI },
  { id: 'observatory-house', label: 'Pulau India · Rumah Astronom (Walk-In)', game: 'Barat · Kuis India, Jantar Mantar & Teleskop', x: -108.0, z: 0.0, yaw: Math.PI / 2 },
  { id: 'harbor-house', label: 'Pulau Indonesia · Rumah Nakhoda (Walk-In)', game: 'Selatan · Candi Bentar, Joglo & Phinisi', x: 4.0, z: 92.0, yaw: -Math.PI / 2 },
  { id: 'catapult-plaza', label: 'Katapel Alun-Alun Sapa Asia', game: 'Lontar terbang ke Pulau Jepang', x: 10.5, z: 6.8, yaw: -Math.PI / 2 },
  { id: 'catapult-sakura', label: 'Katapel Pulau Jepang', game: 'Lontar terbang ke Pulau Tiongkok', x: 118.0, z: -14.0, yaw: -Math.PI / 2 },
  { id: 'catapult-north', label: 'Katapel Pulau Tiongkok', game: 'Lontar terbang ke Alun-Alun Sapa Asia', x: 38.0, z: -102.0, yaw: 0 },
  { id: 'catapult-west', label: 'Katapel Pulau India', game: 'Lontar terbang ke Alun-Alun & Indonesia', x: -120.0, z: 36.0, yaw: Math.PI / 2 },
  { id: 'catapult-south', label: 'Katapel Pulau Indonesia', game: 'Lontar terbang ke Pulau Jepang', x: 39.0, z: 92.0, yaw: -Math.PI / 2 },
];

export function kitchenVoiceRole(recipe) {
  return /^(Ibu|Nenek|Mbak|Kak)/i.test(recipe?.guest || '') ? 'guest-female' : 'guest-male';
}

export function renderFullscreenMapModal({ store, mapFilters, mapZoom, mapFastTravelOpen, mapSelectedPoi }) {
  const visitedCount = store.visitedHouses?.length || 0;
  const filterDefs = [['houses', 'Rumah'], ['catapults', 'Katapel'], ['lanterns', 'Lentera'], ['npcs', 'NPC']];
  return `
    <div class="mg-map-full" role="dialog" aria-label="Peta Kepulauan Festival Fullscreen">
      <canvas class="mg-map-full-canvas" data-mg-map2d aria-label="Peta topografi interaktif 5 pulau, 6 rumah terbuka, dan 5 katapel"></canvas>
      <div class="mg-map-top-left">
        <button type="button" class="mg-back-btn" data-mg-close>${SVG_BACK}<span>Tutup Peta</span></button>
        <div class="mg-map-title-pill"><strong>Peta Kepulauan Festival</strong><span>5 Pulau · ${visitedCount}/6 Rumah</span></div>
        <div class="mg-map-filters" role="group" aria-label="Filter penanda peta">
          ${filterDefs.map(([key, lbl]) => `<button type="button" class="mg-map-flt ${mapFilters[key] ? 'is-active' : ''}" data-mg-map-filter="${key}">${lbl}</button>`).join('')}
        </div>
      </div>
      <div class="mg-map-top-right">
        <div class="mg-map-zoom-box" role="group" aria-label="Zoom peta">
          <button type="button" class="mg-map-ctrl" data-mg-map-step-zoom="-0.35" aria-label="Perkecil">&minus;</button>
          <span class="mg-map-zoom-val" data-mg-map-zoom-val>${mapZoom.toFixed(1)}x</span>
          <button type="button" class="mg-map-ctrl" data-mg-map-step-zoom="0.35" aria-label="Perbesar">+</button>
        </div>
        <button type="button" class="mg-map-ctrl" data-mg-map-center="player">Posisi Saya</button>
        <button type="button" class="mg-map-ctrl" data-mg-map-center="world">Reset</button>
        <button type="button" class="mg-map-ctrl ${mapFastTravelOpen ? 'is-active' : ''}" data-mg-map-toggle-ft>Lompat Cepat</button>
      </div>
      ${mapFastTravelOpen ? `
        <aside class="mg-map-ft-drawer" aria-label="Daftar Lompat Cepat">
          <div class="mg-map-ft-head"><strong>Lompat Cepat</strong><button type="button" class="mg-close-btn" data-mg-map-toggle-ft aria-label="Tutup">&times;</button></div>
          <div class="mg-map-ft-list">${FAST_TRAVEL_STATIONS.map(st => `<button type="button" class="mg-map-ft-item" data-mg-teleport="${st.id}"><strong>${escapeHtml(st.label)}</strong><span>${escapeHtml(st.game)}</span></button>`).join('')}</div>
        </aside>
      ` : ''}
      ${mapSelectedPoi ? `
        <div class="mg-map-poi-card" role="status">
          <div><strong>${escapeHtml(mapSelectedPoi.label)}</strong><span>${escapeHtml(mapSelectedPoi.sub)}</span></div>
          <div class="mg-map-poi-acts">
            <button type="button" class="mg-btn mg-btn--primary" data-mg-map-tp-poi>Lompat ke Sini</button>
            <button type="button" class="mg-btn mg-btn--ghost" data-mg-map-close-poi>Batal</button>
          </div>
        </div>
      ` : ''}
      <div class="mg-map-bottom-bar">
        <div class="mg-map2d-legend">
          <span><i class="mg-leg-dot mg-leg-dot--house"></i>Rumah</span>
          <span><i class="mg-leg-dot mg-leg-dot--catapult"></i>Katapel</span>
          <span><i class="mg-leg-dot mg-leg-dot--lantern"></i>Lentera</span>
          <span><i class="mg-leg-dot mg-leg-dot--npc"></i>NPC</span>
          <span><i class="mg-leg-dot mg-leg-dot--bound"></i>Batas Renang</span>
        </div>
        <span class="mg-map-hint-pill">Geser untuk pan · Scroll zoom · Klik bangunan untuk Lompat Cepat</span>
      </div>
    </div>
  `;
}

export function renderLanternModalHtml(modal, trialActive, trialSec) {
  const ch = modal.challenge;
  const done = Boolean(modal.answered);
  return `
    <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Tantangan Lentera Festival">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Lembah Lentera · ${escapeHtml(ch.badge)}${trialActive ? ` · ${trialSec.toFixed(1)}d` : ''}</span>
          <h2>Lentera ${String(ch.lanternIdx + 1).padStart(2, '0')}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <p class="mg-copy">${escapeHtml(ch.prompt)}</p>
      ${ch.reading ? `<button type="button" class="mg-audio-btn" data-mg-speak="${escapeHtml(ch.reading)}" data-mg-lang="${escapeHtml(ch.lang || 'id-ID')}">${SVG_SPEAK} Dengar "${escapeHtml(ch.reading)}"</button>` : ''}
      <div class="mg-choice-list">
        ${ch.options.map(opt => {
          const cls = done ? (opt.correct ? 'is-correct' : (modal.pickedId === opt.id ? 'is-wrong' : '')) : '';
          return `<button type="button" class="mg-choice-btn ${cls}" data-mg-lantern-pick="${opt.id}" ${done ? 'disabled' : ''}>${escapeHtml(opt.label)}</button>`;
        }).join('')}
      </div>
      ${done ? `
        <div class="mg-feedback ${modal.isCorrect ? 'is-ok' : 'is-warn'}">
          <strong>${modal.isCorrect ? 'Lentera menyala! Lampion terbang ke langit (+25 XP)' : 'Belum tepat, coba pahami faktanya lalu ulangi!'}</strong>
          <p>${escapeHtml(ch.factNote)}</p>
        </div>
        <div class="mg-sheet-foot">
          ${!modal.isCorrect ? '<button type="button" class="mg-btn mg-btn--ghost" data-mg-lantern-retry>Coba Lagi</button>' : ''}
          <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Lanjut Jelajah 3D</button>
        </div>
      ` : ''}
    </div>
  `;
}

export function renderKitchenModalHtml(modal, renderVoiceBar) {
  const recipe = KITCHEN_RECIPES[modal.recipeIdx];
  const stepIdx = modal.stepIdx;
  const finished = stepIdx >= recipe.steps.length;
  const stepObj = !finished ? recipe.steps[stepIdx] : null;
  const isRush = Boolean(modal.rushMode);
  const rushPos = (modal.rushStep || 0) + 1;
  const rushTotal = modal.rushQueue?.length || 3;
  return `
    <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Kedai Ramen dan Jamuan 3D">
      <div class="mg-sheet-head">
        <div><span class="mg-kicker">${escapeHtml(recipe.stallName)} · ${escapeHtml(recipe.country)}${isRush ? ` · Jam Sibuk ${rushPos}/${rushTotal}` : ''}</span><h2>${escapeHtml(recipe.dish)}</h2></div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <div class="mg-mode-bar">
        <button type="button" class="mg-mini-tab ${!isRush ? 'is-active' : ''}" data-mg-kitchen-mode="normal">Mode Santai (12 Sajian)</button>
        <button type="button" class="mg-mini-tab ${isRush ? 'is-active' : ''}" data-mg-kitchen-mode="rush">Mode Jam Sibuk (3 Tamu Kombo)</button>
      </div>
      ${!isRush ? `<div class="mg-recipe-tabs">${KITCHEN_RECIPES.map((r, i) => `<button type="button" class="mg-mini-tab ${i === modal.recipeIdx ? 'is-active' : ''}" data-mg-kitchen-tab="${i}">${escapeHtml(r.id)}</button>`).join('')}</div>` : `<p class="mg-muted">Kombo Sempurna Beruntun: <strong>${modal.rushCombo || 0}</strong> tamu</p>`}
      <div class="mg-guest-box"><strong>${escapeHtml(recipe.guest)}</strong><p>"${escapeHtml(recipe.request)}"</p></div>
      ${renderVoiceBar(kitchenVoiceRole(recipe), finished ? recipe.etiquetteNote : `${recipe.guest.split('·')[0].trim()} memesan: ${recipe.request}`, finished ? `kitchen-${recipe.id}-done` : `kitchen-${recipe.id}-req`)}
      ${!finished ? `
        <p class="mg-step-label">${escapeHtml(stepObj.label)} (${stepIdx + 1}/${recipe.steps.length})</p>
        <div class="mg-choice-list">${stepObj.options.map(opt => `<button type="button" class="mg-choice-btn" data-mg-kitchen-pick="${opt.id}">${escapeHtml(opt.label)}</button>`).join('')}</div>
      ` : `
        <div class="mg-feedback ${modal.mistakes === 0 ? 'is-ok' : 'is-warn'}">
          <strong>${modal.mistakes === 0 ? 'Sempurna! Tamu sangat puas (+35 XP · Emas)' : `Hidangan tersaji (${3 - modal.mistakes}/3 tepat · +20 XP)`}</strong>
          <p>${escapeHtml(recipe.etiquetteNote)}</p>
        </div>
        <div class="mg-sheet-foot">
          ${isRush && rushPos < rushTotal ? `<button type="button" class="mg-btn mg-btn--primary" data-mg-kitchen-rush-next>Layani Tamu ${rushPos + 1}/${rushTotal}</button>` : `<button type="button" class="mg-btn mg-btn--ghost" data-mg-kitchen-tab="${(modal.recipeIdx + 1) % KITCHEN_RECIPES.length}">Kedai Berikutnya</button>`}
          <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Pulau 3D</button>
        </div>
      `}
    </div>
  `;
}

export function renderShopModalHtml(modal, renderVoiceBar) {
  const sc = SHOP_SCENARIOS[modal.shopIdx];
  const isChangeMode = modal.mode === 'change';
  const changeTask = isChangeMode ? buildChangeMakerTask(sc) : null;
  const targetAmount = isChangeMode ? changeTask.changeDue : sc.price;
  const delta = computeCashDelta(targetAmount, modal.traySum);
  return `
    <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Kios Suvenir dan Mata Uang 3D">
      <div class="mg-sheet-head">
        <div><span class="mg-kicker">Kios Suvenir 3D · ${escapeHtml(sc.country)} (${escapeHtml(sc.currency)}) · ${modal.shopIdx + 1}/${SHOP_SCENARIOS.length}</span><h2>${escapeHtml(sc.item)}</h2></div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <div class="mg-mode-bar">
        <button type="button" class="mg-mini-tab ${!isChangeMode ? 'is-active' : ''}" data-mg-shop-mode="exact">Bayar Pas</button>
        <button type="button" class="mg-mini-tab ${isChangeMode ? 'is-active' : ''}" data-mg-shop-mode="change">Hitung Kembalian</button>
      </div>
      <div class="mg-cash-board">
        ${isChangeMode
          ? `<div><span>Tamu Bayar</span><strong>${escapeHtml(sc.symbol)} ${changeTask.paidAmount.toLocaleString('id-ID')}</strong></div>
             <div><span>Harga Barang</span><strong>${escapeHtml(sc.symbol)} ${sc.price.toLocaleString('id-ID')}</strong></div>
             <div><span>Kembalian di Nampan</span><strong class="${delta.exact ? 'is-exact' : (delta.overpaid ? 'is-over' : '')}">${escapeHtml(sc.symbol)} ${delta.current.toLocaleString('id-ID')}</strong></div>`
          : `<div><span>Harga Suvenir</span><strong>${escapeHtml(sc.symbol)} ${sc.price.toLocaleString('id-ID')}</strong></div>
             <div><span>Di Nampan 3D</span><strong class="${delta.exact ? 'is-exact' : (delta.overpaid ? 'is-over' : '')}">${escapeHtml(sc.symbol)} ${delta.current.toLocaleString('id-ID')}</strong></div>`}
      </div>
      <p class="mg-copy">${escapeHtml(sc.tip)} <span class="mg-muted">(Kamu juga bisa klik langsung pajangan 3D di rak kios untuk ganti barang.)</span></p>
      ${renderVoiceBar('shopkeeper', modal.paid ? `Transaksi pas! Terima kasih telah membeli ${sc.item}. ${sc.tip}` : `Selamat datang di Kios Suvenir ${sc.country}! ${sc.tip}`, modal.paid ? 'shop-paid' : `shop-${sc.id}`)}
      ${!modal.paid ? `
        <div class="mg-denom-row">${sc.denoms.map(val => `<button type="button" class="mg-coin-btn" data-mg-add-coin="${val}">+${escapeHtml(sc.symbol)} ${val.toLocaleString('id-ID')}</button>`).join('')}</div>
        <div class="mg-sheet-foot">
          <button type="button" class="mg-btn mg-btn--ghost" data-mg-clear-tray>Kosongkan Nampan</button>
          <button type="button" class="mg-btn mg-btn--primary" data-mg-pay-now ${delta.exact ? '' : 'disabled'}>${delta.exact ? (isChangeMode ? 'Kembalian Pas!' : 'Bayar Pas!') : (delta.overpaid ? 'Kelebihan' : `Kurang ${delta.remaining.toLocaleString('id-ID')}`)}</button>
        </div>
      ` : `
        <div class="mg-feedback is-ok"><strong>${isChangeMode ? 'Kembalian tepat! (+35 XP)' : 'Transaksi pas! (+30 XP)'}</strong><p>Ucapkan terima kasih lokal: <strong>"${escapeHtml(sc.thankYou)}"</strong></p></div>
        <button type="button" class="mg-audio-btn" data-mg-speak="${escapeHtml(sc.thankYou)}" data-mg-lang="${escapeHtml(sc.lang)}">${SVG_SPEAK} Dengar "${escapeHtml(sc.thankYou)}"</button>
        <div class="mg-sheet-foot">
          <button type="button" class="mg-btn mg-btn--ghost" data-mg-next-shop>Suvenir Negara Lain</button>
          <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Pulau 3D</button>
        </div>
      `}
    </div>
  `;
}

export function renderWitnessAndDeductionHtml(ctx) {
  const { activeModal, kase, gatheredClues, detectiveDifficulty, isCandidateEliminated, renderVoiceBar } = ctx;
  if (activeModal.type === 'witness') {
    const info = kase.cluesByWitness[activeModal.npcId];
    const existing = gatheredClues.get(activeModal.npcId);
    const briefCard = `
      <div class="mg-witness-brief">
        <strong>Misi Sampingan · Detektif Kompas (${gatheredClues.size}/4 Saksi)</strong>
        <p>Seorang pengunjung dari salah satu negara Asia menjatuhkan kompasnya di pulau ini. Kumpulkan petunjuk dari saksi, lalu klik <strong>Tebak Negara</strong> untuk menebak asal negaranya!</p>
      </div>
    `;
    return `
      <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Interogasi Saksi Detektif">
        <div class="mg-sheet-head"><div><span class="mg-kicker">Misi Sampingan · Detektif Kompas</span><h2>${escapeHtml(info.witnessName)}</h2></div><button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button></div>
        ${briefCard}
        ${!existing ? `
          ${renderVoiceBar(activeModal.npcId, WITNESS_INTRO_SPEECH[activeModal.npcId] || `Halo, aku ${info.witnessName}. Sapa aku terlebih dahulu ya.`, `${activeModal.npcId.replace('npc-', '')}-intro`)}
          <p class="mg-copy">Pilih cara menyapa saksi ini terlebih dahulu agar ia mau berbagi petunjuk negara pemilik kompas:</p>
          <div class="mg-choice-list"><button type="button" class="mg-choice-btn" data-mg-greet="polite">${escapeHtml(info.politeGreeting)}</button><button type="button" class="mg-choice-btn" data-mg-greet="rude">${escapeHtml(info.rudeGreeting)}</button></div>
        ` : `
          ${renderVoiceBar(activeModal.npcId, existing.clue, `${activeModal.npcId.replace('npc-', '')}-${existing.polite ? 'polite' : 'rude'}`)}
          <div class="mg-feedback ${existing.polite ? 'is-ok' : 'is-warn'}"><strong>${existing.polite ? 'Petunjuk Saksi (Sapaan Sopan):' : 'Petunjuk Singkat Saksi:'}</strong><p>"${escapeHtml(existing.clue)}"</p></div>
          <div class="mg-ai-ask-box">
            <label for="mg-witness-q">Tanya 1 pertanyaan tambahan ke saksi (AI / Offline):</label>
            <div class="mg-ai-ask-row"><input id="mg-witness-q" type="text" class="mg-text-input" placeholder="Misal: apa ciri khas negaranya?" value="${escapeHtml(activeModal.askInput || '')}" data-mg-witness-input><button type="button" class="mg-btn mg-btn--ghost" data-mg-witness-ask ${activeModal.askLoading ? 'disabled' : ''}>${activeModal.askLoading ? 'Menanya…' : 'Tanya'}</button></div>
            ${activeModal.askReply ? `<p class="mg-ai-reply">${escapeHtml(activeModal.askReply)}</p>` : ''}
          </div>
          <div class="mg-sheet-foot"><button type="button" class="mg-btn mg-btn--primary" data-mg-open-deduction>Tebak Negara (${gatheredClues.size}/4)</button><button type="button" class="mg-btn mg-btn--ghost" data-mg-close>Cari Saksi Lain</button></div>
        `}
      </div>
    `;
  }
  const cluesList = [...gatheredClues.values()];
  return `
    <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="Papan Deduksi Detektif Asia">
      <div class="mg-sheet-head"><div><span class="mg-kicker">Misteri Alun-Alun · Case Board Visual</span><h2>${escapeHtml(kase.title)}</h2></div><button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button></div>
      <div class="mg-mode-bar"><button type="button" class="mg-mini-tab ${detectiveDifficulty === 'standard' ? 'is-active' : ''}" data-mg-detective-diff="standard">Standar (4 Negara)</button><button type="button" class="mg-mini-tab ${detectiveDifficulty === 'expert' ? 'is-active' : ''}" data-mg-detective-diff="expert">Detektif Ahli (6 Negara)</button></div>
      <p class="mg-copy">${escapeHtml(kase.brief)}</p>
      ${renderVoiceBar('npc-nara', activeModal.solved ? kase.solutionNote : kase.brief, activeModal.solved ? (activeModal.isCorrect ? 'nara-win' : 'nara-retry') : 'nara-deduction')}
      <div class="mg-clue-box"><strong>Petunjuk Terkumpul (${cluesList.length}/4 Saksi 3D):</strong>${cluesList.length ? `<ul>${cluesList.map(c => `<li><strong>${escapeHtml(c.witnessName)}:</strong> ${escapeHtml(c.clue)}</li>`).join('')}</ul>` : '<p class="mg-muted">Belum ada petunjuk. Jalan temui 4 Saksi bertanda berlian emas di sekitar pulau 3D, atau langsung menebak bila sudah yakin!</p>'}</div>
      <div class="mg-choice-grid">${kase.candidates.map(c => {
        const elim = !activeModal.solved && isCandidateEliminated(c, kase);
        const cls = activeModal.solved ? (c.id === kase.targetId ? 'is-correct' : (activeModal.pickedId === c.id ? 'is-wrong' : '')) : (elim ? 'is-eliminated' : '');
        return `<button type="button" class="mg-choice-btn ${cls}" data-mg-deduce-pick="${c.id}" ${activeModal.solved ? 'disabled' : ''}><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.region)}${elim ? ' · Tersaring' : ''}</span></button>`;
      }).join('')}</div>
      ${activeModal.solved ? `
        <div class="mg-feedback ${activeModal.isCorrect ? 'is-ok' : 'is-warn'}"><strong>${activeModal.isCorrect ? `Kasus Terpecahkan! (+${detectiveDifficulty === 'expert' ? 60 : 40} XP)` : 'Tebakan meleset — ini fakta sebenarnya:'}</strong><p>${escapeHtml(kase.solutionNote)}</p></div>
        <div class="mg-sheet-foot"><button type="button" class="mg-btn mg-btn--ghost" data-mg-new-case>Kasus Negara Baru</button><button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Pulau 3D</button></div>
      ` : ''}
    </div>
  `;
}

export function renderActiveGameplayModalHtml(ctx) {
  const { activeModal, store, activeCourier, lanternTrialActive, lanternTrialSeconds, webglFailed, renderVoiceBar, liveHtml = '', trackedAccessoryId = null } = ctx;
  if (activeModal.type === 'tasks') return renderTasksAchievementsModal(store, activeModal.tab || 'quests', activeModal.selectedQuestId || null, liveHtml, trackedAccessoryId);
  if (activeModal.type === 'acc-quiz') return renderAccessoryQuizModal(activeModal, store);
  if (activeModal.type === 'india-quiz') return renderIndiaRelicQuizModal(activeModal, store);
  if (activeModal.type === 'landmark-lore') return renderLandmarkLoreModal(activeModal, store);
  if (activeModal.type === 'daily-board') return renderDailyMuseumModal(store);
  if (activeModal.type === 'tea') return renderTeaCeremonyModal(activeModal, store);
  if (activeModal.type === 'telescope') return renderTelescopeModal(activeModal, store);
  if (activeModal.type === 'courier') return renderCourierModal(store, activeCourier);
  if (activeModal.type === 'guide' || activeModal.type === 'npc-structured') {
    return renderStructuredNpcModal(buildStructuredNpcDialog(activeModal.npcId || 'npc-nara', store, getActiveQuest(store)), activeModal.tab || 'tugas');
  }
  if (activeModal.type === 'lantern') return renderLanternModalHtml(activeModal, lanternTrialActive, lanternTrialSeconds);
  if (activeModal.type === 'kitchen') return renderKitchenModalHtml(activeModal, renderVoiceBar);
  if (activeModal.type === 'shop') return renderShopModalHtml(activeModal, renderVoiceBar);
  if (activeModal.type === 'witness' || activeModal.type === 'deduction') return renderWitnessAndDeductionHtml(ctx);
  if (activeModal.type === 'artifact-book') {
    return `
      <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="Buku Koleksi Artefak Pulau">
        <div class="mg-sheet-head"><div><span class="mg-kicker">Berburu Artefak · ${store.foundArtifacts.length}/${TOTAL_ARTIFACTS}</span><h2>Koleksi 15 Artefak Budaya Asia</h2></div><button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button></div>
        <div class="mg-artifact-grid">${renderArtifactGalleryGrid(store, webglFailed)}</div>
      </div>
    `;
  }
  return '';
}
