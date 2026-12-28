# Gelombang 3 · Asia Timur · Lane CHN + MNG + PRK

Tanggal: 2026-12-27 · Lane: P7 wave 3 (@fixer)
Kontrak: `PROFILE-CONTENT-CONTRACT.md` §2, §3, §4.2, §4.3, §5, §6.3, §7. Template: pilot `assets/profiles/IDN.json` + `assets/dossiers/IDN.json`.

## Hasil validator

`node scripts/audit-profile-parity.mjs --country <ID>` →

```
Detail CHN · status LENGKAP · 0 pelanggaran
Detail MNG · status LENGKAP · 0 pelanggaran
Detail PRK · status LENGKAP · 0 pelanggaran
```

`node scripts/audit-profile-parity.mjs` (penuh, 48 negara) → `Status: LENGKAP 48 · PARSIAL 0 · KOSONG 0`, `parityScore: 1.0000 (100.0%)`.

## File ditulis

Lane eksklusif (tidak menyentuh file negara lain, `landing/*.mjs`, `scripts/*`, `landing/test/*`):

- `assets/profiles/CHN.json`, `assets/profiles/MNG.json`, `assets/profiles/PRK.json` — schemaVersion 2 (aditif), `identity` bersumber, `facts` 6/6/5, `sections` 3 (`tempat`,`budaya`,`frasa`) 158/156/150 kata (CHN), 147/149/135 (MNG), 139/130/141 (PRK), `photos` 4 (lead + chapter `tempat`/`budaya`/`frasa`), `neighbors` 3 + `neighborsSource`, `sources` 8/6/6.
- `assets/dossiers/CHN.json`, `assets/dossiers/MNG.json`, `assets/dossiers/PRK.json` — `phrases` 10/10/11, `etiquette` 6/6/7, `glossary` 14/13/15, `exercises` listen 10 / build 4 / dialogue 2×3 giliran / route 3 checkpoint + 4 langkah / stamp, `review.items` 24/22/24.
- `landing/profile/photos/CHN/opera-beijing.webp`, `landing/profile/photos/CHN/wangfujing.webp`, `landing/profile/photos/MNG/morin-khuur.webp`, `landing/profile/photos/MNG/ulzii.webp`, `landing/profile/photos/PRK/jembatan-sonjuk.webp`, `landing/profile/photos/PRK/pyongyang.webp` (baru, 960 px lebar).
- File ini.

## Foto (PR-09) — penggantian

| Negara | File | Dimensi WebP | Lisensi | Sumber | Alasan ganti |
|---|---|---|---|---|---|
| CHN | `opera-beijing.webp` | 960×720 | CC0 1.0 | [File:2009, Beijing, Beijing opera, China - 1110436 (54582627505).jpg](https://commons.wikimedia.org/wiki/File:2009,_Beijing,_Beijing_opera,_China_-_1110436_(54582627505).jpg) — Jim van de Burgt | lama 500×667 < 960 (`Beijing_opera06.jpg` asli hanya 600×800 di Commons) |
| CHN | `wangfujing.webp` (baru) | 960×640 | CC BY-SA 2.0 | [File:Wangfujing Food Market (9466867096).jpg](https://commons.wikimedia.org/wiki/File:Wangfujing_Food_Market_(9466867096).jpg) — Nikolaj Potanin | foto bab `frasa` belum ada |
| MNG | `morin-khuur.webp` | 960×640 | CC BY 4.0 | [File:Morin Khuur performance in Ulaanbaatar.jpg](https://commons.wikimedia.org/wiki/File:Morin_Khuur_performance_in_Ulaanbaatar.jpg) — Quintin Soloviev | lama 800×533 < 960; berkas diganti gambar 960×640 dari sumber yang sama (karena unduhan baru melewati thumb 1280 px) |
| MNG | `ulzii.webp` (baru) | 960×640 | CC BY-SA 4.0 | [File:202408 Erdene Zuu Monastery 02.jpg](https://commons.wikimedia.org/wiki/File:202408_Erdene_Zuu_Monastery_02.jpg) — Jonashtand | foto bab `frasa` belum ada |
| PRK | `jembatan-sonjuk.webp` | 960×639 | CC BY-SA 2.0 | [File:3282 August 2013 in Pyongyang.jpg](https://commons.wikimedia.org/wiki/File:3282_August_2013_in_Pyongyang.jpg) — Shafquat Towheed | lama 800×600 < 960; dimensi metadata kini dicocokkan dengan WebP nyata |
| PRK | `pyongyang.webp` (baru) | 960×639 | CC BY-SA 2.0 | [File:3282 August 2013 in Pyongyang.jpg](https://commons.wikimedia.org/wiki/File:3282_August_2013_in_Pyongyang.jpg) — Shafquat Towheed | foto bab `frasa` belum ada |

Semua dikonversi `ffmpeg -vf scale=960:-1:flags=lanczos -c:v libwebp -quality 90`; lebar/tinggi dicek ulang dari header WebP (VP8) lewat Node dan cocok dengan `photos[].width/height` (dicek juga lewat `landing/test/profile.test.mjs`).

Catatan: dua file MNG (`morin-khuur.webp`, `ulzii.webp`) identik byte-for-byte (sumber sama untuk `ulzii.webp`, satu sumber berbeda dari lead). PRK: `jembatan-sonjuk.webp` dan `pyongyang.webp` sekarang memakai gambar berbeda dari sebelumnya (keduanya dari `File:3282 August 2013 in Pyongyang.jpg`); `sourceUrl` foto PRK menunjuk File Commons yang benar untuk tiap gambar.

## Bukti verifikasi `sourceQuote` (verbatim, normalisasi spasi, case-insensitive)

Skrip lokal: unduh halaman → simpan HTML/teks PDF ke `%TEMP%\opencode\wave3\pages` lalu cari kutipan (tanpa membaca halaman mentah ke output). Hasil:

```
== CHN profile quotes=10  MISS 0
== CHN dossier quotes=16  MISS 0
== MNG profile quotes=10  MISS 0
== MNG dossier quotes=16  MISS 0
== PRK profile quotes=9   MISS 0
== PRK dossier quotes=18  MISS 0
```

Sumber yang dipakai (semua berhasil diunduh 200):

- CHN: UNESCO WHC 439 (via Wayback 2026-12-24, `web.archive.org/web/20261224055258id_/…`; `whc.unesco.org` 403 ke bot), UNESCO ICH 00418, Palace Museum `intl.dpm.org.cn/about_us/126.html`, UN Data `iso/cn.html`, LTL School `basic-mandarin/`, Kedutaan Tiongkok di Nigeria `ng.china-embassy.gov.cn/eng/jrzg/ff/`.
- MNG: UNESCO WHC 1081 (via Wayback 2026-12-23), UNESCO ICH morin khuur 00068, UNESCO ICH Khöömei 00396, UN Data `iso/mn.html`, Invest Mongolia `regional-logistics-hub/`, Peace Corps Mongolia PDF (via Wayback `web/20250406115713if_/…`; `files.peacecorps.gov` 403).
- PRK: UNESCO WHC 1278 (via Wayback 2026-12-14), UNESCO ICH raengmyon 01695, UN Data `iso/kp.html`, NIKL `korean.go.kr/front_eng/roman/roman_01.do`, NIKL PDF (korean.go.kr download, teks diekstrak pymupdf).

Kutipan yang butuh pemilihan hati-hati: apostrof tipografis (`Mongolia’s`, `fiddle’s`) dipakai persis seperti di halaman; ENTITY HTML `&rsquo;`/`&lsquo;` diolah dulu sebelum pencocokan.

## Tes

`node --test landing/test/profile.test.mjs landing/test/profile-parity.test.mjs landing/test/country-basics.test.mjs` → 25 pass / 0 fail (`48 profil editorial lengkap, 0 parsial`, `192 foto terverifikasi secara HTTP`).

`node --test` semua `landing/test/*.test.mjs` → **60 pass / 1 fail**; fail tunggal di `landing/test/quest-and-srs.test.mjs:59-60` (`daily streak continues on consecutive days…`, `undefined !== 1`). File itu ditulis sesi lain pukul 17:27 pada hari yang sama (mtime 12/27/2026 17:27:42), di luar scope lane ini; tidak diubah.

## Yang tidak diverifikasi

- `sourceQuote` CHN/MNG `neighborsSource` menandai sumber lokasi/katalog, bukan klaim perbatasan (dicatat di field `note`).
- `photos` MNG lead (`lembah-orkhon.webp`) tidak diganti; dimensi/lisensi metadata lama dipertahankan.
Catatan: `ulzii.webp` memakai berkas Erdene Zuu (`File:202408 Erdene Zuu Monastery 02.jpg`) karena foto bab `frasa` belum ada; `morin-khuur.webp` memakai gambar Morin Khuur di Ulaanbaatar. Keduanya kini berbeda berkas (byte tidak identik).

Catatan foto: lead MNG (`lembah-orkhon.webp`) tidak diganti. Foto CHN `wangfujing.webp` memakai gambar gerobak makanan pasar Wangfujing (bukan tulisan nama jalan); caption menyebut pasar Wangfujing sesuai deskripsi Commons `Wangfujing Food Market`.
