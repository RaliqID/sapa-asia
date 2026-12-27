# Sapa Asia — Milestone landing interaktif

Arahan pemilik 4 Desember 2026 mengaktifkan integrasi lokal kandidat Three.js, termasuk profil publik dan cuplikan Meja Ekspedisi Nara. Cakupan rilis lokal mengikuti R0–R4 pada bagian aktif [TODO](TODO.md). Persetujuan eksplisit tetap diperlukan untuk commit, push, publikasi, serta persetujuan akhir aset sesuai milestone desain.

Kandidat staging berada di `C:/Users/raso8/AppData/Local/Temp/Sapa-Asia-review-cR9FQf`. Sumber visual tersimpan di `docs/arahan/website.mp4`. Milestone FigCraft dan Blender di bawah ini berlaku sebagai catatan historis.

Rencana dashboard terpisah ada di [PRD dashboard](DASHBOARD-PRD.md), [roadmap jelajah bebas](DASHBOARD-ROADMAP.md), dan [rencana implementasi dashboard](DASHBOARD-PLAN.md).

## Konsep lomba · Dari langit ke meja Nara

Landing membawa pengunjung dari bentang Asia ke satu tujuan yang bisa dipilih, lalu mengajak mereka mencoba ekspedisi singkat. Ritme mendekat, menetap, dan membaca mengikuti referensi video. Komposisi, teks, dan benda berasal dari dunia Sapa Asia.

| Momen | Komposisi dan tindakan |
| --- | --- |
| Asia di atas awan | Judul besar dan satu baris pengantar membuka perjalanan. Kamera menunjukkan siluet benua. Awan memberi kedalaman, dengan respons pointer ringan pada perangkat yang mendukung hover. |
| Mendekati permukaan | Kamera mengikuti gulir secara halus. Teks singkat muncul saat permukaan mendekat, memakai area langit atau panel kontras agar detail relief tetap terbaca. |
| Pilih tujuan | Kamera menetap pada sudut atlas. Nama dan garis batas mengikuti penunjuk. Klik atau ketuk membuka panel, lalu profil. Pencarian menyediakan akses langsung. |
| Meja Ekspedisi | Sumber meja Blender dan aset berlisensi membentuk satu adegan. Lima kartu memberi akses ke Jurnal, Latihan, Dialog, Rute Nara, serta Paspor. Contoh Jepang menghubungkan kelima bagian. |

Jurnal membuka Tempat, Budaya, dan Frasa. Latihan meminta pengunjung memilih penggunaan frasa. Dialog memberi tanggapan yang berbeda sesuai pilihan. Rute Nara menunjukkan perpindahan titik. Paspor memperlihatkan contoh stempel serta aturan 20, 25, 20, dan 35 XP. Semuanya merupakan contoh yang tersedia di landing.

Gunakan serif editorial untuk judul dan sans untuk isi serta kontrol. Palet biru kabut, hijau tinta, dan amber menghubungkan awan, relief, serta penanda. Letakkan teks di samping hero pada desktop dan di ruang langit pada ponsel. Area pemilihan negara harus tetap menerima penunjuk dan sentuhan.

Pada preferensi gerakan minimal, kamera berpindah antaradegan dengan ringkas. Jika WebGL gagal, poster dan kontrol HTML menjaga cerita, pencarian, serta aktivitas. Uji versi proyek utama pada 375, 768, dan 1440 px serta simpan hasil untuk alur atlas dan lima aktivitas.

### Arah visual dan gerak

Berangkat dari cara antarmuka ponsel merespons sentuhan: permukaan menekan saat disentuh, fokus bergerak ke isi yang dipilih, dan panel muncul dari arah yang sesuai dengan posisinya. Gunakan kabut tipis pada navigasi yang melayang di atas atlas. Gunakan permukaan yang lebih tegas pada kartu, jurnal, dan Paspor.

Identitas Sapa Asia berasal dari relief yang menembus kabut, garis amber saat negara disorot, serta meja kayu dengan benda bertekstur. Pertahankan Instrument Serif pada judul dan DM Sans pada isi. Setiap kartu mengambil materi dari aktivitasnya, seperti foto Asakusa untuk Jurnal dan peta dari model meja untuk Rute Nara.

---

# Sapa Asia — Kontrak Landing FigCraft & Blender

Status: produksi artefak desain/aset diizinkan; implementasi aplikasi belum diizinkan.
Revisi koordinasi: 2026-12-02. Sumber produk: arahan terbaru pemilik dan `docs/arahan/Asia-Explorer-PRD (1).md`.

## 1. Scope aktif
- Target hanya landing page desktop 1440 × 900 dan HP 375 × 812, beserta state dan storyboard interaksinya.
- Profil, dashboard, jurnal, quiz, dialog, dan Rute Nara tetap requirement produk tetapi tidak diproduksi dalam milestone landing ini.
- Folder proyek adalah `C:\Users\raso8\projects\Sapa Asia`. Tidak ada migrasi otomatis dari proyek lama.
- Dilarang menganggap persetujuan desain/aset sebagai izin memasang dependensi, membangun aplikasi, migrasi, billing, commit/push, atau publikasi.

## 2. Kontrak layar
- Header: Sapa Asia, Cari negara, Masuk.
- Hero persis: **Jelajahi Asia** dan **Pilih negara untuk memulai**.
- Peta Asia terlihat pada viewport pertama; daftar 48 negara dibuka saat diperlukan, bukan sidebar desktop permanen.
- Lima kawasan, mode ringan, zoom, reset, dan akses daftar tetap mudah ditemukan.
- Kartu terpilih: nama, kawasan, satu kalimat, Buka profil [negara], Tutup; sisi desktop dan panel bawah HP.
- Tampilan negara/daftar menggunakan katalog 48 ID yang sama dengan pembagian kawasan 5/5/11/9/18.

## 3. Kontrak interaksi untuk implementasi mendatang
- Pilih: umpan balik sorot/nama segera; fokus kamera singkat dan dapat dibatalkan; kartu tidak membuat pengguna menunggu animasi panjang.
- Bedakan ketukan dari drag/pan dan pointercancel. Tidak mengklaim mekanisme ini bekerja hanya berdasarkan desain FigCraft.
- Negara kecil, kepulauan, multipoligon, dan area rapat memiliki pilihan pin/target yang memadai dan akses setara lewat pencarian/daftar.
- Penutupan kartu mengembalikan fokus; keyboard dan reduced motion memiliki jalur setara.
- Gestur peta tidak boleh mengunci scroll halaman tanpa jalan keluar.
- Search/list tidak menunggu 3D selesai; kegagalan 3D memiliki pemulihan dan mode ringan yang eksplisit.

## 4. Nara
- Karakter anime penjelajah orisinal; bukan tiruan karakter berhak cipta atau ikon emoji.
- Sumber model Blender dan render transparan 2D disiapkan agar maskot landing tetap ringan.
- Sapaan pertama: “Ketuk negara di peta, atau cari namanya di atas.” Sesudah itu mengecil menjadi Bantuan Nara.
- Bantuan hanya muncul kembali secara kontekstual, dapat ditutup/dibisukan, dan tidak menutup peta maupun aksi.
- Versi landing mengutamakan pose menyapa; pose lain tidak menunda milestone landing.

## 5. Kepemilikan dan integrasi
| Lane | Scope tulis | Kontrak serah-terima |
|---|---|---|
| @designer | `design/` | Dokumen FigCraft editable, node/frame manifest, PNG 2x, state dan komponen |
| @three-d-developer | `assets/` | `.blend`, render atlas/Nara nyata, metadata render, mapping negara, GLB dan laporan validasi sesuai hasil aktual |
| @explorer | Tidak menulis | Audit artefak tersimpan dan bukti pemulihan |
| @librarian | Tidak menulis | Sumber resmi Three.js dan lisensi geodata |
| orchestrator | `TODO.md`, `PLAN.md` | Scope, status, integrasi hasil, penolakan dan keputusan |

Render atlas untuk handoff diutamakan landscape dengan alpha atau latar laut yang sesuai. Render Nara memakai alpha. Setiap handoff menyebut path, ukuran pixel, alpha, kamera, engine, versi Blender, samples, serta bukti eksekusi. Placeholder tidak boleh dipresentasikan sebagai render Blender final.

## 6. Gate bukti dan review
1. FigCraft: simpan sukses, `.figcraft` nonkosong dan dapat diperiksa/dibuka ulang; PNG utama 2880 × 1800 dan 750 × 1624 pada skala 2x.
2. Desain: inspeksi desktop/HP, batas frame, font, kontras dan komponen/state; screenshot riil, bukan deskripsi saja.
3. Blender: sumber `.blend` tersimpan dan reopen; render nyata dan provenance; pemetaan 48 negara diperiksa terhadap data/aset, bukan roster saja.
4. Geografi: extent dan lokasi marker diperiksa terhadap sumber; tidak menebak ada/tidaknya pemotongan geografi.
5. Integrasi: designer menggunakan render nyata yang diserahkan lane Blender; pemeriksa independen menguji artefak akhir setelah kedua writer selesai.
6. Approval: hasil aset Blender diajukan kepada pemilik, tidak disetujui sendiri. Uji runtime Three.js dan aplikasi berada di milestone implementasi berikutnya.

Anggaran awal aset: desktop ≤150.000 triangle/1 MiB; mobile ≤60.000 triangle/500 KiB; lightmap ≤300 KiB. Ini target yang harus diukur, bukan hasil saat ini. Kegagalan target dilaporkan, tidak disembunyikan atau diubah agar lulus.
