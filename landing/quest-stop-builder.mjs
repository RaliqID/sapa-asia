import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { formatCoordinates } from './quest-tactile.mjs';
import {
  BESPOKE_BOSS, BESPOKE_ETIQUETTE, BOSS_STOP_IDX, COUNTRY_STOP_PHOTOS, CULTURE_TITLE_DECOYS,
  CURRENCY_DECOYS, QUEST_SVG, REALISTIC_TABOOS, REGION_FILTERS, TOTAL_STOPS, XP_COUNTRY_BONUS,
  XP_PER_STOP, escapeHtml, isBossUnlocked, pickDistinctDecoys, shuffle, splitGreetingTiles, trimSentence,
} from './quest-data.mjs';

export function getStopPhotos(countryId, { cardDataCache, basicsDataCache }) {
  if (COUNTRY_STOP_PHOTOS[countryId]) {
    const jp = COUNTRY_STOP_PHOTOS[countryId];
    return [
      jp[0], jp[1], jp[2], jp[3],
      '/landing/profile/photos/JPN/senso-ji.webp',
      '/landing/profile/photos/JPN/sumida.webp',
      jp[1], jp[3], jp[0], jp[4],
    ];
  }
  const hero = getCountryPhoto(countryId);
  const cached = cardDataCache.get(countryId)?.photos || [];
  const basics = basicsDataCache.get(countryId);
  const placePhoto = basics?.subjects?.find(s => s.id === 'tempat')?.photo?.src;
  const culturePhoto = basics?.subjects?.find(s => s.id === 'budaya')?.photo?.src;
  if (!cached.length && !placePhoto && !culturePhoto) {
    return Array.from({ length: TOTAL_STOPS }, () => hero);
  }
  return [
    hero, cached[0]?.src || hero, cached[1]?.src || culturePhoto || hero,
    placePhoto || cached[2]?.src || cached[0]?.src || hero,
    cached[2]?.src || cached[1]?.src || hero, culturePhoto || cached[1]?.src || cached[0]?.src || hero,
    cached[0]?.src || placePhoto || hero, cached[3]?.src || cached[0]?.src || hero,
    cached[3]?.src || hero, cached[3]?.src || cached[2]?.src || hero,
  ];
}

export function buildCountryStops(country, caches) {
  const fact = ASIA_FACTS[country.id];
  const photos = getStopPhotos(country.id, caches);
  const subjects = caches.basicsDataCache.get(country.id)?.subjects || [];
  const placeSub = subjects.find(s => s.id === 'tempat');
  const cultureSub = subjects.find(s => s.id === 'budaya');
  const currencyFact = (subjects.find(s => s.id === 'geografi')?.facts || []).find(f => /mata uang/i.test(f.label));
  return [
    { idx: 0, id: 'map', num: '01', title: 'Mendarat di Peta', sub: `Temukan ${country.name}`, icon: QUEST_SVG.pin, photo: photos[0], xp: XP_PER_STOP },
    { idx: 1, id: 'greeting', num: '02', title: 'Studio Sapaan', sub: fact?.reading || 'Dengar & susun', icon: QUEST_SVG.wave, photo: photos[1], xp: XP_PER_STOP },
    { idx: 2, id: 'etiquette', num: '03', title: 'Praktik Etika', sub: 'Tata krama lokal', icon: QUEST_SVG.hand, photo: photos[2], xp: XP_PER_STOP },
    { idx: 3, id: 'landmark', num: '04', title: 'Destinasi Ikonik', sub: placeSub?.location?.name || fact?.capital || country.name, icon: QUEST_SVG.compass, photo: photos[3], xp: XP_PER_STOP },
    { idx: 4, id: 'gallery', num: '05', title: 'Galeri Fotografi', sub: `Jejak visual ${country.name}`, icon: QUEST_SVG.search, photo: photos[4], xp: XP_PER_STOP },
    { idx: 5, id: 'culture', num: '06', title: 'Warisan Budaya', sub: cultureSub?.title || 'Tradisi lokal', icon: QUEST_SVG.book, photo: photos[5], xp: XP_PER_STOP },
    { idx: 6, id: 'phrase-lab', num: '07', title: 'Bahasa & Percakapan', sub: `Aksara ${fact?.language || country.name}`, icon: QUEST_SVG.wave, photo: photos[6], xp: XP_PER_STOP },
    { idx: 7, id: 'economy', num: '08', title: 'Ekonomi & Mata Uang', sub: currencyFact?.value || fact?.capital || 'Transaksi lokal', icon: QUEST_SVG.star, photo: photos[7], xp: XP_PER_STOP },
    { idx: 8, id: 'region', num: '09', title: 'Wawasan Wilayah', sub: `Kompas ${country.region}`, icon: QUEST_SVG.globe, photo: photos[8], xp: XP_PER_STOP },
    { idx: 9, id: 'boss', num: '10', title: 'Ujian Cap Paspor', sub: `Tuntaskan ${BOSS_STOP_IDX} pos dulu`, icon: QUEST_SVG.stamp, photo: photos[9], xp: XP_COUNTRY_BONUS },
  ];
}

function makeGeoPlay(stopIdx, beats) {
  return { stopIdx, kind: 'geography', beats, beatIdx: 0, picked: null, beatPassed: false, feedback: '', solved: false };
}

function buildGreetingPlay({ fact, others, phraseSub }) {
  const decoys = pickDistinctDecoys(fact.meaning, others.map(c => ASIA_FACTS[c.id]), 2);
  const options = shuffle([{ label: fact.meaning, correct: true }, ...decoys.map(d => ({ label: d, correct: false }))]);
  const targetTiles = splitGreetingTiles(fact.reading);
  const decoyTile = ['ka', 'na', 'sa', 'lo', 'ra', 'mi', 'to'].find(t => !targetTiles.some(p => p.toLowerCase() === t)) || 'za';
  const tileDeck = shuffle([...targetTiles.map((text, idx) => ({ id: `t-${idx}`, text })), { id: 'decoy', text: decoyTile }]);
  const extraPhrase = phraseSub?.phrase?.reading && phraseSub?.phrase?.meaning
    && phraseSub.phrase.reading.toLowerCase() !== fact.reading.toLowerCase()
    ? {
        script: phraseSub.phrase.script || phraseSub.phrase.reading,
        reading: phraseSub.phrase.reading,
        meaning: phraseSub.phrase.meaning,
        lang: phraseSub.phrase.lang || fact.lang || 'en-US',
        context: trimSentence(phraseSub.body || '', 130),
        options: shuffle([
          { label: phraseSub.phrase.meaning, correct: true },
          ...pickDistinctDecoys(phraseSub.phrase.meaning, others.map(c => ASIA_FACTS[c.id]), 2).map(d => ({ label: d, correct: false })),
        ]),
      }
    : null;
  return {
    stopIdx: 1, kind: 'greeting', phase: 'listen', options, picked: null, listenSolved: false,
    targetTiles, tileDeck, slots: targetTiles.map(() => null), assembleSolved: false, assembleWrong: false,
    assembleAttempts: 0, extraPhrase, phrase2Picked: null, solved: false, speaking: false, voiceFallbackNote: '',
  };
}

function buildEtiquettePlay({ country, fact, cultureSub, photos }) {
  const bespoke = BESPOKE_ETIQUETTE[country.id];
  if (bespoke) {
    return { stopIdx: 2, kind: bespoke.kind, scene: bespoke, stepIdx: 0, stepPassed: false, picked: null, shakes: 0, feedback: '', solved: false };
  }
  const taboo = REALISTIC_TABOOS[country.id.charCodeAt(0) % REALISTIC_TABOOS.length];
  const taboo2 = REALISTIC_TABOOS[(country.id.charCodeAt(0) + 3) % REALISTIC_TABOOS.length];
  const cards = [
    { kicker: 'ETIKA SETEMPAT', statement: trimSentence(fact.etiquette, 130), shouldDo: true, explain: `Benar! Di ${country.name}, sikap ini menunjukkan rasa hormat kepada tuan rumah.` },
    { kicker: 'SITUASI TAMU', statement: taboo, shouldDo: false, explain: `Tepat untuk dihindari! Di ${country.name}, lebih santun mengikuti adat lokal.` },
    cultureSub?.title && cultureSub?.body
      ? { kicker: 'WARISAN BUDAYA', statement: `Menghargai tradisi "${cultureSub.title}" saat berkunjung ke ${country.name}.`, shouldDo: true, explain: trimSentence(cultureSub.body, 128) }
      : { kicker: 'ETIKA PERJALANAN', statement: taboo2, shouldDo: false, explain: `Bagus! Selalu hormati aturan setempat saat berkunjung ke ${country.name}.` },
  ];
  return {
    stopIdx: 2, kind: 'etiquette-judge', host: `Tuan Rumah · ${fact.capital}`,
    photo: cultureSub?.photo?.src || photos[2], cards: shuffle(cards),
    cardIdx: 0, verdict: null, cardPassed: false, feedback: '', solved: false,
  };
}

function buildLandmarkPlay({ country, fact, others, placeSub, galleryPhotos, photos }) {
  const beats = [];
  if (galleryPhotos.length >= 3) {
    const picked = galleryPhotos[0];
    beats.push({
      kicker: 'KENALI LANDMARK', photo: picked.src,
      title: `Lokasi ikonik ${country.name} manakah yang tampak pada foto ini?`,
      options: shuffle([{ label: picked.caption, correct: true }, ...galleryPhotos.slice(1, 3).map(p => ({ label: p.caption, correct: false }))]),
      factLine: `${picked.caption}: ${trimSentence(picked.alt || fact.summary, 118)}`,
    });
  }
  if (placeSub?.title) {
    const placeDecoys = shuffle([
      'Pelabuhan dagang kuno di pesisir utara', 'Menara jam bergaya klasik di alun-alun kota',
      'Taman botani kaca di tengah lembah sungai', 'Jembatan gantung batu di jalur pegunungan',
    ].filter(t => t.toLowerCase() !== placeSub.title.toLowerCase())).slice(0, 2);
    beats.push({
      kicker: 'SOROTAN DESTINASI', photo: placeSub.photo?.src || photos[3],
      title: `Di ${placeSub.location?.name || fact.capital}, destinasi atau rute khas apakah yang disorot di ${country.name}?`,
      options: shuffle([{ label: placeSub.title, correct: true }, ...placeDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: trimSentence(placeSub.body || `${placeSub.title} menjadi destinasi penting di ${country.name}.`, 132),
    });
  }
  if (galleryPhotos.length >= 4) {
    const second = galleryPhotos[2];
    beats.push({
      kicker: 'GALERI TEMPAT', photo: second.src,
      title: `Manakah keterangan yang tepat untuk foto lokasi di ${country.name} ini?`,
      options: shuffle([{ label: second.caption, correct: true }, ...[galleryPhotos[0], galleryPhotos[3]].map(p => ({ label: p.caption, correct: false }))]),
      factLine: trimSentence(second.alt || second.caption, 124),
    });
  } else {
    const cap1 = ASIA_FACTS[others[0]?.id]?.capital || 'Manila';
    const cap2 = ASIA_FACTS[others[1]?.id]?.capital || 'Astana';
    beats.push({
      kicker: 'KOTA UTAMA', photo: photos[3], title: `Di kota manakah pusat pemerintahan ${country.name} berada?`,
      options: shuffle([
        { label: fact.capital, correct: true },
        { label: cap1 !== fact.capital ? cap1 : 'Tbilisi', correct: false },
        { label: cap2 !== fact.capital && cap2 !== cap1 ? cap2 : 'Muscat', correct: false },
      ]),
      factLine: `${fact.capital} adalah ibu kota resmi ${country.name} di kawasan ${country.region}.`,
    });
  }
  return makeGeoPlay(3, beats);
}

function buildGalleryPlay({ country, fact, others, basics, placeSub, galleryPhotos, photos }) {
  const beats = [];
  if (galleryPhotos.length >= 4) {
    for (const pair of [
      { target: galleryPhotos[1], decoys: [galleryPhotos[0], galleryPhotos[3]], kicker: 'LENSA EKSPEDISI 1/3' },
      { target: galleryPhotos[3], decoys: [galleryPhotos[1], galleryPhotos[2]], kicker: 'LENSA EKSPEDISI 2/3' },
    ]) {
      beats.push({
        kicker: pair.kicker, photo: pair.target.src,
        title: `Cocokkan dokumentasi foto asli ${country.name} berikut dengan judul lokasinya:`,
        options: shuffle([{ label: pair.target.caption, correct: true }, ...pair.decoys.map(p => ({ label: p.caption, correct: false }))]),
        factLine: `${pair.target.caption}: ${trimSentence(pair.target.alt || fact.summary, 128)}`,
      });
    }
  } else {
    beats.push({
      kicker: 'LENSA EKSPEDISI', photo: placeSub?.photo?.src || photos[4],
      title: `Dari catatan lapangan ${country.name}, manakah ciri utama lanskap negara ini?`,
      options: shuffle([
        { label: trimSentence(basics?.summary || fact.summary, 86), correct: true },
        { label: 'Gugusan tundra kutub bersalju abadi di belahan bumi utara.', correct: false },
        { label: 'Kepulauan karang vulkanik di tengah Samudra Atlantik Selatan.', correct: false },
      ]),
      factLine: trimSentence(basics?.summary || fact.summary, 136),
    });
  }
  const otherPlaces = shuffle(others.slice(0, 6)).slice(0, 2);
  beats.push({
    kicker: 'PETA VISUAL', photo: getCountryPhoto(country.id),
    title: 'Foto panorama sampul ekspedisi ini diambil dari negara Asia manakah?',
    options: shuffle([
      { label: `${country.name} (${fact.capital})`, correct: true },
      { label: `${otherPlaces[0]?.name || 'Oman'} (${ASIA_FACTS[otherPlaces[0]?.id]?.capital || 'Muscat'})`, correct: false },
      { label: `${otherPlaces[1]?.name || 'Laos'} (${ASIA_FACTS[otherPlaces[1]?.id]?.capital || 'Vientiane'})`, correct: false },
    ]),
    factLine: `Benar! Lanskap autentik ini berada di ${country.name}, kawasan ${country.region}.`,
  });
  return makeGeoPlay(4, beats);
}

function buildCulturePlay({ country, fact, others, geoSub, placeSub, cultureSub, photos }) {
  const beats = [];
  const heritageFact = (geoSub?.facts || []).find(f => /warisan/i.test(f.label));
  if (cultureSub?.title) {
    const cultDecoys = shuffle(CULTURE_TITLE_DECOYS.filter(t => t.toLowerCase() !== cultureSub.title.toLowerCase())).slice(0, 2);
    beats.push({
      kicker: 'PRAKTIK BUDAYA', photo: cultureSub.photo?.src || photos[5],
      title: `Tradisi atau praktik budaya apakah yang menjadi sorotan autentik di ${country.name}?`,
      options: shuffle([{ label: cultureSub.title, correct: true }, ...cultDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: trimSentence(cultureSub.body || `${cultureSub.title} adalah warisan budaya penting ${country.name}.`, 136),
    });
  }
  if (heritageFact?.value) {
    const whDecoys = shuffle([
      'Kota Benteng Batu Merah di gurun barat', 'Kompleks Istana Kayu Dinasti Selatan', 'Jalur Kanal Perdagangan Pelabuhan Lama',
    ].filter(t => t.toLowerCase() !== heritageFact.value.toLowerCase())).slice(0, 2);
    beats.push({
      kicker: 'WARISAN DUNIA', photo: placeSub?.photo?.src || photos[5],
      title: `Situs atau warisan bersejarah manakah yang tercatat berasal dari ${country.name}?`,
      options: shuffle([{ label: heritageFact.value, correct: true }, ...whDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: `Tercatat resmi: ${heritageFact.value}.`,
    });
  }
  const decoyLangs = shuffle(others.map(c => ASIA_FACTS[c.id]?.language).filter(l => l && l !== fact.language)).slice(0, 2);
  beats.push({
    kicker: 'IDENTITAS BAHASA', photo: photos[1],
    title: `Dalam kehidupan budaya di ${country.name}, bahasa utama apa yang digunakan untuk menyapa "${fact.reading}"?`,
    options: shuffle([{ label: fact.language, correct: true }, { label: decoyLangs[0] || 'Tagalog', correct: false }, { label: decoyLangs[1] || 'Kazakh', correct: false }]),
    factLine: `"${fact.reading}" (${fact.meaning}) berasal dari bahasa ${fact.language}.`,
  });
  return makeGeoPlay(5, beats);
}

function buildPhraseLabPlay({ country, fact, others, phraseSub, photos }) {
  const beats = [];
  const decoyScripts = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.script && f.script !== fact.script)).slice(0, 2);
  beats.push({
    kicker: 'AKSARA ASLI', photo: photos[6],
    title: `Manakah penulisan asli sapaan "${fact.reading}" dalam bahasa ${fact.language}?`,
    options: shuffle([{ label: `${fact.script} (${fact.meaning})`, correct: true }, ...decoyScripts.map(d => ({ label: `${d.script} (${d.meaning})`, correct: false }))]),
    factLine: `Sapaan ${country.name}: ${fact.script} — dibaca "${fact.reading}" yang berarti "${fact.meaning}".`,
  });
  if (phraseSub?.phrase?.reading && phraseSub?.phrase?.meaning) {
    const p2 = phraseSub.phrase;
    const p2Decoys = shuffle(others.map(c => ASIA_FACTS[c.id]?.reading).filter(r => r && r !== p2.reading && r !== fact.reading)).slice(0, 2);
    beats.push({
      kicker: 'FRASA HARIAN', photo: photos[1],
      title: `Untuk menyampaikan "${p2.meaning}" saat berbicara di ${country.name}, ungkapan mana yang tepat?`,
      options: shuffle([{ label: `${p2.script || p2.reading} · ${p2.reading}`, correct: true }, { label: p2Decoys[0] || 'Sawasdee', correct: false }, { label: p2Decoys[1] || 'Rahmat', correct: false }]),
      factLine: trimSentence(phraseSub.body || `"${p2.reading}" berarti "${p2.meaning}".`, 136),
    });
  }
  const otherReadings = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.reading && f.reading !== fact.reading)).slice(0, 2);
  beats.push({
    kicker: 'SITUASI PERCAKAPAN', photo: photos[2],
    title: `Kamu baru tiba di sebuah kedai ramah di ${fact.capital}. Sapaan lokal manakah yang tepat diucapkan pertama kali?`,
    options: shuffle([{ label: `"${fact.reading}" (${fact.language})`, correct: true }, ...otherReadings.map(d => ({ label: `"${d.reading}" (${d.language})`, correct: false }))]),
    factLine: `Mengucapkan "${fact.reading}" di ${fact.capital} langsung mencairkan suasana dengan warga setempat!`,
  });
  return makeGeoPlay(6, beats);
}

function filterCurrencyDecoys(curVal) {
  const norm = String(curVal || '').toLowerCase();
  const code = /\(([a-z]{3})\)/i.exec(norm)?.[1] || '';
  const rootWord = norm.split(/[\s(]+/)[0] || '';
  return CURRENCY_DECOYS.filter(c => {
    const low = c.toLowerCase();
    if (low === norm) return false;
    if (code && low.includes(`(${code})`)) return false;
    if (rootWord.length >= 3 && low.includes(rootWord)) return false;
    return true;
  });
}

function buildEconomyPlay({ country, fact, others, geoSub, placeSub, photos }) {
  const curVal = (geoSub?.facts || []).find(f => /mata uang/i.test(f.label))?.value || `Mata uang lokal ${country.name}`;
  const curDecoys = shuffle(filterCurrencyDecoys(curVal)).slice(0, 2);
  const decoyCap1 = ASIA_FACTS[others[0]?.id]?.capital || 'Manila';
  const altReg = REGION_FILTERS.find(r => r !== 'Semua' && r !== country.region) || 'Asia Tengah';
  return makeGeoPlay(7, [
    {
      kicker: 'MATA UANG RESMI', photo: placeSub?.photo?.src || photos[7],
      title: `Jika bertransaksi di pasar tradisional ${fact.capital} (${country.name}), mata uang resmi apa yang digunakan?`,
      options: shuffle([{ label: curVal, correct: true }, ...curDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: `Tepat! Transaksi harian di ${country.name} memakai ${curVal}.`,
    },
    {
      kicker: 'PUSAT KOTA & KAWASAN', photo: photos[7],
      title: `Pasangan ibu kota dan kawasan PBB manakah yang tepat untuk ${country.name}?`,
      options: shuffle([
        { label: `${fact.capital} · ${country.region}`, correct: true },
        { label: `${decoyCap1 !== fact.capital ? decoyCap1 : 'Tbilisi'} · ${country.region}`, correct: false },
        { label: `${fact.capital} · ${altReg}`, correct: false },
      ]),
      factLine: `${country.name} beribu kota di ${fact.capital} dan berada di kawasan ${country.region}.`,
    },
    {
      kicker: 'ETIKA TRANSAKSI', photo: photos[2],
      title: `Saat membeli cendera mata atau jamuan di ${fact.capital}, sikap tamu manakah yang paling dianjurkan?`,
      options: shuffle([
        { label: trimSentence(fact.etiquette, 114), correct: true },
        { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 2) % REALISTIC_TABOOS.length], correct: false },
        { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 5) % REALISTIC_TABOOS.length], correct: false },
      ]),
      factLine: `Menjaga sopan santun lokal membuat pengalaman berinteraksi di ${country.name} jauh lebih hangat.`,
    },
  ]);
}

function buildRegionPlay({ country, fact, others, pool, photos }) {
  const neighborIds = (fact.neighbors || []).filter(id => pool.some(c => c.id === id));
  const realNeighbor = neighborIds.length ? pool.find(c => c.id === neighborIds[0]) : null;
  const secondNeighbor = neighborIds.length > 1 ? pool.find(c => c.id === neighborIds[1]) : null;
  const farOnes = others.filter(c => !neighborIds.includes(c.id));
  const regionOpts = () => shuffle([
    { label: country.region, correct: true },
    ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({ label: r, correct: false })),
  ]);
  const hemiLabel = country.lat >= 0 ? 'Belahan Bumi Utara (LU) · Bujur Timur (BT)' : 'Belahan Bumi Selatan (LS) · Bujur Timur (BT)';
  return makeGeoPlay(8, [
    realNeighbor
      ? {
          kicker: 'KOMPAS TETANGGA', photo: photos[8],
          title: `Dari ${fact.capital} (${country.name}), negara Asia manakah yang menjadi tetangga dekatnya?`,
          options: shuffle([{ label: realNeighbor.name, correct: true }, { label: farOnes[0]?.name || 'Maladewa', correct: false }, { label: farOnes[1]?.name || 'Siprus', correct: false }]),
          factLine: `Tepat! ${realNeighbor.name} berada di jalur tetangga dekat ${country.name}.`,
        }
      : { kicker: 'KAWASAN ASIA', photo: photos[8], title: `Di kawasan Asia manakah ${country.name} berada menurut klasifikasi UN M49?`, options: regionOpts(), factLine: `Benar! ${country.name} merupakan bagian dari kawasan ${country.region}.` },
    { kicker: 'KLASIFIKASI UN M49', photo: photos[0], title: `Dalam peta pembagian wilayah resmi PBB (UN M49), ${country.name} tergabung dalam kawasan mana?`, options: regionOpts(), factLine: `${country.name} tercatat resmi di sub-kawasan ${country.region} (UN M49).` },
    secondNeighbor
      ? {
          kicker: 'KORIDOR PERBATASAN', photo: photos[3],
          title: `Selain ${realNeighbor.name}, negara Asia lain manakah yang juga bertetangga dekat dengan ${country.name}?`,
          options: shuffle([{ label: secondNeighbor.name, correct: true }, { label: farOnes[2]?.name || 'Jepang', correct: false }, { label: farOnes[3]?.name || 'Bahrain', correct: false }]),
          factLine: `${country.name} berdekatan dengan ${realNeighbor.name} dan ${secondNeighbor.name}.`,
        }
      : {
          kicker: 'KOORDINAT ATLAS', photo: photos[3],
          title: `Berdasarkan koordinat ${formatCoordinates(country.lon, country.lat)}, di posisi belahan bumi manakah ${country.name} berada?`,
          options: shuffle([
            { label: hemiLabel, correct: true },
            { label: country.lat >= 0 ? 'Belahan Bumi Selatan (LS) · Bujur Timur (BT)' : 'Belahan Bumi Utara (LU) · Bujur Timur (BT)', correct: false },
            { label: 'Belahan Bumi Selatan (LS) · Bujur Barat (BB)', correct: false },
          ]),
          factLine: `Koordinat ${country.name}: ${formatCoordinates(country.lon, country.lat)}.`,
        },
  ]);
}

function buildBossPlay({ country, fact, others, geoSub, placeSub, photos }) {
  const bespokeBoss = BESPOKE_BOSS[country.id];
  if (bespokeBoss) return { stopIdx: BOSS_STOP_IDX, kind: bespokeBoss.kind, scene: bespokeBoss, angle: 12, feedback: '', solved: false };
  const decoys = others.slice(0, 2).map(c => ASIA_FACTS[c.id]);
  const meaningDecoys = pickDistinctDecoys(fact.meaning, others.map(c => ASIA_FACTS[c.id]), 2);
  const curVal = (geoSub?.facts || []).find(f => /mata uang/i.test(f.label))?.value;
  const q1 = {
    kicker: 'RONDE 1 / 5 · UJI DENGAR SAPAAN', hasAudio: true, audioScript: fact.script, audioLang: fact.lang || 'en-US',
    prompt: `Dengarkan sapaan asli ${country.name} ("${fact.script}") tanpa panduan latin. Apa maknanya?`,
    options: shuffle([
      { label: fact.meaning, correct: true, reaction: `Tepat! "${fact.reading}" bermakna "${fact.meaning}".` },
      ...meaningDecoys.map(d => ({ label: d, correct: false, reaction: 'Belum tepat — dengarkan lagi pelafalannya.' })),
    ]),
  };
  const q2 = {
    kicker: 'RONDE 2 / 5 · ETIKA TAMU SETEMPAT',
    prompt: `Saat disambut warga lokal di ${fact.capital}, sikap manakah yang paling santun?`,
    options: shuffle([
      { label: trimSentence(fact.etiquette, 112), correct: true, reaction: `Santun! Tata krama ini sangat dihargai di ${country.name}.` },
      { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 1) % REALISTIC_TABOOS.length], correct: false, reaction: 'Kurang santun untuk tamu — perhatikan adat setempat!' },
      { label: trimSentence(REALISTIC_TABOOS[(country.id.charCodeAt(0) + 4) % REALISTIC_TABOOS.length], 112), correct: false, reaction: 'Sikap ini sebaiknya dihindari di ruang publik lokal.' },
    ]),
  };
  const q3 = placeSub?.title
    ? {
        kicker: 'RONDE 3 / 5 · DESTINASI & BUDAYA',
        prompt: `Sorotan tempat atau situs autentik manakah yang menjadi bagian dari ekspedisi ${country.name}?`,
        options: shuffle([
          { label: placeSub.title, correct: true, reaction: `Tepat! ${placeSub.title} tercatat di arsip ekspedisi ${country.name}.` },
          { label: 'Menara jam kaca di pulau kutub utara', correct: false, reaction: 'Bukan destinasi yang berasal dari negara ini.' },
          { label: 'Kanal dagang batu bata di pesisir Atlantik', correct: false, reaction: 'Belum cocok — ingat kembali catatan tempat di Pos 04.' },
        ]),
      }
    : {
        kicker: 'RONDE 3 / 5 · BAHASA UTAMA', prompt: `Bahasa utama apa yang digunakan warga di ${fact.capital} (${country.name})?`,
        options: shuffle([
          { label: fact.language, correct: true, reaction: `Benar! Bahasa ${fact.language} digunakan di ${country.name}.` },
          { label: decoys[0]?.language || 'Tagalog', correct: false, reaction: 'Itu bahasa negara Asia lain.' },
          { label: decoys[1]?.language || 'Kazakh', correct: false, reaction: 'Belum tepat — coba ingat kembali Studio Sapaan.' },
        ]),
      };
  const q4 = curVal
    ? {
        kicker: 'RONDE 4 / 5 · MATA UANG RESMI', prompt: `Mata uang resmi manakah yang sah digunakan saat berbelanja di ${fact.capital}?`,
        options: shuffle([
          { label: curVal, correct: true, reaction: `Tepat! ${curVal} adalah mata uang resmi ${country.name}.` },
          ...shuffle(filterCurrencyDecoys(curVal)).slice(0, 2).map(d => ({ label: d, correct: false, reaction: 'Itu mata uang negara lain — cek kembali bekal Ekonomi.' })),
        ]),
      }
    : {
        kicker: 'RONDE 4 / 5 · KAWASAN ASIA', prompt: `Di sub-kawasan UN M49 manakah ${country.name} berada?`,
        options: shuffle([
          { label: country.region, correct: true, reaction: `Benar! ${country.name} berada di ${country.region}.` },
          ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({ label: r, correct: false, reaction: 'Belum tepat — periksa posisi negaranya di peta Asia.' })),
        ]),
      };
  const q5 = {
    kicker: 'RONDE 5 / 5 · VERIFIKASI PASPOR', prompt: `Konfirmasi identitas resmi ${country.name} sebelum petugas mencap paspormu:`,
    options: shuffle([
      { label: `${fact.capital} · bahasa ${fact.language} · ${country.region}`, correct: true, reaction: `Identitas terverifikasi! Meja stempel paspor ${country.name} resmi terbuka.` },
      { label: `${decoys[0]?.capital || 'Manila'} · bahasa ${decoys[0]?.language || 'Tagalog'} · ${others[0]?.region || 'Asia Tenggara'}`, correct: false, reaction: 'Kombinasi ibu kota dan bahasa itu milik negara Asia lain.' },
      { label: `${decoys[1]?.capital || 'Astana'} · bahasa ${decoys[1]?.language || 'Kazakh'} · ${others[1]?.region || 'Asia Tengah'}`, correct: false, reaction: 'Belum cocok — periksa ulang ibu kota, bahasa, dan kawasannya.' },
    ]),
  };
  return {
    stopIdx: BOSS_STOP_IDX, kind: 'boss-passport', host: `Petugas Paspor · ${fact.capital}`, photo: photos[BOSS_STOP_IDX],
    questions: [q1, q2, q3, q4, q5], qIdx: 0, qPassed: false, picked: null, lives: 3, maxLives: 3,
    failed: false, verified: false, stamped: false, speaking: false, feedback: '', solved: false,
  };
}

export function buildStopPlayState({ stopIdx, country, pool, basics, caches }) {
  const fact = ASIA_FACTS[country.id];
  const others = shuffle(pool.filter(c => c.id !== country.id && ASIA_FACTS[c.id]));
  const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
  const geoSub = subjects.find(s => s.id === 'geografi');
  const placeSub = subjects.find(s => s.id === 'tempat');
  const cultureSub = subjects.find(s => s.id === 'budaya');
  const phraseSub = subjects.find(s => s.id === 'frasa');
  const photos = getStopPhotos(country.id, caches);
  const galleryPhotos = caches.cardDataCache.get(country.id)?.photos || [];
  const ctx = { country, fact, others, pool, basics, geoSub, placeSub, cultureSub, phraseSub, photos, galleryPhotos };
  const builders = [
    () => ({ stopIdx: 0, kind: 'map', attempts: 0, lastWrong: null, solved: false }),
    () => buildGreetingPlay(ctx), () => buildEtiquettePlay(ctx), () => buildLandmarkPlay(ctx),
    () => buildGalleryPlay(ctx), () => buildCulturePlay(ctx), () => buildPhraseLabPlay(ctx),
    () => buildEconomyPlay(ctx), () => buildRegionPlay(ctx), () => buildBossPlay(ctx),
  ];
  const play = (builders[stopIdx] || builders[BOSS_STOP_IDX])();
  return Object.assign(play, {
    mistakes: 0, combo: 0, bestCombo: 0, noteOpen: false,
    pocketNote: {
      capital: fact.capital, region: country.region, language: fact.language,
      script: fact.script, reading: fact.reading, meaning: fact.meaning, lang: fact.lang || 'en-US',
      etiquette: trimSentence(fact.etiquette, 148),
      currency: (geoSub?.facts || []).find(f => /mata uang/i.test(f.label))?.value || '',
      heritage: cultureSub?.title || placeSub?.title || '',
      summary: trimSentence(fact.summary, 140),
    },
  });
}

function renderPhraseStudyRow(label, script, reading, meaning, lang) {
  return `<div class="qt-study-phrase-row">
    <div><small>${escapeHtml(label)}</small><strong>${escapeHtml(script)} · ${escapeHtml(reading)}</strong><span>Arti: "${escapeHtml(meaning)}"</span></div>
    <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(script)}" data-qt-dossier-lang="${escapeHtml(lang || 'en-US')}" aria-label="Dengarkan ${escapeHtml(label)}">${QUEST_SVG.play}</button>
  </div>`;
}

export function buildStopStudyBrief({ stopIdx, country, doneStars, pool, caches }) {
  const fact = ASIA_FACTS[country.id];
  const basics = caches.basicsDataCache.get(country.id);
  const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
  const geoSub = subjects.find(s => s.id === 'geografi');
  const placeSub = subjects.find(s => s.id === 'tempat');
  const cultureSub = subjects.find(s => s.id === 'budaya');
  const phraseSub = subjects.find(s => s.id === 'frasa');
  const neighborNames = (fact?.neighbors || []).map(id => pool.find(c => c.id === id)?.name).filter(Boolean);
  const second = phraseSub?.phrase;
  const briefs = [
    () => ({
      desc: `Temukan ${country.name} pada peta Asia 2D menggunakan radar arah kompas dan odometer jarak km.`,
      studyTitle: `Bekal Geografi · ${country.name}`,
      studyHtml: `<p>${escapeHtml(basics?.summary || fact?.summary || '')}</p><div class="qt-study-facts">
        <div><small>Kawasan PBB</small><strong>${escapeHtml(country.region)}</strong></div>
        <div><small>Koordinat</small><strong>${escapeHtml(formatCoordinates(country.lon, country.lat))}</strong></div>
        ${(geoSub?.facts || []).slice(0, 3).map(f => `<div><small>${escapeHtml(f.label)}</small><strong>${escapeHtml(f.value)}</strong></div>`).join('')}
      </div>`,
    }),
    () => ({
      desc: `Dengarkan pelafalan sapaan "${fact?.reading || ''}" (${fact?.language || ''}), susun ubin suku katanya, lalu kuasai frasa harian.`,
      studyTitle: `Bekal Bahasa · ${fact?.language || country.name}`,
      studyHtml: `${renderPhraseStudyRow('Sapaan utama', fact?.script || '', fact?.reading || '', fact?.meaning || '', fact?.lang)}
        ${second?.reading ? renderPhraseStudyRow(phraseSub?.title || 'Frasa harian tambahan', second.script || second.reading, second.reading, second.meaning || '', second.lang || fact?.lang) : ''}
        ${phraseSub?.body ? `<p>${escapeHtml(phraseSub.body)}</p>` : ''}`,
    }),
    () => {
      const bespoke = BESPOKE_ETIQUETTE[country.id];
      return {
        desc: bespoke ? `Simulasi praktik etika langsung bersama ${bespoke.host}.` : `Nilai sikap santun dan pantang lokal di ${country.name} lewat dek kartu etika taktil.`,
        studyTitle: `Bekal Etika Tamu · ${fact?.capital || country.name}`,
        studyHtml: `<p>${escapeHtml(fact?.etiquette || '')}</p>${bespoke ? `<p class="qt-study-note"><strong>Mini-game spesial aktif:</strong> ${escapeHtml(bespoke.host)}</p>` : ''}${cultureSub?.body ? `<p class="qt-study-note">${escapeHtml(trimSentence(cultureSub.body, 175))}</p>` : ''}`,
      };
    },
    () => ({
      desc: `Kenali foto landmark asli dan kisah destinasi ikonik di ${placeSub?.location?.name || fact?.capital || country.name}.`,
      studyTitle: placeSub?.title || `Destinasi Khas · ${country.name}`,
      studyHtml: `<p>${escapeHtml(placeSub?.body || basics?.summary || fact?.summary || '')}</p>${placeSub?.location?.name ? `<p class="qt-study-source">Lokasi: <strong>${escapeHtml(placeSub.location.name)}</strong>${placeSub?.source?.name ? ` · Sumber: ${escapeHtml(placeSub.source.name)}` : ''}</p>` : ''}`,
    }),
    () => ({ desc: `Telusuri galeri fotografi asli dan cocokkan dokumentasi lokasi ikonik ${country.name}.`, studyTitle: `Bekal Galeri Visual · ${country.name}`, studyHtml: `<p>${escapeHtml(basics?.summary || fact?.summary || '')}</p>` }),
    () => {
      const wh = (geoSub?.facts || []).find(f => /warisan/i.test(f.label));
      return {
        desc: `Pelajari praktik budaya, tradisi autentik, dan warisan bersejarah khas ${country.name}.`,
        studyTitle: cultureSub?.title || `Warisan Budaya · ${country.name}`,
        studyHtml: `<p>${escapeHtml(cultureSub?.body || fact?.summary || '')}</p>${wh?.value ? `<p class="qt-study-note"><strong>${escapeHtml(wh.label)}:</strong> ${escapeHtml(wh.value)}</p>` : ''}${cultureSub?.source?.name ? `<p class="qt-study-source">Sumber: ${escapeHtml(cultureSub.source.name)}</p>` : ''}`,
      };
    },
    () => ({
      desc: `Kenali aksara asli "${fact?.script || ''}" dan praktikkan penggunaan frasa harian di ${fact?.capital || country.name}.`,
      studyTitle: `Bekal Aksara & Percakapan · ${fact?.language || country.name}`,
      studyHtml: `${renderPhraseStudyRow('Aksara & Sapaan', fact?.script || '', fact?.reading || '', fact?.meaning || '', fact?.lang)}${second?.reading ? `<p class="qt-study-note"><strong>Frasa tambahan:</strong> ${escapeHtml(second.script || second.reading)} (${escapeHtml(second.reading)}) — "${escapeHtml(second.meaning || '')}"</p>` : ''}`,
    }),
    () => {
      const facts = (geoSub?.facts || []).filter(f => !/^(ibu\s*kota|kawasan|bahasa)$/i.test(f.label || ''));
      return {
        desc: `Pelajari mata uang resmi, ibu kota, dan etika transaksi sehari-hari di ${fact?.capital || country.name}.`,
        studyTitle: `Bekal Ekonomi & Transaksi · ${fact?.capital || country.name}`,
        studyHtml: `<div class="qt-study-facts"><div><small>Ibu kota</small><strong>${escapeHtml(fact?.capital || '')}</strong></div>${facts.map(f => `<div><small>${escapeHtml(f.label)}</small><strong>${escapeHtml(f.value)}</strong></div>`).join('')}</div><p class="qt-study-note">${escapeHtml(fact?.etiquette || '')}</p>`,
      };
    },
    () => ({
      desc: `Kuasai kawasan PBB (UN M49), tetangga Asia terdekat, serta koordinat geografis ${country.name}.`,
      studyTitle: `Bekal Wawasan Wilayah · ${country.region}`,
      studyHtml: `<div class="qt-study-facts"><div><small>Kawasan PBB</small><strong>${escapeHtml(country.region)}</strong></div><div><small>Koordinat</small><strong>${escapeHtml(formatCoordinates(country.lon, country.lat))}</strong></div></div>${neighborNames.length ? `<p class="qt-study-note"><strong>Tetangga Asia terdekat:</strong> ${escapeHtml(neighborNames.join(' · '))}</p>` : ''}`,
    }),
    () => ({
      desc: isBossUnlocked(doneStars)
        ? `Semua ${BOSS_STOP_IDX} pos telah tuntas! Ikuti ujian puncak 5 ronde lalu tekan stempel kayu fisik untuk mengesahkan paspor ${country.name} (+${XP_COUNTRY_BONUS} XP).`
        : `Selesaikan seluruh ${BOSS_STOP_IDX} pos di kiri terlebih dahulu untuk membuka meja Ujian Cap Paspor ${country.name}.`,
      studyTitle: `Syarat Pengesahan Paspor (${doneStars.filter(n => n < BOSS_STOP_IDX).length}/${BOSS_STOP_IDX} Pos)`,
      studyHtml: `<ul class="qt-boss-checklist">${buildCountryStops(country, caches).slice(0, BOSS_STOP_IDX).map(st => {
        const ok = doneStars.includes(st.idx);
        return `<li class="${ok ? 'is-done' : ''}"><span>${ok ? QUEST_SVG.check : st.num}</span><strong>${escapeHtml(st.title)}</strong></li>`;
      }).join('')}</ul>`,
    }),
  ];
  return (briefs[stopIdx] || briefs[BOSS_STOP_IDX])();
}
