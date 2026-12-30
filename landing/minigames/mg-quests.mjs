import { TOTAL_ARTIFACTS, TOTAL_LANTERNS, getUnlockedAccessories } from './mg-storage.mjs';

export const GAMELAN_INSTRUMENT_IDS = [
  'toy-gong',
  'toy-gambang',
  'toy-saron',
  'toy-kendang',
  'toy-bonang',
  'toy-kenong',
];

export const ACCESSORY_QUIZZES = {
  caping: {
    accessoryId: 'caping',
    accessoryName: 'Caping Nusantara',
    accessoryNameEn: 'Nusantara Bamboo Hat',
    npcId: 'npc-harbor-captain',
    npcName: 'Nakhoda Bima · Pulau Indonesia',
    island: 'Pulau Indonesia (Selatan)',
    islandEn: 'Indonesia Island (South)',
    xp: 55,
    title: 'Kuis Budaya Nusantara',
    titleEn: 'Nusantara Culture Quiz',
    intro: 'Jawab 3 pertanyaan tentang warisan bahari dan budaya Nusantara untuk membuka aksesori Caping Nusantara!',
    introEn: 'Answer 3 questions about Nusantara maritime and cultural heritage to unlock the Nusantara Bamboo Hat!',
    questions: [
      {
        q: 'Kapal layar tradisional Phinisi yang dibangun memakai pasak kayu berasal dari provinsi mana di Indonesia?',
        qEn: 'Which Indonesian province is home to the traditional wooden-dowel Phinisi sailing schooner?',
        options: ['Sulawesi Selatan', 'Aceh', 'Bali', 'Kalimantan Barat'],
        optionsEn: ['South Sulawesi', 'Aceh', 'Bali', 'West Kalimantan'],
        answer: 0,
        fact: 'Phinisi dibuat oleh perajin kapal Konjo di Bulukumba, Sulawesi Selatan, dan diakui UNESCO sebagai warisan budaya takbenda.',
        factEn: 'Phinisi schooners are crafted by Konjo shipbuilders in Bulukumba, South Sulawesi, and recognized by UNESCO.',
      },
      {
        q: 'Candi Buddha terbesar di dunia yang menjadi inspirasi miniatur stupa di Pulau Indonesia adalah?',
        qEn: 'Which world-largest Buddhist temple inspired the stupa miniature on Indonesia Island?',
        options: ['Candi Prambanan', 'Candi Borobudur', 'Angkor Wat', 'Candi Muara Takus'],
        optionsEn: ['Prambanan Temple', 'Borobudur Temple', 'Angkor Wat', 'Muara Takus Temple'],
        answer: 1,
        fact: 'Candi Borobudur di Magelang, Jawa Tengah dibangun pada abad ke-8 hingga ke-9 Masehi oleh Wangsa Syailendra.',
        factEn: 'Borobudur Temple in Central Java was built in the 8th to 9th century by the Sailendra Dynasty.',
      },
      {
        q: 'Alat musik bilah perunggu yang memainkan melodi pokok (balungan) dalam gamelan Jawa disebut?',
        qEn: 'Which bronze-bar instrument carries the core melody (balungan) in Javanese gamelan?',
        options: ['Angklung', 'Sasando', 'Saron', 'Kolintang'],
        optionsEn: ['Angklung', 'Sasando', 'Saron', 'Kolintang'],
        answer: 2,
        fact: 'Saron dimainkan dengan tabuh kayu/tanduk dan berpadu dengan Gong, Bonang, Kenong, Gambang, dan Kendang.',
        factEn: 'The Saron is struck with a wooden or horn mallet and plays alongside the Gong, Bonang, Kenong, Gambang, and Kendang.',
      },
    ],
  },
  'sakura-hat': {
    accessoryId: 'sakura-hat',
    accessoryName: 'Topi Kasa Sakura',
    accessoryNameEn: 'Sakura Kasa Hat',
    npcId: 'npc-tea-master',
    npcName: 'Sensei Hana · Pulau Jepang',
    island: 'Pulau Jepang (Timur)',
    islandEn: 'Japan Island (East)',
    xp: 55,
    title: 'Kuis Budaya Jepang',
    titleEn: 'Japanese Culture Quiz',
    intro: 'Jawab 3 pertanyaan tentang tradisi Jepang bersama Sensei Hana untuk membuka aksesori Topi Kasa Sakura!',
    introEn: 'Answer 3 questions about Japanese traditions with Sensei Hana to unlock the Sakura Kasa Hat!',
    questions: [
      {
        q: 'Tradisi menikmati mekarnya bunga sakura di Jepang setiap musim semi disebut?',
        qEn: 'What is the Japanese springtime tradition of viewing blooming cherry blossoms called?',
        options: ['Origami', 'Hanami', 'Ikebana', 'Kabuki'],
        optionsEn: ['Origami', 'Hanami', 'Ikebana', 'Kabuki'],
        answer: 1,
        fact: 'Hanami secara harfiah berarti "melihat bunga", dirayakan bersama keluarga dan teman di bawah pohon sakura setiap musim semi.',
        factEn: 'Hanami literally means "flower viewing," celebrated with friends and family under cherry trees every spring.',
      },
      {
        q: 'Gerbang merah tradisional yang menandai batas suci jalan masuk kuil Shinto di Jepang bernama?',
        qEn: 'What is the traditional vermilion gate marking the entrance to a Japanese Shinto shrine called?',
        options: ['Torii', 'Paifang', 'Candi Bentar', 'Gopuram'],
        optionsEn: ['Torii', 'Paifang', 'Candi Bentar', 'Gopuram'],
        answer: 0,
        fact: 'Gerbang Torii melambangkan peralihan dari dunia sehari-hari menuju ruang sakral kuil Shinto.',
        factEn: 'A Torii gate symbolizes the transition from the everyday world into the sacred grounds of a Shinto shrine.',
      },
      {
        q: 'Seni upacara minum teh tradisional Jepang yang menjunjung harmoni, hormat, dan ketenangan disebut?',
        qEn: 'What is the traditional Japanese tea ceremony emphasizing harmony, respect, and tranquility called?',
        options: ['Bento', 'Haiku', 'Chado (Sado)', 'Sumo'],
        optionsEn: ['Bento', 'Haiku', 'Chado (Sado)', 'Sumo'],
        answer: 2,
        fact: 'Chado ("Jalan Teh") menggunakan bubuk matcha dan kocokan bambu chasen untuk menghadirkan pengalaman omotenashi.',
        factEn: 'Chado ("The Way of Tea") uses powdered matcha and a bamboo chasen whisk to embody omotenashi hospitality.',
      },
    ],
  },
  'curator-cape': {
    accessoryId: 'curator-cape',
    accessoryName: 'Mantel Kurator Sapa Asia',
    accessoryNameEn: 'Sapa Asia Curator Cape',
    npcId: 'npc-astro-guide',
    npcName: 'Astronom Farid · Pulau India',
    island: 'Pulau India (Barat)',
    islandEn: 'India Island (West)',
    xp: 55,
    title: 'Kuis Rempah & Cakrawala India',
    titleEn: 'India Spice & Astronomy Quiz',
    intro: 'Jawab 3 pertanyaan dari Astronom Farid tentang sejarah, astronomi, dan kuliner India untuk membuka Mantel Kurator!',
    introEn: 'Answer 3 questions from Astronomer Farid on Indian history, astronomy, and spices to unlock the Curator Cape!',
    questions: [
      {
        q: 'Monumen bersejarah Gateway of India berdiri menghadap Laut Arab di kota mana?',
        qEn: 'In which Indian city does the historic Gateway of India stand facing the Arabian Sea?',
        options: ['New Delhi', 'Kolkata', 'Mumbai', 'Jaipur'],
        optionsEn: ['New Delhi', 'Kolkata', 'Mumbai', 'Jaipur'],
        answer: 2,
        fact: 'Gateway of India selesai dibangun pada tahun 1924 di tepi pelabuhan Mumbai, Maharashtra.',
        factEn: 'The Gateway of India was completed in 1924 on the waterfront of Mumbai, Maharashtra.',
      },
      {
        q: 'Kompleks observatorium astronomi batu kuno warisan UNESCO di Jaipur, India bernama?',
        qEn: 'What is the UNESCO-listed stone astronomical observatory in Jaipur, India called?',
        options: ['Jantar Mantar', 'Taj Mahal', 'Hawa Mahal', 'Qutub Minar'],
        optionsEn: ['Jantar Mantar', 'Taj Mahal', 'Hawa Mahal', 'Qutub Minar'],
        answer: 0,
        fact: 'Jantar Mantar dibangun oleh Maharaja Sawai Jai Singh II pada abad ke-18 dan memiliki jam matahari batu terbesar di dunia.',
        factEn: 'Built by Maharaja Sawai Jai Singh II in the 18th century, Jantar Mantar houses the world\'s largest stone sundial.',
      },
      {
        q: 'Minuman teh hitam rempah khas India yang direbus bersama kapulaga, jahe, kayu manis, dan susu disebut?',
        qEn: 'What is the spiced Indian black tea simmered with cardamom, ginger, cinnamon, and milk called?',
        options: ['Matcha', 'Masala Chai', 'Oolong', 'Genmaicha'],
        optionsEn: ['Matcha', 'Masala Chai', 'Oolong', 'Genmaicha'],
        answer: 1,
        fact: 'Masala Chai ("teh rempah") menjadi suguhan hangat sehari-hari di kios chai seluruh India.',
        factEn: 'Masala Chai ("spiced tea") is an everyday warm staple served at chai stalls across India.',
      },
    ],
  },
  'gold-lantern': {
    accessoryId: 'gold-lantern',
    accessoryName: 'Lentera Pinggang Emas',
    accessoryNameEn: 'Golden Belt Lantern',
    npcId: 'npc-north-keeper',
    npcName: 'Penjaga Angin Tenzin · Pulau Tiongkok',
    island: 'Pulau Tiongkok (Utara)',
    islandEn: 'China Island (North)',
    xp: 55,
    title: 'Kuis Jalur Sutra & Tiongkok',
    titleEn: 'Silk Road & China Quiz',
    intro: 'Jawab 3 pertanyaan dari Penjaga Angin Tenzin tentang arsitektur dan Jalur Sutra untuk membuka Lentera Pinggang Emas!',
    introEn: 'Answer 3 questions from Wind Guardian Tenzin on Chinese architecture and the Silk Road to unlock the Golden Belt Lantern!',
    questions: [
      {
        q: 'Gerbang lengkung tradisional bertingkat khas Tiongkok yang menyambut di Pulau Utara disebut?',
        qEn: 'What is the traditional multi-tiered Chinese ceremonial archway welcoming visitors on North Island called?',
        options: ['Torii', 'Candi Bentar', 'Paifang', 'Ziggurat'],
        optionsEn: ['Torii', 'Candi Bentar', 'Paifang', 'Ziggurat'],
        answer: 2,
        fact: 'Paifang (atau Pailou) adalah gerbang hias berukir yang menandai kawasan penting, kuil, atau kota tua di Tiongkok.',
        factEn: 'Paifang (or Pailou) is an ornate ceremonial archway marking prominent districts, temples, and historic avenues in China.',
      },
      {
        q: 'Jaringan rute perdagangan darat dan laut kuno yang menghubungkan Tiongkok dengan Asia Tenggara, India, dan Asia Barat dikenal sebagai?',
        qEn: 'What is the ancient land and maritime trade network linking China with Southeast Asia, India, and West Asia called?',
        options: ['Jalur Sutra', 'Rute Viking', 'Jalan Inca', 'Jalur Amber'],
        optionsEn: ['The Silk Road', 'The Viking Route', 'The Inca Trail', 'The Amber Road'],
        answer: 0,
        fact: 'Melalui Jalur Sutra, sutra, keramik, teh, rempah Nusantara, dan ilmu pengetahuan bertukar lintas benua Asia.',
        factEn: 'Across the Silk Road, silk, porcelain, tea, Nusantara spices, and scientific knowledge flowed across Asia.',
      },
      {
        q: 'Kapal dagang tradisional Tiongkok dengan layar berbilah bambu yang tangguh mengarungi samudra disebut?',
        qEn: 'What is the traditional Chinese ocean-going merchant ship with bamboo-battened sails called?',
        options: ['Gondola', 'Kapal Jung', 'Drakkar', 'Trireme'],
        optionsEn: ['Gondola', 'Junk Ship', 'Drakkar', 'Trireme'],
        answer: 1,
        fact: 'Kapal Jung memiliki sekat kedap air dan layar bilah bambu yang mudah dikendalikan di berbagai arah angin monsun.',
        factEn: 'Junk ships featured watertight bulkheads and bamboo-battened sails built to handle monsoon winds.',
      },
    ],
  },
};

export const INDIA_RELIC_QUIZ = {
  id: 'india-relic-quiz',
  title: 'Kuis Budaya & Sejarah India',
  titleEn: 'India Culture & Heritage Quiz',
  island: 'Pulau India (Barat)',
  islandEn: 'India Island (West)',
  npcName: 'Astronom Farid',
  xp: 50,
  intro: 'Jawab 4 soal singkat tentang India untuk langsung membuka segel Pusaka Astrolab Rempah!',
  introEn: 'Answer 4 short questions about India to immediately unlock the Spice Astrolabe Relic seal!',
  questions: [
    {
      q: 'Apa ibu kota negara India dan sapaan ramah yang paling dikenal di sana?',
      qEn: 'What is the capital city of India and its most widely known polite greeting?',
      options: ['Mumbai · Konnichiwa', 'New Delhi · Namaste', 'Jaipur · Sawasdee', 'Kolkata · Ni Hao'],
      optionsEn: ['Mumbai · Konnichiwa', 'New Delhi · Namaste', 'Jaipur · Sawasdee', 'Kolkata · Ni Hao'],
      answer: 1,
      fact: 'New Delhi adalah ibu kota India, dan "Namaste" diucapkan sambil merapatkan kedua telapak tangan di depan dada sebagai tanda hormat.',
      factEn: 'New Delhi is India\'s capital, and "Namaste" is spoken with palms pressed together at the chest as a respectful greeting.',
    },
    {
      q: 'Monumen batu megah Gateway of India berdiri menghadap Laut Arab di kota mana?',
      qEn: 'In which Indian city does the monumental Gateway of India stand facing the Arabian Sea?',
      options: ['Agra', 'Jaipur', 'Mumbai', 'Varanasi'],
      optionsEn: ['Agra', 'Jaipur', 'Mumbai', 'Varanasi'],
      answer: 2,
      fact: 'Gateway of India selesai dibangun pada tahun 1924 di tepi pelabuhan Mumbai, Maharashtra, dengan gaya arsitektur Indo-Saracenic.',
      factEn: 'Completed in 1924 along Mumbai\'s waterfront in Maharashtra, the Gateway of India blends Gujarati and classical Indo-Saracenic arches.',
    },
    {
      q: 'Kompleks observatorium batu kuno di Jaipur yang memiliki jam matahari batu terbesar di dunia (Samrat Yantra) bernama?',
      qEn: 'What is the historic stone observatory in Jaipur housing the world\'s largest stone sundial (Samrat Yantra)?',
      options: ['Jantar Mantar', 'Taj Mahal', 'Benteng Merah', 'Qutub Minar'],
      optionsEn: ['Jantar Mantar', 'Taj Mahal', 'Red Fort', 'Qutub Minar'],
      answer: 0,
      fact: 'Jantar Mantar di Jaipur dibangun pada abad ke-18 oleh Maharaja Sawai Jai Singh II dan diakui sebagai Situs Warisan Dunia UNESCO.',
      factEn: 'Built in the 18th century by Maharaja Sawai Jai Singh II, Jaipur\'s Jantar Mantar is a UNESCO World Heritage Site.',
    },
    {
      q: 'Minuman teh hitam khas India yang direbus bersama susu dan rempah kapulaga, jahe, cengkeh, serta kayu manis disebut?',
      qEn: 'What is the signature Indian black tea simmered with milk and spices like cardamom, ginger, clove, and cinnamon?',
      options: ['Matcha', 'Masala Chai', 'Teh Oolong', 'Teh Tarik'],
      optionsEn: ['Matcha', 'Masala Chai', 'Oolong Tea', 'Teh Tarik'],
      answer: 1,
      fact: 'Masala Chai berarti "teh rempah", sering disajikan hangat dalam cangkir tanah liat kulhad di kios-kios pinggir jalan India.',
      factEn: 'Masala Chai means "spiced tea," often served warm in earthy clay cups called kulhad at roadside tea stalls across India.',
    },
  ],
};

export function getAccessoryQuizForNpc(npcId) {
  return Object.values(ACCESSORY_QUIZZES).find(q => q.npcId === npcId) || null;
}

const questRow = (id, chapter, title, npcId, npcName, island, objective, where, coords, xp, checkProgress, relicId = null) => ({
  id,
  chapter,
  title,
  npcId,
  npcName,
  island,
  objective,
  where,
  targetX: coords[0],
  targetZ: coords[1],
  xp,
  checkProgress,
  relicId,
});

const npcProfile = (name, role, greeting, lore, actionLabel, actionKey) => ({
  name,
  role,
  greeting,
  lore,
  actionLabel,
  actionKey,
});

export const MAIN_QUESTS = [
  questRow(
    'quest-1',
    'Pusaka Utara · Tiongkok',
    'Tangkap Lentera Naga di Udara',
    'npc-north-keeper',
    'Penjaga Angin Tenzin · Pulau Tiongkok',
    'Pulau Tiongkok (Utara)',
    'Lentera Naga Emas tersangkut pusaran angin tinggi! Naik Katapel Pulau Tiongkok, tahan SPASI untuk membuka Payung Angin Bangasa, lalu sambar pusakanya di udara.',
    'Pergi ke Pulau Tiongkok di utara melewati Gerbang Paifang, lalu ikuti panah jalan bercahaya ke Katapel di bukit timur laut.',
    [0, -76],
    95,
    st => {
      const gotRelic = Boolean(st.collectedRelics?.includes('north'));
      const launched = (st.catapultLaunches || 0) >= 1;
      const done = gotRelic ? 2 : (launched ? 1 : 0);
      return { current: done, target: 2, complete: gotRelic };
    },
    'north',
  ),
  questRow(
    'quest-2',
    'Bonus · Alun-Alun',
    'Lentera Kuis Alun-Alun',
    'npc-nara',
    'Nara · Pemandu Alun-Alun',
    'Alun-Alun & Gerbang Pulau',
    'Misi bonus (opsional): Nyalakan 3 dari 10 Lentera Kuis di sekitar Alun-Alun dan gerbang pulau untuk bonus XP & menerangi jalan festival.',
    'Ikuti lentera emas yang menyala redup di sekitar Alun-Alun dan gerbang empat pulau.',
    [48, -12],
    65,
    st => {
      const n = st.litLanterns?.length || 0;
      return { current: Math.min(3, n), target: 3, complete: n >= 3 };
    },
    null,
  ),
  questRow(
    'quest-3',
    'Pusaka Barat · India',
    'Segel Astrolab Rempah',
    'npc-astro-guide',
    'Astronom Farid · Pulau India',
    'Pulau India (Barat)',
    'Masuk ke Rumah Astronom di Pulau India (ikuti panah lantai ke area buku / Meja Kuis) atau temui Astronom Farid untuk menjawab 4 soal Kuis Budaya & Sejarah India, lalu ambil Pusaka Astrolab Rempah di depan Gateway of India.',
    'Seberangi Jembatan Barat menuju Rumah Astronom, ikuti panah lantai ke area buku Meja Kuis di dalam ruangan, lalu ambil Astrolab Rempah di teras Gateway of India.',
    [-125.8, 0],
    85,
    st => {
      const unlocked = Boolean(st.indiaQuizPassed);
      const gotRelic = Boolean(st.collectedRelics?.includes('west'));
      const done = gotRelic ? 2 : (unlocked ? 1 : 0);
      return { current: done, target: 2, complete: gotRelic };
    },
    'west',
  ),
  questRow(
    'quest-4',
    'Pusaka Timur · Jepang',
    'Segel Cawan Teh Sakura',
    'npc-tea-master',
    'Sensei Hana · Pulau Jepang',
    'Pulau Jepang (Timur)',
    'Selesaikan 1 Upacara Seduh Teh di Rumah Teh Sakura untuk membuka segel kelopak, lalu ambil Pusaka Cawan Teh Sakura di taman depan Rumah Teh.',
    'Seberangi Gerbang Torii di timur menuju Rumah Teh Sakura bersama Sensei Hana.',
    [88, 0],
    85,
    st => {
      const unlocked = (st.teaCeremonies?.length || 0) >= 1;
      const gotRelic = Boolean(st.collectedRelics?.includes('east'));
      const done = gotRelic ? 2 : (unlocked ? 1 : 0);
      return { current: done, target: 2, complete: gotRelic };
    },
    'east',
  ),
  questRow(
    'quest-5',
    'Pusaka Selatan · Indonesia',
    'Segel Mahkota Stupa Nusantara',
    'npc-harbor-captain',
    'Nakhoda Bima · Pulau Indonesia',
    'Pulau Indonesia (Selatan)',
    'Bicara dulu dengan Nakhoda Bima di depan Rumah Nakhoda, lalu masuk ke dalam rumah untuk mengambil & mengantar seluruh 4 rute paket Kurir Antar-Pulau agar segel Mahkota Stupa terbuka.',
    'Lewati Candi Bentar ke selatan: temui Nakhoda Bima di depan Rumah Nakhoda (sisi timur jalan), lalu ambil paket di meja dalam rumah sebelum menuju Mahkota Stupa di pelataran barat.',
    [7, 88],
    90,
    st => {
      const delivered = Math.min(4, st.courierDeliveries?.length || 0);
      const gotRelic = Boolean(st.collectedRelics?.includes('south'));
      return { current: gotRelic ? 5 : delivered, target: 5, complete: gotRelic };
    },
    'south',
  ),
  questRow(
    'quest-6',
    'Tujuan Akhir · Altar Alun-Alun',
    'Pesta Puncak Festival Sapa Asia',
    'npc-nara',
    'Nara · Pemandu Alun-Alun',
    'Alun-Alun Sapa Asia (Pusat)',
    'Kumpulkan seluruh 4 Pusaka Utama yang hilang diterjang badai, lalu kembali temui Nara di Altar Alun-Alun untuk menyalakan Pesta Puncak Festival!',
    'Kembali ke Altar Alun-Alun Sapa Asia di pusat kepulauan dan bicara dengan Nara.',
    [2.4, 8.4],
    150,
    st => {
      const relics = Array.isArray(st.collectedRelics) ? st.collectedRelics : [];
      const got = ['north', 'east', 'west', 'south'].filter(id => relics.includes(id)).length;
      const done = Boolean(st.festivalFinaleSeen);
      return { current: done ? 4 : got, target: 4, complete: done };
    },
    null,
  ),
];

export const ACHIEVEMENTS = [
  {
    id: 'ach-catapult',
    title: 'Penerbang Katapel',
    desc: 'Gunakan katapel pelontar dan meluncur di udara minimal 1 kali.',
    xp: 35,
    progress: st => ({ current: Math.min(1, st.catapultLaunches || 0), target: 1 }),
  },
  {
    id: 'ach-sky-ace',
    title: 'Penguasa Langit Kepulauan',
    desc: 'Gunakan katapel pelontar sebanyak 3 kali di seluruh pulau.',
    xp: 60,
    progress: st => ({ current: Math.min(3, st.catapultLaunches || 0), target: 3 }),
  },
  {
    id: 'ach-swimmer',
    title: 'Perenang Kepulauan',
    desc: 'Terjun ke perairan biru di sekitar pulau dan berenang bebas.',
    xp: 25,
    progress: st => ({ current: st.hasSwum ? 1 : 0, target: 1 }),
  },
  {
    id: 'ach-all-houses',
    title: 'Tamu Kehormatan 6 Rumah',
    desc: 'Masuk dan jelajahi bagian dalam seluruh 6 Rumah Besar walk-in.',
    xp: 90,
    progress: st => ({ current: Math.min(6, st.visitedHouses?.length || 0), target: 6 }),
  },
  {
    id: 'ach-sit-relax',
    title: 'Waktu Santai Festival',
    desc: 'Duduk santai di salah satu kursi atau bangku 3D pulau.',
    xp: 20,
    progress: st => ({ current: st.satOnChair ? 1 : 0, target: 1 }),
  },
  {
    id: 'ach-persona',
    title: 'Kolektor Peran',
    desc: 'Coba berganti karakter 3D melalui menu Karakter atau Pengaturan.',
    xp: 20,
    progress: st => ({ current: st.switchedCharacter ? 1 : 0, target: 1 }),
  },
  {
    id: 'ach-lantern-master',
    title: 'Penjaga 10 Lentera',
    desc: `Nyalakan seluruh ${TOTAL_LANTERNS}/${TOTAL_LANTERNS} lentera festival dan saksikan kembang api.`,
    xp: 100,
    progress: st => ({ current: Math.min(TOTAL_LANTERNS, st.litLanterns?.length || 0), target: TOTAL_LANTERNS }),
  },
  {
    id: 'ach-chef',
    title: 'Koki Keliling Asia',
    desc: 'Sajikan minimal 4 hidangan berbeda di Kedai Ramen & Rumah Jamuan.',
    xp: 65,
    progress: st => ({ current: Math.min(4, st.servedStalls?.length || 0), target: 4 }),
  },
  {
    id: 'ach-tea-master',
    title: 'Master Upacara Teh',
    desc: 'Selesaikan minimal 3 tradisi seduh teh di Rumah Teh Sakura Agung.',
    xp: 70,
    progress: st => ({ current: Math.min(3, st.teaCeremonies?.length || 0), target: 3 }),
  },
  {
    id: 'ach-explorer',
    title: 'Penjelajah Kepulauan',
    desc: 'Kunjungi minimal 4 dari 6 rumah besar terbuka di Kepulauan Festival.',
    xp: 75,
    progress: st => ({ current: Math.min(4, st.visitedHouses?.length || 0), target: 4 }),
  },
  {
    id: 'ach-curator',
    title: 'Kurator Museum Agung',
    desc: `Temukan seluruh ${TOTAL_ARTIFACTS}/${TOTAL_ARTIFACTS} artefak budaya untuk Balai Agung.`,
    xp: 120,
    progress: st => ({ current: Math.min(TOTAL_ARTIFACTS, st.foundArtifacts?.length || 0), target: TOTAL_ARTIFACTS }),
  },
  {
    id: 'ach-courier',
    title: 'Kurir Jalur Sutra',
    desc: 'Antarkan minimal 2 paket antar-pulau dari Nakhoda Bima.',
    xp: 60,
    progress: st => ({ current: Math.min(2, st.courierDeliveries?.length || 0), target: 2 }),
  },
  {
    id: 'ach-gamelan',
    title: 'Penabuh Gamelan Nusantara',
    desc: 'Mainkan seluruh 6 alat musik Gamelan Jawa di Pendopo Joglo (Gong, Gambang, Saron, Kendang, Bonang, Kenong).',
    xp: 80,
    progress: st => {
      const touched = Array.isArray(st.toyboxTouched) ? st.toyboxTouched : [];
      const played = GAMELAN_INSTRUMENT_IDS.filter(id => touched.includes(id)).length;
      return { current: played, target: GAMELAN_INSTRUMENT_IDS.length };
    },
  },
  {
    id: 'ach-historian',
    title: 'Sejarawan Kepulauan',
    desc: 'Baca minimal 8 dari 16 Plakat Sejarah bangunan dan objek khas di empat pulau negara Asia.',
    xp: 100,
    progress: st => ({ current: Math.min(8, st.readLandmarks?.length || 0), target: 8 }),
  },
];

export function computeQuestStates(store) {
  return MAIN_QUESTS.map(q => {
    const prog = q.checkProgress(store);
    const claimed = Boolean(store.claimedQuests?.includes(q.id));
    return { ...q, ...prog, claimed };
  });
}

export function getActiveQuest(store) {
  const list = computeQuestStates(store);
  const tracked = list.find(q => q.id === store.trackedQuestId && !q.complete && !q.claimed);
  if (tracked) return tracked;
  // Auto-guide only the 5 main story quests (4 Relics + Grand Finale); never auto-track optional bonus lanterns
  const mainStoryOrder = ['quest-1', 'quest-4', 'quest-3', 'quest-5', 'quest-6'];
  for (const id of mainStoryOrder) {
    const q = list.find(item => item.id === id);
    if (q && !q.complete) return q;
  }
  return null;
}

export function computeAchievementStates(store) {
  return ACHIEVEMENTS.map(a => {
    const p = a.progress(store);
    const unlocked = p.current >= p.target;
    const claimed = Boolean(store.claimedAchievements?.includes(a.id));
    return { ...a, current: p.current, target: p.target, unlocked, claimed };
  });
}

const NPC_STRUCTURED_PROFILES = {
  'npc-nara': npcProfile(
    'Nara',
    'Pemandu Utama Alun-Alun Sapa Asia',
    'Gimana perburuan 4 pusakanya? Santai aja, kamu bebas pilih pulau mana dulu—Utara (Tiongkok), Timur (Jepang), Barat (India), atau Selatan (Indonesia). Pakai Payung Angin Bangasa + Katapel biar makin cepat!',
    'Keempat Pusaka Utama—Lentera Naga, Cawan Teh Sakura, Astrolab Rempah, dan Mahkota Stupa—melambangkan keberanian, ketulusan, kebersamaan, dan persaudaraan lintas budaya Asia.',
    'Buka Daftar Pusaka & Tugas',
    'open-tasks',
  ),
  'npc-tea-master': npcProfile(
    'Sensei Hana',
    'Penjaga Rumah Teh · Pulau Jepang',
    'Halo penjelajah! Cawan Teh Sakura jatuh ke taman depan Rumah Teh semalam, tapi masih tertutup segel kelopak. Selesaikan 1 Upacara Seduh Teh di sini, nanti segelnya langsung terbuka.',
    'Budaya minum teh di Jepang dikenal sebagai chado yang menjunjung harmoni, rasa hormat, kemurnian, dan ketenangan di bawah rimbun bunga sakura.',
    'Mulai Upacara Seduh Teh',
    'open-tea',
  ),
  'npc-harbor-captain': npcProfile(
    'Nakhoda Bima',
    'Kepala Dermaga · Pulau Indonesia',
    'Halo kawan! Mahkota Stupa Nusantara mendarat di pelataran depan Pendopo Joglo & Miniatur Borobudur di seberang barat jalan, tapi masih tersegel badai. Aku sudah menyiapkan 4 rute paket Kurir Antar-Pulau di meja dalam Rumah Nakhoda tepat di belakangku. Masuk ke dalam rumah untuk mengambil paket pertamamu ya!',
    'Perahu Phinisi dari Sulawesi Selatan dibangun memakai pasak kayu tanpa paku besi, diakui UNESCO sebagai warisan budaya takbenda dan simbol kejayaan pelayaran rempah Nusantara.',
    'Siap! Ambil Paket di Dalam Rumah',
    'start-courier-briefing',
  ),
  'npc-astro-guide': npcProfile(
    'Astronom Farid',
    'Kurator Observatorium · Pulau India',
    'Selamat datang di Pulau India! Astrolab Rempah jatuh di teras Gateway of India dalam keadaan tersegel. Jawab 4 soal singkat tentang budaya & sejarah India dariku untuk langsung membuka segelnya!',
    'India memiliki tradisi astronomi kuno yang diabadikan lewat observatorium batu Jantar Mantar serta kejayaan perdagangan rempah dan teh Masala Chai.',
    'Mulai Kuis Budaya India (4 Soal)',
    'open-india-quiz',
  ),
  'npc-north-keeper': npcProfile(
    'Penjaga Angin Tenzin',
    'Pengawas Bukit Bambu · Pulau Tiongkok',
    'Lihat ke langit sebelah timur Balai Agung! Lentera Naga Emas masih melayang tinggi tersangkut pusaran angin. Ikuti panah jalan bercahaya menuju Katapel di bukit timur laut Pulau Tiongkok, lalu tahan SPASI pakai Payung Anginmu buat menyambarnya di udara!',
    'Arsitektur kayu bertingkat, pagoda segidelapan, hutan bambu, dan pelayaran kapal jung adalah bagian penting dari warisan budaya Tiongkok di Jalur Sutra.',
    'Lacak Katapel & Lentera Naga',
    'track-north-catapult',
  ),
};

const NPC_RELIC_DONE_GREETING = {
  'npc-tea-master': 'Terima kasih, penjelajah! Cawan Teh Sakura sudah kembali bersinar di Altar Alun-Alun. Kalau mau hadiah Topi Kasa Sakura, yuk coba Kuis Budaya Jepang dariku!',
  'npc-harbor-captain': 'Luar biasa, kawan! Keempat rute pelayaran tuntas dan Mahkota Stupa sudah aman di Altar. Mau Caping Nusantara? Coba jawab Kuis Budaya Nusantara dariku!',
  'npc-astro-guide': 'Hebat sekali! Astrolab Rempah kembali menerangi Altar Alun-Alun. Sebelum berangkat lagi, maukah kamu mencoba Kuis Rempah & Cakrawala berhadiah Mantel Kurator?',
  'npc-north-keeper': 'Tangkapan udara Lentera Naga Emas tadi bikin merinding! Kalau mau melengkapi gaya penjelajahmu dengan Lentera Pinggang Emas, yuk jawab Kuis Jalur Sutra dariku!',
};

const NPC_RELIC_ID = {
  'npc-north-keeper': 'north',
  'npc-tea-master': 'east',
  'npc-astro-guide': 'west',
  'npc-harbor-captain': 'south',
};

export function buildStructuredNpcDialog(npcId, store, activeQuest) {
  const base = NPC_STRUCTURED_PROFILES[npcId] || NPC_STRUCTURED_PROFILES['npc-nara'];
  const q = activeQuest || getActiveQuest(store);
  const relics = Array.isArray(store?.collectedRelics) ? store.collectedRelics : [];
  const relicCount = ['north', 'east', 'west', 'south'].filter(id => relics.includes(id)).length;
  const finaleReady = npcId === 'npc-nara' && relicCount >= 4 && !store?.festivalFinaleSeen;
  const finaleDone = npcId === 'npc-nara' && Boolean(store?.festivalFinaleSeen);
  const ownRelicId = NPC_RELIC_ID[npcId] || null;
  const ownRelicDone = Boolean(ownRelicId && relics.includes(ownRelicId));
  const quizMeta = getAccessoryQuizForNpc(npcId);
  const unlockedAcc = getUnlockedAccessories(store);
  const accessoryQuiz = quizMeta
    ? {
      accessoryId: quizMeta.accessoryId,
      accessoryName: quizMeta.accessoryName,
      title: quizMeta.title,
      unlocked: unlockedAcc.includes(quizMeta.accessoryId),
    }
    : null;
  const questStepText = finaleReady
    ? 'Keempat Pusaka Utama (4/4) sudah kembali ke Altar Alun-Alun! Klik tombol di bawah untuk memulai Pesta Puncak Festival Sapa Asia.'
    : (q
      ? `${q.chapter} — ${q.title}: ${q.objective} (${q.current}/${q.target}). Arah: ${q.where}`
      : 'Semua tugas utama selesai! Kamu bebas menjelajah, mencoba katapel, berenang, dan melengkapi seluruh pencapaian.');
  const courierDoneCount = Array.isArray(store?.courierDeliveries) ? store.courierDeliveries.length : 0;
  const harborMidGreeting = (npcId === 'npc-harbor-captain' && !ownRelicDone && courierDoneCount > 0 && courierDoneCount < 4)
    ? `Mantap, kawan! Sudah ${courierDoneCount}/4 rute pelayaran tuntas. Paket Rute ${courierDoneCount + 1} sudah kusiapkan di meja dalam Rumah Nakhoda, silakan masuk ke dalam rumah untuk mengambilnya ya!`
    : null;
  const dynamicGreeting = finaleReady
    ? 'Gila, kamu beneran berhasil ngumpulin 4/4 Pusaka Utama! Altar Alun-Alun sudah menyala terang. Yuk kita nyalakan Pesta Puncak Malam Festival sekarang!'
    : (finaleDone
      ? 'Selamat datang kembali, Penjelajah Agung Sapa Asia! Langit kepulauan tetap bercahaya berkat perjalananmu.'
      : (ownRelicDone && NPC_RELIC_DONE_GREETING[npcId]
        ? NPC_RELIC_DONE_GREETING[npcId]
        : (harborMidGreeting || base.greeting)));
  return {
    npcId,
    ...base,
    greeting: dynamicGreeting,
    actionLabel: finaleReady ? 'Nyalakan Pesta Puncak Festival!' : (finaleDone ? 'Lihat Rangkuman Kemenangan' : base.actionLabel),
    actionKey: finaleReady ? 'trigger-finale' : (finaleDone ? 'open-victory' : base.actionKey),
    accessoryQuiz,
    activeQuest: q,
    questStepText,
  };
}
