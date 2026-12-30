import {
  logout,
  serverChangePassword,
  serverDeleteAccount,
  serverListSessions,
  serverLogout,
  serverLogoutAll,
  serverRevokeSession,
  serverUpdateProfile,
  updateCurrentUserProfile,
} from './auth.mjs';
import { compressAvatarFile } from './avatar-upload.mjs';
import { deskLanguageCatalog, expeditionCountries } from './expedition-data.mjs';
import { AVATAR_TONES, emptyProgressEntry, escapeHtml } from './dashboard-prefs.mjs';
import { buildDrawerHeadHtml, buildSettingsTabHtml } from './dashboard-profile-settings.mjs';
import { applyProgressBackup, downloadProgressBackup, validateProgressBackup } from './progress-backup.mjs';
import { downloadPassportCardPng, evaluateAchievements } from './passport-card.mjs';
import { computeXpBreakdown } from './progression.mjs';
import { soundEngine } from './sound-engine.mjs';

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

function buildPassportTabHtml({ user, state, stats, explorerProfile }) {
  const { progression, exploredCount, metrics, streak, achievements, syncLabel } = stats;
  const isStaff = user?.role === 'owner' || user?.role === 'admin';
  const adminActionHtml = isStaff
    ? `<a class="passport-action-btn passport-action-btn--admin" href="/admin"><span><strong>${user.role === 'owner' ? 'Console Owner Sapa Asia' : 'Console Pengurus Sapa Asia'}</strong><small>Kelola pengguna, keamanan, log audit &amp; situs</small></span><span aria-hidden="true">&#8599;</span></a>`
    : '';
  const stampsHtml = deskLanguageCatalog.map(item => {
    const done = (metrics.languageTopicCounts?.[item.id] || 0) >= 3;
    return `<button type="button" class="passport-stamp-chip${done ? ' is-stamped' : ''}" data-passport-country="${escapeHtml(item.id)}"><span class="passport-stamp-dot" aria-hidden="true">${done ? '&#10003;' : '&#9675;'}</span><span>${escapeHtml(item.countryName)}</span></button>`;
  }).join('');
  const breakdownHtml = progression.items.map(item => {
    const share = progression.totalXp > 0 ? Math.round((item.xp / progression.totalXp) * 100) : 0;
    return `<div class="passport-xp-row"><span>${escapeHtml(item.label)}</span><div class="passport-xp-mini"><i style="width:${item.xp > 0 ? Math.max(4, share) : 0}%"></i></div><strong>${item.xp} XP</strong></div>`;
  }).join('');
  return `
    ${state.profileFeedback ? `<p class="pd-status ${state.profileFeedback.ok ? 'is-ok' : 'is-err'}" role="status">${escapeHtml(state.profileFeedback.text)}</p>` : ''}
    ${adminActionHtml}
    ${buildExplorerIdentityStripHtml(explorerProfile)}
    <section class="passport-book-card" aria-label="Ringkasan Paspor Ekspedisi">
      <div class="passport-book-top">
        <div>
          <span class="passport-book-kicker">Tier ${escapeHtml(progression.rankLabel)} · ${escapeHtml(syncLabel)}</span>
          <h3 class="passport-book-rank">Lv. ${progression.level} · ${escapeHtml(progression.levelName)}</h3>
        </div>
        <span class="passport-xp-badge">${progression.totalXp} XP</span>
      </div>
      <div class="passport-xp-track" aria-hidden="true"><i style="width:${Math.max(4, progression.progressPct)}%"></i></div>
      <p class="passport-xp-next">${progression.xpIntoLevel} / ${progression.xpRequired} XP menuju Lv. ${progression.level + 1} (sisa ${progression.xpToNext} XP)</p>
      <div class="passport-xp-breakdown" aria-label="Rincian sumber XP">${breakdownHtml}</div>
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
      <button type="button" class="passport-action-btn" id="passport-open-report"><span><strong>Laporkan Masalah / Saran</strong><small>Kirim kendala bug, data, atau masukan ke pengurus</small></span><span aria-hidden="true">&#8594;</span></button>
    </div>
    <div class="profile-footer-stack">
      <div class="profile-sub-actions">
        <a class="profile-text-btn" href="/landing/">&#8592; Beranda Sapa Asia</a>
        <button type="button" class="profile-text-btn" id="passport-open-settings">Buka Pengaturan &#8594;</button>
      </div>
      <button type="button" class="cta-danger" id="account-logout-btn">Keluar dari Akun</button>
    </div>`;
}

async function persistProfileUpdate(payload, setUser, syncUserIdentityChrome) {
  const remote = await serverUpdateProfile(payload);
  if (remote.ok && remote.user) {
    setUser(remote.user);
    syncUserIdentityChrome();
    return { ok: true, user: remote.user };
  }
  if (remote.status === 404 || remote.networkError) {
    const local = updateCurrentUserProfile(payload);
    if (!local.ok) return local;
    setUser(local.user);
    syncUserIdentityChrome();
    return local;
  }
  return { ok: false, error: remote.data?.error || 'Gagal menyimpan perubahan profil.' };
}

function bindPassportTabEvents(ctx) {
  const { drawerBody, state, close, setView, openSrsDeck, startTour, editExplorerProfile, openReport, render, passportCardData } = ctx;
  document.getElementById('passport-edit-identity')?.addEventListener('click', () => { close(); editExplorerProfile?.(); });
  drawerBody.querySelectorAll('[data-passport-country]').forEach(btn => {
    btn.addEventListener('click', () => { close(); setView('desk', { countryId: btn.dataset.passportCountry, focus: true }); });
  });
  document.getElementById('passport-open-srs')?.addEventListener('click', () => { close(); openSrsDeck?.(); });
  document.getElementById('passport-goto-calendar')?.addEventListener('click', () => { close(); setView('calendar', { focus: true }); });
  document.getElementById('passport-download-card')?.addEventListener('click', () => downloadPassportCardPng(passportCardData()));
  document.getElementById('passport-start-tour')?.addEventListener('click', () => { close(); startTour(); });
  document.getElementById('passport-open-report')?.addEventListener('click', () => { close(); openReport?.('compose'); });
  document.getElementById('passport-open-settings')?.addEventListener('click', () => { state.profileTab = 'prefs'; state.settingsSubTab = 'general'; render(); });
  document.getElementById('account-logout-btn')?.addEventListener('click', async () => {
    try { await serverLogout(); } catch { logout(); }
    window.location.assign('/masuk');
  });
}

function bindSecurityEvents(ctx) {
  const { drawerBody, state, loadSessions, render } = ctx;
  drawerBody.querySelectorAll('[data-revoke-session]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sid = btn.dataset.revokeSession;
      if (!sid) return;
      btn.disabled = true;
      const res = await serverRevokeSession(sid);
      state.sessionFeedback = res.ok
        ? { ok: true, text: 'Sesi perangkat tersebut dicabut.' }
        : { ok: false, text: res.data?.error || 'Gagal mencabut sesi.' };
      if (res.ok) await loadSessions();
      else render();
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
  document.getElementById('sec-delete-ask')?.addEventListener('click', () => { state.confirmDeleteAccount = true; state.deleteFeedback = null; render(); });
  document.getElementById('sec-delete-cancel')?.addEventListener('click', () => { state.confirmDeleteAccount = false; state.deleteFeedback = null; render(); });
  document.getElementById('account-delete-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const confirmText = document.getElementById('del-acc-confirm')?.value?.trim() || '';
    const password = document.getElementById('del-acc-password')?.value || '';
    const res = await serverDeleteAccount({ confirm: confirmText, password });
    if (!res.ok) {
      state.deleteFeedback = { ok: false, text: res.data?.error || 'Gagal menghapus akun.' };
      render();
      return;
    }
    window.location.assign('/masuk?deleted=1');
  });
}

function bindDataEvents(ctx) {
  const { state, getUser, getDisplayName, onConfirmReset, render } = ctx;
  const backupInput = document.getElementById('pd-backup-file-input');
  document.getElementById('pd-backup-export-btn')?.addEventListener('click', () => {
    const payload = downloadProgressBackup(getUser()?.id, getDisplayName());
    state.backupFeedback = { ok: true, text: `Cadangan berhasil diunduh (${payload.entryCount} data progres).` };
    render();
  });
  document.getElementById('pd-backup-import-btn')?.addEventListener('click', () => backupInput?.click());
  backupInput?.addEventListener('change', async () => {
    const file = backupInput.files?.[0];
    backupInput.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      state.backupFeedback = { ok: false, text: 'Ukuran berkas cadangan maksimal 512 KB.' };
      render();
      return;
    }
    const raw = await file.text().catch(() => '');
    const checked = validateProgressBackup(raw);
    if (!checked.ok) {
      state.pendingBackup = null;
      state.backupFeedback = { ok: false, text: checked.error };
      render();
      return;
    }
    state.pendingBackup = { raw, count: checked.count, exportedAt: checked.exportedAt };
    state.backupFeedback = null;
    render();
  });
  document.getElementById('pd-backup-cancel-btn')?.addEventListener('click', () => { state.pendingBackup = null; render(); });
  document.getElementById('pd-backup-confirm-btn')?.addEventListener('click', () => {
    const raw = state.pendingBackup?.raw || '';
    const applied = applyProgressBackup(raw, getUser()?.id);
    state.pendingBackup = null;
    if (!applied.ok) {
      state.backupFeedback = { ok: false, text: applied.error };
      render();
      return;
    }
    window.location.reload();
  });
  document.getElementById('account-reset-ask')?.addEventListener('click', () => { state.confirmReset = true; render(); });
  document.getElementById('account-reset-cancel')?.addEventListener('click', () => { state.confirmReset = false; render(); });
  document.getElementById('account-reset-confirm')?.addEventListener('click', onConfirmReset);
}

function bindSettingsTabEvents(ctx) {
  const { drawerBody, state, prefs, setUser, syncUserIdentityChrome, persistPrefs, applyTheme, applyGraphicsMode, speak, close, startTour, editExplorerProfile, openReport, loadSessions, render, triggerAvatarPick, removeAvatar } = ctx;
  drawerBody.querySelectorAll('[data-settings-subtab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settingsSubTab = btn.dataset.settingsSubtab;
      state.confirmReset = false;
      state.confirmLogoutAll = false;
      state.pendingBackup = null;
      if (state.settingsSubTab === 'security') { void loadSessions(); return; }
      render();
    });
  });
  document.getElementById('pd-avatar-upload-btn')?.addEventListener('click', triggerAvatarPick);
  document.getElementById('pd-avatar-remove-btn')?.addEventListener('click', () => void removeAvatar());
  drawerBody.querySelectorAll('[data-avatar-tone]').forEach(btn => {
    btn.addEventListener('click', () => { prefs.avatarTone = btn.dataset.avatarTone; persistPrefs(); syncUserIdentityChrome(); render(); });
  });
  document.getElementById('profile-identity-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const res = await persistProfileUpdate({ name: document.getElementById('pref-name')?.value?.trim() || '' }, setUser, syncUserIdentityChrome);
    state.profileFeedback = res.ok ? { ok: true, text: 'Nama panggilan diperbarui.' } : { ok: false, text: res.error };
    render();
  });
  drawerBody.querySelectorAll('[data-pref-theme]').forEach(btn => btn.addEventListener('click', () => { applyTheme(btn.dataset.prefTheme, { persist: true }); render(); }));
  drawerBody.querySelectorAll('[data-pref-graphics]').forEach(btn => btn.addEventListener('click', () => {
    const next = ['auto', 'hd', 'lite'].includes(btn.dataset.prefGraphics) ? btn.dataset.prefGraphics : 'auto';
    prefs.graphicsMode = next;
    applyGraphicsMode?.(next);
    persistPrefs();
    render();
  }));
  drawerBody.querySelectorAll('[data-pref-rate]').forEach(btn => btn.addEventListener('click', () => { prefs.audioRate = Number(btn.dataset.prefRate); persistPrefs(); render(); }));
  drawerBody.querySelectorAll('[data-pref-sfx]').forEach(btn => btn.addEventListener('click', () => {
    const val = Number(btn.dataset.prefSfx);
    prefs.sfxEnabled = val > 0;
    if (val > 0) prefs.sfxVolume = val;
    soundEngine.configure({ sfxEnabled: prefs.sfxEnabled, sfxVolume: prefs.sfxVolume });
    if (val > 0) soundEngine.playSfx('correct', { combo: 2 });
    persistPrefs();
    render();
  }));
  drawerBody.querySelectorAll('[data-pref-bgm]').forEach(btn => btn.addEventListener('click', () => {
    const val = Number(btn.dataset.prefBgm);
    prefs.bgmEnabled = val > 0;
    if (val > 0) prefs.bgmVolume = val;
    soundEngine.configure({ bgmEnabled: prefs.bgmEnabled, bgmVolume: prefs.bgmVolume });
    soundEngine.setBgmEnabled(prefs.bgmEnabled, { fromGesture: true });
    persistPrefs();
    render();
  }));
  const syncBgmTrackUi = () => {
    const label = document.getElementById('pref-bgm-label');
    if (!label) return;
    const snap = soundEngine.getState();
    const titleEl = label.querySelector('strong');
    const countEl = label.querySelector('small');
    if (titleEl) titleEl.textContent = snap.trackLabel || 'Rising Moon';
    if (countEl) countEl.textContent = `${snap.trackIndex + 1}/${snap.trackCount}`;
  };
  document.getElementById('pref-bgm-prev')?.addEventListener('click', () => {
    soundEngine.prevTrack();
    syncBgmTrackUi();
  });
  document.getElementById('pref-bgm-next')?.addEventListener('click', () => {
    soundEngine.nextTrack();
    syncBgmTrackUi();
  });
  document.getElementById('pref-test-sfx')?.addEventListener('click', () => soundEngine.playSfx('stamp'));
  document.getElementById('pref-test-audio')?.addEventListener('click', event => speak('すみません', 'ja-JP', event.currentTarget));
  document.getElementById('dashboard-tour-replay-btn')?.addEventListener('click', () => { close(); startTour(); });
  document.getElementById('pd-edit-onboarding-btn')?.addEventListener('click', () => { close(); editExplorerProfile?.(); });
  document.getElementById('pd-open-report-btn')?.addEventListener('click', () => { close(); openReport?.('compose'); });
  document.getElementById('pd-back-passport')?.addEventListener('click', () => { state.profileTab = 'passport'; render(); });
  bindDataEvents(ctx);
  bindSecurityEvents(ctx);
  document.getElementById('account-logout-btn')?.addEventListener('click', async () => {
    try { await serverLogout(); } catch { logout(); }
    window.location.assign('/masuk');
  });
}

function renderPassportDrawerTab(deps, render, close) {
  const { drawerBody, state, extras, getDisplayName, getActivitySnapshot, getQuestSummary, getLanguageXp, getPassportMetrics, getSyncStatus, getExplorerProfile, editExplorerProfile, setView, openSrsDeck, startTour } = deps;
  const questSnap = getQuestSummary?.() ?? { completedToday: 0, totalMissions: 3, totalXp: 0 };
  const snap = getActivitySnapshot();
  const journey = snap.journey;
  const metrics = getPassportMetrics?.() || {};
  const progression = computeXpBreakdown({
    atlasXp: journey.xp || 0,
    languageXp: getLanguageXp?.() || 0,
    questXp: questSnap.totalXp || 0,
    srsXp: metrics.srsXp || 0,
    minigameXp: metrics.minigameXp || 0,
  });
  const exploredCount = new Set([...(extras.visitedCountries || []), ...(journey.stamps || [])]).size;
  const achievements = evaluateAchievements({ ...metrics, streak: snap.streak, exploredCount });
  const rawSync = getSyncStatus?.() || 'local';
  const syncLabel = rawSync === 'account'
    ? 'Tersinkron ke akun'
    : rawSync === 'syncing'
      ? 'Menyimpan ke akun…'
      : rawSync === 'offline'
        ? 'Offline · tersimpan lokal'
        : rawSync === 'error'
          ? 'Sinkron tertunda · lokal aman'
          : 'Tersimpan di perangkat';
  const passportCardData = () => ({
    displayName: getDisplayName(), level: progression.level, levelName: progression.levelName, totalXp: progression.totalXp, exploredCount,
    completedTopics: metrics.completedTopics || 0, totalTopics: metrics.totalTopics || 36, srsReviews: metrics.srsReviews || 0,
    questConqueredCount: metrics.questConqueredCount || 0, litLanterns: metrics.litLanterns || 0, foundArtifacts: metrics.foundArtifacts || 0,
    unlockedBadges: achievements.unlockedCount, totalBadges: achievements.totalCount, streak: snap.streak, stampedIds: metrics.stampedIds || [],
  });
  drawerBody.innerHTML = buildPassportTabHtml({ user: deps.getUser?.() || null, state, explorerProfile: getExplorerProfile?.() || null, stats: { progression, exploredCount, metrics, streak: snap.streak, achievements, syncLabel } });
  bindPassportTabEvents({ drawerBody, state, close, setView, openSrsDeck, startTour, editExplorerProfile, openReport: deps.openReport, render, passportCardData });
}

export function createProfileDrawer(deps) {
  const {
    triggerBtn, backdrop, drawer, drawerHead, drawerBody, state, prefs, progress, extras,
    getUser, getDisplayName, setUser, syncUserIdentityChrome,
    persistPrefs, persistProgress, persistExtras, applyTheme, applyGraphicsMode, speak, startTour, editExplorerProfile, onResetDone,
  } = deps;

  const headFileInput = document.createElement('input');
  headFileInput.id = 'pd-avatar-file-input';
  headFileInput.type = 'file';
  headFileInput.accept = 'image/png,image/jpeg,image/webp';
  headFileInput.hidden = true;
  drawer?.appendChild(headFileInput);

  async function handleAvatarFile(file) {
    if (!file) return;
    state.avatarBusy = true;
    state.profileFeedback = null;
    render();
    try {
      const compressed = await compressAvatarFile(file);
      const res = await persistProfileUpdate({ avatar: compressed.dataUrl }, setUser, syncUserIdentityChrome);
      state.profileFeedback = res.ok ? { ok: true, text: 'Foto profil diperbarui.' } : { ok: false, text: res.error };
    } catch (err) {
      state.profileFeedback = { ok: false, text: err?.message || 'Gagal memproses foto profil.' };
    } finally {
      state.avatarBusy = false;
      render();
    }
  }

  async function removeAvatar() {
    state.avatarBusy = true;
    state.profileFeedback = null;
    render();
    const res = await persistProfileUpdate({ avatar: '' }, setUser, syncUserIdentityChrome);
    state.profileFeedback = res.ok ? { ok: true, text: 'Foto profil dihapus.' } : { ok: false, text: res.error };
    state.avatarBusy = false;
    render();
  }

  headFileInput.addEventListener('change', () => {
    const file = headFileInput.files?.[0];
    headFileInput.value = '';
    if (file) void handleAvatarFile(file);
  });

  async function loadSessions() {
    state.sessionsLoading = true; state.sessionsError = ''; render();
    const res = await serverListSessions();
    if (!state.profileOpen || state.profileTab !== 'prefs' || state.settingsSubTab !== 'security') return;
    state.sessionsLoading = false;
    state.sessions = res.ok && Array.isArray(res.data?.sessions) ? res.data.sessions : [];
    state.sessionsError = res.ok ? '' : (res.data?.error || 'Tidak dapat memuat daftar sesi aktif.');
    render();
  }

  function open() {
    if (!drawer || !backdrop) return;
    window.__sapaCloseHolidayCard?.();
    Object.assign(state, {
      profileOpen: true, profileTab: 'passport', settingsSubTab: state.settingsSubTab || 'general',
      profileFeedback: null, passwordFeedback: null, sessionFeedback: null, backupFeedback: null,
      pendingBackup: null, confirmReset: false, confirmLogoutAll: false, avatarBusy: false,
    });
    backdrop.hidden = false; drawer.hidden = false;
    triggerBtn?.setAttribute('aria-expanded', 'true');
    render();
  }

  function close() {
    Object.assign(state, { profileOpen: false, confirmReset: false, confirmLogoutAll: false, pendingBackup: null });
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
    drawerHead.innerHTML = buildDrawerHeadHtml({ user, displayName: getDisplayName(), tone, isPassportTab });
    document.getElementById('profile-close-btn')?.addEventListener('click', close);
    document.getElementById('profile-head-avatar-btn')?.addEventListener('click', () => headFileInput.click());
    drawerHead.querySelectorAll('[data-profile-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.profileTab = btn.dataset.profileTab;
        if (state.profileTab === 'prefs' && state.settingsSubTab === 'security') { void loadSessions(); return; }
        render();
      });
    });
    if (isPassportTab) { renderPassportDrawerTab(deps, render, close); return; }
    drawerBody.innerHTML = buildSettingsTabHtml({ user, displayName: getDisplayName(), tone, prefs, state });
    bindSettingsTabEvents({
      drawerBody, state, prefs, getUser, getDisplayName, setUser, syncUserIdentityChrome, persistPrefs, applyTheme, applyGraphicsMode,
      speak, close, startTour, editExplorerProfile, openReport: deps.openReport, onConfirmReset: performReset, loadSessions, render,
      triggerAvatarPick: () => headFileInput.click(), removeAvatar,
    });
  }

  triggerBtn?.addEventListener('click', () => (state.profileOpen ? close() : open()));
  backdrop?.addEventListener('click', close);
  return { open, close, render };
}
