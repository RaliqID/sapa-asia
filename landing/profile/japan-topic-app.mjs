// Full-Viewport (100svh) Interactive Japan Experience Engine
// 1. /profil/jepang/jelajah -> Full-Screen Asakusa Camera Walk + Optical Reticle Zoom + Era Drawer
// 2. /profil/jepang/budaya  -> Full-Screen Senso-ji Temple Stage (Physical Omikuji Shaker, 0-45° Ojigi Drag, Etiquette Choices, Omakase Food)
// 3. /profil/jepang/bahasa  -> Full-Screen First-Person Tokyo Conversation Stage + Voice Preview + Goshuin Ceremony

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const PROGRESS_KEY = 'sapa-asia.jpn.rooms';

function markVisited(topic) {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]');
    const set = new Set(Array.isArray(raw) ? raw : []);
    set.add(topic);
    localStorage.setItem(PROGRESS_KEY, JSON.stringify([...set]));
  } catch {}
}

// ============================================================================
// 1. PROCEDURAL FURIN AUDIO + WOODEN RATTLE + STAMP THUD + SPEECH
// ============================================================================
function createAudio() {
  let ctx = null, master = null, chimeTimer = 0, enabled = false;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      return true;
    } catch { ctx = null; return false; }
  }

  function chime() {
    if (!ctx || !master || !enabled || document.hidden) return;
    const now = ctx.currentTime;
    const notes = [659.25, 739.99, 880, 987.77, 1174.66];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.065, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.75);
  }

  function schedule() {
    clearTimeout(chimeTimer);
    if (!enabled) return;
    chimeTimer = window.setTimeout(() => { chime(); schedule(); }, 2500 + Math.random() * 3400);
  }

  return {
    async toggle() {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      enabled = !enabled;
      master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ctx.currentTime, 0.2);
      if (enabled) { chime(); schedule(); } else clearTimeout(chimeTimer);
      return enabled;
    },
    playRattle() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      for (let i = 0; i < 5; i++) {
        const t = now + i * 0.08;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300 + (i % 3) * 75, t);
        osc.frequency.exponentialRampToValueAtTime(125, t + 0.055);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.095, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.07);
      }
    },
    playTick() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.05, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    },
    playStamp() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.15);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    },
  };
}

function speakJa(text, rate = 0.94) {
  if (!('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = rate;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const ja = voices.find(v => v.lang?.toLowerCase().startsWith('ja'));
    if (ja) u.voice = ja;
    window.speechSynthesis.speak(u);
  } catch {}
}

// Subtle floating dusk sakura petals (zero clutter)
function mountAmbientPetals() {
  if (reducedMotion.matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'jps-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0, h = 0, dpr = 1, lastNow = 0, wind = 0;
  function resize() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', e => {
    wind = ((e.clientX / Math.max(1, w)) - 0.5) * 24;
  }, { passive: true });

  const petals = Array.from({ length: 18 }, (_, i) => ({
    x: Math.random() * w,
    y: Math.random() * h,
    size: 4 + (i % 4) * 1.8,
    vx: 10 + Math.random() * 14,
    vy: 14 + Math.random() * 14,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 1.1,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.16 + (i % 4) * 0.05,
  }));

  function frame(now) {
    if (!document.hidden) {
      const dt = lastNow ? Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000)) : 0.016;
      lastNow = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#eba97a';
      for (const p of petals) {
        p.phase += dt * 1.05;
        p.x += (p.vx + Math.sin(p.phase) * 12 + wind * 0.45) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
        if (p.x > w + 20) p.x = -20;
        if (p.x < -20) p.x = w + 20;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.56 + 0.44 * Math.abs(Math.sin(p.phase)));
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.55, p.size * 0.78, p.size * 0.65, 0, p.size);
        ctx.bezierCurveTo(-p.size * 0.78, p.size * 0.65, -p.size * 0.85, -p.size * 0.55, 0, -p.size);
        ctx.fill();
        ctx.restore();
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ============================================================================
// 2. EXPERIENCE 01: SUSURI ASAKUSA (Full-Screen Camera Walk + Reticle Zoom)
// ============================================================================
function mountJelajahExperience(stage) {
  const stops = [
    {
      num: '01',
      dist: '0 m · 0 mnt',
      kanji: '雷門',
      name: 'Kaminarimon',
      photo: '/landing/profile/asakusa.jpg',
      desc: 'Gerbang Petir dengan lentera merah 700 kg. Klik lingkaran cahaya pada gerbang untuk mendekatkan kamera.',
      hotspots: [
        { x: 58, y: 60, title: 'Lentera Washi 700 kg', copy: 'Dirakit manual dari kertas washi oleh pengrajin Kyoto setiap satu dekade, lengkap dengan ukiran naga emas di bagian bawah.' },
        { x: 26, y: 34, title: 'Atap Kayu & Ornamen Emas', copy: 'Lengkungan atap bergaya klasik Edo menjaga keseimbangan arsitektur di tengah keramaian modern Asakusa.' },
      ],
    },
    {
      num: '02',
      dist: '250 m · 6 mnt',
      kanji: '仲見世',
      name: 'Nakamise-dori',
      photo: '/landing/profile/photos/JPN/nakamise.webp',
      desc: 'Lorong belanja tertua di Jepang sejak abad ke-17 dengan hampir 90 kios kipas, yukata, dan kudapan hangat.',
      hotspots: [
        { x: 50, y: 26, title: 'Gerbang Hozomon di Ujung', copy: 'Menyusuri 250 meter lorong ini membawa langkahmu lurus tepat ke gerbang dalam kuil Senso-ji.' },
        { x: 24, y: 48, title: 'Kios Ningyo-yaki & Kerajinan', copy: 'Etika lokal: habiskan camilan tepat di samping kios tempat membeli, bukan sambil berjalan.' },
      ],
    },
    {
      num: '03',
      dist: '480 m · 14 mnt',
      kanji: '浅草寺',
      name: 'Aula Senso-ji',
      photo: '/landing/profile/photos/JPN/senso-ji.webp',
      desc: 'Kuil tertua di Tokyo yang berdiri sejak 645 M, lebih dari seribu tahun sebelum Tokyo ditetapkan jadi ibu kota.',
      hotspots: [
        { x: 48, y: 36, title: 'Gerbang Kayu Merah (Shuin)', copy: 'Warna merah vermilion secara tradisional melambangkan perlindungan kawasan suci dari energi buruk.' },
        { x: 64, y: 50, title: 'Aula Utama Kannon', copy: 'Pengunjung mengibaskan asap dupa jokoro ke kepala sebagai simbol kesehatan sebelum menaiki tangga aula.' },
      ],
    },
    {
      num: '04',
      dist: '820 m · 22 mnt',
      kanji: '隅田川',
      name: 'Sungai Sumida',
      photo: '/landing/profile/photos/JPN/sumida.webp',
      desc: 'Lima menit ke timur dari kuil, tepian sungai menyatukan jembatan klasik Edo dengan siluet Tokyo Skytree 634 meter.',
      hotspots: [
        { x: 26, y: 62, title: 'Jembatan Merah Komagata', copy: 'Penghubung bersejarah yang ramai pejalan kaki dan kapal pesiar sungai saat matahari mulai turun.' },
        { x: 78, y: 26, title: 'Menara Tokyo Skytree (634 m)', copy: 'Berdiri sejak 2012 di seberang sungai, menara tertinggi di Jepang ini jadi kontras modern bagi Senso-ji.' },
      ],
    },
  ];

  let idx = 0;
  let focusedSpot = -1;
  let drawerOpen = false;
  let wheelLock = 0;

  const render = () => {
    const s = stops[idx];
    const spot = focusedSpot >= 0 ? s.hotspots[focusedSpot] : null;
    const camOrigin = spot ? `${spot.x}% ${spot.y}%` : '50% 45%';
    const camScale = spot ? 'scale(1.28)' : 'scale(1.04)';

    stage.innerHTML = `
      <div class="jps-backdrop">
        <img class="jps-backdrop-img" src="${s.photo}" alt="${s.name}" width="1280" height="720" style="transform-origin:${camOrigin};transform:${camScale};">
        <div class="jps-vignette"></div>
      </div>
      <div class="jps-kanji-ghost" aria-hidden="true">${s.kanji}</div>

      <div class="jps-hotspot-layer">
        ${s.hotspots.map((h, i) => `
          <button type="button" class="jps-reticle${focusedSpot === i ? ' is-focused' : ''}" style="left:${h.x}%;top:${h.y}%;" data-spot="${i}" aria-label="Fokus kamera ke ${h.title}"></button>
        `).join('')}
      </div>

      ${spot ? `
        <div class="jps-focus-callout" role="status">
          <div class="jps-focus-callout-top">
            <span>Fokus Kamera · ${s.name}</span>
            <button type="button" class="jps-reset-cam" id="jps-reset-cam">Zoom Out</button>
          </div>
          <h3>${spot.title}</h3>
          <p>${spot.copy}</p>
        </div>
      ` : ''}

      <div class="jps-walk-bottom">
        <div class="jps-walk-headline-row">
          <div class="jps-walk-caption">
            <span class="jps-kicker">Pos ${s.num}/04 · ${s.dist} · Gulir atau klik titik di foto</span>
            <h1 class="jps-scene-title">${s.name}</h1>
            <p class="jps-scene-desc">${s.desc}</p>
          </div>
          <div class="jps-walk-tools">
            <button type="button" class="jps-ghost-btn${drawerOpen ? ' is-active' : ''}" id="jps-era-toggle">Sejarah 645 M - 2012</button>
            <a class="jps-ghost-btn" href="/profil/jepang/budaya" style="text-decoration:none;">Masuk Kuil Senso-ji &#8594;</a>
          </div>
        </div>
        <div class="jps-rail" role="tablist" aria-label="Rute jalan kaki Asakusa">
          ${stops.map((st, i) => `
            <button type="button" class="jps-rail-stop${i === idx ? ' is-active' : ''}" data-stop="${i}" role="tab" aria-selected="${i === idx}">
              <small>${st.dist}</small>
              <strong>${st.num} · ${st.name}</strong>
            </button>
          `).join('')}
        </div>
      </div>

      <aside class="jps-era-drawer${drawerOpen ? ' is-open' : ''}" aria-label="Lini masa sejarah Edo dan Tokyo">
        <button type="button" class="jps-era-close" id="jps-era-close">Tutup &#10005;</button>
        <span class="jps-kicker">Arsip Sejarah Asakusa</span>
        <h2 style="margin:6px 0 0;font-family:var(--display);font-size:2.2rem;font-weight:400;">Edo ke Tokyo</h2>
        <ol class="jps-era-list">
          <li class="jps-era-item"><span>645 M</span><strong>Berdirinya Kuil Senso-ji</strong><p>Dua nelayan menemukan patung Kannon di Sungai Sumida, jauh sebelum Tokyo berdiri.</p></li>
          <li class="jps-era-item"><span>1603</span><strong>Era Edo &amp; Kios Nakamise</strong><p>Warga sekitar kuil diberi hak membuka kios tradisional yang masih hidup hingga kini.</p></li>
          <li class="jps-era-item"><span>1868</span><strong>Edo Resmi Jadi Tokyo</strong><p>Ibu kota kekaisaran pindah ke Edo, dan Asakusa berkembang sebagai pusat seni rakyat.</p></li>
          <li class="jps-era-item"><span>2012</span><strong>Tokyo Skytree (634 m)</strong><p>Menara tertinggi Jepang berdiri di seberang sungai, memadukan masa lalu dan masa depan.</p></li>
        </ol>
      </aside>
    `;

    stage.querySelectorAll('[data-spot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = Number(btn.dataset.spot);
        focusedSpot = focusedSpot === next ? -1 : next;
        render();
      });
    });
    stage.querySelector('#jps-reset-cam')?.addEventListener('click', () => {
      focusedSpot = -1;
      render();
    });
    stage.querySelectorAll('[data-stop]').forEach(btn => {
      btn.addEventListener('click', () => {
        idx = Number(btn.dataset.stop);
        focusedSpot = -1;
        render();
      });
    });
    stage.querySelector('#jps-era-toggle')?.addEventListener('click', () => {
      drawerOpen = !drawerOpen;
      render();
    });
    stage.querySelector('#jps-era-close')?.addEventListener('click', () => {
      drawerOpen = false;
      render();
    });
  };

  window.addEventListener('wheel', e => {
    if (drawerOpen || Date.now() < wheelLock || Math.abs(e.deltaY) < 18) return;
    wheelLock = Date.now() + 520;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = Math.max(0, Math.min(stops.length - 1, idx + dir));
    if (next !== idx) {
      idx = next;
      focusedSpot = -1;
      render();
    }
  }, { passive: true });

  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' && idx < stops.length - 1) { idx++; focusedSpot = -1; render(); }
    else if (e.key === 'ArrowLeft' && idx > 0) { idx--; focusedSpot = -1; render(); }
    else if (e.key === 'Escape') { focusedSpot = -1; drawerOpen = false; render(); }
  });

  render();
}

// ============================================================================
// 3. EXPERIENCE 02: KUIL SENSO-JI (Full-Screen Tactile Temple Exhibits)
// ============================================================================
function mountBudayaExperience(stage, audio) {
  let exhibit = 0; // 0 Omikuji, 1 Ojigi, 2 Etika, 3 Kuliner

  // Exhibit 0 state: Omikuji
  const fortunes = [
    { kanji: '大吉', title: 'Daikichi · Berkah Besar', text: 'Langkahmu terasa jernih dan ringan hari ini. Sapaan ramah yang kamu mulai akan membuka percakapan hangat.', tip: 'Simpan kertas ini di dompet sebagai pengingat semangat positif.' },
    { kanji: '中吉', title: 'Chukichi · Berkah Baik', text: 'Kesabaran adalah kekuatan utamamu. Nikmati detail kecil di sekitar sebelum menentukan arah.', tip: 'Bawa pulang sebagai kenangan kunjungan ke Senso-ji.' },
    { kanji: '吉', title: 'Kichi · Berkah Tenang', text: 'Harmoni tumbuh dari sopan santun sederhana: senyuman dan ucapan terima kasih yang tulus.', tip: 'Cocok disimpan di buku perjalanan.' },
    { kanji: '凶', title: 'Kyo · Pengingat Waspada', text: 'Senso-ji mempertahankan komposisi tradisional era Edo. Kyo mengajakmu melangkah lebih hati-hati dan rendah hati.', tip: 'Tradisi lokal: ikat kertas Kyo di rak besi pelataran kuil agar nasib kurang baik tertinggal di sana.' },
  ];
  let omiDrawn = null;
  let omiShaking = false;

  // Exhibit 1 state: Continuous Ojigi angle (0..45)
  let ojigiDeg = 30;
  let lastSnapBand = 1;

  // Exhibit 2 state: Interactive Etiquette Scenarios
  const etqCases = [
    {
      place: 'Lorong Nakamise · 1/4',
      photo: '/landing/profile/photos/JPN/nakamise.webp',
      q: 'Kamu baru membeli ningyo-yaki hangat di lorong Nakamise yang ramai. Apa sikap yang paling sopan?',
      choices: [
        { text: 'Habiskan tepat di samping kios penjual sebelum lanjut berjalan.', ok: true, fb: 'Benar! Makan sambil berjalan (tabearuki) dihindari demi kebersihan dan kenyamanan bersama.' },
        { text: 'Makan sambil terus menyusuri lorong supaya tidak menghalangi.', ok: false, fb: 'Kurang tepat. Di Asakusa, kios menyediakan ruang kecil & tempat sampah tepat di sisi gerai.' },
      ],
    },
    {
      place: 'Kereta Tokyo · 2/4',
      photo: '/landing/profile/photos/JPN/tokyo-train.webp',
      q: 'Kereta commuter mulai padat saat jam pulang kerja dan kamu memakai ransel besar.',
      choices: [
        { text: 'Tetap pakai di punggung selama berdiri di dekat pintu.', ok: false, fb: 'Kurang tepat. Ransel di punggung mudah menyenggol penumpang lain di belakangmu.' },
        { text: 'Pindahkan ransel ke depan dada atau letakkan di rak atas, lalu senyapkan ponsel.', ok: true, fb: 'Tepat! Ini kebiasaan dasar warga Tokyo agar ruang gerbong tetap nyaman.' },
      ],
    },
    {
      place: 'Kedai Ramen · 3/4',
      photo: '/landing/profile/photos/JPN/ramen-counter.webp',
      q: 'Kamu hendak meletakkan sumpit sebentar saat makan dan selesai membayar di kasir.',
      choices: [
        { text: 'Letakkan sumpit horizontal di tatakan (hashioki), tanpa memberi uang tip.', ok: true, fb: 'Sempurna! Jangan menancapkan sumpit tegak di nasi, dan pelayanan prima di Jepang tidak mengharapkan tip.' },
        { text: 'Tancapkan sumpit di mangkuk lalu selipkan uang tip di meja.', ok: false, fb: 'Hindari keduanya! Sumpit tegak terkait ritual pemakaman, dan tip justru bisa membingungkan staf.' },
      ],
    },
    {
      place: 'Pelataran Senso-ji · 4/4',
      photo: '/landing/profile/photos/JPN/senso-ji.webp',
      q: 'Kamu berjalan melewati gerbang utama menuju aula doa Senso-ji.',
      choices: [
        { text: 'Berjalan di sisi kiri atau kanan jalur sambil menurunkan volume suara.', ok: true, fb: 'Tepat! Bagian tengah jalur secara tradisional dihormati sebagai jalan suci.' },
        { text: 'Berjalan tepat di tengah jalur sambil mengambil video bersuara keras.', ok: false, fb: 'Kurang tepat. Beri ruang dan ketenangan bagi warga yang sedang beribadah.' },
      ],
    },
  ];
  let etqIdx = 0;
  let etqPick = -1;

  // Exhibit 3 state: Full-Screen Omakase Food Cinema
  const foods = [
    { name: 'Ningyo-yaki', jp: '人形焼', photo: '/landing/profile/photos/JPN/ningyo-yaki.webp', note: 'Kue panggang hangat berbentuk lentera berisi pasta kacang merah manis (anko) langsung dari cetakan besi Nakamise.' },
    { name: 'Kibi-dango', jp: 'きびだんご', photo: '/landing/profile/photos/JPN/kibi-dango.webp', note: 'Tusukan bola mochi kenyal berlapis bubuk kedelai panggang (kinako) yang harum bersama teh hijau panas.' },
    { name: 'Agemanju', jp: '揚げまんじゅう', photo: '/landing/profile/photos/JPN/agemanju.webp', note: 'Manju goreng renyah keemasan dengan isian lembut matcha Uji atau ubi ungu hangat.' },
    { name: 'Matcha Asakusa', jp: '抹茶', photo: '/landing/profile/photos/JPN/matcha-asakusa.webp', note: 'Teh matcha Uji asli yang dikocok dengan chasen bambu dalam mangkuk chawan keramik gelap.' },
  ];
  let foodIdx = 0;

  function getOjigiInfo(deg) {
    if (deg < 22) return { band: 0, name: 'Eshaku (15°)', desc: 'Sapaan ringan sehari-hari untuk penjaga toko, kenalan, atau saat berpapasan di lorong sempit. Pandangan jatuh ~2 meter di depan.' };
    if (deg < 38) return { band: 1, name: 'Keirei (30°)', desc: 'Bungkukan hormat standar saat berterima kasih dengan tulus, menyapa tuan rumah, atau orang yang lebih tua. Tahan 1 detik dengan punggung lurus.' };
    return { band: 2, name: 'Saikeirei (45°)', desc: 'Penghormatan terdalam di tempat suci, rasa syukur besar, atau permintaan maaf sungguh-sungguh. Tahan 2-3 detik lalu tegak perlahan.' };
  }

  const render = () => {
    const bgPhoto = exhibit === 0
      ? '/landing/profile/photos/JPN/omikuji-ritual.webp'
      : (exhibit === 1
        ? '/landing/profile/photos/JPN/ojigi-etiquette.webp'
        : (exhibit === 2 ? etqCases[etqIdx].photo : foods[foodIdx].photo));

    let inner = '';
    if (exhibit === 0) {
      inner = `
        <div class="jps-temple-center">
          <div class="jps-omi-stage">
            <div class="jps-omi-left">
              <span class="jps-kicker">Panggung 01 · Ritual Kuil Senso-ji</span>
              <h1 class="jps-scene-title" style="font-size:clamp(2.4rem,4.6vw,3.8rem);">Kocok Tabung Omikuji</h1>
              <p class="jps-scene-desc">Klik tabung kayu di bawah untuk mengocok stik bambu dan membuka gulungan kertas washi ramalanmu.</p>
              <button type="button" class="jps-omi-cyl-btn${omiShaking ? ' is-shaking' : ''}${omiDrawn && !omiShaking ? ' has-stick' : ''}" id="jps-shake-btn" aria-label="Kocok tabung kayu Omikuji">
                <span class="jps-bamboo-stick" aria-hidden="true"></span>
                おみくじ
              </button>
            </div>
            <div>
              ${omiDrawn ? `
                <div class="jps-washi-scroll" role="status">
                  <div class="jps-scroll-head">
                    <span class="jps-scroll-kanji">${omiDrawn.kanji}</span>
                    <div class="jps-scroll-rank">
                      <small>Hasil Ramalan Senso-ji</small>
                      <strong>${omiDrawn.title}</strong>
                    </div>
                  </div>
                  <p>${omiDrawn.text}</p>
                  <span class="jps-scroll-tip">${omiDrawn.tip}</span>
                </div>
              ` : `
                <div class="jps-washi-scroll" style="opacity:.86;">
                  <div class="jps-scroll-head">
                    <span class="jps-scroll-kanji">浅草</span>
                    <div class="jps-scroll-rank">
                      <small>Menunggu Stik Bambu</small>
                      <strong>Sentuh Tabung Kayu di Kiri</strong>
                    </div>
                  </div>
                  <p>Setiap tabung berisi seratus stik bambu bernomor yang mencerminkan komposisi keberuntungan tradisional era Edo.</p>
                </div>
              `}
            </div>
          </div>
        </div>
      `;
    } else if (exhibit === 1) {
      const info = getOjigiInfo(ojigiDeg);
      inner = `
        <div class="jps-temple-center">
          <div class="jps-ojigi-stage">
            <div class="jps-ojigi-svg-wrap">
              <svg viewBox="0 0 180 180" width="210" height="210" fill="none" aria-hidden="true">
                <line x1="20" y1="158" x2="165" y2="158" stroke="rgba(255,248,236,0.24)" stroke-width="1.5"/>
                <path d="M 74 114 L 74 44 A 70 70 0 0 1 124 64" stroke="rgba(239,184,96,0.35)" stroke-dasharray="3 4" stroke-width="1.2"/>
                <line x1="74" y1="114" x2="74" y2="158" stroke="#f6efe0" stroke-width="4" stroke-linecap="round"/>
                <g style="transform-origin:74px 114px;transform:rotate(${ojigiDeg}deg);transition:transform .12s linear;">
                  <line x1="74" y1="114" x2="74" y2="62" stroke="#d94b38" stroke-width="5.5" stroke-linecap="round"/>
                  <circle cx="74" cy="44" r="11" fill="#efb860"/>
                  <line x1="85" y1="46" x2="145" y2="74" stroke="rgba(239,184,96,0.55)" stroke-dasharray="4 4" stroke-width="1.2"/>
                </g>
              </svg>
              <span class="jps-ojigi-deg-big">${ojigiDeg}°</span>
            </div>
            <div>
              <span class="jps-kicker">Panggung 02 · Geser Sudut Bungkuk (0° - 45°)</span>
              <h1 class="jps-scene-title" style="font-size:clamp(2.2rem,4vw,3.3rem);margin:6px 0 8px;">${info.name}</h1>
              <p class="jps-scene-desc">${info.desc}</p>
              <input type="range" class="jps-ojigi-slider" id="jps-ojigi-range" min="0" max="45" value="${ojigiDeg}" aria-label="Geser sudut membungkuk Ojigi dari 0 sampai 45 derajat">
              <div class="jps-ojigi-ticks">
                <button type="button" data-snap="0">0° Tegak</button>
                <button type="button" data-snap="15">15° Eshaku</button>
                <button type="button" data-snap="30">30° Keirei</button>
                <button type="button" data-snap="45">45° Saikeirei</button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (exhibit === 2) {
      const c = etqCases[etqIdx];
      inner = `
        <div class="jps-temple-center">
          <div class="jps-etq-stage">
            <span class="jps-kicker">Panggung 03 · Uji Etika Lapangan · ${c.place}</span>
            <h1 class="jps-etq-prompt">${c.q}</h1>
            <div class="jps-etq-choices">
              ${c.choices.map((ch, i) => {
                let cls = '';
                if (etqPick === i) cls = ch.ok ? ' is-right' : ' is-wrong';
                return `<button type="button" class="jps-choice-btn${cls}" data-etq="${i}">${ch.text}</button>`;
              }).join('')}
            </div>
            ${etqPick >= 0 ? `
              <div class="jps-etq-result" role="status">
                <span style="font-size:.94rem;line-height:1.55;">${c.choices[etqPick].fb}</span>
                <button type="button" class="jps-ghost-btn" id="jps-etq-next">${etqIdx < etqCases.length - 1 ? 'Lokasi Berikutnya →' : 'Ulangi dari Awal'}</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    } else {
      const f = foods[foodIdx];
      inner = `
        <div class="jps-food-overlay">
          <div class="jps-walk-caption">
            <span class="jps-kicker">Panggung 04 · Cicip Kudapan Asakusa · ${f.jp}</span>
            <h1 class="jps-scene-title">${f.name}</h1>
            <p class="jps-scene-desc">${f.note}</p>
          </div>
          <div class="jps-food-pills" role="tablist" aria-label="Pilih kudapan Asakusa">
            ${foods.map((it, i) => `
              <button type="button" class="jps-food-pill${i === foodIdx ? ' is-active' : ''}" data-food="${i}">${it.name}</button>
            `).join('')}
          </div>
        </div>
      `;
    }

    stage.innerHTML = `
      <div class="jps-backdrop">
        <img class="jps-backdrop-img" src="${bgPhoto}" alt="Suasana budaya Jepang" width="1280" height="720">
        <div class="jps-vignette"></div>
      </div>
      ${inner}
      <nav class="jps-exhibit-bar" aria-label="Pilih panggung budaya Senso-ji">
        <button type="button" class="jps-ex-btn${exhibit === 0 ? ' is-active' : ''}" data-ex="0">01 Omikuji</button>
        <button type="button" class="jps-ex-btn${exhibit === 1 ? ' is-active' : ''}" data-ex="1">02 Sudut Ojigi</button>
        <button type="button" class="jps-ex-btn${exhibit === 2 ? ' is-active' : ''}" data-ex="2">03 Uji Etika</button>
        <button type="button" class="jps-ex-btn${exhibit === 3 ? ' is-active' : ''}" data-ex="3">04 Cicip Asakusa</button>
      </nav>
    `;

    stage.querySelectorAll('[data-ex]').forEach(btn => {
      btn.addEventListener('click', () => {
        exhibit = Number(btn.dataset.ex);
        render();
      });
    });

    stage.querySelector('#jps-shake-btn')?.addEventListener('click', () => {
      if (omiShaking) return;
      audio.playRattle();
      omiShaking = true;
      render();
      window.setTimeout(() => {
        omiShaking = false;
        omiDrawn = fortunes[Math.floor(Math.random() * fortunes.length)];
        render();
      }, 520);
    });

    const range = stage.querySelector('#jps-ojigi-range');
    range?.addEventListener('input', () => {
      ojigiDeg = Number(range.value);
      const band = getOjigiInfo(ojigiDeg).band;
      if (band !== lastSnapBand) {
        lastSnapBand = band;
        audio.playTick();
      }
      render();
      const refreshed = stage.querySelector('#jps-ojigi-range');
      refreshed?.focus();
    });
    stage.querySelectorAll('[data-snap]').forEach(btn => {
      btn.addEventListener('click', () => {
        ojigiDeg = Number(btn.dataset.snap);
        audio.playTick();
        render();
      });
    });

    stage.querySelectorAll('[data-etq]').forEach(btn => {
      btn.addEventListener('click', () => {
        etqPick = Number(btn.dataset.etq);
        render();
      });
    });
    stage.querySelector('#jps-etq-next')?.addEventListener('click', () => {
      etqIdx = (etqIdx + 1) % etqCases.length;
      etqPick = -1;
      render();
    });

    stage.querySelectorAll('[data-food]').forEach(btn => {
      btn.addEventListener('click', () => {
        foodIdx = Number(btn.dataset.food);
        render();
      });
    });
  };

  render();
}

// ============================================================================
// 4. EXPERIENCE 03: DIALOG TOKYO (First-Person Interactive Encounter Stage)
// ============================================================================
function mountBahasaExperience(stage, audio) {
  const scenes = [
    {
      place: 'Kedai Ramen · Asakusa',
      photo: '/landing/profile/photos/JPN/ramen-counter.webp',
      npcRole: 'Koki Kedai Ramen',
      npcJp: 'いらっしゃいませ！ご注文はお決まりですか？',
      npcSub: 'Irasshaimase! Go-chumon wa okimari desu ka? · "Selamat datang! Sudah memilih pesanan?"',
      winJp: 'かしこまりました！少々お待ちください。',
      winSub: 'Kashikomarimashita! · "Baik, mohon tunggu sebentar."',
      replies: [
        { jp: 'これをください', romaji: 'Kore o kudasai', id: 'Tolong yang ini (sambil menunjuk menu)', ok: true },
        { jp: 'ごちそうさまでした', romaji: 'Gochisosama deshita', id: 'Terima kasih atas hidangannya (setelah makan)', ok: false },
        { jp: 'まっすぐですか', romaji: 'Massugu desu ka?', id: 'Apakah lurus terus?', ok: false },
      ],
    },
    {
      place: 'Lorong Nakamise · Kios Kipas',
      photo: '/landing/profile/photos/JPN/nakamise.webp',
      npcRole: 'Pemilik Kios Tradisional',
      npcJp: 'どうぞ、ゆっくり見ていってくださいね。',
      npcSub: 'Dozo, yukkuri mite itte kudasai ne · "Silakan lihat-lihat dengan santai."',
      winJp: 'こちらは千二百円です。ありがとうございます！',
      winSub: 'Kochira wa sen-nihyaku-en desu · "Yang ini 1.200 yen. Terima kasih!"',
      replies: [
        { jp: 'すみません、いくらですか', romaji: 'Sumimasen, ikura desu ka?', id: 'Permisi, berapa harganya?', ok: true },
        { jp: 'おみずをおねがいします', romaji: 'Omizu o onegaishimasu', id: 'Mohon air putihnya', ok: false },
        { jp: 'いただきます', romaji: 'Itadakimasu', id: 'Selamat makan', ok: false },
      ],
    },
    {
      place: 'Stasiun Asakusa · Peron Kereta',
      photo: '/landing/profile/photos/JPN/tokyo-train.webp',
      npcRole: 'Petugas Stasiun',
      npcJp: 'こんにちは。どこかお探しですか？',
      npcSub: 'Konnichiwa. Doko ka osagashi desu ka? · "Halo. Sedang mencari suatu tempat?"',
      winJp: 'この出口を出てまっすぐ三分ですよ。',
      winSub: 'Kono deguchi o dete massugu san-pun desu yo · "Keluar pintu ini lalu lurus 3 menit."',
      replies: [
        { jp: 'せんそうじはどこですか', romaji: 'Senso-ji wa doko desu ka?', id: 'Di mana letak Kuil Senso-ji?', ok: true },
        { jp: 'ふくろはだいじょうぶです', romaji: 'Fukuro wa daijobu desu', id: 'Tidak perlu kantong plastik', ok: false },
        { jp: 'カードはつかえますか', romaji: 'Kado wa tsukaemasu ka?', id: 'Bisa pakai kartu?', ok: false },
      ],
    },
    {
      place: 'Pelataran Kuil Senso-ji',
      photo: '/landing/profile/photos/JPN/senso-ji.webp',
      npcRole: 'Warga Lokal Ramah',
      npcJp: '写真を撮ってあげましょうか？',
      npcSub: 'Shashin o totte agemashou ka? · "Mau saya bantu fotokan?"',
      winJp: 'どういたしまして！楽しい旅を！',
      winSub: 'Doitashimashite! Tanoshii tabi o! · "Sama-sama! Selamat menikmati perjalanan!"',
      replies: [
        { jp: 'ありがとうございます！おねがいします', romaji: 'Arigato gozaimasu! Onegaishimasu', id: 'Terima kasih banyak! Mohon bantuannya', ok: true },
        { jp: 'いくらですか', romaji: 'Ikura desu ka?', id: 'Berapa harganya?', ok: false },
        { jp: 'これをください', romaji: 'Kore o kudasai', id: 'Tolong yang ini', ok: false },
      ],
    },
  ];

  let sceneIdx = 0;
  let picked = -1;
  let showGoshuin = false;
  let stamped = false;
  try { stamped = localStorage.getItem('sapa-asia.goshuin.JPN') === '1'; } catch {}

  const render = () => {
    if (showGoshuin) {
      stage.innerHTML = `
        <div class="jps-backdrop">
          <img class="jps-backdrop-img" src="/landing/profile/photos/JPN/sumida.webp" alt="Sungai Sumida Tokyo saat senja" width="1280" height="720">
          <div class="jps-vignette"></div>
        </div>
        <div class="jps-temple-center">
          <div class="jps-goshuin-ceremony">
            <span class="jps-kicker">Seremoni Penutup · Goshuin Asakusa</span>
            <button type="button" class="jps-seal-btn${stamped ? ' is-inked' : ''}" id="jps-stamp-now" aria-label="Cap segel merah Goshuin">浅草</button>
            <h1 style="margin:0;font-family:var(--display);font-size:2.4rem;font-weight:400;">
              ${stamped ? 'Segel Goshuin Tercetak!' : 'Tekan Segel Merah Asakusa'}
            </h1>
            <p style="margin:0;font-size:.96rem;color:rgb(250 244 232 / .82);line-height:1.6;">
              ${stamped ? 'Perjalanan bahasamu di 4 sudut Tokyo tuntas. Lanjutkan ke Meja Misi 3D untuk tantangan lapangan.' : 'Sentuh segel di atas untuk menandai kamu telah menyelesaikan percakapan di 4 sudut Tokyo.'}
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
              <button type="button" class="jps-ghost-btn" id="jps-back-dialog">Ulangi Dialog</button>
              <a class="jps-ghost-btn is-active" href="/dashboard?negara=JPN" style="text-decoration:none;">Uji di Meja Misi 3D &#8594;</a>
            </div>
          </div>
        </div>
      `;
      stage.querySelector('#jps-stamp-now')?.addEventListener('click', () => {
        stamped = true;
        try { localStorage.setItem('sapa-asia.goshuin.JPN', '1'); } catch {}
        audio.playStamp();
        render();
      });
      stage.querySelector('#jps-back-dialog')?.addEventListener('click', () => {
        showGoshuin = false;
        sceneIdx = 0;
        picked = -1;
        render();
      });
      return;
    }

    const sc = scenes[sceneIdx];
    const pickedReply = picked >= 0 ? sc.replies[picked] : null;
    const isWin = pickedReply?.ok === true;

    stage.innerHTML = `
      <div class="jps-backdrop">
        <img class="jps-backdrop-img" src="${sc.photo}" alt="${sc.place}" width="1280" height="720">
        <div class="jps-vignette"></div>
      </div>

      <div class="jps-dialog-hud">
        <div class="jps-scene-dots">
          <div class="jps-scene-tabs" role="tablist" aria-label="Pilih lokasi percakapan Tokyo">
            ${scenes.map((it, i) => `
              <button type="button" class="jps-scene-tab${i === sceneIdx ? ' is-active' : ''}" data-sc="${i}">0${i + 1} · ${it.place.split(' · ')[0]}</button>
            `).join('')}
          </div>
          <button type="button" class="jps-scene-tab" id="jps-open-goshuin">Segel Goshuin 浅草</button>
        </div>

        <div class="jps-npc-line">
          <div>
            <div class="jps-npc-role">${sc.npcRole} · ${sc.place}</div>
            <div class="jps-npc-jp">${isWin ? sc.winJp : sc.npcJp}</div>
            <div class="jps-npc-sub">${isWin ? sc.winSub : sc.npcSub}</div>
          </div>
          <div style="display:flex;gap:8px;flex-shrink:0;">
            <button type="button" class="jps-ghost-btn" id="jps-play-npc">Dengar Lokal</button>
            ${isWin ? `<button type="button" class="jps-ghost-btn is-active" id="jps-next-sc">${sceneIdx < scenes.length - 1 ? 'Lanjut Lokasi →' : 'Cetak Goshuin →'}</button>` : ''}
          </div>
        </div>

        <div class="jps-reply-grid">
          ${sc.replies.map((r, i) => {
            let cls = '';
            if (picked === i) cls = r.ok ? ' is-right' : ' is-wrong';
            return `
              <div class="jps-reply-card${cls}">
                <button type="button" class="jps-reply-main" data-reply="${i}">
                  <strong>${r.jp}</strong>
                  <span>${r.romaji}</span>
                  <small>${r.id}</small>
                </button>
                <div class="jps-reply-audio">
                  <button type="button" class="jps-mini-audio" data-say="${i}" data-rate="0.94">Dengar 1.0x</button>
                  <button type="button" class="jps-mini-audio" data-say="${i}" data-rate="0.66">Pelan 0.7x</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    stage.querySelector('#jps-play-npc')?.addEventListener('click', () => {
      speakJa(isWin ? sc.winJp : sc.npcJp, 0.92);
    });
    stage.querySelectorAll('[data-say]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const r = sc.replies[Number(btn.dataset.say)];
        speakJa(r.jp, Number(btn.dataset.rate));
      });
    });
    stage.querySelectorAll('[data-reply]').forEach(btn => {
      btn.addEventListener('click', () => {
        picked = Number(btn.dataset.reply);
        const r = sc.replies[picked];
        speakJa(r.ok ? sc.winJp : r.jp, 0.92);
        render();
      });
    });
    stage.querySelector('#jps-next-sc')?.addEventListener('click', () => {
      if (sceneIdx < scenes.length - 1) {
        sceneIdx++;
        picked = -1;
      } else {
        showGoshuin = true;
      }
      render();
    });
    stage.querySelectorAll('[data-sc]').forEach(btn => {
      btn.addEventListener('click', () => {
        sceneIdx = Number(btn.dataset.sc);
        picked = -1;
        render();
      });
    });
    stage.querySelector('#jps-open-goshuin')?.addEventListener('click', () => {
      showGoshuin = true;
      render();
    });
  };

  render();
}

// ============================================================================
// 5. BOOT FULL-VIEWPORT STAGE
// ============================================================================
function boot() {
  const topic = document.body.dataset.jpsTopic || 'jelajah';
  const stage = document.getElementById('jps-stage');
  if (!stage) return;

  markVisited(topic);
  const audio = createAudio();
  mountAmbientPetals();

  const updateClock = () => {
    const el = document.getElementById('jps-clock');
    if (!el) return;
    try {
      const t = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
      el.textContent = `Tokyo ${t} JST`;
    } catch { el.textContent = 'Tokyo UTC+9'; }
  };
  updateClock();
  window.setInterval(updateClock, 30000);

  const soundBtn = document.getElementById('jps-sound');
  soundBtn?.addEventListener('click', async () => {
    const on = await audio.toggle();
    soundBtn.setAttribute('aria-pressed', String(on));
    const sp = soundBtn.querySelector('span');
    if (sp) sp.textContent = on ? 'Aktif' : 'Suara';
  });

  if (topic === 'jelajah') mountJelajahExperience(stage);
  else if (topic === 'budaya') mountBudayaExperience(stage, audio);
  else if (topic === 'bahasa') mountBahasaExperience(stage, audio);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
