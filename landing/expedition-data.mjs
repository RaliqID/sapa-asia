export const expeditionCountries = [
  {
    id: 'IDN',
    languageName: 'Bahasa Indonesia',
    languageNative: 'Indonesia',
    name: 'Indonesia',
    city: 'Yogyakarta & Borobudur',
    badge: 'Indonesia · Bahasa Indonesia',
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
      lead: 'Pelajari sapaan hangat, etika menyapa perajin lokal, dan ungkapan sopan sehari-hari dalam Bahasa Indonesia.',
      placeTitle: 'Candi Borobudur, Magelang',
      placeBody: 'Di Lembah Kedu, teras persegi berundak membawa pandangan ke pelataran melingkar dan deretan stupa berlubang di puncak.',
      cultureTitle: 'Jejak canting dan malam',
      cultureBody: 'Perajin batik tulis mengalirkan malam panas dari canting ke kain untuk melindungi motif saat pewarnaan bertahap.',
      phraseScript: 'Selamat pagi',
      phraseReading: 'se-la-mat pa-gi',
      phraseMeaning: 'Sapaan hangat di pagi hari',
      phraseLang: 'id-ID',
      phraseNote: 'Sapa pemandu atau perajin dengan “Selamat pagi” sebelum bertanya arah pintu masuk atau proses membatik.',
      pronunciationGuide: 'Ucapkan santai dan jelas: se-la-mat pa-gi, disertai senyum atau anggukan kecil.',
      whenToUse: 'Dipakai sejak pagi hingga menjelang pukul 11.00 saat menyapa pemandu, perajin, atau warga sekitar.',
      exampleScript: 'Selamat pagi, di mana pintu masuknya?',
      exampleReading: 'Se-la-mat pa-gi, di ma-na pin-tu ma-suk-nya?',
      exampleMeaning: 'Sapaan sopan untuk menanyakan pintu masuk candi',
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
    topics: [
      {
        id: 'greetings',
        num: 1,
        title: 'Sapaan & Etika',
        subtitle: 'Membuka obrolan dengan ramah di pagi hari',
        situation: 'Menyapa perajin batik tulis di Yogyakarta',
        xp: 65,
        materi: {
          lead: 'Di Indonesia, menyapa dengan ramah sesuai waktu dan memanggil “Pak” atau “Bu” langsung mencairkan suasana sebelum bertanya.',
          phraseScript: 'Selamat pagi',
          phraseReading: 'se-la-mat pa-gi',
          phraseMeaning: 'Sapaan hangat di pagi hari',
          phraseLang: 'id-ID',
          whenToUse: 'Dipakai sejak pagi hingga menjelang pukul 11.00 saat bertemu pemandu, perajin, atau warga sekitar.',
          pronunciationGuide: 'Ucapkan jelas dan santai dengan nada ramah: se-la-mat pa-gi, sambil tersenyum atau sedikit mengangguk.',
          etiquetteTitle: 'Panggilan sopan & terima kasih',
          etiquetteBody: 'Tambahkan panggilan “Bu” atau “Pak” kepada orang yang lebih tua, lalu tutup interaksi dengan “Terima kasih”.',
          exampleScript: 'Selamat pagi, Bu. Boleh saya melihatnya?',
          exampleReading: 'Se-la-mat pa-gi, Bu. Bo-leh sa-ya me-li-hat-nya?',
          exampleMeaning: 'Sapaan sopan saat menghampiri perajin lokal',
        },
        listen: {
          prompt: 'Sapaan mana yang paling tepat saat bertemu perajin atau pemandu di pagi hari?',
          options: [
            { id: 'pagi', script: 'Selamat pagi', reading: 'Sapaan pagi hari', lang: 'id-ID', correct: true, feedback: 'Tepat! “Selamat pagi” membuka percakapan dengan hangat.' },
            { id: 'malam', script: 'Selamat malam', reading: 'Sapaan malam hari', lang: 'id-ID', correct: false, feedback: 'Itu dipakai saat malam hari. Pilih sapaan untuk pagi hari.' },
            { id: 'jalan', script: 'Selamat jalan', reading: 'Ucapan perpisahan', lang: 'id-ID', correct: false, feedback: '“Selamat jalan” dipakai saat melepas seseorang bepergian.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Selamat pagi, Bu, terima kasih!”',
          meaning: 'Sapaan ramah dan ucapan terima kasih sopan',
          speakText: 'Selamat pagi, Bu, terima kasih!',
          speakLang: 'id-ID',
          answerOrder: ['Selamat pagi,', 'Bu,', 'terima kasih!'],
          tiles: [
            { id: 'g2', text: 'Bu,', gloss: 'panggilan sopan' },
            { id: 'g3', text: 'terima kasih!', gloss: 'apresiasi' },
            { id: 'g1', text: 'Selamat pagi,', gloss: 'sapaan pagi' },
          ],
        },
        dialogue: {
          lead: 'Praktikkan percakapan dua giliran bersama perajin batik tulis di dekat Yogyakarta.',
          npcName: 'Perajin Batik Yogyakarta',
          turns: [
            {
              npcLine: 'Mari silakan mampir, saya sedang menorehkan malam dengan canting.',
              hint: 'Awali dengan sapaan pagi dan panggilan sopan sebelum bertanya.',
              choices: [
                {
                  label: '“Selamat pagi, Bu. Boleh saya lihat bagaimana canting digunakan?”',
                  correct: true,
                  npcReply: 'Selamat pagi! Tentu, perhatikan cara malam panas menjaga garis motif di kain ini.',
                },
                {
                  label: '“Cepat sekali, jual kain yang sudah jadi saja?”',
                  correct: false,
                  npcReply: 'Coba awali dengan sapaan “Selamat pagi, Bu” supaya obrolan terasa ramah.',
                },
              ],
            },
            {
              npcLine: 'Perajin baru saja selesai menjelaskan tahap pewarnaan kain. Bagaimana tanggapanmu?',
              hint: 'Tutup interaksi dengan ucapan terima kasih yang tulus.',
              choices: [
                {
                  label: '“Terima kasih banyak penjelasannya, sangat menarik!”',
                  correct: true,
                  npcReply: 'Sama-sama! Semoga kunjunganmu ke Yogyakarta dan Borobudur berkesan.',
                },
                {
                  label: 'Langsung pergi meninggalkan meja tanpa berkata apa-apa.',
                  correct: false,
                  npcReply: 'Ucapkan “Terima kasih” untuk menghargai waktu sang perajin.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'directions',
        num: 2,
        title: 'Tanya Arah',
        subtitle: 'Menanyakan lokasi pintu masuk & jalur dengan santun',
        situation: 'Bertanya arah kepada pemandu di kawasan Candi Borobudur',
        xp: 65,
        materi: {
          lead: 'Saat mencari lokasi di tempat umum, awali dengan “Permisi” lalu sebutkan tujuan secara jelas agar petugas mudah mengarahkan.',
          phraseScript: 'Permisi, di mana pintu masuknya?',
          phraseReading: 'per-mi-si, di ma-na pin-tu ma-suk-nya?',
          phraseMeaning: 'Pertanyaan sopan untuk menanyakan lokasi pintu masuk',
          phraseLang: 'id-ID',
          whenToUse: 'Dipakai saat bertanya lokasi loket, stasiun, atau pintu masuk kepada petugas maupun warga setempat.',
          pronunciationGuide: 'Beri jeda tipis setelah “Permisi,” lalu naikkan intonasi lembut di akhir kalimat tanya.',
          etiquetteTitle: 'Tunjuk dengan ibu jari',
          etiquetteBody: 'Di banyak daerah Jawa dan Indonesia, menunjuk arah memakai ibu jari kanan (bukan telunjuk) dianggap jauh lebih sopan.',
          exampleScript: 'Permisi, Pak, di mana pintu masuk candi?',
          exampleReading: 'Per-mi-si, Pak, di ma-na pin-tu ma-suk can-di?',
          exampleMeaning: 'Permisi, Pak, di mana pintu masuk candi?',
        },
        listen: {
          prompt: 'Ungkapan mana yang paling sopan untuk mulai bertanya arah kepada petugas?',
          options: [
            { id: 'permisi', script: 'Permisi, di mana pintu masuknya?', reading: 'Bertanya arah sopan', lang: 'id-ID', correct: true, feedback: 'Tepat! “Permisi” membuat pertanyaanmu terdengar santun.' },
            { id: 'berapa', script: 'Berapa harganya?', reading: 'Menanyakan harga', lang: 'id-ID', correct: false, feedback: 'Itu untuk menanyakan harga barang, bukan arah lokasi.' },
            { id: 'kenyang', script: 'Sudah kenyang', reading: 'Selesai makan', lang: 'id-ID', correct: false, feedback: 'Ungkapan itu dipakai setelah makan. Pilih kalimat tanya lokasi.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Permisi, di mana pintu masuknya?”',
          meaning: 'Permisi, di mana pintu masuknya?',
          speakText: 'Permisi, di mana pintu masuknya?',
          speakLang: 'id-ID',
          answerOrder: ['Permisi,', 'di mana', 'pintu masuknya?'],
          tiles: [
            { id: 'd2', text: 'di mana', gloss: 'menanyakan letak' },
            { id: 'd3', text: 'pintu masuknya?', gloss: 'lokasi tujuan' },
            { id: 'd1', text: 'Permisi,', gloss: 'pembuka sopan' },
          ],
        },
        dialogue: {
          lead: 'Tanyakan arah menuju jalur teras relief kepada pemandu di pos informasi Borobudur.',
          npcName: 'Pemandu Pos Informasi',
          turns: [
            {
              npcLine: 'Halo, ada yang bisa saya bantu di area taman wisata hari ini?',
              hint: 'Buka dengan “Permisi” dan tanyakan lokasi pintu masuk dengan jelas.',
              choices: [
                {
                  label: '“Permisi, Pak, di mana pintu masuk menuju teras candi?”',
                  correct: true,
                  npcReply: 'Ikuti jalur batu di sebelah kanan sekitar 100 meter, nanti terlihat gerbang loket timur.',
                },
                {
                  label: '“Pintu masuk mana?” tanpa menyapa dulu.',
                  correct: false,
                  npcReply: 'Coba awali dengan “Permisi” agar pertanyaan terasa lebih santun.',
                },
              ],
            },
            {
              npcLine: 'Pemandu sudah menunjuk arah jalur timur dengan jelas. Apa respons terbaikmu?',
              hint: 'Konfirmasi bahwa kamu paham dan ucapkan terima kasih.',
              choices: [
                {
                  label: '“Baik, Pak, jalurnya jelas. Terima kasih banyak!”',
                  correct: true,
                  npcReply: 'Sama-sama! Hati-hati saat menaiki tangga batu ya.',
                },
                {
                  label: 'Menggeleng lalu berjalan pergi tanpa membalas.',
                  correct: false,
                  npcReply: 'Ucapkan terima kasih singkat agar petugas tahu arahannya membantu.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'ordering',
        num: 3,
        title: 'Pesan Makanan / Belanja',
        subtitle: 'Memesan kuliner atau minuman di kedai lokal dengan sopan',
        situation: 'Memesan wedang ronde dan kudapan di kedai Malioboro',
        xp: 65,
        materi: {
          lead: 'Saat memesan di warung atau kedai, kata “Boleh saya pesan…” dan “tolong” terdengar jauh lebih hangat dibanding langsung menyebut nama barang.',
          phraseScript: 'Boleh saya pesan satu?',
          phraseReading: 'bo-leh sa-ya pe-san sa-tu?',
          phraseMeaning: 'Cara sopan memesan satu porsi makanan atau minuman',
          phraseLang: 'id-ID',
          whenToUse: 'Dipakai saat memesan makanan, minuman, atau membeli kerajinan di kedai dan pasar tradisional.',
          pronunciationGuide: 'Ucapkan mengalir lembut: bo-leh sa-ya pe-san sa-tu, lalu sebutkan menu yang diinginkan.',
          etiquetteTitle: 'Menerima dengan tangan kanan',
          etiquetteBody: 'Saat menyerahkan uang atau menerima pesanan, gunakan tangan kanan (atau kedua tangan) sebagai tanda hormat kepada penjual.',
          exampleScript: 'Bu, boleh saya pesan teh hangat satu?',
          exampleReading: 'Bu, bo-leh sa-ya pe-san teh ha-ngat sa-tu?',
          exampleMeaning: 'Bu, boleh saya pesan satu teh hangat?',
        },
        listen: {
          prompt: 'Kalimat mana yang paling sopan saat memesan minuman di kedai lokal?',
          options: [
            { id: 'pesan', script: 'Boleh saya pesan satu?', reading: 'Memesan dengan sopan', lang: 'id-ID', correct: true, feedback: 'Tepat! “Boleh saya pesan satu?” terdengar sopan dan ramah.' },
            { id: 'pulang', script: 'Saya mau pulang', reading: 'Ingin kembali', lang: 'id-ID', correct: false, feedback: 'Itu berarti kamu hendak pulang, bukan memesan menu.' },
            { id: 'tutup', script: 'Tokonya sudah tutup', reading: 'Keterangan toko tutup', lang: 'id-ID', correct: false, feedback: 'Pilih ungkapan untuk memesan makanan atau minuman.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Bu, boleh saya pesan satu?”',
          meaning: 'Bu, boleh saya pesan satu?',
          speakText: 'Bu, boleh saya pesan satu?',
          speakLang: 'id-ID',
          answerOrder: ['Bu,', 'boleh saya pesan', 'satu?'],
          tiles: [
            { id: 'o2', text: 'boleh saya pesan', gloss: 'permintaan sopan' },
            { id: 'o3', text: 'satu?', gloss: 'jumlah' },
            { id: 'o1', text: 'Bu,', gloss: 'panggilan' },
          ],
        },
        dialogue: {
          lead: 'Pesan minuman hangat di kedai sore Yogyakarta bersama pemilik warung.',
          npcName: 'Pemilik Kedai Malioboro',
          turns: [
            {
              npcLine: 'Selamat sore! Mau pesan wedang jahe atau teh hangat?',
              hint: 'Sebutkan pesananmu dengan kata “boleh saya pesan”.',
              choices: [
                {
                  label: '“Selamat sore, Bu. Boleh saya pesan teh hangat satu?”',
                  correct: true,
                  npcReply: 'Siap, satu teh hangat sebentar ya, saya buatkan yang baru diseduh.',
                },
                {
                  label: '“Teh satu, cepat ya.”',
                  correct: false,
                  npcReply: 'Nadanya terdengar tergesa. Gunakan “Boleh saya pesan…” agar lebih ramah.',
                },
              ],
            },
            {
              npcLine: 'Pesananmu sudah disajikan dengan ramah. Apa yang kamu lakukan saat membayar?',
              hint: 'Gunakan tangan kanan dan ucapkan terima kasih.',
              choices: [
                {
                  label: 'Serahkan uang dengan tangan kanan sambil berkata “Terima kasih, Bu!”',
                  correct: true,
                  npcReply: 'Sama-sama! Selamat menikmati teh hangatnya.',
                },
                {
                  label: 'Letakkan uang sambil menoleh ke arah lain tanpa berbicara.',
                  correct: false,
                  npcReply: 'Menyerahkan uang dengan tangan kanan dan ucapan terima kasih menunjukkan rasa hormat.',
                },
              ],
            },
          ],
        },
      },
    ],
  },
  {
    id: 'JPN',
    languageName: 'Bahasa Jepang',
    languageNative: '日本語',
    name: 'Jepang',
    city: 'Asakusa, Tokyo',
    badge: 'Jepang · Bahasa Jepang',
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
      lead: 'Pelajari konteks kawasan Asakusa, etika menyapa warga lokal, dan ungkapan pembuka dalam Bahasa Jepang.',
      placeTitle: 'Asakusa, Tokyo',
      placeBody: 'Perjalanan dimulai di gerbang merah Kaminarimon. Dari sana, lorong pertokoan Nakamise mengarah ke aula Sensō-ji dan stasiun terdekat.',
      cultureTitle: 'Sebelum meminta bantuan',
      cultureBody: 'Saat menghampiri penjaga toko atau warga lokal, buka percakapan dengan sapaan sopan agar tidak terkesan mendadak.',
      phraseScript: 'すみません',
      phraseReading: 'Sumimasen',
      phraseMeaning: 'Permisi / Maaf',
      phraseLang: 'ja-JP',
      phraseNote: 'Pakai sumimasen untuk menarik perhatian seseorang dengan sopan sebelum bertanya arah atau melihat barang.',
      pronunciationGuide: 'Ucapkan rata: su-mi-ma-sen. Huruf “u” pertama terdengar ringan, bukan ditekan panjang.',
      whenToUse: 'Dipakai saat memanggil penjaga toko, bertanya jalan kepada petugas, atau membuka pertanyaan di tempat umum.',
      exampleScript: 'すみません、えきはどこですか？',
      exampleReading: 'Sumimasen, eki wa doko desu ka?',
      exampleMeaning: 'Permisi, di mana stasiun?',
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
    topics: [
      {
        id: 'greetings',
        num: 1,
        title: 'Sapaan & Etika',
        subtitle: 'Membuka percakapan dengan sopan di tempat umum',
        situation: 'Menyapa penjaga toko suvenir di lorong Nakamise, Asakusa',
        xp: 65,
        materi: {
          lead: 'Di Jepang, “Sumimasen” adalah ungkapan serbaguna yang paling aman untuk menarik perhatian seseorang dengan sopan sebelum bertanya.',
          phraseScript: 'すみません',
          phraseReading: 'Sumimasen',
          phraseMeaning: 'Permisi / Maaf',
          phraseLang: 'ja-JP',
          whenToUse: 'Dipakai saat memanggil penjaga toko, bertanya arah kepada petugas, atau meminta izin lewat.',
          pronunciationGuide: 'Ucapkan rata tanpa penekanan keras: su-mi-ma-sen. Huruf “u” pertama terdengar ringan.',
          etiquetteTitle: 'Tutup dengan ucapan terima kasih',
          etiquetteBody: 'Setelah dibantu atau selesai melihat barang di toko, bungkuk tipis dan ucapkan “Arigatō gozaimasu” (terima kasih banyak).',
          exampleScript: 'すみません、ありがとうございます',
          exampleReading: 'Sumimasen, arigatō gozaimasu',
          exampleMeaning: 'Permisi, terima kasih banyak',
        },
        listen: {
          prompt: 'Manakah ungkapan Bahasa Jepang untuk “permisi” sebelum membuka pertanyaan?',
          options: [
            { id: 'sumimasen', script: 'すみません', reading: 'Sumimasen', lang: 'ja-JP', correct: true, feedback: 'Tepat! Sumimasen dipakai untuk membuka percakapan dengan sopan.' },
            { id: 'arigato', script: 'ありがとう', reading: 'Arigatō', lang: 'ja-JP', correct: false, feedback: 'Arigatō berarti “terima kasih”. Pilih ungkapan untuk “permisi”.' },
            { id: 'ohayo', script: 'おはよう', reading: 'Ohayō', lang: 'ja-JP', correct: false, feedback: 'Ohayō adalah sapaan “selamat pagi”. Pilih “Sumimasen”.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Terima kasih banyak” dalam bentuk sopan',
          meaning: 'Terima kasih banyak (sopan)',
          speakText: 'ありがとうございます',
          speakLang: 'ja-JP',
          answerOrder: ['ありがとう', 'ございます'],
          tiles: [
            { id: 'jg2', text: 'ございます', gloss: 'bentuk sopan' },
            { id: 'jg1', text: 'ありがとう', gloss: 'terima kasih' },
          ],
        },
        dialogue: {
          lead: 'Coba percakapan dua giliran bersama penjaga toko suvenir di lorong Nakamise, Asakusa.',
          npcName: 'Penjaga Toko Nakamise',
          turns: [
            {
              npcLine: 'Irasshaimase! Ada yang bisa saya bantu di toko hari ini?',
              hint: 'Awali dengan “Sumimasen” sebelum menanyakan barang.',
              choices: [
                {
                  label: '“Sumimasen, boleh saya lihat kipas lipat yang di rak atas?”',
                  correct: true,
                  npcReply: 'Tentu! Ini kipas buatan tangan Asakusa. Silakan dicoba dulu.',
                },
                {
                  label: '“Yang di atas itu harganya berapa?”',
                  correct: false,
                  npcReply: 'Penjaga toko sempat kaget karena langsung ditanya tanpa pembuka. Coba awali dengan “Sumimasen”.',
                },
              ],
            },
            {
              npcLine: 'Kalau kamu sudah melihat-lihat, apa yang sebaiknya diucapkan sebelum pamit?',
              hint: 'Tutup interaksi dengan ucapan terima kasih sopan.',
              choices: [
                {
                  label: '“Arigatō gozaimasu, terima kasih banyak!”',
                  correct: true,
                  npcReply: 'Sama-sama! Selamat menikmati perjalananmu di Asakusa.',
                },
                {
                  label: 'Langsung pergi meninggalkan meja tanpa berkata apa pun.',
                  correct: false,
                  npcReply: 'Ucapkan “Arigatō gozaimasu” agar interaksi berakhir hangat.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'directions',
        num: 2,
        title: 'Tanya Arah',
        subtitle: 'Menanyakan lokasi stasiun kereta dengan struktur sopan',
        situation: 'Bertanya jalan ke Stasiun Asakusa kepada petugas informasi',
        xp: 65,
        materi: {
          lead: 'Pola “[Tempat] wa doko desu ka?” sangat praktis — tinggal ganti nama tempat di depan untuk menanyakan lokasi mana pun di Jepang.',
          phraseScript: 'えきはどこですか？',
          phraseReading: 'Eki wa doko desu ka?',
          phraseMeaning: 'Di mana stasiun?',
          phraseLang: 'ja-JP',
          whenToUse: 'Dipakai saat mencari stasiun (eki), pintu keluar, atau lokasi wisata dengan bertanya kepada petugas.',
          pronunciationGuide: 'Baca mengalir: e-ki wa do-ko de-su ka (akhiran “su” pada desu diucapkan sangat tipis, seperti “des-ka”).',
          etiquetteTitle: 'Selalu awali dengan Sumimasen',
          etiquetteBody: 'Sebelum mengucapkan “Eki wa doko desu ka?”, awali dengan “Sumimasen” agar petugas tahu kamu hendak bertanya.',
          exampleScript: 'すみません、えきはどこですか？',
          exampleReading: 'Sumimasen, eki wa doko desu ka?',
          exampleMeaning: 'Permisi, di mana stasiun?',
        },
        listen: {
          prompt: 'Manakah pertanyaan Bahasa Jepang untuk “Di mana stasiun?”',
          options: [
            { id: 'eki', script: 'えきはどこですか？', reading: 'Eki wa doko desu ka?', lang: 'ja-JP', correct: true, feedback: 'Tepat! “Eki” berarti stasiun, dan “doko desu ka?” berarti di mana.' },
            { id: 'ikura', script: 'いくらですか？', reading: 'Ikura desu ka?', lang: 'ja-JP', correct: false, feedback: '“Ikura desu ka?” artinya “Berapa harganya?”. Pilih yang menanyakan stasiun.' },
            { id: 'konnichiwa', script: 'こんにちは', reading: 'Konnichiwa', lang: 'ja-JP', correct: false, feedback: '“Konnichiwa” adalah sapaan “Halo / Selamat siang”.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Permisi, di mana stasiun?”',
          meaning: 'Permisi, di mana stasiun?',
          speakText: 'すみません、えきはどこですか？',
          speakLang: 'ja-JP',
          answerOrder: ['すみません、', 'えきは', 'どこですか？'],
          tiles: [
            { id: 'jd2', text: 'えきは', gloss: 'stasiun' },
            { id: 'jd3', text: 'どこですか？', gloss: 'di mana?' },
            { id: 'jd1', text: 'すみません、', gloss: 'Permisi,' },
          ],
        },
        dialogue: {
          lead: 'Tanyakan arah menuju Stasiun Asakusa kepada petugas informasi di dekat Kaminarimon.',
          npcName: 'Petugas Informasi Asakusa',
          turns: [
            {
              npcLine: 'Konnichiwa! Ada tempat yang sedang kamu cari di sekitar Asakusa?',
              hint: 'Gunakan “Sumimasen” diikuti “eki wa doko desu ka?”.',
              choices: [
                {
                  label: '“Sumimasen, eki wa doko desu ka?” (Permisi, di mana stasiun?)',
                  correct: true,
                  npcReply: 'Lurus saja ke timur dari gerbang Kaminarimon sekitar 2 menit, pintu masuk Stasiun Asakusa ada di sebelah kiri.',
                },
                {
                  label: '“Eki!” sambil menunjuk cepat tanpa menyapa.',
                  correct: false,
                  npcReply: 'Gunakan kalimat lengkap “Sumimasen, eki wa doko desu ka?” supaya terdengar sopan.',
                },
              ],
            },
            {
              npcLine: 'Petugas sudah menunjukkan jalan ke stasiun dengan ramah. Bagaimana kamu menutupnya?',
              hint: 'Berikan ucapan terima kasih sopan.',
              choices: [
                {
                  label: '“Arigatō gozaimasu!” sambil sedikit membungkuk.',
                  correct: true,
                  npcReply: 'Dō itashimashite! Hati-hati di perjalanan menuju stasiun.',
                },
                {
                  label: 'Langsung berlari pergi tanpa membalas.',
                  correct: false,
                  npcReply: 'Ucapkan “Arigatō gozaimasu” untuk menghargai bantuan petugas.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'ordering',
        num: 3,
        title: 'Pesan Makanan / Belanja',
        subtitle: 'Memesan menu atau membeli barang di kedai dengan sopan',
        situation: 'Memesan teh matcha dan kue ningyo-yaki di kedai Asakusa',
        xp: 65,
        materi: {
          lead: 'Saat menunjuk menu atau barang yang ingin dipesan, frasa “Kore o onegaishimasu” (Tolong yang ini) adalah frasa paling berguna untuk wisatawan.',
          phraseScript: 'これをお願いします',
          phraseReading: 'Kore o onegaishimasu',
          phraseMeaning: 'Tolong yang ini',
          phraseLang: 'ja-JP',
          whenToUse: 'Dipakai saat memesan makanan dari daftar menu bergambar atau membeli camilan di kedai.',
          pronunciationGuide: 'Ucapkan lembut: ko-re o o-ne-gai-shi-mas (huruf “u” di akhir hampir tidak terdengar).',
          etiquetteTitle: 'Nampan uang kasir',
          etiquetteBody: 'Di Jepang, letakkan uang tunai atau kartu di nampan kecil di meja kasir — bukan langsung disodorkan ke tangan kasir.',
          exampleScript: 'すみません、これをお願いします',
          exampleReading: 'Sumimasen, kore o onegaishimasu',
          exampleMeaning: 'Permisi, tolong yang ini',
        },
        listen: {
          prompt: 'Ungkapan mana yang dipakai untuk memesan menu sambil menunjuk “Tolong yang ini”?',
          options: [
            { id: 'kore', script: 'これをお願いします', reading: 'Kore o onegaishimasu', lang: 'ja-JP', correct: true, feedback: 'Tepat! “Kore o onegaishimasu” berarti “Tolong yang ini”.' },
            { id: 'sayonara', script: 'さようなら', reading: 'Sayōnara', lang: 'ja-JP', correct: false, feedback: '“Sayōnara” adalah ucapan selamat tinggal.' },
            { id: 'eki', script: 'えきはどこですか？', reading: 'Eki wa doko desu ka?', lang: 'ja-JP', correct: false, feedback: 'Itu pertanyaan untuk mencari stasiun. Pilih frasa memesan barang.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Permisi, tolong yang ini”',
          meaning: 'Permisi, tolong yang ini',
          speakText: 'すみません、これをお願いします',
          speakLang: 'ja-JP',
          answerOrder: ['すみません、', 'これを', 'お願いします'],
          tiles: [
            { id: 'jo2', text: 'これを', gloss: 'yang ini' },
            { id: 'jo3', text: 'お願いします', gloss: 'tolong / mohon' },
            { id: 'jo1', text: 'すみません、', gloss: 'Permisi,' },
          ],
        },
        dialogue: {
          lead: 'Pesan camilan hangat ningyo-yaki di kedai kecil Asakusa.',
          npcName: 'Penjaga Kedai Matcha',
          turns: [
            {
              npcLine: 'Irasshaimase! Silakan lihat daftar menu di meja, mau pesan yang mana?',
              hint: 'Gunakan “Sumimasen, kore o onegaishimasu” saat menunjuk menu.',
              choices: [
                {
                  label: '“Sumimasen, kore o onegaishimasu!” sambil menunjuk menu matcha.',
                  correct: true,
                  npcReply: 'Baik! Satu matcha hangat segera disiapkan. Totalnya 500 yen.',
                },
                {
                  label: 'Hanya mengetuk gambar menu keras-keras tanpa berkata apa pun.',
                  correct: false,
                  npcReply: 'Ucapkan “Sumimasen, kore o onegaishimasu” agar pesananmu terdengar sopan.',
                },
              ],
            },
            {
              npcLine: 'Kasir menyiapkan nampan kecil untuk pembayaran. Apa langkah yang paling tepat?',
              hint: 'Ingat etika pembayaran di kasir Jepang dan ucapkan terima kasih.',
              choices: [
                {
                  label: 'Letakkan uang di nampan kecil lalu ucapkan “Arigatō gozaimasu!”',
                  correct: true,
                  npcReply: 'Arigatō gozaimashita! Silakan nikmati matcha hangatnya.',
                },
                {
                  label: 'Menaruh uang sembarangan di tepi meja kasir.',
                  correct: false,
                  npcReply: 'Di Jepang, meletakkan uang di nampan kecil adalah tanda sopan santun.',
                },
              ],
            },
          ],
        },
      },
    ],
  },
  {
    id: 'SGP',
    languageName: 'Bahasa Inggris',
    languageNative: 'English',
    name: 'Singapura',
    city: 'Botanic Gardens & Maxwell',
    badge: 'Singapura · Bahasa Inggris',
    stampScript: 'SG',
    stampTitle: 'Singapura',
    photo: '/landing/profile/photos/SGP/botanic-gardens.webp',
    photoAlt: 'Kebun Raya Singapura dengan pepohonan tropis dan jalur pejalan kaki',
    cardTitle: 'Kenali Singapura',
    cardScript: 'Excuse me',
    cardDialogueSub: 'Pesan di hawker centre',
    cardRouteSub: 'Cari stasiun MRT terdekat',
    profileHref: '/profil/singapura',
    journal: {
      lead: 'Pelajari tata krama di pusat jajanan hawker Singapura dan ungkapan pembuka yang sopan dalam Bahasa Inggris.',
      placeTitle: 'Botanic Gardens & Maxwell, Singapura',
      placeBody: 'Dari rindangnya Singapore Botanic Gardens, perjalanan berlanjut ke Maxwell Food Centre untuk mencicipi kuliner lokal dan naik MRT.',
      cultureTitle: 'Etika di hawker centre',
      cultureBody: 'Di pusat jajanan hawker, biasakan mengantre tertib, membuka pesanan dengan sopan, dan mengembalikan baki ke rak pengembalian selesai makan.',
      phraseScript: 'Excuse me',
      phraseReading: 'ik-skyuz mi',
      phraseMeaning: 'Permisi',
      phraseLang: 'en-US',
      phraseNote: 'Awali pertanyaan kepada petugas atau penjaga kios dengan “Excuse me” agar percakapan terdengar sopan dan natural.',
      pronunciationGuide: 'Ucapkan mengalir: ik-skyuz mi. Naikkan intonasi tipis di akhir saat hendak bertanya arah.',
      whenToUse: 'Dipakai sebelum bertanya arah MRT, meminta izin lewat, atau membuka percakapan dengan petugas dan pemilik kios.',
      exampleScript: 'Excuse me, where is the MRT station?',
      exampleReading: 'ik-skyuz mi, wer iz dhe em-ar-ti stey-syen?',
      exampleMeaning: 'Permisi, di mana stasiun MRT?',
    },
    training: {
      lead: 'Selesaikan dua ronde singkat: kenali ungkapan pembuka yang sopan, lalu susun pertanyaan arah stasiun MRT.',
      round1: {
        prompt: 'Ronde 1 · Manakah ungkapan Bahasa Inggris untuk “permisi” sebelum bertanya arah?',
        options: [
          { id: 'excuse', script: 'Excuse me', reading: 'Permisi', lang: 'en-US', correct: true, feedback: 'Tepat! “Excuse me” dipakai untuk menyapa dengan sopan sebelum bertanya.' },
          { id: 'thankyou', script: 'Thank you', reading: 'Terima kasih', lang: 'en-US', correct: false, feedback: '“Thank you” berarti terima kasih. Pilih ungkapan untuk “permisi”.' },
          { id: 'goodbye', script: 'See you later', reading: 'Sampai jumpa', lang: 'en-US', correct: false, feedback: '“See you later” dipakai saat berpamitan. Pilih “Excuse me”.' },
        ],
      },
      round2: {
        prompt: 'Ronde 2 · Ketuk ubin secara berurutan untuk menyusun “Permisi, di mana stasiun MRT?”',
        meaning: 'Permisi, di mana stasiun MRT?',
        speakText: 'Excuse me, where is the MRT station?',
        speakLang: 'en-US',
        answerOrder: ['Excuse me,', 'where is', 'the MRT station?'],
        tiles: [
          { id: 's2', text: 'where is', gloss: 'di mana' },
          { id: 's3', text: 'the MRT station?', gloss: 'stasiun MRT?' },
          { id: 's1', text: 'Excuse me,', gloss: 'Permisi,' },
        ],
      },
    },
    dialogue: {
      lead: 'Coba percakapan dua giliran bersama penjual makanan di Maxwell Food Centre, Singapura.',
      npcName: 'Penjual Kios Maxwell',
      turns: [
        {
          npcLine: 'Hello! What would you like to order today?',
          hint: 'Sapa balik dengan sopan dan sebutkan pesananmu menggunakan “please”.',
          choices: [
            {
              label: '“Excuse me, one chicken rice, please.”',
              correct: true,
              npcReply: 'Sure thing! Here is your tray. Don’t forget to enjoy the ginger sauce.',
            },
            {
              label: '“Give me chicken rice now.”',
              correct: false,
              npcReply: 'Nadanya terlalu memerintah. Tambahkan “Excuse me” atau “please” agar lebih sopan.',
            },
          ],
        },
        {
          npcLine: 'Kamu sudah selesai makan di meja hawker centre. Apa yang sebaiknya dilakukan sebelum pergi?',
          hint: 'Ingat etika hawker centre dan tutup dengan ucapan terima kasih.',
          choices: [
            {
              label: 'Kembalikan baki ke rak pengembalian sambil berkata “Thank you!”',
              correct: true,
              npcReply: 'Thank you too! Have a great trip exploring Singapore.',
            },
            {
              label: 'Tinggalkan baki dan piring kotor di meja begitu saja.',
              correct: false,
              npcReply: 'Di Singapura, pengunjung wajib mengembalikan baki ke rak pengembalian setelah makan.',
            },
          ],
        },
      ],
    },
    mission: {
      lead: 'Bantu Nara melewati 3 titik peta dari Botanic Gardens menuju Stasiun MRT Maxwell.',
      checkpoints: ['Botanic Gardens', 'Tanya petugas', 'Stasiun MRT Maxwell'],
      steps: [
        {
          prompt: 'Pos 1 · Nara baru keluar dari gerbang Botanic Gardens dan melihat dua arah jalur pejalan kaki. Apa langkah pertamanya?',
          choices: [
            {
              label: 'Amati papan penunjuk MRT dan hampiri petugas di pos informasi.',
              correct: true,
              reply: 'Tepat! Nara langsung menemukan petugas informasi di dekat gerbang. Pin 3D bergerak maju.',
            },
            {
              label: 'Menyeberang jalan besar di luar garis penyeberangan.',
              correct: false,
              reply: 'Gunakan jalur pejalan kaki resmi dan cek papan petunjuk MRT terlebih dulu.',
            },
          ],
        },
        {
          prompt: 'Pos 2 · Nara sudah di depan petugas. Bagaimana cara sopan menanyakan arah stasiun MRT?',
          choices: [
            {
              label: '“Excuse me, where is the MRT station?”',
              correct: true,
              reply: 'Petugas menunjuk pintu masuk MRT di seberang jalan. Nara tiba di Stasiun MRT Maxwell!',
            },
            {
              label: '“MRT where?” tanpa menyapa lebih dulu.',
              correct: false,
              reply: 'Coba awali dengan “Excuse me” dan gunakan kalimat yang lebih lengkap dan sopan.',
            },
          ],
        },
      ],
    },
    topics: [
      {
        id: 'greetings',
        num: 1,
        title: 'Sapaan & Etika',
        subtitle: 'Membuka percakapan sopan di ruang publik internasional',
        situation: 'Menyapa petugas di Singapore Botanic Gardens',
        xp: 65,
        materi: {
          lead: 'Dalam Bahasa Inggris, kombinasi “Excuse me” (permisi), “please” (tolong), dan “Thank you” (terima kasih) menjadi kunci percakapan yang ramah dan profesional.',
          phraseScript: 'Excuse me',
          phraseReading: 'ik-skyuz mi',
          phraseMeaning: 'Permisi',
          phraseLang: 'en-US',
          whenToUse: 'Dipakai saat menarik perhatian petugas, meminta izin lewat di trotoar ramai, atau membuka pertanyaan.',
          pronunciationGuide: 'Ucapkan mengalir: ik-skyuz mi. Hindari nada tinggi yang terdengar seperti menegur.',
          etiquetteTitle: 'Antre tertib & sapa singkat',
          etiquetteBody: 'Di Singapura, antre rapi dan memberi ruang penumpang keluar dari kereta/lift terlebih dulu sangat dihargai.',
          exampleScript: 'Excuse me, may I ask a question?',
          exampleReading: 'ik-skyuz mi, mey ai ask e kwes-cyen?',
          exampleMeaning: 'Permisi, bolehkah saya bertanya?',
        },
        listen: {
          prompt: 'Manakah ungkapan Bahasa Inggris untuk “permisi” sebelum bertanya?',
          options: [
            { id: 'excuse', script: 'Excuse me', reading: 'Permisi', lang: 'en-US', correct: true, feedback: 'Tepat! “Excuse me” dipakai untuk membuka percakapan dengan sopan.' },
            { id: 'thankyou', script: 'Thank you', reading: 'Terima kasih', lang: 'en-US', correct: false, feedback: '“Thank you” berarti terima kasih. Pilih ungkapan untuk “permisi”.' },
            { id: 'goodbye', script: 'See you later', reading: 'Sampai jumpa', lang: 'en-US', correct: false, feedback: '“See you later” dipakai saat berpamitan.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Permisi, terima kasih banyak!”',
          meaning: 'Permisi, terima kasih banyak!',
          speakText: 'Excuse me, thank you very much!',
          speakLang: 'en-US',
          answerOrder: ['Excuse me,', 'thank you', 'very much!'],
          tiles: [
            { id: 'eg2', text: 'thank you', gloss: 'terima kasih' },
            { id: 'eg3', text: 'very much!', gloss: 'banyak!' },
            { id: 'eg1', text: 'Excuse me,', gloss: 'Permisi,' },
          ],
        },
        dialogue: {
          lead: 'Sapa petugas di gerbang Singapore Botanic Gardens untuk menanyakan lokasi taman anggrek.',
          npcName: 'Petugas Botanic Gardens',
          turns: [
            {
              npcLine: 'Good morning! Welcome to the Singapore Botanic Gardens.',
              hint: 'Sapa balik dan gunakan “Excuse me” sebelum bertanya.',
              choices: [
                {
                  label: '“Good morning! Excuse me, may I ask where the Orchid Garden is?”',
                  correct: true,
                  npcReply: 'Of course! Just follow the shaded path ahead for five minutes.',
                },
                {
                  label: '“Orchid Garden where?” tanpa menyapa balik.',
                  correct: false,
                  npcReply: 'Awali dengan sapaan atau “Excuse me” agar terdengar lebih ramah.',
                },
              ],
            },
            {
              npcLine: 'Petugas selesai memberi peta kecil taman. Apa ucapanmu?',
              hint: 'Berikan ucapan terima kasih yang hangat.',
              choices: [
                {
                  label: '“Thank you very much for your help!”',
                  correct: true,
                  npcReply: 'You’re welcome! Enjoy your walk through the gardens.',
                },
                {
                  label: 'Mengambil peta tanpa mengucapkan apa-apa.',
                  correct: false,
                  npcReply: 'Ucapkan “Thank you” saat menerima bantuan atau brosur.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'directions',
        num: 2,
        title: 'Tanya Arah',
        subtitle: 'Menanyakan stasiun MRT & rute transportasi umum',
        situation: 'Mencari pintu masuk Stasiun MRT Maxwell di pusat kota',
        xp: 65,
        materi: {
          lead: 'Untuk menanyakan arah transportasi umum, gunakan pola “Where is the [nama tempat]?” diawali “Excuse me”.',
          phraseScript: 'Where is the MRT station?',
          phraseReading: 'wer iz dhe em-ar-ti stey-syen?',
          phraseMeaning: 'Di mana stasiun MRT?',
          phraseLang: 'en-US',
          whenToUse: 'Dipakai saat mencari stasiun MRT, halte bus, atau pintu keluar mal di Singapura dan negara berbahasa Inggris.',
          pronunciationGuide: 'Baca jelas: wer iz dhe em-ar-ti stey-syen, dengan intonasi naik tipis di akhir.',
          etiquetteTitle: 'Berdiri di sisi kiri eskalator',
          etiquetteBody: 'Saat naik eskalator menuju peron MRT di Singapura, berdirilah di sisi kiri agar sisi kanan kosong bagi pejalan cepat.',
          exampleScript: 'Excuse me, where is the MRT station?',
          exampleReading: 'ik-skyuz mi, wer iz dhe em-ar-ti stey-syen?',
          exampleMeaning: 'Permisi, di mana stasiun MRT?',
        },
        listen: {
          prompt: 'Kalimat mana yang tepat untuk menanyakan lokasi stasiun MRT?',
          options: [
            { id: 'mrt', script: 'Where is the MRT station?', reading: 'Di mana stasiun MRT?', lang: 'en-US', correct: true, feedback: 'Tepat! Kalimat ini langsung dipahami petugas maupun warga lokal.' },
            { id: 'price', script: 'How much is this?', reading: 'Berapa harganya?', lang: 'en-US', correct: false, feedback: '“How much is this?” dipakai untuk menanyakan harga barang.' },
            { id: 'morning', script: 'Good night', reading: 'Selamat malam/tidur', lang: 'en-US', correct: false, feedback: '“Good night” adalah ucapan selamat tidur/perpisahan malam.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Permisi, di mana stasiun MRT?”',
          meaning: 'Permisi, di mana stasiun MRT?',
          speakText: 'Excuse me, where is the MRT station?',
          speakLang: 'en-US',
          answerOrder: ['Excuse me,', 'where is', 'the MRT station?'],
          tiles: [
            { id: 'ed2', text: 'where is', gloss: 'di mana' },
            { id: 'ed3', text: 'the MRT station?', gloss: 'stasiun MRT?' },
            { id: 'ed1', text: 'Excuse me,', gloss: 'Permisi,' },
          ],
        },
        dialogue: {
          lead: 'Tanyakan pintu masuk Stasiun MRT Maxwell kepada petugas stasiun.',
          npcName: 'Petugas MRT Singapura',
          turns: [
            {
              npcLine: 'Hi there! Looking for a specific MRT line?',
              hint: 'Gunakan “Excuse me, where is the MRT station?”.',
              choices: [
                {
                  label: '“Excuse me, where is the entrance to Maxwell MRT station?”',
                  correct: true,
                  npcReply: 'Cross at the traffic light right ahead, then take Exit 1 down the escalator.',
                },
                {
                  label: '“Show me MRT now.”',
                  correct: false,
                  npcReply: 'Kalimat itu terdengar memerintah. Pakai “Excuse me, where is…”.',
                },
              ],
            },
            {
              npcLine: 'Petugas mengarahkanmu ke Exit 1. Bagaimana kamu merespons?',
              hint: 'Konfirmasi singkat dan ucapkan terima kasih.',
              choices: [
                {
                  label: '“Got it, thank you so much!”',
                  correct: true,
                  npcReply: 'No problem! Have a smooth ride.',
                },
                {
                  label: 'Berbalik pergi tanpa menjawab.',
                  correct: false,
                  npcReply: 'Ucapkan “Thank you” agar interaksi terasa ramah.',
                },
              ],
            },
          ],
        },
      },
      {
        id: 'ordering',
        num: 3,
        title: 'Pesan Makanan / Belanja',
        subtitle: 'Memesan di hawker centre & etika mengembalikan baki',
        situation: 'Memesan nasi ayam di Maxwell Food Centre, Singapura',
        xp: 65,
        materi: {
          lead: 'Saat memesan di kios makanan, tambahkan kata “please” di akhir kalimat (“One chicken rice, please”) supaya terdengar alami dan sopan.',
          phraseScript: 'One chicken rice, please.',
          phraseReading: 'wan ci-ken rais, pliz',
          phraseMeaning: 'Satu nasi ayam, tolong.',
          phraseLang: 'en-US',
          whenToUse: 'Dipakai saat memesan makanan atau minuman di hawker centre, kafe, maupun food court.',
          pronunciationGuide: 'Tekankan kata “please” dengan lembut di akhir: wan ci-ken rais, pliz.',
          etiquetteTitle: 'Wajib kembalikan baki di hawker centre',
          etiquetteBody: 'Setelah selesai makan di hawker centre Singapura, kembalikan baki dan piring ke rak pengembalian (Tray Return Station).',
          exampleScript: 'Excuse me, one chicken rice, please.',
          exampleReading: 'ik-skyuz mi, wan ci-ken rais, pliz',
          exampleMeaning: 'Permisi, satu nasi ayam, tolong.',
        },
        listen: {
          prompt: 'Kalimat mana yang paling sopan saat memesan satu porsi nasi ayam?',
          options: [
            { id: 'order', script: 'One chicken rice, please.', reading: 'Satu nasi ayam, tolong', lang: 'en-US', correct: true, feedback: 'Tepat! Kata “please” membuat pesananmu langsung terdengar sopan.' },
            { id: 'exit', script: 'Where is the exit?', reading: 'Di mana pintu keluar?', lang: 'en-US', correct: false, feedback: 'Itu untuk menanyakan pintu keluar, bukan memesan makanan.' },
            { id: 'sorry', script: 'I am lost', reading: 'Saya tersesat', lang: 'en-US', correct: false, feedback: 'Itu berarti kamu tersesat. Pilih kalimat untuk memesan makanan.' },
          ],
        },
        build: {
          prompt: 'Ketuk ubin berurutan untuk menyusun “Permisi, satu nasi ayam, tolong.”',
          meaning: 'Permisi, satu nasi ayam, tolong.',
          speakText: 'Excuse me, one chicken rice, please.',
          speakLang: 'en-US',
          answerOrder: ['Excuse me,', 'one chicken rice,', 'please.'],
          tiles: [
            { id: 'eo2', text: 'one chicken rice,', gloss: 'satu nasi ayam,' },
            { id: 'eo3', text: 'please.', gloss: 'tolong.' },
            { id: 'eo1', text: 'Excuse me,', gloss: 'Permisi,' },
          ],
        },
        dialogue: {
          lead: 'Praktikkan memesan makanan di Maxwell Food Centre bersama penjual kios.',
          npcName: 'Penjual Kios Maxwell',
          turns: [
            {
              npcLine: 'Hello! What would you like to order today?',
              hint: 'Sebutkan pesananmu menggunakan “Excuse me” dan “please”.',
              choices: [
                {
                  label: '“Excuse me, one chicken rice, please.”',
                  correct: true,
                  npcReply: 'Sure thing! Here is your tray. Enjoy the ginger sauce too.',
                },
                {
                  label: '“Give me chicken rice now.”',
                  correct: false,
                  npcReply: 'Nadanya terlalu memerintah. Tambahkan “Excuse me” dan “please” agar lebih sopan.',
                },
              ],
            },
            {
              npcLine: 'Kamu sudah selesai makan di meja hawker centre. Apa yang sebaiknya dilakukan sebelum pergi?',
              hint: 'Ingat etika hawker centre dan tutup dengan ucapan terima kasih.',
              choices: [
                {
                  label: 'Kembalikan baki ke rak pengembalian sambil berkata “Thank you!”',
                  correct: true,
                  npcReply: 'Thank you too! Have a great trip exploring Singapore.',
                },
                {
                  label: 'Tinggalkan baki dan piring kotor di meja begitu saja.',
                  correct: false,
                  npcReply: 'Di Singapura, pengunjung wajib mengembalikan baki ke rak pengembalian setelah makan.',
                },
              ],
            },
          ],
        },
      },
    ],
  },
];

export const deskLanguageCatalog = [
  { id: 'IDN', languageName: 'Bahasa Indonesia', nativeName: 'Indonesia', countryName: 'Indonesia', available: true },
  { id: 'JPN', languageName: 'Bahasa Jepang', nativeName: '日本語', countryName: 'Jepang', available: true },
  { id: 'SGP', languageName: 'Bahasa Inggris', nativeName: 'English', countryName: 'Singapura', available: true },
  {
    id: 'KOR',
    languageName: 'Bahasa Korea',
    nativeName: '한국어',
    countryName: 'Korea Selatan',
    available: false,
    preview: {
      script: '안녕하세요',
      reading: 'Annyeonghaseyo',
      meaning: 'Halo (sopan)',
      lang: 'ko-KR',
      context: 'Dipakai saat menyapa petugas, penjaga toko, atau orang yang baru dikenal di Korea Selatan sambil sedikit membungkuk.',
    },
  },
  {
    id: 'CHN',
    languageName: 'Bahasa Mandarin',
    nativeName: '中文',
    countryName: 'Tiongkok',
    available: false,
    preview: {
      script: '你好',
      reading: 'Nǐ hǎo',
      meaning: 'Halo',
      lang: 'zh-CN',
      context: 'Sapaan dasar paling umum untuk menyapa siapa saja sepanjang hari; gunakan “Nín hǎo” (您好) untuk orang yang lebih tua.',
    },
  },
  {
    id: 'THA',
    languageName: 'Bahasa Thai',
    nativeName: 'ไทย',
    countryName: 'Thailand',
    available: false,
    preview: {
      script: 'สวัสดี',
      reading: 'Sawasdee',
      meaning: 'Halo / Salam sejahtera',
      lang: 'th-TH',
      context: 'Biasanya diikuti “khrap” (pria) atau “kha” (wanita) sambil merapatkan kedua telapak tangan (wai) di depan dada.',
    },
  },
  {
    id: 'VNM',
    languageName: 'Bahasa Vietnam',
    nativeName: 'Tiếng Việt',
    countryName: 'Vietnam',
    available: false,
    preview: {
      script: 'Xin chào',
      reading: 'Sin cao',
      meaning: 'Halo',
      lang: 'vi-VN',
      context: 'Sapaan sopan serbaguna saat memasuki kedai, hotel, atau menyapa warga lokal di Vietnam.',
    },
  },
  {
    id: 'MYS',
    languageName: 'Bahasa Melayu',
    nativeName: 'Melayu',
    countryName: 'Malaysia',
    available: false,
    preview: {
      script: 'Apa khabar?',
      reading: 'A-pa kha-bar?',
      meaning: 'Apa kabar?',
      lang: 'ms-MY',
      context: 'Sapaan akrab dan sopan untuk membuka percakapan di Malaysia dan Brunei; biasa dijawab “Khabar baik”.',
    },
  },
  {
    id: 'SAU',
    languageName: 'Bahasa Arab',
    nativeName: 'العربية',
    countryName: 'Arab Saudi',
    available: false,
    preview: {
      script: 'مرحبا',
      reading: 'Marhaban',
      meaning: 'Halo / Selamat datang',
      lang: 'ar-SA',
      context: 'Ungkapan sambutan hangat yang umum dipakai di negara-negara Asia Barat saat menyapa tamu maupun penjual.',
    },
  },
  {
    id: 'IND',
    languageName: 'Bahasa Hindi',
    nativeName: 'हिन्दी',
    countryName: 'India',
    available: false,
    preview: {
      script: 'नमस्ते',
      reading: 'Namaste',
      meaning: 'Salam hormat / Halo',
      lang: 'hi-IN',
      context: 'Diucapkan sambil merapatkan kedua telapak tangan di dada sebagai tanda hormat saat bertemu maupun berpamitan.',
    },
  },
  {
    id: 'TUR',
    languageName: 'Bahasa Turki',
    nativeName: 'Türkçe',
    countryName: 'Turki',
    available: false,
    preview: {
      script: 'Merhaba',
      reading: 'Mer-ha-ba',
      meaning: 'Halo / Salam',
      lang: 'tr-TR',
      context: 'Sapaan ramah yang sering dipakai saat masuk toko atau menyapa pedagang di Istanbul.',
    },
  },
  {
    id: 'PHL',
    languageName: 'Bahasa Tagalog',
    nativeName: 'Tagalog',
    countryName: 'Filipina',
    available: false,
    preview: {
      script: 'Kumusta',
      reading: 'Ku-mus-ta',
      meaning: 'Apa kabar? / Halo',
      lang: 'fil-PH',
      context: 'Tambahkan partikel “po” (“Kumusta po?”) untuk menunjukkan rasa hormat kepada orang yang lebih tua di Filipina.',
    },
  },
];

export const expeditionCountriesById = new Map(expeditionCountries.map(country => [country.id, country]));
