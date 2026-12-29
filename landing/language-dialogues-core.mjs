const ln = (script, reading, meaning, lang) => ({ script, reading, meaning, lang });

export const CORE_LANGUAGE_DIALOGUES = {
  IDN: {
    greetings: {
      lead: 'Praktikkan percakapan dua giliran bersama perajin batik tulis di dekat Yogyakarta.',
      npcName: 'Perajin Batik Yogyakarta',
      turns: [
        {
          npcLine: ln('Mari silakan mampir, saya sedang menorehkan malam dengan canting.', '', '', 'id-ID'),
          hint: 'Awali dengan sapaan pagi dan panggilan sopan sebelum bertanya.',
          choices: [
            {
              label: ln('Selamat pagi, Bu. Boleh saya lihat bagaimana canting digunakan?', '', '', 'id-ID'),
              correct: true,
              npcReply: ln('Selamat pagi! Tentu, perhatikan cara malam panas menjaga garis motif di kain ini.', '', '', 'id-ID'),
              note: 'Panggilan “Bu” dan sapaan pagi membuat obrolan terasa akrab dan sopan.',
            },
            {
              label: ln('Cepat sekali, jual kain yang sudah jadi saja?', '', '', 'id-ID'),
              correct: false,
              npcReply: ln('Silakan lihat-lihat dulu ya, proses membatik ini memang butuh kesabaran.', '', '', 'id-ID'),
              note: 'Awali dengan sapaan “Selamat pagi, Bu” sebelum mengajukan permintaan.',
            },
          ],
        },
        {
          npcLine: ln('Nah, setelah pewarnaan selesai, kain direbus untuk meluruhkan malamnya.', '', '', 'id-ID'),
          hint: 'Apresiasi penjelasannya dengan ucapan terima kasih yang tulus.',
          choices: [
            {
              label: ln('Terima kasih banyak penjelasannya, sangat menarik!', '', '', 'id-ID'),
              correct: true,
              npcReply: ln('Sama-sama! Semoga kunjunganmu ke Yogyakarta dan Borobudur berkesan.', '', '', 'id-ID'),
              note: 'Menutup obrolan dengan terima kasih menghargai waktu sang perajin.',
            },
            {
              label: ln('Sudah, saya mau lihat tempat lain saja.', '', '', 'id-ID'),
              correct: false,
              npcReply: ln('Baik, silakan lanjut berkeliling ya.', '', '', 'id-ID'),
              note: 'Ucapkan “Terima kasih” agar interaksi ditutup dengan ramah.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju jalur teras relief kepada pemandu di pos informasi Borobudur.',
      npcName: 'Pemandu Pos Informasi',
      turns: [
        {
          npcLine: ln('Halo, ada yang bisa saya bantu di area taman wisata hari ini?', '', '', 'id-ID'),
          hint: 'Buka dengan “Permisi” dan tanyakan lokasi pintu masuk dengan jelas.',
          choices: [
            {
              label: ln('Permisi, Pak, di mana pintu masuk menuju teras candi?', '', '', 'id-ID'),
              correct: true,
              npcReply: ln('Ikuti jalur batu di sebelah kanan sekitar 100 meter, nanti terlihat gerbang loket timur.', '', '', 'id-ID'),
              note: 'Menggabungkan “Permisi, Pak” dengan pertanyaan jelas terdengar santun.',
            },
            {
              label: ln('Pintu masuk candi sebelah mana?', '', '', 'id-ID'),
              correct: false,
              npcReply: ln('Jalurnya ada di sebelah kanan menuju gerbang loket timur.', '', '', 'id-ID'),
              note: 'Biasakan membuka pertanyaan arah dengan “Permisi” dan sapaan.',
            },
          ],
        },
        {
          npcLine: ln('Dari gerbang timur nanti tinggal lurus mengikuti penunjuk warna hijau.', '', '', 'id-ID'),
          hint: 'Konfirmasi bahwa arahan sudah jelas dan ucapkan terima kasih.',
          choices: [
            {
              label: ln('Baik, Pak, jalurnya jelas. Terima kasih banyak!', '', '', 'id-ID'),
              correct: true,
              npcReply: ln('Sama-sama! Hati-hati saat menaiki tangga batu ya.', '', '', 'id-ID'),
              note: 'Konfirmasi singkat membantu petugas memastikan arahannya dipahami.',
            },
            {
              label: ln('Ya, nanti saya cari sendiri.', '', '', 'id-ID'),
              correct: false,
              npcReply: ln('Silakan, kalau bingung bisa bertanya kembali di pos dekat gerbang.', '', '', 'id-ID'),
              note: 'Sertakan ucapan terima kasih saat seseorang telah meluangkan waktu membantu.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Pesan minuman hangat di kedai sore Yogyakarta bersama pemilik warung.',
      npcName: 'Pemilik Kedai Malioboro',
      turns: [
        {
          npcLine: ln('Selamat sore! Mau pesan wedang jahe atau teh hangat?', '', '', 'id-ID'),
          hint: 'Gunakan frasa “boleh saya pesan” dan panggilan sopan.',
          choices: [
            {
              label: ln('Selamat sore, Bu. Boleh saya pesan teh hangat satu?', '', '', 'id-ID'),
              correct: true,
              npcReply: ln('Siap, satu teh hangat sebentar ya, saya buatkan yang baru diseduh.', '', '', 'id-ID'),
              note: 'Frasa “boleh saya pesan” jauh lebih ramah dibanding langsung menyuruh.',
            },
            {
              label: ln('Teh satu, cepat ya.', '', '', 'id-ID'),
              correct: false,
              npcReply: ln('Baik, tunggu sebentar ya.', '', '', 'id-ID'),
              note: 'Nada tergesa terasa kurang sopan. Gunakan “boleh saya pesan”.',
            },
          ],
        },
        {
          npcLine: ln('Ini teh hangatnya, harganya lima ribu rupiah.', '', '', 'id-ID'),
          hint: 'Tutup transaksi dengan ucapan terima kasih yang hangat.',
          choices: [
            {
              label: ln('Ini uangnya dengan tangan kanan. Terima kasih banyak, Bu!', '', '', 'id-ID'),
              correct: true,
              npcReply: ln('Sama-sama! Selamat menikmati teh hangatnya.', '', '', 'id-ID'),
              note: 'Menyerahkan uang dengan tangan kanan adalah etika umum di Indonesia.',
            },
            {
              label: ln('Taruh saja uangnya di ujung meja.', '', '', 'id-ID'),
              correct: false,
              npcReply: ln('Terima kasih, uangnya saya terima ya.', '', '', 'id-ID'),
              note: 'Serahkan langsung dengan tangan kanan sambil berterima kasih.',
            },
          ],
        },
      ],
    },
  },
  JPN: {
    greetings: {
      lead: 'Coba percakapan dua giliran bersama penjaga toko suvenir di lorong Nakamise, Asakusa.',
      npcName: 'Penjaga Toko Nakamise',
      turns: [
        {
          npcLine: ln('いらっしゃいませ！何かお探しですか？', 'Irasshaimase! Nanika osagashi desu ka?', 'Selamat datang! Apakah ada yang sedang kamu cari?', 'ja-JP'),
          hint: 'Awali dengan “Sumimasen” sebelum meminta melihat kipas lipat.',
          choices: [
            {
              label: ln('すみません、上のせんすを見てもいいですか？', 'Sumimasen, ue no sensu o mite mo ii desu ka?', 'Permisi, boleh saya melihat kipas lipat di rak atas?', 'ja-JP'),
              correct: true,
              npcReply: ln('はい、どうぞ！浅草の手作りですよ。', 'Hai, dōzo! Asakusa no tezukuri desu yo.', 'Ya, silakan! Ini buatan tangan asli Asakusa.', 'ja-JP'),
              note: 'Membuka dengan “Sumimasen” membuat pertanyaan terdengar sangat sopan.',
            },
            {
              label: ln('上のやつ、いくら？', 'Ue no yatsu, ikura?', 'Yang di atas itu berapa?', 'ja-JP'),
              correct: false,
              npcReply: ln('えっと、こちらは二千円です。', 'Etto, kochira wa nisen-en desu.', 'Emm, yang ini harganya 2.000 yen.', 'ja-JP'),
              note: 'Bahasa terlalu santai untuk penjaga toko; awali dengan “Sumimasen” dan bentuk sopan “desu ka”.',
            },
          ],
        },
        {
          npcLine: ln('またいつでもお立ち寄りくださいね。', 'Mata itsudemo otachiyori kudasai ne.', 'Silakan mampir lagi kapan saja ya.', 'ja-JP'),
          hint: 'Tutup interaksi dengan ucapan terima kasih formal.',
          choices: [
            {
              label: ln('ありがとうございます！', 'Arigatō gozaimasu!', 'Terima kasih banyak!', 'ja-JP'),
              correct: true,
              npcReply: ln('いいえ、浅草の旅を楽しんでください！', 'Īe, Asakusa no tabi o tanoshinde kudasai!', 'Sama-sama, selamat menikmati perjalanan di Asakusa!', 'ja-JP'),
              note: 'Sertakan bungkuk ringan (eshaku) saat mengucapkan “Arigatō gozaimasu”.',
            },
            {
              label: ln('じゃあね。', 'Jā ne.', 'Dadah ya.', 'ja-JP'),
              correct: false,
              npcReply: ln('ありがとうございました。', 'Arigatō gozaimashita.', 'Terima kasih telah berkunjung.', 'ja-JP'),
              note: '“Jā ne” dipakai antar teman dekat. Kepada staf toko gunakan “Arigatō gozaimasu”.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju Stasiun Asakusa kepada petugas informasi dekat Kaminarimon.',
      npcName: 'Petugas Informasi Asakusa',
      turns: [
        {
          npcLine: ln('こんにちは！どちらへお出かけですか？', 'Konnichiwa! Dochira e odekake desu ka?', 'Halo! Kamu hendak pergi ke mana?', 'ja-JP'),
          hint: 'Gunakan pola “Sumimasen, eki wa doko desu ka?”.',
          choices: [
            {
              label: ln('すみません、浅草駅はどこですか？', 'Sumimasen, Asakusa-eki wa doko desu ka?', 'Permisi, di mana Stasiun Asakusa?', 'ja-JP'),
              correct: true,
              npcReply: ln('この道をまっすぐ東へ二分ほどです。左側にありますよ。', 'Kono michi o massugu higashi e nifun hodo desu. Hidarigawa ni arimasu yo.', 'Lurus ke timur sekitar dua menit. Ada di sisi kiri.', 'ja-JP'),
              note: 'Pola “[Tempat] wa doko desu ka?” sangat serbaguna untuk bertanya arah.',
            },
            {
              label: ln('えき！あっち？', 'Eki! Acchi?', 'Stasiun! Sana?', 'ja-JP'),
              correct: false,
              npcReply: ln('浅草駅はまっすぐ東へ進んで左側です。', 'Asakusa-eki wa massugu higashi e susunde hidarigawa desu.', 'Stasiun Asakusa ada di kiri setelah lurus ke timur.', 'ja-JP'),
              note: 'Gunakan kalimat sopan utuh agar petugas nyaman membantu.',
            },
          ],
        },
        {
          npcLine: ln('分かりましたか？気をつけて行ってくださいね。', 'Wakarimashita ka? Ki o tsukete itte kudasai ne.', 'Apakah sudah jelas? Hati-hati di jalan ya.', 'ja-JP'),
          hint: 'Konfirmasi bahwa sudah jelas lalu berterima kasih.',
          choices: [
            {
              label: ln('はい、分かりました。ありがとうございます！', 'Hai, wakarimashita. Arigatō gozaimasu!', 'Ya, saya mengerti. Terima kasih banyak!', 'ja-JP'),
              correct: true,
              npcReply: ln('どういたしまして！いってらっしゃいませ。', 'Dō itashimashite! Itterasshaimase.', 'Sama-sama! Selamat jalan.', 'ja-JP'),
              note: 'Sangat natural dan santun saat berpamitan kepada petugas.',
            },
            {
              label: ln('もういいよ。', 'Mō ii yo.', 'Sudah cukup.', 'ja-JP'),
              correct: false,
              npcReply: ln('何かあればまた聞いてくださいね。', 'Nanika areba mata kiite kudasai ne.', 'Kalau perlu bantuan lagi silakan bertanya.', 'ja-JP'),
              note: '“Mō ii yo” terdengar ketus; ucapkan “Arigatō gozaimasu”.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Pesan teh matcha hangat di kedai kecil Asakusa.',
      npcName: 'Penjaga Kedai Matcha',
      turns: [
        {
          npcLine: ln('いらっしゃいませ！ご注文はお決まりですか？', 'Irasshaimase! Gochūmon wa okimari desu ka?', 'Selamat datang! Sudah menentukan pesanan?', 'ja-JP'),
          hint: 'Gunakan “Sumimasen, kore o onegaishimasu” saat memesan.',
          choices: [
            {
              label: ln('すみません、抹茶を一つお願いします。', 'Sumimasen, matcha o hitotsu onegaishimasu.', 'Permisi, tolong pesan satu matcha.', 'ja-JP'),
              correct: true,
              npcReply: ln('かしこまりました！お会計は五百円になります。', 'Kashikomarimashita! Okaikei wa gohyaku-en ni narimasu.', 'Baik, segera disiapkan! Totalnya 500 yen.', 'ja-JP'),
              note: 'Akhiran “onegaishimasu” adalah standar paling sopan untuk memesan.',
            },
            {
              label: ln('抹茶、ちょうだい。', 'Matcha, chōdai.', 'Kasih matcha dong.', 'ja-JP'),
              correct: false,
              npcReply: ln('はい、一つでよろしいですか？五百円です。', 'Hai, hitotsu de yoroshii desu ka? Gohyaku-en desu.', 'Baik, satu saja ya? Harganya 500 yen.', 'ja-JP'),
              note: '“Chōdai” terlalu kasual untuk kasir; pakai “onegaishimasu”.',
            },
          ],
        },
        {
          npcLine: ln('お金はこちらのトレイにお願いいたします。', 'Okane wa kochira no torei ni onegai itashimasu.', 'Silakan letakkan uang di nampan kecil ini.', 'ja-JP'),
          hint: 'Tutup pembayaran di nampan kasir dengan ucapan terima kasih.',
          choices: [
            {
              label: ln('はい、どうぞ。ありがとうございます！', 'Hai, dōzo. Arigatō gozaimasu!', 'Ya, silakan. Terima kasih banyak!', 'ja-JP'),
              correct: true,
              npcReply: ln('ありがとうございました！どうぞごゆっくり。', 'Arigatō gozaimashita! Dōzo goyukkuri.', 'Terima kasih banyak! Selamat menikmati dengan santai.', 'ja-JP'),
              note: 'Di Jepang, meletakkan uang di nampan kasir adalah etika utama.',
            },
            {
              label: ln('さようなら、早くして。', 'Sayōnara, hayaku shite.', 'Selamat tinggal, cepat ya.', 'ja-JP'),
              correct: false,
              npcReply: ln('お待たせいたしました。ありがとうございました。', 'Omatase itashimashita. Arigatō gozaimashita.', 'Maaf menunggu. Terima kasih telah berkunjung.', 'ja-JP'),
              note: 'Hindari nada tergesa; ucapkan “Arigatō gozaimasu”.',
            },
          ],
        },
      ],
    },
  },
  SGP: {
    greetings: {
      lead: 'Sapa petugas di gerbang Singapore Botanic Gardens untuk menanyakan lokasi taman anggrek.',
      npcName: 'Petugas Botanic Gardens',
      turns: [
        {
          npcLine: ln('Good morning! Welcome to the Singapore Botanic Gardens.', '', 'Selamat pagi! Selamat datang di Singapore Botanic Gardens.', 'en-US'),
          hint: 'Sapa balik dan gunakan “Excuse me” sebelum bertanya.',
          choices: [
            {
              label: ln('Good morning! Excuse me, may I ask where the Orchid Garden is?', '', 'Selamat pagi! Permisi, boleh saya tanya di mana Taman Anggrek?', 'en-US'),
              correct: true,
              npcReply: ln('Of course! Just follow the shaded path ahead for five minutes.', '', 'Tentu saja! Ikuti saja jalur rindang di depan selama lima menit.', 'en-US'),
              note: 'Kombinasi “Excuse me” dan “may I ask” terdengar sopan dan natural.',
            },
            {
              label: ln('Orchid Garden where?', '', 'Taman Anggrek di mana?', 'en-US'),
              correct: false,
              npcReply: ln('Please follow the shaded path straight ahead for five minutes.', '', 'Silakan ikuti jalur rindang lurus ke depan selama lima menit.', 'en-US'),
              note: 'Awali dengan sapaan dan gunakan struktur kalimat lengkap.',
            },
          ],
        },
        {
          npcLine: ln('Here is a small map of the garden trails for you.', '', 'Ini peta kecil jalur taman untukmu.', 'en-US'),
          hint: 'Berikan ucapan terima kasih yang hangat.',
          choices: [
            {
              label: ln('Thank you very much for your help!', '', 'Terima kasih banyak atas bantuan Anda!', 'en-US'),
              correct: true,
              npcReply: ln('You are welcome! Enjoy your walk through the gardens.', '', 'Sama-sama! Selamat berjalan-jalan di taman.', 'en-US'),
              note: 'Selalu ucapkan terima kasih saat menerima brosur atau bantuan.',
            },
            {
              label: ln('Okay, give it to me.', '', 'Oke, berikan padaku.', 'en-US'),
              correct: false,
              npcReply: ln('Have a pleasant walk in the gardens.', '', 'Semoga jalan-jalanmu menyenangkan di taman.', 'en-US'),
              note: 'Gunakan “Thank you” agar percakapan berakhir ramah.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan pintu masuk Stasiun MRT Maxwell kepada petugas stasiun.',
      npcName: 'Petugas MRT Singapura',
      turns: [
        {
          npcLine: ln('Hi there! Are you looking for a specific MRT line?', '', 'Halo! Apakah kamu sedang mencari jalur MRT tertentu?', 'en-US'),
          hint: 'Gunakan “Excuse me, where is…” untuk bertanya lokasi pintu masuk.',
          choices: [
            {
              label: ln('Excuse me, where is the entrance to Maxwell MRT station?', '', 'Permisi, di mana pintu masuk menuju Stasiun MRT Maxwell?', 'en-US'),
              correct: true,
              npcReply: ln('Cross at the traffic light right ahead, then take Exit 1 down the escalator.', '', 'Menyeberang di lampu lalu lintas depan, lalu turun lewat eskalator Exit 1.', 'en-US'),
              note: 'Kalimat jelas dan sopan langsung dipahami petugas di Singapura.',
            },
            {
              label: ln('Show me MRT now.', '', 'Tunjukkan MRT sekarang.', 'en-US'),
              correct: false,
              npcReply: ln('Exit 1 is just past the traffic light ahead.', '', 'Exit 1 ada tepat setelah lampu lalu lintas di depan.', 'en-US'),
              note: 'Nada memerintah terdengar kasar; tambahkan “Excuse me”.',
            },
          ],
        },
        {
          npcLine: ln('Please remember to stand on the left side of the escalator.', '', 'Harap diingat untuk berdiri di sisi kiri eskalator.', 'en-US'),
          hint: 'Konfirmasi sopan dan ucapkan terima kasih.',
          choices: [
            {
              label: ln('Got it, thank you so much!', '', 'Baik, terima kasih banyak!', 'en-US'),
              correct: true,
              npcReply: ln('No problem! Have a smooth ride.', '', 'Tidak masalah! Semoga perjalananmu lancar.', 'en-US'),
              note: 'Etika berdiri di sisi kiri eskalator sangat dijaga di MRT Singapura.',
            },
            {
              label: ln('Whatever, I will stand anywhere.', '', 'Terserah, saya berdiri di mana saja.', 'en-US'),
              correct: false,
              npcReply: ln('Keeping the right side clear helps everyone move safely.', '', 'Menjaga sisi kanan kosong membantu semua penumpang bergerak aman.', 'en-US'),
              note: 'Hargai aturan setempat dengan respons sopan.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Pesan nasi ayam di Maxwell Food Centre bersama penjual kios.',
      npcName: 'Penjual Kios Maxwell',
      turns: [
        {
          npcLine: ln('Hello! What would you like to order today?', '', 'Halo! Kamu mau pesan apa hari ini?', 'en-US'),
          hint: 'Tambahkan “Excuse me” dan “please” saat memesan.',
          choices: [
            {
              label: ln('Excuse me, one chicken rice, please.', '', 'Permisi, satu nasi ayam, tolong.', 'en-US'),
              correct: true,
              npcReply: ln('Sure thing! Here is your tray. Enjoy the ginger sauce too.', '', 'Siap! Ini bakimu. Nikmati juga saus jahenya.', 'en-US'),
              note: 'Kata “please” wajib dibiasakan saat memesan di Singapura.',
            },
            {
              label: ln('Give me chicken rice now.', '', 'Beri saya nasi ayam sekarang.', 'en-US'),
              correct: false,
              npcReply: ln('Okay, one plate coming right up.', '', 'Baik, satu porsi segera datang.', 'en-US'),
              note: 'Kalimat terlalu memerintah. Gunakan “please” agar terdengar sopan.',
            },
          ],
        },
        {
          npcLine: ln('Please return your tray to the station once you finish eating.', '', 'Harap kembalikan bakimu ke rak pengembalian setelah selesai makan.', 'en-US'),
          hint: 'Tutup interaksi dengan menyanggupi dan berterima kasih.',
          choices: [
            {
              label: ln('Sure, thank you very much!', '', 'Tentu, terima kasih banyak!', 'en-US'),
              correct: true,
              npcReply: ln('Thank you too! Enjoy your trip in Singapore.', '', 'Terima kasih kembali! Selamat menikmati perjalananmu di Singapura.', 'en-US'),
              note: 'Di hawker centre Singapura, pengunjung wajib mengembalikan baki sendiri.',
            },
            {
              label: ln('No, leave it on the table.', '', 'Tidak, tinggalkan saja di meja.', 'en-US'),
              correct: false,
              npcReply: ln('Returning trays helps keep the hawker centre clean for everyone.', '', 'Mengembalikan baki membantu menjaga hawker centre tetap bersih.', 'en-US'),
              note: 'Selalu kembalikan baki dan tutup dengan ucapan terima kasih.',
            },
          ],
        },
      ],
    },
  },
  KOR: {
    greetings: {
      lead: 'Sapa pemandu istana di dekat gerbang utama Gyeongbokgung, Seoul.',
      npcName: 'Pemandu Istana Gyeongbokgung',
      turns: [
        {
          npcLine: ln('안녕하세요! 곧 수문장 교대식이 시작됩니다.', 'Annyeonghaseyo! Got sumunjang gyodaesig-i sijakdoemnida.', 'Halo! Upacara pergantian penjaga gerbang akan segera dimulai.', 'ko-KR'),
          hint: 'Balas dengan sapaan sopan “Annyeonghaseyo” lalu bertanya lokasi menonton.',
          choices: [
            {
              label: ln('안녕하세요! 어디서 보면 잘 보일까요?', 'Annyeonghaseyo! Eodiseo bomyeon jal bo-ilkkayo?', 'Halo! Di sebelah mana pandangan paling jelas?', 'ko-KR'),
              correct: true,
              npcReply: ln('동쪽에서 보시면 아주 잘 보입니다!', 'Dongjjog-eseo bosimyeon aju jal boimnida!', 'Dari sisi timur akan terlihat sangat jelas!', 'ko-KR'),
              note: 'Sapaan formal berakhiran “-yo” atau “-mnida” wajib dipakai ke orang dewasa.',
            },
            {
              label: ln('안녕! 비켜 봐.', 'Annyeong! Bikyeo bwa.', 'Hai! Minggir dong.', 'ko-KR'),
              correct: false,
              npcReply: ln('안전선 뒤에서 관람해 주세요.', 'Anjeonseon dwi-eseo gwallamhae juseyo.', 'Harap menonton dari belakang garis aman.', 'ko-KR'),
              note: 'Bahasa informal (banmal) tidak sopan kepada staf; gunakan “Annyeonghaseyo”.',
            },
          ],
        },
        {
          npcLine: ln('경복궁에서 즐거운 시간 보내세요!', 'Gyeongbokgung-eseo jeulgeoun sigan bonaeseyo!', 'Selamat menikmati waktu di Istana Gyeongbokgung!', 'ko-KR'),
          hint: 'Tutup dengan ucapan terima kasih sopan “Gamsahamnida”.',
          choices: [
            {
              label: ln('감사합니다! 잘 보겠습니다.', 'Gamsahamnida! Jal bogetseumnida.', 'Terima kasih banyak! Saya akan menikmatinya.', 'ko-KR'),
              correct: true,
              npcReply: ln('천만에요! 사진도 많이 찍으세요.', 'Cheonmaneyo! Sajindo mani jjigeuseyo.', 'Sama-sama! Silakan berfoto yang banyak.', 'ko-KR'),
              note: 'Gunakan “Gamsahamnida” dengan sedikit membungkuk sebagai tanda hormat.',
            },
            {
              label: ln('고마워.', 'Gomawo.', 'Makasih (santai).', 'ko-KR'),
              correct: false,
              npcReply: ln('네, 즐거운 관람 되세요.', 'Ne, jeulgeoun gwallam doeseyo.', 'Ya, selamat berkeliling.', 'ko-KR'),
              note: '“Gomawo” hanya untuk teman sebaya; gunakan “Gamsahamnida”.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan letak Paviliun Gyeonghoeru dan bank terdekat kepada pemandu di Seoul.',
      npcName: 'Staf Informasi Seoul',
      turns: [
        {
          npcLine: ln('어서 오세요! 무엇을 도와드릴까요?', 'Eoseo oseyo! Mueos-eul dowadeurilkkayo?', 'Selamat datang! Ada yang bisa saya bantu?', 'ko-KR'),
          hint: 'Mulai dengan “Sillyehamnida” (permisi) untuk bertanya arah.',
          choices: [
            {
              label: ln('실례합니다, 가까운 은행이 어디에 있나요?', 'Sillyehamnida, gakkaun eunhaeng-i eodie innayo?', 'Permisi, di mana letak bank terdekat?', 'ko-KR'),
              correct: true,
              npcReply: ln('정문 밖으로 나가서 오른쪽으로 가세요.', 'Jeongmun bakk-euro nagaseo oreunjjog-euro gaseyo.', 'Keluar dari gerbang utama lalu belok kanan.', 'ko-KR'),
              note: '“Sillyehamnida” adalah pembuka paling sopan sebelum meminta bantuan.',
            },
            {
              label: ln('은행 어디야?', 'Eunhaeng eodiya?', 'Bank di mana sih?', 'ko-KR'),
              correct: false,
              npcReply: ln('오른쪽으로 나가시면 있습니다.', 'Oreunjjog-euro nagasimyeon itseumnida.', 'Silakan keluar ke arah kanan.', 'ko-KR'),
              note: 'Hindari akhiran informal “-ya” kepada petugas.',
            },
          ],
        },
        {
          npcLine: ln('잠시만 기다려 주세요, 지도를 드릴게요.', 'Jamsiman gidaryeo juseyo, jidoreul deurilgeyo.', 'Tolong tunggu sebentar, saya berikan petanya.', 'ko-KR'),
          hint: 'Terima peta dengan dua tangan dan ucapkan terima kasih.',
          choices: [
            {
              label: ln('네, 감사합니다!', 'Ne, gamsahamnida!', 'Ya, terima kasih banyak!', 'ko-KR'),
              correct: true,
              npcReply: ln('도움이 되셨다니 기쁩니다.', 'Doum-i doesyeotdani gippeumnida.', 'Senang bisa membantu Anda.', 'ko-KR'),
              note: 'Menerima benda dari staf atau senior dengan kedua tangan sangat dihargai di Korea.',
            },
            {
              label: ln('빨리 줘.', 'Ppalli jwo.', 'Cepat berikan.', 'ko-KR'),
              correct: false,
              npcReply: ln('여기 있습니다.', 'Yeogi itseumnida.', 'Ini petanya.', 'ko-KR'),
              note: 'Ucapkan “Ne, gamsahamnida” dengan ramah saat menunggu dibantu.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Tanya harga dan beli kerajinan tangan di Bukchon Hanok Village, Seoul.',
      npcName: 'Pemilik Toko Suvenir Bukchon',
      turns: [
        {
          npcLine: ln('어서 오세요! 천천히 둘러보세요.', 'Eoseo oseyo! Cheoncheonhi dulleoboseyo.', 'Selamat datang! Silakan melihat-lihat dengan santai.', 'ko-KR'),
          hint: 'Gunakan “Igeo eolmayeyo?” untuk bertanya harga dengan sopan.',
          choices: [
            {
              label: ln('실례합니다, 이거 얼마예요?', 'Sillyehamnida, igeo eolmayeyo?', 'Permisi, ini harganya berapa?', 'ko-KR'),
              correct: true,
              npcReply: ln('이 수공예품은 만 원입니다.', 'I sugongyepum-eun man won-imnida.', 'Kerajinan tangan ini harganya sepuluh ribu won.', 'ko-KR'),
              note: 'Frasa “Igeo eolmayeyo?” wajib dihafal untuk belanja di Korea Selatan.',
            },
            {
              label: ln('그거 얼마?', 'Geugeo eolma?', 'Itu berapa?', 'ko-KR'),
              correct: false,
              npcReply: ln('만 원이에요.', 'Man won-ieyo.', 'Sepuluh ribu won.', 'ko-KR'),
              note: 'Tambahkan “-yeyo” dan awali dengan “Sillyehamnida” agar terdengar sopan.',
            },
          ],
        },
        {
          npcLine: ln('더 필요하신 게 있으세요?', 'Deo piryohasin ge isseuseyo?', 'Apakah ada lagi yang Anda perlukan?', 'ko-KR'),
          hint: 'Ucapkan tidak, terima kasih, lalu salam perpisahan.',
          choices: [
            {
              label: ln('아니요, 감사합니다. 안녕히 계세요!', 'Aniyo, gamsahamnida. Annyeonghi gyeseyo!', 'Tidak, terima kasih. Selamat tinggal (tetap di sini)!', 'ko-KR'),
              correct: true,
              npcReply: ln('감사합니다, 안녕히 가세요!', 'Gamsahamnida, annyeonghi gaseyo!', 'Terima kasih, selamat jalan!', 'ko-KR'),
              note: '“Annyeonghi gyeseyo” ditujukan kepada tuan rumah yang tetap tinggal di toko.',
            },
            {
              label: ln('없어, 갈게.', 'Eopseo, galge.', 'Tidak ada, pergi ya.', 'ko-KR'),
              correct: false,
              npcReply: ln('안녕히 가세요.', 'Annyeonghi gaseyo.', 'Selamat jalan.', 'ko-KR'),
              note: 'Gunakan “Gamsahamnida” dan “Annyeonghi gyeseyo” saat meninggalkan toko.',
            },
          ],
        },
      ],
    },
  },
  CHN: {
    greetings: {
      lead: 'Sapa petugas pengunjung di halaman depan Kota Terlarang, Beijing.',
      npcName: 'Petugas Kota Terlarang',
      turns: [
        {
          npcLine: ln('您好！欢迎来到故宫。', 'Nín hǎo! Huānyíng lái dào Gùgōng.', 'Halo (hormat)! Selamat datang di Kota Terlarang.', 'zh-CN'),
          hint: 'Gunakan sapaan hormat “Nín hǎo” untuk membalas petugas.',
          choices: [
            {
              label: ln('您好！我是第一次来。', 'Nín hǎo! Wǒ shì dì yī cì lái.', 'Halo (hormat)! Ini pertama kali saya datang.', 'zh-CN'),
              correct: true,
              npcReply: ln('太好了！有什么可以帮您？', 'Tài hǎo le! Yǒu shénme kěyǐ bāng nín?', 'Senang sekali! Ada yang bisa saya bantu?', 'zh-CN'),
              note: 'Membalas “Nín hǎo” menunjukkan rasa hormat kepada lawan bicara yang lebih formal.',
            },
            {
              label: ln('再见！', 'Zài jiàn!', 'Sampai jumpa!', 'zh-CN'),
              correct: false,
              npcReply: ln('您刚来呀？需要帮助吗？', 'Nín gāng lái ya? Xūyào bāngzhù ma?', 'Anda baru tiba? Perlu bantuan?', 'zh-CN'),
              note: '“Zài jiàn” adalah ucapan pamit, bukan sapaan pembuka.',
            },
          ],
        },
        {
          npcLine: ln('请往这边走，祝您参观愉快！', 'Qǐng wǎng zhèbiān zǒu, zhù nín cānguān yúkuài!', 'Silakan lewat sini, selamat menikmati kunjungan!', 'zh-CN'),
          hint: 'Tutup dengan ucapan terima kasih dan sampai jumpa.',
          choices: [
            {
              label: ln('谢谢，再见！', 'Xiè xie, zài jiàn!', 'Terima kasih, sampai jumpa!', 'zh-CN'),
              correct: true,
              npcReply: ln('不客气！再见！', 'Bú kèqì! Zài jiàn!', 'Sama-sama! Sampai jumpa!', 'zh-CN'),
              note: 'Pasangan “Xiè xie” dan “Zài jiàn” selalu aman untuk menutup obrolan.',
            },
            {
              label: ln('对不起。', 'Duìbuqǐ.', 'Maaf.', 'zh-CN'),
              correct: false,
              npcReply: ln('没关系，您玩得开心！', 'Méi guānxi, nín wán de kāixīn!', 'Tidak apa-apa, selamat bersenang-senang!', 'zh-CN'),
              note: 'Setelah dibantu, ucapkan “Xiè xie”, bukan permintaan maaf.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Minta petunjuk arah ke stasiun kereta bawah tanah dekat Wangfujing, Beijing.',
      npcName: 'Warga Lokal Beijing',
      turns: [
        {
          npcLine: ln('你好！请问您要去哪儿？', 'Nǐ hǎo! Qǐngwèn nín yào qù nǎr?', 'Halo! Permisi, Anda hendak pergi ke mana?', 'zh-CN'),
          hint: 'Awali dengan “Dǎrǎo yíxià” (permisi sebentar) lalu tanyakan letak stasiun.',
          choices: [
            {
              label: ln('打扰一下，地铁站在哪里？', 'Dǎrǎo yíxià, dìtiě zhàn zài nǎlǐ?', 'Permisi sebentar, di mana stasiun metro?', 'zh-CN'),
              correct: true,
              npcReply: ln('往前直走，过马路就在右边。', 'Wǎng qián zhízǒu, guò mǎlù jiù zài yòubiān.', 'Jalan lurus ke depan, setelah menyeberang ada di sebelah kanan.', 'zh-CN'),
              note: '“Dǎrǎo yíxià” membuat pertanyaan arah terdengar lembut dan sopan.',
            },
            {
              label: ln('多少钱？', 'Duōshao qián?', 'Berapa harganya?', 'zh-CN'),
              correct: false,
              npcReply: ln('您是要找地铁站吗？往前走吧。', 'Nín shì yào zhǎo dìtiě zhàn ma? Wǎng qián zǒu ba.', 'Apakah Anda mencari stasiun metro? Jalan lurus ke depan.', 'zh-CN'),
              note: 'Itu pertanyaan harga; gunakan “zài nǎlǐ?” untuk lokasi.',
            },
          ],
        },
        {
          npcLine: ln('大概走五分钟就到了。', 'Dàgài zǒu wǔ fēnzhōng jiù dào le.', 'Kira-kira lima menit jalan kaki sudah sampai.', 'zh-CN'),
          hint: 'Ucapkan terima kasih yang ramah.',
          choices: [
            {
              label: ln('谢谢您的帮助！', 'Xiè xie nín de bāngzhù!', 'Terima kasih atas bantuan Anda!', 'zh-CN'),
              correct: true,
              npcReply: ln('不客气！一路顺风！', 'Bú kèqì! Yílù shùnfēng!', 'Sama-sama! Semoga perjalanan Anda lancar!', 'zh-CN'),
              note: 'Kalimat penuh hormat memakai “nín” selalu dihargai warga lokal.',
            },
            {
              label: ln('走开！', 'Zǒu kāi!', 'Pergi sana!', 'zh-CN'),
              correct: false,
              npcReply: ln('慢走。', 'Màn zǒu.', 'Hati-hati di jalan.', 'zh-CN'),
              note: 'Hindari ungkapan kasar; ucapkan “Xiè xie”.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Tanyakan harga dan beli jajanan hangat di pasar malam Wangfujing, Beijing.',
      npcName: 'Penjual Makanan Wangfujing',
      turns: [
        {
          npcLine: ln('欢迎！想吃点什么？', 'Huānyíng! Xiǎng chī diǎn shénme?', 'Selamat datang! Mau makan apa?', 'zh-CN'),
          hint: 'Sapa ramah dulu lalu tanyakan harga porsinya.',
          choices: [
            {
              label: ln('你好！请问这个多少钱？', 'Nǐ hǎo! Qǐngwèn zhège duōshao qián?', 'Halo! Permisi, yang ini berapa harganya?', 'zh-CN'),
              correct: true,
              npcReply: ln('一份十元，很好吃！', 'Yí fèn shí yuán, hěn hǎochī!', 'Satu porsi sepuluh yuan, enak sekali!', 'zh-CN'),
              note: '“Qǐngwèn” (numpang tanya) membuat pertanyaan harga terdengar sangat sopan.',
            },
            {
              label: ln('不要！', 'Bú yào!', 'Tidak mau!', 'zh-CN'),
              correct: false,
              npcReply: ln('没关系，可以再看看。', 'Méi guānxi, kěyǐ zài kànkan.', 'Tidak apa-apa, silakan lihat-lihat dulu.', 'zh-CN'),
              note: 'Sapa dengan “Nǐ hǎo” lalu tanyakan harga dengan “duōshao qián?”.',
            },
          ],
        },
        {
          npcLine: ln('给您，趁热吃！', 'Gěi nín, chèn rè chī!', 'Ini untuk Anda, nikmati selagi hangat!', 'zh-CN'),
          hint: 'Ucapkan terima kasih dan sampai jumpa.',
          choices: [
            {
              label: ln('谢谢，再见！', 'Xiè xie, zài jiàn!', 'Terima kasih, sampai jumpa!', 'zh-CN'),
              correct: true,
              npcReply: ln('慢走，欢迎下次再来！', 'Màn zǒu, huānyíng xià cì zài lái!', 'Hati-hati di jalan, silakan datang lagi!', 'zh-CN'),
              note: 'Penutupan sederhana namun hangat di pasar tradisional Beijing.',
            },
            {
              label: ln('对不起，再见。', 'Duìbuqǐ, zài jiàn.', 'Maaf, sampai jumpa.', 'zh-CN'),
              correct: false,
              npcReply: ln('谢谢惠顾！', 'Xiè xie huìgù!', 'Terima kasih telah membeli!', 'zh-CN'),
              note: 'Gunakan “Xiè xie” setelah menerima pesanan.',
            },
          ],
        },
      ],
    },
  },
  THA: {
    greetings: {
      lead: 'Sapa pemandu senior di tepi sungai dekat Wat Arun, Bangkok.',
      npcName: 'Pemandu Wat Arun',
      turns: [
        {
          npcLine: ln('สวัสดีครับ ยินดีต้อนรับสู่วัดอรุณครับ', 'Sawasdee khrap, yin-dee ton-rap soo Wat Arun khrap.', 'Halo, selamat datang di Wat Arun.', 'th-TH'),
          hint: 'Balas dengan salam Wai dan tanya kabar “sabai di mai”.',
          choices: [
            {
              label: ln('สวัสดีครับ คุณสบายดีไหมครับ', 'Sawasdee khrap, khun sabai di mai khrap?', 'Halo, apa kabar Anda?', 'th-TH'),
              correct: true,
              npcReply: ln('สบายดีครับ ขอบคุณมากครับ', 'Sabai di khrap, khop khun mak khrap.', 'Kabar baik, terima kasih banyak.', 'th-TH'),
              note: 'Tambahkan partikel “khrap” (pria) atau “kha” (wanita) agar sangat sopan.',
            },
            {
              label: ln('ช่วยด้วย!', 'Chuai duai!', 'Tolong!', 'th-TH'),
              correct: false,
              npcReply: ln('มีอะไรให้ช่วยไหมครับ', 'Mee arai hai chuai mai khrap?', 'Ada masalah yang perlu dibantu?', 'th-TH'),
              note: '“Chuai duai!” dipakai saat darurat, bukan untuk menyapa.',
            },
          ],
        },
        {
          npcLine: ln('ขอให้เที่ยววัดอรุณอย่างมีความสุขนะครับ', 'Kho hai thiao Wat Arun yang mee khwam suk na khrap.', 'Selamat menikmati kunjungan di Wat Arun ya.', 'th-TH'),
          hint: 'Tutup dengan ucapan terima kasih sopan.',
          choices: [
            {
              label: ln('ขอบคุณมากครับ', 'Khop khun mak khrap.', 'Terima kasih banyak.', 'th-TH'),
              correct: true,
              npcReply: ln('ด้วยความยินดีครับ', 'Duai khwam yin-dee khrap.', 'Dengan senang hati.', 'th-TH'),
              note: 'Sertakan salam Wai setinggi dada saat berterima kasih.',
            },
            {
              label: ln('ขอโทษครับ', 'Kho thot khrap.', 'Maaf.', 'th-TH'),
              correct: false,
              npcReply: ln('ไม่เป็นไรครับ', 'Mai pen rai khrap.', 'Tidak apa-apa.', 'th-TH'),
              note: 'Gunakan “Khop khun” untuk berterima kasih, bukan permintaan maaf.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan lokasi kamar kecil dan dermaga perahu di Bangkok.',
      npcName: 'Petugas Dermaga Chao Phraya',
      turns: [
        {
          npcLine: ln('สวัสดีครับ ต้องการไปที่ไหนครับ', 'Sawasdee khrap, tong-kan pai thee nai khrap?', 'Halo, Anda ingin pergi ke mana?', 'th-TH'),
          hint: 'Awali dengan “Kho thot khrap” (permisi/maaf) sebelum bertanya lokasi.',
          choices: [
            {
              label: ln('ขอโทษครับ ห้องน้ำอยู่ที่ไหนครับ', 'Kho thot khrap, hong-nam yoo thee nai khrap?', 'Permisi, di mana kamar kecilnya?', 'th-TH'),
              correct: true,
              npcReply: ln('เดินตรงไปทางซ้ายครับ อยู่ใกล้ประตูทางออก', 'Doen trong pai thang sai khrap, yoo klai pratu thang ok.', 'Jalan lurus ke kiri, dekat pintu keluar.', 'th-TH'),
              note: '“Kho thot” berfungsi sebagai “maaf” sekaligus “permisi” di Thailand.',
            },
            {
              label: ln('อันนี้ราคาเท่าไหร่ครับ', 'An nee ra-kha thao-rai khrap?', 'Ini harganya berapa?', 'th-TH'),
              correct: false,
              npcReply: ln('ถ้าหาห้องน้ำ เดินไปทางซ้ายครับ', 'Tha ha hong-nam, doen pai thang sai khrap.', 'Kalau mencari kamar kecil, jalan ke kiri.', 'th-TH'),
              note: 'Itu pertanyaan harga; gunakan “yoo thee nai?” untuk lokasi.',
            },
          ],
        },
        {
          npcLine: ln('เรือลำต่อไปจะมาในอีกห้านาทีครับ', 'Ruea lam tor-pai ja ma nai eek ha na-thee khrap.', 'Perahu berikutnya tiba dalam lima menit lagi.', 'th-TH'),
          hint: 'Ucapkan terima kasih dengan ramah.',
          choices: [
            {
              label: ln('ขอบคุณครับ', 'Khop khun khrap.', 'Terima kasih.', 'th-TH'),
              correct: true,
              npcReply: ln('ยินดีครับ เดินทางปลอดภัยนะครับ', 'Yin-dee khrap, doen-thang plod-phai na khrap.', 'Sama-sama, hati-hati di perjalanan ya.', 'th-TH'),
              note: 'Nada lembut dan senyum hangat adalah kunci etika di Thailand.',
            },
            {
              label: ln('ไม่เอา', 'Mai ao.', 'Tidak mau.', 'th-TH'),
              correct: false,
              npcReply: ln('ครับผม', 'Khrap phom.', 'Baiklah.', 'th-TH'),
              note: '“Mai ao” tanpa partikel terdengar kaku; ucapkan “Khop khun khrap”.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Pesan es teh Thai di kedai lokal dekat dermaga Bangkok.',
      npcName: 'Penjual Teh Thai',
      turns: [
        {
          npcLine: ln('สวัสดีครับ รับอะไรดีครับ', 'Sawasdee khrap, rap arai dee khrap?', 'Halo, mau pesan apa?', 'th-TH'),
          hint: 'Tanyakan harga dengan “ra-kha thao-rai”.',
          choices: [
            {
              label: ln('สวัสดีครับ ชาเย็นแก้วนี้ราคาเท่าไหร่ครับ', 'Sawasdee khrap, cha-yen kaeo nee ra-kha thao-rai khrap?', 'Halo, segelas teh Thai ini harganya berapa?', 'th-TH'),
              correct: true,
              npcReply: ln('แก้วละสี่สิบบาทครับ หวานกำลังดีครับ', 'Kaeo la see-sip baht khrap, wan kam-lang dee khrap.', 'Segelas empat puluh baht, manisnya pas.', 'th-TH'),
              note: 'Polite ending “khrap/kha” menjaga nada belanja tetap akrab dan santun.',
            },
            {
              label: ln('ห้องน้ำอยู่ที่ไหน', 'Hong-nam yoo thee nai?', 'Kamar kecil di mana?', 'th-TH'),
              correct: false,
              npcReply: ln('วันนี้จะรับชาเย็นไหมครับ', 'Wan-nee ja rap cha-yen mai khrap?', 'Hari ini mau pesan teh Thai?', 'th-TH'),
              note: 'Gunakan pertanyaan harga “ra-kha thao-rai” saat memesan minuman.',
            },
          ],
        },
        {
          npcLine: ln('ได้แล้วครับ ชาเย็นหนึ่งแก้ว ขอบคุณครับ', 'Dai laeo khrap, cha-yen nueng kaeo, khop khun khrap.', 'Sudah jadi, satu gelas teh Thai. Terima kasih.', 'th-TH'),
          hint: 'Balas ucapan terima kasih dengan ramah.',
          choices: [
            {
              label: ln('ขอบคุณมากครับ อร่อยแน่เลย', 'Khop khun mak khrap, aroi nae loei.', 'Terima kasih banyak, pasti enak sekali.', 'th-TH'),
              correct: true,
              npcReply: ln('ยินดีครับ ไว้แวะมาอีกนะครับ', 'Yin-dee khrap, wai wae ma eek na khrap.', 'Dengan senang hati, mampir lagi lain kali ya.', 'th-TH'),
              note: 'Pujian ringan selalu mencairkan suasana di kedai Thailand.',
            },
            {
              label: ln('ช่วยด้วยครับ', 'Chuai duai khrap.', 'Tolong saya.', 'th-TH'),
              correct: false,
              npcReply: ln('มีปัญหาอะไรไหมครับ', 'Mee pan-ha arai mai khrap?', 'Apakah ada kendala?', 'th-TH'),
              note: 'Gunakan “Khop khun mak khrap” saat menerima pesanan.',
            },
          ],
        },
      ],
    },
  },
};
