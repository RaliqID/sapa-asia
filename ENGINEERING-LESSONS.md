# ENGINEERING-LESSONS — Sapa Asia

Pelajaran teknis dari insiden nyata di repo ini. Format: gejala → penyebab → bukti → aturan pencegahan. Nominasi baris = working tree 2026-12-25 (P6 belum commit).

---

## 1. CSS: selector lebih spesifik mengalahkan media query

- **Gejala**: di 375px panel negara terpilih melebar 339px (bocor 36px ke kanan); di 768px panel 388px menyisakan ±380px ruang kosong.
- **Penyebab**: `.atlas-inspector.is-country-open { width: min(388px, calc(100vw - 36px)); justify-content: center; }` (`dashboard.css:1010-1013`, spesifisitas 0,2,0) mengalahkan `.atlas-inspector { width: 100%; }` di dalam `@media (max-width: 900px)` (`dashboard.css:2569-2577`, 0,1,0). Media query tidak menambah spesifisitas.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:159` (angka 339px/388px); aturan nyata `dashboard.css:1010-1013`, `:2569-2577`.
- **Perbaikan v2 (uncommitted)**: di blok akhir `@media (max-width: 900px)` ditulis `.atlas-inspector.is-country-open { width: 100%; justify-content: flex-end; }` (`dashboard.css:4877`) — spesifisitas sama, urutan sumber lebih akhir sehingga menang. Aturan lama belum dihapus.
- **Aturan**: di dalam media query, tulis selector dengan spesifisitas **≥** selector yang mau dikalahkan; jangan andalkan urutan file kalau aturan lama masih ada; tambahkan uji `scrollWidth === innerWidth` di 375.

## 2. Route map server fixed saat boot

- **Gejala**: file `.mjs` baru 404 walau filenya ada di disk.
- **Penyebab**: `landing/preview.mjs` menyimpan `routes = new Map([...])` di level modul (`:13-93`) dan hanya melayani path yang ada di map (`:255-260`). Menambah file tidak menambah route sampai entri map diubah dan server di-restart.
- **Bukti nyata**: route `/landing/world-landmarks.mjs` ditambahkan di `preview.mjs:40` (diff uncommitted) setelah `world-ecosystem.mjs:8` mengimpornya. Modul build statis `landingFiles` (`scripts/build-static.mjs:11-38`) **belum** memuat `world-landmarks.mjs` → K-08 di `KNOWN-ISSUES.md`.
- **Aturan**: setiap modul `.mjs` baru didaftarkan di **tiga** tempat: `landing/preview.mjs` routes, `scripts/build-static.mjs` `landingFiles`, dan (bila HTML) route path; restart server; `verify.ps1` step 5 akan menangkap impor relatif putus di `dist/`.

## 3. Handler mati: listener menempel ke elemen yang tidak pernah dirender

- **Gejala**: "Simpan Frasa" tidak menyimpan apa pun; tombol audio tidak bereaksi.
- **Penyebab**: v1 memasang listener `#insp-speak-btn` dan `#insp-save-phrase` (`dashboard-app.mjs:1090-1092`, `:1096-1105` di HEAD) padahal template lama tidak pernah merender kedua id itu. `extras.savedPhrases` tidak punya penulis lain sehingga vault selalu kosong.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:52` (handler mati), `:223` (P0-3); v2 kini merender tombol di `.pf-phrase-actions` (`dashboard-app.mjs:1470-1474`) dan menangani klik lewat delegasi (`:1728-1732`).
- **Aturan**: sebelum menempel listener, pastikan id/selector ada di markup yang dirender (grep template); utamakan **satu event delegation** di container (`installInspectorEvents :1653`) daripada listener per-render yang bisa duplikat setelah re-render.

## 4. `renderCountryCard` hanya mengirim sebagian field

- **Gejala**: panel v1 tidak bisa menampilkan frasa/tab karena datanya tidak pernah datang dari `/data`.
- **Penyebab**: `renderCountryCard(id)` (`profile.mjs:169-180`) return `{id, summary, photo, photos, complete}` — `facts`, `sections`, `phrase`, `location` tidak ikut. Data frasa 48/48 ada di `ASIA_FACTS` dan `/basics`.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:60`, `:225`; kontrak `PROFILE-PANEL-DESIGN.md:611-639`; perbaikan v2: `getCountryBasics` fetch `/landing/profile/basics/<ID>.json` (`dashboard-app.mjs:950-964`) dan `Promise.all` di `:1647`.
- **Aturan**: baca bentuk return aktual sebelum merancang UI; jangan asumsikan endpoint membawa semua field.

## 5. `cardData.complete` diabaikan = tidak ada state partial

- **Gejala**: negara dengan data tidak lengkap tampil seperti normal tanpa penanda; fetch gagal → fallback senyap.
- **Penyebab**: v1 `.catch(() => null)` lalu fallback `fact` tanpa indikasi error/retry; flag `complete` dari API (`profile.mjs:178`) tidak dipakai di inspector.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:152-153`; v2: `paintInspector` menghitung `partial` dari `cardsFailed || basicsFailed || complete===false || photos<4 || subjects<4` (`dashboard-app.mjs:1363-1372`), ada `#pf-retry` (`:1698-1705`).
- **Aturan**: endpoint yang mengirim flag kualitas (`complete`) wajib dipakai UI; jangan `catch(() => null)` tanpa surface error.

## 6. Dead branch `.inspector-plate`

- **Gejala**: CSS untuk negara tanpa foto (`dashboard.css:1241-1284`, komentar "42 Non-Photo Countries") tidak pernah aktif.
- **Penyebab**: 48/48 negara punya foto (`cardData.photo` → `FEATURED_LAB.photo` → `getCountryPhoto`), sehingga kondisi `!photoSrc` tidak pernah benar di v1.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:31`, `:141`; `asia-facts.mjs:533-552` (`getCountryPhoto` 48/48).
- **Status v2**: fallback silhouette tetap disiapkan untuk kasus foto gagal (`dashboard-app.mjs:1378`, `:1431-1433`) — wajar sebagai defensive, bukan dead; komentar CSS usang belum dibersihkan (P2-5).
- **Aturan**: sebelum menulis fallback, cek apakah kondisi bisa terjadi (probe data 48/48); kalau tidak, tandai/hapus.

## 7. `verify.ps1` butuh BOM (PowerShell 5.1)

- **Gejala**: karakter non-ASCII di pesan skrip rusak saat dibaca PS 5.1.
- **Penyebab**: PS 5.1 membaca file tanpa BOM sebagai ANSI (cp1252), bukan UTF-8. `scripts/verify.ps1` saat ini ber-BOM `EF BB BF` dan memakai U+00B7 (`·`) di pesan `VERIFY PASS` (`verify.ps1:125`).
- **Bukti**: byte awal file = `EF BB BF`; satu-satunya char non-ASCII: U+00B7 (diperiksa 2026-12-25).
- **Aturan**: jangan tulis ulang `verify.ps1` dengan encoding tanpa BOM; kalau mengedit, simpan sebagai UTF-8 with BOM atau hindari karakter non-ASCII. Hal yang sama berlaku untuk `*.ps1` lain.

## 8. Playwright `tap()` artefak di QA atlas

- **Gejala**: di 375px setelah menggeser layar, ketukan pin Singapura tidak membuka panel; pada percobaan mixed pointer, klik pin yang masih bergerak saat kamera kembali gagal.
- **Penyebab**: browser mengirim event sentuh tanpa klik lanjutan setelah scroll; Playwright `tap()` di harness (`landing/qa/atlas-browser.mjs:271`) tidak meniru kondisi stabil; pin bergerak selama animasi kamera kembali.
- **Bukti**: `TODO.md:108-112` (deskripsi + link evidence `mesh-verified/375-browser.json`, `pin/375-mixed-pointer.txt`, `pin/375-settled.txt`); harness: `atlas-browser.mjs:268-278` (`sing.tap()` untuk `mobile`, `sing.click()` untuk desktop).
- **Aturan**: pisahkan run touch-only dan mouse; tunggu kamera/pin stabil sebelum interaksi; di produk, pin mengecek akhir ketukan, jarak gerak, dan target di bawah jari (bukan hanya event click).

## 9. `tap` vs `click` butuh konteks touch

- **Gejala**: `locator.tap()` melempar error bila context tidak punya `hasTouch`.
- **Penyebab**: Playwright mensyaratkan `hasTouch: true` untuk `tap()`; touchscreen koordinat pakai `page.touchscreen.tap(x, y)`.
- **Bukti**: harness memilih `mobile = viewport.width <= 768` → `hasTouch: mobile, isMobile: mobile` (`atlas-browser.mjs:14-15`), `activate = locator => touch ? locator.tap() : locator.click()` (`dashboard-browser.mjs:54`, `dashboard-basics-browser.mjs:72`, `dashboard-onboarding-browser.mjs:78`, `dashboard-journey-browser.mjs:85`).
- **Aturan**: satu helper `activate(locator)`; jangan `tap()` di context desktop.

## 10. Tes Node butuh daftar file eksplisit

- **Gejala**: `node --test landing\test` tidak menemukan tes yang diharapkan.
- **Penyebab**: `node --test` tanpa argumen hanya memindai pola default; path folder Windows perlu ditangani sebagai daftar file.
- **Bukti**: `scripts/verify.ps1:31-37` mengumpulkan `Get-ChildItem ... -Filter '*.test.mjs' | ForEach-Object { $_.FullName }` lalu `node --test @testFiles`; `AGENTS.md` §3 memerintahkan hal sama.
- **Aturan**: selalu `$files = (Get-ChildItem 'landing\test' -Filter '*.test.mjs').FullName; node --test $files`.

## 11. Konvensi folder evidence + JSON kegagalan apa adanya

- **Gejala**: bukti QA tersebar, sulit dibandingkan antar-putaran; kegagalan hilang.
- **Penyebab**: bukti disimpan ad-hoc tanpa struktur.
- **Perbaikan yang berlaku**: folder `landing/evidence/<topik-tanggal>/` berisi screenshot + `verify-report.json`/`matrix.json` + `server.log`; harness kadang disimpan di folder yang sama (`landmarks-2026-12-25/verify.mjs`, `profile-panel-2026-12-25/verify.mjs`). Laporan gagal ditulis apa adanya: `profile-panel-2026-12-25/verify-report.json` berisi `"status": "FAILED"` + `failure` stack `locator.click ... #pf-quiz-retry ... element is outside of the viewport`.
- **Aturan**: satu folder per topik-tanggal; JSON wajib memuat `console`, `pageErrors`, `failedRequests`/`badResponses`, `checks`, `viewport`; jangan edit status jadi PASS tanpa perbaikan nyata.

## 12. `window.__sapaLandmarks` untuk inspeksi 3D

- **Gejala**: sulit membuktikan 48 landmark benar-benar ada di scene tanpa membaca seluruh file.
- **Solusi**: `createCountryLandmarks` mengekspos `window.__sapaLandmarks = {count, ids, names, triangles, parts, drawGroups, positions, groupName}` (`world-landmarks.mjs:935-942`).
- **Bukti**: harness `landmarks-2026-12-25/verify.mjs` melaporkan `count 48`, `triangles 21272`, `parts 656`, `drawGroups 28` di `verify-report.json`.
- **Aturan**: ekspos statistik scene ke `window.__*` untuk QA, dan kumpulkan lewat `page.evaluate`; jangan klaim geometri ada tanpa angka ini.

## 13. Perluasan registry tanpa memperluas kontrak parameter = fitur menggantung

- **Gejala**: landmark 48 sudah digambar, tapi tidak ada highlight saat negara di-zoom.
- **Penyebab**: `setContext` masih hanya menerima `{progress, countryZoom}` (`world-ecosystem.mjs:795`) dan `world-scene.mjs:888` tidak mengirim `activeCountry`; registry (`world-landmarks.mjs`) selesai lebih dulu dari wiring scene.
- **Bukti**: `PROFILE-PANEL-AUDIT.md:186-190`, `:210`; `world-ecosystem.mjs:795-806`; `world-scene.mjs:888`.
- **Aturan**: bila menambah registry (landmark/negara/topik), sekaligus tambahkan parameter context + test/verifikasi puas; jangan tandai task `Done` sebelum wiring-nya diverifikasi.

## 14. Baris kode bergeser saat file besar ditulis ulang

- **Gejala**: rujukan `dashboard-app.mjs:895-1118` dari audit v1 tidak lagi menunjuk `renderAtlasInspector`.
- **Penyebab**: P6 menambah ±1.017 baris di working tree (HEAD 2.785 → 3.430 baris); fungsi pindah (`renderAtlasInspector` kini `:1572`).
- **Bukti**: `git diff --stat` (`landing/dashboard-app.mjs | 1017 +++---`); `git show HEAD:landing/dashboard-app.mjs` 2.785 baris vs working tree 3.430.
- **Aturan**: dokumen mengutip **nama fungsi + baris** dan menulis tanggal; verifikasi ulang baris dengan `Select-String` sebelum mengutip; jangan salin angka baris audit lama tanpa cek.

## 15. `toNonIndexed()` + merge per material untuk 48 landmark

- **Fakta teknis**: setiap part di-`toNonIndexed()`, diberi matriks dunia, lalu digabung ke satu `BufferGeometry` per material; hasilnya 28 Mesh (`world-landmarks.mjs:878-923`).
- **Angka**: 656 parts, 21.272 tris, 28 drawGroups (evidence `landmarks-2026-12-25/verify-report.json`).
- **Catatan**: FPS nyata GPU belum diukur; laporan harness mencatat `fps: 5` di swiftshader software (K-12) — jangan klaim performa dari angka itu.

## 16. Tiga pembunuh `position: sticky` pada wrapper transisi (`overflow-x: hidden`, `perspective`, `will-change`)

- **Gejala**: `.basics-rail` (`position: sticky`) ikut tergulung ke atas dan meninggalkan kolom kiri kosong sepanjang ~290 px pada bab `03 Budaya` dan `04 Frasa`.
- **Penyebab**: `.dash-main` memasang `overflow-x: hidden` (membentuk scroll container implisit `overflow-y: auto`) serta `perspective: 1400px` secara permanen, dan `.dash-view` memasang `will-change: transform, opacity, filter` saat diam (`landing/dashboard.css`). Ketiganya membuat containing block baru yang memutus sticky terhadap viewport.
- **Perbaikan**: gunakan `overflow-x: clip` pada `.dash-main`, pindahkan `perspective: 1400px` hanya ke `.dash-main.is-transitioning`, dan pindahkan `will-change` hanya ke `.dash-view.is-leaving, .dash-view.is-entering`.
- **Bukti**: Playwright `verify-p10.mjs` mengonfirmasi `.basics-rail` tertambat di `top=[84, 84, 84]` px pada ketiga bab (`02 Tempat`, `03 Budaya`, `04 Frasa`).
- **Aturan**: jangan pernah memasang `overflow-x: hidden`, `perspective`, atau `will-change: transform` secara permanen pada leluhur halaman yang memakai `position: sticky`; pakai `overflow-x: clip` dan aktifkan properti 3D hanya saat transisi berjalan.

## 17. Sampling lereng luar-plinth menghasilkan "drum silinder" di lereng curam 3D

- **Gejala**: saat sampling 9 titik memakai radius lebar (`0.88 × plinth`) dan `maxH`, monumen di lereng Himalaya (`NPL`, `BTN`) terangkat tinggi di atas silinder batu abu-abu menyerupai tangki/drum, dan cakram terang (`terraceCap`) terlihat seperti token permainan tempelan.
- **Penyebab**: satu titik lereng yang jauh ke atas menarik `topY` ke puncak terdekat, sehingga `dropDepth` melonjak hingga `0.45+` unit dan menampakkan silinder vertikal yang mencolok.
- **Perbaikan**: sampling inner-footprint (`0.48 × plinth`), pakai persentil ke-75 (`p75`) yang dibatasi terhadap pusat (`center + 0.055`), batasi `dropDepth <= 0.115`, hapus `terraceCap`, dan ganti silinder abu-abu dengan berm tanah matte sesuai bioma (`earthLush`, `earthArid`, `earthAlpine`, `earthSand`) agar tiap fondasi bangunan langsung menyatu dengan relief peta.
- **Bukti**: inspeksi visual screenshot Playwright `01-repro1-atlas-THA-1920.png`, `02-atlas-MYS-1440.png`, dan `03-atlas-KHM-1440.png` — nol drum abu-abu, nol cakram gepeng, nol drift beacon.

## 18. Urutan spesifisitas tombol utilitas di dalam kartu gelap (`.basics-rail-speak`)

- **Gejala**: tombol `Dengar Sapaan` pada kartu gelap `#143027` tampil hijau gelap menyatu dengan latar (hanya teks putih tanpa tepi) pada inspeksi visual `08-basics-MYS-768.png`.
- **Penyebab**: `.basics-rail-speak` (spesifisitas `0,1,0`, baris 4069) kalah oleh `.basics-phrase-btn.is-solid` (spesifisitas `0,2,0`, baris 4348) yang ditulis lebih akhir di `landing/dashboard.css`.
- **Perbaikan**: naikkan selektor ke `.basics-rail-phrase .basics-phrase-btn.basics-rail-speak` (`0,3,0`) dan tambahkan asersi `getComputedStyle(...).backgroundColor === 'rgb(235, 173, 84)'` di harness QA.
- **Aturan**: selalu periksa tombol berlatar gelap lewat screenshot riil; pastikan varian warna tombol memiliki spesifisitas `>` kelas dasar `.is-solid`.

## 19. Guard boolean saat refactor handler UI & verifikasi referensi sebelum hapus dead CSS

- **Gejala**: saat mengekstrak `renderAtlasStandardDrawer` dan `renderAtlasEncounterDrawer` di `landing/profile/japan-atlas-app.mjs`, pola `if (!handled) bindClose()` secara tidak sengaja melewatkan pengikatan klik `#jp-close-drawer` untuk 4 drawer standar (yang mengembalikan `true` tanpa mengikat tombol tutup sendiri). Selain itu, pemindaian `unused-css` terisolasi pada subfolder (`landing/profile`) menandai kelas aktif `.skip-link`/`.section-nav`/`.partial-guide` karena konsumennya (`landing/profile.mjs`) berada di direktori induk.
- **Penyebab**: asumsi bahwa `return true` berarti "seluruh event termasuk tombol tutup sudah diikat" (padahal hanya `dialog-food` yang me-render ulang header dan mengikat `#jp-close-drawer`), serta pemindaian parsial direktori CSS tanpa mencocokkan seluruh kode sumber & pola kelas dinamis (`basics-topic--${key}`).
- **Perbaikan**: pisahkan variabel `renderedStd` dan `selfCloses` di `openCulturalDrawer` (`japan-atlas-app.mjs:422-424`), uji klik nyata `#jp-open-drawer-btn` → `#jp-close-drawer` via Playwright, dan selalu audit 0 referensi lintas seluruh `.html`/`.mjs`/`.js`/`.json` (termasuk prefiks dinamis dan blok `@media`) sebelum menghapus aturan CSS mati.
- **Bukti**: Playwright Suite 3 (`/profil/jepang`) mengonfirmasi pembukaan & penutupan `#jp-drawer`, MCP `aislop_scan` repo mencapai `92/100` (`ai-slop-indicator: 0`) tanpa regresi visual pada 10 screenshot 1440/768/375px.
- **Aturan**: setiap refactor event handler UI wajib diuji interaksi tutup-bukanya di Playwright; penghapusan dead CSS hanya boleh dilakukan setelah verifikasi 0 referensi lintas seluruh repo dan pemeriksaan kelas yang dirangkai secara dinamis.

## 20. `decoding="async"` hero di atas WebGL 3D & spesifisitas cascading Bottom Sheet di breakpoint 521–900px

- **Gejala**: (a) Pada `01-desktop-atlas-THA-light.png`, kotak hero `.pf-hero` tampak hijau gelap polos meski `img.complete === true && naturalWidth === 960`; (b) pada `12-mobile-375-panel-THA.png`, bottom sheet mengambang di atas peta; (c) setelah memperbaiki 375px, bottom sheet di Tablet `768px` (`16-tablet-768-atlas-JPN-dark.png`) tergeser keluar layar ke kiri.
- **Penyebab**: (a) `decoding="async"` pada `<img>` di atas kanvas WebGL 3D aktif memungkinkan Chromium menunda decode bitmap WebP di luar frame paint; (b) aturan lama `.atlas-inspector.is-country-open` (`0,2,0`, `position: relative`) mengalahkan `.atlas-inspector` (`0,1,0`, `position: fixed`); (c) setelah `.atlas-inspector.is-country-open` diset `left: 0` (`0,2,0`) di `<= 900px`, blok tablet `(min-width: 521px) and (max-width: 900px)` hanya memakai `.atlas-inspector` (`0,1,0`) untuk `left: 50%` sambil tetap menerapkan `transform: translate3d(-50%, 0, 0)`, sehingga elemen berada di `left: 0` dan bergeser `-280px` ke kiri!
- **Perbaikan**: (a) ubah hero above-the-fold Panel v2 ke `decoding="sync" fetchpriority="high"` (`landing/dashboard-inspector-view.mjs:239`); (b–c) samakan spesifisitas `.atlas-inspector, .atlas-inspector.is-country-open` pada KEDUA media query (`max-width: 900px` dan `min-width: 521px and max-width: 900px`) di `landing/dashboard.css`, serta tambahkan asersi bounding-box `bottom >= 808` (375px) dan `left >= 90 && right <= 680` (768px) di harness Playwright.
- **Bukti**: Playwright `verify-p12.mjs` **32/32 PASS** + inspeksi visual `01-desktop-atlas-THA-light.png`, `12-mobile-375-panel-THA.png` (`top: 349, bottom: 812`), dan `16-tablet-768-atlas-JPN-dark.png` (`left: 104, right: 664, width: 560, bottom: 1024`).
- **Aturan**: selalu pakai `decoding="sync"` untuk hero above-the-fold di atas kanvas WebGL; setiap kali menaikkan spesifisitas selector di media query dasar, wajib audit seluruh sub-media-query turunan (`521–900px`, `<=520px`) agar tidak terjadi setengah-override (`left: 0` + `translate3d(-50%)`); wajib inspeksi screenshot 375/768/1440 secara visual.

## 21. GLSL `ShaderMaterial` precision mismatch & modal `pointer-events: none` (2026-12-27)

- **Gejala**: (a) Ocean `ShaderMaterial` gagal render dengan error WebGL `Precisions of uniform 'uTime' differ between VERTEX and FRAGMENT shaders`; (b) tombol `Graphics` di `.mg-pause-card` tidak bereaksi terhadap klik mouse asli.
- **Penyebab**: (a) fragment shader menulis `precision mediump float;` manual sementara Three.js menyuntik `highp` pada vertex shader; (b) `.mg-modal-layer` memakai `pointer-events: none`, tetapi `.mg-pause-card` sempat tidak menambahkan `pointer-events: auto` seperti `.mg-sheet`.
- **Bukti**: `landing/minigames/mg-world-3d.mjs` (`OCEAN_FRAGMENT_SHADER`), `landing/dashboard-minigame.css` (`.mg-pause-card`), verifikasi klik Playwright asli (`0` console error, `AGY-HANDOFF-MINIGAME.md`).
- **Aturan**: biarkan Three.js menyuntik blok presisi GLSL otomatis pada `ShaderMaterial`; setiap kartu modal baru di dalam container `pointer-events: none` wajib menetapkan `pointer-events: auto` dan diuji dengan klik locator Playwright asli (bukan `.evaluate(el => el.click())`).

## 22. Preload GLB three.js `FileLoader` terputus `net::ERR_ABORTED` & tombol Pulihkan 3D setelah `webglcontextlost` (2026-12-28)

- **Gejala**: (a) preload `.glb` minigame dan `expedition-desk.glb` di halaman `/masuk` sesekali gagal `net::ERR_ABORTED` di Chromium headless (intermiten antar run); (b) setelah event `webglcontextlost`, klik "Pulihkan Pulau 3D" menyembunyikan overlay tetapi dunia tidak pernah mount lagi (`active:false`, loading overlay nyangkut).
- **Penyebab**: (a) three.js r182 `FileLoader` memakai streaming fetch dengan `AbortSignal.any` yang di Chromium dapat dibatalkan oleh abort internal; (b) handler retry memanggil `destroy3D()` (yang memanggil `stop3D()` → `active = false`) lalu hanya `mount3D()`, padahal `mount3D()` membatalkan preload bila `!active`; siklus normal keluar-masuk memakai `destroy3D()` lalu `render()` (yang men-set `active = true` dan memicu `mount3D()`).
- **Perbaikan**: (a) fetch `arrayBuffer` langsung lalu `GLTFLoader.parseAsync(buffer, resourceUrl)` di `landing/minigames/mg-assets.mjs` (`fetchGlbBuffer` + `preloadStaticTemplate`) dan `landing/expedition-table.mjs` (`loadDeskModel`); (b) handler `[data-mg-retry-3d]` di `landing/dashboard-minigame.mjs` memanggil `destroy3D(); render();`.
- **Bukti**: 3 run debug fresh 0 `ERR_ABORTED`; QA `ctx-lost-recovery` 1440 PASS (overlay tampil → klik → `waitWorldReady` → `active:true`, posisi tersedia); QA 4 viewport 0 failed request.
- **Aturan**: untuk preload GLB di Chromium, hindari `GLTFLoader.loadAsync` yang memakai streaming fetch three.js; pakai `fetch` + `parseAsync` agar abort internal tidak memutus file; setiap retry yang memanggil `destroy3D()` wajib diikuti `render()` agar state `active` dan audio/shell ikut dipulihkan.
