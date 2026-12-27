# PROFILE-PANEL-DESIGN.md: Blueprint Panel Profil Negara (Atlas 3D)

Status: draft siap-implementasi. Sumber: `DESIGN.md`, `landing/dashboard-app.mjs`, `landing/dashboard.css`, `landing/asia-facts.mjs`, `landing/expedition-data.mjs`, `assets/profiles/*.json`, `dist/landing/profile/{data,basics}/*.json`.
Ruang lingkup: inspector kanan Dashboard -> Atlas 3D (`#atlas-inspector`), mode negara terpilih, 48 negara setara. Tidak mengubah backend, auth, atau data editorial.

---

## 1. Prinsip Desain (turunan `DESIGN.md` + antislop v4.1.4)

Design Read tetap: Light Botanical Cartographic Editorial, ENERGY 2 / RHYTHM 3 / MOTION 3 (`DESIGN.md:5-7`). Panel adalah "lembar dossier ekspedisi Nara": padat, editorial, dipercaya, bukan tumpukan kartu.

| Aspek | Keputusan | Alasan (R-31) |
| --- | --- | --- |
| Palet | 3 inti + 1 aksen: tinta `#12261f`, forest `#143027`, kertas `#faf4e4`, aksen amber `#ebad54`/`#eab354` | `DESIGN.md:19-27`; panel putih `#ffffff` + hairline `--line`/`--line-strong`, bukan glass |
| Kertas | Hanya blok Frasa harian memakai `#faf4e4` (paper slot) | Kertas = objek "catatan lapangan"; satu elemen kertas di panel putih = titik fokus |
| Amber | Hanya: indikator tab aktif, CTA utama, tahap aktif, outline fokus (global, `dashboard.css:83-86`) | Batas dosis R-13: 1-2 momen; bukan badge neon |
| Glass | Nol di panel | `DESIGN.md:43`: glass dibatasi 1 elemen (`.site-header`). Panel `#ffffff` solid, hapus `rgb(255 255 255 / .97)` (`dashboard.css:1168`) |
| Shadow | Satu shadow `--shadow-lg` di kartu panel saja (floating over canvas) | `DESIGN.md:42`; blok dalam pakai border |
| Radius | Panel 16px (`--radius`), frasa/tab/kuis 14px, tombol/input 10px, chip/ikon 8px. Pill 999px hanya chip tetangga + pill progress | `DESIGN.md:37-41`, R-11 |
| Tipografi | Instrument Serif: judul negara 38/32px + judul panel cerita 17px. DM Sans 13-14px body, 10.5px label, uppercase mikro hanya untuk metadata fakta | `DESIGN.md:31-33`; angka pakai `font-variant-numeric: tabular-nums` |
| Ikon | SVG inline stroke 1.8-2px `currentColor`, 16/18px (`aria-hidden="true"`) | R-04: tanpa emoji, tanpa icon font |
| Gradient | Hanya 1: scrim foto hero `linear-gradient(180deg, transparent 45%, rgb(14 31 25 / .74) 100%)` | R-01: fungsi keterbacaan judul di atas foto; tidak ada gradient ungu-biru, tidak ada radial glow |
| Motion | 120-260ms, hanya `transform`/`opacity`/`background-color`/`border-color`; tanpa `transition: all`; `prefers-reduced-motion` mematikan semua | R-19, `DESIGN.md:44`, global reduce `dashboard.css:2613-2619` |
| Kontras | Semua pasangan teks/ikon diuji `contrast-check.py` (lihat tabel §9) | R-25 |
| 48 negara setara | Tiap blok punya isi untuk 48 negara; progres hanya jujur untuk 3 negara ekspedisi, sisanya diberi 4 topik Dasar | Data nyata di §10.4 |

Hal yang dilarang di panel: emoji sebagai ikon, `<details>` tertutup untuk foto, `div`/`span` klikabel, tombol/link placebo (R-26), `transition: all`, angka dekoratif 01/02 raksasa, badge pill bertumpuk di atas foto, spacer kosong.

---

## 2. Audit Kode Saat Ini (bukti `path:baris`)

Temuan "sempit, statis, boros ruang":

| # | Temuan | Bukti |
| --- | --- | --- |
| 1 | Panel terbuka hanya 388px, lebih sempit dari dock idle 432px | `landing/dashboard.css:1001`, `landing/dashboard.css:1011` |
| 2 | Foto hero 228px memakan 30% tinggi kartu, ditumpuk 3 pill (region, visit, close) | `landing/dashboard-app.mjs:991-997`, `landing/dashboard.css:1174-1180` |
| 3 | Tombol "Baca Dasar" besar berdiri sendiri di atas, lalu 3 CTA besar bertumpuk di bawah (total 4 tombol sejajar) | `landing/dashboard-app.mjs:1019`, `landing/dashboard-app.mjs:1059-1069`, `landing/dashboard.css:1430-1434` |
| 4 | 4 langkah misi cuma `span` statis, tidak bisa diklik; hanya muncul untuk 3 negara ekspedisi (`progress` dinormalisasi hanya dari `expeditionCountries` = JPN/IDN/KOR) | `landing/dashboard-app.mjs:1028-1035`, `landing/dashboard-app.mjs:136-150`, `landing/dashboard-app.mjs:949`, `landing/expedition-data.mjs` (JPN, IDN, KOR) |
| 5 | 4 foto terkubur di `<details>` tertutup, panel kosong secara visual | `landing/dashboard-app.mjs:1041-1050`, `landing/dashboard.css:3515-3552` |
| 6 | Tidak ada blok frasa/audio/salin walau listener `#insp-speak-btn` dan `#insp-save-phrase` sudah ada; variabel `saved` dihitung tapi tak dipakai | `landing/dashboard-app.mjs:979`, `landing/dashboard-app.mjs:1090-1092`, `landing/dashboard-app.mjs:1096-1105` |
| 7 | Loading menimpa seluruh isi dengan teks "Memuat profil X…" (panel kosong sesaat) | `landing/dashboard-app.mjs:952-958` |
| 8 | Fakta hanya 2 pill (Ibu Kota, Bahasa) yang dipotong ellipsis; mata uang, kawasan, lokasi cerita tidak tampil walau data tersedia | `landing/dashboard-app.mjs:977-978`, `landing/dashboard-app.mjs:1021-1026`, `landing/dashboard.css:1311-1313`; data ada di `dist/landing/profile/basics/JPN.json` (`facts` 3 item, `location`) |
| 9 | Mobile ≤900px: inspector dipindah ke flow bawah peta (`position: relative`), jadi tidak ada sheet; lebar `width:100%` + padding 10/14 | `landing/dashboard.css:2569-2577`, `landing/dashboard.css:2486-2522` |
| 10 | `width: min(388px, calc(100vw - 36px))` + `right:18px` tidak overflow, tapi di 901-1024px sisa peta tinggal ~490px; tidak ada breakpoint antara | `landing/dashboard.css:996-1013` |
| 11 | `prefs.guidance === 'guided'` menambah 1 baris "Saran Nara" di tengah | `landing/dashboard-app.mjs:1038-1040` |
| 12 | `.inspector-card` `overflow-y:auto` di kartu, jadi header tidak sticky | `landing/dashboard.css:1162-1172` |
| 13 | `atlas` tetap tersembunyi di clean view | `landing/dashboard.css:778-783` |

Data yang SUDAH ada dan bisa dipakai tanpa field baru:

- `ASIA_FACTS[ID]`: `capital, language, script, reading, meaning, lang, summary, etiquette, neighbors` untuk 48 negara (kunci lengkap 48/48; diverifikasi via node: 0 fakta tidak lengkap). `landing/asia-facts.mjs:2-3`, contoh `landing/asia-facts.mjs:3-14`.
- `getCountryPhoto(id)` untuk 48 negara (`landing/asia-facts.mjs:548-553`, 36 file `landing/media/countries/*.webp` + 12 foto lokal, 0 kosong).
- `FEATURED_LAB[ID]` untuk 6 negara: `id, name, region, city, coords, pinOffset, photo, script, reading, meaning, lang, etiquette` (`landing/dashboard-app.mjs:34-127`).
- `cardData` dari `/landing/profile/data/{ID}.json`: `id, summary, photo{src,width,height,alt,caption,author,sourceUrl,license,licenseUrl,modification}, photos[4]{..., chapter?}, complete`. 48 file, 48 `complete:true`, min 4 foto; 87 foto tanpa `chapter`.
- `basicsData` dari `/landing/profile/basics/{ID}.json`: `version,id,name,region,profileHref,summary,photo,subjects[4],complete,revision`. `subjects`: `geografi{facts[3: Ibu kota/Bahasa/Mata uang + sourceUrl]}`, `tempat{title,body,source{name,url},photo,location{name,coordinates,sourceUrl,sourceName}}`, `budaya{title,body,source,photo}`, `frasa{title,body,source,phrase{script,reading,meaning,lang,readingLang}}`. 48 file, 48 `complete:true`.
- `entry` (hanya 3 negara): `journal, training, dialogue, mission, missionStep, stamped` (`landing/dashboard-app.mjs:136-150`), `STAGES` (`landing/dashboard-app.mjs:21-27`), `firstUnfinishedStage` (`landing/dashboard-app.mjs:173-179`).
- `extras.visitedCountries`, `extras.savedPhrases` (`landing/dashboard-app.mjs:288-302`).
- `cat`: `id, name, region, labelCoordinates [lng,lat]` (`landing/dashboard-app.mjs:980-985`), `state.catalog` 48.
- `setView('desk',{countryId, stageId})` (`landing/dashboard-app.mjs:2354-2386`), `setView('basics',{mapId})` (`landing/dashboard-app.mjs:1088`), `setView('discover',{mapId})` -> `starter.open` (`landing/dashboard-app.mjs:2439`), `openDiscover` (`landing/dashboard-app.mjs:2315-2317`), `speak` (`landing/dashboard-app.mjs:493-495`), `speakPhrase` menambah class `is-speaking` (`landing/dashboard-app.mjs:261-286`), `persistExtras` (`landing/dashboard-app.mjs:486`).

---

## 3. Information Architecture Panel (mode negara terpilih)

Urutan blok, atas ke bawah. Semua blok selalu berisi data nyata (minimal 1 baris teks atau 1 kontrol fungsional).

```
#atlas-inspector.atlas-inspector.is-country-open
└─ .inspector-card.pf-card[data-pf-state]
   ├─ header.pf-rail              (sticky, 48px)
   ├─ .pf-progressline            (2px, aria progressbar)
   ├─ .pf-scroll                  (satu-satunya area scroll)
   │  ├─ 1 .pf-hero (+ .pf-caption)
   │  ├─ 2 p.pf-lead
   │  ├─ 3 dl.pf-facts
   │  ├─ 4 section.pf-phrase
   │  ├─ 5 section.pf-tabs (Tempat | Budaya | Etika)
   │  ├─ 6 section.pf-gallery
   │  ├─ 7 section.pf-quiz
   │  ├─ 8 section.pf-steps
   │  └─ 9 section.pf-neighbors
   └─ footer.pf-foot              (sticky, 56px + safe-area)
```

### Blok 0: Rail (sticky atas)
- Kiri: tombol ikon panah-kiri 36px desktop / 44px mobile, `id="insp-close-btn"`, `aria-label="Tutup profil Jepang dan kembali ke peta"` (id dipertahankan dari `landing/dashboard-app.mjs:1086`).
- Tengah: breadcrumb `Atlas / Asia Timur / Jepang` ukuran 11.5px, `--ink-muted`, item terakhir `<strong aria-current="true">` `--ink`. Region diambil dari `cat.region`.
- Kanan: `3/48` (`visitedCount/totalAtlas`, `landing/dashboard-app.mjs:967-968`) 11.5px tabular; tooltip/title "Negara yang sudah kamu buka di atlas".
- Rail `position: sticky; top: 0; z-index: 3; background: #fff; border-bottom: 1px solid var(--line)`.
- Baris 2px `.pf-progressline` (`role="progressbar"` `aria-valuemin="1" aria-valuemax="48" aria-valuenow="3"`, `aria-label="Negara yang sudah dikunjungi"`), fill `width: calc(var(--pf-fill) )` dari visited/total, warna `--brass` di track `--line` (non-teks kontras `--brass` di `#fff` = 2.02? -> pakai `--accent` `#143027` di track `#dbe4df`, cek §9).
- Menghapus 3 pill di atas foto (`landing/dashboard-app.mjs:994-996`) dan memindahkan informasinya ke sini.

### Blok 1: Hero foto + caption strip
- `.pf-hero`: `<figure>` tinggi 176px desktop (160px di 901-1180, 150px mobile), `margin:0`.
- `<img>` `width/height` dari `cardData.photo` (fallback foto sinkron `getCountryPhoto`), `decoding="async"`, `fetchpriority="high"`; `object-fit: cover`.
- Scrim bawah 1 gradient (alasan: judul putih harus AA di atas foto apapun).
- Overlay kiri-bawah: `<h1 class="inspector-title pf-title" tabindex="-1">Jepang</h1>` (38px desktop, 32px mobile, Instrument Serif, putih `#ffffff`; 12.9:1 di `#132a22`), di bawahnya koordinat 11.5px tabular `36.2° LU · 138.4° BT` (formula `landing/dashboard-app.mjs:980-982`) warna `#e4efe9` (12.9:1 di `#132a22`).
- Tanpa foto: pakai `.inspector-plate` yang sudah ada (`landing/dashboard.css:1241-1284`, silhouette dari `world3D.getCountrySilhouette`, `landing/dashboard-app.mjs:972`) + judul overlay yang sama.
- `.pf-caption` (strip putih di bawah foto, padding 6px 16px 8px, border-bottom 1px `--line`):
  - baris 1: `cardData.photo.caption` 12px/700 `--ink` (1-2 baris);
  - baris 2: `Foto <a href=sourceUrl>Author</a> · <a href=licenseUrl>Lisensi</a> · modification` 11px `--ink-muted`. Atribusi selalu terlihat (bukan toggle), sesuai `COUNTRY-PROFILE-PLAN.md:20`.
- Jika `photoSrc` tidak ada dan silhouette tidak ada: `.pf-hero` jadi plate polos dengan inisial ISO (`countryId`) dan tetap ada judul. Tidak pernah kosong.

### Blok 2: Lead
- `p.pf-lead` = `cardData.summary || fact.summary || "${name} berada di kawasan ${region}."` (`landing/dashboard-app.mjs:974-975`), 14px/1.5, `--ink-2`, margin 10px 16px 0.
- Guided mode: tambahkan `<p class="pf-nara" id="insp-nara-guidance">` 1 baris di bawah lead, hanya saat `prefs.guidance === 'guided'` (`landing/dashboard-app.mjs:1038-1040`), ikon Nara 18px + teks 11.5px; mempertahankan id lama.

### Blok 3: Strip identitas (4 fakta)
- `dl.pf-facts` grid 4 kolom (2 kolom di ≤520px), margin 10px 16px 0, border 1px `--line`, radius 10px, overflow hidden.
- Sel: `Ibu kota` (`fact.capital`), `Bahasa` (`fact.language`), `Mata uang` (dari `basics.subjects.geografi.facts[2].value`, label dicari `Mata uang`), `Kawasan` (`cat.region`).
- `dt` 10px/700 uppercase tracking .06em `--ink-muted`; `dd` 13px/700 `--ink` wrap 2 baris (hapus ellipsis `landing/dashboard.css:1311-1313`), padding 7px 10px, divider kiri 1px `--line` antar sel.
- Footer strip: link sumber fakta 11px `Sumber: japan.go.jp ↗` (dari `facts[0].sourceUrl`, host di-parse) bila URL valid. Bukan link placebo: `target="_blank" rel="noopener noreferrer"`.
- Nilai kosong (fakta tidak tersedia): tampilkan `-` dengan `aria-label="Belum tersedia"`, jangan hapus sel (grid tetap rapat).

### Blok 4: Kartu Frasa harian (satu-satunya kertas)
- `section.pf-phrase` bg `#faf4e4`, border 1px `#e3d7ba`, radius 14px, padding 12px 14px, margin 12px 16px 0.
- Header: kicker `Frasa harian` 10.5px/700 uppercase `#824b0e` (amber-ink di kertas, 6.46:1), kanan: nama bahasa 10.5px `--ink-2` (dari `basics.frasa.phrase.lang` atau `fact.lang`).
- Script: 26px/1.25 DM Sans 600, `lang` + `dir="auto"` dari `phrase.lang`; fallback `fact.script`.
- Reading: 13px `--ink-2`, `lang="ja-Latn"` dari `readingLang`; tampilkan hanya jika beda dari script.
- Meaning + note: `"Permisi"` 13px/600 `--ink` + `phrase.note` (bila ada, dari basics frasa `phrase.note`; saat ini hanya frasa ekspedisi punya `phraseNote`, `landing/expedition-data.mjs` journal). Fallback `fact.meaning`.
- Aksi (satu baris, gap 6px):
  - `#insp-speak-btn` (`.pf-btn.pf-btn--solid`, ikon speaker + "Dengar", min-height 40/44, `aria-label="Dengarkan frasa Jepang"`), memanggil `speak(script, lang, button)` (`landing/dashboard-app.mjs:493-495`), state `.is-speaking` sudah diatur `speakPhrase` (`landing/dashboard-app.mjs:277-281`).
  - `#insp-copy-phrase` (ikon salin + "Salin", `aria-label="Salin frasa Jepang beserta artinya"`), `navigator.clipboard.writeText("${script} (${reading}) = ${meaning}")`, label berubah "Tersalin" 1600ms, live region.
  - `#insp-save-phrase` (ikon bookmark + "Simpan", `aria-pressed`, min-width 96px agar label "Tersimpan" tidak menggeser layout), memakai handler lama `landing/dashboard-app.mjs:1096-1105` + `saved = extras.savedPhrases.includes(countryId)` (`landing/dashboard-app.mjs:979`).
- Jika script kosong untuk suatu negara: blok diganti 1 baris jujur "Frasa belum tersedia untuk negara ini" + link ke profil (bukan kartu kosong). (Data saat ini: 48/48 punya `script` dan `reading` di `ASIA_FACTS`.)

### Blok 5: Tab cerita (Tempat | Budaya | Etika)
- `role="tablist"` horizontal, 3 tab (Frasa sudah punya kartu sendiri), tab aktif: teks `--ink` + bar bawah 2px inset `--brass`; tab nonaktif `--ink-muted`; tinggi 40px desktop / 44px mobile; roving tabindex + ArrowLeft/Right/Home/End.
- Panel Tempat: `basics.subjects[tempat]` -> `title` 17px Instrument Serif, `body` 13px/1.55 `--ink-2`, foto chapter `tempat` (figure 16:9, caption + author), baris lokasi cerita `Titik cerita: Kaminarimon, Asakusa · 35.71° LU, 139.80° BT` dengan link `sourceUrl` (`location`), lalu `Sumber: <source.name> ↗` (`source.url`).
- Panel Budaya: `basics.subjects[budaya]` (title, body, photo chapter `budaya`, source).
- Panel Etika: `etiquette` (`lab.etiquette || fact.etiquette`, `landing/dashboard-app.mjs:976`) 13px/1.5 di atas kertas? Tidak: teks biasa dengan border kiri 2px `--brass` + padding-left 10px, kicker `Etika lokal`. Plus `location` tetap di tab Tempat.
- Tab tidak punya data: panel menampilkan `.pf-missing` 1 baris "Cerita <label> belum tersedia untuk negara ini." + link "Buka profil lengkap ↗". Tab tetap bisa dipilih.
- Key: `data-pf-tab="tempat|budaya|etika"`, panel id `pf-panel-<id>`, `aria-labelledby="pf-tab-<id>"`.

### Blok 6: Galeri foto terlihat (horizontal, bukan `<details>`)
- Header: `Catatan foto` (17px Instrument Serif? pakai `pf-section-title` 13px/700 uppercase? lihat §10.3: `.pf-section-title` = 12px/700 `--ink` uppercase tracking .04em) + hitungan `4 foto`; kanan tombol panah `<` `>` 32px desktop / 44px mobile (`aria-label="Foto sebelumnya/berikutnya"`) yang men-scroll track 1 kartu; disembunyikan jika `photos.length < 2`.
- `ul.pf-gallery-track`: `display:flex; gap:8px; overflow-x:auto; scroll-snap-type:x mandatory; scroll-padding-inline:16px; padding:0 16px 4px; margin:0 -16px; scrollbar-width: none` (WebKit hide). `tabindex="0"`, `aria-label="Galeri foto Jepang, 4 foto. Geser atau pakai panah untuk melihat semua."`.
- Tiap `li.pf-shot` `flex: 0 0 clamp(168px, 46%, 220px)`; `figure` margin 0; `img` aspect-ratio 3/2, `width/height` dari `photo.width/height` (fallback 960/640), `loading="lazy"`, `decoding="async"`, radius 8px, border 1px `--line`.
- Caption 11.5px/1.3 600 `--ink` (2 baris, `line-clamp: 2` + `title` attr untuk teks penuh); credit 10.5px `--ink-muted` -> `<a href=sourceUrl>Author</a> · <a href=licenseUrl>License</a>`.
- Sumber: `cardData.photos` (`landing/dashboard-app.mjs:986`, `1043-1049`), 4 foto per negara, `COUNTRY-PROFILE-PLAN.md:20`.
- Loading: 4 skeleton card. Foto gagal muat (`error` event): ganti `<img>` dengan placeholder `.pf-shot-fallback` (ikon gambar + alt 1 baris), tidak pecah layout.

### Blok 7: Kuis mini (1 pertanyaan, interaktif)
- Kartu `--surface-raised` `#f4f8f6`, border `--line`, radius 14px, padding 12px 14px.
- Pertanyaan deterministik: `Di kawasan mana ${cat.name} berada?` Opsi = `cat.region` + 2 region lain dari `REGIONS` (`landing/dashboard-app.mjs:29`) dengan rotasi seed ala `buildCountryStarter` (`landing/dashboard-country-starter.mjs:50-51,55-67`).
- Opsi `.pf-opt` flex-wrap chips (bukan grid kolom agar 3 opsi tidak menyisakan lubang), min-height 40/44px, `aria-pressed="false"`.
- Saat pilih: kunci semua opsi, opsi benar `data-result="correct"` (bg `--mint-bg`, border `--mint-border`, teks `--mint`), opsi salah yang dipilih `data-result="wrong"` (bg `--danger-bg`, teks `--danger`), lalu umpan balik di `p.pf-quiz-feedback[role="status"][aria-live="polite"]`:
  - benar: `Tepat. Jepang berada di Asia Timur menurut klasifikasi wilayah PBB.` + link sumber `unstats.un.org/unsd/methodology/m49/` (sama dengan `landing/dashboard-country-starter.mjs:63-66`);
  - salah: `Belum tepat. Jepang berada di Asia Timur.`
- Tombol teks `#pf-quiz-retry` "Coba lagi" (reset) + `#pf-quiz-more` "Uji 2 putaran lagi di Tantangan Negara →" -> `setView('discover',{mapId: countryId})` (starter 2 putaran: kawasan + cocokkan foto, `landing/dashboard-country-starter.mjs:69-81`).
- State jawaban disimpan di `pfUi.quiz[countryId]` (modul) supaya tidak hilang saat re-render.

### Blok 8: Jalur belajar 4 tahap (interaktif)
- Header `Jalur belajar` + kanan status: mode misi `2/4 tahap`, mode Dasar `4 topik bacaan`.
- `ol.pf-step-list` grid 4 kolom (gap 6px), tiap `li > button.pf-step` 56px: angka kecil 10px tabular, label 11px/700, ikon centang 14px di kanan-atas jika selesai.
- Mode misi (`entry` ada, hanya JPN/IDN/KOR): label `Dengar, Susun, Dialog, Rute` dari `STAGES` (`landing/dashboard-app.mjs:21-27`); status `entry.journal/training/dialogue/mission` (`landing/dashboard-app.mjs:136-150` + `949`); tahap aktif = `firstUnfinishedStage(entry)` (`landing/dashboard-app.mjs:173-179`); klik -> `setView('desk', { countryId, stageId, focus: true })` dengan `stageId` `listen|build|dialogue|route` (`landing/dashboard-app.mjs:2354-2386`). `aria-label="Tahap 1 Dengar, selesai. Buka di Meja Ekspedisi"`.
- Mode Dasar (45 negara lain): label `Geografi, Tempat, Budaya, Frasa` (4 subjek basics); klik -> `setView('basics', { mapId: countryId, focus: true })` (lalu anchor topik; ekstensi kecil opsional `basics.open(id,{topic})` karena topik sudah punya id `basics-<topic>`, `landing/dashboard-basics.mjs:196-200`). Tidak ada centang palsu: kotak tanpa isi (netral), status jujur `4 topik bacaan` + `Profil lengkap` / `Profil parsial` dari `basics.complete`.
- Tidak boleh menampilkan 4 tahap misi untuk negara non-ekspedisi (akan jadi kontrol placebo, R-26).

### Blok 9: Negara tetangga
- Label `Jelajah sekitar`, chip `.neighbor-chip` (class lama dipertahankan + `pf-chip`), 3 tetangga dari `fact.neighbors` yang ada di katalog (`landing/dashboard-app.mjs:983-985`), `data-jump-neighbor`. Tambah panah SVG 12px. Jika kosong: sembunyikan blok (jangan render label tanpa isi).

### Blok 10: Footer aksi (sticky bawah, satu baris)
- `footer.pf-foot`: sticky bottom, background `#fff`, border-top 1px `--line`, padding 8px 16px calc(8px + env(safe-area-inset-bottom)), display grid `grid-template-columns: minmax(0,1fr) auto auto; gap: 8px; align-items: center`.
- Primary `#insp-read-basics` `.cta-primary.pf-primary` "Baca Dasar" (flex 1, min-height 44px, radius 10px, bg `--accent` `#143027`, teks `#ffffff` 14.17:1). Id dan `setView('basics',{mapId,focus:true})` lama dipertahankan (`landing/dashboard-app.mjs:1087-1088`).
- Sekunder ikon 44x44:
  - ekspedisi: `#insp-open-desk` ikon meja, `aria-label="Buka Meja Ekspedisi Jepang"` (handler lama `landing/dashboard-app.mjs:1093-1095`);
  - non-ekspedisi: `#insp-play-country` ikon kuis, `aria-label="Buka Tantangan Negara Jepang"` (`openDiscover`, `landing/dashboard-app.mjs:2315-2317`, `1089`).
- Link `a.pf-icon-link` href `/profil/<slug>` (`landing/dashboard-app.mjs:950`), ikon panah-luar, `aria-label="Buka profil lengkap Jepang"`.
- Menghapus 3 tombol besar bertumpuk (`landing/dashboard-app.mjs:1059-1069`) dan tombol "Baca Dasar" tengah (`landing/dashboard-app.mjs:1019`).

---

## 4. Aturan Anti-Ruang-Kosong

1. Satu nilai jarak antar blok: `margin-top: 12px`. Di dalam blok: 6, 8, atau 10px. Satu-satunya 16px: margin bawah blok terakhir (neighbors) sebelum footer.
2. Padding horizontal panel selalu 16px via `margin-inline: 16px` pada blok; blok tidak punya padding horizontal sendiri (kecuali kartu ber-bg: frasa, kuis).
3. Tidak ada `min-height` dekoratif, tidak ada `<div class="spacer">`, tidak ada blok yang dirender jika datanya kosong kecuali punya pesan `.pf-missing` 1 baris yang berguna.
4. Padding kartu dalam: 12px 14px (bukan 24-32px). Panel padding total 0; ruang napas datang dari hairline dan ritme 10/12px.
5. Tinggi blok mengikuti konten. Foto hero satu-satunya elemen bertinggi tetap (176px) karena butuh bidang gambar.
6. Sisa ruang di bawah konten saat layar sangat tinggi: `.pf-scroll { display:flex; flex-direction:column }` + blok terakhir `margin-bottom: 16px`; footer tetap menempel bawah kartu. Dilarang mengisi sisa dengan dekorasi.
7. Loading skeleton memakai ukuran blok final (tidak ada lonjakan layout / CLS).
8. Target kerapatan: pada 1440x900, area scroll panel 692px harus memuat hero + caption + lead + fakta + frasa + awal tab tanpa scroll (target ≤ 520px tinggi kumulatif).

---

## 5. Interaksi, State Kontrol, dan A11y

### 5.1 Matriks state per kontrol

| Kontrol | Default | Hover | Focus-visible | Pressed/aktif | Disabled | Loading |
| --- | --- | --- | --- | --- | --- | --- |
| Rail back (`#insp-close-btn`) | bg transparan, ikon `--ink` | bg `--surface-hover` | outline global `--brass` 2px offset 2 | bg `--surface-hover`, ikon `--ink-2` | tidak ada | tetap aktif |
| Tab (`.pf-tab`) | teks `--ink-muted`, border-bawah transparan | teks `--ink`, bg `--surface-raised` | outline global | `aria-selected="true"`: teks `--ink`, inset 0 -2px 0 `--brass` | tidak ada | tab dirender dari data sinkron, tidak pernah loading |
| Tombol frasa `.pf-btn` | border `--line-strong`, bg `#fff`, teks `--ink` | border `--ink-2`, bg `--surface-raised` | outline global | `:active` `transform: translate3d(0,1px,0)`; `[aria-pressed="true"]` bg `--brass-soft`, border `--brass-border`, teks `--brass-text` | `opacity .42` + `cursor:not-allowed` (dipakai bila script tidak ada; kontrol diganti `.pf-missing`, tidak ada tombol mati) | label "Memutar..." + `.is-speaking` (dari `speakPhrase`, `landing/dashboard-app.mjs:277-281`), ikon gelombang beranimasi opacity |
| Chips opsi kuis `.pf-opt` | border `--line-strong`, bg `#fff` | border `--accent`, bg `--surface-raised` | outline global | `[data-result="correct"]` mint; `[data-result="wrong"]` danger; opsi lain `[disabled]` | `[disabled]` `opacity:.6` setelah dijawab | tidak ada |
| Tahap `.pf-step` | bg `--surface-raised`, border `--line` | border `--ink-2` | outline global | `.is-done` bg `--mint-bg` teks `--mint` ikon centang; `.is-current` bg `#fff` border 1.5px `--accent` + label `Lanjutkan` | tidak ada | tidak ada |
| Chip tetangga `.neighbor-chip` | border `--line-strong`, bg `#fff` | bg `--accent`, teks `#fff` (sudah ada `landing/dashboard.css:1369-1373`) | outline global | `:active` translateY(1px) | tidak ada | tidak ada |
| Primary `.cta-primary` | bg `--accent`, teks `#fff` | bg `--accent-hover` | outline global | translateY(1px), bg `--accent-hover` | `opacity .42` | tidak ada |
| Galeri panah `.pf-icon-btn` | border `--line-strong`, bg `#fff` | border `--accent` | outline global | translateY(1px) | `disabled` saat sudah di ujung scroll | disembunyikan jika `photos.length < 2` |
| Link sumber/credit | `--ink-muted` underline offset .17em | `--ink` underline | outline global | `:active` `--ink-2` | tidak ada | tidak ada |

### 5.2 Perilaku
- **Ganti negara**: `selectMapCountry(id)` (`landing/dashboard-app.mjs:658-676`) memanggil render; panel reset `scrollTop = 0`, `data-pf-state="loading"`, shell langsung berisi data sinkron (foto via `getCountryPhoto`, judul, koordinat, 4 fakta dari `ASIA_FACTS`).
- **Tutup**: tombol rail / Escape saat fokus di dalam panel -> `selectMapCountry(null)`; fokus dikembalikan ke elemen pemicu yang disimpan sebelum panel dibuka, fallback ke pill region aktif di `#atlas-region-bar`.
- **Audio**: klik `#insp-speak-btn` -> `speak(script, lang, btn)`; saat `is-speaking` ada, `aria-label` menjadi "Sedang memutar frasa Jepang"; selesai/timeout 2.8s (existing) kembali normal. Tidak ada audio file; SpeechSynthesis (`landing/dashboard-app.mjs:261-286`), jadi tidak ada state loading jaringan.
- **Salin**: `navigator.clipboard.writeText` dibungkus try/catch; gagal -> label "Gagal menyalin" + pesan di live region (tidak diam). Sukses -> label "Tersalin" + live region "Frasa disalin ke papan klip".
- **Simpan frasa**: toggle `extras.savedPhrases` + `persistExtras()` + `renderTopStats()` (handler lama, `landing/dashboard-app.mjs:1096-1105`); state visual `aria-pressed` + ikon bookmark terisi.
- **Tab**: klik atau ArrowLeft/ArrowRight/Home/End; panel lama `hidden`, tab baru `aria-selected="true"` + `tabindex=0`; fokus tetap di tab.
- **Kuis**: klik opsi -> nilai + umpan balik; "Coba lagi" reset; "Uji 2 putaran lagi" -> `setView('discover',{mapId})`.
- **Tahap**: klik -> `desk` (misi) atau `basics` (Dasar). Fokus pindah ke view tujuan lewat `setView(..., {focus:true})`.
- **Tetangga**: klik -> `selectMapCountry(nid)` (handler lama `landing/dashboard-app.mjs:1106-1108`); jika negara tujuan punya data, panel di-update in-place.

### 5.3 A11y wajib
- `<aside id="atlas-inspector" aria-label="Panel misi dan negara terpilih">` sudah ada (`landing/dashboard.html:105`). Tambah `aria-live="polite"` HANYA pada `#pf-live` (sr-only, `.pf-sr`) untuk pengumuman: negara dipilih, frasa disalin, frasa disimpan, hasil kuis, error dimuat.
- `aria-busy="true"` pada `.pf-scroll` selama fetch; `aria-busy="false"` saat selesai.
- Judul `<h1 tabindex="-1">` (pertahankan pola `landing/dashboard-app.mjs:1015,1113-1117`); heading blok memakai `<h2 class="pf-section-title">` (galeri, kuis, jalur belajar) dan `<h3>` di panel tab.
- Tablist/tab/tabpanel ARIA lengkap + roving tabindex (§10.3 markup).
- Semua target sentuh ≥ 44x44px di ≤900px; ≥ 40px di desktop (tombol frasa 40, primary 44, ikon rail 36 desktop / 44 mobile, tab 40/44, opsi 40/44, tahap 56, chip 34 desktop / 44 mobile).
- `:focus-visible` memakai aturan global `outline: 2px solid var(--brass); outline-offset: 2px` (`landing/dashboard.css:83-86`); pastikan tidak ada `overflow:hidden` yang memotong outline (tab di dalam `.pf-tablist` scrollable: `padding-block: 2px` + `outline-offset: -2px` untuk tab saja bila terpotong).
- Urutan DOM = urutan visual; tanpa `tabindex` positif.
- Foto: `alt` dari data (`photo.alt`), dekoratif (scrim, ikon) `aria-hidden="true"`.
- Teks bahasa asing: `lang` dari `phrase.lang`/`phrase.readingLang`/`fact.lang` (nilai contoh: `ja`, `ja-Latn` dari `dist/landing/profile/basics/JPN.json`).
- Hormati `prefers-reduced-motion` dan `prefers-contrast: more` (tambahan: border `--ink-2` saat more).

---

## 6. Spesifikasi Responsif

Breakpoint tambahan: 1600, 1180, 900, 520. Aturan global existing: `@media (max-width: 1080px)` (`landing/dashboard.css:2468`), `@media (max-width: 900px)` (`landing/dashboard.css:2480`), `@media (max-width: 520px)` (`landing/dashboard.css:2599`).

### 6.1 Desktop lebar (≥ 1181px, termasuk 1440)
- `.atlas-inspector.is-country-open` dan default: `top: 16px; right: 18px; bottom: 18px; width: min(480px, calc(100vw - 36px))`; pada ≥1600px `width: 520px`. Hapus `388px` (`landing/dashboard.css:1011`).
- `justify-content: flex-end` (dock idle tetap di kanan-bawah, kartu negara mengisi penuh tinggi).
- `.inspector-card.pf-card`: `display:flex; flex-direction:column; overflow:hidden; max-height:100%; border-radius: var(--radius) (16px); background:#fff; border:1px solid var(--line-strong); box-shadow: var(--shadow-lg)`. `.pf-scroll { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; scrollbar-gutter: stable }`.
- Fokus awal saat negara dipilih: `.inspector-title` (pola lama `landing/dashboard-app.mjs:1113-1117`).

### 6.2 Desktop sedang (901-1180px, termasuk 1024)
- `.atlas-inspector { top: 12px; right: 14px; bottom: 14px; width: min(440px, calc(100vw - 28px)) }`.
- Hero 160px; title 34px; fakta tetap 4 kolom (lebar sel 102px, `dd` wrap 2 baris); galeri shot `flex-basis: 200px`.
- Footer: primary + 2 ikon tetap satu baris (lebar minimum 440 - 32 = 408; primary ~240 + 44 + 44 + gap 16 = 344, aman).

### 6.3 Tablet 768 dan Mobile 375 (≤ 900px): bottom sheet
Perbaikan bug: saat ini inspector `position: relative` di bawah peta (`landing/dashboard.css:2569-2577`) sehingga tidak bisa diakses saat peta penuh. Ganti total blok itu dengan bottom sheet.

- `.atlas-stage`: kanvas memenuhi layar (`min-height: 100svh`); `.atlas-canvas, .atlas-poster { position:absolute; inset:0; height:100%; }` (override `landing/dashboard.css:2502-2515`); `--mobile-atlas-height` dihapus pemakaiannya di inspector.
- `.atlas-inspector` (≤900px):
  ```css
  .atlas-inspector {
    position: fixed; left: 0; right: 0; bottom: 0; top: auto;
    width: 100%; max-width: none; z-index: 34;
    display: flex; flex-direction: column; justify-content: flex-end;
    pointer-events: auto;
  }
  .atlas-inspector.is-country-open { width: 100%; }
  .atlas-inspector .pf-card { border-radius: 20px 20px 0 0; border-bottom: 0; height: 92svh; max-height: 92svh; }
  ```
  Sheet selalu setinggi 92svh; terlihat sebagian lewat `transform: translate3d(0, var(--pf-shift), 0)` pada `.pf-card` (composited, bukan animasi height).
- Detent di `#atlas-inspector[data-sheet="peek|half|full"]`:
  - `peek`: `--pf-shift: calc(100% - 104px - env(safe-area-inset-bottom))`
  - `half`: `--pf-shift: 38%` (terlihat ~57svh)
  - `full`: `--pf-shift: 0`
- `.pf-sheet-head` (hanya tampil ≤900px, 104px total): baris handle (`.pf-sheet-grip` 36x4px radius 999px bg `--line-strong`, center, margin 8px auto 0, `aria-hidden`), lalu baris 56px: judul negara 20px Instrument Serif + region 11.5px `--ink-muted` di kiri, tombol `.pf-sheet-toggle` 44x44 di kanan (ikon chevron naik/turun, `aria-expanded`, `aria-controls="pf-scroll"`, `aria-label="Perbesar panel profil Jepang"`). Klik toggle: peek -> half -> full -> half. Tap area seluruh head juga memanggil toggle.
- Drag opsional fase 2: pointerdown di head, geser >32px atau velocity >0.5px/ms mengganti detent; jangan memblokir scroll `.pf-scroll`.
- Saat `data-sheet="full"` (atau half): `.pf-rail` turun menjadi baris breadcrumb tipis (48px) atau disembunyikan dan digantikan `.pf-sheet-head`; tombol close tetap ada di `.pf-sheet-head` kiri (pakai id berbeda `#pf-sheet-close` dengan `aria-label` sama; `#insp-close-btn` desktop hidden di ≤900). Rekomendasi: di sheet, `.pf-rail` dihapus dari flow (hidden) dan `.pf-sheet-head` memuat close (kiri), judul (tengah), toggle (kanan). Breadcrumb + counter pindah ke baris atas `.pf-rail` yang tersisa? Sederhanakan: `.pf-sheet-head` berisi close 44px, blok judul+`3/48`, toggle 44px. Breadcrumb tidak ditampilkan di sheet.
- `.pf-foot` di sheet: `padding-bottom: calc(8px + env(safe-area-inset-bottom))`, `position: sticky; bottom: 0` (sudah di dalam card flex column, cukup `flex-shrink: 0`).
- `peek`: `.pf-scroll` dan `.pf-foot` tetap ada di DOM, hanya tergeser ke bawah; set `inert` pada `.pf-scroll` + `.pf-foot` saat `data-sheet="peek"` agar tidak bisa difokus keyboard di luar layar.
- 768px: sheet `left: 50%; right: auto; width: min(560px, 100vw); transform: translate3d(-50%, 0, 0)` pada container; radius `20px 20px 0 0`; detent `half` default saat negara dipilih.
- 375px: default detent `half` saat negara dipilih (peta tetap terlihat di atas); `peek` setelah tombol ciut; `full` saat user minta. `100svh` untuk tinggi peta, `92svh` untuk sheet (hindari `100vh` yang tertutup address bar).
- Body scroll: `.dash-shell[data-view="atlas"]` di ≤900 pastikan `overflow: hidden` saat sheet aktif di `half/full`? Tidak: peta adalah `100svh` dan sheet `fixed`, jadi halaman tidak perlu scroll; set `.dash-shell` `height: 100svh; overflow: hidden` di ≤900 untuk view atlas.

### 6.4 Aturan internal ≤ 520px (berlaku juga 375)
- `.pf-facts { grid-template-columns: repeat(2, minmax(0,1fr)) }`; border antar sel memakai `border-top`/`border-left` per sel (hapus border kiri kolom pertama tiap baris).
- `.pf-hero { height: 150px }`; `.pf-title { font-size: 32px }`.
- `.pf-shot { flex-basis: 168px }`.
- `.pf-tablist` tetap 3 kolom sejajar (`display:grid; grid-template-columns: repeat(3, 1fr)`), tab 44px.
- `.pf-step-list` tetap 4 kolom (lebar tiap sel ~80px), label 10.5px, tinggi 58px.
- Semua padding vertikal kartu blok 10px 12px; horizontal panel tetap 14px (bukan 16) agar konten dapat 347px di 375.
- Tidak boleh ada elemen dengan lebar tetap > 100% atau `white-space: nowrap` pada teks panjang; `min-width: 0` di semua grid/flex item.

### 6.5 Sticky header & scroll
- Desktop: rail sticky top 0, footer sticky bottom 0; hanya `.pf-scroll` yang scroll.
- Sheet: `.pf-sheet-head` sticky top 0 di dalam card (di atas `.pf-scroll`), footer tetap di dasar card.
- `scroll-behavior`: hanya `smooth` untuk galeri saat user klik panah dan `prefers-reduced-motion: no-preference`; `scrollIntoView` tab memakai `block:'nearest'`.

---

## 7. State Machine dan 4 State

```
IDLE (mission-mini-dock)
  │ selectMapCountry(id)
  ▼
LOADING (data-pf-state="loading")  ── getCountryCard + getCountryBasics (paralel, cache)
  ├─ keduanya ok, lengkap            ─▶ READY     (data-pf-state="ready")
  ├─ ok tapi ada blok/field kurang   ─▶ PARTIAL   (data-pf-state="partial")
  ├─ card gagal, basics ok           ─▶ PARTIAL   (cerita/foto pakai fallback ASIA_FACTS; blok foto error+retry)
  ├─ basics gagal, card ok           ─▶ PARTIAL   (fakta dari ASIA_FACTS; tab cerita error+retry)
  └─ keduanya gagal                  ─▶ ERROR     (data-pf-state="error")
ERROR/PARTIAL ── Retry (hapus cache negara itu) ─▶ LOADING
READY/PARTIAL/ERROR ── selectMapCountry(null) / Escape ─▶ IDLE (mission-mini-dock)
READY ── pilih negara tetangga ─▶ LOADING (reset scroll, shell sinkron)
ID katalog tidak dikenal ─▶ EMPTY (data-pf-state="empty")
```

### 7.1 Loading (skeleton, bukan teks "Memuat…")
- Render langsung dari data sinkron: rail, breadcrumb, counter, hero (foto `getCountryPhoto` atau plate silhouette), `<h1 class="inspector-title">`, koordinat, lead fallback `ASIA_FACTS.summary`, 4 fakta dari `ASIA_FACTS` (Ibu kota, Bahasa, Kawasan; Mata uang skeleton karena menunggu basics), frasa dari `ASIA_FACTS.script/reading/meaning`, etika dari `ASIA_FACTS.etiquette`, kuis, tahap, tetangga.
- Yang menunggu fetch hanya: `lead` (summary cardData), `Mata uang` + `Titik cerita` + panel tab (basics), galeri foto (cardData).
- Skeleton untuk bagian itu: `.pf-skel` `background: var(--surface-raised)` radius 6px; animasi `@keyframes pf-pulse { 0%,100% { opacity:.5 } 50% { opacity:.9 } }` 1.4s ease-in-out infinite (composited, tanpa gradient shimmer). Ukuran: panel tab 3 baris (100%, 92%, 64% x 12px), galeri 4 kartu 168x112px, fakta mata uang 1 baris 48px.
- `aria-busy="true"` di `.pf-scroll`; `#pf-live` teks "Memuat profil Jepang".
- Tidak ada teks "Memuat profil Jepang…" yang menggantikan seluruh kartu (hapus pola `landing/dashboard-app.mjs:952-958`).

### 7.2 Empty
- Kasus A (katalog belum siap): `cat` tidak ada saat `state.catalogStatus === 'loading'` -> skeleton kartu (hero + lead + 4 fakta) hingga katalog siap, bukan pesan teks.
- Kasus B (ID tak dikenal): `data-pf-state="empty"`, kartu ringkas 160px: ikon peta, judul "Negara tidak ditemukan di atlas", body "ID negara ini tidak ada di katalog 48 negara Asia. Coba pilih dari peta atau pencarian.", tombol primary "Cari negara" (fokus `#global-search-input` / tombol pencarian topbar), secondary "Kembali ke peta".
- Kasus C (blok opsional kosong): `.pf-missing` 1 baris di dalam blok (mis. "Cerita Budaya belum tersedia untuk negara ini. Buka profil lengkap ↗"). Tidak ada kartu kosong.

### 7.3 Error
- `data-pf-state="error"` (kedua fetch gagal): blok `.pf-error` menggantikan area tabs + galeri:
  - judul 13px/700 `--ink`: "Cerita dan foto Jepang gagal dimuat."
  - body 12.5px `--ink-2`: "Periksa koneksi, lalu coba lagi. Data dasar negara ini tetap bisa kamu baca di bawah."
  - tombol `.cta-secondary` `#pf-retry` "Coba lagi" (44px) + link `Profil lengkap Jepang ↗` (href `/profil/<slug>`).
  - Background `--danger-bg`, border `--danger-border`, teks `#b43b2a` (5.16:1) untuk judul.
- Fetch yang gagal sebagian (card ok, basics 404): `data-pf-state="partial"`, tab cerita menampilkan `.pf-error` ringkas ("Materi bacaan belum tersedia" + "Coba lagi" + link profil); fakta memakai `ASIA_FACTS`, tanpa blok Mata uang (skeleton diganti `-`).
- Retry: `state.cardCache.delete(countryId)` (hanya cache sukses; `getCountryCard` sudah tidak menyimpan null, `landing/dashboard-app.mjs:882-892`), `pendingCards.delete(countryId)` jika perlu, lalu `renderAtlasInspector()`; fokus pindah ke `#pf-live` atau tombol retry.
- Tombol "Kembali ke peta" (`#insp-close-btn`) selalu ada di rail, jadi error tidak pernah menjebak.

### 7.4 Partial
- `data-pf-state="partial"` bila: `basics.complete === false` atau `subjects.length < 4` atau foto `photos.length < 4` atau `cardData.complete === false` atau salah satu fetch gagal.
- Tampilkan strip `.pf-partial-note` (1 baris, 11.5px, bg `--brass-soft`, border `--brass-border`, teks `--brass-text`, ikon info) di bawah lead: "Profil ini masih tahap kurasi. Sebagian cerita atau foto belum tersedia." + link profil.
- Blok yang ada tetap dirender penuh; blok yang hilang memakai `.pf-missing`. Tidak menyembunyikan fakta/frasa/kuis/tetangga yang valid.
- Data saat ini: 48/48 basics `complete:true`, 48/48 data `complete:true`, min 4 foto -> state partial praktis hanya muncul saat jaringan gagal sebagian atau konten berubah. Tetap wajib diimplementasikan (R-27).

### 7.5 Transisi antar state
- IDLE -> LOADING: kartu muncul dengan animasi `.pf-card-enter` 220ms; focus ke judul (desktop) / tombol `.pf-sheet-toggle` (sheet, tanpa memaksa fokus yang memicu keyboard mobile: fokus ke `.pf-sheet-head` dengan `tabindex="-1"`).
- Negara A -> B: jangan animasi masuk penuh (mencegah kedip); ganti isi dengan `data-pf-state="loading"` lalu `ready`; `scrollTop=0`; live region "Jepang dipilih".
- READY -> IDLE: `mission-mini-dock` yang sudah ada (`landing/dashboard-app.mjs:905-923`, CSS `landing/dashboard.css:1016-1159`) muncul kembali; animasi dock: `translate3d(0,8px,0)` + opacity 180ms. Tidak ada perubahan pada logika quest/game di dock.
- Dock: pertahankan 3 tombol (`#dock-quick-game`, `#dock-quests`, `#insp-launch-active`); hanya tambahkan `aria-label` deskriptif dan pastikan target 44px (sudah diatur `landing/dashboard.css:1144-1149`).

---

## 8. Motion & Mikro-interaksi

| Elemen | Gerak | Properti | Durasi / easing | Reduced motion |
| --- | --- | --- | --- | --- |
| Kartu panel masuk | `translate3d(18px,0,0)` + opacity 0 -> 0/1 | transform, opacity | 220ms `cubic-bezier(.22,1,.36,1)` | langsung tampil |
| Sheet ganti detent | `translate3d(0, var(--pf-shift), 0)` | transform | 280ms `cubic-bezier(.22,1,.36,1)` | durasi 0.01ms (global `landing/dashboard.css:2613-2619`) |
| Ganti tab | panel baru opacity 0 -> 1 + translate3d(0,4px,0) -> 0 | opacity, transform | 140ms ease-out | langsung |
| Tombol tekan | `:active` translate3d(0,1px,0) | transform | 90ms ease-out | nonaktif |
| Hover tombol/chip | background-color, border-color, color | warna | 120ms ease | warna tetap (boleh instan) |
| `.is-speaking` ikon speaker | 3 bar gelombang `opacity` + `scaleY` bergantian | transform, opacity | 700ms ease-in-out infinite | matikan animasi, cukup label "Memutar..." |
| Salin sukses | label silang "Salin" -> "Tersalin" | teks + opacity 150ms | 150ms | langsung |
| Simpan frasa | ikon bookmark fill + bg `--brass-soft` | background-color, color | 120ms | langsung |
| Umpan balik kuis | opacity 0 -> 1 + translate3d(0,4px,0) -> 0 | opacity, transform | 140ms ease-out | langsung |
| Skeleton | `pf-pulse` opacity .5 <-> .9 | opacity | 1.4s ease-in-out infinite | matikan (opacity statis .7) |
| Galeri panah | scroll kiri/kanan 1 kartu | `scrollBy` (browser scroll) | 220ms smooth hanya bila no-preference | `behavior:'instant'` |
| Fokus | outline global | outline (tidak dianimasikan) | - | - |

Larangan: `transition: all`, animasi `height`/`width`/`top`, `backdrop-filter`, paralaks di panel, glow, ripple dekoratif. Semua animasi CSS ditaruh di dalam `@media (prefers-reduced-motion: no-preference)` atau mengandalkan aturan global reduce.

---

## 9. Kontras Terverifikasi (`antislop-human/contrast-check.py`)

Semua dijalankan langsung pada 2026-12-25 terhadap hex final:

| Pasangan (teks/UI di atas latar) | Rasio | Verdict | Pemakaian |
| --- | --- | --- | --- |
| `#12261f` on `#ffffff` | 15.88:1 | PASS AA | teks utama, judul, dd fakta |
| `#3d544c` on `#ffffff` | 8.17:1 | PASS AA | body tab, lead |
| `#596e66` on `#ffffff` | 5.46:1 | PASS AA | label, caption credit |
| `#596e66` on `#f4f8f6` | 5.10:1 | PASS AA | label di kartu kuis |
| `#3d544c` on `#f4f8f6` | 7.63:1 | PASS AA | body kuis |
| `#3d544c` on `#faf4e4` | 7.33:1 | PASS AA | reading/note frasa di kertas |
| `#596e66` on `#faf4e4` | 4.97:1 | PASS AA | metadata frasa di kertas |
| `#824b0e` on `#faf4e4` | 6.46:1 | PASS AA | kicker "Frasa harian" |
| `#8f540a` on `#f9f2e4` | 5.48:1 | PASS AA | `.pf-partial-note` |
| `#12694d` on `#e7f5ee` | 5.93:1 | PASS AA | tahap selesai, opsi benar |
| `#b43b2a` on `#fceeed` | 5.16:1 | PASS AA | judul error, opsi salah |
| `#ffffff` on `#143027` | 14.17:1 | PASS AA | primary CTA |
| `#12261f` on `#eab354` | 8.37:1 | PASS AA | (cadangan tombol brass, tidak dipakai default) |
| `#e4efe9` on `#132a22` | 12.90:1 | PASS AA | koordinat di overlay hero |
| `#142a23` on `#faf4e4` | 13.81:1 | PASS AA | (kertas, dari `DESIGN.md:25`) |
| `#143027` on `#dbe4df` | 10.92:1 | PASS (non-teks ≥3:1) | fill progress line 2px |
| `#eab354` on `#ffffff` | 1.90:1 | FAIL non-teks | JANGAN pakai amber untuk garis/ikon tipis di putih; amber hanya bar tab aktif dengan teks `--ink` pendamping |
| `#ffffff` on `#12694d` | 6.66:1 | PASS AA | (cadangan state benar) |

Aturan: teks minimal 4.5:1; border kontrol minimal 3:1 (pakai `--line-strong` `#c4d1cb` di putih = 1.55 bukan untuk kontrol; border kontrol yang membawa informasi pakai `--ink-2` `#3d544c` atau `--accent`). Border dekoratif pemisah boleh `--line`.

---

## 10. Kontrak DOM + CSS + Data

### 10.1 Token CSS (scoped, tambahan di `landing/dashboard.css`)

Pakai token existing dari `:root` (`landing/dashboard.css:17-52`): `--ink`, `--ink-2`, `--ink-muted`, `--accent`, `--accent-hover`, `--accent-ink`, `--brass`, `--brass-text`, `--brass-soft`, `--brass-border`, `--mint`, `--mint-bg`, `--mint-border`, `--danger`, `--danger-bg`, `--danger-border`, `--surface-raised`, `--surface-hover`, `--line`, `--line-strong`, `--shadow-lg`, `--serif`, `--sans`, `--radius`, `--radius-sm`.

Token baru (hanya dipakai panel):

```css
.atlas-inspector {
  --pf-w: 480px;
  --pf-w-wide: 520px;
  --pf-w-mid: 440px;
  --pf-pad: 16px;
  --pf-gap: 12px;
  --pf-paper: #faf4e4;
  --pf-paper-line: #e3d7ba;
  --pf-paper-ink2: #3d544c;
  --pf-paper-kicker: #824b0e;
  --pf-shade: #0e1f19;
  --pf-rail-h: 48px;
  --pf-foot-h: 56px;
  --pf-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --pf-shift: 0px;
}
```

### 10.2 Struktur HTML final (template literal, kelas `pf-*`)

```html
<div class="inspector-card pf-card" data-pf-state="${state}" data-country="${id}">
  <header class="pf-rail">
    <button type="button" class="pf-rail-btn pf-rail-back" id="insp-close-btn" aria-label="Tutup profil ${name} dan kembali ke peta">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>
    </button>
    <nav class="pf-crumbs" aria-label="Lokasi di atlas">
      <span>Atlas</span><span class="pf-crumbs-sep" aria-hidden="true">/</span><span>${region}</span><span class="pf-crumbs-sep" aria-hidden="true">/</span><strong aria-current="true">${name}</strong>
    </nav>
    <span class="pf-visited" title="Negara yang sudah kamu buka di atlas"><strong>${visitedCount}</strong>/${totalAtlas}</span>
  </header>
  <div class="pf-progressline" role="progressbar" aria-label="Negara yang sudah dikunjungi" aria-valuemin="1" aria-valuemax="${totalAtlas}" aria-valuenow="${visitedCount}"><span style="width:${pct}%"></span></div>

  <div class="pf-sheet-head" tabindex="-1">
    <span class="pf-sheet-grip" aria-hidden="true"></span>
    <div class="pf-sheet-row">
      <button type="button" class="pf-rail-btn pf-sheet-close" id="pf-sheet-close" aria-label="Tutup profil ${name} dan kembali ke peta"><svg ...panah-kiri.../></button>
      <span class="pf-sheet-title"><strong>${name}</strong><small>${region} · ${visitedCount}/${totalAtlas}</small></span>
      <button type="button" class="pf-rail-btn pf-sheet-toggle" id="pf-sheet-toggle" aria-expanded="false" aria-controls="pf-scroll" aria-label="Perbesar panel profil ${name}"><svg ...chevron.../></button>
    </div>
  </div>

  <div class="pf-scroll" id="pf-scroll" tabindex="-1" aria-busy="false">
    <p class="pf-sr" id="pf-live" role="status" aria-live="polite"></p>

    <!-- 1 Hero -->
    <figure class="pf-hero">
      <img src="${photoSrc}" alt="${photoAlt}" width="${photoW}" height="${photoH}" decoding="async" fetchpriority="high">
      <div class="pf-hero-scrim" aria-hidden="true"></div>
      <figcaption class="pf-hero-cap">
        <h1 class="inspector-title pf-title" tabindex="-1">${name}</h1>
        <p class="pf-coords"><svg ...pin.../>${coords}</p>
      </figcaption>
    </figure>
    <div class="pf-caption">
      <p class="pf-caption-text">${photoCaption}</p>
      <p class="pf-caption-credit">Foto <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">${author}</a> · <a href="${licenseUrl}" target="_blank" rel="noopener noreferrer">${license}</a>${modification ? ` · ${modification}` : ''}</p>
    </div>

    <!-- 2 Lead -->
    <p class="pf-lead">${summary}</p>
    ${guided ? `<p class="pf-nara" id="insp-nara-guidance"><img src="/landing/media/nara-wave.webp" alt="" width="18" height="18"><span><strong>Saran Nara</strong> Baca tempat, budaya, dan etika di bawah sebelum mencoba kuis.</span></p>` : ''}
    ${partial ? `<p class="pf-partial-note"><svg ...info.../>Profil ini masih tahap kurasi. Sebagian cerita atau foto belum tersedia. <a href="${slugHref}">Buka profil</a></p>` : ''}

    <!-- 3 Identitas -->
    <dl class="pf-facts" aria-label="Identitas ${name}">
      <div class="pf-fact"><dt>Ibu kota</dt><dd>${capital || '-'}</dd></div>
      <div class="pf-fact"><dt>Bahasa</dt><dd>${language || '-'}</dd></div>
      <div class="pf-fact"><dt>Mata uang</dt><dd>${currency || '-'}</dd></div>
      <div class="pf-fact"><dt>Kawasan</dt><dd>${region}</dd></div>
    </dl>
    ${factSourceUrl ? `<p class="pf-fact-src"><a href="${factSourceUrl}" target="_blank" rel="noopener noreferrer">Sumber fakta: ${factSourceHost} ↗</a></p>` : ''}

    <!-- 4 Frasa -->
    <section class="pf-phrase" aria-labelledby="pf-phrase-label">
      <header class="pf-phrase-head">
        <span class="pf-kicker" id="pf-phrase-label">Frasa harian</span>
        <span class="pf-phrase-lang">${language || ''}</span>
      </header>
      <p class="pf-phrase-script" lang="${phraseLang}" dir="auto">${phraseScript}</p>
      ${phraseReading && phraseReading !== phraseScript ? `<p class="pf-phrase-reading" lang="${readingLang}">${phraseReading}</p>` : ''}
      <p class="pf-phrase-meaning">${phraseMeaning}</p>
      ${phraseNote ? `<p class="pf-phrase-note">${phraseNote}</p>` : ''}
      <div class="pf-phrase-actions">
        <button type="button" class="pf-btn pf-btn--solid" id="insp-speak-btn" aria-label="Dengarkan frasa ${name}"><svg ...speaker.../><span>Dengar</span></button>
        <button type="button" class="pf-btn" id="insp-copy-phrase" aria-label="Salin frasa ${name} beserta artinya"><svg ...copy.../><span>Salin</span></button>
        <button type="button" class="pf-btn pf-btn--save" id="insp-save-phrase" aria-pressed="${saved}" aria-label="Simpan frasa ${name} ke papan frasa"><svg ...bookmark.../><span>${saved ? 'Tersimpan' : 'Simpan'}</span></button>
      </div>
    </section>

    <!-- 5 Tab cerita -->
    <section class="pf-tabs" aria-label="Cerita ${name}">
      <div class="pf-tablist" role="tablist" aria-label="Baca tentang ${name}">
        <button type="button" role="tab" class="pf-tab" id="pf-tab-tempat" aria-controls="pf-panel-tempat" aria-selected="${tab==='tempat'}" tabindex="${tab==='tempat'?0:-1}" data-pf-tab="tempat">Tempat</button>
        <button type="button" role="tab" class="pf-tab" id="pf-tab-budaya" aria-controls="pf-panel-budaya" aria-selected="${tab==='budaya'}" tabindex="${tab==='budaya'?0:-1}" data-pf-tab="budaya">Budaya</button>
        <button type="button" role="tab" class="pf-tab" id="pf-tab-etika" aria-controls="pf-panel-etika" aria-selected="${tab==='etika'}" tabindex="${tab==='etika'?0:-1}" data-pf-tab="etika">Etika</button>
      </div>
      <div class="pf-tabpanel" role="tabpanel" id="pf-panel-tempat" aria-labelledby="pf-tab-tempat" tabindex="0" ${tab!=='tempat'?'hidden':''}>
        <h3 class="pf-panel-title">${placeTitle}</h3>
        <p class="pf-panel-body">${placeBody}</p>
        ${placePhoto ? `<figure class="pf-inline-photo"><img src="${...}" alt="${...}" width="${...}" height="${...}" loading="lazy" decoding="async"><figcaption>${caption} · <a href="${sourceUrl}" target="_blank" rel="noopener noreferrer">${author}</a></figcaption></figure>` : ''}
        ${location ? `<p class="pf-loc"><svg ...pin.../><span>Titik cerita: ${location.name} · ${locCoords}</span><a href="${location.sourceUrl}" target="_blank" rel="noopener noreferrer" aria-label="Sumber lokasi: ${location.sourceName}">↗</a></p>` : ''}
        ${placeSource ? `<p class="pf-source"><a href="${placeSource.url}" target="_blank" rel="noopener noreferrer">Sumber: ${placeSource.name} ↗</a></p>` : `<p class="pf-missing">Cerita tempat belum tersedia untuk negara ini.</p>`}
      </div>
      <div class="pf-tabpanel" role="tabpanel" id="pf-panel-budaya" aria-labelledby="pf-tab-budaya" tabindex="0" ${tab!=='budaya'?'hidden':''}>...pola sama (budaya)...</div>
      <div class="pf-tabpanel" role="tabpanel" id="pf-panel-etika" aria-labelledby="pf-tab-etika" tabindex="0" ${tab!=='etika'?'hidden':''}>
        ${etiquette ? `<blockquote class="pf-etiquette"><span class="pf-kicker">Etika lokal</span><p>${etiquette}</p></blockquote>` : `<p class="pf-missing">Catatan etika belum tersedia untuk negara ini.</p>`}
      </div>
    </section>

    <!-- 6 Galeri -->
    <section class="pf-gallery" aria-labelledby="pf-gallery-label">
      <header class="pf-section-head">
        <h2 class="pf-section-title" id="pf-gallery-label">Catatan foto <span class="pf-count">${photos.length}</span></h2>
        <div class="pf-gallery-nav">
          <button type="button" class="pf-icon-btn" data-pf-gallery-prev aria-label="Foto sebelumnya" aria-controls="pf-gallery-track"><svg ...left.../></button>
          <button type="button" class="pf-icon-btn" data-pf-gallery-next aria-label="Foto berikutnya" aria-controls="pf-gallery-track"><svg ...right.../></button>
        </div>
      </header>
      <ul class="pf-gallery-track" id="pf-gallery-track" tabindex="0" aria-label="Galeri foto ${name}, ${photos.length} foto. Geser atau pakai panah untuk melihat semua.">
        ${photos.map(p => `<li class="pf-shot"><figure>
          <img src="${p.src}" alt="${p.alt}" width="${p.width||960}" height="${p.height||640}" loading="lazy" decoding="async">
          <figcaption><strong title="${p.caption}">${p.caption}</strong>
            <span><a href="${p.sourceUrl}" target="_blank" rel="noopener noreferrer">${p.author}</a> · <a href="${p.licenseUrl}" target="_blank" rel="noopener noreferrer">${p.license}</a></span>
          </figcaption></figure></li>`).join('')}
      </ul>
    </section>

    <!-- 7 Kuis -->
    <section class="pf-quiz" aria-labelledby="pf-quiz-label" data-quiz-state="${quiz ? 'answered' : 'idle'}">
      <header class="pf-section-head">
        <h2 class="pf-section-title" id="pf-quiz-label">Cek pemahaman</h2>
        <span class="pf-quiz-count">1 pertanyaan</span>
      </header>
      <p class="pf-quiz-q" id="pf-quiz-q">Di kawasan mana ${name} berada?</p>
      <div class="pf-quiz-opts" role="group" aria-labelledby="pf-quiz-q">
        ${opts.map(o => `<button type="button" class="pf-opt" data-quiz-opt="${o}" aria-pressed="${quiz?.picked===o}" ${quiz?'disabled':''} ${quiz && o===region ? 'data-result="correct"' : ''} ${quiz && o===quiz.picked && o!==region ? 'data-result="wrong"' : ''}>${o}</button>`).join('')}
      </div>
      <p class="pf-quiz-feedback" role="status" aria-live="polite">${quizFeedback}</p>
      <div class="pf-quiz-foot">
        ${quiz ? `<button type="button" class="pf-link-btn" id="pf-quiz-retry">Coba lagi</button>` : ''}
        <button type="button" class="pf-link-btn" id="pf-quiz-more">Uji 2 putaran lagi di Tantangan Negara →</button>
      </div>
    </section>

    <!-- 8 Jalur belajar -->
    <section class="pf-steps" aria-labelledby="pf-steps-label" data-mode="${entry ? 'mission' : 'basics'}">
      <header class="pf-section-head">
        <h2 class="pf-section-title" id="pf-steps-label">Jalur belajar</h2>
        <span class="pf-steps-count">${entry ? `${countCountryDone(entry)}/4 tahap` : (basicsComplete ? '4 topik bacaan' : 'Topik terbatas')}</span>
      </header>
      <ol class="pf-step-list">
        ${steps.map((s, i) => `<li><button type="button" class="pf-step${s.done ? ' is-done' : ''}${s.current ? ' is-current' : ''}"
            ${entry ? `data-pf-stage="${s.id}"` : `data-pf-topic="${s.id}"`}
            aria-label="${s.aria}">
            <span class="pf-step-num" aria-hidden="true">${i + 1}</span>
            <span class="pf-step-label">${s.label}</span>
            ${s.done ? '<svg class="pf-step-check" ...check.../>' : ''}
          </button></li>`).join('')}
      </ol>
    </section>

    <!-- 9 Tetangga -->
    ${neighborIds.length ? `<section class="pf-neighbors" aria-labelledby="pf-neighbors-label">
      <h2 class="pf-section-title" id="pf-neighbors-label">Jelajah sekitar</h2>
      <div class="pf-neighbor-row">
        ${neighborIds.map(nid => `<button type="button" class="neighbor-chip pf-chip" data-jump-neighbor="${nid}">${neighborName}<svg ...arrow.../></button>`).join('')}
      </div>
    </section>` : ''}
  </div>

  <footer class="pf-foot">
    <button type="button" class="cta-primary pf-primary" id="insp-read-basics">Baca Dasar</button>
    ${entry
      ? `<button type="button" class="pf-icon-btn pf-foot-btn" id="insp-open-desk" aria-label="Buka Meja Ekspedisi ${name}" title="Meja Ekspedisi"><svg ...desk.../></button>`
      : `<button type="button" class="pf-icon-btn pf-foot-btn" id="insp-play-country" aria-label="Buka Tantangan Negara ${name}" title="Tantangan Negara"><svg ...quiz.../></button>`}
    <a class="pf-icon-btn pf-foot-link" href="${slugHref}" aria-label="Buka profil lengkap ${name}" title="Profil lengkap"><svg ...external.../></a>
  </footer>
</div>
```

Catatan implementasi markup:
- `id="insp-play-country"` dan `id="insp-open-desk"` tetap dipakai listener lama (`landing/dashboard-app.mjs:1089,1093-1095`). Hanya satu yang dirender per negara.
- `id="insp-speak-btn"` + `id="insp-save-phrase"` memakai listener lama (`landing/dashboard-app.mjs:1090-1092,1096-1105`); tambahkan `#insp-copy-phrase`.
- `#insp-close-btn` di desktop; di ≤900 tambahkan `#pf-sheet-close` dengan handler sama. Jangan render dua elemen ber-id sama.
- `data-pf-tab` state disimpan di `pfUi.tab` (default `'tempat'`), `pfUi.quiz` per negara, `pfUi.sheet` (`'half'|'full'|'peek'`), `pfUi.galleryIndex` tidak perlu (scroll native).
- Re-render: pisahkan `renderInspectorShell()` (statis per negara) dan `paintInspectorParts()`. Minimal: jangan panggil `renderAtlasInspector()` penuh saat ganti tab/kuis/save; cukup update atribut/kelas DOM (cegah reload gambar + kehilangan fokus). Jika tetap re-render, simpan `pfUi` dan pulihkan fokus ke elemen `[data-pf-tab][aria-selected="true"]` / opsi kuis terakhir.

### 10.3 Skala & ukuran (ringkas)

| Elemen | Ukuran |
| --- | --- |
| Panel desktop | 480px (≥1181), 520px (≥1600), 440px (901-1180); padding horizontal 16px (14px di ≤520) |
| Rail | 48px; tombol 36px desktop / 44px mobile; teks 11.5px |
| Progressline | 2px; fill `--accent` di track `--line` |
| Hero | 176px / 160px (901-1180) / 150px (≤520); title 38 / 34 / 32px; coords 11.5px |
| Caption | padding 6px 16px 8px; teks 12px + 11px |
| Lead | 14px / 1.5; margin 10px 16px 0 |
| Fakta | 4 kolom (2 kolom ≤520); sel padding 7px 10px; dt 10px; dd 13px; strip tinggi ~52px |
| Frasa | padding 12px 14px; script 26px; reading 13px; meaning 13px; tombol 40px (44 mobile); min-width simpan 96px |
| Tab | tinggi 40px desktop / 44 mobile; panel padding-top 10px; h3 17px serif; body 13px / 1.55 |
| Galeri | shot 200px (≥1181) / 168px (≤520); gap 8px; img 3:2; caption 11.5px; credit 10.5px; panah 32px (44 mobile) |
| Kuis | padding 12px 14px; opsi min-height 40px (44 mobile); feedback 12px |
| Tahap | 4 kolom; tinggi 56px; label 11px (10.5px ≤520); angka 10px |
| Tetangga | chip min-height 34px desktop / 44 mobile; font 11.5px |
| Footer | 56px + safe-area; primary 44px; ikon 44px; gap 8px |
| Sheet mobile | `.pf-sheet-head` 104px; card height 92svh; peek shift `calc(100% - 104px - env(safe-area-inset-bottom))`; half shift 38% |

### 10.4 Pemetaan data (semua field nyata)

| Blok / field | Sumber | Bukti |
| --- | --- | --- |
| `name`, `region`, `id` | `cat` (`state.catalogById.get(countryId)`) | `landing/dashboard-app.mjs:939`, katalog 48 |
| `coords` | `cat.labelCoordinates` (lng, lat) -> `36.2° LU · 138.4° BT` | `landing/dashboard-app.mjs:980-982` |
| hero `photoSrc` | `cardData.photo.src` -> `FEATURED_LAB.photo` -> `getCountryPhoto(id)` | `landing/dashboard-app.mjs:970`, `landing/asia-facts.mjs:548-553` |
| hero `photoAlt`, `caption`, `author`, `license`, `sourceUrl`, `licenseUrl`, `modification` | `cardData.photo.*` | `dist/landing/profile/data/JPN.json` (`photo` object) |
| title/coords overlay | `cat.name`, coords | `landing/dashboard-app.mjs:1015-1016` |
| `capital`, `language` | `ASIA_FACTS[id].capital/.language` | `landing/asia-facts.mjs` (48/48 ada) |
| `currency` (Mata uang) | `basics.subjects.find(s=>s.id==='geografi').facts.find(f=>f.label==='Mata uang').value` | `dist/landing/profile/basics/JPN.json` (`Yen (¥)`) |
| `factSourceUrl` | `basics...facts[0].sourceUrl` | idem |
| frase script/reading/meaning/lang | prioritas `basics.subjects.frasa.phrase` -> `FEATURED_LAB` -> `ASIA_FACTS` | `basics/frasa.phrase` = `{script,reading,meaning,lang,readingLang}`; `landing/dashboard-app.mjs:34-47, 973`; `landing/asia-facts.mjs` keys |
| `phraseReadingLang` | `basics.frasa.phrase.readingLang` (`ja-Latn`) | `dist/.../basics/JPN.json` |
| `phraseNote` | `basics` tidak punya `note`; hanya `expedition-data` journal `phraseNote` (3 negara) | `landing/expedition-data.mjs` journal; untuk 45 lain tidak ditampilkan (jangan dikarang) |
| tab Tempat/Budaya `title`, `body`, `source{name,url}`, `photo` | `basics.subjects[tempat|budaya]` | `dist/.../basics/JPN.json`; `COUNTRY-PROFILE-PLAN.md:13-20` |
| `location{name,coordinates,sourceUrl,sourceName}` | `basics.subjects.tempat.location` | `dist/.../basics/JPN.json` (`Kaminarimon, Asakusa`, `[139.79637, 35.71113]`) |
| `etiquette` | `FEATURED_LAB.etiquette` -> `ASIA_FACTS.etiquette` | `landing/dashboard-app.mjs:976`; 48/48 ada |
| `summary` | `cardData.summary` -> `ASIA_FACTS.summary` | `landing/dashboard-app.mjs:974-975`; 48/48 ada |
| galeri `photos[]` | `cardData.photos` (`src,width,height,alt,caption,author,sourceUrl,license,licenseUrl,chapter?`) | `landing/dashboard-app.mjs:986,1043-1049`; 48 file min 4 foto |
| kuis opsi | `cat.region` + 2 region lain dari `REGIONS` (seed dari `countryId`) | `landing/dashboard-app.mjs:29`; `landing/dashboard-country-starter.mjs:50-67` |
| kuis sumber | `https://unstats.un.org/unsd/methodology/m49/` | `landing/dashboard-country-starter.mjs:63-66` |
| tahap misi | `entry.journal/training/dialogue/mission/stamped`, `STAGES`, `firstUnfinishedStage` | `landing/dashboard-app.mjs:21-27,136-150,173-179`; hanya JPN/IDN/KOR |
| tahap Dasar | `basics.subjects[].id,label` (geografi, tempat, budaya, frasa), `basics.complete` | `dist/.../basics/JPN.json`; `landing/dashboard-basics.mjs:130-133,196-200` |
| tetangga | `ASIA_FACTS[id].neighbors` difilter `state.catalogById` | `landing/dashboard-app.mjs:983-985` |
| `visitedCount`, `totalAtlas` | `extras.visitedCountries.length`, `state.catalog.length` | `landing/dashboard-app.mjs:963-968` |
| `saved` | `extras.savedPhrases.includes(countryId)` | `landing/dashboard-app.mjs:979` |
| `slugHref` | `/profil/${countrySlug(cat.name)}` | `landing/dashboard-app.mjs:950` |
| `basicsData` | fetch `/landing/profile/basics/{ID}.json` (pola sama `landing/dashboard-basics.mjs:165`) | file ada di `dist/landing/profile/basics/` 48 file |

### 10.5 Field/aset yang BELUM ada (tandai, jangan karang)

| Kebutuhan | Status | Rencana |
| --- | --- | --- |
| `ASIA_FACTS.currency` | Tidak ada di `ASIA_FACTS`; hanya di basics `geografi.facts` | Ambil via `getCountryBasics`; jika gagal -> `-` |
| `getCountryBasics(id)` di `dashboard-app.mjs` | Belum ada (basics view fetch sendiri di modul lain) | Tambah helper cache + pending + guard token (pola `getCountryCard`, `landing/dashboard-app.mjs:877-893`) |
| `/landing/profile/basics/*.json` di dev source | Hanya ada di `dist/` (dibuat `scripts/build-static.mjs:85-86,136+`); `landing/profile/basics` tidak ada | Jalankan build; dashboard memang dilayani dari `dist` |
| `phrase.note` untuk 48 negara | Basics `phrase` tidak punya `note`; hanya `journal.phraseNote` 3 negara | Kontrak konten baru: `phrase.note` di basics; sembunyikan baris jika kosong |
| `phrase.audioUrl` | Tidak ada; audio = SpeechSynthesis | Tidak perlu file audio; `speak()` existing |
| `basicsRead[countryId]` (centang topik Dasar) | Belum ada tracking | Fase 2: simpan di `extras` + `persistExtras`; sampai itu tahap Dasar tanpa centang |
| `basics.open(id, { topic })` | `open` hanya terima `{focus}` (`landing/dashboard-basics.mjs:142`) | Ekstensi opsional 5 baris: setelah `display`, cari `#basics-${topic}`, fokus + `scrollIntoView` (pola `196-200`) |
| Kunci cache/undo `cardCache` saat retry | `getCountryCard` tidak cache null (`883-889`), aman | Di `#pf-retry`: `state.cardCache.delete(countryId)` + render ulang |
| `photo.chapter` | 87 dari 192 foto tanpa `chapter` (`dist/.../data/*.json`) | Tab Tempat/Budaya hanya menampilkan foto bila `chapter` cocok; sisanya tetap di galeri |
| Mode sheet mobile (`data-sheet`) | Belum ada di JS/CSS | Tambah `pfUi.sheet`, listener toggle + `inert` saat peek (global `[hidden]` sudah ada `landing/dashboard.css:88`) |
| `scripts/build-static.mjs` landingFiles | Jika membuat modul JS baru, harus didaftarkan di daftar `landingFiles` (`scripts/build-static.mjs:10-30`) | Tambahkan nama file baru |

### 10.6 Wiring JS (ringkas, urutan implementasi)

1. `const pfUi = { tab: 'tempat', quiz: {}, sheet: 'half', token: 0 };` dekat `state` (`landing/dashboard-app.mjs:446`). Tambah `basicsCache: new Map()`, `pendingBasics: new Map()`.
2. Helper `getCountryBasics(id)` meniru `getCountryCard` (`landing/dashboard-app.mjs:877-893`) dengan fetch `/landing/profile/basics/${id}.json`, validasi `data?.id === id`.
3. Di `renderAtlasInspector()`: naikkan `pfUi.token`; `await getCountryCard` + `getCountryBasics` (boleh paralel, masing-masing tulis hasil ke variabel lokal, cek token + `state.selectedMapId` setelah await).
4. Bangun view-model `pfVm` (semua string sudah di-escape via `escapeHtml`, `landing/dashboard-app.mjs:130-134`) -> render markup §10.2.
5. Listener: tombol lama tetap; tambah `#insp-copy-phrase`, `.pf-tab` (klik + keydown ArrowLeft/Right/Home/End), `.pf-opt` + `#pf-quiz-retry` + `#pf-quiz-more`, `.pf-step[data-pf-stage]` -> `setView('desk',{countryId, stageId, focus:true})`, `.pf-step[data-pf-topic]` -> `setView('basics',{mapId: countryId, focus:true})`, `[data-pf-gallery-prev/next]`, `#pf-retry`, `#pf-sheet-toggle`/`#pf-sheet-close`, Escape di panel.
6. `renderAtlasInspector` dipanggil dari `selectMapCountry` (`landing/dashboard-app.mjs:675`), `onGuidanceChange` (`2280-2284`), save frasa (`1104`). Pastikan panggilan ini tidak mereset `pfUi.tab` saat negara sama.
7. CSS: tambah blok `/* PROFILE PANEL v2 */` di akhir `landing/dashboard.css`; ganti aturan lama: `.atlas-inspector` (996-1013), `.inspector-card` (1162-1172), hero/meta/dots/actions/dossier lama (1174-1439, 3515-3552, 3778), mobile inspector (2569-2577). Pertahankan `.inspector-plate*` (1241-1284) untuk negara tanpa foto dan `.cta-primary`/`.cta-secondary` (1456-1490).
8. Jangan memakai `transition: all`. Semua animasi baru di `@media (prefers-reduced-motion: no-preference)`.
9. Event delegation: satu listener di `atlasInspector` (klik + keydown) lebih aman daripada pasang ulang tiap render; hindari duplikasi listener setelah re-render.

---

## 11. Referensi Online (yang diambil)

1. Countrywise, https://countrywise.app/ : brief negara per halaman dengan urutan bagian tetap + switcher sticky; kartu frasa berisi aksara, transliterasi, arti, audio, dan centang dipelajari; bottom sheet untuk teaser negara. Diambil: struktur "satu halaman padat per negara" dan pola kartu frasa.
2. Maiteego case study, https://sandralobato.com/en/maiteego.html : perubahan dari "fact sheet statis" menjadi panduan editorial dengan hero + tag karakter + tab berdasarkan niat + progressive disclosure. Diambil: pembenaran tab Tempat/Budaya/Etika dan hero yang membawa identitas.
3. far, https://www.gofarapp.com/details : halaman negara dengan header foto, panel fakta ringkas (bulan terbaik, mata uang, waktu lokal), dan angka progres per negara. Diambil: strip fakta padat di bawah hero + counter kunjungan di rail.
4. NN/G Bottom Sheets, https://www.nngroup.com/articles/bottom-sheet : definisi, kapan pakai, detent parsial yang menyisakan konteks peta. Diambil: model 3 detent (peek/half/full) untuk ≤900px.
5. Apple HIG Sheets, https://developer.apple.com/design/human-interface-guidelines/sheets : sheet dengan detent, grabber, dan dismiss. Diambil: handle + tombol toggle `aria-expanded`, bukan drag-only.
6. track-your-regions REGIONAL-PROFILE.md, https://github.com/uncovering-world/track-your-regions/blob/main/docs/vision/REGIONAL-PROFILE.md : prinsip "scannable, not a Wikipedia page; quick stats di atas; detail on tap; bandingkan dengan konteks". Diambil: fakta kunci di awal + kuis perbandingan kawasan.

---

## 12. Blueprint Sebelum -> Sesudah

| Area | Sebelum (kode kini) | Sesudah (v2) |
| --- | --- | --- |
| Lebar panel | 388px terbuka (`dashboard.css:1011`) | 480px (520 ≥1600, 440 di 901-1180); mobile bottom sheet |
| Header | 3 pill di atas foto + title di body | rail sticky (kembali, breadcrumb, 3/48) + progress 2px; title overlay di hero |
| Foto | 228px + 3 pill (`app.mjs:991-997`) | 176px + caption/credit strip permanen; galeri 4 foto terlihat horizontal |
| Fakta | 2 pill ellipsis (`app.mjs:1021-1026`) | strip 4 fakta (Ibu kota, Bahasa, Mata uang, Kawasan) + link sumber, tanpa ellipsis |
| Frasa | tidak ada UI (listener mati `app.mjs:1090-1105`) | kartu kertas: script, reading, arti, note, Dengar, Salin, Simpan (aktif) |
| Cerita | 1 paragraf ringkasan + etika | tab Tempat/Budaya/Etika dengan judul, body, foto, lokasi cerita, link sumber |
| Foto | `<details>` tertutup (`app.mjs:1041-1050`) | galeri terlihat, snap, panah, caption + kredit |
| Progres | 4 `span` statis, hanya 3 negara (`app.mjs:1028-1035`) | 4 tombol: mode misi (3 negara, ke Meja) / mode Dasar 4 topik (45 negara, ke Bacaan Dasar) |
| Interaksi | tidak ada selain CTA | kuis 1 pertanyaan + umpan balik + link tantangan 2 putaran |
| CTA | 4 tombol besar (1 atas + 3 tumpuk bawah) | sticky footer 1 primary "Baca Dasar" + ikon Meja/Tantangan + ikon profil |
| Loading | teks "Memuat profil…" menimpa kartu (`app.mjs:952-958`) | shell sinkron + skeleton hanya bagian async, `aria-busy` |
| Error | hanya 2 baris teks untuk cat hilang (`app.mjs:941-945`) | kartu error dengan retry + link profil; data dasar tetap tampil |
| Mobile ≤900 | inspector di flow bawah peta (`dashboard.css:2569-2577`) | bottom sheet fixed 3 detent, 100svh map, safe-area |
| A11y | tab tidak ada, focus hanya judul | tablist ARIA, roving tabindex, live region, Escape, focus return, target 44px |

### Checklist acceptance desain

- [ ] Ukuran: panel 480px ±1 di 1440x900; 440px di 1024x768; sheet di 768 dan 375; tidak ada overflow horizontal (`document.documentElement.scrollWidth === innerWidth`) di 375.
- [ ] Kerapatan: 1440x900 memuat hero+caption+lead+fakta+frasa tanpa scroll di area `.pf-scroll`; tinggi konten total 1100-1400px (2 layar, bukan 4).
- [ ] Tanpa ruang mati: tidak ada `<div>` spacer; setiap blok punya isi atau `.pf-missing` 1 baris; grep `inspector-dossier` = 0 di markup baru.
- [ ] Semua 48 negara: fakta, frasa, tab, galeri (4 foto), kuis, jalur belajar, tetangga dirender dari data nyata; tahap misi hanya untuk JPN/IDN/KOR.
- [ ] 4 state terbukti di browser: loading (throttle/route delay), error (abort `/landing/profile/data/*.json` + `basics/*.json`), partial (stub 404 basics atau photos<4), empty (ID asing), success (48 normal); masing-masing punya retry/jalan keluar.
- [ ] State dock: `selectMapCountry(null)` mengembalikan `.mission-mini-dock`; 3 tombol dock tetap bekerja.
- [ ] A11y: tab dengan keyboard ArrowLeft/Right/Home/End; Escape menutup panel dan mengembalikan fokus; `:focus-visible` terlihat di semua kontrol; `aria-pressed` benar untuk Simpan; `aria-busy` saat loading; target ≥44px di 375; kontras sesuai tabel §9 (jalankan ulang `contrast-check.py`).
- [ ] Motion: grep `transition: all` = 0 di blok baru; `prefers-reduced-motion` mematikan pulse, slide, smooth scroll; hanya transform/opacity/warna yang dianimasikan.
- [ ] Anti-slop: tidak ada emoji di markup; tidak ada gradient di luar scrim hero; tidak ada `backdrop-filter` baru; tidak ada pill badge di atas foto; `uislop_scan` ≤ 25 pada file yang diubah.
- [ ] Copy: tanpa em-dash di teks UI baru; tanpa klaim palsu ("terbaik", "nomor 1"); label tombol = aksi nyata; link sumber asli semua.
- [ ] Bukti: screenshot 375, 768, 1024, 1440 (server build, bukan mock); console 0 error; klik happy path + error path (retry).

---

Ringkasan: Menulis `C:\Users\raso8\projects\Sapa Asia\PROFILE-PANEL-DESIGN.md` berisi blueprint siap-implementasi panel profil negara Atlas 3D: prinsip DESIGN.md, audit kode lama dengan path:baris, IA 10 blok padat tanpa ruang kosong, aturan anti-ruang-kosong, interaksi+state per kontrol, responsif 375/768/1024/1440 dengan bottom sheet, state machine + 4 state + dock, motion, kontras terverifikasi, kontrak DOM/CSS/token/data/tanpa field karangan, 6 referensi online, before/after, dan checklist acceptance. Tidak ada source yang diubah.
Klaim: Blueprint mencakup semua 8 poin tugas; data mapping hanya memakai field nyata yang diverifikasi (ASIA_FACTS 48/48, data 48/48 complete min 4 foto, basics 48/48 complete) dan menandai field belum ada (currency di ASIA_FACTS, phrase.note 45 negara, basicsRead, sheet JS, audioUrl).
Bukti: `C:\Users\raso8\projects\Sapa Asia\PROFILE-PANEL-DESIGN.md` (file ditulis, seluruh bagian §1-§12). Fakta kode: `landing/dashboard-app.mjs:895-1118` (renderAtlasInspector), `landing/dashboard-app.mjs:952-958` (loading text), `landing/dashboard-app.mjs:979,1090-1105` (saved unused, listener mati), `landing/dashboard-app.mjs:1028-1035` (dots statis), `landing/dashboard.css:996-1013,1162-1172,2569-2577` (lebar/overflow/mobile). Data: node cek `ASIA_FACTS` 48 kunci lengkap, `dist/landing/profile/data` 48 file 48 complete min 4 foto, `dist/landing/profile/basics` 48 file 48 complete. Kontras via `contrast-check.py` (semua pasangan §9 PASS: 15.88, 8.17, 5.46, 5.10, 6.46, 5.93, 5.16, 14.17, 12.90; `#eab354` di putih 1.90 FAIL untuk non-teks).
Yang tidak diketahui: perilaku aktual SpeechSynthesis `is-speaking` di browser user; apakah server 28479 melayani build `dist` (fetch `/landing/profile/basics/*.json` hanya ada di dist); apakah `setView('desk',{stageId})` membuka tahap yang diminta untuk semua 4 stage (dibaca dari kode, belum diuji browser); perilaku `inert` + scroll-snap di Safari iOS lama.
Risiko: perubahan renderAtlasInspector menyentuh 4 pemanggil (`selectMapCountry`, `onGuidanceChange`, save frasa, route restore) sehingga fokus/scroll bisa regresi bila state `pfUi` tidak dijaga; lebar panel 480px mengurangi area peta di 901-1024px (dimigasi breakpoint 440px); modul JS baru wajib didaftarkan di `scripts/build-static.mjs` landingFiles; sheet mobile mengganti aturan mobile lama (`dashboard.css:2502-2515,2569-2577`) sehingga perlu uji regresi clean view dan dock mobile.

