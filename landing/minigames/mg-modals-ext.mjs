import { escapeHtml } from '../dashboard-prefs.mjs';
import { PHOTO_FILTERS, TOTAL_ARTIFACTS, TOTAL_LANTERNS, getTodayDateKey } from './mg-storage.mjs';
import {
  ARTIFACT_DETAILS,
  COURIER_MISSIONS,
  TEA_CEREMONIES,
  TELESCOPE_TARGETS,
  buildDailyMissions,
  buildTeaScriptQuiz,
} from './mg-games-data.mjs';
import {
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
      <div class="mg-sheet-foot">
        <button type="button" class="mg-btn mg-btn--ghost" data-mg-scope-target="${(idx + 1) % TELESCOPE_TARGETS.length}">Putar Arah Berikutnya</button>
        <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Turun dari Teleskop</button>
      </div>
    </div>
  `;
}

export function renderCourierModal(store, activeCourier) {
  return `
    <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Misi Kurir Pelabuhan Jalur Sutra">
      <div class="mg-sheet-head">
        <div>
          <span class="mg-kicker">Pelabuhan Jalur Sutra · Nakhoda Bima (${store.courierDeliveries?.length || 0}/${COURIER_MISSIONS.length})</span>
          <h2>Misi Kurir Antar-Pulau</h2>
        </div>
        <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
      </div>
      <p class="mg-copy">Pilih paket budaya dari kapal Phinisi untuk diantar ke stasiun tujuan di pulau lain. Ikuti penanda hijau di minimap!</p>
      <div class="mg-choice-list">
        ${COURIER_MISSIONS.map(m => {
          const isCurrent = activeCourier?.id === m.id;
          const done = store.courierDeliveries?.includes(m.id);
          return `
            <button type="button" class="mg-choice-btn ${isCurrent ? 'is-correct' : ''}" data-mg-start-courier="${escapeHtml(m.id)}">
              <strong>${escapeHtml(m.title)} ${done ? '✓' : ''}</strong>
              <span>Tujuan: ${escapeHtml(m.targetLabel)} · +${m.xp} XP</span>
            </button>
          `;
        }).join('')}
      </div>
      ${activeCourier ? `<p class="mg-muted">Sedang membawa: <strong>${escapeHtml(activeCourier.item)}</strong> menuju ${escapeHtml(activeCourier.targetLabel)}.</p>` : ''}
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

    ctx.fillStyle = '#ebad57';
    ctx.font = `700 ${Math.round(barH * 0.34)}px sans-serif`;
    ctx.fillText('SAPA ASIA · KARTU POS PULAU FESTIVAL 3D', pad + 20, h - pad - barH * 0.56);

    ctx.fillStyle = '#f6eedb';
    ctx.font = `600 ${Math.round(barH * 0.30)}px sans-serif`;
    ctx.fillText(`${zoneName}  ·  ${getTodayDateKey()}`, pad + 20, h - pad - barH * 0.18);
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

export function renderTasksAchievementsModal(store, tab = 'quests', selectedQuestId = null, liveHtml = '') {
  const quests = computeQuestStates(store);
  const activeQ = getActiveQuest(store);
  const achievements = computeAchievementStates(store);
  const today = getTodayDateKey();
  const dailies = buildDailyMissions(today);
  const claimedDaily = store.dailyCompleted?.[today] || [];
  const doneQuests = quests.filter(q => q.claimed || q.complete).length;
  const doneDaily = dailies.filter(m => claimedDaily.includes(m.id)).length;
  const doneAch = achievements.filter(a => a.unlocked).length;
  const curTab = ['quests', 'daily', 'achievements'].includes(tab) ? tab : 'quests';
  const focusQ = quests.find(q => q.id === selectedQuestId) || activeQ || quests[0];
  const focusPct = focusQ ? Math.round((focusQ.current / Math.max(1, focusQ.target)) * 100) : 0;
  const focusTracked = focusQ && activeQ?.id === focusQ.id && !focusQ.claimed;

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

const SVG_NPC_DIAMOND = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M6 1 11 6 6 11 1 6Z" fill="currentColor"/></svg>`;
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
        <p class="mg-g-quote">${escapeHtml(q?.where || 'Buka Peta 2D (tombol M) untuk melihat posisi 5 pulau, 6 rumah terbuka, dan 3 katapel.')}</p>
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
