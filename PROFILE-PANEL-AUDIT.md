# PROFILE-PANEL-AUDIT.md — Sapa Asia · Panel Profil Negara (Atlas 3D) + 48 Landmark

Tanggal: 2026-12-25 · Auditor: @oracle (read-only) · Basis: kode `landing/dashboard-app.mjs`, `landing/dashboard.css`, `landing/profile.mjs`, `landing/world-ecosystem.mjs`, `landing/world-scene.mjs`, `landing/asia-facts.mjs`, `landing/expedition-data.mjs`, `landing/dashboard-*.mjs`, `assets/profiles/*.json`, `scripts/build-static.mjs`, plus probe HTTP live ke preview server (`/landing/profile/index.json`, `/landing/profile/data/<ID>.json` ×48, `/landing/profile/basics/<ID>.json` ×48, `/assets/geo/country-catalog.json`, `/landing/asia-facts.mjs`).

---

## 1. Anatomi Panel + Provenance Data

### 1.1 Branch `renderAtlasInspector` (dashboard-app.mjs:895–1118)

**State A — tidak ada negara terpilih (`!state.selectedMapId`) → baris 899–935**

| Elemen | Data | Sumber |
|---|---|---|
| `mission-mini-dock` (thumb, kicker, title, sub) | `currentCountry()` (expedition[0] fallback), `progress[id]`, `firstUnfinishedStage` | `expeditionCountriesById` (expedition-data.mjs:376), `progress` diinisialisasi dari `expeditionCountries.map(c=>c.id)` (dashboard-app.mjs:419–421) — hanya 3 negara: JPN, IDN, KOR (expedition-data.mjs:3, 127, 251) |
| 3 tombol `dock-quick-btn` / `dock-quest-btn` / `dock-play-btn` | `entry.stamped`, `countCountryDone` | `.mission-dock-actions` (dashboard-app.mjs:914–920) |
| Handlers | `openQuickGame` (gated `expeditionCountriesById.has`, :2310), `setView('quests')`, `setView('desk')` | :925–933 |

**State B — negara terpilih (`state.selectedMapId`) → baris 937–1118**

| # | Elemen | Data / Provenance | Baris |
|---|---|---|---|
| 1 | `cat` (nama, region) | `state.catalogById` ← `fetch('/assets/geo/country-catalog.json')` (:2930–2943; probe: 48 negara, 48/48 `labelCoordinates`, region: Asia Barat 18, Asia Tenggara 11, Asia Selatan 9, Asia Timur 5, Asia Tengah 5) | 939 |
| 2 | `lab` | `FEATURED_LAB` (dashboard-app.mjs:34–119) — 6 negara: JPN, IDN, KOR, SGP, TUR, JOR | 947 |
| 3 | `exp`, `entry` | `expeditionCountriesById` (3 negara) + `progress[countryId]` (user expedition store) | 948–949 |
| 4 | `slugHref` | `countrySlug(cat.name)` → `/profil/<slug>` | 950 |
| 5 | `cardData` | `getCountryCard(countryId)` (:879–893) → `GET /landing/profile/data/<ID>.json` → bukan file statis; lihat §1.2. Dibungkus `state.cardCache` + `pendingCards` | 959 |
| 6 | `fact` | `ASIA_FACTS[countryId]` (asia-facts.mjs:2–531, 48 kunci) | 962 |
| 7 | `extras.visitedCountries` | localStorage `sapa-asia.dashboard.extras.v1.<userId>` (:289–305); ditulis ulang di :963–966 setiap render → counter "Atlas n/48" | 963–968 |
| 8 | `photoSrc/photoAlt` | `cardData.photo.src/alt` → fallback `lab.photo` → `getCountryPhoto(id)` (asia-facts.mjs:548–552) | 970–971 |
| 9 | `silhouettePath` | `world3D.getCountrySilhouette(id)` — hanya jika `!photoSrc`. **Dead**: foto tersedia 48/48 → branch `.inspector-plate` (:998–1011) tak pernah jalan; CSS-nya masih ada (:1240–1284, komentar "42 Non-Photo Countries") | 972 |
| 10 | `greeting = lab \|\| fact` | **Dihitung, tidak dipakai di template** (dead var) | 973 |
| 11 | `summary` | `cardData.summary` → `fact.summary` → template generik `"<negara> berada di kawasan <region>."` | 974–975 |
| 12 | `etiquette` | `lab?.etiquette` (6 negara) → `fact.etiquette` (semua 48) | 976 |
| 13 | `capital`, `language` | `ASIA_FACTS[id].capital`, `.language` (48/48) | 977–978 |
| 14 | `saved` | `extras.savedPhrases.includes(id)` — **dihitung, tidak dipakai** (dead var) | 979 |
| 15 | `coords` | `cat.labelCoordinates` (48/48) | 980–982 |
| 16 | `neighborIds` | `fact.neighbors` difilter ke katalog, slice 3 (probe: 48×3 tetangga, 0 id invalid, 0 self-reference) | 983–985 |
| 17 | `photos` | `cardData.photos` (4 per negara, 48/48) | 986 |
| 18 | `stamp` | `activity.snapshot().journey.stamps` (dashboard-activity.mjs) | 987 |
| 19 | Template | foto 228px + badge region + pill "Atlas n/48" + tombol close (`#insp-close-btn`) | 990–1011 |
| 20 | Judul | `h1.inspector-title` (nama) + `.inspector-sub` (koordinat atau region) | 1013–1018 |
| 21 | CTA-1 | `button.cta-primary.inspector-basics-entry#insp-read-basics` "Baca Dasar" → `setView('basics')` | 1019, 1087–1088 |
| 22 | Meta pills | Ibu Kota, Bahasa (`meta-fact-pill`, grid 2 kolom) | 1021–1026 |
| 23 | `mini-mission-dots` | hanya `entry` (3 negara expedition) — 4 `<span>` statis non-interaktif | 1028–1035, CSS :1409–1428 |
| 24 | Deskripsi | `p.inspector-desc` (summary) | 1037 |
| 25 | "Saran Nara" | hanya `prefs.guidance === 'guided'` | 1038–1040 |
| 26 | `<details class="inspector-dossier">` | 4 catatan foto — **terlipat default**, 2 kolom, lazy img + caption + author/license links | 1041–1050, CSS :3515–3552 |
| 27 | Etika Lokal | `inspector-etiquette` | 1052–1057 |
| 28 | CTA-2/3 | `#insp-play-country` ("Main untuk meraih cap") → `openDiscover`; `#insp-open-desk` hanya `exp` (3 negara) → `setView('desk')`; `<a.cta-secondary>` "Profil lengkap" | 1059–1069, 1089, 1093–1095 |
| 29 | `inspector-neighbors` | 3 `neighbor-chip` → `selectMapCountry` ; hanya jika `neighborIds.length` (48/48 punya) | 1071–1081, 1106–1108 |
| 30 | Handler mati | `#insp-speak-btn` (1090–1092) dan `#insp-save-phrase` (1096–1105) — **elemen tidak pernah dirender** → listener no-op. `savedPhrases` tidak pernah bisa ditambah (satu-satunya penulis ada di blok mati ini) | 1090–1105 |

### 1.2 Provenance `/landing/profile/data/<ID>.json`

- **Bukan file statis di repo.** `glob **/profile/data/**` → 0 file. `landing/profile/` tidak punya folder `data/` maupun `basics/`.
- **Dev/preview**: `preview.mjs:229–250` — regex `profileDataPath` (:10) → `import('./profile.mjs')` → `renderCountryCard(countryId)` (atau `renderCountryBasics` untuk `/basics/`), JSON.stringify, `Cache-Control: no-store` (global, :163). Dihitung ulang tiap request.
- **Prod/static**: `scripts/build-static.mjs:148–173` pra-render 48 kartu + 48 basics + 48 profil HTML ke `dist/landing/profile/data|basics/<ID>.json` dan `dist/profil/<slug>/index.html`; `dist/landing/profile/index.json` (:139–143).
- **Sumber kebenaran**: `assets/profiles/<ID>.json` (48 file) dibaca `readEditorial` (profile.mjs:117–125, `editorialUrl = ../assets/profiles/` :8), divalidasi `countryEditorial` (:127–149: summary, facts+`sourceUrl` wajib https, sections `tempat|budaya|frasa` + `sourceName`/`sourceUrl`, photos validasi path `/landing/profile/photos/<ID>/<slug>.webp` + alt/caption/author/license/sourceUrl/licenseUrl/width/height, location harus di dalam geometri negara via `countryIndex.countryAt` :80–87). **Fallback hardcoded JPN** ada di `profile.mjs:20–60` (dipakai jika file editorial tak lengkap).
- **`renderCountryCard` (profile.mjs:169–180) hanya mengembalikan** `{id, summary, photo, photos, complete}`. **Facts, sections, phrase, location TIDAK ikut.** Data frasa (script/reading/meaning/lang) hanya ada di `ASIA_FACTS` dan di `/basics`.
- `complete` = `summary && facts≥3 && sections==3 && phrase valid && photos==4` (profile.mjs:151–155). `index.json` (live): `total:48, completeCount:48` → **48/48 lengkap**.

---

## 2. Matriks Paritas 48 Negara (angka live)

### 2.1 Inventaris sumber

| Sumber | Cakupan | Bukti |
|---|---|---|
| `assets/profiles/*.json` | **48/48** | dir listing; `index.json.completeCount=48` |
| `renderCountryCard` per 48 | **48/48** `complete:true`, photos=4, summary ada | probe `/data/<ID>.json` ×48 |
| `ASIA_FACTS` (asia-facts.mjs) | **48/48**, tiap negara 9 field lengkap (`capital, language, script, reading, meaning, lang, summary, etiquette, neighbors`@3) | parse file: count=48, semua field 48, neighbor len={3}, 0 invalid |
| `FEATURED_LAB` (dashboard-app.mjs:34–119) | **6** (JPN, IDN, KOR, SGP, TUR, JOR) | baca 34–119 |
| `expeditionCountries` (expedition-data.mjs) | **3** (JPN:3, IDN:127, KOR:251) | grep id entry; `expeditionCountriesById` :376 |
| `getCountryPhoto` / `EXISTING_LOCAL_PHOTOS` | **48/48** (12 path lokal :533–546 + 36 `/landing/media/countries/<ID>.webp`; probe HEAD: 36×200, 12×404 = persis 12 yang pakai path lokal) | asia-facts.mjs:533–552; dir `media/countries` 36 file |
| `country-catalog.json` | **48/48** + `labelCoordinates` 48/48 | probe |
| `/basics` (`country-basics.mjs`) | **48/48** `complete=true`, 4 subjects, phrase 48/48, location 48/48 | probe ×48 |
| `dashboard-basics.mjs` (view Baca Dasar) | 48-compatible, punya state loading/empty/error/partial+retry (mjs:125–128, 142–189) | baca |
| `dashboard-country-starter.mjs` (discover) | 48-compatible; 2 babak butuh ≥3 foto valid (semua 48 punya 4) | buildCountryStarter :43–89 |
| `dashboard-learning.mjs` (Coba satu situasi / quest / coach) | **3 expedition** (`openQuickGame` gate :2310) | :2309–2313 |
| Drill Kartu Balik / Quiz ("practice") | **6 featured** — `DRILL_ITEMS = Object.values(FEATURED_LAB)` (:128), pool :314–316, `masteredCards.length/6` :1945 | grep |
| `/profil/<slug>` (`profile.mjs`) | **48/48** lengkap; `countryBody` build dari editorial (hero, map, identitas, 3 chapter, galeri foto, related) | profile.mjs:374–413 + index.json |
| Japan deep-dive rooms (`/profil/jepang/{jelajah,budaya,bahasa}`) | **1 negara** (JPN) saja | preview.mjs:181–198; build-static :176–182 |

### 2.2 Panjang konten per section (kata; probe `/basics` ×48)

| Section | min | max | rata-rata | min negara | max negara |
|---|---|---|---|---|---|
| summary | 16 | 34 | 24.0 | PHL | CHN |
| tempat | 25 | 56 | 39.6 | JPN | PSE |
| budaya | 29 | 50 | 38.9 | ISR | PSE |
| frasa | 14 | 32 | 23.3 | VNM | SAU |

Facts geografi: 3/negara untuk 48/48. Foto: 4/negara untuk 48/48. Frasa (script+reading+meaning+lang): 48/48.

### 2.3 Cakupan foto per chapter (dari `/basics` subjects[].photo)

| chapter | cakupan | catatan |
|---|---|---|
| tempat | **47/48** | **SGP** tanpa foto `chapter:"tempat"` |
| budaya | **47/48** | **KWT** tanpa foto `chapter:"budaya"` |
| frasa | **11/48** | hanya 11 negara (37 tanpa foto chapter frasa) — di `/profil` foto-foto ini jatuh ke galeri, bukan chapter |

### 2.4 Yang benar-benar beda: 6 featured / 3 expedition vs 42/45 lainnya

1. **Etiquette override** — 6 featured pakai `FEATURED_LAB.etiquette` (ditulis tangan), 42 pakai `ASIA_FACTS.etiquette`. Field lain sama (capital/language/summary/fact semua 48). Dampak UI: hanya teks etika (dashboard-app.mjs:976).
2. **Greeting/script/reading/meaning/lang (audio frasa)** — dihitung (`greeting`, :973) lalu **tidak dirender** untuk negara mana pun. Panel tidak punya blok frasa maupun tombol audio untuk 48 negara, padahal `ASIA_FACTS` punya frasa 48/48 dan `/basics` punya phrase 48/48.
3. **Progress mini-dots (`mini-mission-dots`)** — hanya `entry` = 3 expedition (JPN/IDN/KOR). 45 negara tanpa baris progress.
4. **Tombol "Buka Meja Ekspedisi"** — hanya `exp` (3 negara).
5. **Drill/Quiz ("Kartu Balik x/6")** — pool 6 featured saja.
6. **Japan topic rooms** — 1 negara.
7. **Landmark 3D** — 6 negara (JPN, IDN, KOR, SGP, TUR, JOR) = **12,5%**; lihat §4.

### 2.5 Kesimpulan kuantitatif paritas panel

- **Isi data tersedia setara 48/48** untuk: summary (avg 24 kata), 3 chapter (tempat/budaya/frasa), 3 fact, 4 foto, frasa (script+reading+meaning+lang), ibu kota, bahasa, etika, 3 tetangga, koordinat, foto hero. → **~85–90% field panel sudah 48-parity di sumber**.
- **Yang timpang di panel yang dirender**: blok progress (3/48 = 6,3%) dan tombol meja (3/48). Blok frasa/audio (48/48 datanya!) = **0/48 dirender**. Landmark 3D 6/48.
- **`/profil/<slug>` setara 48/48** (semua complete, 3 chapter, 4 foto, 3 fact, frasa, peta, related), dengan 2 gap foto chapter (SGP tempat, KWT budaya).

---

## 3. Audit UX / Space Kosong Panel (kode + CSS)

### 3.1 Blok yang dirender vs ruang

| Blok | Tinggi/spacing (CSS) | Catatan ruang kosong |
|---|---|---|
| `.atlas-inspector` | `top:16 right:18 bottom:18; width:min(432px,…)`; `.is-country-open` → **width min(388px, 100vw-36px); justify-content:center** (:996–1013) | Panel setinggi viewport; kartu di-center vertikal → **void atas/bawah** di layar tinggi (1440×≥900). Lebar fixed 388px untuk konten 1 kolom pendek. |
| `.inspector-card` | `max-height:100%; overflow-y:auto` (:1162–1172) | Scroll internal seluruh kartu (foto ikut ter-scroll); tidak ada sticky header/aksi. |
| `.inspector-photo-wrap` | `height:228px` (:1174–1180) | 1 foto hero; 3 foto lainnya disembunyikan di `<details>`. |
| `.inspector-body` | `padding:13px 16px 14px; gap:9px` (:1375–1380) | Gap seragam 9px; tidak ada grid/density. |
| `.inspector-head` + `h1` | `font-size:32px` (:1388–1395) | Judul + sub koordinat. |
| `inspector-basics-entry` (`.cta-primary`) | `align-self:flex-start; width:fit-content` (:3778) | **CTA primary "Baca Dasar" terselip** antara judul dan meta-pills → tombol paling menonjol adalah "baca teks", bukan aksi belajar. |
| `.inspector-meta-pills` | grid 2 kolom, gap 8 (:1286–1314) | Hanya 2 pill (ibu kota, bahasa). |
| `.mini-mission-dots` | grid 4 kolom, teks 11px (:1409–1428) | **`<span>` statis**, tidak bisa diklik, tidak ada state "sekarang"; hanya 3 negara. |
| `details.inspector-dossier` | `summary min-height:44px; border-block 1px` (:3515–3524); list 2 kolom (:3526–3532) | **4 catatan foto terlipat** — konten terlihat cuma 1 baris "Lihat 4 catatan foto". Penyebab utama "terasa kosong". |
| `.inspector-etiquette` | padding 10/12 + border brass (:1316–1337) | 1 paragraf. |
| `.inspector-actions` | **flex column, gap 8** (:1430–1434) | 2 tombol (non-expedition) / **3 tombol bertumpuk** (3 expedition) + CTA primary terpisah di atas = **4 CTA bertumpuk**. `.inspector-actions-row` (:1435–1439) ada di CSS tapi **tidak dipakai JS** (dead). |
| `.inspector-neighbors` | border-top + chips wrap (:1339–1373) | 3 chip. |
| `.inspector-plate` | `height:122px` (:1241–1284) | **Dead branch** (semua 48 punya foto). |
| `#atlas-pins-layer` / `renderAtlasPinsDom` | dashboard-app.mjs:521–524 no-op, dashboard.html tak punya elemennya | Dead DOM/JS. |

Estimasi tinggi kartu non-expedition (tanpa Nara guidance): head ~51 + CTA1 ~40 + meta ~48 + desc ~40 + details 44 + etika ~70 + CTA2/3 ~88 + tetangga ~60 + 8×gap9=72 + padding 27 + foto 228 ≈ **770px**. Panel stack `(100svh - 68 topbar - 34)` ≈ 798px @900h, ≈ 978px @1080h → **~200px void di layar 1080p** karena `justify-content:center`. Dossier tertutup = 4 foto & caption hilang dari pandangan.

### 3.2 4 State

| State | Ada? | Bukti |
|---|---|---|
| loading | ✅ | `role="status"` "Memuat profil X…" (dashboard-app.mjs:952–958); catalog loading → :941–942 |
| empty | ⚠️ parsial | Tidak ada negara → mission dock (bukan empty state informatif). Katalog gagal → fallback 6 `DRILL_ITEMS` + status `partial` (:2945–2946). Inspector hanya punya pesan "Negara ini belum dapat dimuat" untuk `!cat` non-loading (:943) |
| error | ❌ | `getCountryCard` `.catch(()=>null)` (:889) → panel lanjut dengan fallback `fact` **tanpa indikasi error, tanpa tombol retry**. Hanya `!cat` yang punya tombol "Kembali ke peta" (:943). |
| partial | ❌ | API mengirim `cardData.complete` (profile.mjs:178) tapi **diabaikan** inspector; `basics` punya notice partial + retry (dashboard-basics.mjs:125–128, 89–100) — inspector tidak punya padanannya |

### 3.3 Responsive 375 / 768 / 1440 (dashboard.css)

- **Breakpoint**: `@media (max-width:900px)` (:2480–2597), `@media (max-width:520px)` (:2599–2611), `@media (max-width:1080px)` (:2468–2478).
- **1440×>900**: panel float kanan `width:388px` saat open; kamera zoom digeser `width*0.145` (world-scene.mjs:878) → fokus negara bergeser kiri. Kartu `max-height:100%`, scroll internal.
- **768 & 375 (≤900)**: atlas stack vertikal (kanvas `clamp(224px,39svh,268px)` :2502, inspector di bawah :2569–2577). **BUG nyata**: `.atlas-inspector` di media query menulis `width:100%` (:2569–2574, spesifisitas 0,1,0) tetapi `.atlas-inspector.is-country-open { width:min(388px,calc(100vw - 36px)); }` (:1011, spesifisitas 0,2,0) **menang** → saat negara terpilih di HP/tablet: **375px → 339px (36px bocor)**, 768px → 388px (380px ruang kosong di kanan), dan `justify-content:center` ikut menempel.
- **≤520**: hanya `.mission-dock-*` dan grid lain (:2599–2611); **tidak ada aturan khusus untuk `.atlas-inspector`/isi kartu**.
- `prefers-reduced-motion` (:2613–2619) mematikan animasi. `.dash-shell.is-clean-view .atlas-inspector { display:none }` (:780–783).

---

## 4. Audit Landmark 3D

### 4.1 `landing/world-ecosystem.mjs:83–263` — 6 landmark

| # | Negara | Koordinat (lon, lat) | Builder | Baris | Plinth radius |
|---|---|---|---|---|---|
| 1 | JPN | 138.73, 35.36 (`lift=0.01`) | Torii vermilion + mini Fuji cone + snow cone | 88–121 | 0.25 |
| 2 | IDN | 110.20, −7.61 | Borobudur: 3 tier box + stupa + 4 mini stupa | 123–156 | 0.24 |
| 3 | KOR | 126.98, 37.58 | Gyeongbokgung hall + roofs | 158–186 | 0.21 |
| 4 | SGP | 103.86, 1.28 | Marina Bay: 3 tower + skydeck | 188–209 | 0.19 |
| 5 | TUR | 29.0, 41.0 | Hagia Sophia: dome + 4 minaret | 211–238 | 0.24 |
| 6 | JOR | 35.44, 30.33 | Petra: cliff + facade + pediment | 240–261 | 0.21 |

**Mapping lat/lon → world**: `placeOnLand(lon, lat, lift)` (:43–47) → `project([lon,lat])` dari `world-scene.mjs:23–25`: `x = (lon − 103) * 0.189 * (0.59 + 0.41·cos(lat))`, `z = (35 − lat) * 0.218`; `y = (sampleSurface(x,z) ?? modelHeight(lon,lat)) + lift`; `modelHeight(lon,lat) = 0.16 + max(0, elevation)*0.00038` (world-scene.mjs:377). `addPlinth` (:75–80): `CylinderGeometry(r*0.72, r*0.82, 0.014, 18)`.

**Cost geometri**: JPN 8 mesh/7 geo; IDN 11/8; KOR 7/7; SGP 6/4; TUR 12/6; JOR 7/7 → total **51 mesh, 39 geometry unik**, semua low-poly, ≈2–3 ribu triangle. Semua di-track untuk `dispose()` (:39–41, 968–972). Material = 12 `MeshStandardMaterial` shared museum-tone (:55–73). `bounds` param di-destructure (:31) tapi tidak pernah dipakai.

**Gating**: `createLivingEcosystem({project, sampleSurface, modelHeight, bounds})` dipanggil unconditional di `world-scene.mjs:470–476`; `scene.add(ecosystem.group)` :476. Tidak ada gating khusus landmark.

### 4.2 Integrasi di `world-scene.mjs` — highlight?

- `landmark` hanya direferensikan ke `landmarksGroup` (world-ecosystem:85–86, 263); tidak pernah di-reference lagi. `setContext` (:956–967) hanya menerima `{progress, countryZoom}` dan meredupkan grid/accent/compass/route/pip + motes.
- `focusCountry(id)` (world-scene:1239–1267) → `computeCountryFocus` (:735–763): kamera zoom ke center bounding box + `focusBeacon`; **tidak ada pencarian landmark per id**, tidak ada highlight/scale/emissive saat negara di-zoom. Landmark negara lain tetap penuh.
- Tidak bisa di-hover/klik: `pickable = [surface, base]` (:462), raycast `pickCountry` hanya surface (:1226–1232).
- `ecosystem.update(dt)` (:1138) hanya menganimasikan pip rute, kapal, burung, balon, motes, bezel kompas — landmark statis.
- `render()` memanggil `ecosystem.setContext({ progress, countryZoom: visualZoom })` (:887–888) — belum ada param `activeCountry`.

### 4.3 Rekomendasi registry 48 landmark

```js
// landing/world-landmarks.mjs
export const LANDMARKS = {
  JPN: { id:'JPN', name:'Gerbang Torii & Fuji', lat:35.36, lon:138.73, lift:0.010,
         type:'torii-fuji', scale:1.0, plinth:0.25, rotY:-0.35, budgetTris:420,
         palette:['vermilion','charcoal','snow'] },
  IDN: { id:'IDN', name:'Candi Borobudur', lat:-7.61, lon:110.20, lift:0.012,
         type:'borobudur', scale:1.0, plinth:0.24, rotY:0, budgetTris:380,
         palette:['volcanic','pale','brass'] },
  // ... 48 entri; minimal: id, name, lat, lon, lift, type, scale, plinth, rotY, budgetTris, palette
};
export const LANDMARK_BUILDERS = { /* builder per type, menerima shared material bag */ };
```

Aturan integrasi:
1. **Lookup by country id** — `Map<id, Group>`; fallback untuk type yang belum ada: plinth + obelisk generik dari `labelCoordinates` supaya 48/48 selalu ada penanda.
2. **Highlight kontrak**: perluas `setContext({ progress, countryZoom, activeCountry })` (world-scene.mjs:888 kirim `activeCountry: activeCountry || focusedCountry`). Saat cocok: scale 1.0→1.15 + ring/glow brass + emissive boost; landmark lain redup halus.
3. **Budget**: target ≤ **250 tris** per landmark normal, ≤ **600** untuk `activeCountry`, ≤ **8 mesh** per landmark; lebih baik 1 merged BufferGeometry per landmark atau `InstancedMesh` per primitive → total ≤ ~48 draw call, ≤ 12k tris.
4. **Data provenance**: `lat/lon` ketat di dalam poligon negara (`countryIndex.countryAt`) — validasi di test.
5. **Pick/tooltip opsional**: array raycast terpisah → hover tooltip nama landmark + klik → `selectMapCountry(id)`.
6. **Z-order**: jangan geser `computeCountryFocus`; cukup pastikan landmark di dalam bbox negara.

---

## 5. Gap List Peringkat

### P0 (menghambat / rusak nyata)

| # | Gap | Lokasi | Alasan |
|---|---|---|---|
| P0-1 | **Landmark 3D hanya 6/48, tanpa highlight saat zoom** | world-ecosystem.mjs:88–263; world-scene.mjs:470–476, 956–967, 1239–1267 | Requirement eksplisit user. 42 negara kosong; landmark tidak redup/glow saat negara dipilih, tak bisa di-hover. |
| P0-2 | **Blok frasa + audio hilang dari panel** (padahal data 48/48 ada) | dashboard-app.mjs:973, 989–1084, 1090–1092; profile.mjs:169–180 | `greeting` dihitung tapi tak dirender; handler `#insp-speak-btn` dead; `renderCountryCard` tidak mengirim sections/phrase. |
| P0-3 | **Fitur "Simpan Frasa" mati total + copy menyesatkan** | dashboard-app.mjs:1096–1105 (dead listener), 2158 (copy "+ Simpan Frasa"), 503–509 | Vault selalu kosong; 0/48 negara bisa menyimpan frasa. |
| P0-4 | **Panel negara-terpilih tidak full-width di ≤900px** (spesifisitas CSS) | dashboard.css:1010–1013 vs 2569–2577 | 375px → panel 339px (bocor 36px), 768px → 388px (380px ruang kosong). |

### P1 (kualitas UX/anti-slop)

| # | Gap | Lokasi | Alasan |
|---|---|---|---|
| P1-1 | **CTA bertumpuk 4 lapis** | dashboard-app.mjs:1019, 1059–1069; dashboard.css:1430–1434 | `.inspector-actions-row` dead CSS (:1435–1439). |
| P1-2 | **4 foto terlipat `<details>`** | dashboard-app.mjs:1041–1050; CSS:3515–3552 | Tidak ada galeri/carousel/swipe. |
| P1-3 | **`mini-mission-dots` statis, hanya 3 negara** | dashboard-app.mjs:1028–1035; CSS:1409–1428 | 4 `<span>` tanpa klik; 45 negara tanpa baris progress. |
| P1-4 | **Tidak ada state error/partial di inspector** | dashboard-app.mjs:879–893, 940–946, 952–958, 970–978 | Fetch gagal → fallback senyap tanpa retry; `cardData.complete` diabaikan. |
| P1-5 | **Tag "Audio" dipakai untuk `completeIds` = 48/48** | dashboard-app.mjs:836, 1153–1154; state.completeIds (:2966–2970) | Label keliru: `complete` = kelengkapan editorial, bukan audio. |
| P1-6 | **Void vertikal panel (fixed 388px + center)** | CSS:996–1013, 1375–1380 | Kartu ~770px di panel ~978px (1080p) → ruang kosong atas-bawah. |
| P1-7 | **Dead branch/CSS/var** | dashboard-app.mjs:972, 979, 998–1011, 521–524; dashboard.css:1240–1284, 1435–1439, 3778 | `.inspector-plate` tak pernah dirender; `silhouettePath`, `saved`, `greeting`, pins stubs. |
| P1-8 | **Foto chapter tidak rata** | probe `/basics`: tempat 47/48 (SGP), budaya 47/48 (KWT), frasa 11/48 | Chapter tanpa foto → layout cerita timpang. |
| P1-9 | **6/48 featured vs 3/48 expedition vs 48 katalog conflated** | FEATURED_LAB:34–119; expedition-data:3/127/251/376; DRILL_ITEMS:128; :1945 | Pool drill & "Kartu Balik (x/6)" 6 negara; fallback katalog 6 (:2945); "Misi 3D" tag 3. Perlu kontrak 48. |
| P1-10 | **`insp-read-basics` CTA primary salah hierarki** | dashboard-app.mjs:1019; CSS:3778 | Tombol paling menonjol = "Baca Dasar" (utility), aksi belajar secondary. |

### P2 (kebersihan/arsitektur)

| # | Gap | Lokasi | Alasan |
|---|---|---|---|
| P2-1 | `bounds` param tak dipakai | world-ecosystem.mjs:31; world-scene.mjs:474 | API menyesatkan saat menambah registry landmark. |
| P2-2 | Pins stub functions kosong | dashboard-app.mjs:521–524 | Dead code. |
| P2-3 | `Cache-Control: no-store` untuk semua; `getCompleteIds` baca 48 file tiap `/profil` | preview.mjs:163; profile.mjs:157–162, 424 | Lambat di dev. |
| P2-4 | `renderCountryCard` memangkas data penting | profile.mjs:169–180 | Panel butuh sections/phrase → tambahkan field atau konsumsi `/basics/<ID>.json`. |
| P2-5 | Komentar CSS "42 Non-Photo Countries" usang | dashboard.css:1240 | Bersihkan saat refactor. |
| P2-6 | `summary` fallback generik | dashboard-app.mjs:974–975 | Menyembunyikan error → ganti state partial eksplisit. |

---

## Rekomendasi Urutan untuk Implementer

1. **P0-4** dulu (CSS `@media (max-width:900px) .atlas-inspector.is-country-open { width:100%; justify-content:flex-start }`).
2. **P0-2/P0-3**: tambah blok frasa (script/reading/meaning + tombol dengar + simpan) dari `ASIA_FACTS` (48/48) atau `/basics`; sambungkan `extras.savedPhrases`; perbaiki copy vault.
3. **P1-1/P1-2/P1-6**: susun ulang markup panel (foto hero/geser, aksi 1 baris primary + menu, foto buka langsung jadi galeri, ganti center → sticky header + grid padat).
4. **P1-4/P1-5/P1-3**: state error/partial eksplisit, perbaiki tag "Audio", jadikan progress 48.
5. **P0-1**: registry 48 landmark + `activeCountry` di `setContext` + fallback penanda generik.
6. **P1-7/P2**: hapus dead branch `.inspector-plate`, `greeting`, `saved`, pins stubs, `.inspector-actions-row`.
7. **P1-8**: lengkapi foto chapter SGP tempat, KWT budaya, frasa 37 negara.
