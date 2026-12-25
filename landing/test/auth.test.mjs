import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DUMMY_ACCOUNTS,
  changeLocalPassword,
  decodeGoogleJwt,
  getCurrentUser,
  isValidGoogleClientId,
  login,
  loginWithGoogleCredential,
  logout,
  register,
  safeNextUrl,
  updateCurrentUserProfile,
} from '../auth.mjs';

function makeMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, value) { store.set(key, String(value)); },
    removeItem(key) { store.delete(key); },
    clear() { store.clear(); },
  };
}

function makeFakeJwt(payload) {
  const encode = obj => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  return `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

test('Google Identity Services JWT decoding, validation, and account login', async () => {
  globalThis.localStorage = makeMemoryStorage();

  assert.equal(isValidGoogleClientId('1234567890-abc_xyz.apps.googleusercontent.com'), true);
  assert.equal(isValidGoogleClientId(''), false);
  assert.equal(isValidGoogleClientId('not-a-google-id'), false);

  assert.equal(safeNextUrl('/dashboard?negara=IDN'), '/dashboard?negara=IDN');
  assert.equal(safeNextUrl('https://evil.example'), '/dashboard');
  assert.equal(safeNextUrl('//evil.example'), '/dashboard');

  // Decode UTF-8 name cleanly from Google ID token
  const jwt = makeFakeJwt({
    sub: '108294810294',
    email: 'Raka.Pratama@gmail.com',
    name: 'Raka Pratama · 東京',
    picture: 'https://lh3.googleusercontent.com/a/example-photo',
    email_verified: true,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });

  const decoded = decodeGoogleJwt(jwt);
  assert.equal(decoded?.sub, '108294810294');
  assert.equal(decoded?.email, 'raka.pratama@gmail.com');
  assert.equal(decoded?.name, 'Raka Pratama · 東京');
  assert.equal(decoded?.picture, 'https://lh3.googleusercontent.com/a/example-photo');

  const gLogin = loginWithGoogleCredential(jwt);
  assert.equal(gLogin.ok, true);
  assert.equal(gLogin.user.provider, 'google');
  assert.equal(gLogin.user.id, 'google-108294810294');
  assert.equal(getCurrentUser()?.avatar, 'https://lh3.googleusercontent.com/a/example-photo');

  // Attempting password login on a Google-only account returns helpful Indonesian guidance
  logout();
  assert.equal(getCurrentUser(), null);
  const wrongLogin = await login({ email: 'raka.pratama@gmail.com', password: 'secret' });
  assert.equal(wrongLogin.ok, false);
  assert.match(wrongLogin.error, /Google/);

  // Local registration works cleanly
  const reg = await register({ name: 'Bima', email: 'bima@contoh.id', password: 'password123' });
  assert.equal(reg.ok, true);
  assert.equal(getCurrentUser()?.provider, 'local');

  // Built-in dummy accounts work out of the box with email + password (no demo bypass)
  assert.ok(DUMMY_ACCOUNTS.length >= 2);
  logout();
  const wrongDummy = await login({ email: 'raka@sapaasia.id', password: 'salah' });
  assert.equal(wrongDummy.ok, false);

  const rakaOk = await login({ email: 'raka@sapaasia.id', password: 'sapaasia123' });
  assert.equal(rakaOk.ok, true);
  assert.equal(getCurrentUser()?.email, 'raka@sapaasia.id');
  assert.equal(getCurrentUser()?.provider, 'local');

  const rename = updateCurrentUserProfile({ name: 'Raka Nusantara' });
  assert.equal(rename.ok, true);
  assert.equal(getCurrentUser()?.name, 'Raka Nusantara');

  const passChange = await changeLocalPassword({ currentPassword: 'sapaasia123', newPassword: 'barupassword1' });
  assert.equal(passChange.ok, true);

  logout();
  const sintaOk = await login({ email: 'sinta@sapaasia.id', password: 'sapaasia123' });
  assert.equal(sintaOk.ok, true);
  assert.equal(getCurrentUser()?.name, 'Sinta Kirana');
});
