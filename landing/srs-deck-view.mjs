import { getCountryPhoto } from './asia-facts.mjs';
import {
  SRS_MODES,
  SRS_RATINGS,
  SRS_REGIONS,
  buildSrsQuizOptions,
  previewSrsIntervals,
} from './srs-deck.mjs';

const FLIP_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`;
const COMPASS_ICON = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>`;
const BOOK_ICON = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>`;
const AUDIO_WAVE_ICON = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>`;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function getCardStatus(card) {
  if (!card?.srs) return { id: 'new', label: 'Kartu baru' };
  if (card.srs.mastered) return { id: 'mastered', label: 'Dikuasai' };
  if (!card.srs.intervalDays) return { id: 'learning', label: 'Perlu ulang' };
  return { id: 'learning', label: `Ulas · ${card.srs.intervalDays} hr` };
}

function renderPhotoHero(active) {
  const photoUrl = getCountryPhoto(active.id);
  const status = getCardStatus(active);
  const subtitle = active.photoCaption ? `${active.photoCaption} · ${active.region}` : (active.region || '');
  return `
    <div class="rb-srs-hero-media">
      ${photoUrl ? `<img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(active.countryName)}" loading="eager" decoding="async">` : '<div class="rb-srs-hero-fallback" aria-hidden="true"></div>'}
      <div class="rb-srs-hero-scrim" aria-hidden="true"></div>
      <div class="rb-srs-hero-overlay">
        <div class="rb-srs-hero-place">
          <strong>${escapeHtml(active.countryName)}</strong>
          <span>${escapeHtml(subtitle)}</span>
        </div>
        <span class="rb-srs-status is-${status.id}">${escapeHtml(status.label)}</span>
      </div>
    </div>`;
}

function renderFlipCard({ active, revealed, hintOpen, speakerIcon }) {
  const intervals = previewSrsIntervals(active.srs);
  const photoUrl = getCountryPhoto(active.id);
  return `
    <div class="rb-srs-flip" aria-label="Kartu hafalan ${escapeHtml(active.countryName)}">
      <div class="rb-srs-flip-inner${revealed ? ' is-flipped' : ''}" id="rb-srs-flip-inner">
        <article class="rb-srs-face rb-srs-face--front" aria-hidden="${revealed ? 'true' : 'false'}"${revealed ? ' inert' : ''}>
          ${renderPhotoHero(active)}
          <div class="rb-srs-face-body">
            <span class="rb-srs-lang-label">${escapeHtml(active.language)}</span>
            <strong class="rb-srs-script" dir="auto">${escapeHtml(active.script)}</strong>
            <div class="rb-srs-front-tools">
              <button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(active.script)}" data-speak-lang="${escapeHtml(active.lang)}">${speakerIcon}<span>Dengar pelafalan</span></button>
              <button type="button" class="rb-srs-hint-btn" id="rb-srs-hint-toggle" aria-expanded="${hintOpen ? 'true' : 'false'}">${hintOpen ? 'Sembunyikan cara baca' : 'Petunjuk cara baca'}</button>
            </div>
            <p class="rb-srs-hint-read" id="rb-srs-hint-read"${hintOpen ? '' : ' hidden'}>Pelafalan: <strong>${escapeHtml(active.reading)}</strong></p>
            <div class="rb-srs-action-row">
              <button type="button" class="rb-btn-primary rb-srs-flip-cta" id="rb-srs-reveal">${FLIP_ICON}<span>Balik Kartu &amp; Lihat Arti</span></button>
            </div>
          </div>
        </article>

        <article class="rb-srs-face rb-srs-face--back" aria-hidden="${revealed ? 'false' : 'true'}"${revealed ? '' : ' inert'}>
          <div class="rb-srs-back-head">
            <div class="rb-srs-back-id">
              ${photoUrl ? `<img src="${escapeHtml(photoUrl)}" alt="" width="44" height="44" loading="lazy">` : ''}
              <div>
                <strong>${escapeHtml(active.countryName)}</strong>
                <span>${escapeHtml(active.language && active.language.toLowerCase() !== active.countryName.toLowerCase() ? `${active.language} · ${active.region}` : `Bahasa ${active.language} · ${active.region}`)}</span>
              </div>
            </div>
            <div class="rb-srs-back-tools">
              <button type="button" class="rb-audio-mini" data-speak-text="${escapeHtml(active.script)}" data-speak-lang="${escapeHtml(active.lang)}" aria-label="Dengar ulang pelafalan">${speakerIcon}</button>
              <button type="button" class="rb-srs-unflip-btn" id="rb-srs-unflip">${FLIP_ICON}<span>Depan</span></button>
            </div>
          </div>

          <div class="rb-srs-answer-panel">
            <div class="rb-srs-answer-script" dir="auto">${escapeHtml(active.script)}</div>
            <div class="rb-srs-reading">${escapeHtml(active.reading)}</div>
            <strong class="rb-srs-meaning">“${escapeHtml(active.meaning)}”</strong>
          </div>

          ${active.etiquette ? `
            <div class="rb-srs-etiquette-box">
              <span class="rb-srs-mini-label">Etika &amp; konteks lokal</span>
              <p>${escapeHtml(active.etiquette)}</p>
            </div>` : ''}

          <div class="rb-srs-quick-links">
            <button type="button" class="rb-srs-link-btn" data-srs-open-atlas="${escapeHtml(active.id)}">${COMPASS_ICON}<span>Lihat di Atlas</span></button>
            <button type="button" class="rb-srs-link-btn" data-srs-open-basics="${escapeHtml(active.id)}">${BOOK_ICON}<span>Bacaan Dasar</span></button>
          </div>

          <div class="rb-srs-rate-block">
            <p class="rb-srs-rate-prompt">Seberapa lancar kamu mengingat frasa ini?</p>
            <div class="rb-srs-ratings">
              ${SRS_RATINGS.map((r, i) => `
                <button type="button" class="rb-srs-rate-btn is-${r.tone}" data-srs-rate="${r.quality}">
                  <strong>${escapeHtml(r.label)}</strong>
                  <small>${escapeHtml(intervals[r.quality])} · tombol ${i + 1}</small>
                </button>`).join('')}
            </div>
          </div>
        </article>
      </div>
    </div>`;
}

function renderQuizCard({ active, allCards, mode, hintOpen, quizPick, quizSeed, speakerIcon }) {
  const isAudio = mode === 'quiz-audio';
  const answered = Boolean(quizPick);
  const options = buildSrsQuizOptions(active, allCards, mode, { count: 4, seed: quizSeed });

  const headerHtml = !isAudio || answered
    ? renderPhotoHero(active)
    : `<div class="rb-srs-audio-blind">
         <div class="rb-srs-audio-orb" aria-hidden="true">${AUDIO_WAVE_ICON}</div>
         <strong>Dengarkan sapaan, lalu tebak asalnya</strong>
         <span>Aksara, foto, dan nama negara disembunyikan sampai kamu memilih.</span>
       </div>`;

  const promptHtml = isAudio
    ? `<div class="rb-srs-quiz-prompt">
         <button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(active.script)}" data-speak-lang="${escapeHtml(active.lang)}">${speakerIcon}<span>Putar audio sapaan</span></button>
         ${!answered ? `<button type="button" class="rb-srs-hint-btn" id="rb-srs-hint-toggle" aria-expanded="${hintOpen ? 'true' : 'false'}">${hintOpen ? 'Sembunyikan cara baca' : 'Petunjuk cara baca'}</button>` : ''}
       </div>
       ${hintOpen && !answered ? `<p class="rb-srs-hint-read" id="rb-srs-hint-read">Pelafalan: <strong>${escapeHtml(active.reading)}</strong></p>` : ''}
       <h2 class="rb-srs-quiz-q">Sapaan ini berasal dari negara dan bahasa mana?</h2>`
    : `<div class="rb-srs-quiz-prompt is-meaning">
         <span class="rb-srs-lang-label">${escapeHtml(active.language)}</span>
         <strong class="rb-srs-script is-compact" dir="auto">${escapeHtml(active.script)}</strong>
         <div class="rb-srs-front-tools">
           <button type="button" class="rb-audio-btn" id="rb-main-audio" data-speak-text="${escapeHtml(active.script)}" data-speak-lang="${escapeHtml(active.lang)}">${speakerIcon}<span>Dengar</span></button>
           ${!answered ? `<button type="button" class="rb-srs-hint-btn" id="rb-srs-hint-toggle" aria-expanded="${hintOpen ? 'true' : 'false'}">${hintOpen ? 'Sembunyikan cara baca' : 'Petunjuk cara baca'}</button>` : ''}
         </div>
         ${hintOpen && !answered ? `<p class="rb-srs-hint-read" id="rb-srs-hint-read">Pelafalan: <strong>${escapeHtml(active.reading)}</strong></p>` : ''}
       </div>
       <h2 class="rb-srs-quiz-q">Apa arti yang paling tepat untuk sapaan ini?</h2>`;

  const optionsHtml = options.map((opt, idx) => {
    const isPicked = quizPick?.optionId === opt.id;
    let cls = 'rb-srs-quiz-opt';
    let badge = '';
    if (answered) {
      if (opt.correct) {
        cls += ' is-correct-reveal';
        badge = `<span class="rb-option-badge is-ok">${isPicked ? 'Benar' : 'Jawaban tepat'}</span>`;
      } else if (isPicked) {
        cls += ' is-wrong';
        badge = '<span class="rb-option-badge is-err">Kurang tepat</span>';
      }
    }
    return `
      <button type="button" class="${cls}" data-srs-quiz-opt="${escapeHtml(opt.id)}" ${answered ? 'disabled' : ''}>
        <span class="rb-option-key">${idx + 1}</span>
        <span class="rb-srs-opt-copy">
          <strong>${escapeHtml(opt.label)}</strong>
          ${opt.sub ? `<small>${escapeHtml(opt.sub)}</small>` : ''}
        </span>
        ${badge}
      </button>`;
  }).join('');

  const revealAfterHtml = answered
    ? `<div class="rb-srs-quiz-result ${quizPick.correct ? 'is-ok' : 'is-err'}" role="status">
         <div class="rb-srs-result-head">
           <strong>${quizPick.correct ? 'Tepat, memori diperkuat (+5 XP)' : 'Jawaban terkunci · Dijadwalkan ulang 1 menit lagi'}</strong>
           <span>${escapeHtml(active.script)} · ${escapeHtml(active.reading)} (“${escapeHtml(active.meaning)}”)</span>
         </div>
         ${active.etiquette ? `<p>${escapeHtml(active.etiquette)}</p>` : ''}
         <div class="rb-srs-result-actions">
           <div class="rb-srs-quick-links">
             <button type="button" class="rb-srs-link-btn" data-srs-open-atlas="${escapeHtml(active.id)}">${COMPASS_ICON}<span>Atlas</span></button>
             <button type="button" class="rb-srs-link-btn" data-srs-open-basics="${escapeHtml(active.id)}">${BOOK_ICON}<span>Bacaan</span></button>
           </div>
           <button type="button" class="rb-btn-primary" id="rb-srs-next-card">Kartu Berikutnya &#8594;</button>
         </div>
       </div>`
    : '<p class="rb-srs-lock-hint">Pilihan terkunci pada klik pertama untuk melatih ingatan aktif.</p>';

  return `
    <article class="rb-srs-card rb-srs-card--quiz" aria-label="Kuis aktif ${escapeHtml(active.countryName)}">
      ${headerHtml}
      <div class="rb-srs-face-body">
        ${promptHtml}
        <div class="rb-srs-quiz-options">${optionsHtml}</div>
        ${revealAfterHtml}
      </div>
    </article>`;
}

function renderSidebar({ stats, queue, safeIdx }) {
  const upcoming = [];
  for (let offset = 1; offset <= Math.min(3, Math.max(0, queue.length - 1)); offset += 1) {
    const idx = (safeIdx + offset) % queue.length;
    upcoming.push({ idx, card: queue[idx] });
  }

  return `
    <aside class="rb-srs-rail" aria-label="Ringkasan memori dan antrean berikutnya">
      <section class="rb-srs-panel rb-srs-panel--kpi">
        <h2 class="rb-srs-panel-title">Ringkasan memori</h2>
        <div class="rb-srs-kpi-grid">
          <div class="rb-srs-kpi"><span>Dikuasai</span><strong>${stats.masteredCount}<small>/48</small></strong></div>
          <div class="rb-srs-kpi"><span>Jatuh tempo</span><strong>${stats.dueCount}</strong></div>
          <div class="rb-srs-kpi"><span>Hari ini</span><strong>${stats.todayCount}</strong></div>
          <div class="rb-srs-kpi"><span>Streak</span><strong>${stats.reviewStreak}<small> hr</small></strong></div>
        </div>
        <div class="rb-srs-xp-line">
          <span>Total bonus dek</span>
          <strong>+${stats.bonusXp} XP · ${stats.totalReviews}× ulas</strong>
        </div>
      </section>

      ${upcoming.length ? `
        <section class="rb-srs-panel rb-srs-panel--queue">
          <h2 class="rb-srs-panel-title">Antrean berikutnya</h2>
          <ul class="rb-srs-queue-list">
            ${upcoming.map(({ idx, card }) => {
              const st = getCardStatus(card);
              return `
                <li>
                  <button type="button" class="rb-srs-queue-btn" data-srs-jump="${idx}">
                    <span class="rb-srs-queue-script" dir="auto">${escapeHtml(card.script)}</span>
                    <span class="rb-srs-queue-meta">
                      <strong>${escapeHtml(card.countryName)}</strong>
                      <small>${escapeHtml(st.label)}</small>
                    </span>
                  </button>
                </li>`;
            }).join('')}
          </ul>
        </section>` : ''}
    </aside>`;
}

function renderAnalyticsRow({ regionMastery, forecastBuckets, regionFilter }) {
  const maxForecast = Math.max(1, ...forecastBuckets.map(b => b.count));
  return `
    <section class="rb-srs-analytics-row" aria-label="Analitik kawasan dan jadwal ulang">
      <div class="rb-srs-panel rb-srs-panel--equal">
        <h2 class="rb-srs-panel-title">Penguasaan 5 kawasan</h2>
        <ul class="rb-srs-region-list">
          ${regionMastery.map(row => {
            const isAct = regionFilter === row.region;
            return `
              <li>
                <button type="button" class="rb-srs-region-btn${isAct ? ' is-active' : ''}" data-srs-filter="${escapeHtml(row.region)}">
                  <div class="rb-srs-region-top">
                    <span>${escapeHtml(row.region)}</span>
                    <strong>${row.mastered}/${row.total}</strong>
                  </div>
                  <div class="rb-srs-bar" aria-hidden="true"><i style="width:${row.pct}%"></i></div>
                </button>
              </li>`;
          }).join('')}
        </ul>
      </div>

      <div class="rb-srs-panel rb-srs-panel--equal">
        <h2 class="rb-srs-panel-title">Jadwal ulas SM-2</h2>
        <ul class="rb-srs-forecast-list">
          ${forecastBuckets.map(b => {
            const pct = b.count ? Math.max(12, Math.round((b.count / maxForecast) * 100)) : 0;
            return `
              <li class="rb-srs-forecast-row">
                <span class="rb-srs-forecast-label">${escapeHtml(b.label)}</span>
                <div class="rb-srs-bar is-forecast" aria-hidden="true"><i style="width:${pct}%"></i></div>
                <strong class="rb-srs-forecast-val">${b.count}</strong>
              </li>`;
          }).join('')}
        </ul>
      </div>
    </section>`;
}

export function renderSrsStudioHtml({
  cards,
  queue,
  stats,
  regionMastery = [],
  forecastBuckets = [],
  regionFilter,
  mode = 'flip',
  cardIndex = 0,
  revealed = false,
  hintOpen = false,
  quizPick = null,
  quizSeed = '',
  sessionCount = 0,
  sessionXp = 0,
  lastFeedback = '',
  speakerIcon = '',
}) {
  const safeIdx = queue.length ? Math.min(cardIndex, queue.length - 1) : 0;
  const active = queue[safeIdx] || null;
  const modeButtons = SRS_MODES.map(m => {
    const isAct = mode === m.id;
    return `<button type="button" class="rb-srs-mode-btn${isAct ? ' is-active' : ''}" data-srs-mode="${m.id}" aria-pressed="${isAct ? 'true' : 'false'}">${escapeHtml(m.label)}</button>`;
  }).join('');

  const savedCount = cards.filter(c => c.saved).length;
  const filtersHtml = SRS_REGIONS.map(reg => {
    let label = reg;
    if (reg === 'Semua') label = `Semua (${cards.length})`;
    else if (reg === 'Jatuh Tempo') label = `Jatuh Tempo (${stats.dueCount})`;
    else if (reg === 'Tersimpan') label = `Tersimpan (${savedCount})`;
    const isAct = regionFilter === reg;
    return `<button type="button" class="rb-srs-chip${isAct ? ' is-active' : ''}" data-srs-filter="${escapeHtml(reg)}" aria-pressed="${isAct ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
  }).join('');

  const emptyMsg = regionFilter === 'Tersimpan'
    ? 'Belum ada frasa yang kamu simpan dari Atlas atau Quest. Simpan frasa dulu atau latih seluruh 48 negara.'
    : 'Semua kartu pada filter ini sudah selesai diulas untuk hari ini.';

  const cardHtml = active
    ? (mode === 'flip'
      ? renderFlipCard({ active, revealed, hintOpen, speakerIcon })
      : renderQuizCard({ active, allCards: cards, mode, hintOpen, quizPick, quizSeed, speakerIcon }))
    : `<div class="rb-srs-empty" role="status">
         <h3>Dek selesai atau kosong</h3>
         <p>${escapeHtml(emptyMsg)}</p>
         <button type="button" class="rb-btn-primary" data-srs-filter="Semua">Buka Semua 48 Negara</button>
       </div>`;

  const footerHtml = active
    ? `<div class="rb-srs-stage-foot">
         <span class="rb-srs-pos">Kartu <strong>${safeIdx + 1}</strong> / ${queue.length}</span>
         <span class="rb-srs-shortcuts">${mode === 'flip' ? 'Spasi: Audio · Enter: Balik · 1–4: Nilai' : 'Spasi: Audio · 1–4: Pilih jawaban'}</span>
         <div class="rb-srs-nav-btns">
           <button type="button" class="rb-srs-nav-btn" id="rb-srs-prev" ${queue.length <= 1 ? 'disabled' : ''}>Sebelumnya</button>
           <button type="button" class="rb-srs-nav-btn" id="rb-srs-skip" ${queue.length <= 1 ? 'disabled' : ''}>Lewati</button>
         </div>
       </div>`
    : '';

  return `
    <div class="rb-shell rb-shell--srs">
      <div class="rb-content rb-content--srs">
        <div class="rb-subnav rb-srs-subnav">
          <button type="button" class="rb-back-btn" id="rb-to-lobby">&#8592; Kursus 12 Bahasa</button>
          <div class="rb-srs-modes" role="group" aria-label="Mode latihan Dek Hafalan">${modeButtons}</div>
          <span class="rb-srs-session-chip">Sesi ${sessionCount} · <strong>+${sessionXp} XP</strong></span>
        </div>

        <header class="rb-srs-header">
          <span class="rb-kicker">Spaced Repetition (SM-2) · 48 Negara Asia</span>
          <h1>Dek Hafalan Cerdas 48 Bahasa</h1>
          <p>Uji ingatan aktif lintas 48 sapaan Asia. Kartu yang sulit kembali lebih cepat; kartu yang lancar otomatis terjadwal ke hari berikutnya.</p>
        </header>

        <div class="rb-srs-filters" role="group" aria-label="Filter kawasan dek SRS">${filtersHtml}</div>

        <div class="rb-srs-studio">
          <div class="rb-srs-stage">
            ${lastFeedback ? `<div class="rb-feedback is-success rb-srs-toast" role="status">${escapeHtml(lastFeedback)}</div>` : ''}
            ${cardHtml}
            ${footerHtml}
          </div>
          ${renderSidebar({ stats, queue, safeIdx })}
        </div>
        ${renderAnalyticsRow({ regionMastery, forecastBuckets, regionFilter })}
      </div>
    </div>`;
}
