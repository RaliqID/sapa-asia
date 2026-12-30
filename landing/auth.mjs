import { GOOGLE_CLIENT_ID } from './auth-config.mjs';

const USERS_KEY = 'sapa-asia.users.v1';
const LEGACY_SESSION_KEY = 'sapa-asia.session.v1';
const LEGACY_DEMO_SESSION_KEY = 'sapa-asia.demo-session.v2';
const SESSION_KEY = 'sapa-asia.session.v2';
const EXPEDITION_PREFIX = 'sapa-asia.expedition.user.';
const GOOGLE_GSI_SRC = 'https://accounts.google.com/gsi/client';

const BUILTIN_PASS_HASH = '657e167609254fdd75ef92914cb5e509bae89bce8d506a04f0a586ffe742b7c9';
const BUILTIN_PASS_FALLBACK_HASH = '8d8920da';

export const DUMMY_ACCOUNTS = [
  {
    id: 'dummy-raka',
    name: 'Raka Pratama',
    email: 'raka@sapaasia.id',
    passHash: BUILTIN_PASS_HASH,
    fallbackHash: BUILTIN_PASS_FALLBACK_HASH,
    role: 'Penjelajah Pemula',
  },
  {
    id: 'dummy-sinta',
    name: 'Sinta Kirana',
    email: 'sinta@sapaasia.id',
    passHash: BUILTIN_PASS_HASH,
    fallbackHash: BUILTIN_PASS_FALLBACK_HASH,
    role: 'Penjelajah Asia',
  },
  {
    id: 'sample-raka',
    name: 'Nara Kartika',
    email: 'nara@sapaasia.id',
    passHash: BUILTIN_PASS_HASH,
    fallbackHash: BUILTIN_PASS_FALLBACK_HASH,
    role: 'Akun Uji Bawaan',
  },
];

let googleScriptPromise = null;

let lastStorageError = null;

function readJsonFrom(storage, key, fallback) {
  if (!storage) return fallback;
  let parsed = fallback;
  try {
    const raw = storage.getItem(key);
    if (raw) parsed = JSON.parse(raw);
  } catch (error) {
    lastStorageError = error;
    if (typeof console !== 'undefined' && typeof console.warn === 'function') {
      console.warn(`Gagal membaca penyimpanan lokal (${key}):`, error);
    }
  }
  return parsed;
}

export function getLastStorageError() {
  return lastStorageError;
}

function readStorage(key, fallback) {
  return readJsonFrom(typeof localStorage !== 'undefined' ? localStorage : null, key, fallback);
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore restricted storage errors.
  }
}

async function hashSecret(secret) {
  const text = 'sapa-asia::' + String(secret);
  if (globalThis.crypto?.subtle && globalThis.TextEncoder) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return (hash >>> 0).toString(16);
}

export function safeNextUrl(raw, fallback = '/dashboard') {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\') || /[\u0000-\u001f\u007f]/.test(trimmed)) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function evaluatePasswordStrength(password) {
  const pass = String(password ?? '');
  let score = 0;
  if (pass.length >= 8) score += 1;
  if (/[a-zA-Z]/.test(pass) && /\d/.test(pass)) score += 1;
  if (pass.length >= 12 || /[^a-zA-Z0-9]/.test(pass)) score += 1;
  const common = new Set(['12345678', '123456789', 'password', 'password123', 'qwerty123', 'admin123', 'sapaasia123']);
  if (common.has(pass.toLowerCase())) return { score: 0, label: 'Terlalu umum', ok: false };
  const ok = pass.length >= 8 && /[a-zA-Z]/.test(pass) && /\d/.test(pass);
  return { score, label: !ok ? 'Lemah' : (score >= 3 ? 'Kuat' : 'Cukup'), ok };
}

let activeCsrfToken = '';

export function getSessionCsrfToken() {
  return activeCsrfToken;
}

export function syncLocalSessionFromServer(user, csrfToken = '') {
  if (!user || typeof user.id !== 'string' || typeof user.email !== 'string') return null;
  if (typeof csrfToken === 'string' && csrfToken) activeCsrfToken = csrfToken;
  const session = {
    id: user.id,
    name: String(user.name || user.email.split('@')[0]),
    email: user.email,
    avatar: String(user.avatar || ''),
    provider: user.provider || 'local',
    emailVerified: Boolean(user.emailVerified),
    role: user.role || 'user',
    status: user.status || 'active',
  };
  writeStorage(SESSION_KEY, session);
  return session;
}

async function postAuthJson(path, payload) {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  } catch {
    return { status: 0, ok: false, networkError: true, data: { error: 'Tidak dapat menghubungi server autentikasi.' } };
  }
}

export async function fetchAuthChallenge() {
  try {
    const res = await fetch('/api/auth/challenge', { credentials: 'same-origin', cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function serverRegister(payload) {
  return postAuthJson('/api/auth/register', payload);
}

export async function serverVerifyEmail(payload) {
  const res = await postAuthJson('/api/auth/verify-email', payload);
  if (res.ok && res.data?.user) syncLocalSessionFromServer(res.data.user);
  return res;
}

export async function serverResendOtp(payload) {
  return postAuthJson('/api/auth/resend-otp', payload);
}

export async function serverLogin(payload) {
  const res = await postAuthJson('/api/auth/login', payload);
  if (res.ok && res.data?.user) syncLocalSessionFromServer(res.data.user);
  return res;
}

export async function serverGoogleLogin(credential) {
  const res = await postAuthJson('/api/auth/google', { credential });
  if (res.ok && res.data?.user) syncLocalSessionFromServer(res.data.user);
  return res;
}

export async function serverForgotPassword(payload) {
  return postAuthJson('/api/auth/forgot-password', payload);
}

export async function serverResetPassword(payload) {
  return postAuthJson('/api/auth/reset-password', payload);
}

export async function serverChangePassword(payload) {
  return postAuthJson('/api/auth/change-password', payload);
}

export async function serverListSessions() {
  try {
    const res = await fetch('/api/auth/sessions', { credentials: 'same-origin', cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  } catch {
    return { status: 0, ok: false, networkError: true, data: { error: 'Tidak dapat memuat daftar sesi.' } };
  }
}

export async function serverRevokeSession(sessionId) {
  return postAuthJson('/api/auth/sessions/revoke', { sessionId });
}

export async function serverLogoutAll() {
  const res = await postAuthJson('/api/auth/logout-all', {});
  if (res.ok) logout();
  return res;
}

export async function serverDeleteAccount({ confirm, password = '' } = {}) {
  const activeUser = getCurrentUser();
  const res = await postAuthJson('/api/auth/delete-account', { confirm, password });
  if (res.ok) {
    const uid = activeUser?.id;
    if (uid && typeof localStorage !== 'undefined') {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key && key.startsWith('sapa-asia.') && key.endsWith(`.${uid}`)) toRemove.push(key);
      }
      for (const key of toRemove) localStorage.removeItem(key);
    }
    logout();
  }
  return res;
}

export async function serverVerifySession() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 404) return { supported: false, authenticated: Boolean(getCurrentUser()), user: getCurrentUser() };
    if (!res.ok) {
      removeStorage(SESSION_KEY);
      return { supported: true, authenticated: false, user: null };
    }
    const data = await res.json();
    if (data?.authenticated && data?.user) {
      const user = syncLocalSessionFromServer(data.user, data.csrfToken || '');
      return { supported: true, authenticated: true, user, csrfToken: data.csrfToken || '' };
    }
    removeStorage(SESSION_KEY);
    return { supported: true, authenticated: false, user: null };
  } catch {
    return { supported: false, authenticated: Boolean(getCurrentUser()), user: getCurrentUser() };
  }
}

export async function serverLogout() {
  await postAuthJson('/api/auth/logout', {});
  logout();
}

export function isValidGoogleClientId(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return /^[a-zA-Z0-9._-]+\.apps\.googleusercontent\.com$/.test(trimmed);
}

export function getGoogleClientId() {
  if (typeof document !== 'undefined') {
    const meta = document.querySelector('meta[name="google-client-id"]')?.getAttribute('content')?.trim() ?? '';
    if (isValidGoogleClientId(meta)) return meta;
  }
  const configured = String(GOOGLE_CLIENT_ID ?? '').trim();
  return isValidGoogleClientId(configured) ? configured : '';
}

export function decodeGoogleJwt(credential) {
  if (typeof credential !== 'string') return null;
  const parts = credential.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = globalThis.atob(padded);
    const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    const json = new TextDecoder('utf-8').decode(bytes);
    const payload = JSON.parse(json);
    if (!payload || typeof payload !== 'object') return null;
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
    if (payload.exp && Number(payload.exp) <= Math.floor(Date.now() / 1000)) return null;
    if (payload.email_verified === false) return null;
    return {
      sub: payload.sub.trim(),
      email: payload.email.trim().toLowerCase(),
      name: String(payload.name || payload.given_name || payload.email.split('@')[0]).trim(),
      picture: typeof payload.picture === 'string' ? payload.picture.trim() : '',
      emailVerified: Boolean(payload.email_verified),
      exp: Number(payload.exp) || 0,
    };
  } catch {
    return null;
  }
}

export function loadGoogleIdentityScript() {
  if (typeof document === 'undefined') return Promise.reject(new Error('No document available'));
  if (globalThis.google?.accounts?.id) return Promise.resolve(globalThis.google);
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GOOGLE_GSI_SRC}"]`);
    const script = existing || document.createElement('script');
    const timer = setTimeout(() => {
      googleScriptPromise = null;
      reject(new Error('Google Sign-In terlalu lama merespons. Periksa koneksi internetmu.'));
    }, 10000);

    const onLoad = () => {
      clearTimeout(timer);
      if (globalThis.google?.accounts?.id) {
        resolve(globalThis.google);
      } else {
        googleScriptPromise = null;
        reject(new Error('Layanan Google Sign-In tidak tersedia saat ini.'));
      }
    };
    const onError = () => {
      clearTimeout(timer);
      googleScriptPromise = null;
      reject(new Error('Gagal memuat layanan Google Sign-In. Periksa koneksi internetmu.'));
    };

    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });
    if (!existing) {
      script.src = GOOGLE_GSI_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });
  return googleScriptPromise;
}

function removeSessionStorage(key) {
  try {
    if (typeof sessionStorage === 'undefined') removeStorage(key);
    else sessionStorage.removeItem(key);
  } catch {
    // Ignore storage cleanup errors.
  }
}

export function getCurrentUser() {
  removeStorage(LEGACY_SESSION_KEY);
  removeSessionStorage(LEGACY_DEMO_SESSION_KEY);
  const session = readStorage(SESSION_KEY, null);
  if (!session || typeof session.id !== 'string' || typeof session.name !== 'string') return null;
  if (session.demo || session.provider === 'demo') {
    removeStorage(SESSION_KEY);
    return null;
  }
  return {
    id: session.id,
    name: session.name,
    email: session.email || '',
    avatar: session.avatar || '',
    provider: session.provider || 'local',
  };
}

export async function register({ name, email, password }) {
  const cleanName = String(name ?? '').trim();
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanPass = String(password ?? '');

  if (cleanName.length < 2) {
    return { ok: false, error: 'Masukkan nama panggilan minimal 2 karakter.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Format alamat email belum valid.' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: 'Kata sandi minimal 6 karakter.' };
  }

  const users = readStorage(USERS_KEY, []);
  if (users.some(user => user.email === cleanEmail) || DUMMY_ACCOUNTS.some(acc => acc.email === cleanEmail)) {
    return { ok: false, error: 'Email ini sudah terdaftar. Silakan masuk di halaman Masuk.' };
  }

  const user = {
    id: 'usr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
    name: cleanName,
    email: cleanEmail,
    avatar: '',
    provider: 'local',
    passHash: await hashSecret(cleanPass),
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  writeStorage(USERS_KEY, users);

  const session = {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: '',
    provider: 'local',
  };
  writeStorage(SESSION_KEY, session);
  return { ok: true, user: session };
}

export async function login({ email, password }) {
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanPass = String(password ?? '');

  if (!cleanEmail || !cleanPass) {
    return { ok: false, error: 'Isi email dan kata sandi terlebih dulu.' };
  }

  const users = readStorage(USERS_KEY, []);
  let found = users.find(user => user.email === cleanEmail);
  const dummySeed = DUMMY_ACCOUNTS.find(acc => acc.email === cleanEmail);
  if (!found && dummySeed) {
    const candidateHash = await hashSecret(cleanPass);
    if (candidateHash !== dummySeed.passHash && candidateHash !== dummySeed.fallbackHash) {
      return { ok: false, error: 'Kata sandi belum cocok. Coba periksa kembali.' };
    }
    found = {
      id: dummySeed.id,
      name: dummySeed.name,
      email: dummySeed.email,
      avatar: '',
      provider: 'local',
      passHash: candidateHash,
      createdAt: new Date().toISOString(),
    };
    users.push(found);
    writeStorage(USERS_KEY, users);
  }
  if (!found) {
    return { ok: false, error: 'Akun belum ditemukan. Periksa emailmu, daftar akun baru, atau masuk dengan Google.' };
  }
  if (found.provider === 'google' && !found.passHash) {
    return { ok: false, error: 'Akun ini terdaftar lewat Google. Klik tombol Lanjutkan dengan Google di bawah.' };
  }
  const passHash = await hashSecret(cleanPass);
  if (found.passHash !== passHash) {
    return { ok: false, error: 'Kata sandi belum cocok. Coba periksa kembali.' };
  }

  const session = {
    id: found.id,
    name: found.name,
    email: found.email,
    avatar: found.avatar || '',
    provider: found.provider || 'local',
  };
  writeStorage(SESSION_KEY, session);
  return { ok: true, user: session };
}

export function loginWithGoogleCredential(credential) {
  const payload = decodeGoogleJwt(credential);
  if (!payload || !payload.sub || !payload.email) {
    return { ok: false, error: 'Token masuk Google tidak valid. Silakan coba lagi.' };
  }

  const users = readStorage(USERS_KEY, []);
  let account = users.find(user => user.googleSub === payload.sub || user.email === payload.email);
  if (account) {
    account.name = payload.name || account.name;
    account.email = payload.email;
    account.googleSub = payload.sub;
    account.avatar = payload.picture || account.avatar || '';
    account.provider = 'google';
  } else {
    account = {
      id: 'google-' + payload.sub,
      googleSub: payload.sub,
      name: payload.name,
      email: payload.email,
      avatar: payload.picture,
      provider: 'google',
      createdAt: new Date().toISOString(),
    };
    users.push(account);
  }
  writeStorage(USERS_KEY, users);

  const session = {
    id: account.id,
    name: account.name,
    email: account.email,
    avatar: account.avatar || '',
    provider: 'google',
  };
  writeStorage(SESSION_KEY, session);
  return { ok: true, user: session };
}

export function logout() {
  removeStorage(SESSION_KEY);
  removeStorage(LEGACY_SESSION_KEY);
  removeSessionStorage(LEGACY_DEMO_SESSION_KEY);
  try {
    globalThis.google?.accounts?.id?.disableAutoSelect?.();
  } catch {
    // Ignore Google SDK teardown errors when offline.
  }
}

export function loadUserExpedition(userId, countryIds) {
  const storageKey = EXPEDITION_PREFIX + (userId || 'guest');
  const saved = readStorage(storageKey, {}) || {};
  const result = {};
  for (const id of countryIds) {
    const entry = saved[id] || {};
    result[id] = {
      journal: Boolean(entry.journal),
      training: Boolean(entry.training),
      dialogue: Boolean(entry.dialogue),
      mission: Boolean(entry.mission),
      missionStep: entry.mission ? 2 : Math.max(0, Math.min(2, Number(entry.missionStep) || 0)),
      stamped: Boolean(entry.stamped),
    };
  }
  return result;
}

export function saveUserExpedition(userId, state) {
  const storageKey = EXPEDITION_PREFIX + (userId || 'guest');
  writeStorage(storageKey, state);
}

export function isSafeAvatarUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  const val = raw.trim();
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val) && val.length <= 160_000) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' && /(?:^|\.)googleusercontent\.com$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

export async function serverUpdateProfile(payload = {}) {
  const res = await postAuthJson('/api/auth/profile', payload);
  if (res.ok && res.data?.user) {
    return { ...res, user: syncLocalSessionFromServer(res.data.user) };
  }
  return res;
}

export async function serverLoadProgress() {
  try {
    const res = await fetch('/api/auth/progress', { credentials: 'same-origin', cache: 'no-store' });
    if (res.status === 404) return { ok: false, supported: false, progress: null };
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, supported: true, status: res.status, progress: null };
    return { ok: true, supported: true, progress: data?.progress || null };
  } catch {
    return { ok: false, supported: false, networkError: true, progress: null };
  }
}

export async function serverSyncProgress(payload = {}) {
  const res = await postAuthJson('/api/auth/progress', payload);
  if (!res.ok) return res;
  return { ...res, progress: res.data?.progress || null };
}

export function updateCurrentUserProfile({ name, avatar } = {}) {
  const current = getCurrentUser();
  if (!current) return { ok: false, error: 'Sesi akun tidak ditemukan.' };
  const updated = { ...current };
  if (name !== undefined) {
    const cleanName = String(name ?? '').trim();
    if (cleanName.length < 2 || cleanName.length > 40) {
      return { ok: false, error: 'Nama panggilan harus 2 sampai 40 karakter.' };
    }
    updated.name = cleanName;
  }
  if (avatar !== undefined) {
    if (avatar === '') updated.avatar = '';
    else if (isSafeAvatarUrl(avatar)) updated.avatar = avatar;
    else return { ok: false, error: 'Format foto profil tidak valid.' };
  }
  writeStorage(SESSION_KEY, updated);
  const users = readStorage(USERS_KEY, []);
  const idx = users.findIndex(u => u.id === current.id || u.email === current.email);
  if (idx >= 0) {
    users[idx] = { ...users[idx], name: updated.name, avatar: updated.avatar || '' };
    writeStorage(USERS_KEY, users);
  }
  return { ok: true, user: updated };
}

export async function changeLocalPassword({ currentPassword, newPassword } = {}) {
  const current = getCurrentUser();
  if (!current || current.provider === 'google') {
    return { ok: false, error: 'Ubah kata sandi hanya tersedia untuk akun email lokal.' };
  }
  const oldPass = String(currentPassword ?? '');
  const nextPass = String(newPassword ?? '');
  if (!oldPass) return { ok: false, error: 'Masukkan kata sandi saat ini terlebih dulu.' };
  if (nextPass.length < 6) return { ok: false, error: 'Kata sandi baru minimal 6 karakter.' };

  const users = readStorage(USERS_KEY, []);
  const idx = users.findIndex(u => u.id === current.id || u.email === current.email);
  if (idx < 0) return { ok: false, error: 'Data akun lokal tidak ditemukan.' };

  const oldHash = await hashSecret(oldPass);
  if (users[idx].passHash && users[idx].passHash !== oldHash) {
    return { ok: false, error: 'Kata sandi saat ini belum cocok.' };
  }
  users[idx] = { ...users[idx], passHash: await hashSecret(nextPass) };
  writeStorage(USERS_KEY, users);
  return { ok: true };
}
