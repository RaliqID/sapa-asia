# Gelombang 2 · Lane Asia Tengah — KAZ, KGZ, TJK, TKM, UZB

Tanggal: 2026-12-27 · Lane: P7 gelombang 2 (Asia Tengah) · Scope tulis: 5 profil, 5 dossier, foto 5 negara, file ini.

## Hasil validator (akhir)

```
$ node scripts/audit-profile-parity.mjs --country KAZ
Detail KAZ · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

$ node scripts/audit-profile-parity.mjs --country KGZ
Detail KGZ · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

$ node scripts/audit-profile-parity.mjs --country TJK
Detail TJK · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

$ node scripts/audit-profile-parity.mjs --country TKM
Detail TKM · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

$ node scripts/audit-profile-parity.mjs --country UZB
Detail UZB · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

Audit penuh setelah 5 negara masuk: `Status: LENGKAP 48 · PARSIAL 0 · KOSONG 0`, `parityScore: 1.0000 (100.0%)` (exit 0).

## Ringkasan isi per negara

| Negara | facts | frasa | etika | glosarium | listen | build | dialog | route | stamp | review.items | sources profil / dossier |
|---|---|---|---|---|---|---|---|---|---|---|---|
| KAZ | 7 | 9 | 6 | 12 | 9 | 4 | 2×3 | 4 pos / 4 langkah | 4 field | 22 | 8 / 6 |
| KGZ | 6 | 9 | 6 | 11 | 9 | 4 | 2×3 | 4 pos / 4 langkah | 4 field | 21 | 8 / 6 |
| TJK | 7 | 9 | 7 | 10 | 9 | 4 | 2×3 | 4 pos / 4 langkah | 4 field | 21 | 8 / 6 |
| TKM | 7 | 10 | 7 | 11 | 9 | 4 | 2×3 | 4 pos / 4 langkah | 4 field | 21 | 8 / 6 |
| UZB | 7 | 10 | 7 | 11 | 9 | 4 | 2×3 | 4 pos / 4 langkah | 4 field | 22 | 8 / 6 |

- `reading` terisi untuk semua frasa (PR-06). KAZ/KGZ/TJK: aksara Kiril + transliterasi Latin dari sumber; TKM/UZB: aksara Latin (reading = script, `readingLang` `tk-Latn` / `uz-Latn`).
- `sections[frasa].phrase` = `phrases[0]` di kelima dossier (PR-07 lulus).
- `neighbors` 4 id katalog tiap negara, `neighborsSource` = WorldAtlas (kutipan batas negara verbatim).

## Verifikasi sourceQuote (verbatim, normalisasi spasi + case-insensitive)

Metode: halaman diunduh ke file temp (curl/Node fetch, UA Chrome), di-flatten (strip tag + collapse whitespace + lowercase), lalu tiap `sourceQuote` di JSON dicek substring terhadap sumber `sourceId`-nya lewat skrip temp `verify-quotes.mjs` (bukan file repo). PDF (konstitusi KGZ, Colloquial Turkmen, konstitusi TKM) diekstrak dengan `pdftotext -enc UTF-8`.

```
KAZ: 26 quotes checked, 0 failed
KGZ: 25 quotes checked, 0 failed
TJK: 27 quotes checked, 0 failed
TKM: 28 quotes checked, 0 failed
UZB: 28 quotes checked, 0 failed
```

Total 134 kutipan, 0 gagal. Semua `sourceQuote` <= 200 karakter.

Sumber utama per negara (semua sempat diambil 200 saat verifikasi):

- KAZ: `whc.unesco.org/en/list/1103/`, `ich.unesco.org/en/RL/kazakh-traditional-art-of-dombra-kuy-00996`, `data.un.org/legacy/en/iso/kz.html`, `gov.kz/article/232335?lang=en`, `folkways.today/kazakh-talking-phrasebook/`, `worldatlas.com/maps/kazakhstan`, `advantour.com/kazakhstan/customs.htm`, Natural Earth (koordinat).
- KGZ: `whc.unesco.org/en/list/1230/`, `ich.unesco.org/en/USL/ala-kiyiz-and-shyrdak-art-of-kyrgyz-traditional-felt-carpets-00693`, `data.un.org/legacy/en/iso/kg.html`, konstitusi KGZ (PDF UNESCO EDUrеights, Article 10), `folkways.today/the-talking-kyrgyz-phrasebook/`, `worldatlas.com/maps/kyrgyzstan`, `advantour.com/kyrgyzstan/customs.htm`, Natural Earth.
- TJK: `whc.unesco.org/en/list/1141/`, `ich.unesco.org/en/RL/oshi-palav-.../01191`, `data.un.org/legacy/en/iso/tj.html`, `mfa.tj/.../constitution-of-the-republic-of-tajikistan`, `folkways.today/tajik-talking-phrasebook/`, `worldatlas.com/maps/tajikistan`, `advantour.com/tajikistan/customs.htm`, Natural Earth.
- TKM: `whc.unesco.org/en/list/886/`, `ich.unesco.org/en/RL/traditional-turkmen-carpet-making-art-in-turkmenistan-01486`, `data.un.org/legacy/en/iso/tm.html`, Konstitusi Turkmenistan 2008/2016 (PDF ecoi.net, Article 21), `tm.usembassy.gov/.../ColloquialTurkmen2011.pdf` (Peace Corps Turkmenistan, 2011), `worldatlas.com/maps/turkmenistan`, `advantour.com/turkmenistan/customs.htm`, Natural Earth.
- UZB: `whc.unesco.org/en/list/603/`, `ich.unesco.org/en/RL/palov-culture-and-tradition-01166`, `data.un.org/legacy/en/iso/uz.html`, `constitution.uz/en/clause` (Article 4), `folkways.today/the-talking-uzbek-phrasebook/`, `worldatlas.com/maps/uzbekistan`, `advantour.com/uzbekistan/customs.htm`, Natural Earth.

Catatan akses: `whc.unesco.org` menolak UA PowerShell IWR (403) tetapi 200 via `curl.exe` + UA Chrome; `ich.unesco.org` butuh `curl.exe` (IWR mengembalikan halaman challenge); `files.peacecorps.gov` 403 sehingga frasa TKM memakai PDF Colloquial Turkmen di `tm.usembassy.gov` (sumber Peace Corps Turkmenistan, domain kedutaan AS).

## Foto (PR-09) — semua 4 item: index 0 `lead`, lalu chapter `tempat`, `budaya`, `frasa`

Semua file divalidasi ulang dari header WebP (RIFF/VP8): lebar = 960, tinggi = nilai di JSON. Lisensi allowlist + `licenseUrl` + `modification` terisi.

| Negara | File | Status | Sumber (Commons File) | Lisensi | Dimensi |
|---|---|---|---|---|---|
| KAZ | `bannai.webp` | diganti (dulu 500 px) | File:Ханака Ахмеда Ясави 2010 017.jpg (Yuriy75) | CC BY-SA 3.0 | 960×720 |
| KAZ | `bazaar.webp` | baru · chapter frasa | File:Зелёный базар в Алматы (Казахстан).jpg (Spacekid) | CC0 1.0 | 960×540 |
| KGZ | `osh-view.webp` | diganti (lisensi lama CC BY 3.0 PL di luar allowlist) | File:Osh sulaiman Too.jpg (Hzewo) | CC BY-SA 4.0 | 960×720 |
| KGZ | `shyrdak.webp` | encode ulang (dulu 820 px) | File:Shyrdak on floor.jpg (Firespeaker) | CC BY-SA 3.0 | 960×720 |
| KGZ | `jayma.webp` | encode ulang (dulu 820 px) | File:Jayma Bazaar, Osh.jpg (Bgag) | CC0 1.0 | 960×635 |
| TJK | `panjakent-market.webp` | diganti (aset lama 923 px) | File:Pajakent Bazaar1.jpg (upyernoz) | CC BY 2.0 | 960×640 |
| TKM | `turkmen-carpet.webp` | encode ulang (dulu 750 px) | File:Turkmen Carpet at the Ashgabat Carpet Museum (42327961882).jpg (John Pavelka) | CC BY 2.0 | 960×640 |
| UZB | `palov-samarkand.webp` | diganti (aset lama 640 px) | File:Palov ko‘tarayotgan xizmatchi.jpg (AIDEPCUL) | CC BY 4.0 | 960×640 |
| UZB | `bazar-siyob.webp` | encode ulang (dulu 800 px) | File:Samarkand naan at Siyob Bazaar.jpg (Yoshi Canopus) | CC BY-SA 3.0 | 960×755 |

Catatan: sumber `turkmen-bazaar.webp` (TKM, 1024 px asli) tetap dipakai karena file lama sudah 960×720; `KAZ/mosque.webp` tetap ada di disk tetapi tidak lagi masuk daftar `photos` (4 item sesuai batas).

Konversi: unduh thumb 1280 px → `ffmpeg -y -loglevel error -i <jpg> -vf "scale=960:-1:flags=lanczos" -c:v libwebp -q:v 90 <out.webp>`. **Catatan penting**: opsi `-quality 90` pada encoder libwebp ffmpeg di mesin ini menghasilkan file ~12 KB (kualitas rendah); `-q:v 90` menghasilkan kualitas yang sama dengan foto lama (~100–300 KB). Dipakai `-q:v 90`.

## Koreksi sumber/konten lain

- KAZ: fakta `kuliner` memakai kutipan kumys dari advantour (bukan "tea with milk" yang tidak ada di halaman); etika `tamu` memakai kutipan "welcome visitors with open arms and traditional hospitality"; `banna'i` diganti `ubin glasir` (WHC hanya menyebut glazed tiles, bukan kata banna'i); caption foto bannai disesuaikan.
- KGZ: fakta ke-7 `kuliner` (tidak ada sumber kuliner) dihapus → 6 fakta.
- TJK: `location` dikembalikan ke sumber UNEP semula (name `Panjakent, Lembah Zarafshan`); crop temuan: halaman WHC 1141 tidak menyebut Panjakent/Zarafshan/segel silinder → paragraf tempat ditulis ulang dari deskripsi WHC (proto-urbanisasi, stepa, dataran tinggi Iran, lembah Indus); glosarium `Zarafshan` → `Iranian plateau`, `segel silinder` → `Indus valley`.
- TKM: paragraf tentang Great Kyz Kala (tidak ada di halaman WHC) diganti fakta WHC (Erk Kala, Gyaur Kala, Sultan Kala 1118–1157); glosarium `Great Kyz Kala` → `Erk Kala`, `Karakum` → `Gyaur Kala`; nilai `mata-pencaharian` dipersempit ke angka 44,1% (2025) sesuai kutipan; fakta iklim UZB dihapus karena halaman WorldAtlas UZB tidak memuat kalimat iklim.

## Tes

```
$ $files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName; node --test $files
ℹ tests 61
ℹ pass 61
ℹ fail 0
(exit 0)
```

Termasuk di dalamnya: `profile.test.mjs` (48 profil, 192 foto terverifikasi HTTP, metadata galeri cocok), `country-basics.test.mjs`, `profile-parity.test.mjs`, `preview.test.mjs`. Subset terkait scope lane ini: 26 pass / 0 fail.

Semua file tes tidak diubah.

## Catatan

- `assets/reports/profile-parity.json` ditulis ulang oleh `scripts/audit-profile-parity.mjs` (output standar skrip, bukan edit manual).
- `landing/evidence/content-wave2-2026-12-25/` dibuat oleh lane ini (direktori belum ada sebelumnya).
