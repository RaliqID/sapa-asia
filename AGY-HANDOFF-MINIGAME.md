# AGY-HANDOFF-MINIGAME.md — Memori Kerja Pulau Festival 3D Sapa Asia

**Tanggal:** 2026-12-27  
**Tujuan:** Dokumen *handoff* lengkap agar sesi lanjutan di **AGY (Antigravity / Cloud AGY)** langsung melanjutkan konteks tanpa kehilangan detail, keputusan desain, arsitektur file, bukti verifikasi, maupun gotcha teknis.

---

## 1. Status Git & Workspace Saat Ini

- **Branch / Tree:** Semua pekerjaan Pulau Festival 3D di bawah ini **masih `uncommitted`** di working tree lokal (belum `git commit` & belum `git push` sesuai aturan STOP-GATE di `AGENTS.md`).
- **Gerbang rilis terakhir (`scripts/verify.ps1`):** **PASS (exit 0)**
  - `93` modul `.mjs` valid
  - `52/52` tes Node lulus (`12` suite, termasuk `minigame.test.mjs` & `gemini-voice.test.mjs`)
  - `BUILD OK` → `dist/` (`48` profil HTML, `48` kartu JSON, `48` paket Dasar, `48/48` dossier, seluruh media & `festival-island.glb` ikut tersalin)
  - `0` kebocoran rahasia
- **Preview dev lokal:** jalankan `$env:PORT='3000'; node landing\preview.mjs` → buka `http://127.0.0.1:3000/dashboard?tab=minigame`. (Login QA: daftar cepat via `/masuk?next=%2Fdashboard%3Ftab%3Dminigame` -> `#auth-switch-btn`).
- **Aset mentah KayKit:** `assets/blender/kaykit/` (133 MB) sengaja di-ignore di `.gitignore`; artefak hasil rakitan yang siap dipakai adalah `assets/blender/festival-island.blend`, `scripts/blender/*.py`, dan `landing/media/minigame/world/festival-island.glb` (`6.16 MB`).

---

## 2. Daftar Fitur Pulau Festival 3D yang Sudah Selesai & Terverifikasi

### A. Tampilan Full-Screen & Navigasi
- Di `landing/dashboard-minigame.css`, saat `#app-shell[data-view="minigame"]` aktif, `.dash-topbar` dan `.mobile-stage-dock` disembunyikan (`100dvh` penuh).
- Tombol **`< Kembali`** dipasang di HUD kiri atas (dan layar loading/fallback) di `landing/dashboard-minigame.mjs`, mengembalikan user ke tab asal sebelum masuk mini-game sambil melepas seluruh memori WebGL, tekstur, audio, dan musik.

### B. Dunia 3D Blender 5.2 + 4 Pack Resmi KayKit CC0 (Gaya *Lantern Valley* / Ghibli)
- **Generator & Re-export Blender 5.2:**
  - `scripts/blender/build_festival_island.py` → membangun `assets/blender/festival-island.blend` & mengekspor `landing/media/minigame/world/festival-island.glb` (`6.16 MB`, `1.281` objek, memakai mesh & material instancing bersama).
  - `scripts/blender/export_festival_island.py` → ekspor cepat jika `.blend` suatu saat diedit manual.
  - Catatan preferensi user: user **tidak jadi mengutak-atik manual di Blender** — semua revisi map selanjutnya dikerjakan langsung lewat kode/script.
- **Peta Kepulauan 5× (`420×420` unit, 5 pulau + 4 jembatan lengkung + Gerbang Torii + Dermaga Barat):**
  - **2 Rumah Besar yang Bisa Dimasuki (*Walk-In*):**
    1. **Balai Agung Sapa Asia** (`x: 0, z: -32, 20×16 m`, pintu gerbang pilar merah terbuka lebar): dibangun dari **KayKit Dungeon Remastered + Furniture Bits** (lantai papan kayu catur, dinding batu berukir, meja jamuan panjang, sofa kuning berbantal, rak buku, peti, tong, lampu berdiri, perapian batu menyala). Grup `Cutout_grand_hall` (atap bertingkat + fasad depan) otomatis menghilang mulus saat pemain masuk.
    2. **Rumah Teh Sakura** (`x: 152, z: -15, 16×12 m`): dibangun dari **KayKit Dungeon + Restaurant Bits** dengan auto-cutout `Cutout_sakura_house`.
  - **5 Spesies Pohon Organik Rindang (pengganti pohon kerucut mainan):** Oak Hijau, Maple Emas, Sakura Merah Muda, Cedar Pegunungan, dan Palem Pantai — batang bercabang + kanopi berlapis bergradasi cahaya + semak berbunga + batu tebing berlumut.
  - **Detail Desa & Bukit:** 25 bangunan KayKit Medieval Hexagon (kipas kincir angin & kincir air berputar di Three.js), perbukitan tebing tinggi (`10–11.5 m`), **air terjun tebing + kolam toska** di sisi barat laut, dan **untaian lampu lentera gantung** (*catenary garlands*) melengkung di atas jalan.
  - **Lisensi CC0:** tercatat lengkap di `landing/media/minigame/CC0-LICENSE.txt`.

### C. Shader Dataran, Rumput 3D, Langit Mendung Salju & Air Laut Realistis (`landing/minigames/mg-world-3d.mjs`)
- **Langit Berawan Gelap Penuh 360° (`OVERCAST_SKY_FRAG`):** shader awan mendung berlapis bergerak menutupi seluruh kubah langit untuk **Pagi / Senja / Malam** + 24 gugusan awan mendung rendah.
- **Salju & Tumpukan Salju 3D:**
  - `1.050` butir salju melayang tertiup angin (`createCloudsAndSnow`).
  - Shader dataran (`enhanceTerrainMaterial`) melukis *cobblestone* jalan/alun-alun, rumput bertekstur, strata batu tebing, pasir pantai beriak, dan **selimut salju berkilau** (`uSnowCover`).
  - `createSnowdrifts`: **~220 tumpukan salju 3D** (`InstancedMesh`) di depan Balai Agung, alun-alun, rumah, jembatan, dan pangkal pohon.
  - `createLivingMeadow`: **2.650 rumput 3D bergoyang angin + 700 bunga liar** (`InstancedMesh`).
- **Air Laut Realistis (`OCEAN_VERTEX_SHADER` / `OCEAN_FRAGMENT_SHADER`):**
  - Memakai `256×256` terrain heightmap `DataTexture` untuk gradasi kedalaman nyata (toska jernih transparan di bibir pantai + *caustics* → biru laut → biru safir dalam), riak analitik 5-lapis, pantulan Fresnel langit, *specular sparkle* matahari/bulan, dan buih ombak pantai organik bergerak.

### D. Menu **Paused**, **Graphics (Apply + Tirai Awan)**, **Photo Mode**, & **Audio**
- **Menu Paused (`Esc` atau tombol `Pengaturan` di HUD):** kartu krem hangat membulat sesuai referensi user:
  - `Resume`, `Photo mode` (sembunyikan HUD, bebas orbit kamera klik kiri/kanan, tombol **Simpan Foto PNG**), `Controls`, `Graphics`.
  - Panel audio: slider **Music** (`0–100%`), pemilih track **`Firelit Tavern 1/3`** (`Firelit Tavern`, `Perapian Salju`, `Angin Lentera` di `mg-music.mjs`), mode **`In order / Shuffle / Repeat one`**, slider **Effects** (`0–100%` di `mg-sfx.mjs`), plus 41 klip suara AI NPC Indonesia (`landing/media/minigame/voices/`, `mg-voice.mjs`).
- **Panel Graphics (`landing/minigames/mg-storage.mjs` v2 + `dashboard-minigame.mjs`):**
  - **Default yang diminta user:** Preset **`Sedang`**, Skala Resolusi **`Otomatis`** (DPR maks `1.25x`), Bayangan **`1K Sedang`**, Jarak Pandang **`240m`**, Culling Belakang Kamera **`Aktif (ON)`**.
  - Pilihan manual lengkap: Preset `Rendah / Sedang / Tinggi / Ultra Maksimal (2.0x + 4K)`, Skala Resolusi `Otomatis / 0.75x / 1.0x / 1.5x / 2.0x Ultra`, Bayangan `Mati / 1K / 2K / 4K`, Jarak Pandang `150–520m`, Slider Rumput & Salju 3D, Slider Intensitas Salju, Toggle Culling.
  - **Mode Draft + Apply + Animasi Tirai Awan:** mengubah setting hanya masuk *draft* (`pendingGraphics`) dan mengaktifkan tombol **`Apply Grafis`** & **`Batal`**. Saat **`Apply Grafis`** diklik, dua sayap awan salju berlapis menutup mulus dari kiri & kanan, muncul kartu loading dengan *progress bar*, grafis diterapkan + 2 frame pemanasan dirender di balik awan, lalu tirai awan membuka kembali.
- **Optimasi Culling Belakang Kamera (`updateViewCulling`):**
  - Menyembunyikan otomatis bangunan, pohon, semak, batu, jembatan, lentera, dan NPC yang berada di belakang pandangan kamera (*back-hemisphere dot product* + *camera frustum* + *viewDistance*), sambil menjaga radius dekat pemain (`18 m`) tetap aktif agar bayangan tidak berkedip.
  - Terbukti live di panel Graphics: `Terlihat: 65 · Belakang layar disembunyikan: 117` (>64% objek disembunyikan).
  - Saat menu **Paused** dibuka, render loop 3D dihentikan sementara agar laptop adem.

---

## 3. Peta File Utama yang Diubah / Ditambah

| File | Peran |
|---|---|
| `landing/minigames/mg-world-3d.mjs` | Terrain heightmap, GLSL ocean shader, GLSL overcast cloud sky shader, terrain detail + snow shader, 3D grass & snowdrifts, Blender GLB mount, Ultra/Medium graphics engine, behind-camera culling |
| `landing/minigames/mg-assets.mjs` | Preloader GLB termasuk `festival-island.glb` (`spawnWorldGlbScene`) |
| `landing/minigames/mg-storage.mjs` | Persistensi progres, audio, dan `graphics` (`GRAPHICS_SCHEMA_VERSION = 2`, default `Sedang` + `Otomatis`) |
| `landing/minigames/mg-music.mjs` | Engine musik `firelit-tavern.mp3` (volume, 3 variasi track, `order/shuffle/repeat`, auto-ducking) |
| `landing/minigames/mg-sfx.mjs` | Efek suara Web Audio API + kontrol volume |
| `landing/minigames/mg-voice.mjs` | 41 klip suara AI NPC Indonesia (offline `.mp3` + fallback) |
| `landing/dashboard-minigame.mjs` | Full-screen HUD, tombol Kembali, menu Paused/Controls/Graphics/Photo Mode, draft + Apply tirai awan |
| `landing/dashboard-minigame.css` | Style full-screen 3D, kartu Paused krem taktil, panel Graphics, dan animasi tirai awan kiri–kanan |
| `scripts/blender/build_festival_island.py` | Script Blender 5.2 generator `festival-island.blend` & `festival-island.glb` |
| `scripts/blender/export_festival_island.py` | Script ekspor ulang `.blend` → `.glb` |
| `assets/blender/festival-island.blend` | File proyek Blender 5.2 (self-contained) |
| `landing/media/minigame/world/festival-island.glb` | Aset dunia 3D final (`6.16 MB`) |
| `landing/test/minigame.test.mjs` | Tes unit + verifikasi eksistensi `festival-island.glb`, `firelit-tavern.mp3`, `nara-welcome.mp3`, dan lantai walk-in kedua hall |
| `landing/evidence/blender-kaykit-ocean-2026-12-27/` | 5 screenshot verifikasi awal (Alun-Alun, Interior Balai Agung, Pantai Pagi/Senja, Malam) |
| `landing/evidence/winter-overcast-settings-2026-12-27/` | 4 screenshot verifikasi final (Langit mendung salju, Paused menu, Graphics panel + culling counter, Tirai awan loading) |

---

## 4. Pelajaran & Gotcha Penting untuk Sesi AGY Berikutnya

1. **`.mg-modal-layer` memakai `pointer-events: none`:** setiap kartu dialog di dalamnya (`.mg-sheet`, `.mg-pause-card`) **WAJIB** memiliki `pointer-events: auto`. Selalu uji klik dengan `page.locator(...).click()` asli (bukan `.evaluate(el => el.click())` yang melewati hit-testing CSS).
2. **Presisi GLSL `ShaderMaterial`:** jangan menulis `precision mediump float;` manual di fragment shader saat vertex shader memakai default `highp` Three.js — WebGL akan melempar error `Precisions of uniform 'uTime' differ between VERTEX and FRAGMENT shaders`. Biarkan Three.js menyuntik presisi otomatis.
3. **Cloud AGY vs beban GPU browser:** memindahkan workspace ke Cloud AGY meringankan CPU/RAM laptop untuk server/build/agent, **tetapi rendering WebGL Three.js tetap berjalan di GPU browser user**. Jika user ingin GPU laptop jauh lebih enteng lagi di masa depan, langkah tercepat adalah **merge mesh statis per material di `festival-island.glb`** (menurunkan ~1.200 draw call menjadi <25 draw call) sambil mempertahankan `Cutout_grand_hall`, `Cutout_sakura_house`, dan kipas kincir angin tetap terpisah.
4. **Windows Playwright:** `playwright-core` terpasang di mesin lokal user (`C:\projects\website\spectre_terminal\node_modules\playwright-core\index.mjs`); gunakan CDP `Page.captureScreenshot` saat scene WebGL aktif merender `requestAnimationFrame` agar tidak timeout menunggu stabilitas animasi.

---

## 5. Rencana Lanjutan (Pending Persetujuan User)

- [ ] **Commit & Push Git (STOP-GATE):** seluruh perubahan Pulau Festival 3D masih `uncommitted` — minta izin eksplisit user sebelum `git commit` & `git push`.
- [ ] **Opsional (jika diminta user):** optimasi *static mesh merge* per material di `build_festival_island.py` agar draw call turun drastis (<25 draw call) untuk 60 FPS ringan di laptop biasa.
