import {
  getCurrentUser,
  getGoogleClientId,
  loadGoogleIdentityScript,
  login,
  loginWithGoogleCredential,
  logout,
  register,
  safeNextUrl,
} from './auth.mjs';
import { isMobileDevice } from './mobile-guard.mjs';

const loginCopy = {
  eyebrow: 'Gerbang Ekspedisi',
  heading: 'Tunjukkan paspormu',
  copy: 'Masuk ke Meja Ekspedisi 3D untuk melanjutkan dialog bersama Nara dan menyimpan stempel Paspor Asia.',
  cueTitle: 'Nara menunggu di meja kerja',
  cueHint: 'Klik stempel kayu 3D di atas meja atau masuk di samping.',
  cardTitle: 'Masuk',
  cardSub: 'Masuk dengan Google atau email untuk membuka Meja 3D.',
};

const registerStepCopy = [
  {
    eyebrow: 'Langkah 01 · Identitas',
    heading: 'Buka halaman pertamamu',
    copy: 'Tulis nama panggilanmu di halaman pertama Jurnal Ekspedisi bersama Nara.',
    cueTitle: 'Jurnal Ekspedisi terbuka untukmu',
    cueHint: 'Pensil siap menulis nama penjelajah barumu.',
    cardTitle: 'Daftar akun',
    cardSub: 'Mulai dengan mengenalkan dirimu, cukup 3 langkah singkat.',
  },
  {
    eyebrow: 'Langkah 02 · Rute Akun',
    heading: 'Tentukan titik awalmu',
    copy: 'Gunakan email aktif supaya catatan frasa, progres, dan rute 3D tersimpan aman.',
    cueTitle: 'Peta Misi siap dipetakan',
    cueHint: 'Satu langkah lagi sebelum mengunci Paspor Asiamu.',
    cardTitle: 'Daftar akun',
    cardSub: 'Simpan progres dan koleksi stempelmu ke alamat email.',
  },
  {
    eyebrow: 'Langkah 03 · Kunci Paspor',
    heading: 'Siap mengecap Paspormu',
    copy: 'Tambahkan kata sandi untuk melindungi akun, lalu stempel kayu 3D akan membuka Meja Ekspedisi.',
    cueTitle: 'Paspor & stempel kayu 3D siap',
    cueHint: 'Tekan tombol di samping untuk mengecap Paspormu.',
    cardTitle: 'Daftar akun',
    cardSub: 'Langkah terakhir sebelum masuk ke Dashboard 3D.',
  },
];

function getCameraForState(mode, regStep) {
  const isMobile = window.innerWidth <= 900;
  if (mode === 'register') {
    if (regStep === 0) {
      return isMobile
        ? { pos: [-2.85, 6.4, 6.2], look: [-3.05, 0.12, 0.55] }
        : { pos: [-1.15, 5.65, 4.9], look: [-1.95, 0.12, -0.75] };
    }
    if (regStep === 1) {
      return isMobile
        ? { pos: [0.18, 6.2, 6.1], look: [0.18, 0.14, 0.5] }
        : { pos: [1.6, 5.3, 4.95], look: [1.15, 0.14, -0.62] };
    }
    return isMobile
      ? { pos: [3.85, 6.2, 6.1], look: [3.85, 0.18, 0.45] }
      : { pos: [5.45, 5.35, 4.95], look: [4.85, 0.16, -0.56] };
  }
  return isMobile
    ? { pos: [3.85, 6.2, 6.1], look: [3.85, 0.18, 0.45] }
    : { pos: [5.45, 5.35, 4.95], look: [4.85, 0.16, -0.56] };
}

function getActivityForState(mode, regStep) {
  if (mode !== 'register') return 'passport';
  if (regStep === 0) return 'journal';
  if (regStep === 1) return 'mission';
  return 'passport';
}

function mountAuthDesk(getState, onSelectMode, signal) {
  const stage = document.getElementById('auth-desk-stage');
  const canvas = document.getElementById('auth-desk-canvas');
  if (!stage || !canvas) return { sync() {}, stamp() {} };

  if (isMobileDevice()) {
    canvas.remove();
    const poster = document.getElementById('auth-desk-poster');
    if (poster) poster.remove();
    stage.dataset.deskRender = 'disabled-mobile';
    document.querySelector('.auth-desk-cue')?.setAttribute('hidden', '');
    return { sync() {}, stamp() {} };
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let view = null;
  let rafId = 0;
  let lastTick = 0;
  let pointerAim = { x: 0, y: 0 };
  let hovered = null;
  let disposed = false;

  function sync() {
    if (!view || disposed) return;
    const { mode, regStep } = getState();
    view.setTargets({
      activity: getActivityForState(mode, regStep),
      missionStep: regStep === 1 ? 1.2 : 0.4,
      overview: false,
      hover: hovered,
      pointerAim,
      customCamera: getCameraForState(mode, regStep),
    });
    ensureLoop();
  }

  function tick(now) {
    rafId = 0;
    if (!view || disposed || document.hidden) return;
    const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 0.016;
    lastTick = now;
    const keepGoing = view.step(dt, motion.matches, now / 1000);
    stage.dataset.deskRender = 'ready';
    if (keepGoing && !disposed) rafId = requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (!view || disposed || rafId || document.hidden) return;
    lastTick = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stamp() {
    if (!view || disposed) return;
    view.triggerStamp?.();
    ensureLoop();
  }

  import('./expedition-table.mjs')
    .then(({ createExpeditionView }) => createExpeditionView(stage, canvas, { cinema: true }))
    .then(mounted => {
      if (signal.aborted || disposed) {
        mounted.dispose();
        return;
      }
      view = mounted;
      view.resize();
      sync();
    })
    .catch(() => {
      stage.dataset.deskRender = 'poster';
    });

  window.addEventListener('resize', () => {
    if (!view || disposed) return;
    view.resize();
    sync();
  }, { passive: true, signal });

  window.addEventListener('pointermove', event => {
    if (!view || disposed || event.pointerType === 'touch') return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    pointerAim = {
      x: (event.clientX / w) * 2 - 1,
      y: (event.clientY / h) * 2 - 1,
    };
    const overCard = event.target?.closest?.('.auth-card, .auth-home-link');
    if (overCard) {
      hovered = null;
      canvas.style.cursor = '';
    } else {
      const hit = view.pickObject(event.clientX, event.clientY);
      hovered = hit;
      canvas.style.cursor = hit ? 'pointer' : '';
    }
    sync();
  }, { passive: true, signal });

  window.addEventListener('click', event => {
    if (!view || disposed) return;
    if (event.target?.closest?.('.auth-card, .auth-home-link, a, button, input')) return;
    const hit = view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    const { mode } = getState();
    if (hit === 'stamp' || hit === 'passport') {
      if (mode !== 'login') onSelectMode('login');
      stamp();
    } else if (hit === 'journal') {
      if (mode !== 'register') onSelectMode('register');
    }
  }, { signal });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden && view) {
      ensureLoop();
    }
  }, { signal });

  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    view?.dispose();
    view = null;
  }, { signal });

  return { sync, stamp };
}

function mountAuthPage() {
  const params = new URLSearchParams(location.search);
  const nextUrl = safeNextUrl(params.get('next'), '/dashboard');

  if (params.get('logout') === '1') {
    logout();
    const cleaned = new URL(location.href);
    cleaned.searchParams.delete('logout');
    history.replaceState(history.state, '', cleaned);
  }

  if (getCurrentUser()) {
    location.replace(nextUrl);
    return;
  }

  const controller = new AbortController();
  const { signal } = controller;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const authCard = document.querySelector('.auth-card');
  const cardHead = document.getElementById('auth-card-head');
  const cardTitleEl = document.getElementById('auth-card-title');
  const cardSubEl = document.getElementById('auth-card-sub');
  const introTop = document.querySelector('.auth-intro-top');
  const oauthWrap = document.getElementById('auth-oauth-wrap');
  const panelsWrap = document.getElementById('auth-panels');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  const switchPrompt = document.getElementById('auth-switch-prompt');
  const switchBtn = document.getElementById('auth-switch-btn');
  const notice = document.getElementById('auth-notice');
  const googleSlot = document.getElementById('google-btn-slot');
  const googleFallbackBtn = document.getElementById('google-fallback-btn');
  const googleBtnLabel = document.getElementById('google-btn-label');
  const googleSetupPanel = document.getElementById('google-setup-panel');
  const googleOriginCode = document.getElementById('google-origin-code');
  const eyebrowEl = document.getElementById('auth-eyebrow');
  const headingEl = document.getElementById('auth-heading');
  const copyEl = document.getElementById('auth-copy');
  const cueTitleEl = document.getElementById('auth-cue-title');
  const cueHintEl = document.getElementById('auth-cue-hint');

  // Register stepper elements
  const regStepsWrap = document.getElementById('reg-steps-wrap');
  const regStepEls = [...document.querySelectorAll('[data-reg-step]')];
  const regBars = [...document.querySelectorAll('[data-step-bar]')];
  const regStepLabel = document.getElementById('reg-step-label');
  const regNameInput = document.getElementById('reg-name');
  const regEmailInput = document.getElementById('reg-email');
  const regPassInput = document.getElementById('reg-password');
  const regEmailQuestion = document.getElementById('reg-email-question');
  const regSummaryPill = document.getElementById('reg-summary-pill');
  const regNext1 = document.getElementById('reg-next-1');
  const regBack2 = document.getElementById('reg-back-2');
  const regNext2 = document.getElementById('reg-next-2');
  const regBack3 = document.getElementById('reg-back-3');

  let currentMode = params.get('mode') === 'daftar' ? 'register' : 'login';
  let regStep = 0; // 0 = name, 1 = email, 2 = password
  let navigating = false;
  let swapTimer = 0;

  if (googleOriginCode && location.origin && location.origin !== 'null') {
    googleOriginCode.textContent = location.origin;
  }

  function showNotice(message, tone = 'error') {
    if (!notice) return;
    notice.textContent = message;
    notice.dataset.tone = tone;
    notice.hidden = !message;
  }

  const desk = mountAuthDesk(() => ({ mode: currentMode, regStep }), mode => switchTab(mode), signal);

  function syncHeights() {
    let regWrapTarget = 0;
    if (regStepsWrap) {
      const activeStep = regStepEls[regStep];
      if (activeStep) {
        regWrapTarget = activeStep.offsetHeight + 12;
        regStepsWrap.style.height = regWrapTarget + 'px';
      }
    }
    if (panelsWrap) {
      if (currentMode === 'register' && panelRegister) {
        const progressEl = panelRegister.querySelector('.reg-progress');
        const progressH = progressEl ? progressEl.offsetHeight : 0;
        // 11px form grid gap + progress bar + active step height + 8px panelsWrap padding
        panelsWrap.style.height = (progressH + 11 + regWrapTarget + 10) + 'px';
      } else if (panelLogin) {
        panelsWrap.style.height = (panelLogin.offsetHeight + 10) + 'px';
      }
    }
  }

  function activeCopy() {
    if (currentMode === 'register') return registerStepCopy[regStep] ?? registerStepCopy[0];
    return loginCopy;
  }

  function applyCopy(text) {
    if (eyebrowEl) eyebrowEl.textContent = text.eyebrow;
    if (headingEl) headingEl.textContent = text.heading;
    if (copyEl) copyEl.textContent = text.copy;
    if (cueTitleEl) cueTitleEl.textContent = text.cueTitle;
    if (cueHintEl) cueHintEl.textContent = text.cueHint;
    if (cardTitleEl) cardTitleEl.textContent = text.cardTitle;
    if (cardSubEl) cardSubEl.textContent = text.cardSub;
  }

  function swapCopySmooth(animate = true) {
    const text = activeCopy();
    if (animate && !motion.matches) {
      window.clearTimeout(swapTimer);
      if (introTop) introTop.dataset.swapping = 'true';
      if (cardHead) cardHead.dataset.swapping = 'true';
      swapTimer = window.setTimeout(() => {
        applyCopy(text);
        if (introTop) introTop.dataset.swapping = 'false';
        if (cardHead) cardHead.dataset.swapping = 'false';
      }, 145);
    } else {
      applyCopy(text);
    }
  }

  function syncExtrasVisibility() {
    const hideExtras = currentMode === 'register' && regStep > 0;
    if (oauthWrap) oauthWrap.hidden = hideExtras;
  }

  function setRegisterStep(nextStep, { focusInput = true, animate = true } = {}) {
    const clamped = Math.max(0, Math.min(2, nextStep));
    const changed = clamped !== regStep;
    regStep = clamped;

    for (const el of regStepEls) {
      const idx = Number(el.dataset.regStep);
      const isCurrent = idx === regStep;
      el.dataset.state = isCurrent ? 'active' : (idx < regStep ? 'inactive-left' : 'inactive-right');
      el.setAttribute('aria-hidden', String(!isCurrent));
      el.inert = !isCurrent;
    }

    for (const bar of regBars) {
      bar.dataset.filled = String(Number(bar.dataset.stepBar) <= regStep);
    }
    if (regStepLabel) regStepLabel.textContent = `Langkah ${regStep + 1} dari 3`;

    const cleanName = (regNameInput?.value || '').trim();
    const cleanEmail = (regEmailInput?.value || '').trim();
    if (regEmailQuestion) {
      regEmailQuestion.textContent = cleanName
        ? `Halo, ${cleanName}! Ke mana catatan ekspedisimu disimpan?`
        : 'Ke mana catatan ekspedisimu disimpan?';
    }
    if (regSummaryPill) {
      regSummaryPill.textContent = [cleanName, cleanEmail].filter(Boolean).join(' · ');
      regSummaryPill.hidden = !cleanName && !cleanEmail;
    }

    syncExtrasVisibility();
    showNotice('');
    syncHeights();
    if (changed) swapCopySmooth(animate);
    desk.sync();

    if (focusInput && currentMode === 'register') {
      const target = regStep === 0 ? regNameInput : (regStep === 1 ? regEmailInput : regPassInput);
      window.setTimeout(() => target?.focus({ preventScroll: true }), animate && !motion.matches ? 200 : 0);
    }
  }

  function switchTab(mode, { focusInput = true, animate = true } = {}) {
    const nextMode = mode === 'register' ? 'register' : 'login';
    const changed = nextMode !== currentMode;
    currentMode = nextMode;
    const isLogin = currentMode === 'login';
    if (!isLogin) regStep = 0;

    if (authCard) authCard.dataset.mode = currentMode;

    if (panelLogin && panelRegister) {
      panelLogin.dataset.state = isLogin ? 'active' : 'inactive-left';
      panelRegister.dataset.state = isLogin ? 'inactive-right' : 'active';
      panelLogin.setAttribute('aria-hidden', String(!isLogin));
      panelRegister.setAttribute('aria-hidden', String(isLogin));
      panelLogin.inert = !isLogin;
      panelRegister.inert = isLogin;
    }

    if (switchPrompt) switchPrompt.textContent = isLogin ? 'Belum punya akun?' : 'Sudah punya akun?';
    if (switchBtn) switchBtn.textContent = isLogin ? 'Daftar sekarang →' : 'Masuk →';

    if (!isLogin) {
      setRegisterStep(0, { focusInput: false, animate: false });
    } else {
      syncExtrasVisibility();
    }

    syncHeights();
    if (changed || !animate) swapCopySmooth(animate && changed);

    showNotice('');
    desk.sync();
    if (focusInput) {
      window.setTimeout(() => {
        const targetInput = isLogin ? document.getElementById('login-email') : regNameInput;
        targetInput?.focus({ preventScroll: true });
      }, animate && !motion.matches ? 200 : 0);
    }
  }

  function validateStep1() {
    const cleanName = (regNameInput?.value || '').trim();
    if (cleanName.length < 2) {
      showNotice('Masukkan nama panggilan minimal 2 karakter.', 'error');
      regNameInput?.focus();
      return false;
    }
    return true;
  }

  function validateStep2() {
    const cleanEmail = (regEmailInput?.value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showNotice('Masukkan alamat email yang valid.', 'error');
      regEmailInput?.focus();
      return false;
    }
    return true;
  }

  function enterDashboard() {
    if (navigating) return;
    navigating = true;
    showNotice('Paspor tercap · Membuka Meja Ekspedisi…', 'success');
    if (currentMode !== 'login' || regStep !== 2) {
      regStep = 2;
      desk.sync();
    }
    desk.stamp();
    const delay = motion.matches ? 40 : 560;
    window.setTimeout(() => {
      location.href = nextUrl;
    }, delay);
  }

  regNext1?.addEventListener('click', () => {
    if (validateStep1()) setRegisterStep(1);
  }, { signal });
  regBack2?.addEventListener('click', () => setRegisterStep(0), { signal });
  regNext2?.addEventListener('click', () => {
    if (validateStep2()) setRegisterStep(2);
  }, { signal });
  regBack3?.addEventListener('click', () => setRegisterStep(1), { signal });

  regNameInput?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (validateStep1()) setRegisterStep(1);
    }
  }, { signal });
  regEmailInput?.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (validateStep2()) setRegisterStep(2);
    }
  }, { signal });

  switchTab(currentMode, { focusInput: false, animate: false });
  window.addEventListener('resize', syncHeights, { passive: true, signal });
  if (document.fonts?.ready) {
    document.fonts.ready.then(syncHeights);
  }

  async function initGoogleSignIn() {
    const clientId = getGoogleClientId();
    if (!clientId) {
      googleFallbackBtn?.addEventListener('click', () => {
        if (googleSetupPanel) {
          const willShow = googleSetupPanel.hidden;
          googleSetupPanel.hidden = !willShow;
          if (willShow) {
            showNotice('Google Client ID belum diisi. Ikuti 3 langkah singkat di bawah untuk mengaktifkan Login Google.', 'info');
          }
        }
      }, { signal });
      return;
    }

    if (googleBtnLabel) googleBtnLabel.textContent = 'Memuat Google Sign-In…';
    if (googleFallbackBtn) googleFallbackBtn.disabled = true;

    try {
      const google = await loadGoogleIdentityScript();
      google.accounts.id.initialize({
        client_id: clientId,
        ux_mode: 'popup',
        auto_select: false,
        callback: response => {
          const result = loginWithGoogleCredential(response?.credential);
          if (!result.ok) {
            showNotice(result.error, 'error');
            return;
          }
          enterDashboard();
        },
      });

      if (googleSlot) {
        googleSlot.hidden = false;
        googleSlot.replaceChildren();
        const width = Math.min(360, Math.max(240, Math.round(googleSlot.parentElement?.clientWidth || 320)));
        google.accounts.id.renderButton(googleSlot, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          locale: 'id',
          width,
        });
      }
      if (googleFallbackBtn) googleFallbackBtn.hidden = true;
      if (googleSetupPanel) googleSetupPanel.hidden = true;
    } catch (error) {
      if (googleFallbackBtn) {
        googleFallbackBtn.disabled = false;
        googleFallbackBtn.hidden = false;
      }
      if (googleBtnLabel) googleBtnLabel.textContent = 'Coba ulang Google Sign-In';
      showNotice(error instanceof Error ? error.message : 'Gagal memuat Google Sign-In.', 'error');
      googleFallbackBtn?.addEventListener('click', () => {
        initGoogleSignIn();
      }, { once: true, signal });
    }
  }

  initGoogleSignIn();

  switchBtn?.addEventListener('click', () => switchTab(currentMode === 'login' ? 'register' : 'login'), { signal });

  panelLogin?.addEventListener('submit', async event => {
    event.preventDefault();
    const formData = new FormData(panelLogin);
    const result = await login({
      email: formData.get('email'),
      password: formData.get('password'),
    });
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    enterDashboard();
  }, { signal });

  // Auto-trim accidental leading/trailing spaces or tabs when pasting email/password from tables or chat
  for (const input of document.querySelectorAll('#login-email, #reg-email')) {
    input.addEventListener('paste', event => {
      const raw = event.clipboardData?.getData('text');
      if (typeof raw !== 'string') return;
      const cleaned = raw.replace(/\s+/g, '');
      if (cleaned !== raw) {
        event.preventDefault();
        input.value = cleaned;
      }
    }, { signal });
    input.addEventListener('blur', () => {
      const cleaned = input.value.replace(/\s+/g, '');
      if (cleaned !== input.value) input.value = cleaned;
    }, { signal });
  }
  for (const input of document.querySelectorAll('#login-password, #reg-password')) {
    input.addEventListener('paste', event => {
      const raw = event.clipboardData?.getData('text');
      if (typeof raw !== 'string') return;
      const cleaned = raw.trim();
      if (cleaned !== raw) {
        event.preventDefault();
        input.value = cleaned;
      }
    }, { signal });
  }

  panelRegister?.addEventListener('submit', async event => {
    event.preventDefault();
    if (regStep === 0) {
      if (validateStep1()) setRegisterStep(1);
      return;
    }
    if (regStep === 1) {
      if (validateStep2()) setRegisterStep(2);
      return;
    }
    const result = await register({
      name: regNameInput?.value,
      email: regEmailInput?.value,
      password: regPassInput?.value,
    });
    if (!result.ok) {
      if (/email/i.test(result.error)) setRegisterStep(1, { focusInput: true });
      showNotice(result.error, 'error');
      return;
    }
    enterDashboard();
  }, { signal });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAuthPage, { once: true });
} else {
  mountAuthPage();
}
