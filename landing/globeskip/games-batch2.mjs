import {
  getOfflineLeaderboard,
  readFlagQuizState,
  readMiniState,
  saveCityGuesserDaily,
  submitOfflineLeaderboardEntry,
  writeFlagQuizState,
} from './storage.mjs';
import {
  evaluateFlagGuess,
  getCityRank,
  getConfusableTipForCountry,
  getDailyCityGuesser,
  getDailyFlagQuiz,
  getFlagCountries,
  getFlagRank,
  getRandomCityGuesser,
  getRandomFlagCountry,
  scoreCityGuess,
  scoreFlagRound,
} from './engines.mjs';
import { formatKm, getLoadedData, todayIso } from './data-loader.mjs';
import { recordCollectionReward } from './collection.mjs';
import { GlobeCanvas } from './globe.mjs';
import { iconHtml } from './icons.mjs';
import {
  playFailure,
  playHop,
  playPinDrop,
  playTick,
  playVictory,
  playWrong,
} from './sfx.mjs';
import { escapeHtml, renderOfflineBoardHtml, subregionLabel } from './shell.mjs';
import { getLocale } from '../i18n.mjs';

// ===========================================================================
// 4. CITY GUESSING GAME VIEW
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
    this.focusTarget = { lat: 26, lon: 95, zoom: 1.25, seq: 1 };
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
    this.focusTarget = { lat: 26, lon: 95, zoom: 1.25, seq: this.focusSeq };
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
      pins.push({ id: 'guess', lat: res.guess.lat, lon: res.guess.lon, color: '#ff3344', size: 6, label: getLocale() === 'en' ? 'Your Pin' : 'Pin Kamu' });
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
      heightClass: 'gs-map-frame h-[440px] sm:h-[520px]',
      ariaLabel: 'Peta Asia Tebak Kota',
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
                    <span class="gt-mono block text-[11px] font-semibold text-[#555249]">Letakkan pin di peta tanpa penanda</span>
                    <h1 class="gt-display text-3xl leading-none text-[#0b0b0b]" data-test="city-target-name">
                      ${escapeHtml(city.name)}, ${escapeHtml(city.country)}
                    </h1>
                  </div>
                  <span class="gt-chip gt-chip-ink text-[11px]">${escapeHtml(subregionLabel(city.subregion))}</span>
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
                              <p class="gt-mono text-xs font-bold text-[#0b0b0b]">Ketuk peta Asia untuk meletakkan pin</p>
                              <p class="gt-prose mt-1 text-xs text-[#555249]">Jarak dalam 25 km mendapat 1.000 poin penuh! Skor menurun eksponensial hingga 0 poin antar negara.</p>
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
          this.focusTarget = { lat: 26, lon: 95, zoom: 1.25, seq: this.focusSeq };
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
          const text =
            getLocale() === 'en'
              ? `Sapa Asia · City Guesser · ${this.mode === 'daily' ? `Daily #${this.dayNumber}` : 'Random 5'}\nScore: ${totalScore.toLocaleString('en-US')}/5,000 · Average miss ${formatKm(avgKm)}`
              : `Sapa Asia · Tebak Kota · ${this.mode === 'daily' ? `Harian #${this.dayNumber}` : 'Acak 5'}\nSkor: ${totalScore.toLocaleString('en-US')}/5.000 · Rata-rata meleset ${formatKm(avgKm)}`;
          this.openShare(
            {
              gameSlug: 'city-guesser',
              gameLabel: 'Tebak Kota',
              editionLabel: this.mode === 'daily' ? `HARIAN #${this.dayNumber}` : 'ACAK 5',
              eyebrow: 'KETEPATAN PIN BUTA',
              headline: `${totalScore.toLocaleString('en-US')} / 5.000 POIN`,
              scoreValue: `RATA-RATA MELESET ${formatKm(avgKm)}`,
              subline: `Peringkat ${rank.tier} (${rank.label}) di 5 kota Asia`,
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
// 6. FLAG MAP QUIZ VIEW (51 Asia SVG Flags)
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
    this.focusTarget = { lat: 26, lon: 95, zoom: 1.25, seq: 1 };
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
    this.focusTarget = { lat: 26, lon: 95, zoom: 1.25, seq: this.focusSeq };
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
      heightClass: 'gs-map-frame h-[420px] sm:h-[500px]',
      ariaLabel: 'Peta Asia Kuis Peta Bendera',
      dataTest: 'simple-globe-canvas',
    };

    const hadHost = this.globeHost && this.root.contains(this.globeHost);
    if (!hadHost) this.destroy();

    const regions = ['all'];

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
                        ${reg === 'all' ? 'Semua Asia' : subregionLabel(reg)}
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
                  ${isDaily ? `Bendera ${this.roundIndex + 1} dari 5 · 51 negara & wilayah Asia` : 'Identifikasi bendera tanpa batas'}
                </span>
                <h1 class="gt-display mt-0.5 text-3xl leading-none text-[#0b0b0b]">Temukan bendera ini di peta Asia</h1>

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
                        <span class="gt-mono ml-2 text-xs font-bold">${escapeHtml(subregionLabel(target.subregion))}</span>
                        ${
                          confTip
                            ? `<p class="gt-prose mt-1.5 text-xs text-[#4a4843]"><strong>${getLocale() === 'en' ? 'Tip' : 'Tips'} (${escapeHtml(getLocale() === 'en' ? confTip.labelEn || confTip.label : confTip.label)}):</strong> ${escapeHtml(getLocale() === 'en' ? confTip.tipEn || confTip.tip : confTip.tip)}</p>`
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
                      ? `<p class="gt-prose text-xs text-[#7a776e]">Klik negara yang cocok di peta Asia.</p>`
                      : guesses
                          .map(
                            (g) => `
                          <div class="flex items-center justify-between rounded-[8px] border border-[#0b0b0b]/20 bg-[#f4efe2] px-3 py-1.5">
                            <span class="gt-mono text-xs font-bold text-[#0b0b0b]">${escapeHtml(g.country.name)}</span>
                            <span class="gt-mono text-xs font-bold ${g.isCorrect ? 'text-[#10b25a]' : 'text-[#555249]'}">
                              ${g.isCorrect ? `<span style="display:inline-flex;align-items:center;gap:4px;vertical-align:-2px">${iconHtml('target', 'h-3.5 w-3.5', 2)} COCOK!</span>` : `${g.arrow} ${formatKm(g.distanceKm)} ${g.country.subregion === target.subregion ? '· Kawasan Sama' : ''}`}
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
                  <span class="gt-mono text-xs font-bold text-[#0b0b0b]">KLIK NEGARA DI PETA ASIA</span>
                  <span class="gt-mono text-[11px] text-[#7a776e]">51 Bendera SVG Asia</span>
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
          this.focusTarget = { lat: 26, lon: 95, zoom: 1.25, seq: this.focusSeq };
          this.render();
        } else if (act === 'next-streak') {
          playTick();
          this.nextStreakCountry();
        } else if (act === 'share') {
          playTick();
          const rank = getFlagRank(totalScore);
          const solved = this.roundsState.filter((r) => r.solved).length;
          const text =
            getLocale() === 'en'
              ? `Sapa Asia · Flag Map Quiz · Daily #${this.dayNumber}\nScore: ${totalScore.toLocaleString('en-US')}/5,000 (${solved}/5 solved)`
              : `Sapa Asia · Kuis Peta Bendera · Harian #${this.dayNumber}\nSkor: ${totalScore.toLocaleString('en-US')}/5.000 (${solved}/5 terpecahkan)`;
          this.openShare(
            {
              gameSlug: 'flag-map-quiz',
              gameLabel: 'Kuis Peta Bendera',
              editionLabel: `HARIAN #${this.dayNumber}`,
              eyebrow: '51 BENDERA ASIA',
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
