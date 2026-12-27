# REJECTED-APPROACHES — Sapa Asia

Pendekatan yang ditolak beserta alasannya. Setiap entri wajib punya dasar (audit, desain, riset, atau kode nyata). Format: pendekatan → alasan ditolak → pengganti → bukti.

---

## Ringkasan

| ID | Ditolak | Pengganti | Sumber dasar |
|---|---|---|---|
| R-01 | 4 foto terkubur di `<details>` tertutup | Galeri foto terlihat (horizontal, snap, panah) | `PROFILE-PANEL-AUDIT.md:137`; `PROFILE-PANEL-DESIGN.md:27,137,692` |
| R-02 | 4 CTA bertumpuk | Footer sticky: 1 primary + 2 ikon | `PROFILE-PANEL-AUDIT.md:139`; `PROFILE-PANEL-DESIGN.md:695` |
| R-03 | `mini-mission-dots` = 4 `<span>` statis (hanya 3 negara) | 4 tombol: tahap misi (3 negara) / 4 topik Dasar (45 negara) | `PROFILE-PANEL-AUDIT.md:136`; `PROFILE-PANEL-DESIGN.md:693` |
| R-04 | Hardcode `FEATURED_LAB`/`expeditionCountries` sebagai pembeda 6/3 | Kontrak paritas 48 negara; hapus daftar hardcode | `PROFILE-PANEL-AUDIT.md:241`; `PROFILE-CONTENT-CONTRACT.md:503,548,580` |
| R-05 | Tag "Audio" untuk `completeIds` | Tag sesuai makna nyata (kelengkapan editorial); `completeIds` dari `index.json` | `PROFILE-PANEL-AUDIT.md:237`; kode `dashboard-app.mjs:854,1829` |
| R-06 | `transition: all` | Properti spesifik (`transform`/`opacity`/warna), hanya di `prefers-reduced-motion: no-preference` | `PROFILE-PANEL-DESIGN.md:23,361,666,710` |
| R-07 | Emoji sebagai ikon | SVG inline stroke `currentColor` | `PROFILE-PANEL-DESIGN.md:21,27,711`; `AGENTS.md` §2.7 |
| R-08 | `backdrop-filter` baru | Hanya `.site-header` (glass 1 elemen); panel tanpa backdrop-filter | `DESIGN.md:43`; `PROFILE-PANEL-DESIGN.md:361,711` |
| R-09 | Fallback senyap `.catch(() => null)` tanpa state error | State `error` + retry `#pf-retry`; state `partial` dari `complete` | `PROFILE-PANEL-AUDIT.md:152-153,236,253`; `PROFILE-PANEL-DESIGN.md:697` |
| R-10 | Label "Selesai"/`✅` tanpa bukti | Status jujur + bukti kolom terisi | `AGENTS.md` §2.1-2.2, §6; `docs/WORKFLOW.md` §2.1 |
| R-11 | CIA World Factbook sebagai sumber data | Wikidata + World Bank + UNESCO + sumber resmi/NTO | `PROFILE-PANEL-RESEARCH.md:193,242` |
| R-12 | Gradient ungu-biru / AI slop | Palet botanical + amber terverifikasi kontras; scrim hero 1-satunya gradient | `DESIGN.md:17-27`; `PROFILE-PANEL-DESIGN.md:22,711` |
| R-13 | Placeholder dekoratif / spacer / `min-height` kosong | Tiap blok punya isi atau `.pf-missing` 1 baris; tanpa `<div class="spacer">` | `PROFILE-PANEL-DESIGN.md:27,180,705` |

---

## Detail

### R-01 · `<details>` tersembunyi untuk foto
- **Ditolak karena**: v1 menaruh 4 catatan foto di `details.inspector-dossier` yang terlipat default; konten terlihat hanya 1 baris "Lihat 4 catatan foto" → penyebab utama panel terasa kosong. Mengklik untuk membuka foto menambah friksi dan menyembunyikan kredit/lisensi.
- **Pengganti**: galeri terlihat `.pf-gallery` dengan track horizontal, tombol panah, caption + kredit per foto (`dashboard-app.mjs:1068-1104`; CSS blok v2).
- **Bukti**: `PROFILE-PANEL-AUDIT.md:137`; `PROFILE-PANEL-DESIGN.md:137-143,692`; checklist `:705` (grep `inspector-dossier` = 0 di markup baru).

### R-02 · 4 CTA bertumpuk
- **Ditolak karena**: v1 merender CTA primary "Baca Dasar" terselip di antara judul dan meta-pills, lalu 2–3 tombol di `.inspector-actions` flex column → 4 tombol bersaing; `.inspector-actions-row` ada di CSS tapi tak pernah dipakai.
- **Pengganti**: footer sticky satu baris: `.cta-primary` `#insp-read-basics` + satu tombol ikon (`#insp-open-desk` untuk 3 negara expedition atau `#insp-play-country` untuk lainnya) + link ikon profil lengkap (`dashboard-app.mjs:1540-1545`).
- **Bukti**: `PROFILE-PANEL-AUDIT.md:134,139,241`; `PROFILE-PANEL-DESIGN.md:165-174,695`; implementasi `dashboard-app.mjs:1540-1545`.

### R-03 · `mini-mission-dots` statis
- **Ditolak karena**: 4 `<span>` non-interaktif, hanya untuk 3 negara expedition (`entry`), 45 negara tanpa baris progres. Pengguna tidak bisa menekan tahap.
- **Pengganti**: 4 tombol `.pf-step` — `[data-pf-stage]` ke Meja untuk negara expedition, `[data-pf-topic]` ke Bacaan Dasar untuk 45 negara (`dashboard-app.mjs:1136-1167`, handler `:1733-1742`).
- **Bukti**: `PROFILE-PANEL-AUDIT.md:136`; `PROFILE-PANEL-DESIGN.md:155-161,693`.

### R-04 · Hardcode daftar negara sebagai pembeda
- **Ditolak karena**: `FEATURED_LAB` (6), `expeditionCountries` (3), `DRILL_ITEMS` (6), `completeIds` (6) menciptakan tiga kelas perlakuan pada konten yang secara data setara 48/48 (summary, 3 bab, 3 fakta, 4 foto, frasa 48/48). Pool drill "Kartu Balik (x/6)" hanya 6 negara.
- **Pengganti**: kontrak paritas 48 (P0 semua negara sebelum P1); AC-04: grep literal `FEATURED_LAB`, `DRILL_ITEMS`, `expeditionIds` = 0; `completeIds` dari `index.json`.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:105-118,241`; `PROFILE-CONTENT-CONTRACT.md:414,465,503,580`; kode `dashboard-app.mjs:34-119,128,458`.

### R-05 · Tag "Audio" = `completeIds`
- **Ditolak karena**: `completeIds` berarti kelengkapan editorial (`profile.mjs:151-155`), bukan ketersediaan audio. Label "Audio" pada daftar negara (`dashboard-app.mjs:854`) dan pencarian (`:1829`) menyesatkan; di working tree masih ada.
- **Pengganti**: label sesuai fakta (mis. kelengkapan profil) atau turunkan dari flag yang benar; hapus label bila tidak ada data sah.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:237`; `PROFILE-PANEL-DESIGN.md:630,634`.

### R-06 · `transition: all`
- **Ditolak karena**: menganimasikan semua properti (layout/paint), bertabrakan dengan disiplin motion repo.
- **Pengganti**: hanya `transform`/`opacity`/`background-color`/`border-color`; animasi baru di dalam `@media (prefers-reduced-motion: no-preference)`; `prefers-reduced-motion: reduce` mematikan.
- **Bukti**: `PROFILE-PANEL-DESIGN.md:23,361,666,710`; `AGENTS.md` §2.7.

### R-07 · Emoji sebagai ikon
- **Ditolak karena**: tidak konsisten lintas OS/font, tidak aksesibel, slop.
- **Pengganti**: SVG inline stroke 1.8–2px, `currentColor`, `aria-hidden="true"` (`PROFILE-PANEL-DESIGN.md:21`; contoh nyata `PF_ICON` `dashboard-app.mjs:915-932`).
- **Bukti**: `DESIGN.md`; `PROFILE-PANEL-DESIGN.md:27,711`.

### R-08 · `backdrop-filter` baru
- **Ditolak karena**: mahal, dan DESIGN.md membatasi glass ke 1 elemen (`.site-header`).
- **Pengganti**: panel pakai permukaan solid (`#ffffff`/paper) + border; scrim hero memakai gradient biasa, bukan blur.
- **Bukti**: `DESIGN.md:43`; `PROFILE-PANEL-DESIGN.md:361,711`.

### R-09 · Fallback senyap `.catch(() => null)`
- **Ditolak karena**: v1 `getCountryCard` menelan error dan panel lanjut dengan `fact` tanpa indikasi gagal/retry; `cardData.complete` diabaikan; `summary` fallback generik menyembunyikan error.
- **Pengganti**: `paintInspector` menghitung `loading/error/partial/ready`; error menampilkan `role="alert"` + "Coba lagi" (`#pf-retry`) + link profil; partial menampilkan `.pf-partial-note`; retry menghapus cache lalu render ulang.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:152-153,236,253`; `PROFILE-PANEL-DESIGN.md:290-336,697`; kode v2 `dashboard-app.mjs:1363-1372,1424-1426,1698-1705`.

### R-10 · Label "Selesai" tanpa bukti
- **Ditolak karena**: klaim tanpa artefak dilarang; status `✅ Done` tanpa kolom bukti = tidak sah.
- **Pengganti**: status jujur `PASS/FAILED/INCOMPLETE/UNVERIFIED/BLOCKED`; `✅ Done` wajib bukti (output perintah / `path:baris` / screenshot); laporan 6 baris; gate `verify.ps1` exit 0.
- **Bukti**: `AGENTS.md` §2.1-2.2, §6, §10; `docs/WORKFLOW.md` §2.1, §5, §10.

### R-11 · CIA World Factbook
- **Ditolak karena**: sudah sunset — `/the-world-factbook/` dialihkan ke halaman perpisahan; tidak ada database hidup untuk pipeline.
- **Pengganti**: Wikidata (CC0) + World Bank Open Data (CC BY 4.0) + UNESCO World Heritage + NTO/lembaga resmi; Wikipedia hanya untuk menemukan sumber asli.
- **Bukti**: `PROFILE-PANEL-RESEARCH.md:193` (tabel sumber, status "**Sudah sunset** … Jangan dipakai"), `:242`; aturan `PROFILE-CONTENT-CONTRACT.md:434-439`.

### R-12 · Gradient ungu-biru / AI slop
- **Ditolak karena**: di luar identitas Light Botanical Cartographic Editorial; kontras tidak terverifikasi.
- **Pengganti**: 3 core + 1 aksen amber (kontras AA terverifikasi `contrast-check.py`); satu-satunya gradient di panel = scrim hero untuk keterbacaan judul.
- **Bukti**: `DESIGN.md:17-27`; `PROFILE-PANEL-DESIGN.md:22,98,711`.

### R-13 · Placeholder dekoratif / spacer
- **Ditolak karena**: menciptakan ruang mati yang membuat panel terasa kosong dan menyembunyikan data yang tidak tersedia.
- **Pengganti**: tiap blok punya isi nyata atau satu baris `.pf-missing` yang jujur + tautan ke profil; tidak ada `min-height` dekoratif; tidak ada span/div tanpa isi.
- **Bukti**: `PROFILE-PANEL-DESIGN.md:27,180,705`; audit `PROFILE-PANEL-AUDIT.md:144` (void ~200px di 1080p imbas center layout).

---

## Cara menambah entri

Tambahkan baris di tabel ringkasan + detail `### R-NN` berisi: apa yang ditolak, kenapa (dengan bukti `path:baris` / riset), penggantinya. Jangan memasukkan pendekatan yang belum pernah dicoba/diusulkan di repo.
