import { formatExplorerCoachHint, loadExplorerProfile } from './explorer-onboarding.mjs';
import { getLocale, onLocaleChange, translateString } from './i18n.mjs';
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
  SESSION_PRESETS,
  bindCountryPicker,
  buildAdaptiveCoachPlan,
  buildGreetingText,
  buildOfflineAiAdvice,
  escapeHtml,
  formatAdviceLabel,
  getStepCtaLabel,
  renderChecklistHtml,
  renderPickerOptionsHtml,
  renderSessionBudgetBarHtml,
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

function renderCoachMarkup({ telemetry, explorerProfile, snap, steps, doneSteps, pct, prefs, manualChecks, autoCats, nextStep, targetCountry, catalog, learnerSnapshot, shareContext }) {
  const isEn = getLocale() === 'en';
  const hint = formatExplorerCoachHint(explorerProfile) || buildGreetingText({
    streak: snap.streak || 0, srsDue: telemetry.srsDue || 0, completedSteps: doneSteps, totalSteps: steps.length,
  });
  const dynamicChips = buildContextualPromptChips({ snapshot: learnerSnapshot, targetCountry });
  const ribbonText = shareContext
    ? formatContextRibbonText(learnerSnapshot)
    : (isEn
      ? 'Activity context paused · Nara only reads the country and message you enter.'
      : 'Konteks aktivitas dimatikan · Nara hanya membaca negara dan tujuan yang kamu tulis.');
  const remainingMin = steps
    .filter(s => !manualChecks.has(s.id) && !autoCats.has(s.category))
    .reduce((sum, s) => sum + (s.minutes || 0), 0);
  const totalPlannedMin = steps.reduce((sum, s) => sum + (s.minutes || 0), 0) || prefs.minutes;
  const activePreset = SESSION_PRESETS[prefs.minutes] || SESSION_PRESETS[10];
  const minUnit = isEn ? 'min' : 'mnt';
  const footCaption = nextStep
    ? (isEn
      ? `Next step · ~${remainingMin || nextStep.minutes} ${minUnit} planned left`
      : `Langkah berikut · ±${remainingMin || nextStep.minutes} ${minUnit} rencana tersisa`)
    : (isEn
      ? `Daily goal complete (${steps.length}/${steps.length})`
      : `Target hari ini tuntas (${steps.length}/${steps.length})`);
  const footCtaLabel = getStepCtaLabel(nextStep, { isEn });
  const budgetCaption = isEn
    ? `Time split: ${steps.map(s => `${s.minutes} ${minUnit}`).join(' + ')} = ${totalPlannedMin} ${minUnit}`
    : `Pembagian waktu: ${steps.map(s => `${s.minutes} ${minUnit}`).join(' + ')} = ${totalPlannedMin} ${minUnit}`;
  const srsDue = telemetry.srsDue || 0;
  const streakDays = snap.streak || 0;
  return `<div class="learning-room learning-room--coach ed-page">
    <header class="ed-head">
      <div class="ed-head-copy">
        <h1 tabindex="-1">${isEn ? 'Nara Assistant' : 'Asisten Nara'}</h1>
        <p>${isEn ? 'Set how much time you have, follow the auto-planned steps, or ask Nara directly.' : 'Pilih waktu luangmu, ikuti urutan langkah otomatis, atau tanya Nara langsung.'}</p>
      </div>
      <nav class="ed-switch" aria-label="${isEn ? 'Switch between Calendar and Nara Assistant' : 'Pindah antara Kalender dan Asisten Nara'}">
        <button type="button" class="ed-switch-btn" id="nc-open-calendar">${isEn ? 'Calendar' : 'Kalender'}</button>
        <button type="button" class="ed-switch-btn is-active" aria-current="page">${isEn ? 'Nara Assistant' : 'Asisten Nara'}</button>
      </nav>
    </header>
    <div class="ed-metrics jc-stats" aria-label="${isEn ? 'Quick progress' : 'Progres singkat'}">
      <div class="ed-metric jc-stat"><strong>${telemetry.exploredCount || 0}<small>/48</small></strong><span>${isEn ? 'Countries opened' : 'Negara dibuka'}</span></div>
      <div class="ed-metric jc-stat"><strong>${telemetry.completedTopics || 0}<small>/${telemetry.totalTopics || 36}</small></strong><span>${isEn ? 'Language topics' : 'Topik bahasa'}</span></div>
      <button type="button" class="ed-metric ed-metric--btn jc-stat${srsDue ? ' is-due' : ''}" id="nc-open-srs"><strong>${srsDue} <small>${isEn ? (srsDue === 1 ? 'card' : 'cards') : 'kartu'}</small></strong><span>${srsDue ? (isEn ? 'Ready to review' : 'Siap diulas') : (isEn ? 'Reviews clear' : 'Ulasan aman')}</span></button>
      <div class="ed-metric jc-stat"><strong>${streakDays} <small>${isEn ? (streakDays === 1 ? 'day' : 'days') : 'hari'}</small></strong><span>Streak · ${telemetry.litLanterns || 0}/10 ${isEn ? 'lanterns' : 'lentera'}</span></div>
    </div>
    <div class="na-grid">
      <section class="ed-sheet na-session" aria-label="${isEn ? 'Today study plan' : 'Rencana belajar hari ini'}">
        <div class="na-session-head">
          <div><h2>${isEn ? 'Today’s study plan' : 'Rencana belajar hari ini'}</h2><p>${escapeHtml(hint)}</p></div>
          <span class="na-progress-pill" data-done="${doneSteps === steps.length ? 'true' : 'false'}">${doneSteps}/${steps.length} ${isEn ? 'done' : 'selesai'} · ${pct}%</span>
        </div>
        <div class="na-planner-box">
          <div class="na-planner-label">
            <strong>${isEn ? 'Available session time' : 'Target waktu luang'}</strong>
            <span>${escapeHtml(isEn ? `${activePreset.noteEn} (not a countdown)` : `${activePreset.noteId} (bukan hitung mundur)`)}</span>
          </div>
          <div class="na-controls">
            <div class="na-min-seg" role="group" aria-label="${isEn ? 'Session duration target' : 'Target durasi sesi belajar'}">
              ${MINUTES_OPTIONS.map(m => {
                const preset = SESSION_PRESETS[m] || SESSION_PRESETS[10];
                return `<button type="button" class="na-min-btn" data-coach-min="${m}" aria-pressed="${prefs.minutes === m}"><span>${m} ${minUnit}</span><small>${escapeHtml(isEn ? preset.paceEn : preset.paceId)}</small></button>`;
              }).join('')}
            </div>
            <label class="na-focus-wrap"><span class="sr-only">${isEn ? 'Study focus' : 'Fokus belajar'}</span>
              <select id="nc-focus-select" class="na-focus-select" aria-label="${isEn ? 'Study focus' : 'Fokus belajar'}">
                ${FOCUS_MODES.map(f => `<option value="${f.id}"${prefs.focus === f.id ? ' selected' : ''}>${isEn ? 'Focus' : 'Fokus'}: ${escapeHtml(isEn ? f.labelEn : f.label)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="na-budget-wrap">
            <div class="na-budget-bar" role="img" aria-label="${escapeHtml(budgetCaption)}">${renderSessionBudgetBarHtml(steps, manualChecks, autoCats)}</div>
            <div class="na-budget-meta">
              <span>${escapeHtml(budgetCaption)}</span>
              <span class="na-budget-legend">
                <i><b class="is-done"></b>${isEn ? 'Done' : 'Selesai'}</i>
                <i><b class="is-current"></b>${isEn ? 'Next' : 'Berikutnya'}</i>
              </span>
            </div>
          </div>
        </div>
        <ol class="na-list">${renderChecklistHtml(steps, manualChecks, autoCats)}</ol>
        <div class="na-session-foot">
          <div class="na-session-foot-copy">
            <strong>${escapeHtml(nextStep ? nextStep.title : (isEn ? 'All steps completed today' : 'Semua langkah hari ini selesai'))}</strong>
            <span>${escapeHtml(footCaption)}</span>
          </div>
          <button type="button" class="ed-primary-btn na-next-cta" id="nc-next-step-btn" data-next-target="${escapeHtml(nextStep ? nextStep.target : 'calendar')}" data-next-region="${escapeHtml(nextStep?.region || '')}">${escapeHtml(footCtaLabel)} →</button>
        </div>
      </section>
      <aside class="ed-sheet na-chat" aria-label="${isEn ? 'Ask Nara' : 'Tanya Nara'}">
        <div class="na-chat-head">
          <img src="/landing/media/nara-map.webp" width="44" height="44" alt="Nara" decoding="async">
          <div class="na-chat-head-copy"><h2>${isEn ? 'Ask Nara' : 'Tanya Nara'}</h2><p class="na-chat-sub" id="nc-ai-badge" data-ai-ready="loading">${isEn ? 'Study guide for 48 Asian countries' : 'Pendamping belajar 48 negara Asia'}</p></div>
          <button type="button" class="ed-text-cta na-clear-thread" id="nc-clear-thread" hidden>${isEn ? 'Clear' : 'Bersihkan'}</button>
        </div>
        <div class="na-country">
          <div class="na-picker" id="nc-country-picker">
            <button type="button" class="na-picker-btn" id="nc-country-btn" data-selected-country="${escapeHtml(targetCountry.id)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="nc-country-popover">
              <span>${escapeHtml(targetCountry.name)}</span>${SVG_CHEVRON}
            </button>
            <div class="na-picker-popover" id="nc-country-popover" hidden>
              <input type="search" class="na-picker-search" id="nc-country-search" placeholder="${isEn ? 'Search country or region...' : 'Cari negara atau kawasan...'}" aria-label="${isEn ? 'Search target study country' : 'Cari negara target belajar'}" autocomplete="off">
              <ul class="na-picker-list" id="nc-country-list" role="listbox" aria-label="${isEn ? 'Choose target study country' : 'Pilih negara target belajar'}">
                ${renderPickerOptionsHtml(sortedCountryCatalog(catalog), targetCountry.id)}
              </ul>
            </div>
          </div>
          <div class="na-country-links">
            <button type="button" class="ed-text-cta" data-open-target-atlas="${escapeHtml(targetCountry.id)}">Atlas</button>
            <span aria-hidden="true">·</span>
            <button type="button" class="ed-text-cta" data-open-target-basics="${escapeHtml(targetCountry.id)}">${isEn ? 'Basics' : 'Bacaan'}</button>
          </div>
        </div>
        <div class="na-context-strip" aria-label="${isEn ? 'Learning context read by Nara' : 'Status konteks belajar yang dibaca Nara'}">
          <div class="na-context-summary">
            <strong>${isEn ? 'Live context' : 'Jejak terbaca'}</strong>
            <span>${escapeHtml(ribbonText)}</span>
          </div>
          <button type="button" class="na-context-toggle" id="nc-context-toggle" aria-pressed="${shareContext ? 'true' : 'false'}" title="${isEn ? 'Let Nara read your progress, recent mistakes, and due SRS cards' : 'Aktifkan agar Nara membaca progres, kesalahan terbaru, dan kartu SRS jatuh tempo'}">
            <span class="na-context-dot" aria-hidden="true"></span>${shareContext ? (isEn ? 'Context: On' : 'Konteks: Aktif') : (isEn ? 'Context: Off' : 'Konteks: Mati')}
          </button>
        </div>
        <div class="na-chat-stream">
          <p class="na-greeting">${isEn ? `What would you like to learn about <strong>${escapeHtml(targetCountry.name)}</strong> in ${prefs.minutes} minutes?` : `Mau belajar apa tentang <strong>${escapeHtml(targetCountry.name)}</strong> dalam sesi ${prefs.minutes} menit?`}</p>
          <div class="na-chips-wrap">
            <div class="na-chips" role="group" aria-label="${isEn ? 'Suggested prompts based on your progress' : 'Saran pertanyaan sesuai progresmu'}">
              ${dynamicChips.map(text => `<button type="button" class="na-chip" data-prompt-chip="${escapeHtml(text)}">${escapeHtml(text)}</button>`).join('')}
            </div>
            <span class="na-chips-hint">${isEn ? 'Tap a prompt to fill the message box.' : 'Klik saran untuk mengisi kolom pesan.'}</span>
          </div>
          <div class="na-thread" id="nc-thread-history" hidden></div>
          ${renderSentImageHtml()}
          <p class="ed-status" id="study-connect-status" role="status"></p>
          <div class="na-reply" id="study-advice" hidden></div>
        </div>
        ${renderAttachmentPreviewHtml()}
        <form class="na-composer" id="study-request">
          <input type="file" id="nc-image-input" accept="image/png,image/jpeg,image/webp" hidden>
          <button type="button" class="na-attach" id="nc-attach-btn" aria-label="${isEn ? 'Attach image (JPG, PNG, WebP)' : 'Lampirkan gambar (JPG, PNG, WebP)'}" title="${isEn ? 'Attach image (or paste Ctrl+V)' : 'Lampirkan gambar (atau tempel Ctrl+V)'}">${SVG_IMAGE}</button>
          <label for="study-goal" class="sr-only">${isEn ? 'Write your study goal' : 'Tulis tujuan belajarmu'}</label>
          <input id="study-goal" name="goal" maxlength="160" placeholder="${isEn ? `Write your goal for ${escapeHtml(targetCountry.name)}...` : `Tulis targetmu untuk ${escapeHtml(targetCountry.name)}...`}">
          <button type="submit" class="na-send" id="study-ask" aria-label="${isEn ? 'Send to Nara' : 'Kirim ke Nara'}">${SVG_SEND}</button>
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
  let disposePicker = null;
  let pendingImage = null;
  let lastSentImage = null;
  let pendingPromptDraft = null;

  const clearPicker = () => { disposePicker?.(); disposePicker = null; };
  const hasStudyAi = () => (capsPromise ||= fetch('/api/capabilities').then(r => (r.ok ? r.json() : null)).then(d => Boolean(d?.naraStudyAi)).catch(() => false));
  const getTodayDoneCats = () => { const snap = getActivity(); return new Set((snap?.days?.[snap.today] || []).map(classifyActivityEntry)); };

  function paintAdviceBubble(adviceEl, entry, { scroll = false } = {}) {
    if (!adviceEl || !entry) return;
    const isEn = getLocale() === 'en';
    const isAi = /AI Nara|Catatan Nara|Nara Note/i.test(entry.label);
    adviceEl.innerHTML = `<span class="na-reply-src${isAi ? ' is-live' : ''} nc-advice-src${isAi ? ' nc-advice-src--live' : ''}">${escapeHtml(formatAdviceLabel(entry.label))}</span>
      <div class="na-reply-text nc-advice-body">${escapeHtml(entry.text)}</div>
      <div class="na-reply-foot">
        <div class="na-reply-actions">
          <button type="button" class="ed-text-cta" data-save-advice-note>${isEn ? 'Save to today’s notes' : 'Simpan ke catatan hari ini'}</button>
          <button type="button" class="ed-text-cta" data-copy-advice>${isEn ? 'Copy' : 'Salin'}</button>
        </div>
        <span class="ed-status" id="nc-advice-save-status" role="status"></span>
      </div>`;
    adviceEl.hidden = false;
    const stream = scroll ? coach.querySelector('.na-chat-stream') : null;
    if (stream) requestAnimationFrame(() => stream.scrollTo({ top: Math.max(0, adviceEl.offsetTop - stream.offsetTop - 6), behavior: 'smooth' }));
  }

  async function requestAdvice({ req, attached, goal, telemetry, targetCountry, prefs, weakestRegion, uid, today, advice, status, learnerState }) {
    const isEn = getLocale() === 'en';
    const aiReady = await hasStudyAi();
    if (studyRequest !== req) return;
    const commit = (text, label, note) => {
      const entry = { text, label, countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
      saveSavedAdvice(uid, today, entry);
      paintAdviceBubble(advice, entry, { scroll: true });
      status.textContent = note;
      return entry;
    };
    const fallback = () => commit(
      buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion, learnerState }),
      isEn ? 'Quick guide' : 'Panduan ringkas',
      isEn ? 'Built from your offline guide and current progress.' : 'Disusun dari panduan bawaan sesuai progresmu.',
    );
    if (!aiReady) {
      if (attached) {
        status.textContent = isEn
          ? 'Reading images requires an active Nara connection. Type the text instead while offline.'
          : 'Pembacaan gambar butuh koneksi ke layanan belajar Nara. Ketik teks dari gambar bila sedang offline.';
        return null;
      }
      return fallback();
    }
    const cid = /^[A-Z]{3}$/.test(targetCountry.id || '') ? targetCountry.id : 'IDN';
    const stepsDone = Math.min(4, Math.max(0, Math.trunc(Number(telemetry.completedTopics || 0))));
    const payloadBody = { countryId: cid, stepsDone, minutes: prefs.minutes, goal, locale: getLocale() };
    if (attached) payloadBody.image = attached.dataUrl;
    if (learnerState) payloadBody.learnerState = learnerState;
    const res = await fetch('/api/nara-study', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payloadBody), signal: req.signal });
    const payload = await res.json().catch(() => null);
    if (studyRequest !== req) return null;
    if (res.ok && typeof payload?.advice === 'string' && payload.advice.trim()) {
      return commit(payload.advice.trim(), isEn ? 'Nara Note' : 'Catatan Nara', isEn ? 'Saved for today’s session.' : 'Tersimpan untuk sesi hari ini.');
    }
    if (attached) {
      status.textContent = payload?.error || (isEn
        ? 'Could not read that image right now. Try a smaller file or send text.'
        : 'Gambar belum bisa dibaca saat ini. Coba gambar lebih kecil atau kirim teks.');
      return null;
    }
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
      const isEn = getLocale() === 'en';
      clearCoachThread(uid, targetCountry.id);
      lastSentImage = null;
      media.paintSent(null);
      paintThread([]);
      if (advice) advice.hidden = true;
      if (status) status.textContent = isEn ? 'Chat history for this country cleared.' : 'Riwayat obrolan negara ini dibersihkan.';
    });

    const media = bindCoachMediaControls({
      coach, goalInput, status, countryName: targetCountry.name,
      getPending: () => pendingImage, setPending: v => { pendingImage = v; }, getLastSent: () => lastSentImage,
    });

    hasStudyAi().then(ready => {
      if (!badgeEl?.isConnected) return;
      const isEn = getLocale() === 'en';
      const displayCountry = isEn ? translateString(targetCountry.name, 'en') : targetCountry.name;
      badgeEl.textContent = ready
        ? (isEn ? `Ready to guide your ${displayCountry} session` : `Siap memandu sesi ${targetCountry.name}`)
        : (isEn ? 'Offline quick guide stored on device' : 'Panduan ringkas tersimpan di perangkat');
      badgeEl.dataset.aiReady = ready ? 'true' : 'false';
    });

    advice?.addEventListener('click', async event => {
      const isEn = getLocale() === 'en';
      const saveBtn = event.target instanceof Element ? event.target.closest('[data-save-advice-note]') : null;
      const copyBtn = event.target instanceof Element ? event.target.closest('[data-copy-advice]') : null;
      const saveStatus = coach.querySelector('#nc-advice-save-status');
      if (saveBtn && latestAdvice) {
        const existing = loadDailyNote(uid, today);
        const unit = isEn ? 'min' : 'mnt';
        const cLabel = isEn ? translateString(latestAdvice.countryName || targetCountry.name, 'en') : (latestAdvice.countryName || targetCountry.name);
        const compact = `[${cLabel} · ${latestAdvice.minutes} ${unit}] ${latestAdvice.text.replace(/\s+/g, ' ')}`;
        if (saveStatus) saveStatus.textContent = saveDailyNote(uid, today, (existing ? `${existing}\n${compact}` : compact).slice(0, 800))
          ? (isEn ? 'Saved to Calendar!' : 'Tersimpan di Kalender!')
          : (isEn ? 'Failed to save' : 'Gagal menyimpan');
      } else if (copyBtn && latestAdvice) {
        try { await navigator.clipboard.writeText(latestAdvice.text); if (saveStatus) saveStatus.textContent = isEn ? 'Copied!' : 'Tersalin!'; }
        catch { if (saveStatus) saveStatus.textContent = isEn ? 'Copy failed' : 'Gagal menyalin'; }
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
      const isEn = getLocale() === 'en';
      const goal = goalInput.value.trim() || (attached
        ? (isEn ? 'Read and explain this image for study' : 'Baca dan jelaskan gambar ini untuk belajar')
        : (isEn ? 'Continue my expedition' : 'Lanjutkan ekspedisi'));
      const activeLearnerState = shareContext ? learnerSnapshot : null;
      advice.hidden = true; ask.disabled = true;
      if (media.attachBtn) media.attachBtn.disabled = true;
      lastSentImage = attached ? { dataUrl: attached.dataUrl, caption: goal } : null;
      media.paintSent(lastSentImage);
      if (attached) { pendingImage = null; media.paintPending(); goalInput.value = ''; }
      else goalInput.value = '';
      paintThread(appendCoachThread(uid, targetCountry.id, { role: 'user', text: goal, hasImage: Boolean(attached) }));
      status.textContent = attached
        ? (isEn ? 'Nara is reading the image...' : 'Nara sedang membaca gambar...')
        : (isEn ? 'Nara is drafting your plan...' : 'Nara sedang menyusun rencana...');
      try {
        const saved = await requestAdvice({ req, attached, goal, telemetry, targetCountry, prefs, weakestRegion, uid, today, advice, status, learnerState: activeLearnerState });
        if (saved) {
          latestAdvice = saved;
          paintThread(appendCoachThread(uid, targetCountry.id, { role: 'nara', text: saved.text, label: saved.label }));
        }
      } catch {
        if (studyRequest !== req) return;
        if (attached) {
          status.textContent = isEn
            ? 'Connection is slow. Please resend the image.'
            : 'Koneksi sedang lambat. Coba kirim ulang gambar tersebut.';
        } else {
          latestAdvice = {
            text: buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion, learnerState: activeLearnerState }),
            label: isEn ? 'Quick guide' : 'Panduan ringkas',
            countryId: targetCountry.id,
            countryName: targetCountry.name,
            minutes: prefs.minutes,
          };
          saveSavedAdvice(uid, today, latestAdvice); paintAdviceBubble(advice, latestAdvice);
          paintThread(appendCoachThread(uid, targetCountry.id, { role: 'nara', text: latestAdvice.text, label: latestAdvice.label }));
          status.textContent = isEn
            ? 'Connection is slow; showing quick offline guide.'
            : 'Koneksi sedang lambat; memakai panduan ringkas.';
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
    const targetCountry = resolveSelectedCountry(catalog, telemetry.countryId, prefs.countryId, getCountryName?.() || 'Asia');
    const weakestRegion = computeRegionCoverage(catalog, getVisitedIds(), snap?.journey?.stamps || []).weakest;
    const steps = buildAdaptiveCoachPlan({ telemetry, minutes: prefs.minutes, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion });
    const manualChecks = loadSessionChecks(uid, today);
    const autoCats = getTodayDoneCats();
    const doneSteps = steps.filter(s => manualChecks.has(s.id) || autoCats.has(s.category)).length;
    const pct = steps.length ? Math.round((doneSteps / steps.length) * 100) : 0;
    const nextStep = steps.find(s => !manualChecks.has(s.id) && !autoCats.has(s.category)) || null;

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
      telemetry, explorerProfile, snap, steps, doneSteps, pct, prefs, manualChecks, autoCats, nextStep, targetCountry, catalog, learnerSnapshot, shareContext,
    });
    coach.querySelector('#nc-context-toggle')?.addEventListener('click', () => {
      saveShareContextPref(uid, !shareContext);
      renderCoach();
    });
    coach.querySelector('#nc-open-calendar')?.addEventListener('click', () => openCalendar?.());
    coach.querySelector('#nc-open-srs')?.addEventListener('click', () => openSrs?.());
    coach.querySelectorAll('[data-coach-min]').forEach(btn => btn.addEventListener('click', () => { saveCoachPrefs(uid, { ...prefs, minutes: Number(btn.dataset.coachMin) }); renderCoach(); }));
    coach.querySelector('#nc-focus-select')?.addEventListener('change', event => { saveCoachPrefs(uid, { ...prefs, focus: event.target.value }); renderCoach(); });
    coach.querySelectorAll('[data-coach-toggle]').forEach(btn => btn.addEventListener('click', () => { toggleSessionCheck(uid, today, btn.dataset.coachToggle); renderCoach(); }));
    const openStepTarget = (target, region) => {
      if (target === 'calendar') openCalendar?.();
      else if (target === 'srs') openSrs?.();
      else if (target === 'atlas' && region && openRegion) openRegion(region);
      else openView?.(target);
    };
    coach.querySelectorAll('[data-coach-target]').forEach(btn => btn.addEventListener('click', () => openStepTarget(btn.dataset.coachTarget, btn.dataset.coachRegion)));
    coach.querySelector('#nc-next-step-btn')?.addEventListener('click', event => {
      const btn = event.currentTarget;
      openStepTarget(btn.dataset.nextTarget, btn.dataset.nextRegion);
    });
    clearPicker();
    disposePicker = bindCountryPicker({
      coach, catalog, selectedId: targetCountry.id,
      onEscapeLightbox: () => closeCoachLightbox(coach),
      onSelect: cid => { saveCoachPrefs(uid, { ...prefs, countryId: cid }); onCountryChange?.(cid); renderCoach(); },
    });
    coach.querySelector('[data-open-target-atlas]')?.addEventListener('click', () => openCountry?.(targetCountry.id));
    coach.querySelector('[data-open-target-basics]')?.addEventListener('click', () => openBasics?.(targetCountry.id));
    bindAiChat({ uid, today, telemetry, targetCountry, prefs, weakestRegion, learnerSnapshot, shareContext });
  }

  onLocaleChange(() => {
    if (activeView === 'coach') renderCoach();
  });

  return {
    setPendingPrompt(_countryId, text) {
      const clean = String(text || '').trim().slice(0, 160);
      if (clean) pendingPromptDraft = clean;
    },
    reset() { clearPicker(); studyRequest?.abort(); studyRequest = undefined; activeView = undefined; },
    render(viewName) {
      if (activeView === 'coach' && viewName !== activeView) { clearPicker(); studyRequest?.abort(); studyRequest = undefined; }
      activeView = viewName;
      if (viewName === 'coach') renderCoach();
    },
  };
}
