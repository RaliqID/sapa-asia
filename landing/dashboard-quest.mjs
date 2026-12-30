import { onLocaleChange, profileDataBase } from './i18n.mjs';
import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import {
  DAILY_CHALLENGE_XP, buildDailySession, computeNextDailyStreak, renderDailyView,
} from './quest-daily.mjs';
import { attachZoomPanoramaController, getMaxUnlockedStopIdx } from './quest-scenery.mjs';
import {
  RANKED_TIMER_BONUS_XP,
  TIMED_ROUND_SEC,
  computeComboBonusXp,
  computeSpeedPace,
  recordChallengeAttempt,
} from './quest-challenge.mjs';
import {
  BOSS_STOP_IDX, COUNTRY_RANKS, DAILY_QUEST_GOAL, QUEST_SVG, TOTAL_STOPS,
  XP_COUNTRY_BONUS, XP_FLAWLESS_BONUS, XP_PER_STOP, createSfxEngine, escapeHtml,
  getCountryStars, getNextStopIdx, getQuestBonusXp, getQuestConqueredIds,
  isBossUnlocked, padPos, readQuestStore, resetQuestState, writeQuestStore,
} from './quest-data.mjs';
import { buildStopPlayState } from './quest-stop-builder.mjs';
import {
  renderArrivalView, renderCelebrationModal, renderLobbyView, renderPicker, renderTrailView,
} from './quest-views.mjs';
import { renderPlayView } from './quest-play-views.mjs';
import { mountDailyMap, mountPlayMap, runRouletteOverlay, spawnXpFloat } from './quest-maps.mjs';
import { bindQuestEvents } from './quest-events.mjs';
import { recordLearningEvent } from './nara-context-tracker.mjs';

export { getQuestBonusXp, getQuestConqueredIds, resetQuestState };

function renderCatalogStateShell(root, catalogError, onRetry) {
  if (catalogError) {
    root.innerHTML = `<div class="qt-shell qt-shell--state"><div class="qt-state-box">
      <h2>Katalog belum termuat</h2><p>${escapeHtml(catalogError)}</p>
      <button type="button" class="qt-btn-primary" data-qt-retry>Muat Ulang</button>
    </div></div>`;
    root.querySelector('[data-qt-retry]')?.addEventListener('click', onRetry);
    return;
  }
  root.innerHTML = `<div class="qt-shell qt-shell--state"><div class="qt-state-box">
    <div class="qt-spinner" aria-hidden="true"></div><p>Menyiapkan jalur ekspedisi 48 negara Asia...</p>
  </div></div>`;
}

function awardStopProgress({ store, stopIdx, country, play }) {
  const prevStars = getCountryStars(store, country.id);
  const isNewStar = !prevStars.includes(stopIdx);
  const nextStars = isNewStar ? [...prevStars, stopIdx].sort((a, b) => a - b) : prevStars;
  store.stars[country.id] = nextStars;

  const stopKey = `${country.id}-${stopIdx}`;
  if (!store.todayStops.includes(stopKey)) {
    store.todayStops = [...store.todayStops, stopKey];
    store.dailyStops[store.today] = store.todayStops;
  }

  const isFlawless = (Number.isFinite(play?.mistakes) ? play.mistakes : 0) === 0;
  const prevFlawless = Array.isArray(store.flawless[country.id]) ? store.flawless[country.id] : [];
  const isNewFlawless = isFlawless && !prevFlawless.includes(stopIdx);
  if (isNewFlawless) store.flawless[country.id] = [...prevFlawless, stopIdx].sort((a, b) => a - b);

  // Track cumulative accuracy, best combo, and timed clears for competitive Tier Rank.
  store.totalCorrect = (store.totalCorrect || 0) + (Number(play?.correctCount) || 0);
  store.totalAnswered = (store.totalAnswered || 0) + (Number(play?.answeredCount) || 0);
  const playBestCombo = Number.isFinite(play?.bestCombo) ? play.bestCombo : 0;
  store.bestCombo = Math.max(store.bestCombo || 0, playBestCombo);
  const timerBonusXp = play?.timedMode && !play?.failed && stopIdx > 0 ? RANKED_TIMER_BONUS_XP : 0;
  if (timerBonusXp > 0) store.rankedClears = (store.rankedClears || 0) + 1;

  const elapsedSec = Math.max(1, Math.floor(Number(play?.elapsedSec) || 1));
  const speedPace = computeSpeedPace(elapsedSec, { isBoss: stopIdx === BOSS_STOP_IDX });
  store.bestTimes ??= {};
  const countryTimes = store.bestTimes[country.id] && typeof store.bestTimes[country.id] === 'object'
    ? store.bestTimes[country.id]
    : {};
  const prevBest = Number.isFinite(countryTimes[stopIdx]) ? countryTimes[stopIdx] : null;
  const isNewRecord = prevBest === null || elapsedSec < prevBest;
  if (isNewRecord) {
    countryTimes[stopIdx] = elapsedSec;
    store.bestTimes[country.id] = countryTimes;
  }
  const speedBonusXp = isNewStar && !play?.failed ? speedPace.bonusXp : 0;

  const baseStopXp = stopIdx === BOSS_STOP_IDX ? XP_COUNTRY_BONUS : XP_PER_STOP;
  const comboBonusXp = isNewStar || isNewFlawless ? computeComboBonusXp(baseStopXp, playBestCombo) : 0;
  let awardedXp = (isNewStar && stopIdx < BOSS_STOP_IDX ? XP_PER_STOP : 0)
    + (isNewFlawless ? XP_FLAWLESS_BONUS : 0)
    + comboBonusXp
    + (isNewStar ? timerBonusXp : 0)
    + speedBonusXp;
  let isFullStamp = false;
  if (stopIdx === BOSS_STOP_IDX && isBossUnlocked(nextStars)) {
    const isNewConquer = !store.conquered.includes(country.id);
    const isNewToday = !store.todayCompleted.includes(country.id);
    if (isNewConquer) store.conquered = [...store.conquered, country.id];
    if (isNewToday) store.daily[store.today] = [...store.todayCompleted, country.id];
    if (isNewConquer || isNewToday) { awardedXp += XP_COUNTRY_BONUS; isFullStamp = true; }
    else if (isNewStar) awardedXp += XP_PER_STOP;
    store.totalRuns += 1;
  }
  if (awardedXp > 0) store.totalXp += awardedXp;
  return {
    nextStars, awardedXp, isFlawless, isFullStamp,
    flawlessBonusXp: isNewFlawless ? XP_FLAWLESS_BONUS : 0,
    countryFlawlessCount: (store.flawless[country.id] || []).length,
    playBestCombo,
    comboBonusXp,
    timerBonusXp,
    elapsedSec,
    speedPace,
    speedBonusXp,
    isNewRecord,
  };
}

function renderTrailTopbar(country, starsCount, pickerOpen, todayDone) {
  return `<header class="qt-bar">
    <div class="qt-bar-left">
      <button type="button" class="qt-back-lobby-btn" data-qt-go-lobby>${QUEST_SVG.back}<span>Balai Ekspedisi</span></button>
      <button type="button" class="qt-country-trigger" data-qt-open-picker aria-haspopup="dialog" aria-expanded="${pickerOpen ? 'true' : 'false'}">
        <span class="qt-country-trigger-name">${escapeHtml(country.name)}</span>
        <span class="qt-trigger-stars">${QUEST_SVG.star} ${starsCount}/${TOTAL_STOPS}</span>${QUEST_SVG.chevron}
      </button>
    </div>
    <div class="qt-bar-right">
      <span class="qt-stamp-pill ${todayDone >= DAILY_QUEST_GOAL ? 'is-complete' : ''}" title="Target harian 3 pos ekspedisi">Harian <strong>${todayDone}/${DAILY_QUEST_GOAL}</strong></span>
    </div>
  </header>`;
}

export function createDashboardQuest({
  root, getUserId, getCatalog, getSelectedCountryId, speak, onCountryChange, onXpEarned, onOpenCountryInAtlas, onOpenBasics, onStartTour, onAskNara,
}) {
  if (!root) {
    return { render: () => null, openCountry: () => null, getSummary: () => ({ completedToday: 0, totalMissions: DAILY_QUEST_GOAL, totalXp: 0 }), destroy: () => null };
  }

  const sfx = createSfxEngine();
  const caches = { cardDataCache: new Map(), basicsDataCache: new Map() };
  const pending = { card: new Map(), basics: new Map() };
  let fallbackCatalog = [], catalogLoading = false, catalogError = '';
  let activeMapCleanup = null, activeDiorama = null, speakTimer = 0, roundTimerId = 0, stopChronoId = 0, arrivalKeyHandler = null;

  const state = {
    screen: 'lobby', countryId: 'JPN', syncedInitial: false, arrivedCountries: new Set(),
    dossierTab: 'geo', materialDrawerOpen: false, treeAnimatedKey: '',
    lobbyRegion: 'Semua', lobbyQuery: '', pickerOpen: false, pickerRegion: 'Semua', pickerQuery: '',
    selectedStopIdx: 0, activePlay: null, activeDaily: null, justCelebrated: null, celebrationModal: null,
    rouletteRunning: false, lockedNotice: '', animKind: 'none', animKey: 0,
  };

  const markAnim = kind => { state.animKind = kind; state.animKey += 1; };
  const currentUserId = () => (typeof getUserId === 'function' ? getUserId() : 'guest');
  const getActiveCountry = pool => pool.find(c => c.id === state.countryId) || pool.find(c => c.id === 'JPN') || pool[0];

  const getPool = () => {
    const raw = typeof getCatalog === 'function' ? getCatalog() : [];
    const source = Array.isArray(raw) && raw.length ? raw : fallbackCatalog;
    return source.filter(i => i?.id && ASIA_FACTS[i.id]).map(i => ({
      id: i.id, name: i.name, region: i.region || 'Asia',
      lon: Number.isFinite(i.lon) ? i.lon : i.labelCoordinates?.[0],
      lat: Number.isFinite(i.lat) ? i.lat : i.labelCoordinates?.[1],
    }));
  };

  async function ensureFallbackCatalog() {
    if (getPool().length || catalogLoading) return;
    catalogLoading = true; catalogError = ''; render();
    try {
      const res = await fetch('/assets/geo/country-catalog.json');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      fallbackCatalog = Array.isArray(data?.countries) ? data.countries : Array.isArray(data) ? data : [];
    } catch {
      catalogError = 'Gagal memuat katalog 48 negara Asia. Periksa koneksi lalu coba lagi.';
    } finally { catalogLoading = false; render(); }
  }

  function fetchCountryJson(kind, countryId, url, parseFn) {
    const cache = kind === 'basics' ? caches.basicsDataCache : caches.cardDataCache;
    const pend = pending[kind];
    if (!countryId) return Promise.resolve(null);
    if (cache.has(countryId) && !cache.get(countryId)?.loading) return Promise.resolve(cache.get(countryId));
    if (pend.has(countryId)) return pend.get(countryId);
    if (kind === 'card') cache.set(countryId, { loading: true, photos: [] });
    const req = fetch(url)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        const res = parseFn(data);
        cache.set(countryId, res);
        if (state.countryId === countryId && state.screen === 'trail' && !state.activePlay) render();
        return res;
      })
      .catch(() => { const res = parseFn(null); cache.set(countryId, res); return res; })
      .finally(() => pend.delete(countryId));
    pend.set(countryId, req);
    return req;
  }

  const ensureCountryBasicsData = id => fetchCountryJson('basics', id, `${profileDataBase()}/basics/${id}.json`, d => (d && Array.isArray(d.subjects) ? d : null));
  const ensureCountryCardData = id => {
    void ensureCountryBasicsData(id);
    return fetchCountryJson('card', id, `${profileDataBase()}/data/${id}.json`, c => ({
      loading: false,
      photo: (c?.photo && typeof c.photo.src === 'string' && c.photo.src.startsWith('/landing/profile/')) ? c.photo : null,
      photos: Array.isArray(c?.photos) ? c.photos.filter(p => typeof p?.src === 'string' && p.src.startsWith('/landing/profile/')) : [],
    }));
  };

  onLocaleChange(() => {
    caches.basicsDataCache.clear();
    caches.cardDataCache.clear();
    if (state.countryId && !state.activePlay) {
      void ensureCountryCardData(state.countryId);
      render();
    }
  });

  const cleanupDiorama = () => { if (activeDiorama) { try { activeDiorama.dispose(); } catch { /* disposed */ } activeDiorama = null; } };
  const cleanupActiveMap = () => {
    cleanupDiorama();
    if (activeMapCleanup) { try { activeMapCleanup(); } catch { /* cleaned */ } activeMapCleanup = null; }
    if (speakTimer) { clearTimeout(speakTimer); speakTimer = 0; }
    if (roundTimerId) { clearInterval(roundTimerId); roundTimerId = 0; }
    if (stopChronoId) { clearInterval(stopChronoId); stopChronoId = 0; }
  };

  function syncChronoDom(play) {
    const pill = root.querySelector('[data-qt-chrono-pill]');
    if (!pill || !play) return;
    const pace = computeSpeedPace(play.elapsedSec || 0, { isBoss: play.stopIdx === BOSS_STOP_IDX });
    const paused = Boolean(play.noteOpen || document.hidden);
    pill.dataset.pace = pace.id;
    pill.dataset.paused = paused ? 'true' : 'false';
    const clk = pill.querySelector('[data-qt-chrono-clock]');
    if (clk) clk.textContent = pace.clock;
    const lbl = pill.querySelector('[data-qt-chrono-pace]');
    if (lbl) lbl.textContent = paused ? 'Jeda' : pace.label;
    const ring = pill.querySelector('[data-qt-chrono-ring]');
    if (ring) {
      const circ = 50.265;
      ring.setAttribute('stroke-dashoffset', String((circ * (1 - pace.ringPct / 100)).toFixed(2)));
    }
  }

  function startStopChronoIfActive() {
    if (stopChronoId) { clearInterval(stopChronoId); stopChronoId = 0; }
    const play = state.activePlay;
    if (!play || play.failed || play.solved || play.verified) return;
    syncChronoDom(play);
    stopChronoId = window.setInterval(() => {
      const cur = state.activePlay;
      if (!cur || cur.failed || cur.solved || cur.verified) {
        clearInterval(stopChronoId); stopChronoId = 0; return;
      }
      if (cur.noteOpen || document.hidden) {
        syncChronoDom(cur);
        return;
      }
      cur.elapsedSec = (Number(cur.elapsedSec) || 0) + 1;
      syncChronoDom(cur);
    }, 1000);
  }

  function startRoundTimerIfActive() {
    if (roundTimerId) { clearInterval(roundTimerId); roundTimerId = 0; }
    const play = state.activePlay;
    if (!play || !play.timedMode || play.stopIdx === 0 || play.failed || play.solved || play.verified || play.roundLocked) return;
    if (!Number.isFinite(play.timeLeftSec) || play.timeLeftSec <= 0) play.timeLeftSec = TIMED_ROUND_SEC;
    roundTimerId = window.setInterval(() => {
      const cur = state.activePlay;
      if (!cur || !cur.timedMode || cur.failed || cur.solved || cur.verified || cur.roundLocked) {
        clearInterval(roundTimerId); roundTimerId = 0; return;
      }
      if (cur.noteOpen || document.hidden) return;
      cur.timeLeftSec = Math.max(0, (cur.timeLeftSec ?? TIMED_ROUND_SEC) - 1);
      const chip = root.querySelector('[data-qt-timer-chip]');
      if (chip) {
        chip.classList.toggle('is-low', cur.timeLeftSec <= 5);
        const span = chip.querySelector('span');
        if (span) span.textContent = `${cur.timeLeftSec}d`;
      }
      if (cur.timeLeftSec <= 0) {
        clearInterval(roundTimerId); roundTimerId = 0;
        cur.timedOut = true;
        recordChallengeAttempt(cur, {
          roundKey: `timeout:${cur.stopIdx}:${cur.answeredCount}`,
          kicker: 'Batas Waktu Habis',
          prompt: 'Timer ronde 20 detik berakhir sebelum jawaban dipilih',
          chosen: 'Tidak sempat menjawab',
          expected: 'Jawab sebelum timer mencapai 0d',
          explain: 'Waktu habis dihitung salah dan mengurangi 1 hati.',
          correct: false,
        });
        if (cur.kind === 'greeting') {
          if (cur.phase === 'listen') cur.listenSolved = true;
          else if (cur.phase === 'assemble') cur.assembleSolved = true;
          else if (cur.phase === 'phrase2') cur.solved = true;
        } else if (cur.kind === 'geography') {
          if (cur.beatIdx + 1 >= cur.beats.length) cur.solved = true; else cur.beatPassed = true;
        } else if (cur.kind === 'etiquette-judge') {
          if (cur.cardIdx + 1 >= cur.cards.length) cur.solved = true; else cur.cardPassed = true;
        } else if (cur.kind === 'two-step-action') {
          if (cur.stepIdx + 1 >= cur.scene.steps.length) cur.solved = true; else cur.stepPassed = true;
        } else if (cur.kind === 'boss-passport' && cur.inBowPhase) {
          cur.bowDone = true; cur.verified = true;
        } else if (cur.kind === 'boss-passport' && !cur.inBowPhase) {
          cur.qPassed = true;
        } else {
          cur.solved = true;
        }
        cur.feedback = 'Waktu habis (-1 Hati)! Ronde terkunci.';
        sfx.wrong();
        render();
      }
    }, 1000);
  }
  const cleanupArrivalKey = () => { if (arrivalKeyHandler) { window.removeEventListener('keydown', arrivalKeyHandler); arrivalKeyHandler = null; } };

  function selectCountry(countryId, pool, { skipArrival = false } = {}) {
    if (!pool.some(c => c.id === countryId)) return;
    state.countryId = countryId; state.activePlay = null; state.activeDaily = null;
    state.materialDrawerOpen = false; state.justCelebrated = null; state.celebrationModal = null; state.lockedNotice = '';
    ensureCountryCardData(countryId);
    const uid = currentUserId();
    const store = readQuestStore(uid);
    store.lastCountryId = countryId;
    writeQuestStore(uid, store);
    onCountryChange?.(countryId);
    state.selectedStopIdx = getNextStopIdx(getCountryStars(store, countryId));
    const showArrival = !skipArrival && !state.arrivedCountries.has(countryId);
    state.arrivedCountries.add(countryId);
    state.screen = showArrival ? 'arrival' : 'trail';
    render(); window.scrollTo?.({ top: 0, behavior: 'auto' });
  }

  async function openStop(stopIdx, country, pool) {
    state.materialDrawerOpen = false;
    const doneStars = getCountryStars(readQuestStore(currentUserId()), country.id);
    const maxUnlocked = getMaxUnlockedStopIdx(doneStars);
    if (stopIdx > maxUnlocked) {
      state.lockedNotice = `Selesaikan Pos ${padPos(maxUnlocked + 1)} dulu untuk menyibak awan menuju Pos ${padPos(stopIdx + 1)}!`;
      state.selectedStopIdx = maxUnlocked; render(); return;
    }
    if (stopIdx === BOSS_STOP_IDX && !isBossUnlocked(doneStars)) {
      const req = Array.from({ length: BOSS_STOP_IDX }, (_, i) => i).filter(i => !doneStars.includes(i));
      state.lockedNotice = `Selesaikan ${req.map(i => `Pos ${padPos(i + 1)}`).join(', ')} lebih dulu untuk membuka Ujian Cap Paspor!`;
      state.selectedStopIdx = req[0] ?? 0; sfx.wrong(); render(); return;
    }
    cleanupActiveMap();
    state.justCelebrated = null; state.celebrationModal = null; state.lockedNotice = ''; state.selectedStopIdx = stopIdx;
    const [, basics] = await Promise.all([ensureCountryCardData(country.id), ensureCountryBasicsData(country.id)]);
    if (state.countryId !== country.id) return;
    const store = readQuestStore(currentUserId());
    state.activePlay = buildStopPlayState({ stopIdx, country, pool, basics, caches, timedMode: Boolean(store.rankedMode) });
    markAnim('stage'); sfx.tick(); render();
    window.scrollTo?.({ top: 0, behavior: 'auto' });
  }

  function completeStop(stopIdx, country, { continueNext = false, pool = [] } = {}) {
    const uid = currentUserId();
    const store = readQuestStore(uid);
    const res = awardStopProgress({ store, stopIdx, country, play: state.activePlay });
    writeQuestStore(uid, store);
    recordLearningEvent(uid, {
      area: 'quest',
      countryId: country.id,
      label: `Tuntas Pos ${padPos(stopIdx + 1)} ${country.name}`,
      detail: `${res.speedPace.clock} · ${res.speedPace.label}${res.isFlawless ? ' · Sempurna' : ''}`,
    });
    for (const m of (state.activePlay?.mistakesLog || []).slice(0, 2)) {
      recordLearningEvent(uid, {
        area: 'quest',
        countryId: country.id,
        kind: 'mistake',
        label: `Salah Pos ${padPos(stopIdx + 1)} ${country.name}: ${m.kicker || 'Soal'}`,
        detail: `Tepatnya: ${m.expected}`,
      });
    }
    if (res.awardedXp > 0 && typeof onXpEarned === 'function') {
      onXpEarned({
        countryId: country.id, missionId: `${country.id.toLowerCase()}-pos-${stopIdx + 1}`,
        title: res.isFullStamp ? `Stempel ${country.name}` : `${country.name} · Pos ${stopIdx + 1}`, conquered: store.conquered,
      });
    }
    cleanupActiveMap();
    state.activePlay = null; state.lockedNotice = ''; state.selectedStopIdx = getNextStopIdx(res.nextStars);
    state.justCelebrated = {
      stopIdx, countryName: country.name, countryId: country.id, starsCount: res.nextStars.length,
      xp: res.awardedXp, flawless: res.isFlawless, flawlessBonusXp: res.flawlessBonusXp, isFullStamp: res.isFullStamp,
      elapsedSec: res.elapsedSec, speedPace: res.speedPace, speedBonusXp: res.speedBonusXp, isNewRecord: res.isNewRecord,
    };
    if (stopIdx === BOSS_STOP_IDX) {
      state.celebrationModal = {
        countryId: country.id, countryName: country.name, xp: res.awardedXp || XP_COUNTRY_BONUS,
        rank: COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, res.nextStars.length)],
        starsCount: res.nextStars.length, flawlessCount: res.countryFlawlessCount,
        flawlessBoss: res.isFlawless, bestCombo: res.playBestCombo,
      };
      sfx.stamp(); render(); return;
    }
    sfx.correct();
    if (continueNext && pool.length && (stopIdx + 1 < BOSS_STOP_IDX || isBossUnlocked(res.nextStars))) {
      openStop(stopIdx + 1, country, pool); return;
    }
    render();
  }

  function startDailyChallenge(pool) {
    const session = buildDailySession(pool, readQuestStore(currentUserId()).today, ASIA_FACTS, getCountryPhoto);
    if (!session) return;
    cleanupActiveMap(); cleanupArrivalKey();
    state.activePlay = null; state.celebrationModal = null; state.pickerOpen = false;
    state.activeDaily = session; state.screen = 'daily'; sfx.tick(); render(); window.scrollTo?.({ top: 0, behavior: 'auto' });
  }

  function completeDailyChallenge(daily) {
    const uid = currentUserId();
    const store = readQuestStore(uid);
    const doneToday = Boolean(store.dailyChallenge?.completed && store.dailyChallenge?.dateKey === store.today);
    const awarded = doneToday ? 0 : DAILY_CHALLENGE_XP;
    daily.completed = true; daily.roundIdx = 3; daily.xpAwarded = awarded;
    store.dailyChallenge = {
      dateKey: store.today, completed: true,
      score: Math.max(daily.score, doneToday ? (store.dailyChallenge.score || 0) : 0),
      streak: computeNextDailyStreak(store.dailyChallenge, store.today), lastCompletedDate: store.today,
    };
    if (awarded > 0) { store.totalXp += awarded; store.totalRuns += 1; }
    writeQuestStore(uid, store);
    if (awarded > 0 && typeof onXpEarned === 'function') {
      onXpEarned({ countryId: daily.rounds[0]?.country?.id || 'JPN', missionId: `daily-${store.today}`, title: `Tantangan Harian (${daily.score}/3)`, conquered: store.conquered });
    }
    sfx.stamp(); render();
    if (awarded > 0) spawnXpFloat(awarded, 'Tantangan Harian');
  }

  function mountTrailRoute2D(country, store) {
    cleanupDiorama();
    const host = root.querySelector('[data-qt-route-host]');
    if (!host) return;
    const neighborNames = Object.fromEntries(getPool().map(i => [i.id, i.name]));
    activeDiorama = attachZoomPanoramaController(host, {
      countryId: country.id, countryName: country.name, region: country.region,
      capitalName: ASIA_FACTS[country.id]?.capital || '', capitalLon: country.lon, capitalLat: country.lat,
      neighborNames, doneStars: getCountryStars(store, country.id), selectedStopIdx: state.selectedStopIdx,
    });
  }

  function render() {
    cleanupActiveMap(); cleanupArrivalKey();
    const pool = getPool();
    if (!pool.length) {
      renderCatalogStateShell(root, catalogError, () => { catalogError = ''; ensureFallbackCatalog(); });
      if (!catalogError) ensureFallbackCatalog();
      return;
    }
    if (!state.syncedInitial) {
      state.syncedInitial = true;
      const sel = typeof getSelectedCountryId === 'function' ? getSelectedCountryId() : null;
      if (sel && pool.some(c => c.id === sel)) state.countryId = sel;
      state.selectedStopIdx = getNextStopIdx(getCountryStars(readQuestStore(currentUserId()), state.countryId));
    }

    const country = getActiveCountry(pool);
    if (state.screen === 'trail' || state.screen === 'arrival') ensureCountryCardData(country.id);
    const store = readQuestStore(currentUserId());
    const todayDone = Math.min(DAILY_QUEST_GOAL, Math.max(store.todayStops.length, store.todayCompleted.length * TOTAL_STOPS));
    const starsCount = getCountryStars(store, country.id).length;
    const isDaily = state.screen === 'daily' && Boolean(state.activeDaily);
    const isArrival = state.screen === 'arrival' && !state.activePlay;
    const isLobby = state.screen === 'lobby' && !state.activePlay && !isDaily;
    const isLocked = Boolean(state.activePlay || (!isLobby && !isArrival && !isDaily));
    const showTrailBar = !isLobby && !isArrival && !isDaily && !state.activePlay;
    const mainMode = (state.activePlay || isDaily || isArrival) ? 'qt-main--play' : isLobby ? 'qt-main--lobby' : 'qt-main--trail';
    const atlasSelectedId = typeof getSelectedCountryId === 'function' ? getSelectedCountryId() : null;

    const mainHtml = isDaily
      ? renderDailyView(state.activeDaily, { escapeHtml, svgs: QUEST_SVG, streak: store.dailyChallenge?.streak || 0, alreadyClaimedToday: Boolean(store.dailyChallenge?.completed && store.dailyChallenge?.dateKey === store.today) })
      : state.activePlay ? renderPlayView({ state, country, caches })
        : isLobby ? renderLobbyView({ state, pool, store, todayDone, atlasSelectedId })
          : isArrival ? renderArrivalView(country, store)
            : renderTrailView({ state, country, store, pool, caches, onOpenBasics });

    root.innerHTML = `<div class="qt-shell ${isLocked ? 'qt-shell--locked' : ''}">
      ${showTrailBar ? renderTrailTopbar(country, starsCount, state.pickerOpen, todayDone) : ''}
      <div class="qt-main ${mainMode}">${mainHtml}</div>
      ${renderPicker({ state, pool, store })}${renderCelebrationModal(state.celebrationModal, onOpenCountryInAtlas)}
    </div>`;

    state.animKind = 'none';
    bindQuestEvents({
      root, state, country, pool, caches, sfx, speak, render, markAnim,
      currentUserId, selectCountry, openStop, completeStop, cleanupActiveMap,
      startDailyChallenge, completeDailyChallenge, onOpenCountryInAtlas, onOpenBasics, onStartTour, onAskNara,
      getActiveDiorama: () => activeDiorama,
      runRoulette: p => runRouletteOverlay({ state, pool: p, store: readQuestStore(currentUserId()), sfx, onSelect: id => selectCountry(id, p) }),
      setSpeakTimer: (fn, ms) => { clearTimeout(speakTimer); speakTimer = window.setTimeout(fn, ms); },
      setArrivalKeyHandler: fn => { arrivalKeyHandler = fn; window.addEventListener('keydown', fn); },
    });
    if (state.justCelebrated?.xp > 0 && !state.activePlay && !state.celebrationModal && !isDaily) {
      spawnXpFloat(state.justCelebrated.xp, state.justCelebrated.flawless ? 'Sempurna!' : '');
    }
    if (isDaily && state.activeDaily?.rounds?.[state.activeDaily.roundIdx]?.kind === 'daily-map') {
      activeMapCleanup = mountDailyMap(root, { daily: state.activeDaily, pool, sfx });
    } else if (state.activePlay?.kind === 'map') {
      activeMapCleanup = mountPlayMap(root, { country, pool, play: state.activePlay, sfx });
    } else if (showTrailBar) {
      mountTrailRoute2D(country, store);
    }
    startStopChronoIfActive();
    startRoundTimerIfActive();
  }

  function openCountry(countryId) {
    if (!countryId) {
      cleanupActiveMap(); cleanupArrivalKey();
      state.screen = 'lobby'; state.activePlay = null; state.activeDaily = null; render(); return;
    }
    const pool = getPool();
    if (pool.length && pool.some(c => c.id === countryId)) { selectCountry(countryId, pool); return; }
    state.countryId = countryId; state.screen = 'trail'; state.activePlay = null; state.activeDaily = null;
    state.justCelebrated = null; state.celebrationModal = null; state.lockedNotice = '';
    ensureCountryCardData(countryId); render();
  }

  function ensureLobby() {
    if (state.screen === 'lobby' && !state.activePlay && !state.activeDaily && !state.pickerOpen && !state.celebrationModal) return;
    cleanupActiveMap(); cleanupArrivalKey();
    state.screen = 'lobby'; state.activePlay = null; state.activeDaily = null; state.pickerOpen = false; state.celebrationModal = null;
    render();
  }

  return {
    render, openCountry, ensureLobby,
    getSummary() {
      const store = readQuestStore(currentUserId());
      return {
        completedToday: Math.min(DAILY_QUEST_GOAL, Math.max(store.todayStops.length, store.todayCompleted.length * TOTAL_STOPS)),
        totalMissions: DAILY_QUEST_GOAL, totalXp: store.totalXp, conquered: store.conquered,
      };
    },
    destroy() { cleanupActiveMap(); cleanupArrivalKey(); },
  };
}
