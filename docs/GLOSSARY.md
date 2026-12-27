# GLOSSARY — Istilah Sapa Asia

Status: 2026-12-25. Istilah domain produk, data/kode, desain panel v2, dan proses agent.
Semua rujukan path relatif terhadap root repo `C:\Users\raso8\projects\Sapa Asia`.

---

## 1. Istilah Domain Produk

| Istilah | Definisi | Contoh / rujukan |
|---|---|---|
| **Sapa Asia** | Produk web pembelajaran budaya, geografi, dan frasa dasar 48 negara Asia; JS ESM murni, zero npm deps | `README.md:3` |
| **Nara** | Maskot penjelajah orisinal (anime, bukan tiruan karakter berhak cipta) yang menyapa, memandu, dan memberi contoh di landing, onboarding, Meja Ekspedisi, dan Pemandu | `landing/world.html:112-113` (`#nara-greeter`, `#nara-tour`); `landing/dashboard-onboarding.mjs:2`; `PLAN.md:61-66` |
| **Atlas 3D** | Peta relief Asia interaktif (Three.js r182 lokal): hover nama + garis batas amber, klik/tap membuka panel, pencarian + daftar 48 negara sebagai jalur setara | `landing/world-scene.mjs:390` (`mountWorld`), `:1233` (`setActiveCountry`); `landing/world.html:180-182` |
| **Cloud opening** | Pembuka landing "Asia di atas awan" dengan tombol Lewati | `landing/world.html:28-50` (`#cloud-opening`, `#cloud-skip-btn`) |
| **Panorama / Himalaya** | Bab kamera landing: panorama (stop 0) → permukaan/Himalaya (stop 0.65) → sudut atlas (stop 1) | `landing/world.html:180-182`; `DESIGN.md:13-15` |
| **Meja Ekspedisi** | Ruang misi 4 tahap belajar per negara di Dashboard (plus cap paspor): Dengar & Tangkap, Susun Frasa, Simulasi Dialog, Navigasi Rute 3D, Cap Paspor 3D | `landing/dashboard-app.mjs:21-27` (`STAGES`); data `landing/expedition-data.mjs` |
| **Jurnal Ekspedisi** | Nama dashboard belajar: home jurnal, kalender belajar, pelacak aktivitas/streak/paspor | `landing/dashboard-journal-view.mjs:9` (`createDashboardJournal`); `landing/dashboard.html` |
| **Baca Dasar** | Paket bacaan dashboard per negara: 4 topik (geografi, tempat, budaya, frasa) + sumber + foto berkredit; 48/48 tersedia | `landing/country-basics.mjs:15` (`buildCountryBasics`); `landing/dashboard-basics.mjs:102`; `/landing/profile/basics/<ID>.json` |
| **Dasar → Pahami → Terapkan → Ulang** | Empat tahap belajar per topik: kenali (baca + contoh), hubungkan fakta dengan alasan, gunakan dalam dialog/rute, ambil kembali setelah jeda | `DASHBOARD-PRD.md:23-28` |
| **STAGES** | Konstanta 5 tahap di `dashboard-app.mjs`: `listen`, `build`, `dialogue`, `route`, `stamp` beserta XP 20/25/20/35/0 | `landing/dashboard-app.mjs:21-27`, `:30` (`XP_VALUES`) |
| **Label UI STAGES** | `short`: Dengar / Susun / Dialog / Rute 3D / Cap; `label`: Dengar & Tangkap, Susun Frasa, Simulasi Dialog, Navigasi Rute 3D, Cap Paspor 3D | `landing/dashboard-app.mjs:22-26` — jangan tertukar: `listen` = Dengar, `build` = Susun, `dialogue` = Dialog, `route` = Rute |
| **Cap paspor (stamp)** | Stempel negara di Paspor; diberikan hanya setelah tahap belajar tuntas (2 achievement stage: `region`, `landmark`), bukan karena sekadar membuka halaman | `landing/dashboard-activity.mjs:3, 97-110`; `landing/dashboard-app.mjs:2028` (`triggerPassportStamp`) |
| **Tantangan Negara (starter)** | Mini tantangan 2 babak 48-kompatibel: Kenali kawasan + Cocokkan foto (babak foto hanya jika ada foto `chapter: tempat`) | `landing/dashboard-country-starter.mjs:3, 43-89` |
| **Coba satu situasi** | Dialog setempat 1 skenario dari Atlas/Quest; respons langsung memberi umpan balik; tersedia 3 negara (JPN, IDN, KOR) | `landing/dashboard-learning.mjs:174`; `TODO.md:58` |
| **Ulangi yang keliru** | Antrean pengulangan dari jawaban salah (localStorage per akun+negara); belum berjadwal SRS | `landing/dashboard-learning.mjs:114`; `TODO.md:58` |
| **Drill / Kartu Balik** | Mode kartu balik + kuis cepat; pool 6 negara `FEATURED_LAB` | `landing/dashboard-app.mjs:128, 2611-2620` |
| **Pemandu (coach)** | Penyusun rencana belajar lokal 5/10/15 menit + tombol saran AI Nara | `landing/dashboard.html:206` (`#view-coach`); `TODO.md:76` |
| **Profil lengkap** | Negara dengan ringkasan + ≥3 fakta bersumber + 3 bab + frasa + 4 foto (`isCompleteEditorial`); hari ini 48/48 menurut aturan lama | `landing/profile.mjs:151-155`; `COUNTRY-PROFILE-PLAN.md:13-23` |
| **Profil parsial** | Negara yang belum lulus standar; halaman tetap tampil dengan pemberitahuan + tautan negara sekawasan. Hari ini 0. | `landing/profile.mjs:358-372`; `COUNTRY-PROFILE-PLAN.md:23` |
| **KOSONG / PARSIAL / LENGKAP (v2)** | Definisi status kontrak baru: KOSONG = tanpa id/summary/capital; PARSIAL = ≥1 aturan P0 gagal; LENGKAP = semua aturan P0 lulus | `PROFILE-CONTENT-CONTRACT.md:101-105` |
| **Hukum Kesetaraan (Parity Law)** | Aturan R1–R7: set blok, lantai, dan status sama untuk 48 negara; tidak ada "featured"; P0 dulu baru P1 | `PROFILE-CONTENT-CONTRACT.md:79-107` |
| **Blok B1–B12** | Dua belas blok konten wajib per negara di kontrak v2: identity, summary, facts, sections, phrases, etiquette, photos, neighbors, exercises, glossary, review, sources | `PROFILE-CONTENT-CONTRACT.md:111-280` |
| **P0 / P1 / P2** | Tier kontrak: P0 paritas & kedalaman minimum 48 negara; P1 kedalaman; P2 pengalaman. Naik tier hanya serentak 48/48 | `PROFILE-CONTENT-CONTRACT.md:530-576` |

---

## 2. Istilah Data & Kode

| Istilah | Definisi | Contoh / rujukan |
|---|---|---|
| **FEATURED_LAB** | Objek 6 negara (JPN, IDN, KOR, SGP, TUR, JOR) berisi city, coords, photo, script, reading, meaning, lang, etiquette; sumber `DRILL_ITEMS` dan fallback katalog | `landing/dashboard-app.mjs:34-119`, `:128` |
| **expedition / `expeditionCountries`** | Data misi 4 tahap untuk 3 negara (JPN, IDN, KOR): journal, training round1/round2, dialogue, mission, stampScript | `landing/expedition-data.mjs:1` (JPN), `:127` (IDN), `:251` (KOR), `:376` (`expeditionCountriesById`) |
| **expeditionIds** | Set `['JPN','IDN','KOR']` di profile.mjs untuk tombol "Mulai ekspedisi" | `landing/profile.mjs:309` |
| **ASIA_FACTS** | Peta 48 entri fakta ringkas tanpa URL sumber: capital, language, script, reading, meaning, lang, summary, etiquette, neighbors (3) | `landing/asia-facts.mjs:2` |
| **DRILL_ITEMS** | `Object.values(FEATURED_LAB)` — pool 6 negara untuk Drill/Kartu Balik | `landing/dashboard-app.mjs:128, 314-316` |
| **card (kartu panel)** | Respons `GET /landing/profile/data/<ID>.json` dari `renderCountryCard`: hanya `{id, summary, photo, photos, complete}` | `landing/profile.mjs:169-180`; `PROFILE-PANEL-AUDIT.md:60` |
| **basics (paket Dasar)** | Respons `GET /landing/profile/basics/<ID>.json` dari `renderCountryBasics`: 4 subjek + phrase + location + `complete` + `revision` | `landing/profile.mjs:182`; `landing/country-basics.mjs:15-41`; route `landing/preview.mjs:10` |
| **dossier** | Rencana file konten lengkap per negara `assets/dossiers/<ID>.json` (phrases, exercises, glossary, review) di skema v2. **Belum ada di repo.** | `PROFILE-CONTENT-CONTRACT.md:345-392` |
| **profil editorial** | Record kanonik `assets/profiles/<ID>.json` (48 file): summary, location, facts[3], sections[3], photos[4] | `assets/profiles/JPN.json`; `landing/profile.mjs:127-149` |
| **landmark** | Miniatur 3D ikonik 1 per negara di atlas; registry 48 entri + builder per tipe, geometri di-merge per material | `landing/world-landmarks.mjs:52` (`LANDMARKS`), `:807` (`createCountryLandmarks`); `landing/world-ecosystem.mjs:77-102`; bukti `landing/evidence/landmarks-2026-12-25/verify-report.json` |
| **world-ecosystem** | Lapisan hidup di atas relief: landmark, kompas, graticule, rute, kapal, burung, balon | `landing/world-ecosystem.mjs:32` (`createLivingEcosystem`), `:795` (`setContext`) |
| **Katalog / ISO3** | `assets/geo/country-catalog.json`: 48 negara, `idStandard: ISO 3166-1 alpha-3`, region UN M49 (Asia Timur 5, Tenggara 11, Selatan 9, Tengah 5, Barat 18), `labelCoordinates` | `PROFILE-CONTENT-CONTRACT.md:5`; `DASHBOARD-ROADMAP.md:7` |
| **GeoJSON atlas** | `assets/geo/asia-admin0.geojson` — 48 fitur geografis dengan ID sama dengan katalog; dipakai picking & validasi titik | `LANDING-PLAN.md:6`; `TODO.md:151` |
| **slug** | Nama URL profil dari nama negara Indonesia, mis. `/profil/jepang/` | `landing/profile/slug.mjs`; `landing/profile.mjs:415` |
| **admin0 / M49** | Klasifikasi wilayah PBB untuk statistik; dipakai sebagai kerangka netral penamaan kawasan | `DASHBOARD-PLAN.md:30`; `PROFILE-PANEL-RESEARCH.md:438` |
| **localStorage / `sapa-asia.*`** | Penyimpanan per akun di browser: `sapa-asia.dashboard.extras.v1.<userId>` (savedPhrases, visitedCountries…), `sapa-asia.nara-review.v1.<user>.<country>`, sesi `sapa-asia.session.v2` / `sapa-asia.demo-session.v2` | `landing/dashboard-app.mjs:289-305`; `landing/auth.mjs:5-6`; `landing/dashboard-learning.mjs:96-137` |
| **TTS / phrase-audio** | Pengucapan frasa lewat Web Speech API (`speechSynthesis`); belum ada file audio rekaman | `landing/profile/phrase-audio.mjs`; `PROFILE-CONTENT-CONTRACT.md:65` |
| **Misi Profil Dashboard** | Misi aktif P1–P8: panel padat, 48 negara setara, 48 landmark 3D | `TODO.md:3-23` |

---

## 3. Istilah Panel Profil v2 (Desain & Implementasi)

| Istilah | Definisi | Contoh / rujukan |
|---|---|---|
| **`pf-*` (kelas panel v2)** | Konvensi prefix kelas CSS/markup panel profil v2 pengganti `.atlas-inspector`/`.inspector-*` v1 | `PROFILE-PANEL-DESIGN.md:421` (`pf-panel-body`, `pf-rail`, `pf-card`…); `landing/dashboard-app.mjs` (187 kecocokan), `landing/dashboard.css` (217) |
| **`pfUi`** | State UI panel v2 di `dashboard-app.mjs`: `tab`, `sheet`, `quiz`, `phrase`, `returnFocus` | `landing/dashboard-app.mjs:898` |
| **Bucket / blok panel v2** | 10 blok IA panel: Blok 0 Rail sticky, 1 Hero foto + caption, 2 Lead, 3 Strip identitas (4 fakta), 4 Kartu frasa harian, 5 Tab cerita (Tempat\|Budaya\|Etika), 6 Galeri foto, 7 Kuis mini, 8 Jalur belajar 4 tahap, 9 Negara tetangga, 10 Footer aksi sticky | `PROFILE-PANEL-DESIGN.md:65-175` |
| **Detent (sheet)** | Posisi bottom sheet di ≤900 px: `peek`, `half`, `full` lewat atribut `data-sheet` pada `#atlas-inspector`; digeser via `translate3d(0, var(--pf-shift), 0)` | `PROFILE-PANEL-DESIGN.md:260-271`; `landing/dashboard-app.mjs:1181-1190` |
| **Bottom sheet** | Mode panel ≤900 px (375/768): sheet setinggi 92svh, `.pf-sheet-head` (grip + tombol tutup), bukan inspector di bawah peta | `PROFILE-PANEL-DESIGN.md:245-285` |
| **4 state panel** | Wajib: loading (skeleton `pf-skel`), empty (`pf-empty`), error (`pf-error` + retry), partial (`pf-partial-note`) | `PROFILE-PANEL-DESIGN.md:290-342`; kelas di `landing/dashboard-app.mjs` |
| **Kartu frasa harian** | Blok frasa di panel: aksara, transliterasi, arti, lang, tombol dengar (TTS), salin/simpan | `PROFILE-PANEL-DESIGN.md:117-128`; `landing/dashboard-app.mjs:1461-1464` |
| **Highlight aktif (landmark)** | Rencana: landmark negara terpilih membesar/glow, lain diredupkan via `setContext({..., activeCountry})`. Belum diimplementasikan. | `PROFILE-PANEL-AUDIT.md:210`; `landing/world-ecosystem.mjs:795` |
| **Anti-ruang-kosong** | Aturan desain: tidak ada void vertikal, `<details>` diganti galeri terlihat, CTA satu baris | `PROFILE-PANEL-DESIGN.md:176-188` |

---

## 4. Istilah Proses Agent

| Istilah | Definisi | Contoh / rujukan |
|---|---|---|
| **Lane** | Jalur kerja satu agent dengan **write scope eksklusif**; lane paralel hanya jika file tulis disjoin | `AGENTS.md:37, 100-118`; `TODO.md:9-16` (Owner Agent) |
| **Orchestrator** | Agent utama yang memecah misi, mendelegasikan lane, merekonsiliasi, dan memegang STOP-GATE | `AGENTS.md:100-118` |
| **Gate (gerbang)** | Kriteria terukur yang harus lulus sebelum fase/fitur dianggap selesai; gate repo = `scripts\verify.ps1` exit 0 + bukti browser | `scripts/verify.ps1`; `DASHBOARD-ROADMAP.md:11-17`; `AGENTS.md:187` |
| **STOP-GATE** | Aksi ireversibel (commit, push, push --force, hapus data, migrasi destruktif, deploy) wajib persetujuan eksplisit user; tidak ada auto-approve | `AGENTS.md:36` |
| **Evidence** | Folder bukti terverifikasi di `landing/evidence/<topik-tanggal>/`: screenshot, JSON matrix, log | `landing/evidence/landmarks-2026-12-25/`, `landing/evidence/dashboard-basics/final/` |
| **TODO board** | Papan kerja resmi `TODO.md`: ID, Task, Owner Agent, Status (`⏳ Queued`, `🔄 Running`, `🔍 Review`, `♻️ Retry`, `✅ Done`, `⛔ Blocked`), Bukti | `TODO.md:7-16`; `AGENTS.md:128` |
| **Report contract (6 baris)** | Format laporan penutupan subagent: `Ringkasan`, `Klaim`, `Bukti`, `Yang tidak diketahui`, `Risiko` (5 field; sering disebut 6 baris dengan header) | `AGENTS.md:130-138` |
| **Status jujur** | Salah satu dari `PASS`, `FAILED`, `INCOMPLETE`, `UNVERIFIED`, `BLOCKED`; tanpa bukti = `UNVERIFIED` | `AGENTS.md:34` |
| **path:baris** | Konvensi bukti merujuk file dan nomor baris, mis. `landing/dashboard-app.mjs:34-119` | `AGENTS.md:33` |
| **4 state (UI)** | Setiap UI baru wajib punya Loading, Empty, Error (+retry), Partial | `AGENTS.md:39-43` |
| **UNVERIFIED / INCOMPLETE** | `UNVERIFIED` = belum diuji (mis. Safari iPhone fisik); `INCOMPLETE` = diuji tapi cakupan belum tuntas (mis. F2 audit editorial per klaim) | `TODO.md:52, 104` |
| **Source-Driven Truth** | Dokumentasi & keputusan hanya berdasar kode/sumber nyata, bukan asumsi; field yang belum ada ditandai jujur | `AGENTS.md:46`; `PROFILE-CONTENT-CONTRACT.md:7` |
| **Legacy docs** | Dokumen root (`PLAN.md`, `LANDING-*.md`, `DASHBOARD-*.md`, `COUNTRY-PROFILE-PLAN.md`) yang tetap berlaku sebagai sumber detail/historis | `docs/README.md:40-49` |
