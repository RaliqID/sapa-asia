import {
  STAGE_CATEGORIES,
  classifyActivityEntry,
  computeHeatLevel,
  computeDailyWeekBars,
  computeMonthMetrics,
  computeRegionCoverage,
  computeWeeklyDigest,
  formatWeeklyDigestText,
  getCategoryMeta,
  loadDailyNote,
  saveDailyNote,
} from './dashboard-journal-store.mjs';

const dayFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
});
const fullDayFormat = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const weekdayShort = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const dateFromKey = key => new Date(`${key}T12:00:00Z`);
const keyFromDate = date => date.toISOString().slice(0, 10);

const SVG_ARROW = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10h10m-4-4 4 4-4 4"/></svg>';
const SVG_PREV = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5"/></svg>';
const SVG_NEXT = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4.5 13 10l-5.5 5.5"/></svg>';
const SVG_COPY = '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/><path d="M13 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/></svg>';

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

function renderSummaryStripHtml({ streak, longestStreak, monthStats, dueNow }) {
  return `
    <div class="ed-metrics jc-stats" aria-label="Ringkasan belajar">
      <div class="ed-metric jc-stat">
        <strong>${streak} <small>hari</small></strong>
        <span>Beruntun · rekor ${longestStreak} hari</span>
      </div>
      <div class="ed-metric jc-stat">
        <strong>${monthStats.totalActivities} <small>aktivitas</small></strong>
        <span>${monthStats.activeDays} hari aktif bulan ini</span>
      </div>
      <button type="button" class="ed-metric ed-metric--btn jc-stat${dueNow ? ' is-due' : ''}" data-journal-open-srs>
        <strong>${dueNow} <small>kartu</small></strong>
        <span>${dueNow ? 'Siap diulas sekarang' : 'Jadwal ulas aman'}</span>
      </button>
    </div>`;
}

function renderCalendarGridHtml({ selectedDay, today, filteredDays, dueByDate }) {
  const date = dateFromKey(selectedDay);
  const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12));
  const leading = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const blanks = '<span class="ed-day-blank" aria-hidden="true"></span>'.repeat(leading);
  const cells = Array.from({ length: count }, (_, idx) => {
    const d = new Date(first);
    d.setUTCDate(idx + 1);
    const key = keyFromDate(d);
    const entries = filteredDays[key]?.length || 0;
    const dueCount = dueByDate[key]?.length || 0;
    const isFuture = key > today;
    const disabled = isFuture && dueCount === 0;
    const heat = isFuture ? 0 : computeHeatLevel(entries);
    const labelParts = [fullDayFormat.format(d)];
    if (entries) labelParts.push(`${entries} aktivitas`);
    if (dueCount) labelParts.push(`${dueCount} kartu SRS terjadwal`);
    return `<button type="button" class="ed-day jc-day" data-journal-date="${key}" data-heat="${heat}"
      aria-label="${escapeHtml(labelParts.join(', '))}" aria-pressed="${key === selectedDay}"
      ${key === today ? 'aria-current="date"' : ''} ${disabled ? 'disabled' : ''}>
      <span class="ed-day-num">${idx + 1}</span>
      ${dueCount ? `<span class="ed-day-due jc-day-srs" aria-hidden="true">${dueCount}</span>` : `<span class="ed-day-dot" aria-hidden="true"></span>`}
    </button>`;
  }).join('');
  return { monthLabel: monthFormat.format(first), blanks, cells };
}

function renderEntriesHtml({ entries, rawCount, filterCat, isFuture, hasDue, getCountryById }) {
  if (isFuture && hasDue && !entries.length) {
    return '<p class="ed-future-note jc-future-hint">Tanggal mendatang. Kartu frasa di bawah akan muncul otomatis untuk diulas.</p>';
  }
  if (!entries.length) {
    if (filterCat !== 'all' && rawCount > 0) {
      const catLabel = STAGE_CATEGORIES.find(c => c.id === filterCat)?.label || filterCat;
      return `<div class="ed-empty jc-empty">
        <p>Ada ${rawCount} aktivitas lain hari ini, tapi belum ada untuk filter <strong>${escapeHtml(catLabel)}</strong>.</p>
        <button type="button" class="ed-link-btn" data-journal-filter="all">Tampilkan semua</button>
      </div>`;
    }
    return `<div class="ed-empty jc-empty">
      <p>Belum ada catatan belajar pada tanggal ini.</p>
      <button type="button" class="ed-primary-btn" data-journal-action="coach">Mulai belajar 5 menit ${SVG_ARROW}</button>
    </div>`;
  }
  return `<ul class="ed-timeline">${entries.map(entry => {
    const cat = classifyActivityEntry(entry);
    const meta = getCategoryMeta(cat);
    const countryName = getCountryById(entry.countryId)?.name || entry.countryId;
    return `<li>
      <button type="button" class="ed-entry jc-entry-btn" data-stage-cat="${escapeHtml(cat)}" data-journal-entry-view="${escapeHtml(meta.view)}" data-journal-entry-country="${escapeHtml(entry.countryId)}">
        <span class="ed-entry-dot" aria-hidden="true"></span>
        <span class="ed-entry-copy">
          <strong>${escapeHtml(countryName)}</strong>
          <small>${escapeHtml(meta.label)} · ${escapeHtml(entry.title)}</small>
        </span>
        <span class="ed-entry-go" aria-hidden="true">${SVG_ARROW}</span>
      </button>
    </li>`;
  }).join('')}</ul>`;
}

function renderSrsStripHtml(dueCards, isSelectedToday) {
  if (!dueCards.length) return '';
  const shown = dueCards.slice(0, 5);
  const extra = dueCards.length - shown.length;
  return `<div class="ed-bookmark">
    <div class="ed-bookmark-head">
      <span>${isSelectedToday ? `${dueCards.length} frasa siap diulas hari ini` : `${dueCards.length} frasa terjadwal di tanggal ini`}</span>
      ${isSelectedToday ? '<button type="button" class="ed-text-cta" data-journal-open-srs>Ulas sekarang</button>' : ''}
    </div>
    <div class="ed-bookmark-list">
      ${shown.map(c => `<span class="ed-phrase-tag"><strong dir="auto">${escapeHtml(c.script)}</strong> ${escapeHtml(c.countryName)}</span>`).join('')}
      ${extra > 0 ? `<span class="ed-phrase-tag">+${extra}</span>` : ''}
    </div>
  </div>`;
}

function renderCoverageStripHtml(weekly, coverage) {
  if (!coverage.rows.length) return '';
  const summary = weekly.totalActions
    ? `${weekly.activeDays} hari aktif · ${weekly.totalActions} aktivitas minggu ini`
    : 'Belum ada aktivitas minggu ini';
  return `<section class="ed-coverage" aria-label="Cakupan 5 kawasan Asia">
    <div class="ed-coverage-head">
      <div>
        <h2>Peta Kawasan Asia</h2>
        <p>${escapeHtml(summary)}</p>
      </div>
      <div class="ed-coverage-actions">
        <span class="ed-status" id="jc-copy-status" role="status"></span>
        <button type="button" class="ed-quiet-btn" data-journal-copy-digest>${SVG_COPY} <span>Salin rekap</span></button>
      </div>
    </div>
    <div class="ed-region-row">
      ${coverage.rows.map(row => `
        <button type="button" class="ed-region jc-region-btn" data-journal-region="${escapeHtml(row.region)}">
          <span class="ed-region-label"><strong>${escapeHtml(row.shortLabel)}</strong><small>${row.done}/${row.total}</small></span>
          <span class="ed-track"><span class="ed-fill" style="width:${row.pct}%"></span></span>
        </button>`).join('')}
    </div>
  </section>`;
}

function renderWeeklyBarsHtml(weekBars) {
  const goalPills = [50, 100, 150].map(v => `
    <button type="button" class="ed-goal-pill${weekBars.goal === v ? ' is-active' : ''}" data-journal-xp-goal="${v}" aria-pressed="${weekBars.goal === v}">${v} XP</button>`).join('');
  const cols = weekBars.bars.map(b => `
    <div class="ed-week-col${b.isToday ? ' is-today' : ''}${b.met ? ' is-met' : ''}${b.isFuture ? ' is-future' : ''}" title="${escapeHtml(`${b.label}: ${b.count} aktivitas (~${b.estXp} XP)`)}">
      <div class="ed-week-track"><i style="height:${b.heightPct}%"></i></div>
      <span class="ed-week-lbl">${escapeHtml(b.label)}</span>
      <small class="ed-week-val">${b.isFuture ? '–' : b.count}</small>
    </div>`).join('');
  return `<section class="ed-weekly-band" aria-label="Target harian dan grafik mingguan">
    <div class="ed-weekly-head">
      <div>
        <h2>Target Harian &amp; Rekap Minggu Ini</h2>
        <p>Hari ini ~<strong>${weekBars.todayEstXp} / ${weekBars.goal} XP</strong> (${weekBars.todayPct}%) · ${weekBars.totalCount} aktivitas minggu ini · ${weekBars.goalsMet} hari capai target</p>
      </div>
      <div class="ed-goal-group" role="group" aria-label="Pilih target XP harian">${goalPills}</div>
    </div>
    <div class="ed-week-bars" role="img" aria-label="Grafik aktivitas Senin sampai Minggu">${cols}</div>
  </section>`;
}

export function createDashboardJournal({
  calendar,
  getUserId = () => 'guest',
  getActivity,
  getCountryById = () => null,
  getCatalog = () => [],
  getVisitedIds = () => [],
  getDailyXpGoal = () => 100,
  onSetDailyXpGoal = null,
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
    const weekBars = computeDailyWeekBars(days, today, getDailyXpGoal());
    const coverage = computeRegionCoverage(catalog, getVisitedIds(), journey?.stamps || []);
    lastDigestText = formatWeeklyDigestText({ today, streak, longestStreak, dueNow: forecast.dueNow || 0, weekly, coverage });
    const isFuture = selectedDay > today;
    const dayTag = selectedDay === today ? 'Hari ini' : (isFuture ? 'Jadwal ulas' : 'Riwayat');
    const weekdays = weekdayShort.map(lbl => `<span>${lbl}</span>`).join('');
    const tabs = STAGE_CATEGORIES.map(c => `
      <button type="button" class="ed-filter-tab" data-journal-filter="${c.id}" aria-pressed="${filterCat === c.id}">${escapeHtml(c.label)}</button>`).join('');

    calendar.innerHTML = `<div class="journal-calendar ed-page">
      <header class="ed-head">
        <div class="ed-head-copy">
          <h1>Kalender Belajar</h1>
          <p>Lihat hari kamu belajar, cek jadwal ulas frasa, dan tulis catatan singkat.</p>
        </div>
        <nav class="ed-switch" aria-label="Pindah antara Kalender dan Asisten Nara">
          <button type="button" class="ed-switch-btn is-active" aria-current="page">Kalender</button>
          <button type="button" class="ed-switch-btn" data-journal-action="coach">Asisten Nara</button>
        </nav>
      </header>
      ${persisted ? '' : '<p class="ed-warn" role="status">Penyimpanan browser tidak tersedia. Catatan sesi ini dapat hilang saat halaman ditutup.</p>'}
      ${renderSummaryStripHtml({ streak, longestStreak, monthStats, dueNow: forecast.dueNow || 0 })}
      <div class="ed-spread">
        <section class="ed-sheet ed-sheet--cal" aria-label="Kalender bulanan">
          <div class="ed-cal-head">
            <h2 aria-live="polite">${escapeHtml(monthLabel)}</h2>
            <div class="ed-cal-nav">
              <button type="button" class="ed-quiet-btn" data-journal-today ${selectedDay === today ? 'disabled' : ''}>Hari ini</button>
              <button type="button" class="ed-icon-btn" data-journal-month="-1" aria-label="Bulan sebelumnya">${SVG_PREV}</button>
              <button type="button" class="ed-icon-btn" data-journal-month="1" aria-label="Bulan berikutnya">${SVG_NEXT}</button>
            </div>
          </div>
          <div class="ed-filter-row" role="group" aria-label="Saring aktivitas">${tabs}</div>
          <div class="ed-weekdays">${weekdays}</div>
          <div class="ed-days">${blanks}${cells}</div>
          <div class="ed-legend">
            <span><i class="ed-legend-dot" data-heat="1"></i><i class="ed-legend-dot" data-heat="2"></i><i class="ed-legend-dot" data-heat="3"></i> Intensitas belajar</span>
            <span><i class="ed-legend-stamp"></i> Jadwal ulas SRS</span>
          </div>
        </section>
        <section class="ed-sheet ed-sheet--log" aria-label="Catatan tanggal terpilih" aria-live="polite">
          <div class="ed-log-head jc-detail-head">
            <h2>${escapeHtml(dayFormat.format(dateFromKey(selectedDay)))}</h2>
            <span class="ed-tag${selectedDay === today ? ' is-today' : ''}">${dayTag}</span>
          </div>
          ${renderEntriesHtml({ entries, rawCount, filterCat, isFuture, hasDue: dueTodayOrFuture.length > 0, getCountryById })}
          ${renderSrsStripHtml(dueTodayOrFuture, selectedDay === today)}
          <div class="ed-note">
            <div class="ed-note-head">
              <label for="jc-daily-note">Catatan hari ini</label>
              <span class="ed-status" id="jc-note-status">${note ? `Tersimpan (${note.length}/800)` : '0/800'}</span>
            </div>
            <textarea class="ed-ruled-input" id="jc-daily-note" maxlength="800" placeholder="Tulis frasa baru, hal menarik, atau target kecilmu...">${escapeHtml(note)}</textarea>
          </div>
        </section>
      </div>
      ${renderWeeklyBarsHtml(weekBars)}
      ${renderCoverageStripHtml(weekly, coverage)}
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
    const goalBtn = target.closest('[data-journal-xp-goal]');
    if (goalBtn) {
      const nextGoal = Number(goalBtn.dataset.journalXpGoal);
      if ([50, 100, 150].includes(nextGoal)) {
        onSetDailyXpGoal?.(nextGoal);
        renderCalendar(`[data-journal-xp-goal="${nextGoal}"]`);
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
    if (status) status.textContent = ok ? (len ? `Tersimpan (${len}/800)` : '0/800') : 'Gagal simpan';
  });

  return { renderHome: () => {}, renderCalendar, growth: () => '' };
}
