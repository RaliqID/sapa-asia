# DESIGN.md — Sapa Asia (Editorial Atlas & Tactile Expedition Studio)

## 1. Product Read & Archetype
- **Audience & Stakes:** Pelajar, pelancong budaya, dan juri kompetisi yang menjelajahi 48 negara Asia (geografi, bahasa, etika, dan koleksi paspor 3D). Keputusan utama: mulai ekspedisi nyata di Atlas 3D lalu berlatih bahasa & quest secara konsisten.
- **Primary JTBD:** Mengubah pembelajaran budaya dan bahasa 48 negara Asia menjadi perjalanan ekspedisi yang terasa nyata, jelas langkah berikutnya, dan dapat dipercaya secara sumber.
- **Archetype:** **Editorial Monograph + Tactile Craft Studio** (satu identitas konsisten: buku catatan ekspedisi kertas krem hangat + tinta hijau hutan + kuningan antik; tidak pernah memakai tema SaaS gelap generik atau gradasi ungu-biru).
- **Density:** Spacious pada Landing Page; Balanced Editorial pada Ruang Bahasa, Kalender, Asisten Nara, dan Quest; Focused Canvas pada Atlas 3D & Meja Ekspedisi 3D.
- **Signature Moment:** Relief 3D Benua Asia melayang di atas awan lembut dengan pesawat ekspedisi (Landing) dan kereta Santa dengan langit Pagi/Senja/Malam (Dashboard), dilanjutkan Meja Ekspedisi 3D kayu walnut PBR dan Tiket Ekspedisi cetak-timbul.

## 2. Direction Dials (antislop R-37)
- **Light/Dark Posture:** Light-primary editorial (`#faf5e8` / `#f4f9f6`), dengan Dark Mode Hutan Malam (`#0c1b16` / `#142821`) penuh WCAG AA di Dashboard.
- **Warmth:** Warm parchment & antique brass berimbang dengan forest emerald yang tenang.
- **Contrast Tier:** Editorial crisp (teks normal >= 4.5:1, teks besar/ikon >= 3.0:1 di Terang & Gelap).
- **Radius Strategy:** Balanced editorial (`8px–12px` tombol & kontrol, `16px–20px` lembar/bentangan buku utama, `999px` hanya untuk pill status ringkas).
- **Motion Personality:** Editorial calm (`160ms–240ms`, properti composited `transform`/`opacity` saja, tunduk `prefers-reduced-motion`).

## 3. Typography
- **Display / Headings:** `Instrument Serif` (tracking `-0.02em`, line-height `0.98–1.12`).
- **Body / UI:** `DM Sans` (`14px–16px`, line-height `1.5–1.6`, batas lebar bacaan `<= 65ch`).
- **Numbers / Metadata:** `DM Sans` dengan `font-variant-numeric: tabular-nums`.

## 4. Verified Palette (2 Core + Neutral Paper + 1 Accent)
- **Forest Ink (Core 1):** `#122922` (Light ink / Dark CTA surface) · `#17342b` (Primary CTA)
- **Warm Parchment (Neutral Canvas):** `#faf5e8` (Paper) · `#f2ead8` (Soft vellum) · `#f4f9f6` (Sky mist)
- **Night Forest (Dark Canvas):** `#0c1b16` (Page) · `#142821` (Sheet) · `#eef3ef` (Primary ink) · `#b6cbc1` (Muted ink)
- **Antique Brass (Single Brand Accent):** `#8a5409` (Light ink >= 5.6:1 on paper) · `#eab354` / `#f3c67c` (Dark accent & physical brass highlight >= 9.5:1 on dark forest)
- **Semantic Status:** Emerald `#1b6f50` (lulus/selesai) · Crimson `#b9382c` (salah/hati)

## 5. Layout Rhythm & Surface Contract
- **No Nested Boxes:** Maksimal 1 lapis kontainer (lembar buku/tiket); gunakan spasi, tipografi serif/sans, dan garis hairline `1px` alih-alih kartu bersarang.
- **Zero Placebo Controls:** Setiap tombol, angka, dan indikator harus terhubung ke aksi atau data nyata (tanpa timer hiasan atau metrik fiktif).
- **Mandatory 4 States:** Loading (eksplisit), Empty (alasan + 1 aksi pengisi), Error (pesan jelas + coba lagi), Success/Partial.

## 6. Hard Anti-Slop Locks (antislop v4.1.4)
- Nol gradasi ungu-biru/cyan atau glow orb dekoratif (R-01).
- Nol em-dash pada teks UI (R-02); nol emoji sebagai ikon UI, gunakan SVG relevan (R-04).
- Nol kontrol placebo (R-26); nol `transition: all` (R-19).
- Gerbang mekanis wajib: `uislop_scan` strict `0/100`, `aislop_scan` `0` error non-minigame, WCAG AA `0` gagal di `375/768/1280/1440` Terang & Gelap.
