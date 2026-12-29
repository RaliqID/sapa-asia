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
    const printBtn = event.target.closest('button[data-profile-print]');
    if (printBtn) {
      window.print();
      return;
    }
    const compareBtn = event.target.closest('button[data-open-compare]');
    if (compareBtn) {
      const id = compareBtn.dataset.openCompare;
      if (id) {
        void import('./country-compare.mjs').then(({ openCountryCompare }) => openCountryCompare(id, compareBtn));
      }
      return;
    }
    const copyBtn = event.target.closest('button[data-copy-phrase]');
    if (copyBtn) {
      const value = copyBtn.dataset.copyPhrase || '';
      if (!value) return;
      const isEn = document.documentElement.lang === 'en';
      const labelEl = copyBtn.querySelector('[data-copy-label]');
      const prevLabel = labelEl ? (copyBtn.dataset.origLabel || labelEl.textContent) : '';
      if (labelEl && !copyBtn.dataset.origLabel) copyBtn.dataset.origLabel = prevLabel;
      const done = () => {
        copyBtn.classList.add('is-copied');
        if (labelEl) labelEl.textContent = isEn ? 'Copied' : 'Tersalin';
        window.setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          if (labelEl && copyBtn.dataset.origLabel) labelEl.textContent = copyBtn.dataset.origLabel;
        }, 1600);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(() => {});
      }
      return;
    }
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

function formatClockForTz(tz, isEn) {
  const now = new Date();
  const timeFmt = new Intl.DateTimeFormat(isEn ? 'en-GB' : 'id-ID', {
    timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false,
  });
  const hour = Number(new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour: 'numeric', hour12: false,
  }).format(now)) % 24;
  const period = hour >= 5 && hour < 11
    ? (isEn ? 'Morning' : 'Pagi')
    : hour >= 11 && hour < 15
      ? (isEn ? 'Midday' : 'Siang')
      : hour >= 15 && hour < 18
        ? (isEn ? 'Afternoon' : 'Sore')
        : (isEn ? 'Night' : 'Malam');
  const zoneParts = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(now);
  const tzShort = zoneParts.find(p => p.type === 'timeZoneName')?.value || '';
  return `${timeFmt.format(now)}${tzShort ? ` ${tzShort}` : ''} · ${period}`;
}

function mountLiveClock() {
  const el = document.querySelector('[data-live-clock][data-tz]');
  const out = el?.querySelector('[data-clock-text]');
  const tz = el?.dataset?.tz;
  if (!el || !out || !tz) return;
  const render = () => {
    try {
      out.textContent = formatClockForTz(tz, document.documentElement.lang === 'en');
    } catch { /* ignore unsupported timezone */ }
  };
  render();
  window.setInterval(render, 30000);
}

function mountReadingProgress() {
  const bar = document.getElementById('profile-progress-fill');
  if (!bar) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = Math.max(0, Math.min(1, window.scrollY / max));
    bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  };
  const onScroll = () => { if (!raf) raf = window.requestAnimationFrame(update); };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
}

function mountSectionSpy() {
  const navLinks = [...document.querySelectorAll('.section-nav a[href^="#"]')];
  if (!navLinks.length || typeof IntersectionObserver === 'undefined') return;
  const byId = new Map();
  const targets = [];
  for (const link of navLinks) {
    const id = link.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (target) { byId.set(id, link); targets.push(target); }
  }
  const setActive = id => {
    for (const [k, link] of byId.entries()) {
      const on = k === id;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  const io = new IntersectionObserver(entries => {
    const hit = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
    if (hit) setActive(hit.target.id);
  }, { rootMargin: '-22% 0px -65% 0px', threshold: 0 });
  for (const t of targets) io.observe(t);
}

function mountPhotoLightbox() {
  const figures = [...document.querySelectorAll('figure[data-profile-photo]')];
  if (!figures.length || typeof HTMLDialogElement === 'undefined') return;
  const isEn = document.documentElement.lang === 'en';
  const items = figures.map((fig, idx) => {
    const img = fig.querySelector('img');
    const caption = fig.querySelector('.photo-caption')?.textContent?.trim() || img?.alt || '';
    const creditHtml = fig.querySelector('.photo-credit')?.innerHTML || '';
    fig.classList.add('is-zoomable');
    img?.setAttribute('tabindex', '0');
    img?.setAttribute('role', 'button');
    img?.setAttribute('aria-label', isEn ? `Inspect photo: ${caption}` : `Perbesar foto: ${caption}`);
    return { fig, img, src: img?.src || '', alt: img?.alt || '', caption, creditHtml, idx };
  });
  const dialog = document.createElement('dialog');
  dialog.className = 'photo-lightbox';
  dialog.setAttribute('aria-label', isEn ? 'Photo gallery viewer' : 'Penampil foto negara');
  dialog.innerHTML = `<div class="lightbox-shell">
    <div class="lightbox-bar">
      <span class="lightbox-counter" data-lb-count>1 / ${items.length}</span>
      <button type="button" class="lightbox-close" data-lb-close aria-label="${isEn ? 'Close photo viewer' : 'Tutup penampil foto'}"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10m0-10L5 15"/></svg></button>
    </div>
    <figure class="lightbox-figure">
      <img data-lb-img alt="">
      <figcaption><strong data-lb-caption></strong><span data-lb-credit></span></figcaption>
    </figure>
    ${items.length > 1 ? `<div class="lightbox-nav">
      <button type="button" class="lightbox-step" data-lb-prev aria-label="${isEn ? 'Previous photo' : 'Foto sebelumnya'}">&#8592;</button>
      <button type="button" class="lightbox-step" data-lb-next aria-label="${isEn ? 'Next photo' : 'Foto berikutnya'}">&#8594;</button>
    </div>` : ''}
  </div>`;
  document.body.appendChild(dialog);
  let activeIdx = 0;
  const showAt = idx => {
    activeIdx = (idx + items.length) % items.length;
    const item = items[activeIdx];
    const lbImg = dialog.querySelector('[data-lb-img]');
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    dialog.querySelector('[data-lb-caption]').textContent = item.caption;
    dialog.querySelector('[data-lb-credit]').innerHTML = item.creditHtml;
    dialog.querySelector('[data-lb-count]').textContent = `${activeIdx + 1} / ${items.length}`;
  };
  const openAt = idx => { showAt(idx); if (!dialog.open) dialog.showModal(); };
  items.forEach(item => {
    item.img?.addEventListener('click', () => openAt(item.idx));
    item.img?.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAt(item.idx); }
    });
  });
  dialog.querySelector('[data-lb-close]')?.addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-lb-prev]')?.addEventListener('click', () => showAt(activeIdx - 1));
  dialog.querySelector('[data-lb-next]')?.addEventListener('click', () => showAt(activeIdx + 1));
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); showAt(activeIdx - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); showAt(activeIdx + 1); }
  });
}

if (typeof document !== 'undefined') {
  mountPhraseAudio();
  mountLiveClock();
  mountReadingProgress();
  mountSectionSpy();
  mountPhotoLightbox();
}
