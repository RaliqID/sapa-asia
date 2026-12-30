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
  'admin.css',
  'dashboard.css',
  'holiday-theme.css',
  'dashboard-tour.css',
  'dashboard-quest.css',
  'dashboard-minigame.css',
  'dashboard-language.css',
  'dashboard-expedition.css',
  'dashboard-journal-coach.css',
  'dashboard-profile-drawer.css',
  'dashboard-report.css',
  'world.mjs',
  'auth.mjs',
  'auth-config.mjs',
  'auth-page.mjs',
  'admin-app.mjs',
  'admin-views.mjs',
  'site-banner.mjs',
  'dashboard-app.mjs',
  'dashboard-shell-helpers.mjs',
  'dashboard-navigation.mjs',
  'dashboard-prefs.mjs',
  'audio-player.mjs',
  'sound-engine.mjs',
  'i18n-dict.mjs',
  'i18n-content-en.json',
  'i18n.mjs',
  'i18n-boot.mjs',
  'dashboard-profile-drawer.mjs',
  'dashboard-profile-settings.mjs',
  'dashboard-report.mjs',
  'avatar-upload.mjs',
  'dashboard-inspector-view.mjs',
  'dashboard-inspector.mjs',
  'dashboard-activity.mjs',
  'dashboard-country-starter.mjs',
  'dashboard-journal-view.mjs',
  'dashboard-journal-store.mjs',
  'progress-backup.mjs',
  'progression.mjs',
  'dashboard-coach-media.mjs',
  'dashboard-coach-plan.mjs',
  'nara-context-tracker.mjs',
  'dashboard-learning.mjs',
  'dashboard-basics.mjs',
  'dashboard-quest.mjs',
  'quest-data.mjs',
  'quest-challenge.mjs',
  'quest-stop-builder.mjs',
  'quest-views.mjs',
  'quest-play-views.mjs',
  'quest-maps.mjs',
  'quest-events.mjs',
  'quest-daily.mjs',
  'quest-tactile.mjs',
  'quest-scenery.mjs',
  'quest-art-landmarks.mjs',
  'quest-country-worlds.mjs',
  'dashboard-minigame.mjs',
  'dashboard-language.mjs',
  'language-assessment.mjs',
  'language-courses.mjs',
  'language-dialogues.mjs',
  'language-dialogues-core.mjs',
  'language-dialogues-ext.mjs',
  'srs-deck.mjs',
  'srs-deck-view.mjs',
  'passport-card.mjs',
  'dashboard-expedition-views.mjs',
  'dashboard-expedition.mjs',
  'dashboard-tour.mjs',
  'explorer-onboarding.mjs',
  'showcase-desk.mjs',
  'landing-interactive.mjs',
  'anatomy-flythrough.mjs',
  'world-scene.mjs',
  'atlas-2d.mjs',
  'mobile-guard.mjs',
  'holiday-theme.mjs',
  'world-atmosphere.mjs',
  'world-clouds-soft.mjs',
  'world-plane-flight.mjs',
  'world-ecosystem.mjs',
  'world-terrain-realism.mjs',
  'world-ocean-mist.mjs',
  'world-maritime-life.mjs',
  'holiday-santa-3d.mjs',
  'holiday-snow-3d.mjs',
  'world-celestial-3d.mjs',
  'world-landmarks.mjs',
  'world-country-geometry.mjs',
  'expedition-table.mjs',
  'expedition-collector.mjs',
  'expedition-pbr-props.mjs',
  'desk-textures.mjs',
  'nara-companion.mjs',
  'expedition-data.mjs',
  'asia-facts.mjs',
  'world-elevation.json',
];

const landingDirs = [
  'styles',
  'globeskip',
  'media',
  'minigames',
  'profile',
  'vendor',
];

const geoFiles = [
  'country-catalog.json',
  'asia-admin0.geojson',
  'asia-context.geojson',
];

const SKIP_DIST_MEDIA = new Set([
  'nara.png',
  'expedition-atlas.webp',
  'expedition-route.webp',
  'expedition-poster.webp',
  'festival-island.glb',
  'asia-volcano.glb',
  'mtn-coastal-hills.png',
  'mtn-distant-alpine.png',
  'mtn-hero-volcano.png',
  'ground-grass.png',
  'ground-grass-nrm.png',
  'ground-sand.png',
  'ground-sand-nrm.png',
  'ground-soil.png',
  'ground-soil-nrm.png',
  'ocean-outer-2d.png',
  'waternormals.png',
]);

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

const ROOT_REDIRECT_HTML = `<!doctype html>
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

async function copyStaticPagesAndAssets() {
  await writeFile(join(dist, 'index.html'), ROOT_REDIRECT_HTML, 'utf8');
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
  await mkdir(join(dist, 'admin'), { recursive: true });
  await copyFile(join(root, 'landing', 'admin.html'), join(dist, 'admin', 'index.html'));
  await copyIfExists(join(root, 'landing', 'favicon.ico'), join(dist, 'landing', 'favicon.ico'));
  await copyIfExists(join(root, 'landing', 'favicon.ico'), join(dist, 'favicon.ico'));
  await copyIfExists(join(root, 'landing', 'icon.svg'), join(dist, 'landing', 'icon.svg'));
  await copyIfExists(join(root, 'landing', 'manifest.webmanifest'), join(dist, 'manifest.webmanifest'));
  await copyIfExists(join(root, 'landing', 'robots.txt'), join(dist, 'robots.txt'));
  for (const dir of landingDirs) {
    const srcDir = join(root, 'landing', dir);
    const destDir = join(dist, 'landing', dir);
    await cp(srcDir, destDir, {
      recursive: true,
      filter: dir === 'media'
        ? src => !SKIP_DIST_MEDIA.has(src.split(/[\\/]/).pop())
        : dir === 'minigames'
          ? src => src.split(/[\\/]/).pop() !== 'mg-culling-lab.mjs'
          : undefined,
    });
  }
  for (const file of geoFiles) {
    await copyFile(join(root, 'assets', 'geo', file), join(dist, 'assets', 'geo', file));
  }
}

async function buildCountryArtifacts(countries) {
  let profilesBuilt = 0;
  let cardsBuilt = 0;
  let basicsBuilt = 0;
  let dossiersBuilt = 0;
  for (const country of countries) {
    const slug = countrySlug(country.name);
    const [{ status, html }, card, basics, cardEn, basicsEn] = await Promise.all([
      renderCountryProfile(slug),
      renderCountryCard(country.id),
      renderCountryBasics(country.id),
      renderCountryCard(country.id, { locale: 'en' }),
      renderCountryBasics(country.id, { locale: 'en' }),
    ]);
    if (status !== 200) throw new Error(`Gagal render profil ${country.id} (${slug}): HTTP ${status}`);
    const profileDir = join(dist, 'profil', slug);
    await mkdir(profileDir, { recursive: true });
    await writeFile(join(profileDir, 'index.html'), html, 'utf8');
    profilesBuilt++;
    await writeFile(join(dist, 'landing', 'profile', 'data', `${country.id}.json`), JSON.stringify(card), 'utf8');
    await writeFile(join(dist, 'landing', 'profile', 'en', 'data', `${country.id}.json`), JSON.stringify(cardEn), 'utf8');
    cardsBuilt++;
    await writeFile(join(dist, 'landing', 'profile', 'basics', `${country.id}.json`), JSON.stringify(basics), 'utf8');
    await writeFile(join(dist, 'landing', 'profile', 'en', 'basics', `${country.id}.json`), JSON.stringify(basicsEn), 'utf8');
    basicsBuilt++;
    const copied = await copyIfExists(
      join(root, 'assets', 'dossiers', `${country.id}.json`),
      join(dist, 'landing', 'profile', 'dossier', `${country.id}.json`),
    );
    const copiedEn = await copyIfExists(
      join(root, 'assets', 'dossiers-en', `${country.id}.json`),
      join(dist, 'landing', 'profile', 'en', 'dossier', `${country.id}.json`),
    );
    if (!copiedEn) {
      await copyIfExists(
        join(root, 'assets', 'dossiers', `${country.id}.json`),
        join(dist, 'landing', 'profile', 'en', 'dossier', `${country.id}.json`),
      );
    }
    if (copied) dossiersBuilt++;
  }
  return { profilesBuilt, cardsBuilt, basicsBuilt, dossiersBuilt };
}

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(join(dist, 'landing', 'profile', 'data'), { recursive: true });
  await mkdir(join(dist, 'landing', 'profile', 'basics'), { recursive: true });
  await mkdir(join(dist, 'landing', 'profile', 'dossier'), { recursive: true });
  await mkdir(join(dist, 'landing', 'profile', 'en', 'data'), { recursive: true });
  await mkdir(join(dist, 'landing', 'profile', 'en', 'basics'), { recursive: true });
  await mkdir(join(dist, 'landing', 'profile', 'en', 'dossier'), { recursive: true });
  await mkdir(join(dist, 'assets', 'geo'), { recursive: true });

  await copyStaticPagesAndAssets();

  const catalog = JSON.parse(await readFile(join(root, 'assets', 'geo', 'country-catalog.json'), 'utf8'));
  const profileIndex = await renderProfileIndex();
  const profileIndexJson = JSON.stringify(profileIndex, null, 2) + '\n';
  await writeFile(join(dist, 'landing', 'profile', 'index.json'), profileIndexJson, 'utf8');
  await writeFile(join(dist, 'landing', 'profile', 'en', 'index.json'), profileIndexJson, 'utf8');

  const counts = await buildCountryArtifacts(catalog.countries);
  for (const topic of JAPAN_TOPICS) {
    const rendered = renderJapanTopicPage(topic);
    if (!rendered || rendered.status !== 200) throw new Error(`Gagal render ruang Jepang: ${topic}`);
    const topicDir = join(dist, 'profil', 'jepang', topic);
    await mkdir(topicDir, { recursive: true });
    await writeFile(join(topicDir, 'index.html'), rendered.html, 'utf8');
  }
  const { html: notFoundHtml } = await renderCountryProfile('tidak-ditemukan');
  await writeFile(join(dist, '404.html'), notFoundHtml, 'utf8');
  const sitemapBase = /^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(String(process.env.SITE_URL ?? '').trim().replace(/\/+$/, ''))
    ? String(process.env.SITE_URL).trim().replace(/\/+$/, '')
    : 'https://sapa-asia.local';
  const sitemapPaths = [
    '/landing/',
    '/masuk',
    '/dashboard',
    ...catalog.countries.map(c => `/profil/${countrySlug(c.name)}`),
    ...JAPAN_TOPICS.map(t => `/profil/jepang/${t}`),
  ];
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapPaths.map(p => `  <url><loc>${sitemapBase}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  await writeFile(join(dist, 'sitemap.xml'), sitemapXml, 'utf8');

  process.stdout.write(`BUILD OK · ${counts.profilesBuilt} profil HTML, ${JAPAN_TOPICS.length} ruang Jepang, ${counts.cardsBuilt} kartu JSON, ${counts.basicsBuilt} paket Dasar, dossier: ${counts.dossiersBuilt}/${catalog.countries.length}, index (${profileIndex.completeCount}/${profileIndex.total} lengkap) -> dist/\n`);
}

await main();
