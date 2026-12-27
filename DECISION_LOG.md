# DECISION_LOG — Sapa Asia

Keputusan arsitektur/produk/desain yang sudah diambil, dengan tanggal, alasan, dan bukti. Tanggal diambil dari git log (`git log --oneline`) dan mtime dokumen. Hanya keputusan yang ada buktinya.

---

## Ringkasan

| ID | Tanggal | Area | Keputusan |
|---|---|---|---|
| D-01 | 2026-12-03 | Landing | Landing 3D Three.js lokal, tanpa dependency npm |
| D-02 | 2026-12-17 | Data | 48 profil editorial di `assets/profiles/<ID>.json` sebagai sumber kebenaran |
| D-03 | 2026-12-17 | Auth | Akun Demo + akun lokal + Google Identity opsional; sesi di browser |
| D-04 | 2026-12-17 | Repo | Peluncur `jalankan.bat` + repo publik, plain git (tanpa LFS) |
| D-05 | 2026-12-19 | Desain | Palet botanical green-white + satu aksen amber, 2 act (langit → meja) |
| D-06 | 2026-12-19 | 3D | Living ecosystem diorama: kapal, awan, rute, landmark low-poly |
| D-07 | 2026-12-18/19 | Dashboard | Atlas 3D sebagai command deck + inspector panel negara |
| D-08 | 2026-12-23 | Produk | Satu situasi + ulangi yang keliru (bukan kuis panjang) |
| D-09 | 2026-12-24 | Produk | Jelajah bebas: 48 negara terbuka, tahap belajar per topik, acuan UDL |
| D-10 | 2026-12-24 | Build | Zero npm deps; build statis `dist/` + gate `scripts/verify.ps1` |
| D-11 | 2026-12-25 | Data | Panel baca `/data` (kartu) + `/basics` (4 topik) terpisah |
| D-12 | 2026-12-25 | 3D | 48 landmark prosedural, di-merge per material (28 draw group) |
| D-13 | 2026-12-25 | Panel | Panel v2: 10 blok, bottom sheet ≤900px, 4 state, event delegation |
| D-14 | 2026-12-25 | Konten | Kontrak v2 dua file: `assets/profiles/<ID>.json` + `assets/dossiers/<ID>.json` |
| D-15 | 2026-12-25 | Dokumen | Dokumen kanonik di `docs/` + memori repo di root |
| D-16 | 2026-12-25 | Konten & Data | Paritas penuh 48/48 profil v2 + dossier + Meja Ekspedisi 3D/Latihan/Paspor dinamis 48 negara |
| D-17 | 2026-12-25 | Dashboard UI & 3D | Overhaul Dashboard anti-void (Home, Basics, Panel v2 4-tab, Practice/Passport 2-kolom), Focus Ring 3D, HUD mobile 44px |
| D-18 | 2026-12-26 | Dashboard, 3D & Mutu | P10: modularisasi Dashboard (7 modul), 48 landmark biome-blended, Bacaan Dasar editorial asimetris + sticky rail |
| D-19 | 2026-12-26 | Mutu Kode & CSS | P11: eliminasi penuh `function-too-long`, `too-many-params`, `empty-function`, & dead CSS (`aislop_scan` repo `92/100`, `ai-slop-indicator: 0`) |
| D-20 | 2026-12-26 | Integrasi Dashboard | P12: integrasi penuh `origin/main@771c44f` (Ruang Bahasa, Meja Ekspedisi Arsip, Quest 48 negara, Atlas 2D mobile, Tur Nara, Langit Pagi/Malam + Celestial + Holiday, Dark Mode) dipadukan dengan P6–P11 (48/48 paritas, 48 biome landmarks, Panel Profil v2, Bacaan Dasar P10) + hardening security/port/slop |
| D-21 | 2026-12-26 | Dashboard & Meja 3D | P13: tekstur 3D dinamis 48 negara (`desk-textures.mjs`), Navbar Botanical Emerald 4-Tahap + Mobile Dock, & Nara ekspresif (`nara-companion.mjs`) |
| D-22 | 2026-12-26 | Landing & 3D World | P14–P15: pesawat ekspedisi 3D bebas-jelajah 12 hub Asia + kontrail ganda, proporsi 48 landmark harmonis anti-ditimpa, eliminasi titik emas/cokelat, & redesign editorial `#permukaan` + `#tujuan` + `#perjalanan` + `#mulai` |
| D-25 | 2026-12-27 | Mini-Game 3D | Pulau Festival 3D full-screen (Blender 5.2 + 4 pack KayKit CC0 `festival-island.glb`, 2 walk-in halls, pohon organik 5 spesies, GLSL ocean & overcast snow sky, 3D grass/snowdrifts, menu Paused + Graphics draft/Apply tirai awan, default `Sedang/Otomatis/1K`, behind-camera culling) — detail di `AGY-HANDOFF-MINIGAME.md` |

---

## Detail keputusan

### D-01 · 2026-12-03 · Landing 3D tanpa dependency
- **Keputusan**: landing memakai Three.js yang di-vendor lokal (`landing/vendor/three.module.js`, `three.core.js`, `basis/`) dan ESM murni; tanpa `npm install`.
- **Alasan**: jalan offline, reproducible, tanpa supply-chain.
- **Bukti**: `README.md:3`, `README.md:20-21`; `landing/preview.mjs:66-70`; commit `924dc17` (2026-12-13), `LANDING-PLAN.md`.

### D-02 · 2026-12-17 · `assets/profiles/<ID>.json` = sumber editorial
- **Keputusan**: satu file per negara ISO3 (`id, summary, location, facts, sections, photos`) jadi satu-satunya input SSR profil dan paket Dasar.
- **Alasan**: validasi terpusat (URL https, path foto, koordinat di poligon negara), bisa direview per negara.
- **Bukti**: `landing/profile.mjs:8` (`editorialUrl = ../assets/profiles/`), `:117-149`, `:415-434`; commit `b811763` (2026-12-17 "Lengkapi 48 profil negara Sapa Asia"); probe 48 file.
- **Konsekuensi**: `renderCountryCard` sengaja ramping (`profile.mjs:169-180`) — bakal dilengkapi via `/basics` (lihat D-11).

### D-03 · 2026-12-17 · Auth demo + lokal + Google opsional
- **Keputusan**: aplikasi jalan penuh tanpa `.env`. Akun Demo disimpan di `sessionStorage`; akun lokal (email+sandi, hash SHA-256) di `localStorage`; Google Identity Services hanya bila `GOOGLE_CLIENT_ID` diisi (meta tag disuntik server/build).
- **Alasan**: pengguna/juri bisa langsung mencoba; Google tidak wajib; `.env` tidak bocor ke `dist/`.
- **Bukti**: `landing/auth.mjs:3-7`, `:334-339`, `:115-153`; `landing/preview.mjs:122-140`, `:276-281`; `README.md:50-59`; commit `ff705ca` (2026-12-17); `verify.ps1:99-122`.

### D-04 · 2026-12-17 · `jalankan.bat` + plain git
- **Keputusan**: Windows launcher satu klik (`jalankan.bat`) yang menyalakan `node landing\preview.mjs`, membaca URL dari stdout, membuka Chrome, dan menunggu proses server. Git biasa tanpa Git LFS; `.gitattributes` menetapkan `eol=lf` default dan `eol=crlf` untuk `*.ps1`, `*.cmd`, `*.bat`; file biner (=png,jpg,webp,glb,wasm,…) ditandai `binary`.
- **Alasan**: pengguna Windows non-teknis bisa jalan; `.bat` butuh CRLF.
- **Bukti**: `jalankan.bat`; `.gitattributes:1-19`; commit `6c181c8` (2026-12-17); `README.md:28,41`.

### D-05 · 2026-12-19 · Palet botanical + amber, 2 act
- **Keputusan**: Light Botanical Cartographic Editorial. 3 warna inti (daylight `#f5f9f6`/`#dceae3`/`#c6ddd4`; deep forest `#122922`/`#172e27`; paper `#faf4e4`) + 1 aksen amber (`#ebad57` dsb). Act 1 langit–Himalaya–atlas, Act 2 Meja Ekspedisi gelap. Tipografi Instrument Serif + DM Sans. Glass hanya `.site-header`. Semua animasi mati di `prefers-reduced-motion`.
- **Alasan**: kontras AA terverifikasi (`contrast-check.py`), identitas kartografi editorial; menghindari gradient ungu-biru.
- **Bukti**: `DESIGN.md:5-44` (mtime 2026-12-19 13:33). Audit desain panel menunjuk antislop v4.1.4 (`PROFILE-PANEL-DESIGN.md:8`).

### D-06 · 2026-12-19 · Living 3D ecosystem
- **Keputusan**: adegan 3D berisi ekosistem hidup (kapal, awan, burung, balon, pip rute, kompas/graticule) di orbit/zoom terbatas, dengan mode Clean View.
- **Alasan**: atlas tidak statis; gerak halus; tetap satu scene.
- **Bukti**: commit `05d1216` (2026-12-19); `landing/world-ecosystem.mjs:32`; `landing/world-scene.mjs:390`, `:1233-1267`; merge `9b572a2` (2026-12-21).

### D-07 · 2026-12-18 s/d 2026-12-19 · Dashboard = 3D Asia map command deck
- **Keputusan**: dashboard memakai ulang atlas 3D (`world-scene.mjs`) sebagai view utama; panel kanan `#atlas-inspector` menampilkan negara terpilih atau mission dock; view dipisah per `[data-view-panel]` (`home, calendar, discover, basics, atlas, desk, practice, quests, game, coach, passport`).
- **Alasan**: satu sumber peta, navigasi konsisten; drawing panel terpisah per negara.
- **Bukti**: commit `f02481f` (2026-12-18), `723274f` (2026-12-19); `landing/dashboard.html:11,70,105,124,202-206`; `landing/dashboard-app.mjs:334-346`.

### D-08 · 2026-12-23 · Latihan satu situasi + ulangi yang keliru
- **Keputusan**: "Coba satu situasi" (dialog 1 keputusan, umpan balik langsung, audio opsional) dan "Ulangi yang keliru" (catatan salah per akun+negara di browser, benar menghapus catatan). Tantangan 3 soal terpisah; tidak mengubah XP misi.
- **Alasan**: satu tindakan yang bisa dicoba, umpan balik segera, pengulangan dari kesalahan (rujukan IES/Duolingo di TODO).
- **Bukti**: commit `21edee5` (2026-12-23); `TODO.md:56-70`; `landing/dashboard-learning.mjs:86`; evidence `landing/evidence/nara-practice/release/matrix.json`.

### D-09 · 2026-12-24 · Produk: jelajah bebas, per topik, UDL
- **Keputusan**: semua 48 negara terbuka sejak masuk; tahap belajar berlaku per topik; onboarding hanya mengatur saran/petunjuk (mode panduan), bukan mengunci; tidak ada urutan negara wajib; progres/XP/hari belajar dicatat terpisah; cap negara mengakui tujuan belajar yang tuntas.
- **Alasan**: menurunkan hambatan mulai; otonomi pilihan (UDL — CAST choice/autonomy & prior knowledge).
- **Bukti**: `DASHBOARD-PRD.md:5-9,21-32` (mtime 2026-12-24 14:18), tautan UDL di bagian akhir; `DASHBOARD-ROADMAP.md:3,15-23`; commit `cd48039` (2026-12-24) dan `6ba804e` (F1 onboarding + F2 basics).

### D-10 · 2026-12-24 · Build statis + gate rilis
- **Keputusan**: `node scripts/build-static.mjs` menghasilkan `dist/` (48 profil HTML, 48 kartu JSON, 48 basics, index, 3 ruang Jepang, 404, redirect root). `scripts/verify.ps1` 5 langkah: Node → `node --check` → `node --test` → build → cek dist + impor relatif + batas keamanan (tanpa `.env`/`nara-study-api.mjs`/nilai API key). Zero npm deps tetap dipertahankan.
- **Alasan**: satu perintah gate exit 0; deploy statis murni.
- **Bukti**: commit `f15f510` (2026-12-24); `scripts/build-static.mjs:83-188`; `scripts/verify.ps1:7-129`; `README.md:61-79`.

### D-11 · 2026-12-25 · Pemisahan `/data` (kartu) vs `/basics` (4 topik)
- **Keputusan**: `renderCountryCard` tetap mengirim `{id, summary, photo, photos, complete}`; materi bacaan lengkap dikirim `renderCountryBasics` (subjects geografi/tempat/budaya/frasa, facts, phrase, location, revision). Panel v2 memanggil keduanya paralel + cache (`cardCache`, `basicsCache`) dan guard token.
- **Alasan**: kartu tetap ringan; data dasar sudah punya kontrak stabil (`version:1`, `revision` sha256); menghindari payload besar di `/data`.
- **Bukti**: `landing/profile.mjs:169-186`; `landing/country-basics.mjs:15-55`; `landing/dashboard-app.mjs:934-964`, `:1647`; `PROFILE-PANEL-DESIGN.md:611-655`, `§10.6 :657-667`.

### D-12 · 2026-12-25 · 48 landmark prosedural merged per material
- **Keputusan**: satu miniatur ikonik per negara (registry `LANDMARKS` 48, koordinat landmark nyata), geometri primitif di-merge per material menjadi 28 Mesh (drawGroups). `window.__sapaLandmarks` diekspos untuk inspeksi. Plinth + builder per entri.
- **Alasan**: 48 negara tanpa 48 draw call/material; low-poly hemat; bisa diperiksa lewat probe.
- **Bukti**: `landing/world-landmarks.mjs:52`, `:807-945`; `landing/world-ecosystem.mjs:80-102`; evidence `landing/evidence/landmarks-2026-12-25/verify-report.json` (`count 48`, `triangles 21272`, `parts 656`, `drawGroups 28`); `TODO.md:13`.

### D-13 · 2026-12-25 · Blueprint panel v2
- **Keputusan**: IA 10 blok (rail → hero+caption → lead → strip 4 fakta → kartu frasa → tab Tempat/Budaya/Etika → galeri terlihat → kuis 1 pertanyaan → jalur belajar 4 tahap/4 topik → tetangga → footer sticky). ≤900px jadi bottom sheet 3 detent (peek/half/full). 4 state wajib (loading/error/partial/ready). Event delegation satu listener di `#atlas-inspector`; tanpa `transition: all`; animasi hanya di `prefers-reduced-motion: no-preference`.
- **Alasan**: panel v1 dinilai berongga (audit), CTA bertumpuk, foto terlipat, tidak punya state error.
- **Bukti**: `PROFILE-PANEL-DESIGN.md:65-165,245-281,290-336,657-667`; implementasi working tree `landing/dashboard-app.mjs:898-1755`, `landing/dashboard.css:3957+`; `TODO.md:11`.

### D-14 · 2026-12-25 · Kontrak konten v2 dua file
- **Keputusan**: `assets/profiles/<ID>.json` (`schemaVersion: 2`, aditif: identity/facts/sections/photos/neighbors/sources) + `assets/dossiers/<ID>.json` baru (phrases/etiquette/glossary/exercises/review/sources). Validator tunggal `landing/profile/parity.mjs` (belum dibuat) + audit `scripts/audit-profile-parity.mjs` (belum dibuat); skor paritas = min per blok; P0 = 48/48 sebelum P1.
- **Alasan**: tes lama (`country-basics.test.mjs`, `profile.test.mjs`) tetap membaca field lama; muatan belajar 25–60 KB/negara tidak membebani SSR/revisi basics.
- **Bukti**: `PROFILE-CONTENT-CONTRACT.md:283-296,430-445,449-492,530-580`; `TODO.md:10`.

### D-15 · 2026-12-25 · Dokumen kanonik + memori repo
- **Keputusan**: ringkasan kanonik di `docs/` (`PRD, ROADMAP, FEATURES, ARCHITECTURE, WORKFLOW, QA-VERIFICATION, IMPLEMENTATION-PLAN, GLOSSARY`, indeks `docs/README.md`), detail/historis tetap di root (`PLAN.md`, `DASHBOARD-*.md`, `PROFILE-*.md`); memori repo di root: `KNOWN-ISSUES.md`, `DECISION_LOG.md`, `ENGINEERING-LESSONS.md`, `REJECTED-APPROACHES.md`; `AGENTS.md` jadi kontrak kerja agent.
- **Alasan**: satu titik masuk, hindari drift; tiap perubahan status → update `TODO.md` + `FEATURES.md`; keputusan baru → `DECISION_LOG.md`.
- **Bukti**: `docs/README.md:5-56`; `AGENTS.md` (mtime 2026-12-25 12:45); `TODO.md` (12:46).

### D-16 · 2026-12-25 · Paritas penuh 48/48 + Ekspedisi/Latihan/Paspor dinamis 48 negara
- **Keputusan**: melengkapi seluruh 48 `assets/profiles/<ID>.json` (v2) + 48 `assets/dossiers/<ID>.json` (v1) dengan sumber institusional non-Wikipedia/non-CIA Factbook dan 192 foto WebP >= 960px berlisensi CC/PD; menghapus daftar hardcoded `FEATURED_LAB`, `DRILL_ITEMS`, dan `expeditionIds`; menambahkan `buildExpeditionFromDossier` di `landing/expedition-data.mjs` agar 48 negara setara di Panel Profil v2, Meja Ekspedisi 3D, Latihan Kilat 48 Bahasa, dan Paspor 48 Negara.
- **Alasan**: memenuhi Hukum Kesetaraan `PROFILE-CONTENT-CONTRACT.md` (AC-04) sehingga tidak ada lagi ketimpangan 3/6/48 negara.
- **Bukti**: `node scripts/audit-profile-parity.mjs` → exit 0 (`LENGKAP 48 · PARSIAL 0 · KOSONG 0 · parityScore 1.0000`); `scripts/verify.ps1` exit 0 (`43/43` tes, `dossier: 48/48` di `dist/`).

### D-17 · 2026-12-25 · Overhaul visual Dashboard anti-void + Focus Ring 3D + HUD mobile 44px
- **Keputusan**: menyingkirkan seluruh area kosong dan tampilan datar di Dashboard sembari mempertahankan palet `DESIGN.md` (`#143027`, `#faf4e4`, `#ebad54`, Instrument Serif + DM Sans): Home hero full-bleed + Frasa Harian ber-audio + Discovery Rail 48 negara + cakupan 5 kawasan; Bacaan Dasar dengan hero-meta 3 fakta + sticky numbered TOC + tombol audio/salin; Panel v2 dengan 8-phrase switcher + 4 tab (Tempat/Budaya/Etika Do-Don't/Glosarium); Latihan Kilat & Paspor 2-kolom seimbang; Focus Ring + Pulse Ring amber 3D pada landmark aktif (`world-landmarks.mjs`); collapse HUD Atlas mobile 375px dari ~180px menjadi 44px horizontal; pembersihan ~544 baris dead CSS v1.
- **Alasan**: memperbaiki ruang kosong parah di Home/Basics/Practice/Passport/375px Atlas dan menjaga skor anti-slop 0.
- **Bukti**: `uislop_scan = 0` (`dashboard.html` & `dashboard.css`); Playwright Chromium 14/14 checks PASS across 375/768/1024/1440 (19 screenshot diverifikasi visual, 0 console error, 0 overflow, 0 broken image).

### D-18 · 2026-12-26 · P10 · Modularisasi Dashboard, Biome-Blended 3D Landmarks, dan Editorial Asimetris Bacaan Dasar
- **Keputusan**:
  1. Memecah `landing/dashboard-app.mjs` (4.104 baris) menjadi koordinator + 7 modul fokus (`dashboard-prefs`, `dashboard-profile-drawer`, `dashboard-practice`, `dashboard-desk-stages`, `dashboard-desk`, `dashboard-inspector-view`, `dashboard-inspector`), mengeraskan `landing/auth.mjs` (hash SHA-256 precomputed untuk akun demo), dan merampingkan duplikasi (`expedition-data.mjs`, `anatomy-flythrough.mjs`, dll.) sehingga gerbang `aislop_scan` lolos (`70/100`, `errorCount: 0`).
  2. Mengganti cakram plinth generik/silinder batu pada 48 landmark 3D (`landing/world-landmarks.mjs`, `landing/world-scene.mjs`) dengan berm tanah bermaterial bioma (`earthLush`, `earthArid`, `earthAlpine`, `earthSand`), sampling lereng inner-footprint persentil ke-75 (`0.48 × plinth`), skala proporsional negara kecil (`SGP`, `BRN`, `BTN`, `NPL`, `BHR`, `QAT`, `KWT`, `LBN`, `ISR`, `PSE`), kolam berbingkai batu (`KHM`, `VNM`, `CYP`, `MDV`, `LKA`, `QAT`), serta `focusBeacon` berlian kuningan tepat di atas `peakY + 0.05` dan `focusRing` pas di sekitar alas.
  3. Memperbaiki ledakan tinggi foto portrait (`.pf-inline-photo img` `204px`, `.basics-photo--hero` `clamp(270px,34vw,370px)`), membebaskan `position: sticky` pada `.basics-rail` dengan memindah `perspective` & `will-change` ke kelas transisi aktif dan mengganti `overflow-x: hidden` menjadi `overflow-x: clip` pada `.dash-main`, serta merombak `tab=basics` menjadi komposisi editorial asimetris 4 bab dengan catatan glosarium & etika nyata dari dossier di bawah foto tiap bab sehingga kolom teks dan kolom visual seimbang tanpa ruang kosong.
- **Alasan**: Menghilangkan tiga masalah nyata dari tangkapan layar pengguna (foto portrait membesar vertikal, ruang kosong besar & kolom datar di Bacaan Dasar, serta landmark 3D gepeng/tenggelam/tertimpa pin) sekaligus menaikkan mutu kode melewati gerbang `aislop >= 70` tanpa menambah dependensi npm.
- **Bukti**: `scripts/verify.ps1` exit 0 (`69` modul valid, `43/43` tes PASS, `dist/` 48 negara lengkap, 0 rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` `70/100` (`passed: true`, `errorCount: 0`); MCP `uislop_scan` strict `0` (`dashboard.css` & `dashboard.html`), `15` (`landing/`); Playwright Chromium 1920/1440/768/375 + 5 state Bacaan Dasar PASS + 11 screenshot terverifikasi visual.

### D-19 · 2026-12-26 · P11 · Optimasi Kualitas Kode Lanjutan (Bagian 3) — Zero AI-Slop & Zero Function-Too-Long
- **Keputusan**:
  1. Memecah seluruh fungsi >80 baris dan daftar parameter >5 di seluruh modul aktif (`dashboard-app.mjs`, `dashboard-navigation.mjs`, `dashboard-shell-helpers.mjs`, `dashboard-inspector.mjs`, `dashboard-desk.mjs`, `dashboard-profile-drawer.mjs`, `dashboard-onboarding.mjs`, `dashboard-country-starter.mjs`, `expedition-data.mjs`, `preview.mjs`, `build-static.mjs`, `world.mjs`, `world-scene.mjs`, `world-ecosystem.mjs`, `world-atmosphere.mjs`, `anatomy-flythrough.mjs`, `expedition-table.mjs`, `landing-interactive.mjs`, `showcase-desk.mjs`, `auth-page.mjs`, `auth.mjs`, `nara-study-api.mjs`, `japan-world.mjs`, `japan-atlas-app.mjs`, `japan-atlas-3d.mjs`, `japan-portal-stage.mjs`, `japan-topic-app.mjs`) serta 9 skrip QA/evidence (`landing/qa/*.mjs` & `landing/evidence/profile-panel-2026-12-25/verify.mjs`) melalui ekstraksi helper fokus tanpa mengubah asersi tes atau menambah dependensi npm.
  2. Mendaftarkan 2 modul baru (`dashboard-navigation.mjs`, `dashboard-shell-helpers.mjs`) di `landing/preview.mjs` dan `scripts/build-static.mjs`.
  3. Menghapus aturan CSS mati terverifikasi nol referensi di seluruh kode (`landing/profile/japan-world.css` -254 baris, `landing/dashboard.css` -64 baris, `landing/world.css` -293 baris) sambil mempertahankan seluruh kelas dinamis (`basics-topic--*`, `basics-field-notes--*`, `jp-*`, `ja-*`).
  4. Memperbaiki pengikatan tombol `#jp-close-drawer` di `landing/profile/japan-atlas-app.mjs` agar seluruh drawer budaya (termasuk 4 drawer standar) selalu dapat ditutup.
- **Alasan**: Mendorong mutu pemeliharaan kode jauh melampaui gerbang 70 ke skor `>= 85`, membasmi seluruh `ai-slop-indicator`, dan memastikan setiap jalur interaksi tetap terverifikasi secara empiris di browser nyata.
- **Bukti**: MCP `aislop_scan` repo **`92/100`** (`landing/` **`91/100`**, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`, `ai-slop-indicator: 0`, sisa 17 `complexity/file-too-large`); MCP `uislop_scan` strict `0` (`dashboard.css`, `dashboard.html`), `19` (`landing/`); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); `scripts/verify.ps1` exit 0 (`71` modul valid, `43/43` tes PASS, `dist/` 48 negara lengkap, `0` rahasia); Playwright 1440/768/375px lintas Auth, Dashboard (seluruh tab + 5 state Bacaan Dasar), Landing 3D, dan Profil Jepang (+ portal/drawer + 3 topik) PASS (`0` console error, `0` failed request, `0` overflow, 10 screenshot terverifikasi visual).

### D-20 · 2026-12-26 · P12 · Integrasi Push Dashboard Teman (`origin/main@771c44f`) + Sinergi P6–P11 & Zero Issues
- **Keputusan**:
  1. Mengintegrasikan seluruh fitur baru dari `origin/main@771c44f` (Ruang Bahasa 3 bahasa × 3 topik + 9 cuplikan, Meja Ekspedisi 3D sebagai Arsip Penjelajah, Quest Trail 48 negara + pin emas 3D, Atlas 2D + `mobile-guard.mjs` untuk HP/tablet `<= 900px`, Tur Nara Driver.js, kontrol Langit Pagi/Senja/Malam + Matahari/Bulan/Bintang 3D + Salju volumetrik + Kereta Santa 3D + Tema Liburan, Mode Gelap Studio Malam, akun bawaan Raka/Sinta/Nara, perbaikan orientasi YXZ kapal) sambil **mempertahankan seluruh keunggulan P6–P11** (paritas 48/48 profil v2 + dossier `1.0000`, 48 landmark 3D biome-blended + beacon diamond, Panel Profil v2 4-tab + badge `Ditaklukkan`, Bacaan Dasar P10 editorial asimetris + sticky rail + CTA dinamis Ruang Bahasa/Quest, arsitektur modular `dashboard-*.mjs`).
  2. Memperbaiki seluruh isu keamanan, port, fungsional, dan mutu dari cabang teman: mengganti kata sandi plaintext di `landing/auth.mjs` dengan SHA-256 precomputed (`0` error security), mempertahankan auto-port hunt `EADDRINUSE` di `landing/preview.mjs` (tanpa hardcode port `3000`), memperbaiki bug `dashboard-expedition.mjs` (`fact.script` + `getDossier(cid)` agar frasa tersimpan dari seluruh 48 negara tampil di Jurnal Frasa), menghapus 4 modul legacy tak terpakai (`dashboard-desk*.mjs`, `dashboard-practice.mjs`, `dashboard-onboarding.mjs`), mengganti `z-index: 9999` → `650` di `dashboard-quest.css`, membuang 575 selector dead CSS v1 di `dashboard.css`, serta memposisikan pin emas Quest dengan offset radius plinth landmark agar tidak tumpang tindih dengan 48 monumen 3D.
  3. Memperbaiki 4 cacat visual yang tertangkap inspeksi screenshot Playwright: `decoding="sync"` pada hero Panel Profil v2 (mencegah flash gelap di atas WebGL 3D), kontras tombol `.basics-reading .cta-secondary` di Studio Malam, spesifisitas `.atlas-inspector.is-country-open` agar true Bottom Sheet di 375px (`bottom: 812`) & simetris tengah di Tablet 768px (`left: 104, right: 664`), serta navbar Landing 375px agar tombol `Dashboard →` muat utuh (`authRight: 357`).
- **Alasan**: Menyatukan inovasi fitur dashboard teman dengan standar paritas data 48 negara, arsitektur modular, keamanan tanpa secret plaintext, dan keandalan responsif Desktop/Tablet/Mobile Light & Dark Mode.
- **Bukti**: `scripts/verify.ps1` exit 0 (`77` modul valid, `43/43` tes Node PASS, `dist/` 48 negara lengkap, `0` kebocoran rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`79/100`** (`landing/` **`77/100`**, `passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); MCP `uislop_scan` strict `0` (`dashboard.css` & `dashboard.html`), `19` (`landing/`); Playwright **32/32 PASS** lintas Desktop 1440 Light & Dark, Mobile 375 (Atlas 2D, Panel v2 bottom sheet, Bacaan Dasar `empty` + `503` retry, Quest, Ruang Bahasa, Landing 2D, Profil Jepang 2D), dan Tablet 768 Dark + 16 screenshot diverifikasi visual.

### D-21 · 2026-12-26 · P13 · Ekspedisi Hidup: Tekstur 3D Dinamis 48 Negara, Navbar 4-Tahap, & Maskot Nara Ekspresif
- **Keputusan**:
  1. Membangun `landing/desk-textures.mjs` dan menghubungkannya ke `landing/expedition-table.mjs` (`setCountryTheme`) agar keempat permukaan 3D pada `expedition-desk.glb` (`left-page`, `right-page`, `map-sheet`, `passport-cover-print`) dilukis dinamis via `THREE.CanvasTexture` untuk **seluruh 48 negara Asia**, mode arsip `Semua 48 Asia`, dan lobi `Ruang Bahasa` — lengkap dengan siluet GeoJSON asli dari `/assets/geo/asia-admin0.geojson`, sketsa arsitektur kawasan, aksara & sapaan asli (`ASIA_FACTS` + dossier), catatan pribadi pengguna yang tertulis langsung di halaman kanan buku 3D, serta cap `TERCAP · <ISO3>` pada sampul paspor 3D. Memindahkan anchor proyeksi hotspot 3D ke tepi atas tiap objek (`z - 1.85`) agar tidak menutupi teks/peta 3D.
  2. Merombak Navbar Dashboard (`landing/dashboard.html`, `landing/dashboard.css`, `landing/dashboard-navigation.mjs`, `landing/dashboard-shell-helpers.mjs`) dari bilah krem ber-menu tersembunyi menjadi **Bilah Komando Botanical Emerald & Brass dengan Jalur 4-Tahap Ekspedisi** (`01 Jelajah -> 02 Bahasa -> 03 Quest -> 04 Meja 3D`), indikator progres langsung + garis konektor emas, pencarian ringkas fokus-melebar (`/`), Sidebar 4-tahap + kartu rekomendasi Nara dinamis, dan **Mobile 4-Stage Bottom Dock** (`<= 900px`) dengan jarak aman bawah untuk bottom sheet.
  3. Membangun sistem maskot ekspresif konsisten `landing/nara-companion.mjs` memanfaatkan 4 ilustrasi Nara resmi (`nara-wave`, `nara-map`, `nara-peak`, `nara-stamp`; nol emoji) di Atlas HUD, Sidebar, Tur Nara, dan Meja Ekspedisi 3D (bereaksi terhadap pemilihan negara, catatan, dan cap paspor 3D dengan SFX stempel kayu Web Audio).
  4. Mendaftarkan `landing/desk-textures.mjs` & `landing/nara-companion.mjs` pada `landing/preview.mjs` dan `scripts/build-static.mjs`, serta menyelaraskan lobi Ruang Bahasa (`dashboard-language.mjs`) dan gerbang `/masuk` (`auth-page.mjs`) agar bebas dari aset statis Jepang-saja.
- **Alasan**: Menjawab kritik langsung pengguna bahwa Meja Ekspedisi 3D sebelumnya statis bertuliskan bahasa Jepang untuk semua negara, navbar kurang cocok & membingungkan tanpa tahapan bermain yang jelas, serta antarmuka membutuhkan ekspresi maskot Nara yang konsisten.
- **Bukti**: `scripts/verify.ps1` exit 0 (`79` modul valid, `43/43` tes Node PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`79/100`** (`passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); MCP `uislop_scan` strict **`0/100`** (`dashboard.css`, `dashboard.html`, `dashboard-expedition.css`) & `19/100` (`landing/`); Playwright **18/18 PASS · 0 FAIL** lintas 1440 Light & Dark, 1024, 768 Tablet, 375 Mobile, dan `/masuk` (`0` console/page/HTTP error, `0` overflow) + 15 screenshot diverifikasi visual.

### D-22 · 2026-12-26 · P14–P15 · Pesawat Ekspedisi 3D Free-Roaming, Proporsi 48 Landmark Anti-Ditimpa, Bebas Titik Emas, & Redesign Editorial Landing
- **Keputusan**:
  1. **Pesawat 3D Bebas-Jelajah (`landing/world-plane-flight.mjs` + `landing/world-atmosphere.mjs`)**: Mengganti lintasan loop pojok timur pesawat baling-baling merah menjadi navigator Catmull-Rom bebas-jelajah yang memilih 12 hub scenic lintas 5 kawasan Asia dengan banking roll halus (`±33°`), pita kontrail ganda ujung sayap 3D (`46` titik, `opacity 0.74`), asap knalpot dinamis, dan kedip lampu navigasi; didaftarkan di `landing/preview.mjs` & `scripts/build-static.mjs`.
  2. **Proporsi & Grounding 48 Landmark 3D (`landing/world-landmarks.mjs`, `landing/world-ecosystem.mjs`, `landing/world-scene.mjs`)**: Mengecilkan skala global landmark dari `1.04×` → `0.56×` (dengan faktor `0.78×` untuk 6 negara alpine dan `0.84×` untuk 12 pulau/negara mikro), menanam plinth di kontur `p25..median` dengan `maxSkirt` alpine `0.085`, memindah `NPL` (`85.15, 27.18`) dan `BTN` (`90.45, 27.02`) ke teras lereng landai di dalam batas negara agar bebas tiang gantung di tebing Himalaya, melembutkan `waterBlue` (`#3d6368`) & kolam `MDV`/`VNM`, mengganti sayap burung persegi panjang dengan segitiga sayap lancip (`BufferGeometry`), mengecilkan kapal (`0.92×`) & balon (`0.84×`), serta merampingkan rute udara & memudarkannya di chapter Himalaya.
  3. **Eliminasi Seluruh Titik Emas/Cokelat**: Menyembunyikan `.country-pin::after` pada kondisi idle (`opacity: 0`, muncul halus hanya saat `:hover`/`:focus-visible` sembari menjaga target sentuh `44×44`), menghapus `motesGroup` debu emas di `world-ecosystem.mjs`, dan menghapus kilau salju `+` emas di `holiday-theme.mjs`.
  4. **Redesign Editorial Landing (`landing/world.html`, `landing/world.css`, `landing/world.mjs`, `landing/showcase-desk.mjs`)**: Merombak `#permukaan` (`Di kaki Himalaya`) menjadi kartu Botanical Emerald & Brass lengkap dengan foto Everest `148px`, legenda relief 3-warna, Nara peak (`#e9f3ed`), CTA emas (`#ebad57`), & aksi cepat `Intip Nepal`; merombak `#tujuan` (`Ke mana dulu?`) menjadi kartu Archival Cartography (`19.5rem`) dengan 5 chip singgah cepat lintas kawasan (`IDN`/`JPN`/`IND`/`UZB`/`TUR`), Nara map, `Cari 48 negara`, & `Dashboard 3D`; menyinkronkan 3D `#perjalanan` ke tema `ASIA48` + hotspot di atas objek; dan mengganti stempel katakana `#mulai` menjadi kompas 48 negara Asia + spesifikasi tiket.
- **Alasan**: Menjawab kritik langsung pengguna agar pesawat terbang bebas melintasi seluruh Asia, overlay `Di kaki Himalaya` dan `Ke mana dulu?` tidak flat/slop, 3D monumen tidak oversized/"ditimpa" terutama di pegunungan Himalaya, serta seluruh titik emas/cokelat pengganggu hilang total.
- **Bukti**: `scripts/verify.ps1` exit 0 (`80` modul `.mjs` valid, `43/43` tes PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48`, `1.0000`); MCP `aislop_scan` repo **`78/100`** (`landing/ 77/100`, `passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); MCP `uislop_scan` strict **`0/100`** (`world.css`, `dashboard.css`, `dashboard.html`) & `19/100` (`landing/`, hanya URL NASA); `scratch/qa-p14/verify-p14.mjs` PASS (4/4 kuadran Asia, `spanX [-10.14, 9.11]`, `spanZ [-3.93, 5.15]`, 4 screenshot visual); `scratch/qa-p15/verify-p15.mjs` **12/12 PASS · 0 FAIL** lintas 1440/768/375 + Dashboard Atlas 3D (`NPL`/`THA`), `0` console/page/HTTP error, `0` overflow, 11 screenshot diverifikasi visual.

### D-23 · 2026-12-27 · P16 · Render Poster 3D ASIA48, Integrasi Quest Overhaul (`ea1b4ca`), Favicon SVG, & Rilis Non-Force ke `origin/main`
- **Keputusan**:
  1. **Poster Meja 3D ASIA48 & Identitas Halaman**: Merender ulang `landing/media/expedition-poster.webp` (`1200×750`, `48.384 byte`) langsung dari WebGL live `createExpeditionView` tema `ASIA48` (Jurnal Asia, Peta Asia, Paspor Sapa Asia — otomatis memperbarui fallback & tampilan mobile 2D di `/landing/`, `/masuk`, dan Dashboard), serta menambahkan favicon kompas SVG Botanical Emerald & Brass di `world.html`, `dashboard.html`, `auth.html`, dan `profile.mjs` beserta meta OpenGraph.
  2. **Integrasi Penuh Commit Teman `origin/main@ea1b4ca` + Hardening**: Mengintegrasikan seluruh 12 berkas pembaruan Quest teman (`quest-daily.mjs`, `quest-scenery.mjs`, `quest-tactile.mjs`, `dashboard-quest.mjs/css`, `atlas-2d.mjs`, `world-celestial-3d.mjs`, `dashboard-tour.mjs`, `dashboard-app.mjs`, `QUEST-CONCEPT-PLAN.md`) ke dalam arsitektur modular lokal beserta registrasi `landing/preview.mjs` & `scripts/build-static.mjs`, memperbaiki 2 temuan `uislop` pada `dashboard-quest.css` (`z-index: 650`, guarded `min-inline-size` pada `@media (max-width: 719px)`), merapikan placeholder input pencarian Quest (`Cari negara atau ISO…`), panah tipografi `→` tur Nara, empty catch `quest-tactile.mjs`, dan variabel tidak terpakai `quest-scenery.mjs`.
  3. **Sinkronisasi Non-Force**: Menyelaraskan `HEAD` & index ke `origin/main@ea1b4ca` via `git reset --mixed origin/main` sebelum commit terstruktur agar seluruh 23 commit kolaborator tetap utuh dan `git push origin main` berlangsung fast-forward murni tanpa `--force`.
- **Alasan**: Menuntaskan bagian 1–3 rilis akhir tanpa regresi dan menggabungkan pembaruan terbaru kolaborator tanpa konflik ataupun kehilangan riwayat git.
- **Bukti**: Fresh pasca-edit akhir: `scripts/verify.ps1` exit 0 (`83` modul `.mjs` valid, `43/43` tes Node PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48 LENGKAP`, `1.0000`); MCP `aislop_scan` repo **`72/100`** (`passed: true`, `errorCount: 0`, `confirmed-defect: 0`, `conservative-security: 0`); MCP `uislop_scan` strict **`0/100`** (`world.css`, `dashboard.css`, `dashboard.html`, `dashboard-quest.css`) & `15/100` (`landing/`, hanya URL NASA); Playwright `scratch/qa-p16/verify-all-e2e.mjs` **29/29 PASS** (`0` console/page/HTTP error, `0` overflow lintas 1440/768/375 + `dist/`) + 14 screenshot diverifikasi visual.

### D-24 · 2026-12-27 · P17 · Kartografi Malam 2D, Integrasi `820b867` (10 Pos Seni 2D), Perbaikan 3 Bug Gameplay, & Pemulihan Gerbang `aislop`
- **Keputusan**:
  1. **Kartografi Malam Studio Malam & Harmoni Dark Mode (`landing/atlas-2d.mjs`, `dashboard-language.css`, `dashboard-expedition.css`)**: Menambahkan palet malam (`REGION_FILL_DARK`, laut `#0d1e18`–`#0f221c`, graticule brass halus, highlight `#39c78f`/`#f0705a`) dan `MutationObserver` pada `document.documentElement[data-theme]` agar kanvas 2D Quest Radar, Tantangan Harian, dan Atlas 2D mobile melukis ulang otomatis saat ganti tema, serta menyelaraskan tombol kembali & panduan Studio Malam (`#142a22`) di Ruang Bahasa dan Meja Ekspedisi 3D (`uislop_scan` strict `0/100`).
  2. **Integrasi Penuh `origin/main@820b867` Tanpa Konflik**: Menempatkan seluruh pembaruan di atas commit terbaru kolaborator (`820b867` — peta seni budaya 2D Ligne Claire 48 negara & ekspedisi 10 pos pada `quest-art-landmarks.mjs`, `quest-country-worlds.mjs`, `quest-scenery.mjs`, `dashboard-quest.mjs/css`) dengan mempertahankan struktur berkas Quest agar kolaborasi lanjutan tidak terkena konflik besar, sambil menaikkan skor `aislop_scan` dari `68/100` (gagal gerbang `70`) menjadi **`75/100` (`passed: true`, `errorCount: 0`, `fixable: 0`)** lewat pembersihan 34 banner komentar, `no-unused-vars`, `no-empty`, `thin-wrapper`, deduplikasi `twoStepEtiquette`/`renderDailyStageCard`, dan pemecahan fungsi panjang (`atlas-2d.mjs`, `auth-page.mjs`, `expedition-table.mjs`, `holiday-santa-3d.mjs`, `quest-daily.mjs`, `world-atmosphere.mjs`).
  3. **Perbaikan 3 Bug Gameplay Nyata**:
     - `landing/dashboard-shell-helpers.mjs:523-546`: mengubah tampilan XP navbar agar hanya `state.view === 'desk'` yang memakai XP Ruang Bahasa (`0 / 585 XP`), sementara Quest dan Meja 3D menampilkan total `Lv. X · Y XP` sehingga menyelesaikan Pos Quest langsung menaikkan bilah XP navbar secara real-time.
     - `landing/dashboard-expedition.mjs:603` + `landing/dashboard-app.mjs:181`: menyalurkan `getQuestBonusXp` ke HUD `#me-top-summary` Meja Ekspedisi 3D agar sinkron 100% dengan navbar utama.
     - `landing/dashboard-quest.mjs:957`: mengganti array terkunci `[0, 1, 2, 3, 4, 5]` (sisa 7 pos) menjadi `Array.from({ length: BOSS_STOP_IDX }, (_, i) => i)` dengan `padStart(2, '0')` agar pesan kunci Pos 10 Ujian Cap Paspor akurat setelah Pos 06.
- **Alasan**: Menggabungkan pembaruan 10-pos peta seni 2D rekan tim secara non-destruktif sambil menutup celah Dark Mode, 3 bug gameplay nyata, dan memastikan gerbang kualitas `aislop` kembali lulus sebelum push fast-forward ke GitHub.
- **Bukti**: Fresh pasca-edit akhir: `scripts/verify.ps1` exit 0 (`85` berkas `.mjs` valid, `43/43` tes Node PASS, `dist/` 48 negara lengkap, `0` rahasia); `scripts/audit-profile-parity.mjs` exit 0 (`48/48 LENGKAP`, `1.0000`); MCP `aislop_scan` **`75/100`** (`passed: true`, `errorCount: 0`, `fixable: 0`, naik dari `68/100` pada `820b867`); MCP `uislop_scan` strict **`0/100`** (7/7 CSS/HTML utama); Playwright P17 Deep Gameplay **`11/11 PASS`** (termasuk peta seni 2D Nusantara 10 pos, cap stempel 3D `TERCAP THA`, XP sync `Lv. 1 · 20 XP`, & live repaint Dark `37` -> Light `227`) + Playwright Regresi Penuh **`29/29 PASS`** (`0` console/page/HTTP error, `0` overflow lintas 1440/768/375 + `dist/`).

### D-25 · 2026-12-27 · Mini-Game 3D · Pulau Festival 3D Blender+KayKit, Langit Mendung Salju, Air Laut GLSL, Menu Paused/Graphics (Apply Tirai Awan) & Behind-Camera Culling
- **Keputusan**: Mengganti pulau mini-game lama menjadi kepulauan 5× (`420×420`) berbasis Blender 5.2 + 4 pack resmi KayKit CC0 (`landing/media/minigame/world/festival-island.glb`), dilengkapi 2 rumah besar walk-in dengan auto-cutout atap (`Balai Agung Sapa Asia` & `Rumah Teh Sakura`), 5 spesies pohon organik Ghibli, shader dataran cobblestone/salju + 2.650 rumput 3D + ~220 tumpukan salju 3D, langit berawan gelap 360° + 1.050 salju turun, air laut realistis GLSL, 41 klip suara AI Indonesia + `firelit-tavern.mp3` CC0, tampilan full-screen tanpa topbar (`< Kembali`), menu Paused + Photo Mode + Graphics mode draft (`Apply Grafis` dengan tirai awan kiri–kanan + loading), default `Sedang / Otomatis / 1K Sedang`, serta behind-camera + frustum culling otomatis.
- **Alasan**: Mengangkat kualitas visual dunia 3D setara game indie stylized sambil menjaga performa adem di laptop dan pengalaman pengaturan grafis/audio yang nyaman.
- **Bukti**: `AGY-HANDOFF-MINIGAME.md`, `scripts/verify.ps1` exit 0 (`93` modul valid, `52/52` tes PASS, `dist/` lengkap, `0` rahasia), dan bukti visual Playwright (`landing/evidence/blender-kaykit-ocean-2026-12-27/`, `landing/evidence/winter-overcast-settings-2026-12-27/`, `0` console error, `117/182` objek belakang kamera disembunyikan).

---

## Cara menambah entri

Format: `### D-NN · YYYY-MM-DD · <area> · <keputusan singkat>` berisi **Keputusan**, **Alasan**, **Bukti** (`path:baris` / commit / evidence). Jangan menulis keputusan tanpa bukti; kalau keputusan berubah, tambah entri baru yang merujuk entri lama, jangan hapus.
