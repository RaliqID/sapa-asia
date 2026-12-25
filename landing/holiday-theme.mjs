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

const SANTA_HAT_SVG = `<svg class="sapa-santa-hat" viewBox="0 0 36 30" width="22" height="19" fill="none" aria-hidden="true">
  <path d="M5 22C7.5 11 16.5 4 27.5 5.5C24 9.5 23 15 24.5 21.5L5 22Z" fill="#b52d26" stroke="#6f1713" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M26 5.5C29.5 6.5 31.8 9.2 31.5 12.6" stroke="#b52d26" stroke-width="4.2" stroke-linecap="round"/>
  <circle cx="31.4" cy="13.8" r="3.4" fill="#fffdf8" stroke="#d9cbb0" stroke-width="1"/>
  <rect x="3" y="20.2" width="23.5" height="6.2" rx="3.1" fill="#fffdf8" stroke="#d9cbb0" stroke-width="1.1"/>
</svg>`;

const HOLLY_SVG = `<svg class="sapa-holly-sprig" viewBox="0 0 42 24" width="32" height="18" fill="none" aria-hidden="true">
  <path d="M20 13 C14 7 6 6 2 10 C6 13 7 17 12 19 C15 17 18 16 20 13Z" fill="#1e6146" stroke="#123d2b" stroke-width="1"/>
  <path d="M22 13 C28 7 36 6 40 10 C36 13 35 17 30 19 C27 17 24 16 22 13Z" fill="#257354" stroke="#123d2b" stroke-width="1"/>
  <circle cx="21" cy="13.5" r="3" fill="#c23028"/>
  <circle cx="17.5" cy="16.5" r="2.3" fill="#a8241d"/>
  <circle cx="24.5" cy="16.5" r="2.3" fill="#a8241d"/>
</svg>`;

function attachLogoSantaHats() {
  const targets = [
    ...document.querySelectorAll('.brand-mark, .workspace-brand-mark'),
  ];
  const landingWordmark = document.querySelector('.site-header .wordmark');
  if (landingWordmark && !landingWordmark.querySelector('.sapa-santa-hat')) {
    landingWordmark.classList.add('has-holiday-hat');
    landingWordmark.insertAdjacentHTML('afterbegin', SANTA_HAT_SVG);
  }
  for (const el of targets) {
    if (el.querySelector('.sapa-santa-hat')) continue;
    el.classList.add('has-holiday-hat');
    el.insertAdjacentHTML('beforeend', SANTA_HAT_SVG);
  }

  const explorerCard = document.getElementById('sidebar-explorer-card');
  if (explorerCard && !explorerCard.querySelector('.sapa-holly-sprig')) {
    explorerCard.classList.add('has-holiday-accent');
    explorerCard.insertAdjacentHTML('beforeend', HOLLY_SVG);
  }
}

function mountSnowCanvas() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'sapa-holiday-snow';
  canvas.className = 'sapa-holiday-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let flakes = [];
  let rafId = 0;
  let lastNow = 0;

  function makeFlake(randomY = false) {
    const layer = Math.random();
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12 - Math.random() * 40,
      r: 1.15 + layer * 2.4,
      vy: 14 + layer * 26,
      vx: -6 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      sway: 10 + layer * 18,
      alpha: 0.34 + layer * 0.48,
      sparkle: layer > 0.78,
    };
  }

  function resize() {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const desired = width <= 900 ? 28 : 48;
    if (flakes.length < desired) {
      while (flakes.length < desired) flakes.push(makeFlake(true));
    } else if (flakes.length > desired) {
      flakes.length = desired;
    }
  }

  function tick(now) {
    rafId = 0;
    if (document.hidden || reduced.matches) return;
    const dt = lastNow ? Math.min(0.06, (now - lastNow) / 1000) : 0.016;
    lastNow = now;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const t = now * 0.001;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(t * 0.85 + f.phase) * f.sway) * dt;
      if (f.y > height + 12) {
        flakes[i] = makeFlake(false);
        continue;
      }
      if (f.x < -14) f.x = width + 12;
      else if (f.x > width + 14) f.x = -12;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 253, 248, ${f.alpha.toFixed(2)})`;
      ctx.fill();

      if (f.r > 2.2) {
        ctx.strokeStyle = `rgba(145, 178, 168, ${(f.alpha * 0.34).toFixed(2)})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      if (f.sparkle) {
        ctx.fillStyle = `rgba(234, 179, 84, ${(f.alpha * 0.32).toFixed(2)})`;
        ctx.fillRect(f.x - 0.5, f.y - f.r * 1.35, 1, f.r * 2.7);
        ctx.fillRect(f.x - f.r * 1.35, f.y - 0.5, f.r * 2.7, 1);
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (!rafId && !document.hidden && !reduced.matches) {
      lastNow = 0;
      rafId = requestAnimationFrame(tick);
    }
  }

  resize();
  start();
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else {
      start();
    }
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      ctx.clearRect(0, 0, width, height);
    } else {
      start();
    }
  });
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
          Lihat ${f.country} di Atlas →
        </a>
        <button type="button" class="sapa-holiday-next">Fakta lainnya ✦</button>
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

function initHolidayTheme() {
  document.documentElement.classList.add('sapa-holiday-active');
  attachLogoSantaHats();
  mountSnowCanvas();
  mountHolidayFactCard();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHolidayTheme, { once: true });
  } else {
    initHolidayTheme();
  }
}
