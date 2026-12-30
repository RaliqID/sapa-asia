export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ICONS = {
  overview: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="11" y="3" width="6" height="4" rx="1.5"/><rect x="11" y="9.5" width="6" height="7.5" rx="1.5"/><rect x="3" y="11.5" width="6" height="5.5" rx="1.5"/></svg>',
  users: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="6.8" r="2.8"/><path d="M2.8 16a4.8 4.8 0 0 1 9.4 0"/><circle cx="14.2" cy="7.5" r="2.1"/><path d="M13.5 16a4 4 0 0 1 3.7-2.6"/></svg>',
  reports: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 3.5v13"/><path d="M4.5 4.2h10.2l-2 3.5 2 3.5H4.5"/></svg>',
  security: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5 4 5v4.6c0 3.7 2.5 6.8 6 7.9 3.5-1.1 6-4.2 6-7.9V5l-6-2.5Z"/><path d="m7.4 10.2 1.8 1.8 3.6-3.8"/></svg>',
  sessions: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.8" y="4" width="14.4" height="9.6" rx="1.6"/><path d="M6.8 16.5h6.4M10 13.6v2.9"/></svg>',
  settings: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6h8.5m3.5 0h1M3.5 14h2.5m3.5 0h7M14 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7.8 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg>',
  system: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h3l2-5 3.5 10 2-5H17"/></svg>',
  close: '<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>',
  brand: '<svg viewBox="0 0 32 32" width="24" height="24" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="12.2" stroke="currentColor" stroke-width="1.4"/><path d="M21.4 10.6 18.2 18.2 10.6 21.4 13.8 13.8 21.4 10.6Z" fill="#eab354"/><circle cx="16" cy="16" r="1.45" fill="currentColor"/></svg>',
};

const COPY = {
  id: {
    brandSub: 'Ruang Kendali',
    refresh: 'Segarkan',
    dashboard: 'Dashboard',
    landing: 'Beranda',
    signOut: 'Keluar',
    groupOps: 'Operasi',
    groupSec: 'Keamanan & Situs',
    nav: {
      overview: { label: 'Ringkasan', kicker: 'Operasi', title: 'Ringkasan Ekspedisi' },
      users: { label: 'Pengguna & RBAC', kicker: 'Operasi', title: 'Manajemen Pengguna & Peran' },
      reports: { label: 'Laporan Pengguna', kicker: 'Operasi', title: 'Laporan Masalah & Masukan' },
      security: { label: 'Keamanan & Audit', kicker: 'Keamanan & Situs', title: 'Postur Keamanan & Log Audit' },
      sessions: { label: 'Sesi Global', kicker: 'Keamanan & Situs', title: 'Sesi Aktif Lintas Perangkat' },
      settings: { label: 'Pengaturan Situs', kicker: 'Keamanan & Situs', title: 'Kebijakan & Pengumuman Situs' },
      system: { label: 'Integritas Sistem', kicker: 'Keamanan & Situs', title: 'Kesehatan Konten & Runtime' },
    },
    roles: { owner: 'Owner', admin: 'Pengurus', user: 'Penjelajah' },
    status: { active: 'Aktif', suspended: 'Ditangguhkan', verified: 'Terverifikasi', unverified: 'Belum OTP' },
    gate: {
      setupTitle: 'Aktivasi Akun Owner Pertama',
      setupDesc: 'Belum ada akun Owner yang terdaftar di server ini. Masukkan Kunci Setup sekali pakai untuk mengaktifkan akun pemilik penuh dan menyegel proses aktivasi.',
      setupHintLabel: 'Lokasi Kunci Setup Owner',
      setupHintText: 'Baca kunci sekali pakai dari berkas .local/owner-setup.key atau gunakan CLI node scripts/manage-admin.mjs create.',
      setupKeyLabel: 'Kunci Setup Owner',
      setupNameLabel: 'Nama Owner',
      setupEmailLabel: 'Email Owner',
      setupPassLabel: 'Kata Sandi Owner',
      setupBtn: 'Aktifkan Owner & Masuk Console',
      pwLen: 'Min. 10 karakter',
      pwUpper: 'Huruf besar (A-Z)',
      pwLower: 'Huruf kecil (a-z)',
      pwNum: 'Angka (0-9)',
      pwSym: 'Simbol (!@#$)',
      signInTitle: 'Masuk sebagai Owner atau Pengurus',
      signInDesc: 'Ruang kendali Sapa Asia dilindungi sesi server HttpOnly dan verifikasi peran RBAC. Masuk terlebih dahulu menggunakan akun Owner atau Pengurus.',
      signInBtn: 'Masuk ke Akun',
      backHome: 'Kembali ke Beranda',
      forbiddenTitle: 'Akses Khusus Owner & Pengurus',
      forbiddenDesc: 'Akun Anda aktif sebagai Penjelajah biasa dan tidak memiliki izin membuka Console Pengurus. Insiden akses ini dicatat di log audit keamanan.',
      backDashboard: 'Kembali ke Dashboard',
      loadingTitle: 'Memverifikasi sesi pengurus',
      loadingDesc: 'Memeriksa status aktivasi Owner dan izin akses server secara aman.',
      errorTitle: 'Gagal memuat data Console',
      retry: 'Muat Ulang',
    },
    overview: {
      totalUsers: 'Total Akun',
      verifiedSub: 'terverifikasi',
      suspendedSub: 'ditangguhkan',
      activeSessions: 'Sesi Aktif',
      lockoutsSub: 'lockout aktif',
      xpIssued: 'Akumulasi XP',
      avgLevelSub: 'rata-rata Lv.',
      audit24h: 'Peristiwa 24 Jam',
      critSub: 'kritis',
      warnSub: 'peringatan',
      distTitle: 'Sebaran Level Penjelajah',
      distDesc: 'Distribusi level akun berdasarkan total XP yang tersinkron di server.',
      topTitle: 'Penjelajah Teratas',
      topDesc: 'Akun dengan capaian XP tertinggi saat ini.',
      auditTitle: 'Jejak Keamanan Terbaru',
      auditDesc: 'Aktivitas autentikasi dan tindakan pengurus terbaru.',
      openAudit: 'Buka Log Lengkap',
      openUsers: 'Kelola Pengguna',
      policyTitle: 'Ringkasan Status Kebijakan',
      policyDesc: 'Status langsung pendaftaran, mode perawatan, dan banner pengumuman.',
      editPolicy: 'Atur Kebijakan',
      emptyUsers: 'Belum ada penjelajah yang terdaftar selain akun pengurus.',
      emptyAudit: 'Belum ada peristiwa keamanan tercatat pada log audit.',
      reportsTitle: 'Laporan Pengguna Terbaru',
      reportsDesc: 'Kendala bug, koreksi konten, dan saran yang masuk dari pengguna Dashboard.',
      openReports: 'Kelola Laporan',
      emptyReports: 'Belum ada laporan pengguna yang masuk saat ini.',
      reviewReport: 'Tinjau',
    },
    reports: {
      searchPh: 'Cari judul, isi, ID tiket, atau email pelapor...',
      allStatus: 'Semua',
      allCategories: 'Semua kategori',
      exportCsv: 'Unduh CSV',
      resetFilter: 'Reset Filter',
      colReport: 'Laporan',
      colReporter: 'Pelapor',
      colCategory: 'Kategori',
      colPriority: 'Prioritas',
      colStatus: 'Status',
      colTime: 'Masuk',
      colAction: 'Tindakan',
      inspect: 'Tinjau',
      emptyTitle: 'Tidak ada laporan yang cocok',
      emptyDesc: 'Belum ada laporan pada filter ini. Laporan baru dari pengguna Dashboard akan langsung tampil di sini.',
      statuses: { open: 'Menunggu', in_progress: 'Diproses', resolved: 'Selesai', dismissed: 'Ditutup' },
      priorities: { normal: 'Normal', high: 'Tinggi', urgent: 'Mendesak' },
      categories: { bug: 'Bug / Error', content: 'Data / Konten', audio: 'Audio / 3D', account: 'Kendala Akun', suggestion: 'Saran Fitur', other: 'Lainnya' },
      drawerMeta: 'Informasi Tiket & Konteks',
      drawerMessage: 'Isi Laporan Pengguna',
      drawerAction: 'Tindak Lanjut & Tanggapan',
      fieldStatus: 'Status Tiket',
      fieldPriority: 'Prioritas',
      fieldNote: 'Tanggapan ke Pengguna (tampil di Riwayat Saya)',
      notePh: 'Tulis pembaruan perbaikan atau jawaban untuk pelapor (maks. 600 karakter)...',
      saveBtn: 'Simpan Tindak Lanjut',
      deleteBtn: 'Hapus Laporan',
      viewUserBtn: 'Lihat Akun Pelapor',
      labelContext: 'Halaman',
      labelDevice: 'Perangkat',
      labelHandled: 'Ditangani',
      labelCreated: 'Dikirim',
      deleteModalTitle: 'Hapus Laporan Pengguna',
      deleteModalDesc: 'Laporan ini akan dihapus permanen dari daftar tiket dan dicatat pada log audit keamanan.',
      confirmDeleteBtn: 'Ya, Hapus Laporan',
    },
    users: {
      searchPh: 'Cari nama, email, atau ID pengguna...',
      allRoles: 'Semua peran',
      allStatus: 'Semua status',
      colUser: 'Pengguna',
      colRole: 'Peran',
      colStatus: 'Status',
      colProgress: 'Level & XP',
      colSessions: 'Sesi',
      colAction: 'Tindakan',
      inspect: 'Kelola',
      emptyTitle: 'Tidak ada akun yang cocok',
      emptyDesc: 'Ubah kata kunci pencarian atau setel ulang filter peran dan status.',
      resetFilter: 'Reset Filter',
      drawerAccount: 'Identitas & Progres',
      drawerRole: 'Kontrol Peran RBAC',
      drawerModeration: 'Moderasi & Sesi',
      drawerDanger: 'Zona Kritis',
      reasonPh: 'Alasan penangguhan (opsional, maks. 160 karakter)',
      suspendBtn: 'Tangguhkan Akun',
      activateBtn: 'Aktifkan Kembali',
      saveRoleBtn: 'Simpan Peran',
      ownerOnlyRole: 'Hanya akun Owner yang dapat mengubah peran pengguna.',
      revokeUserSess: 'Cabut Semua Sesi Pengguna',
      resetProgBtn: 'Reset Progres XP',
      deleteBtn: 'Hapus Akun Permanen',
      noSessions: 'Tidak ada sesi aktif pada perangkat mana pun.',
      deleteModalTitle: 'Hapus Akun Secara Permanen',
      deleteModalDesc: 'Seluruh profil, progres XP, dan sesi aktif akun ini akan dihapus permanen. Ketik ulang alamat email akun untuk konfirmasi:',
      confirmDeleteBtn: 'Ya, Hapus Permanen',
      resetModalTitle: 'Reset Progres Belajar Pengguna',
      resetModalDesc: 'Seluruh XP, level, dan rekam jejak server akun ini akan direset ke awal. Tindakan ini dicatat di log audit.',
      confirmResetBtn: 'Ya, Reset Progres',
      cancel: 'Batal',
    },
    security: {
      postureTitle: 'Checklist Pertahanan OWASP',
      postureDesc: 'Status kontrol kriptografi, cookie sesi, proteksi CSRF, dan konektor server aktif.',
      lockoutsTitle: 'Proteksi Brute-Force & Lockout Aktif',
      lockoutsDesc: 'Akun atau kunci login yang sedang dikunci sementara akibat percobaan gagal berulang.',
      unlockBtn: 'Buka Kunci',
      noLockouts: 'Tidak ada akun atau IP yang sedang terkunci saat ini.',
      auditTitle: 'Log Audit Keamanan (Append-Only)',
      auditDesc: 'Seluruh email disamarkan otomatis. Ekspor CSV sudah dilindungi anti formula injection.',
      allSeverity: 'Semua tingkat',
      sevCritical: 'Kritis',
      sevWarning: 'Peringatan',
      sevInfo: 'Info',
      filterPh: 'Saring event, IP, atau detail...',
      exportCsv: 'Unduh CSV',
      colTime: 'Waktu',
      colSev: 'Tingkat',
      colEvent: 'Peristiwa',
      colActor: 'Subjek / IP',
      colDetail: 'Detail',
      emptyAudit: 'Tidak ada entri log audit yang cocok dengan filter saat ini.',
      totpTitle: 'Autentikasi 2 Faktor (TOTP RFC 6238)',
      totpDesc: 'Lindungi akun Owner/Pengurus dengan kode 6 digit dari Google Authenticator, Authy, atau Bitwarden.',
      totpOff: 'Belum Aktif',
      totpOn: 'Aktif',
      totpStartBtn: 'Siapkan 2FA Authenticator',
      totpSecretLabel: 'Kunci Rahasia Manual (Base32)',
      totpCopyBtn: 'Salin Kunci',
      totpCodePh: 'Kode 6 digit',
      totpEnableBtn: 'Verifikasi & Aktifkan 2FA',
      totpCancelBtn: 'Batal',
      totpDisablePh: 'Kata sandi saat ini untuk konfirmasi',
      totpDisableBtn: 'Nonaktifkan 2FA',
      totpActiveNote: 'Aktif sejak',
    },
    sessions: {
      headTitle: 'Daftar Sesi Aktif Server',
      headDesc: 'Cabut sesi perangkat tertentu seketika atau jalankan cabut massal darurat bila terjadi insiden keamanan.',
      panicBtn: 'Cabut Semua Sesi Lain',
      colAccount: 'Akun',
      colDevice: 'Perangkat & IP',
      colSeen: 'Aktif Terakhir',
      colState: 'Status',
      revokeBtn: 'Cabut',
      currentTag: 'Sesi Ini',
      emptyTitle: 'Tidak ada sesi lain yang aktif',
      emptyDesc: 'Semua sesi yang tersisa akan muncul di tabel ini secara langsung.',
      panicModalTitle: 'Cabut Massal Semua Sesi Lain',
      panicModalDesc: 'Seluruh sesi pengguna dan pengurus lain di semua perangkat akan diputus seketika. Sesi Owner Anda saat ini tetap dipertahankan.',
      confirmPanicBtn: 'Ya, Putus Semua Sesi Lain',
    },
    settings: {
      policyTitle: 'Kebijakan Keamanan & Akses Global',
      policyDesc: 'Perubahan kebijakan inti hanya dapat disimpan oleh akun Owner dan berlaku seketika di seluruh endpoint.',
      ownerNotice: 'Anda masuk sebagai Pengurus. Anda dapat mengatur banner pengumuman, sedangkan kebijakan inti hanya bisa diubah Owner.',
      regTitle: 'Izinkan Pendaftaran Akun Baru',
      regDesc: 'Jika dimatikan, pendaftaran pengguna baru di /masuk akan ditutup sementara.',
      maintTitle: 'Mode Perawatan (Maintenance Mode)',
      maintDesc: 'Menahan masuk pengguna biasa dengan status 503 sementara Owner dan Pengurus tetap dapat mengakses sistem.',
      gmailTitle: 'Wajibkan Alamat Gmail untuk Daftar OTP',
      gmailDesc: 'Membatasi pendaftaran email lokal hanya untuk domain gmail.com dan googlemail.com.',
      savePolicyBtn: 'Simpan Kebijakan Inti',
      bannerTitle: 'Banner Pengumuman Global (Landing & Dashboard)',
      bannerDesc: 'Tampilkan pesan penting langsung di halaman Beranda dan Dashboard sesuai bahasa pengguna (ID / EN).',
      bannerEnable: 'Aktifkan Banner Pengumuman',
      bannerTone: 'Nada Visual',
      toneInfo: 'Editorial Netral (Info)',
      toneEvent: 'Sorotan Acara (Emas)',
      toneWarning: 'Peringatan Penting',
      textIdLabel: 'Teks Bahasa Indonesia',
      textEnLabel: 'Teks Bahasa Inggris',
      textIdPh: 'Contoh: Pemeliharaan rutin server dijadwalkan pukul 23.00 WIB.',
      textEnPh: 'Example: Scheduled maintenance begins tonight at 23:00 WIB.',
      saveBannerBtn: 'Simpan Pengumuman',
    },
    system: {
      contentTitle: 'Integritas Aset Konten 48 Negara',
      contentDesc: 'Pemeriksaan langsung jumlah berkas profil, dossier budaya, dan pustaka audio VoiceStudio di server.',
      runtimeTitle: 'Telemetri Runtime & Konektor',
      runtimeDesc: 'Status proses Node.js, memori aktual, dan kesiapan layanan integrasi eksternal.',
      profilesId: 'Profil Negara (ID)',
      profilesEn: 'Profil Negara (EN)',
      dossiersId: 'Dossier Budaya (ID)',
      dossiersEn: 'Dossier Budaya (EN)',
      audioClips: 'Klip Audio Unik',
      audioEntries: 'Entri Manifest Audio',
      nodeVer: 'Versi Node.js',
      uptime: 'Waktu Aktif Server',
      memory: 'Memori RSS / Heap',
      connectorsTitle: 'Status Konektor Server',
      connEmail: 'Pengiriman Email OTP',
      connGoogle: 'Google Identity OAuth',
      connAi: 'Asisten Belajar Nara AI',
      connVoice: 'Gemini Voice Fallback',
      ready: 'Aktif',
      standby: 'Tidak Terkonfigurasi',
    },
  },
  en: {
    brandSub: 'Command Console',
    refresh: 'Refresh',
    dashboard: 'Dashboard',
    landing: 'Home',
    signOut: 'Sign out',
    groupOps: 'Operations',
    groupSec: 'Security & Site',
    nav: {
      overview: { label: 'Overview', kicker: 'Operations', title: 'Expedition Overview' },
      users: { label: 'Users & RBAC', kicker: 'Operations', title: 'User & Role Management' },
      reports: { label: 'User Reports', kicker: 'Operations', title: 'User Reports & Feedback' },
      security: { label: 'Security & Audit', kicker: 'Security & Site', title: 'Security Posture & Audit Log' },
      sessions: { label: 'Global Sessions', kicker: 'Security & Site', title: 'Active Cross-Device Sessions' },
      settings: { label: 'Site Settings', kicker: 'Security & Site', title: 'Site Policies & Announcements' },
      system: { label: 'System Health', kicker: 'Security & Site', title: 'Content & Runtime Integrity' },
    },
    roles: { owner: 'Owner', admin: 'Admin', user: 'Explorer' },
    status: { active: 'Active', suspended: 'Suspended', verified: 'Verified', unverified: 'Unverified' },
    gate: {
      setupTitle: 'Activate First Owner Account',
      setupDesc: 'No Owner account is registered on this server yet. Enter the one-time Setup Key to activate full Owner control and permanently seal bootstrap.',
      setupHintLabel: 'Owner Setup Key Location',
      setupHintText: 'Read the one-time key from .local/owner-setup.key or run node scripts/manage-admin.mjs create.',
      setupKeyLabel: 'Owner Setup Key',
      setupNameLabel: 'Owner Display Name',
      setupEmailLabel: 'Owner Email',
      setupPassLabel: 'Owner Password',
      setupBtn: 'Activate Owner & Enter Console',
      pwLen: 'Min. 10 chars',
      pwUpper: 'Uppercase (A-Z)',
      pwLower: 'Lowercase (a-z)',
      pwNum: 'Digit (0-9)',
      pwSym: 'Symbol (!@#$)',
      signInTitle: 'Sign in as Owner or Admin',
      signInDesc: 'The Sapa Asia Command Console is protected by HttpOnly sessions and strict RBAC checks. Sign in with an Owner or Admin account first.',
      signInBtn: 'Go to Sign In',
      backHome: 'Back to Home',
      forbiddenTitle: 'Owner & Admin Access Only',
      forbiddenDesc: 'Your account is active as a standard Explorer and does not have console permissions. This access attempt has been recorded in the security audit trail.',
      backDashboard: 'Return to Dashboard',
      loadingTitle: 'Verifying console session',
      loadingDesc: 'Checking Owner bootstrap status and server-side RBAC authorization.',
      errorTitle: 'Unable to load Console data',
      retry: 'Try Again',
    },
    overview: {
      totalUsers: 'Total Accounts',
      verifiedSub: 'verified',
      suspendedSub: 'suspended',
      activeSessions: 'Active Sessions',
      lockoutsSub: 'active lockouts',
      xpIssued: 'Total XP Earned',
      avgLevelSub: 'avg Lv.',
      audit24h: 'Events (24h)',
      critSub: 'critical',
      warnSub: 'warnings',
      distTitle: 'Explorer Level Distribution',
      distDesc: 'Account distribution by server-synced expedition level.',
      topTitle: 'Top Explorers',
      topDesc: 'Highest XP accounts recorded on this server.',
      auditTitle: 'Recent Security Events',
      auditDesc: 'Latest authentication and administrative actions.',
      openAudit: 'Open Full Log',
      openUsers: 'Manage Users',
      policyTitle: 'Live Policy Snapshot',
      policyDesc: 'Current registration, maintenance mode, and global announcement state.',
      editPolicy: 'Edit Policies',
      emptyUsers: 'No learner accounts registered yet besides staff.',
      emptyAudit: 'No security events recorded in the audit log yet.',
      reportsTitle: 'Recent User Reports',
      reportsDesc: 'Bug reports, content fixes, and feature ideas submitted from the Dashboard.',
      openReports: 'Manage Reports',
      emptyReports: 'No user reports have been submitted yet.',
      reviewReport: 'Review',
    },
    reports: {
      searchPh: 'Search subject, details, ticket ID, or reporter...',
      allStatus: 'All',
      allCategories: 'All categories',
      exportCsv: 'Export CSV',
      resetFilter: 'Reset Filters',
      colReport: 'Report',
      colReporter: 'Reporter',
      colCategory: 'Category',
      colPriority: 'Priority',
      colStatus: 'Status',
      colTime: 'Submitted',
      colAction: 'Action',
      inspect: 'Review',
      emptyTitle: 'No matching reports',
      emptyDesc: 'No reports match this filter yet. New reports sent by explorers will appear here live.',
      statuses: { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', dismissed: 'Closed' },
      priorities: { normal: 'Normal', high: 'High', urgent: 'Urgent' },
      categories: { bug: 'Bug / Error', content: 'Content / Facts', audio: 'Audio / 3D', account: 'Account Issue', suggestion: 'Feature Idea', other: 'Other' },
      drawerMeta: 'Ticket Details & Context',
      drawerMessage: 'User Report Message',
      drawerAction: 'Triage & Staff Response',
      fieldStatus: 'Ticket Status',
      fieldPriority: 'Priority',
      fieldNote: 'Response to User (visible in My Reports)',
      notePh: 'Write a resolution update or reply for the reporter (max 600 chars)...',
      saveBtn: 'Save Update',
      deleteBtn: 'Delete Report',
      viewUserBtn: 'Inspect Reporter Account',
      labelContext: 'Page',
      labelDevice: 'Device',
      labelHandled: 'Handled by',
      labelCreated: 'Submitted',
      deleteModalTitle: 'Delete User Report',
      deleteModalDesc: 'This report will be permanently removed from the ticket queue and logged in the security audit trail.',
      confirmDeleteBtn: 'Yes, Delete Report',
    },
    users: {
      searchPh: 'Search name, email, or user ID...',
      allRoles: 'All roles',
      allStatus: 'All statuses',
      colUser: 'Account',
      colRole: 'Role',
      colStatus: 'Status',
      colProgress: 'Level & XP',
      colSessions: 'Sessions',
      colAction: 'Action',
      inspect: 'Manage',
      emptyTitle: 'No matching accounts',
      emptyDesc: 'Adjust your search query or reset the role and status filters.',
      resetFilter: 'Reset Filters',
      drawerAccount: 'Identity & Progress',
      drawerRole: 'RBAC Role Control',
      drawerModeration: 'Moderation & Sessions',
      drawerDanger: 'Critical Actions',
      reasonPh: 'Suspension reason (optional, max 160 chars)',
      suspendBtn: 'Suspend Account',
      activateBtn: 'Reactivate Account',
      saveRoleBtn: 'Save Role',
      ownerOnlyRole: 'Only Owner accounts may change user roles.',
      revokeUserSess: 'Revoke All User Sessions',
      resetProgBtn: 'Reset XP Progress',
      deleteBtn: 'Delete Account Permanently',
      noSessions: 'No active sessions on any device.',
      deleteModalTitle: 'Permanently Delete Account',
      deleteModalDesc: 'All profile data, XP progress, and active sessions for this account will be permanently deleted. Retype the account email to confirm:',
      confirmDeleteBtn: 'Yes, Delete Permanently',
      resetModalTitle: 'Reset Explorer Progress',
      resetModalDesc: 'All server-saved XP, level, and expedition milestones for this user will be cleared. This action is logged.',
      confirmResetBtn: 'Yes, Reset Progress',
      cancel: 'Cancel',
    },
    security: {
      postureTitle: 'OWASP Defense Checklist',
      postureDesc: 'Live status of password hashing, session cookies, CSRF tokens, and configured connectors.',
      lockoutsTitle: 'Active Brute-Force Lockouts',
      lockoutsDesc: 'Accounts or login keys currently locked after repeated failed attempts.',
      unlockBtn: 'Unlock',
      noLockouts: 'No accounts or IPs are currently locked out.',
      auditTitle: 'Security Audit Trail (Append-Only)',
      auditDesc: 'Emails are automatically masked. CSV exports neutralize spreadsheet formula injection.',
      allSeverity: 'All severities',
      sevCritical: 'Critical',
      sevWarning: 'Warning',
      sevInfo: 'Info',
      filterPh: 'Filter event, IP, or detail...',
      exportCsv: 'Export CSV',
      colTime: 'Timestamp',
      colSev: 'Severity',
      colEvent: 'Event',
      colActor: 'Subject / IP',
      colDetail: 'Detail',
      emptyAudit: 'No audit log entries match your current filter.',
      totpTitle: 'Two-Factor Auth (TOTP RFC 6238)',
      totpDesc: 'Protect this Owner/Admin account with 6-digit codes from Google Authenticator, Authy, or Bitwarden.',
      totpOff: 'Inactive',
      totpOn: 'Active',
      totpStartBtn: 'Set Up 2FA Authenticator',
      totpSecretLabel: 'Manual Secret Key (Base32)',
      totpCopyBtn: 'Copy Key',
      totpCodePh: '6-digit code',
      totpEnableBtn: 'Verify & Enable 2FA',
      totpCancelBtn: 'Cancel',
      totpDisablePh: 'Current password to confirm',
      totpDisableBtn: 'Disable 2FA',
      totpActiveNote: 'Active since',
    },
    sessions: {
      headTitle: 'Active Server Sessions',
      headDesc: 'Revoke individual device sessions immediately or trigger emergency global revocation during a security incident.',
      panicBtn: 'Revoke All Other Sessions',
      colAccount: 'Account',
      colDevice: 'Device & IP',
      colSeen: 'Last Active',
      colState: 'State',
      revokeBtn: 'Revoke',
      currentTag: 'Current',
      emptyTitle: 'No other active sessions',
      emptyDesc: 'All active browser sessions across users appear here live.',
      panicModalTitle: 'Emergency Global Session Revoke',
      panicModalDesc: 'Every other user and admin session across all devices will be terminated immediately. Your current Owner session stays active.',
      confirmPanicBtn: 'Yes, Revoke All Others',
    },
    settings: {
      policyTitle: 'Global Security & Access Policies',
      policyDesc: 'Core security policies require Owner privileges and apply immediately across all endpoints.',
      ownerNotice: 'Signed in as Admin. You can publish announcements, while core security policies require Owner access.',
      regTitle: 'Allow New Account Registration',
      regDesc: 'When disabled, new signups on /masuk are paused immediately.',
      maintTitle: 'Maintenance Mode',
      maintDesc: 'Blocks regular explorer logins with HTTP 503 while Owner and Admin staff retain full access.',
      gmailTitle: 'Require Gmail for Local OTP Signup',
      gmailDesc: 'Restricts local email registration to gmail.com and googlemail.com addresses.',
      savePolicyBtn: 'Save Core Policies',
      bannerTitle: 'Global Announcement Banner (Landing & Dashboard)',
      bannerDesc: 'Display a dismissible editorial notice on Landing and Dashboard matching each visitor language (ID / EN).',
      bannerEnable: 'Enable Announcement Banner',
      bannerTone: 'Visual Tone',
      toneInfo: 'Neutral Editorial (Info)',
      toneEvent: 'Event Highlight (Brass)',
      toneWarning: 'Important Notice (Warning)',
      textIdLabel: 'Indonesian Copy',
      textEnLabel: 'English Copy',
      textIdPh: 'Contoh: Pemeliharaan rutin server dijadwalkan pukul 23.00 WIB.',
      textEnPh: 'Example: Scheduled maintenance begins tonight at 23:00 WIB.',
      saveBannerBtn: 'Save Announcement',
    },
    system: {
      contentTitle: '48-Country Content Integrity',
      contentDesc: 'Live server scan of country profiles, cultural dossiers, and VoiceStudio audio library files.',
      runtimeTitle: 'Runtime & Connector Telemetry',
      runtimeDesc: 'Live Node.js process health, memory footprint, and configured service connectors.',
      profilesId: 'Country Profiles (ID)',
      profilesEn: 'Country Profiles (EN)',
      dossiersId: 'Cultural Dossiers (ID)',
      dossiersEn: 'Cultural Dossiers (EN)',
      audioClips: 'Unique Audio Clips',
      audioEntries: 'Audio Manifest Entries',
      nodeVer: 'Node.js Runtime',
      uptime: 'Server Uptime',
      memory: 'Memory RSS / Heap',
      connectorsTitle: 'Server Connectors',
      connEmail: 'Email OTP Transport',
      connGoogle: 'Google Identity OAuth',
      connAi: 'Nara AI Study Coach',
      connVoice: 'Gemini Voice Fallback',
      ready: 'Active',
      standby: 'Not Configured',
    },
  },
};

export function getAdminCopy(locale) {
  return locale === 'en' ? COPY.en : COPY.id;
}

export function formatRelativeTime(value, locale = 'id') {
  const ts = typeof value === 'number' ? value : Date.parse(String(value || ''));
  if (!Number.isFinite(ts) || ts <= 0) return '-';
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60_000));
  if (diffMin < 1) return locale === 'en' ? 'just now' : 'baru saja';
  if (diffMin < 60) return locale === 'en' ? `${diffMin}m ago` : `${diffMin} mnt lalu`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return locale === 'en' ? `${diffHr}h ago` : `${diffHr} jam lalu`;
  return new Date(ts).toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function formatUptime(sec, locale = 'id') {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return locale === 'en' ? `${h}h ${m}m` : `${h} jam ${m} mnt`;
  if (m > 0) return locale === 'en' ? `${m}m ${s}s` : `${m} mnt ${s} dtk`;
  return locale === 'en' ? `${s}s` : `${s} detik`;
}

export function renderNavHtml({ locale, section, overview }) {
  const t = getAdminCopy(locale);
  const lockCount = Number(overview?.kpis?.activeLockouts || 0);
  const sessCount = Number(overview?.kpis?.activeSessions || 0);
  const userCount = Number(overview?.kpis?.totalUsers || 0);
  const openReportCount = Number(overview?.kpis?.openReports || 0);
  const item = (id, badge = 0) => `
    <button type="button" class="adm-nav-btn${section === id ? ' is-active' : ''}" data-adm-nav="${id}" aria-current="${section === id ? 'page' : 'false'}">
      ${ICONS[id]}
      <span>${escapeHtml(t.nav[id].label)}</span>
      ${badge > 0 ? `<span class="adm-nav-badge">${badge}</span>` : ''}
    </button>`;
  return `
    <div class="adm-nav-group">
      <span class="adm-nav-label">${escapeHtml(t.groupOps)}</span>
      ${item('overview')}
      ${item('users', userCount)}
      ${item('reports', openReportCount)}
    </div>
    <div class="adm-nav-group">
      <span class="adm-nav-label">${escapeHtml(t.groupSec)}</span>
      ${item('security', lockCount)}
      ${item('sessions', sessCount)}
      ${item('settings')}
      ${item('system')}
    </div>`;
}

export function renderSidebarFootHtml({ locale, user }) {
  const t = getAdminCopy(locale);
  const roleLabel = t.roles[user?.role] || t.roles.user;
  const initial = escapeHtml(String(user?.name || 'O').trim().charAt(0).toUpperCase() || 'O');
  const avatarInner = user?.avatar && /^data:image\/|^https?:\/\//.test(user.avatar)
    ? `<img src="${escapeHtml(user.avatar)}" alt="${escapeHtml(user.name || '')}">`
    : initial;
  return `
    <div class="adm-actor-card">
      <span class="adm-actor-avatar">${avatarInner}</span>
      <div class="adm-actor-meta">
        <strong>${escapeHtml(user?.name || 'Owner')}</strong>
        <small>${escapeHtml(roleLabel)} · ${escapeHtml(user?.email || '')}</small>
      </div>
    </div>
    <div class="adm-sidebar-links">
      <a class="adm-rail-btn" href="/dashboard">${escapeHtml(t.dashboard)}</a>
      <button type="button" class="adm-rail-btn" id="adm-signout-btn">${escapeHtml(t.signOut)}</button>
    </div>`;
}

export function renderGateHtml({ mode, locale, setupInfo, errorText, user }) {
  const t = getAdminCopy(locale).gate;
  const switcher = `
    <div class="adm-seg-switch" role="group" aria-label="Language">
      <button type="button" class="adm-seg-btn" data-adm-locale="id" aria-pressed="${locale !== 'en'}">ID</button>
      <button type="button" class="adm-seg-btn" data-adm-locale="en" aria-pressed="${locale === 'en'}">EN</button>
    </div>`;
  const head = `<div class="adm-gate-top"><a class="adm-gate-brand" href="/landing/">${ICONS.brand}<span>Sapa Asia</span></a>${switcher}</div>`;

  if (mode === 'loading') {
    return `<section class="adm-gate-card">${head}<h1>${escapeHtml(t.loadingTitle)}</h1><p>${escapeHtml(t.loadingDesc)}</p></section>`;
  }
  if (mode === 'setup') {
    return `
      <section class="adm-gate-card">
        ${head}
        <h1>${escapeHtml(t.setupTitle)}</h1>
        <p>${escapeHtml(t.setupDesc)}</p>
        <div class="adm-gate-callout">
          <strong>${escapeHtml(t.setupHintLabel)}: <code class="adm-code">${escapeHtml(setupInfo?.setupKeyHint || '.local/owner-setup.key')}</code></strong>
          <span>${escapeHtml(t.setupHintText)}</span>
        </div>
        ${errorText ? `<div class="adm-alert" role="alert">${escapeHtml(errorText)}</div>` : ''}
        <form id="adm-bootstrap-form" class="adm-field-stack" novalidate>
          <div class="adm-field">
            <label for="adm-boot-key">${escapeHtml(t.setupKeyLabel)}</label>
            <input id="adm-boot-key" name="setupKey" class="adm-input" type="text" autocomplete="off" placeholder="SAPA-XXXXXX-XXXXXX-XXXXXX-XXXXXX" required>
          </div>
          <div class="adm-field">
            <label for="adm-boot-name">${escapeHtml(t.setupNameLabel)}</label>
            <input id="adm-boot-name" name="name" class="adm-input" type="text" maxlength="60" placeholder="Owner Sapa Asia" required>
          </div>
          <div class="adm-field">
            <label for="adm-boot-email">${escapeHtml(t.setupEmailLabel)}</label>
            <input id="adm-boot-email" name="email" class="adm-input" type="email" autocomplete="email" placeholder="owner@gmail.com" required>
          </div>
          <div class="adm-field">
            <label for="adm-boot-pass">${escapeHtml(t.setupPassLabel)}</label>
            <input id="adm-boot-pass" name="password" class="adm-input" type="password" autocomplete="new-password" required>
            <ul class="adm-pw-rules" id="adm-pw-rules">
              <li data-rule="len">${escapeHtml(t.pwLen)}</li>
              <li data-rule="upper">${escapeHtml(t.pwUpper)}</li>
              <li data-rule="lower">${escapeHtml(t.pwLower)}</li>
              <li data-rule="num">${escapeHtml(t.pwNum)}</li>
              <li data-rule="sym">${escapeHtml(t.pwSym)}</li>
            </ul>
          </div>
          <button type="submit" class="adm-btn adm-btn--primary" id="adm-boot-submit">${escapeHtml(t.setupBtn)}</button>
        </form>
      </section>`;
  }
  if (mode === 'forbidden') {
    return `
      <section class="adm-gate-card">
        ${head}
        <h1>${escapeHtml(t.forbiddenTitle)}</h1>
        <p>${escapeHtml(t.forbiddenDesc)}</p>
        ${user?.email ? `<p><code class="adm-code">${escapeHtml(user.email)}</code></p>` : ''}
        <div class="adm-toolbar">
          <a class="adm-btn adm-btn--primary" href="/dashboard">${escapeHtml(t.backDashboard)}</a>
          <button type="button" class="adm-btn" id="adm-gate-signout">${escapeHtml(getAdminCopy(locale).signOut)}</button>
        </div>
      </section>`;
  }
  if (mode === 'error') {
    return `
      <section class="adm-gate-card">
        ${head}
        <h1>${escapeHtml(t.errorTitle)}</h1>
        <p>${escapeHtml(errorText || '')}</p>
        <div class="adm-toolbar">
          <button type="button" class="adm-btn adm-btn--primary" id="adm-gate-retry">${escapeHtml(t.retry)}</button>
          <a class="adm-btn" href="/landing/">${escapeHtml(t.backHome)}</a>
        </div>
      </section>`;
  }
  return `
    <section class="adm-gate-card">
      ${head}
      <h1>${escapeHtml(t.signInTitle)}</h1>
      <p>${escapeHtml(t.signInDesc)}</p>
      <div class="adm-toolbar">
        <a class="adm-btn adm-btn--primary" href="/masuk?next=/admin">${escapeHtml(t.signInBtn)}</a>
        <a class="adm-btn" href="/landing/">${escapeHtml(t.backHome)}</a>
      </div>
    </section>`;
}

function rolePill(role, t) {
  const cls = role === 'owner' ? 'adm-pill--owner' : (role === 'admin' ? 'adm-pill--admin' : '');
  return `<span class="adm-pill ${cls}">${escapeHtml(t.roles[role] || role)}</span>`;
}

function severityPill(sev, t) {
  const cls = sev === 'critical' ? 'adm-pill--danger' : (sev === 'warning' ? 'adm-pill--warn' : 'adm-pill--ok');
  const label = sev === 'critical' ? t.security.sevCritical : (sev === 'warning' ? t.security.sevWarning : t.security.sevInfo);
  return `<span class="adm-pill ${cls}">${escapeHtml(label)}</span>`;
}

function reportStatusPill(status, t) {
  const cls = status === 'resolved'
    ? 'adm-pill--ok'
    : status === 'in_progress'
      ? 'adm-pill--owner'
      : status === 'open'
        ? 'adm-pill--warn'
        : '';
  return `<span class="adm-pill ${cls}">${escapeHtml(t.reports.statuses[status] || status)}</span>`;
}

function reportPriorityPill(priority, t) {
  const cls = priority === 'urgent' ? 'adm-pill--danger' : (priority === 'high' ? 'adm-pill--warn' : '');
  return `<span class="adm-pill ${cls}">${escapeHtml(t.reports.priorities[priority] || priority)}</span>`;
}

export function renderOverviewHtml({ locale, overview }) {
  const t = getAdminCopy(locale);
  const o = t.overview;
  const k = overview.kpis;
  const maxBucket = Math.max(1, ...(overview.levelDistribution || []).map(b => b.count));
  const bars = (overview.levelDistribution || []).map(b => {
    const pct = b.count > 0 ? Math.max(6, Math.round((b.count / maxBucket) * 100)) : 0;
    return `<div class="adm-bar-row"><span>${escapeHtml(b.label)}</span><div class="adm-bar-track"><span class="adm-bar-fill" style="width:${pct}%"></span></div><span class="adm-bar-count">${b.count}</span></div>`;
  }).join('');
  const topHtml = overview.topLearners?.length
    ? `<ul class="adm-list">${overview.topLearners.map(u => `
        <li class="adm-list-row">
          <div class="adm-list-copy">
            <strong>${escapeHtml(u.name)} ${rolePill(u.role, t)}</strong>
            <small>${escapeHtml(u.email)}</small>
          </div>
          <div class="adm-num"><strong>Lv. ${u.level}</strong> · ${u.totalXp.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID')} XP</div>
        </li>`).join('')}</ul>`
    : `<p class="adm-muted">${escapeHtml(o.emptyUsers)}</p>`;
  const auditHtml = overview.recentAudit?.length
    ? `<ul class="adm-list">${overview.recentAudit.slice(0, 6).map(e => `
        <li class="adm-list-row">
          <div class="adm-list-copy">
            <strong><code class="adm-code">${escapeHtml(e.event)}</code></strong>
            <small>${escapeHtml(e.email || e.ip || '-')} · ${escapeHtml(formatRelativeTime(e.ts, locale))}</small>
          </div>
          ${severityPill(e.severity, t)}
        </li>`).join('')}</ul>`
    : `<p class="adm-muted">${escapeHtml(o.emptyAudit)}</p>`;
  const reportsHtml = overview.recentReports?.length
    ? `<ul class="adm-list">${overview.recentReports.slice(0, 5).map(r => `
        <li class="adm-list-row">
          <div class="adm-list-copy">
            <strong>${escapeHtml(r.subject)} ${reportStatusPill(r.status, t)}</strong>
            <small>${escapeHtml(r.userName || r.userEmail)} · ${escapeHtml(t.reports.categories[r.category] || r.category)} · ${escapeHtml(formatRelativeTime(r.createdAt, locale))}</small>
          </div>
          <button type="button" class="adm-btn adm-btn--sm" data-adm-inspect-report="${escapeHtml(r.id)}">${escapeHtml(o.reviewReport)}</button>
        </li>`).join('')}</ul>`
    : `<p class="adm-muted">${escapeHtml(o.emptyReports)}</p>`;
  const set = overview.settings || {};
  return `
    <section class="adm-ledger" aria-label="Ringkasan metrik">
      <div class="adm-ledger-cell">
        <span class="adm-ledger-label">${escapeHtml(o.totalUsers)}</span>
        <strong class="adm-ledger-value">${k.totalUsers}</strong>
        <span class="adm-ledger-sub">${k.verifiedUsers} ${escapeHtml(o.verifiedSub)} · ${k.suspendedUsers} ${escapeHtml(o.suspendedSub)}</span>
      </div>
      <div class="adm-ledger-cell">
        <span class="adm-ledger-label">${escapeHtml(o.activeSessions)}</span>
        <strong class="adm-ledger-value">${k.activeSessions}</strong>
        <span class="adm-ledger-sub">${k.activeLockouts} ${escapeHtml(o.lockoutsSub)}</span>
      </div>
      <div class="adm-ledger-cell">
        <span class="adm-ledger-label">${escapeHtml(o.xpIssued)}</span>
        <strong class="adm-ledger-value">${k.totalXp.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID')}</strong>
        <span class="adm-ledger-sub">${escapeHtml(o.avgLevelSub)} ${k.avgLevel}</span>
      </div>
      <div class="adm-ledger-cell">
        <span class="adm-ledger-label">${escapeHtml(o.audit24h)}</span>
        <strong class="adm-ledger-value">${k.events24h}</strong>
        <span class="adm-ledger-sub">${k.critical24h} ${escapeHtml(o.critSub)} · ${k.warnings24h} ${escapeHtml(o.warnSub)}</span>
      </div>
    </section>

    <div class="adm-grid-2">
      <section class="adm-section">
        <div class="adm-section-head">
          <div><h2>${escapeHtml(o.topTitle)}</h2><p>${escapeHtml(o.topDesc)}</p></div>
          <button type="button" class="adm-btn adm-btn--sm" data-adm-nav="users">${escapeHtml(o.openUsers)}</button>
        </div>
        ${topHtml}
      </section>

      <section class="adm-section">
        <div class="adm-section-head">
          <div><h2>${escapeHtml(o.distTitle)}</h2><p>${escapeHtml(o.distDesc)}</p></div>
        </div>
        <div class="adm-bar-list">${bars}</div>
      </section>
    </div>

    <div class="adm-grid-2">
      <section class="adm-section">
        <div class="adm-section-head">
          <div><h2>${escapeHtml(o.auditTitle)}</h2><p>${escapeHtml(o.auditDesc)}</p></div>
          <button type="button" class="adm-btn adm-btn--sm" data-adm-nav="security">${escapeHtml(o.openAudit)}</button>
        </div>
        ${auditHtml}
      </section>

      <section class="adm-section">
        <div class="adm-section-head">
          <div><h2>${escapeHtml(o.policyTitle)}</h2><p>${escapeHtml(o.policyDesc)}</p></div>
          <button type="button" class="adm-btn adm-btn--sm" data-adm-nav="settings">${escapeHtml(o.editPolicy)}</button>
        </div>
        <ul class="adm-list">
          <li class="adm-list-row">
            <div class="adm-list-copy"><strong>${escapeHtml(t.settings.regTitle)}</strong></div>
            <span class="adm-pill ${set.registrationEnabled ? 'adm-pill--ok' : 'adm-pill--warn'}">${escapeHtml(set.registrationEnabled ? t.status.active : 'OFF')}</span>
          </li>
          <li class="adm-list-row">
            <div class="adm-list-copy"><strong>${escapeHtml(t.settings.maintTitle)}</strong></div>
            <span class="adm-pill ${set.maintenanceMode ? 'adm-pill--danger' : 'adm-pill--ok'}">${escapeHtml(set.maintenanceMode ? 'ON' : 'OFF')}</span>
          </li>
          <li class="adm-list-row">
            <div class="adm-list-copy"><strong>${escapeHtml(t.settings.bannerEnable)}</strong></div>
            <span class="adm-pill ${set.announcement?.enabled ? 'adm-pill--owner' : ''}">${escapeHtml(set.announcement?.enabled ? 'ON' : 'OFF')}</span>
          </li>
        </ul>
      </section>
    </div>

    <section class="adm-section">
      <div class="adm-section-head">
        <div>
          <h2>${escapeHtml(o.reportsTitle)}</h2>
          <p>${escapeHtml(o.reportsDesc)}</p>
        </div>
        <div class="adm-toolbar">
          <span class="adm-pill ${k.openReports > 0 ? 'adm-pill--warn' : 'adm-pill--ok'}">${k.openReports || 0} ${escapeHtml(t.reports.statuses.open)}</span>
          <button type="button" class="adm-btn adm-btn--sm" data-adm-nav="reports">${escapeHtml(o.openReports)}</button>
        </div>
      </div>
      ${reportsHtml}
    </section>`;
}

export function renderUsersHtml({ locale, users, filters }) {
  const t = getAdminCopy(locale);
  const u = t.users;
  const rows = (users || []).map(row => `
    <tr>
      <td>
        <div class="adm-user-cell">
          <strong>${escapeHtml(row.name)}</strong>
          <small>${escapeHtml(row.email)}</small>
        </div>
      </td>
      <td>${rolePill(row.role, t)}</td>
      <td>
        <span class="adm-pill ${row.status === 'suspended' ? 'adm-pill--danger' : 'adm-pill--ok'}">${escapeHtml(t.status[row.status] || row.status)}</span>
        ${!row.emailVerified ? `<span class="adm-pill adm-pill--warn">${escapeHtml(t.status.unverified)}</span>` : ''}
      </td>
      <td class="adm-num"><strong>Lv. ${row.level}</strong> · ${row.totalXp} XP</td>
      <td class="adm-num">${row.activeSessions}</td>
      <td><button type="button" class="adm-btn adm-btn--sm" data-adm-inspect="${escapeHtml(row.id)}">${escapeHtml(u.inspect)}</button></td>
    </tr>`).join('');
  return `
    <section class="adm-section">
      <div class="adm-toolbar">
        <input id="adm-user-q" class="adm-input adm-search" type="search" value="${escapeHtml(filters.q)}" placeholder="${escapeHtml(u.searchPh)}" aria-label="${escapeHtml(u.searchPh)}">
        <select id="adm-user-role" class="adm-select" aria-label="${escapeHtml(u.colRole)}">
          <option value="all"${filters.role === 'all' ? ' selected' : ''}>${escapeHtml(u.allRoles)}</option>
          <option value="owner"${filters.role === 'owner' ? ' selected' : ''}>${escapeHtml(t.roles.owner)}</option>
          <option value="admin"${filters.role === 'admin' ? ' selected' : ''}>${escapeHtml(t.roles.admin)}</option>
          <option value="user"${filters.role === 'user' ? ' selected' : ''}>${escapeHtml(t.roles.user)}</option>
        </select>
        <select id="adm-user-status" class="adm-select" aria-label="${escapeHtml(u.colStatus)}">
          <option value="all"${filters.status === 'all' ? ' selected' : ''}>${escapeHtml(u.allStatus)}</option>
          <option value="active"${filters.status === 'active' ? ' selected' : ''}>${escapeHtml(t.status.active)}</option>
          <option value="suspended"${filters.status === 'suspended' ? ' selected' : ''}>${escapeHtml(t.status.suspended)}</option>
          <option value="verified"${filters.status === 'verified' ? ' selected' : ''}>${escapeHtml(t.status.verified)}</option>
          <option value="unverified"${filters.status === 'unverified' ? ' selected' : ''}>${escapeHtml(t.status.unverified)}</option>
        </select>
      </div>
      ${rows
        ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${escapeHtml(u.colUser)}</th><th>${escapeHtml(u.colRole)}</th><th>${escapeHtml(u.colStatus)}</th><th>${escapeHtml(u.colProgress)}</th><th>${escapeHtml(u.colSessions)}</th><th>${escapeHtml(u.colAction)}</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<div class="adm-state-box"><h3>${escapeHtml(u.emptyTitle)}</h3><p>${escapeHtml(u.emptyDesc)}</p><button type="button" class="adm-btn adm-btn--sm" id="adm-user-reset-filter">${escapeHtml(u.resetFilter)}</button></div>`}
    </section>`;
}

function renderTotpBlockHtml(s, security, pendingTotp, locale) {
  const tf = security?.twoFactor || { enabled: false, enabledAt: '', provider: 'local' };
  if (tf.enabled) {
    return `
      <div class="adm-field-stack">
        <div class="adm-toolbar">
          <span class="adm-pill adm-pill--ok">${escapeHtml(s.totpOn)}</span>
          ${tf.enabledAt ? `<small class="adm-muted">${escapeHtml(s.totpActiveNote)} ${escapeHtml(formatRelativeTime(tf.enabledAt, locale))}</small>` : ''}
        </div>
        <form id="adm-2fa-disable-form" class="adm-toolbar">
          ${tf.provider !== 'google' ? `<input id="adm-2fa-disable-pw" class="adm-input adm-search" type="password" autocomplete="current-password" placeholder="${escapeHtml(s.totpDisablePh)}" required>` : ''}
          <button type="submit" class="adm-btn adm-btn--sm adm-btn--danger">${escapeHtml(s.totpDisableBtn)}</button>
        </form>
      </div>`;
  }
  if (pendingTotp?.secret) {
    return `
      <form id="adm-2fa-enable-form" class="adm-field-stack">
        <div class="adm-field">
          <label>${escapeHtml(s.totpSecretLabel)}</label>
          <div class="adm-toolbar">
            <code class="adm-code" id="adm-2fa-secret-text">${escapeHtml(pendingTotp.formattedSecret || pendingTotp.secret)}</code>
            <button type="button" class="adm-btn adm-btn--sm" id="adm-2fa-copy-btn">${escapeHtml(s.totpCopyBtn)}</button>
          </div>
          <small>URI: <code class="adm-code">${escapeHtml(pendingTotp.otpauthUri)}</code></small>
        </div>
        <div class="adm-toolbar">
          <input id="adm-2fa-code" class="adm-input" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="${escapeHtml(s.totpCodePh)}" required>
          <button type="submit" class="adm-btn adm-btn--sm adm-btn--primary">${escapeHtml(s.totpEnableBtn)}</button>
          <button type="button" class="adm-btn adm-btn--sm" id="adm-2fa-cancel-btn">${escapeHtml(s.totpCancelBtn)}</button>
        </div>
      </form>`;
  }
  return `
    <div class="adm-toolbar">
      <span class="adm-pill">${escapeHtml(s.totpOff)}</span>
      <button type="button" class="adm-btn adm-btn--sm adm-btn--primary" id="adm-2fa-setup-btn">${escapeHtml(s.totpStartBtn)}</button>
    </div>`;
}

export function renderSecurityHtml({ locale, security, audit, auditFilters, pendingTotp = null }) {
  const t = getAdminCopy(locale);
  const s = t.security;
  const checks = (security?.checks || []).map(c => `
    <li class="adm-list-row">
      <div class="adm-list-copy"><strong>${escapeHtml(c.label)}</strong></div>
      <span class="adm-pill ${c.severity === 'ok' ? 'adm-pill--ok' : (c.severity === 'warn' ? 'adm-pill--warn' : '')}">${escapeHtml(c.active ? 'OK' : 'INFO')}</span>
    </li>`).join('');
  const lockouts = security?.lockouts?.length
    ? `<ul class="adm-list">${security.lockouts.map(l => `
        <li class="adm-list-row">
          <div class="adm-list-copy">
            <strong><code class="adm-code">${escapeHtml(l.key)}</code></strong>
            <small>${l.count}x · ${l.retrySec}s</small>
          </div>
          <button type="button" class="adm-btn adm-btn--sm" data-adm-unlock="${escapeHtml(l.key)}">${escapeHtml(s.unlockBtn)}</button>
        </li>`).join('')}</ul>`
    : `<p class="adm-muted">${escapeHtml(s.noLockouts)}</p>`;
  const rows = (audit?.entries || []).map(e => `
    <tr>
      <td class="adm-num">${escapeHtml(formatRelativeTime(e.ts, locale))}</td>
      <td>${severityPill(e.severity, t)}</td>
      <td><code class="adm-code">${escapeHtml(e.event)}</code></td>
      <td>${escapeHtml(e.email || e.ip || '-')}</td>
      <td>${escapeHtml(e.detail || '-')}</td>
    </tr>`).join('');
  const csvParams = new URLSearchParams({
    format: 'csv',
    severity: auditFilters.severity || 'all',
    q: auditFilters.q || '',
  }).toString();
  return `
    <div class="adm-grid-equal">
      <section class="adm-section">
        <div class="adm-section-head"><div><h2>${escapeHtml(s.postureTitle)}</h2><p>${escapeHtml(s.postureDesc)}</p></div></div>
        <ul class="adm-list">${checks}</ul>
      </section>
      <div class="adm-field-stack">
        <section class="adm-section">
          <div class="adm-section-head"><div><h2>${escapeHtml(s.totpTitle)}</h2><p>${escapeHtml(s.totpDesc)}</p></div></div>
          ${renderTotpBlockHtml(s, security, pendingTotp, locale)}
        </section>
        <section class="adm-section">
          <div class="adm-section-head"><div><h2>${escapeHtml(s.lockoutsTitle)}</h2><p>${escapeHtml(s.lockoutsDesc)}</p></div></div>
          ${lockouts}
        </section>
      </div>
    </div>

    <section class="adm-section">
      <div class="adm-section-head">
        <div><h2>${escapeHtml(s.auditTitle)}</h2><p>${escapeHtml(s.auditDesc)}</p></div>
        <a class="adm-btn adm-btn--sm" href="/api/admin/audit-logs?${escapeHtml(csvParams)}" download="sapa-asia-audit-log.csv">${escapeHtml(s.exportCsv)}</a>
      </div>
      <div class="adm-toolbar">
        <input id="adm-audit-q" class="adm-input adm-search" type="search" value="${escapeHtml(auditFilters.q)}" placeholder="${escapeHtml(s.filterPh)}" aria-label="${escapeHtml(s.filterPh)}">
        <select id="adm-audit-sev" class="adm-select" aria-label="${escapeHtml(s.colSev)}">
          <option value="all"${auditFilters.severity === 'all' ? ' selected' : ''}>${escapeHtml(s.allSeverity)}</option>
          <option value="critical"${auditFilters.severity === 'critical' ? ' selected' : ''}>${escapeHtml(s.sevCritical)}</option>
          <option value="warning"${auditFilters.severity === 'warning' ? ' selected' : ''}>${escapeHtml(s.sevWarning)}</option>
          <option value="info"${auditFilters.severity === 'info' ? ' selected' : ''}>${escapeHtml(s.sevInfo)}</option>
        </select>
      </div>
      ${rows
        ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${escapeHtml(s.colTime)}</th><th>${escapeHtml(s.colSev)}</th><th>${escapeHtml(s.colEvent)}</th><th>${escapeHtml(s.colActor)}</th><th>${escapeHtml(s.colDetail)}</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<div class="adm-state-box"><p>${escapeHtml(s.emptyAudit)}</p></div>`}
    </section>`;
}

export function renderSessionsHtml({ locale, sessions, actor }) {
  const t = getAdminCopy(locale);
  const s = t.sessions;
  const isOwner = actor?.role === 'owner';
  const rows = (sessions || []).map(rec => `
    <tr>
      <td>
        <div class="adm-user-cell">
          <strong>${escapeHtml(rec.userName)} ${rolePill(rec.userRole, t)}</strong>
          <small>${escapeHtml(rec.userEmail)}</small>
        </div>
      </td>
      <td><div class="adm-user-cell"><strong>${escapeHtml(rec.device)}</strong><small>${escapeHtml(rec.ip || '127.0.0.1')}</small></div></td>
      <td class="adm-num">${escapeHtml(formatRelativeTime(rec.lastSeenAt, locale))}</td>
      <td>
        ${rec.isCurrent
          ? `<span class="adm-pill adm-pill--ok">${escapeHtml(s.currentTag)}</span>`
          : `<button type="button" class="adm-btn adm-btn--sm adm-btn--danger" data-adm-revoke-sid="${escapeHtml(rec.sessionId)}">${escapeHtml(s.revokeBtn)}</button>`}
      </td>
    </tr>`).join('');
  return `
    <section class="adm-section">
      <div class="adm-section-head">
        <div><h2>${escapeHtml(s.headTitle)}</h2><p>${escapeHtml(s.headDesc)}</p></div>
        ${isOwner ? `<button type="button" class="adm-btn adm-btn--danger" id="adm-panic-revoke-btn">${escapeHtml(s.panicBtn)}</button>` : ''}
      </div>
      ${rows
        ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${escapeHtml(s.colAccount)}</th><th>${escapeHtml(s.colDevice)}</th><th>${escapeHtml(s.colSeen)}</th><th>${escapeHtml(s.colState)}</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<div class="adm-state-box"><h3>${escapeHtml(s.emptyTitle)}</h3><p>${escapeHtml(s.emptyDesc)}</p></div>`}
    </section>`;
}

export function renderSettingsHtml({ locale, settings, actor }) {
  const t = getAdminCopy(locale).settings;
  const isOwner = actor?.role === 'owner';
  const ann = settings?.announcement || { enabled: false, tone: 'info', textId: '', textEn: '' };
  const switchRow = (id, title, desc, checked, disabled) => `
    <div class="adm-policy-row">
      <div class="adm-list-copy"><strong>${escapeHtml(title)}</strong><small>${escapeHtml(desc)}</small></div>
      <button type="button" role="switch" class="adm-switch" id="${id}" aria-checked="${checked ? 'true' : 'false'}" aria-label="${escapeHtml(title)}" ${disabled ? 'disabled' : ''}></button>
    </div>`;
  return `
    <div class="adm-grid-equal">
      <section class="adm-section">
        <div class="adm-section-head"><div><h2>${escapeHtml(t.policyTitle)}</h2><p>${escapeHtml(t.policyDesc)}</p></div></div>
        ${!isOwner ? `<div class="adm-alert">${escapeHtml(t.ownerNotice)}</div>` : ''}
        <div>
          ${switchRow('adm-pol-reg', t.regTitle, t.regDesc, settings?.registrationEnabled !== false, !isOwner)}
          ${switchRow('adm-pol-maint', t.maintTitle, t.maintDesc, Boolean(settings?.maintenanceMode), !isOwner)}
          ${switchRow('adm-pol-gmail', t.gmailTitle, t.gmailDesc, Boolean(settings?.gmailOnly), !isOwner)}
        </div>
        ${isOwner ? `<div class="adm-toolbar"><button type="button" class="adm-btn adm-btn--primary" id="adm-save-policy-btn">${escapeHtml(t.savePolicyBtn)}</button></div>` : ''}
      </section>

      <section class="adm-section">
        <div class="adm-section-head"><div><h2>${escapeHtml(t.bannerTitle)}</h2><p>${escapeHtml(t.bannerDesc)}</p></div></div>
        <form id="adm-banner-form" class="adm-field-stack">
          ${switchRow('adm-ann-enabled', t.bannerEnable, '', Boolean(ann.enabled), false)}
          <div class="adm-field">
            <label for="adm-ann-tone">${escapeHtml(t.bannerTone)}</label>
            <select id="adm-ann-tone" class="adm-select">
              <option value="info"${ann.tone === 'info' ? ' selected' : ''}>${escapeHtml(t.toneInfo)}</option>
              <option value="event"${ann.tone === 'event' ? ' selected' : ''}>${escapeHtml(t.toneEvent)}</option>
              <option value="warning"${ann.tone === 'warning' ? ' selected' : ''}>${escapeHtml(t.toneWarning)}</option>
            </select>
          </div>
          <div class="adm-field">
            <label for="adm-ann-id">${escapeHtml(t.textIdLabel)}</label>
            <textarea id="adm-ann-id" class="adm-textarea" maxlength="220" placeholder="${escapeHtml(t.textIdPh)}">${escapeHtml(ann.textId || '')}</textarea>
          </div>
          <div class="adm-field">
            <label for="adm-ann-en">${escapeHtml(t.textEnLabel)}</label>
            <textarea id="adm-ann-en" class="adm-textarea" maxlength="220" placeholder="${escapeHtml(t.textEnPh)}">${escapeHtml(ann.textEn || '')}</textarea>
          </div>
          <div class="adm-toolbar">
            <button type="submit" class="adm-btn adm-btn--primary">${escapeHtml(t.saveBannerBtn)}</button>
          </div>
        </form>
      </section>
    </div>`;
}

export function renderSystemHtml({ locale, overview }) {
  const t = getAdminCopy(locale).system;
  const c = overview?.content || {};
  const sys = overview?.system || {};
  const conn = sys.connectors || {};
  const connRow = (label, ok, extra = '') => `
    <li class="adm-list-row">
      <div class="adm-list-copy"><strong>${escapeHtml(label)}</strong>${extra ? `<small>${escapeHtml(extra)}</small>` : ''}</div>
      <span class="adm-pill ${ok ? 'adm-pill--ok' : ''}">${escapeHtml(ok ? t.ready : t.standby)}</span>
    </li>`;
  return `
    <section class="adm-section">
      <div class="adm-section-head"><div><h2>${escapeHtml(t.contentTitle)}</h2><p>${escapeHtml(t.contentDesc)}</p></div></div>
      <div class="adm-health-grid">
        <div class="adm-health-item"><span>${escapeHtml(t.profilesId)}</span><strong>${c.profilesId || 0} / 48</strong><small>assets/profiles</small></div>
        <div class="adm-health-item"><span>${escapeHtml(t.profilesEn)}</span><strong>${c.profilesEn || 0} / 48</strong><small>assets/profiles-en</small></div>
        <div class="adm-health-item"><span>${escapeHtml(t.dossiersId)}</span><strong>${c.dossiersId || 0} / 48</strong><small>assets/dossiers</small></div>
        <div class="adm-health-item"><span>${escapeHtml(t.dossiersEn)}</span><strong>${c.dossiersEn || 0} / 48</strong><small>assets/dossiers-en</small></div>
        <div class="adm-health-item"><span>${escapeHtml(t.audioClips)}</span><strong>${c.audioClips || 0}</strong><small>landing/media/audio</small></div>
        <div class="adm-health-item"><span>${escapeHtml(t.audioEntries)}</span><strong>${c.audioEntries || 0}</strong><small>manifest.json</small></div>
      </div>
    </section>

    <div class="adm-grid-equal">
      <section class="adm-section">
        <div class="adm-section-head"><div><h2>${escapeHtml(t.runtimeTitle)}</h2><p>${escapeHtml(t.runtimeDesc)}</p></div></div>
        <ul class="adm-list">
          <li class="adm-list-row"><strong>${escapeHtml(t.nodeVer)}</strong><span class="adm-code">${escapeHtml(sys.nodeVersion || '-')}</span></li>
          <li class="adm-list-row"><strong>${escapeHtml(t.uptime)}</strong><span class="adm-num">${escapeHtml(formatUptime(sys.uptimeSec, locale))}</span></li>
          <li class="adm-list-row"><strong>${escapeHtml(t.memory)}</strong><span class="adm-num">${sys.rssMb || 0} MB / ${sys.heapUsedMb || 0} MB</span></li>
        </ul>
      </section>
      <section class="adm-section">
        <div class="adm-section-head"><div><h2>${escapeHtml(t.connectorsTitle)}</h2></div></div>
        <ul class="adm-list">
          ${connRow(t.connEmail, conn.emailDelivery && conn.emailDelivery !== 'local-terminal', conn.emailDelivery || 'local-terminal')}
          ${connRow(t.connGoogle, Boolean(conn.googleOAuth))}
          ${connRow(t.connAi, Boolean(conn.naraStudyAi))}
          ${connRow(t.connVoice, Boolean(conn.geminiVoice))}
        </ul>
      </section>
    </div>`;
}

export function renderUserDrawerHtml({ locale, detail, actor }) {
  const t = getAdminCopy(locale);
  const u = t.users;
  const user = detail.user;
  const isOwner = actor?.role === 'owner';
  const isSelf = actor?.id === user.id;
  const canModerate = isOwner || user.role !== 'owner';
  const sessionsHtml = detail.sessions?.length
    ? `<ul class="adm-list">${detail.sessions.map(s => `
        <li class="adm-list-row">
          <div class="adm-list-copy"><strong>${escapeHtml(s.device)}</strong><small>${escapeHtml(s.ip || '127.0.0.1')} · ${escapeHtml(formatRelativeTime(s.lastSeenAt, locale))}</small></div>
        </li>`).join('')}</ul>`
    : `<p class="adm-muted">${escapeHtml(u.noSessions)}</p>`;
  return `
    <div class="adm-drawer-head">
      <div>
        <h2 id="adm-drawer-title">${escapeHtml(user.name)}</h2>
        <p class="adm-muted">${escapeHtml(user.email)}</p>
      </div>
      <button type="button" class="adm-icon-btn" id="adm-drawer-close" aria-label="Close">${ICONS.close}</button>
    </div>
    <div class="adm-drawer-body">
      <div class="adm-drawer-block">
        <h3>${escapeHtml(u.drawerAccount)}</h3>
        <div class="adm-toolbar">
          ${rolePill(user.role, t)}
          <span class="adm-pill ${user.status === 'suspended' ? 'adm-pill--danger' : 'adm-pill--ok'}">${escapeHtml(t.status[user.status] || user.status)}</span>
          <span class="adm-pill">${escapeHtml(user.provider)}</span>
        </div>
        <div class="adm-kv-grid">
          <div class="adm-kv"><span>Level</span><strong>Lv. ${user.level} · ${escapeHtml(user.levelName)}</strong></div>
          <div class="adm-kv"><span>Total XP</span><strong>${user.totalXp} XP</strong></div>
          <div class="adm-kv"><span>ID</span><strong>${escapeHtml(user.id)}</strong></div>
          <div class="adm-kv"><span>${escapeHtml(u.colSessions)}</span><strong>${user.activeSessions}</strong></div>
        </div>
      </div>

      <div class="adm-drawer-block">
        <h3>${escapeHtml(u.drawerRole)}</h3>
        ${isOwner
          ? `<div class="adm-toolbar">
               <select id="adm-drawer-role-select" class="adm-select">
                 <option value="user"${user.role === 'user' ? ' selected' : ''}>${escapeHtml(t.roles.user)}</option>
                 <option value="admin"${user.role === 'admin' ? ' selected' : ''}>${escapeHtml(t.roles.admin)}</option>
                 <option value="owner"${user.role === 'owner' ? ' selected' : ''}>${escapeHtml(t.roles.owner)}</option>
               </select>
               <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="adm-drawer-role-save">${escapeHtml(u.saveRoleBtn)}</button>
             </div>`
          : `<p class="adm-muted">${escapeHtml(u.ownerOnlyRole)}</p>`}
      </div>

      <div class="adm-drawer-block">
        <h3>${escapeHtml(u.drawerModeration)}</h3>
        ${sessionsHtml}
        ${canModerate && !isSelf ? `
          <div class="adm-field">
            <input id="adm-suspend-reason" class="adm-input" type="text" maxlength="160" value="${escapeHtml(user.suspendedReason || '')}" placeholder="${escapeHtml(u.reasonPh)}">
          </div>
          <div class="adm-toolbar">
            <button type="button" class="adm-btn adm-btn--sm ${user.status === 'suspended' ? 'adm-btn--primary' : 'adm-btn--danger'}" id="adm-drawer-toggle-status" data-next-status="${user.status === 'suspended' ? 'active' : 'suspended'}">
              ${escapeHtml(user.status === 'suspended' ? u.activateBtn : u.suspendBtn)}
            </button>
            <button type="button" class="adm-btn adm-btn--sm" id="adm-drawer-revoke-sess">${escapeHtml(u.revokeUserSess)}</button>
          </div>` : ''}
      </div>

      ${canModerate ? `
        <div class="adm-drawer-block">
          <h3>${escapeHtml(u.drawerDanger)}</h3>
          <div class="adm-toolbar">
            <button type="button" class="adm-btn adm-btn--sm" id="adm-drawer-reset-prog">${escapeHtml(u.resetProgBtn)}</button>
            ${!isSelf && (isOwner || user.role === 'user') ? `<button type="button" class="adm-btn adm-btn--sm adm-btn--danger" id="adm-drawer-delete-user">${escapeHtml(u.deleteBtn)}</button>` : ''}
          </div>
        </div>` : ''}
    </div>`;
}

export function renderReportsHtml({ locale, reports, counts, filters }) {
  const t = getAdminCopy(locale);
  const rp = t.reports;
  const c = counts || { all: 0, open: 0, in_progress: 0, resolved: 0, dismissed: 0 };
  const statusPills = [
    ['all', rp.allStatus, c.all],
    ['open', rp.statuses.open, c.open],
    ['in_progress', rp.statuses.in_progress, c.in_progress],
    ['resolved', rp.statuses.resolved, c.resolved],
    ['dismissed', rp.statuses.dismissed, c.dismissed],
  ].map(([val, label, num]) => `
    <button type="button" class="adm-filter-pill${filters.status === val ? ' is-active' : ''}" data-adm-report-status="${val}" aria-pressed="${filters.status === val ? 'true' : 'false'}">
      <span>${escapeHtml(label)}</span>
      <strong>${num || 0}</strong>
    </button>`).join('');

  const csvParams = new URLSearchParams({
    format: 'csv',
    status: filters.status || 'all',
    category: filters.category || 'all',
    q: filters.q || '',
  }).toString();

  const rows = (reports || []).map(row => `
    <tr>
      <td>
        <div class="adm-user-cell">
          <strong>${escapeHtml(row.subject)}</strong>
          <small><code class="adm-code">${escapeHtml(row.id)}</code>${row.pageContext ? ` · ${escapeHtml(row.pageContext)}` : ''}</small>
        </div>
      </td>
      <td>
        <div class="adm-user-cell">
          <strong>${escapeHtml(row.userName)}</strong>
          <small>${escapeHtml(row.userEmail)}</small>
        </div>
      </td>
      <td><span class="adm-pill">${escapeHtml(rp.categories[row.category] || row.category)}</span></td>
      <td>${reportPriorityPill(row.priority, t)}</td>
      <td>${reportStatusPill(row.status, t)}</td>
      <td class="adm-num">${escapeHtml(formatRelativeTime(row.createdAt, locale))}</td>
      <td><button type="button" class="adm-btn adm-btn--sm" data-adm-inspect-report="${escapeHtml(row.id)}">${escapeHtml(rp.inspect)}</button></td>
    </tr>`).join('');

  return `
    <section class="adm-section">
      <div class="adm-filter-pills" role="group" aria-label="${escapeHtml(rp.colStatus)}">${statusPills}</div>
      <div class="adm-toolbar">
        <input id="adm-report-q" class="adm-input adm-search" type="search" value="${escapeHtml(filters.q)}" placeholder="${escapeHtml(rp.searchPh)}" aria-label="${escapeHtml(rp.searchPh)}">
        <select id="adm-report-cat" class="adm-select" aria-label="${escapeHtml(rp.colCategory)}">
          <option value="all"${filters.category === 'all' ? ' selected' : ''}>${escapeHtml(rp.allCategories)}</option>
          <option value="bug"${filters.category === 'bug' ? ' selected' : ''}>${escapeHtml(rp.categories.bug)}</option>
          <option value="content"${filters.category === 'content' ? ' selected' : ''}>${escapeHtml(rp.categories.content)}</option>
          <option value="audio"${filters.category === 'audio' ? ' selected' : ''}>${escapeHtml(rp.categories.audio)}</option>
          <option value="account"${filters.category === 'account' ? ' selected' : ''}>${escapeHtml(rp.categories.account)}</option>
          <option value="suggestion"${filters.category === 'suggestion' ? ' selected' : ''}>${escapeHtml(rp.categories.suggestion)}</option>
          <option value="other"${filters.category === 'other' ? ' selected' : ''}>${escapeHtml(rp.categories.other)}</option>
        </select>
        <a class="adm-btn adm-btn--sm" href="/api/admin/reports?${escapeHtml(csvParams)}" download="sapa-asia-user-reports.csv">${escapeHtml(rp.exportCsv)}</a>
      </div>
      ${rows
        ? `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>${escapeHtml(rp.colReport)}</th><th>${escapeHtml(rp.colReporter)}</th><th>${escapeHtml(rp.colCategory)}</th><th>${escapeHtml(rp.colPriority)}</th><th>${escapeHtml(rp.colStatus)}</th><th>${escapeHtml(rp.colTime)}</th><th>${escapeHtml(rp.colAction)}</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<div class="adm-state-box"><h3>${escapeHtml(rp.emptyTitle)}</h3><p>${escapeHtml(rp.emptyDesc)}</p>${(filters.q || filters.status !== 'all' || filters.category !== 'all') ? `<button type="button" class="adm-btn adm-btn--sm" id="adm-report-reset-filter">${escapeHtml(rp.resetFilter)}</button>` : ''}</div>`}
    </section>`;
}

export function renderReportDrawerHtml({ locale, report }) {
  const t = getAdminCopy(locale);
  const rp = t.reports;
  return `
    <div class="adm-drawer-head">
      <div>
        <h2 id="adm-drawer-title">${escapeHtml(report.subject)}</h2>
        <p class="adm-muted"><code class="adm-code">${escapeHtml(report.id)}</code> · ${escapeHtml(report.userName)} (${escapeHtml(report.userEmail)})</p>
      </div>
      <button type="button" class="adm-icon-btn" id="adm-drawer-close" aria-label="Close">${ICONS.close}</button>
    </div>
    <div class="adm-drawer-body">
      <div class="adm-drawer-block">
        <h3>${escapeHtml(rp.drawerMeta)}</h3>
        <div class="adm-toolbar">
          ${reportStatusPill(report.status, t)}
          ${reportPriorityPill(report.priority, t)}
          <span class="adm-pill">${escapeHtml(rp.categories[report.category] || report.category)}</span>
        </div>
        <div class="adm-kv-grid">
          <div class="adm-kv"><span>${escapeHtml(rp.labelCreated)}</span><strong>${escapeHtml(formatRelativeTime(report.createdAt, locale))}</strong></div>
          <div class="adm-kv"><span>${escapeHtml(rp.labelHandled)}</span><strong>${escapeHtml(report.handledBy || '-')}</strong></div>
          <div class="adm-kv"><span>${escapeHtml(rp.labelContext)}</span><strong>${escapeHtml(report.pageContext || '-')}</strong></div>
          <div class="adm-kv"><span>${escapeHtml(rp.labelDevice)}</span><strong>${escapeHtml(report.deviceInfo || '-')}</strong></div>
        </div>
        ${report.userId ? `<div class="adm-toolbar"><button type="button" class="adm-btn adm-btn--sm" id="adm-report-jump-user" data-user-id="${escapeHtml(report.userId)}">${escapeHtml(rp.viewUserBtn)}</button></div>` : ''}
      </div>

      <div class="adm-drawer-block">
        <h3>${escapeHtml(rp.drawerMessage)}</h3>
        <div class="adm-report-msg">${escapeHtml(report.message)}</div>
      </div>

      <div class="adm-drawer-block">
        <h3>${escapeHtml(rp.drawerAction)}</h3>
        <form id="adm-report-update-form" class="adm-field-stack">
          <div class="adm-drawer-form-grid">
            <div class="adm-field">
              <label for="adm-rpt-status">${escapeHtml(rp.fieldStatus)}</label>
              <select id="adm-rpt-status" class="adm-select">
                <option value="open"${report.status === 'open' ? ' selected' : ''}>${escapeHtml(rp.statuses.open)}</option>
                <option value="in_progress"${report.status === 'in_progress' ? ' selected' : ''}>${escapeHtml(rp.statuses.in_progress)}</option>
                <option value="resolved"${report.status === 'resolved' ? ' selected' : ''}>${escapeHtml(rp.statuses.resolved)}</option>
                <option value="dismissed"${report.status === 'dismissed' ? ' selected' : ''}>${escapeHtml(rp.statuses.dismissed)}</option>
              </select>
            </div>
            <div class="adm-field">
              <label for="adm-rpt-priority">${escapeHtml(rp.fieldPriority)}</label>
              <select id="adm-rpt-priority" class="adm-select">
                <option value="normal"${report.priority === 'normal' ? ' selected' : ''}>${escapeHtml(rp.priorities.normal)}</option>
                <option value="high"${report.priority === 'high' ? ' selected' : ''}>${escapeHtml(rp.priorities.high)}</option>
                <option value="urgent"${report.priority === 'urgent' ? ' selected' : ''}>${escapeHtml(rp.priorities.urgent)}</option>
              </select>
            </div>
          </div>
          <div class="adm-field">
            <label for="adm-rpt-note">${escapeHtml(rp.fieldNote)}</label>
            <textarea id="adm-rpt-note" class="adm-textarea" maxlength="600" placeholder="${escapeHtml(rp.notePh)}">${escapeHtml(report.adminNote || '')}</textarea>
          </div>
          <div class="adm-toolbar">
            <button type="submit" class="adm-btn adm-btn--primary adm-btn--sm" id="adm-rpt-save-btn">${escapeHtml(rp.saveBtn)}</button>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" id="adm-rpt-delete-btn">${escapeHtml(rp.deleteBtn)}</button>
          </div>
        </form>
      </div>
    </div>`;
}

export function renderConfirmModalHtml({ locale, kind, user, report }) {
  const t = getAdminCopy(locale);
  if (kind === 'delete-report') {
    return `
      <h2 id="adm-modal-title">${escapeHtml(t.reports.deleteModalTitle)}</h2>
      <p>${escapeHtml(t.reports.deleteModalDesc)}</p>
      <p><code class="adm-code">${escapeHtml(report?.id || '')}</code> · ${escapeHtml(report?.subject || '')}</p>
      <div class="adm-modal-actions">
        <button type="button" class="adm-btn" id="adm-modal-cancel">${escapeHtml(t.users.cancel)}</button>
        <button type="button" class="adm-btn adm-btn--danger" id="adm-modal-confirm">${escapeHtml(t.reports.confirmDeleteBtn)}</button>
      </div>`;
  }
  if (kind === 'delete-user') {
    return `
      <h2 id="adm-modal-title">${escapeHtml(t.users.deleteModalTitle)}</h2>
      <p>${escapeHtml(t.users.deleteModalDesc)}</p>
      <p><code class="adm-code">${escapeHtml(user.email)}</code></p>
      <input id="adm-modal-confirm-email" class="adm-input" type="email" autocomplete="off" placeholder="${escapeHtml(user.email)}">
      <div class="adm-modal-actions">
        <button type="button" class="adm-btn" id="adm-modal-cancel">${escapeHtml(t.users.cancel)}</button>
        <button type="button" class="adm-btn adm-btn--danger" id="adm-modal-confirm">${escapeHtml(t.users.confirmDeleteBtn)}</button>
      </div>`;
  }
  if (kind === 'reset-progress') {
    return `
      <h2 id="adm-modal-title">${escapeHtml(t.users.resetModalTitle)}</h2>
      <p>${escapeHtml(t.users.resetModalDesc)}</p>
      <div class="adm-modal-actions">
        <button type="button" class="adm-btn" id="adm-modal-cancel">${escapeHtml(t.users.cancel)}</button>
        <button type="button" class="adm-btn adm-btn--danger" id="adm-modal-confirm">${escapeHtml(t.users.confirmResetBtn)}</button>
      </div>`;
  }
  return `
    <h2 id="adm-modal-title">${escapeHtml(t.sessions.panicModalTitle)}</h2>
    <p>${escapeHtml(t.sessions.panicModalDesc)}</p>
    <div class="adm-modal-actions">
      <button type="button" class="adm-btn" id="adm-modal-cancel">${escapeHtml(t.users.cancel)}</button>
      <button type="button" class="adm-btn adm-btn--danger" id="adm-modal-confirm">${escapeHtml(t.sessions.confirmPanicBtn)}</button>
    </div>`;
}
