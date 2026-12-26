// Atlas Perjalanan Jepang (/profil/jepang)
// 1. Live 3D Archipelago Relief Map (japan-atlas-3d.mjs) + Kompas Stempel + Route Rail
// 2. Seamless Dive-In -> Interactive 2.5D Portal Walk-Through (japan-portal-stage.mjs)
//    Scroll/drag/auto-play straight THROUGH 6 twilight Japanese gateways with living 2D FX
//    and compact on-demand cultural interaction drawers awarding Eki-Stamps.

import { JAPAN_PLACES, JAPAN_STAMPS_KEY } from './japan-atlas-data.mjs';
import { createJapanPortalStage } from './japan-portal-stage.mjs';
import { isMobileDevice } from '../mobile-guard.mjs';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const TOTAL = JAPAN_PLACES.length;

function loadStamps() {
  try {
    const parsed = JSON.parse(localStorage.getItem(JAPAN_STAMPS_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveStamps(set) {
  try {
    localStorage.setItem(JAPAN_STAMPS_KEY, JSON.stringify([...set]));
    if (set.size > 0) {
      const rooms = new Set(JSON.parse(localStorage.getItem('sapa-asia.jpn.rooms') || '[]'));
      if (set.has('kaminarimon') || set.has('fuji')) rooms.add('jelajah');
      if (set.has('sensoji') || set.has('kyoto') || set.has('nara')) rooms.add('budaya');
      if (set.has('osaka')) rooms.add('bahasa');
      localStorage.setItem('sapa-asia.jpn.rooms', JSON.stringify([...rooms]));
    }
  } catch {}
}

// ============================================================================
// PROCEDURAL PER-PLACE JAPANESE SOUNDSCAPE ENGINE
// ============================================================================
function createAtlasAudio() {
  let ctx = null;
  let master = null;
  let windGain = null;
  let windFilter = null;
  let timer = 0;
  let enabled = false;
  let currentMode = 'map';

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const out = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < out.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.03 * white) / 1.03;
        out[i] = last * 1.8;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 1.4;

      windGain = ctx.createGain();
      windGain.gain.value = 0.026;

      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      noise.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function playNote(freq, dur = 1.8, amp = 0.048, type = 'sine') {
    if (!ctx || !master || !enabled || document.hidden) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(amp, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  function scheduleAtmosphere() {
    clearTimeout(timer);
    if (!enabled) return;
    const scales = {
      map: [329.63, 392.0, 440.0, 587.33, 659.25],
      temple: [659.25, 783.99, 880.0, 1046.5, 1174.66],
      mountain: [261.63, 293.66, 392.0, 440.0],
      forest: [392.0, 440.0, 523.25, 587.33, 783.99],
      bell: [146.83, 220.0, 293.66],
      station: [440.0, 523.25, 659.25, 783.99],
    };
    const pool = scales[currentMode] || scales.map;
    const freq = pool[Math.floor(Math.random() * pool.length)];
    const dur = currentMode === 'bell' ? 3.4 : (currentMode === 'mountain' ? 2.6 : 1.7);
    const amp = currentMode === 'bell' ? 0.07 : 0.045;
    playNote(freq, dur, amp, currentMode === 'station' ? 'triangle' : 'sine');
    timer = window.setTimeout(scheduleAtmosphere, currentMode === 'bell' ? 4200 : 2500 + Math.random() * 2600);
  }

  return {
    async setEnabled(next) {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      enabled = Boolean(next);
      master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ctx.currentTime, 0.25);
      if (enabled) scheduleAtmosphere();
      else clearTimeout(timer);
      return enabled;
    },
    isEnabled: () => enabled,
    setMode(mode) {
      currentMode = mode || 'map';
      if (ctx && windFilter && windGain) {
        const freqMap = { map: 380, temple: 520, mountain: 680, forest: 460, bell: 300, station: 560 };
        const gainMap = { map: 0.025, temple: 0.02, mountain: 0.055, forest: 0.042, bell: 0.022, station: 0.03 };
        windFilter.frequency.setTargetAtTime(freqMap[currentMode] ?? 420, ctx.currentTime, 0.35);
        windGain.gain.setTargetAtTime(gainMap[currentMode] ?? 0.026, ctx.currentTime, 0.35);
      }
      if (enabled) scheduleAtmosphere();
    },
    playGlide() {
      if (!ensure() || !enabled) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.3);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.05, now + 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 0.38);
    },
    playRattle() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      for (let i = 0; i < 5; i++) {
        const t = now + i * 0.075;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320 + (i % 3) * 80, t);
        osc.frequency.exponentialRampToValueAtTime(130, t + 0.05);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.09, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.065);
      }
    },
    playStamp() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.16);
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.21);
    },
  };
}

function speakJapanese(text, rate = 0.92) {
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

function formatTokyoTime() {
  try {
    const fmt = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `Tokyo ${fmt.format(new Date())} JST`;
  } catch {
    return 'Tokyo JST';
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

// ============================================================================
// MAIN APPLICATION MOUNT
// ============================================================================
async function initJapanAtlas() {
  document.documentElement.classList.add('ja-atlas-active');
  document.body.classList.add('ja-atlas-active');

  const stamps = loadStamps();
  const audio = createAtlasAudio();
  let activeIndex = 0;
  let currentView = 'map'; // 'map' | 'diving' | 'visit'
  let autoTourTimer = 0;
  let autoTourActive = false;
  let atlas3D = null;
  let portalStage = null;
  let toastTimer = 0;

  const root = document.createElement('div');
  root.className = 'ja-root';
  root.dataset.view = 'map';

  const dialNotchesHtml = JAPAN_PLACES.map((p, idx) => {
    const angleDeg = -90 + (idx / TOTAL) * 360;
    const rad = (angleDeg * Math.PI) / 180;
    const r = 55;
    const tx = Math.cos(rad) * r;
    const ty = Math.sin(rad) * r;
    return `<button type="button" class="ja-dial-notch${idx === 0 ? ' is-active' : ''}" data-dial-idx="${idx}" style="transform: translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px)" aria-label="Pilih ${escapeHtml(p.name)}">${p.code}</button>`;
  }).join('');

  const railBtnsHtml = JAPAN_PLACES.map((p, idx) => `
    <button type="button" class="ja-rail-btn${idx === 0 ? ' is-active' : ''}" data-rail-idx="${idx}" aria-label="Menuju ${escapeHtml(p.name)}">
      <span class="ja-rail-label">${p.code} · ${escapeHtml(p.shortCity)}</span>
    </button>
  `).join('');

  const pinTagsHtml = JAPAN_PLACES.map((p, idx) => `
    <button type="button" class="ja-pin-tag${idx === 0 ? ' is-active' : ''}" data-pin-idx="${idx}" aria-label="${escapeHtml(p.name)}">
      <span class="ja-pin-code">${p.code}</span>
      <span>${escapeHtml(p.shortCity)}</span>
    </button>
  `).join('');

  root.innerHTML = `
    <canvas class="ja-canvas" id="ja-canvas" aria-label="Peta relief 3D interaktif kepulauan Jepang"></canvas>
    <div class="ja-vignette" aria-hidden="true"></div>
    <div class="ja-pins-layer" id="ja-pins">${pinTagsHtml}</div>

    <header class="ja-top">
      <div class="ja-top-left">
        <a class="ja-back-btn" href="/dashboard">&#8592; Dashboard 3D</a>
        <div class="ja-brand-title">
          <h1>Jepang</h1>
          <span class="ja-brand-sub">Atlas Perjalanan · ${TOTAL} Gerbang &amp; Lokasi</span>
        </div>
      </div>
      <div class="ja-top-right">
        <span class="ja-clock" id="ja-clock">${formatTokyoTime()}</span>
        <button type="button" class="ja-hud-btn" id="ja-overview-btn" title="Lihat seluruh kepulauan Jepang">Peta Utuh</button>
        <button type="button" class="ja-hud-btn" id="ja-tour-btn" aria-pressed="false">Putar Tur</button>
        <button type="button" class="ja-hud-btn ja-stamp-pill" id="ja-stamps-btn">
          <span class="ja-stamp-dot" aria-hidden="true"></span>
          <span id="ja-stamps-count">Stempel ${stamps.size}/${TOTAL}</span>
        </button>
        <button type="button" class="ja-hud-btn" id="ja-sound-btn" aria-pressed="false">Suara</button>
      </div>
    </header>

    <section class="ja-dock" aria-label="Pemilih lokasi unik Jepang">
      <div class="ja-dial-wrap">
        <div class="ja-dial" id="ja-dial" role="slider" tabindex="0" aria-label="Kompas pilih tempat di Jepang" aria-valuemin="1" aria-valuemax="${TOTAL}" aria-valuenow="1" aria-valuetext="${escapeHtml(JAPAN_PLACES[0].name)}">
          <div class="ja-dial-ring" aria-hidden="true"></div>
          <div class="ja-dial-needle" id="ja-dial-needle" aria-hidden="true"></div>
          <div class="ja-dial-core" aria-hidden="true">
            <span class="ja-dial-kanji" id="ja-dial-kanji">${JAPAN_PLACES[0].kanji}</span>
            <span class="ja-dial-step" id="ja-dial-step">01 / 0${TOTAL}</span>
          </div>
          ${dialNotchesHtml}
        </div>
        <span class="ja-dial-hint">Putar / klik nomor</span>
      </div>

      <article class="ja-card" id="ja-card" aria-live="polite">
        <div class="ja-card-meta">
          <span id="ja-card-meta-text">01/0${TOTAL} · ${escapeHtml(JAPAN_PLACES[0].city)} · ${escapeHtml(JAPAN_PLACES[0].distanceLabel)}</span>
          <span class="ja-card-stamp-badge" id="ja-card-stamped" hidden>Tercap</span>
        </div>
        <h2 class="ja-card-title" id="ja-card-title">${escapeHtml(JAPAN_PLACES[0].name)}</h2>
        <p class="ja-card-tagline" id="ja-card-tagline">${escapeHtml(JAPAN_PLACES[0].tagline)}</p>
        <div class="ja-card-actions">
          <button type="button" class="ja-btn-visit" id="ja-visit-btn">Masuki Lokasi Ini &#8594;</button>
          <button type="button" class="ja-btn-step" id="ja-prev-btn" aria-label="Tempat sebelumnya">&#8592;</button>
          <button type="button" class="ja-btn-step" id="ja-next-btn" aria-label="Tempat berikutnya">&#8594;</button>
        </div>
        <div class="ja-card-route-note" id="ja-card-transport">${escapeHtml(JAPAN_PLACES[0].transportLabel)} · ${escapeHtml(JAPAN_PLACES[0].elevationText)}</div>
      </article>
    </section>

    <nav class="ja-rail" aria-label="Rute perjalanan Jepang">
      <div class="ja-rail-track" aria-hidden="true"><div class="ja-rail-fill" id="ja-rail-fill"></div></div>
      ${railBtnsHtml}
    </nav>

    <section class="ja-visit" id="ja-visit" aria-hidden="true">
      <div class="jp-stage-canvases" id="jp-stage-canvases"></div>
      <div class="jp-portal-scrim" aria-hidden="true"></div>

      <div class="ja-visit-top">
        <button type="button" class="ja-hud-btn" id="ja-return-map-btn">&#8592; Peta 3D Jepang</button>
        <div class="ja-top-right">
          <button type="button" class="ja-hud-btn" id="jp-autowalk-btn" aria-pressed="false">Putar Perjalanan</button>
          <button type="button" class="ja-hud-btn ja-stamp-pill" id="jp-visit-stamps-btn">
            <span class="ja-stamp-dot" aria-hidden="true"></span>
            <span id="jp-visit-stamps-count">Stempel ${stamps.size}/${TOTAL}</span>
          </button>
          <button type="button" class="ja-hud-btn" id="ja-visit-sound-btn" aria-pressed="false">Suara</button>
        </div>
      </div>

      <div class="jp-caption-bar" id="jp-caption-bar" aria-live="polite">
        <p class="jp-caption-kicker" id="jp-cap-kicker"></p>
        <h2 class="jp-caption-title" id="jp-cap-title"></h2>
        <p class="jp-caption-text" id="jp-cap-text"></p>
        <div class="jp-caption-controls">
          <button type="button" class="jp-phrase-pill" id="jp-cap-phrase" title="Dengar pengucapan bahasa Jepang"></button>
          <button type="button" class="ja-hud-btn" id="jp-open-drawer-btn"></button>
          <button type="button" class="ja-btn-visit" id="jp-step-next-btn">Masuk Gerbang &#8594;</button>
        </div>
        <div class="jp-scroll-cue" id="jp-scroll-cue">Gulir mouse ke bawah untuk terbang menembus gerbang &#8595;</div>
      </div>

      <aside class="jp-drawer" id="jp-drawer" aria-label="Interaksi budaya lokasi"></aside>
    </section>

    <div class="ja-toast" id="ja-toast" role="status" aria-live="polite">
      <span class="ja-toast-seal" id="ja-toast-kanji">雷門</span>
      <div>
        <strong id="ja-toast-title">Stempel Tercap</strong>
        <div id="ja-toast-sub" style="font-size:12px;color:#c9c1b4"></div>
      </div>
    </div>

    <div class="ja-modal-backdrop" id="ja-modal" role="dialog" aria-modal="true" aria-labelledby="ja-modal-title">
      <div class="ja-modal">
        <div class="ja-modal-head">
          <h2 id="ja-modal-title">Buku Stempel Perjalanan Jepang</h2>
          <button type="button" class="ja-hud-btn" id="ja-modal-close">Tutup</button>
        </div>
        <p style="margin:0 0 16px;font-size:14px;color:#c9c1b4;line-height:1.5">Setiap gerbang yang kamu lalui dan eksplorasi mencap stempel Eki-Stamp permanen ke rute peta 3D Jepangmu.</p>
        <div class="ja-stamps-grid" id="ja-stamps-grid"></div>
        <div class="ja-modal-links">
          <a class="ja-back-btn" href="/profil/jepang/jelajah">Ruang Jelajah Asakusa &#8599;</a>
          <a class="ja-back-btn" href="/profil/jepang/budaya">Ruang Budaya Senso-ji &#8599;</a>
          <a class="ja-back-btn" href="/profil/jepang/bahasa">Ruang Dialog Tokyo &#8599;</a>
          <a class="ja-back-btn" href="/dashboard">Kembali ke Dashboard 3D</a>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(root);

  // DOM references
  const canvas = root.querySelector('#ja-canvas');
  const pinButtons = [...root.querySelectorAll('.ja-pin-tag')];
  const dialEl = root.querySelector('#ja-dial');
  const dialNeedle = root.querySelector('#ja-dial-needle');
  const dialKanji = root.querySelector('#ja-dial-kanji');
  const dialStep = root.querySelector('#ja-dial-step');
  const dialNotches = [...root.querySelectorAll('.ja-dial-notch')];
  const railBtns = [...root.querySelectorAll('.ja-rail-btn')];
  const railFill = root.querySelector('#ja-rail-fill');
  const cardMetaText = root.querySelector('#ja-card-meta-text');
  const cardStamped = root.querySelector('#ja-card-stamped');
  const cardTitle = root.querySelector('#ja-card-title');
  const cardTagline = root.querySelector('#ja-card-tagline');
  const cardTransport = root.querySelector('#ja-card-transport');
  const stampsCountEl = root.querySelector('#ja-stamps-count');
  const visitStampsCountEl = root.querySelector('#jp-visit-stamps-count');
  const soundBtn = root.querySelector('#ja-sound-btn');
  const visitSoundBtn = root.querySelector('#ja-visit-sound-btn');
  const tourBtn = root.querySelector('#ja-tour-btn');
  const autoWalkBtn = root.querySelector('#jp-autowalk-btn');
  const visitSection = root.querySelector('#ja-visit');
  const stageCanvases = root.querySelector('#jp-stage-canvases');
  const capBar = root.querySelector('#jp-caption-bar');
  const capKicker = root.querySelector('#jp-cap-kicker');
  const capTitle = root.querySelector('#jp-cap-title');
  const capText = root.querySelector('#jp-cap-text');
  const capPhrase = root.querySelector('#jp-cap-phrase');
  const openDrawerBtn = root.querySelector('#jp-open-drawer-btn');
  const stepNextBtn = root.querySelector('#jp-step-next-btn');
  const scrollCue = root.querySelector('#jp-scroll-cue');
  const drawerEl = root.querySelector('#jp-drawer');
  const modalEl = root.querySelector('#ja-modal');
  const stampsGrid = root.querySelector('#ja-stamps-grid');
  const toastEl = root.querySelector('#ja-toast');

  const clockEl = root.querySelector('#ja-clock');
  window.setInterval(() => { clockEl.textContent = formatTokyoTime(); }, 30000);

  function showToast(place) {
    root.querySelector('#ja-toast-kanji').textContent = place.kanji;
    root.querySelector('#ja-toast-title').textContent = `Stempel ${place.shortCity} Tercap`;
    root.querySelector('#ja-toast-sub').textContent = `${place.name} · ${stamps.size}/${TOTAL} lokasi selesai`;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.remove('is-show'), 3200);
  }

  function awardStamp(place) {
    if (stamps.has(place.id)) return;
    stamps.add(place.id);
    saveStamps(stamps);
    audio.playStamp();
    syncStampUI();
    showToast(place);
  }

  function syncStampUI() {
    const label = `Stempel ${stamps.size}/${TOTAL}`;
    stampsCountEl.textContent = label;
    visitStampsCountEl.textContent = label;
    atlas3D?.setVisited(stamps);

    JAPAN_PLACES.forEach((p, idx) => {
      const has = stamps.has(p.id);
      pinButtons[idx]?.classList.toggle('is-stamped', has);
      dialNotches[idx]?.classList.toggle('is-stamped', has);
      railBtns[idx]?.classList.toggle('is-stamped', has);
    });

    cardStamped.hidden = !stamps.has(JAPAN_PLACES[activeIndex].id);

    stampsGrid.innerHTML = JAPAN_PLACES.map((p, idx) => {
      const has = stamps.has(p.id);
      return `
        <button type="button" class="ja-stamp-card${has ? ' is-stamped' : ''}" data-modal-jump="${idx}">
          <div class="ja-stamp-circle">${p.kanji}</div>
          <strong>${escapeHtml(p.shortCity)}</strong>
          <span>${has ? 'Tercap' : 'Belum dikunjungi'}</span>
        </button>
      `;
    }).join('');
  }

  function syncSoundButtons() {
    const on = audio.isEnabled();
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.textContent = on ? 'Suara Aktif' : 'Suara';
    visitSoundBtn.setAttribute('aria-pressed', String(on));
    visitSoundBtn.textContent = on ? 'Suara Aktif' : 'Suara';
  }

  function syncAutoWalkBtn() {
    const on = portalStage?.isAutoWalk() ?? false;
    autoWalkBtn.setAttribute('aria-pressed', String(on));
    autoWalkBtn.textContent = on ? 'Jeda Perjalanan' : 'Putar Perjalanan';
  }

  function stopAutoTour() {
    autoTourActive = false;
    clearInterval(autoTourTimer);
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.textContent = 'Putar Tur';
  }

  function syncSharedControls(idx) {
    const place = JAPAN_PLACES[idx];
    const deg = (idx / TOTAL) * 360;
    dialNeedle.style.transform = `rotate(${deg}deg)`;
    dialKanji.textContent = place.kanji;
    dialStep.textContent = `${place.code} / 0${TOTAL}`;
    dialEl.setAttribute('aria-valuenow', String(idx + 1));
    dialEl.setAttribute('aria-valuetext', place.name);

    dialNotches.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    railBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    pinButtons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    railFill.style.height = `${(idx / (TOTAL - 1)) * 100}%`;

    cardMetaText.textContent = `${place.code}/0${TOTAL} · ${place.city} · ${place.distanceLabel}`;
    cardStamped.hidden = !stamps.has(place.id);
    cardTitle.textContent = place.name;
    cardTagline.textContent = place.tagline;
    cardTransport.textContent = `${place.transportLabel} · ${place.elevationText}`;
  }

  function selectPlace(index, { animateTrain = true } = {}) {
    const wrapped = (index + TOTAL) % TOTAL;
    const changed = wrapped !== activeIndex;
    activeIndex = wrapped;
    syncSharedControls(activeIndex);
    atlas3D?.focusPlace(activeIndex, { animateTrain });
    if (changed && animateTrain) audio.playGlide();
  }

  // ============================================================================
  // PORTAL CAPTION & ON-DEMAND CULTURAL ACTIVITY DRAWER
  // ============================================================================
  function renderPortalCaption(idx) {
    const place = JAPAN_PLACES[idx];
    capKicker.textContent = `${place.code} / 0${TOTAL} · ${place.city.toUpperCase()}`;
    capTitle.textContent = place.name;
    capText.textContent = place.story;
    capPhrase.innerHTML = `<span lang="ja" style="font-weight:600">${escapeHtml(place.phrase.script)}</span> <span style="color:#e5b357">${escapeHtml(place.phrase.reading)}</span>`;
    openDrawerBtn.textContent = place.actionLabel;
    audio.setMode(place.soundMode);

    if (idx === TOTAL - 1) {
      stepNextBtn.innerHTML = 'Buku Stempel &#8594;';
      scrollCue.textContent = 'Gerbang terakhir · Gulir ke atas untuk mundur atau buka Buku Stempel';
    } else {
      const next = JAPAN_PLACES[idx + 1];
      stepNextBtn.innerHTML = `Masuk ke ${escapeHtml(next.shortCity)} &#8594;`;
      scrollCue.textContent = 'Gulir mouse ke bawah untuk terbang menembus gerbang ↓';
    }

    // Close open drawer cleanly when flying to a new portal
    closeDrawer();
  }

  function closeDrawer() {
    drawerEl.classList.remove('is-open');
    visitSection.classList.remove('has-drawer');
  }

  function showDrawer() {
    drawerEl.classList.add('is-open');
    visitSection.classList.add('has-drawer');
  }

  function openCulturalDrawer(idx) {
    const place = JAPAN_PLACES[idx];
    const header = `
      <div class="ja-activity-head">
        <span class="ja-activity-kicker">${place.code} · ${escapeHtml(place.shortCity)}</span>
        <button type="button" class="ja-hud-btn" id="jp-close-drawer" style="padding:4px 10px;font-size:12px">Tutup</button>
      </div>
    `;

    if (place.interactionType === 'kaminarimon-notes') {
      drawerEl.innerHTML = `
        ${header}
        <h3 class="ja-activity-title">Arsitektur Gerbang Kaminarimon</h3>
        <div style="display:grid;gap:8px;margin-bottom:12px">
          ${place.details.map(d => `
            <div style="padding:10px 12px;border-radius:7px;border:1px solid rgba(243,236,224,0.14);background:rgba(255,255,255,0.03)">
              <strong style="display:block;font-size:13px;color:#e5b357">${escapeHtml(d.title)}</strong>
              <span style="font-size:12.5px;color:#c9c1b4;line-height:1.45">${escapeHtml(d.body)}</span>
            </div>
          `).join('')}
        </div>
        <button type="button" class="ja-act-btn" id="jp-stamp-kaminarimon">Cap Stempel Kaminarimon (${place.kanji})</button>
      `;
      drawerEl.querySelector('#jp-stamp-kaminarimon').addEventListener('click', () => awardStamp(place));
    } else if (place.interactionType === 'omikuji') {
      drawerEl.innerHTML = `
        ${header}
        <h3 class="ja-activity-title">Kocok Tabung Omikuji</h3>
        <p class="ja-activity-text">Kocok tabung kayu tradisional Senso-ji untuk menarik satu kertas keberuntungan.</p>
        <div class="ja-omikuji-row">
          <div class="ja-omikuji-box" id="ja-omi-box" aria-hidden="true">籤</div>
          <button type="button" class="ja-act-btn" id="ja-omi-shake">Kocok Tabung Kayu</button>
        </div>
        <div id="ja-omi-out"></div>
      `;
      drawerEl.querySelector('#ja-omi-shake').addEventListener('click', () => {
        const box = drawerEl.querySelector('#ja-omi-box');
        box.classList.remove('is-shaking');
        void box.offsetWidth;
        box.classList.add('is-shaking');
        audio.playRattle();
        const pick = place.omikujiPool[Math.floor(Math.random() * place.omikujiPool.length)];
        window.setTimeout(() => {
          drawerEl.querySelector('#ja-omi-out').innerHTML = `
            <div class="ja-omikuji-result">
              <div class="ja-omikuji-rank"><strong>${pick.rank}</strong> <span>${pick.reading} · ${pick.meaning}</span></div>
              <p>${escapeHtml(pick.note)}</p>
            </div>
          `;
          awardStamp(place);
        }, 420);
      });
    } else if (place.interactionType === 'fuji-lens') {
      drawerEl.innerHTML = `
        ${header}
        <h3 class="ja-activity-title">Ubah Cahaya Gunung Fuji</h3>
        <p class="ja-activity-text">Amati bagaimana atmosfer Danau Ashi mengubah warna puncak bersalju Fuji (3.776 m).</p>
        <div class="ja-pill-row">
          ${place.moods.map((m, i) => `<button type="button" class="ja-pill${i === 0 ? ' is-active' : ''}" data-mood-idx="${i}">${escapeHtml(m.label)}</button>`).join('')}
        </div>
        <div class="ja-feedback" id="ja-fuji-note">
          <strong>${escapeHtml(place.moods[0].temp)}</strong><br>${escapeHtml(place.moods[0].note)}
        </div>
      `;
      drawerEl.querySelectorAll('[data-mood-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const m = place.moods[Number(btn.dataset.moodIdx)];
          drawerEl.querySelectorAll('[data-mood-idx]').forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          portalStage?.setSkyFilter(m.filter);
          drawerEl.querySelector('#ja-fuji-note').innerHTML = `<strong>${escapeHtml(m.temp)}</strong><br>${escapeHtml(m.note)}`;
          awardStamp(place);
        });
      });
    } else if (place.interactionType === 'ojigi-lab') {
      const getLevel = deg => place.ojigiLevels.find(l => deg >= l.min && deg <= l.max) || place.ojigiLevels[1];
      const init = getLevel(30);
      drawerEl.innerHTML = `
        ${header}
        <h3 class="ja-activity-title">Latihan Sudut Ojigi (0°–45°)</h3>
        <div class="ja-ojigi-stage">
          <svg class="ja-ojigi-svg" viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <line x1="12" y1="70" x2="68" y2="70" stroke="rgba(243,236,224,0.28)" stroke-width="2"/>
            <line x1="36" y1="70" x2="36" y2="44" stroke="#f3ece0" stroke-width="4" stroke-linecap="round"/>
            <g id="ja-ojigi-torso" transform="rotate(30 36 44)">
              <line x1="36" y1="44" x2="36" y2="21" stroke="#e5b357" stroke-width="4.5" stroke-linecap="round"/>
              <circle cx="36" cy="13" r="6.5" fill="#c84232"/>
            </g>
          </svg>
          <div>
            <strong id="ja-ojigi-name" style="color:#f3ece0;font-size:13.5px">${escapeHtml(init.name)}</strong>
            <p id="ja-ojigi-desc" style="margin:4px 0 0;font-size:12px;color:#c9c1b4;line-height:1.4">${escapeHtml(init.desc)}</p>
          </div>
        </div>
        <label for="ja-ojigi-slider" style="font-size:12px;color:#c9c1b4;display:flex;justify-content:space-between">
          <span>Geser sudut membungkuk</span><strong id="ja-ojigi-deg">30°</strong>
        </label>
        <input type="range" id="ja-ojigi-slider" class="ja-slider" min="5" max="45" value="30">
        <p class="ja-activity-text" style="margin-bottom:8px;color:#f3ece0"><strong>Etika Gerbang Torii:</strong> ${escapeHtml(place.etiquetteQuiz.prompt)}</p>
        <div class="ja-choice-list">
          ${place.etiquetteQuiz.options.map((o, i) => `<button type="button" class="ja-choice-btn" data-quiz-idx="${i}">${escapeHtml(o.text)}</button>`).join('')}
        </div>
        <div id="ja-quiz-out"></div>
      `;
      const slider = drawerEl.querySelector('#ja-ojigi-slider');
      slider.addEventListener('input', () => {
        const deg = Number(slider.value);
        const lvl = getLevel(deg);
        drawerEl.querySelector('#ja-ojigi-deg').textContent = `${deg}°`;
        drawerEl.querySelector('#ja-ojigi-torso').setAttribute('transform', `rotate(${deg} 36 44)`);
        drawerEl.querySelector('#ja-ojigi-name').textContent = lvl.name;
        drawerEl.querySelector('#ja-ojigi-desc').textContent = lvl.desc;
      });
      drawerEl.querySelectorAll('[data-quiz-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const opt = place.etiquetteQuiz.options[Number(btn.dataset.quizIdx)];
          drawerEl.querySelectorAll('[data-quiz-idx]').forEach(b => b.classList.remove('is-correct', 'is-wrong'));
          btn.classList.add(opt.correct ? 'is-correct' : 'is-wrong');
          drawerEl.querySelector('#ja-quiz-out').innerHTML = `<div class="ja-feedback">${escapeHtml(opt.feedback)}</div>`;
          if (opt.correct) awardStamp(place);
        });
      });
    } else if (place.interactionType === 'nara-deer') {
      let step = 0;
      const syncDeer = () => {
        const s = place.deerSteps[step];
        drawerEl.querySelector('#ja-deer-status').innerHTML = `<strong>Langkah ${step + 1}/3:</strong> ${escapeHtml(s.label)}<br><span style="color:#c9c1b4">${escapeHtml(s.hint)}</span>`;
        drawerEl.querySelector('#ja-deer-btn').textContent = step === 0 ? 'Membungkuk Menyapa Rusa' : (step === 1 ? 'Berikan Shika Senbei' : 'Tunjukkan Telapak Tangan Kosong');
      };
      drawerEl.innerHTML = `
        ${header}
        <h3 class="ja-activity-title">Sapa Rusa Suci Nara</h3>
        <div class="ja-feedback" id="ja-deer-status" style="margin-top:0;margin-bottom:12px"></div>
        <button type="button" class="ja-act-btn" id="ja-deer-btn"></button>
        <div style="display:grid;gap:8px;margin-top:12px">
          ${place.facts.map(f => `
            <div style="padding:9px 11px;border-radius:7px;border:1px solid rgba(243,236,224,0.12);background:rgba(255,255,255,0.03)">
              <strong style="display:block;font-size:12.5px;color:#e5b357">${escapeHtml(f.title)}</strong>
              <span style="font-size:12px;color:#c9c1b4;line-height:1.4">${escapeHtml(f.body)}</span>
            </div>
          `).join('')}
        </div>
      `;
      syncDeer();
      drawerEl.querySelector('#ja-deer-btn').addEventListener('click', () => {
        audio.playGlide();
        if (step < place.deerSteps.length - 1) {
          step += 1;
          syncDeer();
          if (step === place.deerSteps.length - 1) awardStamp(place);
        } else {
          awardStamp(place);
          step = 0;
          syncDeer();
        }
      });
    } else if (place.interactionType === 'dialog-food') {
      let dlgIdx = 0;
      const renderDlg = () => {
        const d = place.dialogues[dlgIdx];
        drawerEl.innerHTML = `
          ${header}
          <h3 class="ja-activity-title">Dialog Kedai Malam (${dlgIdx + 1}/${place.dialogues.length})</h3>
          <p class="ja-activity-text">${escapeHtml(d.scene)}</p>
          <div class="ja-phrase-chip">
            <div>
              <div style="font-size:15px;font-weight:600" lang="ja">${escapeHtml(d.jpPrompt)}</div>
              <div style="font-size:12px;color:#c9c1b4">${escapeHtml(d.romajiPrompt)} · "${escapeHtml(d.meaningPrompt)}"</div>
            </div>
            <div style="display:flex;gap:4px">
              <button type="button" class="ja-speak-btn" data-spd="0.95">1.0x</button>
              <button type="button" class="ja-speak-btn" data-spd="0.68">0.7x</button>
            </div>
          </div>
          <div class="ja-choice-list">
            ${d.choices.map((c, i) => `
              <button type="button" class="ja-choice-btn" data-dlg-choice="${i}">
                <strong lang="ja">${escapeHtml(c.jp)}</strong><br>
                <span style="color:#c9c1b4">${escapeHtml(c.romaji)} · ${escapeHtml(c.meaning)}</span>
              </button>`).join('')}
          </div>
          <div id="ja-dlg-feedback"></div>
          <div class="ja-food-grid">
            ${place.foods.map(f => `
              <div class="ja-food-item">
                <img src="${f.src}" alt="${escapeHtml(f.name)}" width="120" height="90" loading="lazy" decoding="async">
                <div><strong>${escapeHtml(f.name)}</strong><span>${escapeHtml(f.note)}</span></div>
              </div>
            `).join('')}
          </div>
        `;
        drawerEl.querySelector('#jp-close-drawer')?.addEventListener('click', closeDrawer);
        drawerEl.querySelectorAll('[data-spd]').forEach(btn => {
          btn.addEventListener('click', () => speakJapanese(d.jpPrompt, Number(btn.dataset.spd)));
        });
        drawerEl.querySelectorAll('[data-dlg-choice]').forEach(btn => {
          btn.addEventListener('click', () => {
            const c = d.choices[Number(btn.dataset.dlgChoice)];
            drawerEl.querySelectorAll('[data-dlg-choice]').forEach(b => b.classList.remove('is-correct', 'is-wrong'));
            btn.classList.add(c.correct ? 'is-correct' : 'is-wrong');
            speakJapanese(c.jp, 0.9);
            const nextBtn = c.correct && dlgIdx < place.dialogues.length - 1
              ? ` <button type="button" class="ja-speak-btn" id="ja-dlg-next" style="margin-left:6px">Lanjut &#8594;</button>`
              : '';
            drawerEl.querySelector('#ja-dlg-feedback').innerHTML = `<div class="ja-feedback">${escapeHtml(c.reply)}${nextBtn}</div>`;
            if (c.correct) {
              if (dlgIdx === place.dialogues.length - 1) awardStamp(place);
              drawerEl.querySelector('#ja-dlg-next')?.addEventListener('click', () => {
                dlgIdx += 1;
                renderDlg();
              });
            }
          });
        });
      };
      renderDlg();
      showDrawer();
      return;
    }

    drawerEl.querySelector('#jp-close-drawer')?.addEventListener('click', closeDrawer);
    showDrawer();
  }

  // ============================================================================
  // INITIALIZE 2.5D PORTAL WALK-THROUGH STAGE
  // ============================================================================
  portalStage = createJapanPortalStage({
    stageEl: stageCanvases,
    places: JAPAN_PLACES,
    reducedMotion: reducedMotion.matches,
    onIndexChange: idx => {
      activeIndex = idx;
      syncSharedControls(idx);
      renderPortalCaption(idx);
    },
    onProgressChange: prog => {
      if (currentView !== 'visit') return;
      railFill.style.height = `${(prog / (TOTAL - 1)) * 100}%`;
      // Gently dim caption while flying right through the middle of an archway
      const frac = Math.abs(prog - Math.round(prog));
      const fade = Math.max(0.18, 1 - frac * 1.9);
      capBar.style.opacity = fade.toFixed(2);
      syncAutoWalkBtn();
    },
  });

  // Wheel scrolling inside Visit Mode drives the smooth fly-through!
  visitSection.addEventListener('wheel', e => {
    if (currentView !== 'visit') return;
    if (drawerEl.classList.contains('is-open') && e.target.closest('.jp-drawer')) return;
    e.preventDefault();
    portalStage.nudge(e.deltaY * 0.00145);
    syncAutoWalkBtn();
  }, { passive: false });

  // ============================================================================
  // DIVE-IN & RETURN TRANSITIONS
  // ============================================================================
  function openVisit(index) {
    stopAutoTour();
    activeIndex = Math.max(0, Math.min(TOTAL - 1, index));
    currentView = 'diving';
    root.dataset.view = 'diving';
    atlas3D?.startDiveIn(activeIndex);
    audio.playGlide();

    const delay = reducedMotion.matches ? 40 : 440;
    window.setTimeout(() => {
      if (currentView !== 'diving') return;
      portalStage.jumpTo(activeIndex, { immediate: true });
      portalStage.setActive(true);
      renderPortalCaption(activeIndex);
      currentView = 'visit';
      root.dataset.view = 'visit';
      visitSection.setAttribute('aria-hidden', 'false');
    }, delay);
  }

  function closeVisit() {
    portalStage.setActive(false);
    closeDrawer();
    currentView = 'map';
    root.dataset.view = 'map';
    visitSection.setAttribute('aria-hidden', 'true');
    audio.setMode('map');
    syncSharedControls(activeIndex);
    atlas3D?.focusPlace(activeIndex, { animateTrain: false });
  }

  // ============================================================================
  // EVENT WIRING
  // ============================================================================
  const toggleSound = async () => {
    await audio.setEnabled(!audio.isEnabled());
    syncSoundButtons();
  };
  soundBtn.addEventListener('click', toggleSound);
  visitSoundBtn.addEventListener('click', toggleSound);

  root.querySelector('#ja-overview-btn').addEventListener('click', () => {
    stopAutoTour();
    atlas3D?.resetOverview();
  });

  tourBtn.addEventListener('click', () => {
    if (autoTourActive) { stopAutoTour(); return; }
    autoTourActive = true;
    tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.textContent = 'Jeda Tur';
    selectPlace(activeIndex + 1, { animateTrain: true });
    autoTourTimer = window.setInterval(() => {
      if (currentView !== 'map') return;
      selectPlace(activeIndex + 1, { animateTrain: true });
    }, 3400);
  });

  autoWalkBtn.addEventListener('click', () => {
    portalStage.setAutoWalk(!portalStage.isAutoWalk());
    syncAutoWalkBtn();
  });

  root.querySelector('#ja-visit-btn').addEventListener('click', () => openVisit(activeIndex));
  root.querySelector('#ja-prev-btn').addEventListener('click', () => { stopAutoTour(); selectPlace(activeIndex - 1); });
  root.querySelector('#ja-next-btn').addEventListener('click', () => { stopAutoTour(); selectPlace(activeIndex + 1); });
  root.querySelector('#ja-return-map-btn').addEventListener('click', () => closeVisit());

  capPhrase.addEventListener('click', () => {
    const place = JAPAN_PLACES[activeIndex];
    speakJapanese(place.phrase.script, 0.9);
  });

  openDrawerBtn.addEventListener('click', () => {
    if (drawerEl.classList.contains('is-open')) closeDrawer();
    else openCulturalDrawer(activeIndex);
  });

  stepNextBtn.addEventListener('click', () => {
    if (activeIndex === TOTAL - 1) {
      syncStampUI();
      modalEl.classList.add('is-open');
    } else {
      portalStage.step(1);
      audio.playGlide();
    }
  });

  dialNotches.forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      stopAutoTour();
      selectPlace(Number(btn.dataset.dialIdx));
    });
  });

  railBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoTour();
      const idx = Number(btn.dataset.railIdx);
      if (currentView === 'visit') {
        portalStage.jumpTo(idx, { immediate: false });
        audio.playGlide();
      } else {
        selectPlace(idx);
      }
    });
  });

  pinButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      stopAutoTour();
      const idx = Number(btn.dataset.pinIdx);
      if (idx === activeIndex) openVisit(idx);
      else selectPlace(idx);
    });
  });

  // Rotational drag & wheel on cultural compass dial
  let dialDragging = false;
  let dialStartAngle = 0;
  dialEl.addEventListener('pointerdown', e => {
    if (e.target.closest('.ja-dial-notch')) return;
    dialDragging = true;
    const rect = dialEl.getBoundingClientRect();
    dialStartAngle = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
    dialEl.setPointerCapture(e.pointerId);
  });
  dialEl.addEventListener('pointermove', e => {
    if (!dialDragging) return;
    const rect = dialEl.getBoundingClientRect();
    const angle = Math.atan2(e.clientY - (rect.top + rect.height / 2), e.clientX - (rect.left + rect.width / 2));
    const delta = angle - dialStartAngle;
    if (Math.abs(delta) > 0.48) {
      dialStartAngle = angle;
      stopAutoTour();
      selectPlace(activeIndex + (delta > 0 ? 1 : -1));
    }
  });
  dialEl.addEventListener('pointerup', () => { dialDragging = false; });
  dialEl.addEventListener('wheel', e => {
    e.preventDefault();
    stopAutoTour();
    selectPlace(activeIndex + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  // Stamps modal
  const openModal = () => { syncStampUI(); modalEl.classList.add('is-open'); };
  root.querySelector('#ja-stamps-btn').addEventListener('click', openModal);
  root.querySelector('#jp-visit-stamps-btn').addEventListener('click', openModal);
  root.querySelector('#ja-modal-close').addEventListener('click', () => modalEl.classList.remove('is-open'));
  modalEl.addEventListener('click', e => {
    if (e.target === modalEl) modalEl.classList.remove('is-open');
    const jump = e.target.closest('[data-modal-jump]');
    if (jump) {
      modalEl.classList.remove('is-open');
      const idx = Number(jump.dataset.modalJump);
      if (currentView === 'visit') portalStage.jumpTo(idx, { immediate: false });
      else selectPlace(idx);
    }
  });

  // Keyboard navigation
  window.addEventListener('keydown', e => {
    if (modalEl.classList.contains('is-open')) {
      if (e.key === 'Escape') modalEl.classList.remove('is-open');
      return;
    }
    if (currentView === 'visit') {
      if (e.key === 'Escape') {
        if (drawerEl.classList.contains('is-open')) closeDrawer();
        else closeVisit();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        portalStage.step(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        portalStage.step(-1);
      }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      stopAutoTour();
      selectPlace(activeIndex + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      stopAutoTour();
      selectPlace(activeIndex - 1);
    } else if (e.key === 'Enter' && document.activeElement === dialEl) {
      e.preventDefault();
      openVisit(activeIndex);
    }
  });

  // ============================================================================
  // BOOT 3D ARCHIPELAGO ENGINE (DESKTOP ONLY — MOBILE GOES STRAIGHT TO 2D PORTALS)
  // ============================================================================
  if (isMobileDevice()) {
    canvas.remove();
    root.querySelector('.ja-map-stage')?.remove();
    const returnMapBtn = root.querySelector('#ja-return-map-btn');
    if (returnMapBtn) returnMapBtn.hidden = true;
    root.dataset.mobile2d = 'true';
    syncStampUI();
    portalStage.jumpTo(0, { immediate: true });
    portalStage.setActive(true);
    renderPortalCaption(0);
    currentView = 'visit';
    root.dataset.view = 'visit';
    visitSection.setAttribute('aria-hidden', 'false');
    return;
  }

  try {
    const { createJapanAtlas3D } = await import('./japan-atlas-3d.mjs');
    atlas3D = await createJapanAtlas3D({
      canvas,
      places: JAPAN_PLACES,
      reducedMotion: reducedMotion.matches,
      onSelectPlace: idx => { stopAutoTour(); selectPlace(idx); },
      onDivePlace: idx => openVisit(idx),
      onProjectLabels: projected => {
        // Screen-space de-overlap for tightly spaced Tokyo & Kansai stops
        const nudges = {
          kaminarimon: [28, 12],
          sensoji: [-18, -22],
          kyoto: [4, -24],
          nara: [36, 8],
          osaka: [-36, -4],
        };
        for (let i = 0; i < projected.length; i++) {
          const tag = pinButtons[i];
          const p = projected[i];
          if (!tag || !p) continue;
          const [nx, ny] = nudges[p.id] || [0, 0];
          tag.style.opacity = p.visible ? '1' : '0';
          tag.style.pointerEvents = p.visible ? 'auto' : 'none';
          tag.style.transform = `translate(${(p.x + nx).toFixed(1)}px, ${(p.y - 10 + ny).toFixed(1)}px) translate(-50%, -100%)`;
        }
      },
    });
    syncStampUI();
    selectPlace(0, { animateTrain: false });
  } catch (err) {
    cardTransport.textContent = `Mode 3D tidak tersedia (${err.message}). Klik "Masuki Lokasi Ini" untuk langsung menjelajahi 6 gerbang Jepang.`;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initJapanAtlas, { once: true });
} else {
  void initJapanAtlas();
}
