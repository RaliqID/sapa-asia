export const expeditionCountries = [
  {
    id: 'JPN',
    name: 'Jepang',
    city: 'Asakusa, Tokyo',
    badge: 'Jepang · Asakusa',
    stampScript: '日本',
    stampTitle: 'Jepang',
    photo: '/landing/profile/asakusa.jpg',
    photoAlt: 'Gerbang merah Kaminarimon di kawasan Sensō-ji, Asakusa',
    cardTitle: 'Kenali Asakusa',
    cardScript: 'すみません',
    cardDialogueSub: 'Sapa penjaga toko',
    cardRouteSub: 'Cari jalan ke stasiun',
    profileHref: '/profil/jepang',
    journal: {
      lead: 'Sebelum memulai misi di Tokyo, buka catatan tentang tempat, etika setempat, dan ungkapan pembuka.',
      placeTitle: 'Asakusa, Tokyo',
      placeBody: 'Perjalanan dimulai di gerbang merah Kaminarimon. Dari sana, lorong pertokoan Nakamise mengarah ke aula Sensō-ji dan stasiun terdekat.',
      cultureTitle: 'Sebelum meminta bantuan',
      cultureBody: 'Saat menghampiri penjaga toko atau warga lokal, buka percakapan dengan sapaan sopan agar tidak terkesan mendadak.',
      phraseScript: 'すみません',
      phraseReading: 'Sumimasen',
      phraseMeaning: 'Permisi',
      phraseLang: 'ja-JP',
      phraseNote: 'Pakai sumimasen untuk menarik perhatian seseorang dengan sopan sebelum bertanya arah atau melihat barang.',
    },
    training: {
      lead: 'Selesaikan dua ronde singkat: kenali arti frasa, lalu susun kalimat sopan untuk bertanya arah stasiun.',
      round1: {
        prompt: 'Ronde 1 · Manakah ungkapan untuk “permisi” sebelum bertanya?',
        options: [
          { id: 'sumimasen', script: 'すみません', reading: 'Sumimasen', lang: 'ja-JP', correct: true, feedback: 'Tepat! Sumimasen dipakai untuk membuka percakapan dengan sopan.' },
          { id: 'arigato', script: 'ありがとう', reading: 'Arigatō', lang: 'ja-JP', correct: false, feedback: 'Arigatō berarti “terima kasih”. Coba pilih ungkapan untuk “permisi”.' },
          { id: 'ohayo', script: 'おはよう', reading: 'Ohayō', lang: 'ja-JP', correct: false, feedback: 'Ohayō adalah sapaan “selamat pagi”. Pilih ungkapan untuk “permisi”.' },
        ],
      },
      round2: {
        prompt: 'Ronde 2 · Ketuk ubin secara berurutan untuk menyusun “Permisi, di mana stasiun?”',
        meaning: 'Permisi, di mana stasiun?',
        speakText: 'すみません、えきはどこですか？',
        speakLang: 'ja-JP',
        answerOrder: ['すみません、', 'えきは', 'どこですか？'],
        tiles: [
          { id: 't2', text: 'えきは', gloss: 'stasiun' },
          { id: 't3', text: 'どこですか？', gloss: 'di mana?' },
          { id: 't1', text: 'すみません、', gloss: 'Permisi,' },
        ],
      },
    },
    dialogue: {
      lead: 'Coba percakapan dua giliran bersama penjaga toko suvenir di lorong Nakamise, Asakusa.',
      npcName: 'Penjaga Toko Nakamise',
      turns: [
        {
          npcLine: 'Irasshaimase! Ada yang bisa saya bantu di toko hari ini?',
          hint: 'Buka percakapan dengan sapaan sopan terlebih dulu.',
          choices: [
            {
              label: '“Sumimasen, boleh saya lihat kipas lipat yang di rak atas?”',
              correct: true,
              npcReply: 'Tentu! Ini kipas buatan tangan Asakusa. Silakan dicoba dulu.',
            },
            {
              label: '“Yang di atas itu harganya berapa?”',
              correct: false,
              npcReply: 'Penjaga toko sempat bingung karena langsung ditanya tanpa sapaan. Coba awali dengan “Sumimasen”.',
            },
          ],
        },
        {
          npcLine: 'Kalau kamu sudah melihat-lihat, apa yang sebaiknya diucapkan sebelum pamit?',
          hint: 'Tutup interaksi dengan ucapan terima kasih yang hangat.',
          choices: [
            {
              label: '“Arigatō gozaimasu, terima kasih banyak!”',
              correct: true,
              npcReply: 'Sama-sama! Selamat menikmati perjalananmu di Asakusa.',
            },
            {
              label: 'Langsung pergi meninggalkan meja tanpa berkata apa pun.',
              correct: false,
              npcReply: 'Ucapkan “Arigatō gozaimasu” agar interaksi berakhir ramah.',
            },
          ],
        },
      ],
    },
    mission: {
      lead: 'Pandu Nara melewati 3 titik peta di meja kayu menuju Stasiun Asakusa. Setiap langkah tepat menggerakkan pin 3D.',
      checkpoints: ['Kaminarimon', 'Tanya arah', 'Stasiun Asakusa'],
      steps: [
        {
          prompt: 'Pos 1 · Nara baru keluar dari Kaminarimon dan suasana lorong sedang ramai. Langkah pertama apa yang tepat?',
          choices: [
            {
              label: 'Amati papan petunjuk dan hampiri petugas informasi di dekat persimpangan.',
              correct: true,
              reply: 'Bagus! Nara menemukan petugas informasi di persimpangan Nakamise. Pin 3D bergerak ke pos berikutnya.',
            },
            {
              label: 'Berjalan acak mengikuti kerumunan tanpa melihat arah.',
              correct: false,
              reply: 'Kerumunan sedang menuju aula kuil, bukan stasiun. Coba amati papan petunjuk dulu.',
            },
          ],
        },
        {
          prompt: 'Pos 2 · Nara sudah di depan petugas informasi. Bagaimana cara membuka pertanyaan ke Stasiun Asakusa?',
          choices: [
            {
              label: '“Sumimasen, eki wa doko desu ka?” (Permisi, di mana stasiun?)',
              correct: true,
              reply: 'Petugas menunjuk jalan keluar timur dengan ramah. Nara tiba di Stasiun Asakusa!',
            },
            {
              label: '“Stasiun sebelah mana?” sambil menunjuk buru-buru.',
              correct: false,
              reply: 'Sudah menyebut tujuan, tapi coba sapa dulu dengan “Sumimasen” agar lebih sopan.',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'IDN',
    name: 'Indonesia',
    city: 'Borobudur, Magelang',
    badge: 'Indonesia · Borobudur',
    stampScript: 'ID',
    stampTitle: 'Indonesia',
    photo: '/landing/profile/photos/IDN/borobudur.webp',
    photoAlt: 'Candi Borobudur bertingkat dilihat dari taman',
    cardTitle: 'Kenali Borobudur',
    cardScript: 'Selamat pagi',
    cardDialogueSub: 'Sapa perajin batik',
    cardRouteSub: 'Cari pintu masuk candi',
    profileHref: '/profil/indonesia',
    journal: {
      lead: 'Pelajari kisah teras batu Borobudur, jejak canting batik tulis, dan sapaan hangat pagi hari di Jawa Tengah.',
      placeTitle: 'Candi Borobudur, Magelang',
      placeBody: 'Di Lembah Kedu, teras persegi berundak membawa pandangan ke pelataran melingkar dan deretan stupa berlubang di puncak.',
      cultureTitle: 'Jejak canting dan malam',
      cultureBody: 'Perajin batik tulis mengalirkan malam panas dari canting ke kain untuk melindungi motif saat pewarnaan bertahap.',
      phraseScript: 'Selamat pagi',
      phraseReading: 'se-la-mat pa-gi',
      phraseMeaning: 'Sapaan hangat di pagi hari',
      phraseLang: 'id-ID',
      phraseNote: 'Sapa pemandu atau perajin dengan “Selamat pagi” sebelum bertanya arah pintu masuk atau proses membatik.',
    },
    training: {
      lead: 'Selesaikan dua ronde: pilih sapaan pagi yang tepat, lalu susun pertanyaan sopan kepada pemandu wisata.',
      round1: {
        prompt: 'Ronde 1 · Sapaan mana yang paling tepat saat bertemu pemandu di pagi hari?',
        options: [
          { id: 'pagi', script: 'Selamat pagi', reading: 'Sapaan pagi hari', lang: 'id-ID', correct: true, feedback: 'Tepat! “Selamat pagi” membuka percakapan dengan ramah.' },
          { id: 'malam', script: 'Selamat malam', reading: 'Sapaan malam hari', lang: 'id-ID', correct: false, feedback: 'Itu untuk malam hari. Pilih sapaan untuk pagi hari.' },
          { id: 'jalan', script: 'Selamat jalan', reading: 'Ucapan perpisahan', lang: 'id-ID', correct: false, feedback: '“Selamat jalan” dipakai saat melepas seseorang pergi.' },
        ],
      },
      round2: {
        prompt: 'Ronde 2 · Ketuk ubin secara berurutan untuk menyusun “Selamat pagi, di mana pintu masuknya?”',
        meaning: 'Sapaan sopan untuk menanyakan pintu masuk candi',
        speakText: 'Selamat pagi, di mana pintu masuknya?',
        speakLang: 'id-ID',
        answerOrder: ['Selamat pagi,', 'di mana', 'pintu masuknya?'],
        tiles: [
          { id: 'i2', text: 'di mana', gloss: 'lokasi' },
          { id: 'i3', text: 'pintu masuknya?', gloss: 'tujuan' },
          { id: 'i1', text: 'Selamat pagi,', gloss: 'sapaan' },
        ],
      },
    },
    dialogue: {
      lead: 'Sapa perajin batik tulis yang sedang mendemonstrasikan canting di dekat kawasan wisata.',
      npcName: 'Perajin Batik Yogyakarta',
      turns: [
        {
          npcLine: 'Mari silakan mampir, saya sedang menorehkan malam dengan canting.',
          hint: 'Mulai dengan sapaan pagi dan tunjukkan ketertarikan dengan sopan.',
          choices: [
            {
              label: '“Selamat pagi, Bu. Boleh saya lihat bagaimana canting digunakan?”',
              correct: true,
              npcReply: 'Selamat pagi! Tentu, perhatikan cara malam panas menjaga garis motif di kain ini.',
            },
            {
              label: '“Cepat sekali, jual kain yang sudah jadi saja?”',
              correct: false,
              npcReply: 'Coba awali dengan sapaan “Selamat pagi” supaya suasana obrolan terasa akrab.',
            },
          ],
        },
        {
          npcLine: 'Perajin baru saja selesai menjelaskan tahap pewarnaan kain. Bagaimana tanggapanmu?',
          hint: 'Apresiasi penjelasannya dengan sopan.',
          choices: [
            {
              label: '“Terima kasih banyak penjelasannya, sangat menarik!”',
              correct: true,
              npcReply: 'Sama-sama! Semoga kunjunganmu ke Borobudur dan Yogyakarta berkesan.',
            },
            {
              label: 'Berbalik pergi tanpa mengucapkan terima kasih.',
              correct: false,
              npcReply: 'Ucapkan “Terima kasih” untuk menghargai waktu sang perajin.',
            },
          ],
        },
      ],
    },
    mission: {
      lead: 'Bantu Nara menyusuri 3 titik peta menuju teras utama Candi Borobudur.',
      checkpoints: ['Taman Wisata', 'Loket & Pemandu', 'Teras Borobudur'],
      steps: [
        {
          prompt: 'Pos 1 · Nara tiba di taman depan kompleks candi. Apa langkah terbaik sebelum mendaki?',
          choices: [
            {
              label: 'Periksa jalur pengunjung dan temui pemandu di pos informasi.',
              correct: true,
              reply: 'Mantap! Nara sudah berada di pos pemandu. Pin 3D maju ke titik tengah.',
            },
            {
              label: 'Memotong jalur lewat area taman yang tidak ditandai.',
              correct: false,
              reply: 'Ikuti jalur resmi pengunjung agar aman dan menjaga kelestarian area candi.',
            },
          ],
        },
        {
          prompt: 'Pos 2 · Di depan pemandu, bagaimana Nara bertanya jalur menuju teras relief?',
          choices: [
            {
              label: '“Selamat pagi, di mana pintu masuk menuju teras relief?”',
              correct: true,
              reply: 'Pemandu mengarahkan Nara lewat tangga timur. Nara tiba di Teras Borobudur!',
            },
            {
              label: '“Pintu masuk sebelah mana?” tanpa menyapa dulu.',
              correct: false,
              reply: 'Awali dengan “Selamat pagi” agar pertanyaanmu terdengar ramah dan santun.',
            },
          ],
        },
      ],
    },
  },
  {
    id: 'KOR',
    name: 'Korea Selatan',
    city: 'Gyeongbokgung, Seoul',
    badge: 'Korea Selatan · Seoul',
    stampScript: '한국',
    stampTitle: 'Korea Selatan',
    photo: '/landing/profile/photos/KOR/gyeonghoeru.webp',
    photoAlt: 'Paviliun Gyeonghoeru yang diterangi lampu di kompleks Gyeongbokgung',
    cardTitle: 'Kenali Gyeongbokgung',
    cardScript: '감사합니다',
    cardDialogueSub: 'Sapa pemandu istana',
    cardRouteSub: 'Cari jalan ke Gyeonghoeru',
    profileHref: '/profil/korea-selatan',
    journal: {
      lead: 'Kenali gerbang Gwanghwamun, upacara pergantian penjaga istana, dan ucapan terima kasih sopan dalam bahasa Korea.',
      placeTitle: 'Istana Gyeongbokgung, Seoul',
      placeBody: 'Dari gerbang utama Gwanghwamun, halaman luas mengarah ke aula utama dan Paviliun Gyeonghoeru yang berdiri megah di tepi kolam.',
      cultureTitle: 'Pergantian penjaga istana',
      cultureBody: 'Prosesi pergantian penjaga di gerbang istana memperagakan kembali tradisi era Joseon lengkap dengan seragam dan alat musik tradisional.',
      phraseScript: '감사합니다',
      phraseReading: 'Gamsahamnida',
      phraseMeaning: 'Terima kasih',
      phraseLang: 'ko-KR',
      phraseNote: 'Ucapkan gamsahamnida setelah pemandu atau warga setempat membantu memberi petunjuk jalan.',
    },
    training: {
      lead: 'Selesaikan dua ronde: pilih ucapan terima kasih formal, lalu susun kalimat sopan setelah dibantu.',
      round1: {
        prompt: 'Ronde 1 · Manakah ucapan formal “terima kasih” dalam bahasa Korea?',
        options: [
          { id: 'gamsa', script: '감사합니다', reading: 'Gamsahamnida', lang: 'ko-KR', correct: true, feedback: 'Tepat! Gamsahamnida adalah ucapan terima kasih yang sopan.' },
          { id: 'annyeong', script: '안녕하세요', reading: 'Annyeonghaseyo', lang: 'ko-KR', correct: false, feedback: 'Annyeonghaseyo berarti “halo”. Pilih yang berarti “terima kasih”.' },
          { id: 'joesong', script: '죄송합니다', reading: 'Joesonghamnida', lang: 'ko-KR', correct: false, feedback: 'Joesonghamnida berarti “maaf”. Coba pilih “Gamsahamnida”.' },
        ],
      },
      round2: {
        prompt: 'Ronde 2 · Ketuk ubin secara berurutan untuk menyusun “Halo, terima kasih banyak!”',
        meaning: 'Sapaan ramah dan ucapan terima kasih sopan',
        speakText: '안녕하세요, 정말 감사합니다!',
        speakLang: 'ko-KR',
        answerOrder: ['안녕하세요,', '정말', '감사합니다!'],
        tiles: [
          { id: 'k2', text: '정말', gloss: 'sungguh' },
          { id: 'k3', text: '감사합니다!', gloss: 'terima kasih!' },
          { id: 'k1', text: '안녕하세요,', gloss: 'Halo,' },
        ],
      },
    },
    dialogue: {
      lead: 'Berinteraksi dua giliran dengan pemandu di dekat gerbang Gwanghwamun, Seoul.',
      npcName: 'Pemandu Istana Seoul',
      turns: [
        {
          npcLine: 'Annyeonghaseyo! Upacara pergantian penjaga baru saja dimulai di halaman depan.',
          hint: 'Sapa balik pemandu dan tanyakan lokasi terbaik untuk menonton.',
          choices: [
            {
              label: '“Annyeonghaseyo! Di mana area yang nyaman untuk menyaksikan prosesi?”',
              correct: true,
              npcReply: 'Silakan berdiri di sisi timur gerbang, pandangannya paling jelas tanpa menghalangi jalur.',
            },
            {
              label: 'Menerobos garis batas prosesi untuk memotret dari dekat.',
              correct: false,
              npcReply: 'Petugas meminta pengunjung tetap di belakang garis. Coba tanya pemandu dengan sopan.',
            },
          ],
        },
        {
          npcLine: 'Pemandu selesai menunjukkan peta menuju Paviliun Gyeonghoeru. Apa yang kamu ucapkan?',
          hint: 'Gunakan frasa terima kasih yang baru kamu pelajari.',
          choices: [
            {
              label: '“Gamsahamnida!” (Terima kasih banyak!)',
              correct: true,
              npcReply: 'Sama-sama! Nikmati pemandangan kolam dan pegunungan di Gyeonghoeru.',
            },
            {
              label: 'Hanya mengangguk singkat tanpa mengucapkan apa pun.',
              correct: false,
              npcReply: 'Coba ucapkan “Gamsahamnida” untuk menutup percakapan dengan hangat.',
            },
          ],
        },
      ],
    },
    mission: {
      lead: 'Bantu Nara melangkah melewati 3 titik peta menuju Paviliun Gyeonghoeru di tepi kolam.',
      checkpoints: ['Gwanghwamun', 'Pos Pemandu', 'Paviliun Gyeonghoeru'],
      steps: [
        {
          prompt: 'Pos 1 · Nara masuk dari Gerbang Gwanghwamun dan melihat dua jalur bercabang. Apa langkah awalnya?',
          choices: [
            {
              label: 'Cek papan denah istana lalu hampiri pos pemandu di sisi halaman.',
              correct: true,
              reply: 'Tepat! Nara langsung menemukan pos pemandu istana. Pin 3D bergerak maju.',
            },
            {
              label: 'Masuk ke pintu samping staf tanpa mengecek papan arah.',
              correct: false,
              reply: 'Pintu staf bukan jalur pengunjung. Amati denah dan temui pos pemandu dulu.',
            },
          ],
        },
        {
          prompt: 'Pos 2 · Pemandu memberi petunjuk arah ke Paviliun Gyeonghoeru. Bagaimana Nara merespons sebelum melangkah?',
          choices: [
            {
              label: '“Gamsahamnida!” lalu mengikuti jalur pejalan kaki menuju kolam.',
              correct: true,
              reply: 'Pemandu tersenyum ramah. Nara tiba di tepi kolam Paviliun Gyeonghoeru!',
            },
            {
              label: 'Langsung berlari pergi sebelum pemandu selesai menjelaskan.',
              correct: false,
              reply: 'Dengarkan arahnya sampai selesai dan ucapkan “Gamsahamnida”.',
            },
          ],
        },
      ],
    },
  },
];

export const expeditionCountriesById = new Map(expeditionCountries.map(country => [country.id, country]));
