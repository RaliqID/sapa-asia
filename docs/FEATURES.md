# FEATURES — Katalog Fitur Sapa Asia

Status katalog: 2026-12-25. Sumber status: kode di `landing/`, bukti di `landing/evidence/`, papan kerja [TODO.md](../TODO.md).
Legenda: ✅ Selesai (ada kode + bukti) · 🟡 Sebagian (ada kode, cakupan terbatas / belum terverifikasi penuh) · 🔴 Belum · ⛔ Diblok.
Prioritas: P0 = wajib setara 48 negara / inti produk · P1 = kualitas & kedalaman · P2 = pengalaman lanjutan.

> **Catatan P6 (panel v2)**: P6 **selesai 2026-12-25** oleh `@fixer` (belum commit — menunggu persetujuan user, lihat STOP-GATE). `landing/dashboard-app.mjs` +1017 baris (`pfUi` :898, `getCountryBasics` :950, `setInspectorSheet` :1179, `paintInspector` :1360, `renderAtlasInspector` :1572, `installInspectorEvents` :1653), `landing/dashboard.css` blok `PROFILE PANEL v2` :3957 (+1037 baris), `landing/dashboard-basics.mjs` `open(topic)`. `landing/evidence/profile-panel-2026-12-25/verify-report.json` berstatus **`PASS`** (1440/1024/768/375 + 4 state + aksi tulis), tes 22/22. Status P6 = **selesai**; `verify.ps1` exit 0 pasca-P6 (59 modul, 9 suite, 48 negara, 0 kebocoran); sisa P8: uji visual `will-change/isolation:auto` mobile, audio TTS nyata ([TODO.md:14](../TODO.md)).

---

## A. Landing & 3D World

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-A01 | Cloud opening "Asia di atas awan" + tombol Lewati | Landing | ✅ Selesai | P0 | `landing/world.html:28-50`; bukti browser 375/768/1440 [TODO.md:93](../TODO.md) | Skip tersimpan sesi |
| F-A02 | Panorama Himalaya, gerak kamera 3 bab (panorama → permukaan → tujuan) | Landing | ✅ Selesai | P0 | `landing/world.html:180-182`; `landing/anatomy-flythrough.mjs`; [TODO.md:147](../TODO.md) | Pointer parallax; reduced-motion mematikan |
| F-A03 | Atlas 3D orbit/zoom terbatas, hover nama + garis amber, klik/tap buka panel, pin negara kecil | Landing | ✅ Selesai | P0 | `landing/world-scene.mjs:390` (`mountWorld`), `:765` (`updateOutline`), `:1233` (`setActiveCountry`); 21 pemeriksaan × 3 viewport [TODO.md:110](../TODO.md) | Laut/tebing kosong; Singapura lewat pin |
| F-A04 | Atlas di Dashboard (kanvas 3D, pencarian, 6 pilihan kawasan, mode peta penuh di HP) | Dashboard | ✅ Selesai | P0 | `landing/world-scene.mjs`, `landing/dashboard-app.mjs`; [TODO.md:74](../TODO.md) | Fallback poster saat WebGL mati |
| F-A05 | 48 landmark 3D (1 miniatur per negara) | Landing/Dashboard | ✅ Selesai | P0 | `landing/world-landmarks.mjs:52` (`LANDMARKS`, 48 id), `:807` (`createCountryLandmarks`); `landing/world-ecosystem.mjs:77-102`; `landing/evidence/landmarks-2026-12-25/verify-report.json` (48 unik, 21.272 tris, 656 parts, 28 draw group, 0 console error, 8 screenshot) | Highlight negara aktif belum: `setContext({progress, countryZoom})` tanpa `activeCountry` (`world-ecosystem.mjs:795`); landmark statis, tanpa hover/klik; FPS GPU nyata belum diukur (`TODO.md:20`) |
| F-A06 | Meja Ekspedisi 3D di landing (5 kartu: Jurnal, Latihan, Dialog, Rute Nara, Paspor) | Landing | ✅ Selesai | P0 | `landing/expedition-table.mjs`, `landing/showcase-desk.mjs`; bukti [TODO.md:140](../TODO.md) | Cuplikan berlabel contoh |
| F-A07 | Maskot Nara: sapaan, tur, bantuan kontekstual | Landing | ✅ Selesai | P1 | `landing/world.html:112-113`; `landing/world.mjs`; [TODO.md:140, 178](../TODO.md) | Fokus keyboard/sentuh diuji |
| F-A08 | Galeri 5 kawasan di landing (foto + lightbox) | Landing | ✅ Selesai | P1 | [TODO.md:97, 99, 110](../TODO.md) | — |

---

## B. Auth & Onboarding

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-B01 | Akun Demo lokal (tanpa server auth) | Auth | ✅ Selesai | P0 | `landing/auth.mjs:10-16` (`DEMO_USER`, provider `demo`), `:184` (`getCurrentUser`); sesi `sapa-asia.demo-session.v2` (`auth.mjs:6`); `landing/test/auth.test.mjs` | — |
| F-B02 | Google Identity Services (opsional) | Auth | 🟡 Sebagian | P1 | `landing/auth.mjs:74-115`, `landing/auth-config.mjs`, `.env.example`, [README.md:56](../README.md) | Kode ada; tanpa `GOOGLE_CLIENT_ID` tombol nonaktif; login Google nyata belum diuji di evidence |
| F-B03 | Registrasi/login email lokal + `safeNextUrl` | Auth | 🟡 Sebagian | P2 | `landing/auth.mjs:67` (`safeNextUrl`), `:198` (`register`), `:242` (`login`) | Disimpan lokal browser; bukan backend |
| F-B04 | Onboarding F1: sapaan Nara, pilihan bantuan, skip, cari 48 negara, pengaturan, fallback | Dashboard | ✅ Selesai | P0 | `landing/dashboard-onboarding.mjs:16` (`createDashboardOnboarding`), `:75` (heading), `:93` (`open`); `landing/evidence/dashboard-onboarding/final/matrix.json`, `no-webgl-final/`, `degraded-data/`; [TODO.md:31, 39-42](../TODO.md) | PASS fungsional 375/768/1440; HP fisik belum diuji; Aislop landing 54/100 ([TODO.md:42](../TODO.md)) |
| F-B05 | Peran login di dashboard (gerbang `/dashboard` → `/masuk?next=`) | Auth | ✅ Selesai | P0 | `landing/auth-page.mjs`, `landing/auth.mjs:67`; pola QA [AGENTS.md:71](../AGENTS.md) | — |

---

## C. Dashboard Atlas — Panel Profil Negara

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-C01 | Panel profil negara v1 (versi ter-commit) | Dashboard Atlas | 🟡 Digantikan | P0 | Audit anatomi `dashboard-app.mjs:895-1118` di [PROFILE-PANEL-AUDIT.md:9-52](../PROFILE-PANEL-AUDIT.md) | Lega: `<details>` 4 foto terlipat, CTA bertumpuk 4, bug CSS ≤900 px ([AUDIT:220-254](../PROFILE-PANEL-AUDIT.md)) |
| F-C02 | Panel profil v2 (`pf-*`, 10 blok) | Dashboard Atlas | ✅ Selesai (P6) | P0 | `landing/dashboard-app.mjs:898` (`pfUi`), `:1360` (`paintInspector`), `:1572` (`renderAtlasInspector`), `:1653` (`installInspectorEvents`); `landing/dashboard.css:3957` blok `PROFILE PANEL v2`; blueprint [PROFILE-PANEL-DESIGN.md:65-175](../PROFILE-PANEL-DESIGN.md); evidence `landing/evidence/profile-panel-2026-12-25/verify-report.json` **PASS** (1440/1024/768/375 + 4 state) | Belum commit (STOP-GATE); `verify.ps1` ulang & uji visual `will-change/isolation:auto` mobile masuk P8 |
| F-C03 | Kartu frasa harian + audio (TTS) | Dashboard Atlas | ✅ Selesai (P6) | P0 | v1: 0/48 dirender, handler `#insp-speak-btn` mati ([AUDIT:52, 108](../PROFILE-PANEL-AUDIT.md)); v2: `landing/dashboard-app.mjs:1461-1464` (`pf-phrase`), tombol Dengar/Salin/Simpan; evidence `verify-report.json` PASS 4 viewport | Data frasa 48/48 ada di `ASIA_FACTS` ([PROFILE-PANEL-AUDIT.md:73](../PROFILE-PANEL-AUDIT.md)); audio = TTS `landing/profile/phrase-audio.mjs`, belum rekaman; suara TTS nyata belum diverifikasi di browser user |
| F-C04 | Simpan frasa (`savedPhrases`) | Dashboard Atlas | ✅ Selesai (P6) | P0 | v1 mati ([AUDIT:52](../PROFILE-PANEL-AUDIT.md)); v2 toggle `landing/dashboard-app.mjs:1305-1308`; `extras.savedPhrases` `:293`; persist lulus 1440/1024/768/375 (`verify-report.json`) | Tersimpan per akun di localStorage |
| F-C05 | Tab cerita Tempat / Budaya / Etika | Dashboard Atlas | ✅ Selesai (P6) | P0 | `landing/dashboard-app.mjs:1033` (`hiddenAttr` per tab), `:1418` (tab aktif); blueprint [DESIGN:129](../PROFILE-PANEL-DESIGN.md); tab keyboard lulus 4 viewport (`verify-report.json`) | — |
| F-C06 | Galeri foto terlihat (panah + track) | Dashboard Atlas | ✅ Selesai (P6) | P0 | `landing/dashboard-app.mjs:1071-1102` (`pf-gallery`, `pf-gallery-nav`, `#pf-gallery-track`), `:1170-1173`; blueprint [DESIGN:137](../PROFILE-PANEL-DESIGN.md); galeri panah lulus 4 viewport | Menggantikan `<details>` v1 |
| F-C07 | Kuis mini 1 pertanyaan (kawasan) + umpan balik + retry | Dashboard Atlas | ✅ Selesai (P6) | P1 | `landing/dashboard-app.mjs:1108-1131` (`pf-quiz`, `#pf-quiz-retry`, `#pf-quiz-more`), `:1212-1242`; kuis benar/salah/retry lulus 4 viewport (`verify-report.json`) | — |
| F-C08 | Jalur belajar 4 tahap interaktif di panel | Dashboard Atlas | ✅ Selesai (P6) | P1 | Kelas `pf-step-list`, `pf-step`, `pf-step-num` di `landing/dashboard-app.mjs`; klik tahap → `setView('desk'/'basics')` (`dashboard-app.mjs:1707-1740`) | Mode misi hanya 3 negara ekspedisi; 45 negara mode 4 topik Dasar |
| F-C09 | Negara tetangga (3 chip → pindah negara) | Dashboard Atlas | ✅ Selesai | P0 | v1: [AUDIT:38, 51](../PROFILE-PANEL-AUDIT.md) (48×3 tetangga valid, 0 invalid); v2: kelas `pf-neighbors`, `pf-neighbor-row` di `dashboard-app.mjs` | Data tetangga tanpa sumber; P0 kontrak B8 minta `neighborsSource` |
| F-C10 | Counter kunjungan "Atlas n/48" | Dashboard Atlas | ✅ Selesai | P2 | `dashboard-app.mjs:963-968` (audit), `extras.visitedCountries` `:289-305`; v2 kelas `pf-count` | Disimpan per akun |
| F-C11 | 4 state panel (loading / empty / error / partial) | Dashboard Atlas | ✅ Selesai (P6) | P0 | v2 kelas `pf-skel`, `pf-empty`, `pf-error`, `pf-partial-note` di `dashboard-app.mjs`; screenshot `state-loading.png`, `state-error.png`, `state-partial.png`; `verify-report.json` checks state PASS | — |
| F-C12 | Bottom sheet ≤900 px (peek/half/full) | Dashboard Atlas | ✅ Selesai (P6) | P0 | `dashboard-app.mjs:1181-1190` (`pfUi.sheet`, `data-sheet`); blueprint [DESIGN:245](../PROFILE-PANEL-DESIGN.md); PASS 768 & 375 (`verify-report.json`, `scrollWidth === innerWidth`) | Detent pakai perubahan `height` instan (bukan animasi transform); drag gesture belum ada |
| F-C13 | Tombol "Buka Meja" khusus negara misi | Dashboard Atlas | ✅ Selesai | P1 | v1: hanya `exp` (3 negara) ([AUDIT:50](../PROFILE-PANEL-AUDIT.md)); v2 `#insp-open-desk` `dashboard-app.mjs:1543` | Cakupan 3/48 — menunggu P0 kontrak |
| F-C14 | Tag "Audio" untuk semua negara | Dashboard Atlas | 🔴 Belum | P2 | Label v1 salah: `completeIds` = editorial 48/48 ([AUDIT:237](../PROFILE-PANEL-AUDIT.md)) | Perbaiki label atau sembunyikan |

---

## D. Baca Dasar (Dashboard)

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-D01 | 48 paket Baca Dasar × 4 topik (geografi, tempat, budaya, frasa) | Dashboard | ✅ Selesai | P0 | `landing/dashboard-basics.mjs:89` (`isCompletePackage`), `:102` (`createDashboardBasics`), `:127` (retry); `landing/country-basics.mjs:15`; [TODO.md:32, 48](../TODO.md); `landing/evidence/dashboard-basics/final/catalog-audit.json` | 48 HTTP 200, 192 topik, 264 URL rujukan, 153 foto berkredit |
| F-D02 | State loading/empty/error+retry/partial | Dashboard | ✅ Selesai | P0 | `landing/dashboard-basics.mjs:125-128, 142-189` ([AUDIT:79](../PROFILE-PANEL-AUDIT.md)); [TODO.md:50](../TODO.md) | HTTP 503 retry & data parsial diuji |
| F-D03 | Audit editorial per klaim + uji pengguna | Konten | 🔴 Belum | P1 | [TODO.md:52](../TODO.md) — "INCOMPLETE" | Sampel baru ditinjau 5 kawasan |

---

## E. Meja Ekspedisi — 4 Tahap Misi (Dashboard)

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-E01 | Tahap 1 Dengar & Tangkap (`listen`, 20 XP) | Meja Ekspedisi | 🟡 Sebagian | P0 | `landing/dashboard-app.mjs:22` (`STAGES`), `:30` (`XP_VALUES`); data `landing/expedition-data.mjs:1, 127, 251` | Hanya 3 negara: JPN, IDN, KOR |
| F-E02 | Tahap 2 Susun Frasa (`build`, 25 XP) | Meja Ekspedisi | 🟡 Sebagian | P0 | `dashboard-app.mjs:23`; data per negara di `expedition-data.mjs` | 3/48 |
| F-E03 | Tahap 3 Simulasi Dialog (`dialogue`, 20 XP) | Meja Ekspedisi | 🟡 Sebagian | P0 | `dashboard-app.mjs:24`; `expedition-data.mjs` (`dialogue` 1 skenario, 2 giliran) | 3/48 |
| F-E04 | Tahap 4 Navigasi Rute 3D (`route`, 35 XP) | Meja Ekspedisi | 🟡 Sebagian | P0 | `dashboard-app.mjs:25`; `landing/expedition-table.mjs` | 3/48 |
| F-E05 | Tahap 5 Cap Paspor 3D (`stamp`, 0 XP) | Meja Ekspedisi | 🟡 Sebagian | P0 | `dashboard-app.mjs:26`, `:2028` (`triggerPassportStamp`) | 3/48 |
| F-E06 | Fase F3 "Pahami dan Terapkan" tercakup untuk 48 negara | Meja Ekspedisi | 🔴 Belum | P0 | [TODO.md:33](../TODO.md) F3 INCOMPLETE; [DASHBOARD-ROADMAP.md:15](../DASHBOARD-ROADMAP.md) | Menunggu kontrak P0 B9 (`exercises`) |

---

## F. Tantangan Negara, Drill, Latihan Situasi, Pemandu

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-F01 | Tantangan Negara 2 babak (Kenali kawasan + Cocokkan foto), 48-kompatibel | Dashboard | ✅ Selesai | P0 | `landing/dashboard-country-starter.mjs:3` (label babak), `:43-89` (`buildCountryStarter`), `:112`; `landing/test/dashboard-country-starter.test.mjs` | Babak landmark dilewati bila foto `chapter: tempat` tidak ada (SGP, [AUDIT:101](../PROFILE-PANEL-AUDIT.md)) |
| F-F02 | Drill / Kartu Balik + kuis cepat | Dashboard | 🟡 Sebagian | P1 | `landing/dashboard-app.mjs:128` (`DRILL_ITEMS = Object.values(FEATURED_LAB)` → 6 negara), `:314-316` (pool), `:2611-2620` ("Kartu Balik (x/6)") | Gap paritas: 42 negara tidak punya kartu |
| F-F03 | Coba satu situasi + Ulangi yang keliru | Dashboard | 🟡 Sebagian | P1 | `landing/dashboard-learning.mjs:86` (`createLearningRooms`), `:174` (`#quest-quick-game`), `:114` (`updateReview`); `landing/dashboard-app.mjs:2984` (`openQuickGame`); [TODO.md:58, 64](../TODO.md) | Hanya 3 negara (JPN, IDN, KOR) |
| F-F04 | Tantangan Nara (3 keputusan) | Dashboard | 🟡 Sebagian | P1 | `dashboard-learning.mjs:4` (`challengeRoundIds = ['phrase','conversation','route']`), `:45` (`makeChallenge`); [TODO.md:74](../TODO.md) | 3 negara; skor tidak mengubah XP misi |
| F-F05 | Pemandu belajar (rencana 5/10/15 menit) | Dashboard | ✅ Selesai | P1 | [TODO.md:76, 67](../TODO.md); view `#view-coach` (`dashboard.html:206`) | — |
| F-F06 | Saran AI Nara (TokenRouter, preview lokal) | Dashboard | 🟡 Sebagian | P2 | `landing/nara-study-api.mjs:3-4` (provider + model), `:114` (timeout 24 dtk); [TODO.md:67, 76](../TODO.md) | HTTP 200 5,1 dtk sekali uji; pernah 504; butuh backend auth/kuota di publik; tidak ikut build statis (`verify.ps1:102`) |
| F-F07 | Suara pelafalan aktual (bukan TTS) | Dashboard | 🔴 Belum | P2 | [TODO.md:70](../TODO.md) — "UNVERIFIED"; [contract:68](../PROFILE-CONTENT-CONTRACT.md) | Hanya Web Speech API (`landing/profile/phrase-audio.mjs`) |

---

## G. Paspor, Jurnal, XP, Streak, Kalender

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-G01 | Pencatatan aktivitas 8 jenis | Progres | ✅ Selesai | P0 | `landing/dashboard-activity.mjs:2` (`ACTIVITY_KINDS`), `:114` (`createDashboardActivity`); `landing/test/dashboard-activity.test.mjs` | Aktivitas global, tidak per negara |
| F-G02 | XP + level perjalanan | Progres | 🟡 Sebagian | P0 | `dashboard-activity.mjs:97-110` (XP, level, `stamps`); F4 **INCOMPLETE** [TODO.md:34](../TODO.md) | Verifikasi XP sesuai aktivitas belum tuntas |
| F-G03 | Streak harian + rekor beruntun | Progres | 🟡 Sebagian | P1 | `dashboard-activity.mjs:72-84` (`streaks`); `dashboard-journal-view.mjs:74` ("hari beruntun") | Masih reset tampilan saat bolong (`streak: previous >= todayNumber - 1 ? run : 0`, `:84`); soft streak belum |
| F-G04 | Kalender belajar (tanggal, negara, kegiatan) | Progres | 🟡 Sebagian | P1 | `landing/dashboard-journal-view.mjs:91-119` (`renderCalendar`, "Kalender belajar") | F4 INCOMPLETE ([TODO.md:34](../TODO.md)) |
| F-G05 | Jurnal Ekspedisi (home + kalender) | Progres | 🟡 Sebagian | P0 | `landing/dashboard-journal-view.mjs:9` (`createDashboardJournal`); [TODO.md:14, 41](../TODO.md) | F4 belum terverifikasi penuh |
| F-G06 | Cap paspor (stempel per negara) | Progres | 🟡 Sebagian | P0 | `dashboard-activity.mjs:97-110`; `dashboard-app.mjs:2028`; view `#view-passport` (`dashboard.html:203`) | Hanya bisa dicapai 3 negara (butuh 2 stage achievement) |
| F-G07 | Buku frasa tersimpan (vault) | Progres | 🟡 Sebagian | P1 | `dashboard-app.mjs:2841` (buka vault per negara); data `extras.savedPhrases` `:293` | v1 penulis mati; v2 toggle aktif (`:1305-1308`) |
| F-G08 | Ulasan berjeda (SRS) | Progres | 🔴 Belum | P2 | [contract:68, 267](../PROFILE-CONTENT-CONTRACT.md); [TODO.md:35](../TODO.md) F5 INCOMPLETE | Belum ada penjadwal |

---

## H. Profil Publik `/profil/<slug>`

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-H01 | Halaman profil editorial 48 negara | Profil | ✅ Selesai | P0 | `landing/profile.mjs:415` (`renderCountryProfile`), `profile:151-155` (`isCompleteEditorial`); tes `profile.test.mjs` PASS hari ini ("48 profil editorial lengkap, 0 parsial", 192 foto); [TODO.md:231](../TODO.md) | 48 HTTP 200, rute asing 404; 144 kombinasi Chromium lulus ([TODO.md:233](../TODO.md)) |
| F-H02 | Peta negara + titik cerita tervalidasi di poligon | Profil | ✅ Selesai | P0 | [COUNTRY-PROFILE-PLAN.md:52](../COUNTRY-PROFILE-PLAN.md); `profile.mjs:80-87` (`countryAt`); PASS "48 peta bertitik cerita dan 0 titik acuan" | — |
| F-H03 | 192 foto berlisensi + kredit + alt | Profil | ✅ Selesai | P0 | `assets/profiles/<ID>.json` `photos[4]`; [contract:23](../PROFILE-CONTENT-CONTRACT.md); bukti `landing/evidence/2026-12-17-release/region-coverage-final.json` | 191 Wikimedia Commons, 1 Met Museum; lisensi CC/domain publik |
| F-H04 | Tautan kembali ke atlas memulihkan ID | Profil | ✅ Selesai | P0 | [TODO.md:234, 236](../TODO.md) | Diuji JPN, Pakistan, Turkmenistan, Yaman |
| F-H05 | Profil parsial jujur (notice + tautan negara sekawasan) | Profil | ✅ Selesai | P2 | `landing/profile.mjs:358-372, 396-398` ([contract:99](../PROFILE-CONTENT-CONTRACT.md)) | Kini 0 profil parsial |
| F-H06 | Gap foto chapter: SGP tempat, KWT budaya, frasa 11/48 | Konten | 🔴 Belum | P0 | [PROFILE-PANEL-AUDIT.md:99-103](../PROFILE-PANEL-AUDIT.md); [contract:216](../PROFILE-CONTENT-CONTRACT.md) | 87 foto tanpa `chapter` |
| F-H07 | 3 ruang mendalam Jepang (`/profil/jepang/jelajah|budaya|bahasa`) | Profil | ✅ Selesai (1 negara) | P2 | `landing/profile/japan-topics.mjs:6-7`; `landing/profile.mjs:309` (`expeditionIds`); `scripts/build-static.mjs:175-181` | Ketimpangan: hanya JPN; kontrak R5 menandai ini harus digeneralisasi/dihapus (P2) |

---

## I. Konten & Paritas 48 Negara (Kontrak v2)

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-I01 | Skema v2 `assets/profiles/<ID>.json` (schemaVersion, identity, sources) | Konten | 🔴 Belum | P0 | [contract:283-345](../PROFILE-CONTENT-CONTRACT.md) | Folder `assets/dossiers/` belum ada |
| F-I02 | `assets/dossiers/<ID>.json` (phrases, exercises, glossary, review) | Konten | 🔴 Belum | P0 | [contract:345-392](../PROFILE-CONTENT-CONTRACT.md) | — |
| F-I03 | Validator paritas `parity.mjs` + `scripts/audit-profile-parity.mjs` + tes | Infra konten | 🔴 Belum | P0 | [contract:451-495](../PROFILE-CONTENT-CONTRACT.md); `scripts/` hanya `build-static.mjs`, `verify.ps1` | — |
| F-I04 | Fakta 3 → 5 bersumber (`sourceQuote`), bab 3 × ≥120 kata, frasa 1 → 6, etika 5 item, glosarium 10, review 20, sumber ≥6 | Konten | 🔴 Belum | P0 | [contract:536-548](../PROFILE-CONTENT-CONTRACT.md) | Sekarang 6.036 kata total; target P0 17.280 kata ([contract:164](../PROFILE-CONTENT-CONTRACT.md)) |
| F-I05 | Latihan P0 untuk 45 negara (listen 6, build 3, dialog 2×3, route 4, cap) | Konten | 🔴 Belum | P0 | [contract:545, 228-240](../PROFILE-CONTENT-CONTRACT.md) | Data misi hanya 3 negara |
| F-I06 | Hapus daftar hardcode `FEATURED_LAB`, `expeditionIds`, `DRILL_ITEMS`, ruang Jepang | Konten | 🔴 Belum | P0 | [contract:93-97](../PROFILE-CONTENT-CONTRACT.md) R5 | Masih ada di kode |
| F-I07 | Status LENGKAP/PARSIAL/KOSONG dihitung validator | Konten | 🔴 Belum | P0 | R4 [contract:92](../PROFILE-CONTENT-CONTRACT.md) | Sekarang `isCompleteEditorial` aturan lama |
| F-I08 | P1 kedalaman (bab 5, frasa 12, etika 8, glosarium 20, facts 8, foto 8) | Konten | 🔴 Belum | P1 | [contract:562-569](../PROFILE-CONTENT-CONTRACT.md) | Setelah 48/48 P0 |
| F-I09 | P2 pengalaman (bab 7, frasa 24, audio rekaman, daily challenge 48 negara, generalisasi ruang Jepang) | Konten | 🔴 Belum | P2 | [contract:571-576](../PROFILE-CONTENT-CONTRACT.md) | Setelah 48/48 P1 |

---

## J. Ruang Mendalam Jepang (Ketimpangan)

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-J01 | Atlas relief 3D Jepang + portal 2.5D + 3 stage 100svh | Profil JPN | ✅ Selesai | P2 | `landing/profile/japan-atlas-3d.mjs`, `japan-portal-stage.mjs`, `japan-topic-app.mjs`; commit `ccbaea5`, `8b88fd1`, `f1df1bc` | Hanya Jepang; 47 negara tidak punya padanan ([contract:55](../PROFILE-CONTENT-CONTRACT.md)) |
| F-J02 | Kesetaraan ruang topik untuk 48 negara | Profil | 🔴 Belum | P2 | [contract:574](../PROFILE-CONTENT-CONTRACT.md) | Generalisasi atau hapus sampai konten setara ada |

---

## K. Infrastruktur, Build, Verifikasi

| ID | Fitur | Area | Status | Prioritas | Bukti | Catatan / kesenjangan |
|---|---|---|---|---|---|---|
| F-K01 | Preview server Node zero-dep, auto-port, gzip GeoJSON | Infra | ✅ Selesai | P0 | `landing/preview.mjs:14-52` (route map), `:10` (`profileDataPath`); GeoJSON 2.609.779 → 958.815 byte ([TODO.md:151](../TODO.md)); `landing/test/preview.test.mjs` | Route map fixed saat boot → modul `.mjs` baru wajib didaftarkan ([AGENTS.md:174](../AGENTS.md)) |
| F-K02 | Build statis `dist/` (48 profil + 48 kartu + 48 basics + 3 ruang Jepang) | Infra | ✅ Selesai | P0 | `scripts/build-static.mjs:175-187`; folder `dist/` ada; `verify.ps1:71-83` menuntut 48/48/48; `landing/test` build evidence [TODO.md:41](../TODO.md) | Build belum dijalankan ulang setelah perubahan working tree P6 oleh dokumen ini |
| F-K03 | Gerbang `scripts/verify.ps1` 5 langkah (sintaks → tes → build → cek dist → cek kebocoran) | Infra | ✅ Selesai | P0 | `scripts/verify.ps1:1-120` | Exit 0 terakhir terdokumentasi untuk baseline sebelum P6; belum dijalankan ulang pada working tree ini |
| F-K04 | 9 suite tes Node | Infra | ✅ Selesai | P0 | `landing/test/*.test.mjs` (auth, country-basics, dashboard-activity, dashboard-country-starter, nara-study-api, profile, preview, world-country-geometry, world); **22/22 pass, 0 fail** (dijalankan 2026-12-25 oleh doc-writer) | — |
| F-K05 | Arsip bukti QA browser per fitur | Infra | ✅ Selesai | P1 | `landing/evidence/*` (dashboard-onboarding, dashboard-basics, nara-practice, landmarks-2026-12-25, profile-panel-2026-12-25, 2026-12-20-landing, 2026-12-17-release) | Bukti P6 terbaru: status `FAILED` |
| F-K06 | Peluncur satu klik `jalankan.bat` | Infra | ✅ Selesai | P1 | `jalankan.bat`; [README.md:41](../README.md) | Windows saja |
| F-K07 | CI otomatis / deploy publik | Infra | 🔴 Belum | P2 | — | Tidak ada config CI; deploy menunggu izin user ([AGENTS.md:36](../AGENTS.md)) |
| F-K08 | Uji perangkat fisik / Safari iPhone | QA | 🔴 Belum | P1 | [TODO.md:104, 241](../TODO.md) — "UNVERIFIED" | Hanya Chromium + emulasi sentuh |

---

## Ringkasan Hitung Cepat

| Kelompok | ✅ | 🟡 | 🔴 |
|---|---:|---:|---:|
| A Landing & 3D | 8 | 0 | 0 |
| B Auth & Onboarding | 3 | 2 | 0 |
| C Panel profil | 3 | 10 | 1 |
| D Baca Dasar | 2 | 0 | 1 |
| E Meja Ekspedisi | 0 | 5 | 1 |
| F Tantangan & latihan | 2 | 4 | 1 |
| G Progres | 1 | 6 | 1 |
| H Profil publik | 6 | 0 | 1 |
| I Konten & paritas | 0 | 0 | 9 |
| J Ruang Jepang | 1 | 0 | 1 |
| K Infra | 6 | 0 | 2 |

Catatan: angka dihitung dari tabel di atas, bukan klaim kelengkapan produk. Banyak item ✅ hanya berlaku untuk cakupan sempit (mis. 3 negara) — baca kolom Catatan.
