import {
  getOfflineLeaderboard,
  readFlagQuizState,
  readMiniState,
  readOutlineClassicState,
  readRareRunState,
  saveCityGuesserDaily,
  saveOutlineFlashDaily,
  setOutlinePlayerName,
  submitOfflineLeaderboardEntry,
  updateOutlineFlashBestScore,
  writeFlagQuizState,
  writeOutlineClassicState,
  writeRareRunState,
} from './storage.mjs';
import {
  buildOutlineSvg,
  createRareSession,
  evaluateFlagGuess,
  evaluateOutlineClassicGuess,
  evaluateOutlineFlashRound,
  evaluateRarePick,
  findOutlineCountryNearCoord,
  getCityRank,
  getConfusableTipForCountry,
  getDailyCityGuesser,
  getDailyFlagQuiz,
  getDailyOutlineFlash,
  getFlagCountries,
  getFlagRank,
  getOutlineCountries,
  getOutlineFlashRank,
  getRandomCityGuesser,
  getRandomFlagCountry,
  getRandomOutlineFlash,
  getRareClue,
  getRareRank,
  pickRandomOutlineClassicCountry,
  scoreCityGuess,
  scoreFlagRound,
  searchOutlineCountries,
  searchRareCountries,
} from './engines.mjs';
import { formatKm, getLoadedData, todayIso } from './data-loader.mjs';
import { recordCollectionReward } from './collection.mjs';
import { GlobeCanvas } from './globe.mjs';
import { iconHtml } from './icons.mjs';
import {
  playCompassHint,
  playFailure,
  playHop,
  playPinDrop,
  playTick,
  playVictory,
  playWrong,
} from './sfx.mjs';
import { continentLabel, escapeHtml, renderOfflineBoardHtml } from './shell.mjs';

// ===========================================================================
// 4. 3D CITY GUESSING GAME VIEW
// ===========================================================================
export class CityGuesserView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.mode = 'daily';
    this.tab = 'play'; // 'play' | 'rank'
    this.dayNumber = 0;
    this.cities = [];
    this.roundIndex = 0;
    this.results = []; // { city, guess, distanceKm, score, rating } | null
    this.focusSeq = 1;
    this.focusTarget = { lat: 20, lon: 10, zoom: 1.15, seq: 1 };
    this.lastRipple = null;
    this.rippleSeq = 0;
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
    const daily = getDailyCityGuesser(dateIso, data);
    this.mode = 'daily';
    this.dayNumber = daily.dayNumber;
    this.cities = daily.cities;

    const saved = readMiniState().data.cityGuesserDaily[dateIso];
    if (saved && Array.isArray(saved.results) && saved.results.length === this.cities.length) {
      this.results = saved.results.map((r, i) => (r ? { ...r, city: this.cities[i] } : null));
      const firstOpen = this.results.findIndex((r) => !r);
      this.roundIndex = firstOpen >= 0 ? firstOpen : 0;
    } else {
      this.results = this.cities.map(() => null);
      this.roundIndex = 0;
    }
  }

  startRandom() {
    const data = getLoadedData();
    if (!data) return;
    this.mode = 'random';
    this.cities = getRandomCityGuesser(
      this.cities.map((c) => c.id),
      data
    );
    this.results = this.cities.map(() => null);
    this.roundIndex = 0;
    this.tab = 'play';
    this.focusSeq += 1;
    this.focusTarget = { lat: 20, lon: 10, zoom: 1.15, seq: this.focusSeq };
    this.render();
  }

  handlePinDrop(lat, lon) {
    const city = this.cities[this.roundIndex];
    if (!city || this.results[this.roundIndex]) return;
    const res = scoreCityGuess(city, { lat, lon });
    this.results[this.roundIndex] = res;
    this.rippleSeq += 1;
    this.lastRipple = {
      lat,
      lon,
      color: res.distanceKm <= 400 ? '#10b25a' : '#ffe600',
      seq: this.rippleSeq,
    };
    this.focusSeq += 1;
    this.focusTarget = { lat: city.lat, lon: city.lon, zoom: 1.5, seq: this.focusSeq };

    const allDone = this.results.every(Boolean);
    if (allDone) playVictory();
    else if (res.distanceKm <= 400) playHop();
    else playPinDrop();

    const data = getLoadedData();
    const country = data?.countryByCode.get(city.code);
    if (country && res.distanceKm <= 1200) {
      recordCollectionReward({
        source: 'city-guesser',
        countryId: country.id,
        isDaily: this.mode === 'daily',
        completedRun: this.mode === 'daily' && allDone,
        eventKey: `${this.mode}:city-guesser:${todayIso()}:${city.id}`,
        statDelta: {
          cityPinCloseHits: 1,
          cityPinBullseyes: res.distanceKm <= 100 ? 1 : 0,
        },
      });
    }

    if (this.mode === 'daily') {
      const dateIso = todayIso();
      const totalScore = this.results.reduce((s, r) => s + (r?.score || 0), 0);
      saveCityGuesserDaily(dateIso, {
        dateIso,
        dayNumber: this.dayNumber,
        completed: allDone,
        totalScore,
        results: this.results.map((r) =>
          r ? { guess: r.guess, distanceKm: r.distanceKm, score: r.score, rating: r.rating } : null
        ),
      });
    }
    this.render();
  }

  render() {
    if (!this.cities.length) return;
    const city = this.cities[this.roundIndex];
    const res = this.results[this.roundIndex];
    const totalScore = this.results.reduce((s, r) => s + (r?.score || 0), 0);
    const allDone = this.results.every(Boolean);
    const rank = getCityRank(totalScore);
    const dateIso = todayIso();
    const board = getOfflineLeaderboard('city-guesser', dateIso);

    const pins = [];
    const arcs = [];
    if (res) {
      pins.push({ id: 'guess', lat: res.guess.lat, lon: res.guess.lon, color: '#ff3344', size: 6, label: 'Pin Kamu' });
      pins.push({ id: 'actual', lat: city.lat, lon: city.lon, color: '#10b25a', size: 8, label: city.name });
      arcs.push({ id: 'city-arc', from: res.guess, to: { lat: city.lat, lon: city.lon }, color: '#ffe600', dashed: true });
    }

    const globeOpts = {
      theme: 'quiz',
      pins,
      arcs,
      ripple: this.lastRipple,
      focusTarget: this.focusTarget,
      interactiveClick: !res,
      heightClass: 'h-[440px] sm:h-[520px]',
      ariaLabel: 'Globe 3D Tebak Kota',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    this.root.innerHTML = `
      <main class="flex-1" data-test="city-guesser-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-gs-cg-mode="daily" data-test="city-mode-daily"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.mode === 'daily' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Harian #${this.dayNumber}
              </button>
              <button type="button" data-gs-cg-mode="random" data-test="city-mode-random"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.mode === 'random' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Acak 5
              </button>
              <span class="gt-chip bg-[#f4efe2] text-[10px]" data-test="city-round-chip">Kota ${this.roundIndex + 1}/5</span>
              <span class="gt-chip gt-chip-voltage text-[10px]" data-test="city-score-chip">${totalScore.toLocaleString('en-US')} POIN</span>
            </div>
            <div class="flex gap-1.5">
              <button type="button" data-gs-cg-tab="play" class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.tab === 'play' ? 'bg-[#0b0b0b] text-[#ffe600]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">Main</button>
              <button type="button" data-gs-cg-tab="rank" class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.tab === 'rank' ? 'bg-[#0b0b0b] text-[#ffe600]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">Klasemen</button>
            </div>
          </div>

          <div class="mb-3 flex flex-wrap gap-1.5">
            ${this.cities
              .map((c, idx) => {
                const r = this.results[idx];
                return `<button type="button" data-gs-cg-round="${idx}"
                  class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-[11px] font-bold ${
                    idx === this.roundIndex
                      ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b]'
                      : r
                      ? 'bg-[#edf9f2] text-[#10b25a]'
                      : 'border-[#0b0b0b]/30 bg-[#fffdf5] text-[#555249]'
                  }" style="${idx !== this.roundIndex && r ? 'border-color:#10b25a;' : ''}">
                  #${idx + 1} ${escapeHtml(c.name)} ${r ? `(${r.score})` : ''}
                </button>`;
              })
              .join('')}
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <div class="gt-card overflow-hidden bg-[#f4efe2]">
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#0b0b0b]/20 bg-[#fffbe6] px-4 py-2.5">
                  <div>
                    <span class="gt-mono block text-[11px] font-semibold text-[#555249]">Letakkan pin di globe tanpa penanda</span>
                    <h1 class="gt-display text-3xl leading-none text-[#0b0b0b]" data-test="city-target-name">
                      ${escapeHtml(city.name)}, ${escapeHtml(city.country)}
                    </h1>
                  </div>
                  <span class="gt-chip gt-chip-ink text-[11px]">${escapeHtml(continentLabel(city.continent))}</span>
                </div>
                <div id="gs-cg-globe-slot"></div>
              </div>
            </div>

            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="gt-card bg-[#fffdf5] p-4">
                ${
                  this.tab === 'rank'
                    ? renderOfflineBoardHtml({
                        board,
                        title: `Peringkat Tebak Kota Harian #${this.dayNumber}`,
                        scoreFormatter: (r) => `${r.score.toLocaleString('en-US')} poin`,
                        canSubmit: this.mode === 'daily' && allDone,
                        submitDataTestPrefix: 'cg',
                      })
                    : `
                      ${
                        allDone
                          ? `<div class="mb-3 rounded-[12px] border-2 border-[#0b0b0b] bg-[#edf9f2] p-3.5" data-test="city-final-summary">
                              <span class="gt-chip gt-chip-mint text-[10px]">5/5 KOTA DIPIN · PERINGKAT ${rank.tier}</span>
                              <h2 class="gt-display mt-1 text-4xl leading-none text-[#0b0b0b]">${totalScore.toLocaleString('en-US')} / 5,000</h2>
                              <p class="gt-mono text-xs font-bold text-[#555249]">${escapeHtml(rank.label)}</p>
                              <div class="mt-3 flex flex-wrap gap-2">
                                <button type="button" data-gs-cg-action="share" data-test="city-share-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                                  ${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan Skor
                                </button>
                                <button type="button" data-gs-cg-action="random" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b]">
                                  Main Acak 5
                                </button>
                              </div>
                            </div>`
                          : ''
                      }

                      ${
                        res
                          ? `<div class="rounded-[12px] border border-[#0b0b0b] bg-[#f4efe2] p-3.5" data-test="city-round-result">
                              <div class="flex items-center justify-between gap-2">
                                <span class="gt-chip ${res.distanceKm <= 400 ? 'gt-chip-mint' : 'gt-chip-voltage'} text-[10px]">${res.rating}</span>
                                <span class="gt-mono text-sm font-bold text-[#0b0b0b]">+${res.score} poin</span>
                              </div>
                              <p class="gt-display mt-1.5 text-3xl leading-none text-[#0b0b0b]">Berjarak ${formatKm(res.distanceKm)}</p>
                              <p class="gt-prose mt-1.5 text-xs text-[#4a4843]">${escapeHtml(city.highlight || `${city.name} terletak di ${city.country}.`)}</p>
                              ${
                                this.roundIndex < this.cities.length - 1
                                  ? `<button type="button" data-gs-cg-action="next" data-test="city-next-btn" class="gt-btn gt-btn-sm mt-3 w-full justify-center bg-[#0b0b0b] py-2 text-xs text-[#fffdf5]">
                                      Kota Berikutnya (${this.roundIndex + 2}/5)
                                    </button>`
                                  : ''
                              }
                            </div>`
                          : `<div class="rounded-[12px] border border-dashed border-[#0b0b0b] bg-[#f4efe2] p-4" data-test="city-awaiting-pin">
                              <p class="gt-mono text-xs font-bold text-[#0b0b0b]">Ketuk globe 3D untuk meletakkan pin</p>
                              <p class="gt-prose mt-1 text-xs text-[#555249]">Jarak dalam 25 km mendapat 1.000 poin penuh! Skor menurun eksponensial hingga 0 poin antar benua.</p>
                            </div>`
                      }

                      <div class="mt-3 space-y-1.5">
                        ${this.cities
                          .map((c, idx) => {
                            const r = this.results[idx];
                            return `<div class="flex items-center justify-between rounded-[8px] border border-[#0b0b0b]/20 bg-[#fffdf5] px-3 py-1.5">
                              <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${idx + 1}. ${escapeHtml(c.name)}</span>
                              <span class="gt-mono text-xs ${r ? 'font-bold text-[#10b25a]' : 'text-[#7a776e]'}">
                                ${r ? `${formatKm(r.distanceKm)} · ${r.score} poin` : 'Menunggu'}
                              </span>
                            </div>`;
                          })
                          .join('')}
                      </div>
                    `
                }
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-cg-globe-slot');
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(globeOpts);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...globeOpts,
        onClickGlobe: ({ lat, lon }) => this.handlePinDrop(lat, lon),
      });
    }

    this.bindEvents(totalScore);
  }

  bindEvents(totalScore) {
    this.root.querySelectorAll('[data-gs-cg-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        if (b.dataset.gsCgMode === 'daily') {
          this.initDaily();
          this.render();
        } else {
          this.startRandom();
        }
      });
    });

    this.root.querySelectorAll('[data-gs-cg-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.tab = b.dataset.gsCgTab;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-cg-round]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.roundIndex = Number(b.dataset.gsCgRound);
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-cg-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsCgAction;
        if (act === 'next') {
          playTick();
          this.roundIndex = Math.min(this.cities.length - 1, this.roundIndex + 1);
          this.focusSeq += 1;
          this.focusTarget = { lat: 20, lon: 10, zoom: 1.15, seq: this.focusSeq };
          this.render();
        } else if (act === 'random') {
          playTick();
          this.startRandom();
        } else if (act === 'share') {
          playTick();
          const rank = getCityRank(totalScore);
          const avgKm = Math.round(
            this.results.reduce((s, r) => s + (r?.distanceKm || 0), 0) / Math.max(1, this.results.length)
          );
          const text = `Sapa Asia · Tebak Kota 3D · ${this.mode === 'daily' ? `Harian #${this.dayNumber}` : 'Acak 5'}\nSkor: ${totalScore.toLocaleString('en-US')}/5.000 · Rata-rata meleset ${formatKm(avgKm)}`;
          this.openShare(
            {
              gameSlug: 'city-guesser',
              gameLabel: 'Tebak Kota 3D',
              editionLabel: this.mode === 'daily' ? `HARIAN #${this.dayNumber}` : 'ACAK 5',
              eyebrow: 'KETEPATAN PIN BUTA',
              headline: `${totalScore.toLocaleString('en-US')} / 5.000 POIN`,
              scoreValue: `RATA-RATA MELESET ${formatKm(avgKm)}`,
              subline: `Peringkat ${rank.tier} (${rank.label}) di 5 kota dunia`,
              stats: [
                { label: 'Peringkat', value: rank.tier },
                { label: 'Pin Terbaik', value: formatKm(Math.min(...this.results.map((r) => r?.distanceKm ?? 9999))) },
                { label: 'Rata-rata Meleset', value: formatKm(avgKm) },
              ],
              stubBadge: `PERINGKAT ${rank.tier}`,
              celebrating: totalScore >= 3200,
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
      submitOfflineLeaderboardEntry('city-guesser', todayIso(), {
        playerName: name,
        score: totalScore,
        secondary: `${this.results.filter((r) => (r?.distanceKm ?? 9999) <= 400).length}/5 dekat`,
        sortValue: -totalScore,
      });
      playTick();
      this.render();
    });
  }
}

// ===========================================================================
// 5. COUNTRY OUTLINE QUIZ VIEW (Flash 3s + Unlimited Classic)
// ===========================================================================
export class OutlineQuizView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.variant = 'flash'; // 'flash' | 'classic'
    this.flashMode = 'daily'; // 'daily' | 'random'
    this.tab = 'play';
    this.dayNumber = 0;
    this.flashCountries = [];
    this.flashRound = 0;
    this.flashState = []; // { pickedIds: [], peeksUsed: 0, solved: false, finished: false, score: 0 }
    this.flashHidden = false;
    this.flashTimer = 0;

    // Classic mode
    this.classicTarget = null;
    this.classicGuesses = [];
    this.classicSearch = '';
    this.classicFinished = false;
    this.classicSolved = false;
    this.focusSeq = 1;
    this.focusTarget = { lat: 20, lon: 15, zoom: 1.15, seq: 1 };

    this.initFlashDaily();
    this.initClassicRound(false);
  }

  destroy() {
    if (this.flashTimer) {
      window.clearTimeout(this.flashTimer);
      this.flashTimer = 0;
    }
    this.globe?.destroy();
    this.globe = null;
    this.globeHost = null;
  }

  scheduleFlashHide() {
    if (this.flashTimer) window.clearTimeout(this.flashTimer);
    this.flashHidden = false;
    const st = this.flashState[this.flashRound];
    if (this.variant !== 'flash' || !st || st.finished) return;
    this.flashTimer = window.setTimeout(() => {
      this.flashHidden = true;
      const box = this.root.querySelector('[data-gs-oq-silhouette]');
      const btn = this.root.querySelector('[data-gs-oq-peek]');
      if (box) {
        box.classList.add('opacity-10');
        box.setAttribute('data-flash-hidden', 'true');
      }
      if (btn) btn.removeAttribute('disabled');
    }, 3000);
  }

  initFlashDaily() {
    const data = getLoadedData();
    if (!data) return;
    const dateIso = todayIso();
    const daily = getDailyOutlineFlash(dateIso, data);
    this.flashMode = 'daily';
    this.dayNumber = daily.dayNumber;
    this.flashCountries = daily.countries;
    const saved = readMiniState().data.outlineFlashDaily[dateIso];
    if (saved && Array.isArray(saved.rounds) && saved.rounds.length === this.flashCountries.length) {
      this.flashState = saved.rounds;
      const firstOpen = this.flashState.findIndex((r) => !r.finished);
      this.flashRound = firstOpen >= 0 ? firstOpen : 0;
    } else {
      this.flashState = this.flashCountries.map(() => ({
        pickedIds: [],
        peeksUsed: 0,
        solved: false,
        finished: false,
        score: 0,
      }));
      this.flashRound = 0;
    }
    this.scheduleFlashHide();
  }

  startFlashRandom() {
    const data = getLoadedData();
    if (!data) return;
    this.flashMode = 'random';
    this.flashCountries = getRandomOutlineFlash(
      this.flashCountries.map((c) => c.id),
      data
    );
    this.flashState = this.flashCountries.map(() => ({
      pickedIds: [],
      peeksUsed: 0,
      solved: false,
      finished: false,
      score: 0,
    }));
    this.flashRound = 0;
    this.scheduleFlashHide();
    this.render();
  }

  initClassicRound(shouldRender = true) {
    const data = getLoadedData();
    if (!data) return;
    const st = readOutlineClassicState();
    this.classicTarget = pickRandomOutlineClassicCountry(st.solvedIds.slice(-15), data);
    this.classicGuesses = [];
    this.classicSearch = '';
    this.classicFinished = false;
    this.classicSolved = false;
    if (shouldRender) this.render();
  }

  handleGlobeClick(lat, lon) {
    const country = findOutlineCountryNearCoord(lat, lon);
    if (!country) return;

    if (this.variant === 'flash') {
      const target = this.flashCountries[this.flashRound];
      const st = this.flashState[this.flashRound];
      if (!target || !st || st.finished) return;
      if (st.pickedIds.includes(country.id)) return;
      st.pickedIds.push(country.id);
      const ev = evaluateOutlineFlashRound(target, st);
      if (ev.solved) {
        st.solved = true;
        st.finished = true;
        st.score = ev.score;
        this.flashHidden = false;
        this.focusSeq += 1;
        this.focusTarget = { lat: target.centroid.lat, lon: target.centroid.lon, zoom: 1.7, seq: this.focusSeq };
        const allDone = this.flashState.every((r) => r.finished);
        if (allDone) playVictory();
        else playHop();
        recordCollectionReward({
          source: 'country-outline-quiz',
          countryId: target.id,
          isDaily: this.flashMode === 'daily',
          completedRun: this.flashMode === 'daily' && allDone,
          eventKey: `${this.flashMode}:outline:${todayIso()}:${target.id}`,
          statDelta: { outlineSolved: 1 },
        });
      } else if (ev.wrongClicks >= 3) {
        st.solved = false;
        st.finished = true;
        st.score = 0;
        this.flashHidden = false;
        this.focusSeq += 1;
        this.focusTarget = { lat: target.centroid.lat, lon: target.centroid.lon, zoom: 1.6, seq: this.focusSeq };
        playFailure();
      } else {
        playWrong();
      }

      if (this.flashMode === 'daily') {
        const dateIso = todayIso();
        const totalScore = this.flashState.reduce((s, r) => s + r.score, 0);
        saveOutlineFlashDaily(dateIso, {
          dateIso,
          dayNumber: this.dayNumber,
          completed: this.flashState.every((r) => r.finished),
          totalScore,
          rounds: this.flashState,
        });
      } else if (this.flashState.every((r) => r.finished)) {
        updateOutlineFlashBestScore(this.flashState.reduce((s, r) => s + r.score, 0));
      }
      this.render();
      return;
    }

    // Classic mode globe pick
    this.submitClassicGuess(country);
  }

  submitClassicGuess(country) {
    if (!this.classicTarget || this.classicFinished || !country) return;
    if (this.classicGuesses.some((g) => g.country.id === country.id)) return;
    const ev = evaluateOutlineClassicGuess(country, this.classicTarget);
    this.classicGuesses.push(ev);
    this.classicSearch = '';
    const st = readOutlineClassicState();
    if (ev.isCorrect) {
      this.classicFinished = true;
      this.classicSolved = true;
      const nextStreak = st.streak + 1;
      writeOutlineClassicState({
        streak: nextStreak,
        bestStreak: Math.max(st.bestStreak, nextStreak),
        solvedIds: [...new Set([...st.solvedIds, this.classicTarget.id])].slice(-60),
      });
      this.focusSeq += 1;
      this.focusTarget = { lat: this.classicTarget.centroid.lat, lon: this.classicTarget.centroid.lon, zoom: 1.6, seq: this.focusSeq };
      playVictory();
      recordCollectionReward({
        source: 'country-outline-quiz',
        countryId: this.classicTarget.id,
        isDaily: false,
        completedRun: false,
        eventKey: `classic:outline:${todayIso()}:${this.classicTarget.id}:${this.classicGuesses.length}`,
        statDelta: { outlineSolved: 1 },
      });
    } else if (this.classicGuesses.length >= 6) {
      this.classicFinished = true;
      this.classicSolved = false;
      writeOutlineClassicState({ ...st, streak: 0 });
      this.focusSeq += 1;
      this.focusTarget = { lat: this.classicTarget.centroid.lat, lon: this.classicTarget.centroid.lon, zoom: 1.5, seq: this.focusSeq };
      playFailure();
    } else {
      playWrong();
    }
    this.render();
  }

  render() {
    const data = getLoadedData();
    if (!data) return;
    const dateIso = todayIso();
    const { data: mini } = readMiniState();
    const classicState = readOutlineClassicState();
    const board = getOfflineLeaderboard('outline-flash', dateIso);

    const isFlash = this.variant === 'flash';
    const target = isFlash ? this.flashCountries[this.flashRound] : this.classicTarget;
    if (!target) return;
    const svg = buildOutlineSvg(target, 340, 200, 18);

    const flashSt = isFlash ? this.flashState[this.flashRound] : null;
    const flashTotal = this.flashState.reduce((s, r) => s + r.score, 0);
    const flashAllDone = this.flashState.every((r) => r.finished);
    const flashRank = getOutlineFlashRank(flashTotal);

    const highlightedCountries = {};
    if (isFlash) {
      for (const pid of flashSt.pickedIds) {
        highlightedCountries[pid] = pid === target.id ? 'correct' : 'wrong';
      }
      if (flashSt.finished) highlightedCountries[target.id] = 'correct';
    } else {
      for (const g of this.classicGuesses) {
        highlightedCountries[g.country.id] = g.isCorrect ? 'correct' : 'wrong';
      }
      if (this.classicFinished) highlightedCountries[target.id] = 'correct';
    }

    const globeOpts = {
      theme: 'quiz',
      highlightedCountries,
      focusTarget: this.focusTarget,
      interactiveClick: isFlash ? !flashSt.finished : !this.classicFinished,
      heightClass: 'h-[400px] sm:h-[480px]',
      ariaLabel: 'Globe 3D Kuis Bentuk Negara',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    const searchMatches = !isFlash && !this.classicFinished ? searchOutlineCountries(this.classicSearch, 6, data) : [];

    this.root.innerHTML = `
      <main class="flex-1" data-test="country-outline-quiz-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-gs-oq-variant="flash" data-test="outline-variant-flash"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${isFlash ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Kilat 3 dtk Harian 5
              </button>
              <button type="button" data-gs-oq-variant="classic" data-test="outline-variant-classic"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${!isFlash ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Klasik Tanpa Batas
              </button>
              ${
                isFlash
                  ? `<button type="button" data-gs-oq-fmode="daily" class="gt-chip cursor-pointer ${this.flashMode === 'daily' ? 'gt-chip-ink' : 'bg-[#f4efe2]'} text-[10px]">Harian #${this.dayNumber}</button>
                     <button type="button" data-gs-oq-fmode="random" class="gt-chip cursor-pointer ${this.flashMode === 'random' ? 'gt-chip-ink' : 'bg-[#f4efe2]'} text-[10px]">Acak 5</button>
                     <span class="gt-chip gt-chip-voltage text-[10px]">${flashTotal.toLocaleString('en-US')} POIN</span>`
                  : `<span class="gt-chip gt-chip-voltage text-[10px]">Beruntun ${classicState.streak}</span>
                     <span class="gt-chip bg-[#f4efe2] text-[10px]">Terbaik ${classicState.bestStreak}</span>`
              }
            </div>
            ${
              isFlash
                ? `<div class="flex gap-1.5">
                    <button type="button" data-gs-oq-tab="play" class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.tab === 'play' ? 'bg-[#0b0b0b] text-[#ffe600]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">Main</button>
                    <button type="button" data-gs-oq-tab="rank" class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.tab === 'rank' ? 'bg-[#0b0b0b] text-[#ffe600]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">Klasemen</button>
                  </div>`
                : ''
            }
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="gt-card bg-[#fffdf5] p-4">
                <div class="flex items-center justify-between gap-2 border-b border-dashed border-[#0b0b0b] pb-2.5">
                  <div>
                    <span class="gt-mono text-[10px] font-bold uppercase text-[#7a776e]">${isFlash ? `Ronde ${this.flashRound + 1}/5 · Memori 3 dtk` : 'Mode Klasik Worldle (6 Kesempatan)'}</span>
                    <h1 class="gt-display text-3xl leading-none text-[#0b0b0b]">SILUET MISTERIUS</h1>
                  </div>
                  ${
                    isFlash && !flashSt.finished
                      ? `<button type="button" data-gs-oq-peek="true" data-test="outline-peek-btn" ${!this.flashHidden ? 'disabled' : ''}
                          class="gt-btn gt-btn-sm bg-[#ffe600] px-2.5 py-1 text-xs text-[#0b0b0b] disabled:opacity-40">
                          Intip (-150)
                        </button>`
                      : ''
                  }
                </div>

                <div class="mt-3 flex items-center justify-center rounded-[12px] border border-[#0b0b0b] bg-[#f4efe2] p-3">
                  <div data-gs-oq-silhouette="true" class="transition-opacity duration-200 ${isFlash && this.flashHidden && !flashSt.finished ? 'opacity-10' : ''}">
                    <svg viewBox="${svg.viewBox}" class="h-44 w-full max-w-[300px]">
                      ${svg.paths
                        .map((d) => `<path d="${d}" fill="#ffe600" stroke="#0b0b0b" stroke-width="2" stroke-linejoin="round"></path>`)
                        .join('')}
                    </svg>
                  </div>
                </div>

                ${
                  isFlash
                    ? `
                      ${
                        this.tab === 'rank'
                          ? `<div class="mt-3">${renderOfflineBoardHtml({
                              board,
                              title: `Peringkat Kuis Bentuk Harian #${this.dayNumber}`,
                              scoreFormatter: (r) => `${r.score.toLocaleString('en-US')} poin`,
                              canSubmit: this.flashMode === 'daily' && flashAllDone,
                              playerName: mini.outlinePlayerName,
                              submitDataTestPrefix: 'oq',
                            })}</div>`
                          : `
                            <div class="mt-3 flex flex-wrap gap-1.5">
                              ${this.flashCountries
                                .map((_, idx) => {
                                  const s = this.flashState[idx];
                                  return `<button type="button" data-gs-oq-fround="${idx}"
                                    class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-[11px] font-bold ${
                                      idx === this.flashRound
                                        ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b]'
                                        : s.solved
                                        ? 'bg-[#edf9f2] text-[#10b25a]'
                                        : s.finished
                                        ? 'text-[#b91c1c]'
                                        : 'border-[#0b0b0b]/30 bg-[#fffdf5]'
                                    }" style="${idx !== this.flashRound && s.finished && !s.solved ? 'background:#ffe5ec;border-color:#e53935;' : idx !== this.flashRound && s.solved ? 'border-color:#10b25a;' : ''}">
                                    #${idx + 1} ${s.solved ? '✓' : s.finished ? '✕' : ''}
                                  </button>`;
                                })
                                .join('')}
                            </div>
                            ${
                              flashAllDone
                                ? `<div class="mt-3 rounded-[12px] border-2 border-[#0b0b0b] bg-[#edf9f2] p-3.5" data-test="outline-flash-summary">
                                    <span class="gt-chip gt-chip-mint text-[10px]">HARIAN 5 SELESAI · PERINGKAT ${flashRank.tier}</span>
                                    <p class="gt-display mt-1 text-3xl leading-none text-[#0b0b0b]">${flashTotal.toLocaleString('en-US')} / 5,000</p>
                                    <div class="mt-2.5 flex flex-wrap gap-2">
                                      <button type="button" data-gs-oq-action="share-flash" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1 text-xs text-[#0b0b0b]">${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan</button>
                                      <button type="button" data-gs-oq-action="random-flash" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1 text-xs text-[#0b0b0b]">Acak 5</button>
                                    </div>
                                  </div>`
                                : ''
                            }
                            ${
                              flashSt.finished
                                ? `<div class="mt-3 rounded-[10px] border border-[#0b0b0b] p-3 ${flashSt.solved ? 'bg-[#edf9f2]' : ''}" style="${flashSt.solved ? '' : 'background:#ffe5ec;'}">
                                    <strong class="gt-display text-2xl text-[#0b0b0b]">${escapeHtml(target.name)}</strong>
                                    <span class="gt-mono ml-2 text-xs font-bold">${flashSt.solved ? `+${flashSt.score} poin` : 'Meleset (0 poin)'}</span>
                                    ${
                                      this.flashRound < this.flashCountries.length - 1
                                        ? `<button type="button" data-gs-oq-action="next-flash" class="gt-btn gt-btn-sm mt-2 w-full justify-center bg-[#0b0b0b] py-1.5 text-xs text-[#fffdf5]">Siluet Berikutnya</button>`
                                        : ''
                                    }
                                  </div>`
                                : `<p class="gt-prose mt-3 text-xs text-[#555249]">Klik negara yang cocok di globe 3D (sisa ${3 - flashSt.pickedIds.filter((id) => id !== target.id).length} kesempatan).</p>`
                            }
                          `
                      }
                    `
                    : `
                      ${
                        !this.classicFinished
                          ? `<div class="mt-3">
                              <input type="text" value="${escapeHtml(this.classicSearch)}" placeholder="Ketik nama negara atau klik globe..." data-test="outline-classic-input"
                                class="gt-mono w-full rounded-[10px] border border-[#0b0b0b] bg-[#fffdf5] px-3 py-2 text-xs text-[#0b0b0b]" />
                              ${
                                this.classicSearch.trim() && searchMatches.length > 0
                                  ? `<div class="mt-1.5 overflow-y-auto rounded-[10px] border border-[#0b0b0b] bg-[#fffdf5] p-1" style="max-height:10rem;">
                                      ${searchMatches
                                        .map(
                                          (m) => `
                                        <button type="button" data-gs-oq-pick="${m.id}"
                                          class="gt-mono flex w-full cursor-pointer items-center justify-between rounded-[6px] border-0 bg-transparent px-2.5 py-1.5 text-left text-xs text-[#0b0b0b] hover:bg-[#ffe600]">
                                          <span>${escapeHtml(m.name)}</span>
                                          <span class="text-[10px] text-[#7a776e]">${escapeHtml(continentLabel(m.continent))}</span>
                                        </button>`
                                        )
                                        .join('')}
                                    </div>`
                                  : ''
                              }
                            </div>`
                          : `<div class="mt-3 rounded-[10px] border border-[#0b0b0b] p-3 ${this.classicSolved ? 'bg-[#edf9f2]' : ''}" style="${this.classicSolved ? '' : 'background:#ffe5ec;'}" data-test="outline-classic-result">
                              <span class="gt-chip ${this.classicSolved ? 'gt-chip-mint' : 'gt-chip-ink'} text-[10px]">${this.classicSolved ? 'TERPECAHKAN' : 'KESEMPATAN HABIS'}</span>
                              <h2 class="gt-display mt-1 text-3xl text-[#0b0b0b]">${escapeHtml(target.name)}</h2>
                              <button type="button" data-gs-oq-action="next-classic" data-test="outline-next-classic-btn" class="gt-btn gt-btn-sm mt-2 w-full justify-center bg-[#ffe600] py-1.5 text-xs text-[#0b0b0b]">
                                Negara Berikutnya
                              </button>
                            </div>`
                      }
                      <div class="mt-3 space-y-1.5">
                        ${this.classicGuesses
                          .map(
                            (g) => `
                          <div class="flex items-center justify-between rounded-[8px] border border-[#0b0b0b]/25 bg-[#f4efe2] px-3 py-1.5">
                            <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${escapeHtml(g.country.name)}</span>
                            <span class="gt-mono text-xs font-bold ${g.isCorrect ? 'text-[#10b25a]' : 'text-[#555249]'}">
                              ${g.isCorrect ? '🎯 100%' : `${g.arrow} ${formatKm(g.distanceKm)} · ${g.proximityPct}%`}
                            </span>
                          </div>`
                          )
                          .join('')}
                      </div>
                    `
                }
              </div>
            </div>

            <div class="lg:col-span-7">
              <div class="gt-card overflow-hidden bg-[#f4efe2]">
                <div class="flex items-center justify-between border-b border-[#0b0b0b]/20 bg-[#fffdf5] px-4 py-2">
                  <span class="gt-mono text-xs font-bold text-[#0b0b0b]">Klik negara di globe 3D</span>
                  <span class="gt-mono text-[11px] text-[#7a776e]">${escapeHtml(continentLabel(target.continent))}</span>
                </div>
                <div id="gs-oq-globe-slot"></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-oq-globe-slot');
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(globeOpts);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...globeOpts,
        onClickGlobe: ({ lat, lon }) => this.handleGlobeClick(lat, lon),
      });
    }

    this.bindEvents(flashTotal, data);
  }

  bindEvents(flashTotal, data) {
    this.root.querySelectorAll('[data-gs-oq-variant]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.variant = b.dataset.gsOqVariant;
        if (this.variant === 'flash') this.scheduleFlashHide();
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-oq-fmode]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        if (b.dataset.gsOqFmode === 'daily') {
          this.initFlashDaily();
          this.render();
        } else {
          this.startFlashRandom();
        }
      });
    });

    this.root.querySelectorAll('[data-gs-oq-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.tab = b.dataset.gsOqTab;
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-oq-fround]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.flashRound = Number(b.dataset.gsOqFround);
        this.scheduleFlashHide();
        this.render();
      });
    });

    this.root.querySelector('[data-gs-oq-peek]')?.addEventListener('click', () => {
      const st = this.flashState[this.flashRound];
      if (!st || st.finished) return;
      playCompassHint();
      st.peeksUsed += 1;
      this.flashHidden = false;
      this.scheduleFlashHide();
      this.render();
    });

    const classicInput = this.root.querySelector('[data-test="outline-classic-input"]');
    if (classicInput) {
      classicInput.addEventListener('input', () => {
        const pos = classicInput.selectionStart;
        this.classicSearch = classicInput.value;
        this.render();
        const nextEl = this.root.querySelector('[data-test="outline-classic-input"]');
        if (nextEl) {
          nextEl.focus();
          try {
            nextEl.setSelectionRange(pos, pos);
          } catch {}
        }
      });
    }

    this.root.querySelectorAll('[data-gs-oq-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        const { byId } = getOutlineCountries(data);
        const c = byId.get(b.dataset.gsOqPick);
        if (c) this.submitClassicGuess(c);
      });
    });

    this.root.querySelectorAll('[data-gs-oq-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsOqAction;
        if (act === 'next-flash') {
          playTick();
          this.flashRound = Math.min(this.flashCountries.length - 1, this.flashRound + 1);
          this.scheduleFlashHide();
          this.render();
        } else if (act === 'random-flash') {
          playTick();
          this.startFlashRandom();
        } else if (act === 'next-classic') {
          playTick();
          this.initClassicRound(true);
        } else if (act === 'share-flash') {
          playTick();
          const rank = getOutlineFlashRank(flashTotal);
          const solved = this.flashState.filter((r) => r.solved).length;
          const text = `Sapa Asia · Kuis Bentuk Negara · ${this.flashMode === 'daily' ? `Harian #${this.dayNumber}` : 'Acak 5'}\nSkor: ${flashTotal.toLocaleString('en-US')}/5.000 (${solved}/5 terpecahkan)`;
          this.openShare(
            {
              gameSlug: 'country-outline-quiz',
              gameLabel: 'Kuis Bentuk Negara',
              editionLabel: this.flashMode === 'daily' ? `HARIAN #${this.dayNumber}` : 'ACAK 5',
              eyebrow: 'MEMORI KILAT 3 DETIK',
              headline: `${solved} DARI 5 SILUET`,
              scoreValue: `${flashTotal.toLocaleString('en-US')} POIN`,
              subline: `Peringkat ${rank.tier} (${rank.label})`,
              stats: [
                { label: 'Terpecahkan', value: `${solved}/5` },
                { label: 'Intipan', value: String(this.flashState.reduce((s, r) => s + r.peeksUsed, 0)) },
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

    const lbForm = this.root.querySelector('[data-gs-lb-form]');
    lbForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = lbForm.querySelector('input');
      const name = (input?.value || '').trim() || 'Penjelajah';
      setOutlinePlayerName(name);
      submitOfflineLeaderboardEntry('outline-flash', todayIso(), {
        playerName: name,
        score: flashTotal,
        secondary: `${this.flashState.filter((r) => r.solved).length}/5 terpecahkan`,
        sortValue: -flashTotal,
      });
      playTick();
      this.render();
    });
  }
}

// ===========================================================================
// 6. 3D FLAG MAP QUIZ VIEW (189 Sovereign SVG Flags)
// ===========================================================================
export class FlagQuizView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.mode = 'daily'; // 'daily' | 'streak'
    this.region = 'all';
    this.confusableOnly = false;
    this.dayNumber = 0;
    this.countries = [];
    this.roundIndex = 0;
    this.roundsState = []; // { guesses: [], solved: false, finished: false, score: 0 }
    this.streakCountry = null;
    this.streakGuesses = [];
    this.streakFinished = false;
    this.streakSolved = false;
    this.focusSeq = 1;
    this.focusTarget = { lat: 20, lon: 10, zoom: 1.15, seq: 1 };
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
    const daily = getDailyFlagQuiz(dateIso, data);
    this.mode = 'daily';
    this.dayNumber = daily.dayNumber;
    this.countries = daily.countries;
    const fqState = readFlagQuizState();
    const saved = fqState.daily[dateIso];
    if (saved && Array.isArray(saved.rounds) && saved.rounds.length === this.countries.length) {
      this.roundsState = saved.rounds;
      const firstOpen = this.roundsState.findIndex((r) => !r.finished);
      this.roundIndex = firstOpen >= 0 ? firstOpen : 0;
    } else {
      this.roundsState = this.countries.map(() => ({
        guesses: [],
        solved: false,
        finished: false,
        score: 0,
      }));
      this.roundIndex = 0;
    }
  }

  nextStreakCountry() {
    const data = getLoadedData();
    if (!data) return;
    this.mode = 'streak';
    this.streakCountry = getRandomFlagCountry(
      {
        region: this.region,
        confusableOnly: this.confusableOnly,
        excludeIds: this.streakCountry ? [this.streakCountry.id] : [],
      },
      data
    );
    this.streakGuesses = [];
    this.streakFinished = false;
    this.streakSolved = false;
    this.focusSeq += 1;
    this.focusTarget = { lat: 20, lon: 10, zoom: 1.15, seq: this.focusSeq };
    this.render();
  }

  handleGlobeClick(country) {
    if (!country) return;
    const data = getLoadedData();
    const flagMap = new Map(getFlagCountries(data).map((c) => [c.id, c]));
    const picked = flagMap.get(country.id) ?? country;

    if (this.mode === 'daily') {
      const target = this.countries[this.roundIndex];
      const rs = this.roundsState[this.roundIndex];
      if (!target || !rs || rs.finished) return;
      if (rs.guesses.some((g) => g.country.id === picked.id)) return;
      const ev = evaluateFlagGuess(picked, target);
      rs.guesses.push({ country: { id: picked.id, name: picked.name }, ...ev });
      if (ev.isCorrect) {
        rs.solved = true;
        rs.finished = true;
        rs.score = scoreFlagRound(rs.guesses.length, true);
        this.focusSeq += 1;
        this.focusTarget = { lat: target.centroid.lat, lon: target.centroid.lon, zoom: 1.7, seq: this.focusSeq };
        const allDone = this.roundsState.every((r) => r.finished);
        if (allDone) playVictory();
        else playHop();
        recordCollectionReward({
          source: 'flag-map-quiz',
          countryId: target.id,
          isDaily: true,
          completedRun: allDone,
          eventKey: `daily:flag:${todayIso()}:${target.id}`,
        });
      } else if (rs.guesses.length >= 3) {
        rs.solved = false;
        rs.finished = true;
        rs.score = 0;
        this.focusSeq += 1;
        this.focusTarget = { lat: target.centroid.lat, lon: target.centroid.lon, zoom: 1.6, seq: this.focusSeq };
        playFailure();
      } else {
        playWrong();
      }

      const fqState = readFlagQuizState();
      const dateIso = todayIso();
      writeFlagQuizState({
        ...fqState,
        daily: {
          ...fqState.daily,
          [dateIso]: {
            completed: this.roundsState.every((r) => r.finished),
            totalScore: this.roundsState.reduce((s, r) => s + r.score, 0),
            rounds: this.roundsState,
          },
        },
      });
      this.render();
      return;
    }

    // Streak mode
    const target = this.streakCountry;
    if (!target || this.streakFinished) return;
    if (this.streakGuesses.some((g) => g.country.id === picked.id)) return;
    const ev = evaluateFlagGuess(picked, target);
    this.streakGuesses.push(ev);
    const fqState = readFlagQuizState();
    if (ev.isCorrect) {
      this.streakFinished = true;
      this.streakSolved = true;
      const nextStreak = fqState.currentStreak + 1;
      writeFlagQuizState({
        ...fqState,
        currentStreak: nextStreak,
        bestStreak: Math.max(fqState.bestStreak, nextStreak),
      });
      this.focusSeq += 1;
      this.focusTarget = { lat: target.centroid.lat, lon: target.centroid.lon, zoom: 1.7, seq: this.focusSeq };
      playVictory();
      recordCollectionReward({
        source: 'flag-map-quiz',
        countryId: target.id,
        isDaily: false,
        completedRun: false,
        eventKey: `streak:flag:${todayIso()}:${target.id}:${nextStreak}`,
      });
    } else if (this.streakGuesses.length >= 3) {
      this.streakFinished = true;
      this.streakSolved = false;
      writeFlagQuizState({ ...fqState, currentStreak: 0 });
      this.focusSeq += 1;
      this.focusTarget = { lat: target.centroid.lat, lon: target.centroid.lon, zoom: 1.6, seq: this.focusSeq };
      playFailure();
    } else {
      playWrong();
    }
    this.render();
  }

  render() {
    const fqState = readFlagQuizState();
    const isDaily = this.mode === 'daily';
    const target = isDaily ? this.countries[this.roundIndex] : this.streakCountry;
    if (!target) return;
    const rs = isDaily ? this.roundsState[this.roundIndex] : null;
    const guesses = isDaily ? rs.guesses : this.streakGuesses;
    const finished = isDaily ? rs.finished : this.streakFinished;
    const solved = isDaily ? rs.solved : this.streakSolved;
    const totalScore = this.roundsState.reduce((s, r) => s + r.score, 0);
    const allDone = isDaily && this.roundsState.every((r) => r.finished);
    const rank = getFlagRank(totalScore);
    const confTip = getConfusableTipForCountry(target.id);

    const highlightedCountries = {};
    for (const g of guesses) {
      highlightedCountries[g.country.id] = g.isCorrect ? 'correct' : 'wrong';
    }
    if (finished) highlightedCountries[target.id] = 'correct';

    const globeOpts = {
      theme: 'quiz',
      highlightedCountries,
      focusTarget: this.focusTarget,
      interactiveClick: !finished,
      heightClass: 'h-[420px] sm:h-[500px]',
      ariaLabel: 'Globe 3D Kuis Peta Bendera',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    const regions = ['all', 'Africa', 'Asia', 'Europe', 'Americas', 'Oceania'];

    this.root.innerHTML = `
      <main class="flex-1" data-test="flag-map-quiz-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-gs-fq-mode="daily" data-test="flag-mode-daily"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${isDaily ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Harian 5 #${this.dayNumber}
              </button>
              <button type="button" data-gs-fq-mode="streak" data-test="flag-mode-streak"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${!isDaily ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Beruntun Tanpa Batas
              </button>
              ${
                isDaily
                  ? `<span class="gt-chip gt-chip-voltage text-[10px]">${totalScore.toLocaleString('en-US')} POIN</span>`
                  : `<span class="gt-chip gt-chip-voltage text-[10px]">Beruntun ${fqState.currentStreak}</span>
                     <span class="gt-chip bg-[#f4efe2] text-[10px]">Terbaik ${fqState.bestStreak}</span>`
              }
            </div>
            ${
              !isDaily
                ? `<div class="flex flex-wrap items-center gap-1">
                    ${regions
                      .map(
                        (reg) => `
                      <button type="button" data-gs-fq-region="${reg}"
                        class="gt-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${this.region === reg && !this.confusableOnly ? 'border-[#0b0b0b] bg-[#0b0b0b] text-[#fffdf5]' : 'border-[#0b0b0b]/30 bg-[#f4efe2]'}">
                        ${reg === 'all' ? 'Dunia' : continentLabel(reg)}
                      </button>`
                      )
                      .join('')}
                    <button type="button" data-gs-fq-confusable="true"
                      class="gt-mono cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${this.confusableOnly ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b]' : 'border-[#0b0b0b]/30 bg-[#f4efe2]'}">
                      Bendera Serupa
                    </button>
                  </div>`
                : ''
            }
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="gt-card bg-[#fffdf5] p-4">
                <span class="gt-mono text-[11px] font-semibold text-[#7a776e]">
                  ${isDaily ? `Bendera ${this.roundIndex + 1} dari 5 · 189 negara berdaulat` : 'Identifikasi bendera tanpa batas'}
                </span>
                <h1 class="gt-display mt-0.5 text-3xl leading-none text-[#0b0b0b]">Temukan bendera ini di globe</h1>

                <div class="mt-3 flex items-center justify-center rounded-[12px] border border-[#0b0b0b]/25 bg-[#f4efe2] p-4">
                  <img src="${target.flagUrl}" alt="Bendera negara misterius" width="240" height="160" data-test="flag-quiz-img"
                    class="h-36 w-auto max-w-full rounded-[8px] border border-[#0b0b0b]/30 bg-[#fffdf5] object-contain" />
                </div>

                ${
                  isDaily
                    ? `<div class="mt-3 flex flex-wrap gap-1.5">
                        ${this.countries
                          .map((_, idx) => {
                            const s = this.roundsState[idx];
                            return `<button type="button" data-gs-fq-round="${idx}"
                              class="gt-mono cursor-pointer rounded-[8px] border px-2.5 py-1 text-[11px] font-bold ${
                                idx === this.roundIndex
                                  ? 'border-[#0b0b0b] bg-[#ffe600] text-[#0b0b0b]'
                                  : s.solved
                                  ? 'bg-[#edf9f2] text-[#10b25a]'
                                  : s.finished
                                  ? 'text-[#b91c1c]'
                                  : 'border-[#0b0b0b]/30 bg-[#fffdf5]'
                              }" style="${idx !== this.roundIndex && s.finished && !s.solved ? 'background:#ffe5ec;border-color:#e53935;' : idx !== this.roundIndex && s.solved ? 'border-color:#10b25a;' : ''}">
                              #${idx + 1} ${s.solved ? '✓' : s.finished ? '✕' : ''}
                            </button>`;
                          })
                          .join('')}
                      </div>`
                    : ''
                }

                ${
                  allDone
                    ? `<div class="mt-3 rounded-[12px] border-2 border-[#0b0b0b] bg-[#edf9f2] p-3.5" data-test="flag-daily-summary">
                        <span class="gt-chip gt-chip-mint text-[10px]">HARIAN 5 SELESAI · PERINGKAT ${rank.tier}</span>
                        <p class="gt-display mt-1 text-3xl leading-none text-[#0b0b0b]">${totalScore.toLocaleString('en-US')} / 5,000</p>
                        <button type="button" data-gs-fq-action="share" class="gt-btn gt-btn-sm mt-2 bg-[#ffe600] px-3 py-1 text-xs text-[#0b0b0b]">
                          ${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan Skor Bendera
                        </button>
                      </div>`
                    : ''
                }

                ${
                  finished
                    ? `<div class="mt-3 rounded-[10px] border border-[#0b0b0b] p-3 ${solved ? 'bg-[#edf9f2]' : ''}" style="${solved ? '' : 'background:#ffe5ec;'}" data-test="flag-round-reveal">
                        <strong class="gt-display text-2xl text-[#0b0b0b]">${escapeHtml(target.name)}</strong>
                        <span class="gt-mono ml-2 text-xs font-bold">${escapeHtml(target.continent)}</span>
                        ${
                          confTip
                            ? `<p class="gt-prose mt-1.5 text-xs text-[#4a4843]"><strong>Tips (${escapeHtml(confTip.label)}):</strong> ${escapeHtml(confTip.tip)}</p>`
                            : ''
                        }
                        ${
                          isDaily && this.roundIndex < this.countries.length - 1
                            ? `<button type="button" data-gs-fq-action="next-daily" class="gt-btn gt-btn-sm mt-2 w-full justify-center bg-[#0b0b0b] py-1.5 text-xs text-[#fffdf5]">Bendera Berikutnya</button>`
                            : !isDaily
                            ? `<button type="button" data-gs-fq-action="next-streak" data-test="flag-next-streak-btn" class="gt-btn gt-btn-sm mt-2 w-full justify-center bg-[#ffe600] py-1.5 text-xs text-[#0b0b0b]">Bendera Berikutnya</button>`
                            : ''
                        }
                      </div>`
                    : ''
                }

                <div class="mt-3 space-y-1.5">
                  <span class="gt-mono text-[10px] font-bold uppercase text-[#7a776e]">Tebakan (${guesses.length}/3)</span>
                  ${
                    guesses.length === 0
                      ? `<p class="gt-prose text-xs text-[#7a776e]">Klik negara yang cocok di globe 3D.</p>`
                      : guesses
                          .map(
                            (g) => `
                          <div class="flex items-center justify-between rounded-[8px] border border-[#0b0b0b]/20 bg-[#f4efe2] px-3 py-1.5">
                            <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${escapeHtml(g.country.name)}</span>
                            <span class="gt-mono text-xs font-bold ${g.isCorrect ? 'text-[#10b25a]' : 'text-[#555249]'}">
                              ${g.isCorrect ? '🎯 COCOK!' : `${g.arrow} ${formatKm(g.distanceKm)} ${g.sameContinent ? '· Benua Sama' : ''}`}
                            </span>
                          </div>`
                          )
                          .join('')
                  }
                </div>
              </div>
            </div>

            <div class="lg:col-span-7">
              <div class="gt-card overflow-hidden bg-[#f4efe2]">
                <div class="flex items-center justify-between border-b border-dashed border-[#0b0b0b] bg-[#fffdf5] px-4 py-2">
                  <span class="gt-mono text-xs font-bold text-[#0b0b0b]">KLIK NEGARA DI GLOBE 3D</span>
                  <span class="gt-mono text-[11px] text-[#7a776e]">189 Bendera SVG Negara Berdaulat</span>
                </div>
                <div id="gs-fq-globe-slot"></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-fq-globe-slot');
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
    this.root.querySelectorAll('[data-gs-fq-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        if (b.dataset.gsFqMode === 'daily') {
          this.initDaily();
          this.render();
        } else {
          this.nextStreakCountry();
        }
      });
    });

    this.root.querySelectorAll('[data-gs-fq-region]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.region = b.dataset.gsFqRegion;
        this.confusableOnly = false;
        this.nextStreakCountry();
      });
    });

    this.root.querySelector('[data-gs-fq-confusable]')?.addEventListener('click', () => {
      playTick();
      this.confusableOnly = !this.confusableOnly;
      this.nextStreakCountry();
    });

    this.root.querySelectorAll('[data-gs-fq-round]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.roundIndex = Number(b.dataset.gsFqRound);
        this.render();
      });
    });

    this.root.querySelectorAll('[data-gs-fq-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsFqAction;
        if (act === 'next-daily') {
          playTick();
          this.roundIndex = Math.min(this.countries.length - 1, this.roundIndex + 1);
          this.focusSeq += 1;
          this.focusTarget = { lat: 20, lon: 10, zoom: 1.15, seq: this.focusSeq };
          this.render();
        } else if (act === 'next-streak') {
          playTick();
          this.nextStreakCountry();
        } else if (act === 'share') {
          playTick();
          const rank = getFlagRank(totalScore);
          const solved = this.roundsState.filter((r) => r.solved).length;
          const text = `Sapa Asia · Kuis Peta Bendera 3D · Harian #${this.dayNumber}\nSkor: ${totalScore.toLocaleString('en-US')}/5.000 (${solved}/5 terpecahkan)`;
          this.openShare(
            {
              gameSlug: 'flag-map-quiz',
              gameLabel: 'Kuis Peta Bendera 3D',
              editionLabel: `HARIAN #${this.dayNumber}`,
              eyebrow: '189 BENDERA NEGARA BERDAULAT',
              headline: `${solved} DARI 5 BENDERA DITEMUKAN`,
              scoreValue: `${totalScore.toLocaleString('en-US')} POIN`,
              subline: `Peringkat ${rank.tier} (${rank.label})`,
              stats: [
                { label: 'Terpecahkan', value: `${solved}/5` },
                { label: 'Beruntun Terbaik', value: String(readFlagQuizState().bestStreak) },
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
// 7. RARE PICKS VIEW (Crowd-scored multi-answer country trivia)
// ===========================================================================
export class RarePicksView {
  constructor(root, { openShare }) {
    this.root = root;
    this.openShare = openShare;
    this.globe = null;
    this.globeHost = null;
    this.session = null;
    this.search = '';
    this.focusSeq = 1;
    this.focusTarget = { lat: 20, lon: 15, zoom: 1.15, seq: 1 };
    this.initSession('daily');
  }

  destroy() {
    this.globe?.destroy();
    this.globe = null;
    this.globeHost = null;
  }

  initSession(mode = 'daily') {
    const dateIso = todayIso();
    if (mode === 'daily') {
      const saved = readRareRunState();
      if (saved && saved.mode === 'daily' && saved.dateIso === dateIso && Array.isArray(saved.clueIds)) {
        this.session = saved;
        return;
      }
      this.session = createRareSession('daily', dateIso);
      writeRareRunState(this.session);
      return;
    }
    const prevIds = this.session?.clueIds ?? [];
    this.session = createRareSession('random', dateIso, prevIds);
    writeRareRunState(this.session);
  }

  submitCountryPick(countryId) {
    if (!this.session) return;
    const roundIdx = this.session.results.length;
    if (roundIdx >= this.session.clueIds.length) return;
    const clueId = this.session.clueIds[roundIdx];
    const ev = evaluateRarePick(clueId, countryId);
    if (!ev) return;

    this.session.results.push({
      clueId,
      countryId: ev.country.id,
      countryName: ev.country.name,
      valid: ev.valid,
      points: ev.points,
      rankFromSmallest: ev.rankFromSmallest,
      totalMatches: ev.totalMatches,
    });
    this.search = '';
    writeRareRunState(this.session);

    const fc = ev.country.centroid;
    if (fc && Number.isFinite(fc.lat) && Number.isFinite(fc.lon)) {
      this.focusSeq += 1;
      this.focusTarget = { lat: fc.lat, lon: fc.lon, zoom: 1.5, seq: this.focusSeq };
    }

    const allDone = this.session.results.length >= this.session.clueIds.length;
    if (ev.valid) {
      if (allDone) playVictory();
      else playHop();
      recordCollectionReward({
        source: 'rare-picks',
        countryId: ev.country.id,
        isDaily: this.session.mode === 'daily',
        completedRun: this.session.mode === 'daily' && allDone,
        eventKey: `${this.session.mode}:rare:${todayIso()}:${clueId}:${ev.country.id}`,
      });
    } else {
      playFailure();
    }
    this.render();
  }

  render() {
    const data = getLoadedData();
    if (!data || !this.session) return;
    const roundIdx = Math.min(this.session.results.length, this.session.clueIds.length - 1);
    const allDone = this.session.results.length >= this.session.clueIds.length;
    const activeClue = getRareClue(this.session.clueIds[roundIdx]);
    const totalScore = this.session.results.reduce((s, r) => s + r.points, 0);
    const rank = getRareRank(totalScore);
    const lastResult = this.session.results[this.session.results.length - 1] ?? null;
    const examples = lastResult
      ? (evaluateRarePick(lastResult.clueId, lastResult.countryId)?.rarestSample ?? [])
      : [];

    const highlightedCountries = {};
    for (const r of this.session.results) {
      highlightedCountries[r.countryId] = r.valid ? 'correct' : 'wrong';
    }

    const globeOpts = {
      theme: 'quiz',
      highlightedCountries,
      focusTarget: this.focusTarget,
      interactiveClick: !allDone,
      heightClass: 'h-[400px] sm:h-[480px]',
      ariaLabel: 'Globe 3D Pilihan Langka',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    const matches = !allDone ? searchRareCountries(this.search, 8, data) : [];

    this.root.innerHTML = `
      <main class="flex-1" data-test="rare-picks-game">
        <div class="mx-auto w-full max-w-6xl px-3 pt-2 pb-6 sm:px-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#0b0b0b] bg-[#fffdf5] px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" data-gs-rp-mode="daily" data-test="rare-mode-daily"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.session.mode === 'daily' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Harian 5
              </button>
              <button type="button" data-gs-rp-mode="random" data-test="rare-mode-random"
                class="gt-btn gt-btn-sm px-2.5 py-1 text-xs ${this.session.mode === 'random' ? 'bg-[#ffe600] text-[#0b0b0b]' : 'bg-[#f4efe2] text-[#0b0b0b]'}">
                Tanpa Batas
              </button>
              <span class="gt-chip bg-[#f4efe2] text-[10px]">Ronde ${Math.min(this.session.results.length + 1, 5)}/5</span>
              <span class="gt-chip gt-chip-voltage text-[10px]">${totalScore.toLocaleString('en-US')} POIN</span>
            </div>
            <button type="button" data-gs-rp-action="restart" class="gt-btn gt-btn-sm bg-[#fffdf5] px-2.5 py-1 text-xs text-[#0b0b0b]">
              5 Petunjuk Baru
            </button>
          </div>

          <div class="grid gap-4 lg:grid-cols-12">
            <div class="lg:col-span-5 flex flex-col gap-3">
              <div class="gt-card bg-[#fffdf5] p-4">
                ${
                  allDone
                    ? `<div class="rounded-[12px] border-2 border-[#0b0b0b] bg-[#edf9f2] p-4" data-test="rare-final-summary">
                        <span class="gt-chip gt-chip-mint text-[10px]">5/5 PETUNJUK SELESAI · PERINGKAT ${rank.tier}</span>
                        <h1 class="gt-display mt-1 text-4xl leading-none text-[#0b0b0b]">${totalScore.toLocaleString('en-US')} / 5,000</h1>
                        <p class="gt-mono text-xs font-bold text-[#555249]">${escapeHtml(rank.label)}</p>
                        <div class="mt-3 flex flex-wrap gap-2">
                          <button type="button" data-gs-rp-action="share" data-test="rare-share-btn" class="gt-btn gt-btn-sm bg-[#ffe600] px-3 py-1.5 text-xs text-[#0b0b0b]">
                            ${iconHtml('share2', 'h-3.5 w-3.5', 2)} Bagikan Skor
                          </button>
                          <button type="button" data-gs-rp-action="restart" class="gt-btn gt-btn-sm bg-[#fffdf5] px-3 py-1.5 text-xs text-[#0b0b0b]">
                            Main 5 Lagi
                          </button>
                        </div>
                      </div>`
                    : `<div class="rounded-[12px] border border-[#0b0b0b]/25 bg-[#fffbe6] p-3.5" data-test="rare-clue-card">
                        <span class="gt-mono text-[11px] font-semibold text-[#555249]">Ronde ${this.session.results.length + 1} dari 5 · Pilihan lebih langka bernilai lebih tinggi</span>
                        <h1 class="gt-display mt-1 text-2xl leading-tight text-[#0b0b0b] sm:text-3xl">${escapeHtml(activeClue?.clue || '')}</h1>
                      </div>
                      <div class="mt-3">
                        <input type="text" value="${escapeHtml(this.search)}" placeholder="Cari negara yang memenuhi syarat atau klik globe..." data-test="rare-search-input"
                          class="gt-mono w-full rounded-[10px] border border-[#0b0b0b] bg-[#fffdf5] px-3 py-2 text-xs text-[#0b0b0b]" />
                        ${
                          this.search.trim() && matches.length > 0
                            ? `<div class="mt-1.5 overflow-y-auto rounded-[10px] border border-[#0b0b0b] bg-[#fffdf5] p-1" style="max-height:11rem;">
                                ${matches
                                  .map(
                                    (m) => `
                                  <button type="button" data-gs-rp-pick="${m.id}"
                                    class="gt-mono flex w-full cursor-pointer items-center justify-between rounded-[6px] border-0 bg-transparent px-2.5 py-1.5 text-left text-xs text-[#0b0b0b] hover:bg-[#ffe600]">
                                    <span>${escapeHtml(m.name)}</span>
                                    <span class="text-[10px] text-[#7a776e]">${escapeHtml(continentLabel(m.continent))}</span>
                                  </button>`
                                  )
                                  .join('')}
                              </div>`
                            : ''
                        }
                      </div>`
                }

                ${
                  lastResult
                    ? `<div class="mt-3 rounded-[10px] border border-[#0b0b0b] p-3 ${lastResult.valid ? 'bg-[#edf9f2]' : ''}" style="${lastResult.valid ? '' : 'background:#ffe5ec;'}" data-test="rare-last-result">
                        <div class="flex items-center justify-between">
                          <strong class="gt-mono text-xs text-[#0b0b0b]">Pilihan Terakhir: ${escapeHtml(lastResult.countryName)}</strong>
                          <span class="gt-mono text-xs font-bold ${lastResult.valid ? 'text-[#10b25a]' : 'text-[#b91c1c]'}">
                            ${lastResult.valid ? `+${lastResult.points} poin (Kelangkaan #${lastResult.rankFromSmallest}/${lastResult.totalMatches})` : 'Tidak valid (0 poin)'}
                          </span>
                        </div>
                        ${
                          examples.length > 0
                            ? `<p class="gt-prose mt-1.5 text-[11px] text-[#4a4843]">Permata valid paling langka: ${examples.map((e) => escapeHtml(e.name)).join(', ')}</p>`
                            : ''
                        }
                      </div>`
                    : ''
                }

                <div class="mt-3 space-y-1.5">
                  ${this.session.results
                    .map(
                      (r, i) => `
                    <div class="flex items-center justify-between rounded-[8px] border border-[#0b0b0b]/20 bg-[#f4efe2] px-3 py-1.5">
                      <span class="gt-mono text-xs font-bold text-[#0b0b0b]">#${i + 1} ${escapeHtml(r.countryName)}</span>
                      <span class="gt-mono text-xs font-bold ${r.valid ? 'text-[#10b25a]' : 'text-[#b91c1c]'}">${r.valid ? `+${r.points}` : '0 poin'}</span>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>
            </div>

            <div class="lg:col-span-7">
              <div class="gt-card overflow-hidden bg-[#f4efe2]">
                <div class="flex items-center justify-between border-b border-[#0b0b0b]/20 bg-[#fffdf5] px-4 py-2">
                  <span class="gt-mono text-xs font-bold text-[#0b0b0b]">Klik negara mana pun yang memenuhi syarat di globe 3D</span>
                  <span class="gt-mono text-[11px] text-[#7a776e]">Populasi lebih kecil = bonus lebih langka</span>
                </div>
                <div id="gs-rp-globe-slot"></div>
              </div>
            </div>
          </div>
        </div>
      </main>
    `;

    const slot = this.root.querySelector('#gs-rp-globe-slot');
    if (hadHost && this.globeHost && this.globe) {
      slot.appendChild(this.globeHost);
      this.globe.update(globeOpts);
    } else {
      this.globeHost = document.createElement('div');
      slot.appendChild(this.globeHost);
      this.globe = new GlobeCanvas(this.globeHost, {
        ...globeOpts,
        onClickGlobe: ({ country }) => {
          if (country) this.submitCountryPick(country.id);
        },
      });
    }

    this.bindEvents(totalScore);
  }

  bindEvents(totalScore) {
    this.root.querySelectorAll('[data-gs-rp-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        playTick();
        this.initSession(b.dataset.gsRpMode);
        this.render();
      });
    });

    const input = this.root.querySelector('[data-test="rare-search-input"]');
    if (input) {
      input.addEventListener('input', () => {
        const pos = input.selectionStart;
        this.search = input.value;
        this.render();
        const nextEl = this.root.querySelector('[data-test="rare-search-input"]');
        if (nextEl) {
          nextEl.focus();
          try {
            nextEl.setSelectionRange(pos, pos);
          } catch {}
        }
      });
    }

    this.root.querySelectorAll('[data-gs-rp-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        this.submitCountryPick(b.dataset.gsRpPick);
      });
    });

    this.root.querySelectorAll('[data-gs-rp-action]').forEach((b) => {
      b.addEventListener('click', () => {
        const act = b.dataset.gsRpAction;
        if (act === 'restart') {
          playTick();
          this.initSession('random');
          this.render();
        } else if (act === 'share') {
          playTick();
          const rank = getRareRank(totalScore);
          const validCount = this.session.results.filter((r) => r.valid).length;
          const text = `Sapa Asia · Pilihan Langka · ${this.session.mode === 'daily' ? `Harian (${this.session.dateIso})` : 'Tanpa Batas'}\nSkor: ${totalScore.toLocaleString('en-US')}/5.000 (${validCount}/5 valid)`;
          this.openShare(
            {
              gameSlug: 'rare-picks',
              gameLabel: 'Pilihan Langka',
              editionLabel: this.session.mode === 'daily' ? 'HARIAN 5' : 'TANPA BATAS',
              eyebrow: 'SKOR GEOGRAFI TERSEMBUNYI',
              headline: `${validCount} DARI 5 PILIHAN LANGKA`,
              scoreValue: `${totalScore.toLocaleString('en-US')} POIN`,
              subline: `Peringkat ${rank.tier} (${rank.label})`,
              stats: [
                { label: 'Valid', value: `${validCount}/5` },
                { label: 'Pilihan Terbaik', value: `${Math.max(0, ...this.session.results.map((r) => r.points))} poin` },
                { label: 'Peringkat', value: rank.tier },
              ],
              stubBadge: `PERINGKAT ${rank.tier}`,
              celebrating: totalScore >= 2600,
            },
            text
          );
        }
      });
    });
  }
}
