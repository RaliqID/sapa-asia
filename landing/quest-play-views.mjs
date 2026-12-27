import { ASIA_FACTS } from './asia-facts.mjs';
import {
  BOSS_STOP_IDX, QUEST_SVG, TOTAL_STOPS, XP_COUNTRY_BONUS, XP_FLAWLESS_BONUS,
  escapeHtml, padPos,
} from './quest-data.mjs';
import { buildCountryStops } from './quest-stop-builder.mjs';

export function renderClaimFooter(stopIdx, country, play, customLabel = null) {
  const isBoss = stopIdx === BOSS_STOP_IDX;
  const isFlawless = (play?.mistakes || 0) === 0;
  const label = customLabel || (isBoss
    ? `Cap Paspor ${country.name} (+${XP_COUNTRY_BONUS + (isFlawless ? XP_FLAWLESS_BONUS : 0)} XP)`
    : `Klaim & Lanjut Pos ${padPos(stopIdx + 2)}`);
  return `<div class="qt-stage-footer-row">
    ${isFlawless && !isBoss ? `<span class="qt-flawless-chip" title="Tuntas tanpa kesalahan">${QUEST_SVG.star} Sempurna +${XP_FLAWLESS_BONUS} XP</span>` : ''}
    ${!isBoss ? '<button type="button" class="qt-btn-secondary" data-qt-claim-stop="trail"><span>Simpan ke Jalur</span></button>' : ''}
    <button type="button" class="qt-btn-primary" data-qt-claim-stop="${isBoss ? 'trail' : 'next'}">
      <span>${escapeHtml(label)}</span>${QUEST_SVG.arrowR}
    </button>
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
    const total = play.questions.length + 1;
    const cur = play.verified ? total : play.qIdx + 1;
    return { pct: stepPct(cur, total), label: play.verified ? 'Cap Paspor' : `Soal ${cur} / ${play.questions.length}` };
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
  const kmDisplay = play.solved ? '0' : play.lastWrong ? play.lastWrong.km.toLocaleString('id-ID') : '—';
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
      <p class="qt-stage-prompt">Susun <strong>${play.targetTiles.length} keping</strong> untuk "${escapeHtml(fact.meaning)}" (bisa digeser tukar posisi):</p>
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
          ${tile ? `<button type="button" class="qt-tile is-placed" data-qt-drag-tile="${tile.id}" data-qt-from-slot="${idx}" ${locked ? 'disabled' : ''} aria-label="Keping ${escapeHtml(tile.text)} di slot ${idx + 1}. Seret untuk geser posisi, panah kiri/kanan, atau klik untuk lepas.">
            <span class="qt-tile-grip" aria-hidden="true"><i></i><i></i><i></i></span><span class="qt-tile-label">${escapeHtml(tile.text)}</span>
          </button>` : `<span class="qt-slot-empty-hint" aria-hidden="true">Slot ${idx + 1}</span>`}
        </div>`;
      }).join('')}</div>
      <div class="qt-slot-preview"><span>Susunan: <strong>${escapeHtml(preview)}</strong></span><small>${filledCount}/${play.targetTiles.length} slot</small></div>
    </div>
    <div class="qt-bank-wrap" data-qt-bank-drop>
      <div class="qt-bank-head"><span>Keping tersedia</span><small>1 keping pengecoh tidak dipakai · seret langsung ke slot</small></div>
      <div class="qt-tile-bank">${play.tileDeck.map(t => {
        const used = slots.includes(t.id);
        return `<button type="button" class="qt-tile is-bank ${used ? 'is-used' : ''}" data-qt-drag-tile="${t.id}" data-qt-from-bank="1" data-qt-tile-pick="${t.id}" ${used || locked ? 'disabled' : ''}>
          <span class="qt-tile-label">${escapeHtml(t.text)}</span>
        </button>`;
      }).join('')}</div>
    </div>
    ${play.assembleWrong ? '<p class="qt-feedback is-warn"><span>Urutannya belum pas. <strong>Seret langsung keping antar-slot</strong> untuk menukar posisi, atau seret keping dari bawah untuk mengganti!</span></p>' : ''}
    ${locked ? `<p class="qt-feedback is-good"><span><strong>Lancar!</strong> Susunan "${escapeHtml(play.targetTiles.join(' '))}" sudah tepat!</span></p>` : ''}`;
}

function renderGreetingOptions(options, { picked, done, attr }) {
  return `<div class="qt-options-list">${options.map((opt, i) => {
    const isPicked = picked === i;
    const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : (done && opt.correct ? 'is-good' : '');
    return `<button type="button" class="qt-opt-btn ${cls}" ${attr}="${i}" ${done ? 'disabled' : ''}>
      <span>${escapeHtml(opt.label)}</span>${isPicked || (done && opt.correct) ? `<span class="qt-opt-mark">${opt.correct ? QUEST_SVG.check : QUEST_SVG.close}</span>` : ''}
    </button>`;
  }).join('')}</div>`;
}

function renderGreetingPlay({ play, country, fact, stop, stageAnim, stepAnim, photoAnim }) {
  const isPhase3 = play.phase === 'phrase2' && play.extraPhrase;
  const activeScript = isPhase3 ? play.extraPhrase.script : fact.script;
  const activeRead = isPhase3 ? play.extraPhrase.reading : (play.phase === 'listen' ? fact.reading : 'Seret atau ketuk keping untuk mengisi slot');
  const header = `<div class="qt-phase-pills">
    <span class="qt-phase-pill ${play.phase === 'listen' ? 'is-now' : 'is-done'}">1. Dengar</span>
    <span class="qt-phase-pill ${play.phase === 'assemble' ? 'is-now' : (play.assembleSolved || play.solved) ? 'is-done' : ''}">2. Susun</span>
    ${play.extraPhrase ? `<span class="qt-phase-pill ${play.phase === 'phrase2' ? 'is-now' : play.solved ? 'is-done' : ''}">3. Frasa Harian</span>` : ''}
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
    ? `<p class="qt-stage-prompt">Dengarkan sapaan bahasa ${escapeHtml(fact.language)} di atas, lalu pilih artinya:</p>
       ${renderGreetingOptions(play.options, { picked: play.picked, done: play.listenSolved, attr: 'data-qt-greeting-opt' })}
       ${play.listenSolved ? `<p class="qt-feedback is-good"><span><strong>Tepat!</strong> "${escapeHtml(fact.reading)}" berarti "${escapeHtml(fact.meaning)}".</span></p>` : play.picked !== null ? '<p class="qt-feedback is-warn"><span>Belum tepat, dengarkan lagi lalu pilih arti yang pas!</span></p>' : ''}`
    : play.phase === 'assemble'
      ? renderGreetingAssemble(play, fact)
      : `<p class="qt-stage-prompt">Frasa kedua dari ${escapeHtml(country.name)}: apa arti <strong>"${escapeHtml(play.extraPhrase.reading)}"</strong>?</p>
         ${renderGreetingOptions(play.extraPhrase.options, { picked: play.phrase2Picked, done: play.solved, attr: 'data-qt-phrase2-opt' })}
         ${play.solved ? `<p class="qt-feedback is-good"><span><strong>Mantap!</strong> ${escapeHtml(play.extraPhrase.context || `"${play.extraPhrase.reading}" berarti "${play.extraPhrase.meaning}".`)}</span></p>` : play.phrase2Picked !== null ? '<p class="qt-feedback is-warn"><span>Belum tepat, dengarkan lagi pelafalannya dan coba pilih ulang!</span></p>' : ''}`;

  const footer = play.phase === 'listen' && play.listenSolved
    ? `<button type="button" class="qt-btn-primary" data-qt-greeting-phase2><span>Lanjut Susun Sapaan</span>${QUEST_SVG.arrowR}</button>`
    : play.phase === 'assemble' && play.assembleSolved && play.extraPhrase
      ? `<button type="button" class="qt-btn-primary" data-qt-greeting-phase3><span>Lanjut Frasa Harian</span>${QUEST_SVG.arrowR}</button>`
      : play.solved ? renderClaimFooter(1, country, play) : '<span class="qt-footer-hint">Selesaikan langkah ini untuk lanjut</span>';

  return renderStageCard({
    photo: stop.photo, alt: country.name, photoAnim, stageAnim, stepAnim,
    tag: `${fact.capital}, ${country.name}`,
    caption: `Bahasa ${fact.language} · ${play.extraPhrase ? '3 fase audio & frasa' : '2 fase audio & susun'}`,
    header, body: `${audioHero}${phaseBody}`, footer,
  });
}

function renderChopsticksPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const body = `<p class="qt-stage-eyebrow">POS 03 · PRAKTIK ETIKA MEJA (JEPANG)</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-hotspot-stage">
      <div class="qt-tabletop" aria-hidden="true"><div class="qt-bowl"><span>Ramen</span></div><div class="qt-hashioki"><span>Hashioki</span></div><div class="qt-sticks is-pose-${play.picked || 'idle'}"><i></i><i></i></div></div>
      <div class="qt-hotspot-scene" role="group" aria-label="Zona letak sumpit di meja ramen">
        ${s.zones.map((z, idx) => `<button type="button" class="qt-hotspot-zone ${play.picked === z.id ? (z.best ? 'is-good' : 'is-warn') : (play.solved && z.best ? 'is-good' : '')}" data-qt-chopstick="${z.id}" ${play.solved ? 'disabled' : ''}>
          <span class="qt-hotspot-badge">${idx + 1}</span><strong>${escapeHtml(z.label)}</strong><small>${escapeHtml(z.sub)}</small>
        </button>`).join('')}
      </div>
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Praktik etika meja makan Jepang',
    body, footer: play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Pilih posisi sumpit yang tepat</span>',
  });
}

function renderCupShakePlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const body = `<p class="qt-stage-eyebrow">POS 03 · PRAKTIK JAMUAN QAHWA</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-interactive-box">
      <div class="qt-cup-visual ${play.shakes > 0 ? 'is-shaking' : ''}" aria-hidden="true"><div class="qt-cup-body"></div><span>${play.shakes} / 3</span></div>
      <div class="qt-cup-actions">
        <button type="button" class="qt-btn-primary" data-qt-cup="shake" ${play.solved ? 'disabled' : ''}>Goyangkan Cangkir (${play.shakes}/3)</button>
        <button type="button" class="qt-btn-secondary" data-qt-cup="flip" ${play.solved ? 'disabled' : ''}>Balikkan Cangkir</button>
        <button type="button" class="qt-btn-secondary" data-qt-cup="left" ${play.solved ? 'disabled' : ''}>Serahkan Tangan Kiri</button>
      </div>
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Tradisi jamuan kopi Qahwa',
    body, footer: play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Lakukan isyarat tangan yang santun</span>',
  });
}

function renderWaiHeightPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const body = `<p class="qt-stage-eyebrow">POS 03 · PRAKTIK SALAM WAI</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-hotspot-stage"><div class="qt-hotspot-scene" role="group" aria-label="Zona tinggi telapak tangan salam Wai">
      ${s.levels.map((lv, idx) => `<button type="button" class="qt-hotspot-zone ${play.picked === lv.id ? (lv.best ? 'is-good' : 'is-warn') : (play.solved && lv.best ? 'is-good' : '')}" data-qt-wai="${lv.id}" ${play.solved ? 'disabled' : ''}>
        <span class="qt-hotspot-badge">${idx + 1}</span><strong>${escapeHtml(lv.label)}</strong>
      </button>`).join('')}
    </div></div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Tata krama salam Wai di Thailand',
    body, footer: play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Pilih tinggi telapak tangan yang sesuai</span>',
  });
}

function renderTwoStepPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const cur = s.steps[play.stepIdx];
  const body = `<p class="qt-stage-eyebrow">POS 03 · ${escapeHtml(cur.badge)}</p><h2>${escapeHtml(cur.prompt)}</h2>
    <div class="qt-options-list">${cur.actions.map(act => `<button type="button" class="qt-opt-btn ${play.picked === act.id ? (act.best ? 'is-good' : 'is-warn') : ''}" data-qt-twostep="${act.id}" ${play.stepPassed || play.solved ? 'disabled' : ''}><span>${escapeHtml(act.label)}</span></button>`).join('')}</div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved || play.stepPassed ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}`;
  const footer = play.stepPassed && !play.solved
    ? `<button type="button" class="qt-btn-primary" data-qt-twostep-next><span>Lanjut Langkah ${play.stepIdx + 2} / ${s.steps.length}</span>${QUEST_SVG.arrowR}</button>`
    : play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Pilih tindakan paling santun</span>';
  return renderStageCard({ photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: `Langkah ${play.stepIdx + 1} dari ${s.steps.length}`, body, footer });
}

function renderEtiquetteJudgePlay({ play, country, stageAnim, stepAnim, photoAnim }) {
  const cur = play.cards[play.cardIdx];
  const body = `<p class="qt-stage-eyebrow">Pos 03 · ${escapeHtml(cur.kicker || 'Uji Etika')} (${play.cardIdx + 1} / ${play.cards.length})</p>
    <div class="qt-swipe-deck">
      <div class="qt-swipe-card ${play.verdict === 'right' ? 'is-good' : play.verdict === 'wrong' ? 'is-warn' : ''}" data-qt-etiquette-swipe tabindex="0" aria-label="Kartu etika: geser kiri untuk Pantang, geser kanan untuk Santun">
        <div class="qt-swipe-stamp-cue"><span class="qt-swipe-cue-left">← Geser kiri: Pantang</span><span class="qt-swipe-cue-right">Geser kanan: Santun →</span></div>
        <p>${escapeHtml(cur.statement)}</p>
      </div>
      <div class="qt-judge-btns">
        <button type="button" class="qt-judge-btn is-avoid" data-qt-judge="avoid" ${play.cardPassed || play.solved ? 'disabled' : ''}>${QUEST_SVG.close}<span>Pantang (Hindari)</span></button>
        <button type="button" class="qt-judge-btn is-do" data-qt-judge="do" ${play.cardPassed || play.solved ? 'disabled' : ''}>${QUEST_SVG.check}<span>Santun (Lakukan)</span></button>
      </div>
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved || play.cardPassed ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}`;
  const footer = play.cardPassed && !play.solved
    ? `<button type="button" class="qt-btn-primary" data-qt-judge-next><span>Situasi Berikutnya (${play.cardIdx + 2}/${play.cards.length})</span>${QUEST_SVG.arrowR}</button>`
    : play.solved ? renderClaimFooter(2, country, play) : '<span class="qt-footer-hint">Nilai apakah sikap ini patut dilakukan atau dihindari</span>';
  return renderStageCard({ photo: play.photo, alt: country.name, photoAnim, stageAnim, stepAnim, tag: play.host, caption: `Uji Etika & Budaya · Kartu ${play.cardIdx + 1} dari ${play.cards.length}`, body, footer });
}

function renderGeographyPlay({ play, country, fact, stop, stageAnim, stepAnim, photoAnim }) {
  const beat = play.beats[play.beatIdx];
  const body = `<div class="qt-host-banner">
      <span class="qt-host-avatar" aria-hidden="true">${escapeHtml((fact?.capital || country.name).charAt(0).toUpperCase())}</span>
      <div><strong>Tuan Rumah · ${escapeHtml(fact?.capital || country.name)}</strong><small>${play.beatPassed || play.solved ? 'Bagus! Catatan budayanya tersimpan.' : `Ronde ${play.beatIdx + 1} dari ${play.beats.length} · ${escapeHtml(beat.kicker)}`}</small></div>
    </div>
    <h2>${escapeHtml(beat.title)}</h2>
    <div class="qt-options-list">${beat.options.map((opt, i) => `<button type="button" class="qt-opt-btn ${play.picked === i ? (opt.correct ? 'is-good' : 'is-warn') : ''}" data-qt-geo-opt="${i}" ${play.beatPassed || play.solved ? 'disabled' : ''}><span>${escapeHtml(opt.label)}</span></button>`).join('')}</div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved || play.beatPassed ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}`;
  const footer = play.beatPassed && !play.solved
    ? `<button type="button" class="qt-btn-primary" data-qt-geo-next><span>Lanjut Ronde ${play.beatIdx + 2} / ${play.beats.length}</span>${QUEST_SVG.arrowR}</button>`
    : play.solved ? renderClaimFooter(play.stopIdx, country, play) : '<span class="qt-footer-hint">Pilih satu jawaban yang paling cocok</span>';
  return renderStageCard({
    photo: beat.photo || stop.photo, alt: country.name, photoAnim, stageAnim, stepAnim,
    tag: `${country.name} · ${country.region}`, caption: `Ronde ${play.beatIdx + 1} dari ${play.beats.length} · ${beat.kicker}`, body, footer,
  });
}

function renderBowPlay({ play, country, stageAnim, stepAnim }) {
  const s = play.scene;
  const bowLabel = play.angle < 22 ? 'Eshaku (santai)' : play.angle <= 37 ? 'Keirei (hormat formal)' : 'Saikeirei (sangat dalam)';
  const body = `<p class="qt-stage-eyebrow">Pos ${padPos(TOTAL_STOPS)} · Ujian Cap Paspor (Ojigi)</p><h2>${escapeHtml(s.prompt)}</h2>
    <div class="qt-bow-box">
      <div class="qt-bow-figure" aria-hidden="true">
        <svg viewBox="0 0 120 110" width="96" height="88" fill="none">
          <line x1="16" y1="96" x2="104" y2="96" stroke="currentColor" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>
          <line x1="56" y1="96" x2="56" y2="62" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
          <g transform="rotate(${play.angle} 56 62)"><line x1="56" y1="62" x2="56" y2="30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><circle cx="56" cy="18" r="9.5" fill="currentColor"/></g>
        </svg>
        <div class="qt-bow-readout"><strong id="qt-bow-deg">${play.angle}°</strong><small>${bowLabel}</small></div>
      </div>
      <input type="range" min="0" max="48" value="${play.angle}" class="qt-bow-slider" data-qt-bow-slider aria-label="Sudut membungkuk Ojigi dalam derajat" ${play.solved ? 'disabled' : ''} />
      ${!play.solved ? `<button type="button" class="qt-btn-primary" data-qt-bow-submit>Lakukan Bungkukan (${play.angle}°)</button>` : ''}
    </div>
    ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}`;
  return renderStageCard({
    photo: s.photo, alt: s.host, stageAnim, stepAnim, tag: s.host, caption: 'Ujian akhir cap paspor Jepang',
    body, footer: play.solved ? renderClaimFooter(BOSS_STOP_IDX, country, play) : '<span class="qt-footer-hint">Geser pengatur sudut lalu lakukan bungkukan</span>',
  });
}

function renderBossPassportPlay({ play, country, stageAnim, stepAnim }) {
  const curQ = play.questions[play.qIdx];
  const livesHtml = `<div class="qt-boss-lives" aria-label="Sisa ${play.lives} dari ${play.maxLives} nyawa paspor">
    ${Array.from({ length: play.maxLives }, (_, i) => `<span class="qt-heart ${i < play.lives ? 'is-full' : 'is-lost'}">${i < play.lives ? QUEST_SVG.heartFull : QUEST_SVG.heartEmpty}</span>`).join('')}
  </div>`;
  const inner = play.failed
    ? `<div class="qt-boss-fail-box"><h2>Nyawa Paspor Habis</h2><p>Petugas imigrasi ${escapeHtml(country.name)} meminta verifikasi ulang. Kamu bisa mengulang ujian sekarang atau meninjau ulang Pos 01 sampai ${padPos(BOSS_STOP_IDX)} di jalur.</p>
        <div class="qt-boss-fail-actions"><button type="button" class="qt-btn-primary" data-qt-boss-retry>${QUEST_SVG.reset}<span>Ulangi Ujian Paspor</span></button><button type="button" class="qt-btn-secondary" data-qt-back-trail><span>Kembali ke Jalur</span></button></div></div>`
    : !play.verified
      ? `<h2>${escapeHtml(curQ.prompt)}</h2>
        ${curQ.hasAudio ? `<div class="qt-audio-hero is-compact ${play.speaking ? 'is-speaking' : ''}">
          <div class="qt-script-block"><strong class="qt-script-main">${escapeHtml(curQ.audioScript)}</strong><span class="qt-script-read">Uji dengar tanpa panduan latin</span></div>
          <div class="qt-audio-right"><div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
          <button type="button" class="qt-audio-btn is-primary" data-qt-boss-audio>${QUEST_SVG.play}<span>Dengar</span></button></div></div>` : ''}
        <div class="qt-options-list">${curQ.options.map((opt, i) => `<button type="button" class="qt-opt-btn ${play.picked === i ? (opt.correct ? 'is-good' : 'is-warn') : ''}" data-qt-boss-opt="${i}" ${play.qPassed ? 'disabled' : ''}><span>${escapeHtml(opt.label)}</span></button>`).join('')}</div>
        ${play.feedback ? `<p class="qt-feedback ${play.qPassed ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}`
      : `<div class="qt-stamp-pad"><p class="qt-feedback is-good"><span>${escapeHtml(play.feedback)}</span></p><div class="qt-stamp-hold-wrap">
          <button type="button" class="qt-stamp-hold-btn ${play.stamped ? 'is-stamped' : ''}" data-qt-press-stamp ${play.stamped ? 'disabled' : ''}>
            <span class="qt-stamp-hold-bar" aria-hidden="true"></span><span class="qt-stamp-press-ring">${QUEST_SVG.stamp}</span>
            <strong>${play.stamped ? `PASPOR ${escapeHtml(country.name.toUpperCase())} TERCAP!` : `TEKAN & TAHAN STEMPEL ${escapeHtml(country.name.toUpperCase())}`}</strong>
            <small>${play.stamped ? `+${XP_COUNTRY_BONUS + (play.mistakes === 0 ? XP_FLAWLESS_BONUS : 0)} XP diraih dan disinkronkan ke Meja Ekspedisi` : `Tekan-tahan atau ketuk tombol stempel kayu (+${XP_COUNTRY_BONUS}${play.mistakes === 0 ? ` +${XP_FLAWLESS_BONUS} Sempurna` : ''} XP)`}</small>
          </button>${play.stamped ? `<span class="qt-stamp-ink-mark">SAH · ${escapeHtml(country.id)}</span>` : ''}</div></div>`;

  const body = `<div class="qt-boss-head-row"><p class="qt-stage-eyebrow">Pos ${padPos(TOTAL_STOPS)} · ${play.failed ? 'Verifikasi Terhenti' : play.verified ? 'Pengesahan Cap Paspor' : escapeHtml(curQ.kicker)}</p>${livesHtml}</div>${inner}`;
  const footer = !play.failed && !play.verified && play.qPassed
    ? `<button type="button" class="qt-btn-primary" data-qt-boss-next><span>${play.qIdx + 1 < play.questions.length ? `Lanjut Ronde ${play.qIdx + 2} / ${play.questions.length}` : 'Buka Meja Stempel'}</span>${QUEST_SVG.arrowR}</button>`
    : `<span class="qt-footer-hint">${play.failed ? 'Ulangi ujian atau tinjau kembali jalur negara' : play.verified ? 'Tekan stempel kayu untuk menyelesaikan negara ini' : 'Jawab tepat untuk menjaga nyawa paspor'}</span>`;
  return renderStageCard({
    photo: play.photo, alt: country.name, stageAnim, stepAnim, tag: play.host,
    caption: play.failed ? 'Nyawa paspor habis · coba ulang' : play.verified ? `Siap dicap resmi (+${XP_COUNTRY_BONUS} XP)` : `Ujian ${play.questions.length} ronde · ${play.lives}/${play.maxLives} nyawa tersisa`,
    body, footer,
  });
}

const PLAY_RENDERERS = {
  map: renderMapPlay, greeting: renderGreetingPlay, chopsticks: renderChopsticksPlay,
  'cup-shake': renderCupShakePlay, 'wai-height': renderWaiHeightPlay, 'two-step-action': renderTwoStepPlay,
  'etiquette-judge': renderEtiquetteJudgePlay, geography: renderGeographyPlay, bow: renderBowPlay,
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
  const bodyHtml = PLAY_RENDERERS[play.kind]?.({ play, country, fact, stop, stageAnim, stepAnim, photoAnim }) || '';
  const canShowNote = play.stopIdx < BOSS_STOP_IDX && Boolean(play.pocketNote);

  return `<div class="qt-play-shell">
    <div class="qt-play-topbar">
      <button type="button" class="qt-back-btn" data-qt-back-trail>${QUEST_SVG.back}<span>Kembali ke Jalur ${escapeHtml(country.name)}</span></button>
      <div class="qt-play-progress" aria-label="Progres soal saat ini">
        <span class="qt-play-progress-label">${escapeHtml(prog.label)}</span>
        <div class="qt-progress-track" aria-hidden="true"><i class="qt-progress-fill" style="width:${prog.pct}%"></i></div>
      </div>
      <div class="qt-play-right-tools">
        ${play.combo >= 2 ? `<span class="qt-combo-pill" aria-live="polite">Kombo ×${play.combo}</span>` : ''}
        ${canShowNote ? `<button type="button" class="qt-note-btn ${play.noteOpen ? 'is-open' : ''}" data-qt-toggle-note aria-expanded="${play.noteOpen ? 'true' : 'false'}">${QUEST_SVG.book}<span>Catatan Nara</span></button>` : ''}
        <span class="qt-play-step-pill">Pos ${stop.num} / ${padPos(TOTAL_STOPS)}</span>
      </div>
    </div>
    ${bodyHtml}
    ${canShowNote && play.noteOpen ? renderPocketNoteSheet(country, play.pocketNote) : ''}
  </div>`;
}
