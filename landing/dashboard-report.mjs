import { escapeHtml } from './dashboard-prefs.mjs';
import { getLocale, onLocaleChange } from './i18n.mjs';

const CAT_ORDER = ['bug', 'content', 'audio', 'account', 'suggestion', 'other'];

const COPY = {
  id: {
    kicker: 'Meja Laporan Sapa Asia',
    title: 'Laporkan Masalah & Saran',
    subtitle: 'Setiap laporan jadi tiket resmi yang masuk ke pengurus dan bisa dipantau balasannya langsung di Riwayat Saya.',
    closeLabel: 'Tutup dialog laporan',
    flowSteps: [
      { code: '01', label: 'Kirim Tiket', note: 'Pilih topik & detail' },
      { code: '02', label: 'Ditinjau Pengurus', note: 'Dicek via Console Admin' },
      { code: '03', label: 'Balasan & Status', note: 'Muncul di Riwayat Saya' },
    ],
    tabCompose: 'Kirim Laporan',
    tabHistory: 'Riwayat Saya',
    categoryLabel: '1. Pilih topik laporan',
    categories: {
      bug: {
        label: 'Bug / Error',
        short: 'Fitur macet atau layar error',
        guide: 'Gunakan untuk tombol tidak merespons, tampilan terpotong, atau pesan error saat menjelajah dashboard.',
        subjectPh: 'Contoh: Tombol lanjut di Quest tidak merespons setelah ronde 2',
        messagePh: 'Ceritakan bagian yang diklik, apa yang muncul di layar, dan apakah terjadi berulang...',
        prompts: ['Tombol tidak merespons', 'Tampilan terpotong di layar HP', 'Halaman gagal dimuat'],
      },
      content: {
        label: 'Data / Konten',
        short: 'Fakta negara atau terjemahan',
        guide: 'Gunakan jika menemukan kesalahan fakta negara, ejaan aksara, terjemahan ID/EN, atau catatan etika budaya.',
        subjectPh: 'Contoh: Terjemahan frasa sapaan Thailand pada topik 2 kurang tepat',
        messagePh: 'Sebutkan nama negara atau bagian materi, teks yang tampil sekarang, dan perbaikan yang disarankan...',
        prompts: ['Terjemahan ID/EN keliru', 'Fakta negara perlu koreksi', 'Teks masih campur bahasa'],
      },
      audio: {
        label: 'Audio / 3D',
        short: 'Suara pelafalan, Atlas, Pulau 3D',
        guide: 'Gunakan untuk audio pelafalan tidak berbunyi, suara terpotong, atau kendala tampilan Atlas 3D / Pulau Festival.',
        subjectPh: 'Contoh: Audio pelafalan Jepang tidak berbunyi saat tombol speaker diklik',
        messagePh: 'Sebutkan negara atau minigame terkait, apakah suara benar-benar bisu, dan perangkat yang dipakai...',
        prompts: ['Audio pelafalan tidak bunyi', 'Atlas 3D terasa berat / lag', 'Pulau Festival 3D gagal tampil'],
      },
      account: {
        label: 'Kendala Akun',
        short: 'Login, paspor, atau progres',
        guide: 'Otomatis ditandai prioritas tinggi. Gunakan untuk kendala masuk akun, sinkronisasi paspor, atau progres belajar.',
        priorityTag: 'Prioritas Tinggi',
        subjectPh: 'Contoh: Progres stempel paspor tidak tersimpan setelah memuat ulang',
        messagePh: 'Jelaskan metode masuk yang dipakai (demo / email / Google) dan progres yang tidak tersimpan...',
        prompts: ['Gagal masuk ke akun', 'Progres belajar tidak tersimpan', 'Profil atau avatar gagal diubah'],
      },
      suggestion: {
        label: 'Saran Fitur',
        short: 'Ide fitur atau perbaikan baru',
        guide: 'Punya usulan minigame baru, tambahan kursus bahasa, atau peningkatan kenyamanan? Tulis langsung di sini.',
        subjectPh: 'Contoh: Tambahkan mode latihan cepat khusus aksara Hiragana',
        messagePh: 'Jelaskan ide fitur yang diinginkan dan bagaimana fitur itu membantu pengalaman belajarmu...',
        prompts: ['Usul minigame atau kuis baru', 'Perbaikan tampilan & navigasi', 'Tambah latihan bahasa'],
      },
      other: {
        label: 'Lainnya',
        short: 'Pertanyaan atau hal umum',
        guide: 'Untuk pertanyaan umum seputar penggunaan Sapa Asia atau masukan lain di luar lima topik di atas.',
        subjectPh: 'Contoh: Pertanyaan tentang cara kerja Tantangan Harian',
        messagePh: 'Tulis pertanyaan atau pesanmu secara singkat agar pengurus mudah membantu...',
        prompts: ['Pertanyaan penggunaan fitur', 'Masukan umum untuk tim'],
      },
    },
    quickLabel: 'Isi cepat judul:',
    subjectLabel: '2. Judul singkat',
    messageLabel: '3. Ceritakan detailnya',
    minCharsHint: (len, min) => (len >= min ? 'Siap dikirim' : `Minimal ${min} karakter`),
    contextToggle: 'Lampirkan info halaman aktif & perangkat',
    contextSub: 'Membantu pengurus menemukan lokasi kendala lebih cepat tanpa menebak.',
    contextOn: 'Dilampirkan',
    contextOff: 'Tidak dilampirkan',
    contextPrefix: 'Halaman:',
    submitBtn: 'Kirim Tiket Laporan',
    submittingBtn: 'Mengirim tiket...',
    errSubject: 'Judul laporan minimal 4 karakter agar mudah diidentifikasi.',
    errMessage: 'Jelaskan detail kendala atau saran minimal 10 karakter.',
    errNetwork: 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.',
    errAuth: 'Sesi akun belum aktif. Masuk terlebih dahulu agar laporan bisa dicatat atas akunmu.',
    signInLink: 'Masuk ke Akun',
    successBanner: id => `Tiket ${id} berhasil dikirim. Pengurus akan meninjaunya di Console Admin dan membalas di sini.`,
    justSentTag: 'Baru dikirim',
    historyLoading: 'Memuat daftar tiket laporan Anda...',
    historyErr: 'Gagal memuat riwayat laporan.',
    retryBtn: 'Coba Lagi',
    historyEmptyTitle: 'Belum ada tiket laporan',
    historyEmptyDesc: 'Saat Anda mengirim bug, koreksi data negara, atau saran fitur, nomor tiket dan tanggapan pengurus akan muncul di sini.',
    historyEmptyCta: 'Buat Laporan Pertama',
    filterEmptyTitle: 'Tidak ada tiket pada status ini',
    filterEmptyDesc: 'Coba pilih filter Semua untuk melihat seluruh riwayat laporan Anda.',
    filterResetBtn: 'Tampilkan Semua',
    replyLabel: 'Tanggapan Pengurus',
    waitingReply: 'Tiket sudah tercatat di antrean pengurus. Pantau tab ini untuk melihat pembaruan status atau balasan.',
    contextTag: 'Lokasi:',
    refreshBtn: 'Segarkan',
    filters: {
      all: 'Semua',
      open: 'Menunggu',
      in_progress: 'Diproses',
      resolved: 'Selesai',
    },
    statuses: {
      open: 'Menunggu',
      in_progress: 'Diproses',
      resolved: 'Selesai',
      dismissed: 'Ditutup',
    },
    stepper: {
      received: 'Diterima',
      review: 'Ditinjau',
      done: 'Selesai',
      closed: 'Ditutup',
    },
  },
  en: {
    kicker: 'Sapa Asia Report Desk',
    title: 'Report an Issue or Idea',
    subtitle: 'Every submission becomes a tracked ticket routed to staff, with status updates and replies inside My Reports.',
    closeLabel: 'Close report dialog',
    flowSteps: [
      { code: '01', label: 'Submit Ticket', note: 'Pick topic & details' },
      { code: '02', label: 'Staff Review', note: 'Triaged in Admin Console' },
      { code: '03', label: 'Status & Reply', note: 'Tracked in My Reports' },
    ],
    tabCompose: 'Submit Report',
    tabHistory: 'My Reports',
    categoryLabel: '1. Choose a report topic',
    categories: {
      bug: {
        label: 'Bug / Error',
        short: 'Broken button or screen error',
        guide: 'Use this for unresponsive controls, clipped layouts, or errors while exploring the dashboard.',
        subjectPh: 'Example: Quest next button stopped responding after round 2',
        messagePh: 'Describe what you clicked, what happened on screen, and whether it repeats...',
        prompts: ['Button does not respond', 'Layout clipped on mobile', 'Page failed to load'],
      },
      content: {
        label: 'Content / Facts',
        short: 'Country facts or translations',
        guide: 'Use this if you spot inaccurate country facts, script typos, EN/ID translation leaks, or etiquette notes.',
        subjectPh: 'Example: Thai greeting translation in topic 2 looks inaccurate',
        messagePh: 'Mention the country or lesson section, what text appears now, and the suggested correction...',
        prompts: ['Translation or typo issue', 'Country fact needs correction', 'Mixed language text'],
      },
      audio: {
        label: 'Audio / 3D',
        short: 'Pronunciation, Atlas, 3D Island',
        guide: 'Use this for silent pronunciation clips, cut-off audio, or rendering issues in 3D Atlas / Festival Island.',
        subjectPh: 'Example: Japanese greeting audio did not play when clicking speaker',
        messagePh: 'Mention the country or minigame involved, whether sound is completely silent, and your device...',
        prompts: ['Pronunciation audio silent', '3D Atlas feels slow / laggy', '3D Island failed to render'],
      },
      account: {
        label: 'Account Issue',
        short: 'Sign in, passport, or progress',
        guide: 'Automatically marked high priority. Use this for login problems, passport sync, or saved learning progress.',
        priorityTag: 'High Priority',
        subjectPh: 'Example: Passport stamp progress disappeared after reload',
        messagePh: 'Share your sign-in method (demo / email / Google) and which progress was not saved...',
        prompts: ['Unable to sign in', 'Learning progress not saved', 'Profile or avatar update failed'],
      },
      suggestion: {
        label: 'Feature Idea',
        short: 'New ideas or improvements',
        guide: 'Have an idea for a new minigame, extra language drills, or smoother navigation? Share it directly here.',
        subjectPh: 'Example: Add a quick flashcard drill for Hiragana characters',
        messagePh: 'Describe your idea and how it would make exploring Asia more helpful or enjoyable...',
        prompts: ['New minigame or quiz idea', 'UI & navigation improvement', 'Extra language practice'],
      },
      other: {
        label: 'Other',
        short: 'General questions or feedback',
        guide: 'For general questions about using Sapa Asia or feedback outside the five categories above.',
        subjectPh: 'Example: Question about how Daily Challenge streaks work',
        messagePh: 'Write your question or message clearly so staff can help you faster...',
        prompts: ['Question about a feature', 'General feedback for the team'],
      },
    },
    quickLabel: 'Quick title starters:',
    subjectLabel: '2. Short title',
    messageLabel: '3. Share the details',
    minCharsHint: (len, min) => (len >= min ? 'Ready to send' : `Min ${min} chars`),
    contextToggle: 'Attach active page & device info',
    contextSub: 'Helps staff pinpoint where the issue happened without guesswork.',
    contextOn: 'Attached',
    contextOff: 'Not attached',
    contextPrefix: 'Page:',
    submitBtn: 'Send Report Ticket',
    submittingBtn: 'Sending ticket...',
    errSubject: 'Report title must be at least 4 characters.',
    errMessage: 'Please describe the issue or idea in at least 10 characters.',
    errNetwork: 'Cannot reach server. Check your connection and try again.',
    errAuth: 'Your account session is not active. Sign in first so your ticket can be tracked.',
    signInLink: 'Sign In',
    successBanner: id => `Ticket ${id} submitted. Staff can review it in the Admin Console and reply here.`,
    justSentTag: 'Just sent',
    historyLoading: 'Loading your report tickets...',
    historyErr: 'Could not load your report history.',
    retryBtn: 'Try Again',
    historyEmptyTitle: 'No report tickets yet',
    historyEmptyDesc: 'When you report a bug, fact correction, or feature idea, your ticket number and staff responses will appear here.',
    historyEmptyCta: 'Create First Report',
    filterEmptyTitle: 'No tickets in this status',
    filterEmptyDesc: 'Switch back to All to view your full report history.',
    filterResetBtn: 'Show All',
    replyLabel: 'Staff Response',
    waitingReply: 'Your ticket is in the staff queue. Check back here for status updates or a direct reply.',
    contextTag: 'Location:',
    refreshBtn: 'Refresh',
    filters: {
      all: 'All',
      open: 'Open',
      in_progress: 'In Progress',
      resolved: 'Resolved',
    },
    statuses: {
      open: 'Open',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      dismissed: 'Closed',
    },
    stepper: {
      received: 'Received',
      review: 'In Review',
      done: 'Resolved',
      closed: 'Closed',
    },
  },
};

const SVG = {
  close: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>',
  send: '<svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 2.5 9.2 10.8M17.5 2.5l-5 15-3.3-6.7-6.7-3.3 15-5Z"/></svg>',
  refresh: '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.5 10a6.5 6.5 0 1 1-1.6-4.3"/><path d="M16.5 3.5v3.2h-3.2"/></svg>',
  check: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.2 3 3 6-6.4"/></svg>',
  pin: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 14s4.5-3.7 4.5-7.4a4.5 4.5 0 1 0-9 0C3.5 10.3 8 14 8 14Z"/><circle cx="8" cy="6.6" r="1.4"/></svg>',
  inbox: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7"/><path d="M4 13h4.5l1.6 2.5h3.8L15.5 13H20v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5Z"/></svg>',
  arrow: '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h9m-3.5-3.5L12.5 8 9 11.5"/></svg>',
  cat: {
    bug: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 6.5a2.5 2.5 0 0 1 5 0v.5h-5v-.5ZM6 9.5A4 4 0 0 1 10 7a4 4 0 0 1 4 2.5V13a4 4 0 0 1-8 0V9.5Z"/><path d="M3.5 9.5H6m8 0h2.5M4 13.5l2-.8m8 0 2 .8M6.5 4.2 5.2 3m8.3 1.2L14.8 3"/></svg>',
    content: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H10v13H5.5A1.5 1.5 0 0 0 4 17.5v-13ZM16 4.5A1.5 1.5 0 0 0 14.5 3H10v13h4.5a1.5 1.5 0 0 1 1.5 1.5v-13Z"/></svg>',
    audio: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h3l4-3.3v10.6l-4-3.3h-3V8Z"/><path d="M13.5 7.2a4 4 0 0 1 0 5.6M15.8 5a7 7 0 0 1 0 10"/></svg>',
    account: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="6.8" r="3"/><path d="M4.2 16.5a5.8 5.8 0 0 1 11.6 0"/></svg>',
    suggestion: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.8a5 5 0 0 0-3 9c.6.5 1 1.2 1 2h4c0-.8.4-1.5 1-2a5 5 0 0 0-3-9ZM8 16.5h4"/></svg>',
    other: '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h9A1.5 1.5 0 0 1 16 5.5v6A1.5 1.5 0 0 1 14.5 13H9l-3.5 3v-3H5.5A1.5 1.5 0 0 1 4 11.5v-6Z"/></svg>',
  },
};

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

function retriggerAnim(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function renderStepperHtml(status, t) {
  const isDismissed = status === 'dismissed';
  const stepIndex = status === 'resolved' || isDismissed ? 2 : status === 'in_progress' ? 1 : 0;
  const finalLabel = isDismissed ? t.stepper.closed : t.stepper.done;
  const nodes = [t.stepper.received, t.stepper.review, finalLabel];
  return `
    <ol class="rpt-stepper${isDismissed ? ' is-dismissed' : ''}" aria-label="Status">
      ${nodes.map((label, idx) => {
        const cls = idx < stepIndex ? 'is-done' : idx === stepIndex ? 'is-current' : '';
        return `<li class="rpt-step ${cls}"><span class="rpt-step-dot">${idx < stepIndex ? SVG.check : idx + 1}</span><span>${escapeHtml(label)}</span></li>`;
      }).join('')}
    </ol>`;
}

function renderTicketCard(r, idx, t, loc, justCreatedId) {
  const statusCls = r.status === 'resolved' ? 'is-ok'
    : r.status === 'in_progress' ? 'is-progress'
      : r.status === 'dismissed' ? 'is-muted' : 'is-open';
  const catMeta = t.categories[r.category] || { label: r.category };
  const isNew = justCreatedId && r.id === justCreatedId;
  const ctxHtml = r.pageContext
    ? `<div class="rpt-ticket-ctx">${SVG.pin}<span>${escapeHtml(t.contextTag)} ${escapeHtml(r.pageContext)}</span></div>`
    : '';
  const noteHtml = r.adminNote
    ? `<div class="rpt-reply-box">
         <strong>${escapeHtml(t.replyLabel)}${r.handledBy ? ` · ${escapeHtml(r.handledBy)}` : ''}</strong>
         <p>${escapeHtml(r.adminNote)}</p>
       </div>`
    : (r.status === 'open' || r.status === 'in_progress')
      ? `<div class="rpt-waiting-note">${escapeHtml(t.waitingReply)}</div>`
      : '';
  return `
    <article class="rpt-ticket${isNew ? ' is-just-created' : ''}" style="--rpt-stagger:${Math.min(idx, 6)}">
      <div class="rpt-ticket-top">
        <span class="rpt-pill ${statusCls}">${escapeHtml(t.statuses[r.status] || r.status)}</span>
        <span class="rpt-pill rpt-pill-cat">${SVG.cat[r.category] || SVG.cat.other}<span>${escapeHtml(catMeta.label)}</span></span>
        ${isNew ? `<span class="rpt-pill is-new">${escapeHtml(t.justSentTag)}</span>` : ''}
        <code class="rpt-ticket-id">${escapeHtml(r.id)}</code>
        <time class="rpt-ticket-time">${escapeHtml(formatTime(r.createdAt, loc))}</time>
      </div>
      ${renderStepperHtml(r.status, t)}
      <h3 class="rpt-ticket-subject">${escapeHtml(r.subject)}</h3>
      <p class="rpt-ticket-msg">${escapeHtml(r.message)}</p>
      ${ctxHtml}
      ${noteHtml}
    </article>`;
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
    historyFilter: 'all',
    reports: [],
    loadedOnce: false,
    justCreatedId: '',
    closing: false,
    shellLocale: '',
  };

  let closeTimer = 0;

  function currentCopy() {
    const loc = getLocale() === 'en' ? 'en' : 'id';
    return { loc, t: COPY[loc] };
  }

  function resolvePageContext() {
    const summary = typeof getContextSummary === 'function' ? String(getContextSummary() || '').trim() : '';
    const path = typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/dashboard';
    return summary ? `${summary} (${path})`.slice(0, 160) : path.slice(0, 160);
  }

  function renderShell() {
    const { loc, t } = currentCopy();
    const flowHtml = t.flowSteps.map((step, idx) => `
      <div class="rpt-flow-item">
        <span class="rpt-flow-num">${escapeHtml(step.code)}</span>
        <span class="rpt-flow-text">
          <strong>${escapeHtml(step.label)}</strong>
          <small>${escapeHtml(step.note)}</small>
        </span>
      </div>${idx < t.flowSteps.length - 1 ? `<span class="rpt-flow-sep" aria-hidden="true">${SVG.arrow}</span>` : ''}`).join('');

    dialogEl.innerHTML = `
      <div class="rpt-plate" data-i18n-skip>
        <header class="rpt-head">
          <div class="rpt-head-copy">
            <span class="rpt-kicker">${escapeHtml(t.kicker)}</span>
            <h2 id="report-dialog-title">${escapeHtml(t.title)}</h2>
            <p class="rpt-subtitle">${escapeHtml(t.subtitle)}</p>
          </div>
          <button type="button" class="rpt-close-btn" id="rpt-close-btn" aria-label="${escapeHtml(t.closeLabel)}">${SVG.close}</button>
        </header>
        <div class="rpt-flow-strip" aria-label="${escapeHtml(t.kicker)}">${flowHtml}</div>
        <div class="rpt-tabs" role="tablist" aria-label="${escapeHtml(t.title)}">
          <span class="rpt-tab-indicator" id="rpt-tab-indicator" aria-hidden="true"></span>
          <button type="button" role="tab" class="rpt-tab" data-rpt-tab="compose" aria-selected="true">${escapeHtml(t.tabCompose)}</button>
          <button type="button" role="tab" class="rpt-tab" data-rpt-tab="history" aria-selected="false">
            <span id="rpt-history-tab-label">${escapeHtml(t.tabHistory)}</span>
            <span class="rpt-tab-badge" id="rpt-history-badge" hidden>0</span>
          </button>
        </div>
        <div class="rpt-body" id="rpt-body" role="tabpanel"></div>
      </div>`;

    state.shellLocale = loc;
    document.getElementById('rpt-close-btn')?.addEventListener('click', close);
    dialogEl.querySelectorAll('[data-rpt-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.rptTab));
    });
    syncTabBar();
  }

  function syncTabBar() {
    const isHistory = state.tab === 'history';
    const indicator = document.getElementById('rpt-tab-indicator');
    if (indicator) indicator.style.transform = `translateX(${isHistory ? '100%' : '0%'})`;
    dialogEl.querySelectorAll('[data-rpt-tab]').forEach(btn => {
      const active = btn.dataset.rptTab === state.tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const badge = document.getElementById('rpt-history-badge');
    if (badge) {
      badge.textContent = String(state.reports.length);
      badge.hidden = state.reports.length === 0;
    }
  }

  function renderCategoryGuideInner(t) {
    const cat = t.categories[state.category] || t.categories.bug;
    const prioHtml = cat.priorityTag
      ? `<span class="rpt-guide-prio">${escapeHtml(cat.priorityTag)}</span>`
      : '';
    const promptsHtml = (cat.prompts || []).map(p => `
      <button type="button" class="rpt-prompt-chip" data-rpt-prompt="${escapeHtml(p)}">+ ${escapeHtml(p)}</button>`).join('');
    return `
      <div class="rpt-guide-head">
        <span class="rpt-guide-icon">${SVG.cat[state.category] || SVG.cat.other}</span>
        <div class="rpt-guide-copy">
          <div class="rpt-guide-title-row">
            <strong>${escapeHtml(cat.label)}</strong>
            ${prioHtml}
          </div>
          <p>${escapeHtml(cat.guide)}</p>
        </div>
      </div>
      <div class="rpt-prompts-row">
        <span class="rpt-prompts-label">${escapeHtml(t.quickLabel)}</span>
        <div class="rpt-prompts-list">${promptsHtml}</div>
      </div>`;
  }

  function bindPromptChips(container) {
    container?.querySelectorAll('[data-rpt-prompt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const promptText = btn.dataset.rptPrompt || '';
        state.subject = promptText;
        const subjectEl = document.getElementById('rpt-subject');
        if (subjectEl) {
          subjectEl.value = promptText;
          retriggerAnim(subjectEl, 'is-pulse');
        }
        retriggerAnim(btn, 'is-picked');
        updateCounters();
        document.getElementById('rpt-message')?.focus();
      });
    });
  }

  function updateCounters() {
    const { t } = currentCopy();
    const countEl = document.getElementById('rpt-msg-count');
    if (countEl) {
      countEl.textContent = `${state.message.length} / 1500`;
      countEl.classList.toggle('is-ready', state.message.trim().length >= 10);
    }
    const hintEl = document.getElementById('rpt-msg-hint');
    if (hintEl) {
      const ok = state.message.trim().length >= 10;
      hintEl.textContent = t.minCharsHint(state.message.trim().length, 10);
      hintEl.classList.toggle('is-ready', ok);
    }
  }

  function renderComposeBody(t) {
    const contextText = resolvePageContext();
    const activeCat = t.categories[state.category] || t.categories.bug;
    const chips = CAT_ORDER.map(key => {
      const c = t.categories[key];
      const active = state.category === key;
      return `
        <button type="button" class="rpt-cat-chip${active ? ' is-active' : ''}" data-rpt-cat="${key}" aria-pressed="${active ? 'true' : 'false'}">
          <span class="rpt-cat-ico">${SVG.cat[key]}</span>
          <span class="rpt-cat-text">
            <strong>${escapeHtml(c.label)}</strong>
            <small>${escapeHtml(c.short)}</small>
          </span>
        </button>`;
    }).join('');
    const fbHtml = state.feedback
      ? `<div class="rpt-alert ${state.feedback.ok ? 'is-ok' : 'is-err'}" id="rpt-alert" role="${state.feedback.ok ? 'status' : 'alert'}">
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
        <div class="rpt-guide-card" id="rpt-guide-card">${renderCategoryGuideInner(t)}</div>
        <div class="rpt-field">
          <label class="rpt-label" for="rpt-subject">${escapeHtml(t.subjectLabel)}</label>
          <input id="rpt-subject" class="rpt-input" type="text" maxlength="120" value="${escapeHtml(state.subject)}" placeholder="${escapeHtml(activeCat.subjectPh)}" required>
        </div>
        <div class="rpt-field">
          <div class="rpt-label-row">
            <label class="rpt-label" for="rpt-message">${escapeHtml(t.messageLabel)}</label>
            <div class="rpt-meta-row">
              <span class="rpt-hint-pill${state.message.trim().length >= 10 ? ' is-ready' : ''}" id="rpt-msg-hint">${escapeHtml(t.minCharsHint(state.message.trim().length, 10))}</span>
              <span class="rpt-counter${state.message.trim().length >= 10 ? ' is-ready' : ''}" id="rpt-msg-count">${state.message.length} / 1500</span>
            </div>
          </div>
          <textarea id="rpt-message" class="rpt-textarea" rows="4" maxlength="1500" placeholder="${escapeHtml(activeCat.messagePh)}" required>${escapeHtml(state.message)}</textarea>
        </div>
        <label class="rpt-context-box${state.includeContext ? ' is-on' : ''}" id="rpt-context-box">
          <input id="rpt-include-ctx" type="checkbox" ${state.includeContext ? 'checked' : ''}>
          <span class="rpt-context-copy">
            <span class="rpt-context-head">
              <strong>${escapeHtml(t.contextToggle)}</strong>
              <span class="rpt-ctx-badge" id="rpt-ctx-badge">${escapeHtml(state.includeContext ? t.contextOn : t.contextOff)}</span>
            </span>
            <small class="rpt-context-sub">${escapeHtml(t.contextSub)}</small>
            <small class="rpt-context-val">${SVG.pin}<span>${escapeHtml(t.contextPrefix)} ${escapeHtml(contextText)}</span></small>
          </span>
        </label>
        <div class="rpt-actions">
          <button type="submit" class="rpt-submit-btn${state.submitting ? ' is-loading' : ''}" id="rpt-submit-btn" ${state.submitting ? 'disabled' : ''}>
            <span class="rpt-btn-ico">${SVG.send}</span>
            <span>${escapeHtml(state.submitting ? t.submittingBtn : t.submitBtn)}</span>
          </button>
        </div>
      </form>`;
  }

  function renderHistoryBody(t, loc) {
    const fbHtml = state.feedback?.ok
      ? `<div class="rpt-alert is-ok" id="rpt-alert" role="status"><span>${escapeHtml(state.feedback.text)}</span></div>`
      : '';
    if (state.historyLoading) {
      return `
        ${fbHtml}
        <div class="rpt-loading-wrap" role="status" aria-live="polite">
          <p class="rpt-loading-label">${escapeHtml(t.historyLoading)}</p>
          <div class="rpt-skel-card"></div>
          <div class="rpt-skel-card is-short"></div>
        </div>`;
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
          <span class="rpt-state-ico">${SVG.inbox}</span>
          <h3>${escapeHtml(t.historyEmptyTitle)}</h3>
          <p>${escapeHtml(t.historyEmptyDesc)}</p>
          <button type="button" class="rpt-submit-btn" id="rpt-empty-compose">${escapeHtml(t.historyEmptyCta)}</button>
        </div>`;
    }

    const filterKeys = ['all', 'open', 'in_progress', 'resolved'];
    const filtered = state.historyFilter === 'all'
      ? state.reports
      : state.reports.filter(r => r.status === state.historyFilter);
    const filtersHtml = filterKeys.map(k => {
      const count = k === 'all' ? state.reports.length : state.reports.filter(r => r.status === k).length;
      const active = state.historyFilter === k;
      return `
        <button type="button" class="rpt-filter-pill${active ? ' is-active' : ''}" data-rpt-filter="${k}" aria-pressed="${active ? 'true' : 'false'}">
          ${escapeHtml(t.filters[k])} <span class="rpt-filter-num">${count}</span>
        </button>`;
    }).join('');

    const listHtml = filtered.length
      ? `<div class="rpt-ticket-list">${filtered.map((r, idx) => renderTicketCard(r, idx, t, loc, state.justCreatedId)).join('')}</div>`
      : `<div class="rpt-state">
           <h3>${escapeHtml(t.filterEmptyTitle)}</h3>
           <p>${escapeHtml(t.filterEmptyDesc)}</p>
           <button type="button" class="rpt-ghost-btn" id="rpt-filter-reset">${escapeHtml(t.filterResetBtn)}</button>
         </div>`;

    return `
      ${fbHtml}
      <div class="rpt-history-bar">
        <div class="rpt-filter-row" role="group" aria-label="Filter">${filtersHtml}</div>
        <button type="button" class="rpt-ghost-btn" id="rpt-history-refresh">${SVG.refresh}<span>${escapeHtml(t.refreshBtn)}</span></button>
      </div>
      ${listHtml}`;
  }

  function handleCategoryPick(key, btn) {
    if (state.category === key) {
      retriggerAnim(btn, 'is-pop');
      return;
    }
    state.category = key;
    const { t } = currentCopy();
    const cat = t.categories[key] || t.categories.bug;
    dialogEl.querySelectorAll('[data-rpt-cat]').forEach(chip => {
      const active = chip.dataset.rptCat === key;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    retriggerAnim(btn, 'is-pop');

    const guideCard = document.getElementById('rpt-guide-card');
    if (guideCard) {
      guideCard.innerHTML = renderCategoryGuideInner(t);
      retriggerAnim(guideCard, 'is-swap');
      bindPromptChips(guideCard);
    }
    const subjectEl = document.getElementById('rpt-subject');
    const messageEl = document.getElementById('rpt-message');
    if (subjectEl) subjectEl.placeholder = cat.subjectPh;
    if (messageEl) messageEl.placeholder = cat.messagePh;
  }

  function renderBody(direction = '') {
    const { loc, t } = currentCopy();
    if (state.shellLocale !== loc || !document.getElementById('rpt-body')) {
      renderShell();
    }
    syncTabBar();
    const bodyEl = document.getElementById('rpt-body');
    if (!bodyEl) return;

    bodyEl.innerHTML = state.tab === 'compose' ? renderComposeBody(t) : renderHistoryBody(t, loc);
    if (direction) {
      bodyEl.classList.remove('is-enter-left', 'is-enter-right');
      void bodyEl.offsetWidth;
      bodyEl.classList.add(direction === 'right' ? 'is-enter-right' : 'is-enter-left');
    }

    if (state.tab === 'compose') {
      dialogEl.querySelectorAll('[data-rpt-cat]').forEach(btn => {
        btn.addEventListener('click', () => handleCategoryPick(btn.dataset.rptCat, btn));
      });
      bindPromptChips(document.getElementById('rpt-guide-card'));
      document.getElementById('rpt-subject')?.addEventListener('input', e => {
        state.subject = e.target.value;
      });
      document.getElementById('rpt-message')?.addEventListener('input', e => {
        state.message = e.target.value;
        updateCounters();
      });
      document.getElementById('rpt-include-ctx')?.addEventListener('change', e => {
        state.includeContext = Boolean(e.target.checked);
        const box = document.getElementById('rpt-context-box');
        const badge = document.getElementById('rpt-ctx-badge');
        box?.classList.toggle('is-on', state.includeContext);
        if (badge) {
          badge.textContent = state.includeContext ? t.contextOn : t.contextOff;
          retriggerAnim(badge, 'is-pop');
        }
      });
      document.getElementById('rpt-compose-form')?.addEventListener('submit', event => {
        event.preventDefault();
        void submitReport();
      });
    } else {
      document.getElementById('rpt-history-retry')?.addEventListener('click', () => void fetchMyReports());
      document.getElementById('rpt-history-refresh')?.addEventListener('click', e => {
        retriggerAnim(e.currentTarget.querySelector('svg'), 'is-spin');
        void fetchMyReports();
      });
      document.getElementById('rpt-empty-compose')?.addEventListener('click', () => switchTab('compose'));
      document.getElementById('rpt-filter-reset')?.addEventListener('click', () => {
        state.historyFilter = 'all';
        renderBody();
      });
      dialogEl.querySelectorAll('[data-rpt-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.historyFilter = btn.dataset.rptFilter || 'all';
          renderBody();
        });
      });
    }
  }

  function switchTab(nextTab) {
    const target = nextTab === 'history' ? 'history' : 'compose';
    if (state.tab === target) return;
    const dir = target === 'history' ? 'right' : 'left';
    state.tab = target;
    if (target === 'compose') state.feedback = null;
    if (target === 'history' && !state.loadedOnce) {
      syncTabBar();
      void fetchMyReports(dir);
      return;
    }
    renderBody(dir);
  }

  async function fetchMyReports(direction = '') {
    const { t } = currentCopy();
    state.historyLoading = true;
    state.historyError = '';
    renderBody(direction);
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
    renderBody();
  }

  async function submitReport() {
    const { t } = currentCopy();
    const subject = state.subject.trim();
    const message = state.message.trim();
    if (subject.length < 4) {
      state.feedback = { ok: false, text: t.errSubject };
      renderBody();
      const el = document.getElementById('rpt-subject');
      el?.focus();
      retriggerAnim(el, 'is-shake');
      retriggerAnim(document.getElementById('rpt-alert'), 'is-shake');
      return;
    }
    if (message.length < 10) {
      state.feedback = { ok: false, text: t.errMessage };
      renderBody();
      const el = document.getElementById('rpt-message');
      el?.focus();
      retriggerAnim(el, 'is-shake');
      retriggerAnim(document.getElementById('rpt-alert'), 'is-shake');
      return;
    }

    state.submitting = true;
    state.feedback = null;
    state.authRequired = false;
    renderBody();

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
        renderBody();
        retriggerAnim(document.getElementById('rpt-alert'), 'is-shake');
        return;
      }
      if (!res.ok) {
        state.feedback = { ok: false, text: data?.error || t.errNetwork };
        renderBody();
        retriggerAnim(document.getElementById('rpt-alert'), 'is-shake');
        return;
      }
      const created = data.report;
      state.subject = '';
      state.message = '';
      state.historyFilter = 'all';
      state.justCreatedId = created?.id || '';
      state.feedback = { ok: true, text: t.successBanner(created?.id || 'OK') };
      if (created) {
        state.reports = [created, ...state.reports.filter(r => r.id !== created.id)];
        state.loadedOnce = true;
      }
      state.tab = 'history';
      renderBody('right');
    } catch {
      state.submitting = false;
      state.feedback = { ok: false, text: t.errNetwork };
      renderBody();
      retriggerAnim(document.getElementById('rpt-alert'), 'is-shake');
    }
  }

  function open(initialTab = 'compose') {
    window.clearTimeout(closeTimer);
    state.closing = false;
    dialogEl.classList.remove('is-closing');
    state.tab = initialTab === 'history' ? 'history' : 'compose';
    state.feedback = null;
    state.justCreatedId = '';
    renderShell();
    renderBody();
    if (!dialogEl.open) dialogEl.showModal();
    requestAnimationFrame(() => {
      dialogEl.classList.add('is-open');
    });
    if (state.tab === 'history') void fetchMyReports();
    else document.getElementById('rpt-subject')?.focus();
  }

  function finishClose() {
    window.clearTimeout(closeTimer);
    state.closing = false;
    dialogEl.classList.remove('is-open', 'is-closing');
    if (dialogEl.open) dialogEl.close();
  }

  function close() {
    if (!dialogEl.open || state.closing) return;
    const reduced = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      finishClose();
      return;
    }
    state.closing = true;
    dialogEl.classList.remove('is-open');
    dialogEl.classList.add('is-closing');
    closeTimer = window.setTimeout(finishClose, 200);
  }

  dialogEl.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });

  dialogEl.addEventListener('click', event => {
    if (event.target === dialogEl) close();
  });

  onLocaleChange(() => {
    if (dialogEl.open) {
      renderShell();
      renderBody();
    }
  });

  return { open, close };
}
