import { ASIA_FACTS } from '../asia-facts.mjs';

const stepChoices = (label, items) => ({
  label,
  options: items.map(([id, text, ok, color]) => ({ id, label: text, ok, color })),
});

const kitchenOrder = (id, country, stallName, dish, guest, request, steps, etiquetteNote) => ({
  id,
  country,
  stallName,
  dish,
  guest,
  request,
  steps: steps.map(([label, items]) => stepChoices(label, items)),
  etiquetteNote,
});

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
    request: 'Sajikan mi beras pipih banh pho, kaldu bintang lawang hangat, serta daun ketumbar dan jeruk nipis segar.',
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
  kitchenOrder(
    'THA',
    'Thailand',
    'Kios Malam Bangkok',
    'Pad Thai Asam Jawa',
    'Mas Chai · Pengemudi Tuk-Tuk',
    'Tumis mi beras dengan saus asam jawa, kacang tanah sangrai, dan siapkan alat makan sesuai kebiasaan lokal.',
    [
      ['1. Pilih Mi & Saus', [['tam', 'Mi Beras & Saus Asam Jawa', true, 0xb8662c], ['krim', 'Saus Krim Putih', false, 0xeee8d6], ['miso', 'Sup Miso Tahu', false, 0xc29356]]],
      ['2. Pilih Taburan Khas', [['peanut', 'Kacang Sangrai, Tauge & Jeruk Nipis', true, 0xd9a24e], ['keju', 'Parutan Keju', false, 0xedd57b], ['kismis', 'Kismis & Kayu Manis', false, 0x7b4c38]]],
      ['3. Etiket Alat Makan di Thailand', [['spoon', 'Sendok di tangan kanan, garpu pendorong di kiri', true, 0x3b805b], ['fork', 'Garpu langsung dimasukkan ke mulut untuk nasi', false, 0x9b3a32], ['knife', 'Pisau besar untuk memotong mi beras', false, 0x757b82]]],
    ],
    'Di Thailand, sendok digunakan untuk menyuap makanan sedangkan garpu membantu mendorong makanan ke sendok.',
  ),
  kitchenOrder(
    'IND',
    'India',
    'Kedai Rempah Jaipur',
    'Biryani Rempah & Masala Chai',
    'Ibu Meera · Penenun Sutra',
    'Sajikan nasi basmati berbumbu kunyit-kapulaga bersama segelas Masala Chai hangat yang harum.',
    [
      ['1. Pilih Beras Utama', [['basmati', 'Beras Basmati Panjang & Kunyit', true, 0xe8b948], ['ketan', 'Beras Ketan Hitam', false, 0x453b4a], ['soba', 'Mi Soba Dingin', false, 0x9e9584]]],
      ['2. Pilih Seduhan Pendamping', [['chai', 'Masala Chai Susu, Jahe & Kapulaga', true, 0xb8763e], ['soda', 'Air Soda Mint Dingin', false, 0x96d1c6], ['dashi', 'Kaldu Rumput Laut', false, 0x6f8c68]]],
      ['3. Etiket Menyantap Hidangan', [['right-hand', 'Sajikan untuk dinikmati dengan tangan kanan', true, 0x3b805b], ['left-hand', 'Arahkan makan memakai tangan kiri', false, 0x9b3a32], ['blow', 'Tiup keras uap teh tamu sebelum disajikan', false, 0x7e5446]]],
    ],
    'Di banyak wilayah India, makan dan menyerahkan sajian dilakukan dengan tangan kanan sebagai bentuk kesopanan.',
  ),
  kitchenOrder(
    'TUR',
    'Turki',
    'Kedai Teh Bosporus',
    'Teh Tulip Çay & Baklava Pistachio',
    'Pak Emre · Pembuat Keramik',
    'Tuangkan teh hitam Turki ke gelas kaca ramping berbentuk tulip dan sajikan baklava kacang pistachio.',
    [
      ['1. Pilih Gelas Saji', [['tulip', 'Gelas Kaca Ramping Bentuk Tulip', true, 0xb33b24], ['bowl', 'Mangkuk Sup Keramik Besar', false, 0xd6cfc0], ['mug', 'Gelas Plastik Bertutup', false, 0x99a6b0]]],
      ['2. Pilih Kudapan Manis', [['baklava', 'Baklava Lapis Pistachio & Madu', true, 0xd9a13b], ['kimchi', 'Kimchi Sawi Fermentasi', false, 0xc23e2b], ['sambal', 'Kerupuk Udang Pedas', false, 0xe6955a]]],
      ['3. Etiket Menjamu Tamu di Turki', [['warm', 'Tawarkan isi ulang hangat sambil menyapa ramah', true, 0x3b805b], ['rush', 'Langsung angkat gelas sebelum tamu selesai', false, 0x9b3a32], ['milk', 'Tambahkan es batu & susu kental ke teh tulip', false, 0x8db2c7]]],
    ],
    'Teh Çay dalam gelas tulip adalah lambang persahabatan di Turki — gelas bening memperlihatkan warna merah delima teh.',
  ),
  kitchenOrder(
    'CHN',
    'Tiongkok',
    'Rumah Dim Sum Kanton',
    'Dim Sum Kukus & Teh Oolong',
    'Paman Wei · Kaligrafer',
    'Kukus pangsit hakau dalam keranjang bambu, seduh teh oolong, dan ingat etika ketuk jari saat teh dituangkan.',
    [
      ['1. Pilih Wadah Kukus', [['bamboo', 'Keranjang Kukus Bambu Bulat', true, 0xd9b372], ['pan', 'Wajan Besi Datar', false, 0x52575e], ['jar', 'Toples Kaca Dingin', false, 0x9db8bf]]],
      ['2. Pilih Teh Pendamping Yum Cha', [['oolong', 'Teh Oolong atau Pu-erh Hangat', true, 0xa66a2e], ['syrup', 'Sirup Stroberi Dingin', false, 0xd45b78], ['coffee', 'Kopi Espresso Hitam', false, 0x3d2a20]]],
      ['3. Etiket Terima Kasih Saat Teh Dituang', [['tap', 'Ketuk pelan dua jari ke meja (gestur terima kasih)', true, 0x3b805b], ['flip', 'Balikkan cangkir di atas meja', false, 0x9b3a32], ['stick', 'Tusuk dim sum dengan satu sumpit', false, 0x7d4c3e]]],
    ],
    'Dalam tradisi Yum Cha Kanton, mengetukkan dua jari perlahan ke meja adalah simbol terima kasih tanpa memutus obrolan.',
  ),
  kitchenOrder(
    'MYS',
    'Malaysia',
    'Gerai Pagi Melaka',
    'Nasi Lemak & Teh Tarik',
    'Kak Aisyah · Arsitek',
    'Hidangkan nasi santan daun pandan di atas daun pisang dengan sambal bilis dan teh tarik berbusa lembut.',
    [
      ['1. Pilih Nasi & Alas', [['lemak', 'Nasi Santan Pandan beralas Daun Pisang', true, 0x4f8a4b], ['roti', 'Roti Tawar Putih', false, 0xefe9da], ['ramen', 'Mi Keriting Kuah Kecap', false, 0xd9ba77]]],
      ['2. Pilih Lauk Khas', [['sambal', 'Sambal Ikan Bilis, Kacang & Telur Rebus', true, 0xa63326], ['wasabi', 'Sashimi & Kecap Asin', false, 0xd97368], ['jam', 'Selai Buah & Mentega', false, 0xb8536a]]],
      ['3. Minuman & Etiket Saji', [['tarik', 'Teh Tarik Hangat disajikan dengan tangan kanan', true, 0xc98a42], ['left', 'Sodorkan gelas memakai tangan kiri', false, 0x9b3a32], ['cold', 'Es Krim Cokelat di atas nasi', false, 0x6b4734]]],
    ],
    'Nasi Lemak beralas daun pisang memancarkan aroma pandan dan santan khas; sajikan dengan tangan kanan.',
  ),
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
  'toy-gambang': 'TOK-TAK! Bilah kayu Gambang Jawa berdentang hangat dalam laras Slendro — pengisi melodi cepat pada ansambel gamelan.',
  'toy-saron': 'TING! Bilah perunggu Saron berbunyi nyaring — pemegang melodi pokok (balungan) dalam orkestra gamelan Jawa.',
  'toy-kendang': 'TAK-DUNG! Kendang Jawa menabuh irama — pemimpin tempo dan dinamika seluruh penabuh gamelan Nusantara.',
  'toy-bonang': 'NONG-NING! Pencu perunggu Bonang Barung mengalun bersahut-sahutan menghiasi melodi gamelan.',
  'toy-kenong': 'NONG! Kenong perunggu bergema bulat sebagai penanda jeda irama sebelum ketukan Gong Agung.',
  'toy-cat': 'Maneki-neko melompat ceria! Patung kucing melambai dari Jepang ini melambangkan keramahan dan sambutan hangat.',
  'toy-boat': 'Perahu Phinisi berayun di dermaga! Kapal kayu dua tiang khas Sulawesi Selatan ini diakui sebagai warisan budaya dunia.',
  'toy-telescope': 'Dari Bukit Observasi, keempat pulau negara dan Alun-Alun Sapa Asia terlihat terang benderang — dari Gerbang Torii di timur sampai Gateway of India di barat!',
  'toy-chime': 'Kling! Lonceng angin stepa berdenting mengikuti hembusan angin gunung dari Asia Tengah.',
  'toy-bell': 'Gema lembut Lonceng Kuil Taman Sakura mengalun di bawah kelopak bunga — simbol ketenangan sebelum memulai perjalanan.',
  'toy-bedug': 'DUG! DUG! Bedug kayu Nusantara bertalu hangat menyambut senja di Alun-Alun Desa Festival.',
  'toy-prayer-wheel': 'Kincir Doa Himalaya berputar tenang diterpa angin bukit utara, membawa pesan damai melintasi empat pulau negara.',
  'interior-grand-hall': 'Hangatnya perapian Balai Agung Sapa Asia! Di sini terpajang koleksi artefak temuanmu dan Papan Misi Harian.',
  'interior-sakura-house': 'Aroma teh hijau hangat menyambut di Rumah Teh Sakura — tradisi omotenashi untuk menjamu setiap penjelajah.',
};

const teaEntry = (id, countryId, title, origin, leaf, temp, note) => ({
  id,
  countryId,
  title,
  origin,
  leafOptions: leaf.map(([oid, label, ok]) => ({ id: oid, label, ok: Boolean(ok) })),
  tempOptions: temp.map(([tid, label, ok]) => ({ id: tid, label, ok: Boolean(ok) })),
  note,
});

export const TEA_CEREMONIES = [
  teaEntry('tea-jpn', 'JPN', 'Upacara Matcha Uji', 'Kyoto, Jepang',
    [['matcha', 'Bubuk Matcha Halus & Kocokan Bambu Chasen', 1], ['black-ice', 'Teh Hitam Dingin dengan Sirup Karamel', 0], ['chili', 'Daun Mint & Lada Hitam', 0]],
    [['80c', 'Air Hangat 80°C (menjaga rasa umami lembut)', 1], ['100c', 'Air Mendidih 100°C agar cepat pahit', 0], ['10c', 'Air Es 10°C langsung', 0]],
    'Matcha dikocok dengan air sekitar 80°C memakai chasen bambu membentuk busa lembut (usucha) tanpa rasa pahit berlebih.'),
  teaEntry('tea-idn', 'IDN', 'Seduhan Teh Melati Poci', 'Tegal & Jawa Tengah, Indonesia',
    [['jasmine', 'Teh Wangi Melati dalam Poci Tanah Liat', 1], ['pine', 'Daun Pinus Kering', 0], ['coffee', 'Biji Kopi Sangrai Kasar', 0]],
    [['90c', 'Air Panas 90°C + Gula Batu tanpa diaduk keras', 1], ['15c', 'Air Dingin tanpa diseduh', 0], ['milk', 'Direbus bersama krim keju', 0]],
    'Tradisi Teh Poci memakai teko tanah liat dan gula batu — poci tidak disikat bagian dalamnya agar aroma teh makin kaya.'),
  teaEntry('tea-kor', 'KOR', 'Darye · Teh Hijau Boseong', 'Boseong, Korea Selatan',
    [['nokcha', 'Daun Teh Hijau Muda Nokcha', 1], ['soda', 'Air Soda Jeruk Nipis', 0], ['garlic', 'Bawang Putih Sangrai', 0]],
    [['75c', 'Air 75°C didinginkan dulu di mangkuk sugu', 1], ['100c', 'Air Mendidih 100°C selama 15 menit', 0], ['5c', 'Es Serut Penuh', 0]],
    'Dalam tradisi Darye Korea, air panas dituang ke mangkuk pendingin (sugu) dulu agar suhu pas menjaga aroma daun muda.'),
  teaEntry('tea-ind', 'IND', 'Masala Chai Rempah', 'Jaipur & Assam, India',
    [['assam', 'Teh Hitam Assam, Kapulaga, Jahe & Kayu Manis', 1], ['nori', 'Rumput Laut Panggang', 0], ['soy', 'Kedelai Fermentasi', 0]],
    [['simmer', 'Didihkan perlahan bersama susu hangat', 1], ['cold', 'Rendam air dingin 1 menit', 0], ['steam', 'Kukus tanpa air', 0]],
    'Masala Chai direbus perlahan agar aroma kapulaga, jahe, cengkeh, dan susu menyatu sempurna dalam kehangatan.'),
  teaEntry('tea-tur', 'TUR', 'Çaydanlık · Teh Ganda Turki', 'Rize & Istanbul, Turki',
    [['rize', 'Teh Hitam Rize di Teko Atas Ganda (Çaydanlık)', 1], ['matcha', 'Bubuk Matcha dengan Es Batu', 0], ['corn', 'Tepung Jagung Rebus', 0]],
    [['double', 'Seduh pekat di teko atas lalu encerkan air panas teko bawah', 1], ['raw', 'Siram air keran dingin langsung', 0], ['oil', 'Tumis daun teh dengan mentega', 0]],
    'Teko bertingkat Çaydanlık memungkinkan tiap tamu memilih tingkat kepekatan teh (koyu pekat atau açık ringan).'),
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
    direction: 'Timur · Pulau Jepang',
    title: 'Pulau Jepang · Tanjung Sakura & Pagoda',
    camPos: [54, 15, 22],
    lookAt: [86, 7, 4],
    fact: 'Jepang memadukan tradisi gerbang Torii, pagoda kayu lima tingkat, upacara teh chado, serta musim semi mekarnya kelopak sakura (hanami) yang dirayakan setiap tahun.',
    highlight: 'Landmark terlihat: Gerbang Torii Merah, Rumah Teh Sakura & Pagoda 5 Tingkat',
  },
  {
    id: 'scope-center',
    direction: 'Tengah · Alun-Alun Sapa Asia',
    title: 'Alun-Alun Pusat & 4 Jembatan Negara',
    camPos: [-22, 16, 24],
    lookAt: [0, 5, 0],
    fact: 'Alun-Alun Sapa Asia menjadi titik temu empat jembatan yang menghubungkan Pulau Indonesia, Jepang, Tiongkok, dan India.',
    highlight: 'Landmark terlihat: Air Mancur Bertingkat, Altar 4 Pusaka & 4 Jembatan Negara',
  },
  {
    id: 'scope-north',
    direction: 'Utara · Pulau Tiongkok',
    title: 'Pulau Tiongkok · Bukit Bambu & Pagoda',
    camPos: [-24, 18, -48],
    lookAt: [16, 10, -90],
    fact: 'Tiongkok dikenal dengan hutan bambu, pagoda segidelapan, arsitektur kuil beratap emas seperti Kuil Jing\'an, dan kapal dagang jung berlayar tiga.',
    highlight: 'Landmark terlihat: Kuil Jing\'an, Pagoda Oktagonal, Balai Agung & Hutan Bambu',
  },
  {
    id: 'scope-south',
    direction: 'Selatan · Pulau Indonesia',
    title: 'Pulau Indonesia · Dermaga Phinisi & Joglo',
    camPos: [26, 16, 72],
    lookAt: [-16, 6, 108],
    fact: 'Indonesia sebagai negara kepulauan terbesar di dunia mewarisi arsitektur Candi Bentar, Pendopo Joglo dengan gamelan Jawa, dan kapal Phinisi Sulawesi Selatan.',
    highlight: 'Landmark terlihat: Candi Bentar, Pendopo Joglo, Stupa Borobudur & Kapal Phinisi',
  },
  {
    id: 'scope-west',
    direction: 'Barat · Pulau India',
    title: 'Pulau India · Gateway of India & Bazar Rempah',
    camPos: [-60, 14, 42],
    lookAt: [-92, 8, 18],
    fact: 'India terkenal dengan monumen bersejarah Gateway of India di Mumbai, budaya teh rempah Masala Chai, bazar lentera warna-warni, dan warisan astronomi Jantar Mantar.',
    highlight: 'Landmark terlihat: Gateway of India, Kios Chai Mumbai & Bazar Rempah',
  },
];

export const COURIER_MISSIONS = [
  {
    id: 'courier-archive',
    title: 'Buku Log Pelabuhan Phinisi',
    item: 'Jurnal Ekspedisi Kapal Phinisi',
    fromLabel: 'Pulau Indonesia (Selatan)',
    targetId: 'grand-hall',
    targetLabel: 'Pulau Tiongkok · Balai Agung',
    targetX: 0,
    targetZ: -76,
    xp: 35,
    fact: 'Kapal Phinisi asal Sulawesi Selatan dibangun menggunakan pasak kayu tanpa paku besi oleh para perajin kapal tradisional Konjo dan berlayar hingga pelabuhan Tiongkok.',
  },
  {
    id: 'courier-silk',
    title: 'Gulungan Sutra & Teh Nusantara',
    item: 'Kain Tenun & Teh Melati',
    fromLabel: 'Pulau Indonesia (Selatan)',
    targetId: 'sakura-house',
    targetLabel: 'Pulau Jepang · Rumah Teh Sakura',
    targetX: 88,
    targetZ: 0,
    xp: 45,
    fact: 'Jalur laut Asia Timur dan Tenggara mempertemukan tradisi teh, keramik, dan tekstil dari Indonesia hingga Jepang.',
  },
  {
    id: 'courier-spice',
    title: 'Paket Rempah Pala & Cengkeh',
    item: 'Peti Rempah Maluku',
    fromLabel: 'Pulau Indonesia (Selatan)',
    targetId: 'kitchen',
    targetLabel: 'Pulau India · Rumah Jamuan & Bazar',
    targetX: -78,
    targetZ: -28,
    xp: 35,
    fact: 'Cengkeh dan pala dari Kepulauan Maluku dahulu berlayar ribuan kilometer menuju pelabuhan perdagangan rempah di India hingga Timur Tengah.',
  },
  {
    id: 'courier-chart',
    title: 'Peta Bintang Astrolab',
    item: 'Gulungan Peta Astronomi',
    fromLabel: 'Pulau Indonesia (Selatan)',
    targetId: 'observatory',
    targetLabel: 'Pulau India · Rumah Astronom',
    targetX: -126,
    targetZ: 0,
    xp: 45,
    fact: 'Para navigator pelabuhan Asia menggunakan peta rasi bintang dan instrumen astronomi untuk membaca musim angin monsun barat dan timur.',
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

const witnessCue = (witnessName, clueTag, politeGreeting, rudeGreeting, clearClue, vagueClue) => ({
  witnessName,
  clueTag,
  politeGreeting,
  rudeGreeting,
  clearClue,
  vagueClue,
});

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
      'npc-witness-0': witnessCue(
        'Pedagang Rempah Bazar',
        'region',
        `Ucapkan "${fact.reading}" sambil tersenyum ramah`,
        'Langsung tanya tanpa menyapa dulu',
        `Pemilik kompas ini berasal dari kawasan ${target.region} dan fasih berbahasa ${fact.language}.`,
        `Hmm, sepertinya dia datang dari kawasan ${target.region}.`,
      ),
      'npc-witness-1': witnessCue(
        'Nakhoda Dermaga',
        'capital',
        'Beri salam hormat dan tanyakan rute kapalnya',
        'Desak nakhoda membuka catatan pelabuhan',
        `Tiket kepulangannya bertuliskan kota tujuan ibu kota ${fact.capital}.`,
        `Ibu kota tujuannya diawali huruf "${fact.capital.charAt(0)}".`,
      ),
      'npc-witness-2': witnessCue(
        'Penjaga Gerbang Timur',
        'script',
        'Tundukkan kepala sopan lalu tunjukkan kompasnya',
        'Lambaikan kompas dari jauh sambil berteriak',
        `Di bagian belakang kompas tertulis sapaan "${fact.script}" yang dibaca "${fact.reading}".`,
        'Ada aksara unik tertulis di tutup kompasnya.',
      ),
      'npc-witness-3': witnessCue(
        'Kurator Observatorium',
        'neighbors',
        'Minta izin melihat peta koleksi observatorium',
        'Ambil peta di meja tanpa izin',
        neighbors.length
          ? `Negaranya berdekatan dengan ${neighbors.join(' dan ')}.`
          : `Negaranya terletak strategis di jalur lintas ${target.region}.`,
        `Ia sempat menyebut kebiasaan lokal: ${fact.etiquette}`,
      ),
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

export const LANDMARK_LORE = [
  // Pulau Indonesia (Selatan) — 4 bangunan & objek khas
  {
    id: 'lore-candi-bentar',
    country: 'Indonesia',
    countryEn: 'Indonesia',
    island: 'Pulau Indonesia (Selatan)',
    islandEn: 'Indonesia Island (South)',
    category: 'Arsitektur Sakral',
    categoryEn: 'Sacred Architecture',
    era: 'Abad ke-14 · Era Majapahit & Bali',
    eraEn: '14th Century · Majapahit & Bali Era',
    name: 'Candi Bentar (Gerbang Terbelah)',
    nameEn: 'Candi Bentar (Split Gateway)',
    image: '/landing/media/minigame/lore/lore-candi-bentar.png',
    imageCaption: 'Foto nyata Gerbang Candi Bentar di Pura Lempuyang Luhur, Bali (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of a Balinese Candi Bentar split gate at Pura Lempuyang Luhur (Wikimedia Commons)',
    x: 8.6,
    z: 54.6,
    lookAt: [0, 5.2, 52.0],
    camPos: [12.5, 5.8, 64.0],
    summary: 'Candi Bentar adalah gerbang khas arsitektur Jawa Timur dan Bali yang berbentuk seperti satu candi utuh yang terbelah dua secara simetris. Gerbang ini menandai pintu masuk menuju halaman luar pura, keraton, atau kawasan adat.',
    summaryEn: 'Candi Bentar is an iconic East Javanese and Balinese gateway shaped like a single temple cleanly split into two symmetrical halves, marking the ceremonial entrance to temples, palaces, and cultural courtyards.',
    facts: [
      'Dua sisi simetrisnya melambangkan konsep Rwa Bhineda — keseimbangan harmonis antara dua hal berlawanan di alam semesta.',
      'Bentuk aslinya terinspirasi dari legenda pembelahan Gunung Mahameru dan sudah dikenal sejak masa Kerajaan Majapahit (seperti Candi Wringin Lawang di Trowulan).',
      'Bagian dalam kedua sisinya dibiarkan rata tanpa ukiran, seolah baru saja dibelah menjadi dua bagian yang serasi.',
    ],
    factsEn: [
      'Its twin halves symbolize Rwa Bhineda — the Balinese philosophy of balance between opposing forces in the universe.',
      'Its silhouette dates back to the 14th-century Majapahit Kingdom, seen in historic brickwork like Wringin Lawang in Trowulan.',
      'The inner facing walls are left flat and unadorned as if a single temple tower had been split right down the center.',
    ],
  },
  {
    id: 'lore-joglo',
    country: 'Indonesia',
    countryEn: 'Indonesia',
    island: 'Pulau Indonesia (Selatan)',
    islandEn: 'Indonesia Island (South)',
    category: 'Arsitektur Vernakular',
    categoryEn: 'Vernacular Architecture',
    era: 'Tradisi Klasik Jawa Tengah & DIY',
    eraEn: 'Classical Central Java & Yogyakarta',
    name: 'Pendopo Joglo & Ansambel Gamelan',
    nameEn: 'Javanese Joglo Pavilion & Gamelan',
    image: '/landing/media/minigame/lore/lore-joglo.png',
    imageCaption: 'Foto nyata rumah tradisional Joglo Pencu khas Kudus, Jawa Tengah (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of a traditional Javanese Joglo Pencu house in Kudus (Wikimedia Commons)',
    x: -21.5,
    z: 97.5,
    lookAt: [-32.0, 5.6, 104.0],
    camPos: [-15.5, 6.2, 91.5],
    summary: 'Pendopo Joglo adalah ruang depan terbuka tanpa dinding pada rumah tradisional Jawa. Atap limas bertingkatnya yang menjulang (tajug) ditopang oleh empat pilar kayu jati utama bernama Saka Guru dan digunakan untuk musyawarah warga, menyambut tamu, serta pementasan gamelan.',
    summaryEn: 'The Pendopo Joglo is the open-sided front pavilion of a traditional Javanese house. Its steep tiered roof rests on four central teak pillars called Saka Guru and serves as a welcoming hall for community gatherings and gamelan performances.',
    facts: [
      'Empat tiang utama Saka Guru melambangkan empat penjuru angin dan menopang struktur tumpangsari berukir tanpa paku besi.',
      'Rancangan terbuka tanpa dinding membuat sirkulasi udara tropis tetap sejuk dan mencerminkan sifat keterbukaan tuan rumah.',
      'Di sekeliling pendopo ini kamu bisa memainkan 6 instrumen Gamelan laras Slendro: Gong, Gambang, Saron, Kendang, Bonang, dan Kenong!',
    ],
    factsEn: [
      'Four central Saka Guru pillars symbolize the four cardinal directions and support carved tumpangsari beams using wooden joinery.',
      'The open wall-free layout keeps the hall naturally cool in the tropics while symbolizing hospitality to every visitor.',
      'Around this pavilion you can play all 6 Slendro Gamelan instruments: Gong, Gambang, Saron, Kendang, Bonang, and Kenong!',
    ],
  },
  {
    id: 'lore-borobudur',
    country: 'Indonesia',
    countryEn: 'Indonesia',
    island: 'Pulau Indonesia (Selatan)',
    islandEn: 'Indonesia Island (South)',
    category: 'Situs Warisan Dunia UNESCO',
    categoryEn: 'UNESCO World Heritage',
    era: 'Abad ke-8–9 M · Wangsa Syailendra',
    eraEn: '8th–9th Century · Sailendra Dynasty',
    name: 'Stupa Candi Borobudur',
    nameEn: 'Borobudur Temple Stupa',
    image: '/landing/media/minigame/lore/lore-borobudur.png',
    imageCaption: 'Foto nyata teras stupa berlubang Arupadhatu Candi Borobudur, Magelang (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of Borobudur Temple bell stupas in Magelang, Java (Wikimedia Commons)',
    x: -19.2,
    z: 119.8,
    lookAt: [-24.0, 5.2, 125.0],
    camPos: [-13.5, 6.4, 114.0],
    summary: 'Candi Borobudur di Magelang, Jawa Tengah adalah candi Buddha terbesar di dunia. Dibangun dari susunan balok batu andesit vulkanik tanpa semen, bangunannya menggambarkan perjalanan spiritual manusia menuju pencerahan melalui tiga tingkatan kosmologi.',
    summaryEn: 'Located in Magelang, Central Java, Borobudur is the world\'s largest Buddhist temple. Built from interlocking volcanic andesite stone blocks without mortar, its stepped mandala guides visitors upward through three realms of spiritual enlightenment.',
    facts: [
      'Terdiri dari tiga zona utama: Kamadhatu (dunia nafsu), Rupadhatu (dunia wujud penuh relief), dan Arupadhatu (teras bundar penuh stupa berlubang).',
      'Memiliki 2.672 panel relief batu dan 504 arca Buddha, dengan 72 stupa berlubang yang mengelilingi stupa induk di puncaknya.',
      'Ditetapkan sebagai Situs Warisan Dunia UNESCO pada tahun 1991 dan menjadi ikon arsitektur batu kuno Asia Tenggara.',
    ],
    factsEn: [
      'Structured into three cosmological levels: Kamadhatu (desire), Rupadhatu (form), and Arupadhatu (formless circular terraces).',
      'Features 2,672 carved stone relief panels, 504 Buddha statues, and 72 perforated bell-shaped stupas ringing the central dome.',
      'Inscribed as a UNESCO World Heritage Site in 1991 as a masterpiece of Southeast Asian stone architecture.',
    ],
  },
  {
    id: 'lore-lighthouse',
    country: 'Indonesia',
    countryEn: 'Indonesia',
    island: 'Pulau Indonesia (Selatan)',
    islandEn: 'Indonesia Island (South)',
    category: 'Navigasi Maritim',
    categoryEn: 'Maritime Navigation',
    era: 'Jalur Pelayaran Rempah Nusantara',
    eraEn: 'Nusantara Spice Trade Sea Lanes',
    name: 'Mercusuar & Dermaga Phinisi',
    nameEn: 'Harbor Lighthouse & Phinisi Pier',
    image: '/landing/media/minigame/lore/lore-lighthouse.png',
    imageCaption: 'Foto nyata kapal layar tradisional Phinisi Nusantara (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of a traditional Indonesian Phinisi sailing schooner (Wikimedia Commons)',
    x: 32.5,
    z: 113.5,
    lookAt: [38.0, 9.5, 110.0],
    camPos: [24.0, 9.5, 118.5],
    summary: 'Menara suar pelabuhan memandu kapal-kapal dagang seperti Phinisi agar selamat melintasi karang dan arus malam di perairan Nusantara. Sebagai negara kepulauan terbesar di dunia dengan lebih dari 17.000 pulau, navigasi laut menjadi urat nadi perdagangan rempah Asia.',
    summaryEn: 'Coastal lighthouses guided merchant ships like the Phinisi safely past reefs and night currents across the Indonesian archipelago. With over 17,000 islands, maritime navigation formed the lifeblood of Asia\'s historic spice routes.',
    facts: [
      'Indonesia memiliki salah satu jaringan mercusuar bersejarah tertua di Asia Tenggara, seperti Mercusuar Cikoneng Anyer (1885) di Selat Sunda.',
      'Pelaut Bugis-Makassar memadukan rasi bintang, arah angin monsun, dan cahaya mercusuar untuk berlayar dari Maluku hingga Tiongkok dan India.',
      'Kapal Phinisi di dermaga selatan dirakit memakai pasak kayu tanpa paku besi dan diakui UNESCO sejak 2017.',
    ],
    factsEn: [
      'Indonesia preserves historic 19th-century lighthouses such as Cikoneng Anyer (1885) overlooking the Sunda Strait.',
      'Bugis and Makassar navigators combined star charts, monsoon winds, and coastal beacons to sail from Maluku to China and India.',
      'The Phinisi schooner anchored south is built using wooden dowels without iron nails and joined UNESCO\'s heritage list in 2017.',
    ],
  },

  // Pulau Jepang (Timur) — 4 bangunan & objek khas
  {
    id: 'lore-torii',
    country: 'Jepang',
    countryEn: 'Japan',
    island: 'Pulau Jepang (Timur)',
    islandEn: 'Japan Island (East)',
    category: 'Gerbang Suci Shinto',
    categoryEn: 'Shinto Sacred Gate',
    era: 'Periode Heian hingga Modern',
    eraEn: 'Heian Period to Present',
    name: 'Gerbang Torii Merah (Vermilion)',
    nameEn: 'Vermilion Torii Gate',
    image: '/landing/media/minigame/lore/lore-torii.png',
    imageCaption: 'Foto nyata deretan Gerbang Torii merah di Kuil Fushimi Inari Taisha, Kyoto (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of vermilion Torii gates at Fushimi Inari Taisha, Kyoto (Wikimedia Commons)',
    x: 54.6,
    z: -5.2,
    lookAt: [52.0, 4.5, 0],
    camPos: [42.0, 5.2, -10.0],
    summary: 'Torii adalah gerbang tradisional Jepang yang menandai peralihan dari dunia sehari-hari menuju ruang suci kuil Shinto. Dua tiang tegak dan dua palang melengkung di atasnya menjadi salah satu siluet arsitektur paling ikonik di Asia Timur.',
    summaryEn: 'A Torii is a traditional Japanese gate marking the symbolic threshold between the everyday world and the sacred grounds of a Shinto shrine. Its twin pillars and curved crossbeams form one of East Asia\'s most recognizable silhouettes.',
    facts: [
      'Warna merah vermilion (shu-iro) dahulu dipercaya menolak energi buruk sekaligus melindungi kayu gerbang dari pelapukan cuaca.',
      'Menurut etika Jepang, pengunjung dianjurkan berjalan sedikit di sisi kiri atau kanan saat melewati Torii karena bagian tengah (seichu) dihormati sebagai jalur dewa (kami).',
      'Kuil Fushimi Inari di Kyoto terkenal memiliki ribuan gerbang Torii merah yang berjajar sepanjang jalur gunung.',
    ],
    factsEn: [
      'Its vermilion red pigment (shu-iro) was traditionally believed to ward off misfortune while also protecting timber from rain.',
      'Customary etiquette suggests walking slightly to either side of the gate, leaving the center path (seichu) clear out of respect.',
      'Kyoto\'s Fushimi Inari Shrine is famous for thousands of vermilion Torii gates winding across forested mountain trails.',
    ],
  },
  {
    id: 'lore-pagoda-5',
    country: 'Jepang',
    countryEn: 'Japan',
    island: 'Pulau Jepang (Timur)',
    islandEn: 'Japan Island (East)',
    category: 'Arsitektur Kayu Tahan Gempa',
    categoryEn: 'Seismic Timber Architecture',
    era: 'Abad ke-7 · Periode Asuka–Nara',
    eraEn: '7th Century · Asuka–Nara Period',
    name: 'Pagoda Lima Tingkat (Gojunoto)',
    nameEn: 'Five-Storey Pagoda (Gojunoto)',
    image: '/landing/media/minigame/lore/lore-pagoda-5.png',
    imageCaption: 'Foto nyata Pagoda Kayu Lima Tingkat (Gojunoto) Kuil To-ji, Kyoto (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the Five-Storey Wooden Pagoda at To-ji Temple, Kyoto (Wikimedia Commons)',
    x: 90.8,
    z: 21.2,
    lookAt: [98.0, 10.5, 26.0],
    camPos: [85.5, 10.5, 22.0],
    summary: 'Gojunoto adalah menara kayu lima tingkat khas kuil Buddha di Jepang yang terkenal karena daya tahannya yang luar biasa terhadap gempa bumi selama lebih dari seribu tahun.',
    summaryEn: 'The Gojunoto is a five-storey wooden pagoda found at historic Japanese Buddhist temples, celebrated for withstanding severe earthquakes for over a millennium without collapsing.',
    facts: [
      'Di bagian tengahnya terdapat tiang kayu tunggal raksasa (shinbashira) yang bergerak berlawanan arah getaran — menginspirasi peredam gempa modern Tokyo Skytree!',
      'Lima tingkatnya melambangkan lima unsur kosmos dalam tradisi Gorin: Tanah (Chi), Air (Sui), Api (Ka), Angin (Fu), dan Langit (Ku).',
      'Pagoda lima tingkat di Kuil Horyu-ji (Nara, ~607 M) termasuk struktur kayu tertua di dunia yang masih berdiri hingga kini.',
    ],
    factsEn: [
      'Its suspended central timber pillar (shinbashira) sways out of phase during tremors — inspiring the modern damping core of Tokyo Skytree!',
      'The five tiers represent the five cosmic elements (Gorin): Earth, Water, Fire, Wind, and Sky/Void.',
      'The five-storey pagoda at Horyu-ji in Nara (c. 607 CE) is among the oldest surviving wooden structures on Earth.',
    ],
  },
  {
    id: 'lore-teahouse',
    country: 'Jepang',
    countryEn: 'Japan',
    island: 'Pulau Jepang (Timur)',
    islandEn: 'Japan Island (East)',
    category: 'Tradisi Chado & Wabi-Sabi',
    categoryEn: 'Chado & Wabi-Sabi Tradition',
    era: 'Abad ke-16 · Era Sen no Rikyu',
    eraEn: '16th Century · Era of Sen no Rikyu',
    name: 'Chashitsu · Paviliun Teh Taman',
    nameEn: 'Chashitsu · Garden Teahouse',
    image: '/landing/media/minigame/lore/lore-teahouse.png',
    imageCaption: 'Foto nyata rumah teh bersejarah Chashitsu Joan di Taman Urakuen, Jepang (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the historic Joan Chashitsu teahouse in Urakuen, Japan (Wikimedia Commons)',
    x: 108.2,
    z: 11.2,
    lookAt: [114.0, 4.2, 14.0],
    camPos: [102.5, 5.2, 5.5],
    summary: 'Chashitsu adalah rumah teh kecil bernuansa alami dari kayu, bambu, dan kertas washi yang dirancang khusus untuk upacara minum teh (Chado). Kesederhanaannya mengajak setiap tamu melambat dan menghargai momen pertemuan.',
    summaryEn: 'A Chashitsu is an intimate garden teahouse crafted from timber, bamboo, and washi paper specifically for the Japanese tea ceremony (Chado), inviting guests to slow down and cherish quiet hospitality.',
    facts: [
      'Empat prinsip utama Chado yang dirumuskan Sen no Rikyu adalah Wa (harmoni), Kei (hormat), Sei (kemurnian), dan Jaku (ketenangan).',
      'Pintu masuk tradisional chashitsu (nijiriguchi) sengaja dibuat rendah agar setiap tamu — bangsawan maupun rakyat biasa — menunduk setara saat masuk.',
      'Taman di sekitarnya (roji) dilengkapi lentera batu (toro) dan batu pijakan untuk menenangkan pikiran sebelum menyeduh matcha.',
    ],
    factsEn: [
      'Tea master Sen no Rikyu defined four guiding ideals: Wa (harmony), Kei (respect), Sei (purity), and Jaku (tranquility).',
      'Traditional teahouses feature a low entrance (nijiriguchi) so every guest bows in equal humility regardless of social rank.',
      'Surrounding tea gardens (roji) use stone lanterns (toro) and stepping stones to help guests leave daily worries behind.',
    ],
  },
  {
    id: 'lore-jizo-koi',
    country: 'Jepang',
    countryEn: 'Japan',
    island: 'Pulau Jepang (Timur)',
    islandEn: 'Japan Island (East)',
    category: 'Folklor & Taman Zen',
    categoryEn: 'Folklore & Zen Garden',
    era: 'Tradisi Kyoto & Niigata',
    eraEn: 'Kyoto & Niigata Heritage',
    name: 'Kuil Jizo Kyoto & Taman Sakura',
    nameEn: 'Kyoto Jizo Shrine & Sakura Garden',
    image: '/landing/media/minigame/lore/lore-jizo-koi.png',
    imageCaption: 'Foto nyata ikan Koi (Nishikigoi) di kolam taman tradisional Ojiya, Niigata (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of Nishikigoi koi in a traditional garden pond in Ojiya, Niigata (Wikimedia Commons)',
    x: 58.5,
    z: 14.2,
    lookAt: [58.5, 3.0, 11.0],
    camPos: [54.5, 4.4, 18.5],
    summary: 'Di sudut jalan dan taman-taman Kyoto, kuil kayu kecil berisi arca batu Jizo Bosatsu dirawat warga setempat sebagai pelindung para pengelana, anak-anak, dan keselamatan perjalanan lintas pulau.',
    summaryEn: 'Tucked along neighborhood paths and gardens in Kyoto, small wooden shrines housing stone Jizo Bosatsu figures are tended by locals as gentle protectors of travelers and children.',
    facts: [
      'Arca Jizo sering dipakaikan kain atau celemek merah oleh warga sebagai wujud doa keselamatan dan rasa syukur.',
      'Di taman Jepang di sisi timur, kolam ikan Koi (Nishikigoi) yang dibudidayakan di Niigata sejak abad ke-19 melambangkan ketekunan dan persahabatan.',
      'Lonceng kuil perunggu (Bonsho) di dekat taman dibunyikan perlahan untuk menghadirkan gema ketenangan.',
    ],
    factsEn: [
      'Locals often dress stone Jizo statues in red bibs or caps as symbols of gratitude and safe journeys.',
      'Nearby Japanese gardens feature colorful Koi (Nishikigoi) bred in Niigata since the 19th century as emblems of perseverance.',
      'Bronze temple bells (Bonsho) nearby are rung softly to send a calm, meditative resonance across the garden.',
    ],
  },

  // Pulau Tiongkok (Utara) — 4 bangunan & objek khas
  {
    id: 'lore-paifang',
    country: 'Tiongkok',
    countryEn: 'China',
    island: 'Pulau Tiongkok (Utara)',
    islandEn: 'China Island (North)',
    category: 'Gerbang Kehormatan Klasik',
    categoryEn: 'Classical Ceremonial Archway',
    era: 'Dinasti Tang hingga Qing',
    eraEn: 'Tang to Qing Dynasties',
    name: 'Gerbang Paifang (Pailou)',
    nameEn: 'Paifang Ceremonial Archway',
    image: '/landing/media/minigame/lore/lore-paifang.png',
    imageCaption: 'Foto nyata gerbang kehormatan Paifang bersejarah di Desa Tangyue, Tiongkok (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of historic Paifang ceremonial archways in Tangyue Village, China (Wikimedia Commons)',
    x: 7.4,
    z: -53.8,
    lookAt: [0, 5.2, -51.5],
    camPos: [11.5, 5.8, -42.5],
    summary: 'Paifang adalah gerbang lengkung bertingkat khas arsitektur tradisional Tiongkok dengan atap genteng melengkung yang menandai pintu masuk distrik bersejarah, kuil, taman, atau jalan besar.',
    summaryEn: 'A Paifang is a multi-tiered ceremonial archway with upturned tiled roofs from classical Chinese architecture, marking the entrance to historic districts, temples, academies, and grand avenues.',
    facts: [
      'Awalnya berkembang dari gerbang kota (lifang) pada zaman Dinasti Tang sebelum menjadi monumen penghormatan bagi cendekiawan dan tokoh berjasa.',
      'Ujung atapnya yang melengkung ke atas membantu mengalirkan air hujan sekaligus memberi kesan siluet yang ringan dan anggun.',
      'Saat ini Paifang juga menjadi gerbang penyambut ikonik di berbagai kawasan Pecinan (Chinatown) di seluruh dunia.',
    ],
    factsEn: [
      'Evolved from Tang-dynasty neighborhood ward gates (lifang) into monuments honoring scholars, loyalty, and civic virtue.',
      'Its sweeping upturned eaves channel rainwater cleanly away from timber pillars while giving the gateway a graceful silhouette.',
      'Today, ornate Paifang gates also serve as welcoming landmarks for Chinatowns around the globe.',
    ],
  },
  {
    id: 'lore-jingan',
    country: 'Tiongkok',
    countryEn: 'China',
    island: 'Pulau Tiongkok (Utara)',
    islandEn: 'China Island (North)',
    category: 'Arsitektur Kuil Klasik',
    categoryEn: 'Classical Temple Architecture',
    era: 'Berdiri sejak 247 M · Shanghai',
    eraEn: 'Founded 247 CE · Shanghai',
    name: 'Kuil Beratap Emas (Jing\'an Temple)',
    nameEn: 'Golden-Roofed Jing\'an Temple',
    image: '/landing/media/minigame/lore/lore-jingan.png',
    imageCaption: 'Foto nyata atap emas megah Kuil Jing\'an di pusat Kota Shanghai (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the gleaming golden roofs of Jing\'an Temple in Shanghai (Wikimedia Commons)',
    x: 22.8,
    z: -77.0,
    lookAt: [34.0, 7.5, -84.0],
    camPos: [16.5, 8.0, -70.0],
    summary: 'Terinspirasi dari Kuil Jing\'an di Shanghai yang sejarahnya berawal sejak tahun 247 Masehi pada Zaman Tiga Kerajaan. Atap emasnya yang berkilau dan tata ruang bersumbu simetris mencerminkan kemegahan arsitektur kayu klasik Tiongkok.',
    summaryEn: 'Inspired by Shanghai\'s historic Jing\'an Temple, whose origins trace back to 247 CE during the Three Kingdoms era. Its gleaming golden roofs and symmetrical courtyard layout showcase classical Chinese timber mastery.',
    facts: [
      'Arsitektur kuil klasik Tiongkok memakai sistem penyangga kayu bertingkat bernama dougong yang saling mengunci kuat tanpa paku besi.',
      'Nama Jing\'an berarti "Kedamaian dan Ketenangan", menjadikannya oase sejarah di tengah kota modern Shanghai.',
      'Warna merah pada pilar dan kuning keemasan pada atap secara tradisional melambangkan keberuntungan, kehormatan, dan kemuliaan.',
    ],
    factsEn: [
      'Classical Chinese temples use interlocking wooden bracket sets called dougong to distribute heavy roof loads without iron nails.',
      'The name Jing\'an translates to "Peace and Tranquility," standing as a historic sanctuary amid modern Shanghai.',
      'Crimson columns paired with golden roof tiles traditionally symbolize good fortune, dignity, and imperial craftsmanship.',
    ],
  },
  {
    id: 'lore-pagoda-oct',
    country: 'Tiongkok',
    countryEn: 'China',
    island: 'Pulau Tiongkok (Utara)',
    islandEn: 'China Island (North)',
    category: 'Menara Budaya & Navigasi',
    categoryEn: 'Cultural Tower & Landmark',
    era: 'Dinasti Song–Liao (Abad ke-10–13)',
    eraEn: 'Song–Liao Dynasties (10th–13th C.)',
    name: 'Pagoda Oktagonal (Bajiata)',
    nameEn: 'Octagonal Pagoda (Bajiata)',
    image: '/landing/media/minigame/lore/lore-pagoda-oct.png',
    imageCaption: 'Foto nyata Pagoda Oktagonal Liaodi era Dinasti Song di Dingzhou, Tiongkok (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the Song-dynasty octagonal Liaodi Pagoda in Dingzhou, China (Wikimedia Commons)',
    x: 19.5,
    z: -110.5,
    lookAt: [24.0, 9.5, -116.0],
    camPos: [10.0, 8.8, -101.0],
    summary: 'Pagoda berdenah segi delapan (Bajiata) mencapai puncak kejayaannya pada masa Dinasti Song dan Liao. Bentuk oktagonal memberi kestabilan struktural tinggi terhadap angin kencang pegunungan sekaligus menyelaraskan delapan penjuru mata angin.',
    summaryEn: 'Octagonal pagodas (Bajiata) flourished during China\'s Song and Liao dynasties. Their eight-sided plan resists strong mountain winds while symbolizing harmony across all eight compass directions.',
    facts: [
      'Selain sebagai monumen spiritual penyimpan gulungan kitab, pagoda tinggi di tepi sungai dan bukit juga dipakai pelaut sebagai penanda navigasi jarak jauh.',
      'Jumlah tingkat pagoda Tiongkok umumnya ganjil (5, 7, 9, hingga 13 tingkat) karena angka ganjil dianggap membawa energi positif (Yang).',
      'Tiap sudut atapnya sering digantungi lonceng angin kecil yang berdenting lembut saat angin bukit bambu bertiup.',
    ],
    factsEn: [
      'Beyond housing sacred scrolls, tall hilltop and riverside pagodas served travelers and riverboats as long-distance landmarks.',
      'Chinese pagodas almost always have an odd number of storeys (5, 7, 9, or 13), reflecting auspicious Yang harmony.',
      'Small bronze bells hung beneath each upturned eave chime gently whenever mountain breezes sweep across the ridge.',
    ],
  },
  {
    id: 'lore-pavilion',
    country: 'Tiongkok',
    countryEn: 'China',
    island: 'Pulau Tiongkok (Utara)',
    islandEn: 'China Island (North)',
    category: 'Seni Taman Klasik',
    categoryEn: 'Classical Garden Art',
    era: 'Dinasti Ming–Qing · Suzhou & Jiangnan',
    eraEn: 'Ming–Qing · Suzhou & Jiangnan',
    name: 'Paviliun Hutan Bambu (Tingzi)',
    nameEn: 'Bamboo Grove Pavilion (Tingzi)',
    image: '/landing/media/minigame/lore/lore-pavilion.png',
    imageCaption: 'Foto nyata paviliun Taman Klasik Suzhou, Tiongkok (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of a pavilion in the Classical Gardens of Suzhou, China (Wikimedia Commons)',
    x: -18.5,
    z: -93.5,
    lookAt: [-22.0, 4.6, -98.0],
    camPos: [-15.5, 6.2, -91.0],
    summary: 'Tingzi adalah paviliun taman terbuka tanpa dinding yang menjadi pusat keindahan Taman Klasik Tiongkok (seperti di Suzhou). Tempat ini dirancang agar pengunjung bisa berteduh sambil menikmati pemandangan hutan bambu, batu taman, dan puisi.',
    summaryEn: 'A Tingzi is an open-sided garden pavilion at the heart of classical Chinese gardens like those of Suzhou, framed so visitors can rest, sip tea, and admire bamboo groves, sculpted rocks, and calligraphy.',
    facts: [
      'Dalam tradisi sastra Tiongkok, bambu adalah satu dari "Empat Tanaman Mulia" (bersama plum, anggrek, dan krisan) — melambangkan keteguhan dan kelenturan.',
      'Prinsip desain taman Jiangnan dikenal sebagai "meminjam pemandangan" (jiejing): paviliun diposisikan tepat menghadap pegunungan dan jembatan.',
      'Taman Klasik Suzhou telah diakui UNESCO sebagai mahakarya harmoni antara arsitektur manusia dan alam.',
    ],
    factsEn: [
      'In Chinese art, bamboo is one of the "Four Gentlemen" (with plum blossom, orchid, and chrysanthemum), symbolizing resilience and humility.',
      'Classical garden designers use "borrowed scenery" (jiejing), aligning pavilions to frame distant hills, water, and bridges.',
      'The Classical Gardens of Suzhou are UNESCO World Heritage masterpieces celebrating harmony between architecture and nature.',
    ],
  },

  // Pulau India (Barat) — 4 bangunan & objek khas
  {
    id: 'lore-gateway-india',
    country: 'India',
    countryEn: 'India',
    island: 'Pulau India (Barat)',
    islandEn: 'India Island (West)',
    category: 'Monumen Ikonik Maritim',
    categoryEn: 'Iconic Maritime Monument',
    era: 'Selesai 1924 · Mumbai, Maharashtra',
    eraEn: 'Completed 1924 · Mumbai, Maharashtra',
    name: 'Gateway of India',
    nameEn: 'Gateway of India',
    image: '/landing/media/minigame/lore/lore-gateway-india.png',
    imageCaption: 'Foto nyata monumen Gateway of India di tepi Pelabuhan Mumbai (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the Gateway of India overlooking Mumbai Harbor (Wikimedia Commons)',
    x: -83.2,
    z: 31.0,
    lookAt: [-94.0, 8.2, 34.0],
    camPos: [-76.0, 8.0, 22.0],
    summary: 'Gateway of India adalah monumen gerbang batu megah setinggi 26 meter yang berdiri di tepi Pelabuhan Mumbai menghadap Laut Arab. Gaya arsitekturnya yang disebut Indo-Saracenic memadukan lengkung batu Gujarat abad ke-16 dengan kubah dan menara simetris.',
    summaryEn: 'Standing 26 meters tall along the Mumbai waterfront overlooking the Arabian Sea, the Gateway of India blends 16th-century Gujarati stone latticework with classical arches and domes in the Indo-Saracenic style.',
    facts: [
      'Dibangun dari batu basal kuning Kharodi dan beton bertulang, dengan kubah utama berdiameter 15 meter yang diapit empat menara kecil.',
      'Pelabuhan di depan gerbang ini menjadi titik keberangkatan feri menuju Gua Elephanta (Situs Warisan Dunia UNESCO).',
      'Kini Gateway of India menjadi simbol kota Mumbai dan titik kumpul festival budaya serta kuliner jalanan tepi laut.',
    ],
    factsEn: [
      'Constructed from yellow basalt and reinforced concrete, crowned by a 15-meter central dome flanked by four intricate turrets.',
      'The harbor pier directly beside the monument launches ferries to the UNESCO-listed Elephanta Caves.',
      'Today it stands as Mumbai\'s beloved landmark and a lively waterfront gathering spot for festivals and street food.',
    ],
  },
  {
    id: 'lore-khan-bazaar',
    country: 'India',
    countryEn: 'India',
    island: 'Pulau India (Barat)',
    islandEn: 'India Island (West)',
    category: 'Pusat Niaga & Jalur Rempah',
    categoryEn: 'Spice Route Trade Market',
    era: 'Tradisi Bazar Asia Selatan',
    eraEn: 'South Asian Bazaar Heritage',
    name: 'Bazar Rempah & Lentera India',
    nameEn: 'Indian Spice & Lantern Bazaar',
    image: '/landing/media/minigame/lore/lore-khan-bazaar.png',
    imageCaption: 'Foto nyata pasar rempah bersejarah Khari Baoli di Delhi, India (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the historic Khari Baoli spice market in Delhi, India (Wikimedia Commons)',
    x: -74.0,
    z: 12.2,
    lookAt: [-80.0, 4.2, 14.0],
    camPos: [-68.0, 5.2, 18.5],
    summary: 'Selama ribuan tahun, pasar rempah India menjadi poros perdagangan dunia. Dari pesisir Malabar dan Gujarat, lada hitam, kapulaga, kunyit, kayu manis, dan kain tenun warna-warni berlayar melintasi Samudra Hindia hingga Nusantara dan Timur Tengah.',
    summaryEn: 'For millennia, India\'s bustling spice bazaars anchored global maritime trade. From the Malabar and Gujarat coasts, black pepper, cardamom, turmeric, and woven textiles sailed across the Indian Ocean to Nusantara and the Middle East.',
    facts: [
      'Lada hitam dari pesisir Kerala (Malabar) dahulu dijuluki "Emas Hitam" karena nilainya yang sangat tinggi di jalur niaga internasional.',
      'Pasar tradisional India seperti Khari Baoli di Delhi masih aktif menjadi pasar rempah grosir terbesar di Asia hingga sekarang.',
      'Lentera warna-warni dan kain berpola blok kayu (block print) Jaipur menghiasi bazar terutama saat perayaan Diwali.',
    ],
    factsEn: [
      'Black pepper from Kerala\'s Malabar Coast was once prized as "Black Gold" across ancient Asian and Mediterranean trade networks.',
      'Historic Indian markets such as Delhi\'s Khari Baoli remain Asia\'s largest wholesale spice bazaars to this day.',
      'Colorful lanterns and Jaipur wood-block printed textiles brighten bazaar arcades, especially during Diwali celebrations.',
    ],
  },
  {
    id: 'lore-chai-kiosk',
    country: 'India',
    countryEn: 'India',
    island: 'Pulau India (Barat)',
    islandEn: 'India Island (West)',
    category: 'Budaya Kuliner Harian',
    categoryEn: 'Everyday Culinary Heritage',
    era: 'Tradisi Assam & Mumbai',
    eraEn: 'Assam & Mumbai Tradition',
    name: 'Kios Masala Chai Mumbai',
    nameEn: 'Mumbai Masala Chai Kiosk',
    image: '/landing/media/minigame/lore/lore-chai-kiosk.png',
    imageCaption: 'Foto nyata Masala Chai hangat dalam cangkir tanah liat kulhad khas India (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of spiced Masala Chai served in earthen kulhad clay cups (Wikimedia Commons)',
    x: -60.8,
    z: 32.2,
    lookAt: [-64.0, 3.0, 34.0],
    camPos: [-55.5, 4.2, 26.8],
    summary: 'Kios teh pinggir jalan (chai tapri) adalah ruang temu sosial lintas kalangan di seluruh India. Para peracik teh (chai wallah) merebus daun teh hitam Assam bersama susu dan rempah segar seperti kapulaga hijau, jahe, cengkeh, dan kayu manis.',
    summaryEn: 'Roadside tea stalls (chai tapri) serve as lively everyday social hubs across India. Tea makers (chai wallahs) simmer bold Assam black tea with milk and crushed spices like green cardamom, ginger, clove, and cinnamon.',
    facts: [
      'Kata "Chai" berarti teh dan "Masala" berarti campuran rempah — setiap daerah dan keluarga di India punya racikan rempah andalan sendiri.',
      'Di banyak stasiun dan pasar India, Masala Chai disajikan dalam cangkir tanah liat sekali pakai ramah lingkungan bernama kulhad yang menambah aroma bumi hangat.',
      'Assam dan Darjeeling di timur laut India merupakan dua wilayah penghasil teh paling tersohor di dunia.',
    ],
    factsEn: [
      '"Chai" means tea and "Masala" means spice blend — every region and household in India boasts its own aromatic spice mix.',
      'Across Indian markets and railway stations, chai is traditionally poured into biodegradable clay cups called kulhad that add an earthy aroma.',
      'Assam and Darjeeling in northeastern India rank among the world\'s most celebrated tea-growing regions.',
    ],
  },
  {
    id: 'lore-observatory',
    country: 'India',
    countryEn: 'India',
    island: 'Pulau India (Barat)',
    islandEn: 'India Island (West)',
    category: 'Warisan Sains & Astronomi',
    categoryEn: 'Astronomy & Science Heritage',
    era: 'Abad ke-18 · Jantar Mantar, Jaipur',
    eraEn: '18th Century · Jantar Mantar, Jaipur',
    name: 'Observatorium Astronomi (Jantar Mantar)',
    nameEn: 'Astronomy Observatory (Jantar Mantar)',
    image: '/landing/media/minigame/lore/lore-observatory.png',
    imageCaption: 'Foto nyata kompleks observatorium batu Jantar Mantar di Jaipur, India (Wikimedia Commons)',
    imageCaptionEn: 'Real photograph of the Jantar Mantar stone observatory in Jaipur, India (Wikimedia Commons)',
    x: -110.5,
    z: 16.5,
    lookAt: [-116.0, 4.4, 17.0],
    camPos: [-103.5, 6.2, 11.5],
    summary: 'Rumah Astronom di Pulau India terinspirasi dari tradisi astronomi klasik India serta kompleks Jantar Mantar di Jaipur yang dibangun Maharaja Sawai Jai Singh II pada abad ke-18 untuk mengamati pergerakan matahari, bintang, dan kalender musim.',
    summaryEn: 'The Observatory Hall on India Island draws inspiration from India\'s rich astronomical legacy and Jaipur\'s 18th-century Jantar Mantar, built by Maharaja Sawai Jai Singh II to track stars, eclipses, and solar calendars.',
    facts: [
      'Jantar Mantar Jaipur memiliki Samrat Yantra — jam matahari batu terbesar di dunia setinggi 27 meter dengan ketelitian hingga 2 detik!',
      'Matematikawan dan astronom India kuno seperti Aryabhata (abad ke-5 M) telah menghitung rotasi Bumi dan panjang tahun surya dengan sangat akurat.',
      'Jangan lupa intip Teleskop kuningan bertanda bintang emas di bukit sebelah utara rumah ini untuk meneropong 4 pulau negara & Alun-Alun Sapa Asia!',
    ],
    factsEn: [
      'Jaipur\'s Jantar Mantar houses the Samrat Yantra — the world\'s largest stone sundial at 27 meters tall, accurate to 2 seconds!',
      'Ancient Indian astronomer-mathematicians such as Aryabhata (5th century CE) accurately calculated Earth\'s rotation and the solar year.',
      'Try the brass Telescope marked with a golden star on the hill just north of this hall to zoom across all 4 nation islands & Sapa Asia Plaza!',
    ],
  },
];
