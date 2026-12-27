# PROFILE-CONTENT-CONTRACT.md - Kontrak Konten Kanonik 48 Profil Negara Sapa Asia

Status: DRAFT v1 (2026-12-25). Belum ada kode yang diubah. Dokumen ini kontrak Gate 1: desain teknis (`@oracle`, `@designer`) dan implementasi (`@fixer`) tidak mulai sebelum disetujui Orchestrator + User.

Ruang lingkup: 48 negara di `assets/geo/country-catalog.json` (48 entri, `idStandard: ISO 3166-1 alpha-3`, klasifikasi UN M49). Berlaku untuk tiga permukaan: panel Dashboard (`landing/dashboard-app.mjs`), halaman profil SSR (`landing/profile.mjs`), dan materi belajar Dashboard (`landing/dashboard-basics.mjs`, `landing/dashboard-learning.mjs`, `landing/dashboard-country-starter.mjs`).

Konvensi bukti: `path:baris` merujuk file di repo `C:\Users\raso8\projects\Sapa Asia`. Semua angka cakupan di bawah dihitung dari file aktual (skrip inventaris sekali jalan, bukan perkiraan).

---

## 1. Inspeksi Skema Existing (apa yang sudah ada, apa yang belum setara)

### 1.1 `assets/profiles/<ID>.json` - 48 file, bentuk identik

| Field | Lokasi contoh | Cakupan 48 negara | Catatan terukur |
|---|---|---|---|
| `id` | `assets/profiles/JPN.json:2` | 48/48 | Sama dengan id katalog |
| `summary` | `JPN.json:3` | 48/48 | Panjang 108-236 karakter (min PHL 108, max CHN 236) |
| `location` `{name, coordinates[lon,lat], sourceUrl, sourceName}` | `JPN.json:4-12` | 48/48 | Titik cerita tervalidasi di dalam poligon negara (tes `landing/test/profile.test.mjs:320`) |
| `facts[3]` `{label, value, sourceUrl}` | `JPN.json:13-29` | 48/48, tepat 3 per negara | Label TIDAK kanonik: 17 varian label terhitung ("Ibu kota" 42, "Mata uang" 44, "Bahasa resmi" 24, "Bahasa negara" 7, "Warisan dunia" 10 vs "Warisan Dunia" 3, "Bahasa" 2, dll). Tidak ada `sourceName` |
| `sections[3]` id `tempat,budaya,frasa` `{id,title,body,sourceUrl,sourceName}` | `JPN.json:30-59` | 48/48, urutan selalu sama | Panjang kata `body`: tempat 25-56 (median 39), budaya 29-50 (median 39), frasa 14-32 (median 24). Total editorial 48 negara = 6.036 kata |
| `sections[frasa].phrase` `{script,reading,meaning,lang,readingLang}` | `JPN.json:51-57` | script 48/48, meaning 48/48, lang 48/48, reading 36/48, readingLang 28/48 | `reading` hilang di 13 negara: AZE,BRN,KHM,LAO,MMR,MYS,PHL,PRK,TKM,TLS,TUR,UZB,VNM. `readingLang` hilang di 20 negara. Tidak ada field konteks pemakaian; konteks hanya ada sebagai prosa `body` |
| `photos[4]` `{src,width,height,alt,caption,author,sourceUrl,license,licenseUrl,modification?,chapter?}` | `JPN.json:60-111` | 48/48, tepat 4 per negara (192 foto) | Host: 191 `commons.wikimedia.org`, 1 `www.metmuseum.org`. Lisensi: 12 string berbeda (CC BY-SA 4.0 83, CC BY 2.0 25, CC BY-SA 2.0 21, CC BY-SA 3.0 27, CC BY 4.0 15, CC0 1.0 9, CC BY 3.0 3, CC BY 3.0 PL 1, 5 varian "Domain publik"). `chapter` terisi: tempat 47/48, budaya 47/48, frasa 11/48; 87 foto tanpa `chapter`. KWT tanpa foto `budaya` (3 foto tanpa chapter), SGP tanpa foto `tempat` |
| File foto lokal | `landing/profile/photos/<ID>/*.webp` | 47/48 tepat 4 file; JPN 17 file | Lead JPN memakai `/landing/profile/asakusa.jpg` (legacy, `landing/profile.mjs:111`) |

### 1.2 `landing/asia-facts.mjs` - 48 entri, TANPA sumber

| Field | Baris | Cakupan | Catatan |
|---|---|---|---|
| `capital, language, script, reading, meaning, lang, summary, etiquette, neighbors` | `landing/asia-facts.mjs:2` | 9 field lengkap 48/48 | `neighbors` tepat 3 id untuk 48/48. `summary` 107-134 char, `etiquette` 91-119 char |
| URL sumber | - | 0/48 | Hasil pencarian `https?://` di file = 0. Tidak ada satu pun klaim di file ini yang punya sumber |
| `EXISTING_LOCAL_PHOTOS` + `getCountryPhoto` | `asia-facts.mjs:533-546`, `:548-552` | 12 override + 36 file `landing/media/countries/*.webp` | Resolusi foto untuk atlas; tidak memeriksa lisensi |

Drift antar sumber kebenaran (terukur): `ASIA_FACTS[id].script` sama dengan `sections[frasa].phrase.script` hanya 14/48; `meaning` berbeda di 42/48. Contoh JPN: `asia-facts.mjs` meaning "Permisi / Maaf" vs `assets/profiles/JPN.json:54` "Permisi".

### 1.3 Aturan "lengkap" yang berlaku sekarang

- `isCompleteEditorial` (`landing/profile.mjs:151-155`): summary + facts>=3 + sections.length===3 + phrase (script+meaning) + photos.length===4. Ini definisi "LENGKAP" untuk halaman profil. `renderProfileIndex` (`:164-167`) melaporkan `completeCount` dari aturan ini.
- `buildCountryBasics` (`landing/country-basics.mjs:15-41`): selalu 4 subjek (`geografi,tempat,budaya,frasa`, `:4-9`); `geografi.facts` = `editorial.facts`; `complete` = summary + photos[0] + facts>=3 + location + 4 subjek + phrase; `revision` = sha256 isi (`:53-54`).
- `isCompletePackage` (`landing/dashboard-basics.mjs:89-100`): `complete===true` + 4 subjek + facts>=3 bersumber + location + phrase + photo lengkap.
- `profile.test.mjs:247-249, :319` menuntut 48/48 LENGKAP dengan aturan di atas. `country-basics.test.mjs:36` menuntut `geography.facts.length === 3` (persis).
- Kedalaman: tidak ada aturan panjang kata minimum, tidak ada minimum jumlah fakta di atas 3, tidak ada frasa kedua, tidak ada glosarium, tidak ada etika bersumber.

### 1.4 Materi belajar Dashboard - hanya 3 negara

- `landing/expedition-data.mjs:1-376` berisi 3 negara: JPN (`:3`), IDN (`:127`), KOR (`:251`). Masing-masing: `journal` (1), `training.round1` (1 soal, 3 opsi), `training.round2` (1 soal susun, 3 ubin), `dialogue` (1 skenario, 2 giliran, 2 pilihan), `mission` (3 checkpoint, 2 langkah, 2 pilihan), `stampScript`, `cardTitle`, `cardScript`, `profileHref`.
- `STAGES` (`landing/dashboard-app.mjs:21-27`): `listen` (Dengar & Tangkap, 20 XP), `build` (Susun Frasa, 25), `dialogue` (Simulasi Dialog, 20), `route` (Navigasi Rute 3D, 35), `stamp` (Cap Paspor 3D, 0). XP di `:30`.
- `dashboard-learning.mjs:45-84`: `makeChallenge` membaca `training.round1`, `dialogue.turns[0]`, `mission.steps[0]` saja. Round id `['phrase','conversation','route']` (`:4`).
- `FEATURED_LAB` (`landing/dashboard-app.mjs:34-119`): 6 negara (JPN, IDN, KOR, SGP, TUR, JOR) dengan `city, coords, pinOffset, photo, script, reading, meaning, lang, etiquette`.
- `DRILL_ITEMS = Object.values(FEATURED_LAB)` (`:128`) dipakai kuis cepat (`:314-316`, `:1936`). Hanya 6 negara.
- `completeIds` diinisialisasi dari `FEATURED_LAB` (`:458`) lalu ditimpa dari `index.json` (`:2967-2968`).
- Panel atlas memakai `cardData` (dari `/landing/profile/data/<ID>.json`) + `ASIA_FACTS` (`:948-990`); label "Audio" diberikan ke anggota `completeIds` (`:836`, `:1154`); Buku Frasa memakai `FEATURED_LAB[id] || ASIA_FACTS[id]` (`:2143`).
- `expeditionIds = ['JPN','IDN','KOR']` di-hardcode di `landing/profile.mjs:309` untuk tombol "Mulai ekspedisi".
- `dashboard-country-starter.mjs:43-89` (`buildCountryStarter`) bekerja untuk SEMUA 48 negara (dari `card` + katalog): ronde `region` selalu ada; ronde `landmark` hanya jika `deck.length >= 3` dan ada foto `chapter==='tempat'` (`:54`, `:69`).
- `landing/profile/japan-topics.mjs:7` (`JAPAN_TOPICS = ['jelajah','budaya','bahasa']`) + `build-static.mjs:176-181` + `profile.mjs:425-427`: 3 ruang interaktif layar penuh HANYA Jepang.

### 1.5 Retensi yang benar-benar ada

| Mekanisme | Lokasi | Cakupan |
|---|---|---|
| Streak harian + XP + kalender aktivitas | `landing/dashboard-activity.mjs:2` (kinds: journal, training, dialogue, mission, quick, review, game, atlas), `:14`, `:72-84` | 48 negara (aktivitas global, tidak per negara) |
| Cap paspor | `dashboard-activity.mjs:87-110`; `dashboard-app.mjs:2809` | Hanya setelah 5 stage selesai; stage hanya tersedia untuk 3 negara |
| "Ulangi yang keliru" | `dashboard-learning.mjs:96-137` (localStorage `sapa-asia.nara-review.v1.<user>.<country>`), `:240-242` | Tanpa jadwal berjeda (tanpa interval/tanggal jatuh tempo); hanya 3 negara |
| Pengaturan target harian | `dashboard-app.mjs:220` (`dailyGoal: 2`) | Preferensi, bukan tantangan harian |
| Audio frasa | `landing/profile/phrase-audio.mjs:45+` (Web Speech `speechSynthesis`), `:1-12` (fallback 10 bahasa) | Hanya TTS. Tidak ada file audio di repo |
| Buku frasa tersimpan | `dashboard-app.mjs:2139-2165` | Hanya frasa dari `FEATURED_LAB` (6) atau `ASIA_FACTS` (48, tanpa sumber) |

Tidak ada di codebase (jangan diklaim ada): penjadwal ulasan berjeda (SRS), tantangan harian lintas 48 negara, audio rekaman, terjemahan UI, dan glosarium.

### 1.6 Pipeline build dan verifikasi

- `scripts/build-static.mjs`: salin daftar file landing (`:11`), salin `landingDirs` termasuk `profile` (`:40`, `:127`), siapkan `dist/landing/profile/data` dan `basics` (`:85-86`), render `index.json` (`:140`), untuk 48 negara render profil HTML + tulis `profile/data/<ID>.json` + `profile/basics/<ID>.json` (`:151-170`), render 3 ruang Jepang (`:176-181`).
- `landing/preview.mjs:10` hanya melayani `/landing/profile/(data|basics)/<ID>.json`; `/profil/<slug>` SSR di `:180-206`.
- `scripts/verify.ps1:31` menjalankan semua `landing/test/*.test.mjs`; `:71-83` menuntut jumlah profil/card/basics = 48; exit 0 = lulus.
- `landing/test/profile.test.mjs` dan `landing/test/country-basics.test.mjs` mengunci bentuk sekarang (lihat 1.3).

---

## 2. Hukum Kesetaraan (Parity Law)

Definisi:

- **Blok**: satu bidang top-level (mis. `phrases`, `exercises.listen`) dengan ambang minimum yang sama untuk semua negara.
- **Lantai (floor)**: minimum terukur per blok pada tier berlaku.
- **Tier**: `P0` (wajib semua negara), `P1`, `P2`. Tier naik HANYA serentak: P1 tidak boleh diklaim sebelum 48/48 lulus P0.

Aturan:

1. **R1 - Set blok identik.** 48 negara wajib punya set blok sama persis (nama field, bentuk array/objek, enum) pada tier yang sama. Tidak boleh ada blok yang hanya dimiliki sebagian negara.
2. **R2 - Lantai identik.** Angka minimum (jumlah item, jumlah kata, jumlah foto, jumlah frasa) sama untuk 48 negara. Kelebihan di satu negara tidak menutupi kekurangan negara lain.
3. **R3 - Seragam per tier.** P0 dulu untuk 48 negara, baru P1. Dilarang "negara percontohan" mendapat blok P1 lebih dulu.
4. **R4 - Status dihitung, bukan di-hardcode.** Status `LENGKAP/PARSIAL/KOSONG` per negara dihitung dari validator bersama (lihat §6), bukan daftar `FEATURED_LAB` / `expeditionIds` / `DRILL_ITEMS`.
5. **R5 - Tidak ada mekanik "featured".** Konsekuensi R4: daftar berikut wajib dihapus atau diturunkan dari laporan paritas, karena hari ini memberi perlakuan berbeda ke 6 atau 3 negara:
   - `landing/dashboard-app.mjs:34-119` (`FEATURED_LAB`, 6 negara), `:128` (`DRILL_ITEMS`), `:458` (init `completeIds`), `:2143` (fallback frasa).
   - `landing/profile.mjs:309` (`expeditionIds`, 3 negara).
   - `landing/profile/japan-topics.mjs:7` + `landing/profile.mjs:425-427` + `scripts/build-static.mjs:176-181` (3 ruang khusus Jepang).
   - `landing/asia-facts.mjs:533-546` (`EXISTING_LOCAL_PHOTOS`, 12 override) boleh tetap sebagai cache gambar, tetapi tidak boleh memberi label kelengkapan.
6. **R6 - Foto bukan "pengganti" blok.** Negara yang hanya punya 4 foto dan tanpa frasa kedua dinyatakan `PARSIAL` meski fotonya 4.
7. **R7 - Halaman profil tetap jujur.** Profil `PARSIAL` tetap bisa dibuka, menampilkan pemberitahuan dan tautan ke profil LENGKAP di kawasan yang sama (perilaku sekarang `landing/profile.mjs:358-372, :396-398`).

Definisi status per negara (dievaluasi dari record kanonik, tier P0):

- `KOSONG`: tidak ada `id` atau tidak ada `summary` atau tidak ada `identity.capital`.
- `PARSIAL`: ada konten, tetapi >= 1 aturan P0 gagal.
- `LENGKAP`: SEMUA aturan P0 lulus (checklist §7).

Target akhir kontrak: 48/48 `LENGKAP` P0; paritas = 100% (definisi skor §6).

---

## 3. Blok Konten Wajib per Negara dan Minimum Terukur

Kolom "Status" menunjukkan hubungan dengan kode hari ini: `ADA` (sudah ada, tinggal dinaikkan), `UBAH` (ada tetapi bentuknya harus diganti), `BARU` (belum ada sama sekali di codebase).

### B1. `identity` - identitas terstruktur (UBAH; sebagian ADA)

Sumber hari ini: `country-catalog.json` (id, name, region, m49, labelCoordinates) + `ASIA_FACTS` (capital, language, neighbors; tanpa URL) + `assets/profiles/<ID>.json` `location` (bersumber).

| Field | P0 | P1 | P2 |
|---|---|---|---|
| `id`, `name`, `region`, `m49` (dari katalog) | wajib | - | - |
| `capital` `{value, sourceId}` | wajib | - | - |
| `currency` `{name, code, sourceId}` | wajib | - | - |
| `languages[]` `{name, code?, sourceId}` minimal bahasa resmi | >= 1 | semua bahasa resmi | - |
| `coordinates` `{lon, lat, sourceId}` titik label katalog | wajib | - | - |
| `location` titik cerita bersumber (sudah ada) | wajib | - | - |
| `silhouette` (turunan `asia-admin0.geojson`, tanpa data baru) | otomatis | - | - |
| `population` `{value, year, sourceId}` | - | wajib | - |
| `areaKm2` `{value, sourceId}` | - | wajib | - |
| `timezones[]` `{name, sourceId}` | - | wajib | - |

Aturan: `region` hanya salah satu dari 5 kawasan katalog (`Semua` di `dashboard-app.mjs:29` adalah filter, bukan wilayah). Bentuk pemerintahan, bendera, dan kode telepon TIDAK diwajibkan (tidak ada aset/field di codebase).

### B2. `summary` - ringkasan (ADA, dinaikkan)

| Properti | P0 | P1 |
|---|---|---|
| Panjang | 120-280 karakter (sekarang min 108; 3 negara di bawah 120: PHL 108, IDN 111, BHR 119) | - |
| Kalimat | >= 2 kalimat | - |
| Isi | menyebut >= 1 entitas konkret (tempat/budaya/frasa) yang ada di bab negara itu | - |
| `overview` ringkasan panjang | - | 80-120 kata, 1 paragraf, bersumber |

### B3. `facts[]` - fakta bersumber (ADA, dinaikkan)

| Properti | P0 | P1 | P2 |
|---|---|---|---|
| Jumlah | >= 5 (sekarang 3) | >= 8 | >= 12 |
| `key` enum | wajib, unik per negara, dari daftar: `ibu-kota, mata-uang, bahasa, luas, populasi, warisan-dunia, bentuk-pemerintahan, hari-kemerdekaan, mata-pencaharian, kuliner, iklim, infrastruktur` | - | - |
| `label` Indonesia | wajib, kanonik per `key` (menghapus 17 varian label sekarang) | - | - |
| `value` | wajib | - | - |
| `sourceId` + `sourceName` + `sourceQuote` | wajib (sekarang `sourceName` tidak ada, `sourceQuote` tidak ada) | - | - |
| Sebaran | >= 1 fakta bersumber T1 (lihat §5) | - | - |

### B4. `sections[]` - bab (ADA, dinaikkan)

| Properti | P0 | P1 | P2 |
|---|---|---|---|
| ID bab | `tempat, budaya, frasa` (3, urutan tetap) | + `sejarah, kuliner` (5) | + `alam, kehidupan-kini` (7) |
| Panjang `body` | >= 120 kata per bab (sekarang median 24-39 kata) | >= 250 kata | >= 350 kata |
| Struktur | >= 3 paragraf dipisah `\n\n`; >= 2 nama diri/entitas konkret; >= 1 detail yang bisa diverifikasi | - | - |
| Sumber | `sourceId` + `sourceName` + `sourceQuote` per bab | - | - |
| Foto bab | >= 1 foto ber-`chapter` untuk tiap bab P0 (B7) | untuk tiap bab P1 | untuk tiap bab P2 |

Total P0: 48 x 3 x 120 = 17.280 kata (sekarang 6.036 kata untuk 48 negara).

### B5. `phrases[]` - bank frasa (SEBAGIAN ADA: 1 frasa per negara; BARU untuk sisanya)

Frasa pertama WAJIB identik dengan `sections[frasa].phrase` (satu sumber kebenaran; menghapus drift `ASIA_FACTS` yang 34/48 beda script dan 42/48 beda meaning).

| Field | Wajib | Aturan |
|---|---|---|
| `id` | ya | `PREFIX-<kode bahasa>-<nn>` stabil, mis. `JPN-ja-01` |
| `script` | ya | Aksara sumber, apa adanya |
| `reading` | ya | Transliterasi Latin bersumber; `null` tidak diterima pada P0 (sekarang 13 negara kosong) |
| `meaning` | ya | Indonesia, 1-8 kata |
| `useWhen` | ya | 1 kalimat konteks (situasi, lawan bicara, sopan/akrab) |
| `lang` (BCP-47) | ya | Kode untuk `speechSynthesis` (`landing/profile/phrase-audio.mjs:24-30` `normalizeLang`) |
| `readingLang` (BCP-47) | ya | Untuk atribut `lang` pembaca (sekarang 20 negara kosong) |
| `register` | ya | enum: `sopan, netral, akrab` |
| `category` | ya | enum: `sapaan, terima-kasih, maaf, bantuan, arah, harga, angka, darurat, kecil` |
| `sourceId` + `sourceName` + `sourceQuote` | ya | Wajib ada di setiap frasa |

| Jumlah | P0 | P1 | P2 |
|---|---|---|---|
| Minimum | 6 (kategori wajib: `sapaan` >= 2, `terima-kasih` atau `maaf` >= 1, `bantuan` atau `arah` >= 1, `harga` atau `angka` >= 1, `darurat` atau `kecil` >= 1) | 12 | 24 |

### B6. `etiquette[]` - etika lokal (UBAH; sekarang 1 kalimat tanpa sumber di `ASIA_FACTS.etiquette`)

| Field | Wajib |
|---|---|
| `situation` | ya, 1 kalimat |
| `do` | ya, 1 kalimat |
| `dont` | ya, 1 kalimat |
| `category` | enum: `sapaan, meja-makan, ibadah, pakaian, tamu, uang-tawar, foto` |
| `sourceId` + `sourceName` + `sourceQuote` | ya |

| Jumlah | P0 | P1 | P2 |
|---|---|---|---|
| Minimum | 5 (minimal 3 kategori berbeda) | 8 | 12 |

### B7. `photos[]` - foto berlisensi (ADA 4; dinaikkan)

| Properti | P0 | P1 | P2 |
|---|---|---|---|
| Jumlah | >= 4 (tetap) | >= 8 | >= 12 |
| Peran | 1 `lead` + >= 2 `chapter` + sisanya `gallery` | sama | sama |
| `chapter` enum | `tempat, budaya, frasa` (setiap bab P0 punya >= 1) | + `sejarah, kuliner` | + `alam, kehidupan-kini` |
| Wajib per foto | `src, width, height, alt, caption, author, sourceUrl, license, licenseUrl, modification?, role, chapter?` | - | - |
| `alt` | 8-125 karakter, mendeskripsikan yang terlihat (bukan "foto indah") | - | - |
| `caption` | <= 90 karakter, menyebut lokasi yang bisa diverifikasi | - | - |
| `width` minimum | 960 px | 1200 px | 1600 px |
| Format | `.webp` (kecuali legacy `/landing/profile/asakusa.jpg` JPN) | - | - |
| Lisensi diizinkan | `CC BY 2.0/3.0/4.0`, `CC BY-SA 2.0/3.0/4.0`, `CC0 1.0`, `Domain publik` (5 varian) | - | - |
| Lisensi dilarang | semua `NC`, `ND`, "fair use", tanpa lisensi | - | - |

Kekurangan hari ini yang wajib ditutup P0: 87 foto tanpa `chapter`; `frasa` hanya 11/48; KWT tanpa foto `budaya`; SGP tanpa foto `tempat`; `role` belum ada.

### B8. `neighbors[]` - negara tetangga (ADA di `ASIA_FACTS`, tanpa sumber)

| Properti | P0 | P1 | P2 |
|---|---|---|---|
| Jumlah | >= 3 id katalog valid, bukan diri sendiri | >= 4 | >= 5 |
| Sumber | `neighborsSource` `{sourceId, sourceName}` wajib (sekarang tidak ada) | - | - |
| Konsistensi | setiap id ada di `country-catalog.json`; duplikat ditolak | - | - |

Catatan kode: panel atlas memotong `neighbors` ke 3 (`landing/dashboard-app.mjs:988`), jadi UI tetap 3 selama P0; data menyimpan lebih.

### B9. `exercises` - latihan per tahap (BARU untuk 45 negara; ADA untuk 3)

Bentuk mengikuti `landing/expedition-data.mjs` (JPN `:3-126`) dan `dashboard-learning.mjs:45-84`, tetapi sumber data pindah ke dossier (§4).

| Tahap | `STAGES.id` | Minimum P0 | Minimum P1 | Minimum P2 |
|---|---|---|---|---|
| Dengar | `listen` | >= 6 item; tiap item `{id, script, reading, meaning, lang, prompt, options[2-4] (1 benar), correctId, feedback}` + `sourceId` | 12 | 18 |
| Susun | `build` | >= 3 item; tiap item `{id, meaning, speakText, speakLang, answerOrder[>=3], tiles[>=3 {id,text,gloss}]}` | 6 | 9 |
| Dialog | `dialogue` | >= 2 skenario; tiap skenario `{id, setting, npcName, lead, turns[>=3 {npcLine, hint, choices[>=2, 1 benar] {label, correct, npcReply}}]}` | 4 skenario, 4 giliran | 6 skenario, 4 giliran |
| Rute | `route` | >= 3 checkpoint, >= 4 langkah; tiap langkah `{prompt, choices[>=2 {label, correct, reply}]}` | 6 checkpoint, 6 langkah | 9 langkah |
| Cap | `stamp` | `{script, title, city, badge}` (4 field, sama untuk 48) | - | - |

Aturan tambahan: tiap tahap wajib punya >= 1 item untuk setiap `phrases[].id` P0 (minimal 6 frasa P0 terpakai di `listen` atau `build`); umpan balik salah tidak boleh menyebut jawaban benar kecuali sebagai koreksi eksplisit (pola JPN `expedition-data.mjs:34, :46`).

### B10. `glossary[]` - glosarium (BARU)

| Field | Wajib |
|---|---|
| `term` | ya (boleh aksara lokal) |
| `script`, `reading` | ya jika istilah non-Latin; jika tidak, `script` = `term`, `reading` = `term` |
| `meaning` | ya, Indonesia, 2-12 kata |
| `note` | 1 kalimat konteks (opsional P0, wajib P1) |
| `chapter` | enum bab tempat istilah muncul |
| `sourceId` | ya |

| Jumlah | P0 | P1 | P2 |
|---|---|---|---|
| Minimum | 10 | 20 | 40 |

### B11. `review` - hook retensi (BARU kecuali streak/cap yang sudah ADA)

Konten yang wajib disuplai (bukan state pengguna):

| Field | Minimum P0 | Keterangan |
|---|---|---|
| `review.items[]` | >= 20 per negara, tiap item `{itemId, skill: enum recall\|recognition\|production, difficulty: 1-3, chapter, refId}` | `itemId` stabil lintas rilis; `refId` menunjuk `phrases[].id` atau `glossary[].term` |
| Cakupan | >= 1 item `recall` dan >= 1 `production` per bab P0 | - |
| Pool tantangan harian | >= 1 item tiap `skill` | Pengganti `DRILL_ITEMS` 6 negara (`dashboard-app.mjs:128`) |

Mekanik runtime (BARU, bukan konten): jadwal ulasan berjeda memakai `itemId` + `review.items[].difficulty`, interval usulan 1, 3, 7, 14, 30, 60, 120, 240 hari; status jatuh tempo disimpan per pengguna di `progress` server (sekarang `saveUserExpedition` di `landing/auth.mjs`). State tidak boleh disimpan di konten. Yang sudah ada dan dipertahankan: streak harian (`dashboard-activity.mjs:72-84`), cap paspor (`:87-110`), antrean salah (`dashboard-learning.mjs:96-137` di-upgrade membaca jadwal SRS).

### B12. `sources[]` - daftar sumber (BARU sebagai registri; URL parsial ADA di profil)

| Properti | P0 | P1 |
|---|---|---|
| Entri `{id, name, url, kind, accessedAt}` | >= 6 entri, >= 3 host berbeda, >= 1 `kind: institutional` | >= 12 entri, >= 5 host |
| `kind` enum | `institutional, reference, media, primary` | - |
| `url` | https, `URL.canParse` | - |
| `accessedAt` | tanggal ISO `YYYY-MM-DD` | - |
| Kutipan | setiap sumber yang dipakai klaim punya `sourceQuote` (<= 200 karakter, salinan harfiah dari halaman) | - |

Sekarang: rata-rata 4,375 host berbeda per profil (tidak ada negara dengan <= 1 host), tetapi `sourceName`/`sourceQuote`/`accessedAt` belum ada, dan seluruh `asia-facts.mjs` tanpa URL.

---

## 4. Skema Penyimpanan yang Direkomendasikan

### 4.1 Keputusan

Dua file per negara, keduanya di `assets/` (sumber), keduanya di-emit ke `dist/` oleh build:

| File | Isi | Alasan |
|---|---|---|
| `assets/profiles/<ID>.json` (`schemaVersion: 2`, aditif) | B1-B4, B7 foto, B8 tetangga, B12 sumber | Tetap menjadi satu-satunya input SSR `landing/profile.mjs` dan `country-basics.mjs`. Field lama `id, summary, location, facts, sections, photos` TIDAK berubah bentuk agar `profile.test.mjs` dan `country-basics.test.mjs` tetap membaca |
| `assets/dossiers/<ID>.json` (baru) | B5 frasa, B6 etika, B9 latihan, B10 glosarium, B11 item ulasan, B12 sumber khusus dossier | Muatan belajar berat (target ~25-60 KB/negara) tidak boleh memperlambat SSR profil dan tidak mengubah `revision` basics |

Alasan menolak alternatif "semua di `assets/profiles/<ID>.json`": `country-basics.test.mjs:37-45` membandingkan `deepEqual` facts/location/phrase/section dengan editorial; menambah 40 item latihan ke record yang sama memaksa tes itu ditulis ulang total. Alasan menolak "hanya dossier untuk semua": SSR profil butuh bab dan foto di `assets/profiles`.

Dist baru: `/landing/profile/dossier/<ID>.json` (48 file).

### 4.2 `assets/profiles/<ID>.json` v2 - potongan JPN

Nilai di bawah contoh struktur; nilai nyata wajib punya sumber dan diverifikasi ulang sebelum terbit.

```json
{
  "schemaVersion": 2,
  "id": "JPN",
  "summary": "Masuki Asakusa lewat Kaminarimon, ikuti jalan pertokoan Nakamise menuju aula Senso-ji, lalu lihat Tokyo Skytree dari tepi Sungai Sumida.",
  "identity": {
    "capital": { "value": "Tokyo", "sourceId": "s1" },
    "currency": { "name": "Yen", "code": "JPY", "sourceId": "s1" },
    "languages": [{ "name": "Jepang", "code": "ja", "sourceId": "s1" }],
    "coordinates": { "lon": 138.4, "lat": 36.2, "sourceId": "s2" }
  },
  "location": {
    "name": "Kaminarimon, Asakusa",
    "coordinates": [139.79637, 35.71113],
    "sourceUrl": "https://mapcarta.com/W173154849",
    "sourceName": "Mapcarta / OpenStreetMap"
  },
  "facts": [
    { "key": "ibu-kota", "label": "Ibu kota", "value": "Tokyo", "sourceId": "s1", "sourceName": "Japan Government", "sourceQuote": "..." },
    { "key": "mata-uang", "label": "Mata uang", "value": "Yen (JPY)", "sourceId": "s1", "sourceName": "Japan Government", "sourceQuote": "..." },
    { "key": "bahasa", "label": "Bahasa resmi", "value": "Jepang", "sourceId": "s1", "sourceName": "Japan Government", "sourceQuote": "..." },
    { "key": "warisan-dunia", "label": "Warisan dunia", "value": "22 situs (contoh struktur, verifikasi)", "sourceId": "s3", "sourceName": "UNESCO World Heritage Centre", "sourceQuote": "..." },
    { "key": "populasi", "label": "Populasi", "value": "123,8 juta (2024)", "sourceId": "s4", "sourceName": "Statistics Bureau of Japan", "sourceQuote": "..." }
  ],
  "sections": [
    { "id": "tempat", "title": "Dari Kaminarimon ke Sungai Sumida", "body": "... >= 120 kata, 3 paragraf ...", "sourceId": "s2", "sourceName": "Japan National Tourism Organization", "sourceUrl": "https://www.japan.travel/en/destinations/kanto/tokyo/asakusa-and-around/", "sourceQuote": "..." },
    { "id": "budaya", "title": "Di aula utama Senso-ji", "body": "...", "sourceId": "s5", "sourceName": "Panduan resmi Senso-ji", "sourceUrl": "https://www.senso-ji.jp/english/", "sourceQuote": "..." },
    { "id": "frasa", "title": "Memulai percakapan dengan sopan", "body": "...", "sourceId": "s6", "sourceName": "Marugoto, The Japan Foundation", "sourceUrl": "https://marugoto.jpf.go.jp/...", "sourceQuote": "...",
      "phrase": { "script": "すみません", "reading": "Sumimasen", "meaning": "Permisi", "useWhen": "Menarik perhatian penjaga toko sebelum bertanya", "lang": "ja", "readingLang": "ja-Latn", "register": "sopan", "category": "sapaan", "sourceId": "s6" }
    }
  ],
  "photos": [
    { "src": "/landing/profile/photos/JPN/nakamise.webp", "width": 960, "height": 710, "alt": "...", "caption": "...", "author": "Aranril", "sourceUrl": "https://commons.wikimedia.org/wiki/File:...", "license": "CC BY 2.0", "licenseUrl": "https://creativecommons.org/licenses/by/2.0", "modification": "Ukuran disesuaikan dan dikonversi ke WebP", "role": "chapter", "chapter": "tempat" }
  ],
  "neighbors": [{ "id": "KOR", "sourceId": "s7" }, { "id": "CHN", "sourceId": "s7" }, { "id": "PHL", "sourceId": "s7" }],
  "sources": [
    { "id": "s1", "name": "Japan Government", "url": "https://www.japan.go.jp/japan/index.html", "kind": "institutional", "accessedAt": "2026-12-20" }
  ]
}
```

Aturan kompatibilitas: field lama tetap; `sourceUrl` lama dipertahankan di bab agar `country-basics.test.mjs:44` lulus; `sourceId` merujuk `sources[]` di file yang sama. `sections[].phrase` boleh memuat kunci baru, tetapi kunci lama (`script,reading,meaning,lang,readingLang`) tidak dihapus.

### 4.3 `assets/dossiers/<ID>.json` - potongan JPN

```json
{
  "schemaVersion": 1,
  "id": "JPN",
  "tier": "P0",
  "sources": [
    { "id": "d1", "name": "Marugoto, The Japan Foundation", "url": "https://marugoto.jpf.go.jp/...", "kind": "institutional", "accessedAt": "2026-12-20" }
  ],
  "phrases": [
    { "id": "JPN-ja-01", "script": "すみません", "reading": "Sumimasen", "meaning": "Permisi", "useWhen": "Menarik perhatian sebelum bertanya", "lang": "ja", "readingLang": "ja-Latn", "register": "sopan", "category": "sapaan", "sourceId": "d1", "sourceQuote": "..." },
    { "id": "JPN-ja-02", "script": "ありがとうございます", "reading": "Arigatou gozaimasu", "meaning": "Terima kasih", "useWhen": "Setelah dibantu atau menerima sesuatu", "lang": "ja", "readingLang": "ja-Latn", "register": "sopan", "category": "terima-kasih", "sourceId": "d1", "sourceQuote": "..." }
  ],
  "etiquette": [
    { "id": "JPN-etq-01", "situation": "Berdoa di aula kuil", "do": "Rapatkan telapak tangan dan beri ruang", "dont": "Memotret jemaah yang sedang beribadah", "category": "ibadah", "sourceId": "d2", "sourceQuote": "..." }
  ],
  "glossary": [
    { "term": "おみくじ", "script": "おみくじ", "reading": "Omikuji", "meaning": "Undian ramalan kertas", "note": "Diambil di kuil setelah berdoa", "chapter": "budaya", "sourceId": "d2" }
  ],
  "exercises": {
    "listen": [
      { "id": "JPN.listen.01", "script": "すみません", "reading": "Sumimasen", "meaning": "Permisi", "lang": "ja-JP", "prompt": "Ungkapan mana untuk menarik perhatian dengan sopan?", "options": [{ "id": "a", "text": "すみません", "reading": "Sumimasen" }, { "id": "b", "text": "ありがとう", "reading": "Arigatou" }], "correctId": "a", "feedback": "...", "sourceId": "d1" }
    ],
    "build": [
      { "id": "JPN.build.01", "meaning": "Permisi, di mana stasiun?", "speakText": "すみません、えきはどこですか？", "speakLang": "ja-JP", "answerOrder": ["すみません、", "えきは", "どこですか？"], "tiles": [{ "id": "t1", "text": "すみません、", "gloss": "Permisi," }, { "id": "t2", "text": "えきは", "gloss": "stasiun" }, { "id": "t3", "text": "どこですか？", "gloss": "di mana?" }] }
    ],
    "dialogue": [
      { "id": "JPN.dlg.01", "setting": "Toko suvenir Nakamise", "npcName": "Penjaga Toko Nakamise", "lead": "...", "turns": [
        { "npcLine": "Irasshaimase! Ada yang bisa saya bantu?", "hint": "Buka dengan sapaan sopan.", "choices": [{ "label": "Sumimasen, boleh saya lihat kipas lipat?", "correct": true, "npcReply": "..." }, { "label": "Berapa harganya?", "correct": false, "npcReply": "..." }] }
      ] }
    ],
    "route": {
      "checkpoints": ["Kaminarimon", "Tanya arah", "Stasiun Asakusa"],
      "steps": [
        { "id": "JPN.route.01", "prompt": "Pos 1 ...", "choices": [{ "label": "Amati papan petunjuk", "correct": true, "reply": "..." }, { "label": "Ikuti kerumunan", "correct": false, "reply": "..." }] }
      ]
    },
    "stamp": { "script": "日本", "title": "Jepang", "city": "Asakusa, Tokyo", "badge": "Jepang · Asakusa" }
  },
  "review": {
    "items": [
      { "itemId": "JPN.rev.01", "skill": "recall", "difficulty": 1, "chapter": "frasa", "refId": "JPN-ja-01" }
    ]
  }
}
```

### 4.4 Kebutuhan migrasi dan build (file dan baris konkret)

Baru:

- `landing/profile/parity.mjs`: satu-satunya validator (`evaluateP0(country, profile, dossier) -> {passed, failed[], status}`) diimpor oleh `profile.mjs`, `country-basics.mjs`, `dashboard-basics.mjs`, dan skrip audit. Tidak menduplikasi aturan di empat tempat.
- `scripts/audit-profile-parity.mjs`: §6.
- `assets/dossiers/` 48 file.

Diubah:

| File | Baris | Perubahan |
|---|---|---|
| `landing/profile.mjs` | `:16` | `chapterNames` ditambah bab tier P1/P2 |
| | `:108-115` | `isPhoto`: tambah `role`, `chapter` enum, allowlist lisensi, `width >= 960` |
| | `:146` | `.slice(0, 4)` menjadi batas per tier (4/8/12) |
| | `:151-155` | `isCompleteEditorial` didelegasikan ke `parity.mjs` |
| | `:164-167` | `renderProfileIndex` melaporkan paritas per blok |
| | `:309` | hapus `expeditionIds`; tombol ekspedisi tampil jika `dossier.id === country.id` (48 negara) |
| | `:425-427` | `extraHead` khusus JPN dihapus atau diganti flag fitur seragam |
| `landing/country-basics.mjs` | `:4-9`, `:15-41` | subjek mengikuti bab P0 (tetap 4); `complete` memakai `parity.mjs`; `facts` boleh > 3 |
| `landing/dashboard-basics.mjs` | `:5`, `:34-44`, `:89-100`, `:165` | render `useWhen`, `register`, `category` frasa; `isCompletePackage` memakai validator bersama; fetch dossier terpisah untuk materi latihan |
| `landing/dashboard-app.mjs` | `:34-119`, `:128`, `:314-316`, `:458`, `:1936`, `:2143`, `:2967-2968` | hapus `FEATURED_LAB` dan `DRILL_ITEMS`; katalog 48 jadi sumber; `completeIds` dari `index.json`; panel `:948-990` membaca `identity`, `facts`, `neighbors` dari profil (bukan `ASIA_FACTS`) |
| `landing/expedition-data.mjs` | `:1-376` | jadi loader yang membaca `/landing/profile/dossier/<ID>.json` untuk 48 id; bentuk objek dipertahankan (`journal, training, dialogue, mission`) atau dipetakan dari `exercises` |
| `landing/dashboard-learning.mjs` | `:4`, `:45-84` | `makeChallenge` membaca semua item, bukan `round1`/`turns[0]`/`steps[0]`; round id tetap `phrase, conversation, route` |
| | `:96-137` | antrean salah tetap; ditambah pembaca jadwal SRS (`review.items[].difficulty`) |
| `landing/dashboard-activity.mjs` | `:2`, `:87-110` | kind `review` dipertahankan; cap = semua tahap P0 selesai untuk 48 negara |
| `landing/asia-facts.mjs` | `:2`, `:533-552` | field `script, reading, meaning` **dideprecate** (diturunkan dari `sections[frasa].phrase` saat build) atau diberi test kesetaraan; tambah `sourceUrl` per field; `EXISTING_LOCAL_PHOTOS` hanya cache gambar |
| `landing/preview.mjs` | `:10`, `:229-252` | regex menjadi `(data|basics|dossier)`; render dossier |
| `scripts/build-static.mjs` | `:85-86`, `:151-170`, `:187` | `mkdir` + tulis `dist/landing/profile/dossier/<ID>.json` untuk 48; tambah hitungan paritas di log |
| `scripts/verify.ps1` | `:71-83` | tambah cek jumlah `dossier` = 48 dan panggil `audit-profile-parity.mjs` |
| `landing/test/profile.test.mjs` | `:248`, `:251`, `:319` | `photos.length === 4` -> `>= 4` dengan peran `lead/chapter`; `facts` >= 5; tetap 48/48 LENGKAP |
| `landing/test/country-basics.test.mjs` | `:36` | `facts.length === 3` -> `>= 5` dan `deepEqual` tetap |

Catatan: mengubah `:36` adalah perubahan sengaja pada ekspektasi tes, bukan penghapusan tes. Tes baru `landing/test/profile-parity.test.mjs` wajib ditambahkan bersamaan.

---

## 5. Aturan Sumber dan Anti-Halusinasi

1. **Tanpa URL, tidak terbit.** Setiap node klaim (`identity.*`, `facts[]`, `sections[]`, `phrases[]`, `etiquette[]`, `glossary[]`, `neighbors`, tiap item `exercises.*` yang menyebut fakta bahasa, dan tiap `sourceQuote`) wajib merujuk `sourceId` di `sources[]` file yang sama. Klaim tanpa `sourceId` = gagal P0.
2. **`sourceQuote` wajib.** Salinan harfiah <= 200 karakter dari halaman sumber yang membuktikan klaim. Ini yang membedakan "ada URL" dari "URL mendukung klaim". Draf dari LLM tanpa `sourceQuote` yang cocok dengan halaman = ditolak.
3. **Tingkat sumber.**
   - T1 `institutional`: situs pemerintah, UNESCO, lembaga warisan, pariwisata nasional resmi, museum, perpustakaan nasional, universitas, bank sentral. Minimal 1 T1 per negara (P0).
   - T2 `reference`: ensiklopedia/lembaga rujukan (mis. Britannica, Ethnologue, dataset PBB/Bank Dunia). Boleh untuk angka, tidak boleh satu-satunya sumber untuk klaim budaya.
   - T3 `media`: liputan, panduan perjalanan penerbit. Boleh untuk konteks, bukan untuk angka resmi.
   - T4 `community`: forum, blog pribadi, media sosial, keluaran LLM. DILARANG sebagai sumber terbit. Boleh dipakai untuk menemukan calon sumber T1-T3, tidak masuk `sources[]`.
   - Wikipedia: boleh untuk menemukan sumber asli (daftar referensi di artikel), tidak boleh dikutip sebagai `sourceUrl` terbit.
4. **Kontradiksi.** Bila dua sumber berbeda, catat keduanya di `sources[]`, pilih yang T1 untuk `value`, dan tulis `note` 1 kalimat. Dilarang memilih diam-diam.
5. **Transliterasi.** `reading` wajib berasal dari sumber yang dikutip. Bila sumber tidak menyediakan transliterasi, `reading: null` dan status negara turun ke `PARSIAL` (aturan P0 menolak `null`). Dilarang mengarang transliterasi (13 negara sekarang tanpa `reading`: AZE, BRN, KHM, LAO, MMR, MYS, PHL, PRK, TKM, TLS, TUR, UZB, VNM).
6. **Angka ber waktu.** Populasi/luas wajib `year` + sumber T1; angka tanpa tahun ditolak.
7. **Lisensi foto.** Wajib rantai lengkap `author + sourceUrl + license + licenseUrl` (bentuk yang sudah divalidasi `landing/profile.mjs:108-115`); lisensi harus di allowlist B7 dan `licenseUrl` harus resolve; `modification` wajib ditulis bila di-resize/dikonversi/dipotong (pola `JPN.json:71, :83`). Foto Commons wajib `sourceUrl` menunjuk halaman File, bukan URL unggahan langsung.
8. **Bahasa.** Konten Indonesia; istilah asing/aksara lokal memakai atribut `lang` BCP-47 (pola `landing/dashboard-basics.mjs:28-32`). Dilarang emoji sebagai ikon dan dilarang klise ("menakjubkan", "wajib dikunjungi").
9. **Larangan klaim tanpa bukti.** Agent/penulis tidak boleh mengisi blok dengan "umumnya", "biasanya", "menurut beberapa sumber" tanpa `sourceId`. Glosarium dan etika mengikuti aturan yang sama dengan fakta.

---

## 6. Verifikasi Mekanis

### 6.1 Skrip dan tes

- `scripts/audit-profile-parity.mjs` (baru): membaca 48 record + dossier, menjalankan validator `landing/profile/parity.mjs`, menulis `assets/reports/profile-parity.json`, exit 1 bila ada negara tidak LENGKAP P0 atau ada pelanggaran aturan.
- `landing/test/profile-parity.test.mjs` (baru): memuat laporan yang sama dan mengunci ambang P0; otomatis ikut `landing/test/*.test.mjs` (`scripts/verify.ps1:31`).
- `scripts/audit-sources.mjs --online` (baru, opsional, tidak dipanggil `verify.ps1`): cek HTTP 200, host akhir, `licenseUrl` resolve, dan `sourceQuote` muncul di teks halaman (normalisasi spasi, case-insensitive). Cache hasil di `assets/reports/source-cache.json` agar tidak memukul situs berulang. Status: `OK`, `UNVERIFIED` (jaringan gagal), `MISMATCH` (kutipan tidak ditemukan = klaim tanpa bukti).

### 6.2 Skor paritas

Untuk tiap blok `b` pada tier P0: `lulus(b) = jumlah negara yang lulus SEMUA aturan blok b`. `skor(b) = lulus(b) / 48`.

- `parityScore = min_b skor(b)` (aturan blok terlemah; rata-rata tidak dipakai karena menyembunyikan negara tertinggal).
- `LENGKAP` = `parityScore === 1` dan status 48/48.
- Laporan memuat `perBlock`, `perCountry` (failed rules), `parityScore`, `generatedAt`.

Nilai awal dari data hari ini (sebelum migrasi), dihitung dari aturan di §3: blok yang sudah 48/48 hanya `photos` jumlah 4 (bukan chapter), `neighbors` jumlah 3 (tanpa sumber), `sections` jumlah 3 (panjang kata gagal). Semua blok lain < 48/48. `FEATURED_LAB` 6 negara dan `expedition-data` 3 negara tidak memberi kontribusi paritas.

### 6.3 Daftar aturan yang dicek otomatis

| ID | Aturan | Level |
|---|---|---|
| PR-01 | 48 record profil + 48 dossier ada, `id` = katalog | P0 |
| PR-02 | `identity.capital`, `currency.code`, `languages[>=1]`, `coordinates`, `location` ada + bersumber | P0 |
| PR-03 | `summary` 120-280 char, >= 2 kalimat, menyebut >= 1 entitas dari bab | P0 |
| PR-04 | `facts` >= 5, `key` unik dan ada di enum, label kanonik, tiap fakta punya `sourceId` valid | P0 |
| PR-05 | `sections` tepat 3 bab P0 (urutan `tempat, budaya, frasa`), tiap `body` >= 120 kata, >= 3 paragraf, bersumber | P0 |
| PR-06 | `phrases` >= 6, `id` unik, `script`/`reading`/`meaning`/`useWhen`/`lang`/`readingLang`/`register`/`category` terisi, kategori wajib terpenuhi, bersumber | P0 |
| PR-07 | `phrases[0]` = `sections[frasa].phrase` (script, reading, meaning, lang) | P0 |
| PR-08 | `etiquette` >= 5, >= 3 kategori, tiap item bersumber + `do` + `dont` | P0 |
| PR-09 | `photos` >= 4, 1 `lead`, >= 2 `chapter`, tiap bab P0 punya >= 1 foto, `role` dan `chapter` sah, lisensi allowlist, `alt` 8-125, `width >= 960` | P0 |
| PR-10 | `neighbors` >= 3 id katalog valid bukan diri sendiri + sumber | P0 |
| PR-11 | `exercises.listen` >= 6 item valid (1 opsi benar per item) | P0 |
| PR-12 | `exercises.build` >= 3 item valid (`answerOrder` = permutasi `tiles[].text`) | P0 |
| PR-13 | `exercises.dialogue` >= 2 skenario, tiap skenario >= 3 giliran, tiap giliran 1 pilihan benar | P0 |
| PR-14 | `exercises.route` >= 3 checkpoint + >= 4 langkah, tiap langkah 1 pilihan benar | P0 |
| PR-15 | `exercises.stamp` 4 field terisi (48/48) | P0 |
| PR-16 | `glossary` >= 10, tiap item punya `meaning` + `chapter` + `sourceId` | P0 |
| PR-17 | `review.items` >= 20 dengan `itemId` unik, `refId` valid, >= 1 `recall` dan >= 1 `production` per bab | P0 |
| PR-18 | `sources` >= 6 entri, >= 3 host berbeda, >= 1 `institutional`, tiap `sourceQuote` non-kosong | P0 |
| PR-19 | Semua `sourceUrl`, `licenseUrl`, `sources[].url` https dan `URL.canParse` | P0 |
| PR-20 | Nilai sesuai tier (P1/P2 hanya dihitung bila seluruh negara sudah P0) | P1/P2 |

Setiap pelanggaran melaporkan `countryId`, `ruleId`, `path` (mis. `facts[2].sourceId`).

---

## 7. Acceptance Criteria dan Checklist Audit

Kontrak ini selesai (LULUS) bila:

- **AC-01 (Paritas P0)**. Given 48 record profil + 48 dossier P0, When `node scripts/audit-profile-parity.mjs` dijalankan, Then exit 0, `parityScore === 1`, 48/48 `LENGKAP`.
- **AC-02 (Keseragaman tier)**. Given laporan paritas, When satu negara P0 `PARSIAL` dan 47 `LENGKAP`, Then exit 1 dan laporan menyebut `countryId` + ruleId yang gagal.
- **AC-03 (Tanpa sumber ditolak)**. Given record JPN dengan `facts[0].sourceId` dihapus, When audit dijalankan, Then exit 1 dengan `PR-04`.
- **AC-04 (Tanpa perlakuan khusus)**. Given kode program, When dicari `FEATURED_LAB`, `DRILL_ITEMS`, `expeditionIds` (literal), Then tidak ada daftar negara hardcode; semua daftar diturunkan dari `index.json`/paritas.
- **AC-05 (Frasa tanpa transliterasi ditolak)**. Given `phrases[]` berisi `reading: null` atau hilang, When audit dijalankan, Then exit 1 dengan `PR-06` (menutup 13 negara yang sekarang kosong).
- **AC-06 (Foto)**. Given foto dengan lisensi di luar allowlist atau tanpa `licenseUrl`, When audit dijalankan, Then exit 1 `PR-09`.
- **AC-07 (Batas foto & bab membaik)**. Given foto baru (P1 8/negara), When `profile.mjs` merender profil, Then `photos.length` sesuai tier dan `profile.test.mjs` lulus setelah ambang diperbarui ke `>= 4` dengan validasi peran.
- **AC-08 (Build dan preview)**. Given `scripts/build-static.mjs` dijalankan, When selesai, Then 48 `dist/landing/profile/dossier/<ID>.json`, 48 `basics`, 48 `data`, 48 `profil/<slug>/index.html` ada; `scripts/verify.ps1` exit 0.
- **AC-09 (Latihan 48 negara)**. Given dashboard dibuka untuk negara mana pun, When pengguna memilih tahap `listen/build/dialogue/route`, Then kelima tahap punya item dari `dossier/<ID>.json` (bukan 404 atau negara lain).
- **AC-10 (Sumber daring)**. Given `node scripts/audit-sources.mjs --online` dijalankan pada 48 record, When semua `sourceQuote` cocok, Then 0 `MISMATCH`; kegagalan jaringan dilaporkan `UNVERIFIED`, tidak dihitung lulus.

Checklist audit (bisa dicentang mekanis dari `assets/reports/profile-parity.json`):

- [ ] 48/48 `id`, `summary` (PR-01, PR-03)
- [ ] 48/48 `identity` bersumber (PR-02)
- [ ] 48/48 `facts` >= 5 kanonik bersumber (PR-04)
- [ ] 48/48 3 bab >= 120 kata, 3 paragraf (PR-05)
- [ ] 48/48 `phrases` >= 6 lengkap + sama dengan frasa bab (PR-06, PR-07)
- [ ] 48/48 `etiquette` >= 5 (PR-08)
- [ ] 48/48 `photos` 4 dengan peran + chapter tiap bab (PR-09)
- [ ] 48/48 `neighbors` >= 3 bersumber (PR-10)
- [ ] 48/48 latihan: listen 6, build 3, dialogue 2x3, route 4 langkah, cap (PR-11 s/d PR-15)
- [ ] 48/48 `glossary` >= 10 (PR-16)
- [ ] 48/48 `review.items` >= 20 + cakupan skill (PR-17)
- [ ] 48/48 `sources` >= 6, >= 3 host, >= 1 T1, `sourceQuote` ada (PR-18, PR-19)
- [ ] 0 daftar negara hardcode di kode (AC-04)
- [ ] `verify.ps1` exit 0; `audit-sources --online` 0 MISMATCH (AC-08, AC-10)

---

## 8. Prioritas P0/P1/P2 dan Pembagian Kerja

Prinsip: P0 adalah "setara dulu", bukan "dalam dulu". Semua 48 harus lulus P0 sebelum P1 disentuh (R3).

### P0 - Paritas dan kedalaman minimum (48 negara)

| Pekerjaan | Jenis | Beban riset | Perkiraan |
|---|---|---|---|
| Skema v2 + `assets/dossiers/` + `parity.mjs` + `audit-profile-parity.mjs` + `profile-parity.test.mjs` | rekayasa, tanpa riset | rendah | 1 lane teknis |
| Migrasi mekanis 48 profil (schemaVersion, `identity`, `sources` dari URL yang sudah ada, `sourceName` per fakta, label kanonik) | mekanis + verifikasi URL | rendah-sedang | 48 negara, batch per kawasan |
| `facts` 3 -> 5 bersumber + `sourceQuote` | riset ringan | sedang | 240 fakta |
| 3 bab diregangkan ke >= 120 kata (dari ~95 kata/negara sekarang) | penulisan ulang editorial | sedang | 17.280 kata |
| `phrases` 1 -> 6 (aksara, transliterasi, konteks, register, kategori) | riset bahasa | tinggi | 288 frasa |
| `etiquette` 1 kalimat -> 5 item bersumber | riset budaya | tinggi | 240 item |
| Foto: isi `role`/`chapter` untuk 192 foto, tambah foto chapter yang hilang (KWT budaya, SGP tempat, frasa 37 negara) | lisensi + riset | tinggi | min 40 foto baru (frasa) |
| Latihan P0 untuk 45 negara sisanya (listen 6, build 3, dialogue 2x3, route 4, cap) | penulisan latihan, ringan riset (pakai frasa/bab yang sudah bersumber) | sedang | 270 listen, 135 build, 90 dialog, 180 langkah |
| `glossary` 10/negara | turunan bab + frasa | rendah-sedang | 480 istilah |
| `review.items` 20/negara + peluncur ulangan, cap seragam 48 | rekayasa hook + konten | sedang | 960 item |
| `neighbors` sumber + aturan tanpa hardcode (`FEATURED_LAB` dihapus) | rekayasa | rendah | 1 lane |

Urutan eksekusi P0 disarankan (satu negara per PR, gate audit per PR):

1. Fondasi: skema + validator + audit + tes + pemetaan `expedition-data` ke dossier (bisa dengan 3 negara yang ada sebagai fixture).
2. Gelombang konten per kawasan, urut beban: Asia Tenggara (11), Asia Tengah (5), Asia Timur (5), Asia Selatan (9), Asia Barat (18). Tiap gelombang: profil v2 + dossier + audit lulus, baru lanjut.
3. Penutup: hapus daftar hardcode, build, `verify.ps1`, `audit-sources --online`.

Pembagian lane paralel (tidak berbagi file tulis):

- Lane A (teknis): `parity.mjs`, audit, tes, `profile.mjs`, `country-basics.mjs`, `dashboard-*.mjs`, `build-static.mjs`, `preview.mjs`.
- Lane B-E (riset konten per kawasan): hanya menulis `assets/profiles/<ID>.json` dan `assets/dossiers/<ID>.json` negaranya sendiri.
- Lane F (foto/lisensi): hanya `landing/profile/photos/<ID>/*` dan blok `photos` (koordinasi dengan lane kawasan lewat `photos` merge).

### P1 - Kedalaman (hanya setelah 48/48 P0)

- Bab 5 (`sejarah`, `kuliner`) >= 250 kata + foto chapter tiap bab.
- `phrases` 12, `etiquette` 8, `glossary` 20, `facts` 8, `photos` 8, `neighbors` 4.
- Latihan dinaikkan: listen 12, build 6, dialog 4x4, route 6 checkpoint/6 langkah.
- Peluncur ulasan berjeda (SRS) memakai `review.items[].difficulty`, interval 1/3/7/14/30/60/120/240 hari, disimpan di progres pengguna.
- Tantangan harian lintas 48 negara (mengganti kuis 6 negara di `dashboard-app.mjs:314-316`).
- `overview` 80-120 kata.

### P2 - Pengalaman (hanya setelah 48/48 P1)

- Bab 7 (`alam`, `kehidupan-kini`) >= 350 kata, `photos` 12, `phrases` 24, `glossary` 40, latihan listen 18/build 9/dialog 6x4/route 9.
- Generalisasi ruang interaktif Jepang (`landing/profile/japan-topics.mjs:7`, `build-static.mjs:176-181`) ke 48 negara, atau hapus sampai konten setara tersedia: sampai itu terjadi, ruang Jepang tidak boleh dipakai sebagai bukti "lebih lengkap".
- Audio rekaman per frasa (aset biner baru; sekarang hanya TTS di `phrase-audio.mjs`) dengan lisensi suara.
- Kapasitas 1 tahun: target konten total P2 = 48 x (7 bab x 350 kata + 24 frasa + 40 glosarium + 18 listen + 9 build + 24 giliran dialog + 9 langkah rute), artinya kurikulum dapat menyuplai > 1 tahun sesi 5-15 menit tanpa satu negara pun lebih tipis.

### Definisi selesai per negara

Sebuah negara dinyatakan selesai pada tier berlaku bila: `audit-profile-parity.mjs` melaporkan 0 pelanggaran untuk `countryId` itu, `audit-sources --online` 0 `MISMATCH`, `verify.ps1` exit 0, dan tidak ada kode yang menempatkannya di daftar khusus.



