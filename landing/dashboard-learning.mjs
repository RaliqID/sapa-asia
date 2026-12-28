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
  { id: 'contest', label: 'Persiapan Lomba' },
  { id: 'explore', label: 'Jelajah Santai' },
];

const SVG_CHECK = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6L15.5 6.5"/></svg>';
const SVG_ARROW = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10h11m-4.5-4.5L15.5 10 11 14.5"/></svg>';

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
      id: 'step-srs', category: 'review', stage: '02 Bahasa · Dek SRS',
      title: `Ulas ${t.srsDue} kartu sapaan yang jatuh tempo`,
      detail: 'Jaga retensi jangka panjang dan kumpulkan +5 XP tiap kartu yang diingat.',
      reason: `${t.srsDue} kartu sudah lewat jadwal ulang SM-2 hari ini.`,
      actionLabel: 'Buka Dek SRS', target: 'srs',
    } : null,
    desk: (t.completedTopics || 0) < (t.totalTopics || 36) ? {
      id: 'step-desk', category: 'language', stage: '02 Bahasa · 12 Kursus',
      title: `Lanjut topik bahasa (${t.completedTopics || 0}/${t.totalTopics || 36})`,
      detail: 'Dengar audio asli, susun kalimat, dan selesaikan dialog lokal.',
      reason: `Masih tersisa ${(t.totalTopics || 36) - (t.completedTopics || 0)} topik dari 12 kursus.`,
      actionLabel: 'Ruang Bahasa', target: 'desk',
    } : null,
    quest: (t.questConqueredCount || 0) < 48 ? {
      id: 'step-quest', category: 'quest', stage: '03 Quest 10-Pos',
      title: `Taklukkan misi budaya ${countryName} (${t.questConqueredCount || 0}/48)`,
      detail: 'Selesaikan 10 pos peta budaya untuk mencetak cap paspor ber-XP.',
      reason: `Baru ${t.questConqueredCount || 0}/48 negara selesai di mode Quest.`,
      actionLabel: 'Mulai Quest', target: 'quest',
    } : null,
    minigame: ((t.litLanterns || 0) < 10 || (t.foundArtifacts || 0) < 15) ? {
      id: 'step-game', category: 'game', stage: '04 Pulau Festival 3D',
      title: `Jelajah pulau (${t.litLanterns || 0}/10 lentera · ${t.foundArtifacts || 0}/15 artefak)`,
      detail: 'Coba Rumah Jamuan, Upacara Teh Sakura, atau misi kurir di Pulau 3D.',
      reason: 'Latihan budaya interaktif membantu mengunci hafalan dengan bermain.',
      actionLabel: 'Pulau 3D', target: 'minigame',
    } : null,
    atlas: (t.exploredCount || 0) < 48 ? {
      id: 'step-atlas', category: 'atlas', stage: '01 Atlas 3D',
      title: weakestRegion ? `Jelajahi ${weakestRegion.region} (${weakestRegion.done}/${weakestRegion.total})` : `Kenali negara di Atlas (${t.exploredCount || 0}/48)`,
      detail: 'Bandingkan fakta geografi, etika lokal, dan galeri foto berujukan.',
      reason: weakestRegion ? `Asia ${weakestRegion.shortLabel} masih paling sedikit dibuka.` : 'Lengkapi cakupan 48 negara Asia.',
      actionLabel: weakestRegion ? `Buka ${weakestRegion.shortLabel}` : 'Atlas 3D',
      target: 'atlas',
      region: weakestRegion?.region || '',
    } : null,
    expedition: (t.deskStamps || 0) < 48 ? {
      id: 'step-desk3d', category: 'expedition', stage: '05 Meja Ekspedisi 3D',
      title: `Tulis catatan & cap kayu 3D (${t.deskStamps || 0}/48)`,
      detail: 'Cetak cap negara aktif langsung di jurnal ekspedisi 3D.',
      reason: 'Menguatkan ingatan lewat rangkuman jurnal pribadi.',
      actionLabel: 'Meja 3D', target: 'expedition',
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
    : `Rekomendasi adaptif lokal Nara untuk sesi ${minutes} menit (${telemetry.exploredCount || 0}/48 negara, ${telemetry.completedTopics || 0}/36 topik)`;
  const nextLine = focus
    ? `Prioritas utama: ${focus.title}. ${focus.detail}`
    : 'Seluruh target utama ekspedisimu sudah tuntas! Coba ulangi Dek Hafalan SRS untuk menjaga ingatan.';
  return `${prefix}: ${nextLine}`;
}

function formatTimer(sec) {
  const safe = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function renderCoachHeroText({ streak, srsDue, completedSteps, totalSteps }) {
  if (totalSteps > 0 && completedSteps >= totalSteps) {
    return 'Sesi hari ini sudah tuntas. Cek jejakmu di Jurnal & Kalender!';
  }
  if (srsDue > 0) return `Ada ${srsDue} kartu SRS siap diulas agar hafalanmu tidak menguap.`;
  if (streak > 0) return `Streak ${streak} hari sedang hidup. Jaga ritme dengan 1 sesi singkat.`;
  return 'Mulai dari satu langkah kecil hari ini untuk menyalakan streak pertamamu.';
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
  getCoachTelemetry,
  getCountryName,
}) {
  let activeView;
  let studyRequest;
  let capsPromise = null;
  let timerId = 0;
  let timerRemaining = 0;
  let timerRunning = false;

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

  function renderStepCards(steps, manualChecks, autoCats) {
    let foundCurrent = false;
    return steps.map(step => {
      const done = manualChecks.has(step.id) || autoCats.has(step.category);
      const isCurrent = !done && !foundCurrent;
      if (isCurrent) foundCurrent = true;
      return `<li class="nc-step${done ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}" data-stage-cat="${escapeHtml(step.category)}">
        <button type="button" class="nc-check" data-coach-toggle="${escapeHtml(step.id)}" aria-pressed="${done}" aria-label="Tandai selesai: ${escapeHtml(step.title)}">${SVG_CHECK}</button>
        <div>
          <div class="nc-step-meta">
            <span class="nc-step-stage">${escapeHtml(step.stage)}</span>
            <span class="nc-step-min">${step.minutes} mnt</span>
          </div>
          <h3>${escapeHtml(step.title)}</h3>
          <p>${escapeHtml(step.detail)}</p>
          <p class="nc-step-why">Kenapa: ${escapeHtml(step.reason)}</p>
        </div>
        <button type="button" class="nc-step-go" data-coach-target="${escapeHtml(step.target)}" data-coach-region="${escapeHtml(step.region || '')}">${escapeHtml(step.actionLabel)}</button>
      </li>`;
    }).join('');
  }

const PROMPT_CHIPS = [
  'Sapaan & etika',
  'Persiapan lomba geografi',
  'Rangkum budaya lokal',
];

function resolveSelectedCountry(catalog, preferredId, fallbackId, fallbackName) {
  const list = Array.isArray(catalog) ? catalog : [];
  const match = list.find(c => c.id === preferredId) || list.find(c => c.id === fallbackId);
  if (match) return { id: match.id, name: match.name || match.id };
  const cid = /^[A-Z]{3}$/.test(preferredId || '') ? preferredId : (/^[A-Z]{3}$/.test(fallbackId || '') ? fallbackId : 'IDN');
  return { id: cid, name: fallbackName || cid };
}

function renderCountryOptions(catalog, selectedId) {
  const list = Array.isArray(catalog) && catalog.length
    ? [...catalog].sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id), 'id'))
    : [{ id: 'IDN', name: 'Indonesia' }, { id: 'JPN', name: 'Jepang' }, { id: 'SGP', name: 'Singapura' }];
  return list.map(c => `<option value="${escapeHtml(c.id)}"${c.id === selectedId ? ' selected' : ''}>${escapeHtml(c.name || c.id)}</option>`).join('');
}

  function bindTimerUi(defaultSeconds) {
    if (!timerRunning && timerRemaining <= 0) timerRemaining = defaultSeconds;
    const paint = (finished = false) => {
      const clock = coach.querySelector('#nc-timer-clock');
      const toggleBtn = coach.querySelector('#nc-timer-toggle');
      const stateEl = coach.querySelector('#nc-timer-status');
      if (clock) clock.textContent = formatTimer(timerRemaining);
      if (toggleBtn) toggleBtn.textContent = timerRunning ? 'Jeda' : (finished ? 'Mulai Lagi' : 'Mulai Fokus');
      if (stateEl) {
        if (finished) stateEl.textContent = 'Sesi fokus selesai. Centang langkahmu di bawah!';
        else if (timerRunning) stateEl.textContent = 'Fokus berjalan…';
        else stateEl.textContent = '';
      }
    };
    paint(false);
    coach.querySelector('#nc-timer-toggle')?.addEventListener('click', () => {
      if (timerRunning) {
        stopTimer();
        paint(false);
      } else {
        if (timerRemaining <= 0) timerRemaining = defaultSeconds;
        timerRunning = true;
        timerId = window.setInterval(() => {
          timerRemaining = Math.max(0, timerRemaining - 1);
          if (timerRemaining <= 0) {
            stopTimer();
            paint(true);
            return;
          }
          paint(false);
        }, 1000);
        paint(false);
      }
    });
    coach.querySelector('#nc-timer-reset')?.addEventListener('click', () => {
      stopTimer();
      timerRemaining = defaultSeconds;
      paint(false);
    });
  }

  function paintAdviceCard(adviceEl, saveEntry) {
    if (!adviceEl || !saveEntry) return;
    const isAi = /AI Nara/i.test(saveEntry.label);
    adviceEl.innerHTML = `<span class="nc-advice-src${isAi ? ' nc-advice-src--live' : ''}">${escapeHtml(saveEntry.label)}</span><div class="nc-advice-body">${escapeHtml(saveEntry.text)}</div><div class="nc-advice-actions"><button type="button" class="jc-copy-btn" data-save-advice-note>Simpan ke Catatan Hari Ini</button><span class="jc-note-status" id="nc-advice-save-status" role="status"></span></div>`;
    adviceEl.hidden = false;
  }

  function bindAiForm({ uid, today, telemetry, targetCountry, prefs, weakestRegion }) {
    const form = coach.querySelector('#study-request');
    const goalInput = coach.querySelector('#study-goal');
    const status = coach.querySelector('#study-connect-status');
    const advice = coach.querySelector('#study-advice');
    const ask = coach.querySelector('#study-ask');
    const badgeEl = coach.querySelector('#nc-ai-badge');
    let latestAdvice = loadSavedAdvice(uid, today);
    if (latestAdvice) paintAdviceCard(advice, latestAdvice);
    hasStudyAi().then(ready => {
      if (!badgeEl || !badgeEl.isConnected) return;
      badgeEl.textContent = ready ? 'AI Nara Aktif · TokenHarbor' : 'Mode Lokal Adaptif';
      badgeEl.dataset.aiReady = ready ? 'true' : 'false';
    });
    advice?.addEventListener('click', event => {
      const btn = event.target instanceof Element ? event.target.closest('[data-save-advice-note]') : null;
      if (!btn || !latestAdvice) return;
      const existing = loadDailyNote(uid, today);
      const compact = `[${latestAdvice.countryName || targetCountry.name} · ${latestAdvice.minutes} mnt] ${latestAdvice.text.replace(/\s+/g, ' ')}`;
      const merged = (existing ? `${existing}\n${compact}` : compact).slice(0, 800);
      const ok = saveDailyNote(uid, today, merged);
      const saveStatus = coach.querySelector('#nc-advice-save-status');
      if (saveStatus) saveStatus.textContent = ok ? 'Tersimpan di Jurnal!' : 'Gagal menyimpan';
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
      const goal = goalInput.value.trim() || 'Lanjutkan ekspedisi 5 tahap';
      advice.hidden = true;
      ask.disabled = true;
      status.textContent = 'Menyusun catatan strategi Nara…';
      try {
        const aiReady = await hasStudyAi();
        if (studyRequest !== req) return;
        const showAdvice = (text, label, note) => {
          latestAdvice = { text, label, countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
          saveSavedAdvice(uid, today, latestAdvice);
          paintAdviceCard(advice, latestAdvice);
          status.textContent = note;
        };
        if (!aiReady) {
          showAdvice(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }), 'Rencana Adaptif Lokal', 'Mode lokal aktif (tanpa penyedia AI eksternal).');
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
          showAdvice(payload.advice.trim(), 'Saran AI Nara', 'Strategi AI siap dipakai dan tersimpan untuk hari ini.');
        } else {
          showAdvice(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }), 'Rencana Adaptif Lokal', 'Menggunakan strategi lokal dari progresmu saat ini.');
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
        paintAdviceCard(advice, latestAdvice);
        status.textContent = 'Mode lokal aktif (koneksi AI tidak tersedia).';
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
    const doneMinutes = steps.filter(s => manualChecks.has(s.id) || autoCats.has(s.category)).reduce((sum, s) => sum + s.minutes, 0);
    const pct = steps.length ? Math.round((doneSteps / steps.length) * 100) : 0;
    const firstOpen = steps.find(s => !manualChecks.has(s.id) && !autoCats.has(s.category)) || steps[0];
    const defaultTimerSec = (firstOpen?.minutes || 5) * 60;

    coach.innerHTML = `<div class="learning-room learning-room--coach">
      <header class="jc-heading jc-hero-band">
        <div>
          <p class="jc-kicker">Sesi Terfokus &amp; Asisten Ekspedisi</p>
          <h1 tabindex="-1">Rencana Nara</h1>
          <p>Pilih durasi &amp; fokus hari ini. Setiap langkah yang tuntas otomatis tercatat di Jurnal &amp; Kalender.</p>
        </div>
        <button type="button" class="jc-head-cta jc-hero-cta jc-hero-cta--outline" id="nc-open-calendar">Lihat Jurnal &amp; Kalender ${SVG_ARROW}</button>
      </header>
      <div class="jc-stats" aria-label="Ringkasan progres 5 tahap">
        <div class="jc-stat" data-tone="teal"><span>Atlas 48</span><strong>${telemetry.exploredCount || 0}/48</strong><small>Negara dibuka</small></div>
        <div class="jc-stat" data-tone="sage"><span>Ruang Bahasa</span><strong>${telemetry.completedTopics || 0}/${telemetry.totalTopics || 36}</strong><small>Topik tuntas</small></div>
        <button type="button" class="jc-stat${telemetry.srsDue ? ' jc-stat--amber' : ''}" data-tone="amber" id="nc-open-srs"><span>Ulasan SRS</span><strong>${telemetry.srsDue || 0} jatuh tempo</strong><small>${telemetry.srsMastered || 0} dikuasai</small></button>
        <div class="jc-stat" data-tone="terracotta"><span>Streak &amp; Pulau 3D</span><strong>${snap.streak || 0} hari</strong><small>${telemetry.litLanterns || 0}/10 lentera · ${telemetry.foundArtifacts || 0}/15 artefak</small></div>
      </div>
      <div class="nc-layout">
        <section class="jc-card" aria-label="Papan sesi belajar terstruktur">
          <div class="nc-controls">
            <div class="nc-control-row">
              <span class="nc-control-label">Durasi Sesi</span>
              <div class="nc-pills" role="group" aria-label="Pilih durasi sesi">
                ${MINUTES_OPTIONS.map(m => `<button type="button" class="jc-chip" data-coach-min="${m}" aria-pressed="${prefs.minutes === m}">${m} mnt</button>`).join('')}
              </div>
            </div>
            <div class="nc-control-row">
              <span class="nc-control-label">Mode Fokus</span>
              <div class="nc-pills" role="group" aria-label="Pilih mode fokus">
                ${FOCUS_MODES.map(f => `<button type="button" class="jc-chip" data-coach-focus="${f.id}" aria-pressed="${prefs.focus === f.id}">${escapeHtml(f.label)}</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="nc-progress-bar">
            <div class="nc-progress-meta"><span>Progres sesi hari ini</span><span>${doneSteps}/${steps.length} langkah · ${doneMinutes}/${prefs.minutes} mnt</span></div>
            <span class="jc-bar-track"><span class="jc-bar-fill" style="width:${pct}%"></span></span>
          </div>
          <div class="nc-timer">
            <div><span class="nc-control-label">Timer Langkah Aktif</span><div class="nc-timer-clock" id="nc-timer-clock">${formatTimer(defaultTimerSec)}</div><span class="nc-timer-status" id="nc-timer-status" role="status" aria-live="polite"></span></div>
            <div class="nc-timer-actions">
              <button type="button" class="jc-chip is-active" id="nc-timer-toggle">Mulai Fokus</button>
              <button type="button" class="jc-chip" id="nc-timer-reset">Reset</button>
            </div>
          </div>
          <ol class="nc-steps">${renderStepCards(steps, manualChecks, autoCats)}</ol>
        </section>
        <aside class="jc-card nc-nara-card" aria-label="Asisten Nara">
          <div class="nc-nara-hero">
            <img src="/landing/media/nara-map.webp" width="68" height="68" alt="Nara pemandu ekspedisi" decoding="async">
            <div class="nc-nara-hero-copy">
              <span class="nc-ai-badge" id="nc-ai-badge" data-ai-ready="loading">Memeriksa koneksi AI…</span>
              <p>${escapeHtml(renderCoachHeroText({ streak: snap.streak || 0, srsDue: telemetry.srsDue || 0, completedSteps: doneSteps, totalSteps: steps.length }))}</p>
            </div>
          </div>
          <form class="nc-ai-form" id="study-request">
            <div class="nc-country-row">
              <label for="nc-country-select">Negara target <small>(48 negara)</small></label>
              <select id="nc-country-select" class="nc-country-select" aria-label="Pilih negara target belajar">${renderCountryOptions(catalog, targetCountry.id)}</select>
              <div class="nc-country-links">
                <button type="button" class="jc-copy-btn" data-open-target-atlas="${escapeHtml(targetCountry.id)}">Buka di Atlas</button>
                <button type="button" class="jc-copy-btn" data-open-target-basics="${escapeHtml(targetCountry.id)}">Bacaan Dasar</button>
              </div>
            </div>
            <label for="study-goal">Catatan target sesi <small>(opsional)</small></label>
            <input id="study-goal" name="goal" maxlength="160" placeholder="Mis. lancarkan sapaan ${escapeHtml(targetCountry.name)} atau kejar Quest">
            <div class="nc-prompt-chips" role="group" aria-label="Contoh target sesi">
              ${PROMPT_CHIPS.map(text => `<button type="button" class="jc-chip nc-prompt-chip" data-prompt-chip="${escapeHtml(text)}">${escapeHtml(text)}</button>`).join('')}
            </div>
            <p class="nc-ai-privacy">Saat AI aktif, konteks negara terpilih (${escapeHtml(targetCountry.name)}), durasi &amp; target dikirim untuk saran singkat; jika offline, Nara otomatis memakai mode lokal.</p>
            <button type="submit" class="jc-head-cta" id="study-ask">Buat Catatan Strategi</button>
          </form>
          <p class="jc-note-status" id="study-connect-status" role="status"></p>
          <div class="nc-advice" id="study-advice" hidden></div>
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
    coach.querySelectorAll('[data-coach-focus]').forEach(btn => btn.addEventListener('click', () => {
      stopTimer(); timerRemaining = 0;
      saveCoachPrefs(uid, { ...prefs, focus: btn.dataset.coachFocus });
      renderCoach();
    }));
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
    coach.querySelector('#nc-country-select')?.addEventListener('change', event => {
      const nextCid = event.target.value;
      saveCoachPrefs(uid, { ...prefs, countryId: nextCid });
      renderCoach();
    });
    coach.querySelector('[data-open-target-atlas]')?.addEventListener('click', () => openCountry?.(targetCountry.id));
    coach.querySelector('[data-open-target-basics]')?.addEventListener('click', () => openBasics?.(targetCountry.id));
    bindTimerUi(defaultTimerSec);
    bindAiForm({ uid, today, telemetry, targetCountry, prefs, weakestRegion });
  }

  return {
    reset() { stopTimer(); studyRequest?.abort(); studyRequest = undefined; activeView = undefined; },
    render(viewName) {
      if (activeView === 'coach' && viewName !== activeView) { stopTimer(); studyRequest?.abort(); studyRequest = undefined; }
      activeView = viewName;
      if (viewName === 'coach') renderCoach();
    },
  };
}
