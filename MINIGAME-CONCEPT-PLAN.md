# MINIGAME-CONCEPT-PLAN.md — Pulau Festival Asia (Halaman Mini-Game 3D Third-Person)

> **Status:** Rancangan Konsep 3D Third-Person (Siap Review & Eksekusi Bertahap)  
> **Tanggal:** 2026-12-27  
> **Gaya Utama:** Dunia 3D miniatur *cozy* **Third-Person** (terinspirasi *Lantern Valley*, *Ramen Wars*, *SIT Virtual Campus Tour*, *Gucci La Famiglia*, *Pawww.shop*, dan *Neal.fun Cursor Camp*) yang dibangun 100% memakai **Three.js vendored** di repo ini (zero npm deps).

---

## 1. Visi Utama: Halaman Mini-Game sebagai Dunia 3D Third-Person

Alih-alih sekadar halaman daftar tombol 2D, halaman Mini-Game Sapa Asia adalah sebuah **dunia miniatur 3D yang bisa dijelajahi langsung dengan karakter Penjelajah (Nara) dari sudut pandang Third-Person**.

- **Bedanya dengan Atlas 3D & Quest:**
  - **Atlas 3D (`view-atlas`):** Peta benua makro untuk eksplorasi geografi & membaca profil 48 negara.
  - **Quest (`view-quest`):** Perjalanan 10 pos bertahap per negara di peta seni 2D berawan.
  - **Halaman Mini-Game (`Pulau Festival Asia`):** Dunia 3D *third-person* tempat pemain **berlari, melompat, meluncur (*glide*), menyalakan lentera, mengobrol dengan NPC, berburu artefak, dan mampir ke kedai/kios 3D** untuk memainkan 5 mini-game budaya Asia yang *replayable*.
- **Penempatan Halaman:**
  - Direkomendasikan sebagai view baru di Dashboard (`view-minigame`, URL `/dashboard?tab=minigame`) agar langsung tersambung ke akun, XP topbar, Kalender Belajar, tema Terang/Malam, dan Meja Ekspedisi 3D (juga bisa ditambah pintasan langsung dari Landing Page jika diinginkan).

---

## 2. Pengalaman Inti 3D Third-Person (*Character, Camera & Controls*)

### Karakter Pemain (Penjelajah 3D Stylized)
- Dibangun secara **prosedural di Three.js** (tanpa perlu aset `.glb` berat puluhan MB — langsung jalan 60fps & muat instan; tetap mendukung upgrade `.glb` lewat `landing/vendor/expedition-gltf.mjs` nanti).
- Ciri visual selaras `DESIGN.md`: jubah/jaket hijau hutan (`#172e27`), syal berkibar warna amber (`#ebad57`), ransel kompas & lentera kecil di pinggang yang menyala saat malam.
- **Animasi Hidup:**
  - *Idle* (bernapas lembut + melirik), *Walk/Run* (ayunan kaki-tangan + kepulan debu kecil di pijakan), *Jump* & *Double-Jump*, *Glide* singkat (syal/lentera menahan jatuh saat melompat dari teras tinggi), dan *Interact* (melambai/mengangguk ke NPC atau menyalakan lentera).

### Kamera Third-Person (*Smooth Follow + Cinematic Zoom*)
- **Mode Jelajah (*Overworld*):** Kamera mengikuti dari belakang-atas (*soft tilt-shift* miniatur ala *Lantern Valley*) dengan *spring damping* halus, anti-tembus tanah, dan bisa diputar opsional (drag mouse kanan / tombol `Q` & `E` / geser area kanan layar di HP).
- **Mode Transisi Mini-Game:** Saat pemain menekan Interaksi (`E` / ketuk tombol) di depan Kedai, Kios, atau NPC, kamera **meluncur mulus (*smooth camera tween*)** dari sudut *third-person* langsung ke:
  - *Close-up Meja Dapur 3D* (untuk Kedai Ramen & Jamuan),
  - *Over-the-Shoulder Dialog* (untuk Interogasi Detektif NPC),
  - *Meja Kasir & Rak 3D* (untuk Kios Suvenir).
  Setelah selesai, kamera meluncur balik ke *third-person* tanpa layar loading!

### Kontrol Desktop, Mobile & Fallback
| Perangkat | Gerak | Lompat / Glide | Interaksi | Kamera & Pintasan |
|---|---|---|---|---|
| **Desktop** | `W A S D` atau tombol Panah (+ `Shift` lari cepat) | `Space` (tekan lagi di udara untuk *glide*) | `E` / `Enter` / Klik objek 3D | Drag kanan / `Q`–`E` putar kamera, `M` buka peta *fast-travel* 5 zona |
| **Mobile (`375px`–`768px`)** | Virtual thumbstick kiri bawah | Tombol `Lompat` kanan bawah | Tombol kontekstual `Interaksi` muncul otomatis saat dekat objek/NPC | Geser sisi kanan untuk putar kamera + menu *Fast-Travel* 1 ketuk |
| **Tanpa WebGL / Aksesibilitas** | — | — | Fallback kartu interaktif 2D agar semua 5 mini-game tetap bisa dimainkan tanpa crash (memenuhi kontrak `withoutWebGL` Sapa Asia) | Navigasi keyboard penuh |

---

## 3. Tata Ruang Dunia 3D: `Pulau Festival Asia`

Ukuran dunia dirancang **padat dan intim (`90 × 90` unit)** — cukup 40–50 detik lari dari ujung ke ujung sehingga tidak pernah terasa kosong dan setiap beberapa langkah selalu ada objek, jembatan, NPC, atau lentera:

- **Alun-Alun Tengah (Spawn & Menara Kompas):**
  - Papan Rekor & Medali 3D, NPC Nara (memberi misi harian & panduan kontrol), dan 5 jembatan kayu/batu menuju 5 pulau mini kawasan Asia.
- **5 Pulau Kawasan Berhias Miniatur 3D (Reuse `landing/world-landmarks.mjs`):**
  1. **Pulau Timur** (Torii, Pagoda, Hanok, pohon sakura) — lokasi **Kedai Ramen & Jamuan 3D**.
  2. **Pulau Tenggara** (Candi, Rumah Adat, Phinisi di dermaga) — lokasi **Dermaga & Kios Suvenir 3D**.
  3. **Pulau Selatan & Jalur Sutra** (Gerbang Iwan, Kubah, Bazar rempah) — lokasi **Alun-Alun Misteri Detektif**.
  4. **Pulau Tengah & Stepa** (Yurt, menara batu, jembatan gantung) — rute **Platforming Lentera & Artefak**.
  5. **Pulau Barat & Bukit Observasi** (Kubah Ottoman, oasis, menara teleskop) — puncak **Festival Malam Seribu Lentera**.
- **Suasana Langit Dinamis:** Terintegrasi dengan `world-atmosphere.mjs` — pemain bisa jelajah saat Pagi Botani, Senja Emas, atau *Studio Malam* (otomatis berubah lebih dramatis saat memainkan misi lentera).

---

## 4. Rancangan 5 Mini-Game 3D Satu Per Satu

---

### Mini-Game 01 — `Lembah Lentera Asia` *(Overworld 3D Platforming)*
- **Inspirasi Utama:** `lanternvalley.vercel.app` (third-person lari, lompat, *glide*, kumpulkan *Sparks*, nyalakan lentera desa sebelum festival malam).
- **Cara Main di Dunia 3D:**
  1. Bicara ke **Nara di Menara Kompas** (atau klik *Fast-Travel → Lembah Lentera*) untuk memulai misi *Malam Seribu Lentera*.
  2. Langit pulau perlahan masuk ke **senja menuju malam**; **10 Lentera Batu 3D** tersebar di 5 pulau kawasan (di ujung jembatan, puncak teras batu, tepi dermaga, dekat pagoda/candi) dalam keadaan padam, disertai **Percikan Cahaya (*Sparks*)** yang memandu jalur lompat & *glide*.
  3. Pemain berlari & melompat menghampiri tiap lentera → tekan `E`/ketuk → muncul tantangan kilat 1 langkah (tebak negara dari sapaan lokal / ibu kota / kawasan / aksara dari data 48 negara).
  4. Jawaban benar langsung menyalakan lentera dengan pendar cahaya amber 3D (`PointLight` / emissive glow) + menerbangkan lampion 3D ke langit malam.
  5. Saat semua 10 lentera menyala, seluruh pulau terang oleh lampion terbang, kembang api partikel lembut menyala di langit, dan pemain meraih medali + XP + catatan tradisi festival cahaya Asia (*Loy Krathong*, *Obon*, *Diwali*, *Festival Lentera*).
- **Mode:** Mode **Santai** (tanpa batas waktu, fokus jelajah) dan Mode **Festival** (kejar rekor waktu terbaik).

---

### Mini-Game 02 — `Kedai Ramen & Jamuan 3D` *(3D Stall Counter + Tactile Cooking)*
- **Inspirasi Utama:** `ramenwars.merci-michel.com` (berjalan di dunia 3D menuju kedai ramen lalu meracik mangkuk dari kombinasi bahan untuk tamu).
- **Cara Main di Dunia 3D:**
  1. Berjalan *third-person* ke **Kedai Jamuan 3D** di Pulau Timur (tirai *noren* bergoyang, uap 3D mengepul, NPC koki melambai).
  2. Tekan `E` → kamera meluncur mulus dari *third-person* ke **Meja Racik 3D (*first/close-up counter*)**.
  3. Pilih kedai negara (6 menu awal: **Jepang · Ramen & Etika Sumpit**, **Indonesia · Jamuan Teh & Sajian Nusantara**, **Korea · Bibimbap**, **Arab Saudi · Qahwa & Kurma**, **Vietnam · Pho**, **Thailand · Pad Thai**).
  4. NPC tamu 3D muncul di seberang meja membawa pesanan + 1 syarat etiket lokal. Pemain klik/tarik bahan 3D (mi/nasi, kuah/teh, lauk/topping, dan posisi alat saji/sumpit) → tiap bahan jatuh memantul secara 3D ke dalam mangkuk/nampan.
  5. Sajikan → tamu 3D bereaksi (mengangguk senang / memberi koreksi etiket singkat dengan nada ramah) → skor, kombo, dan medali dihitung dari 3 pesanan per ronde.

---

### Mini-Game 03 — `Misteri Alun-Alun Asia` *(Third-Person 3D Detective & NPC Interrogation)*
- **Inspirasi Utama:** `lafamigliamysteryunfolds.gucci.com` (misteri detektif berbasis percakapan & pengumpulan petunjuk dari para karakter).
- **Cara Main di Dunia 3D:**
  1. Ambil **Surat Kasus** dari papan buletin di Alun-Alun Tengah (contoh: *"Artefak kompas perak tertinggal di bazar — temukan negara asal pemiliknya dari 4 saksi di pulau!"*).
  2. Di dunia 3D, **4 NPC Saksi** berdiri di lokasi berbeda (Dermaga, Bazar Rempah, Gerbang Pagoda, Taman Candi) dengan penanda melayang di atas kepala.
  3. Pemain berlari *third-person* menghampiri tiap saksi → tekan `E` → kamera masuk ke **sudut dialog 3D *over-the-shoulder***.
  4. **Uji Sapaan & Etika:** Pilih sapaan/gestur sopan yang tepat untuk membuka kepercayaan saksi → saksi memberi petunjuk berbasis data asli 48 negara (`assets/dossiers/<ID>.json` & `asia-facts.mjs`: negara tetangga, aksara, ibu kota, landmark, kebiasaan).
  5. **Hybrid AI + Offline:** Jika `/api/nara-study` aktif, pemain boleh mengetik 1 pertanyaan bebas langsung ke saksi; di mode static/offline (`dist/`), tersedia 3 pertanyaan terarah sehingga 100% tetap bisa ditamatkan tanpa API key.
  6. Kembali ke **Meja Deduksi** di Alun-Alun untuk memilih jawaban akhir (maks 2 percobaan) dan buka cap detektif!

---

### Mini-Game 04 — `Kios Suvenir 3D` *(3D Interactive Shop Counter & Asian Currency)*
- **Inspirasi Utama:** `pawww.shop` (eksplorasi rak barang 3D interaktif dengan *micro-interaction* responsif & suasana toko yang hidup).
- **Cara Main di Dunia 3D:**
  1. Berjalan *third-person* ke **Kios Suvenir 3D** di Pulau Tenggara. Rak kayu 3D memajang miniatur barang khas Asia (teko matcha, kain batik, lampion, karpet tenun, porselen) yang membesar lembut & berputar saat disorot kursor (*raycasting*).
  2. Tekan `E` → kamera geser ke **Meja Kasir 3D** dengan **Nampan Uang 3D** (*coin tray* — mengajarkan kebiasaan menaruh uang di nampan pada transaksi Asia Timur).
  3. Pemain melayani/membeli 5 barang berturut-turut dalam mata uang lokal (12 mata uang awal: `JPY`, `IDR`, `KRW`, `CNY`, `SGD`, `MYR`, `THB`, `VND`, `INR`, `SAR`, `TRY`, `UZS` → ekspansi 48 negara):
     - Klik/drag koin & lembar uang ke nampan 3D hingga nominal harga atau kembalian tepat.
     - Tutup transaksi dengan memilih frasa terima kasih lokal + tombol dengar pelafalan Web Speech API.

---

### Mini-Game 05 — `Berburu Artefak Pulau & Toybox 3D` *(3D Collectible Hunt & Interactive World)*
- **Inspirasi Utama:** `neal.fun/cursor-camp` + `singaporetech.edu.sg/virtual-campus-tour/` (eksplorasi santai, berburu benda tersembunyi untuk koleksi lencana, dan benda-benda lingkungan yang bisa dimainkan).
- **Cara Main di Dunia 3D:**
  1. Berjalan bebas keliling 5 pulau dalam mode *third-person* untuk mencari **15 Artefak Budaya Tersembunyi** (di balik gerbang Torii, di dekat perahu Phinisi, di puncak bukit, dekat yurt, di samping kolam oasis).
  2. **Kompas Radar Halus:** HUD kecil menunjukkan jumlah temuan (`0/15`), jarak dalam meter ke artefak terdekat, dan pendar kilau emas halus saat pemain makin dekat.
  3. **Objek *Toybox* 3D Interaktif:** Di seluruh pulau ada objek mainan yang bereaksi seru saat didekati/diklik:
     - **Gong Nusantara** (bergetar + riak cincin visual),
     - **Kucing Kuil (*Maneki-neko*)** (melambai & melompat kecil),
     - **Perahu Dermaga** (bergoyang & memercikkan riak air),
     - **Lonceng Angin & Lampion** (berayun saat karakter lewat),
     - **Teleskop Bukit Observasi** (mengintip panorama seluruh pulau + fakta arah mata angin Asia).
  4. Tiap artefak yang ditemukan membuka kartu pengetahuan singkat (bersumber dari profil 48 negara) dan masuk ke **Buku Koleksi Pulau**.

---

## 5. Batasan Teknis, Performa & Kepatuhan Repo

- **Engine:** Three.js WebGL2 dari `landing/vendor/three.module.js` (zero npm deps, tidak mengunci ke WebGPU agar tetap lancar di laptop biasa, HP, dan Playwright SwiftShader).
- **Target Performa (60fps di Desktop, 30–60fps stabil di Mobile):**
  - `InstancedMesh` untuk pepohonan, rumput, batu, pagar jembatan, lentera, dan percikan cahaya (menekan *draw calls* < 60).
  - `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
  - Bayangan directional terfokus di radius sekitar karakter (*shadow frustum* mengikuti pemain).
  - Loop `requestAnimationFrame` otomatis berhenti saat tab browser disembunyikan atau user pindah dari `view-minigame`.
  - Pembersihan memori penuh (`dispose()` geometry, material, texture, renderer, dan listener) saat keluar halaman — nol WebGL context leak.
- **Fisika & Kolisi Ringan (< 150 baris, tanpa library fisika eksternal):**
  - Evaluasi tinggi daratan (*smooth height function* per pulau & jembatan).
  - Kolisi lingkaran/AABB untuk bangunan, kios, dan batas pulau + *trigger radius* untuk NPC, lentera, dan artefak.
- **Anti-Slop & Aksesibilitas:**
  - Mengikuti palet `DESIGN.md` (hijau botani, krem editorial, amber — tanpa neon ungu-biru).
  - Tanpa emoji sebagai ikon HUD (pakai SVG inline).
  - Tanpa suara beep sintetis mengganggu (hanya TTS Web Speech API untuk frasa bahasa asli).
  - 4 state UI wajib: *Loading* (progress muat dunia 3D), *Empty* (belum ada rekor/medali), *Error + retry* (gagal init WebGL → tawarkan fallback 2D), *Partial* (mode offline tanpa AI).

---

## 6. Sistem Progres & Integrasi Dashboard

- **Storage terisolasi per akun:** `sapa-asia.minigame.v1.<userId>` menyimpan:
  - `bestScores` (per game), `medals` (`bronze`/`silver`/`gold`), `litLanterns`, `foundArtifacts` (`0..15`), `solvedCases`, `badges`, `totalXp`, dan posisi terakhir karakter di pulau.
- **Sinkronisasi Otomatis:**
  - `getMinigameBonusXp(userId)` digabung ke XP topbar (`dashboard-shell-helpers.mjs`) & HUD Meja Ekspedisi 3D.
  - Menyelesaikan mini-game atau menyalakan lentera mencatat aktivitas harian di `dashboard-activity.mjs` (menjaga *streak* Kalender Belajar).

---

## 7. Arsitektur File Modular

| File Baru | Tanggung Jawab |
|---|---|
| `landing/dashboard-minigame.mjs` | Controller view `minigame`: siklus hidup canvas 3D, HUD, overlay 5 mini-game, *fast-travel*, fallback non-WebGL |
| `landing/dashboard-minigame.css` | Styling HUD minimalis, virtual joystick mobile, modal dialog/dapur/kasir, dark mode & responsif 375–1440px |
| `landing/minigames/mg-storage.mjs` | Persistensi skor, medali, artefak, lentera, lencana, dan helper XP per akun |
| `landing/minigames/mg-world-3d.mjs` | Scene Three.js `Pulau Festival Asia`: 5 pulau kawasan, jembatan, air, dekorasi `InstancedMesh`, integrasi `world-landmarks.mjs` & `world-atmosphere.mjs` |
| `landing/minigames/mg-character-3d.mjs` | Karakter Penjelajah 3D prosedural, animasi lari/lompat/*glide*, kolisi, kamera *third-person* & *camera tween* ke stasiun |
| `landing/minigames/mg-lantern-game.mjs` | Logika Mini-Game 01 (*Lembah Lentera Asia* — 10 lentera + *sparks* + kuis kilat 48 negara) |
| `landing/minigames/mg-kitchen-game.mjs` | Logika & visual meja 3D Mini-Game 02 (*Kedai Ramen & Jamuan 3D* — 6 kedai flagship) |
| `landing/minigames/mg-detective-game.mjs` | Logika NPC 3D, sapaan etika, petunjuk dossier 48 negara & papan deduksi Mini-Game 03 (*Misteri Alun-Alun*) |
| `landing/minigames/mg-shop-game.mjs` | Logika rak 3D raycast, nampan uang 3D & 12 mata uang Asia Mini-Game 04 (*Kios Suvenir 3D*) |
| `landing/minigames/mg-artifacts-toybox.mjs` | 15 artefak tersembunyi, radar jarak & objek *toybox* interaktif Mini-Game 05 (*Berburu Artefak Pulau*) |

**File Eksisting yang Disambungkan:**
- `landing/dashboard.html` — tambah `<section id="view-minigame">` + `<link>` CSS + tombol navigasi.
- `landing/dashboard-app.mjs` & `landing/dashboard-navigation.mjs` — daftarkan view `'minigame'`.
- `landing/preview.mjs` & `scripts/build-static.mjs` — WAJIB daftarkan semua `.mjs` & `.css` baru agar preview & `dist/` tidak putus impor.

---

## 8. Roadmap Eksekusi Bertahap (M1 – M7)

| Fase | Fokus | Deliverable Utama | Gate Verifikasi |
|---|---|---|---|
| **M1 — Dunia 3D Third-Person** | Fondasi *playable overworld* | `view-minigame`, 5 pulau + jembatan, karakter 3D jalan/lompat/*glide*, kamera *third-person*, joystick mobile, *fast-travel*, fallback non-WebGL | Jalan mulus di 1440px & 375px, 0 error WebGL, `node --test` hijau |
| **M2 — Game 01 (`Lembah Lentera`)** | Misi utama *overworld* | 10 lentera 3D + percikan cahaya + transisi langit senja→malam + kuis kilat 48 negara + simpan medali/XP | 10/10 lentera bisa dinyalakan sampai selebrasi festival |
| **M3 — Game 05 (`Artefak & Toybox`)** | Eksplorasi & *juice* dunia | 15 artefak tersembunyi + radar jarak + 5 objek *toybox* interaktif (gong, kucing kuil, perahu, lonceng, teleskop) | Semua 15 artefak terjangkau karakter & tersimpan per akun |
| **M4 — Game 02 (`Kedai Jamuan 3D`)** | Transisi kamera + dapur 3D | Kamera zoom ke meja kedai 3D + 6 kedai (JPN, IDN, KOR, SAU, VNM, THA) + bahan 3D masuk mangkuk + cek etiket | Bisa main penuh pakai mouse, touch, maupun keyboard |
| **M5 — Game 03 (`Misteri Alun-Alun`)** | NPC 3D + deduksi | 4 NPC 3D saksi + kamera *over-the-shoulder* + kasus 48 negara + opsional `/api/nara-study` & fallback offline | Tuntas penuh di mode offline/static `dist/` |
| **M6 — Game 04 (`Kios Suvenir 3D`)** | Rak 3D + transaksi mata uang | Raycast barang 3D + meja kasir & nampan uang 3D + 12 mata uang Asia + TTS frasa belanja | Hitungan harga/kembalian tercover unit test |
| **M7 — Integrasi & QA Final** | Rilis bersih | Sinkron XP topbar/Kalender/Meja Ekspedisi + audit performa + Playwright 375/768/1024/1440 | `scripts/verify.ps1` exit 0, 0 console error, 0 memory leak |

---

## 9. 3 Keputusan Cepat Sebelum Mulai Bangun M1

1. **Posisi Tombol Halaman Mini-Game:**
   - Masuk ke **Navbar Utama Atas** (jadi 5 tahap: `01 Jelajah` → `02 Bahasa` → `03 Quest` → `04 Pulau 3D / Mini-Game` → `05 Meja 3D`), **atau** di **Menu Drawer + tombol pintasan** biar topbar tetap 4 tahap?
2. **Karakter Pemain 3D:**
   - Langsung pakai **Nara versi 3D prosedural** (cepat, ringan, nyambung sama maskot Sapa Asia), atau mau ada **pilih warna/aksesori karakter** sederhana (misal topi caping / syal / kompas)?
3. **Nama Resmi Halaman:**
   - **`Pulau Festival`** / **`Pulau Mini-Game`** / **`Balai 3D`** / nama lain pilihanmu?
