const dayFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdayShort = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const dateFromKey = key => new Date(key + 'T12:00:00Z');
const keyFromDate = date => date.toISOString().slice(0, 10);

export function createDashboardJournal({ home, calendar, getActivity, getCountry, getCountryById, getGuidance, getName, open }) {
  let selectedDay = getActivity().today;

  function growth({ journey }, passport = false) {
    const { xp, level, levelName, levelStartXp, nextLevelXp, stamps } = journey;
    const cap = passport ? stamps : stamps.slice(-4);
    const stampList = cap.map(id => {
      const name = getCountryById(id)?.name || id;
      return `<li><strong>${escapeHtml(id)}</strong><span>${escapeHtml(name)}</span></li>`;
    }).join('');
    return `<section class="dispatch-growth${passport ? ' dispatch-growth--passport' : ''}" aria-labelledby="dispatch-level">
      <div class="dispatch-growth-summary">
        <h2 id="dispatch-level">Level ${level} · ${escapeHtml(levelName)}</h2>
        <p>${xp} XP penjelajahan · ${stamps.length} dari 48 cap negara</p>
        ${nextLevelXp > xp ? `<label for="dispatch-level-progress">${nextLevelXp - xp} XP menuju level berikutnya</label>
          <progress class="dispatch-growth-progress" id="dispatch-level-progress" value="${xp - levelStartXp}" max="${nextLevelXp - levelStartXp}"></progress>`
          : '<p>Level tertinggi sudah tercapai.</p>'}
      </div>
      ${stampList ? `<ul class="dispatch-stamp-list" aria-label="Cap negara yang diperoleh">${stampList}</ul>`
        : '<p>Temukan kawasan dan cocokkan satu foto untuk memperoleh cap negara pertamamu.</p>'}
      ${passport ? '' : '<button type="button" class="dispatch-text-link" data-journal-action="passport">Buka paspor &#8599;</button>'}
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
    const naraGuide = getGuidance() === 'guided'
      ? `<p id="home-nara-guidance"><strong>Saran Nara</strong> ${country
        ? 'Mulai dari bacaan Dasar untuk mengenal letak, tempat, budaya, dan frasa.'
        : 'Pilih negara yang membuatmu penasaran, lalu buka bacaan Dasar dari Atlas.'}</p>`
      : '';
    const todayEntries = activity.days[activity.today]?.length || 0;
    home.innerHTML = `<div class="dispatch">
      <div class="dispatch-grid">
        <article class="dispatch-hero">
          <div class="dispatch-hero-copy">
            ${country ? `<p class="dispatch-kicker">${escapeHtml(country.region)} · Tujuan aktif</p>` : ''}
            <h1>${country ? `Berangkat ke ${escapeHtml(country.name)}` : 'Pilih negara yang ingin kamu pelajari'}</h1>
            <p>Halo, ${escapeHtml(getName())}. ${country
              ? 'Baca pengantar geografi, tempat, budaya, dan frasa dari tujuanmu.'
              : 'Buka atlas untuk menemukan tempat, budaya, dan frasa dari seluruh katalog Asia.'}</p>
            ${naraGuide}
            <div class="dispatch-actions">
              ${country ? '<button type="button" class="dispatch-primary" data-journal-action="basics">Baca Dasar</button>' : ''}
              <button type="button" class="${country ? 'dispatch-secondary' : 'dispatch-primary'}" data-journal-action="atlas">${country ? 'Buka tujuan di Atlas' : 'Pilih negara di Atlas'}</button>
            </div>
          </div>
          <figure class="dispatch-visual">
            <img src="${escapeHtml(country?.photo || '/landing/media/world-poster.webp')}" alt="${escapeHtml(country?.photoAlt || '')}" width="640" height="400" decoding="async">
            <figcaption>${escapeHtml(country?.photoTitle || country?.name || 'Bentang Asia di atlas Sapa Asia')}</figcaption>
          </figure>
        </article>
        <div class="dispatch-side">
          <section class="dispatch-log">
            <h2>Jejak belajar</h2>
            <p class="dispatch-streak"><strong>${activity.streak}</strong> hari beruntun</p>
            <div class="dispatch-week" aria-label="Aktivitas pekan ini">${week}</div>
            <p>${todayEntries ? `${todayEntries} catatan belajar hari ini` : 'Belum ada catatan hari ini'}</p>
            <button type="button" class="dispatch-text-link" data-journal-action="calendar">Buka kalender &#8599;</button>
          </section>
          <section class="dispatch-desk">
            <h2>Meja Ekspedisi</h2>
            <p>Berlatih sapaan, dialog, dan rute di Jepang, Indonesia, atau Korea Selatan.</p>
            <button type="button" class="dispatch-text-link" data-journal-action="desk">Duduk di meja &#8594;</button>
            <img class="dispatch-desk-art" src="/landing/media/nara-wave.webp" alt="" width="140" height="134" decoding="async">
          </section>
        </div>
      </div>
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
    const action = event.target.closest('[data-journal-action]')?.dataset.journalAction;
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

