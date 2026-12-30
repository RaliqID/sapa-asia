import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { startPreviewServer } from '../preview.mjs';

function cookieHeader(response) {
  const raw = response.headers.get('set-cookie') || '';
  return raw.split(';', 1)[0];
}

function postJson(origin, path, payload, headers = {}) {
  return fetch(new URL(path, origin), {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
  });
}

async function registerVerifiedUser(origin, otps, advanceClock, { name, email, password }) {
  const ch = await (await fetch(`${origin}/api/auth/challenge`)).json();
  advanceClock(2000);
  const reg = await postJson(origin, '/api/auth/register', {
    name, email, password, challenge: ch.challenge, website: '',
  });
  assert.equal(reg.status, 202, `register failed for ${email}`);
  const otp = otps.findLast(item => item.to === email)?.otp;
  assert.ok(otp, `missing OTP for ${email}`);
  const ver = await postJson(origin, '/api/auth/verify-email', { email, otp });
  assert.equal(ver.status, 200, `verify-otp failed for ${email}`);
  const body = await ver.json();
  const cookie = cookieHeader(ver);
  const me = await (await fetch(`${origin}/api/auth/me`, { headers: { Cookie: cookie } })).json();
  return { user: body.user, cookie, csrfToken: me.csrfToken };
}

test('admin routes enforce strict CSP, private module isolation, and robots disallow', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sapa-adm-hdr-'));
  const srv = await startPreviewServer({
    port: 0,
    authOptions: {
      storePath: join(dir, 'auth-store.json'),
      auditLogPath: join(dir, 'audit.log'),
      logLocal: () => {},
    },
  });
  const origin = new URL(srv.url).origin;
  try {
    const priv = await fetch(`${origin}/landing/admin-api.mjs`);
    assert.equal(priv.status, 404);

    const adminPage = await fetch(`${origin}/admin`);
    assert.equal(adminPage.status, 200);
    const csp = adminPage.headers.get('content-security-policy') || '';
    assert.match(csp, /object-src 'none'/);
    assert.match(csp, /frame-ancestors 'none'/);
    assert.match(csp, /form-action 'self'/);
    assert.equal(csp.includes('unsafe-eval'), false);
    assert.equal(adminPage.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.equal(adminPage.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.equal(adminPage.headers.get('x-permitted-cross-domain-policies'), 'none');

    const robots = await (await fetch(`${origin}/robots.txt`)).text();
    assert.match(robots, /Disallow:\s*\/admin/);

    const unauth = await fetch(`${origin}/api/admin/overview`);
    assert.equal(unauth.status, 401);
  } finally {
    await srv.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('owner bootstrap, RBAC hierarchy, CSRF, suspension, maintenance, banner & CSV sanitization', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sapa-adm-e2e-'));
  const storePath = join(dir, 'auth-store.json');
  const auditLogPath = join(dir, 'audit.log');
  const keyFilePath = join(dir, 'owner-setup.key');
  let clock = Date.now();
  const otps = [];

  const srv = await startPreviewServer({
    port: 0,
    authOptions: {
      storePath,
      auditLogPath,
      gmailOnly: true,
      minFillMs: 1200,
      nowFn: () => clock,
      logLocal: () => {},
      async sendEmailImpl({ to, otp }) {
        otps.push({ to, otp });
        return { delivered: true, transport: 'smtp' };
      },
    },
  });
  const origin = new URL(srv.url).origin;

  try {
    // 1. First-run bootstrap status & setup key file
    const st0 = await (await fetch(`${origin}/api/admin/bootstrap-status`)).json();
    assert.equal(st0.needsSetup, true);
    assert.equal(st0.ownerCount, 0);
    assert.equal(existsSync(keyFilePath), true);
    const setupKey = readFileSync(keyFilePath, 'utf8').trim();
    assert.match(setupKey, /^SAPA-[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}-[A-F0-9]{6}$/);

    // Wrong setup key -> 403
    const badKey = await postJson(origin, '/api/admin/bootstrap', {
      setupKey: 'SAPA-000000-000000-000000-000000',
      name: 'Owner', email: 'owner@gmail.com', password: 'SapaOwner#2026!',
    });
    assert.equal(badKey.status, 403);

    // Weak password -> 400
    const weakPw = await postJson(origin, '/api/admin/bootstrap', {
      setupKey, name: 'Owner', email: 'owner@gmail.com', password: 'weakpassword1',
    });
    assert.equal(weakPw.status, 400);

    // Valid bootstrap -> 201, seals setup & deletes key file
    const bootRes = await postJson(origin, '/api/admin/bootstrap', {
      setupKey, name: 'Raliq Owner', email: 'owner@gmail.com', password: 'SapaOwner#2026!',
    });
    assert.equal(bootRes.status, 201);
    const ownerCookie = cookieHeader(bootRes);
    const bootJson = await bootRes.json();
    assert.equal(bootJson.user.role, 'owner');
    assert.ok(bootJson.csrfToken);
    const ownerCsrf = bootJson.csrfToken;
    const ownerId = bootJson.user.id;
    assert.equal(existsSync(keyFilePath), false);

    // Second bootstrap attempt permanently blocked -> 403
    const sealed = await postJson(origin, '/api/admin/bootstrap', {
      setupKey, name: 'Second', email: 'other@gmail.com', password: 'SapaOwner#2026!',
    });
    assert.equal(sealed.status, 403);

    // 2. Register standard explorer & verify RBAC denial + audit entry
    const explorer = await registerVerifiedUser(origin, otps, ms => { clock += ms; }, {
      name: 'Nadia Explorer', email: 'nadia@gmail.com', password: 'ExplorerPass2026',
    });
    const denied = await fetch(`${origin}/api/admin/overview`, { headers: { Cookie: explorer.cookie } });
    assert.equal(denied.status, 403);

    // 3. CSRF token required for Owner mutations
    const noCsrf = await postJson(origin, `/api/admin/users/${explorer.user.id}/status`, { status: 'suspended' }, {
      Cookie: ownerCookie,
    });
    assert.equal(noCsrf.status, 403);

    // 4. Owner suspends explorer -> active session immediately invalidated & re-login blocked
    const susp = await postJson(origin, `/api/admin/users/${explorer.user.id}/status`, {
      status: 'suspended', reason: 'Pelanggaran uji',
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(susp.status, 200);
    const expMeAfterSusp = await fetch(`${origin}/api/auth/me`, { headers: { Cookie: explorer.cookie } });
    assert.equal(expMeAfterSusp.status, 401);
    const expLoginBlocked = await postJson(origin, '/api/auth/login', {
      email: 'nadia@gmail.com', password: 'ExplorerPass2026',
    });
    assert.equal(expLoginBlocked.status, 403);

    // 5. Reactivate & promote explorer to admin, test Admin privilege boundaries
    const react = await postJson(origin, `/api/admin/users/${explorer.user.id}/status`, {
      status: 'active',
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(react.status, 200);
    const prom = await postJson(origin, `/api/admin/users/${explorer.user.id}/role`, {
      role: 'admin',
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(prom.status, 200);

    const adminLogin = await postJson(origin, '/api/auth/login', {
      email: 'nadia@gmail.com', password: 'ExplorerPass2026',
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = cookieHeader(adminLogin);
    const adminMe = await (await fetch(`${origin}/api/auth/me`, { headers: { Cookie: adminCookie } })).json();
    assert.equal(adminMe.user.role, 'admin');

    // Admin can view overview & publish announcement
    const admOv = await fetch(`${origin}/api/admin/overview`, { headers: { Cookie: adminCookie } });
    assert.equal(admOv.status, 200);
    const admAnn = await postJson(origin, '/api/admin/settings', {
      announcement: { enabled: true, tone: 'event', textId: 'Halo Asia', textEn: 'Hello Asia' },
    }, { Cookie: adminCookie, 'X-CSRF-Token': adminMe.csrfToken });
    assert.equal(admAnn.status, 200);

    // Admin CANNOT modify Owner, change roles, toggle maintenance, or panic revoke
    const admTouchOwner = await postJson(origin, `/api/admin/users/${ownerId}/status`, {
      status: 'suspended',
    }, { Cookie: adminCookie, 'X-CSRF-Token': adminMe.csrfToken });
    assert.equal(admTouchOwner.status, 403);

    const admRole = await postJson(origin, `/api/admin/users/${explorer.user.id}/role`, {
      role: 'owner',
    }, { Cookie: adminCookie, 'X-CSRF-Token': adminMe.csrfToken });
    assert.equal(admRole.status, 403);

    const admMaint = await postJson(origin, '/api/admin/settings', {
      maintenanceMode: true,
    }, { Cookie: adminCookie, 'X-CSRF-Token': adminMe.csrfToken });
    assert.equal(admMaint.status, 403);

    const admPanic = await postJson(origin, '/api/admin/sessions/revoke', {
      panic: true,
    }, { Cookie: adminCookie, 'X-CSRF-Token': adminMe.csrfToken });
    assert.equal(admPanic.status, 403);

    // Last Owner cannot demote or delete self
    const selfDemote = await postJson(origin, `/api/admin/users/${ownerId}/role`, {
      role: 'admin',
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(selfDemote.status, 409);

    // 6. Owner enables maintenance mode -> standard user blocked 503, Owner still allowed 200, /api/site-banner reflects both
    const guest = await registerVerifiedUser(origin, otps, ms => { clock += ms; }, {
      name: 'Budi Guest', email: 'budi@gmail.com', password: 'GuestPass2026',
    });
    const setMaint = await postJson(origin, '/api/admin/settings', {
      maintenanceMode: true,
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(setMaint.status, 200);

    const banner = await (await fetch(`${origin}/api/site-banner`)).json();
    assert.equal(banner.maintenanceMode, true);
    assert.equal(banner.announcement.enabled, true);
    assert.equal(banner.announcement.textEn, 'Hello Asia');

    const guestBlocked = await postJson(origin, '/api/auth/login', {
      email: 'budi@gmail.com', password: 'GuestPass2026',
    });
    assert.equal(guestBlocked.status, 503);

    const ownerStillIn = await postJson(origin, '/api/auth/login', {
      email: 'owner@gmail.com', password: 'SapaOwner#2026!',
    });
    assert.equal(ownerStillIn.status, 200);

    // 7. CSV export neutralizes spreadsheet formula injection
    appendFileSync(auditLogPath, `${JSON.stringify({
      ts: new Date(clock).toISOString(), event: 'test_formula', ip: '127.0.0.1', email: 'x@gmail.com', detail: '=CMD|" /C calc"!A0',
    })}\n`, 'utf8');
    const csvRes = await fetch(`${origin}/api/admin/audit-logs?format=csv`, { headers: { Cookie: ownerCookie } });
    assert.equal(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert.equal(csvText.includes('"\'=CMD|"" /C calc""!A0"'), true);

    // 8. Permanent delete requires matching confirmEmail
    const badDel = await postJson(origin, `/api/admin/users/${guest.user.id}/delete`, {
      confirmEmail: 'wrong@gmail.com',
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(badDel.status, 400);

    const okDel = await postJson(origin, `/api/admin/users/${guest.user.id}/delete`, {
      confirmEmail: 'budi@gmail.com',
    }, { Cookie: ownerCookie, 'X-CSRF-Token': ownerCsrf });
    assert.equal(okDel.status, 200);
    const listAfter = await (await fetch(`${origin}/api/admin/users`, { headers: { Cookie: ownerCookie } })).json();
    assert.equal(listAfter.users.some(u => u.email === 'budi@gmail.com'), false);
  } finally {
    await srv.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
