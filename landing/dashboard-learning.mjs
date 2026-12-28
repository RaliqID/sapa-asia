import {
  formatExplorerCoachHint,
  loadExplorerProfile,
} from './explorer-onboarding.mjs';
import {
  classifyActivityEntry,
  computeRegionCoverage,
  loadCoachPrefs,
  loadDailyNote,
  loadSavedAdvice,
  loadSessionChecks,
  saveCoachPrefs,
  saveDailyNote,
  saveSavedAdvice,
  toggleSessionCheck,
} from './dashboard-journal-store.mjs';

const MINUTES_OPTIONS = [5, 10, 15];
const FOCUS_MODES = [
  { id: 'balanced', label: 'Seimbang' },
  { id: 'language', label: 'Kejar Bahasa' },
  { id: 'contest', label: 'Siap Lomba' },
  { id: 'explore', label: 'Jelajah Santai' },
];
const PROMPT_CHIPS = [
  'Latih sapaan',
  'Persiapan lomba geografi',
  'Etika & budaya lokal',
];

const SVG_CHECK = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6L15.5 6.5"/></svg>';
const SVG_SEND = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5"/></svg>';
const SVG_CHEVRON = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function splitMinutes(totalMinutes, count) {
  const safeCount = Math.max(1, count);
  const base = Math.floor(totalMinutes / safeCount);
  let rem = totalMinutes - base * safeCount;
  return Array.from({ length: safeCount }, () => {
    const val = base + (rem > 0 ? 1 : 0);
    if (rem > 0) rem -= 1;
    return val;
  });
}

function buildCandidates(t, countryName, weakestRegion) {
  return {
    srs: (t.srsDue || 0) > 0 ? {
      id: 'step-srs', category: 'review', stage: 'Ulas SRS',
      title: `Ulas ${t.srsDue} kartu sapaan jatuh tempo`,
      detail: 'Biar frasa yang sudah dipelajari tidak mudah lupa.',
      actionLabel: 'Ulas', target: 'srs',
    } : null,
    desk: (t.completedTopics || 0) < (t.totalTopics || 36) ? {
      id: 'step-desk', category: 'language', stage: 'Ruang Bahasa',
      title: `Lanjut 1 topik bahasa (${t.completedTopics || 0}/${t.totalTopics || 36})`,
      detail: 'Dengar audio asli dan coba dialog singkat.',
      actionLabel: 'Buka', target: 'desk',
    } : null,
    quest: (t.questConqueredCount || 0) < 48 ? {
      id: 'step-quest', category: 'quest', stage: 'Quest',
      title: `Main Quest ${countryName}`,
      detail: `Baru ${t.questConqueredCount || 0} dari 48 negara ditaklukkan.`,
      actionLabel: 'Main', target: 'quest',
    } : null,
    minigame: ((t.litLanterns || 0) < 10 || (t.foundArtifacts || 0) < 15) ? {
      id: 'step-game', category: 'game', stage: 'Pulau 3D',
      title: 'Jelajah Pulau Festival 3D',
      detail: `${t.litLanterns || 0}/10 lentera · ${t.foundArtifacts || 0}/15 artefak.`,
      actionLabel: 'Masuk', target: 'minigame',
    } : null,
    atlas: (t.exploredCount || 0) < 48 ? {
      id: 'step-atlas', category: 'atlas', stage: 'Atlas 3D',
      title: weakestRegion ? `Jelajahi ${weakestRegion.region}` : 'Buka 1 negara baru di Atlas',
      detail: weakestRegion ? `Kawasan ini baru ${weakestRegion.done}/${weakestRegion.total} dibuka.` : `${t.exploredCount || 0}/48 negara sudah dibuka.`,
      actionLabel: 'Lihat', target: 'atlas', region: weakestRegion?.region || '',
    } : null,
    expedition: (t.deskStamps || 0) < 48 ? {
      id: 'step-desk3d', category: 'expedition', stage: 'Meja 3D',
      title: 'Cetak 1 cap paspor di Meja 3D',
      detail: `${t.deskStamps || 0}/48 stempel negara terkumpul.`,
      actionLabel: 'Buka', target: 'expedition',
    } : null,
  };
}

const FOCUS_ORDER = {
  balanced: ['srs', 'desk', 'quest', 'minigame', 'atlas', 'expedition'],
  language: ['srs', 'desk', 'expedition', 'quest', 'atlas', 'minigame'],
  contest: ['srs', 'quest', 'atlas', 'desk', 'expedition', 'minigame'],
  explore: ['atlas', 'minigame', 'quest', 'desk', 'srs', 'expedition'],
};

export function buildAdaptiveCoachPlan({ telemetry = {}, minutes = 10, countryName = 'Indonesia', focusMode = 'balanced', weakestRegion = null } = {}) {
  const numMin = Number(minutes || 10);
  const maxSteps = numMin <= 5 ? 2 : 3;
  const pool = buildCandidates(telemetry, countryName, weakestRegion);
  const order = FOCUS_ORDER[focusMode] || FOCUS_ORDER.balanced;
  const picked = order.map(k => pool[k]).filter(Boolean).slice(0, maxSteps);
  const alloc = splitMinutes(numMin || 10, picked.length);
  return picked.map((step, i) => ({ ...step, minutes: alloc[i] }));
}

export function buildOfflineAiAdvice({ telemetry = {}, minutes = 10, goal = '', countryName = 'Indonesia', focusMode = 'balanced', weakestRegion = null } = {}) {
  const plan = buildAdaptiveCoachPlan({ telemetry, minutes, countryName, focusMode, weakestRegion });
  const focus = plan[0];
  const cleanGoal = String(goal || '').trim();
  const prefix = cleanGoal
    ? `Targetmu (“${cleanGoal}”) untuk sesi ${minutes} menit cocok dipadukan dengan progresmu saat ini`
    : `Saran lokal Nara untuk sesi ${minutes} menit (${telemetry.exploredCount || 0}/48 negara, ${telemetry.completedTopics || 0}/36 topik)`;
  const nextLine = focus
    ? `Prioritas utama: ${focus.title}. ${focus.detail}`
    : 'Semua target utama sudah selesai. Ulangi Dek SRS untuk menjaga hafalan.';
  return `${prefix}: ${nextLine}`;
}

function formatTimer(sec) {
  const safe = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function resolveSelectedCountry(catalog, preferredId, fallbackId, fallbackName) {
  const list = Array.isArray(catalog) ? catalog : [];
  const match = list.find(c => c.id === preferredId) || list.find(c => c.id === fallbackId);
  if (match) return { id: match.id, name: match.name || match.id };
  const cid = /^[A-Z]{3}$/.test(preferredId || '') ? preferredId : (/^[A-Z]{3}$/.test(fallbackId || '') ? fallbackId : 'IDN');
  return { id: cid, name: fallbackName || cid };
}

function sortedCountryCatalog(catalog) {
  const list = Array.isArray(catalog) && catalog.length
    ? catalog
    : [{ id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara' }, { id: 'JPN', name: 'Jepang', region: 'Asia Timur' }, { id: 'SGP', name: 'Singapura', region: 'Asia Tenggara' }];
  return [...list].sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id), 'id'));
}

function renderPickerOptionsHtml(list, selectedId, query = '') {
  const q = String(query || '').trim().toLowerCase();
  const filtered = q
    ? list.filter(c => `${c.name || ''} ${c.region || ''} ${c.id || ''}`.toLowerCase().includes(q))
    : list;
  if (!filtered.length) return `<li class="na-picker-empty">Negara tidak ditemukan.</li>`;
  return filtered.map(c => {
    const active = c.id === selectedId;
    return `<li><button type="button" role="option" aria-selected="${active}" class="na-picker-opt${active ? ' is-selected' : ''}" data-pick-country="${escapeHtml(c.id)}"><span>${escapeHtml(c.name || c.id)}</span><small>${active ? 'Aktif' : escapeHtml(c.region || c.id)}</small></button></li>`;
  }).join('');
}

function buildGreetingText({ streak, srsDue, completedSteps, totalSteps }) {
  if (totalSteps > 0 && completedSteps >= totalSteps) return 'Semua langkah hari ini tuntas. Cek jejakmu di Kalender.';
  if (srsDue > 0) return `Ada ${srsDue} frasa menunggu diulas hari ini.`;
  if (streak > 0) return `Streak ${streak} harimu sedang jalan. Lanjutkan satu sesi singkat.`;
  return 'Pilih durasi singkat, lalu selesaikan satu per satu.';
}

export function createLearningRooms({
  coach,
  getUserId = () => 'guest',
  getActivity = () => ({ today: new Date().toISOString().slice(0, 10), streak: 0, days: {} }),
  getCatalog = () => [],
  getVisitedIds = () => [],
  openView,
  openRegion,
  openCountry,
  openBasics,
  openSrs,
  openCalendar,
  onCountryChange,
  getCoachTelemetry,
  getCountryName,
}) {
  let activeView;
  let studyRequest;
  let capsPromise = null;
  let timerId = 0;
  let timerRemaining = 0;
  let timerRunning = false;
  let outsidePickerHandler = null;

  function clearPickerListener() {
    if (outsidePickerHandler) {
      document.removeEventListener('click', outsidePickerHandler);
      outsidePickerHandler = null;
    }
  }

  function stopTimer() {
    if (timerId) { clearInterval(timerId); timerId = 0; }
    timerRunning = false;
  }

  function hasStudyAi() {
    if (!capsPromise) {
      capsPromise = fetch('/api/capabilities')
        .then(r => (r.ok ? r.json() : null))
        .then(d => Boolean(d?.naraStudyAi))
        .catch(() => false);
    }
    return capsPromise;
  }

  function getTodayDoneCats() {
    const snap = getActivity();
    const list = snap?.days?.[snap.today] || [];
    return new Set(list.map(classifyActivityEntry));
  }

  function renderChecklist(steps, manualChecks, autoCats) {
    let foundCurrent = false;
    return steps.map((step, idx) => {
      const done = manualChecks.has(step.id) || autoCats.has(step.category);
      const isCurrent = !done && !foundCurrent;
      if (isCurrent) foundCurrent = true;
      return `<li class="na-item${done ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}">
        <button type="button" class="na-check nc-check" data-coach-toggle="${escapeHtml(step.id)}" aria-pressed="${done}" aria-label="Tandai selesai: ${escapeHtml(step.title)}">${done ? SVG_CHECK : idx + 1}</button>
        <div class="na-item-copy">
          <div class="na-item-title">
            <strong>${escapeHtml(step.title)}</strong>
            <span class="nc-step-min">${step.minutes} mnt</span>
          </div>
          <p>${escapeHtml(step.detail)}</p>
        </div>
        <button type="button" class="na-go" data-coach-target="${escapeHtml(step.target)}" data-coach-region="${escapeHtml(step.region || '')}">${escapeHtml(step.actionLabel)}</button>
      </li>`;
    }).join('');
  }

  function bindTimerUi(defaultSeconds) {
    if (!timerRunning && timerRemaining <= 0) timerRemaining = defaultSeconds;
    const paint = (finished = false) => {
      const clock = coach.querySelector('#nc-timer-clock');
      const toggleBtn = coach.querySelector('#nc-timer-toggle');
      const stateEl = coach.querySelector('#nc-timer-status');
      if (clock) clock.textContent = formatTimer(timerRemaining);
      if (toggleBtn) toggleBtn.textContent = timerRunning ? 'Jeda' : (finished ? 'Ulang' : 'Mulai');
      if (stateEl) {
        if (finished) stateEl.textContent = 'Sesi selesai. Tandai langkahmu!';
        else if (timerRunning) stateEl.textContent = 'Berjalan...';
        else stateEl.textContent = '';
      }
    };
    paint(false);
    coach.querySelector('#nc-timer-toggle')?.addEventListener('click', () => {
      if (timerRunning) { stopTimer(); paint(false); return; }
      if (timerRemaining <= 0) timerRemaining = defaultSeconds;
      timerRunning = true;
      timerId = window.setInterval(() => {
        timerRemaining = Math.max(0, timerRemaining - 1);
        if (timerRemaining <= 0) { stopTimer(); paint(true); return; }
        paint(false);
      }, 1000);
      paint(false);
    });
    coach.querySelector('#nc-timer-reset')?.addEventListener('click', () => {
      stopTimer();
      timerRemaining = defaultSeconds;
      paint(false);
    });
  }

  function paintAdviceBubble(adviceEl, entry) {
    if (!adviceEl || !entry) return;
    const isAi = /AI Nara/i.test(entry.label);
    adviceEl.innerHTML = `
      <span class="na-reply-src${isAi ? ' is-live' : ''} nc-advice-src${isAi ? ' nc-advice-src--live' : ''}">${escapeHtml(entry.label)}</span>
      <div class="na-reply-text nc-advice-body">${escapeHtml(entry.text)}</div>
      <div class="na-reply-foot">
        <button type="button" class="ed-text-cta" data-save-advice-note>Simpan ke catatan hari ini</button>
        <span class="ed-status" id="nc-advice-save-status" role="status"></span>
      </div>`;
    adviceEl.hidden = false;
  }

  function bindAiChat({ uid, today, telemetry, targetCountry, prefs, weakestRegion }) {
    const form = coach.querySelector('#study-request');
    const goalInput = coach.querySelector('#study-goal');
    const status = coach.querySelector('#study-connect-status');
    const advice = coach.querySelector('#study-advice');
    const ask = coach.querySelector('#study-ask');
    const badgeEl = coach.querySelector('#nc-ai-badge');
    let latestAdvice = loadSavedAdvice(uid, today);
    if (latestAdvice) paintAdviceBubble(advice, latestAdvice);

    hasStudyAi().then(ready => {
      if (!badgeEl || !badgeEl.isConnected) return;
      badgeEl.textContent = ready ? 'AI aktif · TokenHarbor' : 'Mode lokal';
      badgeEl.dataset.aiReady = ready ? 'true' : 'false';
    });

    advice?.addEventListener('click', event => {
      const btn = event.target instanceof Element ? event.target.closest('[data-save-advice-note]') : null;
      if (!btn || !latestAdvice) return;
      const existing = loadDailyNote(uid, today);
      const compact = `[${latestAdvice.countryName || targetCountry.name} · ${latestAdvice.minutes} mnt] ${latestAdvice.text.replace(/\s+/g, ' ')}`;
      const ok = saveDailyNote(uid, today, (existing ? `${existing}\n${compact}` : compact).slice(0, 800));
      const saveStatus = coach.querySelector('#nc-advice-save-status');
      if (saveStatus) saveStatus.textContent = ok ? 'Tersimpan di Kalender!' : 'Gagal menyimpan';
    });

    coach.querySelectorAll('[data-prompt-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!goalInput) return;
        goalInput.value = btn.dataset.promptChip || '';
        goalInput.focus({ preventScroll: true });
      });
    });

    form?.addEventListener('submit', async event => {
      event.preventDefault();
      if (studyRequest) return;
      const req = new AbortController();
      studyRequest = req;
      const deadline = setTimeout(() => req.abort(), 26000);
      const goal = goalInput.value.trim() || 'Lanjutkan ekspedisi';
      advice.hidden = true;
      ask.disabled = true;
      status.textContent = 'Nara sedang menyusun rencana...';
      try {
        const aiReady = await hasStudyAi();
        if (studyRequest !== req) return;
        const commit = (text, label, note) => {
          latestAdvice = { text, label, countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
          saveSavedAdvice(uid, today, latestAdvice);
          paintAdviceBubble(advice, latestAdvice);
          status.textContent = note;
        };
        if (!aiReady) {
          commit(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }), 'Rencana Adaptif Lokal', 'Mode lokal aktif.');
          return;
        }
        const cid = /^[A-Z]{3}$/.test(targetCountry.id || '') ? targetCountry.id : 'IDN';
        const stepsDone = Math.min(4, Math.max(0, Math.trunc(Number(telemetry.completedTopics || 0))));
        const res = await fetch('/api/nara-study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryId: cid, stepsDone, minutes: prefs.minutes, goal }),
          signal: req.signal,
        });
        const payload = await res.json().catch(() => null);
        if (studyRequest !== req) return;
        if (res.ok && typeof payload?.advice === 'string' && payload.advice.trim()) {
          commit(payload.advice.trim(), 'Saran AI Nara', 'Rencana siap dipakai dan tersimpan hari ini.');
        } else {
          commit(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }), 'Rencana Adaptif Lokal', 'Menggunakan saran lokal.');
        }
      } catch {
        if (studyRequest !== req) return;
        latestAdvice = {
          text: buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }),
          label: 'Rencana Adaptif Lokal',
          countryId: targetCountry.id,
          countryName: targetCountry.name,
          minutes: prefs.minutes,
        };
        saveSavedAdvice(uid, today, latestAdvice);
        paintAdviceBubble(advice, latestAdvice);
        status.textContent = 'Koneksi AI terputus, memakai mode lokal.';
      } finally {
        clearTimeout(deadline);
        if (studyRequest === req) { studyRequest = undefined; ask.disabled = false; }
      }
    });
  }

  function renderCoach() {
    if (!coach) return;
    const uid = getUserId();
    const prefs = loadCoachPrefs(uid);
    const explorerProfile = loadExplorerProfile(uid);
    const snap = getActivity();
    const today = snap.today;
    const catalog = getCatalog();
    const telemetry = getCoachTelemetry?.() || {};
    const targetCountry = resolveSelectedCountry(catalog, prefs.countryId, telemetry.countryId, getCountryName?.() || 'Asia');
    const coverage = computeRegionCoverage(catalog, getVisitedIds(), snap?.journey?.stamps || []);
    const weakestRegion = coverage.weakest;
    const steps = buildAdaptiveCoachPlan({ telemetry, minutes: prefs.minutes, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion });
    const manualChecks = loadSessionChecks(uid, today);
    const autoCats = getTodayDoneCats();
    const doneSteps = steps.filter(s => manualChecks.has(s.id) || autoCats.has(s.category)).length;
    const pct = steps.length ? Math.round((doneSteps / steps.length) * 100) : 0;
    const firstOpen = steps.find(s => !manualChecks.has(s.id) && !autoCats.has(s.category)) || steps[0];
    const defaultTimerSec = (firstOpen?.minutes || 5) * 60;

    coach.innerHTML = `<div class="learning-room learning-room--coach ed-page">
      <header class="ed-head">
        <div class="ed-head-copy">
          <h1 tabindex="-1">Asisten Nara</h1>
          <p>Pilih lama belajar, ikuti daftar langkahnya, atau tanya Nara langsung.</p>
        </div>
        <nav class="ed-switch" aria-label="Pindah antara Kalender dan Asisten Nara">
          <button type="button" class="ed-switch-btn" id="nc-open-calendar">Kalender</button>
          <button type="button" class="ed-switch-btn is-active" aria-current="page">Asisten Nara</button>
        </nav>
      </header>
      <div class="ed-metrics jc-stats" aria-label="Progres singkat">
        <div class="ed-metric jc-stat"><strong>${telemetry.exploredCount || 0}<small>/48</small></strong><span>Negara dibuka</span></div>
        <div class="ed-metric jc-stat"><strong>${telemetry.completedTopics || 0}<small>/${telemetry.totalTopics || 36}</small></strong><span>Topik bahasa</span></div>
        <button type="button" class="ed-metric ed-metric--btn jc-stat${telemetry.srsDue ? ' is-due' : ''}" id="nc-open-srs"><strong>${telemetry.srsDue || 0} <small>kartu</small></strong><span>${telemetry.srsDue ? 'Siap diulas' : 'Ulasan aman'}</span></button>
        <div class="ed-metric jc-stat"><strong>${snap.streak || 0} <small>hari</small></strong><span>Streak · ${telemetry.litLanterns || 0}/10 lentera</span></div>
      </div>
      <div class="na-grid">
        <section class="ed-sheet na-session" aria-label="Sesi belajar hari ini">
          <div class="na-session-head">
            <div>
              <h2>Sesi hari ini</h2>
              <p>${escapeHtml(formatExplorerCoachHint(explorerProfile) || buildGreetingText({ streak: snap.streak || 0, srsDue: telemetry.srsDue || 0, completedSteps: doneSteps, totalSteps: steps.length }))}</p>
            </div>
            <span class="na-progress-pill">${doneSteps}/${steps.length} selesai</span>
          </div>
          <div class="na-controls">
            <div class="na-min-seg" role="group" aria-label="Durasi sesi">
              ${MINUTES_OPTIONS.map(m => `<button type="button" class="na-min-btn" data-coach-min="${m}" aria-pressed="${prefs.minutes === m}">${m} mnt</button>`).join('')}
            </div>
            <label class="na-focus-wrap">
              <span class="sr-only">Fokus belajar</span>
              <select id="nc-focus-select" class="na-focus-select" aria-label="Fokus belajar">
                ${FOCUS_MODES.map(f => `<option value="${f.id}"${prefs.focus === f.id ? ' selected' : ''}>Fokus: ${escapeHtml(f.label)}</option>`).join('')}
              </select>
            </label>
          </div>
          <span class="ed-track"><span class="ed-fill" style="width:${pct}%"></span></span>
          <ol class="na-list">${renderChecklist(steps, manualChecks, autoCats)}</ol>
          <div class="na-timer">
            <div class="na-timer-left">
              <span class="na-timer-clock" id="nc-timer-clock">${formatTimer(defaultTimerSec)}</span>
              <span class="ed-status" id="nc-timer-status" role="status" aria-live="polite"></span>
            </div>
            <div class="na-timer-actions">
              <button type="button" class="ed-primary-btn na-timer-go" id="nc-timer-toggle">Mulai</button>
              <button type="button" class="ed-quiet-btn" id="nc-timer-reset">Reset</button>
            </div>
          </div>
        </section>
        <aside class="ed-sheet na-chat" aria-label="Tanya Nara">
          <div class="na-chat-head">
            <img src="/landing/media/nara-map.webp" width="44" height="44" alt="Nara" decoding="async">
            <div>
              <h2>Tanya Nara</h2>
              <span class="na-ai-pill" id="nc-ai-badge" data-ai-ready="loading">Menghubungkan...</span>
            </div>
          </div>
          <div class="na-country">
            <div class="na-picker" id="nc-country-picker">
              <button type="button" class="na-picker-btn" id="nc-country-btn" data-selected-country="${escapeHtml(targetCountry.id)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="nc-country-popover">
                <span>${escapeHtml(targetCountry.name)}</span>
                ${SVG_CHEVRON}
              </button>
              <div class="na-picker-popover" id="nc-country-popover" hidden>
                <input type="search" class="na-picker-search" id="nc-country-search" placeholder="Cari negara atau kawasan..." aria-label="Cari negara target belajar" autocomplete="off">
                <ul class="na-picker-list" id="nc-country-list" role="listbox" aria-label="Pilih negara target belajar">
                  ${renderPickerOptionsHtml(sortedCountryCatalog(catalog), targetCountry.id)}
                </ul>
              </div>
            </div>
            <div class="na-country-links">
              <button type="button" class="ed-text-cta" data-open-target-atlas="${escapeHtml(targetCountry.id)}">Atlas</button>
              <span aria-hidden="true">·</span>
              <button type="button" class="ed-text-cta" data-open-target-basics="${escapeHtml(targetCountry.id)}">Bacaan</button>
            </div>
          </div>
          <div class="na-chat-stream">
            <p class="na-greeting">Mau belajar apa tentang <strong>${escapeHtml(targetCountry.name)}</strong> dalam ${prefs.minutes} menit?</p>
            <div class="na-chips" role="group" aria-label="Contoh pertanyaan">
              ${PROMPT_CHIPS.map(text => `<button type="button" class="na-chip" data-prompt-chip="${escapeHtml(text)}">${escapeHtml(text)}</button>`).join('')}
            </div>
            <p class="ed-status" id="study-connect-status" role="status"></p>
            <div class="na-reply" id="study-advice" hidden></div>
          </div>
          <form class="na-composer" id="study-request">
            <label for="study-goal" class="sr-only">Tulis tujuan belajarmu</label>
            <input id="study-goal" name="goal" maxlength="160" placeholder="Tulis targetmu untuk ${escapeHtml(targetCountry.name)}...">
            <button type="submit" class="na-send" id="study-ask" aria-label="Kirim ke Nara">${SVG_SEND}</button>
          </form>
        </aside>
      </div>
    </div>`;

    coach.querySelector('#nc-open-calendar')?.addEventListener('click', () => openCalendar?.());
    coach.querySelector('#nc-open-srs')?.addEventListener('click', () => openSrs?.());
    coach.querySelectorAll('[data-coach-min]').forEach(btn => btn.addEventListener('click', () => {
      stopTimer(); timerRemaining = 0;
      saveCoachPrefs(uid, { ...prefs, minutes: Number(btn.dataset.coachMin) });
      renderCoach();
    }));
    coach.querySelector('#nc-focus-select')?.addEventListener('change', event => {
      stopTimer(); timerRemaining = 0;
      saveCoachPrefs(uid, { ...prefs, focus: event.target.value });
      renderCoach();
    });
    coach.querySelectorAll('[data-coach-toggle]').forEach(btn => btn.addEventListener('click', () => {
      toggleSessionCheck(uid, today, btn.dataset.coachToggle);
      renderCoach();
    }));
    coach.querySelectorAll('[data-coach-target]').forEach(btn => btn.addEventListener('click', () => {
      const target = btn.dataset.coachTarget;
      const reg = btn.dataset.coachRegion;
      if (target === 'srs') openSrs?.();
      else if (target === 'atlas' && reg && openRegion) openRegion(reg);
      else openView?.(target);
    }));
    clearPickerListener();
    const pickerWrap = coach.querySelector('#nc-country-picker');
    const pickerBtn = coach.querySelector('#nc-country-btn');
    const pickerPopover = coach.querySelector('#nc-country-popover');
    const pickerSearch = coach.querySelector('#nc-country-search');
    const pickerList = coach.querySelector('#nc-country-list');
    const countries = sortedCountryCatalog(catalog);

    const setPickerOpen = open => {
      if (!pickerBtn || !pickerPopover) return;
      pickerPopover.hidden = !open;
      pickerBtn.setAttribute('aria-expanded', String(open));
      if (open && pickerSearch) {
        pickerSearch.value = '';
        if (pickerList) pickerList.innerHTML = renderPickerOptionsHtml(countries, targetCountry.id);
        window.setTimeout(() => pickerSearch.focus({ preventScroll: true }), 0);
      }
    };

    pickerBtn?.addEventListener('click', event => {
      event.stopPropagation();
      setPickerOpen(Boolean(pickerPopover?.hidden));
    });
    pickerSearch?.addEventListener('input', () => {
      if (pickerList) pickerList.innerHTML = renderPickerOptionsHtml(countries, targetCountry.id, pickerSearch.value);
    });
    pickerSearch?.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.stopPropagation(); setPickerOpen(false); pickerBtn?.focus(); }
      if (event.key === 'Enter') {
        event.preventDefault();
        const firstOpt = pickerList?.querySelector('[data-pick-country]');
        if (firstOpt) firstOpt.click();
      }
    });
    pickerList?.addEventListener('click', event => {
      const opt = event.target instanceof Element ? event.target.closest('[data-pick-country]') : null;
      if (!opt) return;
      const cid = opt.dataset.pickCountry;
      saveCoachPrefs(uid, { ...prefs, countryId: cid });
      onCountryChange?.(cid);
      setPickerOpen(false);
      renderCoach();
    });
    outsidePickerHandler = event => {
      if (!pickerWrap?.contains(event.target)) setPickerOpen(false);
    };
    document.addEventListener('click', outsidePickerHandler);

    coach.querySelector('[data-open-target-atlas]')?.addEventListener('click', () => openCountry?.(targetCountry.id));
    coach.querySelector('[data-open-target-basics]')?.addEventListener('click', () => openBasics?.(targetCountry.id));
    bindTimerUi(defaultTimerSec);
    bindAiChat({ uid, today, telemetry, targetCountry, prefs, weakestRegion });
  }

  return {
    reset() { clearPickerListener(); stopTimer(); studyRequest?.abort(); studyRequest = undefined; activeView = undefined; },
    render(viewName) {
      if (activeView === 'coach' && viewName !== activeView) { clearPickerListener(); stopTimer(); studyRequest?.abort(); studyRequest = undefined; }
      activeView = viewName;
      if (viewName === 'coach') renderCoach();
    },
  };
}
