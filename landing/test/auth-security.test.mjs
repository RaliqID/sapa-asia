import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createAuthHandler, validatePasswordStrength } from '../auth-api.mjs';
import { decodeGoogleJwt, safeNextUrl } from '../auth.mjs';
import { detectEmailDelivery, normalizeSmtpPass, sendVerificationEmail, sendViaResend } from '../smtp-client.mjs';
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

    // 17. Advance past lockout, log in from two devices, verify sessions listing & IDOR revoke guard
    clock += 16 * 60 * 1000;
    const devA = await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'RakaPass2026' }, { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/130.0' });
    assert.equal(devA.status, 200);
    const sidA = (devA.headers.get('set-cookie') || '').split(';', 1)[0];

    const devB = await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'RakaPass2026' }, { 'User-Agent': 'Mozilla/5.0 (iPhone) Safari/605.1' });
    assert.equal(devB.status, 200);
    const sidB = (devB.headers.get('set-cookie') || '').split(';', 1)[0];

    assert.equal((await fetch(`${origin}/api/auth/sessions`)).status, 401);
    const sessListRes = await fetch(`${origin}/api/auth/sessions`, { headers: { Cookie: sidA } });
    assert.equal(sessListRes.status, 200);
    const sessList = await sessListRes.json();
    assert.equal(sessList.sessions.length, 2);
    assert.equal(sessList.sessions[0].isCurrent, true);
    assert.equal(sessList.sessions[0].device, 'Chrome · Windows');
    assert.equal(sessList.sessions[1].device, 'Safari · iOS');
    assert.equal(JSON.stringify(sessList).includes(sidA.split('=')[1]), false, 'raw cookie token must never leak');
    const otherSessionId = sessList.sessions[1].sessionId;

    // Second verified user cannot revoke Raka's session (IDOR guard)
    const ch2 = await (await fetch(`${origin}/api/auth/challenge`)).json();
    clock += 2000;
    await postJson(origin, '/api/auth/register', { name: 'Sinta', email: 'sinta@gmail.com', password: 'SintaPass2026', challenge: ch2.challenge, website: '' });
    const sintaOtp = capturedOtps[capturedOtps.length - 1].otp;
    const sintaVer = await postJson(origin, '/api/auth/verify-email', { email: 'sinta@gmail.com', otp: sintaOtp });
    const sidSinta = (sintaVer.headers.get('set-cookie') || '').split(';', 1)[0];
    const idorAttempt = await postJson(origin, '/api/auth/sessions/revoke', { sessionId: otherSessionId }, { Cookie: sidSinta });
    assert.equal(idorAttempt.status, 404);

    // 18. change-password keeps caller session active and revokes other devices
    assert.equal((await postJson(origin, '/api/auth/change-password', { currentPassword: 'Wrong', newPassword: 'RakaNew2027' }, { Cookie: sidA })).status, 401);
    const chPw = await postJson(origin, '/api/auth/change-password', { currentPassword: 'RakaPass2026', newPassword: 'RakaNew2027' }, { Cookie: sidA });
    assert.equal(chPw.status, 200);
    assert.equal((await chPw.json()).revokedOthers, 1);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sidA } })).status, 200);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sidB } })).status, 401);

    // 19. forgot-password enforces uniform response (zero enumeration) & reset-password revokes ALL sessions
    const forgotMissing = await postJson(origin, '/api/auth/forgot-password', { email: 'ghost@gmail.com', website: '' });
    const forgotReal = await postJson(origin, '/api/auth/forgot-password', { email: 'raka@gmail.com', website: '' });
    assert.equal(forgotMissing.status, 200);
    assert.equal(forgotReal.status, 200);
    assert.equal((await forgotMissing.json()).message, (await forgotReal.json()).message);
    const resetOtp = capturedOtps[capturedOtps.length - 1].otp;
    assert.match(resetOtp, /^\d{6}$/);

    // Wrong OTP fails; valid OTP succeeds, revokes sidA, rejects replay
    assert.equal((await postJson(origin, '/api/auth/reset-password', { email: 'raka@gmail.com', otp: resetOtp === '000000' ? '111111' : '000000', newPassword: 'RakaReset2028' })).status, 400);
    const resetOk = await postJson(origin, '/api/auth/reset-password', { email: 'raka@gmail.com', otp: resetOtp, newPassword: 'RakaReset2028' });
    assert.equal(resetOk.status, 200);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sidA } })).status, 401);
    assert.equal((await postJson(origin, '/api/auth/reset-password', { email: 'raka@gmail.com', otp: resetOtp, newPassword: 'RakaAgain2029' })).status, 400);
    assert.equal((await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'RakaNew2027' })).status, 401);
    const postResetLogin = await postJson(origin, '/api/auth/login', { email: 'raka@gmail.com', password: 'RakaReset2028' });
    assert.equal(postResetLogin.status, 200);

    // 20. logout-all clears remaining sessions
    const sidFinal = (postResetLogin.headers.get('set-cookie') || '').split(';', 1)[0];
    const loAll = await postJson(origin, '/api/auth/logout-all', {}, { Cookie: sidFinal });
    assert.equal(loAll.status, 200);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sidFinal } })).status, 401);

    const storeAfter = readFileSync(storePath, 'utf8');
    const auditAfter = readFileSync(auditLogPath, 'utf8');
    assert.equal(storeAfter.includes('RakaReset2028'), false);
    assert.equal(storeAfter.includes(resetOtp), false);
    assert.equal(auditAfter.includes('RakaReset2028'), false);
    assert.equal(auditAfter.includes(resetOtp), false);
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

test('smtp-client normalizes Gmail App Password spaces, prioritizes SMTP, and sanitizes Resend errors', async () => {
  assert.equal(normalizeSmtpPass('smtp.gmail.com', 'abcd efgh ijkl mnop'), 'abcdefghijklmnop');
  assert.equal(normalizeSmtpPass('smtp.custom.org', 'keep space'), 'keep space');
  assert.equal(detectEmailDelivery({ smtpUser: 'a@gmail.com', smtpPass: 'x', resendApiKey: 'r' }), 'smtp');
  assert.equal(detectEmailDelivery({ smtpUser: '', smtpPass: '', resendApiKey: 'r' }), 'resend');
  assert.equal(detectEmailDelivery({ smtpUser: '', smtpPass: '', resendApiKey: '' }), 'local-terminal');

  const localLogs = [];
  const verifyRes = await sendVerificationEmail({ to: 'uji@gmail.com', otp: '123456', name: 'Uji', purpose: 'verify', logLocal: m => localLogs.push(m) });
  const resetRes = await sendVerificationEmail({ to: 'uji@gmail.com', otp: '654321', name: 'Uji', purpose: 'reset', logLocal: m => localLogs.push(m) });
  assert.equal(verifyRes.transport, 'local-terminal');
  assert.equal(resetRes.transport, 'local-terminal');
  assert.match(localLogs[0], /OTP/);
  assert.match(localLogs[1], /reset/);

  const calls = [];
  const resendOk = await sendViaResend({
    apiKey: 'test-key',
    to: 'uji@gmail.com',
    subject: 'Tes',
    text: 'Halo',
    async fetchImpl(url, opts) {
      calls.push({ url, opts });
      return new Response('{}', { status: 200 });
    },
  });
  assert.deepEqual(resendOk, { delivered: true, transport: 'resend' });
  assert.equal(calls[0].opts.redirect, 'error');
  assert.equal(calls[0].opts.headers.Authorization, 'Bearer test-key');

  await assert.rejects(
    () => sendViaResend({ apiKey: 'test-key', to: 'uji@gmail.com', subject: 'Tes', text: 'Halo', fetchImpl: async () => new Response('secret leak', { status: 500 }) }),
    /Resend HTTP 500/,
  );
});

test('POST /api/auth/profile enforces session, PNG/JPEG/WebP magic bytes, size limits, and clear', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sapa-auth-profile-'));
  const storePath = join(dir, 'auth-store.json');
  const auditLogPath = join(dir, 'audit.log');
  let clock = Date.now();
  const capturedOtps = [];

  const handler = createAuthHandler({
    storePath,
    auditLogPath,
    sessionSecret: 'profile-test-secret-hmac-32bytes!',
    gmailOnly: true,
    minFillMs: 500,
    nowFn: () => clock,
    async sendEmailImpl({ to, otp }) {
      capturedOtps.push({ to, otp });
      return { delivered: true, transport: 'smtp' };
    },
  });

  const server = createServer(async (req, res) => {
    await handler(req.url?.split('?', 1)[0], req, res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Unauthenticated blocked
    assert.equal((await postJson(origin, '/api/auth/profile', { name: 'Anon' })).status, 401);

    // 2. Register & verify a user
    const ch = await (await fetch(`${origin}/api/auth/challenge`)).json();
    clock += 1000;
    await postJson(origin, '/api/auth/register', { name: 'Nadia', email: 'nadia@gmail.com', password: 'NadiaPass2026', challenge: ch.challenge, website: '' });
    const otp = capturedOtps[0].otp;
    const ver = await postJson(origin, '/api/auth/verify-email', { email: 'nadia@gmail.com', otp });
    const sid = (ver.headers.get('set-cookie') || '').split(';', 1)[0];

    // 3. Valid 1x1 PNG + display name update succeeds and persists in /api/auth/me
    const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const okRes = await postJson(origin, '/api/auth/profile', { name: 'Nadia Asia', avatar: tinyPng }, { Cookie: sid });
    assert.equal(okRes.status, 200);
    const me1 = await (await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sid } })).json();
    assert.equal(me1.user.name, 'Nadia Asia');
    assert.equal(me1.user.avatar, tinyPng);

    // 4. Reject SVG, spoofed magic bytes, remote URL, invalid name
    const svgRes = await postJson(origin, '/api/auth/profile', { avatar: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }, { Cookie: sid });
    assert.equal(svgRes.status, 400);
    const spoofRes = await postJson(origin, '/api/auth/profile', { avatar: `data:image/png;base64,${Buffer.from('not-a-png').toString('base64')}` }, { Cookie: sid });
    assert.equal(spoofRes.status, 400);
    const urlRes = await postJson(origin, '/api/auth/profile', { avatar: 'https://evil.example/a.png' }, { Cookie: sid });
    assert.equal(urlRes.status, 400);
    const badName = await postJson(origin, '/api/auth/profile', { name: 'A' }, { Cookie: sid });
    assert.equal(badName.status, 400);

    // 5. Oversized avatar rejected (413)
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const bigPng = `data:image/png;base64,${Buffer.concat([pngHeader, Buffer.alloc(125_000, 1)]).toString('base64')}`;
    const bigRes = await postJson(origin, '/api/auth/profile', { avatar: bigPng }, { Cookie: sid });
    assert.equal(bigRes.status, 413);

    // 6. Empty string clears avatar cleanly
    const clearRes = await postJson(origin, '/api/auth/profile', { avatar: '' }, { Cookie: sid });
    assert.equal(clearRes.status, 200);
    const me2 = await (await fetch(`${origin}/api/auth/me`, { headers: { Cookie: sid } })).json();
    assert.equal(me2.user.avatar, '');
  } finally {
    await new Promise((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
    rmSync(dir, { recursive: true, force: true });
  }
});

test('GET/POST /api/auth/progress persists unified XP server-side, clamps cheats, isolates users, and supports reset', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sapa-auth-prog-'));
  const storePath = join(dir, 'auth-store.json');
  const auditLogPath = join(dir, 'audit.log');
  let clock = Date.now();
  const otps = [];

  const handler = createAuthHandler({
    storePath,
    auditLogPath,
    sessionSecret: 'progress-test-secret-hmac-32bytes!',
    gmailOnly: true,
    minFillMs: 100,
    nowFn: () => clock,
    async sendEmailImpl({ to, otp }) { otps.push({ to, otp }); return { delivered: true, transport: 'smtp' }; },
  });
  const server = createServer(async (req, res) => { await handler(req.url?.split('?', 1)[0], req, res); });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  try {
    assert.equal((await fetch(`${origin}/api/auth/progress`)).status, 401);
    assert.equal((await postJson(origin, '/api/auth/progress', { sources: { atlasXp: 10 } })).status, 401);

    const registerAndVerify = async (name, email) => {
      const ch = await (await fetch(`${origin}/api/auth/challenge`)).json();
      clock += 200;
      await postJson(origin, '/api/auth/register', { name, email, password: 'StrongPass2026', challenge: ch.challenge, website: '' });
      const ver = await postJson(origin, '/api/auth/verify-email', { email, otp: otps[otps.length - 1].otp });
      const data = await ver.json();
      return { user: data.user, sid: (ver.headers.get('set-cookie') || '').split(';', 1)[0] };
    };

    const alice = await registerAndVerify('Alice', 'alice@gmail.com');
    const bob = await registerAndVerify('Bob', 'bob@gmail.com');

    // Server computes level & clamps spoofed values + strips unsafe keys/data:image/
    const sync1 = await postJson(origin, '/api/auth/progress', {
      level: 99,
      sources: { atlasXp: 120, languageXp: 90, questXp: 999_999, srsXp: -50, minigameXp: 40 },
      learningEntries: {
        [`sapa-asia.journal-notes.v1.${alice.user.id}`]: '{"2026-12-28":"Catatan Aman"}',
        [`sapa-asia.journal-notes.v1.${bob.user.id}`]: '{"hack":"bob"}',
        'sapa-asia.session.v2': '{"steal":true}',
        [`sapa-asia.coach-advice.v1.${alice.user.id}`]: 'data:image/png;base64,AAAA',
      },
    }, { Cookie: alice.sid });
    assert.equal(sync1.status, 200);
    const p1 = (await sync1.json()).progress;
    assert.equal(p1.sources.questXp, 9600, 'questXp must be clamped to cap');
    assert.equal(p1.sources.srsXp, 0, 'negative XP must clamp to 0');
    assert.equal(p1.totalXp, 120 + 90 + 9600 + 0 + 40);
    assert.notEqual(p1.level, 99, 'server must never trust client-supplied level');
    assert.equal(Object.keys(p1.learningEntries).length, 1);

    // Monotonic merge prevents accidental lower overwrite
    const syncLower = await postJson(origin, '/api/auth/progress', { sources: { atlasXp: 10, languageXp: 0, questXp: 0 } }, { Cookie: alice.sid });
    assert.equal(syncLower.status, 200);
    assert.equal((await syncLower.json()).progress.sources.atlasXp, 120);

    // Bob cannot see Alice's progress
    const bobGet = await (await fetch(`${origin}/api/auth/progress`, { headers: { Cookie: bob.sid } })).json();
    assert.equal(bobGet.progress, null);

    // Explicit reset wipes progress cleanly
    const resetRes = await postJson(origin, '/api/auth/progress', { reset: true }, { Cookie: alice.sid });
    assert.equal(resetRes.status, 200);
    assert.equal((await resetRes.json()).progress.totalXp, 0);

    // Self-serve delete account requires exact HAPUS + valid password, revokes session & prevents re-login
    assert.equal((await postJson(origin, '/api/auth/delete-account', { confirm: 'HAPUS', password: 'StrongPass2026' })).status, 401);
    assert.equal((await postJson(origin, '/api/auth/delete-account', { confirm: 'YA', password: 'StrongPass2026' }, { Cookie: alice.sid })).status, 400);
    assert.equal((await postJson(origin, '/api/auth/delete-account', { confirm: 'HAPUS', password: 'WrongPassword1!' }, { Cookie: alice.sid })).status, 403);
    const delOk = await postJson(origin, '/api/auth/delete-account', { confirm: 'HAPUS', password: 'StrongPass2026' }, { Cookie: alice.sid });
    assert.equal(delOk.status, 200);
    assert.equal((await delOk.json()).deleted, true);
    assert.equal((await fetch(`${origin}/api/auth/me`, { headers: { Cookie: alice.sid } })).status, 401);
    assert.equal((await postJson(origin, '/api/auth/login', { email: 'alice@gmail.com', password: 'StrongPass2026' })).status, 401);
  } finally {
    await new Promise((resolve, reject) => server.close(err => (err ? reject(err) : resolve())));
    rmSync(dir, { recursive: true, force: true });
  }
});
