# Desain Cerita & Tujuan Game · Badai di Pulau Festival

Status: **Aktif (MVP cutscene + trigger sudah diimplementasikan)** · Tanggal: 2026-12-29

## 1. Premis 1 Kalimat (Simpel & Seru)

> **"Badai Monsun baru saja memadamkan 5 Lentera Agung sebelum pesta puncak. Selesaikan satu tantangan cepat di tiap penjaga untuk menyalakan kelimanya!"**

- **Target durasi:** **5 sampai 8 menit** (cocok untuk demo guru/juri).
- **Aturan inti:** Lampu penjaga **tidak langsung nyala saat disapa** — pemain harus menyelesaikan 1 tugas singkat terlebih dahulu.
- **Visual atmosfer:**
  - Prolog: malam mendung + kilat tipis + narator berat ala *God of War*.
  - `3/5` Cahaya: awan badai mulai terbelah ke senja hangat.
  - `5/5` Cahaya: malam cerah berbintang + kembang api & lentera langit serentak + gelar **Duta Festival Asia**.

## 2. Lima Penjaga & Tantangan Singkat

| # | Pulau | Penjaga | Cahaya | Tantangan Wajib (~45–60 dtk) |
|---|---|---|---|---|
| 1 | Kota Kanal Nusantara (Pusat) | Nara | Cahaya Lentera | Nyalakan **3 lentera kuis** di alun-alun |
| 2 | Tanjung Sakura & Teh (Timur) | Sensei Hana | Cahaya Teh | Selesaikan **1 Upacara Teh** |
| 3 | Bazar & Observatorium (Barat) | Astronom Farid | Cahaya Rempah | **1 pesanan Ramen** + **1 transaksi Kios** |
| 4 | Bukit Balai & Kincir (Utara) | Penjaga Tenzin | Cahaya Angin | Masuk **Balai Agung** + **1 peluncuran Katapel** |
| 5 | Dermaga Jalur Sutra (Selatan) | Nakhoda Bima | Cahaya Samudra | Antar **1 paket Kurir Antar-Pulau** |

Konten pasca-tamat tetap bebas dimainkan (`10/10` lentera, `15/15` artefak museum, Kasus Detektif, Teleskop 5 kawasan, `12` prestasi, `5` aksesori).

## 3. Pipeline Audio (Offline Pre-baked)

- Rekaman suara dibuat **sekali secara lokal** memakai [debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio) mengikuti [VOICESTUDIO-SCRIPT.md](file:///C:/projects/sapa-asia/docs/VOICESTUDIO-SCRIPT.md).
- Dikonversi via `ffmpeg` menjadi `.mp3` mono `64 kbps` di `landing/media/minigame/voices/` dan didaftarkan di `cutscene-manifest.json`.
- Mesin cutscene [mg-cutscene.mjs](file:///C:/projects/sapa-asia/landing/minigames/mg-cutscene.mjs) otomatis melakukan *auto-ducking* musik latar dan menyesuaikan durasi *shot* ke panjang file audio.
