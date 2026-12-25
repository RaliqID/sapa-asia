import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { mountAtlas2D } from './atlas-2d.mjs';

const QUEST_STORAGE_PREFIX = 'sapa-asia.quest.v1.';
const XP_PER_STOP = 15;
const XP_COUNTRY_BONUS = 60;
const DAILY_QUEST_GOAL = 3;

const REGION_FILTERS = ['Semua', 'Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];

const COUNTRY_RANKS = [
  'Pendatang Baru',
  'Pelancong Awal',
  'Penjelajah Kota',
  'Tamu Santun',
  'Navigator Asia',
  'Duta Budaya',
];

// Winding S-curve node coordinates inside SVG viewBox (0 0 420 490)
const TRAIL_POINTS = [
  { x: 196, y: 54 },
  { x: 316, y: 148 },
  { x: 104, y: 242 },
  { x: 314, y: 336 },
  { x: 196, y: 430 },
];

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
const SVG_SPEAKER_ON = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4.5 5.5 8H3v4h2.5l4 3.5v-11Z"/><path d="M13 7.5a3.8 3.8 0 0 1 0 5"/><path d="M15.4 5.4a6.8 6.8 0 0 1 0 9.2"/></svg>`;
const SVG_SPEAKER_OFF = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4.5 5.5 8H3v4h2.5l4 3.5v-11Z"/><path d="m13 8 4 4m0-4-4 4"/></svg>`;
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

// ---- Tactile Web Audio SFX ----
function createSfxEngine() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur = 0.13, type = 'triangle', gainVal = 0.065, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(gainVal, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    isMuted: () => muted,
    toggleMute() { muted = !muted; return muted; },
    tick() { tone(580, 0.032, 'triangle', 0.036); },
    snap() { tone(740, 0.045, 'triangle', 0.045); },
    dialTick(norm) { tone(260 + norm * 340, 0.024, 'sine', 0.024); },
    chimeSoft() {
      tone(587.3, 0.14, 'sine', 0.045, 0);
      tone(784.0, 0.18, 'sine', 0.04, 0.09);
    },
    clink() {
      tone(1680, 0.09, 'sine', 0.048);
      tone(2240, 0.07, 'sine', 0.03, 0.03);
    },
    correct() {
      tone(523.25, 0.13, 'triangle', 0.065, 0);
      tone(659.25, 0.15, 'triangle', 0.068, 0.075);
      tone(783.99, 0.21, 'triangle', 0.075, 0.15);
    },
    wrong() {
      tone(215, 0.15, 'triangle', 0.055, 0);
      tone(170, 0.19, 'triangle', 0.048, 0.09);
    },
    stamp() {
      tone(122, 0.2, 'sine', 0.12, 0);
      tone(440, 0.12, 'triangle', 0.058, 0.06);
      tone(659.25, 0.16, 'triangle', 0.068, 0.13);
      tone(880, 0.28, 'triangle', 0.08, 0.2);
    },
  };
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
    const todayCompleted = Array.isArray(daily[today]) ? daily[today] : [];
    const conquered = Array.isArray(raw?.conquered)
      ? raw.conquered
      : [...new Set(Object.values(daily).flat().filter(id => /^[A-Z]{3}$/.test(id)))];
    const stars = raw?.stars && typeof raw.stars === 'object' ? raw.stars : {};
    for (const cid of conquered) {
      if (!Array.isArray(stars[cid])) stars[cid] = [0, 1, 2, 3, 4];
    }
    const totalXp = Number.isFinite(raw?.totalXp) ? raw.totalXp : 0;
    const totalRuns = Number.isFinite(raw?.totalRuns) ? raw.totalRuns : 0;
    return { daily, today, todayCompleted, conquered, stars, totalXp, totalRuns };
  } catch {
    return { daily: {}, today, todayCompleted: [], conquered: [], stars: {}, totalXp: 0, totalRuns: 0 };
  }
}

function writeQuestStore(userId, store) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({
      daily: store.daily,
      conquered: store.conquered,
      stars: store.stars,
      totalXp: store.totalXp,
      totalRuns: store.totalRuns,
    }));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function getQuestBonusXp(userId) {
  return readQuestStore(userId).totalXp;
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
}) {
  if (!root) {
    return {
      render() {},
      getSummary: () => ({ completedToday: 0, totalMissions: DAILY_QUEST_GOAL, totalXp: 0 }),
      destroy() {},
    };
  }

  const sfx = createSfxEngine();
  let fallbackCatalog = [];
  let catalogLoading = false;
  let catalogError = '';
  let activeMapCleanup = null;
  let speakTimer = 0;

  // Cache 4 real landmark photos + captions per country from /landing/profile/data/<ISO>.json
  const cardDataCache = new Map();

  const state = {
    screen: 'lobby', // 'lobby' | 'trail'
    countryId: 'JPN',
    syncedInitial: false,
    lobbyRegion: 'Semua',
    lobbyQuery: '',
    pickerOpen: false,
    pickerRegion: 'Semua',
    pickerQuery: '',
    selectedStopIdx: 0,
    activePlay: null,
    justCelebrated: null,
    celebrationModal: null, // { countryId, countryName, xp, rank }
    rouletteRunning: false,
    lockedNotice: '',
  };

  function getPool() {
    const raw = typeof getCatalog === 'function' ? getCatalog() : [];
    const source = Array.isArray(raw) && raw.length ? raw : fallbackCatalog;
    return source
      .filter(item => item?.id && ASIA_FACTS[item.id])
      .map(item => ({
        id: item.id,
        name: item.name,
        region: item.region || 'Asia',
        lon: item.lon,
        lat: item.lat,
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
      if (Array.isArray(data)) fallbackCatalog = data;
    } catch {
      catalogError = 'Gagal memuat katalog 48 negara Asia. Periksa koneksi lalu coba lagi.';
    } finally {
      catalogLoading = false;
      render();
    }
  }

  function ensureCountryCardData(countryId) {
    if (!countryId || cardDataCache.has(countryId)) return;
    cardDataCache.set(countryId, { loading: true, photos: [] });
    fetch(`/landing/profile/data/${countryId}.json`)
      .then(r => (r.ok ? r.json() : null))
      .then(card => {
        const photos = Array.isArray(card?.photos)
          ? card.photos.filter(p => typeof p?.src === 'string' && p.src.startsWith('/landing/profile/'))
          : [];
        cardDataCache.set(countryId, { loading: false, photos });
        if (state.countryId === countryId && state.screen === 'trail' && !state.activePlay) {
          render();
        }
      })
      .catch(() => {
        cardDataCache.set(countryId, { loading: false, photos: [] });
      });
  }

  function getStopPhotos(countryId) {
    if (COUNTRY_STOP_PHOTOS[countryId]) return COUNTRY_STOP_PHOTOS[countryId];
    const hero = getCountryPhoto(countryId);
    const cached = cardDataCache.get(countryId)?.photos || [];
    if (!cached.length) return [hero, hero, hero, hero, hero];
    return [
      hero,
      cached[0]?.src || hero,
      cached[1]?.src || cached[0]?.src || hero,
      cached[2]?.src || cached[0]?.src || hero,
      cached[3]?.src || cached[1]?.src || hero,
    ];
  }

  function buildCountryStops(country) {
    const fact = ASIA_FACTS[country.id];
    const photos = getStopPhotos(country.id);
    return [
      { idx: 0, id: 'map', num: '01', title: 'Mendarat di Peta', sub: `Temukan ${country.name} di Asia`, icon: SVG_PIN, photo: photos[0], xp: XP_PER_STOP },
      { idx: 1, id: 'greeting', num: '02', title: 'Studio Sapaan', sub: fact?.reading || 'Dengar & susun', icon: SVG_WAVE, photo: photos[1], xp: XP_PER_STOP },
      { idx: 2, id: 'etiquette', num: '03', title: 'Praktik Etika', sub: 'Simulasi tamu lokal', icon: SVG_HAND, photo: photos[2], xp: XP_PER_STOP },
      { idx: 3, id: 'geography', num: '04', title: `Jejak ${fact?.capital || country.name}`, sub: 'Landmark & wilayah', icon: SVG_COMPASS, photo: photos[3], xp: XP_PER_STOP },
      { idx: 4, id: 'boss', num: '05', title: 'Ujian Cap Paspor', sub: 'Tuntaskan 4 pos dulu', icon: SVG_STAMP, photo: photos[4], xp: XP_COUNTRY_BONUS },
    ];
  }

  function currentUserId() {
    return typeof getUserId === 'function' ? getUserId() : 'guest';
  }

  function getSummary() {
    const store = readQuestStore(currentUserId());
    return {
      completedToday: Math.min(DAILY_QUEST_GOAL, store.todayCompleted.length),
      totalMissions: DAILY_QUEST_GOAL,
      totalXp: store.totalXp,
    };
  }

  function getActiveCountry(pool) {
    return pool.find(c => c.id === state.countryId) || pool.find(c => c.id === 'JPN') || pool[0];
  }

  function getCountryStars(store, countryId) {
    const arr = Array.isArray(store.stars[countryId]) ? store.stars[countryId] : [];
    return [...new Set(arr.filter(n => Number.isInteger(n) && n >= 0 && n < 5))].sort((a, b) => a - b);
  }

  function isBossUnlocked(doneStars) {
    return [0, 1, 2, 3].every(i => doneStars.includes(i));
  }

  function getNextStopIdx(doneStars) {
    for (let i = 0; i < 4; i++) {
      if (!doneStars.includes(i)) return i;
    }
    return 4;
  }

  function selectCountry(countryId, pool) {
    if (!pool.some(c => c.id === countryId)) return;
    state.countryId = countryId;
    state.screen = 'trail';
    state.activePlay = null;
    state.justCelebrated = null;
    state.celebrationModal = null;
    state.lockedNotice = '';
    ensureCountryCardData(countryId);
    const store = readQuestStore(currentUserId());
    const done = getCountryStars(store, countryId);
    state.selectedStopIdx = getNextStopIdx(done);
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

    let awardedXp = 0;
    let isFullStamp = false;

    if (isNewStar && stopIdx < 4) {
      awardedXp += XP_PER_STOP;
    }

    if (stopIdx === 4 && isBossUnlocked(nextStars)) {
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
          missionId: `${country.id.toLowerCase()}-pos-${stopIdx + 1}`,
          title: isFullStamp ? `Stempel ${country.name}` : `${country.name} · Pos ${stopIdx + 1}`,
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
    state.justCelebrated = {
      stopIdx,
      countryName: country.name,
      countryId: country.id,
      starsCount: nextStars.length,
      xp: awardedXp,
      isFullStamp,
    };

    if (stopIdx === 4) {
      state.celebrationModal = {
        countryId: country.id,
        countryName: country.name,
        xp: awardedXp || XP_COUNTRY_BONUS,
        rank: COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, nextStars.length)],
        starsCount: nextStars.length,
      };
      sfx.stamp();
      render();
      return;
    }

    sfx.correct();
    if (continueNext && pool.length) {
      const targetNext = stopIdx + 1;
      if (targetNext < 4 || isBossUnlocked(nextStars)) {
        openStop(targetNext, country, pool);
        return;
      }
    }
    render();
  }

  function cleanupActiveMap() {
    if (activeMapCleanup) {
      try { activeMapCleanup(); } catch {}
      activeMapCleanup = null;
    }
    if (speakTimer) {
      clearTimeout(speakTimer);
      speakTimer = 0;
    }
  }

  // ---- Start Interactive Stage for Any of the 5 Stops ----
  function openStop(stopIdx, country, pool) {
    const store = readQuestStore(currentUserId());
    const doneStars = getCountryStars(store, country.id);
    if (stopIdx === 4 && !isBossUnlocked(doneStars)) {
      const remaining = [0, 1, 2, 3].filter(i => !doneStars.includes(i)).map(i => `Pos 0${i + 1}`);
      state.lockedNotice = `Selesaikan ${remaining.join(', ')} lebih dulu untuk membuka Ujian Cap Paspor!`;
      state.selectedStopIdx = remaining.length ? [0, 1, 2, 3].find(i => !doneStars.includes(i)) : 0;
      sfx.wrong();
      render();
      return;
    }

    cleanupActiveMap();
    state.justCelebrated = null;
    state.celebrationModal = null;
    state.lockedNotice = '';
    state.selectedStopIdx = stopIdx;
    const fact = ASIA_FACTS[country.id];
    const others = shuffle(pool.filter(c => c.id !== country.id && ASIA_FACTS[c.id]));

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
      state.activePlay = {
        stopIdx: 1,
        kind: 'greeting',
        phase: 'listen', // 'listen' -> 'assemble'
        options,
        picked: null,
        listenSolved: false,
        targetTiles,
        tileDeck,
        placedIds: [],
        assembleWrong: false,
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
        // Rapid 2-card Etika Stamp Check (Sopan ✓ vs Hindari ✕) for all other 41 countries
        const taboo = REALISTIC_TABOOS[country.id.charCodeAt(0) % REALISTIC_TABOOS.length];
        const cards = shuffle([
          {
            statement: trimSentence(fact.etiquette, 130),
            shouldDo: true,
            explain: `Benar! Di ${country.name}, sikap ini menunjukkan rasa hormat kepada tuan rumah.`,
          },
          {
            statement: taboo,
            shouldDo: false,
            explain: `Tepat untuk dihindari! Sebagai gantinya di ${country.name}: ${trimSentence(fact.etiquette, 96)}`,
          },
        ]);
        state.activePlay = {
          stopIdx: 2,
          kind: 'etiquette-judge',
          host: `Tuan Rumah · ${fact.capital}`,
          photo: getStopPhotos(country.id)[2],
          cards,
          cardIdx: 0,
          verdict: null,
          cardPassed: false,
          feedback: '',
          solved: false,
        };
      }
    } else if (stopIdx === 3) {
      // Beat 0: Real Visual Landmark Photo Matcher (if 3+ gallery photos cached) OR Capital
      const galleryPhotos = cardDataCache.get(country.id)?.photos || [];
      let beat0;
      if (galleryPhotos.length >= 3) {
        const pickedPhoto = galleryPhotos[0];
        const decoyPhotos = galleryPhotos.slice(1, 3);
        beat0 = {
          badge: 'RONDE 1 / 2 · KENALI LANDMARK',
          photo: pickedPhoto.src,
          title: `Lokasi ikonik ${country.name} manakah yang tampak pada foto ini?`,
          options: shuffle([
            { label: pickedPhoto.caption, correct: true },
            ...decoyPhotos.map(p => ({ label: p.caption, correct: false })),
          ]),
          factLine: `${pickedPhoto.caption}: ${trimSentence(pickedPhoto.alt || fact.summary, 110)}`,
        };
      } else {
        const decoyCap1 = ASIA_FACTS[others[0]?.id]?.capital || 'Manila';
        const decoyCap2 = ASIA_FACTS[others[1]?.id]?.capital || 'Astana';
        beat0 = {
          badge: 'RONDE 1 / 2 · IBU KOTA',
          photo: getStopPhotos(country.id)[3],
          title: `Di mana pusat pemerintahan ${country.name}?`,
          options: shuffle([
            { label: fact.capital, correct: true },
            { label: decoyCap1 !== fact.capital ? decoyCap1 : 'Tbilisi', correct: false },
            { label: decoyCap2 !== fact.capital && decoyCap2 !== decoyCap1 ? decoyCap2 : 'Muscat', correct: false },
          ]),
          factLine: `${fact.capital} adalah ibu kota resmi ${country.name} di kawasan ${country.region}.`,
        };
      }

      const neighborIds = (fact.neighbors || []).filter(id => pool.some(c => c.id === id));
      const realNeighbor = neighborIds.length ? pool.find(c => c.id === neighborIds[0]) : null;
      const farOnes = others.filter(c => !neighborIds.includes(c.id));
      const beat1 = realNeighbor
        ? {
            badge: 'RONDE 2 / 2 · KOMPAS TETANGGA',
            photo: getStopPhotos(country.id)[0],
            title: `Ibu kota ${country.name} adalah ${fact.capital}. Negara mana yang bertetangga dekat dengannya?`,
            options: shuffle([
              { label: realNeighbor.name, correct: true },
              { label: farOnes[0]?.name || 'Maladewa', correct: false },
              { label: farOnes[1]?.name || 'Siprus', correct: false },
            ]),
            factLine: `Tepat! ${realNeighbor.name} berada di jalur tetangga dekat ${country.name}.`,
          }
        : {
            badge: 'RONDE 2 / 2 · KAWASAN ASIA',
            photo: getStopPhotos(country.id)[0],
            title: `Di kawasan Asia manakah ${country.name} berada?`,
            options: shuffle([
              { label: country.region, correct: true },
              ...shuffle(REGION_FILTERS.filter(r => r !== 'Semua' && r !== country.region)).slice(0, 2).map(r => ({ label: r, correct: false })),
            ]),
            factLine: `Benar! ${country.name} merupakan bagian dari kawasan ${country.region}.`,
          };

      state.activePlay = {
        stopIdx: 3,
        kind: 'geography',
        beats: [beat0, beat1],
        beatIdx: 0,
        picked: null,
        beatPassed: false,
        feedback: '',
        solved: false,
      };
    } else {
      // Pos 5: Boss Passport Exam
      const bespokeBoss = BESPOKE_BOSS[country.id];
      if (bespokeBoss) {
        state.activePlay = {
          stopIdx: 4,
          kind: bespokeBoss.kind,
          scene: bespokeBoss,
          angle: 12,
          feedback: '',
          solved: false,
        };
      } else {
        const decoys = others.slice(0, 2).map(c => ASIA_FACTS[c.id]);
        const options = shuffle([
          {
            label: trimSentence(fact.summary, 112),
            correct: true,
            reaction: `Verifikasi lolos! Sekarang tekan stempel kayu di bawah untuk mencap paspor ${country.name}.`,
          },
          {
            label: trimSentence(decoys[0]?.summary || 'Negeri gurun salju di ujung utara kutub.', 112),
            correct: false,
            reaction: `Itu ciri khas ${others[0]?.name || 'negara lain'}! Coba cek lagi karakter ${country.name}.`,
          },
          {
            label: trimSentence(decoys[1]?.summary || 'Kepulauan karang terpencil di Samudra Pasifik.', 112),
            correct: false,
            reaction: `Bukan yang itu: kenali ciri geografis dan warisan budaya ${country.name}.`,
          },
        ]);
        state.activePlay = {
          stopIdx: 4,
          kind: 'boss-passport',
          host: `Petugas Paspor · ${fact.capital}`,
          photo: getStopPhotos(country.id)[4],
          prompt: `Verifikasi akhir sebelum cap paspor: manakah identitas asli ${country.name}?`,
          options,
          picked: null,
          verified: false,
          stamped: false,
          feedback: '',
          solved: false,
        };
      }
    }

    sfx.tick();
    render();
  }

  // ---- Build Smooth SVG Winding Path for the 5 Stops ----
  function buildTrailSvg(doneStars, activeIdx) {
    const pts = TRAIL_POINTS;
    let fullD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const midY = (a.y + b.y) / 2;
      fullD += ` C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
    }

    const reachedSegments = Math.max(0, Math.min(pts.length - 1, Math.max(doneStars.length, activeIdx)));
    let progD = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < reachedSegments; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const midY = (a.y + b.y) / 2;
      progD += ` C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
    }

    return `
      <svg class="qt-path-svg" viewBox="0 0 420 490" fill="none" aria-hidden="true">
        <path class="qt-path-base" d="${fullD}" />
        <path class="qt-path-dash" d="${fullD}" />
        ${reachedSegments > 0 ? `<path class="qt-path-done" d="${progD}" />` : ''}
      </svg>
    `;
  }

  // ---- Render Editorial Country Lobby (Zero AI Slop) ----
  function renderLobbyView(pool, store, todayDone) {
    const q = state.lobbyQuery.trim().toLowerCase();
    const atlasSelectedId = typeof getSelectedCountryId === 'function' ? getSelectedCountryId() : null;

    const startedCountries = pool
      .map(c => ({ country: c, stars: getCountryStars(store, c.id).length }))
      .filter(item => item.stars > 0)
      .sort((a, b) => b.stars - a.stars);

    const totalStarsEarned = pool.reduce((sum, c) => sum + getCountryStars(store, c.id).length, 0);
    const stampedCount = store.conquered.length;

    const filtered = pool.filter(c => {
      if (state.lobbyRegion !== 'Semua' && c.region !== state.lobbyRegion) return false;
      if (!q) return true;
      const fact = ASIA_FACTS[c.id];
      return c.name.toLowerCase().includes(q)
        || (fact?.capital || '').toLowerCase().includes(q)
        || (fact?.language || '').toLowerCase().includes(q)
        || c.region.toLowerCase().includes(q);
    });

    const showLead = !q && state.lobbyRegion === 'Semua';
    const leadCountry = showLead
      ? (pool.find(c => c.id === atlasSelectedId) || pool.find(c => c.id === 'JPN') || filtered[0])
      : null;
    const gridCountries = leadCountry
      ? filtered.filter(c => c.id !== leadCountry.id)
      : filtered;

    const renderLeadCard = c => {
      const fact = ASIA_FACTS[c.id];
      const stars = getCountryStars(store, c.id).length;
      const isStamped = store.conquered.includes(c.id) || stars === 5;
      const rankLabel = COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, stars)];
      return `
        <button type="button" class="qt-lead-card ${isStamped ? 'is-stamped' : ''}" data-qt-enter-country="${c.id}">
          <div class="qt-lead-media">
            <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="${escapeHtml(c.name)}" />
            ${isStamped
              ? `<span class="qt-badge-stamp">${SVG_CHECK} Tercap</span>`
              : stars > 0
                ? `<span class="qt-badge-prog">${stars}/5 Bintang</span>`
                : ''}
          </div>
          <div class="qt-lead-body">
            <span class="qt-lead-kicker">${escapeHtml(c.region)} · ${escapeHtml(fact?.capital || '')}</span>
            <h2>${escapeHtml(c.name)}</h2>
            <p class="qt-lead-desc">${escapeHtml(trimSentence(fact?.summary || '', 126))}</p>
            <div class="qt-lead-foot">
              <span class="qt-lead-status">${stars > 0 ? `${escapeHtml(rankLabel)} · ${stars}/5 Bintang` : `5 Pos Interaktif · ${escapeHtml(fact?.language || '')}`}</span>
              <span class="qt-lead-cta">Buka Jalur ${SVG_ARROW_R}</span>
            </div>
          </div>
        </button>
      `;
    };

    return `
      <div class="qt-lobby">
        <header class="qt-masthead">
          <div class="qt-masthead-left">
            <h1>Pilih tujuan ekspedisi</h1>
            <p class="qt-masthead-meta">
              <span><strong>${stampedCount}</strong>/48 negara tercap</span>
              <span class="qt-sep" aria-hidden="true">·</span>
              <span><strong>${totalStarsEarned}</strong> bintang</span>
              <span class="qt-sep" aria-hidden="true">·</span>
              <span>Stempel hari ini <strong>${todayDone}/${DAILY_QUEST_GOAL}</strong></span>
            </p>
          </div>
          <div class="qt-masthead-right">
            <button type="button" class="qt-roulette-editorial" data-qt-roulette>
              ${SVG_SHUFFLE}
              <span>Acak Negara</span>
            </button>
            <button type="button" class="qt-icon-btn" data-qt-mute aria-label="${sfx.isMuted() ? 'Nyalakan suara efek' : 'Matikan suara efek'}" title="${sfx.isMuted() ? 'Nyalakan suara' : 'Matikan suara'}">
              ${sfx.isMuted() ? SVG_SPEAKER_OFF : SVG_SPEAKER_ON}
            </button>
          </div>
        </header>

        ${startedCountries.length && !q && state.lobbyRegion === 'Semua' ? `
          <section class="qt-shelf" aria-label="Sedang dijalani">
            <span class="qt-shelf-label">Sedang dijalani</span>
            <div class="qt-shelf-row">
              ${startedCountries.slice(0, 5).map(({ country: c, stars }) => `
                <button type="button" class="qt-ticket ${stars === 5 ? 'is-done' : ''}" data-qt-enter-country="${c.id}">
                  <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="" width="34" height="34" />
                  <span class="qt-ticket-info">
                    <strong>${escapeHtml(c.name)}</strong>
                    <small>${stars === 5 ? 'Paspor tercap' : `${stars} dari 5 pos`}</small>
                  </span>
                  <span class="qt-ticket-bar" aria-hidden="true"><i style="width:${(stars / 5) * 100}%"></i></span>
                </button>
              `).join('')}
            </div>
          </section>
        ` : ''}

        <div class="qt-index-bar">
          <nav class="qt-region-tabs" role="tablist" aria-label="Filter kawasan Asia">
            ${REGION_FILTERS.map(reg => {
              const count = reg === 'Semua' ? pool.length : pool.filter(c => c.region === reg).length;
              return `
                <button type="button" class="qt-region-tab ${state.lobbyRegion === reg ? 'is-active' : ''}" data-qt-lobby-region="${escapeHtml(reg)}">
                  ${escapeHtml(reg === 'Semua' ? 'Semua' : reg.replace('Asia ', ''))}
                  <span>${count}</span>
                </button>
              `;
            }).join('')}
          </nav>
          <label class="qt-inline-search">
            ${SVG_SEARCH}
            <input type="search" value="${escapeHtml(state.lobbyQuery)}" placeholder="Saring negara..." data-qt-lobby-search autocomplete="off" />
          </label>
        </div>

        <div class="qt-atlas-grid">
          ${leadCountry ? renderLeadCard(leadCountry) : ''}
          ${gridCountries.length
            ? gridCountries.map(c => {
                const fact = ASIA_FACTS[c.id];
                const stars = getCountryStars(store, c.id).length;
                const isStamped = store.conquered.includes(c.id) || stars === 5;
                return `
                  <button type="button" class="qt-tile-country ${isStamped ? 'is-stamped' : ''}" data-qt-enter-country="${c.id}">
                    <div class="qt-tile-photo">
                      <img src="${escapeHtml(getCountryPhoto(c.id))}" alt="${escapeHtml(c.name)}" loading="lazy" />
                      ${isStamped
                        ? `<span class="qt-badge-stamp">${SVG_CHECK} Tercap</span>`
                        : stars > 0
                          ? `<span class="qt-badge-prog">${stars}/5</span>`
                          : ''}
                    </div>
                    <div class="qt-tile-copy">
                      <div class="qt-tile-top">
                        <h3>${escapeHtml(c.name)}</h3>
                        <span class="qt-tile-region">${escapeHtml(c.region.replace('Asia ', ''))}</span>
                      </div>
                      <p>${escapeHtml(fact?.capital || '')} · ${escapeHtml(fact?.language || '')}</p>
                      ${stars > 0 ? `
                        <div class="qt-tile-progress" aria-label="${stars} dari 5 bintang">
                          <span style="width:${(stars / 5) * 100}%"></span>
                        </div>
                      ` : ''}
                    </div>
                  </button>
                `;
              }).join('')
            : !leadCountry
              ? `<p class="qt-lobby-empty">Tidak ditemukan negara dengan kata kunci "${escapeHtml(state.lobbyQuery)}".</p>`
              : ''
          }
        </div>
      </div>
    `;
  }

  // ---- Render Trail Home View (Inside Selected Country) ----
  function renderTrailView(country, store) {
    const stops = buildCountryStops(country);
    const doneStars = getCountryStars(store, country.id);
    const starsCount = doneStars.length;
    const bossOpen = isBossUnlocked(doneStars);
    const isStamped = store.conquered.includes(country.id) || starsCount === 5;
    const rankLabel = COUNTRY_RANKS[Math.min(COUNTRY_RANKS.length - 1, starsCount)];
    const activeStop = stops[state.selectedStopIdx] || stops[0];
    const activeDone = doneStars.includes(activeStop.idx);
    const activeLocked = activeStop.idx === 4 && !bossOpen;
    const fact = ASIA_FACTS[country.id];

    const naraPt = TRAIL_POINTS[state.selectedStopIdx] || TRAIL_POINTS[0];
    const naraOnLeft = state.selectedStopIdx === 4 ? true : naraPt.x > 210;
    const naraMsg = state.lockedNotice
      ? state.lockedNotice
      : state.justCelebrated
        ? (state.justCelebrated.isFullStamp
            ? `Paspor ${country.name} tercap! +${state.justCelebrated.xp} XP.`
            : bossOpen && starsCount === 4
              ? `Semua 4 pos tuntas! Ujian Cap Paspor sekarang terbuka!`
              : `Bintang Pos 0${state.justCelebrated.stopIdx + 1} diraih! Lanjut ke ${activeStop.title}.`)
        : starsCount === 5
          ? `Kamu sudah jadi ${rankLabel} ${country.name}!`
          : `Siap di Pos ${activeStop.num}: ${activeStop.title}?`;

    return `
      <div class="qt-trail-layout">
        <div class="qt-country-banner">
          <div class="qt-banner-thumb">
            <img src="${escapeHtml(getCountryPhoto(country.id))}" alt="${escapeHtml(country.name)}" />
            ${isStamped ? `<span class="qt-banner-stamp" title="Paspor tercap">${SVG_CHECK}</span>` : ''}
          </div>
          <div class="qt-banner-info">
            <p class="qt-banner-rank">${escapeHtml(country.region)} · <strong>${escapeHtml(rankLabel)}</strong></p>
            <h1>Jelajah ${escapeHtml(country.name)}</h1>
            <div class="qt-stars-row" aria-label="${starsCount} dari 5 bintang">
              ${[0, 1, 2, 3, 4].map(i => `
                <span class="qt-star ${i < starsCount ? 'is-earned' : ''}">${i < starsCount ? SVG_STAR : SVG_STAR_OUTLINE}</span>
              `).join('')}
              <span class="qt-stars-num">${starsCount}/5 Bintang</span>
            </div>
          </div>
          ${typeof onOpenBasics === 'function' ? `
            <button type="button" class="qt-banner-basics" data-qt-basics="${country.id}">
              ${SVG_BOOK}
              <span>Dasar ${escapeHtml(country.name)}</span>
            </button>
          ` : ''}
        </div>

        <div class="qt-map-stage">
          ${buildTrailSvg(doneStars, state.selectedStopIdx)}

          <div class="qt-nara-companion ${naraOnLeft ? 'is-left' : 'is-right'}" style="left:${(naraPt.x / 420) * 100}%; top:${(naraPt.y / 490) * 100}%;">
            <img src="${isStamped ? '/landing/media/nara-stamp.webp' : '/landing/media/nara-map.webp'}" alt="Nara" width="46" height="46" />
            <div class="qt-nara-bubble">${escapeHtml(naraMsg)}</div>
          </div>

          ${stops.map((stop, idx) => {
            const pt = TRAIL_POINTS[idx];
            const isDone = doneStars.includes(idx);
            const isLocked = idx === 4 && !bossOpen;
            const isSelected = state.selectedStopIdx === idx;
            const sideClass = idx === 0
              ? 'label-left'
              : idx === 4
                ? 'label-right'
                : pt.x > 250
                  ? 'label-left'
                  : 'label-right';
            const subLabel = idx === 4
              ? (bossOpen ? 'Terbuka! Raih +60 XP' : `Butuh ${4 - doneStars.filter(n => n < 4).length} pos lagi`)
              : stop.sub;
            return `
              <button
                type="button"
                class="qt-node ${isDone ? 'is-done' : ''} ${isLocked ? 'is-locked' : ''} ${isSelected ? 'is-selected' : ''} ${sideClass}"
                style="left:${(pt.x / 420) * 100}%; top:${(pt.y / 490) * 100}%; --node-delay:${idx * 55}ms;"
                data-qt-node="${idx}"
                aria-label="Pos ${stop.num}: ${escapeHtml(stop.title)} (${isLocked ? 'Terkunci' : isDone ? 'Selesai' : 'Siap dimainkan'})"
              >
                <span class="qt-node-ring" aria-hidden="true"></span>
                <span class="qt-node-medal">
                  <img src="${escapeHtml(stop.photo)}" alt="" loading="lazy" />
                  <span class="qt-node-scrim"></span>
                  <span class="qt-node-icon">${isLocked ? SVG_LOCK : isDone ? SVG_CHECK : stop.icon}</span>
                </span>
                <span class="qt-node-badge">${isDone ? SVG_STAR : isLocked ? SVG_LOCK : stop.num}</span>
                <span class="qt-node-caption">
                  <strong>${escapeHtml(stop.title)}</strong>
                  <small>${escapeHtml(subLabel)}</small>
                </span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="qt-dock">
          <div class="qt-dock-meta">
            <span class="qt-dock-step">POS ${activeStop.num} · ${activeLocked ? 'TERKUNCI' : activeDone ? 'BINTANG DIRAIH' : `+${activeStop.xp} XP`}</span>
            <strong>${escapeHtml(activeStop.title)}</strong>
            <small>${escapeHtml(activeLocked ? 'Tuntaskan Pos 01 sampai Pos 04 untuk membuka Ujian Paspor' : `${activeStop.sub} · ${fact?.capital || country.name}`)}</small>
          </div>
          <div class="qt-dock-actions">
            <button type="button" class="qt-btn-primary" data-qt-play-stop="${activeStop.idx}" ${activeLocked ? 'disabled' : ''}>
              <span>${activeLocked ? 'Selesaikan 4 Pos Dulu' : activeDone ? `Ulangi Pos ${activeStop.num}` : `Mulai Pos ${activeStop.num}`}</span>
              ${activeLocked ? SVG_LOCK : SVG_ARROW_R}
            </button>
            ${starsCount === 5 ? `
              <button type="button" class="qt-btn-secondary" data-qt-roulette>
                ${SVG_SHUFFLE}
                <span>Negara Berikutnya</span>
              </button>
            ` : ''}
          </div>
        </div>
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
            <img src="${escapeHtml(getCountryPhoto(c.countryId))}" alt="${escapeHtml(c.countryName)}" />
            <div class="qt-stage-scrim"></div>
            <div class="qt-wax-seal" aria-label="Stempel tercap">
              <span>TERCAP</span>
              <small>+${c.xp} XP</small>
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
              ${[0, 1, 2, 3, 4].map(() => `<span class="qt-star is-earned">${SVG_STAR}</span>`).join('')}
              <strong>${c.starsCount}/5 Bintang Lengkap</strong>
            </div>
            <p class="qt-celebrate-copy">Semua 5 pos ekspedisi ${escapeHtml(c.countryName)} telah tuntas! Stempel dan +${c.xp} XP otomatis tercatat di paspormu.</p>
            <div class="qt-celebrate-actions">
              <button type="button" class="qt-btn-primary" data-qt-roulette>
                ${SVG_SHUFFLE}
                <span>Jelajah Negara Berikutnya</span>
              </button>
              <button type="button" class="qt-btn-secondary" data-qt-go-lobby>
                <span>Kembali ke 48 Negara</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---- Shared Post-Stop Action Footer (Continue Flow OR Back to Trail) ----
  function renderClaimFooter(stopIdx, country, customLabel = null) {
    const isBoss = stopIdx === 4;
    const label = customLabel || (isBoss ? `Cap Paspor ${country.name} (+${XP_COUNTRY_BONUS} XP)` : `Klaim & Lanjut Pos 0${stopIdx + 2}`);
    return `
      <div class="qt-stage-footer-row">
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

  // ---- Render Full-Stage Focused Interactive Play View ----
  function renderPlayView(country) {
    const play = state.activePlay;
    const fact = ASIA_FACTS[country.id];
    const stops = buildCountryStops(country);
    const stop = stops[play.stopIdx];
    let bodyHtml = '';

    if (play.kind === 'map') {
      const radarClass = play.solved ? 'is-good' : play.lastWrong ? 'is-warn' : 'is-idle';
      const radarInner = play.solved
        ? `<strong>Mendarat di ${escapeHtml(country.name)}!</strong> Ibu kota ${escapeHtml(fact.capital)}, kawasan ${escapeHtml(country.region)}.`
        : play.lastWrong
          ? `<span class="qt-radar-needle" style="transform:rotate(${play.lastWrong.bearing.angle}deg)" aria-hidden="true">${SVG_ARROW_R}</span>
             <span><strong>${escapeHtml(play.lastWrong.name)}</strong> belum tepat. Arahkan ke <strong>${escapeHtml(play.lastWrong.bearing.label)}</strong> (~${play.lastWrong.km.toLocaleString('id-ID')} km).</span>`
          : `Ketuk langsung lokasi <strong>${escapeHtml(country.name)}</strong> (${escapeHtml(country.region)}) pada peta Asia di bawah. Gunakan tombol + / - untuk negara pulau kecil.`;

      bodyHtml = `
        <div class="qt-stage-map">
          <div class="qt-stage-head-row">
            <div>
              <p class="qt-stage-eyebrow">POS 01 · KOMPAS PETA ASIA</p>
              <h2>Temukan ${escapeHtml(country.name)}</h2>
            </div>
            <div class="qt-stage-tools">
              <button type="button" class="qt-chip-btn" data-qt-map-zoom>Fokus ${escapeHtml(country.region)}</button>
              <button type="button" class="qt-chip-btn is-amber" data-qt-map-reveal ${play.attempts >= 2 && !play.solved ? '' : 'hidden'}>Tunjukkan Lokasi</button>
            </div>
          </div>
          <div class="qt-feedback ${radarClass}" data-qt-map-feedback>${radarInner}</div>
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
      const placedTiles = play.placedIds.map(id => play.tileDeck.find(t => t.id === id)).filter(Boolean);
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(stop.photo)}" alt="${escapeHtml(country.name)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(fact.capital)}, ${escapeHtml(country.name)}</span>
          </div>
          <div class="qt-stage-body">
            <div class="qt-phase-pills">
              <span class="qt-phase-pill ${play.phase === 'listen' ? 'is-now' : 'is-done'}">1. Dengar & Pahami</span>
              <span class="qt-phase-pill ${play.phase === 'assemble' ? 'is-now' : play.solved ? 'is-done' : ''}">2. Susun Sapaan</span>
            </div>

            <div class="qt-audio-hero ${play.speaking ? 'is-speaking' : ''}">
              <div class="qt-script-block">
                <strong class="qt-script-main">${escapeHtml(fact.script)}</strong>
                <span class="qt-script-read">${play.phase === 'listen' ? escapeHtml(fact.reading) : 'Susun pengucapan dari keping di bawah'}</span>
              </div>
              <div class="qt-audio-right">
                <div class="qt-eq-bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
                <div class="qt-audio-btns">
                  <button type="button" class="qt-audio-btn is-primary" data-qt-speak-rate="1">
                    ${SVG_PLAY}
                    <span>1.0x</span>
                  </button>
                  <button type="button" class="qt-audio-btn" data-qt-speak-rate="0.7">
                    <span>0.7x</span>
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
                <p class="qt-feedback is-good"><strong>Tepat!</strong> "${escapeHtml(fact.reading)}" berarti "${escapeHtml(fact.meaning)}". Sekarang coba susun ucapannya!</p>
                <div class="qt-stage-footer">
                  <button type="button" class="qt-btn-primary" data-qt-greeting-phase2>
                    <span>Lanjut Susun Sapaan</span>
                    ${SVG_ARROW_R}
                  </button>
                </div>
              ` : play.picked !== null ? `
                <p class="qt-feedback is-warn">Belum tepat, dengarkan lagi lalu pilih arti yang pas!</p>
              ` : ''}
            ` : `
              <p class="qt-stage-prompt">Ketuk keping kata secara berurutan untuk menyusun sapaan <strong>"${escapeHtml(fact.meaning)}"</strong>:</p>
              <div class="qt-tile-tray ${play.assembleWrong ? 'is-shake' : ''} ${play.solved ? 'is-good' : ''}" aria-label="Susunan sapaan">
                ${placedTiles.length
                  ? placedTiles.map(t => `
                      <button type="button" class="qt-tile is-placed" data-qt-tile-remove="${t.id}" ${play.solved ? 'disabled' : ''}>${escapeHtml(t.text)}</button>
                    `).join('')
                  : `<span class="qt-tile-placeholder">Ketuk keping di bawah untuk menyusun...</span>`
                }
              </div>
              <div class="qt-tile-bank">
                ${play.tileDeck.map(t => {
                  const used = play.placedIds.includes(t.id);
                  return `
                    <button type="button" class="qt-tile ${used ? 'is-used' : ''}" data-qt-tile-pick="${t.id}" ${used || play.solved ? 'disabled' : ''}>${escapeHtml(t.text)}</button>
                  `;
                }).join('')}
              </div>
              ${play.assembleWrong ? `<p class="qt-feedback is-warn">Urutannya belum pas (petunjuk: dengarkan lagi audio 0.7x). Ketuk keping untuk melepasnya!</p>` : ''}
              ${play.solved ? `
                <p class="qt-feedback is-good"><strong>Lancar!</strong> Susunan sapaan "${escapeHtml(play.targetTiles.join(' '))}" sudah benar!</p>
                <div class="qt-stage-footer">${renderClaimFooter(1, country)}</div>
              ` : ''}
            `}
          </div>
        </div>
      `;
    } else if (play.kind === 'chopsticks') {
      const s = play.scene;
      const pose = play.picked || 'idle';
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
          </div>
          <div class="qt-stage-body">
            <p class="qt-stage-eyebrow">POS 03 · PRAKTIK ETIKA MEJA (JEPANG)</p>
            <h2>${escapeHtml(s.prompt)}</h2>
            <div class="qt-tabletop" aria-hidden="true">
              <div class="qt-bowl"><span>Ramen</span></div>
              <div class="qt-hashioki"><span>Hashioki</span></div>
              <div class="qt-sticks is-pose-${pose}"><i></i><i></i></div>
            </div>
            <div class="qt-options-list">
              ${s.zones.map(z => {
                const isPicked = play.picked === z.id;
                const cls = isPicked ? (z.best ? 'is-good' : 'is-warn') : (play.solved && z.best ? 'is-good' : '');
                return `
                  <button type="button" class="qt-opt-btn ${cls}" data-qt-chopstick="${z.id}" ${play.solved ? 'disabled' : ''}>
                    <span><strong>${escapeHtml(z.label)}</strong><small>${escapeHtml(z.sub)}</small></span>
                  </button>
                `;
              }).join('')}
            </div>
            ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(2, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'cup-shake') {
      const s = play.scene;
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
          </div>
          <div class="qt-stage-body">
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
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(2, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'wai-height') {
      const s = play.scene;
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
          </div>
          <div class="qt-stage-body">
            <p class="qt-stage-eyebrow">POS 03 · PRAKTIK SALAM WAI</p>
            <h2>${escapeHtml(s.prompt)}</h2>
            <div class="qt-options-list">
              ${s.levels.map(lv => {
                const isPicked = play.picked === lv.id;
                const cls = isPicked ? (lv.best ? 'is-good' : 'is-warn') : (play.solved && lv.best ? 'is-good' : '');
                return `
                  <button type="button" class="qt-opt-btn ${cls}" data-qt-wai="${lv.id}" ${play.solved ? 'disabled' : ''}>
                    <span>${escapeHtml(lv.label)}</span>
                  </button>
                `;
              }).join('')}
            </div>
            ${play.feedback ? `<p class="qt-feedback ${play.solved ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(2, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'two-step-action') {
      const s = play.scene;
      const cur = s.steps[play.stepIdx];
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
          </div>
          <div class="qt-stage-body">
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
            ${play.stepPassed && !play.solved ? `
              <div class="qt-stage-footer">
                <button type="button" class="qt-btn-primary" data-qt-twostep-next>
                  <span>Lanjut Langkah 2 / 2</span>
                  ${SVG_ARROW_R}
                </button>
              </div>
            ` : ''}
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(2, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'etiquette-judge') {
      const cur = play.cards[play.cardIdx];
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(play.photo)}" alt="${escapeHtml(country.name)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(play.host)}</span>
          </div>
          <div class="qt-stage-body">
            <p class="qt-stage-eyebrow">POS 03 · UJI CEPAT ETIKA (${play.cardIdx + 1} / ${play.cards.length})</p>
            <div class="qt-judge-card ${play.verdict === 'right' ? 'is-good' : play.verdict === 'wrong' ? 'is-warn' : ''}">
              <p>${escapeHtml(cur.statement)}</p>
            </div>
            <div class="qt-judge-btns">
              <button type="button" class="qt-judge-btn is-do" data-qt-judge="do" ${play.cardPassed || play.solved ? 'disabled' : ''}>
                ${SVG_CHECK}
                <span>Sikap Santun (Lakukan)</span>
              </button>
              <button type="button" class="qt-judge-btn is-avoid" data-qt-judge="avoid" ${play.cardPassed || play.solved ? 'disabled' : ''}>
                ${SVG_CLOSE}
                <span>Kurang Tepat (Hindari)</span>
              </button>
            </div>
            ${play.feedback ? `<p class="qt-feedback ${play.solved || play.cardPassed ? 'is-good' : 'is-warn'}">${escapeHtml(play.feedback)}</p>` : ''}
            ${play.cardPassed && !play.solved ? `
              <div class="qt-stage-footer">
                <button type="button" class="qt-btn-primary" data-qt-judge-next>
                  <span>Kartu Situasi Berikutnya</span>
                  ${SVG_ARROW_R}
                </button>
              </div>
            ` : ''}
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(2, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'geography') {
      const beat = play.beats[play.beatIdx];
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(beat.photo || stop.photo)}" alt="${escapeHtml(country.name)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(country.name)} · ${escapeHtml(country.region)}</span>
          </div>
          <div class="qt-stage-body">
            <p class="qt-stage-eyebrow">POS 04 · ${escapeHtml(beat.badge)}</p>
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
            ${play.beatPassed && !play.solved ? `
              <div class="qt-stage-footer">
                <button type="button" class="qt-btn-primary" data-qt-geo-next>
                  <span>Lanjut Ronde 2 / 2</span>
                  ${SVG_ARROW_R}
                </button>
              </div>
            ` : ''}
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(3, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'bow') {
      const s = play.scene;
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(s.photo)}" alt="${escapeHtml(s.host)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(s.host)}</span>
          </div>
          <div class="qt-stage-body">
            <p class="qt-stage-eyebrow">POS 05 · UJIAN CAP PASPOR (OJIGI)</p>
            <h2>${escapeHtml(s.prompt)}</h2>
            <div class="qt-bow-box">
              <div class="qt-bow-figure" aria-hidden="true">
                <svg viewBox="0 0 120 110" width="110" height="100" fill="none">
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
            ${play.solved ? `<div class="qt-stage-footer">${renderClaimFooter(4, country)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (play.kind === 'boss-passport') {
      bodyHtml = `
        <div class="qt-stage-card">
          <div class="qt-stage-photo">
            <img src="${escapeHtml(play.photo)}" alt="${escapeHtml(country.name)}" />
            <div class="qt-stage-scrim"></div>
            <span class="qt-stage-tag">${escapeHtml(play.host)}</span>
          </div>
          <div class="qt-stage-body">
            <p class="qt-stage-eyebrow">POS 05 · UJIAN CAP PASPOR</p>
            ${!play.verified ? `
              <h2>${escapeHtml(play.prompt)}</h2>
              <div class="qt-options-list">
                ${play.options.map((opt, i) => {
                  const isPicked = play.picked === i;
                  const cls = isPicked ? (opt.correct ? 'is-good' : 'is-warn') : '';
                  return `
                    <button type="button" class="qt-opt-btn ${cls}" data-qt-boss-opt="${i}">
                      <span>${escapeHtml(opt.label)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${play.feedback ? `<p class="qt-feedback is-warn">${escapeHtml(play.feedback)}</p>` : ''}
            ` : `
              <div class="qt-stamp-pad">
                <p class="qt-feedback is-good">${escapeHtml(play.feedback)}</p>
                <button type="button" class="qt-stamp-press-btn ${play.stamped ? 'is-stamped' : ''}" data-qt-press-stamp>
                  <span class="qt-stamp-press-ring">${SVG_STAMP}</span>
                  <strong>${play.stamped ? `PASPOR ${escapeHtml(country.name.toUpperCase())} TERCAP!` : `TEKAN STEMPEL PASPOR ${escapeHtml(country.name.toUpperCase())}`}</strong>
                  <small>${play.stamped ? '+60 XP diraih!' : 'Ketuk untuk mencap stempel resmi (+60 XP)'}</small>
                </button>
              </div>
            `}
          </div>
        </div>
      `;
    }

    return `
      <div class="qt-play-shell">
        <div class="qt-play-topbar">
          <button type="button" class="qt-back-btn" data-qt-back-trail>
            ${SVG_BACK}
            <span>Kembali ke Jalur ${escapeHtml(country.name)}</span>
          </button>
          <span class="qt-play-step-pill">Pos ${stop.num} / 05</span>
        </div>
        ${bodyHtml}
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
              <p class="qt-picker-eyebrow">48 NEGARA ASIA · JALUR 5 POS PER NEGARA</p>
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
                      <span class="qt-country-stars ${starsCount === 5 ? 'is-full' : ''}">
                        ${SVG_STAR}
                        <span>${starsCount}/5</span>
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

  function mountPlayMap(country, pool) {
    const canvas = root.querySelector('#qt-play-map-canvas');
    if (!canvas) return;
    const byId = new Map(pool.map(c => [c.id, c]));
    let cancelled = false;
    let instance = null;

    function updateMapUi() {
      const play = state.activePlay;
      if (!play || play.kind !== 'map') return;
      const fact = ASIA_FACTS[country.id];
      const fbEl = root.querySelector('[data-qt-map-feedback]');
      if (fbEl) {
        if (play.solved) {
          fbEl.className = 'qt-feedback is-good';
          fbEl.innerHTML = `<strong>Mendarat di ${escapeHtml(country.name)}!</strong> Ibu kota ${escapeHtml(fact.capital)}, kawasan ${escapeHtml(country.region)}.`;
        } else if (play.lastWrong) {
          fbEl.className = 'qt-feedback is-warn';
          fbEl.innerHTML = `
            <span class="qt-radar-needle" style="transform:rotate(${play.lastWrong.bearing.angle}deg)" aria-hidden="true">${SVG_ARROW_R}</span>
            <span><strong>${escapeHtml(play.lastWrong.name)}</strong> belum tepat. Arahkan ke <strong>${escapeHtml(play.lastWrong.bearing.label)}</strong> (~${play.lastWrong.km.toLocaleString('id-ID')} km).</span>
          `;
        }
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
        if (pickedId === country.id) {
          play.solved = true;
          play.lastWrong = null;
          instance?.setActiveCountry?.(country.id);
          instance?.focusCountry?.(country.id);
          sfx.correct();
          updateMapUi();
          return;
        }
        const guessed = byId.get(pickedId);
        if (!guessed) return;
        play.attempts += 1;
        const km = haversineKm(guessed.lon, guessed.lat, country.lon, country.lat);
        const bearing = compassBearing(guessed.lon, guessed.lat, country.lon, country.lat);
        play.lastWrong = { name: guessed.name, km, bearing };
        instance?.setActiveCountry?.(pickedId);
        sfx.wrong();
        updateMapUi();
      },
    }).then(ctrl => {
      if (cancelled) {
        ctrl?.destroy?.();
        return;
      }
      instance = ctrl;
      if (state.activePlay?.solved) {
        instance.setActiveCountry?.(country.id);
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
      state.activePlay.solved = true;
      state.activePlay.lastWrong = null;
      instance?.setActiveCountry?.(country.id);
      instance?.focusCountry?.(country.id);
      sfx.correct();
      updateMapUi();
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
    const unfinished = pool.filter(c => getCountryStars(store, c.id).length < 5 && c.id !== state.countryId);
    const candidates = unfinished.length ? unfinished : pool.filter(c => c.id !== state.countryId);
    const target = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      state.rouletteRunning = false;
      selectCountry(target.id, pool);
      return;
    }

    const triggerEl = root.querySelector('.qt-country-trigger-name') || root.querySelector('.qt-roulette-editorial span');
    let step = 0;
    const total = 8;
    const tickStep = () => {
      step += 1;
      sfx.tick();
      const sample = candidates[Math.floor(Math.random() * candidates.length)];
      if (triggerEl && sample) triggerEl.textContent = sample.name;
      if (step < total) {
        window.setTimeout(tickStep, 55 + step * 14);
      } else {
        state.rouletteRunning = false;
        selectCountry(target.id, pool);
      }
    };
    tickStep();
  }

  function render() {
    cleanupActiveMap();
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
    if (state.screen === 'trail') ensureCountryCardData(country.id);
    const store = readQuestStore(currentUserId());
    const todayDone = Math.min(DAILY_QUEST_GOAL, store.todayCompleted.length);
    const starsCount = getCountryStars(store, country.id).length;
    const isLobby = state.screen === 'lobby' && !state.activePlay;

    root.innerHTML = `
      <div class="qt-shell">
        ${isLobby ? '' : `
          <header class="qt-bar">
            <div class="qt-bar-left">
              <button type="button" class="qt-back-lobby-btn" data-qt-go-lobby>
                ${SVG_BACK}
                <span>Semua Negara</span>
              </button>
              <button type="button" class="qt-country-trigger" data-qt-open-picker aria-haspopup="dialog" aria-expanded="${state.pickerOpen ? 'true' : 'false'}">
                <span class="qt-country-trigger-name">${escapeHtml(country.name)}</span>
                <span class="qt-trigger-stars">${SVG_STAR} ${starsCount}/5</span>
                ${SVG_CHEVRON}
              </button>
              <button type="button" class="qt-roulette-btn" data-qt-roulette title="Pilih negara acak">
                ${SVG_SHUFFLE}
                <span>Acak</span>
              </button>
            </div>
            <div class="qt-bar-right">
              <span class="qt-stamp-pill" title="Target harian stempel negara">
                Stempel <strong>${todayDone}/${DAILY_QUEST_GOAL}</strong>
              </span>
              <button type="button" class="qt-icon-btn" data-qt-mute aria-label="${sfx.isMuted() ? 'Nyalakan suara efek' : 'Matikan suara efek'}">
                ${sfx.isMuted() ? SVG_SPEAKER_OFF : SVG_SPEAKER_ON}
              </button>
            </div>
          </header>
        `}

        <div class="qt-main ${isLobby ? 'qt-main--lobby' : ''}">
          ${state.activePlay
            ? renderPlayView(country)
            : isLobby
              ? renderLobbyView(pool, store, todayDone)
              : renderTrailView(country, store)
          }
        </div>

        ${renderPicker(pool, store)}
        ${renderCelebrationModal()}
      </div>
    `;

    bindEvents(country, pool);
    if (state.activePlay?.kind === 'map') {
      mountPlayMap(country, pool);
    }
  }

  function bindEvents(country, pool) {
    const fact = ASIA_FACTS[country.id];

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

    root.querySelectorAll('[data-qt-enter-country]').forEach(btn => {
      btn.addEventListener('click', () => {
        sfx.tick();
        selectCountry(btn.dataset.qtEnterCountry, pool);
      });
    });

    root.querySelector('[data-qt-open-picker]')?.addEventListener('click', () => {
      sfx.tick();
      state.pickerOpen = true;
      render();
      root.querySelector('[data-qt-search]')?.focus();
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

    root.querySelector('[data-qt-mute]')?.addEventListener('click', () => {
      sfx.toggleMute();
      render();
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

    // Trail nodes
    root.querySelectorAll('[data-qt-node]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.qtNode);
        const store = readQuestStore(currentUserId());
        const doneStars = getCountryStars(store, country.id);
        if (idx === 4 && !isBossUnlocked(doneStars)) {
          openStop(4, country, pool); // triggers friendly lockedNotice + Nara bubble
          return;
        }
        state.lockedNotice = '';
        if (state.selectedStopIdx === idx) {
          openStop(idx, country, pool);
        } else {
          sfx.tick();
          state.selectedStopIdx = idx;
          state.justCelebrated = null;
          render();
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
        const voiceReady = hasSystemVoice(fact.lang);
        play.speaking = true;
        play.voiceFallbackNote = voiceReady
          ? ''
          : `Suara sistem untuk ${fact.language} belum terpasang. Ikuti panduan baca: "${fact.reading}".`;
        const heroEl = root.querySelector('.qt-audio-hero');
        heroEl?.classList.add('is-speaking');
        if (voiceReady) {
          playSpeechWithRate(fact.script, fact.lang || 'en-US', rate, speak);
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
          sfx.correct();
        } else {
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-greeting-phase2]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'greeting') return;
      play.phase = 'assemble';
      sfx.tick();
      render();
    });

    // Pos 2 Phase B: Interactive Tap-to-Build Greeting Tiles
    root.querySelectorAll('[data-qt-tile-pick]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || play.solved) return;
        const id = btn.dataset.qtTilePick;
        if (play.placedIds.includes(id)) return;
        play.placedIds.push(id);
        play.assembleWrong = false;
        sfx.snap();

        if (play.placedIds.length === play.targetTiles.length) {
          const built = play.placedIds.map(pid => play.tileDeck.find(t => t.id === pid)?.text || '');
          const isMatch = built.every((t, i) => t.toLowerCase() === play.targetTiles[i].toLowerCase());
          if (isMatch) {
            play.solved = true;
            sfx.correct();
          } else {
            play.assembleWrong = true;
            sfx.wrong();
          }
        }
        render();
      });
    });

    root.querySelectorAll('[data-qt-tile-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'greeting' || play.solved) return;
        const id = btn.dataset.qtTileRemove;
        play.placedIds = play.placedIds.filter(pid => pid !== id);
        play.assembleWrong = false;
        sfx.tick();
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
          sfx.correct();
        } else {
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
            sfx.correct();
          } else {
            play.feedback = `Goyangan ke-${play.shakes}: teruskan hingga 3 kali!`;
          }
        } else if (action === 'flip') {
          play.feedback = play.scene.reactionFlip;
          sfx.wrong();
        } else {
          play.feedback = play.scene.reactionLeft;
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
          sfx.correct();
        } else {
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
          sfx.correct();
          if (play.stepIdx + 1 >= play.scene.steps.length) play.solved = true;
          else play.stepPassed = true;
        } else {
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
      sfx.tick();
      render();
    });

    // Pos 3: Rapid Etiquette Judge (All other 41 countries)
    root.querySelectorAll('[data-qt-judge]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'etiquette-judge' || play.cardPassed || play.solved) return;
        const cur = play.cards[play.cardIdx];
        const guessedDo = btn.dataset.qtJudge === 'do';
        const correct = guessedDo === cur.shouldDo;
        play.verdict = correct ? 'right' : 'wrong';
        play.feedback = correct ? cur.explain : 'Kurang tepat, coba perhatikan lagi apakah sikap itu santun atau sebaiknya dihindari!';
        if (correct) {
          sfx.correct();
          if (play.cardIdx + 1 >= play.cards.length) play.solved = true;
          else play.cardPassed = true;
        } else {
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-judge-next]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'etiquette-judge') return;
      play.cardIdx += 1;
      play.verdict = null;
      play.cardPassed = false;
      play.feedback = '';
      sfx.tick();
      render();
    });

    // Pos 4: Geography & Landmark 2-beat
    root.querySelectorAll('[data-qt-geo-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'geography' || play.solved || play.beatPassed) return;
        const beat = play.beats[play.beatIdx];
        const idx = Number(btn.dataset.qtGeoOpt);
        play.picked = idx;
        if (beat.options[idx]?.correct) {
          play.feedback = beat.factLine;
          sfx.correct();
          if (play.beatIdx + 1 >= play.beats.length) play.solved = true;
          else play.beatPassed = true;
        } else {
          play.feedback = 'Belum tepat, coba pilih jawaban yang lain!';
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
        sfx.correct();
      } else if (play.angle < s.minAngle) {
        play.feedback = s.reactionLow;
        sfx.wrong();
      } else {
        play.feedback = s.reactionHigh;
        sfx.wrong();
      }
      render();
    });

    // Pos 5: Boss Passport Verification + Physical Stamp Press
    root.querySelectorAll('[data-qt-boss-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const play = state.activePlay;
        if (!play || play.kind !== 'boss-passport' || play.verified) return;
        const idx = Number(btn.dataset.qtBossOpt);
        const opt = play.options[idx];
        if (!opt) return;
        play.picked = idx;
        play.feedback = opt.reaction;
        if (opt.correct) {
          play.verified = true;
          sfx.correct();
        } else {
          sfx.wrong();
        }
        render();
      });
    });

    root.querySelector('[data-qt-press-stamp]')?.addEventListener('click', () => {
      const play = state.activePlay;
      if (!play || play.kind !== 'boss-passport' || play.stamped) return;
      play.stamped = true;
      play.solved = true;
      sfx.stamp();
      render();
      window.setTimeout(() => {
        completeStop(4, country, { continueNext: false, pool });
      }, 420);
    });
  }

  return {
    render,
    getSummary,
    destroy: cleanupActiveMap,
  };
}
