import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';

const minutesOptions = [5, 10, 15];
const challengeRoundIds = ['phrase', 'conversation', 'route'];
const planGoals = [
  'Kenali tempat dan dengarkan frasa pembuka. Ulangi frasa itu tanpa membaca.',
  'Susun kalimat, dengarkan hasilnya, lalu coba ucapkan utuh.',
  'Baca situasinya dan pilih tanggapan yang sopan. Ucapkan jawabanmu dengan suara lantang.',
  'Ikuti petunjuk dan ceritakan kembali rutenya seolah sedang memandu teman.',
  'Cap paspor, lalu ingat satu frasa yang bisa kamu pakai di perjalanan.',
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function heading(title, subtitle) {
  return `<header class="learning-heading"><h1 tabindex="-1">${escapeHtml(title)}</h1>
    <p>${escapeHtml(subtitle)}</p></header>`;
}

function portrait(pose) {
  return `<img class="learning-nara" src="/landing/media/nara-${pose}.webp" width="560" height="536" alt="" decoding="async">`;
}

function focusHeading(section) {
  section.querySelector('h1')?.focus({ preventScroll: true });
}

function stageComplete(entry, stage) {
  return Boolean(entry[stage.key]);
}

function shuffle(items) {
  const deck = [...items];
  for (let i = deck.length - 1; i > 0; i--) {
    const swap = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[swap]] = [deck[swap], deck[i]];
  }
  return deck;
}

function makeChallenge(country) {
  const phrase = country.training.round1;
  const conversation = country.dialogue.turns[0];
  const route = country.mission.steps[0];
  return [
    {
      id: 'phrase',
      title: 'Frasa pembuka',
      question: phrase.prompt.replace(/^Ronde \d+ · /, ''),
      answers: shuffle(phrase.options.map(option => ({
        text: option.script,
        detail: option.reading === option.script ? '' : option.reading,
        language: option.lang,
        correct: option.correct,
        feedback: option.feedback,
      }))),
    },
    {
      id: 'conversation',
      title: 'Percakapan',
      speaker: country.dialogue.npcName,
      question: conversation.npcLine,
      answers: shuffle(conversation.choices.map(choice => ({
        text: choice.label,
        correct: choice.correct,
        feedback: choice.npcReply,
      }))),
    },
    {
      id: 'route',
      title: 'Baca situasi',
      question: route.prompt.replace(/^Pos \d+ · /, ''),
      answers: shuffle(route.choices.map(choice => ({
        text: choice.label,
        correct: choice.correct,
        feedback: choice.reply.split(' Pin 3D')[0],
      }))),
    },
  ];
}

export function createLearningRooms({
  quests, game, coach, openDesk, openPassport,
  openQuickGame, speak, getUserId,
  getProgress, getCountry, getXp, getSavedCount, getStages,
}) {
  let activeView;
  let studyRequest;
  let challenge;
  const unsavedReviews = new Map();

  function reviewKey(countryId) {
    return 'sapa-asia.nara-review.v1.' + JSON.stringify([getUserId(), countryId]);
  }

  function readReview(countryId) {
    const key = reviewKey(countryId);
    if (unsavedReviews.has(key)) return new Set(unsavedReviews.get(key));
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved)) {
        return new Set(challengeRoundIds.filter(id => saved.includes(id)));
      }
    } catch {
      return new Set();
    }
    return new Set();
  }

  function updateReview(countryId, roundId, correct) {
    const key = reviewKey(countryId);
    const misses = readReview(countryId);
    if (correct) misses.delete(roundId);
    else misses.add(roundId);
    try {
      localStorage.setItem(key, JSON.stringify([...misses]));
      unsavedReviews.delete(key);
    } catch {
      unsavedReviews.set(key, misses);
    }
  }

  function resetReviews() {
    for (const country of expeditionCountries) {
      const key = reviewKey(country.id);
      try {
        localStorage.removeItem(key);
        unsavedReviews.delete(key);
      } catch {
        unsavedReviews.set(key, new Set());
      }
    }
  }

  function startChallenge(country, mode, roundIds = challengeRoundIds) {
    const rounds = makeChallenge(country).filter(round => roundIds.includes(round.id));
    if (!rounds.length) {
      challenge = undefined;
      renderGameIntro(country.id);
      focusHeading(game);
      return;
    }
    challenge = { country, mode, rounds, index: 0, score: 0, answer: null };
    if (activeView === 'game') renderGameRound(true);
  }

  function renderQuests() {
    const country = getCountry();
    const progress = getProgress();
    const entry = progress[country.id] ?? {};
    const stages = getStages();
    const remaining = stages.find(stage => !stageComplete(entry, stage));
    const done = stages.filter(stage => stageComplete(entry, stage)).length;
    const nextCountry = expeditionCountries.find(item => item.id !== country.id && !progress[item.id]?.stamped);
    const description = remaining
      ? `Selesaikan langkah di ${country.city} dan bawa pulang cap paspor.`
      : `Cap ${country.name} sudah tersimpan di paspor.`;
    quests.innerHTML = `<div class="learning-room learning-room--quests">
      ${heading('Misi ekspedisi', description)}
      <div class="learning-grid">
        <article class="learning-card learning-card--destination">
          <img class="learning-photo" src="${escapeHtml(country.photo)}" alt="${escapeHtml(country.photoAlt)}" width="640" height="420" decoding="async">
          <div class="learning-destination-copy">
            <p class="learning-eyebrow">${escapeHtml(country.name)}</p>
            <h2>${escapeHtml(country.city)}</h2>
            <div class="learning-metrics"><span>${done}/${stages.length} tahap</span><span>${getXp()} XP total</span><span>${getSavedCount()} frasa disimpan</span></div>
            <progress value="${done}" max="${stages.length}" aria-label="Progres misi ${escapeHtml(country.name)}">${done} dari ${stages.length}</progress>
            <button type="button" class="learning-action" id="quest-continue">${remaining ? 'Lanjutkan misi' : nextCountry ? 'Misi berikutnya' : 'Buka paspor'}</button>
            <a class="learning-action learning-action--secondary" href="${escapeHtml(country.profileHref)}">Baca profil negara</a>
            <button type="button" class="learning-action learning-action--secondary" id="quest-quick-game">Coba satu situasi</button>
          </div>
        </article>
        <ol class="learning-path" aria-label="Tahap misi ${escapeHtml(country.name)}">
          ${stages.map((stage, index) => {
            const completed = stageComplete(entry, stage);
            const current = stage.id === remaining?.id;
            return `<li class="learning-step" data-state="${completed ? 'complete' : current ? 'current' : 'upcoming'}">
              <span class="learning-step-mark" aria-hidden="true">${index + 1}</span>
              <div class="learning-step-copy"><h2>${escapeHtml(stage.label)}</h2>
                <p>${escapeHtml(planGoals[index])}</p>
              </div>
              <button type="button" class="learning-action learning-action--secondary" data-quest-stage="${escapeHtml(stage.id)}"
                aria-label="${completed ? 'Ulangi' : 'Buka'} ${escapeHtml(stage.label)}"
                ${current ? 'aria-current="step"' : ''}>${completed ? 'Ulangi' : current ? 'Mulai' : 'Lihat'}</button>
            </li>`;
          }).join('')}
        </ol>
      </div>
    </div>`;
    quests.querySelector('#quest-continue').addEventListener('click', () => {
      if (remaining) openDesk(country.id, remaining.id);
      else if (nextCountry) openDesk(nextCountry.id);
      else openPassport();
    });
    quests.querySelector('#quest-quick-game').addEventListener('click', () => openQuickGame(country.id));
    quests.querySelectorAll('[data-quest-stage]').forEach(button => {
      button.addEventListener('click', () => openDesk(country.id, button.dataset.questStage));
    });
  }

  function renderGameIntro(selectedId = getCountry().id) {
    game.innerHTML = `<div class="learning-room learning-room--game">
      ${heading('Tantangan Nara', 'Tiga keputusan singkat sebelum berangkat.')}
      <div class="learning-grid">
        <article class="learning-card learning-card--game">
          <h2>Bekal perjalanan</h2>
          <p>Pilih cara menyapa, tanggapi percakapan, dan bantu Nara membaca situasi.</p>
          <div class="learning-form">
            <label for="nara-game-country">Tujuan</label>
            <select id="nara-game-country">${expeditionCountries.map(country =>
              `<option value="${country.id}" ${country.id === selectedId ? 'selected' : ''}>${escapeHtml(country.city)}</option>`,
            ).join('')}</select>
            <button type="button" class="learning-action" id="nara-game-start">Mulai tantangan</button>
            <div class="learning-review">
              <p id="nara-game-review-count" role="status" hidden></p>
              <button type="button" class="learning-action learning-action--secondary" id="nara-game-review" hidden>Ulangi yang keliru</button>
            </div>
          </div>
        </article>
        <aside class="learning-card learning-card--nara">${portrait('wave')}<p>“Siapkan sapaan pertamamu. Aku tunggu di tujuan!”</p></aside>
      </div>
    </div>`;
    const countrySelect = game.querySelector('#nara-game-country');
    const reviewCount = game.querySelector('#nara-game-review-count');
    const reviewButton = game.querySelector('#nara-game-review');
    const selectedCountry = () => expeditionCountriesById.get(countrySelect.value) ?? getCountry();
    function updateReviewOffer() {
      const count = readReview(selectedCountry().id).size;
      reviewCount.textContent = count ? `${count} soal perlu diulang` : '';
      reviewCount.hidden = !count;
      reviewButton.hidden = !count;
    }
    updateReviewOffer();
    countrySelect.addEventListener('change', updateReviewOffer);
    game.querySelector('#nara-game-start').addEventListener('click', () => startChallenge(selectedCountry(), 'full'));
    reviewButton.addEventListener('click', () => {
      const country = selectedCountry();
      startChallenge(country, 'review', [...readReview(country.id)]);
    });
  }

  function renderGameRound(focus = false) {
    const { country, mode, rounds, index, score, answer } = challenge;
    const round = rounds[index];
    const picked = answer !== null ? round.answers[answer] : null;
    const progress = `Soal ${index + 1} dari ${rounds.length}`;
    const offerAudio = typeof speak === 'function' && 'speechSynthesis' in window
      && typeof SpeechSynthesisUtterance !== 'undefined';
    const rightAnswer = round.answers.find(option => option.correct);
    const phrase = round.id === 'phrase' ? rightAnswer.text : country.journal.phraseScript;
    const phraseLang = round.id === 'phrase' ? rightAnswer.language : country.journal.phraseLang;
    const quick = mode === 'quick';
    game.innerHTML = `<div class="learning-room learning-room--game" data-game-mode="${mode}">
      ${heading(quick ? 'Coba satu situasi' : round.title, quick ? country.city : `${country.city} · ${progress}`)}
      <div class="learning-grid">
        <article class="learning-card learning-card--game">
          ${quick ? `<div class="learning-scene">
            <img class="learning-scene-photo" src="${escapeHtml(country.photo)}" alt="${escapeHtml(country.photoAlt)}" width="88" height="64" decoding="async">
            <strong>${escapeHtml(round.speaker)}</strong>
          </div>` : `<progress value="${index + Number(Boolean(picked))}" max="${rounds.length}" aria-label="${progress}"></progress>
            ${round.speaker ? `<p class="learning-eyebrow">${escapeHtml(round.speaker)}</p>` : ''}`}
          <h2>${escapeHtml(round.question)}</h2>
          ${offerAudio && !picked ? '<button type="button" class="learning-action learning-action--secondary" id="nara-game-hear-question">Dengar situasi</button>' : ''}
          <div class="learning-choices" role="group" aria-label="Pilih jawaban">
            ${round.answers.map((option, optionIndex) => {
              const result = !picked ? '' : option.correct ? 'correct' : optionIndex === answer ? 'incorrect' : '';
              const lang = option.language ? `lang="${escapeHtml(option.language)}"` : '';
              return `<button type="button" class="learning-choice" data-game-answer="${optionIndex}" data-result="${result}" ${picked ? 'disabled' : ''}>
                <span ${lang}>${escapeHtml(option.text)}</span>
                ${option.detail ? `<small>${escapeHtml(option.detail)}</small>` : ''}
              </button>`;
            }).join('')}
          </div>
          <div class="learning-feedback" id="nara-game-feedback" tabindex="-1"${picked && !picked.correct ? ` aria-description="Jawaban yang tepat adalah ${escapeHtml(rightAnswer.text)}"` : ''}>${picked ? `<strong>${picked.correct ? 'Tepat' : 'Coba ingat lagi'}</strong>
            <p>${escapeHtml(picked.feedback)}</p>` : ''}</div>
          ${picked && offerAudio ? `<button type="button" class="learning-action learning-action--secondary" id="nara-game-listen">Dengar frasa <span lang="${escapeHtml(phraseLang)}">${escapeHtml(phrase)}</span></button>` : ''}
          ${picked ? `<button type="button" class="learning-action" id="nara-game-next">${index === rounds.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}</button>` : ''}
          ${mode !== 'full' ? '<button type="button" class="learning-action learning-action--secondary" id="nara-game-choose">Pilih tantangan lain</button>' : ''}
        </article>
        <aside class="learning-card learning-card--nara">${portrait(picked?.correct ? 'wave' : 'map')}
          ${quick ? '' : `<p class="learning-game-score">${score} jawaban tepat</p>`}
        </aside>
      </div>
    </div>`;
    const questionAudio = game.querySelector('#nara-game-hear-question');
    questionAudio?.addEventListener('click', () => speak(round.question, 'id-ID', questionAudio));
    const phraseAudio = game.querySelector('#nara-game-listen');
    phraseAudio?.addEventListener('click', () => speak(phrase, phraseLang, phraseAudio));
    game.querySelector('#nara-game-choose')?.addEventListener('click', () => {
      challenge = undefined;
      renderGameIntro(country.id);
      focusHeading(game);
    });
    game.querySelectorAll('[data-game-answer]').forEach(button => {
      button.addEventListener('click', () => {
        if (challenge.answer !== null) return;
        challenge.answer = Number(button.dataset.gameAnswer);
        const { correct } = round.answers[challenge.answer];
        challenge.score += Number(correct);
        updateReview(country.id, round.id, correct);
        renderGameRound();
        const feedback = game.querySelector('#nara-game-feedback');
        feedback.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      });
    });
    game.querySelector('#nara-game-next')?.addEventListener('click', () => {
      challenge.index++;
      challenge.answer = null;
      if (challenge.index === rounds.length) renderGameResult();
      else renderGameRound(true);
    });
    if (focus) focusHeading(game);
  }

  function renderGameResult(moveFocus = true) {
    const { country, mode, score, rounds } = challenge;
    const count = readReview(country.id).size;
    const perfect = score === rounds.length;
    game.innerHTML = `<div class="learning-room learning-room--game" data-game-mode="${mode}">
      ${heading(mode === 'quick' ? 'Situasi selesai' : 'Tantangan selesai', country.city)}
      <div class="learning-grid">
        <article class="learning-card learning-card--game">
          <h2 id="nara-game-score">${mode === 'quick' ? (perfect ? 'Jawabanmu tepat' : 'Coba percakapannya lagi') : `${score} dari ${rounds.length} jawaban tepat`}</h2>
          <p>${count ? `${count} soal tersimpan untuk latihan ulang.` : 'Lanjut ke Meja Ekspedisi untuk mencoba situasi lain.'}</p>
          ${count ? '<button type="button" class="learning-action" id="nara-game-review">Ulangi yang keliru</button>' : ''}
          <button type="button" class="learning-action ${count ? 'learning-action--secondary' : ''}" id="nara-game-replay">${mode === 'full' ? 'Main lagi' : 'Pilih tantangan'}</button>
          <button type="button" class="learning-action learning-action--secondary" id="nara-game-desk">Buka meja ekspedisi</button>
        </article>
        <aside class="learning-card learning-card--nara">${portrait(score === rounds.length ? 'stamp' : 'wave')}</aside>
      </div>
    </div>`;
    game.querySelector('#nara-game-replay').addEventListener('click', () => {
      challenge = null;
      renderGameIntro(country.id);
      focusHeading(game);
    });
    game.querySelector('#nara-game-review')?.addEventListener('click', () => {
      startChallenge(country, 'review', [...readReview(country.id)]);
    });
    game.querySelector('#nara-game-desk').addEventListener('click', () => openDesk(country.id));
    if (moveFocus) focusHeading(game);
  }

  function renderCoach() {
    const country = getCountry();
    const entry = getProgress()[country.id] ?? {};
    const stages = getStages();
    const stagesToLearn = stages.filter(stage => !stageComplete(entry, stage));
    const stepsDone = stages.slice(0, 4).filter(stage => stageComplete(entry, stage)).length;
    coach.innerHTML = `<div class="learning-room learning-room--coach">
      ${heading('Belajar bersama Nara', `Susun sesi singkat dari progresmu di ${country.city}.`)}
      <div class="learning-grid">
        <article class="learning-card learning-card--plan">
          <h2>Rencana dari progresmu</h2>
          <p id="study-local-intro">${stepsDone} dari 4 kegiatan belajar selesai.</p>
          <label for="study-minutes">Waktu belajar</label>
          <select id="study-minutes">${minutesOptions.map(minutes => `<option value="${minutes}">${minutes} menit</option>`).join('')}</select>
          <ol id="study-local-plan" class="learning-path"></ol>
          <button type="button" class="learning-action learning-action--secondary" id="study-local-continue">${stagesToLearn.length ? 'Mulai dari langkah ini' : 'Ulangi latihan'}</button>
          <form class="learning-form" id="study-request" aria-label="Minta saran AI">
            <h2>Saran AI</h2>
            <label for="study-goal">Target belajar <small>(opsional)</small></label>
            <input id="study-goal" name="goal" maxlength="160" placeholder="Contoh: lebih lancar bertanya arah" aria-describedby="study-privacy">
            <p id="study-privacy">Saat diminta, target, durasi, negara, dan jumlah tahap selesai dikirim ke penyedia AI. Isi target belajar saja.</p>
            <button type="submit" class="learning-action" id="study-ask">Minta saran AI</button>
          </form>
          <p class="learning-feedback" id="study-connect-status" role="status"></p>
          <div class="learning-feedback" id="study-advice" hidden></div>
        </article>
        <aside class="learning-card learning-card--nara">${portrait('map')}<p>“Mulai dengan satu frasa yang bisa kamu pakai hari ini.”</p></aside>
      </div>
    </div>`;
    const duration = coach.querySelector('#study-minutes');
    const plan = coach.querySelector('#study-local-plan');
    const status = coach.querySelector('#study-connect-status');
    const advice = coach.querySelector('#study-advice');
    const ask = coach.querySelector('#study-ask');
    const goalInput = coach.querySelector('#study-goal');
    function updateLocalPlan() {
      const count = Number(duration.value) / 5;
      const selection = (stagesToLearn.length ? stagesToLearn : stages).slice(0, count);
      plan.innerHTML = selection.map((stage, position) => {
        const index = stages.indexOf(stage);
        return `<li class="learning-step" data-state="current"><span class="learning-step-mark" aria-hidden="true">${position + 1}</span><div class="learning-step-copy">
          <h3>${escapeHtml(stage.label)}</h3><p>${planGoals[index]}</p></div></li>`;
      }).join('');
    }
    function clearAdvice() {
      advice.hidden = true;
      advice.textContent = '';
      status.textContent = '';
    }
    updateLocalPlan();
    duration.addEventListener('change', () => {
      updateLocalPlan();
      clearAdvice();
    });
    goalInput.addEventListener('input', clearAdvice);
    coach.querySelector('#study-local-continue').addEventListener('click', () =>
      openDesk(country.id, (stagesToLearn[0] ?? stages[0]).id),
    );
    coach.querySelector('#study-request').addEventListener('submit', async event => {
      event.preventDefault();
      if (studyRequest) return;
      const request = new AbortController();
      studyRequest = request;
      const deadline = setTimeout(() => request.abort(), 28000);
      const goal = goalInput.value.trim() || 'Lanjutkan ekspedisi';
      const minutes = Number(duration.value);
      clearAdvice();
      ask.disabled = true;
      duration.disabled = true;
      goalInput.disabled = true;
      status.textContent = 'Sedang meminta saran…';
      try {
        const response = await fetch('/api/nara-study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryId: country.id, stepsDone, minutes, goal }),
          signal: request.signal,
        });
        const payload = await response.json();
        if (!response.ok || typeof payload?.advice !== 'string' || !payload.advice.trim()) {
          throw new Error('AI unavailable');
        }
        if (studyRequest !== request) return;
        advice.textContent = payload.advice.trim();
        advice.hidden = false;
        status.textContent = 'Saran AI siap. Cocokkan dengan materi di meja.';
      } catch {
        if (studyRequest !== request) return;
        status.textContent = 'Saran AI belum tersedia. Kamu bisa coba lagi atau mulai dari rencana di atas.';
      } finally {
        clearTimeout(deadline);
        if (studyRequest === request) {
          studyRequest = undefined;
          ask.disabled = false;
          duration.disabled = false;
          goalInput.disabled = false;
        }
      }
    });
  }

  return {
    startQuick(countryId) {
      const country = expeditionCountriesById.get(countryId);
      if (country) startChallenge(country, 'quick', ['conversation']);
    },
    reset() {
      studyRequest?.abort();
      studyRequest = undefined;
      challenge = undefined;
      activeView = undefined;
      resetReviews();
    },
    render(viewName) {
      if (activeView === 'coach' && viewName !== activeView) {
        studyRequest?.abort();
        studyRequest = undefined;
      }
      if (viewName === activeView) return;
      activeView = viewName;
      if (viewName === 'quests') renderQuests();
      if (viewName === 'game') {
        if (challenge && challenge.country.id !== getCountry().id) challenge = undefined;
        if (!challenge) renderGameIntro();
        else if (challenge.index < challenge.rounds.length) renderGameRound();
        else renderGameResult(false);
      }
      if (viewName === 'coach') renderCoach();
    },
  };
}
