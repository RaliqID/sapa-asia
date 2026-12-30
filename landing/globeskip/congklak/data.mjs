export const CONGKLAK_META = {
  id: 'congklak-challenge',
  title: 'Congklak Challenge',
  shortTitle: 'Congklak',
  subtitle: 'Permainan papan tradisional Indonesia 7 x 7',
  description:
    'Mainkan congklak 14 lubang dan 2 lumbung dengan 98 biji. Sebar biji searah jarum jam, tangkap biji di lubang seberang, kumpulkan giliran ekstra, dan kalahkan AI atau teman di satu layar.',
  badge: '4 MODE · 3 TEMA',
  icon: 'congklak',
};

export const PITS_PER_SIDE = 7;
export const PIT_COUNT = 14;
export const INITIAL_SEEDS = 7;
export const TOTAL_SEEDS = 98;
export const STORE_COUNT = 2;

export const MODES = [
  {
    id: 'ai',
    label: 'Pemain vs AI',
    shortLabel: 'Vs AI',
    description: 'Tantang komputer dengan tiga tingkat kesulitan: Mudah, Sedang, atau Sulit.',
  },
  {
    id: 'local',
    label: 'Multiplayer Lokal',
    shortLabel: '2 Pemain',
    description: 'Dua pemain bergantian di satu perangkat dengan layar serah terima giliran.',
  },
  {
    id: 'practice',
    label: 'Latihan',
    shortLabel: 'Latihan',
    description: 'Bermain bebas melawan AI Mudah dengan petunjuk tanpa batas.',
  },
  {
    id: 'tutorial',
    label: 'Tutorial',
    shortLabel: 'Tutorial',
    description: 'Pelajari aturan congklak langkah demi langkah langsung di papan.',
  },
];

export const DIFFICULTIES = [
  { id: 'easy', label: 'Mudah', description: 'AI memilih langkah secara acak.' },
  { id: 'medium', label: 'Sedang', description: 'AI mengejar tangkapan dan giliran ekstra.' },
  { id: 'hard', label: 'Sulit', description: 'AI Minimax dengan pemangkasan alpha-beta.' },
];

export const SPEEDS = [
  { id: 'normal', label: 'Normal', dropMs: 120, aiDelayMs: 620, hint: 'Animasi standar.' },
  { id: 'fast', label: 'Cepat', dropMs: 55, aiDelayMs: 320, hint: 'Animasi dipercepat.' },
  { id: 'instant', label: 'Instan', dropMs: 0, aiDelayMs: 80, hint: 'Tanpa animasi biji.' },
];

export const SPEED_BY_ID = Object.fromEntries(SPEEDS.map((s) => [s.id, s]));

export const DIFFICULTY_BY_ID = Object.fromEntries(DIFFICULTIES.map((d) => [d.id, d]));

export const MODE_BY_ID = Object.fromEntries(MODES.map((m) => [m.id, m]));

export const THEMES = [
  {
    id: 'classic-wood',
    label: 'Kayu Klasik',
    description: 'Papan kayu hangat dengan biji krem, emas, dan hijau daun.',
    palette: {
      bgTop: '#f7ecd6',
      bgBottom: '#e8d3ad',
      bgGlow: '#fff8e8',
      bgPattern: 'rgba(150, 106, 58, 0.12)',
      boardTop: '#d59c5d',
      boardMid: '#b97a3e',
      boardBottom: '#8a5126',
      boardEdge: '#5a3116',
      boardRim: '#f2c78d',
      grain: 'rgba(90, 49, 22, 0.18)',
      grainLight: 'rgba(255, 226, 184, 0.22)',
      pitOuter: '#6b3d1e',
      pitRim: '#ecc086',
      pitInner: '#452510',
      storeOuter: '#5a3116',
      storeRim: '#f3cf9b',
      storeInner: '#42230f',
      seedColors: ['#f5d27a', '#d9a441', '#7fae62', '#c96a45', '#efe3c4'],
      seedShine: '#fff6de',
      seedOutline: '#5a3a1a',
      seedShadow: 'rgba(44, 24, 10, 0.28)',
      text: '#3a2210',
      textSoft: '#6b4a2a',
      accent: '#b5502c',
      accentSoft: '#e7b877',
      highlight: '#ffd35c',
      highlightSoft: 'rgba(255, 211, 92, 0.26)',
      legal: 'rgba(255, 247, 224, 0.42)',
      capture: '#d8552f',
      captureSoft: 'rgba(216, 85, 47, 0.22)',
      turn0: '#b5502c',
      turn1: '#3f6b4a',
      panel: '#fff8ea',
      panelBorder: '#8a5126',
      badgeBg: 'rgba(38, 21, 10, 0.78)',
      badgeText: '#fff4dc',
      shadow: 'rgba(74, 40, 18, 0.28)',
    },
  },
  {
    id: 'dark-mahogany',
    label: 'Mahoni Gelap',
    description: 'Papan mahoni pekat dengan aksen emas dan cahaya lilin.',
    palette: {
      bgTop: '#2c1a13',
      bgBottom: '#170d09',
      bgGlow: '#4a2a1c',
      bgPattern: 'rgba(232, 169, 74, 0.08)',
      boardTop: '#743a25',
      boardMid: '#5a2a1b',
      boardBottom: '#361710',
      boardEdge: '#1c0a06',
      boardRim: '#b06c46',
      grain: 'rgba(20, 8, 5, 0.34)',
      grainLight: 'rgba(214, 142, 92, 0.16)',
      pitOuter: '#2a110b',
      pitRim: '#c07a4d',
      pitInner: '#1a0906',
      storeOuter: '#240e08',
      storeRim: '#cf8a5c',
      storeInner: '#160705',
      seedColors: ['#f2c35b', '#e09a3e', '#a8c06a', '#e0704a', '#f5e7c8'],
      seedShine: '#fff1cf',
      seedOutline: '#2a1409',
      seedShadow: 'rgba(0, 0, 0, 0.42)',
      text: '#f7e7cc',
      textSoft: '#c9ad8a',
      accent: '#e8a94a',
      accentSoft: '#8f5636',
      highlight: '#ffcf5c',
      highlightSoft: 'rgba(255, 207, 92, 0.2)',
      legal: 'rgba(255, 226, 170, 0.18)',
      capture: '#ff7a52',
      captureSoft: 'rgba(255, 122, 82, 0.24)',
      turn0: '#e8a94a',
      turn1: '#8fbf7a',
      panel: '#2b1a13',
      panelBorder: '#8f5636',
      badgeBg: 'rgba(12, 5, 3, 0.82)',
      badgeText: '#f7e7cc',
      shadow: 'rgba(0, 0, 0, 0.45)',
    },
  },
  {
    id: 'natural-bamboo',
    label: 'Bambu Alami',
    description: 'Papan bambu terang dengan biji hijau zaitun dan tanah liat.',
    palette: {
      bgTop: '#f6f0dd',
      bgBottom: '#e6dcc0',
      bgGlow: '#fffdf2',
      bgPattern: 'rgba(111, 143, 74, 0.12)',
      boardTop: '#e4c88c',
      boardMid: '#d2b06a',
      boardBottom: '#b18c4a',
      boardEdge: '#7a5c2c',
      boardRim: '#f7e6b8',
      grain: 'rgba(122, 92, 44, 0.2)',
      grainLight: 'rgba(255, 248, 224, 0.26)',
      pitOuter: '#8a6a34',
      pitRim: '#f0d9a0',
      pitInner: '#6a4f24',
      storeOuter: '#7a5c2c',
      storeRim: '#f3e2b4',
      storeInner: '#5f4520',
      seedColors: ['#6f8f4a', '#c9a55a', '#e3d6b4', '#b9703f', '#8b5a2b'],
      seedShine: '#fffbe8',
      seedOutline: '#4a3416',
      seedShadow: 'rgba(60, 42, 16, 0.26)',
      text: '#3f321a',
      textSoft: '#6f5d35',
      accent: '#6f8f4a',
      accentSoft: '#cdb57e',
      highlight: '#ffcf5c',
      highlightSoft: 'rgba(255, 207, 92, 0.3)',
      legal: 'rgba(255, 252, 232, 0.5)',
      capture: '#b9703f',
      captureSoft: 'rgba(185, 112, 63, 0.22)',
      turn0: '#b9703f',
      turn1: '#5f7f3f',
      panel: '#fffaf0',
      panelBorder: '#7a5c2c',
      badgeBg: 'rgba(60, 42, 16, 0.8)',
      badgeText: '#fff8e4',
      shadow: 'rgba(74, 56, 24, 0.28)',
    },
  },
];

export const THEME_BY_ID = Object.fromEntries(THEMES.map((t) => [t.id, t]));

export function getTheme(id) {
  return THEME_BY_ID[id] || THEMES[0];
}

export const ACHIEVEMENTS = [
  {
    id: 'first-victory',
    title: 'Kemenangan Pertama',
    description: 'Raih kemenangan pertamamu melawan AI atau di mode Latihan.',
    icon: 'trophy',
  },
  {
    id: 'strategic-mind',
    title: 'Pikiran Strategis',
    description: 'Kalahkan AI tingkat Sulit dalam satu pertandingan penuh.',
    icon: 'sparkles',
  },
  {
    id: 'master-of-capture',
    title: 'Jago Menangkap',
    description: 'Lakukan 5 tangkapan atau lebih dalam satu pertandingan.',
    icon: 'target',
  },
  {
    id: 'never-give-up',
    title: 'Pantang Menyerah',
    description: 'Menang setelah sempat tertinggal 10 biji atau lebih di lumbung.',
    icon: 'rotateCcw',
  },
  {
    id: 'congklak-master',
    title: 'Master Congklak',
    description: 'Kalahkan AI Mudah, Sedang, dan Sulit, lalu kumpulkan 5 kemenangan melawan AI.',
    icon: 'award',
  },
];

export const ACHIEVEMENT_BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export const RULE_LINES = [
  'Papan congklak punya 14 lubang kecil (7 milik tiap pemain) dan 2 lumbung besar di kedua ujung. Setiap lubang dimulai dengan 7 biji, total 98 biji.',
  'Pemain memilih satu lubang miliknya yang berisi biji, lalu menyebar biji satu per satu searah jarum jam ke lubang berikutnya. Lumbung lawan dilewati.',
  'Biji terakhir yang jatuh di lumbung sendiri memberi giliran ekstra untuk melangkah lagi.',
  'Biji terakhir yang jatuh di lubang kosong milik sendiri akan menangkap biji di lubang seberang beserta biji terakhir itu ke lumbung sendiri.',
  'Biji terakhir yang jatuh di lubang yang sudah berisi membuat pemain mengambil semua biji di lubang itu dan melanjutkan penyebaran dari lubang berikutnya.',
  'Permainan berakhir saat salah satu sisi tidak punya biji di ketujuh lubangnya. Semua biji yang tersisa disapu ke lumbung pemiliknya, lalu lumbung terbanyak menang. Jika sama, hasilnya seri.',
];

export const CONTROL_LINES = [
  'Klik atau ketuk lubang di barismu untuk melangkah.',
  'Tombol angka 1 sampai 7 memilih lubang dari kiri ke kanan.',
  'Tombol Escape membuka atau menutup menu jeda saat bermain.',
];

export const CREDIT_LINES = [
  'Seni papan, biji, dan latar digambar langsung dengan Canvas 2D tanpa aset gambar pihak ketiga.',
  'Musik latar dan efek suara disintesis langsung dengan Web Audio API tanpa berkas audio pihak ketiga.',
  'Congklak adalah permainan tradisional Indonesia yang berada di domain publik. Kode, teks, dan tampilan Congklak Challenge dibuat khusus untuk Sapa Asia.',
];

export const TUTORIAL_STEPS = [
  {
    id: 'intro',
    title: 'Kenali Papan Congklak',
    body: 'Congklak dimainkan dua orang di papan 7 x 7. Baris bawah adalah milikmu, baris atas milik lawan. Lumbung kanan adalah lumbungmu, lumbung kiri milik lawan. Tujuanmu mengumpulkan lebih banyak biji di lumbungmu.',
    interactive: false,
    setup: null,
  },
  {
    id: 'sow',
    title: 'Menyebar Biji',
    body: 'Pilih lubang yang disorot. Tiga biji akan disebar satu per satu searah jarum jam: ke lubang di kanannya, lalu melompati lumbung lawan, dan berhenti di lubang lawan. Giliran lalu berpindah.',
    interactive: true,
    setup: {
      pits: [0, 0, 0, 0, 0, 3, 0, 0, 2, 2, 2, 2, 2, 2],
      stores: [0, 0],
      turn: 0,
    },
    targetPit: 5,
    afterText: 'Bagus. Biji terakhir jatuh di lubang kosong milik lawan, jadi giliran berpindah tanpa tangkapan.',
  },
  {
    id: 'extra',
    title: 'Giliran Ekstra',
    body: 'Sekarang pilih lubang yang disorot. Tujuh biji akan disebar ke enam lubang berikutnya dan biji terakhir mendarat di lumbungmu sendiri. Kamu mendapat giliran ekstra.',
    interactive: true,
    setup: {
      pits: [7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      stores: [0, 0],
      turn: 0,
    },
    targetPit: 0,
    afterText: 'Biji terakhir masuk lumbungmu. Karena itu kamu masih boleh melangkah lagi.',
  },
  {
    id: 'capture',
    title: 'Menangkap Biji Seberang',
    body: 'Pilih lubang yang disorot. Dua biji akan disebar ke lubang kosong milikmu sendiri, lalu biji terakhir dan semua biji di lubang seberangnya ikut masuk ke lumbungmu.',
    interactive: true,
    setup: {
      pits: [2, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 5, 1, 1],
      stores: [0, 0],
      turn: 0,
    },
    targetPit: 0,
    afterText: 'Enam biji masuk lumbungmu: satu biji terakhir ditambah lima biji dari lubang seberang.',
  },
  {
    id: 'finish',
    title: 'Akhir Permainan',
    body: 'Permainan selesai saat salah satu pemain tidak punya biji lagi di ketujuh lubangnya. Sisa biji di lubang lawan disapu ke lumbung pemiliknya. Pemain dengan lumbung terbanyak menang, dan jika jumlahnya sama hasilnya seri.',
    interactive: false,
    setup: null,
  },
];
