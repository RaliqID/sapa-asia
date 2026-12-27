import { ASIA_FACTS } from './asia-facts.mjs';
import { bindStampHold, bindSwipeCard } from './quest-tactile.mjs';
import { PANORAMA_POINTS, getMaxUnlockedStopIdx } from './quest-scenery.mjs';
import {
  BOSS_STOP_IDX, COUNTRY_RANKS, TOTAL_STOPS,
  getCountryStars, hasSystemVoice, isBossUnlocked, padPos, playSpeechWithRate, readQuestStore,
} from './quest-data.mjs';
import { buildCountryStops, buildStopStudyBrief } from './quest-stop-builder.mjs';

function markRight(play) {
  if (!play) return;
  play.combo = (play.combo || 0) + 1;
  play.bestCombo = Math.max(play.bestCombo || 0, play.combo);
}

function markWrong(play) {
  if (!play) return;
  play.mistakes = (play.mistakes || 0) + 1;
  play.combo = 0;
}

function speakOrChime(text, lang, rate, { speak, sfx }) {
  if (hasSystemVoice(lang)) playSpeechWithRate(text, lang || 'en-US', rate, speak);
  else sfx.chimeSoft();
}

function bindDossierAudio(scope, ctx) {
  scope.querySelectorAll('[data-qt-dossier-speak]').forEach(btn => {
    btn.addEventListener('click', () => {
      speakOrChime(btn.dataset.qtDossierSpeak, btn.dataset.qtDossierLang, 1, ctx);
    });
  });
}

function bindLiveSearch(root, selector, onUpdate, render) {
  const input = root.querySelector(selector);
  if (!input) return;
  input.addEventListener('input', e => {
    onUpdate(e.target.value);
    const pos = e.target.selectionStart;
    render();
    const next = root.querySelector(selector);
    if (next) {
      next.focus();
      try { next.setSelectionRange(pos, pos); } catch { /* selection unsupported */ }
    }
  });
}

function bindGlobalAndLobbyEvents(ctx) {
  const { root, state, country, pool, sfx, render, cleanupActiveMap, onOpenCountryInAtlas, startDailyChallenge, setArrivalKeyHandler } = ctx;
  const fact = ASIA_FACTS[country.id];

  root.querySelectorAll('[data-qt-view-atlas]').forEach(btn => btn.addEventListener('click', () => {
    sfx.tick();
    const targetId = btn.dataset.qtViewAtlas || country.id;
    state.celebrationModal = null; cleanupActiveMap(); state.activePlay = null;
    if (typeof onOpenCountryInAtlas === 'function') onOpenCountryInAtlas(targetId);
  }));
  root.querySelector('[data-qt-toggle-note]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.stopIdx >= BOSS_STOP_IDX) return;
    play.noteOpen = !play.noteOpen; sfx.tick(); render();
  });
  root.querySelectorAll('[data-qt-close-note]').forEach(el => el.addEventListener('click', e => {
    if (e.target !== el && !el.classList.contains('qt-icon-btn')) return;
    if (state.activePlay) { state.activePlay.noteOpen = false; sfx.tick(); render(); }
  }));
  root.querySelector('[data-qt-note-audio]')?.addEventListener('click', () => {
    const note = state.activePlay?.pocketNote;
    if (note) speakOrChime(note.script, note.lang, 1, ctx);
  });
  root.querySelectorAll('[data-qt-go-lobby]').forEach(btn => btn.addEventListener('click', () => {
    sfx.tick(); cleanupActiveMap();
    state.activePlay = null; state.justCelebrated = null; state.celebrationModal = null; state.lockedNotice = ''; state.screen = 'lobby';
    render(); window.scrollTo?.({ top: 0, behavior: 'auto' });
  }));
  root.querySelector('[data-qt-close-celebration]')?.addEventListener('click', e => {
    if (e.target !== e.currentTarget) return;
    state.celebrationModal = null; render();
  });
  root.querySelectorAll('[data-qt-lobby-region]').forEach(btn => btn.addEventListener('click', () => {
    sfx.tick(); state.lobbyRegion = btn.dataset.qtLobbyRegion || 'Semua'; render();
  }));
  bindLiveSearch(root, '[data-qt-lobby-search]', v => { state.lobbyQuery = v; }, render);
  root.querySelector('[data-qt-start-daily]')?.addEventListener('click', () => startDailyChallenge(pool));
  root.querySelector('[data-qt-enter-trail]')?.addEventListener('click', () => { sfx.tick(); state.screen = 'trail'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' }); });
  root.querySelector('[data-qt-arrival-speak]')?.addEventListener('click', () => { if (fact) speakOrChime(fact.script, fact.lang, 1, ctx); });

  if (state.screen === 'arrival' && !state.activePlay) {
    setArrivalKeyHandler(event => {
      if (event.target?.tagName === 'INPUT' || event.target?.tagName === 'TEXTAREA') return;
      if (event.key === 'Escape') { event.preventDefault(); sfx.tick(); state.screen = 'lobby'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' }); }
      else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); sfx.tick(); state.screen = 'trail'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' }); }
    });
  }
}

function bindDailyEvents(ctx) {
  const { root, state, sfx, render, cleanupActiveMap, completeDailyChallenge, setSpeakTimer } = ctx;
  root.querySelectorAll('[data-qt-daily-exit]').forEach(btn => btn.addEventListener('click', () => {
    sfx.tick(); cleanupActiveMap(); state.activeDaily = null; state.screen = 'lobby'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' });
  }));
  root.querySelectorAll('[data-qt-daily-play]').forEach(btn => btn.addEventListener('click', () => {
    const r = state.activeDaily?.rounds?.[state.activeDaily.roundIdx];
    if (!r || r.kind !== 'daily-audio') return;
    const rate = btn.dataset.qtDailyPlay === 'slow' ? 0.75 : 1;
    r.speaking = true; root.querySelector('.qt-audio-hero')?.classList.add('is-speaking');
    speakOrChime(r.script, r.lang, rate, ctx);
    setSpeakTimer(() => { r.speaking = false; root.querySelector('.qt-audio-hero')?.classList.remove('is-speaking'); }, rate < 1 ? 1850 : 1250);
  }));
  root.querySelectorAll('[data-qt-daily-audio-opt]').forEach(btn => btn.addEventListener('click', () => {
    const d = state.activeDaily;
    const r = d?.rounds?.[d.roundIdx];
    if (!r || r.kind !== 'daily-audio' || r.solved) return;
    const opt = r.options.find(o => o.id === btn.dataset.qtDailyAudioOpt);
    if (!opt) return;
    r.pickedId = opt.id;
    if (opt.correct) {
      r.solved = true; if (r.firstTry) d.score += 1;
      r.feedback = `Tepat! "${r.reading}" adalah sapaan bahasa ${r.language} (${r.country.name}) yang berarti "${r.meaning}".`;
      sfx.correct();
    } else {
      r.firstTry = false; r.feedback = 'Belum tepat — putar ulang audionya lalu pilih negara yang cocok.'; sfx.wrong();
    }
    render();
  }));
  const handleDailyJudge = choice => {
    const d = state.activeDaily;
    const r = d?.rounds?.[d.roundIdx];
    if (!r || r.kind !== 'daily-etiquette' || r.solved) return;
    const correct = (choice === 'do') === r.shouldDo;
    r.verdict = correct ? 'right' : 'wrong';
    if (correct) { r.solved = true; if (r.firstTry) d.score += 1; r.feedback = r.explain; sfx.correct(); }
    else { r.firstTry = false; r.feedback = 'Belum tepat — perhatikan lagi apakah sikap tersebut santun atau pantang.'; sfx.wrong(); }
    render();
  };
  root.querySelectorAll('[data-qt-daily-judge]').forEach(btn => btn.addEventListener('click', () => handleDailyJudge(btn.dataset.qtDailyJudge)));
  const dailySwipeEl = root.querySelector('[data-qt-daily-swipe]');
  if (dailySwipeEl && state.activeDaily) {
    bindSwipeCard(dailySwipeEl, { disabled: Boolean(state.activeDaily.rounds?.[state.activeDaily.roundIdx]?.solved), onChoose: handleDailyJudge });
  }
  root.querySelector('[data-qt-daily-next]')?.addEventListener('click', () => {
    const d = state.activeDaily;
    if (!d) return;
    if (d.roundIdx + 1 < d.rounds.length) { d.roundIdx += 1; sfx.tick(); render(); }
    else completeDailyChallenge(d);
  });
}

function updateSelectedTrailNode(ctx, idx) {
  const { root, state, country, pool, caches, sfx, openStop, currentUserId, getActiveDiorama } = ctx;
  const doneStars = getCountryStars(readQuestStore(currentUserId()), country.id);
  const bossOpen = isBossUnlocked(doneStars);
  if (idx > getMaxUnlockedStopIdx(doneStars) || (idx === BOSS_STOP_IDX && !bossOpen) || state.selectedStopIdx === idx) {
    state.lockedNotice = ''; openStop(idx, country, pool); return;
  }
  sfx.tick(); state.lockedNotice = ''; state.selectedStopIdx = idx; state.justCelebrated = null;
  root.querySelectorAll('[data-qt-node]').forEach(el => el.classList.toggle('is-selected', Number(el.dataset.qtNode) === idx));
  root.querySelectorAll('[data-qt-edge-from]').forEach(el => el.classList.toggle('is-active', idx === Number(el.dataset.qtEdgeFrom) || idx === Number(el.dataset.qtEdgeTo)));
  getActiveDiorama()?.update?.({ doneStars, selectedStopIdx: idx });

  const activeStop = buildCountryStops(country, caches)[idx] || buildCountryStops(country, caches)[0];
  const activeDone = doneStars.includes(activeStop.idx);
  const activeLocked = activeStop.idx === BOSS_STOP_IDX && !bossOpen;
  const brief = buildStopStudyBrief({ stopIdx: activeStop.idx, country, doneStars, pool, caches });
  const setText = (sel, txt) => { const el = root.querySelector(sel); if (el) el.textContent = txt; };
  const briefImg = root.querySelector('[data-qt-brief-img]');
  if (briefImg) { briefImg.src = activeStop.photo; briefImg.alt = activeStop.title; }
  setText('[data-qt-brief-badge]', activeLocked ? 'Terkunci' : activeDone ? 'Bintang diraih' : `+${activeStop.xp} XP`);
  setText('[data-qt-brief-step]', `Pos ${activeStop.num} dari ${padPos(TOTAL_STOPS)} · ${PANORAMA_POINTS[idx]?.branch || ''}`);
  setText('[data-qt-brief-title]', activeStop.title);
  setText('[data-qt-brief-desc]', brief.desc);
  setText('[data-qt-study-title]', brief.studyTitle);
  setText('[data-qt-nara-msg]', doneStars.length === TOTAL_STOPS
    ? `Kamu sudah jadi ${COUNTRY_RANKS[COUNTRY_RANKS.length - 1]} ${country.name}!`
    : `Pos ${activeStop.num} (${PANORAMA_POINTS[idx]?.branch || 'Ekspedisi'}): baca bekal materinya di bawah lalu mulai bermain.`);
  const studyEl = root.querySelector('[data-qt-study-content]');
  if (studyEl) { studyEl.innerHTML = brief.studyHtml; bindDossierAudio(studyEl, ctx); }
  const rose = root.querySelector('.qt-trail-compass-rose');
  if (rose) rose.style.transform = `rotate(${[-90, -65, -40, -18, 0, 18, 40, 62, 78, 90][idx] ?? 0}deg)`;
  root.querySelectorAll('[data-qt-play-stop]').forEach(btn => {
    btn.dataset.qtPlayStop = String(activeStop.idx); btn.disabled = activeLocked;
    const span = btn.querySelector('span');
    if (span) span.textContent = activeLocked ? `Selesaikan ${BOSS_STOP_IDX} Pos Dulu` : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`;
  });
}

function bindTrailAndPickerEvents(ctx) {
  const { root, state, country, pool, sfx, render, selectCountry, openStop, completeStop, cleanupActiveMap, runRoulette, onStartTour, onOpenBasics, getActiveDiorama } = ctx;
  bindDossierAudio(root, ctx);
  root.querySelectorAll('[data-qt-enter-country]').forEach(b => b.addEventListener('click', () => { sfx.tick(); selectCountry(b.dataset.qtEnterCountry, pool); }));
  root.querySelectorAll('[data-qt-open-picker]').forEach(b => b.addEventListener('click', () => { sfx.tick(); state.pickerOpen = true; render(); root.querySelector('[data-qt-search]')?.focus(); }));
  root.querySelectorAll('[data-qt-close-picker]').forEach(el => el.addEventListener('click', e => {
    if (e.target !== el && !el.classList.contains('qt-icon-btn')) return;
    state.pickerOpen = false; render();
  }));
  root.querySelectorAll('[data-qt-roulette]').forEach(b => b.addEventListener('click', () => runRoulette(pool)));
  root.querySelector('[data-qt-guide]')?.addEventListener('click', () => { sfx.tick(); if (typeof onStartTour === 'function') onStartTour(); });
  root.querySelectorAll('[data-qt-basics]').forEach(b => b.addEventListener('click', () => { if (typeof onOpenBasics === 'function') onOpenBasics(b.dataset.qtBasics || country.id); }));
  root.querySelectorAll('[data-qt-region]').forEach(b => b.addEventListener('click', () => { state.pickerRegion = b.dataset.qtRegion || 'Semua'; render(); }));
  bindLiveSearch(root, '[data-qt-search]', v => { state.pickerQuery = v; }, render);
  root.querySelectorAll('[data-qt-pick-country]').forEach(b => b.addEventListener('click', () => { sfx.tick(); state.pickerOpen = false; selectCountry(b.dataset.qtPickCountry, pool); }));
  root.querySelectorAll('[data-qt-dossier-tab]').forEach(b => b.addEventListener('click', () => { sfx.tick(); state.dossierTab = b.dataset.qtDossierTab || 'geo'; render(); }));
  root.querySelectorAll('[data-qt-open-materials]').forEach(b => b.addEventListener('click', () => { sfx.tick(); state.materialDrawerOpen = true; render(); }));
  root.querySelectorAll('[data-qt-close-materials]').forEach(b => b.addEventListener('click', () => { sfx.tick(); state.materialDrawerOpen = false; render(); }));
  root.querySelectorAll('[data-qt-pan-dir]').forEach(b => b.addEventListener('click', () => getActiveDiorama()?.panBy?.((Number(b.dataset.qtPanDir) || 1) * 420)));
  root.querySelectorAll('[data-qt-node]').forEach(b => b.addEventListener('click', () => updateSelectedTrailNode(ctx, Number(b.dataset.qtNode))));
  root.querySelectorAll('[data-qt-play-stop]').forEach(b => b.addEventListener('click', e => openStop(Number(e.currentTarget.dataset.qtPlayStop), country, pool)));
  root.querySelector('[data-qt-back-trail]')?.addEventListener('click', () => { sfx.tick(); cleanupActiveMap(); state.activePlay = null; render(); window.scrollTo?.({ top: 0, behavior: 'auto' }); });
  root.querySelectorAll('[data-qt-claim-stop]').forEach(b => b.addEventListener('click', () => {
    if (state.activePlay) completeStop(state.activePlay.stopIdx, country, { continueNext: b.dataset.qtClaimStop === 'next', pool });
  }));
}

function evaluateAssembleSlots(play, sfx) {
  play.assembleWrong = false;
  if (!play.slots.every(Boolean)) return;
  const built = play.slots.map(pid => play.tileDeck.find(t => t.id === pid)?.text || '');
  if (built.every((t, i) => t.toLowerCase() === play.targetTiles[i].toLowerCase())) {
    play.assembleSolved = true;
    if (!play.extraPhrase) play.solved = true;
    markRight(play); sfx.correct();
  } else {
    play.assembleWrong = true; play.assembleAttempts = (play.assembleAttempts || 0) + 1;
    markWrong(play); sfx.wrong();
  }
}

function findHoveredSlot(slotEls, x, y) {
  for (const sEl of slotEls) {
    const r = sEl.getBoundingClientRect();
    if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 10 && y <= r.bottom + 10) return { el: sEl, idx: Number(sEl.dataset.qtDropSlot) };
  }
  return null;
}

function startTilePointerDrag(tileEl, e, { root, state, sfx, render, setSuppressClick }) {
  const play = state.activePlay;
  if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved) return;
  if (e.button !== 0 || tileEl.disabled) return;
  const tileId = tileEl.dataset.qtDragTile;
  const fromSlot = tileEl.dataset.qtFromSlot !== undefined ? Number(tileEl.dataset.qtFromSlot) : -1;
  const tileText = tileEl.querySelector('.qt-tile-label')?.textContent || tileEl.textContent || '';
  const slotEls = [...root.querySelectorAll('[data-qt-drop-slot]')];
  const bankEl = root.querySelector('[data-qt-bank-drop]');
  let dragging = false, ghost = null, hoveredSlotIdx = -1, hoveredBank = false;
  const clearHover = () => { slotEls.forEach(el => el.classList.remove('is-drop-target')); bankEl?.classList.remove('is-drop-target'); };

  const onMove = ev => {
    if (!dragging && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 6) {
      dragging = true; ghost = document.createElement('div'); ghost.className = 'qt-drag-ghost';
      ghost.textContent = tileText; document.body.appendChild(ghost); tileEl.classList.add('is-dragging-source');
    }
    if (!dragging || !ghost) return;
    ev.preventDefault(); ghost.style.left = `${ev.clientX}px`; ghost.style.top = `${ev.clientY}px`;
    clearHover(); hoveredSlotIdx = -1; hoveredBank = false;
    const hit = findHoveredSlot(slotEls, ev.clientX, ev.clientY);
    if (hit) { hoveredSlotIdx = hit.idx; hit.el.classList.add('is-drop-target'); return; }
    if (fromSlot >= 0 && bankEl) {
      const br = bankEl.getBoundingClientRect();
      if (ev.clientX >= br.left && ev.clientX <= br.right && ev.clientY >= br.top - 8 && ev.clientY <= br.bottom + 20) {
        hoveredBank = true; bankEl.classList.add('is-drop-target');
      }
    }
  };
  const finish = () => {
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', finish); window.removeEventListener('pointercancel', finish);
    clearHover(); tileEl.classList.remove('is-dragging-source'); ghost?.remove();
    if (!dragging) return;
    setSuppressClick(true); window.setTimeout(() => setSuppressClick(false), 60);
    if (hoveredSlotIdx >= 0) {
      if (fromSlot >= 0 && hoveredSlotIdx !== fromSlot) [play.slots[hoveredSlotIdx], play.slots[fromSlot]] = [play.slots[fromSlot], play.slots[hoveredSlotIdx]];
      else if (fromSlot < 0) play.slots[hoveredSlotIdx] = tileId;
      else return;
      sfx.snap(); evaluateAssembleSlots(play, sfx); render();
    } else if (fromSlot >= 0 && hoveredBank) {
      play.slots[fromSlot] = null; play.assembleWrong = false; sfx.tick(); render();
    }
  };
  window.addEventListener('pointermove', onMove, { passive: false });
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
}

function bindGreetingEvents(ctx) {
  const { root, state, country, sfx, render, markAnim, setSpeakTimer } = ctx;
  const fact = ASIA_FACTS[country.id];
  root.querySelectorAll('[data-qt-speak-rate]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'greeting') return;
    const rate = Number(btn.dataset.qtSpeakRate) || 1;
    const p3 = play.phase === 'phrase2' && play.extraPhrase;
    const script = p3 ? play.extraPhrase.script : fact.script;
    const reading = p3 ? play.extraPhrase.reading : fact.reading;
    const lang = p3 ? (play.extraPhrase.lang || fact.lang) : fact.lang;
    const ready = hasSystemVoice(lang);
    play.speaking = true;
    play.voiceFallbackNote = ready ? '' : play.phase === 'assemble'
      ? `Suara sistem untuk ${fact.language} belum terpasang. Susun keping sesuai bunyi dari Fase 1 atau tekan Petunjuk.`
      : `Suara sistem untuk ${fact.language} belum terpasang. Ikuti panduan baca: "${reading}".`;
    root.querySelector('.qt-audio-hero')?.classList.add('is-speaking');
    if (ready) playSpeechWithRate(script, lang || 'en-US', rate, ctx.speak);
    else { sfx.chimeSoft(); render(); }
    setSpeakTimer(() => { if (state.activePlay?.kind === 'greeting') state.activePlay.speaking = false; root.querySelector('.qt-audio-hero')?.classList.remove('is-speaking'); }, rate < 1 ? 1900 : 1300);
  }));
  root.querySelectorAll('[data-qt-greeting-opt]').forEach(b => b.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'greeting' || play.listenSolved) return;
    play.picked = Number(b.dataset.qtGreetingOpt);
    if (play.options[play.picked]?.correct) { play.listenSolved = true; markRight(play); sfx.correct(); }
    else { markWrong(play); sfx.wrong(); }
    render();
  }));
  root.querySelector('[data-qt-greeting-phase2]')?.addEventListener('click', () => {
    if (state.activePlay?.kind === 'greeting') { state.activePlay.phase = 'assemble'; state.activePlay.voiceFallbackNote = ''; markAnim('step'); sfx.tick(); render(); }
  });
  root.querySelector('[data-qt-greeting-phase3]')?.addEventListener('click', () => {
    if (state.activePlay?.kind === 'greeting' && state.activePlay.extraPhrase) { state.activePlay.phase = 'phrase2'; state.activePlay.voiceFallbackNote = ''; markAnim('step'); sfx.tick(); render(); }
  });

  let suppressClick = false;
  root.querySelectorAll('[data-qt-drag-tile]').forEach(tileEl => {
    tileEl.addEventListener('pointerdown', e => startTilePointerDrag(tileEl, e, { root, state, sfx, render, setSuppressClick: v => { suppressClick = v; } }));
    tileEl.addEventListener('keydown', e => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved || tileEl.dataset.qtFromSlot === undefined) return;
      const from = Number(tileEl.dataset.qtFromSlot);
      const next = e.key === 'ArrowLeft' && from > 0 ? from - 1 : e.key === 'ArrowRight' && from < play.slots.length - 1 ? from + 1 : -1;
      if (next < 0) return;
      e.preventDefault(); [play.slots[next], play.slots[from]] = [play.slots[from], play.slots[next]];
      sfx.snap(); evaluateAssembleSlots(play, sfx); render(); root.querySelector(`[data-qt-from-slot="${next}"]`)?.focus();
    });
    tileEl.addEventListener('click', () => {
      const play = state.activePlay;
      if (suppressClick || !play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved) return;
      const tileId = tileEl.dataset.qtDragTile;
      const from = tileEl.dataset.qtFromSlot !== undefined ? Number(tileEl.dataset.qtFromSlot) : -1;
      if (from >= 0) { play.slots[from] = null; play.assembleWrong = false; sfx.tick(); render(); return; }
      if (play.slots.includes(tileId)) return;
      let idx = play.slots.indexOf(null);
      if (idx === -1) idx = play.slots.findIndex((id, i) => play.tileDeck.find(x => x.id === id)?.text.toLowerCase() !== play.targetTiles[i].toLowerCase());
      if (idx >= 0) { play.slots[idx] = tileId; sfx.snap(); evaluateAssembleSlots(play, sfx); render(); }
    });
  });
  root.querySelector('[data-qt-tile-clear]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'greeting' || play.assembleSolved || play.solved) return;
    play.slots = play.targetTiles.map(() => null); play.assembleWrong = false; sfx.tick(); render();
  });
  root.querySelector('[data-qt-tile-hint]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'greeting' || play.assembleSolved || play.solved) return;
    const idx = play.targetTiles.findIndex((txt, i) => play.tileDeck.find(t => t.id === play.slots[i])?.text.toLowerCase() !== txt.toLowerCase());
    if (idx < 0) return;
    const right = play.tileDeck.find(t => t.id === `t-${idx}`) || play.tileDeck.find(t => t.text.toLowerCase() === play.targetTiles[idx].toLowerCase());
    if (!right) return;
    const prev = play.slots.indexOf(right.id);
    if (prev >= 0) play.slots[prev] = play.slots[idx];
    play.slots[idx] = right.id; sfx.chimeSoft(); evaluateAssembleSlots(play, sfx); render();
  });
  root.querySelectorAll('[data-qt-phrase2-opt]').forEach(b => b.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'greeting' || !play.extraPhrase || play.solved) return;
    play.phrase2Picked = Number(b.dataset.qtPhrase2Opt);
    if (play.extraPhrase.options[play.phrase2Picked]?.correct) { play.solved = true; markRight(play); sfx.correct(); }
    else { markWrong(play); sfx.wrong(); }
    render();
  }));
}

function bindEtiquetteAndGeoEvents(ctx) {
  const { root, state, sfx, render, markAnim } = ctx;
  const bindBestOption = (selector, kind, listKey, attrKey) => {
    root.querySelectorAll(selector).forEach(btn => btn.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== kind || play.solved) return;
      const item = play.scene[listKey].find(x => x.id === btn.dataset[attrKey]);
      if (!item) return;
      play.picked = item.id; play.feedback = item.reaction;
      if (item.best) { play.solved = true; markRight(play); sfx.correct(); } else { markWrong(play); sfx.wrong(); }
      render();
    }));
  };
  bindBestOption('[data-qt-chopstick]', 'chopsticks', 'zones', 'qtChopstick');
  bindBestOption('[data-qt-wai]', 'wai-height', 'levels', 'qtWai');

  root.querySelectorAll('[data-qt-cup]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'cup-shake' || play.solved) return;
    const action = btn.dataset.qtCup;
    if (action === 'shake') {
      play.shakes += 1; sfx.clink();
      if (play.shakes >= 3) { play.solved = true; play.feedback = play.scene.reactionBest; markRight(play); sfx.correct(); }
      else play.feedback = `Goyangan ke-${play.shakes}: teruskan hingga 3 kali!`;
    } else {
      play.feedback = action === 'flip' ? play.scene.reactionFlip : play.scene.reactionLeft; markWrong(play); sfx.wrong();
    }
    render();
  }));
  root.querySelectorAll('[data-qt-twostep]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'two-step-action' || play.stepPassed || play.solved) return;
    const act = play.scene.steps[play.stepIdx].actions.find(a => a.id === btn.dataset.qtTwostep);
    if (!act) return;
    play.picked = act.id; play.feedback = act.reaction;
    if (act.best) { markRight(play); sfx.correct(); if (play.stepIdx + 1 >= play.scene.steps.length) play.solved = true; else play.stepPassed = true; }
    else { markWrong(play); sfx.wrong(); }
    render();
  }));
  root.querySelector('[data-qt-twostep-next]')?.addEventListener('click', () => {
    const p = state.activePlay;
    if (p?.kind === 'two-step-action') { p.stepIdx += 1; p.picked = null; p.stepPassed = false; p.feedback = ''; markAnim('step'); sfx.tick(); render(); }
  });
  const handleJudge = choice => {
    const play = state.activePlay;
    if (!play || play.kind !== 'etiquette-judge' || play.cardPassed || play.solved) return;
    const cur = play.cards[play.cardIdx];
    const correct = (choice === 'do') === cur.shouldDo;
    play.verdict = correct ? 'right' : 'wrong';
    play.feedback = correct ? cur.explain : 'Kurang tepat, coba perhatikan lagi apakah sikap itu santun atau pantang!';
    if (correct) { markRight(play); sfx.correct(); if (play.cardIdx + 1 >= play.cards.length) play.solved = true; else play.cardPassed = true; }
    else { markWrong(play); sfx.wrong(); }
    render();
  };
  root.querySelectorAll('[data-qt-judge]').forEach(b => b.addEventListener('click', () => handleJudge(b.dataset.qtJudge)));
  const swipeEl = root.querySelector('[data-qt-etiquette-swipe]');
  if (swipeEl && state.activePlay?.kind === 'etiquette-judge') {
    bindSwipeCard(swipeEl, { disabled: Boolean(state.activePlay.cardPassed || state.activePlay.solved), onChoose: handleJudge });
  }
  root.querySelector('[data-qt-judge-next]')?.addEventListener('click', () => {
    const p = state.activePlay;
    if (p?.kind === 'etiquette-judge') { p.cardIdx += 1; p.verdict = null; p.cardPassed = false; p.feedback = ''; markAnim('step'); sfx.tick(); render(); }
  });
  root.querySelectorAll('[data-qt-geo-opt]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'geography' || play.solved || play.beatPassed) return;
    const beat = play.beats[play.beatIdx];
    play.picked = Number(btn.dataset.qtGeoOpt);
    if (beat.options[play.picked]?.correct) {
      play.feedback = beat.factLine; markRight(play); sfx.correct();
      if (play.beatIdx + 1 >= play.beats.length) play.solved = true; else play.beatPassed = true;
    } else { play.feedback = 'Belum tepat, coba pilih jawaban yang lain!'; markWrong(play); sfx.wrong(); }
    render();
  }));
  root.querySelector('[data-qt-geo-next]')?.addEventListener('click', () => {
    const p = state.activePlay;
    if (p?.kind === 'geography') { p.beatIdx += 1; p.picked = null; p.beatPassed = false; p.feedback = ''; markAnim('step'); sfx.tick(); render(); }
  });
}

function bindBossEvents(ctx) {
  const { root, state, country, pool, sfx, render, markAnim, openStop, completeStop, setSpeakTimer } = ctx;
  root.querySelector('[data-qt-bow-slider]')?.addEventListener('input', e => {
    const play = state.activePlay;
    if (!play || play.kind !== 'bow') return;
    play.angle = Number(e.target.value); sfx.dialTick(play.angle / 48);
    root.querySelector('.qt-bow-figure g')?.setAttribute('transform', `rotate(${play.angle} 56 62)`);
    const deg = root.querySelector('#qt-bow-deg'); if (deg) deg.textContent = `${play.angle}°`;
    const sub = root.querySelector('.qt-bow-readout small');
    if (sub) sub.textContent = play.angle < 22 ? 'Eshaku (santai)' : play.angle <= 37 ? 'Keirei (hormat formal)' : 'Saikeirei (sangat dalam)';
    const btn = root.querySelector('[data-qt-bow-submit]'); if (btn) btn.textContent = `Lakukan Bungkukan (${play.angle}°)`;
  });
  root.querySelector('[data-qt-bow-submit]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'bow' || play.solved) return;
    const s = play.scene;
    if (play.angle >= s.minAngle && play.angle <= s.maxAngle) { play.solved = true; play.feedback = s.reactionBest; markRight(play); sfx.correct(); }
    else { play.feedback = play.angle < s.minAngle ? s.reactionLow : s.reactionHigh; markWrong(play); sfx.wrong(); }
    render();
  });
  root.querySelector('[data-qt-boss-audio]')?.addEventListener('click', () => {
    const play = state.activePlay;
    const curQ = play?.kind === 'boss-passport' ? play.questions[play.qIdx] : null;
    if (!curQ?.hasAudio) return;
    play.speaking = true; root.querySelector('.qt-audio-hero')?.classList.add('is-speaking');
    speakOrChime(curQ.audioScript, curQ.audioLang, 1, ctx);
    setSpeakTimer(() => { if (state.activePlay?.kind === 'boss-passport') state.activePlay.speaking = false; root.querySelector('.qt-audio-hero')?.classList.remove('is-speaking'); }, 1300);
  });
  root.querySelector('[data-qt-boss-retry]')?.addEventListener('click', () => openStop(BOSS_STOP_IDX, country, pool));
  root.querySelectorAll('[data-qt-boss-opt]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'boss-passport' || play.verified || play.qPassed || play.failed) return;
    const idx = Number(btn.dataset.qtBossOpt);
    const opt = play.questions[play.qIdx]?.options[idx];
    if (!opt) return;
    play.picked = idx; play.feedback = opt.reaction;
    if (opt.correct) { play.qPassed = true; markRight(play); sfx.correct(); }
    else { markWrong(play); play.lives = Math.max(0, (play.lives ?? 3) - 1); if (play.lives <= 0) play.failed = true; sfx.wrong(); }
    render();
  }));
  root.querySelector('[data-qt-boss-next]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'boss-passport' || !play.qPassed) return;
    if (play.qIdx + 1 < play.questions.length) { play.qIdx += 1; play.picked = null; play.qPassed = false; play.feedback = ''; }
    else { play.verified = true; play.qPassed = false; play.feedback = `Semua verifikasi lolos! Tekan stempel kayu untuk mengesahkan paspor ${country.name}.`; }
    markAnim('step'); sfx.tick(); render();
  });
  const stampBtn = root.querySelector('[data-qt-press-stamp]');
  if (stampBtn && state.activePlay?.kind === 'boss-passport' && !state.activePlay.stamped) {
    bindStampHold(stampBtn, {
      sfx,
      onStamp() {
        const play = state.activePlay;
        if (!play || play.kind !== 'boss-passport' || play.stamped) return;
        play.stamped = true; play.solved = true; sfx.stamp(); render();
        window.setTimeout(() => completeStop(BOSS_STOP_IDX, country, { continueNext: false, pool }), 520);
      },
    });
  }
}

export function bindQuestEvents(ctx) {
  bindGlobalAndLobbyEvents(ctx);
  bindDailyEvents(ctx);
  bindTrailAndPickerEvents(ctx);
  bindGreetingEvents(ctx);
  bindEtiquetteAndGeoEvents(ctx);
  bindBossEvents(ctx);
}
