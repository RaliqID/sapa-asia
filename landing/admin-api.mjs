import crypto from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import {
  hashPassword,
  normalizeRole,
  normalizeStatus,
  validateAdminPasswordStrength,
  verifyPassword,
} from './auth-api.mjs';
import {
  buildOtpAuthUri,
  formatTotpSecret,
  generateTotpSecret,
  verifyTotpCode,
} from './totp.mjs';
import {
  dispatchAdminReportsRoute,
  handleUserReportsRoute,
  summarizeReports,
} from './report-api.mjs';

const ADMIN_BODY_LIMIT = 16_384;
const CRITICAL_EVENTS = new Set([
  'csrf_origin_blocked',
  'admin_access_denied',
  'admin_csrf_blocked',
  'admin_origin_blocked',
  'admin_owner_required',
  'admin_panic_revoke',
  'admin_user_deleted',
  'account_deleted',
  'bot_honeypot_triggered',
]);
const WARNING_EVENTS = new Set([
  'login_failed',
  'login_locked',
  'login_rate_limited',
  'login_suspended_blocked',
  'register_rate_limited',
  'bot_challenge_failed',
  'otp_invalid',
  'otp_max_attempts',
  'reset_otp_invalid',
  'account_delete_wrong_password',
  'admin_user_suspended',
  'admin_role_changed',
  'admin_settings_updated',
  'login_2fa_failed',
  'admin_2fa_disabled',
  'admin_report_deleted',
]);

function respond(response, status, body, headers = {}, method = 'GET') {
  if (response.destroyed || response.writableEnded) return;
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(method === 'HEAD' ? undefined : text);
}

function safeEqualText(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function classifySeverity(eventName) {
  const ev = String(eventName || '');
  if (CRITICAL_EVENTS.has(ev)) return 'critical';
  if (WARNING_EVENTS.has(ev)) return 'warning';
  return 'info';
}

function readAuditEntries(auditLogPath, limit = 300) {
  if (!auditLogPath || !existsSync(auditLogPath)) return [];
  try {
    const raw = readFileSync(auditLogPath, 'utf8');
    const lines = raw.split(/\r?\n/).filter(Boolean);
    const recent = lines.slice(-Math.max(1, Math.min(limit, 1000))).reverse();
    const entries = [];
    for (const line of recent) {
      try {
        const parsed = JSON.parse(line);
        entries.push({
          ts: String(parsed.ts || ''),
          event: String(parsed.event || 'unknown'),
          severity: classifySeverity(parsed.event),
          ip: String(parsed.ip || ''),
          email: String(parsed.email || ''),
          detail: String(parsed.detail || ''),
        });
      } catch {
        // Skip malformed audit line.
      }
    }
    return entries;
  } catch {
    return [];
  }
}

function sanitizeCsvCell(value) {
  let text = String(value ?? '').replace(/[\r\n]+/g, ' ');
  if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function toAuditCsv(entries) {
  const head = 'timestamp,severity,event,ip,email_masked,detail';
  const rows = entries.map(e => [e.ts, e.severity, e.event, e.ip, e.email, e.detail].map(sanitizeCsvCell).join(','));
  return `${head}\n${rows.join('\n')}\n`;
}

function countJsonDir(dirPath) {
  try {
    if (!existsSync(dirPath)) return 0;
    return readdirSync(dirPath).filter(name => name.endsWith('.json')).length;
  } catch {
    return 0;
  }
}

function createContentHealthProbe(repoRoot) {
  let cached = null;
  let cachedAt = 0;
  return function readContentHealth(now) {
    if (cached && now - cachedAt < 30_000) return cached;
    let audioClips = 0;
    let audioEntries = 0;
    try {
      const mPath = join(repoRoot, 'landing', 'media', 'audio', 'manifest.json');
      if (existsSync(mPath)) {
        const parsed = JSON.parse(readFileSync(mPath, 'utf8'));
        const entries = parsed?.entries && typeof parsed.entries === 'object' ? parsed.entries : {};
        audioEntries = Object.keys(entries).length;
        audioClips = new Set(Object.values(entries)).size;
      }
    } catch {
      // Non-fatal if manifest absent in minimal test fixture.
    }
    cached = {
      profilesId: countJsonDir(join(repoRoot, 'assets', 'profiles')),
      profilesEn: countJsonDir(join(repoRoot, 'assets', 'profiles-en')),
      dossiersId: countJsonDir(join(repoRoot, 'assets', 'dossiers')),
      dossiersEn: countJsonDir(join(repoRoot, 'assets', 'dossiers-en')),
      audioClips,
      audioEntries,
    };
    cachedAt = now;
    return cached;
  };
}

function formatAdminUserRow(user, sessionCounts) {
  const prog = user.progress || {};
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    provider: user.provider || 'local',
    role: normalizeRole(user.role),
    status: normalizeStatus(user.status),
    suspendedReason: user.suspendedReason || '',
    suspendedAt: user.suspendedAt || '',
    emailVerified: Boolean(user.verified),
    createdAt: user.createdAt || '',
    verifiedAt: user.verifiedAt || '',
    lastLoginAt: user.lastLoginAt || '',
    level: Number(prog.level) || 1,
    levelName: String(prog.levelName || 'Awal Ekspedisi'),
    totalXp: Number(prog.totalXp) || 0,
    activeSessions: sessionCounts.get(user.id) || 0,
  };
}

function countActiveSessionsByUser(sessions, now) {
  const counts = new Map();
  let total = 0;
  for (const rec of Object.values(sessions || {})) {
    if (!rec || rec.expiresAt <= now) continue;
    total += 1;
    counts.set(rec.userId, (counts.get(rec.userId) || 0) + 1);
  }
  return { counts, total };
}

function buildOverviewPayload(ctx, runtime, readContentHealth) {
  const now = ctx.nowFn();
  const users = Object.values(ctx.store.data.users || {});
  const { counts: sessCounts, total: activeSessions } = countActiveSessionsByUser(ctx.store.data.sessions, now);
  const lockouts = ctx.getActiveLockouts();
  const recentLogs = readAuditEntries(ctx.getAuditLogPath(), 200);
  const dayAgo = now - 24 * 60 * 60 * 1000;

  let verified = 0, suspended = 0, owners = 0, admins = 0, totalXp = 0, levelSum = 0;
  const levelBuckets = [0, 0, 0, 0];
  for (const u of users) {
    if (!u) continue;
    if (u.verified) verified += 1;
    if (normalizeStatus(u.status) === 'suspended') suspended += 1;
    const role = normalizeRole(u.role);
    if (role === 'owner') owners += 1;
    else if (role === 'admin') admins += 1;
    const xp = Number(u.progress?.totalXp) || 0;
    const lv = Math.max(1, Number(u.progress?.level) || 1);
    totalXp += xp;
    levelSum += lv;
    const bucket = lv <= 2 ? 0 : (lv <= 5 ? 1 : (lv <= 8 ? 2 : 3));
    levelBuckets[bucket] += 1;
  }

  let events24h = 0, warnings24h = 0, critical24h = 0;
  for (const entry of recentLogs) {
    const t = Date.parse(entry.ts);
    if (!Number.isFinite(t) || t < dayAgo) continue;
    events24h += 1;
    if (entry.severity === 'critical') critical24h += 1;
    else if (entry.severity === 'warning') warnings24h += 1;
  }

  const mem = process.memoryUsage();
  const settings = ctx.store.data.settings || {};
  const reportSummary = summarizeReports(ctx.store.data.reports);
  return {
    ok: true,
    kpis: {
      totalUsers: users.length,
      verifiedUsers: verified,
      unverifiedUsers: Math.max(0, users.length - verified),
      suspendedUsers: suspended,
      ownerCount: owners,
      adminCount: admins,
      activeSessions,
      activeLockouts: lockouts.length,
      totalXp,
      avgLevel: users.length ? Number((levelSum / users.length).toFixed(1)) : 0,
      events24h,
      warnings24h,
      critical24h,
      totalReports: reportSummary.total,
      openReports: reportSummary.open,
      inProgressReports: reportSummary.inProgress,
      resolvedReports: reportSummary.resolved,
    },
    recentReports: reportSummary.recent,
    levelDistribution: [
      { label: 'Lv. 1-2', count: levelBuckets[0] },
      { label: 'Lv. 3-5', count: levelBuckets[1] },
      { label: 'Lv. 6-8', count: levelBuckets[2] },
      { label: 'Lv. 9-12', count: levelBuckets[3] },
    ],
    topLearners: users
      .map(u => formatAdminUserRow(u, sessCounts))
      .sort((a, b) => b.totalXp - a.totalXp || b.level - a.level)
      .slice(0, 5),
    recentAudit: recentLogs.slice(0, 12),
    settings: {
      registrationEnabled: settings.registrationEnabled !== false,
      maintenanceMode: Boolean(settings.maintenanceMode),
      gmailOnly: ctx.effectiveGmailOnly(),
      announcement: settings.announcement || { enabled: false, tone: 'info', textId: '', textEn: '', updatedAt: '' },
    },
    content: readContentHealth(now),
    system: {
      nodeVersion: process.version,
      uptimeSec: Math.floor(process.uptime()),
      rssMb: Math.round(mem.rss / (1024 * 1024)),
      heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
      connectors: {
        emailDelivery: ctx.getDeliveryMode(),
        googleOAuth: ctx.getGoogleConfigured(),
        naraStudyAi: Boolean(runtime.naraStudyAi),
        geminiVoice: Boolean(runtime.geminiVoice),
      },
    },
  };
}

function buildSecurityPosture(ctx, runtime, actor) {
  const totp = actor?.user?.totp;
  return {
    ok: true,
    lockouts: ctx.getActiveLockouts(),
    twoFactor: {
      enabled: Boolean(totp?.enabled),
      enabledAt: totp?.enabledAt || '',
      hasPending: Boolean(actor?.user?.pendingTotp?.secret),
      provider: actor?.user?.provider || 'local',
    },
    checks: [
      { id: 'scrypt', label: 'Scrypt Password Hashing (64-byte + unique salt)', active: true, severity: 'ok' },
      { id: 'httponly', label: 'HttpOnly + SameSite=Lax Session Cookies', active: true, severity: 'ok' },
      { id: 'csrf', label: 'Per-Session Anti-CSRF Token (X-CSRF-Token) + Origin Guard', active: true, severity: 'ok' },
      { id: 'atomic', label: 'Atomic Auth Store Writes (0600 temp + rename)', active: true, severity: 'ok' },
      { id: 'audit', label: 'Append-Only Masked Security Audit Trail + Auto-Rotation', active: Boolean(ctx.getAuditLogPath()), severity: ctx.getAuditLogPath() ? 'ok' : 'warn' },
      { id: 'csp', label: 'Strict Admin CSP (object-src none, frame-ancestors none, no unsafe-eval)', active: true, severity: 'ok' },
      { id: 'totp', label: 'Two-Factor TOTP (RFC 6238) on Current Staff Account', active: Boolean(totp?.enabled), severity: totp?.enabled ? 'ok' : 'info' },
      { id: 'smtp', label: `Email OTP Transport (${ctx.getDeliveryMode()})`, active: ctx.getDeliveryMode() !== 'local-terminal', severity: ctx.getDeliveryMode() !== 'local-terminal' ? 'ok' : 'warn' },
      { id: 'google', label: 'Google Identity OAuth Verification', active: ctx.getGoogleConfigured(), severity: ctx.getGoogleConfigured() ? 'ok' : 'info' },
      { id: 'ai', label: 'Nara AI Connector Configured', active: Boolean(runtime.naraStudyAi), severity: runtime.naraStudyAi ? 'ok' : 'info' },
    ],
  };
}

async function handleTotpAction(ctx, actor, action, request, response, ip) {
  const user = actor.user;
  const now = ctx.nowFn();
  if (action === 'setup') {
    const secret = generateTotpSecret(20);
    user.pendingTotp = { secret, createdAt: now };
    ctx.store.persist();
    ctx.audit('admin_2fa_setup_started', { ip, email: user.email });
    return respond(response, 200, {
      ok: true,
      secret,
      formattedSecret: formatTotpSecret(secret),
      otpauthUri: buildOtpAuthUri({ secret, email: user.email }),
    });
  }
  const body = await readAdminBody(ctx, request, response);
  if (!body) return;
  if (action === 'enable') {
    const pending = user.pendingTotp;
    if (!pending?.secret || now - Number(pending.createdAt || 0) > 15 * 60 * 1000) {
      return respond(response, 400, { error: 'Sesi penyiapan 2FA sudah kedaluwarsa. Mulai penyiapan ulang.' });
    }
    const checked = verifyTotpCode(pending.secret, body.code, { nowMs: now });
    if (!checked.ok) {
      return respond(response, 400, { error: 'Kode Authenticator 6 digit belum cocok. Pastikan jam perangkat sinkron.' });
    }
    user.totp = {
      enabled: true,
      secret: pending.secret,
      enabledAt: new Date(now).toISOString(),
      lastUsedStep: checked.step,
    };
    delete user.pendingTotp;
    ctx.store.persist();
    ctx.audit('admin_2fa_enabled', { ip, email: user.email });
    return respond(response, 200, { ok: true, enabled: true, enabledAt: user.totp.enabledAt });
  }
  if (action === 'disable') {
    if (user.provider !== 'google' && user.passHash && !verifyPassword(String(body.password ?? ''), user.passHash)) {
      return respond(response, 403, { error: 'Kata sandi saat ini tidak cocok untuk menonaktifkan 2FA.' });
    }
    delete user.totp;
    delete user.pendingTotp;
    ctx.store.persist();
    ctx.audit('admin_2fa_disabled', { ip, email: user.email });
    return respond(response, 200, { ok: true, enabled: false });
  }
  return respond(response, 404, { error: 'Aksi 2FA tidak ditemukan.' });
}

async function readAdminBody(ctx, request, response) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    respond(response, 415, { error: 'Permintaan admin harus berformat JSON.' });
    return null;
  }
  try {
    const body = await ctx.readJsonBody(request, ADMIN_BODY_LIMIT);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      respond(response, 400, { error: 'Format JSON admin tidak valid.' });
      return null;
    }
    return body;
  } catch {
    respond(response, 400, { error: 'Body JSON admin tidak dapat dibaca.' });
    return null;
  }
}

function findUserById(store, userId) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) return null;
  return Object.values(store.data.users || {}).find(u => u && u.id === cleanId) || null;
}

async function handleBootstrapPost(ctx, request, response, ip) {
  const status = ctx.getSetupStatus();
  if (!status.needsSetup) {
    ctx.audit('admin_bootstrap_blocked', { ip, detail: 'already-sealed' });
    return respond(response, 403, { error: 'Setup Owner sudah disegel karena akun Owner sudah aktif.' });
  }
  if (!ctx.hasLocalOrigin(request)) {
    ctx.audit('admin_origin_blocked', { ip, detail: 'bootstrap' });
    return respond(response, 403, { error: 'Permintaan setup ditolak karena asal tidak valid.' });
  }
  const rate = ctx.checkRate(`admin-boot:${ip}`, 5, 15 * 60 * 1000, ctx.nowFn());
  if (!rate.allowed) {
    return respond(response, 429, { error: `Terlalu banyak percobaan setup. Tunggu ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
  }
  const body = await readAdminBody(ctx, request, response);
  if (!body) return;
  if (!ctx.verifySetupKey(body.setupKey)) {
    ctx.audit('admin_bootstrap_bad_key', { ip });
    return respond(response, 403, { error: 'Kunci Setup Owner tidak valid. Periksa berkas .local/owner-setup.key atau terminal server.' });
  }
  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  if (name.length < 2 || name.length > 60) return respond(response, 400, { error: 'Nama Owner harus 2 sampai 60 karakter.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respond(response, 400, { error: 'Format email Owner tidak valid.' });
  const pw = validateAdminPasswordStrength(password);
  if (!pw.ok) return respond(response, 400, { error: pw.error });

  const nowIso = new Date(ctx.nowFn()).toISOString();
  const existing = ctx.store.data.users[email];
  const ownerUser = {
    ...(existing || {}),
    id: existing?.id || `own-${crypto.randomUUID().slice(0, 12)}`,
    name,
    email,
    avatar: existing?.avatar || '',
    provider: 'local',
    role: 'owner',
    status: 'active',
    passHash: hashPassword(password),
    verified: true,
    verifiedAt: existing?.verifiedAt || nowIso,
    createdAt: existing?.createdAt || nowIso,
    lastLoginAt: nowIso,
  };
  ctx.store.data.users[email] = ownerUser;
  ctx.store.persist();
  ctx.sealSetup();
  const cookie = ctx.createSession(ownerUser.id, request);
  const newestSession = Object.values(ctx.store.data.sessions || {})
    .filter(s => s?.userId === ownerUser.id)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
  ctx.audit('admin_owner_bootstrapped', { ip, email, detail: `id=${ownerUser.id}` });
  return respond(response, 201, {
    ok: true,
    user: ctx.publicUser(ownerUser),
    csrfToken: newestSession?.csrfToken || '',
  }, { 'Set-Cookie': cookie });
}

async function handleUserAction(ctx, actor, target, action, request, response, ip) {
  const actorRole = normalizeRole(actor.user.role);
  const targetRole = normalizeRole(target.role);
  if (actorRole !== 'owner' && targetRole === 'owner') {
    ctx.audit('admin_owner_required', { ip, email: actor.user.email, detail: `action=${action},target=${target.id}` });
    return respond(response, 403, { error: 'Pengurus tidak dapat memodifikasi akun Owner.' });
  }
  const body = await readAdminBody(ctx, request, response);
  if (!body) return;

  if (action === 'status') {
    const nextStatus = normalizeStatus(body.status);
    const reason = String(body.reason ?? '').replace(/\s+/g, ' ').trim().slice(0, 160);
    if (nextStatus === 'suspended' && target.id === actor.user.id) {
      return respond(response, 409, { error: 'Anda tidak dapat menangguhkan akun Anda sendiri.' });
    }
    if (nextStatus === 'suspended' && targetRole === 'owner' && ctx.countOwners() <= 1) {
      return respond(response, 409, { error: 'Akun Owner terakhir tidak dapat ditangguhkan.' });
    }
    target.status = nextStatus;
    target.suspendedReason = nextStatus === 'suspended' ? (reason || 'Ditangguhkan oleh pengurus.') : '';
    target.suspendedAt = nextStatus === 'suspended' ? new Date(ctx.nowFn()).toISOString() : '';
    let revoked = 0;
    if (nextStatus === 'suspended') revoked = ctx.revokeUserSessions(target.id);
    ctx.store.persist();
    ctx.audit(nextStatus === 'suspended' ? 'admin_user_suspended' : 'admin_user_activated', {
      ip, email: actor.user.email, detail: `target=${target.id},revoked=${revoked}`,
    });
    return respond(response, 200, { ok: true, user: ctx.publicUser(target), revokedSessions: revoked });
  }

  if (action === 'role') {
    if (actorRole !== 'owner') {
      ctx.audit('admin_owner_required', { ip, email: actor.user.email, detail: 'role-change' });
      return respond(response, 403, { error: 'Hanya Owner yang dapat mengubah peran akun.' });
    }
    const nextRole = normalizeRole(body.role);
    if (targetRole === 'owner' && nextRole !== 'owner' && ctx.countOwners() <= 1) {
      return respond(response, 409, { error: 'Tidak dapat menurunkan peran Owner terakhir.' });
    }
    target.role = nextRole;
    ctx.store.persist();
    ctx.audit('admin_role_changed', { ip, email: actor.user.email, detail: `target=${target.id},role=${nextRole}` });
    return respond(response, 200, { ok: true, user: ctx.publicUser(target) });
  }

  if (action === 'revoke-sessions') {
    const keepTokenHash = target.id === actor.user.id ? actor.tokenHash : null;
    const revoked = ctx.revokeUserSessions(target.id, { keepTokenHash });
    ctx.audit('admin_sessions_revoked', { ip, email: actor.user.email, detail: `target=${target.id},revoked=${revoked}` });
    return respond(response, 200, { ok: true, revokedSessions: revoked });
  }

  if (action === 'reset-progress') {
    delete target.progress;
    ctx.store.persist();
    ctx.audit('admin_user_progress_reset', { ip, email: actor.user.email, detail: `target=${target.id}` });
    return respond(response, 200, { ok: true });
  }

  if (action === 'delete') {
    if (actorRole !== 'owner' && targetRole !== 'user') {
      return respond(response, 403, { error: 'Hanya Owner yang dapat menghapus akun pengurus.' });
    }
    if (target.id === actor.user.id) {
      return respond(response, 409, { error: 'Gunakan pengaturan akun sendiri untuk menghapus akun aktif.' });
    }
    if (targetRole === 'owner' && ctx.countOwners() <= 1) {
      return respond(response, 409, { error: 'Akun Owner terakhir tidak dapat dihapus.' });
    }
    if (String(body.confirmEmail ?? '').trim().toLowerCase() !== target.email) {
      return respond(response, 400, { error: 'Konfirmasi email tidak cocok untuk penghapusan permanen.' });
    }
    const revoked = ctx.revokeUserSessions(target.id);
    delete ctx.store.data.users[target.email];
    if (ctx.store.data.otps) delete ctx.store.data.otps[target.email];
    if (ctx.store.data.resetOtps) delete ctx.store.data.resetOtps[target.email];
    ctx.store.persist();
    ctx.audit('admin_user_deleted', { ip, email: actor.user.email, detail: `target=${target.id},revoked=${revoked}` });
    return respond(response, 200, { ok: true, deleted: true, revokedSessions: revoked });
  }

  return respond(response, 404, { error: 'Aksi pengguna admin tidak ditemukan.' });
}

async function handleSettingsPost(ctx, actor, request, response, ip) {
  const body = await readAdminBody(ctx, request, response);
  if (!body) return;
  const actorRole = normalizeRole(actor.user.role);
  const touchesCore = Object.hasOwn(body, 'maintenanceMode')
    || Object.hasOwn(body, 'registrationEnabled')
    || Object.hasOwn(body, 'gmailOnly');
  if (touchesCore && actorRole !== 'owner') {
    ctx.audit('admin_owner_required', { ip, email: actor.user.email, detail: 'core-settings' });
    return respond(response, 403, { error: 'Hanya Owner yang dapat mengubah kebijakan keamanan inti.' });
  }
  if (!ctx.store.data.settings) ctx.store.data.settings = {};
  const s = ctx.store.data.settings;
  if (Object.hasOwn(body, 'registrationEnabled')) s.registrationEnabled = Boolean(body.registrationEnabled);
  if (Object.hasOwn(body, 'maintenanceMode')) s.maintenanceMode = Boolean(body.maintenanceMode);
  if (Object.hasOwn(body, 'gmailOnly')) s.gmailOnly = Boolean(body.gmailOnly);
  if (body.announcement && typeof body.announcement === 'object') {
    const ann = body.announcement;
    s.announcement = {
      enabled: Boolean(ann.enabled),
      tone: ['info', 'event', 'warning'].includes(ann.tone) ? ann.tone : 'info',
      textId: String(ann.textId ?? '').replace(/\s+/g, ' ').trim().slice(0, 220),
      textEn: String(ann.textEn ?? '').replace(/\s+/g, ' ').trim().slice(0, 220),
      updatedAt: new Date(ctx.nowFn()).toISOString(),
    };
  }
  ctx.store.persist();
  ctx.audit('admin_settings_updated', {
    ip, email: actor.user.email,
    detail: `maint=${s.maintenanceMode ? 1 : 0},reg=${s.registrationEnabled !== false ? 1 : 0},ann=${s.announcement?.enabled ? 1 : 0}`,
  });
  return respond(response, 200, {
    ok: true,
    settings: {
      registrationEnabled: s.registrationEnabled !== false,
      maintenanceMode: Boolean(s.maintenanceMode),
      gmailOnly: ctx.effectiveGmailOnly(),
      announcement: s.announcement || { enabled: false, tone: 'info', textId: '', textEn: '', updatedAt: '' },
    },
  });
}

function handleSiteBannerGet(ctx, request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET, HEAD' });
  }
  const s = ctx.store.data.settings || {};
  const ann = s.announcement || {};
  return respond(response, 200, {
    maintenanceMode: Boolean(s.maintenanceMode),
    registrationEnabled: s.registrationEnabled !== false,
    announcement: ann.enabled && (ann.textId || ann.textEn)
      ? { enabled: true, tone: ann.tone || 'info', textId: ann.textId || '', textEn: ann.textEn || '', updatedAt: ann.updatedAt || '' }
      : { enabled: false, tone: 'info', textId: '', textEn: '', updatedAt: '' },
  }, {}, request.method);
}

function handleUsersListGet(ctx, parsedUrl, response) {
  const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
  const roleFilter = (parsedUrl.searchParams.get('role') || 'all').toLowerCase();
  const statusFilter = (parsedUrl.searchParams.get('status') || 'all').toLowerCase();
  const { counts } = countActiveSessionsByUser(ctx.store.data.sessions, ctx.nowFn());
  let rows = Object.values(ctx.store.data.users || {}).filter(Boolean).map(u => formatAdminUserRow(u, counts));
  if (q) rows = rows.filter(u => `${u.name} ${u.email} ${u.id}`.toLowerCase().includes(q));
  if (roleFilter !== 'all') rows = rows.filter(u => u.role === roleFilter);
  if (statusFilter === 'verified') rows = rows.filter(u => u.emailVerified);
  else if (statusFilter === 'unverified') rows = rows.filter(u => !u.emailVerified);
  else if (statusFilter === 'suspended') rows = rows.filter(u => u.status === 'suspended');
  else if (statusFilter === 'active') rows = rows.filter(u => u.status === 'active');
  rows.sort((a, b) => {
    const rank = r => (r === 'owner' ? 0 : (r === 'admin' ? 1 : 2));
    return rank(a.role) - rank(b.role) || b.totalXp - a.totalXp || a.name.localeCompare(b.name);
  });
  return respond(response, 200, { ok: true, total: rows.length, users: rows });
}

function handleUserDetailGet(ctx, userId, response) {
  const target = findUserById(ctx.store, userId);
  if (!target) return respond(response, 404, { error: 'Pengguna tidak ditemukan.' });
  const now = ctx.nowFn();
  const { counts } = countActiveSessionsByUser(ctx.store.data.sessions, now);
  const userSessions = Object.entries(ctx.store.data.sessions || {})
    .filter(([, rec]) => rec && rec.userId === target.id && rec.expiresAt > now)
    .map(([hash, rec]) => ({
      sessionId: ctx.sessionPublicId(hash, rec),
      device: rec.device || 'Perangkat lokal',
      ip: rec.ip || '',
      createdAt: rec.createdAt || now,
      lastSeenAt: rec.lastSeenAt || rec.createdAt || now,
      expiresAt: rec.expiresAt,
    }));
  return respond(response, 200, {
    ok: true,
    user: formatAdminUserRow(target, counts),
    progress: target.progress || null,
    sessions: userSessions,
  });
}

function handleSessionsListGet(ctx, actor, response) {
  const now = ctx.nowFn();
  const userById = new Map(Object.values(ctx.store.data.users || {}).filter(Boolean).map(u => [u.id, u]));
  const sessions = [];
  for (const [hash, rec] of Object.entries(ctx.store.data.sessions || {})) {
    if (!rec || rec.expiresAt <= now) continue;
    const owner = userById.get(rec.userId);
    sessions.push({
      sessionId: ctx.sessionPublicId(hash, rec),
      userId: rec.userId,
      userName: owner?.name || 'Pengguna',
      userEmail: owner?.email || '',
      userRole: normalizeRole(owner?.role),
      device: rec.device || 'Perangkat lokal',
      ip: rec.ip || '',
      createdAt: rec.createdAt || now,
      lastSeenAt: rec.lastSeenAt || rec.createdAt || now,
      expiresAt: rec.expiresAt,
      isCurrent: hash === actor.tokenHash,
    });
  }
  sessions.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || b.lastSeenAt - a.lastSeenAt);
  return respond(response, 200, { ok: true, total: sessions.length, sessions });
}

async function handleSessionsRevokePost(ctx, actor, request, response, ip) {
  const body = await readAdminBody(ctx, request, response);
  if (!body) return;
  if (body.panic === true) {
    if (normalizeRole(actor.user.role) !== 'owner') {
      ctx.audit('admin_owner_required', { ip, email: actor.user.email, detail: 'panic-revoke' });
      return respond(response, 403, { error: 'Cabut massal darurat hanya dapat dijalankan oleh Owner.' });
    }
    let revoked = 0;
    for (const hash of Object.keys(ctx.store.data.sessions || {})) {
      if (hash === actor.tokenHash) continue;
      delete ctx.store.data.sessions[hash];
      revoked += 1;
    }
    ctx.store.persist();
    ctx.audit('admin_panic_revoke', { ip, email: actor.user.email, detail: `revoked=${revoked}` });
    return respond(response, 200, { ok: true, revokedCount: revoked });
  }
  const targetSid = String(body.sessionId ?? '').trim();
  if (!targetSid) return respond(response, 400, { error: 'ID sesi wajib diisi.' });
  const found = Object.entries(ctx.store.data.sessions || {}).find(([h, rec]) => rec && ctx.sessionPublicId(h, rec) === targetSid);
  if (!found) return respond(response, 404, { error: 'Sesi tidak ditemukan.' });
  const [foundHash, foundRec] = found;
  const targetUser = findUserById(ctx.store, foundRec.userId);
  if (normalizeRole(actor.user.role) !== 'owner' && normalizeRole(targetUser?.role) === 'owner') {
    return respond(response, 403, { error: 'Pengurus tidak dapat mencabut sesi Owner.' });
  }
  delete ctx.store.data.sessions[foundHash];
  ctx.store.persist();
  ctx.audit('admin_session_revoked_single', { ip, email: actor.user.email, detail: `sid=${targetSid}` });
  return respond(response, 200, { ok: true, signedOut: foundHash === actor.tokenHash });
}

function handleAuditLogsGet(ctx, parsedUrl, response) {
  const severity = (parsedUrl.searchParams.get('severity') || 'all').toLowerCase();
  const eventFilter = (parsedUrl.searchParams.get('event') || '').trim().toLowerCase();
  const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
  const limit = Math.max(10, Math.min(500, Number(parsedUrl.searchParams.get('limit')) || 150));
  let entries = readAuditEntries(ctx.getAuditLogPath(), limit);
  if (severity !== 'all') entries = entries.filter(e => e.severity === severity);
  if (eventFilter) entries = entries.filter(e => e.event.toLowerCase().includes(eventFilter));
  if (q) entries = entries.filter(e => `${e.event} ${e.email} ${e.ip} ${e.detail}`.toLowerCase().includes(q));
  if (parsedUrl.searchParams.get('format') === 'csv') {
    const csv = toAuditCsv(entries);
    response.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="sapa-asia-audit-log.csv"',
      'Content-Length': Buffer.byteLength(csv),
      'Cache-Control': 'no-store',
    });
    response.end(csv);
    return;
  }
  return respond(response, 200, { ok: true, total: entries.length, entries });
}

function dispatchAdminUsersRoute(ctx, pathname, parsedUrl, request, response, requireAdmin, ip) {
  if (pathname === '/api/admin/users' && request.method === 'GET') {
    if (!requireAdmin(request, response)) return true;
    handleUsersListGet(ctx, parsedUrl, response);
    return true;
  }
  const detail = /^\/api\/admin\/users\/([a-zA-Z0-9_-]{3,48})$/.exec(pathname);
  if (detail && request.method === 'GET') {
    if (!requireAdmin(request, response)) return true;
    handleUserDetailGet(ctx, detail[1], response);
    return true;
  }
  const action = /^\/api\/admin\/users\/([a-zA-Z0-9_-]{3,48})\/(status|role|revoke-sessions|reset-progress|delete)$/.exec(pathname);
  if (!action) return false;
  if (request.method !== 'POST') { respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' }); return true; }
  const actor = requireAdmin(request, response, { mutate: true });
  if (!actor) return true;
  const target = findUserById(ctx.store, action[1]);
  if (!target) { respond(response, 404, { error: 'Pengguna tidak ditemukan.' }); return true; }
  return handleUserAction(ctx, actor, target, action[2], request, response, ip).then(() => true);
}

export function createAdminHandler(ctx, runtime = {}) {
  const repoRoot = runtime.repoRoot || fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]+$/, '');
  const readContentHealth = createContentHealthProbe(repoRoot);

  function requireAdmin(request, response, { ownerOnly = false, mutate = false } = {}) {
    const ip = ctx.getClientIp(request);
    const active = ctx.readSessionUser(request);
    if (!active) {
      respond(response, 401, { error: 'Sesi pengurus tidak aktif. Silakan masuk terlebih dahulu.' });
      return null;
    }
    const role = normalizeRole(active.user.role);
    if (role !== 'owner' && role !== 'admin') {
      ctx.audit('admin_access_denied', { ip, email: active.user.email, detail: `role=${role}` });
      respond(response, 403, { error: 'Akses ditolak. Halaman ini khusus Owner dan Pengurus Sapa Asia.' });
      return null;
    }
    if (ownerOnly && role !== 'owner') {
      ctx.audit('admin_owner_required', { ip, email: active.user.email });
      respond(response, 403, { error: 'Aksi ini khusus untuk akun Owner.' });
      return null;
    }
    if (mutate) {
      if (!ctx.hasLocalOrigin(request)) {
        ctx.audit('admin_origin_blocked', { ip, email: active.user.email });
        respond(response, 403, { error: 'Permintaan admin ditolak karena asal tidak valid.' });
        return null;
      }
      const csrfHeader = String(request.headers['x-csrf-token'] || '');
      if (!safeEqualText(csrfHeader, active.rec.csrfToken)) {
        ctx.audit('admin_csrf_blocked', { ip, email: active.user.email });
        respond(response, 403, { error: 'Token keamanan CSRF tidak valid. Muat ulang console admin.' });
        return null;
      }
      const rate = ctx.checkRate(`admin-mut:${active.user.id}`, 60, 5 * 60 * 1000, ctx.nowFn());
      if (!rate.allowed) {
        respond(response, 429, { error: `Batas aksi admin tercapai. Tunggu ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
        return null;
      }
    }
    return active;
  }

  return async function handleAdmin(pathname, request, response) {
    const ip = ctx.getClientIp(request);
    const parsedUrl = new URL(request.url || pathname, 'http://127.0.0.1');
    if (pathname === '/api/site-banner') return handleSiteBannerGet(ctx, request, response);
    if (pathname === '/api/reports' || pathname === '/api/reports/mine') {
      return handleUserReportsRoute(ctx, pathname, request, response);
    }
    if (pathname === '/api/admin/bootstrap-status') {
      if (request.method !== 'GET') return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET' });
      const st = ctx.getSetupStatus();
      return respond(response, 200, { ok: true, needsSetup: st.needsSetup, ownerCount: st.ownerCount, setupKeyHint: st.hasSetupKeyFile ? '.local/owner-setup.key' : 'terminal-server' });
    }
    if (pathname === '/api/admin/bootstrap') {
      if (request.method !== 'POST') return respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' });
      return handleBootstrapPost(ctx, request, response, ip);
    }
    if (pathname === '/api/admin/overview') {
      if (request.method !== 'GET') return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET' });
      if (!requireAdmin(request, response)) return;
      return respond(response, 200, buildOverviewPayload(ctx, runtime, readContentHealth));
    }
    if (await dispatchAdminUsersRoute(ctx, pathname, parsedUrl, request, response, requireAdmin, ip)) return;
    if (await dispatchAdminReportsRoute(ctx, pathname, parsedUrl, request, response, requireAdmin, ip)) return;
    if (pathname === '/api/admin/sessions' && request.method === 'GET') {
      const actor = requireAdmin(request, response);
      return actor ? handleSessionsListGet(ctx, actor, response) : undefined;
    }
    if (pathname === '/api/admin/sessions/revoke') {
      if (request.method !== 'POST') return respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' });
      const actor = requireAdmin(request, response, { mutate: true });
      return actor ? handleSessionsRevokePost(ctx, actor, request, response, ip) : undefined;
    }
    if (pathname === '/api/admin/audit-logs' && request.method === 'GET') {
      if (!requireAdmin(request, response)) return;
      return handleAuditLogsGet(ctx, parsedUrl, response);
    }
    if (pathname === '/api/admin/security' && request.method === 'GET') {
      const actor = requireAdmin(request, response);
      return actor ? respond(response, 200, buildSecurityPosture(ctx, runtime, actor)) : undefined;
    }
    const totpMatch = /^\/api\/admin\/security\/2fa\/(setup|enable|disable)$/.exec(pathname);
    if (totpMatch) {
      if (request.method !== 'POST') return respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' });
      const actor = requireAdmin(request, response, { mutate: true });
      return actor ? handleTotpAction(ctx, actor, totpMatch[1], request, response, ip) : undefined;
    }
    if (pathname === '/api/admin/security/unlock' && request.method === 'POST') {
      const actor = requireAdmin(request, response, { mutate: true });
      if (!actor) return;
      const body = await readAdminBody(ctx, request, response);
      if (!body) return;
      const targetKey = String(body.key || body.email || '').trim();
      if (!targetKey) return respond(response, 400, { error: 'Kunci atau email lockout wajib diisi.' });
      const cleared = ctx.unlockKey(targetKey);
      ctx.audit('admin_lockout_cleared', { ip, email: actor.user.email, detail: `cleared=${cleared}` });
      return respond(response, 200, { ok: true, cleared });
    }
    if (pathname === '/api/admin/settings') {
      if (request.method === 'GET') {
        if (!requireAdmin(request, response)) return;
        const s = ctx.store.data.settings || {};
        return respond(response, 200, { ok: true, settings: { registrationEnabled: s.registrationEnabled !== false, maintenanceMode: Boolean(s.maintenanceMode), gmailOnly: ctx.effectiveGmailOnly(), announcement: s.announcement || { enabled: false, tone: 'info', textId: '', textEn: '', updatedAt: '' } } });
      }
      if (request.method === 'POST') {
        const actor = requireAdmin(request, response, { mutate: true });
        return actor ? handleSettingsPost(ctx, actor, request, response, ip) : undefined;
      }
      return respond(response, 405, { error: 'Gunakan GET atau POST.' }, { Allow: 'GET, POST' });
    }
    return respond(response, 404, { error: 'Endpoint admin tidak ditemukan.' });
  };
}
