const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function parseCsvOrigins(raw) {
  const out = new Set();
  for (const part of String(raw || '').split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        out.add(parsed.origin);
      }
    } catch {
      // ignore malformed entries rather than widening allowlist
    }
  }
  return out;
}

function getConfiguredOrigins() {
  const env = globalThis.process?.env || {};
  const set = parseCsvOrigins(env.ALLOWED_ORIGINS);
  for (const origin of parseCsvOrigins(env.PUBLIC_ORIGIN)) set.add(origin);
  return set;
}

function isCloudRuntime() {
  const env = globalThis.process?.env || {};
  return Boolean(
    env.K_SERVICE
    || env.RAILWAY_ENVIRONMENT
    || env.RENDER
    || env.FLY_APP_NAME
    || env.DYNO
    || env.TRUST_PROXY === '1'
    || env.HOST === '0.0.0.0'
  );
}

function normalizeHostHeader(raw) {
  const value = String(raw || '').split(',')[0].trim();
  if (!value || /[\s@\\/]/.test(value)) return '';
  return value.toLowerCase();
}

function getExpectedHost(request) {
  const forwarded = normalizeHostHeader(request.headers['x-forwarded-host']);
  const direct = normalizeHostHeader(request.headers.host);
  return (isCloudRuntime() && forwarded) ? forwarded : direct;
}

function isHttpsRequest(request) {
  const proto = String(request.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https' || Boolean(request.socket?.encrypted);
}

export function isTrustedOrigin(request, { allowHttps = true, requireRootPath = false } = {}) {
  const originHeader = request.headers.origin;
  if (!originHeader || typeof originHeader !== 'string') return false;

  let parsed;
  try {
    parsed = new URL(originHeader);
  } catch {
    return false;
  }

  if (requireRootPath && parsed.pathname !== '/') return false;
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  if (parsed.protocol === 'https:' && !allowHttps) return false;

  const port = request.socket?.localPort;
  const authority = normalizeHostHeader(request.headers.host);
  const isLocalAuthority = Boolean(port) && (
    authority === `127.0.0.1:${port}`
    || authority === `localhost:${port}`
    || authority === `[::1]:${port}`
  );

  // Strict local-dev check: preserves exact DNS-rebinding protection.
  if (isLocalAuthority) {
    return parsed.host.toLowerCase() === authority;
  }

  // Reject arbitrary Host headers in non-cloud local mode unless explicitly allowed.
  const configured = getConfiguredOrigins();
  if (configured.size > 0) {
    if (!configured.has(parsed.origin)) return false;
    const expectedHost = getExpectedHost(request);
    return !expectedHost || parsed.host.toLowerCase() === expectedHost;
  }

  // Cloud / HTTPS reverse-proxy mode: require matching forwarded host and HTTPS scheme.
  if (isCloudRuntime() || isHttpsRequest(request)) {
    if (!isHttpsRequest(request) && !LOCAL_HOSTS.has(parsed.hostname.toLowerCase())) {
      return false;
    }
    const expectedHost = getExpectedHost(request);
    if (!expectedHost) return false;
    return parsed.host.toLowerCase() === expectedHost;
  }

  return false;
}
