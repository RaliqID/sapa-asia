# Sapa Asia

Aplikasi web pembelajaran budaya, geografi, dan frasa dasar untuk 48 negara Asia. Proyek ini dibangun dengan JavaScript ESM murni (tanpa langkah `npm install`) dan Three.js lokal yang sudah dibundel di dalam repositori.

## Fitur yang Tersedia

- **Landing Atlas 3D (`/landing/`)**: peta relief Asia 3D interaktif, tur kawasan, pemilihan 48 negara, dan pratinjau cepat.
- **48 Profil Negara Lengkap (`/profil/<slug-negara>/`)**: ringkasan, tempat ikonik, budaya, frasa dasar, peta koordinat, dan 192 foto terverifikasi di lima kawasan Asia (Timur 5, Tenggara 11, Selatan 9, Tengah 5, Barat 18).
- **Tiga Ruang Mendalam Jepang (`/profil/jepang/`)**: atlas relief 3D Jepang, portal 2.5D, serta tiga ruang topik khusus.
- **Masuk dan Akun Demo (`/masuk/`)**: dukungan Google Identity Services (opsional) dan **Akun Demo** lokal tanpa memerlukan server autentikasi eksternal.
- **Dashboard Ekspedisi (`/dashboard/`)**:
  - **F1 · Onboarding dan Pilih Tujuan**: semua 48 negara terbuka sejak awal tanpa penguncian, pilihan mode panduan dari Nara, pencarian katalog, skip, pengaturan ulang, dan fallback saat WebGL mati atau data gagal dimuat.
  - **F2 · Bacaan Dasar 48 Negara**: 48 paket bacaan terstruktur (192 topik) beserta rujukan sumber dan foto berkredit.
  - **Latihan Situasi Nara dan Jurnal**: latihan satu situasi (Jepang, Indonesia, Korea Selatan), pengulangan butir keliru, pelacak aktivitas/streak/paspor lokal, serta panduan belajar AI opsional melalui preview Node.js lokal.

## Mulai Cepat

### Prasyarat

- **Node.js 20+** (teruji pada Node.js v24.18.0).
- Tidak memerlukan `npm install` untuk menjalankan aplikasi, unit test, maupun build statis.

### Unduh Repositori

Untuk unduhan cepat (hanya versi terbaru tanpa seluruh riwayat arsip bukti QA):

```bash
git clone --depth 1 https://github.com/RaliqID/sapa-asia.git
cd sapa-asia
```

Atau unduh riwayat lengkap:

```bash
git clone https://github.com/RaliqID/sapa-asia.git
cd sapa-asia
```

### Menjalankan Server Lokal

- **Windows (paling cepat)**: klik ganda [`jalankan.bat`](jalankan.bat). Skrip ini menyalakan server lokal pada port bebas secara otomatis lalu membuka browser. Klik ganda [`stop.bat`](stop.bat) untuk menghentikan server beserta proses Node-nya dengan bersih.
- **Windows / macOS / Linux (terminal)**:

```bash
node landing/preview.mjs
```

Terminal akan mencetak alamat aktif (misalnya `http://127.0.0.1:<port>/landing/`). Server memilih port kosong secara otomatis sehingga tidak bentrok dengan layanan lokal lain.

## Konfigurasi Opsional (`.env`)

Aplikasi berjalan penuh memakai **Akun Demo** dan rencana belajar lokal tanpa berkas `.env`. Bila ingin mengaktifkan Google Sign-In atau saran AI Nara secara lokal:

1. Salin [`.env.example`](.env.example) menjadi `.env`.
2. Isi variabel yang dibutuhkan:
   - `GOOGLE_CLIENT_ID` — Web Client ID dari Google Cloud Console (opsional).
   - `TOKENROUTER_API_KEY` — kunci API TokenRouter untuk saran AI Nara di preview lokal (opsional; tidak pernah ikut masuk ke hasil build statis `dist/`).

Berkas `.env` sudah dikecualikan di [`.gitignore`](.gitignore) dan tidak boleh di-commit.

## Verifikasi dan Build Statis

### Gerbang Verifikasi Lengkap (Windows PowerShell)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\verify.ps1
```

Skrip ini memeriksa sintaks seluruh modul `.mjs`, menjalankan seluruh suite tes Node, membangun `dist/`, memastikan seluruh 48 profil/kartu/paket Dasar lengkap, memverifikasi tidak ada impor relatif yang putus, serta memastikan `.env` dan modul server tidak bocor ke `dist/`.

### Perintah Manual (Lintas OS)

```bash
# Jalankan seluruh unit & integration test
node --test landing/test/*.test.mjs

# Bangun versi statis siap deploy ke folder dist/
node scripts/build-static.mjs
```

## Status Progres dan Tahap Berikutnya

| Area | Status | Catatan |
| --- | --- | --- |
| Landing Atlas 3D dan 48 Profil Negara | Selesai (terverifikasi) | 48 profil lengkap, 192 foto unik, 3 ruang mendalam Jepang |
| Latihan Situasi Nara | Selesai (terverifikasi) | Dialog kontekstual dan ulangi butir keliru (Jepang, Indonesia, Korea Selatan) |
| Dashboard F1 · Onboarding dan 48 Tujuan | PASS fungsional | 375/768/1440 px dan fallback teruji; uji HP fisik belum dilakukan |
| Dashboard F2 · Bacaan Dasar 48 Negara | PASS fungsional | 48 paket HTTP 200; audit editorial per klaim dan uji pengguna masih terbuka |
| Dashboard F3–F5 · Pahami/Terapkan, Paspor, Ulasan Berjeda | Belum selesai | Rencana dan kriteria penerimaan tercatat di `DASHBOARD-PLAN.md` |

## Struktur Repositori

```text
.
├── assets/
│   ├── geo/                 # Katalog 48 negara dan GeoJSON Asia
│   └── profiles/            # 48 data editorial profil negara (ISO3.json)
├── landing/
│   ├── world.html / .mjs    # Landing Atlas 3D
│   ├── auth.html / .mjs     # Halaman masuk dan Akun Demo
│   ├── dashboard.html / .mjs# Dashboard ekspedisi, F1 onboarding, F2 Dasar, Nara
│   ├── preview.mjs          # Server lokal Node.js (auto-port, gzip GeoJSON)
│   ├── profile.mjs          # Renderer 48 profil, kartu, dan paket Dasar
│   ├── profile/             # Modul profil negara dan 3 ruang Jepang
│   ├── vendor/              # Three.js dan Basis transcoder lokal
│   ├── test/                # Suite tes Node (`node --test`)
│   ├── qa/                  # Skrip verifikasi browser Playwright
│   └── evidence/            # Arsip bukti pengujian terverifikasi
├── scripts/
│   ├── build-static.mjs     # Generator build statis ke dist/
│   └── verify.ps1           # Gerbang verifikasi otomatis (exit 0 = lolos)
├── jalankan.bat             # Peluncur satu klik untuk Windows
└── .env.example             # Templat variabel lingkungan opsional
```

## Peta Dokumen Proyek

- [`PLAN.md`](PLAN.md) — rencana induk proyek Sapa Asia.
- [`DASHBOARD-PRD.md`](DASHBOARD-PRD.md) — spesifikasi produk dashboard jelajah bebas.
- [`DASHBOARD-ROADMAP.md`](DASHBOARD-ROADMAP.md) — peta fase F1–F5 dan gerbang penerimaan.
- [`DASHBOARD-PLAN.md`](DASHBOARD-PLAN.md) — rencana teknis implementasi dashboard.
- [`COUNTRY-PROFILE-PLAN.md`](COUNTRY-PROFILE-PLAN.md) — standar penyusunan 48 profil negara.
- [`TODO.md`](TODO.md) — catatan progres, matriks verifikasi, dan temuan terbuka.
