# Sapa Asia — Rencana Teknis Landing Three.js

## 1. Audit dan sumber data

- Pakai Three.js r182 yang sudah ada di `landing/vendor/` dan pertahankan jalur kamera serta relief dalam `landing/world-scene.mjs`.
- `assets/geo/country-catalog.json` adalah identitas dan penamaan. `assets/geo/asia-admin0.geojson` memuat 48 fitur geografis dengan ID yang sama. Validasi kecocokan ID, ring berongga, MultiPolygon, garis tanggal, dan titik orientasi sebelum memakai geometri di UI.
- Mesh visual memuat relief dan area kontekstual. Pemilihan terbatas pada permukaan atas yang masuk poligon katalog. Langit, awan, sisi tebing, laut di antara pulau, dan area tanpa negara katalog mengembalikan hasil kosong. Tetapkan perlakuan garis bersama dan wilayah sengketa sesuai versi data serta dokumentasikan pilihan tersebut.

## 2. Hover, klik, dan batas negara

1. Aktifkan pencocokan negara ketika kamera sudah berada di sudut atlas. Konversi posisi pointer ke NDC dari persegi canvas aktual. Gunakan `Raycaster` terhadap permukaan atas. `pick()` saat ini mengembalikan koordinat perpotongan dan memeriksa permukaan serta tebing. Pisahkan target raycast negara dari hit daratan yang dipakai tur Nara.
2. Ubah koordinat hit ke bujur dan lintang dengan proyeksi yang sama dengan terrain. Cek bounding box lalu point-in-polygon pada fitur calon, termasuk lubang dan pulau terpisah. Uji konsistensi titik di batas bersama dan perpindahan antarnegara. Ukur raycast sebelum menambah indeks atau dependensi.
3. Ambil garis negara dari versi GeoJSON yang dipakai untuk deteksi. Sampel tinggi permukaan mesh di sepanjang garis dan beri offset tipis dengan uji kedalaman agar garis menempel pada relief. Bangun buffer sekali per negara saat dibutuhkan, gunakan kembali saat hover berpindah, dan lepaskan saat adegan ditutup.
4. Desktop menampilkan nama dalam tooltip HTML ringan dan garis tipis amber hanya pada negara yang ditunjuk. Tooltip mengikuti pointer tanpa menghalangi raycast. Hit diproses paling banyak sekali per frame. Pointer keluar, gulir yang mengubah sudut, dan hit kosong membersihkan hover. Di HP, satu tap membuka panel. Tambahkan pin atau tautan daftar bagi negara kecil dengan target sentuh yang terlalu sempit.
5. Klik yang valid mengunci garis negara, lalu membuka panel. Panel memakai nama, kawasan, siluet negara dari data atlas, dan foto berizin bila tersedia. CTA berbunyi **Buka profil [negara]**. Desktop memakai panel tepi dan HP panel bawah. Escape dan tombol tutup memulihkan fokus ke pemicu. Gerakan pointer melewati ambang dan scroll sentuh membatalkan ketukan.
6. Peta, pin, dan pencarian berbagi satu `selectedCountryId`. Klaim cakupan profil menunggu 48 ID dengan URL yang valid. Rute usulan `/profil/<slug>` diperiksa terhadap katalog dan resolusi konten sebelum CTA diaktifkan. Tautan langsung membuka profil publik. Saat kembali, atlas memulihkan ID dan filter melalui URL atau riwayat. Uji slug asing dan status konten belum tersedia.

## 3. Adegan dan aset penjelasan

| Aset | Produksi | Integrasi |
| --- | --- | --- |
| Benua dan awan | Pakai mesh relief yang sudah ada. Buat beberapa bentuk awan dengan volume yang terbaca dan lapisan kedalaman. Tata formasi di bawah dan di belakang tebing. | Komposisi siang yang cukup kontras untuk garis batas. Awan dikeluarkan dari target hit. Buat poster dari hasil render adegan. |
| Alas meja dan tiga benda | Buat kelompok mesh kayu, buku, kertas peta, dan paspor dengan sumber Blender yang dapat dibuka. Simpan scene, versi ekspor, material, dan izin aset. | Ekspor `.glb` dan uji `GLTFLoader`. Muat setelah bagian meja mendekati layar. Pakai satu renderer aktif dan lepaskan buffer, material, dan tekstur saat adegan dilepas. |
| Peta, halaman, dan stempel | Susun ilustrasi sendiri dari bentuk geografi dan konten yang bersumber. Pakai potret Nara yang sudah ada. | Benda dipilih lewat hotspot berlabel. Detail memakai HTML agar teks, respons, dan fokus bisa dipakai saat 3D gagal. Render atau ilustrasi poster menjaga komposisi pada jalur tersebut. |
| Panel negara | Siluet aktual dipakai untuk seluruh katalog. Foto profil masuk bila sumber, izin, dan kreditnya lengkap. | CTA diikat ke ID pilihan. Panel punya keadaan memuat, tersedia, dan konten belum siap. |

Nara dapat membuka tur pada interaksi daratan di panorama. Di sudut atlas, klik negara langsung membuka panel. Di meja, Nara menjadi bagian dari contoh aktivitas. Status Oke pada tur tetap tersimpan. Gunakan urutan storyboard, bukan blok teks, untuk menghubungkan adegan.

## 4. Bukti penerimaan

| Uji | Syarat lulus |
| --- | --- |
| Kamera dan komposisi | Ketiga sudut utama tampil penuh di 375/768/1440 px. Awan terbaca dari panorama, relief terasa dekat, dan tidak ada teks lama yang menutup canvas. |
| Keakuratan hit | Hover mengikuti wilayah yang tepat pada India, perbatasan Nepal, kepulauan Jepang atau Indonesia, dan Singapura melalui jalur target kecil. Laut serta tebing kosong. Batas visual mengikuti fitur sumber. Cakupan 48 ID diperiksa terutama untuk wilayah kecil dan pulau terpisah. |
| Aksi dan navigasi | Hover saja tidak membuka panel. Klik/tap membuka panel dari negara yang sama. CTA menuju profil publik. URL langsung dan tombol Kembali memulihkan alur. Tutup, Escape, keyboard, dan drag diuji. |
| Penjelasan produk | Jurnal dapat berganti halaman, dua pilihan pada contoh peta misi memberi respons berbeda, dan Paspor menampilkan contoh stempel beserta konteks XP. Ketiganya bisa digunakan dengan sentuh dan keyboard. |
| Gagal dan performa | Uji katalog lambat, hasil kosong, aset hilang, WebGL gagal, dan gerakan minimal. Cari negara dan konten HTML tetap tersedia. Catat ukuran ungguhan, waktu pencarian bisa dipakai, latensi hover, dan frame time pada HP fisik. Target awal pencarian siap dalam 3 detik pada Android kelas menengah dengan cache kosong dan 4G simulasi. |
| Rilis | 48 rute HTTP valid, konten dan kredit diperiksa, nol galat konsol pada jalur normal, screenshot dan rekaman tersedia. Jalankan suite proyek dan audit kode/UI. Catat exit code serta status pengujian yang belum tersedia. |

Teknik perpotongan permukaan mengikuti contoh resmi Three.js. Kontrak geografis, perilaku panel, dan aset visual adalah rancangan Sapa Asia. [Contoh terrain raycasting](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_geometry_terrain_raycast.html) · [Raycaster](https://threejs.org/docs/pages/Raycaster.html) · [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html)
