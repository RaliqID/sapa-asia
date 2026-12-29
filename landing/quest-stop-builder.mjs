import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { formatCoordinates } from './quest-tactile.mjs';
import {
  CURATED_LANDMARK_DECOYS, CURATED_PLACE_DECOYS, MAX_DECOY_OVERLAP,
  areMeaningsConfusable, createChallengeMeta, isCurrencyTooSimilar, pickNonOverlappingOptions, tokenOverlapRatio,
} from './quest-challenge.mjs';

const JPN_PHOTO_CAPTIONS = Object.freeze({
  '/landing/profile/photos/JPN/portal-fuji.webp': 'Gunung Fuji, Jepang',
  '/landing/profile/photos/JPN/portal-kaminarimon.webp': 'Gerbang Kaminarimon, Asakusa',
  '/landing/profile/photos/JPN/ramen-counter.webp': 'Kedai ramen di Asakusa, Tokyo',
  '/landing/profile/photos/JPN/portal-kyoto.webp': 'Kawasan tradisional Kyoto, Jepang',
  '/landing/profile/photos/JPN/ojigi-etiquette.webp': 'Praktik etika Ojigi, Jepang',
  '/landing/profile/photos/JPN/senso-ji.webp': 'Kuil Sensō-ji, Asakusa',
  '/landing/profile/photos/JPN/sumida.webp': 'Sungai Sumida, Tokyo',
});

export function resolvePhotoCaption(countryId, src, caches) {
  if (!src) return '';
  if (JPN_PHOTO_CAPTIONS[src]) return JPN_PHOTO_CAPTIONS[src];
  const card = caches?.cardDataCache?.get(countryId);
  if (card?.photo?.src === src && card.photo.caption) return String(card.photo.caption).trim();
  const galMatch = Array.isArray(card?.photos) ? card.photos.find(p => p?.src === src && p?.caption) : null;
  if (galMatch?.caption) return String(galMatch.caption).trim();
  const basics = caches?.basicsDataCache?.get(countryId);
  if (Array.isArray(basics?.subjects)) {
    const subMatch = basics.subjects.find(s => s?.photo?.src === src);
    if (subMatch?.photo?.caption) return String(subMatch.photo.caption).trim();
    if (subMatch?.location?.name) return String(subMatch.location.name).trim();
  }
  return '';
}
import {
  BESPOKE_BOSS, BESPOKE_ETIQUETTE, BOSS_STOP_IDX, COUNTRY_STOP_PHOTOS, CULTURE_TITLE_DECOYS,
  CURRENCY_DECOYS, QUEST_SVG, REALISTIC_TABOOS, REGION_FILTERS, TOTAL_STOPS, XP_COUNTRY_BONUS,
  XP_PER_STOP, escapeHtml, isBossUnlocked, pickDistinctDecoys, shuffle, splitGreetingTiles, trimSentence,
} from './quest-data.mjs';

function collectOtherGalleryCaptions(countryId, caches) {
  const captions = [];
  for (const [cid, data] of caches.cardDataCache.entries()) {
    if (cid === countryId || !Array.isArray(data?.photos)) continue;
    for (const p of data.photos) {
      if (p?.caption) captions.push(p.caption);
    }
  }
  return shuffle(captions);
}

function collectOtherPlaceTitles(countryId, caches) {
  const titles = [];
  for (const [cid, data] of caches.basicsDataCache.entries()) {
    if (cid === countryId || !Array.isArray(data?.subjects)) continue;
    const place = data.subjects.find(s => s.id === 'tempat');
    if (place?.title) titles.push(place.title);
  }
  return shuffle(titles);
}

function pickDistinctLanguages(targetLang, others, count = 2) {
  const pool = shuffle(others.map(c => ASIA_FACTS[c.id]?.language).filter(Boolean));
  return pickNonOverlappingOptions(targetLang, pool, count, {
    fallbackPool: ['Tagalog', 'Kazakh', 'Bengali', 'Khmer', 'Burma', 'Korea'],
  });
}

function pickDistinctScriptFacts(fact, others, count = 2) {
  const pool = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.script && f?.meaning));
  const targetLabel = `${fact.script} (${fact.meaning})`;
  const picked = [];
  for (const cand of pool) {
    if (picked.length >= count) break;
    const candLabel = `${cand.script} (${cand.meaning})`;
    if (cand.script === fact.script) continue;
    if (tokenOverlapRatio(targetLabel, candLabel) > MAX_DECOY_OVERLAP) continue;
    if (areMeaningsConfusable(fact.meaning, cand.meaning)) continue;
    if (tokenOverlapRatio(fact.language, cand.language) > MAX_DECOY_OVERLAP) continue;
    if (picked.some(p => p.script === cand.script
      || tokenOverlapRatio(`${p.script} (${p.meaning})`, candLabel) > MAX_DECOY_OVERLAP
      || areMeaningsConfusable(p.meaning, cand.meaning)
      || tokenOverlapRatio(p.language, cand.language) > MAX_DECOY_OVERLAP)) continue;
    picked.push(cand);
  }
  const fallbacks = [
    { script: 'ありがとう', meaning: 'Terima kasih banyak', language: 'Jepang', reading: 'Arigatou' },
    { script: 'សូមអរគុណ', meaning: 'Sampai jumpa besok', language: 'Khmer', reading: 'Som arkoun' },
    { script: 'ขอโทษครับ', meaning: 'Maaf, permisi sebentar', language: 'Thai', reading: 'Kho thot' },
  ];
  for (const fb of fallbacks) {
    if (picked.length >= count) break;
    const fbLabel = `${fb.script} (${fb.meaning})`;
    if (tokenOverlapRatio(targetLabel, fbLabel) > MAX_DECOY_OVERLAP) continue;
    if (areMeaningsConfusable(fact.meaning, fb.meaning)) continue;
    if (picked.some(p => tokenOverlapRatio(`${p.script} (${p.meaning})`, fbLabel) > MAX_DECOY_OVERLAP || areMeaningsConfusable(p.meaning, fb.meaning))) continue;
    picked.push(fb);
  }
  return picked;
}

function pickDistinctReadingOptions(targetReading, targetLang, others, count = 2) {
  const pool = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.reading && f?.language));
  const picked = [];
  for (const cand of pool) {
    if (picked.length >= count) break;
    if (tokenOverlapRatio(targetLang, cand.language) > MAX_DECOY_OVERLAP) continue;
    if (tokenOverlapRatio(targetReading, cand.reading) > MAX_DECOY_OVERLAP) continue;
    if (picked.some(p => tokenOverlapRatio(p.language, cand.language) > MAX_DECOY_OVERLAP
      || tokenOverlapRatio(p.reading, cand.reading) > MAX_DECOY_OVERLAP)) continue;
    picked.push(cand);
  }
  return picked;
}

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
  const cardHero = cardDataCache.get(countryId)?.photo?.src;
  const hero = cardHero || getCountryPhoto(countryId);
  const cached = cardDataCache.get(countryId)?.photos || [];
  const basics = basicsDataCache.get(countryId);
  const placePhoto = basics?.subjects?.find(s => s.id === 'tempat')?.photo?.src;
  const culturePhoto = basics?.subjects?.find(s => s.id === 'budaya')?.photo?.src;
  const phrasePhoto = basics?.subjects?.find(s => s.id === 'frasa')?.photo?.src;
  if (!cached.length && !placePhoto && !culturePhoto && !phrasePhoto) {
    return Array.from({ length: TOTAL_STOPS }, () => hero);
  }
  return [
    hero,
    phrasePhoto || cached[0]?.src || hero,
    culturePhoto || cached[1]?.src || hero,
    placePhoto || cached[2]?.src || cached[0]?.src || hero,
    cached[2]?.src || cached[1]?.src || placePhoto || hero,
    culturePhoto || cached[1]?.src || cached[0]?.src || hero,
    phrasePhoto || cached[0]?.src || placePhoto || hero,
    phrasePhoto || cached[3]?.src || cached[0]?.src || hero,
    hero,
    hero,
  ];
}

export function buildCountryStops(country, caches) {
  const fact = ASIA_FACTS[country.id];
  const photos = getStopPhotos(country.id, caches);
  const subjects = caches.basicsDataCache.get(country.id)?.subjects || [];
  const placeSub = subjects.find(s => s.id === 'tempat');
  const cultureSub = subjects.find(s => s.id === 'budaya');
  const currencyFact = (subjects.find(s => s.id === 'geografi')?.facts || []).find(f => f?.key === 'mata-uang' || /mata uang|currency/i.test(f?.label || ''));
  const captions = photos.map(src => resolvePhotoCaption(country.id, src, caches));
  return [
    { idx: 0, id: 'map', num: '01', title: 'Mendarat di Peta', sub: `Temukan ${country.name}`, icon: QUEST_SVG.pin, photo: photos[0], photoCaption: captions[0], xp: XP_PER_STOP },
    { idx: 1, id: 'greeting', num: '02', title: 'Studio Sapaan', sub: fact?.reading || 'Dengar & susun', icon: QUEST_SVG.wave, photo: photos[1], photoCaption: captions[1], xp: XP_PER_STOP },
    { idx: 2, id: 'etiquette', num: '03', title: 'Praktik Etika', sub: 'Tata krama lokal', icon: QUEST_SVG.hand, photo: photos[2], photoCaption: captions[2], xp: XP_PER_STOP },
    { idx: 3, id: 'landmark', num: '04', title: 'Destinasi Ikonik', sub: placeSub?.location?.name || captions[3] || country.name, icon: QUEST_SVG.compass, photo: photos[3], photoCaption: captions[3], xp: XP_PER_STOP },
    { idx: 4, id: 'gallery', num: '05', title: 'Galeri Fotografi', sub: `Jejak visual ${country.name}`, icon: QUEST_SVG.search, photo: photos[4], photoCaption: captions[4], xp: XP_PER_STOP },
    { idx: 5, id: 'culture', num: '06', title: 'Warisan Budaya', sub: cultureSub?.title || 'Tradisi lokal', icon: QUEST_SVG.book, photo: photos[5], photoCaption: captions[5], xp: XP_PER_STOP },
    { idx: 6, id: 'phrase-lab', num: '07', title: 'Bahasa & Percakapan', sub: `Aksara ${fact?.language || country.name}`, icon: QUEST_SVG.wave, photo: photos[6], photoCaption: captions[6], xp: XP_PER_STOP },
    { idx: 7, id: 'economy', num: '08', title: 'Ekonomi & Mata Uang', sub: currencyFact?.value || fact?.capital || 'Transaksi lokal', icon: QUEST_SVG.star, photo: photos[7], photoCaption: captions[7], xp: XP_PER_STOP },
    { idx: 8, id: 'region', num: '09', title: 'Wawasan Wilayah', sub: `Kompas ${country.region}`, icon: QUEST_SVG.globe, photo: photos[8], photoCaption: captions[8], xp: XP_PER_STOP },
    { idx: 9, id: 'boss', num: '10', title: 'Ujian Cap Paspor', sub: `Tuntaskan ${BOSS_STOP_IDX} pos dulu`, icon: QUEST_SVG.stamp, photo: photos[9], photoCaption: captions[9], xp: XP_COUNTRY_BONUS },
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
    : {
        script: fact.script,
        reading: fact.reading,
        meaning: fact.language,
        lang: fact.lang || 'en-US',
        promptOverride: `Sapaan "${fact.reading}" tersebut berasal dari bahasa utama apa?`,
        context: `"${fact.reading}" digunakan dalam bahasa ${fact.language} (${fact.meaning}).`,
        options: shuffle([
          { label: fact.language, correct: true },
          ...pickDistinctLanguages(fact.language, others, 2).map(l => ({ label: l, correct: false })),
        ]),
      };
  return {
    stopIdx: 1, kind: 'greeting', phase: 'listen', options, picked: null, listenSolved: false,
    targetTiles, tileDeck, slots: targetTiles.map(() => null), assembleSolved: false, assembleWrong: false,
    assembleAttempts: 0, extraPhrase, phrase2Picked: null, solved: false, speaking: false, voiceFallbackNote: '',
  };
}

function buildEtiquettePlay({ country, fact, cultureSub, photos, captionFor }) {
  const bespoke = BESPOKE_ETIQUETTE[country.id];
  if (bespoke) {
    return {
      stopIdx: 2, kind: bespoke.kind, scene: bespoke, stepIdx: 0, stepPassed: false, picked: null, shakes: 0, feedback: '', solved: false,
      photoCaption: captionFor(bespoke.photo) || bespoke.host,
    };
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
  const photo = cultureSub?.photo?.src || photos[2];
  return {
    stopIdx: 2, kind: 'etiquette-judge', host: `Tuan Rumah · ${country.name}`,
    photo, photoCaption: captionFor(photo), cards: shuffle(cards),
    cardIdx: 0, verdict: null, cardPassed: false, feedback: '', solved: false,
  };
}

function buildLandmarkPlay({ country, fact, others, placeSub, galleryPhotos, photos, otherCaptions, otherPlaceTitles, captionFor }) {
  const beats = [];
  if (galleryPhotos.length >= 1) {
    const picked = galleryPhotos[0];
    const decoys = pickNonOverlappingOptions(picked.caption, otherCaptions, 2, {
      fallbackPool: CURATED_LANDMARK_DECOYS,
    });
    beats.push({
      kicker: 'KENALI LANDMARK', photo: picked.src, photoCaption: picked.caption || captionFor(picked.src), hidePhotoSpoiler: true,
      title: `Lokasi ikonik ${country.name} manakah yang tampak pada foto ini?`,
      options: shuffle([{ label: picked.caption, correct: true }, ...decoys.map(d => ({ label: d, correct: false }))]),
      factLine: `${picked.caption}: ${trimSentence(picked.alt || fact.summary, 118)}`,
    });
  }
  if (placeSub?.title) {
    const placeDecoys = pickNonOverlappingOptions(placeSub.title, otherPlaceTitles, 2, {
      fallbackPool: CURATED_PLACE_DECOYS,
    });
    const placeSrc = placeSub.photo?.src || photos[3];
    beats.push({
      kicker: 'SOROTAN DESTINASI', photo: placeSrc, photoCaption: captionFor(placeSrc), hidePhotoSpoiler: true,
      title: `Di ${placeSub.location?.name || fact.capital}, destinasi atau rute khas apakah yang disorot di ${country.name}?`,
      options: shuffle([{ label: placeSub.title, correct: true }, ...placeDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: trimSentence(placeSub.body || `${placeSub.title} menjadi destinasi penting di ${country.name}.`, 132),
    });
  }
  if (galleryPhotos.length >= 3) {
    const second = galleryPhotos[2];
    const decoys = pickNonOverlappingOptions(second.caption, otherCaptions, 2, {
      fallbackPool: CURATED_LANDMARK_DECOYS,
    });
    beats.push({
      kicker: 'GALERI TEMPAT', photo: second.src, photoCaption: second.caption || captionFor(second.src), hidePhotoSpoiler: true,
      title: `Manakah keterangan yang tepat untuk foto lokasi di ${country.name} ini?`,
      options: shuffle([{ label: second.caption, correct: true }, ...decoys.map(d => ({ label: d, correct: false }))]),
      factLine: trimSentence(second.alt || second.caption, 124),
    });
  } else {
    const capPool = others.map(c => ASIA_FACTS[c.id]?.capital).filter(Boolean);
    const capDecoys = pickNonOverlappingOptions(fact.capital, capPool, 2, {
      fallbackPool: ['Tbilisi', 'Muscat', 'Manila', 'Astana'],
    });
    beats.push({
      kicker: 'KOTA UTAMA', photo: photos[3], title: `Di kota manakah pusat pemerintahan ${country.name} berada?`,
      options: shuffle([
        { label: fact.capital, correct: true },
        ...capDecoys.map(d => ({ label: d, correct: false })),
      ]),
      factLine: `${fact.capital} adalah ibu kota resmi ${country.name} di kawasan ${country.region}.`,
    });
  }
  return makeGeoPlay(3, beats);
}

function buildGalleryPlay({ country, fact, others, basics, placeSub, galleryPhotos, photos, otherCaptions, captionFor }) {
  const beats = [];
  if (galleryPhotos.length >= 2) {
    const targets = galleryPhotos.length >= 4
      ? [
          { target: galleryPhotos[1], kicker: 'LENSA EKSPEDISI 1/3' },
          { target: galleryPhotos[3], kicker: 'LENSA EKSPEDISI 2/3' },
        ]
      : [{ target: galleryPhotos[1], kicker: 'LENSA EKSPEDISI' }];
    for (const pair of targets) {
      const decoys = pickNonOverlappingOptions(pair.target.caption, otherCaptions, 2, {
        fallbackPool: CURATED_LANDMARK_DECOYS,
      });
      const subjectLabel = pair.target.chapter === 'budaya'
        ? 'dokumentasi tradisi dan budaya'
        : pair.target.chapter === 'frasa'
          ? 'dokumentasi suasana lokal'
          : 'dokumentasi lokasi asli';
      beats.push({
        kicker: pair.kicker, photo: pair.target.src, photoCaption: pair.target.caption || captionFor(pair.target.src), hidePhotoSpoiler: true,
        title: `Cocokkan ${subjectLabel} ${country.name} berikut dengan keterangan yang tepat:`,
        options: shuffle([{ label: pair.target.caption, correct: true }, ...decoys.map(d => ({ label: d, correct: false }))]),
        factLine: `${pair.target.caption}: ${trimSentence(pair.target.alt || fact.summary, 128)}`,
      });
    }
  } else {
    const fallbackSrc = placeSub?.photo?.src || photos[4];
    beats.push({
      kicker: 'LENSA EKSPEDISI', photo: fallbackSrc, photoCaption: captionFor(fallbackSrc),
      title: `Dari catatan lapangan ${country.name}, manakah ciri utama lanskap negara ini?`,
      options: shuffle([
        { label: trimSentence(basics?.summary || fact.summary, 86), correct: true },
        { label: 'Gugusan tundra kutub bersalju abadi di belahan bumi utara.', correct: false },
        { label: 'Kepulauan karang vulkanik di tengah Samudra Atlantik Selatan.', correct: false },
      ]),
      factLine: trimSentence(basics?.summary || fact.summary, 136),
    });
  }
  const answerLabel = `${country.name} (${fact.capital})`;
  const candidateLabels = shuffle(others.map(c => `${c.name} (${ASIA_FACTS[c.id]?.capital || ''})`));
  const visualDecoys = pickNonOverlappingOptions(answerLabel, candidateLabels, 2, {
    fallbackPool: ['Oman (Muscat)', 'Laos (Vientiane)', 'Bhutan (Thimphu)'],
  });
  const coverSrc = photos[0] || getCountryPhoto(country.id);
  const coverCaption = captionFor(coverSrc);
  beats.push({
    kicker: 'PETA VISUAL', photo: coverSrc, photoCaption: coverCaption, hidePhotoSpoiler: true, hideCountrySpoiler: true,
    title: 'Foto panorama sampul ekspedisi ini diambil dari negara Asia manakah?',
    options: shuffle([
      { label: answerLabel, correct: true },
      ...visualDecoys.map(label => ({ label, correct: false })),
    ]),
    factLine: `Benar! ${coverCaption ? `${coverCaption} berada` : 'Lanskap autentik ini berada'} di ${country.name}, kawasan ${country.region}.`,
  });
  return makeGeoPlay(4, beats);
}

function buildCulturePlay({ country, fact, others, geoSub, placeSub, cultureSub, phraseSub, photos, captionFor }) {
  const beats = [];
  const heritageFact = (geoSub?.facts || []).find(f => /warisan/i.test(f.label));
  if (cultureSub?.title) {
    const cultDecoys = pickNonOverlappingOptions(cultureSub.title, shuffle(CULTURE_TITLE_DECOYS), 2, {
      fallbackPool: CURATED_PLACE_DECOYS,
    });
    const cultPhoto = cultureSub.photo?.src || photos[5];
    beats.push({
      kicker: 'PRAKTIK BUDAYA', photo: cultPhoto, photoCaption: captionFor(cultPhoto), hidePhotoSpoiler: true,
      title: `Tradisi atau praktik budaya apakah yang menjadi sorotan autentik di ${country.name}?`,
      options: shuffle([{ label: cultureSub.title, correct: true }, ...cultDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: trimSentence(cultureSub.body || `${cultureSub.title} adalah warisan budaya penting ${country.name}.`, 136),
    });
  }
  if (heritageFact?.value) {
    const whDecoys = pickNonOverlappingOptions(heritageFact.value, [
      'Kota Benteng Batu Merah di gurun barat',
      'Jalur Kanal Perdagangan Pelabuhan Lama',
      'Observatorium Astronomi Bukit Utara',
      'Taman Teras Batu di lembah sungai timur',
    ], 2, { fallbackPool: CURATED_LANDMARK_DECOYS });
    const placePhotoSrc = placeSub?.photo?.src || '';
    const placeCaption = placePhotoSrc ? captionFor(placePhotoSrc) : '';
    const placeMatchesHeritage = Boolean(placePhotoSrc && (
      tokenOverlapRatio(placeCaption, heritageFact.value) > 0.15
      || tokenOverlapRatio(placeSub?.title || '', heritageFact.value) > 0.15
    ));
    const whPhoto = placeMatchesHeritage ? placePhotoSrc : (photos[0] || photos[5]);
    beats.push({
      kicker: 'WARISAN DUNIA',
      photo: whPhoto,
      photoCaption: placeMatchesHeritage ? placeCaption : (captionFor(whPhoto) || `Lanskap ${country.name}`),
      hidePhotoSpoiler: placeMatchesHeritage,
      title: `Situs atau warisan bersejarah manakah yang tercatat berasal dari ${country.name}?`,
      options: shuffle([{ label: heritageFact.value, correct: true }, ...whDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: `Tercatat resmi: ${heritageFact.value}.`,
    });
  }
  const decoyLangs = pickDistinctLanguages(fact.language, others, 2);
  beats.push({
    kicker: 'IDENTITAS BAHASA', photo: phraseSub?.photo?.src || photos[1],
    title: `Dalam kehidupan budaya di ${country.name}, bahasa utama apa yang digunakan untuk menyapa "${fact.reading}"?`,
    options: shuffle([{ label: fact.language, correct: true }, ...decoyLangs.map(l => ({ label: l, correct: false }))]),
    factLine: `"${fact.reading}" (${fact.meaning}) berasal dari bahasa ${fact.language}.`,
  });
  if (beats.length < 3) {
    beats.push({
      kicker: 'ETIKA BUDAYA', photo: photos[2],
      title: `Saat berinteraksi dengan warga lokal di ${country.name}, sikap budaya manakah yang dianjurkan?`,
      options: shuffle([
        { label: trimSentence(fact.etiquette, 112), correct: true },
        { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 1) % REALISTIC_TABOOS.length], correct: false },
        { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 4) % REALISTIC_TABOOS.length], correct: false },
      ]),
      factLine: fact.etiquette,
    });
  }
  return makeGeoPlay(5, beats);
}

function buildPhraseLabPlay({ country, fact, others, phraseSub, photos }) {
  const beats = [];
  const decoyScripts = pickDistinctScriptFacts(fact, others, 2);
  beats.push({
    kicker: 'AKSARA ASLI', photo: photos[6],
    title: `Manakah penulisan asli sapaan "${fact.reading}" dalam bahasa ${fact.language}?`,
    options: shuffle([{ label: `${fact.script} (${fact.meaning})`, correct: true }, ...decoyScripts.map(d => ({ label: `${d.script} (${d.meaning})`, correct: false }))]),
    factLine: `Sapaan ${country.name}: ${fact.script} - dibaca "${fact.reading}" yang berarti "${fact.meaning}".`,
  });
  if (phraseSub?.phrase?.reading && phraseSub?.phrase?.meaning) {
    const p2 = phraseSub.phrase;
    const p2Label = `${p2.script || p2.reading} · ${p2.reading}`;
    const candidateReadings = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.reading && tokenOverlapRatio(f.reading, fact.reading) <= MAX_DECOY_OVERLAP))
      .map(f => `${f.script || f.reading} · ${f.reading}`);
    const p2Decoys = pickNonOverlappingOptions(p2Label, candidateReadings, 2, {
      fallbackPool: ['ありがとう · Arigatou', 'ขอโทษครับ · Kho thot', 'Rahmat · Rah-mat'],
    });
    beats.push({
      kicker: 'FRASA HARIAN', photo: photos[1],
      title: `Untuk menyampaikan "${p2.meaning}" saat berbicara di ${country.name}, ungkapan mana yang tepat?`,
      options: shuffle([{ label: p2Label, correct: true }, ...p2Decoys.map(d => ({ label: d, correct: false }))]),
      factLine: trimSentence(phraseSub.body || `"${p2.reading}" berarti "${p2.meaning}".`, 136),
    });
  }
  const otherReadings = pickDistinctReadingOptions(fact.reading, fact.language, others, 2);
  beats.push({
    kicker: 'SITUASI PERCAKAPAN', photo: photos[2],
    title: `Kamu baru tiba di sebuah kedai ramah di ${fact.capital}. Sapaan lokal manakah yang tepat diucapkan pertama kali?`,
    options: shuffle([{ label: `"${fact.reading}" (${fact.language})`, correct: true }, ...otherReadings.map(d => ({ label: `"${d.reading}" (${d.language})`, correct: false }))]),
    factLine: `Mengucapkan "${fact.reading}" di ${fact.capital} langsung mencairkan suasana dengan warga setempat!`,
  });
  return makeGeoPlay(6, beats);
}

function filterCurrencyDecoys(curVal) {
  return CURRENCY_DECOYS.filter(c => !isCurrencyTooSimilar(c, curVal));
}

function buildEconomyPlay({ country, fact, others, geoSub, phraseSub, cultureSub, photos }) {
  const curVal = (geoSub?.facts || []).find(f => f?.key === 'mata-uang' || /mata uang|currency/i.test(f?.label || ''))?.value || `Mata uang lokal ${country.name}`;
  const curDecoys = shuffle(filterCurrencyDecoys(curVal)).slice(0, 2);
  const decoyCap1 = ASIA_FACTS[others[0]?.id]?.capital || 'Manila';
  const altReg = REGION_FILTERS.find(r => r !== 'Semua' && r !== country.region) || 'Asia Tengah';
  const streetPhoto = phraseSub?.photo?.src || photos[7];
  return makeGeoPlay(7, [
    {
      kicker: 'MATA UANG RESMI', photo: streetPhoto,
      title: `Jika bertransaksi di pasar tradisional ${fact.capital} (${country.name}), mata uang resmi apa yang digunakan?`,
      options: shuffle([{ label: curVal, correct: true }, ...curDecoys.map(d => ({ label: d, correct: false }))]),
      factLine: `Tepat! Transaksi harian di ${country.name} memakai ${curVal}.`,
    },
    {
      kicker: 'PUSAT KOTA & KAWASAN', photo: photos[0],
      title: `Pasangan ibu kota dan kawasan PBB manakah yang tepat untuk ${country.name}?`,
      options: shuffle([
        { label: `${fact.capital} · ${country.region}`, correct: true },
        { label: `${decoyCap1 !== fact.capital ? decoyCap1 : 'Tbilisi'} · ${country.region}`, correct: false },
        { label: `${fact.capital} · ${altReg}`, correct: false },
      ]),
      factLine: `${country.name} beribu kota di ${fact.capital} dan berada di kawasan ${country.region}.`,
    },
    {
      kicker: 'ETIKA TRANSAKSI', photo: cultureSub?.photo?.src || streetPhoto,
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

function buildBossPlay({ country, fact, others, geoSub, placeSub, cultureSub, phraseSub, photos, captionFor }) {
  const bespokeBoss = BESPOKE_BOSS[country.id] || null;
  const decoys = others.slice(0, 2).map(c => ASIA_FACTS[c.id]);
  const meaningDecoys = pickDistinctDecoys(fact.meaning, others.map(c => ASIA_FACTS[c.id]), 2);
  const curVal = (geoSub?.facts || []).find(f => f?.key === 'mata-uang' || /mata uang|currency/i.test(f?.label || ''))?.value;
  const pPhrase = phraseSub?.photo?.src || photos[1];
  const pCulture = cultureSub?.photo?.src || photos[2];
  const pPlace = placeSub?.photo?.src || photos[3];
  const pCover = photos[0] || photos[BOSS_STOP_IDX];
  const q1 = {
    kicker: 'RONDE 1 / 5 · UJI DENGAR SAPAAN', hasAudio: true, audioScript: fact.script, audioLang: fact.lang || 'en-US',
    photo: pPhrase, photoCaption: captionFor(pPhrase),
    prompt: `Dengarkan sapaan asli ${country.name} ("${fact.script}") tanpa panduan latin. Apa maknanya?`,
    options: shuffle([
      { label: fact.meaning, correct: true, reaction: `Tepat! "${fact.reading}" bermakna "${fact.meaning}".` },
      ...meaningDecoys.map(d => ({ label: d, correct: false, reaction: 'Belum tepat. Dengarkan lagi pelafalannya.' })),
    ]),
  };
  const q2 = {
    kicker: 'RONDE 2 / 5 · ETIKA TAMU SETEMPAT',
    photo: pCulture, photoCaption: captionFor(pCulture),
    prompt: `Saat disambut warga lokal di ${fact.capital}, sikap manakah yang paling santun?`,
    options: shuffle([
      { label: trimSentence(fact.etiquette, 112), correct: true, reaction: `Santun! Tata krama ini sangat dihargai di ${country.name}.` },
      { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 1) % REALISTIC_TABOOS.length], correct: false, reaction: 'Kurang santun untuk tamu. Perhatikan adat setempat!' },
      { label: trimSentence(REALISTIC_TABOOS[(country.id.charCodeAt(0) + 4) % REALISTIC_TABOOS.length], 112), correct: false, reaction: 'Sikap ini sebaiknya dihindari di ruang publik lokal.' },
    ]),
  };
  const q3 = placeSub?.title
    ? {
        kicker: 'RONDE 3 / 5 · DESTINASI & BUDAYA',
        photo: pPlace, photoCaption: captionFor(pPlace), hidePhotoSpoiler: true,
        prompt: `Sorotan tempat atau situs autentik manakah yang menjadi bagian dari ekspedisi ${country.name}?`,
        options: shuffle([
          { label: placeSub.title, correct: true, reaction: `Tepat! ${placeSub.title} tercatat di arsip ekspedisi ${country.name}.` },
          ...pickNonOverlappingOptions(placeSub.title, [
            'Observatorium batu era Jalur Sutra',
            'Menara jam perunggu alun-alun pasar',
            'Taman botani kaca dataran tinggi',
            'Museum tenun sutra tradisional',
          ], 2, { fallbackPool: CURATED_PLACE_DECOYS }).map(d => ({
            label: d, correct: false, reaction: 'Bukan destinasi yang berasal dari negara ini.',
          })),
        ]),
      }
    : {
        kicker: 'RONDE 3 / 5 · BAHASA UTAMA',
        photo: pPhrase, photoCaption: captionFor(pPhrase),
        prompt: `Bahasa utama apa yang digunakan warga di ${fact.capital} (${country.name})?`,
        options: shuffle([
          { label: fact.language, correct: true, reaction: `Benar! Bahasa ${fact.language} digunakan di ${country.name}.` },
          ...pickDistinctLanguages(fact.language, others, 2).map(l => ({
            label: l, correct: false, reaction: 'Itu bahasa negara Asia lain.',
          })),
        ]),
      };
  const q4 = curVal
    ? {
        kicker: 'RONDE 4 / 5 · MATA UANG RESMI',
        photo: pPhrase, photoCaption: captionFor(pPhrase),
        prompt: `Mata uang resmi manakah yang sah digunakan saat berbelanja di ${fact.capital}?`,
        options: shuffle([
          { label: curVal, correct: true, reaction: `Tepat! ${curVal} adalah mata uang resmi ${country.name}.` },
          ...shuffle(filterCurrencyDecoys(curVal)).slice(0, 2).map(d => ({ label: d, correct: false, reaction: 'Itu mata uang negara lain. Cek kembali bekal Ekonomi.' })),
        ]),
      }
    : {
        kicker: 'RONDE 4 / 5 · KAWASAN ASIA',
        photo: pCover, photoCaption: captionFor(pCover),
        prompt: `Di sub-kawasan UN M49 manakah ${country.name} berada?`,
        options: shuffle([
          { label: country.region, correct: true, reaction: `Benar! ${country.name} berada di ${country.region}.` },
          ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({ label: r, correct: false, reaction: 'Belum tepat. Periksa posisi negaranya di peta Asia.' })),
        ]),
      };
  const q5 = {
    kicker: 'RONDE 5 / 5 · VERIFIKASI PASPOR',
    photo: pCover, photoCaption: captionFor(pCover),
    prompt: `Konfirmasi identitas resmi ${country.name} sebelum petugas mencap paspormu:`,
    options: shuffle([
      { label: `${fact.capital} · bahasa ${fact.language} · ${country.region}`, correct: true, reaction: `Identitas terverifikasi! Meja stempel paspor ${country.name} resmi terbuka.` },
      { label: `${decoys[0]?.capital || 'Manila'} · bahasa ${decoys[0]?.language || 'Tagalog'} · ${others[0]?.region || 'Asia Tenggara'}`, correct: false, reaction: 'Kombinasi ibu kota dan bahasa itu milik negara Asia lain.' },
      { label: `${decoys[1]?.capital || 'Astana'} · bahasa ${decoys[1]?.language || 'Kazakh'} · ${others[1]?.region || 'Asia Tengah'}`, correct: false, reaction: 'Belum cocok. Periksa ulang ibu kota, bahasa, dan kawasannya.' },
    ]),
  };
  return {
    stopIdx: BOSS_STOP_IDX, kind: 'boss-passport', host: `Petugas Paspor · ${fact.capital}`, photo: pCover, photoCaption: captionFor(pCover),
    questions: [q1, q2, q3, q4, q5], qIdx: 0, qPassed: false, picked: null,
    bowChallenge: bespokeBoss, bowAngle: 12, bowDone: !bespokeBoss, bowFeedback: '',
    verified: false, stamped: false, speaking: false, feedback: '', solved: false,
  };
}

export function buildStopPlayState({ stopIdx, country, pool, basics, caches, timedMode = false }) {
  const fact = ASIA_FACTS[country.id];
  const others = shuffle(pool.filter(c => c.id !== country.id && ASIA_FACTS[c.id]));
  const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
  const geoSub = subjects.find(s => s.id === 'geografi');
  const placeSub = subjects.find(s => s.id === 'tempat');
  const cultureSub = subjects.find(s => s.id === 'budaya');
  const phraseSub = subjects.find(s => s.id === 'frasa');
  const photos = getStopPhotos(country.id, caches);
  const galleryPhotos = caches.cardDataCache.get(country.id)?.photos || [];
  const otherCaptions = collectOtherGalleryCaptions(country.id, caches);
  const otherPlaceTitles = collectOtherPlaceTitles(country.id, caches);
  const captionFor = src => resolvePhotoCaption(country.id, src, caches);
  const ctx = { country, fact, others, pool, basics, geoSub, placeSub, cultureSub, phraseSub, photos, galleryPhotos, otherCaptions, otherPlaceTitles, captionFor };
  const builders = [
    () => ({ stopIdx: 0, kind: 'map', attempts: 0, lastWrong: null, solved: false }),
    () => buildGreetingPlay(ctx), () => buildEtiquettePlay(ctx), () => buildLandmarkPlay(ctx),
    () => buildGalleryPlay(ctx), () => buildCulturePlay(ctx), () => buildPhraseLabPlay(ctx),
    () => buildEconomyPlay(ctx), () => buildRegionPlay(ctx), () => buildBossPlay(ctx),
  ];
  const play = (builders[stopIdx] || builders[BOSS_STOP_IDX])();
  if (Array.isArray(play.beats)) {
    for (const beat of play.beats) {
      if (!beat.photoCaption) beat.photoCaption = captionFor(beat.photo || photos[stopIdx]);
    }
  }
  if (!play.photoCaption && play.photo) play.photoCaption = captionFor(play.photo);
  const meta = createChallengeMeta({ timedMode });
  return Object.assign(meta, play, {
    pocketNote: {
      capital: fact.capital, region: country.region, language: fact.language,
      script: fact.script, reading: fact.reading, meaning: fact.meaning, lang: fact.lang || 'en-US',
      etiquette: trimSentence(fact.etiquette, 148),
      currency: (geoSub?.facts || []).find(f => f?.key === 'mata-uang' || /mata uang|currency/i.test(f?.label || ''))?.value || '',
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
