import { escapeHtml } from '../dashboard-prefs.mjs';

export const FESTIVAL_SEAL_IDS = ['center', 'east', 'west', 'north', 'south'];

export const SEAL_META = {
  center: { id: 'center', name: 'Cahaya Lentera', virtue: 'Sapaan', guardian: 'Nara', island: 'Kota Kanal Nusantara', color: '#eab354', task: 'Nyalakan 3 lentera kuis di alun-alun' },
  east: { id: 'east', name: 'Cahaya Teh', virtue: 'Ketulusan', guardian: 'Sensei Hana', island: 'Tanjung Sakura & Teh', color: '#e595a9', task: 'Selesaikan 1 Upacara Teh' },
  west: { id: 'west', name: 'Cahaya Rempah', virtue: 'Berbagi', guardian: 'Astronom Farid', island: 'Bazar & Observatorium', color: '#d97848', task: '1 pesanan Ramen + 1 transaksi Kios' },
  north: { id: 'north', name: 'Cahaya Angin', virtue: 'Keberanian', guardian: 'Penjaga Tenzin', island: 'Bukit Balai & Kincir', color: '#4ea88a', task: 'Masuk Balai Agung + 1 Katapel' },
  south: { id: 'south', name: 'Cahaya Samudra', virtue: 'Persaudaraan', guardian: 'Nakhoda Bima', island: 'Dermaga Jalur Sutra', color: '#5c94cc', task: 'Antar 1 paket Kurir Antar-Pulau' },
};

const MANIFEST_URL = new URL('../media/minigame/voices/cutscene-manifest.json', import.meta.url).href;
const VOICES_BASE = new URL('../media/minigame/voices/', import.meta.url).href;

export const CUTSCENE_SCRIPTS = {
  prolog: {
    id: 'prolog',
    title: 'Badai di Pulau Festival',
    sky: 'malam',
    storm: true,
    shots: [
      {
        clipId: 'cutscene-prolog-01',
        speaker: 'Narrator',
        role: 'Prolog · Malam Badai',
        line: 'A monsoon storm swept across the Festival Isles! In an instant, all five Great Lanterns went dark before the grand celebration.',
        fromPos: [26, 22, 86],
        toPos: [8, 13, 44],
        fromLook: [0, 3, -6],
        toLook: [0, 3.5, -18],
        duration: 8.2,
      },
      {
        clipId: 'cutscene-prolog-02',
        speaker: 'Narrator',
        role: 'Misi Utama',
        line: 'Without those five lights, ships and travelers from across Asia cannot find their way to the Grand Hall.',
        fromPos: [24, 14, 18],
        toPos: [-16, 12, -20],
        fromLook: [0, 5, -76],
        toLook: [0, 7, -76],
        duration: 6.7,
      },
      {
        clipId: 'cutscene-prolog-03',
        speaker: 'Nara',
        role: 'Pemandu Pulau',
        portrait: '/landing/media/nara-map.webp',
        line: 'Thank goodness you made it! Five guardians need your help to relight the lanterns across their islands.',
        fromPos: [2.8, 3.9, 1.5],
        toPos: [1.3, 3.2, -3.4],
        fromLook: [0, 2.5, -9.5],
        toLook: [0, 2.4, -9.5],
        duration: 5.9,
      },
      {
        clipId: 'cutscene-prolog-04',
        speaker: 'Nara',
        role: 'Siap Berangkat?',
        portrait: '/landing/media/nara-wave.webp',
        line: 'Finish one quick challenge for each guardian to awaken their light. Ready to begin?',
        fromPos: [-2.8, 2.8, -5.6],
        toPos: [2.0, 3.1, -5.4],
        fromLook: [0, 1.45, -9.5],
        toLook: [0, 1.45, -9.5],
        duration: 5.4,
        choices: [
          { id: 'go', label: "Let's light all five!", replySpeaker: 'Nara', replyClip: 'cutscene-prolog-reply-a', replyLine: 'Awesome! Follow the compass to the nearest guardian.' },
          { id: 'where', label: 'Which island should I visit first?', replySpeaker: 'Nara', replyClip: 'cutscene-prolog-reply-b', replyLine: 'Up to you! Start close by and light three quiz lanterns right here in the square.' },
        ],
      },
    ],
  },
  'seal-center': {
    id: 'seal-center',
    title: 'Cahaya Lentera Menyala',
    sealId: 'center',
    fx: { lanternsAt: [0, 3, -6], count: 4 },
    shots: [
      {
        clipId: 'cutscene-center-01',
        speaker: 'Narrator',
        role: 'Cahaya Lentera · Kota Kanal',
        portrait: '/landing/media/nara-stamp.webp',
        line: 'The square lanterns shine once more! One light restored. Onward to the next island!',
        fromPos: [6, 5.5, 4],
        toPos: [0, 6.2, 8],
        fromLook: [0, 3.0, -9.5],
        toLook: [0, 4.5, -18],
        duration: 5.4,
        badgeId: 'center',
      },
    ],
  },
  'seal-east': {
    id: 'seal-east',
    title: 'Cahaya Teh Menyala',
    sealId: 'east',
    fx: { lanternsAt: [76, 4, 2], count: 4 },
    shots: [
      {
        clipId: 'cutscene-east-01',
        speaker: 'Sensei Hana',
        role: 'Cahaya Teh · Tanjung Sakura',
        line: 'A flawless cup of tea! The Sakura Cape lantern now burns bright for our guests!',
        fromPos: [56, 6.5, 18],
        toPos: [62, 5.2, 14],
        fromLook: [74, 3.2, 6],
        toLook: [82, 4.2, 2],
        duration: 5.1,
        badgeId: 'east',
      },
    ],
  },
  'seal-west': {
    id: 'seal-west',
    title: 'Cahaya Rempah Menyala',
    sealId: 'west',
    fx: { lanternsAt: [-78, 4, -22], count: 4 },
    shots: [
      {
        clipId: 'cutscene-west-01',
        speaker: 'Astronomer Farid',
        role: 'Cahaya Rempah · Pulau Barat',
        line: 'Hot ramen served and a trade well done! The western bazaar lantern is alive again!',
        fromPos: [-60, 7.5, -6],
        toPos: [-68, 6.0, -14],
        fromLook: [-78, 3.5, -28],
        toLook: [-78, 4.5, -28],
        duration: 4.8,
        badgeId: 'west',
      },
    ],
  },
  'seal-north': {
    id: 'seal-north',
    title: 'Cahaya Angin Menyala',
    sealId: 'north',
    fx: { lanternsAt: [-34, 6, -86], count: 4 },
    shots: [
      {
        clipId: 'cutscene-north-01',
        speaker: 'Guardian Tenzin',
        role: 'Cahaya Angin · Bukit Kincir',
        line: 'What a launch! The northern breeze carries the Wind Light straight to the Grand Hall!',
        fromPos: [-16, 12, -62],
        toPos: [-26, 9, -74],
        fromLook: [-42, 5.5, -96],
        toLook: [-46, 6.5, -104],
        duration: 5.5,
        badgeId: 'north',
      },
    ],
  },
  'seal-south': {
    id: 'seal-south',
    title: 'Cahaya Samudra Menyala',
    sealId: 'south',
    fx: { lanternsAt: [12, 4, 78], count: 4 },
    shots: [
      {
        clipId: 'cutscene-south-01',
        speaker: 'Captain Bima',
        role: 'Cahaya Samudra · Dermaga',
        line: 'Delivery right on time! The harbor lantern glows again, and the Phinisi is ready for the festival!',
        fromPos: [28, 8.5, 62],
        toPos: [20, 6.0, 68],
        fromLook: [10, 3.2, 82],
        toLook: [0, 3.8, 92],
        duration: 6.2,
        badgeId: 'south',
      },
    ],
  },
  'mid-twist': {
    id: 'mid-twist',
    title: 'Badai Mulai Reda',
    sky: 'senja',
    shots: [
      {
        clipId: 'cutscene-mid-01',
        speaker: 'Narrator',
        role: '3 dari 5 Cahaya Menyala',
        line: 'The storm clouds are breaking! Three Great Lanterns shine bright. Only two islands left before the grand finale!',
        fromPos: [14, 12, 16],
        toPos: [-10, 18, -12],
        fromLook: [0, 4, -22],
        toLook: [0, 7, -76],
        duration: 7.3,
      },
    ],
  },
  finale: {
    id: 'finale',
    title: 'Malam Puncak Balai Agung',
    sky: 'malam',
    fx: { fireworksAt: [[0, -64], [-18, -72], [18, -72]], lanternsAt: [0, 6, -54], count: 10 },
    shots: [
      {
        clipId: 'cutscene-finale-01',
        speaker: 'Narrator',
        role: '5 dari 5 Cahaya Menyala',
        line: 'The storm has passed! All five Great Lanterns unite, lighting the night sky above the Grand Hall!',
        fromPos: [26, 16, -24],
        toPos: [12, 13, -44],
        fromLook: [0, 8, -76],
        toLook: [0, 10, -76],
        duration: 6.3,
      },
      {
        clipId: 'cutscene-finale-02',
        speaker: 'Nara',
        role: 'Duta Festival Asia',
        portrait: '/landing/media/nara-peak.webp',
        line: 'We did it! The whole archipelago glows again because of you. Welcome, Ambassador of the Asia Festival!',
        fromPos: [-16, 14, -46],
        toPos: [0, 18, -22],
        fromLook: [0, 12, -76],
        toLook: [0, 14, -76],
        duration: 6.5,
      },
    ],
  },
};

export function checkFestivalSealUnlocks(store) {
  const s = store || {};
  return {
    center: (s.litLanterns?.length || 0) >= 3,
    east: (s.teaCeremonies?.length || 0) >= 1,
    west: (s.servedStalls?.length || 0) >= 1 && (s.shopCurrencies?.length || 0) >= 1,
    north: Boolean(s.visitedHouses?.includes('grand-hall')) && (s.catapultLaunches || 0) >= 1,
    south: (s.courierDeliveries?.length || 0) >= 1,
  };
}

export function countLitSeals(store) {
  const seals = store?.festivalSeals || {};
  let litCount = 0;
  let starCount = 0;
  for (const id of FESTIVAL_SEAL_IDS) {
    if (seals[id]?.lit) litCount += 1;
    starCount += Math.min(1, Number(seals[id]?.stars) || 0);
  }
  return { litCount, total: FESTIVAL_SEAL_IDS.length, starCount };
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2;
}

function lerpNum(a, b, t) {
  return a + (b - a) * t;
}

export function createCutsceneController({
  root,
  getWorld,
  getMusic,
  getSfx,
  getStore,
  reducedMotion,
  canStart,
  onChoice,
  onFinished,
}) {
  let manifestClips = null;
  let manifestPromise = null;
  let layerEl = null;
  let active = null;
  let loadingPlay = false;
  let audioEl = null;
  let savedMusicVol = null;
  let fxTimer = 0;

  function ensureLayer() {
    if (layerEl && layerEl.isConnected) return layerEl;
    const stage = root.querySelector('[data-mg-stage]');
    if (!stage) return null;
    const el = document.createElement('div');
    el.className = 'mg-cutscene';
    el.dataset.mgCutscene = '';
    el.hidden = true;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', 'Adegan cerita Pulau Festival');
    stage.appendChild(el);
    layerEl = el;
    return el;
  }

  function loadManifest() {
    if (!manifestPromise) {
      manifestPromise = fetch(MANIFEST_URL)
        .then(r => (r.ok ? r.json() : null))
        .then(j => {
          manifestClips = new Set(Array.isArray(j?.clips) ? j.clips : []);
          return manifestClips;
        })
        .catch(() => {
          manifestClips = new Set();
          return manifestClips;
        });
    }
    return manifestPromise;
  }

  function stopAudio() {
    if (!audioEl) return;
    audioEl.volume = 0;
    audioEl.pause();
    audioEl.onended = null;
    audioEl.onerror = null;
    audioEl.removeAttribute('src');
    audioEl.load();
    audioEl = null;
  }

  function restoreMusic() {
    const music = getMusic?.();
    if (music && savedMusicVol !== null) {
      music.setDucking?.(false);
      savedMusicVol = null;
    }
  }

  function duckMusic() {
    const music = getMusic?.();
    if (!music || savedMusicVol !== null) return;
    savedMusicVol = true;
    music.setDucking?.(true);
  }

  function playBakedVoice(clipId, onDone) {
    stopAudio();
    const st = getStore?.();
    if (!clipId || st?.voiceEnabled === false || !manifestClips?.has(clipId)) return false;
    const el = new Audio(`${VOICES_BASE}${clipId}.mp3`);
    el.volume = 0.98;
    audioEl = el;
    el.onended = () => { if (audioEl === el) { audioEl = null; onDone?.(); } };
    el.onerror = () => { if (audioEl === el) { audioEl = null; onDone?.(); } };
    void el.play().catch(() => { if (audioEl === el) { audioEl = null; onDone?.(); } });
    return true;
  }

  function renderShotUi(shot, override = null) {
    const el = ensureLayer();
    if (!el || !active) return;
    const speaker = override?.speaker || shot.speaker;
    const role = override?.role || shot.role || active.script.title;
    const line = override?.line || shot.line;
    const badge = !override && shot.badgeId ? SEAL_META[shot.badgeId] : null;
    const showChoices = !override && Array.isArray(shot.choices) && shot.choices.length > 0;
    const clipId = override?.clipId || shot.clipId;
    const hasAudio = Boolean(manifestClips?.has(clipId));
    el.classList.toggle('is-storm', Boolean(active.script.storm));
    el.innerHTML = `
      ${active.script.storm ? '<div class="mg-cine-storm" aria-hidden="true"></div><div class="mg-cine-flash" aria-hidden="true"></div>' : ''}
      <div class="mg-cine-bar mg-cine-bar--top" aria-hidden="true"></div>
      <div class="mg-cine-bar mg-cine-bar--bottom" aria-hidden="true"></div>
      <div class="mg-cine-top">
        <span class="mg-cine-chapter">${escapeHtml(active.script.title)}</span>
        <button type="button" class="mg-cine-skip" data-mg-cine-skip>Lewati <kbd>Esc</kbd></button>
      </div>
      ${badge ? `<aside class="mg-cine-letter" style="border-color:${escapeHtml(badge.color)}" aria-label="${escapeHtml(badge.name)}"><span>${escapeHtml(badge.island)}</span><p><strong>${escapeHtml(badge.name)}</strong> menyala! (${escapeHtml(badge.virtue)})</p></aside>` : ''}
      <div class="mg-cine-sub">
        ${shot.portrait ? `<img class="mg-cine-portrait" src="${escapeHtml(shot.portrait)}" alt="${escapeHtml(speaker)}" width="64" height="64">` : ''}
        <div class="mg-cine-copy">
          <div class="mg-cine-speaker">
            <strong>${escapeHtml(speaker)}</strong>
            <span>${escapeHtml(role)}</span>
            ${hasAudio ? '<i class="mg-cine-voice-dot" title="Rekaman suara aktif"></i>' : ''}
          </div>
          <p class="mg-cine-line">&ldquo;${escapeHtml(line)}&rdquo;</p>
          ${showChoices
            ? `<div class="mg-cine-choices">${shot.choices.map(c => `<button type="button" class="mg-cine-choice" data-mg-cine-choice="${escapeHtml(c.id)}">${escapeHtml(c.label)}</button>`).join('')}</div>`
            : `<button type="button" class="mg-cine-next" data-mg-cine-next>${active.index < active.script.shots.length - 1 || override ? 'Lanjut' : 'Selesai'}</button>`}
        </div>
      </div>
    `;
    el.hidden = false;
    el.querySelector('[data-mg-cine-skip]')?.addEventListener('click', () => finish(true));
    el.querySelector('[data-mg-cine-next]')?.addEventListener('click', () => advance());
    el.querySelectorAll('[data-mg-cine-choice]').forEach(btn => {
      btn.addEventListener('click', () => {
        const picked = shot.choices.find(c => c.id === btn.dataset.mgCineChoice);
        if (!picked || !active) return;
        getSfx?.()?.playClick?.();
        onChoice?.(active.script.id, picked.id);
        active.waitingChoice = false;
        active.inReply = true;
        active.shotElapsed = 0;
        active.audioDone = false;
        active.audioActive = playBakedVoice(picked.replyClip, () => { if (active) active.audioDone = true; });
        renderShotUi(shot, { speaker: picked.replySpeaker, role: 'Reaksi', line: picked.replyLine, clipId: picked.replyClip });
      });
    });
  }

  function startShot(index) {
    if (!active) return;
    const shot = active.script.shots[index];
    if (!shot) { finish(false); return; }
    active.index = index;
    active.shotElapsed = 0;
    active.inReply = false;
    active.waitingChoice = Array.isArray(shot.choices) && shot.choices.length > 0;
    active.audioDone = false;
    active.audioActive = playBakedVoice(shot.clipId, () => { if (active) active.audioDone = true; });
    renderShotUi(shot);
  }

  function advance() {
    if (!active) return;
    if (active.waitingChoice) return;
    getSfx?.()?.playClick?.();
    stopAudio();
    if (active.index < active.script.shots.length - 1) startShot(active.index + 1);
    else finish(false);
  }

  function finish(skipped) {
    if (!active) return;
    const doneId = active.script.id;
    active = null;
    stopAudio();
    restoreMusic();
    if (layerEl) {
      layerEl.hidden = true;
      layerEl.classList.remove('is-storm');
      layerEl.innerHTML = '';
    }
    root.querySelector('[data-mg-stage]')?.classList.remove('is-cutscene');
    onFinished?.(doneId, { skipped: Boolean(skipped) });
  }

  async function play(scriptId) {
    const script = CUTSCENE_SCRIPTS[scriptId];
    if (!script) return false;
    loadingPlay = true;
    try {
      await loadManifest();
      if (canStart && !canStart(scriptId)) return false;
      const world = getWorld?.();
      if (!world) return false;
      if (active) finish(true);
      active = { script, index: 0, shotElapsed: 0, inReply: false, waitingChoice: false, audioActive: false, audioDone: false };
      fxTimer = 0;
      root.querySelector('[data-mg-stage]')?.classList.add('is-cutscene');
      duckMusic();
      if (script.sky && world.setSkyMood) world.setSkyMood(script.sky);
      if (script.fx?.lanternsAt) {
        const [lx, ly, lz] = script.fx.lanternsAt;
        world.launchSkyLanterns?.(lx, ly, lz, script.fx.count || 4);
      }
      if (script.fx?.fireworksAt) {
        getSfx?.()?.playFirework?.();
        for (const [fx, fz] of script.fx.fireworksAt) world.launchFireworks?.(fx, fz);
      } else if (script.sealId) {
        getSfx?.()?.playChime?.();
      }
      startShot(0);
      return true;
    } finally {
      loadingPlay = false;
    }
  }

  function step(dt) {
    if (!active) return false;
    const world = getWorld?.();
    const shot = active.script.shots[active.index];
    if (!world || !shot) return false;

    active.shotElapsed += dt;
    const rawT = Math.min(1, active.shotElapsed / Math.max(0.5, shot.duration));
    const t = reducedMotion?.matches ? 1 : easeInOutCubic(rawT);
    world.camera.position.set(
      lerpNum(shot.fromPos[0], shot.toPos[0], t),
      lerpNum(shot.fromPos[1], shot.toPos[1], t),
      lerpNum(shot.fromPos[2], shot.toPos[2], t),
    );
    world.camera.lookAt(
      lerpNum(shot.fromLook[0], shot.toLook[0], t),
      lerpNum(shot.fromLook[1], shot.toLook[1], t),
      lerpNum(shot.fromLook[2], shot.toLook[2], t),
    );

    if (active.script.id === 'finale') {
      fxTimer += dt;
      if (fxTimer >= 2.2) {
        fxTimer = 0;
        world.launchFireworks?.((Math.random() - 0.5) * 34, -68 + (Math.random() - 0.5) * 14);
      }
    }

    if (!active.waitingChoice) {
      const minDur = active.inReply ? 4.0 : shot.duration;
      const doneByAudio = active.audioActive && active.audioDone && active.shotElapsed >= 1.5;
      const doneByTimer = (!active.audioActive || active.audioDone) && active.shotElapsed >= minDur;
      if (doneByAudio || doneByTimer) advance();
    }
    return true;
  }

  function dispose() {
    if (active) {
      active = null;
      stopAudio();
      restoreMusic();
    }
    layerEl?.remove();
    layerEl = null;
  }

  return {
    play,
    step,
    advance,
    skip: () => finish(true),
    isPlaying: () => Boolean(active || loadingPlay),
    getActiveId: () => active?.script.id || null,
    dispose,
  };
}
