# Rencana implementasi Dashboard Sapa Asia

**Arah aktif · Tuntaskan F1 dulu.** [PRD dashboard](DASHBOARD-PRD.md) · [Roadmap pengiriman](DASHBOARD-ROADMAP.md)

## F1 · Onboarding dan pilihan negara

Pertahankan atlas benua Radit melalui `world-scene.mjs` dan katalog ISO3 yang sudah digunakan. Peta relief Jepang di profil tetap menjadi modul tersendiri. Pertahankan tiga Meja Ekspedisi lama. Pekerjaan lokal sebelum arah baru berstatus prototipe. Kriteria fitur aktif diperiksa terpisah dari WIP kalender, XP, dan permainan seluruh negara.

| Kasus | Perilaku |
| --- | --- |
| Pertama masuk | Tampilkan sapaan Nara dan pilihan bantuan sebelum pengguna berinteraksi dengan dashboard. Sediakan jalur untuk masuk tanpa memilih mode atau negara. |
| Memilih negara | Buka daftar dan pencarian dari katalog yang sama dengan atlas. Kirim ID katalog ke atlas, sorot negara, dan tampilkan tautan profil yang sesuai. |
| Mengganti arahan | Simpan pilihan per akun dalam preferensi browser. Mode dipandu memberi petunjuk langkah awal, mode mandiri memberi pilihan yang sama dengan lebih sedikit petunjuk. Pilihan awal bukan skor penguasaan. |
| Data belum siap | Tunjukkan keadaan memuat, hasil kosong, dan kegagalan dengan opsi coba lagi. Tombol masuk dashboard tetap tersedia. Akses profil tetap memakai jalur yang tersedia tanpa WebGL. |
| Kunjungan kembali | Pengguna yang sudah menyelesaikan setup atau melewatinya tidak melihat layar itu lagi pada akun dan browser yang sama. Pengaturan bisa dibuka ulang. |

### Gerbang F1

- Pastikan 48 pilihan unik termasuk seluruh lima kawasan. Uji satu tujuan di luar tiga Meja lama sampai URL atlas dan profil cocok setelah muat ulang.
- Uji ketiga pilihan bantuan, lanjut tanpa negara, langsung masuk, dan pengaturan ulang. Periksa petunjuk pemula setelah masuk dan kebebasan akses pada tiap mode.
- Rekam browser di 375, 768, dan 1440 px. Uji sentuh emulasi, keyboard, Escape, fokus, gerakan minimal, serta loading, kosong, dan gagal. Perangkat fisik dicatat terpisah.
- Jalankan tes Node, build statis, audit kode/UI, dan pemeriksaan independen. `scripts/verify.ps1` tidak ada pada saat inventaris. Simpan bukti dan status di TODO.

## F2 · Pipeline sumber dan materi Dasar

Mulai dari 48 profil yang sudah ada. Inventaris setiap klaim, sumber, gambar, dan pemakaiannya. Isi kekosongan lewat sumber resmi atau publikasi yang dapat ditinjau. Utamakan teks penjelasan sendiri dalam bahasa Indonesia dengan konteks yang akurat.

| Bahan | Utamakan | Catatan |
| --- | --- | --- |
| Wilayah dan orientasi | UN M49 dan katalog proyek. | Klasifikasi untuk kebutuhan statistik. Jelaskan konteks jika wilayah atau penamaan perlu kehati-hatian. [UN M49](https://unstats.un.org/unsd/methodology/m49/) |
| Tempat dan sejarah | UNESCO World Heritage, museum, lembaga warisan, atau arsip negara yang terkait langsung. | Tautkan halaman sumber klaim, catat tanggal pemeriksaan, dan hindari generalisasi dari satu tempat. [Daftar World Heritage UNESCO](https://whc.unesco.org/en/list/) |
| Foto dan media | Gunakan media lokal yang sudah punya provenance atau periksa lisensi per berkas baru. | Catat judul, kreator, sumber, lisensi, dan perubahan. Periksa syarat Adaptasi/ShareAlike jika relevan. [Panduan pemakaian Creative Commons](https://creativecommons.org/reusing-cc-licensed-content/) · [Ketentuan berkas Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/licenses/en) |
| Frasa dan kebiasaan | Lembaga bahasa, kamus, museum, atau sumber pendidikan yang relevan untuk dialek dan konteksnya. | Koreksi transliterasi, register, dan makna secara independen. Jelaskan ruang lingkup klaim budaya. |

Aset baru masuk setelah standar reuse terpenuhi. Kutipan digunakan seperlunya dengan sumber jelas. Materi yang diadaptasi harus mempunyai izin atau lisensi yang sesuai. Untuk halaman rujukan lain, gali faktanya lalu tulis ulang penjelasan yang memandu keputusan pengguna.

**Kontrak paket Dasar.** Gunakan ISO3, ID topik, revisi, tujuan belajar, penjelasan ringkas, contoh bersumber, glosarium jika perlu, dan metadata akses. Prosesnya ialah draft → verifikasi → tinjauan independen → uji penggunaan → terbit. F2 dinyatakan selesai saat seluruh 48 paket melewati rubrik yang sama.

Bacaan dashboard menerima `tab=basics&negara=ISO3` dan mengambil satu paket sesuai pilihan. Preview dan build statis membuat paket dari data editorial yang juga dipakai profil publik. Inventaris F2 mencatat topik, revisi, tautan rujukan, serta kredit gambar per negara. Pemeriksaan perangkat lunak memastikan paket dapat dibaca. Pemeriksaan kesesuaian klaim dengan sumber dicatat terpisah. [Inventaris F2](landing/evidence/dashboard-basics/final/catalog-audit.json)

## Pekerjaan yang menunggu fase berikutnya

Keterampilan, jawaban, dan bukti penguasaan dicatat per topik. Data masa depan memerlukan identitas percobaan dan kunci pencapaian agar percobaan ulang aman dari XP ganda. Kalender memakai hari belajar lokal yang tercatat. Antrean ulasan memakai jeda aktual dan tujuan yang sama dengan pertanyaan berbeda. Sinkronisasi kelak memakai sesi yang diverifikasi, isolasi per akun, dan jalur ekspor serta reset yang dapat diuji. Prototipe lama menjadi bahan evaluasi sebelum aturan ini ditetapkan.
