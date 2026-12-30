import { escapeHtml } from './dashboard-prefs.mjs';
import { getLocale, onLocaleChange } from './i18n.mjs';

const COPY = {
  id: {
    kicker: 'Pusat Bantuan Sapa Asia',
    title: 'Laporkan Masalah & Saran',
    closeLabel: 'Tutup dialog laporan',
    tabCompose: 'Kirim Laporan',
    tabHistory: 'Riwayat Saya',
    categoryLabel: 'Kategori laporan',
    categories: {
      bug: 'Bug / Error',
      content: 'Data / Konten',
      audio: 'Audio / 3D',
      account: 'Kendala Akun',
      suggestion: 'Saran Fitur',
      other: 'Lainnya',
    },
    subjectLabel: 'Judul singkat',
    subjectPh: 'Contoh: Audio sapaan Jepang tidak berbunyi saat diklik',
    messageLabel: 'Detail kendala atau saran',
    messagePh: 'Ceritakan apa yang terjadi, langkah yang dilakukan, atau bagian yang perlu diperbaiki...',
    contextToggle: 'Sertakan info halaman aktif dan perangkat untuk mempermudah pengecekan',
    contextPrefix: 'Konteks:',
    submitBtn: 'Kirim ke Pengurus',
    submittingBtn: 'Mengirim laporan...',
    errSubject: 'Judul laporan minimal 4 karakter.',
    errMessage: 'Jelaskan kendala atau saran minimal 10 karakter.',
    errNetwork: 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.',
    errAuth: 'Sesi akun belum aktif. Masuk terlebih dahulu untuk mengirim laporan.',
    signInLink: 'Masuk ke Akun',
    successBanner: id => `Laporan terkirim (${id}). Pengurus dapat meninjaunya langsung di Console Admin.`,
    historyLoading: 'Memuat riwayat laporan Anda...',
    historyErr: 'Gagal memuat riwayat laporan.',
    retryBtn: 'Coba Lagi',
    historyEmptyTitle: 'Belum ada laporan yang dikirim',
    historyEmptyDesc: 'Jika Anda menemukan bug, data negara yang keliru, atau punya saran fitur, kirim langsung dari sini.',
    historyEmptyCta: 'Buat Laporan Pertama',
    replyLabel: 'Tanggapan Pengurus',
    refreshBtn: 'Segarkan',
    statuses: {
      open: 'Menunggu',
      in_progress: 'Diproses',
      resolved: 'Selesai',
      dismissed: 'Ditutup',
    },
  },
  en: {
    kicker: 'Sapa Asia Help Center',
    title: 'Report an Issue or Suggestion',
    closeLabel: 'Close report dialog',
    tabCompose: 'Submit Report',
    tabHistory: 'My Reports',
    categoryLabel: 'Report category',
    categories: {
      bug: 'Bug / Error',
      content: 'Content / Facts',
      audio: 'Audio / 3D',
      account: 'Account Issue',
      suggestion: 'Feature Idea',
      other: 'Other',
    },
    subjectLabel: 'Short title',
    subjectPh: 'Example: Japanese greeting audio did not play on click',
    messageLabel: 'Issue details or suggestion',
    messagePh: 'Describe what happened, what you clicked, or what should be improved...',
    contextToggle: 'Include current page and device info to help staff investigate',
    contextPrefix: 'Context:',
    submitBtn: 'Send to Staff',
    submittingBtn: 'Sending report...',
    errSubject: 'Report title must be at least 4 characters.',
    errMessage: 'Please describe the issue or idea in at least 10 characters.',
    errNetwork: 'Cannot reach server. Check your connection and try again.',
    errAuth: 'Your account session is not active. Please sign in first to send a report.',
    signInLink: 'Sign In',
    successBanner: id => `Report submitted (${id}). Staff can review it directly in the Admin Console.`,
    historyLoading: 'Loading your report history...',
    historyErr: 'Could not load your report history.',
    retryBtn: 'Try Again',
    historyEmptyTitle: 'No reports submitted yet',
    historyEmptyDesc: 'Found a bug, inaccurate country fact, or have a feature idea? Send it directly here.',
    historyEmptyCta: 'Create First Report',
    replyLabel: 'Staff Response',
    refreshBtn: 'Refresh',
    statuses: {
      open: 'Open',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      dismissed: 'Closed',
    },
  },
};

const SVG_CLOSE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const SVG_SEND = '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 2.5 9.2 10.8M17.5 2.5l-5 15-3.3-6.7-6.7-3.3 15-5Z"/></svg>';

function formatTime(iso, locale) {
  const ts = Date.parse(String(iso || ''));
  if (!Number.isFinite(ts)) return '-';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 1) return locale === 'en' ? 'just now' : 'baru saja';
  if (diffMin < 60) return locale === 'en' ? `${diffMin}m ago` : `${diffMin} mnt lalu`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return locale === 'en' ? `${diffHr}h ago` : `${diffHr} jam lalu`;
  return new Date(ts).toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

function detectDeviceSummary() {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent || '';
  const browser = /Edg\//i.test(ua) ? 'Edge'
    : /Firefox\//i.test(ua) ? 'Firefox'
      : /Chrome\//i.test(ua) ? 'Chrome'
        : /Safari\//i.test(ua) ? 'Safari' : 'Browser';
  const os = /Windows/i.test(ua) ? 'Windows'
    : /iPhone|iPad/i.test(ua) ? 'iOS'
      : /Android/i.test(ua) ? 'Android'
        : /Mac/i.test(ua) ? 'macOS'
          : /Linux/i.test(ua) ? 'Linux' : 'Device';
  const vw = typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : '';
  return vw ? `${browser} / ${os} (${vw})` : `${browser} / ${os}`;
}

export function createReportDialog({ dialogEl, getContextSummary } = {}) {
  if (!dialogEl) return { open: () => {}, close: () => {} };

  const state = {
    tab: 'compose',
    category: 'bug',
    subject: '',
    message: '',
    includeContext: true,
    submitting: false,
    feedback: null,
    authRequired: false,
    historyLoading: false,
    historyError: '',
    reports: [],
    loadedOnce: false,
  };

  function currentCopy() {
    const loc = getLocale() === 'en' ? 'en' : 'id';
    return { loc, t: COPY[loc] };
  }

  function resolvePageContext() {
    const summary = typeof getContextSummary === 'function' ? String(getContextSummary() || '').trim() : '';
    const path = typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/dashboard';
    return summary ? `${summary} (${path})`.slice(0, 160) : path.slice(0, 160);
  }

  async function fetchMyReports() {
    const { t } = currentCopy();
    state.historyLoading = true;
    state.historyError = '';
    render();
    try {
      const res = await fetch('/api/reports/mine', { credentials: 'same-origin', cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      state.historyLoading = false;
      state.loadedOnce = true;
      if (res.status === 401) {
        state.authRequired = true;
        state.historyError = t.errAuth;
        state.reports = [];
      } else if (!res.ok) {
        state.historyError = data?.error || t.historyErr;
      } else {
        state.authRequired = false;
        state.reports = Array.isArray(data?.reports) ? data.reports : [];
      }
    } catch {
      state.historyLoading = false;
      state.historyError = t.errNetwork;
    }
    render();
  }

  async function submitReport() {
    const { t } = currentCopy();
    const subject = state.subject.trim();
    const message = state.message.trim();
    if (subject.length < 4) {
      state.feedback = { ok: false, text: t.errSubject };
      render();
      document.getElementById('rpt-subject')?.focus();
      return;
    }
    if (message.length < 10) {
      state.feedback = { ok: false, text: t.errMessage };
      render();
      document.getElementById('rpt-message')?.focus();
      return;
    }

    state.submitting = true;
    state.feedback = null;
    state.authRequired = false;
    render();

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: state.category,
          subject,
          message,
          pageContext: state.includeContext ? resolvePageContext() : '',
          deviceInfo: state.includeContext ? detectDeviceSummary() : '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      state.submitting = false;
      if (res.status === 401) {
        state.authRequired = true;
        state.feedback = { ok: false, text: data?.error || t.errAuth };
        render();
        return;
      }
      if (!res.ok) {
        state.feedback = { ok: false, text: data?.error || t.errNetwork };
        render();
        return;
      }
      const created = data.report;
      state.subject = '';
      state.message = '';
      state.feedback = { ok: true, text: t.successBanner(created?.id || 'OK') };
      if (created) {
        state.reports = [created, ...state.reports.filter(r => r.id !== created.id)];
        state.loadedOnce = true;
      }
      state.tab = 'history';
      render();
    } catch {
      state.submitting = false;
      state.feedback = { ok: false, text: t.errNetwork };
      render();
    }
  }

  function renderComposeHtml(t) {
    const contextText = resolvePageContext();
    const catKeys = ['bug', 'content', 'audio', 'account', 'suggestion', 'other'];
    const chips = catKeys.map(key => `
      <button type="button" class="rpt-cat-chip${state.category === key ? ' is-active' : ''}" data-rpt-cat="${key}" aria-pressed="${state.category === key ? 'true' : 'false'}">
        ${escapeHtml(t.categories[key])}
      </button>`).join('');
    const fbHtml = state.feedback
      ? `<div class="rpt-alert ${state.feedback.ok ? 'is-ok' : 'is-err'}" role="${state.feedback.ok ? 'status' : 'alert'}">
           <span>${escapeHtml(state.feedback.text)}</span>
           ${state.authRequired ? `<a class="rpt-inline-link" href="/masuk?next=/dashboard">${escapeHtml(t.signInLink)}</a>` : ''}
         </div>`
      : '';
    return `
      ${fbHtml}
      <form id="rpt-compose-form" class="rpt-form" novalidate>
        <div class="rpt-field">
          <span class="rpt-label">${escapeHtml(t.categoryLabel)}</span>
          <div class="rpt-cat-grid" role="group" aria-label="${escapeHtml(t.categoryLabel)}">${chips}</div>
        </div>
        <div class="rpt-field">
          <label class="rpt-label" for="rpt-subject">${escapeHtml(t.subjectLabel)}</label>
          <input id="rpt-subject" class="rpt-input" type="text" maxlength="120" value="${escapeHtml(state.subject)}" placeholder="${escapeHtml(t.subjectPh)}" required>
        </div>
        <div class="rpt-field">
          <div class="rpt-label-row">
            <label class="rpt-label" for="rpt-message">${escapeHtml(t.messageLabel)}</label>
            <span class="rpt-counter" id="rpt-msg-count">${state.message.length} / 1500</span>
          </div>
          <textarea id="rpt-message" class="rpt-textarea" rows="4" maxlength="1500" placeholder="${escapeHtml(t.messagePh)}" required>${escapeHtml(state.message)}</textarea>
        </div>
        <label class="rpt-context-box">
          <input id="rpt-include-ctx" type="checkbox" ${state.includeContext ? 'checked' : ''}>
          <span class="rpt-context-copy">
            <strong>${escapeHtml(t.contextToggle)}</strong>
            <small>${escapeHtml(t.contextPrefix)} ${escapeHtml(contextText)}</small>
          </span>
        </label>
        <div class="rpt-actions">
          <button type="submit" class="rpt-submit-btn" id="rpt-submit-btn" ${state.submitting ? 'disabled' : ''}>
            ${SVG_SEND}
            <span>${escapeHtml(state.submitting ? t.submittingBtn : t.submitBtn)}</span>
          </button>
        </div>
      </form>`;
  }

  function renderHistoryHtml(t, loc) {
    const fbHtml = state.feedback?.ok
      ? `<div class="rpt-alert is-ok" role="status"><span>${escapeHtml(state.feedback.text)}</span></div>`
      : '';
    if (state.historyLoading) {
      return `${fbHtml}<div class="rpt-state"><p>${escapeHtml(t.historyLoading)}</p></div>`;
    }
    if (state.historyError) {
      return `
        ${fbHtml}
        <div class="rpt-state is-err">
          <p>${escapeHtml(state.historyError)}</p>
          <div class="rpt-state-actions">
            ${state.authRequired
              ? `<a class="rpt-submit-btn" href="/masuk?next=/dashboard">${escapeHtml(t.signInLink)}</a>`
              : `<button type="button" class="rpt-ghost-btn" id="rpt-history-retry">${escapeHtml(t.retryBtn)}</button>`}
          </div>
        </div>`;
    }
    if (!state.reports.length) {
      return `
        ${fbHtml}
        <div class="rpt-state">
          <h3>${escapeHtml(t.historyEmptyTitle)}</h3>
          <p>${escapeHtml(t.historyEmptyDesc)}</p>
          <button type="button" class="rpt-submit-btn" id="rpt-empty-compose">${escapeHtml(t.historyEmptyCta)}</button>
        </div>`;
    }
    const items = state.reports.map(r => {
      const statusCls = r.status === 'resolved'
        ? 'is-ok'
        : r.status === 'in_progress'
          ? 'is-progress'
          : r.status === 'dismissed'
            ? 'is-muted'
            : 'is-open';
      const noteHtml = r.adminNote
        ? `<div class="rpt-reply-box">
             <strong>${escapeHtml(t.replyLabel)}${r.handledBy ? ` · ${escapeHtml(r.handledBy)}` : ''}</strong>
             <p>${escapeHtml(r.adminNote)}</p>
           </div>`
        : '';
      return `
        <article class="rpt-ticket">
          <div class="rpt-ticket-top">
            <span class="rpt-pill ${statusCls}">${escapeHtml(t.statuses[r.status] || r.status)}</span>
            <span class="rpt-pill">${escapeHtml(t.categories[r.category] || r.category)}</span>
            <code class="rpt-ticket-id">${escapeHtml(r.id)}</code>
            <time class="rpt-ticket-time">${escapeHtml(formatTime(r.createdAt, loc))}</time>
          </div>
          <h3 class="rpt-ticket-subject">${escapeHtml(r.subject)}</h3>
          <p class="rpt-ticket-msg">${escapeHtml(r.message)}</p>
          ${noteHtml}
        </article>`;
    }).join('');
    const countLabel = loc === 'en'
      ? `${state.reports.length} ${state.reports.length === 1 ? 'report' : 'reports'}`
      : `${state.reports.length} laporan`;
    return `
      ${fbHtml}
      <div class="rpt-history-bar">
        <span class="rpt-history-count">${escapeHtml(countLabel)}</span>
        <button type="button" class="rpt-ghost-btn" id="rpt-history-refresh">${escapeHtml(t.refreshBtn)}</button>
      </div>
      <div class="rpt-ticket-list">${items}</div>`;
  }

  function render() {
    const { loc, t } = currentCopy();
    dialogEl.innerHTML = `
      <div class="rpt-plate" data-i18n-skip>
        <header class="rpt-head">
          <div>
            <span class="rpt-kicker">${escapeHtml(t.kicker)}</span>
            <h2 id="report-dialog-title">${escapeHtml(t.title)}</h2>
          </div>
          <button type="button" class="rpt-close-btn" id="rpt-close-btn" aria-label="${escapeHtml(t.closeLabel)}">${SVG_CLOSE}</button>
        </header>
        <div class="rpt-tabs" role="tablist" aria-label="${escapeHtml(t.title)}">
          <button type="button" role="tab" class="rpt-tab${state.tab === 'compose' ? ' is-active' : ''}" data-rpt-tab="compose" aria-selected="${state.tab === 'compose' ? 'true' : 'false'}">${escapeHtml(t.tabCompose)}</button>
          <button type="button" role="tab" class="rpt-tab${state.tab === 'history' ? ' is-active' : ''}" data-rpt-tab="history" aria-selected="${state.tab === 'history' ? 'true' : 'false'}">${escapeHtml(t.tabHistory)}${state.reports.length ? ` (${state.reports.length})` : ''}</button>
        </div>
        <div class="rpt-body">
          ${state.tab === 'compose' ? renderComposeHtml(t) : renderHistoryHtml(t, loc)}
        </div>
      </div>`;

    document.getElementById('rpt-close-btn')?.addEventListener('click', close);
    dialogEl.querySelectorAll('[data-rpt-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.rptTab;
        if (state.tab === 'history' && !state.loadedOnce) {
          void fetchMyReports();
          return;
        }
        render();
      });
    });

    if (state.tab === 'compose') {
      dialogEl.querySelectorAll('[data-rpt-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.category = btn.dataset.rptCat;
          render();
        });
      });
      document.getElementById('rpt-subject')?.addEventListener('input', e => {
        state.subject = e.target.value;
      });
      document.getElementById('rpt-message')?.addEventListener('input', e => {
        state.message = e.target.value;
        const countEl = document.getElementById('rpt-msg-count');
        if (countEl) countEl.textContent = `${state.message.length} / 1500`;
      });
      document.getElementById('rpt-include-ctx')?.addEventListener('change', e => {
        state.includeContext = Boolean(e.target.checked);
      });
      document.getElementById('rpt-compose-form')?.addEventListener('submit', event => {
        event.preventDefault();
        void submitReport();
      });
    } else {
      document.getElementById('rpt-history-retry')?.addEventListener('click', () => void fetchMyReports());
      document.getElementById('rpt-history-refresh')?.addEventListener('click', () => void fetchMyReports());
      document.getElementById('rpt-empty-compose')?.addEventListener('click', () => {
        state.tab = 'compose';
        state.feedback = null;
        render();
      });
    }
  }

  function open(initialTab = 'compose') {
    state.tab = initialTab === 'history' ? 'history' : 'compose';
    state.feedback = null;
    render();
    if (!dialogEl.open) dialogEl.showModal();
    if (state.tab === 'history') void fetchMyReports();
    else document.getElementById('rpt-subject')?.focus();
  }

  function close() {
    if (dialogEl.open) dialogEl.close();
  }

  dialogEl.addEventListener('click', event => {
    if (event.target === dialogEl) close();
  });

  onLocaleChange(() => {
    if (dialogEl.open) render();
  });

  return { open, close };
}
