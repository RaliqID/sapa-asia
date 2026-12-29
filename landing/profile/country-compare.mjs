import { ASIA_FACTS } from '../asia-facts.mjs';
import { playPhraseWithManifest } from '../audio-player.mjs';
import { COUNTRY_NAME_EN, REGION_EN } from '../i18n-dict.mjs';
import { translateString } from '../i18n.mjs';
import { countrySlug } from './slug.mjs';

const COUNTRY_TZ = {
  AFG: 'Asia/Kabul', ARE: 'Asia/Dubai', ARM: 'Asia/Yerevan', AZE: 'Asia/Baku',
  BGD: 'Asia/Dhaka', BHR: 'Asia/Bahrain', BRN: 'Asia/Brunei', BTN: 'Asia/Thimphu',
  CHN: 'Asia/Shanghai', CYP: 'Asia/Nicosia', GEO: 'Asia/Tbilisi', IDN: 'Asia/Jakarta',
  IND: 'Asia/Kolkata', IRN: 'Asia/Tehran', IRQ: 'Asia/Baghdad', ISR: 'Asia/Jerusalem',
  JOR: 'Asia/Amman', JPN: 'Asia/Tokyo', KAZ: 'Asia/Almaty', KGZ: 'Asia/Bishkek',
  KHM: 'Asia/Phnom_Penh', KOR: 'Asia/Seoul', KWT: 'Asia/Kuwait', LAO: 'Asia/Vientiane',
  LBN: 'Asia/Beirut', LKA: 'Asia/Colombo', MDV: 'Indian/Maldives', MMR: 'Asia/Yangon',
  MNG: 'Asia/Ulaanbaatar', MYS: 'Asia/Kuala_Lumpur', NPL: 'Asia/Kathmandu', OMN: 'Asia/Muscat',
  PAK: 'Asia/Karachi', PHL: 'Asia/Manila', PRK: 'Asia/Pyongyang', PSE: 'Asia/Hebron',
  QAT: 'Asia/Qatar', SAU: 'Asia/Riyadh', SGP: 'Asia/Singapore', SYR: 'Asia/Damascus',
  THA: 'Asia/Bangkok', TJK: 'Asia/Dushanbe', TKM: 'Asia/Ashgabat', TLS: 'Asia/Dili',
  TUR: 'Europe/Istanbul', UZB: 'Asia/Tashkent', VNM: 'Asia/Ho_Chi_Minh', YEM: 'Asia/Aden',
};

const catalogCache = { promise: null };
const basicsCache = new Map();

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export function haversineKm(lon1, lat1, lon2, lat2) {
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function tzOffsetMinutes(tz, now = new Date()) {
  if (!tz) return 0;
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map(p => [p.type, p.value]));
  const hour = parts.hour === '24' ? 0 : Number(parts.hour);
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), hour, Number(parts.minute), Number(parts.second));
  return Math.round((asUtc - now.getTime()) / 60000);
}

export function formatTimeDiff(tzA, tzB, isEn = false, now = new Date()) {
  if (!tzA || !tzB) return isEn ? 'Local timezone' : 'Zona waktu lokal';
  try {
    const diffMin = tzOffsetMinutes(tzB, now) - tzOffsetMinutes(tzA, now);
    if (Math.abs(diffMin) < 15) return isEn ? 'Same local time' : 'Waktu lokal sama';
    const sign = diffMin > 0 ? '+' : '-';
    const absMin = Math.abs(diffMin);
    const hrs = Math.floor(absMin / 60);
    const rem = absMin % 60;
    const span = rem >= 15 ? `${hrs}${isEn ? 'h ' : 'j '}${rem}${isEn ? 'm' : 'm'}` : `${hrs} ${isEn ? (hrs === 1 ? 'hr' : 'hrs') : 'jam'}`;
    return isEn ? `${sign}${span} diff` : `Selisih ${sign}${span}`;
  } catch {
    return isEn ? 'Local timezone' : 'Zona waktu lokal';
  }
}

function formatClockShort(tz, isEn) {
  if (!tz) return '—';
  try {
    return new Intl.DateTimeFormat(isEn ? 'en-GB' : 'id-ID', {
      timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false,
    }).format(new Date());
  } catch {
    return '—';
  }
}

function loadCatalog() {
  if (!catalogCache.promise) {
    catalogCache.promise = fetch('/assets/geo/country-catalog.json')
      .then(r => (r.ok ? r.json() : []))
      .then(d => (Array.isArray(d) ? d : (Array.isArray(d?.countries) ? d.countries : [])))
      .catch(() => []);
  }
  return catalogCache.promise;
}

function loadCountryBasics(id, isEn) {
  const key = `${isEn ? 'en' : 'id'}:${id}`;
  if (!basicsCache.has(key)) {
    const base = isEn ? '/landing/profile/en/basics' : '/landing/profile/basics';
    basicsCache.set(key, fetch(`${base}/${encodeURIComponent(id)}.json`)
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null));
  }
  return basicsCache.get(key);
}

function pickFact(basics, pattern) {
  const geo = basics?.subjects?.find(s => s.id === 'geografi');
  const list = geo?.facts || basics?.facts || [];
  const hit = list.find(f => pattern.test(String(f.label || '')));
  return hit?.value || '';
}

function pickPhrase(basics) {
  return basics?.subjects?.find(s => s.id === 'frasa')?.phrase || basics?.greeting || null;
}

function pickDefaultPartner(currentId, catalog) {
  const neighbors = ASIA_FACTS[currentId]?.neighbors || [];
  const validNeighbor = neighbors.find(id => id !== currentId && catalog.some(c => c.id === id));
  if (validNeighbor) return validNeighbor;
  if (currentId !== 'JPN' && catalog.some(c => c.id === 'JPN')) return 'JPN';
  return catalog.find(c => c.id !== currentId)?.id || currentId;
}

function countryDisplayName(entry, isEn) {
  if (!entry) return '';
  return isEn ? (COUNTRY_NAME_EN[entry.name] || entry.name) : entry.name;
}

function regionDisplayName(region, isEn) {
  return isEn ? (REGION_EN[region] || region) : region;
}

function buildRow(label, leftVal, rightVal) {
  return `<div class="cmp-row">
    <span class="cmp-row-label">${escapeHtml(label)}</span>
    <span class="cmp-row-val">${escapeHtml(leftVal || '—')}</span>
    <span class="cmp-row-val">${escapeHtml(rightVal || '—')}</span>
  </div>`;
}

function buildGreetingCell(id, basics, isEn) {
  const fact = ASIA_FACTS[id] || {};
  const phrase = pickPhrase(basics);
  const script = phrase?.script || fact.script || '';
  const reading = phrase?.reading || fact.reading || '';
  const meaning = phrase?.meaning || (isEn ? translateString(fact.meaning, 'en') : fact.meaning) || '';
  const lang = phrase?.lang || fact.lang || 'id-ID';
  const speakText = script || reading;
  return `<div class="cmp-greet-cell">
    <div class="cmp-greet-top">
      <strong class="cmp-greet-script">${escapeHtml(script || '—')}</strong>
      ${speakText ? `<button type="button" class="cmp-play-btn" data-cmp-speak="${escapeHtml(speakText)}" data-cmp-lang="${escapeHtml(lang)}" aria-label="${escapeHtml(isEn ? `Play greeting ${reading || script}` : `Putar sapaan ${reading || script}`)}">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7"/></svg>
        <span>${isEn ? 'Hear' : 'Dengar'}</span>
      </button>` : ''}
    </div>
    <p class="cmp-greet-meta">${escapeHtml(reading)}${meaning ? ` · “${escapeHtml(meaning)}”` : ''}</p>
  </div>`;
}

function renderComparisonContent({ leftEntry, rightEntry, leftBasics, rightBasics, isEn }) {
  const leftFact = ASIA_FACTS[leftEntry.id] || {};
  const rightFact = ASIA_FACTS[rightEntry.id] || {};
  const leftCoords = leftEntry.labelCoordinates || [0, 0];
  const rightCoords = rightEntry.labelCoordinates || [0, 0];
  const km = haversineKm(leftCoords[0], leftCoords[1], rightCoords[0], rightCoords[1]);
  const flightHrs = Math.max(0.5, km / 820);
  const flightStr = flightHrs < 1 ? `${Math.round(flightHrs * 60)} ${isEn ? 'min' : 'mnt'}` : `~${flightHrs.toFixed(1)} ${isEn ? 'hr flight' : 'jam terbang'}`;
  const tzA = COUNTRY_TZ[leftEntry.id];
  const tzB = COUNTRY_TZ[rightEntry.id];
  const timeDiff = formatTimeDiff(tzA, tzB, isEn);

  const leftPhoto = leftBasics?.photo?.src || '';
  const rightPhoto = rightBasics?.photo?.src || '';
  const rightSlug = countrySlug(rightEntry.name);
  const langSuffix = isEn ? '?lang=en' : '';
  const loc = v => (isEn ? translateString(v, 'en') : v);

  return `<div class="cmp-bridge" aria-label="${isEn ? 'Distance and time difference' : 'Jarak dan selisih waktu'}">
      <div class="cmp-bridge-stat">
        <small>${isEn ? 'Direct distance' : 'Jarak langsung'}</small>
        <strong>${km.toLocaleString(isEn ? 'en-US' : 'id-ID')} km</strong>
        <span>${escapeHtml(flightStr)}</span>
      </div>
      <div class="cmp-bridge-stat">
        <small>${isEn ? 'Time difference' : 'Selisih waktu'}</small>
        <strong>${escapeHtml(timeDiff)}</strong>
        <span>${escapeHtml(formatClockShort(tzA, isEn))} ↔ ${escapeHtml(formatClockShort(tzB, isEn))}</span>
      </div>
    </div>
    <div class="cmp-cards">
      <div class="cmp-col-card">
        ${leftPhoto ? `<img class="cmp-photo" src="${escapeHtml(leftPhoto)}" alt="${escapeHtml(countryDisplayName(leftEntry, isEn))}" width="320" height="180" loading="lazy">` : ''}
        <p class="cmp-col-kicker">${escapeHtml(regionDisplayName(leftEntry.region, isEn))} · ${escapeHtml(leftEntry.id)}</p>
        <h3>${escapeHtml(countryDisplayName(leftEntry, isEn))}</h3>
      </div>
      <div class="cmp-col-card">
        ${rightPhoto ? `<img class="cmp-photo" src="${escapeHtml(rightPhoto)}" alt="${escapeHtml(countryDisplayName(rightEntry, isEn))}" width="320" height="180" loading="lazy">` : ''}
        <p class="cmp-col-kicker">${escapeHtml(regionDisplayName(rightEntry.region, isEn))} · ${escapeHtml(rightEntry.id)}</p>
        <div class="cmp-col-title-row">
          <h3>${escapeHtml(countryDisplayName(rightEntry, isEn))}</h3>
          <a class="cmp-open-link" href="/profil/${encodeURIComponent(rightSlug)}${langSuffix}">${isEn ? 'Open profile' : 'Buka profil'} ↗</a>
        </div>
      </div>
    </div>
    <div class="cmp-greet-grid">
      ${buildGreetingCell(leftEntry.id, leftBasics, isEn)}
      ${buildGreetingCell(rightEntry.id, rightBasics, isEn)}
    </div>
    <div class="cmp-table" role="region" aria-label="${isEn ? 'Country comparison details' : 'Detail perbandingan negara'}">
      ${buildRow(isEn ? 'Capital' : 'Ibu kota', pickFact(leftBasics, /ibu kota|capital/i) || leftFact.capital, pickFact(rightBasics, /ibu kota|capital/i) || rightFact.capital)}
      ${buildRow(isEn ? 'Region' : 'Kawasan', regionDisplayName(leftEntry.region, isEn), regionDisplayName(rightEntry.region, isEn))}
      ${buildRow(isEn ? 'Language' : 'Bahasa utama', pickFact(leftBasics, /bahasa|language/i) || loc(leftFact.language), pickFact(rightBasics, /bahasa|language/i) || loc(rightFact.language))}
      ${buildRow(isEn ? 'Currency' : 'Mata uang', pickFact(leftBasics, /mata uang|currency/i), pickFact(rightBasics, /mata uang|currency/i))}
      ${buildRow(isEn ? 'Population' : 'Populasi', pickFact(leftBasics, /populasi|penduduk|population/i), pickFact(rightBasics, /populasi|penduduk|population/i))}
      ${buildRow(isEn ? 'Local etiquette' : 'Etika khas', loc(leftFact.etiquette) || leftBasics?.summary, loc(rightFact.etiquette) || rightBasics?.summary)}
    </div>`;
}

let dialogRef = null;
let returnFocusEl = null;

function ensureCompareDialog() {
  if (dialogRef) return dialogRef;
  const dialog = document.createElement('dialog');
  dialog.className = 'compare-dialog';
  dialog.setAttribute('aria-labelledby', 'cmp-dialog-title');
  dialog.innerHTML = `<div class="cmp-shell">
    <header class="cmp-head">
      <div>
        <p class="cmp-eyebrow" id="cmp-eyebrow"></p>
        <h2 id="cmp-dialog-title"></h2>
      </div>
      <div class="cmp-head-controls">
        <label class="cmp-select-wrap">
          <span class="sr-only" id="cmp-select-label"></span>
          <select id="cmp-partner-select" class="cmp-select"></select>
        </label>
        <button type="button" class="lightbox-close cmp-close-btn" data-cmp-close aria-label="Close">✕</button>
      </div>
    </header>
    <div id="cmp-body" class="cmp-body"></div>
  </div>`;
  document.body.appendChild(dialog);
  dialog.addEventListener('click', e => {
    if (e.target === dialog || e.target.closest('[data-cmp-close]')) { dialog.close(); return; }
    const playBtn = e.target.closest('[data-cmp-speak]');
    if (!playBtn) return;
    playBtn.setAttribute('aria-pressed', 'true');
    playPhraseWithManifest(playBtn.dataset.cmpSpeak, playBtn.dataset.cmpLang, {
      button: playBtn,
      rate: 0.94,
      onFinish() { playBtn.setAttribute('aria-pressed', 'false'); },
      onFallback() { playBtn.setAttribute('aria-pressed', 'false'); },
    });
  });
  dialog.addEventListener('close', () => {
    if (returnFocusEl && typeof returnFocusEl.focus === 'function') returnFocusEl.focus();
    returnFocusEl = null;
  });
  dialogRef = dialog;
  return dialog;
}

export async function openCountryCompare(currentId, triggerEl = null) {
  returnFocusEl = triggerEl;
  const isEn = document.documentElement.lang === 'en';
  const dialog = ensureCompareDialog();
  const eyebrow = dialog.querySelector('#cmp-eyebrow');
  const title = dialog.querySelector('#cmp-dialog-title');
  const selectLabel = dialog.querySelector('#cmp-select-label');
  const select = dialog.querySelector('#cmp-partner-select');
  const body = dialog.querySelector('#cmp-body');
  const closeBtn = dialog.querySelector('[data-cmp-close]');

  eyebrow.textContent = isEn ? 'Side-by-Side Atlas Comparison' : 'Perbandingan Lintas Atlas Asia';
  title.textContent = isEn ? 'Compare two Asian countries' : 'Bandingkan dua negara Asia';
  selectLabel.textContent = isEn ? 'Choose second country' : 'Pilih negara pembanding';
  closeBtn.setAttribute('aria-label', isEn ? 'Close comparison' : 'Tutup perbandingan');
  body.innerHTML = `<p class="cmp-loading" role="status">${isEn ? 'Loading country comparison data…' : 'Memuat data perbandingan negara…'}</p>`;
  if (!dialog.open) dialog.showModal();

  const catalog = await loadCatalog();
  const leftEntry = catalog.find(c => c.id === currentId);
  if (!leftEntry) {
    body.innerHTML = `<p class="cmp-loading" role="status">${isEn ? 'Country catalog unavailable right now.' : 'Katalog negara belum tersedia saat ini.'}</p>`;
    return;
  }

  const others = catalog
    .filter(c => c.id !== currentId)
    .sort((a, b) => countryDisplayName(a, isEn).localeCompare(countryDisplayName(b, isEn), isEn ? 'en' : 'id'));
  const defaultPartnerId = pickDefaultPartner(currentId, catalog);
  select.innerHTML = others
    .map(c => `<option value="${escapeHtml(c.id)}"${c.id === defaultPartnerId ? ' selected' : ''}>${escapeHtml(countryDisplayName(c, isEn))} (${escapeHtml(c.id)})</option>`)
    .join('');

  let reqSeq = 0;
  const renderPair = async partnerId => {
    const seq = ++reqSeq;
    const rightEntry = catalog.find(c => c.id === partnerId) || others[0];
    if (!rightEntry) return;
    body.setAttribute('aria-busy', 'true');
    const [leftBasics, rightBasics] = await Promise.all([
      loadCountryBasics(leftEntry.id, isEn),
      loadCountryBasics(rightEntry.id, isEn),
    ]);
    if (seq !== reqSeq) return;
    body.innerHTML = renderComparisonContent({ leftEntry, rightEntry, leftBasics, rightBasics, isEn });
    body.removeAttribute('aria-busy');
  };

  select.onchange = () => { void renderPair(select.value); };
  await renderPair(defaultPartnerId);
}
