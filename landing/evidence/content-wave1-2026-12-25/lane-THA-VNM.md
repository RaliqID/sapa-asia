# Lane THA + VNM — Konten P0 Gelombang 1

Tanggal: 2026-12-25 · Lane: P7 gelombang 1 (@fixer) · Negara: THA (Thailand), VNM (Vietnam)

## File

- `assets/profiles/THA.json` — schemaVersion 2, `identity` (Bangkok/Baht-THB/Bahasa Thai/koordinat katalog), facts 7 (ibu-kota, mata-uang, bahasa, luas, populasi, bentuk-pemerintahan, iklim), sections 3 (`tempat` 207 kata / `budaya` 176 kata / `frasa` 170 kata), photos 4 (lead=wat-phra-si-sanphet; chapter tempat=wat-mahathat, budaya=songkran-ayutthaya, frasa=wai-greeting), `neighbors` MYS/KHM/LAO + `neighborsSource`, `sources` 14.
- `assets/dossiers/THA.json` — `phrases` 8 (`THA-th-01`..`08`), `etiquette` 9 (5 kategori), `glossary` 14, `exercises` listen 8 / build 3 / dialogue 2x3 / route 4 checkpoint & 4 langkah / stamp, `review.items` 24, `sources` 8.
- `assets/profiles/VNM.json` — schemaVersion 2, `identity` (Hanoi/Đồng-VND/Bahasa Vietnam/koordinat katalog), facts 8 (ibu-kota, mata-uang, bahasa, luas, populasi, bentuk-pemerintahan, hari-kemerdekaan, warisan-dunia), sections 3 (`tempat` 178 kata / `budaya` 165 kata / `frasa` 159 kata), photos 4 (lead=thu-bon; chapter tempat=chua-cau, budaya=toko-lampion, frasa=hoi-an-malam), `neighbors` CHN/LAO/KHM + `neighborsSource`, `sources` 11.
- `assets/dossiers/VNM.json` — `phrases` 9 (`VNM-vi-01`..`09`), `etiquette` 8 (7 kategori), `glossary` 13, `exercises` listen 9 / build 4 / dialogue 2x3 / route 4 checkpoint & 4 langkah / stamp, `review.items` 24, `sources` 7.

## Hasil validator paritas

`node scripts/audit-profile-parity.mjs --country THA` →

```
Detail THA · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

`node scripts/audit-profile-parity.mjs --country VNM` →

```
Detail VNM · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

## Verifikasi `sourceQuote` (live fetch, 2026-12-25)

Metode: fetch tiap URL sumber (User-Agent browser, redirect follow), strip tag `<...>`, decode entitas HTML, collapse spasi, lowercase, lalu cek substring harfiah tiap `sourceQuote` dan batas 200 karakter. Skrip verifikasi berjalan di folder temp (tidak masuk repo).

- THA: **28/28** `sourceQuote` cocok dengan halaman sumbernya (0 mismatch, 0 fetch gagal, semua <= 200 karakter).
- VNM: **29/29** `sourceQuote` cocok dengan halaman sumbernya (0 mismatch, 0 fetch gagal, semua <= 200 karakter).

Host sumber terpakai:
- THA: `thailand.go.th`, `www.thailand.go.th`, `tica-thaigov.mfa.go.th`, `api.worldbank.org`, `naturalearthdata.com`, `chula.ac.th`, `portail-asie.com`, `budapest.thaiembassy.org`, `ich.unesco.org` (8 host; >= 6 `institutional`).
- VNM: `vietnam.travel`, `hoianheritage.danang.gov.vn`, `vietnam.gov.vn`, `api.worldbank.org`, `naturalearthdata.com`, `www.vietnamtourism.com` (6 host; mayoritas `institutional`).

## Koreksi foto (PR-09)

Semua foto chapter baru/ganti diunduh dari Wikimedia Commons (thumb 1280 px), diskalakan `scale=960:-1:flags=lanczos`, dikonversi WebP (`ffmpeg -c:v libwebp -q:v 82`), dimensi diverifikasi via parser header RIFF/VP8.

| Negara | File | Dimensi | Status | Sumber Commons |
|---|---|---|---|---|
| THA | `wat-mahathat.webp` | 960x640 | ganti (lama 840 px < 960) | `File:Stone_Buddha_covered_in_tree_roots.jpg` · Mufaddal Abdul Hussain · CC BY-SA 3.0 · asli 4272x2848 |
| THA | `songkran-ayutthaya.webp` | 960x640 | ganti (lama 768 px < 960) | `File:Songkran_1_-_Ayutthaya.jpg` · JJ Harrison · CC BY-SA 3.0 · asli 2048x1365 |
| THA | `wai-greeting.webp` | 960x638 | baru, chapter `frasa` | `File:Group_wai.jpg` · Suriya Donavanik · CC BY-SA 3.0 · asli 3216x2136 |
| VNM | `chua-cau.webp` | 960x720 | ganti (lama 848 px < 960), file sumber sama | `File:2024_Hội_An_-_Japanese_Covered_Bridge_(Chùa_Cầu)_after_renovation_-_img_03.jpg` · Chainwit. · CC BY 4.0 · asli 4032x3024 |
| VNM | `toko-lampion.webp` | 960x720 | ganti (lama 768 px < 960), file sumber sama | `File:Lantern_Shop_in_Hoi_An_1.jpg` · Christophe95 · CC BY-SA 4.0 · asli 4032x3024 |
| VNM | `hoi-an-malam.webp` | 960x640 | tetap, diberi `role: chapter` + `chapter: frasa` | `File:2024-12-20_Hoi_An_Old_Town_at_night_1.jpg` · Alexkom000 · CC BY 4.0 |

Catatan: `landing/profile/photos/THA/wat-chaiwatthanaram.webp` tidak lagi direferensikan profil (foto ke-4 diganti foto chapter `frasa`); file dibiarkan di disk.

## Tes

`$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName; node --test $files` →

```
ℹ tests 43
ℹ pass 43
ℹ fail 0
```

Termasuk `profile.test.mjs` (48 profil HTTP 200, 192 foto webp terverifikasi, metadata galeri cocok) dan `country-basics.test.mjs`.

## Yang belum diverifikasi

- `scripts/audit-sources.mjs --online` belum ada di repo; verifikasi kutipan dilakukan memakai skrip temp dengan metode yang sama (strip tag + decode entitas + collapse spasi + lowercase).
- Halaman UNESCO `whc.unesco.org` (dipakai hanya untuk `location.sourceUrl` peta, bukan `sourceQuote`) tetap 403 terhadap bot; tidak perlu kutipan.
- `tatnews.org` tidak bisa diakses dari mesin ini (SSL/TLS PS 5.1, node fetch gagal); tidak dipakai sebagai sumber.
