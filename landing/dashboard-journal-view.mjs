const dayFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdayShort = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const REGIONS = ['Semua', 'Asia Tenggara', 'Asia Timur', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];
const dateFromKey = key => new Date(key + 'T12:00:00Z');
const keyFromDate = date => date.toISOString().slice(0, 10);

const ICON_SPEAKER = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICON_COMPASS = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"/></svg>';
const ICON_SHUFFLE = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>';

export function createDashboardJournal({
  home,
  calendar,
  getActivity,
  getCountry,
  getCountryById,
  getGuidance,
  getName,
  open,
  getCatalog = () => [],
  getVisitedIds = () => [],
  getFeaturedCard = () => null,
  getDailyPhrase = () => null,
  openCountry = null,
  openRegion = null,
  speak = null,
}) {
  let selectedDay = getActivity().today;
  let railRegion = 'Semua';
  let railOffset = 0;

  function growth({ journey }, passport = false) {
    const { xp, level, levelName, levelStartXp, nextLevelXp, stamps } = journey;
    const cap = passport ? stamps : stamps.slice(-6);
    const stampList = cap.map(id => {
      const name = getCountryById(id)?.name || id;
      return `<li><strong>${escapeHtml(id)}</strong><span>${escapeHtml(name)}</span></li>`;
    }).join('');

    const catalog = getCatalog();
    const visited = new Set([...getVisitedIds(), ...stamps]);
    const regionBars = !passport && catalog.length ? (() => {
      const regions = REGIONS.slice(1).map(region => {
        const list = catalog.filter(c => c.region === region);
        const done = list.filter(c => visited.has(c.id)).length;
        const pct = list.length ? Math.round((done / list.length) * 100) : 0;
        return `<button type="button" class="dispatch-reg-bar" data-home-region="${escapeHtml(region)}">
          <span class="dispatch-reg-top"><strong>${escapeHtml(region.replace('Asia ', ''))}</strong><small>${done}/${list.length}</small></span>
          <span class="dispatch-reg-track"><span class="dispatch-reg-fill" style="width:${pct}%"></span></span>
        </button>`;
      }).join('');
      return `<div class="dispatch-reg-coverage" aria-label="Cakupan penjelajahan per kawasan Asia">${regions}</div>`;
    })() : '';

    return `<section class="dispatch-growth${passport ? ' dispatch-growth--passport' : ''}" aria-labelledby="dispatch-level">
      <div class="dispatch-growth-summary">
        <div class="dispatch-growth-head">
          <h2 id="dispatch-level">Level ${level} · ${escapeHtml(levelName)}</h2>
          ${passport ? '' : '<button type="button" class="dispatch-text-link" data-journal-action="passport">Buka paspor &#8599;</button>'}
        </div>
        <p>${xp} XP penjelajahan · ${stamps.length} dari 48 cap negara · ${visited.size} dari ${catalog.length || 48} negara dibuka</p>
        ${nextLevelXp > xp ? `<label for="dispatch-level-progress">${nextLevelXp - xp} XP menuju level berikutnya</label>
          <progress class="dispatch-growth-progress" id="dispatch-level-progress" value="${xp - levelStartXp}" max="${nextLevelXp - levelStartXp}"></progress>`
          : '<p>Level tertinggi sudah tercapai.</p>'}
      </div>
      <div class="dispatch-growth-right">
        ${stampList ? `<ul class="dispatch-stamp-list" aria-label="Cap negara yang diperoleh">${stampList}</ul>`
          : '<p class="dispatch-growth-empty">Buka negara di Atlas atau selesaikan Meja Ekspedisi untuk mencetak cap negara pertamamu.</p>'}
        ${regionBars}
      </div>
    </section>`;
  }

  function renderDiscoveryRail() {
    const catalog = getCatalog();
    if (!catalog.length) return '';
    const pool = railRegion === 'Semua'
      ? catalog
      : catalog.filter(c => c.region === railRegion);
    const total = pool.length;
    if (!total) return '';
    const count = Math.min(6, total);
    const picks = [];
    for (let i = 0; i < count; i += 1) {
      picks.push(pool[(railOffset + i) % total]);
    }
    const visitedSet = new Set(getVisitedIds());
    const pills = REGIONS.map(reg => {
      const label = reg === 'Semua' ? `Semua (${catalog.length})` : reg.replace('Asia ', '');
      const active = railRegion === reg;
      return `<button type="button" class="dispatch-rail-pill${active ? ' is-active' : ''}" data-rail-region="${escapeHtml(reg)}" aria-pressed="${active ? 'true' : 'false'}">${escapeHtml(label)}</button>`;
    }).join('');

    const cards = picks.map(c => {
      const meta = getFeaturedCard(c.id);
      const photo = meta?.photo || '/landing/media/world-poster.webp';
      const script = meta?.script || '';
      const reading = meta?.reading || '';
      const meaning = meta?.meaning || '';
      const capital = meta?.capital || '';
      const seen = visitedSet.has(c.id);
      return `<article class="dispatch-card${seen ? ' is-visited' : ''}">
        <button type="button" class="dispatch-card-trigger" data-home-country="${escapeHtml(c.id)}">
          <div class="dispatch-card-media">
            <img src="${escapeHtml(photo)}" alt="${escapeHtml(c.name)}" width="480" height="300" loading="lazy" decoding="async">
            <span class="dispatch-card-region">${escapeHtml(c.region)}</span>
            ${seen ? '<span class="dispatch-card-seen">Dibuka</span>' : ''}
          </div>
          <div class="dispatch-card-body">
            <h3>${escapeHtml(c.name)}</h3>
            <p class="dispatch-card-sub">${escapeHtml(capital || c.id)}</p>
            ${script ? `<p class="dispatch-card-phrase"><strong dir="auto">${escapeHtml(script)}</strong><span>${escapeHtml(reading || meaning)}</span></p>` : ''}
          </div>
        </button>
      </article>`;
    }).join('');

    return `<section class="dispatch-rail" aria-labelledby="dispatch-rail-title">
      <div class="dispatch-rail-head">
        <div>
          <p class="dispatch-rail-kicker">Katalog 48 negara setara</p>
          <h2 id="dispatch-rail-title">Destinasi pilihan lintas kawasan</h2>
        </div>
        <div class="dispatch-rail-tools">
          <div class="dispatch-rail-pills" role="group" aria-label="Saring destinasi berdasarkan kawasan">${pills}</div>
          <button type="button" class="dispatch-rail-shuffle" data-rail-shuffle aria-label="Tampilkan negara lainnya">${ICON_SHUFFLE}<span>Lainnya</span></button>
        </div>
      </div>
      <div class="dispatch-card-grid">${cards}</div>
    </section>`;
  }

  function renderHome() {
    if (!home) return;
    const activity = getActivity();
    const today = dateFromKey(activity.today);
    const monday = (today.getUTCDay() + 6) % 7;
    const week = weekdayShort.map((label, offset) => {
      const day = new Date(today);
      day.setUTCDate(day.getUTCDate() - monday + offset);
      const key = keyFromDate(day);
      const learned = Boolean(activity.days[key]?.length);
      return `<span class="${learned ? 'is-learned' : ''}" ${key === activity.today ? 'aria-current="date"' : ''} aria-label="${escapeHtml(dayFormat.format(day))}${learned ? ', ada catatan belajar' : ''}">${label}</span>`;
    }).join('');
    const country = getCountry();
    const daily = getDailyPhrase(country?.id || null);
    const naraGuide = getGuidance() === 'guided'
      ? `<p id="home-nara-guidance"><strong>Saran Nara</strong> ${country
        ? 'Mulai dari bacaan Dasar untuk mengenal letak, tempat, budaya, dan frasa.'
        : 'Pilih salah satu kawasan atau negara di bawah, lalu buka bacaan Dasar dari Atlas.'}</p>`
      : '';
    const todayEntries = activity.days[activity.today]?.length || 0;
    const heroPhoto = country?.photo || '/landing/media/world-poster.webp';
    const heroCaption = country?.photoTitle || country?.name || 'Atlas 3D 48 Negara Asia · Sapa Asia';

    const quickRegions = REGIONS.slice(1).map(reg => (
      `<button type="button" class="dispatch-region-chip" data-home-region="${escapeHtml(reg)}">${escapeHtml(reg.replace('Asia ', ''))}</button>`
    )).join('');

    const phraseCard = daily ? `<section class="dispatch-phrase" aria-labelledby="dispatch-phrase-title">
      <div class="dispatch-phrase-top">
        <span class="dispatch-phrase-kicker" id="dispatch-phrase-title">Frasa harian · ${escapeHtml(daily.name)}</span>
        <button type="button" class="dispatch-phrase-jump" data-home-country="${escapeHtml(daily.id)}">Buka &#8594;</button>
      </div>
      <p class="dispatch-phrase-script" dir="auto" lang="${escapeHtml(daily.lang || 'id')}">${escapeHtml(daily.script)}</p>
      <p class="dispatch-phrase-meta"><strong>${escapeHtml(daily.reading)}</strong> · “${escapeHtml(daily.meaning)}”</p>
      <div class="dispatch-phrase-actions">
        <button type="button" class="dispatch-phrase-audio" data-home-speak="${escapeHtml(daily.script)}" data-home-lang="${escapeHtml(daily.lang || 'id-ID')}">${ICON_SPEAKER}<span>Dengar pengucapan</span></button>
        <button type="button" class="dispatch-phrase-practice" data-journal-action="practice">Latih 48 bahasa</button>
      </div>
    </section>` : '';

    home.innerHTML = `<div class="dispatch">
      <div class="dispatch-grid">
        <article class="dispatch-hero">
          <div class="dispatch-hero-copy">
            <p class="dispatch-kicker">${country ? `${escapeHtml(country.region)} · Tujuan aktif` : 'Atlas Interaktif · 48 Negara Asia'}</p>
            <h1>${country ? `Berangkat ke ${escapeHtml(country.name)}` : 'Pilih negara yang ingin kamu pelajari'}</h1>
            <p>Halo, ${escapeHtml(getName())}. ${country
              ? 'Baca pengantar geografi, tempat, budaya, etika lokal, dan 8 frasa kunci dari tujuanmu.'
              : 'Jelajahi peta 3D dengan 48 landmark khas, bacaan berujukan resmi, dan latihan bahasa di seluruh Asia.'}</p>
            ${naraGuide}
            <div class="dispatch-actions">
              ${country ? '<button type="button" class="dispatch-primary" data-journal-action="basics">Baca Dasar</button>' : ''}
              <button type="button" class="${country ? 'dispatch-secondary' : 'dispatch-primary'}" data-journal-action="atlas">${ICON_COMPASS}<span>${country ? 'Buka tujuan di Atlas' : 'Buka Atlas 3D'}</span></button>
              <button type="button" class="dispatch-secondary" data-journal-action="practice">Latihan Kilat</button>
            </div>
            <div class="dispatch-quick-regions" aria-label="Lompat cepat ke kawasan di Atlas">
              <span class="dispatch-quick-label">Lompat kawasan:</span>
              ${quickRegions}
            </div>
          </div>
          <figure class="dispatch-visual">
            <img src="${escapeHtml(heroPhoto)}" alt="${escapeHtml(country?.photoAlt || 'Peta 3D Asia Sapa Asia')}" fetchpriority="high" decoding="async">
            <figcaption>
              <span>${escapeHtml(heroCaption)}</span>
              ${country ? `<button type="button" class="dispatch-visual-cta" data-journal-action="desk">Meja Ekspedisi &#8594;</button>` : `<button type="button" class="dispatch-visual-cta" data-journal-action="atlas">Jelajahi 3D &#8594;</button>`}
            </figcaption>
          </figure>
        </article>
        <div class="dispatch-side">
          <section class="dispatch-log">
            <div class="dispatch-log-head">
              <h2>Jejak belajar</h2>
              <button type="button" class="dispatch-text-link" data-journal-action="calendar">Kalender &#8599;</button>
            </div>
            <p class="dispatch-streak"><strong>${activity.streak}</strong> hari beruntun · <span>${todayEntries ? `${todayEntries} kegiatan hari ini` : 'Mulai 1 sesi hari ini'}</span></p>
            <div class="dispatch-week" aria-label="Aktivitas pekan ini">${week}</div>
          </section>
          ${phraseCard}
          <section class="dispatch-desk">
            <h2>Meja Ekspedisi 3D</h2>
            <p>Latih sapaan, susun frasa, dialog warga, dan rute di seluruh 48 negara Asia.</p>
            <button type="button" class="dispatch-text-link" data-journal-action="desk">Duduk di meja &#8594;</button>
            <img class="dispatch-desk-art" src="/landing/media/nara-wave.webp" alt="" decoding="async">
          </section>
        </div>
      </div>
      ${renderDiscoveryRail()}
      ${growth(activity)}
    </div>`;
  }

  function renderCalendar(focusSelector = '') {
    const { days, today, longestStreak, persisted } = getActivity();
    if (selectedDay > today) selectedDay = today;
    const date = dateFromKey(selectedDay);
    const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12));
    const month = monthFormat.format(first);
    const leading = (first.getUTCDay() + 6) % 7;
    const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    const weekdays = weekdayShort.map(label => `<span class="calendar-weekday">${label}</span>`).join('');
    const blanks = '<span class="calendar-blank" aria-hidden="true"></span>'.repeat(leading);
    const dates = Array.from({ length: count }, (_, index) => {
      const day = new Date(first);
      day.setUTCDate(index + 1);
      const key = keyFromDate(day);
      const entries = days[key]?.length || 0;
      const label = dayFormat.format(day) + (entries ? `, ${entries} catatan belajar` : '');
      return `<button type="button" class="calendar-day${entries ? ' has-activity' : ''}" data-journal-date="${key}"
        aria-label="${escapeHtml(label)}" aria-pressed="${key === selectedDay}" ${key === today ? 'aria-current="date"' : ''} ${key > today ? 'disabled' : ''}>${index + 1}</button>`;
    }).join('');
    const entries = days[selectedDay] || [];
    calendar.innerHTML = `<div class="journal-calendar">
      <header class="calendar-heading">
        <h1>Kalender belajar</h1>
        <p>Lihat negara dan kegiatan yang kamu pelajari setiap hari. Rekor beruntunmu ${longestStreak} hari.</p>
        ${persisted ? '' : '<p role="status">Penyimpanan browser tidak tersedia. Catatan sesi ini dapat hilang saat halaman ditutup.</p>'}
      </header>
      <div class="calendar-layout">
        <section class="calendar-board" aria-label="Pilih tanggal belajar">
          <div class="calendar-controls">
            <button type="button" class="calendar-nav" data-journal-month="-1" aria-label="Bulan sebelumnya">&#8592;</button>
            <h2 aria-live="polite">${escapeHtml(month)}</h2>
            <button type="button" class="calendar-nav" data-journal-month="1" aria-label="Bulan berikutnya" ${today.slice(0, 7) === selectedDay.slice(0, 7) ? 'disabled' : ''}>&#8594;</button>
          </div>
          <div class="calendar-grid">${weekdays}${blanks}${dates}</div>
        </section>
        <section class="calendar-detail" aria-label="Aktivitas tanggal terpilih" aria-live="polite">
          <h2>${escapeHtml(dayFormat.format(date))}</h2>
          ${entries.length ? `<ul class="calendar-entries">${entries.map(({ countryId, title }) => `<li><strong>${escapeHtml(getCountryById(countryId)?.name || countryId)}</strong><span>${escapeHtml(title)}</span></li>`).join('')}</ul>`
            : '<p>Belum ada kegiatan yang dicatat pada tanggal ini.</p>'}
        </section>
      </div>
    </div>`;
    if (focusSelector) {
      const next = calendar.querySelector(focusSelector);
      const selected = calendar.querySelector('[aria-pressed="true"]');
      (next?.disabled ? selected : next)?.focus({ preventScroll: true });
    }
  }

  home?.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const speakBtn = target.closest('[data-home-speak]');
    if (speakBtn) {
      speak?.(speakBtn.dataset.homeSpeak, speakBtn.dataset.homeLang, speakBtn);
      return;
    }
    const railPill = target.closest('[data-rail-region]');
    if (railPill) {
      railRegion = railPill.dataset.railRegion || 'Semua';
      railOffset = 0;
      renderHome();
      return;
    }
    if (target.closest('[data-rail-shuffle]')) {
      railOffset += 6;
      renderHome();
      return;
    }
    const pickCountry = target.closest('[data-home-country]');
    if (pickCountry) {
      openCountry?.(pickCountry.dataset.homeCountry);
      return;
    }
    const pickRegion = target.closest('[data-home-region]');
    if (pickRegion) {
      openRegion?.(pickRegion.dataset.homeRegion);
      return;
    }
    const action = target.closest('[data-journal-action]')?.dataset.journalAction;
    if (action) open(action);
  });

  calendar.addEventListener('click', event => {
    const day = event.target.closest('[data-journal-date]')?.dataset.journalDate;
    if (day) {
      selectedDay = day;
      renderCalendar(`[data-journal-date="${day}"]`);
    }
    const direction = event.target.closest('[data-journal-month]')?.dataset.journalMonth;
    if (direction) {
      const date = dateFromKey(selectedDay);
      date.setUTCDate(1);
      date.setUTCMonth(date.getUTCMonth() + Number(direction));
      selectedDay = keyFromDate(date);
      renderCalendar(`[data-journal-month="${direction}"]`);
    }
  });

  return { renderHome, renderCalendar, growth };
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}
