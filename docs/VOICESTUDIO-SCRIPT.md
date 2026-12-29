# Naskah Rekaman VoiceStudio · Badai di Pulau Festival

Panduan ini dipakai untuk **membuat suara cutscene sekali secara lokal** memakai [debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio), mengonversinya ke `.mp3` ringan dengan `ffmpeg`, lalu memasukkannya ke Pulau Festival 3D (**tanpa AI runtime di server/browser**).

> **Catatan lisensi:** Aplikasi VoiceStudio berlisensi `AGPL-3.0`, bobot model default **OmniVoice** berlisensi `CC-BY-NC` (non-komersial). Aman untuk demo sekolah/portofolio; ganti model di *Model Manager* jika dipakai komersial.
>
> **Catatan hardware:** PC ini (`13.7 GB` RAM · `AMD Radeon` `2 GB` VRAM) tetap bisa menjalankan render lewat fallback CPU/Vulkan (lebih lambat, wajar untuk **14 klip pendek** sekali generate).

---

## 1. Profil Suara (Bahasa Inggris)

| Peran | VoiceStudio Preset / Profil | Arahan gaya |
|---|---|---|
| **Narrator** | `demo0001` / `male, middle-aged, low pitch, american accent` | Suara berat, tegas, dramatis seperti pembuka *God of War*. |
| **Nara** | `female, young adult, moderate pitch, american accent` | Perempuan muda ceria, bersemangat, ramah. |
| **Sensei Hana** | `female, middle-aged, moderate pitch, canadian accent` | Lembut, dewasa, hangat. |
| **Astronomer Farid** | `male, young adult, moderate pitch, british accent` | Ceria, ramah, sedikit jenaka. |
| **Guardian Tenzin** | `male, young adult, moderate pitch, american accent` | Tegas, gagah, penuh semangat. |
| **Captain Bima** | `male, elderly, very low pitch` | Berat, mantap, seperti pelaut senior. |

---

## 2. Daftar 14 Klip & Naskah Lengkap (English)

### Prolog Badai (`prolog`)
| Nama file (`.mp3`) | Suara | Naskah |
|---|---|---|
| `cutscene-prolog-01.mp3` | Narrator | *"A monsoon storm swept across the Festival Isles! In an instant, all five Great Lanterns went dark before the grand celebration."* |
| `cutscene-prolog-02.mp3` | Narrator | *"Without those five lights, ships and travelers from across Asia cannot find their way to the Grand Hall."* |
| `cutscene-prolog-03.mp3` | Nara | *"Thank goodness you made it! Five guardians need your help to relight the lanterns across their islands."* |
| `cutscene-prolog-04.mp3` | Nara | *"Finish one quick challenge for each guardian to awaken their light. Ready to begin?"* |
| `cutscene-prolog-reply-a.mp3` | Nara | *"Awesome! Follow the compass to the nearest guardian."* |
| `cutscene-prolog-reply-b.mp3` | Nara | *"Up to you! Start close by and light three quiz lanterns right here in the square."* |

### Lima Cahaya Pulau (menyala **setelah** tantangan selesai)
| Nama file (`.mp3`) | Suara | Tantangan Wajib | Naskah |
|---|---|---|---|
| `cutscene-center-01.mp3` | Narrator | 3 lentera kuis alun-alun | *"The square lanterns shine once more! One light restored. Onward to the next island!"* |
| `cutscene-east-01.mp3` | Sensei Hana | 1 Upacara Teh | *"A flawless cup of tea! The Sakura Cape lantern now burns bright for our guests!"* |
| `cutscene-west-01.mp3` | Astronomer Farid | 1 Ramen + 1 Kios | *"Hot ramen served and a trade well done! The western bazaar lantern is alive again!"* |
| `cutscene-north-01.mp3` | Guardian Tenzin | Balai Agung + 1 Katapel | *"What a launch! The northern breeze carries the Wind Light straight to the Grand Hall!"* |
| `cutscene-south-01.mp3` | Captain Bima | 1 Kurir Antar-Pulau | *"Delivery right on time! The harbor lantern glows again, and the Phinisi is ready for the festival!"* |

### Tengah Cerita (`3/5` · `mid-twist`)
| Nama file (`.mp3`) | Suara | Naskah |
|---|---|---|
| `cutscene-mid-01.mp3` | Narrator | *"The storm clouds are breaking! Three Great Lanterns shine bright. Only two islands left before the grand finale!"* |

### Ending (`5/5` · `finale`)
| Nama file (`.mp3`) | Suara | Naskah |
|---|---|---|
| `cutscene-finale-01.mp3` | Narrator | *"The storm has passed! All five Great Lanterns unite, lighting the night sky above the Grand Hall!"* |
| `cutscene-finale-02.mp3` | Nara | *"We did it! The whole archipelago glows again because of you. Welcome, Ambassador of the Asia Festival!"* |

---

## 3. Konversi `.wav` ke `.mp3` Ringan (`ffmpeg`)

```powershell
$ffmpeg = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Filter 'ffmpeg.exe' -Recurse | Select-Object -First 1).FullName
$outDir = 'C:\projects\sapa-asia\landing\media\minigame\voices'
Get-ChildItem 'C:\temp\voicestudio-out' -Filter '*.wav' | ForEach-Object {
  $dest = Join-Path $outDir ($_.BaseName + '.mp3')
  & $ffmpeg -y -i $_.FullName -ac 1 -ar 24000 -b:a 64k $dest
}
```

## 4. Aktifkan di Cutscene

Masukkan ID klip (tanpa `.mp3`) ke array `clips` di [cutscene-manifest.json](file:///C:/projects/sapa-asia/landing/media/minigame/voices/cutscene-manifest.json). Klip yang belum tercantum tetap berjalan mulus memakai subtitle berwaktu tanpa error 404.
