import { ASIA_FACTS } from './asia-facts.mjs';
import { expeditionCountriesById } from './expedition-data.mjs';

export const NARA_POSES = Object.freeze({
  wave: {
    src: '/landing/media/nara-wave.webp',
    alt: 'Nara melambai menyapa',
    mood: 'Sambutan hangat',
  },
  map: {
    src: '/landing/media/nara-map.webp',
    alt: 'Nara membuka peta ekspedisi',
    mood: 'Siap menjelajah',
  },
  peak: {
    src: '/landing/media/nara-peak.webp',
    alt: 'Nara mengamati dengan teropong',
    mood: 'Penasaran & teliti',
  },
  stamp: {
    src: '/landing/media/nara-stamp.webp',
    alt: 'Nara merayakan cap paspor',
    mood: 'Pencapaian ekspedisi',
  },
});

export function getNaraPose(poseKey = 'wave') {
  return NARA_POSES[poseKey] || NARA_POSES.wave;
}

export function computeExpeditionOverview({
  visitedIds = [],
  conqueredIds = [],
  savedPhraseIds = [],
  langSummary = null,
  minigameSummary = null,
  deskStampsCount = 0,
}) {
  const visitedSet = new Set([...visitedIds, ...conqueredIds]);
  const conqueredSet = new Set(conqueredIds);
  const completedTopics = langSummary?.completedTopics || 0;
  const totalTopics = langSummary?.totalTopics || 36;
  const masteredLanguages = langSummary?.masteredLanguages || 0;
  const litLanterns = minigameSummary?.litCount || 0;
  const totalLanterns = minigameSummary?.totalLanterns || 10;
  const totalStamps = Math.max(deskStampsCount, conqueredSet.size + masteredLanguages);

  return {
    visitedCount: visitedSet.size,
    conqueredCount: conqueredSet.size,
    savedPhraseCount: savedPhraseIds.length,
    completedTopics,
    totalTopics,
    masteredLanguages,
    litLanterns,
    totalLanterns,
    totalStamps,
    stages: {
      atlas: { step: '01', done: visitedSet.size > 0, badge: `${visitedSet.size}/48` },
      desk: { step: '02', done: completedTopics > 0, badge: `${completedTopics}/${totalTopics}` },
      quest: { step: '03', done: conqueredSet.size > 0, badge: `${conqueredSet.size}/48` },
      minigame: { step: '04', done: litLanterns > 0, badge: `${litLanterns}/${totalLanterns}` },
      expedition: { step: '05', done: totalStamps > 0, badge: `${totalStamps} cap` },
    },
  };
}

export function getNextExpeditionAction({
  selectedCountryId = null,
  catalogById = new Map(),
  overview,
  conqueredIds = [],
  visitedIds = [],
}) {
  const activeId = selectedCountryId && (ASIA_FACTS[selectedCountryId] || catalogById.has(selectedCountryId))
    ? selectedCountryId
    : null;
  const activeCountry = activeId ? catalogById.get(activeId) : null;
  const countryName = activeCountry?.name || (activeId === 'IDN' ? 'Indonesia' : activeId === 'JPN' ? 'Jepang' : 'Asia');
  const conqueredSet = new Set(conqueredIds);
  const visitedSet = new Set(visitedIds);

  if (overview.visitedCount === 0) {
    return {
      pose: 'map',
      kicker: 'Tahap 01 · Mulai Ekspedisi',
      title: 'Pilih negara pertamamu di Atlas',
      cta: 'Buka Atlas 3D',
      view: 'atlas',
      countryId: null,
    };
  }

  if (activeId && expeditionCountriesById.has(activeId) && overview.completedTopics < overview.totalTopics) {
    return {
      pose: 'wave',
      kicker: `Tahap 02 · ${countryName}`,
      title: 'Latih sapaan, dialog & Dek SRS',
      cta: 'Masuk Ruang Bahasa',
      view: 'desk',
      countryId: activeId,
    };
  }

  if (activeId && !conqueredSet.has(activeId)) {
    return {
      pose: 'peak',
      kicker: `Tahap 03 · Quest ${countryName}`,
      title: 'Taklukkan 10 pos untuk pin emas',
      cta: 'Main Quest Negara',
      view: 'quest',
      countryId: activeId,
    };
  }

  if (overview.completedTopics === 0) {
    return {
      pose: 'wave',
      kicker: 'Tahap 02 · Ruang Bahasa',
      title: 'Coba 1 dari 12 bahasa Asia',
      cta: 'Buka Ruang Bahasa',
      view: 'desk',
      countryId: 'JPN',
    };
  }

  if (overview.conqueredCount === 0) {
    return {
      pose: 'peak',
      kicker: 'Tahap 03 · Quest 48 Negara',
      title: 'Selesaikan 10 pos di satu negara',
      cta: 'Buka Quest',
      view: 'quest',
      countryId: activeId || [...visitedSet][0] || 'IDN',
    };
  }

  if ((overview.litLanterns || 0) === 0) {
    return {
      pose: 'peak',
      kicker: 'Tahap 04 · Pulau Festival 3D',
      title: 'Jelajahi kepulauan 3D & 5 mini-game',
      cta: 'Masuk Pulau 3D',
      view: 'minigame',
      countryId: null,
    };
  }

  return {
    pose: 'stamp',
    kicker: `Tahap 05 · ${overview.totalStamps} Cap Terkumpul`,
    title: 'Buka Meja 3D & unduh Paspor PNG',
    cta: 'Buka Meja 3D',
    view: 'expedition',
    countryId: activeId || [...conqueredSet][0] || 'IDN',
  };
}

export function getAtlasNaraMood({
  selectedCountry = null,
  isConquered = false,
  justSurprised = false,
  isPoster = false,
}) {
  if (isPoster) return { pose: 'peak', tone: 'curious' };
  if (selectedCountry && isConquered) return { pose: 'stamp', tone: 'celebrate' };
  if (selectedCountry && justSurprised) return { pose: 'peak', tone: 'discover' };
  if (selectedCountry) return { pose: 'wave', tone: 'greet' };
  return { pose: 'map', tone: 'explore' };
}
