# Ilustrasi Nara

Empat pose chibi dibuat dengan ImageGen berdasarkan potret Nara yang sudah ada di `landing/media/nara.webp`. Syal jingga, jaket hijau, dan lencana kompas dipertahankan dari rancangan awal.

| Nama berkas | Adegan |
| --- | --- |
| `nara-wave.png` | Sapaan pembuka |
| `nara-peak.png` | Himalaya |
| `nara-map.png` | Pencarian negara di atlas |
| `nara-stamp.png` | Meja Ekspedisi |

PNG di folder ini adalah salinan sumber yang dihasilkan ImageGen. Versi yang dimuat situs ada di `landing/media/` dalam format WebP transparan berukuran 560 × 536 piksel. Gunakan FFmpeg dengan `libwebp` untuk membuat ulang versi tersebut.

```powershell
ffmpeg -i design/nara/nara-wave.png -vf "scale=560:-1:flags=lanczos,format=yuva420p" -frames:v 1 -c:v libwebp -quality 90 -compression_level 6 landing/media/nara-wave.webp
```
