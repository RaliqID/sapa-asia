import {
  logout,
  serverChangePassword,
  serverListSessions,
  serverLogout,
  serverLogoutAll,
  serverRevokeSession,
  updateCurrentUserProfile,
} from './auth.mjs';
import { deskLanguageCatalog, expeditionCountries } from './expedition-data.mjs';
import {
  AVATAR_TONES,
  SPEAKER_ICON,
  computeTotalXp,
  emptyProgressEntry,
  escapeHtml,
} from './dashboard-prefs.mjs';
import { downloadPassportCardPng, evaluateAchievements } from './passport-card.mjs';

function buildDrawerHeadHtml({ user, displayName, tone, editingIdentity, isPassportTab }) {
  const providerLabel = user.provider === 'google' ? 'Akun Google' : 'Akun Email';
  return `
    <div class="profile-head-row">
      <div class="profile-identity">
        <span class="profile-big-avatar" style="background:${tone.bg};color:${tone.ink};" aria-hidden="true">
          ${escapeHtml(displayName.trim().charAt(0).toUpperCase() || 'N')}
        </span>
        <div class="profile-id-copy">
          <div class="profile-id-name-row">
            <h2 class="profile-id-title" id="profile-drawer-title">${escapeHtml(displayName)}</h2>
            <button type="button" class="profile-edit-toggle${editingIdentity ? ' is-active' : ''}" id="profile-edit-toggle" aria-label="Ubah nama panggilan dan warna avatar" title="Ubah nama &amp; avatar">&#9998;</button>
          </div>
          <p class="profile-id-meta">
            <span class="profile-provider-badge">${escapeHtml(providerLabel)}</span>
            ${user.email ? `<span>${escapeHtml(user.email)}</span>` : ''}
          </p>
        </div>
      </div>
      <button type="button" class="profile-close-btn" id="profile-close-btn" aria-label="Tutup panel profil">&#10005;</button>
    </div>
    <div class="profile-tab-bar" role="tablist" aria-label="Bagian paspor dan pengaturan">
      <button type="button" role="tab" class="profile-tab-btn${isPassportTab ? ' is-active' : ''}" data-profile-tab="passport" aria-selected="${isPassportTab ? 'true' : 'false'}">Paspor Saya</button>
      <button type="button" role="tab" class="profile-tab-btn${!isPassportTab ? ' is-active' : ''}" data-profile-tab="prefs" aria-selected="${!isPassportTab ? 'true' : 'false'}">Pengaturan</button>
    </div>
  `;
}

function buildIdentityEditHtml({ displayName, prefs, editingIdentity, feedback }) {
  if (!editingIdentity) {
    return feedback ? `<div class="feedback-banner ${feedback.ok ? 'is-success' : 'is-wrong'}">${escapeHtml(feedback.text)}</div>` : '';
  }
  const dots = Object.entries(AVATAR_TONES).map(([key, t]) => `
    <button type="button" class="avatar-dot-btn${prefs.avatarTone === key ? ' is-active' : ''}" data-avatar-tone="${key}" style="background:${t.bg};" title="${escapeHtml(t.label)}" aria-label="Warna avatar ${escapeHtml(t.label)}"></button>
  `).join('');
  return `
    <form id="profile-identity-form" class="passport-edit-box">
      <div class="pref-field">
        <label for="pref-name">Nama panggilan (disapa oleh Nara)</label>
        <div class="pref-inline-row">
          <input id="pref-name" class="pref-input" type="text" maxlength="40" value="${escapeHtml(displayName)}" required>
          <button type="submit" class="cta-primary" style="padding:0 15px;height:40px;">Simpan</button>
        </div>
      </div>
      <div class="avatar-color-row">
        <span style="font-size:12.5px;font-weight:700;color:var(--ink);">Warna avatar</span>
        <div class="avatar-dots">${dots}</div>
      </div>
      ${feedback ? `<div class="feedback-banner ${feedback.ok ? 'is-success' : 'is-wrong'}">${escapeHtml(feedback.text)}</div>` : ''}
    </form>
  `;
}

function buildAchievementsHtml(achievements) {
  const tiles = achievements.items.map(item => `
    <li class="passport-badge${item.unlocked ? ' is-unlocked' : ''}" title="${escapeHtml(item.desc)}">
      <span class="passport-badge-stage">${escapeHtml(item.stage)}</span>
      <strong>${escapeHtml(item.title)}</strong>
      <small>${item.unlocked ? 'Terbuka' : escapeHtml(item.desc)}</small>
    </li>`).join('');
  return `
    <section class="passport-badges" aria-label="Lencana ekspedisi lintas 5 tahap">
      <div class="passport-badges-head">
        <h3>Lencana Ekspedisi</h3>
        <span>${achievements.unlockedCount}/${achievements.totalCount} terbuka</span>
      </div>
      <ul class="passport-badge-grid">${tiles}</ul>
      <button type="button" class="passport-action-btn" id="passport-download-card">
        <span><strong>Unduh Kartu Paspor (PNG)</strong><small>Bagikan ringkasan ekspedisi 5 tahapmu</small></span><span aria-hidden="true">&#8595;</span>
      </button>
    </section>`;
}

function buildExplorerIdentityStripHtml(profile) {
  if (!profile) {
    return `
      <section class="passport-identity-strip" aria-label="Identitas penjelajah">
        <div>
          <strong>Identitas Penjelajah belum diatur</strong>
          <small>Isi 5 pertanyaan singkat agar Asisten Nara &amp; Atlas menyesuaikan tujuan belajarmu.</small>
        </div>
        <button type="button" class="passport-srs-btn" id="passport-edit-identity">Atur Profil</button>
      </section>`;
  }
  return `
    <section class="passport-identity-strip" aria-label="Identitas penjelajah">
      <div>
        <span class="passport-id-kicker">Gelar Ekspedisi</span>
        <strong>${escapeHtml(profile.archetype)}</strong>
        <small>${escapeHtml(profile.ageLabel)} · ${escapeHtml(profile.paceLabel)} · ${escapeHtml(profile.startingRegion)}</small>
      </div>
      <button type="button" class="passport-srs-btn" id="passport-edit-identity">Ubah</button>
    </section>`;
}

function buildPassportTabHtml({ displayName, prefs, state, stats, explorerProfile }) {
  const { journey, totalXp, xpPct, exploredCount, metrics, streak, achievements } = stats;
  const stampsHtml = deskLanguageCatalog.map(item => {
    const done = (metrics.languageTopicCounts?.[item.id] || 0) >= 3;
    return `<button type="button" class="passport-stamp-chip${done ? ' is-stamped' : ''}" data-passport-country="${escapeHtml(item.id)}"><span class="passport-stamp-dot" aria-hidden="true">${done ? '&#10003;' : '&#9675;'}</span><span>${escapeHtml(item.countryName)}</span></button>`;
  }).join('');
  return `
    ${buildIdentityEditHtml({ displayName, prefs, editingIdentity: state.editingIdentity, feedback: state.profileFeedback })}
    ${buildExplorerIdentityStripHtml(explorerProfile)}
    <section class="passport-book-card" aria-label="Ringkasan Paspor Ekspedisi">
      <div class="passport-book-top">
        <div>
          <span class="passport-book-kicker">Paspor Ekspedisi Asia</span>
          <h3 class="passport-book-rank">Lv. ${journey.level} · ${escapeHtml(journey.levelName)}</h3>
        </div>
        <span class="passport-xp-badge">${totalXp} XP</span>
      </div>
      <div class="passport-xp-track" aria-hidden="true"><i style="width:${xpPct}%"></i></div>
      <div class="passport-stat-grid">
        <div class="passport-stat"><span>Negara dijelajahi</span><strong>${exploredCount} <small>/ 48</small></strong></div>
        <div class="passport-stat"><span>Topik Bahasa</span><strong>${metrics.completedTopics || 0} <small>/ ${metrics.totalTopics || 36}</small></strong></div>
        <div class="passport-stat"><span>Quest 48 Negara</span><strong>${metrics.questConqueredCount || 0} <small>/ 48</small></strong></div>
        <div class="passport-stat"><span>Pulau Festival 3D</span><strong>${metrics.litLanterns || 0}/10 <small>· ${metrics.foundArtifacts || 0}/15</small></strong></div>
      </div>
      <div class="passport-srs-strip">
        <div><strong>Dek Hafalan SRS</strong><small>${metrics.srsMastered || 0}/48 dikuasai · ${metrics.srsDue || 0} jatuh tempo · ${streak} hari</small></div>
        <button type="button" class="passport-srs-btn" id="passport-open-srs">Latih SRS &#8594;</button>
      </div>
      <div class="passport-stamps-row" aria-label="Progres 12 Bahasa Asia">${stampsHtml}</div>
    </section>
    ${buildAchievementsHtml(achievements)}
    <div class="passport-quick-actions">
      <button type="button" class="passport-action-btn" id="passport-goto-calendar"><span><strong>Kalender &amp; Jejak Belajar</strong><small>Lihat riwayat belajar harianmu</small></span><span aria-hidden="true">&#8594;</span></button>
      <button type="button" class="passport-action-btn" id="passport-start-tour"><span><strong>Ulangi Panduan Nara</strong><small>Tur sorotan fitur di Dashboard</small></span><span aria-hidden="true">&#8594;</span></button>
    </div>
    <div class="profile-footer-stack">
      <div class="profile-sub-actions">
        <a class="profile-text-btn" href="/landing/">&#8592; Beranda Sapa Asia</a>
        <button type="button" class="profile-text-btn" id="passport-open-settings">Buka Pengaturan &#8594;</button>
      </div>
      <button type="button" class="cta-danger" id="account-logout-btn">Keluar dari Akun</button>
    </div>
  `;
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

function buildSecuritySessionsHtml({ user, state }) {
  const verifiedLabel = user.provider === 'google' ? 'Akun Google terverifikasi' : 'Email terverifikasi OTP';
  const body = state.sessionsLoading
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
    ? `<div class="sec-confirm-row">
         <span>Keluar dari semua perangkat?</span>
         <div>
           <button type="button" class="cta-danger" id="sec-logout-all-confirm" style="min-height:34px;padding:4px 10px;font-size:12px;">Ya, Keluar</button>
           <button type="button" class="cta-secondary" id="sec-logout-all-cancel" style="min-height:34px;padding:4px 10px;font-size:12px;">Batal</button>
         </div>
       </div>`
    : `<button type="button" class="cta-secondary sec-logout-all-btn" id="sec-logout-all-ask">Keluar dari semua perangkat</button>`;
  return `
    <div class="pref-group sec-panel">
      <div class="sec-head-row">
        <h3 class="pref-group-title">Keamanan &amp; Sesi Aktif</h3>
        <span class="sec-verified-chip">${escapeHtml(verifiedLabel)}</span>
      </div>
      ${state.sessionFeedback ? `<div class="feedback-banner ${state.sessionFeedback.ok ? 'is-success' : 'is-wrong'}">${escapeHtml(state.sessionFeedback.text)}</div>` : ''}
      ${body}
      ${state.sessions?.length ? logoutAllUi : ''}
    </div>`;
}

function buildSettingsTabHtml({ user, prefs, isMobile, isLocalEmail, state }) {
  const lightingBlock = isMobile ? '' : `
    <div class="pref-field">
      <label>Suasana Meja Misi 3D</label>
      <div class="seg-row seg-row--2">
        <button type="button" class="seg-btn${prefs.deskLighting === 'day' ? ' is-active' : ''}" data-pref-lighting="day">Siang Hangat</button>
        <button type="button" class="seg-btn${prefs.deskLighting === 'studio' ? ' is-active' : ''}" data-pref-lighting="studio">Studio Malam</button>
      </div>
    </div>
  `;
  const passwordBlock = isLocalEmail ? `
    <details class="profile-details"${state.passwordFeedback ? ' open' : ''}>
      <summary>Ubah Kata Sandi</summary>
      <form id="account-password-form" class="profile-details-form">
        <input id="pass-current" class="pref-input" type="password" autocomplete="current-password" placeholder="Kata sandi saat ini" required>
        <input id="pass-new" class="pref-input" type="password" autocomplete="new-password" placeholder="Kata sandi baru (min. 8 karakter, huruf + angka)" required>
        ${state.passwordFeedback ? `<div class="feedback-banner ${state.passwordFeedback.ok ? 'is-success' : 'is-wrong'}">${escapeHtml(state.passwordFeedback.text)}</div>` : ''}
        <button type="submit" class="cta-secondary">Perbarui Kata Sandi</button>
      </form>
    </details>
  ` : '';
  const resetBlock = state.confirmReset ? `
    <div class="danger-zone">
      <strong>Hapus semua XP, Quest &amp; stempel Paspor?</strong>
      <div class="stage-action-row">
        <button type="button" class="cta-danger" id="account-reset-confirm" style="flex:1;">Ya, Reset</button>
        <button type="button" class="cta-secondary" id="account-reset-cancel">Batal</button>
      </div>
    </div>
  ` : `
    <div class="profile-sub-actions">
      <a class="profile-text-btn" href="/landing/">&#8592; Beranda Sapa Asia</a>
      <button type="button" class="profile-text-btn is-danger" id="account-reset-ask">Reset Progres</button>
    </div>
  `;
  return `
    <div class="pref-group">
      <h3 class="pref-group-title">Tampilan &amp; Audio</h3>
      <div class="pref-field">
        <label>Tema Dashboard</label>
        <div class="seg-row seg-row--2">
          <button type="button" class="seg-btn${prefs.theme !== 'dark' ? ' is-active' : ''}" data-pref-theme="light">Siang Hangat</button>
          <button type="button" class="seg-btn${prefs.theme === 'dark' ? ' is-active' : ''}" data-pref-theme="dark">Studio Malam</button>
        </div>
      </div>
      ${lightingBlock}
      <div class="pref-field">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <label>Kecepatan Suara Sapaan</label>
          <button type="button" class="cta-secondary" style="padding:4px 10px;font-size:11.5px;" id="pref-test-audio">${SPEAKER_ICON} Uji</button>
        </div>
        <div class="seg-row">
          <button type="button" class="seg-btn${prefs.audioRate === 0.78 ? ' is-active' : ''}" data-pref-rate="0.78">Lambat</button>
          <button type="button" class="seg-btn${prefs.audioRate === 0.94 ? ' is-active' : ''}" data-pref-rate="0.94">Normal</button>
          <button type="button" class="seg-btn${prefs.audioRate === 1.08 ? ' is-active' : ''}" data-pref-rate="1.08">Cepat</button>
        </div>
      </div>
    </div>
    <div class="pref-group">
      <h3 class="pref-group-title">Bantuan &amp; Panduan</h3>
      <div class="toggle-row">
        <div class="toggle-copy"><strong>Panduan Sorotan Nara</strong><p>Ulangi penjelasan tiap fitur 5 tahap dengan sorotan langsung di layar.</p></div>
        <button type="button" class="cta-secondary" id="dashboard-tour-replay-btn">Mulai Panduan</button>
      </div>
    </div>
    ${buildSecuritySessionsHtml({ user, state })}
    ${passwordBlock}
    <div class="profile-footer-stack">${resetBlock}<button type="button" class="cta-danger" id="account-logout-btn">Keluar dari Akun</button></div>
  `;
}

function bindPassportTabEvents(ctx) {
  const { drawerBody, state, prefs, setUser, syncUserIdentityChrome, persistPrefs, close, setView, openSrsDeck, startTour, editExplorerProfile, render, passportCardData } = ctx;
  document.getElementById('passport-edit-identity')?.addEventListener('click', () => { close(); editExplorerProfile?.(); });
  drawerBody.querySelectorAll('[data-avatar-tone]').forEach(btn => {
    btn.addEventListener('click', () => { prefs.avatarTone = btn.dataset.avatarTone; persistPrefs(); syncUserIdentityChrome(); render(); });
  });
  document.getElementById('profile-identity-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const res = updateCurrentUserProfile({ name: document.getElementById('pref-name')?.value?.trim() || '' });
    if (!res.ok) { state.profileFeedback = { ok: false, text: res.error }; render(); return; }
    setUser(res.user);
    syncUserIdentityChrome();
    state.editingIdentity = false;
    state.profileFeedback = { ok: true, text: 'Nama panggilan diperbarui.' };
    render();
  });
  drawerBody.querySelectorAll('[data-passport-country]').forEach(btn => {
    btn.addEventListener('click', () => { close(); setView('desk', { countryId: btn.dataset.passportCountry, focus: true }); });
  });
  document.getElementById('passport-open-srs')?.addEventListener('click', () => { close(); openSrsDeck?.(); });
  document.getElementById('passport-goto-calendar')?.addEventListener('click', () => { close(); setView('calendar', { focus: true }); });
  document.getElementById('passport-download-card')?.addEventListener('click', () => downloadPassportCardPng(passportCardData()));
  document.getElementById('passport-start-tour')?.addEventListener('click', () => { close(); startTour(); });
  document.getElementById('passport-open-settings')?.addEventListener('click', () => { state.profileTab = 'prefs'; render(); });
  document.getElementById('account-logout-btn')?.addEventListener('click', async () => {
    try { await serverLogout(); } catch { logout(); }
    window.location.assign('/masuk');
  });
}

function bindSettingsTabEvents(ctx) {
  const { drawerBody, state, prefs, persistPrefs, applyTheme, onLightingChange, speak, close, startTour, onConfirmReset, loadSessions, render } = ctx;
  drawerBody.querySelectorAll('[data-pref-theme]').forEach(btn => {
    btn.addEventListener('click', () => { applyTheme(btn.dataset.prefTheme, { persist: true }); render(); });
  });
  drawerBody.querySelectorAll('[data-pref-lighting]').forEach(btn => {
    btn.addEventListener('click', () => { prefs.deskLighting = btn.dataset.prefLighting; persistPrefs(); onLightingChange(); render(); });
  });
  drawerBody.querySelectorAll('[data-pref-rate]').forEach(btn => {
    btn.addEventListener('click', () => { prefs.audioRate = Number(btn.dataset.prefRate); persistPrefs(); render(); });
  });
  document.getElementById('pref-test-audio')?.addEventListener('click', event => speak('すみません', 'ja-JP', event.currentTarget));
  document.getElementById('dashboard-tour-replay-btn')?.addEventListener('click', () => { close(); startTour(); });
  drawerBody.querySelectorAll('[data-revoke-session]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sid = btn.dataset.revokeSession;
      if (!sid) return;
      btn.disabled = true;
      const res = await serverRevokeSession(sid);
      if (!res.ok) {
        state.sessionFeedback = { ok: false, text: res.data?.error || 'Gagal mencabut sesi.' };
        render();
        return;
      }
      state.sessionFeedback = { ok: true, text: 'Sesi perangkat tersebut dicabut.' };
      await loadSessions();
    });
  });
  document.getElementById('sec-logout-all-ask')?.addEventListener('click', () => { state.confirmLogoutAll = true; render(); });
  document.getElementById('sec-logout-all-cancel')?.addEventListener('click', () => { state.confirmLogoutAll = false; render(); });
  document.getElementById('sec-logout-all-confirm')?.addEventListener('click', async () => {
    const res = await serverLogoutAll();
    if (!res.ok) {
      state.confirmLogoutAll = false;
      state.sessionFeedback = { ok: false, text: res.data?.error || 'Gagal keluar dari semua perangkat.' };
      render();
      return;
    }
    window.location.assign('/masuk');
  });
  document.getElementById('account-password-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const res = await serverChangePassword({
      currentPassword: document.getElementById('pass-current')?.value || '',
      newPassword: document.getElementById('pass-new')?.value || '',
    });
    state.passwordFeedback = res.ok
      ? { ok: true, text: res.data?.revokedOthers ? `Kata sandi diperbarui & ${res.data.revokedOthers} sesi lain dicabut.` : 'Kata sandi diperbarui.' }
      : { ok: false, text: res.data?.error || 'Gagal memperbarui kata sandi.' };
    if (res.ok) await loadSessions();
    else render();
  });
  document.getElementById('account-reset-ask')?.addEventListener('click', () => { state.confirmReset = true; render(); });
  document.getElementById('account-reset-cancel')?.addEventListener('click', () => { state.confirmReset = false; render(); });
  document.getElementById('account-reset-confirm')?.addEventListener('click', onConfirmReset);
  document.getElementById('account-logout-btn')?.addEventListener('click', async () => {
    try { await serverLogout(); } catch { logout(); }
    window.location.assign('/masuk');
  });
}

function renderPassportDrawerTab(deps, render, close) {
  const { drawerBody, state, prefs, progress, extras, getDisplayName, getActivitySnapshot, getQuestSummary, getLanguageXp, getPassportMetrics, getExplorerProfile, editExplorerProfile, setUser, syncUserIdentityChrome, persistPrefs, setView, openSrsDeck, startTour } = deps;
  const questSnap = getQuestSummary?.() ?? { completedToday: 0, totalMissions: 3, totalXp: 0 };
  const snap = getActivitySnapshot();
  const journey = snap.journey;
  const metrics = getPassportMetrics?.() || {};
  const combinedXp = journey.xp + questSnap.totalXp + (getLanguageXp?.() || 0) + (metrics.minigameXp || 0) + (metrics.srsXp || 0);
  const totalXp = Math.max(combinedXp, computeTotalXp(progress) + questSnap.totalXp + (metrics.minigameXp || 0) + (metrics.srsXp || 0));
  const exploredCount = new Set([...(extras.visitedCountries || []), ...(journey.stamps || [])]).size;
  const xpPct = journey.nextLevelXp > journey.levelStartXp
    ? Math.max(8, Math.min(100, Math.round(((combinedXp - journey.levelStartXp) / (journey.nextLevelXp - journey.levelStartXp)) * 100)))
    : 100;
  const achievements = evaluateAchievements({ ...metrics, streak: snap.streak, exploredCount });
  const passportCardData = () => ({
    displayName: getDisplayName(),
    level: journey.level,
    levelName: journey.levelName,
    totalXp,
    exploredCount,
    completedTopics: metrics.completedTopics || 0,
    totalTopics: metrics.totalTopics || 36,
    srsReviews: metrics.srsReviews || 0,
    questConqueredCount: metrics.questConqueredCount || 0,
    litLanterns: metrics.litLanterns || 0,
    foundArtifacts: metrics.foundArtifacts || 0,
    unlockedBadges: achievements.unlockedCount,
    totalBadges: achievements.totalCount,
    streak: snap.streak,
    stampedIds: metrics.stampedIds || [],
  });
  drawerBody.innerHTML = buildPassportTabHtml({
    displayName: getDisplayName(), prefs, state,
    explorerProfile: getExplorerProfile?.() || null,
    stats: { journey, totalXp, xpPct, exploredCount, metrics, streak: snap.streak, achievements },
  });
  bindPassportTabEvents({ drawerBody, state, prefs, setUser, syncUserIdentityChrome, persistPrefs, close, setView, openSrsDeck, startTour, editExplorerProfile, render, passportCardData });
}

export function createProfileDrawer(deps) {
  const {
    triggerBtn, backdrop, drawer, drawerHead, drawerBody,
    state, prefs, progress, extras, getUser, getDisplayName, isMobile,
    persistPrefs, persistProgress, persistExtras, applyTheme, speak, startTour, onLightingChange, onResetDone,
  } = deps;

  async function loadSessions() {
    state.sessionsLoading = true;
    state.sessionsError = '';
    render();
    const res = await serverListSessions();
    if (!state.profileOpen || state.profileTab !== 'prefs') return;
    state.sessionsLoading = false;
    if (!res.ok) {
      state.sessions = [];
      state.sessionsError = res.data?.error || 'Tidak dapat memuat daftar sesi aktif.';
    } else {
      state.sessions = Array.isArray(res.data?.sessions) ? res.data.sessions : [];
    }
    render();
  }

  function open() {
    if (!drawer || !backdrop) return;
    window.__sapaCloseHolidayCard?.();
    Object.assign(state, {
      profileOpen: true, profileTab: 'passport', editingIdentity: false,
      profileFeedback: null, passwordFeedback: null, sessionFeedback: null,
      confirmReset: false, confirmLogoutAll: false,
    });
    backdrop.hidden = false;
    drawer.hidden = false;
    triggerBtn?.setAttribute('aria-expanded', 'true');
    render();
  }

  function close() {
    Object.assign(state, { profileOpen: false, editingIdentity: false, confirmReset: false, confirmLogoutAll: false });
    if (backdrop) backdrop.hidden = true;
    if (drawer) drawer.hidden = true;
    triggerBtn?.setAttribute('aria-expanded', 'false');
  }

  function performReset() {
    for (const c of expeditionCountries) progress[c.id] = emptyProgressEntry();
    Object.assign(extras, { savedPhrases: [], masteredCards: [], visitedCountries: [], bestStreak: 0, drillCorrect: 0 });
    state.confirmReset = false;
    persistProgress(); persistExtras(); onResetDone(); render();
  }

  function render() {
    if (!state.profileOpen || !drawerHead || !drawerBody) return;
    const user = getUser();
    const tone = AVATAR_TONES[prefs.avatarTone] || AVATAR_TONES.brass;
    const isPassportTab = state.profileTab !== 'prefs';
    drawerHead.innerHTML = buildDrawerHeadHtml({ user, displayName: getDisplayName(), tone, editingIdentity: state.editingIdentity, isPassportTab });
    document.getElementById('profile-close-btn')?.addEventListener('click', close);
    document.getElementById('profile-edit-toggle')?.addEventListener('click', () => {
      state.profileTab = 'passport';
      state.editingIdentity = !state.editingIdentity;
      state.profileFeedback = null;
      render();
      if (state.editingIdentity) document.getElementById('pref-name')?.focus();
    });
    drawerHead.querySelectorAll('[data-profile-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.profileTab = btn.dataset.profileTab;
        if (state.profileTab === 'prefs') {
          state.editingIdentity = false;
          state.confirmLogoutAll = false;
          void loadSessions();
          return;
        }
        render();
      });
    });
    if (isPassportTab) { renderPassportDrawerTab(deps, render, close); return; }
    drawerBody.innerHTML = buildSettingsTabHtml({ user, prefs, isMobile: Boolean(isMobile?.()), isLocalEmail: user.provider !== 'google', state });
    bindSettingsTabEvents({ drawerBody, state, prefs, persistPrefs, applyTheme, onLightingChange, speak, close, startTour, onConfirmReset: performReset, loadSessions, render });
  }

  triggerBtn?.addEventListener('click', () => (state.profileOpen ? close() : open()));
  backdrop?.addEventListener('click', close);
  return { open, close, render };
}
