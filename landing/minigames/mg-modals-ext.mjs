import { escapeHtml } from '../dashboard-prefs.mjs';
import { getLocale, translateString } from '../i18n.mjs';
import {
  AVATAR_ACCESSORIES,
  PHOTO_FILTERS,
  TOTAL_ARTIFACTS,
  TOTAL_LANTERNS,
  getTodayDateKey,
  getUnlockedAccessories,
} from './mg-storage.mjs';
import {
  ARTIFACT_DETAILS,
  COURIER_MISSIONS,
  LANDMARK_LORE,
  TEA_CEREMONIES,
  TELESCOPE_TARGETS,
  buildDailyMissions,
  buildTeaScriptQuiz,
} from './mg-games-data.mjs';
import {
  ACCESSORY_QUIZZES,
  INDIA_RELIC_QUIZ,
  computeAchievementStates,
  computeQuestStates,
  getActiveQuest,
} from './mg-quests.mjs';

export function renderDailyMuseumModal(store) {
  const today = getTodayDateKey();
  const missions = buildDailyMissions(today);
  const claimedIds = store.dailyCompleted?.[today] || [];
  return `
    <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="Papan Misi Harian dan Museum Balai Agung">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Balai Agung Sapa Asia · Museum &amp; Misi Harian (${escapeHtml(today)})</span>
          <h2>Papan Misi Harian &amp; Koleksi Museum</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <div class="mg-daily-list">
        ${missions.map(m => {
          const ready = m.checkDone(store);
          const claimed = claimedIds.includes(m.id);
          return `
            <div class="mg-daily-row ${claimed ? 'is-claimed' : (ready ? 'is-ready' : '')}">
              <div>
                <strong>${escapeHtml(m.title)}</strong>
                <p>${escapeHtml(m.desc)}</p>
              </div>
              ${claimed
                ? `<span class="mg-badge-done">Selesai (+${m.xp} XP)</span>`
                : `<button type="button" class="mg-btn ${ready ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-mg-claim-daily="${escapeHtml(m.id)}" data-mg-daily-xp="${m.xp}" ${ready ? '' : 'disabled'}>${ready ? `Klaim +${m.xp} XP` : 'Belum Selesai'}</button>`}
            </div>
          `;
        }).join('')}
      </div>
      <div class="mg-museum-bar">
        <span>Pajangan Artefak 3D di Balai Agung: <strong>${store.foundArtifacts.length} / ${TOTAL_ARTIFACTS}</strong></span>
        <button type="button" class="mg-btn mg-btn--ghost" data-mg-open-artifacts>Lihat Buku 15 Artefak</button>
      </div>
      <div class="mg-sheet-foot">
        <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Balai Agung</button>
      </div>
    </div>
  `;
}

export function renderTeaCeremonyModal(modal, store) {
  const idx = modal.teaIdx % TEA_CEREMONIES.length;
  const quiz = buildTeaScriptQuiz(idx);
  const ceremony = quiz.ceremony;
  const step = modal.stepIdx || 0;
  const finished = step >= 3;
  let stepTitle = '';
  let opts = [];
  if (step === 0) {
    stepTitle = '1. Pilih Daun & Peralatan Seduh';
    opts = ceremony.leafOptions;
  } else if (step === 1) {
    stepTitle = '2. Atur Suhu & Teknik Seduhan';
    opts = ceremony.tempOptions;
  } else if (step === 2) {
    stepTitle = `3. ${quiz.prompt}`;
    opts = quiz.options;
  }

  return `
    <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Upacara Seduh Teh dan Aksara Asia">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Mini-Game 06 · Rumah Teh Sakura (${escapeHtml(ceremony.origin)})</span>
          <h2>${escapeHtml(ceremony.title)}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <div class="mg-recipe-tabs">
        ${TEA_CEREMONIES.map((t, i) => `
          <button type="button" class="mg-mini-tab ${i === idx ? 'is-active' : ''}" data-mg-tea-tab="${i}">
            ${escapeHtml(t.countryId)}${store.teaCeremonies.includes(t.id) ? ' ✓' : ''}
          </button>
        `).join('')}
      </div>
      ${!finished ? `
        <p class="mg-step-label">${escapeHtml(stepTitle)} (${step + 1}/3)</p>
        <div class="mg-choice-list">
          ${opts.map(opt => `
            <button type="button" class="mg-choice-btn" data-mg-tea-pick="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>
          `).join('')}
        </div>
      ` : `
        <div class="mg-feedback ${modal.mistakes === 0 ? 'is-ok' : 'is-warn'}">
          <strong>${modal.mistakes === 0 ? 'Seduhan Teh Sempurna! (+35 XP · Topi Kasa Sakura terbuka)' : `Upacara Teh selesai (${3 - modal.mistakes}/3 tepat · +20 XP)`}</strong>
          <p>${escapeHtml(ceremony.note)}</p>
        </div>
        <div class="mg-sheet-foot">
          <button type="button" class="mg-btn mg-btn--ghost" data-mg-tea-tab="${(idx + 1) % TEA_CEREMONIES.length}">Teh Negara Berikutnya</button>
          <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Taman Sakura</button>
        </div>
      `}
    </div>
  `;
}

export function renderTelescopeModal(modal, store) {
  const idx = modal.targetIdx % TELESCOPE_TARGETS.length;
  const target = TELESCOPE_TARGETS[idx];
  const observedCount = store.telescopeSpots?.length || 0;
  return `
    <div class="mg-telescope-reticle" aria-hidden="true"></div>
    <div class="mg-sheet mg-sheet--bottom-compact" role="dialog" aria-label="Teleskop Observasi Cakrawala Asia">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Teleskop Menara Barat · ${escapeHtml(target.direction)} (${observedCount}/${TELESCOPE_TARGETS.length})</span>
          <h2>${escapeHtml(target.title)}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <div class="mg-recipe-tabs">
        ${TELESCOPE_TARGETS.map((t, i) => `
          <button type="button" class="mg-mini-tab ${i === idx ? 'is-active' : ''}" data-mg-scope-target="${i}">
            ${escapeHtml(t.direction.split('·')[0].trim())}${store.telescopeSpots?.includes(t.id) ? ' ✓' : ''}
          </button>
        `).join('')}
      </div>
      <p class="mg-copy"><strong>${escapeHtml(target.highlight)}</strong> — ${escapeHtml(target.fact)}</p>
      <p class="mg-muted">Klik tombol arah di atas untuk meneropong landmark di ke-5 pulau (+XP &amp; membuka segel Astrolab / Mantel Kurator).</p>
      <div class="mg-sheet-foot">
        <button type="button" class="mg-btn mg-btn--ghost" data-mg-scope-target="${(idx + 1) % TELESCOPE_TARGETS.length}">Putar Arah Berikutnya</button>
        <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Turun dari Teleskop</button>
      </div>
    </div>
  `;
}

export function getNextCourierMission(store, activeCourier = null) {
  if (activeCourier) return { mission: activeCourier, allDone: false, stageIndex: Math.max(0, COURIER_MISSIONS.findIndex(m => m.id === activeCourier.id)) };
  const doneIds = Array.isArray(store?.courierDeliveries) ? store.courierDeliveries : [];
  const nextIdx = COURIER_MISSIONS.findIndex(m => !doneIds.includes(m.id));
  if (nextIdx >= 0) return { mission: COURIER_MISSIONS[nextIdx], allDone: false, stageIndex: nextIdx };
  return { mission: COURIER_MISSIONS[0], allDone: true, stageIndex: 0 };
}

export function renderCourierModal(store, activeCourier) {
  const doneIds = Array.isArray(store?.courierDeliveries) ? store.courierDeliveries : [];
  const doneCount = doneIds.length;
  const { mission, allDone, stageIndex } = getNextCourierMission(store, activeCourier);
  const remainingRoutes = Math.max(0, COURIER_MISSIONS.length - doneCount);
  const heading = activeCourier
    ? 'Paket Sedang Diantar'
    : (allDone ? 'Semua 4 Rute Selesai!' : `Pengiriman Rute ${stageIndex + 1} dari ${COURIER_MISSIONS.length}`);
  const intro = activeCourier
    ? 'Paket dari kapal Phinisi sudah kamu bawa. Ikuti panah jalan bercahaya melewati jembatan sampai ke tujuan.'
    : (allDone
      ? 'Seluruh 4 rute Jalur Sutra sudah kamu tuntaskan dan segel Mahkota Stupa kini terbuka! Kamu tetap bisa mengulang pengiriman kapan saja.'
      : `Antar seluruh 4 rute paket dari kapal Phinisi untuk membuka segel Pusaka Mahkota Stupa di Pulau Indonesia (sisa ${remainingRoutes} rute lagi).`);

  return `
    <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Misi Kurir Pelabuhan Jalur Sutra">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Pelabuhan Jalur Sutra · Nakhoda Bima (${doneCount}/${COURIER_MISSIONS.length})</span>
          <h2>${escapeHtml(heading)}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <p class="mg-copy">${escapeHtml(intro)}</p>
      <div class="mg-courier-steps" aria-label="Kemajuan rute kurir">
        ${COURIER_MISSIONS.map((m, i) => {
          const isDone = doneIds.includes(m.id);
          const isFocus = mission?.id === m.id;
          return `<span class="mg-courier-step ${isDone ? 'is-done' : ''} ${isFocus ? 'is-active' : ''}">Rute ${i + 1}</span>`;
        }).join('')}
      </div>
      ${mission ? `
        <div class="mg-courier-card">
          <div class="mg-courier-meta">
            <span class="mg-courier-badge">${activeCourier ? 'Sedang Dibawa' : (allDone ? 'Rute Tuntas' : `Syarat Segel (${doneCount}/${COURIER_MISSIONS.length})`)}</span>
            <span class="mg-courier-xp">+${mission.xp} XP</span>
          </div>
          <h3>${escapeHtml(mission.title)}</h3>
          <p class="mg-courier-item">Isi paket: <strong>${escapeHtml(mission.item)}</strong></p>
          <div class="mg-courier-dest">
            ${SVG_PIN}
            <span>Tujuan: <strong>${escapeHtml(mission.targetLabel)}</strong></span>
          </div>
        </div>
      ` : ''}
      <div class="mg-sheet-foot">
        ${activeCourier
          ? `<button type="button" class="mg-btn mg-btn--ghost" data-mg-cancel-courier>Batalkan Paket</button>
             <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Lanjutkan Antar Sekarang</button>`
          : `<button type="button" class="mg-btn mg-btn--primary" data-mg-start-courier="${escapeHtml(mission.id)}">${allDone ? 'Ulangi Pengiriman Rute 1' : 'Ambil Paket &amp; Mulai Antar'}</button>`}
      </div>
    </div>
  `;
}

export async function renderPostcardPng(rawDataUrl, { filterId = 'normal', postcardFrame = true, zoneName = 'Pulau Festival Asia' } = {}) {
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = rawDataUrl;
  });
  const w = img.naturalWidth || 1280;
  const h = img.naturalHeight || 720;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return rawDataUrl;

  const filterCss = PHOTO_FILTERS[filterId]?.css || 'none';
  ctx.filter = filterCss;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.filter = 'none';

  if (postcardFrame) {
    const pad = Math.round(Math.min(w, h) * 0.032);
    const barH = Math.round(Math.min(w, h) * 0.095);
    ctx.strokeStyle = 'rgba(246, 238, 218, 0.94)';
    ctx.lineWidth = Math.max(6, pad);
    ctx.strokeRect(pad * 0.5, pad * 0.5, w - pad, h - pad);

    ctx.fillStyle = 'rgba(18, 42, 34, 0.88)';
    ctx.fillRect(pad, h - pad - barH, w - pad * 2, barH);

    const isEn = getLocale() === 'en';
    const titleBanner = isEn ? 'SAPA ASIA · 3D FESTIVAL ISLAND POSTCARD' : 'SAPA ASIA · KARTU POS PULAU FESTIVAL 3D';
    const zoneDisplay = isEn ? translateString(zoneName, 'en') : zoneName;

    ctx.fillStyle = '#ebad57';
    ctx.font = `700 ${Math.round(barH * 0.34)}px sans-serif`;
    ctx.fillText(titleBanner, pad + 20, h - pad - barH * 0.56);

    ctx.fillStyle = '#f6eedb';
    ctx.font = `600 ${Math.round(barH * 0.30)}px sans-serif`;
    ctx.fillText(`${zoneDisplay}  ·  ${getTodayDateKey()}`, pad + 20, h - pad - barH * 0.18);
  }
  return canvas.toDataURL('image/png');
}

export function renderArtifactGalleryGrid(store, webglFailed) {
  return ARTIFACT_DETAILS.map(a => {
    const found = store.foundArtifacts.includes(a.id);
    return `
      <div class="mg-artifact-card ${found ? 'is-found' : ''}">
        <strong>${escapeHtml(a.title)}</strong>
        <span>${escapeHtml(a.region)}</span>
        <p>${found ? escapeHtml(a.note) : 'Masih tersembunyi di pulau. Ikuti radar jarak artefak!'}</p>
        ${!found && webglFailed ? `<button type="button" class="mg-btn mg-btn--ghost" data-mg-claim-artifact="${a.id}">Temukan</button>` : ''}
      </div>
    `;
  }).join('');
}

const SVG_TROPHY = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3"/><path d="M17 6h3v2a3 3 0 0 1-3 3"/></svg>`;
const SVG_PIN = `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17s5-4.4 5-8.5a5 5 0 1 0-10 0C5 12.6 10 17 10 17Z"/><circle cx="10" cy="8.5" r="1.8"/></svg>`;
const SVG_CHECK_SM = `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6L15.5 6.5"/></svg>`;
const SVG_LOCK_SM = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 1 1 6 0V9"/></svg>`;

export function renderTasksAchievementsModal(store, tab = 'quests', selectedQuestId = null, liveHtml = '', trackedAccessoryId = null) {
  const quests = computeQuestStates(store);
  const activeQ = getActiveQuest(store);
  const achievements = computeAchievementStates(store);
  const today = getTodayDateKey();
  const dailies = buildDailyMissions(today);
  const claimedDaily = store.dailyCompleted?.[today] || [];
  const collectAccs = AVATAR_ACCESSORIES.filter(a => a.id !== 'none');
  const unlockedAcc = getUnlockedAccessories(store);
  const doneAcc = collectAccs.filter(a => unlockedAcc.includes(a.id)).length;
  const doneQuests = quests.filter(q => q.claimed || q.complete).length;
  const doneDaily = dailies.filter(m => claimedDaily.includes(m.id)).length;
  const doneAch = achievements.filter(a => a.unlocked).length;
  const curTab = ['quests', 'accessories', 'daily', 'achievements'].includes(tab) ? tab : 'quests';
  const focusQ = quests.find(q => q.id === selectedQuestId) || activeQ || quests[0];
  const focusPct = focusQ ? Math.round((focusQ.current / Math.max(1, focusQ.target)) * 100) : 0;
  const focusTracked = !trackedAccessoryId && focusQ && activeQ?.id === focusQ.id && !focusQ.claimed;

  return `
    <div class="mg-sheet mg-sheet--center mg-sheet--tasks" role="dialog" aria-label="Tugas dan Prestasi Pulau Festival">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Jurnal Petualangan · +${store.totalXp} XP</span>
          <h2>Tugas &amp; Prestasi</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>

      <div class="mg-task-stats">
        <span class="mg-chip">Lentera <strong>${store.litLanterns.length}/${TOTAL_LANTERNS}</strong></span>
        <span class="mg-chip">Artefak <strong>${store.foundArtifacts.length}/${TOTAL_ARTIFACTS}</strong></span>
        <span class="mg-chip mg-chip--xp">+${store.totalXp} XP</span>
        ${liveHtml ? `<span class="mg-live-badges">${liveHtml}</span>` : ''}
      </div>

      <div class="mg-mode-bar" role="tablist" aria-label="Pilih tab jurnal">
        <button type="button" class="mg-mini-tab ${curTab === 'quests' ? 'is-active' : ''}" data-mg-tasks-tab="quests">Tugas (${doneQuests}/${quests.length})</button>
        <button type="button" class="mg-mini-tab ${curTab === 'accessories' ? 'is-active' : ''}" data-mg-tasks-tab="accessories">Aksesori (${doneAcc}/${collectAccs.length})</button>
        <button type="button" class="mg-mini-tab ${curTab === 'daily' ? 'is-active' : ''}" data-mg-tasks-tab="daily">Harian (${doneDaily}/${dailies.length})</button>
        <button type="button" class="mg-mini-tab ${curTab === 'achievements' ? 'is-active' : ''}" data-mg-tasks-tab="achievements">Prestasi (${doneAch}/${achievements.length})</button>
      </div>

      ${curTab === 'quests' ? `
        <div class="mg-quest-board">
          <div class="mg-quest-nav" role="listbox" aria-label="Daftar Bab Tugas">
            ${quests.map(q => {
              const isSel = focusQ?.id === q.id;
              const isTracked = activeQ?.id === q.id && !q.claimed;
              return `
                <button type="button" class="mg-quest-row ${isSel ? 'is-selected' : ''} ${q.claimed ? 'is-claimed' : (q.complete ? 'is-ready' : '')}" data-mg-select-quest="${escapeHtml(q.id)}">
                  <span class="mg-quest-badge">${escapeHtml(q.chapter)}</span>
                  <span class="mg-quest-row-title">${escapeHtml(q.title)}</span>
                  <span class="mg-quest-row-stat">
                    ${q.claimed ? SVG_CHECK_SM : (q.complete ? 'Klaim' : `${q.current}/${q.target}`)}
                  </span>
                  ${isTracked ? `<i class="mg-quest-pin-dot" aria-hidden="true"></i>` : ''}
                </button>
              `;
            }).join('')}
          </div>

          ${focusQ ? `
            <article class="mg-quest-detail">
              <div class="mg-quest-detail-top">
                <span class="mg-quest-chapter">${escapeHtml(focusQ.chapter)} · ${escapeHtml(focusQ.island)}</span>
                <span class="mg-quest-xp">+${focusQ.xp} XP</span>
              </div>
              <h3>${escapeHtml(focusQ.title)}</h3>
              <p class="mg-quest-detail-obj">${escapeHtml(focusQ.objective)}</p>
              <div class="mg-quest-loc-pill">
                ${SVG_PIN}
                <span>${escapeHtml(focusQ.where)}</span>
              </div>
              <div class="mg-quest-detail-prog">
                <div class="mg-quest-bar"><span style="width:${focusPct}%"></span></div>
                <strong>${focusQ.current} / ${focusQ.target}</strong>
              </div>
              <div class="mg-quest-detail-actions">
                ${focusQ.claimed
                  ? `<span class="mg-badge-done">Tugas Selesai</span>`
                  : (focusQ.complete
                    ? `<button type="button" class="mg-btn mg-btn--primary" data-mg-claim-quest="${escapeHtml(focusQ.id)}" data-mg-quest-xp="${focusQ.xp}">Klaim +${focusQ.xp} XP</button>`
                    : `<button type="button" class="mg-btn ${focusTracked ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-mg-track-quest="${escapeHtml(focusQ.id)}">${focusTracked ? 'Sedang Dilacak' : 'Lacak di Peta'}</button>`)}
                <button type="button" class="mg-btn mg-btn--ghost" data-mg-open-map-2d>Lihat Peta</button>
              </div>
            </article>
          ` : ''}
        </div>
      ` : curTab === 'accessories' ? `
        <div class="mg-acc-quest-grid">
          ${collectAccs.map(acc => {
            const isOpen = unlockedAcc.includes(acc.id);
            const isEq = store.equippedAccessory === acc.id;
            const isTracking = !isOpen && trackedAccessoryId === acc.id;
            return `
              <article class="mg-acc-quest-card ${isOpen ? 'is-unlocked' : 'is-locked'} ${isTracking ? 'is-tracking' : ''}">
                <div class="mg-acc-quest-top">
                  <span class="mg-quest-badge">${escapeHtml(acc.island || 'Pulau Festival')}</span>
                  <span class="mg-acc-quest-status">${isOpen ? (isEq ? 'Dipakai' : 'Terbuka') : 'Terkunci'}</span>
                </div>
                <h3>${escapeHtml(acc.label)}</h3>
                <p class="mg-acc-quest-hint">${escapeHtml(acc.hint)}</p>
                <div class="mg-acc-quest-npc">${SVG_PIN}<span>${escapeHtml(acc.npcName || 'Penjaga Pulau')}</span></div>
                <div class="mg-acc-quest-act">
                  ${isOpen
                    ? `<button type="button" class="mg-btn ${isEq ? 'mg-btn--ghost' : 'mg-btn--primary'}" data-mg-equip-from-tasks="${escapeHtml(acc.id)}" ${isEq ? 'disabled' : ''}>${isEq ? 'Sedang Dipakai' : 'Pakai Sekarang'}</button>`
                    : `<button type="button" class="mg-btn ${isTracking ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-mg-track-accessory="${escapeHtml(acc.id)}">${isTracking ? 'Sedang Dilacak' : 'Dapatkan Aksesori'}</button>`}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : curTab === 'daily' ? `
        <div class="mg-daily-list">
          ${dailies.map(m => {
            const ready = m.checkDone(store);
            const claimed = claimedDaily.includes(m.id);
            return `
              <div class="mg-daily-row ${claimed ? 'is-claimed' : (ready ? 'is-ready' : '')}">
                <div>
                  <strong>${escapeHtml(m.title)}</strong>
                  <p>${escapeHtml(m.desc)}</p>
                </div>
                ${claimed
                  ? `<span class="mg-badge-done">Selesai</span>`
                  : `<button type="button" class="mg-btn ${ready ? 'mg-btn--primary' : 'mg-btn--ghost'}" data-mg-claim-daily="${escapeHtml(m.id)}" data-mg-daily-xp="${m.xp}" ${ready ? '' : 'disabled'}>${ready ? `Klaim +${m.xp} XP` : `+${m.xp} XP`}</button>`}
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="mg-trophy-grid">
          ${achievements.map(a => {
            const pct = Math.round((a.current / Math.max(1, a.target)) * 100);
            return `
              <article class="mg-trophy-card ${a.claimed ? 'is-claimed' : (a.unlocked ? 'is-ready' : 'is-locked')}">
                <div class="mg-trophy-icon">${a.unlocked ? SVG_TROPHY : SVG_LOCK_SM}</div>
                <div class="mg-trophy-body">
                  <strong>${escapeHtml(a.title)}</strong>
                  <div class="mg-trophy-meta">
                    <div class="mg-quest-bar"><span style="width:${pct}%"></span></div>
                    <small>${a.current}/${a.target}</small>
                  </div>
                </div>
                <div class="mg-trophy-act">
                  ${a.claimed
                    ? `<span class="mg-trophy-done">${SVG_CHECK_SM}</span>`
                    : (a.unlocked
                      ? `<button type="button" class="mg-trophy-claim" data-mg-claim-ach="${escapeHtml(a.id)}" data-mg-ach-xp="${a.xp}">+${a.xp}</button>`
                      : `<span class="mg-trophy-xp">+${a.xp}</span>`)}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
}

const SVG_NPC_DIAMOND = `<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M6 0.4 7.35 4.65 11.6 6 7.35 7.35 6 11.6 4.65 7.35 0.4 6 4.65 4.65Z" fill="currentColor"/></svg>`;
const SVG_NPC_BADGE = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 6.5 14 12l-2 5.5L10 12l2-5.5Z"/></svg>`;
const SVG_NPC_CLOSE = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>`;

const NPC_PORTRAIT_URLS = {
  'npc-nara': '/landing/media/nara-wave.webp',
};

export function renderStructuredNpcModal(dialog, stepTab = 'tugas') {
  const q = dialog.activeQuest;
  const tab = ['tugas', 'arah', 'cerita'].includes(stepTab) ? stepTab : 'tugas';
  const portrait = NPC_PORTRAIT_URLS[dialog.npcId] || '';
  const bodyContent = tab === 'tugas'
    ? `
      <p class="mg-g-quote">&ldquo;${escapeHtml(dialog.greeting)}&rdquo;</p>
      ${q ? `
        <div class="mg-g-quest">
          <div class="mg-g-quest-meta">
            <span>${escapeHtml(q.chapter)} &middot; ${escapeHtml(q.island)}</span>
            <strong>${q.current}/${q.target}</strong>
          </div>
          <strong class="mg-g-quest-title">${escapeHtml(q.title)}</strong>
          <p class="mg-g-quest-desc">${escapeHtml(q.objective)}</p>
        </div>
      ` : `<p class="mg-g-quest-desc">Seluruh tugas utama sudah selesai. Kamu bebas menjelajahi keenam rumah dan melengkapi seluruh pencapaian.</p>`}
    `
    : tab === 'arah'
      ? `
        <div class="mg-g-subhead">Petunjuk Arah Menuju Target</div>
        <p class="mg-g-quote">${escapeHtml(q?.where || 'Buka Peta 2D (tombol M) untuk melihat posisi 5 pulau, 6 rumah terbuka, dan 5 katapel.')}</p>
        ${q ? `<button type="button" class="mg-g-inline-btn" data-mg-track-quest="${escapeHtml(q.id)}">${SVG_NPC_DIAMOND}<span>Tandai Target di Peta &amp; Kompas</span></button>` : ''}
      `
      : `
        <div class="mg-g-subhead">Wawasan Budaya Kawasan</div>
        <p class="mg-g-quote">${escapeHtml(dialog.lore)}</p>
      `;

  return `
    <div class="mg-g-dialog" role="dialog" aria-label="Dialog bersama ${escapeHtml(dialog.name)}">
      <button type="button" class="mg-g-close" data-mg-close aria-label="Tutup dialog">
        ${SVG_NPC_CLOSE}
        <kbd>Esc</kbd>
      </button>
      <div class="mg-g-choices" role="tablist" aria-label="Topik percakapan NPC">
        <button type="button" class="mg-g-choice ${tab === 'tugas' ? 'is-active' : ''}" data-mg-npc-tab="tugas" role="tab" aria-selected="${tab === 'tugas' ? 'true' : 'false'}">
          <i class="mg-g-diamond">${SVG_NPC_DIAMOND}</i>
          <span>Tugas Aktif</span>
        </button>
        <button type="button" class="mg-g-choice ${tab === 'arah' ? 'is-active' : ''}" data-mg-npc-tab="arah" role="tab" aria-selected="${tab === 'arah' ? 'true' : 'false'}">
          <i class="mg-g-diamond">${SVG_NPC_DIAMOND}</i>
          <span>Arah &amp; Lokasi</span>
        </button>
        <button type="button" class="mg-g-choice ${tab === 'cerita' ? 'is-active' : ''}" data-mg-npc-tab="cerita" role="tab" aria-selected="${tab === 'cerita' ? 'true' : 'false'}">
          <i class="mg-g-diamond">${SVG_NPC_DIAMOND}</i>
          <span>Cerita Pulau</span>
        </button>
        <span class="mg-g-sep" aria-hidden="true"></span>
        <button type="button" class="mg-g-choice mg-g-choice--accent" data-mg-npc-action="${escapeHtml(dialog.actionKey)}">
          <i class="mg-g-diamond">${SVG_NPC_DIAMOND}</i>
          <span>${escapeHtml(dialog.actionLabel)}</span>
        </button>
        ${dialog.accessoryQuiz ? `
          <button type="button" class="mg-g-choice mg-g-choice--quiz" data-mg-start-acc-quiz="${escapeHtml(dialog.accessoryQuiz.accessoryId)}">
            <i class="mg-g-diamond">${SVG_NPC_DIAMOND}</i>
            <span>${escapeHtml(dialog.accessoryQuiz.unlocked ? `Ulangi ${dialog.accessoryQuiz.title}` : `Kuis Berhadiah: ${dialog.accessoryQuiz.accessoryName}`)}</span>
          </button>
        ` : ''}
        <button type="button" class="mg-g-choice mg-g-choice--leave" data-mg-close>
          <i class="mg-g-diamond">${SVG_NPC_DIAMOND}</i>
          <span>Pamit</span>
        </button>
      </div>
      <div class="mg-g-box">
        <div class="mg-g-head">
          <span class="mg-g-rule mg-g-rule--left" aria-hidden="true"></span>
          <i class="mg-g-orn" aria-hidden="true">${SVG_NPC_DIAMOND}</i>
          <div class="mg-g-avatar">
            ${portrait
              ? `<img src="${escapeHtml(portrait)}" alt="${escapeHtml(dialog.name)}" width="44" height="44">`
              : SVG_NPC_BADGE}
          </div>
          <div class="mg-g-speaker">
            <h2>${escapeHtml(dialog.name)}</h2>
            <span>${escapeHtml(dialog.role)}</span>
          </div>
          <i class="mg-g-orn" aria-hidden="true">${SVG_NPC_DIAMOND}</i>
          <span class="mg-g-rule mg-g-rule--right" aria-hidden="true"></span>
        </div>
        <div class="mg-g-body">
          ${bodyContent}
        </div>
      </div>
    </div>
  `;
}

export function renderAccessoryQuizModal(modal, store) {
  const quiz = ACCESSORY_QUIZZES[modal.accessoryId];
  if (!quiz) return '';
  const isEn = getLocale() === 'en';
  const title = isEn ? quiz.titleEn : quiz.title;
  const accName = isEn ? quiz.accessoryNameEn : quiz.accessoryName;
  const island = isEn ? quiz.islandEn : quiz.island;
  const alreadyUnlocked = getUnlockedAccessories(store).includes(quiz.accessoryId);
  const totalQ = quiz.questions.length;

  if (modal.completed) {
    const isEquipped = store.equippedAccessory === quiz.accessoryId;
    return `
      <div class="mg-sheet mg-sheet--center mg-acc-quiz-reward" role="dialog" aria-label="${escapeHtml(accName)}">
        <div class="mg-acc-reward-crest" aria-hidden="true">${SVG_TROPHY}</div>
        <span class="mg-kicker">${escapeHtml(isEn ? 'Accessory Unlocked!' : 'Hadiah Kuis Budaya Terbuka!')}</span>
        <h2>${escapeHtml(accName)}</h2>
        <p class="mg-copy">${escapeHtml(isEn
          ? `Awesome! You passed all ${totalQ} questions from ${quiz.npcName} and unlocked ${accName}${modal.firstTime ? ` (+${quiz.xp} XP)` : ''}!`
          : `Keren! Kamu menuntaskan semua ${totalQ} soal dari ${quiz.npcName} dan membuka aksesori ${accName}${modal.firstTime ? ` (+${quiz.xp} XP)` : ''}!`)}</p>
        <div class="mg-sheet-foot">
          ${isEquipped
            ? `<button type="button" class="mg-btn mg-btn--primary" data-mg-close>${isEn ? 'Continue Exploring' : 'Lanjut Jelajah'}</button>`
            : `<button type="button" class="mg-btn mg-btn--primary" data-mg-acc-quiz-equip="${escapeHtml(quiz.accessoryId)}">${isEn ? 'Equip Now & Continue' : 'Pakai Sekarang & Lanjut'}</button>
               <button type="button" class="mg-btn mg-btn--ghost" data-mg-close>${isEn ? 'Later' : 'Nanti Saja'}</button>`}
        </div>
      </div>
    `;
  }

  const idx = Math.max(0, Math.min(totalQ - 1, Number(modal.qIdx) || 0));
  const q = quiz.questions[idx];
  const prompt = isEn ? q.qEn : q.q;
  const opts = isEn ? q.optionsEn : q.options;
  const fact = isEn ? q.factEn : q.fact;
  const answered = Boolean(modal.answered);
  const isCorrect = Boolean(modal.isCorrect);

  return `
    <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="${escapeHtml(title)}">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">${escapeHtml(island)} · ${isEn ? `Question ${idx + 1}/${totalQ}` : `Soal ${idx + 1}/${totalQ}`}</span>
          <h2>${escapeHtml(title)}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <div class="mg-acc-quiz-banner">
        <strong>${escapeHtml(isEn ? `Reward: ${accName}` : `Hadiah: ${accName}`)}</strong>
        <span>${escapeHtml(alreadyUnlocked ? (isEn ? 'Already owned (Practice Mode)' : 'Sudah dimiliki (Mode Latihan)') : (isEn ? quiz.introEn : quiz.intro))}</span>
      </div>
      <p class="mg-quiz-q">${escapeHtml(prompt)}</p>
      <div class="mg-choice-grid">
        ${opts.map((label, oi) => {
          const cls = answered
            ? (oi === q.answer ? 'is-correct' : (modal.pickedIdx === oi ? 'is-wrong' : ''))
            : '';
          return `<button type="button" class="mg-choice-btn ${cls}" data-mg-acc-quiz-pick="${oi}" ${answered ? 'disabled' : ''}>${escapeHtml(label)}</button>`;
        }).join('')}
      </div>
      ${answered ? `
        <div class="mg-feedback ${isCorrect ? 'is-ok' : 'is-warn'}">
          <strong>${escapeHtml(isCorrect
            ? (isEn ? 'Spot on!' : 'Benar sekali!')
            : (isEn ? 'Not quite — read the cultural fact and try again!' : 'Belum tepat — simak faktanya lalu coba lagi!'))}</strong>
          <p>${escapeHtml(fact)}</p>
        </div>
        <div class="mg-sheet-foot">
          ${isCorrect
            ? `<button type="button" class="mg-btn mg-btn--primary" data-mg-acc-quiz-next>${escapeHtml(idx + 1 >= totalQ ? (isEn ? 'Claim Accessory!' : 'Ambil Aksesori!') : (isEn ? 'Next Question' : 'Soal Berikutnya'))}</button>`
            : `<button type="button" class="mg-btn mg-btn--primary" data-mg-acc-quiz-retry>${isEn ? 'Try Again' : 'Coba Lagi'}</button>`}
        </div>
      ` : ''}
    </div>
  `;
}


const SVG_BOOK_LORE = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 4.5A2.5 2.5 0 0 1 6 2h10.5v14H6a2.5 2.5 0 0 0-2.5 2.5V4.5Z"/><path d="M3.5 16.5A2.5 2.5 0 0 1 6 14h10.5"/></svg>`;
const SVG_SPARK_LORE = `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M10 1.8 11.9 7.6 17.8 9.5 11.9 11.4 10 17.2 8.1 11.4 2.2 9.5 8.1 7.6 10 1.8Z"/></svg>`;

export function renderLandmarkLoreModal(modal, store) {
  const lore = LANDMARK_LORE.find(item => item.id === modal?.loreId);
  if (!lore) return '';
  const isEn = getLocale() === 'en';
  const name = isEn ? lore.nameEn : lore.name;
  const country = isEn ? lore.countryEn : lore.country;
  const island = isEn ? lore.islandEn : lore.island;
  const category = isEn ? lore.categoryEn : lore.category;
  const era = isEn ? lore.eraEn : lore.era;
  const summary = isEn ? lore.summaryEn : lore.summary;
  const facts = isEn ? lore.factsEn : lore.facts;
  const imgSrc = lore.image || '';
  const imgCaption = isEn ? (lore.imageCaptionEn || name) : (lore.imageCaption || name);
  const readIds = Array.isArray(store?.readLandmarks) ? store.readLandmarks : [];
  const readCount = readIds.length;
  const totalCount = LANDMARK_LORE.length;
  const pct = Math.round((readCount / Math.max(1, totalCount)) * 100);
  const countryItems = LANDMARK_LORE.filter(item => item.country === lore.country);
  const countryRead = countryItems.filter(item => readIds.includes(item.id)).length;

  return `
    <div class="mg-sheet mg-sheet--side mg-lore-modal" role="dialog" aria-label="${escapeHtml(name)}">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">${SVG_BOOK_LORE} ${escapeHtml(isEn ? 'Heritage Plaque' : 'Plakat Sejarah')} · ${escapeHtml(island)}</span>
          <h2>${escapeHtml(name)}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="${isEn ? 'Close' : 'Tutup'}">&times;</button>
      </div>

      ${imgSrc ? `
        <figure class="mg-lore-figure">
          <img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(imgCaption)}" loading="eager" decoding="async">
          <figcaption>${escapeHtml(imgCaption)}</figcaption>
        </figure>
      ` : ''}

      <div class="mg-lore-pills">
        <span class="mg-lore-pill mg-lore-pill--country">${escapeHtml(country)}</span>
        <span class="mg-lore-pill">${escapeHtml(category)}</span>
        <span class="mg-lore-pill mg-lore-pill--era">${escapeHtml(era)}</span>
      </div>

      ${modal?.firstTime ? `
        <div class="mg-lore-reward" role="status">
          ${SVG_SPARK_LORE}
          <span>${escapeHtml(isEn ? 'New landmark recorded in your Expedition Journal! (+15 XP)' : 'Sejarah bangunan baru tercatat di Jurnal Ekspedisimu! (+15 XP)')}</span>
        </div>
      ` : ''}

      <p class="mg-lore-summary">${escapeHtml(summary)}</p>

      <div class="mg-lore-facts">
        <h3>${escapeHtml(isEn ? 'Historical & Cultural Facts' : 'Fakta Sejarah & Budaya')}</h3>
        <ul>
          ${(facts || []).map(line => `<li>${escapeHtml(line)}</li>`).join('')}
        </ul>
      </div>

      <div class="mg-lore-prog">
        <div class="mg-lore-prog-head">
          <span>${escapeHtml(isEn ? `${country} Plaques: ${countryRead}/${countryItems.length}` : `Plakat ${country}: ${countryRead}/${countryItems.length}`)}</span>
          <strong>${escapeHtml(isEn ? `Total ${readCount}/${totalCount}` : `Total ${readCount}/${totalCount}`)}</strong>
        </div>
        <div class="mg-lore-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
      </div>

      <div class="mg-sheet-foot">
        <button type="button" class="mg-btn mg-btn--primary" data-mg-close>${escapeHtml(isEn ? 'Continue Exploring' : 'Lanjut Jelajah')}</button>
      </div>
    </div>
  `;
}

export function renderIndiaRelicQuizModal(modal, store) {
  const quiz = INDIA_RELIC_QUIZ;
  const isEn = getLocale() === 'en';
  const title = isEn ? quiz.titleEn : quiz.title;
  const island = isEn ? quiz.islandEn : quiz.island;
  const alreadyPassed = Boolean(store?.indiaQuizPassed);
  const totalQ = quiz.questions.length;

  if (modal?.completed) {
    return `
      <div class="mg-sheet mg-sheet--center mg-acc-quiz-reward" role="dialog" aria-label="${escapeHtml(title)}">
        <div class="mg-acc-reward-crest" aria-hidden="true">${SVG_TROPHY}</div>
        <span class="mg-kicker">${escapeHtml(isEn ? 'India Relic Seal Unlocked!' : 'Segel Astrolab Rempah Terbuka!')}</span>
        <h2>${escapeHtml(isEn ? 'Spice Astrolabe Ready!' : 'Astrolab Rempah Siap Diambil!')}</h2>
        <p class="mg-copy">${escapeHtml(isEn
          ? `Brilliant! You answered all ${totalQ} India questions correctly${modal.firstTime ? ` (+${quiz.xp} XP)` : ''}. Follow the glowing road arrows to the Gateway of India courtyard to claim the Spice Astrolabe!`
          : `Hebat! Kamu menjawab seluruh ${totalQ} soal tentang India dengan benar${modal.firstTime ? ` (+${quiz.xp} XP)` : ''}. Ikuti panah jalan bercahaya ke depan Gateway of India untuk mengambil Pusaka Astrolab Rempah!`)}</p>
        <div class="mg-sheet-foot">
          <button type="button" class="mg-btn mg-btn--primary" data-mg-close>${escapeHtml(isEn ? 'Go Claim Relic' : 'Ambil Pusaka Sekarang')}</button>
        </div>
      </div>
    `;
  }

  const idx = Math.max(0, Math.min(totalQ - 1, Number(modal?.qIdx) || 0));
  const q = quiz.questions[idx];
  const prompt = isEn ? q.qEn : q.q;
  const opts = isEn ? q.optionsEn : q.options;
  const fact = isEn ? q.factEn : q.fact;
  const answered = Boolean(modal?.answered);
  const isCorrect = Boolean(modal?.isCorrect);

  return `
    <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="${escapeHtml(title)}">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">${escapeHtml(island)} · ${isEn ? `Question ${idx + 1}/${totalQ}` : `Soal ${idx + 1}/${totalQ}`}</span>
          <h2>${escapeHtml(title)}</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="${isEn ? 'Close' : 'Tutup'}">&times;</button>
      </div>
      <div class="mg-acc-quiz-banner">
        <strong>${escapeHtml(isEn ? 'Goal: Unlock Spice Astrolabe Seal' : 'Tujuan: Buka Segel Astrolab Rempah')}</strong>
        <span>${escapeHtml(alreadyPassed ? (isEn ? 'Seal already unlocked (Practice Mode)' : 'Segel sudah terbuka (Mode Latihan)') : (isEn ? quiz.introEn : quiz.intro))}</span>
      </div>
      <p class="mg-quiz-q">${escapeHtml(prompt)}</p>
      <div class="mg-choice-grid">
        ${opts.map((label, oi) => {
          const cls = answered
            ? (oi === q.answer ? 'is-correct' : (modal?.pickedIdx === oi ? 'is-wrong' : ''))
            : '';
          return `<button type="button" class="mg-choice-btn ${cls}" data-mg-india-quiz-pick="${oi}" ${answered ? 'disabled' : ''}>${escapeHtml(label)}</button>`;
        }).join('')}
      </div>
      ${answered ? `
        <div class="mg-feedback ${isCorrect ? 'is-ok' : 'is-warn'}">
          <strong>${escapeHtml(isCorrect
            ? (isEn ? 'Correct!' : 'Benar sekali!')
            : (isEn ? 'Not quite — read the India fact and try again!' : 'Belum tepat — simak faktanya lalu coba lagi!'))}</strong>
          <p>${escapeHtml(fact)}</p>
        </div>
        <div class="mg-sheet-foot">
          ${isCorrect
            ? `<button type="button" class="mg-btn mg-btn--primary" data-mg-india-quiz-next>${escapeHtml(idx + 1 >= totalQ ? (isEn ? 'Unlock Relic Seal!' : 'Buka Segel Pusaka!') : (isEn ? 'Next Question' : 'Soal Berikutnya'))}</button>`
            : `<button type="button" class="mg-btn mg-btn--primary" data-mg-india-quiz-retry>${escapeHtml(isEn ? 'Try Again' : 'Coba Lagi')}</button>`}
        </div>
      ` : ''}
    </div>
  `;
}
