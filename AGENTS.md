# AGENTS.md — Sapa Asia · Panduan Kerja untuk AI Agent

Repo: `C:\Users\raso8\projects\Sapa Asia` · Runtime: Node 24 (zero npm deps) · PowerShell 5.1 · Windows
Produk: 3D atlas interaktif 48 negara Asia + dashboard belajar "Jurnal Ekspedisi" (bahasa Indonesia).

File ini adalah **kontrak kerja utama** untuk semua AI agent (Manus/Claude/Codex/opencode) yang mengubah repo ini.
Baca ini dulu, lalu `TODO.md` (papan kerja aktif) dan `docs/README.md` (peta dokumen).

---

## 1. Urutan Baca Wajib

1. `AGENTS.md` (file ini) — aturan main.
2. `TODO.md` — misi aktif, status board, bukti.
3. `docs/README.md` — peta dokumen & kapan membacanya.
4. `docs/PRD.md` — apa yang dibangun & kenapa (requirement, acceptance).
5. `docs/ROADMAP.md` — fase, gate, urutan eksekusi.
6. `docs/FEATURES.md` — katalog fitur + status nyata (jangan klaim tanpa cek).
7. `docs/ARCHITECTURE.md` — peta file, data flow, route, build.
8. `docs/WORKFLOW.md` — SOP lane, delegasi, gate, laporan.
9. `docs/QA-VERIFICATION.md` — cara membuktikan pekerjaan (perintah + Playwright).
10. `docs/KNOWN-ISSUES.md`, `DECISION_LOG.md`, `ENGINEERING-LESSONS.md`, `REJECTED-APPROACHES.md` — memori repo.
11. `docs/IMPLEMENTATION-PLAN.md` — rencana teknis misi berjalan.
12. Spesifikasi desain & konten: `DESIGN.md`, `PROFILE-PANEL-DESIGN.md`, `PROFILE-CONTENT-CONTRACT.md`, `PROFILE-PANEL-AUDIT.md`, `PROFILE-PANEL-RESEARCH.md`.

### Dokumen legacy (tetap berlaku sebagai sumber, sudah dirangkum di `docs/`)
`PLAN.md`, `LANDING-PLAN.md`, `LANDING-ROADMAP.md`, `DASHBOARD-PRD.md`, `DASHBOARD-ROADMAP.md`, `DASHBOARD-PLAN.md`, `COUNTRY-PROFILE-PLAN.md`.

---

## 2. Aturan Emas (Non-Negosiasi)

1. **Bukti > klaim.** "Selesai" hanya sah dengan output perintah, `path:baris`, URL, atau screenshot. Tanpa bukti = `UNVERIFIED`.
2. **Status jujur**: `PASS` / `FAILED` / `INCOMPLETE` / `UNVERIFIED` / `BLOCKED`. Dilarang menulis "sudah jalan" tanpa bukti. Dilarang halusinasi.
3. **Jangan mengubah/menghapus tes agar hijau.** Test yang berubah karena kontrak baru diubah **sengaja + dicatat** (lihat `PROFILE-CONTENT-CONTRACT.md` §4.4).
4. **STOP-GATE**: aksi ireversibel (`git commit`, `git push`, `git push --force`, hapus data, migrasi destruktif, deploy) WAJIB persetujuan eksplisit user. Tidak ada auto-approve.
5. **Satu file satu penulis.** Lane paralel tidak boleh berbagi file tulis. Lihat §5.
6. **Esc apa pun yang berasal dari data/user**: `escapeHtml()` untuk data ke markup; jangan pernah interpolasi mentah.
7. **Anti-slop**:
   - Kode: tanpa komentar naratif AI, tanpa `as any`, tanpa `catch {}` kosong, fungsi wajar (<100 baris).
   - UI: tanpa emoji sebagai ikon (pakai SVG inline), tanpa gradient ungu-biru, tanpa `transition: all`, tanpa `backdrop-filter` baru (kecuali `.site-header`), kontras AA, tidak pecah di 375px.
   - Copy: tanpa klise AI ("elevate/seamless/powerless/next-gen"), tanpa em-dash di teks UI baru, klaim sesuai kenyataan.
   - 4 state wajib untuk UI baru: Loading, Empty, Error (+ retry), Partial.
8. **Tanpa dependency baru** untuk hal yang 5 baris selesai. Zero npm deps adalah prinsip repo.
9. **Port**: dilarang hardcode 3000/8080/5000. `landing/preview.mjs` sudah punya port hunt (`EADDRINUSE` → port+1). Jangan matikan server user di port yang sedang ia pakai (cek `Get-NetTCPConnection`).
10. **Jangan mengarang data.** Field yang belum ada ditandai/dihilangkan dengan pesan jujur; konten harus bersumber (URL + nama sumber + lisensi).

---

## 3. Perintah Kunci

```powershell
# Jalankan server preview (dev). URL dicetak di stdout; EADDRINUSE → port+1
node landing\preview.mjs
$env:PORT='4430'; node landing\preview.mjs      # port pilihan sendiri (untuk lane test)

# Cek sintaks
node --check landing\dashboard-app.mjs

# Test suite (WAJIB daftar file eksplisit; path folder gagal)
$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName
node --test $files

# Build statis → dist/
node scripts\build-static.mjs

# Gerbang rilis (sintaks + tes + build + verifikasi dist + cek kebocoran rahasia)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify.ps1   # exit 0 = lolos
```

Login demo untuk QA dashboard: buka `/masuk?next=%2Fdashboard` → klik `#demo-login-btn:enabled` (pola: `landing/qa/dashboard-browser.mjs:83-100`). Jangan melemahkan auth untuk testing.

Playwright tersedia: `$env:SAPA_PLAYWRIGHT = "$env:TEMP\opencode\pw-runner\node_modules\playwright-core\index.mjs"`; chromium args `['--use-angle=swiftshader','--enable-unsafe-swiftshader']`. Detail: `docs/QA-VERIFICATION.md`.

---

## 4. Peta Data & File (ringkas — lengkap di `docs/ARCHITECTURE.md`)

| Data | Path | Cakupan |
|---|---|---|
| Konten editorial 48 negara | `assets/profiles/<ID>.json` | 48/48 (summary, 3 facts, 3 sections, 4 photos) |
| Fakta cakupan 48 | `landing/asia-facts.mjs` (`ASIA_FACTS`) | 48/48 (capital, language, script, reading, meaning, lang, summary, etiquette, neighbors×3) |
| Katalog atlas | `assets/geo/country-catalog.json` | 48/48 + `labelCoordinates` |
| Paket "Dasar" | `/landing/profile/basics/<ID>.json` (render `landing/profile.mjs`, route `landing/preview.mjs:229-250`) | 48/48 |
| Kartu panel | `/landing/profile/data/<ID>.json` → `renderCountryCard` hanya `{id, summary, photo, photos, complete}` | 48/48 |
| Halaman profil | `/profil/<slug>` (SSR `landing/profile.mjs`) | 48/48 |
| Misi/ekspedisi | `landing/expedition-data.mjs` | **3 negara** (JPN, IDN, KOR) |
| Konten featured | `FEATURED_LAB` (`landing/dashboard-app.mjs:34-119`) | **6 negara** (JPN, IDN, KOR, SGP, TUR, JOR) |
| Landmark 3D | `landing/world-landmarks.mjs` (registry 48 + `createCountryLandmarks`) | **48/48** |
| Ecosystem 3D | `landing/world-ecosystem.mjs` | memanggil landmark registry |
| Panel profil dashboard | `landing/dashboard-app.mjs` (`pfUi` :898, `getCountryBasics` :950, `setInspectorSheet` :1179, `paintInspector` :1360, `renderAtlasInspector` :1572, `installInspectorEvents` :1653) + `landing/dashboard.css` blok `PROFILE PANEL v2` :3957 | v2 sudah aktif (P6 ✅) |
| Auth | `landing/auth.mjs`, `landing/auth-page.mjs`, `landing/auth-config.mjs` | demo session + Google OIDC opsional |
| Build | `scripts/build-static.mjs` → `dist/` | 48 profil + 48 kartu + 48 basics + index |
| Bukti QA | `landing/evidence/<topik-tanggal>/` | screenshot + JSON/log |

Prefix ID negara: ISO3 (JPN, IDN, KOR, SGP, TUR, JOR, AFG, ... 48). Asia: Asia Timur 5, Asia Tenggara 11, Asia Selatan 9, Asia Tengah 5, Asia Barat 18.

---

## 5. Lane Ownership (siapa menulis apa)

| Jenis pekerjaan | Agent | Contoh file |
|---|---|---|
| PRD, kontrak konten, prioritas | `@product-manager` | `docs/PRD.md`, `PROFILE-CONTENT-CONTRACT.md` |
| UI/CSS/layout/motion/blueprint desain | `@designer` | `PROFILE-PANEL-DESIGN.md`, `landing/dashboard.css` (desain) |
| Implementasi, bugfix, wiring | `@fixer` | `landing/dashboard-app.mjs`, `landing/dashboard.css` |
| Arsitektur, root-cause, audit | `@oracle` | `PROFILE-PANEL-AUDIT.md` (read-only) |
| Review diff / kualitas | `@reviewer` | (read-only) |
| Keamanan (OWASP, auth, secret) | `@security-reviewer` | (read-only) |
| QA browser E2E / acceptance | `@qa-verifier` | `landing/evidence/**` |
| 3D/Three.js/landmark | `@three-d-developer` | `landing/world-landmarks.mjs`, `world-ecosystem.mjs` |
| Riset online/referensi | `@researcher` | `PROFILE-PANEL-RESEARCH.md` |
| Dokumentasi | `@doc-writer` | `docs/**`, memori root |
| Eksplorasi kode (read-only) | `@explorer` | — |
| CI/CD, build, rilis | `@devops` | `scripts/**` |
| AI/LLM (Nara, prompt, RAG) | `@ai-engineer` | `landing/nara-study-api.mjs` |

Aturan lane: setiap agent diberi **write scope eksklusif** (daftar file). Lane paralel hanya jika scope disjoin. Lane audit/desain membaca kode tetapi tidak mengubahnya.

---

## 6. Alur Kerja (ringkas)

```
FRAME → PLAN (TODO.md board) → DISPATCH lane → BUILD → VERIFY → QA → REPORT → update TODO
```

- **Papan TODO** (`TODO.md`): status resmi `⏳ Queued`, `🔄 Running`, `🔍 Review`, `♻️ Retry`, `✅ Done`, `⛔ Blocked`. Status `✅` WAJIB punya kolom bukti terisi.
- **Verifikasi** sebelum klaim: `node --check` → test suite → (UI) Playwright 375/768/1024/1440 + 0 console error + 0 failed request → build/verify.ps1.
- **Laporan subagent = 6 baris**:

```
Ringkasan: <file diubah, fungsi ditambah/diubah>
Klaim: <fitur/fix yang diklaim bekerja>
Bukti: <output test/lint/build, path:baris, screenshot>
Yang tidak diketahui: <edge case yang belum tercover>
Risiko: <breaking change, kebutuhan migrasi>
```

- **Reject**: klaim tanpa bukti, test diubah agar hijau, slop, scope bolong → kembalikan ke agent dengan `file:baris` + instruksi spesifik (maks 2 putaran, lalu eskalasi ke user).
- Detail lengkap: `docs/WORKFLOW.md`.

---

## 7. Misi Aktif (per 2026-12-25, lihat `TODO.md`)

Misi **Profil Dashboard** — panel profil negara padat-interaktif, 48 negara setara, 48 landmark 3D:

- P1 audit ✅ · P2 kontrak konten ✅ · P3 desain ✅ · P4 riset ✅ · P5 landmark 3D ✅ · P6 panel v2 ✅ (2026-12-25: evidence PASS 4 viewport + 4 state, tes 22/22, `verify.ps1` exit 0)
- P7 isi konten 48 negara P0 ⏳ — acuan `PROFILE-CONTENT-CONTRACT.md` §8 (gelombang per kawasan); dapat mulai
- P8 QA final ⛔ (setelah P7)
- P9 dokumentasi induk ✅ (`AGENTS.md`, `docs/**`, memori root)

Jangan lompati gate: P7 baru boleh dimulai setelah P6 lulus; P0 48/48 harus lulus sebelum P1 (kedalaman) dimulai.

---

## 8. Memori Repo

| File | Isi |
|---|---|
| `TODO.md` | Papan kerja + bukti |
| `DECISION_LOG.md` | Keputusan + alasan + tanggal |
| `ENGINEERING-LESSONS.md` | Pelajaran teknis dari insiden nyata |
| `REJECTED-APPROACHES.md` | Pendekatan yang ditolak + alasan |
| `KNOWN-ISSUES.md` | Isu/bug terbuka + prioritas + `file:baris` |

Setiap selesai kerja signifikan (bug fix, fitur, keputusan arsitektur), update file terkait. Jangan menulis klaim tanpa dasar.

---

## 9. Gotcha Cepat (detail di `ENGINEERING-LESSONS.md`)

- `landing/preview.mjs` menyimpan route map **fixed saat boot** → modul `.mjs` baru WAJIB didaftarkan di route list dan server di-restart.
- Modul `.mjs` baru juga WAJIB masuk `landingFiles` di `scripts/build-static.mjs` — kalau tidak, impor relatif putus di `dist/` dan `verify.ps1` step 5 gagal (insiden K-08 `world-landmarks.mjs`).
- `scripts/verify.ps1` wajib ber-BOM (PS 5.1) — BOM hilang → em-dash jadi mojibake.
- `renderAtlasInspector` dipanggil dari beberapa titik; jaga state UI (`pfUi`) agar tidak reset saat negara sama.
- `.atlas-inspector.is-country-open` (0,2,0) pernah menimpa media query `width:100%` (0,1,0) → overflow di 375px.
- Beberapa handler legacy (`#insp-speak-btn`, `#insp-save-phrase`) menempel ke elemen yang tidak pernah dirender — waspada dead code.
- Path .NET (`[IO.File]`) tidak mengikuti `cd` PowerShell — pakai path absolut.
- Tes Node butuh daftar file eksplisit, bukan path folder.
- Server test: jalankan dengan `Start-Process cmd /c ...` di port sendiri; matikan via `Get-NetTCPConnection -LocalPort <port>` → `Stop-Process`.

---

## 10. Definisi "Selesai"

Sebuah pekerjaan dinyatakan selesai bila: acceptance criteria fase terpenuhi, `node --check` bersih, test suite pass, `node scripts\build-static.mjs` sukses, `scripts\verify.ps1` exit 0, bukti browser (untuk UI) 375/768/1024/1440 + 0 console error + 0 failed request, `TODO.md` ter-update dengan bukti, dan memori repo (jika perlu) ter-update.
