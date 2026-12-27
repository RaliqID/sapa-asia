import { ASIA_FACTS } from '../asia-facts.mjs';

export const KITCHEN_RECIPES = [
  {
    id: 'JPN',
    country: 'Jepang',
    stallName: 'Kedai Ramen Kyoto',
    dish: 'Shoyu Ramen Hangat',
    guest: 'Pak Kenji · Pengrajin Kayu',
    request: 'Buatkan Shoyu Ramen dengan kaldu kecap gurih, mi kenyal, telur ajitama, dan taruh sumpit dengan sopan.',
    steps: [
      {
        label: '1. Pilih Dasar Mangkuk',
        options: [
          { id: 'mi', label: 'Mi Ramen Gandum', ok: true, color: 0xebd18c },
          { id: 'ketan', label: 'Beras Ketan Manis', ok: false, color: 0xf4efe1 },
        ],
      },
      {
        label: '2. Pilih Kuah & Bumbu',
        options: [
          { id: 'shoyu', label: 'Kaldu Shoyu & Dashi', ok: true, color: 0x874e26 },
          { id: 'santan', label: 'Kuah Santan Kental', ok: false, color: 0xebe5ce },
        ],
      },
      {
        label: '3. Lengkapi Topping & Etiket Sumpit',
        options: [
          { id: 'rest', label: 'Telur Ajitama + Sumpit sejajar di tatakan', ok: true, color: 0xf0a647 },
          { id: 'stick', label: 'Telur Ajitama + Sumpit ditancap berdiri di mangkuk', ok: false, color: 0x9b3a32 },
        ],
      },
    ],
    etiquetteNote: 'Di Jepang, menancapkan sumpit tegak di nasi/mangkuk dihindari karena menyerupai ritual duka. Letakkan sejajar di tatakan.',
  },
  {
    id: 'IDN',
    country: 'Indonesia',
    stallName: 'Warung Jamuan Nusantara',
    dish: 'Nasi Kuning & Teh Hangat',
    guest: 'Ibu Sari · Pembatik Yogyakarta',
    request: 'Siapkan sajian nasi kuning harum, lauk rendang rempah, dan serahkan gelas teh memakai tangan yang sopan.',
    steps: [
      {
        label: '1. Pilih Dasar Piring',
        options: [
          { id: 'nasi', label: 'Nasi Kuning Kunyit & Pandan', ok: true, color: 0xe6b83f },
          { id: 'pasta', label: 'Makaroni Krim', ok: false, color: 0xf1e7c9 },
        ],
      },
      {
        label: '2. Pilih Lauk Nusantara',
        options: [
          { id: 'rendang', label: 'Rendang Rempah & Sambal', ok: true, color: 0x6f321c },
          { id: 'keju', label: 'Saus Keju Cair', ok: false, color: 0xf0c954 },
        ],
      },
      {
        label: '3. Etiket Menyajikan Jamuan',
        options: [
          { id: 'right', label: 'Serahkan memakai tangan kanan sambil tersenyum', ok: true, color: 0x3b805b },
          { id: 'left', label: 'Sodorkan cepat memakai tangan kiri saja', ok: false, color: 0x9b3a32 },
        ],
      },
    ],
    etiquetteNote: 'Di Nusantara, memberi dan menerima makanan atau minuman dengan tangan kanan adalah tanda hormat kepada tamu.',
  },
  {
    id: 'KOR',
    country: 'Korea Selatan',
    stallName: 'Dapur Hanok Seoul',
    dish: 'Bibimbap Mangkuk Batu',
    guest: 'Nenek Min · Warga Bukchon',
    request: 'Susun nasi hangat, sayuran namul warna-warni, saus gochujang, dan serahkan dengan penuh hormat kepada senior.',
    steps: [
      {
        label: '1. Pilih Dasar Mangkuk',
        options: [
          { id: 'bap', label: 'Nasi Putih Hangat (Bap)', ok: true, color: 0xf6f1e4 },
          { id: 'roti', label: 'Roti Pita Panggang', ok: false, color: 0xcfa46f },
        ],
      },
      {
        label: '2. Pilih Saus & Sayuran',
        options: [
          { id: 'gochu', label: 'Sayur Namul & Saus Gochujang', ok: true, color: 0xb83528 },
          { id: 'mayo', label: 'Saus Mayones Manis', ok: false, color: 0xf2ebd2 },
        ],
      },
      {
        label: '3. Etiket Menyerahkan ke Senior',
        options: [
          { id: 'two', label: 'Serahkan dengan kedua tangan', ok: true, color: 0xd99b38 },
          { id: 'one', label: 'Berikan santai memakai satu tangan', ok: false, color: 0x9b3a32 },
        ],
      },
    ],
    etiquetteNote: 'Saat memberi atau menerima makanan dan cangkir dari orang yang lebih tua di Korea, gunakan dua tangan.',
  },
  {
    id: 'SAU',
    country: 'Arab Saudi',
    stallName: 'Majlis Qahwa Riyadh',
    dish: 'Kopi Qahwa Kapulaga & Kurma',
    guest: 'Tuan Tariq · Pemandu Gurun',
    request: 'Tuangkan kopi Qahwa rempah kapulaga dengan takaran adat majlis beserta kurma manis.',
    steps: [
      {
        label: '1. Pilih Seduhan Khas',
        options: [
          { id: 'qahwa', label: 'Kopi Arabika Muda & Kapulaga', ok: true, color: 0xc99c4a },
          { id: 'es', label: 'Es Soda Lemon', ok: false, color: 0x9ad4d1 },
        ],
      },
      {
        label: '2. Pilih Pendamping Majlis',
        options: [
          { id: 'kurma', label: 'Kurma Manis Segar', ok: true, color: 0x693a21 },
          { id: 'keripik', label: 'Keripik Pedas', ok: false, color: 0xc24833 },
        ],
      },
      {
        label: '3. Etiket Takaran Tuang Finjan',
        options: [
          { id: 'quarter', label: 'Tuang seperempat cangkir saja (tanda ramah)', ok: true, color: 0xebad57 },
          { id: 'full', label: 'Tuang penuh sampai luber', ok: false, color: 0x9b3a32 },
        ],
      },
    ],
    etiquetteNote: 'Dalam tradisi Arab, cangkir finjan diisi sedikit agar tuan rumah bisa terus menuang ulang sebagai simbol kemurahan hati.',
  },
  {
    id: 'VNM',
    country: 'Vietnam',
    stallName: 'Kedai Pho Hanoi',
    dish: 'Pho Bo Kaldu Rempah',
    guest: 'Mbak Linh · Penjual Bunga',
    request: 'Sajikan kwetiau beras banh pho, kaldu bintang lawang hangat, serta daun ketumbar dan jeruk nipis segar.',
    steps: [
      {
        label: '1. Pilih Jenis Mi',
        options: [
          { id: 'pho', label: 'Mi Beras Pipih (Banh Pho)', ok: true, color: 0xf4efe3 },
          { id: 'udon', label: 'Mi Gandum Tebal', ok: false, color: 0xe6d3a3 },
        ],
      },
      {
        label: '2. Pilih Kaldu Aromatik',
        options: [
          { id: 'star', label: 'Kaldu Kayu Manis & Bunga Lawang', ok: true, color: 0xa6743d },
          { id: 'tomat', label: 'Saus Tomat Kental', ok: false, color: 0xb53c2e },
        ],
      },
      {
        label: '3. Lengkapi Pelengkap Segar',
        options: [
          { id: 'herbs', label: 'Daun Ketumbar, Tauge & Jeruk Nipis', ok: true, color: 0x458b52 },
          { id: 'selai', label: 'Selai Kacang Manis', ok: false, color: 0x9b3a32 },
        ],
      },
    ],
    etiquetteNote: 'Kesegaran herba dan perasan jeruk nipis menyeimbangkan kaldu rempah yang dimasak perlahan di Hanoi.',
  },
  {
    id: 'THA',
    country: 'Thailand',
    stallName: 'Kios Malam Bangkok',
    dish: 'Pad Thai Asam Jawa',
    guest: 'Mas Chai · Pengemudi Tuk-Tuk',
    request: 'Tumis mi beras dengan saus asam jawa, kacang tanah sangrai, dan siapkan alat makan sesuai kebiasaan lokal.',
    steps: [
      {
        label: '1. Pilih Mi & Saus',
        options: [
          { id: 'tam', label: 'Mi Beras & Saus Asam Jawa', ok: true, color: 0xb8662c },
          { id: 'krim', label: 'Saus Krim Putih', ok: false, color: 0xeee8d6 },
        ],
      },
      {
        label: '2. Pilih Taburan Khas',
        options: [
          { id: 'peanut', label: 'Kacang Sangrai, Tauge & Jeruk Nipis', ok: true, color: 0xd9a24e },
          { id: 'keju', label: 'Parutan Keju', ok: false, color: 0xedd57b },
        ],
      },
      {
        label: '3. Etiket Alat Makan di Thailand',
        options: [
          { id: 'spoon', label: 'Sendok di tangan kanan, garpu pendorong di kiri', ok: true, color: 0x3b805b },
          { id: 'fork', label: 'Garpu langsung dimasukkan ke mulut untuk nasi', ok: false, color: 0x9b3a32 },
        ],
      },
    ],
    etiquetteNote: 'Di Thailand, sendok digunakan untuk menyuap makanan sedangkan garpu membantu mendorong makanan ke sendok.',
  },
];

export const SHOP_SCENARIOS = [
  { id: 'JPN', country: 'Jepang', currency: 'JPY', symbol: '¥', item: 'Teh Matcha Uji', price: 850, denoms: [500, 100, 50], thankYou: 'Arigatō gozaimasu', lang: 'ja-JP', tip: 'Taruh koin di nampan kecil (coin tray) di atas meja kasir.' },
  { id: 'IDN', country: 'Indonesia', currency: 'IDR', symbol: 'Rp', item: 'Syal Batik Tulis', price: 75000, denoms: [50000, 20000, 5000], thankYou: 'Terima kasih banyak', lang: 'id-ID', tip: 'Berikan uang menggunakan tangan kanan sambil tersenyum ramah.' },
  { id: 'KOR', country: 'Korea Selatan', currency: 'KRW', symbol: '₩', item: 'Kipas Hanji Tradisional', price: 6500, denoms: [5000, 1000, 500], thankYou: 'Gamsahamnida', lang: 'ko-KR', tip: 'Serahkan uang dan terima kembalian memakai kedua tangan.' },
  { id: 'THA', country: 'Thailand', currency: 'THB', symbol: '฿', item: 'Lampion Kertas Chiang Mai', price: 180, denoms: [100, 50, 20, 10], thankYou: 'Khop khun krap / ka', lang: 'th-TH', tip: 'Uang kertas Thailand sangat dihormati; hindari meremas atau menjatuhkannya.' },
  { id: 'SAU', country: 'Arab Saudi', currency: 'SAR', symbol: 'SAR', item: 'Kotak Kurma Ajwa', price: 45, denoms: [20, 10, 5], thankYou: 'Shukran jazilan', lang: 'ar-SA', tip: 'Gunakan tangan kanan saat menyerahkan uang di pasar tradisional (souq).' },
  { id: 'VNM', country: 'Vietnam', currency: 'VND', symbol: '₫', item: 'Lampion Sutra Hoi An', price: 90000, denoms: [50000, 20000, 10000], thankYou: 'Cảm ơn nhiều', lang: 'vi-VN', tip: 'Cek jumlah nol pada pecahan Dong Vietnam agar pembayaran tepat.' },
  { id: 'IND', country: 'India', currency: 'INR', symbol: '₹', item: 'Kotak Teh Assam', price: 270, denoms: [200, 50, 20], thankYou: 'Dhanyavaad', lang: 'hi-IN', tip: 'Senyum hangat dan sapaan Namaste membuka suasana ramah di bazar India.' },
  { id: 'TUR', country: 'Turki', currency: 'TRY', symbol: '₺', item: 'Cangkir Teh Tulip Çay', price: 160, denoms: [100, 50, 10], thankYou: 'Teşekkür ederim', lang: 'tr-TR', tip: 'Di Grand Bazaar, menawar dengan sopan dan ramah adalah bagian budaya.' },
  { id: 'SGP', country: 'Singapura', currency: 'SGD', symbol: 'S$', item: 'Pin Anggrek Nasional', price: 14, denoms: [10, 2, 1], thankYou: 'Thank you / Terima kasih', lang: 'en-SG', tip: 'Antre rapi dan ucapkan terima kasih singkat sangat dihargai di Singapura.' },
  { id: 'MYS', country: 'Malaysia', currency: 'MYR', symbol: 'RM', item: 'Gantungan Wau Bulan', price: 28, denoms: [20, 5, 1], thankYou: 'Terima kasih', lang: 'ms-MY', tip: 'Gunakan tangan kanan saat menerima uang kembalian dari pedagang.' },
  { id: 'CHN', country: 'Tiongkok', currency: 'CNY', symbol: '¥', item: 'Set Kuas Kaligrafi', price: 65, denoms: [50, 10, 5], thankYou: 'Xièxie', lang: 'zh-CN', tip: 'Menyerahkan uang atau kartu dengan dua tangan menunjukkan rasa hormat.' },
  { id: 'UZB', country: 'Uzbekistan', currency: 'UZS', symbol: 'soʻm', item: 'Mangkuk Keramik Rishtan', price: 45000, denoms: [20000, 10000, 5000], thankYou: 'Rahmat', lang: 'uz-UZ', tip: 'Ucapkan Rahmat sambil menempelkan tangan kanan di dada sebagai tanda hormat.' },
];

export const ARTIFACT_DETAILS = [
  { id: 'artifact-0', title: 'Kompas Pelaut Nusantara', region: 'Asia Tenggara', note: 'Penunjuk arah angin monsun yang dipakai kapal dagang melintasi perairan kepulauan Asia.' },
  { id: 'artifact-1', title: 'Kipas Lipat Ukiyo-e', region: 'Asia Timur', note: 'Sensu atau kipas lipat Jepang yang biasa dihiasi lukisan ombak, bunga sakura, dan kaligrafi.' },
  { id: 'artifact-2', title: 'Teko Teh Keramik Kyoto', region: 'Asia Timur', note: 'Kyusu bergagang samping untuk menyeduh teh hijau hangat dalam tradisi jamuan Jepang.' },
  { id: 'artifact-3', title: 'Kerang Mutiara Raja Ampat', region: 'Asia Tenggara', note: 'Simbol kekayaan laut tropis gugusan kepulauan timur Indonesia.' },
  { id: 'artifact-4', title: 'Canting Batik Emas', region: 'Asia Tenggara', note: 'Alat tradisional untuk melukis malam panas membentuk motif batik tulis Nusantara.' },
  { id: 'artifact-5', title: 'Astrolab Jalur Sutra', region: 'Asia Selatan & Barat', note: 'Instrumen astronomi klasik untuk membaca posisi bintang dan arah perjalanan karavan.' },
  { id: 'artifact-6', title: 'Sitar Miniatur Selatan', region: 'Asia Selatan', note: 'Alat musik petik berdawai khas tradisi musik klasik subbenua India.' },
  { id: 'artifact-7', title: 'Pelana Kuda Stepa', region: 'Asia Tengah', note: 'Lambang budaya berkuda para penjelajah padang rumput luas Asia Tengah.' },
  { id: 'artifact-8', title: 'Piring Keramik Samarkand', region: 'Asia Tengah', note: 'Keramik berpola geometris biru kobalt dan pirus khas kota bersejarah Jalur Sutra.' },
  { id: 'artifact-9', title: 'Lentera Kuningan Levant', region: 'Asia Barat', note: 'Lentera ukir berlubang halus yang memancarkan pola cahaya hangat saat malam festival.' },
];

export const TOYBOX_MESSAGES = {
  'toy-gong': 'DONG! Gong perunggu Nusantara bergetar — dahulu dipakai menandai dimulainya upacara dan pertunjukan gamelan.',
  'toy-cat': 'Maneki-neko melompat ceria! Patung kucing melambai dari Jepang ini melambangkan keramahan dan sambutan hangat.',
  'toy-boat': 'Perahu Phinisi berayun di dermaga! Kapal kayu dua tiang khas Sulawesi Selatan ini diakui sebagai warisan budaya dunia.',
  'toy-telescope': 'Dari Bukit Observasi, kelima pulau kawasan Asia terlihat terang benderang — dari gerbang Timur sampai kubah Barat!',
  'toy-chime': 'Kling! Lonceng angin stepa berdenting mengikuti hembusan angin gunung dari Asia Tengah.',
  'interior-grand-hall': 'Hangatnya perapian Balai Agung Sapa Asia! Di atas meja besar ini terhampar peta ekspedisi 48 negara Asia.',
  'interior-sakura-house': 'Aroma teh hijau hangat menyambut di Rumah Teh Sakura — tradisi omotenashi untuk menjamu setiap penjelajah.',
};

function pickDistinctIds(pool, excludeId, count, seed) {
  const others = pool.filter(c => c.id !== excludeId);
  const out = [];
  let cursor = seed % Math.max(1, others.length);
  while (out.length < count && out.length < others.length) {
    const candidate = others[cursor % others.length];
    if (candidate && !out.includes(candidate)) out.push(candidate);
    cursor += 7;
  }
  return out;
}

export function buildLanternChallenge(lanternIdx, catalog = []) {
  const pool = catalog.length >= 10
    ? catalog.filter(c => ASIA_FACTS[c.id])
    : Object.keys(ASIA_FACTS).map(id => ({ id, name: id, region: 'Asia' }));
  const target = pool[(lanternIdx * 5 + 3) % pool.length];
  const fact = ASIA_FACTS[target.id];
  const distractors = pickDistinctIds(pool, target.id, 3, lanternIdx * 11 + 5);
  const mode = lanternIdx % 3;

  let prompt = '';
  let badge = '';
  if (mode === 0) {
    badge = 'Tebak Sapaan Lokal';
    prompt = `Sapaan "${fact.reading}" (${fact.script}) yang berarti "${fact.meaning}" berasal dari negara mana?`;
  } else if (mode === 1) {
    badge = 'Tebak Ibu Kota';
    prompt = `Kota ${fact.capital} adalah ibu kota dari negara Asia yang mana?`;
  } else {
    badge = 'Tebak Bahasa & Kawasan';
    prompt = `Negara di ${target.region} dengan bahasa ${fact.language} dan ibu kota ${fact.capital} adalah…`;
  }

  const options = [target, ...distractors]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(c => ({ id: c.id, label: c.name, correct: c.id === target.id }));

  return {
    lanternIdx,
    countryId: target.id,
    countryName: target.name,
    badge,
    prompt,
    reading: fact.reading,
    lang: fact.lang,
    factNote: `${target.name} beribu kota di ${fact.capital} (${target.region}). Sapaan lokal: "${fact.reading}".`,
    options,
  };
}

export function buildDetectiveCase(seedIndex = 0, catalog = []) {
  const pool = catalog.length >= 12
    ? catalog.filter(c => ASIA_FACTS[c.id])
    : Object.keys(ASIA_FACTS).map(id => ({ id, name: id, region: 'Asia' }));
  const target = pool[(seedIndex * 9 + 2) % pool.length];
  const fact = ASIA_FACTS[target.id];
  const neighbors = (fact.neighbors || [])
    .map(nid => pool.find(c => c.id === nid)?.name || nid)
    .slice(0, 2);

  const candidates = [target, ...pickDistinctIds(pool, target.id, 3, seedIndex * 13 + 7)]
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    caseId: `case-${target.id}-${seedIndex}`,
    targetId: target.id,
    targetName: target.name,
    title: 'Misteri Kompas yang Tertinggal',
    brief: 'Sebuah kompas ukir berukiran aksara Asia tertinggal di Alun-Alun. Temui minimal 2 dari 4 saksi 3D di pulau untuk mengumpulkan petunjuk negara asalnya!',
    cluesByWitness: {
      'npc-witness-0': {
        witnessName: 'Pedagang Rempah Bazar',
        politeGreeting: `Ucapkan "${fact.reading}" sambil tersenyum ramah`,
        rudeGreeting: 'Langsung tanya tanpa menyapa dulu',
        clearClue: `Pemilik kompas ini berasal dari kawasan ${target.region} dan fasih berbahasa ${fact.language}.`,
        vagueClue: `Hmm, sepertinya dia datang dari kawasan ${target.region}.`,
      },
      'npc-witness-1': {
        witnessName: 'Nakhoda Dermaga',
        politeGreeting: 'Beri salam hormat dan tanyakan rute kapalnya',
        rudeGreeting: 'Desak nakhoda membuka catatan pelabuhan',
        clearClue: `Tiket kepulangannya bertuliskan kota tujuan ibu kota ${fact.capital}.`,
        vagueClue: `Ibu kota tujuannya diawali huruf "${fact.capital.charAt(0)}".`,
      },
      'npc-witness-2': {
        witnessName: 'Penjaga Gerbang Timur',
        politeGreeting: 'Tundukkan kepala sopan lalu tunjukkan kompasnya',
        rudeGreeting: 'Lambaikan kompas dari jauh sambil berteriak',
        clearClue: `Di bagian belakang kompas tertulis sapaan "${fact.script}" yang dibaca "${fact.reading}".`,
        vagueClue: `Ada aksara unik tertulis di tutup kompasnya.`,
      },
      'npc-witness-3': {
        witnessName: 'Kurator Observatorium',
        politeGreeting: 'Minta izin melihat peta koleksi observatorium',
        rudeGreeting: 'Ambil peta di meja tanpa izin',
        clearClue: neighbors.length
          ? `Negaranya berdekatan dengan ${neighbors.join(' dan ')}.`
          : `Negaranya terletak strategis di jalur lintas ${target.region}.`,
        vagueClue: `Ia sempat menyebut kebiasaan lokal: ${fact.etiquette}`,
      },
    },
    candidates: candidates.map(c => ({ id: c.id, name: c.name, region: c.region })),
    solutionNote: `Pemilik kompas berasal dari ${target.name} (ibu kota ${fact.capital}, bahasa ${fact.language}, sapaan "${fact.reading}").`,
  };
}
