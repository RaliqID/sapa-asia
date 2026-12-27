# Peta Dokumen — Sapa Asia

Indeks dokumen untuk manusia dan AI agent. Mulai dari `AGENTS.md` di root.

## Urutan baca

| Urutan | Dokumen | Isi | Kapan dibaca |
|---|---|---|---|
| 0 | [`AGENTS.md`](../AGENTS.md) | Kontrak kerja agent: aturan emas, lane, perintah, gotcha | Setiap sesi, sebelum apa pun |
| 1 | [`TODO.md`](../TODO.md) | Papan kerja aktif (P1–P8) + bukti | Setiap mulai kerja |
| 2 | [`docs/PRD.md`](PRD.md) | PRD produk: masalah, pengguna, scope, requirement, acceptance | Sebelum mendesain/mengubah fitur |
| 3 | [`docs/ROADMAP.md`](ROADMAP.md) | Fase, gate, urutan eksekusi, status | Sebelum memilih pekerjaan |
| 4 | [`docs/FEATURES.md`](FEATURES.md) | Katalog fitur + status nyata + bukti | Saat cek "ini sudah ada belum?" |
| 5 | [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) | Peta file, data flow, route, build, storage | Sebelum menyentuh kode |
| 6 | [`docs/WORKFLOW.md`](WORKFLOW.md) | SOP agent: lane, delegasi, gate, laporan, STOP-GATE | Saat koordinasi/mendelegasikan |
| 7 | [`docs/QA-VERIFICATION.md`](QA-VERIFICATION.md) | Perintah verifikasi, Playwright, 4 state, checklist | Sebelum klaim selesai |
| 8 | [`docs/IMPLEMENTATION-PLAN.md`](IMPLEMENTATION-PLAN.md) | Rencana teknis misi berjalan (P6–P8) + gelombang konten | Saat eksekusi misi |
| 9 | [`docs/GLOSSARY.md`](GLOSSARY.md) | Istilah domain, teknis, dan agent | Saat ada istilah ambigu |

## Spesifikasi & artefak khusus (sumber detail)

| Dokumen | Isi |
|---|---|
| [`DESIGN.md`](../DESIGN.md) | Sistem desain: palet, tipografi, radius, motion, dua act |
| [`PROFILE-PANEL-DESIGN.md`](../PROFILE-PANEL-DESIGN.md) | Blueprint panel profil v2: IA 10 blok, responsif, 4 state, kontrak DOM/CSS/data, checklist acceptance |
| [`PROFILE-PANEL-AUDIT.md`](../PROFILE-PANEL-AUDIT.md) | Audit panel v1 + paritas 48 negara + audit landmark 3D (gap list P0/P1/P2) |
| [`PROFILE-CONTENT-CONTRACT.md`](../PROFILE-CONTENT-CONTRACT.md) | Kontrak konten kanonik 48 profil: blok B1–B12, hukum kesetaraan, skema, audit paritas, P0/P1/P2 |
| [`PROFILE-PANEL-RESEARCH.md`](../PROFILE-PANEL-RESEARCH.md) | Riset online: referensi UI, retensi 1 tahun, sumber data legal, ide interaktif, 48 landmark |
| [`MINIGAME-OVERHAUL-PLAN.md`](MINIGAME-OVERHAUL-PLAN.md) | Rencana overhaul Pulau Festival 3D: musik, duduk, WASD, aksesori, cuaca/langit/awan, HUD, minimap, pointer lock, loading & transisi (dibaca sebelum menyentuh minigame 3D) |
| [`docs/arahan/`](arahan/) | Materi arahan asli (guidebook lomba, video referensi) |

## Memori repo (root)

| File | Isi |
|---|---|
| [`DECISION_LOG.md`](../DECISION_LOG.md) | Keputusan + alasan + tanggal + bukti |
| [`ENGINEERING-LESSONS.md`](../ENGINEERING-LESSONS.md) | Pelajaran teknis dari insiden nyata |
| [`REJECTED-APPROACHES.md`](../REJECTED-APPROACHES.md) | Pendekatan yang ditolak + alasan |
| [`KNOWN-ISSUES.md`](../KNOWN-ISSUES.md) | Isu terbuka + prioritas + `file:baris` |

## Dokumen legacy (sumber historis, sudah dirangkum di `docs/`)

- [`PLAN.md`](../PLAN.md) — rencana induk awal landing interaktif
- [`LANDING-PLAN.md`](../LANDING-PLAN.md) — rencana teknis landing Three.js
- [`LANDING-ROADMAP.md`](../LANDING-ROADMAP.md) — roadmap landing
- [`DASHBOARD-PRD.md`](../DASHBOARD-PRD.md) — PRD dashboard (jelajah bebas)
- [`DASHBOARD-ROADMAP.md`](../DASHBOARD-ROADMAP.md) — roadmap F1–F5 dashboard
- [`DASHBOARD-PLAN.md`](../DASHBOARD-PLAN.md) — rencana teknis dashboard
- [`COUNTRY-PROFILE-PLAN.md`](../COUNTRY-PROFILE-PLAN.md) — standar 48 profil negara
- [`README.md`](../README.md) — cara mulai cepat + ringkasan repo

## Aturan sinkronisasi

- Dokumen di `docs/` adalah **ringkasan kanonik**; file di root tetap jadi referensi detail/historis.
- Setiap perubahan status fitur → update `TODO.md` dan `docs/FEATURES.md`.
- Setiap keputusan arsitektur/produk baru → tambah entri `DECISION_LOG.md`.
- Setiap bug/insiden yang terulang → tambah `ENGINEERING-LESSONS.md` dan `REJECTED-APPROACHES.md` bila relevan.
