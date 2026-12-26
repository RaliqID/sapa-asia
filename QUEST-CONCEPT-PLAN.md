# Konsep & Rencana Pengembangan: Halaman Quest Sapa Asia

Dokumen ini menjadi pegangan utama untuk meningkatkan halaman **Quest** (`tab=quest`) dari tampilan kuis/jalur dashboard biasa menjadi **pengalaman petualangan budaya yang elegan, taktil, jarang dipakai, dan terasa seperti bermain game** — tetap ringan di desktop maupun mobile.

Seluruh desain tunduk penuh pada identitas [DESIGN.md](DESIGN.md):
- **Palet 3 warna inti + 1 aksen amber:** hijau botani terang (`#f5f9f6` / `#dceae3`), tinta hutan dalam (`#122922` / `#172e27`), kertas jurnal hangat (`#faf4e4` / `#f0e4c9`), dan aksen amber terukur (`#ebad57` / `#824b0e`).
- **Tipografi:** `Instrument Serif` (judul babak, nama negara, angka pos) + `DM Sans` (HUD instrumen, petunjuk, tombol).
- **Kepatuhan sistem:** mendukung penuh **mode gelap** (`html[data-theme="dark"]`), **`prefers-reduced-motion`**, navigasi keyboard, dan **100% 2D/SVG mulus di mobile (`≤ 900px`)** tanpa beban WebGL.

---

## 1. Visi & 4 Pilar Inspirasi

Halaman Quest baru menggabungkan kekuatan terbaik dari 4 referensi yang sudah dipilih:

| Pilar Inspirasi | Link Sumber | Elemen yang Diambil | Penerapan di Quest Sapa Asia |
| --- | --- | --- | --- |
| **1. Chartogne-Taillet** | [chartogne-taillet.com](https://chartogne-taillet.com) · [Awwwards](https://www.awwwards.com/sites/chartogne-taillet) | Estetika **kartografi ukiran klasik** (*engraved map*), garis kontur/meridian halus, tipografi editorial mahal, gerak fokus halus antar titik. | Membungkus **Lobi Quest** dan **Lembar Jalur 5 Pos** agar terasa seperti lembar ekspedisi kolektor, bukan kartu UI SaaS standar. |
| **2. Google Arts & Culture (Play) + Neal.fun** | [artsandculture.google.com/play](https://artsandculture.google.com/play) · [neal.fun](https://neal.fun) · [caffe.design/quizzone](https://www.caffe.design/quizzone) | Interaksi **taktil & fisik** yang memuaskan (taruh objek, klik zona langsung di adegan, geser dial/slider, tekan stempel) + bunyi responsif. | Menghidupkan **Pos 02 (Sapaan)**, **Pos 03 (Etika)**, dan **klimaks tekan stempel** di Pos 05 agar terasa benar-benar dimainkan. |
| **3. GeoGuessr** | [geoguessr.com](https://www.geoguessr.com) · [poliprespa.gr](https://poliprespa.gr) | Ketegangan eksplorasi geografi: **pin di peta → garis rute terbang → jarum kompas → odometer km → skor & streak harian**. | Meningkatkan **Pos 01 (Kompas Peta Asia)** dan menghadirkan mode **Tantangan Harian 3 Ronde** yang bikin pemain balik setiap hari. |
| **4. Nomadic Tribe + Brilliant** | [2019.makemepulse.com](https://2019.makemepulse.com) · [brilliant.org](https://brilliant.org) | **Pembuka babak atmosferik** (rasa masuk ke cerita) + **umpan balik visual instan** tanpa tembok teks panjang. | Menghadirkan **transisi tiba di negara (*Arrival Beat*)** singkat di awal dan *feedback* benar/salah yang ringkas, visual, dan renyah. |

> **Batasan sadar (yang TIDAK diambil):** *Full 3D open-world* dengan fisika berat seperti [bruno-simon.com](https://bruno-simon.com) atau [missionshadow.com](https://missionshadow.com) sengaja tidak dipakai untuk 48 negara agar halaman Quest tetap instan dibuka (< 1 detik), tajam di layar laptop standar, dan mulus di ponsel.

### Daftar Link Referensi Tambahan (untuk Acuan Visual/Interaksi)
- **Exploring Prespa (Awwwards — Quest Modal & Mini-Map):** https://www.awwwards.com/sites/exploring-prespa · Live hub: https://poliprespa.gr
- **Design Quiz (Awwwards — UI Kuis Taktil):** https://www.awwwards.com/sites/design-quiz · Live: https://www.caffe.design/quizzone
- **The Fabulous Cartier Journey (Awwwards — Quest Multi-Level Elegan):** https://www.awwwards.com/sites/the-fabulous-cartier-journey
- **The Grandmaster Challenge (Awwwards — Tantangan Interaktif):** https://www.awwwards.com/sites/the-grandmaster-challenge
- **Three.js Games Showcase (Katalog Game Browser Live):** https://threejsresources.com/games

---

## 2. Pondasi yang Sudah Ada & Apa yang Ditingkatkan

Berdasarkan audit [landing/dashboard-quest.mjs](landing/dashboard-quest.mjs), Sapa Asia **sudah punya mesin konten yang sangat kuat**:
- 48 negara Asia lintas 5 kawasan + foto WebP asli per negara.
- Jalur 5 pos berurutan (`Pos 01` s.d. `Pos 05`) dengan sistem bintang, nyawa, XP, pangkat, dan cap paspor.
- Mesin **Web Audio SFX** taktil (`tick`, `snap`, `dialTick`, `clink`, `correct`, `wrong`, `stamp`).
- Kalkulasi geografis nyata (`haversineKm`, `compassBearing`) + peta interaktif `atlas-2d.mjs`.
- 7 mini-game etika kustom unggulan (*sumpit Jepang, Qahwa Arab, salam Wai Thailand*, dsb.).

**Masalah utama saat ini yang akan dirombak:**
1. **Bungkus visualnya masih terasa seperti "halaman dashboard/kuis"** — terlalu banyak kotak datar standar, belum terasa seperti *artifact* kartografi ekspedisi yang elegan.
2. **Transisi antar fase terasa mendadak** — langsung berpindah panel tanpa rasa "tiba di sebuah negara" atau "melangkah ke pos berikutnya".
3. **Interaksi di beberapa pos masih terlalu mirip tombol A/B/C** — kekuatan foto, kompas, gelombang suara, kartu taktil, dan cap stempel fisik belum dimaksimalkan.
4. **Target harian (`0/3`) baru berupa penghitung pasif**, belum menjadi mode tantangan harian singkat yang seru dimainkan langsung dari Lobi.

---

## 3. Bahasa Visual: *Engraved Botanical Cartography*

Untuk menciptakan tampilan yang **jarang dipakai, elegan, dan konsisten**:
- **Kanvas Kertas & Garis Meridian:** Latar utama memakai kertas jurnal bertekstur halus (SVG noise/grain ringan + garis graticule/lintang tipis beropasitas rendah) pada mode terang, dan papan peta hutan malam (`#10211b` / `#172e27`) dengan tinta krem & garis emas-amber halus pada mode gelap.
- **HUD Instrumen Tipis (bukan bar tebal):** Progres, koordinat negara (`35.68° N · 139.65° E`), nyawa/fokus, tombol audio SFX, dan XP ditampilkan seperti **instrumen kompas tipis** di sudut atas layar dengan garis batas tajam (`1px`) — bersih, lapang, dan fokus ke panggung main.
- **Kartu Negara bergaya Perangko / Tiket Ekspedisi:** Kartu 48 negara menampilkan bingkai tipis berkoordinat, kode ISO bergaya stempel pos, siluet/foto berbingkai arsip, dan 5 titik bintang emas yang menyala saat ditaklukkan.
- **Mikro-animasi Terkalibrasi:**
  - Garis lintasan SVG antar pos tergambar mengalir (*stroke-dashoffset*) saat pos baru terbuka.
  - Kartu/tombol memakai kurva pegas lembut (*spring ease*) dan *feedback* suara Web Audio SFX yang bisa di-mute kapan saja.
  - Seluruh gerak otomatis mematikan animasi jika user mengaktifkan `prefers-reduced-motion`.

---

## 4. Alur Layar Berurutan (4 Layar Utama)

Pengalaman pemain mengalir secara linear dan jernih:

```text
[Layar 1: Balai Ekspedisi (Lobi)]
        │
        ├──► (Opsional) [Mode Cepat: Tantangan Harian 3 Ronde · ala GeoGuessr Daily]
        │
        ▼ (Pilih Negara)
[Layar 2: Tiba di Negara (Arrival Beat · 1.2 dtk / klik lewati · ala Nomadic Tribe)]
        │
        ▼
[Layar 3: Lembar Peta Jalur 5 Pos (Engraved Trail · ala Chartogne-Taillet)]
        │
        ▼ (Masuk Pos 01 → 02 → 03 → 04 → 05)
[Layar 4: Panggung Main Fokus 1 Kolom (Playable Stage)]
        │
        ▼ (Tuntas Pos 05)
[Klimaks: Tekan Stempel Fisik → Cap Paspor Terpasang → Sinkron ke Meja Ekspedisi]
```

### Layar 1 — Balai Ekspedisi (`phase = 'lobby'`)
Pengganti lobi grid standar, disusun menjadi 3 zona ringkas tanpa ramai:
1. **Header Instrumen Ringkas:**
   - Judul editorial `Instrument Serif`: *Quest Ekspedisi Asia* + pangkat saat ini (mis. *Navigator Asia*), progres total (`X / 48 negara ditaklukkan`), toggle SFX, dan tombol **Panduan Nara**.
2. **Sorotan Utama — Kartu *Tantangan Harian* + *Lanjutkan Misi Terakhir*:**
   - **Kiri (Tantangan Harian · 3 Ronde):** Satu kartu hero bergaya *boarding pass* ekspedisi untuk langsung main **Tantangan Harian** hari ini (3 ronde acak lintas negara: 1 Kompas + 1 Suara Sapaan + 1 Etika Cepat · bonus `+45 XP` & menjaga *streak* harian).
   - **Kanan (Lanjutkan Ekspedisi):** Langsung lompat ke negara & pos terakhir yang sedang dikerjakan (atau tombol acak *Pilihkan Tujuan*).
3. **Arsip 48 Negara Asia (Filter 5 Kawasan + Cari Cepat):**
   - Tab filter kawasan rapi (*Semua · Asia Timur · Tenggara · Selatan · Tengah · Barat*) + kolom pencarian cepat.
   - Kartu negara bergaya **lembar arsip perangko** (foto/visual tajam, kode ISO, kawasan, progres `0/5` bintang, dan tanda stempel tinta bila sudah ditaklukkan `5/5`).

### Layar 2 — Tiba di Negara (*Arrival Beat*, `phase = 'arrival'`)
- Muncul singkat saat pertama kali memasuki sebuah negara di sesi tersebut (tidak berulang-ulang jika baru kembali dari pos).
- Menampilkan foto sinematik negara berbingkai arsip, koordinat lintang-bujur, nama lokal + sapaan tuan rumah (*"Selamat datang di Tokyo — Koki Kenji menunggu di Pos 03"*), dan tombol instan **`Buka Peta Jalur →`** (bisa tekan `Enter` / `Spasi` atau otomatis masuk halus).

### Layar 3 — Lembar Peta Jalur 5 Pos (`phase = 'trail'`)
- **Panggung Kiri/Atas (Kartografi Ukiran 5 Pos):**
  - Kanvas SVG bergaya *engraved cartography* (graticule tipis, kompas mawar di sudut, garis lintasan melengkung S-curve yang menyala bertahap seiring pos yang selesai).
  - 5 simpul pos bernomor editorial (`01` s.d. `05`) dengan ikon spesifik (Kompas, Gelombang Suara, Etika, Dialog, Stempel Paspor), tanda bintang selesai, dan penanda pos aktif yang berdenyut lembut.
  - Peta berpusat & menyorot otomatis ke pos yang sedang dipilih.
- **Panel Fokus Kanan/Bawah (Briefing Pos Terpilih):**
  - Foto lokasi pos, nama pos, estimasi XP (`+15 XP` / `+60 XP` untuk Ujian Paspor), deskripsi 1 kalimat tajam, dan 1 tombol utama: **`Mulai Pos 0X →`**.
  - Pintasan cepat ke **Profil Negara ↗** dan **Ganti Negara**.

### Layar 4 — Panggung Main Fokus 5 Pos (`phase = 'play'`)
Setiap pos punya **mekanik bermain yang berbeda** agar terasa seperti game petualangan sungguhan:

1. **Pos 01 · Kompas Peta Asia *(Gaya GeoGuessr)***
   - Pemain mendapat 2–3 petunjuk budaya/geografis + foto singkat, lalu **mengetuk langsung negara tujuan di peta Asia 2D**.
   - **Upgrade pengalaman (Opsi A — Instan & Mulus):**
     - Saat negara diketuk, pin langsung tertancap di peta: jika meleset, muncul **pin terakota + sinar arah kompas** di kanvas 2D `atlas-2d.mjs` (tanpa membocorkan titik pasti) disertai **jarum kompas berputar** & **odometer jarak km** yang menghitung cepat (`1.420 km`).
     - Begitu tepat sasaran (atau setelah terungkap), muncul **animasi garis lengkung terbang** dari tebakan sebelumnya ke negara target disertai suar zamrud dan odometer turun ke `0 km`.

2. **Pos 02 · Sapaan & Irama Suara *(Gaya Neal.fun + Brilliant)***
   - **Fase A (Dengar & Tangkap):** Tombol putar suara disertai **gelombang audio (*waveform*) hidup** + opsi kecepatan normal/pelan (`0.75x`). Pemain menangkap arti & konteks sapaan.
   - **Fase B (Susun Ubin Sapaan):** Ubin kata/suku kata taktil yang saat diketuk/diseret meloncat mulus ke slot jawaban disertai suara `snap` + bisa diketuk ulang untuk melepas.

3. **Pos 03 · Praktik Etika Taktil *(Gaya Google Arts & Culture Play)***
   - **7 Negara Unggulan (Interaksi Fisik Langsung):** Meletakkan sumpit di kedai ramen (Jepang), menuang/menerima Qahwa (Arab Saudi), mengatur gestur salam Wai (Thailand), dll. — ditingkatkan dengan **hotspot klik langsung pada panggung visual** (dengan fallback tombol keyboard) dan reaksi instan tuan rumah.
   - **41 Negara Lainnya (Dek Kartu Etika Taktil):** Mengubah kuis Benar/Salah biasa menjadi **dek kartu etika yang bisa digeser / dipilih kiri-kanan** (*Pantang* vs *Santun*) dengan efek miring halus (*tilt*), dukungan tombol & keyboard (`←` / `→`), dan penjelasan budaya 1 kalimat tajam bergaya Brilliant.

4. **Pos 04 · Obrolan Fakta Tuan Rumah *(Gaya Nomadic Tribe + Brilliant)***
   - Mempertahankan **3 ronde data autentik 48 negara** (foto landmark asli, mata uang resmi, warisan budaya & negara tetangga) agar 100% faktual tanpa template generik, lalu **dibungkus dengan bingkai obrolan Tuan Rumah lokal** (nama/peran tuan rumah, foto suasana, ekspresi reaksi, dan catatan budaya 1 kalimat).

5. **Pos 05 · Ujian Cap Paspor & Aksi Tekan Stempel Fisik *(Klimaks Taktil)***
   - Terbuka setelah `Pos 01–04` tuntas (terkunci visual dengan keterangan jelas sebelumnya).
   - Berisi ujian puncak khas negara (misalnya **dial sudut membungkuk *Ojigi*** untuk Jepang dengan jarum derajat real-time, atau **Verifikasi Imigrasi 3 Pertanyaan Kilat** untuk negara lain).
   - **Klimaks (ala Neal.fun):** Begitu lulus, stempel tidak langsung muncul begitu saja — pemain diminta **menekan/menahan tombol Stempel Kayu (`Tekan & Tahan untuk Mengecap`)** — tetap bisa klik biasa atau `Enter`/`Space` — sehingga cincin tekanan penuh lalu cap tinta negara benar-benar jatuh menghentak dengan efek getar ringan + bunyi `stamp()` + tinta permanen di lembar Paspor!

---

## 5. Mode Baru: Tantangan Harian Ekspedisi (*Daily Expedition*)

Berjalan langsung dari kartu sorotan di Lobi Quest:
- **Seed deterministik per tanggal lokal** (`YYYY-MM-DD`): semua 3 ronde harian konsisten sepanjang hari tersebut, lalu berganti otomatis esok harinya.
- **Struktur 3 Ronde Cepat (~2 menit total):**
  1. **Ronde 1 · Radar Peta** — Tebak 1 negara Asia acak dari petunjuk + peta kompas.
  2. **Ronde 2 · Telinga Penjelajah** — Dengarkan 1 sapaan Asia dan tebak negara/artinya.
  3. **Ronde 3 · Refleks Etika** — 1 keputusan etika santun/pantang dalam situasi lokal.
- **Hadiah:** Bonus **`+45 XP` harian**, mencatat aktivitas ke **Kalender Belajar**, dan menambah **Streak Harian** (tersimpan di `localStorage` per akun, tidak mengganggu progres 5 bintang per negara).

---

## 6. Integrasi Sistem, Arsitektur Modul & Kompatibilitas

Agar nol fitur lama yang rusak dan kode tetap modular:
- **Pemecahan Modul ESM (Zero-Build):**
  - `landing/dashboard-quest.mjs` — controller utama (Balai Ekspedisi, Arrival Beat, Lembar Peta Jalur 5 Pos, Pos 01/02/04/05, store & SFX).
  - `landing/quest-daily.mjs` — seed harian `YYYY-MM-DD`, generator & renderer **Tantangan Harian 3 Ronde** (`+45 XP` & streak).
  - `landing/quest-tactile.mjs` — hotspot visual langsung 7 negara unggulan, dek kartu swipe/tilt 41 negara (Pos 03), dan mekanik **Tekan & Tahan Stempel Kayu** (Pos 05).
  - `landing/atlas-2d.mjs` — hook opsional `setQuestOverlay` untuk pin tebakan, sinar kompas, dan animasi garis lengkung terbang.
  - Seluruh modul baru terdaftar di `landingFiles` pada `scripts/build-static.mjs`.
- **Schema Penyimpanan:** Tetap memakai prefix `sapa-asia.quest.v1.<uid>` dengan field opsional *backward-compatible*: `lastCountryId` dan `dailyChallenge: { dateKey, completed, score, streak, lastCompletedDate }`.
- **API Ekspor Tetap Utuh:** `createDashboardQuest`, `getQuestBonusXp`, `getQuestConqueredIds`, dan `resetQuestState` tidak mengubah tanda tangan fungsinya.
- **Sinkronisasi Otomatis:**
  - Menaklukkan negara di Pos 05 otomatis menyalakan stempel di **Meja Ekspedisi (Paspor & Jejak 48 Negara)**, menambah **XP Header**, dan merekam hari aktif di **Kalender Belajar**.
  - Pintasan **Profil Negara ↗** di Lembar Peta Jalur mengarah langsung ke `/profil/<slug>` via `countrySlug`.
- **Panduan Nara Khusus Quest (`landing/dashboard-tour.mjs`):**
  - Tur 4 langkah ringan di Lobi Quest (Tantangan Harian → Arsip 48 Negara → Jalur 5 Pos → Cap Paspor & XP), bisa diputar ulang lewat tombol **Panduan Nara**.

---

## 7. Tahap Eksekusi Berurutan

Eksekusi akan dijalankan satu tahap demi satu tahap agar mudah diverifikasi:

### Tahap 1 — Sistem Visual *Engraved Cartography* & Fondasi CSS (`landing/dashboard-quest.css`)
- Rombak token & gaya visual Quest menjadi gaya **kartografi ukiran editorial** (tekstur kertas halus, garis meridian/graticule, HUD instrumen tipis, kartu negara bergaya perangko arsip, dukungan penuh mode gelap & `prefers-reduced-motion`).
- Pastikan layout responsif ketat (`0px` horizontal overflow di mobile `375px`).

### Tahap 2 — Lobi *Balai Ekspedisi* & *Arrival Beat* (`landing/dashboard-quest.mjs`)
- Rombak `renderLobbyView` menjadi 3 zona bersih: Header Instrumen → Sorotan *Tantangan Harian* + *Lanjutkan Misi* → Arsip 48 Negara dengan filter 5 kawasan & pencarian.
- Tambahkan `phase = 'arrival'` (*Tiba di Negara*) yang sinematik, singkat, dan bisa dilewati instan.

### Tahap 3 — Peningkatan *Lembar Peta Jalur 5 Pos* (`renderTrailView`)
- Tingkatkan kanvas SVG jalur 5 pos dengan kompas mawar, garis lintasan teranimasi (*stroke-dashoffset*), penanda koordinat, dan panel briefing pos yang bersih.

### Tahap 4 — Upgrade Mekanik Main 5 Pos & Aksi Tekan Stempel (`renderPlayView`)
- **Pos 01:** Animasi garis lengkung jarak + jarum kompas berputar + odometer km berhitung.
- **Pos 02:** Gelombang audio visual + animasi ubin kata taktil.
- **Pos 03:** Hotspot visual pada 7 mini-game unggulan + dek kartu etika taktil (*Santun/Pantang*) untuk 41 negara lainnya.
- **Pos 04:** Dialog tuan rumah berlatar foto dengan reaksi & penjelasan budaya ringkas.
- **Pos 05:** Klimaks interaksi **Tekan Stempel Fisik** (*Press to Stamp*) dengan efek tinta + bunyi `stamp()` yang terhubung ke modal perayaan & Meja Ekspedisi.

### Tahap 5 — Mode *Tantangan Harian 3 Ronde* & Panduan Nara
- Bangun alur `daily` 3 ronde (Radar Peta → Telinga Penjelajah → Refleks Etika) dengan *seed* tanggal harian, bonus `+45 XP`, dan pelacakan *streak*.
- Pasang tombol & 4 langkah **Panduan Nara** di Quest (`landing/dashboard-tour.mjs`).

### Tahap 6 — Verifikasi Menyeluruh
- Uji langsung di browser (desktop & mobile `375×812`, mode terang & gelap):
  - Lobi Quest + Tantangan Harian 3 Ronde sampai klaim XP & streak.
  - Alur lengkap 1 negara: Arrival Beat → Peta Jalur 5 Pos → Pos 01 s.d. Pos 05 → Tekan Stempel Fisik → cek sinkronisasi ke **Meja Ekspedisi** & reload persistensi.
  - Pastikan `0` error di console browser dan `0px` overflow horizontal.
- Jalankan `node --test landing/test/*.test.mjs` dan `node scripts/build-static.mjs` hingga lulus 100%.
