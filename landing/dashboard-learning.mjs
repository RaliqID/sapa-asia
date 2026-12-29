import { formatExplorerCoachHint, loadExplorerProfile } from './explorer-onboarding.mjs';
import {
  appendCoachThread,
  classifyActivityEntry,
  clearCoachThread,
  computeRegionCoverage,
  loadCoachPrefs,
  loadCoachThread,
  loadDailyNote,
  loadSavedAdvice,
  loadSessionChecks,
  saveCoachPrefs,
  saveDailyNote,
  saveSavedAdvice,
  toggleSessionCheck,
} from './dashboard-journal-store.mjs';
import {
  SVG_IMAGE,
  bindCoachMediaControls,
  closeCoachLightbox,
  renderAttachmentPreviewHtml,
  renderLightboxHtml,
  renderSentImageHtml,
} from './dashboard-coach-media.mjs';
import {
  FOCUS_MODES,
  MINUTES_OPTIONS,
  bindCountryPicker,
  buildAdaptiveCoachPlan,
  buildGreetingText,
  buildOfflineAiAdvice,
  escapeHtml,
  formatAdviceLabel,
  formatTimer,
  renderChecklistHtml,
  renderPickerOptionsHtml,
  renderThreadHistoryHtml,
  resolveSelectedCountry,
  sortedCountryCatalog,
} from './dashboard-coach-plan.mjs';
import {
  buildContextualPromptChips,
  buildNaraLearnerSnapshot,
  formatContextRibbonText,
  loadShareContextPref,
  saveShareContextPref,
} from './nara-context-tracker.mjs';

export { buildAdaptiveCoachPlan, buildOfflineAiAdvice };

const SVG_SEND = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5"/></svg>';
const SVG_CHEVRON = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5"/></svg>';

function renderCoachMarkup({ telemetry, explorerProfile, snap, steps, doneSteps, pct, prefs, manualChecks, autoCats, defaultTimerSec, targetCountry, catalog, learnerSnapshot, shareContext }) {
  const hint = formatExplorerCoachHint(explorerProfile) || buildGreetingText({
    streak: snap.streak || 0, srsDue: telemetry.srsDue || 0, completedSteps: doneSteps, totalSteps: steps.length,
  });
  const dynamicChips = buildContextualPromptChips({ snapshot: learnerSnapshot, targetCountry });
  const ribbonText = shareContext
    ? formatContextRibbonText(learnerSnapshot)
    : 'Konteks aktivitas dimatikan · Nara hanya membaca negara dan tujuan yang kamu tulis.';
  return `<div class="learning-room learning-room--coach ed-page">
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
          <div><h2>Sesi hari ini</h2><p>${escapeHtml(hint)}</p></div>
          <span class="na-progress-pill">${doneSteps}/${steps.length} selesai</span>
        </div>
        <div class="na-controls">
          <div class="na-min-seg" role="group" aria-label="Durasi sesi">
            ${MINUTES_OPTIONS.map(m => `<button type="button" class="na-min-btn" data-coach-min="${m}" aria-pressed="${prefs.minutes === m}">${m} mnt</button>`).join('')}
          </div>
          <label class="na-focus-wrap"><span class="sr-only">Fokus belajar</span>
            <select id="nc-focus-select" class="na-focus-select" aria-label="Fokus belajar">
              ${FOCUS_MODES.map(f => `<option value="${f.id}"${prefs.focus === f.id ? ' selected' : ''}>Fokus: ${escapeHtml(f.label)}</option>`).join('')}
            </select>
          </label>
        </div>
        <span class="ed-track"><span class="ed-fill" style="width:${pct}%"></span></span>
        <ol class="na-list">${renderChecklistHtml(steps, manualChecks, autoCats)}</ol>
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
          <div class="na-chat-head-copy"><h2>Tanya Nara</h2><p class="na-chat-sub" id="nc-ai-badge" data-ai-ready="loading">Pendamping belajar 48 negara Asia</p></div>
          <button type="button" class="ed-text-cta na-clear-thread" id="nc-clear-thread" hidden>Bersihkan</button>
        </div>
        <div class="na-country">
          <div class="na-picker" id="nc-country-picker">
            <button type="button" class="na-picker-btn" id="nc-country-btn" data-selected-country="${escapeHtml(targetCountry.id)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="nc-country-popover">
              <span>${escapeHtml(targetCountry.name)}</span>${SVG_CHEVRON}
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
        <div class="na-context-strip" aria-label="Status konteks belajar yang dibaca Nara">
          <div class="na-context-summary">
            <strong>Jejak terbaca</strong>
            <span>${escapeHtml(ribbonText)}</span>
          </div>
          <button type="button" class="na-context-toggle" id="nc-context-toggle" aria-pressed="${shareContext ? 'true' : 'false'}" title="Aktifkan agar Nara membaca progres, kesalahan terbaru, dan kartu SRS jatuh tempo">
            ${shareContext ? 'Konteks: Aktif' : 'Konteks: Mati'}
          </button>
        </div>
        <div class="na-chat-stream">
          <p class="na-greeting">Mau belajar apa tentang <strong>${escapeHtml(targetCountry.name)}</strong> dalam ${prefs.minutes} menit?</p>
          <div class="na-chips" role="group" aria-label="Saran pertanyaan sesuai progresmu">
            ${dynamicChips.map(text => `<button type="button" class="na-chip" data-prompt-chip="${escapeHtml(text)}">${escapeHtml(text)}</button>`).join('')}
          </div>
          <div class="na-thread" id="nc-thread-history" hidden></div>
          ${renderSentImageHtml()}
          <p class="ed-status" id="study-connect-status" role="status"></p>
          <div class="na-reply" id="study-advice" hidden></div>
        </div>
        ${renderAttachmentPreviewHtml()}
        <form class="na-composer" id="study-request">
          <input type="file" id="nc-image-input" accept="image/png,image/jpeg,image/webp" hidden>
          <button type="button" class="na-attach" id="nc-attach-btn" aria-label="Lampirkan gambar (JPG, PNG, WebP)" title="Lampirkan gambar (atau tempel Ctrl+V)">${SVG_IMAGE}</button>
          <label for="study-goal" class="sr-only">Tulis tujuan belajarmu</label>
          <input id="study-goal" name="goal" maxlength="160" placeholder="Tulis targetmu untuk ${escapeHtml(targetCountry.name)}...">
          <button type="submit" class="na-send" id="study-ask" aria-label="Kirim ke Nara">${SVG_SEND}</button>
        </form>
      </aside>
    </div>
    ${renderLightboxHtml()}
  </div>`;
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
  let disposePicker = null;
  let pendingImage = null;
  let lastSentImage = null;
  let pendingPromptDraft = null;

  const stopTimer = () => { if (timerId) { clearInterval(timerId); timerId = 0; } timerRunning = false; };
  const clearPicker = () => { disposePicker?.(); disposePicker = null; };
  const hasStudyAi = () => (capsPromise ||= fetch('/api/capabilities').then(r => (r.ok ? r.json() : null)).then(d => Boolean(d?.naraStudyAi)).catch(() => false));
  const getTodayDoneCats = () => { const snap = getActivity(); return new Set((snap?.days?.[snap.today] || []).map(classifyActivityEntry)); };

  function bindTimerUi(defaultSeconds) {
    if (!timerRunning && timerRemaining <= 0) timerRemaining = defaultSeconds;
    const paint = (finished = false) => {
      const clock = coach.querySelector('#nc-timer-clock');
      const toggleBtn = coach.querySelector('#nc-timer-toggle');
      const stateEl = coach.querySelector('#nc-timer-status');
      if (clock) clock.textContent = formatTimer(timerRemaining);
      if (toggleBtn) toggleBtn.textContent = timerRunning ? 'Jeda' : (finished ? 'Ulang' : 'Mulai');
      if (stateEl) stateEl.textContent = finished ? 'Sesi selesai. Tandai langkahmu!' : (timerRunning ? 'Berjalan...' : '');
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
    coach.querySelector('#nc-timer-reset')?.addEventListener('click', () => { stopTimer(); timerRemaining = defaultSeconds; paint(false); });
  }

  function paintAdviceBubble(adviceEl, entry, { scroll = false } = {}) {
    if (!adviceEl || !entry) return;
    const isAi = /AI Nara|Catatan Nara/i.test(entry.label);
    adviceEl.innerHTML = `<span class="na-reply-src${isAi ? ' is-live' : ''} nc-advice-src${isAi ? ' nc-advice-src--live' : ''}">${escapeHtml(formatAdviceLabel(entry.label))}</span>
      <div class="na-reply-text nc-advice-body">${escapeHtml(entry.text)}</div>
      <div class="na-reply-foot">
        <div class="na-reply-actions">
          <button type="button" class="ed-text-cta" data-save-advice-note>Simpan ke catatan hari ini</button>
          <button type="button" class="ed-text-cta" data-copy-advice>Salin</button>
        </div>
        <span class="ed-status" id="nc-advice-save-status" role="status"></span>
      </div>`;
    adviceEl.hidden = false;
    const stream = scroll ? coach.querySelector('.na-chat-stream') : null;
    if (stream) requestAnimationFrame(() => stream.scrollTo({ top: Math.max(0, adviceEl.offsetTop - stream.offsetTop - 6), behavior: 'smooth' }));
  }

  async function requestAdvice({ req, attached, goal, telemetry, targetCountry, prefs, weakestRegion, uid, today, advice, status, learnerState }) {
    const aiReady = await hasStudyAi();
    if (studyRequest !== req) return;
    const commit = (text, label, note) => {
      const entry = { text, label, countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
      saveSavedAdvice(uid, today, entry);
      paintAdviceBubble(advice, entry, { scroll: true });
      status.textContent = note;
      return entry;
    };
    const fallback = () => commit(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion, learnerState }), 'Panduan ringkas', 'Disusun dari panduan bawaan sesuai progresmu.');
    if (!aiReady) {
      if (attached) { status.textContent = 'Pembacaan gambar butuh koneksi ke layanan belajar Nara. Ketik teks dari gambar bila sedang offline.'; return null; }
      return fallback();
    }
    const cid = /^[A-Z]{3}$/.test(targetCountry.id || '') ? targetCountry.id : 'IDN';
    const stepsDone = Math.min(4, Math.max(0, Math.trunc(Number(telemetry.completedTopics || 0))));
    const payloadBody = { countryId: cid, stepsDone, minutes: prefs.minutes, goal };
    if (attached) payloadBody.image = attached.dataUrl;
    if (learnerState) payloadBody.learnerState = learnerState;
    const res = await fetch('/api/nara-study', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadBody), signal: req.signal });
    const payload = await res.json().catch(() => null);
    if (studyRequest !== req) return null;
    if (res.ok && typeof payload?.advice === 'string' && payload.advice.trim()) return commit(payload.advice.trim(), 'Catatan Nara', 'Tersimpan untuk sesi hari ini.');
    if (attached) { status.textContent = payload?.error || 'Gambar belum bisa dibaca saat ini. Coba gambar lebih kecil atau kirim teks.'; return null; }
    return fallback();
  }

  function bindAiChat({ uid, today, telemetry, targetCountry, prefs, weakestRegion, learnerSnapshot, shareContext }) {
    const form = coach.querySelector('#study-request');
    const goalInput = coach.querySelector('#study-goal');
    const status = coach.querySelector('#study-connect-status');
    const advice = coach.querySelector('#study-advice');
    const ask = coach.querySelector('#study-ask');
    const badgeEl = coach.querySelector('#nc-ai-badge');
    const threadEl = coach.querySelector('#nc-thread-history');
    const clearThreadBtn = coach.querySelector('#nc-clear-thread');
    let latestAdvice = loadSavedAdvice(uid, today);
    const paintThread = list => {
      if (!threadEl) return;
      const items = Array.isArray(list) ? list : [];
      const historyItems = items.slice(0, -1);
      if (clearThreadBtn) clearThreadBtn.hidden = items.length === 0;
      if (!historyItems.length) { threadEl.innerHTML = ''; threadEl.hidden = true; return; }
      threadEl.innerHTML = renderThreadHistoryHtml(historyItems);
      threadEl.hidden = false;
    };
    const initialThread = loadCoachThread(uid, targetCountry.id);
    paintThread(initialThread);
    if (latestAdvice && !initialThread.length) paintAdviceBubble(advice, latestAdvice);
    else if (initialThread.length && initialThread.at(-1).role === 'nara') {
      const last = initialThread.at(-1);
      latestAdvice = { text: last.text, label: last.label || 'Catatan Nara', countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
      paintAdviceBubble(advice, latestAdvice);
    }
    clearThreadBtn?.addEventListener('click', () => {
      clearCoachThread(uid, targetCountry.id);
      lastSentImage = null;
      media.paintSent(null);
      paintThread([]);
      if (advice) advice.hidden = true;
      if (status) status.textContent = 'Riwayat obrolan negara ini dibersihkan.';
    });

    const media = bindCoachMediaControls({
      coach, goalInput, status, countryName: targetCountry.name,
      getPending: () => pendingImage, setPending: v => { pendingImage = v; }, getLastSent: () => lastSentImage,
    });

    hasStudyAi().then(ready => {
      if (!badgeEl?.isConnected) return;
      badgeEl.textContent = ready ? `Siap memandu sesi ${targetCountry.name}` : 'Panduan ringkas tersimpan di perangkat';
      badgeEl.dataset.aiReady = ready ? 'true' : 'false';
    });

    advice?.addEventListener('click', async event => {
      const saveBtn = event.target instanceof Element ? event.target.closest('[data-save-advice-note]') : null;
      const copyBtn = event.target instanceof Element ? event.target.closest('[data-copy-advice]') : null;
      const saveStatus = coach.querySelector('#nc-advice-save-status');
      if (saveBtn && latestAdvice) {
        const existing = loadDailyNote(uid, today);
        const compact = `[${latestAdvice.countryName || targetCountry.name} · ${latestAdvice.minutes} mnt] ${latestAdvice.text.replace(/\s+/g, ' ')}`;
        if (saveStatus) saveStatus.textContent = saveDailyNote(uid, today, (existing ? `${existing}\n${compact}` : compact).slice(0, 800)) ? 'Tersimpan di Kalender!' : 'Gagal menyimpan';
      } else if (copyBtn && latestAdvice) {
        try { await navigator.clipboard.writeText(latestAdvice.text); if (saveStatus) saveStatus.textContent = 'Tersalin!'; }
        catch { if (saveStatus) saveStatus.textContent = 'Gagal menyalin'; }
      }
    });

    coach.querySelectorAll('[data-prompt-chip]').forEach(btn => btn.addEventListener('click', () => {
      if (!goalInput) return;
      goalInput.value = btn.dataset.promptChip || '';
      goalInput.focus({ preventScroll: true });
    }));

    if (pendingPromptDraft && goalInput) {
      goalInput.value = pendingPromptDraft;
      pendingPromptDraft = null;
      goalInput.focus({ preventScroll: true });
    }

    form?.addEventListener('submit', async event => {
      event.preventDefault();
      if (studyRequest) return;
      const attached = pendingImage;
      const req = new AbortController();
      studyRequest = req;
      const deadline = setTimeout(() => req.abort(), attached ? 34000 : 26000);
      const goal = goalInput.value.trim() || (attached ? 'Baca dan jelaskan gambar ini untuk belajar' : 'Lanjutkan ekspedisi');
      const activeLearnerState = shareContext ? learnerSnapshot : null;
      advice.hidden = true; ask.disabled = true;
      if (media.attachBtn) media.attachBtn.disabled = true;
      lastSentImage = attached ? { dataUrl: attached.dataUrl, caption: goal } : null;
      media.paintSent(lastSentImage);
      if (attached) { pendingImage = null; media.paintPending(); goalInput.value = ''; }
      else goalInput.value = '';
      paintThread(appendCoachThread(uid, targetCountry.id, { role: 'user', text: goal, hasImage: Boolean(attached) }));
      status.textContent = attached ? 'Nara sedang membaca gambar...' : 'Nara sedang menyusun rencana...';
      try {
        const saved = await requestAdvice({ req, attached, goal, telemetry, targetCountry, prefs, weakestRegion, uid, today, advice, status, learnerState: activeLearnerState });
        if (saved) {
          latestAdvice = saved;
          paintThread(appendCoachThread(uid, targetCountry.id, { role: 'nara', text: saved.text, label: saved.label }));
        }
      } catch {
        if (studyRequest !== req) return;
        if (attached) status.textContent = 'Koneksi sedang lambat. Coba kirim ulang gambar tersebut.';
        else {
          latestAdvice = { text: buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion, learnerState: activeLearnerState }), label: 'Panduan ringkas', countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
          saveSavedAdvice(uid, today, latestAdvice); paintAdviceBubble(advice, latestAdvice);
          paintThread(appendCoachThread(uid, targetCountry.id, { role: 'nara', text: latestAdvice.text, label: latestAdvice.label }));
          status.textContent = 'Koneksi sedang lambat; memakai panduan ringkas.';
        }
      } finally {
        clearTimeout(deadline);
        if (studyRequest === req) { studyRequest = undefined; ask.disabled = false; if (media.attachBtn) media.attachBtn.disabled = false; }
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
    const weakestRegion = computeRegionCoverage(catalog, getVisitedIds(), snap?.journey?.stamps || []).weakest;
    const steps = buildAdaptiveCoachPlan({ telemetry, minutes: prefs.minutes, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion });
    const manualChecks = loadSessionChecks(uid, today);
    const autoCats = getTodayDoneCats();
    const doneSteps = steps.filter(s => manualChecks.has(s.id) || autoCats.has(s.category)).length;
    const pct = steps.length ? Math.round((doneSteps / steps.length) * 100) : 0;
    const defaultTimerSec = ((steps.find(s => !manualChecks.has(s.id) && !autoCats.has(s.category)) || steps[0])?.minutes || 5) * 60;

    const explorerProfile = loadExplorerProfile(uid);
    const shareContext = loadShareContextPref(uid);
    const learnerSnapshot = buildNaraLearnerSnapshot({
      userId: uid,
      telemetry,
      activitySnap: snap,
      weakestRegion,
      explorerProfile,
      dailyNote: loadDailyNote(uid, today),
    });

    coach.innerHTML = renderCoachMarkup({
      telemetry, explorerProfile, snap, steps, doneSteps, pct, prefs, manualChecks, autoCats, defaultTimerSec, targetCountry, catalog, learnerSnapshot, shareContext,
    });
    coach.querySelector('#nc-context-toggle')?.addEventListener('click', () => {
      saveShareContextPref(uid, !shareContext);
      renderCoach();
    });
    coach.querySelector('#nc-open-calendar')?.addEventListener('click', () => openCalendar?.());
    coach.querySelector('#nc-open-srs')?.addEventListener('click', () => openSrs?.());
    coach.querySelectorAll('[data-coach-min]').forEach(btn => btn.addEventListener('click', () => { stopTimer(); timerRemaining = 0; saveCoachPrefs(uid, { ...prefs, minutes: Number(btn.dataset.coachMin) }); renderCoach(); }));
    coach.querySelector('#nc-focus-select')?.addEventListener('change', event => { stopTimer(); timerRemaining = 0; saveCoachPrefs(uid, { ...prefs, focus: event.target.value }); renderCoach(); });
    coach.querySelectorAll('[data-coach-toggle]').forEach(btn => btn.addEventListener('click', () => { toggleSessionCheck(uid, today, btn.dataset.coachToggle); renderCoach(); }));
    coach.querySelectorAll('[data-coach-target]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.dataset.coachTarget === 'srs') openSrs?.();
      else if (btn.dataset.coachTarget === 'atlas' && btn.dataset.coachRegion && openRegion) openRegion(btn.dataset.coachRegion);
      else openView?.(btn.dataset.coachTarget);
    }));
    clearPicker();
    disposePicker = bindCountryPicker({
      coach, catalog, selectedId: targetCountry.id,
      onEscapeLightbox: () => closeCoachLightbox(coach),
      onSelect: cid => { saveCoachPrefs(uid, { ...prefs, countryId: cid }); onCountryChange?.(cid); renderCoach(); },
    });
    coach.querySelector('[data-open-target-atlas]')?.addEventListener('click', () => openCountry?.(targetCountry.id));
    coach.querySelector('[data-open-target-basics]')?.addEventListener('click', () => openBasics?.(targetCountry.id));
    bindTimerUi(defaultTimerSec);
    bindAiChat({ uid, today, telemetry, targetCountry, prefs, weakestRegion, learnerSnapshot, shareContext });
  }

  return {
    setPendingPrompt(_countryId, text) {
      const clean = String(text || '').trim().slice(0, 160);
      if (clean) pendingPromptDraft = clean;
    },
    reset() { clearPicker(); stopTimer(); studyRequest?.abort(); studyRequest = undefined; activeView = undefined; },
    render(viewName) {
      if (activeView === 'coach' && viewName !== activeView) { clearPicker(); stopTimer(); studyRequest?.abort(); studyRequest = undefined; }
      activeView = viewName;
      if (viewName === 'coach') renderCoach();
    },
  };
}
