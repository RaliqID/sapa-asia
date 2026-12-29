import { ASIA_FACTS } from './asia-facts.mjs';
import { hasStaticAudioClip } from './audio-player.mjs';
import { bindStampHold, bindSwipeCard } from './quest-tactile.mjs';
import { PANORAMA_POINTS, getMaxUnlockedStopIdx } from './quest-scenery.mjs';
import {
  TIMED_ROUND_SEC,
  recordChallengeAttempt,
} from './quest-challenge.mjs';
import {
  BOSS_STOP_IDX, COUNTRY_RANKS, TOTAL_STOPS,
  getCountryStars, hasSystemVoice, isBossUnlocked, padPos, playSpeechWithRate, readQuestStore, writeQuestStore,
} from './quest-data.mjs';
import { buildCountryStops, buildStopStudyBrief } from './quest-stop-builder.mjs';
import { recordLearningEvent } from './nara-context-tracker.mjs';

function unlockNextOrEval(play, isLastRound) {
  if (!play || play.failed) return;
  if (isLastRound) {
    play.evalReady = false;
    play.solved = true;
  }
}

function resetRoundLock(play) {
  if (!play) return;
  play.roundLocked = false;
  play.roundCorrect = false;
  play.timeLeftSec = TIMED_ROUND_SEC;
  play.timedOut = false;
}

function speakOrChime(text, lang, rate, { speak, sfx }) {
  if (hasStaticAudioClip(text, lang) || hasSystemVoice(lang)) playSpeechWithRate(text, lang || 'en-US', rate, speak);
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
  const { root, state, country, pool, sfx, render, cleanupActiveMap, onOpenCountryInAtlas, startDailyChallenge, setArrivalKeyHandler, currentUserId, openStop } = ctx;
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
    if (play.noteOpen) root.querySelector('.qt-note-sheet [data-qt-close-note]')?.focus();
    else root.querySelector('[data-qt-toggle-note]')?.focus();
  });
  root.querySelectorAll('[data-qt-close-note]').forEach(el => el.addEventListener('click', e => {
    if (e.target !== el && !el.classList.contains('qt-icon-btn')) return;
    if (state.activePlay) {
      state.activePlay.noteOpen = false; sfx.tick(); render();
      root.querySelector('[data-qt-toggle-note]')?.focus();
    }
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
  root.querySelectorAll('[data-qt-toggle-timed]').forEach(btn => btn.addEventListener('click', () => {
    const uid = currentUserId();
    const store = readQuestStore(uid);
    store.rankedMode = btn.dataset.qtToggleTimed === 'timed';
    writeQuestStore(uid, store);
    sfx.tick();
    render();
  }));
  root.querySelectorAll('[data-qt-stop-retry]').forEach(btn => btn.addEventListener('click', () => {
    if (state.activePlay) openStop(state.activePlay.stopIdx, country, pool);
  }));
  root.querySelectorAll('[data-qt-ask-nara]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    const uid = currentUserId();
    for (const m of (play?.mistakesLog || []).slice(0, 3)) {
      recordLearningEvent(uid, {
        area: 'quest',
        countryId: country.id,
        kind: 'mistake',
        label: `Salah Pos ${padPos((play?.stopIdx ?? 0) + 1)} ${country.name}: ${m.kicker || 'Soal'}`,
        detail: `Tepatnya: ${m.expected}`,
      });
    }
    const stopNum = padPos((play?.stopIdx ?? 0) + 1);
    sfx.tick();
    cleanupActiveMap();
    state.activePlay = null;
    ctx.onAskNara?.(country.id, `Bantu evaluasi kesalahanku di Pos ${stopNum} ${country.name}`);
  }));
  root.querySelector('[data-qt-open-eval]')?.addEventListener('click', () => {
    if (state.activePlay && !state.activePlay.failed) {
      state.activePlay.evalReady = true;
      sfx.tick();
      render();
    }
  });
  bindLiveSearch(root, '[data-qt-lobby-search]', v => { state.lobbyQuery = v; }, render);
  root.querySelector('[data-qt-start-daily]')?.addEventListener('click', () => startDailyChallenge(pool));
  root.querySelector('[data-qt-enter-trail]')?.addEventListener('click', () => { sfx.tick(); state.screen = 'trail'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' }); });
  root.querySelector('[data-qt-arrival-speak]')?.addEventListener('click', () => { if (fact) speakOrChime(fact.script, fact.lang, 1, ctx); });

  const hasOpenModal = Boolean(state.celebrationModal || state.pickerOpen || state.materialDrawerOpen || state.activePlay?.noteOpen);
  if (hasOpenModal || (state.screen === 'arrival' && !state.activePlay)) {
    setArrivalKeyHandler(event => {
      if (event.key === 'Escape') {
        if (state.celebrationModal) {
          event.preventDefault(); sfx.tick(); state.celebrationModal = null; render(); return;
        }
        if (state.pickerOpen) {
          event.preventDefault(); sfx.tick(); state.pickerOpen = false; render();
          root.querySelector('[data-qt-open-picker]')?.focus(); return;
        }
        if (state.materialDrawerOpen) {
          event.preventDefault(); sfx.tick(); state.materialDrawerOpen = false; render();
          root.querySelector('[data-qt-open-materials]')?.focus(); return;
        }
        if (state.activePlay?.noteOpen) {
          event.preventDefault(); sfx.tick(); state.activePlay.noteOpen = false; render();
          root.querySelector('[data-qt-toggle-note]')?.focus(); return;
        }
        if (state.screen === 'arrival' && !state.activePlay) {
          if (event.target?.tagName === 'INPUT' || event.target?.tagName === 'TEXTAREA') return;
          event.preventDefault(); sfx.tick(); state.screen = 'lobby'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' });
        }
        return;
      }
      if (hasOpenModal) return;
      if (event.target?.tagName === 'INPUT' || event.target?.tagName === 'TEXTAREA') return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); sfx.tick(); state.screen = 'trail'; render(); window.scrollTo?.({ top: 0, behavior: 'auto' });
      }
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
    const rightOpt = r.options.find(o => o.correct);
    r.solved = true;
    if (opt.correct) {
      d.score += 1;
      r.feedback = `Tepat! "${r.reading}" adalah sapaan bahasa ${r.language} (${r.country.name}) yang berarti "${r.meaning}".`;
      sfx.correct(d.score || 1);
    } else {
      r.firstTry = false;
      r.feedback = `Jawaban terkunci. Yang tepat: ${rightOpt?.label || r.country.name} ("${r.reading}" · "${r.meaning}").`;
      sfx.wrong();
    }
    render();
  }));
  const handleDailyJudge = choice => {
    const d = state.activeDaily;
    const r = d?.rounds?.[d.roundIdx];
    if (!r || r.kind !== 'daily-etiquette' || r.solved) return;
    const correct = (choice === 'do') === r.shouldDo;
    r.verdict = correct ? 'right' : 'wrong';
    r.solved = true;
    if (correct) { d.score += 1; r.feedback = r.explain; sfx.correct(d.score || 1); }
    else { r.firstTry = false; r.feedback = `Jawaban terkunci. ${r.explain}`; sfx.wrong(); }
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
  root.querySelectorAll('[data-qt-open-materials]').forEach(b => b.addEventListener('click', () => {
    sfx.tick(); state.materialDrawerOpen = true; render();
    root.querySelector('.qt-material-drawer [data-qt-close-materials]')?.focus();
  }));
  root.querySelectorAll('[data-qt-close-materials]').forEach(b => b.addEventListener('click', () => {
    sfx.tick(); state.materialDrawerOpen = false; render();
    root.querySelector('[data-qt-open-materials]')?.focus();
  }));
  root.querySelectorAll('[data-qt-pan-dir]').forEach(b => b.addEventListener('click', () => getActiveDiorama()?.panBy?.((Number(b.dataset.qtPanDir) || 1) * 420)));
  root.querySelectorAll('[data-qt-node]').forEach(b => b.addEventListener('click', () => updateSelectedTrailNode(ctx, Number(b.dataset.qtNode))));
  root.querySelectorAll('[data-qt-play-stop]').forEach(b => b.addEventListener('click', e => openStop(Number(e.currentTarget.dataset.qtPlayStop), country, pool)));
  root.querySelector('[data-qt-back-trail]')?.addEventListener('click', () => { sfx.tick(); cleanupActiveMap(); state.activePlay = null; render(); window.scrollTo?.({ top: 0, behavior: 'auto' }); });
  root.querySelectorAll('[data-qt-claim-stop]').forEach(b => b.addEventListener('click', () => {
    if (state.activePlay && !state.activePlay.failed) completeStop(state.activePlay.stopIdx, country, { continueNext: b.dataset.qtClaimStop === 'next', pool });
  }));
}

function evaluateAssembleSlots(play, sfx) {
  play.assembleWrong = false;
  if (!play.slots.every(Boolean)) return;
  const built = play.slots.map(pid => play.tileDeck.find(t => t.id === pid)?.text || '');
  const correct = built.every((t, i) => t.toLowerCase() === play.targetTiles[i].toLowerCase());
  if (correct) {
    play.assembleSolved = true;
    recordChallengeAttempt(play, { roundKey: 'greet:assemble', correct: true, lockRound: true });
    if (!play.extraPhrase) unlockNextOrEval(play, true);
    sfx.correct(play.combo || 1);
  } else {
    play.assembleWrong = true;
    play.assembleAttempts = (play.assembleAttempts || 0) + 1;
    recordChallengeAttempt(play, {
      roundKey: `greet:assemble:${play.assembleAttempts}`,
      kicker: 'Susun Sapaan',
      prompt: 'Susun suku kata sapaan sesuai urutan yang benar',
      chosen: built.join(' '),
      expected: play.targetTiles.join(' '),
      explain: `Urutan tepat: "${play.targetTiles.join(' ')}"`,
      correct: false,
      lockRound: false,
    });
    sfx.wrong();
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
  if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved || play.failed) return;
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
    const ready = hasStaticAudioClip(script, lang) || hasSystemVoice(lang);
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
    if (!play || play.kind !== 'greeting' || play.listenSolved || play.failed) return;
    const idx = Number(b.dataset.qtGreetingOpt);
    const opt = play.options[idx];
    const rightOpt = play.options.find(o => o.correct);
    if (!opt) return;
    play.picked = idx;
    play.listenSolved = true;
    recordChallengeAttempt(play, {
      roundKey: 'greet:listen',
      kicker: 'Fase 1 · Dengar Sapaan',
      prompt: `Arti sapaan "${fact.reading}" (${fact.language})`,
      chosen: opt.label,
      expected: rightOpt?.label || fact.meaning,
      explain: `"${fact.reading}" berarti "${fact.meaning}".`,
      correct: Boolean(opt.correct),
    });
    if (opt.correct) sfx.correct(play.combo || 1); else sfx.wrong();
    render();
  }));
  root.querySelector('[data-qt-greeting-phase2]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (play?.kind === 'greeting' && !play.failed) {
      play.phase = 'assemble'; play.voiceFallbackNote = ''; resetRoundLock(play); markAnim('step'); sfx.tick(); render();
    }
  });
  root.querySelector('[data-qt-greeting-phase3]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (play?.kind === 'greeting' && play.extraPhrase && !play.failed) {
      play.phase = 'phrase2'; play.voiceFallbackNote = ''; resetRoundLock(play); markAnim('step'); sfx.tick(); render();
    }
  });

  let suppressClick = false;
  root.querySelectorAll('[data-qt-drag-tile]').forEach(tileEl => {
    tileEl.addEventListener('pointerdown', e => startTilePointerDrag(tileEl, e, { root, state, sfx, render, setSuppressClick: v => { suppressClick = v; } }));
    tileEl.addEventListener('keydown', e => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved || play.failed || tileEl.dataset.qtFromSlot === undefined) return;
      const from = Number(tileEl.dataset.qtFromSlot);
      const next = e.key === 'ArrowLeft' && from > 0 ? from - 1 : e.key === 'ArrowRight' && from < play.slots.length - 1 ? from + 1 : -1;
      if (next < 0) return;
      e.preventDefault(); [play.slots[next], play.slots[from]] = [play.slots[from], play.slots[next]];
      sfx.snap(); evaluateAssembleSlots(play, sfx); render(); root.querySelector(`[data-qt-from-slot="${next}"]`)?.focus();
    });
    tileEl.addEventListener('click', () => {
      const play = state.activePlay;
      if (suppressClick || !play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved || play.failed) return;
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
    if (!play || play.kind !== 'greeting' || play.assembleSolved || play.solved || play.failed) return;
    play.slots = play.targetTiles.map(() => null); play.assembleWrong = false; sfx.tick(); render();
  });
  root.querySelector('[data-qt-tile-hint]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'greeting' || play.assembleSolved || play.solved || play.failed) return;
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
    if (!play || play.kind !== 'greeting' || !play.extraPhrase || play.solved || play.failed) return;
    const idx = Number(b.dataset.qtPhrase2Opt);
    const opt = play.extraPhrase.options[idx];
    const rightOpt = play.extraPhrase.options.find(o => o.correct);
    if (!opt) return;
    play.phrase2Picked = idx;
    recordChallengeAttempt(play, {
      roundKey: 'greet:phrase2',
      kicker: 'Fase 3 · Frasa Harian',
      prompt: play.extraPhrase.promptOverride || `Arti "${play.extraPhrase.reading}"`,
      chosen: opt.label,
      expected: rightOpt?.label || play.extraPhrase.meaning,
      explain: play.extraPhrase.context || '',
      correct: Boolean(opt.correct),
    });
    if (opt.correct) sfx.correct(play.combo || 1); else sfx.wrong();
    unlockNextOrEval(play, true);
    render();
  }));
}

function bindEtiquetteAndGeoEvents(ctx) {
  const { root, state, sfx, render, markAnim } = ctx;
  const bindBestOption = (selector, kind, listKey, attrKey, kickerLabel) => {
    root.querySelectorAll(selector).forEach(btn => btn.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== kind || play.solved || play.failed) return;
      const item = play.scene[listKey].find(x => x.id === btn.dataset[attrKey]);
      const rightItem = play.scene[listKey].find(x => x.best);
      if (!item) return;
      play.picked = item.id;
      play.feedback = item.reaction;
      recordChallengeAttempt(play, {
        roundKey: `${kind}:main`,
        kicker: kickerLabel,
        prompt: play.scene.prompt,
        chosen: item.label,
        expected: rightItem?.label || '',
        explain: rightItem?.reaction || item.reaction,
        correct: Boolean(item.best),
      });
      if (item.best) sfx.correct(play.combo || 1); else sfx.wrong();
      unlockNextOrEval(play, true);
      render();
    }));
  };
  bindBestOption('[data-qt-chopstick]', 'chopsticks', 'zones', 'qtChopstick', 'Etika Sumpit');
  bindBestOption('[data-qt-wai]', 'wai-height', 'levels', 'qtWai', 'Etika Salam Wai');

  root.querySelectorAll('[data-qt-cup]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'cup-shake' || play.solved || play.failed) return;
    const action = btn.dataset.qtCup;
    if (action === 'shake') {
      play.shakes += 1; sfx.clink();
      if (play.shakes >= 3) {
        recordChallengeAttempt(play, { roundKey: 'cup:shake', correct: true });
        play.feedback = play.scene.reactionBest;
        unlockNextOrEval(play, true);
        sfx.correct(play.combo || 1);
      } else {
        play.feedback = `Goyangan ke-${play.shakes}: teruskan hingga 3 kali!`;
      }
    } else {
      play.feedback = action === 'flip' ? play.scene.reactionFlip : play.scene.reactionLeft;
      recordChallengeAttempt(play, {
        roundKey: `cup:err:${action}:${play.mistakes}`,
        kicker: 'Etika Qahwa',
        prompt: play.scene.prompt,
        chosen: action === 'flip' ? 'Balikkan Cangkir' : 'Serahkan Tangan Kiri',
        expected: 'Goyangkan cangkir finjan 3 kali dengan tangan kanan',
        explain: play.scene.reactionBest,
        correct: false,
        lockRound: false,
      });
      sfx.wrong();
    }
    render();
  }));
  root.querySelectorAll('[data-qt-twostep]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'two-step-action' || play.stepPassed || play.solved || play.failed) return;
    const curStep = play.scene.steps[play.stepIdx];
    const act = curStep.actions.find(a => a.id === btn.dataset.qtTwostep);
    const rightAct = curStep.actions.find(a => a.best);
    if (!act) return;
    play.picked = act.id; play.feedback = act.reaction;
    recordChallengeAttempt(play, {
      roundKey: `twostep:${play.stepIdx}`,
      kicker: curStep.badge,
      prompt: curStep.prompt,
      chosen: act.label,
      expected: rightAct?.label || '',
      explain: rightAct?.reaction || act.reaction,
      correct: Boolean(act.best),
    });
    if (act.best) sfx.correct(play.combo || 1); else sfx.wrong();
    if (!play.failed) {
      if (play.stepIdx + 1 >= play.scene.steps.length) unlockNextOrEval(play, true);
      else play.stepPassed = true;
    }
    render();
  }));
  root.querySelector('[data-qt-twostep-next]')?.addEventListener('click', () => {
    const p = state.activePlay;
    if (p?.kind === 'two-step-action' && !p.failed) {
      p.stepIdx += 1; p.picked = null; p.stepPassed = false; p.feedback = ''; resetRoundLock(p); markAnim('step'); sfx.tick(); render();
    }
  });
  const handleJudge = choice => {
    const play = state.activePlay;
    if (!play || play.kind !== 'etiquette-judge' || play.cardPassed || play.solved || play.failed) return;
    const cur = play.cards[play.cardIdx];
    const correct = (choice === 'do') === cur.shouldDo;
    play.verdict = correct ? 'right' : 'wrong';
    play.feedback = correct ? cur.explain : `Jawaban terkunci. ${cur.explain}`;
    recordChallengeAttempt(play, {
      roundKey: `judge:${play.cardIdx}`,
      kicker: cur.kicker || 'Uji Etika',
      prompt: cur.statement,
      chosen: choice === 'do' ? 'Santun (Lakukan)' : 'Pantang (Hindari)',
      expected: cur.shouldDo ? 'Santun (Lakukan)' : 'Pantang (Hindari)',
      explain: cur.explain,
      correct,
    });
    if (correct) sfx.correct(play.combo || 1); else sfx.wrong();
    if (!play.failed) {
      if (play.cardIdx + 1 >= play.cards.length) unlockNextOrEval(play, true);
      else play.cardPassed = true;
    }
    render();
  };
  root.querySelectorAll('[data-qt-judge]').forEach(b => b.addEventListener('click', () => handleJudge(b.dataset.qtJudge)));
  const swipeEl = root.querySelector('[data-qt-etiquette-swipe]');
  if (swipeEl && state.activePlay?.kind === 'etiquette-judge') {
    bindSwipeCard(swipeEl, { disabled: Boolean(state.activePlay.cardPassed || state.activePlay.solved || state.activePlay.failed), onChoose: handleJudge });
  }
  root.querySelector('[data-qt-judge-next]')?.addEventListener('click', () => {
    const p = state.activePlay;
    if (p?.kind === 'etiquette-judge' && !p.failed) {
      p.cardIdx += 1; p.verdict = null; p.cardPassed = false; p.feedback = ''; resetRoundLock(p); markAnim('step'); sfx.tick(); render();
    }
  });
  root.querySelectorAll('[data-qt-geo-opt]').forEach(btn => btn.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'geography' || play.solved || play.beatPassed || play.failed) return;
    const beat = play.beats[play.beatIdx];
    const idx = Number(btn.dataset.qtGeoOpt);
    const opt = beat.options[idx];
    const rightOpt = beat.options.find(o => o.correct);
    if (!opt) return;
    play.picked = idx;
    play.feedback = opt.correct ? beat.factLine : `Jawaban terkunci. Yang benar: "${rightOpt?.label || ''}". ${beat.factLine}`;
    recordChallengeAttempt(play, {
      roundKey: `geo:${play.beatIdx}`,
      kicker: beat.kicker,
      prompt: beat.title,
      chosen: opt.label,
      expected: rightOpt?.label || '',
      explain: beat.factLine,
      correct: Boolean(opt.correct),
    });
    if (opt.correct) sfx.correct(play.combo || 1); else sfx.wrong();
    if (!play.failed) {
      if (play.beatIdx + 1 >= play.beats.length) unlockNextOrEval(play, true);
      else play.beatPassed = true;
    }
    render();
  }));
  root.querySelector('[data-qt-geo-next]')?.addEventListener('click', () => {
    const p = state.activePlay;
    if (p?.kind === 'geography' && !p.failed) {
      p.beatIdx += 1; p.picked = null; p.beatPassed = false; p.feedback = ''; resetRoundLock(p); markAnim('step'); sfx.tick(); render();
    }
  });
}

function bindBossEvents(ctx) {
  const { root, state, country, pool, sfx, render, markAnim, openStop, completeStop, setSpeakTimer } = ctx;
  root.querySelector('[data-qt-bow-slider]')?.addEventListener('input', e => {
    const play = state.activePlay;
    if (!play || (play.kind !== 'bow' && !play.bowChallenge)) return;
    const val = Number(e.target.value);
    if (play.kind === 'bow') play.angle = val;
    else play.bowAngle = val;
    sfx.dialTick(val / 48);
    root.querySelector('.qt-bow-figure g')?.setAttribute('transform', `rotate(${val} 56 62)`);
    const deg = root.querySelector('#qt-bow-deg'); if (deg) deg.textContent = `${val}°`;
    const sub = root.querySelector('.qt-bow-readout small');
    if (sub) sub.textContent = val < 22 ? 'Eshaku (santai)' : val <= 37 ? 'Keirei (hormat formal)' : 'Saikeirei (sangat dalam)';
    const btn = root.querySelector('[data-qt-bow-submit]'); if (btn) btn.textContent = `Lakukan Bungkukan (${val}°)`;
  });
  root.querySelector('[data-qt-bow-submit]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.failed) return;
    const scene = play.kind === 'bow' ? play.scene : play.bowChallenge;
    const angle = play.kind === 'bow' ? play.angle : play.bowAngle;
    if (!scene || play.bowDone && play.kind === 'boss-passport') return;
    const ok = angle >= scene.minAngle && angle <= scene.maxAngle;
    const fb = ok ? scene.reactionBest : (angle < scene.minAngle ? scene.reactionLow : scene.reactionHigh);
    if (play.kind === 'bow') play.feedback = fb;
    else play.bowFeedback = fb;
    recordChallengeAttempt(play, {
      roundKey: 'boss:bow',
      kicker: 'Ujian Ojigi',
      prompt: scene.prompt,
      chosen: `${angle}°`,
      expected: `${scene.minAngle}°–${scene.maxAngle}° (Keirei)`,
      explain: scene.reactionBest,
      correct: ok,
    });
    if (ok) sfx.correct(play.combo || 1); else sfx.wrong();
    if (!play.failed) {
      if (play.kind === 'bow') unlockNextOrEval(play, true);
      else { play.bowDone = true; play.verified = true; play.feedback = `Semua verifikasi lolos! Tekan stempel kayu untuk mengesahkan paspor ${country.name}.`; }
    }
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
    const curQ = play.questions[play.qIdx];
    const opt = curQ?.options[idx];
    const rightOpt = curQ?.options.find(o => o.correct);
    if (!opt) return;
    play.picked = idx;
    play.feedback = opt.correct ? opt.reaction : `Jawaban terkunci (-1 Hati). Yang tepat: "${rightOpt?.label || ''}".`;
    recordChallengeAttempt(play, {
      roundKey: `boss:q${play.qIdx}`,
      kicker: curQ.kicker,
      prompt: curQ.prompt,
      chosen: opt.label,
      expected: rightOpt?.label || '',
      explain: rightOpt?.reaction || opt.reaction,
      correct: Boolean(opt.correct),
    });
    if (opt.correct) sfx.correct(play.combo || 1); else sfx.wrong();
    if (!play.failed) play.qPassed = true;
    render();
  }));
  root.querySelector('[data-qt-boss-next]')?.addEventListener('click', () => {
    const play = state.activePlay;
    if (!play || play.kind !== 'boss-passport' || !play.qPassed || play.failed) return;
    if (play.qIdx + 1 < play.questions.length) {
      play.qIdx += 1; play.picked = null; play.qPassed = false; play.feedback = ''; resetRoundLock(play);
    } else if (play.bowChallenge && !play.bowDone) {
      play.inBowPhase = true; play.qPassed = false; play.feedback = ''; resetRoundLock(play);
    } else {
      play.verified = true; play.qPassed = false; resetRoundLock(play);
      play.feedback = `Semua verifikasi lolos! Tekan stempel kayu untuk mengesahkan paspor ${country.name}.`;
    }
    markAnim('step'); sfx.tick(); render();
  });
  const stampBtn = root.querySelector('[data-qt-press-stamp]');
  if (stampBtn && state.activePlay?.kind === 'boss-passport' && !state.activePlay.stamped) {
    bindStampHold(stampBtn, {
      sfx,
      onStamp() {
        const play = state.activePlay;
        if (!play || play.kind !== 'boss-passport' || play.stamped || play.failed) return;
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
