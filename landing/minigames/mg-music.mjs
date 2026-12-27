// Firelit Tavern & Winter Village Soundtrack Engine (volume slider, playlist & order modes)

const FIRELIT_TAVERN_URL = new URL('../media/minigame/music/firelit-tavern.mp3', import.meta.url).href;
const MASTER_GAIN = 1.8;

export const VILLAGE_MUSIC_TRACKS = [
  { id: 'firelit-tavern', title: 'Firelit Tavern', rate: 1.0, gain: 0.72 },
  { id: 'winter-hearth', title: 'Perapian Salju', rate: 0.92, gain: 0.66 },
  { id: 'lantern-breeze', title: 'Angin Lentera', rate: 1.06, gain: 0.68 },
];

export function createVillageMusicEngine() {
  let audio = null;
  let fadeRaf = 0;
  let enabled = true;
  let active = false;
  let nightMode = false;
  let ducked = false;
  let volume = 0.5;
  let trackIndex = 0;
  let orderMode = 'order'; // 'order' | 'shuffle' | 'repeat'

  function currentTrack() {
    return VILLAGE_MUSIC_TRACKS[trackIndex % VILLAGE_MUSIC_TRACKS.length];
  }

  function targetVolume() {
    if (!active || !enabled || volume <= 0.005 || document.hidden) return 0;
    const base = volume * currentTrack().gain * MASTER_GAIN * (nightMode ? 0.85 : 1.0);
    return Math.min(1, ducked ? base * 0.24 : base);
  }

  function applyTrackProps() {
    if (!audio) return;
    const t = currentTrack();
    audio.playbackRate = t.rate;
    audio.loop = orderMode === 'repeat';
  }

  function advanceTrack(dir = 1) {
    const len = VILLAGE_MUSIC_TRACKS.length;
    if (orderMode === 'shuffle' && len > 1) {
      let next = trackIndex;
      while (next === trackIndex) next = Math.floor(Math.random() * len);
      trackIndex = next;
    } else {
      trackIndex = (trackIndex + dir + len) % len;
    }
    applyTrackProps();
    if (audio) {
      audio.currentTime = 0;
      if (active && enabled && volume > 0.005) {
        void audio.play().then(() => animateVolume()).catch(() => undefined);
      }
    }
    return trackIndex;
  }

  function ensureAudio() {
    if (audio) return audio;
    const el = new Audio(FIRELIT_TAVERN_URL);
    el.preload = 'none';
    el.volume = 0;
    el.addEventListener('ended', () => {
      if (orderMode !== 'repeat') advanceTrack(1);
    });
    audio = el;
    applyTrackProps();
    return el;
  }

  function animateVolume() {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const step = () => {
      if (!audio) { fadeRaf = 0; return; }
      const goal = targetVolume();
      const diff = goal - audio.volume;
      if (Math.abs(diff) < 0.012) {
        audio.volume = goal;
        if (goal === 0 && !audio.paused) audio.pause();
        fadeRaf = 0;
        return;
      }
      audio.volume = Math.max(0, Math.min(1, audio.volume + diff * 0.16));
      fadeRaf = requestAnimationFrame(step);
    };
    fadeRaf = requestAnimationFrame(step);
  }

  function unlockAndPlay() {
    if (!active || !enabled || volume <= 0.005 || document.hidden) return;
    const el = ensureAudio();
    applyTrackProps();
    if (el.paused) {
      void el.play().then(() => animateVolume()).catch(() => undefined);
    } else {
      animateVolume();
    }
  }

  function setActive(flag) {
    active = Boolean(flag);
    if (!active) animateVolume();
    else if (enabled && volume > 0.005) unlockAndPlay();
  }

  function setEnabled(flag) {
    enabled = Boolean(flag);
    if (enabled && active && volume > 0.005) unlockAndPlay();
    else animateVolume();
  }

  function setVolume(nextVol) {
    volume = Math.max(0, Math.min(1, Number(nextVol) || 0));
    enabled = volume > 0.005;
    if (enabled && active) unlockAndPlay();
    else animateVolume();
  }

  function setTrack(idx) {
    const len = VILLAGE_MUSIC_TRACKS.length;
    trackIndex = ((Number(idx) || 0) % len + len) % len;
    applyTrackProps();
    if (audio && active && enabled && volume > 0.005) {
      audio.currentTime = 0;
      void audio.play().then(() => animateVolume()).catch(() => undefined);
    }
    return trackIndex;
  }

  function setOrderMode(mode) {
    if (['order', 'shuffle', 'repeat'].includes(mode)) {
      orderMode = mode;
      applyTrackProps();
    }
  }

  function setNightMode(flag) {
    nightMode = Boolean(flag);
    animateVolume();
  }

  function setDucking(flag) {
    ducked = Boolean(flag);
    animateVolume();
  }

  function dispose() {
    active = false;
    ducked = false;
    if (fadeRaf) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = 0;
    }
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio = null;
    }
  }

  return {
    unlockAndPlay,
    setActive,
    setEnabled,
    setVolume,
    setTrack,
    nextTrack: () => advanceTrack(1),
    prevTrack: () => advanceTrack(-1),
    setOrderMode,
    setNightMode,
    setDucking,
    getState: () => ({
      enabled,
      volume,
      trackIndex,
      track: currentTrack(),
      trackCount: VILLAGE_MUSIC_TRACKS.length,
      orderMode,
    }),
    isEnabled: () => enabled && volume > 0.005,
    dispose,
  };
}
