# PULAU-FESTIVAL-ROADMAP.md — Rencana Upgrade Performa, Konten & Fitur Pulau Festival 3D

**Tanggal:** 2026-12-27  
**Baseline:** Commit `04d5a84` + deploy Cloud Run (`sapa-asia`, `asia-east1`)  
**Dokumen Terkait:** `AGENTS.md`, `AGY-HANDOFF-MINIGAME.md`, `MINIGAME-CONCEPT-PLAN.md`

---

## 1. Kondisi Baseline Saat Ini (Audit Nyata Kode)

| Aspek | Kondisi Saat Ini | Celah Utama |
|---|---|---|
| **Peta & Aset 3D** | 5 pulau (`420×420`), 4 jembatan, 2 interior *walk-in* (`Balai Agung Sapa Asia`, `Rumah Teh Sakura`), `festival-island.glb` (`6,16 MB`) | `festival-island.glb` memiliki **1.281 node / 1.029 draw call / 265.273 segitiga / 95 material / 58 tekstur** — terlalu banyak draw call untuk GPU laptop biasa |
| **Stabilitas FPS** | Lancar sesaat, lalu tiba-tiba FPS drop dan *stuck* | 6 biang kerok nyata: (1) `setObjectFade` clone material & flip `transparent` → shader recompile stall; (2) lazy shader compile saat objek culled pertama kali masuk layar; (3) `preserveDrawingBuffer: true`; (4) `hud.innerHTML` + `JSON.parse` tiap `0,35s`; (5) 1.050 salju di-update di CPU + 120 mesh awan terpisah; (6) belum ada handler `webglcontextlost` |
| **Kepadatan 5 Pulau** | Pulau Utama padat (Balai Agung, Kedai Ramen, Kios Suvenir, Nara, 3 saksi) | 4 pulau luar (Sakura, Observasi, Kincir Utara, Pelabuhan Selatan) masih sepi aktivitas khas |
| **5 Mini-Game Inti** | Lentera (10), Kedai Jamuan (6 resep biner), Detektif (4 saksi statis), Kios Suvenir (12 mata uang), Artefak (10 dari target 15) + 7 objek *toybox* | Belum ada kombo/mode tantangan, belum ada pameran artefak 3D di Balai Agung, interaksi interior Rumah Teh Sakura masih sebatas toast |
| **Suasana & Navigasi** | Langit mendung salju (Pagi/Senja/Malam), menu Paused/Graphics/Photo Mode, fast-travel modal | Belum ada minimap kompas live, pilihan cuaca terkunci mendung salju, belum ada fauna hidup, belum ada misi harian & aksesori 3D dari medali/XP |

---

## 2. Roadmap Upgrade Bertahap (U1 – U6)

### U1 — Patch Anti-Drop & Anti-Stuck (Prioritas #1 · Fondasi Wajib)

**Tujuan:** Menghilangkan total gejala "FPS lancar lalu tiba-tiba drop dan *freeze/stuck*" tanpa mengubah visual utama.

- **Hilangkan Shader Recompile Stall:**
  - Pre-compile seluruh material & shader scene dengan `renderer.compile(scene, camera)` saat layar loading (sebelum tirai loading dibuka) dan lakukan 1 pass *warm-up* agar tidak ada kompilasi mendadak saat pertama kali menoleh ke pulau lain.
  - Rombak `setObjectFade` (`landing/minigames/mg-world-3d.mjs:856-871`) agar tidak pernah meng-clone material atau membalik `m.transparent` di tengah gameplay (pakai pre-initialized fade material khusus `Cutout_*` atau *instant clean hide* / *dithered fade* tanpa recompile).
- **Hapus Bottleneck Renderer & CPU:**
  - Ubah `preserveDrawingBuffer` menjadi `false` di `createFestivalWorld3D` (`mg-world-3d.mjs:2621`); `capturePhotoDataUrl()` tetap bekerja penuh karena sudah memanggil `renderer.render()` tepat sebelum `toDataURL()`.
  - Pindahkan animasi **1.050 partikel salju** ke **GPU Vertex Shader** (0% beban CPU, 0 upload `BufferAttribute` per frame).
  - Gabungkan **120 mesh awan** (`24 × 5` bola di `createCloudsAndSnow`) menjadi **1 `InstancedMesh`** (120 draw call → 1 draw call).
  - Cap `anisotropy` sesuai preset grafis (`Rendah: 1`, `Sedang: 4`, `Tinggi: 8`, `Ultra: 16`) dan tambahkan **shadow texel snapping** agar bayangan matahari tidak berkedip maupun berat.
- **Hentikan DOM Rebuild HUD Berkala:**
  - Di `landing/dashboard-minigame.mjs:1740-1753`, pisahkan update ringan (teks jarak radar artefak, nama zona, tombol interaksi `E`) lewat update node DOM langsung (`textContent` / `hidden`) — `renderHudOverlay()` hanya dipanggil saat status benar-benar berubah (XP, lentera, mode foto, sky mood).
  - Cache hasil `getStore()` di memori daripada `localStorage.getItem` + `JSON.parse` berulang kali setiap 350ms.
- **Pemulihan WebGL Context Lost:**
  - Tambahkan listener `webglcontextlost` (`event.preventDefault()`) dan `webglcontextrestored` pada canvas 3D agar jika driver GPU sempat TDR, game tidak membeku diam tetapi otomatis pulih atau menampilkan tombol pemulihan cepat.

**Acceptance Criteria U1:**
- Putar kamera 360° dan masuk/keluar Balai Agung & Rumah Teh Sakura tanpa frame spike >100ms.
- `hud.innerHTML` tidak lagi dipanggil saat berjalan normal tanpa perubahan status.
- 0 console error, 52/52+ tes Node lulus.

---

### U2 — Static Mesh Merge (`1.029 → <40 Draw Call`)

**Tujuan:** Menurunkan beban GPU laptop secara drastis sehingga preset `Sedang` dan `Tinggi` stabil di 60 FPS bahkan di GPU terintegrasi.

- **Batching Mesh Statis per Material:**
  - Gabungkan seluruh mesh statis di `festival-island.glb` berdasarkan material bersama (bisa dilakukan di `scripts/blender/build_festival_island.py` saat ekspor `.glb` **dan/atau** fallback merger ringan di `mg-world-3d.mjs` saat mount tanpa dependency eksternal).
  - **Tetap terpisah (tidak di-merge):** `Cutout_grand_hall`, `Cutout_sakura_house`, `building_windmill_top_fan`, `building_watermill_wheel`, dan `Terrain_Archipelago`.
  - Bagi mesh hasil merge menjadi **5 grup spasial per pulau** (Utama, Timur, Barat, Utara, Selatan) supaya *behind-camera culling* tetap efektif menyembunyikan pulau di belakang kamera.
- **Audit Shadow Caster:**
  - Matikan `castShadow` pada objek kecil/rendah (semak, bunga, batu kecil, papan lantai interior, untaian lentera jauh) — hanya bangunan besar, pohon, jembatan, dan karakter yang memproyeksikan bayangan.
- **Telemetri Performa di Panel Graphics:**
  - Tambahkan indikator live `Draw calls` dan `Triangles` (dari `renderer.info.render`) di strip performa menu Graphics agar penurunan beban GPU terverifikasi nyata.

**Acceptance Criteria U2:**
- Total draw call saat menghadap Alun-Alun turun dari `>400–1.000` menjadi `<60` (`festival-island.glb` statis `<40` draw call).
- Seluruh kolisi, cutout interior 2 aula, dan putaran kincir angin tetap berfungsi identik.

---

### U3 — Hidupkan 4 Pulau Luar, Interior Bermakna & Pilihan Cuaca

**Tujuan:** Membuat setiap pulau dan bangunan yang bisa dimasuki punya alasan kuat untuk dikunjungi, bukan sekadar pemandangan.

1. **Balai Agung Sapa Asia (`x: 0, z: -32`) → Museum Artefak & Papan Misi Harian:**
   - Setiap artefak yang ditemukan di pulau **muncul fisik sebagai pajangan 3D** di pedestal/meja dalam Balai Agung (lengkap dengan kilau pameran dan kartu cerita saat didekati).
   - Pasang **Papan Misi Harian Festival** di samping perapian (3 misi acak harian: nyalakan 2 lentera, layani 1 tamu kedai, sapa 2 saksi, temukan 1 artefak → bonus XP & menjaga *streak* Kalender Belajar).
2. **Rumah Teh Sakura (`x: 152, z: -15`, Pulau Timur) → Mini-Game 06: Upacara Seduh Teh & Aksara Asia:**
   - Ganti interaksi toast meja menjadi mini-game tenang khas Asia Timur/Tenggara: pilih jenis daun teh & suhu seduhan (Matcha Kyoto, Oolong Taiwan, Teh Melati Nusantara, Masala Chai India, Çay Turki) + tantangan cepat membaca/mencocokkan aksara lokal (Kanji, Hangul, Hanzi, Aksara Jawa, Arab, Devanagari).
3. **Pulau Menara Observasi (Barat, `x: -150`) → Mode Teleskop Panorama & Kompas Benua:**
   - Berinteraksi dengan teleskop memindahkan kamera ke sudut intip panoramik berbingkai lensa; pemain bisa mengarahkan lensa ke 5 arah kawasan Asia untuk menandai fakta geografi/landmark dan meraih XP eksplorasi.
4. **Pulau Kincir & Lentera Utara (`z: -144`) → Jalur *Spark Glide Run*:**
   - Pasang jalur **Percikan Cahaya (*Sparks*) 3D** melayang dari bukit kincir melewati jembatan lengkung — mengajak pemain memanfaatkan mekanik *double-jump* dan *glide* untuk mengejar kombo percikan cahaya.
5. **Pulau Pelabuhan Jalur Sutra (Selatan, `z: 144`) → Misi Kurir Antar-Pulau (*Island Courier*):**
   - NPC Nakhoda di dekat kapal Phinisi memberi misi singkat mengantar paket budaya (misal: rempah Maluku ke Dapur Ramen, kain sutra ke Rumah Teh Sakura) dengan batas waktu santai + penunjuk arah kompas.
6. **Pilihan Cuaca & Musim di Menu Pengaturan / HUD:**
   - Tidak lagi terkunci di mendung salju: sediakan 3 tema atmosfer yang bisa diganti instan:
     - **Salju Mendung** (aktif saat ini — salju 3D + langit berawan gelap),
     - **Cerah Botani** (langit biru hangat, rumput hijau terang, tanpa salju),
     - **Malam Seribu Lampion** (langit berbintang + lampion terbang lembut di cakrawala).

---

### U4 — Upgrade Kedalaman 5 Mini-Game Inti

**Tujuan:** Membuat 5 mini-game lebih taktil, bervariasi, dan memanfaatkan kekayaan data 48 negara Sapa Asia.

| Mini-Game | Kondisi Sekarang | Upgrade Target U4 |
|---|---|---|
| **01 · Lembah Lentera** | 10 lentera statis, 1 pertanyaan pilihan ganda | Tambah **Mode Festival (Time Trial)** vs **Mode Santai**, jalur *Sparks* 3D penuntun antar-lentera, dan **selebrasi kembang api partikel 3D** saat 10/10 lentera menyala |
| **02 · Kedai Jamuan 3D** | 6 resep (`JPN, IDN, KOR, SAU, VNM, THA`), 2 opsi per langkah | Ekspansi ke **12 sajian Asia** (+ India, Turki, Tiongkok, Malaysia, Uzbekistan, Filipina), 3 opsi per langkah, **Mode Jam Sibuk (3 tamu beruntun + skor kombo)**, dan animasi bahan jatuh memantul ke mangkuk 3D |
| **03 · Misteri Alun-Alun** | 4 saksi tetap, 1 pilihan sapaan sopan/kasar | Tambah **Buku Catatan Kasus Visual (*Case Board*)** yang menyaring kandidat negara dari petunjuk terkumpul, **tingkat kesulitan (Standar / Detektif Ahli)** berbasis 48 dossier asli, dan **1 pertanyaan bebas AI** (via `/api/nara-study` jika aktif, tetap 100% tuntas offline) |
| **04 · Kios Suvenir 3D** | 12 mata uang, transaksi pas lewat tombol modal | Tambah **Raycast 3D langsung klik barang di rak**, **Mode Hitung Kembalian (*Change Maker*)** (tamu membayar lebih, pemain susun kembalian tepat di nampan 3D), serta ekspansi bertahap ke **24 mata uang Asia** |
| **05 · Artefak & Toybox** | 10 artefak + 7 objek *toybox* | Lengkapi menjadi **15 Artefak Budaya** (3 per kawasan Asia, sesuai kontrak awal `MINIGAME-CONCEPT-PLAN.md`), tambah *toybox* baru (**Lonceng Kuil, Bedug Nusantara, Kincir Doa Himalaya**), dan tampilkan seluruh temuan di Museum Balai Agung |

---

### U5 — Living World, Minimap, Kostumisasi Avatar & Photo Mode v2

**Tujuan:** Menambah rasa hidup, retensi kunjungan ulang, dan kebanggaan progres pemain.

- **Minimap Kompas Interaktif (Pojok Kanan Bawah / Toggle `M`):**
  - Kanvas 2D ringan (`140×140px`, di-render hemat saat posisi berubah) menampilkan siluet 5 pulau, posisi & arah hadap pemain, titik lentera (padam/nyala), kios, NPC, dan **pin tujuan** (*click-to-track*).
- **Dunia & NPC yang Lebih Hidup:**
  - Tambahkan **NPC Resident** di 4 pulau luar (Ahli Teh Sakura, Astronom Menara Barat, Penjaga Kincir Utara, Pedagang Pelabuhan Selatan) dengan animasi melambai saat pemain mendekat dan *speech bubble* singkat berbasis sapaan bahasa asli.
  - Tambahkan **Fauna Miniatur Ringan (`InstancedMesh`)**: kawanan burung camar melingkari pelabuhan, kupu-kupu di Taman Sakura, dan kelopak sakura melayang khusus di Pulau Timur.
  - Suara ambient spasial ringan (gemericik air terjun saat dekat tebing barat laut, ombak lembut di pantai, derak perapian di dalam Balai Agung).
- **Kostumisasi Penjelajah 3D (Hadiah Medali & XP):**
  - Membuka aksesori 3D langsung di karakter (`mg-character-3d.mjs`) saat meraih medali:
    - **Caping Nusantara** (buka setelah 5 artefak),
    - **Topi Kasa / Pita Sakura** (buka setelah lulus Rumah Teh Sakura),
    - **Lentera Pinggang Emas** (buka setelah 10/10 lentera),
    - **Sayap Glider Layang-Layang** (buka setelah *Spark Glide Run*),
    - **Mantel Kurator Sapa Asia** (buka setelah 3 kasus detektif).
- **Photo Mode v2 (Kartu Pos Festival):**
  - Pilihan **pose karakter** (berdiri, melambai, duduk santai, mengangkat lentera), **filter warna** (Normal, Hangat Ghibli, Malam Neon Lentera, Vintage), dan opsi **bingkai kartu pos** bertuliskan nama zona & tanggal saat simpan PNG.

---

### U6 — QA Final, Paritas Mobile 375px & Rilis Cloud Run

**Tujuan:** Memastikan seluruh upgrade stabil di desktop maupun HP dan siap dinikmati publik.

- Cek sintaks seluruh modul `.mjs`, registrasi lengkap di `landing/preview.mjs` dan `scripts/build-static.mjs`.
- Ekspansi unit test di `landing/test/minigame.test.mjs` (resep baru, kembalian mata uang, 15 artefak, misi harian, storage migration).
- Verifikasi Playwright lintas viewport (`375px`, `768px`, `1024px`, `1440px`) + `0` console error + `0` failed request + bukti metrik draw call & FPS.
- Uji build statis (`node scripts/build-static.mjs`) dan rilis ulang ke Google Cloud Run (`sapa-asia`) + sinkronisasi Git (setelah izin STOP-GATE user).

---

## 3. Peta Dampak File Utama

| Fase | File yang Akan Diubah / Ditambah |
|---|---|
| **U1** | `landing/minigames/mg-world-3d.mjs`, `landing/dashboard-minigame.mjs`, `landing/minigames/mg-storage.mjs` |
| **U2** | `scripts/blender/build_festival_island.py` (dan/atau runtime merger di `landing/minigames/mg-world-3d.mjs`), `landing/media/minigame/world/festival-island.glb` |
| **U3** | `landing/minigames/mg-world-3d.mjs`, `landing/minigames/mg-games-data.mjs`, `landing/dashboard-minigame.mjs`, `landing/dashboard-minigame.css`, `landing/minigames/mg-sfx.mjs` |
| **U4** | `landing/minigames/mg-games-data.mjs`, `landing/dashboard-minigame.mjs`, `landing/minigames/mg-world-3d.mjs`, `landing/minigames/mg-storage.mjs`, `landing/test/minigame.test.mjs` |
| **U5** | `landing/minigames/mg-character-3d.mjs`, `landing/minigames/mg-world-3d.mjs`, `landing/dashboard-minigame.mjs`, `landing/dashboard-minigame.css`, `landing/minigames/mg-storage.mjs` |
| **U6** | `landing/preview.mjs`, `scripts/build-static.mjs`, `TODO.md`, `landing/evidence/<topik>/` |

---

## 4. Urutan Eksekusi yang Disarankan

1. **Mulai dari `U1` + `U2` dulu** — bereskan total masalah drop & stuck sampai performa benar-benar enteng (<60 draw call, 0 shader freeze), lalu langsung redeploy ke Cloud Run buat tes rasa di laptop/HP.
2. **Lanjut ke `U3` (Hidupkan 4 Pulau Luar + Cuaca + Museum Balai Agung)** — dampak visual dan eksplorasi paling kerasa karena peta 5 pulau langsung terasa hidup semua.
3. **Lanjut `U4` (Upgrade 5 Mini-Game) & `U5` (Minimap + Living World + Kostumisasi Avatar)** secara bertahap per fitur agar tiap rilis tetap ringan dan terverifikasi.

---

## 5. Status Eksekusi & Bukti Nyata (2026-12-27)

| Fase | Status | Ringkasan & Bukti |
|---|---|---|
| **U1 · Anti-Drop & Anti-Stuck** | `PASS` (unit/code) | `landing/minigames/mg-perf-utils.mjs` (GPU vertex-shader snow, 1-draw-call `InstancedMesh` clouds, shadow texel snapping, preset anisotropy), `mg-world-3d.mjs` (`preserveDrawingBuffer: false`, zero-recompile `prepareCutoutGroup`/`setObjectFade`, `renderer.compile()` pre-warm, `webglcontextlost`/`restored`), `dashboard-minigame.mjs` (in-memory `storeCache`, targeted `syncHudDynamicParts()`). |
| **U2 · Static Mesh Merge** | `PASS` (unit/code) | `mergeStaticWorldByIslandAndMaterial` di `mg-perf-utils.mjs` + integrasi `attachBlenderWorldHooks` di `mg-world-3d.mjs` (tetap memisahkan `Cutout_*`, `Terrain_Archipelago`, dan rotor kincir; live `Draw calls` & `Triangles` di panel Graphics). Teruji via unit test `landing/test/minigame.test.mjs`. |
| **U3 · 5 Pulau Hidup & Cuaca** | `PASS` (unit/code) | `mg-world-extras.mjs` + `mg-modals-ext.mjs` + `mg-games-data.mjs`: Museum 15 Artefak + Papan Misi Harian di Balai Agung, Mini-Game 06 Upacara Seduh Teh & Aksara di Rumah Teh Sakura, Teleskop Panorama 5 kawasan, Jalur 10 Spark Glide Run Utara, Kurir Antar-Pulau Selatan, dan 3 tema cuaca (`Salju Mendung`, `Cerah Botani`, `Malam Lampion`). |
| **U4 · Upgrade 5 Mini-Game** | `PASS` (unit/code) | 12 resep Kedai Jamuan (3 opsi/langkah + Mode Jam Sibuk), 24 mata uang Kios Suvenir + Mode Kembalian + raycast rak 3D, Detektif Visual Case Board + Mode Ahli + tanya AI `/api/nara-study` (fallback offline), Lentera Time Trial + kembang api 3D, 15 Artefak + 10 Toybox. |
| **U5 · Minimap, Living World, Avatar & Photo v2** | `PASS` (unit/code) | `mg-minimap.mjs` (kanvas 2D 5 pulau + click-to-pin), 4 NPC Resident pulau luar, fauna `InstancedMesh` (camar, kupu-kupu, kelopak sakura), 5 aksesori avatar 3D di `mg-character-3d.mjs`, Photo Mode v2 (4 pose, 4 filter, bingkai kartu pos PNG). |
| **U6 · Tes, Build & Deploy Cloud Run** | `PASS` (deploy) · `UNVERIFIED` (browser live dilewati sesuai permintaan user) | `node --check` semua `.mjs` PASS · `node --test landing/test/*.test.mjs` **55/55 PASS** · `node scripts/build-static.mjs` **BUILD OK** (12 modul `mg-*.mjs` + 48 profil) · Cloud Run `sapa-asia` revision **`sapa-asia-00002-mhj`** (`asia-east1`) **`Ready: True`** di `https://sapa-asia-210686141.asia-east1.run.app`. |

