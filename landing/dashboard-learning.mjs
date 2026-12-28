const MINUTES_OPTIONS = [5, 10, 15];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

export function buildAdaptiveCoachPlan({ telemetry = {}, minutes = 10, countryName = 'Indonesia' } = {}) {
  const t = telemetry;
  const maxSteps = Math.max(1, Math.min(4, Math.round(Number(minutes || 10) / 5) + 1));
  const candidates = [];

  if ((t.srsDue || 0) > 0) {
    candidates.push({
      stage: '02 Bahasa · Dek SRS',
      title: `Ulas ${t.srsDue} kartu sapaan yang jatuh tempo`,
      detail: 'Menjaga retensi jangka panjang sekaligus memberi +5 XP tiap kartu yang diingat.',
      actionLabel: 'Buka Dek SRS',
      target: 'srs',
    });
  }
  if ((t.completedTopics || 0) < (t.totalTopics || 36)) {
    candidates.push({
      stage: '02 Bahasa · 12 Kursus',
      title: `Selesaikan topik bahasa berikutnya (${t.completedTopics || 0}/${t.totalTopics || 36})`,
      detail: 'Pelajari audio asli, susun kalimat, dan simulasi dialog di Ruang Bahasa.',
      actionLabel: 'Lanjut Ruang Bahasa',
      target: 'desk',
    });
  }
  if ((t.questConqueredCount || 0) < 48) {
    candidates.push({
      stage: '03 Quest 10-Pos',
      title: `Taklukkan misi budaya ${countryName} (${t.questConqueredCount || 0}/48)`,
      detail: 'Jelajahi 10 pos peta budaya dan cap paspor negara ber-XP.',
      actionLabel: 'Mulai Quest',
      target: 'quest',
    });
  }
  if ((t.litLanterns || 0) < 10 || (t.foundArtifacts || 0) < 15) {
    candidates.push({
      stage: '04 Pulau Festival 3D',
      title: `Eksplorasi 5 pulau (${t.litLanterns || 0}/10 lentera · ${t.foundArtifacts || 0}/15 artefak)`,
      detail: 'Coba Rumah Jamuan, Upacara Teh Sakura, dan Peta Topografi 2D.',
      actionLabel: 'Masuk Pulau 3D',
      target: 'minigame',
    });
  }
  if ((t.exploredCount || 0) < 48) {
    candidates.push({
      stage: '01 Atlas 3D',
      title: `Kenali negara Asia di Atlas & Bacaan (${t.exploredCount || 0}/48)`,
      detail: 'Bandingkan fakta geografi, etika lokal, dan galeri foto negara.',
      actionLabel: 'Buka Atlas 3D',
      target: 'atlas',
    });
  }
  if ((t.deskStamps || 0) < 48) {
    candidates.push({
      stage: '05 Meja Ekspedisi 3D',
      title: `Tulis catatan & cetak cap kayu 3D (${t.deskStamps || 0}/48)`,
      detail: 'Ubah sampul paspor dan halaman jurnal 3D secara real-time.',
      actionLabel: 'Buka Meja 3D',
      target: 'expedition',
    });
  }
  return candidates.slice(0, maxSteps);
}

export function buildOfflineAiAdvice({ telemetry = {}, minutes = 10, goal = '', countryName = 'Indonesia' } = {}) {
  const plan = buildAdaptiveCoachPlan({ telemetry, minutes, countryName });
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

function renderTelemetryHtml(t) {
  return `
    <div class="coach-metrics" aria-label="Ringkasan progres 5 tahap">
      <div class="coach-metric"><span>Atlas 48</span><strong>${t.exploredCount || 0}/48</strong></div>
      <div class="coach-metric"><span>Bahasa</span><strong>${t.completedTopics || 0}/${t.totalTopics || 36}</strong></div>
      <div class="coach-metric"><span>SRS Dikuasai</span><strong>${t.srsMastered || 0}/48</strong></div>
      <div class="coach-metric"><span>Quest</span><strong>${t.questConqueredCount || 0}/48</strong></div>
      <div class="coach-metric"><span>Pulau 3D</span><strong>${t.litLanterns || 0}/10 · ${t.foundArtifacts || 0}/15</strong></div>
    </div>`;
}

export function createLearningRooms({
  coach,
  openView,
  openSrs,
  getCoachTelemetry,
  getCountryName,
}) {
  let activeView;
  let studyRequest;
  let capsPromise = null;

  function hasStudyAi() {
    if (!capsPromise) {
      capsPromise = fetch('/api/capabilities')
        .then(r => (r.ok ? r.json() : null))
        .then(d => Boolean(d?.naraStudyAi))
        .catch(() => false);
    }
    return capsPromise;
  }

  function renderPlanList(container, steps) {
    container.innerHTML = steps.map((step, i) => `
      <li class="learning-step" data-state="${i === 0 ? 'current' : 'upcoming'}">
        <span class="learning-step-mark" aria-hidden="true">${i + 1}</span>
        <div class="learning-step-copy">
          <small class="coach-step-stage">${escapeHtml(step.stage)}</small>
          <h3>${escapeHtml(step.title)}</h3>
          <p>${escapeHtml(step.detail)}</p>
        </div>
        <button type="button" class="learning-action learning-action--secondary" data-coach-target="${escapeHtml(step.target)}">${escapeHtml(step.actionLabel)}</button>
      </li>`).join('');
  }

  function bindCoachEvents({ telemetry, countryName, duration, plan, status, advice, ask, goalInput }) {
    const syncPlan = () => {
      const steps = buildAdaptiveCoachPlan({ telemetry, minutes: Number(duration.value), countryName });
      renderPlanList(plan, steps);
      plan.querySelectorAll('[data-coach-target]').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.dataset.coachTarget;
          if (target === 'srs') openSrs?.();
          else openView?.(target);
        });
      });
    };
    const clearAdvice = () => { advice.hidden = true; advice.textContent = ''; status.textContent = ''; };
    syncPlan();
    duration.addEventListener('change', () => { syncPlan(); clearAdvice(); });
    goalInput.addEventListener('input', clearAdvice);
    coach.querySelector('#study-local-continue')?.addEventListener('click', () => {
      const top = buildAdaptiveCoachPlan({ telemetry, minutes: Number(duration.value), countryName })[0];
      if (top?.target === 'srs') openSrs?.();
      else openView?.(top?.target || 'desk');
    });
    coach.querySelector('#study-request')?.addEventListener('submit', async event => {
      event.preventDefault();
      if (studyRequest) return;
      const request = new AbortController();
      studyRequest = request;
      const deadline = setTimeout(() => request.abort(), 16000);
      const goal = goalInput.value.trim() || 'Lanjutkan ekspedisi 5 tahap';
      const minutes = Number(duration.value);
      clearAdvice();
      ask.disabled = true; duration.disabled = true; goalInput.disabled = true;
      status.textContent = 'Menyusun saran sesi belajar…';
      try {
        const aiReady = await hasStudyAi();
        if (studyRequest !== request) return;
        if (!aiReady) {
          advice.textContent = buildOfflineAiAdvice({ telemetry, minutes, goal, countryName });
          advice.hidden = false;
          status.textContent = 'Mode adaptif lokal aktif (menggunakan progres 5 tahapmu saat ini).';
          return;
        }
        const safeCountryId = ['IDN', 'JPN', 'SGP'].includes(telemetry.countryId) ? telemetry.countryId : 'IDN';
        const safeStepsDone = Math.min(4, Math.max(0, Math.trunc(Number(telemetry.completedTopics || 0))));
        const res = await fetch('/api/nara-study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ countryId: safeCountryId, stepsDone: safeStepsDone, minutes, goal }),
          signal: request.signal,
        });
        const payload = await res.json().catch(() => null);
        if (studyRequest !== request) return;
        if (res.ok && typeof payload?.advice === 'string' && payload.advice.trim()) {
          advice.textContent = payload.advice.trim();
          advice.hidden = false;
          status.textContent = 'Saran AI Nara siap dipakai untuk sesi ini.';
        } else {
          advice.textContent = buildOfflineAiAdvice({ telemetry, minutes, goal, countryName });
          advice.hidden = false;
          status.textContent = 'Mode adaptif lokal aktif (menggunakan progres 5 tahapmu saat ini).';
        }
      } catch {
        if (studyRequest !== request) return;
        advice.textContent = buildOfflineAiAdvice({ telemetry, minutes, goal, countryName });
        advice.hidden = false;
        status.textContent = 'Mode adaptif lokal aktif (tanpa koneksi penyedia AI eksternal).';
      } finally {
        clearTimeout(deadline);
        if (studyRequest === request) {
          studyRequest = undefined;
          ask.disabled = false; duration.disabled = false; goalInput.disabled = false;
        }
      }
    });
  }

  function renderCoach() {
    if (!coach) return;
    const telemetry = getCoachTelemetry?.() || {};
    const countryName = getCountryName?.() || 'Asia';
    coach.innerHTML = `<div class="learning-room learning-room--coach">
      <header class="learning-heading">
        <h1 tabindex="-1">Belajar bersama Nara</h1>
        <p>Rencana sesi 5 tahap disesuaikan otomatis dari progresmu di Atlas, Bahasa, SRS, Quest, Pulau 3D, dan Meja Ekspedisi.</p>
      </header>
      ${renderTelemetryHtml(telemetry)}
      <div class="learning-grid">
        <article class="learning-card learning-card--plan">
          <h2>Rencana dari progres 5 tahapmu</h2>
          <p id="study-local-intro">${telemetry.srsDue ? `${telemetry.srsDue} kartu SRS siap diulas hari ini.` : 'Semua target utama siap dilanjutkan kapan saja.'}</p>
          <label for="study-minutes">Waktu belajar</label>
          <select id="study-minutes">${MINUTES_OPTIONS.map(m => `<option value="${m}" ${m === 10 ? 'selected' : ''}>${m} menit</option>`).join('')}</select>
          <ol id="study-local-plan" class="learning-path"></ol>
          <button type="button" class="learning-action learning-action--secondary" id="study-local-continue">Mulai langkah prioritas</button>
          <form class="learning-form" id="study-request" aria-label="Minta saran AI atau rencana lokal">
            <h2>Saran Sesi Cerdas Nara</h2>
            <label for="study-goal">Target belajar <small>(opsional)</small></label>
            <input id="study-goal" name="goal" maxlength="160" placeholder="Contoh: lancarkan sapaan Korea atau kejar Quest 10-Pos">
            <p id="study-privacy">Saat penyedia AI aktif, ringkasan durasi dan target dikirim untuk saran singkat; bila offline, Nara otomatis memakai mode adaptif lokal.</p>
            <button type="submit" class="learning-action" id="study-ask">Buat Saran Sesi</button>
          </form>
          <p class="learning-feedback" id="study-connect-status" role="status"></p>
          <div class="learning-feedback" id="study-advice" hidden></div>
        </article>
        <aside class="learning-card learning-card--nara">
          <img class="learning-nara" src="/landing/media/nara-map.webp" width="560" height="536" alt="" decoding="async">
          <p>“Mulai dari satu langkah nyata — entah satu kartu SRS, satu pos budaya, atau menyalakan lentera di Pulau Festival.”</p>
        </aside>
      </div>
    </div>`;
    bindCoachEvents({
      telemetry, countryName,
      duration: coach.querySelector('#study-minutes'),
      plan: coach.querySelector('#study-local-plan'),
      status: coach.querySelector('#study-connect-status'),
      advice: coach.querySelector('#study-advice'),
      ask: coach.querySelector('#study-ask'),
      goalInput: coach.querySelector('#study-goal'),
    });
  }

  return {
    reset() { studyRequest?.abort(); studyRequest = undefined; activeView = undefined; },
    render(viewName) {
      if (activeView === 'coach' && viewName !== activeView) { studyRequest?.abort(); studyRequest = undefined; }
      activeView = viewName;
      if (viewName === 'coach') renderCoach();
    },
  };
}
