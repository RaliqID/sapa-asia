import {
  clearActiveAudioState,
  playPhraseWithManifest,
  preloadAudioManifest,
} from '../audio-player.mjs';

const langFallback = new Map([
  ['ja', 'ja-JP'],
  ['id', 'id-ID'],
  ['ko', 'ko-KR'],
  ['tr', 'tr-TR'],
  ['ar', 'ar-SA'],
  ['ms', 'ms-MY'],
  ['en', 'en-SG'],
  ['zh', 'zh-CN'],
  ['th', 'th-TH'],
  ['vi', 'vi-VN'],
  ['hi', 'hi-IN'],
  ['fa', 'fa-IR'],
  ['prs', 'fa-IR'],
  ['tl', 'tl-PH'],
]);

function normalizeLang(lang) {
  const clean = (lang || '').trim();
  if (!clean) return 'id-ID';
  const base = clean.toLowerCase().split('-')[0];
  return clean.includes('-') ? clean : (langFallback.get(base) ?? clean);
}

function pickVoice(voices, targetLang) {
  if (!Array.isArray(voices) || !voices.length) return null;
  const exact = targetLang.toLowerCase();
  const base = exact.split('-')[0];
  return voices.find(voice => voice.lang?.toLowerCase() === exact)
    ?? voices.find(voice => voice.lang?.toLowerCase().startsWith(base + '-'))
    ?? voices.find(voice => voice.lang?.toLowerCase() === base)
    ?? null;
}

function mountPhraseAudio() {
  preloadAudioManifest();
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let activeButton = null;
  let slowMode = false;
  try { slowMode = sessionStorage.getItem('sapa-asia.profile-slow') === '1'; } catch { /* ignore */ }

  const syncSlowButtons = () => {
    document.querySelectorAll('[data-speak-slow]').forEach(el => {
      el.setAttribute('aria-pressed', slowMode ? 'true' : 'false');
      el.textContent = slowMode ? '0.75×' : '1.0×';
      el.classList.toggle('is-active', slowMode);
    });
  };

  if (typeof document !== 'undefined') {
    document.querySelectorAll('.phrase-audio-row').forEach(row => {
      if (row.querySelector('[data-speak-slow]')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phrase-speed-btn';
      btn.dataset.speakSlow = '1';
      btn.setAttribute('aria-pressed', slowMode ? 'true' : 'false');
      btn.setAttribute('title', 'Ubah kecepatan suara antara normal dan lambat (0.75x)');
      btn.textContent = slowMode ? '0.75×' : '1.0×';
      row.appendChild(btn);
    });
  }

  function resetButton(button) {
    if (!button) return;
    button.setAttribute('aria-pressed', 'false');
    const label = button.querySelector('[data-speak-label]');
    if (label && button.dataset.defaultLabel) {
      label.textContent = button.dataset.defaultLabel;
    }
    if (activeButton === button) activeButton = null;
  }

  function speakWebSpeechFallback(text, lang, button, status) {
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      resetButton(button);
      if (status) status.textContent = 'Pengucapan suara belum tersedia di peramban ini.';
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.92;
    const voice = pickVoice(synth.getVoices(), lang);
    if (voice) utterance.voice = voice;
    const finish = () => {
      resetButton(button);
      if (status) status.textContent = '';
    };
    utterance.addEventListener('end', finish);
    utterance.addEventListener('error', () => {
      resetButton(button);
      if (status) status.textContent = 'Suara bahasa ini belum tersedia di perangkatmu.';
    });
    try {
      synth.cancel();
      synth.speak(utterance);
    } catch {
      resetButton(button);
      if (status) status.textContent = 'Audio pengucapan tidak dapat diputar saat ini.';
    }
  }

  document.addEventListener('click', event => {
    const slowToggle = event.target.closest('button[data-speak-slow]');
    if (slowToggle) {
      slowMode = !slowMode;
      try { sessionStorage.setItem('sapa-asia.profile-slow', slowMode ? '1' : '0'); } catch { /* ignore */ }
      syncSlowButtons();
      return;
    }
    const button = event.target.closest('button[data-speak-text]');
    if (!button) return;

    const text = button.dataset.speakText?.trim();
    if (!text) return;
    const status = button.closest('[data-speak-scope]')?.querySelector('[data-speak-status]');
    const label = button.querySelector('[data-speak-label]');
    if (label && !button.dataset.defaultLabel) {
      button.dataset.defaultLabel = label.textContent.trim();
    }

    if (activeButton === button) {
      clearActiveAudioState();
      synth?.cancel?.();
      resetButton(button);
      if (status) status.textContent = '';
      return;
    }

    if (activeButton) resetButton(activeButton);
    clearActiveAudioState();
    synth?.cancel?.();

    const lang = normalizeLang(button.dataset.speakLang);
    activeButton = button;
    button.setAttribute('aria-pressed', 'true');
    if (label) label.textContent = 'Memutar…';
    if (status) status.textContent = 'Memutar pengucapan asli…';

    playPhraseWithManifest(text, lang, {
      button,
      rate: slowMode ? 0.75 : 0.96,
      onFinish() {
        resetButton(button);
        if (status) status.textContent = '';
      },
      onFallback(fallbackText, fallbackLang) {
        if (activeButton !== button) return;
        speakWebSpeechFallback(fallbackText, fallbackLang, button, status);
      },
    });
  });
}

if (typeof document !== 'undefined') mountPhraseAudio();
