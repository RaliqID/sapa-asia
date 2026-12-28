# Content Wave 1 P0 · Lane LAO/MMR/TLS

Tanggal: 2026-12-25 (akses sumber) · ditulis 2026-12-27 · Lane: P7 gelombang 1 (@fixer)

## Hasil validator per negara

`node scripts/audit-profile-parity.mjs --country <ID>` →

```
Detail LAO · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
Detail MMR · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
Detail TLS · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

Catatan: skrip audit memproses 48 negara dalam satu jalan dan menulis `assets/reports/profile-parity.json`; exit code 1 selama masih ada negara lane lain yang belum LENGKAP. Detail per negara di atas yang dipakai sebagai bukti.

## Ringkasan isi

| | LAO | MMR | TLS |
|---|---|---|---|
| `summary` char / kalimat | 254 / 2 | 252 / 2 | 231 / 2 |
| `facts` | 7 | 7 | 7 |
| `sections` kata (tempat/budaya/frasa) | 164/142/129 | 145/130/144 | 163/163/154 |
| `phrases` | 8 | 10 | 12 |
| `etiquette` (kategori) | 6 (4) | 8 (5) | 7 (4) |
| `glossary` | 16 | 16 | 15 |
| `exercises.listen` / `build` | 8 / 4 | 10 / 4 | 11 / 4 |
| `exercises.dialogue` | 2 × 3 giliran | 2 × 3 giliran | 2 × 3 giliran |
| `exercises.route` checkpoint / step | 3 / 4 | 3 / 4 | 3 / 4 |
| `review.items` | 24 | 24 | 26 |
| `sources` profil / dossier | 9 / 7 | 9 / 8 | 10 / 9 |
| host berbeda (profil + dossier) | 7 | 11 | 9 |
| sumber `institutional` | 12 | 13 | 14 |

Foto (4 per negara, urutan lead → `tempat` → `budaya` → `frasa`, sudah diukur dari header WebP VP8):

| Negara | Lead | `tempat` | `budaya` | `frasa` |
|---|---|---|---|---|
| LAO | `mekong-phou-si.webp` 960×540 | `wat-xieng-thong.webp` 960×571 | `tak-bat.webp` 960×720 | `haw-kham.webp` 960×720 |
| MMR | `dataran-bagan.webp` 960×540 | `candi-ananda.webp` 960×720 | `pernis-bagan.webp` 960×708 | `paya-shwezigon.webp` 960×640 |
| TLS | `cristo-rei.webp` 960×686 | `areia-branca.webp` 960×638 | `menenun-tais.webp` 960×753 | `pasar-tais.webp` 960×539 |

## Foto: foto lama < 960 px diganti (PR-09)

| File | Masalah | Pengganti | Sumber Commons | Lisensi |
|---|---|---|---|---|
| `LAO/tak-bat.webp` | 700 px | 960×720 | `File:Alms_giving_ceremony_in_Luang_Prabang_1.jpg` (asli 4032×3024) | CC BY-SA 4.0, Christophe95 |
| `MMR/pernis-bagan.webp` | 700 px | 960×708 | `File:New_Bagan-U_Ba_Nyein-Lacquerware-36-2006-gje.jpg` (asli 2640×1948) | CC BY-SA 4.0, Gerd Eichmann |
| `TLS/areia-branca.webp` | 700 px | 960×638 | `File:Areia_Branca_Dili_Timor_Leste_2.jpg` (asli 6016×4000) | CC BY 4.0, Philip Nalangan |
| `TLS/menenun-tais.webp` | 612×820 | 960×753 | `File:Tais_weaving_in_Lospalos,_East_Timor.jpg` (asli 1500×1176) | Domain publik, Department of Information, Republic of Indonesia |

Catatan konversi: unduh `thumburl` 1280 px dari Commons API (`iiurlwidth=1280`), lalu `ffmpeg -vf "scale=960:-1:flags=lanczos" -c:v libwebp -q:v 90`. `-quality` (alias `-qscale:a`) di ffmpeg N-126497 menghasilkan file ~11 KB yang nyaris kosong; `-q:v 90` menghasilkan ukuran wajar (245-267 KB). Caption `menenun-tais.webp` diganti ke "Lospalos" agar cocok isi foto, dan `license` ditulis "Domain publik" + `licenseUrl` CC publicdomain/mark/1.0.

## Verifikasi `sourceQuote` verbatim

Metode: semua halaman sumber diunduh ke file (`node fetch.mjs`, User-Agent Chrome, fallback `Invoke-WebRequest`), lalu `node verify.mjs` membandingkan tiap `sourceQuote` setelah normalisasi (strip HTML, collapse spasi, lowercase, fold kutipan tipografis). Hasil: **TOTAL 84 · FAILED 0**. Halaman PDF (UNIDO, Tetun Peace Corps, UNTAET LanguageE, Tourism Savannakhet) diekstrak via inflate stream + Tj/TJ.

Sumber yang hanya dimuat lewat mirror lokal di verifier: `fsi-language-courses.org` halaman kursus -> PDF `Peace%2520Corps%2520Tetun.pdf` di CDN `fsi-language-courses-media.nyc3.cdn.digitaloceanspaces.com` (URL PDF dipakai sebagai `url` di profil/dossier agar `sourceUrl` langsung ke dokumen yang dikutip; halaman kursus HTML return 200 tapi PDF di-host CDN). `whc.unesco.org` mengembalikan 403 -> tidak dipakai sebagai sumber kutipan di lane ini (URL `location` lama dipertahankan apa adanya, tanpa **klaim** dari halaman itu; fakta UNESCO memakai `ich.unesco.org` yang 200).

## Toleransi error

- `seasite.niu.edu`, `theculturalatlas.org/lao-culture` (satu halaman pernah 429), `sealang.net`, `mekongtourism.org`, `dica.gov.mm` gagal/terblokir -> sumber diganti, tidak ada kutipan yang dikarang.
- `commons.wikimedia.org` API sempat 429/timeout; unduhan thumbnail di-retry dengan jeda 20-25 detik.
- Catatan alternatif yang ditolak: frasa Lao diambil dari Preply (`preply.com/en/blog/lao-words/`) karena sumber NIU SEAsite (yang dipakai pilot) tidak bisa dijangkau dari mesin ini; kualitasnya T3 (`media`), bukan institusional. UNIDO, NASA, UNdata, ICH UNESCO, Yangon Tourism, Timor-Leste Tourism, Pemerintah Myanmar, UNTAET, Peace Corps Tetun tetap jadi sumber utama (semua institutional).

## Tes

- `node --test` semua `landing/test/*.test.mjs` → 61 tes, 60 pass, **1 fail di luar lane**: `landing/test/quest-and-srs.test.mjs:59-63` (`computeNextDailyStreak(null,'2026-12-27').streak` === undefined vs expected 1). File tes + `landing/quest-daily.mjs` milik modul quest (timeline 12/27 17:27, setelah lane ini menulis asset) — test memakai properti `lastDate` sedangkan `computeNextDailyStreak` membaca `lastCompletedDate` dan mengembalikan number, bukan object. Tidak diubah (di luar write scope).
- `profile.test.mjs`: 48 profil HTTP 200, 48 peta cerita, 48 data pratinjau, 192 foto terverifikasi HTTP, 48 profil editorial lengkap.
- `country-basics.test.mjs`: 48 paket Basics (facts deepEqual editorial, foto, phrase) lulus.
