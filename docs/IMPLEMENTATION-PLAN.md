# IMPLEMENTATION-PLAN — Misi Profil Dashboard (P6–P8) + Gelombang Konten P0

Rencana teknis eksekusi misi aktif di `TODO.md:3-23`. Acuan desain: `PROFILE-PANEL-DESIGN.md`. Acuan konten: `PROFILE-CONTENT-CONTRACT.md`.

> Status per 2026-12-25 (akhir hari): P1–P6 `✅ Done`. P6 selesai (bukti `landing/evidence/profile-panel-2026-12-25/verify-report.json` PASS 4 viewport + 4 state; tes 22/22; `verify.ps1` exit 0 setelah fix `landingFiles`). Belum commit (STOP-GATE). P7 `⏳ Queued` — boleh mulai. P8 `⛔ Blocked: menunggu P7`.

---

## 1. Ringkasan task board

| ID | Task | Owner | Status | Prasyarat | Acceptance ringkas |
|---|---|---|---|---|---|
| P1 | Audit panel + paritas + landmark | @oracle | ✅ | — | `PROFILE-PANEL-AUDIT.md` |
| P2 | Kontrak konten kanonik | @product-manager | ✅ | P1 | `PROFILE-CONTENT-CONTRACT.md` |
| P3 | Blueprint panel v2 | @designer | ✅ | P1 | `PROFILE-PANEL-DESIGN.md` |
| P4 | Riset referensi | @researcher | ✅ | P1 | `PROFILE-PANEL-RESEARCH.md` |
| P5 | Landmark 3D 48 negara | @three-d-developer | ✅ | P1 | `landing/world-landmarks.mjs` + evidence `landmarks-2026-12-25` |
| **P6** | **Panel v2: markup + CSS + wiring** | **@fixer** | **✅ Done** | P3 | checklist `PROFILE-PANEL-DESIGN.md:701-713`; evidence `profile-panel-2026-12-25/verify-report.json` PASS |
| **P7** | **Konten 48 negara setara (P0)** | **@product-manager** (+lane konten) | **⏳ Queued** | P6 ✅ | `audit-profile-parity.mjs` exit 0, `parityScore === 1` |
| **P8** | **Verifikasi akhir** | **@qa-verifier** | **⛔ Blocked** | P7 | test + build + `verify.ps1` + browser 375/768/1024/1440 |

---

## 2. P6 — Panel profil v2 (markup + CSS + wiring)

### 2.1 File yang disentuh (scope tulis eksklusif @fixer)

| File | Perubahan nyata (working tree) | Bukti |
|---|---|---|
| `landing/dashboard-app.mjs` | Tambah helper `pf*`, `pfUi`, `getCountryBasics`, `paintInspector`, `installInspectorEvents`; `renderAtlasInspector` dirombak | `pfUi :898-906`, `PF_TOPICS :907-912`, `PF_ICON :915-932`, `getCountryBasics :950-964`, `pfTabPanel :1032`, `pfGallery :1068`, `pfSteps :1136`, `setInspectorSheet :1179`, `paintInspector :1360-1556`, `renderAtlasInspector :1572-1651`, `installInspectorEvents :1653` |
| `landing/dashboard.css` | Blok `/* PROFILE PANEL v2 */` ditambah di akhir file (tidak menghapus aturan lama) | `:3957` (token), `:3986-4006` (lebar panel 480/520/440), `:4008` (`.inspector-card.pf-card`), `:4834-4980+` (bottom sheet ≤900), aturan lama tetap di `:1010-1013`, `:2569-2577` |
| `landing/dashboard-basics.mjs` | `open(countryId, {focus, topic})` + fokus/scroll ke `#basics-<topic>` | diff uncommitted; `display(data, focus, topic)` |
| `landing/preview.mjs` | Route `/landing/world-landmarks.mjs` (P5) | `:40` |
| `landing/world-ecosystem.mjs` | Pakai `createCountryLandmarks` (P5) | `:8`, `:80-102` |
| `landing/world-landmarks.mjs` | File baru P5 | `:52`, `:807` |

> **Di luar scope P6 (jangan disentuh @fixer)**: `landing/test/**`, `scripts/**`, `assets/profiles/**`, `docs/**` (lihat `docs/WORKFLOW.md` §1).

### 2.2 Langkah teknis (sesuai `PROFILE-PANEL-DESIGN.md` §10.6)

1. `pfUi = {tab:'tempat', quiz:{}, sheet:'half', token:0, countryId:null, returnFocus:null, phrase:null}` + `basicsCache`/`pendingBasics` (`dashboard-app.mjs:895-906`).
2. `getCountryBasics(id)` pola sama `getCountryCard` (`:950-964`), guard `data?.id === countryId`.
3. Di `renderAtlasInspector`: naikkan `pfUi.token`; jangan reset `pfUi.tab` bila negara sama; `Promise.all([getCountryCard, getCountryBasics])`; cek token + `state.selectedMapId` setelah await (`:1572-1651`).
4. Render markup 10 blok: rail/progressline → hero+caption → lead → strip 4 fakta → kartu frasa → tab Tempat/Budaya/Etika → galeri terlihat → kuis 1 pertanyaan → jalur belajar 4 tahap/4 topik → tetangga → footer sticky (`paintInspector :1360-1556`).
5. Event delegation satu listener di `#atlas-inspector` (klik + keydown roving tabindex): `#insp-close-btn`, `#pf-sheet-close`, `#pf-empty-back`, `#pf-empty-search`, `#pf-sheet-toggle`, `.pf-tab`, `.pf-opt`, `#pf-quiz-retry`, `#pf-quiz-more`, `#pf-retry`/`[data-pf-retry]`, `#insp-read-basics`, `#insp-open-desk`, `#insp-play-country`, `#insp-speak-btn`, `#insp-copy-phrase`, `#insp-save-phrase`, `[data-pf-stage]`, `[data-pf-topic]`, `[data-pf-gallery-prev|next]`, `[data-jump-neighbor]` (`:1653-1755`).
6. 4 state dari `paintInspector` (`:1363-1372`): `loading` (skeleton), `error` (`bothFailed` → kartu error + retry + link profil), `partial` (`cardsFailed || basicsFailed || complete===false || photos<4 || subjects<4` → notice), `ready`. State dock tetap `.mission-mini-dock` saat `!state.selectedMapId` (`:1578-1617`).
7. Bottom sheet ≤900: `data-sheet="peek|half|full"` pada `#atlas-inspector`; `setInspectorSheet()` (`:1179`) + tombol toggle; CSS `:4897-4904` + `.pf-sheet-head :4908`.
8. `data-pf-topic` → `setView('basics', {mapId, topic})` (`:1740`); `dashboard-basics.mjs` scroll/focus ke topik.

### 2.3 Data yang dipakai (semua nyata)

| Blok | Sumber |
|---|---|
| Frasa | `basics.subjects.frasa.phrase` → `FEATURED_LAB` → `ASIA_FACTS` (`dashboard-app.mjs:1387-1394`) |
| Mata uang + sumber fakta | `basics.subjects.geografi.facts` (`:1381-1385`) |
| Tab Tempat/Budaya | `basics.subjects[id]` title/body/source/photo/location (`pfTabPanel :1052-1063`) |
| Etika | `FEATURED_LAB.etiquette` → `ASIA_FACTS.etiquette` (`:1380`) |
| Galeri | `cardData.photos` (`:1367`) |
| Tahap | `entry` (3 negara) → `expeditionCountriesById`; 45 lain → 4 topik Dasar (`PF_TOPICS :907-912`) |

### 2.4 Status verifikasi P6 (jujur)

| Cek | Hasil | Bukti |
|---|---|---|
| `node --check landing/dashboard-app.mjs` | PASS (exit 0) | dijalankan 2026-12-25 |
| `node --test` suite | 22/22 pass | dijalankan 2026-12-25 |
| Harness panel `landing/evidence/profile-panel-2026-12-25/verify.mjs` | **FAILED** | `verify-report.json`: 1440 & 1024 lulus blok; gagal di `checkQuiz` → `#pf-quiz-retry` "element is outside of the viewport" (locator.click timeout 20 dtk) |
| Screenshot | ada 4 (`1440-jpn.png`, `1440-tha.png`, `1024-jpn.png`, `1024-tha.png`) | `landing/evidence/profile-panel-2026-12-25/` |
| 375/768, error/partial/loading | screenshot ada (`375-jpn.png`, `768-jpn.png`, `state-error.png`, `state-loading.png`, `state-partial.png`) tapi belum tercatat lulus/selesai di `verify-report.json` | folder sama |

**Sisa pekerjaan P6 (dari kegagalan nyata + checklist):**
1. Perbaiki quiz retry di 1024×768: tombol `#pf-quiz-retry` di luar viewport saat panel scroll (`dashboard.css` area `.pf-quiz` / `.pf-scroll`).
2. Selesaikan harness 375 & 768 (sheet peek/half/full, close, safe-area) dan 4 state error/partial/loading; tulis ulang `verify-report.json` sampai `status: PASS`.
3. Jalankan ulang checklist acceptance `PROFILE-PANEL-DESIGN.md:701-713` (ukuran 480±1 @1440, 440 @1024, `scrollWidth === innerWidth` @375, tanpa `inspector-dossier` di markup baru, `transition: all` = 0 di blok baru, kontras).
4. Pastikan event Escape mengembalikan fokus (`pfUi.returnFocus` dipakai di `selectMapCountry :684-693`).
5. Hapus aturan lama yang mati bila sudah tidak dipakai (koordinasi dengan @designer; lihat `KNOWN-ISSUES.md`).

### 2.5 Acceptance P6

- [ ] Semua item checklist `PROFILE-PANEL-DESIGN.md:701-713` dicentang dengan bukti.
- [ ] 4 state terbukti di browser (loading/empty/error/partial) 375 + 1440.
- [ ] 0 console error, 0 failed request, 0 overflow horizontal 375/768/1024/1440.
- [ ] `node --check` + `node --test` hijau.
- [ ] `landing/evidence/profile-panel-2026-12-25/verify-report.json` → `status: PASS`.
- [ ] `TODO.md` P6 → `✅ Done` + bukti.
- [ ] Tanpa commit/push (STOP-GATE).

### 2.6 Risiko P6

| Risiko | Mitigasi |
|---|---|
| 4 pemanggil `renderAtlasInspector` (selectMapCountry, onGuidanceChange, save frasa, route restore) bisa reset `pfUi.tab`/fokus | guard `pfUi.countryId !== countryId` (`:1621-1626`); event delegation satu listener |
| Aturan CSS lama (`:1010`, `:2569`) masih ada dan bisa menang bila blok v2 diubah urutannya | jangan pindahkan blok v2; atau hapus aturan lama setelah konfirmasi @designer |
| `#insp-read-basics` sebagai CTA primary masih di footer; urutan listener lama vs baru | listener baru satu delegasi (`:1653`); cek tidak ada listener ganda |
| Panel 480px mengurangi area peta di 901–1180 | breakpoint `--pf-w-mid: 440px` (`:3998-4006`) |
| Baris di `dashboard-app.mjs` bergeser saat edit | dokumen memakai nama fungsi + baris; verifikasi ulang sebelum kutip |

---

## 3. P7 — Konten 48 negara setara (gelombang P0)

Prasyarat: P6 `✅` (kontrak data panel stabil). Acuan: `PROFILE-CONTENT-CONTRACT.md` §3 (blok B1–B12), §4 (skema), §6 (verifikasi), §8 (prioritas).

### 3.1 Skema v2 — dua file per negara

| File | Isi | Alasan (kontrak) |
|---|---|---|
| `assets/profiles/<ID>.json` (`schemaVersion: 2`, aditif) | B1–B4, B7 foto, B8 tetangga, B12 sumber. Field lama `id, summary, location, facts, sections, photos` tetap bentuknya | input SSR `profile.mjs` + `country-basics.mjs`; tes lama tetap membaca (`PROFILE-CONTENT-CONTRACT.md:291`) |
| `assets/dossiers/<ID>.json` (baru) | B5 frasa, B6 etika, B9 latihan (`listen/build/dialogue/route/stamp`), B10 glosarium, B11 `review.items`, B12 sumber dossier | muatan ~25–60 KB/negara tidak membebani SSR; `revision` basics tidak berubah (`:292`) |

Dist baru: `/landing/profile/dossier/<ID>.json` 48 file (`:296`).

### 3.2 Task teknis fondasi (Lane A)

| # | Task | File | Acceptance | Bukti target |
|---|---|---|---|---|
| 7.1 | Validator tunggal `evaluateP0(country, profile, dossier)` | **baru** `landing/profile/parity.mjs` | dipakai `profile.mjs`, `country-basics.mjs`, `dashboard-basics.mjs`, audit | `PROFILE-CONTENT-CONTRACT.md:397` |
| 7.2 | Skrip audit paritas PR-01..PR-20 | **baru** `scripts/audit-profile-parity.mjs` | tulis `assets/reports/profile-parity.json`; exit 1 bila ada negara tidak LENGKAP P0 | `:453`, `:469-492` — **belum ada** |
| 7.3 | Tes kunci ambang P0 | **baru** `landing/test/profile-parity.test.mjs` | ikut otomatis `landing/test/*.test.mjs` (`verify.ps1:31`) | `:454` — **belum ada** |
| 7.4 | Route `/dossier` | `landing/preview.mjs:10` (regex jadi `(data|basics|dossier)`), `:229-252`; `scripts/build-static.mjs:85-86,151-170,187` | GET `/landing/profile/dossier/<ID>.json` 200 ×48 | `:420-421` |
| 7.5 | Emit dossier ke dist + cek `verify.ps1` | `scripts/build-static.mjs`, `scripts/verify.ps1:71-83` | jumlah dossier = 48; panggil audit paritas | `:422` |
| 7.6 | `expedition-data.mjs` jadi loader dossier 48 id | `landing/expedition-data.mjs:1-376` | pertahankan bentuk `{journal, training, dialogue, mission}` atau map dari `exercises` | `:415` |
| 7.7 | Hapus hardcode `FEATURED_LAB`/`DRILL_ITEMS`/`expeditionIds` | `dashboard-app.mjs:34-119,128,314-316,458,1936,2143,2967-2968`; `profile.mjs:309,425-427` | AC-04: grep literal = 0 | `:414`, `:484`, `:503` |
| 7.8 | Alumni `ASIA_FACTS` frasa → turunkan dari profil atau tes kesetaraan | `landing/asia-facts.mjs:2,533-552` | 0 drift script/meaning/reading | `:419` |

### 3.3 Gelombang konten (Lane B–E, per kawasan)

Urutan disarankan kontrak (`:550-554`): fondasi → **Asia Tenggara (11)** → **Asia Tengah (5)** → **Asia Timur (5)** → **Asia Selatan (9)** → **Asia Barat (18)** → penutup.

Aturan lane: satu negara = satu penulis; hanya menulis `assets/profiles/<ID>.json` + `assets/dossiers/<ID>.json` negaranya (`:559`). Lane F foto: hanya `landing/profile/photos/<ID>/*` + blok `photos` (`:560`).

Target volume P0 per negara (`:534-548`):

| Item | Dari | Ke | Total 48 |
|---|---|---|---|
| `facts` | 3 | ≥ 5 bersumber + `sourceQuote` | 240 |
| 3 bab | ~95 kata | ≥ 120 kata, ≥ 3 paragraf | 17.280 kata |
| `phrases` | 1 | ≥ 6 (script, reading, meaning, useWhen, lang, readingLang, register, category) | 288 |
| `etiquette` | 1 kalimat | ≥ 5 item bersumber (do + dont) | 240 |
| `photos` | 4, 87 tanpa `chapter` | 4 ber-`role`/`chapter`, tiap bab ≥ 1; foto baru KWT budaya, SGP tempat, frasa 37 negara | ≥ 40 foto baru |
| Latihan | 3 negara | 48: listen 6, build 3, dialogue 2×3, route 4, stamp | 270/135/90/180 |
| `glossary` | 0 | ≥ 10 | 480 |
| `review.items` | 0 | ≥ 20 | 960 |
| `sources` | URL tersebar | ≥ 6 entri, ≥ 3 host, ≥ 1 institutional, `sourceQuote` wajib | — |

Gate per gelombang: `node scripts/audit-profile-parity.mjs` exit 0 untuk seluruh negara gelombang → baru lanjut gelombang berikut. Gate akhir P0: `parityScore === 1` (min per blok), 48/48 `LENGKAP` (`:459-463`).

Aturan sumber (`:430-445`, ringkas): tanpa `sourceId` valid → gagal; `sourceQuote` wajib (≤ 200 char); Wikipedia hanya untuk menemukan sumber; `reading: null` ditolak P0 (menutup 13 negara); angka wajib `year` + T1; foto wajib rantai `author+sourceUrl+license+licenseUrl` + `modification`; bahasa Indonesia, `lang` BCP-47.

### 3.4 Migrasi & backward compatibility

Perubahan tes **disengaja dan dicatat** (`PROFILE-CONTENT-CONTRACT.md:423-426`):

| Tes | Baris nyata (verifikasi 2026-12-25) | Dari | Ke |
|---|---|---|---|
| `landing/test/country-basics.test.mjs` | `:36` `assert.equal(geography.facts.length, 3)` | `=== 3` | `>= 5` (dan `deepEqual` tetap; `:37`) |
| `landing/test/profile.test.mjs` | `:247-251` (`distinctFacts.size >= 3`, `sections.length === 3`, `hasPhrase`, `photos.length === 4`, `<= 4`) | `=== 4` | `>= 4` dengan peran `lead/chapter`; `facts >= 5`; tetap 48/48 LENGKAP (`:423`) |
| `landing/test/profile.test.mjs` | `:258` (`previewCard.photos.length === result.photos.length`), `:264`, `:269` | equality | sesuaikan bila jumlah foto per tier naik (P1 8 / P2 12) |
| `landing/test/country-basics.test.mjs` | `:33` (`subjects` id list), `:46` (4 goal unik) | 4 subjek | tetap 4 untuk P0; ubah hanya bila bab P1/P2 ditambah ke Dasar |

Catatan: `assert.equal(previewCard.photos[0] ?? null, previewCard.photo, ...)` (`profile.test.mjs:259`) tetap valid selama `photo` = foto pertama galeri. `country-basics.test.mjs:39` `deepEqual(phrase.phrase, editorial.sections.frasa.phrase)` menuntut frasa bab = frasa pertama dossier (`PR-07`).

### 3.5 Rollback P7

- `assets/profiles` + `assets/dossiers` per negara = file terpisah → rollback per negara: `git checkout -- assets/profiles/<ID>.json` + hapus `assets/dossiers/<ID>.json`.
- Skema v2 aditif: field lama tidak diubah bentuk, jadi kode lama tetap bisa membaca file baru.
- `schemaVersion` tetap dibaca longgar (`profile.mjs:117-125` tidak memeriksa `schemaVersion`).
- Jangan hapus `sourceUrl`/`sourceName` lama di bab (dipakai `country-basics.test.mjs:44` dan `profile.mjs:136-139`).

---

## 4. P8 — Verifikasi akhir

Prasyarat: P6 + P7 `✅`.

| Langkah | Perintah | Lulus bila |
|---|---|---|
| Sintaks | `node --check <file>.mjs` (semua) | exit 0 |
| Unit/integration | `$f = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName; node --test $f` | 0 fail (termasuk `profile-parity.test.mjs`) |
| Audit paritas | `node scripts/audit-profile-parity.mjs` | exit 0, `parityScore === 1`, 48/48 LENGKAP |
| Build | `node scripts/build-static.mjs` | `BUILD OK` 48 profil + 48 kartu + 48 basics + 48 dossier |
| Gate | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1` | exit 0 |
| Browser | harness panel + `atlas-browser` 375/768/1440 + `dashboard-browser` | 0 console error, 0 failed request, `scrollWidth === innerWidth` |
| Bukti | tulis ke `landing/evidence/<topik>-2026-12-25/` | JSON + screenshot ada |
| Board | `TODO.md` P8 `✅ Done` + bukti | — |

Detail perintah & gotcha: `docs/QA-VERIFICATION.md`.

### 4.1 Blokir yang sudah terlihat sebelum P8

| Blocker | Bukti | Perbaikan |
|---|---|---|
| `world-landmarks.mjs` tidak ada di `landingFiles` build | `scripts/build-static.mjs:11-38` vs `landing/world-ecosystem.mjs:8` | tambahkan `'world-landmarks.mjs'` ke `landingFiles` sebelum build/verify |
| Harness panel FAILED di quiz retry | `landing/evidence/profile-panel-2026-12-25/verify-report.json` | §2.4 no. 1 |
| `scripts/audit-profile-parity.mjs` belum ada | `Test-Path` False | task 7.2 |

---

## 5. Rencana rollback umum & risiko

| Area | Rollback | Risiko |
|---|---|---|
| P6 (`dashboard-app.mjs`, `dashboard.css`, `dashboard-basics.mjs`) | `git checkout -- <file>` (perubahan belum commit) | kehilangan perbaikan panel v2; aturan CSS lama masih ada jadi fallback v1 tetap jalan |
| P7 file konten | per negara (lihat §3.5) | tes lama gagal bila kontrak tes belum diubah bersamaan |
| Build/preview route baru | hapus entri map (`preview.mjs`, `build-static.mjs`) | 404 sampai restart server (route map fixed saat boot) |
| `verify.ps1` | jangan hapus BOM (em-dash mojibake di PS 5.1) | lihat `ENGINEERING-LESSONS.md` |

Risiko lintas-task: dokumen ini mengutip baris working tree yang belum commit; setelah P6 di-commit dan P7 mulai, periksa ulang baris dengan `Select-String` sebelum mengutip di laporan.
