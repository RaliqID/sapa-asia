import {
  addGlobeHuntSeenIds,
  getOfflineLeaderboard,
  readMiniState,
  readRouteState,
  saveDailyJourney,
  saveGlobeHuntDaily,
  savePopLadderDaily,
  saveSubmittedJourney,
  setPopPlayerName,
  setRoutePlayerName,
  submitOfflineLeaderboardEntry,
  updateGlobeHuntBestScore,
  updatePopBestStreak,
} from './storage.mjs';
import {
  buildJourneyShareText,
  checkHopRange,
  createInitialJourneyProgress,
  evaluateHuntGuess,
  evaluateJourney,
  evaluatePopLadder,
  formatPopPair,
  generateRandomJourney,
  getBestPopHint,
  getCityRank,
  getDailyGlobeHunt,
  getDailyJourney,
  getDailyPopLadder,
  getHuntRank,
  getJourneyRank,
  getRandomGlobeHunt,
  getRandomPopAnchor,
  getThermalBadge,
  getThermalColor,
  HUNT_CATEGORIES,
  scoreHuntRound,
} from './engines.mjs';
import {
  compassTextLabel,
  formatKm,
  formatPop,
  getLoadedData,
  snapToLandOrCoast,
  todayIso,
} from './data-loader.mjs';
import { recordCollectionReward } from './collection.mjs';
import { GlobeCanvas } from './globe.mjs';
import { iconHtml } from './icons.mjs';
import {
  playCompassHint,
  playFailure,
  playHop,
  playOutOfRange,
  playPinDrop,
  playThermalStep,
  playTick,
  playVictory,
  playWrong,
} from './sfx.mjs';
import { continentLabel, escapeHtml, huntCategoryLabel, renderOfflineBoardHtml, subregionLabel } from './shell.mjs';

function difficultyLabel(d) {
  return d === 'easy' ? 'Mudah' : d === 'medium' ? 'Sedang' : 'Sulit';
}

function thermalLabel(t) {
  const map = {
    ARRIVED: 'TIBA',
    SCORCHING: 'SANGAT PANAS',
    HOT: 'PANAS',
    WARM: 'HANGAT',
    COOL: 'DINGIN',
    FREEZING: 'BEKU',
    READY: 'SIAP',
  };
  return map[t] ?? 'SIAP';
}

function makeSparkIcon(bars, color) {
  return `<div class="inline-flex items-end gap-0.5" aria-hidden="true">${[1, 2, 3, 4, 5]
    .map(
      (b) =>
        `<span class="w-1.5 rounded-[2px]" style="height:${6 + b * 3}px;background:${
          b <= bars ? color : '#dcd6c6'
        }"></span>`
    )
    .join('')}</div>`;
}

// ===========================================================================
// 1. ROUTE HOP VIEW (GlobeSkip Flagship 5-Stop Relay)
// ===========================================================================
export class RouteHopView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.mode = 'daily'; // 'daily' | 'random'
    this.rulesMode = 'standard'; // 'standard' | 'challenge'
    this.railTab = 'stop'; // 'stop' | 'rank'
    this.journey = null;
    this.progressList = [];
    this.legIndex = 0;
    this.feedbackNotice = '';
    this.showCountriesCard = false;
    this.focusSeq = 1;
    this.rippleSeq = 0;
    this.jumpSeq = 0;
    this.lastRipple = null;
    this.lastJump = null;
    this.celebrateArrival = false;
    this.initDaily();
  }

  destroy() {
    this.globe?.destroy();
    this.globe = null;
    this.globeHost = null;
  }

  initDaily() {
    const data = getLoadedData();
    if (!data) return;
    const dateIso = todayIso();
    const { data: routeState } = readRouteState();
    const saved = routeState.dailyJourneys[dateIso];
    this.journey = getDailyJourney(dateIso, data);
    this.mode = 'daily';
    if (saved && Array.isArray(saved.legProgress) && saved.legProgress.length === this.journey.legs.length) {
      this.progressList = saved.legProgress.map((p, i) => ({
        waypoints: Array.isArray(p.waypoints) && p.waypoints.length
          ? p.waypoints
          : createInitialJourneyProgress(this.journey, data)[i].waypoints,
        directionHintUsed: Boolean(p.directionHintUsed),
        clueHintUsed: Boolean(p.clueHintUsed),
      }));
      this.rulesMode = saved.rulesMode || 'standard';
      const ev = evaluateJourney(this.journey, this.progressList, this.rulesMode, data);
      const firstOpen = ev.legEvaluations.findIndex((l) => !l.isArrived);
      this.legIndex = firstOpen >= 0 ? firstOpen : 0;
    } else {
      this.progressList = createInitialJourneyProgress(this.journey, data);
      this.legIndex = 0;
    }
    this.lastJump = null;
    this.focusCurrentLeg(true);
  }

  startRandom() {
    const data = getLoadedData();
    if (!data) return;
    this.mode = 'random';
    this.journey = generateRandomJourney(
      { excludeStartId: this.journey?.legs?.[0]?.startId },
      data
    );
    this.progressList = createInitialJourneyProgress(this.journey, data);
    this.legIndex = 0;
    this.feedbackNotice = '';
    this.celebrateArrival = false;
    this.lastJump = null;
    this.focusCurrentLeg(true);
    this.render();
  }

  focusCurrentLeg(resetZoom = false) {
    if (!this.journey) return;
    const ev = evaluateJourney(this.journey, this.progressList, this.rulesMode);
    const cur = ev.legEvaluations[this.legIndex];
    if (!cur) return;
    this.focusSeq += 1;
    this.focusTarget = {
      lat: cur.currentCoord.lat,
      lon: cur.currentCoord.lon,
      zoom: resetZoom ? 1.55 : undefined,
      seq: this.focusSeq,
    };
  }

  persistIfDaily(ev) {
    if (this.mode !== 'daily') return;
    const dateIso = todayIso();
    saveDailyJourney(dateIso, {
      dateIso,
      dayNumber: this.journey.dayNumber,
      rulesMode: this.rulesMode,
      legProgress: this.progressList,
      completed: ev.isJourneyComplete,
      totalDistanceKm: ev.totalDistanceKm,
      overallEfficiencyPct: ev.overallEfficiencyPct,
      totalHopsCount: ev.totalHopsCount,
    });
    if (ev.isJourneyComplete) {
      const targetIds = ev.legEvaluations.map((l) => l.targetCity.code);
      for (const l of ev.legEvaluations) {
        const c = getLoadedData()?.countryByCode.get(l.targetCity.code);
        if (c) {
          recordCollectionReward({
            source: 'globeskip',
            countryId: c.id,
            isDaily: true,
            completedRun: c.id === getLoadedData()?.countryByCode.get(targetIds[targetIds.length - 1])?.id,
            eventKey: `globeskip:${dateIso}:${l.ride.id}`,
            statDelta: {
              routeHopArrivals: 1,
              routeHopBlindArrivals: l.hopCount <= 2 ? 1 : 0,
              totalDistanceKm: l.distanceHoppedKm,
            },
          });
        }
      }
    }
  }

  handleGlobeClick(lat, lon) {
    if (!this.journey) return;
    const ev = evaluateJourney(this.journey, this.progressList, this.rulesMode);
    const cur = ev.legEvaluations[this.legIndex];
    if (!cur || cur.isArrived) return;

    const snapped = snapToLandOrCoast(lat, lon);
    const dest = snapped.snapped ? { lat: snapped.lat, lon: snapped.lon } : { lat, lon };
    const range = checkHopRange(cur.currentCoord, dest, cur.maxHopKm);
    if (!range.withinRange) {
      playOutOfRange();
      this.feedbackNotice = `Di luar jangkauan! ${formatKm(range.distanceKm)} melebihi batas lompat ${formatKm(cur.maxHopKm)}.`;
      this.rippleSeq += 1;
      this.lastRipple = { lat: dest.lat, lon: dest.lon, color: '#ff3344', seq: this.rippleSeq };
      this.render();
      return;
    }

    const legProg = this.progressList[this.legIndex];
    legProg.waypoints.push(dest);
    this.feedbackNotice = '';
    this.jumpSeq += 1;
    this.lastJump = { from: cur.currentCoord, to: dest, seq: this.jumpSeq };

    const nextEv = evaluateJourney(this.journey, this.progressList, this.rulesMode);
    const nextCur = nextEv.legEvaluations[this.legIndex];
    this.rippleSeq += 1;
    this.lastRipple = {
      lat: nextCur.currentCoord.lat,
      lon: nextCur.currentCoord.lon,
      color: getThermalColor(nextCur.lastLeg?.thermal || 'COOL'),
      seq: this.rippleSeq,
    };

    if (nextCur.isArrived) {
      this.celebrateArrival = true;
      if (nextEv.isJourneyComplete) playVictory();
      else playHop();
      const targetCountry = getLoadedData()?.countryByCode.get(nextCur.targetCity.code);
      if (targetCountry) {
        recordCollectionReward({
          source: 'globeskip',
          countryId: targetCountry.id,
          isDaily: this.mode === 'daily',
          completedRun: this.mode === 'daily' && nextEv.isJourneyComplete,
          eventKey: `${this.mode}:globeskip:${this.journey.id}:${nextCur.ride.id}`,
          statDelta: { routeHopArrivals: 1, totalDistanceKm: nextCur.distanceHoppedKm },
        });
      }
      // Auto-focus next unfinished leg if not last
      if (!nextEv.isJourneyComplete) {
        const nextIdx = nextEv.legEvaluations.findIndex((l) => !l.isArrived);
        if (nextIdx >= 0 && nextIdx !== this.legIndex) {
          this.feedbackNotice = `Tiba di ${nextCur.targetCity.name}! Lompat ke Pos ${nextIdx + 1} saat siap.`;
        }
      }
    } else {
      this.celebrateArrival = false;
      playThermalStep(nextCur.lastLeg?.thermal);
    }

    this.focusSeq += 1;
    this.focusTarget = {
      lat: nextCur.currentCoord.lat,
      lon: nextCur.currentCoord.lon,
      seq: this.focusSeq,
    };
    this.persistIfDaily(nextEv);
    this.render();
  }

  buildGlobeOpts(ev, cur) {
    const data = getLoadedData();
    const pins = [];
    const arcs = [];
    const highlightedCountries = {};
    for (const c of cur.countriesCrossed) {
      const mc = data?.countryByCode.get(c.code);
      if (mc) highlightedCountries[mc.id] = 'visited';
    }
    if (cur.isArrived) {
      const tc = data?.countryByCode.get(cur.targetCity.code);
      if (tc) highlightedCountries[tc.id] = 'correct';
    }

    pins.push({
      id: 'start',
      lat: cur.startCity.lat,
      lon: cur.startCity.lon,
      color: '#0b0b0b',
      textColor: '#fffdf5',
      size: 6,
      label: cur.startCity.name,
    });
    if (cur.isArrived) {
      pins.push({
        id: 'target',
        lat: cur.targetCity.lat,
        lon: cur.targetCity.lon,
        color: '#10b25a',
        size: 8,
        label: cur.targetCity.name,
      });
    }

    cur.legs.forEach((leg, i) => {
      const col = getThermalColor(leg.thermal);
      arcs.push({
        id: `leg-${this.legIndex}-${i}`,
        from: leg.from,
        to: leg.to,
        color: col,
        dashed: leg.isFerry,
      });
      if (!cur.isArrived || i < cur.legs.length - 1) {
        pins.push({
          id: `wp-${i}`,
          lat: leg.to.lat,
          lon: leg.to.lon,
          color: col,
          size: 4.5,
        });
      }
    });

    const rings = cur.isArrived
      ? []
      : [
          {
            id: 'hop-range',
            lat: cur.currentCoord.lat,
            lon: cur.currentCoord.lon,
            radiusKm: cur.maxHopKm,
            color: '#ffe600',
          },
        ];

    return {
      theme: 'quiz',
      pins,
      arcs,
      rings,
      highlightedCountries,
      explorer: {
        lat: cur.currentCoord.lat,
        lon: cur.currentCoord.lon,
        celebrating: this.celebrateArrival || ev.isJourneyComplete,
        jumpSeq: this.jumpSeq,
        from: this.lastJump?.from,
        to: this.lastJump?.to,
      },
      ripple: this.lastRipple,
      focusTarget: this.focusTarget,
      interactiveClick: !cur.isArrived,
      heightClass: 'h-[440px] sm:h-[520px]',
      ariaLabel: 'Globe interaktif 3D Lompat Rute',
      dataTest: 'simple-globe-canvas',
    };
  }

  render() {
    const data = getLoadedData();
    if (!data || !this.journey) return;
    const ev = evaluateJourney(this.journey, this.progressList, this.rulesMode, data);
    const cur = ev.legEvaluations[this.legIndex] ?? ev.legEvaluations[0];
    const badge = getThermalBadge(cur.lastLeg ?? { thermal: 'COOL', delta: 'SAME' });
    const rank = getJourneyRank(ev);
    const dateIso = todayIso();
    const { data: routeState } = readRouteState();
    const board = getOfflineLeaderboard('route-hop', dateIso, {
      baseDirectKm: this.journey.totalDirectKm,
    });
    const submittedRecord = routeState.submittedJourneys[dateIso];
    const legProg = this.progressList[this.legIndex];

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    this.root.innerHTML = `
      <main class="flex-1" data-test="moto-route-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3 py-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="gt-chip gt-chip-voltage text-[10px]" data-test="journey-mode-badge">
                ${this.mode === 'daily' ? `HARIAN #${this.journey.dayNumber}` : 'RELAY ACAK BEBAS'}
              </span>
              <h1 class="gt-display text-2xl leading-none text-[#0b0b0b] sm:text-3xl" data-test="ride-route-title">
                ${escapeHtml(cur.startCity.name)} → ${escapeHtml(cur.targetCity.name)}
              </h1>
              <span class="gt-chip bg-[#f4efe2] text-[10px]">${difficultyLabel(cur.ride.difficulty)} · MAKS ${formatKm(cur.maxHopKm)}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              ${
                this.mode === 'random'
                  ? `<button type="button" data-gs-rh-action="daily" data-test="back-to-daily-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-2.5 py-1 text-xs text-[#0b0b0b]">Relay Harian</button>`
                  : `<button type="button" data-gs-rh-action="random" data-test="sidebar-new-route-btn" class="gt-btn gt-btn-sm bg-[#fffdf5] px-2.5 py-1 text-xs text-[#0b0b0b]">Rute Acak Baru</button>`
              }
              <button type="button" data-gs-rh-action="rules" class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.rulesMode === 'challenge' ? 'bg-[#0b0b0b] text-[#ffe600]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                ${this.rulesMode === 'challenge' ? 'Aturan Tantangan' : 'Aturan Standar'}
              </button>
            </div>
          </div>

          <div class="mb-3 flex flex-wrap items-center gap-1.5" data-test="journey-stepper">
            ${ev.legEvaluations
              .map((l, i) => {
                const active = i === this.legIndex;
                return `<button type="button" data-gs-rh-leg="${i}"
                  class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    active
                      ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b] shadow-[2px_2px_0_0_#0b0b0b]'
                      : l.isArrived
                      ? 'bg-[#edf9f2] text-[#10b25a]'
                      : 'border-[#0b0b0b]/40 bg-[#fffdf5] text-[#555249] hover:bg-[#ffe600]'
                  }" style="${!active && l.isArrived ? 'border-color:#10b25a;' : ''}">
                  Pos ${i + 1}: ${escapeHtml(l.targetCity.name)} ${l.isArrived ? '✓' : `(${difficultyLabel(l.ride.difficulty)})`}
                </button>`;
              })
              .join('')}
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-7 flex flex-col gap-3">
              <div class="gt-card relative overflow-hidden bg-[#f4efe2]">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#0b0b0b] bg-[#fffdf5] px-3 py-2" data-test="mobile-mission-bar">
                  <div class="flex items-center gap-2">
                    <span class="gt-mono text-xs font-bold text-[#0b0b0b]" data-test="metric-distance">${formatKm(ev.totalDistanceKm)}</span>
                    <span class="gt-mono text-[11px] text-[#7a776e]" data-test="metric-hops">· ${ev.totalHopsCount} lompatan · ${ev.completedLegsCount}/5 pos</span>
                  </div>
                  <div class="flex items-center gap-2" data-test="live-radar-cue">
                    ${
                      cur.legs.length > 0
                        ? `<span class="gt-chip text-[10px]" style="background:${badge.badgeBg};color:${badge.badgeText}" data-test="mobile-radar-pill">
                            ${thermalLabel(cur.lastLeg?.thermal || 'READY')} · ${badge.trend}
                          </span>`
                        : `<span class="gt-chip gt-chip-voltage text-[10px]" data-test="first-hop-cue">KLIK DI DALAM CINCIN KUNING UNTUK LOMPAT</span>`
                    }
                  </div>
                </div>
                <div id="gs-rh-globe-slot"></div>
              </div>

              ${
                this.feedbackNotice
                  ? `<div class="rounded-[10px] border border-[#0b0b0b] bg-[#ffe600] px-3 py-2 gt-mono text-xs font-bold text-[#0b0b0b]" data-test="feedback-notice">${escapeHtml(this.feedbackNotice)}</div>`
                  : ''
              }
            </div>

            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="gt-card bg-[#fffdf5] p-4">
                <div class="mb-3 flex items-center gap-2 border-b border-dashed border-[#0b0b0b] pb-2.5">
                  <button type="button" data-gs-rh-tab="stop" data-test="rail-tab-stop"
                    class="gt-btn gt-btn-sm px-3 py-1 text-xs ${this.railTab === 'stop' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                    Pos Saat Ini
                  </button>
                  <button type="button" data-gs-rh-tab="rank" data-test="rail-tab-rank"
                    class="gt-btn gt-btn-sm px-3 py-1 text-xs ${this.railTab === 'rank' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                    Klasemen
                  </button>
                  <span class="gt-mono ml-auto text-[11px] font-bold text-[#555249]" data-test="rider-stats-hud">
                    ${routeState.stats.currentStreak} hari beruntun
                  </span>
                </div>

                ${
                  this.railTab === 'rank'
                    ? renderOfflineBoardHtml({
                        board,
                        title: `Peringkat Relay Harian #${this.journey.dayNumber}`,
                        scoreFormatter: (r) => formatKm(r.score),
                        canSubmit: this.mode === 'daily' && ev.isJourneyComplete,
                        playerName: routeState.playerName,
                        submitDataTestPrefix: 'rh',
                      })
                    : `
                      ${
                        ev.isJourneyComplete
                          ? `<div class="mb-3 rounded-[12px] border-2 border-[#0b0b0b] bg-[#edf9f2] p-3.5" data-test="victory-panel">
                              <div class="flex items-center justify-between gap-2">
                                <span class="gt-chip gt-chip-mint text-[10px]">RELAY 5/5 SELESAI · PERINGKAT ${rank.tier}</span>
                                <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${ev.overallEfficiencyPct}% EFISIENSI</span>
                              </div>
                              <p class="gt-display mt-1 text-3xl leading-none text-[#0b0b0b]">${escapeHtml(rank.label)} · ${formatKm(ev.totalDistanceKm)}</p>
                              <div class="mt-3 flex flex-wrap gap-2">
                                <button type="button" data-gs-rh-action="share" data-test="sidebar-share-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                                  ${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan Tiket
                                </button>
                                <button type="button" data-gs-rh-action="random" data-test="sidebar-replay-btn" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b]">
                                  Main Relay Acak
                                </button>
                              </div>
                            </div>`
                          : ''
                      }

                      <div class="rounded-[12px] border border-[#0b0b0b] bg-[#f4efe2] p-3.5" data-test="roadside-postcard">
                        <div class="flex items-start justify-between gap-2">
                          <div>
                            <span class="gt-mono text-[11px] font-medium text-[#7a776e]">Lokasi saat ini</span>
                            <h2 class="gt-display text-2xl leading-none text-[#0b0b0b]" data-test="current-city-title">${escapeHtml(cur.currentPlace.title)}</h2>
                          </div>
                          ${
                            cur.isArrived
                              ? `<span class="gt-chip gt-chip-mint text-[11px]" data-test="arrival-celebration-cue">Tiba</span>`
                              : cur.inTargetCountry
                              ? `<span class="gt-chip gt-chip-voltage text-[11px]" data-test="in-target-country-banner">Di negara tujuan</span>`
                              : ''
                          }
                        </div>
                        <p class="gt-prose mt-1.5 text-xs text-[#4a4843]" data-test="current-city-highlight">${escapeHtml(cur.currentPlace.highlight)}</p>

                        <div class="mt-3 flex items-center justify-between gap-2 border-t border-[#0b0b0b]/20 pt-2.5" data-test="thermal-feedback">
                          <div class="flex items-center gap-2" data-test="radar-signal-bars">
                            ${makeSparkIcon(badge.bars, badge.barColor)}
                            <span class="gt-mono text-xs font-bold" style="color:${badge.badgeText}">${badge.strengthLabel} · ${badge.trend}</span>
                          </div>
                          <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${cur.isArrived ? '0 km' : `${cur.hopCount} lompatan`}</span>
                        </div>

                        ${
                          cur.isArrived && !ev.isJourneyComplete
                            ? `<button type="button" data-gs-rh-action="next-leg" class="gt-btn gt-btn-sm mt-3 w-full justify-center bg-[#10b25a] py-2 text-xs text-[#fffdf5]">
                                Lanjut ke Pos Berikutnya
                              </button>`
                            : ''
                        }
                      </div>

                      <div class="mt-3 rounded-[12px] border border-[#0b0b0b]/25 bg-[#fffdf5] p-3" data-test="roadside-hints">
                        <div class="flex items-center justify-between gap-2 mb-2">
                          <span class="gt-mono text-xs font-bold text-[#0b0b0b]">Alat bantu navigasi</span>
                          <button type="button" data-gs-rh-action="undo" ${legProg.waypoints.length <= 1 || cur.isArrived ? 'disabled' : ''} class="gt-mono cursor-pointer text-[11px] font-bold text-[#555249] underline disabled:opacity-40">
                            Batalkan Lompatan Terakhir
                          </button>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                          <button type="button" data-gs-rh-action="hint-dir" data-test="hint-direction-btn" ${legProg.directionHintUsed || cur.isArrived ? 'disabled' : ''}
                            class="gt-btn gt-btn-sm justify-center bg-[#f4efe2] px-2 py-1.5 text-[11px] text-[#0b0b0b] disabled:opacity-50">
                            Kompas (+${formatKm(cur.directionHintCostKm)})
                          </button>
                          <button type="button" data-gs-rh-action="hint-clue" data-test="hint-clue-btn" ${legProg.clueHintUsed || cur.isArrived ? 'disabled' : ''}
                            class="gt-btn gt-btn-sm justify-center bg-[#f4efe2] px-2 py-1.5 text-[11px] text-[#0b0b0b] disabled:opacity-50">
                            Petunjuk Kota (+${formatKm(cur.clueHintCostKm)})
                          </button>
                        </div>
                        ${
                          legProg.directionHintUsed
                            ? `<p class="gt-mono mt-2 rounded-[8px] bg-[#ffe600]/40 px-2.5 py-1.5 text-xs font-bold text-[#0b0b0b]" data-test="direction-hint-result">
                                Kompas: Arah ${compassTextLabel(cur.compassDirection)} (${Math.round(cur.bearingDeg)}°) · ~${formatKm(cur.distToTargetKm)} lagi
                              </p>`
                            : ''
                        }
                        ${
                          legProg.clueHintUsed
                            ? `<p class="gt-prose mt-2 rounded-[8px] bg-[#eef3ff] px-2.5 py-1.5 text-xs text-[#0b0b0b]" data-test="clue-hint-result">
                                Petunjuk: ${escapeHtml(cur.targetCity.highlight)}
                              </p>`
                            : ''
                        }
                      </div>

                      <div class="mt-3 rounded-[12px] border border-[#0b0b0b]/25 bg-[#fffdf5] p-3" data-test="countries-crossed-card">
                        <button type="button" data-gs-rh-action="toggle-countries" data-test="toggle-countries-card" class="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent p-0">
                          <span class="gt-mono text-xs font-bold text-[#0b0b0b]">Negara Dilalui (${ev.uniqueCountriesCount})</span>
                          <span class="gt-mono text-[10px] text-[#7a776e]">${this.showCountriesCard ? 'Sembunyikan' : 'Tampilkan'}</span>
                        </button>
                        ${
                          this.showCountriesCard
                            ? `<div class="mt-2 flex flex-wrap gap-1">
                                ${ev.uniqueCountries
                                  .map((c) => `<span class="gt-chip bg-[#f4efe2] text-[10px]">${escapeHtml(c.name)}</span>`)
                                  .join('')}
                              </div>`
                            : ''
                        }
                      </div>

                      ${
                        submittedRecord
                          ? `<p class="gt-mono mt-2 text-[11px] font-bold text-[#10b25a]" data-test="rail-rank-peek">
                              Tercatat di Klasemen Offline sebagai ${escapeHtml(submittedRecord.playerName)}
                            </p>`
                          : ''
                      }
                    `
                }
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-rh-globe-slot');
    const opts = this.buildGlobeOpts(ev, cur);
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(opts);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...opts,
        onClickGlobe: ({ lat, lon }) => this.handleGlobeClick(lat, lon),
      });
    }

    this.bindEvents(ev, cur);
  }

  bindEvents(ev) {
    this.root.querySelectorAll('[data-gs-rh-leg]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.legIndex = Number(b.dataset.gsRhLeg);
        this.celebrateArrival = false;
        this.feedbackNotice = '';
        this.lastJump = null;
        this.focusCurrentLeg(true);
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-rh-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.railTab = b.dataset.gsRhTab;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-rh-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsRhAction;
        if (act === 'random') {
          playTick();
          this.startRandom();
        } else if (act === 'daily') {
          playTick();
          this.initDaily();
          this.render();
        } else if (act === 'rules') {
          playTick();
          this.rulesMode = this.rulesMode === 'standard' ? 'challenge' : 'standard';
          this.render();
        } else if (act === 'toggle-countries') {
          playTick();
          this.showCountriesCard = !this.showCountriesCard;
          this.render();
        } else if (act === 'next-leg') {
          playTick();
          const nextIdx = ev.legEvaluations.findIndex((l) => !l.isArrived);
          if (nextIdx >= 0) {
            this.legIndex = nextIdx;
            this.celebrateArrival = false;
            this.feedbackNotice = '';
            this.lastJump = null;
            this.focusCurrentLeg(true);
            this.render();
          }
        } else if (act === 'undo') {
          const lp = this.progressList[this.legIndex];
          if (lp.waypoints.length > 1) {
            playTick();
            lp.waypoints.pop();
            this.feedbackNotice = '';
            this.lastJump = null;
            this.focusCurrentLeg(false);
            this.persistIfDaily(evaluateJourney(this.journey, this.progressList, this.rulesMode));
            this.render();
          }
        } else if (act === 'hint-dir') {
          playCompassHint();
          this.progressList[this.legIndex].directionHintUsed = true;
          this.persistIfDaily(evaluateJourney(this.journey, this.progressList, this.rulesMode));
          this.render();
        } else if (act === 'hint-clue') {
          playCompassHint();
          this.progressList[this.legIndex].clueHintUsed = true;
          this.persistIfDaily(evaluateJourney(this.journey, this.progressList, this.rulesMode));
          this.render();
        } else if (act === 'share') {
          playTick();
          const rank = getJourneyRank(ev);
          const text = buildJourneyShareText({
            title: this.mode === 'daily' ? `Harian #${this.journey.dayNumber}` : 'Relay Acak',
            evaluation: ev,
            rankNumber: null,
          });
          this.openShare(
            {
              gameSlug: 'route-hop',
              gameLabel: 'Lompat Rute',
              editionLabel: this.mode === 'daily' ? `HARIAN #${this.journey.dayNumber}` : 'ACAK',
              eyebrow: 'RELAY DUNIA 5 POS',
              headline: `${ev.legEvaluations[0].startCity.name} → ${ev.legEvaluations[4].targetCity.name}`,
              scoreValue: formatKm(ev.totalDistanceKm),
              subline: `Peringkat ${rank.tier} (${rank.label}) · ${ev.overallEfficiencyPct}% efisiensi garis lurus`,
              stats: [
                { label: 'Total Lompatan', value: String(ev.totalHopsCount) },
                { label: 'Negara', value: String(ev.uniqueCountriesCount) },
                { label: 'Petunjuk Dipakai', value: String(ev.totalHintsUsed) },
              ],
              stubBadge: `PERINGKAT ${rank.tier}`,
              celebrating: true,
            },
            text
          );
        }
      });
    });

    const lbForm = this.root.querySelector('[data-gs-lb-form]');
    lbForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = lbForm.querySelector('input');
      const name = (input?.value || '').trim() || 'Penjelajah';
      setRoutePlayerName(name);
      const dateIso = todayIso();
      submitOfflineLeaderboardEntry('route-hop', dateIso, {
        playerName: name,
        score: ev.totalDistanceKm,
        secondary: `${ev.overallEfficiencyPct}% efisiensi · ${ev.totalHopsCount} lompatan`,
        sortValue: ev.totalDistanceKm,
      });
      saveSubmittedJourney(dateIso, { playerName: name, totalDistanceKm: ev.totalDistanceKm });
      playTick();
      this.render();
    });
  }
}

// ===========================================================================
// 2. GLOBE HUNT TRIVIA VIEW
// ===========================================================================
export class GlobeHuntView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.mode = 'daily';
    this.category = 'All';
    this.questions = [];
    this.dayNumber = 0;
    this.roundIndex = 0;
    this.roundsState = []; // { guesses: [], hintUsed: false, solved: false, finished: false, score: 0 }
    this.notice = '';
    this.focusSeq = 1;
    this.focusTarget = { lat: 20, lon: 15, zoom: 1.15, seq: 1 };
    this.initDaily();
  }

  destroy() {
    this.globe?.destroy();
    this.globe = null;
    this.globeHost = null;
  }

  initDaily() {
    const data = getLoadedData();
    if (!data) return;
    const dateIso = todayIso();
    const daily = getDailyGlobeHunt(dateIso, data);
    this.mode = 'daily';
    this.dayNumber = daily.dayNumber;
    this.questions = daily.questions;

    const saved = readMiniState().data.globeHuntTriviaDaily[dateIso];
    if (saved && Array.isArray(saved.roundsState) && saved.roundsState.length === this.questions.length) {
      this.roundsState = saved.roundsState;
      const firstOpen = this.roundsState.findIndex((r) => !r.finished);
      this.roundIndex = firstOpen >= 0 ? firstOpen : 0;
    } else {
      this.roundsState = this.questions.map(() => ({
        guesses: [],
        hintUsed: false,
        solved: false,
        finished: false,
        score: 0,
      }));
      this.roundIndex = 0;
    }
    this.notice = '';
  }

  startRandom(category = this.category) {
    const data = getLoadedData();
    if (!data) return;
    this.mode = 'random';
    this.category = category;
    const seen = readMiniState().data.globeHuntSeenIds;
    this.questions = getRandomGlobeHunt({ category, excludeIds: seen }, data);
    addGlobeHuntSeenIds(this.questions.map((q) => q.id));
    this.roundsState = this.questions.map(() => ({
      guesses: [],
      hintUsed: false,
      solved: false,
      finished: false,
      score: 0,
    }));
    this.roundIndex = 0;
    this.notice = '';
    this.focusSeq += 1;
    this.focusTarget = { lat: 20, lon: 15, zoom: 1.15, seq: this.focusSeq };
    this.render();
  }

  persistDaily() {
    if (this.mode !== 'daily') return;
    const dateIso = todayIso();
    const completed = this.roundsState.every((r) => r.finished);
    const totalScore = this.roundsState.reduce((s, r) => s + r.score, 0);
    saveGlobeHuntDaily(dateIso, {
      dateIso,
      dayNumber: this.dayNumber,
      completed,
      totalScore,
      roundsState: this.roundsState,
    });
  }

  handleGlobeClick(country) {
    if (!country) {
      this.notice = 'Ketuk langsung daratan negara di globe 3D.';
      this.render();
      return;
    }
    const q = this.questions[this.roundIndex];
    const rs = this.roundsState[this.roundIndex];
    if (!q || !rs || rs.finished) return;
    if (rs.guesses.some((g) => g.country.id === country.id)) {
      this.notice = `Sudah menebak ${country.name}. Pilih negara lain!`;
      this.render();
      return;
    }

    const res = evaluateHuntGuess(q.country, country);
    if (!res) return;
    rs.guesses.push(res);
    this.notice = '';

    if (res.isCorrect) {
      rs.solved = true;
      rs.finished = true;
      rs.score = scoreHuntRound({
        solved: true,
        wrongClicks: rs.guesses.filter((g) => !g.isCorrect).length,
        hintUsed: rs.hintUsed,
      });
      this.focusSeq += 1;
      this.focusTarget = { lat: q.country.centroid.lat, lon: q.country.centroid.lon, zoom: 1.6, seq: this.focusSeq };
      const allDone = this.roundsState.every((r) => r.finished);
      if (allDone) playVictory();
      else playHop();
      recordCollectionReward({
        source: 'globe-hunt',
        countryId: q.countryId,
        isDaily: this.mode === 'daily',
        completedRun: this.mode === 'daily' && allDone,
        eventKey: `${this.mode}:globe-hunt:${todayIso()}:${q.id}`,
        statDelta: { globeHuntSolved: 1 },
      });
    } else if (rs.guesses.length >= 3) {
      rs.solved = false;
      rs.finished = true;
      rs.score = 0;
      this.focusSeq += 1;
      this.focusTarget = { lat: q.country.centroid.lat, lon: q.country.centroid.lon, zoom: 1.5, seq: this.focusSeq };
      playFailure();
    } else {
      playWrong();
    }

    const total = this.roundsState.reduce((s, r) => s + r.score, 0);
    if (this.mode === 'random' && this.roundsState.every((r) => r.finished)) {
      updateGlobeHuntBestScore(total);
    }
    this.persistDaily();
    this.render();
  }

  render() {
    const data = getLoadedData();
    if (!data || this.questions.length === 0) return;
    const q = this.questions[this.roundIndex];
    const rs = this.roundsState[this.roundIndex];
    const totalScore = this.roundsState.reduce((s, r) => s + r.score, 0);
    const allDone = this.roundsState.every((r) => r.finished);
    const wrongCount = rs.guesses.filter((g) => !g.isCorrect).length;
    const potential = scoreHuntRound({ solved: true, wrongClicks: wrongCount, hintUsed: rs.hintUsed });
    const rank = getHuntRank(totalScore);

    const highlightedCountries = {};
    const pins = [];
    const arcs = [];
    for (const g of rs.guesses) {
      highlightedCountries[g.country.id] = g.isCorrect ? 'correct' : 'wrong';
      if (!g.isCorrect && g.country.centroid) {
        pins.push({ id: `g-${g.country.id}`, lat: g.country.centroid.lat, lon: g.country.centroid.lon, color: '#e53935', size: 5 });
        if (rs.finished && q.country.centroid) {
          arcs.push({ id: `arc-${g.country.id}`, from: g.country.centroid, to: q.country.centroid, color: '#e53935', dashed: true });
        }
      }
    }
    if (rs.finished && q.country.centroid) {
      highlightedCountries[q.countryId] = 'correct';
      pins.push({ id: 'target', lat: q.country.centroid.lat, lon: q.country.centroid.lon, color: '#10b25a', size: 8, label: q.country.name });
    }

    const globeOpts = {
      theme: 'quiz',
      pins,
      arcs,
      highlightedCountries,
      focusTarget: this.focusTarget,
      interactiveClick: !rs.finished,
      heightClass: 'h-[440px] sm:h-[520px]',
      ariaLabel: 'Globe 3D Trivia Berburu Globe',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    this.root.innerHTML = `
      <main class="flex-1" data-test="globe-hunt-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-gs-gh-mode="daily" data-test="hunt-mode-daily"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.mode === 'daily' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Harian #${this.dayNumber}
              </button>
              <button type="button" data-gs-gh-mode="random" data-test="hunt-mode-random"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.mode === 'random' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Acak Tanpa Batas
              </button>
              <span class="gt-chip bg-[#f4efe2] text-[10px]" data-test="hunt-progress-chip">Pos ${this.roundIndex + 1}/5</span>
              <span class="gt-chip gt-chip-voltage text-[10px]" data-test="hunt-score-chip">${totalScore.toLocaleString('en-US')} POIN</span>
              <span class="gt-chip bg-[#fffdf5] text-[10px]" data-test="hunt-tries-chip">Sisa ${3 - rs.guesses.length} Kesempatan</span>
            </div>
            ${
              this.mode === 'random'
                ? `<div class="flex flex-wrap gap-1" data-test="hunt-category-strip">
                    ${HUNT_CATEGORIES.map(
                      (cat) => `
                      <button type="button" data-gs-gh-cat="${escapeHtml(cat)}"
                        class="gt-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${this.category === cat ? 'border-[#0b0b0b] bg-[#0b0b0b] text-[#fffdf5]' : 'border-[#0b0b0b]/30 bg-[#f4efe2] text-[#0b0b0b]'}">
                        ${escapeHtml(huntCategoryLabel(cat))}
                      </button>`
                    ).join('')}
                  </div>`
                : `<span class="gt-chip gt-chip-mint text-[10px]" data-test="hunt-explored-chip">${this.roundsState.filter((r) => r.finished).length}/5 Terpecahkan</span>`
            }
          </div>

          <div class="mb-3 flex flex-wrap gap-1.5" data-test="hunt-round-pills">
            ${this.questions
              .map((item, idx) => {
                const st = this.roundsState[idx];
                return `<button type="button" data-gs-gh-round="${idx}"
                  class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-[11px] font-bold ${
                    idx === this.roundIndex
                      ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b]'
                      : st.solved
                      ? 'bg-[#edf9f2] text-[#10b25a]'
                      : st.finished
                      ? 'text-[#b91c1c]'
                      : 'border-[#0b0b0b]/30 bg-[#fffdf5] text-[#555249]'
                  }" style="${idx !== this.roundIndex && st.solved ? 'border-color:#10b25a;' : idx !== this.roundIndex && st.finished ? 'background:#ffe5ec;border-color:#e53935;' : ''}">
                  Pos ${idx + 1} ${st.solved ? '✓' : st.finished ? '✕' : ''}
                </button>`;
              })
              .join('')}
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-7 flex flex-col gap-3">
              <div class="gt-card overflow-hidden bg-[#f4efe2]">
                <div class="border-b border-dashed border-[#0b0b0b] bg-[#fffdf5] p-3.5" data-test="hunt-prompt-banner">
                  <div class="flex items-center justify-between gap-2">
                    <span class="gt-chip gt-chip-ink text-[10px]">${escapeHtml(huntCategoryLabel(q.category))}</span>
                    <span class="gt-mono text-[11px] font-bold text-[#7a776e]" data-test="hunt-potential-pts">Hingga ${potential} poin</span>
                  </div>
                  <p class="gt-prose mt-2 text-base font-bold leading-snug text-[#0b0b0b]" data-test="hunt-active-clue">${escapeHtml(q.clue)}</p>
                </div>
                <div id="gs-gh-globe-slot"></div>
              </div>
              ${
                this.notice
                  ? `<div class="rounded-[10px] border border-[#0b0b0b] bg-[#ffe600] px-3 py-2 gt-mono text-xs font-bold" data-test="hunt-notice">${escapeHtml(this.notice)}</div>`
                  : ''
              }
            </div>

            <div class="lg:col-span-5 flex flex-col gap-3">
              ${
                allDone
                  ? `<div class="gt-card bg-[#edf9f2] p-4" data-test="hunt-final-summary">
                      <span class="gt-chip gt-chip-mint text-[10px]">PERJALANAN SELESAI · PERINGKAT ${rank.tier}</span>
                      <h2 class="gt-display mt-1 text-4xl leading-none text-[#0b0b0b]" data-test="hunt-final-score">${totalScore.toLocaleString('en-US')} / 5,000</h2>
                      <p class="gt-mono text-xs font-bold text-[#555249]">${escapeHtml(rank.label)} · ${this.roundsState.filter((r) => r.solved).length}/5 terpecahkan</p>
                      <div class="mt-3 flex flex-wrap gap-2">
                        <button type="button" data-gs-gh-action="share" data-test="hunt-share-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                          ${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan Skor
                        </button>
                        <button type="button" data-gs-gh-action="new-random" data-test="hunt-play-random-btn" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b]">
                          Main Acak 5
                        </button>
                      </div>
                    </div>`
                  : ''
              }

              <div class="gt-card bg-[#fffdf5] p-4">
                ${
                  rs.finished
                    ? `<div class="mb-3 rounded-[12px] border border-[#0b0b0b] p-3.5 ${rs.solved ? 'bg-[#edf9f2]' : ''}" style="${rs.solved ? '' : 'background:#ffe5ec;'}" data-test="hunt-round-reveal">
                        <div class="flex items-center justify-between gap-2">
                          <span class="gt-chip ${rs.solved ? 'gt-chip-mint' : 'bg-[#0b0b0b] text-[#fffdf5]'} text-[10px]">
                            ${rs.solved ? 'TERPECAHKAN' : 'TERLEWAT'}
                          </span>
                          <span class="gt-mono text-xs font-bold text-[#0b0b0b]" data-test="hunt-round-points">+${rs.score} poin</span>
                        </div>
                        <h3 class="gt-display mt-1.5 text-3xl leading-none text-[#0b0b0b]">${escapeHtml(q.country.name)}</h3>
                        <p class="gt-prose mt-1.5 text-xs leading-relaxed text-[#1d1d1d]" data-test="hunt-round-fact">${escapeHtml(q.fact)}</p>
                        ${
                          this.roundIndex < this.questions.length - 1
                            ? `<button type="button" data-gs-gh-action="next" data-test="hunt-next-btn" class="gt-btn gt-btn-sm mt-3 w-full justify-center bg-[#0b0b0b] py-2 text-xs text-[#fffdf5]">
                                Pos Berikutnya (${this.roundIndex + 2}/5)
                              </button>`
                            : ''
                        }
                      </div>`
                    : `<div class="mb-3 flex items-center justify-between gap-2 rounded-[10px] border border-[#0b0b0b]/25 bg-[#f4efe2] p-3" data-test="hunt-hint-box">
                        <div>
                          <span class="gt-mono block text-[11px] font-bold text-[#0b0b0b]">Petunjuk Wilayah (-100 poin)</span>
                          <span class="gt-prose text-xs text-[#555249]">${rs.hintUsed ? escapeHtml(`${continentLabel(q.country.continent)} · ${subregionLabel(q.country.subregion)}`) : 'Ungkap benua & subwilayah'}</span>
                        </div>
                        <button type="button" data-gs-gh-action="hint" data-test="hunt-hint-btn" ${rs.hintUsed ? 'disabled' : ''}
                          class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1 text-xs text-[#0b0b0b] disabled:opacity-40">
                          ${rs.hintUsed ? 'Ditampilkan' : 'Petunjuk'}
                        </button>
                      </div>`
                }

                <div data-test="hunt-wrong-guesses">
                  <span class="gt-mono text-xs font-semibold text-[#7a776e]">Tebakan (${rs.guesses.length}/3)</span>
                  <div class="mt-2 space-y-1.5">
                    ${
                      rs.guesses.length === 0
                        ? `<p class="gt-prose text-xs text-[#7a776e]">Klik negara mana pun di globe 3D untuk tebakan pertamamu.</p>`
                        : rs.guesses
                            .map(
                              (g) => `
                            <div class="flex items-center justify-between rounded-[8px] border px-3 py-2 ${g.isCorrect ? 'bg-[#edf9f2]' : 'border-[#0b0b0b]/25 bg-[#f4efe2]'}" style="${g.isCorrect ? 'border-color:#10b25a;' : ''}">
                              <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${escapeHtml(g.country.name)}</span>
                              <span class="gt-mono text-xs font-bold ${g.isCorrect ? 'text-[#10b25a]' : 'text-[#555249]'}">
                                ${g.isCorrect ? '🎯 SASARAN' : `${g.arrow} ${formatKm(g.distanceKm)} ${compassTextLabel(g.compass)}`}
                              </span>
                            </div>`
                            )
                            .join('')
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-gh-globe-slot');
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(globeOpts);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...globeOpts,
        onClickGlobe: ({ country }) => this.handleGlobeClick(country),
      });
    }

    this.bindEvents(totalScore);
  }

  bindEvents(totalScore) {
    this.root.querySelectorAll('[data-gs-gh-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        if (b.dataset.gsGhMode === 'daily') {
          this.initDaily();
          this.render();
        } else {
          this.startRandom(this.category);
        }
      });
    });

    this.root.querySelectorAll('[data-gs-gh-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.startRandom(b.dataset.gsGhCat);
      });
    });

    this.root.querySelectorAll('[data-gs-gh-round]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.roundIndex = Number(b.dataset.gsGhRound);
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-gh-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsGhAction;
        if (act === 'hint') {
          playCompassHint();
          this.roundsState[this.roundIndex].hintUsed = true;
          this.persistDaily();
          this.render();
        } else if (act === 'next') {
          playTick();
          this.roundIndex = Math.min(this.questions.length - 1, this.roundIndex + 1);
          this.focusSeq += 1;
          this.focusTarget = { lat: 20, lon: 15, zoom: 1.15, seq: this.focusSeq };
          this.render();
        } else if (act === 'new-random') {
          playTick();
          this.startRandom(this.category);
        } else if (act === 'share') {
          playTick();
          const rank = getHuntRank(totalScore);
          const solved = this.roundsState.filter((r) => r.solved).length;
          const text = `Sapa Asia · Berburu Globe Trivia · ${this.mode === 'daily' ? `Harian #${this.dayNumber}` : 'Acak 5'}\nSkor: ${totalScore.toLocaleString('en-US')}/5.000 (${solved}/5 terpecahkan · Peringkat ${rank.tier})`;
          this.openShare(
            {
              gameSlug: 'globe-hunt',
              gameLabel: 'Berburu Globe Trivia',
              editionLabel: this.mode === 'daily' ? `HARIAN #${this.dayNumber}` : 'ACAK 5',
              eyebrow: 'EKSPEDISI TRIVIA DUNIA',
              headline: `${solved} DARI 5 POS TERPECAHKAN`,
              scoreValue: `${totalScore.toLocaleString('en-US')} POIN`,
              subline: `Peringkat ${rank.tier} · ${rank.label}`,
              stats: [
                { label: 'Pos', value: `${solved}/5` },
                { label: 'Petunjuk', value: String(this.roundsState.filter((r) => r.hintUsed).length) },
                { label: 'Peringkat', value: rank.tier },
              ],
              stubBadge: `PERINGKAT ${rank.tier}`,
              celebrating: solved >= 3,
            },
            text
          );
        }
      });
    });
  }
}

// ===========================================================================
// 3. HIGHER OR LOWER POPULATION VIEW
// ===========================================================================
export class PopHigherLowerView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.mode = 'daily'; // 'daily' | 'endless'
    this.endlessDir = 'higher';
    this.tab = 'ladder'; // 'ladder' | 'rank'
    this.dailyLadder = null;
    this.pickedIds = [];
    this.endlessAnchor = null;
    this.endlessPickedIds = [];
    this.notice = '';
    this.hintText = '';
    this.focusSeq = 1;
    this.focusTarget = null;
    this.initDaily();
  }

  destroy() {
    this.globe?.destroy();
    this.globe = null;
    this.globeHost = null;
  }

  initDaily() {
    const data = getLoadedData();
    if (!data) return;
    const dateIso = todayIso();
    this.dailyLadder = getDailyPopLadder(dateIso, data);
    this.mode = 'daily';
    const saved = readMiniState().data.popLadderDaily[dateIso];
    if (saved && Array.isArray(saved.pickedIds)) {
      this.pickedIds = saved.pickedIds;
    } else {
      this.pickedIds = [];
    }
    this.notice = '';
    this.hintText = '';
    const ac = this.dailyLadder.initialAnchor?.centroid;
    this.focusSeq += 1;
    this.focusTarget = ac
      ? { lat: ac.lat, lon: ac.lon, zoom: 1.4, seq: this.focusSeq }
      : { lat: 20, lon: 15, zoom: 1.15, seq: this.focusSeq };
  }

  startEndless(direction = this.endlessDir) {
    const data = getLoadedData();
    if (!data) return;
    this.mode = 'endless';
    this.endlessDir = direction;
    this.endlessAnchor = getRandomPopAnchor({ direction }, data);
    this.endlessPickedIds = [];
    this.notice = '';
    this.hintText = '';
    const ac = this.endlessAnchor?.centroid;
    this.focusSeq += 1;
    this.focusTarget = ac
      ? { lat: ac.lat, lon: ac.lon, zoom: 1.4, seq: this.focusSeq }
      : { lat: 20, lon: 15, zoom: 1.15, seq: this.focusSeq };
    this.render();
  }

  getEval() {
    const data = getLoadedData();
    if (this.mode === 'daily') {
      return evaluatePopLadder(
        {
          initialAnchor: this.dailyLadder.initialAnchor,
          direction: this.dailyLadder.direction,
          pickedIds: this.pickedIds,
          targetRounds: 5,
          constraintId: this.dailyLadder.constraint.id,
        },
        data
      );
    }
    return evaluatePopLadder(
      {
        initialAnchor: this.endlessAnchor,
        direction: this.endlessDir,
        pickedIds: this.endlessPickedIds,
        targetRounds: null,
        constraintId: 'global',
      },
      data
    );
  }

  handlePickCountry(country) {
    if (!country) {
      this.notice = 'Ketuk langsung daratan negara di globe 3D.';
      this.render();
      return;
    }
    const ev = this.getEval();
    if (ev.finished) return;
    if (ev.usedIds.has(country.id)) {
      this.notice = `${country.name} sudah dipakai di tangga ini.`;
      this.render();
      return;
    }

    const list = this.mode === 'daily' ? this.pickedIds : this.endlessPickedIds;
    list.push(country.id);
    this.notice = '';
    this.hintText = '';

    const nextEv = this.getEval();
    const lastStep = nextEv.steps[nextEv.steps.length - 1];
    const fc = country.centroid;
    if (fc && Number.isFinite(fc.lat) && Number.isFinite(fc.lon)) {
      this.focusSeq += 1;
      this.focusTarget = { lat: fc.lat, lon: fc.lon, seq: this.focusSeq };
    }

    if (lastStep?.isCorrect) {
      if (nextEv.status === 'won' || nextEv.status === 'endless_summit') playVictory();
      else playHop();
      recordCollectionReward({
        source: 'population-higher-lower',
        countryId: country.id,
        isDaily: this.mode === 'daily',
        completedRun: this.mode === 'daily' && nextEv.status === 'won',
        eventKey: `${this.mode}:pop:${todayIso()}:${country.id}`,
        statDelta: { ladderRungsClimbed: 1 },
      });
    } else {
      playFailure();
    }

    if (this.mode === 'daily') {
      const dateIso = todayIso();
      savePopLadderDaily(dateIso, {
        dateIso,
        pickedIds: this.pickedIds,
        completed: nextEv.status === 'won',
        totalPopK: nextEv.totalPopK,
      });
    } else {
      updatePopBestStreak(nextEv.validSteps.length);
    }

    this.render();
  }

  render() {
    const data = getLoadedData();
    if (!data || !this.dailyLadder) return;
    const ev = this.getEval();
    const { data: mini } = readMiniState();
    const dateIso = todayIso();
    const board = getOfflineLeaderboard('pop-ladder', dateIso, {
      direction: this.dailyLadder.direction,
    });
    const highlightedCountries = { [ev.currentAnchor.id]: 'accent' };
    for (const s of ev.steps) {
      highlightedCountries[s.picked.id] = s.isCorrect ? 'correct' : 'wrong';
    }

    const globeOpts = {
      theme: 'quiz',
      highlightedCountries,
      focusTarget: this.focusTarget,
      interactiveClick: !ev.finished,
      heightClass: 'h-[440px] sm:h-[520px]',
      ariaLabel: 'Globe 3D Populasi Lebih Tinggi atau Lebih Rendah',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    this.root.innerHTML = `
      <main class="flex-1" data-test="population-higher-lower-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-gs-pop-mode="daily" data-test="pop-mode-daily"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.mode === 'daily' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Harian #${this.dailyLadder.dayNumber}
              </button>
              <button type="button" data-gs-pop-mode="endless" data-test="pop-mode-endless"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.mode === 'endless' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Tangga Tanpa Batas
              </button>
              ${
                this.mode === 'endless'
                  ? `<button type="button" data-gs-pop-dir="higher" data-test="pop-endless-higher" class="gt-chip cursor-pointer ${this.endlessDir === 'higher' ? 'gt-chip-voltage' : 'bg-[#f4efe2]'} text-[10px]">Lebih Tinggi ↑</button>
                     <button type="button" data-gs-pop-dir="lower" data-test="pop-endless-lower" class="gt-chip cursor-pointer ${this.endlessDir === 'lower' ? 'gt-chip-voltage' : 'bg-[#f4efe2]'} text-[10px]">Lebih Rendah ↓</button>`
                  : `<span class="gt-chip bg-[#f4efe2] text-[10px]" data-test="pop-daily-rule-chip">${escapeHtml(this.dailyLadder.constraint.badge)}</span>`
              }
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="gt-chip gt-chip-ink text-[10px]" data-test="pop-progress-chip">
                ${this.mode === 'daily' ? `${ev.validSteps.length}/5 Anak Tangga` : `${ev.validSteps.length} Beruntun`}
              </span>
              <span class="gt-chip gt-chip-voltage text-[10px]" data-test="pop-total-chip">Total ${formatPop(ev.totalPopK)}</span>
              <span class="gt-chip bg-[#fffdf5] text-[10px]" data-test="pop-streak-chip">Terbaik ${mini.popGlobeBestStreak}</span>
            </div>
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-7 flex flex-col gap-3">
              <div class="gt-card overflow-hidden bg-[#f4efe2]">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#0b0b0b]/20 bg-[#fffbe6] px-4 py-2.5" data-test="pop-directive-banner">
                  <div>
                    <span class="gt-mono block text-[11px] font-semibold text-[#555249]">
                      ${ev.direction === 'higher' ? 'Pilih negara dengan penduduk lebih banyak dari' : 'Pilih negara dengan penduduk lebih sedikit dari'}
                    </span>
                    <strong class="gt-display text-3xl leading-none text-[#0b0b0b]" data-test="pop-current-anchor-name">${escapeHtml(ev.currentAnchor.name)}</strong>
                  </div>
                  <div class="text-right">
                    <span class="gt-mono block text-[11px] font-semibold text-[#555249]">Ambang saat ini</span>
                    <strong class="gt-display text-3xl leading-none text-[#0b0b0b]" data-test="pop-current-anchor-pop">${formatPop(ev.currentAnchor.popK)}</strong>
                  </div>
                </div>
                <div id="gs-pop-globe-slot"></div>
              </div>
              ${
                this.notice
                  ? `<div class="rounded-[10px] border border-[#0b0b0b] bg-[#ffe600] px-3 py-2 gt-mono text-xs font-bold" data-test="pop-notice">${escapeHtml(this.notice)}</div>`
                  : ''
              }
            </div>

            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="gt-card bg-[#fffdf5] p-4">
                <div class="mb-3 flex items-center gap-2 border-b border-dashed border-[#0b0b0b] pb-2.5">
                  <button type="button" data-gs-pop-tab="ladder" data-test="pop-tab-ladder"
                    class="gt-btn gt-btn-sm px-3 py-1 text-xs ${this.tab === 'ladder' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                    Tangga (${ev.steps.length})
                  </button>
                  <button type="button" data-gs-pop-tab="rank" data-test="pop-tab-rank"
                    class="gt-btn gt-btn-sm px-3 py-1 text-xs ${this.tab === 'rank' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                    Klasemen
                  </button>
                </div>

                ${
                  this.tab === 'rank'
                    ? renderOfflineBoardHtml({
                        board,
                        title: `Tangga Populasi Harian #${this.dailyLadder.dayNumber}`,
                        scoreFormatter: (r) => formatPop(r.score),
                        canSubmit: this.mode === 'daily' && ev.status === 'won',
                        playerName: mini.popPlayerName,
                        submitDataTestPrefix: 'pop',
                      })
                    : `
                      ${
                        ev.finished
                          ? `<div class="mb-3 rounded-[12px] border-2 border-[#0b0b0b] p-3.5 ${ev.status === 'won' || ev.status === 'endless_summit' ? 'bg-[#edf9f2]' : ''}" style="${ev.status === 'won' || ev.status === 'endless_summit' ? '' : 'background:#ffe5ec;'}" data-test="${this.mode === 'daily' ? (ev.status === 'won' ? 'pop-daily-summary' : 'pop-daily-failed') : 'pop-endless-summary'}">
                              <span class="gt-chip ${ev.status === 'won' || ev.status === 'endless_summit' ? 'gt-chip-mint' : 'bg-[#0b0b0b] text-[#fffdf5]'} text-[10px]">
                                ${ev.status === 'won' ? 'TANGGA 5/5 SELESAI' : ev.status === 'endless_summit' ? 'PUNCAK TERCAPAI' : 'PERCOBAAN BERAKHIR'}
                              </span>
                              <p class="gt-display mt-1 text-3xl leading-none text-[#0b0b0b]" data-test="pop-daily-total-value">
                                ${this.mode === 'daily' ? formatPop(ev.totalPopK) : `${ev.validSteps.length} Anak Tangga Didaki`}
                              </p>
                              <div class="mt-3 flex flex-wrap gap-2">
                                <button type="button" data-gs-pop-action="share" data-test="pop-share-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                                  ${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan
                                </button>
                                <button type="button" data-gs-pop-action="restart-endless" data-test="pop-restart-endless-btn" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b]">
                                  Main Tanpa Batas
                                </button>
                              </div>
                            </div>`
                          : ''
                      }

                      ${
                        this.mode === 'endless' && !ev.finished
                          ? `<div class="mb-3 rounded-[10px] border border-dashed border-[#0b0b0b] bg-[#f4efe2] p-3" data-test="pop-endless-hint-box">
                              <div class="flex items-center justify-between gap-2">
                                <span class="gt-mono text-[11px] font-bold text-[#0b0b0b]">Opsi Valid Tersisa: ${ev.remainingTiersFromCurrent}</span>
                                <button type="button" data-gs-pop-action="hint" class="gt-btn gt-btn-sm bg-[#ffe600] px-2.5 py-1 text-[11px] text-[#0b0b0b]">Intip Petunjuk</button>
                              </div>
                              ${this.hintText ? `<p class="gt-prose mt-1.5 text-xs text-[#555249]" data-test="pop-hint-clue">${escapeHtml(this.hintText)}</p>` : ''}
                            </div>`
                          : ''
                      }

                      <div class="space-y-1.5">
                        ${
                          ev.steps.length === 0
                            ? `<p class="gt-prose text-xs text-[#7a776e]">Klik negara mana pun di globe 3D yang populasinya <strong>${ev.direction === 'higher' ? 'lebih tinggi' : 'lebih rendah'}</strong> daripada ${escapeHtml(ev.currentAnchor.name)}.</p>`
                            : ev.steps
                                .map((s) => {
                                  const [pA, pB] = formatPopPair(s.anchor.popK, s.picked.popK);
                                  return `
                                    <div class="flex items-center justify-between rounded-[10px] border px-3 py-2 ${s.isCorrect ? 'bg-[#edf9f2]' : ''}" style="${s.isCorrect ? 'border-color:#10b25a;' : 'background:#ffe5ec;border-color:#e53935;'}">
                                      <div>
                                        <span class="gt-mono text-xs font-bold text-[#0b0b0b]">#${s.roundNumber} ${escapeHtml(s.picked.name)}</span>
                                        ${s.ruleError ? `<span class="gt-mono block text-[10px] text-[#b91c1c]">${escapeHtml(s.ruleError)}</span>` : ''}
                                      </div>
                                      <span class="gt-mono text-xs font-bold ${s.isCorrect ? 'text-[#10b25a]' : 'text-[#b91c1c]'}">${pB} (dibanding ${pA})</span>
                                    </div>`;
                                })
                                .join('')
                        }
                      </div>
                    `
                }
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-pop-globe-slot');
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(globeOpts);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...globeOpts,
        onClickGlobe: ({ country }) => this.handlePickCountry(country),
      });
    }

    this.bindEvents(ev);
  }

  bindEvents(ev) {
    this.root.querySelectorAll('[data-gs-pop-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        if (b.dataset.gsPopMode === 'daily') {
          this.initDaily();
          this.render();
        } else {
          this.startEndless(this.endlessDir);
        }
      });
    });

    this.root.querySelectorAll('[data-gs-pop-dir]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.startEndless(b.dataset.gsPopDir);
      });
    });

    this.root.querySelectorAll('[data-gs-pop-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.tab = b.dataset.gsPopTab;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-pop-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsPopAction;
        if (act === 'restart-endless') {
          playTick();
          this.startEndless(this.endlessDir);
        } else if (act === 'hint') {
          playCompassHint();
          const h = getBestPopHint(ev.currentAnchor.popK, ev.direction, 'global', ev.usedContinents);
          this.hintText = h
            ? `Coba ${continentLabel(h.continent)} (mis. sekitar ${formatPop(h.popK)})`
            : 'Hanya sedikit negara ekstrem tersisa!';
          this.render();
        } else if (act === 'share') {
          playTick();
          const text = `Sapa Asia · Populasi Lebih Tinggi atau Lebih Rendah · ${this.mode === 'daily' ? `Harian #${this.dailyLadder.dayNumber}` : 'Tanpa Batas'}\n${ev.validSteps.length} anak tangga didaki · Total: ${formatPop(ev.totalPopK)}`;
          this.openShare(
            {
              gameSlug: 'pop-ladder',
              gameLabel: 'Populasi Lebih Tinggi/Rendah',
              editionLabel: this.mode === 'daily' ? `HARIAN #${this.dailyLadder.dayNumber}` : 'TANPA BATAS',
              eyebrow: `TANGGA POPULASI ${ev.direction === 'higher' ? 'LEBIH TINGGI' : 'LEBIH RENDAH'}`,
              headline: `${ev.validSteps.length} ANAK TANGGA DIDAKI`,
              scoreValue: formatPop(ev.totalPopK),
              subline: `Jangkar Awal: ${ev.initialAnchor.name}`,
              stats: [
                { label: 'Arah', value: ev.direction === 'higher' ? 'LEBIH TINGGI' : 'LEBIH RENDAH' },
                { label: 'Anak Tangga Valid', value: String(ev.validSteps.length) },
                { label: 'Tersisa', value: String(ev.remainingTiersFromCurrent) },
              ],
              stubBadge: ev.status === 'won' ? 'SELESAI 5/5' : `${ev.validSteps.length} TANGGA`,
              celebrating: ev.validSteps.length >= 3,
            },
            text
          );
        }
      });
    });

    const lbForm = this.root.querySelector('[data-gs-lb-form]');
    lbForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = lbForm.querySelector('input');
      const name = (input?.value || '').trim() || 'Penjelajah';
      setPopPlayerName(name);
      submitOfflineLeaderboardEntry('pop-ladder', todayIso(), {
        playerName: name,
        score: ev.totalPopK,
        secondary: `${ev.validSteps.length}/5 · Selesai`,
        sortValue: ev.direction === 'lower' ? ev.totalPopK : -ev.totalPopK,
      });
      playTick();
      this.render();
    });
  }
}
