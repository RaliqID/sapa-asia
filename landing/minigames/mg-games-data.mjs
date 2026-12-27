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
          { id: 'roti', label: 'Roti Naan Panggang', ok: false, color: 0xd1a46a },
        ],
      },
      {
        label: '2. Pilih Kuah & Bumbu',
        options: [
          { id: 'shoyu', label: 'Kaldu Shoyu & Dashi', ok: true, color: 0x874e26 },
          { id: 'santan', label: 'Kuah Santan Kental', ok: false, color: 0xebe5ce },
          { id: 'kari', label: 'Saus Tomat Pedas', ok: false, color: 0xb83c2a },
        ],
      },
      {
        label: '3. Lengkapi Topping & Etiket Sumpit',
        options: [
          { id: 'rest', label: 'Telur Ajitama + Sumpit sejajar di tatakan', ok: true, color: 0xf0a647 },
          { id: 'stick', label: 'Telur Ajitama + Sumpit ditancap berdiri di mangkuk', ok: false, color: 0x9b3a32 },
          { id: 'cross', label: 'Telur Ajitama + Sumpit disilangkan di atas piring', ok: false, color: 0x7d4c3e },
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
          { id: 'udon', label: 'Mi Udon Kuah Bening', ok: false, color: 0xe8d7ab },
        ],
      },
      {
        label: '2. Pilih Lauk Nusantara',
        options: [
          { id: 'rendang', label: 'Rendang Rempah & Sambal', ok: true, color: 0x6f321c },
          { id: 'keju', label: 'Saus Keju Cair', ok: false, color: 0xf0c954 },
          { id: 'wasabi', label: 'Pasta Wasabi Segar', ok: false, color: 0x79a64c },
        ],
      },
      {
        label: '3. Etiket Menyajikan Jamuan',
        options: [
          { id: 'right', label: 'Serahkan memakai tangan kanan sambil tersenyum', ok: true, color: 0x3b805b },
          { id: 'left', label: 'Sodorkan cepat memakai tangan kiri saja', ok: false, color: 0x9b3a32 },
          { id: 'drop', label: 'Geser piring dari jauh tanpa menyapa', ok: false, color: 0x7c5145 },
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
          { id: 'bihun', label: 'Bihun Goreng Manis', ok: false, color: 0xd9be8c },
        ],
      },
      {
        label: '2. Pilih Saus & Sayuran',
        options: [
          { id: 'gochu', label: 'Sayur Namul & Saus Gochujang', ok: true, color: 0xb83528 },
          { id: 'mayo', label: 'Saus Mayones Manis', ok: false, color: 0xf2ebd2 },
          { id: 'santan', label: 'Kuah Santan Pandan', ok: false, color: 0x85b37c },
        ],
      },
      {
        label: '3. Etiket Menyerahkan ke Senior',
        options: [
          { id: 'two', label: 'Serahkan dengan kedua tangan', ok: true, color: 0xd99b38 },
          { id: 'one', label: 'Berikan santai memakai satu tangan', ok: false, color: 0x9b3a32 },
          { id: 'point', label: 'Tunjuk mangkuk dengan sumpit agar diambil sendiri', ok: false, color: 0x7c4a3e },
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
          { id: 'matcha', label: 'Teh Hijau Matcha Kocok', ok: false, color: 0x5c8f43 },
        ],
      },
      {
        label: '2. Pilih Pendamping Majlis',
        options: [
          { id: 'kurma', label: 'Kurma Manis Segar', ok: true, color: 0x693a21 },
          { id: 'keripik', label: 'Keripik Pedas', ok: false, color: 0xc24833 },
          { id: 'acar', label: 'Acar Lobak Asam', ok: false, color: 0xe6d69a },
        ],
      },
      {
        label: '3. Etiket Takaran Tuang Finjan',
        options: [
          { id: 'quarter', label: 'Tuang seperempat cangkir saja (tanda ramah)', ok: true, color: 0xebad57 },
          { id: 'full', label: 'Tuang penuh sampai luber', ok: false, color: 0x9b3a32 },
          { id: 'ice', label: 'Tambahkan es batu sampai penuh', ok: false, color: 0x8bbad4 },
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
          { id: 'cous', label: 'Kuskus Gandum Halus', ok: false, color: 0xd9bc7e },
        ],
      },
      {
        label: '2. Pilih Kaldu Aromatik',
        options: [
          { id: 'star', label: 'Kaldu Kayu Manis & Bunga Lawang', ok: true, color: 0xa6743d },
          { id: 'tomat', label: 'Saus Tomat Kental', ok: false, color: 0xb53c2e },
          { id: 'susu', label: 'Kuah Susu Krim', ok: false, color: 0xf2ede0 },
        ],
      },
      {
        label: '3. Lengkapi Pelengkap Segar',
        options: [
          { id: 'herbs', label: 'Daun Ketumbar, Tauge & Jeruk Nipis', ok: true, color: 0x458b52 },
          { id: 'selai', label: 'Selai Kacang Manis', ok: false, color: 0x9b3a32 },
          { id: 'mentega', label: 'Mentega Cair Asin', ok: false, color: 0xebd16e },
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
          { id: 'miso', label: 'Sup Miso Tahu', ok: false, color: 0xc29356 },
        ],
      },
      {
        label: '2. Pilih Taburan Khas',
        options: [
          { id: 'peanut', label: 'Kacang Sangrai, Tauge & Jeruk Nipis', ok: true, color: 0xd9a24e },
          { id: 'keju', label: 'Parutan Keju', ok: false, color: 0xedd57b },
          { id: 'kismis', label: 'Kismis & Kayu Manis', ok: false, color: 0x7b4c38 },
        ],
      },
      {
        label: '3. Etiket Alat Makan di Thailand',
        options: [
          { id: 'spoon', label: 'Sendok di tangan kanan, garpu pendorong di kiri', ok: true, color: 0x3b805b },
          { id: 'fork', label: 'Garpu langsung dimasukkan ke mulut untuk nasi', ok: false, color: 0x9b3a32 },
          { id: 'knife', label: 'Pisau besar untuk memotong mi beras', ok: false, color: 0x757b82 },
        ],
      },
    ],
    etiquetteNote: 'Di Thailand, sendok digunakan untuk menyuap makanan sedangkan garpu membantu mendorong makanan ke sendok.',
  },
  {
    id: 'IND',
    country: 'India',
    stallName: 'Kedai Rempah Jaipur',
    dish: 'Biryani Rempah & Masala Chai',
    guest: 'Ibu Meera · Penenun Sutra',
    request: 'Sajikan nasi basmati berbumbu kunyit-kapulaga bersama segelas Masala Chai hangat yang harum.',
    steps: [
      {
        label: '1. Pilih Beras Utama',
        options: [
          { id: 'basmati', label: 'Beras Basmati Panjang & Kunyit', ok: true, color: 0xe8b948 },
          { id: 'ketan', label: 'Beras Ketan Hitam', ok: false, color: 0x453b4a },
          { id: 'soba', label: 'Mi Soba Dingin', ok: false, color: 0x9e9584 },
        ],
      },
      {
        label: '2. Pilih Seduhan Pendamping',
        options: [
          { id: 'chai', label: 'Masala Chai Susu, Jahe & Kapulaga', ok: true, color: 0xb8763e },
          { id: 'soda', label: 'Air Soda Mint Dingin', ok: false, color: 0x96d1c6 },
          { id: 'dashi', label: 'Kaldu Rumput Laut', ok: false, color: 0x6f8c68 },
        ],
      },
      {
        label: '3. Etiket Menyantap Hidangan',
        options: [
          { id: 'right-hand', label: 'Sajikan untuk dinikmati dengan tangan kanan', ok: true, color: 0x3b805b },
          { id: 'left-hand', label: 'Arahkan makan memakai tangan kiri', ok: false, color: 0x9b3a32 },
          { id: 'blow', label: 'Tiup keras uap teh tamu sebelum disajikan', ok: false, color: 0x7e5446 },
        ],
      },
    ],
    etiquetteNote: 'Di banyak wilayah India, makan dan menyerahkan sajian dilakukan dengan tangan kanan sebagai bentuk kesopanan.',
  },
  {
    id: 'TUR',
    country: 'Turki',
    stallName: 'Kedai Teh Bosporus',
    dish: 'Teh Tulip Çay & Baklava Pistachio',
    guest: 'Pak Emre · Pembuat Keramik',
    request: 'Tuangkan teh hitam Turki ke gelas kaca ramping berbentuk tulip dan sajikan baklava kacang pistachio.',
    steps: [
      {
        label: '1. Pilih Gelas Saji',
        options: [
          { id: 'tulip', label: 'Gelas Kaca Ramping Bentuk Tulip', ok: true, color: 0xb33b24 },
          { id: 'bowl', label: 'Mangkuk Sup Keramik Besar', ok: false, color: 0xd6cfc0 },
          { id: 'mug', label: 'Gelas Plastik Bertutup', ok: false, color: 0x99a6b0 },
        ],
      },
      {
        label: '2. Pilih Kudapan Manis',
        options: [
          { id: 'baklava', label: 'Baklava Lapis Pistachio & Madu', ok: true, color: 0xd9a13b },
          { id: 'kimchi', label: 'Kimchi Sawi Fermentasi', ok: false, color: 0xc23e2b },
          { id: 'sambal', label: 'Kerupuk Udang Pedas', ok: false, color: 0xe6955a },
        ],
      },
      {
        label: '3. Etiket Menjamu Tamu di Turki',
        options: [
          { id: 'warm', label: 'Tawarkan isi ulang hangat sambil menyapa ramah', ok: true, color: 0x3b805b },
          { id: 'rush', label: 'Langsung angkat gelas sebelum tamu selesai', ok: false, color: 0x9b3a32 },
          { id: 'milk', label: 'Tambahkan es batu & susu kental ke teh tulip', ok: false, color: 0x8db2c7 },
        ],
      },
    ],
    etiquetteNote: 'Teh Çay dalam gelas tulip adalah lambang persahabatan di Turki — gelas bening memperlihatkan warna merah delima teh.',
  },
  {
    id: 'CHN',
    country: 'Tiongkok',
    stallName: 'Rumah Dim Sum Kanton',
    dish: 'Dim Sum Kukus & Teh Oolong',
    guest: 'Paman Wei · Kaligrafer',
    request: 'Kukus pangsit hakau dalam keranjang bambu, seduh teh oolong, dan ingat etika ketuk jari saat teh dituangkan.',
    steps: [
      {
        label: '1. Pilih Wadah Kukus',
        options: [
          { id: 'bamboo', label: 'Keranjang Kukus Bambu Bulat', ok: true, color: 0xd9b372 },
          { id: 'pan', label: 'Wajan Besi Datar', ok: false, color: 0x52575e },
          { id: 'jar', label: 'Toples Kaca Dingin', ok: false, color: 0x9db8bf },
        ],
      },
      {
        label: '2. Pilih Teh Pendamping Yum Cha',
        options: [
          { id: 'oolong', label: 'Teh Oolong atau Pu-erh Hangat', ok: true, color: 0xa66a2e },
          { id: 'syrup', label: 'Sirup Stroberi Dingin', ok: false, color: 0xd45b78 },
          { id: 'coffee', label: 'Kopi Espresso Hitam', ok: false, color: 0x3d2a20 },
        ],
      },
      {
        label: '3. Etiket Terima Kasih Saat Teh Dituang',
        options: [
          { id: 'tap', label: 'Ketuk pelan dua jari ke meja (gestur terima kasih)', ok: true, color: 0x3b805b },
          { id: 'flip', label: 'Balikkan cangkir di atas meja', ok: false, color: 0x9b3a32 },
          { id: 'stick', label: 'Tusuk dim sum dengan satu sumpit', ok: false, color: 0x7d4c3e },
        ],
      },
    ],
    etiquetteNote: 'Dalam tradisi Yum Cha Kanton, mengetukkan dua jari perlahan ke meja adalah simbol terima kasih tanpa memutus obrolan.',
  },
  {
    id: 'MYS',
    country: 'Malaysia',
    stallName: 'Gerai Pagi Melaka',
    dish: 'Nasi Lemak & Teh Tarik',
    guest: 'Kak Aisyah · Arsitek',
    request: 'Hidangkan nasi santan daun pandan di atas daun pisang dengan sambal bilis dan teh tarik berbusa lembut.',
    steps: [
      {
        label: '1. Pilih Nasi & Alas',
        options: [
          { id: 'lemak', label: 'Nasi Santan Pandan beralas Daun Pisang', ok: true, color: 0x4f8a4b },
          { id: 'roti', label: 'Roti Tawar Putih', ok: false, color: 0xefe9da },
          { id: 'ramen', label: 'Mi Keriting Kuah Kecap', ok: false, color: 0xd9ba77 },
        ],
      },
      {
        label: '2. Pilih Lauk Khas',
        options: [
          { id: 'sambal', label: 'Sambal Ikan Bilis, Kacang & Telur Rebus', ok: true, color: 0xa63326 },
          { id: 'wasabi', label: 'Sashimi & Kecap Asin', ok: false, color: 0xd97368 },
          { id: 'jam', label: 'Selai Buah & Mentega', ok: false, color: 0xb8536a },
        ],
      },
      {
        label: '3. Minuman & Etiket Saji',
        options: [
          { id: 'tarik', label: 'Teh Tarik Hangat disajikan dengan tangan kanan', ok: true, color: 0xc98a42 },
          { id: 'left', label: 'Sodorkan gelas memakai tangan kiri', ok: false, color: 0x9b3a32 },
          { id: 'cold', label: 'Es Krim Cokelat di atas nasi', ok: false, color: 0x6b4734 },
        ],
      },
    ],
    etiquetteNote: 'Nasi Lemak beralas daun pisang memancarkan aroma pandan dan santan khas; sajikan dengan tangan kanan.',
  },
  {
    id: 'UZB',
    country: 'Uzbekistan',
    stallName: 'Chaykhana Samarkand',
    dish: 'Plov Rempah & Roti Non',
    guest: 'Tuan Rustam · Sejarawan Jalur Sutra',
    request: 'Hidangkan nasi Plov wortel kuning dan kismis bersama roti bundar Non yang sangat dihormati di Asia Tengah.',
    steps: [
      {
        label: '1. Pilih Hidangan Utama',
        options: [
          { id: 'plov', label: 'Nasi Plov Wortel Kuning, Jintan & Kismis', ok: true, color: 0xd49635 },
          { id: 'sushi', label: 'Nasi Gulung Rumput Laut', ok: false, color: 0x2e4238 },
          { id: 'pho', label: 'Sup Mi Beras Bening', ok: false, color: 0xe6dfd0 },
        ],
      },
      {
        label: '2. Pilih Pendamping Meja',
        options: [
          { id: 'non', label: 'Roti Bundar Non & Teh Hijau Piala', ok: true, color: 0xc98f4b },
          { id: 'fries', label: 'Kentang Goreng Saus Keju', ok: false, color: 0xebd165 },
          { id: 'pickle', label: 'Acar Jahe Merah', ok: false, color: 0xd66b78 },
        ],
      },
      {
        label: '3. Etiket Roti Non di Uzbekistan',
        options: [
          { id: 'upright', label: 'Letakkan roti Non menghadap atas dan sobek dengan tangan', ok: true, color: 0x3b805b },
          { id: 'upside', label: 'Taruh roti terbalik menelungkup di meja', ok: false, color: 0x9b3a32 },
          { id: 'floor', label: 'Taruh keranjang roti langsung di lantai', ok: false, color: 0x734d40 },
        ],
      },
    ],
    etiquetteNote: 'Di Uzbekistan, roti Non dihormati sebagai lambang berkah: tidak pernah diletakkan terbalik dan disobek memakai tangan.',
  },
  {
    id: 'PHL',
    country: 'Filipina',
    stallName: 'Kedai Tropis Manila',
    dish: 'Halo-Halo Ube & Es Serut',
    guest: 'Mbak Maya · Musisi Banduria',
    request: 'Susun dessert tropis Halo-Halo dengan ubi ungu ube, santan lembut, buah manis, dan sambut tamu dengan hangat.',
    steps: [
      {
        label: '1. Pilih Lapisan Dasar',
        options: [
          { id: 'sweet', label: 'Kacang Manis, Nangka & Kelapa Muda', ok: true, color: 0xdba748 },
          { id: 'chili', label: 'Cabai Rawit & Bawang Putih', ok: false, color: 0xb53528 },
          { id: 'nori', label: 'Rumput Laut Asin', ok: false, color: 0x2e4d3a },
        ],
      },
      {
        label: '2. Pilih Es & Topping Ikonik',
        options: [
          { id: 'ube', label: 'Es Serut, Susu & Ube Halaya Ungu', ok: true, color: 0x7e4da6 },
          { id: 'gravy', label: 'Kuah Kaldu Sapi Panas', ok: false, color: 0x7a4e2e },
          { id: 'soy', label: 'Kecap Asin & Minyak Wijen', ok: false, color: 0x453023 },
        ],
      },
      {
        label: '3. Etiket Keramahan Filipina',
        options: [
          { id: 'po', label: 'Sapa sopan dengan "Salamat po" kepada senior', ok: true, color: 0x3b805b },
          { id: 'ignore', label: 'Abaikan sapaan tamu yang lebih tua', ok: false, color: 0x9b3a32 },
          { id: 'stir', label: 'Larang tamu mengaduk gelas Halo-Halo', ok: false, color: 0x8a5143 },
        ],
      },
    ],
    etiquetteNote: 'Kata "Halo-Halo" berarti campur-aduk; menambahkan kata "po" saat menyapa senior adalah ciri kesopanan di Filipina.',
  },
];

export function buildKitchenRushQueue(seed = 0, count = 3) {
  const out = [];
  const total = KITCHEN_RECIPES.length;
  let cursor = Math.abs(Math.round(Number(seed) || 0)) % total;
  for (let i = 0; i < Math.min(count, total); i++) {
    out.push(cursor);
    cursor = (cursor + 5) % total;
  }
  return out;
}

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
  { id: 'PHL', country: 'Filipina', currency: 'PHP', symbol: '₱', item: 'Lentera Bintang Parol', price: 370, denoms: [200, 100, 50, 20], thankYou: 'Salamat po', lang: 'fil-PH', tip: 'Menambahkan "po" saat berterima kasih menunjukkan rasa hormat hangat.' },
  { id: 'KHM', country: 'Kamboja', currency: 'KHR', symbol: '៛', item: 'Syal Krama Tenun', price: 16000, denoms: [10000, 5000, 1000], thankYou: 'Orkun chraen', lang: 'km-KH', tip: 'Serahkan uang dengan kedua tangan atau tangan kanan disangga tangan kiri.' },
  { id: 'LAO', country: 'Laos', currency: 'LAK', symbol: '₭', item: 'Kain Tenun Luang Prabang', price: 75000, denoms: [50000, 20000, 5000], thankYou: 'Khop chai lai lai', lang: 'lo-LA', tip: 'Senyum tenang dan nada suara lembut sangat dihargai di pasar Laos.' },
  { id: 'MMR', country: 'Myanmar', currency: 'MMK', symbol: 'K', item: 'Mangkuk Pernis Bagan', price: 8500, denoms: [5000, 1000, 500], thankYou: 'Mingalaba · Kyeizu tinbade', lang: 'my-MM', tip: 'Pegangi pergelangan kanan dengan tangan kiri saat menyerahkan uang.' },
  { id: 'BRN', country: 'Brunei Darussalam', currency: 'BND', symbol: 'B$', item: 'Miniatur Kampong Ayer', price: 18, denoms: [10, 5, 1], thankYou: 'Terima kasih', lang: 'ms-BN', tip: 'Uang kertas Brunei bernilai setara Dolar Singapura dan diterima rapi dengan tangan kanan.' },
  { id: 'LKA', country: 'Sri Lanka', currency: 'LKR', symbol: 'Rs', item: 'Kaleng Teh Ceylon', price: 1350, denoms: [1000, 200, 100, 50], thankYou: 'Bohoma stuti', lang: 'si-LK', tip: 'Gunakan tangan kanan saat memberi uang dan menerima bungkusan teh.' },
  { id: 'NPL', country: 'Nepal', currency: 'NPR', symbol: 'रू', item: 'Bendera Doa Himalaya', price: 650, denoms: [500, 100, 50], thankYou: 'Dhanyavaad', lang: 'ne-NP', tip: 'Sapaan Namaste dengan kedua telapak tangan menyatu menghangatkan transaksi.' },
  { id: 'PAK', country: 'Pakistan', currency: 'PKR', symbol: '₨', item: 'Lampu Kulit Multan', price: 1250, denoms: [1000, 100, 50], thankYou: 'Shukriya', lang: 'ur-PK', tip: 'Ucapkan Assalamu Alaikum saat masuk toko dan Shukriya setelah selesai.' },
  { id: 'ARE', country: 'Uni Emirat Arab', currency: 'AED', symbol: 'AED', item: 'Botol Parfum Oud', price: 95, denoms: [50, 20, 10, 5], thankYou: 'Shukran', lang: 'ar-AE', tip: 'Di pasar rempah dan oud, keramahan dan tangan kanan sangat dijunjung.' },
  { id: 'JOR', country: 'Yordania', currency: 'JOD', symbol: 'JD', item: 'Botol Pasir Warna Petra', price: 17, denoms: [10, 5, 1], thankYou: 'Shukran', lang: 'ar-JO', tip: 'Pedagang Yordania sering menawarkan teh mint hangat sebagai salam persahabatan.' },
  { id: 'KAZ', country: 'Kazakhstan', currency: 'KZT', symbol: '₸', item: 'Hiasan Dombyra Mini', price: 4500, denoms: [2000, 1000, 500], thankYou: 'Rahmet', lang: 'kk-KZ', tip: 'Ucapkan Rahmet dengan ramah setelah menerima barang dari perajin.' },
  { id: 'MNG', country: 'Mongolia', currency: 'MNT', symbol: '₮', item: 'Syal Wol Kasmir Stepa', price: 35000, denoms: [20000, 10000, 5000], thankYou: 'Bayarlalaa', lang: 'mn-MN', tip: 'Serahkan uang dengan tangan kanan atau kedua tangan sebagai tanda hormat.' },
];

export function buildChangeMakerTask(scenario) {
  if (!scenario || !Array.isArray(scenario.denoms) || !scenario.denoms.length) {
    return { paidAmount: 0, changeDue: 0 };
  }
  const maxDenom = Math.max(...scenario.denoms);
  const minDenom = Math.min(...scenario.denoms);
  const extraSteps = Math.max(1, Math.min(3, Math.round(maxDenom / Math.max(1, minDenom * 2))));
  const changeDue = Math.min(maxDenom, minDenom * extraSteps);
  return {
    paidAmount: scenario.price + changeDue,
    changeDue,
  };
}

export const ARTIFACT_DETAILS = [
  { id: 'artifact-0', title: 'Kompas Pelaut Nusantara', region: 'Asia Tenggara', note: 'Penunjuk arah angin monsun yang dipakai kapal dagang melintasi perairan kepulauan Asia.' },
  { id: 'artifact-1', title: 'Kipas Lipat Ukiyo-e', region: 'Asia Timur', note: 'Sensu atau kipas lipat Jepang yang biasa dihiasi lukisan ombak, bunga sakura, dan kaligrafi.' },
  { id: 'artifact-2', title: 'Teko Teh Keramik Kyoto', region: 'Asia Timur', note: 'Kyusu bergagang samping untuk menyeduh teh hijau hangat dalam tradisi jamuan Jepang.' },
  { id: 'artifact-3', title: 'Kerang Mutiara Raja Ampat', region: 'Asia Tenggara', note: 'Simbol kekayaan laut tropis gugusan kepulauan timur Indonesia.' },
  { id: 'artifact-4', title: 'Canting Batik Emas', region: 'Asia Tenggara', note: 'Alat tradisional untuk melukis malam panas membentuk motif batik tulis Nusantara.' },
  { id: 'artifact-5', title: 'Astrolab Jalur Sutra', region: 'Asia Barat', note: 'Instrumen astronomi klasik untuk membaca posisi bintang dan arah perjalanan karavan.' },
  { id: 'artifact-6', title: 'Sitar Miniatur Selatan', region: 'Asia Selatan', note: 'Alat musik petik berdawai khas tradisi musik klasik subbenua India.' },
  { id: 'artifact-7', title: 'Pelana Kuda Stepa', region: 'Asia Tengah', note: 'Lambang budaya berkuda para penjelajah padang rumput luas Asia Tengah.' },
  { id: 'artifact-8', title: 'Piring Keramik Samarkand', region: 'Asia Tengah', note: 'Keramik berpola geometris biru kobalt dan pirus khas kota bersejarah Jalur Sutra.' },
  { id: 'artifact-9', title: 'Lentera Kuningan Levant', region: 'Asia Barat', note: 'Lentera ukir berlubang halus yang memancarkan pola cahaya hangat saat malam festival.' },
  { id: 'artifact-10', title: 'Stempel Giok Dinasti', region: 'Asia Timur', note: 'Cap batu giok berukir aksara klasik yang menandai surat dan lukisan gulung Asia Timur.' },
  { id: 'artifact-11', title: 'Kain Tenun Pashmina Himalaya', region: 'Asia Selatan', note: 'Kain wol halus pegunungan tinggi yang menjadi komoditas berharga sepanjang Jalur Sutra.' },
  { id: 'artifact-12', title: 'Cangkir Perak Teh Ceylon', region: 'Asia Selatan', note: 'Wadah saji teh dataran tinggi Sri Lanka yang harum dan terkenal ke seluruh dunia.' },
  { id: 'artifact-13', title: 'Kecapi Dombyra Miniatur', region: 'Asia Tengah', note: 'Alat musik petik dua senar khas padang stepa Kazakhstan yang mengiringi kisah para penyair.' },
  { id: 'artifact-14', title: 'Tembikar Pirus Anatolia', region: 'Asia Barat', note: 'Keramik glasir biru pirus bermotif tulip khas tradisi seni Iznik di Anatolia.' },
];

export const TOYBOX_MESSAGES = {
  'toy-gong': 'DONG! Gong perunggu Nusantara bergetar — dahulu dipakai menandai dimulainya upacara dan pertunjukan gamelan.',
  'toy-cat': 'Maneki-neko melompat ceria! Patung kucing melambai dari Jepang ini melambangkan keramahan dan sambutan hangat.',
  'toy-boat': 'Perahu Phinisi berayun di dermaga! Kapal kayu dua tiang khas Sulawesi Selatan ini diakui sebagai warisan budaya dunia.',
  'toy-telescope': 'Dari Bukit Observasi, kelima pulau kawasan Asia terlihat terang benderang — dari gerbang Timur sampai kubah Barat!',
  'toy-chime': 'Kling! Lonceng angin stepa berdenting mengikuti hembusan angin gunung dari Asia Tengah.',
  'toy-bell': 'Gema lembut Lonceng Kuil Taman Sakura mengalun di bawah kelopak bunga — simbol ketenangan sebelum memulai perjalanan.',
  'toy-bedug': 'DUG! DUG! Bedug kayu Nusantara bertalu hangat menyambut senja di Alun-Alun Desa Festival.',
  'toy-prayer-wheel': 'Kincir Doa Himalaya berputar tenang diterpa angin bukit utara, membawa pesan damai melintasi lima pulau.',
  'interior-grand-hall': 'Hangatnya perapian Balai Agung Sapa Asia! Di sini terpajang koleksi artefak temuanmu dan Papan Misi Harian.',
  'interior-sakura-house': 'Aroma teh hijau hangat menyambut di Rumah Teh Sakura — tradisi omotenashi untuk menjamu setiap penjelajah.',
};

export const TEA_CEREMONIES = [
  {
    id: 'tea-jpn',
    countryId: 'JPN',
    title: 'Upacara Matcha Uji',
    origin: 'Kyoto, Jepang',
    leafOptions: [
      { id: 'matcha', label: 'Bubuk Matcha Halus & Kocokan Bambu Chasen', ok: true },
      { id: 'black-ice', label: 'Teh Hitam Dingin dengan Sirup Karamel', ok: false },
      { id: 'chili', label: 'Daun Mint & Lada Hitam', ok: false },
    ],
    tempOptions: [
      { id: '80c', label: 'Air Hangat 80°C (menjaga rasa umami lembut)', ok: true },
      { id: '100c', label: 'Air Mendidih 100°C agar cepat pahit', ok: false },
      { id: '10c', label: 'Air Es 10°C langsung', ok: false },
    ],
    note: 'Matcha dikocok dengan air sekitar 80°C memakai chasen bambu membentuk busa lembut (usucha) tanpa rasa pahit berlebih.',
  },
  {
    id: 'tea-idn',
    countryId: 'IDN',
    title: 'Seduhan Teh Melati Poci',
    origin: 'Tegal & Jawa Tengah, Indonesia',
    leafOptions: [
      { id: 'jasmine', label: 'Teh Wangi Melati dalam Poci Tanah Liat', ok: true },
      { id: 'pine', label: 'Daun Pinus Kering', ok: false },
      { id: 'coffee', label: 'Biji Kopi Sangrai Kasar', ok: false },
    ],
    tempOptions: [
      { id: '90c', label: 'Air Panas 90°C + Gula Batu tanpa diaduk keras', ok: true },
      { id: '15c', label: 'Air Dingin tanpa diseduh', ok: false },
      { id: 'milk', label: 'Direbus bersama krim keju', ok: false },
    ],
    note: 'Tradisi Teh Poci memakai teko tanah liat dan gula batu — poci tidak disikat bagian dalamnya agar aroma teh makin kaya.',
  },
  {
    id: 'tea-kor',
    countryId: 'KOR',
    title: 'Darye · Teh Hijau Boseong',
    origin: 'Boseong, Korea Selatan',
    leafOptions: [
      { id: 'nokcha', label: 'Daun Teh Hijau Muda Nokcha', ok: true },
      { id: 'soda', label: 'Air Soda Jeruk Nipis', ok: false },
      { id: 'garlic', label: 'Bawang Putih Sangrai', ok: false },
    ],
    tempOptions: [
      { id: '75c', label: 'Air 75°C didinginkan dulu di mangkuk sugu', ok: true },
      { id: '100c', label: 'Air Mendidih 100°C selama 15 menit', ok: false },
      { id: '5c', label: 'Es Serut Penuh', ok: false },
    ],
    note: 'Dalam tradisi Darye Korea, air panas dituang ke mangkuk pendingin (sugu) dulu agar suhu pas menjaga aroma daun muda.',
  },
  {
    id: 'tea-ind',
    countryId: 'IND',
    title: 'Masala Chai Rempah',
    origin: 'Jaipur & Assam, India',
    leafOptions: [
      { id: 'assam', label: 'Teh Hitam Assam, Kapulaga, Jahe & Kayu Manis', ok: true },
      { id: 'nori', label: 'Rumput Laut Panggang', ok: false },
      { id: 'soy', label: 'Kedelai Fermentasi', ok: false },
    ],
    tempOptions: [
      { id: 'simmer', label: 'Didihkan perlahan bersama susu hangat', ok: true },
      { id: 'cold', label: 'Rendam air dingin 1 menit', ok: false },
      { id: 'steam', label: 'Kukus tanpa air', ok: false },
    ],
    note: 'Masala Chai direbus perlahan agar aroma kapulaga, jahe, cengkeh, dan susu menyatu sempurna dalam kehangatan.',
  },
  {
    id: 'tea-tur',
    countryId: 'TUR',
    title: 'Çaydanlık · Teh Ganda Turki',
    origin: 'Rize & Istanbul, Turki',
    leafOptions: [
      { id: 'rize', label: 'Teh Hitam Rize di Teko Atas Ganda (Çaydanlık)', ok: true },
      { id: 'matcha', label: 'Bubuk Matcha dengan Es Batu', ok: false },
      { id: 'corn', label: 'Tepung Jagung Rebus', ok: false },
    ],
    tempOptions: [
      { id: 'double', label: 'Seduh pekat di teko atas lalu encerkan air panas teko bawah', ok: true },
      { id: 'raw', label: 'Siram air keran dingin langsung', ok: false },
      { id: 'oil', label: 'Tumis daun teh dengan mentega', ok: false },
    ],
    note: 'Teko bertingkat Çaydanlık memungkinkan tiap tamu memilih tingkat kepekatan teh (koyu pekat atau açık ringan).',
  },
];

export function buildTeaScriptQuiz(ceremonyIdx = 0) {
  const ceremony = TEA_CEREMONIES[ceremonyIdx % TEA_CEREMONIES.length];
  const targetFact = ASIA_FACTS[ceremony.countryId] || ASIA_FACTS.JPN;
  const distractorIds = ['CHN', 'THA', 'SAU', 'VNM', 'UZB', 'MYS']
    .filter(id => id !== ceremony.countryId && ASIA_FACTS[id])
    .slice(0, 2);
  const options = [
    { id: ceremony.countryId, label: `${targetFact.script} (${targetFact.reading})`, ok: true },
    ...distractorIds.map(id => ({ id, label: `${ASIA_FACTS[id].script} (${ASIA_FACTS[id].reading})`, ok: false })),
  ].sort((a, b) => a.label.localeCompare(b.label));
  return {
    ceremony,
    prompt: `Cocokkan aksara & sapaan resmi dari ${ceremony.origin.split(',').pop().trim()} untuk menutup upacara teh:`,
    options,
  };
}

export const TELESCOPE_TARGETS = [
  {
    id: 'scope-east',
    direction: 'Timur Laut · Asia Timur',
    title: 'Tanjung Sakura & Rumah Teh Agung',
    lookAt: [204, 7, -86],
    fact: 'Asia Timur mencakup 5 negara di Sapa Asia (Jepang, Korea Selatan, Tiongkok, Mongolia, dan Korea Utara) dengan tradisi aksara kaligrafi, keramik, dan arsitektur kayu bertingkat.',
    highlight: 'Landmark terlihat: Gerbang Torii Merah & Rumah Teh Sakura Agung',
  },
  {
    id: 'scope-center',
    direction: 'Tengah · Kota Festival Nusantara',
    title: 'Balai Agung & Alun-Alun Festival',
    lookAt: [0, 8, 12],
    fact: 'Asia Tenggara menaungi 11 negara kepulauan dan daratan yang terhubung oleh jalur pelayaran rempah serta keramahan sapaan harian.',
    highlight: 'Landmark terlihat: Balai Agung Sapa Asia, Rumah Jamuan & Air Mancur',
  },
  {
    id: 'scope-north',
    direction: 'Barat Laut · Asia Tengah',
    title: 'Dataran Tinggi Kincir & Langit',
    lookAt: [-102, 10, -186],
    fact: 'Asia Tengah (Kazakhstan, Uzbekistan, Kirgizstan, Tajikistan, Turkmenistan) adalah jantung Jalur Sutra yang menghubungkan Timur dan Barat.',
    highlight: 'Landmark terlihat: Balai Kincir Berputar & Katapel Utara',
  },
  {
    id: 'scope-south',
    direction: 'Tenggara · Asia Selatan',
    title: 'Pulau Dermaga Jalur Sutra & Kapal Phinisi',
    lookAt: [164, 6, 186],
    fact: 'Asia Selatan terdiri dari 9 negara kaya warna budaya, mulai dari puncak Himalaya di Nepal & Bhutan hingga perdagangan rempah dan teh di India & Sri Lanka.',
    highlight: 'Landmark terlihat: Rumah Nakhoda & Kapal Phinisi Nusantara',
  },
  {
    id: 'scope-west',
    direction: 'Barat · Asia Barat',
    title: 'Pulau Observatorium & Menara Bintang',
    lookAt: [-226, 10, 22],
    fact: 'Asia Barat memiliki 18 negara di Sapa Asia yang terkenal dengan warisan astronomi (astrolab), arsitektur batu kuno, serta tradisi jamuan Qahwa.',
    highlight: 'Landmark terlihat: Kubah Rumah Astronom & Katapel Barat',
  },
];

export const COURIER_MISSIONS = [
  {
    id: 'courier-spice',
    title: 'Paket Rempah Pala & Cengkeh',
    item: 'Peti Rempah Maluku',
    fromLabel: 'Pulau Dermaga Jalur Sutra (Tenggara)',
    targetId: 'kitchen',
    targetLabel: 'Kedai Ramen & Jamuan (Kota Festival)',
    targetX: 34,
    targetZ: 22,
    xp: 35,
    fact: 'Cengkeh dan pala dari Kepulauan Maluku dahulu berlayar ribuan kilometer melintasi pelabuhan Asia Selatan hingga Timur Tengah.',
  },
  {
    id: 'courier-silk',
    title: 'Gulungan Sutra Samarkand',
    item: 'Kain Sutra Biru Pirus',
    fromLabel: 'Pulau Dermaga Jalur Sutra (Tenggara)',
    targetId: 'sakura-house',
    targetLabel: 'Rumah Teh Sakura Agung (Timur Laut)',
    targetX: 208,
    targetZ: -96,
    xp: 45,
    fact: 'Tekstil sutra menjadi penghubung diplomasi dan seni antar-kawasan di sepanjang jalur perdagangan darat maupun laut Asia.',
  },
  {
    id: 'courier-chart',
    title: 'Peta Bintang Astrolab',
    item: 'Gulungan Peta Astronomi',
    fromLabel: 'Pulau Dermaga Jalur Sutra (Tenggara)',
    targetId: 'observatory',
    targetLabel: 'Rumah Astronom & Teleskop (Pulau Barat)',
    targetX: -226,
    targetZ: 22,
    xp: 45,
    fact: 'Para navigator pelabuhan Asia menggunakan peta rasi bintang untuk menentukan musim angin monsun barat dan timur.',
  },
  {
    id: 'courier-archive',
    title: 'Buku Log Pelabuhan',
    item: 'Jurnal Ekspedisi Kapal Phinisi',
    fromLabel: 'Pulau Dermaga Jalur Sutra (Tenggara)',
    targetId: 'grand-hall',
    targetLabel: 'Balai Agung Sapa Asia (Kota Festival)',
    targetX: 0,
    targetZ: -18,
    xp: 35,
    fact: 'Kapal Phinisi asal Sulawesi Selatan dibangun tanpa paku besi oleh para perajin kapal tradisional Konjo.',
  },
];

const DAILY_MISSION_POOL = [
  {
    id: 'daily-lantern',
    title: 'Penjaga Cahaya Festival',
    desc: 'Nyalakan minimal 2 lentera budaya di kepulauan.',
    xp: 25,
    checkDone: st => (st.litLanterns?.length || 0) >= 2,
  },
  {
    id: 'daily-kitchen',
    title: 'Koki Ramah Nusantara',
    desc: 'Sajikan minimal 1 hidangan di Kedai Jamuan 3D.',
    xp: 25,
    checkDone: st => (st.servedStalls?.length || 0) >= 1,
  },
  {
    id: 'daily-shop',
    title: 'Bendahara Bazar Asia',
    desc: 'Selesaikan minimal 1 transaksi mata uang di Kios Suvenir.',
    xp: 25,
    checkDone: st => (st.shopCurrencies?.length || 0) >= 1,
  },
  {
    id: 'daily-artifact',
    title: 'Kurator Balai Agung',
    desc: 'Temukan minimal 3 artefak budaya tersembunyi.',
    xp: 30,
    checkDone: st => (st.foundArtifacts?.length || 0) >= 3,
  },
  {
    id: 'daily-tea',
    title: 'Tamu Rumah Teh Sakura',
    desc: 'Selesaikan 1 Upacara Seduh Teh & Aksara di Pulau Timur.',
    xp: 30,
    checkDone: st => (st.teaCeremonies?.length || 0) >= 1,
  },
  {
    id: 'daily-scope',
    title: 'Pengamat Cakrawala',
    desc: 'Amati minimal 2 arah benua lewat Teleskop Observasi Barat.',
    xp: 25,
    checkDone: st => (st.telescopeSpots?.length || 0) >= 2,
  },
  {
    id: 'daily-courier',
    title: 'Kurir Jalur Sutra',
    desc: 'Antar 1 paket budaya dari Nakhoda Pelabuhan Selatan.',
    xp: 30,
    checkDone: st => (st.courierDeliveries?.length || 0) >= 1,
  },
];

export function buildDailyMissions(dateKey = '2026-12-27') {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = ((hash * 31) + dateKey.charCodeAt(i)) >>> 0;
  }
  const picked = [];
  const total = DAILY_MISSION_POOL.length;
  for (let i = 0; i < 3; i++) {
    const idx = (hash + i * 2) % total;
    picked.push(DAILY_MISSION_POOL[idx]);
  }
  return picked;
}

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

export function buildDetectiveCase(seedIndex = 0, catalog = [], difficulty = 'standard') {
  const pool = catalog.length >= 12
    ? catalog.filter(c => ASIA_FACTS[c.id])
    : Object.keys(ASIA_FACTS).map(id => ({ id, name: id, region: 'Asia' }));
  const target = pool[(seedIndex * 9 + 2) % pool.length];
  const fact = ASIA_FACTS[target.id];
  const neighbors = (fact.neighbors || [])
    .map(nid => pool.find(c => c.id === nid)?.name || nid)
    .slice(0, 2);

  const distractorCount = difficulty === 'expert' ? 5 : 3;
  const candidates = [target, ...pickDistinctIds(pool, target.id, distractorCount, seedIndex * 13 + 7)]
    .sort((a, b) => a.name.localeCompare(b.name));

  return {
    caseId: `case-${target.id}-${seedIndex}-${difficulty}`,
    difficulty,
    targetId: target.id,
    targetName: target.name,
    targetRegion: target.region,
    targetCapital: fact.capital,
    targetLanguage: fact.language,
    targetScript: fact.script,
    title: difficulty === 'expert' ? 'Kasus Ahli · Kompas Jalur Sutra' : 'Misteri Kompas yang Tertinggal',
    brief: 'Sebuah kompas ukir berukiran aksara Asia tertinggal di Alun-Alun. Temui minimal 2 dari 4 saksi 3D di pulau untuk mengumpulkan petunjuk negara asalnya!',
    cluesByWitness: {
      'npc-witness-0': {
        witnessName: 'Pedagang Rempah Bazar',
        clueTag: 'region',
        politeGreeting: `Ucapkan "${fact.reading}" sambil tersenyum ramah`,
        rudeGreeting: 'Langsung tanya tanpa menyapa dulu',
        clearClue: `Pemilik kompas ini berasal dari kawasan ${target.region} dan fasih berbahasa ${fact.language}.`,
        vagueClue: `Hmm, sepertinya dia datang dari kawasan ${target.region}.`,
      },
      'npc-witness-1': {
        witnessName: 'Nakhoda Dermaga',
        clueTag: 'capital',
        politeGreeting: 'Beri salam hormat dan tanyakan rute kapalnya',
        rudeGreeting: 'Desak nakhoda membuka catatan pelabuhan',
        clearClue: `Tiket kepulangannya bertuliskan kota tujuan ibu kota ${fact.capital}.`,
        vagueClue: `Ibu kota tujuannya diawali huruf "${fact.capital.charAt(0)}".`,
      },
      'npc-witness-2': {
        witnessName: 'Penjaga Gerbang Timur',
        clueTag: 'script',
        politeGreeting: 'Tundukkan kepala sopan lalu tunjukkan kompasnya',
        rudeGreeting: 'Lambaikan kompas dari jauh sambil berteriak',
        clearClue: `Di bagian belakang kompas tertulis sapaan "${fact.script}" yang dibaca "${fact.reading}".`,
        vagueClue: `Ada aksara unik tertulis di tutup kompasnya.`,
      },
      'npc-witness-3': {
        witnessName: 'Kurator Observatorium',
        clueTag: 'neighbors',
        politeGreeting: 'Minta izin melihat peta koleksi observatorium',
        rudeGreeting: 'Ambil peta di meja tanpa izin',
        clearClue: neighbors.length
          ? `Negaranya berdekatan dengan ${neighbors.join(' dan ')}.`
          : `Negaranya terletak strategis di jalur lintas ${target.region}.`,
        vagueClue: `Ia sempat menyebut kebiasaan lokal: ${fact.etiquette}`,
      },
    },
    candidates: candidates.map(c => {
      const cf = ASIA_FACTS[c.id] || {};
      return {
        id: c.id,
        name: c.name,
        region: c.region,
        capital: cf.capital || '',
        language: cf.language || '',
        script: cf.script || '',
      };
    }),
    solutionNote: `Pemilik kompas berasal dari ${target.name} (ibu kota ${fact.capital}, bahasa ${fact.language}, sapaan "${fact.reading}").`,
  };
}
