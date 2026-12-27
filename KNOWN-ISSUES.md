# KNOWN-ISSUES — Sapa Asia

Daftar isu/bug terbuka + prioritas + lokasi nyata. Sumber utama: `PROFILE-PANEL-AUDIT.md` §5 + probe 2026-12-25. Status per 2026-12-25 (working tree P6 belum di-commit; baris `dashboard-app.mjs`/`dashboard.css` bisa bergeser).

Status: `OPEN` · `in-progress` (sudah ada kode, belum terverifikasi) · `CLOSED`.

---

## 1. Ringkasan prioritas

| Prioritas | Jumlah | Isu |
|---|---|---|
| **P0** | 4 | P0-1 (sebagian), P0-2, P0-3 (in-progress), P0-4 (in-progress) |
| **P1** | 10 | P1-1..P1-10 |
| **P2** | 6 | P2-1..P2-6 |
| **Baru (verifikasi 2026-12-25)** | 13 | K-01..K-13 |

---

## 2. P0 — menghambat / rusak nyata (dari `PROFILE-PANEL-AUDIT.md:220-227`)

| ID | Isu | Lokasi | Status | Bukti / catatan |
|---|---|---|---|---|
| P0-1 | Landmark 3D hanya 6/48, tanpa highlight saat zoom | `world-landmarks.mjs`, `world-ecosystem.mjs`, `world-scene.mjs:888` | **CLOSED 2026-12-25** | 48 landmark + amber Focus Ring & Pulse Ring (`placedById`, `setActive(countryId, elapsed, zoom)`) terverifikasi visual di Playwright Chromium (THA, VNM, 375/768/1024/1440). Catatan opsional: picking langsung di mesh landmark masih lewat poligon negara. |
| P0-2 | Blok frasa + audio hilang dari panel (data 48/48 ada) | `dashboard-app.mjs` (`pfRenderPhraseCard`, `#insp-speak-btn`) | **CLOSED 2026-12-25** | 48/48 negara menampilkan 6–9 frasa dossier ber-switcher (`1/8` → `2/8`), audio TTS, salin, & simpan; teruji di Playwright. |
| P0-3 | Fitur "Simpan Frasa" mati total + copy menyesatkan | `dashboard-app.mjs` (`pfToggleSave`, `getSavedPhraseIds`, Paspor starter) | **CLOSED 2026-12-25** | `FEATURED_LAB` dihapus; simpan/hapus tersambung penuh di Panel v2 & Paspor 48 Negara; teruji di Playwright. |
| P0-4 | Panel negara-terpilih tidak full-width di ≤900px (spesifisitas CSS) | `dashboard.css` | **CLOSED 2026-12-25** | Bottom sheet full-width di 375px + HUD collapse ke `44px`; terverifikasi visual (`14-atlas-THA-375.png`, `11-atlas-VNM-768.png`). |

---

## 3. P1 — kualitas UX / anti-slop (`PROFILE-PANEL-AUDIT.md:229-242`)

| ID | Isu | Lokasi | Status | Catatan |
|---|---|---|---|---|
| P1-1 | CTA bertumpuk 4 lapis | `dashboard-app.mjs`, `dashboard.css` | **CLOSED 2026-12-25** | Footer sticky 1 baris (4 aksi) & dead `.inspector-actions-row` dihapus |
| P1-2 | 4 foto terlipat `<details>` | `dashboard-app.mjs`, `dashboard.css` | **CLOSED 2026-12-25** | `pfGallery` + dead `.inspector-dossier` CSS dihapus |
| P1-3 | `mini-mission-dots` statis, hanya 3 negara | `dashboard-app.mjs` (`pfSteps`, `openCountryDesk`) | **CLOSED 2026-12-25** | 4 tahap misi Meja Ekspedisi 3D terbuka untuk seluruh 48 negara dari dossier |
| P1-4 | Tidak ada state error/partial di inspector | `dashboard-app.mjs` (`paintInspector`) | **CLOSED 2026-12-25** | 4 state (`loading/error/partial/ready`) terverifikasi di Playwright |
| P1-5 | Tag "Audio" dipakai untuk `completeIds` = 48/48 | `dashboard-app.mjs` | **CLOSED 2026-12-25** | Diganti menjadi tag `"Lengkap"` |
| P1-6 | Void vertikal panel + void Home/Basics/Practice/Passport | `dashboard.css`, `dashboard-journal-view.mjs`, `dashboard-basics.mjs`, `dashboard-app.mjs` | **CLOSED 2026-12-25** | Home hero fill 657/659px, side 656px, Practice/Passport 2-kolom penuh, Basics hero-meta 3 fakta, Panel v2 padat |
| P1-7 | Dead branch/CSS/var | `dashboard-app.mjs`, `dashboard.css` | **CLOSED 2026-12-25** | Pins stub + 21 blok CSS mati (~544 baris) dibersihkan |
| P1-8 | Foto chapter tidak rata | `assets/profiles/*.json` | **CLOSED 2026-12-25** | `PR-09` 48/48 lulus (192 foto terverifikasi HTTP, seluruh 48 negara punya lead + tempat + budaya + frasa >= 960px) |
| P1-9 | 6/48 featured vs 3/48 expedition vs 48 katalog conflated | `dashboard-app.mjs`, `expedition-data.mjs`, `profile.mjs` | **CLOSED 2026-12-25** | `FEATURED_LAB`, `DRILL_ITEMS`, dan `expeditionIds` dihapus (AC-04); semua 48 negara setara di Meja 3D, Latihan Kilat, dan Paspor |
| P1-10 | `insp-read-basics` CTA primary salah hierarki | `dashboard-app.mjs` | **CLOSED 2026-12-25** | Konsisten dengan `PROFILE-PANEL-DESIGN.md:574-580` (Baca Dasar primary + ikon Meja Ekspedisi, Tantangan, Profil lengkap) |

---

## 4. P2 — kebersihan / arsitektur (`PROFILE-PANEL-AUDIT.md:244-253`)

| ID | Isu | Lokasi | Status | Catatan |
|---|---|---|---|---|
| P2-1 | `bounds` param tak dipakai | `world-ecosystem.mjs:32` | **OPEN** | masih di-destructure, tidak dipakai |
| P2-2 | Pins stub functions kosong | `dashboard-app.mjs` | **CLOSED 2026-12-25** | Dihapus bersih (`ZERO_STALE_REFS`) |
| P2-3 | `Cache-Control: no-store` untuk semua; `getCompleteIds` baca 48 file tiap `/profil` | `preview.mjs:164`; `profile.mjs:157-162`, `:424` | **OPEN** | lambat di dev |
| P2-4 | `renderCountryCard` memangkas data penting | `profile.mjs:169-180` | **in-progress** | v2 menambah `getCountryBasics` (`dashboard-app.mjs:950-964`) dan memanggil paralel (`:1647`); endpoint `/data` tetap ramping |
| P2-5 | Komentar CSS "42 Non-Photo Countries" usang | `dashboard.css` | **CLOSED 2026-12-25** | Blok `.inspector-plate` usang dihapus |
| P2-6 | `summary` fallback generik | `dashboard-app.mjs:1379` (`${name} berada di kawasan ${region}.`) | **OPEN** | masih ada di v2 |

---

## 5. Isu lain yang terbukti (probe 2026-12-25)

| ID | Isu | Lokasi / angka | Status | Bukti |
|---|---|---|---|---|
| K-01 | Foto chapter ketimpangan | `assets/profiles/*.json` | **CLOSED 2026-12-25** | 48/48 profil memiliki 1 lead + 3 chapter (`tempat`, `budaya`, `frasa`), `PR-09` 48/48 PASS |
| K-02 | Drift `ASIA_FACTS` vs frasa profil | `landing/asia-facts.mjs` vs `assets/dossiers/<ID>.json` | OPEN (dimitigasi) | Panel v2, Meja Ekspedisi, Latihan Kilat & Paspor kini memprioritaskan `dossier.phrases[0]` di atas `ASIA_FACTS` |
| K-03 | 13 profil tanpa `reading` (transliterasi) | `assets/profiles` + `assets/dossiers` | **CLOSED 2026-12-25** | `PR-06` & `PR-07` 48/48 PASS |
| K-04 | 20 profil tanpa `readingLang` | `assets/profiles` + `assets/dossiers` | **CLOSED 2026-12-25** | 48/48 profil v2 terisi `readingLang` kanonik |
| K-05 | `landing/qa/atlas-browser.mjs:271` memakai `sing.tap()` untuk mobile | harness QA | OPEN (artefak harness) | `TODO.md:108-112`: touch-only 375 gagal setelah geser; bukan bug produk |
| K-06 | Ketimpangan cakupan 3/6/48 | `expedition-data.mjs`, `dashboard-app.mjs`, `profile.mjs` | **CLOSED 2026-12-25** | 48/48 negara terbuka di Meja Ekspedisi 3D, Latihan Kilat 48 Bahasa, dan Paspor 48 Negara |
| K-07 | Ruang mendalam Jepang hanya 1 negara | `/profil/jepang/{jelajah,budaya,bahasa}` | OPEN (by design sampai P2 kontrak) | `PROFILE-CONTENT-CONTRACT.md:574` |
| K-08 | `world-landmarks.mjs` tidak terdaftar di `landingFiles` build statis | `scripts/build-static.mjs:11-39` | **CLOSED 2026-12-25** | `verify.ps1` exit 0 |
| K-09 | Harness panel v2 FAILED | `landing/evidence/profile-panel-2026-12-25/verify-report.json` | **CLOSED 2026-12-25** | Lulus & diperluas dengan QA v3 14/14 checks PASS |
| K-10 | Skrip audit paritas belum ada | `scripts/audit-profile-parity.mjs`, `landing/profile/parity.mjs`, `assets/dossiers/` | **CLOSED 2026-12-25** | 48/48 dossier ada, `audit-profile-parity.mjs` exit 0 (`parityScore 1.0000`) |
| K-11 | Aturan CSS panel v1 masih ada di file (duplikat/Dead) | `dashboard.css` | **CLOSED 2026-12-25** | 21 blok selector mati (~544 baris) dibersihkan; `uislop_scan = 0` |
| K-12 | FPS landmark nyata (GPU) belum diukur | perangkat fisik GPU | OPEN (UNVERIFIED) | SwiftShader headless tidak mewakili FPS GPU nyata |
| K-13 | `phrase.note` hanya untuk 3 negara expedition | `dashboard-app.mjs` (`pfRenderPhraseCard`) | **CLOSED 2026-12-25** | 48/48 negara menampilkan `useWhen` + `category` + `register` dari `assets/dossiers/<ID>.json` |

---

## 6. Risiko yang belum jadi isu (pantau)

- Baris `dashboard-app.mjs`/`dashboard.css` bergeser pasca modularisasi P10–P12 (`dashboard-app.mjs` kini koordinator + modul fokus `dashboard-*.mjs` termasuk Ruang Bahasa, Meja Ekspedisi Arsip, Quest 48 Negara, Tur Nara, Atlas 2D, Celestial/Holiday; total 77 modul `.mjs` valid).
- `verify.ps1` SUDAH dijalankan ulang 2026-12-26 pasca P12 → exit 0 (`77` modul valid, `10` suite / `43` tes lulus, `48` negara lengkap di `dist/`, `0` kebocoran rahasia); `audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`79/100`** (`landing/` **`77/100`**, `passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`, sisa peringatan struktural `file-too-large`/fungsi panjang di modul besar baru teman seperti `dashboard-quest.mjs` & `holiday-santa-3d.mjs`); `uislop_scan` strict `0` (`dashboard.css` & `dashboard.html`), `19` (`landing/`, 1 URL resmi NASA `blue-marble-next-generation`); Playwright **32/32 PASS** lintas 1440 Light/Dark, 768 Dark, & 375 Mobile 2D (16 screenshot diverifikasi visual).
- Perangkat fisik (Safari iOS, TTS aktual, audio, FPS GPU nyata) tetap `UNVERIFIED` (lihat `TODO.md:104`, `:70`).
- **Sinkronisasi Git (`origin/main@771c44f` vs lokal `HEAD@e4c7c28`)**: perubahan P1–P12 berada di working tree lokal dan **belum di-commit/push** menunggu persetujuan eksplisit STOP-GATE dari user (rekomendasi saat push: commit bersih di atas `origin/main@771c44f` tanpa force-push).

## 7. Isu terbuka Overhaul Pulau Festival 3D (2026-12-28)

| ID | Isu | Lokasi | Status | Catatan |
|---|---|---|---|---|
| MG-01 | Review dengar 3 trek musik oleh manusia | `landing/media/minigame/music/*.mp3` | OPEN (UNVERIFIED) | Otomatis: label/rotasi/HTTP 200/hash/ukuran lolos; kualitas dengar belum dicek manusia |
| MG-02 | Pointer lock & Esc native di Chromium headed / browser nyata | `landing/dashboard-minigame.mjs` | OPEN (UNVERIFIED) | Headless lock berhasil; Esc native disimulasikan lewat `exitPointerLock()` |
| MG-03 | Jalan nyata ke stool (`stall-stool.glb`) & aksesori state jalan/terbang | `landing/minigames/mg-world-extras.mjs` | OPEN (UNVERIFIED) | Real-seat baru diuji di bangku alun-alun; stool lewat unit test + pose modal; state terbang aksesori tidak difoto |
| MG-04 | Focus ring keyboard menyeluruh, zoom 200%, audit kontras terukur | `landing/dashboard-minigame.css` | OPEN (UNVERIFIED) | QA overhaul mengecek struktur HUD, panel objektif, touch target; audit a11y menyeluruh belum otomatis |
| MG-05 | Bentuk `curator-cape` hanya tampak cincin/kerah emas | `landing/minigames/mg-character-3d.mjs` | OPEN (review visual) | Perlu keputusan apakah bentuk ini sesuai |
| MG-06 | Label mode musik `In order/Shuffle/Repeat one` berbahasa Inggris | `landing/dashboard-minigame.mjs` | OPEN (pre-existing) | Tidak diubah di overhaul |
