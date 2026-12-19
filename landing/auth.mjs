import { GOOGLE_CLIENT_ID } from './auth-config.mjs';

const USERS_KEY = 'sapa-asia.users.v1';
const LEGACY_SESSION_KEY = 'sapa-asia.session.v1';
const SESSION_KEY = 'sapa-asia.session.v2';
const DEMO_SESSION_KEY = 'sapa-asia.demo-session.v2';
const EXPEDITION_PREFIX = 'sapa-asia.expedition.user.';
const GOOGLE_GSI_SRC = 'https://accounts.google.com/gsi/client';

const DEMO_USER = {
  id: 'demo-explorer',
  name: 'Penjelajah Demo',
  email: 'demo@sapaasia.id',
  avatar: '',
  provider: 'demo',
  demo: true,
};

const SAMPLE_ACCOUNT = {
  id: 'sample-raka',
  name: 'Raka Pratama',
  email: 'nara@sapaasia.id',
  password: 'sapaasia123',
};

let googleScriptPromise = null;

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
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
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;
  return trimmed;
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

function readSessionStorage(key, fallback) {
  try {
    if (typeof sessionStorage === 'undefined') return readStorage(key, fallback);
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeSessionStorage(key, value) {
  try {
    if (typeof sessionStorage === 'undefined') return writeStorage(key, value);
    sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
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
  const session = readStorage(SESSION_KEY, null) ?? readSessionStorage(DEMO_SESSION_KEY, null);
  if (!session || typeof session.id !== 'string' || typeof session.name !== 'string') return null;
  return {
    id: session.id,
    name: session.name,
    email: session.email || '',
    avatar: session.avatar || '',
    provider: session.provider || (session.demo ? 'demo' : 'local'),
    demo: Boolean(session.demo),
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
  if (users.some(user => user.email === cleanEmail) || cleanEmail === DEMO_USER.email || cleanEmail === SAMPLE_ACCOUNT.email) {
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
    demo: false,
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
  if (cleanEmail === DEMO_USER.email) {
    return loginDemo();
  }

  const users = readStorage(USERS_KEY, []);
  let found = users.find(user => user.email === cleanEmail);
  if (!found && cleanEmail === SAMPLE_ACCOUNT.email) {
    if (cleanPass !== SAMPLE_ACCOUNT.password) {
      return { ok: false, error: 'Kata sandi belum cocok. Coba periksa kembali.' };
    }
    found = {
      id: SAMPLE_ACCOUNT.id,
      name: SAMPLE_ACCOUNT.name,
      email: SAMPLE_ACCOUNT.email,
      avatar: '',
      provider: 'local',
      passHash: await hashSecret(SAMPLE_ACCOUNT.password),
      createdAt: new Date().toISOString(),
    };
    users.push(found);
    writeStorage(USERS_KEY, users);
  }
  if (!found) {
    return { ok: false, error: 'Akun belum ditemukan. Daftar dulu, pakai Google, atau coba Akun Demo.' };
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
    demo: false,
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
    demo: false,
  };
  writeStorage(SESSION_KEY, session);
  return { ok: true, user: session };
}

export function loginDemo() {
  removeStorage(SESSION_KEY);
  removeStorage(LEGACY_SESSION_KEY);
  writeSessionStorage(DEMO_SESSION_KEY, DEMO_USER);
  return { ok: true, user: { ...DEMO_USER } };
}

export function logout() {
  removeStorage(SESSION_KEY);
  removeStorage(LEGACY_SESSION_KEY);
  removeSessionStorage(DEMO_SESSION_KEY);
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

export function updateCurrentUserProfile({ name } = {}) {
  const current = getCurrentUser();
  if (!current) return { ok: false, error: 'Sesi akun tidak ditemukan.' };
  const cleanName = String(name ?? '').trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Nama panggilan minimal 2 karakter.' };
  }
  const updated = { ...current, name: cleanName };
  if (current.demo) {
    writeSessionStorage(DEMO_SESSION_KEY, updated);
  } else {
    writeStorage(SESSION_KEY, updated);
    const users = readStorage(USERS_KEY, []);
    const idx = users.findIndex(u => u.id === current.id || u.email === current.email);
    if (idx >= 0) {
      users[idx] = { ...users[idx], name: cleanName };
      writeStorage(USERS_KEY, users);
    }
  }
  return { ok: true, user: updated };
}

export async function changeLocalPassword({ currentPassword, newPassword } = {}) {
  const current = getCurrentUser();
  if (!current || current.demo || current.provider === 'google') {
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
