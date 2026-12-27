# QA-VERIFICATION — Cara Membuktikan Pekerjaan

Panduan praktis verifikasi repo Sapa Asia. Semua perintah diuji di Windows + PowerShell 5.1 + Node 24.

---

## 1. Perintah dasar

### 1.1 Jalankan server preview

```powershell
node landing\preview.mjs
```

- Stdout mencetak `http://127.0.0.1:<port>/landing/` (`landing/preview.mjs:307,326`).
- Port default `0` (port acak OS) bila `PORT` tidak diset (`:325`). Set port sendiri untuk lane tes:

```powershell
$env:PORT = '4430'
node landing\preview.mjs
```

- **Port hunt**: `EADDRINUSE` → coba `PORT+1` … `PORT+9`, lalu port acak OS (`:297-305`). Tidak pernah menggagalkan start karena port penuh.
- Alternatif Windows satu klik: `jalankan.bat` (memulai server, membaca URL dari stdout, membuka Chrome, menunggu proses server).
- Server di background (survive sesi CLI):

```powershell
Start-Process cmd.exe /c 'node landing\preview.mjs > landing\evidence\<bukti>\server.log 2>&1'
```

- Stop server (cek pemilik port dulu, jangan matikan server user lain):

```powershell
Get-NetTCPConnection -LocalPort 4430 -State Listen | Select-Object OwningProcess
Stop-Process -Id <pid>
```

- **Restart setelah menambah route/module**: `routes` Map di `preview.mjs:13-93` dibuat sekali saat boot → route baru 404 sampai restart.

### 1.2 Login demo (QA dashboard)

1. Buka `/masuk?next=%2Fdashboard` → server mengembalikan `auth.html` (`preview.mjs:16-17`).
2. Tunggu `#auth-desk-stage` siap (`data-desk-render="ready"` atau `"poster"` tanpa WebGL).
3. Klik `#demo-login-btn:enabled` (tombol di `landing/auth.html:150`).
4. URL berpindah ke `/dashboard`; onboarding muncul (`#dashboard-onboarding`) → pilih `[data-onboarding-guidance="undecided"]` lalu `[data-onboarding-enter]`.
5. Tunggu `#app-shell` tidak hidden dan `data-view` sesuai.

Pola persis: `landing/qa/dashboard-browser.mjs:83-100`. **Jangan melemahkan auth untuk testing.**

### 1.3 Sintaks

```powershell
node --check landing\dashboard-app.mjs
node --check landing\world-landmarks.mjs
```

### 1.4 Test suite (daftar file eksplisit WAJIB)

```powershell
$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName
node --test $files
```

9 file: `auth`, `country-basics`, `dashboard-activity`, `dashboard-country-starter`, `nara-study-api`, `preview`, `profile`, `world-country-geometry`, `world`. Hasil terakhir 2026-12-25: **22 tests / 22 pass / 0 fail** (durasi ~5,2 dtk). `node --test landing\test` (path folder) **tidak** jalan — pakai daftar file (lihat `verify.ps1:31-37`).

### 1.5 Build statis

```powershell
node scripts\build-static.mjs
```

Output sukses: `BUILD OK · 48 profil HTML, 3 ruang Jepang, 48 kartu JSON, 48 paket Dasar, index (48/48 lengkap) -> dist/` (`scripts/build-static.mjs:187`). Build **menghapus dan menulis ulang `dist/`** (`:84`).

### 1.6 Gate rilis

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\verify.ps1
```

| Step | Isi | Baris |
|---|---|---|
| 1/5 | `node -v` tersedia | `verify.ps1:7-12` |
| 2/5 | `node --check` semua `.mjs` di `landing/` (kecuali `vendor/`) + `scripts/` | `:14-28` |
| 3/5 | `node --test` seluruh `landing\test\*.test.mjs` | `:30-40` |
| 4/5 | `node scripts\build-static.mjs` | `:42-46` |
| 5/5 | file wajib dist ada; jumlah `dist\profil\` = `data\*.json` = `basics\*.json` = jumlah katalog (48); impor relatif di `dist\landing\**\*.mjs` resolve; `.env` & `nara-study-api.mjs` tidak di dist; nilai `TOKENROUTER_API_KEY` (≥8 char) tidak muncul di HTML dist | `:48-122` |

Output sukses: `VERIFY PASS · <N> modul valid · <N> suite tes lulus · 48 negara lengkap di dist/ · 0 kebocoran rahasia.` exit 0 (`:125-126`). Gagal → `Write-Error` + exit 1 (`:127-129`).

> Catatan 2026-12-25: `world-landmarks.mjs` sempat belum masuk `landingFiles` build — sudah ditambahkan (`scripts/build-static.mjs:33`) dan `verify.ps1` exit 0 (`KNOWN-ISSUES.md` K-08 CLOSED).

---

## 2. Playwright

Modul tersedia lokal (terverifikasi ada):

```powershell
$env:SAPA_PLAYWRIGHT = "$env:TEMP\opencode\pw-runner\node_modules\playwright-core\index.mjs"
```

Chromium terpasang di `%LOCALAPPDATA%\ms-playwright\chromium-*` (terverifikasi ada). Launch args (pola `landing/qa/atlas-browser.mjs:11-13`):

```js
const { chromium } = await import(
  process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core'
);
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
```

### 2.1 Pola skrip singkat

```js
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output] = process.argv.slice(2);
const { chromium } = await import(pathToFileURL(process.env.SAPA_PLAYWRIGHT).href);
const viewport = { width: 375, height: 812 };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const mobile = viewport.width <= 768;
const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'no-preference' });
const report = { console: [], pageErrors: [], badResponses: [] };
page.on('console', m => { if (['error', 'warning'].includes(m.type())) report.console.push(m.text()); });
page.on('pageerror', e => report.pageErrors.push(String(e)));
page.on('response', r => { if (r.status() >= 400) report.badResponses.push({ url: r.url(), status: r.status() }); });

await page.goto(base);                       // base = http://127.0.0.1:<port>/landing/
await page.waitForFunction(() => document.documentElement.scrollWidth === window.innerWidth);
await page.screenshot({ path: join(output, '375-hero.png') });
assert.equal(report.console.length, 0);
await writeFile(join(output, '375-report.json'), JSON.stringify(report, null, 2));
await browser.close();
```

Acuan lengkap: `landing/qa/atlas-browser.mjs`, `landing/qa/dashboard-browser.mjs`, `landing/evidence/landmarks-2026-12-25/verify.mjs`, `landing/evidence/profile-panel-2026-12-25/verify.mjs`.

### 2.2 Viewport standar

| Label | Ukuran | Catatan |
|---|---|---|
| HP | `375 × 812` | `hasTouch: true, isMobile: true`; touch-only (lihat §5 tap) |
| Tablet | `768 × 1024` | `hasTouch: true, isMobile: true`; breakpoint sheet ≤900 |
| Desktop medium | `1024 × 768` | mouse; panel 440px (901–1180) |
| Desktop | `1440 × 900` | mouse; panel 480px |

`atlas-browser.mjs` memetakan lebar → tinggi: `375→812, 768→1024, 1440→900` (`:10`). Untuk 1024 pakai skrip evidence panel (`profile-panel-2026-12-25/verify.mjs`).

### 2.3 Yang wajib dicek tiap run UI

- `console` error/warning collector — target **0 error**.
- `pageerror` — target **0**.
- `response.status >= 400` — target **0** pada alur normal (kecuali skenario error yang disengaja).
- Overflow horizontal: `document.documentElement.scrollWidth === window.innerWidth` (pola `atlas-browser.mjs:280-284`).
- Screenshot per viewport ke `landing/evidence/<topik>-<tanggal>/`.

### 2.4 Menjalankan harness QA repo

| Harness | Perintah |
|---|---|
| Atlas 3D landing | `node landing/qa/atlas-browser.mjs <LANDING_URL> <EVIDENCE_DIR> [375\|768\|1440]` |
| Landing lengkap | `node landing/qa/landing-browser.mjs <LANDING_URL> <EVIDENCE_DIR> [desktop\|tablet\|mobile\|reduced\|fallback\|nojs]` |
| Galeri panel negara | `node landing/qa/country-gallery-browser.mjs <LANDING_URL> <EVIDENCE_DIR> [375 768 1440]` |
| Perjalanan/Meja | `node landing/qa/journey-browser.mjs <LANDING_URL> <EVIDENCE_DIR> [WIDTH] [normal\|reduced\|webgl-disabled\|asset-failure\|loading]` |
| Dashboard | `node landing/qa/dashboard-browser.mjs <PREVIEW_URL> <OUTPUT_DIR> [375 768 1440]` |
| Onboarding F1 | `node landing/qa/dashboard-onboarding-browser.mjs <PREVIEW_URL> <OUTPUT_DIR> [375 768 1440]` |
| Dasar F2 | `node landing/qa/dashboard-basics-browser.mjs <PREVIEW_URL> <OUTPUT_DIR> [375 768 1440]` |
| Jurnal | `node landing/qa/dashboard-journey-browser.mjs <PREVIEW_URL> <OUTPUT_DIR> [375 768 1440]` |
| Nara | `node landing/qa/nara-browser.mjs <LANDING_URL> <OUTPUT_DIR> [320 375 667 768 1440]` |
| Nara practice | `node landing/qa/nara-practice-browser.mjs <PREVIEW_URL> <OUTPUT_DIR> [375 768 1440]` |

Flag lingkungan (dari `TODO.md:44`, `:82`): `SAPA_DASHBOARD_NO_WEBGL=1`, `SAPA_ONBOARDING_MALFORMED=1`, `SAPA_ONBOARDING_STORAGE_FAILURE=1`, `SAPA_DASHBOARD_EXPECT_AI=1`. `atlas-browser.mjs` memakai URL landing (`/landing/`), `dashboard-browser.mjs` memakai origin preview.

---

## 3. Menguji 4 state

| State | Cara memicu | Yang harus terlihat | Bukti contoh |
|---|---|---|---|
| **Loading** | Tahan respons: `page.route('**/landing/profile/data/*.json', r => setTimeout(() => r.continue(), 1500))` atau tahan `basics` | Skeleton `.pf-skel`, `role="status"` "Memuat profil …", `aria-busy`; tanpa teks kosong | `landing/evidence/profile-panel-2026-12-25/state-loading.png` |
| **Empty** | Negara tanpa data: ID katalog tak dikenal / katalog gagal dimuat | Pesan eksplisit + jalan keluar (tombol "Kembali ke peta"/"Cari negara"); **bukan** panel kosong | state `paintCatalogFallback` (`dashboard-app.mjs:1321`) |
| **Error** | `page.route('**/landing/profile/{data,basics}/*.json', r => r.abort())` → `bothFailed` | Kartu error `role="alert"` + tombol "Coba lagi" (`#pf-retry` / `[data-pf-retry]`) + link profil | `landing/evidence/profile-panel-2026-12-25/state-error.png` |
| **Partial** | Stub `basics/<ID>.json` → 404, atau `photos.length < 4`, atau `complete:false` | `.pf-partial-note` + data yang tersisa tetap tampil; tidak crash | `landing/evidence/profile-panel-2026-12-25/state-partial.png` |

Catatan implementasi: state dihitung di `paintInspector` (`dashboard-app.mjs:1363-1372`) → `pfState = loading | error | partial | ready`. Retry menghapus `cardCache` + `basicsCache` lalu render ulang (`:1698-1705`).

Uji state untuk area lain: `TODO.md:149` (katalog/tekstur tertunda, pencarian kosong, galat aset atlas, profil parsial, WebGL nonaktif) dan harness `journey-browser.mjs` mode `loading|asset-failure|webgl-disabled`.

---

## 4. Checklist acceptance per area

### 4.1 Landing 3D

- [ ] Hero tampil, atlas relief dapat di-hover (desktop) / diketuk (mobile); label negara muncul.
- [ ] Klik negara → panel negara → tautan profil 200; kembali memulihkan pilihan.
- [ ] Lima kawasan dapat dipilih; pencarian 48 negara; hasil kosong menonaktifkan tombol.
- [ ] WebGL mati → poster + kontrol HTML tetap jalan (`SAPA_DASHBOARD_NO_WEBGL=1` / mode `webgl-disabled`).
- [ ] 0 console error, 0 failed request, `scrollWidth === innerWidth` di 375/768/1440.
- [ ] Bukti: `landing/evidence/2026-12-20-landing/verified/*`, `pin/375-browser.json` (21 checks), `atlas-browser` per lebar.

### 4.2 Dashboard Atlas

- [ ] Login demo → onboarding → `/dashboard` `data-view` berubah sesuai navigasi.
- [ ] Atlas siap: `#atlas-stage[data-atlas-state="ready"]` (atau `"poster"` tanpa WebGL).
- [ ] Klik negara → `.atlas-inspector.is-country-open`; tanpa negara → `.mission-mini-dock` dengan 3 tombol dock (`dashboard-app.mjs:1587-1615`).
- [ ] 48 negara dapat dipilih lewat peta / region list / pencarian.
- [ ] 4 state inspector (loading/error/partial/ready) terbukti.
- [ ] Bukti: `landing/evidence/dashboard-onboarding/final/matrix.json`, `dashboard-basics/final/matrix.json`.

### 4.3 Panel v2 (P6)

Checklist penuh: `PROFILE-PANEL-DESIGN.md:701-713`. Ringkas:

- [ ] Ukuran panel 480px ±1 di 1440×900; 440px di 1024×768; bottom sheet di 768 dan 375; tidak overflow horizontal di 375.
- [ ] Kerapatan: 1440×900 memuat hero+caption+lead+fakta+frasa tanpa scroll di `.pf-scroll`.
- [ ] Tanpa ruang mati: tidak ada spacer; tiap blok punya isi atau `.pf-missing` 1 baris; grep `inspector-dossier` = 0 di markup baru.
- [ ] Semua 48 negara: fakta, frasa, tab, galeri (4 foto), kuis, jalur belajar, tetangga dirender dari data nyata; tahap misi hanya JPN/IDN/KOR.
- [ ] 4 state terbukti di browser + retry/jalan keluar.
- [ ] A11y: tab keyboard ArrowLeft/Right/Home/End; Escape menutup panel + kembalikan fokus; `aria-pressed` Simpan; `aria-busy`; target ≥44px di 375.
- [ ] Motion: grep `transition: all` = 0 di blok baru; `prefers-reduced-motion` mematikan animasi.
- [ ] Anti-slop: tanpa emoji, tanpa gradient di luar scrim hero, tanpa `backdrop-filter` baru, `uislop_scan` ≤ 25.
- [ ] Bukti: screenshot 375/768/1024/1440, console 0 error, klik happy path + error path (retry).

Status harness saat ini (2026-12-25, pasca-fix @fixer): `landing/evidence/profile-panel-2026-12-25/verify-report.json` → `status: PASS`, 9 checks (1440/1024/768/375 + 4 state), `errors: []`; tes 22/22; `verify.ps1` exit 0. P6 `✅`.

### 4.4 Profil 48 negara

- [ ] `/landing/profile/index.json` → `{total:48, completeCount:48}`.
- [ ] `/profil/<slug>` 48/48 HTTP 200; `/profil/negara-tidak-terdaftar` 404 (pola `profile.test.mjs:282-285`).
- [ ] `/landing/profile/data/<ID>.json` 48/48 `complete:true`, `photos` 4; `/basics/<ID>.json` 48/48 `complete:true`, 4 `subjects`.
- [ ] `/profil/jepang/{jelajah,budaya,bahasa}` HTTP 200 (3 ruang).
- [ ] Kredit foto + lisensi tampil; foto gagal → state galat (lihat `landing/evidence/2026-12-11-profile-layout/qa/after/failure-states.json`).

### 4.5 48 landmark 3D

- [ ] `window.__sapaLandmarks` → `count:48`, `ids` 48 unik, `drawGroups:28`, `triangles:21272` (`landing/world-landmarks.mjs:925-941`; `landing/evidence/landmarks-2026-12-25/verify-report.json`).
- [ ] Screenshot fokus 8 negara (`focus-ARE/CHN/IDN/IND/JPN/KAZ/KOR/THA.png`) + overview 1440; 0 console error, 0 page error, 0 failed request.
- [ ] FPS: laporan lama mencatat `fps: 5` (swiftshader software) — FPS GPU nyata **belum diukur** (TODO `P5` risiko; `TODO.md:20`).
- [ ] Highlight landmark saat negara aktif: **belum ada** di kode (`world-ecosystem.mjs:795`, `world-scene.mjs:888`) — jangan diklaim lulus.

---

## 5. Gotcha Windows / PowerShell nyata

1. **Path .NET tidak ikut `cd`** — `[IO.File]`/`[IO.Directory]` pakai path absolut; `Push-Location` hanya mengubah proses PowerShell (`verify.ps1:3-4` memakai `$PSScriptRoot`).
2. **Quoting inline `node -e "..."`** dari PowerShell sering korup (quote bersarang). Solusi: tulis file `.mjs` lalu `node file.mjs` (pola probe di `%TEMP%\opencode\`).
3. **Output besar ke-garble** dan redirect `*>`/`2>&1 > file` membuat UTF-16. Solusi: skrip menulis output sendiri (`Out-File -Encoding ascii` / `writeFile`), lalu baca via read tool.
4. **Route map fixed saat boot** — tambah route `.mjs` di `landing/preview.mjs:13-93` dan `scripts/build-static.mjs:11-38`, lalu restart server.
5. **Server background** — `Start-Process cmd.exe /c 'node landing\preview.mjs > log 2>&1'` bertahan setelah sesi CLI mati; `Start-Process powershell -Command ...` bisa ikut mati.
6. **`verify.ps1` wajib ber-BOM** (PS 5.1): BOM hilang → em-dash di skrip jadi mojibake. Jangan tulis ulang file dengan encoding lain.
7. **Tes butuh daftar file eksplisit** — `node --test landing\test` gagal; pakai `Get-ChildItem -Filter '*.test.mjs'` → `.FullName`.
8. **`playwright tap()` artefak** — `landing/qa/atlas-browser.mjs:271` memakai `sing.tap()` untuk mobile (pin Singapura). `TODO.md:108-112` mencatat: setelah geser layar, browser mengirim touch tanpa klik lanjutan (375px); pin mengecek akhir ketukan; dan saat berpindah dari sentuh/keyboard ke mouse di 375px, klik pin yang masih bergerak saat kamera kembali gagal (mixed-pointer). Jangan mencampur mode input dalam satu run; tunggu kamera/pin stabil.
9. **Menunggu tombol enabled, bukan visible** — tombol disabled saat loading (contoh `#demo-login-btn:enabled`, `dashboard-browser.mjs:87`).
10. **`Get-NetTCPConnection -LocalPort <port>`** untuk cek pemilik port sebelum `Stop-Process`; jangan matikan server user lain.
11. **Build menulis `dist/`** yang di-gitignore (`.gitignore` bagian Build & cache) — aman diulang, tapi jangan jalankan `next/npm build` paralel (tidak relevan; repo tanpa dependency).
12. **File foto harus ditulis dulu** sebelum JSON yang merujuknya diverifikasi (insiden China 404, `TODO.md:218`).

---

## 6. Bukti minimum dalam laporan

Setiap klaim UI/data wajib melampirkan:

1. Output perintah mentah: `node --test` (jumlah pass/fail), `node scripts\build-static.mjs` (baris `BUILD OK`), `verify.ps1` (`VERIFY PASS · ...`), `node --check`.
2. `path:baris` untuk klaim kode (mis. `dashboard-app.mjs:1360`).
3. Screenshot per viewport: 375×812, 768×1024, 1024×768, 1440×900 (folder `landing/evidence/<topik-tanggal>/`).
4. JSON bukti: `verify-report.json` / `matrix.json` berisi `console`, `pageErrors`, `failedRequests`, `checks`, `viewport`, `status`.
5. Untuk 48 negara: angka probe (`48/48`, `complete:true`, jumlah file).
6. Status jujur (`PASS`/`FAILED`/`INCOMPLETE`/`UNVERIFIED`/`BLOCKED`) dan yang belum teruji (mis. perangkat fisik, Safari iOS, FPS GPU nyata, suara TTS aktual).
