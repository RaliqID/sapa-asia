# TODO — Sapa Asia · Landing interaktif

Pembaruan 10 Desember 2026. **PASS untuk alur atlas ke profil dan enam profil percontohan.** Kurasi editorial 48 negara masih **INCOMPLETE**. [Preview lokal](http://127.0.0.1:51807/landing/) · [Konsep visual](PLAN.md#konsep-lomba--dari-langit-ke-meja-nara) · [Roadmap profil](COUNTRY-PROFILE-PLAN.md)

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
