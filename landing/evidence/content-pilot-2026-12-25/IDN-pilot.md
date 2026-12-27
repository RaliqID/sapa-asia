# Pilot Konten P0 · Indonesia (IDN)

Tanggal: 2026-12-25 · Lane: P7b (@product-manager + koreksi orchestrator)

## Hasil validator

`node scripts/audit-profile-parity.mjs --country IDN` →

```
Detail IDN · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

(`assets/reports/profile-parity.json` di-generate ulang oleh skrip.)

## File

- `assets/profiles/IDN.json` — schemaVersion 2, `identity` (capital/currency/languages/coordinates), facts **5** (ibu-kota, mata-uang, bahasa, warisan-dunia, hari-kemerdekaan), sections 3 (`tempat` 138 kata / `budaya` 159 kata / `frasa` 138 kata), `photos` 4 (lead=borobudur; chapter=tempat/relief; budaya/batik-tulis; frasa/malioboro), `neighbors` 3 + `neighborsSource`, `sources` 10 (9 institutional + 1 primary + 1 reference).
- `assets/dossiers/IDN.json` — `phrases` 9, `etiquette` 7, `glossary` 17, `exercises` listen 9 / build 4 / dialogue 2 / route 4 / stamp, `review.items` 20+.

## Koreksi foto (PR-09)

- Foto `landing/profile/photos/IDN/batik-tulis.webp` lama: Commons `File:Batik_Tulis.jpg` berukuran asli **850×754** → gagal PR-09 (`width >= 960`).
- Diganti dengan Commons `File:Batik_Artisan_Applying_Wax_with_Canting_in_Trusmi_Cirebon_Indonesia.jpg` (Ahaetulla, **CC BY-SA 4.0**, https://creativecommons.org/licenses/by-sa/4.0/), thumb 1280 px → `ffmpeg -vf scale=960:-1:flags=lanczos -c:v libwebp -quality 90` → **960×640** WebP.
- Metadata `photos[2]` diperbarui: caption, author, sourceUrl, license, licenseUrl, width/height, modification.

## Cek sumber (sampel)

| URL | Status | Catatan |
|---|---|---|
| https://www.indonesia.travel/id/id/travel-ideas/heritage/candi-borobudur | 200 | — |
| https://www.bi.go.id/id/rupiah/komunikasi-merawat-rupiah/default.aspx | 200 | quote "Rupiah merupakan salah satu simbol kedaulatan" **hit** |
| https://www.indonesia.travel/us/en/general-information/history | 200 | quote "Finally, on the 17th of August 1945" **hit** |
| https://ich.unesco.org/en/RL/indonesian-batik-00170 | 200 | kata "batik" tidak ditemukan di HTML yang diambil (UNVERIFIED) |
| https://whc.unesco.org/en/list/592/ | 403 (bot) | tidak bisa diverifikasi otomatis (UNVERIFIED) |

Sumber lain + semua `sourceQuote` dossier belum diverifikasi satu per satu lewat `audit-sources --online` (belum ada) → **UNVERIFIED** untuk quote yang tidak di-spot-check.

## Tes

- `node --test` semua `landing/test/*.test.mjs` (10 file) → 43 pass / 0 fail.
- `landing/test/country-basics.test.mjs:36` disesuaikan ke `>= 3` (P7a, transisi kontrak §4.4).

## Catatan

- Sesi subagent @product-manager dua kali berhenti dengan error provider `400 invalid_parameter: Prompt text cannot contain a NUL (U+0000) character` setelah mengambil halaman web (penyebab pasti belum terbukti) — file sudah sempat ditulis; sisa perbaikan foto + verifikasi dilakukan orchestrator.
