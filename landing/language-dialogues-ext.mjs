const ln = (script, reading, meaning, lang) => ({ script, reading, meaning, lang });

export const EXT_LANGUAGE_DIALOGUES = {
  VNM: {
    greetings: {
      lead: 'Sapa ramah pemilik kedai kopi tua di tepi kawasan kota lama Hanoi.',
      npcName: 'Pemilik Kedai Hanoi',
      turns: [
        {
          npcLine: ln('Xin chào! Mời bạn vào chơi.', '', 'Halo! Silakan masuk dan mampir.', 'vi-VN'),
          hint: 'Balas dengan “Xin chào” dan tanyakan kabar dengan ramah.',
          choices: [
            {
              label: ln('Xin chào! Bạn có khỏe không?', '', 'Halo! Apa kabar Anda?', 'vi-VN'),
              correct: true,
              npcReply: ln('Cảm ơn bạn, tôi rất khỏe!', '', 'Terima kasih, kabar saya sangat baik!', 'vi-VN'),
              note: 'Menyapa lebih dulu membuka obrolan yang hangat di Vietnam.',
            },
            {
              label: ln('Tạm biệt!', '', 'Selamat tinggal!', 'vi-VN'),
              correct: false,
              npcReply: ln('Ủa, bạn mới tới mà?', '', 'Lho, kamu kan baru tiba?', 'vi-VN'),
              note: '“Tạm biệt” dipakai saat berpamitan, bukan membuka sapaan.',
            },
          ],
        },
        {
          npcLine: ln('Chúc bạn có một chuyến đi vui vẻ tại Hà Nội!', '', 'Semoga perjalananmu menyenangkan di Hanoi!', 'vi-VN'),
          hint: 'Ucapkan terima kasih “Cảm ơn”.',
          choices: [
            {
              label: ln('Cảm ơn bạn rất nhiều!', '', 'Terima kasih banyak!', 'vi-VN'),
              correct: true,
              npcReply: ln('Không có gì! Hẹn gặp lại nhé!', '', 'Sama-sama! Sampai jumpa lagi ya!', 'vi-VN'),
              note: 'Tambahkan “rất nhiều” untuk menyampaikan terima kasih yang tulus.',
            },
            {
              label: ln('Không thích!', '', 'Tidak suka!', 'vi-VN'),
              correct: false,
              npcReply: ln('Rất tiếc nếu có gì chưa vừa ý.', '', 'Maaf bila ada yang kurang berkenan.', 'vi-VN'),
              note: 'Gunakan “Cảm ơn” untuk membalas doa baik dari warga lokal.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah ke Danau Hoàn Kiếm di pusat kota Hanoi.',
      npcName: 'Warga Lokal Hanoi',
      turns: [
        {
          npcLine: ln('Chào bạn! Bạn đang tìm đường đi đâu vậy?', '', 'Halo! Kamu sedang mencari jalan ke mana?', 'vi-VN'),
          hint: 'Awali dengan “Xin lỗi” (permisi/maaf) sebelum bertanya arah.',
          choices: [
            {
              label: ln('Xin lỗi, hồ Hoàn Kiếm ở đâu ạ?', '', 'Permisi, di mana letak Danau Hoàn Kiếm?', 'vi-VN'),
              correct: true,
              npcReply: ln('Bạn đi thẳng hai trăm mét rồi rẽ trái nhé.', '', 'Jalan lurus dua ratus meter lalu belok kiri ya.', 'vi-VN'),
              note: 'Akhiran “ạ” membuat pertanyaan terdengar sangat sopan kepada warga lokal.',
            },
            {
              label: ln('Cái này bao nhiêu tiền?', '', 'Ini berapa harganya?', 'vi-VN'),
              correct: false,
              npcReply: ln('Hồ Hoàn Kiếm ở phía trước, rẽ trái nhé.', '', 'Danau Hoàn Kiếm ada di depan, belok kiri ya.', 'vi-VN'),
              note: 'Itu pertanyaan harga; gunakan “ở đâu ạ?” untuk bertanya lokasi.',
            },
          ],
        },
        {
          npcLine: ln('Qua ngã tư là bạn sẽ thấy bờ hồ ngay.', '', 'Begitu melewati perempatan, tepi danau langsung terlihat.', 'vi-VN'),
          hint: 'Ucapkan terima kasih dan salam pamit singkat.',
          choices: [
            {
              label: ln('Cảm ơn nhiều ạ! Tạm biệt!', '', 'Terima kasih banyak! Sampai jumpa!', 'vi-VN'),
              correct: true,
              npcReply: ln('Không có gì! Chúc bạn đi dạo vui vẻ.', '', 'Sama-sama! Selamat berjalan-jalan.', 'vi-VN'),
              note: 'Sopannya tetap terjaga dengan “Cảm ơn nhiều ạ”.',
            },
            {
              label: ln('Xin lỗi, đi đi!', '', 'Maaf, pergi saja!', 'vi-VN'),
              correct: false,
              npcReply: ln('Chúc bạn tìm đường thuận lợi.', '', 'Semoga lancar menemukan jalan.', 'vi-VN'),
              note: 'Tutup interaksi dengan “Cảm ơn”.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Tanyakan harga dan pesan kopi hangat di kedai tepi jalan Hanoi.',
      npcName: 'Barista Kopi Hanoi',
      turns: [
        {
          npcLine: ln('Xin chào! Hôm nay bạn muốn uống gì?', '', 'Halo! Hari ini kamu mau minum apa?', 'vi-VN'),
          hint: 'Gunakan “làm ơn” atau tanyakan harga dengan sopan.',
          choices: [
            {
              label: ln('Cho tôi một ly cà phê trứng, bao nhiêu tiền ạ?', '', 'Tolong satu gelas kopi telur, berapa harganya?', 'vi-VN'),
              correct: true,
              npcReply: ln('Một ly bốn mươi nghìn đồng ạ.', '', 'Satu gelas empat puluh ribu dong.', 'vi-VN'),
              note: 'Struktur “Cho tôi một…” adalah cara umum memesan di Vietnam.',
            },
            {
              label: ln('Nhà vệ sinh ở đâu?', '', 'Toilet di mana?', 'vi-VN'),
              correct: false,
              npcReply: ln('Bạn muốn gọi cà phê hay trà ạ?', '', 'Anda ingin memesan kopi atau teh?', 'vi-VN'),
              note: 'Saat memesan minuman, gunakan “Cho tôi một…” atau tanya harga.',
            },
          ],
        },
        {
          npcLine: ln('Cà phê của bạn đây. Chúc bạn ngon miệng!', '', 'Ini kopimu. Selamat menikmati!', 'vi-VN'),
          hint: 'Ucapkan terima kasih yang hangat.',
          choices: [
            {
              label: ln('Cảm ơn bạn nhiều! Thơm quá!', '', 'Terima kasih banyak! Harum sekali!', 'vi-VN'),
              correct: true,
              npcReply: ln('Cảm ơn bạn đã ủng hộ quán nhé!', '', 'Terima kasih sudah mampir ke kedai kami ya!', 'vi-VN'),
              note: 'Pujian singkat membuat penjual kopi lokal sangat senang.',
            },
            {
              label: ln('Nhanh lên!', '', 'Cepat dong!', 'vi-VN'),
              correct: false,
              npcReply: ln('Xin lỗi bạn phải chờ.', '', 'Maaf membuatmu menunggu.', 'vi-VN'),
              note: 'Tutup transaksi dengan “Cảm ơn”.',
            },
          ],
        },
      ],
    },
  },
  MYS: {
    greetings: {
      lead: 'Sapa ramah penjaga gerai warisan di pusat kota George Town, Malaysia.',
      npcName: 'Pemandu George Town',
      turns: [
        {
          npcLine: ln('Selamat pagi! Apa khabar hari ini?', '', 'Selamat pagi! Apa kabar hari ini?', 'ms-MY'),
          hint: 'Jawab dengan “Khabar baik, terima kasih”.',
          choices: [
            {
              label: ln('Selamat pagi! Khabar baik, terima kasih.', '', 'Selamat pagi! Kabar baik, terima kasih.', 'ms-MY'),
              correct: true,
              npcReply: ln('Alhamdulillah! Selamat datang ke George Town.', '', 'Syukurlah! Selamat datang di George Town.', 'ms-MY'),
              note: 'Pasangan “Apa khabar?” dan “Khabar baik” adalah sapaan klasik Melayu.',
            },
            {
              label: ln('Selamat jalan!', '', 'Selamat jalan!', 'ms-MY'),
              correct: false,
              npcReply: ln('Eh, baru sampai ke? Jemputlah singgah dahulu.', '', 'Lho, baru tiba? Silakan mampir dulu.', 'ms-MY'),
              note: '“Selamat jalan” adalah ucapan melepas kepergian.',
            },
          ],
        },
        {
          npcLine: ln('Semoga perjalanan awak menyeronokkan di sini!', '', 'Semoga perjalananmu menyenangkan di sini!', 'ms-MY'),
          hint: 'Balas dengan ucapan terima kasih yang sopan.',
          choices: [
            {
              label: ln('Terima kasih banyak-banyak!', '', 'Terima kasih banyak!', 'ms-MY'),
              correct: true,
              npcReply: ln('Sama-sama! Jumpa lagi ya.', '', 'Sama-sama! Sampai jumpa lagi ya.', 'ms-MY'),
              note: 'Ungkapan hangat dan natural dalam Bahasa Melayu.',
            },
            {
              label: ln('Tak mahu dengar.', '', 'Tidak mau dengar.', 'ms-MY'),
              correct: false,
              npcReply: ln('Baiklah, hati-hati ya.', '', 'Baiklah, hati-hati ya.', 'ms-MY'),
              note: 'Hargai sambutan ramah dengan “Terima kasih”.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju stasiun kereta KL Sentral kepada petugas.',
      npcName: 'Petugas KL Sentral',
      turns: [
        {
          npcLine: ln('Salam, boleh saya bantu arah mana yang awak cari?', '', 'Salam, boleh saya bantu arah yang kamu cari?', 'ms-MY'),
          hint: 'Awali dengan “Maaf tumpang tanya” sebelum menyebut tujuan.',
          choices: [
            {
              label: ln('Maaf tumpang tanya, di mana pintu masuk KL Sentral?', '', 'Maaf numpang tanya, di mana pintu masuk KL Sentral?', 'ms-MY'),
              correct: true,
              npcReply: ln('Awak jalan lurus sahaja, lepas tu belok kanan.', '', 'Kamu jalan lurus saja, sesudah itu belok kanan.', 'ms-MY'),
              note: '“Maaf tumpang tanya” terdengar sangat halus dan sopan di Malaysia.',
            },
            {
              label: ln('Berapa ringgit ini?', '', 'Berapa ringgit ini?', 'ms-MY'),
              correct: false,
              npcReply: ln('Oh, jika nak ke KL Sentral, ikut laluan sebelah kanan.', '', 'Oh, jika ingin ke KL Sentral, ikuti jalur kanan.', 'ms-MY'),
              note: 'Itu pertanyaan harga; pakai “di mana…” untuk bertanya arah.',
            },
          ],
        },
        {
          npcLine: ln('Naik eskalator di sana untuk ke platform tren.', '', 'Naik eskalator di sana untuk menuju peron kereta.', 'ms-MY'),
          hint: 'Konfirmasi paham dan ucapkan terima kasih.',
          choices: [
            {
              label: ln('Baik, jelas sangat. Terima kasih!', '', 'Baik, sangat jelas. Terima kasih!', 'ms-MY'),
              correct: true,
              npcReply: ln('Sama-sama! Selamat bergerak ke destinasi.', '', 'Sama-sama! Selamat jalan menuju tujuan.', 'ms-MY'),
              note: 'Kombinasi ramah khas percakapan sopan di Malaysia.',
            },
            {
              label: ln('Cepatlah tunjuk lagi.', '', 'Cepat tunjukkan lagi.', 'ms-MY'),
              correct: false,
              npcReply: ln('Sila ikut papan tanda berwarna biru itu.', '', 'Silakan ikuti papan petunjuk berwarna biru itu.', 'ms-MY'),
              note: 'Sampaikan apresiasi dengan tenang dan sopan.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Pesan teh tarik hangat di kedai mamak Kuala Lumpur.',
      npcName: 'Pemilik Kedai Teh Tarik',
      turns: [
        {
          npcLine: ln('Boleh ambil pesanan? Mahu minum apa hari ini?', '', 'Boleh saya catat pesanan? Mau minum apa hari ini?', 'ms-MY'),
          hint: 'Sebut pesanan dengan sopan memakai “boleh saya” atau “tolong”.',
          choices: [
            {
              label: ln('Tolong bagi satu teh tarik kurang manis, berapa harganya?', '', 'Tolong satu teh tarik sedikit gula, berapa harganya?', 'ms-MY'),
              correct: true,
              npcReply: ln('Boleh! Satu cawan tiga ringgit sahaja.', '', 'Boleh! Satu gelas hanya tiga ringgit.', 'ms-MY'),
              note: '“Kurang manis” sangat populer saat memesan minuman di Malaysia.',
            },
            {
              label: ln('Nak pergi balai polis.', '', 'Mau pergi ke kantor polisi.', 'ms-MY'),
              correct: false,
              npcReply: ln('Oh, ini kedai minuman. Mahu pesan teh tarik?', '', 'Oh, ini kedai minuman. Mau pesan teh tarik?', 'ms-MY'),
              note: 'Gunakan frasa memesan minuman saat di kedai.',
            },
          ],
        },
        {
          npcLine: ln('Ini teh tarik panas awak, sila nikmati!', '', 'Ini teh tarik panasmu, silakan nikmati!', 'ms-MY'),
          hint: 'Ucapkan terima kasih yang hangat.',
          choices: [
            {
              label: ln('Terima kasih, nampak sedap betul!', '', 'Terima kasih, terlihat enak sekali!', 'ms-MY'),
              correct: true,
              npcReply: ln('Sama-sama! Jemput makan sekali nanti ya.', '', 'Sama-sama! Silakan sekalian makan nanti ya.', 'ms-MY'),
              note: 'Etika ramah khas kedai Malaysia.',
            },
            {
              label: ln('Lama betul buat.', '', 'Lama sekali buatnya.', 'ms-MY'),
              correct: false,
              npcReply: ln('Maaf ya, tadi agak ramai pelanggan.', '', 'Maaf ya, tadi pelanggan agak ramai.', 'ms-MY'),
              note: 'Sampaikan terima kasih dengan ramah saat menerima pesanan.',
            },
          ],
        },
      ],
    },
  },
  SAU: {
    greetings: {
      lead: 'Buka percakapan hangat bersama tuan rumah di kawasan bersejarah Al-Balad, Jeddah.',
      npcName: 'Tuan Tariq · Al-Balad',
      turns: [
        {
          npcLine: ln('السلام عليكم! أهلاً وسهلاً بك في جدة التاريخية.', 'As-salāmu ʿalaykum! Ahlan wa sahlan bika fī Jiddah at-tārīkhiyyah.', 'Semoga damai menyertaimu! Selamat datang di Jeddah Bersejarah.', 'ar-SA'),
          hint: 'Balas salam lengkap “Wa ʿalaykumu s-salām” terlebih dahulu.',
          choices: [
            {
              label: ln('وعليكم السلام! كيف حالك؟', 'Wa ʿalaykumu s-salām! Kayfa ḥāluk?', 'Semoga damai menyertaimu juga! Apa kabar Anda?', 'ar-SA'),
              correct: true,
              npcReply: ln('الحمد لله بخير! شرفنا حضورك.', 'Al-ḥamdu lillāh bi-khayr! Sharrafnā ḥuḍūruk.', 'Syukur baik! Kehadiranmu sebuah kehormatan.', 'ar-SA'),
              note: 'Membalas salam secara lengkap membuka pintu keramahan di Arab Saudi.',
            },
            {
              label: ln('مع السلامة!', 'Maʿa s-salāmah!', 'Selamat jalan!', 'ar-SA'),
              correct: false,
              npcReply: ln('أهلاً بك أولاً، تفضل بالجلوس!', 'Ahlan bika awwalan, tafaḍḍal bil-julūs!', 'Selamat datang dulu, silakan duduk!', 'ar-SA'),
              note: '“Maʿa s-salāmah” dipakai saat berpamitan, bukan membalas salam datang.',
            },
          ],
        },
        {
          npcLine: ln('البيوت هنا مبنية من الحجر المرجاني والخشب المنقوش.', 'Al-buyūt hunā mabniyyah min al-ḥajar al-marjānī wal-khashab al-manqūsh.', 'Rumah-rumah di sini dibangun dari batu karang dan kayu berukir.', 'ar-SA'),
          hint: 'Tutup penjelasan dengan ucapan terima kasih “Shukran jazīlan”.',
          choices: [
            {
              label: ln('شكراً جزيلاً على الشرح الجميل!', 'Shukran jazīlan ʿalā ash-sharḥ al-jamīl!', 'Terima kasih banyak atas penjelasan yang indah!', 'ar-SA'),
              correct: true,
              npcReply: ln('عفواً! أتمنى لك زيارة ممتعة.', 'ʿAfwan! Atamannā laka ziyārah mumtiʿah.', 'Sama-sama! Semoga kunjunganmu menyenangkan.', 'ar-SA'),
              note: '“Shukran jazīlan” adalah ungkapan terima kasih sopan dan hangat.',
            },
            {
              label: ln('لا أريد.', 'Lā urīd.', 'Saya tidak mau.', 'ar-SA'),
              correct: false,
              npcReply: ln('لا بأس، تفضل بالمشاهدة كما تحب.', 'Lā baʾs, tafaḍḍal bil-mushāhadah kamā tuḥibb.', 'Tidak masalah, silakan melihat sesuka hatimu.', 'ar-SA'),
              note: 'Hargai waktu tuan rumah dengan “Shukran”.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju Rumah Nassif di lorong Al-Balad, Jeddah.',
      npcName: 'Pemandu Kota Tua Jeddah',
      turns: [
        {
          npcLine: ln('مرحباً! هل تبحث عن مكان معين في البلد؟', 'Marḥaban! Hal tabḥath ʿan makān muʿayyan fī al-Balad?', 'Halo! Apakah kamu sedang mencari tempat tertentu di Al-Balad?', 'ar-SA'),
          hint: 'Awali pertanyaan dengan “Law samaḥt” (permisi) lalu tanyakan lokasi.',
          choices: [
            {
              label: ln('لو سمحت، أين بيت نصيف؟', 'Law samaḥt, ayna Bayt Naṣīf?', 'Permisi, di mana Rumah Nassif?', 'ar-SA'),
              correct: true,
              npcReply: ln('سر مباشرة للأمام ثم انعطف يساراً.', 'Sir mubāsharatan lil-amām thumma inʿaṭif yasāran.', 'Jalan lurus ke depan lalu belok kiri.', 'ar-SA'),
              note: '“Law samaḥt” adalah cara sopan meminta perhatian sebelum bertanya.',
            },
            {
              label: ln('بكم هذا؟', 'Bikam hādhā?', 'Berapa harga ini?', 'ar-SA'),
              correct: false,
              npcReply: ln('بيت نصيف في آخر هذا الشارع على اليسار.', 'Bayt Naṣīf fī ākhir hādhā ash-shāriʿ ʿalā al-yasār.', 'Rumah Nassif ada di ujung jalan ini sebelah kiri.', 'ar-SA'),
              note: '“Bikam hādhā?” dipakai bertanya harga; gunakan “ayna…?” untuk arah.',
            },
          ],
        },
        {
          npcLine: ln('المبنى قريب جداً، خمس دقائق مشياً.', 'Al-mabnā qarīb jiddan, khams daqāʾiq mashyan.', 'Bangunannya sangat dekat, lima menit jalan kaki.', 'ar-SA'),
          hint: 'Ucapkan terima kasih dan salam perpisahan.',
          choices: [
            {
              label: ln('شكراً، مع السلامة!', 'Shukran, maʿa s-salāmah!', 'Terima kasih, selamat jalan!', 'ar-SA'),
              correct: true,
              npcReply: ln('عفواً، في أمان الله!', 'ʿAfwan, fī amān Allāh!', 'Sama-sama, semoga selalu dalam lindungan!', 'ar-SA'),
              note: 'Penutupan percakapan yang autentik dan santun di Jazirah Arab.',
            },
            {
              label: ln('أين السوق؟', 'Ayna as-sūq?', 'Di mana pasarnya?', 'ar-SA'),
              correct: false,
              npcReply: ln('بالتوفيق في جولتك.', 'Bit-tawfīq fī jawlatik.', 'Semoga lancar turmu.', 'ar-SA'),
              note: 'Biasakan menutup dengan ucapan terima kasih setelah dibantu.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Tanyakan harga kurma dan nikmati jamuan kopi qahwa di pasar rempah Jeddah.',
      npcName: 'Pedagang Kurma & Qahwa',
      turns: [
        {
          npcLine: ln('أهلاً! تفضل فنجان قهوة عربية مع التمر.', 'Ahlan! Tafaḍḍal finjān qahwah ʿarabiyyah maʿa at-tamr.', 'Selamat datang! Silakan secangkir kopi Arab dengan kurma.', 'ar-SA'),
          hint: 'Sambut ramah dengan “Shukran” lalu tanyakan harga dengan “Bikam hādhā?”.',
          choices: [
            {
              label: ln('شكراً! لو سمحت، بكم هذا التمر؟', 'Shukran! Law samaḥt, bikam hādhā at-tamr?', 'Terima kasih! Permisi, berapa harga kurma ini?', 'ar-SA'),
              correct: true,
              npcReply: ln('هذا التمر الفاخر بثلاثين ريالاً.', 'Hādhā at-tamr al-fākhir bi-thalāthīn riyālan.', 'Kurma pilihan ini harganya tiga puluh riyal.', 'ar-SA'),
              note: 'Menerima jamuan qahwa dengan tangan kanan sangat dihormati.',
            },
            {
              label: ln('لا، أبعد الكوب.', 'Lā, abʿid al-kūb.', 'Tidak, jauhkan cangkirnya.', 'ar-SA'),
              correct: false,
              npcReply: ln('كما تحب، تفضل بالاطلاع على التمور.', 'Kamā tuḥibb, tafaḍḍal bil-iṭṭilāʿ ʿalā at-tumūr.', 'Sesuka hatimu, silakan lihat kurmanya.', 'ar-SA'),
              note: 'Bila sudah cukup qahwa, cukup goyangkan cangkir kecil perlahan.',
            },
          ],
        },
        {
          npcLine: ln('هل تريد المزيد من القهوة؟', 'Hal turīd al-mazīd min al-qahwah?', 'Apakah kamu mau tambah kopi lagi?', 'ar-SA'),
          hint: 'Tolak tambah dengan halus dan ucapkan terima kasih.',
          choices: [
            {
              label: ln('لا، شكراً جزيلاً. القهوة رائعة!', 'Lā, shukran jazīlan. Al-qahwah rāʾiʿah!', 'Tidak, terima kasih banyak. Kopinya luar biasa!', 'ar-SA'),
              correct: true,
              npcReply: ln('صحتين وعافية! مع السلامة.', 'Ṣaḥtayn wa ʿāfiyah! Maʿa s-salāmah.', 'Selamat menikmati! Sampai jumpa.', 'ar-SA'),
              note: 'Sambil menggoyangkan cangkir finjan perlahan, pujian ini sangat dihargai.',
            },
            {
              label: ln('انتهى.', 'Intahā.', 'Selesai.', 'ar-SA'),
              correct: false,
              npcReply: ln('أهلاً بك دائماً.', 'Ahlan bika dāʾiman.', 'Selalu selamat datang kembali.', 'ar-SA'),
              note: 'Tambahkan “Shukran jazīlan” agar tidak terdengar dingin.',
            },
          ],
        },
      ],
    },
  },
  IND: {
    greetings: {
      lead: 'Sapa pemandu di halaman gerbang Taj Mahal, Agra.',
      npcName: 'Pemandu Agra',
      turns: [
        {
          npcLine: ln('नमस्ते! ताजमहल में आपका स्वागत है।', 'Namaste! Tājmahal mẽ āpkā svāgat hai.', 'Salam hormat! Selamat datang di Taj Mahal.', 'hi-IN'),
          hint: 'Balas dengan “Namaste” sambil mengatupkan telapak tangan.',
          choices: [
            {
              label: ln('नमस्ते! आप कैसे हैं?', 'Namaste! Āp kaise haĩ?', 'Salam hormat! Apa kabar Anda?', 'hi-IN'),
              correct: true,
              npcReply: ln('मैं ठीक हूँ, धन्यवाद! आइए शुरू करें।', 'Maĩ ṭhīk hū̃, dhanyavād! Āie śurū karẽ.', 'Saya baik, terima kasih! Mari kita mulai.', 'hi-IN'),
              note: 'Gunakan kata ganti hormat “āp” kepada orang dewasa atau pemandu.',
            },
            {
              label: ln('फिर मिलेंगे!', 'Phir milẽge!', 'Sampai jumpa lagi!', 'hi-IN'),
              correct: false,
              npcReply: ln('अरे, आप अभी तो आए हैं!', 'Are, āp abhī to āe haĩ!', 'Lho, Anda kan baru saja tiba!', 'hi-IN'),
              note: '“Phir milẽge” adalah ucapan pamit, bukan sapaan datang.',
            },
          ],
        },
        {
          npcLine: ln('कृपया अंदर जाने से पहले जूते उतारें या कवर पहनें।', 'Kṛpayā andar jāne se pahle jūte utārẽ yā kavar pahnẽ.', 'Mohon lepas sepatu atau pakai pelindung sebelum masuk.', 'hi-IN'),
          hint: 'Konfirmasi sopan dan ucapkan “Dhanyavād”.',
          choices: [
            {
              label: ln('जी, धन्यवाद! मैं समझ गया।', 'Jī, dhanyavād! Maĩ samajh gayā.', 'Baik, terima kasih! Saya mengerti.', 'hi-IN'),
              correct: true,
              npcReply: ln('बहुत अच्छा! आपकी यात्रा शुभ हो।', 'Bahut acchā! Āpkī yātrā śubh ho.', 'Bagus sekali! Semoga perjalanan Anda menyenangkan.', 'hi-IN'),
              note: 'Partikel “jī” menambah nuansa hormat dalam Bahasa Hindi.',
            },
            {
              label: ln('नहीं, मैं नहीं सुनूँगा।', 'Nahī̃, maĩ nahī̃ sunū̃gā.', 'Tidak, saya tidak mau dengar.', 'hi-IN'),
              correct: false,
              npcReply: ln('यहाँ के नियम सभी की भलाई के लिए हैं।', 'Yahā̃ ke niyam sabhī kī bhalāī ke lie haĩ.', 'Aturan di sini demi kebaikan bersama.', 'hi-IN'),
              note: 'Selalu hormati aturan area suci dan situs bersejarah.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju pasar lama dekat gerbang kota Jaipur.',
      npcName: 'Warga Lokal Jaipur',
      turns: [
        {
          npcLine: ln('नमस्ते! आप कहाँ जाना चाहते हैं?', 'Namaste! Āp kahā̃ jānā cāhte haĩ?', 'Salam! Anda ingin pergi ke mana?', 'hi-IN'),
          hint: 'Awali dengan “Māf kījie” (permisi/maaf) lalu tanyakan lokasi.',
          choices: [
            {
              label: ln('माफ़ कीजिए, बाज़ार कहाँ है?', 'Māf kījie, bāzār kahā̃ hai?', 'Permisi, di mana letak pasarnya?', 'hi-IN'),
              correct: true,
              npcReply: ln('सीधे जाइए और फिर दाएँ मुड़िए।', 'Sīdhe jāie aur phir dāẽ muṛie.', 'Jalan lurus lalu belok kanan.', 'hi-IN'),
              note: '“Māf kījie” membuat pertanyaan arah terdengar lembut dan sopan.',
            },
            {
              label: ln('इसकी कीमत क्या है?', 'Iskī kīmat kyā hai?', 'Berapa harganya ini?', 'hi-IN'),
              correct: false,
              npcReply: ln('बाज़ार सामने से दाईं ओर है।', 'Bāzār sāmne se dāī̃ or hai.', 'Pasar ada di sebelah kanan dari depan.', 'hi-IN'),
              note: 'Itu pertanyaan harga; pakai “kahā̃ hai?” untuk menanyakan lokasi.',
            },
          ],
        },
        {
          npcLine: ln('पाँच मिनट में आप मुख्य द्वार पर पहुँच जाएँगे।', 'Pā̃c minaṭ mẽ āp mukhya dvār par pahũc jāẽge.', 'Dalam lima menit Anda akan tiba di gerbang utama.', 'hi-IN'),
          hint: 'Ucapkan terima kasih dan salam sampai jumpa.',
          choices: [
            {
              label: ln('धन्यवाद! फिर मिलेंगे!', 'Dhanyavād! Phir milẽge!', 'Terima kasih! Sampai jumpa lagi!', 'hi-IN'),
              correct: true,
              npcReply: ln('आपका स्वागत है! शुभ यात्रा।', 'Āpkā svāgat hai! Śubh yātrā.', 'Sama-sama! Selamat jalan.', 'hi-IN'),
              note: 'Sangat hangat dan sesuai etika perpisahan di India.',
            },
            {
              label: ln('हटो।', 'Haṭo.', 'Minggir.', 'hi-IN'),
              correct: false,
              npcReply: ln('कृपया आराम से चलिए।', 'Kṛpayā ārām se calie.', 'Silakan jalan dengan tenang.', 'hi-IN'),
              note: 'Gunakan “Dhanyavād” setelah dibantu.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Pesan segelas masala chai hangat di kedai teh Jaipur.',
      npcName: 'Penjual Chai Jaipur',
      turns: [
        {
          npcLine: ln('आइए जी! गरम मसाला चाय लेंगे?', 'Āie jī! Garam masālā cāy lẽge?', 'Silakan masuk! Mau masala chai hangat?', 'hi-IN'),
          hint: 'Tanyakan harga dengan “Iskī kīmat kyā hai?”.',
          choices: [
            {
              label: ln('जी हाँ! एक कप चाय की कीमत क्या है?', 'Jī hā̃! Ek kap cāy kī kīmat kyā hai?', 'Ya! Berapa harga satu cangkir teh?', 'hi-IN'),
              correct: true,
              npcReply: ln('एक कप बीस रुपये का है, अभी देता हूँ।', 'Ek kap bīs rupaye kā hai, abhī detā hū̃.', 'Satu cangkir dua puluh rupee, saya buatkan sekarang.', 'hi-IN'),
              note: 'Jawaban ramah disertai “jī hā̃” sangat umum di kedai India.',
            },
            {
              label: ln('रास्ता बताओ।', 'Rāstā batāo.', 'Kasih tahu jalannya.', 'hi-IN'),
              correct: false,
              npcReply: ln('चाय चाहिए या कुछ और?', 'Cāy cāhie yā kuch aur?', 'Mau teh atau yang lain?', 'hi-IN'),
              note: 'Gunakan frasa pemesanan dan tanya harga saat di kedai.',
            },
          ],
        },
        {
          npcLine: ln('यह लीजिए आपकी गरम चाय!', 'Yah lījie āpkī garam cāy!', 'Ini teh hangat Anda!', 'hi-IN'),
          hint: 'Terima dengan tangan kanan dan ucapkan “Dhanyavād”.',
          choices: [
            {
              label: ln('बहुत धन्यवाद! चाय बहुत अच्छी है।', 'Bahut dhanyavād! Cāy bahut acchī hai.', 'Terima kasih banyak! Tehnya enak sekali.', 'hi-IN'),
              correct: true,
              npcReply: ln('धन्यवाद जी! फिर आइएगा।', 'Dhanyavād jī! Phir āiegā.', 'Terima kasih! Silakan datang lagi.', 'hi-IN'),
              note: 'Gunakan tangan kanan saat menerima minuman atau makanan di India.',
            },
            {
              label: ln('जल्दी करो।', 'Jaldī karo.', 'Cepatlah.', 'hi-IN'),
              correct: false,
              npcReply: ln('जी, आराम से पीजिए।', 'Jī, ārām se pījie.', 'Silakan diminum perlahan.', 'hi-IN'),
              note: 'Akhiri interaksi dengan “Dhanyavād”.',
            },
          ],
        },
      ],
    },
  },
  TUR: {
    greetings: {
      lead: 'Sapa pemandu di pelataran Masjid Sultan Ahmed, Istanbul.',
      npcName: 'Pemandu Istanbul',
      turns: [
        {
          npcLine: ln('Merhaba! Günaydın, Sultanahmet’e hoş geldiniz.', '', 'Halo! Selamat pagi, selamat datang di Sultanahmet.', 'tr-TR'),
          hint: 'Balas dengan “Merhaba” atau “Günaydın” dengan ramah.',
          choices: [
            {
              label: ln('Merhaba! Günaydın, çok teşekkür ederim.', '', 'Halo! Selamat pagi, terima kasih banyak.', 'tr-TR'),
              correct: true,
              npcReply: ln('Rica ederim! İçeri girmeden önce ayakkabıları çıkaralım.', '', 'Sama-sama! Mari kita lepas sepatu sebelum masuk.', 'tr-TR'),
              note: 'Sapaan hangat dan menghormati etika masjid sangat dihargai di Turki.',
            },
            {
              label: ln('Hoşça kalın!', '', 'Selamat tinggal!', 'tr-TR'),
              correct: false,
              npcReply: ln('Daha yeni geldiniz! Buyurun içeriye bakalım.', '', 'Anda kan baru datang! Mari lihat ke dalam.', 'tr-TR'),
              note: '“Hoşça kalın” dipakai saat pergi meninggalkan lawan bicara.',
            },
          ],
        },
        {
          npcLine: ln('İznik çinilerini görebilirsiniz, fotoğraf için flaşı kapatalım.', '', 'Anda bisa melihat keramik Iznik, mari matikan lampu kilat saat memotret.', 'tr-TR'),
          hint: 'Ucapkan terima kasih sopan atas arahannya.',
          choices: [
            {
              label: ln('Tamam, teşekkür ederim!', '', 'Baik, terima kasih banyak!', 'tr-TR'),
              correct: true,
              npcReply: ln('İyi gezmeler dilerim!', '', 'Selamat berkeliling!', 'tr-TR'),
              note: 'Menjaga suasana tenang di dalam masjid adalah etika utama.',
            },
            {
              label: ln('İstemiyorum.', '', 'Saya tidak mau.', 'tr-TR'),
              correct: false,
              npcReply: ln('Lütfen kurallara dikkat edelim.', '', 'Mohon perhatikan aturan yang berlaku.', 'tr-TR'),
              note: 'Tanggapi dengan ramah dan “Teşekkür ederim”.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju pasar tertutup Kapalıçarşı (Grand Bazaar) di Istanbul.',
      npcName: 'Warga Lokal Istanbul',
      turns: [
        {
          npcLine: ln('Buyurun, size nasıl yardımcı olabilirim?', '', 'Silakan, ada yang bisa saya bantu?', 'tr-TR'),
          hint: 'Awali dengan “Affedersiniz” (permisi) sebelum bertanya arah.',
          choices: [
            {
              label: ln('Affedersiniz, Kapalıçarşı nerede?', '', 'Permisi, di mana Grand Bazaar?', 'tr-TR'),
              correct: true,
              npcReply: ln('Tramvay yolunu yukarı doğru on dakika yürüyün.', '', 'Jalan menanjak mengikuti jalur trem selama sepuluh menit.', 'tr-TR'),
              note: '“Affedersiniz” adalah pembuka paling sopan untuk bertanya di Turki.',
            },
            {
              label: ln('Bu ne kadar?', '', 'Ini berapa harganya?', 'tr-TR'),
              correct: false,
              npcReply: ln('Kapalıçarşı yukarıda, tramvay yolunun sonunda.', '', 'Grand Bazaar ada di atas, di ujung jalur trem.', 'tr-TR'),
              note: 'Itu pertanyaan harga; pakai “nerede?” untuk lokasi.',
            },
          ],
        },
        {
          npcLine: ln('Ana kapıyı hemen solda göreceksiniz.', '', 'Pintu gerbang utamanya akan langsung terlihat di kiri.', 'tr-TR'),
          hint: 'Ucapkan terima kasih dan salam pamit sopan.',
          choices: [
            {
              label: ln('Teşekkür ederim, hoşça kalın!', '', 'Terima kasih, selamat tinggal!', 'tr-TR'),
              correct: true,
              npcReply: ln('Rica ederim, güle güle!', '', 'Sama-sama, selamat jalan!', 'tr-TR'),
              note: 'Di Turki, yang pergi berkata “Hoşça kalın”, yang tinggal menjawab “Güle güle”.',
            },
            {
              label: ln('Lütfen yardım edin!', '', 'Tolong bantu saya!', 'tr-TR'),
              correct: false,
              npcReply: ln('Bir sorun mu var?', '', 'Apakah ada masalah?', 'tr-TR'),
              note: 'Gunakan “Teşekkür ederim” dan “Hoşça kalın” setelah dibantu.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Tanya harga piring keramik Iznik sambil ditawari teh hangat di Kapalıçarşı.',
      npcName: 'Pedagang Keramik Istanbul',
      turns: [
        {
          npcLine: ln('Merhaba! Buyurun oturun, bir çay ikram edeyim.', '', 'Halo! Silakan duduk, saya suguhkan secangkir teh.', 'tr-TR'),
          hint: 'Terima keramahan teh dengan sopan lalu tanyakan harga piring.',
          choices: [
            {
              label: ln('Teşekkür ederim! Affedersiniz, bu tabak ne kadar?', '', 'Terima kasih! Permisi, piring ini berapa harganya?', 'tr-TR'),
              correct: true,
              npcReply: ln('Bu el yapımı tabak dört yüz elli lira.', '', 'Piring buatan tangan ini empat ratus lima puluh lira.', 'tr-TR'),
              note: 'Teh di pasar Istanbul adalah tradisi keramahan tanpa kewajiban membeli.',
            },
            {
              label: ln('Çay istemiyorum, git buradan.', '', 'Saya tidak mau teh, pergi sana.', 'tr-TR'),
              correct: false,
              npcReply: ln('Sorun değil, dilediğiniz gibi bakabilirsiniz.', '', 'Tidak masalah, silakan melihat sesuka hati.', 'tr-TR'),
              note: 'Tolak halus atau terima dengan ucapan “Teşekkür ederim”.',
            },
          ],
        },
        {
          npcLine: ln('Başka bir şey ister misiniz?', '', 'Apakah Anda ingin melihat yang lain?', 'tr-TR'),
          hint: 'Tutup dengan ucapan terima kasih dan pamit sopan.',
          choices: [
            {
              label: ln('Çok teşekkür ederim, hoşça kalın!', '', 'Terima kasih banyak, selamat tinggal!', 'tr-TR'),
              correct: true,
              npcReply: ln('Güle güle, yine bekleriz!', '', 'Selamat jalan, kami tunggu kedatangannya lagi!', 'tr-TR'),
              note: 'Pemakaian tepat “Hoşça kalın” dan balasan “Güle güle”.',
            },
            {
              label: ln('Günaydın!', '', 'Selamat pagi!', 'tr-TR'),
              correct: false,
              npcReply: ln('İyi günler dilerim.', '', 'Semoga hari Anda menyenangkan.', 'tr-TR'),
              note: 'Gunakan “Hoşça kalın” saat pamit keluar toko.',
            },
          ],
        },
      ],
    },
  },
  PHL: {
    greetings: {
      lead: 'Sapa petugas di sepanjang jalan batu bersejarah Calle Crisologo, Vigan.',
      npcName: 'Pemandu Calle Crisologo',
      turns: [
        {
          npcLine: ln('Magandang umaga po! Kumusta po kayo?', '', 'Selamat pagi (sopan)! Apa kabar Anda?', 'fil-PH'),
          hint: 'Tambahkan “po” saat menjawab orang yang lebih tua atau petugas.',
          choices: [
            {
              label: ln('Magandang umaga po! Mabuti po, salamat!', '', 'Selamat pagi! Kabar baik, terima kasih!', 'fil-PH'),
              correct: true,
              npcReply: ln('Mabuti naman po! Maligayang pagdating sa Vigan.', '', 'Syukurlah! Selamat datang di Vigan.', 'fil-PH'),
              note: 'Kata “po” adalah penanda rasa hormat khas Filipina.',
            },
            {
              label: ln('Tulong!', '', 'Tolong!', 'fil-PH'),
              correct: false,
              npcReply: ln('May kailangan po ba kayong tulong?', '', 'Apakah Anda butuh bantuan darurat?', 'fil-PH'),
              note: '“Tulong!” berarti seruan darurat, bukan sapaan pagi.',
            },
          ],
        },
        {
          npcLine: ln('Mag-ingat po kayo sa paglalakad sa lumang kalye.', '', 'Hati-hati berjalan di jalan batu tua ini ya.', 'fil-PH'),
          hint: 'Ucapkan terima kasih sopan “Salamat po”.',
          choices: [
            {
              label: ln('Maraming salamat po!', '', 'Terima kasih banyak!', 'fil-PH'),
              correct: true,
              npcReply: ln('Walang anuman po!', '', 'Sama-sama!', 'fil-PH'),
              note: 'Menambahkan “po” menjaga percakapan selalu hangat dan santun.',
            },
            {
              label: ln('Hindi ako makikinig.', '', 'Saya tidak mau mendengarkan.', 'fil-PH'),
              correct: false,
              npcReply: ln('Sige po, mag-ingat na lang.', '', 'Baiklah, tetap berhati-hati ya.', 'fil-PH'),
              note: 'Gunakan “Salamat po” untuk menghargai perhatian warga lokal.',
            },
          ],
        },
      ],
    },
    directions: {
      lead: 'Tanyakan arah menuju Plaza Salcedo kepada petugas informasi di Vigan.',
      npcName: 'Petugas Plaza Salcedo',
      turns: [
        {
          npcLine: ln('Magandang araw po! Saan po kayo pupunta?', '', 'Selamat siang! Anda hendak pergi ke mana?', 'fil-PH'),
          hint: 'Gunakan pertanyaan lokasi “Saan po ang…?” dengan sopan.',
          choices: [
            {
              label: ln('Saan po ang Plaza Salcedo?', '', 'Di mana letak Plaza Salcedo?', 'fil-PH'),
              correct: true,
              npcReply: ln('Diretso lang po, nasa tabi ito ng katedral.', '', 'Lurus saja, letaknya tepat di sebelah katedral.', 'fil-PH'),
              note: 'Struktur “Saan po ang [tempat]?” sangat praktis di Filipina.',
            },
            {
              label: ln('Magkano po ito?', '', 'Berapa harganya ini?', 'fil-PH'),
              correct: false,
              npcReply: ln('Kung Plaza Salcedo po, diretso lang sa tabi ng katedral.', '', 'Kalau ke Plaza Salcedo, lurus saja ke sebelah katedral.', 'fil-PH'),
              note: 'Itu pertanyaan harga; pakai “Saan po ang…?” untuk arah.',
            },
          ],
        },
        {
          npcLine: ln('May iba pa po ba akong maitutulong?', '', 'Apakah ada hal lain yang bisa saya bantu?', 'fil-PH'),
          hint: 'Ucapkan tidak dalam Bahasa Tagalog (“Hindi na po”) dan berterima kasih.',
          choices: [
            {
              label: ln('Hindi na po, salamat po! Paalam po!', '', 'Tidak ada lagi, terima kasih! Selamat tinggal!', 'fil-PH'),
              correct: true,
              npcReply: ln('Walang anuman po, paalam!', '', 'Sama-sama, selamat jalan!', 'fil-PH'),
              note: 'Murni Tagalog (“Hindi na po”) tanpa mencampur kata Indonesia.',
            },
            {
              label: ln('Umalis ka na.', '', 'Pergilah sana.', 'fil-PH'),
              correct: false,
              npcReply: ln('Mag-ingat po kayo.', '', 'Hati-hati di jalan.', 'fil-PH'),
              note: 'Tutup interaksi sopan dengan “Salamat po” dan “Paalam po”.',
            },
          ],
        },
      ],
    },
    ordering: {
      lead: 'Tanyakan harga dan beli suvenir buatan tangan di Calle Crisologo, Vigan.',
      npcName: 'Penjaga Toko Suvenir Vigan',
      turns: [
        {
          npcLine: ln('Magandang umaga po! Ano po ang hinahanap ninyo?', '', 'Selamat pagi! Apa yang sedang Anda cari?', 'fil-PH'),
          hint: 'Tanyakan harga menggunakan “Magkano po ito?”.',
          choices: [
            {
              label: ln('Magandang umaga po! Magkano po ito?', '', 'Selamat pagi! Berapa harga ini?', 'fil-PH'),
              correct: true,
              npcReply: ln('Isang daang piso po ito, gawang Vigan.', '', 'Ini seratus peso, buatan asli Vigan.', 'fil-PH'),
              note: 'Menyapa dulu sebelum menanyakan harga terasa sangat akrab di toko lokal.',
            },
            {
              label: ln('Tulong po, sunog!', '', 'Tolong, kebakaran!', 'fil-PH'),
              correct: false,
              npcReply: ln('Ay, wala pong sunog dito!', '', 'Wah, tidak ada kebakaran di sini!', 'fil-PH'),
              note: 'Gunakan “Magkano po ito?” untuk menanyakan harga barang.',
            },
          ],
        },
        {
          npcLine: ln('Heto po ang bag ninyo. Salamat po sa pagbili!', '', 'Ini tas belanjaan Anda. Terima kasih sudah membeli!', 'fil-PH'),
          hint: 'Tutup dengan ucapan terima kasih dan pamit Tagalog.',
          choices: [
            {
              label: ln('Salamat po! Paalam po!', '', 'Terima kasih! Selamat tinggal!', 'fil-PH'),
              correct: true,
              npcReply: ln('Paalam po, balik po kayo!', '', 'Selamat jalan, silakan kembali lagi!', 'fil-PH'),
              note: 'Penutupan sederhana, murni Tagalog, dan sopan.',
            },
            {
              label: ln('Wala akong pakialam.', '', 'Saya tidak peduli.', 'fil-PH'),
              correct: false,
              npcReply: ln('Sige po, mag-ingat kayo.', '', 'Baiklah, hati-hati di jalan.', 'fil-PH'),
              note: 'Ucapkan “Salamat po” saat menerima belanjaan.',
            },
          ],
        },
      ],
    },
  },
};
