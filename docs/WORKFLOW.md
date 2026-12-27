# WORKFLOW — SOP Agent di Repo Sapa Asia

Turunan operasional dari `AGENTS.md`. Wajib dibaca bersama `TODO.md` (papan kerja) dan `docs/IMPLEMENTATION-PLAN.md`.

---

## 1. Peran & lane ownership

| Jenis pekerjaan | Agent | Contoh file yang boleh ditulis |
|---|---|---|
| PRD, kontrak konten, prioritas | `@product-manager` | `docs/PRD.md`, `PROFILE-CONTENT-CONTRACT.md`, `assets/profiles/**`, `assets/dossiers/**` (lane konten) |
| UI/CSS/layout/motion/blueprint desain | `@designer` | `PROFILE-PANEL-DESIGN.md`, usulan CSS (diserahkan ke @fixer untuk ditulis ke `dashboard.css`) |
| Implementasi, bugfix, wiring | `@fixer` | `landing/dashboard-app.mjs`, `landing/dashboard.css`, `landing/dashboard-basics.mjs` |
| Arsitektur, root-cause, audit | `@oracle` | read-only; menulis laporan audit (mis. `PROFILE-PANEL-AUDIT.md`) |
| Review diff / kualitas | `@reviewer` | read-only; laporan review |
| Keamanan (OWASP, auth, secret) | `@security-reviewer` | read-only; laporan temuan |
| QA browser E2E / acceptance | `@qa-verifier` | `landing/evidence/**`, harness di folder evidence |
| 3D/Three.js/landmark | `@three-d-developer` | `landing/world-landmarks.mjs`, `landing/world-ecosystem.mjs` |
| Riset online/referensi | `@researcher` | `PROFILE-PANEL-RESEARCH.md` |
| Dokumentasi | `@doc-writer` | `docs/**`, `KNOWN-ISSUES.md`, `DECISION_LOG.md`, `ENGINEERING-LESSONS.md`, `REJECTED-APPROACHES.md` |
| Eksplorasi kode | `@explorer` | read-only |
| CI/CD, build, rilis | `@devops` | `scripts/**`, `jalankan.bat` |
| AI/LLM (Nara, prompt) | `@ai-engineer` | `landing/nara-study-api.mjs` |

**Aturan "satu file satu penulis"** (`AGENTS.md` §2.5):
- Setiap task dispatch wajib menyertakan **daftar write scope eksklusif**.
- Dua lane hanya boleh jalan paralel bila write scope-nya disjoin (tidak berbagi file).
- Lane audit/desain/riset membaca kode nyata tetapi tidak mengubahnya.
- Lane konten per negara aman paralel: satu negara = `assets/profiles/<ID>.json` + `assets/dossiers/<ID>.json` (file berbeda per negara) — lihat `PROFILE-CONTENT-CONTRACT.md:556-560`.
- Bila dua lane butuh file sama (mis. `dashboard-app.mjs`), serialkan: lane kedua menunggu yang pertama selesai + terverifikasi.

---

## 2. Siklus kerja

```text
FRAME → PLAN (TODO.md) → DISPATCH lane → IMPLEMENT → VERIFY → QA → REPORT → update TODO + memori
```

| Tahap | Isi | Output |
|---|---|---|
| FRAME | Baca `AGENTS.md`, `TODO.md`, dokumen terkait (`docs/README.md` urutan baca) | scope + acceptance |
| PLAN | Pecah jadi task; tulis/ubah baris di `TODO.md` (ID, owner, status, bukti) | papan TODO ter-update |
| DISPATCH | Beri subagent: misi, write scope eksklusif, sumber wajib, acceptance, format laporan | prompt lane |
| IMPLEMENT | Kode/perubahan nyata; tanpa dependency baru; tanpa melanggar anti-slop | diff |
| VERIFY | `node --check` → tes → build → `verify.ps1` → (UI) browser | output perintah |
| QA | Playwright 375/768/1024/1440, 4 state, 0 console error, 0 failed request | folder evidence |
| REPORT | Laporan 6 baris + bukti `path:baris` | laporan |
| CLOSE | Update `TODO.md` status + bukti; update memori repo bila perlu | — |

### 2.1 Status resmi `TODO.md`

| Status | Arti | Syarat |
|---|---|---|
| `⏳ Queued` | belum mulai | prasyarat tercatat |
| `🔄 Running` | lane aktif | owner terisi |
| `🔍 Review` | menunggu review/verifikasi independen | bukti awal ada |
| `♻️ Retry` | dikembalikan karena bukti kurang/gagal | alasan + instruksi perbaikan |
| `✅ Done` | selesai terverifikasi | **kolom bukti WAJIB terisi** (path:baris / output / screenshot) |
| `⛔ Blocked: <alasan>` | terblokir | alasan + task yang ditunggu |

---

## 3. Hard rules

1. **Tanpa klaim tanpa bukti.** "Selesai" sah hanya dengan output perintah, `path:baris`, URL, atau screenshot. Tanpa itu = `UNVERIFIED`.
2. **Status jujur**: `PASS` / `FAILED` / `INCOMPLETE` / `UNVERIFIED` / `BLOCKED`.
3. **Jangan mengubah/menghapus tes agar hijau.** Perubahan tes yang disengaja (kontrak baru) dicatat di `PROFILE-CONTENT-CONTRACT.md` §4.4 dan laporan.
4. **No `catch {}` kosong** tanpa alasan tertulis.
5. **No `transition: all`** (pakai properti spesifik; `@media (prefers-reduced-motion: no-preference)` untuk animasi baru).
6. **No emoji sebagai ikon** — pakai SVG inline.
7. **No `as any`** (JS murni tanpa TS; tetap: tanpa komentar naratif).
8. **Escape HTML**: semua data/user ke markup lewat `escapeHtml()` (`dashboard-app.mjs:130-134`) atau `html()` (`profile.mjs:68-70`).
9. **Jangan hardcode port 3000/8080/5000.** `preview.mjs` sudah port hunt (`:297-305`); untuk tes pakai `$env:PORT` sendiri; jangan matikan server user di port yang sedang dipakai — cek `Get-NetTCPConnection -LocalPort <port>` dulu.
10. **Route map fixed saat boot**: modul `.mjs` baru wajib didaftarkan di `preview.mjs` routes + `scripts/build-static.mjs` `landingFiles`, lalu restart server.
11. **Jangan mengarang data.** Field belum ada → tandai/tampilkan pesan jujur (`pf-missing`), bukan karangan.
12. **Anti-slop copy**: tanpa klise AI ("elevate/seamless/powerful/next-gen"), tanpa em-dash di teks UI baru, tanpa klaim palsu.

---

## 4. STOP-GATE (persetujuan eksplisit user)

WAJIB berhenti dan minta persetujuan eksplisit sebelum:

- `git commit`, `git push`, `git push --force`
- hapus data / hapus file massal / `rm -rf` di luar `dist/`
- migrasi destruktif (ubah bentuk data yang sudah terbit, hapus field lama)
- deploy / publikasi
- menambah dependency npm / mengubah stack

Bot **tidak boleh auto commit/push**. Selesai kerja = file tertulis + terverifikasi + dilaporkan; commit hanya atas perintah user.

---

## 5. Kontrak laporan subagent (6 baris)

```text
Ringkasan: <file diubah, fungsi ditambah/diubah>
Klaim: <fitur/fix yang diklaim bekerja>
Bukti: <output test/lint/build, path:baris, screenshot>
Yang tidak diketahui: <edge case yang belum tercover>
Risiko: <breaking change, kebutuhan migrasi>
```

Aturan bukti: sebut `path:baris` nyata; untuk UI sebut ukuran viewport + hasil console; untuk data sebut jumlah (mis. `48/48`).

---

## 6. Gate kualitas & penolakan

| Gate | Lulus bila |
|---|---|
| Sintaks | `node --check` exit 0 untuk semua file `.mjs` yang diubah |
| Tes | `$f = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName; node --test $f` → 0 fail |
| Build | `node scripts/build-static.mjs` → `BUILD OK` |
| Gate rilis | `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1` → exit 0 |
| UI | screenshot 375/768/1024/1440; 0 console error; 0 failed request; `scrollWidth === innerWidth`; 4 state |
| Anti-slop | `uislop_scan` ≤ 25 / `aislop_scan` ≤ 25 (bila tool tersedia); grep `transition: all` = 0 di blok baru |

**Penolakan**: klaim tanpa bukti, test diubah agar hijau, `catch {}` kosong, slop, scope bolong → kembalikan ke agent dengan `file:baris` + instruksi spesifik. **Maks 2 putaran koreksi**, lalu eskalasi ke user (dicatat di `TODO.md` + laporan).

---

## 7. Konvensi bukti

- Folder: `landing/evidence/<topik-tanggal>/` — contoh nyata: `landmarks-2026-12-25/`, `profile-panel-2026-12-25/`, `dashboard-basics/`, `dashboard-journal/`, `dashboard-onboarding/`, `nara-practice/`.
- Isi minimum: screenshot (PNG/JPG) + `verify-report.json` / `matrix.json` + log server (`server.log`).
- Harness oke bila disimpan bersama bukti (mis. `landmarks-2026-12-25/verify.mjs`, `profile-panel-2026-12-25/verify.mjs`).
- Bukti ditulis apa adanya termasuk kegagalan (`status: FAILED`, `failure` stack) — jangan diedit agar hijau.
- Jangan menaruh video/aset biner besar baru tanpa izin (repo memakai git biasa, tanpa LFS).

---

## 8. Update memori repo — kapan menulis apa

| Kejadian | File | Format minimal |
|---|---|---|
| Keputusan produk/arsitektur/desain/data yang mengikat | `DECISION_LOG.md` | tanggal (YYYY-MM-DD) + keputusan + alasan + bukti `path:baris` |
| Bug/insiden nyata, root cause, pelajaran berulang | `ENGINEERING-LESSONS.md` | gejala → penyebab → bukti → aturan pencegahan |
| Pendekatan yang dicoba/diusulkan lalu ditolak | `REJECTED-APPROACHES.md` | pendekatan → alasan tolak → pengganti |
| Isu terbuka / bug diketahui | `KNOWN-ISSUES.md` | ID, prioritas, lokasi `file:baris`, status, bukti |
| Progress task + bukti | `TODO.md` | status resmi + kolom bukti |

Aturan: hanya fakta yang ada buktinya; tanggal ISO; jangan duplikat; kalau usang → update/hapus baris lama.

---

## 9. Perintah cepat

```powershell
# Server preview (dev). URL dicetak di stdout; EADDRINUSE → port+1
node landing\preview.mjs
$env:PORT='4430'; node landing\preview.mjs          # port pilihan sendiri (lane tes)

# Sintaks satu file
node --check landing\dashboard-app.mjs

# Semua tes (WAJIB daftar file eksplisit, bukan path folder)
$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName
node --test $files

# Build statis → dist/
node scripts\build-static.mjs

# Gate rilis (exit 0 = lolos)
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify.ps1

# Stop server di port tertentu (cek dulu sebelum kill)
Get-NetTCPConnection -LocalPort 4430 -State Listen | Select-Object OwningProcess
Stop-Process -Id <pid>
```

Login demo untuk QA: `/masuk?next=%2Fdashboard` → klik `#demo-login-btn:enabled` (pola `landing/qa/dashboard-browser.mjs:83-88`). Playwright: `$env:SAPA_PLAYWRIGHT = "$env:TEMP\opencode\pw-runner\node_modules\playwright-core\index.mjs"`. Detail: `docs/QA-VERIFICATION.md`.

---

## 10. Definisi "Selesai"

Acceptance fase terpenuhi; `node --check` bersih; tes pass; build sukses; `verify.ps1` exit 0; bukti browser (untuk UI) 375/768/1024/1440 + 0 console error + 0 failed request; `TODO.md` ter-update dengan bukti; memori repo ter-update bila ada keputusan/pelajaran baru; tidak ada commit/push tanpa persetujuan user.
