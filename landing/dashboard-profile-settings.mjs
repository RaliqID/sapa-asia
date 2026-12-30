import { isSafeAvatarUrl } from './auth.mjs';
import { AVATAR_TONES, SPEAKER_ICON, escapeHtml } from './dashboard-prefs.mjs';
import { FLAG_EN_SVG, FLAG_ID_SVG, getLocale } from './i18n.mjs';
import { soundEngine } from './sound-engine.mjs';

const SVG_CAMERA = '<svg viewBox="0 0 20 20" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h1.7l1.2-1.8h4.2L13.3 5H15a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><circle cx="10" cy="10.5" r="2.6"/></svg>';
const SVG_CLOSE = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m5.5 5.5 9 9m0-9-9 9"/></svg>';
const SVG_UPLOAD = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13V4m0 0-3.5 3.5M10 4l3.5 3.5M3.5 14.5v1a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-1"/></svg>';
const SVG_DOWNLOAD = '<svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 4v9m0 0-3.5-3.5M10 13l3.5-3.5M3.5 14.5v1a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-1"/></svg>';
const SVG_PREV = '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.5 5-5 5 5 5"/></svg>';
const SVG_NEXT = '<svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.5 5 5 5-5 5"/></svg>';

export function renderAvatarInner(user, displayName) {
  const safe = isSafeAvatarUrl(user?.avatar) ? user.avatar : '';
  if (safe) return `<img src="${escapeHtml(safe)}" alt="${escapeHtml(displayName)}" referrerpolicy="no-referrer">`;
  return escapeHtml(String(displayName || 'N').trim().charAt(0).toUpperCase() || 'N');
}

export function buildDrawerHeadHtml({ user, displayName, tone, isPassportTab }) {
  const providerLabel = user.provider === 'google' ? 'Akun Google' : 'Email Terverifikasi';
  const roleBadge = user?.role === 'owner'
    ? '<span class="profile-role-badge profile-role-badge--owner">Owner</span>'
    : user?.role === 'admin'
      ? '<span class="profile-role-badge profile-role-badge--admin">Pengurus</span>'
      : '';
  return `
    <div class="profile-head-row">
      <div class="profile-identity">
        <button type="button" class="profile-avatar-btn" id="profile-head-avatar-btn" aria-label="Ganti foto profil" title="Ganti foto profil">
          <span class="profile-big-avatar" style="background:${tone.bg};color:${tone.ink};">${renderAvatarInner(user, displayName)}</span>
          <span class="profile-avatar-cam" aria-hidden="true">${SVG_CAMERA}</span>
        </button>
        <div class="profile-id-copy">
          <h2 class="profile-id-title" id="profile-drawer-title">${escapeHtml(displayName)}</h2>
          <p class="profile-id-meta">
            ${roleBadge}
            <span class="profile-provider-badge">${escapeHtml(providerLabel)}</span>
            ${user.email ? `<span>${escapeHtml(user.email)}</span>` : ''}
          </p>
        </div>
      </div>
      <button type="button" class="profile-close-btn" id="profile-close-btn" aria-label="Tutup panel profil">${SVG_CLOSE}</button>
    </div>
    <div class="profile-tab-bar" role="tablist" aria-label="Bagian paspor dan pengaturan">
      <button type="button" role="tab" class="profile-tab-btn${isPassportTab ? ' is-active' : ''}" data-profile-tab="passport" aria-selected="${isPassportTab ? 'true' : 'false'}">Paspor Saya</button>
      <button type="button" role="tab" class="profile-tab-btn${!isPassportTab ? ' is-active' : ''}" data-profile-tab="prefs" aria-selected="${!isPassportTab ? 'true' : 'false'}">Pengaturan</button>
    </div>
  `;
}

function buildStatusLine(feedback) {
  if (!feedback?.text) return '';
  return `<p class="pd-status ${feedback.ok ? 'is-ok' : 'is-err'}" role="status">${escapeHtml(feedback.text)}</p>`;
}

function buildSubTabsHtml(subTab) {
  const tabs = [
    ['general', 'Umum'],
    ['data', 'Data'],
    ['security', 'Keamanan'],
  ];
  return `<div class="pd-subtabs" role="tablist" aria-label="Kategori pengaturan">
    ${tabs.map(([id, label]) => `<button type="button" role="tab" class="pd-subtab${subTab === id ? ' is-active' : ''}" data-settings-subtab="${id}" aria-selected="${subTab === id ? 'true' : 'false'}">${label}</button>`).join('')}
  </div>`;
}

function buildGeneralSectionHtml({ user, displayName, tone, prefs, state }) {
  const hasPhoto = Boolean(isSafeAvatarUrl(user?.avatar));
  const dots = Object.entries(AVATAR_TONES).map(([key, t]) =>
    `<button type="button" class="avatar-dot-btn${prefs.avatarTone === key ? ' is-active' : ''}" data-avatar-tone="${key}" style="background:${t.bg};" title="${escapeHtml(t.label)}" aria-label="Warna avatar ${escapeHtml(t.label)}"></button>`,
  ).join('');
  return `
    <section class="pd-section" aria-label="Foto dan profil">
      <div class="pd-section-head"><h3 class="pd-section-title">Foto &amp; Profil</h3></div>
      <div class="pd-photo-card">
        <span class="pd-photo-preview" style="background:${tone.bg};color:${tone.ink};">${renderAvatarInner(user, displayName)}</span>
        <div class="pd-photo-actions">
          <div class="pd-photo-btns">
            <button type="button" class="pd-btn pd-btn--primary" id="pd-avatar-upload-btn" ${state.avatarBusy ? 'disabled' : ''}>${SVG_UPLOAD}<span>${state.avatarBusy ? 'Mengunggah...' : 'Unggah Foto'}</span></button>
            ${hasPhoto ? `<button type="button" class="pd-btn pd-btn--danger" id="pd-avatar-remove-btn" ${state.avatarBusy ? 'disabled' : ''}>Hapus</button>` : ''}
          </div>
          <p class="pd-section-desc">JPG, PNG, atau WebP. Otomatis dipotong kotak dan dikompresi aman.</p>
        </div>
      </div>
      ${buildStatusLine(state.profileFeedback)}
      <div class="pd-divider"></div>
      <form id="profile-identity-form" class="pref-field">
        <label for="pref-name">Nama panggilan</label>
        <div class="pd-name-row">
          <input id="pref-name" class="pref-input" type="text" maxlength="40" value="${escapeHtml(displayName)}" required>
          <button type="submit" class="pd-btn pd-btn--primary" style="height:40px;">Simpan</button>
        </div>
      </form>
      <div class="avatar-color-row">
        <span class="pd-section-desc">Warna inisial (saat tanpa foto)</span>
        <div class="avatar-dots">${dots}</div>
      </div>
    </section>
    <section class="pd-section" aria-label="Tampilan dan suara">
      <h3 class="pd-section-title">Tampilan &amp; Suara</h3>
      <div class="pref-field">
        <label>Tema Dashboard</label>
        <div class="seg-row seg-row--2">
          <button type="button" class="seg-btn${prefs.theme !== 'dark' ? ' is-active' : ''}" data-pref-theme="light">Siang Hangat</button>
          <button type="button" class="seg-btn${prefs.theme === 'dark' ? ' is-active' : ''}" data-pref-theme="dark">Studio Malam</button>
        </div>
      </div>
      <div class="pref-field">
        <div class="pd-audio-head">
          <label>Kualitas 3D</label>
          <span style="font-size:0.72rem;color:var(--pd-muted);">Ringan menghemat GPU</span>
        </div>
        <div class="seg-row">
          <button type="button" class="seg-btn${(prefs.graphicsMode || 'auto') === 'auto' ? ' is-active' : ''}" data-pref-graphics="auto" aria-pressed="${(prefs.graphicsMode || 'auto') === 'auto' ? 'true' : 'false'}">Otomatis</button>
          <button type="button" class="seg-btn${prefs.graphicsMode === 'hd' ? ' is-active' : ''}" data-pref-graphics="hd" aria-pressed="${prefs.graphicsMode === 'hd' ? 'true' : 'false'}">HD</button>
          <button type="button" class="seg-btn${prefs.graphicsMode === 'lite' ? ' is-active' : ''}" data-pref-graphics="lite" aria-pressed="${prefs.graphicsMode === 'lite' ? 'true' : 'false'}">Ringan</button>
        </div>
      </div>
      <div class="pref-field">
        <label>Bahasa Aplikasi</label>
        <div class="seg-row seg-row--2" data-i18n-skip>
          <button type="button" class="seg-btn${getLocale() !== 'en' ? ' is-active' : ''}" data-set-locale="id" aria-pressed="${getLocale() !== 'en' ? 'true' : 'false'}" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;">${FLAG_ID_SVG}<span>Indonesia</span></button>
          <button type="button" class="seg-btn${getLocale() === 'en' ? ' is-active' : ''}" data-set-locale="en" aria-pressed="${getLocale() === 'en' ? 'true' : 'false'}" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;">${FLAG_EN_SVG}<span>English</span></button>
        </div>
      </div>
      <div class="pref-field">
        <div class="pd-audio-head">
          <label>Kecepatan Suara Sapaan</label>
          <button type="button" class="pd-btn" id="pref-test-audio" style="min-height:28px;padding:0 10px;font-size:0.74rem;">${SPEAKER_ICON} Uji</button>
        </div>
        <div class="seg-row">
          <button type="button" class="seg-btn${prefs.audioRate === 0.78 ? ' is-active' : ''}" data-pref-rate="0.78">Lambat</button>
          <button type="button" class="seg-btn${prefs.audioRate === 0.94 ? ' is-active' : ''}" data-pref-rate="0.94">Normal</button>
          <button type="button" class="seg-btn${prefs.audioRate === 1.08 ? ' is-active' : ''}" data-pref-rate="1.08">Cepat</button>
        </div>
      </div>
      <div class="pref-field">
        <div class="pd-audio-head">
          <label>Efek Suara Interaksi (SFX)</label>
          <button type="button" class="pd-btn" id="pref-test-sfx" style="min-height:28px;padding:0 10px;font-size:0.74rem;">Uji SFX</button>
        </div>
        <div class="seg-row seg-row--4">
          <button type="button" class="seg-btn${!prefs.sfxEnabled ? ' is-active' : ''}" data-pref-sfx="0">Mati</button>
          <button type="button" class="seg-btn${prefs.sfxEnabled && prefs.sfxVolume <= 0.35 ? ' is-active' : ''}" data-pref-sfx="0.3">Lembut</button>
          <button type="button" class="seg-btn${prefs.sfxEnabled && prefs.sfxVolume > 0.35 && prefs.sfxVolume < 0.75 ? ' is-active' : ''}" data-pref-sfx="0.55">Sedang</button>
          <button type="button" class="seg-btn${prefs.sfxEnabled && prefs.sfxVolume >= 0.75 ? ' is-active' : ''}" data-pref-sfx="0.85">Kuat</button>
        </div>
      </div>
      <div class="pref-field">
        <div class="pd-audio-head">
          <label>Musik Latar Ekspedisi (BGM)</label>
          <span style="font-size:0.72rem;color:var(--pd-muted);">Auto-pelan saat audio frasa</span>
        </div>
        <div class="seg-row seg-row--4">
          <button type="button" class="seg-btn${!prefs.bgmEnabled ? ' is-active' : ''}" data-pref-bgm="0">Mati</button>
          <button type="button" class="seg-btn${prefs.bgmEnabled && prefs.bgmVolume <= 0.3 ? ' is-active' : ''}" data-pref-bgm="0.24">Pelan</button>
          <button type="button" class="seg-btn${prefs.bgmEnabled && prefs.bgmVolume > 0.3 && prefs.bgmVolume < 0.49 ? ' is-active' : ''}" data-pref-bgm="0.4">Sedang</button>
          <button type="button" class="seg-btn${prefs.bgmEnabled && prefs.bgmVolume >= 0.49 ? ' is-active' : ''}" data-pref-bgm="0.58">Kuat</button>
        </div>
        <div class="pd-bgm-track-row" role="group" aria-label="Pilih lagu latar">
          <button type="button" class="pd-bgm-step" id="pref-bgm-prev" aria-label="Lagu sebelumnya">${SVG_PREV}</button>
          <span class="pd-bgm-label" id="pref-bgm-label">
            <strong>${escapeHtml(soundEngine.getState().trackLabel || 'Rising Moon')}</strong>
            <small>${soundEngine.getState().trackIndex + 1}/${soundEngine.getState().trackCount}</small>
          </span>
          <button type="button" class="pd-bgm-step" id="pref-bgm-next" aria-label="Lagu berikutnya">${SVG_NEXT}</button>
        </div>
        <p class="pd-bgm-note">Lagu mengalir terus saat pindah tab agar tidak terpotong.</p>
      </div>
    </section>
    <section class="pd-section" aria-label="Bantuan dan identitas">
      <h3 class="pd-section-title">Panduan &amp; Identitas Belajar</h3>
      <div class="pd-backup-actions">
        <button type="button" class="pd-btn" id="dashboard-tour-replay-btn">Panduan Nara</button>
        <button type="button" class="pd-btn" id="pd-edit-onboarding-btn">Kuesioner Identitas</button>
      </div>
      <button type="button" class="pd-btn" id="pd-open-report-btn">Laporkan Masalah / Saran</button>
    </section>`;
}

function buildDataSectionHtml({ state }) {
  const pendingImport = state.pendingBackup;
  const confirmImportUi = pendingImport
    ? `<div class="pd-backup-confirm">
         <span>Pulihkan <strong>${pendingImport.count} data progres</strong> dari cadangan${pendingImport.exportedAt ? ` (${escapeHtml(pendingImport.exportedAt.slice(0, 10))})` : ''}? Data saat ini akan ditimpa.</span>
         <div class="pd-backup-confirm-btns">
           <button type="button" class="pd-btn pd-btn--primary" id="pd-backup-confirm-btn">Ya, Pulihkan</button>
           <button type="button" class="pd-btn" id="pd-backup-cancel-btn">Batal</button>
         </div>
       </div>`
    : '';
  const resetUi = state.confirmReset
    ? `<div class="pd-danger-box">
         <strong style="font-size:0.82rem;color:var(--pd-ink);">Hapus semua XP, Quest &amp; stempel Paspor?</strong>
         <div class="pd-backup-confirm-btns">
           <button type="button" class="pd-btn pd-btn--danger" id="account-reset-confirm" style="flex:1;">Ya, Reset Semua</button>
           <button type="button" class="pd-btn" id="account-reset-cancel">Batal</button>
         </div>
       </div>`
    : `<div class="pd-danger-box">
         <h3 class="pd-section-title">Reset Progres Lokal</h3>
         <p class="pd-section-desc">Menghapus XP, stempel, dan riwayat latihan di perangkat ini. Buat cadangan dulu bila ingin menyimpan.</p>
         <button type="button" class="pd-btn pd-btn--danger" id="account-reset-ask" style="justify-self:start;">Reset Progres</button>
       </div>`;
  return `
    <section class="pd-section" aria-label="Cadangan progres JSON">
      <h3 class="pd-section-title">Cadangan Progres (JSON)</h3>
      <p class="pd-section-desc">Ekspor seluruh jejak belajar, catatan, SRS, dan stempel ke berkas JSON untuk dipindahkan ke perangkat lain. Kata sandi &amp; sesi akun tidak ikut diekspor.</p>
      <div class="pd-backup-actions">
        <button type="button" class="pd-btn pd-btn--primary" id="pd-backup-export-btn">${SVG_DOWNLOAD}<span>Ekspor JSON</span></button>
        <button type="button" class="pd-btn" id="pd-backup-import-btn">${SVG_UPLOAD}<span>Impor JSON</span></button>
      </div>
      ${confirmImportUi}
      ${buildStatusLine(state.backupFeedback)}
    </section>
    ${resetUi}`;
}

function formatSessionTime(ts) {
  const num = Number(ts);
  if (!Number.isFinite(num) || num <= 0) return 'baru saja';
  const diffMin = Math.max(0, Math.round((Date.now() - num) / 60_000));
  if (diffMin < 1) return 'baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  return new Date(num).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function buildSecuritySectionHtml({ user, state }) {
  const isLocalEmail = user.provider !== 'google';
  const verifiedLabel = isLocalEmail ? 'Email terverifikasi OTP' : 'Akun Google terverifikasi';
  const listHtml = state.sessionsLoading
    ? `<p class="sec-note">Memuat daftar perangkat aktif…</p>`
    : state.sessionsError
      ? `<p class="sec-note is-warn">${escapeHtml(state.sessionsError)}</p>`
      : !state.sessions?.length
        ? `<p class="sec-note">Tidak ada sesi server aktif terdeteksi.</p>`
        : `<ul class="sec-session-list">${state.sessions.map(s => `
            <li class="sec-session-item${s.isCurrent ? ' is-current' : ''}">
              <div class="sec-session-meta">
                <strong>${escapeHtml(s.device || 'Perangkat lokal')}</strong>
                <small>${s.isCurrent ? 'Sesi ini · ' : ''}${escapeHtml(formatSessionTime(s.lastSeenAt))}</small>
              </div>
              ${s.isCurrent
                ? `<span class="sec-session-badge">Aktif</span>`
                : `<button type="button" class="sec-revoke-btn" data-revoke-session="${escapeHtml(s.sessionId)}">Cabut</button>`}
            </li>`).join('')}</ul>`;
  const logoutAllUi = state.confirmLogoutAll
    ? `<div class="pd-backup-confirm">
         <span>Keluar dari semua perangkat?</span>
         <div class="pd-backup-confirm-btns">
           <button type="button" class="pd-btn pd-btn--danger" id="sec-logout-all-confirm">Ya, Keluar</button>
           <button type="button" class="pd-btn" id="sec-logout-all-cancel">Batal</button>
         </div>
       </div>`
    : `<button type="button" class="pd-btn" id="sec-logout-all-ask">Keluar dari semua perangkat</button>`;
  const pwBlock = isLocalEmail
    ? `<section class="pd-section" aria-label="Ubah kata sandi">
         <h3 class="pd-section-title">Ubah Kata Sandi</h3>
         <form id="account-password-form" class="profile-details-form">
           <input id="pass-current" class="pref-input" type="password" autocomplete="current-password" placeholder="Kata sandi saat ini" required>
           <input id="pass-new" class="pref-input" type="password" autocomplete="new-password" placeholder="Kata sandi baru (min. 8 karakter, huruf + angka)" required>
           ${buildStatusLine(state.passwordFeedback)}
           <button type="submit" class="pd-btn pd-btn--primary">Perbarui Kata Sandi</button>
         </form>
       </section>`
    : '';
  const deleteBlock = state.confirmDeleteAccount
    ? `<section class="pd-section" aria-label="Konfirmasi hapus akun permanen">
         <h3 class="pd-section-title">Hapus Akun Permanen</h3>
         <p class="pd-section-desc">Semua data progres, catatan jurnal, stempel paspor, dan sesi aktif akan dihapus permanen dan tidak bisa dikembalikan.</p>
         <form id="account-delete-form" class="profile-details-form">
           ${isLocalEmail ? '<input id="del-acc-password" class="pref-input" type="password" autocomplete="current-password" placeholder="Masukkan kata sandi saat ini" required>' : ''}
           <input id="del-acc-confirm" class="pref-input" type="text" autocomplete="off" placeholder="Ketik HAPUS untuk konfirmasi" required>
           ${buildStatusLine(state.deleteFeedback)}
           <div class="pd-backup-confirm-btns">
             <button type="submit" class="pd-btn pd-btn--danger">Ya, Hapus Permanen</button>
             <button type="button" class="pd-btn" id="sec-delete-cancel">Batal</button>
           </div>
         </form>
       </section>`
    : `<section class="pd-section" aria-label="Zona berbahaya">
         <h3 class="pd-section-title">Hapus Akun</h3>
         <p class="pd-section-desc">Menghapus akun beserta seluruh progres dan sesi server secara permanen.</p>
         ${buildStatusLine(state.deleteFeedback)}
         <button type="button" class="pd-btn pd-btn--danger" id="sec-delete-ask">Hapus Akun Permanen</button>
       </section>`;
  return `
    <section class="pd-section" aria-label="Sesi perangkat aktif">
      <div class="pd-section-head">
        <h3 class="pd-section-title">Sesi Aktif</h3>
        <span class="sec-verified-chip">${escapeHtml(verifiedLabel)}</span>
      </div>
      ${buildStatusLine(state.sessionFeedback)}
      ${listHtml}
      ${state.sessions?.length ? logoutAllUi : ''}
    </section>
    ${pwBlock}
    ${deleteBlock}`;
}

export function buildSettingsTabHtml({ user, displayName, tone, prefs, state }) {
  const subTab = state.settingsSubTab || 'general';
  const content = subTab === 'data'
    ? buildDataSectionHtml({ state })
    : subTab === 'security'
      ? buildSecuritySectionHtml({ user, state })
      : buildGeneralSectionHtml({ user, displayName, tone, prefs, state });
  return `
    <input type="file" id="pd-backup-file-input" accept="application/json,.json" hidden>
    ${buildSubTabsHtml(subTab)}
    ${content}
    <div class="profile-footer-stack">
      <div class="profile-sub-actions">
        <a class="profile-text-btn" href="/landing/">&#8592; Beranda Sapa Asia</a>
        <button type="button" class="profile-text-btn" id="pd-back-passport">Lihat Paspor &#8594;</button>
      </div>
      <button type="button" class="cta-danger" id="account-logout-btn">Keluar dari Akun</button>
    </div>`;
}
