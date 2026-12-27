import { countrySlug } from './profile/slug.mjs';
import { PF_UN_M49_URL } from './dashboard-inspector-view.mjs';

const stageLabels = { region: 'Kenali kawasan', landmark: 'Cocokkan foto' };
const collator = new Intl.Collator('id');

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function externalSource(value) {
  return /^https:\/\//i.test(text(value)) && URL.canParse(value) ? value : '';
}

function rotate(items, offset) {
  const index = offset % items.length;
  return [...items.slice(index), ...items.slice(0, index)];
}

function photoDeck(card, countryId) {
  if (card?.id !== countryId || !Array.isArray(card.photos)) return [];
  const seen = new Set();
  const prefix = `/landing/profile/photos/${countryId}/`;
  return card.photos.filter(photo => {
    if (!photo || !text(photo.caption) || !text(photo.alt) || !text(photo.author)
      || !text(photo.license) || !externalSource(photo.sourceUrl)
      || !externalSource(photo.licenseUrl)) return false;
    const caption = photo.caption.trim().normalize().toLocaleLowerCase('id');
    const localPhoto = typeof photo.src === 'string' && photo.src.startsWith(prefix)
      && /^[a-z0-9-]+\.webp$/.test(photo.src.slice(prefix.length));
    const approvedPath = localPhoto || (countryId === 'JPN' && photo.src === '/landing/profile/asakusa.jpg');
    if (!approvedPath || seen.has(caption)) return false;
    seen.add(caption);
    return true;
  });
}

export function buildCountryStarter(countries, countryId, card) {
  if (!Array.isArray(countries)) return null;
  const country = countries.find(item => item?.id === countryId);
  if (!country || !/^[A-Z]{3}$/.test(countryId) || !text(country.name) || !text(country.region)) return null;
  const regions = [...new Set(countries.map(item => text(item?.region)).filter(Boolean))].sort(collator.compare);
  if (regions.length < 3) return null;

  const seed = [...countryId].reduce((total, character) => total * 31 + character.charCodeAt(0), 0);
  const regionOptions = rotate(regions.filter(region => region !== country.region), seed).slice(0, 2);
  const deck = photoDeck(card, country.id);
  const regionPhoto = deck[0] ?? null;
  const landmarkPhoto = deck.find(photo => photo !== regionPhoto && photo.chapter === 'tempat') ?? deck[1];
  const rounds = [{
    id: 'region',
    label: stageLabels.region,
    prompt: `Di kawasan mana ${country.name} berada?`,
    photo: regionPhoto,
    options: rotate([country.region, ...regionOptions], seed),
    answer: country.region,
    explanation: `${country.name} berada di kawasan ${country.region} menurut pembagian wilayah PBB.`,
    source: {
      label: 'Klasifikasi wilayah PBB',
      url: PF_UN_M49_URL,
    },
  }];

  if (deck.length >= 3 && landmarkPhoto) {
    const photoOptions = rotate(deck.filter(photo => photo !== landmarkPhoto), seed).slice(0, 2);
    rounds.push({
      id: 'landmark',
      label: stageLabels.landmark,
      prompt: 'Keterangan mana yang cocok dengan foto ini?',
      photo: landmarkPhoto,
      options: rotate([landmarkPhoto, ...photoOptions].map(photo => photo.caption), seed + 1),
      answer: landmarkPhoto.caption,
      explanation: landmarkPhoto.alt,
      source: { label: 'Lihat foto dan keterangannya', url: landmarkPhoto.sourceUrl },
    });
  }

  return {
    country,
    rounds,
    summary: card?.id === countryId ? text(card.summary) : '',
    profileHref: `/profil/${countrySlug(country.name)}`,
  };
}

function picture(photo, captionVisible) {
  if (!photo) return '';
  const width = Number.isSafeInteger(photo.width) && photo.width > 0 ? photo.width : 960;
  const height = Number.isSafeInteger(photo.height) && photo.height > 0 ? photo.height : 640;
  return `<figure class="country-starter__photo">
    <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" width="${width}" height="${height}" decoding="async">
    <figcaption>${captionVisible ? `<span>${escapeHtml(photo.caption)}</span>` : ''}
      <small>Foto ${escapeHtml(photo.author)} · <a href="${escapeHtml(photo.sourceUrl)}">Sumber foto</a> · <a href="${escapeHtml(photo.licenseUrl)}">${escapeHtml(photo.license)}</a>${photo.modification ? ` · ${escapeHtml(photo.modification)}` : ''}</small>
    </figcaption>
  </figure>`;
}

function action(label, command) {
  return `<button type="button" class="learning-action" data-starter-action="${command}">${escapeHtml(label)}</button>`;
}

function countryHeader(title, detail) {
  return `<header class="country-starter__head"><h1 tabindex="-1" data-starter-focus>${escapeHtml(title)}</h1>
    ${detail ? `<p>${escapeHtml(detail)}</p>` : ''}</header>`;
}

function renderRoundMarkup(state) {
  const { lesson, index, answers, cardUnavailable, earnedXp } = state;
  const round = lesson.rounds[index];
  const chosen = answers[index];
  const revealed = chosen !== undefined;
  const title = `${lesson.country.name} · ${round.label}`;
  const detail = lesson.rounds.length > 1 ? `Babak ${index + 1} dari ${lesson.rounds.length}` : '';
  const figure = picture(round.photo, revealed || round.id === 'region');
  const options = round.options.map((option, optionIndex) => {
    const status = !revealed ? '' : option === round.answer ? 'correct' : option === chosen ? 'incorrect' : '';
    return `<button type="button" class="country-starter__choice" data-starter-answer="${optionIndex}"
      ${status ? `data-answer-state="${status}"` : ''} ${revealed ? 'disabled' : ''}>
      ${escapeHtml(option)}${revealed && status ? `<span>${status === 'correct' ? 'Jawaban tepat' : 'Pilihanmu'}</span>` : ''}
    </button>`;
  }).join('');
  const feedback = revealed ? `<div class="country-starter__feedback">
    <h3 tabindex="-1" data-starter-feedback>${escapeHtml(chosen === round.answer ? 'Jawabanmu tepat' : `Jawabannya ${round.answer}`)}</h3>
    <p>${escapeHtml(round.explanation)}</p>
    ${earnedXp > 0 ? `<p class="country-starter__reward">+${earnedXp} XP</p>` : ''}
    <a href="${escapeHtml(round.source.url)}">${escapeHtml(round.source.label)}</a>
  </div>` : '';
  const nextLabel = index < lesson.rounds.length - 1 ? 'Lanjut ke foto' : 'Lihat catatan';
  return {
    revealed,
    markup: `
      ${countryHeader(title, detail)}
      <div class="country-starter__layout${figure ? '' : ' country-starter__layout--text'}">
        ${figure}
        <div class="country-starter__body">
          ${cardUnavailable ? '<p role="status">Babak foto belum tersedia. Kamu masih bisa mencoba babak kawasan.</p>' : ''}
          <h2>${escapeHtml(round.prompt)}</h2>
          <div class="country-starter__choices">${options}</div>
          ${feedback}
          <div class="country-starter__actions">
            ${revealed ? action(nextLabel, 'next') : ''}
            ${cardUnavailable ? action('Muat ulang foto', 'retry') : ''}
            ${action('Kembali ke atlas', 'back')}
          </div>
        </div>
      </div>`,
  };
}

function renderSummaryMarkup(state) {
  const { lesson, answers, cardUnavailable, earnedStamp } = state;
  const rows = lesson.rounds.map((round, index) => `<li><strong>${escapeHtml(round.label)}</strong>
    <span>${escapeHtml(round.answer)} · ${round.answer === answers[index] ? 'Tepat' : 'Sudah dipelajari'}</span></li>`).join('');
  const figure = picture(lesson.rounds[0].photo, true);
  return `
    ${countryHeader(`Catatan dari ${lesson.country.name}`)}
    <div class="country-starter__layout${figure ? '' : ' country-starter__layout--text'}">
      ${figure}
      <div class="country-starter__body">
        ${earnedStamp ? `<p class="country-starter__stamp">Cap ${escapeHtml(lesson.country.name)} masuk ke paspor.</p>` : ''}
        <ul class="country-starter__recap">${rows}</ul>
        ${lesson.summary ? `<p>${escapeHtml(lesson.summary)}</p>` : ''}
        <div class="country-starter__actions">
          <a class="learning-action" href="${escapeHtml(lesson.profileHref)}">Baca profil ${escapeHtml(lesson.country.name)}</a>
          ${action(cardUnavailable ? 'Muat ulang foto' : 'Main lagi', 'retry')}
          ${action('Pilih negara lain', 'back')}
        </div>
      </div>
    </div>`;
}

export function createCountryStarter({ container, getCountries, getCard, onComplete, onBack }) {
  let state;
  let version = 0;

  function paint(markup, phase, focus = false) {
    container.innerHTML = `<section class="country-starter learning-room" data-starter-state="${phase}">${markup}</section>`;
    if (focus) container.querySelector('[data-starter-focus]')?.focus({ preventScroll: true });
  }

  function renderRound(focus = false) {
    const { revealed, markup } = renderRoundMarkup(state);
    paint(markup, revealed ? 'feedback' : 'question', focus && !revealed);
    if (revealed) container.querySelector('[data-starter-feedback]')?.focus({ preventScroll: true });
  }

  function renderSummary() {
    paint(renderSummaryMarkup(state), 'summary', true);
  }

  async function open(countryId) {
    const currentVersion = ++version;
    const countries = getCountries();
    const initial = buildCountryStarter(countries, countryId, null);
    state = { countryId, lesson: null, index: 0, answers: [] };
    if (!initial) {
      paint(`
        ${countryHeader('Tujuan belum bisa dibuka')}
        <p>Coba pilih negara dari atlas setelah daftar kawasan tersedia.</p>
        ${action('Kembali ke atlas', 'back')}`, 'empty', true);
      return;
    }

    paint(`
      ${countryHeader(initial.country.name)}
      <p role="status">Menyiapkan foto perjalanan…</p>
      ${action('Kembali ke atlas', 'back')}`, 'loading', true);
    let card = null;
    try { card = await getCard(countryId); } catch { card = null; }
    if (currentVersion !== version) return;
    const lesson = buildCountryStarter(countries, countryId, card) ?? initial;
    state.lesson = lesson;
    state.cardUnavailable = lesson.rounds.length < 2;
    renderRound(true);
  }

  function close() {
    version += 1;
    state = null;
  }

  container.addEventListener('error', event => {
    const image = event.target;
    if (!image.matches?.('.country-starter__photo img')) return;
    const fallback = container.ownerDocument.createElement('p');
    fallback.className = 'country-starter__photo-fallback';
    fallback.textContent = `Foto belum bisa ditampilkan. ${image.alt}`;
    image.replaceWith(fallback);
  }, true);

  container.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || !state) return;
    const command = button.dataset.starterAction;
    const { lesson, index, answers, countryId } = state;
    if (command === 'back') { close(); onBack(countryId); return; }
    if (command === 'retry') { void open(countryId); return; }
    if (command === 'next' && answers[index] !== undefined) {
      if (index < lesson.rounds.length - 1) { state.index += 1; state.earnedXp = 0; renderRound(true); }
      else renderSummary();
      return;
    }
    if (lesson && button.dataset.starterAnswer !== undefined && answers[index] === undefined) {
      const round = lesson.rounds[index];
      const selected = round.options[Number(button.dataset.starterAnswer)];
      if (selected === undefined) return;
      answers[index] = selected;
      const reward = onComplete({
        countryId, stageId: round.id, label: round.label, topic: round.answer,
        correct: selected === round.answer,
      });
      state.earnedXp = Number.isSafeInteger(reward?.earnedXp) ? reward.earnedXp : 0;
      state.earnedStamp = state.earnedStamp || reward?.earnedStamp === countryId;
      renderRound();
    }
  });

  return { open, close };
}
