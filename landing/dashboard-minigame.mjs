import { escapeHtml } from './dashboard-prefs.mjs';
import {
  AVATAR_ACCESSORIES,
  AVATAR_CHARACTERS,
  GRAPHICS_PRESETS,
  PHOTO_FILTERS,
  TOTAL_ARTIFACTS,
  TOTAL_LANTERNS,
  WEATHER_THEMES,
  claimDailyMissionReward,
  computeCashDelta,
  getTodayDateKey,
  getUnlockedAccessories,
  loadMinigameState,
  recordMinigameResult,
  saveMinigameState,
} from './minigames/mg-storage.mjs';
import { buildStylizedExplorer, createThirdPersonController, getStaticCharacterPortraits } from './minigames/mg-character-3d.mjs';
import {
  GRAND_HALLS,
  ISLANDS,
  OCEAN_BOUNDARY_RADIUS,
  createFestivalWorld3D,
  isInsideGrandHall,
  sampleIslandGround,
} from './minigames/mg-world-3d.mjs';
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
  FESTIVAL_SEAL_IDS,
  SEAL_META,
  checkFestivalSealUnlocks,
  countLitSeals,
  createCutsceneController,
} from './minigames/mg-cutscene.mjs';
import {
  ARTIFACT_DETAILS,
  COURIER_MISSIONS,
  KITCHEN_RECIPES,
  SHOP_SCENARIOS,
  TELESCOPE_TARGETS,
  TOYBOX_MESSAGES,
  buildChangeMakerTask,
  buildDetectiveCase,
  buildKitchenRushQueue,
  buildLanternChallenge,
  buildTeaScriptQuiz,
} from './minigames/mg-games-data.mjs';
import { createIslandMinimap, isPinRemoval } from './minigames/mg-minimap.mjs';
import { drawFullMap2D } from './minigames/mg-map-2d.mjs';
import {
  computeAchievementStates,
  computeQuestStates,
  getActiveQuest,
} from './minigames/mg-quests.mjs';
import { renderPostcardPng } from './minigames/mg-modals-ext.mjs';
import {
  FAST_TRAVEL_STATIONS,
  WITNESS_INTRO_SPEECH,
  kitchenVoiceRole,
  renderActiveGameplayModalHtml,
  renderFullscreenMapModal,
} from './minigames/mg-modals-play.mjs';

let cachedNaraStudyCap = null;
async function checkNaraStudyCap() {
  if (typeof cachedNaraStudyCap === 'boolean') return cachedNaraStudyCap;
  try {
    const res = await fetch('/api/capabilities', { method: 'GET', cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json();
    cachedNaraStudyCap = Boolean(data?.naraStudyAi);
    return cachedNaraStudyCap;
  } catch {
    return false;
  }
}

const SVG_COMPASS = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="m13.2 6.8-2 4.4-4.4 2 2-4.4 4.4-2Z"/></svg>`;
const SVG_TASKS = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3" width="13" height="14" rx="2"/><path d="M7 7.5h6M7 11h6M7 14.5h4"/></svg>`;
const SVG_SPEAK = `<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8v4h3l4 3V5L7 8H4Zm10.5-1.5a5 5 0 0 1 0 7"/></svg>`;
const SVG_STOP = `<svg viewBox="0 0 20 20" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="5" y="5" width="10" height="10" rx="2"/></svg>`;
const SVG_MUSIC = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 14.5V5l8-1.5V13"/><circle cx="6" cy="14.5" r="2"/><circle cx="14" cy="13" r="2"/></svg>`;
const SVG_BACK = `<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>`;
const SVG_GEAR = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h4.1M10.9 5H17M3 10h7.1M13.9 10H17M3 15h5.1M11.9 15H17"/><circle cx="9" cy="5" r="1.9"/><circle cx="12" cy="10" r="1.9"/><circle cx="10" cy="15" r="1.9"/></svg>`;
const SVG_PREV = `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="4" y="4.5" width="2.2" height="11" rx="1"/><path d="M15.5 5.2 7.5 10l8 4.8V5.2Z"/></svg>`;
const SVG_NEXT = `<svg viewBox="0 0 20 20" width="15" height="15" fill="currentColor" aria-hidden="true"><rect x="13.8" y="4.5" width="2.2" height="11" rx="1"/><path d="M4.5 5.2 12.5 10l-8 4.8V5.2Z"/></svg>`;
const SVG_CAMERA = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5h2.5L7 4.5h6l1.5 2H17a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 17 16.5H3A1.5 1.5 0 0 1 1.5 15V8A1.5 1.5 0 0 1 3 6.5Z"/><circle cx="10" cy="11.2" r="2.8"/></svg>`;
const SVG_USER = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="6.8" r="3.2"/><path d="M3.8 16.5c.8-3.1 3.1-4.8 6.2-4.8s5.4 1.7 6.2 4.8"/></svg>`;
const SVG_AMBIENCE = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="3.5"/><path d="M10 2.8v1.8M10 15.4v1.8M2.8 10h1.8M15.4 10h1.8M4.9 4.9l1.3 1.3M13.8 13.8l1.3 1.3M15.1 4.9l-1.3 1.3M6.2 13.8l-1.3 1.3"/></svg>`;
const SVG_CHEVRON = `<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 7.8 4.5 4.5 4.5-4.5"/></svg>`;
const SVG_LOCK = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 1 1 6 0V9"/></svg>`;
const SVG_SAPA_MARK = `<svg viewBox="0 0 32 32" width="32" height="32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="12.2" stroke="currentColor" stroke-width="1.3"/><path d="M20.9 10.9 18.5 18.5 10.9 20.9 13.5 13.5 20.9 10.9Z" fill="currentColor"/><circle cx="16" cy="16" r="1.45" fill="#f5faf7"/></svg>`;
const LOADING_TIPS = [
  'Nyalakan 10 lentera festival untuk melihat kembang api malam dan membuka lentera emas.',
  'Gunakan tombol Ganti Karakter di pojok kiri atas untuk mencoba 6 tokoh penjelajah.',
  'Naiki 3 katapel antar pulau, lalu tahan Spasi di udara untuk meluncur jauh.',
  'Kunjungi 6 rumah besar untuk membuka prestasi Tamu Kehormatan.',
];
const CLOUD_SHAPES = [
  {
    vb: '0 0 320 150',
    body: 'M46 132 C22 132 10 120 10 105 C10 90 24 80 42 79 C48 56 70 40 96 42 C110 18 140 6 172 10 C202 14 226 34 234 60 C252 56 272 66 280 84 C298 86 310 98 310 112 C310 126 296 132 274 132 Z',
    shade: 'M46 132 C30 132 18 126 14 116 C56 122 86 106 116 112 C158 120 202 104 246 114 C272 120 294 118 308 114 C306 126 294 132 274 132 Z',
  },
  {
    vb: '0 0 360 145',
    body: 'M44 128 C20 128 8 116 8 102 C8 88 22 76 42 74 C54 44 88 24 126 28 C148 12 182 8 212 24 C236 16 266 26 282 48 C306 48 326 64 330 84 C344 88 352 98 352 110 C352 122 338 128 316 128 Z',
    shade: 'M44 128 C26 128 14 122 10 112 C62 118 118 100 176 108 C236 116 292 106 348 110 C346 122 334 128 314 128 Z',
  },
  {
    vb: '0 0 300 148',
    body: 'M42 132 C20 132 10 120 10 106 C10 92 24 80 42 80 C50 48 82 26 118 30 C138 10 174 8 198 28 C220 26 244 40 254 64 C274 68 290 84 290 104 C290 122 276 132 252 132 Z',
    shade: 'M42 132 C26 132 14 124 12 114 C52 118 82 96 122 104 C166 114 214 108 286 112 C282 124 270 132 250 132 Z',
  },
];
const CLOUD_SEA = [
  [12, 16, 42, 1, 1, false], [52, 10, 46, 1, 0, false], [88, 18, 44, 1, 2, false],
  [20, 56, 48, 1, 0, false], [80, 52, 46, 1, 1, false], [50, 74, 52, 1, 1, false],
  [6, 36, 30, 2, 0, false], [30, 22, 26, 2, 2, false], [68, 24, 28, 2, 0, false],
  [94, 38, 30, 2, 1, false], [16, 76, 32, 2, 1, false], [84, 76, 32, 2, 0, false],
  [44, 58, 26, 2, 2, false], [62, 60, 24, 2, 0, false], [18, 10, 24, 3, 2, false],
  [82, 12, 25, 3, 0, false], [8, 62, 28, 3, 1, false], [92, 62, 28, 3, 2, false],
  [30, 42, 21, 3, 0, false], [72, 40, 22, 3, 1, false], [50, 92, 38, 4, 1, true],
  [24, 90, 34, 4, 0, true], [76, 90, 34, 4, 2, true], [4, 88, 30, 4, 2, true],
  [96, 88, 30, 4, 0, true], [10, 8, 26, 4, 1, true], [90, 8, 26, 4, 0, true],
];
const CLOUD_DEPTH_PALETTES = {
  1: { body: '#d3e5dd', shade: '#c2d8cf', op: 0.92 },
  2: { body: '#e5f1ec', shade: '#d1e3db', op: 0.96 },
  3: { body: '#f4faf7', shade: '#dcebe4', op: 0.98 },
  4: { body: '#ffffff', shade: '#e2efe9', op: 1.0 },
};

function populateTransitionClouds(backHost, frontHost) {
  const NS = 'http://www.w3.org/2000/svg';
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 800;
  const isMobile = vw < 640;
  backHost?.replaceChildren();
  frontHost?.replaceChildren();
  return CLOUD_SEA.map(([x, y, wVw, depth, shapeIdx, isFront], idx) => {
    const shape = CLOUD_SHAPES[shapeIdx % CLOUD_SHAPES.length];
    const pal = CLOUD_DEPTH_PALETTES[depth];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', shape.vb);
    svg.setAttribute('class', 'mg-cloud-puff');
    svg.setAttribute('aria-hidden', 'true');
    const inner = document.createElementNS(NS, 'g');
    inner.setAttribute('class', 'mg-cloud-puff-inner');
    const body = document.createElementNS(NS, 'path');
    body.setAttribute('d', shape.body);
    body.setAttribute('fill', pal.body);
    const shade = document.createElementNS(NS, 'path');
    shade.setAttribute('d', shape.shade);
    shade.setAttribute('fill', pal.shade);
    inner.append(body, shade);
    svg.appendChild(inner);

    let dx = x - 50;
    let dy = y - 48;
    if (Math.abs(dx) < 8) dx = idx % 2 === 0 ? -18 : 18;
    const len = Math.hypot(dx, dy) || 1;
    const flyPxX = Math.round((dx / len) * vw * 0.56 * (0.75 + depth * 0.16));
    const flyPxY = Math.round((dy / len) * vh * 0.42 * (0.75 + depth * 0.16));
    const delayMs = Math.round(Math.min(80, Math.hypot(x - 50, y - 48) * 1.2));
    svg.style.setProperty('--x', `${x}%`);
    svg.style.setProperty('--y', `${y}%`);
    svg.style.setProperty('--w', isMobile ? `${Math.round(wVw * 1.9)}vw` : `${wVw}vw`);
    svg.style.setProperty('--op', String(pal.op));
    svg.style.setProperty('--drift', `${6 + depth * 3}px`);
    svg.style.setProperty('--dur', `${7 + (idx % 5) * 1.5}s`);
    (isFront ? frontHost : backHost)?.appendChild(svg);
    return {
      el: svg,
      op: pal.op,
      flyPxX,
      flyPxY,
      endScale: Number((1.14 + depth * 0.14).toFixed(2)),
      delayMs,
      durationMs: 420 + depth * 30,
    };
  });
}

export function formatGraphicsSummary(gfx) {
  const presetLabel = GRAPHICS_PRESETS[gfx?.preset]?.label || 'Kustom';
  const shadowLabels = { off: 'Tanpa Bayangan', medium: 'Bayangan 1K', high: 'Bayangan 2K', ultra: 'Bayangan 4K' };
  const shadowText = shadowLabels[gfx?.shadowQuality] || 'Bayangan Otomatis';
  return `${presetLabel} · ${shadowText}`;
}
const ACCESSORY_ICONS = {
  none: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="m6.5 17.5 11-11"/></svg>`,
  caping: `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 16 12 6l9 10H3Z"/><path d="M7 16c1.5 1.8 8.5 1.8 10 0"/></svg>`,
  'sakura-hat': `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15c2-5 14-5 16 0H4Z"/><circle cx="15.5" cy="10.5" r="2.2"/><path d="M6 15v2m12-2v2"/></svg>`,
  'gold-lantern': `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4h6M7 7h10l1 8H6l1-8Z"/><path d="M9 15v4m6-4v4m-7 0h8"/></svg>`,
  'kite-glider': `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4 21 11l-9 4-9-4 9-7Z"/><path d="M12 4v11m0 0-3 5m3-5 3 5"/></svg>`,
  'curator-cape': `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5h8l3 14-7-2.5L5 19 8 5Z"/><path d="M9 5c1 2 5 2 6 0"/></svg>`,
};

const MOVEMENT_CODES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'];
const DIRECTIONS_ID = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
const DIRECTIONS_SHORT_ID = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
const COMPASS_PX_PER_DEG = 1.4;
const COMPASS_WIDTH_PX = 216;
const COMPASS_PIN_MAX_DEG = 68;
const COMPASS_TICKS_HTML = (() => {
  const parts = [];
  for (let deg = -360; deg <= 720; deg += 15) {
    const left = Math.round((deg + 360) * COMPASS_PX_PER_DEG * 10) / 10;
    const norm = ((deg % 360) + 360) % 360;
    const isCard = norm % 45 === 0;
    if (isCard) {
      const idx = norm / 45;
      const major = norm % 90 === 0;
      parts.push(`<span class="mg-compass-tick ${major ? 'is-major' : ''}" style="left:${left}px">${DIRECTIONS_SHORT_ID[idx]}</span>`);
    } else {
      parts.push(`<i class="mg-compass-mark" style="left:${left}px"></i>`);
    }
  }
  return parts.join('');
})();

export function computeCompassState({ camYaw = 0, playerPos = null, target = null, widthPx = COMPASS_WIDTH_PX } = {}) {
  const headingDeg = (((-camYaw * 180) / Math.PI) % 360 + 360) % 360;
  const tapeOffsetPx = widthPx * 0.5 - (headingDeg + 360) * COMPASS_PX_PER_DEG;
  if (!playerPos || !target) {
    return { headingDeg, tapeOffsetPx, hasTarget: false, pinX: widthPx * 0.5, clamped: false, dist: null, dirShort: '' };
  }
  const dx = target.x - playerPos.x;
  const dz = target.z - playerPos.z;
  const dist = Math.max(1, Math.round(Math.hypot(dx, dz)));
  const targetDeg = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
  const relDeg = ((((targetDeg - headingDeg) % 360) + 540) % 360) - 180;
  const clamped = Math.abs(relDeg) > COMPASS_PIN_MAX_DEG;
  const drawDeg = Math.max(-COMPASS_PIN_MAX_DEG, Math.min(COMPASS_PIN_MAX_DEG, relDeg));
  const pinX = Math.max(10, Math.min(widthPx - 10, widthPx * 0.5 + drawDeg * COMPASS_PX_PER_DEG));
  const dirShort = DIRECTIONS_SHORT_ID[Math.round(targetDeg / 45) % 8];
  return { headingDeg, tapeOffsetPx, hasTarget: true, pinX, clamped, dist, dirShort };
}

function directionShortFromAngle(rad) {
  const deg = ((Math.atan2(Math.sin(rad), -Math.cos(rad)) * 180) / Math.PI + 360) % 360;
  return DIRECTIONS_SHORT_ID[Math.round(deg / 45) % 8];
}

export function shouldAcceptMovementKey(code, { playState = false, repeat = false } = {}) {
  return Boolean(playState) && !repeat && MOVEMENT_CODES.includes(code);
}

export function resetMovementState({ keysDown, joy, drag, moveInput } = {}) {
  keysDown?.clear?.();
  if (joy) {
    joy.pointerId = null;
    joy.dx = 0;
    joy.dy = 0;
  }
  if (drag) drag.pointerId = null;
  if (moveInput) {
    moveInput.x = 0;
    moveInput.z = 0;
    moveInput.sprint = false;
    moveInput.jumpHeld = false;
  }
}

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
  let contextLost = false;
  let rafId = 0;
  let lastTs = 0;
  let elapsed = 0;

  let world = null;
  let avatar = null;
  let controller = null;
  let minimap = null;
  let resizeObs = null;
  let pendingStoryQueue = [];
  const cutscene = createCutsceneController({
    root,
    getWorld: () => world,
    getMusic: () => music,
    getSfx: () => sfx,
    getStore: () => getStore(),
    reducedMotion,
    canStart: () => active && Boolean(world) && !activeModal && !menuOpen && !pauseOpen && !photoMode,
    onChoice: (scriptId, choiceId) => {
      const st = getStore();
      st.storyChoices = { ...(st.storyChoices || {}), [scriptId]: choiceId };
      persistStore(st);
    },
    onFinished: (doneId) => {
      const st = getStore();
      if (doneId === 'prolog') st.festivalIntroSeen = true;
      else if (doneId === 'mid-twist') st.festivalMidTwistSeen = true;
      else if (doneId === 'finale') {
        st.festivalFinaleSeen = true;
        st.skyMood = 'malam';
      }
      persistStore(st);
      if (pendingStoryQueue.length > 0 && active && world && !activeModal && !menuOpen && !pauseOpen) {
        const nextId = pendingStoryQueue.shift();
        void cutscene.play(nextId);
        return;
      }
      controller?.setLocked(Boolean(activeModal || menuOpen || pauseOpen || photoMode || controller?.isShowcaseMode?.()));
      if (!activeModal) controller?.setCameraOverride(null);
      renderHudOverlay();
      if (doneId === 'finale') {
        showToast('Selamat! Malam Lima Lentera bersinar kembali. Kamu kini Duta Festival Asia!', 6200);
      }
    },
  });
  let currentZone = ISLANDS[0].name;
  let nearestItem = null;

  let storeCache = null;
  let storeCacheUid = null;

  // UI & mini-game modal state
  let menuOpen = false;
  let pauseOpen = false;
  let pauseView = 'main'; // 'main' | 'graphics' | 'character' | 'controls'
  let pendingGraphics = null;
  let applyingGraphics = false;
  let photoMode = false;
  let photoPostcardFrame = true;
  let toastText = '';
  let toastTimer = 0;
  let activeModal = null;
  let detectiveCase = null;
  let detectiveDifficulty = 'standard';
  let gatheredClues = new Map();
  let detectiveCaseSeed = 0;
  let activeCourier = null;
  let lanternTrialActive = false;
  let lanternTrialSeconds = 0;
  let sparkComboLive = 0;
  let mapZoom = 1;
  let mapCenterX = 0;
  let mapCenterZ = 0;
  let map2DApi = null;
  let mapFastTravelOpen = false;
  let mapSelectedPoi = null;
  const mapFilters = { houses: true, catapults: true, lanterns: true, npcs: true };
  let ambienceOpen = false;
  let exitTriggerEl = null;
  let charLockerTab = 'character';
  let objectiveOpen = typeof window === 'undefined' ? true : window.innerWidth > 900;
  let lastCompassYaw = NaN;
  let lastCompassSig = '';
  let loadingTipIdx = 0;
  let pointerLockManualRelease = false;
  let lockLostAt = 0;
  let lockAcquiredAt = 0;
  let preloadFailures = 0;
  let pointerLockAvailable = typeof document !== 'undefined' && 'pointerLockElement' in document;
  let boundaryToastCooldown = 0;
  const charPortraits = getStaticCharacterPortraits();

  // Touch joystick & camera drag state
  const joyState = { pointerId: null, originX: 0, originY: 0, dx: 0, dy: 0 };
  const dragCam = { pointerId: null, lastX: 0, lastY: 0 };

  function clearMovementInputs() {
    keysDown.clear();
    joyState.pointerId = null;
    joyState.dx = 0;
    joyState.dy = 0;
    dragCam.pointerId = null;
    const knob = root.querySelector('[data-mg-joy-knob]');
    if (knob) knob.style.transform = 'translate3d(0, 0, 0)';
    root.querySelector('[data-mg-canvas]')?.classList.remove('is-orbiting');
    if (controller) {
      controller.moveInput.x = 0;
      controller.moveInput.z = 0;
      controller.moveInput.sprint = false;
      controller.moveInput.jumpHeld = false;
    }
  }

  function isUiOpen() {
    return Boolean(activeModal || menuOpen || pauseOpen || photoMode || cutscene.isPlaying() || controller?.isShowcaseMode?.());
  }

  function isPlayState() {
    return active && !isUiOpen();
  }

  function isTouchDevice() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches;
  }

  function blurHudFocus() {
    const activeEl = document.activeElement;
    if (!activeEl || activeEl === document.body) return;
    const tag = activeEl.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl.isContentEditable) return;
    activeEl.blur?.();
  }

  function releasePointerLock() {
    if (!document.pointerLockElement) return;
    try {
      document.exitPointerLock?.();
    } catch (error) {
      console.warn('[minigame] Gagal melepas pointer lock', error);
    }
  }

  function requestPointerLock() {
    const canvas = root.querySelector('[data-mg-canvas]');
    if (!canvas || !pointerLockAvailable || isTouchDevice() || !isPlayState() || loading3D || !controller) return;
    if (document.pointerLockElement === canvas) return;
    if (typeof canvas.requestPointerLock !== 'function') {
      pointerLockAvailable = false;
      syncHudDynamicParts();
      return;
    }
    try {
      const result = canvas.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        result.catch(error => {
          console.warn('[minigame] Pointer lock ditolak, klik dunia untuk mengunci kamera.', error);
          syncHudDynamicParts();
        });
      }
    } catch (error) {
      console.warn('[minigame] Pointer lock ditolak, klik dunia untuk mengunci kamera.', error);
      syncHudDynamicParts();
    }
  }

  function onPointerLockChange() {
    const canvas = root.querySelector('[data-mg-canvas]');
    const locked = Boolean(canvas && document.pointerLockElement === canvas);
    if (locked) {
      pointerLockManualRelease = false;
      lockAcquiredAt = performance.now();
      clearMovementInputs();
      blurHudFocus();
      syncHudDynamicParts();
      return;
    }
    if (pointerLockManualRelease) {
      pointerLockManualRelease = false;
      syncHudDynamicParts();
      return;
    }
    if (active && !isUiOpen()) {
      lockLostAt = performance.now();
      openPause('main');
      return;
    }
    syncHudDynamicParts();
  }

  function onPointerLockError() {
    syncHudDynamicParts();
  }

  function onMouseMove(event) {
    if (!controller || !isPlayState()) return;
    const canvas = root.querySelector('[data-mg-canvas]');
    if (!canvas || document.pointerLockElement !== canvas) return;
    const dx = Number(event.movementX) || 0;
    const dy = Number(event.movementY) || 0;
    if (performance.now() - lockAcquiredAt < 90 && Math.abs(dx) > 180) return;
    controller.orbitBy(-dx * 0.0065, dy * 0.004);
  }

  function openPause(view = 'main') {
    clearMovementInputs();
    setCharacterShowcase(false);
    activeModal = null;
    menuOpen = false;
    ambienceOpen = false;
    pauseOpen = true;
    pauseView = view;
    controller?.setLocked(true);
    releasePointerLock();
    renderModalLayer();
    renderHudOverlay();
  }

  function ensureCharacterPortraits() {
    // Portraits are pre-rendered static PNGs loaded immediately without GPU stalls.
  }

  function setCharacterShowcase(flag) {
    const isOn = Boolean(flag);
    const hud = root.querySelector('[data-mg-hud]');
    const touchBox = root.querySelector('[data-mg-touch]');
    if (isOn) {
      clearMovementInputs();
      const wide = window.innerWidth > 900;
      controller?.setShowcaseMode?.(true, { offsetRight: wide ? 0.72 : 0, offsetY: wide ? 0 : -0.38 });
      if (hud) hud.hidden = true;
      if (touchBox) touchBox.hidden = true;
      ensureCharacterPortraits();
    } else {
      if (controller?.isShowcaseMode?.()) {
        controller.setShowcaseMode(false);
        avatar?.setPose?.('normal');
      }
      if (hud && !webglFailed) hud.hidden = false;
      if (touchBox && !photoMode && !webglFailed) touchBox.hidden = false;
    }
  }

  function getStore() {
    const uid = getUserId();
    if (!storeCache || storeCacheUid !== uid) {
      storeCacheUid = uid;
      storeCache = loadMinigameState(uid);
    }
    return storeCache;
  }

  function persistStore(next) {
    const uid = getUserId();
    storeCacheUid = uid;
    storeCache = saveMinigameState(uid, next);
    return storeCache;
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
    const toastSlot = root.querySelector('[data-mg-toast-slot]');
    if (toastSlot) {
      toastSlot.innerHTML = msg ? `<div class="mg-toast" role="status" aria-live="polite">${escapeHtml(msg)}</div>` : '';
    } else {
      renderHudOverlay();
    }
    toastTimer = window.setTimeout(() => {
      toastText = '';
      const el = root.querySelector('[data-mg-toast-slot]');
      if (el) el.innerHTML = '';
    }, durationMs);
  }

  function ensureDetectiveCase() {
    if (!detectiveCase) detectiveCase = buildDetectiveCase(detectiveCaseSeed, getCatalog(), detectiveDifficulty);
    return detectiveCase;
  }

  function checkAndQueueSealCutscenes(nextStore) {
    const unlocked = checkFestivalSealUnlocks(nextStore);
    const newlyLit = [];
    let changed = false;
    nextStore.festivalSeals = nextStore.festivalSeals || {};
    nextStore.collectedLetters = Array.isArray(nextStore.collectedLetters) ? nextStore.collectedLetters : [];
    for (const id of FESTIVAL_SEAL_IDS) {
      if (unlocked[id] && !nextStore.festivalSeals[id]?.lit) {
        nextStore.festivalSeals[id] = { lit: true, stars: nextStore.festivalSeals[id]?.stars || 1 };
        if (!nextStore.collectedLetters.includes(id)) nextStore.collectedLetters.push(id);
        newlyLit.push(`seal-${id}`);
        changed = true;
      }
    }
    if (!changed) return;
    const { litCount } = countLitSeals(nextStore);
    if (litCount >= 3 && !nextStore.festivalMidTwistSeen) newlyLit.push('mid-twist');
    if (litCount >= 5 && !nextStore.festivalFinaleSeen) newlyLit.push('finale');
    persistStore(nextStore);
    if (active && world && !cutscene.isPlaying() && !activeModal) {
      const [first, ...rest] = newlyLit;
      pendingStoryQueue.push(...rest);
      if (first) void cutscene.play(first);
    } else {
      pendingStoryQueue.push(...newlyLit);
    }
  }

  function awardXp(gameKey, { score = 0, ratio = 1, xpGain = 20, title = 'Mini-Game', badgeItem = null }) {
    const uid = getUserId();
    const next = recordMinigameResult(uid, { gameKey, score, ratio, xpGain, badgeItem });
    storeCacheUid = uid;
    storeCache = next;
    onXpEarned?.({ gameKey, title, xp: xpGain });
    checkAndQueueSealCutscenes(next);
    return next;
  }

  function renderShell() {
    root.innerHTML = `
      <div class="mg-stage" data-mg-stage>
        <canvas class="mg-canvas" data-mg-canvas aria-label="Dunia 3D Third-Person Pulau Festival Asia"></canvas>
        <div class="mg-loading" data-mg-loading role="status" aria-live="polite">
          <img class="mg-loading-bg" src="/landing/media/minigame/world/festival-loading-bg.webp" width="1280" height="720" alt="" fetchpriority="high">
          <div class="mg-loading-scrim" aria-hidden="true"></div>
          <div class="mg-loading-ui">
            <div class="mg-loading-top">
              <button type="button" class="mg-round-hud-btn mg-loading-back" data-mg-exit aria-label="Kembali ke dashboard" title="Kembali">
                ${SVG_BACK}
              </button>
              <span class="mg-loading-folio">Sapa Asia · 5 Pulau Budaya</span>
            </div>
            <div class="mg-loading-bottom">
              <div class="mg-loading-copy">
                <h2 class="mg-loading-mark">Pulau <em>Festival</em></h2>
                <p class="mg-loading-tip" data-mg-load-tip>Tips: ${escapeHtml(LOADING_TIPS[0])}</p>
              </div>
              <div class="mg-loading-progress">
                <div class="mg-load-meta">
                  <span class="mg-load-stage" data-mg-load-stage>Menyiapkan pulau dan karakter 3D...</span>
                  <strong data-mg-load-pct>0%</strong>
                </div>
                <div class="mg-load-bar" role="progressbar" aria-label="Kemajuan memuat dunia 3D" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-mg-load-bar>
                  <div class="mg-load-fill" data-mg-load-fill style="width: 0%"></div>
                </div>
                <span class="mg-load-count" data-mg-load-count>0 / ${MINIGAME_PRELOAD_LIST.length} aset 3D</span>
              </div>
            </div>
          </div>
        </div>
        <div class="mg-ctx-lost" data-mg-ctx-lost hidden role="alert">
          <div class="mg-loading-card mg-loading-card--state">
            <span class="mg-loading-sub">Pemulihan GPU WebGL</span>
            <h2>Konteks 3D terputus sementara</h2>
            <p class="mg-load-stage">Driver grafis perangkat mereset sesi WebGL. Klik tombol di bawah untuk memulihkan dunia 3D tanpa kehilangan progres.</p>
            <button type="button" class="mg-btn mg-btn--primary" data-mg-retry-3d>Pulihkan Pulau 3D</button>
          </div>
        </div>
        <div class="mg-fallback" data-mg-fallback hidden></div>
        <div class="mg-hud" data-mg-hud hidden></div>
        <div class="mg-minimap-box" data-mg-minimap-box hidden>
          <div class="mg-minimap-dial">
            <canvas class="mg-minimap-canvas" data-mg-minimap width="168" height="168" aria-label="Minimap kompas kepulauan: chevron terang menandai posisi kamu, pin amber menandai tujuan"></canvas>
          </div>
          <button type="button" class="mg-minimap-mapbtn" data-mg-minimap-open aria-label="Buka peta lengkap dan pasang tujuan (M)" title="Buka peta lengkap (M)"><kbd>M</kbd></button>
        </div>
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
          <div class="mg-cloud-backdrop" data-mg-cloud-backdrop></div>
          <div class="mg-cloud-field mg-cloud-field--back" data-mg-cloud-back aria-hidden="true"></div>
          <div class="mg-cloud-center" data-mg-cloud-loader>
            <div class="mg-cloud-wordmark">
              ${SVG_SAPA_MARK}
              <span>Sapa Asia</span>
            </div>
            <span class="mg-cloud-kicker" data-mg-cloud-kicker>Sedang · Bayangan 1K</span>
            <strong class="mg-cloud-title" data-mg-cloud-title>Menerapkan Pengaturan Grafis...</strong>
            <span class="mg-cloud-sub" data-mg-cloud-sub>Menyesuaikan resolusi, bayangan dan jarak pandang</span>
            <div class="mg-cloud-bar" role="progressbar" aria-label="Kemajuan menerapkan grafis" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-mg-cloud-bar>
              <div class="mg-cloud-bar-fill" data-mg-cloud-fill style="width: 0%"></div>
            </div>
          </div>
          <div class="mg-cloud-nara" data-mg-cloud-nara aria-hidden="true">
            <img src="/landing/media/nara-wave.webp" alt="" width="560" height="536">
          </div>
          <div class="mg-cloud-field mg-cloud-field--front" data-mg-cloud-front aria-hidden="true"></div>
        </div>
      </div>
    `;
  }

  function updateLoadingUi({ percent = 0, loaded = 0, total = MINIGAME_PRELOAD_LIST.length, stage = 'Memuat aset 3D...' } = {}) {
    const pct = Math.max(0, Math.min(100, Math.round(percent)));
    const fill = root.querySelector('[data-mg-load-fill]');
    const barEl = root.querySelector('[data-mg-load-bar]');
    const pctEl = root.querySelector('[data-mg-load-pct]');
    const countEl = root.querySelector('[data-mg-load-count]');
    const stageEl = root.querySelector('[data-mg-load-stage]');
    if (fill) fill.style.width = `${pct}%`;
    if (barEl) barEl.setAttribute('aria-valuenow', String(pct));
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (countEl) countEl.textContent = `${loaded} / ${total} aset 3D`;
    if (stageEl && stage) stageEl.textContent = stage;
  }

  async function finishLoadingOverlay(loading) {
    if (!loading) return;
    if (reducedMotion.matches) {
      loading.classList.remove('is-done');
      loading.hidden = true;
      return;
    }
    loading.classList.add('is-done');
    await new Promise(resolve => window.setTimeout(resolve, 500));
    loading.classList.remove('is-done');
    loading.hidden = true;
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
          <p>Perangkat ini sedang tidak menjalankan WebGL 3D. Kamu tetap bisa langsung memainkan seluruh 6 mini-game di bawah ini.</p>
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
            <span>Racik 12 hidangan khas Asia sesuai resep dan etiket lokal.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="shop">
            <strong>03 · Kios Suvenir &amp; Mata Uang</strong>
            <span>Hitung harga &amp; kembalian 24 mata uang Asia di nampan kasir lokal.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="artifacts">
            <strong>04 · Buku Koleksi 15 Artefak</strong>
            <span>Klaim dan pelajari 15 artefak budaya dari 5 kawasan Asia.</span>
          </button>
          <button type="button" class="mg-fb-card" data-mg-open-fallback="tea">
            <strong>05 · Upacara Seduh Teh &amp; Aksara</strong>
            <span>Seduh 5 tradisi teh Asia dan cocokkan aksara lokalnya.</span>
          </button>
        </div>
        <button type="button" class="mg-btn mg-btn--ghost" data-mg-retry-3d>Coba Muat 3D Lagi</button>
      </div>
    `;
  }

  function computeRadarLabel() {
    if (activeCourier && controller) {
      const dist = Math.max(1, Math.round(Math.hypot(activeCourier.targetX - controller.pos.x, activeCourier.targetZ - controller.pos.z)));
      const ang = Math.atan2(activeCourier.targetX - controller.pos.x, activeCourier.targetZ - controller.pos.z);
      return `Antar ${activeCourier.item}: ${dist}m · ${directionFromAngle(ang)}`;
    }
    const pin = minimap?.getPin?.();
    if (pin && controller) {
      const dist = Math.max(1, Math.round(Math.hypot(pin.x - controller.pos.x, pin.z - controller.pos.z)));
      const ang = Math.atan2(pin.x - controller.pos.x, pin.z - controller.pos.z);
      return `Tujuan: ${dist}m · ${directionFromAngle(ang)}`;
    }
    const activeQ = getActiveQuest(getStore());
    if (activeQ && !activeQ.claimed && controller) {
      const dist = Math.max(1, Math.round(Math.hypot(activeQ.targetX - controller.pos.x, activeQ.targetZ - controller.pos.z)));
      const ang = Math.atan2(activeQ.targetX - controller.pos.x, activeQ.targetZ - controller.pos.z);
      return `${dist}m · ${directionFromAngle(ang)}`;
    }
    const radar = world && controller ? world.findNearestArtifact(controller.pos.x, controller.pos.z) : null;
    return radar
      ? `Artefak terdekat: ${Math.max(1, Math.round(radar.dist))}m · ${directionFromAngle(radar.angle)}`
      : `Semua ${TOTAL_ARTIFACTS} artefak terkumpul`;
  }

  function buildPromptHtml() {
    if (activeModal || menuOpen || photoMode) return '';
    if (controller?.isCatapultFlight?.()) {
      return `
        <div class="mg-interact-pill mg-interact-pill--flight">
          <kbd>Spasi</kbd>
          <span>Terbang Katapel! <strong>Tahan SPASI</strong> untuk meluncur jauh antar pulau</span>
        </div>
      `;
    }
    if (controller?.isSeated?.()) {
      const seat = controller.getCurrentSeat?.();
      return `
        <button type="button" class="mg-interact-pill" data-mg-stand-up>
          <kbd>E</kbd>
          <span>Berdiri dari <strong>${escapeHtml(seat?.label || 'Kursi')}</strong> · atau tekan WASD</span>
        </button>
      `;
    }
    if (!nearestItem || pauseOpen) {
      if (controller?.isSwimming?.()) {
        return `
          <div class="mg-interact-pill mg-interact-pill--swim">
            <kbd>WASD</kbd>
            <span>Berenang di perairan pulau · <strong>Shift</strong> renang cepat · <strong>Spasi</strong> loncat air</span>
          </div>
        `;
      }
      return '';
    }
    return `
      <button type="button" class="mg-interact-pill" data-mg-interact>
        <kbd>E</kbd>
        <span>${escapeHtml(interactVerbFor(nearestItem))} · <strong>${escapeHtml(nearestItem.label)}</strong></span>
      </button>
    `;
  }

  function resolveActiveTarget() {
    if (activeCourier) return { x: activeCourier.targetX, z: activeCourier.targetZ, label: activeCourier.item };
    const pin = minimap?.getPin?.();
    if (pin) return { x: pin.x, z: pin.z, label: 'Tujuan' };
    const activeQ = getActiveQuest(getStore());
    if (activeQ && !activeQ.claimed) return { x: activeQ.targetX, z: activeQ.targetZ, label: activeQ.chapter };
    return null;
  }

  function computeShortDistLabel() {
    if (!controller) return '';
    const target = resolveActiveTarget();
    if (!target) return '';
    const dist = Math.max(1, Math.round(Math.hypot(target.x - controller.pos.x, target.z - controller.pos.z)));
    const ang = Math.atan2(target.x - controller.pos.x, target.z - controller.pos.z);
    return `${dist}m ${directionShortFromAngle(ang)}`;
  }

  function syncCompassUi(force = false) {
    const track = root.querySelector('[data-mg-compass-track]');
    const pinEl = root.querySelector('[data-mg-compass-pin]');
    const distEl = root.querySelector('[data-mg-compass-dist]');
    const edgeDistEl = root.querySelector('[data-mg-edge-dist]');
    if (!track && !distEl && !edgeDistEl) return;
    const camYaw = controller?.camState?.yaw ?? 0;
    const target = resolveActiveTarget();
    const targetKey = target ? `${Math.round(target.x)},${Math.round(target.z)}` : '';
    const posKey = controller ? `${Math.round(controller.pos.x)},${Math.round(controller.pos.z)}` : '';
    const sig = `${targetKey}|${posKey}`;
    if (!force && Number.isFinite(lastCompassYaw) && Math.abs(camYaw - lastCompassYaw) < 0.008 && sig === lastCompassSig) return;
    lastCompassYaw = camYaw;
    lastCompassSig = sig;
    const cs = computeCompassState({ camYaw, playerPos: controller?.pos || null, target, widthPx: COMPASS_WIDTH_PX });
    if (track) track.style.transform = `translate3d(${cs.tapeOffsetPx.toFixed(1)}px, 0, 0)`;
    if (pinEl) {
      pinEl.hidden = !cs.hasTarget;
      if (cs.hasTarget) {
        pinEl.style.left = `${cs.pinX.toFixed(1)}px`;
        pinEl.classList.toggle('is-clamped', cs.clamped);
      }
    }
    const distText = cs.hasTarget ? `${cs.dist}m` : '';
    if (distEl) {
      distEl.hidden = !distText;
      if (distEl.textContent !== distText) distEl.textContent = distText;
    }
    const shortText = cs.hasTarget ? `${cs.dist}m ${cs.dirShort}` : '';
    if (edgeDistEl) {
      edgeDistEl.hidden = !shortText;
      if (edgeDistEl.textContent !== shortText) edgeDistEl.textContent = shortText;
    }
  }

  function objectiveSig(st) {
    const quests = computeQuestStates(st);
    const activeQ = getActiveQuest(st);
    const allClaimed = quests.length > 0 && quests.every(q => q.claimed);
    return `${allClaimed ? 'done' : (activeQ?.id || 'none')}|${activeQ?.current ?? 0}|${activeQ?.target ?? 0}|${activeQ?.claimed ? 1 : 0}|${currentZone}`;
  }

  function buildObjectiveBodyHtml(st) {
    const quests = computeQuestStates(st);
    const allClaimed = quests.length > 0 && quests.every(q => q.claimed);
    const activeQ = getActiveQuest(st);
    if (allClaimed || !activeQ) {
      return `
        <p class="mg-objective-text">Semua bab selesai.</p>
        <button type="button" class="mg-objective-link" data-mg-open-tasks>Rangkuman Tugas</button>
      `;
    }
    const curVal = Math.max(0, Number(activeQ.current) || 0);
    const targetVal = Math.max(1, Number(activeQ.target) || 1);
    const pct = Math.min(100, Math.round((curVal / targetVal) * 100));
    const status = activeQ.claimed ? 'Selesai' : `${curVal}/${targetVal}`;
    return `
      <strong class="mg-objective-title">${escapeHtml(activeQ.title)}</strong>
      <div class="mg-objective-meter" role="progressbar" aria-label="Progres ${escapeHtml(activeQ.chapter)}" aria-valuemin="0" aria-valuemax="${targetVal}" aria-valuenow="${curVal}">
        <span style="width:${pct}%"></span>
      </div>
      <div class="mg-objective-foot">
        <span class="mg-objective-radar" data-mg-radar-text>${escapeHtml(computeRadarLabel())}</span>
        <span class="mg-objective-progress">${escapeHtml(status)}</span>
      </div>
    `;
  }

  function toggleObjectivePanel(force = null) {
    objectiveOpen = typeof force === 'boolean' ? force : !objectiveOpen;
    const panel = root.querySelector('[data-mg-objective-panel]');
    const edge = root.querySelector('.mg-objective-edge');
    const collapse = root.querySelector('.mg-objective-collapse');
    if (panel) panel.hidden = !objectiveOpen;
    if (edge) {
      edge.hidden = objectiveOpen;
      edge.setAttribute('aria-expanded', objectiveOpen ? 'true' : 'false');
    }
    if (collapse) collapse.setAttribute('aria-expanded', objectiveOpen ? 'true' : 'false');
    const activeEl = document.activeElement;
    if (!objectiveOpen && activeEl && panel?.contains(activeEl)) edge?.focus();
    else if (objectiveOpen && activeEl === edge) collapse?.focus();
  }

  function buildLiveBadgesHtml() {
    const parts = [];
    if (lanternTrialActive) {
      parts.push(`<span class="mg-chip mg-chip--trial">Mode Festival: ${lanternTrialSeconds.toFixed(1)}d</span>`);
    }
    if (sparkComboLive > 0) {
      parts.push(`<span class="mg-chip mg-chip--spark">Spark Kombo: ${sparkComboLive}/10</span>`);
    }
    if (activeCourier) {
      parts.push(`<span class="mg-chip mg-chip--courier">Kurir: ${escapeHtml(activeCourier.item)}</span>`);
    }
    return parts.join('');
  }

  function syncHudDynamicParts() {
    if (photoMode || webglFailed) return;
    const objBody = root.querySelector('[data-mg-objective-body]');
    if (objBody) {
      const st = getStore();
      const sig = objectiveSig(st);
      if (objBody.dataset.sig !== sig) {
        objBody.dataset.sig = sig;
        objBody.innerHTML = buildObjectiveBodyHtml(st);
        const chapterEl = root.querySelector('[data-mg-obj-chapter]');
        if (chapterEl) {
          const qs = computeQuestStates(st);
          const aq = getActiveQuest(st);
          chapterEl.textContent = qs.length > 0 && qs.every(q => q.claimed) ? 'Selesai' : (aq?.chapter || 'Misi');
        }
        const zoneEl = root.querySelector('[data-mg-zone-name]');
        if (zoneEl) {
          zoneEl.textContent = currentZone;
          zoneEl.setAttribute('title', currentZone);
        }
        const mobZoneEl = root.querySelector('[data-mg-zone-name-mob]');
        if (mobZoneEl) mobZoneEl.textContent = currentZone;
      }
    }

    const radarEl = root.querySelector('[data-mg-radar-text]');
    const nextRadar = computeRadarLabel();
    if (radarEl && radarEl.textContent !== nextRadar) radarEl.textContent = nextRadar;

    syncCompassUi(false);

    const lockedNow = Boolean(document.pointerLockElement);
    const stageEl = root.querySelector('[data-mg-stage]');
    if (stageEl) stageEl.classList.toggle('is-pointer-locked', lockedNow);
    const showDesktopPointerHint = pointerLockAvailable && isPlayState() && !isTouchDevice() && !photoMode;
    const lockHint = root.querySelector('[data-mg-lock-hint]');
    if (lockHint) {
      lockHint.hidden = !(showDesktopPointerHint && !lockedNow);
    }

    const promptSlot = root.querySelector('[data-mg-prompt-slot]');
    if (promptSlot) {
      const seatedSeat = controller?.isSeated?.() ? controller.getCurrentSeat?.() : null;
      const isFlight = Boolean(controller?.isCatapultFlight?.());
      const isSwim = Boolean(controller?.isSwimming?.());
      const nextKey = activeModal || menuOpen
        ? ''
        : (isFlight
          ? 'flight'
          : (seatedSeat
            ? `seated:${seatedSeat.id}`
            : (nearestItem && !pauseOpen ? nearestItem.id : (isSwim ? 'swim' : ''))));
      if (promptSlot.dataset.itemKey !== nextKey) {
        promptSlot.dataset.itemKey = nextKey;
        promptSlot.innerHTML = buildPromptHtml();
      }
    }
  }

  function syncCanvasFilter() {
    const canvas = root.querySelector('[data-mg-canvas]');
    if (!canvas) return;
    const store = getStore();
    canvas.style.filter = photoMode ? (PHOTO_FILTERS[store.photoFilter]?.css || 'none') : 'none';
  }

  function renderHudOverlay() {
    const hud = root.querySelector('[data-mg-hud]');
    const mapBox = root.querySelector('[data-mg-minimap-box]');
    if (!hud || webglFailed) return;
    if ((pauseOpen && pauseView === 'character') || menuOpen) {
      hud.hidden = true;
      if (mapBox) mapBox.hidden = true;
      return;
    }
    hud.hidden = false;
    const store = getStore();
    if (mapBox) mapBox.hidden = photoMode || Boolean(activeModal) || menuOpen || pauseOpen;
    syncCanvasFilter();

    if (photoMode) {
      const curPose = avatar?.getPose?.() || 'normal';
      hud.innerHTML = `
        <div class="mg-photo-bar mg-photo-bar--v2">
          <div class="mg-photo-group" role="group" aria-label="Suasana waktu mode foto">
            ${['pagi', 'senja', 'malam'].map(m => `
              <button type="button" class="mg-sky-btn ${store.skyMood === m ? 'is-active' : ''}" data-mg-sky="${m}">
                ${m === 'pagi' ? 'Pagi' : m === 'senja' ? 'Senja' : 'Malam'}
              </button>
            `).join('')}
          </div>
          <div class="mg-photo-group" role="group" aria-label="Pose karakter">
            ${[['normal', 'Berdiri'], ['wave', 'Melambai'], ['sit', 'Duduk'], ['lantern', 'Lentera']].map(([id, lbl]) => `
              <button type="button" class="mg-sky-btn ${curPose === id ? 'is-active' : ''}" data-mg-photo-pose="${id}">${lbl}</button>
            `).join('')}
          </div>
          <div class="mg-photo-group" role="group" aria-label="Filter warna kartu pos">
            ${Object.values(PHOTO_FILTERS).map(f => `
              <button type="button" class="mg-sky-btn ${store.photoFilter === f.id ? 'is-active' : ''}" data-mg-photo-filter="${f.id}">${escapeHtml(f.label)}</button>
            `).join('')}
          </div>
          <button type="button" class="mg-photo-btn ${photoPostcardFrame ? 'is-on' : ''}" data-mg-photo-frame aria-pressed="${photoPostcardFrame ? 'true' : 'false'}">
            <span>Bingkai: ${photoPostcardFrame ? 'ON' : 'OFF'}</span>
          </button>
          <button type="button" class="mg-photo-btn mg-photo-btn--primary" data-mg-snap-photo>
            ${SVG_CAMERA}
            <span>Simpan Kartu Pos PNG</span>
          </button>
          <button type="button" class="mg-photo-btn" data-mg-exit-photo>
            <span>Keluar</span>
            <kbd>Esc</kbd>
          </button>
        </div>
      `;
      return;
    }

    const readyQuestCount = computeQuestStates(store).filter(q => q.complete && !q.claimed).length
      + computeAchievementStates(store).filter(a => a.unlocked && !a.claimed).length;
    const allQuests = computeQuestStates(store);
    const activeObj = getActiveQuest(store);
    const objHeadText = allQuests.length > 0 && allQuests.every(q => q.claimed)
      ? 'Selesai'
      : (activeObj?.chapter || 'Misi');
    const shortDist = computeShortDistLabel();
    const weatherLbl = WEATHER_THEMES[store.weatherMode]?.label || 'Berawan';
    const skyLbl = store.skyMood === 'senja' ? 'Senja' : (store.skyMood === 'malam' ? 'Malam' : 'Pagi');
    const snowDisabled = store.weatherMode === 'cerah';

    hud.innerHTML = `
      <div class="mg-hud-scrim" aria-hidden="true"></div>
      <div class="mg-hud-top">
        <div class="mg-hud-left">
          <div class="mg-hud-round-stack" role="toolbar" aria-label="Kontrol cepat Pulau Festival">
            <button type="button" class="mg-round-hud-btn mg-round-hud-btn--wide" data-mg-open-pause aria-label="Buka Pengaturan (Esc)" title="Pengaturan (Esc)">
              ${SVG_GEAR}
              <kbd class="mg-round-kbd" aria-hidden="true">Esc</kbd>
            </button>
            <span class="mg-rail-sep" aria-hidden="true"></span>
            <button type="button" class="mg-round-hud-btn mg-round-hud-btn--text" data-mg-open-chars aria-label="Ganti karakter dan aksesori 3D (G)" title="Ganti Karakter (G)">
              ${SVG_USER}
              <span class="mg-char-btn-txt">Ganti Karakter</span>
              <span class="mg-char-btn-short">Karakter</span>
              <kbd class="mg-round-kbd" aria-hidden="true">G</kbd>
            </button>
          </div>
          <div class="mg-mobile-zone" data-mg-mobile-zone>
            <span data-mg-zone-name-mob>${escapeHtml(currentZone)}</span>
          </div>
        </div>

        <div class="mg-compass" aria-hidden="true">
          <div class="mg-compass-window">
            <div class="mg-compass-track" data-mg-compass-track>${COMPASS_TICKS_HTML}</div>
            <span class="mg-compass-center"></span>
            <span class="mg-compass-pin" data-mg-compass-pin hidden></span>
          </div>
          <div class="mg-compass-meta">
            <span class="mg-compass-zone" data-mg-zone-name title="${escapeHtml(currentZone)}">${escapeHtml(currentZone)}</span>
            <span class="mg-compass-dist" data-mg-compass-dist hidden></span>
          </div>
        </div>

        <div class="mg-hud-dock" role="toolbar" aria-label="Suasana dan Tugas Pulau Festival">
          <div class="mg-ambience-wrap">
            <button type="button" class="mg-dock-btn ${ambienceOpen ? 'is-open' : ''}" data-mg-toggle-ambience aria-expanded="${ambienceOpen ? 'true' : 'false'}" aria-label="Atur suasana awan, waktu, dan salju">
              ${SVG_AMBIENCE}
              <span class="mg-dock-val mg-dock-val--full">${escapeHtml(weatherLbl)}, ${skyLbl}</span>
              <span class="mg-dock-val mg-dock-val--short">${skyLbl}</span>
              ${SVG_CHEVRON}
            </button>
            ${ambienceOpen ? `
              <div class="mg-ambience-pop" role="dialog" aria-label="Suasana awan, waktu, dan salju">
                <div class="mg-amb-row">
                  <span class="mg-amb-lbl">Awan</span>
                  <div class="mg-amb-seg" role="group" aria-label="Pilih lapisan awan">
                    ${Object.values(WEATHER_THEMES).map(w => `
                      <button type="button" class="mg-amb-opt ${store.weatherMode === w.id ? 'is-active' : ''}" data-mg-weather="${w.id}">
                        ${escapeHtml(w.label)}
                      </button>
                    `).join('')}
                  </div>
                </div>
                <div class="mg-amb-row">
                  <span class="mg-amb-lbl">Waktu</span>
                  <div class="mg-amb-seg" role="group" aria-label="Pilih waktu">
                    ${['pagi', 'senja', 'malam'].map(m => `
                      <button type="button" class="mg-amb-opt ${store.skyMood === m ? 'is-active' : ''}" data-mg-sky="${m}">
                        ${m === 'pagi' ? 'Pagi' : m === 'senja' ? 'Senja' : 'Malam'}
                      </button>
                    `).join('')}
                  </div>
                </div>
                <div class="mg-amb-row">
                  <span class="mg-amb-lbl">Salju</span>
                  <button type="button" class="mg-amb-opt mg-amb-opt--solo ${store.snowEnabled && !snowDisabled ? 'is-active' : ''}" data-mg-snow-toggle aria-pressed="${store.snowEnabled ? 'true' : 'false'}" ${snowDisabled ? 'disabled' : ''}>
                    ${store.snowEnabled ? 'Aktif' : 'Mati'}
                  </button>
                  ${snowDisabled ? '<span class="mg-amb-note">Tersedia saat Berawan</span>' : ''}
                </div>
              </div>
            ` : ''}
          </div>

          <span class="mg-dock-sep" aria-hidden="true"></span>

          <button type="button" class="mg-dock-btn ${readyQuestCount > 0 ? 'is-alert' : ''}" data-mg-open-tasks aria-label="Buka Tugas dan Prestasi">
            ${SVG_TASKS}
            <span>Tugas</span>
            ${readyQuestCount > 0 ? `<em class="mg-dock-badge">${readyQuestCount}</em>` : '<kbd>T</kbd>'}
          </button>
        </div>
      </div>

      <div class="mg-toast-slot" data-mg-toast-slot>
        ${toastText ? `<div class="mg-toast" role="status" aria-live="polite">${escapeHtml(toastText)}</div>` : ''}
      </div>

      <div class="mg-hud-bottom">
        <div class="mg-hud-obj-slot">
          <div class="mg-objective-panel" data-mg-objective-panel ${objectiveOpen ? '' : 'hidden'}>
            <div class="mg-objective-head">
              <span class="mg-objective-label">${SVG_COMPASS}<span data-mg-obj-chapter>${escapeHtml(objHeadText)}</span></span>
              <button type="button" class="mg-objective-collapse" data-mg-toggle-objective aria-expanded="${objectiveOpen ? 'true' : 'false'}" aria-controls="mg-objective-body" aria-label="Tutup panel objektif">
                ${SVG_CHEVRON}
              </button>
            </div>
            <div class="mg-objective-body" id="mg-objective-body" data-mg-objective-body data-sig="${escapeHtml(objectiveSig(store))}">
              ${buildObjectiveBodyHtml(store)}
            </div>
          </div>
          <button type="button" class="mg-objective-edge" data-mg-toggle-objective aria-expanded="false" aria-controls="mg-objective-body" aria-label="Buka panel objektif (Tab)" ${objectiveOpen ? 'hidden' : ''}>
            ${SVG_COMPASS}
            <span class="mg-edge-txt">Misi</span>
            <span class="mg-edge-dist" data-mg-edge-dist ${shortDist ? '' : 'hidden'}>${escapeHtml(shortDist)}</span>
            <kbd>Tab</kbd>
          </button>
        </div>

        <div class="mg-hud-center-foot">
          <div class="mg-prompt-slot" data-mg-prompt-slot data-item-key="${nearestItem && !activeModal && !menuOpen && !pauseOpen ? escapeHtml(nearestItem.id) : ''}">
            ${buildPromptHtml()}
          </div>
          <div class="mg-lock-hint" data-mg-lock-hint hidden>Klik layar untuk putar kamera · Alt buka kursor</div>
        </div>

        <div class="mg-hud-map-spacer" aria-hidden="true"></div>
      </div>
    `;
    syncCompassUi(true);
    syncHudDynamicParts();
  }

  function interactVerbFor(item) {
    if (item.kind === 'catapult') return 'Luncurkan';
    if (item.kind === 'seat') return 'Duduk di';
    if (item.kind === 'lantern') return item.isLit() ? 'Lihat Lentera' : 'Nyalakan';
    if (item.kind === 'kitchen') return 'Masuk Kedai';
    if (item.kind === 'shop') return 'Buka Kasir';
    if (item.kind === 'tea') return item.id?.startsWith('npc-') ? 'Bicara' : 'Upacara Teh';
    if (item.kind === 'telescope') return item.id?.startsWith('npc-') ? 'Bicara' : 'Intip Teleskop';
    if (item.kind === 'courier') return item.id?.startsWith('npc-') ? 'Bicara' : 'Misi Kurir';
    if (item.kind === 'daily-board') return 'Buka Museum & Misi';
    if (item.kind === 'spark-guide') return item.id?.startsWith('npc-') ? 'Bicara' : 'Mulai Spark Run';
    if (item.kind === 'npc') return 'Bicara';
    if (item.kind === 'artifact') return 'Ambil';
    if (item.kind === 'toybox') return 'Mainkan';
    return 'Interaksi';
  }

  function openModal(modalData, cameraOverride = null) {
    setCharacterShowcase(false);
    clearMovementInputs();
    ambienceOpen = false;
    mapSelectedPoi = null;
    mapFastTravelOpen = false;
    activeModal = modalData;
    menuOpen = false;
    pauseOpen = false;
    releasePointerLock();
    controller?.setLocked(true);
    if (cameraOverride) controller?.setCameraOverride(cameraOverride);
    try {
      renderModalLayer();
      renderHudOverlay();
    } catch (err) {
      console.error('[minigame] Gagal membuka dialog interaksi', err);
      activeModal = null;
      controller?.setLocked(false);
      controller?.setCameraOverride(null);
      if (avatar?.root) avatar.root.visible = true;
      renderModalLayer();
      renderHudOverlay();
      showToast('Dialog gagal dibuka. Silakan coba lagi.', 3200);
    }
  }

  function openExitConfirm(trigger = null) {
    exitTriggerEl = trigger || document.activeElement;
    openModal({ type: 'confirm-exit' });
    root.querySelector('[data-mg-confirm-stay]')?.focus();
  }

  function cancelExitConfirm({ relock = false } = {}) {
    if (activeModal?.type !== 'confirm-exit') return;
    const trigger = exitTriggerEl;
    exitTriggerEl = null;
    closeModal();
    if (trigger && trigger.isConnected) trigger.focus?.();
    else blurHudFocus();
    if (relock) requestPointerLock();
  }

  function confirmExitToDashboard() {
    exitTriggerEl = null;
    activeModal = null;
    pauseOpen = false;
    releasePointerLock();
    onExit?.();
  }

  function toggleFullMap(nextOpen = !menuOpen) {
    const opening = Boolean(nextOpen);
    setCharacterShowcase(false);
    clearMovementInputs();
    ambienceOpen = false;
    mapSelectedPoi = null;
    if (opening) {
      activeModal = null;
      mapFastTravelOpen = false;
      releasePointerLock();
      pauseOpen = false;
      menuOpen = true;
      controller?.setLocked(true);
    } else {
      menuOpen = false;
      controller?.setLocked(false);
      requestPointerLock();
    }
    renderModalLayer();
    renderHudOverlay();
  }

  function closeModal() {
    setCharacterShowcase(false);
    clearMovementInputs();
    voice.stop();
    ambienceOpen = false;
    mapSelectedPoi = null;
    mapFastTravelOpen = false;
    activeModal = null;
    menuOpen = false;
    pauseOpen = false;
    pauseView = 'main';
    pendingGraphics = null;
    controller?.setLocked(false);
    controller?.setCameraOverride(null);
    blurHudFocus();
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
    clearMovementInputs();
    releasePointerLock();
    const applyBtn = root.querySelector('[data-mg-gfx-apply]');
    if (applyBtn) {
      applyBtn.disabled = true;
      applyBtn.setAttribute('aria-busy', 'true');
    }
    const curtain = root.querySelector('[data-mg-cloud-curtain]');
    const backdrop = root.querySelector('[data-mg-cloud-backdrop]');
    const backHost = root.querySelector('[data-mg-cloud-back]');
    const frontHost = root.querySelector('[data-mg-cloud-front]');
    const center = root.querySelector('[data-mg-cloud-loader]');
    const nara = root.querySelector('[data-mg-cloud-nara]');
    const kickerEl = root.querySelector('[data-mg-cloud-kicker]');
    const fill = root.querySelector('[data-mg-cloud-fill]');
    const bar = root.querySelector('[data-mg-cloud-bar]');
    const titleEl = root.querySelector('[data-mg-cloud-title]');
    const subEl = root.querySelector('[data-mg-cloud-sub]');
    const wait = ms => new Promise(resolve => window.setTimeout(resolve, reducedMotion.matches ? Math.min(40, ms) : ms));
    const setStep = (pct, title, sub) => {
      if (fill) fill.style.width = `${pct}%`;
      if (bar) bar.setAttribute('aria-valuenow', String(pct));
      if (titleEl && title) titleEl.textContent = title;
      if (subEl && sub) subEl.textContent = sub;
    };
    const previousGfx = { ...getStore().graphics };
    let clouds = [];
    let applied = null;

    try {
      if (curtain) {
        curtain.hidden = false;
        curtain.classList.remove('is-opening', 'is-loading', 'is-closed');
        if (kickerEl) kickerEl.textContent = formatGraphicsSummary(nextGfx);
        setStep(12, 'Menerapkan Grafis', 'Menyiapkan awan dan perubahan kualitas...');
        if (!reducedMotion.matches) {
          clouds = populateTransitionClouds(backHost, frontHost);
          backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out', fill: 'forwards' });
          for (const cloud of clouds) {
            cloud.el.animate(
              [
                { transform: `translate3d(calc(-50% + ${cloud.flyPxX}px), calc(-50% + ${cloud.flyPxY}px), 0) scale(${cloud.endScale})`, opacity: 0 },
                { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: cloud.op },
              ],
              { duration: cloud.durationMs, delay: cloud.delayMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
            );
          }
          nara?.animate(
            [{ opacity: 0, transform: 'translate3d(-50%, 84px, 0) scale(0.9)' }, { opacity: 1, transform: 'translate3d(-50%, 0, 0) scale(1)' }],
            { duration: 360, delay: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
          );
          center?.animate(
            [{ opacity: 0, transform: 'translate3d(0, 18px, 0) scale(0.96)' }, { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }],
            { duration: 320, delay: 160, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
          );
        }
        curtain.classList.add('is-closed', 'is-loading');
      }
      await wait(520);
      if (!active) return;

      setStep(42, 'Menerapkan Grafis', 'Menyesuaikan resolusi, bayangan dan jarak pandang...');
      await wait(240);
      if (!active) return;

      const nextGraphics = { ...nextGfx, version: 2 };
      world?.applyGraphicsSettings(nextGraphics);
      applied = nextGraphics;
      const saved = persistStore({ ...getStore(), graphics: nextGraphics });
      pendingGraphics = { ...saved.graphics };
      if (kickerEl) kickerEl.textContent = formatGraphicsSummary(saved.graphics);
      setStep(78, 'Menyiapkan Pulau Festival', 'Merender ulang rumput 3D, bayangan dan jarak pandang...');
      await wait(220);
      if (!active) return;

      if (world && controller) {
        world.update(0.016, elapsed, controller.pos);
        world.renderer.render(world.scene, world.camera);
        await new Promise(resolve => requestAnimationFrame(resolve));
        world.renderer.render(world.scene, world.camera);
      }
      setStep(100, 'Grafis Siap', 'Membelah awan kembali ke Pulau Festival...');
      renderModalLayer();
      await wait(260);
      if (!active) return;

      if (curtain) {
        curtain.classList.remove('is-loading', 'is-closed');
        curtain.classList.add('is-opening');
        if (!reducedMotion.matches) {
          backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' });
          center?.animate(
            [{ opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }, { opacity: 0, transform: 'translate3d(0, -36px, 0) scale(1.05)' }],
            { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
          );
          nara?.animate(
            [{ opacity: 1, transform: 'translate3d(-50%, 0, 0) scale(1)' }, { opacity: 0, transform: 'translate3d(-50%, 240px, 0) scale(1.1)' }],
            { duration: 420, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
          );
          for (const cloud of clouds) {
            cloud.el.animate(
              [
                { transform: 'translate3d(-50%, -50%, 0) scale(1)', opacity: cloud.op },
                { transform: `translate3d(calc(-50% + ${cloud.flyPxX}px), calc(-50% + ${cloud.flyPxY}px), 0) scale(${cloud.endScale})`, opacity: 0 },
              ],
              { duration: cloud.durationMs, delay: cloud.delayMs, easing: 'cubic-bezier(0.42, 0, 0.2, 1)', fill: 'forwards' },
            );
          }
        }
      }
      sfx.playChime();
      await wait(560);
      const presetLabel = GRAPHICS_PRESETS[saved.graphics.preset]?.label || 'Kustom';
      showToast(`Pengaturan grafis diterapkan (${presetLabel})`, 3000);
    } catch (error) {
      console.warn('[minigame] Gagal menerapkan pengaturan grafis', error);
      if (applied) {
        try {
          world?.applyGraphicsSettings(previousGfx);
          persistStore({ ...getStore(), graphics: previousGfx });
          pendingGraphics = { ...previousGfx };
        } catch (rollbackError) {
          console.warn('[minigame] Gagal mengembalikan grafis lama', rollbackError);
        }
      }
      showToast('Pengaturan grafis gagal diterapkan. Pengaturan lama dipertahankan.', 3600);
    } finally {
      applyingGraphics = false;
      [backdrop, center, nara].forEach(el => el?.getAnimations?.().forEach(a => a.cancel()));
      backHost?.replaceChildren();
      frontHost?.replaceChildren();
      if (curtain) {
        curtain.classList.remove('is-closed', 'is-loading', 'is-opening');
        curtain.hidden = true;
      }
      renderModalLayer();
    }
  }

  function renderPauseDialog() {
    const store = getStore();
    const gfx = pendingGraphics || store.graphics;
    const isDirty = hasPendingGraphicsChanges(store.graphics, gfx);
    const mState = music.getState();
    const musicPct = Math.round(store.musicVolume * 100);
    const sfxPct = Math.round(store.sfxVolume * 100);
    const perf = world?.getPerfStats?.() || {
      fps: 60,
      visibleObjects: 0,
      culledObjects: 0,
      totalObjects: 0,
      drawCalls: 0,
      triangles: 0,
    };

    if (pauseView === 'graphics') {
      return `
        <div class="mg-pause-card mg-pause-card--wide" role="dialog" aria-label="Pengaturan Grafis Pulau 3D">
          <div class="mg-pause-subhead">
            <button type="button" class="mg-pill-back" data-mg-pause-view="main">${SVG_BACK}<span>Kembali</span></button>
            <h2>Grafis</h2>
          </div>

          <div class="mg-perf-strip" data-mg-perf-strip>
            <span><strong>${perf.fps}</strong> FPS</span>
            <span>Draw calls: <strong>${perf.drawCalls || 0}</strong></span>
            <span>Terlihat: <strong>${perf.visibleObjects}</strong></span>
            <span>Disembunyikan: <strong>${perf.culledObjects}</strong></span>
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
              ${gfx.backCull ? 'Aktif' : 'Mati'}
            </button>
          </div>

          <div class="mg-gfx-apply-bar">
            <button type="button" class="mg-order-pill" data-mg-gfx-reset ${isDirty ? '' : 'disabled'}>Batal</button>
            <button type="button" class="mg-pause-pill mg-pause-pill--primary mg-gfx-apply-btn" data-mg-gfx-apply ${isDirty ? '' : 'disabled'}>
              ${isDirty ? 'Terapkan Grafis' : 'Sudah Diterapkan'}
            </button>
          </div>
        </div>
      `;
    }

    if (pauseView === 'character') {
      const unlockedAcc = getUnlockedAccessories(store);
      const activeChar = AVATAR_CHARACTERS.find(c => c.id === store.avatarCharacter) || AVATAR_CHARACTERS[0];
      const curPose = avatar?.getPose?.() || 'normal';
      const isAccTab = charLockerTab === 'accessory';
      const svgSpinL = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 7.5A6 6 0 1 1 5 13"/><path d="M5.5 4v3.5H9"/></svg>`;
      const svgSpinR = `<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 7.5A6 6 0 1 0 15 13"/><path d="M14.5 4v3.5H11"/></svg>`;
      const svgCheck = `<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6L15.5 6.5"/></svg>`;
      return `
        <div class="mg-char-stage" role="dialog" aria-label="Pilih Karakter dan Aksesori 3D">
          <div class="mg-char-showcase">
            <div class="mg-char-top-nav">
              <button type="button" class="mg-back-btn" data-mg-close>${SVG_BACK}<span>Kembali</span></button>
            </div>
            <div class="mg-char-hero-plate">
              <span class="mg-char-origin" style="--char-accent:${escapeHtml(activeChar.accent)}">${escapeHtml(activeChar.origin || 'Pulau Festival')}</span>
              <h2>${escapeHtml(activeChar.label)}</h2>
              <div class="mg-char-stage-controls">
                <div class="mg-char-spin-group" role="group" aria-label="Putar preview 3D karakter">
                  <button type="button" class="mg-char-ctrl-btn" data-mg-char-spin="-0.68" title="Putar kiri">${svgSpinL}</button>
                  <button type="button" class="mg-char-ctrl-btn" data-mg-char-spin="reset">Depan</button>
                  <button type="button" class="mg-char-ctrl-btn" data-mg-char-spin="0.68" title="Putar kanan">${svgSpinR}</button>
                </div>
                <div class="mg-char-pose-group" role="group" aria-label="Coba pose karakter 3D">
                  ${[['normal', 'Berdiri'], ['wave', 'Lambai'], ['sit', 'Duduk'], ['lantern', 'Lentera']].map(([pid, plbl]) => `
                    <button type="button" class="mg-char-ctrl-btn ${curPose === pid ? 'is-active' : ''}" data-mg-char-pose="${pid}">${plbl}</button>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>

          <aside class="mg-char-locker" aria-label="Ganti Karakter dan Aksesori 3D">
            <div class="mg-char-locker-head">
              <h3>Ganti Karakter</h3>
              <button type="button" class="mg-close-btn" data-mg-close aria-label="Tutup">&times;</button>
            </div>

            <div class="mg-locker-tabs" role="tablist" aria-label="Bagian Karakter atau Aksesori">
              <button type="button" class="mg-locker-tab ${!isAccTab ? 'is-active' : ''}" data-mg-char-tab="character" role="tab" aria-selected="${!isAccTab ? 'true' : 'false'}">
                Karakter <span>${AVATAR_CHARACTERS.length}</span>
              </button>
              <button type="button" class="mg-locker-tab ${isAccTab ? 'is-active' : ''}" data-mg-char-tab="accessory" role="tab" aria-selected="${isAccTab ? 'true' : 'false'}">
                Aksesori <span>${unlockedAcc.length - 1}/${AVATAR_ACCESSORIES.length - 1}</span>
              </button>
            </div>

            ${!isAccTab ? `
              <div class="mg-char-portrait-grid">
                ${AVATAR_CHARACTERS.map(ch => {
                  const isSel = store.avatarCharacter === ch.id;
                  const portraitUrl = charPortraits.get(ch.id) || '';
                  const initials = ch.label.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
                  return `
                    <button type="button" class="mg-portrait-card ${isSel ? 'is-active' : ''}" style="--char-accent:${escapeHtml(ch.accent)}" data-mg-character="${escapeHtml(ch.id)}">
                      <span class="mg-portrait-frame">
                        ${portraitUrl
                          ? `<img class="mg-portrait-img" src="${portraitUrl}" alt="${escapeHtml(ch.label)}" width="120" height="120">`
                          : `<span class="mg-portrait-placeholder" aria-hidden="true">${escapeHtml(initials)}</span>`}
                        ${isSel ? `<span class="mg-portrait-check" aria-label="Dipakai">${svgCheck}</span>` : ''}
                      </span>
                      <span class="mg-portrait-info">
                        <strong>${escapeHtml(ch.label)}</strong>
                      </span>
                    </button>
                  `;
                }).join('')}
              </div>
            ` : `
              <div class="mg-acc-tile-grid">
                ${AVATAR_ACCESSORIES.map(acc => {
                  const isOpen = unlockedAcc.includes(acc.id);
                  const isEq = store.equippedAccessory === acc.id;
                  const icon = ACCESSORY_ICONS[acc.id] || ACCESSORY_ICONS.none;
                  return `
                    <button type="button" class="mg-acc-tile ${isEq ? 'is-active' : ''} ${isOpen ? '' : 'is-locked'}" data-mg-accessory="${escapeHtml(acc.id)}" ${isOpen ? '' : 'disabled'} title="${escapeHtml(acc.hint)}">
                      <span class="mg-acc-tile-ico">${isOpen ? icon : SVG_LOCK}</span>
                      <strong>${escapeHtml(acc.label)}</strong>
                      <small>${isEq ? 'Dipakai' : (isOpen ? 'Tersedia' : escapeHtml(acc.hint))}</small>
                    </button>
                  `;
                }).join('')}
              </div>
            `}

            <button type="button" class="mg-pause-pill mg-pause-pill--primary mg-char-confirm-btn" data-mg-close>
              Pakai ${escapeHtml(activeChar.label)}
            </button>
          </aside>
        </div>
      `;
    }

    if (pauseView === 'controls') {
      return `
        <div class="mg-pause-card" role="dialog" aria-label="Panduan Kontrol Pulau 3D">
          <div class="mg-pause-subhead">
            <button type="button" class="mg-pill-back" data-mg-pause-view="main">${SVG_BACK}<span>Kembali</span></button>
            <h2>Kontrol</h2>
          </div>
          <div class="mg-controls-list">
            <div><kbd>W A S D</kbd><span>Jalan keliling 5 pulau, masuk 6 rumah &amp; berenang</span></div>
            <div><kbd>Shift</kbd><span>Lari cepat / Renang cepat</span></div>
            <div><kbd>Spasi</kbd><span>Lompat / Tahan di udara untuk Terbang Katapel</span></div>
            <div><kbd>E</kbd><span>Interaksi NPC, Katapel, Lentera, Kedai &amp; Duduk di Kursi</span></div>
            <div><kbd>Mouse</kbd><span>Gerakkan mouse untuk memutar kamera; kursor terkunci saat bermain</span></div>
            <div><kbd>Alt</kbd><span>Kunci / lepas kunci kursor mouse saat bermain</span></div>
            <div><kbd>Klik</kbd><span>Kunci kursor setelah menutup menu</span></div>
            <div><kbd>Tab</kbd><span>Buka / tutup panel objektif</span></div>
            <div><kbd>T</kbd><span>Buka Menu Tugas &amp; Prestasi</span></div>
            <div><kbd>G</kbd><span>Buka / tutup Lemari Karakter &amp; Aksesori</span></div>
            <div><kbd>M</kbd><span>Peta 2D lengkap dan pasang tujuan</span></div>
            <div><kbd>Esc</kbd><span>Buka / tutup Pengaturan; kursor muncul</span></div>
          </div>
          <button type="button" class="mg-pause-pill mg-pause-pill--primary" data-mg-close>Tutup</button>
        </div>
      `;
    }

    return `
      <div class="mg-pause-card" role="dialog" aria-label="Pengaturan Pulau 3D">
        <div class="mg-pause-head-live">
          <h2 class="mg-pause-title">Pengaturan</h2>
          <span class="mg-pause-subnote">Permainan tetap berjalan</span>
        </div>
        <div class="mg-pause-stack">
          <button type="button" class="mg-pause-pill mg-pause-pill--primary" data-mg-close>Tutup Pengaturan</button>
          <button type="button" class="mg-pause-pill" data-mg-pause-view="character">Ganti Karakter &amp; Aksesori</button>
          <button type="button" class="mg-pause-pill" data-mg-pause-view="graphics">Grafis &amp; Performa</button>
          <button type="button" class="mg-pause-pill" data-mg-enter-photo>Mode Foto Kartu Pos</button>
          <button type="button" class="mg-pause-pill" data-mg-replay-cutscene>Putar Cutscene Pembuka</button>
          <button type="button" class="mg-pause-pill" data-mg-pause-view="controls">Kontrol</button>
        </div>

        <div class="mg-pause-audio-box">
          <label class="mg-slider-row">
            <span class="mg-audio-pill">${SVG_MUSIC}<span>Musik</span></span>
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
            <button type="button" class="mg-order-pill ${store.musicOrder === 'order' ? 'is-active' : ''}" data-mg-music-order="order">Berurutan</button>
            <button type="button" class="mg-order-pill ${store.musicOrder === 'shuffle' ? 'is-active' : ''}" data-mg-music-order="shuffle">Acak</button>
            <button type="button" class="mg-order-pill ${store.musicOrder === 'repeat' ? 'is-active' : ''}" data-mg-music-order="repeat">Ulangi satu</button>
          </div>

          <label class="mg-slider-row">
            <span class="mg-audio-pill">${SVG_SPEAK}<span>Efek suara</span></span>
            <input type="range" class="mg-range" min="0" max="100" step="1" value="${sfxPct}" data-mg-sfx-vol aria-label="Volume efek suara">
            <span class="mg-slider-pct" data-mg-sfx-pct>${sfxPct}%</span>
          </label>
        </div>

        <button type="button" class="mg-pause-pill mg-pause-pill--exit" data-mg-exit>
          ${SVG_BACK}
          <span>Keluar &amp; Kembali ke Dashboard</span>
        </button>
        <p class="mg-pause-credit" style="margin:6px 0 0;font-size:11px;line-height:1.4;opacity:.72;text-align:center;">
          Aset 3D tambahan oleh <a href="https://github.com/PandhuWibowo/asia-3d-assets" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">Asia 3D Assets</a> (CC BY 4.0).
        </p>
      </div>
    `;
  }

  function isCandidateEliminated(cand, kase) {
    for (const [npcId, clue] of gatheredClues.entries()) {
      if (!clue.polite) continue;
      if (npcId === 'npc-witness-0' && cand.region !== kase.targetRegion) return true;
      if (npcId === 'npc-witness-1' && cand.capital !== kase.targetCapital) return true;
      if (npcId === 'npc-witness-2' && cand.script !== kase.targetScript) return true;
    }
    return false;
  }

  function paintFullMap2D() {
    const mapCanvas = root.querySelector('[data-mg-map2d]');
    if (!mapCanvas) return;
    const rect = mapCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(320, Math.round(rect.width || window.innerWidth || 1024));
    const cssH = Math.max(260, Math.round(rect.height || window.innerHeight || 640));
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (mapCanvas.width !== targetW || mapCanvas.height !== targetH) {
      mapCanvas.width = targetW;
      mapCanvas.height = targetH;
    }
    const ctx = mapCanvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const store = getStore();
    const activeQ = getActiveQuest(store);
    // Draw in CSS pixel space so text/markers stay razor-sharp on retina displays
    const proxyCanvas = {
      width: cssW,
      height: cssH,
      getContext: () => ctx,
    };
    map2DApi = drawFullMap2D(proxyCanvas, {
      playerPos: controller?.pos || { x: 0, z: 20 },
      facingYaw: controller?.getFacingYaw?.() ?? Math.PI,
      zoom: mapZoom,
      centerX: mapCenterX,
      centerZ: mapCenterZ,
      litIds: store.litLanterns,
      visitedHouses: store.visitedHouses || [],
      npcs: world?.npcs || [],
      activeQuest: activeQ && !activeQ.claimed ? activeQ : null,
      activeCourier,
      customPin: minimap?.getPin?.() || null,
      filters: mapFilters,
      selectedPoiId: mapSelectedPoi?.id || null,
    });
  }

  function bindFullscreenMapInteractions(mapCanvas) {
    if (!mapCanvas) return;
    let drag = null;
    mapCanvas.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      mapCanvas.setPointerCapture?.(ev.pointerId);
      drag = { id: ev.pointerId, startX: ev.clientX, startY: ev.clientY, lastX: ev.clientX, lastY: ev.clientY, moved: false };
      mapCanvas.classList.add('is-panning');
    });
    mapCanvas.addEventListener('pointermove', ev => {
      if (!drag || drag.id !== ev.pointerId || !map2DApi) return;
      const dx = ev.clientX - drag.lastX;
      const dy = ev.clientY - drag.lastY;
      if (Math.hypot(ev.clientX - drag.startX, ev.clientY - drag.startY) > 6) drag.moved = true;
      drag.lastX = ev.clientX;
      drag.lastY = ev.clientY;
      if (drag.moved && map2DApi.pxPerMeter > 0) {
        const limit = 340;
        mapCenterX = Math.max(-limit, Math.min(limit, mapCenterX - dx / map2DApi.pxPerMeter));
        mapCenterZ = Math.max(-limit, Math.min(limit, mapCenterZ - dy / map2DApi.pxPerMeter));
        paintFullMap2D();
      }
    });
    const finishDrag = ev => {
      if (!drag || drag.id !== ev.pointerId) return;
      const wasMoved = drag.moved;
      drag = null;
      mapCanvas.classList.remove('is-panning');
      if (wasMoved || !map2DApi) return;
      const rect = mapCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const hit = map2DApi.hitTest?.(px, py);
      if (hit) {
        mapSelectedPoi = hit;
        sfx.playClick();
        renderModalLayer();
        return;
      }
      if (mapSelectedPoi) {
        mapSelectedPoi = null;
        renderModalLayer();
        return;
      }
      const pt = map2DApi.toWorld(px, py);
      const cur = minimap?.getPin?.();
      if (isPinRemoval(cur, pt)) {
        minimap?.setPin?.(null);
        showToast('Tujuan dihapus.', 2000);
      } else {
        minimap?.setPin?.({ x: pt.x, z: pt.z, label: 'Tujuan' });
        showToast(`Tujuan dipasang di (${Math.round(pt.x)}, ${Math.round(pt.z)})`, 2200);
      }
      sfx.playClick();
      paintFullMap2D();
      syncHudDynamicParts();
    };
    mapCanvas.addEventListener('pointerup', finishDrag);
    mapCanvas.addEventListener('pointercancel', finishDrag);
    mapCanvas.addEventListener('wheel', ev => {
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.18 : (1 / 1.18);
      mapZoom = Math.max(0.85, Math.min(3.2, Math.round(mapZoom * factor * 100) / 100));
      if (mapZoom <= 0.96) {
        mapCenterX = 0;
        mapCenterZ = 0;
      }
      paintFullMap2D();
      const zLbl = root.querySelector('[data-mg-map-zoom-val]');
      if (zLbl) zLbl.textContent = `${mapZoom.toFixed(1)}x`;
    }, { passive: false });
  }

  function renderModalLayer() {
    const layer = root.querySelector('[data-mg-modal]');
    const stageEl = root.querySelector('[data-mg-stage]');
    const mapBox = root.querySelector('[data-mg-minimap-box]');
    if (!layer) return;
    if (!activeModal && !menuOpen && !pauseOpen) {
      layer.hidden = true;
      layer.classList.remove('is-drawer', 'is-char-select', 'is-full-map', 'is-center', 'is-npc-dialog');
      stageEl?.classList.remove('is-npc-dialog');
      layer.innerHTML = '';
      if (avatar?.root) avatar.root.visible = true;
      if (mapBox && !photoMode && !webglFailed) mapBox.hidden = false;
      return;
    }
    const isCharSelect = pauseOpen && pauseView === 'character';
    const isNpcDialog = !pauseOpen && !menuOpen && (activeModal?.type === 'npc-structured' || activeModal?.type === 'guide');
    if (avatar?.root) avatar.root.visible = !isNpcDialog;
    layer.hidden = false;
    layer.classList.remove('is-center');
    layer.classList.toggle('is-drawer', pauseOpen && !isCharSelect);
    layer.classList.toggle('is-char-select', isCharSelect);
    layer.classList.toggle('is-full-map', menuOpen);
    layer.classList.toggle('is-npc-dialog', isNpcDialog);
    stageEl?.classList.toggle('is-npc-dialog', isNpcDialog);
    if (mapBox) mapBox.hidden = true;

    if (pauseOpen) {
      layer.innerHTML = renderPauseDialog();
      return;
    }

    if (menuOpen) {
      layer.innerHTML = renderFullscreenMapModal({ store: getStore(), mapFilters, mapZoom, mapFastTravelOpen, mapSelectedPoi });
      requestAnimationFrame(() => { if (menuOpen) paintFullMap2D(); });
      paintFullMap2D();
      bindFullscreenMapInteractions(layer.querySelector('[data-mg-map2d]'));
      return;
    }

    if (activeModal.type === 'confirm-exit') {
      layer.classList.add('is-center');
      layer.innerHTML = `
        <div class="mg-sheet mg-sheet--center mg-confirm-exit" role="dialog" aria-modal="true" aria-labelledby="mg-confirm-title">
          <div class="mg-sheet-head">
            <div>
              <span class="mg-kicker">Pulau Festival 3D</span>
              <h2 id="mg-confirm-title">Yakin kembali?</h2>
            </div>
          </div>
          <p class="mg-copy">Progres tersimpan otomatis di perangkat ini. Kamu akan keluar dari Pulau Festival 3D.</p>
          <div class="mg-sheet-foot">
            <button type="button" class="mg-btn mg-btn--ghost" data-mg-confirm-leave>Kembali ke Dashboard</button>
            <button type="button" class="mg-btn mg-btn--primary" data-mg-confirm-stay>Tetap di Pulau</button>
          </div>
        </div>
      `;
      return;
    }

    layer.innerHTML = renderActiveGameplayModalHtml({
      activeModal,
      store: getStore(),
      activeCourier,
      lanternTrialActive,
      lanternTrialSeconds,
      webglFailed,
      kase: activeModal.type === 'witness' || activeModal.type === 'deduction' ? ensureDetectiveCase() : null,
      gatheredClues,
      detectiveDifficulty,
      isCandidateEliminated,
      renderVoiceBar,
      liveHtml: buildLiveBadgesHtml(),
    });
  }

  function openTelescopeTarget(targetIdx) {
    const idx = ((Number(targetIdx) || 0) % TELESCOPE_TARGETS.length + TELESCOPE_TARGETS.length) % TELESCOPE_TARGETS.length;
    const target = TELESCOPE_TARGETS[idx];
    const st = getStore();
    if (!st.telescopeSpots.includes(target.id)) {
      awardXp('artifacts', {
        score: (st.telescopeSpots.length + 1) * 120,
        ratio: (st.telescopeSpots.length + 1) / TELESCOPE_TARGETS.length,
        xpGain: 15,
        title: `Teleskop ${target.title}`,
        badgeItem: { field: 'telescopeSpots', value: target.id },
      });
    }
    openModal({ type: 'telescope', targetIdx: idx }, world?.telescopePoseFor?.(target));
  }

  async function askWitnessWithAi(question) {
    if (!activeModal || activeModal.type !== 'witness') return;
    const trimmed = String(question || '').trim().slice(0, 140);
    if (!trimmed) return;
    const kase = ensureDetectiveCase();
    const info = kase.cluesByWitness[activeModal.npcId];
    activeModal.askInput = trimmed;
    activeModal.askLoading = true;
    renderModalLayer();
    try {
      const canAi = await checkNaraStudyCap();
      if (canAi) {
        const resp = await fetch('/api/nara-study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            countryId: kase.targetId,
            countryName: kase.targetName,
            topic: 'budaya',
            goal: `Jawab singkat 1-2 kalimat dalam bahasa Indonesia sebagai NPC "${info.witnessName}" tanpa membocorkan nama negara "${kase.targetName}" langsung. Pertanyaan pemain: ${trimmed}`,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          const text = data?.advice || data?.reply || data?.plan?.summary || '';
          if (text) {
            activeModal.askReply = String(text).slice(0, 260);
            activeModal.askLoading = false;
            renderModalLayer();
            return;
          }
        }
      }
    } catch {
      // Offline / static mode gracefully uses deterministic dossier hint below.
    }
    activeModal.askReply = `Petunjuk tambahan ${info.witnessName}: ${info.clearClue} (Kawasan: ${kase.targetRegion}).`;
    activeModal.askLoading = false;
    renderModalLayer();
  }

  function launchPlayerFromCatapult(cat) {
    if (!cat || !controller) return;
    if (controller.isCatapultFlight?.()) return;
    world?.triggerCatapultSwing?.(cat.id);
    controller.launchCatapult?.(cat.launchVel);
    sfx.playCatapult();
    const st = getStore();
    st.catapultLaunches = (st.catapultLaunches || 0) + 1;
    persistStore(st);
    checkAndQueueSealCutscenes(st);
    showToast(`Terlontar dari ${cat.label}! Tahan SPASI di udara untuk terbang jauh!`, 4200);
    syncHudDynamicParts();
  }

  function triggerInteraction(item) {
    if (!item || activeModal || menuOpen || pauseOpen || cutscene.isPlaying()) return;
    if (item.kind === 'catapult') {
      launchPlayerFromCatapult(item);
      return;
    }
    if (item.kind === 'seat') {
      if (controller?.isSeated?.()) {
        controller.standUp();
      } else {
        clearMovementInputs();
        controller?.sitOn?.(item);
        const st = getStore();
        if (!st.satOnChair) {
          st.satOnChair = true;
          persistStore(st);
        }
        showToast(`Duduk santai di ${item.label}. Tekan E atau WASD untuk berdiri.`, 2800);
      }
      sfx.playClick();
      syncHudDynamicParts();
      return;
    }
    if (item.id?.startsWith('npc-') && item.role !== 'witness' && item.role !== 'villager') {
      sfx.playClick();
      openModal({ type: 'npc-structured', npcId: item.id, tab: 'tugas' }, item.cameraPose?.());
      return;
    }
    if (item.kind === 'daily-board') {
      sfx.playClick();
      openModal({ type: 'daily-board' });
      return;
    }
    if (item.kind === 'tea') {
      sfx.playTeaPour();
      openModal({ type: 'tea', teaIdx: 0, stepIdx: 0, mistakes: 0 });
      return;
    }
    if (item.kind === 'telescope') {
      sfx.playClick();
      openTelescopeTarget(0);
      return;
    }
    if (item.kind === 'courier') {
      sfx.playCourierBell();
      openModal({ type: 'courier' });
      return;
    }
    if (item.kind === 'spark-guide') {
      world?.resetSparkRun?.();
      sparkComboLive = 0;
      sfx.playSpark(1);
      showToast('Jalur Spark Utara direset! Lompat & tahan Spasi (Glide) menyusuri jembatan utara untuk kombo 10/10!', 4500);
      syncHudDynamicParts();
      return;
    }
    if (item.kind === 'lantern') {
      const challenge = buildLanternChallenge(item.lanternIdx, getCatalog());
      openModal({ type: 'lantern', lanternId: item.id, lanternNode: item, challenge, answered: false, isCorrect: false, pickedId: null });
      return;
    }
    if (item.kind === 'kitchen') {
      world?.kitchenStall?.setBowlLayers([], false);
      const firstRecipe = KITCHEN_RECIPES[0];
      openModal({ type: 'kitchen', recipeIdx: 0, stepIdx: 0, mistakes: 0, colors: [], rushMode: false, rushQueue: [], rushStep: 0, rushCombo: 0 }, world?.kitchenStall?.cameraPose());
      void voice.speakCharacter(kitchenVoiceRole(firstRecipe), `${firstRecipe.guest.split('·')[0].trim()} memesan: ${firstRecipe.request}`, { clipId: `kitchen-${firstRecipe.id}-req` });
      return;
    }
    if (item.kind === 'shop') {
      world?.souvenirKiosk?.setTrayCoins(0);
      const firstShop = SHOP_SCENARIOS[0];
      openModal({ type: 'shop', shopIdx: 0, mode: 'exact', traySum: 0, coinCount: 0, paid: false }, world?.souvenirKiosk?.cameraPose());
      void voice.speakCharacter('shopkeeper', `Selamat datang di Kios Suvenir ${firstShop.country}! ${firstShop.tip}`, { clipId: `shop-${firstShop.id}` });
      return;
    }
    if (item.kind === 'npc') {
      if (item.role === 'guide') {
        openModal({ type: 'npc-structured', npcId: 'npc-nara', tab: 'tugas' }, item.cameraPose());
      } else {
        sfx.playClick();
        showToast(`${item.label}: Semoga pesta 5 Lentera Agung kembali bersinar malam ini!`, 3400);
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
      else if (item.id === 'toy-bedug') sfx.playBedug();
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
    let nextState = store;
    if (!store.foundArtifacts.includes(artifactId)) {
      const nextCount = store.foundArtifacts.length + 1;
      nextState = awardXp('artifacts', {
        score: nextCount * 100,
        ratio: nextCount / TOTAL_ARTIFACTS,
        xpGain: 20,
        title: info?.title || 'Artefak Budaya',
        badgeItem: { field: 'foundArtifacts', value: artifactId },
      });
    }
    sfx.playChime();
    node?.setFound?.(true);
    world?.syncMuseumArtifacts?.(nextState.foundArtifacts);
    world?.launchSkyLanterns?.(node?.x ?? 0, (node?.y ?? 1) + 0.5, node?.z ?? 0, 2);
    const capingNote = nextState.foundArtifacts.length === 5 ? ' (Aksesori Caping Nusantara terbuka!)' : '';
    showToast(`Artefak ditemukan: ${info?.title || artifactId}! ${info?.note || ''}${capingNote}`, 4800);
    renderHudOverlay();
  }

  function handleRootClick(event) {
    music.unlockAndPlay();
    if (activeModal?.type === 'confirm-exit' && event.target?.matches?.('[data-mg-modal]')) {
      cancelExitConfirm();
      return;
    }
    if (ambienceOpen && !event.target.closest('.mg-ambience-wrap')) {
      ambienceOpen = false;
      renderHudOverlay();
    }
    const btn = event.target.closest('button');
    if (!btn) return;

    if (btn.matches('[data-mg-toggle-ambience]')) {
      ambienceOpen = !ambienceOpen;
      sfx.playClick();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-toggle-objective]')) {
      toggleObjectivePanel();
      sfx.playClick();
      return;
    }
    if (btn.matches('[data-mg-minimap-open]')) {
      sfx.playClick();
      toggleFullMap(true);
      return;
    }
    if (btn.matches('[data-mg-exit]')) {
      openExitConfirm(btn);
      return;
    }
    if (btn.matches('[data-mg-confirm-stay]')) {
      cancelExitConfirm({ relock: true });
      return;
    }
    if (btn.matches('[data-mg-confirm-leave]')) {
      sfx.playClick();
      confirmExitToDashboard();
      return;
    }
    if (btn.matches('[data-mg-close]')) {
      closeModal();
      requestPointerLock();
      return;
    }
    if (btn.matches('[data-mg-stand-up]')) {
      controller?.standUp?.();
      sfx.playClick();
      syncHudDynamicParts();
      return;
    }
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
    if (btn.matches('[data-mg-open-tasks]')) {
      sfx.playClick();
      openModal({ type: 'tasks', tab: 'quests' });
      return;
    }
    if (btn.matches('[data-mg-tasks-tab]') && activeModal?.type === 'tasks') {
      const nextTab = btn.dataset.mgTasksTab;
      activeModal.tab = ['quests', 'daily', 'achievements'].includes(nextTab) ? nextTab : 'quests';
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-select-quest]') && activeModal?.type === 'tasks') {
      activeModal.selectedQuestId = btn.dataset.mgSelectQuest || null;
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-track-quest]')) {
      const qid = btn.dataset.mgTrackQuest;
      const st = getStore();
      st.trackedQuestId = qid;
      persistStore(st);
      const q = computeQuestStates(st).find(item => item.id === qid);
      if (q) {
        minimap?.setPin?.({ x: q.targetX, z: q.targetZ, label: q.title });
        showToast(`Melacak ${q.chapter}: ${q.title}. Ikuti penanda arah di kompas & peta!`, 3600);
      }
      sfx.playClick();
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-claim-quest]')) {
      const qid = btn.dataset.mgClaimQuest;
      const xp = Number(btn.dataset.mgQuestXp) || 50;
      const st = getStore();
      if (!st.claimedQuests.includes(qid)) {
        awardXp('artifacts', {
          score: 700,
          ratio: 1,
          xpGain: xp,
          title: `Tugas ${qid}`,
          badgeItem: { field: 'claimedQuests', value: qid },
        });
        sfx.playAchievement();
        showToast(`Tugas selesai & diklaim! +${xp} XP`, 3400);
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-claim-ach]')) {
      const aid = btn.dataset.mgClaimAch;
      const xp = Number(btn.dataset.mgAchXp) || 30;
      const st = getStore();
      if (!st.claimedAchievements.includes(aid)) {
        awardXp('artifacts', {
          score: 800,
          ratio: 1,
          xpGain: xp,
          title: `Prestasi ${aid}`,
          badgeItem: { field: 'claimedAchievements', value: aid },
        });
        sfx.playAchievement();
        showToast(`Prestasi diklaim! +${xp} XP`, 3400);
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-npc-tab]') && (activeModal?.type === 'npc-structured' || activeModal?.type === 'guide')) {
      activeModal.tab = btn.dataset.mgNpcTab || 'tugas';
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-npc-action]')) {
      const action = btn.dataset.mgNpcAction;
      sfx.playClick();
      if (action === 'open-tasks') openModal({ type: 'tasks', tab: 'quests' });
      else if (action === 'open-tea') { sfx.playTeaPour(); openModal({ type: 'tea', teaIdx: 0, stepIdx: 0, mistakes: 0 }); }
      else if (action === 'open-courier') { sfx.playCourierBell(); openModal({ type: 'courier' }); }
      else if (action === 'open-telescope') openTelescopeTarget(0);
      else if (action === 'start-spark') {
        closeModal();
        world?.resetSparkRun?.();
        sparkComboLive = 0;
        sfx.playSpark(1);
        showToast('Jalur Spark Utara dimulai! Lompat & tahan SPASI (Glide) melintasi Jembatan Bukit Kincir!', 4400);
      }
      return;
    }
    if (btn.matches('[data-mg-open-map-2d]')) {
      clearMovementInputs();
      ambienceOpen = false;
      mapSelectedPoi = null;
      activeModal = null;
      pauseOpen = false;
      menuOpen = true;
      controller?.setLocked(true);
      sfx.playClick();
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-map-filter]') && menuOpen) {
      const k = btn.dataset.mgMapFilter;
      if (k in mapFilters) {
        mapFilters[k] = !mapFilters[k];
        sfx.playClick();
        renderModalLayer();
      }
      return;
    }
    if (btn.matches('[data-mg-map-step-zoom]') && menuOpen) {
      const delta = Number(btn.dataset.mgMapStepZoom) || 0;
      mapZoom = Math.max(0.85, Math.min(3.2, Math.round((mapZoom + delta) * 100) / 100));
      if (mapZoom <= 0.96) { mapCenterX = 0; mapCenterZ = 0; }
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-map-toggle-ft]') && menuOpen) {
      mapFastTravelOpen = !mapFastTravelOpen;
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-map-tp-poi]') && menuOpen && mapSelectedPoi) {
      const poi = mapSelectedPoi;
      controller?.teleport(poi.wx, poi.wz, Math.PI);
      closeModal();
      showToast(`Meluncur ke ${poi.label}`);
      return;
    }
    if (btn.matches('[data-mg-map-close-poi]') && menuOpen) {
      mapSelectedPoi = null;
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-map-zoom]') && menuOpen) {
      mapZoom = Number(btn.dataset.mgMapZoom) || 1;
      if (mapZoom <= 1.05) { mapCenterX = 0; mapCenterZ = 0; }
      else if (controller) { mapCenterX = controller.pos.x; mapCenterZ = controller.pos.z; }
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-map-center]') && menuOpen) {
      if (btn.dataset.mgMapCenter === 'player' && controller) {
        mapCenterX = controller.pos.x;
        mapCenterZ = controller.pos.z;
        if (mapZoom < 1.5) mapZoom = 1.6;
      } else {
        mapCenterX = 0;
        mapCenterZ = 0;
        mapZoom = 1;
      }
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-char-tab]')) {
      charLockerTab = btn.dataset.mgCharTab === 'accessory' ? 'accessory' : 'character';
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-open-chars]')) {
      toggleCharacterLocker();
      return;
    }
    if (btn.matches('[data-mg-open-pause]')) {
      const closingPause = pauseOpen && pauseView === 'main';
      sfx.playClick();
      if (closingPause) {
        closeModal();
        requestPointerLock();
      } else {
        openPause('main');
      }
      return;
    }
    if (btn.matches('[data-mg-replay-cutscene]')) {
      closeModal();
      clearMovementInputs();
      void cutscene.play('prolog');
      return;
    }
    if (btn.matches('[data-mg-pause-view]')) {
      pauseView = btn.dataset.mgPauseView || 'main';
      if (pauseView === 'graphics') {
        pendingGraphics = { ...getStore().graphics };
      } else {
        pendingGraphics = null;
      }
      const enteringChar = pauseView === 'character';
      setCharacterShowcase(enteringChar);
      if (!enteringChar) {
        controller?.setLocked(true);
        renderHudOverlay();
      }
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-char-spin]')) {
      const val = btn.dataset.mgCharSpin;
      if (val === 'reset') controller?.resetShowcaseSpin?.();
      else controller?.spinShowcase?.(Number(val) || 0);
      sfx.playClick();
      return;
    }
    if (btn.matches('[data-mg-char-pose]')) {
      const pose = btn.dataset.mgCharPose || 'normal';
      avatar?.setPose?.(pose);
      if (pose === 'wave') avatar?.playEmote?.('emote-yes', 1.4);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-enter-photo]')) {
      clearMovementInputs();
      releasePointerLock();
      setCharacterShowcase(false);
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
      avatar?.setPose?.('normal');
      const touchBox = root.querySelector('[data-mg-touch]');
      if (touchBox) touchBox.hidden = false;
      renderHudOverlay();
      requestPointerLock();
      return;
    }
    if (btn.matches('[data-mg-photo-pose]')) {
      avatar?.setPose?.(btn.dataset.mgPhotoPose || 'normal');
      sfx.playClick();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-photo-filter]')) {
      const st = getStore();
      st.photoFilter = btn.dataset.mgPhotoFilter || 'normal';
      persistStore(st);
      sfx.playClick();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-photo-frame]')) {
      photoPostcardFrame = !photoPostcardFrame;
      sfx.playClick();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-snap-photo]')) {
      const rawUrl = world?.capturePhotoDataUrl?.();
      if (rawUrl) {
        const st = getStore();
        void renderPostcardPng(rawUrl, {
          filterId: st.photoFilter,
          postcardFrame: photoPostcardFrame,
          zoneName: currentZone,
        }).then(finalUrl => {
          const a = document.createElement('a');
          a.href = finalUrl;
          a.download = `sapa-asia-kartu-pos-${Date.now()}.png`;
          a.click();
          sfx.playChime();
        }).catch(() => undefined);
      }
      return;
    }
    if (btn.matches('[data-mg-music-prev]') || btn.matches('[data-mg-music-next]')) {
      const nextIdx = btn.matches('[data-mg-music-next]') ? music.nextTrack() : music.prevTrack();
      const st = getStore();
      st.musicTrack = nextIdx;
      persistStore(st);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-music-order]')) {
      const mode = btn.dataset.mgMusicOrder;
      const st = getStore();
      st.musicOrder = mode;
      persistStore(st);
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
      pendingGraphics.viewDistance = Number(btn.dataset.mgGfxDist) || 320;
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
      if (pendingGraphics && !applyingGraphics && hasPendingGraphicsChanges(getStore().graphics, pendingGraphics)) {
        btn.disabled = true;
        btn.setAttribute('aria-busy', 'true');
        sfx.playClick();
        void applyGraphicsWithCloudTransition(pendingGraphics);
      }
      return;
    }
    if (btn.matches('[data-mg-toggle-menu]')) {
      sfx.playClick();
      toggleFullMap();
      return;
    }
    if (btn.matches('[data-mg-interact]')) { triggerInteraction(nearestItem); return; }
    if (btn.matches('[data-mg-weather]')) {
      const mode = btn.dataset.mgWeather === 'cerah' ? 'cerah' : 'berawan';
      const st = getStore();
      st.weatherMode = mode;
      persistStore(st);
      world?.applyAtmosphere?.({ weatherMode: st.weatherMode, skyMood: st.skyMood, snowEnabled: st.snowEnabled });
      sfx.playClick();
      renderHudOverlay();
      showToast(`Awan diubah: ${WEATHER_THEMES[mode]?.label || mode}`, 2400);
      return;
    }
    if (btn.matches('[data-mg-sky]')) {
      const rawMood = btn.dataset.mgSky;
      const mood = ['pagi', 'senja', 'malam'].includes(rawMood) ? rawMood : 'pagi';
      const st = getStore();
      st.skyMood = mood;
      persistStore(st);
      world?.applyAtmosphere?.({ weatherMode: st.weatherMode, skyMood: st.skyMood, snowEnabled: st.snowEnabled });
      music.setNightMode(mood === 'malam');
      sfx.playClick();
      renderHudOverlay();
      if (!photoMode) showToast(`Waktu diubah: ${mood === 'senja' ? 'Senja' : (mood === 'malam' ? 'Malam' : 'Pagi')}`, 2200);
      return;
    }
    if (btn.matches('[data-mg-snow-toggle]')) {
      const st = getStore();
      if (st.weatherMode === 'cerah') {
        showToast('Salju tersedia saat cuaca Berawan.', 2400);
        return;
      }
      st.snowEnabled = !st.snowEnabled;
      persistStore(st);
      world?.applyAtmosphere?.({ weatherMode: st.weatherMode, skyMood: st.skyMood, snowEnabled: st.snowEnabled });
      sfx.playClick();
      renderHudOverlay();
      showToast(st.snowEnabled ? 'Salju diaktifkan.' : 'Salju dimatikan.', 2000);
      return;
    }
    if (btn.matches('[data-mg-character]')) {
      const charId = btn.dataset.mgCharacter || 'explorer';
      const ch = AVATAR_CHARACTERS.find(c => c.id === charId);
      if (ch) {
        const st = getStore();
        st.avatarCharacter = ch.id;
        st.switchedCharacter = true;
        persistStore(st);
        void Promise.resolve(avatar?.setCharacter?.(ch.id)).then(() => {
          if (pauseOpen && pauseView === 'character') {
            avatar?.setPose?.('normal');
            avatar?.playEmote?.('emote-yes', 1.35);
          }
        });
        sfx.playChime();
        renderModalLayer();
      }
      return;
    }
    if (btn.matches('[data-mg-cloak]')) {
      const tone = btn.dataset.mgCloak;
      const st = getStore();
      st.avatarTone = tone;
      persistStore(st);
      avatar?.setTone(tone);
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-accessory]')) {
      const acc = btn.dataset.mgAccessory || 'none';
      const st = getStore();
      if (getUnlockedAccessories(st).includes(acc)) {
        st.equippedAccessory = acc;
        persistStore(st);
        avatar?.setAccessory?.(acc);
        sfx.playClick();
        renderModalLayer();
      }
      return;
    }
    if (btn.matches('[data-mg-toggle-trial]')) {
      lanternTrialActive = !lanternTrialActive;
      lanternTrialSeconds = 0;
      closeModal();
      requestPointerLock();
      sfx.playChime();
      showToast(lanternTrialActive ? 'Mode Festival Time Trial dimulai! Nyalakan seluruh 10 lentera secepat mungkin!' : 'Time Trial dihentikan.', 3800);
      syncHudDynamicParts();
      return;
    }
    if (btn.matches('[data-mg-open-daily]')) {
      sfx.playClick();
      openModal({ type: 'daily-board' });
      return;
    }
    if (btn.matches('[data-mg-open-artifacts]')) {
      sfx.playClick();
      openModal({ type: 'artifact-book' });
      return;
    }
    if (btn.matches('[data-mg-claim-daily]')) {
      const mid = btn.dataset.mgClaimDaily;
      const xp = Number(btn.dataset.mgDailyXp) || 25;
      const res = claimDailyMissionReward(getUserId(), mid, xp, getTodayDateKey());
      storeCache = res.state;
      if (res.claimed) {
        sfx.playChime();
        onXpEarned?.({ gameKey: 'artifacts', title: 'Misi Harian Pulau', xp });
        showToast(`Misi Harian diklaim! +${xp} XP`);
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }
    if (btn.matches('[data-mg-teleport]')) {
      const target = FAST_TRAVEL_STATIONS.find(s => s.id === btn.dataset.mgTeleport);
      if (target) {
        controller?.teleport(target.x, target.z, target.yaw);
        closeModal();
        requestPointerLock();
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
      contextLost = false;
      const ctxOverlay = root.querySelector('[data-mg-ctx-lost]');
      if (ctxOverlay) ctxOverlay.hidden = true;
      destroy3D();
      render();
      return;
    }
    if (btn.matches('[data-mg-open-fallback]')) {
      const which = btn.dataset.mgOpenFallback;
      if (which === 'lantern') {
        const nextIdx = Math.min(TOTAL_LANTERNS - 1, getStore().litLanterns.length);
        openModal({ type: 'lantern', lanternId: `lantern-${nextIdx}`, lanternNode: null, challenge: buildLanternChallenge(nextIdx, getCatalog()), answered: false, isCorrect: false, pickedId: null });
      } else if (which === 'kitchen') openModal({ type: 'kitchen', recipeIdx: 0, stepIdx: 0, mistakes: 0, colors: [], rushMode: false, rushQueue: [], rushStep: 0, rushCombo: 0 });
      else if (which === 'detective') openModal({ type: 'deduction', solved: false, isCorrect: false, pickedId: null });
      else if (which === 'shop') openModal({ type: 'shop', shopIdx: 0, mode: 'exact', traySum: 0, coinCount: 0, paid: false });
      else if (which === 'artifacts') openModal({ type: 'artifact-book' });
      else if (which === 'tea') openModal({ type: 'tea', teaIdx: 0, stepIdx: 0, mistakes: 0 });
      return;
    }
    if (btn.matches('[data-mg-claim-artifact]')) {
      claimArtifact(btn.dataset.mgClaimArtifact, null);
      renderModalLayer();
      renderFallback2D();
      return;
    }

    // Mini-Game 06: Tea Ceremony & Asian Script
    if (btn.matches('[data-mg-tea-tab]') && activeModal?.type === 'tea') {
      activeModal.teaIdx = Number(btn.dataset.mgTeaTab) || 0;
      activeModal.stepIdx = 0;
      activeModal.mistakes = 0;
      sfx.playTeaPour();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-tea-pick]') && activeModal?.type === 'tea') {
      const quiz = buildTeaScriptQuiz(activeModal.teaIdx);
      const ceremony = quiz.ceremony;
      const opts = activeModal.stepIdx === 0
        ? ceremony.leafOptions
        : (activeModal.stepIdx === 1 ? ceremony.tempOptions : quiz.options);
      const picked = opts.find(o => o.id === btn.dataset.mgTeaPick);
      if (!picked) return;
      if (!picked.ok) activeModal.mistakes += 1;
      activeModal.stepIdx += 1;
      sfx.playTeaPour();
      if (activeModal.stepIdx >= 3) {
        const ratio = (3 - activeModal.mistakes) / 3;
        awardXp('tea', {
          score: Math.round(ratio * 900),
          ratio,
          xpGain: activeModal.mistakes === 0 ? 35 : 20,
          title: ceremony.title,
          badgeItem: { field: 'teaCeremonies', value: ceremony.id },
        });
        sfx.playChime();
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }

    // West Observatory Telescope
    if (btn.matches('[data-mg-scope-target]') && activeModal?.type === 'telescope') {
      sfx.playClick();
      openTelescopeTarget(Number(btn.dataset.mgScopeTarget) || 0);
      renderHudOverlay();
      return;
    }

    // South Harbor Courier Mission
    if (btn.matches('[data-mg-start-courier]') && activeModal?.type === 'courier') {
      const mission = COURIER_MISSIONS.find(m => m.id === btn.dataset.mgStartCourier);
      if (mission) {
        activeCourier = mission;
        closeModal();
        sfx.playCourierBell();
        showToast(`Paket "${mission.item}" diambil! Antar ke ${mission.targetLabel} (ikuti tanda hijau di minimap).`, 4600);
        syncHudDynamicParts();
      }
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
        const nextSt = awardXp('lantern', {
          score: litCount * 100,
          ratio: litCount / TOTAL_LANTERNS,
          xpGain: isNew ? 25 : 5,
          title: `Lentera ${activeModal.challenge.countryName}`,
          badgeItem: { field: 'litLanterns', value: activeModal.lanternId },
        });
        if (litCount >= 3 && st.skyMood === 'pagi') {
          world?.setSkyMood('senja');
        }
        if (litCount >= TOTAL_LANTERNS) {
          world?.launchFireworks?.(node?.x ?? 0, node?.z ?? 0);
          sfx.playFirework();
          if (lanternTrialActive) {
            const finalSec = Math.round(lanternTrialSeconds * 10) / 10;
            lanternTrialActive = false;
            if (!nextSt.lanternBestTime || finalSec < nextSt.lanternBestTime) {
              nextSt.lanternBestTime = finalSec;
              persistStore(nextSt);
            }
            showToast(`FESTIVAL CAHAYA 10/10! Time Trial tuntas dalam ${finalSec} detik! Lentera Pinggang Emas terbuka!`, 5500);
          } else {
            showToast('FESTIVAL CAHAYA 10/10! Kembang api menyala & Lentera Pinggang Emas terbuka!', 5000);
          }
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

    // Kitchen 3D Stall (+ Rush Mode)
    if (btn.matches('[data-mg-kitchen-mode]') && activeModal?.type === 'kitchen') {
      const rush = btn.dataset.mgKitchenMode === 'rush';
      activeModal.rushMode = rush;
      activeModal.rushStep = 0;
      activeModal.rushCombo = 0;
      activeModal.rushQueue = rush ? buildKitchenRushQueue(Math.floor(elapsed), 3) : [];
      activeModal.recipeIdx = rush ? activeModal.rushQueue[0] : 0;
      activeModal.stepIdx = 0;
      activeModal.mistakes = 0;
      activeModal.colors = [];
      world?.kitchenStall?.setBowlLayers([], false);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-kitchen-rush-next]') && activeModal?.type === 'kitchen') {
      activeModal.rushStep = Math.min((activeModal.rushQueue?.length || 3) - 1, (activeModal.rushStep || 0) + 1);
      activeModal.recipeIdx = activeModal.rushQueue[activeModal.rushStep] ?? 0;
      activeModal.stepIdx = 0;
      activeModal.mistakes = 0;
      activeModal.colors = [];
      world?.kitchenStall?.setBowlLayers([], false);
      sfx.playClick();
      renderModalLayer();
      return;
    }
    if (btn.matches('[data-mg-kitchen-tab]') && activeModal?.type === 'kitchen') {
      activeModal.rushMode = false;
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
        if (activeModal.rushMode) {
          activeModal.rushCombo = activeModal.mistakes === 0 ? (activeModal.rushCombo || 0) + 1 : 0;
        }
        const ratio = (recipe.steps.length - activeModal.mistakes) / recipe.steps.length;
        const rushBonus = activeModal.rushMode && activeModal.rushCombo >= 3 ? 25 : 0;
        awardXp('kitchen', {
          score: Math.round(ratio * 1000) + rushBonus * 10,
          ratio,
          xpGain: (activeModal.mistakes === 0 ? 35 : 20) + rushBonus,
          title: `Kedai ${recipe.country}`,
          badgeItem: { field: 'servedStalls', value: recipe.id },
        });
        if (rushBonus > 0) showToast('KOMBO JAM SIBUK 3/3 SEMPURNA! Bonus +25 XP!', 4000);
        void voice.speakCharacter(kitchenVoiceRole(recipe), recipe.etiquetteNote, { clipId: `kitchen-${recipe.id}-done` });
      }
      renderModalLayer();
      renderHudOverlay();
      return;
    }

    // Shop 3D Coin Tray (+ Change Maker Mode)
    if (btn.matches('[data-mg-shop-mode]') && activeModal?.type === 'shop') {
      activeModal.mode = btn.dataset.mgShopMode === 'change' ? 'change' : 'exact';
      activeModal.traySum = 0;
      activeModal.coinCount = 0;
      activeModal.paid = false;
      world?.souvenirKiosk?.setTrayCoins(0);
      sfx.playClick();
      renderModalLayer();
      return;
    }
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
      const isChange = activeModal.mode === 'change';
      const targetAmount = isChange ? buildChangeMakerTask(sc).changeDue : sc.price;
      if (!computeCashDelta(targetAmount, activeModal.traySum).exact) return;
      activeModal.paid = true;
      awardXp('shop', {
        score: 850 + activeModal.shopIdx * 20 + (isChange ? 150 : 0),
        ratio: 1,
        xpGain: isChange ? 35 : 30,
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

    // Detective NPC Witness & Deduction (+ AI Q&A + Expert Mode)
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
    if (btn.matches('[data-mg-witness-ask]') && activeModal?.type === 'witness') {
      const qInput = root.querySelector('[data-mg-witness-input]');
      void askWitnessWithAi(qInput?.value || activeModal.askInput);
      return;
    }
    if (btn.matches('[data-mg-detective-diff]') && activeModal?.type === 'deduction') {
      const nextDiff = btn.dataset.mgDetectiveDiff === 'expert' ? 'expert' : 'standard';
      if (nextDiff !== detectiveDifficulty) {
        detectiveDifficulty = nextDiff;
        detectiveCase = buildDetectiveCase(detectiveCaseSeed, getCatalog(), detectiveDifficulty);
        gatheredClues = new Map();
        activeModal.solved = false;
        activeModal.pickedId = null;
        sfx.playClick();
        renderModalLayer();
      }
      return;
    }
    if (btn.matches('[data-mg-deduce-pick]') && activeModal?.type === 'deduction') {
      const kase = ensureDetectiveCase();
      activeModal.solved = true;
      activeModal.pickedId = btn.dataset.mgDeducePick;
      activeModal.isCorrect = activeModal.pickedId === kase.targetId;
      if (activeModal.isCorrect) {
        const nextSt = awardXp('detective', {
          score: 700 + gatheredClues.size * 75 + (detectiveDifficulty === 'expert' ? 250 : 0),
          ratio: 1,
          xpGain: detectiveDifficulty === 'expert' ? 60 : 40,
          title: `Detektif ${kase.targetName}`,
          badgeItem: { field: 'solvedCases', value: kase.targetId },
        });
        if (nextSt.solvedCases.length === 3) {
          showToast('3 Kasus Detektif tuntas! Aksesori Mantel Kurator Sapa Asia terbuka!', 4800);
        }
      }
      renderModalLayer();
      renderHudOverlay();
      void voice.speakCharacter('npc-nara', kase.solutionNote, { clipId: activeModal.isCorrect ? 'nara-win' : 'nara-retry' });
      return;
    }
    if (btn.matches('[data-mg-new-case]')) {
      detectiveCaseSeed += 1;
      detectiveCase = buildDetectiveCase(detectiveCaseSeed, getCatalog(), detectiveDifficulty);
      gatheredClues = new Map();
      openModal({ type: 'deduction', solved: false, isCorrect: false, pickedId: null });
    }
  }

  function handleRootInput(event) {
    const input = event.target;
    if (!input || input.tagName !== 'INPUT') return;
    if (input.matches('[data-mg-witness-input]') && activeModal?.type === 'witness') {
      activeModal.askInput = input.value;
      return;
    }
    const val = Number(input.value);
    if (!Number.isFinite(val)) return;

    if (input.matches('[data-mg-music-vol]')) {
      const ratio = Math.max(0, Math.min(1, val / 100));
      const st = getStore();
      st.musicVolume = ratio;
      st.musicEnabled = ratio > 0.005;
      persistStore(st);
      music.setVolume(ratio);
      const lbl = root.querySelector('[data-mg-music-pct]');
      if (lbl) lbl.textContent = `${Math.round(val)}%`;
      return;
    }
    if (input.matches('[data-mg-sfx-vol]')) {
      const ratio = Math.max(0, Math.min(1, val / 100));
      const st = getStore();
      st.sfxVolume = ratio;
      persistStore(st);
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
    if (!isPlayState()) {
      controller.moveInput.x = 0;
      controller.moveInput.z = 0;
      controller.moveInput.sprint = false;
      controller.moveInput.jumpHeld = false;
      return;
    }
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

  function toggleCharacterLocker() {
    if (activeModal) activeModal = null;
    ambienceOpen = false;
    menuOpen = false;
    const nextOpen = !(pauseOpen && pauseView === 'character');
    pauseOpen = nextOpen;
    pauseView = 'character';
    if (nextOpen) {
      charLockerTab = 'character';
      clearMovementInputs();
      releasePointerLock();
    }
    setCharacterShowcase(nextOpen);
    if (!nextOpen) {
      controller?.setLocked(false);
      renderHudOverlay();
    }
    sfx.playClick();
    renderModalLayer();
    if (!nextOpen) requestPointerLock();
  }

  function onKeyDown(event) {
    if (!active) return;
    music.unlockAndPlay();
    const activeEl = document.activeElement;
    const tag = activeEl?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(activeEl?.isContentEditable);

    if (event.code === 'Escape') {
      if (performance.now() - lockLostAt < 250) return;
      if (document.pointerLockElement) return;
      if (typing) {
        activeEl.blur?.();
        return;
      }
      event.preventDefault();
      if (cutscene.isPlaying()) {
        cutscene.skip();
        return;
      }
      if (activeModal?.type === 'confirm-exit') {
        cancelExitConfirm();
      } else if (ambienceOpen) {
        ambienceOpen = false;
        renderHudOverlay();
      } else if (photoMode) {
        photoMode = false;
        avatar?.setPose?.('normal');
        const touchBox = root.querySelector('[data-mg-touch]');
        if (touchBox) touchBox.hidden = false;
        renderHudOverlay();
      } else if (activeModal || menuOpen || pauseOpen) {
        closeModal();
      } else {
        openPause('main');
      }
      return;
    }
    if (typing) return;

    if (event.code === 'AltLeft' || event.code === 'AltRight') {
      event.preventDefault();
      if (event.repeat) return;
      if (document.pointerLockElement) {
        pointerLockManualRelease = true;
        releasePointerLock();
        showToast('Kursor mouse dilepas. Tekan Alt lagi untuk mengunci.', 2000);
      } else if (isPlayState()) {
        requestPointerLock();
        showToast('Kursor mouse dikunci. Tekan Alt untuk melepas.', 2000);
      }
      return;
    }

    if (activeModal?.type === 'confirm-exit' && event.code === 'Tab') {
      const focusables = [...root.querySelectorAll('[data-mg-confirm-leave], [data-mg-confirm-stay]')];
      if (focusables.length) {
        event.preventDefault();
        const idx = focusables.indexOf(document.activeElement);
        const next = event.shiftKey
          ? (idx <= 0 ? focusables.length - 1 : idx - 1)
          : (idx === -1 || idx === focusables.length - 1 ? 0 : idx + 1);
        focusables[next].focus();
      }
      return;
    }
    if (event.code === 'Tab' && isPlayState()) {
      event.preventDefault();
      toggleObjectivePanel();
      return;
    }
    if (event.code === 'KeyM' && !photoMode && (isPlayState() || menuOpen)) {
      event.preventDefault();
      toggleFullMap();
      return;
    }
    if (event.code === 'KeyG' && !photoMode && (isPlayState() || (pauseOpen && pauseView === 'character'))) {
      event.preventDefault();
      if (event.repeat) return;
      toggleCharacterLocker();
      return;
    }
    if (event.code === 'KeyT' && !photoMode && !cutscene.isPlaying()) {
      event.preventDefault();
      if (activeModal?.type === 'tasks') {
        closeModal();
        requestPointerLock();
      } else {
        openModal({ type: 'tasks', tab: 'quests' });
      }
      return;
    }
    if ((event.code === 'KeyE' || event.code === 'Enter') && !activeModal && !menuOpen && !photoMode && !cutscene.isPlaying()) {
      if (controller?.isSeated?.()) {
        event.preventDefault();
        controller.standUp();
        sfx.playClick();
        syncHudDynamicParts();
        return;
      }
      if (nearestItem && !pauseOpen) {
        event.preventDefault();
        triggerInteraction(nearestItem);
        return;
      }
    }
    if (shouldAcceptMovementKey(event.code, { playState: isPlayState(), repeat: event.repeat })) {
      const isShift = event.code === 'ShiftLeft' || event.code === 'ShiftRight';
      if (!isShift) event.preventDefault();
      keysDown.add(event.code);
      if (!isShift && event.code !== 'Space' && controller?.isSeated?.()) {
        controller.standUp();
        syncHudDynamicParts();
      }
      if (event.code === 'Space') controller?.triggerJump();
      return;
    }
    if (isPlayState() && !event.repeat && (event.code === 'KeyQ' || event.code === 'KeyZ')) {
      keysDown.add(event.code);
    }
  }

  function onKeyUp(event) {
    keysDown.delete(event.code);
  }

  function bindCanvasDrag(canvas) {
    canvas?.addEventListener('contextmenu', e => {
      if (isPlayState() || photoMode) e.preventDefault();
    });
    canvas?.addEventListener('pointerdown', e => {
      // 3D Souvenir Kiosk shelf raycasting when Shop modal is open
      if (activeModal?.type === 'shop' && e.button === 0 && world?.pickSouvenirShelf) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          const shelfIdx = world.pickSouvenirShelf(ndcX, ndcY);
          if (shelfIdx >= 0) {
            activeModal.shopIdx = (activeModal.shopIdx + shelfIdx + 1) % SHOP_SCENARIOS.length;
            activeModal.traySum = 0;
            activeModal.coinCount = 0;
            activeModal.paid = false;
            world.souvenirKiosk?.setTrayCoins(0);
            sfx.playClick();
            renderModalLayer();
            return;
          }
        }
      }
      if (activeModal || menuOpen) return;
      if (e.pointerType === 'mouse' && !photoMode && !pauseOpen) {
        if (pointerLockAvailable && !isTouchDevice()) {
          if (e.button === 0) requestPointerLock();
          return;
        }
        if (e.button !== 2) return;
      } else if (e.pointerType === 'mouse' && pauseOpen && e.button !== 0 && e.button !== 2) {
        return;
      }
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
        const dragMask = (photoMode || pauseOpen) ? 3 : 2;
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
    if (!active || !world || !controller || contextLost) {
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
    if (boundaryToastCooldown > 0) boundaryToastCooldown = Math.max(0, boundaryToastCooldown - dt);
    if (lanternTrialActive) lanternTrialSeconds += dt;

    if (isPlayState() && keysDown.has('KeyQ')) controller.orbitBy(dt * 1.9);
    if (isPlayState() && keysDown.has('KeyZ')) controller.orbitBy(-dt * 1.9);

    syncKeyboardInput();
    if (cutscene.isPlaying()) {
      clearMovementInputs();
      world.update(dt, elapsed, world.camera.position);
      cutscene.step(dt);
      if (!menuOpen) world.renderer.render(world.scene, world.camera);
      return;
    }
    controller.step(dt, elapsed);
    world.update(dt, elapsed, controller.pos);
    avatar.setLanternIntensity(world.getNightFactor());
    if (!menuOpen) world.renderer.render(world.scene, world.camera);
    if (!activeModal && !pauseOpen && !menuOpen && pendingStoryQueue.length > 0) {
      void cutscene.play(pendingStoryQueue.shift());
      return;
    }

    // Track walk-in house discovery across all 6 enlarged houses
    const enteredHall = isInsideGrandHall(controller.pos.x, controller.pos.z);
    if (enteredHall) {
      const st = getStore();
      if (!st.visitedHouses.includes(enteredHall.id)) {
        st.visitedHouses = [...st.visitedHouses, enteredHall.id];
        persistStore(st);
        sfx.playChime();
        checkAndQueueSealCutscenes(st);
        showToast(`Memasuki ${enteredHall.name}! (${st.visitedHouses.length}/${GRAND_HALLS.length} rumah dikunjungi)`, 3800);
        renderHudOverlay();
      }
    }

    // Check active South Harbor Courier delivery arrival
    if (activeCourier) {
      const dDest = Math.hypot(controller.pos.x - activeCourier.targetX, controller.pos.z - activeCourier.targetZ);
      if (dDest < 8.5) {
        const delivered = activeCourier;
        activeCourier = null;
        sfx.playCourierBell();
        awardXp('artifacts', {
          score: 600,
          ratio: 1,
          xpGain: delivered.xp,
          title: `Kurir ${delivered.item}`,
          badgeItem: { field: 'courierDeliveries', value: delivered.id },
        });
        world.launchSkyLanterns(controller.pos.x, controller.pos.y + 1, controller.pos.z, 3);
        showToast(`Paket "${delivered.item}" tiba! (+${delivered.xp} XP) ${delivered.fact}`, 5400);
        renderHudOverlay();
      }
    }

    const ground = sampleIslandGround(controller.pos.x, controller.pos.z);
    const nextZone = controller.isSwimming?.()
      ? 'Perairan Kepulauan Festival'
      : (enteredHall?.name || ground.zone?.name || currentZone);
    const nextNear = world.findNearestInteractable(controller.pos.x, controller.pos.z);
    if (!photoMode && !activeModal && !menuOpen && !pauseOpen) syncCompassUi(false);
    hudRefreshAccum += dt;
    if (nextZone !== currentZone || nextNear?.id !== nearestItem?.id || hudRefreshAccum > 0.3) {
      currentZone = nextZone;
      nearestItem = nextNear;
      hudRefreshAccum = 0;
      syncHudDynamicParts();
      if (minimap && !photoMode && !activeModal && !menuOpen && !pauseOpen) {
        const stNow = getStore();
        const activeQ = getActiveQuest(stNow);
        minimap.draw({
          playerPos: controller.pos,
          facingYaw: controller.getFacingYaw?.() ?? 0,
          lanterns: world.lanterns,
          litIds: stNow.litLanterns,
          activeCourier,
          activeQuest: activeQ && !activeQ.claimed ? activeQ : null,
        });
      }
      if (pauseOpen && pauseView === 'graphics') {
        const perfEl = root.querySelector('[data-mg-perf-strip]');
        if (perfEl && world?.getPerfStats) {
          const p = world.getPerfStats();
          perfEl.innerHTML = `<span><strong>${p.fps}</strong> FPS</span><span>Draw calls: <strong>${p.drawCalls || 0}</strong></span><span>Terlihat: <strong>${p.visibleObjects}</strong></span><span>Disembunyikan: <strong>${p.culledObjects}</strong></span>`;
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
    contextLost = false;
    preloadFailures = 0;
    if (fb) fb.hidden = true;
    if (hud) hud.hidden = true;
    if (loading) {
      loading.hidden = false;
      const tipEl = root.querySelector('[data-mg-load-tip]');
      if (tipEl) {
        tipEl.textContent = `Tips: ${LOADING_TIPS[loadingTipIdx % LOADING_TIPS.length]}`;
        loadingTipIdx += 1;
      }
    }
    updateLoadingUi({ percent: 0, loaded: 0, total: MINIGAME_PRELOAD_LIST.length, stage: 'Menyiapkan pengunduhan aset 3D...' });

    try {
      await preloadMinigameAssets({
        isCancelled: () => epoch !== mountEpoch || !active,
        onProgress: info => {
          if (epoch !== mountEpoch || !active) return;
          preloadFailures = Number(info.failed) || 0;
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

      updateLoadingUi({ percent: 95, loaded: MINIGAME_PRELOAD_LIST.length, total: MINIGAME_PRELOAD_LIST.length, stage: 'Menggabungkan mesh statis & mengompilasi shader...' });
      const store = getStore();
      const nextWorld = createFestivalWorld3D({
        canvas,
        litLanternIds: store.litLanterns,
        foundArtifactIds: store.foundArtifacts,
        skyMood: store.skyMood,
        weatherMode: store.weatherMode,
        snowEnabled: store.snowEnabled,
        graphics: store.graphics,
        onContextLost: () => {
          contextLost = true;
          const el = root.querySelector('[data-mg-ctx-lost]');
          if (el) el.hidden = false;
        },
        onContextRestored: () => {
          contextLost = false;
          const el = root.querySelector('[data-mg-ctx-lost]');
          if (el) el.hidden = true;
          if (active && !rafId) {
            lastTs = 0;
            rafId = requestAnimationFrame(tick);
          }
        },
      });
      nextWorld.setCatapultCallback(cat => launchPlayerFromCatapult(cat));
      nextWorld.setSparkCallback(({ combo, total, completed }) => {
        sparkComboLive = combo;
        sfx.playSpark(combo);
        const st = getStore();
        const prevBest = st.sparkBestCombo || 0;
        if (combo > prevBest) {
          st.sparkBestCombo = combo;
          persistStore(st);
          if (combo === 5 && prevBest < 5) {
            showToast('Spark Kombo 5/10! Aksesori Sayap Glider Layang-Layang terbuka!', 4800);
          }
        }
        if (completed) {
          awardXp('artifacts', { score: 1000, ratio: 1, xpGain: 40, title: 'Spark Glide Run Utara' });
          nextWorld.launchFireworks(controller?.pos.x ?? 0, controller?.pos.z ?? -100);
          sfx.playFirework();
          showToast(`SPARK GLIDE RUN ${total}/${total} SEMPURNA! (+40 XP)`, 5000);
          renderHudOverlay();
        } else {
          syncHudDynamicParts();
        }
      });

      const nextAvatar = buildStylizedExplorer(store.avatarCharacter || store.avatarTone, store.equippedAccessory);
      nextWorld.scene.add(nextAvatar.root);
      const nextController = createThirdPersonController({
        avatar: nextAvatar,
        camera: nextWorld.camera,
        sampleGround: sampleIslandGround,
        checkObstacle: nextWorld.checkObstacle,
        resolveObstacles: nextWorld.resolveObstacles,
        oceanBoundaryRadius: OCEAN_BOUNDARY_RADIUS,
        reducedMotion: reducedMotion.matches,
        onStep: sprint => sfx.playStep(sprint),
        onJump: isDouble => sfx.playJump(isDouble),
        onLand: () => sfx.playLand(),
        onSwimStart: () => {
          sfx.playSplash();
          const st = getStore();
          if (!st.hasSwum) {
            st.hasSwum = true;
            persistStore(st);
            showToast('Kamu kini bisa berenang bebas di perairan sekitar pulau! (Prestasi Perenang terbuka)', 3800);
          }
        },
        onBoundaryHit: () => {
          if (boundaryToastCooldown <= 0) {
            boundaryToastCooldown = 3.2;
            showToast(`Batas pelampung laut Kepulauan Festival (${OCEAN_BOUNDARY_RADIUS}m) tercapai. Kembali ke arah pulau!`, 2800);
          }
        },
      });
      nextController.teleport(0, 12.0, Math.PI);
      const stage = root.querySelector('[data-mg-stage]');
      const rect = stage.getBoundingClientRect();
      nextWorld.resize(rect.width || 1280, rect.height || 720);

      updateLoadingUi({ percent: 93, loaded: MINIGAME_PRELOAD_LIST.length, total: MINIGAME_PRELOAD_LIST.length, stage: 'Menunggu seluruh prop, NPC, kursi & karakter 3D...' });
      await Promise.allSettled([nextWorld.ready, nextAvatar.ready]);
      if (epoch !== mountEpoch || !active) {
        loading3D = false;
        nextWorld.dispose();
        clearMinigameAssetCache();
        return;
      }

      updateLoadingUi({ percent: 95, loaded: MINIGAME_PRELOAD_LIST.length, total: MINIGAME_PRELOAD_LIST.length, stage: 'Mengunggah tekstur & memanaskan shader GPU 360°...' });
      await nextWorld.warmUpGpu?.(info => {
        if (epoch !== mountEpoch || !active) return;
        const frac = info.total ? info.done / info.total : 1;
        const pct = info.phase === 'textures' ? (95 + Math.round(frac * 2)) : (97 + Math.round(frac * 2));
        updateLoadingUi({
          percent: Math.min(99, pct),
          loaded: MINIGAME_PRELOAD_LIST.length,
          total: MINIGAME_PRELOAD_LIST.length,
          stage: info.phase === 'textures'
            ? `Mengunggah tekstur GPU (${info.done}/${info.total})...`
            : `Memanaskan kamera & bayangan (${info.done}/${info.total})...`,
        });
      });
      if (epoch !== mountEpoch || !active) {
        loading3D = false;
        nextWorld.dispose();
        clearMinigameAssetCache();
        return;
      }

      world = nextWorld;
      avatar = nextAvatar;
      controller = nextController;
      const mapCanvas = root.querySelector('[data-mg-minimap]');
      if (mapCanvas && !minimap) {
        minimap = createIslandMinimap({
          canvas: mapCanvas,
          onSetPin: pin => {
            sfx.playClick();
            if (pin) showToast(`Tujuan dipasang di (${Math.round(pin.x)}, ${Math.round(pin.z)})`, 2200);
            else showToast('Tujuan dihapus.', 2000);
            syncHudDynamicParts();
          },
          onOpenMap: () => {
            if (!menuOpen && isPlayState()) toggleFullMap(true);
          },
          isLocked: () => Boolean(document.pointerLockElement),
        });
      }
      controller.step(0.016, 0);
      world.update(0.016, 0, controller.pos);
      world.renderer.render(world.scene, world.camera);
      await new Promise(resolve => requestAnimationFrame(resolve));
      controller.step(0.016, 0.016);
      world.update(0.016, 0.016, controller.pos);
      world.renderer.render(world.scene, world.camera);

      resizeObs = new ResizeObserver(() => {
        if (!world || !active) return;
        const r = stage.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          world.resize(r.width, r.height);
          if (controller?.isShowcaseMode?.()) {
            const wide = r.width > 900;
            controller.setShowcaseMode(true, { offsetRight: wide ? 0.72 : 0, offsetY: wide ? 0 : -0.38 });
          }
          if (menuOpen) paintFullMap2D();
        }
      });
      resizeObs.observe(stage);

      updateLoadingUi({ percent: 100, loaded: MINIGAME_PRELOAD_LIST.length, total: MINIGAME_PRELOAD_LIST.length, stage: 'Kepulauan Festival 3D 2x siap!' });
      await new Promise(resolve => window.setTimeout(resolve, reducedMotion.matches ? 0 : 180));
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
      await finishLoadingOverlay(loading);
      if (epoch !== mountEpoch || !active) return;
      renderHudOverlay();
      if (preloadFailures > 0) {
        showToast(`${preloadFailures} aset 3D gagal dimuat; dunia tetap berjalan dengan tampilan dasar.`, 4200);
      }
      const stInit = getStore();
      const activeQInit = getActiveQuest(stInit);
      minimap?.draw({
        playerPos: controller.pos,
        facingYaw: controller.getFacingYaw?.() ?? 0,
        lanterns: world.lanterns,
        litIds: stInit.litLanterns,
        activeCourier,
        activeQuest: activeQInit && !activeQInit.claimed ? activeQInit : null,
        force: true,
      });
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
      if (!stInit.festivalIntroSeen && !activeModal && !pauseOpen) {
        clearMovementInputs();
        void cutscene.play('prolog');
      }
    } catch (error) {
      console.warn('[minigame] Gagal memuat dunia 3D, beralih ke mode 2D', error);
      loading3D = false;
      clearMinigameAssetCache();
      if (epoch !== mountEpoch || !active) return;
      webglFailed = true;
      if (loading) {
        loading.classList.remove('is-done');
        loading.hidden = true;
      }
      renderFallback2D();
    }
  }

  function stop3D() {
    active = false;
    releasePointerLock();
    if (cutscene.isPlaying()) cutscene.skip();
    voice.stop();
    music.setActive(false);
    clearMovementInputs();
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
    releasePointerLock();
    activeModal = null;
    exitTriggerEl = null;
    menuOpen = false;
    pauseOpen = false;
    pauseView = 'main';
    photoMode = false;
    nearestItem = null;
    dragCam.pointerId = null;
    pendingStoryQueue = [];
    cutscene.dispose();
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
    if (loading) {
      loading.classList.remove('is-done');
      loading.hidden = false;
    }
    updateLoadingUi({ percent: 0, loaded: 0, total: MINIGAME_PRELOAD_LIST.length, stage: 'Menyiapkan pulau dan karakter 3D...' });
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
      window.addEventListener('blur', clearMovementInputs);
      window.addEventListener('pointerdown', () => music.unlockAndPlay(), { capture: true, passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearMovementInputs();
        else music.unlockAndPlay();
      });
      document.addEventListener('pointerlockchange', onPointerLockChange);
      document.addEventListener('pointerlockerror', onPointerLockError);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('beforeunload', releasePointerLock);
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
      night: world ? Number(world.getNightFactor().toFixed(3)) : 0,
      yaw: controller ? Number(controller.camState.yaw.toFixed(3)) : null,
      seated: Boolean(controller?.isSeated?.()),
    }),
  };
}
