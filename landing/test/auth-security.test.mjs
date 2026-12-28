import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createAuthHandler, validatePasswordStrength } from '../auth-api.mjs';
import { decodeGoogleJwt, safeNextUrl } from '../auth.mjs';
import { startPreviewServer } from '../preview.mjs';

function postJson(origin, path, payload, headers = {}) {
  return fetch(new URL(path, origin), {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
}

test('password policy, safeNextUrl and decodeGoogleJwt enforce strict guards', () => {
  assert.equal(validatePasswordStrength('123456').ok, false);
  assert.equal(validatePasswordStrength('abcdefgh').ok, false);
  assert.equal(validatePasswordStrength('12345678').ok, false);
  assert.equal(validatePasswordStrength('password123').ok, false);
  assert.equal(validatePasswordStrength('SapaAsia2026').ok, true);

  assert.equal(safeNextUrl('/dashboard?tab=atlas'), '/dashboard?tab=atlas');
  assert.equal(safeNextUrl('//evil.example/steal'), '/dashboard');
  assert.equal(safeNextUrl('/\\evil.example'), '/dashboard');
  assert.equal(safeNextUrl('/dashboard\r\nSet-Cookie: evil=1'), '/dashboard');
  assert.equal(safeNextUrl('javascript:alert(1)'), '/dashboard');

  const encode = obj => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
  const expiredJwt = `${encode({ alg: 'RS256' })}.${encode({ sub: '1', email: 'a@gmail.com', email_verified: true, exp: 1000 })}.sig`;
  assert.equal(decodeGoogleJwt(expiredJwt), null);

  const unverifiedJwt = `${encode({ alg: 'RS256' })}.${encode({ sub: '1', email: 'a@gmail.com', email_verified: false, exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
  assert.equal(decodeGoogleJwt(unverifiedJwt), null);
});

test('server auth enforces bot shield, Gmail OTP, lockout, HttpOnly sessions & audit log hygiene', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sapa-auth-sec-'));
  const storePath = join(dir, 'auth-store.json');
  const auditLogPath = join(dir, 'audit.log');
  let clock = Date.now();
  const capturedOtps = [];

  const handler = createAuthHandler({
    storePath,
    auditLogPath,
    sessionSecret: 'test-secret-key-for-hmac-32bytes!',
    gmailOnly: true,
    minFillMs: 1200,
    nowFn: () => clock,
    async sendEmailImpl({ to, otp }) {
      capturedOtps.push({ to, otp });
      return { delivered: true, transport: 'smtp' };
    },
  });

  const server = createServer(async (req, res) => {
    const pathname = req.url?.split('?', 1)[0];
    await handler(pathname, req, res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. CSRF cross-origin blocked
    const csrf = await postJson(origin, '/api/auth/login', { email: 'x@gmail.com', password: 'abc' }, { Origin: 'https://attacker.example' });
    assert.equal(csrf.status, 403);

    // 2. Get real timing challenge
    const chRes = await (await fetch(`${origin}/api/auth/challenge`)).json();
    assert.equal(chRes.gmailOnly, true);
    assert.equal(chRes.minPasswordLength, 8);

    // 3. Honeypot bot blocked
    const honey = await postJson(origin, '/api/auth/register', {
      name: 'Bot', email: 'bot@gmail.com', password: 'StrongPass1', challenge: chRes.challenge, website: 'http://spam.example',
    });
    assert.equal(honey.status, 400);

    // 4. Too-fast bot submission blocked (< 1.2s)
    const fast = await postJson(origin, '/api/auth/register', {
      name: 'FastBot', email: 'fast@gmail.com', password: 'StrongPass1', challenge: chRes.challenge, website: '',
    });
    assert.equal(fast.status, 429);

    // 5. Forged challenge blocked
    clock += 2000;
    const forged = await postJson(origin, '/api/auth/register', {
      name: 'Fake', email: 'fake@gmail.com', password: 'StrongPass1', challenge: '123.abc.deadbeef', website: '',
    });
    assert.equal(forged.status, 403);

    // 6. Non-Gmail rejected when gmailOnly=true
    const nonGmail = await postJson(origin, '/api/auth/register', {
      name: 'User', email: 'user@yahoo.com', password: 'StrongPass1', challenge: chRes.challenge, website: '',
    });
    assert.equal(nonGmail.status, 400);
    assert.match((await nonGmail.json()).error, /Gmail/i);

    // 7. Weak password rejected
    const weakPw = await postJson(origin, '/api/auth/register', {
      name: 'User', email: 'raka@gmail.com', password: 'password123', challenge: chRes.challenge, website: '',
    });
    assert.equal(weakPw.status, 400);

    // 8. Valid registration creates pending unverified account & sends 6-digit OTP
    const okReg = await postJson(origin, '/api/auth/register', {
      name: 'Raka', email: 'raka@gmail.com', password: 'RakaPass2026', challenge: chRes.challenge, website: '',
    });
    assert.equal(okReg.status, 202);
    const regJson = await okReg.json();
    assert.equal(regJson.requiresVerification, true);
    assert.equal(regJson.otp, undefined, 'OTP must never be leaked in HTTP response');
    assert.equal(capturedOtps.length, 1);
    const otp = capturedOtps[0].otp;
    assert.match(otp, /^\d{6}$/);

    // 9. Cannot log in before verifying Gmail OTP
    const unvLogin = await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'RakaPass2026' });
    assert.equal(unvLogin.status, 403);

    // 10. Wrong OTP rejected
    const badOtp = await postJson(origin, '/api/auth/verify-email', { email: 'raka@gmail.com', otp: otp === '000000' ? '111111' : '000000' });
    assert.equal(badOtp.status, 400);

    // 11. Valid OTP verifies account & issues HttpOnly SameSite=Lax session cookie
    const okOtp = await postJson(origin, '/api/auth/verify-email', { email: 'raka@gmail.com', otp });
    assert.equal(okOtp.status, 200);
    const setCookie = okOtp.headers.get('set-cookie') || '';
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    const sidPair = setCookie.split(';', 1)[0];

    // 12. Replay of consumed OTP fails
    const replay = await postJson(origin, '/api/auth/verify-email', { email: 'raka@gmail.com', otp });
    assert.equal(replay.status, 400);

    // 13. /api/auth/me validates cookie strictly
    assert.equal((await fetch(`${origin}/api/auth/me`)).status, 401);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: 'sapa_sid=forged-token' } })).status, 401);
    const me = await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sidPair } });
    assert.equal(me.status, 200);
    const meJson = await me.json();
    assert.equal(meJson.authenticated, true);
    assert.equal(meJson.user.emailVerified, true);

    // 14. Logout invalidates session server-side
    const lo = await postJson(origin, '/api/auth/logout', {}, { Cookie: sidPair });
    assert.equal(lo.status, 200);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sidPair } })).status, 401);

    // 15. Brute-force lockout + uniform error (zero user enumeration)
    const missingUser = await postJson(origin, '/api/auth/login', { email: 'nobody@gmail.com', password: 'WrongPassword1' });
    const wrongPass = await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'WrongPassword1' });
    assert.equal(missingUser.status, 401);
    assert.equal(wrongPass.status, 401);
    assert.equal((await missingUser.json()).error, (await wrongPass.json()).error);
    for (let i = 0; i < 4; i += 1) {
      await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'WrongPassword1' });
    }
    const locked = await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'RakaPass2026' });
    assert.equal(locked.status, 429);
    assert.ok(Number(locked.headers.get('retry-after')) > 0);

    // 16. Verify store & audit log contain NO plaintext passwords, raw OTPs, or raw tokens
    assert.equal(existsSync(storePath), true);
    assert.equal(existsSync(auditLogPath), true);
    const storeText = readFileSync(storePath, 'utf8');
    const auditText = readFileSync(auditLogPath, 'utf8');
    assert.equal(storeText.includes('RakaPass2026'), false);
    assert.equal(storeText.includes(otp), false);
    assert.equal(auditText.includes('RakaPass2026'), false);
    assert.equal(auditText.includes(otp), false);
    assert.equal(auditText.includes('raka@gmail.com'), false, 'audit email must be masked');
    assert.match(auditText, /r\*\*\*@gmail\.com/);
  } finally {
    await new Promise((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
    rmSync(dir, { recursive: true, force: true });
  }
});

test('preview server sets OWASP security headers and keeps auth server modules private', async () => {
  const preview = await startPreviewServer({ tokenRouterKey: '' });
  const origin = new URL(preview.url).origin;
  try {
    const res = await fetch(`${origin}/masuk`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin-allow-popups');
    assert.match(res.headers.get('content-security-policy') || '', /object-src 'none'/);
    assert.equal((await fetch(`${origin}/landing/auth-api.mjs`)).status, 404);
    assert.equal((await fetch(`${origin}/landing/smtp-client.mjs`)).status, 404);
  } finally {
    await preview.close();
  }
});
