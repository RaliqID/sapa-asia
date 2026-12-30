import crypto from 'node:crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;
const CODE_DIGITS = 6;

export function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

export function base32Decode(encoded) {
  const clean = String(encoded || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(numBytes = 20) {
  return base32Encode(crypto.randomBytes(numBytes));
}

export function formatTotpSecret(secret) {
  return String(secret || '').replace(/(.{4})/g, '$1 ').trim();
}

export function computeTotpCode(secret, step) {
  const key = base32Decode(secret);
  const counter = Buffer.alloc(8);
  const bigStep = BigInt(step);
  counter.writeBigUInt64BE(bigStep, 0);
  const digest = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary = ((digest[offset] & 0x7f) << 24)
    | ((digest[offset + 1] & 0xff) << 16)
    | ((digest[offset + 2] & 0xff) << 8)
    | (digest[offset + 3] & 0xff);
  return String(binary % (10 ** CODE_DIGITS)).padStart(CODE_DIGITS, '0');
}

export function verifyTotpCode(secret, rawCode, { nowMs = Date.now(), windowSteps = 1, lastUsedStep = -1 } = {}) {
  const code = String(rawCode || '').replace(/\D+/g, '');
  if (code.length !== CODE_DIGITS || !secret) return { ok: false, step: -1 };
  const currentStep = Math.floor(nowMs / 1000 / STEP_SECONDS);
  const codeBuf = Buffer.from(code, 'utf8');
  for (let delta = -windowSteps; delta <= windowSteps; delta += 1) {
    const step = currentStep + delta;
    if (step < 0 || step <= lastUsedStep) continue;
    const expected = Buffer.from(computeTotpCode(secret, step), 'utf8');
    if (expected.length === codeBuf.length && crypto.timingSafeEqual(expected, codeBuf)) {
      return { ok: true, step };
    }
  }
  return { ok: false, step: -1 };
}

export function buildOtpAuthUri({ secret, email, issuer = 'Sapa Asia' }) {
  const label = encodeURIComponent(`${issuer}:${String(email || '').trim().toLowerCase()}`);
  const params = new URLSearchParams({
    secret: String(secret || ''),
    issuer,
    algorithm: 'SHA1',
    digits: String(CODE_DIGITS),
    period: String(STEP_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
