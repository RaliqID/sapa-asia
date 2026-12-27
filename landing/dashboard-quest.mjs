import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { mountAtlas2D } from './atlas-2d.mjs';
import { countrySlug } from './profile/slug.mjs';
import { animateOdometer, bindStampHold, bindSwipeCard, formatCoordinates } from './quest-tactile.mjs';
import {
  DAILY_CHALLENGE_XP,
  buildDailySession,
  computeNextDailyStreak,
  formatIndonesianDate,
  renderDailyView,
} from './quest-daily.mjs';
import {
  PANORAMA_EDGES,
  PANORAMA_H,
  PANORAMA_POINTS,
  PANORAMA_W,
  attachZoomPanoramaController,
  buildPanoramicRoadsSvg,
  buildRoadCruiserHtml,
  getCountrySceneryTheme,
  getMaxUnlockedStopIdx,
  getSceneryThemeLabel,
  getThemePanoramaPoints,
} from './quest-scenery.mjs';

const QUEST_STORAGE_PREFIX = 'sapa-asia.quest.v1.';
const TOTAL_STOPS = 10;
const BOSS_STOP_IDX = TOTAL_STOPS - 1;
const XP_PER_STOP = 15;
const XP_FLAWLESS_BONUS = 5;
const XP_COUNTRY_BONUS = 80;
const DAILY_QUEST_GOAL = 3; // 3 pos ekspedisi selesai per hari (realistis untuk 1 sesi)

const REGION_FILTERS = ['Semua', 'Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];

const COUNTRY_RANKS = [
  'Pendatang Baru',
  'Pelancong Awal',
  'Penjelajah Kota',
  'Tamu Santun',
  'Pemerhati Budaya',
  'Juru Peta',
  'Navigator Asia',
  'Duta Budaya',
];

// Panoramic Landscape Expedition Skill Tree (1320 x 440, Left -> Right)
const TREE_W = PANORAMA_W;
const TREE_H = PANORAMA_H;
const TRAIL_POINTS = PANORAMA_POINTS;
const TREE_EDGES = PANORAMA_EDGES;

// Curated stop photos for Japan (all other 47 countries load their 4 real WebP photos from /landing/profile/data/<ISO>.json)
const COUNTRY_STOP_PHOTOS = {
  JPN: [
    '/landing/profile/photos/JPN/portal-fuji.webp',
    '/landing/profile/photos/JPN/portal-kaminarimon.webp',
    '/landing/profile/photos/JPN/ramen-counter.webp',
    '/landing/profile/photos/JPN/portal-kyoto.webp',
    '/landing/profile/photos/JPN/ojigi-etiquette.webp',
  ],
};

// Bespoke inline SVG icons (zero emoji)
const SVG_PLAY = `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6.2 4.3 15.6 10l-9.4 5.7V4.3Z"/></svg>`;
const SVG_CHECK = `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.2 8.4 3.1 3.1 6.5-6.8"/></svg>`;
const SVG_STAR = `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="m10 2.3 2.3 4.8 5.2.7-3.8 3.7.9 5.2L10 14.2l-4.6 2.5.9-5.2-3.8-3.7 5.2-.7L10 2.3Z"/></svg>`;
const SVG_STAR_OUTLINE = `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m10 2.6 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L10 2.6Z"/></svg>`;
const SVG_CHEVRON = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>`;
const SVG_BACK = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 5 7.5 10l5 5"/></svg>`;
const SVG_SHUFFLE = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h3.2c1.2 0 2.2.6 2.8 1.6l2 3.2c.6 1 1.6 1.6 2.8 1.6H17"/><path d="m14.5 9.8 2.5 2.6-2.5 2.6"/><path d="M3 14h3.2c.9 0 1.7-.4 2.3-1"/><path d="M11.6 7.4c.6-.8 1.4-1.4 2.4-1.4H17"/><path d="m14.5 3.4 2.5 2.6-2.5 2.6"/></svg>`;
const SVG_BOOK = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 4.5h5a2.5 2.5 0 0 1 2.5 2.5v9a2 2 0 0 0-2-2H3.5v-9.5Zm13 0h-5a2.5 2.5 0 0 0-2.5 2.5v9a2 2 0 0 1 2-2h5.5v-9.5Z"/></svg>`;
const SVG_SEARCH = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m16.5 16.5-3.4-3.4"/></svg>`;
const SVG_CLOSE = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9"/></svg>`;
const SVG_PIN = `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17s5-4.7 5-8.6A5 5 0 0 0 5 8.4C5 12.3 10 17 10 17Z"/><circle cx="10" cy="8.4" r="1.7"/></svg>`;
const SVG_WAVE = `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v0m3-4v8m3-6v4m3-5v6m3-3v0"/></svg>`;
const SVG_HAND = `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.4c2.3 2.5 3.5 5.4 3.5 8.3a3.5 3.5 0 0 1-7 0c0-2.9 1.2-5.8 3.5-8.3Z"/><path d="M10 5v10"/></svg>`;
const SVG_COMPASS = `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><polygon points="13,7 11.2,11.2 7,13 8.8,8.8" fill="currentColor" stroke="none"/></svg>`;
const SVG_STAMP = `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><circle cx="10" cy="10" r="4" stroke-dasharray="2 2"/></svg>`;
const SVG_LOCK = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/></svg>`;
const SVG_ARROW_R = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10h10m0 0-4-4m4 4-4 4"/></svg>`;
const SVG_PLUS = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11"/></svg>`;
const SVG_MINUS = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 10h11"/></svg>`;
const SVG_RESET = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10a5.5 5.5 0 1 0 1.4-3.7"/><path d="M4.5 4.2v3.2h3.2"/></svg>`;
const SVG_HEART_FULL = `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M10 16.8s-6.2-3.9-6.2-8.4A3.6 3.6 0 0 1 10 5.7a3.6 3.6 0 0 1 6.2 2.7c0 4.5-6.2 8.4-6.2 8.4Z"/></svg>`;
const SVG_HEART_EMPTY = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M10 16.8s-6.2-3.9-6.2-8.4A3.6 3.6 0 0 1 10 5.7a3.6 3.6 0 0 1 6.2 2.7c0 4.5-6.2 8.4-6.2 8.4Z"/></svg>`;
const SVG_GLOBE = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><path d="M2.8 10h14.4M10 2.8a11 11 0 0 1 0 14.4m0-14.4a11 11 0 0 0 0 14.4"/></svg>`;

// Silent UI SFX stub (no synthetic click beeps; spoken phrase pronunciation uses Web Speech API separately)
function createSfxEngine() {
  const noop = () => {};
  return { tick: noop, snap: noop, dialTick: noop, chimeSoft: noop, clink: noop, correct: noop, wrong: noop, stamp: noop };
}

// ---- Real Geographic Distance & Bearing ----
function haversineKm(lon1, lat1, lon2, lat2) {
  const R = 6371;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function compassBearing(lon1, lat1, lon2, lat2) {
  const toRad = d => (d * Math.PI) / 180;
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2))
    - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const dirs = [
    { label: 'Utara', angle: 0 },
    { label: 'Timur Laut', angle: 45 },
    { label: 'Timur', angle: 90 },
    { label: 'Tenggara', angle: 135 },
    { label: 'Selatan', angle: 180 },
    { label: 'Barat Daya', angle: 225 },
    { label: 'Barat', angle: 270 },
    { label: 'Barat Laut', angle: 315 },
  ];
  return { deg: Math.round(deg), ...dirs[Math.round(deg / 45) % 8] };
}

// ---- 7 Flagship Hands-On Interactive Etiquette Mini-Games ----
const BESPOKE_ETIQUETTE = {
  JPN: {
    kind: 'chopsticks',
    host: 'Koki Kenji · Kedai Ramen Asakusa',
    photo: '/landing/profile/photos/JPN/ramen-counter.webp',
    prompt: 'Ramen hangatmu baru habis. Pilih posisi meletakkan sumpit yang paling santun:',
    zones: [
      {
        id: 'hashioki',
        label: 'Sandaran keramik (Hashioki)',
        sub: 'Sejajar rapi di samping mangkuk',
        best: true,
        reaction: 'Koki Kenji tersenyum lebar: meletakkan sumpit sejajar di hashioki tanda hormat pada makanan.',
      },
      {
        id: 'upright',
        label: 'Tancapkan tegak di nasi',
        sub: 'Berdiri lurus di tengah mangkuk',
        best: false,
        reaction: 'Koki Kenji sigap menyodorkan hashioki: sumpit berdiri hanya dipakai pada ritual duka.',
      },
      {
        id: 'crossed',
        label: 'Silangkan di atas mangkuk',
        sub: 'Membentuk tanda silang X',
        best: false,
        reaction: 'Sumpit menyilang (chigai-bashi) dianggap kurang santun. Selalu sejajarkan di sandaran keramik.',
      },
    ],
  },
  SAU: {
    kind: 'cup-shake',
    host: 'Tuan Tariq · Majelis Tamu AlUla',
    photo: '/landing/media/countries/SAU.webp',
    prompt: 'Kamu sudah menikmati dua cangkir kopi qahwa. Lakukan isyarat sopan bahwa kamu sudah cukup:',
    reactionBest: 'Tuan Tariq tersenyum penuh hormat: menggoyangkan cangkir finjan 3 kali menandakan tamu puas.',
    reactionFlip: 'Jangan dibalik ya: cukup goyangkan cangkir finjan perlahan dengan tangan kanan.',
    reactionLeft: 'Gunakan tangan kanan lalu goyangkan cangkir perlahan agar tuan rumah tahu kamu sudah cukup.',
  },
  THA: {
    kind: 'wai-height',
    host: 'Pemandu Somchai · Wat Arun, Bangkok',
    photo: '/landing/media/countries/THA.webp',
    prompt: 'Pemandu senior menyambutmu dengan salam Wai. Pilih tinggi posisi telapak tangan yang tepat:',
    levels: [
      { id: 'waist', label: 'Setinggi perut (terlalu rendah)', best: false, reaction: 'Angkat sedikit lebih tinggi ya agar penghormatan kepada senior terasa hangat.' },
      { id: 'chin', label: 'Ujung jari di dagu atau hidung', best: true, reaction: 'Somchai membalas Wai cerah: setinggi dagu atau hidung adalah posisi paling santun untuk senior.' },
      { id: 'forehead', label: 'Di atas dahi (khusus biksu / altar)', best: false, reaction: 'Terlalu tinggi: posisi dahi dikhususkan untuk menghormati biksu atau altar kuil.' },
    ],
  },
  IDN: {
    kind: 'two-step-action',
    host: 'Ibu Sari · Rumah Joglo Yogyakarta',
    photo: '/landing/profile/photos/IDN/malioboro.webp',
    steps: [
      {
        badge: 'LANGKAH 1 / 2 · TERAS RUMAH',
        prompt: 'Kamu tiba di depan pintu rumah keluarga Jawa dan melihat rak sandal rapi di teras.',
        actions: [
          { id: 'shoes-off', label: 'Lepas sepatu di teras + ucap permisi', best: true, reaction: 'Ibu Sari tersenyum hangat: melepas alas kaki menjaga kebersihan rumah tuan rumah.' },
          { id: 'shoes-on', label: 'Masuk langsung memakai sepatu luar', best: false, reaction: 'Sebaiknya lepas alas kaki di teras dulu sebelum melangkah masuk.' },
        ],
      },
      {
        badge: 'LANGKAH 2 / 2 · JAMUAN TEH',
        prompt: 'Tuan rumah menyodorkan gelas teh hangat dan kue tradisional tepat di hadapanmu.',
        actions: [
          { id: 'right-hand', label: 'Terima memakai tangan kanan sambil tersenyum', best: true, reaction: 'Sempurna! Tangan kanan selalu diutamakan saat memberi dan menerima jamuan di Nusantara.' },
          { id: 'left-hand', label: 'Raih cepat memakai tangan kiri saja', best: false, reaction: 'Di Indonesia, gunakan tangan kanan untuk menunjukkan rasa hormat saat menerima pemberian.' },
        ],
      },
    ],
  },
  KOR: {
    kind: 'two-step-action',
    host: 'Nenek Min · Rumah Hanok Bukchon',
    photo: '/landing/profile/photos/KOR/bukchon.webp',
    steps: [
      {
        badge: 'LANGKAH 1 / 2 · TERIMA TEH',
        prompt: 'Nenek Min menyuguhkan cangkir teh jelai hangat dengan kedua tangannya.',
        actions: [
          { id: 'two-hands', label: 'Terima cangkir dengan dua tangan', best: true, reaction: 'Nenek Min tersenyum bangga: menerima pemberian senior dengan dua tangan sangat dihormati di Korea.' },
          { id: 'one-hand', label: 'Ambil santai pakai satu tangan', best: false, reaction: 'Untuk yang lebih tua, selalu pakai dua tangan atau sangga siku kanan dengan tangan kiri.' },
        ],
      },
      {
        badge: 'LANGKAH 2 / 2 · KERETA SEOUL',
        prompt: 'Di kereta bawah tanah Seoul yang agak sepi, kamu melihat kursi prioritas merah muda kosong.',
        actions: [
          { id: 'keep-free', label: 'Biarkan kosong untuk penumpang prioritas', best: true, reaction: 'Teladan! Kursi prioritas di Seoul dijaga sangat ketat bahkan saat gerbong lengang.' },
          { id: 'sit-anyway', label: 'Duduk saja mumpung belum ada yang naik', best: false, reaction: 'Warga Korea selalu membiarkan kursi prioritas tetap kosong untuk lansia dan ibu hamil.' },
        ],
      },
    ],
  },
  CHN: {
    kind: 'two-step-action',
    host: 'Tuan Wei · Kedai Teh Beijing',
    photo: '/landing/profile/photos/CHN/gerbang-harmoni.webp',
    steps: [
      {
        badge: 'LANGKAH 1 / 2 · KARTU NAMA',
        prompt: 'Rekan lokal menyerahkan kartu nama dan bingkisan teh melati kepadamu.',
        actions: [
          { id: 'both-hands', label: 'Terima dengan kedua tangan dan baca sejenak', best: true, reaction: 'Tuan Wei mengangguk hormat: menerima dengan dua tangan dan melirik isi kartu menunjukkan penghargaan.' },
          { id: 'pocket-fast', label: 'Ambil satu tangan lalu langsung masuk saku', best: false, reaction: 'Di China, serahkan dan terima kartu nama atau hadiah memakai kedua tangan.' },
        ],
      },
      {
        badge: 'LANGKAH 2 / 2 · JAMUAN TEH',
        prompt: 'Tuan rumah menuangkan teh hangat ke cangkirmu. Bagaimana cara berterima kasih tanpa memotong obrolan?',
        actions: [
          { id: 'finger-tap', label: 'Ketuk meja pelan dengan dua jari (Kou Shou Li)', best: true, reaction: 'Keren banget! Mengetuk meja dua kali dengan jari adalah isyarat terima kasih klasik saat dituangi teh.' },
          { id: 'wave-stop', label: 'Tutup atas cangkir dengan telapak tangan', best: false, reaction: 'Cukup ketuk meja pelan dengan dua jari sambil tersenyum untuk berterima kasih.' },
        ],
      },
    ],
  },
  IND: {
    kind: 'two-step-action',
    host: 'Ibu Priya · Halaman Rumah Jaipur',
    photo: '/landing/media/countries/IND.webp',
    steps: [
      {
        badge: 'LANGKAH 1 / 2 · SAPAAN TAMU',
        prompt: 'Keluarga tuan rumah menyambutmu di gerbang dengan mengatupkan kedua telapak tangan.',
        actions: [
          { id: 'namaste', label: 'Katupkan tangan di dada sambil ucap Namaste', best: true, reaction: 'Ibu Priya tersenyum hangat: salam Namaste penuh rasa hormat dan keakraban.' },
          { id: 'shoes-in', label: 'Langsung melangkah masuk kuil keluarga tanpa salam', best: false, reaction: 'Membalas Namaste dan melepas alas kaki sebelum masuk rumah selalu membuat tuan rumah senang.' },
        ],
      },
      {
        badge: 'LANGKAH 2 / 2 · SAJIAN MAKAN',
        prompt: 'Roti naan hangat dan manisan tradisional dihidangkan di piring bersama.',
        actions: [
          { id: 'right-only', label: 'Ambil dan makan menggunakan tangan kanan', best: true, reaction: 'Tepat sekali! Tangan kanan digunakan saat makan dan menerima hidangan di India.' },
          { id: 'left-eat', label: 'Ambil makanan menggunakan tangan kiri', best: false, reaction: 'Dalam tradisi setempat, tangan kanan selalu dipakai untuk menyantap dan menerima makanan.' },
        ],
      },
    ],
  },
};

// ---- Bespoke Boss Encounters (Pos 5) ----
const BESPOKE_BOSS = {
  JPN: {
    kind: 'bow',
    host: 'Pengurus Kuil Sato · Gerbang Senso-ji',
    photo: '/landing/profile/photos/JPN/ojigi-etiquette.webp',
    prompt: 'Ujian akhir: Pengurus kuil senior menyambutmu. Atur sudut membungkuk (Ojigi) ke tingkat formal Keirei (sekitar 30°):',
    minAngle: 25,
    maxAngle: 36,
    reactionBest: 'Tuan Sato membalas bungkukan 30°: Keirei yang anggun! Paspor Jepangmu siap dicap.',
    reactionLow: 'Masih terlalu dangkal (Eshaku ~15° untuk sapaan santai). Coba tarik mendekati 30°.',
    reactionHigh: 'Terlalu dalam (Saikeirei ~45° untuk maaf besar). Coba sedikit lebih tegak di sekitar 30°.',
  },
};

// ---- Realistic Etiquette Contrasts for Rapid True/False Cards (All 48 Countries) ----
const REALISTIC_TABOOS = [
  'Masuk ke ruang keluarga atau rumah ibadah setempat tanpa melepas alas kaki meski tuan rumah melepasnya.',
  'Menyerahkan uang atau menerima hidangan tuan rumah menggunakan tangan kiri secara terburu-buru.',
  'Menunjuk langsung wajah warga senior dengan jari telunjuk sambil berbicara dengan suara lantang.',
  'Mengambil foto warga atau ruang doa setempat dari jarak dekat tanpa meminta izin terlebih dahulu.',
  'Menolak jamuan sambutan pertama dengan wajah masam tanpa mengucapkan terima kasih.',
];

// ---- Distinct Meaning Decoys ----
const DISTINCT_MEANING_DECOYS = [
  'Terima kasih banyak',
  'Sampai jumpa besok',
  'Permisi, di mana stasiun?',
  'Selamat malam semua',
  'Maaf, saya tersesat',
  'Silakan duduk dulu',
];

function pickDistinctDecoys(realMeaning, poolFacts, count = 2) {
  const realNorm = String(realMeaning || '').toLowerCase();
  const realTokens = realNorm.split(/[^a-z]+/).filter(w => w.length >= 4);
  const overlaps = text => {
    const t = String(text || '').toLowerCase();
    if (!t || t === realNorm) return true;
    return realTokens.some(tok => t.includes(tok));
  };
  const chosen = [];
  for (const f of poolFacts) {
    if (chosen.length >= count) break;
    const m = f?.meaning;
    if (m && !overlaps(m) && !chosen.includes(m)) chosen.push(m);
  }
  for (const fallback of DISTINCT_MEANING_DECOYS) {
    if (chosen.length >= count) break;
    if (!overlaps(fallback) && !chosen.includes(fallback)) chosen.push(fallback);
  }
  return chosen;
}

// ---- Split Reading Into Tactile Word/Syllable Tiles for Pos 02 Phase B ----
function splitGreetingTiles(reading) {
  // Take first variant if there is a slash ("Nomoshkar / Salām")
  const primary = String(reading || 'Halo').split('/')[0].trim();
  const words = primary.split(/\s+/).filter(Boolean);
  let parts = [];
  if (words.length >= 2 && words.length <= 4) {
    parts = words;
  } else if (primary.includes('-')) {
    parts = primary.split('-').filter(Boolean);
  } else {
    // Split single word cleanly into 3 tactile syllables
    const clean = primary;
    if (clean.length <= 4) {
      parts = [clean.slice(0, 2), clean.slice(2)].filter(Boolean);
    } else {
      const size = Math.ceil(clean.length / 3);
      for (let i = 0; i < clean.length; i += size) {
        parts.push(clean.slice(i, i + size));
      }
    }
  }
  // Keep 2..4 clean tiles
  if (parts.length > 4) {
    parts = [parts[0], parts[1], parts[2], parts.slice(3).join(' ')];
  }
  return parts;
}

// ---- Helpers & Persistence ----
function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function trimSentence(text, maxLen = 114) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).replace(/\s+\S*$/, '')}...`;
}

function storageKey(userId) {
  return `${QUEST_STORAGE_PREFIX}${userId || 'guest'}`;
}

function readQuestStore(userId) {
  const today = localDateKey();
  try {
    const raw = JSON.parse(localStorage.getItem(storageKey(userId)) || '{}');
    const daily = raw?.daily && typeof raw.daily === 'object' ? raw.daily : {};
    const dailyStops = raw?.dailyStops && typeof raw.dailyStops === 'object' ? raw.dailyStops : {};
    const todayCompleted = Array.isArray(daily[today]) ? daily[today] : [];
    const todayStops = Array.isArray(dailyStops[today]) ? dailyStops[today] : [];
    const conquered = Array.isArray(raw?.conquered)
      ? raw.conquered
      : [...new Set(Object.values(daily).flat().filter(id => /^[A-Z]{3}$/.test(id)))];
    const stars = raw?.stars && typeof raw.stars === 'object' ? raw.stars : {};
    const flawless = raw?.flawless && typeof raw.flawless === 'object' ? raw.flawless : {};
    for (const cid of conquered) {
      if (!Array.isArray(stars[cid]) || stars[cid].length < TOTAL_STOPS) {
        stars[cid] = [0, 1, 2, 3, 4, 5, 6];
      }
    }
    const totalXp = Number.isFinite(raw?.totalXp) ? raw.totalXp : 0;
    const totalRuns = Number.isFinite(raw?.totalRuns) ? raw.totalRuns : 0;
    const lastCountryId = typeof raw?.lastCountryId === 'string' && /^[A-Z]{3}$/.test(raw.lastCountryId)
      ? raw.lastCountryId
      : null;
    const rawDc = raw?.dailyChallenge && typeof raw.dailyChallenge === 'object' ? raw.dailyChallenge : {};
    const dailyChallenge = {
      dateKey: typeof rawDc.dateKey === 'string' ? rawDc.dateKey : '',
      completed: Boolean(rawDc.completed && rawDc.dateKey === today),
      score: Number.isFinite(rawDc.score) ? rawDc.score : 0,
      streak: Number.isFinite(rawDc.streak) ? rawDc.streak : 0,
      lastCompletedDate: typeof rawDc.lastCompletedDate === 'string' ? rawDc.lastCompletedDate : '',
    };
    return {
      daily,
      dailyStops,
      today,
      todayCompleted,
      todayStops,
      conquered,
      stars,
      flawless,
      totalXp,
      totalRuns,
      lastCountryId,
      dailyChallenge,
    };
  } catch {
    return {
      daily: {},
      dailyStops: {},
      today,
      todayCompleted: [],
      todayStops: [],
      conquered: [],
      stars: {},
      flawless: {},
      totalXp: 0,
      totalRuns: 0,
      lastCountryId: null,
      dailyChallenge: { dateKey: '', completed: false, score: 0, streak: 0, lastCompletedDate: '' },
    };
  }
}

function writeQuestStore(userId, store) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({
      daily: store.daily,
      dailyStops: store.dailyStops,
      conquered: store.conquered,
      stars: store.stars,
      flawless: store.flawless,
      totalXp: store.totalXp,
      totalRuns: store.totalRuns,
      lastCountryId: store.lastCountryId || null,
      dailyChallenge: store.dailyChallenge || null,
    }));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function getQuestBonusXp(userId) {
  return readQuestStore(userId).totalXp;
}

export function getQuestConqueredIds(userId) {
  return readQuestStore(userId).conquered;
}

export function resetQuestState(userId) {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function playSpeechWithRate(text, lang, rate, fallbackSpeak) {
  if (!text) return;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang || 'en-US';
      utter.rate = Number(rate) || 0.96;
      const voices = synth.getVoices?.() || [];
      const exact = utter.lang.toLowerCase();
      const base = exact.split('-')[0];
      const match = voices.find(v => v.lang?.toLowerCase() === exact)
        ?? voices.find(v => v.lang?.toLowerCase().startsWith(base + '-'))
        ?? voices.find(v => v.lang?.toLowerCase() === base);
      if (match) utter.voice = match;
      synth.speak(utter);
      return;
    } catch {
      // Fall through to dashboard speak helper.
    }
  }
  if (typeof fallbackSpeak === 'function') fallbackSpeak(text, lang);
}

function hasSystemVoice(langCode) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const voices = window.speechSynthesis.getVoices?.() || [];
  if (!voices.length) return true; // Voices may still be loading; assume available
  const prefix = String(langCode || '').split('-')[0].toLowerCase();
  return voices.some(v => (v.lang || '').toLowerCase().startsWith(prefix));
}

// =========================================================================
// MAIN QUEST CONTROLLER — LOBI 48 NEGARA + JALUR 5 POS INTERAKTIF
// =========================================================================
export function createDashboardQuest({
  root,
  getUserId,
  getCatalog,
  getSelectedCountryId,
  speak,
  onXpEarned,
  onOpenCountryInAtlas,
  onOpenBasics,
  onOpenDesk,
  onStartTour,
}) {
  if (!root) {
    return {
      render() {},
      openCountry() {},
      getSummary: () => ({ completedToday: 0, totalMissions: DAILY_QUEST_GOAL, totalXp: 0 }),
      destroy() {},
    };
  }

  const sfx = createSfxEngine();
  let fallbackCatalog = [];
  let catalogLoading = false;
  let catalogError = '';
  let activeMapCleanup = null;
  let activeDiorama = null;
  let speakTimer = 0;

  // Cache 4 real landmark photos + captions per country from /landing/profile/data/<ISO>.json
  const cardDataCache = new Map();
  const cardPending = new Map();
  // Cache real Basics packages (currency, heritage, culture, second phrase) for all 48 countries
  const basicsDataCache = new Map();
  const basicsPending = new Map();

  const CURRENCY_DECOYS = [
    'Yen Jepang (JPY)',
    'Won Korea Selatan (KRW)',
    'Baht Thailand (THB)',
    'Riyal Arab Saudi (SAR)',
    'Rupee India (INR)',
    'Tenge Kazakhstan (KZT)',
    'Som Uzbekistan (UZS)',
    'Dirham Uni Emirat Arab (AED)',
    'Dinar Yordania (JOD)',
    'Dong Vietnam (VND)',
    'Lira Turki (TRY)',
    'Rial Oman (OMR)',
    'Rupiah Indonesia (IDR)',
    'Ringgit Malaysia (MYR)',
  ];

  const CULTURE_TITLE_DECOYS = [
    'Upacara teh tradisional di paviliun kayu',
    'Seni kaligrafi gulungan sutra klasik',
    'Pasar rempah beratap lengkung batu bata',
    'Arsitektur benteng bukit jalur perdagangan kuno',
    'Tenun ikat bermotif geometris pegunungan',
    'Taman batu minimalis di pelataran kuil',
  ];

  const state = {
    screen: 'lobby', // 'lobby' | 'arrival' | 'trail' | 'daily'
    countryId: 'JPN',
    syncedInitial: false,
    arrivedCountries: new Set(),
    dossierTab: 'geo', // 'geo' | 'lang' | 'culture'
    materialDrawerOpen: false,
    treeAnimatedKey: '',
    lobbyRegion: 'Semua',
    lobbyQuery: '',
    pickerOpen: false,
    pickerRegion: 'Semua',
    pickerQuery: '',
    selectedStopIdx: 0,
    activePlay: null,
    activeDaily: null,
    justCelebrated: null,
    celebrationModal: null, // { countryId, countryName, xp, rank }
    rouletteRunning: false,
    lockedNotice: '',
    animKind: 'none', // 'none' | 'stage' | 'step'
    animKey: 0,
  };

  function markAnim(kind) {
    state.animKind = kind;
    state.animKey += 1;
  }

  function getPool() {
    const raw = typeof getCatalog === 'function' ? getCatalog() : [];
    const source = Array.isArray(raw) && raw.length ? raw : fallbackCatalog;
    return source
      .filter(item => item?.id && ASIA_FACTS[item.id])
      .map(item => ({
        id: item.id,
        name: item.name,
        region: item.region || 'Asia',
        lon: Number.isFinite(item.lon) ? item.lon : item.labelCoordinates?.[0],
        lat: Number.isFinite(item.lat) ? item.lat : item.labelCoordinates?.[1],
      }));
  }

  async function ensureFallbackCatalog() {
    if (getPool().length || catalogLoading) return;
    catalogLoading = true;
    catalogError = '';
    render();
    try {
      const res = await fetch('/assets/geo/country-catalog.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (Array.isArray(data?.countries)) fallbackCatalog = data.countries;
      else if (Array.isArray(data)) fallbackCatalog = data;
    } catch {
      catalogError = 'Gagal memuat katalog 48 negara Asia. Periksa koneksi lalu coba lagi.';
    } finally {
      catalogLoading = false;
      render();
    }
  }

  function ensureCountryBasicsData(countryId) {
    if (!countryId) return Promise.resolve(null);
    if (basicsDataCache.has(countryId)) return Promise.resolve(basicsDataCache.get(countryId));
    if (basicsPending.has(countryId)) return basicsPending.get(countryId);
    const req = fetch(`/landing/profile/basics/${countryId}.json`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        const parsed = data && Array.isArray(data.subjects) ? data : null;
        basicsDataCache.set(countryId, parsed);
        if (state.countryId === countryId && state.screen === 'trail' && !state.activePlay) {
          render();
        }
        return parsed;
      })
      .catch(() => {
        basicsDataCache.set(countryId, null);
        return null;
      })
      .finally(() => basicsPending.delete(countryId));
    basicsPending.set(countryId, req);
    return req;
  }

  function ensureCountryCardData(countryId) {
    if (!countryId) return Promise.resolve(null);
    void ensureCountryBasicsData(countryId);
    if (cardDataCache.has(countryId) && !cardDataCache.get(countryId).loading) {
      return Promise.resolve(cardDataCache.get(countryId));
    }
    if (cardPending.has(countryId)) return cardPending.get(countryId);
    cardDataCache.set(countryId, { loading: true, photos: [] });
    const req = fetch(`/landing/profile/data/${countryId}.json`)
      .then(r => (r.ok ? r.json() : null))
      .then(card => {
        const photos = Array.isArray(card?.photos)
          ? card.photos.filter(p => typeof p?.src === 'string' && p.src.startsWith('/landing/profile/'))
          : [];
        const result = { loading: false, photos };
        cardDataCache.set(countryId, result);
        if (state.countryId === countryId && state.screen === 'trail' && !state.activePlay) {
          render();
        }
        return result;
      })
      .catch(() => {
        const result = { loading: false, photos: [] };
        cardDataCache.set(countryId, result);
        return result;
      })
      .finally(() => cardPending.delete(countryId));
    cardPending.set(countryId, req);
    return req;
  }

  function getStopPhotos(countryId) {
    if (COUNTRY_STOP_PHOTOS[countryId]) {
      const jp = COUNTRY_STOP_PHOTOS[countryId];
      const base = [
        jp[0], jp[1], jp[2], jp[3],
        '/landing/profile/photos/JPN/senso-ji.webp',
        '/landing/profile/photos/JPN/sumida.webp',
        jp[1], jp[3], jp[0], jp[4],
      ];
      return base;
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
      hero,
      cached[0]?.src || hero,
      cached[1]?.src || culturePhoto || hero,
      placePhoto || cached[2]?.src || cached[0]?.src || hero,
      cached[2]?.src || cached[1]?.src || hero,
      culturePhoto || cached[1]?.src || cached[0]?.src || hero,
      cached[0]?.src || placePhoto || hero,
      cached[3]?.src || cached[0]?.src || hero,
      cached[3]?.src || hero,
      cached[3]?.src || cached[2]?.src || hero,
    ];
  }

  function buildCountryStops(country) {
    const fact = ASIA_FACTS[country.id];
    const photos = getStopPhotos(country.id);
    const basics = basicsDataCache.get(country.id);
    const placeSub = basics?.subjects?.find(s => s.id === 'tempat');
    const cultureSub = basics?.subjects?.find(s => s.id === 'budaya');
    const geoSub = basics?.subjects?.find(s => s.id === 'geografi');
    const currencyFact = (geoSub?.facts || []).find(f => /mata uang/i.test(f.label));
    return [
      { idx: 0, id: 'map', num: '01', title: 'Mendarat di Peta', sub: `Temukan ${country.name}`, icon: SVG_PIN, photo: photos[0], xp: XP_PER_STOP },
      { idx: 1, id: 'greeting', num: '02', title: 'Studio Sapaan', sub: fact?.reading || 'Dengar & susun', icon: SVG_WAVE, photo: photos[1], xp: XP_PER_STOP },
      { idx: 2, id: 'etiquette', num: '03', title: 'Praktik Etika', sub: 'Tata krama lokal', icon: SVG_HAND, photo: photos[2], xp: XP_PER_STOP },
      { idx: 3, id: 'landmark', num: '04', title: 'Destinasi Ikonik', sub: placeSub?.location?.name || fact?.capital || country.name, icon: SVG_COMPASS, photo: photos[3], xp: XP_PER_STOP },
      { idx: 4, id: 'gallery', num: '05', title: 'Galeri Fotografi', sub: `Jejak visual ${country.name}`, icon: SVG_SEARCH, photo: photos[4], xp: XP_PER_STOP },
      { idx: 5, id: 'culture', num: '06', title: 'Warisan Budaya', sub: cultureSub?.title || 'Tradisi lokal', icon: SVG_BOOK, photo: photos[5], xp: XP_PER_STOP },
      { idx: 6, id: 'phrase-lab', num: '07', title: 'Bahasa & Percakapan', sub: `Aksara ${fact?.language || country.name}`, icon: SVG_WAVE, photo: photos[6], xp: XP_PER_STOP },
      { idx: 7, id: 'economy', num: '08', title: 'Ekonomi & Mata Uang', sub: currencyFact?.value || fact?.capital || 'Transaksi lokal', icon: SVG_STAR, photo: photos[7], xp: XP_PER_STOP },
      { idx: 8, id: 'region', num: '09', title: 'Wawasan Wilayah', sub: `Kompas ${country.region}`, icon: SVG_GLOBE, photo: photos[8], xp: XP_PER_STOP },
      { idx: 9, id: 'boss', num: '10', title: 'Ujian Cap Paspor', sub: `Tuntaskan ${BOSS_STOP_IDX} pos dulu`, icon: SVG_STAMP, photo: photos[9], xp: XP_COUNTRY_BONUS },
    ];
  }

  function currentUserId() {
    return typeof getUserId === 'function' ? getUserId() : 'guest';
  }

  function getSummary() {
    const store = readQuestStore(currentUserId());
    const stopsToday = Math.max(store.todayStops.length, store.todayCompleted.length * TOTAL_STOPS);
    return {
      completedToday: Math.min(DAILY_QUEST_GOAL, stopsToday),
      totalMissions: DAILY_QUEST_GOAL,
      totalXp: store.totalXp,
      conquered: store.conquered,
    };
  }

  function getActiveCountry(pool) {
    return pool.find(c => c.id === state.countryId) || pool.find(c => c.id === 'JPN') || pool[0];
  }

  function getCountryStars(store, countryId) {
    const arr = Array.isArray(store.stars[countryId]) ? store.stars[countryId] : [];
    return [...new Set(arr.filter(n => Number.isInteger(n) && n >= 0 && n < TOTAL_STOPS))].sort((a, b) => a - b);
  }

  function isBossUnlocked(doneStars) {
    for (let i = 0; i < BOSS_STOP_IDX; i++) {
      if (!doneStars.includes(i)) return false;
    }
    return true;
  }

  function getNextStopIdx(doneStars) {
    for (let i = 0; i < BOSS_STOP_IDX; i++) {
      if (!doneStars.includes(i)) return i;
    }
    return BOSS_STOP_IDX;
  }

  function selectCountry(countryId, pool, { skipArrival = false } = {}) {
    if (!pool.some(c => c.id === countryId)) return;
    state.countryId = countryId;
    state.activePlay = null;
    state.activeDaily = null;
    state.materialDrawerOpen = false;
    state.justCelebrated = null;
    state.celebrationModal = null;
    state.lockedNotice = '';
    ensureCountryCardData(countryId);
    const uid = currentUserId();
    const store = readQuestStore(uid);
    store.lastCountryId = countryId;
    writeQuestStore(uid, store);
    const done = getCountryStars(store, countryId);
    state.selectedStopIdx = getNextStopIdx(done);
    const showArrival = !skipArrival && !state.arrivedCountries.has(countryId);
    state.arrivedCountries.add(countryId);
    state.screen = showArrival ? 'arrival' : 'trail';
    render();
    window.scrollTo?.({ top: 0, behavior: 'auto' });
  }

  function completeStop(stopIdx, country, { continueNext = false, pool = [] } = {}) {
    const uid = currentUserId();
    const store = readQuestStore(uid);
    const prevStars = getCountryStars(store, country.id);
    const isNewStar = !prevStars.includes(stopIdx);
    const nextStars = isNewStar ? [...prevStars, stopIdx].sort((a, b) => a - b) : prevStars;
    store.stars[country.id] = nextStars;

    // Track daily stop completions (3 stops/day realistic goal!)
    const stopKey = `${country.id}-${stopIdx}`;
    if (!store.todayStops.includes(stopKey)) {
      store.todayStops = [...store.todayStops, stopKey];
      store.dailyStops[store.today] = store.todayStops;
    }

    // Track flawless (0 mistakes) bonus!
    const playMistakes = Number.isFinite(state.activePlay?.mistakes) ? state.activePlay.mistakes : 0;
    const playBestCombo = Number.isFinite(state.activePlay?.bestCombo) ? state.activePlay.bestCombo : 0;
    const isFlawless = playMistakes === 0;
    const prevFlawless = Array.isArray(store.flawless[country.id]) ? store.flawless[country.id] : [];
    const isNewFlawless = isFlawless && !prevFlawless.includes(stopIdx);
    if (isNewFlawless) {
      store.flawless[country.id] = [...prevFlawless, stopIdx].sort((a, b) => a - b);
    }

    let awardedXp = 0;
    let flawlessBonusXp = 0;
    let isFullStamp = false;

    if (isNewStar && stopIdx < BOSS_STOP_IDX) {
      awardedXp += XP_PER_STOP;
    }
    if (isNewFlawless) {
      flawlessBonusXp = XP_FLAWLESS_BONUS;
      awardedXp += flawlessBonusXp;
    }

    if (stopIdx === BOSS_STOP_IDX && isBossUnlocked(nextStars)) {
      const isNewConquer = !store.conquered.includes(country.id);
      const isNewToday = !store.todayCompleted.includes(country.id);
      if (isNewConquer) store.conquered = [...store.conquered, country.id];
      if (isNewToday) store.daily[store.today] = [...store.todayCompleted, country.id];
      if (isNewConquer || isNewToday) {
        awardedXp += XP_COUNTRY_BONUS;
        isFullStamp = true;
      } else if (isNewStar) {
        awardedXp += XP_PER_STOP;
      }
      store.totalRuns += 1;
    }

    if (awardedXp > 0) {
      store.totalXp += awardedXp;
      writeQuestStore(uid, store);
      if (typeof onXpEarned === 'function') {
        onXpEarned({
          countryId: country.id,
          missionId: `${country.id.toLowerCase()}-pos-${stopIdx + 1}`,
          title: isFullStamp ? `Stempel ${country.name}` : `${country.name} · Pos ${stopIdx + 1}`,
          conquered: store.conquered,
        });
      }
    } else {
      writeQuestStore(uid, store);
    }

    cleanupActiveMap();
    state.activePlay = null;
    state.lockedNotice = '';
    const nextIdx = getNextStopIdx(nextStars);
    state.selectedStopIdx = nextIdx;
    const countryFlawlessCount = (store.flawless[country.id] || []).length;
    state.justCelebrated = {
      stopIdx,
      countryName: country.name,
      countryId: country.id,
      starsCount: nextStars.length,
      xp: awardedXp,
      flawless: isFlawless,
      flawlessBonusXp,
      isFullStamp,
    };

    if (stopIdx === BOSS_STOP_IDX) {
      state.celebrationModal = {
        countryId: country.id,
        countryName: country.name,
        xp: awardedXp || XP_COUNTRY_BONUS,
        rank: COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, nextStars.length)],
        starsCount: nextStars.length,
        flawlessCount: countryFlawlessCount,
        flawlessBoss: isFlawless,
        bestCombo: playBestCombo,
      };
      sfx.stamp();
      render();
      return;
    }

    sfx.correct();
    if (continueNext && pool.length) {
      const targetNext = stopIdx + 1;
      if (targetNext < BOSS_STOP_IDX || isBossUnlocked(nextStars)) {
        openStop(targetNext, country, pool);
        return;
      }
    }
    render();
  }

  function cleanupDiorama() {
    if (activeDiorama) {
      try { activeDiorama.dispose(); } catch {}
      activeDiorama = null;
    }
  }

  function cleanupActiveMap() {
    cleanupDiorama();
    if (activeMapCleanup) {
      try { activeMapCleanup(); } catch {}
      activeMapCleanup = null;
    }
    if (speakTimer) {
      clearTimeout(speakTimer);
      speakTimer = 0;
    }
  }

  // ---- Start Interactive Stage for Any of the 7 Stops ----
  async function openStop(stopIdx, country, pool) {
    state.materialDrawerOpen = false;
    const store = readQuestStore(currentUserId());
    const doneStars = getCountryStars(store, country.id);
    const maxUnlocked = getMaxUnlockedStopIdx(doneStars);
    if (stopIdx > maxUnlocked) {
      const reqNum = String(maxUnlocked + 1).padStart(2, '0');
      const targetNum = String(stopIdx + 1).padStart(2, '0');
      state.lockedNotice = `Selesaikan Pos ${reqNum} dulu untuk menyibak awan menuju Pos ${targetNum}!`;
      state.selectedStopIdx = maxUnlocked;
      render();
      return;
    }
    if (stopIdx === BOSS_STOP_IDX && !isBossUnlocked(doneStars)) {
      const remaining = [0, 1, 2, 3, 4, 5].filter(i => !doneStars.includes(i)).map(i => `Pos 0${i + 1}`);
      state.lockedNotice = `Selesaikan ${remaining.join(', ')} lebih dulu untuk membuka Ujian Cap Paspor!`;
      state.selectedStopIdx = [0, 1, 2, 3, 4, 5].find(i => !doneStars.includes(i)) ?? 0;
      sfx.wrong();
      render();
      return;
    }

    cleanupActiveMap();
    state.justCelebrated = null;
    state.celebrationModal = null;
    state.lockedNotice = '';
    state.selectedStopIdx = stopIdx;

    // Ensure rich per-country photos & Basics facts are loaded for all 48 countries
    const [, basics] = await Promise.all([
      ensureCountryCardData(country.id),
      ensureCountryBasicsData(country.id),
    ]);
    if (state.countryId !== country.id) return;

    const fact = ASIA_FACTS[country.id];
    const others = shuffle(pool.filter(c => c.id !== country.id && ASIA_FACTS[c.id]));
    const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
    const geoSub = subjects.find(s => s.id === 'geografi');
    const placeSub = subjects.find(s => s.id === 'tempat');
    const cultureSub = subjects.find(s => s.id === 'budaya');
    const phraseSub = subjects.find(s => s.id === 'frasa');

    if (stopIdx === 0) {
      state.activePlay = {
        stopIdx: 0,
        kind: 'map',
        attempts: 0,
        lastWrong: null,
        solved: false,
      };
    } else if (stopIdx === 1) {
      const decoys = pickDistinctDecoys(fact.meaning, others.map(c => ASIA_FACTS[c.id]), 2);
      const options = shuffle([
        { label: fact.meaning, correct: true },
        ...decoys.map(d => ({ label: d, correct: false })),
      ]);
      const targetTiles = splitGreetingTiles(fact.reading);
      const decoyTilePool = ['ka', 'na', 'sa', 'lo', 'ra', 'mi', 'to'];
      const decoyTile = decoyTilePool.find(t => !targetTiles.some(p => p.toLowerCase() === t)) || 'za';
      const tileDeck = shuffle([
        ...targetTiles.map((text, idx) => ({ id: `t-${idx}`, text })),
        { id: 'decoy', text: decoyTile },
      ]);

      // Optional Phase 3: Second authentic daily phrase from basics/<ISO>.json!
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

      state.activePlay = {
        stopIdx: 1,
        kind: 'greeting',
        phase: 'listen', // 'listen' -> 'assemble' -> ('phrase2' if extraPhrase)
        options,
        picked: null,
        listenSolved: false,
        targetTiles,
        tileDeck,
        slots: targetTiles.map(() => null),
        assembleSolved: false,
        assembleWrong: false,
        assembleAttempts: 0,
        extraPhrase,
        phrase2Picked: null,
        solved: false,
        speaking: false,
        voiceFallbackNote: '',
      };
    } else if (stopIdx === 2) {
      const bespoke = BESPOKE_ETIQUETTE[country.id];
      if (bespoke) {
        state.activePlay = {
          stopIdx: 2,
          kind: bespoke.kind,
          scene: bespoke,
          stepIdx: 0,
          stepPassed: false,
          picked: null,
          shakes: 0,
          feedback: '',
          solved: false,
        };
      } else {
        // Upgraded 3-card Etika & Budaya Check for all other 41 countries
        const taboo = REALISTIC_TABOOS[country.id.charCodeAt(0) % REALISTIC_TABOOS.length];
        const taboo2 = REALISTIC_TABOOS[(country.id.charCodeAt(0) + 3) % REALISTIC_TABOOS.length];
        const cards = [
          {
            kicker: 'ETIKA SETEMPAT',
            statement: trimSentence(fact.etiquette, 130),
            shouldDo: true,
            explain: `Benar! Di ${country.name}, sikap ini menunjukkan rasa hormat kepada tuan rumah.`,
          },
          {
            kicker: 'SITUASI TAMU',
            statement: taboo,
            shouldDo: false,
            explain: `Tepat untuk dihindari! Di ${country.name}, lebih santun mengikuti adat lokal.`,
          },
        ];
        if (cultureSub?.title && cultureSub?.body) {
          cards.push({
            kicker: 'WARISAN BUDAYA',
            statement: `Menghargai tradisi "${cultureSub.title}" saat berkunjung ke ${country.name}.`,
            shouldDo: true,
            explain: trimSentence(cultureSub.body, 128),
          });
        } else {
          cards.push({
            kicker: 'ETIKA PERJALANAN',
            statement: taboo2,
            shouldDo: false,
            explain: `Bagus! Selalu hormati aturan setempat saat berkunjung ke ${country.name}.`,
          });
        }
        state.activePlay = {
          stopIdx: 2,
          kind: 'etiquette-judge',
          host: `Tuan Rumah · ${fact.capital}`,
          photo: cultureSub?.photo?.src || getStopPhotos(country.id)[2],
          cards: shuffle(cards),
          cardIdx: 0,
          verdict: null,
          cardPassed: false,
          feedback: '',
          solved: false,
        };
      }
    } else if (stopIdx === 3) {
      // Pos 04: Destinasi & Landmark (authentic photos & place story from basics/<ISO>.json)
      const galleryPhotos = cardDataCache.get(country.id)?.photos || [];
      const beats = [];

      if (galleryPhotos.length >= 3) {
        const pickedPhoto = galleryPhotos[0];
        const decoyPhotos = galleryPhotos.slice(1, 3);
        beats.push({
          kicker: 'KENALI LANDMARK',
          photo: pickedPhoto.src,
          title: `Lokasi ikonik ${country.name} manakah yang tampak pada foto ini?`,
          options: shuffle([
            { label: pickedPhoto.caption, correct: true },
            ...decoyPhotos.map(p => ({ label: p.caption, correct: false })),
          ]),
          factLine: `${pickedPhoto.caption}: ${trimSentence(pickedPhoto.alt || fact.summary, 118)}`,
        });
      }

      if (placeSub?.title) {
        const placeDecoys = shuffle([
          'Pelabuhan dagang kuno di pesisir utara',
          'Menara jam bergaya klasik di alun-alun kota',
          'Taman botani kaca di tengah lembah sungai',
          'Jembatan gantung batu di jalur pegunungan',
        ].filter(t => t.toLowerCase() !== placeSub.title.toLowerCase())).slice(0, 2);
        beats.push({
          kicker: 'SOROTAN DESTINASI',
          photo: placeSub.photo?.src || getStopPhotos(country.id)[3],
          title: `Di ${placeSub.location?.name || fact.capital}, destinasi atau rute khas apakah yang disorot di ${country.name}?`,
          options: shuffle([
            { label: placeSub.title, correct: true },
            ...placeDecoys.map(d => ({ label: d, correct: false })),
          ]),
          factLine: trimSentence(placeSub.body || `${placeSub.title} menjadi destinasi penting di ${country.name}.`, 132),
        });
      }

      if (galleryPhotos.length >= 4) {
        const secondPhoto = galleryPhotos[2];
        const otherPhotos = [galleryPhotos[0], galleryPhotos[3]];
        beats.push({
          kicker: 'GALERI TEMPAT',
          photo: secondPhoto.src,
          title: `Manakah keterangan yang tepat untuk foto lokasi di ${country.name} ini?`,
          options: shuffle([
            { label: secondPhoto.caption, correct: true },
            ...otherPhotos.map(p => ({ label: p.caption, correct: false })),
          ]),
          factLine: trimSentence(secondPhoto.alt || secondPhoto.caption, 124),
        });
      } else {
        const decoyCap1 = ASIA_FACTS[others[0]?.id]?.capital || 'Manila';
        const decoyCap2 = ASIA_FACTS[others[1]?.id]?.capital || 'Astana';
        beats.push({
          kicker: 'KOTA UTAMA',
          photo: getStopPhotos(country.id)[3],
          title: `Di kota manakah pusat pemerintahan ${country.name} berada?`,
          options: shuffle([
            { label: fact.capital, correct: true },
            { label: decoyCap1 !== fact.capital ? decoyCap1 : 'Tbilisi', correct: false },
            { label: decoyCap2 !== fact.capital && decoyCap2 !== decoyCap1 ? decoyCap2 : 'Muscat', correct: false },
          ]),
          factLine: `${fact.capital} adalah ibu kota resmi ${country.name} di kawasan ${country.region}.`,
        });
      }

      state.activePlay = {
        stopIdx: 3,
        kind: 'geography',
        beats,
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else if (stopIdx === 4) {
      // Pos 05: Galeri Fotografi (3-beat visual photo-journalism & landmark recognition from all 4 real photos)
      const galleryPhotos = cardDataCache.get(country.id)?.photos || [];
      const beats = [];
      if (galleryPhotos.length >= 4) {
        const pairs = [
          { target: galleryPhotos[1], decoys: [galleryPhotos[0], galleryPhotos[3]], kicker: 'LENSA EKSPEDISI 1/3' },
          { target: galleryPhotos[3], decoys: [galleryPhotos[1], galleryPhotos[2]], kicker: 'LENSA EKSPEDISI 2/3' },
        ];
        for (const pair of pairs) {
          beats.push({
            kicker: pair.kicker,
            photo: pair.target.src,
            title: `Cocokkan dokumentasi foto asli ${country.name} berikut dengan judul lokasinya:`,
            options: shuffle([
              { label: pair.target.caption, correct: true },
              ...pair.decoys.map(p => ({ label: p.caption, correct: false })),
            ]),
            factLine: `${pair.target.caption}: ${trimSentence(pair.target.alt || fact.summary, 128)}`,
          });
        }
      } else {
        beats.push({
          kicker: 'LENSA EKSPEDISI',
          photo: placeSub?.photo?.src || getStopPhotos(country.id)[4],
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
        kicker: 'PETA VISUAL',
        photo: getCountryPhoto(country.id),
        title: `Foto panorama sampul ekspedisi ini diambil dari negara Asia manakah?`,
        options: shuffle([
          { label: `${country.name} (${fact.capital})`, correct: true },
          { label: `${otherPlaces[0]?.name || 'Oman'} (${ASIA_FACTS[otherPlaces[0]?.id]?.capital || 'Muscat'})`, correct: false },
          { label: `${otherPlaces[1]?.name || 'Laos'} (${ASIA_FACTS[otherPlaces[1]?.id]?.capital || 'Vientiane'})`, correct: false },
        ]),
        factLine: `Benar! Lanskap autentik ini berada di ${country.name}, kawasan ${country.region}.`,
      });
      state.activePlay = {
        stopIdx: 4,
        kind: 'geography',
        beats,
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else if (stopIdx === 5) {
      // Pos 06: Warisan Budaya (authentic cultural practice & world heritage from basics/<ISO>.json)
      const beats = [];
      const heritageFact = (geoSub?.facts || []).find(f => /warisan/i.test(f.label));

      if (cultureSub?.title) {
        const cultDecoys = shuffle(CULTURE_TITLE_DECOYS.filter(t => t.toLowerCase() !== cultureSub.title.toLowerCase())).slice(0, 2);
        beats.push({
          kicker: 'PRAKTIK BUDAYA',
          photo: cultureSub.photo?.src || getStopPhotos(country.id)[5],
          title: `Tradisi atau praktik budaya apakah yang menjadi sorotan autentik di ${country.name}?`,
          options: shuffle([
            { label: cultureSub.title, correct: true },
            ...cultDecoys.map(d => ({ label: d, correct: false })),
          ]),
          factLine: trimSentence(cultureSub.body || `${cultureSub.title} adalah warisan budaya penting ${country.name}.`, 136),
        });
      }

      if (heritageFact?.value) {
        const whDecoys = shuffle([
          'Kota Benteng Batu Merah di gurun barat',
          'Kompleks Istana Kayu Dinasti Selatan',
          'Jalur Kanal Perdagangan Pelabuhan Lama',
        ].filter(t => t.toLowerCase() !== heritageFact.value.toLowerCase())).slice(0, 2);
        beats.push({
          kicker: 'WARISAN DUNIA',
          photo: placeSub?.photo?.src || getStopPhotos(country.id)[5],
          title: `Situs atau warisan bersejarah manakah yang tercatat berasal dari ${country.name}?`,
          options: shuffle([
            { label: heritageFact.value, correct: true },
            ...whDecoys.map(d => ({ label: d, correct: false })),
          ]),
          factLine: `Tercatat resmi: ${heritageFact.value}.`,
        });
      }

      const decoyLangs = shuffle(others.map(c => ASIA_FACTS[c.id]?.language).filter(Boolean).filter(l => l !== fact.language)).slice(0, 2);
      beats.push({
        kicker: 'IDENTITAS BAHASA',
        photo: getStopPhotos(country.id)[1],
        title: `Dalam kehidupan budaya di ${country.name}, bahasa utama apa yang digunakan untuk menyapa "${fact.reading}"?`,
        options: shuffle([
          { label: fact.language, correct: true },
          { label: decoyLangs[0] || 'Tagalog', correct: false },
          { label: decoyLangs[1] || 'Kazakh', correct: false },
        ]),
        factLine: `"${fact.reading}" (${fact.meaning}) berasal dari bahasa ${fact.language}.`,
      });

      state.activePlay = {
        stopIdx: 5,
        kind: 'geography',
        beats,
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else if (stopIdx === 6) {
      // Pos 07: Bahasa & Percakapan (native script matching, situational usage & daily phrase mastery)
      const beats = [];
      const decoyScripts = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.script && f.script !== fact.script)).slice(0, 2);
      beats.push({
        kicker: 'AKSARA ASLI',
        photo: getStopPhotos(country.id)[6],
        title: `Manakah penulisan asli sapaan "${fact.reading}" dalam bahasa ${fact.language}?`,
        options: shuffle([
          { label: `${fact.script} (${fact.meaning})`, correct: true },
          ...decoyScripts.map(d => ({ label: `${d.script} (${d.meaning})`, correct: false })),
        ]),
        factLine: `Sapaan ${country.name}: ${fact.script} — dibaca "${fact.reading}" yang berarti "${fact.meaning}".`,
      });

      if (phraseSub?.phrase?.reading && phraseSub?.phrase?.meaning) {
        const p2 = phraseSub.phrase;
        const p2Decoys = shuffle(others.map(c => ASIA_FACTS[c.id]?.reading).filter(Boolean).filter(r => r !== p2.reading && r !== fact.reading)).slice(0, 2);
        beats.push({
          kicker: 'FRASA HARIAN',
          photo: getStopPhotos(country.id)[1],
          title: `Untuk menyampaikan "${p2.meaning}" saat berbicara di ${country.name}, ungkapan mana yang tepat?`,
          options: shuffle([
            { label: `${p2.script || p2.reading} · ${p2.reading}`, correct: true },
            { label: p2Decoys[0] || 'Sawasdee', correct: false },
            { label: p2Decoys[1] || 'Rahmat', correct: false },
          ]),
          factLine: trimSentence(phraseSub.body || `"${p2.reading}" berarti "${p2.meaning}".`, 136),
        });
      }

      const otherReadings = shuffle(others.map(c => ASIA_FACTS[c.id]).filter(f => f?.reading && f.reading !== fact.reading)).slice(0, 2);
      beats.push({
        kicker: 'SITUASI PERCAKAPAN',
        photo: getStopPhotos(country.id)[2],
        title: `Kamu baru tiba di sebuah kedai ramah di ${fact.capital}. Sapaan lokal manakah yang tepat diucapkan pertama kali?`,
        options: shuffle([
          { label: `"${fact.reading}" (${fact.language})`, correct: true },
          ...otherReadings.map(d => ({ label: `"${d.reading}" (${d.language})`, correct: false })),
        ]),
        factLine: `Mengucapkan "${fact.reading}" di ${fact.capital} langsung mencairkan suasana dengan warga setempat!`,
      });

      state.activePlay = {
        stopIdx: 6,
        kind: 'geography',
        beats,
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else if (stopIdx === 7) {
      // Pos 08: Ekonomi & Mata Uang (local currency, capital hub & practical market exchange)
      const beats = [];
      const currencyFact = (geoSub?.facts || []).find(f => /mata uang/i.test(f.label));
      const curVal = currencyFact?.value || `Mata uang lokal ${country.name}`;
      const curDecoys = shuffle(CURRENCY_DECOYS.filter(c => c.toLowerCase() !== curVal.toLowerCase())).slice(0, 2);
      beats.push({
        kicker: 'MATA UANG RESMI',
        photo: placeSub?.photo?.src || getStopPhotos(country.id)[7],
        title: `Jika bertransaksi di pasar tradisional ${fact.capital} (${country.name}), mata uang resmi apa yang digunakan?`,
        options: shuffle([
          { label: curVal, correct: true },
          ...curDecoys.map(d => ({ label: d, correct: false })),
        ]),
        factLine: `Tepat! Transaksi harian di ${country.name} memakai ${curVal}.`,
      });

      const decoyCap1 = ASIA_FACTS[others[0]?.id]?.capital || 'Manila';
      const decoyCap2 = ASIA_FACTS[others[1]?.id]?.capital || 'Astana';
      beats.push({
        kicker: 'PUSAT KOTA & KAWASAN',
        photo: getStopPhotos(country.id)[7],
        title: `Pasangan ibu kota dan kawasan PBB manakah yang tepat untuk ${country.name}?`,
        options: shuffle([
          { label: `${fact.capital} · ${country.region}`, correct: true },
          { label: `${decoyCap1 !== fact.capital ? decoyCap1 : 'Tbilisi'} · ${country.region}`, correct: false },
          { label: `${fact.capital} · ${REGION_FILTERS.find(r => r !== 'Semua' && r !== country.region) || 'Asia Tengah'}`, correct: false },
        ]),
        factLine: `${country.name} beribu kota di ${fact.capital} dan berada di kawasan ${country.region}.`,
      });

      beats.push({
        kicker: 'ETIKA TRANSAKSI',
        photo: getStopPhotos(country.id)[2],
        title: `Saat membeli cendera mata atau jamuan di ${fact.capital}, sikap tamu manakah yang paling dianjurkan?`,
        options: shuffle([
          { label: trimSentence(fact.etiquette, 114), correct: true },
          { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 2) % REALISTIC_TABOOS.length], correct: false },
          { label: REALISTIC_TABOOS[(country.id.charCodeAt(0) + 5) % REALISTIC_TABOOS.length], correct: false },
        ]),
        factLine: `Menjaga sopan santun lokal membuat pengalaman berinteraksi di ${country.name} jauh lebih hangat.`,
      });

      state.activePlay = {
        stopIdx: 7,
        kind: 'geography',
        beats,
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else if (stopIdx === 8) {
      // Pos 09: Wawasan Wilayah & Kompas (neighbors, UN M49 region & geographic coordinates)
      const beats = [];
      const neighborIds = (fact.neighbors || []).filter(id => pool.some(c => c.id === id));
      const realNeighbor = neighborIds.length ? pool.find(c => c.id === neighborIds[0]) : null;
      const secondNeighbor = neighborIds.length > 1 ? pool.find(c => c.id === neighborIds[1]) : null;
      const farOnes = others.filter(c => !neighborIds.includes(c.id));

      beats.push(
        realNeighbor
          ? {
              kicker: 'KOMPAS TETANGGA',
              photo: getStopPhotos(country.id)[8],
              title: `Dari ${fact.capital} (${country.name}), negara Asia manakah yang menjadi tetangga dekatnya?`,
              options: shuffle([
                { label: realNeighbor.name, correct: true },
                { label: farOnes[0]?.name || 'Maladewa', correct: false },
                { label: farOnes[1]?.name || 'Siprus', correct: false },
              ]),
              factLine: `Tepat! ${realNeighbor.name} berada di jalur tetangga dekat ${country.name}.`,
            }
          : {
              kicker: 'KAWASAN ASIA',
              photo: getStopPhotos(country.id)[8],
              title: `Di kawasan Asia manakah ${country.name} berada menurut klasifikasi UN M49?`,
              options: shuffle([
                { label: country.region, correct: true },
                ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({ label: r, correct: false })),
              ]),
              factLine: `Benar! ${country.name} merupakan bagian dari kawasan ${country.region}.`,
            }
      );

      beats.push({
        kicker: 'KLASIFIKASI UN M49',
        photo: getStopPhotos(country.id)[0],
        title: `Dalam peta pembagian wilayah resmi PBB (UN M49), ${country.name} tergabung dalam kawasan mana?`,
        options: shuffle([
          { label: country.region, correct: true },
          ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({ label: r, correct: false })),
        ]),
        factLine: `${country.name} tercatat resmi di sub-kawasan ${country.region} (UN M49).`,
      });

      const hemiLabel = country.lat >= 0 ? 'Belahan Bumi Utara (LU) · Bujur Timur (BT)' : 'Belahan Bumi Selatan (LS) · Bujur Timur (BT)';
      beats.push(
        secondNeighbor
          ? {
              kicker: 'KORIDOR PERBATASAN',
              photo: getStopPhotos(country.id)[3],
              title: `Selain ${realNeighbor.name}, negara Asia lain manakah yang juga bertetangga dekat dengan ${country.name}?`,
              options: shuffle([
                { label: secondNeighbor.name, correct: true },
                { label: farOnes[2]?.name || 'Jepang', correct: false },
                { label: farOnes[3]?.name || 'Bahrain', correct: false },
              ]),
              factLine: `${country.name} berdekatan dengan ${realNeighbor.name} dan ${secondNeighbor.name}.`,
            }
          : {
              kicker: 'KOORDINAT ATLAS',
              photo: getStopPhotos(country.id)[3],
              title: `Berdasarkan koordinat ${formatCoordinates(country.lon, country.lat)}, di posisi belahan bumi manakah ${country.name} berada?`,
              options: shuffle([
                { label: hemiLabel, correct: true },
                { label: country.lat >= 0 ? 'Belahan Bumi Selatan (LS) · Bujur Timur (BT)' : 'Belahan Bumi Utara (LU) · Bujur Timur (BT)', correct: false },
                { label: 'Belahan Bumi Selatan (LS) · Bujur Barat (BB)', correct: false },
              ]),
              factLine: `Koordinat ${country.name}: ${formatCoordinates(country.lon, country.lat)}.`,
            }
      );

      state.activePlay = {
        stopIdx: 8,
        kind: 'geography',
        beats,
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else {
      // Pos 10: Grand 5-Round Passport Exam (or Ojigi Slider for Japan)
      const bespokeBoss = BESPOKE_BOSS[country.id];
      if (bespokeBoss) {
        state.activePlay = {
          stopIdx: BOSS_STOP_IDX,
          kind: bespokeBoss.kind,
          scene: bespokeBoss,
          angle: 12,
          feedback: '',
          solved: false,
        };
      } else {
        const decoys = others.slice(0, 2).map(c => ASIA_FACTS[c.id]);
        const meaningDecoys = pickDistinctDecoys(fact.meaning, others.map(c => ASIA_FACTS[c.id]), 2);
        const bossTaboo = REALISTIC_TABOOS[(country.id.charCodeAt(0) + 1) % REALISTIC_TABOOS.length];
        const currencyFact = (geoSub?.facts || []).find(f => /mata uang/i.test(f.label));

        // Round 1/5: Audio / Native Script Listening
        const q1 = {
          kicker: 'RONDE 1 / 5 · UJI DENGAR SAPAAN',
          hasAudio: true,
          audioScript: fact.script,
          audioLang: fact.lang || 'en-US',
          prompt: `Dengarkan sapaan asli ${country.name} ("${fact.script}") tanpa panduan latin. Apa maknanya?`,
          options: shuffle([
            { label: fact.meaning, correct: true, reaction: `Tepat! "${fact.reading}" bermakna "${fact.meaning}".` },
            ...meaningDecoys.map(d => ({ label: d, correct: false, reaction: 'Belum tepat — dengarkan lagi pelafalannya.' })),
          ]),
        };

        // Round 2/5: Real-world Guest Etiquette Scenario
        const q2 = {
          kicker: 'RONDE 2 / 5 · ETIKA TAMU SETEMPAT',
          prompt: `Saat disambut warga lokal di ${fact.capital}, sikap manakah yang paling santun?`,
          options: shuffle([
            { label: trimSentence(fact.etiquette, 112), correct: true, reaction: `Santun! Tata krama ini sangat dihargai di ${country.name}.` },
            { label: bossTaboo, correct: false, reaction: 'Kurang santun untuk tamu — perhatikan adat setempat!' },
            { label: trimSentence(REALISTIC_TABOOS[(country.id.charCodeAt(0) + 4) % REALISTIC_TABOOS.length], 112), correct: false, reaction: 'Sikap ini sebaiknya dihindari di ruang publik lokal.' },
          ]),
        };

        // Round 3/5: Destination / Cultural Highlight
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
              kicker: 'RONDE 3 / 5 · BAHASA UTAMA',
              prompt: `Bahasa utama apa yang digunakan warga di ${fact.capital} (${country.name})?`,
              options: shuffle([
                { label: fact.language, correct: true, reaction: `Benar! Bahasa ${fact.language} digunakan di ${country.name}.` },
                { label: decoys[0]?.language || 'Tagalog', correct: false, reaction: 'Itu bahasa negara Asia lain.' },
                { label: decoys[1]?.language || 'Kazakh', correct: false, reaction: 'Belum tepat — coba ingat kembali Studio Sapaan.' },
              ]),
            };

        // Round 4/5: Currency or Cultural Practice
        const curVal = currencyFact?.value;
        const q4 = curVal
          ? {
              kicker: 'RONDE 4 / 5 · MATA UANG RESMI',
              prompt: `Mata uang resmi manakah yang sah digunakan saat berbelanja di ${fact.capital}?`,
              options: shuffle([
                { label: curVal, correct: true, reaction: `Tepat! ${curVal} adalah mata uang resmi ${country.name}.` },
                ...shuffle(CURRENCY_DECOYS.filter(c => c.toLowerCase() !== curVal.toLowerCase())).slice(0, 2).map(d => ({
                  label: d,
                  correct: false,
                  reaction: 'Itu mata uang negara lain — cek kembali bekal Ekonomi.',
                })),
              ]),
            }
          : {
              kicker: 'RONDE 4 / 5 · KAWASAN ASIA',
              prompt: `Di sub-kawasan UN M49 manakah ${country.name} berada?`,
              options: shuffle([
                { label: country.region, correct: true, reaction: `Benar! ${country.name} berada di ${country.region}.` },
                ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({
                  label: r,
                  correct: false,
                  reaction: 'Belum tepat — periksa posisi negaranya di peta Asia.',
                })),
              ]),
            };

        // Round 5/5: Official Passport Verification
        const q5Correct = `${fact.capital} · bahasa ${fact.language} · ${country.region}`;
        const q5Decoy1 = `${decoys[0]?.capital || 'Manila'} · bahasa ${decoys[0]?.language || 'Tagalog'} · ${others[0]?.region || 'Asia Tenggara'}`;
        const q5Decoy2 = `${decoys[1]?.capital || 'Astana'} · bahasa ${decoys[1]?.language || 'Kazakh'} · ${others[1]?.region || 'Asia Tengah'}`;
        const q5 = {
          kicker: 'RONDE 5 / 5 · VERIFIKASI PASPOR',
          prompt: `Konfirmasi identitas resmi ${country.name} sebelum petugas mencap paspormu:`,
          options: shuffle([
            { label: q5Correct, correct: true, reaction: `Identitas terverifikasi! Meja stempel paspor ${country.name} resmi terbuka.` },
            { label: q5Decoy1, correct: false, reaction: 'Kombinasi ibu kota dan bahasa itu milik negara Asia lain.' },
            { label: q5Decoy2, correct: false, reaction: 'Belum cocok — periksa ulang ibu kota, bahasa, dan kawasannya.' },
          ]),
        };

        state.activePlay = {
          stopIdx: BOSS_STOP_IDX,
          kind: 'boss-passport',
          host: `Petugas Paspor · ${fact.capital}`,
          photo: getStopPhotos(country.id)[BOSS_STOP_IDX],
          questions: [q1, q2, q3, q4, q5],
          qIdx: 0,
          qPassed: false,
          picked: null,
          lives: 3,
          maxLives: 3,
          failed: false,
          verified: false,
          stamped: false,
          speaking: false,
          feedback: '',
          solved: false,
        };
      }
    }

    // Attach shared accuracy, combo & Nara pocket note state to every stop
    if (state.activePlay) {
      state.activePlay.mistakes = 0;
      state.activePlay.combo = 0;
      state.activePlay.bestCombo = 0;
      state.activePlay.noteOpen = false;
      state.activePlay.pocketNote = {
        capital: fact.capital,
        region: country.region,
        language: fact.language,
        script: fact.script,
        reading: fact.reading,
        meaning: fact.meaning,
        lang: fact.lang || 'en-US',
        etiquette: trimSentence(fact.etiquette, 148),
        currency: ((geoSub?.facts || []).find(f => /mata uang/i.test(f.label))?.value) || '',
        heritage: cultureSub?.title || placeSub?.title || '',
        summary: trimSentence(fact.summary, 140),
      };
    }

    markAnim('stage');
    sfx.tick();
    render();
  }

  // ---- Build Landscape Horizontal Expedition Tree SVG (Left -> Right, 4 Tiers, 9 Bezier Branches) ----
  function buildTrailSvg(doneStars, activeIdx) {
    const pts = TRAIL_POINTS;
    const hCubic = (a, b) => {
      const midX = (a.x + b.x) * 0.5;
      return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`;
    };

    const edges = TREE_EDGES.map(([from, to], idx) => ({
      id: `qt-hedge-${idx}`,
      from,
      to,
      d: hCubic(pts[from], pts[to]),
      done: doneStars.includes(from) && doneStars.includes(to),
      lit: doneStars.includes(from),
      active: activeIdx === from || activeIdx === to,
    }));

    const activeBeadEdge = edges.find(e => e.active && e.done)
      || edges.find(e => e.active)
      || edges[1];

    return `
      <svg class="qt-path-svg qt-tree-svg" viewBox="0 0 ${TREE_W} ${TREE_H}" fill="none" aria-hidden="true">
        <defs>
          ${edges.map(e => `<path id="${e.id}" d="${e.d}" />`).join('')}
        </defs>
        <g class="qt-tree-tier-guides" opacity=".32">
          <line x1="224" y1="16" x2="224" y2="${TREE_H - 16}" stroke="currentColor" stroke-dasharray="3 6" />
          <line x1="470" y1="16" x2="470" y2="${TREE_H - 16}" stroke="currentColor" stroke-dasharray="3 6" />
          <line x1="706" y1="16" x2="706" y2="${TREE_H - 16}" stroke="currentColor" stroke-dasharray="3 6" />
        </g>
        ${edges.map(e => `
          <g class="qt-tree-edge ${e.done ? 'is-done' : e.lit ? 'is-lit' : ''} ${e.active ? 'is-active' : ''}" data-qt-edge-from="${e.from}" data-qt-edge-to="${e.to}">
            <path class="qt-tree-base" d="${e.d}" />
            <path class="qt-tree-dash" d="${e.d}" />
            ${(e.done || e.lit) ? `<path class="qt-tree-power" d="${e.d}" />` : ''}
          </g>
        `).join('')}
        ${activeBeadEdge ? `
          <circle class="qt-path-traveler" r="4.5">
            <animateMotion dur="3.2s" repeatCount="indefinite" rotate="auto">
              <mpath href="#${activeBeadEdge.id}" />
            </animateMotion>
          </circle>
        ` : ''}
      </svg>
    `;
  }

  // ---- Render Balai Ekspedisi (Engraved Cartographic Lobby — 3 Clean Zones) ----
  function renderLobbyView(pool, store, todayDone) {
    const q = state.lobbyQuery.trim().toLowerCase();
    const atlasSelectedId = typeof getSelectedCountryId === 'function' ? getSelectedCountryId() : null;

    const totalStarsEarned = pool.reduce((sum, c) => sum + getCountryStars(store, c.id).length, 0);
    const stampedCount = store.conquered.length;
    const explorerRank = stampedCount >= 12
      ? 'Duta Budaya Asia'
      : stampedCount >= 5
        ? 'Navigator Asia'
        : totalStarsEarned >= 5
          ? 'Penjelajah Kawasan'
          : 'Perintis Asia';

    const resumeCountry = (store.lastCountryId && pool.find(c => c.id === store.lastCountryId))
      || (atlasSelectedId && pool.find(c => c.id === atlasSelectedId))
      || pool.find(c => c.id === 'JPN')
      || pool[0];
    const resumeFact = resumeCountry ? ASIA_FACTS[resumeCountry.id] : null;
    const resumeStars = resumeCountry ? getCountryStars(store, resumeCountry.id).length : 0;
    const resumeNextStop = resumeCountry ? getNextStopIdx(getCountryStars(store, resumeCountry.id)) + 1 : 1;

    const dc = store.dailyChallenge || {};
    const dailyDone = Boolean(dc.completed && dc.dateKey === store.today);
    const dailyStreak = Number(dc.streak) || 0;

    const filtered = pool.filter(c => {
      if (state.lobbyRegion !== 'Semua' && c.region !== state.lobbyRegion) return false;
      if (!q) return true;
      const fact = ASIA_FACTS[c.id];
      return c.name.toLowerCase().includes(q)
        || (fact?.capital || '').toLowerCase().includes(q)
        || (fact?.language || '').toLowerCase().includes(q)
        || c.id.toLowerCase().includes(q)
        || c.region.toLowerCase().includes(q);
    });

    return `
      <div class="qt-lobby">
        <header class="qt-hud-strip" id="qt-lobby-masthead">
          <div class="qt-hud-title-group">
            <span class="qt-hud-kicker">
              <span class="qt-hud-kicker-num">${escapeHtml(explorerRank)}</span>
              <span>Balai Ekspedisi · 48 Negara Asia</span>
            </span>
            <h1>Quest Ekspedisi <em>Asia</em></h1>
            <p class="qt-hud-telemetry">
              <span><strong>${stampedCount}</strong>/48 negara ditaklukkan</span>
              <span class="qt-sep" aria-hidden="true">·</span>
              <span><strong>${totalStarsEarned}</strong> bintang</span>
              <span class="qt-sep" aria-hidden="true">·</span>
              <span class="${todayDone >= DAILY_QUEST_GOAL ? 'qt-daily-met' : ''}">Target hari ini <strong>${todayDone}/${DAILY_QUEST_GOAL}</strong> pos</span>
            </p>
          </div>
          <div class="qt-masthead-right">
            <button type="button" class="atlas-guide-btn qt-guide-btn" id="qt-nara-guide" data-qt-guide aria-label="Buka Panduan Nara untuk Quest">
              <img src="/landing/media/nara-wave.webp" alt="" width="22" height="22" aria-hidden="true">
              <span>Panduan Nara</span>
            </button>
            <button type="button" class="qt-roulette-editorial" id="qt-roulette-btn" data-qt-roulette>
              ${SVG_SHUFFLE}
              <span>Acak Negara</span>
            </button>
          </div>
        </header>

        <section class="qt-dispatch-row" aria-label="Tantangan Harian dan Lanjutkan Misi">
            <article class="qt-boarding-card" id="qt-daily-card">
              <div class="qt-boarding-top">
                <span class="qt-boarding-label"><i class="qt-live-dot" aria-hidden="true"></i>Tantangan Harian · 3 Ronde</span>
                <span class="qt-boarding-date">${escapeHtml(formatIndonesianDate(store.today))}</span>
              </div>
              <div class="qt-boarding-body">
                <h2>${dailyDone ? 'Tantangan hari ini sudah tuntas' : 'Ekspedisi kilat lintas 3 negara'}</h2>
                <p>${dailyDone
                  ? `Akurasi hari ini ${dc.score || 3}/3 · Runtutan harian ${Math.max(1, dailyStreak)} hari. Kamu tetap bisa memainkannya ulang untuk latihan.`
                  : 'Tiga ronde berurutan dengan rute baru tiap hari: tebak peta kompas, dengar sapaan asli, lalu uji refleks etika.'}</p>
                <div class="qt-boarding-rounds" aria-hidden="true">
                  <span class="qt-boarding-tag">01 Radar Peta</span>
                  <span class="qt-boarding-tag">02 Telinga Penjelajah</span>
                  <span class="qt-boarding-tag">03 Refleks Etika</span>
                </div>
              </div>
              <div class="qt-boarding-foot">
                <span class="qt-boarding-reward">
                  <span>${dailyDone ? '✓ +45 XP diklaim' : `+${DAILY_CHALLENGE_XP} XP Harian`}</span>
                  <span aria-hidden="true">·</span>
                  <span>Runtutan ${dailyStreak} hari</span>
                </span>
                <button type="button" class="qt-boarding-btn ${dailyDone ? 'is-done' : ''}" data-qt-start-daily>
                  <span>${dailyDone ? 'Mainkan Ulang' : 'Mulai Tantangan'}</span>
                  ${SVG_ARROW_R}
                </button>
              </div>
            </article>

            ${resumeCountry ? `
              <article class="qt-resume-card">
                <div class="qt-resume-media">
                  <img src="${escapeHtml(getCountryPhoto(resumeCountry.id))}" alt="${escapeHtml(resumeCountry.name)}" width="220" height="220" decoding="async" />
                  <span class="qt-resume-iso">${escapeHtml(resumeCountry.id)}</span>
                </div>
                <div class="qt-resume-body">
                  <span class="qt-resume-kicker">${resumeStars > 0 ? 'Lanjutkan ekspedisi' : 'Tujuan siap dibuka'}</span>
                  <h2>${escapeHtml(resumeCountry.name)}</h2>
                  <p class="qt-resume-coords">${escapeHtml(resumeFact?.capital || resumeCountry.region)} · ${escapeHtml(formatCoordinates(resumeCountry.lon, resumeCountry.lat))}</p>
                  <div class="qt-resume-dots" aria-label="${resumeStars} dari ${TOTAL_STOPS} bintang selesai">
                    ${Array.from({ length: TOTAL_STOPS }, (_, i) => `<i class="${i < resumeStars ? 'is-lit' : ''}"></i>`).join('')}
                  </div>
                  <div class="qt-resume-actions">
                    <button type="button" class="qt-resume-go" data-qt-enter-country="${resumeCountry.id}">
                      <span>${resumeStars === TOTAL_STOPS ? `Lihat Jalur ${TOTAL_STOPS}/${TOTAL_STOPS}` : `Lanjut Pos 0${resumeNextStop}`}</span>
                      ${SVG_ARROW_R}
                    </button>
                    <button type="button" class="qt-resume-shuffle" data-qt-roulette>
                      ${SVG_SHUFFLE}
                      <span>Pilihkan</span>
                    </button>
                  </div>
                </div>
              </article>
            ` : ''}
          </section>

        <div class="qt-index-bar">
          <nav class="qt-region-tabs" role="tablist" aria-label="Filter kawasan Asia">
            ${REGION_FILTERS.map(reg => {
              const inReg = reg === 'Semua' ? pool : pool.filter(c => c.region === reg);
              const count = inReg.length;
              const stampedInReg = inReg.filter(c => store.conquered.includes(c.id)).length;
              const mastered = count > 0 && stampedInReg === count;
              const pillText = reg === 'Semua'
                ? `${count}`
                : stampedInReg > 0 ? `${stampedInReg}/${count}` : `${count}`;
              return `
                <button type="button" class="qt-region-tab ${state.lobbyRegion === reg ? 'is-active' : ''} ${mastered ? 'is-mastered' : ''}" data-qt-lobby-region="${escapeHtml(reg)}" title="${reg === 'Semua' ? `${stampedCount} dari ${count} negara ditaklukkan` : `${reg}: ${stampedInReg} dari ${count} negara ditaklukkan`}">
                  ${mastered ? SVG_CHECK : ''}
                  ${escapeHtml(reg === 'Semua' ? 'Semua' : reg.replace('Asia ', ''))}
                  <span>${pillText}</span>
                </button>
              `;
            }).join('')}
          </nav>
          <label class="qt-inline-search">
            ${SVG_SEARCH}
            <input type="search" value="${escapeHtml(state.lobbyQuery)}" placeholder="Cari negara atau ISO…" data-qt-lobby-search autocomplete="off" />
          </label>
        </div>

        <div class="qt-atlas-grid" id="qt-atlas-grid">
          ${filtered.length
            ? filtered.map((c, idx) => {
                const fact = ASIA_FACTS[c.id];
                const stars = getCountryStars(store, c.id).length;
                const isStamped = store.conquered.includes(c.id) || stars === TOTAL_STOPS;
                const isFlagship = Boolean(BESPOKE_ETIQUETTE[c.id]);
                const delayMs = Math.min(idx, 10) * 20;
                return `
                  <button type="button" class="qt-stamp-tile ${isStamped ? 'is-stamped' : ''}" style="--tile-delay:${delayMs}ms" data-qt-enter-country="${c.id}">
                    <div class="qt-stamp-head">
                      <span class="qt-stamp-iso">${escapeHtml(c.id)}</span>
                      <span>${escapeHtml(formatCoordinates(c.lon, c.lat))}</span>
                    </div>
                    <div class="qt-tile-photo">
                      <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="${escapeHtml(c.name)}" width="320" height="190" loading="lazy" decoding="async" />
                      ${isStamped
                        ? `<span class="qt-badge-stamp">${SVG_CHECK} Tercap</span>`
                        : isFlagship
                          ? `<span class="qt-badge-flagship">Mini-game</span>`
                          : ''}
                    </div>
                    <div class="qt-tile-copy">
                      <div class="qt-tile-top">
                        <h3>${escapeHtml(c.name)}</h3>
                        <span class="qt-tile-region">${escapeHtml(c.region.replace('Asia ', ''))}</span>
                      </div>
                      <p>${escapeHtml(fact?.capital || '')} · ${escapeHtml(fact?.language || '')}</p>
                    </div>
                    <div class="qt-stamp-foot">
                      <span class="qt-star-dots" aria-label="${stars} dari ${TOTAL_STOPS} bintang">
                        ${Array.from({ length: TOTAL_STOPS }, (_, i) => `<i class="${i < stars ? 'is-lit' : ''}"></i>`).join('')}
                      </span>
                      <span class="qt-stamp-status">${isStamped ? 'Paspor tercap' : `${stars}/${TOTAL_STOPS} pos`}</span>
                    </div>
                  </button>
                `;
              }).join('')
            : `<p class="qt-lobby-empty">Tidak ditemukan negara dengan kata kunci "${escapeHtml(state.lobbyQuery)}".</p>`
          }
        </div>
      </div>
    `;
  }

  // ---- Render Layar 2: Tiba di Negara (Arrival Beat — ala Nomadic Tribe) ----
  function renderArrivalView(country, store) {
    const fact = ASIA_FACTS[country.id];
    const starsCount = getCountryStars(store, country.id).length;
    const bespoke = BESPOKE_ETIQUETTE[country.id];
    const hostLine = bespoke
      ? `Selamat datang di ${fact?.capital || country.name} — ${bespoke.host.split('·')[0].trim()} menunggu di Pos 03 untuk praktik etika langsung.`
      : `Selamat datang di ${fact?.capital || country.name}. Pelajari materi lengkap dan tuntaskan ${TOTAL_STOPS} pos pohon ekspedisi untuk mengesahkan cap paspor ${country.name}.`;

    return `
      <div class="qt-arrival-wrap">
        <svg class="qt-arrival-orbit" viewBox="0 0 560 560" fill="none" aria-hidden="true">
          <circle cx="280" cy="280" r="248" stroke="currentColor" stroke-width="1" stroke-dasharray="4 8" opacity=".45" />
          <circle cx="280" cy="280" r="198" stroke="currentColor" stroke-width="1" opacity=".25" />
          <path d="M280 18v24M280 518v24M18 280h24M518 280h24" stroke="currentColor" stroke-width="1.3" opacity=".45" />
        </svg>

        <div class="qt-arrival-topbar">
          <button type="button" class="qt-back-btn" data-qt-go-lobby>
            ${SVG_BACK}
            <span>Balai Ekspedisi</span>
          </button>
        </div>

        <article class="qt-arrival-card" role="region" aria-label="Tiba di ${escapeHtml(country.name)}">
          <div class="qt-arrival-media">
            <img src="${escapeHtml(getCountryPhoto(country.id))}" alt="${escapeHtml(country.name)}" width="520" height="420" decoding="async" />
            <div class="qt-arrival-scrim"></div>
            <span class="qt-arrival-coord-pill">${escapeHtml(country.id)} · ${escapeHtml(formatCoordinates(country.lon, country.lat))}</span>
            <span class="qt-arrival-stamp" aria-hidden="true">TIBA · ${escapeHtml(country.id)}</span>
            <div class="qt-arrival-photo-foot">
              <small>${escapeHtml(country.region)}</small>
              <strong>${escapeHtml(fact?.capital || country.name)}</strong>
            </div>
          </div>
          <div class="qt-arrival-body">
            <span class="qt-arrival-kicker qt-stagger-1">Tiba di tujuan ekspedisi · ${starsCount}/${TOTAL_STOPS} bintang</span>
            <h1 class="qt-stagger-2">${escapeHtml(country.name)}</h1>
            <div class="qt-arrival-greeting qt-stagger-3">
              <div>
                <strong>${escapeHtml(fact?.script || 'Halo')}</strong>
                <small>${escapeHtml(fact?.reading || '')} — "${escapeHtml(fact?.meaning || 'Selamat datang')}" (${escapeHtml(fact?.language || '')})</small>
              </div>
              <button type="button" class="qt-arrival-speak-btn" data-qt-arrival-speak aria-label="Dengarkan sapaan ${escapeHtml(country.name)}" title="Dengarkan sapaan">
                ${SVG_PLAY}
              </button>
            </div>
            <p class="qt-arrival-host qt-stagger-4">${escapeHtml(hostLine)}</p>
            <div class="qt-arrival-actions qt-stagger-5">
              <span class="qt-arrival-hint">Enter untuk lanjut · Esc untuk kembali</span>
              <button type="button" class="qt-btn-primary" data-qt-enter-trail>
                <span>Buka Peta Jalur</span>
                ${SVG_ARROW_R}
              </button>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  // ---- Build Rich Authentic Study Brief for Any Selected Stop (0..6) ----
  function buildStopStudyBrief(stopIdx, country, doneStars, pool) {
    const fact = ASIA_FACTS[country.id];
    const basics = basicsDataCache.get(country.id);
    const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
    const geoSub = subjects.find(s => s.id === 'geografi');
    const placeSub = subjects.find(s => s.id === 'tempat');
    const cultureSub = subjects.find(s => s.id === 'budaya');
    const phraseSub = subjects.find(s => s.id === 'frasa');
    const neighborNames = (fact?.neighbors || [])
      .map(id => pool.find(c => c.id === id)?.name)
      .filter(Boolean);

    if (stopIdx === 0) {
      const facts = (geoSub?.facts || []).slice(0, 3);
      return {
        desc: `Temukan ${country.name} pada peta Asia 2D menggunakan radar arah kompas dan odometer jarak km.`,
        studyTitle: `Bekal Geografi · ${country.name}`,
        studyHtml: `
          <p>${escapeHtml(basics?.summary || fact?.summary || '')}</p>
          <div class="qt-study-facts">
            <div><small>Kawasan PBB</small><strong>${escapeHtml(country.region)}</strong></div>
            <div><small>Koordinat</small><strong>${escapeHtml(formatCoordinates(country.lon, country.lat))}</strong></div>
            ${facts.map(f => `<div><small>${escapeHtml(f.label)}</small><strong>${escapeHtml(f.value)}</strong></div>`).join('')}
          </div>
        `,
      };
    }
    if (stopIdx === 1) {
      const second = phraseSub?.phrase;
      return {
        desc: `Dengarkan pelafalan sapaan "${fact?.reading || ''}" (${fact?.language || ''}), susun ubin suku katanya, lalu kuasai frasa harian.`,
        studyTitle: `Bekal Bahasa · ${fact?.language || country.name}`,
        studyHtml: `
          <div class="qt-study-phrase-row">
            <div>
              <small>Sapaan utama</small>
              <strong>${escapeHtml(fact?.script || '')} · ${escapeHtml(fact?.reading || '')}</strong>
              <span>Arti: "${escapeHtml(fact?.meaning || '')}"</span>
            </div>
            <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(fact?.script || '')}" data-qt-dossier-lang="${escapeHtml(fact?.lang || 'en-US')}" aria-label="Dengarkan sapaan utama">${SVG_PLAY}</button>
          </div>
          ${second?.reading ? `
            <div class="qt-study-phrase-row">
              <div>
                <small>${escapeHtml(phraseSub?.title || 'Frasa harian tambahan')}</small>
                <strong>${escapeHtml(second.script || second.reading)} · ${escapeHtml(second.reading)}</strong>
                <span>Arti: "${escapeHtml(second.meaning || '')}"</span>
              </div>
              <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(second.script || second.reading)}" data-qt-dossier-lang="${escapeHtml(second.lang || fact?.lang || 'en-US')}" aria-label="Dengarkan frasa tambahan">${SVG_PLAY}</button>
            </div>
          ` : ''}
          ${phraseSub?.body ? `<p>${escapeHtml(phraseSub.body)}</p>` : ''}
        `,
      };
    }
    if (stopIdx === 2) {
      const bespoke = BESPOKE_ETIQUETTE[country.id];
      return {
        desc: bespoke
          ? `Simulasi praktik etika langsung bersama ${bespoke.host}.`
          : `Nilai sikap santun dan pantang lokal di ${country.name} lewat dek kartu etika taktil.`,
        studyTitle: `Bekal Etika Tamu · ${fact?.capital || country.name}`,
        studyHtml: `
          <p>${escapeHtml(fact?.etiquette || '')}</p>
          ${bespoke ? `<p class="qt-study-note"><strong>Mini-game spesial aktif:</strong> ${escapeHtml(bespoke.host)}</p>` : ''}
          ${cultureSub?.body ? `<p class="qt-study-note">${escapeHtml(trimSentence(cultureSub.body, 175))}</p>` : ''}
        `,
      };
    }
    if (stopIdx === 3) {
      return {
        desc: `Kenali foto landmark asli dan kisah destinasi ikonik di ${placeSub?.location?.name || fact?.capital || country.name}.`,
        studyTitle: placeSub?.title || `Destinasi Khas · ${country.name}`,
        studyHtml: `
          <p>${escapeHtml(placeSub?.body || basics?.summary || fact?.summary || '')}</p>
          ${placeSub?.location?.name ? `<p class="qt-study-source">Lokasi: <strong>${escapeHtml(placeSub.location.name)}</strong>${placeSub?.source?.name ? ` · Sumber: ${escapeHtml(placeSub.source.name)}` : ''}</p>` : ''}
        `,
      };
    }
    if (stopIdx === 4) {
      return {
        desc: `Telusuri galeri fotografi asli dan cocokkan dokumentasi lokasi ikonik ${country.name}.`,
        studyTitle: `Bekal Galeri Visual · ${country.name}`,
        studyHtml: `<p>${escapeHtml(basics?.summary || fact?.summary || '')}</p>`,
      };
    }
    if (stopIdx === 5) {
      const wh = (geoSub?.facts || []).find(f => /warisan/i.test(f.label));
      return {
        desc: `Pelajari praktik budaya, tradisi autentik, dan warisan bersejarah khas ${country.name}.`,
        studyTitle: cultureSub?.title || `Warisan Budaya · ${country.name}`,
        studyHtml: `
          <p>${escapeHtml(cultureSub?.body || fact?.summary || '')}</p>
          ${wh?.value ? `<p class="qt-study-note"><strong>${escapeHtml(wh.label)}:</strong> ${escapeHtml(wh.value)}</p>` : ''}
          ${cultureSub?.source?.name ? `<p class="qt-study-source">Sumber: ${escapeHtml(cultureSub.source.name)}</p>` : ''}
        `,
      };
    }
    if (stopIdx === 6) {
      const second = phraseSub?.phrase;
      return {
        desc: `Kenali aksara asli "${fact?.script || ''}" dan praktikkan penggunaan frasa harian di ${fact?.capital || country.name}.`,
        studyTitle: `Bekal Aksara & Percakapan · ${fact?.language || country.name}`,
        studyHtml: `
          <div class="qt-study-phrase-row">
            <div>
              <small>Aksara & Sapaan</small>
              <strong>${escapeHtml(fact?.script || '')} · ${escapeHtml(fact?.reading || '')}</strong>
              <span>Arti: "${escapeHtml(fact?.meaning || '')}"</span>
            </div>
            <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(fact?.script || '')}" data-qt-dossier-lang="${escapeHtml(fact?.lang || 'en-US')}" aria-label="Dengarkan sapaan">${SVG_PLAY}</button>
          </div>
          ${second?.reading ? `<p class="qt-study-note"><strong>Frasa tambahan:</strong> ${escapeHtml(second.script || second.reading)} (${escapeHtml(second.reading)}) — "${escapeHtml(second.meaning || '')}"</p>` : ''}
        `,
      };
    }
    if (stopIdx === 7) {
      const facts = (geoSub?.facts || []).filter(f => !/^(ibu\s*kota|kawasan|bahasa)$/i.test(f.label || ''));
      return {
        desc: `Pelajari mata uang resmi, ibu kota, dan etika transaksi sehari-hari di ${fact?.capital || country.name}.`,
        studyTitle: `Bekal Ekonomi & Transaksi · ${fact?.capital || country.name}`,
        studyHtml: `
          <div class="qt-study-facts">
            <div><small>Ibu kota</small><strong>${escapeHtml(fact?.capital || '')}</strong></div>
            ${facts.map(f => `<div><small>${escapeHtml(f.label)}</small><strong>${escapeHtml(f.value)}</strong></div>`).join('')}
          </div>
          <p class="qt-study-note">${escapeHtml(fact?.etiquette || '')}</p>
        `,
      };
    }
    if (stopIdx === 8) {
      return {
        desc: `Kuasai kawasan PBB (UN M49), tetangga Asia terdekat, serta koordinat geografis ${country.name}.`,
        studyTitle: `Bekal Wawasan Wilayah · ${country.region}`,
        studyHtml: `
          <div class="qt-study-facts">
            <div><small>Kawasan PBB</small><strong>${escapeHtml(country.region)}</strong></div>
            <div><small>Koordinat</small><strong>${escapeHtml(formatCoordinates(country.lon, country.lat))}</strong></div>
          </div>
          ${neighborNames.length ? `<p class="qt-study-note"><strong>Tetangga Asia terdekat:</strong> ${escapeHtml(neighborNames.join(' · '))}</p>` : ''}
        `,
      };
    }
    const reqStops = buildCountryStops(country).slice(0, BOSS_STOP_IDX);
    return {
      desc: isBossUnlocked(doneStars)
        ? `Semua ${BOSS_STOP_IDX} pos telah tuntas! Ikuti ujian puncak 5 ronde lalu tekan stempel kayu fisik untuk mengesahkan paspor ${country.name} (+${XP_COUNTRY_BONUS} XP).`
        : `Selesaikan seluruh ${BOSS_STOP_IDX} pos di kiri terlebih dahulu untuk membuka meja Ujian Cap Paspor ${country.name}.`,
      studyTitle: `Syarat Pengesahan Paspor (${doneStars.filter(n => n < BOSS_STOP_IDX).length}/${BOSS_STOP_IDX} Pos)`,
      studyHtml: `
        <ul class="qt-boss-checklist">
          ${reqStops.map(st => {
            const ok = doneStars.includes(st.idx);
            return `<li class="${ok ? 'is-done' : ''}"><span>${ok ? SVG_CHECK : st.num}</span><strong>${escapeHtml(st.title)}</strong></li>`;
          }).join('')}
        </ul>
      `,
    };
  }

  // ---- Render Layar 3: Pohon Rute Landscape 7 Pos + Lembar Materi Lengkap ----
  function renderTrailView(country, store, pool = []) {
    const stops = buildCountryStops(country);
    const doneStars = getCountryStars(store, country.id);
    const starsCount = doneStars.length;
    const bossOpen = isBossUnlocked(doneStars);
    const maxUnlocked = getMaxUnlockedStopIdx(doneStars);
    if (state.selectedStopIdx > maxUnlocked) state.selectedStopIdx = maxUnlocked;
    const isStamped = store.conquered.includes(country.id) || starsCount === TOTAL_STOPS;
    const rankLabel = COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, starsCount)];
    const activeStop = stops[state.selectedStopIdx] || stops[0];
    const activeDone = doneStars.includes(activeStop.idx);
    const activeLocked = activeStop.idx > maxUnlocked || (activeStop.idx === BOSS_STOP_IDX && !bossOpen);
    const fact = ASIA_FACTS[country.id];
    const basics = basicsDataCache.get(country.id);
    const subjects = Array.isArray(basics?.subjects) ? basics.subjects : [];
    const geoSub = subjects.find(s => s.id === 'geografi');
    const placeSub = subjects.find(s => s.id === 'tempat');
    const cultureSub = subjects.find(s => s.id === 'budaya');
    const phraseSub = subjects.find(s => s.id === 'frasa');
    const profileHref = `/profil/${encodeURIComponent(countrySlug(country.name))}`;
    const neighborNames = (fact?.neighbors || [])
      .map(id => pool.find(c => c.id === id)?.name)
      .filter(Boolean);

    const studyBrief = buildStopStudyBrief(activeStop.idx, country, doneStars, pool);
    const treeKey = `${country.id}:${starsCount}`;
    const treeSettled = state.treeAnimatedKey === treeKey;
    state.treeAnimatedKey = treeKey;
    const naraMsg = state.lockedNotice
      ? state.lockedNotice
      : state.justCelebrated
        ? (state.justCelebrated.isFullStamp
            ? `Paspor ${country.name} tercap! +${state.justCelebrated.xp} XP.`
            : bossOpen && starsCount === BOSS_STOP_IDX
              ? `Semua 6 pos tuntas! Ujian Cap Paspor sekarang terbuka.`
              : `Bintang Pos 0${state.justCelebrated.stopIdx + 1} diraih! Lanjut ke ${activeStop.title}.`)
        : starsCount === TOTAL_STOPS
          ? `Kamu sudah jadi ${rankLabel} ${country.name}!`
          : `Pos ${activeStop.num} (${TRAIL_POINTS[state.selectedStopIdx]?.branch || 'Ekspedisi'}): baca bekal materinya di bawah lalu mulai bermain.`;

    const dossierTab = state.dossierTab || 'geo';
    let dossierBodyHtml = '';
    if (dossierTab === 'geo') {
      dossierBodyHtml = `
        <p class="qt-dossier-lead">${escapeHtml(basics?.summary || fact?.summary || '')}</p>
        <div class="qt-study-facts">
          <div><small>Ibu kota</small><strong>${escapeHtml(fact?.capital || '')}</strong></div>
          <div><small>Kawasan PBB</small><strong>${escapeHtml(country.region)}</strong></div>
          <div><small>Bahasa</small><strong>${escapeHtml(fact?.language || '')}</strong></div>
          ${(geoSub?.facts || []).filter(f => !/^(ibu\s*kota|kawasan|bahasa)$/i.test(String(f.label || '').trim())).map(f => `<div><small>${escapeHtml(f.label)}</small><strong>${escapeHtml(f.value)}</strong></div>`).join('')}
        </div>
        ${neighborNames.length ? `<p class="qt-study-note"><strong>Tetangga Asia:</strong> ${escapeHtml(neighborNames.join(' · '))}</p>` : ''}
      `;
    } else if (dossierTab === 'lang') {
      const p2 = phraseSub?.phrase;
      dossierBodyHtml = `
        <div class="qt-study-phrase-row">
          <div>
            <small>Sapaan utama (${escapeHtml(fact?.language || '')})</small>
            <strong>${escapeHtml(fact?.script || '')} · ${escapeHtml(fact?.reading || '')}</strong>
            <span>"${escapeHtml(fact?.meaning || '')}"</span>
          </div>
          <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(fact?.script || '')}" data-qt-dossier-lang="${escapeHtml(fact?.lang || 'en-US')}" aria-label="Dengarkan sapaan utama">${SVG_PLAY}</button>
        </div>
        ${p2?.reading ? `
          <div class="qt-study-phrase-row">
            <div>
              <small>${escapeHtml(phraseSub?.title || 'Frasa percakapan')}</small>
              <strong>${escapeHtml(p2.script || p2.reading)} · ${escapeHtml(p2.reading)}</strong>
              <span>"${escapeHtml(p2.meaning || '')}"</span>
            </div>
            <button type="button" class="qt-arrival-speak-btn" data-qt-dossier-speak="${escapeHtml(p2.script || p2.reading)}" data-qt-dossier-lang="${escapeHtml(p2.lang || fact?.lang || 'en-US')}" aria-label="Dengarkan frasa kedua">${SVG_PLAY}</button>
          </div>
        ` : ''}
        ${phraseSub?.body ? `<p class="qt-dossier-para">${escapeHtml(phraseSub.body)}</p>` : ''}
        <div class="qt-dossier-etiquette">
          <small>Etika Tamu Lokal</small>
          <p>${escapeHtml(fact?.etiquette || '')}</p>
        </div>
      `;
    } else {
      dossierBodyHtml = `
        ${placeSub ? `
          <div class="qt-dossier-story">
            <small>Destinasi · ${escapeHtml(placeSub.location?.name || fact?.capital || '')}</small>
            <h4>${escapeHtml(placeSub.title || '')}</h4>
            <p>${escapeHtml(placeSub.body || '')}</p>
          </div>
        ` : ''}
        ${cultureSub ? `
          <div class="qt-dossier-story">
            <small>Praktik Budaya${cultureSub.source?.name ? ` · ${escapeHtml(cultureSub.source.name)}` : ''}</small>
            <h4>${escapeHtml(cultureSub.title || '')}</h4>
            <p>${escapeHtml(cultureSub.body || '')}</p>
          </div>
        ` : ''}
        ${!placeSub && !cultureSub ? `<p class="qt-dossier-para">${escapeHtml(fact?.summary || 'Memuat materi lengkap negara...')}</p>` : ''}
      `;
    }

    const themeId = getCountrySceneryTheme(country.id, country.region);
    const themeLabel = getSceneryThemeLabel(themeId);
    const themePoints = getThemePanoramaPoints(themeId);

    return `
      <div class="qt-trail-panorama-wrap">
        <section class="qt-panorama-card qt-panorama-theme-${themeId}" aria-label="Peta Rute Ekspedisi ${TOTAL_STOPS} Pos ${escapeHtml(country.name)}">
          <div class="qt-panorama-head">
            <div class="qt-panorama-identity">
              <div class="qt-panorama-thumb">
                <img src="${escapeHtml(getCountryPhoto(country.id))}" alt="${escapeHtml(country.name)}" width="40" height="40" decoding="async" />
                ${isStamped ? `<span class="qt-banner-stamp" title="Paspor tercap">${SVG_CHECK}</span>` : ''}
              </div>
              <div class="qt-panorama-title-group">
                <div class="qt-panorama-title-row">
                  <h1>Jelajah ${escapeHtml(country.name)}</h1>
                  <span class="qt-stamp-iso">${escapeHtml(country.id)}</span>
                  <span class="qt-panorama-meta">${escapeHtml(country.region)} · <strong>${escapeHtml(rankLabel)}</strong> · ${escapeHtml(formatCoordinates(country.lon, country.lat))}</span>
                </div>
                <div class="qt-panorama-subrow">
                  <div class="qt-stars-row qt-stars-row--compact" aria-label="${starsCount} dari ${TOTAL_STOPS} bintang">
                    ${Array.from({ length: TOTAL_STOPS }, (_, i) => `
                      <span class="qt-star ${i < starsCount ? 'is-earned' : ''}">${i < starsCount ? SVG_STAR : SVG_STAR_OUTLINE}</span>
                    `).join('')}
                    <span class="qt-stars-num">${starsCount}/${TOTAL_STOPS} Pos</span>
                  </div>
                  <span class="qt-panorama-scenery-tag">${escapeHtml(themeLabel)}</span>
                </div>
              </div>
            </div>
            <div class="qt-panorama-head-right">
              ${typeof onOpenBasics === 'function' ? `
                <button type="button" class="qt-banner-basics qt-banner-basics--compact" data-qt-basics="${country.id}">
                  ${SVG_BOOK}
                  <span>Bacaan Dasar</span>
                </button>
              ` : ''}
              <svg class="qt-trail-compass-rose qt-trail-compass-rose--inline" viewBox="0 0 48 48" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true">
                <circle cx="24" cy="24" r="18" stroke-dasharray="2 3"/>
                <path d="M24 3v42M3 24h42"/>
                <polygon points="24,8 27,24 24,21 21,24" fill="currentColor" stroke="none"/>
              </svg>
            </div>
          </div>

          <div class="qt-panorama-viewport qt-pan-viewport" data-qt-route-host>
            <canvas class="qt-pan-map-canvas" data-qt-map-canvas aria-hidden="true"></canvas>

            <div class="qt-pan-scroll" data-qt-pan-scroll>
              <div class="qt-pan-world ${treeSettled ? 'is-settled' : ''}" data-qt-pan-world style="width:${PANORAMA_W}px;">
                ${buildPanoramicRoadsSvg(doneStars, state.selectedStopIdx)}
                ${buildRoadCruiserHtml()}

                ${stops.map((stop, idx) => {
                  const pt = themePoints[idx] || TRAIL_POINTS[idx];
                  const isDone = doneStars.includes(idx);
                  const isLocked = idx > maxUnlocked || (idx === BOSS_STOP_IDX && !bossOpen);
                  const isSelected = state.selectedStopIdx === idx;
                  const tierCls = pt.tier === 'seal' ? 'is-seal' : pt.tier === 'root' ? 'is-root' : pt.tier === 'deep' ? 'is-deep' : 'is-branch';
                  const cascadeDelay = idx * 35;
                  const shortSub = isLocked
                    ? `Selesaikan Pos ${String(Math.min(idx, maxUnlocked + 1)).padStart(2, '0')}`
                    : idx === BOSS_STOP_IDX
                      ? `Terbuka · +${XP_COUNTRY_BONUS} XP`
                      : pt.branch;
                  return `
                    <button
                      type="button"
                      class="qt-tree-node qt-tree-node--h qt-tree-node--pan ${tierCls} ${isDone ? 'is-done' : ''} ${isLocked ? 'is-locked is-clouded' : ''} ${isSelected ? 'is-selected' : ''}"
                      style="left:${pt.x}px; top:${(pt.y / PANORAMA_H) * 100}%; --node-delay:${cascadeDelay}ms;"
                      data-qt-node="${idx}"
                      aria-label="Pos ${stop.num}: ${escapeHtml(stop.title)} (${isLocked ? 'Tertutup awan' : isDone ? 'Selesai' : 'Siap dimainkan'})"
                    >
                      <span class="qt-node-ring" aria-hidden="true"></span>
                      <span class="qt-node-medal qt-node-medal--vector">
                        <span class="qt-node-icon">${isLocked ? SVG_LOCK : isDone ? SVG_CHECK : stop.icon}</span>
                      </span>
                      <span class="qt-node-badge">${isDone ? SVG_STAR : isLocked ? SVG_LOCK : stop.num}</span>
                      <span class="qt-tree-caption">
                        <strong>${isLocked ? `Pos ${stop.num} · Tertutup Awan` : escapeHtml(stop.title)}</strong>
                        <small>${escapeHtml(shortSub)}</small>
                      </span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <canvas class="qt-pan-cloud-canvas" data-qt-cloud-canvas aria-hidden="true"></canvas>

            <button type="button" class="qt-pan-arrow qt-pan-arrow--left" data-qt-pan-dir="-1" aria-label="Geser peta ke kiri">${SVG_BACK}</button>
            <button type="button" class="qt-pan-arrow qt-pan-arrow--right" data-qt-pan-dir="1" aria-label="Geser peta ke kanan">${SVG_ARROW_R}</button>

            <div class="qt-pan-scale" data-qt-map-scale aria-hidden="true">
              <span class="qt-pan-north" title="Arah Utara Sebenarnya">
                <svg data-qt-north-needle viewBox="0 0 24 24" width="20" height="20" fill="none">
                  <circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.2" opacity=".42"/>
                  <polygon points="12,3.5 14.8,12 12,10.3 9.2,12" fill="#c96b28"/>
                  <polygon points="12,20.5 14.8,12 12,13.7 9.2,12" fill="currentColor" opacity=".35"/>
                </svg>
                <span>U</span>
              </span>
              <span class="qt-pan-scale-rule">
                <i data-qt-scale-bar></i>
                <small data-qt-scale-label>100 km</small>
              </span>
            </div>

            <div class="qt-pan-hint" aria-hidden="true">
              <span>${state.lockedNotice
                ? escapeHtml(state.lockedNotice)
                : maxUnlocked === 0
                  ? 'Tahap 1 terbuka · Selesaikan Pos 01 untuk menyibak awan menuju Pos 02'
                  : maxUnlocked >= BOSS_STOP_IDX && starsCount === TOTAL_STOPS
                    ? `Seluruh ${TOTAL_STOPS} pos terbuka · Geser kiri–kanan untuk menelusuri peta negara`
                    : `Pos 01–${String(maxUnlocked + 1).padStart(2, '0')} terbuka · Selesaikan Pos ${String(maxUnlocked + 1).padStart(2, '0')} untuk menyibak awan berikutnya`}</span>
            </div>
          </div>
        </section>

        <footer class="qt-panorama-dock" aria-label="Panel kendali pos terpilih">
          <div class="qt-dock-left">
            <img class="qt-dock-nara" src="${isStamped ? '/landing/media/nara-stamp.webp' : '/landing/media/nara-map.webp'}" alt="Nara" width="40" height="40" />
            <div class="qt-dock-thumb">
              <img data-qt-brief-img src="${escapeHtml(activeStop.photo)}" alt="${escapeHtml(activeStop.title)}" width="54" height="44" decoding="async" />
            </div>
            <div class="qt-dock-info">
              <div class="qt-dock-kicker-row">
                <span class="qt-dock-step" data-qt-brief-step>Pos ${activeStop.num} dari ${String(TOTAL_STOPS).padStart(2, '0')} · ${escapeHtml(TRAIL_POINTS[activeStop.idx]?.branch || '')}</span>
                <span class="qt-dock-xp" data-qt-brief-badge>${activeLocked ? 'Terkunci' : activeDone ? 'Bintang diraih' : `+${activeStop.xp} XP`}</span>
              </div>
              <div class="qt-dock-title-row">
                <strong data-qt-brief-title>${escapeHtml(activeStop.title)}</strong>
                <span class="qt-dock-sep" aria-hidden="true">·</span>
                <p data-qt-brief-desc>${escapeHtml(studyBrief.desc)}</p>
              </div>
            </div>
          </div>
          <div class="qt-dock-actions">
            <button type="button" class="qt-btn-secondary qt-dock-study-btn" data-qt-open-materials>
              ${SVG_BOOK}
              <span>Materi & Dossier</span>
            </button>
            <button type="button" class="qt-btn-primary qt-dock-play-btn" data-qt-play-stop="${activeStop.idx}" ${activeLocked ? 'disabled' : ''}>
              <span>${activeLocked ? `Selesaikan ${BOSS_STOP_IDX} Pos Dulu` : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`}</span>
              ${activeLocked ? SVG_LOCK : SVG_ARROW_R}
            </button>
            ${starsCount === TOTAL_STOPS ? `
              <button type="button" class="qt-btn-secondary qt-dock-next-btn" data-qt-roulette title="Pilih negara berikutnya">
                ${SVG_SHUFFLE}
                <span>Acak Lagi</span>
              </button>
            ` : ''}
          </div>
        </footer>

        ${state.materialDrawerOpen ? `
          <div class="qt-drawer-backdrop" data-qt-close-materials></div>
          <aside class="qt-material-drawer" role="dialog" aria-modal="true" aria-label="Materi Pos dan Dossier Lengkap ${escapeHtml(country.name)}">
            <header class="qt-drawer-head">
              <div>
                <span class="qt-dossier-kicker">Bekal Pos ${activeStop.num} & Dossier Lengkap · ${escapeHtml(country.name)}</span>
                <h2>${escapeHtml(activeStop.title)} · ${escapeHtml(fact?.capital || country.name)}</h2>
              </div>
              <button type="button" class="qt-icon-btn" data-qt-close-materials aria-label="Tutup panel materi">${SVG_CLOSE}</button>
            </header>

            <div class="qt-drawer-body">
              <div class="qt-study-box" data-qt-study-box>
                <span class="qt-study-kicker" data-qt-study-title>${escapeHtml(studyBrief.studyTitle)}</span>
                <div class="qt-study-content" data-qt-study-content>${studyBrief.studyHtml}</div>
              </div>

              <section class="qt-dossier-card qt-dossier-card--drawer" aria-label="Dossier materi lengkap ${escapeHtml(country.name)}">
                <div class="qt-dossier-head">
                  <div>
                    <span class="qt-dossier-kicker">Arsip Ekspedisi · ${escapeHtml(country.name)}</span>
                    <h3>Dossier Ekspedisi ${escapeHtml(fact?.capital || country.name)}</h3>
                  </div>
                  <div class="qt-dossier-tabs" role="tablist" aria-label="Kategori materi negara">
                    <button type="button" role="tab" class="qt-dossier-tab ${dossierTab === 'geo' ? 'is-active' : ''}" data-qt-dossier-tab="geo" aria-selected="${dossierTab === 'geo'}">Geografi & Fakta</button>
                    <button type="button" role="tab" class="qt-dossier-tab ${dossierTab === 'lang' ? 'is-active' : ''}" data-qt-dossier-tab="lang" aria-selected="${dossierTab === 'lang'}">Bahasa & Etika</button>
                    <button type="button" role="tab" class="qt-dossier-tab ${dossierTab === 'culture' ? 'is-active' : ''}" data-qt-dossier-tab="culture" aria-selected="${dossierTab === 'culture'}">Tempat & Budaya</button>
                  </div>
                </div>
                <div class="qt-dossier-body">
                  ${dossierBodyHtml}
                </div>
              </section>
            </div>

            <footer class="qt-drawer-foot">
              <a class="qt-briefing-link" href="${profileHref}" target="_blank" rel="noopener">Profil Lengkap ${escapeHtml(country.name)} ↗</a>
              <button type="button" class="qt-btn-primary" data-qt-play-stop="${activeStop.idx}" ${activeLocked ? 'disabled' : ''}>
                <span>${activeLocked ? `Selesaikan ${BOSS_STOP_IDX} Pos Dulu` : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`}</span>
                ${activeLocked ? SVG_LOCK : SVG_ARROW_R}
              </button>
            </footer>
          </aside>
        ` : ''}
      </div>
    `;
  }

  // ---- Grand Passport Stamp Celebration Modal (5/5 Bintang!) ----
  function renderCelebrationModal() {
    const c = state.celebrationModal;
    if (!c) return '';
    return `
      <div class="qt-picker-backdrop" data-qt-close-celebration>
        <div class="qt-celebrate-card" role="dialog" aria-modal="true" aria-label="Paspor ${escapeHtml(c.countryName)} tercap">
          <div class="qt-celebrate-media">
            <img src="${escapeHtml(getCountryPhoto(c.countryId))}" alt="${escapeHtml(c.countryName)}" width="440" height="220" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-wax-seal" aria-label="Stempel tercap">
              <span>TERCAP</span>
              <small>+${c.xp} XP</small>
            </div>
            <div class="qt-burst-layer" aria-hidden="true">
              ${Array.from({ length: 12 }, (_, i) => `<i style="--bi:${i}"></i>`).join('')}
            </div>
          </div>
          <div class="qt-celebrate-body">
            <div class="qt-celebrate-nara">
              <img src="/landing/media/nara-stamp.webp" alt="Nara" width="58" height="58" />
              <div>
                <p class="qt-picker-eyebrow">PASPOR NEGARA RESMI TERCAP</p>
                <h2>${escapeHtml(c.rank)} · ${escapeHtml(c.countryName)}</h2>
              </div>
            </div>
            <div class="qt-celebrate-stars">
              ${Array.from({ length: TOTAL_STOPS }, () => `<span class="qt-star is-earned">${SVG_STAR}</span>`).join('')}
              <strong>${c.starsCount}/${TOTAL_STOPS} Bintang Lengkap</strong>
            </div>
            <div class="qt-celebrate-report">
              <span><strong>${c.flawlessCount || 0}/${TOTAL_STOPS}</strong> Pos Sempurna</span>
              <span class="qt-sep" aria-hidden="true">·</span>
              <span><strong>+${c.xp} XP</strong> Total Cap</span>
              ${c.flawlessBoss ? `<span class="qt-sep" aria-hidden="true">·</span><span class="qt-report-perfect">Ujian Tanpa Salah!</span>` : ''}
            </div>
            <p class="qt-celebrate-copy">Semua ${TOTAL_STOPS} pos pohon ekspedisi ${escapeHtml(c.countryName)} telah tuntas! Pin medali emas kini aktif di Atlas 3D dan paspormu.</p>
            <div class="qt-celebrate-actions">
              ${typeof onOpenCountryInAtlas === 'function' ? `
                <button type="button" class="qt-btn-primary" data-qt-view-atlas="${c.countryId}">
                  ${SVG_GLOBE}
                  <span>Lihat di Atlas 3D</span>
                </button>
              ` : ''}
              <button type="button" class="${typeof onOpenCountryInAtlas === 'function' ? 'qt-btn-secondary' : 'qt-btn-primary'}" data-qt-roulette>
                ${SVG_SHUFFLE}
                <span>Negara Berikutnya</span>
              </button>
              <button type="button" class="qt-btn-secondary" data-qt-go-lobby>
                <span>Semua 48 Negara</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---- Shared Post-Stop Action Footer (Continue Flow OR Back to Trail) ----
  function renderClaimFooter(stopIdx, country, customLabel = null) {
    const isBoss = stopIdx === BOSS_STOP_IDX;
    const isFlawless = (state.activePlay?.mistakes || 0) === 0;
    const label = customLabel || (isBoss
      ? `Cap Paspor ${country.name} (+${XP_COUNTRY_BONUS + (isFlawless ? XP_FLAWLESS_BONUS : 0)} XP)`
      : `Klaim & Lanjut Pos 0${stopIdx + 2}`);
    return `
      <div class="qt-stage-footer-row">
        ${isFlawless && !isBoss ? `<span class="qt-flawless-chip" title="Tuntas tanpa kesalahan">${SVG_STAR} Sempurna +${XP_FLAWLESS_BONUS} XP</span>` : ''}
        ${!isBoss ? `
          <button type="button" class="qt-btn-secondary" data-qt-claim-stop="trail">
            <span>Simpan ke Jalur</span>
          </button>
        ` : ''}
        <button type="button" class="qt-btn-primary" data-qt-claim-stop="${isBoss ? 'trail' : 'next'}">
          <span>${escapeHtml(label)}</span>
          ${SVG_ARROW_R}
        </button>
      </div>
    `;
  }

  function getPlayProgress(play) {
    if (!play) return { pct: 0, label: '' };
    if (play.kind === 'map') {
      return { pct: play.solved ? 100 : 28, label: play.solved ? 'Tercapai' : 'Cari di Peta' };
    }
    if (play.kind === 'greeting') {
      const total = play.extraPhrase ? 3 : 2;
      const cur = play.phase === 'listen' ? 1 : play.phase === 'assemble' ? 2 : 3;
      const pct = play.solved ? 100 : Math.round(((cur - 0.35) / total) * 100);
      return { pct, label: `Fase ${cur} / ${total}` };
    }
    if (play.kind === 'two-step-action') {
      const total = play.scene.steps.length;
      const cur = play.stepIdx + 1;
      return { pct: play.solved ? 100 : Math.round(((cur - 0.3) / total) * 100), label: `Langkah ${cur} / ${total}` };
    }
    if (play.kind === 'etiquette-judge') {
      const total = play.cards.length;
      const cur = play.cardIdx + 1;
      return { pct: play.solved ? 100 : Math.round(((cur - 0.3) / total) * 100), label: `Situasi ${cur} / ${total}` };
    }
    if (play.kind === 'geography') {
      const total = play.beats.length;
      const cur = play.beatIdx + 1;
      return { pct: play.solved ? 100 : Math.round(((cur - 0.3) / total) * 100), label: `Ronde ${cur} / ${total}` };
    }
    if (play.kind === 'boss-passport') {
      const total = play.questions.length + 1;
      const cur = play.verified ? total : play.qIdx + 1;
      return { pct: play.solved ? 100 : Math.round(((cur - 0.3) / total) * 100), label: play.verified ? 'Cap Paspor' : `Soal ${cur} / ${play.questions.length}` };
    }
    return { pct: play.solved ? 100 : 50, label: play.solved ? 'Selesai' : 'Praktik' };
  }

  // ---- Render Full-Stage Focused Interactive Play View ----
  function renderPlayView(country) {
    const play = state.activePlay;
    const fact = ASIA_FACTS[country.id];
    const stops = buildCountryStops(country);
    const stop = stops[play.stopIdx];
    const stageAnim = state.animKind === 'stage' ? ' qt-anim-stage' : '';
    const stepAnim = state.animKind === 'step' ? ' qt-anim-step' : '';
    const photoAnim = state.animKind === 'step' ? ' qt-anim-photo' : '';
    const prog = getPlayProgress(play);
    let bodyHtml = '';

    if (play.kind === 'map') {
      const radarClass = play.solved ? 'is-good' : play.lastWrong ? 'is-warn' : '';
      const needleDeg = play.solved ? 0 : (play.lastWrong?.bearing?.angle ?? 0);
      const kmDisplay = play.solved ? '0' : play.lastWrong ? play.lastWrong.km.toLocaleString('id-ID') : '—';
      const radarCopy = play.solved
        ? `<strong>Mendarat di ${escapeHtml(country.name)}!</strong> Ibu kota ${escapeHtml(fact.capital)}, kawasan ${escapeHtml(country.region)}.`
        : play.lastWrong
          ? `<strong>${escapeHtml(play.lastWrong.name)}</strong> belum tepat. Arahkan ke <strong>${escapeHtml(play.lastWrong.bearing.label)}</strong>.`
          : `Petunjuk: ibu kota <strong>${escapeHtml(fact.capital)}</strong> · kawasan <strong>${escapeHtml(country.region)}</strong>. Ketuk langsung lokasi ${escapeHtml(country.name)} di peta.`;

      bodyHtml = `
        <div class="qt-stage-map${stageAnim}">
          <div class="qt-stage-head-row">
            <div>
              <p class="qt-stage-eyebrow">Pos 01 · Kompas Peta Asia</p>
              <h2>Temukan ${escapeHtml(country.name)}</h2>
            </div>
            <div class="qt-stage-tools">
              <button type="button" class="qt-chip-btn" data-qt-map-zoom>Fokus ${escapeHtml(country.region)}</button>
              <button type="button" class="qt-chip-btn is-amber" data-qt-map-reveal ${play.attempts >= 2 && !play.solved ? '' : 'hidden'}>Tunjukkan Lokasi</button>
            </div>
          </div>
          <div class="qt-radar-hud ${radarClass}" data-qt-map-feedback>
            <div class="qt-radar-dial-wrap">
              <span class="qt-compass-dial" aria-hidden="true">
                <span class="qt-compass-needle-dial" data-qt-map-needle style="transform:rotate(${needleDeg}deg)">${play.solved ? SVG_CHECK : SVG_COMPASS}</span>
              </span>
              <div class="qt-radar-copy" data-qt-map-copy>${radarCopy}</div>
            </div>
            <div class="qt-odometer-box" aria-label="Jarak ke target dalam kilometer">
              <strong data-qt-map-odo>${kmDisplay}</strong>
              <small>km</small>
            </div>
          </div>
          <div class="qt-map-canvas-wrap">
            <canvas class="qt-map-canvas" id="qt-play-map-canvas" aria-label="Peta Asia 2D interaktif"></canvas>
            <div class="qt-map-zoom-pad" aria-label="Kontrol zoom peta">
              <button type="button" class="qt-zoom-btn" data-qt-map-in aria-label="Perbesar peta" title="Perbesar">${SVG_PLUS}</button>
              <button type="button" class="qt-zoom-btn" data-qt-map-out aria-label="Perkecil peta" title="Perkecil">${SVG_MINUS}</button>
              <button type="button" class="qt-zoom-btn" data-qt-map-reset aria-label="Reset peta" title="Reset posisi">${SVG_RESET}</button>
            </div>
          </div>
          <div class="qt-stage-footer" data-qt-map-footer ${play.solved ? '' : 'hidden'}>
            ${renderClaimFooter(0, country)}
          </div>
        </div>
      `;
    } else if (play.kind === 'greeting') {
      const slots = Array.isArray(play.slots) ? play.slots : play.targetTiles.map(() => null);
      const filledCount = slots.filter(Boolean).length;
      const isAssembleLocked = play.assembleSolved || play.solved;
      const isPhase3 = play.phase === 'phrase2' && play.extraPhrase;
      const activeScript = isPhase3 ? play.extraPhrase.script : fact.script;
      const activeRead = isPhase3
        ? play.extraPhrase.reading
        : (play.phase === 'listen' ? fact.reading : 'Seret atau ketuk keping untuk mengisi slot');

      const assembledPreview = slots
        .map(id => (id ? play.tileDeck.find(t => t.id === id)?.text || '' : '___'))
        .join(' · ');

      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img class="${photoAnim}" src="${escapeHtml(stop.photo)}" alt="${escapeHtml(country.name)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(fact.capital)}, ${escapeHtml(country.name)}</span>
              <p class="qt-stage-caption">Bahasa ${escapeHtml(fact.language)} · ${play.extraPhrase ? '3 fase audio & frasa' : '2 fase audio & susun'}</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-phase-pills">
              <span class="qt-phase-pill ${play.phase === 'listen' ? 'is-now' : 'is-done'}">1. Dengar</span>
              <span class="qt-phase-pill ${play.phase === 'assemble' ? 'is-now' : (play.assembleSolved || play.solved) ? 'is-done' : ''}">2. Susun</span>
              ${play.extraPhrase ? `<span class="qt-phase-pill ${play.phase === 'phrase2' ? 'is-now' : play.solved ? 'is-done' : ''}">3. Frasa Harian</span>` : ''}
            </div>

            <div class="qt-step-content${stepAnim}">
              <div class="qt-audio-hero ${play.speaking ? 'is-speaking' : ''}">
                <div class="qt-script-block">
                  <strong class="qt-script-main">${escapeHtml(activeScript)}</strong>
                  <span class="qt-script-read">${escapeHtml(activeRead)}</span>
                </div>
                <div class="qt-audio-right">
                  <div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
                  <div class="qt-audio-btns">
                    <button type="button" class="qt-audio-btn is-primary" data-qt-speak-rate="1">
                      ${SVG_PLAY}
                      <span>1.0x</span>
                    </button>
                    <button type="button" class="qt-audio-btn" data-qt-speak-rate="0.75">
                      <span>0.75x</span>
                    </button>
                  </div>
                </div>
              </div>
              ${play.voiceFallbackNote ? `<p class="qt-voice-note">${escapeHtml(play.voiceFallbackNote)}</p>` : ''}

              ${play.phase === 'listen' ? `
                <p class="qt-stage-prompt">Dengarkan sapaan bahasa ${escapeHtml(fact.language)} di atas, lalu pilih artinya:</p>
                <div class="qt-options-list">
                  ${play.options.map((opt, i) => {
                    const isPicked = play.picked === i;
                    const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : (play.listenSolved && opt.correct ? 'is-good' : '');
                    return `
                      <button type="button" class="qt-opt-btn ${cls}" data-qt-greeting-opt="${i}" ${play.listenSolved ? 'disabled' : ''}>
                        <span>${escapeHtml(opt.label)}</span>
                        ${isPicked || (play.listenSolved && opt.correct) ? `<span class="qt-opt-mark">${opt.correct ? SVG_CHECK : SVG_CLOSE}</span>` : ''}
                      </button>
                    `;
                  }).join('')}
                </div>
                ${play.listenSolved ? `
                  <p class="qt-feedback is-good"><span><strong>Tepat!</strong> "${escapeHtml(fact.reading)}" berarti "${escapeHtml(fact.meaning)}".</span></p>
                ` : play.picked !== null ? `
                  <p class="qt-feedback is-warn"><span>Belum tepat, dengarkan lagi lalu pilih arti yang pas!</span></p>
                ` : ''}
              ` : play.phase === 'assemble' ? `
                <div class="qt-slot-head">
                  <p class="qt-stage-prompt">Susun <strong>${play.targetTiles.length} keping</strong> untuk "${escapeHtml(fact.meaning)}" (bisa digeser tukar posisi):</p>
                  <div class="qt-slot-tools">
                    ${!isAssembleLocked ? `<button type="button" class="qt-mini-tool" data-qt-tile-hint>Petunjuk</button>` : ''}
                    ${filledCount > 0 && !isAssembleLocked ? `<button type="button" class="qt-mini-tool" data-qt-tile-clear>Kosongkan</button>` : ''}
                  </div>
                </div>

                <div class="qt-slot-board ${play.assembleWrong ? 'is-shake' : ''} ${isAssembleLocked ? 'is-good' : ''}" data-qt-slot-board aria-label="Papan slot susun sapaan">
                  <div class="qt-slot-row">
                    ${slots.map((tileId, idx) => {
                      const tile = tileId ? play.tileDeck.find(t => t.id === tileId) : null;
                      const isMatch = Boolean(tile && play.assembleWrong && tile.text.toLowerCase() === play.targetTiles[idx].toLowerCase());
                      const isWrong = Boolean(tile && play.assembleWrong && !isMatch);
                      return `
                        <div class="qt-slot ${tile ? 'is-filled' : 'is-empty'} ${isAssembleLocked ? 'is-locked-good' : ''} ${isMatch ? 'is-slot-match' : ''} ${isWrong ? 'is-slot-wrong' : ''}" data-qt-drop-slot="${idx}" style="--slot-idx:${idx}">
                          <span class="qt-slot-num" aria-hidden="true">${idx + 1}</span>
                          ${tile ? `
                            <button type="button" class="qt-tile is-placed" data-qt-drag-tile="${tile.id}" data-qt-from-slot="${idx}" ${isAssembleLocked ? 'disabled' : ''} aria-label="Keping ${escapeHtml(tile.text)} di slot ${idx + 1}. Seret untuk geser posisi, panah kiri/kanan, atau klik untuk lepas.">
                              <span class="qt-tile-grip" aria-hidden="true"><i></i><i></i><i></i></span>
                              <span class="qt-tile-label">${escapeHtml(tile.text)}</span>
                            </button>
                          ` : `<span class="qt-slot-empty-hint" aria-hidden="true">Slot ${idx + 1}</span>`}
                        </div>
                      `;
                    }).join('')}
                  </div>
                  <div class="qt-slot-preview">
                    <span>Susunan: <strong>${escapeHtml(assembledPreview)}</strong></span>
                    <small>${filledCount}/${play.targetTiles.length} slot</small>
                  </div>
                </div>

                <div class="qt-bank-wrap" data-qt-bank-drop>
                  <div class="qt-bank-head">
                    <span>Keping tersedia</span>
                    <small>1 keping pengecoh tidak dipakai · seret langsung ke slot</small>
                  </div>
                  <div class="qt-tile-bank">
                    ${play.tileDeck.map(t => {
                      const used = slots.includes(t.id);
                      return `
                        <button type="button" class="qt-tile is-bank ${used ? 'is-used' : ''}" data-qt-drag-tile="${t.id}" data-qt-from-bank="1" data-qt-tile-pick="${t.id}" ${used || isAssembleLocked ? 'disabled' : ''}>
                          <span class="qt-tile-label">${escapeHtml(t.text)}</span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>

                ${play.assembleWrong ? `<p class="qt-feedback is-warn"><span>Urutannya belum pas. <strong>Seret langsung keping antar-slot</strong> untuk menukar posisi, atau seret keping dari bawah untuk mengganti!</span></p>` : ''}
                ${isAssembleLocked ? `<p class="qt-feedback is-good"><span><strong>Lancar!</strong> Susunan "${escapeHtml(play.targetTiles.join(' '))}" sudah tepat!</span></p>` : ''}
              ` : `
                <p class="qt-stage-prompt">Frasa kedua dari ${escapeHtml(country.name)}: apa arti <strong>"${escapeHtml(play.extraPhrase.reading)}"</strong>?</p>
                <div class="qt-options-list">
                  ${play.extraPhrase.options.map((opt, i) => {
                    const isPicked = play.phrase2Picked === i;
                    const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : (play.solved && opt.correct ? 'is-good' : '');
                    return `
                      <button type="button" class="qt-opt-btn ${cls}" data-qt-phrase2-opt="${i}" ${play.solved ? 'disabled' : ''}>
                        <span>${escapeHtml(opt.label)}</span>
                        ${isPicked || (play.solved && opt.correct) ? `<span class="qt-opt-mark">${opt.correct ? SVG_CHECK : SVG_CLOSE}</span>` : ''}
                      </button>
                    `;
                  }).join('')}
                </div>
                ${play.solved ? `
                  <p class="qt-feedback is-good"><span><strong>Mantap!</strong> ${escapeHtml(play.extraPhrase.context || `"${play.extraPhrase.reading}" berarti "${play.extraPhrase.meaning}".`)}</span></p>
                ` : play.phrase2Picked !== null ? `
                  <p class="qt-feedback is-warn"><span>Belum tepat, dengarkan lagi pelafalannya dan coba pilih ulang!</span></p>
                ` : ''}
              `}
            </div>

            <div class="qt-stage-footer">
              ${play.phase === 'listen' && play.listenSolved ? `
                <button type="button" class="qt-btn-primary" data-qt-greeting-phase2>
                  <span>Lanjut Susun Sapaan</span>
                  ${SVG_ARROW_R}
                </button>
              ` : play.phase === 'assemble' && play.assembleSolved && play.extraPhrase ? `
                <button type="button" class="qt-btn-primary" data-qt-greeting-phase3>
                  <span>Lanjut Frasa Harian</span>
                  ${SVG_ARROW_R}
                </button>
              ` : play.solved ? renderClaimFooter(1, country) : `<span class="qt-footer-hint">Selesaikan langkah ini untuk lanjut</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'chopsticks') {
      const s = play.scene;
      const pose = play.picked || 'idle';
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
              <p class="qt-stage-caption">Praktik etika meja makan Jepang</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <p class="qt-stage-eyebrow">POS 03 · PRAKTIK ETIKA MEJA (JEPANG)</p>
              <h2>${escapeHtml(s.prompt)}</h2>
              <div class="qt-hotspot-stage">
                <div class="qt-tabletop" aria-hidden="true">
                  <div class="qt-bowl"><span>Ramen</span></div>
                  <div class="qt-hashioki"><span>Hashioki</span></div>
                  <div class="qt-sticks is-pose-${pose}"><i></i><i></i></div>
                </div>
                <div class="qt-hotspot-scene" role="group" aria-label="Zona letak sumpit di meja ramen">
                  ${s.zones.map((z, idx) => {
                    const isPicked = play.picked === z.id;
                    const cls = isPicked ? (z.best ? 'is-good' : 'is-warn') : (play.solved && z.best ? 'is-good' : '');
                    return `
                      <button type="button" class="qt-hotspot-zone ${cls}" data-qt-chopstick="${z.id}" ${play.solved ? 'disabled' : ''}>
                        <span class="qt-hotspot-badge">${idx + 1}</span>
                        <strong>${escapeHtml(z.label)}</strong>
                        <small>${escapeHtml(z.sub)}</small>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.solved ? renderClaimFooter(2, country) : `<span class="qt-footer-hint">Pilih posisi sumpit yang tepat</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'cup-shake') {
      const s = play.scene;
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
              <p class="qt-stage-caption">Tradisi jamuan kopi Qahwa</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <p class="qt-stage-eyebrow">POS 03 · PRAKTIK JAMUAN QAHWA</p>
              <h2>${escapeHtml(s.prompt)}</h2>
              <div class="qt-interactive-box">
                <div class="qt-cup-visual ${play.shakes > 0 ? 'is-shaking' : ''}" aria-hidden="true">
                  <div class="qt-cup-body"></div>
                  <span>${play.shakes} / 3</span>
                </div>
                <div class="qt-cup-actions">
                  <button type="button" class="qt-btn-primary" data-qt-cup="shake" ${play.solved ? 'disabled' : ''}>Goyangkan Cangkir (${play.shakes}/3)</button>
                  <button type="button" class="qt-btn-secondary" data-qt-cup="flip" ${play.solved ? 'disabled' : ''}>Balikkan Cangkir</button>
                  <button type="button" class="qt-btn-secondary" data-qt-cup="left" ${play.solved ? 'disabled' : ''}>Serahkan Tangan Kiri</button>
                </div>
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.solved ? renderClaimFooter(2, country) : `<span class="qt-footer-hint">Lakukan isyarat tangan yang santun</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'wai-height') {
      const s = play.scene;
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
              <p class="qt-stage-caption">Tata krama salam Wai di Thailand</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <p class="qt-stage-eyebrow">POS 03 · PRAKTIK SALAM WAI</p>
              <h2>${escapeHtml(s.prompt)}</h2>
              <div class="qt-hotspot-stage">
                <div class="qt-hotspot-scene" role="group" aria-label="Zona tinggi telapak tangan salam Wai">
                  ${s.levels.map((lv, idx) => {
                    const isPicked = play.picked === lv.id;
                    const cls = isPicked ? (lv.best ? 'is-good' : 'is-warn') : (play.solved && lv.best ? 'is-good' : '');
                    return `
                      <button type="button" class="qt-hotspot-zone ${cls}" data-qt-wai="${lv.id}" ${play.solved ? 'disabled' : ''}>
                        <span class="qt-hotspot-badge">${idx + 1}</span>
                        <strong>${escapeHtml(lv.label)}</strong>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.solved ? renderClaimFooter(2, country) : `<span class="qt-footer-hint">Pilih tinggi telapak tangan yang sesuai</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'two-step-action') {
      const s = play.scene;
      const cur = s.steps[play.stepIdx];
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
              <p class="qt-stage-caption">Langkah ${play.stepIdx + 1} dari ${s.steps.length}</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <p class="qt-stage-eyebrow">POS 03 · ${escapeHtml(cur.badge)}</p>
              <h2>${escapeHtml(cur.prompt)}</h2>
              <div class="qt-options-list">
                ${cur.actions.map(act => {
                  const isPicked = play.picked === act.id;
                  const cls = isPicked ? (act.best ? 'is-good' : 'is-warn') : '';
                  return `
                    <button type="button" class="qt-opt-btn ${cls}" data-qt-twostep="${act.id}" ${play.stepPassed || play.solved ? 'disabled' : ''}>
                      <span>${escapeHtml(act.label)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved || play.stepPassed ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.stepPassed && !play.solved ? `
                <button type="button" class="qt-btn-primary" data-qt-twostep-next>
                  <span>Lanjut Langkah ${play.stepIdx + 2} / ${s.steps.length}</span>
                  ${SVG_ARROW_R}
                </button>
              ` : play.solved ? renderClaimFooter(2, country) : `<span class="qt-footer-hint">Pilih tindakan paling santun</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'etiquette-judge') {
      const cur = play.cards[play.cardIdx];
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img class="${photoAnim}" src="${escapeHtml(play.photo)}" alt="${escapeHtml(country.name)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(play.host)}</span>
              <p class="qt-stage-caption">Uji Etika & Budaya · Kartu ${play.cardIdx + 1} dari ${play.cards.length}</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <p class="qt-stage-eyebrow">Pos 03 · ${escapeHtml(cur.kicker || 'Uji Etika')} (${play.cardIdx + 1} / ${play.cards.length})</p>
              <div class="qt-swipe-deck">
                <div class="qt-swipe-card ${play.verdict === 'right' ? 'is-good' : play.verdict === 'wrong' ? 'is-warn' : ''}" data-qt-etiquette-swipe tabindex="0" aria-label="Kartu etika: geser kiri untuk Pantang, geser kanan untuk Santun">
                  <div class="qt-swipe-stamp-cue">
                    <span class="qt-swipe-cue-left">← Geser kiri: Pantang</span>
                    <span class="qt-swipe-cue-right">Geser kanan: Santun →</span>
                  </div>
                  <p>${escapeHtml(cur.statement)}</p>
                </div>
                <div class="qt-judge-btns">
                  <button type="button" class="qt-judge-btn is-avoid" data-qt-judge="avoid" ${play.cardPassed || play.solved ? 'disabled' : ''}>
                    ${SVG_CLOSE}
                    <span>Pantang (Hindari)</span>
                  </button>
                  <button type="button" class="qt-judge-btn is-do" data-qt-judge="do" ${play.cardPassed || play.solved ? 'disabled' : ''}>
                    ${SVG_CHECK}
                    <span>Santun (Lakukan)</span>
                  </button>
                </div>
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved || play.cardPassed ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.cardPassed && !play.solved ? `
                <button type="button" class="qt-btn-primary" data-qt-judge-next>
                  <span>Situasi Berikutnya (${play.cardIdx + 2}/${play.cards.length})</span>
                  ${SVG_ARROW_R}
                </button>
              ` : play.solved ? renderClaimFooter(2, country) : `<span class="qt-footer-hint">Nilai apakah sikap ini patut dilakukan atau dihindari</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'geography') {
      const beat = play.beats[play.beatIdx];
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img class="${photoAnim}" src="${escapeHtml(beat.photo || stop.photo)}" alt="${escapeHtml(country.name)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(country.name)} · ${escapeHtml(country.region)}</span>
              <p class="qt-stage-caption">Ronde ${play.beatIdx + 1} dari ${play.beats.length} · ${escapeHtml(beat.kicker)}</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <div class="qt-host-banner">
                <span class="qt-host-avatar" aria-hidden="true">${escapeHtml((fact?.capital || country.name).charAt(0).toUpperCase())}</span>
                <div>
                  <strong>Tuan Rumah · ${escapeHtml(fact?.capital || country.name)}</strong>
                  <small>${play.beatPassed || play.solved ? 'Bagus! Catatan budayanya tersimpan.' : `Ronde ${play.beatIdx + 1} dari ${play.beats.length} · ${escapeHtml(beat.kicker)}`}</small>
                </div>
              </div>
              <h2>${escapeHtml(beat.title)}</h2>
              <div class="qt-options-list">
                ${beat.options.map((opt, i) => {
                  const isPicked = play.picked === i;
                  const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : '';
                  return `
                    <button type="button" class="qt-opt-btn ${cls}" data-qt-geo-opt="${i}" ${play.beatPassed || play.solved ? 'disabled' : ''}>
                      <span>${escapeHtml(opt.label)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved || play.beatPassed ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.beatPassed && !play.solved ? `
                <button type="button" class="qt-btn-primary" data-qt-geo-next>
                  <span>Lanjut Ronde ${play.beatIdx + 2} / ${play.beats.length}</span>
                  ${SVG_ARROW_R}
                </button>
              ` : play.solved ? renderClaimFooter(play.stopIdx, country) : `<span class="qt-footer-hint">Pilih satu jawaban yang paling cocok</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'bow') {
      const s = play.scene;
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
              <p class="qt-stage-caption">Ujian akhir cap paspor Jepang</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <p class="qt-stage-eyebrow">Pos 07 · Ujian Cap Paspor (Ojigi)</p>
              <h2>${escapeHtml(s.prompt)}</h2>
              <div class="qt-bow-box">
                <div class="qt-bow-figure" aria-hidden="true">
                  <svg viewBox="0 0 120 110" width="96" height="88" fill="none">
                    <line x1="16" y1="96" x2="104" y2="96" stroke="currentColor" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>
                    <line x1="56" y1="96" x2="56" y2="62" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
                    <g transform="rotate(${play.angle} 56 62)">
                      <line x1="56" y1="62" x2="56" y2="30" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>
                      <circle cx="56" cy="18" r="9.5" fill="currentColor"/>
                    </g>
                  </svg>
                  <div class="qt-bow-readout">
                    <strong id="qt-bow-deg">${play.angle}°</strong>
                    <small>${play.angle < 22 ? 'Eshaku (santai)' : play.angle <= 37 ? 'Keirei (hormat formal)' : 'Saikeirei (sangat dalam)'}</small>
                  </div>
                </div>
                <input type="range" min="0" max="48" value="${play.angle}" class="qt-bow-slider" data-qt-bow-slider aria-label="Sudut membungkuk Ojigi dalam derajat" ${play.solved ? 'disabled' : ''} />
                ${!play.solved ? `<button type="button" class="qt-btn-primary" data-qt-bow-submit>Lakukan Bungkukan (${play.angle}°)</button>` : ''}
              </div>
              ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            </div>
            <div class="qt-stage-footer">
              ${play.solved ? renderClaimFooter(BOSS_STOP_IDX, country) : `<span class="qt-footer-hint">Geser pengatur sudut lalu lakukan bungkukan</span>`}
            </div>
          </div>
        </div>
      `;
    } else if (play.kind === 'boss-passport') {
      const curQ = play.questions[play.qIdx];
      const livesHtml = `
        <div class="qt-boss-lives" aria-label="Sisa ${play.lives} dari ${play.maxLives} nyawa paspor">
          ${Array.from({ length: play.maxLives }, (_, i) => `
            <span class="qt-heart ${i < play.lives ? 'is-full' : 'is-lost'}">${i < play.lives ? SVG_HEART_FULL : SVG_HEART_EMPTY}</span>
          `).join('')}
        </div>
      `;
      bodyHtml = `
        <div class="qt-stage-card${stageAnim}">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(play.photo)}" alt="${escapeHtml(country.name)}" width="440" height="524" decoding="async" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-stage-photo-meta">
              <span class="qt-stage-tag">${escapeHtml(play.host)}</span>
              <p class="qt-stage-caption">${play.failed ? 'Nyawa paspor habis · coba ulang' : play.verified ? 'Siap dicap resmi (+60 XP)' : `Ujian 3 ronde · ${play.lives}/${play.maxLives} nyawa tersisa`}</p>
            </div>
          </div>
          <div class="qt-stage-body">
            <div class="qt-step-content${stepAnim}">
              <div class="qt-boss-head-row">
                <p class="qt-stage-eyebrow">Pos 07 · ${play.failed ? 'Verifikasi Terhenti' : play.verified ? 'Pengesahan Cap Paspor' : escapeHtml(curQ.kicker)}</p>
                ${livesHtml}
              </div>
              ${play.failed ? `
                <div class="qt-boss-fail-box">
                  <h2>Nyawa Paspor Habis</h2>
                  <p>Petugas imigrasi ${escapeHtml(country.name)} meminta verifikasi ulang. Kamu bisa mengulang ujian sekarang atau meninjau ulang Pos 01 sampai 06 di jalur.</p>
                  <div class="qt-boss-fail-actions">
                    <button type="button" class="qt-btn-primary" data-qt-boss-retry>
                      ${SVG_RESET}
                      <span>Ulangi Ujian Paspor</span>
                    </button>
                    <button type="button" class="qt-btn-secondary" data-qt-back-trail>
                      <span>Kembali ke Jalur</span>
                    </button>
                  </div>
                </div>
              ` : !play.verified ? `
                <h2>${escapeHtml(curQ.prompt)}</h2>
                ${curQ.hasAudio ? `
                  <div class="qt-audio-hero is-compact ${play.speaking ? 'is-speaking' : ''}">
                    <div class="qt-script-block">
                      <strong class="qt-script-main">${escapeHtml(curQ.audioScript)}</strong>
                      <span class="qt-script-read">Uji dengar tanpa panduan latin</span>
                    </div>
                    <div class="qt-audio-right">
                      <div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
                      <button type="button" class="qt-audio-btn is-primary" data-qt-boss-audio>
                        ${SVG_PLAY}
                        <span>Dengar</span>
                      </button>
                    </div>
                  </div>
                ` : ''}
                <div class="qt-options-list">
                  ${curQ.options.map((opt, i) => {
                    const isPicked = play.picked === i;
                    const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : '';
                    return `
                      <button type="button" class="qt-opt-btn ${cls}" data-qt-boss-opt="${i}" ${play.qPassed ? 'disabled' : ''}>
                        <span>${escapeHtml(opt.label)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${play.feedback ? `<p class="qt-feedback ${play.qPassed ? 'is-good' : 'is-warn'}"><span>${escapeHtml(play.feedback)}</span></p>` : ''}
              ` : `
                <div class="qt-stamp-pad">
                  <p class="qt-feedback is-good"><span>${escapeHtml(play.feedback)}</span></p>
                  <div class="qt-stamp-hold-wrap">
                    <button type="button" class="qt-stamp-hold-btn ${play.stamped ? 'is-stamped' : ''}" data-qt-press-stamp ${play.stamped ? 'disabled' : ''}>
                      <span class="qt-stamp-hold-bar" aria-hidden="true"></span>
                      <span class="qt-stamp-press-ring">${SVG_STAMP}</span>
                      <strong>${play.stamped ? `PASPOR ${escapeHtml(country.name.toUpperCase())} TERCAP!` : `TEKAN & TAHAN STEMPEL ${escapeHtml(country.name.toUpperCase())}`}</strong>
                      <small>${play.stamped ? `+${XP_COUNTRY_BONUS + (play.mistakes === 0 ? XP_FLAWLESS_BONUS : 0)} XP diraih dan disinkronkan ke Meja Ekspedisi` : `Tekan-tahan atau ketuk tombol stempel kayu (+${XP_COUNTRY_BONUS}${play.mistakes === 0 ? ` +${XP_FLAWLESS_BONUS} Sempurna` : ''} XP)`}</small>
                    </button>
                    ${play.stamped ? `<span class="qt-stamp-ink-mark">SAH · ${escapeHtml(country.id)}</span>` : ''}
                  </div>
                </div>
              `}
            </div>
            <div class="qt-stage-footer">
              ${!play.failed && !play.verified && play.qPassed ? `
                <button type="button" class="qt-btn-primary" data-qt-boss-next>
                  <span>${play.qIdx + 1 < play.questions.length ? `Lanjut Ronde ${play.qIdx + 2} / ${play.questions.length}` : 'Buka Meja Stempel'}</span>
                  ${SVG_ARROW_R}
                </button>
              ` : `<span class="qt-footer-hint">${play.failed ? 'Ulangi ujian atau tinjau kembali jalur negara' : play.verified ? 'Tekan stempel kayu untuk menyelesaikan negara ini' : 'Jawab tepat untuk menjaga nyawa paspor'}</span>`}
            </div>
          </div>
        </div>
      `;
    }

    const canShowNote = play.stopIdx < BOSS_STOP_IDX && Boolean(play.pocketNote);
    const note = play.pocketNote;
    const noteSheetHtml = canShowNote && play.noteOpen ? `
      <div class="qt-note-backdrop" data-qt-close-note>
        <div class="qt-note-sheet" role="dialog" aria-modal="true" aria-label="Catatan saku Nara untuk ${escapeHtml(country.name)}">
          <header class="qt-note-head">
            <div class="qt-note-title-wrap">
              <img src="/landing/media/nara-map.webp" alt="" width="34" height="34" />
              <div>
                <span class="qt-note-kicker">Catatan Saku Nara</span>
                <h3>${escapeHtml(country.name)} · ${escapeHtml(note.capital)}</h3>
              </div>
            </div>
            <button type="button" class="qt-icon-btn" data-qt-close-note aria-label="Tutup catatan Nara">${SVG_CLOSE}</button>
          </header>
          <div class="qt-note-grid">
            <div class="qt-note-row qt-note-greeting">
              <div>
                <small>Sapaan (${escapeHtml(note.language)})</small>
                <strong>${escapeHtml(note.script)} · ${escapeHtml(note.reading)}</strong>
                <span>Artinya: "${escapeHtml(note.meaning)}"</span>
              </div>
              <button type="button" class="qt-audio-btn is-primary" data-qt-note-audio>${SVG_PLAY}<span>Dengar</span></button>
            </div>
            <div class="qt-note-row">
              <small>Etika Tamu</small>
              <p>${escapeHtml(note.etiquette)}</p>
            </div>
            ${note.currency || note.heritage ? `
              <div class="qt-note-facts">
                ${note.currency ? `<div><small>Mata Uang</small><strong>${escapeHtml(note.currency)}</strong></div>` : ''}
                ${note.heritage ? `<div><small>Sorotan Budaya</small><strong>${escapeHtml(note.heritage)}</strong></div>` : ''}
              </div>
            ` : ''}
            <div class="qt-note-row">
              <small>Ringkasan Wilayah (${escapeHtml(note.region)})</small>
              <p>${escapeHtml(note.summary)}</p>
            </div>
          </div>
        </div>
      </div>
    ` : '';

    return `
      <div class="qt-play-shell">
        <div class="qt-play-topbar">
          <button type="button" class="qt-back-btn" data-qt-back-trail>
            ${SVG_BACK}
            <span>Kembali ke Jalur ${escapeHtml(country.name)}</span>
          </button>
          <div class="qt-play-progress" aria-label="Progres soal saat ini">
            <span class="qt-play-progress-label">${escapeHtml(prog.label)}</span>
            <div class="qt-progress-track" aria-hidden="true"><i class="qt-progress-fill" style="width:${prog.pct}%"></i></div>
          </div>
          <div class="qt-play-right-tools">
            ${play.combo >= 2 ? `<span class="qt-combo-pill" aria-live="polite">Kombo ×${play.combo}</span>` : ''}
            ${canShowNote ? `
              <button type="button" class="qt-note-btn ${play.noteOpen ? 'is-open' : ''}" data-qt-toggle-note aria-expanded="${play.noteOpen ? 'true' : 'false'}">
                ${SVG_BOOK}
                <span>Catatan Nara</span>
              </button>
            ` : ''}
            <span class="qt-play-step-pill">Pos ${stop.num} / ${String(TOTAL_STOPS).padStart(2, '0')}</span>
          </div>
        </div>
        ${bodyHtml}
        ${noteSheetHtml}
      </div>
    `;
  }

  // ---- Country Picker Modal (48 Countries with Star Progress) ----
  function renderPicker(pool, store) {
    if (!state.pickerOpen) return '';
    const q = state.pickerQuery.trim().toLowerCase();
    const filtered = pool.filter(c => {
      if (state.pickerRegion !== 'Semua' && c.region !== state.pickerRegion) return false;
      if (!q) return true;
      const fact = ASIA_FACTS[c.id];
      return c.name.toLowerCase().includes(q)
        || (fact?.capital || '').toLowerCase().includes(q)
        || c.region.toLowerCase().includes(q);
    });

    return `
      <div class="qt-picker-backdrop" data-qt-close-picker>
        <div class="qt-picker" role="dialog" aria-modal="true" aria-label="Pilih jalur negara Quest">
          <div class="qt-picker-head">
            <div>
              <p class="qt-picker-eyebrow">48 negara Asia · Pohon rute ${TOTAL_STOPS} pos per negara</p>
              <h2>Pilih negara tujuanmu</h2>
            </div>
            <button type="button" class="qt-icon-btn" data-qt-close-picker aria-label="Tutup pemilih negara">${SVG_CLOSE}</button>
          </div>
          <div class="qt-picker-controls">
            <label class="qt-search">
              ${SVG_SEARCH}
              <input type="search" value="${escapeHtml(state.pickerQuery)}" placeholder="Cari negara atau ibu kota..." data-qt-search autocomplete="off" />
            </label>
            <div class="qt-region-pills">
              ${REGION_FILTERS.map(reg => `
                <button type="button" class="qt-region-pill ${state.pickerRegion === reg ? 'is-active' : ''}" data-qt-region="${escapeHtml(reg)}">${escapeHtml(reg === 'Semua' ? 'Semua' : reg.replace('Asia ', ''))}</button>
              `).join('')}
            </div>
          </div>
          <div class="qt-country-grid">
            ${filtered.length
              ? filtered.map(c => {
                  const fact = ASIA_FACTS[c.id];
                  const starsCount = getCountryStars(store, c.id).length;
                  const isCurrent = c.id === state.countryId;
                  return `
                    <button type="button" class="qt-country-item ${isCurrent ? 'is-active' : ''}" data-qt-pick-country="${c.id}">
                      <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="" loading="lazy" width="42" height="42" />
                      <span class="qt-country-meta">
                        <strong>${escapeHtml(c.name)}</strong>
                        <small>${escapeHtml(fact?.capital || c.region)}</small>
                      </span>
                      <span class="qt-country-stars ${starsCount === TOTAL_STOPS ? 'is-full' : ''}">
                        ${SVG_STAR}
                        <span>${starsCount}/${TOTAL_STOPS}</span>
                      </span>
                    </button>
                  `;
                }).join('')
              : `<p class="qt-picker-empty">Tidak ada negara yang cocok dengan "${escapeHtml(state.pickerQuery)}".</p>`
            }
          </div>
        </div>
      </div>
    `;
  }

  function spawnXpFloat(xpAmount, label = '') {
    if (!xpAmount || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = document.createElement('div');
    el.className = 'qt-xp-float';
    el.setAttribute('aria-hidden', 'true');
    el.textContent = label ? `+${xpAmount} XP · ${label}` : `+${xpAmount} XP`;
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 1450);
  }

  function spawnMapRipple(canvas, x, y, kind = 'good') {
    const parent = canvas?.parentElement;
    if (!parent || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ripple = document.createElement('span');
    ripple.className = `qt-map-ripple is-${kind}`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.setAttribute('aria-hidden', 'true');
    parent.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 680);
  }

  function mountPlayMap(country, pool) {
    const canvas = root.querySelector('#qt-play-map-canvas');
    if (!canvas) return;
    const byId = new Map(pool.map(c => [c.id, c]));
    let cancelled = false;
    let instance = null;
    let lastClickPos = null;

    canvas.addEventListener('pointerup', event => {
      const rect = canvas.getBoundingClientRect();
      lastClickPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    });

    function updateMapUi(prevKm = 0) {
      const play = state.activePlay;
      if (!play || play.kind !== 'map') return;
      const fact = ASIA_FACTS[country.id];
      const hudEl = root.querySelector('[data-qt-map-feedback]');
      const copyEl = root.querySelector('[data-qt-map-copy]');
      const needleEl = root.querySelector('[data-qt-map-needle]');
      const odoEl = root.querySelector('[data-qt-map-odo]');
      if (hudEl) {
        hudEl.className = `qt-radar-hud ${play.solved ? 'is-good' : play.lastWrong ? 'is-warn' : ''}`;
      }
      if (copyEl) {
        if (play.solved) {
          copyEl.innerHTML = `<strong>Mendarat di ${escapeHtml(country.name)}!</strong> Ibu kota ${escapeHtml(fact.capital)}, kawasan ${escapeHtml(country.region)}.`;
        } else if (play.lastWrong) {
          copyEl.innerHTML = `<strong>${escapeHtml(play.lastWrong.name)}</strong> belum tepat. Arahkan ke <strong>${escapeHtml(play.lastWrong.bearing.label)}</strong>.`;
        }
      }
      if (needleEl) {
        if (play.solved) {
          needleEl.innerHTML = SVG_CHECK;
          needleEl.style.transform = 'rotate(0deg)';
        } else if (play.lastWrong) {
          needleEl.innerHTML = SVG_COMPASS;
          needleEl.style.transform = `rotate(${play.lastWrong.bearing.angle}deg)`;
        }
      }
      if (odoEl) {
        if (play.solved) animateOdometer(odoEl, prevKm, 0, 520);
        else if (play.lastWrong) animateOdometer(odoEl, prevKm, play.lastWrong.km, 460);
      }
      const revealBtn = root.querySelector('[data-qt-map-reveal]');
      if (revealBtn) revealBtn.hidden = !(play.attempts >= 2 && !play.solved);
      const footerEl = root.querySelector('[data-qt-map-footer]');
      if (footerEl) footerEl.hidden = !play.solved;
    }

    mountAtlas2D(canvas, {
      getCountryMeta(id) {
        const c = byId.get(id);
        return c ? { name: c.name, region: c.region } : null;
      },
      allowPanZoom: true,
      onSelect(pickedId) {
        const play = state.activePlay;
        if (!play || play.kind !== 'map' || play.solved) return;
        const prevKm = play.lastWrong?.km || 0;
        if (pickedId === country.id) {
          const prevGuessId = play.lastGuessId || null;
          play.solved = true;
          play.lastWrong = null;
          if (lastClickPos) spawnMapRipple(canvas, lastClickPos.x, lastClickPos.y, 'good');
          instance?.setActiveCountry?.(country.id);
          instance?.setQuestOverlay?.({
            guessId: prevGuessId,
            targetId: country.id,
            solved: true,
            distanceLabel: prevKm > 0 ? `${prevKm.toLocaleString('id-ID')} km → 0 km` : 'Tepat sasaran!',
          });
          instance?.focusCountry?.(country.id);
          sfx.correct();
          updateMapUi(prevKm);
          return;
        }
        const guessed = byId.get(pickedId);
        if (!guessed) return;
        play.attempts += 1;
        play.mistakes = (play.mistakes || 0) + 1;
        play.combo = 0;
        play.lastGuessId = pickedId;
        if (lastClickPos) spawnMapRipple(canvas, lastClickPos.x, lastClickPos.y, 'warn');
        const km = haversineKm(guessed.lon, guessed.lat, country.lon, country.lat);
        const bearing = compassBearing(guessed.lon, guessed.lat, country.lon, country.lat);
        play.lastWrong = { name: guessed.name, km, bearing };
        instance?.setActiveCountry?.(pickedId);
        instance?.setQuestOverlay?.({
          guessId: pickedId,
          targetId: country.id,
          solved: false,
        });
        sfx.wrong();
        updateMapUi(prevKm);
      },
    }).then(ctrl => {
      if (cancelled) {
        ctrl?.destroy?.();
        return;
      }
      instance = ctrl;
      if (state.activePlay?.solved) {
        instance.setActiveCountry?.(country.id);
        instance.setQuestOverlay?.({ guessId: state.activePlay.lastGuessId || null, targetId: country.id, solved: true });
        instance.focusCountry?.(country.id);
      }
    }).catch(() => {});

    root.querySelector('[data-qt-map-zoom]')?.addEventListener('click', () => {
      sfx.tick();
      instance?.focusCountry?.(null);
      instance?.setRegion?.(country.region);
    });
    root.querySelector('[data-qt-map-in]')?.addEventListener('click', () => {
      sfx.tick();
      instance?.zoomIn?.();
    });
    root.querySelector('[data-qt-map-out]')?.addEventListener('click', () => {
      sfx.tick();
      instance?.zoomOut?.();
    });
    root.querySelector('[data-qt-map-reset]')?.addEventListener('click', () => {
      sfx.tick();
      instance?.focusCountry?.(null);
      instance?.resetView?.();
    });
    root.querySelector('[data-qt-map-reveal]')?.addEventListener('click', () => {
      if (!state.activePlay || state.activePlay.kind !== 'map') return;
      const prevKm = state.activePlay.lastWrong?.km || 0;
      state.activePlay.mistakes = (state.activePlay.mistakes || 0) + 1;
      state.activePlay.solved = true;
      state.activePlay.lastWrong = null;
      instance?.setActiveCountry?.(country.id);
      instance?.setQuestOverlay?.({
        guessId: state.activePlay.lastGuessId || null,
        targetId: country.id,
        solved: true,
        distanceLabel: prevKm > 0 ? `${prevKm.toLocaleString('id-ID')} km` : country.name,
      });
      instance?.focusCountry?.(country.id);
      sfx.correct();
      updateMapUi(prevKm);
    });

    activeMapCleanup = () => {
      cancelled = true;
      instance?.destroy?.();
      instance = null;
    };
  }

  function runRoulette(pool) {
    if (state.rouletteRunning || pool.length < 2) return;
    state.rouletteRunning = true;
    state.celebrationModal = null;
    const store = readQuestStore(currentUserId());
    const unfinished = pool.filter(c => getCountryStars(store, c.id).length < TOTAL_STOPS && c.id !== state.countryId);
    const candidates = unfinished.length ? unfinished : pool.filter(c => c.id !== state.countryId);
    const target = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      state.rouletteRunning = false;
      selectCountry(target.id, pool);
      return;
    }

    document.querySelectorAll('.qt-roulette-overlay').forEach(el => el.remove());
    const overlay = document.createElement('div');
    overlay.className = 'qt-roulette-overlay';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.innerHTML = `
      <div class="qt-roulette-card">
        <div class="qt-roulette-compass" aria-hidden="true">
          <svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="24" cy="24" r="20" stroke-dasharray="3 4" />
            <circle cx="24" cy="24" r="14" opacity=".4" />
            <polygon points="24,6 28,24 24,20 20,24" fill="currentColor" stroke="none" />
            <polygon points="24,42 20,24 24,28 28,24" fill="currentColor" opacity=".35" stroke="none" />
          </svg>
        </div>
        <span class="qt-roulette-kicker">Kompas Acak Asia</span>
        <div class="qt-roulette-media">
          <img src="${escapeHtml(getCountryPhoto(target.id))}" alt="" width="360" height="180">
          <span class="qt-roulette-iso">${escapeHtml(target.id)}</span>
        </div>
        <strong class="qt-roulette-name">Memutar tujuan...</strong>
        <span class="qt-roulette-region">48 negara Asia</span>
        <div class="qt-roulette-burst" aria-hidden="true">
          ${Array.from({ length: 12 }, (_, i) => `<i style="--bi:${i}"></i>`).join('')}
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    const imgEl = overlay.querySelector('img');
    const isoEl = overlay.querySelector('.qt-roulette-iso');
    const nameEl = overlay.querySelector('.qt-roulette-name');
    const regEl = overlay.querySelector('.qt-roulette-region');
    const cardEl = overlay.querySelector('.qt-roulette-card');
    const compassEl = overlay.querySelector('.qt-roulette-compass svg');

    let step = 0;
    const total = 10;
    const tickStep = () => {
      step += 1;
      const isFinal = step >= total;
      const sample = isFinal ? target : candidates[Math.floor(Math.random() * candidates.length)];
      if (isFinal) sfx.chimeSoft();
      else sfx.dialTick(step / total);
      if (compassEl) {
        compassEl.style.transform = `rotate(${step * 78 + (isFinal ? 0 : 18)}deg)`;
      }
      if (sample) {
        if (imgEl) imgEl.src = getCountryPhoto(sample.id);
        if (isoEl) isoEl.textContent = sample.id;
        if (nameEl) {
          nameEl.textContent = sample.name;
          nameEl.classList.remove('is-tick');
          void nameEl.offsetWidth;
          nameEl.classList.add('is-tick');
        }
        if (regEl) regEl.textContent = `${sample.region} · ${ASIA_FACTS[sample.id]?.capital || ''}`;
      }
      if (!isFinal) {
        window.setTimeout(tickStep, 55 + step * 20);
      } else {
        cardEl?.classList.add('is-locked');
        window.setTimeout(() => {
          overlay.remove();
          state.rouletteRunning = false;
          state.arrivedCountries.delete(target.id);
          selectCountry(target.id, pool);
        }, 620);
      }
    };
    tickStep();
  }

  let arrivalKeyHandler = null;
  function cleanupArrivalKey() {
    if (arrivalKeyHandler) {
      window.removeEventListener('keydown', arrivalKeyHandler);
      arrivalKeyHandler = null;
    }
  }

  function startDailyChallenge(pool) {
    const store = readQuestStore(currentUserId());
    const session = buildDailySession(pool, store.today, ASIA_FACTS, getCountryPhoto);
    if (!session) return;
    cleanupActiveMap();
    cleanupArrivalKey();
    state.activePlay = null;
    state.celebrationModal = null;
    state.pickerOpen = false;
    state.activeDaily = session;
    state.screen = 'daily';
    sfx.tick();
    render();
    window.scrollTo?.({ top: 0, behavior: 'auto' });
  }

  function completeDailyChallenge(daily) {
    const uid = currentUserId();
    const store = readQuestStore(uid);
    const alreadyDoneToday = Boolean(store.dailyChallenge?.completed && store.dailyChallenge?.dateKey === store.today);
    const nextStreak = computeNextDailyStreak(store.dailyChallenge, store.today);
    const awarded = alreadyDoneToday ? 0 : DAILY_CHALLENGE_XP;
    daily.completed = true;
    daily.roundIdx = 3;
    daily.xpAwarded = awarded;

    store.dailyChallenge = {
      dateKey: store.today,
      completed: true,
      score: Math.max(daily.score, alreadyDoneToday ? (store.dailyChallenge.score || 0) : 0),
      streak: nextStreak,
      lastCompletedDate: store.today,
    };
    if (awarded > 0) {
      store.totalXp += awarded;
      store.totalRuns += 1;
    }
    writeQuestStore(uid, store);
    if (awarded > 0 && typeof onXpEarned === 'function') {
      onXpEarned({
        countryId: daily.rounds[0]?.country?.id || 'JPN',
        missionId: `daily-${store.today}`,
        title: `Tantangan Harian (${daily.score}/3)`,
        conquered: store.conquered,
      });
    }
    sfx.stamp();
    render();
    if (awarded > 0) spawnXpFloat(awarded, 'Tantangan Harian');
  }

  function mountDailyMap(daily, pool) {
    const r = daily?.rounds?.[daily.roundIdx];
    if (!r || r.kind !== 'daily-map') return;
    const canvas = root.querySelector('#qt-daily-map-canvas');
    if (!canvas) return;
    const byId = new Map(pool.map(c => [c.id, c]));
    let cancelled = false;
    let instance = null;
    let lastClickPos = null;

    canvas.addEventListener('pointerup', event => {
      const rect = canvas.getBoundingClientRect();
      lastClickPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    });

    const updateDailyMapUi = (prevKm = 0) => {
      const hud = root.querySelector('[data-qt-daily-radar]');
      const fb = root.querySelector('[data-qt-daily-map-fb]');
      const needle = root.querySelector('[data-qt-daily-needle]');
      const odo = root.querySelector('[data-qt-daily-odo]');
      const revealBtn = root.querySelector('[data-qt-daily-map-reveal]');
      const foot = root.querySelector('[data-qt-daily-map-foot]');
      if (hud) hud.className = `qt-radar-hud ${r.solved ? 'is-good' : r.lastWrong ? 'is-warn' : ''}`;
      if (fb) {
        if (r.solved) {
          fb.innerHTML = `<strong>Mendarat di ${escapeHtml(r.country.name)}!</strong> ${escapeHtml(r.clues[0])} · ${escapeHtml(r.clues[1])}.`;
        } else if (r.lastWrong) {
          fb.innerHTML = `<strong>${escapeHtml(r.lastWrong.name)}</strong> belum tepat — arahkan ke <strong>${escapeHtml(r.lastWrong.bearing.label)}</strong>.`;
        }
      }
      if (needle) {
        if (r.solved) {
          needle.innerHTML = SVG_CHECK;
          needle.style.transform = 'rotate(0deg)';
        } else if (r.lastWrong) {
          needle.innerHTML = SVG_COMPASS;
          needle.style.transform = `rotate(${r.lastWrong.bearing.angle}deg)`;
        }
      }
      if (odo) {
        if (r.solved) animateOdometer(odo, prevKm, 0, 500);
        else if (r.lastWrong) animateOdometer(odo, prevKm, r.lastWrong.km, 460);
      }
      if (revealBtn) revealBtn.hidden = !(r.attempts >= 2 && !r.solved);
      if (foot) foot.hidden = !r.solved;
    };

    mountAtlas2D(canvas, {
      getCountryMeta(id) {
        const c = byId.get(id);
        return c ? { name: c.name, region: c.region } : null;
      },
      allowPanZoom: true,
      onSelect(pickedId) {
        if (r.solved) return;
        const prevKm = r.lastWrong?.km || 0;
        if (pickedId === r.country.id) {
          r.solved = true;
          r.lastWrong = null;
          if (r.firstTry) daily.score += 1;
          if (lastClickPos) spawnMapRipple(canvas, lastClickPos.x, lastClickPos.y, 'good');
          instance?.setActiveCountry?.(r.country.id);
          instance?.setQuestOverlay?.({
            guessId: r.lastGuessId || null,
            targetId: r.country.id,
            solved: true,
            distanceLabel: prevKm > 0 ? `${prevKm.toLocaleString('id-ID')} km → 0 km` : 'Tepat!',
          });
          instance?.focusCountry?.(r.country.id);
          sfx.correct();
          updateDailyMapUi(prevKm);
          return;
        }
        const guessed = byId.get(pickedId);
        if (!guessed) return;
        r.attempts += 1;
        r.firstTry = false;
        r.lastGuessId = pickedId;
        if (lastClickPos) spawnMapRipple(canvas, lastClickPos.x, lastClickPos.y, 'warn');
        const km = haversineKm(guessed.lon, guessed.lat, r.country.lon, r.country.lat);
        const bearing = compassBearing(guessed.lon, guessed.lat, r.country.lon, r.country.lat);
        r.lastWrong = { name: guessed.name, km, bearing };
        instance?.setActiveCountry?.(pickedId);
        instance?.setQuestOverlay?.({ guessId: pickedId, targetId: r.country.id, solved: false });
        sfx.wrong();
        updateDailyMapUi(prevKm);
      },
    }).then(ctrl => {
      if (cancelled) {
        ctrl?.destroy?.();
        return;
      }
      instance = ctrl;
      if (r.solved) {
        instance.setActiveCountry?.(r.country.id);
        instance.setQuestOverlay?.({ guessId: r.lastGuessId || null, targetId: r.country.id, solved: true });
        instance.focusCountry?.(r.country.id);
      }
    }).catch(() => {});

    root.querySelector('[data-qt-daily-map-region]')?.addEventListener('click', () => {
      sfx.tick();
      instance?.focusCountry?.(null);
      instance?.setRegion?.(r.country.region);
    });
    root.querySelector('[data-qt-daily-map-reveal]')?.addEventListener('click', () => {
      if (r.solved) return;
      const prevKm = r.lastWrong?.km || 0;
      r.firstTry = false;
      r.solved = true;
      r.lastWrong = null;
      instance?.setActiveCountry?.(r.country.id);
      instance?.setQuestOverlay?.({
        guessId: r.lastGuessId || null,
        targetId: r.country.id,
        solved: true,
        distanceLabel: prevKm > 0 ? `${prevKm.toLocaleString('id-ID')} km` : r.country.name,
      });
      instance?.focusCountry?.(r.country.id);
      sfx.correct();
      updateDailyMapUi(prevKm);
    });
    root.querySelectorAll('[data-qt-daily-zoom]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        const act = btn.dataset.qtDailyZoom;
        if (act === 'in') instance?.zoomIn?.();
        else if (act === 'out') instance?.zoomOut?.();
        else {
          instance?.focusCountry?.(null);
          instance?.resetView?.();
        }
      });
    });

    activeMapCleanup = () => {
      cancelled = true;
      instance?.destroy?.();
      instance = null;
    };
  }

  function render() {
    cleanupActiveMap();
    cleanupArrivalKey();
    const pool = getPool();

    if (!pool.length) {
      if (catalogError) {
        root.innerHTML = `
          <div class="qt-shell qt-shell--state">
            <div class="qt-state-box">
              <h2>Katalog belum termuat</h2>
              <p>${escapeHtml(catalogError)}</p>
              <button type="button" class="qt-btn-primary" data-qt-retry>Muat Ulang</button>
            </div>
          </div>
        `;
        root.querySelector('[data-qt-retry]')?.addEventListener('click', () => {
          catalogError = '';
          ensureFallbackCatalog();
        });
        return;
      }
      root.innerHTML = `
        <div class="qt-shell qt-shell--state">
          <div class="qt-state-box">
            <div class="qt-spinner" aria-hidden="true"></div>
            <p>Menyiapkan jalur ekspedisi 48 negara Asia...</p>
          </div>
        </div>
      `;
      ensureFallbackCatalog();
      return;
    }

    if (!state.syncedInitial) {
      state.syncedInitial = true;
      const sel = typeof getSelectedCountryId === 'function' ? getSelectedCountryId() : null;
      if (sel && pool.some(c => c.id === sel)) state.countryId = sel;
      const storeInit = readQuestStore(currentUserId());
      state.selectedStopIdx = getNextStopIdx(getCountryStars(storeInit, state.countryId));
    }

    const country = getActiveCountry(pool);
    if (state.screen === 'trail' || state.screen === 'arrival') ensureCountryCardData(country.id);
    const store = readQuestStore(currentUserId());
    const todayDone = Math.min(DAILY_QUEST_GOAL, Math.max(store.todayStops.length, store.todayCompleted.length * TOTAL_STOPS));
    const starsCount = getCountryStars(store, country.id).length;
    const isDaily = state.screen === 'daily' && Boolean(state.activeDaily);
    const isArrival = state.screen === 'arrival' && !state.activePlay;
    const isLobby = state.screen === 'lobby' && !state.activePlay && !isDaily;
    const isLocked = Boolean(state.activePlay || (!isLobby && !isArrival && !isDaily));
    const mainModeClass = (state.activePlay || isDaily)
      ? 'qt-main--play'
      : isLobby
        ? 'qt-main--lobby'
        : isArrival
          ? 'qt-main--play'
          : 'qt-main--trail';

    const showTrailBar = !isLobby && !isArrival && !isDaily && !state.activePlay;
    const dailySvgs = {
      back: SVG_BACK,
      arrowR: SVG_ARROW_R,
      check: SVG_CHECK,
      close: SVG_CLOSE,
      play: SVG_PLAY,
      compass: SVG_COMPASS,
      plus: SVG_PLUS,
      minus: SVG_MINUS,
      reset: SVG_RESET,
    };

    root.innerHTML = `
      <div class="qt-shell ${isLocked ? 'qt-shell--locked' : ''}">
        ${!showTrailBar ? '' : `
          <header class="qt-bar">
            <div class="qt-bar-left">
              <button type="button" class="qt-back-lobby-btn" data-qt-go-lobby>
                ${SVG_BACK}
                <span>Balai Ekspedisi</span>
              </button>
              <button type="button" class="qt-country-trigger" data-qt-open-picker aria-haspopup="dialog" aria-expanded="${state.pickerOpen ? 'true' : 'false'}">
                <span class="qt-country-trigger-name">${escapeHtml(country.name)}</span>
                <span class="qt-trigger-stars">${SVG_STAR} ${starsCount}/${TOTAL_STOPS}</span>
                ${SVG_CHEVRON}
              </button>
            </div>
            <div class="qt-bar-right">
              <span class="qt-stamp-pill ${todayDone >= DAILY_QUEST_GOAL ? 'is-complete' : ''}" title="Target harian 3 pos ekspedisi">
                Harian <strong>${todayDone}/${DAILY_QUEST_GOAL}</strong>
              </span>
            </div>
          </header>
        `}

        <div class="qt-main ${mainModeClass}">
          ${isDaily
            ? renderDailyView(state.activeDaily, {
                escapeHtml,
                svgs: dailySvgs,
                streak: store.dailyChallenge?.streak || 0,
                alreadyClaimedToday: Boolean(store.dailyChallenge?.completed && store.dailyChallenge?.dateKey === store.today),
              })
            : state.activePlay
              ? renderPlayView(country)
              : isLobby
                ? renderLobbyView(pool, store, todayDone)
                : isArrival
                  ? renderArrivalView(country, store)
                  : renderTrailView(country, store, pool)
          }
        </div>

        ${renderPicker(pool, store)}
        ${renderCelebrationModal()}
      </div>
    `;

    state.animKind = 'none';
    bindEvents(country, pool);
    if (state.justCelebrated?.xp > 0 && !state.activePlay && !state.celebrationModal && !isDaily) {
      const bonusNote = state.justCelebrated.flawless ? 'Sempurna!' : '';
      spawnXpFloat(state.justCelebrated.xp, bonusNote);
    }
    if (isDaily && state.activeDaily?.rounds?.[state.activeDaily.roundIdx]?.kind === 'daily-map') {
      mountDailyMap(state.activeDaily, pool);
    } else if (state.activePlay?.kind === 'map') {
      mountPlayMap(country, pool);
    } else if (showTrailBar) {
      mountTrailRoute2D(country, store);
    }
  }

  function mountTrailRoute2D(country, store) {
    cleanupDiorama();
    const host = root.querySelector('[data-qt-route-host]');
    if (!host) return;
    const doneStars = getCountryStars(store, country.id);
    const fact = ASIA_FACTS[country.id];
    const neighborNames = {};
    for (const item of getPool()) neighborNames[item.id] = item.name;
    activeDiorama = attachZoomPanoramaController(host, {
      countryId: country.id,
      countryName: country.name,
      region: country.region,
      capitalName: fact?.capital || '',
      capitalLon: country.lon,
      capitalLat: country.lat,
      neighborNames,
      doneStars,
      selectedStopIdx: state.selectedStopIdx,
    });
  }

  function bindEvents(country, pool) {
    const fact = ASIA_FACTS[country.id];
    const markRight = play => {
      if (!play) return;
      play.combo = (play.combo || 0) + 1;
      play.bestCombo = Math.max(play.bestCombo || 0, play.combo);
    };
    const markWrong = play => {
      if (!play) return;
      play.mistakes = (play.mistakes || 0) + 1;
      play.combo = 0;
    };

    root.querySelectorAll('[data-qt-view-atlas]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        const targetId = btn.dataset.qtViewAtlas || country.id;
        state.celebrationModal = null;
        cleanupActiveMap();
        state.activePlay = null;
        if (typeof onOpenCountryInAtlas === 'function') onOpenCountryInAtlas(targetId);
      });
    });

    root.querySelector('[data-qt-toggle-note]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.stopIdx >= BOSS_STOP_IDX) return;
      play.noteOpen = !play.noteOpen;
      sfx.tick();
      render();
    });

    root.querySelectorAll('[data-qt-close-note]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target !== el && !el.classList.contains('qt-icon-btn')) return;
        if (state.activePlay) {
          state.activePlay.noteOpen = false;
          sfx.tick();
          render();
        }
      });
    });

    root.querySelector('[data-qt-note-audio]')?.addEventListener('click', () => {
      const note = state.activePlay?.pocketNote;
      if (!note) return;
      if (hasSystemVoice(note.lang)) {
        playSpeechWithRate(note.script, note.lang || 'en-US', 1, speak);
      } else {
        sfx.chimeSoft();
      }
    });

    root.querySelectorAll('[data-qt-go-lobby]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        cleanupActiveMap();
        state.activePlay = null;
        state.justCelebrated = null;
        state.celebrationModal = null;
        state.lockedNotice = '';
        state.screen = 'lobby';
        render();
        window.scrollTo?.({ top: 0, behavior: 'auto' });
      });
    });

    root.querySelector('[data-qt-close-celebration]')?.addEventListener('click', e => {
      if (e.target !== e.currentTarget) return;
      state.celebrationModal = null;
      render();
    });

    root.querySelectorAll('[data-qt-lobby-region]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        state.lobbyRegion = btn.dataset.qtLobbyRegion || 'Semua';
        render();
      });
    });

    const lobbySearch = root.querySelector('[data-qt-lobby-search]');
    if (lobbySearch) {
      lobbySearch.addEventListener('input', e => {
        state.lobbyQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = root.querySelector('[data-qt-lobby-search]');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch {}
        }
      });
    }

    root.querySelector('[data-qt-start-daily]')?.addEventListener('click', () => {
      startDailyChallenge(pool);
    });

    root.querySelector('[data-qt-enter-trail]')?.addEventListener('click', () => {
      sfx.tick();
      state.screen = 'trail';
      render();
    });

    root.querySelector('[data-qt-arrival-speak]')?.addEventListener('click', () => {
      if (!fact) return;
      if (hasSystemVoice(fact.lang)) {
        playSpeechWithRate(fact.script, fact.lang || 'en-US', 1, speak);
      } else {
        sfx.chimeSoft();
      }
    });

    if (state.screen === 'arrival' && !state.activePlay) {
      arrivalKeyHandler = event => {
        const tag = event.target?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (event.key === 'Escape') {
          event.preventDefault();
          sfx.tick();
          state.screen = 'lobby';
          render();
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          sfx.tick();
          state.screen = 'trail';
          render();
        }
      };
      window.addEventListener('keydown', arrivalKeyHandler);
    }

    // Daily Expedition 3-round bindings
    root.querySelectorAll('[data-qt-daily-exit]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        cleanupActiveMap();
        state.activeDaily = null;
        state.screen = 'lobby';
        render();
        window.scrollTo?.({ top: 0, behavior: 'auto' });
      });
    });

    root.querySelectorAll('[data-qt-daily-play]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = state.activeDaily;
        const r = d?.rounds?.[d.roundIdx];
        if (!r || r.kind !== 'daily-audio') return;
        const rate = btn.dataset.qtDailyPlay === 'slow' ? 0.75 : 1;
        r.speaking = true;
        root.querySelector('.qt-audio-hero')?.classList.add('is-speaking');
        if (hasSystemVoice(r.lang)) {
          playSpeechWithRate(r.script, r.lang, rate, speak);
        } else {
          sfx.chimeSoft();
        }
        clearTimeout(speakTimer);
        speakTimer = window.setTimeout(() => {
          r.speaking = false;
          root.querySelector('.qt-audio-hero')?.classList.remove('is-speaking');
        }, rate < 1 ? 1850 : 1250);
      });
    });

    root.querySelectorAll('[data-qt-daily-audio-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = state.activeDaily;
        const r = d?.rounds?.[d.roundIdx];
        if (!r || r.kind !== 'daily-audio' || r.solved) return;
        const pickedId = btn.dataset.qtDailyAudioOpt;
        const opt = r.options.find(o => o.id === pickedId);
        if (!opt) return;
        r.pickedId = pickedId;
        if (opt.correct) {
          r.solved = true;
          if (r.firstTry) d.score += 1;
          r.feedback = `Tepat! "${r.reading}" adalah sapaan bahasa ${r.language} (${r.country.name}) yang berarti "${r.meaning}".`;
          sfx.correct();
        } else {
          r.firstTry = false;
          r.feedback = 'Belum tepat — putar ulang audionya lalu pilih negara yang cocok.';
          sfx.wrong();
        }
        render();
      });
    });

    const handleDailyJudge = choice => {
      const d = state.activeDaily;
      const r = d?.rounds?.[d.roundIdx];
      if (!r || r.kind !== 'daily-etiquette' || r.solved) return;
      const guessedDo = choice === 'do';
      const correct = guessedDo === r.shouldDo;
      r.verdict = correct ? 'right' : 'wrong';
      if (correct) {
        r.solved = true;
        if (r.firstTry) d.score += 1;
        r.feedback = r.explain;
        sfx.correct();
      } else {
        r.firstTry = false;
        r.feedback = 'Belum tepat — perhatikan lagi apakah sikap tersebut santun atau pantang.';
        sfx.wrong();
      }
      render();
    };

    root.querySelectorAll('[data-qt-daily-judge]').forEach(btn => {
      btn.addEventListener('click', () => handleDailyJudge(btn.dataset.qtDailyJudge));
    });
    const dailySwipeEl = root.querySelector('[data-qt-daily-swipe]');
    if (dailySwipeEl && state.activeDaily) {
      const curDailyRound = state.activeDaily.rounds?.[state.activeDaily.roundIdx];
      bindSwipeCard(dailySwipeEl, {
        disabled: Boolean(curDailyRound?.solved),
        onChoose: handleDailyJudge,
      });
    }

    root.querySelector('[data-qt-daily-next]')?.addEventListener('click', () => {
      const d = state.activeDaily;
      if (!d) return;
      if (d.roundIdx + 1 < d.rounds.length) {
        d.roundIdx += 1;
        sfx.tick();
        render();
      } else {
        completeDailyChallenge(d);
      }
    });

    root.querySelectorAll('[data-qt-enter-country]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        selectCountry(btn.dataset.qtEnterCountry, pool);
      });
    });

    root.querySelectorAll('[data-qt-open-picker]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        state.pickerOpen = true;
        render();
        root.querySelector('[data-qt-search]')?.focus();
      });
    });

    root.querySelectorAll('[data-qt-close-picker]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target !== el && !el.classList.contains('qt-icon-btn')) return;
        state.pickerOpen = false;
        render();
      });
    });

    root.querySelectorAll('[data-qt-roulette]').forEach(btn => {
      btn.addEventListener('click', () => runRoulette(pool));
    });

    root.querySelector('[data-qt-guide]')?.addEventListener('click', () => {
      sfx.tick();
      if (typeof onStartTour === 'function') onStartTour();
    });

    root.querySelectorAll('[data-qt-basics]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (typeof onOpenBasics === 'function') onOpenBasics(btn.dataset.qtBasics || country.id);
      });
    });

    root.querySelectorAll('[data-qt-region]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.pickerRegion = btn.dataset.qtRegion || 'Semua';
        render();
      });
    });

    const searchInput = root.querySelector('[data-qt-search]');
    if (searchInput) {
      searchInput.addEventListener('input', e => {
        state.pickerQuery = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = root.querySelector('[data-qt-search]');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch {}
        }
      });
    }

    root.querySelectorAll('[data-qt-pick-country]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        state.pickerOpen = false;
        selectCountry(btn.dataset.qtPickCountry, pool);
      });
    });

    // Dossier material tabs & inline audio buttons
    const bindDossierAudio = scope => {
      scope.querySelectorAll('[data-qt-dossier-speak]').forEach(btn => {
        btn.addEventListener('click', () => {
          const text = btn.dataset.qtDossierSpeak;
          const lang = btn.dataset.qtDossierLang || 'en-US';
          if (hasSystemVoice(lang)) {
            playSpeechWithRate(text, lang, 1, speak);
          } else {
            sfx.chimeSoft();
          }
        });
      });
    };
    bindDossierAudio(root);

    root.querySelectorAll('[data-qt-dossier-tab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        sfx.tick();
        state.dossierTab = tabBtn.dataset.qtDossierTab || 'geo';
        render();
      });
    });

    root.querySelectorAll('[data-qt-open-materials]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        state.materialDrawerOpen = true;
        render();
      });
    });

    root.querySelectorAll('[data-qt-close-materials]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        state.materialDrawerOpen = false;
        render();
      });
    });

    // Horizontal pan arrow buttons (< / >)
    root.querySelectorAll('[data-qt-pan-dir]').forEach(btn => {
      btn.addEventListener('click', () => {
        const dir = Number(btn.dataset.qtPanDir) || 1;
        activeDiorama?.panBy?.(dir * 420);
      });
    });

    // Landscape Horizontal Tree nodes — enforce sequential cloud unlock & glide camera + camper!
    root.querySelectorAll('[data-qt-node]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.qtNode);
        const store = readQuestStore(currentUserId());
        const doneStars = getCountryStars(store, country.id);
        const bossOpen = isBossUnlocked(doneStars);
        const maxUnlocked = getMaxUnlockedStopIdx(doneStars);
        if (idx > maxUnlocked || (idx === BOSS_STOP_IDX && !bossOpen)) {
          openStop(idx, country, pool);
          return;
        }
        state.lockedNotice = '';
        if (state.selectedStopIdx === idx) {
          openStop(idx, country, pool);
          return;
        }
        sfx.tick();
        state.selectedStopIdx = idx;
        state.justCelebrated = null;

        root.querySelectorAll('[data-qt-node]').forEach(nodeEl => {
          nodeEl.classList.toggle('is-selected', Number(nodeEl.dataset.qtNode) === idx);
        });
        root.querySelectorAll('[data-qt-edge-from]').forEach(edgeEl => {
          const from = Number(edgeEl.dataset.qtEdgeFrom);
          const to = Number(edgeEl.dataset.qtEdgeTo);
          edgeEl.classList.toggle('is-active', idx === from || idx === to);
        });
        if (activeDiorama?.update) {
          activeDiorama.update({ doneStars, selectedStopIdx: idx });
        }
        const pcImg = root.querySelector('[data-qt-postcard-img]');
        const pcTag = root.querySelector('[data-qt-postcard-tag]');
        const pcTitle = root.querySelector('[data-qt-postcard-title]');
        const pcSub = root.querySelector('[data-qt-postcard-sub]');
        const stopsForCard = buildCountryStops(country);
        const selStop = stopsForCard[idx] || stopsForCard[0];
        const selBrief = buildStopStudyBrief(selStop.idx, country, doneStars, pool);
        if (pcImg) { pcImg.src = selStop.photo; pcImg.alt = selStop.title; }
        if (pcTag) pcTag.textContent = `Pos ${selStop.num} · ${country.id}`;
        if (pcTitle) pcTitle.textContent = selStop.title;
        if (pcSub) pcSub.textContent = selBrief.studyTitle;
        const stops = buildCountryStops(country);
        const activeStop = stops[idx] || stops[0];
        const activeDone = doneStars.includes(activeStop.idx);
        const activeLocked = activeStop.idx === BOSS_STOP_IDX && !bossOpen;
        const studyBrief = buildStopStudyBrief(activeStop.idx, country, doneStars, pool);
        const naraMsgEl = root.querySelector('[data-qt-nara-msg]');
        if (naraMsgEl) {
          naraMsgEl.textContent = doneStars.length === TOTAL_STOPS
            ? `Kamu sudah jadi ${COUNTRY_RANKS[COUNTRY_RANKS.length - 1]} ${country.name}!`
            : `Pos ${activeStop.num} (${TRAIL_POINTS[idx]?.branch || 'Ekspedisi'}): baca bekal materinya di bawah lalu mulai bermain.`;
          const naraBar = naraMsgEl.closest('.qt-tree-nara-bar');
          if (naraBar) {
            naraBar.classList.remove('is-pop');
            void naraBar.offsetWidth;
            naraBar.classList.add('is-pop');
          }
        }
        const briefImg = root.querySelector('[data-qt-brief-img]');
        const briefBadge = root.querySelector('[data-qt-brief-badge]');
        const briefStep = root.querySelector('[data-qt-brief-step]');
        const briefTitle = root.querySelector('[data-qt-brief-title]');
        const briefDesc = root.querySelector('[data-qt-brief-desc]');
        const studyTitleEl = root.querySelector('[data-qt-study-title]');
        const studyContentEl = root.querySelector('[data-qt-study-content]');
        const dockBtn = root.querySelector('[data-qt-play-stop]');
        const compassRose = root.querySelector('.qt-trail-compass-rose');
        if (compassRose) {
          const roseAngles = [-90, -35, 0, 35, -20, 20, 90];
          compassRose.style.transform = `rotate(${roseAngles[idx] ?? 0}deg)`;
        }
        const briefCard = root.querySelector('.qt-trail-briefing');
        if (briefCard) {
          briefCard.classList.remove('is-swapping');
          void briefCard.offsetWidth;
          briefCard.classList.add('is-swapping');
        }
        if (briefImg) {
          briefImg.src = activeStop.photo;
          briefImg.alt = activeStop.title;
        }
        if (briefBadge) briefBadge.textContent = activeLocked ? 'Terkunci' : activeDone ? 'Bintang diraih' : `+${activeStop.xp} XP`;
        if (briefStep) briefStep.textContent = `Pos ${activeStop.num} dari ${String(TOTAL_STOPS).padStart(2, '0')} · ${TRAIL_POINTS[idx]?.branch || ''}`;
        if (briefTitle) briefTitle.textContent = activeStop.title;
        if (briefDesc) briefDesc.textContent = studyBrief.desc;
        if (studyTitleEl) studyTitleEl.textContent = studyBrief.studyTitle;
        if (studyContentEl) {
          studyContentEl.innerHTML = studyBrief.studyHtml;
          bindDossierAudio(studyContentEl);
        }
        if (dockBtn) {
          dockBtn.dataset.qtPlayStop = String(activeStop.idx);
          dockBtn.disabled = activeLocked;
          const span = dockBtn.querySelector('span');
          if (span) span.textContent = activeLocked ? `Selesaikan ${BOSS_STOP_IDX} Pos Dulu` : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`;
        }
      });
    });

    root.querySelector('[data-qt-play-stop]')?.addEventListener('click', e => {
      const idx = Number(e.currentTarget.dataset.qtPlayStop);
      openStop(idx, country, pool);
    });

    root.querySelector('[data-qt-back-trail]')?.addEventListener('click', () => {
      sfx.tick();
      cleanupActiveMap();
      state.activePlay = null;
      render();
    });

    root.querySelectorAll('[data-qt-claim-stop]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!state.activePlay) return;
        const mode = btn.dataset.qtClaimStop;
        completeStop(state.activePlay.stopIdx, country, { continueNext: mode === 'next', pool });
      });
    });

    // Pos 2: Audio Playback with Animated Wave + Fallback Phonetic Note
    root.querySelectorAll('[data-qt-speak-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting') return;
        const rate = Number(btn.dataset.qtSpeakRate) || 1;
        const isPhase3 = play.phase === 'phrase2' && play.extraPhrase;
        const targetScript = isPhase3 ? play.extraPhrase.script : fact.script;
        const targetReading = isPhase3 ? play.extraPhrase.reading : fact.reading;
        const targetLang = isPhase3 ? (play.extraPhrase.lang || fact.lang) : fact.lang;
        const voiceReady = hasSystemVoice(targetLang);
        play.speaking = true;
        play.voiceFallbackNote = voiceReady
          ? ''
          : play.phase === 'assemble'
            ? `Suara sistem untuk ${fact.language} belum terpasang. Susun keping sesuai bunyi dari Fase 1 atau tekan Petunjuk.`
            : `Suara sistem untuk ${fact.language} belum terpasang. Ikuti panduan baca: "${targetReading}".`;
        const heroEl = root.querySelector('.qt-audio-hero');
        heroEl?.classList.add('is-speaking');
        if (voiceReady) {
          playSpeechWithRate(targetScript, targetLang || 'en-US', rate, speak);
        } else {
          sfx.chimeSoft();
          render();
        }
        clearTimeout(speakTimer);
        speakTimer = window.setTimeout(() => {
          if (state.activePlay?.kind === 'greeting') state.activePlay.speaking = false;
          root.querySelector('.qt-audio-hero')?.classList.remove('is-speaking');
        }, rate < 1 ? 1900 : 1300);
      });
    });

    root.querySelectorAll('[data-qt-greeting-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || play.listenSolved) return;
        const idx = Number(btn.dataset.qtGreetingOpt);
        play.picked = idx;
        if (play.options[idx]?.correct) {
          play.listenSolved = true;
          markRight(play);
          sfx.correct();
        } else {
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-greeting-phase2]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting') return;
      play.phase = 'assemble';
      play.voiceFallbackNote = '';
      markAnim('step');
      sfx.tick();
      render();
    });

    root.querySelector('[data-qt-greeting-phase3]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting' || !play.extraPhrase) return;
      play.phase = 'phrase2';
      play.voiceFallbackNote = '';
      markAnim('step');
      sfx.tick();
      render();
    });

    // Pos 2 Phase B: Tactile Slot Board (Drag-and-Drop Reorder + Direct Slot Drop + Tap + Keyboard)
    function evaluateAssembleSlots(play) {
      play.assembleWrong = false;
      const allFilled = play.slots.every(Boolean);
      if (!allFilled) return;
      const built = play.slots.map(pid => play.tileDeck.find(t => t.id === pid)?.text || '');
      const isMatch = built.every((t, i) => t.toLowerCase() === play.targetTiles[i].toLowerCase());
      if (isMatch) {
        play.assembleSolved = true;
        if (!play.extraPhrase) play.solved = true;
        markRight(play);
        sfx.correct();
      } else {
        play.assembleWrong = true;
        play.assembleAttempts = (play.assembleAttempts || 0) + 1;
        markWrong(play);
        sfx.wrong();
      }
    }

    let suppressTileClick = false;

    root.querySelectorAll('[data-qt-drag-tile]').forEach(tileEl => {
      tileEl.addEventListener('pointerdown', e => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved) return;
        if (e.button !== 0 || tileEl.disabled) return;

        const tileId = tileEl.dataset.qtDragTile;
        const fromSlot = tileEl.dataset.qtFromSlot !== undefined ? Number(tileEl.dataset.qtFromSlot) : -1;
        const tileText = tileEl.querySelector('.qt-tile-label')?.textContent || tileEl.textContent || '';
        const startX = e.clientX;
        const startY = e.clientY;
        let dragging = false;
        let ghost = null;
        let hoveredSlotIdx = -1;
        let hoveredBank = false;

        const slotEls = [...root.querySelectorAll('[data-qt-drop-slot]')];
        const bankEl = root.querySelector('[data-qt-bank-drop]');

        const clearHover = () => {
          slotEls.forEach(el => el.classList.remove('is-drop-target'));
          bankEl?.classList.remove('is-drop-target');
        };

        const onMove = ev => {
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!dragging && Math.hypot(dx, dy) > 6) {
            dragging = true;
            ghost = document.createElement('div');
            ghost.className = 'qt-drag-ghost';
            ghost.textContent = tileText;
            document.body.appendChild(ghost);
            tileEl.classList.add('is-dragging-source');
          }
          if (!dragging || !ghost) return;
          ev.preventDefault();
          ghost.style.left = `${ev.clientX}px`;
          ghost.style.top = `${ev.clientY}px`;

          clearHover();
          hoveredSlotIdx = -1;
          hoveredBank = false;

          for (const sEl of slotEls) {
            const r = sEl.getBoundingClientRect();
            if (ev.clientX >= r.left - 8 && ev.clientX <= r.right + 8 && ev.clientY >= r.top - 10 && ev.clientY <= r.bottom + 10) {
              hoveredSlotIdx = Number(sEl.dataset.qtDropSlot);
              sEl.classList.add('is-drop-target');
              break;
            }
          }
          if (hoveredSlotIdx === -1 && fromSlot >= 0 && bankEl) {
            const br = bankEl.getBoundingClientRect();
            if (ev.clientX >= br.left && ev.clientX <= br.right && ev.clientY >= br.top - 8 && ev.clientY <= br.bottom + 20) {
              hoveredBank = true;
              bankEl.classList.add('is-drop-target');
            }
          }
        };

        const finish = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', finish);
          window.removeEventListener('pointercancel', finish);
          clearHover();
          tileEl.classList.remove('is-dragging-source');
          if (ghost) {
            ghost.remove();
            ghost = null;
          }
          if (!dragging) return;

          suppressTileClick = true;
          window.setTimeout(() => { suppressTileClick = false; }, 60);

          if (hoveredSlotIdx >= 0) {
            if (fromSlot >= 0) {
              if (hoveredSlotIdx !== fromSlot) {
                const tmp = play.slots[hoveredSlotIdx];
                play.slots[hoveredSlotIdx] = play.slots[fromSlot];
                play.slots[fromSlot] = tmp;
                sfx.snap();
                evaluateAssembleSlots(play);
                render();
              }
            } else {
              play.slots[hoveredSlotIdx] = tileId;
              sfx.snap();
              evaluateAssembleSlots(play);
              render();
            }
          } else if (fromSlot >= 0 && hoveredBank) {
            play.slots[fromSlot] = null;
            play.assembleWrong = false;
            sfx.tick();
            render();
          }
        };

        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);
      });

      // Keyboard reorder (Left / Right arrows on placed slot tiles)
      tileEl.addEventListener('keydown', e => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved) return;
        if (tileEl.dataset.qtFromSlot === undefined) return;
        const fromSlot = Number(tileEl.dataset.qtFromSlot);
        if (e.key === 'ArrowLeft' && fromSlot > 0) {
          e.preventDefault();
          const tmp = play.slots[fromSlot - 1];
          play.slots[fromSlot - 1] = play.slots[fromSlot];
          play.slots[fromSlot] = tmp;
          sfx.snap();
          evaluateAssembleSlots(play);
          render();
          root.querySelector(`[data-qt-from-slot="${fromSlot - 1}"]`)?.focus();
        } else if (e.key === 'ArrowRight' && fromSlot < play.slots.length - 1) {
          e.preventDefault();
          const tmp = play.slots[fromSlot + 1];
          play.slots[fromSlot + 1] = play.slots[fromSlot];
          play.slots[fromSlot] = tmp;
          sfx.snap();
          evaluateAssembleSlots(play);
          render();
          root.querySelector(`[data-qt-from-slot="${fromSlot + 1}"]`)?.focus();
        }
      });

      // Click / tap behavior: place into first empty slot (or replace first wrong slot), or tap placed tile to return to bank
      tileEl.addEventListener('click', () => {
        if (suppressTileClick) return;
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || play.phase !== 'assemble' || play.assembleSolved || play.solved) return;
        const tileId = tileEl.dataset.qtDragTile;
        const fromSlot = tileEl.dataset.qtFromSlot !== undefined ? Number(tileEl.dataset.qtFromSlot) : -1;

        if (fromSlot >= 0) {
          play.slots[fromSlot] = null;
          play.assembleWrong = false;
          sfx.tick();
          render();
          return;
        }
        if (play.slots.includes(tileId)) return;
        let targetIdx = play.slots.indexOf(null);
        if (targetIdx === -1) {
          // If all slots full, replace first wrong slot so tap-only users never get stuck
          targetIdx = play.slots.findIndex((id, i) => {
            const t = play.tileDeck.find(x => x.id === id);
            return !t || t.text.toLowerCase() !== play.targetTiles[i].toLowerCase();
          });
        }
        if (targetIdx === -1) return;
        play.slots[targetIdx] = tileId;
        sfx.snap();
        evaluateAssembleSlots(play);
        render();
      });
    });

    root.querySelector('[data-qt-tile-clear]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting' || play.assembleSolved || play.solved) return;
      play.slots = play.targetTiles.map(() => null);
      play.assembleWrong = false;
      sfx.tick();
      render();
    });

    root.querySelector('[data-qt-tile-hint]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting' || play.assembleSolved || play.solved) return;
      // Find first empty or incorrect slot and place the matching target tile into it
      const targetIdx = play.targetTiles.findIndex((txt, i) => {
        const curId = play.slots[i];
        const curTile = curId ? play.tileDeck.find(t => t.id === curId) : null;
        return !curTile || curTile.text.toLowerCase() !== txt.toLowerCase();
      });
      if (targetIdx === -1) return;
      const rightTile = play.tileDeck.find(t => t.id === `t-${targetIdx}`)
        || play.tileDeck.find(t => t.text.toLowerCase() === play.targetTiles[targetIdx].toLowerCase());
      if (!rightTile) return;
      const prevIdx = play.slots.indexOf(rightTile.id);
      if (prevIdx >= 0) play.slots[prevIdx] = play.slots[targetIdx];
      play.slots[targetIdx] = rightTile.id;
      sfx.chimeSoft();
      evaluateAssembleSlots(play);
      render();
    });

    // Pos 2 Phase C: Second Authentic Daily Phrase (from basics/<ISO>.json)
    root.querySelectorAll('[data-qt-phrase2-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || !play.extraPhrase || play.solved) return;
        const idx = Number(btn.dataset.qtPhrase2Opt);
        play.phrase2Picked = idx;
        if (play.extraPhrase.options[idx]?.correct) {
          play.solved = true;
          markRight(play);
          sfx.correct();
        } else {
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    // Pos 3: Chopsticks
    root.querySelectorAll('[data-qt-chopstick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'chopsticks' || play.solved) return;
        const zone = play.scene.zones.find(z => z.id === btn.dataset.qtChopstick);
        if (!zone) return;
        play.picked = zone.id;
        play.feedback = zone.reaction;
        if (zone.best) {
          play.solved = true;
          markRight(play);
          sfx.correct();
        } else {
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    // Pos 3: Cup Shake (Saudi Qahwa)
    root.querySelectorAll('[data-qt-cup]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'cup-shake' || play.solved) return;
        const action = btn.dataset.qtCup;
        if (action === 'shake') {
          play.shakes += 1;
          sfx.clink();
          if (play.shakes >= 3) {
            play.solved = true;
            play.feedback = play.scene.reactionBest;
            markRight(play);
            sfx.correct();
          } else {
            play.feedback = `Goyangan ke-${play.shakes}: teruskan hingga 3 kali!`;
          }
        } else if (action === 'flip') {
          play.feedback = play.scene.reactionFlip;
          markWrong(play);
          sfx.wrong();
        } else {
          play.feedback = play.scene.reactionLeft;
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    // Pos 3: Wai Height (Thailand)
    root.querySelectorAll('[data-qt-wai]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'wai-height' || play.solved) return;
        const lv = play.scene.levels.find(l => l.id === btn.dataset.qtWai);
        if (!lv) return;
        play.picked = lv.id;
        play.feedback = lv.reaction;
        if (lv.best) {
          play.solved = true;
          markRight(play);
          sfx.correct();
        } else {
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    // Pos 3: Two-Step Flagship Etiquette (IDN, KOR, CHN, IND)
    root.querySelectorAll('[data-qt-twostep]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'two-step-action' || play.stepPassed || play.solved) return;
        const cur = play.scene.steps[play.stepIdx];
        const act = cur.actions.find(a => a.id === btn.dataset.qtTwostep);
        if (!act) return;
        play.picked = act.id;
        play.feedback = act.reaction;
        if (act.best) {
          markRight(play);
          sfx.correct();
          if (play.stepIdx + 1 >= play.scene.steps.length) play.solved = true;
          else play.stepPassed = true;
        } else {
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-twostep-next]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'two-step-action') return;
      play.stepIdx += 1;
      play.picked = null;
      play.stepPassed = false;
      play.feedback = '';
      markAnim('step');
      sfx.tick();
      render();
    });

    // Pos 3: Tactile Swipeable Etiquette Deck (All other 41 countries)
    const handleEtiquetteJudge = choice => {
      const play = state.activePlay;
      if (!play || play.kind !== 'etiquette-judge' || play.cardPassed || play.solved) return;
      const cur = play.cards[play.cardIdx];
      const guessedDo = choice === 'do';
      const correct = guessedDo === cur.shouldDo;
      play.verdict = correct ? 'right' : 'wrong';
      play.feedback = correct ? cur.explain : 'Kurang tepat, coba perhatikan lagi apakah sikap itu santun atau pantang!';
      if (correct) {
        markRight(play);
        sfx.correct();
        if (play.cardIdx + 1 >= play.cards.length) play.solved = true;
        else play.cardPassed = true;
      } else {
        markWrong(play);
        sfx.wrong();
      }
      render();
    };

    root.querySelectorAll('[data-qt-judge]').forEach(btn => {
      btn.addEventListener('click', () => handleEtiquetteJudge(btn.dataset.qtJudge));
    });

    const etiqSwipeEl = root.querySelector('[data-qt-etiquette-swipe]');
    if (etiqSwipeEl && state.activePlay?.kind === 'etiquette-judge') {
      bindSwipeCard(etiqSwipeEl, {
        disabled: Boolean(state.activePlay.cardPassed || state.activePlay.solved),
        onChoose: handleEtiquetteJudge,
      });
    }

    root.querySelector('[data-qt-judge-next]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'etiquette-judge') return;
      play.cardIdx += 1;
      play.verdict = null;
      play.cardPassed = false;
      play.feedback = '';
      markAnim('step');
      sfx.tick();
      render();
    });

    // Pos 4: Geography, Currency, Culture & Landmark multi-round
    root.querySelectorAll('[data-qt-geo-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'geography' || play.solved || play.beatPassed) return;
        const beat = play.beats[play.beatIdx];
        const idx = Number(btn.dataset.qtGeoOpt);
        play.picked = idx;
        if (beat.options[idx]?.correct) {
          play.feedback = beat.factLine;
          markRight(play);
          sfx.correct();
          if (play.beatIdx + 1 >= play.beats.length) play.solved = true;
          else play.beatPassed = true;
        } else {
          play.feedback = 'Belum tepat, coba pilih jawaban yang lain!';
          markWrong(play);
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-geo-next]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'geography') return;
      play.beatIdx += 1;
      play.picked = null;
      play.beatPassed = false;
      play.feedback = '';
      markAnim('step');
      sfx.tick();
      render();
    });

    // Pos 5: Ojigi Bow Slider (Japan)
    const bowSlider = root.querySelector('[data-qt-bow-slider]');
    if (bowSlider) {
      bowSlider.addEventListener('input', e => {
        const play = state.activePlay;
        if (!play || play.kind !== 'bow') return;
        play.angle = Number(e.target.value);
        sfx.dialTick(play.angle / 48);
        const fig = root.querySelector('.qt-bow-figure g');
        if (fig) fig.setAttribute('transform', `rotate(${play.angle} 56 62)`);
        const degEl = root.querySelector('#qt-bow-deg');
        if (degEl) degEl.textContent = `${play.angle}°`;
        const subEl = root.querySelector('.qt-bow-readout small');
        if (subEl) subEl.textContent = play.angle < 22 ? 'Eshaku (santai)' : play.angle <= 37 ? 'Keirei (hormat formal)' : 'Saikeirei (sangat dalam)';
        const submitEl = root.querySelector('[data-qt-bow-submit]');
        if (submitEl) submitEl.textContent = `Lakukan Bungkukan (${play.angle}°)`;
      });
    }

    root.querySelector('[data-qt-bow-submit]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'bow' || play.solved) return;
      const s = play.scene;
      if (play.angle >= s.minAngle && play.angle <= s.maxAngle) {
        play.solved = true;
        play.feedback = s.reactionBest;
        markRight(play);
        sfx.correct();
      } else if (play.angle < s.minAngle) {
        play.feedback = s.reactionLow;
        markWrong(play);
        sfx.wrong();
      } else {
        play.feedback = s.reactionHigh;
        markWrong(play);
        sfx.wrong();
      }
      render();
    });

    // Pos 5: Boss Passport Gauntlet (3 rounds, 3 lives, Round 1 audio) + Physical Stamp Press
    root.querySelector('[data-qt-boss-audio]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'boss-passport') return;
      const curQ = play.questions[play.qIdx];
      if (!curQ?.hasAudio) return;
      play.speaking = true;
      root.querySelector('.qt-audio-hero')?.classList.add('is-speaking');
      if (hasSystemVoice(curQ.audioLang)) {
        playSpeechWithRate(curQ.audioScript, curQ.audioLang, 1, speak);
      } else {
        sfx.chimeSoft();
      }
      clearTimeout(speakTimer);
      speakTimer = window.setTimeout(() => {
        if (state.activePlay?.kind === 'boss-passport') state.activePlay.speaking = false;
        root.querySelector('.qt-audio-hero')?.classList.remove('is-speaking');
      }, 1300);
    });

    root.querySelector('[data-qt-boss-retry]')?.addEventListener('click', () => {
      openStop(BOSS_STOP_IDX, country, pool);
    });

    root.querySelectorAll('[data-qt-boss-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'boss-passport' || play.verified || play.qPassed || play.failed) return;
        const curQ = play.questions[play.qIdx];
        const idx = Number(btn.dataset.qtBossOpt);
        const opt = curQ?.options[idx];
        if (!opt) return;
        play.picked = idx;
        play.feedback = opt.reaction;
        if (opt.correct) {
          play.qPassed = true;
          markRight(play);
          sfx.correct();
        } else {
          markWrong(play);
          play.lives = Math.max(0, (play.lives ?? 3) - 1);
          if (play.lives <= 0) play.failed = true;
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-boss-next]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'boss-passport' || !play.qPassed) return;
      if (play.qIdx + 1 < play.questions.length) {
        play.qIdx += 1;
        play.picked = null;
        play.qPassed = false;
        play.feedback = '';
      } else {
        play.verified = true;
        play.qPassed = false;
        play.feedback = `Semua verifikasi lolos! Tekan stempel kayu untuk mengesahkan paspor ${country.name}.`;
      }
      markAnim('step');
      sfx.tick();
      render();
    });

    const stampBtn = root.querySelector('[data-qt-press-stamp]');
    if (stampBtn && state.activePlay?.kind === 'boss-passport' && !state.activePlay.stamped) {
      bindStampHold(stampBtn, {
        sfx,
        onStamp() {
          const play = state.activePlay;
          if (!play || play.kind !== 'boss-passport' || play.stamped) return;
          play.stamped = true;
          play.solved = true;
          sfx.stamp();
          render();
          window.setTimeout(() => {
            completeStop(BOSS_STOP_IDX, country, { continueNext: false, pool });
          }, 520);
        },
      });
    }
  }

  function openCountry(countryId) {
    if (!countryId) {
      cleanupActiveMap();
      cleanupArrivalKey();
      state.screen = 'lobby';
      state.activePlay = null;
      state.activeDaily = null;
      render();
      return;
    }
    const pool = getPool();
    if (pool.length && pool.some(c => c.id === countryId)) {
      selectCountry(countryId, pool);
      return;
    }
    state.countryId = countryId;
    state.screen = 'trail';
    state.activePlay = null;
    state.activeDaily = null;
    state.justCelebrated = null;
    state.celebrationModal = null;
    state.lockedNotice = '';
    ensureCountryCardData(countryId);
    render();
  }

  function ensureLobby() {
    if (state.screen === 'lobby' && !state.activePlay && !state.activeDaily && !state.pickerOpen && !state.celebrationModal) return;
    cleanupActiveMap();
    cleanupArrivalKey();
    state.screen = 'lobby';
    state.activePlay = null;
    state.activeDaily = null;
    state.pickerOpen = false;
    state.celebrationModal = null;
    render();
  }

  return {
    render,
    openCountry,
    ensureLobby,
    getSummary,
    destroy() {
      cleanupActiveMap();
      cleanupArrivalKey();
    },
  };
}
