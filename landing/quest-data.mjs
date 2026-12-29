import {
  DISTINCT_PHRASE_DECOYS,
  areMeaningsConfusable,
} from './quest-challenge.mjs';

const QUEST_STORAGE_PREFIX = 'sapa-asia.quest.v1.';
import { playPhraseWithManifest } from './audio-player.mjs';

export const TOTAL_STOPS = 10;
export const BOSS_STOP_IDX = TOTAL_STOPS - 1;
export const XP_PER_STOP = 15;
export const XP_FLAWLESS_BONUS = 5;
export const XP_COUNTRY_BONUS = 80;
export const DAILY_QUEST_GOAL = 3;

export const REGION_FILTERS = ['Semua', 'Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];

export const COUNTRY_RANKS = [
  'Pendatang Baru', 'Pelancong Awal', 'Penjelajah Kota', 'Tamu Santun', 'Pemerhati Budaya',
  'Juru Peta', 'Juru Bahasa', 'Perantau Kawasan', 'Navigator Asia', 'Kurator Ekspedisi', 'Duta Budaya',
];

export const COUNTRY_STOP_PHOTOS = {
  JPN: [
    '/landing/profile/photos/JPN/portal-fuji.webp',
    '/landing/profile/photos/JPN/portal-kaminarimon.webp',
    '/landing/profile/photos/JPN/ramen-counter.webp',
    '/landing/profile/photos/JPN/portal-kyoto.webp',
    '/landing/profile/photos/JPN/ojigi-etiquette.webp',
  ],
};

export const CURRENCY_DECOYS = [
  'Yen Jepang (JPY)', 'Won Korea Selatan (KRW)', 'Baht Thailand (THB)', 'Riyal Arab Saudi (SAR)',
  'Rupee India (INR)', 'Tenge Kazakhstan (KZT)', 'Som Uzbekistan (UZS)', 'Dirham Uni Emirat Arab (AED)',
  'Dinar Yordania (JOD)', 'Dong Vietnam (VND)', 'Lira Turki (TRY)', 'Rial Oman (OMR)',
  'Rupiah Indonesia (IDR)', 'Ringgit Malaysia (MYR)',
];

export const CULTURE_TITLE_DECOYS = [
  'Upacara teh tradisional di paviliun kayu', 'Seni kaligrafi gulungan sutra klasik',
  'Pasar rempah beratap lengkung batu bata', 'Arsitektur benteng bukit jalur perdagangan kuno',
  'Tenun ikat bermotif geometris pegunungan', 'Taman batu minimalis di pelataran kuil',
];

export const REALISTIC_TABOOS = [
  'Masuk ke ruang keluarga atau rumah ibadah setempat tanpa melepas alas kaki meski tuan rumah melepasnya.',
  'Menyerahkan uang atau menerima hidangan tuan rumah menggunakan tangan kiri secara terburu-buru.',
  'Menunjuk langsung wajah warga senior dengan jari telunjuk sambil berbicara dengan suara lantang.',
  'Mengambil foto warga atau ruang doa setempat dari jarak dekat tanpa meminta izin terlebih dahulu.',
  'Menolak jamuan sambutan pertama dengan wajah masam tanpa mengucapkan terima kasih.',
];

const DISTINCT_MEANING_DECOYS = DISTINCT_PHRASE_DECOYS.map(item => item.label);

export const QUEST_SVG = {
  play: `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6.2 4.3 15.6 10l-9.4 5.7V4.3Z"/></svg>`,
  check: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.2 8.4 3.1 3.1 6.5-6.8"/></svg>`,
  star: `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="m10 2.3 2.3 4.8 5.2.7-3.8 3.7.9 5.2L10 14.2l-4.6 2.5.9-5.2-3.8-3.7 5.2-.7L10 2.3Z"/></svg>`,
  starOutline: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="m10 2.6 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L10 2.6Z"/></svg>`,
  chevron: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 8 4 4 4-4"/></svg>`,
  back: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 5 7.5 10l5 5"/></svg>`,
  shuffle: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h3.2c1.2 0 2.2.6 2.8 1.6l2 3.2c.6 1 1.6 1.6 2.8 1.6H17"/><path d="m14.5 9.8 2.5 2.6-2.5 2.6"/><path d="M3 14h3.2c.9 0 1.7-.4 2.3-1"/><path d="M11.6 7.4c.6-.8 1.4-1.4 2.4-1.4H17"/><path d="m14.5 3.4 2.5 2.6-2.5 2.6"/></svg>`,
  book: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 4.5h5a2.5 2.5 0 0 1 2.5 2.5v9a2 2 0 0 0-2-2H3.5v-9.5Zm13 0h-5a2.5 2.5 0 0 0-2.5 2.5v9a2 2 0 0 1 2-2h5.5v-9.5Z"/></svg>`,
  search: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="m16.5 16.5-3.4-3.4"/></svg>`,
  close: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9"/></svg>`,
  pin: `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 17s5-4.7 5-8.6A5 5 0 0 0 5 8.4C5 12.3 10 17 10 17Z"/><circle cx="10" cy="8.4" r="1.7"/></svg>`,
  wave: `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10v0m3-4v8m3-6v4m3-5v6m3-3v0"/></svg>`,
  hand: `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.4c2.3 2.5 3.5 5.4 3.5 8.3a3.5 3.5 0 0 1-7 0c0-2.9 1.2-5.8 3.5-8.3Z"/><path d="M10 5v10"/></svg>`,
  compass: `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><polygon points="13,7 11.2,11.2 7,13 8.8,8.8" fill="currentColor" stroke="none"/></svg>`,
  stamp: `<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><circle cx="10" cy="10" r="4" stroke-dasharray="2 2"/></svg>`,
  lock: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9"/></svg>`,
  arrowR: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10h10m0 0-4-4m4 4-4 4"/></svg>`,
  plus: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M10 4.5v11M4.5 10h11"/></svg>`,
  minus: `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4.5 10h11"/></svg>`,
  reset: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10a5.5 5.5 0 1 0 1.4-3.7"/><path d="M4.5 4.2v3.2h3.2"/></svg>`,
  heartFull: `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M10 16.8s-6.2-3.9-6.2-8.4A3.6 3.6 0 0 1 10 5.7a3.6 3.6 0 0 1 6.2 2.7c0 4.5-6.2 8.4-6.2 8.4Z"/></svg>`,
  heartEmpty: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M10 16.8s-6.2-3.9-6.2-8.4A3.6 3.6 0 0 1 10 5.7a3.6 3.6 0 0 1 6.2 2.7c0 4.5-6.2 8.4-6.2 8.4Z"/></svg>`,
  globe: `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="7.2"/><path d="M2.8 10h14.4M10 2.8a11 11 0 0 1 0 14.4m0-14.4a11 11 0 0 0 0 14.4"/></svg>`,
  timer: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="11" r="6.2"/><path d="M10 8v3.2l2 1.2M8 2.8h4"/></svg>`,
  trophy: `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h8v4a4 4 0 0 1-8 0v-4Z"/><path d="M6 5H4a1.5 1.5 0 0 0 0 3h2m8-3h2a1.5 1.5 0 0 1 0 3h-2M10 11.5V15m-3 1.5h6"/></svg>`,
};

function twoStepEtiquette(host, photo, steps) {
  return {
    kind: 'two-step-action',
    host,
    photo,
    steps: steps.map(([badge, prompt, ok, bad]) => ({
      badge,
      prompt,
      actions: [
        { id: ok[0], label: ok[1], best: true, reaction: ok[2] },
        { id: bad[0], label: bad[1], best: false, reaction: bad[2] },
      ],
    })),
  };
}

export const BESPOKE_ETIQUETTE = {
  JPN: {
    kind: 'chopsticks',
    host: 'Koki Kenji · Kedai Ramen Asakusa',
    photo: '/landing/profile/photos/JPN/ramen-counter.webp',
    prompt: 'Ramen hangatmu baru habis. Pilih posisi meletakkan sumpit yang paling santun:',
    zones: [
      { id: 'hashioki', label: 'Sandaran keramik (Hashioki)', sub: 'Sejajar rapi di samping mangkuk', best: true, reaction: 'Koki Kenji tersenyum lebar: meletakkan sumpit sejajar di hashioki tanda hormat pada makanan.' },
      { id: 'upright', label: 'Tancapkan tegak di nasi', sub: 'Berdiri lurus di tengah mangkuk', best: false, reaction: 'Koki Kenji sigap menyodorkan hashioki: sumpit berdiri hanya dipakai pada ritual duka.' },
      { id: 'crossed', label: 'Silangkan di atas mangkuk', sub: 'Membentuk tanda silang X', best: false, reaction: 'Sumpit menyilang (chigai-bashi) dianggap kurang santun. Selalu sejajarkan di sandaran keramik.' },
    ],
  },
  SAU: {
    kind: 'cup-shake',
    host: 'Tuan Tariq · Majelis Tamu Rumah Naseef, Jeddah',
    photo: '/landing/profile/photos/SAU/jeddah-naseef.webp',
    prompt: 'Kamu sudah menikmati dua cangkir kopi qahwa. Lakukan isyarat sopan bahwa kamu sudah cukup:',
    reactionBest: 'Tuan Tariq tersenyum penuh hormat: menggoyangkan cangkir finjan 3 kali menandakan tamu puas.',
    reactionFlip: 'Jangan dibalik ya: cukup goyangkan cangkir finjan perlahan dengan tangan kanan.',
    reactionLeft: 'Gunakan tangan kanan lalu goyangkan cangkir perlahan agar tuan rumah tahu kamu sudah cukup.',
  },
  THA: {
    kind: 'wai-height',
    host: 'Pemandu Somchai · Sapaan Wai, Thailand',
    photo: '/landing/profile/photos/THA/wai-greeting.webp',
    prompt: 'Pemandu senior menyambutmu dengan salam Wai. Pilih tinggi posisi telapak tangan yang tepat:',
    levels: [
      { id: 'waist', label: 'Setinggi perut (terlalu rendah)', best: false, reaction: 'Angkat sedikit lebih tinggi ya agar penghormatan kepada senior terasa hangat.' },
      { id: 'chin', label: 'Ujung jari di dagu atau hidung', best: true, reaction: 'Somchai membalas Wai cerah: setinggi dagu atau hidung adalah posisi paling santun untuk senior.' },
      { id: 'forehead', label: 'Di atas dahi (khusus biksu / altar)', best: false, reaction: 'Terlalu tinggi: posisi dahi dikhususkan untuk menghormati biksu atau altar kuil.' },
    ],
  },
  IDN: twoStepEtiquette('Ibu Sari · Pendopo Batik Yogyakarta', '/landing/profile/photos/IDN/batik-tulis.webp', [
    ['LANGKAH 1 / 2 · TERAS RUMAH', 'Kamu tiba di depan pintu rumah keluarga Jawa dan melihat rak sandal rapi di teras.',
      ['shoes-off', 'Lepas sepatu di teras + ucap permisi', 'Ibu Sari tersenyum hangat: melepas alas kaki menjaga kebersihan rumah tuan rumah.'],
      ['shoes-on', 'Masuk langsung memakai sepatu luar', 'Sebaiknya lepas alas kaki di teras dulu sebelum melangkah masuk.']],
    ['LANGKAH 2 / 2 · JAMUAN TEH', 'Tuan rumah menyodorkan gelas teh hangat dan kue tradisional tepat di hadapanmu.',
      ['right-hand', 'Terima memakai tangan kanan sambil tersenyum', 'Sempurna! Tangan kanan selalu diutamakan saat memberi dan menerima jamuan di Nusantara.'],
      ['left-hand', 'Raih cepat memakai tangan kiri saja', 'Di Indonesia, gunakan tangan kanan untuk menunjukkan rasa hormat saat menerima pemberian.']],
  ]),
  KOR: twoStepEtiquette('Nenek Min · Rumah Hanok Bukchon', '/landing/profile/photos/KOR/bukchon.webp', [
    ['LANGKAH 1 / 2 · TERIMA TEH', 'Nenek Min menyuguhkan cangkir teh jelai hangat dengan kedua tangannya.',
      ['two-hands', 'Terima cangkir dengan dua tangan', 'Nenek Min tersenyum bangga: menerima pemberian senior dengan dua tangan sangat dihormati di Korea.'],
      ['one-hand', 'Ambil santai pakai satu tangan', 'Untuk yang lebih tua, selalu pakai dua tangan atau sangga siku kanan dengan tangan kiri.']],
    ['LANGKAH 2 / 2 · KERETA SEOUL', 'Di kereta bawah tanah Seoul yang agak sepi, kamu melihat kursi prioritas merah muda kosong.',
      ['keep-free', 'Biarkan kosong untuk penumpang prioritas', 'Teladan! Kursi prioritas di Seoul dijaga sangat ketat bahkan saat gerbong lengang.'],
      ['sit-anyway', 'Duduk saja mumpung belum ada yang naik', 'Warga Korea selalu membiarkan kursi prioritas tetap kosong untuk lansia dan ibu hamil.']],
  ]),
  CHN: twoStepEtiquette('Tuan Wei · Distrik Wangfujing, Beijing', '/landing/profile/photos/CHN/wangfujing.webp', [
    ['LANGKAH 1 / 2 · KARTU NAMA', 'Rekan lokal menyerahkan kartu nama dan bingkisan teh melati kepadamu.',
      ['both-hands', 'Terima dengan kedua tangan dan baca sejenak', 'Tuan Wei mengangguk hormat: menerima dengan dua tangan dan melirik isi kartu menunjukkan penghargaan.'],
      ['pocket-fast', 'Ambil satu tangan lalu langsung masuk saku', 'Di China, serahkan dan terima kartu nama atau hadiah memakai kedua tangan.']],
    ['LANGKAH 2 / 2 · JAMUAN TEH', 'Tuan rumah menuangkan teh hangat ke cangkirmu. Bagaimana cara berterima kasih tanpa memotong obrolan?',
      ['finger-tap', 'Ketuk meja pelan dengan dua jari (Kou Shou Li)', 'Keren banget! Mengetuk meja dua kali dengan jari adalah isyarat terima kasih klasik saat dituangi teh.'],
      ['wave-stop', 'Tutup atas cangkir dengan telapak tangan', 'Cukup ketuk meja pelan dengan dua jari sambil tersenyum untuk berterima kasih.']],
  ]),
  IND: twoStepEtiquette('Ibu Priya · Halaman Tamu Agra', '/landing/profile/photos/IND/benteng-agra.webp', [
    ['LANGKAH 1 / 2 · SAPAAN TAMU', 'Keluarga tuan rumah menyambutmu di gerbang dengan mengatupkan kedua telapak tangan.',
      ['namaste', 'Katupkan tangan di dada sambil ucap Namaste', 'Ibu Priya tersenyum hangat: salam Namaste penuh rasa hormat dan keakraban.'],
      ['shoes-in', 'Langsung melangkah masuk kuil keluarga tanpa salam', 'Membalas Namaste dan melepas alas kaki sebelum masuk rumah selalu membuat tuan rumah senang.']],
    ['LANGKAH 2 / 2 · SAJIAN MAKAN', 'Roti naan hangat dan manisan tradisional dihidangkan di piring bersama.',
      ['right-only', 'Ambil dan makan menggunakan tangan kanan', 'Tepat sekali! Tangan kanan digunakan saat makan dan menerima hidangan di India.'],
      ['left-eat', 'Ambil makanan menggunakan tangan kiri', 'Dalam tradisi setempat, tangan kanan selalu dipakai untuk menyantap dan menerima makanan.']],
  ]),
};

export const BESPOKE_BOSS = {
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

import { soundEngine } from './sound-engine.mjs';

export function createSfxEngine() {
  return {
    tick: () => soundEngine.playSfx('tick'),
    snap: () => soundEngine.playSfx('snap'),
    dialTick: () => soundEngine.playSfx('dialTick'),
    chimeSoft: () => soundEngine.playSfx('chimeSoft'),
    clink: () => soundEngine.playSfx('clink'),
    correct: (combo = 1) => soundEngine.playSfx('correct', { combo }),
    wrong: () => soundEngine.playSfx('wrong'),
    stamp: () => soundEngine.playSfx('stamp'),
  };
}

export function padPos(num) {
  return String(num).padStart(2, '0');
}

export function haversineKm(lon1, lat1, lon2, lat2) {
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function compassBearing(lon1, lat1, lon2, lat2) {
  const toRad = d => (d * Math.PI) / 180;
  const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const dirs = [
    { label: 'Utara', angle: 0 }, { label: 'Timur Laut', angle: 45 }, { label: 'Timur', angle: 90 },
    { label: 'Tenggara', angle: 135 }, { label: 'Selatan', angle: 180 }, { label: 'Barat Daya', angle: 225 },
    { label: 'Barat', angle: 270 }, { label: 'Barat Laut', angle: 315 },
  ];
  return { deg: Math.round(deg), ...dirs[Math.round(deg / 45) % 8] };
}

export function pickDistinctDecoys(realMeaning, poolFacts, count = 2) {
  const chosen = [];
  const tryAdd = m => {
    const clean = String(m || '').trim();
    if (!clean) return;
    if (areMeaningsConfusable(realMeaning, clean)) return;
    if (chosen.some(prev => areMeaningsConfusable(prev, clean))) return;
    chosen.push(clean);
  };
  for (const f of poolFacts) { if (chosen.length >= count) break; tryAdd(f?.meaning); }
  for (const fb of shuffle(DISTINCT_MEANING_DECOYS)) { if (chosen.length >= count) break; tryAdd(fb); }
  for (const fb of DISTINCT_MEANING_DECOYS) { if (chosen.length >= count) break; tryAdd(fb); }
  return chosen;
}

export function splitGreetingTiles(reading) {
  const primary = String(reading || 'Halo').split('/')[0].trim();
  const words = primary.split(/\s+/).filter(Boolean);
  let parts = [];
  if (words.length >= 2 && words.length <= 4) {
    parts = words;
  } else if (primary.includes('-')) {
    parts = primary.split('-').filter(Boolean);
  } else if (primary.length <= 4) {
    parts = [primary.slice(0, 2), primary.slice(2)].filter(Boolean);
  } else {
    const size = Math.ceil(primary.length / 3);
    for (let i = 0; i < primary.length; i += size) parts.push(primary.slice(i, i + size));
  }
  return parts.length > 4 ? [parts[0], parts[1], parts[2], parts.slice(3).join(' ')] : parts;
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

export function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function trimSentence(text, maxLen = 114) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length <= maxLen ? clean : `${clean.slice(0, maxLen).replace(/\s+\S*$/, '')}...`;
}

function storageKey(userId) {
  return `${QUEST_STORAGE_PREFIX}${userId || 'guest'}`;
}

function loadRawQuestStore(userId) {
  let text = '';
  try {
    text = localStorage.getItem(storageKey(userId)) || '';
  } catch {
    return null;
  }
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (err) {
    console.warn('[Sapa Asia Quest] Stored progress could not be parsed; resetting view.', err);
    return null;
  }
}

export function readQuestStore(userId) {
  const today = localDateKey();
  const raw = loadRawQuestStore(userId) || {};
  const daily = raw?.daily && typeof raw.daily === 'object' ? raw.daily : {};
  const dailyStops = raw?.dailyStops && typeof raw.dailyStops === 'object' ? raw.dailyStops : {};
  const conquered = Array.isArray(raw?.conquered)
    ? raw.conquered
    : [...new Set(Object.values(daily).flat().filter(id => /^[A-Z]{3}$/.test(id)))];
  const stars = raw?.stars && typeof raw.stars === 'object' ? raw.stars : {};
  for (const cid of conquered) {
    if (!Array.isArray(stars[cid]) || stars[cid].length < TOTAL_STOPS) {
      stars[cid] = Array.from({ length: TOTAL_STOPS }, (_, i) => i);
    }
  }
  const rawDc = raw?.dailyChallenge && typeof raw.dailyChallenge === 'object' ? raw.dailyChallenge : {};
  return {
    daily,
    dailyStops,
    today,
    todayCompleted: Array.isArray(daily[today]) ? daily[today] : [],
    todayStops: Array.isArray(dailyStops[today]) ? dailyStops[today] : [],
    conquered,
    stars,
    flawless: raw?.flawless && typeof raw.flawless === 'object' ? raw.flawless : {},
    totalXp: Number.isFinite(raw?.totalXp) ? raw.totalXp : 0,
    totalRuns: Number.isFinite(raw?.totalRuns) ? raw.totalRuns : 0,
    totalCorrect: Number.isFinite(raw?.totalCorrect) ? raw.totalCorrect : 0,
    totalAnswered: Number.isFinite(raw?.totalAnswered) ? raw.totalAnswered : 0,
    bestCombo: Number.isFinite(raw?.bestCombo) ? raw.bestCombo : 0,
    rankedMode: Boolean(raw?.rankedMode),
    rankedClears: Number.isFinite(raw?.rankedClears) ? raw.rankedClears : 0,
    bestTimes: raw?.bestTimes && typeof raw.bestTimes === 'object' ? raw.bestTimes : {},
    lastCountryId: typeof raw?.lastCountryId === 'string' && /^[A-Z]{3}$/.test(raw.lastCountryId) ? raw.lastCountryId : null,
    dailyChallenge: {
      dateKey: typeof rawDc.dateKey === 'string' ? rawDc.dateKey : '',
      completed: Boolean(rawDc.completed && rawDc.dateKey === today),
      score: Number.isFinite(rawDc.score) ? rawDc.score : 0,
      streak: Number.isFinite(rawDc.streak) ? rawDc.streak : 0,
      lastCompletedDate: typeof rawDc.lastCompletedDate === 'string' ? rawDc.lastCompletedDate : '',
    },
  };
}

export function writeQuestStore(userId, store) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({
      daily: store.daily, dailyStops: store.dailyStops, conquered: store.conquered,
      stars: store.stars, flawless: store.flawless, totalXp: store.totalXp,
      totalRuns: store.totalRuns, totalCorrect: store.totalCorrect || 0,
      totalAnswered: store.totalAnswered || 0, bestCombo: store.bestCombo || 0,
      rankedMode: Boolean(store.rankedMode), rankedClears: store.rankedClears || 0,
      bestTimes: store.bestTimes && typeof store.bestTimes === 'object' ? store.bestTimes : {},
      lastCountryId: store.lastCountryId || null,
      dailyChallenge: store.dailyChallenge || null,
    }));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function getQuestBonusXp(userId) { return readQuestStore(userId).totalXp; }
export function getQuestConqueredIds(userId) { return readQuestStore(userId).conquered; }

export function resetQuestState(userId) {
  try { localStorage.removeItem(storageKey(userId)); } catch { /* storage unavailable */ }
}

export function getCountryStars(store, countryId) {
  const arr = Array.isArray(store.stars[countryId]) ? store.stars[countryId] : [];
  return [...new Set(arr.filter(n => Number.isInteger(n) && n >= 0 && n < TOTAL_STOPS))].sort((a, b) => a - b);
}

export function isBossUnlocked(doneStars) {
  for (let i = 0; i < BOSS_STOP_IDX; i++) {
    if (!doneStars.includes(i)) return false;
  }
  return true;
}

export function getNextStopIdx(doneStars) {
  for (let i = 0; i < BOSS_STOP_IDX; i++) {
    if (!doneStars.includes(i)) return i;
  }
  return BOSS_STOP_IDX;
}

export function playSpeechWithRate(text, lang, rate, fallbackSpeak) {
  if (!text) return;
  const webFallback = (t, l, _btn, r) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
      try {
        const synth = window.speechSynthesis;
        synth.cancel();
        const utter = new SpeechSynthesisUtterance(t);
        utter.lang = l || 'en-US';
        utter.rate = Number(r) || 0.96;
        const voices = synth.getVoices?.() || [];
        const exact = utter.lang.toLowerCase();
        const base = exact.split('-')[0];
        const match = voices.find(v => v.lang?.toLowerCase() === exact)
          ?? voices.find(v => v.lang?.toLowerCase().startsWith(`${base}-`))
          ?? voices.find(v => v.lang?.toLowerCase() === base);
        if (match) utter.voice = match;
        synth.speak(utter);
        return;
      } catch {
        // Fall through to dashboard speak helper.
      }
    }
    if (typeof fallbackSpeak === 'function') fallbackSpeak(t, l);
  };
  playPhraseWithManifest(text, lang, { rate: Number(rate) || 1, onFallback: webFallback });
}

export function hasSystemVoice(langCode) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  const voices = window.speechSynthesis.getVoices?.() || [];
  if (!voices.length) return true;
  const prefix = String(langCode || '').split('-')[0].toLowerCase();
  return voices.some(v => (v.lang || '').toLowerCase().startsWith(prefix));
}
