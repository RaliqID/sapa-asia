import test from 'node:test';
import assert from 'node:assert/strict';
import { isTrustedOrigin } from '../http-origin.mjs';

function req({ host, origin, proto, forwardedHost, localPort = 8080, encrypted = false } = {}) {
  const headers = {};
  if (host !== undefined) headers.host = host;
  if (origin !== undefined) headers.origin = origin;
  if (proto !== undefined) headers['x-forwarded-proto'] = proto;
  if (forwardedHost !== undefined) headers['x-forwarded-host'] = forwardedHost;
  return { headers, socket: { localPort, encrypted } };
}

function withEnv(vars, fn) {
  const prev = {};
  for (const [k, v] of Object.entries(vars)) {
    prev[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return fn();
  } finally {
    for (const [k, v] of Object.entries(prev)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

test('isTrustedOrigin: accepts matching local origins and rejects cross-site/missing', () => {
  withEnv({ K_SERVICE: undefined, ALLOWED_ORIGINS: undefined, PUBLIC_ORIGIN: undefined, TRUST_PROXY: undefined, HOST: undefined }, () => {
    assert.equal(isTrustedOrigin(req({ host: '127.0.0.1:4242', origin: 'http://127.0.0.1:4242', localPort: 4242 })), true);
    assert.equal(isTrustedOrigin(req({ host: 'localhost:4242', origin: 'http://localhost:4242', localPort: 4242 })), true);
    assert.equal(isTrustedOrigin(req({ host: '127.0.0.1:4242', origin: 'https://attacker.example', localPort: 4242 })), false);
    assert.equal(isTrustedOrigin(req({ host: '127.0.0.1:4242', origin: undefined, localPort: 4242 })), false);
    // Rejects arbitrary unproxied Host header when not in cloud/HTTPS mode
    assert.equal(isTrustedOrigin(req({ host: 'evil.example', origin: 'http://evil.example', localPort: 4242 })), false);
  });
});

test('isTrustedOrigin: allows matching HTTPS reverse-proxy origin and blocks spoofed origin/host', () => {
  withEnv({ K_SERVICE: 'sapa-asia', ALLOWED_ORIGINS: undefined, PUBLIC_ORIGIN: undefined }, () => {
    assert.equal(isTrustedOrigin(req({
      host: 'sapa-asia-xyz.a.run.app',
      origin: 'https://sapa-asia-xyz.a.run.app',
      proto: 'https',
    })), true);
    assert.equal(isTrustedOrigin(req({
      host: 'internal:8080',
      forwardedHost: 'sapa-asia.id',
      origin: 'https://sapa-asia.id',
      proto: 'https',
    })), true);
    // Cross-site CSRF attempt over HTTPS must be blocked
    assert.equal(isTrustedOrigin(req({
      host: 'sapa-asia-xyz.a.run.app',
      origin: 'https://attacker.example',
      proto: 'https',
    })), false);
    // Missing Origin must be blocked
    assert.equal(isTrustedOrigin(req({
      host: 'sapa-asia-xyz.a.run.app',
      origin: undefined,
      proto: 'https',
    })), false);
    // Plain HTTP non-local origin in cloud must be blocked
    assert.equal(isTrustedOrigin(req({
      host: 'sapa-asia-xyz.a.run.app',
      origin: 'http://sapa-asia-xyz.a.run.app',
      proto: 'http',
    })), false);
  });
});

test('isTrustedOrigin: enforces explicit PUBLIC_ORIGIN / ALLOWED_ORIGINS allowlist', () => {
  withEnv({ K_SERVICE: 'sapa-asia', PUBLIC_ORIGIN: 'https://sapaasia.id', ALLOWED_ORIGINS: 'https://www.sapaasia.id' }, () => {
    assert.equal(isTrustedOrigin(req({ host: 'sapaasia.id', origin: 'https://sapaasia.id', proto: 'https' })), true);
    assert.equal(isTrustedOrigin(req({ host: 'www.sapaasia.id', origin: 'https://www.sapaasia.id', proto: 'https' })), true);
    assert.equal(isTrustedOrigin(req({ host: 'other.run.app', origin: 'https://other.run.app', proto: 'https' })), false);
  });
});
