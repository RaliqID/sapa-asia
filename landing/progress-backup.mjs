const BACKUP_FORMAT = 'sapa-asia-progress-backup';
const BACKUP_VERSION = 1;
const MAX_BACKUP_BYTES = 512 * 1024;
const ALLOWED_KEY_PATTERNS = [
  /^sapa-asia\.activity\.v1\.user\./,
  /^sapa-asia\.coach-advice\.v1\./,
  /^sapa-asia\.coach-checks\.v1\./,
  /^sapa-asia\.coach-prefs\.v1\./,
  /^sapa-asia\.coach-thread\.v1\./,
  /^sapa-asia\.dashboard\.extras\.v1\./,
  /^sapa-asia\.dashboard\.prefs\.v1\./,
  /^sapa-asia\.expedition\.user\./,
  /^sapa-asia\.expedition-notes\.v1\./,
  /^sapa-asia\.expedition-stamps\.v1\./,
  /^sapa-asia\.explorer-onboarding-skip\.v1\./,
  /^sapa-asia\.explorer-profile\.v1\./,
  /^sapa-asia\.journal-notes\.v1\./,
  /^sapa-asia\.lang-topics\.v1\./,
  /^sapa-asia\.minigame\.v1\./,
  /^sapa-asia\.nara-lang-tour\.v1\./,
  /^sapa-asia\.nara-tour\.v1\./,
  /^sapa-asia\.quest\.v1\./,
  /^sapa-asia\.srs\.v1\./,
];

function isAllowedLearningKey(key) {
  return typeof key === 'string' && ALLOWED_KEY_PATTERNS.some(re => re.test(key));
}

function belongsToUser(key, userId) {
  const uid = String(userId || 'guest');
  return key.endsWith(`.${uid}`) || key === `sapa-asia.explorer-onboarding-skip.v1.${uid}`;
}

function safeRebindKey(key, sourceUserId, targetUserId) {
  const src = String(sourceUserId || '');
  const dst = String(targetUserId || 'guest');
  if (src && key.endsWith(`.${src}`)) {
    return `${key.slice(0, -(src.length))}${dst}`;
  }
  return key;
}

export function buildProgressBackup(userId, storage = globalThis.localStorage) {
  const uid = String(userId || 'guest');
  const entries = {};
  if (storage && typeof storage.length === 'number') {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (!isAllowedLearningKey(key) || !belongsToUser(key, uid)) continue;
      const val = storage.getItem(key);
      if (typeof val === 'string' && val.length <= 250_000) {
        entries[key] = val;
      }
    }
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    userId: uid,
    entryCount: Object.keys(entries).length,
    entries,
  };
}

export function downloadProgressBackup(userId, displayName = 'penjelajah') {
  const payload = buildProgressBackup(userId);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const slug = String(displayName || 'penjelajah').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'penjelajah';
  const date = new Date().toISOString().slice(0, 10);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sapa-asia-backup-${slug}-${date}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return payload;
}

export function validateProgressBackup(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Berkas cadangan kosong.' };
  }
  if (rawText.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Ukuran berkas cadangan maksimal 512 KB.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Format JSON tidak valid.' };
  }
  if (!parsed || typeof parsed !== 'object' || parsed.format !== BACKUP_FORMAT || parsed.version !== BACKUP_VERSION) {
    return { ok: false, error: 'Berkas ini bukan cadangan progres Sapa Asia yang valid.' };
  }
  if (!parsed.entries || typeof parsed.entries !== 'object' || Array.isArray(parsed.entries)) {
    return { ok: false, error: 'Struktur data cadangan tidak lengkap.' };
  }
  const cleanEntries = {};
  let skipped = 0;
  for (const [key, val] of Object.entries(parsed.entries)) {
    if (!isAllowedLearningKey(key) || typeof val !== 'string' || val.length > 250_000) {
      skipped += 1;
      continue;
    }
    if (/data:image\//i.test(val)) {
      skipped += 1;
      continue;
    }
    cleanEntries[key] = val;
  }
  const count = Object.keys(cleanEntries).length;
  if (!count) {
    return { ok: false, error: 'Tidak ada data progres yang dapat dipulihkan dari berkas ini.' };
  }
  return {
    ok: true,
    sourceUserId: String(parsed.userId || ''),
    exportedAt: String(parsed.exportedAt || ''),
    count,
    skipped,
    entries: cleanEntries,
  };
}

export function applyProgressBackup(rawText, targetUserId, storage = globalThis.localStorage) {
  const checked = validateProgressBackup(rawText);
  if (!checked.ok) return checked;
  if (!storage || typeof storage.setItem !== 'function') {
    return { ok: false, error: 'Penyimpanan lokal tidak tersedia.' };
  }
  let restored = 0;
  for (const [key, val] of Object.entries(checked.entries)) {
    const destKey = safeRebindKey(key, checked.sourceUserId, targetUserId);
    if (!isAllowedLearningKey(destKey)) continue;
    try {
      storage.setItem(destKey, val);
      restored += 1;
    } catch {
      return { ok: false, error: 'Penyimpanan lokal penuh sebelum pemulihan selesai.' };
    }
  }
  return { ok: true, restored, skipped: checked.skipped };
}
