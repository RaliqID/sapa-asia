# Sapa Asia

Aplikasi web pembelajaran budaya, geografi, dan bahasa untuk 48 negara Asia. Dibangun dengan JavaScript ESM murni (tanpa `npm install`) serta aset Three.js lokal yang sudah dibundel di dalam repositori.

## Fitur Utama

- **Landing Atlas 3D (`/landing/`)**: peta relief Asia 3D interaktif (pesawat merah, awan lembut, plateau scroll pemaaf, rail bab `01/02/03`), Atlas terbuka tanpa kotak kiri, pratinjau cepat 48 negara, Meja Ekspedisi 3D PBR terkompresi (`1,73 MB`), dan kartu Boarding Pass ekspedisi.
- **48 Profil Negara (`/profil/<slug-negara>/`)**: ringkasan, tempat ikonik, budaya, **Editorial Phrasebook Folio** dengan 336 tombol pengucapan statis, peta koordinat SVG terkompresi (~80–90% lebih ringan untuk Indonesia/Tiongkok), 192 foto berkredit, metadata Open Graph / Twitter / JSON-LD `LearningResource`, serta tiga ruang mendalam Jepang (`/profil/jepang/{jelajah,budaya,bahasa}`).
- **Autentikasi & Keamanan (`/masuk/`)**:
  - Registrasi dan masuk memakai password hashing `scrypt` di server, bot shield (honeypot, challenge bertanda tangan HMAC, batas waktu isi), dan cookie sesi `HttpOnly` + `SameSite=Lax`.
  - Verifikasi email dan **Lupa Kata Sandi** dengan OTP 6 digit via Gmail SMTP (`smtp.gmail.com:465`) atau alternatif Resend API.
  - **Ubah Kata Sandi**, daftar **Sesi Aktif**, cabut sesi satuan (dengan proteksi IDOR), **Keluar dari semua perangkat**, dan **Hapus Akun permanen** self-serve (konfirmasi ganda `HAPUS` + kata sandi) di panel profil.
  - Dukungan **Google Sign-In** (OAuth 2.0 Web Client ID) dengan sinkronisasi bahasa otomatis `ID`/`EN` dan **autentikasi 2 faktor TOTP (RFC 6238)** murni `node:crypto` untuk Owner/Pengurus.
  - **Console Owner & Pengurus (`/admin`)**: 6 ruang kendali (Ringkasan & peringkat penjelajah, Pengguna & RBAC `owner/admin/user`, Keamanan & Audit + 2FA TOTP + ekspor CSV anti formula-injection, Sesi Global, Pengaturan Situs + banner pengumuman global ID/EN, Integritas Sistem).
  - Header keamanan OWASP (`CSP`, `ADMIN_CSP`, `CORP`, `HSTS`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`), halaman `404` editorial bermerek, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml` (54 URL), rotasi otomatis `security-audit.log` (`2 MB`), serta caching `ETag` + `304 Not Modified` pada aset statis tanpa mengorbankan `no-store` pada API & HTML.
- **Dashboard Ekspedisi (`/dashboard/`)**:
  - **Onboarding Identitas 5 Pertanyaan** (menghasilkan profil & gelar penjelajah), **Panduan Nara** (`driver.js` spotlight), serta **Command Palette (`Ctrl+K` / `Cmd+K`)** lintas 12 bahasa & 48 negara.
  - **01 Jelajah (Atlas 3D)**: 48 negara terbuka sejak awal, 3 mode langit (`Pagi / Senja / Malam`), bacaan dasar 192 topik bersumber, dan pintasan langsung ke Asisten Nara.
  - **02 Bahasa (Ruang Bahasa & SRS)**: 12 kursus bahasa Asia aktif (36 topik berurutan dengan audio neural **810 klip MP3 statis**, latihan terkunci, dialog murni bahasa target termasuk RTL Arab), **Sertifikat Lulus Bahasa PNG (1200×760)** saat 3/3 topik tuntas, serta Dek Hafalan SRS SM-2 lintas 48 negara.
  - **03 Quest 10 Pos**: jalur 10 pos per negara, **Live Chronometer** (`MM:SS` + bonus `Kilat`/`Sigap`/`Teliti`), tantangan harian 3 ronde, 3 hati, kombo, dan stempel penaklukan.
  - **04 Pulau Festival 3D**: kepulauan interaktif 3D dwibahasa (`ID`/`EN` lewat `mg-i18n-en.mjs`), 4 misi pusaka utama, kuis India dwibahasa, alur kurir Indonesia, 6 bangunan *walk-in*, 16 foto budaya warisan, **56 klip suara cutscene ID/EN**, serta SFX prosedural.
  - **Mini-Game (7 gim Asia)**: `Berburu Trivia`, `Lompat Rute`, `Tebak Kota`, `Kuis Peta Bendera` (peta Asia datar, penanda arah kompas, dwibahasa ID/EN), **PPOPPI** (dalgona `1280×720`, 10 bentuk, 3 mode, 3 kesulitan, Crack Meter, 4 skin, 3 tema, BGM/SFX WebAudio), `Sushi Master` (kanvas `1920×1080`, mode Karir & Tanpa Batas, toko, resep, pencapaian), dan **Congklak Challenge** (7×7, 14 lubang + 2 lumbung, 98 biji, AI Minimax, Multiplayer Lokal, Latihan, Tutorial 5 langkah, 3 tema papan, simpan/lanjut, 5 pencapaian).
  - **05 Meja Ekspedisi 3D**: buku catatan, peta Asia/siluet negara dinamis dengan tekstur PBR PolyHaven CC0, paspor & stempel kayu 3D, serta optimalisasi GPU idle sleep.
  - **Kalender Belajar & Asisten Nara**: kalender jejak harian dengan target XP (`50/100/150`) & grafik mingguan 7 hari, rencana belajar adaptif context-aware lintas tahap (dengan handoff `Tanya Nara` 1 klik), serta **dukungan lampiran gambar (Vision)** lewat unggah, tempel `Ctrl+V`, atau drag & drop (kompresi Canvas otomatis yang menghapus EXIF, validasi magic bytes PNG/JPEG/WebP, anti-SVG/SSRF, dan lightbox `Escape`).

## Mulai Cepat

### Prasyarat

- **Node.js 20+** (teruji pada Node.js v24.18.0).
- Tidak memerlukan `npm install` untuk menjalankan aplikasi, suite tes, maupun build statis.

### Unduh Repositori

```bash
git clone https://github.com/RaliqID/sapa-asia.git
cd sapa-asia
```

Untuk unduhan cepat (snapshot terbaru saja):

```bash
git clone --depth 1 https://github.com/RaliqID/sapa-asia.git
cd sapa-asia
```

### Menjalankan Server Lokal

- **Windows (satu klik)**: jalankan [`jalankan.bat`](jalankan.bat). Server otomatis memilih port kosong (default `4242` bila tersedia di `.env`) dan membuka browser. Gunakan [`stop.bat`](stop.bat) untuk menghentikan server dengan bersih.
- **Lintas OS (terminal)**:

```bash
node landing/preview.mjs
```

Alamat aktif akan tercetak di terminal (misalnya `http://127.0.0.1:4242/landing/`).

## Panduan Singkat Juri (30 Detik)

1. Buka `/landing/` untuk mencoba scroll Atlas 3D, klik negara langsung di peta terbuka, dan gulir ke Meja Ekspedisi 3D serta Boarding Pass.
2. Buka `/profil/indonesia`, `/profil/jepang`, dan `/profil/china` untuk melihat Editorial Phrasebook Folio dan memutar audio pengucapan statis (`0` dependensi TTS browser).
3. Buka URL sembarang (misalnya `/halaman-uji-404`) untuk memverifikasi halaman `404` editorial bermerek dengan jalan pintas 5 kawasan.
4. Buka `/masuk` untuk masuk ke `/dashboard` (bila memakai Google Sign-In lokal, pastikan `http://127.0.0.1:4242` dan `http://localhost:4242` terdaftar di *Authorized JavaScript origins* Google Cloud Console agar tidak muncul `403` origin pada konsol).
5. Di `/dashboard`, tekan `Ctrl+K` untuk lompat antar 12 bahasa & 48 negara, coba `Pagi / Senja / Malam` di Atlas 3D, Ruang Bahasa / Dialog RTL Arab, Quest 10-Pos ber-chronometer, serta Meja Ekspedisi 3D.

## Lisensi Aset & Atribusi

- **Peta & relief**: NASA Earth Observatory (Blue Marble), Natural Earth (Public Domain), Mapzen Terrain Tiles.
- **Foto 48 negara**: Wikimedia Commons dengan tautan penulis & lisensi (`CC BY` / `CC BY-SA` / `Public Domain`) di masing-masing halaman profil.
- **Model & tekstur Meja 3D & Pulau 3D**: Poly Haven (`CC0 1.0`), serta aset komunitas `ASIA3D` & `POLYFORK` (`CC BY 4.0`, detail atribusi di `landing/media/minigame/{ASIA3D,POLYFORK}-CC-BY-4.0.txt`).
- **Musik latar fantasy tenang (CC0 1.0 Public Domain)**: *Rising Moon* (`RandomMind`), *A New Town* & *Town Theme* (`cynicmusic`), serta *The Field of Dreams* (`pauliuw`), seluruhnya di-mastering seragam ke `-20,9 LUFS` (detail tautan sumber di `landing/media/minigame/CC0-LICENSE.txt`).
- **Audio pengucapan (810 klip MP3 statis, `7,49 MB`) & cutscene Pulau 3D (56 klip ID/EN)**: disintesis offline memakai bobot default **OmniVoice** (`CC-BY-NC`, **non-komersial**). Tidak ada kode sumber `VoiceStudio` (`AGPL-3.0`) yang disalin ke repositori ini; untuk rilis komersial, bobot/klip audio wajib diganti dengan penyedia berlisensi komersial.

## Konfigurasi Opsional (`.env`)

Salin [`.env.example`](.env.example) menjadi `.env`. File `.env` dan folder `.local/` sudah dikecualikan di [`.gitignore`](.gitignore) dan **tidak boleh** di-commit atau di-push.

| Variabel | Fungsi |
| --- | --- |
| `PORT` | Port lokal pilihan (otomatis pindah ke port bebas jika terpakai) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Mengaktifkan Google Sign-In di `/masuk` (tambahkan `http://127.0.0.1:4242` dan `http://localhost:4242` pada *Authorized JavaScript origins*) |
| `TOKENHARBOR_API_KEY` | Kunci API untuk **Asisten Nara** (teks & pembacaan gambar) pada server Node.js lokal |
| `NARA_PROVIDER_URL`, `NARA_AI_MODEL` | Endpoint dan model kompatibel OpenAI (default `https://tokenharbor.ai/v1/chat/completions`, `deepseek-v4.1-flash:free`) |
| `AUTH_GMAIL_ONLY`, `AUTH_SESSION_SECRET` | Batasan registrasi `@gmail.com` (`1`/`0`) dan secret penandatanganan sesi |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Pengiriman OTP registrasi & reset kata sandi lewat Gmail SMTP TLS (disarankan menggunakan 16 huruf *App Password*) |
| `RESEND_API_KEY` | Alternatif opsional HTTP API Resend jika SMTP belum diisi |

Tanpa `TOKENHARBOR_API_KEY` atau pada build statis `dist/`, aplikasi tetap berjalan dengan panduan belajar ringkas lokal.

## Verifikasi dan Build Statis

### Gerbang Verifikasi Penuh (Windows PowerShell)

```powershell
powershell -ExecutionPolicy Bypass -File scripts\verify.ps1
```

Skrip ini memvalidasi sintaks seluruh 212 modul `.mjs`, menjalankan seluruh 23 suite tes Node (169 tes), membangun `dist/`, memeriksa kelengkapan 48 profil/kartu/paket Dasar, serta memastikan `.env` dan modul server tidak bocor ke `dist/`.

### Perintah Manual (Lintas OS)

```bash
# Jalankan seluruh tes Node
node --test landing/test/*.test.mjs

# Bangun artefak statis ke dist/
node scripts/build-static.mjs
```

## Status Komponen

| Area | Status | Ringkasan |
| --- | --- | --- |
| Landing Atlas 3D & 48 Profil Negara | Selesai | 48 profil lengkap, 192 foto unik, 3 ruang Jepang |
| Autentikasi, OWASP RBAC, 2FA TOTP & Console `/admin` | Selesai | `scrypt`, OTP Gmail, Google Sign-In (`ID`/`EN`), 2FA TOTP RFC 6238, `X-CSRF-Token`, rotasi log audit, `ETag/304`, Console 6 ruang kerja |
| Ruang Bahasa & SRS SM-2 | Selesai | 12 bahasa aktif (36 topik) + ulasan kartu 48 negara |
| Mini-Game (7 gim Asia) | Selesai | 4 gim geografi/peta Asia datar + **PPOPPI** + **Sushi Master** + **Congklak Challenge** 7×7; hub ilustrasi, dwibahasa ID/EN penuh |
| Quest 10 Pos & Pulau Festival 3D | Selesai | Jalur 10 pos + tantangan harian; kepulauan 3D dwibahasa (`ID`/`EN`), 4 misi pusaka, 56 klip cutscene, 16 foto budaya |
| Meja Ekspedisi 3D | Selesai | Tekstur 48 negara dinamis, cache `themeKey` & LRU, bebas lag `pointermove` |
| Kalender Belajar & Asisten Nara (Vision) | Selesai | Equal-height studio, paste/drag-drop/upload gambar, validasi magic bytes, lightbox |

## Struktur Repositori

```text
.
├── assets/
│   ├── geo/                     # Katalog 48 negara dan GeoJSON Asia
│   └── profiles/                # 48 data editorial profil negara (ISO3.json)
├── landing/
│   ├── world.html / .mjs        # Landing Atlas 3D
│   ├── auth.html / auth-api.mjs # Autentikasi, bot shield, OTP, Google Sign-In
│   ├── totp.mjs                 # Autentikasi 2 faktor RFC 6238 TOTP (privat 404)
│   ├── admin.html / admin-api.mjs # Console Owner & Pengurus (RBAC, CSRF, audit CSV)
│   ├── site-banner.mjs          # Banner pengumuman global ID/EN
│   ├── smtp-client.mjs          # Klien Gmail SMTP TLS & alternatif Resend
│   ├── dashboard.html / -app.mjs# Shell dashboard 5 tahap + onboarding identitas
│   ├── dashboard-learning.mjs   # Koordinator Asisten Nara & timer sesi
│   ├── dashboard-coach-media.mjs# Kompresi gambar Canvas (strip EXIF) & lightbox
│   ├── dashboard-coach-plan.mjs # Rencana belajar adaptif & pemilih negara
│   ├── dashboard-expedition.mjs # Meja Ekspedisi 3D & panel arsip
│   ├── dashboard-expedition-views.mjs # Helper render tab & panggung Meja Ekspedisi
│   ├── dashboard-profile-drawer.mjs   # Drawer profil, pengaturan & sesi aktif
│   ├── dashboard-profile-settings.mjs # HTML tab pengaturan (Umum/Data/Keamanan)
│   ├── dashboard-profile-drawer.css   # Gaya drawer pengaturan & unggah avatar
│   ├── avatar-upload.mjs        # Kompresi center-crop avatar 256px (tanpa EXIF)
│   ├── progress-backup.mjs      # Ekspor/impor cadangan progres JSON (allowlist)
│   ├── desk-textures.mjs        # Tekstur dinamis 48 negara (cache themeKey + LRU)
│   ├── expedition-table.mjs     # Renderer Three.js Meja 3D (shadow terkelola)
│   ├── nara-study-api.mjs       # Endpoint lokal AI teks & vision (magic-byte guard)
│   ├── dashboard-language.mjs   # Ruang Bahasa 12 bahasa (36 topik) & Dek SRS
│   ├── dashboard-quest.mjs      # Quest 10 Pos & tantangan harian
│   ├── dashboard-minigame.mjs   # Pulau Festival 3D (dwibahasa ID/EN)
│   ├── globeskip/               # Hub mini-game (7 gim Asia, `ppoppi/`, `congklak/`, `sushi/`, i18n)
│   ├── minigames/               # 17 modul Pulau 3D (4 misi pusaka, mg-i18n-en.mjs, SFX/voice)
│   ├── vendor/                  # Three.js, Basis transcoder, dan driver.js lokal
│   └── test/                    # 23 suite tes Node (`node --test`, 169 tes)
├── scripts/
│   ├── build-static.mjs         # Generator build statis ke dist/
│   ├── audit-profile-parity.mjs # Auditor 19 aturan paritas 48 negara
│   ├── manage-admin.mjs         # CLI Owner/Admin (create, promote, reset, disable-2fa)
│   └── verify.ps1               # Gerbang verifikasi otomatis (exit 0 = lolos)
├── jalankan.bat / stop.bat      # Peluncur & penghenti server lokal Windows
└── .env.example                 # Templat variabel lingkungan
```
