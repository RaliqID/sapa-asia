# TODO — Sapa Asia · Landing interaktif

## Misi · Profil Dashboard — panel padat interaktif, 48 negara setara, 48 landmark 3D · update: 2026-12-25

**Goal**: Panel profil negara di Dashboard (Atlas 3D) tidak lagi berongga/polos, interaktif & profesional, konten lengkap setara untuk 48 negara, dan setiap negara punya landmark 3D khas di peta.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P1 | Audit panel profil + paritas 48 negara + audit 3D landmark | @oracle | ✅ Done | PROFILE-PANEL-AUDIT.md — 48/48 editorial lengkap; frasa/audio 0/48 dirender; savedPhrase dead; landmark 6/48; bug CSS ≤900px (dashboard.css:1011 vs :2569) |
| P2 | Kontrak konten kanonik 48 profil (field, minimum, sumber) | @product-manager | ✅ Done | PROFILE-CONTENT-CONTRACT.md (583 baris) — 12 blok B1–B12, Hukum Kesetaraan R1–R7, skema `assets/profiles` v2 + `assets/dossiers/<ID>.json`, audit paritas `scripts/audit-profile-parity.mjs` PR-01..PR-20, AC-01..AC-10 |
| P3 | Blueprint desain panel (padat, interaktif, anti-slop, 375/768/1440) | @designer | ✅ Done | PROFILE-PANEL-DESIGN.md (620 baris) — IA 10 blok, bottom sheet ≤900px, 4 state, kontrak DOM/CSS/data §10, checklist acceptance |
| P4 | Riset referensi online: pola panel profil, retensi 1 tahun, sumber data | @researcher | ✅ Done | PROFILE-PANEL-RESEARCH.md (475 baris) — 8 contoh UI, retensi soft-streak, sumber legal (Wikimedia/UNESCO/OSM; CIA Factbook sunset), 48 koordinat landmark via Wikipedia API |
| P5 | Landmark 3D 48 negara (registry + implementasi + activeCountry highlight) | @three-d-developer | ✅ Done | `landing/world-landmarks.mjs` (48 id unik, `placedById`, Focus Ring & Pulse Ring amber, `setActive`), `world-ecosystem.mjs`, `world-scene.mjs:888` — terbukti visual di screenshot Playwright THA & VNM (`02-atlas-panel-etika-1440.png`, `11-atlas-VNM-1024.png`, `14-atlas-THA-375.png`) |
| P6 | Implementasi panel v2 dossier + perbaikan visual Home/Basics/Passport/Practice/Mobile HUD | @fixer + @designer | ✅ Done | Hardcoded `FEATURED_LAB`/`DRILL_ITEMS`/`expeditionIds` dihapus total (AC-04); dead pins stub & 544 baris CSS v1 dibersihkan; Panel v2 8-frasa + 4 tab (Tempat/Budaya/Etika Do-Don't/Glosarium) + Meja 3D 48 negara + Latihan Kilat 48 Bahasa 2-kolom + Paspor 48 Negara 2-kolom + Home rail 48 negara & Frasa Harian + Basics hero-meta/sticky TOC + Mobile 375px HUD collapse (`44px`). `uislop_scan = 0` (`dashboard.html` & `dashboard.css`) |
| P7 | Isi konten 48 negara setara sesuai kontrak P0 (`assets/profiles` v2 + `assets/dossiers`) | @product-manager + @fixer | ✅ Done — 48/48 LENGKAP (100%) | `node scripts/audit-profile-parity.mjs` → **exit 0 · LENGKAP 48 · PARSIAL 0 · KOSONG 0 · parityScore 1.0000**; 54 foto <960px di-upgrade; 0 URL Wikipedia/CIA Factbook di `sources[]`; World Bank live; 43/43 tes Node PASS |
| P7a | Fondasi teknis paritas: validator `parity.mjs` + `audit-profile-parity.mjs` + test + route/build dossier | @fixer | ✅ Done | `landing/profile/parity.mjs` (41 KB, PR-01..PR-19), `scripts/audit-profile-parity.mjs`, `landing/test/profile-parity.test.mjs` (21 tes), route `preview.mjs` dossier, `build-static.mjs` copy dossier; tes 43/43 pass; `verify.ps1` exit 0 |
| P7b | Pilot konten P0: Indonesia (IDN) profil v2 + dossier lengkap | @product-manager | ✅ Done | `assets/profiles/IDN.json` v2 + `assets/dossiers/IDN.json`; `audit-profile-parity --country IDN` → **LENGKAP, 0 pelanggaran** |
| P8 | Verifikasi akhir (parity 48/48, test, build, verify.ps1, browser 375/768/1024/1440, uislop) | @qa-verifier | ✅ Done | `audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); `scripts/verify.ps1` exit 0 (62 `.mjs`, 43/43 tes, `dist/` 48 profil/kartu/basics/dossier, 0 secret); `uislop_scan = 0` (`dashboard.html` & `dashboard.css`); Playwright Chromium 14/14 checks PASS across 375/768/1024/1440 (19 screenshot diverifikasi visual, 0 console error, 0 failed request, 0 overflow, 0 gambar rusak, 4 state teruji) |
| P9 | Dokumentasi induk untuk AI agent (PRD, roadmap, features, workflow, arsitektur, QA, memori) | @doc-writer + orchestrator | ✅ Done | `AGENTS.md` · `docs/README.md` · `docs/PRD.md` · `docs/FEATURES.md` · `docs/ROADMAP.md` · `docs/GLOSSARY.md` · `docs/ARCHITECTURE.md` · `docs/IMPLEMENTATION-PLAN.md` · `docs/WORKFLOW.md` · `docs/QA-VERIFICATION.md` · `KNOWN-ISSUES.md` · `DECISION_LOG.md` · `ENGINEERING-LESSONS.md` · `REJECTED-APPROACHES.md` — direkonsiliasi dengan status P6 ✅ + verify.ps1 PASS |

### Blokir & Risiko
- P6 selesai; catatan @fixer untuk P8: detent sheet ≤900 pakai perubahan height instan (bukan animasi transform), drag gesture belum ada; `loadCatalog` kini mempertahankan ID asing (route `?negara=ZZZ` → state empty); `will-change/isolation:auto` mobile di `.dash-view--atlas`/`.atlas-stage` belum diuji visual di perangkat non-reduced-motion.
- P5: budget performa 48 landmark — 21.272 tris / 28 draw group; FPS nyata (GPU) belum diukur.
- P7: konten wajib bersumber (URL + nama + lisensi); kontrak menaikkan facts ≥5 & aturan foto chapter → tes lama diubah sengaja (§4.4 contract).

### Ringkasan
Progress 43/43 done (P1–P17 selesai: integrasi penuh `origin/main@820b867` peta seni budaya 2D 48 negara & 10 pos Quest + kartografi malam Studio Malam 2D + perbaikan 3 bug gameplay nyata + `40/40` Playwright E2E PASS + siap push fast-forward ke `origin/main`).

## Misi P17 · Optimasi Menyeluruh, Integrasi `820b867` (10 Pos Seni 2D), Kartografi Malam 2D, & Rilis GitHub · update: 2026-12-27

**Goal**: Memperkuat pengalaman Mode Gelap (`atlas-2d.mjs` kartografi malam + `MutationObserver` live repaint + tombol Studio Malam), menyelaraskan pembaruan terbaru kolaborator `origin/main@820b867` (peta seni budaya 2D 48 negara & 10 pos ekspedisi) tanpa konflik maupun regresi, menutup bug gameplay & kualitas kode nyata (`aislop_scan` kembali lolos gerbang `>= 70`, `errorCount: 0`, `fixable: 0`, `uislop_scan` strict `0/100`), meluluskan uji E2E mendalam + regresi penuh (`40/40 PASS`), lalu push fast-forward bersih ke `origin/main`.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P17a | Recon & audit Dark Mode, seluruh CSS (`uislop_scan` strict), & kualitas kode (`aislop_scan`) | @oracle + @explorer | ✅ Done | 10/10 berkas CSS/HTML `uislop_scan` strict `0/100`; ditemukan 2 celah visual Dark Mode (kanvas `atlas-2d.mjs` silau terang di Studio Malam, tombol kembali terang di Ruang Bahasa & Meja 3D) dan 3 bug gameplay nyata (XP navbar terkunci di `0 / 585 XP` saat Quest/Meja 3D, HUD `#me-top-summary` Meja 3D tak menghitung `questXp`, penjaga Pos 10 Boss `[0..5]` di `820b867`) |
| P17b | Kartografi malam 2D (`atlas-2d.mjs`), harmoni Studio Malam Ruang Bahasa & Meja 3D, & perbaikan sinkronisasi XP Quest/Meja 3D | @designer + @fixer | ✅ Done | `landing/atlas-2d.mjs` (`REGION_FILL_DARK`, laut malam `#0d1e18`, `MutationObserver` tema live Dark `37` <-> Light `227`, `createAtlas2DNav` <80 baris); `dashboard-language.css` & `dashboard-expedition.css` (`#142a22`, `uislop_scan` strict `0/100`); `dashboard-shell-helpers.mjs:523` (`showLanguageXp = state.view === 'desk'`); `dashboard-expedition.mjs:603` + `dashboard-app.mjs:181` (`getQuestBonusXp` sinkron ke `#me-top-summary`) |
| P17c | Integrasi penuh `origin/main@820b867` (10 pos ekspedisi & 48 peta seni budaya 2D) + perbaikan bug 10-pos & pembersihan mutu kode (`aislop_scan >= 75/100`, `errorCount: 0`, `fixable: 0`) | @fixer | ✅ Done | Seluruh fitur `820b867` utuh (`quest-art-landmarks.mjs`, `quest-country-worlds.mjs`, `quest-scenery.mjs`, `dashboard-quest.mjs/css`, `dashboard-tour.mjs`); fix bug penjaga Boss 10-pos `[0..8]` (`dashboard-quest.mjs:957`), deduplikasi `twoStepEtiquette` & `renderDailyStageCard`, split fungsi panjang (`auth-page.mjs`, `expedition-table.mjs`, `holiday-santa-3d.mjs`, `world-atmosphere.mjs`, `quest-daily.mjs`), hapus 34 banner komentar & semua `no-unused-vars`/`no-empty`/`thin-wrapper`; MCP `aislop_scan` naik `68 -> 75/100` (`passed: true`, `errorCount: 0`, `fixable: 0`) |
| P17d | Verifikasi empiris penuh pasca-edit akhir (`verify.ps1`, `audit-profile-parity`, `aislop_scan`, `uislop_scan`, Playwright `11/11` Deep Gameplay + `29/29` Regresi, secret scan) & push fast-forward `origin/main` | @qa-verifier + @devops | ✅ Done | Fresh pasca-edit akhir: `scripts/verify.ps1` exit 0 (`85` modul `.mjs` valid, `43/43` tes PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` **`75/100`** (`passed: true`, `errorCount: 0`, `fixable: 0`); `uislop_scan` strict **`0/100`** (7/7 CSS/HTML utama); Playwright P17 Deep Gameplay **`11/11 PASS`** + Regresi Penuh **`29/29 PASS`** (`40/40`, `0` console/page/HTTP error, `0` overflow, semua screenshot visual termasuk peta seni 2D Nusantara 10 pos & cap stempel 3D `TERCAP THA` diverifikasi); push fast-forward ke `origin/main` |

## Misi P16 · Finalisasi Poster ASIA48, Integrasi `ea1b4ca`, Uji Menyeluruh No-Kekurangan, & Release GitHub · update: 2026-12-27

**Goal**: Mengganti poster statis lama `landing/media/expedition-poster.webp` dengan render langsung Meja 3D tema 48 Negara Asia (`1200×750` WebP), mengintegrasikan commit terbaru teman `origin/main@ea1b4ca` (Quest zoomed photo panorama, progressive cloud fog, 7-stop dossier, Daily Challenge) + hardening anti-slop, menjalankan audit & uji E2E menyeluruh lintas seluruh fitur/viewport/mode gelap/`dist/` tanpa celah tersisa, lalu menyinkronkan repositori dengan `origin/main` secara bersih (non-force) dan push ke GitHub.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P16a | Render ulang `landing/media/expedition-poster.webp` (`1200×750`) langsung dari Meja Ekspedisi 3D tema `ASIA48` + verifikasi visual di seluruh rute fallback/mobile 2D + favicon SVG kompas lintas semua halaman | @three-d-developer | ✅ Done | `landing/media/expedition-poster.webp` (`1200×750`, `48.384 byte`) dirender langsung dari 3D WebGL `ASIA48` & diverifikasi visual (Jurnal Asia, Peta Asia, Paspor Sapa Asia); favicon SVG kompas + OG meta ditambahkan di `world.html`, `dashboard.html`, `auth.html`, `profile.mjs` |
| P16b | Integrasi `origin/main@ea1b4ca` Quest overhaul + Audit & uji E2E komprehensif seluruh aplikasi (`/landing/`, `/masuk`, `/dashboard` Light & Dark semua tahap termasuk Atlas THA, Basics MYS scrollspy, Ruang Bahasa, Quest Lobby + 7-stop panorama trail, Meja 3D, `/profil/*`, 1440/768/375, `dist/`) & tutup setiap celah | @qa-verifier + @fixer | ✅ Done | 12 berkas `ea1b4ca` terintegrasi utuh (`quest-daily.mjs`, `quest-scenery.mjs`, `quest-tactile.mjs`, `dashboard-quest.mjs/css`, `atlas-2d.mjs`, `world-celestial-3d.mjs`, `dashboard-tour.mjs`, `dashboard-app.mjs`, `QUEST-CONCEPT-PLAN.md`, `preview.mjs`, `build-static.mjs`); hardening `dashboard-quest.css` (`z-index: 650`, guarded `min-inline-size`), placeholder pencarian Quest bebas potong, panah tipografi `→` tur Nara, empty catch & unused var bersih; Playwright `scratch/qa-p16/verify-all-e2e.mjs` fresh **29/29 PASS** (`0` console/page/HTTP error, `0` overflow) + 14 screenshot diverifikasi visual |
| P16c | Gerbang verifikasi akhir pasca-edit (`verify.ps1`, `audit-profile-parity.mjs`, `aislop_scan`, `uislop_scan` strict, `secret-scan`) | @security-reviewer + @qa-verifier | ✅ Done | Fresh pasca-edit akhir: `scripts/verify.ps1` exit 0 (`83` modul `.mjs` valid, `43/43` tes Node PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48 LENGKAP`, `1.0000`); MCP `aislop_scan` repo **`72/100`** (`passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); MCP `uislop_scan` strict **`0/100`** (`world.css`, `dashboard.css`, `dashboard.html`, `dashboard-quest.css`) & **`15/100`** (`landing/`, hanya URL NASA); secret-scan `0` kebocoran & `.env` ter-ignore |
| P16d | Git hygiene, sinkronisasi non-force dengan `origin/main` (`ea1b4ca`), commit bersih, & `git push origin main` + konfirmasi SHA remote | @devops + orchestrator | ✅ Done | HEAD sinkron ke `origin/main@ea1b4ca` tanpa `--force`, `0` berkas `.env`/`dist/` ter-stage, rilis fast-forward ke `origin/main` |

## Misi P15 · Polish Total Landing & 3D World (Anti-Flat, Bebas Titik Emas, Proporsi Landmark 3D) · update: 2026-12-26

**Goal**: Merombak overlay flat/slop Landing (`Di kaki Himalaya` & `Ke mana dulu?` + celah visual bagian lain) menjadi desain kartografi editorial premium yang hidup & interaktif, menghilangkan seluruh titik emas/cokelat pengganggu pada peta & langit, mengecilkan serta menyatukan proporsi 48 landmark 3D + burung/kapal agar menyatu realistis dengan pegunungan & pulau tanpa kesan "ditimpa", dan memverifikasi visual penuh di 1440/768/375px + Dashboard Atlas 3D.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P15a | Audit visual seluruh section `/landing/` (baseline Playwright) + daftar celah detail | @qa-verifier + @designer | ✅ Done | `scratch/qa-p15/baseline/01..04.png` diverifikasi visual: ditemukan 4 sumber titik emas/cokelat (`.country-pin::after`, `holiday-theme.mjs` `+` emas, `world-ecosystem.mjs` motes emas, rute udara tebal), 48 landmark 3D over-scale 1.04× & nongol di tebing Himalaya, burung persegi panjang putih, `#permukaan` & `#tujuan` polos/flat, `#perjalanan` masih bertema Jepang & hotspot tertutup CSS `margin-block-start: 92px`, `#mulai` berstempel katakana `アジア` |
| P15b | Overhaul 3D World: skala & grounding 48 landmark harmonis (anti-ditimpa di Himalaya/pulau kecil), burung sayap lancip elegan, hapus motes emas/kilau salju `+` emas/titik pin cokelat default, haluskan rute udara, perkuat kontrail pesawat, & sinkronisasi meja showcase Asia (`world-landmarks.mjs`, `world-ecosystem.mjs`, `world-plane-flight.mjs`, `holiday-theme.mjs`, `showcase-desk.mjs`, `world.css`) | @three-d-developer | ✅ Done | `world-landmarks.mjs` (skala `0.56×` + `0.78×` alpine / `0.84×` pulau mikro, grounding tertanam + `maxSkirt` alpine `0.085`, teras `NPL` & `BTN` landai bebas tiang gantung, `waterBlue` muted), `world-ecosystem.mjs` (motes emas dihapus, burung sayap segitiga lancip, rute tipis & memudar di Himalaya, kapal `0.92×`, balon `0.84×`), `world-plane-flight.mjs` (modular + kontrail `46` titik `0.74`), `holiday-theme.mjs` (nol `+` emas), `showcase-desk.mjs` (tema `ASIA48`), `world-scene.mjs` (beacon proporsional) |
| P15c | Redesign editorial interaktif `#permukaan` (`Di kaki Himalaya`) & `#tujuan` (`Ke mana dulu?` + quick-pick negara/kawasan) + poles celah visual section landing lainnya tanpa melanggar kontrak `world.test.mjs` & anti-slop (`world.html`, `world.css`, `world.mjs`) | @designer + @fixer | ✅ Done | `#permukaan` kartu Botanical Emerald & Brass (foto Everest `148px`, skala relief 3-warna, Nara peak, teks kontras `#e9f3ed`, CTA emas `#ebad57` + `Intip Nepal`), `#tujuan` kartu Archival Cartography (`19.5rem`, 5 chip kawasan + Nara map + `Cari 48 negara` + `Dashboard 3D`), `.country-pin::after` transparan saat idle (`opacity: 0`), hotspot `#perjalanan` bebas tumpuk, `#mulai` stempel kompas 48 negara + spesifikasi tiket |
| P15d | Verifikasi empiris menyeluruh pasca-edit akhir (`verify.ps1`, `audit-profile-parity`, `aislop_scan`, `uislop_scan` strict, Playwright multi-section 1440/768/375 + Dashboard Atlas 3D + inspeksi visual semua screenshot) | @qa-verifier | ✅ Done | Fresh pasca-edit akhir: `scripts/verify.ps1` exit 0 (`80` modul `.mjs` valid, `43/43` tes PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`78/100`** (`landing/ 77/100`, `passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); MCP `uislop_scan` strict **`0/100`** (`world.css`, `dashboard.css`, `dashboard.html`) & **`19/100`** (`landing/`, hanya URL NASA); Playwright `scratch/qa-p15/verify-p15.mjs` **12/12 PASS · 0 FAIL** lintas 1440/768/375 + Dashboard Atlas 3D (`NPL`/`THA`), `0` console/page/HTTP error, `0` overflow, 11 screenshot diverifikasi visual. |

## Misi P14 · Pesawat Ekspedisi 3D Free-Roaming Lintas Asia (Gaya Santa) · update: 2026-12-26

**Goal**: Membebaskan pesawat baling-baling merah 3D dari lintasan sempit pojok timur (`+5..+11`) menjadi penerbangan otonom bebas-jelajah yang mulus melintasi seluruh 12 titik ikonik di 5 kawasan Asia (Arabia, Anatolia, Jalur Sutra, Himalaya, India, Nusantara, Indochina, Tiongkok, Korea, Jepang) lengkap dengan banking roll halus, pita kontrail ganda ujung sayap 3D, asap knalpot dinamis, dan kedip lampu navigasi.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P14a | Sistem penerbangan bebas-jelajah 12 hub Asia + pita kontrail ujung sayap 3D (`landing/world-plane-flight.mjs`, integrasi `landing/world-atmosphere.mjs`, registrasi `preview.mjs` & `build-static.mjs`) | @three-d-developer | ✅ Done | `landing/world-plane-flight.mjs` (12 hub lintas 5 kawasan, Catmull-Rom bebas-jelajah, pita kontrail ganda ujung sayap, asap knalpot), terintegrasi di `landing/world-atmosphere.mjs`, terdaftar di `preview.mjs` & `build-static.mjs` |
| P14b | Verifikasi mekanis & visual multi-frame Playwright (`verify.ps1`, `aislop_scan`, `uislop_scan`, bukti lintasan bebas lintas kawasan Asia + screenshot) | @qa-verifier | ✅ Done | `verify.ps1` exit 0 (`80` modul `.mjs` valid, `43/43` tes PASS, `dist/` 48 negara, `0` rahasia); `aislop_scan` repo `78/100` (`errorCount: 0`); `scratch/qa-p14/verify-p14.mjs` PASS (`spanX [-10.14, 9.11]`, `spanZ [-3.93, 5.15]`, 4/4 kuadran `["E-N","E-S","W-N","W-S"]`, `0` console/HTTP error, 4 screenshot diverifikasi visual) |

## Misi P13 · Ekspedisi Hidup: Meja 3D Dinamis 48 Negara, Navbar 4-Tahap, & Maskot Nara Ekspresif · update: 2026-12-26

**Goal**: Mengubah Meja Ekspedisi 3D dari aset statis khusus Jepang menjadi meja 3D dinamis untuk seluruh 48 negara Asia (halaman buku, aksara sapaan, siluet peta GeoJSON asli, & sampul paspor terlukis dinamis di kanvas 3D), merombak Navbar menjadi jalur 4-Tahap Ekspedisi yang interaktif & mudah diikuti (`01 Jelajah -> 02 Bahasa -> 03 Quest -> 04 Meja 3D` + mobile dock), serta menghidupkan ekspresi maskot Nara secara konsisten (`wave`/`map`/`peak`/`stamp`, nol emoji).

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P13a | Modul maskot ekspresif & panduan tahap berikutnya (`landing/nara-companion.mjs`) + registrasi `preview.mjs` & `build-static.mjs` | @designer + @fixer | ✅ Done | `landing/nara-companion.mjs` (4 pose Nara `wave`/`map`/`peak`/`stamp`, kalkulator 4 tahap, rekomendasi langkah berikut); terdaftar di `preview.mjs` & `build-static.mjs` |
| P13b | Pelukis tekstur 3D dinamis 48 negara (`landing/desk-textures.mjs` + GeoJSON siluet + buku/peta/paspor) & hook `expedition-table.mjs` | @three-d-developer | ✅ Done | `landing/desk-textures.mjs` (4 `CanvasTexture` real-time: `left-page`, `right-page`, `map-sheet` GeoJSON 48 negara + 3 pin selaras, `passport-cover-print` + cap `TERCAP`); wired ke `expedition-table.mjs` |
| P13c | Redesign Navbar 4-Tahap Ekspedisi + Mobile Bottom Dock + Sidebar & Atlas HUD Nara ekspresif (`dashboard.html`, `dashboard.css`, `dashboard-navigation.mjs`, `dashboard-shell-helpers.mjs`, `dashboard-tour.mjs`) | @designer + @fixer | ✅ Done | Navbar Botanical Emerald & Brass 4-Tahap (`#topbar-stage-rail`: `01 Jelajah -> 02 Bahasa -> 03 Quest -> 04 Meja 3D`), `#mobile-stage-dock`, Sidebar 4-tahap + kartu Nara dinamis, Atlas HUD pose dinamis |
| P13d | Upgrade Meja Ekspedisi 3D interaktif 48 negara (country switcher, 4-tahap misi, cap paspor 48 negara, SFX stempel, Nara live reaction) + sinkronisasi 3D Ruang Bahasa | @three-d-developer + @fixer | ✅ Done | `dashboard-expedition.mjs` + `dashboard-expedition.css`: live 48-negara switcher + quick chips, 4-tahap misi negara, cap paspor 48 negara + SFX stempel, Nara companion bar; `dashboard-language.mjs` & `auth-page.mjs` disinkronkan dengan `initialTheme` non-Jepang |
| P13e | Verifikasi total (`verify.ps1`, `audit-profile-parity`, `aislop_scan`, `uislop_scan`, Playwright 1440/768/375 Light & Dark + inspeksi visual tekstur 3D multi-negara) | @qa-verifier | ✅ Done | Fresh pasca-edit terakhir: `verify.ps1` exit 0 (`79` modul `.mjs` valid, `43/43` tes PASS, `dist/` 48 negara lengkap, `0` rahasia); `audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`79/100`** (`passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); `uislop_scan` strict `0` (`dashboard.css`, `dashboard.html`, `dashboard-expedition.css`), `19` (`landing/`); Playwright **18/18 PASS · 0 FAIL** (1440 Light & Dark, 1024, 768 Tablet, 375 Mobile, `/masuk` Auth; `0` console/page/HTTP error, `0` overflow; 15 screenshot diverifikasi visual termasuk tekstur 3D THA/IDN/SAU/ASIA48, cap `TERCAP`, hotspot di atas tepi objek 3D, catatan tertulis di halaman kanan buku 3D). |

## Misi P12 · Integrasi Push Dashboard Teman (`origin/main@771c44f`) + Upgrade & Zero Issues · update: 2026-12-26

**Goal**: Mengambil seluruh fitur dashboard & 2D/3D dari `origin/main` (`771c44f` — Ruang Bahasa, Meja Ekspedisi 3D Arsip, Quest Trail 48 negara + pin emas 3D, Atlas 2D mobile, Tur Nara Driver.js, Langit Pagi/Malam + Siklus Matahari/Bulan + Tema Liburan, Mode Gelap, Auth akun bawaan) lalu memadukannya dengan seluruh keunggulan lokal P6–P11 (48/48 paritas dossier `1.0000`, 48 landmark 3D biome-blended, Panel Profil v2 4-tab, Bacaan Dasar editorial asimetris + sticky rail), memperbaiki seluruh bug/security/port/slop issues (`aislop` `errorCount: 0`, `>= 75/100`; `uislop` strict `0` dashboard & `<= 25` `landing/`; `verify.ps1` exit 0; Playwright 1440/768/375 Light & Dark PASS).

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P12a | Audit penuh `origin/main@771c44f` vs lokal P11 di worktree terisolasi (diff, `verify.ps1`, `aislop_scan`, `uislop_scan`) | @oracle | ✅ Done | 22 commit teman dipetakan; 3 error security (`auth.mjs` plaintext), 2 temuan `uislop` (`z-index:9999`, `width:520px`), `port:3000` hardcoded, panel v1 lama, `aislop 41/100` teridentifikasi |
| P12b | Salin & integrasikan modul baru teman (Quest, Ruang Bahasa, Meja Ekspedisi, Tur Nara + Driver.js, Atlas 2D + mobile-guard, Celestial 3D + Holiday) + sinkronisasi `preview.mjs` (auto-port hunt) & `build-static.mjs` | @fixer | ✅ Done | 18 berkas baru teman tersalin; `expedition-data.mjs` tergabung (multi-topic + `deskLanguageCatalog` + `buildExpeditionFromDossier`, deepEqual OK); `preview.mjs` & `build-static.mjs` lengkap; `dashboard-quest.css` `z-index: 650` |
| P12c | Integrasi 3D Engine (`world-scene.mjs`, `world-ecosystem.mjs`, `world-atmosphere.mjs`) + Auth hardened (`auth.mjs` SHA-256 precomputed, `auth-page.mjs`, `auth.html`, `auth.css`, `auth.test.mjs`) + Landing & Profil Jepang mobile 2D | @three-d-developer + @fixer | ✅ Done | `world-scene.mjs` (Sky Pagi/Senja/Malam + Celestial + Snow + Santa + Conquered Pins offset non-clipping + 48 biome landmarks), `world-atmosphere.mjs`, `world-ecosystem.mjs` (vessel YXZ), `auth.mjs` (SHA-256 precomputed, 0 plaintext), `auth.test.mjs` PASS, mobile 2D (`world.mjs`, `landing-interactive.mjs`, `showcase-desk.mjs`, `japan-atlas-app.mjs`) syntax OK |
| P12d | Integrasi Dashboard Terpadu (`dashboard.html`, `dashboard.css` + dark mode `.pf-*`/`.basics-*`, `dashboard-app.mjs` modular dgn Panel Profil v2 + Bacaan Dasar P10 + Ruang Bahasa + Meja Ekspedisi + Quest + Tur Nara) | @designer + @fixer | ✅ Done | 14 modul dashboard sintaks valid; 4 modul legacy dihapus & di-unregister; `dashboard.css` & `dashboard.html` `uislop_scan` strict = `0`; bug `dashboard-expedition.mjs` (`fact.script` + dossier 48 negara) diperbaiki; `verify.ps1` exit 0 (`77` modul, `43/43` tes PASS, `dist/` 48 negara, `0` secret); `audit-profile-parity.mjs` `48/48 (1.0000)` |
| P12e | Perbaikan semua isu mutu/slop (`z-index`, empty catch, unused vars, dead CSS) & Verifikasi penuh (`verify.ps1`, `audit-profile-parity`, `aislop_scan`, `uislop_scan`, Playwright 1440/768/375 Light & Dark + visual check) | @qa-verifier + @reviewer | ✅ Done | 575 dead CSS selector/blok v1 di `dashboard.css` dibersihkan (-2.215 baris) + semua `no-empty`, `no-unused-vars`, `empty-function`, banner komentar dihapus; fix visual nyata dari inspeksi screenshot: `decoding="sync"` hero Panel v2, kontras `.basics-reading .cta-secondary` Dark Mode, Mobile 375 true bottom sheet (`bottom: 812`) & Tablet 768 centered sheet (`left: 104, right: 664`), header Landing 375 muat utuh (`authRight: 357`). Fresh gates: `verify.ps1` exit 0 (`77` modul valid, `43/43` tes PASS, `dist/` 48 negara, `0` rahasia); `audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`79/100`** (`landing/ 77/100`, `passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); `uislop_scan` strict `0` (`dashboard.css` & `dashboard.html`), `19` (`landing/`); Playwright **32/32 PASS** (1440 Light & Dark, 768 Dark, 375 Mobile 2D + 16 screenshot diverifikasi visual, `0` console/page/HTTP error, `0` overflow). Worktree sementara dihapus. |

## Misi P11 · Optimasi Kualitas Kode Lanjutan (Bagian 3) · update: 2026-12-26

**Goal**: Menaikkan skor `aislop_scan` repo dari `70/100` (`landing/ 69/100`) menjadi **`>= 85/100`** (`landing/ >= 82/100`), `errorCount: 0`, nol `ai-slop-indicator` nyata, seluruh fungsi inti modular (`<= 80` baris), sambil mempertahankan `verify.ps1` exit 0, `43/43` tes Node PASS, `48/48` paritas, `uislop_scan = 0` strict dashboard, dan 0 regresi visual Playwright.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P11a | Bersihkan dead CSS `japan-world.css` (25 kelas yatim) + 4 temuan JS `ai-slop` (`auth.mjs`, `dashboard-country-starter.mjs`, `nara-study-api.mjs`) | @fixer | ✅ Done | `japan-world.css` (-254 baris, 25 kelas mati), `auth.mjs`, `nara-study-api.mjs`, `dashboard-country-starter.mjs` = 0 temuan `ai-slop` |
| P11b | Pecah fungsi panjang & modularisasi `dashboard-app.mjs`, `dashboard-inspector.mjs`, `dashboard-desk.mjs`, `dashboard-profile-drawer.mjs`, `dashboard-country-starter.mjs`, `dashboard-onboarding.mjs`, `expedition-data.mjs`, `preview.mjs`, `build-static.mjs` | @fixer | ✅ Done | Semua modul dashboard + server/build (`dashboard-navigation.mjs`, `dashboard-shell-helpers.mjs` terdaftar di `preview.mjs` & `build-static.mjs`) = 0 temuan `aislop`; `verify.ps1` exit 0 (`43/43` tes PASS) |
| P11c | Pecah fungsi panjang >80 baris pada core engine, Japan profile, & QA scripts + pembersihan dead CSS terverifikasi | @fixer | ✅ Done | Seluruh `function-too-long` (0), `too-many-params` (0), `empty-function` (0), & `unused-css` (0) bersih; MCP `aislop_scan` repo **`92/100`** (`landing/ 91/100`), `errorCount: 0`, `ai-slop-indicator: 0` |
| P11d | Verifikasi menyeluruh pasca refactor (`verify.ps1`, `audit-profile-parity`, `aislop_scan >= 85`, `uislop_scan`, Playwright smoke & visual check) | @qa-verifier | ✅ Done | MCP `aislop_scan` repo **`92/100`** (`landing/ 91/100`, `errorCount: 0`, `ai-slop-indicator: 0`, sisa 17 `file-too-large`); `uislop_scan` strict `dashboard.css` & `dashboard.html` = `0`, `landing/` = `19`; `audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); `scripts/verify.ps1` exit 0 (`71` modul valid, `43/43` tes PASS, `dist/` 48 negara, `0` rahasia); Playwright 1440/768/375px + 5 state Bacaan Dasar + Auth/Dashboard/Landing/Profil Jepang + 3 topik PASS (`0` console error, `0` failed request, `0` overflow, 10 screenshot diverifikasi visual) |

## Misi P10 · Optimasi Kualitas Kode (Bagian 3) + 3D Landmark Realism + Editorial Bacaan Dasar · update: 2026-12-26

**Goal**: Skor `aislop_scan` repo `>= 70/100` (`errorCount: 0`), `uislop_scan` `landing/ <= 25`, 48 landmark 3D menapak realistis di lereng tanpa tenggelam/gepeng/tertimpa beacon, foto portrait tidak meledak, dan halaman Bacaan Dasar (`tab=basics`) berlayout editorial asimetris tanpa ruang kosong monoton.

| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|------------|--------|--------------------|
| P10a | Modularisasi `dashboard-app.mjs` (7 modul fokus) + registrasi `preview.mjs` & `build-static.mjs` | @fixer | ✅ Done | `dashboard-app.mjs` dipecah ke 7 modul fokus (`dashboard-prefs`, `dashboard-profile-drawer`, `dashboard-practice`, `dashboard-desk-stages`, `dashboard-desk`, `dashboard-inspector-view`, `dashboard-inspector`), seluruhnya terdaftar di `landing/preview.mjs` & `scripts/build-static.mjs`; seluruh tab (`home`, `atlas`, `basics`, `desk`, `practice`, `passport`, `profile-drawer`) lulus Playwright 1440px tanpa console error / failed request |
| P10b | Overhaul 3D Landmark grounding (p75 inner-footprint sampling, berm tanah sesuai bioma tanpa silinder drum abu-abu/cakram krem, kolam berbingkai batu, proporsi SEA/negara kecil, beacon diamond tepat di puncak & ring pas) | @three-d-developer | ✅ Done | `landing/world-landmarks.mjs`, `landing/world-ecosystem.mjs`, `landing/world-scene.mjs` — 48 landmark terverifikasi via `window.__sapaLandmarks` (`THA h=0.54`, `MYS h=0.60`) + inspeksi visual Playwright (`01-repro1-atlas-THA-1920.png`, `02-atlas-MYS-1440.png`, `03-atlas-KHM-1440.png`, `08b-atlas-THA-768.png`, `10-atlas-THA-375.png`): nol silinder abu-abu, nol tenggelam, nol nimpa beacon, jarak MYS/SGP rapi |
| P10c | Fix ledakan foto portrait (`.pf-inline-photo` & `.basics-photo--hero`) + Redesign Bacaan Dasar editorial asimetris penuh ruang + Sticky Companion Rail + visual column balance | @designer + @fixer | ✅ Done | `landing/dashboard-basics.mjs` + `landing/dashboard.css`: foto THA dibatasi `469x204px`, hero MYS `595x370px`; hapus `overflow-x:hidden`/`perspective`/`will-change` statis di `.dash-main`/`.dash-view` agar `.basics-rail` sticky (`top=[84,84,84]` di Tempat/Budaya/Frasa) + scroll-spy + tombol `Dengar Sapaan` emas (`rgb(235, 173, 84)`); bab `01–04` asimetris berimbang (`tempat diff=128px`, `budaya diff=159px`, `frasa diff=101px` dgn 6 kartu glosarium + konteks `useWhen` + CTA Meja 3D) |
| P10d | Deduplikasi `anatomy-flythrough.mjs` & `expedition-data.mjs` + hardening `auth.mjs` + cleanup lint/slop (`aislop_scan >= 70`, `uislop_scan = 0` strict) | @fixer | ✅ Done | `auth.mjs` SHA-256 precomputed (`errorCount: 0`), `expedition-data.mjs` `543->171` baris (byte-equal), `[hidden]` guard 7/7 CSS, zero unused vars; MCP `aislop_scan` naik `52 -> 70/100` (`passed: true`, `errorCount: 0`, `confirmed-defect: 0`), `uislop_scan` strict `dashboard.css` & `dashboard.html` = `0`, `landing/` = `15` |
| P10e | Verifikasi total (`verify.ps1`, `audit-profile-parity.mjs`, `aislop_scan >= 70`, `uislop_scan <= 25`, Playwright 375/768/1440/1920 + 5 state Bacaan Dasar + inspeksi visual semua screenshot) | @qa-verifier | ✅ Done | `audit-profile-parity.mjs` exit 0 (`48/48 LENGKAP`, `1.0000`); `scripts/verify.ps1` exit 0 (`69` modul valid, `43/43` tes PASS, `dist/` 48 negara lengkap, 0 rahasia); Playwright 1920/1440/768/375 + 5 state (`loading/error+retry/partial/empty/ready`) PASS (`0` overflow, `0` console error, `0` failed request); 11 screenshot diverifikasi visual |

## Dashboard · Jurnal Ekspedisi

### Jelajah bebas dan pilihan bantuan

Semua 48 tujuan terbuka sejak awal. Onboarding menentukan saran dari Nara. Tahap belajar berlaku per topik di negara yang dipilih. Pengiriman fitur dilakukan satu per satu. [PRD](DASHBOARD-PRD.md) · [Roadmap](DASHBOARD-ROADMAP.md) · [Rencana teknis dan gerbang](DASHBOARD-PLAN.md)

- [x] F1 · PASS fungsional · Onboarding, pilihan bantuan, 48 tujuan, skip, pengaturan, serta pemulihan dari keadaan gagal telah diuji.
- [ ] F2 · PASS fungsional untuk 48 negara · INCOMPLETE untuk pemeriksaan editorial per klaim dan uji pengguna.
- [ ] F3 · INCOMPLETE · Tuntaskan Pahami dan Terapkan, dengan cakupan tiap negara yang terukur.
- [ ] F4 · INCOMPLETE · Verifikasi kalender, streak, XP, dan paspor sesuai aktivitas belajar.
- [ ] F5 · INCOMPLETE · Verifikasi ulasan berjeda dan ukur kunjungan kembali dari pengguna nyata.

| Verifikasi F1 | Status | Bukti |
| --- | --- | --- |
| Alur normal | PASS | Chromium 375, 768, dan 1440 px, 0 galat browser dan 0 permintaan gagal tak terduga. Uji daftar 48 negara, fokus, pilihan negara, pengaturan, serta kunjungan kembali. [Matriks](landing/evidence/dashboard-onboarding/final/matrix.json) |
| Pemulihan | PASS | Fallback WebGL pada 375 px. Katalog rusak dikenali dan pulih melalui Coba lagi. Gagal tulis preferensi menampilkan pesan dan pengguna tetap bisa lanjut. [WebGL mati](landing/evidence/dashboard-onboarding/no-webgl-final/matrix.json) · [Uji degradasi](landing/evidence/dashboard-onboarding/degraded-data/matrix.json) |
| Tes dan build | PASS | `node --test landing/test/*.test.mjs` 19 lulus. Build statis terisolasi memuat onboarding, 48 profil, 48 kartu, dan tiga ruang Jepang. |
| Audit dan perangkat | INCOMPLETE | UIslop strict HTML dan CSS masing-masing 0 temuan. Modul onboarding mendapat 94/100, 0 error dan 1 peringatan pada Aislop. Audit folder landing mendapat 54/100 dan 1 error. HP fisik belum diuji. |

Untuk mengulang uji onboarding, mulai preview dengan `node landing/preview.mjs`, lalu jalankan `node landing/qa/dashboard-onboarding-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` dengan Playwright lokal. Flag `SAPA_DASHBOARD_NO_WEBGL=1`, `SAPA_ONBOARDING_MALFORMED=1`, dan `SAPA_ONBOARDING_STORAGE_FAILURE=1` menguji keadaan gagal yang sengaja dibuat.

| Verifikasi F2 | Status | Bukti |
| --- | --- | --- |
| Cakupan bacaan | PASS | 48 paket HTTP 200, 192 topik, 264 URL rujukan teks dan 153 foto lokal berkredit. Profil publik dan aset tetap cocok dengan ISO3. [Inventaris aktual](landing/evidence/dashboard-basics/final/catalog-audit.json) |
| Browser | PASS | 375, 768, dan 1440 px, nol galat atau permintaan gagal di luar uji terkontrol. Seluruh 48 bacaan dibuka di browser. Periksa lompat topik, pemasukan fokus, dan kembali ke Atlas. [Matriks](landing/evidence/dashboard-basics/final/matrix.json) · [Tampilan HP](landing/evidence/dashboard-basics/final/375-bacaan.png) |
| Pemulihan dan regresi | PASS | Data parsial dengan tautan negara salah dipulihkan dari sumber, HTTP 503 bisa dicoba ulang, dan mode tanpa WebGL tetap dapat membaca. Regresi onboarding lulus pada 375 dan 1440 px. [WebGL mati](landing/evidence/dashboard-basics/no-webgl-final/matrix.json) |
| Tes dan build | PASS | `node --test landing/test/*.test.mjs` 22 lulus. Build statis menghasilkan 48 paket Dasar bersama profil dan gambar terkait. |
| Rujukan dan audit | INCOMPLETE | Sampel tempat dan frasa ditinjau di lima kawasan. Verifikasi per klaim dan frasa seluruh katalog, serta uji pengguna dan HP fisik, masih terbuka. UIslop strict HTML/CSS 0 temuan. Audit Aislop folder landing 55/100 dengan 1 error. |

Untuk mengulang uji Dasar, gunakan `node landing/qa/dashboard-basics-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` dengan Playwright lokal.

### Latihan satu situasi bersama Nara

**Coba satu situasi** membuka dialog setempat dari Atlas atau Quest. Pengguna memilih respons dan langsung melihat akibat dari pilihannya. Audio opsional membaca situasi atau frasa. **Ulangi yang keliru** memakai catatan di browser untuk akun dan negara tersebut. Jawaban tepat menghapus catatan terkait. Latihan ini memakai materi ekspedisi Jepang, Indonesia, dan Korea Selatan. Pilihan **Pilih tantangan lain** kembali ke menu latihan tanpa mengharuskan pengguna menyelesaikan soal.

Dasar desainnya adalah satu tindakan yang bisa segera dicoba, umpan balik setelah menjawab, dan pengulangan dari kesalahan yang tercatat. [Panduan praktik belajar IES](https://ies.ed.gov/ncee/wwc/PracticeGuide/1/Published) · [Latihan ulang Duolingo](https://blog.duolingo.com/guide-to-duolingo-practice-hub/)

| Pemeriksaan | Status | Bukti |
| --- | --- | --- |
| Satu situasi dan latihan ulang | PASS | Chromium 375, 768, dan 1440 px. Masuk melalui Akun Demo, buka situasi dari atlas, salah menjawab, muat ulang, ulangi soal, dan jawab tepat. XP tidak berubah. Tantangan tiga soal masih dapat dimulai. [Matriks browser](landing/evidence/nara-practice/release/matrix.json) · [Tangkapan HP](landing/evidence/nara-practice/release/375-quick-feedback.png) |
| Pencarian dan Quest | PASS | Pencarian memilih Indonesia dan Korea Selatan. Quest membuka situasi yang sesuai untuk masing-masing negara. Respons dialog tampil tanpa mengubah XP. [Log browser](landing/evidence/nara-practice/quest-destinations.json) |
| Atlas layar penuh pada HP | PASS | Saat masuk pada posisi gulir 140 px, tombol Kembali tampil di dalam viewport, menerima fokus, dan memulihkan posisi gulir saat keluar. [Log 375 px](landing/evidence/nara-practice/fullscreen.json) |
| Nara AI lokal | PASS pada uji terakhir | Klik **Minta saran AI** menghasilkan HTTP 200 dan saran tampil dalam 5,1 detik di dashboard 375 px. Riwayat sebelumnya mencatat 504 saat penyedia tidak selesai. [Uji browser](landing/evidence/nara-practice/coach-browser.json) · [Timeout sebelumnya](landing/evidence/dashboard-journal/live-coach.json) |
| Tes Node dan build statis | PASS | Delapan tes lulus. Build menghasilkan 48 profil, tiga ruang Jepang, dan memuat modul dashboard. Berkas lingkungan serta modul penyedia server tidak ikut paket. [Node](landing/evidence/nara-practice/node.txt) · [Build](landing/evidence/nara-practice/build.txt) |
| Audit dashboard | PASS untuk UI, FAILED untuk audit kode | UIslop mencatat 0 untuk HTML, CSS, dan modul ruang belajar. Aislop untuk folder landing mencatat 54/100 dengan satu error pada kata sandi akun contoh dan 128 peringatan. [Temuan kode](landing/evidence/nara-practice/audit-findings.txt) |
| Suara dan hasil belajar | UNVERIFIED | Chromium menguji kontrol dan permintaan pengucapan. Bunyi aktual, penggunaan perangkat fisik, dan pengaruh latihan terhadap daya ingat belum diukur. |

Header memakai menu tiga garis untuk membuka Atlas 3D, Quest, Meja Ekspedisi, Latihan Kilat, Paspor Asia, Tantangan Nara, dan Pemandu AI. Quest memakai progres per negara. Memilih negara yang memiliki misi di atlas juga memilihnya untuk ruang belajar.

Pada HP dan tablet, peta tampil di dalam halaman dengan enam pilihan kawasan. Tombol **Putar peta 3D** membuka tampilan penuh untuk rotasi dan zoom. Pencarian dan daftar kawasan tetap tersedia ketika WebGL gagal. Tantangan Nara menggunakan tiga keputusan dari materi tiap ekspedisi. Skor tantangan tidak mengubah XP misi.

Pemandu menyusun rencana lokal untuk 5, 10, atau 15 menit. Saat pengguna meminta saran AI, preview Node meneruskan konteks belajar yang terbatas ke TokenRouter. Kunci dibaca dari `.env` yang diabaikan Git atau dari lingkungan server. Build statis mendukung rencana lokal. Integrasi AI publik memerlukan backend dengan autentikasi, pembatasan permintaan, dan kuota.

### Reproduksi

- Mulai preview dengan `node landing/preview.mjs`. Buka rute `/dashboard` dan pilih **Akun Demo**.
- Jalankan `node --test landing/test/*.test.mjs` untuk tes Node.
- Jalankan `node landing/qa/dashboard-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` dengan Playwright lokal. `SAPA_DASHBOARD_EXPECT_AI=1` memeriksa respons penyedia langsung. `SAPA_DASHBOARD_NO_WEBGL=1` menguji tampilan poster.
- Jalankan `node landing/qa/nara-practice-browser.mjs URL_PREVIEW FOLDER_BUKTI 375 768 1440` untuk mengulang uji latihan singkat.

## 20 Desember 2026 · Landing dan perjalanan ke Jepang

[Preview lokal](http://127.0.0.1:14916/landing/) · [Panduan empat langkah](http://127.0.0.1:14916/landing/#cara-kerja) · [Panel Jepang](http://127.0.0.1:14916/landing/?negara=JPN#tujuan)

Jalankan `node landing/preview.mjs` dari proyek utama untuk memulai sesi baru. Gunakan URL yang dicetak server. Port 39845 pada bukti awal sudah diganti dengan 14916 setelah penambahan galeri.

| Area | Status | Hasil yang diperiksa |
| --- | --- | --- |
| Panorama dan petunjuk | PASS | Pembuka bisa dilewati. Panorama memuat arah ke atlas dan tiga pilihan tujuan bergambar. [Desktop](landing/evidence/2026-12-20-landing/verified/1440-desktop-hero.jpg) · [Tablet](landing/evidence/2026-12-20-landing/verified/768-tablet-hero.jpg) · [HP emulasi](landing/evidence/2026-12-20-landing/verified/375-mobile-hero.jpg) |
| Dari atlas ke Asakusa | PASS | Empat langkah dengan tombol, keyboard, tautan ke Jepang, latihan frasa dan contoh cap paspor. Langkah aktif bertahan saat kembali dari profil dan setelah memuat ulang. Uji audio memeriksa perubahan status pemutaran. [Panduan](landing/evidence/2026-12-20-landing/verified/1440-desktop-how-step2.jpg) · [Stempel](landing/evidence/2026-12-20-landing/verified/375-mobile-how-step4.jpg) · [Riwayat](landing/evidence/2026-12-20-landing/anchor/history.json) |
| Pencarian | PASS | Pilihkan negara mengikuti kueri dan kawasan aktif. Pilihan berikutnya berbeda bila tersedia. Hasil kosong menonaktifkan tombol. Katalog tetap bisa dipakai ketika indeks profil lambat. [Uji sentuh](landing/evidence/2026-12-20-landing/discovery/375-discovery.json) · [Fokus tanpa WebGL](landing/evidence/2026-12-20-landing/discovery/375-webgl-fallback-focus.json) |
| Peta dan meja | PASS | Jepang dipilih di permukaan atlas, profil merespons HTTP 200, dan tautan kembali memulihkan panel Jepang. Lima kawasan dapat dipilih. Jurnal, Peta Misi, dan Paspor merespons di meja 3D dan pada tampilan cadangan. [Atlas](landing/evidence/2026-12-20-landing/atlas/atlas-matrix.json) · [Batas Jepang](landing/evidence/2026-12-20-landing/atlas/desktop-hover.png) · [Meja pada HP](landing/evidence/2026-12-20-landing/verified/375-mobile-meja.jpg) · [Model terlambat](landing/evidence/2026-12-19-landing/late-stamp.txt) |
| Regresi gulir dan foto kawasan | PASS | [Uji awal gagal](landing/evidence/2026-12-20-landing/final/matrix.json) pada tautan atlas di tablet dan dua foto Asia Selatan. Setelah perbaikan, selisih tujuan gulir maksimal 1 px. Respons lambat tidak menimpa kawasan aktif dan foto yang gagal bisa dimuat ulang. [Uji foto](landing/evidence/2026-12-20-landing/regions/gallery-race-and-failure.txt) · [Uji ulang browser](landing/evidence/2026-12-20-landing/verified/matrix.json) |
| Titik uji pada atlas | PASS | Uji awal di 375 px tidak menemukan tebing. Pencarian diperluas ke lima arah dengan interval 1 px. Titik yang benar-benar mengenai sisi tebing di bawah ambang −0,15 tidak memilih negara. [Uji awal](landing/evidence/2026-12-20-landing/mesh/375.log) · [Desktop](landing/evidence/2026-12-20-landing/mesh-verified/1440-browser.json) · [Tablet](landing/evidence/2026-12-20-landing/mesh-verified/768-browser.json) |
| Galeri panel negara | PASS | Semua panel menerima empat foto dari profil masing-masing. Di Chromium 375, 768 dan 1440 px, keempat foto Jepang cocok dengan keterangan dan lisensinya. Geser pada HP emulasi, tombol 44 px, panah keyboard, pergantian ke Bhutan, foto gagal dan respons terlambat diuji. [Matriks galeri](landing/evidence/2026-12-20-landing/gallery/matrix.json) · [HP](landing/evidence/2026-12-20-landing/gallery/375-country-gallery.jpg) · [Tablet](landing/evidence/2026-12-20-landing/gallery/768-country-gallery.jpg) · [Desktop](landing/evidence/2026-12-20-landing/gallery/1440-country-gallery.jpg) |
| Regresi setelah integrasi galeri | PASS | Enam skenario Chromium lulus, termasuk gerakan minimal, panduan tanpa JavaScript, dan kontrol tanpa WebGL. Nol galat tak terduga. Saat WebGL sengaja dimatikan, Three.js mencatat enam pesan kegagalan pembuatan konteks. [Matriks](landing/evidence/2026-12-20-landing/integrated/matrix.json) |
| Data dan build | PASS | Lima tes Node lulus. Ada 48 profil HTTP 200, 48 slug unik, dan 192 foto dengan metadata yang cocok. Build statis di direktori sementara menghasilkan 48 HTML dan 48 kartu JSON berisi masing-masing empat foto. [Log Node](landing/evidence/2026-12-20-landing/node.txt) · [Log build](landing/evidence/2026-12-20-landing/static-build.txt) |
| Audit UI | PASS | UIslop mencatat 0 untuk CSS dan 15 untuk HTML. Satu temuan berasal dari URL sumber NASA. [Skor](landing/evidence/2026-12-20-landing/audit.json) |
| Audit kode landing | FAILED | Aislop mencatat 60/100, di bawah gerbang 70. Ada peringatan kompleksitas dan satu temuan pada kata sandi akun contoh di `landing/auth.mjs:23`. Modul autentikasi tidak berubah. |
| Perangkat fisik | UNVERIFIED | Pengujian menggunakan Chromium 159 dengan input sentuh emulasi. Safari, pembaca layar, pelafalan suara aktual, dan perangkat fisik belum diuji. |

### Verifikasi terakhir pada atlas

**PASS** — Ketukan Singapura setelah menggeser layar sempat [gagal di 375 px](landing/evidence/2026-12-20-landing/mesh-verified/375-browser.json). Browser mengirim peristiwa sentuh tanpa klik lanjutan. Pin kini mengecek akhir ketukan, jarak gerak, dan tombol di bawah jari. Tombol tetap menerima klik mouse dan keyboard.

Ketiga pengujian mencatat masing-masing 21 pemeriksaan, nol galat konsol, nol permintaan gagal, serta lebar dokumen yang sesuai layar. Pengujian mencakup batas Jepang, profil dan perjalanan kembali, perbatasan China–Mongolia, laut, tebing, geser, gulir, dan pin Singapura. [375 px](landing/evidence/2026-12-20-landing/pin/375-browser.json) · [768 px](landing/evidence/2026-12-20-landing/pin/768-browser.json) · [1440 px](landing/evidence/2026-12-20-landing/pin/1440-browser.json) · [Galeri lima kawasan](landing/evidence/2026-12-20-landing/region-settled/1440-desktop-kawasan.jpg) · [48 rute dan satu HTTP 404](landing/evidence/2026-12-20-landing/profile-routes.json)

**INCOMPLETE** — Saat berganti dari sentuhan dan keyboard ke mouse pada lebar 375 px, Playwright sempat gagal mengeklik pin yang masih bergerak saat kamera kembali. [Percobaan awal](landing/evidence/2026-12-20-landing/pin/375-mixed-pointer.txt) · [Uji ulang setelah posisi pin stabil](landing/evidence/2026-12-20-landing/pin/375-settled.txt). Ketukan, Enter, dan klik setelah kamera berhenti masing-masing membuka satu panel. Ketukan yang dibatalkan serta geseran pada pin tidak membuka panel.

Prioritas berikutnya adalah meninjau autentikasi contoh sebelum rilis, mengurangi kompleksitas modul interaksi, lalu memeriksa sentuhan dan suara pada Safari di iPhone fisik.

### Reproduksi pada proyek utama

Jalankan `node --test landing/test/*.test.mjs` dan `node scripts/build-static.mjs`. Untuk pengujian browser, gunakan Playwright lokal atau arahkan `SAPA_PLAYWRIGHT` ke modul Playwright. Isi `$url` dengan URL landing yang dicetak preview. Perintah berikut menyimpan bukti ke folder baru.

```powershell
$bukti = Join-Path $env:TEMP ('sapa-qa-' + [guid]::NewGuid())
node landing/qa/landing-browser.mjs $url "$bukti/landing"
node landing/qa/country-gallery-browser.mjs $url "$bukti/gallery"
foreach ($lebar in 375,768,1440) { node landing/qa/atlas-browser.mjs $url "$bukti/atlas" $lebar }
```

Sertakan `landing/media/expedition-atlas.webp` dan dua skrip QA baru saat menyiapkan commit. Gerbang `scripts/verify.ps1` belum tersedia. Belum ada commit, push, atau deploy untuk revisi ini.

### Catatan sebelum revisi landing

Pembaruan 17 Desember 2026. Katalog negara **PASS**, dengan **48 profil lengkap, 0 parsial, 48 penanda bersumber, dan 192 foto unik**. [Konsep visual](PLAN.md#konsep-lomba--dari-langit-ke-meja-nara) · [Roadmap profil](COUNTRY-PROFILE-PLAN.md)

Jalankan `node landing/preview.mjs` dari folder proyek utama untuk menyalakan kembali preview. Gunakan URL loopback yang dicetak Node.

| Tahap | Status | Bukti dari proyek utama |
| --- | --- | --- |
| R0 Runtime | PASS | Preview dari proyek utama dengan Node v24.18.0. Landing dan profil Jepang merespons HTTP 200 pada port 51807. [Log browser terbaru](landing/evidence/2026-12-10-story-map/atlas-route/browser-matrix.json) |
| R1 Atlas dan fokus | PASS | Pada 1440 dan 768 px, mouse pada Jepang menampilkan label dan batas amber. Pada 375 px, ketuk mesh membuka panel. Profil Jepang mengembalikan pilihan JPN. Uji India/Nepal, kepulauan, laut, tebing, pin Singapura, drag, swipe, Escape, dan pencarian dengan keyboard juga lulus. [Bukti desktop](landing/evidence/qa-ios-main/atlas/1440-browser.json) · [HP emulasi](landing/evidence/qa-ios-main/atlas/375-browser.json) · [Uji label dan navigasi keyboard](landing/evidence/qa-ios-main/atlas-canvas-label-final.json) |
| R2 Data dan rute profil | PASS | 48 ID katalog dan GeoJSON, 48 slug unik, 48 profil HTTP 200 dengan identitas yang cocok, dan satu rute asing HTTP 404. Cakupan editorial tercatat di P2 dan P3. [Daftar rute](landing/evidence/2026-12-10-story-map/profile-routes-final.json) |
| R3 Meja Ekspedisi dan Nara | PASS | Jurnal, latihan, dialog, Peta Misi, Paspor, fokus tur, dan persistensi tombol Oke lulus pada 375, 768, dan 1440 px. Kontrol meja juga lulus pada 375 px dengan WebGL dimatikan. Model GLB termuat pada mode normal. [375 px](landing/evidence/2026-12-10-story-map/expedition/375-normal-journey.json) · [768 px](landing/evidence/2026-12-10-story-map/expedition/768-normal-journey.json) · [1440 px](landing/evidence/2026-12-10-story-map/expedition/1440-normal-journey.json) · [Tanpa WebGL](landing/evidence/2026-12-10-story-map/expedition/375-webgl-disabled-journey.json) · [Provenans Blender](assets/reports/expedition-validation.json) |
| R4 Integrasi dan QA | PASS | 57 SHA-256 cocok, konflik tujuan 0. Empat suite Node lulus, exit 0. Chromium 375/768/1440 tidak menunjukkan overflow horizontal, galat konsol aplikasi, atau permintaan gagal pada jalur normal. [Manifest](landing/evidence/2026-12-05-ios-runtime/integration-manifest.json) · [Hasil perintah QA](landing/evidence/qa-ios-main/exit-codes.txt) · [Log Node](landing/evidence/2026-12-05-ios-runtime/main-node-check.txt) |

### Revisi visual lomba

| Tugas | Status | Bukti |
| --- | --- | --- |
| Cerita atlas dan gerak kamera | PASS | Panorama, Himalaya, dan atlas memiliki teks penjelas dan tahapan kamera yang sinkron. Kamera merespons pointer ringan di panorama, lalu menetap untuk pemilihan. [Video browser](landing/evidence/qa-ios-main/competition/1440-landing-flow.webm) · [Relief pada HP](landing/evidence/qa-ios/independent-main/375-relief.png) |
| Meja dan lima kartu | PASS | Instrument Serif dan DM Sans dimuat secara lokal. Foto Asakusa, Nara, peta dari render model, dan stempel memberi tiap kartu materi berbeda. [Kartu](landing/evidence/qa-ios/independent-main/1440-five-cards.png) · [Fokus Paspor di HP](landing/evidence/qa-ios-main/375-keyboard-passport.png) |
| Keadaan memuat, kosong, gagal, dan parsial | PASS | Katalog dan tekstur tertunda, pencarian kosong, galat aset atlas, profil Afganistan yang parsial, serta WebGL nonaktif diuji. [Pemuatan](landing/evidence/2026-12-10-story-map/expedition/375-loading-journey.json) · [Galat aset](landing/evidence/2026-12-10-story-map/expedition/375-asset-failure-journey.json) · [Profil parsial](landing/evidence/2026-12-10-story-map/expedition/375-normal-profile-partial.png) |
| Preferensi gerakan minimal | PASS | Tiga sudut kamera tetap diuji pada putaran ini. Bukti sebelumnya mencatat durasi dan jeda transisi teks 0 detik. [Uji kamera](landing/evidence/2026-12-10-story-map/expedition/375-reduced-journey.json) · [Uji transisi teks](landing/evidence/qa-ios-main/competition-patched/mcp-caption-computed.json) |
| Optimasi runtime | PASS | Kompresi GeoJSON 2.609.779 → 958.815 byte, turun 63,26% dengan isi identik setelah dekompresi. Atlas mencatat 56 → 0 panggilan gambar untuk skenario gulir saat atlas di luar layar. [Log Node](landing/evidence/2026-12-05-ios-runtime/main-node-check.txt) · [Gulir saat atlas di luar layar](landing/evidence/frontend-r1/offscreen-atlas.txt) |

### Audit dan batasan

- Aislop mencatat skor kualitas 84/100, ambang bawaan 70, dan 0 error. UIslop mencatat 15/100 pada token dalam URL kredit NASA. [Audit kode](landing/evidence/2026-12-05-ios-runtime/aislop-main.json) · [Audit UI](landing/evidence/2026-12-05-ios-runtime/uislop-main.json)
- `scripts/verify.ps1` absen. Empat suite Node dan tiga rangkaian QA Chromium dijalankan dari proyek utama. Perangkat fisik tidak terdeteksi oleh `adb devices -l`. Safari iPhone dan target pencarian tiga detik pada Android melalui 4G tetap UNVERIFIED.
- Percobaan awal pelacakan proses menggunakan jalur Windows mentah sehingga Node mengembalikan `ERR_UNSUPPORTED_ESM_URL_SCHEME`. Percobaan berikutnya menggunakan URL berkas dan menghasilkan HTTP 200. [Log kegagalan](landing/evidence/2026-12-05-ios-runtime/main-preview-preload-path-failure.txt)
- Staging dipertahankan di `C:/Users/raso8/AppData/Local/Temp/Sapa-Asia-review-cR9FQf`. Screenshot dari 2–3 Desember merekam versi yang lebih awal.
- Prioritas berikutnya. Uji sentuhan dan waktu bingkai pada Safari iPhone fisik. Setelah itu, pertajam tekstur pada sudut dekat Himalaya dengan uji ukuran aset dan waktu muat.

### Profil negara · 10 Desember 2026

| Tahap | Status | Bukti |
| --- | --- | --- |
| P0 Standar dan rencana | PASS | Kontrak profil, foto, sumber, alur panel, dan gerbang terbit tercatat di [COUNTRY-PROFILE-PLAN.md](COUNTRY-PROFILE-PLAN.md). |
| P1 Alur atlas ke profil | PASS | Hover memberi label dan batas Jepang. Klik atau ketuk membuka panel dengan foto dan ringkasan. Kembali memulihkan JPN dan Escape menutup panel. [Chromium 375/768/1440](landing/evidence/2026-12-10-story-map/atlas-route/browser-matrix.json) |
| P2 Profil editorial | PASS | Jepang, Indonesia, Turki, Singapura, Yordania, dan Korea Selatan memenuhi gerbang editorial dengan masing-masing empat foto bersumber dan berlisensi. [Pemeriksaan profil dan foto di Chromium](landing/evidence/2026-12-10-story-maps/independent-browser/independent-browser-map.json) |
| P2 Penanda lokasi | PASS | Enam peta menampilkan tempat yang dibahas dan tautan koordinat. Titik harus jatuh dalam batas negara atlas. JavaScript, konteks SVG, fokus keyboard dan label diperiksa. Profil tanpa lokasi yang valid menampilkan titik acuan katalog. [Bukti peta Borobudur](landing/evidence/2026-12-10-story-maps/independent-browser/IDN-375-map.png) |
| P3 Katalog | INCOMPLETE | Enam profil lengkap, 42 profil parsial berisi identitas dan peta atlas. [Status seluruh rute](landing/evidence/2026-12-10-story-map/profile-routes-final.json) |
| P4 Regresi | PASS untuk kandidat lokal | Empat suite Node lulus. Seluruh 48 respons JSON panel dan 24 foto cocok dengan profil. Chromium memeriksa dekode foto, lebar, fokus, dan alur normal tanpa galat konsol atau permintaan gagal. [Log Node](landing/evidence/2026-12-10-story-map/node-live-final.txt) · [Bukti browser](landing/evidence/2026-12-10-story-map/playwright-map.json) |

- Siluet negara berpindah ke samping judul agar foto panel utuh. Keadaan memuat, parsial, dan galat sengaja diuji pada 375×600, dengan tombol profil tetap terjangkau. [Bukti panel](landing/evidence/2026-12-07-atlas-editorial/responsive.json)
- Foto yang relevan ditempatkan sesudah teks bab. Tombol Baca cerita memindahkan fokus ke bab pertama. Pengujian gerak minimal mencatat durasi transisi nol. [Uji layout](landing/evidence/2026-12-07-editorial/profile-editorial-viewports.json)
- Status lengkap memerlukan tiga fakta berbeda dengan sumber, tiga bab, frasa terstruktur, dan empat foto dari sumber asal yang berbeda. Pengujian rilis memeriksa foto aktual lewat HTTP dan browser. [Tes gerbang editorial](landing/evidence/2026-12-07-editorial/profile-readiness-case.json)
- 15 foto WebP diekspor ulang dari berkas sumber yang sudah disimpan. Ukuran dan dimensi diperiksa. Foto pembuka WebP yang diperbarui dibatasi 180 KB, foto lanjutan 125 KB. [Pengukuran per foto](landing/evidence/2026-12-07-editorial-sources/photo-fidelity.json)
- Delapan foto baru dinilai dari gambar dan metadata sebelum dipasang. Ukuran, sumber, dan lisensi tercatat. [Singapura](landing/evidence/2026-12-10-story-maps/singapore-photo.json) · [Yordania dan Korea Selatan](landing/evidence/2026-12-10-story-maps/editorial-media.json)
- Uji awal lokasi gagal karena penanda cerita belum dirender. Review berikutnya menemukan fallback khusus Jepang untuk koordinat kosong. Renderer kini memakai titik katalog untuk seluruh lokasi yang ditolak. [Uji awal](landing/evidence/2026-12-10-story-map/node-baseline-red.txt)
- Pada uji sentuh 375 px, browser mengarahkan klik ke dialog Nara yang baru dibuka dan memindahkan fokus dari Lanjut ke dialog. Tur kini menunggu klik setelah ketukan yang valid. Chromium mengonfirmasi fokus Lanjut untuk sentuh, mouse, dan keyboard. [Rekaman sebelum](landing/evidence/2026-12-10-story-map/expedition/nara-focus-red.json) · [Rekaman sesudah](landing/evidence/2026-12-10-story-map/expedition/nara-focus-green.json)
- Aislop 82/100 pada skala kualitas dengan 0 error. UIslop 15/100 dari judul pada kredit NASA. Gerbang `scripts/verify.ps1` BLOCKED karena berkas absen. Safari iPhone fisik serta waktu muat di jaringan seluler masih UNVERIFIED. [Audit terbaru](landing/evidence/2026-12-10-story-maps/audits.json)
- Prioritas berikutnya adalah kurasi Asia Tenggara per negara. Mulai dari Malaysia, Thailand, dan Vietnam untuk memperluas demo kawasan dengan standar sumber dan empat foto yang sama.

### Susunan profil negara · 11 Desember 2026

| Tugas | Status | Bukti |
| --- | --- | --- |
| Profil lengkap | PASS | Peta dan fakta dikelompokkan sebelum cerita. Di desktop, foto bab berdampingan dengan teks dan satu foto galeri dapat berbagi baris dengan tautan kawasan. Di Jepang 1440 px, kolom kosong sepanjang 1.129 px hilang, lebar area cerita naik dari 727 ke 1.259 px, dan tinggi halaman turun dari 3.681 ke 3.271 px. [Sebelum](landing/evidence/2026-12-11-profile-layout/qa/before/jepang-1440.png) · [Sesudah](landing/evidence/2026-12-11-profile-layout/qa/after/jepang-1440.png) |
| Profil parsial | PASS | Nama, status konten, peta, dan tautan kawasan tersusun tanpa slot foto kosong. Profil Afganistan 375 px turun dari 1.192 ke 960 px. [Sebelum](landing/evidence/2026-12-11-profile-layout/qa/before/afganistan-375.png) · [Sesudah](landing/evidence/2026-12-11-profile-layout/qa/after/afganistan-375.png) |
| Browser responsif | PASS | Enam profil lengkap dan Afganistan diuji pada 375/768/1440 px. Korea Selatan dan Uni Emirat Arab ditambahkan pada 320 px. Foto, kredit, fokus keyboard, dan keadaan galat diuji. Jepang dibuka langsung dari mesh lalu kembali ke pilihan yang sama. [Matriks profil](landing/evidence/2026-12-11-profile-layout/qa/after/matrix.json) · [Alur Jepang](landing/evidence/2026-12-11-profile-layout/qa/after/atlas-return/browser-matrix.json) · [Keadaan gagal](landing/evidence/2026-12-11-profile-layout/qa/after/failure-states.json) |
| Runtime dan data | PASS | `node landing/preview.mjs` dan `node --test landing/test/*.test.mjs` dijalankan dari proyek utama. Empat suite lulus, exit 0. Seluruh 48 profil HTTP 200. Rute asing HTTP 404. Enam profil lengkap, 42 parsial, dan 24 foto lolos tes HTTP. [Log Node](landing/evidence/2026-12-11-profile-layout/node-tests.txt) · [Hasil rute](landing/evidence/2026-12-11-profile-layout/profile-routes.json) |
| Audit dan batasan | PASS untuk audit statis | Aislop kualitas 82/100 dan 0 error. UIslop stylesheet profil 0/100 pada mode ketat. Gerbang `scripts/verify.ps1` BLOCKED karena berkas absen. Safari iPhone fisik masih UNVERIFIED. [Audit](landing/evidence/2026-12-11-profile-layout/audits.json) |

- Halaman lebih ringkas secara keseluruhan. Peta dan fakta membuat awal cerita Jepang bergeser ke bawah pada tablet dan desktop. Pintasan Baca cerita tetap langsung memindahkan fokus ke bab pertama. [Perbandingan tinggi](landing/evidence/2026-12-11-profile-layout/qa/comparison.json)
- Review menguji dua dan tiga foto di satu bab dengan data uji sementara. Foto berjajar di layar lebar dan tersusun satu kolom pada 375 px. Latar di bawah footer profil pendek kini meneruskan warna footer sampai ujung layar.
- Uji awal ke port 51807 ditolak karena preview lama sudah berhenti. Preview baru dijalankan dari proyek utama. Browser MCP sempat terkunci, lalu bukti visual diambil dengan Chromium melalui Playwright. [Catatan pemulihan browser](landing/evidence/2026-12-11-profile-layout/qa/tool-recovery.txt)

### Profil negara per kawasan · 12 Desember 2026

| Kawasan | Lengkap | Parsial | Profil lengkap |
| --- | ---: | ---: | --- |
| Asia Timur | 2/5 | 3 | Jepang dan Korea Selatan |
| Asia Tenggara | 5/11 | 6 | Indonesia, Singapura, Malaysia, Thailand, dan Vietnam |
| Asia Selatan | 1/9 | 8 | India |
| Asia Tengah | 1/5 | 4 | Uzbekistan |
| Asia Barat | 2/18 | 16 | Yordania dan Turki |

- **PASS** untuk lima profil tambahan. Malaysia, Thailand, Vietnam, India, dan Uzbekistan memiliki tiga fakta, tiga bab, penanda bersumber, serta masing-masing empat foto dengan kredit dan lisensi. [Keadaan 48 rute](landing/evidence/2026-12-12-asia/profile-routes.json) · [Cakupan per kawasan dan hash 20 foto baru](landing/evidence/2026-12-12-asia/region-coverage.json)
- **PASS** untuk `node --test landing/test/*.test.mjs`, empat suite dan exit 0. Semua 48 profil HTTP 200, rute asing HTTP 404, 44 foto termuat lewat HTTP. [Log Node](landing/evidence/2026-12-12-asia/node-live.txt)
- **PASS** untuk 24 uji profil pada Chromium di 375, 768, dan 1440 px dengan foto terdekode, fokus keyboard, serta nol overflow atau galat alur normal. Pilih Thailand, India, dan Uzbekistan langsung pada mesh, buka profil, lalu kembali ke ID yang sama. [Matriks profil](landing/evidence/2026-12-12-asia/browser/matrix.json) · [Matriks atlas](landing/evidence/2026-12-12-asia/atlas/browser-matrix.json)
- **PASS** untuk audit statis landing. Aislop mencatat kualitas 82/100 dan 0 error. UIslop mencatat 15/100 pada URL kredit NASA. Gerbang `scripts/verify.ps1` **BLOCKED** karena berkas absen. Safari iPhone fisik **UNVERIFIED**. [Audit](landing/evidence/2026-12-12-asia/audits.json)
- Sesi 11 Desember berhenti sebelum penulisan tiga profil Asia Tenggara. Kandidat foto diteruskan dari berkas yang sudah ada. Sebagian sumber unduhan menolak HTTP 429 dan diambil dari turunan resmi atau sumber asli fotografer. URL preview lama port 37048 menolak koneksi pada 12 Desember. Preview baru berjalan melalui `node landing/preview.mjs` di port 1397. [Sumber Malaysia](landing/evidence/2026-12-12-asia/malaysia/sources.json) · [Sumber Thailand](landing/evidence/2026-12-12-asia/thailand/photos.json) · [Sumber Vietnam](landing/evidence/2026-12-12-asia/vietnam/provenance.json)
- Review independen memeriksa sumber dan lisensi. Kredit foto Hội An mempertahankan atribusi fotografer, sedangkan keterangan lokasinya memakai nama jembatan. Tautan fakta Vietnam yang mengembalikan HTTP 502 diganti dengan publikasi resmi yang aktif. Sapaan Uzbek memakai ejaan yang tercantum di panduan Samarkand.
- **INCOMPLETE** untuk 37 profil parsial. Prioritas berikutnya adalah menuntaskan pasangan Nepal di Asia Selatan dan Kazakhstan di Asia Tengah sambil memperluas Asia Barat, yang masih memiliki 16 profil parsial. Rincian negara tersisa tercatat pada laporan kawasan.

### Penyelesaian katalog 48 profil · 14 Desember 2026

- Baseline preview baru mencatat **11 lengkap**, 37 parsial, dan 44 foto. Percobaan memakai port 1397 ditolak dan server proyek utama dibuka kembali di port 46401. [Baseline Node](landing/evidence/2026-12-14-profiles/node-before.txt)
- **PASS** untuk China, Filipina, Oman, Armenia, Nepal, dan Kazakhstan. Empat suite Node mencatat **17 lengkap**, 31 parsial, 68 foto, dan satu rute asing HTTP 404. Keenam profil baru lulus 18 kasus Chromium pada 375, 768, dan 1440 px dengan foto terdekode, navigasi keyboard, serta nol overflow atau galat alur normal. [Log Node](landing/evidence/2026-12-14-profiles/node-checkpoint-17.txt) · [Matriks browser](landing/evidence/2026-12-14-profiles/first-six-browser/matrix.json)
- Pemeriksaan saat penulisan paralel menemukan satu foto China sempat merespons HTTP 404. Keempat foto ditulis dan seluruh suite lulus pada pemeriksaan berikutnya. Simpan foto pada jalur akhir terlebih dahulu, lalu simpan rekaman JSON yang merujuknya.
- Target **48 profil lengkap dan 192 foto** masih aktif. Jumlah lengkap berasal dari respons profil dan pengujian aset. Daftar negara yang selesai dan yang parsial tersedia di laporan rute. [Hasil per rute](landing/evidence/2026-12-14-profiles/profile-routes-checkpoint-17.json)

#### Uji ulang dan perbaikan data

- Preview port 46401 berhenti. Preview dari proyek utama kembali berjalan pada port 62384. Uji pertama menemukan titik Kato Paphos di luar bentuk pesisir GeoJSON dan satu foto Bangladesh tidak ditampilkan karena tautan lisensi memakai HTTP. [Log tes awal](landing/evidence/2026-12-14-profiles/node-resumed.txt)
- Titik Siprus kini menunjuk Suaka Afrodit di Kouklia, komponen Palaipaphos pada situs UNESCO yang sama. Tautan lisensi foto Bangladesh kini memakai HTTPS dengan lisensi yang sama. Uji 375/768/1440 px berhasil mendekode semua foto Bangladesh, Brunei Darussalam, Korea Utara, dan Iran. [Peta UNESCO Paphos](https://whc.unesco.org/en/list/79/maps) · [Uji browser](landing/evidence/2026-12-14-profiles/browser-fixes-and-resume.json)
- **PASS** pada hitungan **32 lengkap**, 16 parsial, 128 foto, 48 rute HTTP 200 dan satu 404. Empat suite Node exit 0. [Log Node](landing/evidence/2026-12-14-profiles/node-checkpoint-32.txt) · [Rincian per negara](landing/evidence/2026-12-14-profiles/profile-routes-checkpoint-32.json)

### Penutupan katalog · 17 Desember 2026

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Cakupan editorial | PASS | 48 lengkap, 0 parsial, 48 penanda di poligon yang tepat, 192 foto unik. Seluruh negara setiap kawasan tercakup. [Laporan kawasan dan hash](landing/evidence/2026-12-17-release/region-coverage-final.json) |
| Runtime dan HTTP | PASS | Preview proyek utama berjalan melalui `node landing/preview.mjs`. Empat suite pada `node --test landing/test/*.test.mjs` keluar dengan kode 0. Ada 48 rute HTTP 200, padanan 48 panel atlas, dan HTTP 404 untuk rute asing. Tes profil mengharuskan seluruh negara lengkap dengan penanda bersumber. [Log Node](landing/evidence/2026-12-17-release/node-final.txt) · [Laporan rute](landing/evidence/2026-12-17-release/profile-routes-final.json) |
| Browser | PASS | Chromium 159.0.8154.6 memeriksa 144 kombinasi profil pada 375, 768, dan 1440 px. Sebanyak 576 dekode berasal dari 192 foto unik. Tidak ada overflow horizontal, galat konsol atau halaman, permintaan gagal, atau respons HTTP gagal pada alur normal. [Matriks browser](landing/evidence/2026-12-17-release/browser-final.json) |
| Jepang dari atlas | PASS | Uji ulang dari mesh pada 1440 dan 768 px menampilkan nama saat hover. Screenshot memperlihatkan batas Jepang. Klik atau tap membuka panel, profil memuat empat foto, dan tautan kembali membuka panel Jepang. Tap diuji pada 375 px dengan emulasi sentuh. [Matriks](landing/evidence/2026-12-17-release/japan-mesh/browser-matrix.json) · [Batas saat hover](landing/evidence/2026-12-17-release/japan-mesh/1440-hover.png) · [Panel](landing/evidence/2026-12-17-release/japan-mesh/768-preview.png) · [Profil](landing/evidence/2026-12-17-release/japan-mesh/375-profile.png) |
| Judul responsif | PASS | Turkmenistan memakai varian judul ringkas. Uji 48 judul pada 10 lebar menghasilkan nol kata terpotong di tengah. [Pengukuran judul](landing/evidence/2026-12-16-catalog/title-layout/after.json) · [Turkmenistan 768 px](landing/evidence/2026-12-16-catalog/title-layout/after-turkmenistan-768.png) |
| Atlas dan Meja Ekspedisi | PASS | Pilih Pakistan dan Turkmenistan dengan mouse serta Yaman dengan sentuh emulasi, lalu kembali ke ID yang sama. Jurnal, Peta Misi, Paspor, dan poster fallback diuji. Profil parsial juga diuji dari renderer asli dengan data editorial yang disengaja absen. [Alur mesh](landing/evidence/2026-12-16-catalog/atlas-qa/final-profile-mesh/browser-matrix.json) · [Meja di 375 px](landing/evidence/2026-12-16-catalog/journey/after/375-normal-journey.json) · [Fallback WebGL](landing/evidence/2026-12-16-catalog/atlas-qa/375-webgl-disabled-journey.json) · [Profil parsial](landing/evidence/2026-12-16-catalog/journey/partial-fixture/partial-fixture.json) |
| Audit statis | PASS | Aislop kualitas 82/100 dengan 0 error dan UIslop 15/100 pada URL kredit NASA. [Audit](landing/evidence/2026-12-17-release/audits.json) |

- Review akhir menyelaraskan konteks sapaan Turkmenistan, tingkat kepastian atribusi thob Betlehem, keterangan domain publik citra Kuwait, dan rujukan Pakistan serta Yaman. [Peace Corps](https://files.peacecorps.gov/multimedia/audio/languagelessons/turkmenistan/TK_Turkmen_Language_Lessons.pdf#page=4) · [The Met](https://www.metmuseum.org/art/collection/search/86125) · [Citra Failaka](https://commons.wikimedia.org/wiki/File:Failaka_Island,_Kuwait_(ASTER).jpg#Licensing) · [UNESCO Lahore](https://whc.unesco.org/en/list/171/) · [Konstitusi Yaman, UNODC](https://sherloc.unodc.org/cld/uploads/res/document/a/Constitution_of_The_Republic_of_Yemen_2001.pdf#page=2)
- Uji lama Meja Ekspedisi gagal karena masih mengharapkan Afganistan parsial. Uji terbaru memeriksa Afganistan lengkap dan empat foto terdekode. Pemeriksaan status parsial dipindahkan ke data uji terisolasi. [Sebelum](landing/evidence/2026-12-16-catalog/journey/before/journey.log) · [Sesudah](landing/evidence/2026-12-16-catalog/journey/after/journey.log)
- Safari iPhone fisik masih **UNVERIFIED**. `scripts/verify.ps1` belum tersedia. Laporan ukuran mencatat dua foto lama di atas anggaran yang dipakai untuk aset baru. [Audit ukuran foto](landing/evidence/2026-12-17-release/region-coverage-final.json)

---

# Arsip TODO — Sapa Asia · Landing FigCraft & Blender

Update terakhir: 2026-12-02 oleh orchestrator.

## Goal
Landing desktop/HP dalam dokumen FigCraft editable, memakai render Blender nyata atlas Asia dan Nara anime orisinal, dengan sumber aset, bukti simpan/render, serta review independen.

## Batas izin
- Diizinkan: artefak desain FigCraft, produksi aset Blender untuk landing, dan dokumen koordinasi.
- Belum diizinkan: implementasi aplikasi, pemasangan dependensi, migrasi, aktivasi billing, commit/push, publikasi. Menunggu instruksi eksplisit pemilik.
- Folder proyek: `C:\Users\raso8\projects\Sapa Asia`. Proyek lama hanya referensi read-only; tidak disalin otomatis.
- Scope aktif hanya landing; profil, dashboard, dan mini game ditunda.

## Task Board
| ID | Task | Owner Agent | Status | Bukti / Verifikasi |
|----|------|-------------|--------|--------------------|
| T1 | Rekonsiliasi planning dan revisi landing | orchestrator | ✅ Done | `docs/arahan/Asia-Explorer-PRD (1).md:3-150`; paket planning dan revisi pemilik dalam percakapan |
| T2 | Pulihkan artefak FigCraft yang benar-benar tersimpan | @explorer | 🔄 Running | `ses_de5410160ffe59VEmvOKQTOTQR`; resume diterima setelah lokasi diselaraskan; read-only |
| T3 | Verifikasi referensi Three.js dan lisensi geodata | @librarian | 🔄 Running | `ses_de5410152ffeO9G3TySXolnDD6`; resume diterima; hanya sumber resmi |
| T4 | Landing FigCraft desktop/HP, states dan interaksi | @designer | 🔄 Running | `ses_de5410123ffeOfw4RkElpU531l`; resume diterima; writer eksklusif `design/` |
| T5 | Atlas relief dan Nara orisinal dalam Blender | @three-d-developer | 🔄 Running | `ses_de537db64ffeDACw3NeEjrgXUL`; resume diterima; writer eksklusif `assets/` |
| T6 | Integrasi render Blender nyata ke FigCraft | @designer | ⛔ Blocked | Menunggu T4 dan T5; tidak boleh memakai placeholder sebagai hasil final |
| T7 | Review independen dokumen, export, geografi, dan visual | @qa-verifier / @reviewer | ⛔ Blocked | Menunggu writer selesai; belum ada klaim PASS runtime |

## Blokir & Risiko
- Dispatch sebelumnya gagal `Session preset session/location mismatch`; lokasi empat sesi telah dipindahkan ke folder proyek dan keempat resume sekarang diterima oleh tool subagent.
- Designer sebelumnya terhenti karena limit layanan; keberhasilan produksi berikutnya belum diketahui. Sesi lama dipakai kembali, tanpa writer kedua yang tumpang tindih.
- Belum ada bukti final `.figcraft`, PNG landing, `.blend`, GLB, atau render produksi yang telah diverifikasi independen.
- Review fakta, bahasa, dan hak aset tidak digantikan oleh pembuatan visual.
- Persetujuan pengguna tetap diperlukan pada gate aset Blender sebelum dinyatakan disetujui.

## Ringkasan
Progress 1/7 done · Lane aktif: 4 · Blocked: 2. Dispatch berhasil bukan bukti artefak selesai.
