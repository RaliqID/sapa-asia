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
const SVG_IMAGE = '<svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5"/><circle cx="7" cy="8" r="1.4"/><path d="m17.5 13.5-4.2-4.2-6.8 7.2"/></svg>';
const SVG_CLOSE = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9"/></svg>';
const SAFE_DATA_IMAGE_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_SOURCE_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_ENCODED_DATA_URL_LEN = 1_200_000;

function formatBytesKb(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function estimateDataUrlBytes(dataUrl) {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return 0;
  return Math.floor((dataUrl.length - comma - 1) * 0.75);
}

async function loadImageElement(file) {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Gambar gagal dibaca'));
      img.src = objectUrl;
    });
    return img;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function compressImageFile(file) {
  if (!file || !ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Pilih gambar berformat JPG, PNG, atau WebP.');
  }
  if (file.size > MAX_SOURCE_IMAGE_BYTES) {
    throw new Error('Ukuran gambar maksimal 12 MB.');
  }
  const img = await loadImageElement(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) throw new Error('Dimensi gambar tidak valid.');

  const attempts = [
    { maxEdge: 1024, mime: 'image/webp', quality: 0.82 },
    { maxEdge: 840, mime: 'image/jpeg', quality: 0.80 },
    { maxEdge: 640, mime: 'image/jpeg', quality: 0.72 },
  ];
  for (const cfg of attempts) {
    const scale = Math.min(1, cfg.maxEdge / Math.max(srcW, srcH));
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas tidak tersedia di peramban ini.');
    if (cfg.mime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL(cfg.mime, cfg.quality);
    if (SAFE_DATA_IMAGE_RE.test(dataUrl) && dataUrl.length <= MAX_ENCODED_DATA_URL_LEN) {
      return {
        dataUrl,
        name: String(file.name || 'gambar-tempel.webp').slice(0, 64),
        bytes: estimateDataUrlBytes(dataUrl),
      };
    }
  }
  throw new Error('Gambar terlalu besar setelah dikompresi. Coba potong bagian yang penting.');
}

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
  let pickerEscHandler = null;
  let pendingImage = null;
  let lastSentImage = null;

  function clearPickerListener() {
    if (outsidePickerHandler) {
      document.removeEventListener('click', outsidePickerHandler);
      outsidePickerHandler = null;
    }
    if (pickerEscHandler) {
      document.removeEventListener('keydown', pickerEscHandler);
      pickerEscHandler = null;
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

  function formatAdviceLabel(label) {
    if (/Saran AI Nara/i.test(label || '')) return 'Catatan Nara';
    if (/Rencana Adaptif Lokal/i.test(label || '')) return 'Panduan ringkas';
    return label || 'Catatan Nara';
  }

  function paintAdviceBubble(adviceEl, entry, { scroll = false } = {}) {
    if (!adviceEl || !entry) return;
    const isAi = /AI Nara|Catatan Nara/i.test(entry.label);
    adviceEl.innerHTML = `
      <span class="na-reply-src${isAi ? ' is-live' : ''} nc-advice-src${isAi ? ' nc-advice-src--live' : ''}">${escapeHtml(formatAdviceLabel(entry.label))}</span>
      <div class="na-reply-text nc-advice-body">${escapeHtml(entry.text)}</div>
      <div class="na-reply-foot">
        <div class="na-reply-actions">
          <button type="button" class="ed-text-cta" data-save-advice-note>Simpan ke catatan hari ini</button>
          <button type="button" class="ed-text-cta" data-copy-advice>Salin</button>
        </div>
        <span class="ed-status" id="nc-advice-save-status" role="status"></span>
      </div>`;
    adviceEl.hidden = false;
    if (scroll) {
      const stream = coach.querySelector('.na-chat-stream');
      if (stream) {
        requestAnimationFrame(() => {
          stream.scrollTo({ top: Math.max(0, adviceEl.offsetTop - stream.offsetTop - 6), behavior: 'smooth' });
        });
      }
    }
  }

  function bindAiChat({ uid, today, telemetry, targetCountry, prefs, weakestRegion }) {
    const form = coach.querySelector('#study-request');
    const goalInput = coach.querySelector('#study-goal');
    const status = coach.querySelector('#study-connect-status');
    const advice = coach.querySelector('#study-advice');
    const ask = coach.querySelector('#study-ask');
    const badgeEl = coach.querySelector('#nc-ai-badge');
    const chatCard = coach.querySelector('.na-chat');
    const attachBtn = coach.querySelector('#nc-attach-btn');
    const fileInput = coach.querySelector('#nc-image-input');
    const previewBar = coach.querySelector('#nc-attach-preview');
    const previewImg = coach.querySelector('#nc-attach-thumb');
    const previewName = coach.querySelector('#nc-attach-name');
    const previewMeta = coach.querySelector('#nc-attach-meta');
    const clearBtn = coach.querySelector('#nc-image-clear');
    const sentBox = coach.querySelector('#nc-sent-image');
    const sentImg = coach.querySelector('#nc-sent-thumb');
    const sentZoomBtn = coach.querySelector('#nc-sent-zoom');
    const sentCaption = coach.querySelector('#nc-sent-caption');
    const lightbox = coach.querySelector('#nc-lightbox');
    const lightboxImg = coach.querySelector('#nc-lightbox-img');
    const lightboxClose = coach.querySelector('#nc-lightbox-close');
    const closeLightbox = () => {
      if (!lightbox) return;
      lightbox.hidden = true;
      lightboxImg?.removeAttribute('src');
    };
    sentZoomBtn?.addEventListener('click', () => {
      if (!lightbox || !lightboxImg || !lastSentImage || !SAFE_DATA_IMAGE_RE.test(lastSentImage.dataUrl)) return;
      lightboxImg.src = lastSentImage.dataUrl;
      lightbox.hidden = false;
      lightboxClose?.focus();
    });
    lightboxClose?.addEventListener('click', closeLightbox);
    lightbox?.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
    let latestAdvice = loadSavedAdvice(uid, today);
    if (latestAdvice) paintAdviceBubble(advice, latestAdvice);

    const paintPendingImage = () => {
      if (!previewBar || !goalInput) return;
      if (!pendingImage || !SAFE_DATA_IMAGE_RE.test(pendingImage.dataUrl)) {
        previewBar.hidden = true;
        if (previewImg) previewImg.removeAttribute('src');
        goalInput.placeholder = `Tulis targetmu untuk ${targetCountry.name}...`;
        return;
      }
      if (previewImg) previewImg.src = pendingImage.dataUrl;
      if (previewName) previewName.textContent = pendingImage.name;
      if (previewMeta) previewMeta.textContent = formatBytesKb(pendingImage.bytes);
      previewBar.hidden = false;
      goalInput.placeholder = 'Tanyakan isi gambar ini...';
    };

    const paintSentImage = entry => {
      if (!sentBox || !sentImg || !sentCaption) return;
      if (!entry || !SAFE_DATA_IMAGE_RE.test(entry.dataUrl)) {
        sentBox.hidden = true;
        sentImg.removeAttribute('src');
        return;
      }
      sentImg.src = entry.dataUrl;
      sentCaption.textContent = entry.caption;
      sentBox.hidden = false;
    };

    const attachFile = async file => {
      if (!file) return;
      try {
        pendingImage = await compressImageFile(file);
        paintPendingImage();
        if (status) status.textContent = '';
        goalInput?.focus({ preventScroll: true });
      } catch (err) {
        if (status) status.textContent = err?.message || 'Gambar gagal dimuat.';
      }
    };

    paintPendingImage();
    paintSentImage(lastSentImage);

    attachBtn?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      fileInput.value = '';
      if (file) void attachFile(file);
    });
    clearBtn?.addEventListener('click', () => {
      pendingImage = null;
      paintPendingImage();
      goalInput?.focus({ preventScroll: true });
    });
    goalInput?.addEventListener('paste', event => {
      const items = [...(event.clipboardData?.items || [])];
      const imgItem = items.find(item => item.kind === 'file' && ALLOWED_IMAGE_TYPES.has(item.type));
      if (!imgItem) return;
      const file = imgItem.getAsFile();
      if (!file) return;
      event.preventDefault();
      void attachFile(file);
    });
    if (chatCard) {
      let dragDepth = 0;
      const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
      chatCard.addEventListener('dragenter', e => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth += 1;
        chatCard.classList.add('is-drop-target');
      });
      chatCard.addEventListener('dragover', e => {
        if (!hasFiles(e)) return;
        e.preventDefault();
      });
      chatCard.addEventListener('dragleave', () => {
        dragDepth = Math.max(0, dragDepth - 1);
        if (!dragDepth) chatCard.classList.remove('is-drop-target');
      });
      chatCard.addEventListener('drop', e => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth = 0;
        chatCard.classList.remove('is-drop-target');
        const file = [...(e.dataTransfer?.files || [])].find(f => ALLOWED_IMAGE_TYPES.has(f.type));
        if (file) void attachFile(file);
        else if (status) status.textContent = 'Gunakan gambar JPG, PNG, atau WebP.';
      });
    }

    hasStudyAi().then(ready => {
      if (!badgeEl || !badgeEl.isConnected) return;
      badgeEl.textContent = ready
        ? `Siap memandu sesi ${targetCountry.name}`
        : 'Panduan ringkas tersimpan di perangkat';
      badgeEl.dataset.aiReady = ready ? 'true' : 'false';
    });

    advice?.addEventListener('click', async event => {
      const saveBtn = event.target instanceof Element ? event.target.closest('[data-save-advice-note]') : null;
      const copyBtn = event.target instanceof Element ? event.target.closest('[data-copy-advice]') : null;
      const saveStatus = coach.querySelector('#nc-advice-save-status');
      if (saveBtn && latestAdvice) {
        const existing = loadDailyNote(uid, today);
        const compact = `[${latestAdvice.countryName || targetCountry.name} · ${latestAdvice.minutes} mnt] ${latestAdvice.text.replace(/\s+/g, ' ')}`;
        const ok = saveDailyNote(uid, today, (existing ? `${existing}\n${compact}` : compact).slice(0, 800));
        if (saveStatus) saveStatus.textContent = ok ? 'Tersimpan di Kalender!' : 'Gagal menyimpan';
        return;
      }
      if (copyBtn && latestAdvice) {
        try {
          await navigator.clipboard.writeText(latestAdvice.text);
          if (saveStatus) saveStatus.textContent = 'Tersalin!';
        } catch {
          if (saveStatus) saveStatus.textContent = 'Gagal menyalin';
        }
      }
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
      const attached = pendingImage;
      const req = new AbortController();
      studyRequest = req;
      const deadline = setTimeout(() => req.abort(), attached ? 34000 : 26000);
      const goal = goalInput.value.trim() || (attached ? 'Baca dan jelaskan gambar ini untuk belajar' : 'Lanjutkan ekspedisi');
      advice.hidden = true;
      ask.disabled = true;
      if (attachBtn) attachBtn.disabled = true;
      if (attached) {
        lastSentImage = { dataUrl: attached.dataUrl, caption: goal };
        paintSentImage(lastSentImage);
        pendingImage = null;
        paintPendingImage();
        goalInput.value = '';
      } else {
        lastSentImage = null;
        paintSentImage(null);
      }
      status.textContent = attached ? 'Nara sedang membaca gambar...' : 'Nara sedang menyusun rencana...';
      try {
        const aiReady = await hasStudyAi();
        if (studyRequest !== req) return;
        const commit = (text, label, note) => {
          latestAdvice = { text, label, countryId: targetCountry.id, countryName: targetCountry.name, minutes: prefs.minutes };
          saveSavedAdvice(uid, today, latestAdvice);
          paintAdviceBubble(advice, latestAdvice, { scroll: true });
          status.textContent = note;
        };
        if (!aiReady) {
          if (attached) {
            status.textContent = 'Pembacaan gambar butuh koneksi ke layanan belajar Nara. Ketik teks dari gambar bila sedang offline.';
            return;
          }
          commit(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }), 'Panduan ringkas', 'Disusun dari panduan bawaan.');
          return;
        }
        const cid = /^[A-Z]{3}$/.test(targetCountry.id || '') ? targetCountry.id : 'IDN';
        const stepsDone = Math.min(4, Math.max(0, Math.trunc(Number(telemetry.completedTopics || 0))));
        const body = attached
          ? { countryId: cid, stepsDone, minutes: prefs.minutes, goal, image: attached.dataUrl }
          : { countryId: cid, stepsDone, minutes: prefs.minutes, goal };
        const res = await fetch('/api/nara-study', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: req.signal,
        });
        const payload = await res.json().catch(() => null);
        if (studyRequest !== req) return;
        if (res.ok && typeof payload?.advice === 'string' && payload.advice.trim()) {
          commit(payload.advice.trim(), 'Catatan Nara', 'Tersimpan untuk sesi hari ini.');
        } else if (attached) {
          status.textContent = payload?.error || 'Gambar belum bisa dibaca saat ini. Coba gambar lebih kecil atau kirim teks.';
        } else {
          commit(buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }), 'Panduan ringkas', 'Disusun dari panduan bawaan.');
        }
      } catch {
        if (studyRequest !== req) return;
        if (attached) {
          status.textContent = 'Koneksi sedang lambat. Coba kirim ulang gambar tersebut.';
          return;
        }
        latestAdvice = {
          text: buildOfflineAiAdvice({ telemetry, minutes: prefs.minutes, goal, countryName: targetCountry.name, focusMode: prefs.focus, weakestRegion }),
          label: 'Panduan ringkas',
          countryId: targetCountry.id,
          countryName: targetCountry.name,
          minutes: prefs.minutes,
        };
        saveSavedAdvice(uid, today, latestAdvice);
        paintAdviceBubble(advice, latestAdvice);
        status.textContent = 'Koneksi sedang lambat; memakai panduan ringkas.';
      } finally {
        clearTimeout(deadline);
        if (studyRequest === req) {
          studyRequest = undefined;
          ask.disabled = false;
          if (attachBtn) attachBtn.disabled = false;
        }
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
              <p class="na-chat-sub" id="nc-ai-badge" data-ai-ready="loading">Pendamping belajar 48 negara Asia</p>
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
            <div class="na-sent-image" id="nc-sent-image" hidden>
              <button type="button" class="na-sent-thumb-btn" id="nc-sent-zoom" aria-label="Perbesar gambar lampiran">
                <img id="nc-sent-thumb" alt="Gambar yang dikirim ke Nara">
              </button>
              <span id="nc-sent-caption"></span>
            </div>
            <p class="ed-status" id="study-connect-status" role="status"></p>
            <div class="na-reply" id="study-advice" hidden></div>
          </div>
          <div class="na-attach-preview" id="nc-attach-preview" hidden>
            <img id="nc-attach-thumb" alt="Pratinjau gambar lampiran">
            <div class="na-attach-meta">
              <span class="na-attach-name" id="nc-attach-name"></span>
              <span class="na-attach-size" id="nc-attach-meta"></span>
            </div>
            <button type="button" class="na-attach-clear" id="nc-image-clear" aria-label="Hapus gambar lampiran">${SVG_CLOSE}</button>
          </div>
          <form class="na-composer" id="study-request">
            <input type="file" id="nc-image-input" accept="image/png,image/jpeg,image/webp" hidden>
            <button type="button" class="na-attach" id="nc-attach-btn" aria-label="Lampirkan gambar (JPG, PNG, WebP)" title="Lampirkan gambar (atau tempel Ctrl+V)">${SVG_IMAGE}</button>
            <label for="study-goal" class="sr-only">Tulis tujuan belajarmu</label>
            <input id="study-goal" name="goal" maxlength="160" placeholder="Tulis targetmu untuk ${escapeHtml(targetCountry.name)}...">
            <button type="submit" class="na-send" id="study-ask" aria-label="Kirim ke Nara">${SVG_SEND}</button>
          </form>
        </aside>
      </div>
      <div class="na-lightbox" id="nc-lightbox" role="dialog" aria-modal="true" aria-label="Pratinjau gambar penuh" hidden>
        <div class="na-lightbox-inner">
          <button type="button" class="na-lightbox-close" id="nc-lightbox-close">Tutup</button>
          <img id="nc-lightbox-img" alt="Pratinjau penuh gambar lampiran">
        </div>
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
    pickerEscHandler = event => {
      if (event.key !== 'Escape') return;
      const lb = coach.querySelector('#nc-lightbox');
      if (lb && !lb.hidden) {
        event.stopPropagation();
        lb.hidden = true;
        coach.querySelector('#nc-lightbox-img')?.removeAttribute('src');
        coach.querySelector('#nc-sent-zoom')?.focus();
        return;
      }
      if (pickerPopover && !pickerPopover.hidden) {
        event.stopPropagation();
        setPickerOpen(false);
        pickerBtn?.focus();
      }
    };
    document.addEventListener('click', outsidePickerHandler);
    document.addEventListener('keydown', pickerEscHandler);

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
