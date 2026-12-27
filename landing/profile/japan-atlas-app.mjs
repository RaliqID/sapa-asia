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
  } catch {
    // Ignore storage/speech unavailability in restricted browsers.
  }
}

function buildAtlasWindGraph(ctx) {
  const master = ctx.createGain();
  master.gain.value = 0.0001;
  master.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), out = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < out.length; i++) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; out[i] = last * 1.8; }
  const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
  const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 420; windFilter.Q.value = 1.4;
  const windGain = ctx.createGain(); windGain.gain.value = 0.026;
  noise.connect(windFilter); windFilter.connect(windGain); windGain.connect(master); noise.start();
  return { master, windFilter, windGain };
}

function playAtlasSynthTone(ctx, { f0, f1, rampDur, baseGain, peakGain, attack, fade, stopAt, dest, type = 'sine', offset = 0 }) {
  const t = ctx.currentTime + offset, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + rampDur);
  g.gain.setValueAtTime(baseGain, t); g.gain.exponentialRampToValueAtTime(peakGain, t + attack); g.gain.exponentialRampToValueAtTime(baseGain, t + fade);
  osc.connect(g); g.connect(dest); osc.start(t); osc.stop(t + stopAt);
}

const ATLAS_AUDIO_SCALES = {
  map: [329.63, 392.0, 440.0, 587.33, 659.25],
  temple: [659.25, 783.99, 880.0, 1046.5, 1174.66],
  mountain: [261.63, 293.66, 392.0, 440.0],
  forest: [392.0, 440.0, 523.25, 587.33, 783.99],
  bell: [146.83, 220.0, 293.66],
  station: [440.0, 523.25, 659.25, 783.99],
};

function createAtlasAudio() {
  let ctx = null, nodes = null, timer = 0, enabled = false, currentMode = 'map';
  const ensure = () => {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); nodes = buildAtlasWindGraph(ctx); return true; }
    catch { ctx = null; nodes = null; return false; }
  };
  const scheduleAtmosphere = () => {
    clearTimeout(timer);
    if (!enabled) return;
    const pool = ATLAS_AUDIO_SCALES[currentMode] || ATLAS_AUDIO_SCALES.map;
    const freq = pool[Math.floor(Math.random() * pool.length)];
    const dur = currentMode === 'bell' ? 3.4 : (currentMode === 'mountain' ? 2.6 : 1.7);
    if (ctx && nodes && !document.hidden) {
      playAtlasSynthTone(ctx, { f0: freq, f1: freq, rampDur: 0, baseGain: 0.0001, peakGain: currentMode === 'bell' ? 0.07 : 0.045, attack: 0.025, fade: dur, stopAt: dur + 0.05, dest: nodes.master, type: currentMode === 'station' ? 'triangle' : 'sine' });
    }
    timer = window.setTimeout(scheduleAtmosphere, currentMode === 'bell' ? 4200 : 2500 + Math.random() * 2600);
  };
  const playTone = opts => { if (!ensure()) return; if (ctx.state === 'suspended') void ctx.resume(); playAtlasSynthTone(ctx, opts); };

  return {
    async setEnabled(next) {
      if (!ensure()) return false;
      if (ctx.state === 'suspended') await ctx.resume();
      enabled = Boolean(next);
      nodes.master.gain.setTargetAtTime(enabled ? 0.85 : 0.0001, ctx.currentTime, 0.25);
      if (enabled) scheduleAtmosphere(); else clearTimeout(timer);
      return enabled;
    },
    isEnabled: () => enabled,
    setMode(mode) {
      currentMode = mode || 'map';
      if (ctx && nodes) {
        const freqMap = { map: 380, temple: 520, mountain: 680, forest: 460, bell: 300, station: 560 };
        const gainMap = { map: 0.025, temple: 0.02, mountain: 0.055, forest: 0.042, bell: 0.022, station: 0.03 };
        nodes.windFilter.frequency.setTargetAtTime(freqMap[currentMode] ?? 420, ctx.currentTime, 0.35);
        nodes.windGain.gain.setTargetAtTime(gainMap[currentMode] ?? 0.026, ctx.currentTime, 0.35);
      }
      if (enabled) scheduleAtmosphere();
    },
    playTone,
    playGlide() { if (enabled) playTone({ f0: 280, f1: 520, rampDur: 0.3, baseGain: 0.0001, peakGain: 0.05, attack: 0.07, fade: 0.35, stopAt: 0.38, dest: nodes.master }); },
    playRattle() {
      if (!ensure()) return;
      if (ctx.state === 'suspended') void ctx.resume();
      for (let i = 0; i < 5; i++) playAtlasSynthTone(ctx, { f0: 320 + (i % 3) * 80, f1: 130, rampDur: 0.05, baseGain: 0.001, peakGain: 0.09, attack: 0.008, fade: 0.06, stopAt: 0.065, dest: ctx.destination, type: 'triangle', offset: i * 0.075 });
    },
    playStamp() { playTone({ f0: 150, f1: 46, rampDur: 0.16, baseGain: 0.001, peakGain: 0.22, attack: 0.012, fade: 0.19, stopAt: 0.21, dest: ctx.destination }); },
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
  } catch {
    // Ignore storage/speech unavailability in restricted browsers.
  }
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

function buildJapanAtlasRootDom(stamps) {
  const root = document.createElement('div');
  root.className = 'ja-root';
  root.dataset.view = 'map';
  const dialNotchesHtml = JAPAN_PLACES.map((p, idx) => {
    const rad = ((-90 + (idx / TOTAL) * 360) * Math.PI) / 180;
    return `<button type="button" class="ja-dial-notch${idx === 0 ? ' is-active' : ''}" data-dial-idx="${idx}" style="transform: translate(${(Math.cos(rad) * 55).toFixed(1)}px, ${(Math.sin(rad) * 55).toFixed(1)}px)" aria-label="Pilih ${escapeHtml(p.name)}">${p.code}</button>`;
  }).join('');
  const railBtnsHtml = JAPAN_PLACES.map((p, idx) => `<button type="button" class="ja-rail-btn${idx === 0 ? ' is-active' : ''}" data-rail-idx="${idx}" aria-label="Menuju ${escapeHtml(p.name)}"><span class="ja-rail-label">${p.code} · ${escapeHtml(p.shortCity)}</span></button>`).join('');
  const pinTagsHtml = JAPAN_PLACES.map((p, idx) => `<button type="button" class="ja-pin-tag${idx === 0 ? ' is-active' : ''}" data-pin-idx="${idx}" aria-label="${escapeHtml(p.name)}"><span class="ja-pin-code">${p.code}</span><span>${escapeHtml(p.shortCity)}</span></button>`).join('');
  const p0 = JAPAN_PLACES[0];
  root.innerHTML = `<canvas class="ja-canvas" id="ja-canvas" aria-label="Peta relief 3D interaktif kepulauan Jepang"></canvas><div class="ja-vignette" aria-hidden="true"></div><div class="ja-pins-layer" id="ja-pins">${pinTagsHtml}</div><header class="ja-top"><div class="ja-top-left"><a class="ja-back-btn" href="/dashboard">&#8592; Dashboard 3D</a><div class="ja-brand-title"><h1>Jepang</h1><span class="ja-brand-sub">Atlas Perjalanan · ${TOTAL} Gerbang &amp; Lokasi</span></div></div><div class="ja-top-right"><span class="ja-clock" id="ja-clock">${formatTokyoTime()}</span><button type="button" class="ja-hud-btn" id="ja-overview-btn" title="Lihat seluruh kepulauan Jepang">Peta Utuh</button><button type="button" class="ja-hud-btn" id="ja-tour-btn" aria-pressed="false">Putar Tur</button><button type="button" class="ja-hud-btn ja-stamp-pill" id="ja-stamps-btn"><span class="ja-stamp-dot" aria-hidden="true"></span><span id="ja-stamps-count">Stempel ${stamps.size}/${TOTAL}</span></button><button type="button" class="ja-hud-btn" id="ja-sound-btn" aria-pressed="false">Suara</button></div></header><section class="ja-dock" aria-label="Pemilih lokasi unik Jepang"><div class="ja-dial-wrap"><div class="ja-dial" id="ja-dial" role="slider" tabindex="0" aria-label="Kompas pilih tempat di Jepang" aria-valuemin="1" aria-valuemax="${TOTAL}" aria-valuenow="1" aria-valuetext="${escapeHtml(p0.name)}"><div class="ja-dial-ring" aria-hidden="true"></div><div class="ja-dial-needle" id="ja-dial-needle" aria-hidden="true"></div><div class="ja-dial-core" aria-hidden="true"><span class="ja-dial-kanji" id="ja-dial-kanji">${p0.kanji}</span><span class="ja-dial-step" id="ja-dial-step">01 / 0${TOTAL}</span></div>${dialNotchesHtml}</div><span class="ja-dial-hint">Putar / klik nomor</span></div><article class="ja-card" id="ja-card" aria-live="polite"><div class="ja-card-meta"><span id="ja-card-meta-text">01/0${TOTAL} · ${escapeHtml(p0.city)} · ${escapeHtml(p0.distanceLabel)}</span><span class="ja-card-stamp-badge" id="ja-card-stamped" hidden>Tercap</span></div><h2 class="ja-card-title" id="ja-card-title">${escapeHtml(p0.name)}</h2><p class="ja-card-tagline" id="ja-card-tagline">${escapeHtml(p0.tagline)}</p><div class="ja-card-actions"><button type="button" class="ja-btn-visit" id="ja-visit-btn">Masuki Lokasi Ini &#8594;</button><button type="button" class="ja-btn-step" id="ja-prev-btn" aria-label="Tempat sebelumnya">&#8592;</button><button type="button" class="ja-btn-step" id="ja-next-btn" aria-label="Tempat berikutnya">&#8594;</button></div><div class="ja-card-route-note" id="ja-card-transport">${escapeHtml(p0.transportLabel)} · ${escapeHtml(p0.elevationText)}</div></article></section><nav class="ja-rail" aria-label="Rute perjalanan Jepang"><div class="ja-rail-track" aria-hidden="true"><div class="ja-rail-fill" id="ja-rail-fill"></div></div>${railBtnsHtml}</nav><section class="ja-visit" id="ja-visit" aria-hidden="true"><div class="jp-stage-canvases" id="jp-stage-canvases"></div><div class="jp-portal-scrim" aria-hidden="true"></div><div class="ja-visit-top"><button type="button" class="ja-hud-btn" id="ja-return-map-btn">&#8592; Peta 3D Jepang</button><div class="ja-top-right"><button type="button" class="ja-hud-btn" id="jp-autowalk-btn" aria-pressed="false">Putar Perjalanan</button><button type="button" class="ja-hud-btn ja-stamp-pill" id="jp-visit-stamps-btn"><span class="ja-stamp-dot" aria-hidden="true"></span><span id="jp-visit-stamps-count">Stempel ${stamps.size}/${TOTAL}</span></button><button type="button" class="ja-hud-btn" id="ja-visit-sound-btn" aria-pressed="false">Suara</button></div></div><div class="jp-caption-bar" id="jp-caption-bar" aria-live="polite"><p class="jp-caption-kicker" id="jp-cap-kicker"></p><h2 class="jp-caption-title" id="jp-cap-title"></h2><p class="jp-caption-text" id="jp-cap-text"></p><div class="jp-caption-controls"><button type="button" class="jp-phrase-pill" id="jp-cap-phrase" title="Dengar pengucapan bahasa Jepang"></button><button type="button" class="ja-hud-btn" id="jp-open-drawer-btn"></button><button type="button" class="ja-btn-visit" id="jp-step-next-btn">Masuk Gerbang &#8594;</button></div><div class="jp-scroll-cue" id="jp-scroll-cue">Gulir mouse ke bawah untuk terbang menembus gerbang &#8595;</div></div><aside class="jp-drawer" id="jp-drawer" aria-label="Interaksi budaya lokasi"></aside></section><div class="ja-toast" id="ja-toast" role="status" aria-live="polite"><span class="ja-toast-seal" id="ja-toast-kanji">雷門</span><div><strong id="ja-toast-title">Stempel Tercap</strong><div id="ja-toast-sub" style="font-size:12px;color:#c9c1b4"></div></div></div><div class="ja-modal-backdrop" id="ja-modal" role="dialog" aria-modal="true" aria-labelledby="ja-modal-title"><div class="ja-modal"><div class="ja-modal-head"><h2 id="ja-modal-title">Buku Stempel Perjalanan Jepang</h2><button type="button" class="ja-hud-btn" id="ja-modal-close">Tutup</button></div><p style="margin:0 0 16px;font-size:14px;color:#c9c1b4;line-height:1.5">Setiap gerbang yang kamu lalui dan eksplorasi mencap stempel Eki-Stamp permanen ke rute peta 3D Jepangmu.</p><div class="ja-stamps-grid" id="ja-stamps-grid"></div><div class="ja-modal-links"><a class="ja-back-btn" href="/profil/jepang/jelajah">Ruang Jelajah Asakusa &#8599;</a><a class="ja-back-btn" href="/profil/jepang/budaya">Ruang Budaya Senso-ji &#8599;</a><a class="ja-back-btn" href="/profil/jepang/bahasa">Ruang Dialog Tokyo &#8599;</a><a class="ja-back-btn" href="/dashboard">Kembali ke Dashboard 3D</a></div></div></div>`;
  document.body.appendChild(root);
  const q = sel => root.querySelector(sel);
  return {
    root, canvas: q('#ja-canvas'), pinButtons: [...root.querySelectorAll('.ja-pin-tag')],
    dialEl: q('#ja-dial'), dialNeedle: q('#ja-dial-needle'), dialKanji: q('#ja-dial-kanji'), dialStep: q('#ja-dial-step'),
    dialNotches: [...root.querySelectorAll('.ja-dial-notch')], railBtns: [...root.querySelectorAll('.ja-rail-btn')], railFill: q('#ja-rail-fill'),
    cardMetaText: q('#ja-card-meta-text'), cardStamped: q('#ja-card-stamped'), cardTitle: q('#ja-card-title'), cardTagline: q('#ja-card-tagline'), cardTransport: q('#ja-card-transport'),
    stampsCountEl: q('#ja-stamps-count'), visitStampsCountEl: q('#jp-visit-stamps-count'),
    soundBtn: q('#ja-sound-btn'), visitSoundBtn: q('#ja-visit-sound-btn'), tourBtn: q('#ja-tour-btn'), autoWalkBtn: q('#jp-autowalk-btn'),
    visitSection: q('#ja-visit'), stageCanvases: q('#jp-stage-canvases'), capBar: q('#jp-caption-bar'), capKicker: q('#jp-cap-kicker'), capTitle: q('#jp-cap-title'), capText: q('#jp-cap-text'),
    capPhrase: q('#jp-cap-phrase'), openDrawerBtn: q('#jp-open-drawer-btn'), stepNextBtn: q('#jp-step-next-btn'), scrollCue: q('#jp-scroll-cue'),
    drawerEl: q('#jp-drawer'), modalEl: q('#ja-modal'), stampsGrid: q('#ja-stamps-grid'), toastEl: q('#ja-toast'), clockEl: q('#ja-clock'),
  };
}

function renderAtlasStandardDrawer(drawerEl, place, header, { audio, getPortalStage, awardStamp }) {
  if (place.interactionType === 'kaminarimon-notes') {
    drawerEl.innerHTML = `${header}<h3 class="ja-activity-title">Arsitektur Gerbang Kaminarimon</h3><div style="display:grid;gap:8px;margin-bottom:12px">${place.details.map(d => `<div style="padding:10px 12px;border-radius:7px;border:1px solid rgba(243,236,224,0.14);background:rgba(255,255,255,0.03)"><strong style="display:block;font-size:13px;color:#e5b357">${escapeHtml(d.title)}</strong><span style="font-size:12.5px;color:#c9c1b4;line-height:1.45">${escapeHtml(d.body)}</span></div>`).join('')}</div><button type="button" class="ja-act-btn" id="jp-stamp-kaminarimon">Cap Stempel Kaminarimon (${place.kanji})</button>`;
    drawerEl.querySelector('#jp-stamp-kaminarimon').addEventListener('click', () => awardStamp(place));
    return true;
  }
  if (place.interactionType === 'omikuji') {
    drawerEl.innerHTML = `${header}<h3 class="ja-activity-title">Kocok Tabung Omikuji</h3><p class="ja-activity-text">Kocok tabung kayu tradisional Senso-ji untuk menarik satu kertas keberuntungan.</p><div class="ja-omikuji-row"><div class="ja-omikuji-box" id="ja-omi-box" aria-hidden="true">籤</div><button type="button" class="ja-act-btn" id="ja-omi-shake">Kocok Tabung Kayu</button></div><div id="ja-omi-out"></div>`;
    drawerEl.querySelector('#ja-omi-shake').addEventListener('click', () => {
      const box = drawerEl.querySelector('#ja-omi-box'); box.classList.remove('is-shaking'); void box.offsetWidth; box.classList.add('is-shaking');
      audio.playRattle();
      const pick = place.omikujiPool[Math.floor(Math.random() * place.omikujiPool.length)];
      window.setTimeout(() => { drawerEl.querySelector('#ja-omi-out').innerHTML = `<div class="ja-omikuji-result"><div class="ja-omikuji-rank"><strong>${pick.rank}</strong> <span>${pick.reading} · ${pick.meaning}</span></div><p>${escapeHtml(pick.note)}</p></div>`; awardStamp(place); }, 420);
    });
    return true;
  }
  if (place.interactionType === 'fuji-lens') {
    drawerEl.innerHTML = `${header}<h3 class="ja-activity-title">Ubah Cahaya Gunung Fuji</h3><p class="ja-activity-text">Amati bagaimana atmosfer Danau Ashi mengubah warna puncak bersalju Fuji (3.776 m).</p><div class="ja-pill-row">${place.moods.map((m, i) => `<button type="button" class="ja-pill${i === 0 ? ' is-active' : ''}" data-mood-idx="${i}">${escapeHtml(m.label)}</button>`).join('')}</div><div class="ja-feedback" id="ja-fuji-note"><strong>${escapeHtml(place.moods[0].temp)}</strong><br>${escapeHtml(place.moods[0].note)}</div>`;
    drawerEl.querySelectorAll('[data-mood-idx]').forEach(btn => btn.addEventListener('click', () => {
      const m = place.moods[Number(btn.dataset.moodIdx)];
      drawerEl.querySelectorAll('[data-mood-idx]').forEach(b => b.classList.remove('is-active')); btn.classList.add('is-active');
      getPortalStage()?.setSkyFilter(m.filter);
      drawerEl.querySelector('#ja-fuji-note').innerHTML = `<strong>${escapeHtml(m.temp)}</strong><br>${escapeHtml(m.note)}`;
      awardStamp(place);
    }));
    return true;
  }
  if (place.interactionType === 'ojigi-lab') {
    const getLevel = deg => place.ojigiLevels.find(l => deg >= l.min && deg <= l.max) || place.ojigiLevels[1];
    const init = getLevel(30);
    drawerEl.innerHTML = `${header}<h3 class="ja-activity-title">Latihan Sudut Ojigi (0°–45°)</h3><div class="ja-ojigi-stage"><svg class="ja-ojigi-svg" viewBox="0 0 80 80" fill="none" aria-hidden="true"><line x1="12" y1="70" x2="68" y2="70" stroke="rgba(243,236,224,0.28)" stroke-width="2"/><line x1="36" y1="70" x2="36" y2="44" stroke="#f3ece0" stroke-width="4" stroke-linecap="round"/><g id="ja-ojigi-torso" transform="rotate(30 36 44)"><line x1="36" y1="44" x2="36" y2="21" stroke="#e5b357" stroke-width="4.5" stroke-linecap="round"/><circle cx="36" cy="13" r="6.5" fill="#c84232"/></g></svg><div><strong id="ja-ojigi-name" style="color:#f3ece0;font-size:13.5px">${escapeHtml(init.name)}</strong><p id="ja-ojigi-desc" style="margin:4px 0 0;font-size:12px;color:#c9c1b4;line-height:1.4">${escapeHtml(init.desc)}</p></div></div><label for="ja-ojigi-slider" style="font-size:12px;color:#c9c1b4;display:flex;justify-content:space-between"><span>Geser sudut membungkuk</span><strong id="ja-ojigi-deg">30°</strong></label><input type="range" id="ja-ojigi-slider" class="ja-slider" min="5" max="45" value="30"><p class="ja-activity-text" style="margin-bottom:8px;color:#f3ece0"><strong>Etika Gerbang Torii:</strong> ${escapeHtml(place.etiquetteQuiz.prompt)}</p><div class="ja-choice-list">${place.etiquetteQuiz.options.map((o, i) => `<button type="button" class="ja-choice-btn" data-quiz-idx="${i}">${escapeHtml(o.text)}</button>`).join('')}</div><div id="ja-quiz-out"></div>`;
    const slider = drawerEl.querySelector('#ja-ojigi-slider');
    slider.addEventListener('input', () => {
      const deg = Number(slider.value), lvl = getLevel(deg);
      drawerEl.querySelector('#ja-ojigi-deg').textContent = `${deg}°`;
      drawerEl.querySelector('#ja-ojigi-torso').setAttribute('transform', `rotate(${deg} 36 44)`);
      drawerEl.querySelector('#ja-ojigi-name').textContent = lvl.name;
      drawerEl.querySelector('#ja-ojigi-desc').textContent = lvl.desc;
    });
    drawerEl.querySelectorAll('[data-quiz-idx]').forEach(btn => btn.addEventListener('click', () => {
      const opt = place.etiquetteQuiz.options[Number(btn.dataset.quizIdx)];
      drawerEl.querySelectorAll('[data-quiz-idx]').forEach(b => b.classList.remove('is-correct', 'is-wrong')); btn.classList.add(opt.correct ? 'is-correct' : 'is-wrong');
      drawerEl.querySelector('#ja-quiz-out').innerHTML = `<div class="ja-feedback">${escapeHtml(opt.feedback)}</div>`;
      if (opt.correct) awardStamp(place);
    }));
    return true;
  }
  return false;
}

function renderAtlasEncounterDrawer(drawerEl, place, header, { audio, awardStamp, closeDrawer }) {
  if (place.interactionType === 'nara-deer') {
    let step = 0;
    const syncDeer = () => {
      const s = place.deerSteps[step];
      drawerEl.querySelector('#ja-deer-status').innerHTML = `<strong>Langkah ${step + 1}/3:</strong> ${escapeHtml(s.label)}<br><span style="color:#c9c1b4">${escapeHtml(s.hint)}</span>`;
      drawerEl.querySelector('#ja-deer-btn').textContent = step === 0 ? 'Membungkuk Menyapa Rusa' : (step === 1 ? 'Berikan Shika Senbei' : 'Tunjukkan Telapak Tangan Kosong');
    };
    drawerEl.innerHTML = `${header}<h3 class="ja-activity-title">Sapa Rusa Suci Nara</h3><div class="ja-feedback" id="ja-deer-status" style="margin-top:0;margin-bottom:12px"></div><button type="button" class="ja-act-btn" id="ja-deer-btn"></button><div style="display:grid;gap:8px;margin-top:12px">${place.facts.map(f => `<div style="padding:9px 11px;border-radius:7px;border:1px solid rgba(243,236,224,0.12);background:rgba(255,255,255,0.03)"><strong style="display:block;font-size:12.5px;color:#e5b357">${escapeHtml(f.title)}</strong><span style="font-size:12px;color:#c9c1b4;line-height:1.4">${escapeHtml(f.body)}</span></div>`).join('')}</div>`;
    syncDeer();
    drawerEl.querySelector('#ja-deer-btn').addEventListener('click', () => {
      audio.playGlide();
      if (step < place.deerSteps.length - 1) { step += 1; syncDeer(); if (step === place.deerSteps.length - 1) awardStamp(place); }
      else { awardStamp(place); step = 0; syncDeer(); }
    });
    return false;
  }
  if (place.interactionType !== 'dialog-food') return false;
  let dlgIdx = 0;
  const renderDlg = () => {
    const d = place.dialogues[dlgIdx];
    drawerEl.innerHTML = `${header}<h3 class="ja-activity-title">Dialog Kedai Malam (${dlgIdx + 1}/${place.dialogues.length})</h3><p class="ja-activity-text">${escapeHtml(d.scene)}</p><div class="ja-phrase-chip"><div><div style="font-size:15px;font-weight:600" lang="ja">${escapeHtml(d.jpPrompt)}</div><div style="font-size:12px;color:#c9c1b4">${escapeHtml(d.romajiPrompt)} · "${escapeHtml(d.meaningPrompt)}"</div></div><div style="display:flex;gap:4px"><button type="button" class="ja-speak-btn" data-spd="0.95">1.0x</button><button type="button" class="ja-speak-btn" data-spd="0.68">0.7x</button></div></div><div class="ja-choice-list">${d.choices.map((c, i) => `<button type="button" class="ja-choice-btn" data-dlg-choice="${i}"><strong lang="ja">${escapeHtml(c.jp)}</strong><br><span style="color:#c9c1b4">${escapeHtml(c.romaji)} · ${escapeHtml(c.meaning)}</span></button>`).join('')}</div><div id="ja-dlg-feedback"></div><div class="ja-food-grid">${place.foods.map(f => `<div class="ja-food-item"><img src="${f.src}" alt="${escapeHtml(f.name)}" width="120" height="90" loading="lazy" decoding="async"><div><strong>${escapeHtml(f.name)}</strong><span>${escapeHtml(f.note)}</span></div></div>`).join('')}</div>`;
    drawerEl.querySelector('#jp-close-drawer')?.addEventListener('click', closeDrawer);
    drawerEl.querySelectorAll('[data-spd]').forEach(btn => btn.addEventListener('click', () => speakJapanese(d.jpPrompt, Number(btn.dataset.spd))));
    drawerEl.querySelectorAll('[data-dlg-choice]').forEach(btn => btn.addEventListener('click', () => {
      const c = d.choices[Number(btn.dataset.dlgChoice)];
      drawerEl.querySelectorAll('[data-dlg-choice]').forEach(b => b.classList.remove('is-correct', 'is-wrong')); btn.classList.add(c.correct ? 'is-correct' : 'is-wrong');
      speakJapanese(c.jp, 0.9);
      const nextBtn = c.correct && dlgIdx < place.dialogues.length - 1 ? ' <button type="button" class="ja-speak-btn" id="ja-dlg-next" style="margin-left:6px">Lanjut &#8594;</button>' : '';
      drawerEl.querySelector('#ja-dlg-feedback').innerHTML = `<div class="ja-feedback">${escapeHtml(c.reply)}${nextBtn}</div>`;
      if (!c.correct) return;
      if (dlgIdx === place.dialogues.length - 1) awardStamp(place);
      drawerEl.querySelector('#ja-dlg-next')?.addEventListener('click', () => { dlgIdx += 1; renderDlg(); });
    }));
  };
  renderDlg();
  return true;
}

function bindJapanAtlasInteractions(dom, state, actions) {
  const { audio, selectPlace, openVisit, closeVisit, openCulturalDrawer, closeDrawer, stopAutoTour, syncStampUI, syncSoundButtons, syncAutoWalkBtn } = actions;
  const toggleSound = async () => { await audio.setEnabled(!audio.isEnabled()); syncSoundButtons(); };
  dom.soundBtn.addEventListener('click', toggleSound);
  dom.visitSoundBtn.addEventListener('click', toggleSound);
  dom.root.querySelector('#ja-overview-btn').addEventListener('click', () => { stopAutoTour(); state.atlas3D?.resetOverview(); });
  dom.tourBtn.addEventListener('click', () => {
    if (state.autoTourActive) { stopAutoTour(); return; }
    state.autoTourActive = true; dom.tourBtn.setAttribute('aria-pressed', 'true'); dom.tourBtn.textContent = 'Jeda Tur';
    selectPlace(state.activeIndex + 1, { animateTrain: true });
    state.autoTourTimer = window.setInterval(() => { if (state.currentView === 'map') selectPlace(state.activeIndex + 1, { animateTrain: true }); }, 3400);
  });
  dom.autoWalkBtn.addEventListener('click', () => { state.portalStage.setAutoWalk(!state.portalStage.isAutoWalk()); syncAutoWalkBtn(); });
  dom.root.querySelector('#ja-visit-btn').addEventListener('click', () => openVisit(state.activeIndex));
  dom.root.querySelector('#ja-prev-btn').addEventListener('click', () => { stopAutoTour(); selectPlace(state.activeIndex - 1); });
  dom.root.querySelector('#ja-next-btn').addEventListener('click', () => { stopAutoTour(); selectPlace(state.activeIndex + 1); });
  dom.root.querySelector('#ja-return-map-btn').addEventListener('click', closeVisit);
  dom.capPhrase.addEventListener('click', () => speakJapanese(JAPAN_PLACES[state.activeIndex].phrase.script, 0.9));
  dom.openDrawerBtn.addEventListener('click', () => { if (dom.drawerEl.classList.contains('is-open')) closeDrawer(); else openCulturalDrawer(state.activeIndex); });
  dom.stepNextBtn.addEventListener('click', () => {
    if (state.activeIndex === TOTAL - 1) { syncStampUI(); dom.modalEl.classList.add('is-open'); }
    else { state.portalStage.step(1); audio.playGlide(); }
  });
  dom.dialNotches.forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); stopAutoTour(); selectPlace(Number(btn.dataset.dialIdx)); }));
  dom.railBtns.forEach(btn => btn.addEventListener('click', () => {
    stopAutoTour(); const idx = Number(btn.dataset.railIdx);
    if (state.currentView === 'visit') { state.portalStage.jumpTo(idx, { immediate: false }); audio.playGlide(); } else selectPlace(idx);
  }));
  dom.pinButtons.forEach(btn => btn.addEventListener('click', () => {
    stopAutoTour(); const idx = Number(btn.dataset.pinIdx);
    if (idx === state.activeIndex) openVisit(idx); else selectPlace(idx);
  }));

  let dialDragging = false, dialStartAngle = 0;
  dom.dialEl.addEventListener('pointerdown', e => {
    if (e.target.closest('.ja-dial-notch')) return;
    dialDragging = true; const r = dom.dialEl.getBoundingClientRect();
    dialStartAngle = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    dom.dialEl.setPointerCapture(e.pointerId);
  });
  dom.dialEl.addEventListener('pointermove', e => {
    if (!dialDragging) return;
    const r = dom.dialEl.getBoundingClientRect(), angle = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
    if (Math.abs(angle - dialStartAngle) > 0.48) { const d = angle - dialStartAngle; dialStartAngle = angle; stopAutoTour(); selectPlace(state.activeIndex + (d > 0 ? 1 : -1)); }
  });
  dom.dialEl.addEventListener('pointerup', () => { dialDragging = false; });
  dom.dialEl.addEventListener('wheel', e => { e.preventDefault(); stopAutoTour(); selectPlace(state.activeIndex + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
  dom.visitSection.addEventListener('wheel', e => {
    if (state.currentView !== 'visit' || (dom.drawerEl.classList.contains('is-open') && e.target.closest('.jp-drawer'))) return;
    e.preventDefault(); state.portalStage.nudge(e.deltaY * 0.00145); syncAutoWalkBtn();
  }, { passive: false });

  const openModal = () => { syncStampUI(); dom.modalEl.classList.add('is-open'); };
  dom.root.querySelector('#ja-stamps-btn').addEventListener('click', openModal);
  dom.root.querySelector('#jp-visit-stamps-btn').addEventListener('click', openModal);
  dom.root.querySelector('#ja-modal-close').addEventListener('click', () => dom.modalEl.classList.remove('is-open'));
  dom.modalEl.addEventListener('click', e => {
    if (e.target === dom.modalEl) dom.modalEl.classList.remove('is-open');
    const jump = e.target.closest('[data-modal-jump]');
    if (!jump) return;
    dom.modalEl.classList.remove('is-open');
    const idx = Number(jump.dataset.modalJump);
    if (state.currentView === 'visit') state.portalStage.jumpTo(idx, { immediate: false }); else selectPlace(idx);
  });
  window.addEventListener('keydown', e => {
    if (dom.modalEl.classList.contains('is-open')) { if (e.key === 'Escape') dom.modalEl.classList.remove('is-open'); return; }
    if (state.currentView === 'visit') {
      if (e.key === 'Escape') { if (dom.drawerEl.classList.contains('is-open')) closeDrawer(); else closeVisit(); }
      else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); state.portalStage.step(1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); state.portalStage.step(-1); }
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); stopAutoTour(); selectPlace(state.activeIndex + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); stopAutoTour(); selectPlace(state.activeIndex - 1); }
    else if (e.key === 'Enter' && document.activeElement === dom.dialEl) { e.preventDefault(); openVisit(state.activeIndex); }
  });
}

function syncAtlasStampDom(dom, stamps, state) {
  const label = `Stempel ${stamps.size}/${TOTAL}`;
  dom.stampsCountEl.textContent = dom.visitStampsCountEl.textContent = label;
  state.atlas3D?.setVisited(stamps);
  JAPAN_PLACES.forEach((p, idx) => {
    const has = stamps.has(p.id);
    dom.pinButtons[idx]?.classList.toggle('is-stamped', has);
    dom.dialNotches[idx]?.classList.toggle('is-stamped', has);
    dom.railBtns[idx]?.classList.toggle('is-stamped', has);
  });
  dom.cardStamped.hidden = !stamps.has(JAPAN_PLACES[state.activeIndex].id);
  dom.stampsGrid.innerHTML = JAPAN_PLACES.map((p, idx) => `<button type="button" class="ja-stamp-card${stamps.has(p.id) ? ' is-stamped' : ''}" data-modal-jump="${idx}"><div class="ja-stamp-circle">${p.kanji}</div><strong>${escapeHtml(p.shortCity)}</strong><span>${stamps.has(p.id) ? 'Tercap' : 'Belum dikunjungi'}</span></button>`).join('');
}

function syncAtlasSharedControlsDom(dom, stamps, idx) {
  const place = JAPAN_PLACES[idx];
  dom.dialNeedle.style.transform = `rotate(${(idx / TOTAL) * 360}deg)`;
  dom.dialKanji.textContent = place.kanji; dom.dialStep.textContent = `${place.code} / 0${TOTAL}`;
  dom.dialEl.setAttribute('aria-valuenow', String(idx + 1)); dom.dialEl.setAttribute('aria-valuetext', place.name);
  dom.dialNotches.forEach((b, i) => b.classList.toggle('is-active', i === idx));
  dom.railBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
  dom.pinButtons.forEach((b, i) => b.classList.toggle('is-active', i === idx));
  dom.railFill.style.height = `${(idx / (TOTAL - 1)) * 100}%`;
  dom.cardMetaText.textContent = `${place.code}/0${TOTAL} · ${place.city} · ${place.distanceLabel}`;
  dom.cardStamped.hidden = !stamps.has(place.id); dom.cardTitle.textContent = place.name;
  dom.cardTagline.textContent = place.tagline; dom.cardTransport.textContent = `${place.transportLabel} · ${place.elevationText}`;
}

function renderAtlasPortalCaptionDom(dom, audio, idx, closeDrawer) {
  const place = JAPAN_PLACES[idx];
  dom.capKicker.textContent = `${place.code} / 0${TOTAL} · ${place.city.toUpperCase()}`;
  dom.capTitle.textContent = place.name; dom.capText.textContent = place.story;
  dom.capPhrase.innerHTML = `<span lang="ja" style="font-weight:600">${escapeHtml(place.phrase.script)}</span> <span style="color:#e5b357">${escapeHtml(place.phrase.reading)}</span>`;
  dom.openDrawerBtn.textContent = place.actionLabel; audio.setMode(place.soundMode);
  dom.stepNextBtn.innerHTML = idx === TOTAL - 1 ? 'Buku Stempel &#8594;' : `Masuk ke ${escapeHtml(JAPAN_PLACES[idx + 1].shortCity)} &#8594;`;
  dom.scrollCue.textContent = idx === TOTAL - 1 ? 'Gerbang terakhir · Gulir ke atas untuk mundur atau buka Buku Stempel' : 'Gulir mouse ke bawah untuk terbang menembus gerbang ↓';
  closeDrawer();
}

async function mountJapanAtlasStage({ dom, state, syncStampUI, renderPortalCaption, stopAutoTour, selectPlace, openVisit }) {
  if (isMobileDevice()) {
    dom.canvas.remove();
    dom.root.querySelector('.ja-map-stage')?.remove();
    const returnMapBtn = dom.root.querySelector('#ja-return-map-btn');
    if (returnMapBtn) returnMapBtn.hidden = true;
    dom.root.dataset.mobile2d = 'true';
    syncStampUI();
    state.portalStage.jumpTo(0, { immediate: true });
    state.portalStage.setActive(true);
    renderPortalCaption(0);
    state.currentView = 'visit';
    dom.root.dataset.view = 'visit';
    dom.visitSection.setAttribute('aria-hidden', 'false');
    return;
  }
  try {
    const { createJapanAtlas3D } = await import('./japan-atlas-3d.mjs');
    const nudges = { kaminarimon: [28, 12], sensoji: [-18, -22], kyoto: [4, -24], nara: [36, 8], osaka: [-36, -4] };
    state.atlas3D = await createJapanAtlas3D({
      canvas: dom.canvas, places: JAPAN_PLACES, reducedMotion: reducedMotion.matches,
      onSelectPlace: idx => { stopAutoTour(); selectPlace(idx); }, onDivePlace: openVisit,
      onProjectLabels: projected => projected.forEach((p, i) => {
        const tag = dom.pinButtons[i]; if (!tag || !p) return;
        const [nx, ny] = nudges[p.id] || [0, 0];
        tag.style.opacity = p.visible ? '1' : '0'; tag.style.pointerEvents = p.visible ? 'auto' : 'none';
        tag.style.transform = `translate(${(p.x + nx).toFixed(1)}px, ${(p.y - 10 + ny).toFixed(1)}px) translate(-50%, -100%)`;
      }),
    });
    syncStampUI(); selectPlace(0, { animateTrain: false });
  } catch (err) {
    dom.cardTransport.textContent = `Mode 3D tidak tersedia (${err.message}). Klik "Masuki Lokasi Ini" untuk langsung menjelajahi 6 gerbang Jepang.`;
  }
}

async function initJapanAtlas() {
  document.documentElement.classList.add('ja-atlas-active');
  document.body.classList.add('ja-atlas-active');
  const stamps = loadStamps(), audio = createAtlasAudio(), dom = buildJapanAtlasRootDom(stamps);
  const state = { activeIndex: 0, currentView: 'map', autoTourTimer: 0, autoTourActive: false, atlas3D: null, portalStage: null, toastTimer: 0 };
  window.setInterval(() => { dom.clockEl.textContent = formatTokyoTime(); }, 30000);

  const closeDrawer = () => { dom.drawerEl.classList.remove('is-open'); dom.visitSection.classList.remove('has-drawer'); };
  const showDrawer = () => { dom.drawerEl.classList.add('is-open'); dom.visitSection.classList.add('has-drawer'); };
  const syncStampUI = () => syncAtlasStampDom(dom, stamps, state);
  const awardStamp = place => {
    if (stamps.has(place.id)) return;
    stamps.add(place.id); saveStamps(stamps); audio.playStamp(); syncStampUI();
    dom.root.querySelector('#ja-toast-kanji').textContent = place.kanji;
    dom.root.querySelector('#ja-toast-title').textContent = `Stempel ${place.shortCity} Tercap`;
    dom.root.querySelector('#ja-toast-sub').textContent = `${place.name} · ${stamps.size}/${TOTAL} lokasi selesai`;
    dom.toastEl.classList.add('is-show'); clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => dom.toastEl.classList.remove('is-show'), 3200);
  };
  const syncSoundButtons = () => { const on = audio.isEnabled(), txt = on ? 'Suara Aktif' : 'Suara'; dom.soundBtn.setAttribute('aria-pressed', String(on)); dom.visitSoundBtn.setAttribute('aria-pressed', String(on)); dom.soundBtn.textContent = dom.visitSoundBtn.textContent = txt; };
  const syncAutoWalkBtn = () => { const on = state.portalStage?.isAutoWalk() ?? false; dom.autoWalkBtn.setAttribute('aria-pressed', String(on)); dom.autoWalkBtn.textContent = on ? 'Jeda Perjalanan' : 'Putar Perjalanan'; };
  const stopAutoTour = () => { state.autoTourActive = false; clearInterval(state.autoTourTimer); dom.tourBtn.setAttribute('aria-pressed', 'false'); dom.tourBtn.textContent = 'Putar Tur'; };
  const syncSharedControls = idx => syncAtlasSharedControlsDom(dom, stamps, idx);
  const selectPlace = (index, { animateTrain = true } = {}) => {
    const wrapped = (index + TOTAL) % TOTAL, changed = wrapped !== state.activeIndex;
    state.activeIndex = wrapped; syncSharedControls(state.activeIndex);
    state.atlas3D?.focusPlace(state.activeIndex, { animateTrain });
    if (changed && animateTrain) audio.playGlide();
  };
  const renderPortalCaption = idx => renderAtlasPortalCaptionDom(dom, audio, idx, closeDrawer);
  const openCulturalDrawer = idx => {
    const place = JAPAN_PLACES[idx];
    const header = `<div class="ja-activity-head"><span class="ja-activity-kicker">${place.code} · ${escapeHtml(place.shortCity)}</span><button type="button" class="ja-hud-btn" id="jp-close-drawer" style="padding:4px 10px;font-size:12px">Tutup</button></div>`;
    const renderedStd = renderAtlasStandardDrawer(dom.drawerEl, place, header, { audio, getPortalStage: () => state.portalStage, awardStamp });
    const selfCloses = !renderedStd && renderAtlasEncounterDrawer(dom.drawerEl, place, header, { audio, awardStamp, closeDrawer });
    if (!selfCloses) dom.drawerEl.querySelector('#jp-close-drawer')?.addEventListener('click', closeDrawer);
    showDrawer();
  };
  const openVisit = index => {
    stopAutoTour(); state.activeIndex = Math.max(0, Math.min(TOTAL - 1, index));
    state.currentView = 'diving'; dom.root.dataset.view = 'diving';
    state.atlas3D?.startDiveIn(state.activeIndex); audio.playGlide();
    window.setTimeout(() => {
      if (state.currentView !== 'diving') return;
      state.portalStage.jumpTo(state.activeIndex, { immediate: true }); state.portalStage.setActive(true);
      renderPortalCaption(state.activeIndex); state.currentView = 'visit'; dom.root.dataset.view = 'visit'; dom.visitSection.setAttribute('aria-hidden', 'false');
    }, reducedMotion.matches ? 40 : 440);
  };
  const closeVisit = () => {
    state.portalStage.setActive(false); closeDrawer(); state.currentView = 'map'; dom.root.dataset.view = 'map';
    dom.visitSection.setAttribute('aria-hidden', 'true'); audio.setMode('map');
    syncSharedControls(state.activeIndex); state.atlas3D?.focusPlace(state.activeIndex, { animateTrain: false });
  };

  state.portalStage = createJapanPortalStage({
    stageEl: dom.stageCanvases, places: JAPAN_PLACES, reducedMotion: reducedMotion.matches,
    onIndexChange: idx => { state.activeIndex = idx; syncSharedControls(idx); renderPortalCaption(idx); },
    onProgressChange: prog => {
      if (state.currentView !== 'visit') return;
      dom.railFill.style.height = `${(prog / (TOTAL - 1)) * 100}%`;
      dom.capBar.style.opacity = Math.max(0.18, 1 - Math.abs(prog - Math.round(prog)) * 1.9).toFixed(2);
      syncAutoWalkBtn();
    },
  });
  bindJapanAtlasInteractions(dom, state, { audio, selectPlace, openVisit, closeVisit, openCulturalDrawer, closeDrawer, stopAutoTour, syncStampUI, syncSoundButtons, syncAutoWalkBtn });
  await mountJapanAtlasStage({ dom, state, syncStampUI, renderPortalCaption, stopAutoTour, selectPlace, openVisit });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initJapanAtlas, { once: true });
} else {
  void initJapanAtlas();
}
