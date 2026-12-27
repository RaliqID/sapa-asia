# ARCHITECTURE — Sapa Asia

Peta sistem nyata repo. Semua klaim dicek ke kode sumber; nomor baris berlaku untuk working tree 2026-12-25 (P6 belum di-commit — lihat catatan di bawah).

> Catatan kerja: `landing/dashboard-app.mjs`, `landing/dashboard.css`, `landing/preview.mjs`, `landing/world-ecosystem.mjs` sedang diubah (P6) dan belum di-commit. Baris di `dashboard-app.mjs` bergeser dari HEAD (2.785 → 3.430 baris). Cek ulang `Select-String` sebelum mengutip baris.

---

## 1. Gambaran sistem

Aplikasi statis + satu server preview Node tanpa dependency npm.

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ BROWSER                                                                  │
│  /landing/            landing/world.html  + world.mjs (Three.js atlas)   │
│  /dashboard           landing/dashboard.html + dashboard-app.mjs         │
│  /masuk               landing/auth.html   + auth-page.mjs                │
│  /profil/<slug>       HTML SSR (landing/profile.mjs) — 48 halaman        │
│  /profil/jepang/{jelajah,budaya,bahasa}  HTML SSR (japan-topics.mjs)     │
└───────────────┬───────────────────────────────────┬──────────────────────┘
                │ fetch HTML/JSON/foto              │ WebGL
                ▼                                   ▼
┌──────────────────────────────────────────┐  ┌──────────────────────────┐
│ PREVIEW SERVER  landing/preview.mjs      │  │ Three.js vendor lokal    │
│  GET /api/nara-study (POST) :167         │  │ landing/vendor/*         │
│  GET /profil/<slug> → profile.mjs :181   │  └──────────────────────────┘
│  GET /landing/profile/index.json :215    │
│  GET /landing/profile/{data|basics}/ID   │
│  GET /landing/profile/photos/<ID>/*.webp │
│  GET static route Map (fixed saat boot)  │
│  EADDRINUSE → port+1 (maks 10) :297      │
└───────┬───────────────────────────┬──────┘
        │                           │
        ▼                           ▼
┌───────────────────────────┐  ┌──────────────────────────────────────────┐
│ DATA EDITORIAL (sumber)   │  │ RUNTIME DATA (ESM)                       │
│ assets/profiles/<ID>.json │  │ landing/asia-facts.mjs   ASIA_FACTS 48   │
│  48 file, 4 foto          │  │ landing/expedition-data.mjs 3 negara     │
│ assets/geo/               │  │ landing/world-elevation.json             │
│  country-catalog.json 48  │  │ landing/media/*, landing/profile/photos/ │
│  asia-admin0.geojson 48   │  └──────────────────────────────────────────┘
│  asia-context.geojson     │
└───────────────────────────┘
        │
        ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ BUILD STATIS  scripts/build-static.mjs  →  dist/                         │
│  index.html, 404.html, landing/index.html, masuk/, dashboard/            │
│  profil/<slug>/index.html ×48, profil/jepang/<topik>/index.html ×3       │
│  landing/profile/index.json, data/<ID>.json ×48, basics/<ID>.json ×48    │
│  landing/{css,mjs,media,profile,vendor,world-elevation.json}             │
│  assets/geo/*                                                            │
└──────────────────────────────────────────────────────────────────────────┘
        │
        ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ GATE  scripts/verify.ps1   (exit 0 = lolos)                              │
│  [1/5] Node · [2/5] node --check semua .mjs · [3/5] node --test          │
│  [4/5] build-static · [5/5] cek dist/, impor relatif, kebocoran rahasia  │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Peta file per domain

| Domain | File utama | Peran | Bukti |
|---|---|---|---|
| **Landing 3D** | `landing/world.html`, `landing/world.mjs` | Hero, atlas 3D, panel negara, section `#tujuan`, `#cara-kerja`, `#perjalanan`, `#mulai` | `landing/world.html:182,197,373,460`; `<script type="module">` di `:22-25` |
| | `landing/world-scene.mjs` | `mountWorld()` — renderer, kamera, raycast, fokus negara | `:390`, `focusCountry :1239-1267` |
| | `landing/world-atmosphere.mjs` | Cloud bank, pesawat propeler, audio | `createCloudBank :79`, `createPropellerAudio :119`, `createExpeditionPlane :326` |
| | `landing/world-ecosystem.mjs` | `createLivingEcosystem()` — landmark, kapal, awan, pip rute | `:32`, `:80-102`, `setContext :795-806` |
| | `landing/world-landmarks.mjs` | Registry 48 landmark + merge geometri per material | `LANDMARKS :52`, `createCountryLandmarks :807` |
| | `landing/world-country-geometry.mjs` | Index poligon negara, sampler permukaan, siluet | `:3`, `:65`, `:124`, `:163` |
| | `landing/landing-interactive.mjs`, `showcase-desk.mjs`, `anatomy-flythrough.mjs` | Interaksi gulir/hero, meja pameran, flythrough anatomi | dimuat `world.html:23-24` |
| **Dashboard** | `landing/dashboard.html` | Shell `#app-shell` + 11 panel `[data-view-panel]` | `:11`, `:70`, `:124`, `:202-206`, script `:310` |
| | `landing/dashboard-app.mjs` | State, routing view, atlas, inspector, meja, practice, passport | `viewPanels :334-346`, `state :446-483`, `readWorkspaceRoute :426-442` |
| | `landing/dashboard.css` | Seluruh gaya dashboard, termasuk blok `PROFILE PANEL v2` | blok v2 mulai `:3957` |
| | `landing/dashboard-onboarding.mjs` | F1 onboarding (pilihan bantuan) | `createDashboardOnboarding :16` |
| | `landing/dashboard-basics.mjs` | F2 bacaan Dasar (4 topik) | `createDashboardBasics :102`, `open({topic})` |
| | `landing/dashboard-journal-view.mjs` | Jurnal + kalender | `createDashboardJournal :9` |
| | `landing/dashboard-learning.mjs` | Ruang belajar: situasi, quest, coach | `createLearningRooms :86` |
| | `landing/dashboard-country-starter.mjs` | Kuis pemula 2 ronde per negara | `buildCountryStarter :43`, `createCountryStarter :112` |
| | `landing/dashboard-activity.mjs` | Activity log, streak, XP, cap | `createDashboardActivity :114` |
| **Profile** | `landing/profile.mjs` | SSR 48 profil + `renderCountryCard` + `renderCountryBasics` + index | `:169`, `:182`, `:374`, `:415` |
| | `landing/country-basics.mjs` | `buildCountryBasics()` — paket 4 topik + revision hash | `:15-55` |
| | `landing/profile/` | CSS, `slug.mjs`, `phrase-audio.mjs`, modul Jepang (atlas 3D, portal, topik) | `landing/profile/slug.mjs:1`, `japan-topics.mjs:6` |
| | `assets/profiles/<ID>.json` | Sumber editorial 48 negara (48 file) | probe: 48 file, tiap file `{id,summary,location,facts,sections,photos}` |
| **Auth** | `landing/auth.mjs` | Session, register/login lokal, demo, Google credential | `:3-7`, `:198`, `:242`, `:294`, `:334` |
| | `landing/auth-page.mjs` | UI halaman masuk, dukungan `?next=` | `safeNextUrl` dipakai `:208`, tombol `#demo-login-btn` `:239` |
| | `landing/auth-config.mjs` | `GOOGLE_CLIENT_ID` fallback (kosong default) | `:4` |
| | `landing/nara-study-api.mjs` | Handler server `POST /api/nara-study` | `:70` |
| **Build/Verify** | `scripts/build-static.mjs` | Generator `dist/` | `:83-188` |
| | `scripts/verify.ps1` | Gate rilis 5 langkah | `:7-125` |
| | `jalankan.bat` | Launcher Windows: start `node landing\preview.mjs`, buka Chrome, tunggu URL | `jalankan.bat` seluruhnya |
| **Tests** | `landing/test/*.test.mjs` | 9 file, 22 kasus (`node --test`) | run 2026-12-25: 22 pass / 0 fail |
| **Evidence** | `landing/evidence/<topik-tanggal>/` | Folder bukti: screenshot + JSON + skrip harness kadang disertakan | mis. `landing/evidence/landmarks-2026-12-25/verify.mjs` |
| **QA harness** | `landing/qa/*.mjs` | 10 skrip Playwright: `atlas-browser`, `landing-browser`, `journey-browser`, `dashboard-browser`, `dashboard-onboarding-browser`, `dashboard-basics-browser`, `dashboard-journey-browser`, `nara-browser`, `nara-practice-browser`, `country-gallery-browser` | lihat `Usage:` di masing-masing header |

### 2.1 File yang TIDAK ada (jangan diasumsikan)

| Diharapkan | Status 2026-12-25 | Bukti |
|---|---|---|
| `scripts/audit-profile-parity.mjs` | belum ada (rencana kontrak §6.1) | `Test-Path` False |
| `landing/profile/parity.mjs` | belum ada | `Test-Path` False |
| `landing/test/profile-parity.test.mjs` | belum ada | `Test-Path` False |
| `assets/dossiers/` | belum ada (0 file) | `Test-Path` False |
| `landing/profile/data/`, `landing/profile/basics/` | tidak ada di source; hanya dihasilkan saat runtime (`/data`, `/basics`) dan `dist/` | `preview.mjs:230-251`, `build-static.mjs:161-172` |

---

## 3. Data flow konkret

### 3.1 `assets/profiles/<ID>.json` → `profile.mjs` → 3 turunan

```text
assets/profiles/JPN.json
        │  readJson (profile.mjs:117-125)
        ▼
countryEditorial(country)  profile.mjs:127-149
  filter facts   : butuh label+value+sourceUrl https, dedupe
  filter sections: id ∈ {tempat,budaya,frasa}, title+body+sourceName+sourceUrl
  filter photos  : src cocok /landing/profile/photos/<ID>/<slug>.webp, alt/caption/author/license,
                   sourceUrl+licenseUrl https, width/height int > 0; max 4 (uniques per sourceUrl)
  filter location: koordinat jatuh di poligon negara (countryIndex.countryAt, :80-87)
        │
        ├── renderCountryCard(id)  :169-180 ──► { id, summary, photo, photos[4], complete }
        │       route GET /landing/profile/data/<ID>.json      (preview.mjs:230-251)
        │       dipakai dashboard: getCountryCard()             (dashboard-app.mjs:934-948)
        │
        ├── renderCountryBasics(id) :182-186
        │       └─ buildCountryBasics()  country-basics.mjs:15-55
        │          ──► { version:1, id, name, region, profileHref, summary, photo,
        │                subjects[geografi, tempat, budaya, frasa], complete, revision(sha256) }
        │       route GET /landing/profile/basics/<ID>.json    (preview.mjs:235)
        │       dipakai dashboard: getCountryBasics()          (dashboard-app.mjs:950-964)
        │
        └── renderCountryProfile(slug) :415-434
                └─ countryBody() :374-413  (hero, peta, identitas, 3 bab, galeri, related)
                route GET /profil/<slug>                       (preview.mjs:200-212)

renderProfileIndex()  profile.mjs:164-167 ──► { total:48, completeCount, completeIds[] }
        route GET /landing/profile/index.json                  (preview.mjs:215-228)
```

**Pemisahan `/data` vs `/basics` (penting):**

| Endpoint | Isi | Tidak berisi |
|---|---|---|
| `/landing/profile/data/<ID>.json` | `id`, `summary`, `photo` (lead), `photos` (maks 4), `complete` | `facts`, `sections`, `phrase`, `location` |
| `/landing/profile/basics/<ID>.json` | `version`, `id`, `name`, `region`, `profileHref`, `summary`, `photo`, `subjects[]` (geografi + tempat + budaya + frasa; masing-masing `title/body/source`, `photo` optional, `location` di tempat, `phrase` di frasa; geografi membawa `facts[]`), `complete`, `revision` | metadata foto lengkap per subject (hanya objek `photo` yang sama dari editorial) |

Bukti: `profile.mjs:169-180` (card) vs `country-basics.mjs:15-55` (basics). Dialog v2 memanggil keduanya paralel (`dashboard-app.mjs:1647`).

### 3.2 Angka paritas (probe live 2026-12-25)

| Sumber | Jumlah | Catatan |
|---|---|---|
| `country-catalog.json` | 48 negara + 48 `labelCoordinates` | Asia Barat 18, Asia Tenggara 11, Asia Selatan 9, Asia Timur 5, Asia Tengah 5 |
| `asia-admin0.geojson` | 48 fitur | id ISO3 |
| `assets/profiles/*.json` | 48 file | tiap file: `id, summary, location, facts` (3), `sections` (3), `photos` (4) |
| `ASIA_FACTS` (`asia-facts.mjs`) | 48 kunci | semua punya `capital, language, script, reading, meaning, lang, summary, etiquette, neighbors[3]` |
| `FEATURED_LAB` (`dashboard-app.mjs:34-119`) | 6 (JPN, IDN, KOR, SGP, TUR, JOR) | dipakai untuk `DRILL_ITEMS :128`, label "Audio", override etika |
| `expeditionCountries` (`expedition-data.mjs:1`) | 3 (JPN, IDN, KOR) | `expeditionCountriesById :376` |
| Foto chapter | tempat 47/48 (minus SGP), budaya 47/48 (minus KWT), frasa 11/48 | 87 dari 192 foto tanpa `chapter` |
| `phrases[].reading` di profil | 13 kosong (AZE, BRN, KHM, LAO, MMR, MYS, PHL, PRK, TKM, TLS, TUR, UZB, VNM) | `ASIA_FACTS.reading` terisi 48/48 |
| `readingLang` di profil | 28 ada / 20 kosong | lihat `KNOWN-ISSUES.md` |

### 3.3 `ASIA_FACTS` vs profil

`ASIA_FACTS` adalah tabel ringkas hardcode 48 negara (bukan turunan profil). Perbandingan nyata ke `sections[frasa].phrase`:

- `script` sama 14/48, beda 34
- `meaning` sama 6/48, beda 42
- `reading` sama 6/48, beda 42

Sumber kebenaran editorial = `assets/profiles`. `ASIA_FACTS` dipakai panel untuk `capital/language/etiquette/summary/neighbors` dan fallback frasa (`dashboard-app.mjs:1388-1391`). Lihat `KNOWN-ISSUES.md`.

---

## 4. Route map `landing/preview.mjs`

Map `routes` dibuat **sekali saat modul dimuat** (`:13-93`). Modul `.mjs` baru HARUS ditambahkan ke map ini (dan `scripts/build-static.mjs:11-38`) lalu server di-restart; kalau tidak → 404.

| Route | Handler | Bukti |
|---|---|---|
| `GET /`, `/landing`, `/landing/index.html` | 302 → `/landing/` | `:176-179` |
| `GET /landing/`, `/landing/world.html` | `world.html` | `routes :14-15` |
| `GET /masuk`, `/masuk/` | `auth.html` (meta `google-client-id` disuntik bila ada) | `:16-17`, `:276-281` |
| `GET /dashboard`, `/dashboard/` | `dashboard.html` | `:18-19` |
| `GET /profil/jepang/{jelajah,budaya,bahasa}/?` | `japan-topics.mjs` `renderJapanTopicPage` | `:182-199` |
| `GET /profil/<slug>/?` | `profile.mjs` `renderCountryProfile` (404 HTML untuk slug asing) | `:200-212`, `:415-423` |
| `GET /landing/profile/index.json` | `renderProfileIndex()` | `:215-228` |
| `GET /landing/profile/data/<ISO3>.json` | `renderCountryCard(id)` | `:10`, `:230-250` |
| `GET /landing/profile/basics/<ISO3>.json` | `renderCountryBasics(id)` | `:10`, `:235` |
| `GET /landing/profile/photos/<ISO3>/<slug>.webp` | file dari `landing/profile/photos/` via regex | `:11`, `:253-257` |
| `GET /landing/media/countries/<ISO3>.webp` | file `landing/media/countries/` | `:12`, `:254` |
| `POST /api/nara-study` | `nara-study-api.mjs` (sebelum method gate) | `:167-170` |
| Method selain GET/HEAD (non-API) | 405 `Allow: GET, HEAD` | `:171-174` |
| `/assets/geo/asia-admin0.geojson` | gzip negosiasi `Accept-Encoding`, 406 bila tak ada encoding cocok | `:263-272`, `atlasEncoding :95-108` |
| Static lainnya | `routes` map (`world.css`, semua `*.mjs`, media, vendor, geo) | `:20-93` |
| Tidak terdaftar | 404 (favicon → 204 bila ENOENT) | `:258-260`, `:289-291` |
| Header global | `Cache-Control: no-store`, `X-Content-Type-Options: nosniff` | `:164-165` |

**Port hunt & URL log**: `for portToTry = preferred .. min(preferred+9, 65535)`, abaikan `EADDRINUSE`, lanjut (`:297-304`); bila tetap gagal → `listen(server, 0)` (port acak OS) `:305`; URL dicetak `http://127.0.0.1:<port>/landing/` (`:307`, `:326`). Port diambil dari `process.env.PORT ?? 0` (`:325`). `jalankan.bat` mem-poll file stdout untuk membaca URL lalu membuka Chrome.

**API Nara** (`POST /api/nara-study`, `nara-study-api.mjs`):

| Kondisi | Status | Bukti |
|---|---|---|
| bukan POST | 405 | `:75-77` |
| Origin/Host bukan loopback lokal | 403 | `:78-80`, `hasLocalOrigin :30-35` |
| Content-Type bukan JSON | 415 | `:81-83` |
| body > 2048 byte | 413 | `:84-86`, `:91-93` |
| JSON/field tidak valid | 400 | `:95-100` |
| `TOKENROUTER_API_KEY` kosong | 503 | `:101-103` |
| > 8 permintaan/60 dtk atau ≥ 2 in-flight | 429 | `:106-110` |
| upstream non-OK | 429/504/502 | `:135-144` |
| timeout 24 dtk | 504 | `:114`, `:155-157` |
| sukses | 200 `{ advice }` | `:152` |

---

## 5. Build statis (`scripts/build-static.mjs`) → `dist/`

1. `rm -rf dist`, buat `landing/profile/{data,basics}`, `assets/geo` (`:84-87`).
2. `dist/index.html` redirect ke `/landing/` (`:90-103`).
3. Salin `landingFiles` (`:11-38`) ke `dist/landing/`; salin `world.html` → `dist/landing/index.html`; `auth.html` (inject Google client id) → `dist/masuk/index.html`; `dashboard.html` → `dist/dashboard/index.html`; favicon (`:106-124`).
4. `cp` rekursif `landing/{media,profile,vendor}` (`:40-44`, `:127-129`) dan `assets/geo/{country-catalog.json,asia-admin0.geojson,asia-context.geojson}` (`:46-50`, `:132-134`).
5. Pra-render: `dist/landing/profile/index.json` (`:138-143`); untuk tiap 48 negara: `profil/<slug>/index.html`, `landing/profile/data/<ID>.json`, `landing/profile/basics/<ID>.json` (`:148-173`); 3 ruang Jepang `profil/jepang/<topik>/index.html` (`:176-182`); `404.html` (`:184-185`).
6. Log: `BUILD OK · N profil HTML, N ruang Jepang, N kartu JSON, N paket Dasar, index (completeCount/total lengkap) -> dist/` (`:187`).

**Celah nyata (OPEN)**: `landingFiles` (`build-static.mjs:11-38`) belum memuat `world-landmarks.mjs`, padahal `world-ecosystem.mjs:8` mengimpornya. Konsekuensi: `dist/landing/world-ecosystem.mjs` punya impor relatif putus → `verify.ps1:85-97` (cek impor relatif di dist) gagal. Ditemukan 2026-12-25; lihat `KNOWN-ISSUES.md` K-15.

---

## 6. Gate `scripts/verify.ps1`

| Step | Aksi | Baris |
|---|---|---|
| 1/5 | cek `node -v` | `:7-12` |
| 2/5 | `node --check` semua `landing/**/*.mjs` (kecuali `vendor/`) + `scripts/**/*.mjs` | `:14-28` |
| 3/5 | `node --test @testFiles` (daftar eksplisit file `landing/test/*.test.mjs`) | `:30-40` |
| 4/5 | `node scripts/build-static.mjs` | `:42-46` |
| 5/5 | cek file wajib dist; jumlah `profil/` = `data/` = `basics/` = jumlah katalog; impor relatif di dist resolve; `.env` dan `nara-study-api.mjs` tidak ada di dist; nilai `TOKENROUTER_API_KEY` (≥8 char) tidak muncul di HTML dist | `:48-122` |
| sukses | `VERIFY PASS · N modul valid · N suite tes lulus · 48 negara lengkap di dist/ · 0 kebocoran rahasia.` exit 0 | `:125-126` |

---

## 7. 3D pipeline

```text
world-scene.mjs  mountWorld(canvas, options) :390
  ├─ WebGLRenderer :401
  ├─ ecosystem = createLivingEcosystem({project, sampleSurface, modelHeight, bounds}) :470-476
  │     ├─ createCountryLandmarks(...)         world-ecosystem.mjs:80-102
  │     │     world-landmarks.mjs: 48 LANDMARKS (id, name, lon, lat, rot, plinth, build(b))
  │     │     → parts[] → group per material → 28 Mesh (drawGroups), 21.272 tris, 656 parts
  │     │     → window.__sapaLandmarks {count, ids, names, triangles, parts, drawGroups, positions}
  │     ├─ compass rose + graticule, kapal, awan, burung, balon, motes, pip rute
  │     └─ api: update(dt), setContext({progress, countryZoom}), dispose()
  ├─ cloudBank (world-atmosphere.mjs)  setProgress(progress)  world-scene:885
  ├─ render(): ecosystem.setContext({ progress, countryZoom: visualZoom }) :888
  ├─ setActiveCountry(id) :1233  → updateOutline()
  └─ focusCountry(id)     :1239  → computeCountryFocus(id) :735 → zoom kamera ke bbox negara
```

Status 2026-12-25:
- Landmark 48/48 sudah digambar (`landing/evidence/landmarks-2026-12-25/verify-report.json`: count 48, triangles 21272, parts 656, drawGroups 28, 0 console/page error).
- **Highlight landmark saat negara aktif belum ada**: `setContext` hanya menerima `{progress, countryZoom}` (`world-ecosystem.mjs:795`), `world-scene.mjs:888` tidak mengirim `activeCountry`. Landmark statis, tidak pickable (`world-ecosystem` hanya menambah ke `root`).
- Bukti inspeksi: objek `window.__sapaLandmarks` (`world-landmarks.mjs:936-941`).

---

## 8. Storage & sesi

| Key | Media | Isi | Bukti |
|---|---|---|---|
| `sapa-asia.users.v1` | localStorage | daftar akun lokal + `passHash` SHA-256 (`'sapa-asia::'+secret`) | `auth.mjs:3`, `:54-65`, `:213-228` |
| `sapa-asia.session.v2` | localStorage | sesi non-demo `{id,name,email,avatar,provider,demo}` | `auth.mjs:5`, `:282-290` |
| `sapa-asia.session.v1` | localStorage | legacy, dihapus saat baca | `auth.mjs:4`, `:185` |
| `sapa-asia.demo-session.v2` | sessionStorage | sesi Akun Demo (hilang saat tab ditutup) | `auth.mjs:6`, `:334-339` |
| `sapa-asia.expedition.user.<userId>` | localStorage | progres ekspedisi per negara `{journal,training,dialogue,mission,missionStep,stamped}` | `auth.mjs:7`, `:352-373` |
| `sapa-asia.activity.v1.user.<userId>` | localStorage | log hari belajar, XP, cap | `dashboard-activity.mjs:1`, `:114-115` |
| `sapa-asia.dashboard.prefs.v1.<userId>` | localStorage | preferensi UI + `guidance` | `dashboard-app.mjs:232-259` |
| `sapa-asia.dashboard.extras.v1.<userId>` | localStorage | `savedPhrases`, `masteredCards`, `visitedCountries`, `bestStreak`, `drillCorrect` | `dashboard-app.mjs:288-311` |

**Auth modes**: (1) Akun Demo — `loginDemo()` menulis sessionStorage; (2) akun lokal email+sandi (hash SHA-256 fallback FNV); akun contoh `nara@sapaasia.id` / `sapaasia123` (`auth.mjs:19-24`); (3) Google Identity Services opsional — `loadGoogleIdentityScript()` memuat `accounts.google.com/gsi/client` (`:8`, `:115-153`), `decodeGoogleJwt()` hanya parse payload base64, tidak verifikasi tanda tangan (klien-only, `:89-113`). Client ID dari `<meta name="google-client-id">` (disuntik preview/build) atau `auth-config.mjs`.

**`.env`** (tidak di-commit; `.gitignore:7-8`, `.env.example`): `GOOGLE_CLIENT_ID` (opsional), `TOKENROUTER_API_KEY` (opsional; hanya dipakai preview Node, tidak pernah masuk `dist/` — dicek `verify.ps1:99-122`).

---

## 9. Diagram alur request panel (dashboard Atlas)

```text
klik/tap negara di canvas (atau chip tetangga / region list)
        │
        ▼
selectMapCountry(countryId)              dashboard-app.mjs:658
  ├─ state.selectedMapId = countryId
  ├─ world3D.setActiveCountry(id); world3D.focusCountry(id)     :678-679
  ├─ renderAtlasHud(); updatePinPositions()                     :680-681
  └─ await renderAtlasInspector()                                :683
            │
            ├─ pfUi.token += 1; toggle .is-country-open          :1574-1576
            ├─ tidak ada negara → render .mission-mini-dock (3 tombol) :1587-1605
            ├─ negara sama → pertahankan pfUi.tab/sheet/quiz; beda → reset tab='tempat', sheet='half'
            ├─ cat = state.catalogById.get(id) → paintCatalogFallback bila absen :1627-1631
            ├─ fact=ASIA_FACTS[id], lab=FEATURED_LAB[id], exp=expeditionCountriesById.get(id)
            ├─ catat extras.visitedCountries (persist per klik)   :1637-1640
            ├─ tidak ada cache → paintInspector(phase:'loading') skeleton   :1642-1646
            ├─ Promise.all([getCountryCard(id), getCountryBasics(id)])      :1647
            │       GET /landing/profile/data/<ID>.json    → cardCache
            │       GET /landing/profile/basics/<ID>.json  → basicsCache
            ├─ guard token / negara ganti                          :1648
            └─ paintInspector(phase:'settled')
                     ├─ state = loading | error | partial | ready   :1363-1372
                     ├─ hero foto (cardData.photo → lab.photo → getCountryPhoto)
                     ├─ caption + kredit; lead = cardData.summary
                     ├─ strip 4 fakta (Ibu kota, Bahasa, Mata uang dari basics.geografi.facts, Kawasan)
                     ├─ kartu frasa (basics.subjects.frasa.phrase → FEATURED_LAB → ASIA_FACTS)
                     ├─ tab Tempat/Budaya/Etika (basics.subjects[id]; etika dari lab/fact)
                     ├─ galeri foto cardData.photos + panah
                     ├─ kuis 1 pertanyaan (region vs 2 region lain, seed countryId)
                     ├─ jalur belajar: 4 tahap misi (exp) ATAU 4 topik Dasar (basics)
                     ├─ tetangga (fact.neighbors difilter katalog, max 3)
                     └─ footer sticky: Baca Dasar (primary) + ikon Meja/Tantangan + ikon profil
            │
            └─ event delegation di #atlas-inspector (klik + keydown): installInspectorEvents :1653
```

State UI panel ada di objek `pfUi` (`:898-906`): `tab`, `quiz` per negara, `sheet` (`peek|half|full`), `token`, `countryId`, `returnFocus`, `phrase`.

---

## 10. Dokumen terkait

- `PROFILE-PANEL-AUDIT.md` — audit v1 + gap list P0/P1/P2.
- `PROFILE-PANEL-DESIGN.md` — blueprint panel v2 (§10 kontrak DOM/CSS/data/wiring).
- `PROFILE-CONTENT-CONTRACT.md` — kontrak konten 48 negara (skema v2 profiles + dossiers).
- `PROFILE-PANEL-RESEARCH.md` — riset referensi.
- `docs/IMPLEMENTATION-PLAN.md`, `docs/WORKFLOW.md`, `docs/QA-VERIFICATION.md`.
- `KNOWN-ISSUES.md`, `DECISION_LOG.md`, `ENGINEERING-LESSONS.md`, `REJECTED-APPROACHES.md`.
