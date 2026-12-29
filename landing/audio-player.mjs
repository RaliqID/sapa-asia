const MANIFEST_URL = '/landing/media/audio/manifest.json';

let manifestCache = null;
let manifestPromise = null;
let activeAudio = null;
let activeButton = null;
let playbackSeq = 0;
let activityListener = null;

export function setAudioActivityListener(listener) {
  activityListener = typeof listener === 'function' ? listener : null;
}

function notifyAudioActivity(active) {
  try { activityListener?.(Boolean(active)); } catch { /* listener errors must not break audio */ }
}

function normalizeText(text) {
  return String(text ?? '')
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\s+/g, ' ');
}

function normalizeLang(lang) {
  return String(lang ?? 'id-ID').trim().toLowerCase();
}

export function clearActiveAudioState() {
  playbackSeq += 1;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio element teardown errors.
    }
    activeAudio = null;
  }
  if (activeButton) {
    activeButton.classList.remove('is-speaking');
    activeButton = null;
  }
  notifyAudioActivity(false);
}

const LANG_ALIASES = new Map([
  ['prs', 'fa'],
  ['fil', 'tl'],
  ['nb', 'no'],
  ['he', 'iw'],
]);

function baseLangKey(normLang) {
  const base = normLang.split('-')[0];
  return LANG_ALIASES.get(base) || base;
}

export function resolveAudioClipUrl(text, lang, manifest = manifestCache) {
  const entries = manifest?.entries;
  if (!entries || typeof entries !== 'object') return null;
  const cleanText = normalizeText(text);
  if (!cleanText) return null;
  const normLang = normalizeLang(lang);
  const exact = entries[`${normLang}|${cleanText}`];
  if (exact) return exact;
  const baseLang = baseLangKey(normLang);
  if (baseLang && baseLang !== normLang) {
    const baseHit = entries[`${baseLang}|${cleanText}`];
    if (baseHit) return baseHit;
  }
  // Allow matching dual greetings stored with "/" or Arabic text stored with tashkeel diacritics.
  for (const [k, url] of Object.entries(entries)) {
    const sep = k.indexOf('|');
    if (sep <= 0) continue;
    const kLang = k.slice(0, sep);
    if (kLang !== normLang && baseLangKey(kLang) !== baseLang) continue;
    const kText = normalizeText(k.slice(sep + 1));
    if (kText === cleanText) return url;
    if (kText.includes(' / ') && kText.split(' / ')[0].trim() === cleanText) return url;
  }
  return null;
}

export function preloadAudioManifest() {
  if (manifestCache) return Promise.resolve(manifestCache);
  if (manifestPromise) return manifestPromise;
  if (typeof fetch !== 'function') return Promise.resolve(null);
  manifestPromise = fetch(MANIFEST_URL)
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      if (data && typeof data === 'object' && data.entries) {
        manifestCache = data;
      }
      return manifestCache;
    })
    .catch(() => null);
  return manifestPromise;
}

function startAudioPlayback(url, { button, rate, onFallback, onFinish, text, lang }) {
  if (typeof Audio === 'undefined') {
    onFallback?.(text, lang, button, rate);
    return;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.playbackRate = Math.max(0.5, Math.min(1.5, Number(rate) || 1));
    activeAudio = audio;
    activeButton = button || null;
    if (activeButton) activeButton.classList.add('is-speaking');
    notifyAudioActivity(true);

    let fellBack = false;
    const finish = notify => {
      if (activeAudio === audio) {
        activeAudio = null;
        if (activeButton) activeButton.classList.remove('is-speaking');
        activeButton = null;
        notifyAudioActivity(false);
      }
      if (notify) onFinish?.(button);
    };
    audio.addEventListener('ended', () => finish(true), { once: true });
    audio.addEventListener('error', () => {
      finish(false);
      if (!fellBack) {
        fellBack = true;
        onFallback?.(text, lang, button, rate);
      }
    }, { once: true });

    const played = audio.play();
    if (played && typeof played.catch === 'function') {
      played.catch(() => {
        finish(false);
        if (!fellBack) {
          fellBack = true;
          onFallback?.(text, lang, button, rate);
        }
      });
    }
  } catch {
    clearActiveAudioState();
    onFallback?.(text, lang, button, rate);
  }
}

export function playPhraseWithManifest(text, lang, { button = null, rate = 1, onFallback, onFinish } = {}) {
  const cleanText = normalizeText(text);
  if (!cleanText) return false;
  clearActiveAudioState();
  const mySeq = playbackSeq;

  const cachedUrl = resolveAudioClipUrl(cleanText, lang, manifestCache);
  if (cachedUrl) {
    startAudioPlayback(cachedUrl, { button, rate, onFallback, onFinish, text: cleanText, lang });
    return true;
  }

  if (manifestCache) {
    onFallback?.(cleanText, lang, button, rate);
    return false;
  }

  preloadAudioManifest().then(loaded => {
    if (mySeq !== playbackSeq) return;
    const url = resolveAudioClipUrl(cleanText, lang, loaded);
    if (url) startAudioPlayback(url, { button, rate, onFallback, onFinish, text: cleanText, lang });
    else onFallback?.(cleanText, lang, button, rate);
  });
  return true;
}

export function hasStaticAudioPlayer() {
  return typeof Audio !== 'undefined';
}

export function hasStaticAudioClip(text, lang) {
  return Boolean(resolveAudioClipUrl(text, lang, manifestCache));
}
