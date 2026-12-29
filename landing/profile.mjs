import { readdir, readFile } from 'node:fs/promises';
import { countrySlug } from './profile/slug.mjs';
import { createCountryIndex } from './world-country-geometry.mjs';
import { buildCountryBasics } from './country-basics.mjs';

const catalogueUrl = new URL('../assets/geo/country-catalog.json', import.meta.url);
const geometryUrl = new URL('../assets/geo/asia-admin0.geojson', import.meta.url);
const editorialUrl = new URL('../assets/profiles/', import.meta.url);
const dossierDirUrl = new URL('../assets/dossiers/', import.meta.url);
const readJson = async url => JSON.parse(await readFile(url, 'utf8'));
const readDossierIds = async () => {
  try {
    const files = await readdir(dossierDirUrl);
    return new Set(files.filter(f => /^[A-Z]{3}\.json$/.test(f)).map(f => f.slice(0, 3)));
  } catch {
    return new Set();
  }
};
const [catalogue, geography, dossierIds] = await Promise.all([readJson(catalogueUrl), readJson(geometryUrl), readDossierIds()]);
const countries = catalogue.countries;
const countriesBySlug = new Map(countries.map(country => [countrySlug(country.name), country]));
const countriesById = new Map(countries.map(country => [country.id, country]));
const geometryById = new Map(geography.features.map(feature => [feature.properties.id, feature.geometry]));
const countryIndex = createCountryIndex(geography);
const chapterNames = { tempat: 'Tempat', budaya: 'Budaya', frasa: 'Frasa' };
const chapterIds = Object.keys(chapterNames);
const escapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const japan = {
  summary: 'Susuri jalan pertokoan Asakusa, singgah di kuil Sensō-ji, dan pelajari cara membuka percakapan dengan sopan.',
  sections: [
    {
      id: 'tempat',
      title: 'Melintasi Asakusa',
      body: 'Masuk melalui gerbang merah Kaminarimon. Dari sana, jalan pertokoan Nakamise mengarah ke kompleks kuil Sensō-ji. Tokyo Skytree terlihat dari kawasan Taman Sumida di dekat sungai.',
      sourceUrl: 'https://www.japan.travel/en/destinations/kanto/tokyo/asakusa-and-around/',
      sourceName: 'Japan National Tourism Organization',
    },
    {
      id: 'budaya',
      title: 'Berdoa di Sensō-ji',
      body: 'Kuil Buddha ini dikenal sebagai Asakusa Kannon. Pengelola kuil menjelaskan bahwa pengunjung dapat merapatkan kedua telapak tangan saat berdoa di aula utama. Amati suasana dan beri ruang bagi orang yang sedang beribadah.',
      sourceUrl: 'https://www.senso-ji.jp/english/',
      sourceName: 'Panduan resmi Sensō-ji',
    },
    {
      id: 'frasa',
      title: 'Sapa sebelum bertanya',
      phrase: { script: 'すみません', reading: 'Sumimasen', meaning: 'Permisi', lang: 'ja', readingLang: 'ja-Latn' },
      body: 'Ucapkan ini untuk menarik perhatian dengan sopan sebelum mengajukan pertanyaan. Saat mencari arah, mulailah dengan sumimasen, lalu sebutkan tujuanmu.',
      sourceUrl: 'https://marugoto.jpf.go.jp/assets/docs/about/starter_competences_sample.pdf#page=3',
      sourceName: 'Marugoto, The Japan Foundation',
    },
  ],
  photos: [
    {
      src: '/landing/profile/asakusa.jpg',
      width: 960,
      height: 720,
      alt: 'Gerbang merah Kaminarimon di kawasan Sensō-ji, Asakusa',
      caption: 'Gerbang Kaminarimon, Asakusa',
      author: 'Christophe95',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kaminarimon_at_Sens%C5%8Dji.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      modification: 'Ukuran disesuaikan ke lebar 960 px',
    },
  ],
};

const compass = `<svg viewBox="0 0 32 32" width="29" height="29" fill="none" aria-hidden="true">
  <circle cx="16" cy="16" r="12.2" stroke="currentColor" stroke-width="1.25"/>
  <path d="M20.9 10.9 18.5 18.5 10.9 20.9 13.5 13.5 20.9 10.9Z" fill="currentColor"/>
  <circle cx="16" cy="16" r="1.45" fill="#17342b"/>
</svg>`;

function html(value) {
  return String(value).replace(/[&<>"']/g, character => escapeMap[character]);
}

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isSource(value) {
  return typeof value === 'string' && value.startsWith('https://') && URL.canParse(value);
}

function isEditorialLocation(location, countryId) {
  const coordinates = location?.coordinates;
  if (!hasText(location?.name) || !isSource(location?.sourceUrl) || !hasText(location?.sourceName)
    || !Array.isArray(coordinates) || coordinates.length !== 2) return false;
  const [longitude, latitude] = coordinates;
  return coordinates.every(Number.isFinite) && Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90
    && countryIndex.countryAt(longitude, latitude) === countryId;
}

function uniqueEntries(entries, identity) {
  const unique = new Map();
  for (const entry of entries) {
    const key = identity(entry);
    if (!unique.has(key)) unique.set(key, entry);
  }
  return [...unique.values()];
}

function photoSourceKey(photo) {
  const url = new URL(photo.sourceUrl);
  url.hash = '';
  if (url.hostname === 'commons.wikimedia.org' && url.pathname.startsWith('/wiki/File:')) {
    url.search = '';
    url.pathname = url.pathname.replaceAll('%20', '_');
  }
  return url.href;
}

function isPhoto(photo, id) {
  if (!photo || !hasText(photo.src)) return false;
  const localPhoto = new RegExp(`^/landing/profile/photos/${id}/[a-z0-9]+(?:-[a-z0-9]+)*\\.webp$`);
  return (localPhoto.test(photo.src) || (id === 'JPN' && photo.src === japan.photos[0].src))
    && [photo.alt, photo.caption, photo.author, photo.license].every(hasText)
    && [photo.sourceUrl, photo.licenseUrl].every(isSource)
    && [photo.width, photo.height].every(value => Number.isSafeInteger(value) && value > 0);
}

async function readEditorial(id) {
  try {
    const data = await readJson(new URL(id + '.json', editorialUrl));
    return data?.id === id ? data : null;
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

async function countryEditorial(country) {
  const { id } = country;
  const record = await readEditorial(id);
  const fallback = id === 'JPN' ? japan : {};
  const summary = hasText(record?.summary) ? record.summary : fallback.summary ?? '';
  const sourcedFacts = (Array.isArray(record?.facts) ? record.facts : []).filter(fact =>
    fact && hasText(fact.label) && hasText(fact.value) && isSource(fact.sourceUrl)
  );
  const facts = uniqueEntries(sourcedFacts, fact => fact.label.trim().normalize().toLocaleLowerCase('id'));
  const stories = (Array.isArray(record?.sections) ? record.sections : []).filter(section =>
    section && chapterIds.includes(section.id) && hasText(section.title) && hasText(section.body)
    && hasText(section.sourceName) && isSource(section.sourceUrl)
  );
  const sections = uniqueEntries([...stories, ...(fallback.sections ?? [])], section => section.id)
    .sort((first, second) => chapterIds.indexOf(first.id) - chapterIds.indexOf(second.id));
  const byPhotoPath = uniqueEntries([
    ...(Array.isArray(record?.photos) ? record.photos : []),
    ...(fallback.photos ?? []),
  ].filter(photo => isPhoto(photo, id)), photo => photo.src);
  const photos = uniqueEntries(byPhotoPath, photoSourceKey).slice(0, 4);
  const location = isEditorialLocation(record?.location, id) ? record.location : null;
  return { summary, facts, sections, photos, location };
}

function isCompleteEditorial({ summary, facts, sections, photos }) {
  const phrase = sections.find(section => section.id === 'frasa')?.phrase;
  return Boolean(summary && facts.length >= 3 && sections.length === chapterIds.length
    && hasPhraseContent(phrase) && photos.length === 4);
}

async function getCompleteIds() {
  const entries = await Promise.all(countries.map(async country => (
    isCompleteEditorial(await countryEditorial(country)) ? country.id : null
  )));
  return new Set(entries.filter(Boolean));
}

export async function renderProfileIndex() {
  const complete = [...(await getCompleteIds())];
  return { total: countries.length, completeCount: complete.length, completeIds: complete };
}

export async function renderCountryCard(id) {
  const country = countriesById.get(id);
  if (!country) return undefined;
  const editorial = await countryEditorial(country);
  return {
    id,
    summary: editorial.summary,
    photo: editorial.photos[0] ?? null,
    photos: editorial.photos,
    complete: isCompleteEditorial(editorial),
  };
}

export async function renderCountryBasics(id) {
  const country = countriesById.get(id);
  if (!country) return undefined;
  return buildCountryBasics(country, await countryEditorial(country), catalogue.classification);
}

function countryMap(country, point) {
  const geometry = geometryById.get(country.id);
  if (!geometry) return '<p>Peta belum tersedia.</p>';
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const points = polygons.flat(2);
  const xs = points.map(([longitude]) => longitude);
  const ys = points.map(([, latitude]) => latitude);
  const west = Math.min(...xs);
  const east = Math.max(...xs);
  const south = Math.min(...ys);
  const north = Math.max(...ys);
  const centralLatitude = (south + north) / 2;
  const longitudeScale = Math.cos(centralLatitude * Math.PI / 180);
  const scale = Math.min(376 / ((east - west) * longitudeScale), 232 / (north - south));
  const xy = ([longitude, latitude]) => [
    220 + (longitude - (west + east) / 2) * longitudeScale * scale,
    150 - (latitude - centralLatitude) * scale,
  ].map(position => Number(position.toFixed(2)));
  const outline = polygons.map(rings => rings.map(ring =>
    `M${ring.map(point => xy(point).join(',')).join('L')}Z`
  ).join('')).join('');
  const [pointX, pointY] = xy(point.coordinates);

  return `<svg class="country-map" viewBox="0 0 440 300" role="img" aria-labelledby="profile-map-label">
    <title id="profile-map-label">Siluet ${html(country.name)} dengan penanda ${html(point.name)}</title>
    <defs><pattern id="profile-map-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="currentColor" stroke-opacity=".2"/></pattern></defs>
    <rect width="440" height="300" fill="url(#profile-map-grid)" aria-hidden="true"/>
    <path class="map-land" d="${outline}" fill-rule="evenodd"/>
    <g class="map-point"><circle cx="${pointX}" cy="${pointY}" r="7"/><circle cx="${pointX}" cy="${pointY}" r="2.6"/></g>
    <g class="map-compass" aria-hidden="true"><text x="406" y="32" text-anchor="middle">U</text><path d="M406 63V39m-5 5 5-5 5 5"/></g>
  </svg>`;
}

function pageTemplate({ title, back, body, extraHead = '' }) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#17342b">
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Ccircle cx='16' cy='16' r='15' fill='%2317342b'/%3E%3Ccircle cx='16' cy='16' r='11.2' fill='none' stroke='%23ebad54' stroke-width='1.4'/%3E%3Cpath d='M21.4 10.6 18.2 18.2 10.6 21.4 13.8 13.8 21.4 10.6Z' fill='%23faf4e4'/%3E%3Cpath d='M21.4 10.6 18.2 18.2 16 16 13.8 13.8 21.4 10.6Z' fill='%23ebad54'/%3E%3C/svg%3E">
  <title>${html(title)} · Sapa Asia</title>
  <link rel="stylesheet" href="/landing/profile/profile.css">
  <script type="module" src="/landing/profile/phrase-audio.mjs"></script>${extraHead}
</head>
<body>
  <a class="skip-link" href="#profil-utama">Lewati ke profil</a>
  <header class="profile-masthead"><div class="masthead-inner page">
    <a class="brand" href="/landing/">${compass} Sapa Asia</a>
    <a class="back-link" href="${html(back)}">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m14 6-6 6 6 6m-6-6h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      Kembali ke atlas
    </a>
  </div></header>
  <main id="profil-utama" class="page" tabindex="-1">${body}</main>
  <footer class="footer"><div class="page"><a href="/landing/">Sapa Asia</a><span>Atlas dan ekspedisi Asia</span></div></footer>
</body>
</html>`;
}

function photoFigure(photo, placement = 'supporting') {
  const lead = placement === 'lead';
  return `<figure class="photo-figure photo-${placement}" data-profile-photo>
    <img src="${html(photo.src)}" width="${photo.width}" height="${photo.height}" alt="${html(photo.alt)}" ${lead ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>
    <figcaption>
      <span class="photo-caption">${html(photo.caption)}</span>
      <span class="photo-credit"><a href="${html(photo.sourceUrl)}">${html(photo.author)}</a>
        <span aria-hidden="true">·</span> <a href="${html(photo.licenseUrl)}">${html(photo.license)}</a>${photo.modification ? ' · ' + html(photo.modification) : ''}</span>
    </figcaption>
  </figure>`;
}

function mapSection(country, location, inHero) {
  const point = location ?? { name: 'titik acuan di atlas', coordinates: country.labelCoordinates };
  return `<section id="peta" class="map-section${inHero ? ' map-in-hero' : ''}" aria-labelledby="map-title" tabindex="-1">
    <h2 id="map-title">Orientasi peta</h2>
    <figure class="map-figure">
      ${countryMap(country, point)}
      <figcaption>Penanda menunjukkan ${html(point.name)}.</figcaption>
    </figure>
    <div class="map-sources">
      <a class="source" href="https://www.naturalearthdata.com/about/terms-of-use/">Peta · Natural Earth</a>
      ${location ? `<a class="source" href="${html(location.sourceUrl)}">Koordinat · ${html(location.sourceName)}</a>` : ''}
    </div>
  </section>`;
}

function factsSection(facts) {
  const rows = facts.map(fact => `<div>
    <dt>${html(fact.label)}</dt>
    <dd>${html(fact.value)} <a class="fact-source" href="${html(fact.sourceUrl)}" aria-label="Sumber untuk ${html(fact.label)}">Sumber</a></dd>
  </div>`).join('');
  return `<section class="country-facts" id="identitas" aria-labelledby="facts-title" tabindex="-1">
    <h2 id="facts-title">Identitas negara</h2>
    <dl>${rows}</dl>
  </section>`;
}

function languageAttribute(value) {
  if (!hasText(value)) return '';
  try {
    return ` lang="${new Intl.Locale(value).baseName}"`;
  } catch (error) {
    if (error instanceof RangeError) return '';
    throw error;
  }
}

function hasPhraseContent(phrase) {
  return hasText(phrase?.script) && hasText(phrase?.meaning);
}

function phraseMarkup(phrase) {
  if (!hasPhraseContent(phrase)) return '';
  const reading = hasText(phrase.reading)
    ? `<strong${languageAttribute(phrase.readingLang)}>${html(phrase.reading)}</strong> · `
    : '';
  const speakLang = hasText(phrase.lang) ? phrase.lang : 'id';
  return `<div class="phrase" data-speak-scope><p${languageAttribute(phrase.lang)}>${html(phrase.script)}</p><p>${reading}${html(phrase.meaning)}</p><div class="phrase-audio-row"><button class="phrase-audio-btn" type="button" data-speak-text="${html(phrase.script)}" data-speak-lang="${html(speakLang)}" aria-pressed="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg><span data-speak-label>Dengar pengucapan</span></button><span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span></div></div>`;
}

async function loadDossierPhrases(id) {
  if (!dossierIds.has(id)) return [];
  try {
    const d = await readJson(new URL(`${id}.json`, dossierDirUrl));
    return Array.isArray(d?.phrases) ? d.phrases.filter(hasPhraseContent) : [];
  } catch {
    return [];
  }
}

function splitProseParagraphs(text) {
  const clean = String(text ?? '').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?])\s+(?=[A-Z“"'])/u).filter(Boolean);
  if (sentences.length <= 3) return [clean];
  const groups = [];
  for (let i = 0; i < sentences.length; i += 2) {
    const chunk = sentences.slice(i, i + 2).join(' ').trim();
    if (chunk) groups.push(chunk);
  }
  return groups;
}

function renderProseParagraphs(text, className = 'story-p') {
  return splitProseParagraphs(text).map(p => `<p class="${className}">${html(p)}</p>`).join('');
}

function renderPhraseDeckMarkup(primary, extraPhrases) {
  const primaryScript = String(primary?.script || '').trim().toLowerCase();
  const picks = extraPhrases
    .filter(p => String(p.script || '').trim().toLowerCase() !== primaryScript)
    .slice(0, 6);
  if (!picks.length) return '';
  const items = picks.map((p, idx) => {
    const speakLang = hasText(p.lang) ? p.lang : 'id';
    const reading = hasText(p.reading) && p.reading !== p.script
      ? `<span class="phrase-card-reading"${languageAttribute(p.readingLang)}>${html(p.reading)}</span>`
      : '';
    const useNote = hasText(p.useWhen) ? `<small class="phrase-card-use">${html(p.useWhen)}</small>` : '';
    const num = String(idx + 1).padStart(2, '0');
    return `<article class="phrase-card" data-speak-scope>
      <div class="phrase-card-top">
        <div class="phrase-card-head">
          <span class="phrase-card-num" aria-hidden="true">${num}</span>
          <strong class="phrase-card-script"${languageAttribute(p.lang)}>${html(p.script)}</strong>
        </div>
        <button class="phrase-card-btn" type="button" data-speak-text="${html(p.script)}" data-speak-lang="${html(speakLang)}" aria-pressed="false" aria-label="Dengar ${html(p.meaning || p.script)}">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>
        </button>
      </div>
      ${reading}
      <p class="phrase-card-meaning">${html(p.meaning)}</p>
      ${useNote}
      <span class="sr-only" data-speak-status role="status" aria-live="polite"></span>
    </article>`;
  }).join('');
  return `<div class="phrase-deck-wrap"><div class="phrase-deck-head"><p class="phrase-deck-kicker">Ungkapan harian pendamping</p><span class="phrase-deck-count">${picks.length} frasa · ketuk ikon suara</span></div><div class="phrase-deck" aria-label="Frasa harian lain">${items}</div></div>`;
}

function storySections(sections, storyPhotos, country, dossierPhrases = []) {
  const hasExpedition = dossierIds.has(country.id);
  return `<div class="story-chapters">${sections.map(section => {
    const photos = storyPhotos.filter(photo => photo.chapter === section.id);
    const isPhraseChapter = section.id === 'frasa';
    const paras = splitProseParagraphs(section.body);
    const deckHtml = isPhraseChapter ? renderPhraseDeckMarkup(section.phrase, dossierPhrases) : '';
    const notesFold = isPhraseChapter && paras.length > 1
      ? `<details class="phrase-notes-fold"><summary>Baca catatan konteks &amp; etika lengkap</summary><div class="phrase-notes-body">${paras.slice(1).map(p => `<p class="story-p">${html(p)}</p>`).join('')}</div></details>`
      : '';
    const bodyHtml = isPhraseChapter && paras.length > 1
      ? `<div class="story-body story-body--phrase"><p class="story-p">${html(paras[0])}</p></div>`
      : `<div class="story-body">${renderProseParagraphs(section.body)}</div>`;
    const folioBand = isPhraseChapter && (deckHtml || notesFold)
      ? `<div class="phrase-folio-band">${deckHtml}${notesFold}</div>`
      : '';
    return `<section id="${section.id}" class="story-chapter${isPhraseChapter ? ' story-chapter--phrase' : ''}" aria-labelledby="title-${section.id}" tabindex="-1">
      <div class="chapter-copy">
        <p class="chapter-type">${chapterNames[section.id]}</p>
        <h2 id="title-${section.id}">${html(section.title)}</h2>
        ${phraseMarkup(section.phrase)}
        ${bodyHtml}
        <a class="source" href="${html(section.sourceUrl)}">Sumber · ${html(section.sourceName)}</a>
      </div>
      ${photos.length ? `<div class="chapter-photos">${photos.map(photo => photoFigure(photo, 'in-story')).join('')}</div>` : ''}
      ${folioBand}
    </section>`;
  }).join('')}
  ${hasExpedition ? `<a class="expedition-link" href="/dashboard?negara=${country.id}">Mulai ekspedisi ${html(country.name)} <span aria-hidden="true">↗</span></a>` : ''}
  </div>`;
}

function photoGallery(country, photos) {
  return `<section id="foto" class="photo-gallery" aria-labelledby="gallery-title" tabindex="-1">
    <h2 id="gallery-title">${html(country.name)} dalam foto</h2>
    <div class="photo-sequence">${photos.map(photo => photoFigure(photo)).join('')}</div>
  </section>`;
}

function relatedCountries(country, completeIds) {
  const related = countries.filter(other => other.region === country.region && other.id !== country.id);
  const links = related.map(other => {
    const badge = completeIds.has(other.id) ? '<em class="related-badge">Lengkap</em>' : '';
    return `<li><a href="/profil/${countrySlug(other.name)}"><span class="related-name">${html(other.name)}${badge}</span> <span aria-hidden="true">↗</span></a></li>`;
  }).join('');
  return `<section class="related" aria-labelledby="related-title">
    <h2 id="related-title" tabindex="-1">Jelajahi ${html(country.region)}</h2>
    <ul>${links}</ul>
  </section>`;
}

function sectionNav({ facts, sections, hasGallery }) {
  const links = [
    ['peta', 'Peta'],
    ...(facts.length ? [['identitas', 'Identitas']] : []),
    ...sections.map(section => [section.id, chapterNames[section.id]]),
    ...(hasGallery ? [['foto', 'Foto']] : []),
    ['related-title', 'Satu kawasan'],
  ].map(([section, title]) => `<li><a href="#${section}">${title}</a></li>`).join('');
  return `<nav class="section-nav" aria-label="Bagian profil"><ul>${links}</ul></nav>`;
}

function partialGuide(country, completeIds) {
  const sameRegion = countries.filter(other => other.region === country.region && completeIds.has(other.id));
  const picks = sameRegion.length
    ? sameRegion
    : countries.filter(other => completeIds.has(other.id)).slice(0, 4);
  if (!picks.length) return '';
  const heading = sameRegion.length
    ? `Profil lengkap di ${country.region}`
    : 'Jelajahi profil lengkap di Asia';
  const links = picks.map(other => `<a class="partial-chip" href="/profil/${countrySlug(other.name)}">${html(other.name)}</a>`).join('');
  return `<div class="partial-guide">
    <p class="partial-guide-title">${html(heading)}</p>
    <div class="partial-guide-links">${links}<a class="partial-chip partial-chip--desk" href="/landing/#perjalanan">Meja Ekspedisi Nara</a></div>
  </div>`;
}

function countryBody(country, editorial, completeIds, dossierPhrases = []) {
  const { summary, facts, sections, photos, location } = editorial;
  const [leadPhoto, ...supportingPhotos] = photos;
  const sectionIds = new Set(sections.map(section => section.id));
  const storyPhotos = supportingPhotos.filter(photo => sectionIds.has(photo.chapter));
  const gallery = supportingPhotos.filter(photo => !sectionIds.has(photo.chapter));
  const complete = isCompleteEditorial(editorial);
  const partial = !sections.length
    ? 'Catatan tempat, budaya, dan frasa masih disusun.'
    : 'Profil ini masih dilengkapi.';
  const hasSidebar = Boolean(leadPhoto || facts.length);
  const hasDetails = hasSidebar || sections.length;
  const overviewOnly = !hasDetails;
  const map = mapSection(country, location, !leadPhoto);
  const nav = sectionNav({ facts, sections, hasGallery: gallery.length > 0 });
  const related = relatedCountries(country, completeIds);
  const longTitle = country.name.length > 14 || /\S{12,}/u.test(country.name);

  return `<section class="profile-hero${longTitle ? ' profile-hero-long' : ''}${overviewOnly ? ' profile-hero-overview' : ''}" data-profile-status="${complete ? 'complete' : 'partial'}" aria-labelledby="country-title">
    <div class="hero-copy">
      <p class="region">${html(country.region)}</p>
      <h1 id="country-title">${html(country.name)}</h1>
      ${summary ? `<p class="lead">${html(summary)}</p>` : ''}
      ${complete ? '' : `<p class="profile-status">${partial}</p>${partialGuide(country, completeIds)}`}
      ${sections.length ? `<a class="profile-entry" href="#${sections[0].id}">Baca cerita <span aria-hidden="true">↓</span></a>` : ''}
      ${overviewOnly ? nav : ''}
    </div>
    <div class="profile-portrait">${leadPhoto ? photoFigure(leadPhoto, 'lead') : map}</div>
    ${overviewOnly ? related : ''}
  </section>
  ${overviewOnly ? '' : nav}
  ${hasDetails ? `<div class="profile-body">
    ${hasSidebar ? `<div class="profile-sidebar">${leadPhoto ? map : ''}${facts.length ? factsSection(facts) : ''}</div>` : ''}
    ${sections.length ? storySections(sections, storyPhotos, country, dossierPhrases) : ''}
  </div>` : ''}
  ${overviewOnly ? '' : `<div class="profile-tail${gallery.length === 1 ? ' profile-tail-single' : ''}">
    ${gallery.length ? photoGallery(country, gallery) : ''}
    ${related}
  </div>`}`;
}

export async function renderCountryProfile(slug) {
  const country = countriesBySlug.get(slug);
  if (!country) {
    return { status: 404, html: pageTemplate({
      title: 'Profil tidak ditemukan',
      back: '/landing/#tujuan',
      body: '<div class="missing"><h1>Profil tidak ditemukan</h1><p>Cari negara yang ingin kamu kunjungi dari atlas.</p><a class="back-link" href="/landing/#tujuan">Buka atlas</a></div>',
    }) };
  }
  const [editorial, completeIds, dossierPhrases] = await Promise.all([
    countryEditorial(country),
    getCompleteIds(),
    loadDossierPhrases(country.id),
  ]);
  return { status: 200, html: pageTemplate({
    title: country.name,
    back: `/landing/?negara=${country.id}#tujuan`,
    body: countryBody(country, editorial, completeIds, dossierPhrases),
  }) };
}
