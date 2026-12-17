# Roadmap profil negara Sapa Asia

## Pengalaman yang dituju

Saat penunjuk melintasi daratan di sudut atlas, pengunjung melihat nama dan batas negara. Klik atau ketuk membuka pratinjau. Pratinjau menampilkan satu foto pembuka, kawasan, ringkasan singkat, dan satu aksi utama untuk membuka profil. Pada desktop panel berada di tepi. Pada ponsel panel muncul dari bawah dengan tombol tutup dan akses keyboard.

Profil lengkap dibangun sebagai halaman editorial. Atlas memberi orientasi, foto memberi konteks, dan cerita memberi alasan untuk berkunjung atau mempelajari kebiasaan serta frasa setempat. Instrument Serif, DM Sans, hijau tinta, dan aksen amber meneruskan identitas landing. Foto utama luas. Tiga foto berikutnya menyertai bab yang relevan atau tampil dalam galeri dengan keterangan. Keterangan foto selalu menjelaskan hal yang terlihat dan lokasi yang dapat diverifikasi.

Tombol Kembali ke atlas memulihkan ID negara yang sama. Peta, pin, pencarian, panel, dan profil memakai ID katalog yang sama. Hover tidak membuka panel dan tidak mengunduh materi profil.

## Standar untuk 48 negara

| Bagian | Syarat terbit |
| --- | --- |
| Identitas | Nama, kawasan, siluet geografi, dan minimal tiga fakta berbeda yang dapat diverifikasi. Sumber menunjukkan konteks jika suatu fakta berbeda menurut wilayah, status, atau waktu. |
| Ringkasan | Satu atau dua kalimat spesifik dalam bahasa Indonesia. Ringkasan panel dan profil berasal dari rekaman yang sama. |
| Tempat | Satu tempat yang dapat ditemukan dan ditelusuri, dengan sumber institusi, lembaga warisan, atau pariwisata resmi. |
| Budaya | Satu kebiasaan, karya, atau konteks lokal yang didukung sumber. Hindari generalisasi terhadap semua penduduk. |
| Frasa | Frasa, arti, dan konteks pemakaian bersumber. Tampilkan aksara dan transliterasi jika sumber menyediakannya. |
| Foto | Empat foto berbeda yang berkaitan dengan cerita. Setiap foto memiliki lokasi, keterangan, alt, kreator, pranala sumber, serta lisensi yang dapat diperiksa. Simpan salinan web lokal dan catat penyesuaian ukuran atau potongan. |
| Akses | Halaman bisa dibuka langsung, memiliki fokus terlihat, dan mendukung gerakan minimal. Jika data atau foto gagal dimuat, aksi untuk membuka profil atau kembali ke atlas tetap tersedia. |

Konten yang belum melewati kriteria ditandai parsial. Jumlah rute HTTP 200, jumlah profil yang memenuhi standar, serta jumlah foto berlisensi dilaporkan menurut bukti masing-masing. Total sasaran editorial adalah 48 profil dan 192 foto.

## Jalur produksi

| Tahap | Keluaran | Gerbang penerimaan |
| --- | --- | --- |
| P0 · Standar | Susun kontrak konten, tata letak, keadaan gagal, dan daftar ID. | Nama, kawasan, konten, foto, sumber, dan status bisa diaudit untuk tiap profil. |
| P1 · Alur utama | Integrasikan panel, galeri, dan halaman profil dengan atlas yang berjalan. | Hover hanya nama dan batas. Klik Jepang langsung dari mesh membuka panel dengan identitas yang sama, profil terbuka, dan pilihan pulih saat kembali. Uji juga tap dan keyboard. |
| P2 · Profil percontohan | Jepang, Indonesia, Singapura, Turki, Yordania, dan Korea Selatan menguji perbedaan nama, kawasan, cerita, dan format foto. | Periksa tiap profil dan keempat foto, metadata lisensi serta teks pada 375, 768, dan 1440 px. |
| P3 · Katalog | Kurasi profil satu negara per pemeriksaan dan terbitkan dalam kelompok kawasan. | Asia Timur 5, Asia Tenggara 11, Asia Selatan 9, Asia Tengah 5, Asia Barat 18. Setiap negara lulus daftar standar sebelum dihitung lengkap. |
| P4 · Regresi | Ulangi pengujian profil, foto, dan atlas dari proyek utama. | 48 rute cocok ID, rute asing 404, tanpa permintaan gagal saat jalur normal, serta bukti keadaan memuat, gagal dan parsial. |

## Pelaksanaan untuk lima kawasan Asia

Katalog selesai pada 17 Desember 2026. Pemeriksaan akhir mencatat 48 profil lengkap, 48 penanda bersumber, dan 192 foto unik. [Laporan verifikasi per kawasan](landing/evidence/2026-12-17-release/region-coverage-final.json)

Lengkapi profil percontohan di setiap kawasan agar pengalaman dapat dicoba dari seluruh wilayah atlas. Setelah itu, lanjutkan per negara sampai semua daftar kawasan tuntas. Profil parsial tetap tercatat menurut ID dan kawasan. Cakupan sebuah kawasan dinyatakan lengkap setelah semua negaranya memenuhi standar editorial dan lulus pemeriksaan browser.

| Kawasan | Jumlah profil dalam katalog | Urutan kerja |
| --- | ---: | --- |
| Asia Selatan | 9 | Mulai dari India. Lanjutkan Nepal, Bhutan, Bangladesh, Sri Lanka, Maladewa, Pakistan, Iran, dan Afganistan. |
| Asia Barat | 18 | Gunakan Turki dan Yordania sebagai profil percontohan. Lanjutkan kelompok Teluk, Kaukasus, Mediterania timur, serta Irak dan Yaman. Periksa sumber penamaan dan batas geografis per profil. |
| Asia Tenggara | 11 | Lanjutkan Malaysia, Thailand, dan Vietnam setelah Indonesia dan Singapura. Berikutnya Filipina, Brunei Darussalam, Kamboja, Laos, Myanmar, dan Timor-Leste. |
| Asia Timur | 5 | Lanjutkan China, Mongolia, dan Korea Utara setelah Jepang dan Korea Selatan. |
| Asia Tengah | 5 | Mulai dari Uzbekistan. Lanjutkan Kazakhstan, Kirgizstan, Tajikistan, dan Turkmenistan. |

## Implementasi

- Simpan setiap rekaman di `assets/profiles/{ID}.json`. Gunakan isi yang sama untuk profil dan ringkasan panel. Profil lama tetap bisa dibuka selama kurasi berlangsung.
- Isi lokasi cerita bila tersedia dari sumber yang dapat diperiksa. Field `location` berisi nama, pasangan bujur dan lintang, URL HTTPS sumber, serta nama sumber. Gunakan penanda cerita hanya jika titik jatuh di negara yang sama pada GeoJSON atlas. Tampilkan titik acuan atlas bagi profil yang belum memiliki lokasi terverifikasi.
- Ambil ringkasan sesudah pengguna memilih negara. Batalkan permintaan lama bila pemilihan berubah atau panel ditutup. Jaga fokus dan tampilkan tombol profil selama data dimuat.
- Foto di luar lipatan memakai pemuatan tunda dan ukuran intrinsik. Tetapkan batas muatan lewat pengukuran browser pada profil percontohan sebelum memperluas seluruh katalog.
- Gunakan daftar URL profil yang stabil dari katalog yang sudah dipakai. Kartu foto menghubungkan keterangan dengan sumber dan lisensi yang sesuai.
- Dalam pengujian, hitung profil editorial lengkap berdasarkan fakta, cerita, empat foto berbeda, dan sumber. Catat profil parsial di papan kerja.

## Arah editorial · 7 Desember 2026

Tempatkan foto yang menjelaskan sebuah cerita langsung di bagian tersebut. Rekaman foto dapat memakai `chapter` dengan nilai `tempat`, `budaya`, atau `frasa`. Foto pertama selalu menjadi pembuka. Foto lanjutan yang memiliki bab sesuai tampil setelah narasinya dan tetap membawa keterangan serta kredit. Foto yang tersisa masuk ke bagian Foto. Satu foto tampil satu kali di profil.

Susun setiap halaman berdasarkan tempat yang benar-benar diceritakan. Profil Jepang bergerak dari Kaminarimon ke Nakamise, Sensō-ji, dan Sungai Sumida. Profil Indonesia menghubungkan teras Borobudur dengan detail relief, lalu memperlihatkan cara perajin memakai canting. Ritme foto dan paragraf mengambil arahan dari penempatan foto dalam liputan editorial dan urutan tempat dalam panduan destinasi. [National Geographic](https://www.nationalgeographic.com/travel/article/autumn-leaf-peeping-season-kyoto) · [JNTO](https://www.japan.travel/en/destinations/kanto/tokyo/asakusa-and-around/) · [W3C tentang alt foto informatif](https://www.w3.org/WAI/tutorials/images/informative/)

Simpan metadata lisensi pada rekaman negara dan periksa foto aktual sebelum terbit. Jika sumber membatasi unduhan, catat kegagalannya dan pertahankan status parsial. Pengganti harus menunjukkan lokasi atau subjek yang relevan dengan narasi, memiliki lisensi yang dapat diperiksa, dan lolos pemeriksaan piksel serta dimensi dari URL lokal.

## Tata letak profil · 11 Desember 2026

Profil lengkap membuka dengan nama, ringkasan, dan foto utama. Peta dan fakta ditempatkan dalam satu bagian orientasi, sehingga cerita dapat memakai lebar halaman. Pada layar lebar, satu foto tampil di samping narasi. Dua atau tiga foto tampil sejajar di bawah narasi. Bab tanpa foto memakai lebar baca yang nyaman. Pada ponsel, narasi dibaca sebelum foto dan kreditnya.

Satu foto galeri dapat diletakkan sejajar dengan tautan negara sekawasan. Profil yang masih berisi identitas dan peta memakai pembuka ringkas, menampilkan batas cakupan editorial, dan menyediakan tautan negara sekawasan. Pengunjung tetap dapat kembali ke pilihan yang sama di atlas.

Gerbang visual mencakup perbandingan sebelum dan sesudah di 375, 768, dan 1440 px. Periksa profil lengkap, profil parsial, serta nama negara panjang. Pastikan lebar, urutan baca, fokus tautan bagian, empat foto, keterangan, dan kredit sesuai pada ukuran tersebut.

## Referensi desain dan verifikasi

Pakai skill lokal design-master untuk keputusan visual, ui-ux untuk hierarki dan gerakan, serta accessibility-testing dan Playwright untuk memeriksa hasil. Untuk pekerjaan ini, panduan yang relevan menekankan pengungkapan bertahap, hierarki yang konsisten, dan pemeriksaan browser nyata. [OpenAI Frontend App Builder](https://github.com/openai/plugins/blob/main/plugins/build-web-apps/skills/frontend-app-builder/SKILL.md) · [Apple HIG Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) · [W3C ARIA Modal Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

Gunakan kredit dan lisensi dari halaman sumber foto. Muat foto sesuai ukuran yang diperlukan dan jaga posisi konten saat foto dimuat. [Panduan penggunaan ulang Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia/en) · [Panduan gambar web.dev](https://web.dev/learn/html/images)
