import {
  STAGE_CATEGORIES,
  classifyActivityEntry,
  computeHeatLevel,
  computeMonthMetrics,
  computeRegionCoverage,
  computeWeeklyDigest,
  formatWeeklyDigestText,
  getCategoryMeta,
  loadDailyNote,
  saveDailyNote,
} from './dashboard-journal-store.mjs';

const dayFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdayShort = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const dateFromKey = key => new Date(`${key}T12:00:00Z`);
const keyFromDate = date => date.toISOString().slice(0, 10);

const SVG_ARROW = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10h11m-4.5-4.5L15.5 10 11 14.5"/></svg>';
const SVG_PREV = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>';
const SVG_NEXT = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>';
const SVG_COPY = '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/></svg>';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function buildFilteredDays(days, filterCat) {
  if (filterCat === 'all') return days;
  const out = {};
  for (const [day, list] of Object.entries(days || {})) {
    const matched = (list || []).filter(entry => classifyActivityEntry(entry) === filterCat);
    if (matched.length) out[day] = matched;
  }
  return out;
}

function renderStatsHtml({ streak, longestStreak, monthStats, dueNow }) {
  return `
    <div class="jc-stats" aria-label="Ringkasan progres jurnal">
      <div class="jc-stat" data-tone="terracotta">
        <span>Streak Aktif</span>
        <strong>${streak} hari</strong>
        <small>${monthStats.todayCount ? `${monthStats.todayCount} aktivitas hari ini` : 'Mulai 1 sesi hari ini'}</small>
      </div>
      <div class="jc-stat" data-tone="teal">
        <span>Rekor Terbaik</span>
        <strong>${longestStreak} hari</strong>
        <small>Konsistensi terpanjang</small>
      </div>
      <div class="jc-stat" data-tone="sage">
        <span>Aktif Bulan Ini</span>
        <strong>${monthStats.activeDays} hari</strong>
        <small>${monthStats.totalActivities} total aktivitas</small>
      </div>
      <button type="button" class="jc-stat${dueNow ? ' jc-stat--amber' : ''}" data-tone="amber" data-journal-open-srs>
        <span>Ulasan SRS Jatuh Tempo</span>
        <strong>${dueNow} kartu</strong>
        <small>${dueNow ? 'Klik untuk ulas sekarang' : 'Semua ulasan aman'}</small>
      </button>
    </div>`;
}

function renderCalendarGridHtml({ selectedDay, today, filteredDays, dueByDate }) {
  const date = dateFromKey(selectedDay);
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12));
  const leading = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const blanks = '<span aria-hidden="true"></span>'.repeat(leading);
  const cells = Array.from({ length: count }, (_, idx) => {
    const d = new Date(first);
    d.setUTCDate(idx + 1);
    const key = keyFromDate(d);
    const entries = filteredDays[key]?.length || 0;
    const dueCount = dueByDate[key]?.length || 0;
    const isFuture = key > today;
    const disabled = isFuture && dueCount === 0;
    const heat = isFuture ? 0 : computeHeatLevel(entries);
    const labelParts = [dayFormat.format(d)];
    if (entries) labelParts.push(`${entries} catatan belajar`);
    if (dueCount) labelParts.push(`${dueCount} kartu SRS terjadwal`);
    return `<button type="button" class="jc-day" data-journal-date="${key}" data-heat="${heat}"
      aria-label="${escapeHtml(labelParts.join(', '))}" aria-pressed="${key === selectedDay}"
      ${key === today ? 'aria-current="date"' : ''} ${disabled ? 'disabled' : ''}>
      <span>${idx + 1}</span>
      ${dueCount ? `<span class="jc-day-srs" aria-hidden="true">${dueCount}</span>` : ''}
    </button>`;
  }).join('');
  return { monthLabel: monthFormat.format(first), blanks, cells };
}

function renderEntriesListHtml({ entries, rawCount, filterCat, isFuture, hasDue, getCountryById }) {
  if (isFuture && hasDue && !entries.length) {
    return '<p class="jc-future-hint">Tanggal mendatang. Kartu di bawah dijadwalkan ulang otomatis oleh algoritma SM-2.</p>';
  }
  if (!entries.length) {
    if (filterCat !== 'all' && rawCount > 0) {
      const catLabel = STAGE_CATEGORIES.find(c => c.id === filterCat)?.label || filterCat;
      return `<div class="jc-empty">
        <p>Ada ${rawCount} aktivitas lain pada tanggal ini, namun tidak ada untuk filter <strong>${escapeHtml(catLabel)}</strong>.</p>
        <button type="button" class="jc-head-cta jc-head-cta--ghost" data-journal-filter="all">Tampilkan semua tahap</button>
      </div>`;
    }
    return `<div class="jc-empty">
      <p>Belum ada catatan belajar pada tanggal dan filter ini.</p>
      <button type="button" class="jc-head-cta" data-journal-action="coach">Mulai sesi 5 mnt bersama Nara ${SVG_ARROW}</button>
    </div>`;
  }
  return `<ul class="jc-entry-list">${entries.map(entry => {
    const cat = classifyActivityEntry(entry);
    const meta = getCategoryMeta(cat);
    const countryName = getCountryById(entry.countryId)?.name || entry.countryId;
    return `<li>
      <button type="button" class="jc-entry-btn" data-stage-cat="${escapeHtml(cat)}" data-journal-entry-view="${escapeHtml(meta.view)}" data-journal-entry-country="${escapeHtml(entry.countryId)}">
        <span>
          <span class="jc-entry-tag">${escapeHtml(meta.stage)} · ${escapeHtml(meta.label)}</span>
          <strong>${escapeHtml(countryName)}</strong>
          <small>${escapeHtml(entry.title)}</small>
        </span>
        ${SVG_ARROW}
      </button>
    </li>`;
  }).join('')}</ul>`;
}

function renderSrsForecastBoxHtml(dueCards, isSelectedToday) {
  if (!dueCards.length) return '';
  const shown = dueCards.slice(0, 6);
  const extra = dueCards.length - shown.length;
  return `<div class="jc-srs-box">
    <div class="jc-srs-box-head">
      <h3>${isSelectedToday ? `Jadwal ulas hari ini (${dueCards.length} kartu)` : `Prakiraan ulas SRS (${dueCards.length} kartu)`}</h3>
      ${isSelectedToday ? '<button type="button" class="jc-chip is-active" data-journal-open-srs>Ulas sekarang</button>' : ''}
    </div>
    <div class="jc-srs-pills">
      ${shown.map(c => `<span class="jc-srs-pill"><strong dir="auto">${escapeHtml(c.script)}</strong> · ${escapeHtml(c.countryName)}</span>`).join('')}
      ${extra > 0 ? `<span class="jc-srs-pill">+${extra} lainnya</span>` : ''}
    </div>
  </div>`;
}

function renderDigestHtml(weekly, coverage) {
  if (!coverage.rows.length) return '';
  const topText = weekly.topRegion
    ? `Kawasan teraktif: ${weekly.topRegion.replace('Asia ', '')} (${weekly.topCount})`
    : 'Belum ada aktivitas 7 hari terakhir';
  const weakText = coverage.weakest ? ` · Paling jarang: ${coverage.weakest.shortLabel} (${coverage.weakest.pct}%)` : '';
  return `<section class="jc-card jc-digest" aria-label="Rekap mingguan dan cakupan 5 kawasan Asia">
    <div class="jc-digest-head">
      <div>
        <h2>Rekap 7 Hari &amp; Cakupan Kawasan</h2>
        <p>${weekly.activeDays} hari aktif · ${weekly.totalActions} aktivitas · ${escapeHtml(topText + weakText)}</p>
      </div>
      <div class="jc-digest-actions">
        <button type="button" class="jc-copy-btn" data-journal-copy-digest>${SVG_COPY} <span>Salin rekap</span></button>
        <span class="jc-note-status" id="jc-copy-status" role="status"></span>
      </div>
    </div>
    <div class="jc-regions">
      ${coverage.rows.map(row => `
        <button type="button" class="jc-region-btn" data-journal-region="${escapeHtml(row.region)}">
          <span class="jc-region-top"><strong>${escapeHtml(row.shortLabel)}</strong><small>${row.done}/${row.total}</small></span>
          <span class="jc-bar-track"><span class="jc-bar-fill" style="width:${row.pct}%"></span></span>
        </button>`).join('')}
    </div>
  </section>`;
}

export function createDashboardJournal({
  calendar,
  getUserId = () => 'guest',
  getActivity,
  getCountryById = () => null,
  getCatalog = () => [],
  getVisitedIds = () => [],
  getSrsForecast = () => ({ dueNow: 0, dueByDate: {} }),
  open = () => {},
  openCountry = null,
  openRegion = null,
  openSrs = null,
}) {
  let selectedDay = getActivity().today;
  let filterCat = 'all';
  let lastDigestText = '';

  function renderCalendar(focusSelector = '') {
    if (!calendar) return;
    const uid = getUserId();
    const { days, today, streak, longestStreak, persisted, journey } = getActivity();
    const catalog = getCatalog();
    const forecast = getSrsForecast() || { dueNow: 0, dueByDate: {} };
    const dueByDate = forecast.dueByDate || {};
    if (selectedDay > today && !(dueByDate[selectedDay]?.length)) selectedDay = today;

    const filteredDays = buildFilteredDays(days, filterCat);
    const monthKey = selectedDay.slice(0, 7);
    const monthStats = computeMonthMetrics(filteredDays, monthKey, today);
    const { monthLabel, blanks, cells } = renderCalendarGridHtml({ selectedDay, today, filteredDays, dueByDate });
    const entries = filteredDays[selectedDay] || [];
    const rawCount = (days[selectedDay] || []).length;
    const dueTodayOrFuture = dueByDate[selectedDay] || [];
    const note = loadDailyNote(uid, selectedDay);
    const weekly = computeWeeklyDigest(days, today, catalog);
    const coverage = computeRegionCoverage(catalog, getVisitedIds(), journey?.stamps || []);
    lastDigestText = formatWeeklyDigestText({ today, streak, longestStreak, dueNow: forecast.dueNow || 0, weekly, coverage });
    const isFuture = selectedDay > today;
    const dayBadge = selectedDay === today ? 'Hari ini' : (isFuture ? 'Jadwal ulas' : 'Riwayat');
    const weekdays = weekdayShort.map(lbl => `<span>${lbl}</span>`).join('');
    const chips = STAGE_CATEGORIES.map(c => `
      <button type="button" class="jc-chip" data-stage-cat="${c.id}" data-journal-filter="${c.id}" aria-pressed="${filterCat === c.id}">${escapeHtml(c.label)}</button>`).join('');

    calendar.innerHTML = `<div class="journal-calendar">
      <header class="jc-heading jc-hero-band">
        <div>
          <p class="jc-kicker">Buku Jurnal Ekspedisi</p>
          <h1>Jurnal &amp; Kalender</h1>
          <p>Pantau intensitas belajar harian, jadwal ulas kartu SRS, dan lanjutkan negara dari catatanmu.</p>
        </div>
        <button type="button" class="jc-head-cta jc-hero-cta" data-journal-action="coach">Buka Rencana Nara ${SVG_ARROW}</button>
      </header>
      ${persisted ? '' : '<p class="jc-warn" role="status">Penyimpanan browser tidak tersedia. Catatan sesi ini dapat hilang saat halaman ditutup.</p>'}
      ${renderStatsHtml({ streak, longestStreak, monthStats, dueNow: forecast.dueNow || 0 })}
      <div class="jc-filters" role="group" aria-label="Saring aktivitas berdasarkan tahap">${chips}</div>
      <div class="jc-cal-layout">
        <section class="jc-card" aria-label="Peta intensitas dan jadwal belajar">
          <div class="jc-board-head">
            <h2 aria-live="polite">${escapeHtml(monthLabel)}</h2>
            <div class="jc-month-nav">
              <button type="button" class="jc-today-btn" data-journal-today ${selectedDay === today ? 'disabled' : ''}>Hari ini</button>
              <button type="button" class="jc-nav-btn" data-journal-month="-1" aria-label="Bulan sebelumnya">${SVG_PREV}</button>
              <button type="button" class="jc-nav-btn" data-journal-month="1" aria-label="Bulan berikutnya">${SVG_NEXT}</button>
            </div>
          </div>
          <div class="jc-weekdays">${weekdays}</div>
          <div class="jc-grid">${blanks}${cells}</div>
          <div class="jc-legend">
            <span class="jc-legend-scale">Sepi <i class="jc-swatch" data-heat="0"></i><i class="jc-swatch" data-heat="1"></i><i class="jc-swatch" data-heat="2"></i><i class="jc-swatch" data-heat="3"></i> Padat</span>
            <span>Lencana angka amber = kartu SRS terjadwal</span>
          </div>
        </section>
        <section class="jc-card" aria-label="Lembar catatan harian" aria-live="polite">
          <div class="jc-detail-head">
            <h2>${escapeHtml(dayFormat.format(dateFromKey(selectedDay)))}</h2>
            <span class="jc-badge${selectedDay === today ? ' jc-badge--today' : ''}">${dayBadge}</span>
          </div>
          ${renderEntriesListHtml({ entries, rawCount, filterCat, isFuture, hasDue: dueTodayOrFuture.length > 0, getCountryById })}
          ${renderSrsForecastBoxHtml(dueTodayOrFuture, selectedDay === today)}
          <div class="jc-note-box">
            <div class="jc-note-head">
              <label for="jc-daily-note">Catatan lapangan</label>
              <span class="jc-note-status" id="jc-note-status">${note ? `Tersimpan (${note.length}/800)` : 'Opsional (0/800)'}</span>
            </div>
            <textarea class="jc-note-input" id="jc-daily-note" maxlength="800" placeholder="Catat frasa baru, etika unik, atau target belajarmu hari ini...">${escapeHtml(note)}</textarea>
          </div>
        </section>
      </div>
      ${renderDigestHtml(weekly, coverage)}
    </div>`;

    if (focusSelector) {
      const target = calendar.querySelector(focusSelector) || calendar.querySelector('[aria-pressed="true"]');
      if (target && !target.disabled) target.focus({ preventScroll: true });
    }
  }

  calendar?.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-journal-open-srs]')) { openSrs?.(); return; }
    if (target.closest('[data-journal-today]')) {
      selectedDay = getActivity().today;
      renderCalendar(`[data-journal-date="${selectedDay}"]`);
      return;
    }
    if (target.closest('[data-journal-copy-digest]')) {
      const status = calendar.querySelector('#jc-copy-status');
      const done = ok => { if (status) status.textContent = ok ? 'Tersalin!' : 'Gagal salin'; };
      const fallbackCopy = () => {
        try {
          const area = document.createElement('textarea');
          area.value = lastDigestText;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          const ok = document.execCommand('copy');
          area.remove();
          done(Boolean(ok));
        } catch {
          done(false);
        }
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(lastDigestText).then(() => done(true), fallbackCopy);
      } else {
        fallbackCopy();
      }
      return;
    }
    const action = target.closest('[data-journal-action]')?.dataset.journalAction;
    if (action) { open(action); return; }
    const reg = target.closest('[data-journal-region]')?.dataset.journalRegion;
    if (reg) { openRegion?.(reg); return; }
    const filter = target.closest('[data-journal-filter]')?.dataset.journalFilter;
    if (filter) { filterCat = filter; renderCalendar(`[data-journal-filter="${filter}"]`); return; }
    const entryBtn = target.closest('[data-journal-entry-view]');
    if (entryBtn) {
      const view = entryBtn.dataset.journalEntryView;
      const cid = entryBtn.dataset.journalEntryCountry;
      if (view === 'srs') openSrs?.();
      else if (view === 'atlas' && openCountry && cid) openCountry(cid);
      else open(view, cid);
      return;
    }
    const day = target.closest('[data-journal-date]')?.dataset.journalDate;
    if (day) { selectedDay = day; renderCalendar(`[data-journal-date="${day}"]`); return; }
    const dir = target.closest('[data-journal-month]')?.dataset.journalMonth;
    if (dir) {
      const d = dateFromKey(selectedDay);
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + Number(dir));
      selectedDay = keyFromDate(d);
      renderCalendar(`[data-journal-month="${dir}"]`);
    }
  });

  calendar?.addEventListener('input', event => {
    const el = event.target;
    if (!(el instanceof HTMLTextAreaElement) || el.id !== 'jc-daily-note') return;
    const ok = saveDailyNote(getUserId(), selectedDay, el.value);
    const status = calendar.querySelector('#jc-note-status');
    const len = el.value.trim().length;
    if (status) status.textContent = ok ? (len ? `Tersimpan otomatis (${len}/800)` : 'Kosong (0/800)') : 'Gagal simpan';
  });

  return { renderHome: () => {}, renderCalendar, growth: () => '' };
}
