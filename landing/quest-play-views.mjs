import { ASIA_FACTS } from './asia-facts.mjs';
import {
  RANKED_TIMER_BONUS_XP,
  computeComboBonusXp,
  computeSpeedPace,
  formatComboMultiplier,
  getComboMultiplier,
} from './quest-challenge.mjs';
import {
  BOSS_STOP_IDX, QUEST_SVG, TOTAL_STOPS, XP_COUNTRY_BONUS, XP_FLAWLESS_BONUS, XP_PER_STOP,
  escapeHtml, padPos,
} from './quest-data.mjs';
import { buildCountryStops } from './quest-stop-builder.mjs';

function renderLivesStrip(play) {
  const max = play?.maxLives || 3;
  const lives = Math.max(0, Math.min(max, play?.lives ?? max));
  return `<div class="qt-boss-lives" aria-label="Sisa ${lives} dari ${max} hati">
    ${Array.from({ length: max }, (_, i) => `<span class="qt-heart ${i < lives ? 'is-full' : 'is-lost'}">${i < lives ? QUEST_SVG.heartFull : QUEST_SVG.heartEmpty}</span>`).join('')}
  </div>`;
}

function renderMistakesReview(play) {
  const log = Array.isArray(play?.mistakesLog) ? play.mistakesLog : [];
  if (!log.length) return '';
  return `<section class="qt-eval-mistakes" aria-label="Pembahasan kesalahan">
    <h3>Pembahasan &amp; Revisi (${log.length} salah)</h3>
    <ul>${log.map(m => `<li>
      <span class="qt-eval-kicker">${escapeHtml(m.kicker || 'Soal')}</span>
      ${m.prompt ? `<p class="qt-eval-prompt">${escapeHtml(m.prompt)}</p>` : ''}
      <span class="qt-eval-bad">Jawabanmu: ${escapeHtml(m.chosen)}</span>
      <span class="qt-eval-good">Tepatnya: ${escapeHtml(m.expected)}</span>
      ${m.explain ? `<small>${escapeHtml(m.explain)}</small>` : ''}
    </li>`).join('')}</ul>
  </section>`;
}

function renderChronometerPill(play) {
  const pace = computeSpeedPace(play?.elapsedSec || 0, { isBoss: play?.stopIdx === BOSS_STOP_IDX });
  const paused = Boolean(play?.noteOpen);
  const done = Boolean(play?.failed || play?.solved || play?.verified);
  const circ = 50.265;
  const dashOffset = (circ * (1 - pace.ringPct / 100)).toFixed(2);
  const titleText = `Timer ekspedisi · Kilat <= ${pace.kilatLimit}d (+10 XP), Sigap <= ${pace.sigapLimit}d (+5 XP). Otomatis jeda saat Catatan Nara terbuka.`;
  return `<span class="qt-chrono-pill${done ? ' is-done' : ''}" data-qt-chrono-pill data-pace="${pace.id}" data-paused="${paused ? 'true' : 'false'}" title="${titleText}" aria-label="Waktu berjalan ${pace.clock}, kecepatan ${pace.label}">
    <svg class="qt-chrono-dial" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <circle class="qt-chrono-track" cx="10" cy="10" r="8" fill="none" stroke-width="2.1"/>
      <circle class="qt-chrono-arc" data-qt-chrono-ring cx="10" cy="10" r="8" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${dashOffset}" transform="rotate(-90 10 10)"/>
    </svg>
    <strong class="qt-chrono-clock" data-qt-chrono-clock>${pace.clock}</strong>
    <span class="qt-chrono-pace" data-qt-chrono-pace>${paused ? 'Jeda' : pace.label}</span>
  </span>`;
}

function renderEvalSummary(play, stopIdx) {
  const baseXp = stopIdx === BOSS_STOP_IDX ? XP_COUNTRY_BONUS : XP_PER_STOP;
  const isFlawless = (play?.mistakes || 0) === 0;
  const comboBonus = computeComboBonusXp(baseXp, play?.bestCombo || 0);
  const timerBonus = play?.timedMode && !play?.failed ? RANKED_TIMER_BONUS_XP : 0;
  const pace = computeSpeedPace(play?.elapsedSec || 0, { isBoss: stopIdx === BOSS_STOP_IDX });
  const speedBonus = !play?.failed ? pace.bonusXp : 0;
  const totalAnswered = Math.max(1, play?.answeredCount || 1);
  const pct = Math.round(((play?.correctCount || 0) / totalAnswered) * 100);
  return `<div class="qt-eval-strip">
    <div><small>Akurasi</small><strong>${play?.correctCount || 0}/${totalAnswered} (${pct}%)</strong></div>
    <div><small>Waktu · ${pace.label}</small><strong>${pace.clock}</strong></div>
    <div><small>Kombo</small><strong>${play?.bestCombo || 0} (${formatComboMultiplier(play?.bestCombo || 0)})</strong></div>
    <div><small>Bonus</small><strong>+${(isFlawless ? XP_FLAWLESS_BONUS : 0) + comboBonus + timerBonus + speedBonus} XP</strong></div>
  </div>`;
}

function renderStopFailedCard({ play, country, stop, stageAnim }) {
  const body = `<div class="qt-boss-fail-box">
    <p class="qt-stage-eyebrow">Pos ${stop.num} · Hati Habis</p>
    <h2>Evaluasi Gagal · Ulangi Pos ${stop.num}</h2>
    <p>Ketiga hati pada pos <strong>${escapeHtml(stop.title)}</strong> sudah habis. Tinjau catatan salah di bawah lalu coba ulang untuk menjaga akurasi dan Tier Rank.</p>
    ${renderEvalSummary(play, stop.idx)}
    ${renderMistakesReview(play)}
  </div>`;
  const footer = `<div class="qt-stage-footer-row qt-fail-footer-row">
    <button type="button" class="qt-btn-secondary" data-qt-back-trail><span>Kembali ke Jalur</span></button>
    <button type="button" class="qt-btn-secondary" data-qt-ask-nara>${QUEST_SVG.book}<span>Tanya Nara</span></button>
    <button type="button" class="qt-btn-primary" data-qt-stop-retry>${QUEST_SVG.reset}<span>Ulangi Pos ${stop.num}</span></button>
  </div>`;
  return renderStageCard({
    photo: stop.photo, alt: country.name, stageAnim,
    tag: `${country.name} · Pos ${stop.num}`, caption: '0/3 hati tersisa · ulangi untuk lulus',
    body, footer,
  });
}

export function renderClaimFooter(stopIdx, country, play, customLabel = null) {
  const isBoss = stopIdx === BOSS_STOP_IDX;
  const isFlawless = (play?.mistakes || 0) === 0;
  const baseXp = isBoss ? XP_COUNTRY_BONUS : XP_PER_STOP;
  const comboBonus = computeComboBonusXp(baseXp, play?.bestCombo || 0);
  const timerBonus = play?.timedMode ? RANKED_TIMER_BONUS_XP : 0;
  const pace = computeSpeedPace(play?.elapsedSec || 0, { isBoss });
  const speedBonus = !play?.failed ? pace.bonusXp : 0;
  const label = customLabel || (isBoss
    ? `Cap Paspor ${country.name} (+${baseXp + (isFlawless ? XP_FLAWLESS_BONUS : 0) + comboBonus + timerBonus + speedBonus} XP)`
    : `Klaim & Lanjut Pos ${padPos(stopIdx + 2)}`);
  const chips = !isBoss
    ? [
        isFlawless ? `<span class="qt-flawless-chip" title="Tuntas tanpa kesalahan">${QUEST_SVG.star} Sempurna +${XP_FLAWLESS_BONUS} XP</span>` : '',
        speedBonus > 0 ? `<span class="qt-speed-bonus-chip" title="Bonus kecepatan ${pace.label}">${QUEST_SVG.timer} ${pace.label} ${pace.clock} +${speedBonus} XP</span>` : '',
        comboBonus > 0 ? `<span class="qt-combo-bonus-chip">Kombo ${formatComboMultiplier(play.bestCombo)} +${comboBonus} XP</span>` : '',
        timerBonus > 0 ? `<span class="qt-timer-bonus-chip">Ranked +${timerBonus} XP</span>` : '',
      ].filter(Boolean).join('')
    : '';
  return `<div class="qt-claim-stack">
    ${chips ? `<div class="qt-footer-chips">${chips}</div>` : ''}
    <div class="qt-stage-footer-row qt-footer-btns">
      ${!isBoss ? '<button type="button" class="qt-btn-secondary" data-qt-claim-stop="trail"><span>Simpan ke Jalur</span></button>' : ''}
      ${!isFlawless ? `<button type="button" class="qt-btn-secondary" data-qt-ask-nara>${QUEST_SVG.book}<span>Tanya Nara</span></button>` : ''}
      <button type="button" class="qt-btn-primary" data-qt-claim-stop="${isBoss ? 'trail' : 'next'}">
        <span>${escapeHtml(label)}</span>${QUEST_SVG.arrowR}
      </button>
    </div>
  </div>`;
}

export function getPlayProgress(play) {
  if (!play) return { pct: 0, label: '' };
  const stepPct = (cur, total, bias = 0.3) => (play.solved ? 100 : Math.round(((cur - bias) / total) * 100));
  if (play.kind === 'map') return { pct: play.solved ? 100 : 28, label: play.solved ? 'Tercapai' : 'Cari di Peta' };
  if (play.kind === 'greeting') {
    const total = play.extraPhrase ? 3 : 2;
    const cur = play.phase === 'listen' ? 1 : play.phase === 'assemble' ? 2 : 3;
    return { pct: stepPct(cur, total, 0.35), label: `Fase ${cur} / ${total}` };
  }
  if (play.kind === 'two-step-action') return { pct: stepPct(play.stepIdx + 1, play.scene.steps.length), label: `Langkah ${play.stepIdx + 1} / ${play.scene.steps.length}` };
  if (play.kind === 'etiquette-judge') return { pct: stepPct(play.cardIdx + 1, play.cards.length), label: `Situasi ${play.cardIdx + 1} / ${play.cards.length}` };
  if (play.kind === 'geography') return { pct: stepPct(play.beatIdx + 1, play.beats.length), label: `Ronde ${play.beatIdx + 1} / ${play.beats.length}` };
  if (play.kind === 'boss-passport') {
    const total = play.questions.length + (play.bowChallenge ? 2 : 1);
    const cur = play.verified ? total : play.inBowPhase ? play.questions.length + 1 : play.qIdx + 1;
    return { pct: stepPct(cur, total), label: play.verified ? 'Cap Paspor' : play.inBowPhase ? 'Ujian Ojigi' : `Soal ${cur} / ${play.questions.length}` };
  }
  return { pct: play.solved ? 100 : 50, label: play.solved ? 'Selesai' : 'Praktik' };
}

function renderStageCard({ photo, alt, photoAnim = '', stageAnim = '', stepAnim = '', tag, caption, header = '', body, footer }) {
  return `<div class="qt-stage-card${stageAnim}">
    <div class="qt-stage-photo">
      <img ${photoAnim ? `class="${photoAnim}"` : ''} src="${escapeHtml(photo)}" alt="${escapeHtml(alt)}" width="440" height="524" decoding="async" />
      <div class="qt-stage-scrim"></div>
      <div class="qt-stage-photo-meta"><span class="qt-stage-tag">${escapeHtml(tag)}</span><p class="qt-stage-caption">${escapeHtml(caption)}</p></div>
    </div>
    <div class="qt-stage-body">
      ${header}
      <div class="qt-step-content${stepAnim}">${body}</div>
      <div class="qt-stage-footer">${footer}</div>
    </div>
  </div>`;
}

function renderMapPlay({ play, country, fact, stageAnim }) {
  const radarClass = play.solved ? 'is-good' : play.lastWrong ? 'is-warn' : '';
  const needleDeg = play.solved ? 0 : (play.lastWrong?.bearing?.angle ?? 0);
  const kmDisplay = play.solved ? '0' : play.lastWrong ? play.lastWrong.km.toLocaleString('id-ID') : '-';
  const radarCopy = play.solved
    ? `<strong>Mendarat di ${escapeHtml(country.name)}!</strong> Ibu kota ${escapeHtml(fact.capital)}, kawasan ${escapeHtml(country.region)}.`
    : play.lastWrong
      ? `<strong>${escapeHtml(play.lastWrong.name)}</strong> belum tepat. Arahkan ke <strong>${escapeHtml(play.lastWrong.bearing.label)}</strong>.`
      : `Petunjuk: ibu kota <strong>${escapeHtml(fact.capital)}</strong> · kawasan <strong>${escapeHtml(country.region)}</strong>. Ketuk langsung lokasi ${escapeHtml(country.name)} di peta.`;
  return `<div class="qt-stage-map${stageAnim}">
    <div class="qt-stage-head-row">
      <div><p class="qt-stage-eyebrow">Pos 01 · Kompas Peta Asia</p><h2>Temukan ${escapeHtml(country.name)}</h2></div>
      <div class="qt-stage-tools">
        <button type="button" class="qt-chip-btn" data-qt-map-zoom>Fokus ${escapeHtml(country.region)}</button>
        <button type="button" class="qt-chip-btn is-amber" data-qt-map-reveal ${play.attempts >= 2 && !play.solved ? '' : 'hidden'}>Tunjukkan Lokasi</button>
      </div>
    </div>
    <div class="qt-radar-hud ${radarClass}" data-qt-map-feedback>
      <div class="qt-radar-dial-wrap">
        <span class="qt-compass-dial" aria-hidden="true">
          <span class="qt-compass-needle-dial" data-qt-map-needle style="transform:rotate(${needleDeg}deg)">${play.solved ? QUEST_SVG.check : QUEST_SVG.compass}</span>
        </span>
        <div class="qt-radar-copy" data-qt-map-copy>${radarCopy}</div>
      </div>
      <div class="qt-odometer-box" aria-label="Jarak ke target dalam kilometer"><strong data-qt-map-odo>${kmDisplay}</strong><small>km</small></div>
    </div>
    <div class="qt-map-canvas-wrap">
      <canvas class="qt-map-canvas" id="qt-play-map-canvas" aria-label="Peta Asia 2D interaktif"></canvas>
      <div class="qt-map-zoom-pad" aria-label="Kontrol zoom peta">
        <button type="button" class="qt-zoom-btn" data-qt-map-in aria-label="Perbesar peta" title="Perbesar">${QUEST_SVG.plus}</button>
        <button type="button" class="qt-zoom-btn" data-qt-map-out aria-label="Perkecil peta" title="Perkecil">${QUEST_SVG.minus}</button>
        <button type="button" class="qt-zoom-btn" data-qt-map-reset aria-label="Reset peta" title="Reset posisi">${QUEST_SVG.reset}</button>
      </div>
    </div>
    <div class="qt-stage-footer" data-qt-map-footer ${play.solved ? '' : 'hidden'}>${renderClaimFooter(0, country, play)}</div>
  </div>`;
}

function renderGreetingAssemble(play, fact) {
  const slots = Array.isArray(play.slots) ? play.slots : play.targetTiles.map(() => null);
  const filledCount = slots.filter(Boolean).length;
  const locked = play.assembleSolved || play.solved;
  const preview = slots.map(id => (id ? play.tileDeck.find(t => t.id === id)?.text || '' : '___')).join(' · ');
  return `<div class="qt-slot-head">
      <p class="qt-stage-prompt">Susun <strong>${play.targetTiles.length} keping</strong> untuk "${escapeHtml(fact.meaning)}" (salah susun penuh = -1 Hati):</p>
      <div class="qt-slot-tools">
        ${!locked ? '<button type="button" class="qt-mini-tool" data-qt-tile-hint>Petunjuk</button>' : ''}
        ${filledCount > 0 && !locked ? '<button type="button" class="qt-mini-tool" data-qt-tile-clear>Kosongkan</button>' : ''}
      </div>
    </div>
    <div class="qt-slot-board ${play.assembleWrong ? 'is-shake' : ''} ${locked ? 'is-good' : ''}" data-qt-slot-board aria-label="Papan slot susun sapaan">
      <div class="qt-slot-row">${slots.map((tileId, idx) => {
        const tile = tileId ? play.tileDeck.find(t => t.id === tileId) : null;
        const isMatch = Boolean(tile && play.assembleWrong && tile.text.toLowerCase() === play.targetTiles[idx].toLowerCase());
        const isWrong = Boolean(tile && play.assembleWrong && !isMatch);
        return `<div class="qt-slot ${tile ? 'is-filled' : 'is-empty'} ${locked ? 'is-locked-good' : ''} ${isMatch ? 'is-slot-match' : ''} ${isWrong ? 'is-slot-wrong' : ''}" data-qt-drop-slot="${idx}" style="--slot-idx:${idx}">
          <span class="qt-slot-num" aria-hidden="true">${idx + 1}</span>
          ${tile ? `<button type="button" class="qt-tile is-placed" data-qt-drag-tile="${tile.id}" data-qt-from-slot="${idx}" ${locked ? 'disabled' : ''} aria-label="Keping ${escapeHtml(tile.text)} di slot ${idx + 1}">
            <span class="qt-tile-grip" aria-hidden="true"><i></i><i></i><i></i></span><span class="qt-tile-label">${escapeHtml(tile.text)}</span>
          </button>` : `<span class="qt-slot-empty-hint" aria-hidden="true">Slot ${idx + 1}</span>`}
        </div>`;
      }).join('')}</div>
      <div class="qt-slot-preview"><span>Susunan: <strong>${escapeHtml(preview)}</strong></span><small>${filledCount}/${play.targetTiles.length} slot</small></div>
    </div>
    <div class="qt-bank-wrap" data-qt-bank-drop>
      <div class="qt-bank-head"><span>Keping tersedia</span><small>1 keping pengecoh tidak dipakai · seret atau ketuk</small></div>
      <div class="qt-tile-bank">${play.tileDeck.map(t => {
        const used = slots.includes(t.id);
        return `<button type="button" class="qt-tile is-bank ${used ? 'is-used' : ''}" data-qt-drag-tile="${t.id}" data-qt-from-bank="1" data-qt-tile-pick="${t.id}" ${used || locked ? 'disabled' : ''}>
          <span class="qt-tile-label">${escapeHtml(t.text)}</span>
        </button>`;
      }).join('')}</div>
    </div>
    ${play.assembleWrong ? '<p class="qt-feedback is-warn"><span>Urutan belum tepat (-1 Hati). Geser keping antar-slot untuk memperbaiki!</span></p>' : ''}
    ${locked ? `<p class="qt-feedback is-good"><span><strong>Lancar!</strong> Susunan "${escapeHtml(play.targetTiles.join(' '))}" sudah tepat.</span></p>` : ''}`;
}

function renderLockedOptions(options, { picked, done, attr }) {
  return `<div class="qt-options-list">${options.map((opt, i) => {
    const isPicked = picked === i;
    const isRight = Boolean(opt.correct || opt.best);
    let cls = '';
    if (done) {
      if (isRight) cls = 'is-good';
      else if (isPicked) cls = 'is-warn';
    }
    return `<button type="button" class="qt-opt-btn ${cls}" ${attr}="${i}" ${done ? 'disabled' : ''}>
      <span>${escapeHtml(opt.label)}</span>
      ${done && (isPicked || isRight) ? `<span class="qt-opt-mark">${isRight ? QUEST_SVG.check : QUEST_SVG.close}</span>` : ''}
    </button>`;
  }).join('')}</div>`;
}

function renderGreetingPlay({ play, country, fact, stop, stageAnim, stepAnim, photoAnim }) {
  const isPhase3 = play.phase === 'phrase2' && play.extraPhrase;
  const activeScript = isPhase3 ? play.extraPhrase.script : fact.script;
  const activeRead = isPhase3 ? play.extraPhrase.reading : (play.phase === 'listen' ? fact.reading : 'Seret atau ketuk keping untuk mengisi slot');
  const listenRight = play.options.find(o => o.correct);
  const p2Right = play.extraPhrase?.options?.find(o => o.correct);
  const header = `<div class="qt-phase-pills">
    <span class="qt-phase-pill ${play.phase === 'listen' ? 'is-now' : 'is-done'}">1. Dengar</span>
    <span class="qt-phase-pill ${play.phase === 'assemble' ? 'is-now' : (play.assembleSolved || play.solved) ? 'is-done' : ''}">2. Susun</span>
    <span class="qt-phase-pill ${play.phase === 'phrase2' ? 'is-now' : play.solved ? 'is-done' : ''}">3. Frasa Harian</span>
  </div>`;
  const audioHero = `<div class="qt-audio-hero ${play.speaking ? 'is-speaking' : ''}">
    <div class="qt-script-block"><strong class="qt-script-main">${escapeHtml(activeScript)}</strong><span class="qt-script-read">${escapeHtml(activeRead)}</span></div>
    <div class="qt-audio-right">
      <div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
      <div class="qt-audio-btns">
        <button type="button" class="qt-audio-btn is-primary" data-qt-speak-rate="1">${QUEST_SVG.play}<span>1.0x</span></button>
        <button type="button" class="qt-audio-btn" data-qt-speak-rate="0.75"><span>0.75x</span></button>
      </div>
    </div>
  </div>${play.voiceFallbackNote ? `<p class="qt-voice-note">${escapeHtml(play.voiceFallbackNote)}</p>` : ''}`;

  const phaseBody = play.phase === 'listen'
    ? `<p class="qt-stage-prompt">Dengarkan sapaan bahasa ${escapeHtml(fact.language)} di atas, lalu pilih artinya (terkunci 1x jawab):</p>
       ${renderLockedOptions(play.options, { picked: play.picked, done: play.listenSolved, attr: 'data-qt-greeting-opt' })}
       ${play.listenSolved ? `<p class="qt-feedback ${play.options[play.picked]?.correct ? 'is-good' : 'is-warn'}"><span>${play.options[play.picked]?.correct ? `<strong>Tepat!</strong> "${escapeHtml(fact.reading)}" berarti "${escapeHtml(fact.meaning)}".` : `<strong>Jawaban terkunci (-1 Hati).</strong> Arti tepat: "${escapeHtml(listenRight?.label || fact.meaning)}".`}</span></p>` : ''}`
    : play.phase === 'assemble'
      ? renderGreetingAssemble(play, fact)
      : `<p class="qt-stage-prompt">${escapeHtml(play.extraPhrase.promptOverride || `Frasa kedua dari ${country.name}: apa arti "${play.extraPhrase.reading}"?`)}</p>
         ${renderLockedOptions(play.extraPhrase.options, { picked: play.phrase2Picked, done: play.solved, attr: 'data-qt-phrase2-opt' })}
         ${play.solved ? `<p class="qt-feedback ${play.extraPhrase.options[play.phrase2Picked]?.correct ? 'is-good' : 'is-warn'}"><span>${play.extraPhrase.options[play.phrase2Picked]?.correct ? `<strong>Mantap!</strong> ${escapeHtml(play.extraPhrase.context || '')}` : `<strong>Jawaban terkunci (-1 Hati).</strong> Tepatnya: "${escapeHtml(p2Right?.label || '')}".`}</span></p>` : ''}
         ${play.solved ? renderEvalSummary(play, 1) + renderMistakesReview(play) : ''}`;

  const footer = play.phase === 'listen' && play.listenSolved
    ? `<button type="button" class="qt-btn-primary" data-qt-greeting-phase2><span>Lanjut Susun Sapaan</span>${QUEST_SVG.arrowR}</button>`
    : play.phase === 'assemble' && play.assembleSolved && play.extraPhrase
      ? `<button type="button" class="qt-btn-primary" data-qt-greeting-phase3><span>Lanjut Frasa Harian</span>${QUEST_SVG.arrowR}</button>`
      : play.solved ? renderClaimFooter(1, country, play) : '<span class="qt-footer-hint">Jawaban terkunci pada klik pertama</span>';

  return renderStageCard({
    photo: stop.photo, alt: stop.photoCaption || country.name, photoAnim, stageAnim, stepAnim,
    tag: country.name,
    caption: stop.photoCaption ? `${stop.photoCaption} · Bahasa ${fact.language}` : `Bahasa ${fact.language} · 3 fase audio & susun`,
    header, body: `${audioHero}${phaseBody}`, footer,
  });
}

function renderChopsticksPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const body = `<p class="qt-stage-eyebrow">Pos 03 · Praktik Etika Meja (Jepang)</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-hotspot-stage">
      <div class="qt-tabletop" aria-hidden="true"><div class="qt-bowl"><span>Ramen</span></div><div class="qt-hashioki"><span>Hashioki</span></div><div class="qt-sticks is-pose-${play.picked || 'idle'}"><i></i><i></i></div></div>
      <div class="qt-hotspot-scene" role="group" aria-label="Zona letak sumpit di meja ramen">
        ${s.zones.map((z, idx) => `<button type="button" class="qt-hotspot-zone ${play.solved ? (z.best ? 'is-good' : (play.picked === z.id ? 'is-warn' : '')) : ''}" data-qt-chopstick="${z.id}" ${play.solved ? 'disabled' : ''}>
          <span class="qt-hotspot-badge">${idx + 1}</span><strong>${escapeHtml(z.label)}</strong><small>${escapeHtml(z.sub)}</small>
        </button>`).join('')}
      </div>
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.roundCorrect ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
    ${play.solved ? renderEvalSummary(play, 2) + renderMistakesReview(play) : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Praktik etika meja makan Jepang',
    body, footer: play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Pilih posisi sumpit (terkunci 1x jawab)</span>',
  });
}

function renderCupShakePlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const body = `<p class="qt-stage-eyebrow">Pos 03 · Praktik Jamuan Qahwa</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-interactive-box">
      <div class="qt-cup-visual ${play.shakes > 0 ? 'is-shaking' : ''}" aria-hidden="true"><div class="qt-cup-body"></div><span>${play.shakes} / 3</span></div>
      <div class="qt-cup-actions">
        <button type="button" class="qt-btn-primary" data-qt-cup="shake" ${play.solved ? 'disabled' : ''}>Goyangkan Cangkir (${play.shakes}/3)</button>
        <button type="button" class="qt-btn-secondary" data-qt-cup="flip" ${play.solved ? 'disabled' : ''}>Balikkan Cangkir</button>
        <button type="button" class="qt-btn-secondary" data-qt-cup="left" ${play.solved ? 'disabled' : ''}>Serahkan Tangan Kiri</button>
      </div>
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
    ${play.solved ? renderEvalSummary(play, 2) + renderMistakesReview(play) : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Tradisi jamuan kopi Qahwa',
    body, footer: play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Salah isyarat mengurangi 1 hati</span>',
  });
}

function renderWaiHeightPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const body = `<p class="qt-stage-eyebrow">Pos 03 · Praktik Salam Wai</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-hotspot-stage"><div class="qt-hotspot-scene" role="group" aria-label="Zona tinggi telapak tangan salam Wai">
      ${s.levels.map((lv, idx) => `<button type="button" class="qt-hotspot-zone ${play.solved ? (lv.best ? 'is-good' : (play.picked === lv.id ? 'is-warn' : '')) : ''}" data-qt-wai="${lv.id}" ${play.solved ? 'disabled' : ''}>
        <span class="qt-hotspot-badge">${idx + 1}</span><strong>${escapeHtml(lv.label)}</strong>
      </button>`).join('')}
    </div></div>
    ${play.feedback ? `<p class="qt-feedback ${play.roundCorrect ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
    ${play.solved ? renderEvalSummary(play, 2) + renderMistakesReview(play) : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Tata krama salam Wai di Thailand',
    body, footer: play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Pilih tinggi telapak tangan (terkunci 1x jawab)</span>',
  });
}

function renderTwoStepPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const cur = s.steps[play.stepIdx];
  const locked = play.stepPassed || play.solved;
  const body = `<p class="qt-stage-eyebrow">Pos 03 · ${escapeHtml(cur.badge)}</p><h2>${escapeHtml(cur.prompt)}</h2>
    <div class="qt-options-list">${cur.actions.map(act => `<button type="button" class="qt-opt-btn ${locked ? (act.best ? 'is-good' : (play.picked === act.id ? 'is-warn' : '')) : ''}" data-qt-twostep="${act.id}" ${locked ? 'disabled' : ''}><span>${escapeHtml(act.label)}</span></button>`).join('')}</div>
    ${play.feedback ? `<p class="qt-feedback ${play.roundCorrect ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
    ${play.solved ? renderEvalSummary(play, 2) + renderMistakesReview(play) : ''}`;
  const footer = play.stepPassed && !play.solved
    ? `<button type="button" class="qt-btn-primary" data-qt-twostep-next><span>Lanjut Langkah ${play.stepIdx + 2} / ${s.steps.length}</span>${QUEST_SVG.arrowR}</button>`
    : play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Pilihan terkunci pada klik pertama</span>';
  return renderStageCard({ photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: `Langkah ${play.stepIdx + 1} dari ${s.steps.length}`, body, footer });
}

function renderEtiquetteJudgePlay({ play, country, stageAnim, stepAnim, photoAnim }) {
  const cur = play.cards[play.cardIdx];
  const locked = play.cardPassed || play.solved;
  const body = `<p class="qt-stage-eyebrow">Pos 03 · ${escapeHtml(cur.kicker || 'Uji Etika')} (${play.cardIdx + 1} / ${play.cards.length})</p>
    <div class="qt-swipe-deck">
      <div class="qt-swipe-card ${play.verdict === 'right' ? 'is-good' : play.verdict === 'wrong' ? 'is-warn' : ''}" data-qt-etiquette-swipe tabindex="0" aria-label="Kartu etika: geser kiri untuk Pantang, geser kanan untuk Santun">
        <div class="qt-swipe-stamp-cue"><span class="qt-swipe-cue-left">← Geser kiri: Pantang</span><span class="qt-swipe-cue-right">Geser kanan: Santun →</span></div>
        <p>${escapeHtml(cur.statement)}</p>
      </div>
      <div class="qt-judge-btns">
        <button type="button" class="qt-judge-btn is-avoid" data-qt-judge="avoid" ${locked ? 'disabled' : ''}>${QUEST_SVG.close}<span>Pantang (Hindari)</span></button>
        <button type="button" class="qt-judge-btn is-do" data-qt-judge="do" ${locked ? 'disabled' : ''}>${QUEST_SVG.check}<span>Santun (Lakukan)</span></button>
      </div>
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.roundCorrect ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
    ${play.solved ? renderEvalSummary(play, 2) + renderMistakesReview(play) : ''}`;
  const footer = play.cardPassed && !play.solved
    ? `<button type="button" class="qt-btn-primary" data-qt-judge-next><span>Situasi Berikutnya (${play.cardIdx + 2}/${play.cards.length})</span>${QUEST_SVG.arrowR}</button>`
    : play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Nilai sikap ini (salah = -1 Hati)</span>';
  return renderStageCard({
    photo: play.photo, alt: play.photoCaption || country.name, photoAnim, stageAnim, stepAnim,
    tag: play.host,
    caption: play.photoCaption ? `${play.photoCaption} · Kartu ${play.cardIdx + 1}/${play.cards.length}` : `Uji Etika & Budaya · Kartu ${play.cardIdx + 1} dari ${play.cards.length}`,
    body, footer,
  });
}

function renderGeographyPlay({ play, country, fact, stop, stageAnim, stepAnim, photoAnim }) {
  const beat = play.beats[play.beatIdx];
  const locked = play.beatPassed || play.solved;
  const hideCountry = Boolean(beat.hideCountrySpoiler && !locked);
  const hideCaption = Boolean(beat.hidePhotoSpoiler && !locked);
  const samePhotoAsStop = !beat.photo || beat.photo === stop.photo;
  const realCaption = beat.photoCaption || (samePhotoAsStop ? stop.photoCaption : '') || '';
  const hostInitial = hideCountry ? QUEST_SVG.compass : escapeHtml((fact?.capital || country.name).charAt(0).toUpperCase());
  const hostTitle = hideCountry ? 'Tantangan Visual Ekspedisi' : `Tuan Rumah · ${escapeHtml(fact?.capital || country.name)}`;
  const hostSub = locked
    ? (play.roundCorrect ? 'Tepat! Kombo bertambah.' : 'Terkunci · Lanjut ke ronde berikutnya.')
    : `Ronde ${play.beatIdx + 1} dari ${play.beats.length} · ${escapeHtml(beat.kicker)}`;
  const body = `<div class="qt-host-banner">
      <span class="qt-host-avatar" aria-hidden="true">${hostInitial}</span>
      <div><strong>${hostTitle}</strong><small>${hostSub}</small></div>
    </div>
    <h2>${escapeHtml(beat.title)}</h2>
    ${renderLockedOptions(beat.options, { picked: play.picked, done: locked, attr: 'data-qt-geo-opt' })}
    ${play.feedback ? `<p class="qt-feedback ${play.roundCorrect ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
    ${play.solved ? renderEvalSummary(play, play.stopIdx) + renderMistakesReview(play) : ''}`;
  const footer = play.beatPassed && !play.solved
    ? `<button type="button" class="qt-btn-primary" data-qt-geo-next><span>Lanjut Ronde ${play.beatIdx + 2} / ${play.beats.length}</span>${QUEST_SVG.arrowR}</button>`
    : play.solved ? renderClaimFooter(play.stopIdx, country, play) : '<span class="qt-footer-hint">Pilih satu jawaban (terkunci pada klik pertama)</span>';
  const photoTag = hideCountry ? 'Tebak Negara Asia' : `${country.name} · ${country.region}`;
  const photoCap = hideCaption
    ? (hideCountry ? 'Cocokkan foto panorama dengan negaranya' : 'Cocokkan foto asli ini dengan lokasinya')
    : (realCaption || `Ronde ${play.beatIdx + 1} dari ${play.beats.length} · ${beat.kicker}`);
  return renderStageCard({
    photo: beat.photo || stop.photo, alt: hideCountry ? 'Foto panorama negara Asia' : (realCaption || country.name), photoAnim, stageAnim, stepAnim,
    tag: photoTag, caption: photoCap, body, footer,
  });
}

function renderBowSection(scene, angle, feedback, disabled) {
  const bowLabel = angle < 22 ? 'Eshaku (santai)' : angle <= 37 ? 'Keirei (hormat formal)' : 'Saikeirei (sangat dalam)';
  return `<div class="qt-bow-box">
    <div class="qt-bow-figure" aria-hidden="true">
      <svg viewBox="0 0 120 110" width="96" height="88" fill="none">
        <line x1="16" y1="96" x2="104" y2="96" stroke="currentColor" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>
        <line x1="56" y1="96" x2="56" y2="62" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
        <g transform="rotate(${angle} 56 62)"><line x1="56" y1="62" x2="56" y2="30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><circle cx="56" cy="18" r="9.5" fill="currentColor"/></g>
      </svg>
      <div class="qt-bow-readout"><strong id="qt-bow-deg">${angle}°</strong><small>${bowLabel}</small></div>
    </div>
    <input type="range" min="0" max="48" value="${angle}" class="qt-bow-slider" data-qt-bow-slider aria-label="Sudut membungkuk Ojigi dalam derajat" ${disabled ? 'disabled' : ''} />
    ${!disabled ? `<button type="button" class="qt-btn-primary" data-qt-bow-submit>Lakukan Bungkukan (${angle}°)</button>` : ''}
  </div>${feedback ? `<p class="qt-feedback is-good">${escapeHtml(feedback)}</p>` : ''}`;
}

function renderBossPassportPlay({ play, country, stageAnim, stepAnim }) {
  const curQ = play.questions[play.qIdx];
  const baseXp = XP_COUNTRY_BONUS;
  const comboBonus = computeComboBonusXp(baseXp, play.bestCombo || 0);
  const timerBonus = play.timedMode ? RANKED_TIMER_BONUS_XP : 0;
  const pace = computeSpeedPace(play.elapsedSec || 0, { isBoss: true });
  const totalBossXp = baseXp + (play.mistakes === 0 ? XP_FLAWLESS_BONUS : 0) + comboBonus + timerBonus + pace.bonusXp;
  const roundPhoto = (!play.verified && !play.inBowPhase && curQ?.photo) ? curQ.photo : play.photo;
  const hideRoundCaption = Boolean(!play.verified && !play.inBowPhase && curQ?.hidePhotoSpoiler && !play.qPassed);
  const roundCaption = (!play.verified && !play.inBowPhase && curQ?.photoCaption) ? curQ.photoCaption : play.photoCaption;

  const inner = play.inBowPhase && play.bowChallenge && !play.bowDone
    ? `<h2>${escapeHtml(play.bowChallenge.prompt)}</h2>${renderBowSection(play.bowChallenge, play.bowAngle, play.bowFeedback, false)}`
    : !play.verified
      ? `<h2>${escapeHtml(curQ.prompt)}</h2>
        ${curQ.hasAudio ? `<div class="qt-audio-hero is-compact ${play.speaking ? 'is-speaking' : ''}">
          <div class="qt-script-block"><strong class="qt-script-main">${escapeHtml(curQ.audioScript)}</strong><span class="qt-script-read">Uji dengar tanpa panduan latin</span></div>
          <div class="qt-audio-right"><div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          <button type="button" class="qt-audio-btn is-primary" data-qt-boss-audio>${QUEST_SVG.play}<span>Dengar</span></button></div></div>` : ''}
        ${renderLockedOptions(curQ.options, { picked: play.picked, done: play.qPassed, attr: 'data-qt-boss-opt' })}
        ${play.feedback ? `<p class="qt-feedback ${play.roundCorrect ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}`
      : `<div class="qt-stamp-pad">
          <p class="qt-feedback is-good"><span>${escapeHtml(play.feedback)}</span></p>
          ${renderEvalSummary(play, BOSS_STOP_IDX)}
          ${renderMistakesReview(play)}
          <div class="qt-stamp-hold-wrap">
            <button type="button" class="qt-stamp-hold-btn ${play.stamped ? 'is-stamped' : ''}" data-qt-press-stamp ${play.stamped ? 'disabled' : ''}>
              <span class="qt-stamp-hold-bar" aria-hidden="true"></span><span class="qt-stamp-press-ring">${QUEST_SVG.stamp}</span>
              <strong>${play.stamped ? `PASPOR ${escapeHtml(country.name.toUpperCase())} TERCAP!` : `TEKAN & TAHAN STEMPEL ${escapeHtml(country.name.toUpperCase())}`}</strong>
              <small>${play.stamped ? `+${totalBossXp} XP diraih dan disinkronkan` : `Tekan-tahan atau ketuk stempel (+${totalBossXp} XP)`}</small>
            </button>${play.stamped ? `<span class="qt-stamp-ink-mark">SAH · ${escapeHtml(country.id)}</span>` : ''}
          </div>
        </div>`;

  const body = `<div class="qt-boss-head-row"><p class="qt-stage-eyebrow">Pos ${padPos(TOTAL_STOPS)} · ${play.verified ? 'Pengesahan Cap Paspor' : play.inBowPhase ? 'Ujian Akhir · Ojigi' : escapeHtml(curQ.kicker)}</p>${renderLivesStrip(play)}</div>${inner}`;
  const nextLabel = play.qIdx + 1 < play.questions.length
    ? `Lanjut Ronde ${play.qIdx + 2} / ${play.questions.length}`
    : (play.bowChallenge && !play.bowDone ? 'Lanjut Ujian Ojigi' : 'Buka Meja Stempel');
  const footer = !play.verified && !play.inBowPhase && play.qPassed
    ? `<button type="button" class="qt-btn-primary" data-qt-boss-next><span>${nextLabel}</span>${QUEST_SVG.arrowR}</button>`
    : `<span class="qt-footer-hint">${play.verified ? 'Tekan stempel kayu untuk mengesahkan negara ini' : play.inBowPhase ? 'Atur sudut Keirei sekitar 30°' : 'Jawaban terkunci pada klik pertama'}</span>`;
  return renderStageCard({
    photo: roundPhoto, alt: hideRoundCaption ? `Dokumentasi ujian ${country.name}` : (roundCaption || country.name), stageAnim, stepAnim, tag: play.host,
    caption: play.verified
      ? `Siap dicap resmi (+${totalBossXp} XP)`
      : hideRoundCaption
        ? `Cocokkan dokumentasi autentik ${country.name} · ${play.lives}/${play.maxLives} hati`
        : (roundCaption ? `${roundCaption} · ${play.lives}/${play.maxLives} hati` : `Ujian ${play.questions.length}${play.bowChallenge ? '+1' : ''} ronde · ${play.lives}/${play.maxLives} hati tersisa`),
    body, footer,
  });
}

const PLAY_RENDERERS = {
  map: renderMapPlay, greeting: renderGreetingPlay, chopsticks: renderChopsticksPlay,
  'cup-shake': renderCupShakePlay, 'wai-height': renderWaiHeightPlay, 'two-step-action': renderTwoStepPlay,
  'etiquette-judge': renderEtiquetteJudgePlay, geography: renderGeographyPlay,
  'boss-passport': renderBossPassportPlay,
};

function renderPocketNoteSheet(country, note) {
  return `<div class="qt-note-backdrop" data-qt-close-note>
    <div class="qt-note-sheet" role="dialog" aria-modal="true" aria-label="Catatan saku Nara untuk ${escapeHtml(country.name)}">
      <header class="qt-note-head">
        <div class="qt-note-title-wrap"><img src="/landing/media/nara-map.webp" alt="" width="34" height="34" /><div><span class="qt-note-kicker">Catatan Saku Nara</span><h3>${escapeHtml(country.name)} · ${escapeHtml(note.capital)}</h3></div></div>
        <button type="button" class="qt-icon-btn" data-qt-close-note aria-label="Tutup catatan Nara">${QUEST_SVG.close}</button>
      </header>
      <div class="qt-note-grid">
        <div class="qt-note-row qt-note-greeting">
          <div><small>Sapaan (${escapeHtml(note.language)})</small><strong>${escapeHtml(note.script)} · ${escapeHtml(note.reading)}</strong><span>Artinya: "${escapeHtml(note.meaning)}"</span></div>
          <button type="button" class="qt-audio-btn is-primary" data-qt-note-audio>${QUEST_SVG.play}<span>Dengar</span></button>
        </div>
        <div class="qt-note-row"><small>Etika Tamu</small><p>${escapeHtml(note.etiquette)}</p></div>
        ${note.currency || note.heritage ? `<div class="qt-note-facts">${note.currency ? `<div><small>Mata Uang</small><strong>${escapeHtml(note.currency)}</strong></div>` : ''}${note.heritage ? `<div><small>Sorotan Budaya</small><strong>${escapeHtml(note.heritage)}</strong></div>` : ''}</div>` : ''}
        <div class="qt-note-row"><small>Ringkasan Wilayah (${escapeHtml(note.region)})</small><p>${escapeHtml(note.summary)}</p></div>
      </div>
    </div>
  </div>`;
}

export function renderPlayView({ state, country, caches }) {
  const play = state.activePlay;
  const fact = ASIA_FACTS[country.id];
  const stop = buildCountryStops(country, caches)[play.stopIdx];
  const stageAnim = state.animKind === 'stage' ? ' qt-anim-stage' : '';
  const stepAnim = state.animKind === 'step' ? ' qt-anim-step' : '';
  const photoAnim = state.animKind === 'step' ? ' qt-anim-photo' : '';
  const prog = getPlayProgress(play);
  const bodyHtml = play.failed
    ? renderStopFailedCard({ play, country, stop, stageAnim })
    : (PLAY_RENDERERS[play.kind]?.({ play, country, fact, stop, stageAnim, stepAnim, photoAnim }) || '');
  const canShowNote = play.stopIdx < BOSS_STOP_IDX && Boolean(play.pocketNote) && !play.failed;
  const mult = getComboMultiplier(play.combo || 0);
  const hideBackCountry = play.kind === 'geography'
    && Boolean(play.beats?.[play.beatIdx]?.hideCountrySpoiler && !(play.beatPassed || play.solved));

  return `<div class="qt-play-shell">
    <div class="qt-play-topbar">
      <button type="button" class="qt-back-btn" data-qt-back-trail>${QUEST_SVG.back}<span>${hideBackCountry ? 'Kembali ke Jalur' : `Kembali ke Jalur ${escapeHtml(country.name)}`}</span></button>
      <div class="qt-play-progress" aria-label="Progres soal saat ini">
        <span class="qt-play-progress-label">${escapeHtml(prog.label)}</span>
        <div class="qt-progress-track" aria-hidden="true"><i class="qt-progress-fill" style="width:${prog.pct}%"></i></div>
      </div>
      <div class="qt-play-right-tools">
        ${renderChronometerPill(play)}
        ${play.stopIdx > 0 ? `<span class="qt-lives-pill" aria-label="Hati tersisa">${renderLivesStrip(play)}</span>` : ''}
        ${play.timedMode && play.stopIdx > 0 && !play.failed && !play.solved && !play.verified ? `<span class="qt-timer-pill${(play.timeLeftSec ?? 20) <= 5 ? ' is-low' : ''}" data-qt-timer-chip>${QUEST_SVG.timer}<span>${play.timeLeftSec ?? 20}d</span></span>` : ''}
        ${mult > 1 ? `<span class="qt-combo-pill" aria-live="polite">Kombo ${play.combo} (${formatComboMultiplier(play.combo)})</span>` : ''}
        ${canShowNote ? `<button type="button" class="qt-note-btn ${play.noteOpen ? 'is-open' : ''}" data-qt-toggle-note aria-expanded="${play.noteOpen ? 'true' : 'false'}">${QUEST_SVG.book}<span>Catatan Nara</span></button>` : ''}
        <span class="qt-play-step-pill">Pos ${stop.num} / ${padPos(TOTAL_STOPS)}</span>
      </div>
    </div>
    ${bodyHtml}
    ${canShowNote && play.noteOpen ? renderPocketNoteSheet(country, play.pocketNote) : ''}
  </div>`;
}
