# Riset Panel Profil Negara Sapa Asia

Tanggal riset: 2026-12-25. Cakupan: pola UI/UX panel profil, mekanik retensi 1 tahun, sumber konten legal 48 negara Asia, template konten, ide interaktif, dan landmark 3D. Tidak ada source yang diubah. Dokumen ini hanya bahan untuk lane P2 (kontrak konten), P3 (blueprint desain), P5 (landmark 3D), dan P7 (isi 48 negara).

Legenda status URL:

- `[L]` langsung diverifikasi lewat `webfetch` atau `curl` pada 2026-12-25 (HTTP 200 / halaman terbaca).
- `[S]` URL muncul di hasil pencarian atau ditautkan halaman resmi, tetapi fetch otomatis diblokir (403/429) atau belum di-fetch. Isi belum diverifikasi langsung.
- `[G]` gagal diverifikasi. Jangan dipakai sebagai satu-satunya dasar klaim.

Catatan metode: koordinat 48 landmark diambil dari Wikipedia API (`action=query&prop=coordinates`) dan dicocokkan dengan judul artikel masing-masing. Panggilan paralel cepat kena HTTP 429; pengambilan berhasil dilakukan dengan jeda 5 detik per permintaan. Itu batasan praktis untuk pipeline data.

---

## 0. Ringkasan eksekutif

- **Panel**: pakai struktur 3 lapis. Lapis 1 identitas + ringkasan 1-2 kalimat + 6 fakta padat. Lapis 2 aksi cepat (audio frasa, simpan, kuis 3 soal, peta mini). Lapis 3 tab konten (Tempat, Budaya, Frasa, Etika, Kuis, Sumber). Semua 48 negara memakai komponen yang sama; kedalaman isi yang membuat beda, bukan layout yang beda.
- **Konten**: target minimal per negara: 6 fakta, 3 tempat, 2 cerita budaya, 3-5 frasa beraudio, 3 kartu etika, 3 momen linimasa, 4 foto berlisensi, 5 kuis, 1 landmark 3D. Total sekitar 1.500 item + 192 foto untuk 48 negara. Ini menaikkan standar lama (3 fakta, 1 tempat, 1 budaya, 1 frasa, 4 foto) tanpa membongkar skema `assets/profiles/{ID}.json`.
- **Retensi**: mekanik yang didukung bukti adalah pengulangan berjeda, pengambilan kembali dari ingatan (retrieval), dan langkah kecil harian. Streak keras punya efek psikologis negatif yang diakui Duolingo sendiri dan diteliti sebagai gamification misuse. Karena PRD Sapa Asia melarang hari bolong menghapus hasil belajar, pakai **soft streak**: hitung hari belajar dan minggu aktif, tanpa reset, tanpa copy yang menyalahkan, tanpa kunci negara.
- **Sumber**: fondasi data = Wikidata (CC0) + Wikipedia/Wikivoyage (CC BY-SA 4.0) + Commons (lisensi per berkas) + World Bank (CC BY 4.0) + UNESCO (fakta; gambar per izin) + situs pariwisata resmi (fakta; hak cipta situs). CIA World Factbook sudah **sunset**; jangan dijadikan pipeline. Forvo tidak cocok untuk aplikasi offline karena API melarang cache audio.
- **Landmark 3D**: tabel 48 negara ada di Bagian 6, lengkap dengan `lat, lon` dan saran bentuk low-poly. Koordinat perlu dicek ulang terhadap GeoJSON atlas sebelum pin dipakai.

---

## 1. Pola UI/UX terbaik: 8 contoh nyata

### 1.1 Google Arts & Culture - Explore dan Museum of the World

- URL: https://artsandculture.google.com/explore (redirect ke `/discover`) `[L]`; https://artsandculture.google.com/experiment/the-museum-of-the-world/zgGAGPpSNAynjg `[L]`
- Efektif karena: halaman Explore adalah feed visual padat (kartu cerita, aset, pameran) yang langsung bisa diklik, bukan halaman teks. Museum of the World memetakan objek British Museum ke **garis waktu x benua x budaya**; pengguna bisa melihat konteks sezaman antar budaya dan mendengar audio kurator. Halaman deskripsi menyebut pengalaman WebGL ini desktop-only, jadi ada kesadaran platform.
- Pola yang bisa ditiru: (a) kartu visual dengan satu label jelas, (b) sumbu waktu untuk menghubungkan peristiwa antar negara, (c) audio sebagai lapisan eksplorasi, (d) cerita panjang dipecah jadi node objek.
- Untuk Sapa Asia: buat "Jalur Waktu Asia" opsional di panel (3 momen per negara + 1 momen regional), dan jangan paksa WebGL untuk konten inti.

### 1.2 National Geographic - country article dan travel destination

- URL: https://kids.nationalgeographic.com/geography/countries/article/japan `[L]` (redirect dari `/explore/countries/japan`); https://www.nationalgeographic.com/travel/destination/japan `[L]`
- Efektif karena: artikel negara dibagi ke heading besar yang konsisten: GEOGRAPHY, PEOPLE & CULTURE, NATURE, GOVERNMENT & ECONOMY, HISTORY, ditambah foto dan video. Paragraf pendek, istilah kunci di-bold, tidak ada dinding teks. Halaman travel destination berupa daftar cerita dengan gambar, bukan ensiklopedia.
- Pola yang bisa ditiru: (a) heading tetap untuk semua negara supaya pengguna tahu ke mana harus scroll, (b) foto yang diberi caption konteks, (c) daftar cerita terkait di bawah konten, (d) embed video/audio opsional.
- Untuk Sapa Asia: 5 heading tetap di tab Ringkasan (Geografi, Orang & Budaya, Alam, Pemerintahan & Ekonomi, Sejarah) bisa jadi section collapse; tetapi jangan salin teks NatGeo. Tulis ulang dalam bahasa Indonesia dan kutip sumber.

### 1.3 Lonely Planet - destination page

- URL: https://www.lonelyplanet.com/japan (redirect ke https://www.lonelyplanet.com/destinations/japan) `[L]`
- Efektif karena: hierarki jelas: hero + ringkasan singkat, lalu "Top places to visit", "Book popular activities", "Japan and beyond". Halaman mengakui konteks komersial (afiliasi) secara terbuka.
- Pola yang bisa ditiru: (a) tempat ditampilkan sebagai kartu, bukan paragraf panjang, (b) blok "negara sekawasan" di bawah, (c) pemisahan tegas antara konten editorial dan tautan keluar.
- Untuk Sapa Asia: tab Tempat berisi 3 kartu tempat + 1 blok "Negara sebelah" + tautan sumber institusi (UNESCO/NTO). Jangan pasang afiliasi.

### 1.4 Atlas Obscura - country guide

- URL: https://www.atlasobscura.com/things-to-do/japan `[L]`
- Efektif karena: halaman negara adalah gudang yang terfilter: angka nyata ("891 Cool and Unusual Things to Do in Japan"), filter kategori dengan jumlah item (Shrines 94, Architecture 89, dst), peta, events, leaderboard komunitas, "Recent Activity", dan tombol "Visited this country" yang memberi **passport stamps** di app. Ada juga section "Stories About Japan" dan "Lists Featuring Japan".
- Pola yang bisa ditiru: (a) angka koleksi yang jujur ("48 negara, 144 tempat"), (b) filter kategori dengan count, (c) status kunjungan/penguasaan yang tersimpan, (d) stempel paspor sebagai pengakuan, (e) aktivitas komunitas opsional.
- Untuk Sapa Asia: angka "X dari 48 negara" + filter "sudah dijelajahi / sedang dipelajari / belum" bisa memakai pola ini. Stempel paspor = bukti belajar, bukan bukti pernah traveling.

### 1.5 Duolingo - learning path

- URL: https://blog.duolingo.com/new-duolingo-home-screen-design/ `[L]`; https://blog.duolingo.com/how-duolingo-streak-builds-habit/ `[L]`
- Efektif karena: satu jalur linear yang menjelaskan "langkah berikutnya", unit-unit kecil, latihan diintegrasikan ke jalur (bukan menu terpisah), guidebook per unit, quest dan monthly challenge, serta konten cerita dimasukkan ke jalur. Duolingo mengklaim path ini dibangun di atas spaced repetition.
- Pola yang bisa ditiru: (a) satu tombol "Lanjutkan" yang selalu tahu posisi terakhir, (b) unit kecil 3-7 menit, (c) review muncul terjadwal, (d) milestone animation yang selektif, (e) guidebook ringkas.
- Untuk Sapa Asia: karena PRD membuka semua negara sejak awal, jangan buat path global yang mengunci. Buat **path per topik**: Dasar -> Pahami -> Terapkan -> Ulang, dan tombol "Lanjutkan" per negara terakhir.

### 1.6 Britannica - country article

- URL: https://www.britannica.com/place/Japan `[S]` (fetch otomatis 403 Cloudflare; struktur terlihat di hasil pencarian: Table of Contents, Introduction & Quick Facts, Land, People, Economy, Government and society, Cultural life, History)
- Efektif karena: daftar isi eksplisit + "Quick Facts" di awal + subartikel panjang per tema. Cocok untuk pengguna yang mencari referensi, bukan eksplorasi.
- Pola yang bisa ditiru: quick facts box dan TOC yang bisa dilompati. Jangan tiru kepadatan paragrafnya untuk panel 375px.
- Status: URL nyata, tetapi isi belum diverifikasi langsung karena Cloudflare.

### 1.7 The True Size Of

- URL: https://thetruesize.com/ `[L]` (halaman termuat; konten interaktif dinamis)
- Efektif karena: satu interaksi sederhana yang mengubah pemahaman: membandingkan ukuran negara dengan menggeser bentuk di peta. Tidak butuh akun atau tutorial panjang.
- Pola yang bisa ditiru: "bandingkan negara" sebagai micro-tool. Untuk Sapa Asia, bukan ukuran geografis saja, tetapi perbandingan budaya/fakta (lihat ide 7 di Bagian 5).

### 1.8 Wikipedia - country article dan REST API

- URL: https://en.wikipedia.org/wiki/Japan `[L]` (via REST summary); https://en.wikipedia.org/api/rest_v1/page/summary/Japan `[L]`
- Efektif karena: infobox + daftar isi + section konsisten; API summary memberi deskripsi singkat, koordinat, gambar, dan URL artikel dalam satu panggilan JSON.
- Pola yang bisa ditiru: struktur data yang stabil dan URL sumber per artikel. Untuk Sapa Asia: jadikan Wikipedia sumber verifikasi, bukan sumber copy-paste.

### 1.9 Pola panel yang diturunkan untuk Dashboard Sapa Asia

1. **Header identitas**: nama Indonesia (besar), nama lokal/romaji + kawasan (kecil), siluet/flag, satu ringkasan 120-160 karakter. Hanya satu aksi utama: "Lanjutkan belajar" atau "Mulai topik".
2. **Fact strip padat**: 6 chip (Ibu kota, Penduduk, Luas, Bahasa, Mata uang, Zona waktu). Tiap chip membuka sumber di popover; jangan taruh angka tanpa tahun data.
3. **Segmented tabs**: Ringkasan, Tempat, Budaya, Frasa, Etika, Kuis. Satu tab aktif, URL hash bisa di-bookmark, tab bisa dioperasikan dengan keyboard (role tablist/tab).
4. **Kartu visual + 1 aksi**: foto dengan caption + kredit lisensi di kartu yang sama; tombol audio untuk frasa; pin peta mini untuk tempat. Hindari kartu tanpa aksi.
5. **Progress per topik**: 4 titik (Dasar, Pahami, Terapkan, Ulang) di header tab; bukan progress bar global yang menyesatkan. Semua negara tetap terbuka.
6. **Progressive disclosure**: konten detail ("baca cerita lengkap", "lihat sumber") dibuka dengan discloure; panel 375px tidak boleh scroll horizontal.
7. **Micro-interaction hemat**: audio button dengan state playing, chip fakta yang expand, tab underline; semua menghormati `prefers-reduced-motion`.
8. **Sumber menempel**: setiap fakta/tempat/frasa punya `sourceUrl` + `sourceName`; kredit foto wajib di panel, bukan hanya di halaman profil.

Pola yang **dihindari**: carousel autoplay, 6+ warna aksen, gradient ungu-biru, emoji sebagai ikon, streak flame besar yang menghakimi, tombol "kunci" pada negara.

---
## 2. Mekanik retensi 1 tahun: yang bekerja, yang gagal, dan aturan untuk Sapa Asia

### 2.1 Bukti utama

| Mekanik | Bukti | Apa yang bekerja | Apa yang gagal / catatan |
| --- | --- | --- | --- |
| Pengulangan berjeda (spaced repetition) | Cepeda et al. (2006), meta-analisis 317 eksperimen, 839 asesmen: https://psycnet.apa.org/record/2006-06233-002 `[S]`; ringkasan: https://www.yorku.ca/ncepeda/publications/CPVWR2006.html `[S]` | Materi yang dipelajari dengan jeda lebih tahan lama daripada belajar menumpuk. Makin panjang interval retensi yang dituju, makin panjang jeda optimal yang perlu direncanakan. | Bukan berarti "makin jarang makin baik". Jeda harus menyesuaikan panjang retensi dan tetap diikuti pengambilan kembali. |
| Retrieval practice (tes sebagai belajar) | Roediger & Karpicke (2006), DOI: https://doi.org/10.1111/j.1467-9280.2006.01693.x `[S]`; abstrak PubMed: https://pubmed.ncbi.nlm.nih.gov/16507066/ `[S]` | Mengambil kembali materi dari ingatan (tes) meningkatkan retensi jangka panjang dibanding membaca ulang. | Jika kuis hanya menguji hafalan permukaan, efeknya sempit. Soal perlu variasi konteks dan alasan. |
| Kebiasaan harian | Lally et al. (2010): median 66 hari untuk mencapai 95% otomatis, rentang 18-254 hari: https://psycnet.apa.org/record/2010-22273-010 `[S]`; meta-analisis 2024: https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/ `[S]` | Konsistensi dalam konteks yang sama membentuk otomatisitas. Target harian kecil lebih realistis daripada sesi mingguan besar. | 66 hari adalah median, bukan janji. Variasi 18-254 hari besar; jangan hukum pengguna yang butuh lebih lama. |
| Streak dan milestone | Duolingo: https://blog.duolingo.com/how-duolingo-streak-builds-habit/ `[L]` | Data Duolingo: pengguna dengan streak 7 hari 3,6x lebih mungkin menuntaskan kursus (korelasi, bukan kausalitas); animasi milestone menaikkan kemungkinan pengguna baru tetap aktif 7 hari kemudian sebesar +1,7%; dua streak freeze menaikkan relative DAU +0,38%. | Artikel yang sama mengakui kehilangan streak bisa **demotivasi** dan ketakutan memutus streak bisa mencegah orang memulai. Streak panjang juga mengubah motivasi dari belajar ke loss aversion. |
| Streak freeze / kelonggaran | Duolingo: https://blog.duolingo.com/how-duolingo-streak-builds-habit/ `[L]`; temuan awal 2017: https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals/ `[S]` | Memberi kelonggaran satu-dua hari membuat orang tetap kembali, bukan malah bolos. | Freeze tanpa batas menghilangkan makna; tanpa penjelasan, pengguna bingung. |
| Daily quest / challenge | Duolingo home redesign menyebut Monthly Challenges dan Quests di tab terpisah: https://blog.duolingo.com/new-duolingo-home-screen-design/ `[L]`; Friends Quests: https://blog.duolingo.com/friends-quests/ `[S]` | Tujuan kecil harian dan mingguan memberi alasan kembali yang spesifik, bukan "belajar banyak". | Quest yang terlalu ambisius atau kompetitif memicu tekanan dan perilaku mengejar poin. |
| Mastery path / unit kecil | Duolingo path: https://blog.duolingo.com/new-duolingo-home-screen-design/ `[L]` | Jalur linear dengan unit kecil mengurangi beban memilih; review jadi bagian dari progres, bukan hukuman. | Path linear bisa terasa memaksa jika konten tidak cocok dengan level pengguna. Sapa Asia harus membalik: semua negara terbuka, path per topik. |
| Passport / stamp / koleksi | Atlas Obscura: https://www.atlasobscura.com/things-to-do/japan `[L]` | Koleksi yang terlihat (stempel negara, jumlah tempat) memberi identitas dan kepuasan menyelesaikan. | Stempel yang given otomatis karena sekadar membuka halaman = kosong. Stempel harus mengakui penguasaan atau aktivitas nyata. |
| Unlockable | Duolingo Legendary challenges: https://blog.duolingo.com/new-duolingo-home-screen-design/ `[L]` | Penghargaan visual dan status bisa memotivasi pengguna mahir. | Mengunci konten inti atau negara di balik unlockable melanggar akses 48 negara di PRD. Unlockable hanya kosmetik/status. |
| Gamification misuse | Mogavi et al. (2022), L@S '22: https://arxiv.org/abs/2203.16175 `[L]`; ACM DOI: https://dl.acm.org/doi/10.1145/3491140.3528274 `[S]` | - | Pengguna bisa terlalu terikat pada gamifikasi (badge, poin, leaderboard) sampai teralih dari belajar; pemicunya kompetisi, kegemaran bermain, dan ikut-ikutan. Studi IEEE 2025 juga melaporkan terganggunya streak bisa menimbulkan stres dan membatasi otonomi: https://ieeexplore.ieee.org/document/11346677 `[S]` |

### 2.2 What works vs what fails untuk horizon 1 tahun

**Bekerja bila:**

- Sesi harian sangat kecil (3-5 menit) dan selalu ada satu langkah yang jelas.
- Materi lama muncul kembali dengan pertanyaan berbeda, bukan diulang persis.
- Progres terlihat per topik dan per negara; pengguna bisa berhenti tanpa kehilangan apa pun.
- Pengingat bersifat opt-in dan bisa diatur.
- Pengakuan datang dari bukti (ingatan yang berhasil, topik tuntas), bukan dari jumlah hari yang menakutkan.
- Ada ritme mingguan dan bulanan yang memecah 48 negara menjadi ekspedisi kecil.

**Gagal bila:**

- Streak reset dijadikan hukuman; hari bolong menghapus "nyawa" belajar. (PRD: hari yang dilewati tidak menghapus hasil belajar.)
- Pengguna dikejar notifikasi harian tanpa tombol matikan.
- Leaderboard publik/kompetisi XP menjadi tujuan, bukan belajar.
- Quest atau challenge dirancang untuk membuat cemas (countdown, "kamu akan kehilangan...").
- Konten dikunci; pengguna dipaksa menyelesaikan negara A sebelum membuka negara B. (PRD: semua 48 negara terbuka sejak masuk.)
- Pengulangan hanya berupa baca ulang atau kuis hafalan yang sama.

### 2.3 Jadwal ulang yang diusulkan (berbasis prinsip spacing + retrieval)

Ini usulan desain, bukan hasil uji pada Sapa Asia. Prinsipnya: interval membesar seiring horizon retensi (Cepeda 2006) dan setiap ulangan memakai bentuk pertanyaan berbeda (Roediger & Karpicke 2006; PRD: "pertanyaan berbeda").

| Sentuhan | Kapan | Bentuk | Efek yang diharapkan |
| --- | --- | --- | --- |
| 1 | Hari 0 | Baca + contoh + 1 soal | Encode awal |
| 2 | Hari 1-2 | Kartu fakta / pilih gambar | Recall pertama, lawan kurva lupa awal |
| 3 | Hari 7 | Kuis campur 3 soal + 1 audio | Recall dengan konteks baru |
| 4 | Hari 16 | Terapkan (skenario/etika/peta) | Transfer |
| 5 | Hari 35 | Kuis 5 soal + bandingkan | Konsolidasi |
| 6 | Hari 75 | Review campur antar negara | Diskriminasi antar negara |
| 7 | Hari 160 | Kuis 5 soal + frasa audio | Retensi jangka menengah |
| 8 | Hari 330 | Uji akhir topik + refleksi | Retensi 1 tahun |

Antrean ulasan harian dibatasi (misal maksimal 5 item due + 1 item baru) supaya tidak menumpuk. Item yang gagal tidak dihukum dengan reset; item dijadwalkan ulang lebih cepat dan variasi soalnya diganti.

### 2.4 Ritme konten mingguan/bulanan agar kembali

| Lapisan | Ritme | Isi | Batas |
| --- | --- | --- | --- |
| Kartu Harian Nara | Harian, 1 kartu | 1 fakta/frasa/etika dari negara pilihan atau negara acak; 1 pertanyaan recall | Opsional, bisa dilewati; tombol matikan pengingat |
| Misi Mingguan | Mingguan, 10-15 menit | 1 negara + 3 aktivitas: baca 1 cerita, 3 kuis, 1 audio; atau 1 perbandingan 2 negara | Boleh dikerjakan kapan saja dalam minggu; tidak hangus |
| Ekspedisi Bulanan | Bulanan | 1 kawasan/tema, 6-8 negara, 1 peta mini, 1 kuis campur 10 soal, 1 stempel | Tidak mengunci negara lain; tema hanya kurasi |
| Uji Kuartal | 3 bulan | 20 soal campur 5 kawasan + 5 audio + 1 studi kasus etika | Berbasis materi yang sudah dipelajari; bukan ujian wajib |
| Atlas Tahunan | 12 bulan | Ringkasan: negara dijelajahi, topik tuntas, frasa tersimpan, akurasi 30/90/365 hari | Data pribadi bisa diekspor/direset |

### 2.5 Guardrail anti-dark-pattern (wajib untuk Sapa Asia)

1. **Tidak ada reset streak.** Ganti "streak" dengan "hari belajar aktif" total dan "minggu aktif" per bulan. Hari bolong tidak menghapus apa pun (selaras PRD).
2. **Tidak ada copy yang menyalahkan.** Contoh buruk: "Streak-mu hangus!" Contoh baik: "Belum ada sesi minggu ini. Mau lanjut 3 menit?"
3. **Tidak ada FOMO buatan.** Quest tidak hangus; tidak ada hitung mundur palsu; tidak ada "hadiah terbatas".
4. **Tanpa leaderboard publik.** Jika ingin sosial, pakai ringkasan pribadi atau tantangan kelas yang opt-in.
5. **Tanpa mengunci konten/negara.** Semua 48 negara dan semua topik inti bisa dibuka. Stempel, warna kartu, dan badge hanya kosmetik.
6. **Notifikasi opt-in dan berbatas.** Default mati atau maksimal 1 pengingat/hari; pengguna bisa atur jam dan mematikannya.
7. **Kontrol pengguna.** Ekspor data belajar, reset progres, dan hapus riwayat tersedia tanpa menghubungi admin.
8. **Transparansi.** "Kamu akan mengingat X dari Y item" harus berbasis data nyata, bukan angka hiasan.

### 2.6 Metrik yang perlu diukur

- Retensi kohort: D1, D7, D30, W4, W12, M6.
- Retensi materi: akurasi recall pada hari ke-14, 30, 90, 180, 365 setelah pembelajaran.
- Kembali tanpa hadiah: persentase pengguna yang kembali dalam 7 hari tanpa notifikasi.
- Kesehatan gamifikasi: persentase pengguna yang menyelesaikan quest tanpa mengulang spam; rasio quest ditinggalkan; laporan stres/tekanan di tes pengguna.
- PRD menyebut horizon observasi hari ke-120 bila cukup peserta; tambahkan titik 180 dan 365 untuk klaim "retensi 1 tahun".
- Tidak ada bukti bahwa mekanik ini bekerja untuk Sapa Asia sebelum diuji. Angka Duolingo adalah konteks, bukan jaminan.

---
## 3. Sumber konten legal untuk 48 negara Asia

### 3.1 Tabel sumber

| Sumber | URL | Jenis data | Lisensi | Batasan | Cara atribusi | Dipakai untuk |
| --- | --- | --- | --- | --- | --- | --- |
| Wikipedia (teks) | https://en.wikipedia.org/wiki/Wikipedia:Copyrights `[L]` | Artikel, fakta, konteks | CC BY-SA 4.0 + GFDL | Konten turunan wajib ShareAlike; jangan copy-paste mentah; fakta tidak berhak cipta tetapi kutipan ekspresi berhak cipta | Tautkan artikel + lisensi; sebut "diringkas/diubah" bila mengubah | Verifikasi fakta, latar budaya, tautan sumber |
| Wikipedia REST API | https://en.wikipedia.org/api/rest_v1/page/summary/Japan `[L]`; https://www.mediawiki.org/wiki/Wikimedia_APIs `[L]` | Ringkasan, koordinat, gambar, revision ID | Sama dengan konten Wikipedia (CC BY-SA) | Jangan bergantung pada satu endpoint; ada endpoint berstatus deprecated/unclear di dokumentasi; kena 429 bila dipanggil cepat (pengalaman riset ini) | Link halaman artikel + revision ID | Draft awal ringkasan (lalu ditulis ulang), cek koordinat/deskripsi |
| Wikimedia Commons | https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/en `[L]` | Foto, audio, peta | Beragam per berkas: CC BY, CC BY-SA, CC0, public domain | Setiap berkas harus dicek; sebagian CC BY-SA mewajibkan turunan lisensi sama; ada non-copyright restrictions (trademark, personality, privacy); FoP berbeda per negara | Nama kreator + judul berkas + tautan sumber + lisensi + tautan lisensi + perubahan | 192 foto (4/negara), audio frasa, referensi visual landmark |
| Wikisource/Wiktionary audio | https://en.wiktionary.org/wiki/Wiktionary:Audio `[L]`; https://en.wiktionary.org/wiki/Category:Terms_with_audio_pronunciation_by_language `[L]`; https://commons.wikimedia.org/wiki/Category:Audio_files_of_pronunciations_by_language `[L]` | Pengucapan kata/frasa (ogg) | Berkas di Commons: lisensi per berkas | Cakupan kata/frasa tidak merata; frasa utuh lebih jarang daripada kata tunggal | Kredit per berkas (author + license) | Frasa audio; cek kualitas dan dialek |
| Lingua Libre | https://lingualibre.org/ `[L]`; https://commons.wikimedia.org/wiki/Commons:Lingua_Libre/About/en `[L]`; manual lisensi: https://commons.wikimedia.org/wiki/Help:Lingua_Libre/RecordWizard_manual `[S]` | Rekaman kata/frasa oleh relawan | Saat merekam, kontributor memilih CC0 1.0, CC BY 4.0, atau CC BY-SA 4.0; berkas diunggah ke Commons | Kualitas bervariasi; lisensi harus dicek per berkas; tidak semua bahasa Asia punya banyak rekaman | Sama seperti Commons (author, file page, license) | Audio frasa; utamakan berkas CC0/CC BY |
| Wikivoyage | https://en.wikivoyage.org/wiki/Wikivoyage:Copyrights `[L]`; contoh frase: https://en.wikivoyage.org/wiki/Japanese_phrasebook `[L]`; halaman negara: https://en.wikivoyage.org/wiki/Japan `[L]` | Panduan perjalanan, frasa, konteks tempat | CC BY-SA 4.0 | Turunan wajib ShareAlike; gambar per berkas; tidak ada garansi akurasi; jangan salin artikel penuh | Link artikel + lisensi + perubahan | Konteks tempat, daftar frasa awal, nama tempat alternatif |
| UNESCO World Heritage Centre | https://whc.unesco.org/en/list/ `[L]`; https://whc.unesco.org/en/disclaimer `[L]`; lisensi CC BY-SA 3.0 IGO: https://whc.unesco.org/en/licenses/6 `[S]` | Daftar situs, kriteria, deskripsi, koordinat | Teks/gambar © UNESCO: CC BY-SA 3.0 IGO (per halaman); gambar non-UNESCO milik pihak ketiga perlu izin terpisah; semua foto dilindungi | Halaman disclaimer menyatakan elemen situs dilindungi; foto non-UNESCO harus minta izin; jangan anggap semua gambar bebas | © UNESCO + tautan lisensi; untuk foto non-UNESCO: kredit pemegang hak | Tempat, status warisan dunia, fakta lokasi |
| CIA World Factbook | https://www.cia.gov/the-world-factbook/ `[L]` → dialihkan ke https://www.cia.gov/stories/story/spotlighting-the-world-factbook-as-we-bid-a-fond-farewell/ `[L]`; dasar public domain AS: https://en.wikipedia.org/wiki/Wikipedia:Copyrights `[L]` | Fakta negara (dulu) | Karya pemerintah AS = public domain di AS (17 USC 105), tetapi dapat berbeda di yurisdiksi lain | **Sudah sunset**; tidak ada database hidup untuk dijadikan pipeline; foto "copyright-free" hanya klaim artikel | Tidak dipakai | **Jangan dipakai**. Ganti dengan Wikidata + World Bank + sumber resmi |
| Wikidata | https://www.wikidata.org/wiki/Wikidata:Licensing `[L]` | Fakta terstruktur, koordinat, kode, populasi, nama | CC0 1.0 (data terstruktur) | Kualitas data bervariasi; perlu cek tanggal dan referensi; bukan sumber prosa | Tidak wajib atribusi; tetap tulis sumber | Fakta dasar, koordinat, nama lokal, relasi |
| World Bank Open Data | https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation `[L]`; lisensi: https://datacatalog.worldbank.org/public-licenses `[S]`; ringkasan: https://data.worldbank.org/summary-terms-of-use `[S]` | Indikator populasi, GDP, luas, dll; API v2 tanpa API key | CC BY 4.0 (default dataset World Bank) + additional terms | Tidak semua indikator lengkap untuk semua negara/tahun; cek update dan definisi indikator | "World Bank, [indikator], CC BY 4.0, diakses [tanggal]" | Angka populasi/luas/GDP dengan tahun data |
| UN M49 | https://unstats.un.org/unsd/methodology/m49/ `[L]` | Kode negara, kawasan, subkawasan | Klasifikasi statistik PBB; disclaimer: tidak menyiratkan pandangan status hukum/batas | Nama pendek PBB bisa beda dari nama umum Indonesia; wilayah sengketa perlu catatan netral | Sebut "UN M49" + kode | Kode ISO3, kawasan, konsistensi 48 negara |
| OpenStreetMap | https://www.openstreetmap.org/copyright `[L]` | Koordinat, batas, jalan, footprint bangunan | ODbL 1.0 (data); dokumentasi CC BY-SA 2.0 | Wajib atribusi + menyatakan ODbL; turunan database ShareAlike; tile/API/Nominatim punya usage policy; jangan ambil dari Google Maps | "© OpenStreetMap contributors" + tautan https://www.openstreetmap.org/copyright | Koordinat, peta mini, footprint landmark (opsional) |
| Mapcarta | https://mapcarta.com/ `[L]`; https://mapcarta.com/About_Mapcarta `[L]` | Halaman tempat, peta agregat | Agregator OSM, Wikidata, GeoNames, Commons, Wikipedia, Wikivoyage. Peta standar boleh dipakai dengan kredit "Mapcarta and OpenFreeMap © OpenStreetMap and OpenMapTiles"; peta satelit tidak boleh; tiap foto punya lisensi sendiri | Jangan anggap Mapcarta pemilik lisensi; pakai sebagai tautan verifikasi manusia; untuk data mentah pakai upstream | Kredit sesuai halaman About untuk gambar peta; sumber konten ke upstream | `sourceUrl` lokasi (seperti di profil JPN/IDN), verifikasi koordinat manual |
| GeoNames | https://www.geonames.org/ `[L]` | Gazetteer, elevasi, timezone, koordinat | CC BY 4.0 | Web service butuh username; data bisa kurang akurat untuk objek spesifik | "GeoNames, CC BY 4.0" | Koordinat alternatif, timezone |
| Glottolog | https://glottolog.org/ `[L]`; data CLDF: https://github.com/glottolog/glottolog-cldf `[L]` | Klasifikasi bahasa, kode bahasa, keluarga bahasa | CC BY 4.0 untuk dataset CLDF; situs meminta sitasi | Bukan kamus frasa; tidak memberi arti kata harian | Sitasi Hammarström dkk. 2026, Glottolog 5.4, CC BY 4.0 | Klasifikasi bahasa, nama bahasa, kode |
| Ethnologue | https://www.ethnologue.com/terms-use `[S]` (redirect); yang terbaca: https://www.ethnologue.com/general-terms-use/ `[L]`; https://www.ethnologue.com/ `[L]` | Data bahasa, jumlah penutur, status | Lisensi berbayar/terbatas; bukan open license | Dilarang republish/scrape tanpa izin tertulis; fair use ≤ 1.000 kata per proyek; dataset dijual terpisah | Hanya jika lisensi dibeli; tulis sumber + lisensi | Hindari untuk pipeline; pakai Glottolog + Ethnologue hanya sebagai bacaan |
| Forvo | https://api.forvo.com/documentation/general-information `[L]`; https://forvo.com/license `[S]`; https://forvo.com/ `[S]` | Audio pengucapan native | API: attribution, non-commercial & share-alike (kecuali paket komersial); tidak boleh cache audio; link audio berlaku 2 jam | Tidak cocok untuk aplikasi offline/lokal; setiap play dihitung request; lisensi komersial berbayar | Atribusi Forvo + tautan | **Tidak dipakai** untuk audio lokal. Alternatif: Commons/Lingua Libre |
| Situs pariwisata resmi (NTO) | Contoh terverifikasi 2026-12-25: https://www.japan.travel/en/ `[L]`, https://www.indonesia.travel/gb/en/home `[L]`, https://vietnam.travel/ `[L]`, https://english.visitkorea.or.kr/ `[L]`, https://www.incredibleindia.org/ `[L]`, https://www.tourism.gov.my/ `[L]`, https://philippines.travel/ `[L]`, https://www.tourism.gov.np/ `[L]`, https://www.visitqatar.com/ `[L]`, https://www.visitjordan.com/ `[L]`, https://www.visitmaldives.com/ `[L]` | Info destinasi, tempat, acara, etika | Hak cipta masing-masing situs; tidak otomatis CC | Jangan salin teks/foto tanpa izin; beberapa situs memblokir bot (contoh cek: https://www.tourismthailand.org/ 403, https://www.visitdubai.com/ 403, https://www.sauditourism.sa/en/ timeout) | Tautkan halaman resmi; untuk foto cari lisensi Commons | Verifikasi nama tempat, fakta kunjungan, tautan sumber resmi |
| Natural Earth | https://www.naturalearthdata.com/ `[L]`; https://www.naturalearthdata.com/about/terms-of-use/ `[L]` | Batas negara, garis pantai, data fisik | Public domain | Batas default de facto; ada POV variants; tidak untuk klaim politik | Tidak wajib; disarankan "Made with Natural Earth" | Siluet/peta latar; bukan sumber klaim wilayah |

Catatan: halaman Wikipedia `Wikipedia:Copyrights` yang dikutip menyebut karya pemerintah federal AS public domain di AS, tetapi bisa berbeda di luar AS; ini bukan nasihat hukum.

### 3.2 Rekomendasi sumber utama per jenis konten

| Jenis konten | Sumber utama | Sumber cadangan | Aturan wajib |
| --- | --- | --- | --- |
| Fakta dasar (ibu kota, populasi, luas, bahasa, mata uang, zona waktu) | Wikidata (CC0) | World Bank API (populasi/GDP), UN M49 (kode/kawasan), Wikipedia (cek silang), situs resmi negara | Sertakan `asOf` tahun data; jangan campur definisi; verifikasi minimal 1 fakta dengan sumber resmi |
| Tempat (3/negara) | UNESCO World Heritage List + situs NTO | Wikivoyage, Wikipedia, Mapcarta/OSM untuk koordinat | Nama tempat harus bisa dicari; `sourceUrl` institusi; koordinat dicek masuk poligon negara |
| Budaya (2/negara) | UNESCO, museum, lembaga warisan, arsip negara, Wikipedia (untuk pintu masuk) | Wikivoyage; publikasi akademik populer | Tulis ulang bahasa Indonesia; hindari generalisasi "semua orang"; sebut ruang lingkup (daerah/kelompok) |
| Frasa + audio (3-5/negara) | Wikivoyage phrasebook + Commons audio + Lingua Libre | Wiktionary, kamus/lembaga bahasa resmi, Wiktionary audio; Forvo hanya jika lisensi API terpenuhi | Tampilkan aksara asli, transliterasi, arti, konteks; audio dengan lisensi per berkas; cek pengucapan dengan penutur atau sumber |
| Foto (4/negara) | Wikimedia Commons (lisensi per berkas) | Situs museum dengan CC0/open access; koleksi lokal yang sudah punya bukti lisensi | Author, sourceUrl, license, licenseUrl, modification, alt, caption; simpan salinan lokal; jangan pakai foto ber-ND/NC |
| Koordinat | Wikidata (CC0) / GeoNames (CC BY 4.0) | OSM (ODbL), Wikipedia (CC BY-SA); Mapcarta sebagai tautan cek | Simpan `[lon, lat]` sesuai konvensi repo; cek dengan GeoJSON negara |
| Landmark 3D | Artikel Wikipedia + Commons (referensi visual) | OSM footprint (ODbL) atau model low-poly buatan sendiri | Jangan menyalin model 3D berlisensi tertutup; bangun geometri dari primitif; catat sumber referensi |
| Klasifikasi bahasa | Glottolog (CC BY 4.0) | Ethnologue hanya jika lisensi dibeli | Jangan sebut jumlah penutur Ethnologue tanpa lisensi; sitasi Glottolog 5.4 |
| Kuis | Buat soal orisinal dari konten terverifikasi | - | Setiap soal punya `sourceUrl` dan penjelasan; jangan mengutip soal pihak lain |

### 3.3 Template atribusi yang bisa langsung dipakai

- Foto Commons: `"<judul berkas>" oleh <author>, <license>, via Wikimedia Commons (<sourceUrl>). Diubah: <resize/WebP/crop>.` + tautan lisensi.
- Audio Commons/Lingua Libre: `"<file>" oleh <author>, <license>, via Wikimedia Commons (<fileUrl>).`
- Wikipedia: `Sumber: "<judul artikel>", Wikipedia, CC BY-SA 4.0 (<url>), diakses 2026-12-25; diringkas dan diterjemahkan.`
- Wikivoyage: `Sumber: "<judul artikel>", Wikivoyage, CC BY-SA 4.0 (<url>), diakses 2026-12-25; diadaptasi.`
- UNESCO: `© UNESCO World Heritage Centre (<url>), CC BY-SA 3.0 IGO` untuk konten © UNESCO; foto pihak ketiga: `© <fotografer>, izin terpisah`.
- World Bank: `World Bank, <nama indikator>, CC BY 4.0, diakses 2026-12-25 (<url>).`
- OSM: `© OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).`
- GeoNames: `GeoNames, CC BY 4.0 (https://www.geonames.org/).`
- Glottolog: `Hammarström, Harald & Forkel, Robert & Haspelmath, Martin & Bank, Sebastian. 2026. Glottolog 5.4. Leipzig: Max Planck Institute for Evolutionary Anthropology. https://doi.org/10.5281/zenodo.596479 (CC BY 4.0).`

### 3.4 Aturan main legal (ringkas)

1. **Jangan campur "bisa diakses" dengan "boleh dipakai ulang".** Fakta boleh dirumuskan ulang, tetapi teks, foto, audio, dan model punya lisensi masing-masing.
2. **Hindari CC BY-NC dan CC BY-ND** untuk aset yang diubah atau dipakai di produk. CC BY-SA boleh, tetapi turunan harus ShareAlike; catat keputusan lisensi di metadata.
3. **Per-file check.** Commons dan Wikivoyage menegaskan lisensi ada di halaman berkas. Jangan mengandalkan lisensi halaman kategori.
4. **Foto orang, karya seni, dan bangunan:** ada hak privasi/personality dan aturan freedom of panorama yang beda per negara. Untuk aplikasi, utamakan foto lanskap/tempat.
5. **Jangan klaim "100% bebas lisensi".** Simpan bukti: URL sumber, lisensi, tanggal akses, nama kreator, perubahan.
6. **Batas wilayah dan nama:** gunakan UN M49 untuk kode/kawasan; tulis catatan netral untuk isu wilayah (mis. PSE, ISR, CYP, ARM/AZE, GEO, TUR). Jangan menyatakan posisi politik di panel.
7. **CIA Factbook sudah tidak tersedia.** Pipeline yang masih menunjuk ke `/the-world-factbook/` akan gagal; sudah diverifikasi mengarah ke halaman perpisahan.

---
## 4. Template konten per negara (kompatibel dengan skema profil yang ada)

### 4.1 Prinsip

- **Satu skema, 48 negara, isi setara.** Perbedaan kualitas tidak boleh karena ada negara yang "kurang lengkap". Negara dengan sumber sulit (mis. Korea Utara, Turkmenistan, Yaman, Afganistan) tetap wajib punya blok yang sama; bila sumber tidak ada, statusnya `partial` dengan alasan tercatat, bukan dikosongkan diam-diam.
- **Skema lama dipertahankan.** `assets/profiles/{ID}.json` yang sekarang punya `id, summary, location, facts, sections, photos`. Tambahkan field baru sebagai ekstensi; jangan rename field lama sebelum ada adapter test.
- **Satu sumber kebenaran untuk konten.** Simpan `places`, `culture`, `phrases` sebagai data utama. `sections` lama (`tempat`, `budaya`, `frasa`) sebaiknya dibangkitkan sebagai proyeksi untuk halaman profil lama supaya tidak drift.
- **Koordinat.** Di repo, `location.coordinates` berurutan `[lon, lat]` (contoh JPN: `[139.79637, 35.71113]`). Tabel landmark di Bagian 6 ditulis `lat, lon` untuk manusia; konversi sebelum disimpan.
- **Setiap item punya sumber.** `sourceUrl`, `sourceName`, dan opsional `accessedAt` (format `YYYY-MM-DD`). Fakta tanpa sumber tidak boleh terbit.

### 4.2 Skema JSON yang diusulkan

```json
{
  "id": "JPN",
  "region": "Asia Timur",
  "names": { "id": "Jepang", "en": "Japan", "local": "日本", "localLang": "ja" },
  "summary": "1-2 kalimat bahasa Indonesia, 140-220 karakter.",
  "hero": { "photoId": "photo-1", "focalPoint": [0.5, 0.4] },
  "location": {
    "name": "Nama tempat cerita",
    "coordinates": [139.79637, 35.71113],
    "sourceUrl": "https://...",
    "sourceName": "..."
  },
  "facts": [
    { "key": "capital", "label": "Ibu kota", "value": "Tokyo", "asOf": "2026", "sourceUrl": "https://...", "sourceName": "..." },
    { "key": "population", "label": "Penduduk", "value": "123,8 juta", "asOf": "2024", "sourceUrl": "https://...", "sourceName": "..." },
    { "key": "area", "label": "Luas", "value": "377.975 km2", "asOf": "2024", "sourceUrl": "https://...", "sourceName": "..." },
    { "key": "language", "label": "Bahasa", "value": "Jepang", "asOf": "2026", "sourceUrl": "https://...", "sourceName": "..." },
    { "key": "currency", "label": "Mata uang", "value": "Yen (JPY)", "asOf": "2026", "sourceUrl": "https://...", "sourceName": "..." },
    { "key": "timezone", "label": "Zona waktu", "value": "UTC+9", "asOf": "2026", "sourceUrl": "https://...", "sourceName": "..." }
  ],
  "places": [
    { "id": "p1", "name": "Kaminarimon", "kind": "gerbang", "coordinates": [139.79637, 35.71113], "summary": "30-50 kata.", "sourceUrl": "https://...", "sourceName": "..." }
  ],
  "culture": [
    { "id": "c1", "title": "Judul cerita", "body": "60-90 kata, spesifik, sebut ruang lingkup.", "sourceUrl": "https://...", "sourceName": "..." }
  ],
  "phrases": [
    { "id": "f1", "script": "すみません", "translit": "Sumimasen", "meaning": "Permisi", "context": "Memanggil pelayan atau membuka pertanyaan.", "lang": "ja", "audioUrl": "https://...", "audioLicense": "CC BY-SA 4.0", "audioAuthor": "...", "sourceUrl": "https://...", "sourceName": "..." }
  ],
  "etiquette": [
    { "id": "e1", "type": "do", "text": "15-25 kata.", "sourceUrl": "https://...", "sourceName": "..." }
  ],
  "timeline": [
    { "year": "1603", "event": "12-20 kata.", "sourceUrl": "https://...", "sourceName": "..." }
  ],
  "photos": [
    { "src": "/landing/profile/photos/JPN/...webp", "width": 960, "height": 720, "alt": "...", "caption": "...", "author": "...", "sourceUrl": "https://commons.wikimedia.org/wiki/File:...", "license": "CC BY-SA 4.0", "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/", "modification": "...", "chapter": "tempat" }
  ],
  "quiz": [
    { "id": "q1", "type": "mcq", "prompt": "...", "options": ["A", "B", "C", "D"], "answer": 0, "explanation": "15-25 kata.", "sourceUrl": "https://..." }
  ],
  "landmark3d": { "id": "JPN-fuji", "name": "Gunung Fuji", "lat": 35.3608, "lon": 138.7275, "archetype": "cone", "palette": ["#...", "#..."], "sourceUrl": "https://en.wikipedia.org/wiki/Mount_Fuji" },
  "meta": { "status": "complete|partial", "reviewedAt": "2026-12-25", "reviewer": "..." }
}
```

Catatan: `quiz` boleh bertipe `mcq`, `truefalse`, `match`, `audio`. Untuk `audio`, opsi berupa frasa dan audio berasal dari `phrases`.

### 4.3 Jumlah item realistis per negara

| Blok | Isi | Minimum | Target | Total target 48 negara |
| --- | --- | ---: | ---: | ---: |
| Identitas | `names`, `region`, `summary`, `hero` | 1 | 1 | 48 |
| Fakta | Ibu kota, penduduk, luas, bahasa, mata uang, zona waktu | 6 | 6 | 288 |
| Tempat | Kartu tempat dengan koordinat + sumber | 3 | 3 | 144 |
| Budaya | Cerita pendek (bukan daftar) | 2 | 2 | 96 |
| Frasa | Aksara, transliterasi, arti, konteks, audio | 3 | 5 | 144-240 |
| Etika | `do` / `dont` / `note` | 3 | 3 | 144 |
| Linimasa | Momen sejarah | 3 | 3 | 144 |
| Foto | 4 foto berlisensi | 4 | 4 | 192 |
| Kuis | 3 MCQ + 1 audio + 1 terapan | 4 | 5 | 192-240 |
| Landmark 3D | 1 landmark khas | 1 | 1 | 48 |
| **Total item** | termasuk foto + landmark | - | - | **sekitar 1.584** |

Estimasi beban tulis: sekitar 500-650 kata per negara (summary, 3 tempat, 2 budaya, frasa, etika, timeline, penjelasan kuis, caption). Untuk 48 negara: sekitar 24.000-31.000 kata bahasa Indonesia. Audio: target 240 klip (minimal 144). Foto: 192 berkas yang sudah ada di katalog, ditambah kandidat cadangan.

### 4.4 Kontrak kualitas per blok

| Blok | Wajib ada | Tidak boleh |
| --- | --- | --- |
| Ringkasan | 1-2 kalimat, spesifik, bahasa Indonesia | Klise "negara yang kaya budaya"; copy-paste dari Wikipedia |
| Fakta | 6 fakta + `asOf` + sumber; konteks bila berbeda menurut wilayah/status | Angka tanpa tahun; sumber sekunder tanpa rujukan |
| Tempat | Nama bisa dicari; koordinat; 1 kalimat kenapa penting; sumber institusi | Tempat fiktif; pin di luar poligon negara |
| Budaya | Konteks lokal/kelompok; kata "umumnya" bila perlu; 1 sumber | Generalisasi "semua warga"; stereotip; klaim tanpa sumber |
| Frasa | Aksara + transliterasi + arti + konteks + audio berlisensi | Frasa tanpa arti; audio tanpa lisensi; transliterasi dikarang |
| Etika | 3 kartu konkret (do/dont/note) + sumber | Menyebut aturan sebagai hukum universal; menyederhanakan negara besar jadi satu adat |
| Linimasa | 3 momen, tanggal/tahun, relevansi | Tahun tidak akurat; peristiwa kontroversial tanpa konteks |
| Foto | 4 foto berbeda; author, license, source, alt, caption, modification | Foto ber-NC/ND; tanpa kredit; alt kosong |
| Kuis | 1 jawaban benar jelas; pengecoh masuk akal; penjelasan + sumber | Soal menjebak; jawaban ambigu; menyalin soal pihak lain |
| Landmark 3D | Nama, negara, lat/lon, bentuk low-poly, sumber referensi | Model berlisensi tertutup; klaim akurasi arsitektur tanpa sumber |

### 4.5 Checklist terbit per negara

- [ ] `id` ISO3 ada di katalog; `region` sesuai katalog proyek.
- [ ] `summary` lolos batas karakter dan tidak memuat klaim tanpa sumber.
- [ ] 6 `facts` terisi; minimal 4 punya `sourceUrl` berbeda/kuat; `asOf` terisi.
- [ ] 3 `places` dengan koordinat dan sumber; sudah dicek terhadap GeoJSON.
- [ ] 2 `culture` dengan sumber; tidak ada generalisasi.
- [ ] 3-5 `phrases`; minimal 3 punya audio berlisensi dan `audioUrl` mati/berfungsi.
- [ ] 3 `etiquette`; 3 `timeline`; 4 `photos`; 5 `quiz`; 1 `landmark3d`.
- [ ] Semua foto punya `author`, `license`, `licenseUrl`, `sourceUrl`, `alt`, `caption`, `modification`.
- [ ] Sumber politik sensitif memakai nama UN M49 + catatan netral.
- [ ] Status `complete` atau `partial` (dengan alasan) di `meta`.

---

## 5. Ide fitur interaktif panel profil (15 ide)

| No | Ide | Deskripsi singkat | Usaha | Data yang dibutuhkan | Catatan anti-slop / a11y |
| ---: | --- | --- | --- | --- | --- |
| 1 | Kartu fakta lipat | 6 chip fakta; klik membuka sumber + konteks | Rendah | `facts` (6/negara) | Jangan animasi berlebihan; fokus terlihat; sumber di popover |
| 2 | Kuis kilat 3 soal | 3 MCQ dari bank kuis; feedback langsung; ulang dengan soal berbeda | Rendah | `quiz` (5/negara) | Pengecoh masuk akal; jangan hukum salah; tombol "coba lagi" |
| 3 | Pemutar frasa + lambat | Tombol play audio frasa; opsi laju 0.75x; tampilkan aksara + transliterasi | Rendah | `phrases.audioUrl` + lisensi | Sediakan transkrip; jangan autoplay; hormati reduced motion |
| 4 | Buku frasa saya | Simpan frasa ke daftar pribadi; bisa dibuka lagi/ekspor | Rendah | `phrases` + state pengguna | Sediakan hapus; jangan paksa akun; sinkron opsional |
| 5 | Peta mini + pin tempat | Peta kecil dengan siluet negara dan 3 pin; klik membuka kartu tempat | Rendah-Sedang | `places.coordinates`, GeoJSON, `location` | Jarak tidak boleh overflow; pin punya label teks |
| 6 | Kartu etika Boleh / Jangan | 3 kartu `do` / `dont` / `note`; bisa dibalik untuk melihat sumber | Rendah | `etiquette` | Jangan memakai emoji; pakai ikon SVG berlabel |
| 7 | Bandingkan dua negara | Pilih negara lain; tampilkan 3-4 baris perbandingan: sapaan, etika, makanan, festival, populasi | Sedang | Field ternormalisasi lintas 48 negara (etika, frasa, budaya) | Jangan menyamakan budaya; tampilkan catatan konteks |
| 8 | Linimasa 3 momen | Horizontal timeline; klik momen membuka penjelasan 1 kalimat | Rendah | `timeline` | Jangan slug; urutan tahun benar; scroll horizontal di 375px perlu tombol |
| 9 | Kuis dengar & tebak | Audio frasa diputar; pilih arti yang benar | Sedang | `phrases` + audio | Tombol putar ulang; tidak boleh tergantung audio untuk aksesibilitas (sertakan teks) |
| 10 | Tantangan Harian Nara | 1 kartu + 1 pertanyaan recall per hari; status selesai; bisa dilewati | Sedang | `facts`, `quiz`, `phrases`; log hari belajar | Tanpa reset, tanpa copy menyalahkan; pengingat opt-in |
| 11 | Paspor stempel | Stempel visual saat topik negara tuntas; tanggal + ringkasan bukti | Sedang | mastery per topik; state pengguna | Stempel bukan syarat akses; jangan mengklaim "sudah mengunjungi negara" |
| 12 | Tebak landmark 3D | Landmark diputar/zoom; pilih nama dari 4 opsi | Sedang-Tinggi | `landmark3d` + 3D viewer ringan | Jangan auto-rotate yang memicu mabuk; tombol pause; fallback gambar |
| 13 | Negara sebelah | Strip negara sekawasan; klik ganti negara tanpa kehilangan tab | Rendah | katalog 48 negara + region | Urutan stabil; nama panjang tidak memotong |
| 14 | Bandingkan angka | Bar chart populasi/luas vs negara acak atau pilihan | Rendah | `facts` numerik + tahun | Format angka Indonesia; sumber + tahun terlihat |
| 15 | Rencana 3 hari | Pilih 3 tempat sebagai "rencana"; tampilkan checklist dan peta statis | Sedang | `places` + koordinat | Jangan klaim sebagai itinerary resmi; beri disclaimer |
| 16 | Tanya Nara (hint) | Saran deterministik: "Baca ringkasan dulu", "Coba audio ini", berdasarkan progres | Rendah-Sedang | mastery, tab aktif, konten tersedia | Bukan chatbot yang mengarang; tidak menutupi konten |

Urutan rilis yang disarankan: **gelombang 1 (rendah, dampak tinggi)**: 1, 2, 3, 4, 5, 6, 8, 13. **Gelombang 2**: 7, 9, 10, 11, 14, 16. **Gelombang 3**: 12, 15. Ide 10, 11, dan "Uji Ingatan Campur" (di Bagian 2) membutuhkan state pengguna dan jangan diiklankan sebagai fitur selesai sebelum aturan F4 diverifikasi.

---
## 6. Landmark 3D: 1 landmark ikonik per negara (48 negara)

Koordinat diambil dari Wikipedia API (`action=query&prop=coordinates`) untuk judul artikel yang ditautkan di kolom Landmark, diakses 2026-12-25, dibulatkan 4 desimal. Urutan kolom `lat, lon` (manusia). Untuk repo, simpan sebagai `[lon, lat]`. Koordinat tetap perlu dicek terhadap GeoJSON negara sebelum dianggap final.

| Kode | Negara | Landmark (artikel Wikipedia) | lat, lon | Bentuk low-poly yang mudah |
| --- | --- | --- | --- | --- |
| AFG | Afghanistan | <https://en.wikipedia.org/wiki/Minaret_of_Jam> | 34.3966, 64.5161 | Prisma silinder berundak + pita kaligrafi (tekstur strip) |
| ARE | Uni Emirat Arab | <https://en.wikipedia.org/wiki/Burj_Khalifa> | 25.1972, 55.2742 | 4-5 balok bertingkat (setback) + spire runcing |
| ARM | Armenia | <https://en.wikipedia.org/wiki/Geghard> | 40.1404, 44.8185 | Dinding tebing + biara batu + kubah kerucut |
| AZE | Azerbaijan | <https://en.wikipedia.org/wiki/Maiden_Tower_%28Baku%29> | 40.3661, 49.8372 | Silinder + penopang samping + kubah rendah |
| BGD | Bangladesh | <https://en.wikipedia.org/wiki/Sixty_Dome_Mosque> | 22.6744, 89.7419 | Balok bata + banyak kubah kecil (instanced hemisphere) + menara sudut |
| BHR | Bahrain | <https://en.wikipedia.org/wiki/Qal%27at_al-Bahrain> | 26.2336, 50.5206 | Bukit rendah + benteng persegi + menara bundar |
| BRN | Brunei Darussalam | <https://en.wikipedia.org/wiki/Omar_Ali_Saifuddien_Mosque> | 4.8894, 114.9392 | Kubah bawang + menara + perahu upacara di laguna |
| BTN | Bhutan | <https://en.wikipedia.org/wiki/Paro_Taktsang> | 27.4919, 89.3635 | Teras tebing + biara bertingkat atap curam + bendera |
| CHN | Tiongkok | <https://en.wikipedia.org/wiki/Badaling> | 40.3542, 116.0069 | Jalur bukit (spline) + dinding bercrenel + menara jaga |
| CYP | Siprus | <https://en.wikipedia.org/wiki/Petra_tou_Romiou> | 34.6635, 32.6270 | Gugusan batu laut (rock cluster) + bidang air |
| GEO | Georgia | <https://en.wikipedia.org/wiki/Gergeti_Trinity_Church> | 42.6625, 44.6203 | Gereja salib + kubah kerucut + latar gunung |
| IDN | Indonesia | <https://en.wikipedia.org/wiki/Borobudur> | -7.6080, 110.2040 | Mandala bertingkat (6 teras persegi + 3 lingkaran) + stupa lonceng instanced |
| IND | India | <https://en.wikipedia.org/wiki/Taj_Mahal> | 27.1750, 78.0419 | Basis persegi + kubah bawang + 4 menara + kolam |
| IRN | Iran | <https://en.wikipedia.org/wiki/Persepolis> | 29.9350, 52.8900 | Teras + baris kolom (instanced) + tangga relief + gerbang |
| IRQ | Irak | <https://en.wikipedia.org/wiki/Ziggurat_of_Ur> | 30.9628, 46.1031 | 3 tingkat piramida bertingkat + ramp tangga tengah |
| ISR | Israel | <https://en.wikipedia.org/wiki/Masada> | 31.3156, 35.3539 | Mesa/dataran tinggi + tebing + ramp Romawi |
| JOR | Yordania | <https://en.wikipedia.org/wiki/Al-Khazneh> | 30.3221, 35.4515 | Bidang tebing + fasad klasik (pedimen + kolom) |
| JPN | Jepang | <https://en.wikipedia.org/wiki/Mount_Fuji> | 35.3608, 138.7275 | Kerucut lebar (lathe) + tutup salju vertex color |
| KAZ | Kazakhstan | <https://en.wikipedia.org/wiki/Baiterek_%28monument%29> | 51.1283, 71.4306 | Kaki melengkung + bola emas di puncak |
| KGZ | Kirgizstan | <https://en.wikipedia.org/wiki/Burana_Tower> | 42.7469, 75.2486 | Silinder bata meruncing + kubah + sisa menara |
| KHM | Kamboja | <https://en.wikipedia.org/wiki/Angkor_Wat> | 13.4125, 103.8667 | 5 menara lotus (kerucut bertingkat) + galeri konsentris + moat |
| KOR | Korea Selatan | <https://en.wikipedia.org/wiki/Gyeongbokgung> | 37.5799, 126.9768 | Gerbang + aula atap pelana + halaman |
| KWT | Kuwait | <https://en.wikipedia.org/wiki/Kuwait_Towers> | 29.3900, 48.0031 | 3 bola pada tangkai (sphere + cylinder) |
| LAO | Laos | <https://en.wikipedia.org/wiki/Pha_That_Luang> | 17.9762, 102.6343 | Basis persegi bertingkat + stupa emas tengah + 4 stupa sudut |
| LBN | Lebanon | <https://en.wikipedia.org/wiki/Baalbek> | 34.0063, 36.2073 | Podium + 6 kolom (instanced) + pedimen |
| LKA | Sri Lanka | <https://en.wikipedia.org/wiki/Sigiriya> | 7.9569, 80.7597 | Monolit batu (box terdeformasi) + dataran puncak + taman air |
| MDV | Maladewa | <https://en.wikipedia.org/wiki/Mal%C3%A9_Friday_Mosque> | 4.1781, 73.5125 | Mesjid batu koral + atap bertingkat + menara kecil |
| MMR | Myanmar | <https://en.wikipedia.org/wiki/Shwedagon_Pagoda> | 16.7984, 96.1497 | Stupa emas (lathe) + teras + 4 stupa kecil + payung finial |
| MNG | Mongolia | <https://en.wikipedia.org/wiki/Equestrian_statue_of_Genghis_Khan> | 47.8081, 107.5298 | Pedestal silinder + kuda + penunggang (siluet) |
| MYS | Malaysia | <https://en.wikipedia.org/wiki/Petronas_Towers> | 3.1578, 101.7117 | Dua menara meruncing + skybridge + spire |
| NPL | Nepal | <https://en.wikipedia.org/wiki/Boudha_Stupa> | 27.7214, 85.3619 | Kubah hemisfer putih + kubus emas + spire kerucut + bendera doa |
| OMN | Oman | <https://en.wikipedia.org/wiki/Sultan_Qaboos_Grand_Mosque> | 23.5839, 58.3892 | Kubah utama + 5 menara + arkade + halaman |
| PAK | Pakistan | <https://en.wikipedia.org/wiki/Badshahi_Mosque> | 31.5881, 74.3094 | Halaman batu merah + 4 menara + 3 kubah + fasad lengkung |
| PHL | Filipina | <https://en.wikipedia.org/wiki/Chocolate_Hills> | 9.9167, 124.1667 | 10-20 kerucut halus (instanced) |
| PRK | Korea Utara | <https://en.wikipedia.org/wiki/Juche_Tower> | 39.0176, 125.7637 | Obelisk batu + obor (kerucut) + cincin dasar |
| PSE | Palestina | <https://en.wikipedia.org/wiki/Church_of_the_Nativity> | 31.7043, 35.2076 | Basilika persegi + atap pelana + menara lonceng + halaman |
| QAT | Qatar | <https://en.wikipedia.org/wiki/Museum_of_Islamic_Art,_Doha> | 25.2950, 51.5393 | Kubus bertumpuk (limestone putih) + kubah + air mancur |
| SAU | Arab Saudi | <https://en.wikipedia.org/wiki/Hegra> | 26.7917, 37.9528 | Tebing pasir + fasad terpahat dua lantai + rongga |
| SGP | Singapura | <https://en.wikipedia.org/wiki/Marina_Bay_Sands> | 1.2825, 103.8600 | 3 menara + SkyPark berbentuk perahu + lotus ArtScience |
| SYR | Suriah | <https://en.wikipedia.org/wiki/Palmyra> | 34.5514, 38.2681 | Jalan berkolom + gerbang + reruntuhan kuil + menara |
| THA | Thailand | <https://en.wikipedia.org/wiki/Wat_Arun> | 13.7436, 100.4889 | Prang tinggi (kerucut bertingkat) + 4 prang satelit + tepi sungai |
| TJK | Tajikistan | <https://en.wikipedia.org/wiki/Dushanbe_Flagpole> | 38.5790, 68.7801 | Tiang tinggi (silinder) + bidang bendera + dasar |
| TKM | Turkmenistan | <https://en.wikipedia.org/wiki/Merv> | 37.6628, 62.1925 | Dinding benteng lumpur + menara sudut + kubah |
| TLS | Timor-Leste | <https://en.wikipedia.org/wiki/Cristo_Rei_of_Dili> | -8.5205, 125.6083 | Globe dasar + kolom tinggi + siluet patung |
| TUR | Turki | <https://en.wikipedia.org/wiki/Hagia_Sophia> | 41.0083, 28.9800 | Kubah pusat besar + setengah kubah + 4 menara + penopang |
| UZB | Uzbekistan | <https://en.wikipedia.org/wiki/Registan> | 39.6547, 66.9756 | 3 madrasah mengelilingi plaza + 2 menara tinggi + portal lengkung |
| VNM | Vietnam | <https://en.wikipedia.org/wiki/Ha_Long_Bay> | 20.9000, 107.2000 | Gugusan karst batu kapur (instanced rock) + bidang air |
| YEM | Yaman | <https://en.wikipedia.org/wiki/Sanaa> | 15.3483, 44.2064 | Rumah menara padat (instanced box) + ornamen frieze + menara masjid |

Catatan tabel:

- **YEM**: koordinat yang dikembalikan artikel `Sanaa` adalah pusat kota. Landmark yang dimaksud adalah Old City of Sana'a; geser pin ke old city sebelum final.
- **VNM**: `Ha Long Bay` adalah kawasan, bukan satu titik arsitektur; gunakan koordinat teluk dan model gugusan karst.
- **PSE**: Church of the Nativity berada di Bethlehem (Tepi Barat). Catatan wilayah harus netral dan mengikuti katalog proyek.
- **ISR/CYP/ARM/AZE/GEO/TUR**: pengelompokan kawasan di proyek ini memakai lima kawasan Asia (termasuk Asia Barat). Jangan mengubah klasifikasi tanpa keputusan produk.
- **3D**: semua bentuk di tabel adalah arahan prosedural, bukan model final. Jangan memakai model berlisensi tertutup atau menyalin geometri dari layanan peta komersial.

Saran produksi 3D (untuk lane P5):

1. Prototipe 8 landmark dulu (JPN, IDN, IND, KHM, TUR, ARE, UZB, SAU) untuk mengukur triangle count, draw call, dan FPS di perangkat rendah.
2. Satu landmark 200-1.500 triangle; gunakan `InstancedMesh` untuk elemen berulang (stupa, kolom, rumah, karst). Hindari tekstur besar; pakai material warna + vertex color.
3. Skala relatif dibuat konsisten dalam satu kategori (gedung vs gunung vs kawasan) dan diberi label "ilustrasi low-poly", bukan klaim pengukuran.
4. Interaksi: hover menampilkan nama; klik memilih negara dan membuka panel; tidak ada animasi berputar otomatis di default. Hormati `prefers-reduced-motion`.
5. Fallback: jika WebGL gagal atau utama tidak tersedia, tampilkan gambar/ikon datar; jangan blokir akses ke profil.
6. Verifikasi: pin harus jatuh di poligon negara yang sama di GeoJSON; test keyboard untuk memilih penanda; screenshot 375/768/1440.

---

## 7. Keterbatasan, risiko, dan langkah berikutnya

### 7.1 Yang belum teruji / tidak diketahui

- **Paritas isi 48 negara** belum diaudit di riset ini; klaim "48 negara setara" hanya sah setelah audit P1/P2 terhadap `assets/profiles/*.json` dan hasil isi baru.
- **Ketersediaan audio per negara** belum diuji satu per satu. Commons/Lingua Libre tidak merata; negara kecil atau tertutup bisa kesulitan. Perlu skrip pemeriksaan `audioUrl` + lisensi per berkas.
- **Efek retensi pada pengguna Sapa Asia** belum diuji. Angka Duolingo, Cepeda, Roediger, dan Lally adalah bukti eksternal; bukan bukti bahwa mekanik ini akan berhasil di konteks dashboard ini. PRD sudah menetapkan horizon observasi hari 120; tambahkan titik 180/365.
- **Koordinat landmark** berasal dari Wikipedia dan dibulatkan; beberapa artikel mengembalikan koordinat pusat kota atau kawasan. Perlu cross-check dengan GeoJSON dan OSM.
- **Sumber yang diblokir otomatis**: Britannica (403), Forvo (403), Smithsonian (403), Met (429), UNESCO terms (gagal), World Bank summary (403), beberapa situs NTO (403/timeout). Isi halaman-halaman itu belum diverifikasi langsung.
- **Status lisensi UNESCO** untuk setiap gambar harus dicek per halaman; disclaimer menyatakan banyak foto dilindungi dan foto non-UNESCO perlu izin.
- **Lisensi CC BY-SA**: riset ini bukan nasihat hukum. Sebelum distribusi, lakukan review lisensi untuk foto/audio yang diadaptasi (ShareAlike, atribusi, perubahan).
- **Isu politik dan nama wilayah**: PSE, ISR, CYP, ARM/AZE, GEO, TUR, dan perbatasan lain perlu keputusan editorial terpisah supaya tidak memihak; UN M49 memberi kerangka netral tetapi tidak menyelesaikan semua sengketa penamaan.

### 7.2 Risiko utama

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Konten 48 negara dikerjakan tanpa kontrak | Field beda-beda, UI pecah, audit gagal | Terapkan skema Bagian 4 + validator + status `partial` |
| Sumber dianggap bebas padahal lisensi per berkas | Takedown / pelanggaran hak cipta | Simpan metadata lisensi + review sebelum terbit; jangan pakai NC/ND |
| Landmark 3D terlalu berat | FPS turun, pengalaman buruk | Prototipe 8, triangle budget, instancing, LOD, fallback |
| Gamifikasi menekan pengguna | Pengguna kabur, kepercayaan turun | Soft streak, no reset, tanpa leaderboard publik, notifikasi opt-in |
| Data fakta cepat berubah | Panel menampilkan angka basi | `asOf` + tanggal akses + review tahunan; pisahkan fakta stabil vs dinamis |
| Wikipedia API rate limit | Pipeline berhenti / data setengah jadi | Backoff, cache, batch 5 detik, user-agent jelas (terbukti 429 saat paralel) |
| Situs resmi memblokir bot | Sumber tidak bisa diverifikasi otomatis | Catat status, verifikasi manual di browser, tautkan sumber |

### 7.3 Langkah optimal berikutnya (urut dampak)

1. **P2 (kontrak konten)**: adopsi skema Bagian 4, tambahkan validator Node untuk 48 `assets/profiles/*.json`: cek field wajib, jumlah item, `sourceUrl`, `license`, `asOf`, dan status `partial`.
2. **P3 (desain panel)**: buat blueprint 375/768/1440 dengan 3 lapis + tab; uji 4 state (loading, kosong, gagal, parsial), keyboard, reduced motion, dan nama negara panjang sebelum P6 mulai.
3. **P7 (isi konten)**: mulai dari 6 negara percontohan (sesuai `COUNTRY-PROFILE-PLAN.md`), lalu kelompok kawasan; isi 6 fakta, 3 tempat, 2 budaya, 3-5 frasa, 3 etika, 3 timeline, 5 kuis. Audit sumber per klaim.
4. **P5 (landmark 3D)**: pakai tabel Bagian 6 sebagai registry; prototipe 8; verifikasi pin di GeoJSON; ukur performa.
5. **F4 (retensi)**: implementasikan soft streak + antrean ulang (Bagian 2.3) dan log event; jangan iklankan "retensi 1 tahun" sebelum ada data 180/365 hari.
6. **P8 (verifikasi)**: screenshot 375/768/1440, nol console error, uji aksi tulis (simpan frasa, selesaikan kuis, stempel), bukan hanya GET halaman.

---

## 8. Daftar URL utama dan status verifikasi

### 8.1 Terverifikasi langsung `[L]`

- https://artsandculture.google.com/explore (redirect `/discover`)
- https://artsandculture.google.com/experiment/the-museum-of-the-world/zgGAGPpSNAynjg
- https://kids.nationalgeographic.com/geography/countries/article/japan
- https://www.nationalgeographic.com/travel/destination/japan
- https://www.lonelyplanet.com/destinations/japan
- https://www.atlasobscura.com/things-to-do/japan
- https://blog.duolingo.com/new-duolingo-home-screen-design/
- https://blog.duolingo.com/how-duolingo-streak-builds-habit/
- https://arxiv.org/abs/2203.16175
- https://thetruesize.com/
- https://en.wikipedia.org/wiki/Japan
- https://en.wikipedia.org/api/rest_v1/page/summary/Japan
- https://www.mediawiki.org/wiki/Wikimedia_APIs
- https://en.wikipedia.org/wiki/Wikipedia:Copyrights
- https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/en
- https://commons.wikimedia.org/wiki/Category:Audio_files_of_pronunciations_by_language
- https://en.wikivoyage.org/wiki/Japanese_phrasebook
- https://en.wikivoyage.org/wiki/Wikivoyage:Copyrights
- https://en.wiktionary.org/wiki/Wiktionary:Audio
- https://en.wiktionary.org/wiki/Category:Terms_with_audio_pronunciation_by_language
- https://commons.wikimedia.org/wiki/Commons:Lingua_Libre/About/en
- https://lingualibre.org/
- https://whc.unesco.org/en/list/
- https://whc.unesco.org/en/disclaimer
- https://www.cia.gov/stories/story/spotlighting-the-world-factbook-as-we-bid-a-fond-farewell/
- https://www.wikidata.org/wiki/Wikidata:Licensing
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation
- https://unstats.un.org/unsd/methodology/m49/
- https://www.openstreetmap.org/copyright
- https://mapcarta.com/
- https://mapcarta.com/About_Mapcarta
- https://www.geonames.org/
- https://glottolog.org/
- https://github.com/glottolog/glottolog-cldf
- https://www.ethnologue.com/general-terms-use/
- https://www.ethnologue.com/
- https://api.forvo.com/documentation/general-information
- https://www.naturalearthdata.com/
- https://www.naturalearthdata.com/about/terms-of-use/

### 8.2 Terindeks / tertaut tetapi tidak di-fetch langsung `[S]`

- https://www.britannica.com/place/Japan (403 Cloudflare)
- https://whc.unesco.org/en/licenses/6 (403 via curl; tertaut dari halaman disclaimer)
- https://datacatalog.worldbank.org/public-licenses
- https://data.worldbank.org/summary-terms-of-use
- https://psycnet.apa.org/record/2006-06233-002
- https://www.yorku.ca/ncepeda/publications/CPVWR2006.html
- https://doi.org/10.1111/j.1467-9280.2006.01693.x
- https://pubmed.ncbi.nlm.nih.gov/16507066/
- https://psycnet.apa.org/record/2010-22273-010
- https://pmc.ncbi.nlm.nih.gov/articles/PMC11641623/
- https://dl.acm.org/doi/10.1145/3491140.3528274
- https://ieeexplore.ieee.org/document/11346677
- https://blog.duolingo.com/friends-quests/
- https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals/
- https://commons.wikimedia.org/wiki/Help:Lingua_Libre/RecordWizard_manual
- https://forvo.com/license
- https://forvo.com/ (403)
- https://www.ethnologue.com/terms-use

### 8.3 Situs NTO dicek via curl 2026-12-25

- 200: japan.travel, indonesia.travel, vietnam.travel, english.visitkorea.or.kr, incredibleindia.org, tourism.gov.my, philippines.travel, tourism.gov.np, visitqatar.com, visitjordan.com, visitmaldives.com.
- 403 (bot block): tourismthailand.org, visitdubai.com.
- Timeout: sauditourism.sa.

### 8.4 Tidak terverifikasi `[G]`

- https://www.unesco.org/en/terms-use (fetch gagal)
- https://www.sauditourism.sa/en/ (timeout)
- https://www.si.edu/openaccess (403)
- https://www.metmuseum.org/about-the-met/policies-and-documents/open-access (429)
- https://data.worldbank.org/summary-terms-of-use (403 via webfetch)

---

## 9. Referensi cepat untuk lane lain

- **P2**: Bagian 3 (sumber + lisensi + atribusi), Bagian 4 (skema + jumlah item + checklist).
- **P3**: Bagian 1 (pola UI + 9 butir panel), Bagian 5 (ide interaktif + effort), Bagian 7 (risiko + next step).
- **P5**: Bagian 6 (48 landmark + koordinat + bentuk), Bagian 6 catatan produksi 3D.
- **P7**: Bagian 4 (kontrak kualitas) + Bagian 3 (sumber per jenis konten).
- **F4**: Bagian 2 (jadwal ulang, ritme, guardrail, metrik).

Status dokumen: `UNVERIFIED` untuk klaim bahwa desain ini sudah diuji ke pengguna; `PASS` untuk verifikasi URL yang ditandai `[L]` pada 2026-12-25; `FAIL` untuk URL yang ditandai `[G]`.