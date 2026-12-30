import {
  evaluatePasswordStrength,
  fetchAuthChallenge,
  getCurrentUser,
  getGoogleClientId,
  loadGoogleIdentityScript,
  loginWithGoogleCredential,
  safeNextUrl,
  serverForgotPassword,
  serverGoogleLogin,
  serverLogin,
  serverLogout,
  serverRegister,
  serverResendOtp,
  serverResetPassword,
  serverVerifyEmail,
  serverVerifySession,
} from './auth.mjs';
import { isMobileDevice } from './mobile-guard.mjs';
import { getLocale, onLocaleChange } from './i18n.mjs';

const loginCopy = {
  eyebrow: 'Gerbang Ekspedisi',
  heading: 'Tunjukkan paspormu',
  copy: 'Masuk ke Dashboard Sapa Asia untuk membuka Atlas 3D, 12 bahasa, Quest 10-Pos, dan menyimpan stempel Paspor Asia.',
  cueTitle: 'Nara menunggu di meja kerja',
  cueHint: 'Klik stempel kayu 3D di atas meja atau masuk di samping.',
  cardTitle: 'Masuk',
  cardSub: 'Masuk dengan Google atau email untuk melanjutkan ekspedisimu.',
};

const resetCopy = [
  {
    eyebrow: 'Pemulihan Akun',
    heading: 'Pulihkan akses paspormu',
    copy: 'Kirim kode verifikasi 6 digit ke Gmail terdaftar untuk mengatur ulang kata sandi dengan aman.',
    cueTitle: 'Semua sesi lama akan dicabut',
    cueHint: 'Demi keamanan, setelah reset kamu perlu masuk ulang di perangkat lain.',
    cardTitle: 'Lupa kata sandi',
    cardSub: 'Kami tidak membocorkan apakah suatu email terdaftar.',
  },
  {
    eyebrow: 'Verifikasi Reset',
    heading: 'Buat kata sandi baru',
    copy: 'Masukkan kode 6 digit dari emailmu dan pilih kata sandi kuat yang berbeda dari sebelumnya.',
    cueTitle: 'Kode sekali pakai · 10 menit',
    cueHint: 'Setelah tersimpan, semua sesi aktif lama otomatis keluar.',
    cardTitle: 'Atur ulang sandi',
    cardSub: 'Minimal 8 karakter dengan kombinasi huruf dan angka.',
  },
];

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
    heading: 'Kunci akun dengan kuat',
    copy: 'Gunakan minimal 8 karakter kombinasi huruf & angka agar akunmu kebal dari tebakan bot.',
    cueTitle: 'Paspor & stempel kayu 3D siap',
    cueHint: 'Setelah ini, masukkan kode verifikasi Gmail 6 digit.',
    cardTitle: 'Daftar akun',
    cardSub: 'Satu langkah terakhir: verifikasi alamat Gmail.',
  },
  {
    eyebrow: 'Langkah 04 · Verifikasi Gmail',
    heading: 'Konfirmasi emailmu',
    copy: 'Masukkan kode verifikasi 6 digit untuk mengaktifkan akun dan mencetak stempel Paspor Asia.',
    cueTitle: 'Stempel menunggu konfirmasi email',
    cueHint: 'Kode hanya berlaku 10 menit dan sekali pakai.',
    cardTitle: 'Verifikasi OTP',
    cardSub: 'Lindungi akun dari spam & pendaftaran bot.',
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
      : { pos: [6.85, 5.55, 5.45], look: [6.15, 0.16, -0.45] };
  }
  return isMobile
    ? { pos: [3.85, 6.2, 6.1], look: [3.85, 0.18, 0.45] }
    : { pos: [6.85, 5.55, 5.45], look: [6.15, 0.16, -0.45] };
}

function getActivityForState(mode, regStep) {
  if (mode !== 'register') return 'passport';
  if (regStep === 0) return 'journal';
  if (regStep === 1) return 'mission';
  return 'passport';
}

function bindAuthDeskEvents({ canvas, getView, isDisposed, getState, onSelectMode, onAim, onHover, sync, stamp, ensureLoop, onHide, onDispose, signal }) {
  window.addEventListener('resize', () => {
    const view = getView();
    if (!view || isDisposed()) return;
    view.resize();
    sync();
  }, { passive: true, signal });

  window.addEventListener('pointermove', event => {
    const view = getView();
    if (!view || isDisposed() || event.pointerType === 'touch') return;
    onAim({ x: (event.clientX / (window.innerWidth || 1)) * 2 - 1, y: (event.clientY / (window.innerHeight || 1)) * 2 - 1 });
    const overCard = event.target?.closest?.('.auth-card, .auth-home-link');
    const hit = overCard ? null : view.pickObject(event.clientX, event.clientY);
    onHover(hit);
    canvas.style.cursor = hit ? 'pointer' : '';
    sync();
  }, { passive: true, signal });

  window.addEventListener('click', event => {
    const view = getView();
    if (!view || isDisposed() || event.target?.closest?.('.auth-card, .auth-home-link, a, button, input')) return;
    const hit = view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    const { mode } = getState();
    if (hit === 'stamp' || hit === 'passport') {
      if (mode !== 'login') onSelectMode('login');
      stamp();
    } else if (hit === 'journal' && mode !== 'register') {
      onSelectMode('register');
    }
  }, { signal });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) onHide();
    else if (getView()) ensureLoop();
  }, { signal });

  window.addEventListener('pagehide', event => {
    if (!event.persisted) onDispose();
  }, { signal });
}

const AUTH_INITIAL_THEME = {
  mode: 'asia',
  explorerName: 'SAPA ASIA',
  visitedIds: ['IDN', 'THA', 'JPN', 'KOR', 'VNM', 'IND', 'SAU', 'TUR'],
  conqueredIds: ['IDN', 'JPN', 'THA'],
  visitedCount: 48,
  conqueredCount: 48,
  totalStamps: 48,
  isStamped: true,
};

function mountAuthDesk(getState, onSelectMode, signal) {
  const stage = document.getElementById('auth-desk-stage');
  const canvas = document.getElementById('auth-desk-canvas');
  if (!stage || !canvas) return null;
  if (isMobileDevice()) {
    canvas.remove();
    document.getElementById('auth-desk-poster')?.remove();
    stage.dataset.deskRender = 'disabled-mobile';
    document.querySelector('.auth-desk-cue')?.setAttribute('hidden', '');
    return null;
  }
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const st = { view: null, rafId: 0, lastTick: 0, pointerAim: { x: 0, y: 0 }, hovered: null, disposed: false };
  const tick = now => {
    st.rafId = 0;
    if (!st.view || st.disposed || document.hidden) return;
    const dt = st.lastTick ? Math.min(0.05, (now - st.lastTick) / 1000) : 0.016;
    st.lastTick = now;
    const keepGoing = st.view.step(dt, motion.matches, now / 1000);
    stage.dataset.deskRender = 'ready';
    if (keepGoing && !st.disposed) st.rafId = requestAnimationFrame(tick);
  };
  const ensureLoop = () => { if (st.view && !st.disposed && !st.rafId && !document.hidden) { st.lastTick = performance.now(); st.rafId = requestAnimationFrame(tick); } };
  const sync = (immediate = false) => {
    if (!st.view || st.disposed) return;
    const { mode, regStep } = getState();
    st.view.setTargets({ activity: getActivityForState(mode, regStep), missionStep: regStep === 1 ? 1.2 : 0.4, overview: false, hover: st.hovered, pointerAim: st.pointerAim, customCamera: getCameraForState(mode, regStep), immediate });
    ensureLoop();
  };
  const stamp = () => { if (st.view && !st.disposed) { st.view.triggerStamp?.(); ensureLoop(); } };

  import('./expedition-table.mjs')
    .then(({ createExpeditionView }) => createExpeditionView(stage, canvas, { cinema: true, initialTheme: AUTH_INITIAL_THEME }))
    .then(mounted => {
      if (signal.aborted || st.disposed) { mounted.dispose(); return; }
      st.view = mounted; st.view.resize(); sync(true);
    })
    .catch(() => { stage.dataset.deskRender = 'poster'; });

  bindAuthDeskEvents({
    canvas, getView: () => st.view, isDisposed: () => st.disposed, getState, onSelectMode,
    onAim: aim => { st.pointerAim = aim; }, onHover: hit => { st.hovered = hit; }, sync, stamp, ensureLoop,
    onHide: () => { if (st.rafId) { cancelAnimationFrame(st.rafId); st.rafId = 0; } },
    onDispose: () => { st.disposed = true; if (st.rafId) cancelAnimationFrame(st.rafId); st.view?.dispose(); st.view = null; },
    signal,
  });
  return { sync, stamp };
}

function collectAuthPageDom() {
  const byId = id => document.getElementById(id);
  return {
    authCard: document.querySelector('.auth-card'),
    cardHead: byId('auth-card-head'),
    cardTitleEl: byId('auth-card-title'),
    cardSubEl: byId('auth-card-sub'),
    introTop: document.querySelector('.auth-intro-top'),
    oauthWrap: byId('auth-oauth-wrap'),
    panelsWrap: byId('auth-panels'),
    panelLogin: byId('panel-login'),
    panelReset: byId('panel-reset'),
    panelRegister: byId('panel-register'),
    loginForgotBtn: byId('login-forgot-btn'),
    resetWebsite: byId('reset-website'),
    resetStepLabel: byId('reset-step-label'),
    resetBars: [...document.querySelectorAll('[data-reset-bar]')],
    resetStepEls: [...document.querySelectorAll('[data-reset-step]')],
    resetEmailInput: byId('reset-email'),
    resetEmailHint: byId('reset-email-hint'),
    resetOtpInput: byId('reset-otp'),
    resetPassInput: byId('reset-password'),
    resetPwStrength: byId('reset-pw-strength'),
    resetPwStrengthLabel: byId('reset-pw-strength-label'),
    resetCancelBtn: byId('reset-cancel-btn'),
    resetBack1: byId('reset-back-1'),
    resetResendBtn: byId('reset-resend-btn'),
    switchPrompt: byId('auth-switch-prompt'),
    switchBtn: byId('auth-switch-btn'),
    notice: byId('auth-notice'),
    googleSlot: byId('google-btn-slot'),
    googleFallbackBtn: byId('google-fallback-btn'),
    googleBtnLabel: byId('google-btn-label'),
    googleSetupPanel: byId('google-setup-panel'),
    googleOriginCode: byId('google-origin-code'),
    eyebrowEl: byId('auth-eyebrow'),
    headingEl: byId('auth-heading'),
    copyEl: byId('auth-copy'),
    cueTitleEl: byId('auth-cue-title'),
    cueHintEl: byId('auth-cue-hint'),
    regStepsWrap: byId('reg-steps-wrap'),
    regStepEls: [...document.querySelectorAll('[data-reg-step]')],
    regBars: [...document.querySelectorAll('[data-step-bar]')],
    regStepLabel: byId('reg-step-label'),
    regNameInput: byId('reg-name'),
    regEmailInput: byId('reg-email'),
    regEmailHint: byId('reg-email-hint'),
    regPassInput: byId('reg-password'),
    pwStrength: byId('pw-strength'),
    pwStrengthLabel: byId('pw-strength-label'),
    regOtpInput: byId('reg-otp'),
    regOtpHint: byId('reg-otp-hint'),
    regOtpResend: byId('reg-otp-resend'),
    regBack4: byId('reg-back-4'),
    loginWebsite: byId('login-website'),
    loginTotpWrap: byId('login-totp-wrap'),
    loginTotpInput: byId('login-totp'),
    regWebsite: byId('reg-website'),
    regEmailQuestion: byId('reg-email-question'),
    regSummaryPill: byId('reg-summary-pill'),
    regNext1: byId('reg-next-1'),
    regBack2: byId('reg-back-2'),
    regNext2: byId('reg-next-2'),
    regBack3: byId('reg-back-3'),
  };
}

function syncAuthHeightsDom(dom, state) {
  let regWrapTarget = 0;
  if (dom.regStepsWrap) {
    const activeStep = dom.regStepEls[state.regStep];
    if (activeStep) {
      regWrapTarget = activeStep.offsetHeight + 12;
      dom.regStepsWrap.style.height = regWrapTarget + 'px';
    }
  }
  if (!dom.panelsWrap) return;
  dom.panelsWrap.scrollTop = 0;
  if (state.currentMode === 'register' && dom.panelRegister) {
    const progressEl = dom.panelRegister.querySelector('.reg-progress');
    const progressH = progressEl ? progressEl.offsetHeight : 0;
    dom.panelsWrap.style.height = (progressH + 11 + regWrapTarget + 10) + 'px';
  } else if (state.currentMode === 'reset' && dom.panelReset) {
    dom.panelsWrap.style.height = (Math.max(dom.panelReset.offsetHeight, dom.panelReset.scrollHeight) + 14) + 'px';
  } else if (dom.panelLogin) {
    dom.panelsWrap.style.height = (Math.max(dom.panelLogin.offsetHeight, dom.panelLogin.scrollHeight) + 10) + 'px';
  }
}

function applyAuthCopyDom(dom, text) {
  if (dom.eyebrowEl) dom.eyebrowEl.textContent = text.eyebrow;
  if (dom.headingEl) dom.headingEl.textContent = text.heading;
  if (dom.copyEl) dom.copyEl.textContent = text.copy;
  if (dom.cueTitleEl) dom.cueTitleEl.textContent = text.cueTitle;
  if (dom.cueHintEl) dom.cueHintEl.textContent = text.cueHint;
  if (dom.cardTitleEl) dom.cardTitleEl.textContent = text.cardTitle;
  if (dom.cardSubEl) dom.cardSubEl.textContent = text.cardSub;
}

function applyRegisterStepDom(dom, state) {
  for (const el of dom.regStepEls) {
    const idx = Number(el.dataset.regStep);
    const isCurrent = idx === state.regStep;
    el.dataset.state = isCurrent ? 'active' : (idx < state.regStep ? 'inactive-left' : 'inactive-right');
    el.setAttribute('aria-hidden', String(!isCurrent));
    el.inert = !isCurrent;
  }
  for (const bar of dom.regBars) bar.dataset.filled = String(Number(bar.dataset.stepBar) <= state.regStep);
  if (dom.regStepLabel) dom.regStepLabel.textContent = `Langkah ${state.regStep + 1} dari 4`;
  const cleanName = (dom.regNameInput?.value || '').trim();
  const cleanEmail = (dom.regEmailInput?.value || '').trim();
  if (dom.regEmailQuestion) {
    dom.regEmailQuestion.textContent = cleanName ? `Halo, ${cleanName}! Ke mana catatan ekspedisimu disimpan?` : 'Ke mana catatan ekspedisimu disimpan?';
  }
  if (dom.regSummaryPill) {
    dom.regSummaryPill.textContent = [cleanName, cleanEmail].filter(Boolean).join(' · ');
    dom.regSummaryPill.hidden = !cleanName && !cleanEmail;
  }
}

function applyAuthPanelStates(dom, state) {
  const isLogin = state.currentMode === 'login';
  const isRegister = state.currentMode === 'register';
  const isReset = state.currentMode === 'reset';
  if (dom.authCard) dom.authCard.dataset.mode = state.currentMode;
  const panelStates = [
    [dom.panelLogin, isLogin ? 'active' : 'inactive-left', isLogin],
    [dom.panelReset, isReset ? 'active' : (isLogin ? 'inactive-right' : 'inactive-left'), isReset],
    [dom.panelRegister, isRegister ? 'active' : 'inactive-right', isRegister],
  ];
  for (const [el, st, active] of panelStates) {
    if (!el) continue;
    el.dataset.state = st;
    el.setAttribute('aria-hidden', String(!active));
    el.inert = !active;
  }
  if (dom.switchPrompt) {
    dom.switchPrompt.textContent = isLogin ? 'Belum punya akun?' : isReset ? 'Ingat kata sandimu?' : 'Sudah punya akun?';
  }
  if (dom.switchBtn) dom.switchBtn.textContent = isLogin ? 'Daftar sekarang →' : 'Masuk →';
}

function createAuthStepController({ dom, state, motion, desk, showNotice }) {
  const syncHeights = () => syncAuthHeightsDom(dom, state);
  const activeCopy = () => (
    state.currentMode === 'register'
      ? (registerStepCopy[state.regStep] ?? registerStepCopy[0])
      : state.currentMode === 'reset' ? (resetCopy[state.resetStep] ?? resetCopy[0]) : loginCopy
  );
  const syncExtrasVisibility = () => {
    if (dom.oauthWrap) dom.oauthWrap.hidden = state.currentMode === 'reset' || (state.currentMode === 'register' && state.regStep > 0);
  };
  const swapCopySmooth = (animate = true) => {
    const text = activeCopy();
    if (animate && !motion.matches) {
      window.clearTimeout(state.swapTimer);
      if (dom.introTop) dom.introTop.dataset.swapping = 'true';
      if (dom.cardHead) dom.cardHead.dataset.swapping = 'true';
      state.swapTimer = window.setTimeout(() => {
        applyAuthCopyDom(dom, text);
        if (dom.introTop) dom.introTop.dataset.swapping = 'false';
        if (dom.cardHead) dom.cardHead.dataset.swapping = 'false';
      }, 145);
    } else {
      applyAuthCopyDom(dom, text);
    }
  };
  function setRegisterStep(nextStep, { focusInput = true, animate = true } = {}) {
    const clamped = Math.max(0, Math.min(3, nextStep));
    const changed = clamped !== state.regStep;
    state.regStep = clamped;
    applyRegisterStepDom(dom, state); syncExtrasVisibility(); showNotice(''); syncHeights();
    if (changed) swapCopySmooth(animate);
    desk?.sync();
    if (focusInput && state.currentMode === 'register') {
      const target = [dom.regNameInput, dom.regEmailInput, dom.regPassInput, dom.regOtpInput][state.regStep];
      window.setTimeout(() => target?.focus({ preventScroll: true }), animate && !motion.matches ? 200 : 0);
    }
  }
  function setResetStep(nextStep, { focusInput = true, animate = true } = {}) {
    state.resetStep = nextStep === 1 ? 1 : 0;
    dom.resetStepEls.forEach(el => { el.hidden = Number(el.dataset.resetStep) !== state.resetStep; });
    dom.resetBars.forEach(bar => { bar.dataset.filled = String(Number(bar.dataset.resetBar) <= state.resetStep); });
    if (dom.resetStepLabel) dom.resetStepLabel.textContent = `Langkah ${state.resetStep + 1} dari 2`;
    syncExtrasVisibility(); showNotice(''); syncHeights(); requestAnimationFrame(() => syncHeights()); swapCopySmooth(animate);
    if (focusInput && state.currentMode === 'reset') {
      const target = state.resetStep === 0 ? dom.resetEmailInput : dom.resetOtpInput;
      window.setTimeout(() => { syncHeights(); target?.focus({ preventScroll: true }); }, animate && !motion.matches ? 220 : 20);
    }
  }
  function switchTab(mode, { focusInput = true, animate = true } = {}) {
    const nextMode = mode === 'register' ? 'register' : mode === 'reset' ? 'reset' : 'login';
    const changed = nextMode !== state.currentMode;
    state.currentMode = nextMode;
    if (nextMode === 'register') state.regStep = 0;
    if (nextMode === 'reset') state.resetStep = 0;
    applyAuthPanelStates(dom, state);
    if (nextMode === 'register') setRegisterStep(0, { focusInput: false, animate: false });
    else if (nextMode === 'reset') setResetStep(0, { focusInput: false, animate: false });
    else syncExtrasVisibility();
    syncHeights();
    if (changed || !animate) swapCopySmooth(animate && changed);
    showNotice(''); desk?.sync();
    if (focusInput) {
      window.setTimeout(() => {
        (nextMode === 'login' ? document.getElementById('login-email') : nextMode === 'reset' ? dom.resetEmailInput : dom.regNameInput)?.focus({ preventScroll: true });
      }, animate && !motion.matches ? 200 : 0);
    }
  }
  return { syncHeights, setRegisterStep, setResetStep, switchTab };
}

async function initGoogleSignInFlow(dom, { showNotice, enterDashboard, signal }) {
  const clientId = getGoogleClientId();
  if (!clientId) {
    dom.googleFallbackBtn?.addEventListener('click', () => {
      if (!dom.googleSetupPanel) return;
      const willShow = dom.googleSetupPanel.hidden;
      dom.googleSetupPanel.hidden = !willShow;
      if (willShow) showNotice('Google Client ID belum diisi. Ikuti 3 langkah singkat di bawah untuk mengaktifkan Login Google.', 'info');
    }, { signal });
    return;
  }
  if (dom.googleBtnLabel) dom.googleBtnLabel.textContent = 'Memuat Google Sign-In…';
  if (dom.googleFallbackBtn) dom.googleFallbackBtn.disabled = true;
  try {
    const google = await loadGoogleIdentityScript();
    google.accounts.id.initialize({
      client_id: clientId, ux_mode: 'popup', auto_select: false,
      callback: async response => {
        const credential = response?.credential;
        const srv = await serverGoogleLogin(credential);
        if (srv.ok) { enterDashboard(); return; }
        if (!srv.networkError && srv.status !== 404) { showNotice(srv.data?.error || 'Login Google gagal.', 'error'); return; }
        const fallback = loginWithGoogleCredential(credential);
        if (!fallback.ok) { showNotice(fallback.error, 'error'); return; }
        enterDashboard();
      },
    });
    const renderGoogleButton = () => {
      if (!dom.googleSlot || !google?.accounts?.id) return;
      dom.googleSlot.hidden = false;
      dom.googleSlot.replaceChildren();
      const width = Math.min(400, Math.max(240, Math.round(dom.googleSlot.parentElement?.clientWidth || 360)));
      const gisLocale = getLocale() === 'en' ? 'en' : 'id';
      google.accounts.id.renderButton(dom.googleSlot, {
        type: 'standard', theme: 'outline', size: 'large', text: 'continue_with',
        shape: 'rectangular', logo_alignment: 'center', locale: gisLocale, width,
      });
    };
    renderGoogleButton();
    const unsubLocale = onLocaleChange(() => {
      if (!dom.googleSlot?.hidden) renderGoogleButton();
    });
    signal?.addEventListener('abort', unsubLocale, { once: true });
    if (dom.googleBtnLabel) dom.googleBtnLabel.textContent = getLocale() === 'en' ? 'Continue with Google' : 'Lanjutkan dengan Google';
    if (dom.googleFallbackBtn) {
      dom.googleFallbackBtn.hidden = false;
      dom.googleFallbackBtn.disabled = false;
      dom.googleFallbackBtn.setAttribute('aria-hidden', 'true');
      dom.googleFallbackBtn.tabIndex = -1;
    }
    if (dom.googleSetupPanel) dom.googleSetupPanel.hidden = true;
  } catch (error) {
    if (dom.googleSlot) dom.googleSlot.hidden = true;
    if (dom.googleFallbackBtn) {
      dom.googleFallbackBtn.disabled = false;
      dom.googleFallbackBtn.hidden = false;
      dom.googleFallbackBtn.removeAttribute('aria-hidden');
      dom.googleFallbackBtn.tabIndex = 0;
    }
    if (dom.googleBtnLabel) dom.googleBtnLabel.textContent = 'Coba ulang Google Sign-In';
    showNotice(error instanceof Error ? error.message : 'Gagal memuat Google Sign-In.', 'error');
    dom.googleFallbackBtn?.addEventListener('click', () => { void initGoogleSignInFlow(dom, { showNotice, enterDashboard, signal }); }, { once: true, signal });
  }
}

function bindResetFormEvents(dom, state, { setResetStep, switchTab, showNotice, startCooldownBtn, signal }) {
  dom.loginForgotBtn?.addEventListener('click', () => {
    const typedEmail = (document.getElementById('login-email')?.value || '').trim();
    if (typedEmail && dom.resetEmailInput && !dom.resetEmailInput.value) dom.resetEmailInput.value = typedEmail;
    switchTab('reset');
  }, { signal });
  dom.resetCancelBtn?.addEventListener('click', () => switchTab('login'), { signal });
  dom.resetBack1?.addEventListener('click', () => setResetStep(0), { signal });
  dom.resetPassInput?.addEventListener('input', () => {
    const res = evaluatePasswordStrength(dom.resetPassInput.value);
    if (dom.resetPwStrength) dom.resetPwStrength.dataset.score = String(res.score);
    if (dom.resetPwStrengthLabel) dom.resetPwStrengthLabel.textContent = dom.resetPassInput.value ? `Kekuatan: ${res.label}` : 'Minimal 8 karakter, kombinasi huruf & angka.';
  }, { signal });
  dom.resetResendBtn?.addEventListener('click', async () => {
    const email = (state.resetEmail || dom.resetEmailInput?.value || '').trim().toLowerCase();
    if (!email) return;
    dom.resetResendBtn.disabled = true;
    const res = await serverForgotPassword({ email, website: dom.resetWebsite?.value || '' });
    if (!res.ok) {
      dom.resetResendBtn.disabled = false;
      showNotice(res.data?.error || 'Gagal mengirim ulang kode reset.', 'error');
      return;
    }
    showNotice(res.data?.message || 'Permintaan kode reset dikirim.', 'info');
    startCooldownBtn(dom.resetResendBtn, 'resetResendTimer', res.data?.resendAfterSec || 60);
  }, { signal });
  dom.panelReset?.addEventListener('submit', async event => {
    event.preventDefault();
    if (state.resetStep === 0) {
      const email = (dom.resetEmailInput?.value || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showNotice('Masukkan alamat email yang valid.', 'error');
        dom.resetEmailInput?.focus();
        return;
      }
      const res = await serverForgotPassword({ email, website: dom.resetWebsite?.value || '' });
      if (!res.ok) { showNotice(res.data?.error || 'Permintaan reset gagal.', 'error'); return; }
      state.resetEmail = email;
      setResetStep(1);
      if (dom.resetEmailHint) {
        dom.resetEmailHint.textContent = res.data?.emailDelivery === 'local-terminal'
          ? `Mode lokal: cek terminal server untuk ${email}.`
          : `Jika terdaftar, kode 6 digit dikirim ke ${email}.`;
      }
      showNotice(res.data?.message || 'Periksa kotak masuk Gmail kamu.', 'info');
      startCooldownBtn(dom.resetResendBtn, 'resetResendTimer', res.data?.resendAfterSec || 60);
      return;
    }
    const email = (state.resetEmail || dom.resetEmailInput?.value || '').trim().toLowerCase();
    const otp = (dom.resetOtpInput?.value || '').replace(/\D+/g, '').slice(0, 6);
    const newPassword = dom.resetPassInput?.value || '';
    if (otp.length !== 6) { showNotice('Masukkan kode reset 6 digit angka.', 'error'); dom.resetOtpInput?.focus(); return; }
    const pw = evaluatePasswordStrength(newPassword);
    if (!pw.ok) { showNotice('Kata sandi baru minimal 8 karakter, mengandung huruf & angka, dan bukan kata sandi umum.', 'error'); dom.resetPassInput?.focus(); return; }
    const res = await serverResetPassword({ email, otp, newPassword, website: dom.resetWebsite?.value || '' });
    if (!res.ok) { showNotice(res.data?.error || 'Gagal mengatur ulang kata sandi.', 'error'); return; }
    if (dom.resetOtpInput) dom.resetOtpInput.value = '';
    if (dom.resetPassInput) dom.resetPassInput.value = '';
    const loginEmail = document.getElementById('login-email');
    if (loginEmail) loginEmail.value = email;
    switchTab('login', { focusInput: true });
    showNotice(res.data?.message || 'Kata sandi diperbarui. Silakan masuk kembali.', 'success');
  }, { signal });
}

function bindAuthInputSanitizers(signal) {
  for (const input of document.querySelectorAll('#login-email, #reg-email')) {
    input.addEventListener('paste', event => {
      const raw = event.clipboardData?.getData('text');
      if (typeof raw !== 'string') return;
      const cleaned = raw.replace(/\s+/g, '');
      if (cleaned !== raw) { event.preventDefault(); input.value = cleaned; }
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
      if (cleaned !== raw) { event.preventDefault(); input.value = cleaned; }
    }, { signal });
  }
}

async function submitRegisterStep({ dom, state, validateStep1, validateStep2, setRegisterStep, showNotice, enterDashboard, refreshChallenge, startResendCooldown }) {
  if (state.regStep === 0) { if (validateStep1()) setRegisterStep(1); return; }
  if (state.regStep === 1) { if (validateStep2()) setRegisterStep(2); return; }
  if (state.regStep === 2) {
    const email = (dom.regEmailInput?.value || '').trim().toLowerCase();
    if (!evaluatePasswordStrength(dom.regPassInput?.value || '').ok) {
      showNotice('Kata sandi minimal 8 karakter, mengandung huruf & angka, dan bukan kata sandi umum.', 'error');
      dom.regPassInput?.focus(); return;
    }
    const res = await serverRegister({
      name: dom.regNameInput?.value || '', email, password: dom.regPassInput?.value || '',
      challenge: state.challenge || '', website: dom.regWebsite?.value || '',
    });
    if (!res.ok) { if (res.status === 403) void refreshChallenge(); showNotice(res.data?.error || 'Pendaftaran gagal.', 'error'); return; }
    state.pendingEmail = res.data?.email || email;
    setRegisterStep(3, { focusInput: true, animate: true });
    if (dom.regOtpHint) {
      dom.regOtpHint.textContent = res.data?.delivery === 'local-terminal'
        ? `Mode lokal: cek kode 6 digit di terminal server untuk ${state.pendingEmail}.`
        : `Kode 6 digit dikirim ke ${state.pendingEmail}.`;
    }
    showNotice(res.data?.message || 'Masukkan kode OTP 6 digit untuk menyelesaikan pendaftaran.', 'info');
    startResendCooldown(res.data?.resendAfterSec || 60);
    return;
  }
  const email = (state.pendingEmail || dom.regEmailInput?.value || '').trim().toLowerCase();
  const otp = (dom.regOtpInput?.value || '').replace(/\D+/g, '').slice(0, 6);
  if (otp.length !== 6) { showNotice('Masukkan kode verifikasi 6 digit angka.', 'error'); dom.regOtpInput?.focus(); return; }
  const res = await serverVerifyEmail({ email, otp, website: dom.regWebsite?.value || '' });
  if (!res.ok) { showNotice(res.data?.error || 'Kode verifikasi salah.', 'error'); dom.regOtpInput?.focus(); return; }
  enterDashboard();
}

function bindAuthFormEvents(dom, state, { syncHeights, setRegisterStep, switchTab, showNotice, enterDashboard, refreshChallenge, startResendCooldown, signal }) {
  const validateStep1 = () => {
    if ((dom.regNameInput?.value || '').trim().length >= 2) return true;
    showNotice('Masukkan nama panggilan minimal 2 karakter.', 'error'); dom.regNameInput?.focus(); return false;
  };
  const validateStep2 = () => {
    const email = (dom.regEmailInput?.value || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showNotice('Masukkan alamat email yang valid.', 'error'); dom.regEmailInput?.focus(); return false;
    }
    if (state.gmailOnly && !/@(gmail\.com|googlemail\.com)$/i.test(email)) {
      showNotice('Pendaftaran wajib memakai alamat Gmail aktif (@gmail.com) untuk verifikasi OTP.', 'error');
      dom.regEmailInput?.focus(); return false;
    }
    return true;
  };
  dom.regPassInput?.addEventListener('input', () => {
    const res = evaluatePasswordStrength(dom.regPassInput.value);
    if (dom.pwStrength) dom.pwStrength.dataset.score = String(res.score);
    if (dom.pwStrengthLabel) dom.pwStrengthLabel.textContent = dom.regPassInput.value ? `Kekuatan: ${res.label}` : 'Minimal 8 karakter, kombinasi huruf & angka.';
  }, { signal });
  dom.regNext1?.addEventListener('click', () => { if (validateStep1()) setRegisterStep(1); }, { signal });
  dom.regBack2?.addEventListener('click', () => setRegisterStep(0), { signal });
  dom.regNext2?.addEventListener('click', () => { if (validateStep2()) setRegisterStep(2); }, { signal });
  dom.regBack3?.addEventListener('click', () => setRegisterStep(1), { signal });
  dom.regBack4?.addEventListener('click', () => setRegisterStep(1), { signal });
  dom.regNameInput?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (validateStep1()) setRegisterStep(1); } }, { signal });
  dom.regEmailInput?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (validateStep2()) setRegisterStep(2); } }, { signal });
  dom.switchBtn?.addEventListener('click', () => switchTab(state.currentMode === 'login' ? 'register' : 'login'), { signal });
  dom.regOtpResend?.addEventListener('click', async () => {
    const email = (state.pendingEmail || dom.regEmailInput?.value || '').trim().toLowerCase();
    if (!email) return;
    dom.regOtpResend.disabled = true;
    const res = await serverResendOtp({ email, website: dom.regWebsite?.value || '' });
    if (!res.ok) { dom.regOtpResend.disabled = false; showNotice(res.data?.error || 'Gagal mengirim ulang kode.', 'error'); return; }
    showNotice(res.data?.message || 'Kode baru dikirim.', 'info');
    startResendCooldown(res.data?.resendAfterSec || 60);
  }, { signal });
  dom.panelLogin?.addEventListener('submit', async event => {
    event.preventDefault();
    const formData = new FormData(dom.panelLogin);
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const totpCode = dom.loginTotpWrap && !dom.loginTotpWrap.hidden
      ? String(dom.loginTotpInput?.value || '').replace(/\D+/g, '').slice(0, 6)
      : '';
    const res = await serverLogin({
      email,
      password: String(formData.get('password') || ''),
      totpCode,
      website: dom.loginWebsite?.value || '',
    });
    if (res.ok) { enterDashboard(); return; }
    if (res.data?.requires2fa) {
      if (dom.loginTotpWrap) dom.loginTotpWrap.hidden = false;
      syncHeights();
      requestAnimationFrame(() => syncHeights());
      dom.loginTotpInput?.focus({ preventScroll: true });
      showNotice(res.data.error || res.data.message || 'Masukkan kode 6 digit Authenticator.', res.status === 202 ? 'info' : 'error');
      return;
    }
    if (res.data?.requiresVerification) {
      state.pendingEmail = res.data.email || email;
      if (dom.regEmailInput) dom.regEmailInput.value = state.pendingEmail;
      switchTab('register', { focusInput: false, animate: false });
      setRegisterStep(3, { focusInput: true, animate: true });
      if (dom.regOtpHint) dom.regOtpHint.textContent = `Verifikasi Gmail: ${state.pendingEmail}`;
      showNotice(res.data.error, 'info'); return;
    }
    showNotice(res.data?.error || 'Email atau kata sandi belum cocok.', 'error');
  }, { signal });
  document.getElementById('login-email')?.addEventListener('input', () => {
    if (dom.loginTotpWrap && !dom.loginTotpWrap.hidden) {
      dom.loginTotpWrap.hidden = true;
      if (dom.loginTotpInput) dom.loginTotpInput.value = '';
      syncHeights();
    }
  }, { signal });
  dom.panelRegister?.addEventListener('submit', async event => {
    event.preventDefault();
    await submitRegisterStep({ dom, state, validateStep1, validateStep2, setRegisterStep, showNotice, enterDashboard, refreshChallenge, startResendCooldown });
  }, { signal });
  bindAuthInputSanitizers(signal);
}

function startAuthCooldown(state, btn, timerKey, sec) {
  window.clearInterval(state[timerKey]);
  let left = Math.max(0, Number(sec) || 60);
  const paint = () => {
    if (!btn) return;
    btn.disabled = left > 0;
    btn.textContent = left > 0 ? `Kirim ulang (${left} dtk)` : 'Kirim ulang kode';
  };
  paint();
  state[timerKey] = window.setInterval(() => {
    left -= 1;
    paint();
    if (left <= 0) window.clearInterval(state[timerKey]);
  }, 1000);
}

async function mountAuthPage() {
  const params = new URLSearchParams(location.search);
  const nextUrl = safeNextUrl(params.get('next'), '/dashboard');
  if (params.get('logout') === '1') {
    await serverLogout();
    const cleaned = new URL(location.href);
    cleaned.searchParams.delete('logout');
    history.replaceState(history.state, '', cleaned);
  }
  if (getCurrentUser() && (await serverVerifySession()).authenticated) { location.replace(nextUrl); return; }

  const { signal } = new AbortController();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dom = collectAuthPageDom();
  const state = {
    currentMode: params.get('mode') === 'daftar' ? 'register' : params.get('mode') === 'reset' ? 'reset' : 'login',
    regStep: 0, resetStep: 0, resetEmail: '', navigating: false, swapTimer: 0,
    challenge: '', gmailOnly: true, pendingEmail: '', resendTimer: 0, resetResendTimer: 0,
  };
  if (dom.googleOriginCode && location.origin && location.origin !== 'null') dom.googleOriginCode.textContent = location.origin;

  const refreshChallenge = async () => {
    const info = await fetchAuthChallenge();
    if (!info) return;
    state.challenge = info.challenge || '';
    state.gmailOnly = info.gmailOnly !== false;
    if (dom.regEmailHint) {
      dom.regEmailHint.textContent = state.gmailOnly
        ? 'Wajib Gmail aktif (@gmail.com) untuk menerima kode verifikasi 6 digit.'
        : 'Gunakan email aktif untuk menerima kode verifikasi 6 digit.';
    }
  };
  const startCooldownBtn = (btn, timerKey, sec) => startAuthCooldown(state, btn, timerKey, sec);
  const startResendCooldown = sec => startCooldownBtn(dom.regOtpResend, 'resendTimer', sec);
  const showNotice = (message, tone = 'error') => {
    if (!dom.notice) return;
    dom.notice.textContent = message; dom.notice.dataset.tone = tone; dom.notice.hidden = !message;
  };
  let switchTabRef = null;
  const desk = mountAuthDesk(() => ({ mode: state.currentMode, regStep: state.regStep }), mode => switchTabRef?.(mode), signal);
  const { syncHeights, setRegisterStep, setResetStep, switchTab } = createAuthStepController({ dom, state, motion, desk, showNotice });
  switchTabRef = switchTab;

  const enterDashboard = () => {
    if (state.navigating) return;
    state.navigating = true;
    showNotice(nextUrl.startsWith('/admin') ? 'Membuka Console Pengurus Sapa Asia…' : 'Paspor tercap · Membuka Dashboard Sapa Asia…', 'success');
    if (state.currentMode !== 'login' || state.regStep !== 3) { state.regStep = 3; desk?.sync(); }
    desk?.stamp();
    window.setTimeout(() => { location.href = nextUrl; }, motion.matches ? 40 : 560);
  };

  bindAuthFormEvents(dom, state, { syncHeights, setRegisterStep, switchTab, showNotice, enterDashboard, refreshChallenge, startResendCooldown, signal });
  bindResetFormEvents(dom, state, { setResetStep, switchTab, showNotice, startCooldownBtn, signal });
  switchTab(state.currentMode, { focusInput: false, animate: false });
  window.addEventListener('resize', syncHeights, { passive: true, signal });
  if (document.fonts?.ready) document.fonts.ready.then(syncHeights);
  if (params.get('reason') === 'auth') showNotice('Masuk terlebih dulu untuk membuka Ruang Ekspedisi dan menyimpan stempel Paspor.', 'info');
  void refreshChallenge();
  void initGoogleSignInFlow(dom, { showNotice, enterDashboard, signal });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAuthPage, { once: true });
} else {
  mountAuthPage();
}
