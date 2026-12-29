export const MINUTES_OPTIONS = [5, 10, 15];
export const FOCUS_MODES = [
  { id: 'balanced', label: 'Seimbang' },
  { id: 'language', label: 'Kejar Bahasa' },
  { id: 'contest', label: 'Siap Lomba' },
  { id: 'explore', label: 'Jelajah Santai' },
];
export const PROMPT_CHIPS = [
  'Latih sapaan',
  'Persiapan lomba geografi',
  'Etika & budaya lokal',
];

const SVG_CHECK = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6L15.5 6.5"/></svg>';
const FOCUS_ORDER = {
  balanced: ['srs', 'desk', 'quest', 'minigame', 'atlas', 'expedition'],
  language: ['srs', 'desk', 'expedition', 'quest', 'atlas', 'minigame'],
  contest: ['srs', 'quest', 'atlas', 'desk', 'expedition', 'minigame'],
  explore: ['atlas', 'minigame', 'quest', 'desk', 'srs', 'expedition'],
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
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

export function buildAdaptiveCoachPlan({ telemetry = {}, minutes = 10, countryName = 'Indonesia', focusMode = 'balanced', weakestRegion = null } = {}) {
  const numMin = Number(minutes || 10);
  const maxSteps = numMin <= 5 ? 2 : 3;
  const pool = buildCandidates(telemetry, countryName, weakestRegion);
  const order = FOCUS_ORDER[focusMode] || FOCUS_ORDER.balanced;
  const picked = order.map(k => pool[k]).filter(Boolean).slice(0, maxSteps);
  const alloc = splitMinutes(numMin || 10, picked.length);
  return picked.map((step, i) => ({ ...step, minutes: alloc[i] }));
}

export function buildOfflineAiAdvice({ telemetry = {}, minutes = 10, goal = '', countryName = 'Indonesia', focusMode = 'balanced', weakestRegion = null, learnerState = null } = {}) {
  const plan = buildAdaptiveCoachPlan({ telemetry, minutes, countryName, focusMode, weakestRegion });
  const focus = plan[0];
  const cleanGoal = String(goal || '').trim();
  const latestMistake = Array.isArray(learnerState?.catatanSalah) ? learnerState.catatanSalah[0] : '';
  const duePreview = Array.isArray(learnerState?.kartuJatuhTempo) ? learnerState.kartuJatuhTempo.slice(0, 2).join(', ') : '';
  const latestAct = Array.isArray(learnerState?.aktivitasTerbaru) ? learnerState.aktivitasTerbaru[0] : '';
  const prefix = cleanGoal
    ? `Targetmu (“${cleanGoal}”) untuk sesi ${minutes} menit cocok dipadukan dengan progresmu saat ini`
    : `Saran lokal Nara untuk sesi ${minutes} menit (${telemetry.exploredCount || 0}/48 negara, ${telemetry.completedTopics || 0}/36 topik)`;
  const contextBits = [];
  if (latestMistake) contextBits.push(`Catatan perbaikan terbaru: ${latestMistake}.`);
  else if (latestAct) contextBits.push(`Melanjutkan dari aktivitas terakhirmu (${latestAct}).`);
  if (duePreview) contextBits.push(`Frasa jatuh tempo yang sebaiknya diulas dulu: ${duePreview}.`);
  const nextLine = focus
    ? `Prioritas utama: ${focus.title}. ${focus.detail}`
    : 'Semua target utama sudah selesai. Ulangi Dek SRS untuk menjaga hafalan.';
  return [ `${prefix}:`, ...contextBits, nextLine ].join(' ');
}

export function formatTimer(sec) {
  const safe = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export function resolveSelectedCountry(catalog, preferredId, fallbackId, fallbackName) {
  const list = Array.isArray(catalog) ? catalog : [];
  const match = list.find(c => c.id === preferredId) || list.find(c => c.id === fallbackId);
  if (match) return { id: match.id, name: match.name || match.id };
  const cid = /^[A-Z]{3}$/.test(preferredId || '') ? preferredId : (/^[A-Z]{3}$/.test(fallbackId || '') ? fallbackId : 'IDN');
  return { id: cid, name: fallbackName || cid };
}

export function sortedCountryCatalog(catalog) {
  const list = Array.isArray(catalog) && catalog.length
    ? catalog
    : [{ id: 'IDN', name: 'Indonesia', region: 'Asia Tenggara' }, { id: 'JPN', name: 'Jepang', region: 'Asia Timur' }, { id: 'SGP', name: 'Singapura', region: 'Asia Tenggara' }];
  return [...list].sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id), 'id'));
}

export function renderPickerOptionsHtml(list, selectedId, query = '') {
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

export function buildGreetingText({ streak, srsDue, completedSteps, totalSteps }) {
  if (totalSteps > 0 && completedSteps >= totalSteps) return 'Semua langkah hari ini tuntas. Cek jejakmu di Kalender.';
  if (srsDue > 0) return `Ada ${srsDue} frasa menunggu diulas hari ini.`;
  if (streak > 0) return `Streak ${streak} harimu sedang jalan. Lanjutkan satu sesi singkat.`;
  return 'Pilih durasi singkat, lalu selesaikan satu per satu.';
}

export function formatAdviceLabel(label) {
  if (/Saran AI Nara/i.test(label || '')) return 'Catatan Nara';
  if (/Rencana Adaptif Lokal/i.test(label || '')) return 'Panduan ringkas';
  return label || 'Catatan Nara';
}

export function renderChecklistHtml(steps, manualChecks, autoCats) {
  let foundCurrent = false;
  return steps.map((step, idx) => {
    const autoDone = autoCats.has(step.category);
    const done = manualChecks.has(step.id) || autoDone;
    const isCurrent = !done && !foundCurrent;
    if (isCurrent) foundCurrent = true;
    const detailCopy = autoDone
      ? 'Tercatat hari ini · klik untuk lanjut atau ulangi.'
      : step.detail;
    const btnLabel = done ? 'Ulangi' : step.actionLabel;
    return `<li class="na-item${done ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}">
      <button type="button" class="na-check nc-check" data-coach-toggle="${escapeHtml(step.id)}" aria-pressed="${done}" aria-label="Tandai selesai: ${escapeHtml(step.title)}">${done ? SVG_CHECK : idx + 1}</button>
      <div class="na-item-copy">
        <div class="na-item-title">
          <strong>${escapeHtml(step.title)}</strong>
          <span class="nc-step-min">${step.minutes} mnt</span>
        </div>
        <p>${escapeHtml(detailCopy)}</p>
      </div>
      <button type="button" class="na-go" data-coach-target="${escapeHtml(step.target)}" data-coach-region="${escapeHtml(step.region || '')}">${escapeHtml(btnLabel)}</button>
    </li>`;
  }).join('');
}

export function bindCountryPicker({ coach, catalog, selectedId, onSelect, onEscapeLightbox }) {
  const pickerWrap = coach.querySelector('#nc-country-picker');
  const pickerBtn = coach.querySelector('#nc-country-btn');
  const pickerPopover = coach.querySelector('#nc-country-popover');
  const pickerSearch = coach.querySelector('#nc-country-search');
  const pickerList = coach.querySelector('#nc-country-list');
  const countries = sortedCountryCatalog(catalog);

  const setOpen = open => {
    if (!pickerBtn || !pickerPopover) return;
    pickerPopover.hidden = !open;
    pickerBtn.setAttribute('aria-expanded', String(open));
    if (open && pickerSearch) {
      pickerSearch.value = '';
      if (pickerList) pickerList.innerHTML = renderPickerOptionsHtml(countries, selectedId);
      window.setTimeout(() => pickerSearch.focus({ preventScroll: true }), 0);
    }
  };

  pickerBtn?.addEventListener('click', event => {
    event.stopPropagation();
    setOpen(Boolean(pickerPopover?.hidden));
  });
  pickerSearch?.addEventListener('input', () => {
    if (pickerList) pickerList.innerHTML = renderPickerOptionsHtml(countries, selectedId, pickerSearch.value);
  });
  pickerSearch?.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.stopPropagation(); setOpen(false); pickerBtn?.focus(); }
    if (event.key === 'Enter') {
      event.preventDefault();
      pickerList?.querySelector('[data-pick-country]')?.click();
    }
  });
  pickerList?.addEventListener('click', event => {
    const opt = event.target instanceof Element ? event.target.closest('[data-pick-country]') : null;
    if (!opt) return;
    setOpen(false);
    onSelect?.(opt.dataset.pickCountry);
  });

  const outsideHandler = event => { if (!pickerWrap?.contains(event.target)) setOpen(false); };
  const escHandler = event => {
    if (event.key !== 'Escape') return;
    if (onEscapeLightbox?.()) { event.stopPropagation(); return; }
    if (pickerPopover && !pickerPopover.hidden) {
      event.stopPropagation();
      setOpen(false);
      pickerBtn?.focus();
    }
  };
  document.addEventListener('click', outsideHandler);
  document.addEventListener('keydown', escHandler);
  return () => {
    document.removeEventListener('click', outsideHandler);
    document.removeEventListener('keydown', escHandler);
  };
}

export function renderThreadHistoryHtml(historyItems) {
  return historyItems.map(m => m.role === 'user'
    ? `<div class="na-user-msg">${m.hasImage ? '<span class="na-msg-tag">Lampiran gambar</span>' : ''}${escapeHtml(m.text)}</div>`
    : `<div class="na-prev-reply"><span class="na-reply-src">${escapeHtml(formatAdviceLabel(m.label))}</span><p>${escapeHtml(m.text)}</p></div>`).join('');
}
