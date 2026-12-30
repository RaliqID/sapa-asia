// Pulau Festival 3D soundtrack engine: 4 calm CC0 fantasy tracks mastered uniformly to ~-20.9 LUFS.
// Track 1: "Fantasy: Rising Moon" by RandomMind (CC0), https://opengameart.org/content/fantasy-rising-moon
// Track 2: "A New Town (RPG Theme)" by cynicmusic (CC0), https://opengameart.org/content/a-new-town-rpg-theme
// Track 3: "Town Theme RPG" by cynicmusic (CC0), https://opengameart.org/content/town-theme-rpg
// Track 4: "The Field of Dreams" by pauliuw (CC0), https://opengameart.org/content/the-field-of-dreams

const BGM_MAX_GAIN = 0.72;

export function computePerceptualMusicGain(linearVolume) {
  const v = Math.max(0, Math.min(1, Number(linearVolume) || 0));
  if (v <= 0.005) return 0;
  return Math.pow(v, 2.2);
}

export const VILLAGE_MUSIC_TRACKS = [
  { id: 'rising-moon', title: 'Rising Moon', src: new URL('../media/minigame/music/rising-moon.mp3', import.meta.url).href, gain: 0.92 },
  { id: 'a-new-town', title: 'A New Town', src: new URL('../media/minigame/music/a-new-town.mp3', import.meta.url).href, gain: 0.92 },
  { id: 'town-theme', title: 'Town Theme', src: new URL('../media/minigame/music/town-theme.mp3', import.meta.url).href, gain: 0.9 },
  { id: 'field-of-dreams', title: 'Field of Dreams', src: new URL('../media/minigame/music/field-of-dreams.mp3', import.meta.url).href, gain: 0.92 },
];

export function createVillageMusicEngine() {
  let audio = null;
  let loadedTrackIndex = -1;
  let errorStreak = 0;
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
    const base = computePerceptualMusicGain(volume) * currentTrack().gain * BGM_MAX_GAIN * (nightMode ? 0.85 : 1.0);
    return Math.min(1, ducked ? base * 0.24 : base);
  }

  function startPlayback() {
    if (!audio || !active || !enabled || volume <= 0.005) return;
    void audio.play().then(() => animateVolume()).catch(error => {
      if (error?.name !== 'AbortError') console.warn('[minigame music] play ditolak', error?.name || error);
    });
  }

  function loadTrackSource() {
    const el = ensureAudio();
    const track = currentTrack();
    el.loop = orderMode === 'repeat';
    if (loadedTrackIndex !== trackIndex) {
      loadedTrackIndex = trackIndex;
      el.src = track.src;
      el.load();
    }
    return el;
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
    if (!audio) {
      applyLoopFlag();
      return trackIndex;
    }
    loadTrackSource();
    audio.currentTime = 0;
    startPlayback();
    return trackIndex;
  }

  function applyLoopFlag() {
    if (audio) audio.loop = orderMode === 'repeat';
  }

  function ensureAudio() {
    if (audio) return audio;
    const el = new Audio();
    el.preload = 'none';
    el.volume = 0;
    el.addEventListener('ended', () => {
      if (orderMode !== 'repeat') advanceTrack(1);
    });
    el.addEventListener('playing', () => { errorStreak = 0; });
    el.addEventListener('error', () => {
      errorStreak += 1;
      console.warn('[minigame music] gagal memuat trek', currentTrack().id);
      if (errorStreak >= VILLAGE_MUSIC_TRACKS.length) {
        audio = null;
        loadedTrackIndex = -1;
        return;
      }
      if (orderMode === 'repeat') {
        applyLoopFlag();
        return;
      }
      advanceTrack(1);
    });
    audio = el;
    return el;
  }

  function animateVolume() {
    if (fadeRaf) cancelAnimationFrame(fadeRaf);
    const step = () => {
      if (!audio) { fadeRaf = 0; return; }
      const goal = targetVolume();
      const diff = goal - audio.volume;
      if (Math.abs(diff) < 0.0015) {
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
    const el = loadTrackSource();
    if (el.paused) startPlayback();
    else animateVolume();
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
    if (!audio) {
      applyLoopFlag();
      return trackIndex;
    }
    loadTrackSource();
    audio.currentTime = 0;
    if (active && enabled && volume > 0.005) startPlayback();
    return trackIndex;
  }

  function setOrderMode(mode) {
    if (['order', 'shuffle', 'repeat'].includes(mode)) {
      orderMode = mode;
      applyLoopFlag();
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
      loadedTrackIndex = -1;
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
