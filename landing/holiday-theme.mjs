// Sapa Asia — Edisi Natal (Lightweight 2D snowfall + Santa hat + Holly + Interactive Fact Card)
// The flying Santa sleigh itself runs in true 3D inside Dashboard Atlas 3D (holiday-santa-3d.mjs)
// and opens the cultural "Natal di Asia" card below when clicked.

const HOLIDAY_FACTS = [
  {
    id: 'PHL',
    slug: 'filipina',
    country: 'Filipina',
    region: 'Asia Tenggara',
    title: 'Giant Lantern Festival · San Fernando',
    copy: 'Filipina merayakan musim Natal terpanjang sejak bulan September. Kota San Fernando terkenal dengan parade parol (lentera bintang raksasa) bercahaya yang telah diwariskan sejak awal abad ke-20.',
  },
  {
    id: 'JPN',
    slug: 'jepang',
    country: 'Jepang',
    region: 'Asia Timur',
    title: 'Winter Illuminations & Kurisumasu Kēki',
    copy: 'Ribuan pohon di Tokyo, Osaka, dan Sapporo dihiasi lampu musim dingin berkilau. Malam Natal di Jepang identik dengan kue stroberi krim lembut (Christmas shortcake) dan suasana hangat bersama orang dekat.',
  },
  {
    id: 'KOR',
    slug: 'korea-selatan',
    country: 'Korea Selatan',
    region: 'Asia Timur',
    title: 'Cahaya Musim Dingin Seoul',
    copy: '25 Desember adalah hari libur nasional resmi di Korea Selatan. Sepanjang sungai Cheonggyecheon dan distrik Myeongdong di Seoul dipenuhi lentera musim dingin dan pasar kado hangat.',
  },
  {
    id: 'SGP',
    slug: 'singapura',
    country: 'Singapura',
    region: 'Asia Tenggara',
    title: 'Christmas on a Great Street · Orchard Road',
    copy: 'Meski beriklim tropis khatulistiwa, sepanjang tiga kilometer Orchard Road di Singapura berubah menjadi lorong cahaya megah lengkap dengan salju busa malam hari setiap bulan Desember.',
  },
  {
    id: 'IDN',
    slug: 'indonesia',
    country: 'Indonesia',
    region: 'Asia Tenggara',
    title: 'Tradisi Rabo-Rabo & Marbinda',
    copy: 'Di Kampung Tugu Jakarta, warga merayakan Natal dengan musik keroncong keliling Rabo-Rabo, sedangkan di Sumatera Utara kebersamaan dirayakan lewat tradisi memasak bersama bernama Marbinda.',
  },
  {
    id: 'LBN',
    slug: 'lebanon',
    country: 'Lebanon',
    region: 'Asia Barat',
    title: 'Pohon Natal Pelabuhan Kuno Byblos',
    copy: 'Kota pesisir bersejarah Byblos di tepi Laut Mediterania dikenal luas berkat instalasi pohon Natal artistik dan pasar musim dingin yang menghidupkan pelabuhan tua setiap Desember.',
  },
];

const HOLLY_SVG = `<svg class="sapa-holly-sprig" viewBox="0 0 42 24" width="32" height="18" fill="none" aria-hidden="true">
  <path d="M20 13 C14 7 6 6 2 10 C6 13 7 17 12 19 C15 17 18 16 20 13Z" fill="#1e6146" stroke="#123d2b" stroke-width="1"/>
  <path d="M22 13 C28 7 36 6 40 10 C36 13 35 17 30 19 C27 17 24 16 22 13Z" fill="#257354" stroke="#123d2b" stroke-width="1"/>
  <circle cx="21" cy="13.5" r="3" fill="#c23028"/>
  <circle cx="17.5" cy="16.5" r="2.3" fill="#a8241d"/>
  <circle cx="24.5" cy="16.5" r="2.3" fill="#a8241d"/>
</svg>`;

let holidayMounted = false;
let snowCleanup = null;

function detachHolidayTheme() {
  document.documentElement.classList.remove('sapa-holiday-active');
  document.querySelectorAll('.sapa-holly-sprig').forEach(el => el.remove());
  document.getElementById('sidebar-explorer-card')?.classList.remove('has-holiday-accent');
  snowCleanup?.();
  snowCleanup = null;
  document.getElementById('sapa-snow-canvas')?.remove();
  const card = document.getElementById('sapa-holiday-card');
  if (card) card.hidden = true;
  holidayMounted = false;
}

function attachLogoSantaHats() {
  const explorerCard = document.getElementById('sidebar-explorer-card');
  if (explorerCard && !explorerCard.querySelector('.sapa-holly-sprig')) {
    explorerCard.classList.add('has-holiday-accent');
    explorerCard.insertAdjacentHTML('beforeend', HOLLY_SVG);
  }
}

function makeSnowFlake(width, height, randomY = false) {
  const layer = Math.random();
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12 - Math.random() * 40,
    r: 0.9 + layer * 1.5,
    vy: 12 + layer * 22,
    vx: -5 + Math.random() * 11,
    phase: Math.random() * Math.PI * 2,
    sway: 8 + layer * 14,
    alpha: 0.18 + layer * 0.30,
  };
}

function drawSnowFrame(ctx, st, now, dt) {
  ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  ctx.clearRect(0, 0, st.width, st.height);
  const t = now * 0.001;
  for (let i = 0; i < st.flakes.length; i++) {
    const f = st.flakes[i];
    f.y += f.vy * dt;
    f.x += (f.vx + Math.sin(t * 0.85 + f.phase) * f.sway) * dt;
    if (f.y > st.height + 12) { st.flakes[i] = makeSnowFlake(st.width, st.height, false); continue; }
    if (f.x < -14) f.x = st.width + 12;
    else if (f.x > st.width + 14) f.x = -12;
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 253, 248, ${f.alpha.toFixed(2)})`;
    ctx.fill();
  }
}

function mountSnowCanvas() {
  if (document.body.dataset.page === 'dashboard-studio') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'sapa-holiday-snow';
  canvas.className = 'sapa-holiday-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return; }
  const st = { width: 0, height: 0, dpr: 1, flakes: [], rafId: 0, lastNow: 0 };
  const resize = () => {
    st.width = Math.max(1, window.innerWidth);
    st.height = Math.max(1, window.innerHeight);
    st.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(st.width * st.dpr);
    canvas.height = Math.round(st.height * st.dpr);
    const desired = st.width <= 900 ? 16 : 26;
    while (st.flakes.length < desired) st.flakes.push(makeSnowFlake(st.width, st.height, true));
    if (st.flakes.length > desired) st.flakes.length = desired;
  };
  const tick = now => {
    st.rafId = 0;
    if (document.hidden || reduced.matches) return;
    const dt = st.lastNow ? Math.min(0.06, (now - st.lastNow) / 1000) : 0.016;
    st.lastNow = now;
    drawSnowFrame(ctx, st, now, dt);
    st.rafId = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!st.rafId && !document.hidden && !reduced.matches) { st.lastNow = 0; st.rafId = requestAnimationFrame(tick); }
  };
  resize();
  start();
  const onResize = resize;
  const onVis = () => {
    if (document.hidden && st.rafId) { cancelAnimationFrame(st.rafId); st.rafId = 0; }
    else start();
  };
  const onReduced = () => {
    if (reduced.matches) {
      if (st.rafId) cancelAnimationFrame(st.rafId);
      st.rafId = 0;
      ctx.clearRect(0, 0, st.width, st.height);
    } else start();
  };
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVis);
  reduced.addEventListener('change', onReduced);
  snowCleanup = () => {
    if (st.rafId) cancelAnimationFrame(st.rafId);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVis);
    reduced.removeEventListener('change', onReduced);
  };
}

function mountHolidayFactCard() {
  if (document.body.dataset.page !== 'dashboard-studio') return;

  const card = document.createElement('aside');
  card.className = 'sapa-holiday-card';
  card.id = 'sapa-holiday-card';
  card.hidden = true;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Tradisi Natal di Asia');
  document.body.appendChild(card);

  let factIndex = Math.floor(Math.random() * HOLIDAY_FACTS.length);

  function renderFactCard() {
    const f = HOLIDAY_FACTS[factIndex];
    card.innerHTML = `
      <div class="sapa-holiday-card-head">
        <span class="sapa-holiday-badge">&#10052; Edisi Natal Asia · ${factIndex + 1}/${HOLIDAY_FACTS.length}</span>
        <button type="button" class="sapa-holiday-close" aria-label="Tutup kartu Natal">&#10005;</button>
      </div>
      <p class="sapa-holiday-country">${f.country} · ${f.region}</p>
      <h3 class="sapa-holiday-title">${f.title}</h3>
      <p class="sapa-holiday-copy">${f.copy}</p>
      <div class="sapa-holiday-actions">
        <a class="sapa-holiday-primary" href="/dashboard?tab=atlas&negara=${f.id}">
          Lihat ${f.country} di Atlas
        </a>
        <button type="button" class="sapa-holiday-next">Fakta lainnya</button>
      </div>
    `;
    card.querySelector('.sapa-holiday-close')?.addEventListener('click', () => {
      card.hidden = true;
    });
    card.querySelector('.sapa-holiday-next')?.addEventListener('click', () => {
      factIndex = (factIndex + 1) % HOLIDAY_FACTS.length;
      renderFactCard();
    });
    const jumpLink = card.querySelector('.sapa-holiday-primary');
    jumpLink?.addEventListener('click', event => {
      if (typeof window.__sapaSelectCountry === 'function') {
        event.preventDefault();
        card.hidden = true;
        window.__sapaSelectCountry(f.id);
      }
    });
  }

  window.__sapaOpenHolidayCard = () => {
    factIndex = (factIndex + 1) % HOLIDAY_FACTS.length;
    renderFactCard();
    card.hidden = false;
  };

  window.__sapaCloseHolidayCard = () => {
    card.hidden = true;
  };

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !card.hidden) card.hidden = true;
  });

  document.addEventListener('pointerdown', e => {
    if (card.hidden) return;
    if (card.contains(e.target)) return;
    if (e.target instanceof Element && e.target.closest('#atlas-canvas')) return;
    card.hidden = true;
  }, true);
}

export function setHolidayThemeEnabled(enabled) {
  if (typeof document === 'undefined') return;
  if (!enabled) { detachHolidayTheme(); return; }
  if (holidayMounted) return;
  holidayMounted = true;
  document.documentElement.classList.add('sapa-holiday-active');
  attachLogoSantaHats();
  mountSnowCanvas();
  if (!document.getElementById('sapa-holiday-card')) mountHolidayFactCard();
}

if (typeof window !== 'undefined') {
  window.__sapaSetHolidayTheme = setHolidayThemeEnabled;
}
