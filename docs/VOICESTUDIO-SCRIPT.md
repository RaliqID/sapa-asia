# Naskah Rekaman VoiceStudio (ID & EN) · Badai di Pulau Festival

Panduan ini mendokumentasikan paket suara cutscene dwibahasa (**Bahasa Indonesia** dan **Bahasa Inggris**) yang di-generate secara lokal memakai [debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio) (`omnivoice-gguf`), dikonversi ke `.mp3` ringan (`24 kHz`, mono, `64 kbps`) lewat `ffmpeg`, dan didaftarkan di [cutscene-manifest.json](file:///C:/projects/sapa-asia/landing/media/minigame/voices/cutscene-manifest.json).

---

## 1. Profil Suara VoiceStudio

### Bahasa Indonesia (`voiceLang = 'id'`)
| Peran | Nama Profil VoiceStudio | ID | Deskripsi |
|---|---|---|---|
| **Narator** | `Sapa Narrator ID` | `7c53dfb0` | `male, middle-aged, low pitch` (Indonesian) |
| **Nara** | `Sapa Nara ID` | `1f52e489` | `female, young adult, moderate pitch` (Indonesian) |
| **Sensei Hana** | `Sapa Hana ID` | `955af424` | `female, middle-aged, moderate pitch` (Indonesian) |
| **Astronom Farid** | `Sapa Farid ID` | `4471f16a` | `male, young adult, moderate pitch` (Indonesian) |
| **Penjaga Tenzin** | `Sapa Tenzin ID` | `b86d636d` | `male, young adult, moderate pitch` (Indonesian) |
| **Nakhoda Bima** | `Sapa Bima ID` | `29bd725c` | `male, elderly, very low pitch` (Indonesian) |

### Bahasa Inggris (`voiceLang = 'en'`)
| Peran | Nama Profil VoiceStudio | ID | Deskripsi |
|---|---|---|---|
| **Narrator** | `Demo Voice` | `demo0001` | Warm low cinematic storytelling |
| **Nara** | `Sapa Nara` | `7f7048fa` | `female, young adult, moderate pitch, american accent` |
| **Sensei Hana** | `Sapa Sensei Hana` | `6cdc9e2b` | `female, middle-aged, moderate pitch, canadian accent` |
| **Astronomer Farid** | `Sapa Astronomer Farid` | `89ecabfe` | `male, young adult, moderate pitch, british accent` |
| **Guardian Tenzin** | `Sapa Guardian Tenzin` | `ecdcd664` | `male, young adult, moderate pitch, american accent` |
| **Captain Bima** | `Sapa Captain Bima` | `fbf6f12d` | `male, elderly, very low pitch` |

---

## 2. Daftar 21 Adegan × 2 Bahasa (42 Klip `.mp3`)

- **Prolog Badai & Hadiah Payung Angin (13 klip per bahasa):**
  - `story-prolog-storm-01-{id,en}` · `story-prolog-storm-02-{id,en}` · `story-prolog-morning-03-{id,en}`
  - `story-prolog-nara-01-{id,en}` · `story-prolog-nara-01-a-{id,en}` · `story-prolog-nara-01-b-{id,en}`
  - `story-prolog-nara-02-{id,en}` · `story-prolog-nara-03-{id,en}` · `story-prolog-nara-03-a-{id,en}` · `story-prolog-nara-03-b-{id,en}`
  - `story-prolog-nara-gift-{id,en}` · `story-prolog-nara-04-{id,en}` · `story-prolog-nara-05-{id,en}`
- **Pemulihan Pusaka & Lentera (5 klip per bahasa):**
  - `story-seal-center-{id,en}` · `story-seal-east-{id,en}` · `story-seal-west-{id,en}` · `story-seal-north-{id,en}` · `story-seal-south-{id,en}`
- **Tengah Cerita & Pesta Puncak (3 klip per bahasa):**
  - `story-mid-twist-{id,en}` · `story-finale-01-{id,en}` · `story-finale-02-{id,en}`
