import {
  getAdminCopy,
  renderConfirmModalHtml,
  renderGateHtml,
  renderNavHtml,
  renderOverviewHtml,
  renderReportDrawerHtml,
  renderReportsHtml,
  renderSecurityHtml,
  renderSessionsHtml,
  renderSettingsHtml,
  renderSidebarFootHtml,
  renderSystemHtml,
  renderUserDrawerHtml,
  renderUsersHtml,
} from './admin-views.mjs';

const LOCALE_KEY = 'sapa-asia.locale.v1';
const PREFS_KEY = 'sapa-asia-prefs-v1';
const SESSION_KEY = 'sapa-asia.session.v2';

function syncSharedSession(user) {
  try {
    if (!user) { localStorage.removeItem(SESSION_KEY); return; }
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      avatar: user.avatar || '',
      provider: user.provider || 'local',
      emailVerified: Boolean(user.emailVerified),
      role: user.role || 'user',
      status: user.status || 'active',
      signedInAt: Date.now(),
    }));
  } catch { /* ignore */ }
}

const state = {
  locale: readInitialLocale(),
  theme: readInitialTheme(),
  section: 'overview',
  user: null,
  csrfToken: '',
  setupInfo: null,
  overview: null,
  users: [],
  userFilters: { q: '', role: 'all', status: 'all' },
  reports: [],
  reportCounts: null,
  reportFilters: { q: '', status: 'all', category: 'all' },
  security: null,
  pendingTotp: null,
  audit: null,
  auditFilters: { q: '', severity: 'all' },
  sessions: [],
  settings: null,
  drawerUserDetail: null,
  drawerReport: null,
  modal: null,
  toastTimer: null,
  lastFocus: null,
};

const els = {
  gate: document.getElementById('adm-gate'),
  shell: document.getElementById('adm-shell'),
  sidebar: document.getElementById('adm-sidebar'),
  sidebarBackdrop: document.getElementById('adm-sidebar-backdrop'),
  menuToggle: document.getElementById('adm-menu-toggle'),
  sidebarClose: document.getElementById('adm-sidebar-close'),
  nav: document.getElementById('adm-nav'),
  sidebarFoot: document.getElementById('adm-sidebar-foot'),
  brandSub: document.getElementById('adm-brand-sub'),
  kicker: document.getElementById('adm-section-kicker'),
  title: document.getElementById('adm-section-title'),
  refreshBtn: document.getElementById('adm-refresh-btn'),
  refreshLabel: document.getElementById('adm-refresh-label'),
  themeBtn: document.getElementById('adm-theme-btn'),
  toDashboard: document.getElementById('adm-to-dashboard'),
  main: document.getElementById('adm-main'),
  drawerBackdrop: document.getElementById('adm-drawer-backdrop'),
  drawer: document.getElementById('adm-drawer'),
  modalBackdrop: document.getElementById('adm-modal-backdrop'),
  modal: document.getElementById('adm-modal'),
  toast: document.getElementById('adm-toast'),
};

function readInitialLocale() {
  try {
    const stored = localStorage.getItem(LOCALE_KEY);
    if (stored === 'en' || stored === 'id') return stored;
  } catch { /* ignore */ }
  const match = /(?:^|;\s*)sapa_locale=(en|id)(?:;|$)/i.exec(document.cookie || '');
  return match?.[1]?.toLowerCase() === 'en' ? 'en' : 'id';
}

function readInitialTheme() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.theme === 'dark' || parsed?.theme === 'light') return parsed.theme;
    }
  } catch { /* ignore */ }
  return 'light';
}

function applyTheme(theme, persist = false) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme-switching', '1');
  if (state.theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  else document.documentElement.removeAttribute('data-theme');
  els.themeBtn?.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
  requestAnimationFrame(() => document.documentElement.removeAttribute('data-theme-switching'));
  if (!persist) return;
  try {
    const current = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    current.theme = state.theme;
    localStorage.setItem(PREFS_KEY, JSON.stringify(current));
  } catch { /* ignore */ }
}

function applyLocale(nextLocale) {
  state.locale = nextLocale === 'en' ? 'en' : 'id';
  document.documentElement.lang = state.locale;
  try { localStorage.setItem(LOCALE_KEY, state.locale); } catch { /* ignore */ }
  document.cookie = `sapa_locale=${state.locale}; path=/; max-age=31536000; SameSite=Lax`;
  document.querySelectorAll('[data-adm-locale]').forEach(btn => {
    btn.setAttribute('aria-pressed', btn.dataset.admLocale === state.locale ? 'true' : 'false');
  });
  const t = getAdminCopy(state.locale);
  document.title = `${t.brandSub} · Sapa Asia`;
  if (els.brandSub) els.brandSub.textContent = t.brandSub;
  if (els.refreshLabel) els.refreshLabel.textContent = t.refresh;
  if (els.toDashboard) els.toDashboard.textContent = t.dashboard;
}

function showToast(text, isError = false) {
  if (!els.toast) return;
  clearTimeout(state.toastTimer);
  els.toast.textContent = text;
  els.toast.classList.toggle('is-err', Boolean(isError));
  els.toast.hidden = false;
  state.toastTimer = setTimeout(() => { els.toast.hidden = true; }, 3600);
}

async function apiFetch(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && state.csrfToken) headers['X-CSRF-Token'] = state.csrfToken;
  try {
    const res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: state.locale === 'en' ? 'Cannot reach Sapa Asia server.' : 'Tidak dapat terhubung ke server Sapa Asia.' } };
  }
}

function showGate(mode, errorText = '') {
  els.shell.hidden = true;
  els.gate.hidden = false;
  els.gate.innerHTML = renderGateHtml({ mode, locale: state.locale, setupInfo: state.setupInfo, errorText, user: state.user });
  bindGateEvents(mode);
}

function bindGateEvents(mode) {
  els.gate.querySelectorAll('[data-adm-locale]').forEach(btn => {
    btn.addEventListener('click', () => {
      applyLocale(btn.dataset.admLocale);
      showGate(mode);
    });
  });
  document.getElementById('adm-gate-retry')?.addEventListener('click', () => void bootstrapApp());
  document.getElementById('adm-gate-signout')?.addEventListener('click', () => void handleSignOut());
  const bootForm = document.getElementById('adm-bootstrap-form');
  if (!bootForm) return;
  const passInput = document.getElementById('adm-boot-pass');
  passInput?.addEventListener('input', () => {
    const v = passInput.value || '';
    const checks = { len: v.length >= 10, upper: /[A-Z]/.test(v), lower: /[a-z]/.test(v), num: /\d/.test(v), sym: /[^a-zA-Z0-9]/.test(v) };
    document.querySelectorAll('#adm-pw-rules [data-rule]').forEach(li => li.classList.toggle('is-pass', Boolean(checks[li.dataset.rule])));
  });
  bootForm.addEventListener('submit', async event => {
    event.preventDefault();
    const btn = document.getElementById('adm-boot-submit');
    if (btn) btn.disabled = true;
    const payload = {
      setupKey: document.getElementById('adm-boot-key')?.value?.trim() || '',
      name: document.getElementById('adm-boot-name')?.value?.trim() || '',
      email: document.getElementById('adm-boot-email')?.value?.trim() || '',
      password: passInput?.value || '',
    };
    const res = await apiFetch('/api/admin/bootstrap', { method: 'POST', body: payload });
    if (!res.ok) {
      showGate('setup', res.data?.error || 'Setup Owner gagal.');
      return;
    }
    state.user = res.data.user;
    state.csrfToken = res.data.csrfToken || '';
    syncSharedSession(state.user);
    await enterConsole();
  });
}

async function handleSignOut() {
  await apiFetch('/api/auth/logout', { method: 'POST', body: {} });
  syncSharedSession(null);
  window.location.assign('/masuk');
}

function toggleMobileSidebar(open) {
  const isOpen = Boolean(open);
  els.sidebar?.classList.toggle('is-open', isOpen);
  if (els.sidebarBackdrop) els.sidebarBackdrop.hidden = !isOpen;
  els.menuToggle?.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  if (!isOpen) els.menuToggle?.focus();
}

function renderShellChrome() {
  const t = getAdminCopy(state.locale);
  const meta = t.nav[state.section] || t.nav.overview;
  if (els.kicker) els.kicker.textContent = meta.kicker;
  if (els.title) els.title.textContent = meta.title;
  els.nav.innerHTML = renderNavHtml({ locale: state.locale, section: state.section, overview: state.overview });
  els.sidebarFoot.innerHTML = renderSidebarFootHtml({ locale: state.locale, user: state.user });
  els.nav.querySelectorAll('[data-adm-nav]').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleMobileSidebar(false);
      void selectSection(btn.dataset.admNav);
    });
  });
  document.getElementById('adm-signout-btn')?.addEventListener('click', () => void handleSignOut());
}

function renderActiveSection() {
  renderShellChrome();
  if (state.section === 'overview' && state.overview) {
    els.main.innerHTML = renderOverviewHtml({ locale: state.locale, overview: state.overview });
    els.main.querySelectorAll('[data-adm-nav]').forEach(b => b.addEventListener('click', () => void selectSection(b.dataset.admNav)));
    els.main.querySelectorAll('[data-adm-inspect-report]').forEach(btn => {
      btn.addEventListener('click', () => void openReportDrawer(btn.dataset.admInspectReport, btn));
    });
    return;
  }
  if (state.section === 'users') {
    els.main.innerHTML = renderUsersHtml({ locale: state.locale, users: state.users, filters: state.userFilters });
    bindUsersEvents();
    return;
  }
  if (state.section === 'reports') {
    els.main.innerHTML = renderReportsHtml({
      locale: state.locale,
      reports: state.reports,
      counts: state.reportCounts,
      filters: state.reportFilters,
    });
    bindReportsEvents();
    return;
  }
  if (state.section === 'security') {
    els.main.innerHTML = renderSecurityHtml({
      locale: state.locale,
      security: state.security,
      audit: state.audit,
      auditFilters: state.auditFilters,
      pendingTotp: state.pendingTotp,
    });
    bindSecurityEvents();
    return;
  }
  if (state.section === 'sessions') {
    els.main.innerHTML = renderSessionsHtml({ locale: state.locale, sessions: state.sessions, actor: state.user });
    bindSessionsEvents();
    return;
  }
  if (state.section === 'settings') {
    els.main.innerHTML = renderSettingsHtml({ locale: state.locale, settings: state.settings, actor: state.user });
    bindSettingsEvents();
    return;
  }
  if (state.section === 'system' && state.overview) {
    els.main.innerHTML = renderSystemHtml({ locale: state.locale, overview: state.overview });
  }
}

async function loadSectionData(section) {
  if (section === 'overview' || section === 'system') {
    const res = await apiFetch('/api/admin/overview');
    if (res.ok) state.overview = res.data;
    return res;
  }
  if (section === 'users') {
    const p = new URLSearchParams(state.userFilters).toString();
    const res = await apiFetch(`/api/admin/users?${p}`);
    if (res.ok) state.users = res.data.users || [];
    return res;
  }
  if (section === 'reports') {
    const p = new URLSearchParams(state.reportFilters).toString();
    const res = await apiFetch(`/api/admin/reports?${p}`);
    if (res.ok) {
      state.reports = res.data.reports || [];
      state.reportCounts = res.data.counts || null;
    }
    return res;
  }
  if (section === 'security') {
    const p = new URLSearchParams(state.auditFilters).toString();
    const [sec, aud] = await Promise.all([apiFetch('/api/admin/security'), apiFetch(`/api/admin/audit-logs?${p}`)]);
    if (sec.ok) state.security = sec.data;
    if (aud.ok) state.audit = aud.data;
    return sec.ok ? aud : sec;
  }
  if (section === 'sessions') {
    const res = await apiFetch('/api/admin/sessions');
    if (res.ok) state.sessions = res.data.sessions || [];
    return res;
  }
  if (section === 'settings') {
    const res = await apiFetch('/api/admin/settings');
    if (res.ok) state.settings = res.data.settings;
    return res;
  }
  return { ok: true };
}

async function selectSection(section) {
  state.section = section;
  renderShellChrome();
  const res = await loadSectionData(section);
  if (!res.ok) {
    if (res.status === 401) { showGate('signin'); return; }
    if (res.status === 403) { showGate('forbidden'); return; }
    showToast(res.data?.error || 'Gagal memuat data.', true);
    return;
  }
  renderActiveSection();
}

function bindUsersEvents() {
  let debounce = null;
  const triggerSearch = () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => void selectSection('users'), 180);
  };
  document.getElementById('adm-user-q')?.addEventListener('input', e => { state.userFilters.q = e.target.value; triggerSearch(); });
  document.getElementById('adm-user-role')?.addEventListener('change', e => { state.userFilters.role = e.target.value; void selectSection('users'); });
  document.getElementById('adm-user-status')?.addEventListener('change', e => { state.userFilters.status = e.target.value; void selectSection('users'); });
  document.getElementById('adm-user-reset-filter')?.addEventListener('click', () => {
    state.userFilters = { q: '', role: 'all', status: 'all' };
    void selectSection('users');
  });
  els.main.querySelectorAll('[data-adm-inspect]').forEach(btn => {
    btn.addEventListener('click', () => void openUserDrawer(btn.dataset.admInspect, btn));
  });
}

function bindReportsEvents() {
  let debounce = null;
  document.getElementById('adm-report-q')?.addEventListener('input', e => {
    state.reportFilters.q = e.target.value;
    clearTimeout(debounce);
    debounce = setTimeout(() => void selectSection('reports'), 180);
  });
  document.getElementById('adm-report-cat')?.addEventListener('change', e => {
    state.reportFilters.category = e.target.value;
    void selectSection('reports');
  });
  els.main.querySelectorAll('[data-adm-report-status]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.reportFilters.status = btn.dataset.admReportStatus;
      void selectSection('reports');
    });
  });
  document.getElementById('adm-report-reset-filter')?.addEventListener('click', () => {
    state.reportFilters = { q: '', status: 'all', category: 'all' };
    void selectSection('reports');
  });
  els.main.querySelectorAll('[data-adm-inspect-report]').forEach(btn => {
    btn.addEventListener('click', () => void openReportDrawer(btn.dataset.admInspectReport, btn));
  });
}

function bindSecurityEvents() {
  let debounce = null;
  document.getElementById('adm-audit-q')?.addEventListener('input', e => {
    state.auditFilters.q = e.target.value;
    clearTimeout(debounce);
    debounce = setTimeout(() => void selectSection('security'), 200);
  });
  document.getElementById('adm-audit-sev')?.addEventListener('change', e => { state.auditFilters.severity = e.target.value; void selectSection('security'); });
  els.main.querySelectorAll('[data-adm-unlock]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const res = await apiFetch('/api/admin/security/unlock', { method: 'POST', body: { key: btn.dataset.admUnlock } });
      showToast(res.ok ? (state.locale === 'en' ? 'Lockout cleared.' : 'Lockout dibuka.') : (res.data?.error || 'Error'), !res.ok);
      if (res.ok) await refreshOverviewAndCurrent();
    });
  });
  document.getElementById('adm-2fa-setup-btn')?.addEventListener('click', async () => {
    const res = await apiFetch('/api/admin/security/2fa/setup', { method: 'POST', body: {} });
    if (!res.ok) { showToast(res.data?.error || 'Error', true); return; }
    state.pendingTotp = res.data;
    renderActiveSection();
  });
  document.getElementById('adm-2fa-cancel-btn')?.addEventListener('click', () => {
    state.pendingTotp = null;
    renderActiveSection();
  });
  document.getElementById('adm-2fa-copy-btn')?.addEventListener('click', async () => {
    const text = state.pendingTotp?.secret || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast(state.locale === 'en' ? 'Secret key copied.' : 'Kunci rahasia disalin.');
    } catch {
      showToast(text);
    }
  });
  document.getElementById('adm-2fa-enable-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const code = document.getElementById('adm-2fa-code')?.value?.trim() || '';
    const res = await apiFetch('/api/admin/security/2fa/enable', { method: 'POST', body: { code } });
    showToast(res.ok ? (state.locale === 'en' ? '2FA TOTP enabled.' : '2FA Authenticator aktif.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) { state.pendingTotp = null; await refreshOverviewAndCurrent(); }
  });
  document.getElementById('adm-2fa-disable-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const password = document.getElementById('adm-2fa-disable-pw')?.value || '';
    const res = await apiFetch('/api/admin/security/2fa/disable', { method: 'POST', body: { password } });
    showToast(res.ok ? (state.locale === 'en' ? '2FA TOTP disabled.' : '2FA Authenticator dinonaktifkan.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) { state.pendingTotp = null; await refreshOverviewAndCurrent(); }
  });
}

function bindSessionsEvents() {
  document.getElementById('adm-panic-revoke-btn')?.addEventListener('click', e => openConfirmModal('panic-revoke', null, e.currentTarget));
  els.main.querySelectorAll('[data-adm-revoke-sid]').forEach(btn => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      const res = await apiFetch('/api/admin/sessions/revoke', { method: 'POST', body: { sessionId: btn.dataset.admRevokeSid } });
      showToast(res.ok ? (state.locale === 'en' ? 'Session revoked.' : 'Sesi dicabut.') : (res.data?.error || 'Error'), !res.ok);
      if (res.ok) await refreshOverviewAndCurrent();
    });
  });
}

function bindSettingsEvents() {
  els.main.querySelectorAll('[role="switch"]').forEach(sw => {
    sw.addEventListener('click', () => {
      if (sw.disabled) return;
      sw.setAttribute('aria-checked', sw.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    });
  });
  document.getElementById('adm-save-policy-btn')?.addEventListener('click', async () => {
    const payload = {
      registrationEnabled: document.getElementById('adm-pol-reg')?.getAttribute('aria-checked') === 'true',
      maintenanceMode: document.getElementById('adm-pol-maint')?.getAttribute('aria-checked') === 'true',
      gmailOnly: document.getElementById('adm-pol-gmail')?.getAttribute('aria-checked') === 'true',
    };
    const res = await apiFetch('/api/admin/settings', { method: 'POST', body: payload });
    if (res.ok) state.settings = res.data.settings;
    showToast(res.ok ? (state.locale === 'en' ? 'Core policies saved.' : 'Kebijakan inti disimpan.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) await refreshOverviewAndCurrent();
  });
  document.getElementById('adm-banner-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const payload = {
      announcement: {
        enabled: document.getElementById('adm-ann-enabled')?.getAttribute('aria-checked') === 'true',
        tone: document.getElementById('adm-ann-tone')?.value || 'info',
        textId: document.getElementById('adm-ann-id')?.value?.trim() || '',
        textEn: document.getElementById('adm-ann-en')?.value?.trim() || '',
      },
    };
    const res = await apiFetch('/api/admin/settings', { method: 'POST', body: payload });
    if (res.ok) state.settings = res.data.settings;
    showToast(res.ok ? (state.locale === 'en' ? 'Announcement banner updated.' : 'Banner pengumuman diperbarui.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) await refreshOverviewAndCurrent();
  });
}

async function openUserDrawer(userId, triggerEl) {
  state.lastFocus = triggerEl || document.activeElement;
  const res = await apiFetch(`/api/admin/users/${encodeURIComponent(userId)}`);
  if (!res.ok) { showToast(res.data?.error || 'Gagal memuat detail akun.', true); return; }
  state.drawerReport = null;
  state.drawerUserDetail = res.data;
  els.drawer.innerHTML = renderUserDrawerHtml({ locale: state.locale, detail: res.data, actor: state.user });
  els.drawerBackdrop.hidden = false;
  els.drawer.hidden = false;
  bindUserDrawerEvents();
  document.getElementById('adm-drawer-close')?.focus();
}

async function openReportDrawer(reportId, triggerEl) {
  state.lastFocus = triggerEl || document.activeElement;
  const res = await apiFetch(`/api/admin/reports/${encodeURIComponent(reportId)}`);
  if (!res.ok) { showToast(res.data?.error || 'Gagal memuat detail laporan.', true); return; }
  state.drawerUserDetail = null;
  state.drawerReport = res.data.report;
  els.drawer.innerHTML = renderReportDrawerHtml({ locale: state.locale, report: state.drawerReport });
  els.drawerBackdrop.hidden = false;
  els.drawer.hidden = false;
  bindReportDrawerEvents();
  document.getElementById('adm-drawer-close')?.focus();
}

function closeUserDrawer() {
  state.drawerUserDetail = null;
  state.drawerReport = null;
  els.drawerBackdrop.hidden = true;
  els.drawer.hidden = true;
  state.lastFocus?.focus?.();
}

function bindReportDrawerEvents() {
  const report = state.drawerReport;
  if (!report) return;
  document.getElementById('adm-drawer-close')?.addEventListener('click', closeUserDrawer);
  document.getElementById('adm-report-jump-user')?.addEventListener('click', e => {
    const uid = e.currentTarget.dataset.userId;
    if (uid) void openUserDrawer(uid, e.currentTarget);
  });
  document.getElementById('adm-report-update-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const saveBtn = document.getElementById('adm-rpt-save-btn');
    if (saveBtn) saveBtn.disabled = true;
    const payload = {
      status: document.getElementById('adm-rpt-status')?.value || report.status,
      priority: document.getElementById('adm-rpt-priority')?.value || report.priority,
      adminNote: document.getElementById('adm-rpt-note')?.value?.trim() || '',
    };
    const res = await apiFetch(`/api/admin/reports/${encodeURIComponent(report.id)}/update`, { method: 'POST', body: payload });
    if (saveBtn) saveBtn.disabled = false;
    showToast(res.ok ? (state.locale === 'en' ? 'Report updated.' : 'Tindak lanjut laporan disimpan.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) {
      await refreshOverviewAndCurrent();
      await openReportDrawer(report.id);
    }
  });
  document.getElementById('adm-rpt-delete-btn')?.addEventListener('click', e => openConfirmModal('delete-report', report, e.currentTarget));
}

function bindUserDrawerEvents() {
  const user = state.drawerUserDetail?.user;
  if (!user) return;
  document.getElementById('adm-drawer-close')?.addEventListener('click', closeUserDrawer);
  document.getElementById('adm-drawer-role-save')?.addEventListener('click', async () => {
    const role = document.getElementById('adm-drawer-role-select')?.value || 'user';
    const res = await apiFetch(`/api/admin/users/${encodeURIComponent(user.id)}/role`, { method: 'POST', body: { role } });
    showToast(res.ok ? (state.locale === 'en' ? 'Role updated.' : 'Peran akun diperbarui.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) { await refreshOverviewAndCurrent(); await openUserDrawer(user.id); }
  });
  document.getElementById('adm-drawer-toggle-status')?.addEventListener('click', async e => {
    const nextStatus = e.currentTarget.dataset.nextStatus;
    const reason = document.getElementById('adm-suspend-reason')?.value?.trim() || '';
    const res = await apiFetch(`/api/admin/users/${encodeURIComponent(user.id)}/status`, { method: 'POST', body: { status: nextStatus, reason } });
    showToast(res.ok ? (state.locale === 'en' ? 'Account status updated.' : 'Status akun diperbarui.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) { await refreshOverviewAndCurrent(); await openUserDrawer(user.id); }
  });
  document.getElementById('adm-drawer-revoke-sess')?.addEventListener('click', async () => {
    const res = await apiFetch(`/api/admin/users/${encodeURIComponent(user.id)}/revoke-sessions`, { method: 'POST', body: {} });
    showToast(res.ok ? (state.locale === 'en' ? 'User sessions revoked.' : 'Semua sesi pengguna dicabut.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) { await refreshOverviewAndCurrent(); await openUserDrawer(user.id); }
  });
  document.getElementById('adm-drawer-reset-prog')?.addEventListener('click', e => openConfirmModal('reset-progress', user, e.currentTarget));
  document.getElementById('adm-drawer-delete-user')?.addEventListener('click', e => openConfirmModal('delete-user', user, e.currentTarget));
}

function openConfirmModal(kind, target, triggerEl) {
  state.modal = { kind, user: kind === 'delete-report' ? null : target, report: kind === 'delete-report' ? target : null, triggerEl };
  els.modal.innerHTML = renderConfirmModalHtml({ locale: state.locale, kind, user: state.modal.user, report: state.modal.report });
  els.modalBackdrop.hidden = false;
  els.modal.hidden = false;
  document.getElementById('adm-modal-cancel')?.addEventListener('click', closeConfirmModal);
  document.getElementById('adm-modal-confirm')?.addEventListener('click', () => void executeModalAction());
  (document.getElementById('adm-modal-confirm-email') || document.getElementById('adm-modal-confirm'))?.focus();
}

function closeConfirmModal() {
  const back = state.modal?.triggerEl;
  state.modal = null;
  els.modalBackdrop.hidden = true;
  els.modal.hidden = true;
  back?.focus?.();
}

async function executeModalAction() {
  const ctx = state.modal;
  if (!ctx) return;
  if (ctx.kind === 'panic-revoke') {
    const res = await apiFetch('/api/admin/sessions/revoke', { method: 'POST', body: { panic: true } });
    closeConfirmModal();
    showToast(res.ok ? `${res.data.revokedCount || 0} ${state.locale === 'en' ? 'sessions revoked.' : 'sesi dicabut.'}` : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) await refreshOverviewAndCurrent();
    return;
  }
  if (ctx.kind === 'reset-progress') {
    const res = await apiFetch(`/api/admin/users/${encodeURIComponent(ctx.user.id)}/reset-progress`, { method: 'POST', body: {} });
    closeConfirmModal();
    showToast(res.ok ? (state.locale === 'en' ? 'User progress reset.' : 'Progres pengguna direset.') : (res.data?.error || 'Error'), !res.ok);
    if (res.ok) { await refreshOverviewAndCurrent(); await openUserDrawer(ctx.user.id); }
    return;
  }
  if (ctx.kind === 'delete-report' && ctx.report) {
    const res = await apiFetch(`/api/admin/reports/${encodeURIComponent(ctx.report.id)}/delete`, { method: 'POST', body: {} });
    if (!res.ok) { showToast(res.data?.error || 'Error', true); return; }
    closeConfirmModal();
    closeUserDrawer();
    showToast(state.locale === 'en' ? 'Report deleted.' : 'Laporan berhasil dihapus.');
    await refreshOverviewAndCurrent();
    return;
  }
  if (ctx.kind === 'delete-user') {
    const confirmEmail = document.getElementById('adm-modal-confirm-email')?.value?.trim() || '';
    const res = await apiFetch(`/api/admin/users/${encodeURIComponent(ctx.user.id)}/delete`, { method: 'POST', body: { confirmEmail } });
    if (!res.ok) { showToast(res.data?.error || 'Error', true); return; }
    closeConfirmModal();
    closeUserDrawer();
    showToast(state.locale === 'en' ? 'Account permanently deleted.' : 'Akun dihapus permanen.');
    await refreshOverviewAndCurrent();
  }
}

async function refreshOverviewAndCurrent() {
  const ov = await apiFetch('/api/admin/overview');
  if (ov.ok) state.overview = ov.data;
  if (state.section !== 'overview' && state.section !== 'system') await loadSectionData(state.section);
  renderActiveSection();
}

async function enterConsole() {
  els.gate.hidden = true;
  els.shell.hidden = false;
  await refreshOverviewAndCurrent();
}

async function bootstrapApp() {
  applyTheme(state.theme, false);
  applyLocale(state.locale);
  showGate('loading');
  const boot = await apiFetch('/api/admin/bootstrap-status');
  if (!boot.ok) { showGate('error', boot.data?.error); return; }
  state.setupInfo = boot.data;
  if (boot.data.needsSetup) { showGate('setup'); return; }
  const me = await apiFetch('/api/auth/me');
  if (!me.ok || !me.data?.user) { showGate('signin'); return; }
  state.user = me.data.user;
  state.csrfToken = me.data.csrfToken || '';
  syncSharedSession(state.user);
  if (state.user.role !== 'owner' && state.user.role !== 'admin') {
    await apiFetch('/api/admin/overview');
    showGate('forbidden');
    return;
  }
  await enterConsole();
}

els.menuToggle?.addEventListener('click', () => toggleMobileSidebar(!els.sidebar.classList.contains('is-open')));
els.sidebarClose?.addEventListener('click', () => toggleMobileSidebar(false));
els.sidebarBackdrop?.addEventListener('click', () => toggleMobileSidebar(false));
els.drawerBackdrop?.addEventListener('click', closeUserDrawer);
els.modalBackdrop?.addEventListener('click', closeConfirmModal);
els.refreshBtn?.addEventListener('click', () => void refreshOverviewAndCurrent());
els.themeBtn?.addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark', true));
document.querySelectorAll('.adm-topbar [data-adm-locale]').forEach(btn => {
  btn.addEventListener('click', () => {
    applyLocale(btn.dataset.admLocale);
    if (!els.shell.hidden) renderActiveSection();
    if (!els.drawer.hidden && state.drawerUserDetail) {
      els.drawer.innerHTML = renderUserDrawerHtml({ locale: state.locale, detail: state.drawerUserDetail, actor: state.user });
      bindUserDrawerEvents();
    } else if (!els.drawer.hidden && state.drawerReport) {
      els.drawer.innerHTML = renderReportDrawerHtml({ locale: state.locale, report: state.drawerReport });
      bindReportDrawerEvents();
    }
  });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (!els.modal.hidden) { closeConfirmModal(); return; }
  if (!els.drawer.hidden) { closeUserDrawer(); return; }
  if (els.sidebar?.classList.contains('is-open')) toggleMobileSidebar(false);
});

void bootstrapApp();
