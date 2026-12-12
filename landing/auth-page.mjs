import {
  getCurrentUser,
  getGoogleClientId,
  loadGoogleIdentityScript,
  login,
  loginDemo,
  loginWithGoogleCredential,
  register,
  safeNextUrl,
} from './auth.mjs';

function mountAuthPage() {
  const params = new URLSearchParams(location.search);
  const nextUrl = safeNextUrl(params.get('next'), '/dashboard');

  if (getCurrentUser()) {
    location.replace(nextUrl);
    return;
  }

  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  const notice = document.getElementById('auth-notice');
  const demoBtn = document.getElementById('demo-login-btn');
  const googleSlot = document.getElementById('google-btn-slot');
  const googleFallbackBtn = document.getElementById('google-fallback-btn');
  const googleBtnLabel = document.getElementById('google-btn-label');
  const googleSetupPanel = document.getElementById('google-setup-panel');
  const googleOriginCode = document.getElementById('google-origin-code');

  if (googleOriginCode && location.origin && location.origin !== 'null') {
    googleOriginCode.textContent = location.origin;
  }

  function showNotice(message, tone = 'error') {
    if (!notice) return;
    notice.textContent = message;
    notice.dataset.tone = tone;
    notice.hidden = !message;
  }

  function switchTab(mode) {
    const isLogin = mode === 'login';
    tabLogin?.setAttribute('aria-selected', String(isLogin));
    tabRegister?.setAttribute('aria-selected', String(!isLogin));
    if (panelLogin) panelLogin.hidden = !isLogin;
    if (panelRegister) panelRegister.hidden = isLogin;
    showNotice('');
    const targetInput = isLogin
      ? document.getElementById('login-email')
      : document.getElementById('reg-name');
    targetInput?.focus();
  }

  if (params.get('mode') === 'daftar') switchTab('register');
  if (params.get('reason') === 'auth') {
    showNotice('Masuk terlebih dulu untuk membuka Ruang Ekspedisi dan menyimpan stempel Paspor.', 'info');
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
      });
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
          location.href = nextUrl;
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
      }, { once: true });
    }
  }

  initGoogleSignIn();

  tabLogin?.addEventListener('click', () => switchTab('login'));
  tabRegister?.addEventListener('click', () => switchTab('register'));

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
    location.href = nextUrl;
  });

  panelRegister?.addEventListener('submit', async event => {
    event.preventDefault();
    const formData = new FormData(panelRegister);
    const result = await register({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
    });
    if (!result.ok) {
      showNotice(result.error, 'error');
      return;
    }
    location.href = nextUrl;
  });

  demoBtn?.addEventListener('click', () => {
    loginDemo();
    location.href = nextUrl;
  });
}

if (typeof document !== 'undefined') mountAuthPage();
