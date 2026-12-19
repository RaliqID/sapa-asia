import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeGoogleJwt,
  getCurrentUser,
  isValidGoogleClientId,
  login,
  loginDemo,
  loginWithGoogleCredential,
  logout,
  register,
  safeNextUrl,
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

  // Local registration + demo login still work seamlessly
  const reg = await register({ name: 'Sinta', email: 'sinta@contoh.id', password: 'password123' });
  assert.equal(reg.ok, true);
  assert.equal(getCurrentUser()?.provider, 'local');

  // Built-in sample account works out of the box with email + password
  logout();
  const sampleWrong = await login({ email: 'nara@sapaasia.id', password: 'salah' });
  assert.equal(sampleWrong.ok, false);
  const sampleOk = await login({ email: 'nara@sapaasia.id', password: 'sapaasia123' });
  assert.equal(sampleOk.ok, true);
  assert.equal(getCurrentUser()?.email, 'nara@sapaasia.id');
  assert.equal(getCurrentUser()?.demo, false);

  const demo = loginDemo();
  assert.equal(demo.ok, true);
  assert.equal(getCurrentUser()?.demo, true);
});
