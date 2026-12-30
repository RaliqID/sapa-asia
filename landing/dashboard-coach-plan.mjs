import { getLocale, translateString } from './i18n.mjs';

export const MINUTES_OPTIONS = [5, 10, 15];
export const SESSION_PRESETS = {
  5: { paceId: 'Cepat', paceEn: 'Quick', noteId: '2 langkah prioritas', noteEn: '2 priority steps' },
  10: { paceId: 'Rutin', paceEn: 'Steady', noteId: '3 langkah seimbang', noteEn: '3 balanced steps' },
  15: { paceId: 'Mendalam', paceEn: 'Deep', noteId: '3 langkah fokus penuh', noteEn: '3 deep-focus steps' },
};
export const FOCUS_MODES = [
  { id: 'balanced', label: 'Seimbang', labelEn: 'Balanced' },
  { id: 'language', label: 'Kejar Bahasa', labelEn: 'Language Focus' },
  { id: 'contest', label: 'Siap Lomba', labelEn: 'Quiz Ready' },
  { id: 'explore', label: 'Jelajah Santai', labelEn: 'Explore Atlas' },
];
export const PROMPT_CHIPS = [
  'Latih sapaan',
  'Persiapan lomba geografi',
  'Etika & budaya lokal',
];

const SVG_CHECK = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 10.5 3.6 3.6L15.5 6.5"/></svg>';
const FOCUS_ORDER = {
  balanced: ['srs', 'desk', 'quest', 'minigame', 'atlas', 'expedition'],
  language: ['srs', 'desk', 'quest', 'atlas', 'expedition', 'minigame'],
  contest: ['srs', 'quest', 'atlas', 'desk', 'expedition', 'minigame'],
  explore: ['atlas', 'minigame', 'quest', 'desk', 'srs', 'expedition'],
};

export function getStepCtaLabel(step, { isEn = getLocale() === 'en' } = {}) {
  if (!step) return isEn ? 'Open Calendar' : 'Lihat Kalender';
  const map = isEn ? {
    srs: 'Review SRS',
    desk: 'Open Language',
    quest: 'Start Quest',
    minigame: 'Open Island',
    atlas: 'Open Atlas',
    expedition: 'Open 3D Desk',
    calendar: 'Open Calendar',
  } : {
    srs: 'Ulas SRS',
    desk: 'Mulai Bahasa',
    quest: 'Main Quest',
    minigame: 'Masuk Pulau',
    atlas: 'Buka Atlas',
    expedition: 'Buka Meja 3D',
    calendar: 'Lihat Kalender',
  };
  return map[step.target] || step.actionLabel || (isEn ? 'Open' : 'Buka');
}

export function renderSessionBudgetBarHtml(steps, manualChecks, autoCats) {
  const isEn = getLocale() === 'en';
  let foundCurrent = false;
  return steps.map((step, idx) => {
    const done = manualChecks.has(step.id) || autoCats.has(step.category);
    const isCurrent = !done && !foundCurrent;
    if (isCurrent) foundCurrent = true;
    const stateCls = done ? ' is-done' : (isCurrent ? ' is-current' : '');
    const stateLbl = done ? (isEn ? 'Done' : 'Selesai') : (isCurrent ? (isEn ? 'Next' : 'Berikutnya') : (isEn ? 'Queued' : 'Antre'));
    const tip = `${isEn ? 'Step' : 'Langkah'} ${idx + 1}: ${step.stage} · ${step.minutes} ${isEn ? 'min' : 'mnt'} (${stateLbl})`;
    return `<span class="na-budget-seg${stateCls}" style="flex:${Math.max(1, step.minutes || 1)}" title="${escapeHtml(tip)}"></span>`;
  }).join('');
}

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
  const isEn = getLocale() === 'en';
  const cName = isEn ? translateString(countryName, 'en') : countryName;
  const wReg = weakestRegion ? (isEn ? translateString(weakestRegion.region, 'en') : weakestRegion.region) : '';
  return {
    srs: (t.srsDue || 0) > 0 ? {
      id: 'step-srs', category: 'review', stage: isEn ? 'SRS Review' : 'Ulas SRS',
      title: isEn ? `Review ${t.srsDue} due greeting ${t.srsDue === 1 ? 'card' : 'cards'}` : `Ulas ${t.srsDue} kartu sapaan jatuh tempo`,
      detail: isEn ? 'Keep previously studied phrases fresh in memory.' : 'Biar frasa yang sudah dipelajari tidak mudah lupa.',
      actionLabel: isEn ? 'Review' : 'Ulas', target: 'srs',
    } : null,
    desk: (t.completedTopics || 0) < (t.totalTopics || 36) ? {
      id: 'step-desk', category: 'language', stage: isEn ? 'Language Room' : 'Ruang Bahasa',
      title: isEn ? `Complete 1 language topic (${t.completedTopics || 0}/${t.totalTopics || 36})` : `Lanjut 1 topik bahasa (${t.completedTopics || 0}/${t.totalTopics || 36})`,
      detail: isEn ? 'Listen to audio and try a short dialogue.' : 'Dengar audio asli dan coba dialog singkat.',
      actionLabel: isEn ? 'Open' : 'Buka', target: 'desk',
    } : null,
    quest: (t.questConqueredCount || 0) < 48 ? {
      id: 'step-quest', category: 'quest', stage: 'Quest',
      title: isEn ? `Play ${cName} Quest` : `Main Quest ${countryName}`,
      detail: isEn ? `${t.questConqueredCount || 0} of 48 countries mastered so far.` : `Baru ${t.questConqueredCount || 0} dari 48 negara ditaklukkan.`,
      actionLabel: isEn ? 'Play' : 'Main', target: 'quest',
    } : null,
    minigame: ((t.litLanterns || 0) < 10 || (t.foundArtifacts || 0) < 15) ? {
      id: 'step-game', category: 'game', stage: isEn ? '3D Island' : 'Pulau 3D',
      title: isEn ? 'Explore 3D Festival Island' : 'Jelajah Pulau Festival 3D',
      detail: isEn ? `${t.litLanterns || 0}/10 lanterns · ${t.foundArtifacts || 0}/15 artifacts.` : `${t.litLanterns || 0}/10 lentera · ${t.foundArtifacts || 0}/15 artefak.`,
      actionLabel: isEn ? 'Enter' : 'Masuk', target: 'minigame',
    } : null,
    atlas: (t.exploredCount || 0) < 48 ? {
      id: 'step-atlas', category: 'atlas', stage: '3D Atlas',
      title: weakestRegion ? (isEn ? `Explore ${wReg}` : `Jelajahi ${weakestRegion.region}`) : (isEn ? 'Open 1 new country in Atlas' : 'Buka 1 negara baru di Atlas'),
      detail: weakestRegion
        ? (isEn ? `${weakestRegion.done}/${weakestRegion.total} opened in this region.` : `Kawasan ini baru ${weakestRegion.done}/${weakestRegion.total} dibuka.`)
        : (isEn ? `${t.exploredCount || 0}/48 countries explored.` : `${t.exploredCount || 0}/48 negara sudah dibuka.`),
      actionLabel: isEn ? 'View' : 'Lihat', target: 'atlas', region: weakestRegion?.region || '',
    } : null,
    expedition: (t.deskStamps || 0) < 48 ? {
      id: 'step-desk3d', category: 'expedition', stage: isEn ? '3D Desk' : 'Meja 3D',
      title: isEn ? 'Stamp 1 passport country on 3D Desk' : 'Cetak 1 cap paspor di Meja 3D',
      detail: isEn ? `${t.deskStamps || 0}/48 country stamps collected.` : `${t.deskStamps || 0}/48 stempel negara terkumpul.`,
      actionLabel: isEn ? 'Open' : 'Buka', target: 'expedition',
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
  const isEn = getLocale() === 'en';
  const plan = buildAdaptiveCoachPlan({ telemetry, minutes, countryName, focusMode, weakestRegion });
  const focus = plan[0];
  const cleanGoal = String(goal || '').trim();
  const latestMistake = Array.isArray(learnerState?.catatanSalah) ? learnerState.catatanSalah[0] : '';
  const duePreview = Array.isArray(learnerState?.kartuJatuhTempo) ? learnerState.kartuJatuhTempo.slice(0, 2).join(', ') : '';
  const latestAct = Array.isArray(learnerState?.aktivitasTerbaru) ? learnerState.aktivitasTerbaru[0] : '';
  if (isEn) {
    const prefix = cleanGoal
      ? `Your goal (“${cleanGoal}”) for this ${minutes}-minute session pairs well with your current progress`
      : `Nara local study tip for a ${minutes}-minute session (${telemetry.exploredCount || 0}/48 countries, ${telemetry.completedTopics || 0}/36 topics)`;
    const contextBits = [];
    if (latestMistake) contextBits.push(`Recent mistake note: ${latestMistake}.`);
    else if (latestAct) contextBits.push(`Continuing from your recent activity (${latestAct}).`);
    if (duePreview) contextBits.push(`Due phrases to review first: ${duePreview}.`);
    const nextLine = focus
      ? `Top priority: ${focus.title}. ${focus.detail}`
      : 'All main milestones are complete. Revisit the SRS Deck to keep your recall sharp.';
    return [`${prefix}:`, ...contextBits, nextLine].join(' ');
  }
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
  return [`${prefix}:`, ...contextBits, nextLine].join(' ');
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
  const isEn = getLocale() === 'en';
  if (!filtered.length) return `<li class="na-picker-empty">${isEn ? 'No country found.' : 'Negara tidak ditemukan.'}</li>`;
  return filtered.map(c => {
    const active = c.id === selectedId;
    const cName = isEn ? translateString(c.name || c.id, 'en') : (c.name || c.id);
    const cReg = isEn ? translateString(c.region || c.id, 'en') : (c.region || c.id);
    return `<li><button type="button" role="option" aria-selected="${active}" class="na-picker-opt${active ? ' is-selected' : ''}" data-pick-country="${escapeHtml(c.id)}"><span>${escapeHtml(cName)}</span><small>${active ? (isEn ? 'Active' : 'Aktif') : escapeHtml(cReg)}</small></button></li>`;
  }).join('');
}

export function buildGreetingText({ streak, srsDue, completedSteps, totalSteps }) {
  if (getLocale() === 'en') {
    if (totalSteps > 0 && completedSteps >= totalSteps) return 'All steps for today are complete. Check your trail in the Calendar.';
    if (srsDue > 0) return `${srsDue} phrases are waiting for review today.`;
    if (streak > 0) return `Your ${streak}-day streak is active. Keep it going with one short session.`;
    return 'Auto-ordered from language, quest, and atlas progress.';
  }
  if (totalSteps > 0 && completedSteps >= totalSteps) return 'Semua langkah hari ini tuntas. Cek jejakmu di Kalender.';
  if (srsDue > 0) return `Ada ${srsDue} frasa menunggu diulas hari ini.`;
  if (streak > 0) return `Streak ${streak} harimu sedang jalan. Lanjutkan satu sesi singkat.`;
  return 'Diurutkan otomatis dari progres bahasa, quest, dan atlasmu.';
}

export function formatAdviceLabel(label) {
  const isEn = getLocale() === 'en';
  if (/Saran AI Nara/i.test(label || '')) return isEn ? 'Nara Note' : 'Catatan Nara';
  if (/Rencana Adaptif Lokal/i.test(label || '')) return isEn ? 'Quick guide' : 'Panduan ringkas';
  if (isEn) {
    if (label === 'Catatan Nara') return 'Nara Note';
    if (label === 'Panduan ringkas') return 'Quick guide';
  }
  return label || (isEn ? 'Nara Note' : 'Catatan Nara');
}

export function renderChecklistHtml(steps, manualChecks, autoCats) {
  const isEn = getLocale() === 'en';
  let foundCurrent = false;
  return steps.map((step, idx) => {
    const autoDone = autoCats.has(step.category);
    const done = manualChecks.has(step.id) || autoDone;
    const isCurrent = !done && !foundCurrent;
    if (isCurrent) foundCurrent = true;
    const detailCopy = autoDone
      ? (isEn ? 'Completed today · click to revisit anytime.' : 'Tercatat otomatis hari ini · klik untuk ulangi.')
      : step.detail;
    const stateBadge = done
      ? `<span class="na-step-state is-done">${isEn ? 'Done' : 'Selesai'}</span>`
      : (isCurrent ? `<span class="na-step-state is-current">${isEn ? 'Next' : 'Berikutnya'}</span>` : '');
    const btnLabel = done ? (isEn ? 'Repeat' : 'Ulangi') : getStepCtaLabel(step, { isEn });
    const toggleLabel = done
      ? (isEn ? `Unmark step: ${step.title}` : `Batalkan tanda selesai: ${step.title}`)
      : (isEn ? `Mark done: ${step.title}` : `Tandai selesai: ${step.title}`);
    const toggleTitle = isEn
      ? 'Tick manually when finished · today activity ticks automatically'
      : 'Centang manual jika sudah selesai · aktivitas hari ini otomatis tercentang';
    return `<li class="na-item${done ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}">
      <button type="button" class="na-check nc-check" data-coach-toggle="${escapeHtml(step.id)}" aria-pressed="${done}" title="${escapeHtml(toggleTitle)}" aria-label="${escapeHtml(toggleLabel)}">${done ? SVG_CHECK : idx + 1}</button>
      <div class="na-item-copy">
        <div class="na-item-meta">
          <span class="na-stage-tag">${escapeHtml(step.stage)}</span>
          <span class="nc-step-min">${step.minutes} ${isEn ? 'min' : 'mnt'}</span>
          ${stateBadge}
        </div>
        <div class="na-item-title">
          <strong>${escapeHtml(step.title)}</strong>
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
  const isEn = getLocale() === 'en';
  return historyItems.map(m => m.role === 'user'
    ? `<div class="na-user-msg">${m.hasImage ? `<span class="na-msg-tag">${isEn ? 'Image attachment' : 'Lampiran gambar'}</span>` : ''}${escapeHtml(m.text)}</div>`
    : `<div class="na-prev-reply"><span class="na-reply-src">${escapeHtml(formatAdviceLabel(m.label))}</span><p>${escapeHtml(m.text)}</p></div>`).join('');
}
