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
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let activeButton = null;

  function resetButton(button) {
    if (!button) return;
    button.setAttribute('aria-pressed', 'false');
    const label = button.querySelector('[data-speak-label]');
    if (label && button.dataset.defaultLabel) {
      label.textContent = button.dataset.defaultLabel;
    }
    if (activeButton === button) activeButton = null;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-speak-text]');
    if (!button) return;

    const text = button.dataset.speakText?.trim();
    if (!text) return;
    const status = button.closest('[data-speak-scope]')?.querySelector('[data-speak-status]');
    const label = button.querySelector('[data-speak-label]');
    if (label && !button.dataset.defaultLabel) {
      button.dataset.defaultLabel = label.textContent.trim();
    }

    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') {
      if (status) status.textContent = 'Pengucapan suara belum didukung di peramban ini.';
      return;
    }

    if (activeButton === button && synth.speaking) {
      synth.cancel();
      resetButton(button);
      if (status) status.textContent = '';
      return;
    }

    if (activeButton) resetButton(activeButton);
    synth.cancel();

    const lang = normalizeLang(button.dataset.speakLang);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    const voice = pickVoice(synth.getVoices(), lang);
    if (voice) utterance.voice = voice;

    activeButton = button;
    button.setAttribute('aria-pressed', 'true');
    if (label) label.textContent = 'Memutar…';
    if (status) status.textContent = `Memutar pengucapan (${lang})…`;

    const finish = () => {
      resetButton(button);
      if (status) status.textContent = '';
    };
    utterance.addEventListener('end', finish);
    utterance.addEventListener('error', () => {
      resetButton(button);
      if (status) status.textContent = 'Suara bahasa ini belum terpasang di perangkatmu.';
    });

    try {
      synth.speak(utterance);
    } catch {
      resetButton(button);
      if (status) status.textContent = 'Audio pengucapan tidak dapat diputar saat ini.';
    }
  });
}

if (typeof document !== 'undefined') mountPhraseAudio();
