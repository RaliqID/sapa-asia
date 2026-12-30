export const CHESS_META = Object.freeze({
  id: 'grandmate-chess',
  title: 'Grandmate Chess',
  shortTitle: 'Catur',
  subtitle: 'Catur klasik 8 × 8 · 7 kepribadian bot',
  description:
    'Main catur klasik 8 × 8 melawan 7 kepribadian bot Grandmate bergaya unik, mode 2 pemain lokal, atau 6 teka-teki taktik warisan Asia dari Chaturanga hingga Catur.',
  badge: '8 × 8 · 7 BOT & PUZZLE',
  originRegion: 'South Asia',
});

export const MODES = Object.freeze([
  { id: 'bot', label: 'Lawan Bot', desc: 'Tantang 7 kepribadian bot Grandmate' },
  { id: 'local', label: '2 Pemain', desc: 'Main bergantian di satu layar' },
  { id: 'puzzles', label: 'Teka-teki', desc: '6 taktik mat warisan catur Asia' },
]);

export const TIME_CONTROLS = Object.freeze([
  { id: 'none', label: 'Santai', initialSec: 0, incSec: 0 },
  { id: '3+2', label: '3+2', initialSec: 180, incSec: 2 },
  { id: '5+0', label: '5+0', initialSec: 300, incSec: 0 },
  { id: '10+0', label: '10+0', initialSec: 600, incSec: 0 },
]);

export const BOARD_THEMES = Object.freeze([
  {
    id: 'classic-walnut',
    label: 'Kenari Klasik',
    light: '#efe2c7',
    dark: '#7c5335',
    border: '#4f321e',
    lastLight: '#e6d37f',
    lastDark: '#a78c3a',
  },
  {
    id: 'emerald-atlas',
    label: 'Zamrud Atlas',
    light: '#e4ede5',
    dark: '#2c5e49',
    border: '#17382b',
    lastLight: '#d9d884',
    lastDark: '#6b944f',
  },
  {
    id: 'slate-ivory',
    label: 'Batu Gading',
    light: '#eeece5',
    dark: '#4d606c',
    border: '#2d3a42',
    lastLight: '#d7d294',
    lastDark: '#6e8064',
  },
]);

export const STYLE_KEYS = Object.freeze([
  'aggression',
  'positionalPreference',
  'tacticalPreference',
  'riskTolerance',
  'endgamePreference',
  'initiativePreference',
  'simplificationPreference',
]);

export const BOT_PROFILES = Object.freeze([
  {
    id: 'bot-19',
    displayName: 'The Apprentice',
    styleTag: 'Dasar',
    strengthBand: 'beginner',
    depth: 1,
    randomness: 110,
    sigil: 'A',
    accent: '#3e7a5a',
    summary: 'Lawan belajar yang pemaaf; mengembangkan bidak dan menukar saat masuk akal.',
    strengths: 'Pemaaf untuk pemula dan ideal untuk berlatih bukaan serta pengamanan raja.',
    weakness: 'Kadang melewatkan taktik dua langkah atau meninggalkan bidak kurang terjaga.',
    style: Object.freeze({
      aggression: 0.25,
      positionalPreference: 0.7,
      tacticalPreference: 0.3,
      riskTolerance: 0.25,
      endgamePreference: 0.8,
      initiativePreference: 0.3,
      simplificationPreference: 0.85,
    }),
  },
  {
    id: 'bot-01',
    displayName: 'The Converter',
    styleTag: 'Posisional',
    strengthBand: 'elite-target',
    depth: 2,
    randomness: 28,
    sigil: 'C',
    accent: '#234f3d',
    summary: 'Posisional sabar; menyederhanakan saat unggul dan mengonversi endgame.',
    strengths: 'Kuat di posisi tenang dan endgame; sabar menumpuk keunggulan kecil.',
    weakness: 'Jarang mengejar taktik cepat sehingga memberi waktu untuk bertahan.',
    style: Object.freeze({
      aggression: 0.38,
      positionalPreference: 0.92,
      tacticalPreference: 0.58,
      riskTolerance: 0.32,
      endgamePreference: 0.92,
      initiativePreference: 0.55,
      simplificationPreference: 0.65,
    }),
  },
  {
    id: 'bot-05',
    displayName: 'The Precisionist',
    styleTag: 'Presisi',
    strengthBand: 'elite-target',
    depth: 3,
    randomness: 12,
    sigil: 'P',
    accent: '#38576b',
    summary: 'Memilih garis jelas dan rendah risiko; konversi akurat.',
    strengths: 'Jarang memberi celah dan konsisten mencari langkah paling aman serta akurat.',
    weakness: 'Kurang menyukai posisi liar atau pengorbanan berisiko tinggi.',
    style: Object.freeze({
      aggression: 0.46,
      positionalPreference: 0.86,
      tacticalPreference: 0.76,
      riskTolerance: 0.22,
      endgamePreference: 0.7,
      initiativePreference: 0.58,
      simplificationPreference: 0.62,
    }),
  },
  {
    id: 'bot-03',
    displayName: 'The Initiative',
    styleTag: 'Inisiatif',
    strengthBand: 'elite-target',
    depth: 2,
    randomness: 24,
    sigil: 'I',
    accent: '#9e6b1e',
    summary: 'Bermain untuk aktivitas dan inisiatif sejak awal; membuat lawan bereaksi.',
    strengths: 'Terus menekan dengan perkembangan cepat dan ancaman aktif.',
    weakness: 'Bisa mendorong aktivitas berlebihan bila serangan berhasil diredam.',
    style: Object.freeze({
      aggression: 0.8,
      positionalPreference: 0.52,
      tacticalPreference: 0.7,
      riskTolerance: 0.7,
      endgamePreference: 0.35,
      initiativePreference: 0.95,
      simplificationPreference: 0.28,
    }),
  },
  {
    id: 'bot-02',
    displayName: 'The Tactician',
    styleTag: 'Taktikal',
    strengthBand: 'elite-target',
    depth: 3,
    randomness: 18,
    sigil: 'T',
    accent: '#8a3e28',
    summary: 'Mencari garis paksa dan komplikasi; menjaga ketegangan di papan.',
    strengths: 'Tajam saat papan terbuka dan cermat membaca urutan pertukaran paksa.',
    weakness: 'Kadang menolak penyederhanaan meski posisi sudah unggul.',
    style: Object.freeze({
      aggression: 0.66,
      positionalPreference: 0.42,
      tacticalPreference: 0.95,
      riskTolerance: 0.68,
      endgamePreference: 0.45,
      initiativePreference: 0.72,
      simplificationPreference: 0.22,
    }),
  },
  {
    id: 'bot-04',
    displayName: 'The Magician',
    styleTag: 'Kreatif',
    strengthBand: 'elite-target',
    depth: 2,
    randomness: 44,
    sigil: 'M',
    accent: '#6b3e5e',
    summary: 'Mencoba langkah aktif dan tajam dengan variasi tak terduga.',
    strengths: 'Berani membuka garis dinamis dan menciptakan permainan tak monoton.',
    weakness: 'Toleransi risiko tinggi terkadang membuka celah balik.',
    style: Object.freeze({
      aggression: 0.82,
      positionalPreference: 0.3,
      tacticalPreference: 0.88,
      riskTolerance: 0.92,
      endgamePreference: 0.28,
      initiativePreference: 0.9,
      simplificationPreference: 0.18,
    }),
  },
  {
    id: 'bot-06',
    displayName: 'The Attacker',
    styleTag: 'Menyerang',
    strengthBand: 'elite-target',
    depth: 3,
    randomness: 20,
    sigil: 'K',
    accent: '#8f2626',
    summary: 'Mengarahkan bidak ke raja lawan dan mendorong serangan langsung.',
    strengths: 'Cepat membangun tekanan langsung ke pertahanan raja lawan.',
    weakness: 'Bila serangan mentok, struktur sendiri bisa tertinggal perkembangannya.',
    style: Object.freeze({
      aggression: 0.97,
      positionalPreference: 0.28,
      tacticalPreference: 0.84,
      riskTolerance: 0.72,
      endgamePreference: 0.3,
      initiativePreference: 0.8,
      simplificationPreference: 0.15,
    }),
  },
]);

export const ASIAN_CHESS_HERITAGE = Object.freeze([
  { region: 'India (abad ke-6)', name: 'Chaturanga', note: 'Cikal bakal catur modern dengan 4 cabang pasukan: infanteri, kavaleri, gajah, dan kereta perang.' },
  { region: 'Persia (abad ke-7)', name: 'Shatranj', note: 'Melahirkan istilah "Shah Mat" (raja tak berdaya) yang berevolusi menjadi skakmat.' },
  { region: 'Tiongkok', name: 'Xiangqi', note: 'Dimainkan di persimpangan garis dengan sungai pemisah dan benteng meriam.' },
  { region: 'Jepang', name: 'Shogi', note: 'Bidak lawan yang ditangkap dapat diturunkan kembali ke papan sebagai sekutu.' },
  { region: 'Thailand', name: 'Makruk', note: 'Kerabat terdekat Chaturanga yang masih aktif dimainkan di Asia Tenggara.' },
  { region: 'Nusantara', name: 'Catur', note: 'Diserap melalui jalur perdagangan India-Persia-Melayu dan berkembang menjadi olahraga rakyat.' },
]);

export const ASIAN_PUZZLES = Object.freeze([
  {
    id: 'pz-chaturanga',
    title: 'Gerbang Chaturanga',
    origin: 'India',
    countryCode: 'IND',
    prompt: 'Putih melangkah. Temukan skakmat 1 langkah (mate in 1).',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['e1e8'],
    hint: 'Arahkan benteng ke baris belakang untuk menjebak raja hitam.',
  },
  {
    id: 'pz-shatranj',
    title: 'Shah Mat Samarkand',
    origin: 'Uzbekistan',
    countryCode: 'UZB',
    prompt: 'Putih melangkah. Selesaikan serangan ratu dan gajah dalam 1 langkah.',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['h5f7'],
    hint: 'Titik lemah f7 hanya dijaga oleh raja hitam.',
  },
  {
    id: 'pz-backrank',
    title: 'Koridor Kyoto',
    origin: 'Jepang',
    countryCode: 'JPN',
    prompt: 'Putih melangkah. Eksploitasi kelemahan baris belakang dalam 1 langkah.',
    fen: '3r2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
    solution: ['d2d8'],
    hint: 'Gunakan ratu dengan dukungan benteng di jalur d untuk memukul d8.',
  },
  {
    id: 'pz-smother',
    title: 'Langkah Kuda Persia',
    origin: 'Iran',
    countryCode: 'IRN',
    prompt: 'Putih melangkah. Berikan skakmat sesak (smothered mate) dengan kuda.',
    fen: '6rk/6pp/8/4N3/8/8/5PPP/6K1 w - - 0 1',
    solution: ['e5f7'],
    hint: 'Lompatkan kuda ke petak yang mengurung raja hitam di balik bidaknya sendiri.',
  },
  {
    id: 'pz-queen-mate',
    title: 'Taktik Catur Nusantara',
    origin: 'Indonesia',
    countryCode: 'IDN',
    prompt: 'Putih melangkah. Ratu dan raja bekerja sama untuk skakmat 1 langkah.',
    fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    solution: ['f7g7', 'f7h7', 'f7e8', 'f7f8'],
    hint: 'Dekatkan ratu ke raja hitam sambil tetap dilindungi raja putih.',
  },
  {
    id: 'pz-arabian',
    title: 'Sudut Baghdad',
    origin: 'Irak',
    countryCode: 'IRQ',
    prompt: 'Putih melangkah. Kombinasi klasik benteng dan kuda (Arabian Mate).',
    fen: '7k/8/5N2/8/8/8/7R/6K1 w - - 0 1',
    solution: ['h2h7'],
    hint: 'Dorong benteng ke h7 di bawah perlindungan kuda f6.',
  },
]);

export const ACHIEVEMENTS = Object.freeze([
  { id: 'first-win', title: 'Kemenangan Pertama', desc: 'Menangkan 1 pertandingan melawan bot Grandmate.' },
  { id: 'beat-elite', title: 'Penakluk Master', desc: 'Kalahkan salah satu bot tingkat Elite Target.' },
  { id: 'checkmate-3', title: 'Tiga Skakmat', desc: 'Raih total 3 kemenangan dengan skakmat.' },
  { id: 'puzzle-ace', title: 'Ahli Taktik Asia', desc: 'Selesaikan seluruh teka-teki taktik warisan Asia.' },
  { id: 'promotion-master', title: 'Mahkota Pion', desc: 'Promosikan pion menjadi perwira dalam pertandingan.' },
]);

export function getBotProfile(id) {
  return BOT_PROFILES.find((b) => b.id === id) || BOT_PROFILES[0];
}

export function getBoardTheme(id) {
  return BOARD_THEMES.find((t) => t.id === id) || BOARD_THEMES[0];
}

export function getTimeControl(id) {
  return TIME_CONTROLS.find((t) => t.id === id) || TIME_CONTROLS[0];
}
