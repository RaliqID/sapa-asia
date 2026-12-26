# Rencana Rombakan: Ruang Bahasa (Pengganti Meja Ekspedisi)

Dokumen ini menjadi pegangan tunggal untuk merombak tab **Meja Ekspedisi** (`tab=desk`) menjadi **Ruang Bahasa** — ruang belajar bahasa, etika, dan simulasi percakapan Asia yang fokus, terstruktur, dan bebas kebingungan.

Identitas visual tetap mengacu pada [DESIGN.md](DESIGN.md): botani hijau hutan (`#172e27`), kertas editorial hangat (`#faf4e4`), aksen amber (`#ebad57` / `#824b0e`), tipografi `Instrument Serif` + `DM Sans`, mendukung mode gelap (`html[data-theme="dark"]`), dan **100% 2D di mobile (`≤ 900px`)** via `landing/mobile-guard.mjs`.

---

## 1. Masalah yang Diperbaiki

1. **Layar Meja 3D sebagai menu membingungkan:** tiga objek sejajar (*Jurnal*, *Peta Misi*, *Paspor*) tidak memperlihatkan urutan yang jelas, teks di model 3D permanen berbahasa Jepang, dan menambah satu layar klik sebelum belajar.
2. **Buku 2 halaman terasa penuh & dobel:** informasi frasa, audio, dan konteks tampil ganda di halaman kiri dan kanan, plus navigasi ganda (tab atas + tombol bawah).
3. **Navigasi Rute tumpang tindih dengan Quest:** peta/navigasi sudah menjadi kekuatan utama **Atlas 3D** dan **Quest**; halaman ini harus 100% fokus pada bahasa, etika, dan percakapan.

---

## 2. Konsep & Arsitektur Baru

- **Nama fitur di navigasi & halaman:** **Ruang Bahasa** *(route URL tetap `tab=desk` agar semua tautan lama dari Atlas, Profil, Sidebar, dan Pemandu AI tetap bekerja tanpa putus)*.
- **Peran Meja 3D:** Dipertahankan **hanya sebagai hiasan visual latar di banner header Lobi (desktop)** dengan kamera lembut non-menu — bukan lagi layar pilih 3 benda. Pada mobile (`≤ 900px`) atau saat WebGL gagal, otomatis memakai latar editorial 2D tanpa beban WebGL.
- **Tiga tampilan linear yang bersih:**
  1. **Lobi Ruang Bahasa** — pilih bahasa yang ingin dipelajari.
  2. **Daftar Topik Bahasa** — pilih 1 dari 3 topik (atau langsung lanjutkan topik aktif).
  3. **Ruang Belajar Fokus (1 Kolom)** — jalani 4 langkah berurutan dalam satu lembar kertas editorial yang lega.

---

## 3. Struktur Layar Detail

### Layar A — Lobi Ruang Bahasa (`phase = 'lobby'`)
- **Banner Header (Desktop dengan suasana Meja 3D di latar):**
  - Judul editorial: *Ruang Bahasa* + subjudul singkat 1 baris (*Pelajari sapaan, etika lokal, dan praktik dialog sebelum menjelajah Asia.*).
  - Tombol kanan atas: **Panduan Nara** (untuk mengulang tur kapan saja) + **← Kembali ke Peta 3D**.
  - Indikator progres ringkas (jumlah topik selesai & total XP Ruang Bahasa).
- **Bagian 1 — Siap Dipelajari (3 Kartu Bahasa Utama):**
  - **Bahasa Indonesia** (*Indonesia · 3 topik*)
  - **Bahasa Jepang** (*Jepang · 3 topik*)
  - **Bahasa Inggris** (*Singapura · 3 topik*)
  - Tiap kartu menampilkan nama bahasa, aksara/nama asli, negara konteks, progres (`0/3 topik`), dan satu tombol aksi jelas (*Mulai belajar* / *Lanjutkan*).
- **Bagian 2 — Bahasa Asia Lainnya (9 Kartu Ringkas · Segera Hadir):**
  - Korea (`한국어`), Mandarin (`中文`), Thai (`ไทย`), Vietnam (`Tiếng Việt`), Melayu (`Melayu`), Arab (`العربية`), Hindi (`हिन्दी`), Turki (`Türkçe`), Tagalog (`Tagalog`).
  - Tiap kartu bertanda **Segera hadir**.
  - Saat diklik, membuka **panel/laci cuplikan sapaan dasar** bahasa tersebut (aksara, cara baca, arti, kapan dipakai, dan **tombol Dengar Audio** pakai Web Speech API) + catatan bahwa kursus penuhnya sedang disiapkan.

### Layar B — Hub Topik Bahasa (`phase = 'topics'`)
- Header ringkas: tombol **`← Semua Bahasa`**, nama bahasa aktif + switcher ganti bahasa cepat, progres `X/3 topik selesai`, dan tautan **`Profil negara ↗`**.
- **3 Kartu Topik Berurutan** per bahasa:
  1. **Topik 1 · Sapaan & Etika**
  2. **Topik 2 · Tanya Arah**
  3. **Topik 3 · Pesan Makanan / Belanja**
- Setiap topik bisa langsung dibuka (bebas pilih, dengan penanda visual mana yang disarankan / sudah selesai) dan menampilkan estimasi XP (`+65 XP` per topik).

### Layar C — Ruang Belajar Fokus 1 Kolom (`phase = 'lesson'`)
Satu lembar editorial bersih (lebar maksimal ~720px di tengah), **tanpa buku 2 halaman**, **tanpa tombol navigasi ganda**, dan dengan progress bar 4 langkah yang jelas di atas:

1. **Langkah 1 · Materi & Audio** *(tidak langsung soal!)*
   - Kartu sapaan/frasa kunci besar + aksara + cara baca + arti + tombol **Dengar suara** (`Spasi`).
   - Penjelasan singkat terstruktur: **Kapan dipakai**, **Cara ucapkan**, **Etika lokal**, dan **Contoh kalimat** (+ tombol audio).
   - Satu CTA utama di bawah: **`Siap Latihan →`**.
2. **Langkah 2 · Latihan Cepat** (`+45 XP` total: `+20 XP` Dengar & Tangkap + `+25 XP` Susun Kalimat)
   - Sub-ronde A: **Dengar & Tangkap** — dengarkan audio lalu pilih frasa yang tepat (ada tautan *Lihat materi lagi* bila lupa).
   - Sub-ronde B: **Susun Kalimat** — ketuk ubin kata berurutan untuk menyusun kalimat utuh.
   - Umpan balik instan benar/salah + penjelasan singkat.
3. **Langkah 3 · Simulasi Dialog** (`+20 XP`)
   - Percakapan 2 giliran bergaya chat dengan warga lokal sesuai topik (misalnya penjaga toko, petugas stasiun, penjual hawker/warung).
   - Pilihan respons sopan vs kurang tepat, lengkap dengan petunjuk opsional dari Nara dan reaksi warga lokal.
4. **Langkah 4 · Ringkasan & Cap Selesai** *(muncul otomatis di akhir sesi, bukan menu terpisah)*
   - Menampilkan rangkuman frasa yang baru dikuasai, XP yang didapat, dan **stempel/cap pengesahan topik**.
   - Jika 3/3 topik dalam bahasa tersebut tuntas, stempel **Paspor Bahasa** negara tersebut resmi tercap.
   - Tombol aksi berikutnya: **`Lanjut ke Topik Berikutnya →`** atau **`Kembali ke Daftar Topik`**.

---

## 4. Kurikulum Konten Awal (3 Bahasa × 3 Topik = 9 Pelajaran)

| Bahasa | Konteks | Topik 1: Sapaan & Etika | Topik 2: Tanya Arah | Topik 3: Pesan Makanan / Belanja |
| --- | --- | --- | --- | --- |
| **Bahasa Indonesia** | Yogyakarta & Borobudur | `Selamat pagi` — sapaan ramah & etika menyapa perajin/pemandu | `Di mana pintu masuknya?` — bertanya arah dengan sopan | `Boleh saya pesan satu?` — memesan minuman/kuliner & ucapan terima kasih |
| **Bahasa Jepang** | Asakusa, Tokyo | `すみません (Sumimasen)` — membuka percakapan & etika toko | `えきはどこですか？` — bertanya arah stasiun dengan sopan | `これをお願いします (Kore o onegaishimasu)` — memesan/membeli di kedai & `Arigatō gozaimasu` |
| **Bahasa Inggris** | Singapura (Botanic & Maxwell) | `Excuse me` — membuka percakapan sopan & etika antre | `Where is the MRT station?` — bertanya rute transportasi umum | `One chicken rice, please` — memesan di hawker centre & etika mengembalikan baki |

**9 Bahasa Segera Hadir (Cuplikan Sapaan + Audio):**
- Korea: `안녕하세요` (*Annyeonghaseyo* · Halo sopan · `ko-KR`)
- Mandarin: `你好` (*Nǐ hǎo* · Halo · `zh-CN`)
- Thai: `สวัสดี` (*Sawasdee* · Halo/Salam · `th-TH`)
- Vietnam: `Xin chào` (*Sin cao* · Halo · `vi-VN`)
- Melayu: `Apa khabar?` (*Apa kabar?* · Sapaan ramah · `ms-MY`)
- Arab: `مرحبا` (*Marhaban* · Halo/Selamat datang · `ar-SA`)
- Hindi: `नमस्ते` (*Namaste* · Salam hormat · `hi-IN`)
- Turki: `Merhaba` (*Mer-ha-ba* · Halo · `tr-TR`)
- Tagalog: `Kumusta` (*Ku-mus-ta* · Apa kabar · `fil-PH`)

---

## 5. Panduan Nara di Ruang Bahasa

- Memakai `driver.js` lokal yang sudah ada (`landing/dashboard-tour.mjs`).
- **Auto-start sekali** saat pertama kali user membuka Ruang Bahasa (disimpan di `localStorage` per user dengan key terpisah `sapa-asia.nara-lang-tour.v1.<uid>` agar tidak bentrok dengan tur Atlas).
- Bisa diputar ulang kapan saja lewat tombol **Panduan Nara** di kanan atas Lobi Ruang Bahasa.
- **Urutan 5 langkah tur:**
  1. Sapaan Nara — menjelaskan fungsi **Ruang Bahasa** dan alur belajarnya.
  2. Menyorot **3 Bahasa Siap Dipelajari** (Indonesia, Jepang, Inggris) + info 3 topik per bahasa.
  3. Menyorot **9 Bahasa Lainnya (Segera Hadir)** — menjelaskan bisa diklik untuk mendengar cuplikan sapaan dasar.
  4. Menyorot **Ringkasan Progres & XP** — bagaimana progres topik & cap bahasa tercatat.
  5. Penutup — mengajak user memilih bahasa pertama untuk langsung mulai dari materi.

---

## 6. Tahap Eksekusi (Satu per Satu)

### Tahap 1 — Data Kurikulum & Cuplikan Bahasa (`landing/expedition-data.mjs`)
- Susun struktur data 3 bahasa × 3 topik lengkap (`materi`, `listen`, `build`, `dialogue`) untuk **IDN**, **JPN**, dan **SGP**.
- Pertahankan properti kompatibilitas (`journal`, `training`, `dialogue`, `mission`, `expeditionCountries`, `expeditionCountriesById`) agar `dashboard-learning.mjs`, `nara-study-api.mjs`, dan seluruh tes lama tidak rusak.
- Tambahkan data cuplikan sapaan + kode bahasa audio untuk 9 bahasa *Segera hadir*.

### Tahap 2 — Penyimpanan Progres per Topik (`landing/dashboard-app.mjs`)
- Simpan progres penyelesaian per topik (`topicProgress[countryId][topicId] = { listen, build, dialogue, completed }`) per akun user di `localStorage`.
- Sinkronkan progres topik ke metrik XP, kalender belajar (`dashboard-activity.mjs`), dan status cap paspor bahasa (otomatis tercap saat topik tuntas).
- Hapus kode sisa buku 2 halaman, hotspot klik 3 benda, dan navigasi rute dari alur utama `view-desk`.

### Tahap 3 — UI Baru Ruang Bahasa (`landing/dashboard.html`, `landing/dashboard.css`, `landing/dashboard-app.mjs`)
- Ganti nama menu navigasi dari *Meja Ekspedisi* → **Ruang Bahasa** (deskripsi: *Belajar bahasa & dialog*).
- Bangun 3 tampilan bersih:
  - **Lobi Ruang Bahasa** (banner suasana Meja 3D di desktop / 2D di mobile, grid 3 bahasa aktif, grid 9 bahasa *Segera hadir* + modal/panel cuplikan sapaan ber-audio).
  - **Hub Topik Bahasa** (3 kartu topik berurutan + switcher ganti bahasa cepat).
  - **Ruang Belajar 1 Kolom** (stepper 4 langkah: Materi → Latihan Cepat → Simulasi Dialog → Ringkasan & Cap).
- Pastikan dukungan penuh tema terang, mode gelap (`html[data-theme="dark"]`), keyboard (`Spasi`, `1-3`, `Escape`), dan mobile (`375px`, `0px` overflow horizontal).

### Tahap 4 — Panduan Nara Ruang Bahasa (`landing/dashboard-tour.mjs`, `landing/dashboard-app.mjs`)
- Update tur Lobi Ruang Bahasa (5 langkah sesuai elemen UI baru) + auto-start sekali saat pertama kali masuk Ruang Bahasa + tombol ulangi `Panduan Nara`.
- Perbarui teks deskripsi menu di tur Atlas agar menyebut **Ruang Bahasa**.

### Tahap 5 — Verifikasi Menyeluruh
- Uji visual & interaksi langsung di browser (desktop & mobile `375px`, mode terang & gelap):
  - Auto-start Panduan Nara di kunjungan pertama & tombol ulangi.
  - Klik bahasa *Segera hadir* → cuplikan sapaan & tombol audio bekerja.
  - Selesaikan 1 topik penuh (Materi → Dengar → Susun → Dialog → Ringkasan & Cap) dan cek persistensi setelah reload.
  - Pastikan 0 error di console browser dan 0 overflow horizontal.
- Jalankan `node --test landing/test/*.test.mjs` dan `node scripts/build-static.mjs` (semua harus lulus).
