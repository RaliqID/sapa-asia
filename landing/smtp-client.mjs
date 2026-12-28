import tls from 'node:tls';

function sanitizeHeader(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

function encodeBase64(text) {
  return Buffer.from(String(text ?? ''), 'utf8').toString('base64');
}

function readSmtpReply(socket, timeoutMs = 10_000) {
  return new Promise((resolve, reject) => {
    let buffer = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('SMTP timeout'));
    }, timeoutMs);
    const onData = chunk => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/).filter(Boolean);
      const last = lines[lines.length - 1] || '';
      if (/^\d{3} /.test(last)) {
        cleanup();
        resolve({ code: Number(last.slice(0, 3)), text: buffer.trim() });
      }
    };
    const onError = err => {
      cleanup();
      reject(err);
    };
    const cleanup = () => {
      clearTimeout(timer);
      socket.off('data', onData);
      socket.off('error', onError);
    };
    socket.on('data', onData);
    socket.on('error', onError);
  });
}

async function sendSmtpCommand(socket, command, expectedCodes) {
  socket.write(`${command}\r\n`);
  const reply = await readSmtpReply(socket);
  if (!expectedCodes.includes(reply.code)) {
    throw new Error(`SMTP rejected (${reply.code})`);
  }
  return reply;
}

export function normalizeSmtpPass(host, pass) {
  return /gmail\.com$/i.test(String(host || 'smtp.gmail.com'))
    ? String(pass ?? '').replace(/\s+/g, '')
    : String(pass ?? '');
}

export async function sendViaSmtp({ host, port = 465, user, pass, from, to, subject, text }) {
  const safeTo = sanitizeHeader(to);
  const safeFrom = sanitizeHeader(from || user);
  const safeSubject = sanitizeHeader(subject);
  const bodyLines = String(text ?? '').replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
  const message = [
    `From: Sapa Asia <${safeFrom}>`,
    `To: <${safeTo}>`,
    `Subject: =?UTF-8?B?${encodeBase64(safeSubject)}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    bodyLines,
    '.',
  ].join('\r\n');

  const socket = tls.connect({
    host: String(host || 'smtp.gmail.com'),
    port: Number(port) || 465,
    servername: String(host || 'smtp.gmail.com'),
    rejectUnauthorized: true,
  });

  const cleanPass = normalizeSmtpPass(host, pass);

  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('SMTP connect timeout')), 10_000);
      socket.once('secureConnect', () => { clearTimeout(timer); resolve(); });
      socket.once('error', err => { clearTimeout(timer); reject(err); });
    });
    const greeting = await readSmtpReply(socket);
    if (greeting.code !== 220) throw new Error(`SMTP greeting rejected (${greeting.code})`);
    await sendSmtpCommand(socket, 'EHLO sapa-asia.local', [250]);
    await sendSmtpCommand(socket, 'AUTH LOGIN', [334]);
    await sendSmtpCommand(socket, encodeBase64(user), [334]);
    await sendSmtpCommand(socket, encodeBase64(cleanPass), [235]);
    await sendSmtpCommand(socket, `MAIL FROM:<${safeFrom}>`, [250]);
    await sendSmtpCommand(socket, `RCPT TO:<${safeTo}>`, [250, 251]);
    await sendSmtpCommand(socket, 'DATA', [354]);
    await sendSmtpCommand(socket, message, [250]);
    socket.write('QUIT\r\n');
    return { delivered: true, transport: 'smtp' };
  } finally {
    socket.end();
  }
}

export async function sendViaResend({ apiKey, from, to, subject, text, fetchImpl = fetch }) {
  const safeFrom = sanitizeHeader(from || 'Sapa Asia <onboarding@resend.dev>');
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify({
      from: safeFrom,
      to: [sanitizeHeader(to)],
      subject: sanitizeHeader(subject),
      text: String(text ?? ''),
    }),
  });
  if (!res.ok) {
    await res.body?.cancel();
    throw new Error(`Resend HTTP ${res.status}`);
  }
  return { delivered: true, transport: 'resend' };
}

export function detectEmailDelivery({ smtpUser, smtpPass, resendApiKey }) {
  if (smtpUser && smtpPass) return 'smtp';
  if (resendApiKey) return 'resend';
  return 'local-terminal';
}

export async function sendVerificationEmail({
  to,
  otp,
  name,
  purpose = 'verify',
  smtpHost = 'smtp.gmail.com',
  smtpPort = 465,
  smtpUser = '',
  smtpPass = '',
  smtpFrom = '',
  resendApiKey = '',
  logLocal = msg => console.info(msg),
  fetchImpl = fetch,
}) {
  const isReset = purpose === 'reset';
  const subject = isReset
    ? 'Kode Reset Kata Sandi Sapa Asia'
    : 'Kode Verifikasi Paspor Sapa Asia';
  const text = isReset
    ? [
        `Halo ${sanitizeHeader(name || 'Penjelajah')},`,
        '',
        `Kode reset kata sandi akun Sapa Asia kamu adalah: ${otp}`,
        '',
        'Kode ini berlaku selama 10 menit dan hanya bisa dipakai sekali.',
        'Jika kamu tidak meminta reset kata sandi, abaikan email ini. Akunmu tetap aman.',
      ].join('\n')
    : [
        `Halo ${sanitizeHeader(name || 'Penjelajah')},`,
        '',
        `Kode verifikasi akun Sapa Asia kamu adalah: ${otp}`,
        '',
        'Kode ini berlaku selama 10 menit dan hanya bisa dipakai sekali.',
        'Jika kamu tidak merasa mendaftar di Sapa Asia, abaikan email ini.',
      ].join('\n');

  if (smtpUser && smtpPass) {
    return sendViaSmtp({
      host: smtpHost,
      port: smtpPort,
      user: smtpUser,
      pass: smtpPass,
      from: smtpFrom || smtpUser,
      to,
      subject,
      text,
    });
  }
  if (resendApiKey) {
    return sendViaResend({ apiKey: resendApiKey, from: smtpFrom, to, subject, text, fetchImpl });
  }
  // Honest local dev fallback: OTP only printed to server terminal, NEVER returned in HTTP JSON.
  logLocal(`[Sapa Asia Auth][DEV] Kode ${isReset ? 'reset' : 'OTP'} untuk ${sanitizeHeader(to)}: ${otp} (berlaku 10 menit)`);
  return { delivered: false, transport: 'local-terminal' };
}
