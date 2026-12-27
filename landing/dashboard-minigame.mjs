import { escapeHtml } from './dashboard-prefs.mjs';
import {
  AVATAR_CLOAKS,
  GRAPHICS_PRESETS,
  TOTAL_ARTIFACTS,
  TOTAL_LANTERNS,
  computeCashDelta,
  loadMinigameState,
  recordMinigameResult,
  saveMinigameState,
} from './minigames/mg-storage.mjs';
import { buildStylizedExplorer, createThirdPersonController } from './minigames/mg-character-3d.mjs';
import { ISLANDS, createFestivalWorld3D, sampleIslandGround } from './minigames/mg-world-3d.mjs';
import {
  MINIGAME_PRELOAD_LIST,
  clearMinigameAssetCache,
  getCachedMinigameAssetCount,
  preloadMinigameAssets,
} from './minigames/mg-assets.mjs';
import { VILLAGE_MUSIC_TRACKS, createVillageMusicEngine } from './minigames/mg-music.mjs';
import { createFestivalSfxEngine } from './minigames/mg-sfx.mjs';
import { CHARACTER_VOICES, createNpcVoiceEngine } from './minigames/mg-voice.mjs';
import {
  ARTIFACT_DETAILS,
  KITCHEN_RECIPES,
  SHOP_SCENARIOS,
  TOYBOX_MESSAGES,
  buildDetectiveCase,
  buildLanternChallenge,
} from './minigames/mg-games-data.mjs';

const SVG_COMPASS = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="m13.2 6.8-2 4.4-4.4 2 2-4.4 4.4-2Z"/></svg>`;
const SVG_LANTERN = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h6M6 6h8l1 6H5l1-6Zm2 6v4m4-4v4m-5 0h6"/></svg>`;
const SVG_ARTIFACT = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2 16 10 10 18 4 10 10 2Z"/></svg>`;
const SVG_MAP = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5 7 3l6 2 4.5-2v12L13 17l-6-2-4.5 2V5Z"/><path d="M7 3v12m6-10v12"/></svg>`;
const SVG_SPEAK = `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8v4h3l4 3V5L7 8H4Zm10.5-1.5a5 5 0 0 1 0 7"/></svg>`;
const SVG_STOP = `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="10" height="10" rx="2"/></svg>`;
const SVG_VOICE = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="3" width="6" height="9" rx="3"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5M7.5 17.5h5"/></svg>`;
const SVG_MUSIC = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 14.5V5l8-1.5V13"/><circle cx="6" cy="14.5" r="2"/><circle cx="14" cy="13" r="2"/></svg>`;
const SVG_BACK = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>`;
const SVG_GEAR = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3"/><path d="M10 2.5v2m0 11v2m7.5-7.5h-2m-11 0h-2m12.8-5.3-1.4 1.4m-7.8 7.8-1.4 1.4m10.6 0-1.4-1.4M6.1 6.1 4.7 4.7"/></svg>`;
const SVG_PREV = `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="4" y="4.5" width="2.2" height="11" rx="1"/><path d="M15.5 5.2 7.5 10l8 4.8V5.2Z"/></svg>`;
const SVG_NEXT = `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="13.8" y="4.5" width="2.2" height="11" rx="1"/><path d="M4.5 5.2 12.5 10l-8 4.8V5.2Z"/></svg>`;
const SVG_CAMERA = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5h2.5L7 4.5h6l1.5 2H17a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 17 16.5H3A1.5 1.5 0 0 1 1.5 15V8A1.5 1.5 0 0 1 3 6.5Z"/><circle cx="10" cy="11.2" r="2.8"/></svg>`;

const NARA_WELCOME_SPEECH = 'Halo penjelajah! Selamat datang di Pulau Festival Asia. Jelajahi lima pulau, nyalakan sepuluh lentera, mampir ke kedai ramen dan kios suvenir, lalu temui empat saksi untuk memecahkan misteri kompas.';

const WITNESS_INTRO_SPEECH = {
  'npc-witness-0': 'Halo! Aku pedagang rempah di bazar ini. Kamu mencari pemilik kompas itu? Sapa aku dengan ramah dulu ya.',
  'npc-witness-1': 'Salam pelaut! Aku nakhoda dermaga. Kalau kamu sopan, kubantu cek catatan kapal pemilik kompas tadi.',
  'npc-witness-2': 'Selamat datang di gerbang timur. Aku melihat pemilik kompas itu melintas. Bagaimana caramu menyapaku?',
  'npc-witness-3': 'Selamat datang di observatorium. Aku kurator peta Asia. Minta izin dulu dengan baik sebelum melihat catatan petunjukku.',
};

function kitchenVoiceRole(recipe) {
  return /^(Ibu|Nenek|Mbak)/i.test(recipe?.guest || '') ? 'guest-female' : 'guest-male';
}

const FAST_TRAVEL_STATIONS = [
  { id: 'plaza', label: 'Alun-Alun Air Mancur & Nara', game: 'Pusat · Kasus Detektif', x: 0, z: 9.0, yaw: Math.PI },
  { id: 'grand-hall', label: 'Balai Agung Sapa Asia (Masuk Ruangan)', game: 'Rumah Besar · Perapian & Peta', x: 0, z: -21.0, yaw: Math.PI },
  { id: 'kitchen', label: 'Kedai Ramen & Jamuan 3D', game: 'Mini-Game 02 · Pasar Timur', x: 32.0, z: -4.5, yaw: Math.PI },
  { id: 'shop', label: 'Kios Suvenir & Mata Uang 3D', game: 'Mini-Game 04 · Dermaga Barat', x: -32.0, z: -4.5, yaw: Math.PI },
  { id: 'south', label: 'Bazar Detektif Selatan', game: 'Mini-Game 03 · Saksi Bazar', x: 0, z: 34.0, yaw: 0 },
  { id: 'east-isle', label: 'Pulau Taman Sakura & Rumah Teh', game: 'Rumah Besar · Jembatan Timur', x: 146.0, z: 0, yaw: Math.PI },
  { id: 'west-isle', label: 'Pulau Menara Observasi', game: 'Mini-Game 05 · Jembatan Barat', x: -136.0, z: 0, yaw: -Math.PI / 2 },
  { id: 'north-isle', label: 'Pulau Kincir & Lentera Utara', game: 'Eksplorasi · Jembatan Utara', x: 0, z: -132.0, yaw: Math.PI },
  { id: 'south-isle', label: 'Pulau Pelabuhan Jalur Sutra', game: 'Eksplorasi · Jembatan Selatan', x: 0, z: 132.0, yaw: 0 },
];

const DIRECTIONS_ID = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];

function directionFromAngle(rad) {
  const deg = ((Math.atan2(Math.sin(rad), -Math.cos(rad)) * 180) / Math.PI + 360) % 360;
  return DIRECTIONS_ID[Math.round(deg / 45) % 8];
}

export function createDashboardMinigame({ root, getUserId, getCatalog, speak, onExit, onXpEarned }) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const keysDown = new Set();
  const music = createVillageMusicEngine();
  const sfx = createFestivalSfxEngine();
  const voice = createNpcVoiceEngine({
    onStateChange: () => syncVoiceBarUi(),
    onSpeakingChange: isSpeaking => music.setDucking(isSpeaking),
  });

  let mounted = false;
  let active = false;
  let loading3D = false;
  let mountEpoch = 0;
  let webglFailed = false;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;

  let world = null;
  let avatar = null;
  let controller = null;
  let resizeObs = null;
  let currentZone = ISLANDS[0].name;
  let nearestItem = null;

  // UI & mini-game modal state
  let menuOpen = false;
  let pauseOpen = false;
  let pauseView = 'main'; // 'main' | 'graphics' | 'controls'
  let pendingGraphics = null;
  let applyingGraphics = false;
  let photoMode = false;
  let toastText = '';
  let toastTimer = 0;
  let activeModal = null;
  let detectiveCase = null;
  let gatheredClues = new Map();
  let detectiveCaseSeed = 0;

  // Touch joystick & camera drag state
  const joyState = { pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0 };
  const dragCam = { pointerId: null, lastX: 0, lastY: 0 };

  function getStore() {
    return loadMinigameState(getUserId());
  }

  function renderVoiceBar(roleKey, text, clipId = '') {
    const profile = CHARACTER_VOICES[roleKey] || CHARACTER_VOICES['npc-nara'];
    const vs = voice.getState();
    const busy = vs.status === 'loading' || vs.status === 'speaking';
    const statusLabel = vs.status === 'loading'
      ? 'Menyiapkan suara AI...'
      : (vs.status === 'speaking' ? 'Hentikan suara' : `Dengar ${profile.label}`);
    const engineLabel = vs.engine === 'browser'
      ? 'Suara Browser'
      : (vs.engine === 'gemini' ? `Gemini AI · ${profile.voice}` : 'Suara AI Karakter');
    return `
      <div class="mg-voice-bar ${vs.status === 'speaking' ? 'is-speaking' : ''}" data-mg-voice-bar data-role="${escapeHtml(roleKey)}" data-clip="${escapeHtml(clipId)}" data-text="${escapeHtml(text)}">
        <button type="button" class="mg-voice-play" data-mg-voice-action="${busy ? 'stop' : 'play'}">
          ${busy ? SVG_STOP : SVG_SPEAK}
          <span data-mg-voice-label>${escapeHtml(statusLabel)}</span>
        </button>
        <div class="mg-voice-meta">
          <span class="mg-voice-wave" aria-hidden="true"><i></i><i></i><i></i></span>
          <span class="mg-voice-badge" data-mg-voice-badge>${escapeHtml(engineLabel)}</span>
        </div>
        ${vs.note ? `<p class="mg-voice-note" data-mg-voice-note>${escapeHtml(vs.note)}</p>` : ''}
      </div>
    `;
  }

  function syncVoiceBarUi() {
    const bar = root.querySelector('[data-mg-voice-bar]');
    if (!bar) return;
    const roleKey = bar.dataset.role || 'npc-nara';
    const profile = CHARACTER_VOICES[roleKey] || CHARACTER_VOICES['npc-nara'];
    const vs = voice.getState();
    const busy = vs.status === 'loading' || vs.status === 'speaking';
    bar.classList.toggle('is-speaking', vs.status === 'speaking');
    const playBtn = bar.querySelector('[data-mg-voice-action]');
    if (playBtn) {
      playBtn.dataset.mgVoiceAction = busy ? 'stop' : 'play';
      const label = vs.status === 'loading'
        ? 'Menyiapkan suara AI...'
        : (vs.status === 'speaking' ? 'Hentikan suara' : `Dengar ${profile.label}`);
      playBtn.innerHTML = `${busy ? SVG_STOP : SVG_SPEAK}<span data-mg-voice-label>${escapeHtml(label)}</span>`;
    }
    const badge = bar.querySelector('[data-mg-voice-badge]');
    if (badge) {
      badge.textContent = vs.engine === 'browser'
        ? 'Suara Browser'
        : (vs.engine === 'gemini' ? `Gemini AI · ${profile.voice}` : 'Suara AI Karakter');
    }
    let noteEl = bar.querySelector('[data-mg-voice-note]');
    if (vs.note) {
      if (!noteEl) {
        noteEl = document.createElement('p');
        noteEl.className = 'mg-voice-note';
        noteEl.dataset.mgVoiceNote = '';
        bar.appendChild(noteEl);
      }
      noteEl.textContent = vs.note;
    } else if (noteEl) {
      noteEl.remove();
    }
  }

  function showToast(msg, durationMs = 3400) {
    toastText = msg;
    if (toastTimer) clearTimeout(toastTimer);
    renderHudOverlay();
    toastTimer = window.setTimeout(() => {
      toastText = '';
      renderHudOverlay();
    }, durationMs);
  }

  function ensureDetectiveCase() {
    if (!detectiveCase) detectiveCase = buildDetectiveCase(detectiveCaseSeed, getCatalog());
    return detectiveCase;
  }

  function awardXp(gameKey, { score = 0, ratio = 1, xpGain = 20, title = 'Mini-Game', badgeItem = null }) {
    const next = recordMinigameResult(getUserId(), { gameKey, score, ratio, xpGain, badgeItem });
    onXpEarned?.({ gameKey, title, xp: xpGain });
    return next;
  }

  function renderShell() {
    root.innerHTML = `
      <div class="mg-stage" data-mg-stage>
        <canvas class="mg-canvas" data-mg-canvas aria-label="Dunia 3D Third-Person Pulau Festival Asia"></canvas>
        <div class="mg-loading" data-mg-loading role="status" aria-live="polite">
          <button type="button" class="mg-back-btn mg-back-btn--floating" data-mg-exit aria-label="Kembali ke dashboard">
            ${SVG_BACK}
            <span>Kembali</span>
          </button>
          <div class="mg-loading-card">
            <span class="mg-kicker">Pulau Festival Asia · 3D Third-Person</span>
            <h2>Memuat Aset 3D Pulau…</h2>
            <p class="mg-load-stage" data-mg-load-stage>Menyiapkan aset desa, jembatan, dan karakter 3D...</p>
            <div class="mg-load-bar" aria-hidden="true">
              <div class="mg-load-fill" data-mg-load-fill style="width: 0%"></div>
            </div>
            <div class="mg-load-meta">
              <span data-mg-load-count>0 / ${MINIGAME_PRELOAD_LIST.length} aset 3D</span>
              <strong data-mg-load-pct>0%</strong>
            </div>
            <p class="mg-load-hint">Aset 3D otomatis dibersihkan dari memori saat kamu keluar dari halaman ini.</p>
          </div>
        </div>
        <div class="mg-fallback" data-mg-fallback hidden></div>
        <div class="mg-hud" data-mg-hud hidden></div>
        <div class="mg-touch-controls" data-mg-touch hidden>
          <div class="mg-joystick" data-mg-joy aria-label="Kendali gerak karakter">
            <div class="mg-joystick-knob" data-mg-joy-knob></div>
          </div>
          <div class="mg-touch-actions">
            <button type="button" class="mg-touch-btn mg-touch-btn--jump" data-mg-jump>Lompat</button>
          </div>
        </div>
        <div class="mg-modal-layer" data-mg-modal hidden></div>
        <div class="mg-cloud-curtain" data-mg-cloud-curtain hidden role="status" aria-live="polite">
          <div class="mg-cloud-wing mg-cloud-wing--left" aria-hidden="true">
            <svg class="mg-cloud-edge" viewBox="0 0 180 600" preserveAspectRatio="none">
              <path fill="#8aa4be" d="M0,0 L86,0 C138,30 162,74 134,118 C176,154 178,216 136,258 C176,304 170,370 128,410 C172,454 168,524 126,568 L94,600 L0,600 Z"/>
              <path fill="#bfd3e6" d="M0,0 L68,0 C114,34 132,82 106,126 C146,164 144,226 108,268 C148,314 142,376 104,416 C144,460 138,530 98,572 L72,600 L0,600 Z"/>
              <path fill="#e3eef8" d="M0,0 L46,0 C86,40 96,92 72,134 C108,176 104,234 74,276 C112,324 106,386 70,426 C106,472 98,538 64,580 L46,600 L0,600 Z"/>
            </svg>
          </div>
          <div class="mg-cloud-wing mg-cloud-wing--right" aria-hidden="true">
            <svg class="mg-cloud-edge" viewBox="0 0 180 600" preserveAspectRatio="none">
              <path fill="#8aa4be" d="M180,0 L94,0 C42,30 18,74 46,118 C4,154 2,216 44,258 C4,304 10,370 52,410 C8,454 12,524 54,568 L86,600 L180,600 Z"/>
              <path fill="#bfd3e6" d="M180,0 L112,0 C66,34 48,82 74,126 C34,164 36,226 72,268 C32,314 38,376 76,416 C36,460 42,530 82,572 L108,600 L180,600 Z"/>
              <path fill="#e3eef8" d="M180,0 L134,0 C94,40 84,92 108,134 C72,176 76,234 106,276 C68,324 74,386 110,426 C74,472 82,538 116,580 L134,600 L180,600 Z"/>
            </svg>
          </div>
          <div class="mg-cloud-loader" data-mg-cloud-loader>
            <span class="mg-cloud-spinner" aria-hidden="true"></span>
            <strong data-mg-cloud-title>Menerapkan Pengaturan Grafis…</strong>
            <span class="mg-cloud-sub" data-mg-cloud-sub>Menyesuaikan resolusi, bayangan &amp; salju 3D</span>
            <div class="mg-cloud-bar" aria-hidden="true">
              <div class="mg-cloud-bar-fill" data-mg-cloud-fill style="width: 0%"></div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function updateLoadingUi({ percent = 0, loaded = 0, total = MINIGAME_PRELOAD_LIST.length, stage = 'Memuat aset 3D...' } = {}) {
    const pct = Math.max(0, Math.min(100, Math.round(percent)));
    const fill = root.querySelector('[data-mg-load-fill]');
    const pctEl = root.querySelector('[data-mg-load-pct]');
    const countEl = root.querySelector('[data-mg-load-count]');
    const stageEl = root.querySelector('[data-mg-load-stage]');
    if (fill) fill.style.width = `${pct}%`;
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (countEl) countEl.textContent = `${loaded} / ${total} aset 3D`;
    if (stageEl && stage) stageEl.textContent = stage;
  }

  function renderFallback2D() {
    const fb = root.querySelector('[data-mg-fallback]');
    const store = getStore();
    if (!fb) return;
    fb.hidden = false;
    fb.innerHTML = `
      <div class="mg-fb-wrap">
        <header class="mg-fb-head">
          <button type="button" class="mg-back-btn" data-mg-exit aria-label="Kembali ke dashboard">
            ${SVG_BACK}
            <span>Kembali</span>
          </button>
          <span class="mg-kicker">Mode Aksesibel 2D · WebGL Tidak Aktif</span>
          <h1>Pulau Festival Asia</h1>
          <p>Perangkat ini sedang tidak menjalankan WebGL 3D. Kamu tetap bisa langsung memainkan seluruh 5 mini-game di bawah ini.</p>
          <div class="mg-fb-stats">
            <span>Lentera: <strong>${store.litLanterns.length}/${TOTAL_LANTERNS}</strong></span>
            <span>Artefak: <strong>${store.foundArtifacts.length}/${TOTAL_ARTIFACTS}</strong></span>
            <span>XP Mini-Game: <strong>+${store.totalXp} XP</strong></span>
          </div>
        </header>
        <div class="mg-fb-grid">
          <button type="button" class="mg-fb-card" data-mg-open-fallback="lantern">
            <strong>01 · Lembah Lentera Asia</strong>
            <span>Nyalakan 10 lentera festival dengan kuis kilat 48 negara.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="kitchen">
            <strong>02 · Kedai Ramen &amp; Jamuan</strong>
            <span>Racik 6 hidangan khas Asia sesuai resep dan etiket lokal.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="detective">
            <strong>03 · Misteri Alun-Alun Asia</strong>
            <span>Sapa saksi, kumpulkan petunjuk dossier, dan tebak negara asalnya.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="shop">
            <strong>04 · Kios Suvenir &amp; Mata Uang</strong>
            <span>Hitung harga 12 mata uang Asia di nampan kasir lokal.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="artifacts">
            <strong>05 · Buku Koleksi Artefak</strong>
            <span>Klaim dan pelajari 10 artefak budaya dari 5 kawasan Asia.</span>
          </button>
        </div>
        <button type="button" class="mg-btn mg-btn--ghost" data-mg-retry-3d>Coba Muat 3D Lagi</button>
      </div>
    `;
  }

  function renderHudOverlay() {
    const hud = root.querySelector('[data-mg-hud]');
    if (!hud || webglFailed) return;
    hud.hidden = false;
    const store = getStore();
    const radar = world && controller ? world.findNearestArtifact(controller.pos.x, controller.pos.z) : null;
    const radarLabel = radar
      ? `Artefak terdekat: ${Math.max(1, Math.round(radar.dist))}m · ${directionFromAngle(radar.angle)}`
      : `Semua ${TOTAL_ARTIFACTS} artefak terkumpul`;

    const promptHtml = nearestItem && !activeModal && !menuOpen
      ? `
        <button type="button" class="mg-interact-pill" data-mg-interact>
          <kbd>E</kbd>
          <span>${escapeHtml(interactVerbFor(nearestItem))} · <strong>${escapeHtml(nearestItem.label)}</strong></span>
        </button>
      `
      : '';

    if (photoMode) {
      const store = getStore();
      hud.innerHTML = `
        <div class="mg-photo-bar">
          <div class="mg-sky-switch" role="group" aria-label="Suasana waktu mode foto">
            ${['pagi', 'senja', 'malam'].map(m => `
              <button type="button" class="mg-sky-btn ${store.skyMood === m ? 'is-active' : ''}" data-mg-sky="${m}">
                ${m === 'pagi' ? 'Pagi' : m === 'senja' ? 'Senja' : 'Malam'}
              </button>
            `).join('')}
          </div>
          <button type="button" class="mg-photo-btn mg-photo-btn--primary" data-mg-snap-photo>
            ${SVG_CAMERA}
            <span>Simpan Foto PNG</span>
          </button>
          <button type="button" class="mg-photo-btn" data-mg-exit-photo>
            <span>Keluar Mode Foto</span>
            <kbd>Esc</kbd>
          </button>
        </div>
      `;
      return;
    }

    hud.innerHTML = `
      <div class="mg-hud-top">
        <div class="mg-hud-left">
          <button type="button" class="mg-back-btn" data-mg-exit aria-label="Kembali ke dashboard">
            ${SVG_BACK}
            <span>Kembali</span>
          </button>
          <div class="mg-zone-card">
            <div class="mg-zone-title">
              <span class="mg-zone-icon">${SVG_COMPASS}</span>
              <div>
                <span class="mg-zone-kicker">Pulau Festival 3D · Third-Person</span>
                <strong data-mg-zone-name>${escapeHtml(currentZone)}</strong>
              </div>
            </div>
            <div class="mg-stat-chips">
              <span class="mg-chip">${SVG_LANTERN} ${store.litLanterns.length}/${TOTAL_LANTERNS}</span>
              <span class="mg-chip">${SVG_ARTIFACT} ${store.foundArtifacts.length}/${TOTAL_ARTIFACTS}</span>
              <span class="mg-chip mg-chip--xp">+${store.totalXp} XP</span>
            </div>
          </div>
        </div>

        <div class="mg-hud-actions">
          <div class="mg-sky-switch" role="group" aria-label="Suasana waktu pulau 3D">
            ${['pagi', 'senja', 'malam'].map(m => `
              <button type="button" class="mg-sky-btn ${store.skyMood === m ? 'is-active' : ''}" data-mg-sky="${m}">
                ${m === 'pagi' ? 'Pagi' : m === 'senja' ? 'Senja' : 'Malam'}
              </button>
            `).join('')}
          </div>
          <button type="button" class="mg-music-btn ${store.voiceEnabled ? 'is-on' : ''}" data-mg-toggle-voice aria-pressed="${store.voiceEnabled ? 'true' : 'false'}" title="${store.voiceEnabled ? 'Matikan suara karakter AI' : 'Nyalakan suara karakter AI'}">
            ${SVG_VOICE}
            <span>${store.voiceEnabled ? 'Suara NPC' : 'NPC Bisu'}</span>
          </button>
          <button type="button" class="mg-hud-btn" data-mg-toggle-menu>
            ${SVG_MAP}
            <span>Peta &amp; 5 Game</span>
            <kbd>M</kbd>
          </button>
          <button type="button" class="mg-hud-btn mg-hud-btn--pause" data-mg-open-pause aria-label="Buka menu jeda dan pengaturan grafis">
            ${SVG_GEAR}
            <span>Pengaturan</span>
            <kbd>Esc</kbd>
          </button>
        </div>
      </div>

      ${toastText ? `<div class="mg-toast" role="status" aria-live="polite">${escapeHtml(toastText)}</div>` : ''}

      <div class="mg-hud-bottom">
        <div class="mg-radar-pill">
          <span class="mg-radar-dot" aria-hidden="true"></span>
          <span data-mg-radar-text>${escapeHtml(radarLabel)}</span>
        </div>
        ${promptHtml}
        <div class="mg-controls-hint" aria-hidden="true">
          <span><kbd>WASD</kbd> Jalan</span>
          <span><kbd>Spasi</kbd> Lompat / Glide</span>
          <span><kbd>E</kbd> Interaksi</span>
          <span><kbd>Klik Kanan</kbd> Putar Kamera</span>
        </div>
      </div>
    `;
  }

  function interactVerbFor(item) {
    if (item.kind === 'lantern') return item.isLit() ? 'Lihat Lentera' : 'Nyalakan';
    if (item.kind === 'kitchen') return 'Masuk Kedai';
    if (item.kind === 'shop') return 'Buka Kasir';
    if (item.kind === 'npc') return item.role === 'guide' ? 'Bicara' : 'Sapa Saksi';
    if (item.kind === 'artifact') return 'Ambil';
    if (item.kind === 'toybox') return 'Mainkan';
    return 'Interaksi';
  }

  function openModal(modalData, cameraOverride = null) {
    activeModal = modalData;
    menuOpen = false;
    pauseOpen = false;
    controller?.setLocked(true);
    if (cameraOverride) controller?.setCameraOverride(cameraOverride);
    renderModalLayer();
    renderHudOverlay();
  }

  function closeModal() {
    voice.stop();
    activeModal = null;
    menuOpen = false;
    pauseOpen = false;
    pauseView = 'main';
    pendingGraphics = null;
    controller?.setLocked(false);
    controller?.setCameraOverride(null);
    world?.kitchenStall?.setBowlLayers([], false);
    world?.souvenirKiosk?.setTrayCoins(0);
    renderModalLayer();
    renderHudOverlay();
  }

  function hasPendingGraphicsChanges(activeGfx, draftGfx) {
    if (!activeGfx || !draftGfx) return false;
    return (
      activeGfx.preset !== draftGfx.preset
      || activeGfx.renderScale !== draftGfx.renderScale
      || activeGfx.shadowQuality !== draftGfx.shadowQuality
      || Math.abs((activeGfx.detailDensity ?? 0.7) - (draftGfx.detailDensity ?? 0.7)) > 0.01
      || Math.abs((activeGfx.viewDistance ?? 240) - (draftGfx.viewDistance ?? 240)) > 1
      || Boolean(activeGfx.backCull) !== Boolean(draftGfx.backCull)
      || Math.abs((activeGfx.snowAmount ?? 0.85) - (draftGfx.snowAmount ?? 0.85)) > 0.01
    );
  }

  async function applyGraphicsWithCloudTransition(nextGfx) {
    if (applyingGraphics || !nextGfx) return;
    applyingGraphics = true;
    const curtain = root.querySelector('[data-mg-cloud-curtain]');
    const fill = root.querySelector('[data-mg-cloud-fill]');
    const titleEl = root.querySelector('[data-mg-cloud-title]');
    const subEl = root.querySelector('[data-mg-cloud-sub]');
    const wait = ms => new Promise(resolve => window.setTimeout(resolve, reducedMotion.matches ? Math.min(40, ms) : ms));

    const setStep = (pct, title, sub) => {
      if (fill) fill.style.width = `${pct}%`;
      if (titleEl && title) titleEl.textContent = title;
      if (subEl && sub) subEl.textContent = sub;
    };

    try {
      if (curtain) {
        curtain.hidden = false;
        curtain.classList.remove('is-opening', 'is-loading');
        setStep(12, 'Menerapkan Pengaturan Grafis…', 'Menutup layar dengan awan salju…');
        // Force layout reflow so left & right cloud wings animate smoothly inward
        void curtain.offsetWidth;
        curtain.classList.add('is-closed');
      }
      await wait(480);
      if (!active) return;

      if (curtain) curtain.classList.add('is-loading');
      setStep(42, 'Memuat Ulang Kualitas Grafis…', 'Menyesuaikan resolusi, bayangan & jarak pandang…');
      await wait(240);
      if (!active) return;

      // Save & apply graphics while clouds completely veil the screen
      const st = getStore();
      st.graphics = { ...nextGfx, version: 2 };
      const saved = saveMinigameState(getUserId(), st);
      pendingGraphics = { ...saved.graphics };
      world?.applyGraphicsSettings(saved.graphics);
      setStep(78, 'Menyiapkan Dunia 3D…', 'Merender ulang salju, rumput 3D & culling belakang layar…');
      await wait(220);
      if (!active) return;

      // Warm up 2 frames behind the closed clouds so shadows & shaders are ready immediately
      if (world && controller) {
        world.update(0.016, elapsed, controller.pos);
        world.renderer.render(world.scene, world.camera);
        await new Promise(resolve => requestAnimationFrame(resolve));
        world.renderer.render(world.scene, world.camera);
      }
      setStep(100, 'Grafis Siap!', 'Membuka kembali Pulau Festival 3D…');
      renderModalLayer();
      await wait(240);
      if (!active) return;

      if (curtain) {
        curtain.classList.remove('is-loading', 'is-closed');
        curtain.classList.add('is-opening');
      }
      sfx.playChime();
      await wait(480);
      if (curtain) {
        curtain.classList.remove('is-opening');
        curtain.hidden = true;
      }
      const presetLabel = GRAPHICS_PRESETS[saved.graphics.preset]?.label || 'Kustom';
      showToast(`Pengaturan grafis diterapkan (${presetLabel})`, 3000);
    } finally {
      applyingGraphics = false;
      if (curtain && !active) {
        curtain.classList.remove('is-closed', 'is-loading', 'is-opening');
        curtain.hidden = true;
      }
    }
  }

  function renderPauseDialog() {
    const store = getStore();
    const gfx = pendingGraphics || store.graphics;
    const isDirty = hasPendingGraphicsChanges(store.graphics, gfx);
    const mState = music.getState();
    const musicPct = Math.round(store.musicVolume * 100);
    const sfxPct = Math.round(store.sfxVolume * 100);
    const perf = world?.getPerfStats?.() || { fps: 60, visibleObjects: 0, culledObjects: 0, totalObjects: 0 };

    if (pauseView === 'graphics') {
      return `
        <div class="mg-pause-card mg-pause-card--wide" role="dialog" aria-label="Pengaturan Grafis Pulau 3D">
          <div class="mg-pause-subhead">
            <button type="button" class="mg-pill-back" data-mg-pause-view="main">${SVG_BACK}<span>Kembali</span></button>
            <h2>Graphics</h2>
          </div>

          <div class="mg-perf-strip" data-mg-perf-strip>
            <span><strong>${perf.fps}</strong> FPS</span>
            <span>Terlihat: <strong>${perf.visibleObjects}</strong></span>
            <span>Belakang layar disembunyikan: <strong>${perf.culledObjects}</strong></span>
          </div>

          <div class="mg-gfx-section">
            <span class="mg-gfx-label">Preset Kualitas Grafis</span>
            <div class="mg-gfx-pills">
              ${Object.entries(GRAPHICS_PRESETS).map(([key, p]) => `
                <button type="button" class="mg-order-pill ${gfx.preset === key ? 'is-active' : ''}" data-mg-gfx-preset="${key}">
                  ${escapeHtml(p.label)}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="mg-gfx-section">
            <span class="mg-gfx-label">Skala Resolusi (Ketajaman Gambar)</span>
            <div class="mg-gfx-pills">
              ${[['auto', 'Otomatis'], [0.75, '0.75x'], [1.0, '1.0x'], [1.5, '1.5x'], [2.0, '2.0x Ultra']].map(([val, lbl]) => {
                const isAct = val === 'auto'
                  ? gfx.renderScale === 'auto'
                  : (typeof gfx.renderScale === 'number' && Math.abs(gfx.renderScale - val) < 0.06);
                return `
                  <button type="button" class="mg-order-pill ${isAct ? 'is-active' : ''}" data-mg-gfx-scale="${val}">
                    ${lbl}
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="mg-gfx-section">
            <span class="mg-gfx-label">Kualitas Bayangan (Shadow Map)</span>
            <div class="mg-gfx-pills">
              ${[['off', 'Mati'], ['medium', '1K Sedang'], ['high', '2K Tinggi'], ['ultra', '4K Ultra']].map(([val, lbl]) => `
                <button type="button" class="mg-order-pill ${gfx.shadowQuality === val ? 'is-active' : ''}" data-mg-gfx-shadow="${val}">
                  ${lbl}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="mg-gfx-section">
            <span class="mg-gfx-label">Jarak Pandang</span>
            <div class="mg-gfx-pills">
              ${[150, 240, 360, 520].map(val => `
                <button type="button" class="mg-order-pill ${Math.abs(gfx.viewDistance - val) < 20 ? 'is-active' : ''}" data-mg-gfx-dist="${val}">
                  ${val}m
                </button>
              `).join('')}
            </div>
          </div>

          <div class="mg-pause-audio-box">
            <label class="mg-slider-row">
              <span class="mg-audio-pill">Rumput &amp; Salju 3D</span>
              <input type="range" class="mg-range" min="25" max="100" step="5" value="${Math.round(gfx.detailDensity * 100)}" data-mg-gfx-density>
              <span class="mg-slider-pct" data-mg-gfx-density-pct>${Math.round(gfx.detailDensity * 100)}%</span>
            </label>
            <label class="mg-slider-row">
              <span class="mg-audio-pill">Intensitas Salju</span>
              <input type="range" class="mg-range" min="0" max="100" step="5" value="${Math.round(gfx.snowAmount * 100)}" data-mg-gfx-snow>
              <span class="mg-slider-pct" data-mg-gfx-snow-pct>${Math.round(gfx.snowAmount * 100)}%</span>
            </label>
          </div>

          <div class="mg-cull-toggle-row">
            <div>
              <strong>Sembunyikan Objek Belakang Kamera</strong>
              <p>Otomatis menonaktifkan bangunan &amp; pohon di belakang layar agar lebih ringan.</p>
            </div>
            <button type="button" class="mg-order-pill ${gfx.backCull ? 'is-active' : ''}" data-mg-gfx-cull aria-pressed="${gfx.backCull ? 'true' : 'false'}">
              ${gfx.backCull ? 'Aktif (ON)' : 'Mati (OFF)'}
            </button>
          </div>

          <div class="mg-gfx-apply-bar">
            <button type="button" class="mg-order-pill" data-mg-gfx-reset ${isDirty ? '' : 'disabled'}>Batal</button>
            <button type="button" class="mg-pause-pill mg-pause-pill--primary mg-gfx-apply-btn" data-mg-gfx-apply ${isDirty ? '' : 'disabled'}>
              ${isDirty ? 'Apply Grafis' : 'Sudah Diterapkan'}
            </button>
          </div>
        </div>
      `;
    }

    if (pauseView === 'controls') {
      return `
        <div class="mg-pause-card" role="dialog" aria-label="Panduan Kontrol Pulau 3D">
          <div class="mg-pause-subhead">
            <button type="button" class="mg-pill-back" data-mg-pause-view="main">${SVG_BACK}<span>Kembali</span></button>
            <h2>Controls</h2>
          </div>
          <div class="mg-controls-list">
            <div><kbd>W A S D</kbd><span>Jalan keliling 5 pulau &amp; masuk rumah besar</span></div>
            <div><kbd>Shift</kbd><span>Lari cepat (Sprint)</span></div>
            <div><kbd>Spasi</kbd><span>Lompat / Lompat Ganda / Tahan untuk Glide</span></div>
            <div><kbd>E</kbd><span>Interaksi dengan NPC, Lentera, Kedai &amp; Artefak</span></div>
            <div><kbd>Klik Kanan</kbd><span>Tahan &amp; geser untuk memutar kamera 360°</span></div>
            <div><kbd>Q / Z</kbd><span>Putar kamera kiri / kanan</span></div>
            <div><kbd>M</kbd><span>Buka Peta Lompat Cepat &amp; Ganti Karakter</span></div>
            <div><kbd>Esc</kbd><span>Buka / Tutup Menu Paused &amp; Pengaturan</span></div>
          </div>
          <button type="button" class="mg-pause-pill mg-pause-pill--primary" data-mg-close>Resume</button>
        </div>
      `;
    }

    return `
      <div class="mg-pause-card" role="dialog" aria-label="Paused · Pengaturan Pulau 3D">
        <h2 class="mg-pause-title">Paused</h2>
        <div class="mg-pause-stack">
          <button type="button" class="mg-pause-pill mg-pause-pill--primary" data-mg-close>Resume</button>
          <button type="button" class="mg-pause-pill" data-mg-enter-photo>Photo mode</button>
          <button type="button" class="mg-pause-pill" data-mg-pause-view="controls">Controls</button>
          <button type="button" class="mg-pause-pill" data-mg-pause-view="graphics">Graphics</button>
        </div>

        <div class="mg-pause-audio-box">
          <label class="mg-slider-row">
            <span class="mg-audio-pill">${SVG_MUSIC}<span>Music</span></span>
            <input type="range" class="mg-range" min="0" max="100" step="1" value="${musicPct}" data-mg-music-vol aria-label="Volume musik">
            <span class="mg-slider-pct" data-mg-music-pct>${musicPct}%</span>
          </label>

          <div class="mg-track-row">
            <button type="button" class="mg-round-btn" data-mg-music-prev aria-label="Lagu sebelumnya">${SVG_PREV}</button>
            <div class="mg-track-pill" data-mg-track-label>
              <strong>${escapeHtml(mState.track.title)}</strong>
              <span>${mState.trackIndex + 1}/${VILLAGE_MUSIC_TRACKS.length}</span>
            </div>
            <button type="button" class="mg-round-btn" data-mg-music-next aria-label="Lagu berikutnya">${SVG_NEXT}</button>
          </div>

          <div class="mg-order-row" role="group" aria-label="Mode urutan musik">
            <button type="button" class="mg-order-pill ${store.musicOrder === 'order' ? 'is-active' : ''}" data-mg-music-order="order">In order</button>
            <button type="button" class="mg-order-pill ${store.musicOrder === 'shuffle' ? 'is-active' : ''}" data-mg-music-order="shuffle">Shuffle</button>
            <button type="button" class="mg-order-pill ${store.musicOrder === 'repeat' ? 'is-active' : ''}" data-mg-music-order="repeat">Repeat one</button>
          </div>

          <label class="mg-slider-row">
            <span class="mg-audio-pill">${SVG_SPEAK}<span>Effects</span></span>
            <input type="range" class="mg-range" min="0" max="100" step="1" value="${sfxPct}" data-mg-sfx-vol aria-label="Volume efek suara">
            <span class="mg-slider-pct" data-mg-sfx-pct>${sfxPct}%</span>
          </label>
        </div>
      </div>
    `;
  }

  function renderModalLayer() {
    const layer = root.querySelector('[data-mg-modal]');
    if (!layer) return;
    if (!activeModal && !menuOpen && !pauseOpen) {
      layer.hidden = true;
      layer.innerHTML = '';
      return;
    }
    layer.hidden = false;

    if (pauseOpen) {
      layer.innerHTML = renderPauseDialog();
      return;
    }

    if (menuOpen) {
      const store = getStore();
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="Peta Fast-Travel Pulau Festival">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Pulau Festival Asia · 5 Mini-Game 3D</span>
              <h2>Peta Lompat Cepat &amp; Karakter</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <div class="mg-station-grid">
            ${FAST_TRAVEL_STATIONS.map(st => `
              <button type="button" class="mg-station-btn" data-mg-teleport="${st.id}">
                <strong>${escapeHtml(st.label)}</strong>
                <span>${escapeHtml(st.game)}</span>
              </button>
            `).join('')}
          </div>
          <div class="mg-cloak-row">
            <span class="mg-cloak-label">Pilih Karakter Penjelajah 3D:</span>
            <div class="mg-cloak-pills">
              ${Object.entries(AVATAR_CLOAKS).map(([key, c]) => `
                <button type="button" class="mg-cloak-pill ${store.avatarTone === key ? 'is-active' : ''}" data-mg-cloak="${key}">
                  ${escapeHtml(c.label)}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="mg-sheet-foot">
            <button type="button" class="mg-btn mg-btn--ghost" data-mg-open-deduction>Buka Papan Deduksi Detektif (${gatheredClues.size}/4 petunjuk)</button>
            <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Lanjut Jelajah 3D</button>
          </div>
        </div>
      `;
      return;
    }

    if (activeModal.type === 'guide') {
      const store = getStore();
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Panduan Nara Pulau Festival">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Nara · Pemandu Pulau Festival</span>
              <h2>Selamat datang di Pulau 3D!</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <p class="mg-copy">Jelajahi 5 pulau miniatur Asia dalam sudut pandang <strong>Third-Person</strong>! Kamu bisa berlari, melompat ganda + <em>glide</em> memakai syal amber, menyalakan 10 lentera, memasak di Kedai 3D, belanja mata uang di Kios 3D, berburu 10 artefak, dan memecahkan misteri saksi.</p>
          ${renderVoiceBar('npc-nara', NARA_WELCOME_SPEECH, 'nara-welcome')}
          <div class="mg-summary-list">
            <div><span>Lentera Festival</span><strong>${store.litLanterns.length} / ${TOTAL_LANTERNS} menyala</strong></div>
            <div><span>Artefak Pulau</span><strong>${store.foundArtifacts.length} / ${TOTAL_ARTIFACTS} ditemukan</strong></div>
            <div><span>Kasus Detektif</span><strong>${store.solvedCases.length} terpecahkan</strong></div>
          </div>
          <div class="mg-sheet-foot">
            <button type="button" class="mg-btn mg-btn--ghost" data-mg-open-deduction>Mulai Kasus Detektif</button>
            <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Ayo Jelajah!</button>
          </div>
        </div>
      `;
      return;
    }

    if (activeModal.type === 'lantern') {
      const ch = activeModal.challenge;
      const done = Boolean(activeModal.answered);
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Tantangan Lentera Festival">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Lembah Lentera · ${escapeHtml(ch.badge)}</span>
              <h2>Lentera ${String(ch.lanternIdx + 1).padStart(2, '0')}</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <p class="mg-copy">${escapeHtml(ch.prompt)}</p>
          ${ch.reading ? `<button type="button" class="mg-audio-btn" data-mg-speak="${escapeHtml(ch.reading)}" data-mg-lang="${escapeHtml(ch.lang || 'id-ID')}">${SVG_SPEAK} Dengar "${escapeHtml(ch.reading)}"</button>` : ''}
          <div class="mg-choice-list">
            ${ch.options.map(opt => {
              const cls = done ? (opt.correct ? 'is-correct' : (activeModal.pickedId === opt.id ? 'is-wrong' : '')) : '';
              return `<button type="button" class="mg-choice-btn ${cls}" data-mg-lantern-pick="${opt.id}" ${done ? 'disabled' : ''}>${escapeHtml(opt.label)}</button>`;
            }).join('')}
          </div>
          ${done ? `
            <div class="mg-feedback ${activeModal.isCorrect ? 'is-ok' : 'is-warn'}">
              <strong>${activeModal.isCorrect ? 'Lentera menyala! Lampion terbang ke langit (+25 XP)' : 'Belum tepat, coba pahami faktanya lalu ulangi!'}</strong>
              <p>${escapeHtml(ch.factNote)}</p>
            </div>
            <div class="mg-sheet-foot">
              ${!activeModal.isCorrect ? `<button type="button" class="mg-btn mg-btn--ghost" data-mg-lantern-retry>Coba Lagi</button>` : ''}
              <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Lanjut Jelajah 3D</button>
            </div>
          ` : ''}
        </div>
      `;
      return;
    }

    if (activeModal.type === 'kitchen') {
      const recipe = KITCHEN_RECIPES[activeModal.recipeIdx];
      const stepIdx = activeModal.stepIdx;
      const finished = stepIdx >= recipe.steps.length;
      const stepObj = !finished ? recipe.steps[stepIdx] : null;
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Kedai Ramen dan Jamuan 3D">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">${escapeHtml(recipe.stallName)} · ${escapeHtml(recipe.country)}</span>
              <h2>${escapeHtml(recipe.dish)}</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <div class="mg-recipe-tabs">
            ${KITCHEN_RECIPES.map((r, i) => `
              <button type="button" class="mg-mini-tab ${i === activeModal.recipeIdx ? 'is-active' : ''}" data-mg-kitchen-tab="${i}">${escapeHtml(r.id)}</button>
            `).join('')}
          </div>
          <div class="mg-guest-box">
            <strong>${escapeHtml(recipe.guest)}</strong>
            <p>"${escapeHtml(recipe.request)}"</p>
          </div>
          ${renderVoiceBar(kitchenVoiceRole(recipe), finished ? recipe.etiquetteNote : `${recipe.guest.split('·')[0].trim()} memesan: ${recipe.request}`, finished ? `kitchen-${recipe.id}-done` : `kitchen-${recipe.id}-req`)}
          ${!finished ? `
            <p class="mg-step-label">${escapeHtml(stepObj.label)} (${stepIdx + 1}/${recipe.steps.length})</p>
            <div class="mg-choice-list">
              ${stepObj.options.map(opt => `
                <button type="button" class="mg-choice-btn" data-mg-kitchen-pick="${opt.id}">${escapeHtml(opt.label)}</button>
              `).join('')}
            </div>
          ` : `
            <div class="mg-feedback ${activeModal.mistakes === 0 ? 'is-ok' : 'is-warn'}">
              <strong>${activeModal.mistakes === 0 ? 'Sempurna! Tamu sangat puas (+35 XP · Emas)' : `Hidangan tersaji (${3 - activeModal.mistakes}/3 tepat · +20 XP)`}</strong>
              <p>${escapeHtml(recipe.etiquetteNote)}</p>
            </div>
            <div class="mg-sheet-foot">
              <button type="button" class="mg-btn mg-btn--ghost" data-mg-kitchen-tab="${(activeModal.recipeIdx + 1) % KITCHEN_RECIPES.length}">Kedai Berikutnya</button>
              <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Pulau 3D</button>
            </div>
          `}
        </div>
      `;
      return;
    }

    if (activeModal.type === 'shop') {
      const sc = SHOP_SCENARIOS[activeModal.shopIdx];
      const delta = computeCashDelta(sc.price, activeModal.traySum);
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Kios Suvenir dan Mata Uang 3D">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Kios Suvenir 3D · ${escapeHtml(sc.country)} (${escapeHtml(sc.currency)})</span>
              <h2>${escapeHtml(sc.item)}</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <div class="mg-cash-board">
            <div><span>Harga Suvenir</span><strong>${escapeHtml(sc.symbol)} ${sc.price.toLocaleString('id-ID')}</strong></div>
            <div><span>Di Nampan 3D</span><strong class="${delta.exact ? 'is-exact' : delta.overpaid ? 'is-over' : ''}">${escapeHtml(sc.symbol)} ${delta.current.toLocaleString('id-ID')}</strong></div>
          </div>
          <p class="mg-copy">${escapeHtml(sc.tip)}</p>
          ${renderVoiceBar('shopkeeper', activeModal.paid ? `Transaksi pas! Terima kasih telah membeli ${sc.item}. ${sc.tip}` : `Selamat datang di Kios Suvenir ${sc.country}! ${sc.tip}`, activeModal.paid ? 'shop-paid' : `shop-${sc.id}`)}
          ${!activeModal.paid ? `
            <div class="mg-denom-row">
              ${sc.denoms.map(val => `
                <button type="button" class="mg-coin-btn" data-mg-add-coin="${val}">+${escapeHtml(sc.symbol)} ${val.toLocaleString('id-ID')}</button>
              `).join('')}
            </div>
            <div class="mg-sheet-foot">
              <button type="button" class="mg-btn mg-btn--ghost" data-mg-clear-tray>Kosongkan Nampan</button>
              <button type="button" class="mg-btn mg-btn--primary" data-mg-pay-now ${delta.exact ? '' : 'disabled'}>
                ${delta.exact ? 'Bayar Pas!' : (delta.overpaid ? 'Kelebihan' : `Kurang ${delta.remaining.toLocaleString('id-ID')}`)}
              </button>
            </div>
          ` : `
            <div class="mg-feedback is-ok">
              <strong>Transaksi pas! (+30 XP)</strong>
              <p>Ucapkan terima kasih lokal: <strong>"${escapeHtml(sc.thankYou)}"</strong></p>
            </div>
            <button type="button" class="mg-audio-btn" data-mg-speak="${escapeHtml(sc.thankYou)}" data-mg-lang="${escapeHtml(sc.lang)}">${SVG_SPEAK} Dengar "${escapeHtml(sc.thankYou)}"</button>
            <div class="mg-sheet-foot">
              <button type="button" class="mg-btn mg-btn--ghost" data-mg-next-shop>Suvenir Negara Lain</button>
              <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Pulau 3D</button>
            </div>
          `}
        </div>
      `;
      return;
    }

    if (activeModal.type === 'witness') {
      const kase = ensureDetectiveCase();
      const info = kase.cluesByWitness[activeModal.npcId];
      const existing = gatheredClues.get(activeModal.npcId);
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--side" role="dialog" aria-label="Interogasi Saksi Detektif">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Misteri Alun-Alun Asia · Saksi 3D</span>
              <h2>${escapeHtml(info.witnessName)}</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          ${!existing ? `
            ${renderVoiceBar(activeModal.npcId, WITNESS_INTRO_SPEECH[activeModal.npcId] || `Halo, aku ${info.witnessName}. Sapa aku terlebih dahulu ya.`, `${activeModal.npcId.replace('npc-', '')}-intro`)}
            <p class="mg-copy">Pilih cara menyapa saksi ini terlebih dahulu agar ia mau berbagi petunjuk paling akurat:</p>
            <div class="mg-choice-list">
              <button type="button" class="mg-choice-btn" data-mg-greet="polite">${escapeHtml(info.politeGreeting)}</button>
              <button type="button" class="mg-choice-btn" data-mg-greet="rude">${escapeHtml(info.rudeGreeting)}</button>
            </div>
          ` : `
            ${renderVoiceBar(activeModal.npcId, existing.clue, `${activeModal.npcId.replace('npc-', '')}-${existing.polite ? 'polite' : 'rude'}`)}
            <div class="mg-feedback ${existing.polite ? 'is-ok' : 'is-warn'}">
              <strong>${existing.polite ? 'Saksi terkesan dengan sopan santunmu!' : 'Saksi memberi petunjuk singkat:'}</strong>
              <p>"${escapeHtml(existing.clue)}"</p>
            </div>
            <div class="mg-sheet-foot">
              <button type="button" class="mg-btn mg-btn--ghost" data-mg-open-deduction>Papan Deduksi (${gatheredClues.size}/4)</button>
              <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Cari Saksi Lain</button>
            </div>
          `}
        </div>
      `;
      return;
    }

    if (activeModal.type === 'deduction') {
      const kase = ensureDetectiveCase();
      const cluesList = [...gatheredClues.values()];
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="Papan Deduksi Detektif Asia">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Misteri Alun-Alun · Papan Deduksi</span>
              <h2>${escapeHtml(kase.title)}</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <p class="mg-copy">${escapeHtml(kase.brief)}</p>
          ${renderVoiceBar('npc-nara', activeModal.solved ? kase.solutionNote : kase.brief, activeModal.solved ? (activeModal.isCorrect ? 'nara-win' : 'nara-retry') : 'nara-deduction')}
          <div class="mg-clue-box">
            <strong>Petunjuk Terkumpul (${cluesList.length}/4 Saksi 3D):</strong>
            ${cluesList.length
              ? `<ul>${cluesList.map(c => `<li><strong>${escapeHtml(c.witnessName)}:</strong> ${escapeHtml(c.clue)}</li>`).join('')}</ul>`
              : `<p class="mg-muted">Belum ada petunjuk. Jalan temui 4 Saksi bertanda berlian emas di sekitar pulau 3D, atau langsung menebak bila sudah yakin!</p>`}
          </div>
          <div class="mg-choice-grid">
            ${kase.candidates.map(c => {
              const cls = activeModal.solved
                ? (c.id === kase.targetId ? 'is-correct' : (activeModal.pickedId === c.id ? 'is-wrong' : ''))
                : '';
              return `<button type="button" class="mg-choice-btn ${cls}" data-mg-deduce-pick="${c.id}" ${activeModal.solved ? 'disabled' : ''}><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.region)}</span></button>`;
            }).join('')}
          </div>
          ${activeModal.solved ? `
            <div class="mg-feedback ${activeModal.isCorrect ? 'is-ok' : 'is-warn'}">
              <strong>${activeModal.isCorrect ? 'Kasus Terpecahkan! (+40 XP)' : 'Tebakan meleset — ini fakta sebenarnya:'}</strong>
              <p>${escapeHtml(kase.solutionNote)}</p>
            </div>
            <div class="mg-sheet-foot">
              <button type="button" class="mg-btn mg-btn--ghost" data-mg-new-case>Kasus Negara Baru</button>
              <button type="button" class="mg-btn mg-btn--primary" data-mg-close>Kembali ke Pulau 3D</button>
            </div>
          ` : ''}
        </div>
      `;
      return;
    }

    if (activeModal.type === 'artifact-book') {
      const store = getStore();
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--center" role="dialog" aria-label="Buku Koleksi Artefak Pulau">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Berburu Artefak · ${store.foundArtifacts.length}/${TOTAL_ARTIFACTS}</span>
              <h2>Koleksi Artefak Budaya Asia</h2>
            </div>
            <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
          </div>
          <div class="mg-artifact-grid">
            ${ARTIFACT_DETAILS.map(a => {
              const found = store.foundArtifacts.includes(a.id);
              return `
                <div class="mg-artifact-card ${found ? 'is-found' : ''}">
                  <strong>${escapeHtml(a.title)}</strong>
                  <span>${escapeHtml(a.region)}</span>
                  <p>${found ? escapeHtml(a.note) : 'Masih tersembunyi di pulau. Ikuti radar jarak artefak!'}</p>
                  ${!found && webglFailed ? `<button type="button" class="mg-btn mg-btn--ghost" data-mg-claim-artifact="${a.id}">Temukan</button>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }
  }

  function triggerInteraction(item) {
    if (!item || activeModal) return;
    if (item.kind === 'lantern') {
      const challenge = buildLanternChallenge(item.lanternIdx, getCatalog());
      openModal({ type: 'lantern', lanternId: item.id, lanternNode: item, challenge, answered: false, isCorrect: false, pickedId: null });
      return;
    }
    if (item.kind === 'kitchen') {
      world?.kitchenStall?.setBowlLayers([], false);
      const firstRecipe = KITCHEN_RECIPES[0];
      openModal({ type: 'kitchen', recipeIdx: 0, stepIdx: 0, mistakes: 0, colors: [] }, world?.kitchenStall?.cameraPose());
      void voice.speakCharacter(kitchenVoiceRole(firstRecipe), `${firstRecipe.guest.split('·')[0].trim()} memesan: ${firstRecipe.request}`, { clipId: `kitchen-${firstRecipe.id}-req` });
      return;
    }
    if (item.kind === 'shop') {
      world?.souvenirKiosk?.setTrayCoins(0);
      const firstShop = SHOP_SCENARIOS[0];
      openModal({ type: 'shop', shopIdx: 0, traySum: 0, coinCount: 0, paid: false }, world?.souvenirKiosk?.cameraPose());
      void voice.speakCharacter('shopkeeper', `Selamat datang di Kios Suvenir ${firstShop.country}! ${firstShop.tip}`, { clipId: `shop-${firstShop.id}` });
      return;
    }
    if (item.kind === 'npc') {
      if (item.role === 'guide') {
        openModal({ type: 'guide' }, item.cameraPose());
        void voice.speakCharacter('npc-nara', NARA_WELCOME_SPEECH, { clipId: 'nara-welcome' });
      } else {
        openModal({ type: 'witness', npcId: item.id }, item.cameraPose());
        const existing = gatheredClues.get(item.id);
        const wKey = item.id.replace('npc-', '');
        const speech = existing ? existing.clue : (WITNESS_INTRO_SPEECH[item.id] || 'Halo penjelajah! Sapa aku dulu untuk mendapat petunjuk.');
        const clipId = existing ? `${wKey}-${existing.polite ? 'polite' : 'rude'}` : `${wKey}-intro`;
        void voice.speakCharacter(item.id, speech, { clipId });
      }
      return;
    }
    if (item.kind === 'artifact') {
      claimArtifact(item.id, item);
      return;
    }
    if (item.kind === 'toybox') {
      item.pulse = 1;
      if (item.id === 'toy-gong') sfx.playGong();
      else sfx.playChime();
      const store = getStore();
      const firstTime = !store.toyboxTouched.includes(item.id);
      if (firstTime) {
        awardXp('artifacts', { score: (store.foundArtifacts.length + 1) * 80, ratio: 0.5, xpGain: 10, title: item.label, badgeItem: { field: 'toyboxTouched', value: item.id } });
      }
      showToast(TOYBOX_MESSAGES[item.id] || `Kamu memainkan ${item.label}!`);
    }
  }

  function claimArtifact(artifactId, node = null) {
    const info = ARTIFACT_DETAILS.find(a => a.id === artifactId);
    const store = getStore();
    if (!store.foundArtifacts.includes(artifactId)) {
      const nextCount = store.foundArtifacts.length + 1;
      awardXp('artifacts', {
        score: nextCount * 100,
        ratio: nextCount / TOTAL_ARTIFACTS,
        xpGain: 20,
        title: info?.title || 'Artefak Budaya',
        badgeItem: { field: 'foundArtifacts', value: artifactId },
      });
    }
    sfx.playChime();
    node?.setFound?.(true);
    world?.launchSkyLanterns?.(node?.x ?? 0, (node?.y ?? 1) + 0.5, node?.z ?? 0, 2);
    showToast(`Artefak ditemukan: ${info?.title || artifactId}! ${info?.note || ''}`, 4600);
    renderHudOverlay();
  }

  function handleRootClick(event) {
    music.unlockAndPlay();
    const btn = event.target.closest('button');
    if (!btn) return;

    if (btn.matches('[data-mg-exit]')) {
      onExit?.();
      return;
    }
    if (btn.matches('[data-mg-close]')) { closeModal(); return; }
    if (btn.matches('[data-mg-voice-action]')) {
      const bar = btn.closest('[data-mg-voice-bar]');
      if (btn.dataset.mgVoiceAction === 'stop') {
        voice.stop();
      } else if (bar) {
        void voice.speakCharacter(bar.dataset.role || 'npc-nara', bar.dataset.text || '', {
          clipId: bar.dataset.clip || '',
          force: true,
        });
      }
      return;
    }
    if (btn.matches('[data-mg-toggle-voice]')) {
      const st = getStore();
      st.voiceEnabled = !st.voiceEnabled;
      saveMinigameState(getUserId(), st);
      voice.setEnabled(st.voiceEnabled);
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-toggle-music]')) {
      const st = getStore();
      st.musicEnabled = !st.musicEnabled;
      saveMinigameState(getUserId(), st);
      music.setEnabled(st.musicEnabled);
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-open-pause]')) {
      if (activeModal) closeModal();
      menuOpen = false;
      pauseOpen = true;
      pauseView = 'main';
      controller?.setLocked(true);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-pause-view]')) {
      pauseView = btn.dataset.mgPauseView || 'main';
      if (pauseView === 'graphics') {
        pendingGraphics = { ...getStore().graphics };
      } else {
        pendingGraphics = null;
      }
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-enter-photo]')) {
      pauseOpen = false;
      menuOpen = false;
      photoMode = true;
      controller?.setLocked(false);
      const touchBox = root.querySelector('[data-mg-touch]');
      if (touchBox) touchBox.hidden = true;
      sfx.playClick();
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-exit-photo]')) {
      photoMode = false;
      const touchBox = root.querySelector('[data-mg-touch]');
      if (touchBox) touchBox.hidden = false;
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-snap-photo]')) {
      const dataUrl = world?.capturePhotoDataUrl?.();
      if (dataUrl) {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `sapa-asia-pulau-${Date.now()}.png`;
        a.click();
        sfx.playChime();
      }
      return;
    }
    if (btn.matches('[data-mg-music-prev]') || btn.matches('[data-mg-music-next]')) {
      const nextIdx = btn.matches('[data-mg-music-next]') ? music.nextTrack() : music.prevTrack();
      const st = getStore();
      st.musicTrack = nextIdx;
      saveMinigameState(getUserId(), st);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-music-order]')) {
      const mode = btn.dataset.mgMusicOrder;
      const st = getStore();
      st.musicOrder = mode;
      saveMinigameState(getUserId(), st);
      music.setOrderMode(mode);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-gfx-preset]')) {
      const key = btn.dataset.mgGfxPreset;
      if (GRAPHICS_PRESETS[key]) {
        pendingGraphics = { version: 2, preset: key, ...GRAPHICS_PRESETS[key] };
        sfx.playClick();
        renderModalLayer();
      }
      return;
    }
    if (btn.matches('[data-mg-gfx-scale]')) {
      if (!pendingGraphics) pendingGraphics = { ...getStore().graphics };
      const rawScale = btn.dataset.mgGfxScale;
      pendingGraphics.renderScale = rawScale === 'auto' ? 'auto' : (Number(rawScale) || 1.0);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-gfx-shadow]')) {
      if (!pendingGraphics) pendingGraphics = { ...getStore().graphics };
      pendingGraphics.shadowQuality = btn.dataset.mgGfxShadow || 'medium';
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-gfx-dist]')) {
      if (!pendingGraphics) pendingGraphics = { ...getStore().graphics };
      pendingGraphics.viewDistance = Number(btn.dataset.mgGfxDist) || 240;
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-gfx-cull]')) {
      if (!pendingGraphics) pendingGraphics = { ...getStore().graphics };
      pendingGraphics.backCull = !pendingGraphics.backCull;
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-gfx-reset]')) {
      pendingGraphics = { ...getStore().graphics };
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-gfx-apply]')) {
      if (pendingGraphics && hasPendingGraphicsChanges(getStore().graphics, pendingGraphics)) {
        sfx.playClick();
        void applyGraphicsWithCloudTransition(pendingGraphics);
      }
      return;
    }
    if (btn.matches('[data-mg-toggle-menu]')) {
      if (activeModal) closeModal();
      pauseOpen = false;
      menuOpen = !menuOpen;
      controller?.setLocked(menuOpen);
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-interact]')) { triggerInteraction(nearestItem); return; }
    if (btn.matches('[data-mg-sky]')) {
      const mood = btn.dataset.mgSky;
      const st = getStore();
      st.skyMood = mood;
      saveMinigameState(getUserId(), st);
      world?.setSkyMood(mood);
      music.setNightMode(mood === 'malam');
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-cloak]')) {
      const tone = btn.dataset.mgCloak;
      const st = getStore();
      st.avatarTone = tone;
      saveMinigameState(getUserId(), st);
      avatar?.setTone(tone);
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-teleport]')) {
      const target = FAST_TRAVEL_STATIONS.find(s => s.id === btn.dataset.mgTeleport);
      if (target) {
        controller?.teleport(target.x, target.z, target.yaw);
        closeModal();
        showToast(`Meluncur ke ${target.label}`);
      }
      return;
    }
    if (btn.matches('[data-mg-speak]')) {
      speak?.(btn.dataset.mgSpeak, btn.dataset.mgLang || 'id-ID', btn);
      return;
    }
    if (btn.matches('[data-mg-open-deduction]')) {
      const kase = ensureDetectiveCase();
      openModal({ type: 'deduction', solved: false, isCorrect: false, pickedId: null });
      void voice.speakCharacter('npc-nara', kase.brief, { clipId: 'nara-deduction' });
      return;
    }
    if (btn.matches('[data-mg-retry-3d]')) {
      webglFailed = false;
      destroy3D();
      mount3D();
      return;
    }
    if (btn.matches('[data-mg-open-fallback]')) {
      const which = btn.dataset.mgOpenFallback;
      if (which === 'lantern') {
        const nextIdx = Math.min(TOTAL_LANTERNS - 1, getStore().litLanterns.length);
        openModal({ type: 'lantern', lanternId: `lantern-${nextIdx}`, lanternNode: null, challenge: buildLanternChallenge(nextIdx, getCatalog()), answered: false, isCorrect: false, pickedId: null });
      } else if (which === 'kitchen') openModal({ type: 'kitchen', recipeIdx: 0, stepIdx: 0, mistakes: 0, colors: [] });
      else if (which === 'detective') openModal({ type: 'deduction', solved: false, isCorrect: false, pickedId: null });
      else if (which === 'shop') openModal({ type: 'shop', shopIdx: 0, traySum: 0, coinCount: 0, paid: false });
      else if (which === 'artifacts') openModal({ type: 'artifact-book' });
      return;
    }
    if (btn.matches('[data-mg-claim-artifact]')) {
      claimArtifact(btn.dataset.mgClaimArtifact, null);
      renderModalLayer();
      renderFallback2D();
      return;
    }

    // Lantern challenge answer
    if (btn.matches('[data-mg-lantern-pick]') && activeModal?.type === 'lantern') {
      const picked = activeModal.challenge.options.find(o => o.id === btn.dataset.mgLanternPick);
      activeModal.answered = true;
      activeModal.pickedId = picked?.id || null;
      activeModal.isCorrect = Boolean(picked?.correct);
      if (activeModal.isCorrect) {
        sfx.playChime();
        const node = activeModal.lanternNode;
        node?.setLit?.(true);
        if (node) world?.launchSkyLanterns(node.x, node.y, node.z, 5);
        const st = getStore();
        const isNew = !st.litLanterns.includes(activeModal.lanternId);
        const litCount = isNew ? st.litLanterns.length + 1 : st.litLanterns.length;
        awardXp('lantern', {
          score: litCount * 100,
          ratio: litCount / TOTAL_LANTERNS,
          xpGain: isNew ? 25 : 5,
          title: `Lentera ${activeModal.challenge.countryName}`,
          badgeItem: { field: 'litLanterns', value: activeModal.lanternId },
        });
        if (litCount >= 3 && st.skyMood === 'pagi') {
          world?.setSkyMood('senja');
        }
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-lantern-retry]') && activeModal?.type === 'lantern') {
      activeModal.answered = false;
      activeModal.pickedId = null;
      renderModalLayer();
      return;
    }

    // Kitchen 3D Stall
    if (btn.matches('[data-mg-kitchen-tab]') && activeModal?.type === 'kitchen') {
      activeModal.recipeIdx = Number(btn.dataset.mgKitchenTab) || 0;
      activeModal.stepIdx = 0;
      activeModal.mistakes = 0;
      activeModal.colors = [];
      world?.kitchenStall?.setBowlLayers([], false);
      renderModalLayer();
      const nextRecipe = KITCHEN_RECIPES[activeModal.recipeIdx];
      void voice.speakCharacter(kitchenVoiceRole(nextRecipe), `${nextRecipe.guest.split('·')[0].trim()} memesan: ${nextRecipe.request}`, { clipId: `kitchen-${nextRecipe.id}-req` });
      return;
    }
    if (btn.matches('[data-mg-kitchen-pick]') && activeModal?.type === 'kitchen') {
      const recipe = KITCHEN_RECIPES[activeModal.recipeIdx];
      const stepObj = recipe.steps[activeModal.stepIdx];
      const opt = stepObj.options.find(o => o.id === btn.dataset.mgKitchenPick);
      if (!opt) return;
      if (!opt.ok) activeModal.mistakes += 1;
      activeModal.colors.push(opt.color);
      activeModal.stepIdx += 1;
      const done = activeModal.stepIdx >= recipe.steps.length;
      world?.kitchenStall?.setBowlLayers(activeModal.colors, done && activeModal.mistakes === 0);
      if (done) {
        const ratio = (recipe.steps.length - activeModal.mistakes) / recipe.steps.length;
        awardXp('kitchen', {
          score: Math.round(ratio * 1000),
          ratio,
          xpGain: activeModal.mistakes === 0 ? 35 : 20,
          title: `Kedai ${recipe.country}`,
          badgeItem: { field: 'servedStalls', value: recipe.id },
        });
        void voice.speakCharacter(kitchenVoiceRole(recipe), recipe.etiquetteNote, { clipId: `kitchen-${recipe.id}-done` });
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }

    // Shop 3D Coin Tray
    if (btn.matches('[data-mg-add-coin]') && activeModal?.type === 'shop') {
      sfx.playCoin();
      activeModal.traySum += Number(btn.dataset.mgAddCoin) || 0;
      activeModal.coinCount += 1;
      world?.souvenirKiosk?.setTrayCoins(activeModal.coinCount);
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-clear-tray]') && activeModal?.type === 'shop') {
      activeModal.traySum = 0;
      activeModal.coinCount = 0;
      world?.souvenirKiosk?.setTrayCoins(0);
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-pay-now]') && activeModal?.type === 'shop') {
      const sc = SHOP_SCENARIOS[activeModal.shopIdx];
      if (!computeCashDelta(sc.price, activeModal.traySum).exact) return;
      activeModal.paid = true;
      awardXp('shop', {
        score: 850 + activeModal.shopIdx * 20,
        ratio: 1,
        xpGain: 30,
        title: `Kasir ${sc.country}`,
        badgeItem: { field: 'shopCurrencies', value: sc.currency },
      });
      renderModalLayer();
      renderHudOverlay();
      void voice.speakCharacter('shopkeeper', `Transaksi pas! Terima kasih telah membeli ${sc.item}.`, { clipId: 'shop-paid' });
      return;
    }
    if (btn.matches('[data-mg-next-shop]') && activeModal?.type === 'shop') {
      activeModal.shopIdx = (activeModal.shopIdx + 1) % SHOP_SCENARIOS.length;
      activeModal.traySum = 0;
      activeModal.coinCount = 0;
      activeModal.paid = false;
      world?.souvenirKiosk?.setTrayCoins(0);
      renderModalLayer();
      const nextSc = SHOP_SCENARIOS[activeModal.shopIdx];
      void voice.speakCharacter('shopkeeper', `Selamat datang di Kios Suvenir ${nextSc.country}! ${nextSc.tip}`, { clipId: `shop-${nextSc.id}` });
      return;
    }

    // Detective NPC Witness & Deduction
    if (btn.matches('[data-mg-greet]') && activeModal?.type === 'witness') {
      const kase = ensureDetectiveCase();
      const info = kase.cluesByWitness[activeModal.npcId];
      const polite = btn.dataset.mgGreet === 'polite';
      const clueText = polite ? info.clearClue : info.vagueClue;
      gatheredClues.set(activeModal.npcId, {
        witnessName: info.witnessName,
        polite,
        clue: clueText,
      });
      renderModalLayer();
      const wKey = activeModal.npcId.replace('npc-', '');
      void voice.speakCharacter(activeModal.npcId, clueText, { clipId: `${wKey}-${polite ? 'polite' : 'rude'}` });
      return;
    }
    if (btn.matches('[data-mg-deduce-pick]') && activeModal?.type === 'deduction') {
      const kase = ensureDetectiveCase();
      activeModal.solved = true;
      activeModal.pickedId = btn.dataset.mgDeducePick;
      activeModal.isCorrect = activeModal.pickedId === kase.targetId;
      if (activeModal.isCorrect) {
        awardXp('detective', {
          score: 700 + gatheredClues.size * 75,
          ratio: 1,
          xpGain: 40,
          title: `Detektif ${kase.targetName}`,
          badgeItem: { field: 'solvedCases', value: kase.targetId },
        });
      }
      renderModalLayer();
      renderHudOverlay();
      void voice.speakCharacter('npc-nara', kase.solutionNote, { clipId: activeModal.isCorrect ? 'nara-win' : 'nara-retry' });
      return;
    }
    if (btn.matches('[data-mg-new-case]')) {
      detectiveCaseSeed += 1;
      detectiveCase = buildDetectiveCase(detectiveCaseSeed, getCatalog());
      gatheredClues = new Map();
      openModal({ type: 'deduction', solved: false, isCorrect: false, pickedId: null });
    }
  }

  function handleRootInput(event) {
    const input = event.target;
    if (!input || input.tagName !== 'INPUT') return;
    const val = Number(input.value);
    if (!Number.isFinite(val)) return;

    if (input.matches('[data-mg-music-vol]')) {
      const ratio = Math.max(0, Math.min(1, val / 100));
      const st = getStore();
      st.musicVolume = ratio;
      st.musicEnabled = ratio > 0.005;
      saveMinigameState(getUserId(), st);
      music.setVolume(ratio);
      const lbl = root.querySelector('[data-mg-music-pct]');
      if (lbl) lbl.textContent = `${Math.round(val)}%`;
      return;
    }
    if (input.matches('[data-mg-sfx-vol]')) {
      const ratio = Math.max(0, Math.min(1, val / 100));
      const st = getStore();
      st.sfxVolume = ratio;
      saveMinigameState(getUserId(), st);
      sfx.setVolume(ratio);
      const lbl = root.querySelector('[data-mg-sfx-pct]');
      if (lbl) lbl.textContent = `${Math.round(val)}%`;
      return;
    }
    if (input.matches('[data-mg-gfx-density]')) {
      const ratio = Math.max(0.25, Math.min(1, val / 100));
      if (!pendingGraphics) pendingGraphics = { ...getStore().graphics };
      pendingGraphics.detailDensity = ratio;
      const lbl = root.querySelector('[data-mg-gfx-density-pct]');
      if (lbl) lbl.textContent = `${Math.round(val)}%`;
      const applyBtn = root.querySelector('[data-mg-gfx-apply]');
      const resetBtn = root.querySelector('[data-mg-gfx-reset]');
      const dirty = hasPendingGraphicsChanges(getStore().graphics, pendingGraphics);
      if (applyBtn) { applyBtn.disabled = !dirty; applyBtn.textContent = dirty ? 'Apply Grafis' : 'Sudah Diterapkan'; }
      if (resetBtn) resetBtn.disabled = !dirty;
      return;
    }
    if (input.matches('[data-mg-gfx-snow]')) {
      const ratio = Math.max(0, Math.min(1, val / 100));
      if (!pendingGraphics) pendingGraphics = { ...getStore().graphics };
      pendingGraphics.snowAmount = ratio;
      const lbl = root.querySelector('[data-mg-gfx-snow-pct]');
      if (lbl) lbl.textContent = `${Math.round(val)}%`;
      const applyBtn = root.querySelector('[data-mg-gfx-apply]');
      const resetBtn = root.querySelector('[data-mg-gfx-reset]');
      const dirty = hasPendingGraphicsChanges(getStore().graphics, pendingGraphics);
      if (applyBtn) { applyBtn.disabled = !dirty; applyBtn.textContent = dirty ? 'Apply Grafis' : 'Sudah Diterapkan'; }
      if (resetBtn) resetBtn.disabled = !dirty;
    }
  }

  function syncKeyboardInput() {
    if (!controller) return;
    let mx = joyState.dx;
    let mz = joyState.dy;
    if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) mz -= 1;
    if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) mz += 1;
    if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) mx -= 1;
    if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) mx += 1;
    controller.moveInput.x = Math.max(-1, Math.min(1, mx));
    controller.moveInput.z = Math.max(-1, Math.min(1, mz));
    controller.moveInput.sprint = keysDown.has('ShiftLeft') || keysDown.has('ShiftRight');
    controller.moveInput.jumpHeld = keysDown.has('Space');
  }

  function onKeyDown(event) {
    if (!active) return;
    music.unlockAndPlay();
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (event.code === 'Escape') {
      event.preventDefault();
      if (photoMode) {
        photoMode = false;
        const touchBox = root.querySelector('[data-mg-touch]');
        if (touchBox) touchBox.hidden = false;
        renderHudOverlay();
      } else if (activeModal || menuOpen || pauseOpen) {
        closeModal();
      } else {
        pauseOpen = true;
        pauseView = 'main';
        controller?.setLocked(true);
        renderModalLayer();
      }
      return;
    }
    if (event.code === 'KeyM' && !activeModal && !pauseOpen && !photoMode) {
      event.preventDefault();
      menuOpen = !menuOpen;
      controller?.setLocked(menuOpen);
      renderModalLayer();
      return;
    }
    if ((event.code === 'KeyE' || event.code === 'Enter') && nearestItem && !activeModal && !menuOpen && !pauseOpen && !photoMode) {
      event.preventDefault();
      triggerInteraction(nearestItem);
      return;
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      if (!activeModal && !menuOpen && !pauseOpen) event.preventDefault();
      keysDown.add(event.code);
      if (event.code === 'Space' && !event.repeat && !activeModal && !menuOpen && !pauseOpen) {
        controller?.triggerJump();
      }
    }
    if (event.code === 'KeyQ') keysDown.add('KeyQ');
    if (event.code === 'KeyZ') keysDown.add('KeyZ');
  }

  function onKeyUp(event) {
    keysDown.delete(event.code);
  }

  function bindCanvasDrag(canvas) {
    canvas?.addEventListener('contextmenu', e => {
      e.preventDefault();
    });
    canvas?.addEventListener('pointerdown', e => {
      if (activeModal || menuOpen || pauseOpen) return;
      if (e.pointerType === 'mouse' && !photoMode && e.button !== 2) return;
      e.preventDefault();
      dragCam.pointerId = e.pointerId;
      dragCam.lastX = e.clientX;
      dragCam.lastY = e.clientY;
      canvas.classList.add('is-orbiting');
    });
  }

  function wireCanvasAndTouch() {
    const canvas = root.querySelector('[data-mg-canvas]');
    const joy = root.querySelector('[data-mg-joy]');
    const knob = root.querySelector('[data-mg-joy-knob]');
    const jumpBtn = root.querySelector('[data-mg-jump]');
    const touchBox = root.querySelector('[data-mg-touch]');
    if (touchBox) touchBox.hidden = false;

    bindCanvasDrag(canvas);
    window.addEventListener('pointermove', e => {
      const liveCanvas = root.querySelector('[data-mg-canvas]');
      if (dragCam.pointerId === e.pointerId && controller) {
        const dragMask = photoMode ? 3 : 2;
        if (e.pointerType === 'mouse' && (e.buttons & dragMask) === 0) {
          dragCam.pointerId = null;
          liveCanvas?.classList.remove('is-orbiting');
          return;
        }
        const dx = e.clientX - dragCam.lastX;
        const dy = e.clientY - dragCam.lastY;
        dragCam.lastX = e.clientX;
        dragCam.lastY = e.clientY;
        controller.orbitBy(-dx * 0.0065, dy * 0.004);
      }
      if (joyState.pointerId === e.pointerId && knob) {
        const rx = e.clientX - joyState.originX;
        const ry = e.clientY - joyState.originY;
        const maxR = 38;
        const dist = Math.hypot(rx, ry);
        const scale = dist > maxR ? maxR / dist : 1;
        const cx = rx * scale;
        const cy = ry * scale;
        joyState.dx = cx / maxR;
        joyState.dy = cy / maxR;
        knob.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      }
    });
    const endPointer = e => {
      if (dragCam.pointerId === e.pointerId) {
        dragCam.pointerId = null;
        root.querySelector('[data-mg-canvas]')?.classList.remove('is-orbiting');
      }
      if (joyState.pointerId === e.pointerId) {
        joyState.pointerId = null;
        joyState.dx = 0;
        joyState.dy = 0;
        if (knob) knob.style.transform = 'translate3d(0, 0, 0)';
      }
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    joy?.addEventListener('pointerdown', e => {
      e.preventDefault();
      joyState.pointerId = e.pointerId;
      const rect = joy.getBoundingClientRect();
      joyState.originX = rect.left + rect.width / 2;
      joyState.originY = rect.top + rect.height / 2;
    });

    jumpBtn?.addEventListener('pointerdown', e => {
      e.preventDefault();
      controller?.triggerJump();
      keysDown.add('Space');
    });
    jumpBtn?.addEventListener('pointerup', () => keysDown.delete('Space'));
    jumpBtn?.addEventListener('pointercancel', () => keysDown.delete('Space'));
  }

  let hudRefreshAccum = 0;
  function tick(ts) {
    if (!active || !world || !controller) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    if (document.hidden) {
      lastTs = ts;
      return;
    }
    const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    elapsed += dt;

    if (keysDown.has('KeyQ')) controller.orbitBy(dt * 1.9);
    if (keysDown.has('KeyZ')) controller.orbitBy(-dt * 1.9);

    syncKeyboardInput();
    if (!pauseOpen) {
      controller.step(dt, elapsed);
      world.update(dt, elapsed, controller.pos);
      avatar.setLanternIntensity(world.getNightFactor());
      world.renderer.render(world.scene, world.camera);
    }

    const ground = sampleIslandGround(controller.pos.x, controller.pos.z);
    const nextZone = ground.zone?.name || currentZone;
    const nextNear = world.findNearestInteractable(controller.pos.x, controller.pos.z);
    const zoneChanged = nextZone !== currentZone;
    const nearChanged = nextNear?.id !== nearestItem?.id;
    hudRefreshAccum += dt;
    if (zoneChanged || nearChanged || hudRefreshAccum > 0.35) {
      currentZone = nextZone;
      nearestItem = nextNear;
      hudRefreshAccum = 0;
      if (nearChanged) {
        renderHudOverlay();
      } else {
        if (zoneChanged) {
          const zoneEl = root.querySelector('[data-mg-zone-name]');
          if (zoneEl) zoneEl.textContent = currentZone;
        }
        const radarEl = root.querySelector('[data-mg-radar-text]');
        if (radarEl) {
          const radar = world.findNearestArtifact(controller.pos.x, controller.pos.z);
          const nextRadarLabel = radar
            ? `Artefak terdekat: ${Math.max(1, Math.round(radar.dist))}m · ${directionFromAngle(radar.angle)}`
            : `Semua ${TOTAL_ARTIFACTS} artefak terkumpul`;
          if (radarEl.textContent !== nextRadarLabel) radarEl.textContent = nextRadarLabel;
        }
      }
      if (pauseOpen && pauseView === 'graphics') {
        const perfEl = root.querySelector('[data-mg-perf-strip]');
        if (perfEl && world?.getPerfStats) {
          const p = world.getPerfStats();
          perfEl.innerHTML = `<span><strong>${p.fps}</strong> FPS</span><span>Terlihat: <strong>${p.visibleObjects}</strong></span><span>Belakang layar disembunyikan: <strong>${p.culledObjects}</strong></span>`;
        }
      }
    }
  }

  async function mount3D() {
    const canvas = root.querySelector('[data-mg-canvas]');
    const loading = root.querySelector('[data-mg-loading]');
    const hud = root.querySelector('[data-mg-hud]');
    const fb = root.querySelector('[data-mg-fallback]');
    if (!canvas || loading3D || world) return;
    const epoch = ++mountEpoch;
    loading3D = true;
    if (fb) fb.hidden = true;
    if (hud) hud.hidden = true;
    if (loading) loading.hidden = false;
    updateLoadingUi({ percent: 0, loaded: 0, total: MINIGAME_PRELOAD_LIST.length, stage: 'Menyiapkan pengunduhan aset 3D...' });

    try {
      await preloadMinigameAssets({
        isCancelled: () => epoch !== mountEpoch || !active,
        onProgress: info => {
          if (epoch !== mountEpoch || !active) return;
          updateLoadingUi({
            percent: Math.min(92, Math.round(info.percent * 0.92)),
            loaded: info.loaded,
            total: info.total,
            stage: info.stage,
          });
        },
      });
      if (epoch !== mountEpoch || !active) {
        loading3D = false;
        clearMinigameAssetCache();
        return;
      }

      updateLoadingUi({ percent: 95, loaded: MINIGAME_PRELOAD_LIST.length, total: MINIGAME_PRELOAD_LIST.length, stage: 'Merakit 5 pulau 3D & karakter...' });
      const store = getStore();
      const nextWorld = createFestivalWorld3D({
        canvas,
        litLanternIds: store.litLanterns,
        foundArtifactIds: store.foundArtifacts,
        skyMood: store.skyMood,
        graphics: store.graphics,
      });
      const nextAvatar = buildStylizedExplorer(store.avatarTone);
      nextWorld.scene.add(nextAvatar.root);
      const nextController = createThirdPersonController({
        avatar: nextAvatar,
        camera: nextWorld.camera,
        sampleGround: sampleIslandGround,
        checkObstacle: nextWorld.checkObstacle,
        resolveObstacles: nextWorld.resolveObstacles,
        reducedMotion: reducedMotion.matches,
        onStep: sprint => sfx.playStep(sprint),
        onJump: isDouble => sfx.playJump(isDouble),
        onLand: () => sfx.playLand(),
      });
      nextController.teleport(0, 8.0, Math.PI);
      const stage = root.querySelector('[data-mg-stage]');
      const rect = stage.getBoundingClientRect();
      nextWorld.resize(rect.width || 1280, rect.height || 720);

      await Promise.allSettled([nextWorld.ready, nextAvatar.ready]);
      if (epoch !== mountEpoch || !active) {
        loading3D = false;
        nextWorld.dispose();
        clearMinigameAssetCache();
        return;
      }

      world = nextWorld;
      avatar = nextAvatar;
      controller = nextController;
      controller.step(0.016, 0);
      world.update(0.016, 0, controller.pos);
      world.renderer.render(world.scene, world.camera);

      resizeObs = new ResizeObserver(() => {
        if (!world || !active) return;
        const r = stage.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) world.resize(r.width, r.height);
      });
      resizeObs.observe(stage);

      updateLoadingUi({ percent: 100, loaded: MINIGAME_PRELOAD_LIST.length, total: MINIGAME_PRELOAD_LIST.length, stage: 'Pulau Festival 3D siap dijelajahi!' });
      await new Promise(resolve => window.setTimeout(resolve, reducedMotion.matches ? 0 : 280));
      if (epoch !== mountEpoch || !active) {
        loading3D = false;
        world?.dispose();
        world = null;
        avatar = null;
        controller = null;
        clearMinigameAssetCache();
        return;
      }
      loading3D = false;
      if (loading) loading.hidden = true;
      renderHudOverlay();
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    } catch {
      loading3D = false;
      clearMinigameAssetCache();
      if (epoch !== mountEpoch || !active) return;
      webglFailed = true;
      if (loading) loading.hidden = true;
      renderFallback2D();
    }
  }

  function stop3D() {
    active = false;
    voice.stop();
    music.setActive(false);
    keysDown.clear();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function replaceCanvasFresh() {
    const oldCanvas = root.querySelector('[data-mg-canvas]');
    if (!oldCanvas || !oldCanvas.parentNode) return;
    const fresh = document.createElement('canvas');
    fresh.className = 'mg-canvas';
    fresh.setAttribute('data-mg-canvas', '');
    fresh.setAttribute('aria-label', 'Dunia 3D Third-Person Pulau Festival Asia');
    oldCanvas.parentNode.replaceChild(fresh, oldCanvas);
    bindCanvasDrag(fresh);
  }

  function destroy3D() {
    mountEpoch += 1;
    loading3D = false;
    stop3D();
    activeModal = null;
    menuOpen = false;
    nearestItem = null;
    dragCam.pointerId = null;
    voice.dispose();
    music.dispose();
    sfx.dispose();
    resizeObs?.disconnect();
    resizeObs = null;
    world?.dispose();
    world = null;
    avatar = null;
    controller = null;
    clearMinigameAssetCache();
    replaceCanvasFresh();
    const modalLayer = root.querySelector('[data-mg-modal]');
    if (modalLayer) { modalLayer.hidden = true; modalLayer.innerHTML = ''; }
    const hud = root.querySelector('[data-mg-hud]');
    if (hud) { hud.hidden = true; hud.innerHTML = ''; }
    const loading = root.querySelector('[data-mg-loading]');
    if (loading) loading.hidden = false;
    updateLoadingUi({ percent: 0, loaded: 0, total: MINIGAME_PRELOAD_LIST.length, stage: 'Menyiapkan aset desa, jembatan, dan karakter 3D...' });
  }

  function render() {
    if (!root) return;
    if (!mounted) {
      mounted = true;
      renderShell();
      root.addEventListener('click', handleRootClick);
      root.addEventListener('input', handleRootInput);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      wireCanvasAndTouch();
    }
    active = true;
    const st = getStore();
    voice.setEnabled(st.voiceEnabled);
    music.setOrderMode(st.musicOrder);
    music.setTrack(st.musicTrack);
    music.setVolume(st.musicEnabled ? st.musicVolume : 0);
    sfx.setVolume(st.sfxVolume);
    music.setNightMode(st.skyMood === 'malam');
    music.setActive(true);
    music.unlockAndPlay();
    if (!world && !loading3D && !webglFailed) {
      void mount3D();
    } else if (webglFailed) {
      renderFallback2D();
    } else if (world) {
      const stage = root.querySelector('[data-mg-stage]');
      const r = stage?.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0) world.resize(r.width, r.height);
      renderHudOverlay();
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  return {
    render,
    stop3D,
    destroy3D,
    getState: () => ({
      active,
      loading3D,
      webglFailed,
      cachedAssets: getCachedMinigameAssetCount(),
      zone: currentZone,
      pos: controller ? { x: Number(controller.pos.x.toFixed(2)), y: Number(controller.pos.y.toFixed(2)), z: Number(controller.pos.z.toFixed(2)) } : null,
      nearest: nearestItem?.id || null,
      modal: activeModal?.type || null,
    }),
  };
}
