# Overhaul Roadmap V3 · Sapa Asia (Presisi Layout, Keakuratan Konten, Dialog Murni & VoiceStudio)

Dokumen ini menjadi rencana kerja bertahap (`V1`–`V7`) lanjutan setelah `R0`–`R6` selesai. Seluruh poin disusun berdasarkan audit empiris kode, tangkapan layar nyata pengguna, pemeriksaan spesifikasi perangkat keras lokal, dan dokumentasi resmi repositori `debpalash/VoiceStudio`.

**Aturan Kerja Wajib**:
1. Dikerjakan **satu tahap per satu tahap** (`V1` -> verifikasi -> `V2` -> dst.), dilarang mencampur semua tahap sekaligus.
2. Setiap tahap wajib melewati **Rejection Gate** (uji otomatis + inspeksi visual screenshot nyata + nol halusinasi).
3. Batas ruang lingkup tetap dijaga: **dilarang menyentuh** jalur game Pulau Festival 3D milik rekan (`landing/dashboard-minigame.{mjs,css}`, `landing/minigames/*`).
4. Jangan pernah commit/push atau memasukkan `.env` maupun kode sumber `VoiceStudio` (`AGPL-3.0`) ke dalam repositori `Sapa Asia`.

---

## 1. Ringkasan Temuan Audit Empiris (2026-12-29)

| Area | Temuan Nyata di Kode / Lingkungan | Dampak ke Pengguna |
|---|---|---|
| **Santa Default & Drawer Kanan** | `landing/dashboard-prefs.mjs:41,159` memakai `seasonalEdition: false`; toggle masih terpasang di `dashboard-profile-settings.mjs:111-112` & `dashboard-profile-drawer.mjs:258`. Pada tangkapan layar 1 (`/dashboard`), panel kanan tampak krem kosong dengan header `Raliq Hidayat` memotong topbar; `dashboard-profile-drawer.css:13-16` memakai `display: grid` tanpa aturan `[hidden]` lokal. | Pengguna harus mengaktifkan Santa manual dan menemukan bug layout drawer kanan / tabrakan topbar `1280×720`. |
| **Ruang Kosong Kiri (`Dek Hafalan`)** | `landing/dashboard-language.css:1655-1660`: `.rb-srs-studio` menggunakan `grid-template-columns: minmax(0, 1.38fr) minmax(290px, 0.82fr); align-items: start;`. Kolom kanan berisi 4 panel bertumpuk sehingga jauh lebih tinggi daripada kartu kiri. | Muncul ruang krem kosong besar di bawah `Kartu 1 / 48` pada desktop. |
| **Foto vs Caption & Sinonim (`Quest`)** | Audit 48 berkas `dist/landing/profile/data/*.json` menemukan **`43/48` ketidakcocokan** antara `ASIA_FACTS[id].capital` dan lokasi asli `photo.caption` (contoh: `SAU` menampilkan `jeddah-hero.webp` / `Fasad rumah Al-Balad, Jeddah` tetapi UI memberi label `Riyadh, Arab Saudi`). Audit makna sapaan menemukan **`36/48` negara** berada dalam klaster sinonim `salam / damai / halo` (contoh: `Halo / Salam` muncul berdampingan dengan `Semoga damai menyertaimu` untuk `السلام عليكم`). | Pertanyaan terasa janggal karena foto tidak cocok dengan label/konteks dan dua pilihan jawaban bisa sama-sama benar secara makna. |
| **Dialog Campur Bahasa** | `landing/expedition-data.mjs` (3 negara inti, 9 topik) mencampur romaji/bahasa asing dan Bahasa Indonesia dalam satu kalimat (`"Irasshaimase! Ada yang bisa saya bantu di toko hari ini?"`). Di `landing/language-courses.mjs:83-120` (9 bahasa berbasis dossier, 27 topik), fallback NPC bahkan masih berbahasa Indonesia penuh. Di tangkapan layar 4, tombol aksi bawah (`Ulangi Dialog`, `Lihat Nilai & Revisi`) juga sedikit terpotong di bawah viewport. | Latihan dialog tidak natural dan mengurangi imersi belajar bahasa target. |
| **VoiceStudio & Spesifikasi Lokal** | Perangkat lokal: **NVIDIA GeForce RTX 3050 Laptop GPU (4 GB VRAM)**, RAM **15,7 GB**, sisa disk **`C:` 52,4 GB**, sudah tersedia `python 3.13`, `uv`, `pip`, `ffmpeg`, `git`. Repositori `debpalash/VoiceStudio` memakai **OmniVoice** (tersedia **OmniVoice GGUF**: `Q8_0 ~945 MB VRAM` untuk 4–12 GB VRAM dan `Q4_K_M ~659 MB VRAM`), mendukung klaim **646 bahasa**. **Catatan lisensi penting**: aplikasi `VoiceStudio` berlisensi **`AGPL-3.0`** dan bobot default `OmniVoice` berlisensi **`CC-BY-NC` (non-komersial)**. | Sangat layak dijalankan secara eksternal (di luar repo `Sapa Asia`) pada RTX 3050 untuk menghasilkan aset audio statis terkompresi, tetapi lisensi `CC-BY-NC` wajib dicatat dan mutu logat tiap rumpun bahasa harus diuji nyata sebelum batch penuh. |

---

## 2. Roadmap Tahap demi Tahap (`V1`–`V7`)

### `V1` — Default Santa di Dashboard, Perbaikan Drawer & Topbar `1280px` (`P0`)
- **Tujuan**: Mengembalikan Santa 3D sebagai tampilan **default langsung di Dashboard tanpa toggle user**, memperbaiki bug panel krem kanan kosong & header drawer bertabrakan, serta merapikan tabrakan topbar `05 Meja 3D` vs `Cari negara...` di `1280×720`.
- **Ruang lingkup berkas**:
  - `landing/dashboard-prefs.mjs`, `landing/dashboard-navigation.mjs`, `landing/dashboard-app.mjs`, `landing/dashboard-profile-settings.mjs`, `landing/dashboard-profile-drawer.mjs`, `landing/holiday-theme.mjs`.
  - `landing/dashboard-profile-drawer.css` (tambahkan `[hidden] { display: none !important; }`, reproduksi & tutup root cause panel kanan kosong).
  - `landing/dashboard.css` (tutup overlap topbar `1280px`; biarkan Landing page tetap Pesawat atau tetap bersih tanpa mengubah hero Landing kecuali diminta).
- **Workflow**:
  1. Reproduksi tangkapan layar 1 di Playwright untuk memastikan akar masalah panel krem kosong + header drawer terpotong.
  2. Setel Santa 3D selalu aktif di Dashboard (`setHolidayThemeEnabled(true)`), hapus tombol toggle `Pesawat (Utama)` / `Edisi Musiman` dari Pengaturan & `prefs`.
  3. Perbaiki `profile-drawer` guard `[hidden]` + z-index/positioning + audit ulang 3 berkas CSS lain yang belum punya `[hidden]` lokal (`dashboard-tour.css`, `japan-topic.css`).
  4. Rapikan lebar pill & search input topbar pada `1280px`–`1440px`.
- **Gerbang Tolak (`V1`)**:
  - Santa 3D langsung aktif saat `/dashboard` dibuka dengan akun baru (tanpa ubah pengaturan).
  - Tidak ada lagi toggle musiman di panel Pengaturan.
  - Screenshot `/dashboard` `1280×720` dan `1440×900` bebas panel krem kosong dan bebas overlap topbar.
  - `uislop_scan` strict `0/100` pada CSS yang diubah, `verify.ps1` exit `0`.

---

### `V2` — Presisi Layout Anti-Space Kosong (`Dek Hafalan` & Audit 2-Kolom)
- **Tujuan**: Menghilangkan total ruang kosong di sebelah kiri pada **Dek Hafalan Cerdas** dan memperbaiki tombol bawah yang terpotong pada **Simulasi Dialog**, plus menyamakan ritme seluruh layout 2-kolom lain.
- **Ruang lingkup berkas**: `landing/srs-deck-view.mjs`, `landing/dashboard-language.css`, `landing/dashboard-language.mjs`.
- **Rancangan Layout Baru `Dek Hafalan`**:
  - **Baris 1 (Atas — seimbang kiri-kanan)**:
    - Kiri (`~1.35fr`): Kartu utama 3D Flip / Kuis + footer navigasi rapat (`Kartu X/48`, shortcut, `Sebelumnya | Lewati`).
    - Kanan (`~0.85fr`): 2 panel ringkas saja yang tingginya setara kartu (`Ringkasan memori` + `Antrean berikutnya`), `heightDiff` ketat (`<= 32px` pada desktop `1440×900`).
  - **Baris 2 (Bawah — penuh 2-kolom setara)**:
    - Kiri: `Penguasaan 5 kawasan` (klik filter kawasan).
    - Kanan: `Jadwal ulas SM-2` (proyeksi 4 bucket).
  - Dengan memindahkan 2 panel analitik ke baris bawah full-width, **tidak mungkin ada lagi ruang kosong di bawah kartu kiri**.
- **Perbaikan `Simulasi Dialog`**:
  - Beri padding/sticky action bar rapi agar `Ulangi Dialog` dan `Lihat Nilai & Revisi` tidak pernah terpotong di tepi bawah viewport.
- **Gerbang Tolak (`V2`)**:
  - Selisih tinggi kolom kiri vs kanan di baris 1 `Dek Hafalan` `<= 40px` pada `1440×900` dan `1280×720`.
  - Tidak ada ruang kosong vertikal `> 80px` di bawah kartu kiri.
  - Tombol aksi `Simulasi Dialog` terlihat utuh di `1440×900`, `1280×720`, dan `375×812`.
  - Screenshot Light & Dark `375/1280/1440` terverifikasi visual.

---

### `V3` — Keakuratan Foto vs Caption & Anti-Ambiguitas Sinonim (48/48 Negara)
- **Tujuan**: Menuntaskan akar masalah `43/48` ketidakcocokan caption ibu kota vs lokasi foto asli, menyelaraskan foto terhadap konteks pertanyaan di Quest/SRS/Bahasa, dan menutup tabrakan makna sinonim (`Halo / Salam` vs `Semoga damai menyertaimu`).
- **Ruang lingkup berkas**: `landing/quest-stop-builder.mjs`, `landing/quest-play-views.mjs`, `landing/quest-challenge.mjs`, `landing/srs-deck.mjs`, `landing/srs-deck-view.mjs`, `landing/test/quest-and-srs.test.mjs`.
- **Workflow**:
  1. Buat helper metadata foto kanonik (`resolvePhotoMeta(countryId, src, caches)`) yang mengambil `caption`, `location`, dan `alt` **langsung dari objek foto asli** (`data.photo`, `data.photos[]`, `basics.subjects[].photo`, `COUNTRY_STOP_PHOTOS`) — berhenti menempelkan `fact.capital` sebagai caption foto.
  2. Terapkan **pemetaan foto berbasis konteks pos**:
     - `Pos 01` (Peta): panorama hero asli lengkap dengan caption lokasi aslinya.
     - `Pos 02` (Studio Sapaan / Dengar): foto suasana/budaya/kota dengan caption lokasi foto asli (bukan label kota berbeda) atau label `"Sapaan · {country.name} · Foto: {photoCaption}"`.
     - `Pos 03` (Etika) & `Pos 06` (Budaya): wajib foto `budaya`.
     - `Pos 04` (Landmark) & `Pos 05` (Galeri): wajib foto yang sama persis dengan objek `caption` jawaban benar.
  3. Tambahkan tabel **`SEMANTIC_CLUSTER_MAP`** pada `quest-challenge.mjs` & `srs-deck.mjs` (klaster: `greeting_peace`, `greeting_hello`, `greeting_morning`, `greeting_wellbeing`, `thanks`, `excuse_sorry`, `welcome`, `farewell`, `price`, `directions`). Decoy ditolak bila berasal dari klaster sinonim yang sama meski token hurufnya berbeda (`overlap < 40%`).
  4. Tambah unit test otomatis untuk **48/48 negara**:
     - 0 foto tanpa caption jujur / 0 caption berisi `capital` bila foto berada di kota berbeda.
     - 0 ronde Quest atau kuis SRS dengan dua opsi dalam klaster sinonim yang sama.
- **Gerbang Tolak (`V3`)**:
  - `SAU` `Pos 02` tidak lagi berlabel `Riyadh, Arab Saudi` pada foto `Al-Balad, Jeddah`.
  - Opsi jawaban `السلام عليكم` tidak pernah menggabungkan `Halo / Salam` dan `Semoga damai menyertaimu` sekaligus.
  - Tes otomatis `48/48` lulus `0` mismatch & `0` semantic collision.

---

### `V4` — Dialog Murni Bahasa Target (12/12 Bahasa · 36 Topik)
- **Tujuan**: Menghilangkan dialog campur bahasa (seperti `"Irasshaimase! Ada yang bisa saya bantu..."`) dan menggantinya dengan dialog bahasa target murni yang profesional & kontekstual.
- **Ruang lingkup berkas**:
  - **Skema baru**: setiap giliran dialog (`npcLine`, `choices[].label`, `choices[].npcReply`) memakai struktur terpisah:
    - `script`: aksara/kalimat asli bahasa target (mis. `いらっしゃいませ！今日は何かお探しですか？`).
    - `reading`: transliterasi/romaji akurat (`Irasshaimase! Kyō wa nanika osagashi desu ka?`).
    - `meaning`: terjemahan Bahasa Indonesia (dipisah rapi di balik toggle `Lihat terjemahan` / tombol per gelembung atau baris teredup opsional di bawah garis tipis, **tidak pernah dicampur di dalam kalimat ucap**).
    - `lang`: kode BCP-47 untuk pemutaran audio murni per gelembung dialog.
  - **Eksekusi bertahap di dalam `V4`**:
    - `V4a`: Migrasi penuh 3 bahasa inti (`IDN`, `JPN`, `SGP` — 9 topik) + komponen UI gelembung dialog (`audio` per gelembung, toggle `Terjemahan ID`, tombol aksi bawah tidak terpotong).
    - `V4b`: Migrasi 9 bahasa berbasis dossier (27 topik) dalam modul data terkurasi `landing/language-dialogues.mjs` (mengganti fallback NPC Indonesia di `language-courses.mjs`).
- **Gerbang Tolak (`V4`)**:
  - Audit otomatis `12/12` bahasa (`36/36` topik): nol kalimat bahasa asing yang dicampur klausa Indonesia dalam field `script`.
  - Setiap gelembung dialog bisa diputar audionya sesuai `lang` asli.
  - Screenshot dialog `JPN`, `KOR`/`SAU`, dan `IDN` (Light/Dark + `375px`) diverifikasi visual.

---

### `V5` — Integrasi Audio Nyata via `VoiceStudio` (Eksternal, RTX 3050 4 GB VRAM)
- **Tujuan**: Mengganti ketergantungan penuh pada suara bawaan browser (Web Speech API yang sering hilang/datar/tidak sesuai logat) dengan **rekaman audio statis berkualitas** yang di-generate lokal memakai **`VoiceStudio` (`OmniVoice GGUF`)** sesuai bahasa dan logat tiap negara Asia.
- **Prasyarat & Transparansi Lisensi**:
  - **Lokasi instalasi terpisah**: `C:\Users\raso8\projects\VoiceStudio` (di luar repositori `Sapa Asia` agar tidak mencampur lisensi `AGPL-3.0` ke kode web).
  - **Model & VRAM**: `OmniVoice GGUF` (`Q8_0 ~945 MB VRAM`, fallback `Q4_K_M ~659 MB VRAM`), berjalan mulus di **RTX 3050 Laptop GPU 4 GB VRAM**.
  - **Catatan Lisensi Model**: Bobot default `OmniVoice` berlisensi **`CC-BY-NC` (non-komersial)**. Jika proyek ini kelak dipakai komersial, ganti engine di Model Manager `VoiceStudio` ke model berlisensi permisif (mis. `Apache-2.0`/`MIT`) sebelum distribusi komersial.
  - **Periksa sebelum batch penuh**: verifikasi dukungan kode bahasa & mutu logat aktual untuk tiap bahasa (khususnya bahasa beraksara jarang seperti `BTN` Dzongkha, `MDV` Dhivehi, `TKM` Turkmen, `TJK` Tajik, `KGZ` Kirgiz, `MNG` Mongol, `LAO` Lao, `KHM` Khmer) — jangan mengasumsikan semua 48 sempurna tanpa mendengar/memvalidasi output nyata.
- **Workflow**:
  1. **Setup (`V5a`)**: Pasang/jalankan `VoiceStudio` (rilis Windows resmi atau dari repo eksternal di luar `Sapa Asia`), verifikasi GPU Vulkan/CUDA aktif & API lokal siap menerima job.
  2. **Pilot 5 Bahasa (`V5b`)**: Generate 1 sapaan + 1 kalimat dialog masing-masing untuk **`JPN`, `KOR`, `SAU`, `THA`, `IDN`**; konversi lewat `ffmpeg` (`-ac 1 -ar 24000 -b:a 48k` MP3/Opus); ukur ukuran berkas, durasi, SNR/tidak hening, dan minta validasi dengar pengguna!
  3. **Batch Generate (`V5c`)**: Generate seluruh **48 sapaan negara** + **dialog 12 bahasa (36 topik)** yang sudah dibersihkan di `V4` ke `landing/media/audio/{phrases,dialogue}/` dengan skrip generator eksternal yang idempoten (berbasis hash teks + `manifest.json`).
  4. **Integrasi Runtime (`V5d`)**: Perbarui `speakPhrase` & pemutar dialog/Quest agar memutar klip statis dari `manifest.json` terlebih dulu (`speed 1.0x / 0.75x` via `audio.playbackRate`), dengan fallback halus ke Web Speech API hanya bila klip belum tersedia/gagal dimuat.
- **Gerbang Tolak (`V5`)**:
  - Setiap berkas audio di `manifest.json` benar-benar ada di disk, durasi `> 0.35s`, bukan senyap (diperiksa via `ffmpeg volumedetect`), dan ukuran total bundle `landing/media/audio/` terkendali (target `< 15 MB` terkompresi).
  - Klik tombol `Dengar` di Atlas, Ruang Bahasa, Dek Hafalan, Dialog, dan Quest memainkan klip statis nyata (`HTTP 200` di Network tab, nol `404`).

---

### `V6` — Refactor Token CSS & Pembersihan Berkas Yatim (eks `R7`)
- **Tujuan**: Memecah `landing/dashboard.css` (`7.515` baris) menjadi token semantik Light/Dark (`landing/styles/tokens.css`) + berkas domain bersih tanpa regresi visual, serta menghapus berkas yatim `landing/profile/japan-atlas.*` / `japan-world.*` (rute arsip `japan-topics.mjs` tetap dipertahankan).
- **Gerbang Tolak (`V6`)**: Seluruh stylesheet terdaftar di `dashboard.html`, `preview.mjs`, dan `build-static.mjs`; `uislop_scan` strict `0/100`; perbandingan visual Light/Dark `375/1280/1440` tanpa regresi.

---

### `V7` — Audit E2E Menyeluruh, Aksesibilitas & Release STOP-GATE (eks `R8`)
- **Tujuan**: Gerbang verifikasi akhir untuk seluruh `R0`–`R6` dan `V1`–`V6`: Playwright E2E + cek kontras WCAG AA otomatis pada semua layar (`Atlas`, `Bahasa`, `Dek Hafalan`, `Dialog`, `Quest`, `Meja 3D`, `Kalender`, `Asisten Nara`, `Pengaturan`), `scripts/verify.ps1`, `audit-profile-parity.mjs`, `uislop_scan`, `aislop_scan`, audit keamanan `.env`, lalu berhenti untuk persetujuan eksplisit sebelum `git commit` dan `git push origin main`.

---

## 3. Urutan Eksekusi Optimal (Ringkas)

```text
V1 (Santa default + fix drawer & topbar 1280)
  -> V2 (Anti dead-space Dek Hafalan + footer Dialog)
  -> V3 (48/48 foto==caption + klaster sinonim Quest/SRS)
  -> V4 (Dialog murni bahasa target 12/12 bahasa -> teks final siap direkam)
  -> V5 (VoiceStudio eksternal -> pilot 5 bahasa -> batch 48 + 12 dialog -> wire player)
  -> V6 (Refactor dashboard.css + hapus berkas yatim)
  -> V7 (QA E2E penuh + STOP-GATE commit & push)
```

> Alasan urutan **`V4` sebelum `V5`**: jangan pernah men-generate audio dialog di VoiceStudio sebelum naskah dialog di `V4` murni berbahasa target — kalau urutannya dibalik, seluruh audio dialog harus di-generate ulang dari nol.
