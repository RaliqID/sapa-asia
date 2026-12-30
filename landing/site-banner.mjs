const DISMISS_KEY = 'sapa_site_banner_dismissed_v1';

function readLocale() {
  const docLang = String(document.documentElement.lang || '').toLowerCase();
  if (docLang.startsWith('en')) return 'en';
  if (docLang.startsWith('id')) return 'id';
  try {
    const stored = localStorage.getItem('sapa-asia.locale.v1');
    if (stored === 'en' || stored === 'id') return stored;
  } catch { /* ignore */ }
  return 'id';
}

function resolveMessage(data, locale) {
  const ann = data?.announcement;
  if (ann?.enabled && (ann.textId || ann.textEn)) {
    const text = locale === 'en' ? (ann.textEn || ann.textId) : (ann.textId || ann.textEn);
    return {
      key: `ann:${ann.updatedAt || text}`,
      tone: ['info', 'event', 'warning'].includes(ann.tone) ? ann.tone : 'info',
      label: locale === 'en'
        ? (ann.tone === 'warning' ? 'Notice' : ann.tone === 'event' ? 'Highlight' : 'Update')
        : (ann.tone === 'warning' ? 'Peringatan' : ann.tone === 'event' ? 'Sorotan' : 'Info'),
      text,
    };
  }
  if (data?.maintenanceMode) {
    return {
      key: 'maint:active',
      tone: 'warning',
      label: locale === 'en' ? 'Maintenance' : 'Perawatan',
      text: locale === 'en'
        ? 'Sapa Asia is currently in scheduled maintenance mode. New explorer logins are temporarily paused.'
        : 'Sapa Asia sedang dalam mode perawatan terjadwal. Masuk pengguna biasa dijeda sementara.',
    };
  }
  return null;
}

function createBannerElement(msg, onDismiss) {
  const bar = document.createElement('aside');
  bar.id = 'sapa-site-banner';
  bar.className = `sapa-site-banner sapa-site-banner--${msg.tone}`;
  bar.setAttribute('role', 'status');
  bar.setAttribute('aria-live', 'polite');
  bar.setAttribute('data-i18n-skip', '');

  const inner = document.createElement('div');
  inner.className = 'sapa-site-banner-inner';

  const badge = document.createElement('span');
  badge.className = 'sapa-site-banner-badge';
  badge.textContent = msg.label;

  const text = document.createElement('p');
  text.className = 'sapa-site-banner-text';
  text.textContent = msg.text;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'sapa-site-banner-close';
  closeBtn.setAttribute('aria-label', readLocale() === 'en' ? 'Dismiss announcement' : 'Tutup pengumuman');
  closeBtn.innerHTML = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>';
  closeBtn.addEventListener('click', onDismiss);

  inner.append(badge, text, closeBtn);
  bar.append(inner);
  return bar;
}

async function mountSiteBanner() {
  let payload = null;
  try {
    const res = await fetch('/api/site-banner', { credentials: 'same-origin' });
    if (!res.ok) return;
    payload = await res.json();
  } catch {
    return;
  }

  const render = () => {
    const existing = document.getElementById('sapa-site-banner');
    const msg = resolveMessage(payload, readLocale());
    if (!msg) { existing?.remove(); return; }
    try {
      if (sessionStorage.getItem(DISMISS_KEY) === msg.key) { existing?.remove(); return; }
    } catch { /* ignore */ }
    const bar = createBannerElement(msg, () => {
      try { sessionStorage.setItem(DISMISS_KEY, msg.key); } catch { /* ignore */ }
      bar.remove();
    });
    if (existing) existing.replaceWith(bar);
    else document.body.appendChild(bar);
  };

  render();
  const observer = new MutationObserver(() => render());
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => void mountSiteBanner(), { once: true });
  else void mountSiteBanner();
}
