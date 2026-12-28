# Gelombang 3 Konten P0 · Lane JPN + KOR (Asia Timur)

Tanggal: 2026-12-25 · Lane: P7 gelombang 3 (@fixer) · Sumber: `PROFILE-CONTENT-CONTRACT.md` §2, §3, §4.2, §4.3, §5, §6.3, §7 · Template: pilot IDN.

## Hasil validator

```
node scripts/audit-profile-parity.mjs --country JPN
Detail JPN · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

node scripts/audit-profile-parity.mjs --country KOR
Detail KOR · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

Exit code keseluruhan audit masih 1 karena 40 negara lain belum diisi lane ini (di luar scope). `assets/reports/profile-parity.json` di-generate ulang oleh skrip (efek samping wajib perintah audit, sama seperti pilot IDN).

## File (scope tulis eksklusif lane ini)

- `assets/profiles/JPN.json` — schemaVersion 2; summary 275 char; `identity` (Tokyo / Yen JPY / Jepang ja / coordinates [138.44217, 36.142538]); facts **6** (ibu-kota, mata-uang, bahasa, luas, populasi, mata-pencaharian — semua `Government of Japan`, T1); sections 3 (`tempat` 167 kata / `budaya` 168 kata / `frasa` 179 kata, 3 paragraf masing-masing); photos 4 (lead=asakusa.jpg legacy; chapter tempat=sumida; budaya=senso-ji; frasa=nakamise); neighbors 3 (KOR, CHN, PHL) + `neighborsSource`; sources **10** (8 institutional, 1 media, 2 reference).
- `assets/dossiers/JPN.json` — phrases **9**, etiquette **6** (5 kategori: ibadah, foto, meja-makan, tamu, sapaan), glossary **14**, exercises listen **9** / build **4** / dialogue **2×3** / route 4 checkpoint × 4 langkah / stamp 4 field, review.items **24**.
- `assets/profiles/KOR.json` — schemaVersion 2; summary 275 char; `identity` (Seoul / Won KRW / Korea ko / coordinates [128.129504, 36.384924]); facts **6** (ibu-kota, mata-uang, bahasa, luas, populasi, iklim); sections 3 (`tempat` 148 kata / `budaya` 141 kata / `frasa` 139 kata, 3 paragraf); photos 4 (lead=gyeonghoeru; chapter tempat=gwanghwamun; budaya=penjaga-istana; frasa=bukchon); neighbors 3 (JPN, CHN, PRK) + `neighborsSource`; sources **9** (7 institutional, 1 media, 1 reference).
- `assets/dossiers/KOR.json` — phrases **8**, etiquette **6** (3 kategori: meja-makan, uang-tawar, sapaan), glossary **15**, exercises listen **8** / build **4** / dialogue **2×3** / route 3 checkpoint × 4 langkah / stamp 4 field, review.items **24**.

## Foto (PR-09)

Tidak ada byte gambar yang diubah/diunduh; semua file `.webp`/`.jpg` eksisting dipakai. Metadata `role`/`chapter` diisi + urutan JPN diatur ulang agar `lead → tempat → budaya → frasa`:

| Negara | Index | Src | role | chapter | Dim (nyata) |
|---|---|---|---|---|---|
| JPN | 0 | `/landing/profile/asakusa.jpg` (legacy, diizinkan `LEGACY_LEAD_PHOTO`) | lead | — | 960×720 JPEG |
| JPN | 1 | `photos/JPN/sumida.webp` | chapter | tempat | 960×720 |
| JPN | 2 | `photos/JPN/senso-ji.webp` | chapter | budaya | 960×720 |
| JPN | 3 | `photos/JPN/nakamise.webp` | chapter | frasa | 960×710 |
| KOR | 0 | `photos/KOR/gyeonghoeru.webp` | lead | — | 960×723 |
| KOR | 1 | `photos/KOR/gwanghwamun.webp` | chapter | tempat | 960×638 |
| KOR | 2 | `photos/KOR/penjaga-istana.webp` | chapter | budaya | 960×640 |
| KOR | 3 | `photos/KOR/bukchon.webp` | chapter | frasa | 960×640 |

Dimensi diverifikasi via parser header WebP (VP8) / JPEG. Semua lisensi di allowlist (`CC BY-SA 4.0`, `CC BY 2.0`, `CC0 1.0`) dengan `licenseUrl` https. Alasan penempatan: JPN `sumida` cocok dengan judul bab tempat "Dari Kaminarimon ke Sungai Sumida" dan `nakamise` cocok dengan bab frasa (gang pertokoan tempat `sumimasen` dipakai); KOR `bukchon` dipakai di bab frasa yang menyinggung sapaan di gang hanok Bukchon.

## Verifikasi `sourceQuote` (verbatim)

Metode: unduh tiap URL ke file lokal via `Invoke-WebRequest -UseBasicParsing` + header UA Chrome (TLS 1.2), lalu cek substring case-insensitive dengan normalisasi spasi atas teks halaman (tag di-strip). Skrip audit kutipan lokal lane ini: **49 kutipan dicek → 0 misses** (JPN profile 10 + dossier 15; KOR profile 10 + dossier 14). Tidak ada HTML mentah yang disalin ke output.

Seluruh URL sumber berhasil diunduh (HTTP 200) pada 2026-12-25, kecuali yang tidak dipakai. Sumber yang diblokir bot (tidak dipakai): `whc.unesco.org` (403), `ich.unesco.org` (captcha), `jnto.go.jp` (403), `mofa.go.jp` (403), `maff.go.jp` (403), `english.visitseoul.net` (konten SPA, tidak ada teks di HTML).

Host sumber terpakai: JPN — `www.japan.travel`, `www.senso-ji.jp`, `www.japan.go.jp`, `www3.nhk.or.jp`, `mapcarta.com`, `www.naturalearthdata.com`; KOR — `www.korea.net`, `english.visitkorea.or.kr`, `rki.kbs.co.kr`, `english.seoul.go.kr`, `www.naturalearthdata.com`.

Catatan tipe kutipan: kutipan dari sel tabel (mis. `Capital Tokyo`, `Sumimasen Permisi`, baris dialog KBS/NHK) cocok pada **teks halaman** hasil ekstraksi (bukan substring HTML mentah karena ada tag di antara sel). Kutipan prosa lain cocok di teks maupun HTML mentah.

## Cek sumber (ringkas)

| Negara | URL | Status | Catatan |
|---|---|---|---|
| JPN | https://www.japan.travel/en/destinations/kanto/tokyo/asakusa-and-around/ | 200 | disajikan dalam Bahasa Indonesia (geo-locale); kutipan mengikuti teks terunduh |
| JPN | https://www.senso-ji.jp/english/ | 200 | kutipan doa & sejarah cocok |
| JPN | https://www.japan.go.jp/japan/index.html | 200 | fakta ibu kota/mata uang/bahasa/luas/populasi/industri cocok |
| JPN | https://www.japan.travel/en/plan/japanese-language/ | 200 | tabel frasa (romaji–Indonesia) cocok |
| JPN | https://www.japan.travel/en/guide/japanese-manners-dos-and-donts/ | 200 | etika (sepatu, membungkuk, sisa makanan) cocok |
| JPN | https://www.japan.travel/en/ca/etiquette/ | 200 | etika foto cocok |
| JPN | https://www.japan.travel/en/us/blog/shrine-temple-visits-best-practices/ | 200 | etika kuil cocok |
| JPN | https://www3.nhk.or.jp/nhkworld/lesson/en/lessons/01.html, /07.html, /10.html | 200 | frasa + pola kalimat cocok |
| JPN | https://www3.nhk.or.jp/nhkworld/lesson/english/vocabulary/list/18_02.html | 200 | `助けてください` + arti cocok |
| KOR | https://www.korea.net/AboutKorea/OverviewofKorea | 200 | bahasa, luas, populasi, iklim, perbatasan cocok |
| KOR | https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=87740 | 200 | Gyeongbokgung/Gyeonghoeru cocok |
| KOR | https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=124533 | 200 | royal guard ceremony cocok |
| KOR | https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140040 | 200 | mata uang won cocok |
| KOR | https://english.visitkorea.or.kr/svc/contents/contentsView.do?dataSetId=12&menuSn=745&vcontsId=1595359 | 200 | "Seoul, Korea’s capital for over 600 years" cocok |
| KOR | https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=140727 | 200 | tipping cocok |
| KOR | https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=220322 | 200 | sebae/bow cocok |
| KOR | https://www.korea.net/NewsFocus/Culture/view?articleId=175173 | 200 | table manners cocok |
| KOR | https://english.seoul.go.kr/first-time-visitors-hoping-explore-insa-dong-first-visit-tourist-information-center-cultural-tour-gu | 200 | Bukchon hanok cocok |
| KOR | https://rki.kbs.co.kr/learn_korean/lessons/e_index.htm?learn_id=0201 / 0211 / 0214 / 0215 | 200 | frasa + romaji + arti cocok |
| KOR | https://rki.kbs.co.kr/service/mobile/learn_korean/learn_korean_detail.htm?kubun=Short&lang=e&no=3 | 200 | `잠시만 기다려 주세요` cocok |

## Tes

`$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName; node --test $files` pada 2026-12-25 →

```
ℹ tests 43
ℹ suites 0
ℹ pass 43
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

Termasuk `profile.test.mjs`: `PASS · 48 data pratinjau cocok dengan profil, 192 foto terverifikasi secara HTTP`, `CAKUPAN · 48 profil editorial lengkap, 0 parsial`, dan pemeriksaan khusus JPN (`sections == [tempat, budaya, frasa]`, `photos.length >= 1`).

Catatan 2026-12-27 (setelah sesi restart): suite penuh kini gagal 1 di `landing\test\quest-and-srs.test.mjs:60` — file tes untracked milik lane lain (`quest-and-srs.test.mjs` + `language-courses.mjs`, `passport-card.mjs`, `srs-deck.mjs`), tidak terkait lane JPN/KOR; `computeNextDailyStreak(null, ...)` mengembalikan `1` tetapi tes mengharapkan objek `.streak`. Tes yang relevan lane ini lulus semua: `profile.test.mjs` + `profile-parity.test.mjs` + `country-basics.test.mjs` → 25 pass / 0 fail; `dashboard-basics.test.mjs` + `dashboard-country-starter.test.mjs` + `dashboard-activity.test.mjs` → 11 pass / 0 fail. Exit code audit tetap 1 karena 40 negara lain belum lengkap (di luar lane).

## Catatan / batasan

- Etiket KOR hanya 3 kategori berbeda (meja-makan, uang-tawar, sapaan) — memenuhi ambang P0 (≥ 3); kategori `foto`/`pakaian`/`ibadah` belum disiapkan sumber terverifikasinya di lane ini.
- Klaim etika/frasa disusun dari halaman yang diunduh pada 2026-12-25; halaman `japan.travel` menyajikan versi Bahasa Indonesia dari mesin ini (locale). Jika verifikasi dijalankan dari locale lain, teks kutipan berbahasa Indonesia itu bisa tidak muncul di halaman yang disajikan — jalankan verifikasi dari mesin/locale yang sama atau pertimbangkan `audit-sources.mjs --online` dengan cache yang sama.
- `exercises` memakai beberapa kalimat latihan yang tidak semuanya ada di bank frasa (mis. `kippu wa ikura desu ka`, `eoseo oseyo` di dialog); ini materi latihan turunan, bukan kutipan sumber.
- Tidak ada file `landing/*.mjs`, `scripts/*`, `landing/test/*`, atau profil negara lain yang disentuh. Tidak ada commit/push.
