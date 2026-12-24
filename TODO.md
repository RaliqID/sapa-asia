# TODO — Sapa Asia · Landing interaktif

## Dashboard · Jurnal Ekspedisi

### Jelajah bebas dan pilihan bantuan

Semua 48 tujuan terbuka sejak awal. Onboarding menentukan saran dari Nara. Tahap belajar berlaku per topik di negara yang dipilih. Pengiriman fitur dilakukan satu per satu. [PRD](DASHBOARD-PRD.md) · [Roadmap](DASHBOARD-ROADMAP.md) · [Rencana teknis dan gerbang](DASHBOARD-PLAN.md)

- [x] F1 · PASS fungsional · Onboarding, pilihan bantuan, 48 tujuan, skip, pengaturan, serta pemulihan dari keadaan gagal telah diuji.
- [ ] F2 · PASS fungsional untuk 48 negara · INCOMPLETE untuk pemeriksaan editorial per klaim dan uji pengguna.
- [ ] F3 · INCOMPLETE · Tuntaskan Pahami dan Terapkan, dengan cakupan tiap negara yang terukur.
- [ ] F4 · INCOMPLETE · Verifikasi kalender, streak, XP, dan paspor sesuai aktivitas belajar.
- [ ] F5 · INCOMPLETE · Verifikasi ulasan berjeda dan ukur kunjungan kembali dari pengguna nyata.

| Verifikasi F1 | Status | Bukti |
| --- | --- | --- |
| Alur normal | PASS | Chromium 375, 768, dan 1440 px, 0 galat browser dan 0 permintaan gagal tak terduga. Uji daftar 48 negara, fokus, pilihan negara, pengaturan, serta kunjungan kembali. [Matriks](landing/evidence/dashboard-onboarding/final/matrix.json) |
| Pemulihan | PASS | Fallback WebGL pada 375 px. Katalog rusak dikenali dan pulih melalui Coba lagi. Gagal tulis preferensi menampilkan pesan dan pengguna tetap bisa lanjut. [WebGL mati](landing/evidence/dashboard-onboarding/no-webgl-final/matrix.json) · [Uji degradasi](landing/evidence/dashboard-onboarding/degraded-data/matrix.json) |
| Tes dan build | PASS | `node --test landing/test/*.test.mjs` 19 lulus. Build statis terisolasi memuat onboarding, 48 profil, 48 kartu, dan tiga ruang Jepang. |
| Audit dan perangkat | INCOMPLETE | UIslop strict HTML dan CSS masing-masing 0 temuan. Modul onboarding mendapat 94/100, 0 error dan 1 peringatan pada Aislop. Audit folder landing mendapat 54/100 dan 1 error. HP fisik belum diuji. |

Untuk mengulang uji onboarding, mulai preview dengan `node landing/preview.mjs`, lalu jalankan `node landing/qa/dashboard-onboarding-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` dengan Playwright lokal. Flag `SAPA_DASHBOARD_NO_WEBGL=1`, `SAPA_ONBOARDING_MALFORMED=1`, dan `SAPA_ONBOARDING_STORAGE_FAILURE=1` menguji keadaan gagal yang sengaja dibuat.

| Verifikasi F2 | Status | Bukti |
| --- | --- | --- |
| Cakupan bacaan | PASS | 48 paket HTTP 200, 192 topik, 264 URL rujukan teks dan 153 foto lokal berkredit. Profil publik dan aset tetap cocok dengan ISO3. [Inventaris aktual](landing/evidence/dashboard-basics/final/catalog-audit.json) |
| Browser | PASS | 375, 768, dan 1440 px, nol galat atau permintaan gagal di luar uji terkontrol. Seluruh 48 bacaan dibuka di browser. Periksa lompat topik, pemasukan fokus, dan kembali ke Atlas. [Matriks](landing/evidence/dashboard-basics/final/matrix.json) · [Tampilan HP](landing/evidence/dashboard-basics/final/375-bacaan.png) |
| Pemulihan dan regresi | PASS | Data parsial dengan tautan negara salah dipulihkan dari sumber, HTTP 503 bisa dicoba ulang, dan mode tanpa WebGL tetap dapat membaca. Regresi onboarding lulus pada 375 dan 1440 px. [WebGL mati](landing/evidence/dashboard-basics/no-webgl-final/matrix.json) |
| Tes dan build | PASS | `node --test landing/test/*.test.mjs` 22 lulus. Build statis menghasilkan 48 paket Dasar bersama profil dan gambar terkait. |
| Rujukan dan audit | INCOMPLETE | Sampel tempat dan frasa ditinjau di lima kawasan. Verifikasi per klaim dan frasa seluruh katalog, serta uji pengguna dan HP fisik, masih terbuka. UIslop strict HTML/CSS 0 temuan. Audit Aislop folder landing 55/100 dengan 1 error. |

Untuk mengulang uji Dasar, gunakan `node landing/qa/dashboard-basics-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` dengan Playwright lokal.

### Latihan satu situasi bersama Nara

**Coba satu situasi** membuka dialog setempat dari Atlas atau Quest. Pengguna memilih respons dan langsung melihat akibat dari pilihannya. Audio opsional membaca situasi atau frasa. **Ulangi yang keliru** memakai catatan di browser untuk akun dan negara tersebut. Jawaban tepat menghapus catatan terkait. Latihan ini memakai materi ekspedisi Jepang, Indonesia, dan Korea Selatan. Pilihan **Pilih tantangan lain** kembali ke menu latihan tanpa mengharuskan pengguna menyelesaikan soal.

Dasar desainnya adalah satu tindakan yang bisa segera dicoba, umpan balik setelah menjawab, dan pengulangan dari kesalahan yang tercatat. [Panduan praktik belajar IES](https://ies.ed.gov/ncee/wwc/PracticeGuide/1/Published) · [Latihan ulang Duolingo](https://blog.duolingo.com/guide-to-duolingo-practice-hub/)

| Pemeriksaan | Status | Bukti |
| --- | --- | --- |
| Satu situasi dan latihan ulang | PASS | Chromium 375, 768, dan 1440 px. Masuk melalui Akun Demo, buka situasi dari atlas, salah menjawab, muat ulang, ulangi soal, dan jawab tepat. XP tidak berubah. Tantangan tiga soal masih dapat dimulai. [Matriks browser](landing/evidence/nara-practice/release/matrix.json) · [Tangkapan HP](landing/evidence/nara-practice/release/375-quick-feedback.png) |
| Pencarian dan Quest | PASS | Pencarian memilih Indonesia dan Korea Selatan. Quest membuka situasi yang sesuai untuk masing-masing negara. Respons dialog tampil tanpa mengubah XP. [Log browser](landing/evidence/nara-practice/quest-destinations.json) |
| Atlas layar penuh pada HP | PASS | Saat masuk pada posisi gulir 140 px, tombol Kembali tampil di dalam viewport, menerima fokus, dan memulihkan posisi gulir saat keluar. [Log 375 px](landing/evidence/nara-practice/fullscreen.json) |
| Nara AI lokal | PASS pada uji terakhir | Klik **Minta saran AI** menghasilkan HTTP 200 dan saran tampil dalam 5,1 detik di dashboard 375 px. Riwayat sebelumnya mencatat 504 saat penyedia tidak selesai. [Uji browser](landing/evidence/nara-practice/coach-browser.json) · [Timeout sebelumnya](landing/evidence/dashboard-journal/live-coach.json) |
| Tes Node dan build statis | PASS | Delapan tes lulus. Build menghasilkan 48 profil, tiga ruang Jepang, dan memuat modul dashboard. Berkas lingkungan serta modul penyedia server tidak ikut paket. [Node](landing/evidence/nara-practice/node.txt) · [Build](landing/evidence/nara-practice/build.txt) |
| Audit dashboard | PASS untuk UI, FAILED untuk audit kode | UIslop mencatat 0 untuk HTML, CSS, dan modul ruang belajar. Aislop untuk folder landing mencatat 54/100 dengan satu error pada kata sandi akun contoh dan 128 peringatan. [Temuan kode](landing/evidence/nara-practice/audit-findings.txt) |
| Suara dan hasil belajar | UNVERIFIED | Chromium menguji kontrol dan permintaan pengucapan. Bunyi aktual, penggunaan perangkat fisik, dan pengaruh latihan terhadap daya ingat belum diukur. |

Header memakai menu tiga garis untuk membuka Atlas 3D, Quest, Meja Ekspedisi, Latihan Kilat, Paspor Asia, Tantangan Nara, dan Pemandu AI. Quest memakai progres per negara. Memilih negara yang memiliki misi di atlas juga memilihnya untuk ruang belajar.

Pada HP dan tablet, peta tampil di dalam halaman dengan enam pilihan kawasan. Tombol **Putar peta 3D** membuka tampilan penuh untuk rotasi dan zoom. Pencarian dan daftar kawasan tetap tersedia ketika WebGL gagal. Tantangan Nara menggunakan tiga keputusan dari materi tiap ekspedisi. Skor tantangan tidak mengubah XP misi.

Pemandu menyusun rencana lokal untuk 5, 10, atau 15 menit. Saat pengguna meminta saran AI, preview Node meneruskan konteks belajar yang terbatas ke TokenRouter. Kunci dibaca dari `.env` yang diabaikan Git atau dari lingkungan server. Build statis mendukung rencana lokal. Integrasi AI publik memerlukan backend dengan autentikasi, pembatasan permintaan, dan kuota.

### Reproduksi

- Mulai preview dengan `node landing/preview.mjs`. Buka rute `/dashboard` dan pilih **Akun Demo**.
- Jalankan `node --test landing/test/*.test.mjs` untuk tes Node.
- Jalankan `node landing/qa/dashboard-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` dengan Playwright lokal. `SAPA_DASHBOARD_EXPECT_AI=1` memeriksa respons penyedia langsung. `SAPA_DASHBOARD_NO_WEBGL=1` menguji tampilan poster.
- Jalankan `node landing/qa/nara-practice-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` untuk mengulang uji latihan singkat.

## 20 Desember 2026 · Landing dan perjalanan ke Jepang

[Preview lokal](http://127.0.0.1:14916/landing/) · [Panduan empat langkah](http://127.0.0.1:14916/landing/#cara-kerja) · [Panel Jepang](http://127.0.0.1:14916/landing/?negara=JPN#tujuan)

Jalankan `node landing/preview.mjs` dari proyek utama untuk memulai sesi baru. Gunakan URL yang dicetak server. Port 39845 pada bukti awal sudah diganti dengan 14916 setelah penambahan galeri.

| Area | Status | Hasil yang diperiksa |
| --- | --- | --- |
| Panorama dan petunjuk | PASS | Pembuka bisa dilewati. Panorama memuat arah ke atlas dan tiga pilihan tujuan bergambar. [Desktop](landing/evidence/2026-12-20-landing/verified/1440-desktop-hero.jpg) · [Tablet](landing/evidence/2026-12-20-landing/verified/768-tablet-hero.jpg) · [HP emulasi](landing/evidence/2026-12-20-landing/verified/375-mobile-hero.jpg) |
| Dari atlas ke Asakusa | PASS | Empat langkah dengan tombol, keyboard, tautan ke Jepang, latihan frasa dan contoh cap paspor. Langkah aktif bertahan saat kembali dari profil dan setelah memuat ulang. Uji audio memeriksa perubahan status pemutaran. [Panduan](landing/evidence/2026-12-20-landing/verified/1440-desktop-how-step2.jpg) · [Stempel](landing/evidence/2026-12-20-landing/verified/375-mobile-how-step4.jpg) · [Riwayat](landing/evidence/2026-12-20-landing/anchor/history.json) |
| Pencarian | PASS | Pilihkan negara mengikuti kueri dan kawasan aktif. Pilihan berikutnya berbeda bila tersedia. Hasil kosong menonaktifkan tombol. Katalog tetap bisa dipakai ketika indeks profil lambat. [Uji sentuh](landing/evidence/2026-12-20-landing/discovery/375-discovery.json) · [Fokus tanpa WebGL](landing/evidence/2026-12-20-landing/discovery/375-webgl-fallback-focus.json) |
| Peta dan meja | PASS | Jepang dipilih di permukaan atlas, profil merespons HTTP 200, dan tautan kembali memulihkan panel Jepang. Lima kawasan dapat dipilih. Jurnal, Peta Misi, dan Paspor merespons di meja 3D dan pada tampilan cadangan. [Atlas](landing/evidence/2026-12-20-landing/atlas/atlas-matrix.json) · [Batas Jepang](landing/evidence/2026-12-20-landing/atlas/desktop-hover.png) · [Meja pada HP](landing/evidence/2026-12-20-landing/verified/375-mobile-meja.jpg) · [Model terlambat](landing/evidence/2026-12-19-landing/late-stamp.txt) |
| Regresi gulir dan foto kawasan | PASS | [Uji awal gagal](landing/evidence/2026-12-20-landing/final/matrix.json) pada tautan atlas di tablet dan dua foto Asia Selatan. Setelah perbaikan, selisih tujuan gulir maksimal 1 px. Respons lambat tidak menimpa kawasan aktif dan foto yang gagal bisa dimuat ulang. [Uji foto](landing/evidence/2026-12-20-landing/regions/gallery-race-and-failure.txt) · [Uji ulang browser](landing/evidence/2026-12-20-landing/verified/matrix.json) |
| Titik uji pada atlas | PASS | Uji awal di 375 px tidak menemukan tebing. Pencarian diperluas ke lima arah dengan interval 1 px. Titik yang benar-benar mengenai sisi tebing di bawah ambang −0,15 tidak memilih negara. [Uji awal](landing/evidence/2026-12-20-landing/mesh/375.log) · [Desktop](landing/evidence/2026-12-20-landing/mesh-verified/1440-browser.json) · [Tablet](landing/evidence/2026-12-20-landing/mesh-verified/768-browser.json) |
| Galeri panel negara | PASS | Semua panel menerima empat foto dari profil masing-masing. Di Chromium 375, 768 dan 1440 px, keempat foto Jepang cocok dengan keterangan dan lisensinya. Geser pada HP emulasi, tombol 44 px, panah keyboard, pergantian ke Bhutan, foto gagal dan respons terlambat diuji. [Matriks galeri](landing/evidence/2026-12-20-landing/gallery/matrix.json) · [HP](landing/evidence/2026-12-20-landing/gallery/375-country-gallery.jpg) · [Tablet](landing/evidence/2026-12-20-landing/gallery/768-country-gallery.jpg) · [Desktop](landing/evidence/2026-12-20-landing/gallery/1440-country-gallery.jpg) |
| Regresi setelah integrasi galeri | PASS | Enam skenario Chromium lulus, termasuk gerakan minimal, panduan tanpa JavaScript, dan kontrol tanpa WebGL. Nol galat tak terduga. Saat WebGL sengaja dimatikan, Three.js mencatat enam pesan kegagalan pembuatan konteks. [Matriks](landing/evidence/2026-12-20-landing/integrated/matrix.json) |
| Data dan build | PASS | Lima tes Node lulus. Ada 48 profil HTTP 200, 48 slug unik, dan 192 foto dengan metadata yang cocok. Build statis di direktori sementara menghasilkan 48 HTML dan 48 kartu JSON berisi masing-masing empat foto. [Log Node](landing/evidence/2026-12-20-landing/node.txt) · [Log build](landing/evidence/2026-12-20-landing/static-build.txt) |
| Audit UI | PASS | UIslop mencatat 0 untuk CSS dan 15 untuk HTML. Satu temuan berasal dari URL sumber NASA. [Skor](landing/evidence/2026-12-20-landing/audit.json) |
| Audit kode landing | FAILED | Aislop mencatat 60/100, di bawah gerbang 70. Ada peringatan kompleksitas dan satu temuan pada kata sandi akun contoh di `landing/auth.mjs:23`. Modul autentikasi tidak berubah. |
| Perangkat fisik | UNVERIFIED | Pengujian menggunakan Chromium 159 dengan input sentuh emulasi. Safari, pembaca layar, pelafalan suara aktual, dan perangkat fisik belum diuji. |

### Verifikasi terakhir pada atlas

**PASS** — Ketukan Singapura setelah menggeser layar sempat [gagal di 375 px](landing/evidence/2026-12-20-landing/mesh-verified/375-browser.json). Browser mengirim peristiwa sentuh tanpa klik lanjutan. Pin kini mengecek akhir ketukan, jarak gerak, dan tombol di bawah jari. Tombol tetap menerima klik mouse dan keyboard.

Ketiga pengujian mencatat masing-masing 21 pemeriksaan, nol galat konsol, nol permintaan gagal, serta lebar dokumen yang sesuai layar. Pengujian mencakup batas Jepang, profil dan perjalanan kembali, perbatasan China–Mongolia, laut, tebing, geser, gulir, dan pin Singapura. [375 px](landing/evidence/2026-12-20-landing/pin/375-browser.json) · [768 px](landing/evidence/2026-12-20-landing/pin/768-browser.json) · [1440 px](landing/evidence/2026-12-20-landing/pin/1440-browser.json) · [Galeri lima kawasan](landing/evidence/2026-12-20-landing/region-settled/1440-desktop-kawasan.jpg) · [48 rute dan satu HTTP 404](landing/evidence/2026-12-20-landing/profile-routes.json)

**INCOMPLETE** — Saat berganti dari sentuhan dan keyboard ke mouse pada lebar 375 px, Playwright sempat gagal mengeklik pin yang masih bergerak saat kamera kembali. [Percobaan awal](landing/evidence/2026-12-20-landing/pin/375-mixed-pointer.txt) · [Uji ulang setelah posisi pin stabil](landing/evidence/2026-12-20-landing/pin/375-settled.txt). Ketukan, Enter, dan klik setelah kamera berhenti masing-masing membuka satu panel. Ketukan yang dibatalkan serta geseran pada pin tidak membuka panel.

Prioritas berikutnya adalah meninjau autentikasi contoh sebelum rilis, mengurangi kompleksitas modul interaksi, lalu memeriksa sentuhan dan suara pada Safari di iPhone fisik.

### Reproduksi pada proyek utama

Jalankan `node --test landing/test/*.test.mjs` dan `node scripts/build-static.mjs`. Untuk pengujian browser, gunakan Playwright lokal atau arahkan `SAPA_PLAYWRIGHT` ke modul Playwright. Isi `$url` dengan URL landing yang dicetak preview. Perintah berikut menyimpan bukti ke folder baru.

```powershell
$bukti = Join-Path $env:TEMP ('sapa-qa-' + [guid]::NewGuid())
node landing/qa/landing-browser.mjs $url "$bukti/landing"
node landing/qa/country-gallery-browser.mjs $url "$bukti/gallery"
foreach ($lebar in 375,768,1440) { node landing/qa/atlas-browser.mjs $url "$bukti/atlas" $lebar }
```

Sertakan `landing/media/expedition-atlas.webp` dan dua skrip QA baru saat menyiapkan commit. Gerbang `scripts/verify.ps1` belum tersedia. Belum ada commit, push, atau deploy untuk revisi ini.

### Catatan sebelum revisi landing

Pembaruan 17 Desember 2026. Katalog negara **PASS**, dengan **48 profil lengkap, 0 parsial, 48 penanda bersumber, dan 192 foto unik**. [Konsep visual](PLAN.md#konsep-lomba--dari-langit-ke-meja-nara) · [Roadmap profil](COUNTRY-PROFILE-PLAN.md)

Jalankan `node landing/preview.mjs` dari folder proyek utama untuk menyalakan kembali preview. Gunakan URL loopback yang dicetak Node.

| Tahap | Status | Bukti dari proyek utama |
| --- | --- | --- |
| R0 Runtime | PASS | Preview dari proyek utama dengan Node v24.18.0. Landing dan profil Jepang merespons HTTP 200 pada port 51807. [Log browser terbaru](landing/evidence/2026-12-10-story-map/atlas-route/browser-matrix.json) |
| R1 Atlas dan fokus | PASS | Pada 1440 dan 768 px, mouse pada Jepang menampilkan label dan batas amber. Pada 375 px, ketuk mesh membuka panel. Profil Jepang mengembalikan pilihan JPN. Uji India/Nepal, kepulauan, laut, tebing, pin Singapura, drag, swipe, Escape, dan pencarian dengan keyboard juga lulus. [Bukti desktop](landing/evidence/qa-ios-main/atlas/1440-browser.json) · [HP emulasi](landing/evidence/qa-ios-main/atlas/375-browser.json) · [Uji label dan navigasi keyboard](landing/evidence/qa-ios-main/atlas-canvas-label-final.json) |
| R2 Data dan rute profil | PASS | 48 ID katalog dan GeoJSON, 48 slug unik, 48 profil HTTP 200 dengan identitas yang cocok, dan satu rute asing HTTP 404. Cakupan editorial tercatat di P2 dan P3. [Daftar rute](landing/evidence/2026-12-10-story-map/profile-routes-final.json) |
| R3 Meja Ekspedisi dan Nara | PASS | Jurnal, latihan, dialog, Peta Misi, Paspor, fokus tur, dan persistensi tombol Oke lulus pada 375, 768, dan 1440 px. Kontrol meja juga lulus pada 375 px dengan WebGL dimatikan. Model GLB termuat pada mode normal. [375 px](landing/evidence/2026-12-10-story-map/expedition/375-normal-journey.json) · [768 px](landing/evidence/2026-12-10-story-map/expedition/768-normal-journey.json) · [1440 px](landing/evidence/2026-12-10-story-map/expedition/1440-normal-journey.json) · [Tanpa WebGL](landing/evidence/2026-12-10-story-map/expedition/375-webgl-disabled-journey.json) · [Provenans Blender](assets/reports/expedition-validation.json) |
| R4 Integrasi dan QA | PASS | 57 SHA-256 cocok, konflik tujuan 0. Empat suite Node lulus, exit 0. Chromium 375/768/1440 tidak menunjukkan overflow horizontal, galat konsol aplikasi, atau permintaan gagal pada jalur normal. [Manifest](landing/evidence/2026-12-05-ios-runtime/integration-manifest.json) · [Hasil perintah QA](landing/evidence/qa-ios-main/exit-codes.txt) · [Log Node](landing/evidence/2026-12-05-ios-runtime/main-node-check.txt) |

### Revisi visual lomba

| Tugas | Status | Bukti |
| --- | --- | --- |
| Cerita atlas dan gerak kamera | PASS | Panorama, Himalaya, dan atlas memiliki teks penjelas dan tahapan kamera yang sinkron. Kamera merespons pointer ringan di panorama, lalu menetap untuk pemilihan. [Video browser](landing/evidence/qa-ios-main/competition/1440-landing-flow.webm) · [Relief pada HP](landing/evidence/qa-ios/independent-main/375-relief.png) |
| Meja dan lima kartu | PASS | Instrument Serif dan DM Sans dimuat secara lokal. Foto Asakusa, Nara, peta dari render model, dan stempel memberi tiap kartu materi berbeda. [Kartu](landing/evidence/qa-ios/independent-main/1440-five-cards.png) · [Fokus Paspor di HP](landing/evidence/qa-ios-main/375-keyboard-passport.png) |
| Keadaan memuat, kosong, gagal, dan parsial | PASS | Katalog dan tekstur tertunda, pencarian kosong, galat aset atlas, profil Afganistan yang parsial, serta WebGL nonaktif diuji. [Pemuatan](landing/evidence/2026-12-10-story-map/expedition/375-loading-journey.json) · [Galat aset](landing/evidence/2026-12-10-story-map/expedition/375-asset-failure-journey.json) · [Profil parsial](landing/evidence/2026-12-10-story-map/expedition/375-normal-profile-partial.png) |
| Preferensi gerakan minimal | PASS | Tiga sudut kamera tetap diuji pada putaran ini. Bukti sebelumnya mencatat durasi dan jeda transisi teks 0 detik. [Uji kamera](landing/evidence/2026-12-10-story-map/expedition/375-reduced-journey.json) · [Uji transisi teks](landing/evidence/qa-ios-main/competition-patched/mcp-caption-computed.json) |
| Optimasi runtime | PASS | Kompresi GeoJSON 2.609.779 → 958.815 byte, turun 63,26% dengan isi identik setelah dekompresi. Atlas mencatat 56 → 0 panggilan gambar untuk skenario gulir saat atlas di luar layar. [Log Node](landing/evidence/2026-12-05-ios-runtime/main-node-check.txt) · [Gulir saat atlas di luar layar](landing/evidence/frontend-r1/offscreen-atlas.txt) |

### Audit dan batasan

- Aislop mencatat skor kualitas 84/100, ambang bawaan 70, dan 0 error. UIslop mencatat 15/100 pada token dalam URL kredit NASA. [Audit kode](landing/evidence/2026-12-05-ios-runtime/aislop-main.json) · [Audit UI](landing/evidence/2026-12-05-ios-runtime/uislop-main.json)
- `scripts/verify.ps1` absen. Empat suite Node dan tiga rangkaian QA Chromium dijalankan dari proyek utama. Perangkat fisik tidak terdeteksi oleh `adb devices -l`. Safari iPhone dan target pencarian tiga detik pada Android melalui 4G tetap UNVERIFIED.
- Percobaan awal pelacakan proses menggunakan jalur Windows mentah sehingga Node mengembalikan `ERR_UNSUPPORTED_ESM_URL_SCHEME`. Percobaan berikutnya menggunakan URL berkas dan menghasilkan HTTP 200. [Log kegagalan](landing/evidence/2026-12-05-ios-runtime/main-preview-preload-path-failure.txt)
- Staging dipertahankan di `C:/Users/raso8/AppData/Local/Temp/Sapa-Asia-review-cR9FQf`. Screenshot dari 2–3 Desember merekam versi yang lebih awal.
- Prioritas berikutnya. Uji sentuhan dan waktu bingkai pada Safari iPhone fisik. Setelah itu, pertajam tekstur pada sudut dekat Himalaya dengan uji ukuran aset dan waktu muat.

### Profil negara · 10 Desember 2026

| Tahap | Status | Bukti |
| --- | --- | --- |
| P0 Standar dan rencana | PASS | Kontrak profil, foto, sumber, alur panel, dan gerbang terbit tercatat di [COUNTRY-PROFILE-PLAN.md](COUNTRY-PROFILE-PLAN.md). |
| P1 Alur atlas ke profil | PASS | Hover memberi label dan batas Jepang. Klik atau ketuk membuka panel dengan foto dan ringkasan. Kembali memulihkan JPN dan Escape menutup panel. [Chromium 375/768/1440](landing/evidence/2026-12-10-story-map/atlas-route/browser-matrix.json) |
| P2 Profil editorial | PASS | Jepang, Indonesia, Turki, Singapura, Yordania, dan Korea Selatan memenuhi gerbang editorial dengan masing-masing empat foto bersumber dan berlisensi. [Pemeriksaan profil dan foto di Chromium](landing/evidence/2026-12-10-story-maps/independent-browser/independent-browser-map.json) |
| P2 Penanda lokasi | PASS | Enam peta menampilkan tempat yang dibahas dan tautan koordinat. Titik harus jatuh dalam batas negara atlas. JavaScript, konteks SVG, fokus keyboard dan label diperiksa. Profil tanpa lokasi yang valid menampilkan titik acuan katalog. [Bukti peta Borobudur](landing/evidence/2026-12-10-story-maps/independent-browser/IDN-375-map.png) |
| P3 Katalog | INCOMPLETE | Enam profil lengkap, 42 profil parsial berisi identitas dan peta atlas. [Status seluruh rute](landing/evidence/2026-12-10-story-map/profile-routes-final.json) |
| P4 Regresi | PASS untuk kandidat lokal | Empat suite Node lulus. Seluruh 48 respons JSON panel dan 24 foto cocok dengan profil. Chromium memeriksa dekode foto, lebar, fokus, dan alur normal tanpa galat konsol atau permintaan gagal. [Log Node](landing/evidence/2026-12-10-story-map/node-live-final.txt) · [Bukti browser](landing/evidence/2026-12-10-story-map/playwright-map.json) |

- Siluet negara berpindah ke samping judul agar foto panel utuh. Keadaan memuat, parsial, dan galat sengaja diuji pada 375×600, dengan tombol profil tetap terjangkau. [Bukti panel](landing/evidence/2026-12-07-atlas-editorial/responsive.json)
- Foto yang relevan ditempatkan sesudah teks bab. Tombol Baca cerita memindahkan fokus ke bab pertama. Pengujian gerak minimal mencatat durasi transisi nol. [Uji layout](landing/evidence/2026-12-07-editorial/profile-editorial-viewports.json)
- Status lengkap memerlukan tiga fakta berbeda dengan sumber, tiga bab, frasa terstruktur, dan empat foto dari sumber asal yang berbeda. Pengujian rilis memeriksa foto aktual lewat HTTP dan browser. [Tes gerbang editorial](landing/evidence/2026-12-07-editorial/profile-readiness-case.json)
- 15 foto WebP diekspor ulang dari berkas sumber yang sudah disimpan. Ukuran dan dimensi diperiksa. Foto pembuka WebP yang diperbarui dibatasi 180 KB, foto lanjutan 125 KB. [Pengukuran per foto](landing/evidence/2026-12-07-editorial-sources/photo-fidelity.json)
- Delapan foto baru dinilai dari gambar dan metadata sebelum dipasang. Ukuran, sumber, dan lisensi tercatat. [Singapura](landing/evidence/2026-12-10-story-maps/singapore-photo.json) · [Yordania dan Korea Selatan](landing/evidence/2026-12-10-story-maps/editorial-media.json)
- Uji awal lokasi gagal karena penanda cerita belum dirender. Review berikutnya menemukan fallback khusus Jepang untuk koordinat kosong. Renderer kini memakai titik katalog untuk seluruh lokasi yang ditolak. [Uji awal](landing/evidence/2026-12-10-story-map/node-baseline-red.txt)
- Pada uji sentuh 375 px, browser mengarahkan klik ke dialog Nara yang baru dibuka dan memindahkan fokus dari Lanjut ke dialog. Tur kini menunggu klik setelah ketukan yang valid. Chromium mengonfirmasi fokus Lanjut untuk sentuh, mouse, dan keyboard. [Rekaman sebelum](landing/evidence/2026-12-10-story-map/expedition/nara-focus-red.json) · [Rekaman sesudah](landing/evidence/2026-12-10-story-map/expedition/nara-focus-green.json)
- Aislop 82/100 pada skala kualitas dengan 0 error. UIslop 15/100 dari judul pada kredit NASA. Gerbang `scripts/verify.ps1` BLOCKED karena berkas absen. Safari iPhone fisik serta waktu muat di jaringan seluler masih UNVERIFIED. [Audit terbaru](landing/evidence/2026-12-10-story-maps/audits.json)
- Prioritas berikutnya adalah kurasi Asia Tenggara per negara. Mulai dari Malaysia, Thailand, dan Vietnam untuk memperluas demo kawasan dengan standar sumber dan empat foto yang sama.

### Susunan profil negara · 11 Desember 2026

| Tugas | Status | Bukti |
| --- | --- | --- |
| Profil lengkap | PASS | Peta dan fakta dikelompokkan sebelum cerita. Di desktop, foto bab berdampingan dengan teks dan satu foto galeri dapat berbagi baris dengan tautan kawasan. Di Jepang 1440 px, kolom kosong sepanjang 1.129 px hilang, lebar area cerita naik dari 727 ke 1.259 px, dan tinggi halaman turun dari 3.681 ke 3.271 px. [Sebelum](landing/evidence/2026-12-11-profile-layout/qa/before/jepang-1440.png) · [Sesudah](landing/evidence/2026-12-11-profile-layout/qa/after/jepang-1440.png) |
| Profil parsial | PASS | Nama, status konten, peta, dan tautan kawasan tersusun tanpa slot foto kosong. Profil Afganistan 375 px turun dari 1.192 ke 960 px. [Sebelum](landing/evidence/2026-12-11-profile-layout/qa/before/afganistan-375.png) · [Sesudah](landing/evidence/2026-12-11-profile-layout/qa/after/afganistan-375.png) |
| Browser responsif | PASS | Enam profil lengkap dan Afganistan diuji pada 375/768/1440 px. Korea Selatan dan Uni Emirat Arab ditambahkan pada 320 px. Foto, kredit, fokus keyboard, dan keadaan galat diuji. Jepang dibuka langsung dari mesh lalu kembali ke pilihan yang sama. [Matriks profil](landing/evidence/2026-12-11-profile-layout/qa/after/matrix.json) · [Alur Jepang](landing/evidence/2026-12-11-profile-layout/qa/after/atlas-return/browser-matrix.json) · [Keadaan gagal](landing/evidence/2026-12-11-profile-layout/qa/after/failure-states.json) |
| Runtime dan data | PASS | `node landing/preview.mjs` dan `node --test landing/test/*.test.mjs` dijalankan dari proyek utama. Empat suite lulus, exit 0. Seluruh 48 profil HTTP 200. Rute asing HTTP 404. Enam profil lengkap, 42 parsial, dan 24 foto lolos tes HTTP. [Log Node](landing/evidence/2026-12-11-profile-layout/node-tests.txt) · [Hasil rute](landing/evidence/2026-12-11-profile-layout/profile-routes.json) |
| Audit dan batasan | PASS untuk audit statis | Aislop kualitas 82/100 dan 0 error. UIslop stylesheet profil 0/100 pada mode ketat. Gerbang `scripts/verify.ps1` BLOCKED karena berkas absen. Safari iPhone fisik masih UNVERIFIED. [Audit](landing/evidence/2026-12-11-profile-layout/audits.json) |

- Halaman lebih ringkas secara keseluruhan. Peta dan fakta membuat awal cerita Jepang bergeser ke bawah pada tablet dan desktop. Pintasan Baca cerita tetap langsung memindahkan fokus ke bab pertama. [Perbandingan tinggi](landing/evidence/2026-12-11-profile-layout/qa/comparison.json)
- Review menguji dua dan tiga foto di satu bab dengan data uji sementara. Foto berjajar di layar lebar dan tersusun satu kolom pada 375 px. Latar di bawah footer profil pendek kini meneruskan warna footer sampai ujung layar.
- Uji awal ke port 51807 ditolak karena preview lama sudah berhenti. Preview baru dijalankan dari proyek utama. Browser MCP sempat terkunci, lalu bukti visual diambil dengan Chromium melalui Playwright. [Catatan pemulihan browser](landing/evidence/2026-12-11-profile-layout/qa/tool-recovery.txt)

### Profil negara per kawasan · 12 Desember 2026

| Kawasan | Lengkap | Parsial | Profil lengkap |
| --- | ---: | ---: | --- |
| Asia Timur | 2/5 | 3 | Jepang dan Korea Selatan |
| Asia Tenggara | 5/11 | 6 | Indonesia, Singapura, Malaysia, Thailand, dan Vietnam |
| Asia Selatan | 1/9 | 8 | India |
| Asia Tengah | 1/5 | 4 | Uzbekistan |
| Asia Barat | 2/18 | 16 | Yordania dan Turki |

- **PASS** untuk lima profil tambahan. Malaysia, Thailand, Vietnam, India, dan Uzbekistan memiliki tiga fakta, tiga bab, penanda bersumber, serta masing-masing empat foto dengan kredit dan lisensi. [Keadaan 48 rute](landing/evidence/2026-12-12-asia/profile-routes.json) · [Cakupan per kawasan dan hash 20 foto baru](landing/evidence/2026-12-12-asia/region-coverage.json)
- **PASS** untuk `node --test landing/test/*.test.mjs`, empat suite dan exit 0. Semua 48 profil HTTP 200, rute asing HTTP 404, 44 foto termuat lewat HTTP. [Log Node](landing/evidence/2026-12-12-asia/node-live.txt)
- **PASS** untuk 24 uji profil pada Chromium di 375, 768, dan 1440 px dengan foto terdekode, fokus keyboard, serta nol overflow atau galat alur normal. Pilih Thailand, India, dan Uzbekistan langsung pada mesh, buka profil, lalu kembali ke ID yang sama. [Matriks profil](landing/evidence/2026-12-12-asia/browser/matrix.json) · [Matriks atlas](landing/evidence/2026-12-12-asia/atlas/browser-matrix.json)
- **PASS** untuk audit statis landing. Aislop mencatat kualitas 82/100 dan 0 error. UIslop mencatat 15/100 pada URL kredit NASA. Gerbang `scripts/verify.ps1` **BLOCKED** karena berkas absen. Safari iPhone fisik **UNVERIFIED**. [Audit](landing/evidence/2026-12-12-asia/audits.json)
- Sesi 11 Desember berhenti sebelum penulisan tiga profil Asia Tenggara. Kandidat foto diteruskan dari berkas yang sudah ada. Sebagian sumber unduhan menolak HTTP 429 dan diambil dari turunan resmi atau sumber asli fotografer. URL preview lama port 37048 menolak koneksi pada 12 Desember. Preview baru berjalan melalui `node landing/preview.mjs` di port 1397. [Sumber Malaysia](landing/evidence/2026-12-12-asia/malaysia/sources.json) · [Sumber Thailand](landing/evidence/2026-12-12-asia/thailand/photos.json) · [Sumber Vietnam](landing/evidence/2026-12-12-asia/vietnam/provenance.json)
- Review independen memeriksa sumber dan lisensi. Kredit foto Hội An mempertahankan atribusi fotografer, sedangkan keterangan lokasinya memakai nama jembatan. Tautan fakta Vietnam yang mengembalikan HTTP 502 diganti dengan publikasi resmi yang aktif. Sapaan Uzbek memakai ejaan yang tercantum di panduan Samarkand.
- **INCOMPLETE** untuk 37 profil parsial. Prioritas berikutnya adalah menuntaskan pasangan Nepal di Asia Selatan dan Kazakhstan di Asia Tengah sambil memperluas Asia Barat, yang masih memiliki 16 profil parsial. Rincian negara tersisa tercatat pada laporan kawasan.

### Penyelesaian katalog 48 profil · 14 Desember 2026

- Baseline preview baru mencatat **11 lengkap**, 37 parsial, dan 44 foto. Percobaan memakai port 1397 ditolak dan server proyek utama dibuka kembali di port 46401. [Baseline Node](landing/evidence/2026-12-14-profiles/node-before.txt)
- **PASS** untuk China, Filipina, Oman, Armenia, Nepal, dan Kazakhstan. Empat suite Node mencatat **17 lengkap**, 31 parsial, 68 foto, dan satu rute asing HTTP 404. Keenam profil baru lulus 18 kasus Chromium pada 375, 768, dan 1440 px dengan foto terdekode, navigasi keyboard, serta nol overflow atau galat alur normal. [Log Node](landing/evidence/2026-12-14-profiles/node-checkpoint-17.txt) · [Matriks browser](landing/evidence/2026-12-14-profiles/first-six-browser/matrix.json)
- Pemeriksaan saat penulisan paralel menemukan satu foto China sempat merespons HTTP 404. Keempat foto ditulis dan seluruh suite lulus pada pemeriksaan berikutnya. Simpan foto pada jalur akhir terlebih dahulu, lalu simpan rekaman JSON yang merujuknya.
- Target **48 profil lengkap dan 192 foto** masih aktif. Jumlah lengkap berasal dari respons profil dan pengujian aset. Daftar negara yang selesai dan yang parsial tersedia di laporan rute. [Hasil per rute](landing/evidence/2026-12-14-profiles/profile-routes-checkpoint-17.json)

#### Uji ulang dan perbaikan data

- Preview port 46401 berhenti. Preview dari proyek utama kembali berjalan pada port 62384. Uji pertama menemukan titik Kato Paphos di luar bentuk pesisir GeoJSON dan satu foto Bangladesh tidak ditampilkan karena tautan lisensi memakai HTTP. [Log tes awal](landing/evidence/2026-12-14-profiles/node-resumed.txt)
- Titik Siprus kini menunjuk Suaka Afrodit di Kouklia, komponen Palaipaphos pada situs UNESCO yang sama. Tautan lisensi foto Bangladesh kini memakai HTTPS dengan lisensi yang sama. Uji 375/768/1440 px berhasil mendekode semua foto Bangladesh, Brunei Darussalam, Korea Utara, dan Iran. [Peta UNESCO Paphos](https://whc.unesco.org/en/list/79/maps) · [Uji browser](landing/evidence/2026-12-14-profiles/browser-fixes-and-resume.json)
- **PASS** pada hitungan **32 lengkap**, 16 parsial, 128 foto, 48 rute HTTP 200 dan satu 404. Empat suite Node exit 0. [Log Node](landing/evidence/2026-12-14-profiles/node-checkpoint-32.txt) · [Rincian per negara](landing/evidence/2026-12-14-profiles/profile-routes-checkpoint-32.json)

### Penutupan katalog · 17 Desember 2026

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Cakupan editorial | PASS | 48 lengkap, 0 parsial, 48 penanda di poligon yang tepat, 192 foto unik. Seluruh negara setiap kawasan tercakup. [Laporan kawasan dan hash](landing/evidence/2026-12-17-release/region-coverage-final.json) |
| Runtime dan HTTP | PASS | Preview proyek utama berjalan melalui `node landing/preview.mjs`. Empat suite pada `node --test landing/test/*.test.mjs` keluar dengan kode 0. Ada 48 rute HTTP 200, padanan 48 panel atlas, dan HTTP 404 untuk rute asing. Tes profil mengharuskan seluruh negara lengkap dengan penanda bersumber. [Log Node](landing/evidence/2026-12-17-release/node-final.txt) · [Laporan rute](landing/evidence/2026-12-17-release/profile-routes-final.json) |
| Browser | PASS | Chromium 159.0.8154.6 memeriksa 144 kombinasi profil pada 375, 768, dan 1440 px. Sebanyak 576 dekode berasal dari 192 foto unik. Tidak ada overflow horizontal, galat konsol atau halaman, permintaan gagal, atau respons HTTP gagal pada alur normal. [Matriks browser](landing/evidence/2026-12-17-release/browser-final.json) |
| Jepang dari atlas | PASS | Uji ulang dari mesh pada 1440 dan 768 px menampilkan nama saat hover. Screenshot memperlihatkan batas Jepang. Klik atau tap membuka panel, profil memuat empat foto, dan tautan kembali membuka panel Jepang. Tap diuji pada 375 px dengan emulasi sentuh. [Matriks](landing/evidence/2026-12-17-release/japan-mesh/browser-matrix.json) · [Batas saat hover](landing/evidence/2026-12-17-release/japan-mesh/1440-hover.png) · [Panel](landing/evidence/2026-12-17-release/japan-mesh/768-preview.png) · [Profil](landing/evidence/2026-12-17-release/japan-mesh/375-profile.png) |
| Judul responsif | PASS | Turkmenistan memakai varian judul ringkas. Uji 48 judul pada 10 lebar menghasilkan nol kata terpotong di tengah. [Pengukuran judul](landing/evidence/2026-12-16-catalog/title-layout/after.json) · [Turkmenistan 768 px](landing/evidence/2026-12-16-catalog/title-layout/after-turkmenistan-768.png) |
| Atlas dan Meja Ekspedisi | PASS | Pilih Pakistan dan Turkmenistan dengan mouse serta Yaman dengan sentuh emulasi, lalu kembali ke ID yang sama. Jurnal, Peta Misi, Paspor, dan poster fallback diuji. Profil parsial juga diuji dari renderer asli dengan data editorial yang disengaja absen. [Alur mesh](landing/evidence/2026-12-16-catalog/atlas-qa/final-profile-mesh/browser-matrix.json) · [Meja di 375 px](landing/evidence/2026-12-16-catalog/journey/after/375-normal-journey.json) · [Fallback WebGL](landing/evidence/2026-12-16-catalog/atlas-qa/375-webgl-disabled-journey.json) · [Profil parsial](landing/evidence/2026-12-16-catalog/journey/partial-fixture/partial-fixture.json) |
| Audit statis | PASS | Aislop kualitas 82/100 dengan 0 error dan UIslop 15/100 pada URL kredit NASA. [Audit](landing/evidence/2026-12-17-release/audits.json) |

- Review akhir menyelaraskan konteks sapaan Turkmenistan, tingkat kepastian atribusi thob Betlehem, keterangan domain publik citra Kuwait, dan rujukan Pakistan serta Yaman. [Peace Corps](https://files.peacecorps.gov/multimedia/audio/languagelessons/turkmenistan/TK_Turkmen_Language_Lessons.pdf#page=4) · [The Met](https://www.metmuseum.org/art/collection/search/86125) · [Citra Failaka](https://commons.wikimedia.org/wiki/File:Failaka_Island,_Kuwait_(ASTER).jpg#Licensing) · [UNESCO Lahore](https://whc.unesco.org/en/list/171/) · [Konstitusi Yaman, UNODC](https://sherloc.unodc.org/cld/uploads/res/document/a/Constitution_of_The_Republic_of_Yemen_2001.pdf#page=2)
- Uji lama Meja Ekspedisi gagal karena masih mengharapkan Afganistan parsial. Uji terbaru memeriksa Afganistan lengkap dan empat foto terdekode. Pemeriksaan status parsial dipindahkan ke data uji terisolasi. [Sebelum](landing/evidence/2026-12-16-catalog/journey/before/journey.log) · [Sesudah](landing/evidence/2026-12-16-catalog/journey/after/journey.log)
- Safari iPhone fisik masih **UNVERIFIED**. `scripts/verify.ps1` belum tersedia. Laporan ukuran mencatat dua foto lama di atas anggaran yang dipakai untuk aset baru. [Audit ukuran foto](landing/evidence/2026-12-17-release/region-coverage-final.json)

---

# Arsip TODO — Sapa Asia · Landing FigCraft & Blender

Update terakhir: 2026-12-02 oleh orchestrator.

## Goal
Landing desktop/HP dalam dokumen FigCraft editable, memakai render Blender nyata atlas Asia dan Nara anime orisinal, dengan sumber aset, bukti simpan/render, serta review independen.

## Batas izin
- Diizinkan: artefak desain FigCraft, produksi aset Blender untuk landing, dan dokumen koordinasi.
- Belum diizinkan: implementasi aplikasi, pemasangan dependensi, migrasi, aktivasi billing, commit/push, publikasi. Menunggu instruksi eksplisit pemilik.
- Folder proyek: `C:\Users\raso8\projects\Sapa Asia`. Proyek lama hanya referensi read-only; tidak disalin otomatis.
- Scope aktif hanya landing; profil, dashboard, dan mini game ditunda.

## Task Board
| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|-------------|--------|--------------------|
| T1 | Rekonsiliasi planning dan revisi landing | orchestrator | ✅ Done | `docs/arahan/Asia-Explorer-PRD (1).md:3-150`; paket planning dan revisi pemilik dalam percakapan |
| T2 | Pulihkan artefak FigCraft yang benar-benar tersimpan | @explorer | 🔄 Running | `ses_de5410160ffe59VEmvOKQTOTQR`; resume diterima setelah lokasi diselaraskan; read-only |
| T3 | Verifikasi referensi Three.js dan lisensi geodata | @librarian | 🔄 Running | `ses_de5410152ffeO9G3TySXolnDD6`; resume diterima; hanya sumber resmi |
| T4 | Landing FigCraft desktop/HP, states dan interaksi | @designer | 🔄 Running | `ses_de5410123ffeOfw4RkElpU531l`; resume diterima; writer eksklusif `design/` |
| T5 | Atlas relief dan Nara orisinal dalam Blender | @three-d-developer | 🔄 Running | `ses_de537db64ffeDACw3NeEjrgXUL`; resume diterima; writer eksklusif `assets/` |
| T6 | Integrasi render Blender nyata ke FigCraft | @designer | ⛔ Blocked | Menunggu T4 dan T5; tidak boleh memakai placeholder sebagai hasil final |
| T7 | Review independen dokumen, export, geografi, dan visual | @qa-verifier / @reviewer | ⛔ Blocked | Menunggu writer selesai; belum ada klaim PASS runtime |

## Blokir & Risiko
- Dispatch sebelumnya gagal `Session preset session/location mismatch`; lokasi empat sesi telah dipindahkan ke folder proyek dan keempat resume sekarang diterima oleh tool subagent.
- Designer sebelumnya terhenti karena limit layanan; keberhasilan produksi berikutnya belum diketahui. Sesi lama dipakai kembali, tanpa writer kedua yang tumpang tindih.
- Belum ada bukti final `.figcraft`, PNG landing, `.blend`, GLB, atau render produksi yang telah diverifikasi independen.
- Review fakta, bahasa, dan hak aset tidak digantikan oleh pembuatan visual.
- Persetujuan pengguna tetap diperlukan pada gate aset Blender sebelum dinyatakan disetujui.

## Ringkasan
Progress 1/7 done · Lane aktif: 4 · Blocked: 2. Dispatch berhasil bukan bukti artefak selesai.
