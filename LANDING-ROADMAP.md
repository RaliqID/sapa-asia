# Sapa Asia — Roadmap Landing Three.js

## Konsep visual

Pengunjung memulai di atas lautan awan, turun menyusuri tebing Asia, lalu naik ke sudut atlas untuk memilih negara. Sesudah atlas, cahaya dari lanskap berlanjut ke **Meja Ekspedisi Nara**. Pengunjung membuka jurnal, peta misi, dan paspor yang terhampar di satu meja. Setiap benda menunjukkan kegiatan yang bisa mereka lakukan di Sapa Asia.

| Adegan | Yang terlihat | Yang bisa dilakukan |
| --- | --- | --- |
| Panorama | Siluet Asia utuh dengan cahaya siang. Awan berada di bawah tebing dan di kejauhan, bergerak pada kedalaman berbeda saat kamera bergeser. | Gulir untuk mendekat. Tautan Atlas dan Cari negara tersedia di header. |
| Menyusuri tebing | Permukaan memenuhi layar. Kamera bergerak melewati relief dan lapisan batu. | Gulir bebas ke depan atau kembali. Hapus judul, deskripsi, dan teks tombol lama yang menimpa panorama dan adegan dekat. Gunakan penanda gulir berupa panah jika hasil desain membutuhkannya. |
| Sudut atlas | Kamera naik sehingga daratan dan kepulauan dapat dibaca. Nama dan garis batas terlihat saat penunjuk berada di suatu negara. | Arahkan kursor untuk melihat nama serta batas, klik atau ketuk untuk membuka panel negara, lalu Buka profil [negara]. |
| Meja Ekspedisi Nara | Jurnal terbuka, peta berlipat dengan tiga titik misi, dan Paspor dengan satu contoh stempel. Satu komposisi dengan bayangan benda, kertas hangat, dan aksen amber. | Buka sebuah benda untuk mencoba cuplikan pengalaman. Nara memberi satu arahan singkat sesuai benda aktif. |

**Jurnal** membuka halaman Tempat, Budaya, dan Frasa. Contoh Jepang memakai konteks Asakusa dari roadmap editorial. Satu halaman dapat menunjukkan kapan sebuah ungkapan dipakai dan bagaimana latihan Dengar dan Susun mengambil materi itu.

**Peta misi** menempatkan Nara di tiga titik. Pengunjung memilih pembuka percakapan di stasiun, membaca tanggapan Nara, dan melihat penanda bergerak ke tujuan. Cuplikan memakai skenario contoh dan respons yang sudah ditulis, dengan kontrol HTML untuk sentuh serta keyboard.

**Paspor** bisa dibuka untuk melihat satu stempel contoh dan hubungan antara Jurnal, Latihan, Dialog, serta Rute Nara. Tampilkan aturan 20/25/20/35 XP dan satu stempel setelah empat tahap dalam penjelasan Paspor. Cuplikan berlabel Contoh ekspedisi. XP, stempel, dan progres nyata mengikuti alur dashboard.

Di desktop, meja terlihat miring dari atas dan detail mengikuti benda aktif. Di HP, pakai komposisi potret dengan tombol berlabel pada benda dan detail mengalir di bawahnya. Gerakan halaman dan penanda dibuat singkat serta mengikuti preferensi gerakan minimal. Tetap sediakan judul halaman semantik dan petunjuk yang bisa dibaca teknologi bantu.

## Urutan produksi

| Tahap | Penanggung jawab | Keluaran dan bukti |
| --- | --- | --- |
| 1. Storyboard dan pemeriksaan data | Desainer, 3D developer, pemilik data | Frame desktop dan HP untuk panorama, hover, panel negara, dan tiga objek meja. Katalog, poligon, dan calon rute memakai ID yang sama. |
| 2. Alur atlas sampai satu profil | 3D developer, frontend, editor | Pemilihan berdasarkan permukaan nyata. Uji negara daratan, perbatasan, negara kecil, dan kepulauan. Satu profil berisi konten bersumber, dapat dibuka langsung, dan kembali ke pilihan terakhir. |
| 3. Produksi visual | 3D artist dan desainer | Awan, poster, jurnal, peta, Paspor, ilustrasi Nara, dan panel negara. Ada sumber aset dan rekaman perpindahan kamera. |
| 4. Integrasi penjelasan dan katalog | Frontend, editor, pemilik data | Cuplikan interaktif dari ketiga benda, pencarian dan daftar yang memakai pemilihan sama, 48 identitas dan 48 rute profil valid. |
| 5. Uji rilis | QA dan reviewer | Hasil browser untuk viewport 375/768/1440 px, HP fisik, alur aksesibel, galat WebGL, dan waktu respons. Profil serta media diperiksa per negara. |

Storyboard dan uji geografi bisa berjalan paralel. Produksi final bergantung pada komposisi dan alur pemilihan yang teruji. Rilis membutuhkan rekaman nyata dari hover hingga membuka profil serta bukti bahwa contoh di meja merespons tindakan pengunjung.

## Kondisi awal

Preview sudah merender relief Three.js dan dapat mencapai sudut atlas pada progres kamera `1.0000`. Katalog dan GeoJSON masing-masing memuat 48 negara. Pemeriksaan di sudut atlas menemukan teks lama masih tampil, jumlah tooltip negara nol, dan jumlah tautan profil nol. Status revisi fitur `INCOMPLETE`. Rencana ini disimpan di staging karena akses tulis folder proyek utama dibatasi.

Lihat [rencana teknis](LANDING-PLAN.md) dan [papan kerja](TODO.md#revisi-atlas-interaktif-dan-meja-ekspedisi).
