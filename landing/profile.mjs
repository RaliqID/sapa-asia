import { readdir, readFile } from 'node:fs/promises';
import { countrySlug } from './profile/slug.mjs';
import { createCountryIndex } from './world-country-geometry.mjs';
import { buildCountryBasics } from './country-basics.mjs';

const { COUNTRY_NAME_EN, REGION_EN } = await import('./i18n-dict.mjs')
  .catch(() => ({ COUNTRY_NAME_EN: {}, REGION_EN: {} }));

const catalogueUrl = new URL('../assets/geo/country-catalog.json', import.meta.url);
const geometryUrl = new URL('../assets/geo/asia-admin0.geojson', import.meta.url);
const editorialUrl = new URL('../assets/profiles/', import.meta.url);
const editorialEnUrl = new URL('../assets/profiles-en/', import.meta.url);
const dossierDirUrl = new URL('../assets/dossiers/', import.meta.url);
const dossierEnDirUrl = new URL('../assets/dossiers-en/', import.meta.url);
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
const chapterNamesByLocale = {
  id: { tempat: 'Tempat', budaya: 'Budaya', frasa: 'Frasa', etika: 'Etika lokal' },
  en: { tempat: 'Places', budaya: 'Culture', frasa: 'Phrases', etika: 'Local etiquette' },
};
const chapterNames = chapterNamesByLocale.id;
const chapterIds = ['tempat', 'budaya', 'frasa'];
const COUNTRY_TIMEZONES = Object.freeze({
  AFG: 'Asia/Kabul', ARE: 'Asia/Dubai', ARM: 'Asia/Yerevan', AZE: 'Asia/Baku',
  BGD: 'Asia/Dhaka', BHR: 'Asia/Bahrain', BRN: 'Asia/Brunei', BTN: 'Asia/Thimphu',
  CHN: 'Asia/Shanghai', CYP: 'Asia/Nicosia', GEO: 'Asia/Tbilisi', IDN: 'Asia/Jakarta',
  IND: 'Asia/Kolkata', IRN: 'Asia/Tehran', IRQ: 'Asia/Baghdad', ISR: 'Asia/Jerusalem',
  JOR: 'Asia/Amman', JPN: 'Asia/Tokyo', KAZ: 'Asia/Almaty', KGZ: 'Asia/Bishkek',
  KHM: 'Asia/Phnom_Penh', KOR: 'Asia/Seoul', KWT: 'Asia/Kuwait', LAO: 'Asia/Vientiane',
  LBN: 'Asia/Beirut', LKA: 'Asia/Colombo', MDV: 'Indian/Maldives', MMR: 'Asia/Yangon',
  MNG: 'Asia/Ulaanbaatar', MYS: 'Asia/Kuala_Lumpur', NPL: 'Asia/Kathmandu', OMN: 'Asia/Muscat',
  PAK: 'Asia/Karachi', PHL: 'Asia/Manila', PRK: 'Asia/Pyongyang', PSE: 'Asia/Hebron',
  QAT: 'Asia/Qatar', SAU: 'Asia/Riyadh', SGP: 'Asia/Singapore', SYR: 'Asia/Damascus',
  THA: 'Asia/Bangkok', TJK: 'Asia/Dushanbe', TKM: 'Asia/Ashgabat', TLS: 'Asia/Dili',
  TUR: 'Europe/Istanbul', UZB: 'Asia/Tashkent', VNM: 'Asia/Ho_Chi_Minh', YEM: 'Asia/Aden',
});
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

async function readEditorial(id, locale = 'id') {
  if (locale === 'en') {
    try {
      const enData = await readJson(new URL(id + '.json', editorialEnUrl));
      if (enData?.id === id) return enData;
    } catch (error) {
      if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
  }
  try {
    const data = await readJson(new URL(id + '.json', editorialUrl));
    return data?.id === id ? data : null;
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}

async function countryEditorial(country, locale = 'id') {
  const { id } = country;
  const record = await readEditorial(id, locale);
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

export async function renderCountryCard(id, { locale = 'id' } = {}) {
  const country = countriesById.get(id);
  if (!country) return undefined;
  const editorial = await countryEditorial(country, locale);
  return {
    id,
    summary: editorial.summary,
    photo: editorial.photos[0] ?? null,
    photos: editorial.photos,
    complete: isCompleteEditorial(editorial),
  };
}

export async function renderCountryBasics(id, { locale = 'id' } = {}) {
  const country = countriesById.get(id);
  if (!country) return undefined;
  const localized = locale === 'en'
    ? { ...country, displayName: COUNTRY_NAME_EN[country.name] || country.name, displayRegion: REGION_EN[country.region] || country.region }
    : country;
  return buildCountryBasics(localized, await countryEditorial(country, locale), catalogue.classification, locale);
}

function simplifyRing(ring, xy) {
  if (!ring.length) return '';
  const projected = ring.map(xy);
  const kept = [projected[0]];
  let lastX = projected[0][0];
  let lastY = projected[0][1];
  const minDistSq = 0.92 * 0.92;
  const fmt = p => `${Math.round(p[0] * 10) / 10},${Math.round(p[1] * 10) / 10}`;
  for (let i = 1; i < projected.length - 1; i++) {
    const [px, py] = projected[i];
    const dx = px - lastX;
    const dy = py - lastY;
    if (dx * dx + dy * dy >= minDistSq) {
      kept.push([px, py]);
      lastX = px;
      lastY = py;
    }
  }
  if (projected.length > 1) kept.push(projected[projected.length - 1]);
  if (kept.length < 4 && projected.length >= 4) return `M${projected.map(fmt).join('L')}Z`;
  if (kept.length < 3) return '';
  return `M${kept.map(fmt).join('L')}Z`;
}

function countryMap(country, point, locale = 'id') {
  const isEn = locale === 'en';
  const geometry = geometryById.get(country.id);
  if (!geometry) return `<p>${isEn ? 'Map not yet available.' : 'Peta belum tersedia.'}</p>`;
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
  ];
  const xyOutline = pointCoords => xy(pointCoords).map(position => Number(position.toFixed(1)));
  const outline = polygons.map(rings => rings.map(ring => simplifyRing(ring, xyOutline)).join('')).join('');
  const [pointX, pointY] = xy(point.coordinates).map(position => Number(position.toFixed(2)));

  return `<svg class="country-map" viewBox="0 0 440 300" role="img" aria-labelledby="profile-map-label">
    <title id="profile-map-label">${isEn ? `Silhouette of ${html(country.name)} marking ${html(point.name)}` : `Siluet ${html(country.name)} dengan penanda ${html(point.name)}`}</title>
    <defs><pattern id="profile-map-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="currentColor" stroke-opacity=".2"/></pattern></defs>
    <rect width="440" height="300" fill="url(#profile-map-grid)" aria-hidden="true"/>
    <path class="map-land" d="${outline}" fill-rule="evenodd"/>
    <g class="map-point"><circle cx="${pointX}" cy="${pointY}" r="7"/><circle cx="${pointX}" cy="${pointY}" r="2.6"/></g>
    <g class="map-compass" aria-hidden="true"><text x="406" y="32" text-anchor="middle">${isEn ? 'N' : 'U'}</text><path d="M406 63V39m-5 5 5-5 5 5"/></g>
  </svg>`;
}

function pageTemplate({ title, back, body, description = '', ogImage = '/landing/media/world-poster.webp', robots = '', jsonLd = null, extraHead = '', locale = 'id' }) {
  const isEn = locale === 'en';
  const metaDesc = description || (isEn
    ? 'Interactive cultural atlas, local etiquette, iconic landmarks, and native greetings across 48 Asian countries on Sapa Asia.'
    : 'Atlas budaya, etika lokal, tempat ikonik, dan pengucapan asli 48 negara Asia di Sapa Asia.');
  const safeJsonLd = jsonLd ? `\n  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : '';
  const robotsTag = robots ? `\n  <meta name="robots" content="${html(robots)}">` : '';
  return `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'id'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#17342b">
  <meta name="description" content="${html(metaDesc)}">${robotsTag}
  <meta property="og:type" content="article">
  <meta property="og:locale" content="${isEn ? 'en_US' : 'id_ID'}">
  <meta property="og:locale:alternate" content="${isEn ? 'id_ID' : 'en_US'}">
  <meta property="og:site_name" content="Sapa Asia">
  <meta property="og:title" content="${html(title)} · Sapa Asia">
  <meta property="og:description" content="${html(metaDesc)}">
  <meta property="og:image" content="${html(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${html(title)} · Sapa Asia">
  <meta name="twitter:description" content="${html(metaDesc)}">
  <meta name="twitter:image" content="${html(ogImage)}">
  <link rel="preload" href="/landing/media/fonts/instrument-serif.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/landing/media/fonts/dm-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="icon" type="image/svg+xml" href="/landing/icon.svg">
  <title>${html(title)} · Sapa Asia</title>
  <link rel="stylesheet" href="/landing/profile/profile.css">
  <link rel="stylesheet" href="/landing/styles/i18n.css">
  <script type="module" src="/landing/profile/phrase-audio.mjs"></script>
  <script type="module" src="/landing/i18n-boot.mjs"></script>${safeJsonLd}${extraHead}
</head>
<body>
  <a class="skip-link" href="#profil-utama">${isEn ? 'Skip to profile' : 'Lewati ke profil'}</a>
  <header class="profile-masthead"><div class="masthead-inner page">
    <a class="brand" href="/landing/">${compass} Sapa Asia</a>
    <div class="masthead-actions">
      <div data-locale-switch data-locale-variant="dark" data-locale-compact="true"></div>
      <button type="button" class="profile-print-btn" data-profile-print aria-label="${isEn ? 'Print or save study sheet as PDF' : 'Cetak atau simpan lembar belajar sebagai PDF'}" title="${isEn ? 'Print / Save PDF' : 'Cetak / Simpan PDF'}">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="7"/></svg>
        <span>${isEn ? 'Print / PDF' : 'Cetak / PDF'}</span>
      </button>
      <a class="back-link" href="${html(back)}" aria-label="${isEn ? 'Back to atlas' : 'Kembali ke atlas'}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m14 6-6 6 6 6m-6-6h12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="back-link-full">${isEn ? 'Back to atlas' : 'Kembali ke atlas'}</span>
        <span class="back-link-short" aria-hidden="true">Atlas</span>
      </a>
    </div>
  </div><div class="profile-progress" aria-hidden="true"><span class="profile-progress-fill" id="profile-progress-fill"></span></div></header>
  <main id="profil-utama" class="page" tabindex="-1">${body}</main>
  <footer class="footer"><div class="page"><a href="/landing/">Sapa Asia</a><span>${isEn ? 'Interactive Asia Atlas &amp; Expedition' : 'Atlas dan ekspedisi Asia'}</span></div></footer>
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

function mapSection(country, location, inHero, locale = 'id') {
  const isEn = locale === 'en';
  const point = location ?? { name: isEn ? 'atlas reference point' : 'titik acuan di atlas', coordinates: country.labelCoordinates };
  return `<section id="peta" class="map-section${inHero ? ' map-in-hero' : ''}" aria-labelledby="map-title" tabindex="-1">
    <h2 id="map-title">${isEn ? 'Map orientation' : 'Orientasi peta'}</h2>
    <figure class="map-figure">
      ${countryMap(country, point, locale)}
      <figcaption>${isEn ? `Marker indicates ${html(point.name)}.` : `Penanda menunjukkan ${html(point.name)}.`}</figcaption>
    </figure>
    <div class="map-sources">
      <a class="source" href="https://www.naturalearthdata.com/about/terms-of-use/">${isEn ? 'Map · Natural Earth' : 'Peta · Natural Earth'}</a>
      ${location ? `<a class="source" href="${html(location.sourceUrl)}">${isEn ? 'Coordinates' : 'Koordinat'} · ${html(location.sourceName)}</a>` : ''}
    </div>
  </section>`;
}

function factsSection(facts, locale = 'id') {
  const isEn = locale === 'en';
  const rows = facts.map(fact => `<div>
    <dt>${html(fact.label)}</dt>
    <dd>${html(fact.value)} <a class="fact-source" href="${html(fact.sourceUrl)}" aria-label="${isEn ? 'Source for' : 'Sumber untuk'} ${html(fact.label)}">${isEn ? 'Source' : 'Sumber'}</a></dd>
  </div>`).join('');
  return `<section class="country-facts" id="identitas" aria-labelledby="facts-title" tabindex="-1">
    <h2 id="facts-title">${isEn ? 'Country identity' : 'Identitas negara'}</h2>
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

function phraseMarkup(phrase, locale = 'id') {
  if (!hasPhraseContent(phrase)) return '';
  const isEn = locale === 'en';
  const reading = hasText(phrase.reading)
    ? `<strong${languageAttribute(phrase.readingLang)}>${html(phrase.reading)}</strong> · `
    : '';
  const speakLang = hasText(phrase.lang) ? phrase.lang : 'id';
  const copyVal = [phrase.script, phrase.reading && phrase.reading !== phrase.script ? `(${phrase.reading})` : '', phrase.meaning ? `- ${phrase.meaning}` : ''].filter(Boolean).join(' ');
  return `<div class="phrase" data-speak-scope><p${languageAttribute(phrase.lang)}>${html(phrase.script)}</p><p>${reading}${html(phrase.meaning)}</p><div class="phrase-audio-row"><button class="phrase-audio-btn" type="button" data-speak-text="${html(phrase.script)}" data-speak-lang="${html(speakLang)}" aria-pressed="false"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg><span data-speak-label>${isEn ? 'Play pronunciation' : 'Dengar pengucapan'}</span></button><button class="phrase-copy-btn" type="button" data-copy-phrase="${html(copyVal)}" aria-label="${isEn ? 'Copy phrase' : 'Salin frasa'}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg><span data-copy-label>${isEn ? 'Copy' : 'Salin'}</span></button><span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span></div></div>`;
}

async function loadDossierData(id, locale = 'id') {
  if (!dossierIds.has(id)) return { phrases: [], etiquette: [] };
  const extract = d => ({
    phrases: Array.isArray(d?.phrases) ? d.phrases.filter(hasPhraseContent) : [],
    etiquette: Array.isArray(d?.etiquette)
      ? d.etiquette.filter(e => hasText(e?.situation) && (hasText(e?.do) || hasText(e?.dont)))
      : [],
  });
  if (locale === 'en') {
    try {
      const enD = await readJson(new URL(`${id}.json`, dossierEnDirUrl));
      return extract(enD);
    } catch { /* fall back to default dossier */ }
  }
  try {
    const d = await readJson(new URL(`${id}.json`, dossierDirUrl));
    return extract(d);
  } catch {
    return { phrases: [], etiquette: [] };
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

function renderPhraseDeckMarkup(primary, extraPhrases, locale = 'id') {
  const isEn = locale === 'en';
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
    const copyVal = [p.script, p.reading && p.reading !== p.script ? `(${p.reading})` : '', p.meaning ? `- ${p.meaning}` : ''].filter(Boolean).join(' ');
    return `<article class="phrase-card" data-speak-scope>
      <div class="phrase-card-top">
        <div class="phrase-card-head">
          <span class="phrase-card-num" aria-hidden="true">${num}</span>
          <strong class="phrase-card-script"${languageAttribute(p.lang)}>${html(p.script)}</strong>
        </div>
        <div class="phrase-card-actions">
          <button class="phrase-card-copy" type="button" data-copy-phrase="${html(copyVal)}" aria-label="${isEn ? `Copy ${html(p.meaning || p.script)}` : `Salin ${html(p.meaning || p.script)}`}" title="${isEn ? 'Copy phrase' : 'Salin frasa'}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>
          </button>
          <button class="phrase-card-btn" type="button" data-speak-text="${html(p.script)}" data-speak-lang="${html(speakLang)}" aria-pressed="false" aria-label="${isEn ? `Listen to ${html(p.meaning || p.script)}` : `Dengar ${html(p.meaning || p.script)}`}">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>
          </button>
        </div>
      </div>
      ${reading}
      <p class="phrase-card-meaning">${html(p.meaning)}</p>
      ${useNote}
      <span class="sr-only" data-speak-status role="status" aria-live="polite"></span>
    </article>`;
  }).join('');
  return `<div class="phrase-deck-wrap"><div class="phrase-deck-head"><p class="phrase-deck-kicker">${isEn ? 'Everyday companion phrases' : 'Ungkapan harian pendamping'}</p><span class="phrase-deck-count">${picks.length} ${isEn ? 'phrases · tap speaker icon' : 'frasa · ketuk ikon suara'}</span></div><div class="phrase-deck" aria-label="${isEn ? 'Additional daily phrases' : 'Frasa harian lain'}">${items}</div></div>`;
}

function renderEtiquetteSection(etiquette, country, locale = 'id') {
  if (!Array.isArray(etiquette) || !etiquette.length) return '';
  const isEn = locale === 'en';
  const picks = etiquette.slice(0, 4);
  const rows = picks.map((item, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    return `<article class="etq-item">
      <div class="etq-head">
        <span class="etq-num" aria-hidden="true">${num}</span>
        <h3>${html(item.situation)}</h3>
      </div>
      <div class="etq-columns">
        ${hasText(item.do) ? `<div class="etq-col etq-col--do"><span class="etq-tag"><svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6 7.4-7.6"/></svg>${isEn ? 'Respectful to do' : 'Santun dilakukan'}</span><p>${html(item.do)}</p></div>` : ''}
        ${hasText(item.dont) ? `<div class="etq-col etq-col--dont"><span class="etq-tag"><svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9"/></svg>${isEn ? 'Best to avoid' : 'Sebaiknya dihindari'}</span><p>${html(item.dont)}</p></div>` : ''}
      </div>
    </article>`;
  }).join('');
  return `<section id="etika" class="story-chapter story-chapter--etiquette" aria-labelledby="title-etika" tabindex="-1">
    <header class="etq-section-head">
      <div>
        <p class="chapter-type"><span class="chapter-num" aria-hidden="true">03</span>${isEn ? 'Local etiquette' : 'Etika lokal'}</p>
        <h2 id="title-etika">${isEn ? `Social etiquette in ${html(country.name)}` : `Tata krama di ${html(country.name)}`}</h2>
      </div>
      <p class="etq-section-sub">${isEn ? 'Practical local habits to welcome hosts warmly and avoid cultural missteps.' : 'Kebiasaan nyata yang dihargai warga setempat agar percakapan dan kunjunganmu tetap santun.'}</p>
    </header>
    <div class="etq-grid">${rows}</div>
  </section>`;
}

function storySections(sections, storyPhotos, country, dossier = {}, locale = 'id') {
  const isEn = locale === 'en';
  const names = isEn ? chapterNamesByLocale.en : chapterNamesByLocale.id;
  const hasExpedition = dossierIds.has(country.id);
  const dossierPhrases = dossier.phrases || [];
  const dossierEtiquette = dossier.etiquette || [];
  const hasEtiquette = dossierEtiquette.length > 0;
  const blocks = [];
  sections.forEach((section, index) => {
    const photos = storyPhotos.filter(photo => photo.chapter === section.id);
    const isPhraseChapter = section.id === 'frasa';
    const isCultureChapter = section.id === 'budaya';
    const chapterNumber = isPhraseChapter && hasEtiquette
      ? String(index + 2).padStart(2, '0')
      : String(index + 1).padStart(2, '0');
    if (isPhraseChapter && hasEtiquette) {
      blocks.push(renderEtiquetteSection(dossierEtiquette, country, locale));
    }
    const paras = splitProseParagraphs(section.body);
    const deckHtml = isPhraseChapter ? renderPhraseDeckMarkup(section.phrase, dossierPhrases, locale) : '';
    const notesFold = isPhraseChapter && paras.length > 1
      ? `<details class="phrase-notes-fold"><summary>${isEn ? 'Read full context &amp; etiquette notes' : 'Baca catatan konteks &amp; etika lengkap'}</summary><div class="phrase-notes-body">${paras.slice(1).map(p => `<p class="story-p">${html(p)}</p>`).join('')}</div></details>`
      : '';
    const bodyHtml = isPhraseChapter && paras.length > 1
      ? `<div class="story-body story-body--phrase"><p class="story-p">${html(paras[0])}</p></div>`
      : `<div class="story-body${!isPhraseChapter ? ' story-body--dropcap' : ''}">${renderProseParagraphs(section.body)}</div>`;
    const folioBand = isPhraseChapter && (deckHtml || notesFold)
      ? `<div class="phrase-folio-band">${deckHtml}${notesFold}</div>`
      : '';
    const chapterCls = [
      'story-chapter',
      isPhraseChapter ? 'story-chapter--phrase' : '',
      isCultureChapter ? 'story-chapter--culture' : '',
    ].filter(Boolean).join(' ');
    blocks.push(`<section id="${section.id}" class="${chapterCls}" aria-labelledby="title-${section.id}" tabindex="-1">
      <div class="chapter-copy">
        <p class="chapter-type"><span class="chapter-num" aria-hidden="true">${chapterNumber}</span>${names[section.id]}</p>
        <h2 id="title-${section.id}">${html(section.title)}</h2>
        ${phraseMarkup(section.phrase, locale)}
        ${bodyHtml}
        <a class="source" href="${html(section.sourceUrl)}">${isEn ? 'Source' : 'Sumber'} · ${html(section.sourceName)}</a>
      </div>
      ${photos.length ? `<div class="chapter-photos">${photos.map(photo => photoFigure(photo, 'in-story')).join('')}</div>` : ''}
      ${folioBand}
    </section>`);
  });
  const expeditionBanner = hasExpedition
    ? `<aside class="expedition-banner" aria-label="${isEn ? `Continue ${html(country.name)} expedition` : `Lanjutkan ekspedisi ${html(country.name)}`}">
        <div class="expedition-banner-copy">
          <p class="expedition-banner-kicker">${isEn ? 'Interactive Practice · Sapa Asia Dashboard' : 'Praktik Interaktif · Dashboard Sapa Asia'}</p>
          <h3>${isEn ? `Ready to earn your ${html(country.name)} passport stamp?` : `Siap meraih stempel paspor ${html(country.name)}?`}</h3>
          <p>${isEn ? 'Test landmarks, local etiquette, and native audio across the 10-stop Quest or explore on the 3D Atlas.' : 'Uji pengetahuan lokasi ikonik, etika lokal, dan audio sapaan asli lewat Quest 10-Pos atau jelajahi di Atlas 3D.'}</p>
        </div>
        <div class="expedition-banner-actions">
          <a class="expedition-cta-primary" href="/dashboard?tab=quest&amp;negara=${country.id}">${isEn ? `Start ${html(country.name)} Quest` : `Mulai Quest ${html(country.name)}`} <span aria-hidden="true">→</span></a>
          <a class="expedition-cta-secondary" href="/dashboard?negara=${country.id}">${isEn ? 'Open in 3D Atlas' : 'Buka di Atlas 3D'}</a>
        </div>
      </aside>`
    : '';
  return `<div class="story-chapters">${blocks.join('')}${expeditionBanner}</div>`;
}

function photoGallery(country, photos) {
  return `<section id="foto" class="photo-gallery" aria-labelledby="gallery-title" tabindex="-1">
    <h2 id="gallery-title">${html(country.name)} dalam foto</h2>
    <div class="photo-sequence">${photos.map(photo => photoFigure(photo)).join('')}</div>
  </section>`;
}

function relatedCountries(country, completeIds, locale = 'id') {
  const isEn = locale === 'en';
  const matchRegion = country.rawRegion || country.region;
  const related = countries.filter(other => other.region === matchRegion && other.id !== country.id);
  const links = related.map(other => {
    const label = isEn ? (COUNTRY_NAME_EN[other.name] || other.name) : other.name;
    const partialBadge = !completeIds.has(other.id) ? `<em class="related-badge">${isEn ? 'Draft' : 'Ringkas'}</em>` : '';
    return `<li><a href="/profil/${countrySlug(other.name)}"><span class="related-name"><code class="related-iso">${html(other.id)}</code><span>${html(label)}</span>${partialBadge}</span> <span class="related-arrow" aria-hidden="true">↗</span></a></li>`;
  }).join('');
  return `<section class="related" aria-labelledby="related-title">
    <h2 id="related-title" tabindex="-1">${isEn ? `Explore ${html(country.region)}` : `Jelajahi ${html(country.region)}`}</h2>
    <ul>${links}</ul>
  </section>`;
}

function sectionNav({ facts, sections, hasEtiquette, hasGallery, locale = 'id' }) {
  const isEn = locale === 'en';
  const names = chapterNamesByLocale[isEn ? 'en' : 'id'] || chapterNames;
  const chapterLinks = [];
  for (const section of sections) {
    if (section.id === 'frasa' && hasEtiquette) {
      chapterLinks.push(['etika', isEn ? 'Etiquette' : 'Etika']);
    }
    chapterLinks.push([section.id, names[section.id] || chapterNames[section.id]]);
  }
  const links = [
    ['peta', isEn ? 'Map' : 'Peta'],
    ...(facts.length ? [['identitas', isEn ? 'Identity' : 'Identitas']] : []),
    ...chapterLinks,
    ...(hasGallery ? [['foto', isEn ? 'Photos' : 'Foto']] : []),
    ['related-title', isEn ? 'Same region' : 'Satu kawasan'],
  ].map(([section, title]) => `<li><a href="#${section}">${title}</a></li>`).join('');
  return `<nav class="section-nav" aria-label="${isEn ? 'Profile sections' : 'Bagian profil'}"><ul>${links}</ul></nav>`;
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

function formatHeroCoords(coords, isEn) {
  if (!Array.isArray(coords) || coords.length < 2) return '';
  const [lon, lat] = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '';
  const ns = lat >= 0 ? (isEn ? 'N' : 'U') : 'S';
  const ew = lon >= 0 ? (isEn ? 'E' : 'T') : (isEn ? 'W' : 'B');
  return `${Math.abs(lat).toFixed(2)}° ${ns} · ${Math.abs(lon).toFixed(2)}° ${ew}`;
}

function countryBody(country, editorial, completeIds, dossier = {}, locale = 'id') {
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
  const isEn = locale === 'en';
  const hasEtiquette = Boolean(dossier?.etiquette?.length);
  const map = mapSection(country, location, !leadPhoto, locale);
  const nav = sectionNav({ facts, sections, hasEtiquette, hasGallery: gallery.length > 0, locale });
  const related = relatedCountries(country, completeIds, locale);
  const longTitle = country.name.length > 14 || /\S{12,}/u.test(country.name);
  const tz = COUNTRY_TIMEZONES[country.id] || '';
  const coordsLabel = formatHeroCoords(location?.coordinates ?? country.labelCoordinates, isEn);
  const totalWords = sections.reduce((sum, s) => sum + String(s.body || '').trim().split(/\s+/).filter(Boolean).length, 0);
  const readMins = Math.max(1, Math.round(totalWords / 185));
  const hasExpedition = dossierIds.has(country.id);
  const telemetryItems = [
    tz ? `<span class="hero-meta-item" data-live-clock data-tz="${html(tz)}"><span class="live-clock-dot" aria-hidden="true"></span><span data-clock-text>${isEn ? 'Local time' : 'Waktu lokal'}</span></span>` : '',
    coordsLabel ? `<span class="hero-meta-item hero-meta-coords">${html(coordsLabel)}</span>` : '',
    sections.length ? `<span class="hero-meta-item">${isEn ? `~${readMins} min read` : `~${readMins} mnt baca`}</span>` : '',
  ].filter(Boolean).join('');

  return `<section class="profile-hero${longTitle ? ' profile-hero-long' : ''}${overviewOnly ? ' profile-hero-overview' : ''}" data-profile-status="${complete ? 'complete' : 'partial'}" aria-labelledby="country-title">
    <div class="hero-copy">
      <p class="region">${html(country.region)}</p>
      <h1 id="country-title">${html(country.name)}</h1>
      ${summary ? `<p class="lead">${html(summary)}</p>` : ''}
      ${telemetryItems ? `<div class="hero-meta-strip" aria-label="${isEn ? 'Country quick telemetry' : 'Info ringkas negara'}">${telemetryItems}</div>` : ''}
      ${complete ? '' : `<p class="profile-status">${partial}</p>${partialGuide(country, completeIds)}`}
      <div class="hero-actions">
        ${sections.length ? `<a class="profile-entry" href="#${sections[0].id}">${isEn ? 'Read story' : 'Baca cerita'} <span aria-hidden="true">↓</span></a>` : ''}
        ${hasExpedition ? `<a class="hero-expedition-btn" href="/dashboard?tab=quest&amp;negara=${country.id}">${isEn ? 'Play 10-Stop Quest' : 'Mulai Quest 10-Pos'} <span aria-hidden="true">→</span></a>` : ''}
        <button type="button" class="hero-compare-btn" data-open-compare="${country.id}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M8 21H3v-5M21 3l-7 7M3 21l7-7"/></svg>${isEn ? 'Compare' : 'Bandingkan'}</button>
      </div>
      ${overviewOnly ? nav : ''}
    </div>
    <div class="profile-portrait">${leadPhoto ? photoFigure(leadPhoto, 'lead') : map}</div>
    ${overviewOnly ? related : ''}
  </section>
  ${overviewOnly ? '' : nav}
  ${hasDetails ? `<div class="profile-body">
    ${hasSidebar ? `<div class="profile-sidebar">${leadPhoto ? map : ''}${facts.length ? factsSection(facts, locale) : ''}</div>` : ''}
    ${sections.length ? storySections(sections, storyPhotos, country, dossier, locale) : ''}
  </div>` : ''}
  ${overviewOnly ? '' : `<div class="profile-tail${gallery.length === 1 ? ' profile-tail-single' : ''}">
    ${gallery.length ? photoGallery(country, gallery) : ''}
    ${related}
  </div>`}`;
}

const QUICK_NOT_FOUND_DESTINATIONS = [
  ['Jepang', 'jepang', 'Asia Timur'],
  ['Indonesia', 'indonesia', 'Asia Tenggara'],
  ['India', 'india', 'Asia Selatan'],
  ['Uzbekistan', 'uzbekistan', 'Asia Tengah'],
  ['Arab Saudi', 'arab-saudi', 'Asia Barat'],
];

export function renderNotFoundPage({
  heading,
  message,
  locale = 'id',
} = {}) {
  const isEn = locale === 'en';
  const resolvedHeading = heading || (isEn ? 'Page not found' : 'Halaman tidak ditemukan');
  const resolvedMessage = message || (isEn
    ? 'The coordinates you requested are not available on this atlas. Pick one of the shortcuts below to continue your journey.'
    : 'Koordinat yang kamu tuju tidak tersedia di atlas ini. Pilih salah satu jalan pintas di bawah untuk melanjutkan perjalanan.');
  const quickLinks = QUICK_NOT_FOUND_DESTINATIONS
    .map(([name, slug, region]) => {
      const label = isEn ? (COUNTRY_NAME_EN[name] || name) : name;
      const reg = isEn ? (REGION_EN[region] || region) : region;
      return `<li><a href="/profil/${slug}${isEn ? '?lang=en' : ''}"><span>${html(label)}</span><small>${html(reg)}</small></a></li>`;
    })
    .join('');
  return pageTemplate({
    title: resolvedHeading,
    back: '/landing/#tujuan',
    robots: 'noindex',
    description: resolvedMessage,
    locale,
    body: `<section class="missing" aria-label="${html(resolvedHeading)}">
      <p class="missing-kicker">${isEn ? '404 · Empty coordinates' : '404 · Koordinat kosong'}</p>
      <h1>${html(resolvedHeading)}</h1>
      <p>${html(resolvedMessage)}</p>
      <div class="missing-actions">
        <a class="missing-cta-primary" href="/landing/#tujuan">${isEn ? 'Open 3D Atlas →' : 'Buka Atlas 3D →'}</a>
        <a class="back-link" href="/dashboard">${isEn ? 'Go to Dashboard' : 'Masuk ke Dashboard'}</a>
      </div>
      <div class="missing-quick">
        <p class="missing-quick-label">${isEn ? 'Quick stops from 5 regions' : 'Singgah cepat dari 5 kawasan'}</p>
        <ul>${quickLinks}</ul>
      </div>
    </section>`,
  });
}

export async function renderCountryProfile(slug, { locale = 'id' } = {}) {
  const isEn = locale === 'en';
  const country = countriesBySlug.get(slug);
  if (!country) {
    return {
      status: 404,
      html: renderNotFoundPage({
        heading: isEn ? 'Profile not found' : 'Profil tidak ditemukan',
        message: isEn
          ? 'Find the country you want to explore from the 48-country Asia atlas.'
          : 'Cari negara yang ingin kamu kunjungi dari atlas 48 negara Asia.',
        locale,
      }),
    };
  }
  const localizedCountry = isEn
    ? { ...country, rawRegion: country.region, name: COUNTRY_NAME_EN[country.name] || country.name, region: REGION_EN[country.region] || country.region }
    : country;
  const [editorial, completeIds, dossier] = await Promise.all([
    countryEditorial(country, locale),
    getCompleteIds(),
    loadDossierData(country.id, locale),
  ]);
  const desc = editorial.summary || (isEn
    ? `Discover iconic places, culture, local etiquette, and native greetings of ${localizedCountry.name} (${localizedCountry.region}) on Sapa Asia.`
    : `Kenali tempat ikonik, budaya, etika lokal, dan sapaan khas ${country.name} (${country.region}) di Sapa Asia.`);
  const ogImage = editorial.photos[0]?.src || '/landing/media/world-poster.webp';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: `${localizedCountry.name} · Sapa Asia`,
    description: desc,
    inLanguage: isEn ? 'en' : 'id',
    learningResourceType: 'Interactive cultural atlas profile',
    about: { '@type': 'Country', name: localizedCountry.name },
    image: ogImage,
  };
  return { status: 200, html: pageTemplate({
    title: localizedCountry.name,
    back: `/landing/?negara=${country.id}#tujuan`,
    description: desc,
    ogImage,
    jsonLd,
    locale,
    body: countryBody(localizedCountry, editorial, completeIds, dossier, locale),
  }) };
}
