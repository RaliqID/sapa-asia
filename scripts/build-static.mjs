import { copyFile, cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderCountryBasics, renderCountryCard, renderCountryProfile, renderProfileIndex } from '../landing/profile.mjs';
import { JAPAN_TOPICS, renderJapanTopicPage } from '../landing/profile/japan-topics.mjs';
import { countrySlug } from '../landing/profile/slug.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const landingFiles = [
  'world.html',
  'world.css',
  'auth.css',
  'dashboard.css',
  'holiday-theme.css',
  'world.mjs',
  'auth.mjs',
  'auth-config.mjs',
  'auth-page.mjs',
  'dashboard-app.mjs',
  'dashboard-activity.mjs',
  'dashboard-country-starter.mjs',
  'dashboard-journal-view.mjs',
  'dashboard-learning.mjs',
  'dashboard-onboarding.mjs',
  'dashboard-basics.mjs',
  'dashboard-quest.mjs',
  'dashboard-quest.css',
  'quest-daily.mjs',
  'quest-tactile.mjs',
  'quest-scenery.mjs',
  'dashboard-language.mjs',
  'dashboard-language.css',
  'dashboard-expedition.mjs',
  'dashboard-expedition.css',
  'dashboard-tour.mjs',
  'dashboard-tour.css',
  'showcase-desk.mjs',
  'landing-interactive.mjs',
  'anatomy-flythrough.mjs',
  'world-scene.mjs',
  'atlas-2d.mjs',
  'mobile-guard.mjs',
  'holiday-theme.mjs',
  'world-atmosphere.mjs',
  'world-ecosystem.mjs',
  'holiday-santa-3d.mjs',
  'holiday-snow-3d.mjs',
  'world-celestial-3d.mjs',
  'world-country-geometry.mjs',
  'expedition-table.mjs',
  'expedition-data.mjs',
  'asia-facts.mjs',
  'world-elevation.json',
];

const landingDirs = [
  'media',
  'profile',
  'vendor',
];

const geoFiles = [
  'country-catalog.json',
  'asia-admin0.geojson',
  'asia-context.geojson',
];

async function copyIfExists(src, dest) {
  try {
    await stat(src);
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(src, dest);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function resolveGoogleClientId() {
  const fromEnv = String(process.env.GOOGLE_CLIENT_ID ?? '').trim();
  if (fromEnv) return fromEnv;
  try {
    const dotEnv = await readFile(join(root, '.env'), 'utf8');
    for (const rawLine of dotEnv.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq > 0 && line.slice(0, eq).trim() === 'GOOGLE_CLIENT_ID') {
        return line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      }
    }
  } catch {
    // .env is optional for static builds.
  }
  return '';
}

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(join(dist, 'landing', 'profile', 'data'), { recursive: true });
  await mkdir(join(dist, 'landing', 'profile', 'basics'), { recursive: true });
  await mkdir(join(dist, 'assets', 'geo'), { recursive: true });

  // Root redirect page to /landing/
  const rootIndex = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url=/landing/">
  <title>Sapa Asia</title>
  <script>location.replace('/landing/' + location.search + location.hash);</script>
</head>
<body>
  <p>Mengalihkan ke <a href="/landing/">Sapa Asia</a>…</p>
</body>
</html>
`;
  await writeFile(join(dist, 'index.html'), rootIndex, 'utf8');

  // Copy landing runtime files + /landing/index.html
  for (const file of landingFiles) {
    await copyFile(join(root, 'landing', file), join(dist, 'landing', file));
  }
  await copyFile(join(root, 'landing', 'world.html'), join(dist, 'landing', 'index.html'));
  await mkdir(join(dist, 'masuk'), { recursive: true });
  let authHtml = await readFile(join(root, 'landing', 'auth.html'), 'utf8');
  const googleClientId = await resolveGoogleClientId();
  if (googleClientId) {
    const escaped = googleClientId.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    authHtml = authHtml.replace(
      /<meta\s+name="google-client-id"\s+content="[^"]*">/i,
      `<meta name="google-client-id" content="${escaped}">`,
    );
  }
  await writeFile(join(dist, 'masuk', 'index.html'), authHtml, 'utf8');
  await mkdir(join(dist, 'dashboard'), { recursive: true });
  await copyFile(join(root, 'landing', 'dashboard.html'), join(dist, 'dashboard', 'index.html'));
  await copyIfExists(join(root, 'landing', 'favicon.ico'), join(dist, 'landing', 'favicon.ico'));
  await copyIfExists(join(root, 'landing', 'favicon.ico'), join(dist, 'favicon.ico'));

  // Copy landing asset directories
  for (const dir of landingDirs) {
    await cp(join(root, 'landing', dir), join(dist, 'landing', dir), { recursive: true });
  }

  // Copy geodata
  for (const file of geoFiles) {
    await copyFile(join(root, 'assets', 'geo', file), join(dist, 'assets', 'geo', file));
  }

  // Pre-render profile index, 48 country cards, and 48 country profiles
  const catalog = JSON.parse(await readFile(join(root, 'assets', 'geo', 'country-catalog.json'), 'utf8'));
  const profileIndex = await renderProfileIndex();
  await writeFile(
    join(dist, 'landing', 'profile', 'index.json'),
    JSON.stringify(profileIndex, null, 2) + '\n',
    'utf8',
  );

  let profilesBuilt = 0;
  let cardsBuilt = 0;
  let basicsBuilt = 0;
  for (const country of catalog.countries) {
    const slug = countrySlug(country.name);
    const [{ status, html }, card, basics] = await Promise.all([
      renderCountryProfile(slug),
      renderCountryCard(country.id),
      renderCountryBasics(country.id),
    ]);
    if (status !== 200) throw new Error(`Gagal render profil ${country.id} (${slug}): HTTP ${status}`);
    const profileDir = join(dist, 'profil', slug);
    await mkdir(profileDir, { recursive: true });
    await writeFile(join(profileDir, 'index.html'), html, 'utf8');
    profilesBuilt++;

    await writeFile(
      join(dist, 'landing', 'profile', 'data', `${country.id}.json`),
      JSON.stringify(card),
      'utf8',
    );
    cardsBuilt++;
    await writeFile(
      join(dist, 'landing', 'profile', 'basics', `${country.id}.json`),
      JSON.stringify(basics),
      'utf8',
    );
    basicsBuilt++;
  }

  // Pre-render Japan's 3 dedicated deep-dive rooms
  for (const topic of JAPAN_TOPICS) {
    const rendered = renderJapanTopicPage(topic);
    if (!rendered || rendered.status !== 200) throw new Error(`Gagal render ruang Jepang: ${topic}`);
    const topicDir = join(dist, 'profil', 'jepang', topic);
    await mkdir(topicDir, { recursive: true });
    await writeFile(join(topicDir, 'index.html'), rendered.html, 'utf8');
  }

  const { html: notFoundHtml } = await renderCountryProfile('tidak-ditemukan');
  await writeFile(join(dist, '404.html'), notFoundHtml, 'utf8');

  console.log(`BUILD OK · ${profilesBuilt} profil HTML, ${JAPAN_TOPICS.length} ruang Jepang, ${cardsBuilt} kartu JSON, ${basicsBuilt} paket Dasar, index (${profileIndex.completeCount}/${profileIndex.total} lengkap) -> dist/`);
}

await main();
