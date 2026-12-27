# MINIGAME-OVERHAUL-PLAN - Overhaul Pulau Festival 3D

Rencana implementasi untuk overhaul minigame 3D: musik, duduk, WASD, aksesori, cuaca/langit/awan, HUD, panel objektif, minimap, pointer lock, transisi Grafis Apply, dan loading screen.

- Tanggal: 2026-12-27
- Status: draft rencana revisi 2. Keputusan user D1-D4 sudah dikunci (2026-12-27); belum ada perubahan kode untuk overhaul ini.
- Acuan: `AGENTS.md`, `DESIGN.md`, `docs/WORKFLOW.md`, `docs/QA-VERIFICATION.md`, `docs/ARCHITECTURE.md`, `MINIGAME-CONCEPT-PLAN.md`.
- Skill yang dipakai: `antislop` (core + Delivery Gate `:620-708`), `antislop-ui`, `antislop-human`, `antislop-copywriting`, `antislop-code`, `antislop-layoutmobile`, `verification-planning`, `ai-estimates`, `threejs-fundamentals`, `threejs-interaction`.
- Catatan working tree: ada perubahan belum commit di `landing/dashboard-minigame.mjs`, `landing/minigames/mg-music.mjs`, `landing/minigames/mg-perf-utils.mjs`, `landing/minigames/mg-world-3d.mjs` (fix musik/awan sebelumnya). Rencana ini bekerja di atas kondisi tersebut. Sebelum eksekusi, status commit/stash diputuskan user (STOP-GATE).
- Konvensi bukti: semua rujukan `file:baris` mengacu ke working tree per 2026-12-27.

---

## 0. Keputusan user (dikunci 2026-12-27)

R-23 (antislop): minta persetujuan sebelum membuat aset baru. Keputusan di bawah sudah dijawab user; yang tersisa hanya hal operasional yang disebut di kolom Catatan.

| ID | Pertanyaan | Keputusan user | Catatan eksekusi | Dampak ke paket |
|---|---|---|---|---|
| D1 | Sumber 3 trek musik yang berbeda | **Opsi A: 3 file audio terpisah**, mengikuti pola Lantern Valley: tiap trek punya sumber audio sendiri dan bisa diganti lewat Pengaturan (bukan satu file yang diputar ulang dengan rate beda) | Referensi `https://lanternvalley.vercel.app/` memuat 6 file mp3 terpisah di `assets/audio/` dengan mode `order`/`shuffle`/`repeat`; target kita 3 trek. Track 1 tetap `firelit-tavern.mp3`; 2 file baru wajib berlisensi jelas dan boleh didistribusikan di repo (catat sumber + lisensi di `DECISION_LOG.md` sebelum file ditambahkan). Jangan menyalin file dari deploy Lantern Valley tanpa izin lisensi; kandidat: Pixabay (Vadim_Makes_Sound; lisensi tiap trek perlu dicek, umumnya Pixabay Content License) atau CC0/CC-BY, dipilih dan dicatat saat M2 | M2 siap dikerjakan; gate R-23 tetap berlaku saat memilih 2 file baru |
| D2 | Nasib opsi cuaca "Lampion" | **"iya malem aja"**: Lampion dihapus dari pilihan cuaca; lentera langit hanya muncul saat `Waktu = Malam` | State lama `weatherMode: 'lampion'` dimigrasi ke `weatherMode: 'cerah'` + `skyMood: 'malam'`; night mode musik mengikuti `skyMood === 'malam'` | M3 siap dikerjakan |
| D3 | Elemen mana yang dimaksud Image 7 dan Image 8 | **Image 7 = bagian kiri bawah** (`.mg-radar-pill`, pill jarak/arah) dihapus. **Image 8 = objective kiri atas** (`.mg-zone-card` + `.mg-quest-tracker` lama) dihapus, diganti panel objektif kolaps yang dijelaskan di M4.2 | Jarak/arah tujuan yang dulu di radar pill pindah sebagai satu baris di panel objektif; statistik lentera/artefak/XP pindah ke modal Tugas (jangan hilang). `.mg-prompt-slot` (prompt E) dan `.mg-toast-slot` tetap karena fungsional | M4 siap dikerjakan; tidak ada elemen kiri bawah/objective lama yang tersisa |
| D4 | Isi dock kanan atas setelah Peta dihapus | **Setuju usulan**: dock tinggal `Suasana` + `Tugas`; Karakter dan Pengaturan pindah ke 3 tombol bulat kiri atas; tombol Peta dihapus dari dock (M buka peta, touch tap minimap) | Tidak ada duplikasi Karakter/Pengaturan di dock; handler mati dibersihkan | M4 siap dikerjakan |

Catatan operasional (bukan blocker rencana):
- **D5 (dari rencana awal)** tidak berlaku lagi karena Opsi B tidak dipilih; `firelit-tavern.mp3` tetap dipakai sebagai trek 1.
- **D6 STOP-GATE**: `git commit`/`push` dan penghapusan data tetap butuh persetujuan eksplisit user. Working tree saat ini punya perubahan belum commit di `landing/dashboard-minigame.mjs`, `landing/minigames/mg-music.mjs`, `landing/minigames/mg-perf-utils.mjs`, `landing/minigames/mg-world-3d.mjs`; putuskan commit/stash sebelum mulai M0.
- **R-23 aset**: persetujuan user untuk menambah 2 file audio baru (maks total 6 MB) dicatat saat M2 bersama sumber + lisensinya. Jika tidak ada trek berlisensi yang cocok, kembali ke user sebelum memilih jalur lain.

---

## 1. Ringkasan task board

| ID | Paket | File utama | Owner lane | Prasyarat | Status | Acceptance ringkas |
|---|---|---|---|---|---|---|
| M0 | Baseline, inventaris HUD, verifikasi tampilan aktual | `landing/evidence/minigame-overhaul-*/baseline/**`, `DECISION_LOG.md` | @oracle + @designer | - | Queued | Screenshot baseline 4 viewport; keputusan D1-D4 dicatat di `DECISION_LOG.md`; selector Image 6-8 terverifikasi di DOM aktual |
| M1 | Bug inti: WASD, duduk, aksesori | `landing/dashboard-minigame.mjs`, `mg-character-3d.mjs`, `mg-world-extras.mjs`, `mg-assets.mjs` | @fixer + @three-d-developer | M0 | Queued | W tidak hilang saat konteks/fokus; duduk menempel di 12 kursi; aksesori punggung tidak naik saat terbang |
| M2 | Musik 3 trek berbeda | `landing/minigames/mg-music.mjs`, `landing/media/minigame/music/*`, test | @fixer | M0 (D1 selesai; R-23 lisensi file baru) | Queued | 3 file trek beda nyata, tanpa 404, mode urutan & volume tetap jalan, sumber + lisensi tercatat |
| M3 | Langit, cuaca, waktu, awan 2 lapis | `mg-world-3d.mjs`, `mg-perf-utils.mjs`, `mg-storage.mjs`, `dashboard-minigame.mjs` (UI suasana) | @three-d-developer + @fixer | M0 (D2 selesai) | Queued | Berawan/Cerah terpisah dari Pagi/Senja/Malam; pagi berawan terang; matahari terlihat di cerah; awan dekat putih vs jauh; lampion bukan cuaca |
| M4 | HUD baru, panel objektif, minimap, pointer lock, konfirmasi keluar | `dashboard-minigame.mjs`, `dashboard-minigame.css`, `mg-minimap.mjs` | @designer (blueprint) + @fixer | M0 (D3, D4 selesai) | Queued | 3 tombol bulat kiri atas; radar pill kiri bawah + objective lama hilang, ganti panel objektif kolaps (Tab); dock sisa Suasana + Tugas; kursor terkunci saat main; minimap membedakan "Kamu" vs pin; modal "Yakin kembali?" |
| M5 | Loading ikonik + transisi Grafis Apply | `dashboard-minigame.mjs`, `dashboard-minigame.css` | @designer + @fixer | M4 (tokens/shared cloud) | Queued | Loading berlatar awan hijau-putih Sapa Asia; transisi Grafis memakai awan dari kiri+kanan + loading; reduced-motion aman |
| M6 | Test, QA browser, build, evidence, Delivery Gate | `landing/test/minigame.test.mjs`, `landing/qa/**`, `landing/evidence/minigame-overhaul-*/**` | @qa-verifier + @fixer | M1-M5 | Queued | `node --check`, test suite, build, `verify.ps1` exit 0; QA 375/768/1024/1440 tanpa error; laporan gate PASS |

Aturan lane `AGENTS.md` §5: satu file satu penulis; @designer/@oracle/@qa-verifier tidak menulis file implementasi; bukti QA di `landing/evidence/**`.

---

## 2. Prinsip desain & aturan anti-slop yang mengikat

Sumber: `DESIGN.md`, `.agents/skills/antislop/SKILL.md`, `antislop-ui`, `antislop-human`, `antislop-copywriting`, `antislop-code`, `antislop-layoutmobile`.

**Arah visual (sudah ditetapkan, R-37).** Light Botanical Cartographic Editorial: hijau-putih + satu aksen amber. Minigame memakai dua act yang sudah ada: HUD gelap forest (`#122922`, `#172e27`) dengan kertas krem (`#faf4e4`) dan amber (`#ebad57`); loading/transisi memakai act terang (`#f5f9f6`, `#dceae3`, `#eaf4ef`, `#cfe2d9`, `#ffffff`) dengan tinta `#122922`. Radius 8/14/20/999. Tipografi mengikuti token yang sudah dipakai dashboard/minigame, tanpa font baru.

**UI/UX.**
- Purpose test (R-26): setiap tombol harus punya aksi nyata. Handler mati (contoh `[data-mg-toggle-music]` di `dashboard-minigame.mjs:1971`) dihapus saat HUD dirombak.
- Tanpa gradient ungu-biru, tanpa glassmorphism baru (backdrop-filter baru hanya boleh di `.site-header`; HUD minigame pakai solid/semi-opak + border, bukan blur), tanpa glow berlebihan, tanpa `transition: all`.
- Ikon inline SVG (sudah ada `SVG_BACK`, `SVG_GEAR`, `SVG_USER`, `SVG_MAP`, `SVG_TASKS`, dll). Tidak ada emoji sebagai ikon atau di teks UI baru.
- Kontras: teks AA (4.5:1), ikon/batas kontrol 3:1 terhadap latar 3D. Elemen HUD di atas scene 3D memakai scrim/backing solid tipis atau outline gelap supaya kontras tidak bergantung isi scene.
- Keyboard & fokus: semua kontrol reachable Tab, focus ring terlihat, dialog `role="dialog"` + `aria-modal`, Esc menutup, focus trap ringan dan restore fokus. Tidak boleh `outline: none` tanpa pengganti.
- Target sentuh minimal 44x44 px; layout aman di 375px tanpa overflow horizontal; teks bisa zoom 200%.
- 4 state untuk UI data/loading: loading, empty, error + retry, partial. Loading screen lama sudah punya `[data-mg-loading]`, `[data-mg-ctx-lost]`, `[data-mg-fallback]`; state partial = beberapa aset gagal tetapi dunia tetap jalan (pesan jujur + opsi coba lagi).
- `prefers-reduced-motion`: semua animasi baru (cloud drift, panel, cloud curtain, loading) punya jalur instan/statis. Saat ini `dashboard-minigame.css` belum punya blok reduced-motion sama sekali (0 match).

**Copywriting.**
- Bahasa Indonesia, kalimat pendek, tanpa em-dash, tanpa klise AI ("elevate", "seamless", "next-gen", "tak terlupakan"), tanpa seruan berlebihan. Label konsisten: `Awan`, `Waktu`, `Salju`, `Tugas`, `Objektif`, `Kembali`, `Pengaturan`, `Karakter`.
- Klaim sesuai kenyataan (misal tombol pin menulis "pasang tujuan", bukan "menandai lokasi kamu").

**Kode & 3D.**
- Zero dependency baru. Jangan menambah modul `.mjs` baru kalau helper cukup di modul yang ada; kalau terpaksa modul baru: daftarkan di route `landing/preview.mjs` (route map fixed saat boot), `landingFiles` di `scripts/build-static.mjs`, dan test route di `minigame.test.mjs`.
- Fungsi wajar (<100 baris), tanpa `as any`, tanpa `catch {}` kosong, data user ke markup lewat `escapeHtml()`.
- Three.js: dispose geometry/material/texture saat teardown, pakai ulang objek temp di loop, clamp `dt`, hemat draw call (instancing), jangan bikin shader compile ulang tiap frame.

---

## 3. Temuan kode & akar masalah

| Poin user | Bukti kode | Akar masalah |
|---|---|---|
| 1. 3 trek musik ternyata sama | `landing/minigames/mg-music.mjs:3-10`, `:59-70`; `landing/media/minigame/music/firelit-tavern.mp3` (1.477.652 byte) satu-satunya file musik | Semua track di `VILLAGE_MUSIC_TRACKS` memakai satu URL `FIRELIT_TAVERN_URL`; `ensureAudio` selalu `new Audio(FIRELIT_TAVERN_URL)`; beda track cuma `playbackRate` dan `gain` |
| 2. Duduk tidak benar-benar duduk | `mg-world-extras.mjs:670-754` (`seatY = y + seatOffset`, cushion di `seatOffset + 0.04`), `mg-character-3d.mjs:384-400` (`pos.y = seatY`), `:253-281` (`modelSlot.position.y = -0.34`, clip `sit`), `:472-479` (auto berdiri jika `moveLen > 0.15`), `dashboard-minigame.mjs:1811-1826` | Root avatar diletakkan di tinggi permukaan kursi lalu offset -0.34 asal-asalan, bukan dari titik duduk/hip clip `sit`; input WASD yang masih ditahan (atau repeat) tidak dibersihkan saat E ditekan, jadi `step` langsung memanggil `standUp()` di frame berikutnya |
| 3. W kadang tidak terdaftar / tiba-tiba berhenti | `dashboard-minigame.mjs:2870-2871` (keydown return jika fokus INPUT/TEXTAREA), `:2945-2952` (contextmenu menghapus KeyW/A/S/D), `:2930-2936` (key hanya ditambah jika `!activeModal && !menuOpen`, `KeyQ/KeyZ` tanpa gate), `:3422-3427` (blur/visibility clear), `:814-847` (modal clear), `:2941-2943` (keyup global) | Context menu klik kanan menghapus WASD aktif; early return fokus input membuat keydown diabaikan sementara keyup tetap menghapus; event repeat tidak difilter; fokus bisa tertinggal di kontrol UI; tidak ada gate `pauseOpen`/`photoMode`; transisi modal/pause tidak menormalkan state kunci |
| 4. Cuaca/waktu membingungkan, pagi salju gelap, matahari pagi cerah tak terlihat | `mg-storage.mjs:29-33`, `:138-139`, `:212-213`; `dashboard-minigame.mjs:685-686`, `:722-744`, `:2355-2376`; `mg-world-3d.mjs:182-246` (SKY pagi zenith `0x26354a`, cloud `0x627488`), `:248-312` (SUNNY), `:494-554` (shader tanpa disk matahari), `:556-609` (shader dome + bintang), `:2740-2744` (lampion dipaksa SUNNY malam), `:3121-3122` (cloud opacity 0.82/0.96), `:3135-3141` (lentera hanya saat lampion) | "Lampion" dicampur sebagai cuaca padahal mengubah waktu jadi malam; palette berawan pagi memakai slate gelap; shader langit tidak punya uniform/disk matahari; tidak ada pemisahan kontrol awan on/off dari salju |
| 5. Awan cuma satu lapis | `mg-world-3d.mjs:2120-2166` (24 seed dekat + 22 seed ring jauh digabung satu `createInstancedClouds`), `mg-perf-utils.mjs:112-194` | Satu mesh instanced, satu material, satu opacity; tidak ada foreground putih dekat vs background terpisah, tidak ada toggle berawan/cerah |
| 6. Aksesori punggung miring/naik saat terbang | `mg-character-3d.mjs:35-123` (posisi hardcode caping y 2.18/2.02, sakura 2.16, golden halo, glider wing y 1.48 z -0.44, curator cape y 1.12 + clasp 1.64), `:156` (slot ditempel ke `root`), `:262` (slot ikut `sitDrop`), `:270-274` (`gliderGrp.position.y = gliding ? 0.45 : 0`, scale 1.45/1.25) | Aksesori tidak menempel ke node tubuh (`root/torso/head/body-mesh/head-mesh` ada di GLB, tidak ada bone spine/hips), memakai koordinat absolut model; glider diangkat 0.45 saat terbang; saat duduk ikut didorong -0.32 |
| 7. HUD kiri atas berantakan, tombol kembali tanpa konfirmasi | `dashboard-minigame.mjs:688-771`, `:1948-1951`, `:785-791` | Tombol teks Kembali + kartu zona + quest tracker memenuhi kiri atas; dock kanan berisi ambience/Tugas/Karakter/Peta/Settings (duplikasi peran); `[data-mg-exit]` langsung `onExit()`; bar instruksi keyboard di bawah kanan |
| 8. Minimap: klik menandai "aku" | `dashboard-minigame.mjs:389-392`, `mg-minimap.mjs:36-51`, `:53-70`, `:75+`; `dashboard-minigame.mjs:494-505`, `:1262-1334` | Klik canvas minimap memasang `customPin` sebagai tujuan, tapi marker tujuan mirip penanda pemain dan caption hanya "Klik peta untuk Pin"; tidak ada penanda "Kamu" vs "Tujuan" yang jelas; radar hanya bilang "Pin Peta" |
| 9. Mouse harus langsung menggerakkan kamera | `dashboard-minigame.mjs:2945-2982` (orbit hanya drag kanan di luar foto/pause), `:2984-3051` (pointermove pakai mask `e.buttons`), `:1150-1158` (panduan masih "Klik Kanan") | Belum ada pointer lock; kamera hanya bisa diputar dengan drag; tidak ada manajemen release/relock kursor untuk modal/pause/peta |
| 10. Panel objektif kolaps | Data siap di `mg-quests.mjs:3+`, `:197`, `:205-210`; tracker lama `dashboard-minigame.mjs:711`; radar `:494+` | Belum ada panel objektif ringkas; informasi tersebar di kartu zona, tracker, dan radar |
| 11. Transisi Grafis Apply belum bertema Sapa Asia | `dashboard-minigame.mjs:862+`; markup `:402-425`; CSS `dashboard-minigame.css:1404-1593`; referensi intro situs `landing/world.html:15-56`, `landing/landing-interactive.mjs:96-245`, `landing/world.css:110-267` | Cloud curtain memakai gradient/SVG biru-abu (`#8aa4be`, `#bfd3e6`, `#e3eef8`) ala salju generik, bukan palet hijau-putih `#ffffff/#eaf4ef/#cfe2d9` + wordmark seperti intro situs; loader kartu krem generik |
| 12. Loading entry kurang ikonik | `dashboard-minigame.mjs:360-378`, `:430+`; `dashboard-minigame.css:53-159` | Kartu loading generik di tengah stage, belum memakai bahasa visual awan Sapa Asia ("Asia di atas awan") |
| 13. Bar instruksi kanan bawah, bagian kiri bawah, dan objective kiri atas | `dashboard-minigame.mjs:777-792` (`.mg-hud-bottom`: radar pill, prompt, `.mg-controls-hint`); CSS `dashboard-minigame.css:434+`; kartu kiri atas `:691-712` | `.mg-controls-hint` (Image 6) dihapus; `.mg-radar-pill` (Image 7, kiri bawah) dihapus; `.mg-zone-card` + `.mg-quest-tracker` lama (Image 8, objective kiri atas) dihapus dan diganti panel objektif kolaps (D3) |
| 14. Panduan kontrol sudah tidak akurat | `dashboard-minigame.mjs:1150-1158` | Masih menyebut "Klik Kanan" untuk kamera; belum ada Tab/petunjuk klik kunci kursor |

Catatan: mapping elemen Image 6-8 mengikuti jawaban user (D3): Image 6 = bar instruksi `.mg-controls-hint`, Image 7 = bagian kiri bawah `.mg-radar-pill`, Image 8 = objective kiri atas `.mg-zone-card` + `.mg-quest-tracker`. Screenshot asli tidak tersedia sebagai file di workspace sesi ini, jadi detail visual lain tetap diverifikasi lewat baseline M0; deskripsi teks user dan selector DOM di atas yang mengikat.

---

## 4. Rencana teknis per paket

### M0 - Baseline dan verifikasi tampilan aktual

Owner: @oracle (audit/read-only) + @designer (rekomendasi visual).

Langkah:
1. Jalankan preview di port sendiri, login demo, ambil screenshot baseline 4 viewport (375, 768, 1024, 1440) untuk: loading entry, HUD normal, semua kombinasi cuaca x waktu saat ini, pause/settings, modal grafis, mode foto, duduk di 2 jenis kursi, aksesori di punggung saat idle dan terbang. Simpan di `landing/evidence/minigame-overhaul-<tanggal>/baseline/`.
2. Verifikasi di DOM aktual bahwa Image 6 = `.mg-controls-hint`, Image 7 = `.mg-radar-pill`, Image 8 = `.mg-zone-card` + `.mg-quest-tracker` (sesuai D3); catat selector final di baseline.
3. Catat keputusan D1-D4 (sudah dijawab user 2026-12-27) di `DECISION_LOG.md` (keputusan + tanggal + alasan). Saat M2 memilih 2 file audio baru, catat sumber + lisensi di tabel keputusan sebelum file ditambahkan.
4. Cek status commit working tree bersama user (STOP-GATE). Baseline test suite dijalankan dan hasilnya dicatat di evidence.

Acceptance:
- Folder baseline berisi minimal 12 screenshot bernama jelas + `console/failed-request` log bersih.
- D1-D4 tercatat di `DECISION_LOG.md`; selector Image 6-8 terverifikasi di DOM.
- Tidak ada perubahan kode di paket ini.

---

### M1 - Bug inti: input WASD, duduk, aksesori

Owner: @fixer (input/controller/HUD wiring) + @three-d-developer (pose duduk, anchor aksesori).
Write scope: `landing/dashboard-minigame.mjs`, `landing/minigames/mg-character-3d.mjs`, `landing/minigames/mg-world-extras.mjs`, `landing/minigames/mg-assets.mjs`, `landing/test/minigame.test.mjs`.

#### M1.1 State input WASD

1. Definisikan satu sumber kebenaran state main:
   - `isPlayState()` = `active && !activeModal && !menuOpen && !pauseOpen && !photoMode && !exitConfirmOpen && !characterShowcase` (variabel persis menyesuaikan yang ada; `characterShowcase` saat ini bagian dari modal/drawer, cek `setCharacterShowcase`).
   - `MOVEMENT_CODES = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ShiftLeft','ShiftRight']`.
2. `onKeyDown` (`dashboard-minigame.mjs:2867-2939`):
   - Tetap unlock musik di awal. Ganti cek fokus menjadi hanya abaikan jika target/activeElement adalah `INPUT`, `TEXTAREA`, `SELECT`, atau `isContentEditable` (kecuali Escape tetap ditangani untuk menutup modal).
   - Untuk kode gerak: abaikan `event.repeat` (kunci yang ditahan tidak menambah ulang setelah state dibersihkan; ini memperbaiki auto-stand setelah duduk dan auto-jalan setelah modal tutup).
   - Tambahkan kode gerak hanya jika `isPlayState()`. `KeyQ`/`KeyZ` juga hanya di play state (sekarang tanpa gate di `:2937-2938`).
   - `Space` trigger jump hanya di play state dan `!event.repeat`.
   - Saat masuk play state (menutup modal/menu/pause, klik kanvas, request pointer lock), panggil `document.activeElement?.blur?.()` jika elemen aktif adalah tombol/kontrol HUD supaya Space/Enter tidak mengklik tombol terakhir.
3. `bindCanvasDrag` (`:2945-2952`): hapus total penghapusan `keysDown` KeyW/A/S/D di handler `contextmenu`. Context menu tetap dicegah di kanvas. Orbit klik kanan dihapus dari alur utama karena diganti pointer lock (M4); fallback drag (jika pointer lock tidak didukung) tidak boleh menyentuh `keysDown`.
4. `clearMovementInputs()` (`:198-213`): pastikan menghapus `keysDown` (kode gerak + Q/Z), `touchInput`, dan `controller.moveInput` sekaligus. Panggil di semua transisi: `openModal`, `closeModal`, buka/tutup menu M, buka/tutup pause/settings, masuk/keluar photo mode, buka/tutup karakter showcase, konfirmasi keluar, window `blur`, `visibilitychange`, dan saat pointer lock lepas.
5. `syncKeyboardInput` (`:2853-2865`) hanya menulis ke controller saat `isPlayState()`; di luar itu `moveInput` dipaksa nol.

#### M1.2 Duduk yang benar

1. Anatomi kursi: `createSittableSeats` (`mg-world-extras.mjs:685-754`) menaruh cushion box tinggi 0.09 di `y = seatOffset + 0.04`, jadi permukaan atas cushion = `sp.seatOffset + 0.085`. Simpan `seatSurfaceY = y + sp.seatOffset + 0.085` di objek seat (ganti pemakaian `seatY` lama yang `y + seatOffset`). Jangan mengubah `SEAT_SPOTS` kecuali hasil kalibrasi menunjukkan tinggi butuh koreksi.
2. Hentikan penempatan asal-asalan: di `sitOn` (`mg-character-3d.mjs:384-400`) jangan set `pos.y = seatY` sambil mengandalkan `modelSlot.position.y = -0.34` (`:277-281`).
3. Ukur pose duduk dari data nyata:
   - Muat clip `sit` (semua 6 GLB karakter punya clip `sit`; `char-player.glb` node: `root, leg-left, leg-right, torso, arm-left, arm-right, head, body-mesh, head-mesh`).
   - Evaluation awal: sample clip `sit` pada mixer (atau frame awal yang representatif), hitung bounding box `modelSlot` pada pose itu untuk mendapat `hipDrop` relatif terhadap root serta posisi pinggul/z punggung. Simpan hasil kalibrasi sebagai tabel/konstanta di `mg-character-3d.mjs`, dengan komentar alasan singkat, bukan angka ajaib tanpa dasar.
   - Tempatkan avatar sehingga titik kontak duduk (pinggul) berada di `seatSurfaceY`, dengan offset ke belakang `sitBackOffset` agar punggung dekat sandaran dan kaki tidak menembus depan bangku. Untuk stool vs bench (`model === 'stall-stool.glb'` vs `'stall-bench.glb'`), kalau clip/lebar beda beri offset `sitBackOffset` per jenis kursi.
   - `pos` controller tetap di lantai/ground (bukan di tinggi kursi) atau di koordinat dunia yang jelas; root avatar yang diposisikan ke titik duduk. `standUp()` (`mg-character-3d.mjs:365+`) sudah menempatkan player di `standX/standZ` depan kursi; pastikan transisi duduk -> berdiri tidak melompat dan `pos` konsisten.
4. Hapus auto-stand instan: di `triggerInteraction` (`dashboard-minigame.mjs:1811-1826`) panggil `clearMovementInputs()` sebelum `controller.sitOn(item)`; di controller `sitOn` juga nolkan `moveInput` dan `keysDown` (lewat API yang tersedia). Dengan `event.repeat` diabaikan di `onKeyDown`, W yang ditahan sejak sebelum duduk tidak akan menambah W baru; W harus dilepas lalu ditekan lagi (non-repeat) untuk berdiri. `step` (`:472-479`) tetap auto-stand jika `moveLen > 0.15` dan `!locked`; `E`/`Enter` dan `Space` tetap bisa berdiri (`:435-440`, `:2916-2923`).
5. Aksesori saat duduk: hapus `accessories.slot.position.y = sitDrop` (`mg-character-3d.mjs:262`) setelah aksesori menempel ke anchor tubuh (M1.3); offset `sitDrop` untuk `hipLantern` dihitung relatif anchor torso/hip, bukan seluruh slot.
6. Validasi visual 2 kursi (minimal `seat-alun-1` bench dan `seat-ramen-2` stool) x 6 karakter: duduk, idle, berdiri via E, berdiri via W baru. Evidence screenshot dari depan dan samping; tidak boleh ada bokong melayang, kaki menembus bangku, atau karakter berdiri di atas cushion.

#### M1.3 Anchor aksesori tubuh

1. Akar masalah: `buildAvatarAccessories` (`mg-character-3d.mjs:35-123`) membuat mesh dengan koordinat absolut lalu `root.add(accessories.slot)` (`:156`). Saat model lain/pose berubah (gliding rotasi `modelSlot.rotation.x = 0.22`, duduk, lari), aksesori tidak ikut proporsi dan `gliderGrp.position.y = 0.45` (`:270-274`) mengangkatnya.
2. Buat anchor per model saat `applyModel` selesai:
   - Cari node lewat `getObjectByName`: `head`/`head-mesh` untuk topi (caping, sakura-hat), `torso`/`body-mesh` untuk punggung (glider, curator-cape) dan pinggul (gold-lantern).
   - Fallback jika node tidak ada (termasuk stylized explorer `buildStylizedExplorer`): hitung bounding box seluruh model, turunkan anchor proporsional (`headTop = maxY`, `upperBack = (minZ+offset, 0.72*height)`, `chest = 0.62*height`).
   - Simpan `anchors = { head, upperBack, hip }` dalam ruang lokal `modelSlot`; tiap grup aksesori diposisikan relatif anchor tersebut (mesh anak di-rebase ke origin anchor, bukan koordinat absolut 2.18/1.12).
   - Jika `torso`/`head` node ada, reparent grup aksesori ke node itu (atau ikat transform node tiap frame); kalau tidak, parent ke `modelSlot` dan ikuti rotasi/animasi yang sama. Pastikan `setAccessory` tetap toggle `.visible` per grup.
3. Glider: hapus `position.y = 0.45` saat `gliding`; skala saat terbang (`1.45/1.25`) dilakukan di sekitar anchor punggung, bukan menggeser posisi. `modelSlot.rotation.x = 0.22` saat terbang otomatis membawa glider karena menempel di torso/modelSlot.
4. Caping/topi: tempel ke anchor kepala sehingga duduk/terbang tidak mengubah posisi relatif terhadap kepala. Curator cape: tempel `upperBack`; clasp di garis leher/atas dada. Gold lantern: posisi mengikuti `hip`/torso, `raiseLantern` tetap memakai offset relatif terhadap anchor.
5. Hapus `sitDrop` dari slot aksesori; untuk lantern gunakan animasi offset relatif anchor.
6. Validasi 6 karakter x aksesori (caping, sakura-hat, kite-glider, curator-cape, gold-lantern) pada 4 pose: idle, walk, duduk, terbang (katapel + tahan Space). Screenshot sebelum/sesudah.

#### M1.4 Test M1

Unit (`landing/test/minigame.test.mjs`):
- Helper murni input: kode gerak ditolak saat bukan play state; `repeat` diabaikan; `clearMovementInputs` mengosongkan set.
- Helper murni kursi: `resolveSeatSurface(seat)` = `y + seatOffset + 0.085`; titik berdiri 1.45 di depan; semua 12 seat punya nilai valid.
- Helper anchor: `computeAccessoryAnchors(bounds)` mengembalikan anchor proporsional yang berubah saat bounds berubah; `computeGliderTransform({gliding:true})` tidak menambah offset Y.

E2E (masuk M6): tahan W lalu klik kanan (contextmenu) -> karakter tetap jalan; tahan W lalu buka/tutup setting -> tidak stuck dan tidak auto-jalan; duduk sambil menahan W -> tetap duduk; lepas lalu tekan W -> berdiri; aksesori tidak naik saat terbang.

Acceptance M1: tidak ada jalur yang menghapus WASD selain transisi state resmi; duduk terlihat benar di bench + stool; glider/cape menempel di punggung saat terbang; semua test M1 lulus.

---

### M2 - Musik 3 trek berbeda

Owner: @fixer. Write scope: `landing/minigames/mg-music.mjs`, `landing/media/minigame/music/**`, `landing/test/minigame.test.mjs`, dokumentasi lisensi di `DECISION_LOG.md`.
Prasyarat: D1 sudah dikunci ke Opsi A (3 file audio terpisah, pola Lantern Valley). 2 file baru butuh approval aset R-23 + catatan sumber/lisensi sebelum ditambahkan.

#### Implementasi (Opsi A - 3 file audio terpisah)

Referensi perilaku Lantern Valley (`https://lanternvalley.vercel.app/`, dicek 2026-12-27): daftar trek berisi file terpisah (`assets/audio/<file>.mp3`, di sana ada 6 file; judul diturunkan dari nama file), mode urutan `order`/`shuffle`/`repeat`. Di Sapa Asia targetnya 3 trek berbeda, bukan 6.

1. Manifest:
   ```js
   export const VILLAGE_MUSIC_TRACKS = [
     { id: 'firelit-tavern', title: 'Firelit Tavern', src: new URL('../media/minigame/music/firelit-tavern.mp3', import.meta.url).href, gain: 0.72 },
     { id: '<id-2>', title: '<judul-2>', src: new URL('../media/minigame/music/<file-2>.mp3', import.meta.url).href, gain: 0.66 },
     { id: '<id-3>', title: '<judul-3>', src: new URL('../media/minigame/music/<file-3>.mp3', import.meta.url).href, gain: 0.68 },
   ];
   ```
   Hapus `rate` hack (semua 1.0). Track 1 tetap `firelit-tavern.mp3` (1,48 MB). Pilih 2 trek baru yang jelas berbeda karakter (misal hangat/tenang dan dingin/terang), berlisensi boleh didistribusikan di repo. Referensi Lantern Valley mencantumkan musik "Fantasy Worlds" oleh `vadim_makes_sound` (Pixabay; file asli 4,4-7,0 MB di deploy mereka; lisensi tiap trek perlu dicek, umumnya Pixabay Content License). Jangan salin langsung dari deploy Lantern Valley; ambil dari sumber resmi berlisensi atau sumber CC0/CC-BY lain, atau minta izin eksplisit. Catat URL sumber + nama kreator + lisensi di `DECISION_LOG.md` dan komentar header.
2. Batas ukuran: total file musik <= 6 MB; masing-masing <= 2.5 MB; durasi loop 60-180 detik; cek file benar-benar berbeda (hash SHA-256 beda, durasi beda, atau ukuran/bitrate beda). Jika trek sumber > 2.5 MB, kompresi/trim dengan izin lisensi lalu verifikasi hasil decode di browser.
3. Engine (`createVillageMusicEngine`): pertahankan API publik yang dipakai `dashboard-minigame.mjs` (cek semua pemanggilan `music.` sebelum edit: unlock/play, next/prev, setOrder, setVolume, setEnabled, setNightMode, duck, getState). Ganti `ensureAudio` agar memakai `currentTrack().src`; saat ganti track: set `audio.src = track.src`, `audio.load()`, reset `currentTime`, fade in; tangani event `error` dengan pindah ke track berikutnya sekali + `console.warn` (bukan catch kosong) dan update state UI; `loop` hanya saat `orderMode === 'repeat'`; saat `orderMode !== 'repeat'`, `ended` memajukan track dan memuat `src` trek baru (bukan mengulang file pertama).
4. UI pause dialog (`dashboard-minigame.mjs:1188`) sudah memakai `mState.track.title`; pastikan judul/index ikut berubah saat next/prev dan sama dengan judul trek yang benar-benar diputar.
5. Dist: pastikan `scripts/build-static.mjs` menyalin file baru ke `dist/landing/media/minigame/music/` (verifikasi dengan cek file di dist setelah build).

#### Test M2

- Unit: `VILLAGE_MUSIC_TRACKS.length === 3`; id dan title unik; 3 `src` unik; file ada di disk; ukuran total <= 6 MB; hash ketiganya beda (baca file di test); URL resolve di preview; tidak ada `rate` hack.
- E2E: buka Pengaturan, next dua kali, label trek berubah; request audio 200 untuk 3 file; tidak ada console error; volume 0 mematikan suara; mode Repeat tidak loncat track; mode Order lanjut ke file berikutnya saat `ended`; reload tetap di track tersimpan.
- Review manusia wajib: dengarkan ketiga trek bergantian dan konfirmasi beda jelas (catat di evidence `manual-review.md`). Tes otomatis tidak membuktikan enak/tidak enak didengar.

Acceptance M2: 3 trek benar-benar berbeda; tidak ada 404; API lama tidak rusak; sumber + lisensi tercatat; test + review dengar lulus.

---

### M3 - Langit, cuaca, waktu, awan dua lapis

Owner: @three-d-developer (sky shader, presets, cloud layers) + @fixer (storage, UI suasana, wiring).
Write scope: `landing/minigames/mg-world-3d.mjs`, `landing/minigames/mg-perf-utils.mjs`, `landing/minigames/mg-storage.mjs`, `landing/dashboard-minigame.mjs` (hanya blok ambience/weather/time + music night mode), `landing/dashboard-minigame.css` (jika kontrol pindah lokasi), `landing/test/minigame.test.mjs`.
Prasyarat: D2 sudah dikunci (Lampion dihapus dari cuaca; lentera hanya saat Malam).

#### M3.1 Model data baru (pemisahan cuaca vs waktu)

| Dimensi | Field state | Nilai | Default baru |
|---|---|---|---|
| Awan | `weatherMode` | `'berawan'`, `'cerah'` | `'berawan'` |
| Waktu | `skyMood` | `'pagi'`, `'senja'`, `'malam'` | `'pagi'` |
| Salju | `snowEnabled` (baru) | `true`, `false`; partikel salju hanya tampil saat `weatherMode === 'berawan' && snowEnabled` | `true` (mempertahankan nuansa musim dingin pulau; bisa dimatikan user) |

Migrasi `normalizeMinigameState` (`mg-storage.mjs:166+`, validasi sekarang di `:212-213`):

| Nilai lama | Hasil normalisasi |
|---|---|
| `weatherMode: 'salju'` | `weatherMode: 'berawan'`, `snowEnabled: true` |
| `weatherMode: 'cerah'` | `weatherMode: 'cerah'`, `snowEnabled: false` (kecuali raw.snowEnabled boolean) |
| `weatherMode: 'lampion'` | `weatherMode: 'cerah'`, `skyMood: 'malam'`, `snowEnabled: false` |
| tidak dikenal / kosong | default baru (`berawan`, `pagi`, `snowEnabled: true`) |

`WEATHER_THEMES` (`mg-storage.mjs:29-33`) diganti menjadi hanya dua entri: `berawan` (label "Berawan", desc "Langit lembut dengan awan putih berlapis") dan `cerah` (label "Cerah", desc "Langit biru terbuka dengan matahari terlihat"). `lampion` dihapus dari katalog cuaca. Ini perubahan kontrak yang disengaja: test `minigame.test.mjs:163` yang mengunci `['salju','cerah','lampion']` wajib diubah dan dicatat di ringkasan perubahan sesuai `AGENTS.md` aturan 3.

Lentera langit: di `mg-world-3d.mjs:3135-3141` ganti kondisi spawn dari `currentWeather === 'lampion'` menjadi `currentSkyMood === 'malam'` (tetap maksimal 18, interval 2.8 dtk). `music.setNightMode(st.skyMood === 'malam')` di `dashboard-minigame.mjs:2361`, `:2373`; hapus cek lampion.

#### M3.2 Preset langit & shader matahari

1. Struktur preset: `resolveSkyTarget(weatherMode, skyMood)` mengembalikan satu objek target gabungan berisi field lama (zenith, mid, horizon, cloudDark, cloudLight, fog, sun, sunInt, hemiSky, hemiGnd, hemiInt, fillInt, water*, night, cloud, cloudEmissive) ditambah field baru: `cloudForeground`, `cloudForegroundEmissive`, `cloudBackground`, `cloudBackgroundEmissive`, `cloudFgOpacity`, `cloudBgOpacity`, `skyCloudOpacity` (untuk fbm dome), `sunDiscColor`, `sunDiscStrength`, `sunGlow`, `sunDir` (vektor arah), `starOpacity`. Preset disusun dari matriks `BERAWAN_SKY_PRESETS` dan `CERAH_SKY_PRESETS` masing-masing `pagi/senja/malam`. Ekspor fungsi murni ini (misal `export function resolveSkyTarget(...)`) supaya bisa ditest tanpa WebGL.
2. Arah warna (starting point, final di-review visual dengan screenshot):
   - **Berawan pagi** (target utama perbaikan "pagi terlalu gelap"): zenith `#8fb4cf`, mid `#c3d9e4`, horizon `#eef3ef`, cloudDark `#c9d7dd`, cloudLight `#ffffff`, fog `#e6efec`, hemiSky `#f2f7f4`, hemiGnd `#9bb3a6`, hemiInt sekitar 1.5 (sebelumnya 1.25 dengan warna gelap), fillInt 0.75, sun `#fff4de`, sunInt sekitar 2.0, night 0. Awan dome fbm opacity sedang (misal 0.55-0.65) supaya biru pucat tetap terlihat; jangan pakai zenith slate `0x26354a` lagi.
   - **Berawan senja**: pastel hangat (zenith `#6f6f92`, horizon `#f0b489`, awan ungu-peach terang, tidak tenggelam ke gelap).
   - **Berawan malam**: biru tua lembut (zenith `#0e1b30`, horizon `#243a52`), bulan/glow halus, bintang terlihat, tetap cukup terang untuk orientasi.
   - **Cerah pagi**: zenith `#3f8fd0`, mid `#8cc4e8`, horizon `#e6f4f7`, awan fg putih `#ffffff`, awan bg biru muda `#d9eaf2`, sun disc kuat, sunInt 2.2, night 0. Inspirasi: *Sky: Children of the Light* (langit cerah bercahaya, awan putih lembut, matahari/glow hangat di dekat cakrawala).
   - **Cerah senja**: emas-pink terang; **Cerah malam**: biru tua jernih + bintang, bulan.
   - Nilai hex di atas adalah titik awal; @designer mereview screenshot dan boleh menyesuaikan selama tetap memenuhi kontras dan tidak kembali ke slate gelap.
3. Shader `OVERCAST_SKY_FRAG` (`mg-world-3d.mjs:494-554`) & uniform (`:556-575`):
   - Tambah uniform `uSunDir` (vec3 ternormalisasi), `uSunColor` (vec3), `uSunDisc` (float ukuran/ketajaman), `uSunStrength`, `uSunGlow`, `uMoonMode` atau cukup pakai `uSunColor`/`uSunStrength` (malam: disk bulan lebih kecil/pucat).
   - Di `main`, setelah base sky: hitung `float sd = max(dot(d, normalize(uSunDir)), 0.0);` lalu disk `smoothstep(cos(uSunDisc), cos(uSunDisc * 0.72), sd)` (uSunDisc dalam radian; inner radius 0.72x memberi tepi lembut) dan halo `pow(sd, 8.0) * uSunGlow`; campurkan halo ke base sky dan disk matahari di atas awan (di berawan disk diredupkan oleh `uSunStrength` + sedikit veil awan, di cerah penuh). Pastikan matahari pagi cerah kelihatan jelas dari kamera third-person (elevasi cukup rendah, misal 18-28 derajat di atas horizon, tidak tertutup puncak awan dome).
   - `createSkyDomeAndStars` update menerima target baru dan me-lerp semua uniform; inisialisasi awal memakai target dari `resolveSkyTarget` (bukan angka default hardcode 0.92).
   - Arah `sunLight.position` (`mg-world-3d.mjs:2755`) diselaraskan dengan `sunDir` tiap target (misal `sunDir * 90 + player/focus` atau posisi tetap yang cocok); `sunLight.color/intensity`, `fillLight`, `hemiLight`, fog, background, water ikut di-lerp seperti sekarang (`:3102-3118`) plus field baru.
4. Awan dua lapis (`mg-world-3d.mjs:2120-2166` + `mg-perf-utils.mjs:112-194`):
   - Perluas `createInstancedClouds` dengan opsi `{ opacity, transparent, speedScale, colorKey? }` atau return handle `{ update, setOpacity, dispose, cloudMat }`. Pastikan dispose geometry + material saat teardown world.
   - `createCloudsAndSnow` membuat dua grup instanced terpisah:
     * **Foreground (dekat, putih)**: 24 seed dekat yang ada (`cloudSeeds` `:2121-2146`, y 28-37, radius 12.6-16), material putih bersih (`#ffffff`/`#f7fbfa`, emissive lembut), opacity target 1 saat `berawan`, diturunkan/hampir hilang (misal <= 0.08 atau `visible=false` saat selesai transisi) saat `cerah`. Kecepatan drift sedikit lebih cepat.
     * **Background (jauh)**: 22 seed ring r 235-267 y 46+ (`:2147-2151`) plus opsional bank menengah di horizon; material biru-hijau muda (`#cfe2e8`/`#a9c9d6`, emissive sesuai preset), opacity 0.9 saat berawan dan 0.35-0.5 saat cerah (tipis di horizon). Drift lebih lambat.
   - Render order: pastikan kedua material cloud transparan (`transparent: true`, `depthWrite: false` atau strategi sort yang diuji) tidak menimbulkan artifact terhadap laut/bangunan; kalau artifact, fallback: fade via scale group + opacity material. Jangan tambah draw call di luar 2 mesh instanced.
   - `update` (`:3088+`): ganti `cloudOpacityGoal = currentWeather === 'lampion' ? 0.82 : 0.96` dengan target per lapisan + target sky dome dari `resolveSkyTarget`; lerp material opacity/color/emissive untuk foreground/background; update kedua grup.
   - Salju: `snowUniform` (`:2775`) dan `setSnowAmount` diarahkan ke target `(weatherMode === 'berawan' && snowEnabled) ? graphics.snowAmount : 0`; beri method world `setSnowEnabled(bool)` atau `applyAtmosphere({ weatherMode, skyMood, snowEnabled })` dan pertahankan `setWeatherMode`/`setSkyMood` untuk kompatibilitas.
   - `setWeatherMode`/`setSkyMood` (`:3061-3070`) memanggil `resolveSkyTarget` baru; `lampion` tidak lagi valid.
   - Pastikan cloud opacity/visibility ikut berubah saat `cerah` tanpa mengorbankan framerate; cek `perfStats` di settings.
5. UI suasana (koordinasi dengan M4 untuk lokasi):
   - Kontrol: `Awan` segmented 2 opsi Berawan/Cerah; `Waktu` segmented 3 opsi Pagi/Senja/Malam; `Salju` toggle on/off yang dinonaktifkan dengan keterangan "Tersedia saat Berawan" ketika cuaca Cerah.
   - Handler: update store (`weatherMode`, `skyMood`, `snowEnabled`), `persistStore`, panggil world setter, `music.setNightMode(skyMood === 'malam')`, render ulang; hapus label/opsi lampion. Toast singkat dan jujur saat berubah.
   - `weatherLbl`/`skyLbl` (`dashboard-minigame.mjs:685-686`) diperbarui; jika tombol ringkas suasana dipertahankan, label ringkas misal "Berawan, Pagi".
6. Test M3:
   - Unit: `resolveSkyTarget('berawan','pagi')` luminance zenith/horizon lebih terang dari preset lama (assert numerik ambang, misal relatif luminance > 0.4); `cerah pagi` punya `sunDiscStrength > 0`; `resolveSkyTarget('cerah','pagi').cloudFgOpacity < resolveSkyTarget('berawan','pagi').cloudFgOpacity`; warna foreground dekat lebih terang dari background; `lampion` tidak diterima sebagai weather valid; spawn lentera terkait malam (cek helper kondisi).
   - Storage: migrasi 3 nilai lama + field lain tidak hilang; `snowEnabled` boolean tersimpan; default state baru; round-trip persist.
   - E2E: 6 kombinasi cuaca x waktu screenshot; tidak ada console error WebGL; toggle Salju di berawan menampilkan/menghilangkan partikel; Salju disabled di cerah; pindah ke Malam menyalakan lentera langit & night mode musik.
   - Bukti visual: screenshot `berawan-pagi`, `cerah-pagi` (matahari terlihat), `berawan-senja`, `cerah-senja`, `berawan-malam`, `cerah-malam` di 1440 dan 375.

Acceptance M3: tidak ada lagi opsi Lampion di cuaca; Berawan/Cerah dan Pagi/Senja/Malam independen; berawan pagi terang; matahari tampak di cerah pagi; dua lapis awan terlihat berbeda (putih dekat vs biru lembut jauh) dan merespons toggle; storage lama aman; test lulus.

---

### M4 - HUD baru, panel objektif, minimap, pointer lock, konfirmasi keluar

Owner: @designer (blueprint layout/token/microcopy) + @fixer (wiring). Cukup bagian M4 ini + review screenshot; tidak wajib menulis ulang `DESIGN.md`. Write scope implementasi: `landing/dashboard-minigame.mjs`, `landing/dashboard-minigame.css`, `landing/minigames/mg-minimap.mjs`, `landing/test/minigame.test.mjs`.
Prasyarat: D3, D4 sudah dikunci (koordinasi lokasi kontrol suasana dengan M3).

#### M4.1 Tata letak HUD baru

- **Kiri atas** `.mg-hud-left`: hanya 3 tombol bulat transparan (44x44 px, 48 px di layar sentuh), ikon SVG saja:
  1. Kembali (`[data-mg-exit]`, ikon back): membuka modal konfirmasi keluar, tidak langsung `onExit()`.
  2. Pengaturan (`[data-mg-open-pause]`, ikon gear) dengan caption kecil `<kbd>Esc</kbd>` di bawah ikon (di layar sentuh caption disembunyikan via `@media (hover: none)`).
  3. Karakter (`[data-mg-open-chars]`, ikon user): buka karakter showcase/aksesori (pakai handler yang sama dengan `data-mg-open-chars` / `data-mg-open-pause` yang sudah ada; cek selector aktual modal karakter di `renderModalLayer` / handler klik).
  - Tampilan: latar transparan/semi-opak forest tipis dengan border 1px krem transparan + outline gelap lembut agar ikon terbaca di atas langit terang maupun malam; hover/focus ring amber; aria-label jelas; tanpa teks label di dalam tombol.
- **Kiri atas bawah tombol** panel objektif kolaps (M4.2). `.mg-zone-card` dan `.mg-quest-tracker` lama (Image 8) dihapus dari HUD; kartu zona tidak lagi memenuhi kiri atas. Statistik lentera/artefak/XP dan live badges yang dulu di `.mg-zone-card` dipindah ke header modal `Tugas` (jangan hilang); nama zona tetap boleh tampil kecil di panel objektif atau modal Tugas.
- **Kanan atas dock** `.mg-hud-dock`: hapus tombol Peta (`:761-765`), Karakter (`:756-759`), dan Settings (`:767-769`) karena sudah ada di kiri atas / shortcut M / Esc. Sesuai D4, tersisa tombol `Suasana` (Cuaca/Waktu; popover) dan `Tugas` (dengan badge siap klaim, tetap shortcut T). Hapus handler/selector mati yang tersisa.
- **Bawah**: hapus `.mg-controls-hint` (`:785-791`, Image 6). Hapus `.mg-radar-pill` (`:778-781`, Image 7 kiri bawah) beserta CSS-nya; jarak/arah tujuan tampil sebagai baris di panel objektif. Pertahankan prompt interaksi `[data-mg-prompt-slot]` (E) karena fungsional dan `.mg-toast-slot`. Setelah radar pill hilang, `.mg-hud-bottom` hanya memuat prompt di tengah (rapikan CSS agar tidak menyisakan ruang kosong aneh di kiri/kanan).
- **Touch/mobile**: kontrol sentuh (joystick, tombol lompat) tetap; target 44px; layout 375px tanpa overflow. Caption `Esc`/`Tab` keyboard disembunyikan di touch, tetapi tombol dan panel tetap bisa di-tap.
- **Loading/photo mode**: HUD utama tersembunyi seperti perilaku sekarang; jangan menampilkan 3 tombol baru di atas loading screen (kecuali tombol back loading yang ikut gaya baru M5).

#### M4.2 Panel objektif kolaps (Tab)

- Data: `getActiveQuest(store)` (`mg-quests.mjs:205-210`) dan state quest (`computeQuestStates` `:197`, `MAIN_QUESTS` `:3+`). Tampilkan: kicker bab (misal "Bab 1"), judul quest, satu baris objective (`quest.objective`), lokasi (`quest.where`) atau progres bila ada, dan hint jarak/arah singkat (boleh pakai hasil `computeRadarLabel` yang sudah ada). Tombol sekunder "Buka Tugas (T)" membuka modal tugas (`openModal({type:'tasks', tab:'quests'})`).
- State UI: `objectiveOpen` (default `true` saat pertama masuk play; tidak wajib persist). Render markup hanya di HUD normal (bukan photo mode). Bila semua quest selesai: state empty yang jujur ("Semua bab selesai. Buka Tugas untuk rangkuman.") + tombol Tugas; jangan mengarang objective.
- Bentuk:
  - Expanded: kartu di bawah 3 tombol kiri atas (top sekitar 68-72 px, left 16 px), lebar maksimal 320 px (di 375px: `calc(100vw - 32px)`), latar forest solid/semi-opak `#172e27` dengan border krem tipis, judul krem, objective terang, aksen amber untuk progres/kicker. Ada tombol collapse di header (ikon chevron, aria-label "Tutup panel objektif").
  - Collapsed: tab kecil menempel di tepi kiri (lebar ~36-44 px, tinggi ~56-64 px, tetap di bawah 3 tombol) berisi ikon clipboard/objective + hint shader halus (border/kilau gradient hijau-amber CSS murni, tanpa backdrop-filter, berhenti saat reduced-motion). Ini elemen `<button>` nyata dengan `aria-expanded="false"`, `aria-controls="mg-objective-body"`, `aria-label="Buka panel objektif (Tab)"`, tetap bisa diklik/tap.
- Toggle:
  - `Tab` di play state: `preventDefault()`, toggle `objectiveOpen`, render/patch DOM (jangan render ulang seluruh HUD sampai kehilangan fokus; minimal update atribut + class; kalau render ulang, kembalikan fokus ke panel/tab bila tadi difokuskan).
  - Saat `!isPlayState()` (modal/menu/pause/photo): Tab berperilaku normal untuk navigasi fokus keyboard (jangan `preventDefault`).
  - Klik/tap tombol toggle selalu bekerja.
- Aksesibilitas & motion: transisi buka/tutup memakai opacity/transform eksplisit 160-180 ms; `prefers-reduced-motion` tanpa animasi; jangan pakai `transition: all`.

#### M4.3 Minimap: "Kamu" vs "Tujuan", badge M, perilaku klik

- Akar masalah: klik minimap memasang `customPin` (`mg-minimap.mjs:36-51`) yang digambar mirip penanda pemain; user mengira itu dirinya.
- Redesign (`mg-minimap.mjs` + markup `dashboard-minigame.mjs:389-392` + CSS `:1594-1631`):
  - Canvas lebih tajam: ukuran CSS ~168 px (mobile ~132-144 px), backing store `size * min(devicePixelRatio, 2)`; gambar ulang memakai skala yang sesuai (perhatikan `toPx/toWorld` memakai ukuran canvas aktual, bukan angka 136 tetap). Tetap kotak kartografi hijau-biru dengan border krem/forest, radius 14, bukan glass blur.
  - Mark pemain: chevron putih/krem dengan outline forest gelap dan halo lembut di posisi `playerPos` + arah `facingYaw`; selalu digambar paling atas. Mark tujuan: pin amber (`#ffb84d`/`#ebad57`) bentuk diamond/ring dengan titik tengah + garis tiang kecil, beda bentuk dari chevron; quest aktif warna mint (`#6be8b8`) dibedakan bentuk, courier prioritas tetap.
  - Legenda kecil di bawah/samping canvas: `▲ Kamu` dan `◆ Tujuan` (ikon SVG/CSS, teks 11-12px kontras AA di atas latar kartu gelap) + badge `<kbd>M</kbd>` di pojok kanan atas canvas dengan `title/aria-label` "Buka peta lengkap dan pasang tujuan (M)". Caption lama "Klik peta untuk Pin" diganti.
  - Perilaku klik:
    * Desktop play dengan pointer lock aktif: kursor tersembunyi, minimap display-only (`pointer-events: none` atau handler mengabaikan saat locked). Pasang tujuan lewat peta lengkap (M).
    * Fallback tanpa pointer lock / kursor terlihat: klik minimap tetap toggle `customPin` (klik dalam radius 28 dari pin lama menghapus); toast menjelaskan "Tujuan dipasang di (x, z)" / "Tujuan dihapus".
    * Touch: tap minimap membuka peta lengkap 2D (tempat user bisa pan/zoom dan tap untuk pasang tujuan); jangan ada pin tak sengaja dari tap. Ini affordance tetap karena tombol Peta dihapus dari dock (D4).
    * Peta lengkap M (`:2894-2906`, `:1262-1334`) tetap satu-satunya sumber pin desktop; pastikan teks toast pin tidak menyebut "kamu" dan marker pemain di peta lengkap juga bergaya sama ("Kamu").
  - Radar label (`computeRadarLabel` `:494-505`): ganti `"Pin Peta: Xm arah ..."` menjadi `"Tujuan: Xm arah ..."`.
  - Perbaiki hash cache (`mg-minimap.mjs:58-66`): hash harus memasukkan keadaan pin (`customPin` vs quest vs courier) serta ukuran/DPR canvas; jangan hanya jumlah lintas; `force` tetap dipakai saat pin berubah.
- Test: unit helper murni untuk toggle pin (`isPinRemoval`, clamping `toWorld`), struktur marker (player != pin), hash berubah saat pin berubah; E2E klik peta lengkap memasang pin dan menampilkan marker tujuan + radar "Tujuan"; pemain tetap di posisi; touch tap minimap membuka peta.

#### M4.4 Pointer lock: mouse langsung menggerakkan kamera

- Desain state:
  - `isUiOpen()` = `activeModal || menuOpen || pauseOpen || photoMode || characterShowcase || exitConfirmOpen`.
  - Mode main (`play`): pointer terkunci ke canvas (`document.pointerLockElement === canvas`), kursor tersembunyi (`canvas/stage cursor: none`), `mousemove` menggerakkan kamera via `movementX/movementY` (sensitivitas sama dengan orbit drag lama; clamp pitch yang sama; abaikan lonjakan `|movementX| > 180` tepat setelah lock).
  - Mode UI: pointer dilepas (`document.exitPointerLock()`), kursor terlihat, `controller.setLocked(true)`, input gerak dibersihkan; tombol/modal bisa diklik normal.
  - Mode foto: kursor terlihat, orbit drag kiri/kanan yang ada tetap dipakai (sesuai perilaku foto sekarang); pointer lock dilepas.
- Implementasi:
  1. Helper `requestLock()`: panggil `canvas.requestPointerLock?.()` dalam handler gesture user (klik canvas, klik tombol Tutup Pengaturan, setelah memilih item karakter/quest, setelah konfirmasi "Tetap di Pulau"). Bungkus `try/catch`/Promise rejection untuk `pointerlockerror` (bukan catch kosong: tampilkan hint sekali "Klik dunia untuk mengunci kamera").
  2. `releaseLock()`: jika `document.pointerLockElement` ada, panggil `document.exitPointerLock()`; selalu dipanggil di `openModal`, buka M, buka pause/settings, buka karakter, buka confirm exit, masuk photo mode, dan saat `beforeunload`/destroy.
  3. Listener `pointerlockchange`: jika terkunci -> set state locked, kosongkan input, blur elemen fokus, render HUD (sembunyikan hint klik); jika lepas padahal `!isUiOpen()` dan permainan aktif -> buka Pengaturan (`pauseOpen = true`, `pauseView = 'main'`, `controller.setLocked(true)`, bersihkan input, render) karena Esc browser keluar dari lock; catat waktu `lockLostAt = performance.now()` untuk mencegah keydown Esc yang sama langsung menutup Pengaturan lagi (`if (now - lockLostAt < 250) return` atau setara).
  4. Listener `mousemove`: hanya proses saat `document.pointerLockElement === canvas && isPlayState()` (pakai `movementX/Y`, update `camState.yaw/pitch` dengan batas yang sama seperti drag orbit). Hapus ketergantungan `e.buttons` untuk mode utama; drag kanan hanya fallback bila `!pointerLockSupported` (atau foto mode).
  5. `Escape`: saat terkunci, biarkan browser melepas lock lalu `pointerlockchange` membuka Pengaturan. Saat Pengaturan/UI terbuka dan tidak terkunci, Esc menutup UI seperti sekarang. Setelah menutup via Esc keyboard, browser mungkin menolak relock tanpa gesture: tampilkan hint kecil `Klik dunia untuk lanjut` (bukan modal; hilang setelah klik canvas dan lock berhasil). Jangan mengandalkan auto-relock dari keydown Esc.
  6. Fokus & input: saat masuk play/lock, `document.activeElement?.blur?.()`; semua tombol UI tetap bisa diklik saat kursor bebas. Matikan `contextmenu` custom yang menghapus tombol (sudah di M1).
  7. Lifecycle: listener `mousemove`, `pointerlockchange`, `pointerlockerror` dipasang sekali di `render()` dan dilepas di `destroy3D`/unmount (sekarang listener window dipasang di `:3415-3429`; pastikan tidak dobel saat mount ulang). Cek `pointerLockElement` di awal mount.
  8. Touch: tidak memakai pointer lock; joystick + drag look yang ada tetap; jangan menampilkan hint klik kursor di perangkat touch.
- Copy panduan kontrol (`renderPauseDialog` view controls `:1143-1162`): ganti baris `Klik Kanan` menjadi `Mouse` ("Gerakkan mouse untuk memutar kamera; kursor terkunci saat bermain") dan `Klik` ("Kunci kursor setelah menutup menu"), tambah `Tab` ("Buka/tutup panel objektif"), perbarui `M` ("Peta 2D lengkap dan pasang tujuan"), `Esc` ("Buka/tutup Pengaturan; kursor muncul"). Pastikan tidak ada teks lama "Klik Kanan" tersisa di kode.

#### M4.5 Modal konfirmasi "Yakin kembali?"

- `[data-mg-exit]` (`:1948-1951`) membuka `activeModal = { type: 'confirm-exit' }` (bukan `onExit?.()`); berlaku juga untuk tombol back di loading screen.
- Isi: judul "Yakin kembali?", body "Progres tersimpan otomatis di perangkat ini. Kamu akan keluar dari Pulau Festival 3D.", tombol utama aman "Tetap di Pulau" (fokus awal) dan tombol sekunder "Kembali ke Dashboard". Esc/klik backdrop/tombol tutup = batal; hanya tombol konfirmasi memanggil `onExit?.()`.
- Saat dibuka: release pointer lock, clear input, `controller.setLocked(true)`. Saat batal: tutup modal, kembali ke play/relock via gesture tombol. Focus trap + restore focus ke tombol pemicu. Gaya modal mengikuti kartu forest/cream yang ada, ikon inline SVG, tanpa emoji.

#### M4.6 Test M4

- Unit: helper toggle panel/objektif (jika diekstrak), helper pin/minimap, `getActiveQuest` empty state tidak error.
- E2E: lihat M6 matrix; minimal: 3 tombol kiri atas ada dan `aria-label` benar; `.mg-zone-card`, `.mg-quest-tracker` lama, `.mg-radar-pill`, `.mg-controls-hint` tidak ada di DOM HUD; tombol Peta tidak ada di dock; Esc caption ada; Tab buka/tutup panel; panel collapsed punya tombol edge; back memunculkan modal, batal tetap di game, konfirmasi keluar; pointer lock masuk/keluar; minimap badge M, legenda Kamu/Tujuan, klik peta lengkap set pin; tidak ada overflow 375.

Acceptance M4: semua poin user 6-8 dan 11-13 terpenuhi sesuai D3/D4; radar pill kiri bawah dan objective lama sudah diganti panel objektif kolaps; keyboard-only dan touch tetap bisa mengakses semua fungsi (termasuk peta di touch); tidak ada tombol mati.

---

### M5 - Loading ikonik + transisi Grafis Apply

Owner: @designer (arah visual & markup/CSS) + @fixer (wiring animasi/state). Write scope: `landing/dashboard-minigame.mjs`, `landing/dashboard-minigame.css`.
Prasyarat: M4 (token/tombol/ikon) selesai atau berjalan paralel dengan scope CSS terpisah.

#### M5.1 Bahasa visual bersama

Ambil bahasa visual pembuka situs (`landing/world.html:15-56`, `landing/landing-interactive.mjs:96-245`, `landing/world.css:110-267`) tanpa menyalin kode: palet awan putih-hijau `#ffffff`, `#f5f9f6`, `#eaf4ef`, `#cfe2d9`, `#bcd4ca`; langit/backdrop radial putih ke hijau mint; tinta forest `#122922`; aksen amber `#ebad57`; wordmark "Sapa Asia" (tipografi display yang sudah dipakai situs/dashboard) + sub "Pulau Festival Asia" + tagline "Asia di atas awan". Gaya kartografi botani ringan (arc kontur halus/garis peta tipis) boleh dipakai sebagai detail latar, bukan ornamen berlebih. Tanpa gradient ungu-biru, tanpa backdrop-filter, tanpa glow berlebihan. Semua animasi GPU-friendly (transform/opacity) dan punya jalur reduced-motion.

#### M5.2 Loading entry (`[data-mg-loading]`)

1. Ganti markup `dashboard-minigame.mjs:360-378` menjadi overlay penuh stage:
   - Latar radial hijau-putih + lapisan awan SVG/CSS (belakang lebih redup, depan lebih putih) yang menempel di tepi bawah/tengah; drift sangat halus (opsional, matikan saat reduced-motion).
   - Wordmark "Sapa Asia" + subjudul + tagline; klaster progress: teks tahap (`data-mg-load-stage`), bar (`data-mg-load-fill`), hitungan aset (`data-mg-load-count`), persen (`data-mg-load-pct`). Pertahankan semua atribut `data-mg-load-*` agar `updateLoadingUi` (`:430+`) tetap bekerja; perbarui copy tahap agar tidak menyebut istilah teknis berlebihan.
   - Tombol back loading memakai tombol round konsisten (masuk alur konfirmasi keluar M4.5) atau ditempatkan rapi di kiri atas; jangan menumpuk dua tombol back.
   - `role="status" aria-live="polite"` tetap; progress bar punya `role="progressbar"`? (minimal aria-valuenow/valuemin/valuemax bila mudah) dan teks persen terbaca.
2. Transisi selesai muat: saat loading 100% dan dunia siap, overlay awan membuka/memudar (class `is-done`, durasi ~450-550 ms, `prefers-reduced-motion`: langsung hilang) lalu `hidden = true`; input baru aktif setelah overlay selesai (jangan biarkan klik tembus ke kanvas selama overlay terlihat). Pastikan tidak ada frame kosong/hitam di antara loading dan dunia (background stage warna langit/forest).
3. State:
   - Error/fallback WebGL (`[data-mg-fallback]`) dan context lost (`[data-mg-ctx-lost]`) memakai gaya visual yang sama (latar awan hijau-putih, ikon inline SVG, judul, penjelasan jujur, tombol retry/pulihkan). Tidak ada kartu generik lama.
   - Partial: jika sebagian aset gagal saat preload, tetap lanjut dengan pesan ringan yang jujur (toast/banner non-blocking) + opsi coba lagi; jangan stuck di 99%.
4. Hapus/garam CSS loading lama `dashboard-minigame.css:53-159` yang tidak terpakai; jangan biarkan aturan mati menumpuk. Cek media query 375px (bar dan wordmark tidak overflow, teks tidak terpotong saat zoom 200%).

#### M5.3 Transisi Grafis Apply (`[data-mg-cloud-curtain]`)

1. Markup baru `dashboard-minigame.mjs:402-425`: dua bank awan kiri dan kanan (SVG/CSS puffs hijau-putih, bukan gradient biru-abu lama `#8aa4be/#bfd3e6/#e3eef8`) + pusat loader berisi wordmark/spinner halus, judul (`data-mg-cloud-title`), sub (`data-mg-cloud-sub`), bar (`data-mg-cloud-fill`).
2. Animasi: keadaan awal bank awan di luar layar kiri (`translate3d(-100%,0,0)`) dan kanan (`translate3d(100%,0,0)`); class `is-closed` memasukkan keduanya dari kiri+kanan menutup layar (~460 ms `cubic-bezier(0.42,0,0.2,1)`); `is-loading` menampilkan loader (opacity/scale) selama proses apply; `is-opening` membuka awan ke luar layar (~520 ms) setelah selesai; lalu `hidden = true`. Gunakan properti eksplisit (`transform`, `opacity`), bukan `transition: all`.
3. Logika `applyGraphicsWithCloudTransition` (`:862+`):
   - Pertahankan urutan: tutup awan -> update teks/langkah progres -> terapkan graphics settings (resize renderer, shadow, density, snow) -> buka awan. Cek fungsi apply aktual yang dipanggil di dalamnya; pastikan error ditangkap dan ditampilkan (toast/error state + settings lama dipertahankan atau di-rollback), bukan catch kosong; `finally` selalu menutup curtain dan reset `applyingGraphics`.
   - Selama transisi: release pointer lock, clear input, blokir tombol Apply (disabled + aria-busy), jangan biarkan tombol modal lain memicu aksi ganda.
   - Reduced motion: `wait` memakai 40 ms seperti sekarang (`:869`), CSS mematikan slide awan (cukup fade 120 ms) dan spinner statis.
4. Mobile 375: loader `width: min(360px, calc(100vw - 32px))`; bank awan memenuhi layar tanpa overflow horizontal; tombol tutup/apply tetap bisa dijangkau setelah curtain hilang.
5. Test: E2E klik Apply -> curtain terlihat (kelas `is-closed`/`is-loading`), screenshot tengah transisi, selesai -> `hidden`, renderer berubah (cek setting tersimpan dan canvas tidak blank); reduced-motion -> tanpa slide; tidak ada console error; 375/1440 aman.

Acceptance M5: loading entry terlihat seperti bagian dari brand Sapa Asia (awan hijau-putih, wordmark, tagline) dan benar-benar selesai/hilang; transisi Grafis Apply memakai awan kiri+kanan + loading, selesai bersih, error tertangani, reduced-motion aman.

---

### M6 - Verifikasi, QA browser, build, evidence, Delivery Gate

Owner: @qa-verifier (eksekusi & evidence) + @fixer (perbaikan temuan) + @doc-writer (update memori). Prasyarat: M1-M5 selesai.

#### M6.1 Perintah wajib (PowerShell 5.1)

```powershell
# Sintaks modul yang disentuh
node --check landing\dashboard-minigame.mjs
node --check landing\minigames\mg-music.mjs
node --check landing\minigames\mg-world-3d.mjs
node --check landing\minigames\mg-character-3d.mjs
node --check landing\minigames\mg-storage.mjs
node --check landing\minigames\mg-minimap.mjs
node --check landing\minigames\mg-perf-utils.mjs
node --check landing\test\minigame.test.mjs

# Test suite (path folder gagal, wajib daftar file)
$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName
node --test $files
# test suite menulis ulang assets/reports/profile-parity.json generatedAt; kembalikan setelah tes:
git checkout -- assets/reports/profile-parity.json

# Build statis + gerbang rilis (exit 0 = lolos)
node scripts\build-static.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify.ps1
```

Catatan:
- Jika ada modul `.mjs` baru (diusahakan tidak ada), daftarkan di route `landing/preview.mjs`, `landingFiles` di `scripts/build-static.mjs`, dan test route `minigame.test.mjs`; restart preview server.
- `scripts/verify.ps1` wajib tetap ber-BOM; jangan edit tanpa menjaga encoding.
- Server QA jalankan di port sendiri (misal `$env:PORT='4431'; node landing\preview.mjs`), jangan matikan server user di port 3000; matikan via `Get-NetTCPConnection -LocalPort 4431` -> `Stop-Process`.

#### M6.2 Unit test baru di `landing/test/minigame.test.mjs`

| Area | Yang diuji |
|---|---|
| Storage M3 | `WEATHER_THEMES` hanya `['berawan','cerah']` (test lama `:163` diubah sengaja); migrasi `salju`/`cerah`/`lampion`; `snowEnabled` default & round-trip; data lain tidak hilang; default state baru |
| Sky M3 | `resolveSkyTarget` semua 6 kombinasi menghasilkan field lengkap; luminance berawan pagi di atas ambang; `cerah pagi` sun disc > 0; opacity awan foreground cerah < berawan; warna foreground lebih terang dari background; tidak ada nilai lampion |
| Musik M2 | 3 track id/title unik; 3 src unik; file ada; ukuran total <= 6 MB; hash beda; tidak ada `rate` hack |
| Kursi M1 | 12 seat valid; `resolveSeatSurface` = y + seatOffset + 0.085; titik berdiri; `resolveGliderTransform` tanpa offset Y |
| Aksesori M1 | `computeAccessoryAnchors(bounds)` proporsional & berubah dengan bounds; mode fallback tanpa node |
| Minimap M4 | toggle pin (pasang/hapus dalam radius), clamp `toWorld`, marker player != pin, hash berubah saat pin/ukuran berubah |
| Input M1 (jika helper diekspor) | kode gerak hanya diterima di play state; repeat diabaikan; clear mengosongkan semua |

Aturan: jangan mengubah test agar hijau tanpa alasan kontrak; perubahan test kontrak (weather keys, dll) dicatat di ringkasan perubahan + `DECISION_LOG.md` bila relevan. Jangan menambah test framework baru; pakai `node:test` + `node:assert/strict` yang sudah ada.

#### M6.3 QA browser (Playwright) - matriks skenario

Script QA baru di `landing/qa/minigame-overhaul.mjs` (pola login demo + chromium args swiftshader mengikuti `landing/qa/dashboard-browser.mjs:83-100` dan `docs/QA-VERIFICATION.md`). Output JSON + screenshot di `landing/evidence/minigame-overhaul-<tanggal>/`.

Viewport: 375x812, 768x1024, 1024x768, 1440x900. Setiap viewport wajib: 0 console error, 0 pageerror, 0 failed request, `document.documentElement.scrollWidth <= innerWidth`, tidak ada elemen HUD saling menimpa (cek bounding box 3 tombol, panel objektif, minimap, prompt).

| Skenario | Langkah kunci | Bukti yang direkam |
|---|---|---|
| Loading | Buka minigame, tangkap loading sebelum selesai (throttle/route delay bila perlu), tunggu dunia siap; uji fallback dengan WebGL dimatikan/stub | Screenshot loading + fallback + ctx-lost (stub), log tanpa error |
| HUD | Cek 3 tombol bulat kiri atas, aria-label, caption Esc, dock hanya Suasana + Tugas, tidak ada tombol Peta/Karakter/Settings di dock, tidak ada `.mg-controls-hint`, tidak ada `.mg-radar-pill`, tidak ada `.mg-zone-card`/`.mg-quest-tracker` lama | Screenshot 4 viewport + cek DOM/atribut |
| Konfirmasi keluar | Klik Kembali -> modal "Yakin kembali?"; klik "Tetap di Pulau" tetap di game; klik lagi -> "Kembali ke Dashboard" -> kembali ke dashboard | Screenshot modal + status URL |
| Panel objektif | Tab buka/tutup di play; tombol edge saat collapsed; klik edge; link Buka Tugas; cek Tab normal saat modal terbuka | Screenshot expanded/collapsed 4 viewport |
| Cuaca x waktu | 6 kombinasi via kontrol suasana (Berawan/Cerah x Pagi/Senja/Malam); cek Salju disabled saat Cerah; cek tidak ada Lampion; pilih Malam -> lentera langit muncul | 6 screenshot 1440 + 2 screenshot 375; cek warna langit terang |
| Pointer lock | Klik kanvas -> `document.pointerLockElement === canvas`; mousemove gerakkan kamera; Esc -> kursor muncul + Pengaturan terbuka (tidak dobel toggle); tutup -> hint klik -> klik kanvas lock lagi; buka M/Karakter/Tugas/Konfirmasi -> lock lepas | Status `pointerLockElement`, screenshot cursor visible (UI) vs hidden (play), log |
| WASD | Tahan W jalan; klik kanan saat W ditahan (contextmenu) -> tetap jalan; tahan W lalu buka/tutup Pengaturan -> tidak stuck; fokus slider lalu tutup -> W jalan; blur/visibility | Screenshot posisi sebelum/sesudah + nilai posisi controller (bila terekspos lewat UI/debug yang sah) atau perbedaan frame |
| Duduk | Datangi minimal 2 kursi (bench + stool) lewat jalan cepat/peta; E duduk sambil tahan W -> tetap duduk; lepas lalu W baru -> berdiri; E duduk/berdiri; cek 2 karakter | Screenshot duduk depan + samping, cek tidak melayang |
| Aksesori | Equip caping, kite-glider, curator-cape; idle, jalan, duduk, terbang katapel + tahan Space | Screenshot tiap kondisi, bandingkan posisi terhadap tubuh |
| Musik | Ganti trek next/prev 3x; cek label; mode order/shuffle/repeat; volume 0; cek request audio 3 file 200; catat review dengar manusia | Screenshot panel musik + network log + catatan manual |
| Minimap | Cek legenda Kamu/Tujuan + badge M; klik peta lengkap pasang pin -> marker tujuan muncul, radar "Tujuan"; klik dekat pin -> hapus; desktop locked: klik minimap tidak mengubah apa pun; touch emulation: tap minimap buka peta | Screenshot minimap + peta lengkap |
| Transisi Grafis | Buka Grafis, ganti preset, klik Apply; tangkap tengah transisi (awan kiri+kanan + loader), tunggu selesai; cek setting tersimpan; ulangi dengan reduced-motion | Screenshot tengah + akhir; cek `prefers-reduced-motion` via emulateMedia |
| Kontrol copy | Buka Panduan Kontrol; pastikan tidak ada "Klik Kanan", ada mouse/Tab/M/Esc baru | Screenshot panel kontrol |
| Keyboard & a11y | Navigasi Tab semua kontrol HUD/modal, focus ring terlihat, Esc menutup modal, zoom 200% tidak klip | Screenshot fokus + catatan |

Catatan jujur soal pointer lock: dukungan `requestPointerLock` di Chromium headless bisa berbeda dari browser nyata. Script QA mencatat jika headless menolak lock; jalur itu diverifikasi tambahan di Chromium headed (flag `--headed`/`headless:false`) dan hasilnya dicatat di evidence. Jangan mengklaim PASS dari test yang di-skip tanpa catatan.

#### M6.4 Struktur evidence & laporan

- Folder: `landing/evidence/minigame-overhaul-<YYYY-MM-DD>/`
  - `baseline/` (M0)
  - `screens/` (semua screenshot dengan nama `<skenario>-<viewport>.png`)
  - `verify-report.json` (viewport, console errors, failed requests, overflow, status tiap skenario)
  - `manual-review.md` (review dengar musik, review visual langit/duduk/aksesori, catatan pointer lock headed)
  - `commands.md` atau log output perintah M6.1 beserta exit status
- Laporan subagent mengikuti format 6 baris `AGENTS.md` §6 (`Ringkasan/Klaim/Bukti/Yang tidak diketahui/Risiko`).
- Update `TODO.md` papan kerja + `KNOWN-ISSUES.md`/`DECISION_LOG.md`/`ENGINEERING-LESSONS.md` bila ada temuan; update `docs/README.md` jika dokumen ini ditautkan.

#### M6.5 Acceptance akhir per poin user

| Poin | Bukti lulus |
|---|---|
| 1 Musik 3 trek beda | Hash/komposisi beda (unit) + network 3 sumber + catatan review dengar |
| 2 Duduk | Screenshot duduk benar di bench + stool untuk 2+ karakter; tahan W tidak auto-stand |
| 3 WASD | E2E contextmenu saat W ditahan tetap jalan; transisi modal/pause/fokus tidak menghilangkan W |
| 4 Cuaca/langit/awan | Berawan/Cerah x Pagi/Senja/Malam; pagi berawan terang; matahari terlihat di cerah pagi; awan putih dekat vs jauh; Lampion bukan cuaca |
| 5 Aksesori | Screenshot caping/glider/cape menempel saat idle, duduk, terbang |
| 6 HUD kiri atas | 3 tombol bulat ikon-only, caption Esc, Kembali -> modal "Yakin kembali?" |
| 7 Hapus tombol Peta | Dock tanpa Peta; M buka peta lengkap; touch tetap bisa buka peta |
| 8 Minimap | Legenda Kamu vs Tujuan, badge M, klik peta lengkap pasang/hapus tujuan, radar "Tujuan" |
| 9 Transisi Grafis Apply | Screenshot awan kiri+kanan hijau-putih + loading, selesai bersih |
| 10 Loading entry | Screenshot loading ikonik tema Sapa Asia + 4 state |
| 11 Pointer lock | Mouse gerakkan kamera tanpa drag; kursor muncul di semua menu; relock jalan; fallback |
| 12 Hapus bar instruksi + Image 7/8 | `.mg-controls-hint` (Image 6), `.mg-radar-pill` (Image 7 kiri bawah), `.mg-zone-card` + `.mg-quest-tracker` lama (Image 8 objective kiri atas) tidak ada di HUD; diganti panel objektif kolaps M4.2 |
| 13 Panel objektif kolaps | Tab toggle + tab tepi berikon saat collapsed; 4 viewport aman |
| 14 Dokumen rencana + anti-slop | Dokumen ini + laporan Delivery Gate PASS di evidence/laporan akhir |

---

## 5. Anti-slop Delivery Gate (wajib sebelum klaim selesai)

Mengacu `.agents/skills/antislop/SKILL.md:620-708` + checklist `antislop-ui`, `antislop-human:196+`, `antislop-layoutmobile:157+`, `antislop-copywriting`, `antislop-code`. Laporan gate harus berisi status PASS/FAIL + bukti konkret, tidak boleh ada FAIL yang dibiarkan.

| Aturan / gate | Bukti yang direkam |
|---|---|
| Arah ditetapkan sebelum bangun (R-37) | Plan ini + `DESIGN.md`; @designer review sebelum M5 |
| Aset baru disetujui (R-23) | Persetujuan user untuk 2 file musik baru + sumber/lisensi tercatat di `DECISION_LOG.md` sebelum file ditambahkan |
| Setiap kontrol berfungsi (R-26) | E2E klik semua tombol HUD/modal; tidak ada tombol mati; `[data-mg-toggle-music]` dan handler mati lain dihapus |
| Kontras & non-text 3:1 (R-25) | Cek pasangan warna HUD/loading/minimap; elemen di atas 3D punya backing/outline; screenshot terang & malam |
| Fokus terlihat & keyboard (R-32, R-34) | Tab reachable, focus ring screenshot, dialog Esc/focus trap, Tab panel konflik dengan navigasi saat modal dicek |
| Loading/empty/error/partial (R-27, C-4) | Screenshot loading, fallback WebGL, ctx-lost, quest empty state, partial asset gagal |
| Reduced motion (R-39) | `@media (prefers-reduced-motion: reduce)` untuk cloud, panel, curtain, loading; E2E emulateMedia screenshot |
| Mobile 375px & touch target | 4 viewport tanpa overflow; target 44px; touch minimap buka peta; caption keyboard disembunyikan di touch |
| Copy bersih | Tidak ada em-dash di teks UI baru, tanpa klise AI, tanpa emoji ikon, klaim sesuai fungsi (pin = tujuan) |
| Kode bersih | Tanpa dependency baru; tanpa `catch {}` kosong; tanpa `transition: all`; tanpa backdrop-filter baru; inline SVG; fungsi <100 baris; cleanup listener/geometry/material |
| Deliverable jadi | `node --check`, seluruh test, build, `verify.ps1` exit 0, QA 4 viewport 0 error, `TODO.md` + evidence terisi |

---

## 6. Estimasi (ai-estimates)

Estimasi untuk satu AI agent + review manusia, bukan janji. Pisahkan kerja AI (menit-jam) dari bottleneck manusia (keputusan, selera, verifikasi visual/audio, browser nyata).

| Paket | Kerja AI (termasuk iterasi ringan) | Bottleneck manusia | Catatan ketidakpastian |
|---|---|---|---|
| M0 Baseline + verifikasi keputusan | 20-40 menit | 10-20 menit (cek baseline, putuskan commit/stash working tree) | Keputusan D1-D4 sudah dijawab; sisa bottleneck = approval aset M2 |
| M1 Input, duduk, aksesori | 1,5-3 jam | 30-60 menit review visual pose duduk & aksesori di 6 karakter | Kalibrasi duduk/aksesori bisa butuh 1-2 putaran screenshot |
| M2 Musik (Opsi A) | 1-2 jam | 20-30 menit setujui 2 file + sumber/lisensi, lalu dengar hasil | Tergantung ketersediaan 2 trek berlisensi <= 2,5 MB yang cocok |
| M3 Sky/cuaca/awan | 2-4 jam | 30-60 menit review 6 kombinasi + selera langit | Shader sun/positioning dan 2 lapis awan bisa butuh tuning |
| M4 HUD + minimap + pointer lock | 2-4 jam | 20-40 menit review layout/microcopy + tes pointer lock browser nyata | Perilaku pointer lock/Esc beda antar browser; headless bisa menolak lock |
| M5 Loading + transisi Grafis | 1-2 jam | 15-25 menit review visual | Bisa menumpang token M4 |
| M6 Test, QA, build, gate | 2-3 jam | 20-30 menit review evidence + laporan akhir | Perbaikan temuan QA bisa menambah loop |
| **Total** | **~10-18 jam kerja AI** | **~2-3,5 jam tersebar** | Bottleneck dominan: approval 2 file audio di M2 dan review visual/audio/pointer lock di browser nyata |

Jika dikerjakan satu sesi penuh dengan jawaban cepat: kira-kira 1,5-2,5 hari kerja kalender; tanpa feedback manusia di tengah jalan, M1/M3/M5 berisiko butuh revisi setelah review.

---

## 7. Risiko, rollback, dan batasan

| Risiko | Dampak | Mitigasi | Rollback |
|---|---|---|---|
| Perubahan kontrak `WEATHER_THEMES` (`salju`/`cerah`/`lampion` -> `berawan`/`cerah`) | Test lama gagal; state user lama salah muat | Migrasi di `normalizeMinigameState`; update test sengaja + catat; test semua nilai lama | Revert diff M3; state lama di localStorage tetap utuh karena field baru additif (migrasi saat load) |
| Lampion dihapus dari cuaca | User yang suka suasana lentera kehilangan tombol | Lentera muncul otomatis di `Malam`; dijelaskan di changelog/UI | Kembalikan opsi sebagai suasana malam terpisah bila diminta (tanpa campur ke cuaca) |
| Pointer lock beda browser / ditolak / Esc behavior | Kamera tidak terkunci, test headless gagal | Listener `pointerlockerror`, fallback drag kanan, hint klik untuk relock, test headed terpisah, guard Esc timestamp | Sembunyikan pointer lock di belakang flag/fallback; mode drag lama tetap ada |
| Performa turun karena 2 lapis awan + shader baru | FPS drop di low-end | Dua mesh instanced saja; jumlah seed mengikuti `detailDensity`/graphics; ukur draw call/FPS di preset Low | Matikan foreground layer di preset Low atau kembalikan ke 1 mesh lewat opsi preset |
| Shader matahari gagal compile | Layar blank/console error | Uji semua 6 kombinasi; cek console; shader sederhana tanpa loop tambahan berat | Revert `OVERCAST_SKY_FRAG`/uniform ke versi lama; preset warna tetap jalan |
| Kalibrasi duduk/aksesori per karakter tidak pas di semua 6 GLB | Pose aneh, cape/glider melayang | Anchor dari node/bounds + tabel kalibrasi; screenshot 6 karakter x pose; fallback proporsional | Revert perubahan `sitOn`/anchor; perbaiki bug auto-stand terpisah tetap dipertahankan |
| Audio Opsi A: lisensi tidak jelas / ukuran besar | Masalah legal/repo membengkak | Wajib catat sumber + lisensi; batas ukuran 6 MB; hash beda; jangan salin dari deploy Lantern Valley tanpa izin | Ganti 2 file dengan trek berlisensi lain; engine manifest tetap |
| Mapping elemen Image 6-8 meleset dari tampilan aktual | Elemen yang dihapus salah / elemen terlarang tersisa | Mapping sudah dikonfirmasi user (D3) dan diverifikasi di DOM + screenshot baseline M0 sebelum M4 | Perbaiki selector di M4 sebelum M6 |
| HUD baru menghilangkan akses mobile (M hanya keyboard, Tab hanya keyboard) | Fitur tak terjangkau di HP | Tap minimap buka peta di touch; tab panel objektif bisa di-tap; semua tombol round 44px | Pertahankan tombol cadangan di touch bila perlu |
| Listener dobel / pointer lock nyangkut saat keluar-masuk | Kamera terkunci di dashboard | Cleanup di `destroy3D`, `document.exitPointerLock()`, test mount-unmount 2x | Revert wiring listener M4 |
| `verify.ps1` gagal karena file media tidak tersalin / BOM rusak | Gate rilis merah | Cek `scripts/build-static.mjs` untuk file musik baru; jangan ubah encoding `verify.ps1` | Perbaiki daftar salin / revert |

Batasan / di luar scope:
- Tidak menambah dependency npm, framework test baru, atau library audio.
- Tidak mengubah konten 48 profil, quest baru, peta baru, atau model karakter baru.
- Tidak menjalankan `git commit`/`push`/hapus data tanpa persetujuan eksplisit user (STOP-GATE).
- Tidak mengklaim detail visual screenshot Image 1-8 di luar deskripsi teks user dan selector yang sudah dipetakan; detail visual sisanya diverifikasi lewat baseline M0.
- Preview server user di port 3000 tidak dimatikan; QA memakai port sendiri.

---

## Lampiran A - Inventaris elemen HUD saat ini & disposisi final (D3/D4)

| Selector / elemen | Lokasi kode | Fungsi sekarang | Disposisi final |
|---|---|---|---|
| `.mg-back-btn[data-mg-exit]` (loading) | `dashboard-minigame.mjs:361-364` | Keluar langsung saat loading | Tombol round + masuk modal "Yakin kembali?" |
| `.mg-back-btn[data-mg-exit]` (HUD) | `:691-694` | Keluar langsung | Diganti tombol bulat ikon-only + modal konfirmasi |
| `.mg-zone-card` (kicker, nama zona, chip lentera/artefak/XP, live badges) | `:696-710` | Info zona + statistik | **Dihapus** dari kiri atas (Image 8); statistik lentera/artefak/XP + live badges dipindah ke header modal Tugas; nama zona boleh tampil kecil di panel objektif |
| `.mg-quest-tracker` | `:711` | Buka Tugas (T) | **Dihapus**, diganti panel objektif kolaps (Tab) M4.2 (Image 8) |
| `.mg-ambience-wrap` (tombol + popover cuaca/waktu) | `:716-746` | Pilih Salju/Cerah/Lampion x Pagi/Senja/Malam | Jadi tombol `Suasana` di dock: `Awan` Berawan/Cerah, `Waktu` Pagi/Senja/Malam, toggle `Salju` (nonaktif saat Cerah); Lampion dihapus (D2) |
| Dock `Tugas` | `:750-754` | Buka Tugas & badge siap klaim | Dipertahankan di dock (D4) beserta badge siap klaim |
| Dock `Karakter` | `:756-759` | Buka karakter/aksesori | Dipindah ke tombol bulat kiri atas (D4) |
| Dock `Peta` | `:761-765` | Buka peta 2D fullscreen | Dihapus dari dock (D4); M buka peta; touch tap minimap |
| Dock `Pengaturan` | `:767-769` | Buka pengaturan | Dipindah ke tombol bulat kiri atas dengan caption `Esc` (D4) |
| `.mg-controls-hint` | `:785-791` | Bar instruksi WASD/Spasi/E/T/M | **Dihapus** (Image 6) |
| `.mg-radar-pill` | `:778-781` | Jarak/arah tujuan | **Dihapus** (Image 7, kiri bawah, D3); jarak/arah pindah sebagai baris di panel objektif |
| `.mg-prompt-slot` | `:782-784` | Prompt interaksi E | Dipertahankan (fungsional) |
| `.mg-toast-slot` | `:773-775` | Toast status | Dipertahankan; copy pin diperjelas |
| `.mg-minimap-box` + canvas + caption | `:389-392`; CSS `:1594-1631` | Minimap + klik pin | Redesign: legenda Kamu/Tujuan, badge M, canvas tajam, touch buka peta, desktop locked display-only |
| `.mg-touch-controls` | `:393-400` | Joystick + lompat (touch) | Dipertahankan |
| `.mg-modal-layer` | `:401` | Semua modal | Tambah dialog konfirmasi keluar + gaya baru |
| `.mg-cloud-curtain` | `:402-425`; CSS `:1404-1593` | Transisi Grafis Apply (biru-abu) | Redesign awan hijau-putih kiri+kanan + loader |
| `.mg-loading` | `:360-378`; CSS `:53-159` | Loading entry kartu krem | Redesign loading ikonik Sapa Asia (awan, wordmark, tagline, progress) |
| `.mg-ctx-lost` / `.mg-fallback` | `:379-387` | Error WebGL / fallback | Restyle dengan bahasa visual baru; tombol retry |
| Photo mode HUD | `renderHudOverlay` cabang photo (`:632+`) | Kontrol mode foto | Tidak termasuk Image 6-8 (bar mode foto punya konteks sendiri); dipertahankan, dicek ulang di baseline M0 |
| `[data-mg-stand-up]` pill | handler `:1953-1958` | Tombol berdiri (jika dirender) | Cek apakah masih dirender; kalau tidak, hapus handler mati |

## Lampiran B - Usulan microcopy

- Modal keluar: judul "Yakin kembali?"; body "Progres tersimpan otomatis di perangkat ini. Kamu akan keluar dari Pulau Festival 3D."; tombol "Tetap di Pulau" (fokus awal) dan "Kembali ke Dashboard".
- Tombol kiri atas aria-label: "Kembali ke dashboard", "Pengaturan (Esc)", "Karakter dan aksesori". Caption kecil di bawah ikon gear: `Esc`.
- Panel objektif: label tombol collapse "Tutup panel objektif"; tombol collapsed aria-label "Buka panel objektif (Tab)"; footer "Buka Tugas (T)"; empty "Semua bab selesai. Buka Tugas untuk rangkuman."
- Suasana: heading "Awan" opsi "Berawan" / "Cerah"; "Waktu" opsi "Pagi" / "Senja" / "Malam"; toggle "Salju" dengan keterangan saat Cerah "Tersedia saat Berawan". Deskripsi singkat: Berawan "Langit lembut dengan awan putih berlapis"; Cerah "Langit biru terbuka dengan matahari terlihat".
- Minimap: legenda "Kamu" (chevron) dan "Tujuan" (pin); badge `M` aria-label "Buka peta lengkap dan pasang tujuan (M)"; caption kecil "M untuk peta lengkap" (desktop) atau "Tap untuk peta lengkap" (touch).
- Toast pin: "Tujuan dipasang di (x, z)." / "Tujuan dihapus." Radar: "Tujuan: 82m arah timur laut".
- Pointer lock hint: "Klik dunia untuk lanjut" (muncul setelah menutup menu via Esc bila lock belum kembali); error lock: "Kursor bebas aktif. Klik dunia untuk mengunci kamera."
- Loading: wordmark "Sapa Asia", sub "Pulau Festival Asia", tagline "Asia di atas awan"; tahap: "Menyiapkan pulau dan jembatan...", "Menata rumah dan karakter 3D...", "Memanaskan langit dan laut...", "Hampir siap...". Hint error/fallback jujur sesuai penyebab.
- Transisi Grafis Apply: judul "Menerapkan Pengaturan Grafis...", sub "Menyesuaikan resolusi, bayangan, dan detail pulau". Tombol selesai/error jelas; saat error tampilkan pesan + opsi coba lagi.
- Panduan Kontrol: `W A S D` Jalan / berenang; `Shift` Lari / renang cepat; `Spasi` Lompat / tahan untuk terbang katapel; `E` Interaksi / duduk; `Mouse` Gerakkan untuk memutar kamera; `Klik` Kunci kursor setelah menutup menu; `Tab` Buka/tutup panel objektif; `T` Tugas & prestasi; `M` Peta lengkap & pasang tujuan; `Esc` Buka/tutup Pengaturan.

---

## Lampiran C - Referensi skill & bukti kode

- `antislop` core: `.agents/skills/antislop/SKILL.md:620-708` (Delivery Gate), `:40-67` (mode, R-37, R-23).
- `antislop-ui`: `.agents/skills/antislop-ui/SKILL.md` (checklist UI di akhir file, `:341+`).
- `antislop-human`: `.agents/skills/antislop-human/SKILL.md:196-215` (checklist kontras, fokus, keyboard, 4 state, reduced-motion).
- `antislop-layoutmobile`: `.agents/skills/antislop-layoutmobile/SKILL.md:157+` (overflow, tap target, reflow).
- `antislop-copywriting`: `.agents/skills/antislop-copywriting/SKILL.md` (tone, empty vocabulary, em-dash, honesty).
- `antislop-code`: `.agents/skills/antislop-code/SKILL.md` (kebersihan komentar kode, 128 baris).
- `verification-planning` + `ai-estimates`: skill global yang dimuat sesi ini; bagian M6 dan §6 mengikuti kerangkanya.
- `threejs-fundamentals` + `threejs-interaction`: skill proyek `.agents/skills/threejs-fundamentals`, `.agents/skills/threejs-interaction` untuk shader/instancing/pointer lock.
- Referensi cloud intro situs: `landing/world.html:15-56`, `landing/landing-interactive.mjs:96-245`, `landing/world.css:110-267`.
- Referensi kode minigame: lihat tabel §3.

_Selesai._

