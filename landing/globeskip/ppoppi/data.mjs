export const PPOPPI_META = {
  id: 'ppoppi',
  title: 'PPOPPI',
  shortTitle: 'PPOPPI',
  subtitle: 'Ukir permen gula tradisional Korea dengan presisi jarum',
  description:
    'Ukir 10 bentuk permen dalgona di kedai jajanan Korea yang hangat. Tahan klik untuk mengukir, jaga kestabilan jarum, kendalikan retakan, dan raih 3 bintang di mode Klasik, Time Attack, serta Latihan.',
  badge: '3 MODE · 10 BENTUK',
  icon: 'ppoppi',
};

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const CANDY_CENTER = { x: 640, y: 388 };
export const CANDY_RADIUS = 178;
export const SHAPE_SCALE = 112;

export const PALETTE = {
  caramelBrown: '#C68B59',
  goldenSugar: '#E2A856',
  honeyBeige: '#F3D7A5',
  warmCream: '#FFF6E5',
  darkChocolate: '#4A2E1B',
  mutedRed: '#C84B31',
  softOrange: '#E07A38',
};

export const MODES = [
  {
    id: 'classic',
    label: 'Klasik',
    shortLabel: 'Klasik',
    description: 'Tujuh bentuk berurutan, makin rawan retak.',
  },
  {
    id: 'time-attack',
    label: 'Time Attack',
    shortLabel: 'Time Attack',
    description: '90 detik, ukir sebanyak mungkin.',
  },
  {
    id: 'practice',
    label: 'Latihan',
    shortLabel: 'Latihan',
    description: 'Bebas retak, pilih bentuk sendiri.',
  },
];

export const MODE_BY_ID = Object.fromEntries(MODES.map((m) => [m.id, m]));

export const DIFFICULTIES = [
  {
    id: 'easy',
    label: 'Mudah',
    lineWidth: 26,
    tolerance: 22,
    speedLimit: 720,
    speedPenalty: 0.45,
    crackCapacity: 135,
    offPathDamage: 16,
    parTimeSec: 28,
    scoreMultiplier: 1.0,
  },
  {
    id: 'medium',
    label: 'Sedang',
    lineWidth: 19,
    tolerance: 15,
    speedLimit: 540,
    speedPenalty: 0.85,
    crackCapacity: 100,
    offPathDamage: 24,
    parTimeSec: 24,
    scoreMultiplier: 1.15,
  },
  {
    id: 'hard',
    label: 'Sulit',
    lineWidth: 14,
    tolerance: 10.5,
    speedLimit: 400,
    speedPenalty: 1.3,
    crackCapacity: 75,
    offPathDamage: 34,
    parTimeSec: 20,
    scoreMultiplier: 1.3,
  },
];

export const DIFFICULTY_BY_ID = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d]));

export const SHAPES = [
  {
    id: 'triangle',
    name: 'Segitiga',
    tier: 1,
    unlockedByDefault: true,
    cost: 0,
    hint: 'Tiga sudut tajam. Perlambat jarum saat berbelok di puncak.',
    pointCount: 160,
  },
  {
    id: 'circle',
    name: 'Lingkaran',
    tier: 1,
    unlockedByDefault: true,
    cost: 0,
    hint: 'Lengkungan stabil tanpa sudut. Jaga kecepatan tetap halus.',
    pointCount: 168,
  },
  {
    id: 'star',
    name: 'Bintang',
    tier: 2,
    unlockedByDefault: true,
    cost: 0,
    hint: 'Lima ujung lancip bergantian. Lepas klik sejenak di sudut sempit.',
    pointCount: 200,
  },
  {
    id: 'heart',
    name: 'Hati',
    tier: 2,
    unlockedByDefault: true,
    cost: 0,
    hint: 'Lekukan atas simetris bertemu ujung bawah yang runcing.',
    pointCount: 184,
  },
  {
    id: 'umbrella',
    name: 'Payung',
    tier: 3,
    unlockedByDefault: false,
    cost: 120,
    unlockLevel: 3,
    hint: 'Kubah lengkung dengan gagang kait di bagian bawah.',
    pointCount: 210,
  },
  {
    id: 'flower',
    name: 'Bunga',
    tier: 3,
    unlockedByDefault: false,
    cost: 150,
    unlockLevel: 4,
    hint: 'Enam kelopak bulat yang butuh ritme berputar konsisten.',
    pointCount: 220,
  },
  {
    id: 'diamond',
    name: 'Berlian',
    tier: 2,
    unlockedByDefault: false,
    cost: 180,
    unlockLevel: 4,
    hint: 'Empat sisi miring simetris dengan sudut tajam atas-bawah.',
    pointCount: 164,
  },
  {
    id: 'crescent',
    name: 'Bulan Sabit',
    tier: 3,
    unlockedByDefault: false,
    cost: 220,
    unlockLevel: 5,
    hint: 'Dua busur melengkung yang bertemu di dua ujung tipis.',
    pointCount: 192,
  },
  {
    id: 'butterfly',
    name: 'Kupu-Kupu',
    tier: 4,
    unlockedByDefault: false,
    cost: 260,
    unlockLevel: 6,
    hint: 'Sayap ganda kiri-kanan berlekuk lembut dengan pinggang sempit.',
    pointCount: 228,
  },
  {
    id: 'cloud',
    name: 'Awan',
    tier: 4,
    unlockedByDefault: false,
    cost: 300,
    unlockLevel: 7,
    hint: 'Enam gundukan awan lembut berurutan di atas alas datar.',
    pointCount: 212,
  },
];

export const SHAPE_BY_ID = Object.fromEntries(SHAPES.map((s) => [s.id, s]));

export const CLASSIC_LEVELS = [
  {
    level: 1,
    title: 'Meja Hangat Pagi',
    shapeId: 'triangle',
    difficulty: 'easy',
    timeLimitSec: 55,
    rewardCoins: 60,
    description: 'Pemanasan tiga sisi lurus di atas gula karamel hangat.',
  },
  {
    level: 2,
    title: 'Putaran Manis',
    shapeId: 'circle',
    difficulty: 'easy',
    timeLimitSec: 50,
    rewardCoins: 75,
    description: 'Kendalikan lengkungan penuh tanpa tersendat.',
  },
  {
    level: 3,
    title: 'Cahaya Lima Sudut',
    shapeId: 'star',
    difficulty: 'medium',
    timeLimitSec: 55,
    rewardCoins: 95,
    unlocksShape: 'umbrella',
    description: 'Sepuluh garis berpotongan membentuk bintang klasik.',
  },
  {
    level: 4,
    title: 'Hati di Pasar Malam',
    shapeId: 'heart',
    difficulty: 'medium',
    timeLimitSec: 50,
    rewardCoins: 110,
    unlocksShape: 'flower',
    description: 'Ikuti lengkung atas ganda lalu tutup rapi di ujung lancip.',
  },
  {
    level: 5,
    title: 'Payung Hujan Senja',
    shapeId: 'umbrella',
    difficulty: 'medium',
    timeLimitSec: 55,
    rewardCoins: 135,
    unlocksShape: 'crescent',
    description: 'Ujian kestabilan sejati di kubah dan gagang tipis.',
  },
  {
    level: 6,
    title: 'Mekar Enam Kelopak',
    shapeId: 'flower',
    difficulty: 'hard',
    timeLimitSec: 55,
    rewardCoins: 165,
    unlocksShape: 'butterfly',
    description: 'Enam lengkungan rapat yang menuntut kesabaran tinggi.',
  },
  {
    level: 7,
    title: 'Mahkota Pengrajin',
    shapeId: 'butterfly',
    difficulty: 'hard',
    timeLimitSec: 60,
    rewardCoins: 220,
    unlocksShape: 'cloud',
    description: 'Ujian terakhir pengrajin dalgona: sayap simetris di atas permen tipis.',
  },
];

export const NEEDLE_SKINS = [
  {
    id: 'bamboo-pin',
    name: 'Jarum Bambu Hangat',
    cost: 0,
    description: 'Jarum ukir bambu ringan bawaan kedai.',
    bodyColor: '#D9A76A',
    tipColor: '#EFE4D4',
    accentColor: '#7A4924',
  },
  {
    id: 'brass-stylus',
    name: 'Pena Kuningan',
    cost: 90,
    description: 'Pegangan kuningan hangat dengan keseimbangan presisi.',
    bodyColor: '#D99B26',
    tipColor: '#FFF0C2',
    accentColor: '#5F3C13',
  },
  {
    id: 'steel-skewer',
    name: 'Tusuk Baja Halus',
    cost: 160,
    description: 'Jarum logam klasik kedai pinggir jalan Seoul.',
    bodyColor: '#9AA3AD',
    tipColor: '#F3F6FA',
    accentColor: '#4A2E1B',
  },
  {
    id: 'jade-pin',
    name: 'Jarum Giok Hangat',
    cost: 240,
    description: 'Batu giok hijau teduh dengan ujung ukir berlapis emas.',
    bodyColor: '#6E9A7A',
    tipColor: '#FBE6A2',
    accentColor: '#2F4A36',
  },
];

export const NEEDLE_SKIN_BY_ID = Object.fromEntries(NEEDLE_SKINS.map((s) => [s.id, s]));

export const TABLE_THEMES = [
  {
    id: 'warm-stall',
    name: 'Kedai Kayu Hangat',
    cost: 0,
    description: 'Meja kayu karamel klasik dengan lampu kedai sore.',
    woodTop: '#7D4E2D',
    woodMid: '#683E21',
    woodDark: '#4A2E1B',
    woodGrain: 'rgba(54, 30, 14, 0.28)',
    clothMain: '#F3D7A5',
    clothAccent: '#C84B31',
    trayRim: '#B98C57',
    trayBed: '#EFE0C6',
    candyBase: '#E2A856',
    candyMid: '#D08D42',
    candyRim: '#9C5B25',
    signBg: '#FFF6E5',
    signBorder: '#4A2E1B',
    ambientGlow: 'rgba(255, 214, 142, 0.22)',
  },
  {
    id: 'honey-hanok',
    name: 'Beranda Hanok Madu',
    cost: 120,
    description: 'Kayu cemara terang dengan alas kain linen krem.',
    woodTop: '#A47144',
    woodMid: '#8C5B32',
    woodDark: '#5D3A1E',
    woodGrain: 'rgba(74, 46, 27, 0.2)',
    clothMain: '#FFF6E5',
    clothAccent: '#E07A38',
    trayRim: '#C79B59',
    trayBed: '#F7ECD5',
    candyBase: '#E9B462',
    candyMid: '#D69546',
    candyRim: '#A5642B',
    signBg: '#FFF9EE',
    signBorder: '#5D3A1E',
    ambientGlow: 'rgba(255, 232, 180, 0.26)',
  },
  {
    id: 'night-lantern',
    name: 'Lentera Pasar Senja',
    cost: 200,
    description: 'Meja walnut gelap di bawah cahaya hangat lentera kertas.',
    woodTop: '#563624',
    woodMid: '#432819',
    woodDark: '#2B190E',
    woodGrain: 'rgba(22, 11, 5, 0.34)',
    clothMain: '#EAD0A3',
    clothAccent: '#B5402A',
    trayRim: '#A47746',
    trayBed: '#E4D1B3',
    candyBase: '#DF9F4B',
    candyMid: '#C78033',
    candyRim: '#8D4E1D',
    signBg: '#F9EAD2',
    signBorder: '#3B2314',
    ambientGlow: 'rgba(244, 168, 86, 0.26)',
  },
];

export const TABLE_THEME_BY_ID = Object.fromEntries(TABLE_THEMES.map((t) => [t.id, t]));

export const ACHIEVEMENTS = [
  {
    id: 'first-carve',
    title: 'Ukiran Pertama',
    description: 'Berhasil memisahkan permen dalgona pertama tanpa pecah.',
  },
  {
    id: 'flawless-100',
    title: 'Tangan Selembut Sutra',
    description: 'Selesaikan satu ukiran dengan integritas 100%.',
  },
  {
    id: 'three-stars',
    title: 'Bintang Tiga Kedai',
    description: 'Raih 3 bintang di mode Klasik.',
  },
  {
    id: 'classic-master',
    title: 'Pengrajin Dalgona',
    description: 'Selesaikan ketujuh tahap Klasik.',
  },
  {
    id: 'speed-carver',
    title: 'Ritme Kilat',
    description: 'Selesaikan 3 permen atau lebih dalam satu sesi Time Attack.',
  },
  {
    id: 'shape-collector',
    title: 'Kolektor 10 Cetakan',
    description: 'Buka seluruh 10 bentuk permen dalgona.',
  },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export const SCORE_CONFIG = {
  baseSuccess: 1000,
  maxAccuracyBonus: 500,
  maxIntegrityBonus: 300,
  maxTimeBonus: 200,
  mistakePenalty: 45,
  starThresholds: {
    three: 1720,
    two: 1380,
  },
};

export const TUTORIAL_STEPS = [
  {
    step: 1,
    title: 'Tahan lalu ukir',
    body: 'Tekan titik awal, tahan, dan geser mengikuti garis cetakan.',
  },
  {
    step: 2,
    title: 'Lepas untuk jeda',
    body: 'Progres aman. Tekan lagi di titik akhir untuk lanjut.',
  },
  {
    step: 3,
    title: 'Ikuti berurutan',
    body: 'Melompati jalur ditolak. Kembali ke garis terakhir.',
  },
  {
    step: 4,
    title: 'Jaga integritas',
    body: 'Terlalu cepat atau keluar jalur bikin retak. 0% berarti pecah.',
  },
];

export const CONTROL_LINES = [
  'Tahan klik atau sentuh: ukir garis.',
  'Lepas: jeda aman.',
  'Spasi / Esc: jeda. R: ulang latihan.',
];

export const RULE_LINES = [
  'Ukir tiap bentuk berurutan sampai tertutup.',
  'Keluar jalur atau terlalu cepat mengurangi integritas.',
  'Integritas 0% berarti permen pecah.',
];

export const CREDIT_LINES = [
  'Visual kedai & 10 cetakan vektor digambar prosedural di Canvas 2D.',
  'Musik dan 12 efek suara disintesis via WebAudio API.',
  'Font lokal DM Sans dan Instrument Serif.',
];
