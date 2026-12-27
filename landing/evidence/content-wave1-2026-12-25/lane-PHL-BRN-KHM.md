# Lane PHL · BRN · KHM — Konten P0 Gelombang 1

Tanggal: 2026-12-25 · Lane: P7 gelombang 1 (fixer) · Scope tulis: 3 profil, 3 dossier, foto negara lane, evidence ini.

## Hasil audit paritas

`node scripts/audit-profile-parity.mjs --country <ID>`:

```
Detail PHL · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

Detail BRN · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.

Detail KHM · status LENGKAP · 0 pelanggaran
  Tidak ada pelanggaran P0.
```

(exit keseluruhan tetap 1 karena negara lane lain belum diisi; detail ketiga negara lane ini LENGKAP.)

## File ditulis

- `assets/profiles/PHL.json` — schemaVersion 2, identity (Manila/PHP/Filipino+Inggris/122.465,11.198), facts 5 (ibu-kota, mata-uang, bahasa, warisan-dunia, bentuk-pemerintahan), 3 bab (tempat/budaya/frasa), photos 4 (lead=calle-crisologo; chapter=tempat/plaza-salcedo, budaya/burnay, frasa/vigan-calesa), neighbors IDN/MYS/VNM + neighborsSource, sources 9.
- `assets/dossiers/PHL.json` — sources 6, phrases 9 (`PHL-fil-01..09`), etiquette 8 (sapaan/tamu/meja-makan), glossary 15, exercises listen 8 / build 4 / dialogue 2x3 / route 4 / stamp, review.items 24.
- `assets/profiles/BRN.json` — schemaVersion 2, identity (Bandar Seri Begawan/BND/Bahasa Melayu/114.551943,4.448298), facts 6 (ibu-kota, mata-uang, bahasa, luas, populasi, hari-kemerdekaan), 3 bab, photos 4 (lead=kampong-ayer; chapter=tempat/teksi-air, budaya/perajin, frasa/tamu-kianggeh), neighbors MYS/IDN/SGP + neighborsSource, sources 10.
- `assets/dossiers/BRN.json` — sources 8, phrases 11 (`BRN-ms-01..11`), etiquette 7 (ibadah/sapaan/foto/meja-makan), glossary 13, exercises listen 8 / build 4 / dialogue 2x3 / route 4 / stamp, review.items 24.
- `assets/profiles/KHM.json` — schemaVersion 2, identity (Phnom Penh/KHR/Khmer/104.50487,12.647584), facts 6 (ibu-kota, mata-uang, bahasa, warisan-dunia, populasi, bentuk-pemerintahan), 3 bab, photos 4 (lead=angkor-wat; chapter=tempat/bayon, budaya/relief-bayon, frasa/siem-reap-market), neighbors THA/VNM/LAO + neighborsSource, sources 10.
- `assets/dossiers/KHM.json` — sources 8, phrases 8 (`KHM-km-01..08`), etiquette 5 (ibadah/pakaian/tamu/sapaan/meja-makan), glossary 13, exercises listen 8 / build 4 / dialogue 2x3 / route 4 / stamp, review.items 24.

## Foto (PR-09)

Semua foto 4 item: index 0 `role:lead`, lalu `chapter` untuk `tempat`, `budaya`, `frasa`. Dimensi diverifikasi dari header WebP aktual; semua lebar 960.

- PHL: `bantay.webp` (tanpa chapter) dihapus, diganti `vigan-calesa.webp` (960x720). Sumber Commons `File:Vigan_heritage_village_Calle_Crisologo-Gen_Luna_calesa_(Vigan,_Ilocos_Sur;_11-14-2022).jpg`, Patrickroque01, CC BY-SA 4.0, original 3552x2664, thumb 1280 → ffmpeg scale 960 → WebP q90.
- BRN: `galeri.webp` dihapus, diganti `tamu-kianggeh.webp` (960x611). Sumber Commons `File:Local_produce._Tamu_Kianggeh_Brunei._(11194506414).jpg`, Bernard Spragg. NZ, CC0 1.0, original 2400x1529, thumb 1280 → 960 → WebP q90.
- KHM: `relief-bayon.webp` diganti versi 960x720 dari Commons `File:Bas_relief_in_Bayon,_Angkor_(4).JPG` (Dudva, CC BY-SA 3.0, original 4000x3000, sebelumnya tersimpan 700 px). `ta-prohm.webp` (700 px) dihapus, diganti `siem-reap-market.webp` (960x720) dari Commons `File:Old_Market_(Krong_Siem_Reap).jpg` (Kiensvay, CC BY-SA 4.0, original 4032x3024).
- Semua `modification` menyebut unduh 1280 px, perkecil ke 960 px, konversi WebP.

## Verifikasi kutipan (sourceQuote)

Skrip verifikasi lokal: unduh halaman via `curl.exe -k -s -L --compressed -A <UA>` (plus `Invoke-WebRequest` untuk lawphil/surp) → simpan HTML/PDF di `%TEMP%\opencode\p7phlbrnkhm\` → PDF via `pdftotext` (raw untuk PDF kolom) → strip tag HTML, decode entitas, normalisasi spasi/kutip/tanda baca, lowercase → cek substring tiap `sourceQuote` terhadap halaman sumbernya.

```
checked 77 quotes, misses 0
```

(Tidak semua URL sumber terunduh otomatis pada tahap ini; yang diverifikasi adalah 77 kutipan yang dipakai di 3 profil + 3 dossier lane ini, semuanya HIT.)

## Tes

```
$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName
node --test $files
ℹ tests 43
ℹ pass 43
ℹ fail 0
```

Termasuk `profile.test.mjs`: 48 profil lengkap, 192 foto terverifikasi, metadata galeri cocok.

## Catatan

- Beberapa domain memblokir bot (officialgazette.gov.ph 403, bps/psa 403, UNESCO via IWR 403 namun lolos via curl, ncca.gov.ph 403/DNS, manila.gov.ph 403). Sumber pengganti yang dipakai tetap terverifikasi isinya (lawphil.net untuk konstitusi/RA 7653, Nations Online untuk fakta wilayah, Universitas of the Philippines SURP untuk frasa, CIEE CultureGrams untuk etiket).
- BRN neighbors diambil dari `ASIA_FACTS.BRN.neighbors` (MYS, IDN, SGP); kutipan Nations Online Brunei hanya mendukung batas laut dengan Malaysia — IDN/SGP adalah tetangga kawasan menurut sumber katalog, bukan klaim batas darat.
- Batas frasa KHM `តិច`/tec untuk kategori `kecil` diverifikasi ke basis data SEAlang; `script` Khmer standar untuk frasa lain mengikuti sumber bacaan Chumkriel (sumber tidak menampilkan aksara Khmer, hanya transliterasi Latin).
