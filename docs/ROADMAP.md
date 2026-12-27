# ROADMAP — Sapa Asia

Status: 2026-12-25. Papan kerja resmi tetap [TODO.md](../TODO.md); dokumen ini merangkum fase, gate, dan pemilik lane.
Status fitur per item: [FEATURES.md](FEATURES.md). Requirement: [PRD.md](PRD.md).

---

## 0. Prinsip Roadmap

1. **Satu fitur satu gate** — fitur baru mulai setelah gerbang fase aktif lulus atau pemilik mengubah cakupan ([DASHBOARD-ROADMAP.md:19](../DASHBOARD-ROADMAP.md)).
2. **Setara dulu, baru dalam** — 48/48 lulus P0 sebelum P1; P1 48/48 sebelum P2 ([PROFILE-CONTENT-CONTRACT.md:532, 85](../PROFILE-CONTENT-CONTRACT.md)).
3. **Status jujur** — `PASS` / `FAILED` / `INCOMPLETE` / `UNVERIFIED` / `BLOCKED`; `✅` di TODO wajib punya bukti ([AGENTS.md:33-34](../AGENTS.md)).
4. **Gate mekanis** — `powershell -ExecutionPolicy Bypass -File scripts\verify.ps1` exit 0 + bukti browser 375/768/1440 + 0 console error ([verify.ps1](../scripts/verify.ps1)).
5. **STOP-GATE** — commit, push, deploy, hapus data, migrasi destruktif butuh persetujuan eksplisit user ([AGENTS.md:36](../AGENTS.md)).

---

## 1. Fase yang Sudah Lewat

### F0 — Fondasi

| Item | Isi |
|---|---|
| **Outcome** | Landing 3D v1 jalan: cloud opening, atlas relief Asia, tur Nara, jalankan.bat |
| **Deliverable** | `landing/world.html`, `world.mjs`, `world-scene.mjs`, `jalankan.bat` (commit `924dc17`, `226c405`, `6c181c8`) |
| **Acceptance gate** | Preview lokal jalan; landing terbuka di desktop & HP |
| **Status** | ✅ Selesai (histori git) |
| **Risiko** | — |
| **Lane** | @three-d-developer, @fixer, @designer |

### F1 — Landing 3D + 48 Profil Negara

| Item | Isi |
|---|---|
| **Outcome** | Atlas 3D interaktif penuh (hover/boundary/pick/pin), 48 profil editorial lengkap, 192 foto, Meja Ekspedisi 3D, 3 ruang mendalam Jepang |
| **Deliverable** | `assets/profiles/*.json` (48), `landing/profile.mjs`, `landing/profile/*`, `landing/expedition-table.mjs`, `landing/profile/photos/<ID>/*.webp` (commit `b811763`, `4d769d3`, `4210d15`, `05d1216`, `f1df1bc`, `8b88fd1`, `ccbaea5`, `593f4f0`, `f02dbec`) |
| **Acceptance gate** | 48 rute profil HTTP 200 + rute asing 404; 48 lengkap 0 parsial; 192 foto terverifikasi; 144 kombinasi Chromium 375/768/1440 tanpa overflow/galat; hover/klik/kembali ke ID sama ([TODO.md:231-236](../TODO.md)) |
| **Status** | ✅ Selesai — katalog ditutup 17 Des 2026 ([TODO.md:227-241](../TODO.md)); landing diverifikasi 20 Des 2026 ([TODO.md:85-114](../TODO.md)) |
| **Risiko** | Aislop 60/100 pada audit landing 20 Des (di bawah ambang 70, temuan kata sandi akun contoh `auth.mjs:23`) ([TODO.md:103](../TODO.md)); Safari iPhone & HP fisik UNVERIFIED |
| **Lane** | @product-manager, @three-d-developer, @designer, @fixer, @qa-verifier |

### F2 — Auth + Kerangka Dashboard

| Item | Isi |
|---|---|
| **Outcome** | `/masuk` (Akun Demo + Google opsional), dashboard command deck, pelacak aktivitas/streak/paspor, Tantangan Negara, latihan Nara 3 negara, pemandu AI lokal |
| **Deliverable** | `landing/auth.mjs`, `auth-page.mjs`, `dashboard.html`, `dashboard-app.mjs`, `dashboard-activity.mjs`, `dashboard-country-starter.mjs`, `dashboard-learning.mjs`, `nara-study-api.mjs` (commit `ff705ca`, `f02481f`, `156c55f`, `21edee5`, `3c4fa8a`) |
| **Acceptance gate** | Login demo jalan; 8 jenis aktivitas tercatat; Tantangan 2 babak 48-kompatibel; Coba satu situasi 3 negara lulus 375/768/1440 ([TODO.md:56-70](../TODO.md)) |
| **Status** | ✅ Selesai untuk cakupan 3 negara; F4 (progres/paspor) masih INCOMPLETE ([TODO.md:34](../TODO.md)) |
| **Risiko** | Aktivitas global, bukan per negara; streak masih reset tampilan saat bolong (`dashboard-activity.mjs:84`) |
| **Lane** | @fixer, @ai-engineer, @qa-verifier |

### F3 — 48 Landmark 3D

| Item | Isi |
|---|---|
| **Outcome** | 1 miniatur landmark ikonik untuk setiap 48 negara di atlas 3D |
| **Deliverable** | `landing/world-landmarks.mjs` (registry `LANDMARKS` 48 id + `createCountryLandmarks`), `landing/world-ecosystem.mjs:77-102`, route `landing/preview.mjs:40` |
| **Acceptance gate** | 48 id unik; 21.272 tris; 28 draw group; 8 screenshot fokus; 0 console error; offline ok; node --check OK; suite tes lulus ([verify-report.json](../landing/evidence/landmarks-2026-12-25/verify-report.json), [TODO.md:13](../TODO.md)) |
| **Status** | ✅ Selesai (2026-12-25, P5) |
| **Risiko** | Budget audit ≤ 12k tris terlampaui (aktual 21.272); FPS GPU nyata belum diukur (`fps: 5` di harness swiftshader); highlight `activeCountry` belum ada (`world-ecosystem.mjs:795`); koordinat landmark belum semua dicek ulang terhadap GeoJSON |
| **Lane** | @three-d-developer, @qa-verifier |

### F4 — Dashboard F1/F2 (Onboarding, 48 Bacaan Dasar, Jurnal)

| Item | Isi |
|---|---|
| **Outcome** | Onboarding F1 (Nara, pilihan bantuan, 48 tujuan, skip, fallback) + Baca Dasar F2 48 paket (192 topik) + Jurnal Ekspedisi tampilan + PRD/roadmap dashboard |
| **Deliverable** | `landing/dashboard-onboarding.mjs`, `dashboard-basics.mjs`, `dashboard-journal-view.mjs`, `landing/country-basics.mjs`, `DASHBOARD-PRD.md`, `DASHBOARD-ROADMAP.md`, `DASHBOARD-PLAN.md`, `scripts/verify.ps1`, `README.md` (commit `6ba804e`, `6256c86`, `cd48039`, `f15f510`, `e4c7c28`) |
| **Acceptance gate** | F1: 3 mode + skip + kunjungan ulang + fallback WebGL/katalog rusak/preferensi gagal lulus ([TODO.md:39-42](../TODO.md)). F2: 48 paket HTTP 200, 192 topik, 264 URL, 153 foto, 48 bacaan dibuka di browser ([TODO.md:48-52](../TODO.md)) |
| **Status** | ✅ F1 PASS fungsional · 🟡 F2 PASS fungsional, **INCOMPLETE** untuk audit editorial per klaim & uji pengguna ([TODO.md:31-32](../TODO.md)) |
| **Risiko** | HP fisik belum diuji; Aislop folder landing 54–55/100 dengan 1 error ([TODO.md:42, 52](../TODO.md)) |
| **Lane** | @product-manager, @fixer, @qa-verifier |

---

## 2. Fase Aktif — Misi Profil Dashboard (P1–P8)

**Goal**: panel profil negara di Dashboard (Atlas 3D) tidak lagi berongga, interaktif & profesional, konten lengkap setara 48 negara, dan setiap negara punya landmark 3D khas ([TODO.md:5](../TODO.md)).

| ID | Task | Status | Bukti / gate | Lane |
|---|---|---|---|---|
| P1 | Audit panel profil + paritas 48 + audit landmark | ✅ Selesai | [PROFILE-PANEL-AUDIT.md](../PROFILE-PANEL-AUDIT.md) — 48/48 lengkap; frasa/audio 0/48 dirender; `savedPhrases` mati; landmark 6/48 (sebelum P5); bug CSS ≤900 px | @oracle |
| P2 | Kontrak konten kanonik 48 profil (B1–B12, R1–R7, PR-01..PR-20, AC-01..AC-10) | ✅ Selesai | [PROFILE-CONTENT-CONTRACT.md](../PROFILE-CONTENT-CONTRACT.md) (583 baris) | @product-manager |
| P3 | Blueprint desain panel v2 (10 blok, bottom sheet ≤900, 4 state, kontrak DOM/CSS/data `pf-*`) | ✅ Selesai | [PROFILE-PANEL-DESIGN.md](../PROFILE-PANEL-DESIGN.md) | @designer |
| P4 | Riset UI, retensi 1 tahun, sumber legal, 48 landmark | ✅ Selesai | [PROFILE-PANEL-RESEARCH.md](../PROFILE-PANEL-RESEARCH.md) | @researcher |
| P5 | Landmark 3D 48 negara | ✅ Selesai | `landing/world-landmarks.mjs`, `landing/evidence/landmarks-2026-12-25/verify-report.json`, 22/22 tes | @three-d-developer |
| **P6** | **Implementasi panel v2 (markup + CSS + wiring)** | **✅ Selesai** (2026-12-25) | `landing/dashboard-app.mjs` (+1017 baris: `pfUi` :898, `getCountryBasics` :950, `setInspectorSheet` :1179, `paintInspector` :1360, `renderAtlasInspector` :1572, `installInspectorEvents` :1653), `landing/dashboard.css` blok `PROFILE PANEL v2` :3957 (+1037 baris), `landing/dashboard-basics.mjs` `open(topic)`; `landing/evidence/profile-panel-2026-12-25/verify-report.json` → **`PASS`** (1440/1024/768/375 + 4 state + aksi tulis); 22/22 tes; `node --check` 0 | @fixer |
| P7 | Isi konten 48 negara setara sesuai kontrak (P0) | ⏳ Queued — menunggu mulai (P6 selesai) | Gelombang per kawasan ([contract:553](../PROFILE-CONTENT-CONTRACT.md)) | @product-manager + lane kawasan |
| P8 | Verifikasi akhir (tes, browser 375/768/1440, 0 console error, `verify.ps1`) | ⛔ Diblok — menunggu P7 | — | @qa-verifier |

**Gate P6 (syarat P7 boleh mulai)**
- `node --check` bersih untuk modul yang diubah.
- 9 suite tes Node pass.
- Bukti browser 375 / 768 / 1440 + 0 console error + 0 failed request; 4 state (loading/empty/error/partial) direproduksi; uji aksi tulis: simpan frasa persist setelah reload, kuis benar/salah/retry, galeri panah, tab keyboard ([PROFILE-PANEL-DESIGN.md:701](../PROFILE-PANEL-DESIGN.md), [research:484](../PROFILE-PANEL-RESEARCH.md)).
- `verify.ps1` exit 0.

**Gate P7 (gelombang konten, urut beban — [contract:553](../PROFILE-CONTENT-CONTRACT.md))**

| Gelombang | Kawasan | Jumlah negara | Gate per gelombang |
|---|---|---:|---|
| 1 | Asia Tenggara | 11 | Profil v2 + dossier + `audit-profile-parity.mjs` 0 pelanggaran |
| 2 | Asia Tengah | 5 | idem |
| 3 | Asia Timur | 5 | idem |
| 4 | Asia Selatan | 9 | idem |
| 5 | Asia Barat | 18 | idem + penutup: hapus daftar hardcode, build, `verify.ps1`, `audit-sources --online` |

Lane paralel P7 tidak berbagi file tulis: Lane A teknis (`parity.mjs`, audit, tes, route); Lane B–E konten per kawasan (`assets/profiles/<ID>.json`, `assets/dossiers/<ID>.json`); Lane F foto/lisensi ([contract:556-560](../PROFILE-CONTENT-CONTRACT.md)).

**Risiko fase aktif**
- P6 selesai; sisa untuk P8: uji visual `will-change/isolation:auto` mobile (atlas↔desk), detent sheet pakai perubahan `height` instan tanpa drag gesture, TTS audio nyata belum diverifikasi. `verify.ps1` sudah exit 0 pasca-P6 + fix `landingFiles` (K-08).
- Konten P0 butuh 17.280 kata bab + 288 frasa + 240 fakta + 240 etika + 480 glosarium + ≥40 foto baru ([contract:540-547](../PROFILE-CONTENT-CONTRACT.md)) — beban riset tinggi (frasa, etika, foto).
- Sumber bisa memblokir bot (Britannica 403, Met 429, beberapa NTO) → perlu verifikasi manual ([research:460](../PROFILE-PANEL-RESEARCH.md)).
- Landmark 21.272 tris di atas target; risiko FPS di perangkat rendah ([TODO.md:20](../TODO.md)).

---

## 3. Fase Berikut (setelah P0 48/48)

### F5 — Kedalaman P1 (48 negara)

| Item | Isi |
|---|---|
| **Outcome** | Konten 48 negara naik ke tier P1: bab 5 (`sejarah`, `kuliner`) ≥ 250 kata, frasa 12, etika 8, glosarium 20, fakta 8, foto 8, tetangga 4, latihan lebih banyak, `overview` 80–120 kata |
| **Deliverable** | Profil v2 + dossier versi P1 untuk 48 negara; latihan listen 12 / build 6 / dialog 4×4 / route 6×6 |
| **Acceptance gate** | 48/48 P1 lulus validator; `verify.ps1` exit 0; bukti browser |
| **Status** | ⏳ Queued — **tidak boleh mulai sebelum P0 48/48** ([contract:562](../PROFILE-CONTENT-CONTRACT.md)) |
| **Risiko** | Beban riset bahasa & budaya tinggi; kualitas sumber |
| **Lane** | @product-manager, lane kawasan, @fixer, @qa-verifier |

### F6 — Pengalaman P2 + Retensi

| Item | Isi |
|---|---|
| **Outcome** | Bab 7 (`alam`, `kehidupan-kini`) ≥ 350 kata, frasa 24, glosarium 40, listen 18 / build 9 / dialog 6×4 / route 9; SRS interval 1/3/7/14/30/60/120/240 hari; tantangan harian lintas 48 negara; audio rekaman berlisensi; generalisasi ruang Jepang ke 48 negara (atau hapus sampai setara) |
| **Deliverable** | Dossier P2 48 negara; modul SRS + jadwal; pool tantangan harian 48; aset audio; soft streak |
| **Acceptance gate** | 48/48 P2 lulus; SRS teruji (jadwal jatuh tempo, variasi soal); tantangan harian 48 negara; bukti browser 4 state; metrik retensi mulai dikumpulkan (baseline, bukan klaim) |
| **Status** | ⏳ Queued — hanya setelah 48/48 P1 ([contract:571](../PROFILE-CONTENT-CONTRACT.md)) |
| **Risiko** | Klaim "retensi 1 tahun" baru sah setelah data 180/365 hari ([research:483](../PROFILE-PANEL-RESEARCH.md)); audio rekaman butuh lisensi suara |
| **Lane** | @product-manager, @fixer, @ai-engineer, @qa-verifier |

### F7 — Rilis & Deploy Statis Final

| Item | Isi |
|---|---|
| **Outcome** | Build statis final `dist/` lolos semua gate, siap dipublikasikan |
| **Deliverable** | `dist/` hasil `node scripts/build-static.mjs`; `verify.ps1` exit 0; arsip bukti final |
| **Acceptance gate** | `verify.ps1` exit 0; 48 profil + 48 kartu + 48 basics + index; tanpa `.env`/modul server; bukti browser 375/768/1440/1024; HP fisik diuji atau dicatat UNVERIFIED |
| **Status** | ⏳ Queued — deploy butuh persetujuan user (STOP-GATE) |
| **Risiko** | AI publik butuh backend auth + rate limit + kuota ([TODO.md:76](../TODO.md)); tidak ada CI (F-K07) |
| **Lane** | @devops, @qa-verifier, @reviewer |

---

## 4. Cara Agent Memakai Roadmap Ini

1. **Mulai dari papan aktif**: baca [TODO.md](../TODO.md) → cek fase aktif dan status P1–P8. Jangan mulai dari daftar ini bila TODO berbeda; TODO menang untuk status, dokumen ini untuk urutan dan gate.
2. **Cek gate sebelum mulai**: P7 tidak boleh mulai sebelum gate P6 lulus; P0 48/48 harus lulus sebelum P1 ([AGENTS.md:154](../AGENTS.md)); P2 hanya setelah P1 48/48.
3. **Jangan lompat fase**: pekerjaan di luar gate yang belum lulus masuk backlog, bukan dikerjakan paralel menyentuh file fase aktif.
4. **Ambil write scope eksklusif**: satu file satu penulis; lane paralel hanya bila scope disjoin ([AGENTS.md:37, 100-118](../AGENTS.md)).
5. **Update papan setelah kerja**: status di TODO (`⏳ Queued`, `🔄 Running`, `🔍 Review`, `♻️ Retry`, `✅ Done`, `⛔ Blocked`) + kolom bukti wajib terisi untuk `✅`; status fitur → [FEATURES.md](FEATURES.md).
6. **Selesai = bukti**: node --check → tes → build → verify.ps1 exit 0 → browser 375/768/1024/1440 (0 console error, 0 failed request) → screenshot + `path:baris` ([AGENTS.md:187](../AGENTS.md)).
7. **Laporan subagent 6 baris** (Ringkasan / Klaim / Bukti / Yang tidak diketahui / Risiko) sesuai kontrak laporan.
