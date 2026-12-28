# Sapa Asia

Aplikasi web pembelajaran budaya, geografi, dan bahasa untuk 48 negara Asia. Dibangun dengan JavaScript ESM murni (tanpa `npm install`) serta aset Three.js lokal yang sudah dibundel di dalam repositori.

## Fitur Utama

- **Landing Atlas 3D (`/landing/`)**: peta relief Asia 3D interaktif, pemilihan 48 negara, tur lima kawasan, dan pratinjau cepat.
- **48 Profil Negara (`/profil/<slug-negara>/`)**: ringkasan, tempat ikonik, budaya, frasa dasar, peta koordinat, dan 192 foto berkredit di lima kawasan Asia (Timur 5, Tenggara 11, Selatan 9, Tengah 5, Barat 18), termasuk tiga ruang mendalam Jepang (`/profil/jepang/`).
- **Autentikasi & Keamanan (`/masuk/`)**:
  - Registrasi dan masuk memakai password hashing `scrypt` di server, bot shield (honeypot, challenge bertanda tangan HMAC, batas waktu isi), dan cookie sesi `HttpOnly` + `SameSite=Lax`.
  - Verifikasi email dan **Lupa Kata Sandi** dengan OTP 6 digit via Gmail SMTP (`smtp.gmail.com:465`) atau alternatif Resend API.
  - **Ubah Kata Sandi**, daftar **Sesi Aktif**, cabut sesi satuan (dengan proteksi IDOR), dan **Keluar dari semua perangkat** di panel profil.
  - Dukungan **Google Sign-In** (OAuth 2.0 Web Client ID).
  - Header keamanan OWASP (`CSP`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`) dan audit log bermasker email tanpa menyimpan kata sandi/OTP/token mentah.
- **Dashboard Ekspedisi (`/dashboard/`)**:
  - **Onboarding Identitas 5 Pertanyaan** (menghasilkan profil & gelar penjelajah) serta **Panduan Nara** (`driver.js` spotlight) yang memandu tiap fitur.
  - **01 Jelajah (Atlas 3D)**: 48 negara terbuka sejak awal, bacaan dasar 192 topik bersumber, dan pintasan langsung ke Asisten Nara.
  - **02 Bahasa (Ruang Bahasa & SRS)**: 12 kursus bahasa Asia aktif (36 topik berurutan dengan audio, latihan, dialog; dimulai dari 3 bahasa inti Indonesia, Jepang, Inggris) serta Dek Hafalan SRS SM-2 lintas 48 negara.
  - **03 Quest 10 Pos**: jalur 10 pos per negara, tantangan harian 3 ronde, dan stempel penaklukan.
  - **04 Pulau Festival 3D**: dunia festival interaktif 3D dengan misi, lentera, dan artefak.
  - **05 Meja Ekspedisi 3D**: buku catatan, peta Asia/siluet negara dinamis dengan cache tekstur `themeKey` + LRU, paspor & stempel kayu 3D, serta optimalisasi render (shadow map terkelola, raycast ter-throttle 1x per `rAF`, hotspot `translate3d`).
  - **Kalender Belajar & Asisten Nara**: kalender jejak harian, checklist sesi adaptif 5/10/15 menit dengan timer, pemilih negara cepat yang dapat dicari, salin/simpan rencana ke catatan, serta **dukungan lampiran gambar (Vision)** lewat tombol unggah, tempel `Ctrl+V`, atau drag & drop (kompresi Canvas otomatis yang menghapus EXIF, validasi magic bytes PNG/JPEG/WebP, anti-SVG/SSRF, dan lightbox `Escape`).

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

Skrip ini memvalidasi sintaks seluruh 126 modul `.mjs`, menjalankan seluruh suite tes Node, membangun `dist/`, memeriksa kelengkapan 48 profil/kartu/paket Dasar, serta memastikan `.env` dan modul server tidak bocor ke `dist/`.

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
| Autentikasi, Bot Shield & Gmail SMTP OTP | Selesai | `scrypt`, reset OTP, sesi aktif, revoke/IDOR guard, Google Sign-In |
| Ruang Bahasa & SRS SM-2 | Selesai | 12 bahasa aktif (36 topik) + ulasan kartu 48 negara |
| Quest 10 Pos & Pulau Festival 3D | Selesai / berjalan paralel | Jalur 10 pos + tantangan harian; pengembangan lanjut Pulau 3D aktif di jalur tim |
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
│   ├── dashboard-minigame.mjs   # Pulau Festival 3D
│   ├── vendor/                  # Three.js, Basis transcoder, dan driver.js lokal
│   └── test/                    # Suite tes Node (`node --test`)
├── scripts/
│   ├── build-static.mjs         # Generator build statis ke dist/
│   └── verify.ps1               # Gerbang verifikasi otomatis (exit 0 = lolos)
├── jalankan.bat / stop.bat      # Peluncur & penghenti server lokal Windows
└── .env.example                 # Templat variabel lingkungan
```
