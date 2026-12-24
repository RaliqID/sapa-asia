# Roadmap Dashboard Sapa Asia

**Arah aktif · Semua negara dapat dipilih sejak awal.** Urutan di bawah adalah urutan pengiriman fitur tim. Pengguna bebas menentukan negara dan topiknya. [PRD](DASHBOARD-PRD.md) · [Rencana implementasi](DASHBOARD-PLAN.md)

## Cakupan wilayah dan materi

Katalog proyek berisi 48 negara. Asia Timur 5, Asia Tenggara 11, Asia Selatan 9, Asia Tengah 5, dan Asia Barat 18. Repo sudah memiliki profil editorial untuk seluruh katalog. Meja Ekspedisi dengan aktivitas yang ditulis khusus tersedia untuk Jepang, Indonesia, dan Korea Selatan. Kartu profil, ringkasan, foto, dan prototipe kuis dapat membantu penyusunan materi. Materi Dasar, Pahami, Terapkan, dan Ulang perlu penerimaan sendiri. [Katalog](assets/geo/country-catalog.json) · [Rencana profil](COUNTRY-PROFILE-PLAN.md) · [Data Meja](landing/expedition-data.mjs)

## Pengiriman satu fitur pada satu waktu

| Fase | Fitur yang dituntaskan | Gerbang |
| --- | --- | --- |
| **F1 · Onboarding dan pilih tujuan** | Nara menanyakan tingkat pengenalan/pilihan bantuan. Pengguna bisa mencari semua 48 negara atau langsung masuk. Pilihan bantuan ada di pengaturan. | Semua mode, pilihan negara, skip, kunjungan ulang, fallback katalog dan akses keyboard/sentuh teruji. Tidak ada negara yang dikunci. |
| **F2 · Baca dan pelajari Dasar** | Perkenalan berbasis topik dengan tujuan, bacaan singkat, konteks foto/peta, istilah, dan sumber. | Semua 48 negara memiliki materi Dasar yang melewati rubrik. Tidak cukup hanya menguji tiga contoh. Profil umum tetap tersedia selama produksi. |
| **F3 · Pahami dan Terapkan** | Aktivitas kontekstual terkait materi, termasuk Meja Ekspedisi. | Cakupan praktik yang dijanjikan lulus editorial, aturan skor, feedback benar/salah, dan uji aksesibel. Detil per negara dilaporkan sebelum membuka fase lain. |
| **F4 · Riwayat dan Paspor** | Progres per topik, kalender, streak, XP dan cap yang berasal dari aktivitas yang jelas. | Riwayat tetap konsisten setelah muat ulang dan percobaan ulang. Cakupan tidak disimpulkan dari rute yang hanya merespons sentuhan. |
| **F5 · Ulang dan jangka panjang** | Antrean ulasan bertahap, variasi pertanyaan, saran berdasarkan riwayat, dan riset retensi. | Ada pemulihan sesi dan latihan setelah jeda. Hasil yang dilihat pada manusia dilaporkan terpisah dari simulasi tanggal. |

Saat sebuah fase selesai, satu pengujian lintas seluruh cakupannya menentukan status. Pengerjaan baru dimulai setelah kriteria fase yang sedang aktif terpenuhi atau pemilik mengubah cakupan. Materi negara boleh dikelompokkan untuk peninjauan editorial. Kelompok itu tidak tampil sebagai batas atau urutan dalam aplikasi.

Horizon 120 hari dipertahankan sebagai cara menilai apakah masih ada alasan untuk kembali. Pilihan topik, praktik lanjutan, dan ulasan dari materi yang sudah dipilih memberi potensi variasi tanpa kalender wajib.
