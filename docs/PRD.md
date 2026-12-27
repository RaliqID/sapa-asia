# PRD — Sapa Asia

Status dokumen: ringkasan kanonik produk (2026-12-25). Sumber detail tetap file root yang dirujuk di §10.
Ruang lingkup: seluruh produk (Landing 3D, Auth, Dashboard Jurnal Ekspedisi, 48 profil publik), bukan hanya dashboard.

---

## 1. Ringkasan Produk

Sapa Asia adalah aplikasi web pembelajaran budaya, geografi, dan frasa dasar untuk **48 negara Asia**, dibangun dengan JavaScript ESM murni tanpa langkah `npm install` dan Three.js lokal ([README.md:3](../README.md)). Produk menyatukan tiga hal:

1. **Atlas 3D interaktif** — peta relief Asia, tur kawasan (awan → panorama → atlas), pemilihan 48 negara, dan 48 landmark 3D ([README.md:7](../README.md), [TODO.md:13](../TODO.md)).
2. **Profil negara editorial** — 48 profil lengkap `/profil/<slug>` dengan ringkasan, tempat, budaya, frasa, peta koordinat, dan 192 foto berlisensi mudah cek ([README.md:8](../README.md), [COUNTRY-PROFILE-PLAN.md:37](../COUNTRY-PROFILE-PLAN.md)).
3. **Dashboard belajar "Jurnal Ekspedisi"** — onboarding Nara, Baca Dasar 48 negara, Meja Ekspedisi 4 tahap, Tantangan Negara, paspor/cap, jurnal, XP, streak, kalender ([README.md:11-14](../README.md), [DASHBOARD-PRD.md](../DASHBOARD-PRD.md)).

Identitas visual: *Light Botanical Cartographic Editorial* (hijau-putih + aksen amber), dua act — Act 1 langit/Himalaya/atlas, Act 2 Meja Ekspedisi Nara ([DESIGN.md:5](../DESIGN.md), [DESIGN.md:13-15](../DESIGN.md)).

---

## 2. Masalah

| # | Masalah | Bukti |
|---|---|---|
| M1 | Pelajar yang ingin mengenal Asia harus mencari penjelasan, foto, dan latihan di tempat berbeda | [DASHBOARD-PRD.md:7](../DASHBOARD-PRD.md) |
| M2 | Hambatan memulai tinggi: konten terkunci, urutan wajib, atau kuis penempatan menakutkan | [DASHBOARD-PRD.md:7-9](../DASHBOARD-PRD.md) |
| M3 | Setelah mencoba, tidak ada alasan konkret untuk kembali dan mendalami topik | [DASHBOARD-PRD.md:7](../DASHBOARD-PRD.md), [DASHBOARD-ROADMAP.md:21](../DASHBOARD-PRD.md) |
| M4 | Kualitas konten 48 negara tidak setara: 6 negara `FEATURED_LAB`, 3 negara misi ekspedisi, 1 negara ruang mendalam | [PROFILE-PANEL-AUDIT.md:105-113](../PROFILE-PANEL-AUDIT.md) |

---

## 3. Target Pengguna & JTBD

| Segmen | Ciri | Job-to-be-Done |
|---|---|---|
| **Pelajar** (SMP/SMA/mahasiswa) | Tahu nama negara, belum tahu konteks budaya/etika/frasa | "Dalam 5–15 menit saya bisa memahami satu negara dan mencoba sesuatu yang spesifik (frasa, etika, rute)" |
| **Pengguna umum** | Penasaran dengan Asia, tidak ingin mendaftar ribet | "Saya bisa masuk sebagai tamu/demo, pilih negara mana pun, baca tanpa dikunci" |
| **Juri IDN International Festival 2026** | Menilai kelayakan lomba WebDev | "Dalam sekali telusur saya melihat 3D nyata, 48 negara setara, konten bersumber, dan alur belajar yang utuh" ([DESIGN.md:5](../DESIGN.md), [docs/arahan/](../docs/arahan/)) |

---

## 4. Prinsip Produk

1. **Jelajah bebas** — semua 48 negara terbuka sejak masuk, tanpa prasyarat kuis atau penguncian ([DASHBOARD-PRD.md:9](../DASHBOARD-PRD.md)).
2. **Pilihan & otonomi (UDL)** — onboarding hanya mengatur jumlah panduan Nara, bukan skor penguasaan; pengguna boleh melewati tanpa memilih ([DASHBOARD-PRD.md:30](../DASHBOARD-PRD.md), [DASHBOARD-PRD.md:42](../DASHBOARD-PRD.md)).
3. **Tahap belajar per topik** — Dasar → Pahami → Terapkan → Ulang berlaku per topik, bukan per negara atau per level global ([DASHBOARD-PRD.md:9, 23-28](../DASHBOARD-PRD.md)).
4. **Satu fitur satu gate** — pengiriman fitur satu per satu dengan gerbang penerimaan terukur ([DASHBOARD-ROADMAP.md:9-17](../DASHBOARD-ROADMAP.md)).
5. **Kesetaraan 48 negara dulu** — "setara dulu, bukan dalam dulu"; P0 48/48 lulus sebelum P1 ([PROFILE-CONTENT-CONTRACT.md:532](../PROFILE-CONTENT-CONTRACT.md)).
6. **Bukti > klaim** — fitur hanya dianggap ada bila ada kode + bukti ([AGENTS.md:33-34](../AGENTS.md)).
7. **Tanpa dark pattern retensi** — tidak ada reset streak menghukum, tidak ada konten terkunci, notifikasi opt-in ([PROFILE-PANEL-RESEARCH.md:159-168](../PROFILE-PANEL-RESEARCH.md)).
8. **Jujur soal ketidaklengkapan** — profil parsial ditandai, bagian yang belum ada tidak dikarang ([COUNTRY-PROFILE-PLAN.md:23](../COUNTRY-PROFILE-PLAN.md), [AGENTS.md:46](../AGENTS.md)).

---

## 5. Ruang Lingkup

| # | Area | Isi | Status ringkas (detail: [FEATURES.md](FEATURES.md)) |
|---|---|---|---|
| R1 | **Landing 3D** | Cloud opening "Asia di atas awan", panorama Himalaya, atlas 3D orbit, pemilihan 48 negara, Meja Ekspedisi, tur Nara | Selesai, bukti browser 375/768/1440 ([TODO.md:85-114](../TODO.md)) |
| R2 | **Auth** | Akun Demo lokal (sesi browser) + Google Identity Services opsional | Demo selesai; Google opsional belum diuji dengan kredensial nyata |
| R3 | **Dashboard: Onboarding F1** | Nara menyapa, pilihan bantuan, katalog 48, skip, pengaturan ulang, fallback | PASS fungsional ([TODO.md:31-42](../TODO.md)) |
| R4 | **Dashboard: Atlas 3D + Panel Profil Negara** | Panel negara terpilih: identitas, frasa, cerita, galeri, kuis mini, jalur belajar, tetangga | Panel v1 lega (audit); **v2 sedang diimplementasikan (P6)** |
| R5 | **Dashboard: Baca Dasar** | 48 paket bacaan × 4 topik (192 topik) + sumber + foto | PASS fungsional 48/48 ([TODO.md:32, 48-52](../TODO.md)) |
| R6 | **Dashboard: Meja Ekspedisi** | 4 tahap misi: Dengar & Tangkap, Susun Frasa, Simulasi Dialog, Navigasi Rute 3D (+ cap) | Hanya 3 negara: JPN, IDN, KOR ([expedition-data.mjs:1, 127, 251](../landing/expedition-data.mjs)) |
| R7 | **Dashboard: Tantangan & Latihan** | Tantangan Negara (2 babak, 48-kompatibel), Drill/Kartu Balik (6 negara), Coba satu situasi (3 negara), Pemandu AI lokal | Sebagian; lihat [FEATURES.md](FEATURES.md) grup F |
| R8 | **Dashboard: Paspor, Jurnal, XP, Streak, Kalender** | Cap paspor, jurnal, XP, streak, kalender belajar | Berjalan; F4 berstatus INCOMPLETE ([TODO.md:34](../TODO.md)) |
| R9 | **Profil Publik** | `/profil/<slug>` × 48, 3 ruang mendalam Jepang | 48/48 lengkap; 3 ruang Jepang hanya 1 negara |
| R10 | **48 Landmark 3D** | 1 miniatur ikonik per negara di atlas 3D | Selesai secara geometri (P5, 2026-12-25); highlight negara aktif belum |
| R11 | **Konten & Paritas** | Skema v2, 48 dossier, validasi paritas P0/P1/P2 | Belum dikerjakan (P7 blocked) |

---

## 6. Requirement Fungsional

Prioritas: **Must** = wajib rilis; **Should** = wajib sebelum klaim "lengkap"; **Could** = nilai tambah.
Acceptance criteria harus terukur (angka/file/status).

### 6.1 Landing 3D (LND)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| LND-01 | Cloud opening "Asia di atas awan" dapat dilewati | Must | Tombol `Lewati` (`#cloud-skip-btn`) ada; skip tersimpan sesi; 3 viewport teruji ([world.html:28-50](../landing/world.html), [TODO.md:93](../TODO.md)) |
| LND-02 | Gerak kamera 3 bab: panorama → permukaan (Himalaya) → atlas | Must | Tiga `section[data-world-stop]` 0 / 0.65 / 1; sinkron dengan HUD; reduced-motion mematikan animasi ([world.html:180-182](../landing/world.html), [DESIGN.md:44](../DESIGN.md)) |
| LND-03 | Hover negara: nama + garis batas amber; klik/tap membuka panel; laut/tebing kosong | Must | 21 pemeriksaan × 375/768/1440, 0 galat ([TODO.md:110](../TODO.md), [LANDING-PLAN.md:9-16](../LANDING-PLAN.md)) |
| LND-04 | Pencarian & daftar 48 negara tetap jalan saat WebGL mati/katalog lambat | Must | Fallback diuji 375 px; hasil kosong menonaktifkan tombol ([TODO.md:95](../TODO.md)) |
| LND-05 | 48 landmark 3D tampil di atlas | Must | 48 id unik, 21.272 tris, 28 draw group, 0 console error, 8 screenshot ([verify-report.json](../landing/evidence/landmarks-2026-12-25/verify-report.json)) |
| LND-06 | Landmark negara terpilih di-highlight, lainnya diredupkan | Should | Belum ada: `setContext({progress, countryZoom})` tanpa `activeCountry` ([world-ecosystem.mjs:795](../landing/world-ecosystem.mjs)) |
| LND-07 | Meja Ekspedisi: 5 kartu (Jurnal, Latihan, Dialog, Rute Nara, Paspor) | Must | Cuplikan responsif 375/768/1440 + tanpa WebGL ([TODO.md:140](../TODO.md)) |
| LND-08 | Maskot Nara: sapaan, tur, dapat ditutup | Must | Tur fokus keyboard/sentuh; status Oke tersimpan ([TODO.md:140, 178](../TODO.md)) |

### 6.2 Auth (AUTH)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| AUTH-01 | Akun Demo lokal tanpa server auth eksternal | Must | `DEMO_USER` + sesi `sapa-asia.demo-session.v2`; logout bersih ([auth.mjs:10-16](../landing/auth.mjs)) |
| AUTH-02 | Google Sign-In opsional via `GOOGLE_CLIENT_ID` | Should | Tanpa `.env` aplikasi tetap penuh; dengan ID valid tombol Google aktif ([README.md:52-57](../README.md)) |
| AUTH-03 | Registrasi/login email lokal + `safeNextUrl` | Could | Redirect hanya ke path internal ([auth.mjs:67](../landing/auth.mjs)) |
| AUTH-04 | Tidak ada secret di build statis | Must | `verify.ps1` gagal bila `.env` atau `nara-study-api.mjs` masuk `dist/` ([verify.ps1:99-104](../scripts/verify.ps1)) |

### 6.3 Dashboard Onboarding (ONB)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| ONB-01 | Nara menanyakan pengenalan Asia (3 pilihan + lewati) sebelum dashboard | Must | 3 mode + skip + kunjungan ulang lulus Chromium 375/768/1440, 0 galat ([TODO.md:39](../TODO.md)) |
| ONB-02 | Semua 48 negara dapat dipilih/dicari; tidak ada negara terkunci | Must | 48 pilihan unik dari 5 kawasan ([DASHBOARD-PLAN.md:19](../DASHBOARD-PLAN.md)) |
| ONB-03 | Mode panduan dapat diubah di pengaturan | Must | Dialog `mode=settings` mengubah `guidance` ([dashboard-onboarding.mjs:75](../landing/dashboard-onboarding.mjs)) |
| ONB-04 | Fallback WebGL mati, katalog rusak, gagal tulis preferensi | Must | 3 matrix bukti terpisah lulus ([TODO.md:40](../TODO.md)) |

### 6.4 Dashboard Panel Profil Negara (PNL)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| PNL-01 | Panel untuk 48 negara memakai komponen yang sama | Must | Blok setara 48/48; tidak ada layout khusus 6/3 negara ([PROFILE-PANEL-DESIGN.md:8-30](../PROFILE-PANEL-DESIGN.md), kontrak R1) |
| PNL-02 | Kartu frasa: aksara, transliterasi, arti, tombol dengar (TTS), salin/simpan | Must | Dirender 48/48; tombol simpan menulis `extras.savedPhrases` dan bertahan setelah reload ([dashboard-app.mjs:1305-1308](../landing/dashboard-app.mjs)) |
| PNL-03 | Tab cerita: Tempat / Budaya / Etika | Must | 3 tab, keyboard, `aria-selected` ([PROFILE-PANEL-DESIGN.md:129](../PROFILE-PANEL-DESIGN.md)) |
| PNL-04 | Galeri foto terlihat (bukan `<details>`), panah + swipe | Must | 4 foto, caption + kredit + lisensi, tombol 44 px ([PROFILE-PANEL-DESIGN.md:137](../PROFILE-PANEL-DESIGN.md)) |
| PNL-05 | Kuis mini 1 pertanyaan dengan umpan balik + retry | Should | Benar/salah/retry lulus 4 viewport ([PROFILE-PANEL-DESIGN.md:145](../PROFILE-PANEL-DESIGN.md)) |
| PNL-06 | Jalur belajar 4 tahap interaktif (klik membuka Meja/Baca) | Should | Status selesai per tahap sesuai progres negara ([PROFILE-PANEL-DESIGN.md:155](../PROFILE-PANEL-DESIGN.md)) |
| PNL-07 | Negara tetangga (3 chip) → pindah negara | Must | 48/48 punya 3 id katalog valid ([PROFILE-PANEL-AUDIT.md:38](../PROFILE-PANEL-AUDIT.md)) |
| PNL-08 | Counter kunjungan "Atlas n/48" | Could | Bertambah saat negara dipilih; tersimpan per akun ([PROFILE-PANEL-AUDIT.md:29](../PROFILE-PANEL-AUDIT.md)) |
| PNL-09 | 4 state: loading, empty, error (+retry), partial | Must | Semua state dapat direproduksi + screenshot ([PROFILE-PANEL-DESIGN.md:290-342](../PROFILE-PANEL-DESIGN.md)) |
| PNL-10 | Panel full-width/bottom sheet di ≤900 px (375 & 768) | Must | Tidak ada 36 px bocor di 375; 768 tidak menyisakan 380 px ([PROFILE-PANEL-AUDIT.md:159](../PROFILE-PANEL-AUDIT.md)) |

### 6.5 Baca Dasar (BAS)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| BAS-01 | 48 paket bacaan, 4 topik (geografi, tempat, budaya, frasa) | Must | 48 HTTP 200, 192 topik, `complete=true` 48/48 ([TODO.md:48](../TODO.md)) |
| BAS-02 | Sumber + kredit foto per klaim/topik | Must | 264 URL rujukan, 153 foto lokal berkredit tercatat ([TODO.md:48](../TODO.md)) |
| BAS-03 | Pemulihan: data parsial, HTTP 503 retry, tanpa WebGL | Must | 3 skenario lulus ([TODO.md:50](../TODO.md)) |
| BAS-04 | Verifikasi editorial per klaim + uji pengguna | Should | **INCOMPLETE** — terbuka ([TODO.md:52](../TODO.md)) |

### 6.6 Meja Ekspedisi (DSP)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| DSP-01 | 4 tahap misi: Dengar & Tangkap (20 XP), Susun Frasa (25), Simulasi Dialog (20), Navigasi Rute 3D (35), lalu Cap (0) | Must | `STAGES` 5 entri; XP bertambah sekali per tahap ([dashboard-app.mjs:21-30](../landing/dashboard-app.mjs)) |
| DSP-02 | Tersedia untuk 48 negara dengan standar sama | Should | Sekarang **3/48** (JPN, IDN, KOR) — P0 kontrak menuntut 48 ([PROFILE-CONTENT-CONTRACT.md:545](../PROFILE-CONTENT-CONTRACT.md)) |
| DSP-03 | Umpan balik salah tidak membocorkan jawaban kecuali sebagai koreksi | Must | Aturan konten B9 ([PROFILE-CONTENT-CONTRACT.md:240](../PROFILE-CONTENT-CONTRACT.md)) |

### 6.7 Tantangan, Drill, Pemandu (QST)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| QST-01 | Tantangan Negara 2 babak (kawasan + cocokkan foto) untuk semua 48 negara | Must | `buildCountryStarter` 48-kompatibel; babak landmark butuh foto `chapter:tempat` ([dashboard-country-starter.mjs:43-69](../landing/dashboard-country-starter.mjs)) |
| QST-02 | Drill/Kartu Balik tanpa batas 6 negara | Should | Sekarang pool 6 `FEATURED_LAB` ([dashboard-app.mjs:128](../landing/dashboard-app.mjs)) |
| QST-03 | "Coba satu situasi" + "Ulangi yang keliru" untuk 48 negara | Should | Sekarang 3 negara ([TODO.md:58](../TODO.md)) |
| QST-04 | Pemandu menyusun rencana 5/10/15 menit; saran AI opsional lewat preview Node | Could | Lokal selalu jalan; AI HTTP 200 5,1 dtk pada uji terakhir ([TODO.md:67, 76](../TODO.md)) |
| QST-05 | Skor tantangan tidak mengubah XP misi | Must | Diuji ([TODO.md:64, 74](../TODO.md)) |

### 6.8 Jurnal, XP, Streak, Paspor (PRG)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| PRG-01 | Aktivitas tercatat per jenis: journal, training, dialogue, mission, quick, review, game, atlas | Must | 8 kind tervalidasi ([dashboard-activity.mjs:2](../landing/dashboard-activity.mjs)) |
| PRG-02 | XP & level dari pencapaian nyata; pengulangan tidak memberi XP ganda | Must | Bukti F4 masih **INCOMPLETE** ([TODO.md:34](../TODO.md)) |
| PRG-03 | Streak tanpa hukuman/soft streak (hari bolong tidak menghapus hasil) | Should | Kode sekarang masih reset tampilan streak saat gap (`streak: previous >= todayNumber - 1 ? run : 0`, [dashboard-activity.mjs:84](../landing/dashboard-activity.mjs)) — belum sesuai riset [PROFILE-PANEL-RESEARCH.md:159-168](../PROFILE-PANEL-RESEARCH.md) |
| PRG-04 | Kalender menampilkan tanggal, negara, kegiatan | Must | `renderCalendar` + "Kalender belajar" ([dashboard-journal-view.mjs:91-119](../landing/dashboard-journal-view.mjs)) |
| PRG-05 | Cap paspor hanya setelah tahap belajar tuntas (bukan sekadar kunjungan) | Must | Cap keluar saat 2 achievement stage selesai ([dashboard-activity.mjs:97-110](../landing/dashboard-activity.mjs)) |
| PRG-06 | Ulasan berjeda (SRS) dengan interval | Could | Belum ada (kontrak B11, [PROFILE-CONTENT-CONTRACT.md:267](../PROFILE-CONTENT-CONTRACT.md)) |

### 6.9 Profil Publik (PRF)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| PRF-01 | `/profil/<slug>` untuk 48 negara, HTTP 200, rute asing 404 | Must | 48/48 lengkap, 0 parsial, 192 foto ([TODO.md:231](../TODO.md), tes `profile.test.mjs`) |
| PRF-02 | Setiap profil: ringkasan, ≥3 fakta bersumber, 3 bab, frasa, peta, 4 foto berkredit | Must | `isCompleteEditorial` ([profile.mjs:151-155](../landing/profile.mjs)) |
| PRF-03 | Tautan kembali ke atlas memulihkan negara yang sama | Must | Diuji Jepang/Pakistan/Turkmenistan/Yaman ([TODO.md:234, 236](../TODO.md)) |
| PRF-04 | Ruang mendalam Jepang 3 topik | Could | Sekarang 1 negara saja; generalisasi/hapus per kontrak P2 ([PROFILE-CONTENT-CONTRACT.md:574](../PROFILE-CONTENT-CONTRACT.md)) |

### 6.10 Konten & Paritas (CNT)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| CNT-01 | Skema v2 `assets/profiles/<ID>.json` + `assets/dossiers/<ID>.json` | Must | 48 file lulus validator; belum ada (folder `assets/dossiers/` belum ada) |
| CNT-02 | Blok B1–B12 minimum P0 berlaku sama untuk 48 negara | Must | R1–R7 lulus 48/48 ([PROFILE-CONTENT-CONTRACT.md:79-107](../PROFILE-CONTENT-CONTRACT.md)) |
| CNT-03 | Skrip `audit-profile-parity.mjs` + tes paritas | Must | Belum ada (`scripts/` hanya `build-static.mjs`, `verify.ps1`) |
| CNT-04 | Hapus semua daftar hardcode negara khusus (FEATURED_LAB, expeditionIds, japan rooms) | Must | R5 ([PROFILE-CONTENT-CONTRACT.md:93-97](../PROFILE-CONTENT-CONTRACT.md)) |
| CNT-05 | Status LENGKAP/PARSIAL/KOSONG dihitung validator, bukan hardcode | Must | R4 ([PROFILE-CONTENT-CONTRACT.md:92](../PROFILE-CONTENT-CONTRACT.md)) |

### 6.11 Non-Fungsional (NFR)

| ID | Requirement | Prioritas | Acceptance criteria terukur |
|---|---|---|---|
| NFR-01 | Zero dependency npm untuk menjalankan aplikasi, tes, dan build | Must | 9 suite tes lolos dengan `node --test` tanpa `npm install` ([README.md:21](../README.md)) |
| NFR-02 | Aksesibilitas: fokus terlihat, keyboard, ARIA, kontras AA | Must | Kontras teks terverifikasi 14,47:1 / 13,81:1 ([DESIGN.md:24-27](../DESIGN.md)); fokus & Escape diuji ([TODO.md:110](../TODO.md)) |
| NFR-03 | `prefers-reduced-motion` mematikan animasi/parallax | Must | Diuji ([DESIGN.md:44](../DESIGN.md), [TODO.md:150](../TODO.md)) |
| NFR-04 | Responsif 375 / 768 / 1440 tanpa overflow horizontal | Must | Matrix per fitur di `landing/evidence/` |
| NFR-05 | Fallback tanpa WebGL untuk panel, pencarian, bacaan, Meja | Must | Bukti `no-webgl-final` onboarding/basics + journey tanpa WebGL ([TODO.md:40, 50, 140](../TODO.md)) |
| NFR-06 | Build statis lengkap 48 profil + 48 kartu + 48 basics + 3 ruang Jepang | Must | `verify.ps1` step 5 ([verify.ps1:71-83](../scripts/verify.ps1)) |
| NFR-07 | Performa: budget 48 landmark ≤ 12k tris (target audit) — aktual 21.272 tris | Should | Aktual 21.272 tris / 28 draw group; FPS GPU nyata belum diukur ([TODO.md:20](../TODO.md)) |
| NFR-08 | Tanpa kebocoran secret ke `dist/` | Must | `verify.ps1:99-119` |
| NFR-09 | GeoJSON gzip: 2.609.779 → 958.815 byte (−63,26%) | Could | Terverifikasi ([TODO.md:151](../TODO.md)) |
| NFR-10 | Uji perangkat fisik (HP/Safari) | Should | **UNVERIFIED** ([TODO.md:104, 241](../TODO.md)) |

---

## 7. Kesetaraan 48 Negara

### 7.1 Definisi status (kontrak P0)

Dievaluasi dari record kanonik, tier P0 ([PROFILE-CONTENT-CONTRACT.md:101-105](../PROFILE-CONTENT-CONTRACT.md)):

| Status | Definisi |
|---|---|
| **KOSONG** | Tidak ada `id`, atau tidak ada `summary`, atau tidak ada `identity.capital` |
| **PARSIAL** | Ada konten, tetapi ≥ 1 aturan P0 gagal |
| **LENGKAP** | Semua aturan P0 lulus (checklist §7 kontrak) |

### 7.2 Hukum Kesetaraan (Parity Law)

| Aturan | Isi | Rujukan |
|---|---|---|
| R1 | Set blok identik 48 negara (nama field, bentuk, enum) | [contract:89](../PROFILE-CONTENT-CONTRACT.md) |
| R2 | Lantai minimum identik 48 negara | [contract:90](../PROFILE-CONTENT-CONTRACT.md) |
| R3 | Seragam per tier: P0 48/48 dulu, baru P1; dilarang negara percontohan didahulukan | [contract:91](../PROFILE-CONTENT-CONTRACT.md) |
| R4 | Status dihitung validator, bukan hardcode | [contract:92](../PROFILE-CONTENT-CONTRACT.md) |
| R5 | Tidak ada mekanik "featured": FEATURED_LAB, DRILL_ITEMS, expeditionIds, japan rooms | [contract:93-97](../PROFILE-CONTENT-CONTRACT.md) |
| R6 | Foto bukan pengganti blok | [contract:98](../PROFILE-CONTENT-CONTRACT.md) |
| R7 | Halaman profil PARSIAL tetap jujur | [contract:99](../PROFILE-CONTENT-CONTRACT.md) |

### 7.3 Status saat ini (2026-12-25)

| Dimensi | Angka | Sumber |
|---|---|---|
| Profil publik `/profil/<slug>` lengkap | 48/48 | [TODO.md:231](../TODO.md), `profile.test.mjs` PASS hari ini |
| Paket Baca Dasar | 48/48 `complete=true` | [TODO.md:48](../TODO.md) |
| Data frasa di `ASIA_FACTS` & `/basics` | 48/48 | [PROFILE-PANEL-AUDIT.md:73, 78](../PROFILE-PANEL-AUDIT.md) |
| Misi Meja Ekspedisi | 3/48 (JPN, IDN, KOR) | [expedition-data.mjs:1,127,251](../landing/expedition-data.mjs) |
| Konten `FEATURED_LAB` & Drill | 6/48 | [dashboard-app.mjs:34,128](../landing/dashboard-app.mjs) |
| Ruang mendalam Jepang | 1/48 | [japan-topics.mjs:7](../landing/profile/japan-topics.mjs) |
| Landmark 3D | 48/48 | [verify-report.json](../landing/evidence/landmarks-2026-12-25/verify-report.json) |
| Foto chapter: tempat / budaya / frasa | 47/48 (SGP) / 47/48 (KWT) / 11/48 | [PROFILE-PANEL-AUDIT.md:99-103](../PROFILE-PANEL-AUDIT.md) |
| Blok konten v2 B1–B12 (P0) | **0/48** — belum dikerjakan | [PROFILE-CONTENT-CONTRACT.md:283-345](../PROFILE-CONTENT-CONTRACT.md), P7 blocked [TODO.md:15](../TODO.md) |

Catatan: "48/48 lengkap" saat ini berarti **lulus aturan lama** (ringkasan + 3 fakta + 3 bab + 1 frasa + 4 foto, [contract:36-42](../PROFILE-CONTENT-CONTRACT.md)), bukan standar P0 kontrak v2.

---

## 8. Retensi ±1 Tahun

Target mekanik (desain, belum terbukti pada pengguna Sapa Asia — [PROFILE-PANEL-RESEARCH.md:458](../PROFILE-PANEL-RESEARCH.md)):

| Mekanik | Target | Rujukan |
|---|---|---|
| **Soft streak** — hitung hari belajar & minggu aktif, tanpa reset, tanpa copy menyalahkan | Ganti resettable streak | [research:160-168](../PROFILE-PANEL-RESEARCH.md) |
| **SRS berjeda** — interval 1/3/7/14/30/60/120/240 hari, pertanyaan berbeda | Peluncur ulangan harian dibatasi | [research:136-147](../PROFILE-PANEL-RESEARCH.md), [contract:267](../PROFILE-CONTENT-CONTRACT.md) |
| **Tantangan harian 48 negara** | Mengganti kuis 6 negara | [contract:568](../PROFILE-CONTENT-CONTRACT.md) |
| **Ritme bertingkat** — kartu harian, misi mingguan, ekspedisi bulanan, uji kuartal, atlas tahunan | Semua opsional, tidak hangus | [research:149-157](../PROFILE-PANEL-RESEARCH.md) |
| **Kapasitas konten P2** | 48 × (7 bab × 350 kata + 24 frasa + 40 glosarium + latihan) | [contract:576](../PROFILE-CONTENT-CONTRACT.md) |
| **Guardrail** — tanpa kunci negara, tanpa leaderboard publik, notifikasi opt-in | Wajib | [research:159-168](../PROFILE-PANEL-RESEARCH.md) |

Metrik yang wajib diukur sebelum klaim "retensi 1 tahun": retensi kohort D1/D7/D30/W4/W12/M6; akurasi recall hari 14/30/90/180/365; kembali dalam 7 hari tanpa notifikasi; kesehatan gamifikasi (rasio quest ditinggalkan, laporan tekanan) ([research:170-177](../PROFILE-PANEL-RESEARCH.md)). Horizon observasi PRD: hari 120; tambahan 180/365 untuk klaim 1 tahun ([DASHBOARD-PRD.md:40](../DASHBOARD-PRD.md)).

---

## 9. Non-Goals & Batasan

| # | Non-goal / batasan | Alasan / rujukan |
|---|---|---|
| NG-1 | Mengunci negara atau topik inti di balik unlockable | Melanggar akses 48 negara ([DASHBOARD-PRD.md:9](../DASHBOARD-PRD.md)) |
| NG-2 | Leaderboard publik / kompetisi XP | Risiko gamification misuse ([research:127, 164](../PROFILE-PANEL-RESEARCH.md)) |
| NG-3 | Sinkronisasi akun lintas perangkat di fase ini | Butuh sesi terverifikasi + isolasi akun; baru rencana ([DASHBOARD-PLAN.md:43](../DASHBOARD-PLAN.md)) |
| NG-4 | Audio rekaman per frasa (sekarang hanya TTS Web Speech) | Aset biner + lisensi suara belum ada; P2 ([contract:575](../PROFILE-CONTENT-CONTRACT.md)) |
| NG-5 | Terjemahan UI multi-bahasa | Tidak ada di codebase ([contract:68](../PROFILE-CONTENT-CONTRACT.md)) |
| NG-6 | Data CIA World Factbook | Sudah sunset; jangan dijadikan pipeline ([research:20](../PROFILE-PANEL-RESEARCH.md)) |
| NG-7 | Foto berlisensi NC/ND, fair use, atau tanpa lisensi | Dilarang kontrak B7 ([contract:213-214](../PROFILE-CONTENT-CONTRACT.md)) |
| NG-8 | Klaim sepihak soal wilayah sensitif (PSE, ISR, CYP, ARM/AZE, GEO, TUR) | Pakai kerangka netral UN M49 + keputusan editorial terpisah ([research:463, 437-438](../PROFILE-PANEL-RESEARCH.md)) |
| NG-9 | Situs/API yang memblokir bot (Britannica, Forvo, Smithsonian, Met) sebagai satu-satunya dasar klaim | Belum terverifikasi langsung ([research:460](../PROFILE-PANEL-RESEARCH.md)) |
| NG-10 | Dependency npm baru / framework | Zero npm deps prinsip repo ([AGENTS.md:44](../AGENTS.md)) |
| NG-11 | Commit/push/deploy tanpa persetujuan | STOP-GATE ([AGENTS.md:36](../AGENTS.md)) |
| NG-12 | Mengarang field/endpoint yang belum ada; UI harus jujur soal data kosong | [AGENTS.md:46](../AGENTS.md) |

---

## 10. Risiko & Asumsi

| Risiko | Dampak | Mitigasi | Rujukan |
|---|---|---|---|
| Konten 48 negara dikerjakan tanpa kontrak | Field beda, UI pecah | Skema v2 + validator + status partial | [research:469](../PROFILE-PANEL-RESEARCH.md) |
| Lisensi per berkas salah dianggap bebas | Takedown | Metadata lisensi + review; tolak NC/ND | [research:470](../PROFILE-PANEL-RESEARCH.md) |
| Landmark 3D terlalu berat | FPS turun | Sudah 21.272 tris > target audit ≤12k; ukur FPS GPU nyata | [TODO.md:20](../TODO.md) |
| Gamifikasi menekan pengguna | Pengguna kabur | Soft streak, tanpa leaderboard | [research:472](../PROFILE-PANEL-RESEARCH.md) |
| Fakta cepat berubah | Panel basi | `asOf` + tanggal akses + review tahunan | [research:473](../PROFILE-PANEL-RESEARCH.md) |
| Wikipedia API rate limit (429) | Pipeline berhenti | Backoff 5 detik + cache | [research:11, 474](../PROFILE-PANEL-RESEARCH.md) |
| Uji hanya emulasi Chromium | Bug Safari/HP lolos | Catat UNVERIFIED; uji fisik belum | [TODO.md:104](../TODO.md) |
| P6 selesai (2026-12-25); `verify.ps1` exit 0 pasca-P6 | Gate rilis tinggal QA browser P8 | Jalankan QA browser final di P8 sebelum klaim rilis ([TODO.md:14](../TODO.md)) | `landing/evidence/profile-panel-2026-12-25/verify-report.json` |

Asumsi:

| # | Asumsi | Konsekuensi bila salah |
|---|---|---|
| AS-1 | Node 20+ (teruji 24.18.0) tersedia; tanpa npm install | Runtime gagal di lingkungan tanpa Node |
| AS-2 | Pengguna mau belajar tanpa akun eksternal (Akun Demo cukup) | Butuh backend auth publik |
| AS-3 | Browser mendukung WebGL; fallback untuk yang tidak | Pengalaman 3D hilang, konten HTML tetap |
| AS-4 | Konten bersumber URL https stabil (Wikimedia, UNESCO, NPS, dll) | Rujukan mati, audit sumber gagal |
| AS-5 | Nara AI hanya untuk preview lokal (butuh kunci TokenRouter + backend + kuota di produksi) | Fitur AI mati di build statis ([TODO.md:76](../TODO.md)) |

---

## 11. Peta Dokumen Turunan

| Dokumen | Isi | Status |
|---|---|---|
| [docs/FEATURES.md](FEATURES.md) | Katalog fitur + status nyata + bukti | dokumen ini dibuat 2026-12-25 |
| [docs/ROADMAP.md](ROADMAP.md) | Fase, gate, status, pemilik lane | dokumen ini dibuat 2026-12-25 |
| [docs/GLOSSARY.md](GLOSSARY.md) | Istilah domain, teknis, agent | dokumen ini dibuat 2026-12-25 |
| [DESIGN.md](../DESIGN.md) | Sistem desain (palet, tipografi, motion) | ada |
| [PROFILE-PANEL-DESIGN.md](../PROFILE-PANEL-DESIGN.md) | Blueprint panel v2 (IA 10 blok, `pf-*`, 4 state) | ada |
| [PROFILE-CONTENT-CONTRACT.md](../PROFILE-CONTENT-CONTRACT.md) | Kontrak konten kanonik 48 profil (B1–B12, R1–R7, P0/P1/P2) | ada |
| [PROFILE-PANEL-AUDIT.md](../PROFILE-PANEL-AUDIT.md) | Audit panel v1 + paritas 48 + landmark | ada |
| [PROFILE-PANEL-RESEARCH.md](../PROFILE-PANEL-RESEARCH.md) | Riset UI, retensi, sumber, landmark | ada |
| [TODO.md](../TODO.md) | Papan kerja aktif P1–P8 + bukti | ada |
| `docs/ARCHITECTURE.md`, `docs/WORKFLOW.md`, `docs/QA-VERIFICATION.md`, `docs/IMPLEMENTATION-PLAN.md` | Dikelola lane lain | ditulis paralel (2026-12-25) |
| Dokumen legacy: `PLAN.md`, `LANDING-PLAN.md`, `LANDING-ROADMAP.md`, `DASHBOARD-PRD.md`, `DASHBOARD-ROADMAP.md`, `DASHBOARD-PLAN.md`, `COUNTRY-PROFILE-PLAN.md` | Sumber detail/historis | ada |
