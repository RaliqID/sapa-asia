import { readFileSync } from 'node:fs';

const catalog = JSON.parse(readFileSync(
  new URL('../../assets/geo/country-catalog.json', import.meta.url),
  'utf8',
));

export const CATALOG_IDS = Object.freeze(catalog.countries.map(country => country.id));
export const CHAPTER_IDS = Object.freeze(['tempat', 'budaya', 'frasa']);
export const FACT_LABELS = Object.freeze({
  'ibu-kota': 'Ibu kota',
  'mata-uang': 'Mata uang',
  'bahasa': 'Bahasa resmi',
  'luas': 'Luas',
  'populasi': 'Populasi',
  'warisan-dunia': 'Warisan dunia',
  'bentuk-pemerintahan': 'Bentuk pemerintahan',
  'hari-kemerdekaan': 'Hari kemerdekaan',
  'mata-pencaharian': 'Mata pencaharian',
  'kuliner': 'Kuliner',
  'iklim': 'Iklim',
  'infrastruktur': 'Infrastruktur',
});
export const PHRASE_REGISTERS = Object.freeze(['sopan', 'netral', 'akrab']);
export const PHRASE_CATEGORIES = Object.freeze([
  'sapaan', 'terima-kasih', 'maaf', 'bantuan', 'arah', 'harga', 'angka', 'darurat', 'kecil',
]);
export const ETIQUETTE_CATEGORIES = Object.freeze([
  'sapaan', 'meja-makan', 'ibadah', 'pakaian', 'tamu', 'uang-tawar', 'foto',
]);
export const PHOTO_ROLES = Object.freeze(['lead', 'chapter', 'gallery']);
export const PHOTO_LICENSES = Object.freeze([
  'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0',
  'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0',
  'CC0 1.0',
]);
export const SOURCE_KINDS = Object.freeze(['institutional', 'reference', 'media', 'primary']);
export const REVIEW_SKILLS = Object.freeze(['recall', 'recognition', 'production']);
export const LEGACY_LEAD_PHOTO = '/landing/profile/asakusa.jpg';

const BLOCK_DEFINITIONS = [
  ['record', 'Record profil + dossier', ['PR-01']],
  ['identity', 'Identitas', ['PR-02']],
  ['summary', 'Ringkasan', ['PR-03']],
  ['facts', 'Fakta bersumber', ['PR-04']],
  ['sections', 'Bab', ['PR-05']],
  ['phrases', 'Bank frasa', ['PR-06', 'PR-07']],
  ['etiquette', 'Etika lokal', ['PR-08']],
  ['photos', 'Foto berlisensi', ['PR-09']],
  ['neighbors', 'Negara tetangga', ['PR-10']],
  ['exercises', 'Latihan', ['PR-11', 'PR-12', 'PR-13', 'PR-14', 'PR-15']],
  ['glossary', 'Glosarium', ['PR-16']],
  ['review', 'Hook ulasan', ['PR-17']],
  ['sources', 'Sumber', ['PR-18', 'PR-19']],
];

export const BLOCKS = Object.freeze(BLOCK_DEFINITIONS.map(([id, label, rules]) => Object.freeze({ id, label, rules: Object.freeze(rules) })));

export const RULES = Object.freeze([
  { id: 'PR-01', block: 'record', tier: 'P0', title: 'Record profil + dossier ada, id = katalog' },
  { id: 'PR-02', block: 'identity', tier: 'P0', title: 'identity + location ada dan bersumber' },
  { id: 'PR-03', block: 'summary', tier: 'P0', title: 'summary 120-280 char, >= 2 kalimat, menyebut entitas bab' },
  { id: 'PR-04', block: 'facts', tier: 'P0', title: 'facts >= 5, key enum unik, label kanonik, bersumber' },
  { id: 'PR-05', block: 'sections', tier: 'P0', title: '3 bab P0, body >= 120 kata, >= 3 paragraf, bersumber' },
  { id: 'PR-06', block: 'phrases', tier: 'P0', title: 'phrases >= 6, field wajib, kategori wajib, bersumber' },
  { id: 'PR-07', block: 'phrases', tier: 'P0', title: 'phrases[0] sama dengan sections[frasa].phrase' },
  { id: 'PR-08', block: 'etiquette', tier: 'P0', title: 'etiquette >= 5, >= 3 kategori, do + dont bersumber' },
  { id: 'PR-09', block: 'photos', tier: 'P0', title: 'photos >= 4, lead + chapter per bab, lisensi allowlist' },
  { id: 'PR-10', block: 'neighbors', tier: 'P0', title: 'neighbors >= 3 id katalog valid + sumber' },
  { id: 'PR-11', block: 'exercises', tier: 'P0', title: 'exercises.listen >= 6 item, 1 opsi benar' },
  { id: 'PR-12', block: 'exercises', tier: 'P0', title: 'exercises.build >= 3 item, answerOrder = permutasi tiles' },
  { id: 'PR-13', block: 'exercises', tier: 'P0', title: 'exercises.dialogue >= 2 skenario x 3 giliran, 1 pilihan benar' },
  { id: 'PR-14', block: 'exercises', tier: 'P0', title: 'exercises.route >= 3 checkpoint + >= 4 langkah' },
  { id: 'PR-15', block: 'exercises', tier: 'P0', title: 'exercises.stamp 4 field terisi' },
  { id: 'PR-16', block: 'glossary', tier: 'P0', title: 'glossary >= 10 item bersumber' },
  { id: 'PR-17', block: 'review', tier: 'P0', title: 'review.items >= 20, itemId unik, refId valid, cakupan bab' },
  { id: 'PR-18', block: 'sources', tier: 'P0', title: 'sources >= 6, >= 3 host, >= 1 institutional, sourceQuote terisi' },
  { id: 'PR-19', block: 'sources', tier: 'P0', title: 'semua sourceUrl/licenseUrl/sources[].url https valid' },
  { id: 'PR-20', block: 'tier', tier: 'P1/P2', title: 'Ambang tier P1/P2 (tidak dievaluasi pada P0)', evaluated: false },
]);

const STOPWORDS = new Set([
  'dari', 'yang', 'dan', 'di', 'ke', 'untuk', 'dengan', 'pada', 'dalam', 'menuju', 'lewat',
  'oleh', 'sebagai', 'serta', 'atau', 'ini', 'itu', 'saat', 'tanpa', 'sebelum', 'sesudah',
  'antara', 'bagi', 'para', 'sang', 'sebuah', 'seorang', 'semua', 'banyak', 'lebih', 'paling',
  'awal', 'akhir', 'baru', 'lama', 'besar', 'kecil', 'utama', 'jalan', 'kawasan', 'bab',
  'profil', 'negara', 'budaya', 'tempat', 'frasa', 'memulai', 'percakapan', 'sopan',
]);

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasText(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function wordCount(value) {
  return typeof value === 'string' ? value.trim().split(/\s+/).filter(Boolean).length : 0;
}

function paragraphCount(value) {
  return typeof value === 'string'
    ? value.split(/\n\s*\n/).map(part => part.trim()).filter(Boolean).length
    : 0;
}

function sentenceCount(value) {
  return typeof value === 'string'
    ? value.split(/[.!?]+/).map(part => part.trim()).filter(Boolean).length
    : 0;
}

function isHttpsUrl(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  return new URL(value).protocol === 'https:';
}

function isIsoDate(value) {
  return typeof value === 'string'
    && /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(value)
    && Number.isFinite(Date.parse(value));
}

function isAllowedLicense(value) {
  return typeof value === 'string'
    && (PHOTO_LICENSES.includes(value) || /^Domain publik\b/.test(value));
}

function parseRecord(input) {
  if (input === null || input === undefined) return { state: 'missing', value: null };
  if (typeof input === 'string') {
    try {
      const value = JSON.parse(input);
      return isObject(value)
        ? { state: 'ok', value }
        : { state: 'invalid', value: null, error: 'bukan objek JSON' };
    } catch (error) {
      return { state: 'invalid', value: null, error: error.message };
    }
  }
  return isObject(input)
    ? { state: 'ok', value: input }
    : { state: 'invalid', value: null, error: 'bukan objek JSON' };
}

function sourceMap(record) {
  const map = new Map();
  for (const source of Array.isArray(record?.sources) ? record.sources : []) {
    if (isObject(source) && hasText(source.id) && !map.has(source.id)) map.set(source.id, source);
  }
  return map;
}

export function summaryEntities(profile) {
  const entities = new Set();
  for (const section of Array.isArray(profile?.sections) ? profile.sections : []) {
    const title = typeof section?.title === 'string' ? section.title : '';
    for (const match of title.matchAll(/[\p{L}\p{N}]+(?:[-'][\p{L}\p{N}]+)*/gu)) {
      const word = match[0].toLocaleLowerCase('id');
      if (word.length >= 4 && !STOPWORDS.has(word)) entities.add(word);
    }
  }
  return [...entities];
}

function checkSourceRef(add, ruleId, sources, sourceId, path, what) {
  if (!hasText(sourceId)) {
    add(ruleId, path, `${what} wajib punya sourceId`);
    return false;
  }
  if (!sources.has(sourceId)) {
    add(ruleId, path, `${what} merujuk sourceId "${sourceId}" yang tidak ada di sources[]`);
    return false;
  }
  return true;
}

function checkQuote(add, ruleId, quote, path, what) {
  if (!hasText(quote)) add(ruleId, path, `${what} wajib punya sourceQuote`);
}

function checkIdentity({ profile, profileSources, add }) {
  if (!profile) {
    add('PR-02', 'identity', 'Record profil belum ada');
    return;
  }
  const identity = isObject(profile.identity) ? profile.identity : null;
  if (!identity) {
    add('PR-02', 'identity', 'identity wajib ada');
  } else {
    const capital = identity.capital;
    if (!isObject(capital) || !hasText(capital.value)) add('PR-02', 'identity.capital.value', 'Nama ibu kota wajib diisi');
    if (isObject(capital)) checkSourceRef(add, 'PR-02', profileSources, capital.sourceId, 'identity.capital.sourceId', 'Ibu kota');

    const currency = identity.currency;
    if (!isObject(currency) || !hasText(currency.name)) add('PR-02', 'identity.currency.name', 'Nama mata uang wajib diisi');
    if (!isObject(currency) || !hasText(currency.code)) add('PR-02', 'identity.currency.code', 'Kode mata uang wajib diisi');
    if (isObject(currency)) checkSourceRef(add, 'PR-02', profileSources, currency.sourceId, 'identity.currency.sourceId', 'Mata uang');

    const languages = Array.isArray(identity.languages) ? identity.languages : [];
    if (!languages.length) add('PR-02', 'identity.languages', 'Minimal satu bahasa resmi wajib ada');
    languages.forEach((language, index) => {
      const path = `identity.languages[${index}]`;
      if (!isObject(language) || !hasText(language.name)) add('PR-02', `${path}.name`, 'Nama bahasa wajib diisi');
      if (isObject(language)) checkSourceRef(add, 'PR-02', profileSources, language.sourceId, `${path}.sourceId`, 'Bahasa');
    });

    const coordinates = identity.coordinates;
    const validCoordinates = isObject(coordinates)
      && Number.isFinite(coordinates.lon) && Number.isFinite(coordinates.lat)
      && Math.abs(coordinates.lon) <= 180 && Math.abs(coordinates.lat) <= 90;
    if (!validCoordinates) add('PR-02', 'identity.coordinates', 'coordinates wajib {lon, lat} valid');
    else checkSourceRef(add, 'PR-02', profileSources, coordinates.sourceId, 'identity.coordinates.sourceId', 'Koordinat');
  }
  const location = profile.location;
  const validLocation = isObject(location) && hasText(location.name) && hasText(location.sourceName)
    && isHttpsUrl(location.sourceUrl) && Array.isArray(location.coordinates)
    && location.coordinates.length === 2 && location.coordinates.every(Number.isFinite);
  if (!validLocation) add('PR-02', 'location', 'location wajib {name, coordinates[2], sourceUrl https, sourceName}');
}

function checkSummary({ profile, add }) {
  if (!profile) {
    add('PR-03', 'summary', 'Record profil belum ada');
    return;
  }
  const summary = typeof profile.summary === 'string' ? profile.summary.trim() : '';
  if (summary.length < 120 || summary.length > 280) {
    add('PR-03', 'summary', `summary ${summary.length} karakter; wajib 120-280`);
  }
  if (sentenceCount(summary) < 2) add('PR-03', 'summary', 'summary wajib >= 2 kalimat');
  const entities = summaryEntities(profile);
  if (!entities.length) {
    add('PR-03', 'summary', 'Tidak ada entitas dari judul bab untuk dicocokkan');
    return;
  }
  const haystack = summary.toLocaleLowerCase('id');
  if (!entities.some(entity => haystack.includes(entity))) {
    add('PR-03', 'summary', `summary tidak menyebut entitas bab (${entities.slice(0, 4).join(', ')})`);
  }
}

function checkFacts({ profile, profileSources, add }) {
  if (!profile) {
    add('PR-04', 'facts', 'Record profil belum ada');
    return;
  }
  const facts = Array.isArray(profile.facts) ? profile.facts : [];
  if (facts.length < 5) add('PR-04', 'facts', `facts berisi ${facts.length} item; minimal 5`);
  const seenKeys = new Set();
  let institutional = false;
  facts.forEach((fact, index) => {
    const path = `facts[${index}]`;
    if (!isObject(fact)) {
      add('PR-04', path, 'fakta harus objek');
      return;
    }
    if (!hasText(fact.key) || !Object.hasOwn(FACT_LABELS, fact.key)) {
      add('PR-04', `${path}.key`, `key "${fact.key}" tidak ada di enum`);
    } else {
      if (seenKeys.has(fact.key)) add('PR-04', `${path}.key`, `key "${fact.key}" duplikat`);
      seenKeys.add(fact.key);
      if (fact.label !== FACT_LABELS[fact.key]) {
        add('PR-04', `${path}.label`, `label wajib kanonik "${FACT_LABELS[fact.key]}"`);
      }
    }
    if (!hasText(fact.value)) add('PR-04', `${path}.value`, 'value wajib diisi');
    if (!hasText(fact.sourceName)) add('PR-04', `${path}.sourceName`, 'sourceName wajib diisi');
    checkQuote(add, 'PR-04', fact.sourceQuote, `${path}.sourceQuote`, 'Fakta');
    if (checkSourceRef(add, 'PR-04', profileSources, fact.sourceId, `${path}.sourceId`, 'Fakta')
      && profileSources.get(fact.sourceId).kind === 'institutional') institutional = true;
  });
  if (facts.length && !institutional) add('PR-04', 'facts', 'Minimal 1 fakta harus bersumber institutional (T1)');
}

function checkSections({ profile, profileSources, add }) {
  if (!profile) {
    add('PR-05', 'sections', 'Record profil belum ada');
    return;
  }
  const sections = Array.isArray(profile.sections) ? profile.sections : [];
  const ids = sections.map(section => (isObject(section) ? section.id : null));
  if (ids.length !== CHAPTER_IDS.length || CHAPTER_IDS.some((id, index) => ids[index] !== id)) {
    add('PR-05', 'sections', `sections wajib tepat 3 bab urut ${CHAPTER_IDS.join(', ')}; ditemukan [${ids.join(', ')}]`);
  }
  sections.forEach((section, index) => {
    const path = `sections[${index}]`;
    if (!isObject(section)) {
      add('PR-05', path, 'bab harus objek');
      return;
    }
    if (!hasText(section.title)) add('PR-05', `${path}.title`, 'title wajib diisi');
    const body = typeof section.body === 'string' ? section.body : '';
    const words = wordCount(body);
    if (words < 120) add('PR-05', `${path}.body`, `body ${words} kata; minimal 120`);
    const paragraphs = paragraphCount(body);
    if (paragraphs < 3) add('PR-05', `${path}.body`, `body ${paragraphs} paragraf; minimal 3`);
    if (!hasText(section.sourceName)) add('PR-05', `${path}.sourceName`, 'sourceName wajib diisi');
    if (!isHttpsUrl(section.sourceUrl)) add('PR-05', `${path}.sourceUrl`, 'sourceUrl wajib https valid');
    checkQuote(add, 'PR-05', section.sourceQuote, `${path}.sourceQuote`, 'Bab');
    checkSourceRef(add, 'PR-05', profileSources, section.sourceId, `${path}.sourceId`, 'Bab');
  });
}

function checkPhraseCategories(categoryCount, add) {
  const count = (...names) => names.reduce((sum, name) => sum + (categoryCount.get(name) ?? 0), 0);
  if ((categoryCount.get('sapaan') ?? 0) < 2) add('PR-06', 'phrases', 'Kategori sapaan minimal 2 frasa');
  if (count('terima-kasih', 'maaf') < 1) add('PR-06', 'phrases', 'Butuh >= 1 frasa terima-kasih atau maaf');
  if (count('bantuan', 'arah') < 1) add('PR-06', 'phrases', 'Butuh >= 1 frasa bantuan atau arah');
  if (count('harga', 'angka') < 1) add('PR-06', 'phrases', 'Butuh >= 1 frasa harga atau angka');
  if (count('darurat', 'kecil') < 1) add('PR-06', 'phrases', 'Butuh >= 1 frasa darurat atau kecil');
}

function checkPhrases({ dossier, dossierSources, add }) {
  if (!dossier) {
    add('PR-06', 'phrases', 'Record dossier belum ada');
    return;
  }
  const phrases = Array.isArray(dossier.phrases) ? dossier.phrases : [];
  if (phrases.length < 6) add('PR-06', 'phrases', `phrases berisi ${phrases.length} item; minimal 6`);
  const seenIds = new Set();
  const categoryCount = new Map();
  phrases.forEach((phrase, index) => {
    const path = `phrases[${index}]`;
    if (!isObject(phrase)) {
      add('PR-06', path, 'frasa harus objek');
      return;
    }
    if (!hasText(phrase.id)) add('PR-06', `${path}.id`, 'id wajib diisi');
    else if (seenIds.has(phrase.id)) add('PR-06', `${path}.id`, `id "${phrase.id}" duplikat`);
    else seenIds.add(phrase.id);
    for (const field of ['script', 'reading', 'meaning', 'useWhen', 'lang', 'readingLang']) {
      if (!hasText(phrase[field])) add('PR-06', `${path}.${field}`, `${field} wajib terisi`);
    }
    if (hasText(phrase.meaning) && wordCount(phrase.meaning) > 8) {
      add('PR-06', `${path}.meaning`, `meaning ${wordCount(phrase.meaning)} kata; maksimal 8`);
    }
    if (!PHRASE_REGISTERS.includes(phrase.register)) {
      add('PR-06', `${path}.register`, `register "${phrase.register}" tidak ada di enum`);
    }
    if (!PHRASE_CATEGORIES.includes(phrase.category)) {
      add('PR-06', `${path}.category`, `category "${phrase.category}" tidak ada di enum`);
    } else {
      categoryCount.set(phrase.category, (categoryCount.get(phrase.category) ?? 0) + 1);
    }
    checkSourceRef(add, 'PR-06', dossierSources, phrase.sourceId, `${path}.sourceId`, 'Frasa');
    checkQuote(add, 'PR-06', phrase.sourceQuote, `${path}.sourceQuote`, 'Frasa');
  });
  if (phrases.length) checkPhraseCategories(categoryCount, add);
}

function checkPhraseSync({ profile, dossier, add }) {
  const section = Array.isArray(profile?.sections)
    ? profile.sections.find(item => isObject(item) && item.id === 'frasa')
    : null;
  const phrase = isObject(section?.phrase) ? section.phrase : null;
  if (!phrase) {
    add('PR-07', 'sections[frasa].phrase', 'Frasa bab frasa belum ada');
    return;
  }
  const first = Array.isArray(dossier?.phrases) ? dossier.phrases[0] : null;
  if (!isObject(first)) {
    add('PR-07', 'phrases[0]', 'phrases[0] belum ada');
    return;
  }
  for (const field of ['script', 'reading', 'meaning', 'lang']) {
    if (first[field] !== phrase[field]) {
      add('PR-07', `phrases[0].${field}`, `phrases[0].${field} harus sama dengan sections[frasa].phrase.${field}`);
    }
  }
}

function checkEtiquette({ dossier, dossierSources, add }) {
  if (!dossier) {
    add('PR-08', 'etiquette', 'Record dossier belum ada');
    return;
  }
  const items = Array.isArray(dossier.etiquette) ? dossier.etiquette : [];
  if (items.length < 5) add('PR-08', 'etiquette', `etiquette berisi ${items.length} item; minimal 5`);
  const categories = new Set();
  items.forEach((item, index) => {
    const path = `etiquette[${index}]`;
    if (!isObject(item)) {
      add('PR-08', path, 'item etika harus objek');
      return;
    }
    for (const field of ['situation', 'do', 'dont']) {
      if (!hasText(item[field])) add('PR-08', `${path}.${field}`, `${field} wajib terisi`);
    }
    if (!ETIQUETTE_CATEGORIES.includes(item.category)) {
      add('PR-08', `${path}.category`, `category "${item.category}" tidak ada di enum`);
    } else {
      categories.add(item.category);
    }
    checkSourceRef(add, 'PR-08', dossierSources, item.sourceId, `${path}.sourceId`, 'Etika');
    checkQuote(add, 'PR-08', item.sourceQuote, `${path}.sourceQuote`, 'Etika');
  });
  if (items.length && categories.size < 3) {
    add('PR-08', 'etiquette', `Kategori berbeda ${categories.size}; minimal 3`);
  }
}

function checkPhoto({ photo, path, countryId, pattern, cover }) {
  if (!isObject(photo)) return ['foto harus objek'];
  const issues = [];
  const fail = (field, message) => issues.push({ path: `${path}.${field}`, message });
  const legacyLead = countryId === 'JPN' && photo.src === LEGACY_LEAD_PHOTO;
  if (!hasText(photo.src) || !(pattern.test(photo.src) || legacyLead)) {
    fail('src', 'src wajib .webp di /landing/profile/photos/<ID>/');
  }
  if (!Number.isSafeInteger(photo.width) || photo.width < 960) fail('width', 'width wajib bilangan bulat >= 960');
  if (!Number.isSafeInteger(photo.height) || photo.height <= 0) fail('height', 'height wajib bilangan bulat > 0');
  const alt = typeof photo.alt === 'string' ? photo.alt.trim() : '';
  if (alt.length < 8 || alt.length > 125) fail('alt', `alt ${alt.length} karakter; wajib 8-125`);
  const caption = typeof photo.caption === 'string' ? photo.caption.trim() : '';
  if (!caption.length || caption.length > 90) fail('caption', 'caption wajib 1-90 karakter');
  if (!hasText(photo.author)) fail('author', 'author wajib diisi');
  if (!isHttpsUrl(photo.sourceUrl)) fail('sourceUrl', 'sourceUrl wajib https valid');
  if (!isAllowedLicense(photo.license)) fail('license', `lisensi "${photo.license}" tidak ada di allowlist`);
  if (!isHttpsUrl(photo.licenseUrl)) fail('licenseUrl', 'licenseUrl wajib https valid');
  if (!PHOTO_ROLES.includes(photo.role)) fail('role', `role "${photo.role}" tidak ada di enum`);
  if (hasText(photo.chapter)) {
    if (!CHAPTER_IDS.includes(photo.chapter)) fail('chapter', `chapter "${photo.chapter}" tidak ada di enum`);
    else cover.add(photo.chapter);
  }
  return issues;
}

function checkPhotos({ countryId, profile, add }) {
  if (!profile) {
    add('PR-09', 'photos', 'Record profil belum ada');
    return;
  }
  const photos = Array.isArray(profile.photos) ? profile.photos : [];
  if (photos.length < 4) add('PR-09', 'photos', `photos berisi ${photos.length} item; minimal 4`);
  const pattern = new RegExp(`^/landing/profile/photos/${countryId}/[a-z0-9]+(?:-[a-z0-9]+)*\\.webp$`);
  const cover = new Set();
  let leads = 0;
  let chapterRole = 0;
  photos.forEach((photo, index) => {
    const path = `photos[${index}]`;
    if (isObject(photo) && photo.role === 'lead') leads++;
    if (isObject(photo) && photo.role === 'chapter') chapterRole++;
    for (const issue of checkPhoto({ photo, path, countryId, pattern, cover })) {
      add('PR-09', issue.path, issue.message);
    }
  });
  if (leads !== 1) add('PR-09', 'photos', `Foto lead berjumlah ${leads}; wajib tepat 1`);
  if (chapterRole < 2) add('PR-09', 'photos', `Foto role chapter berjumlah ${chapterRole}; minimal 2`);
  for (const chapter of CHAPTER_IDS) {
    if (!cover.has(chapter)) add('PR-09', 'photos', `Bab "${chapter}" belum punya foto ber-chapter`);
  }
}

function checkNeighbors({ countryId, profile, profileSources, add }) {
  if (!profile) {
    add('PR-10', 'neighbors', 'Record profil belum ada');
    return;
  }
  const neighbors = Array.isArray(profile.neighbors) ? profile.neighbors : [];
  if (neighbors.length < 3) add('PR-10', 'neighbors', `neighbors berisi ${neighbors.length}; minimal 3`);
  const topSource = isObject(profile.neighborsSource) ? profile.neighborsSource.sourceId : null;
  const topValid = hasText(topSource) && profileSources.has(topSource);
  if (hasText(topSource) && !topValid) {
    add('PR-10', 'neighborsSource.sourceId', `sourceId "${topSource}" tidak ada di sources[]`);
  }
  const seen = new Set();
  neighbors.forEach((neighbor, index) => {
    const path = `neighbors[${index}]`;
    const id = isObject(neighbor) ? neighbor.id : neighbor;
    if (!hasText(id) || !CATALOG_IDS.includes(id)) {
      add('PR-10', `${path}.id`, `id "${id}" tidak ada di katalog`);
    } else if (id === countryId) {
      add('PR-10', `${path}.id`, 'neighbors tidak boleh diri sendiri');
    } else if (seen.has(id)) {
      add('PR-10', `${path}.id`, `neighbor "${id}" duplikat`);
    } else {
      seen.add(id);
    }
    const own = isObject(neighbor) ? neighbor.sourceId : null;
    if (hasText(own) && !profileSources.has(own)) {
      add('PR-10', `${path}.sourceId`, `sourceId "${own}" tidak ada di sources[]`);
    }
    if (!topValid && !(hasText(own) && profileSources.has(own))) {
      add('PR-10', `${path}.sourceId`, 'tetangga wajib bersumber (sourceId atau neighborsSource.sourceId)');
    }
  });
}

function checkListenItem({ item, path, dossierSources, add }) {
  if (!isObject(item)) {
    add('PR-11', path, 'item listen harus objek');
    return;
  }
  for (const field of ['id', 'script', 'reading', 'meaning', 'lang', 'prompt', 'feedback']) {
    if (!hasText(item[field])) add('PR-11', `${path}.${field}`, `${field} wajib terisi`);
  }
  const options = Array.isArray(item.options) ? item.options : [];
  if (options.length < 2 || options.length > 4) {
    add('PR-11', `${path}.options`, `options ${options.length}; wajib 2-4`);
  }
  const ids = new Set();
  options.forEach((option, optionIndex) => {
    const optionPath = `${path}.options[${optionIndex}]`;
    if (!isObject(option) || !hasText(option.id) || !hasText(option.text)) {
      add('PR-11', optionPath, 'opsi wajib {id, text}');
      return;
    }
    if (ids.has(option.id)) add('PR-11', `${optionPath}.id`, 'id opsi duplikat');
    ids.add(option.id);
  });
  const matches = options.filter(option => isObject(option) && option.id === item.correctId).length;
  if (!hasText(item.correctId) || matches !== 1) {
    add('PR-11', `${path}.correctId`, 'correctId harus menunjuk tepat 1 opsi');
  }
  checkSourceRef(add, 'PR-11', dossierSources, item.sourceId, `${path}.sourceId`, 'Item listen');
}

function checkListen({ dossier, dossierSources, add }) {
  if (!dossier) {
    add('PR-11', 'exercises.listen', 'Record dossier belum ada');
    return;
  }
  const items = Array.isArray(dossier.exercises?.listen) ? dossier.exercises.listen : [];
  if (items.length < 6) add('PR-11', 'exercises.listen', `listen berisi ${items.length} item; minimal 6`);
  items.forEach((item, index) => {
    checkListenItem({ item, path: `exercises.listen[${index}]`, dossierSources, add });
  });
}

function sameMultiset(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
  if (!left.every(value => typeof value === 'string') || !right.every(value => typeof value === 'string')) {
    return false;
  }
  const sortedLeft = [...left].sort();
  const sortedRight = [...right].sort();
  return sortedLeft.every((value, index) => value === sortedRight[index]);
}

function checkBuild({ dossier, add }) {
  if (!dossier) {
    add('PR-12', 'exercises.build', 'Record dossier belum ada');
    return;
  }
  const items = Array.isArray(dossier.exercises?.build) ? dossier.exercises.build : [];
  if (items.length < 3) add('PR-12', 'exercises.build', `build berisi ${items.length} item; minimal 3`);
  items.forEach((item, index) => {
    const path = `exercises.build[${index}]`;
    if (!isObject(item)) {
      add('PR-12', path, 'item build harus objek');
      return;
    }
    for (const field of ['id', 'meaning', 'speakText', 'speakLang']) {
      if (!hasText(item[field])) add('PR-12', `${path}.${field}`, `${field} wajib terisi`);
    }
    const tiles = Array.isArray(item.tiles) ? item.tiles : [];
    if (tiles.length < 3) add('PR-12', `${path}.tiles`, `tiles ${tiles.length}; minimal 3`);
    const tileIds = new Set();
    tiles.forEach((tile, tileIndex) => {
      const tilePath = `${path}.tiles[${tileIndex}]`;
      if (!isObject(tile) || !hasText(tile.id) || !hasText(tile.text) || !hasText(tile.gloss)) {
        add('PR-12', tilePath, 'ubin wajib {id, text, gloss}');
        return;
      }
      if (tileIds.has(tile.id)) add('PR-12', `${tilePath}.id`, 'id ubin duplikat');
      tileIds.add(tile.id);
    });
    const answer = Array.isArray(item.answerOrder) ? item.answerOrder : [];
    if (answer.length < 3) add('PR-12', `${path}.answerOrder`, `answerOrder ${answer.length}; minimal 3`);
    if (!sameMultiset(answer, tiles.map(tile => (isObject(tile) ? tile.text : null)))) {
      add('PR-12', `${path}.answerOrder`, 'answerOrder wajib permutasi tiles[].text');
    }
  });
}

function checkDialogue({ dossier, add }) {
  if (!dossier) {
    add('PR-13', 'exercises.dialogue', 'Record dossier belum ada');
    return;
  }
  const scenarios = Array.isArray(dossier.exercises?.dialogue) ? dossier.exercises.dialogue : [];
  if (scenarios.length < 2) {
    add('PR-13', 'exercises.dialogue', `dialogue berisi ${scenarios.length} skenario; minimal 2`);
  }
  scenarios.forEach((scenario, index) => {
    const path = `exercises.dialogue[${index}]`;
    if (!isObject(scenario)) {
      add('PR-13', path, 'skenario harus objek');
      return;
    }
    for (const field of ['id', 'setting', 'npcName', 'lead']) {
      if (!hasText(scenario[field])) add('PR-13', `${path}.${field}`, `${field} wajib terisi`);
    }
    const turns = Array.isArray(scenario.turns) ? scenario.turns : [];
    if (turns.length < 3) add('PR-13', `${path}.turns`, `turns ${turns.length}; minimal 3 giliran`);
    turns.forEach((turn, turnIndex) => {
      const turnPath = `${path}.turns[${turnIndex}]`;
      if (!isObject(turn)) {
        add('PR-13', turnPath, 'giliran harus objek');
        return;
      }
      for (const field of ['npcLine', 'hint']) {
        if (!hasText(turn[field])) add('PR-13', `${turnPath}.${field}`, `${field} wajib terisi`);
      }
      const choices = Array.isArray(turn.choices) ? turn.choices : [];
      if (choices.length < 2) add('PR-13', `${turnPath}.choices`, `choices ${choices.length}; minimal 2`);
      let correct = 0;
      choices.forEach((choice, choiceIndex) => {
        const choicePath = `${turnPath}.choices[${choiceIndex}]`;
        if (!isObject(choice) || !hasText(choice.label) || !hasText(choice.npcReply)) {
          add('PR-13', choicePath, 'pilihan wajib {label, npcReply}');
        }
        if (isObject(choice) && choice.correct === true) correct++;
      });
      if (correct !== 1) add('PR-13', `${turnPath}.choices`, `pilihan benar ${correct}; wajib tepat 1`);
    });
  });
}

function checkRoute({ dossier, add }) {
  if (!dossier) {
    add('PR-14', 'exercises.route', 'Record dossier belum ada');
    return;
  }
  const route = isObject(dossier.exercises?.route) ? dossier.exercises.route : null;
  if (!route) {
    add('PR-14', 'exercises.route', 'route belum ada');
    return;
  }
  const checkpoints = Array.isArray(route.checkpoints) ? route.checkpoints : [];
  if (checkpoints.length < 3) {
    add('PR-14', 'exercises.route.checkpoints', `checkpoints ${checkpoints.length}; minimal 3`);
  }
  checkpoints.forEach((checkpoint, index) => {
    if (!hasText(checkpoint)) add('PR-14', `exercises.route.checkpoints[${index}]`, 'checkpoint wajib teks');
  });
  const steps = Array.isArray(route.steps) ? route.steps : [];
  if (steps.length < 4) {
    add('PR-14', 'exercises.route.steps', `steps ${steps.length}; minimal 4 langkah`);
  }
  steps.forEach((step, index) => {
    const path = `exercises.route.steps[${index}]`;
    if (!isObject(step)) {
      add('PR-14', path, 'langkah harus objek');
      return;
    }
    if (!hasText(step.prompt)) add('PR-14', `${path}.prompt`, 'prompt wajib terisi');
    const choices = Array.isArray(step.choices) ? step.choices : [];
    if (choices.length < 2) add('PR-14', `${path}.choices`, `choices ${choices.length}; minimal 2`);
    let correct = 0;
    choices.forEach((choice, choiceIndex) => {
      const choicePath = `${path}.choices[${choiceIndex}]`;
      if (!isObject(choice) || !hasText(choice.label) || !hasText(choice.reply)) {
        add('PR-14', choicePath, 'pilihan wajib {label, reply}');
      }
      if (isObject(choice) && choice.correct === true) correct++;
    });
    if (correct !== 1) add('PR-14', `${path}.choices`, `pilihan benar ${correct}; wajib tepat 1`);
  });
}

function checkStamp({ dossier, add }) {
  if (!dossier) {
    add('PR-15', 'exercises.stamp', 'Record dossier belum ada');
    return;
  }
  const stamp = isObject(dossier.exercises?.stamp) ? dossier.exercises.stamp : null;
  if (!stamp) {
    add('PR-15', 'exercises.stamp', 'stamp belum ada');
    return;
  }
  for (const field of ['script', 'title', 'city', 'badge']) {
    if (!hasText(stamp[field])) add('PR-15', `exercises.stamp.${field}`, `${field} wajib terisi`);
  }
}

function checkGlossary({ dossier, dossierSources, add }) {
  if (!dossier) {
    add('PR-16', 'glossary', 'Record dossier belum ada');
    return;
  }
  const items = Array.isArray(dossier.glossary) ? dossier.glossary : [];
  if (items.length < 10) add('PR-16', 'glossary', `glossary berisi ${items.length} item; minimal 10`);
  items.forEach((item, index) => {
    const path = `glossary[${index}]`;
    if (!isObject(item)) {
      add('PR-16', path, 'item glosarium harus objek');
      return;
    }
    for (const field of ['term', 'script', 'reading', 'meaning']) {
      if (!hasText(item[field])) add('PR-16', `${path}.${field}`, `${field} wajib terisi`);
    }
    const words = hasText(item.meaning) ? wordCount(item.meaning) : 0;
    if (words < 2 || words > 12) add('PR-16', `${path}.meaning`, `meaning ${words} kata; wajib 2-12`);
    if (!CHAPTER_IDS.includes(item.chapter)) {
      add('PR-16', `${path}.chapter`, `chapter "${item.chapter}" tidak ada di enum`);
    }
    checkSourceRef(add, 'PR-16', dossierSources, item.sourceId, `${path}.sourceId`, 'Glosarium');
  });
}

function checkReview({ dossier, add }) {
  if (!dossier) {
    add('PR-17', 'review.items', 'Record dossier belum ada');
    return;
  }
  const items = Array.isArray(dossier.review?.items) ? dossier.review.items : [];
  if (items.length < 20) add('PR-17', 'review.items', `review.items berisi ${items.length} item; minimal 20`);
  const validRefs = new Set(CHAPTER_IDS);
  for (const phrase of Array.isArray(dossier.phrases) ? dossier.phrases : []) {
    if (isObject(phrase) && hasText(phrase.id)) validRefs.add(phrase.id);
  }
  for (const entry of Array.isArray(dossier.glossary) ? dossier.glossary : []) {
    if (isObject(entry) && hasText(entry.term)) validRefs.add(entry.term);
  }
  const seenIds = new Set();
  const coverage = new Map(CHAPTER_IDS.map(id => [id, { recall: 0, production: 0 }]));
  items.forEach((item, index) => {
    const path = `review.items[${index}]`;
    if (!isObject(item)) {
      add('PR-17', path, 'item ulasan harus objek');
      return;
    }
    if (!hasText(item.itemId)) add('PR-17', `${path}.itemId`, 'itemId wajib terisi');
    else if (seenIds.has(item.itemId)) add('PR-17', `${path}.itemId`, `itemId "${item.itemId}" duplikat`);
    else seenIds.add(item.itemId);
    if (!REVIEW_SKILLS.includes(item.skill)) {
      add('PR-17', `${path}.skill`, `skill "${item.skill}" tidak ada di enum`);
    }
    if (!Number.isInteger(item.difficulty) || item.difficulty < 1 || item.difficulty > 3) {
      add('PR-17', `${path}.difficulty`, 'difficulty wajib bilangan bulat 1-3');
    }
    if (!CHAPTER_IDS.includes(item.chapter)) {
      add('PR-17', `${path}.chapter`, `chapter "${item.chapter}" tidak ada di enum`);
    }
    if (!hasText(item.refId) || !validRefs.has(item.refId)) {
      add('PR-17', `${path}.refId`, `refId "${item.refId}" tidak merujuk frasa/glosarium/bab`);
    }
    const bucket = coverage.get(item.chapter);
    if (bucket && (item.skill === 'recall' || item.skill === 'production')) bucket[item.skill]++;
  });
  for (const chapter of CHAPTER_IDS) {
    const bucket = coverage.get(chapter);
    if (bucket.recall < 1) add('PR-17', 'review.items', `Bab "${chapter}" belum punya item recall`);
    if (bucket.production < 1) add('PR-17', 'review.items', `Bab "${chapter}" belum punya item production`);
  }
}

function collectSourceQuotes(value, path, out) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectSourceQuotes(item, `${path}[${index}]`, out));
    return;
  }
  if (!isObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    if (key === 'sourceQuote') out.push({ path: childPath, value: child });
    else collectSourceQuotes(child, childPath, out);
  }
}

function urlHost(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === 'https:' ? url.hostname : null;
}

function checkSources({ profile, dossier, add }) {
  const inventory = [
    ...(Array.isArray(profile?.sources) ? profile.sources : []).map((entry, index) => ({
      entry, path: `sources[${index}]`, scope: 'profile',
    })),
    ...(Array.isArray(dossier?.sources) ? dossier.sources : []).map((entry, index) => ({
      entry, path: `dossier.sources[${index}]`, scope: 'dossier',
    })),
  ];
  if (inventory.length < 6) {
    add('PR-18', 'sources', `Total sources ${inventory.length} entri; minimal 6`);
  }
  const hosts = new Set();
  const seen = { profile: new Set(), dossier: new Set() };
  let institutional = 0;
  inventory.forEach(({ entry, path, scope }) => {
    if (!isObject(entry)) {
      add('PR-18', path, 'sumber harus objek');
      return;
    }
    if (!hasText(entry.id)) add('PR-18', `${path}.id`, 'id wajib terisi');
    else if (seen[scope].has(entry.id)) add('PR-18', `${path}.id`, `id "${entry.id}" duplikat`);
    else seen[scope].add(entry.id);
    if (!hasText(entry.name)) add('PR-18', `${path}.name`, 'name wajib terisi');
    if (!SOURCE_KINDS.includes(entry.kind)) {
      add('PR-18', `${path}.kind`, `kind "${entry.kind}" tidak ada di enum`);
    }
    if (entry.kind === 'institutional') institutional++;
    if (!isIsoDate(entry.accessedAt)) add('PR-18', `${path}.accessedAt`, 'accessedAt wajib tanggal ISO YYYY-MM-DD');
    const host = urlHost(entry.url);
    if (host) hosts.add(host);
  });
  if (inventory.length && hosts.size < 3) {
    add('PR-18', 'sources', `Host berbeda ${hosts.size}; minimal 3`);
  }
  if (inventory.length && institutional < 1) {
    add('PR-18', 'sources', 'Minimal 1 sumber kind institutional (T1)');
  }
  const quotes = [];
  collectSourceQuotes(profile, '', quotes);
  collectSourceQuotes(dossier, '', quotes);
  if (!quotes.length) add('PR-18', 'sourceQuote', 'Belum ada sourceQuote pada klaim');
  quotes.forEach(({ path, value }) => {
    if (!hasText(value)) add('PR-18', path, 'sourceQuote wajib non-kosong');
    else if (value.length > 200) add('PR-18', path, `sourceQuote ${value.length} karakter; maksimal 200`);
  });
}

function collectUrlFields(value, path, out) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectUrlFields(item, `${path}[${index}]`, out));
    return out;
  }
  if (!isObject(value)) return out;
  for (const [key, child] of Object.entries(value)) {
    const childPath = path ? `${path}.${key}` : key;
    if (key === 'sourceUrl' || key === 'licenseUrl' || key === 'url') {
      out.push({ path: childPath, value: child });
    } else {
      collectUrlFields(child, childPath, out);
    }
  }
  return out;
}

function checkUrls({ profile, dossier, add }) {
  const fields = [
    ...collectUrlFields(profile, '', []),
    ...collectUrlFields(dossier, 'dossier', []),
  ];
  for (const { path, value } of fields) {
    if (!isHttpsUrl(value)) add('PR-19', path, `URL "${value}" wajib https dan URL.canParse`);
  }
}

export function evaluateCountry(countryId, profileInput, dossierInput) {
  const failed = [];
  const add = (ruleId, path, message) => failed.push({ ruleId, path, message });
  const profileRead = parseRecord(profileInput);
  const dossierRead = parseRecord(dossierInput);
  if (profileRead.state === 'invalid') add('PR-01', 'profile', `JSON profil rusak: ${profileRead.error}`);
  if (dossierRead.state === 'invalid') add('PR-01', 'dossier', `JSON dossier rusak: ${dossierRead.error}`);
  const profile = profileRead.state === 'ok' ? profileRead.value : null;
  const dossier = dossierRead.state === 'ok' ? dossierRead.value : null;
  if (profileRead.state === 'missing') add('PR-01', 'profile', `Record profil ${countryId} belum ada`);
  if (dossierRead.state === 'missing') add('PR-01', 'dossier', `Record dossier ${countryId} belum ada`);
  if (!CATALOG_IDS.includes(countryId)) add('PR-01', 'countryId', `id "${countryId}" tidak ada di katalog`);
  if (profile && profile.id !== countryId) {
    add('PR-01', 'id', `id profil "${profile.id}" tidak sama dengan "${countryId}"`);
  }
  if (dossier && dossier.id !== countryId) {
    add('PR-01', 'dossier.id', `id dossier "${dossier.id}" tidak sama dengan "${countryId}"`);
  }

  const ctx = {
    countryId,
    profile,
    dossier,
    profileSources: sourceMap(profile),
    dossierSources: sourceMap(dossier),
    add,
  };
  checkIdentity(ctx);
  checkSummary(ctx);
  checkFacts(ctx);
  checkSections(ctx);
  checkPhrases(ctx);
  checkPhraseSync(ctx);
  checkEtiquette(ctx);
  checkPhotos(ctx);
  checkNeighbors(ctx);
  checkListen(ctx);
  checkBuild(ctx);
  checkDialogue(ctx);
  checkRoute(ctx);
  checkStamp(ctx);
  checkGlossary(ctx);
  checkReview(ctx);
  checkSources(ctx);
  checkUrls(ctx);

  const blocks = {};
  for (const block of BLOCKS) {
    blocks[block.id] = block.rules.every(ruleId => !failed.some(item => item.ruleId === ruleId));
  }
  const emptyRecord = !profile || !hasText(profile.id) || !hasText(profile.summary);
  const status = emptyRecord ? 'KOSONG' : failed.length === 0 ? 'LENGKAP' : 'PARSIAL';
  return { countryId, status, failed, blocks };
}

export const evaluateP0 = evaluateCountry;

export function summarize(results) {
  const list = Array.isArray(results) ? results : [];
  const total = list.length;
  const perBlock = {};
  for (const block of BLOCKS) {
    const passed = list.filter(result => result?.blocks?.[block.id] === true).length;
    perBlock[block.id] = {
      label: block.label,
      passed,
      total,
      score: total ? passed / total : 0,
    };
  }
  const scores = Object.values(perBlock).map(entry => entry.score);
  const parityScore = scores.length ? Math.min(...scores) : 0;
  const perCountry = list.map(result => ({
    countryId: result.countryId,
    status: result.status,
    failed: result.failed,
  }));
  return { total, parityScore, perBlock, perCountry };
}
