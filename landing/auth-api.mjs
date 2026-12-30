import crypto from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { detectEmailDelivery, sendVerificationEmail } from './smtp-client.mjs';
import { sanitizeProgressPayload } from './progression.mjs';
import { verifyTotpCode } from './totp.mjs';

const COOKIE_NAME = 'sapa_sid';
const VALID_ROLES = new Set(['user', 'admin', 'owner']);
const VALID_STATUSES = new Set(['active', 'suspended']);
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_SENDS_PER_HOUR = 5;
const CHALLENGE_TTL_MS = 15 * 60 * 1000;
const BODY_LIMIT = 2048;
const PROGRESS_BODY_LIMIT = 140_000;
const AVATAR_BODY_LIMIT = 200_000;
const AVATAR_DATA_URL_LIMIT = 160_000;
const AVATAR_RAW_BYTES_LIMIT = 120_000;
const AVATAR_DATA_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const TOO_LARGE = Symbol('body-too-large');
const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', 'password', 'password1', 'password123',
  'qwerty123', 'admin123', 'welcome1', 'iloveyou', 'sapaasia123', 'abc12345',
]);

function respond(response, status, body, headers = {}) {
  if (response.destroyed || response.writableEnded) return;
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(text);
}

function maskEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return '***';
  const lead = local.slice(0, 1);
  return `${lead}***@${domain}`;
}

function isGmailAddress(email) {
  return /^[^\s@]+@(gmail\.com|googlemail\.com)$/i.test(String(email || '').trim());
}

export function validatePasswordStrength(password) {
  const pass = String(password ?? '');
  if (pass.length < 8) return { ok: false, error: 'Kata sandi minimal 8 karakter.' };
  if (pass.length > 128) return { ok: false, error: 'Kata sandi maksimal 128 karakter.' };
  if (!/[a-zA-Z]/.test(pass) || !/\d/.test(pass)) {
    return { ok: false, error: 'Kata sandi harus mengandung minimal 1 huruf dan 1 angka.' };
  }
  if (COMMON_PASSWORDS.has(pass.toLowerCase())) {
    return { ok: false, error: 'Kata sandi terlalu umum. Gunakan kombinasi yang lebih unik.' };
  }
  return { ok: true };
}

export function validateAdminPasswordStrength(password) {
  const base = validatePasswordStrength(password);
  if (!base.ok) return base;
  const pass = String(password ?? '');
  if (pass.length < 10) return { ok: false, error: 'Kata sandi Owner/Admin minimal 10 karakter.' };
  if (!/[A-Z]/.test(pass) || !/[a-z]/.test(pass) || !/\d/.test(pass) || !/[^a-zA-Z0-9]/.test(pass)) {
    return { ok: false, error: 'Kata sandi Owner/Admin wajib memuat huruf besar, huruf kecil, angka, dan simbol.' };
  }
  return { ok: true };
}

export function normalizeRole(role) {
  const clean = String(role || 'user').trim().toLowerCase();
  return VALID_ROLES.has(clean) ? clean : 'user';
}

export function normalizeStatus(status) {
  const clean = String(status || 'active').trim().toLowerCase();
  return VALID_STATUSES.has(clean) ? clean : 'active';
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string' || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const stored = Buffer.from(keyHex, 'hex');
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function hmacHex(secret, value) {
  return crypto.createHmac('sha256', secret).update(String(value)).digest('hex');
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a || ''), 'hex');
  const bb = Buffer.from(String(b || ''), 'hex');
  return ba.length > 0 && ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

function hasLocalOrigin(request) {
  const port = request.socket.localPort;
  const authority = request.headers.host;
  if (authority !== `127.0.0.1:${port}` && authority !== `localhost:${port}`) return false;
  const origin = request.headers.origin;
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.host === authority;
  } catch {
    return false;
  }
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  }
  return out;
}

function makeSessionCookie(token, request, maxAgeSec = Math.floor(SESSION_TTL_MS / 1000)) {
  const isHttps = request.headers['x-forwarded-proto'] === 'https' || Boolean(request.socket?.encrypted);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.max(0, maxAgeSec)}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function getClientIp(request) {
  return String(request.socket?.remoteAddress || 'unknown').slice(0, 64);
}

async function readJsonBody(request, limit = BODY_LIMIT) {
  if (Number(request.headers['content-length'] ?? 0) > limit) return TOO_LARGE;
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > limit) return TOO_LARGE;
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
}

function hasValidAvatarMagic(mime, buf) {
  if (mime === 'image/jpeg') {
    return buf.length >= 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF;
  }
  if (mime === 'image/png') {
    return buf.length >= 8
      && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47
      && buf[4] === 0x0D && buf[5] === 0x0A && buf[6] === 0x1A && buf[7] === 0x0A;
  }
  if (mime === 'image/webp') {
    return buf.length >= 12
      && buf.subarray(0, 4).toString('ascii') === 'RIFF'
      && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

function validateAvatarUpdate(raw, existingAvatar) {
  if (typeof raw !== 'string') return { ok: false, status: 400, error: 'Format foto profil tidak valid.' };
  if (raw === '') return { ok: true, avatar: '' };
  if (existingAvatar && raw === existingAvatar) return { ok: true, avatar: existingAvatar };
  if (raw.length > AVATAR_DATA_URL_LIMIT) {
    return { ok: false, status: 413, error: 'Ukuran foto profil terlalu besar (maks. 120 KB setelah dikompresi).' };
  }
  const match = AVATAR_DATA_RE.exec(raw);
  if (!match) return { ok: false, status: 400, error: 'Gunakan foto JPG, PNG, atau WebP.' };
  const [, mime, b64] = match;
  if (b64.length % 4 !== 0) return { ok: false, status: 400, error: 'Data foto profil tidak valid.' };
  const buf = Buffer.from(b64, 'base64');
  if (!buf.length || buf.length > AVATAR_RAW_BYTES_LIMIT) {
    return { ok: false, status: buf.length > AVATAR_RAW_BYTES_LIMIT ? 413 : 400, error: 'Ukuran foto profil terlalu besar.' };
  }
  if (!hasValidAvatarMagic(mime, buf)) {
    return { ok: false, status: 400, error: 'Isi berkas tidak sesuai format JPG, PNG, atau WebP.' };
  }
  return { ok: true, avatar: raw };
}

function defaultSiteSettings() {
  return {
    registrationEnabled: true,
    maintenanceMode: false,
    announcement: { enabled: false, tone: 'info', textId: '', textEn: '', updatedAt: '' },
  };
}

function createAuthStore(storePath) {
  const load = () => {
    const empty = { users: {}, sessions: {}, otps: {}, resetOtps: {}, settings: defaultSiteSettings(), reports: [] };
    if (!storePath) return empty;
    try {
      if (!existsSync(storePath)) return empty;
      const parsed = JSON.parse(readFileSync(storePath, 'utf8'));
      const rawSet = parsed?.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
      const rawAnn = rawSet.announcement && typeof rawSet.announcement === 'object' ? rawSet.announcement : {};
      return {
        users: parsed?.users && typeof parsed.users === 'object' ? parsed.users : {},
        sessions: parsed?.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
        otps: parsed?.otps && typeof parsed.otps === 'object' ? parsed.otps : {},
        resetOtps: parsed?.resetOtps && typeof parsed.resetOtps === 'object' ? parsed.resetOtps : {},
        reports: Array.isArray(parsed?.reports) ? parsed.reports : [],
        settings: {
          registrationEnabled: rawSet.registrationEnabled !== false,
          maintenanceMode: Boolean(rawSet.maintenanceMode),
          ...(typeof rawSet.gmailOnly === 'boolean' ? { gmailOnly: rawSet.gmailOnly } : {}),
          announcement: {
            enabled: Boolean(rawAnn.enabled),
            tone: ['info', 'event', 'warning'].includes(rawAnn.tone) ? rawAnn.tone : 'info',
            textId: String(rawAnn.textId || '').slice(0, 220),
            textEn: String(rawAnn.textEn || '').slice(0, 220),
            updatedAt: String(rawAnn.updatedAt || ''),
          },
        },
      };
    } catch {
      return empty;
    }
  };
  let data = load();
  const persist = () => {
    if (!storePath) return;
    const tmpPath = `${storePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
    try {
      mkdirSync(dirname(storePath), { recursive: true });
      writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
      renameSync(tmpPath, storePath);
    } catch {
      try { if (existsSync(tmpPath)) unlinkSync(tmpPath); } catch { /* best-effort temp cleanup */ }
    }
  };
  return { data, persist };
}

function resolvePersistentSecret(storePath, explicitSecret) {
  if (typeof explicitSecret === 'string' && explicitSecret.trim().length >= 16) return explicitSecret.trim();
  if (!storePath) return crypto.randomBytes(32).toString('hex');
  const secretFile = join(dirname(storePath), 'session.secret');
  try {
    if (existsSync(secretFile)) {
      const saved = readFileSync(secretFile, 'utf8').trim();
      if (saved.length >= 32) return saved;
    }
    const fresh = crypto.randomBytes(32).toString('hex');
    mkdirSync(dirname(secretFile), { recursive: true });
    writeFileSync(secretFile, `${fresh}\n`, { encoding: 'utf8', mode: 0o600 });
    return fresh;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

function formatSetupKey() {
  const hex = crypto.randomBytes(12).toString('hex').toUpperCase();
  return `SAPA-${hex.slice(0, 6)}-${hex.slice(6, 12)}-${hex.slice(12, 18)}-${hex.slice(18, 24)}`;
}

function summarizeUserAgent(uaRaw) {
  const ua = String(uaRaw || '');
  if (!ua) return 'Perangkat lokal';
  const browser = /Edg\//i.test(ua) ? 'Edge'
    : /OPR\/|Opera/i.test(ua) ? 'Opera'
      : /Firefox\//i.test(ua) ? 'Firefox'
        : /Chrome\//i.test(ua) && !/Chromium/i.test(ua) ? 'Chrome'
          : /Safari\//i.test(ua) ? 'Safari'
            : 'Peramban web';
  const os = /Windows/i.test(ua) ? 'Windows'
    : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
      : /Android/i.test(ua) ? 'Android'
        : /Mac OS X|Macintosh/i.test(ua) ? 'macOS'
          : /Linux/i.test(ua) ? 'Linux'
            : '';
  return os ? `${browser} · ${os}` : browser;
}

function createRateLimiter() {
  const hits = new Map();
  return function check(key, limit, windowMs, now = Date.now()) {
    const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
    if (arr.length >= limit) {
      hits.set(key, arr);
      const retrySec = Math.max(1, Math.ceil((windowMs - (now - arr[0])) / 1000));
      return { allowed: false, retrySec };
    }
    arr.push(now);
    hits.set(key, arr);
    return { allowed: true, retrySec: 0 };
  };
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    provider: user.provider || 'local',
    emailVerified: Boolean(user.verified),
    role: normalizeRole(user.role),
    status: normalizeStatus(user.status),
    totpEnabled: Boolean(user.totp?.enabled),
  };
}

export function createAuthHandler({
  storePath = null,
  auditLogPath = null,
  auditMaxBytes = 2 * 1024 * 1024,
  sessionSecret = '',
  gmailOnly = true,
  minFillMs = 1200,
  googleClientId = '',
  ownerEmail = '',
  ownerPassword = '',
  ownerName = 'Owner Sapa Asia',
  setupKey = '',
  smtpHost = 'smtp.gmail.com',
  smtpPort = 465,
  smtpUser = '',
  smtpPass = '',
  smtpFrom = '',
  resendApiKey = '',
  sendEmailImpl = sendVerificationEmail,
  logLocal = msg => console.info(msg),
  fetchImpl = fetch,
  nowFn = () => Date.now(),
} = {}) {
  const effectiveSecret = resolvePersistentSecret(storePath, sessionSecret);
  const store = createAuthStore(storePath);
  const checkRate = createRateLimiter();
  const loginFailures = new Map();
  const deliveryMode = detectEmailDelivery({ smtpUser, smtpPass, resendApiKey });
  const effectiveGmailOnly = () => (typeof store.data.settings?.gmailOnly === 'boolean' ? store.data.settings.gmailOnly : Boolean(gmailOnly));
  const countOwners = () => Object.values(store.data.users).filter(u => u && normalizeRole(u.role) === 'owner' && normalizeStatus(u.status) === 'active').length;

  // Optional environment-seeded Owner account (never logged in plaintext).
  if (ownerEmail && ownerPassword) {
    const cleanEmail = String(ownerEmail).trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) && validateAdminPasswordStrength(ownerPassword).ok) {
      const existingOwner = store.data.users[cleanEmail];
      if (!existingOwner) {
        store.data.users[cleanEmail] = {
          id: `own-${crypto.randomUUID().slice(0, 12)}`,
          name: String(ownerName || 'Owner Sapa Asia').trim().slice(0, 60),
          email: cleanEmail,
          avatar: '',
          provider: 'local',
          role: 'owner',
          status: 'active',
          passHash: hashPassword(ownerPassword),
          verified: true,
          verifiedAt: new Date(nowFn()).toISOString(),
          createdAt: new Date(nowFn()).toISOString(),
        };
        store.persist();
      } else if (normalizeRole(existingOwner.role) !== 'owner') {
        existingOwner.role = 'owner';
        existingOwner.status = 'active';
        existingOwner.verified = true;
        store.persist();
      }
    }
  }

  const setupKeyFile = storePath ? join(dirname(storePath), 'owner-setup.key') : null;
  let activeSetupKey = '';
  const clearSetupKeyFile = () => {
    activeSetupKey = '';
    if (setupKeyFile && existsSync(setupKeyFile)) {
      try { unlinkSync(setupKeyFile); } catch { /* ignore cleanup error */ }
    }
  };
  if (countOwners() === 0) {
    activeSetupKey = typeof setupKey === 'string' && setupKey.trim().length >= 12 ? setupKey.trim() : formatSetupKey();
    if (setupKeyFile) {
      try {
        mkdirSync(dirname(setupKeyFile), { recursive: true });
        writeFileSync(setupKeyFile, `${activeSetupKey}\n`, { encoding: 'utf8', mode: 0o600 });
        logLocal(`[Sapa Asia Security] Kunci Setup Owner (sekali pakai) disimpan di .local/owner-setup.key · buka /admin untuk mengaktifkan akun Owner.`);
      } catch {
        // Non-fatal in read-only directories.
      }
    }
  } else {
    clearSetupKeyFile();
  }

  function audit(event, { ip = '', email = '', detail = '' } = {}) {
    if (!auditLogPath) return;
    const entry = JSON.stringify({
      ts: new Date(nowFn()).toISOString(),
      event,
      ip,
      email: email ? maskEmail(email) : '',
      detail: String(detail).slice(0, 120),
    });
    try {
      mkdirSync(dirname(auditLogPath), { recursive: true });
      if (auditMaxBytes > 0 && existsSync(auditLogPath)) {
        try {
          if (statSync(auditLogPath).size >= auditMaxBytes) {
            renameSync(auditLogPath, `${auditLogPath}.1`);
          }
        } catch { /* ignore rotation race */ }
      }
      appendFileSync(auditLogPath, `${entry}\n`, { encoding: 'utf8', mode: 0o600 });
    } catch {
      // Best-effort append-only audit log.
    }
  }

  function issueChallenge(now = nowFn()) {
    const nonce = crypto.randomBytes(12).toString('base64url');
    const payload = `${now}.${nonce}`;
    const sig = hmacHex(effectiveSecret, `challenge:${payload}`);
    return `${payload}.${sig}`;
  }

  function verifyChallenge(token, now = nowFn()) {
    if (typeof token !== 'string') return { ok: false, reason: 'missing' };
    const parts = token.split('.');
    if (parts.length !== 3) return { ok: false, reason: 'malformed' };
    const [tsStr, nonce, sig] = parts;
    const ts = Number(tsStr);
    if (!Number.isFinite(ts) || !nonce || !sig) return { ok: false, reason: 'malformed' };
    const expected = hmacHex(effectiveSecret, `challenge:${tsStr}.${nonce}`);
    if (!safeEqualHex(sig, expected)) return { ok: false, reason: 'forged' };
    const age = now - ts;
    if (age < 0 || age > CHALLENGE_TTL_MS) return { ok: false, reason: 'expired' };
    if (age < minFillMs) return { ok: false, reason: 'too-fast' };
    return { ok: true };
  }

  function createSession(userId, request) {
    const now = nowFn();
    for (const [hash, rec] of Object.entries(store.data.sessions)) {
      if (!rec || rec.expiresAt <= now) delete store.data.sessions[hash];
    }
    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = sha256Hex(rawToken);
    const csrfToken = crypto.randomBytes(24).toString('base64url');
    store.data.sessions[tokenHash] = {
      sessionId: crypto.randomBytes(6).toString('hex'),
      userId,
      csrfToken,
      ip: getClientIp(request),
      device: summarizeUserAgent(request.headers['user-agent']),
      createdAt: now,
      lastSeenAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };
    store.persist();
    return makeSessionCookie(rawToken, request);
  }

  function sessionPublicId(tokenHash, rec) {
    return typeof rec.sessionId === 'string' && rec.sessionId
      ? rec.sessionId
      : sha256Hex(`sid:${tokenHash}`).slice(0, 12);
  }

  function revokeUserSessions(userId, { keepTokenHash = null } = {}) {
    let removed = 0;
    for (const [hash, rec] of Object.entries(store.data.sessions)) {
      if (rec?.userId === userId && hash !== keepTokenHash) {
        delete store.data.sessions[hash];
        removed += 1;
      }
    }
    if (removed > 0) store.persist();
    return removed;
  }

  function clearLoginLockoutsForEmail(email) {
    const suffix = `|${email}`;
    for (const key of loginFailures.keys()) {
      if (key.endsWith(suffix)) loginFailures.delete(key);
    }
  }

  function readSessionUser(request) {
    const cookies = parseCookies(request.headers.cookie);
    const rawToken = cookies[COOKIE_NAME];
    if (!rawToken) return null;
    const tokenHash = sha256Hex(rawToken);
    const rec = store.data.sessions[tokenHash];
    const now = nowFn();
    if (!rec || rec.expiresAt <= now) {
      if (rec) { delete store.data.sessions[tokenHash]; store.persist(); }
      return null;
    }
    const user = Object.values(store.data.users).find(u => u.id === rec.userId);
    if (!user || !user.verified || normalizeStatus(user.status) === 'suspended') return null;
    let mutated = false;
    if (!rec.csrfToken) {
      rec.csrfToken = crypto.randomBytes(24).toString('base64url');
      mutated = true;
    }
    if (!rec.lastSeenAt || now - rec.lastSeenAt > 60_000) {
      rec.lastSeenAt = now;
      mutated = true;
    }
    if (mutated) store.persist();
    return { user, tokenHash, rec };
  }

  function lockoutStatus(key, now = nowFn()) {
    const rec = loginFailures.get(key);
    if (!rec || !rec.lockedUntil || rec.lockedUntil <= now) return 0;
    return Math.ceil((rec.lockedUntil - now) / 1000);
  }

  function recordLoginFailure(key, now = nowFn()) {
    const rec = loginFailures.get(key) || { count: 0, lockedUntil: 0 };
    rec.count += 1;
    if (rec.count >= 10) rec.lockedUntil = now + 15 * 60 * 1000;
    else if (rec.count >= 8) rec.lockedUntil = now + 5 * 60 * 1000;
    else if (rec.count >= 5) rec.lockedUntil = now + 60 * 1000;
    loginFailures.set(key, rec);
    return rec;
  }

  async function issueAndSendOtp(user, ip, purpose = 'verify') {
    const now = nowFn();
    const bucketKey = purpose === 'reset' ? 'resetOtps' : 'otps';
    if (!store.data[bucketKey] || typeof store.data[bucketKey] !== 'object') store.data[bucketKey] = {};
    const bucket = store.data[bucketKey];
    const prev = bucket[user.email];
    if (prev && now - (prev.lastSentAt || 0) < OTP_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - prev.lastSentAt)) / 1000);
      return { ok: false, status: 429, error: `Tunggu ${waitSec} detik sebelum mengirim ulang kode.` };
    }
    const sends = (prev?.sends || []).filter(t => now - t < 60 * 60 * 1000);
    if (sends.length >= OTP_MAX_SENDS_PER_HOUR) {
      audit(purpose === 'reset' ? 'reset_otp_rate_limited' : 'otp_rate_limited', { ip, email: user.email });
      return { ok: false, status: 429, error: 'Batas pengiriman kode tercapai. Coba lagi 1 jam kemudian.' };
    }
    const otp = String(crypto.randomInt(100_000, 1_000_000));
    const hmacPrefix = purpose === 'reset' ? 'reset' : 'otp';
    sends.push(now);
    bucket[user.email] = {
      hash: hmacHex(effectiveSecret, `${hmacPrefix}:${user.email}:${otp}`),
      expiresAt: now + OTP_TTL_MS,
      attempts: 0,
      lastSentAt: now,
      sends,
    };
    store.persist();

    const delivery = await sendEmailImpl({
      to: user.email,
      otp,
      name: user.name,
      purpose,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      smtpFrom,
      resendApiKey,
      logLocal,
      fetchImpl,
    });
    audit(purpose === 'reset' ? 'reset_otp_sent' : 'otp_sent', { ip, email: user.email, detail: delivery.transport });
    return {
      ok: true,
      transport: delivery.transport,
      delivered: delivery.delivered,
      resendAfterSec: Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000),
    };
  }

  async function handlePostJson(request, response, limit = BODY_LIMIT) {
    if (!hasLocalOrigin(request)) {
      audit('csrf_origin_blocked', { ip: getClientIp(request) });
      respond(response, 403, { error: 'Permintaan autentikasi ditolak karena asal tidak valid.' });
      return null;
    }
    if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
      respond(response, 415, { error: 'Permintaan harus berformat JSON.' });
      return null;
    }
    try {
      const body = await readJsonBody(request, limit);
      if (body === TOO_LARGE) {
        respond(response, 413, { error: 'Ukuran data terlalu besar.' }, { Connection: 'close' });
        return null;
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        respond(response, 400, { error: 'Format permintaan tidak valid.' });
        return null;
      }
      return body;
    } catch {
      respond(response, 400, { error: 'Format JSON tidak valid.' });
      return null;
    }
  }

  const handleAuth = async function handleAuth(pathname, request, response) {
    const ip = getClientIp(request);

    if (pathname === '/api/auth/challenge') {
      if (request.method !== 'GET') return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET' });
      return respond(response, 200, {
        challenge: issueChallenge(),
        gmailOnly: effectiveGmailOnly(),
        registrationEnabled: store.data.settings?.registrationEnabled !== false,
        maintenanceMode: Boolean(store.data.settings?.maintenanceMode),
        emailDelivery: deliveryMode,
        minPasswordLength: 8,
      });
    }

    if (pathname === '/api/auth/me') {
      if (request.method !== 'GET') return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET' });
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { authenticated: false });
      return respond(response, 200, {
        authenticated: true,
        user: publicUser(active.user),
        csrfToken: active.rec.csrfToken,
      });
    }

    if (pathname === '/api/auth/progress' && request.method === 'GET') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      return respond(response, 200, { ok: true, progress: active.user.progress || null });
    }

    if (pathname === '/api/auth/sessions') {
      if (request.method !== 'GET') return respond(response, 405, { error: 'Gunakan GET.' }, { Allow: 'GET' });
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const now = nowFn();
      const sessions = [];
      let pruned = false;
      for (const [hash, rec] of Object.entries(store.data.sessions)) {
        if (!rec || rec.expiresAt <= now) {
          delete store.data.sessions[hash];
          pruned = true;
          continue;
        }
        if (rec.userId !== active.user.id) continue;
        sessions.push({
          sessionId: sessionPublicId(hash, rec),
          device: rec.device || 'Perangkat lokal',
          createdAt: rec.createdAt || now,
          lastSeenAt: rec.lastSeenAt || rec.createdAt || now,
          expiresAt: rec.expiresAt,
          isCurrent: hash === active.tokenHash,
        });
      }
      if (pruned) store.persist();
      sessions.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || b.lastSeenAt - a.lastSeenAt);
      return respond(response, 200, {
        ok: true,
        emailVerified: Boolean(active.user.verified),
        provider: active.user.provider || 'local',
        sessions,
      });
    }

    if (request.method !== 'POST') {
      return respond(response, 405, { error: 'Gunakan POST.' }, { Allow: 'POST' });
    }

    const postLimit = pathname === '/api/auth/profile'
      ? AVATAR_BODY_LIMIT
      : pathname === '/api/auth/progress'
        ? PROGRESS_BODY_LIMIT
        : BODY_LIMIT;
    const body = await handlePostJson(request, response, postLimit);
    if (!body) return;

    if (pathname === '/api/auth/progress') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const rate = checkRate(`progress:${active.user.id}`, 30, 60 * 1000, nowFn());
      if (!rate.allowed) {
        return respond(response, 429, { error: `Sinkronisasi terlalu sering. Coba lagi dalam ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
      }
      const checked = sanitizeProgressPayload(body, {
        userId: active.user.id,
        existing: active.user.progress || null,
        nowIso: new Date(nowFn()).toISOString(),
      });
      if (!checked.ok) return respond(response, 400, { error: checked.error });
      active.user.progress = checked.progress;
      store.persist();
      audit('progress_synced', { ip, email: active.user.email, detail: `lv=${checked.progress.level},xp=${checked.progress.totalXp},reset=${body.reset === true ? 1 : 0}` });
      return respond(response, 200, { ok: true, progress: checked.progress });
    }

    if (pathname === '/api/auth/profile') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const rate = checkRate(`profile:${active.user.id}`, 20, 15 * 60 * 1000, nowFn());
      if (!rate.allowed) {
        return respond(response, 429, { error: `Terlalu banyak pembaruan. Coba lagi dalam ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
      }
      const hasName = Object.hasOwn(body, 'name');
      const hasAvatar = Object.hasOwn(body, 'avatar');
      if (!hasName && !hasAvatar) return respond(response, 400, { error: 'Tidak ada perubahan profil.' });
      if (hasName) {
        const cleanName = String(body.name ?? '').trim();
        if (cleanName.length < 2 || cleanName.length > 40) {
          return respond(response, 400, { error: 'Nama panggilan harus 2 sampai 40 karakter.' });
        }
        active.user.name = cleanName;
      }
      if (hasAvatar) {
        const avCheck = validateAvatarUpdate(body.avatar, active.user.avatar);
        if (!avCheck.ok) return respond(response, avCheck.status, { error: avCheck.error });
        active.user.avatar = avCheck.avatar;
      }
      store.persist();
      audit('profile_updated', { ip, email: active.user.email, detail: `name=${hasName ? 1 : 0},avatar=${hasAvatar ? 1 : 0}` });
      return respond(response, 200, { ok: true, user: publicUser(active.user) });
    }

    if (pathname === '/api/auth/logout') {
      const cookies = parseCookies(request.headers.cookie);
      if (cookies[COOKIE_NAME]) {
        delete store.data.sessions[sha256Hex(cookies[COOKIE_NAME])];
        store.persist();
      }
      audit('logout', { ip });
      return respond(response, 200, { ok: true }, { 'Set-Cookie': makeSessionCookie('', request, 0) });
    }

    if (pathname === '/api/auth/logout-all') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const removed = revokeUserSessions(active.user.id);
      audit('logout_all', { ip, email: active.user.email, detail: `revoked=${removed}` });
      return respond(response, 200, { ok: true, revokedCount: removed }, { 'Set-Cookie': makeSessionCookie('', request, 0) });
    }

    if (pathname === '/api/auth/delete-account') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const rate = checkRate(`delacc:${active.user.id}`, 5, 15 * 60 * 1000, nowFn());
      if (!rate.allowed) {
        return respond(response, 429, { error: `Terlalu banyak percobaan. Tunggu ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
      }
      if (String(body.confirm ?? '').trim().toUpperCase() !== 'HAPUS') {
        return respond(response, 400, { error: 'Ketik HAPUS untuk mengonfirmasi penghapusan akun permanen.' });
      }
      if (active.user.provider !== 'google') {
        const pw = String(body.password ?? '');
        if (!pw || !verifyPassword(pw, active.user.passHash)) {
          audit('account_delete_wrong_password', { ip, email: active.user.email });
          return respond(response, 403, { error: 'Kata sandi saat ini tidak sesuai.' });
        }
      }
      if (normalizeRole(active.user.role) === 'owner' && countOwners() <= 1) {
        return respond(response, 409, { error: 'Akun Owner terakhir tidak dapat dihapus sebelum menunjuk Owner pengganti.' });
      }
      const deletedEmail = active.user.email;
      const deletedId = active.user.id;
      const removed = revokeUserSessions(deletedId);
      delete store.data.users[deletedEmail];
      if (store.data.otps) delete store.data.otps[deletedEmail];
      if (store.data.resetOtps) delete store.data.resetOtps[deletedEmail];
      store.persist();
      audit('account_deleted', { ip, email: deletedEmail, detail: `revoked=${removed}` });
      return respond(response, 200, { ok: true, deleted: true }, { 'Set-Cookie': makeSessionCookie('', request, 0) });
    }

    if (pathname === '/api/auth/sessions/revoke') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const targetId = String(body.sessionId ?? '').trim();
      if (!targetId) return respond(response, 400, { error: 'ID sesi wajib diisi.' });
      const foundEntry = Object.entries(store.data.sessions).find(
        ([hash, rec]) => rec?.userId === active.user.id && sessionPublicId(hash, rec) === targetId,
      );
      if (!foundEntry) return respond(response, 404, { error: 'Sesi tidak ditemukan.' });
      const [foundHash] = foundEntry;
      const isCurrent = foundHash === active.tokenHash;
      delete store.data.sessions[foundHash];
      store.persist();
      audit('session_revoked', { ip, email: active.user.email, detail: isCurrent ? 'current' : 'other' });
      const headers = isCurrent ? { 'Set-Cookie': makeSessionCookie('', request, 0) } : {};
      return respond(response, 200, { ok: true, signedOut: isCurrent }, headers);
    }

    if (pathname === '/api/auth/change-password') {
      const active = readSessionUser(request);
      if (!active) return respond(response, 401, { error: 'Sesi tidak aktif.' });
      const rate = checkRate(`chpw:${active.user.id}`, 10, 15 * 60 * 1000, nowFn());
      if (!rate.allowed) {
        return respond(response, 429, { error: `Terlalu banyak percobaan. Tunggu ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
      }
      if (active.user.provider === 'google' || !active.user.passHash) {
        return respond(response, 400, { error: 'Ubah kata sandi hanya tersedia untuk akun email lokal.' });
      }
      const currentPassword = String(body.currentPassword ?? '');
      const newPassword = String(body.newPassword ?? '');
      if (!currentPassword || !verifyPassword(currentPassword, active.user.passHash)) {
        audit('password_change_failed', { ip, email: active.user.email });
        return respond(response, 401, { error: 'Kata sandi saat ini belum cocok.' });
      }
      if (newPassword === currentPassword) {
        return respond(response, 400, { error: 'Kata sandi baru harus berbeda dari kata sandi saat ini.' });
      }
      const pw = validatePasswordStrength(newPassword);
      if (!pw.ok) return respond(response, 400, { error: pw.error });
      active.user.passHash = hashPassword(newPassword);
      active.user.passwordUpdatedAt = new Date(nowFn()).toISOString();
      store.persist();
      const revokedOthers = revokeUserSessions(active.user.id, { keepTokenHash: active.tokenHash });
      audit('password_changed', { ip, email: active.user.email, detail: `revokedOthers=${revokedOthers}` });
      return respond(response, 200, { ok: true, revokedOthers });
    }

    // Bot honeypot trap on public auth forms
    if (typeof body.website === 'string' && body.website.trim() !== '') {
      audit('bot_honeypot_triggered', { ip, email: String(body.email || '') });
      return respond(response, 400, { error: 'Permintaan tidak dapat diproses. Silakan coba lagi.' });
    }

    if (pathname === '/api/auth/register') {
      if (store.data.settings?.maintenanceMode) {
        return respond(response, 503, { error: 'Sapa Asia sedang dalam pemeliharaan singkat. Pendaftaran dibuka kembali sebentar lagi.' });
      }
      if (store.data.settings?.registrationEnabled === false) {
        audit('register_closed_blocked', { ip });
        return respond(response, 403, { error: 'Pendaftaran akun baru sedang ditutup sementara oleh pengurus.' });
      }
      const ipLimit = checkRate(`reg-ip:${ip}`, 15, 15 * 60 * 1000, nowFn());
      if (!ipLimit.allowed) {
        audit('register_rate_limited', { ip });
        return respond(response, 429, { error: `Terlalu banyak percobaan. Coba lagi dalam ${ipLimit.retrySec} detik.` }, { 'Retry-After': String(ipLimit.retrySec) });
      }
      const ch = verifyChallenge(body.challenge);
      if (!ch.ok) {
        audit('bot_challenge_failed', { ip, email: String(body.email || ''), detail: ch.reason });
        const msg = ch.reason === 'too-fast'
          ? 'Pendaftaran terlalu cepat terdeteksi. Tunggu sebentar lalu coba lagi.'
          : 'Sesi verifikasi formulir kedaluwarsa. Muat ulang halaman lalu coba lagi.';
        return respond(response, ch.reason === 'too-fast' ? 429 : 403, { error: msg });
      }
      const name = String(body.name ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      if (name.length < 2 || name.length > 60) {
        return respond(response, 400, { error: 'Nama panggilan harus 2 sampai 60 karakter.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return respond(response, 400, { error: 'Format alamat email belum valid.' });
      }
      if (effectiveGmailOnly() && !isGmailAddress(email)) {
        return respond(response, 400, { error: 'Pendaftaran wajib menggunakan alamat Gmail aktif (@gmail.com) untuk verifikasi.' });
      }
      const pw = validatePasswordStrength(password);
      if (!pw.ok) return respond(response, 400, { error: pw.error });

      const existing = store.data.users[email];
      if (existing && existing.verified) {
        audit('register_duplicate', { ip, email });
        return respond(response, 409, { error: 'Alamat email ini sudah terdaftar dan terverifikasi. Silakan masuk.' });
      }
      const user = {
        id: existing?.id || `usr-${crypto.randomUUID().slice(0, 12)}`,
        name,
        email,
        avatar: '',
        provider: 'local',
        role: normalizeRole(existing?.role),
        status: 'active',
        passHash: hashPassword(password),
        verified: false,
        createdAt: existing?.createdAt || new Date(nowFn()).toISOString(),
      };
      store.data.users[email] = user;
      store.persist();

      let sent;
      try {
        sent = await issueAndSendOtp(user, ip);
      } catch (err) {
        audit('otp_delivery_failed', { ip, email, detail: err?.message || 'smtp-error' });
        return respond(response, 502, { error: 'Gagal mengirim kode verifikasi email. Periksa konfigurasi SMTP.' });
      }
      if (!sent.ok) return respond(response, sent.status, { error: sent.error });
      audit('register_pending_otp', { ip, email });
      return respond(response, 202, {
        ok: true,
        requiresVerification: true,
        email,
        delivery: sent.transport,
        resendAfterSec: sent.resendAfterSec,
        message: sent.delivered
          ? `Kode verifikasi 6 digit telah dikirim ke ${email}.`
          : `Mode lokal aktif: SMTP Gmail belum diisi di .env. Baca kode verifikasi 6 digit di terminal server lokal.`,
      });
    }

    if (pathname === '/api/auth/verify-email') {
      const email = String(body.email ?? '').trim().toLowerCase();
      const otp = String(body.otp ?? '').trim();
      const rate = checkRate(`otp-v:${ip}:${email}`, 12, 15 * 60 * 1000, nowFn());
      if (!rate.allowed) {
        return respond(response, 429, { error: `Terlalu banyak percobaan. Tunggu ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
      }
      if (!/^\d{6}$/.test(otp)) {
        return respond(response, 400, { error: 'Masukkan kode verifikasi 6 digit angka.' });
      }
      const user = store.data.users[email];
      const rec = store.data.otps[email];
      if (!user || !rec || rec.expiresAt <= nowFn()) {
        audit('otp_expired_or_missing', { ip, email });
        return respond(response, 400, { error: 'Kode verifikasi tidak ditemukan atau sudah kedaluwarsa. Minta kode baru.' });
      }
      if (rec.attempts >= OTP_MAX_ATTEMPTS) {
        delete store.data.otps[email];
        store.persist();
        audit('otp_max_attempts', { ip, email });
        return respond(response, 429, { error: 'Batas percobaan kode terlampaui. Silakan kirim ulang kode baru.' });
      }
      const expected = hmacHex(effectiveSecret, `otp:${email}:${otp}`);
      if (!safeEqualHex(expected, rec.hash)) {
        rec.attempts += 1;
        const left = Math.max(0, OTP_MAX_ATTEMPTS - rec.attempts);
        if (left === 0) delete store.data.otps[email];
        store.persist();
        audit('otp_invalid', { ip, email, detail: `left=${left}` });
        return respond(response, 400, { error: left ? `Kode verifikasi salah. Sisa percobaan: ${left}.` : 'Kode dibatalkan setelah 5 kali salah. Minta kode baru.' });
      }
      user.verified = true;
      user.verifiedAt = new Date(nowFn()).toISOString();
      delete store.data.otps[email];
      store.persist();
      const cookie = createSession(user.id, request);
      audit('email_verified_login', { ip, email });
      return respond(response, 200, { ok: true, user: publicUser(user) }, { 'Set-Cookie': cookie });
    }

    if (pathname === '/api/auth/resend-otp') {
      const email = String(body.email ?? '').trim().toLowerCase();
      const user = store.data.users[email];
      if (!user || user.verified) {
        // Uniform message avoids revealing account state.
        return respond(response, 200, { ok: true, message: 'Jika email menunggu verifikasi, kode baru akan dikirim.' });
      }
      try {
        const sent = await issueAndSendOtp(user, ip);
        if (!sent.ok) return respond(response, sent.status, { error: sent.error });
        return respond(response, 200, {
          ok: true,
          delivery: sent.transport,
          resendAfterSec: sent.resendAfterSec,
          message: sent.delivered
            ? `Kode verifikasi baru telah dikirim ke ${email}.`
            : 'Mode lokal aktif: kode baru dicetak di terminal server lokal.',
        });
      } catch {
        return respond(response, 502, { error: 'Gagal mengirim ulang kode verifikasi.' });
      }
    }

    if (pathname === '/api/auth/login') {
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      const ipLimit = checkRate(`login-ip:${ip}`, 20, 15 * 60 * 1000, nowFn());
      if (!ipLimit.allowed) {
        audit('login_rate_limited', { ip, email });
        return respond(response, 429, { error: `Terlalu banyak percobaan masuk. Tunggu ${ipLimit.retrySec} detik.` }, { 'Retry-After': String(ipLimit.retrySec) });
      }
      const lockKey = `${ip}|${email}`;
      const waitLock = lockoutStatus(lockKey);
      if (waitLock > 0) {
        audit('login_locked', { ip, email, detail: `wait=${waitLock}s` });
        return respond(response, 429, { error: `Akun dikunci sementara demi keamanan. Coba lagi dalam ${waitLock} detik.` }, { 'Retry-After': String(waitLock) });
      }
      if (!email || !password) {
        return respond(response, 400, { error: 'Isi email dan kata sandi terlebih dulu.' });
      }
      const user = store.data.users[email];
      if (!user || !user.passHash || !verifyPassword(password, user.passHash)) {
        const fail = recordLoginFailure(lockKey);
        audit('login_failed', { ip, email, detail: `count=${fail.count}` });
        return respond(response, 401, { error: 'Email atau kata sandi belum cocok.' });
      }
      if (normalizeStatus(user.status) === 'suspended') {
        audit('login_suspended_blocked', { ip, email });
        const reason = user.suspendedReason ? ` Alasan: ${user.suspendedReason}` : '';
        return respond(response, 403, { error: `Akun ini sedang ditangguhkan oleh pengurus.${reason}` });
      }
      if (store.data.settings?.maintenanceMode && !['owner', 'admin'].includes(normalizeRole(user.role))) {
        audit('login_maintenance_blocked', { ip, email });
        return respond(response, 503, { error: 'Sapa Asia sedang dalam pemeliharaan singkat. Hanya pengurus yang dapat masuk saat ini.' });
      }
      if (!user.verified) {
        audit('login_unverified', { ip, email });
        return respond(response, 403, {
          error: 'Email ini belum diverifikasi. Masukkan kode OTP 6 digit untuk mengaktifkan akun.',
          requiresVerification: true,
          email,
        });
      }
      if (user.totp?.enabled && user.totp.secret) {
        const totpCode = String(body.totpCode ?? '').replace(/\D+/g, '').slice(0, 6);
        if (!totpCode) {
          return respond(response, 202, {
            ok: false,
            requires2fa: true,
            email,
            message: 'Masukkan kode 6 digit dari aplikasi Authenticator Anda untuk melanjutkan.',
          });
        }
        const checked = verifyTotpCode(user.totp.secret, totpCode, {
          nowMs: nowFn(),
          lastUsedStep: Number(user.totp.lastUsedStep ?? -1),
        });
        if (!checked.ok) {
          const fail = recordLoginFailure(lockKey);
          audit('login_2fa_failed', { ip, email, detail: `count=${fail.count}` });
          return respond(response, 401, {
            error: 'Kode Authenticator 6 digit salah atau sudah terpakai.',
            requires2fa: true,
          });
        }
        user.totp.lastUsedStep = checked.step;
      }
      loginFailures.delete(lockKey);
      user.lastLoginAt = new Date(nowFn()).toISOString();
      store.persist();
      const cookie = createSession(user.id, request);
      audit('login_success', { ip, email, detail: `role=${normalizeRole(user.role)}${user.totp?.enabled ? ',2fa=1' : ''}` });
      return respond(response, 200, { ok: true, user: publicUser(user) }, { 'Set-Cookie': cookie });
    }

    if (pathname === '/api/auth/forgot-password') {
      const ipLimit = checkRate(`forgot-ip:${ip}`, 10, 15 * 60 * 1000, nowFn());
      if (!ipLimit.allowed) {
        audit('forgot_rate_limited', { ip });
        return respond(response, 429, { error: `Terlalu banyak permintaan. Coba lagi dalam ${ipLimit.retrySec} detik.` }, { 'Retry-After': String(ipLimit.retrySec) });
      }
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return respond(response, 400, { error: 'Format alamat email belum valid.' });
      }
      const emailLimit = checkRate(`forgot-email:${email}`, 5, 60 * 60 * 1000, nowFn());
      if (!emailLimit.allowed) {
        return respond(response, 429, { error: 'Batas permintaan kode reset tercapai. Coba lagi 1 jam kemudian.' }, { 'Retry-After': String(emailLimit.retrySec) });
      }
      const user = store.data.users[email];
      // Uniform response across existing, missing, and Google-only accounts prevents user enumeration.
      const uniformBody = {
        ok: true,
        emailDelivery: deliveryMode,
        resendAfterSec: Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000),
        message: deliveryMode === 'local-terminal'
          ? 'Jika akun email lokal tersebut terdaftar, kode reset 6 digit dicetak di terminal server lokal.'
          : 'Jika alamat email tersebut terdaftar sebagai akun lokal, kode reset 6 digit telah dikirim ke kotak masuk.',
      };
      if (user && user.verified && user.provider !== 'google') {
        try {
          const sent = await issueAndSendOtp(user, ip, 'reset');
          if (!sent.ok) {
            audit('reset_otp_skipped', { ip, email, detail: `status=${sent.status}` });
          }
        } catch (err) {
          audit('reset_otp_delivery_failed', { ip, email, detail: err?.message || 'smtp-error' });
          return respond(response, 502, { error: 'Gagal mengirim kode reset kata sandi. Periksa konfigurasi email.' });
        }
      } else {
        audit('forgot_ignored_non_local', { ip, email });
      }
      return respond(response, 200, uniformBody);
    }

    if (pathname === '/api/auth/reset-password') {
      const ipLimit = checkRate(`reset-ip:${ip}`, 15, 15 * 60 * 1000, nowFn());
      if (!ipLimit.allowed) {
        return respond(response, 429, { error: `Terlalu banyak percobaan. Tunggu ${ipLimit.retrySec} detik.` }, { 'Retry-After': String(ipLimit.retrySec) });
      }
      const email = String(body.email ?? '').trim().toLowerCase();
      const otp = String(body.otp ?? '').trim();
      const newPassword = String(body.newPassword ?? '');
      const rate = checkRate(`reset-v:${ip}:${email}`, 10, 15 * 60 * 1000, nowFn());
      if (!rate.allowed) {
        return respond(response, 429, { error: `Terlalu banyak percobaan. Tunggu ${rate.retrySec} detik.` }, { 'Retry-After': String(rate.retrySec) });
      }
      if (!/^\d{6}$/.test(otp)) {
        return respond(response, 400, { error: 'Masukkan kode reset 6 digit angka.' });
      }
      const pw = validatePasswordStrength(newPassword);
      if (!pw.ok) return respond(response, 400, { error: pw.error });
      const user = store.data.users[email];
      const bucket = store.data.resetOtps || {};
      const rec = bucket[email];
      if (!user || !user.verified || user.provider === 'google' || !rec || rec.expiresAt <= nowFn()) {
        audit('reset_otp_expired_or_missing', { ip, email });
        return respond(response, 400, { error: 'Kode reset tidak ditemukan atau sudah kedaluwarsa. Minta kode baru.' });
      }
      if (rec.attempts >= OTP_MAX_ATTEMPTS) {
        delete bucket[email];
        store.persist();
        audit('reset_otp_max_attempts', { ip, email });
        return respond(response, 429, { error: 'Batas percobaan kode terlampaui. Silakan minta kode reset baru.' });
      }
      const expected = hmacHex(effectiveSecret, `reset:${email}:${otp}`);
      if (!safeEqualHex(expected, rec.hash)) {
        rec.attempts += 1;
        const left = Math.max(0, OTP_MAX_ATTEMPTS - rec.attempts);
        if (left === 0) delete bucket[email];
        store.persist();
        audit('reset_otp_invalid', { ip, email, detail: `left=${left}` });
        return respond(response, 400, { error: left ? `Kode reset salah. Sisa percobaan: ${left}.` : 'Kode dibatalkan setelah 5 kali salah. Minta kode baru.' });
      }
      user.passHash = hashPassword(newPassword);
      user.passwordUpdatedAt = new Date(nowFn()).toISOString();
      delete bucket[email];
      store.persist();
      const revoked = revokeUserSessions(user.id);
      clearLoginLockoutsForEmail(email);
      audit('password_reset_success', { ip, email, detail: `revoked=${revoked}` });
      return respond(response, 200, { ok: true, revokedSessions: revoked, message: 'Kata sandi diperbarui dan semua sesi lama dicabut. Silakan masuk dengan kata sandi baru.' });
    }

    if (pathname === '/api/auth/google') {
      const credential = String(body.credential ?? '').trim();
      if (!credential || !googleClientId) {
        return respond(response, 400, { error: 'Google Sign-In belum dikonfigurasi di server.' });
      }
      try {
        const verifyRes = await fetchImpl(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        });
        if (!verifyRes.ok) {
          audit('google_token_rejected', { ip });
          return respond(response, 401, { error: 'Token Google tidak valid atau kedaluwarsa.' });
        }
        const info = await verifyRes.json();
        const email = String(info.email || '').trim().toLowerCase();
        const nowSec = Math.floor(nowFn() / 1000);
        if (info.aud !== googleClientId || info.email_verified !== 'true' || Number(info.exp) <= nowSec || !email) {
          audit('google_claims_rejected', { ip, email });
          return respond(response, 401, { error: 'Klaim keamanan akun Google tidak valid.' });
        }
        let user = store.data.users[email];
        if (!user) {
          if (store.data.settings?.maintenanceMode) {
            return respond(response, 503, { error: 'Sapa Asia sedang dalam pemeliharaan singkat.' });
          }
          if (store.data.settings?.registrationEnabled === false) {
            return respond(response, 403, { error: 'Pendaftaran akun baru sedang ditutup sementara oleh pengurus.' });
          }
          user = {
            id: `google-${String(info.sub || crypto.randomUUID().slice(0, 12))}`,
            name: String(info.name || email.split('@')[0]).slice(0, 60),
            email,
            avatar: typeof info.picture === 'string' ? info.picture : '',
            provider: 'google',
            role: 'user',
            status: 'active',
            googleSub: String(info.sub || ''),
            verified: true,
            createdAt: new Date(nowFn()).toISOString(),
          };
          store.data.users[email] = user;
        } else {
          if (normalizeStatus(user.status) === 'suspended') {
            audit('google_login_suspended', { ip, email });
            return respond(response, 403, { error: 'Akun ini sedang ditangguhkan oleh pengurus.' });
          }
          if (store.data.settings?.maintenanceMode && !['owner', 'admin'].includes(normalizeRole(user.role))) {
            return respond(response, 503, { error: 'Sapa Asia sedang dalam pemeliharaan singkat.' });
          }
          user.verified = true;
          user.avatar = typeof info.picture === 'string' ? info.picture : (user.avatar || '');
          user.googleSub = String(info.sub || user.googleSub || '');
        }
        user.lastLoginAt = new Date(nowFn()).toISOString();
        store.persist();
        const cookie = createSession(user.id, request);
        audit('google_login_success', { ip, email, detail: `role=${normalizeRole(user.role)}` });
        return respond(response, 200, { ok: true, user: publicUser(user) }, { 'Set-Cookie': cookie });
      } catch {
        return respond(response, 502, { error: 'Tidak dapat memverifikasi token Google saat ini.' });
      }
    }

    return respond(response, 404, { error: 'Endpoint autentikasi tidak ditemukan.' });
  };

  handleAuth.ctx = {
    store,
    audit,
    checkRate,
    hasLocalOrigin,
    getClientIp,
    readJsonBody,
    readSessionUser,
    createSession,
    revokeUserSessions,
    sessionPublicId,
    publicUser,
    countOwners,
    effectiveGmailOnly,
    clearLoginLockoutsForEmail,
    getActiveLockouts: () => {
      const now = nowFn();
      const out = [];
      for (const [key, rec] of loginFailures.entries()) {
        if (!rec?.lockedUntil || rec.lockedUntil <= now) continue;
        const [lockIp, lockEmail] = key.split('|');
        out.push({
          key,
          ip: lockIp || '',
          emailMasked: lockEmail ? maskEmail(lockEmail) : '',
          email: lockEmail || '',
          attempts: rec.count || 0,
          remainingSec: Math.ceil((rec.lockedUntil - now) / 1000),
          lockedUntil: new Date(rec.lockedUntil).toISOString(),
        });
      }
      return out;
    },
    unlockKey: key => {
      if (loginFailures.delete(key)) return 1;
      let count = 0;
      const needle = String(key || '').trim().toLowerCase();
      for (const k of [...loginFailures.keys()]) {
        if (k === needle || k.endsWith(`|${needle}`)) { loginFailures.delete(k); count += 1; }
      }
      return count;
    },
    verifySetupKey: candidate => {
      if (!activeSetupKey || typeof candidate !== 'string') return false;
      const a = Buffer.from(candidate.trim(), 'utf8');
      const b = Buffer.from(activeSetupKey, 'utf8');
      return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
    },
    getSetupStatus: () => ({
      needsSetup: countOwners() === 0 && Boolean(activeSetupKey),
      ownerCount: countOwners(),
      hasSetupKeyFile: Boolean(setupKeyFile && existsSync(setupKeyFile)),
    }),
    getSetupKeyForTest: () => activeSetupKey,
    sealSetup: clearSetupKeyFile,
    getAuditLogPath: () => auditLogPath,
    getDeliveryMode: () => deliveryMode,
    getGoogleConfigured: () => Boolean(googleClientId),
    nowFn,
  };

  return handleAuth;
}
