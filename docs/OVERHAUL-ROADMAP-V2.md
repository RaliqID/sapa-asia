# Roadmap Overhaul V2 — Sapa Asia

Dokumen ini memetakan seluruh kritik hasil review manual (`2026-12-28`), bukti akar masalah pada kode asli, rekomendasi desain & arsitektur, serta rencana pengerjaan bertahap **satu per satu** (`R1`–`R8`).

---

## 1. Diagnosis & Bukti Empiris (Zero Halusinasi)

| # | Area | Kritik User | Bukti Nyata di Kode | Akar Masalah & Solusi Profesional |
|---|---|---|---|---|
| 1 | **Profil Jepang (`/profil/jepang`)** | Tampilan gelap 3D sendiri, beda dari 47 negara lain | `landing/profile.mjs:434-436` menyuntikkan `japan-atlas.css` & `japan-atlas-app.mjs` khusus `country.id === 'JPN'` | Hapus override `extraHead` untuk `JPN` agar **48/48 profil seragam** dengan desain editorial krem; rapikan aset yatim `japan-atlas-*` setelah konfirmasi nasib 3 sub-halaman `japan-topics.mjs` (`preview.mjs:264`, `build-static.mjs:5,234`). |
| 2 | **Alignment Teks Profil** | Deskripsi bab terlihat tidak beraturan (rata kiri) vs rata kanan-kiri (`justify`) | `landing/profile/profile.css:382` (`.story-body { max-inline-size: 65ch; text-wrap: pretty; }`) | **Jangan asal pakai `justify` polos di kolom sempit!** Tanpa hyphenation rapi, `justify` menghasilkan *rivers of white* (spasi bolong-bolong antar kata, apalagi di HP `375px`). **Solusi**: pecah blok teks 14–16 baris menjadi **2–3 paragraf pendek (2–3 kalimat)** + `max-inline-size: 58ch` + `line-height: 1.72`, lalu opsional `text-align: justify; hyphens: auto;` hanya di desktop (`>=768px`) dengan `lang="id"`. |
| 3 | **Deskripsi Frasa & Voice** | Teks di bawah tombol suara terlalu panjang & kecil, user malas baca | `landing/profile/profile.css:393-443` merender narasi panjang sebagai 1 dinding teks tepat di bawah kotak `Selamat pagi` + tombol suara | **Solusi**: pecah menjadi **kartu frasa cepat yang bisa langsung didengar** (`Pagi / Siang / Malam / Permisi / Terima kasih / Maaf / Berapa harganya?`), naikkan ukuran font deskripsi menjadi `15.5–16.5px`, dan sembunyikan narasi panjang di accordion *Catatan konteks & etika* (ringkasan 2 kalimat tampil default). |
| 4 | **Landing (Pesawat) vs Dashboard (Santa)** | Inkonsistensi objek terbang antara Landing dan Dashboard | `landing/world-scene.mjs:471,503-508` hanya memuat `holidaySanta3D` + `holidaySnow3D` saat `holidaySanta = true` (Dashboard), sedangkan Landing memuat `expeditionPlane` | Karena tanggal `28 Desember 2026` (Natal lewat & lomba dinilai lintas musim), **Pesawat** harus jadi identitas permanen yang konsisten di Landing & Dashboard. Santa + salju dipindah ke **toggle opt-in *Edisi Musiman*** di Pengaturan (default: mati), sehingga tampilan selalu koheren sepanjang tahun. |
| 5 | **Dark Mode Bug & Palet** | Teks tidak terbaca & warna gelap kurang enak dilihat | `landing/dashboard.css:3045,3053,3184,3185` memberi warna `#12261f` / `#3d544c` tanpa override `html[data-theme="dark"]`, sementara `:6304,6328` menggelapkan latar `.workspace-plate` & `.workspace-explorer-card` ke `#142821` / `#193129` | Kontras teks jatuh ke ~`1.1:1` (nyaris tak terlihat), ditambah bagian atas sidebar masih krem. **Solusi**: audit total seluruh permukaan Dark Mode dengan token semantik tunggal (`--bg-surface`, `--bg-elevated`, `--ink-primary`, `--ink-muted`, `--border-subtle`, `--accent`), target kontras minimum **WCAG AA `4.5:1`** untuk teks normal dan `3:1` untuk UI/heading besar. |
| 6 | **Sistem Leveling & Persistensi XP** | XP tidak terasa disimpan, `210 XP` masih `Lv. 1`, pindah tab angka berubah (`65 / 2340 XP`) | `landing/dashboard-activity.mjs:4-13,87-112` menghitung `level` **hanya dari XP Atlas** (`region: 10`, `landmark: 15`) dan mengabaikan XP Bahasa, Quest, SRS, Pulau 3D; `landing/dashboard-shell-helpers.mjs:553,573` menempelkan `Lv. ${journey.level}` di sebelah `combinedJourneyXp` (`210`) dan menukar tampilannya menjadi `langSummary.totalXp / 2340` saat di `desk` | **Solusi**: (a) satu sumber kebenaran `computeUnifiedLevel(totalXp)` dengan kurva progresif yang naik makin tinggi per level (bukan loncat-loncat antar tab), (b) animasi + notifikasi **Level Up** saat ambang tercapai, (c) **persistensi server-side** (`/api/auth/progress` tervalidasi sesi HttpOnly & `store.json`, dengan fallback lokal saat offline) sehingga progres aman lintas reload & perangkat, (d) tampilkan breakdown asal XP (`Atlas`, `Bahasa`, `Quest`, `SRS`, `Pulau 3D`). |
| 7 | **Ruang Bahasa (Strict Assessment)** | Boleh salah lalu koreksi terus sampai benar, pertanyaan harus terkunci & wajib dijawab | `landing/dashboard-language.mjs:901-946` mengizinkan klik ulang `[data-listen-opt]` setelah salah dan tetap memberi penuh `+20 XP`; `build` langsung membocorkan kata pertama `"awali dengan..."` | **Solusi**: sistem **Assessment Ketat** — (a) klik jawaban langsung **terkunci** (1 kesempatan pada mode Ujian/Topik), tidak ada koreksi gratis; (b) tombol `Lanjut` **terkunci (`disabled`)** sebelum menjawab; (c) kesalahan dicatat ke **Layar Revisi Akhir** (menampilkan jawabanmu vs jawaban benar + alasan budaya/tata bahasa + audio); (d) **Syarat lulus**: akurasi >= 70% untuk bintang & stempel; jika gagal, tawarkan **Remedi Cepat** khusus soal yang salah dengan urutan acak ulang (XP remedi lebih kecil agar skill tetap dihargai). |
| 8 | **Dek Hafalan 48 Bahasa (SRS)** | Terlalu flat, datar, sepi, dan membingungkan | `landing/srs-deck.mjs` merender 1 kartu krem raksasa di ruang kosong tanpa konteks visual, tanpa jadwal ulas visual, tanpa mode kuis aktif | **Solusi**: rombak jadi **Studio Memori 2-Kolom**: kiri = kartu interaktif 3D flip (`Depan`: foto/ikon kawasan + audio + aksara + petunjuk bertahap; `Belakang`: arti, cara baca, contoh kalimat, etika Do/Don't); kanan = **Status Harian**, bar penguasaan 5 kawasan, antrean 3 kartu berikutnya, & proyeksi jadwal SM-2 (`Hari ini / Besok / Minggu ini`). Tambah pilihan mode: **Flashcard**, **Tebak Audio**, dan **Tebak Arti** (strict 1x jawab). |
| 9 | **Quest 10-Pos (Competitive Challenge)** | Satu soal per pos terlalu mudah, salah bisa ulang terus, opsi decoy mirip (`Al-Balad` vs `Al-Balad`) | `landing/quest-stop-builder.mjs:116` memakai `galleryPhotos` dari negara yang sama tanpa dedup kata kunci (`Rumah bersejarah Al-Balad, Jeddah` vs `Fasad rumah Al-Balad, Jeddah`); `landing/quest-events.mjs:443` membiarkan user mencoba ulang sampai benar | **Solusi**: (a) **Filter Anti-Ambigu** lintas token/entitas (`overlap < 40%`, nama lokasi berbeda), (b) **Mekanik Game Kompetitif**: `3` Hati (Nyawa), **lock-on** jawaban salah (langsung kurangi 1 hati & simpan ke Evaluasi Akhir), **3–5 ronde beruntun per pos**, **Combo Streak Multiplier** (`x1.5`, `x2`), **Timer opsional pada mode Tantangan/Ranked**, (c) **Sistem Tier Rank** (`Perunggu -> Perak -> Emas -> Platinum -> Legenda Asia`) yang menuntut akurasi & jumlah pos tuntas, (d) gagal = hati habis -> layar *Kembali Evaluasi* & wajib ulang pos, (e) feedback taktil (shake ringan, progress combo, suara bersih). |
| 10 | **Meja Ekspedisi 3D (Diferensiasi Jelas)** | Harus punya fungsi berbeda dari fitur lain dan tidak flat | Saat ini Meja 3D berfungsi sebagai penampil ulang catatan, peta 48, dan stempel paspor | **Solusi**: posisikan ulang sebagai **Markas Kolektor & Ruang Pamer Fisik 3D**. Objek fisik di atas meja **berubah nyata mengikuti Rank & pencapaian** (tumpukan prangko, lencana perunggu/emas, pin rute lintas negara terhubung benang emas, **Kartu Pos Rahasia** dengan fakta kurasi eksklusif yang hanya bisa dibuka di Meja 3D, serta mode *Ekspor Poster Perjalanan*). |

### Temuan Tambahan (Proaktif, Belum Disebut User)
1. **Utang CSS besar (`landing/dashboard.css` = 7.289 baris)**: tambalan Dark Mode di baris `6237+` sudah membuktikan bahwa tanpa token CSS global terpusat, setiap komponen baru rawan bocor kontras saat tema diganti.
2. **Validasi Konten Otomatis 48 Negara**: perlu skrip audit **decoy ambiguity** pada `assets/dossiers/*.json` + `galleryPhotos` agar kasus `Al-Balad` vs `Al-Balad` tidak muncul di 47 negara lain (bisa dicek mekanis lewat `node --test`).
3. **Anti-Cheat / Integritas XP Sederhana**: jika level & Rank menjadi kompetitif (ada Tier `Legenda Asia`), perlu batas validasi `XP` dan timestamp server-side (anti-manipulasi angka kasar dari console browser saat sinkron akun login).
4. **Pulau Festival 3D tetap di luar cakupan**: tidak disentuh sampai kolaborator selesai.

---

## 2. Roadmap Bertahap (Fokus Satu per Satu)

Prinsip: **setiap tahap diselesaikan, diverifikasi visual + test, lalu di-review sebelum pindah ke tahap berikutnya**.

| Tahap | Nama | Dampak | Ketergantungan | Output & Gate Selesai |
|---|---|---|---|---|
| **R1** | **Dark Mode Total & Sistem Leveling + Persistensi XP** | Kritis (bug nyata) | — | Sidebar + seluruh kartu Dashboard lolos kontras WCAG AA (`>=4.5:1`); `computeUnifiedLevel(totalXp)` tunggal + kurva progresif + breakdown XP; sinkronisasi server `/api/auth/progress` + fallback offline; Playwright Light/Dark `375/1440` + unit test XP/level-up |
| **R2** | **Seragamkan Profil Negara, Blok Frasa & Pesawat/Santa** | Tinggi | — | Hapus override 3D `/profil/jepang` (48/48 seragam); rapikan paragraf bab (`profile.css`); rombak blok Frasa jadi kartu interaktif + accordion konteks; putuskan Pesawat permanen vs Santa opt-in |
| **R3** | **Ruang Bahasa · Assessment Ketat & Revisi Akhir** | Tinggi | R1 (XP terpadu) | Lock-on 1 kesempatan, wajib jawab sebelum `Lanjut`, layar Revisi Akhir lengkap (salah vs benar + audio + alasan), ambang lulus 70% + Remedi Cepat, upgrade visual materi & dialog |
| **R4** | **Dek Hafalan Cerdas 48 Bahasa · Studio Anti-Flat** | Tinggi | R1 (XP terpadu) | Layout 2-kolom interaktif, kartu 3D flip + foto negara, petunjuk bertahap, mode Tebak Arti & Tebak Audio, sidebar progres 5 kawasan & jadwal SM-2 visual, Playwright Light/Dark/375px |
| **R5** | **Quest 10-Pos · Game Loop Kompetitif & Anti-Ambigu** | Sangat Tinggi | R1 (XP & Rank) | Audit & fix decoy duplikat di 48 negara (`Al-Balad` hilang), lock-on salah, 3 Hati, 3–5 ronde/pos, Combo Multiplier, Tier Rank (`Perunggu`–`Legenda Asia`), Evaluasi Akhir + game-feel juice, unit test 48 negara anti-ambigu |
| **R6** | **Meja Ekspedisi 3D · Markas Kolektor Eksklusif** | Sedang-Tinggi | R1, R5 (Rank & stempel) | Evolusi fisik meja mengikuti Rank, benang rute emas antar-negara, Kartu Pos Rahasia eksklusif Meja 3D, penanda fungsi jelas di HUD vs Atlas/Bahasa/Quest |
| **R7** | **Refactor Token CSS & Bersihkan Utang Arsitektur** | Sedang | R1–R6 | Pecah `dashboard.css` (`7.289` baris) menjadi `tokens.css` + stylesheet per fitur; bersihkan berkas yatim `japan-atlas-*` |
| **R8** | **QA E2E Menyeluruh, Audit Aksesibilitas & Rilis** | Wajib | R1–R7 | `scripts/verify.ps1` exit `0`, `audit-profile-parity`, audit anti-ambigu 48 negara, `uislop_scan` strict `0/100`, `aislop_scan` >= `85`, Playwright penuh Light/Dark `375/768/1440` + inspeksi visual |

---

## 3. Struktur Arsitektur Target (Ringkas)

```text
landing/
  progression.mjs            # [R1] Kurva level progresif, Tier Rank, breakdown XP 5 tahap (single source of truth)
  progress-api.mjs           # [R1] Endpoint /api/auth/progress (validasi sesi HttpOnly, sanitasi, batas XP)
  profile.mjs                # [R2] Seragam 48/48 tanpa override JPN
  profile/profile.css        # [R2] Tipografi bab pendek + kartu frasa cepat + accordion konteks
  dashboard-language.mjs     # [R3] State assessment ketat (locked, mistakes[], review, remedi)
  srs-deck-view.mjs          # [R4] Studio 2-kolom Dek Hafalan (flip 3D, foto, mode kuis, jadwal SM-2)
  quest-challenge.mjs        # [R5] Engine 3 Hati, Combo, Tier Rank, anti-ambigu decoy filter
  expedition-collector.mjs   # [R6] Kartu pos rahasia & evoluasi properti meja fisik berdasarkan Rank
  styles/tokens.css          # [R7] Palet Light/Dark semantik tunggal (target WCAG AA >= 4.5:1)
```

---

## 4. Keputusan yang Perlu Konfirmasi Sebelum Eksekusi

1. **3 Sub-Halaman Khusus Jepang (`japan-topics.mjs`)**: apakah ikut dihapus bersama tampilan 3D `/profil/jepang`, atau tetap dipertahankan sebagai tautan bacaan tambahan di dalam profil Jepang yang sudah seragam?
2. **Pesawat vs Santa di Dashboard**: hapus default Santa di Dashboard agar sama-sama pakai **Pesawat** sepanjang tahun (Santa tetap bisa diaktifkan lewat toggle *Edisi Musiman* di Pengaturan)?

---

## 5. Gerbang Penolakan (Ruthless Rejection Gate per Tahap)

Progres **otomatis DITOLAK dan wajib direvisi** sebelum lanjut ke tahap berikutnya jika satu saja kriteria ini gagal:

| Tahap | Otomatis DITOLAK Jika... |
|---|---|
| **R1** | Ada teks Dark Mode dengan kontras `< 4.5:1`; header/sidebar masih belang krem-gelap; `topbarXpValue` berubah format/angka saat pindah tab; XP >= ambang level tapi `Lv.` tidak naik; refresh atau login ulang menghilangkan XP/level; `verify.ps1` atau Playwright gagal. |
| **R2** | `/profil/jepang` masih memuat CSS/JS 3D gelap sendiri; blok Frasa masih berupa 1 tembok teks > 4 baris tanpa kartu audio interaktif; ada *rivers of white* akibat `justify` polos di mobile `375px`. |
| **R3** | User masih bisa klik ulang jawaban salah untuk dapat XP penuh; tombol `Lanjut` masih bisa ditekan sebelum menjawab; tidak ada layar Revisi Akhir lengkap + Remedi Cepat saat skor < 70%. |
| **R4** | Dek Hafalan masih 1 kartu polos di ruang kosong besar; tidak ada foto/konteks visual, mode kuis aktif, atau proyeksi jadwal SM-2; overflow di `375px`. |
| **R5** | Ada 1 saja negara dari 48 dengan decoy mirip/duplikat (`overlap >= 40%`); user masih bisa coba ulang gratis setelah salah; tidak ada konsekuensi Hati/Nyawa, Combo, multi-ronde (3–5 soal/pos), atau Tier Rank terhitung nyata. |
| **R6** | Meja 3D hanya mengulang isi tab Atlas/Bahasa/Paspor tanpa objek fisik berubah mengikuti Rank maupun Kartu Pos Rahasia eksklusif. |
| **R7** | `dashboard.css` masih monolit tanpa token Light/Dark tunggal, atau muncul regresi visual di screenshot pembanding. |
| **R8** | `scripts/verify.ps1` != exit `0`, `uislop_scan` strict > `0` di CSS/HTML baru, ada console/page/network error, atau screenshot `375/768/1440` Light/Dark belum dicek visual. |

---

## 6. Rencana Mulai (`R1`)

Begitu kamu konfirmasi (dan cukup bilang **"gass R1"**), kita langsung mengerjakan **satu tahap penuh (`R1`) saja**:
1. Audit & perbaiki seluruh token warna/kontras **Dark Mode** Dashboard (dimulai dari sidebar `.workspace-*` yang bocor kontras `#12261f` di atas `#142821` + header krem).
2. Bangun `landing/progression.mjs` (kurva level eksponensial progresif + breakdown XP 5 tahap + satu angka konsisten di seluruh tab termasuk Ruang Bahasa).
3. Tambah endpoint `/api/auth/progress` (`POST`/`GET`, sesi HttpOnly) agar XP, level, & progres penting tersimpan aman lintas perangkat + fallback offline.
4. Uji unit test baru + Playwright Light/Dark `375px` & `1440px` + inspeksi visual + `scripts/verify.ps1` exit `0`.
