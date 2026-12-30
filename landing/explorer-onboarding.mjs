import { getLocale, translateString } from './i18n.mjs';

const PROFILE_STORAGE_PREFIX = 'sapa-asia.explorer-profile.v1.';
const SKIP_STORAGE_PREFIX = 'sapa-asia.explorer-onboarding-skip.v1.';

export const AGE_GROUPS = Object.freeze([
  { id: 'teen', label: '12–17 tahun', sub: 'Pelajar SMP / SMA' },
  { id: 'young-adult', label: '18–24 tahun', sub: 'Mahasiswa / Fresh graduate' },
  { id: 'adult', label: '25–39 tahun', sub: 'Umum / Pekerja' },
  { id: 'senior', label: '40+ tahun', sub: 'Dewasa / Pembelajar sepanjang hayat' },
]);

export const GOAL_OPTIONS = Object.freeze([
  { id: 'contest', label: 'Persiapan Lomba / Sekolah', sub: 'Fokus hafalan SRS, Quest 10 pos & geografi', focus: 'contest', archetype: 'Kandidat Duta Asia', recommendedView: 'quest' },
  { id: 'language', label: 'Belajar Bahasa & Sapaan', sub: 'Fokus 12 bahasa, audio asli & dialog', focus: 'language', archetype: 'Penutur Lintas Aksara', recommendedView: 'desk' },
  { id: 'explore', label: 'Jelajah Budaya & Wisata', sub: 'Fokus Atlas 3D, Pulau Festival & etika lokal', focus: 'explore', archetype: 'Kartografer Budaya', recommendedView: 'atlas' },
  { id: 'balanced', label: 'Rasa Ingin Tahu & Santai', sub: 'Paduan seimbang seluruh 5 tahap ekspedisi', focus: 'balanced', archetype: 'Penjelajah Asia', recommendedView: 'atlas' },
]);

export const LEVEL_OPTIONS = Object.freeze([
  { id: 'beginner', label: 'Baru Mulai', sub: 'Mulai pelan dari peta & sapaan dasar', rankNote: 'Rute Ramah Pemula' },
  { id: 'intermediate', label: 'Sudah Lumayan Tahu', sub: 'Siap masuk dialog budaya & kuis ringan', rankNote: 'Rute Penjelajah Aktif' },
  { id: 'experienced', label: 'Cukup Akrab', sub: 'Langsung tantang Quest 10 pos & SRS', rankNote: 'Rute Ekspedisi Lanjut' },
]);

export const PACE_OPTIONS = Object.freeze([
  { id: '5', minutes: 5, label: '5 menit / hari', sub: 'Ringan · 2 langkah fokus per sesi' },
  { id: '10', minutes: 10, label: '10 menit / hari', sub: 'Rutin · 3 langkah seimbang' },
  { id: '15', minutes: 15, label: '15 menit / hari', sub: 'Mendalam · cocok untuk persiapan lomba' },
]);

export const REGION_OPTIONS = Object.freeze([
  { id: 'Asia Tenggara', label: 'Asia Tenggara', countryId: 'IDN', sub: 'Indonesia, Thailand, Vietnam & sekitar' },
  { id: 'Asia Timur', label: 'Asia Timur', countryId: 'JPN', sub: 'Jepang, Korea Selatan, Tiongkok & sekitar' },
  { id: 'Asia Selatan', label: 'Asia Selatan', countryId: 'IND', sub: 'India, Nepal, Bhutan & sekitar' },
  { id: 'Asia Tengah', label: 'Asia Tengah', countryId: 'UZB', sub: 'Uzbekistan, Kazakhstan & Jalur Sutra' },
  { id: 'Asia Barat', label: 'Asia Barat', countryId: 'SAU', sub: 'Arab Saudi, Turki, Yordania & sekitar' },
]);

const memoryStore = new Map();

function storageRead(key) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ?? (memoryStore.has(key) ? memoryStore.get(key) : null);
  } catch {
    return memoryStore.has(key) ? memoryStore.get(key) : null;
  }
}

function storageWrite(key, value) {
  memoryStore.set(key, value);
  try {
    globalThis.localStorage?.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function storageRemove(key) {
  memoryStore.delete(key);
  try {
    globalThis.localStorage?.removeItem(key);
  } catch {
    // Ignore storage removal errors.
  }
}

function pickById(list, id, fallback) {
  return list.find(item => item.id === id) || fallback;
}

export function deriveExplorerIdentity(rawAnswers = {}) {
  const age = pickById(AGE_GROUPS, rawAnswers.ageGroup, AGE_GROUPS[1]);
  const goal = pickById(GOAL_OPTIONS, rawAnswers.goal, GOAL_OPTIONS[3]);
  const level = pickById(LEVEL_OPTIONS, rawAnswers.level, LEVEL_OPTIONS[0]);
  const pace = PACE_OPTIONS.find(p => p.minutes === Number(rawAnswers.dailyMinutes)) || PACE_OPTIONS[1];
  const region = pickById(REGION_OPTIONS, rawAnswers.startingRegion, REGION_OPTIONS[0]);

  const recommendedView = level.id === 'experienced' && goal.id === 'balanced'
    ? 'quest'
    : level.id === 'beginner' && goal.id === 'contest'
      ? 'desk'
      : goal.recommendedView;

  const recommendedLabel = recommendedView === 'desk'
    ? 'Ruang Bahasa (12 bahasa & SRS)'
    : recommendedView === 'quest'
      ? 'Quest Ekspedisi 10 Pos'
      : `Atlas 3D (${region.label})`;

  return {
    ageGroup: age.id,
    ageLabel: age.label,
    ageRole: age.sub,
    goal: goal.id,
    goalLabel: goal.label,
    focus: goal.focus,
    archetype: goal.archetype,
    level: level.id,
    levelLabel: level.label,
    rankNote: level.rankNote,
    dailyMinutes: pace.minutes,
    paceLabel: pace.label,
    startingRegion: region.id,
    startingCountryId: region.countryId,
    recommendedView,
    recommendedLabel,
  };
}

export function loadExplorerProfile(userId) {
  const key = PROFILE_STORAGE_PREFIX + (userId || 'guest');
  const raw = storageRead(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.goal) return null;
    return {
      ...deriveExplorerIdentity(parsed),
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : '',
    };
  } catch {
    return null;
  }
}

export function saveExplorerProfile(userId, rawAnswers) {
  const profile = {
    ...deriveExplorerIdentity(rawAnswers),
    completedAt: new Date().toISOString(),
  };
  storageWrite(PROFILE_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify(profile));
  storageWrite(SKIP_STORAGE_PREFIX + (userId || 'guest'), 'done');
  return profile;
}

export function clearExplorerProfile(userId) {
  storageRemove(PROFILE_STORAGE_PREFIX + (userId || 'guest'));
  storageRemove(SKIP_STORAGE_PREFIX + (userId || 'guest'));
}

export function hasCompletedExplorerOnboarding(userId) {
  if (loadExplorerProfile(userId)) return true;
  return storageRead(SKIP_STORAGE_PREFIX + (userId || 'guest')) === 'done';
}

export function markExplorerOnboardingSkipped(userId) {
  storageWrite(SKIP_STORAGE_PREFIX + (userId || 'guest'), 'done');
}

export function formatExplorerCoachHint(profile) {
  if (!profile) return '';
  if (getLocale() === 'en') {
    const arch = translateString(profile.archetype, 'en');
    const reg = translateString(profile.startingRegion, 'en');
    if (profile.goal === 'contest') return `As a ${arch}, today’s plan prioritizes SRS and Quest.`;
    if (profile.goal === 'language') return `As a ${arch}, today’s plan focuses on pronunciation and SRS.`;
    if (profile.goal === 'explore') return `As a ${arch}, explore ${reg} culture for your ${profile.dailyMinutes}-min goal.`;
    return `Your daily goal is ${profile.dailyMinutes} min as a ${arch}.`;
  }
  if (profile.goal === 'contest') return `Sebagai ${profile.archetype}, urutan hari ini diprioritaskan ke SRS dan Quest.`;
  if (profile.goal === 'language') return `Sebagai ${profile.archetype}, urutan hari ini fokus pada pengucapan dan SRS.`;
  if (profile.goal === 'explore') return `Sebagai ${profile.archetype}, jelajahi budaya ${profile.startingRegion} sesuai target ${profile.dailyMinutes} mnt.`;
  return `Target harianmu ${profile.dailyMinutes} mnt sebagai ${profile.archetype}.`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

const STEPS = [
  {
    key: 'ageGroup',
    kicker: 'Identitas · 1 dari 5',
    question: 'Berapa rentang usiamu?',
    hint: 'Dipakai hanya untuk menyesuaikan gaya rekomendasi belajar Nara. Tidak perlu tanggal lahir.',
    options: () => AGE_GROUPS.map(o => ({ value: o.id, label: o.label, sub: o.sub })),
  },
  {
    key: 'goal',
    kicker: 'Tujuan · 2 dari 5',
    question: 'Apa yang paling ingin kamu capai di Sapa Asia?',
    hint: 'Jawabanmu otomatis mengatur prioritas langkah harian di Asisten Nara.',
    options: () => GOAL_OPTIONS.map(o => ({ value: o.id, label: o.label, sub: o.sub })),
  },
  {
    key: 'level',
    kicker: 'Pengalaman · 3 dari 5',
    question: 'Seberapa akrab kamu dengan negara-negara Asia?',
    hint: 'Membantu kami memilih titik awal yang paling pas tanpa terlalu mudah atau membingungkan.',
    options: () => LEVEL_OPTIONS.map(o => ({ value: o.id, label: o.label, sub: o.sub })),
  },
  {
    key: 'dailyMinutes',
    kicker: 'Ritme · 4 dari 5',
    question: 'Berapa menit santai per hari untuk belajar?',
    hint: 'Langsung terhubung ke timer dan rencana sesi di Asisten Nara.',
    options: () => PACE_OPTIONS.map(o => ({ value: String(o.minutes), label: o.label, sub: o.sub })),
  },
  {
    key: 'startingRegion',
    kicker: 'Rute Awal · 5 dari 5',
    question: 'Kawasan Asia mana yang paling bikin penasaran?',
    hint: 'Atlas 3D dan target awal Asisten Nara akan diarahkan ke kawasan ini.',
    options: () => REGION_OPTIONS.map(o => ({ value: o.id, label: o.label, sub: o.sub })),
  },
];

function renderOptionStepHtml(stepIndex, answers) {
  const step = STEPS[stepIndex];
  const currentVal = String(answers[step.key] ?? '');
  const progressBars = STEPS.map((_, idx) => `<span class="ob-bar${idx <= stepIndex ? ' is-filled' : ''}"></span>`).join('');
  const optionsHtml = step.options().map(opt => {
    const selected = currentVal === String(opt.value);
    return `
      <button type="button" class="ob-option${selected ? ' is-selected' : ''}" data-ob-value="${escapeHtml(opt.value)}" aria-pressed="${selected}">
        <span class="ob-option-radio" aria-hidden="true"></span>
        <span class="ob-option-copy">
          <strong>${escapeHtml(opt.label)}</strong>
          <small>${escapeHtml(opt.sub)}</small>
        </span>
      </button>`;
  }).join('');

  return `
    <div class="ob-progress" aria-label="Langkah ${stepIndex + 1} dari ${STEPS.length}">${progressBars}</div>
    <header class="ob-head">
      <img class="ob-avatar" src="/landing/media/nara-wave.webp" alt="Nara, pemandu Sapa Asia" width="46" height="46">
      <div class="ob-head-copy">
        <span class="ob-kicker">${escapeHtml(step.kicker)}</span>
        <h2 id="ob-title">${escapeHtml(step.question)}</h2>
        <p class="ob-hint">${escapeHtml(step.hint)}</p>
      </div>
      <button type="button" class="ob-close" id="ob-close" aria-label="Tutup pengaturan profil">&#10005;</button>
    </header>
    <div class="ob-options" role="group" aria-label="${escapeHtml(step.question)}">${optionsHtml}</div>
    <footer class="ob-foot">
      <div class="ob-foot-left">
        ${stepIndex > 0
          ? `<button type="button" class="ob-btn is-quiet" id="ob-prev">Kembali</button>`
          : `<button type="button" class="ob-link" id="ob-skip">Lewati dulu</button>`}
      </div>
      <button type="button" class="ob-btn is-primary" id="ob-next" ${currentVal ? '' : 'disabled'}>
        ${stepIndex === STEPS.length - 1 ? 'Lihat Identitas' : 'Lanjut'}
      </button>
    </footer>`;
}

function renderSummaryStepHtml(answers, userName) {
  const id = deriveExplorerIdentity(answers);
  const firstName = String(userName || 'Penjelajah').trim().split(/\s+/)[0] || 'Penjelajah';
  return `
    <div class="ob-progress" aria-label="Profil selesai">
      ${STEPS.map(() => '<span class="ob-bar is-filled"></span>').join('')}
    </div>
    <header class="ob-head">
      <img class="ob-avatar" src="/landing/media/nara-stamp.webp" alt="Nara" width="46" height="46">
      <div class="ob-head-copy">
        <span class="ob-kicker">Identitas Penjelajah Siap</span>
        <h2 id="ob-title">Salam kenal, ${escapeHtml(firstName)}</h2>
        <p class="ob-hint">Preferensi ini tersimpan ke Paspor Saya &amp; Asisten Nara. Kamu bisa mengubahnya kapan saja.</p>
      </div>
      <button type="button" class="ob-close" id="ob-close" aria-label="Tutup">&#10005;</button>
    </header>
    <section class="ob-identity-card" aria-label="Kartu Identitas Penjelajah">
      <div class="ob-identity-top">
        <div>
          <span class="ob-identity-label">Gelar Ekspedisi</span>
          <strong class="ob-identity-title">${escapeHtml(id.archetype)}</strong>
        </div>
        <span class="ob-identity-chip">${escapeHtml(id.rankNote)}</span>
      </div>
      <dl class="ob-identity-grid">
        <div><dt>Rentang usia</dt><dd>${escapeHtml(id.ageLabel)}</dd></div>
        <div><dt>Tujuan utama</dt><dd>${escapeHtml(id.goalLabel)}</dd></div>
        <div><dt>Target harian</dt><dd>${escapeHtml(id.paceLabel)}</dd></div>
        <div><dt>Kawasan awal</dt><dd>${escapeHtml(id.startingRegion)}</dd></div>
      </dl>
      <p class="ob-identity-next">Rekomendasi awal: <strong>${escapeHtml(id.recommendedLabel)}</strong></p>
    </section>
    <footer class="ob-foot ob-foot--summary">
      <button type="button" class="ob-btn is-quiet" id="ob-prev">Ubah jawaban</button>
      <div class="ob-summary-actions">
        <button type="button" class="ob-btn is-secondary" id="ob-enter-direct">Langsung Masuk</button>
        <button type="button" class="ob-btn is-primary" id="ob-start-guide">Simpan &amp; Panduan Nara</button>
      </div>
    </footer>`;
}

let activeBackdrop = null;

export function closeExplorerOnboarding() {
  if (!activeBackdrop) return;
  activeBackdrop.cleanup?.();
  activeBackdrop.remove();
  activeBackdrop = null;
}

export function openExplorerOnboarding({ userId, userName, initialProfile, onComplete, onSkip } = {}) {
  if (activeBackdrop) return true;
  const triggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const seed = initialProfile || {};
  const answers = {
    ageGroup: seed.ageGroup || '',
    goal: seed.goal || '',
    level: seed.level || '',
    dailyMinutes: seed.dailyMinutes ? String(seed.dailyMinutes) : '',
    startingRegion: seed.startingRegion || '',
  };
  let stepIndex = 0;

  const backdrop = document.createElement('div');
  backdrop.className = 'ob-backdrop';
  backdrop.id = 'explorer-onboarding-modal';

  const card = document.createElement('div');
  card.className = 'ob-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'ob-title');
  card.tabIndex = -1;
  backdrop.appendChild(card);

  const finishClose = (skip = false) => {
    closeExplorerOnboarding();
    if (skip) {
      markExplorerOnboardingSkipped(userId);
      onSkip?.();
    }
    if (triggerEl?.focus) {
      try { triggerEl.focus({ preventScroll: true }); } catch { /* detached */ }
    }
  };

  const onKeydown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      finishClose(true);
    }
  };

  const render = () => {
    const isSummary = stepIndex >= STEPS.length;
    card.innerHTML = isSummary ? renderSummaryStepHtml(answers, userName) : renderOptionStepHtml(stepIndex, answers);

    card.querySelector('#ob-close')?.addEventListener('click', () => finishClose(true));
    card.querySelector('#ob-skip')?.addEventListener('click', () => finishClose(true));
    card.querySelector('#ob-prev')?.addEventListener('click', () => {
      stepIndex = Math.max(0, stepIndex - 1);
      render();
    });

    if (!isSummary) {
      const step = STEPS[stepIndex];
      const nextBtn = card.querySelector('#ob-next');
      card.querySelectorAll('[data-ob-value]').forEach(btn => {
        btn.addEventListener('click', () => {
          answers[step.key] = btn.dataset.obValue || '';
          card.querySelectorAll('[data-ob-value]').forEach(other => {
            const on = other === btn;
            other.classList.toggle('is-selected', on);
            other.setAttribute('aria-pressed', String(on));
          });
          if (nextBtn) nextBtn.disabled = false;
        });
      });
      nextBtn?.addEventListener('click', () => {
        if (!answers[step.key]) return;
        stepIndex += 1;
        render();
      });
    } else {
      const commit = startGuide => {
        const profile = saveExplorerProfile(userId, answers);
        finishClose(false);
        onComplete?.({ profile, startGuide });
      };
      card.querySelector('#ob-enter-direct')?.addEventListener('click', () => commit(false));
      card.querySelector('#ob-start-guide')?.addEventListener('click', () => commit(true));
    }
  };

  backdrop.addEventListener('click', event => {
    if (event.target === backdrop) finishClose(true);
  });
  backdrop.cleanup = () => document.removeEventListener('keydown', onKeydown);
  document.addEventListener('keydown', onKeydown);
  document.body.appendChild(backdrop);
  activeBackdrop = backdrop;
  render();
  card.focus({ preventScroll: true });
  return true;
}
