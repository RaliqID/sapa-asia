import crypto from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword, normalizeRole, validateAdminPasswordStrength, validatePasswordStrength } from '../landing/auth-api.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]+$/, '');
const defaultStorePath = join(repoRoot, '.local', 'auth-store.json');

function parseArgs(argv) {
  const cmd = argv[0] || 'status';
  const flags = {};
  for (let i = 1; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      flags[key] = val;
    }
  }
  return { cmd, flags };
}

function loadStore(storePath) {
  if (!existsSync(storePath)) return { users: {}, sessions: {}, otps: {}, resetOtps: {} };
  return JSON.parse(readFileSync(storePath, 'utf8'));
}

function saveStore(storePath, data) {
  mkdirSync(dirname(storePath), { recursive: true });
  const tmp = `${storePath}.tmp.${process.pid}`;
  writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  renameSync(tmp, storePath);
}

function clearSetupKey(setupKeyPath) {
  if (existsSync(setupKeyPath)) unlinkSync(setupKeyPath);
}

function run() {
  const { cmd, flags } = parseArgs(process.argv.slice(2));
  const storePath = flags.store ? String(flags.store) : defaultStorePath;
  const setupKeyPath = join(dirname(storePath), 'owner-setup.key');
  const data = loadStore(storePath);
  data.users = data.users || {};
  data.sessions = data.sessions || {};

  if (cmd === 'status') {
    const staff = Object.values(data.users).filter(u => ['owner', 'admin'].includes(normalizeRole(u?.role)));
    console.log(`Auth store : ${storePath}`);
    console.log(`Total user : ${Object.keys(data.users).length}`);
    console.log(`Owner/Admin: ${staff.length}`);
    for (const u of staff) {
      console.log(`  - [${normalizeRole(u.role).toUpperCase()}] ${u.name} <${u.email}> (${u.status || 'active'})`);
    }
    if (existsSync(setupKeyPath)) console.log(`Setup key  : aktif di ${setupKeyPath}`);
    return;
  }

  const email = String(flags.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Error: --email wajib diisi dengan format email valid.');
    process.exit(1);
  }

  if (cmd === 'create') {
    const name = String(flags.name || 'Owner Sapa Asia').trim();
    const password = String(flags.password || '');
    const role = normalizeRole(flags.role || 'owner');
    const pw = flags['allow-basic-password'] ? validatePasswordStrength(password) : validateAdminPasswordStrength(password);
    if (!pw.ok) { console.error(`Error: ${pw.error}`); process.exit(1); }
    const nowIso = new Date().toISOString();
    const existing = data.users[email];
    data.users[email] = {
      ...(existing || {}),
      id: existing?.id || `own-${crypto.randomUUID().slice(0, 12)}`,
      name,
      email,
      avatar: existing?.avatar || '',
      provider: 'local',
      role,
      status: 'active',
      passHash: hashPassword(password),
      verified: true,
      verifiedAt: existing?.verifiedAt || nowIso,
      createdAt: existing?.createdAt || nowIso,
    };
    saveStore(storePath, data);
    if (role === 'owner') clearSetupKey(setupKeyPath);
    console.log(`OK · Akun ${role.toUpperCase()} siap dipakai: ${name} <${email}>`);
    return;
  }

  if (cmd === 'promote') {
    const user = data.users[email];
    if (!user) { console.error(`Error: akun ${email} tidak ditemukan.`); process.exit(1); }
    const role = normalizeRole(flags.role || 'owner');
    user.role = role;
    user.status = 'active';
    user.verified = true;
    saveStore(storePath, data);
    if (role === 'owner') clearSetupKey(setupKeyPath);
    console.log(`OK · Peran ${email} diperbarui menjadi ${role.toUpperCase()}.`);
    return;
  }

  if (cmd === 'reset-password') {
    const user = data.users[email];
    if (!user) { console.error(`Error: akun ${email} tidak ditemukan.`); process.exit(1); }
    const pw = validateAdminPasswordStrength(flags.password || '');
    if (!pw.ok) { console.error(`Error: ${pw.error}`); process.exit(1); }
    user.passHash = hashPassword(flags.password);
    user.passwordUpdatedAt = new Date().toISOString();
    for (const [hash, rec] of Object.entries(data.sessions)) {
      if (rec?.userId === user.id) delete data.sessions[hash];
    }
    saveStore(storePath, data);
    console.log(`OK · Kata sandi ${email} diperbarui & semua sesi aktif dicabut.`);
    return;
  }

  if (cmd === 'disable-2fa') {
    const user = data.users[email];
    if (!user) { console.error(`Error: akun ${email} tidak ditemukan.`); process.exit(1); }
    delete user.totp;
    delete user.pendingTotp;
    saveStore(storePath, data);
    console.log(`OK · 2FA TOTP untuk ${email} dinonaktifkan.`);
    return;
  }

  console.error('Perintah: status | create --email --name --password [--role owner|admin] | promote --email [--role owner|admin|user] | reset-password --email --password | disable-2fa --email');
  process.exit(1);
}

run();
