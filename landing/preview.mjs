import { rmSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { createNaraStudyHandler } from './nara-study-api.mjs';
import { createGeminiVoiceHandler } from './gemini-voice-api.mjs';
import { createAuthHandler } from './auth-api.mjs';
import { createAdminHandler } from './admin-api.mjs';

const ADMIN_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const AUTH_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "connect-src 'self' blob: https://accounts.google.com https://oauth2.googleapis.com",
  "frame-src https://accounts.google.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

// Bundled vendor/three.module.js (line 6) requires 'unsafe-eval' for shader/DRACO glue on 3D pages.
const APP_3D_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://accounts.google.com https://cdn.jsdelivr.net https://unpkg.com",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' data: blob:",
  "connect-src 'self' blob: https://accounts.google.com https://oauth2.googleapis.com",
  "frame-src https://accounts.google.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join('; ');

const host = '127.0.0.1';
const compress = promisify(gzip);
const GZIP_CACHE_MAX_ENTRIES = 96;
const GZIP_CACHE_MAX_RAW_BYTES = 2 * 1024 * 1024;
const gzipCache = new Map();

function getCachedGzip(cacheKey) {
  const hit = gzipCache.get(cacheKey);
  if (!hit) return null;
  gzipCache.delete(cacheKey);
  gzipCache.set(cacheKey, hit);
  return hit;
}

function setCachedGzip(cacheKey, buffer) {
  if (gzipCache.size >= GZIP_CACHE_MAX_ENTRIES) {
    const oldestKey = gzipCache.keys().next().value;
    if (oldestKey !== undefined) gzipCache.delete(oldestKey);
  }
  gzipCache.set(cacheKey, buffer);
}
const profileDataPath = /^\/landing\/profile\/(?:(en)\/)?(data|basics)\/([A-Z]{3})\.json$/;
const profileDossierPath = /^\/landing\/profile\/(?:(en)\/)?dossier\/([A-Z]{3})\.json$/;
const profilePhotoPath = /^\/landing\/(profile\/photos\/[A-Z]{3}\/[a-z0-9]+(?:-[a-z0-9]+)*\.webp)$/;
const countryPhotoPath = /^\/landing\/(media\/countries\/[A-Z]{3}\.webp)$/;
const audioClipPath = /^\/landing\/(media\/audio\/(?:phrases|dialogue)\/[a-f0-9]{12}\.mp3)$/;
const audioManifestPath = '/landing/media/audio/manifest.json';
const deskAssetPath = /^\/landing\/(media\/desk\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(glb|gltf|bin|jpg|jpeg|webp|png))$/;
const minigameAssetPath = /^\/landing\/(media\/minigame\/(?:[a-z0-9-]+\/)*(?:Textures\/)?[a-zA-Z0-9_-]+\.(glb|png|webp|mp3|json))$/;
const globeskipAssetPath = /^\/landing\/(globeskip\/[a-zA-Z0-9_./-]+\.(?:mjs|css|json|woff2|mp3|png|svg))$/;
const globeskipMimeTypes = {
  mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  png: 'image/png',
  svg: 'image/svg+xml',
};
const routes = new Map([
  ['/landing/', ['world.html', 'text/html; charset=utf-8']],
  ['/landing/world.html', ['world.html', 'text/html; charset=utf-8']],
  ['/masuk', ['auth.html', 'text/html; charset=utf-8']],
  ['/masuk/', ['auth.html', 'text/html; charset=utf-8']],
  ['/dashboard', ['dashboard.html', 'text/html; charset=utf-8']],
  ['/dashboard/', ['dashboard.html', 'text/html; charset=utf-8']],
  ['/admin', ['admin.html', 'text/html; charset=utf-8']],
  ['/admin/', ['admin.html', 'text/html; charset=utf-8']],
  ['/uji-3d', ['uji-3d.html', 'text/html; charset=utf-8']],
  ['/uji-3d/', ['uji-3d.html', 'text/html; charset=utf-8']],
  ['/landing/uji-3d.html', ['uji-3d.html', 'text/html; charset=utf-8']],
  ['/landing/world.css', ['world.css', 'text/css; charset=utf-8']],
  ['/landing/auth.css', ['auth.css', 'text/css; charset=utf-8']],
  ['/landing/admin.css', ['admin.css', 'text/css; charset=utf-8']],
  ['/landing/styles/tokens.css', ['styles/tokens.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard.css', ['dashboard.css', 'text/css; charset=utf-8']],
  ['/landing/styles/dashboard-inspector.css', ['styles/dashboard-inspector.css', 'text/css; charset=utf-8']],
  ['/landing/styles/dashboard-dark.css', ['styles/dashboard-dark.css', 'text/css; charset=utf-8']],
  ['/landing/styles/dashboard-navbar.css', ['styles/dashboard-navbar.css', 'text/css; charset=utf-8']],
  ['/landing/styles/i18n.css', ['styles/i18n.css', 'text/css; charset=utf-8']],
  ['/landing/holiday-theme.css', ['holiday-theme.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-tour.css', ['dashboard-tour.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-quest.css', ['dashboard-quest.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-minigame.css', ['dashboard-minigame.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-language.css', ['dashboard-language.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-expedition.css', ['dashboard-expedition.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-journal-coach.css', ['dashboard-journal-coach.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-profile-drawer.css', ['dashboard-profile-drawer.css', 'text/css; charset=utf-8']],
  ['/landing/dashboard-report.css', ['dashboard-report.css', 'text/css; charset=utf-8']],
  ['/landing/vendor/driver.css', ['vendor/driver.css', 'text/css; charset=utf-8']],
  ['/landing/vendor/driver.js.mjs', ['vendor/driver.js.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world.mjs', ['world.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/auth.mjs', ['auth.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/auth-config.mjs', ['auth-config.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/auth-page.mjs', ['auth-page.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/admin-app.mjs', ['admin-app.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/admin-views.mjs', ['admin-views.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/site-banner.mjs', ['site-banner.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-app.mjs', ['dashboard-app.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-shell-helpers.mjs', ['dashboard-shell-helpers.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-navigation.mjs', ['dashboard-navigation.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-prefs.mjs', ['dashboard-prefs.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/audio-player.mjs', ['audio-player.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/sound-engine.mjs', ['sound-engine.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/i18n-dict.mjs', ['i18n-dict.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/i18n-content-en.json', ['i18n-content-en.json', 'application/json; charset=utf-8']],
  ['/landing/i18n.mjs', ['i18n.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/i18n-boot.mjs', ['i18n-boot.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-profile-drawer.mjs', ['dashboard-profile-drawer.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-profile-settings.mjs', ['dashboard-profile-settings.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-report.mjs', ['dashboard-report.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/avatar-upload.mjs', ['avatar-upload.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-inspector-view.mjs', ['dashboard-inspector-view.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-inspector.mjs', ['dashboard-inspector.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-activity.mjs', ['dashboard-activity.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-country-starter.mjs', ['dashboard-country-starter.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-journal-view.mjs', ['dashboard-journal-view.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-journal-store.mjs', ['dashboard-journal-store.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/progress-backup.mjs', ['progress-backup.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/progression.mjs', ['progression.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-coach-media.mjs', ['dashboard-coach-media.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-coach-plan.mjs', ['dashboard-coach-plan.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/nara-context-tracker.mjs', ['nara-context-tracker.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-learning.mjs', ['dashboard-learning.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-basics.mjs', ['dashboard-basics.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-quest.mjs', ['dashboard-quest.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-data.mjs', ['quest-data.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-challenge.mjs', ['quest-challenge.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-stop-builder.mjs', ['quest-stop-builder.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-views.mjs', ['quest-views.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-play-views.mjs', ['quest-play-views.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-maps.mjs', ['quest-maps.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-events.mjs', ['quest-events.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-daily.mjs', ['quest-daily.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-tactile.mjs', ['quest-tactile.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-scenery.mjs', ['quest-scenery.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-art-landmarks.mjs', ['quest-art-landmarks.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/quest-country-worlds.mjs', ['quest-country-worlds.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-minigame.mjs', ['dashboard-minigame.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-storage.mjs', ['minigames/mg-storage.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-assets.mjs', ['minigames/mg-assets.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-perf-utils.mjs', ['minigames/mg-perf-utils.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-world-extras.mjs', ['minigames/mg-world-extras.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-minimap.mjs', ['minigames/mg-minimap.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-map-2d.mjs', ['minigames/mg-map-2d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-quests.mjs', ['minigames/mg-quests.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-modals-ext.mjs', ['minigames/mg-modals-ext.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-modals-play.mjs', ['minigames/mg-modals-play.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-character-3d.mjs', ['minigames/mg-character-3d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-world-3d.mjs', ['minigames/mg-world-3d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-music.mjs', ['minigames/mg-music.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-sfx.mjs', ['minigames/mg-sfx.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-voice.mjs', ['minigames/mg-voice.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-games-data.mjs', ['minigames/mg-games-data.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-cutscene.mjs', ['minigames/mg-cutscene.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-i18n-en.mjs', ['minigames/mg-i18n-en.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/minigames/mg-culling-lab.mjs', ['minigames/mg-culling-lab.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-language.mjs', ['dashboard-language.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/language-assessment.mjs', ['language-assessment.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/language-courses.mjs', ['language-courses.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/language-dialogues.mjs', ['language-dialogues.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/language-dialogues-core.mjs', ['language-dialogues-core.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/language-dialogues-ext.mjs', ['language-dialogues-ext.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/srs-deck.mjs', ['srs-deck.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/srs-deck-view.mjs', ['srs-deck-view.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/passport-card.mjs', ['passport-card.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-expedition-views.mjs', ['dashboard-expedition-views.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-expedition.mjs', ['dashboard-expedition.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/dashboard-tour.mjs', ['dashboard-tour.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/explorer-onboarding.mjs', ['explorer-onboarding.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/showcase-desk.mjs', ['showcase-desk.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/landing-interactive.mjs', ['landing-interactive.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/anatomy-flythrough.mjs', ['anatomy-flythrough.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-scene.mjs', ['world-scene.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/atlas-2d.mjs', ['atlas-2d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/mobile-guard.mjs', ['mobile-guard.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/holiday-theme.mjs', ['holiday-theme.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/holiday-santa-3d.mjs', ['holiday-santa-3d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/holiday-snow-3d.mjs', ['holiday-snow-3d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-celestial-3d.mjs', ['world-celestial-3d.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-atmosphere.mjs', ['world-atmosphere.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-clouds-soft.mjs', ['world-clouds-soft.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-plane-flight.mjs', ['world-plane-flight.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-ecosystem.mjs', ['world-ecosystem.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-terrain-realism.mjs', ['world-terrain-realism.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-ocean-mist.mjs', ['world-ocean-mist.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-maritime-life.mjs', ['world-maritime-life.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-landmarks.mjs', ['world-landmarks.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-country-geometry.mjs', ['world-country-geometry.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/expedition-table.mjs', ['expedition-table.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/expedition-collector.mjs', ['expedition-collector.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/expedition-pbr-props.mjs', ['expedition-pbr-props.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/desk-textures.mjs', ['desk-textures.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/nara-companion.mjs', ['nara-companion.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/expedition-data.mjs', ['expedition-data.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/asia-facts.mjs', ['asia-facts.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/media/expedition-poster.webp', ['media/expedition-poster.webp', 'image/webp']],
  ['/landing/media/expedition-poster.png', ['media/expedition-poster.png', 'image/png']],
  ['/landing/media/expedition-atlas.webp', ['media/expedition-atlas.webp', 'image/webp']],
  ['/landing/media/expedition-atlas.png', ['media/expedition-atlas.png', 'image/png']],
  ['/landing/media/expedition-route.webp', ['media/expedition-route.webp', 'image/webp']],
  ['/landing/media/expedition-route.png', ['media/expedition-route.png', 'image/png']],
  ['/landing/media/expedition-desk.glb', ['media/expedition-desk.glb', 'model/gltf-binary']],
  ['/landing/media/fonts/instrument-serif.woff2', ['media/fonts/instrument-serif.woff2', 'font/woff2']],
  ['/landing/media/fonts/dm-sans.woff2', ['media/fonts/dm-sans.woff2', 'font/woff2']],
  ['/landing/profile/slug.mjs', ['profile/slug.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/profile/phrase-audio.mjs', ['profile/phrase-audio.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/profile/country-compare.mjs', ['profile/country-compare.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/profile/profile.css', ['profile/profile.css', 'text/css; charset=utf-8']],
  ['/landing/profile/japan-portal-stage.mjs', ['profile/japan-portal-stage.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/profile/japan-topic.css', ['profile/japan-topic.css', 'text/css; charset=utf-8']],
  ['/landing/profile/japan-topic-app.mjs', ['profile/japan-topic-app.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/profile/asakusa.jpg', ['profile/asakusa.jpg', 'image/jpeg']],
  ['/landing/vendor/asia-relief-cap.mjs', ['vendor/asia-relief-cap.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/world-elevation.json', ['world-elevation.json', 'application/json; charset=utf-8']],
  ['/landing/vendor/three.module.js', ['vendor/three.module.js', 'text/javascript; charset=utf-8']],
  ['/landing/vendor/three.core.js', ['vendor/three.core.js', 'text/javascript; charset=utf-8']],
  ['/landing/vendor/expedition-gltf.mjs', ['vendor/expedition-gltf.mjs', 'text/javascript; charset=utf-8']],
  ['/landing/vendor/basis/basis_transcoder.js', ['vendor/basis/basis_transcoder.js', 'text/javascript; charset=utf-8']],
  ['/landing/vendor/basis/basis_transcoder.wasm', ['vendor/basis/basis_transcoder.wasm', 'application/wasm']],
  ['/landing/media/nara.png', ['media/nara.png', 'image/png']],
  ['/landing/media/nara.webp', ['media/nara.webp', 'image/webp']],
  ['/landing/media/nara-wave.webp', ['media/nara-wave.webp', 'image/webp']],
  ['/landing/media/nara-peak.webp', ['media/nara-peak.webp', 'image/webp']],
  ['/landing/media/nara-map.webp', ['media/nara-map.webp', 'image/webp']],
  ['/landing/media/nara-stamp.webp', ['media/nara-stamp.webp', 'image/webp']],
  ['/landing/media/world-poster.png', ['media/world-poster.png', 'image/png']],
  ['/landing/media/world-poster.webp', ['media/world-poster.webp', 'image/webp']],
  ['/landing/media/asia-landcover.jpg', ['media/asia-landcover.jpg', 'image/jpeg']],
  ['/landing/media/asia-natural-earth.webp', ['media/asia-natural-earth.webp', 'image/webp']],
  ['/landing/media/asia-rock.jpg', ['media/asia-rock.jpg', 'image/jpeg']],
  ['/landing/media/regions/taj-mahal.webp', ['media/regions/taj-mahal.webp', 'image/webp']],
  ['/landing/media/regions/himalaya-nepal.webp', ['media/regions/himalaya-nepal.webp', 'image/webp']],
  ['/landing/media/regions/paro-bhutan.webp', ['media/regions/paro-bhutan.webp', 'image/webp']],
  ['/landing/media/regions/registan-uzbekistan.webp', ['media/regions/registan-uzbekistan.webp', 'image/webp']],
  ['/landing/media/regions/almaty-kazakhstan.webp', ['media/regions/almaty-kazakhstan.webp', 'image/webp']],
  ['/landing/media/regions/tianshan-kyrgyzstan.webp', ['media/regions/tianshan-kyrgyzstan.webp', 'image/webp']],
  ['/landing/icon.svg', ['icon.svg', 'image/svg+xml']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json; charset=utf-8']],
  ['/robots.txt', ['robots.txt', 'text/plain; charset=utf-8']],
  ['/landing/favicon.ico', ['favicon.ico', 'image/x-icon']],
  ['/favicon.ico', ['favicon.ico', 'image/x-icon']],
  ['/assets/geo/country-catalog.json', ['../assets/geo/country-catalog.json', 'application/json; charset=utf-8']],
  ['/assets/geo/asia-admin0.geojson', ['../assets/geo/asia-admin0.geojson', 'application/geo+json; charset=utf-8']],
  ['/assets/geo/asia-context.geojson', ['../assets/geo/asia-context.geojson', 'application/geo+json; charset=utf-8']],
]);

function atlasEncoding(header = '') {
  const weights = new Map();
  for (const entry of header.toLowerCase().split(',')) {
    const [coding, weight] = entry.trim().split(/\s*;\s*/, 2);
    const quality = weight === undefined ? 1 : Number(/^q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(weight)?.[1] ?? 0);
    weights.set(coding, Math.min(quality, weights.get(coding) ?? 1));
  }

  const wildcard = weights.get('*');
  const gzipQuality = weights.get('gzip') ?? wildcard ?? 0;
  const identity = weights.get('identity');
  if (gzipQuality > 0 && gzipQuality >= (identity ?? 0)) return 'gzip';
  return (identity ?? (wildcard === 0 ? 0 : 1)) > 0 ? 'identity' : null;
}

function parseEnvValue(source, key) {
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    if (line.slice(0, eq).trim() !== key) continue;
    return line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
  }
  return '';
}

async function resolveGoogleClientId() {
  const fromEnv = String(globalThis.process?.env?.GOOGLE_CLIENT_ID ?? '').trim();
  if (fromEnv) return fromEnv;
  try {
    const dotEnv = await readFile(new URL('../.env', import.meta.url), 'utf8');
    return parseEnvValue(dotEnv, 'GOOGLE_CLIENT_ID');
  } catch {
    return '';
  }
}

function injectGoogleClientId(html, clientId) {
  if (!clientId) return html;
  const escaped = clientId.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return html.replace(
    /<meta\s+name="google-client-id"\s+content="[^"]*">/i,
    `<meta name="google-client-id" content="${escaped}">`,
  );
}

function listen(server, port, bindHost = host) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve();
    };
    server.once('error', onError).once('listening', onListening).listen(port, bindHost);
  });
}

function resolveRequestLocale(request) {
  const rawUrl = String(request?.url || '');
  const qIdx = rawUrl.indexOf('?');
  if (qIdx >= 0) {
    const lang = new URLSearchParams(rawUrl.slice(qIdx + 1)).get('lang');
    if (lang === 'en') return 'en';
    if (lang === 'id') return 'id';
  }
  const cookie = String(request?.headers?.cookie || '');
  const m = /(?:^|;\s*)sapa_locale=(en|id)(?:;|$)/i.exec(cookie);
  return m && m[1].toLowerCase() === 'en' ? 'en' : 'id';
}

async function serveProfilRoute(pathname, request, response) {
  const method = request.method;
  const locale = resolveRequestLocale(request);
  const jpTopic = /^\/profil\/jepang\/(jelajah|budaya|bahasa)\/?$/.exec(pathname)?.[1];
  if (jpTopic) {
    try {
      const { renderJapanTopicPage } = await import('./profile/japan-topics.mjs');
      const rendered = renderJapanTopicPage(jpTopic);
      if (rendered) {
        response.writeHead(rendered.status, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Length': Buffer.byteLength(rendered.html),
        });
        response.end(method === 'HEAD' ? undefined : rendered.html);
        return;
      }
    } catch {
      response.writeHead(500).end();
      return;
    }
  }
  const slug = /^\/profil\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/.exec(pathname)?.[1] ?? '';
  try {
    const { renderCountryProfile } = await import('./profile.mjs');
    const { status, html } = await renderCountryProfile(slug, { locale });
    response.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(html),
    });
    response.end(method === 'HEAD' ? undefined : html);
  } catch {
    response.writeHead(500).end();
  }
}

function writeJsonResponse(response, method, status, body) {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body, 'utf8');
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': bytes.length });
  response.end(method === 'HEAD' ? undefined : bytes);
}

async function serveProfileJsonRoute(pathname, method, response) {
  if (pathname === '/landing/profile/index.json' || pathname === '/landing/profile/en/index.json') {
    try {
      const { renderProfileIndex } = await import('./profile.mjs');
      writeJsonResponse(response, method, 200, JSON.stringify(await renderProfileIndex()));
    } catch { response.writeHead(500).end(); }
    return true;
  }
  const profileData = profileDataPath.exec(pathname);
  if (profileData) {
    try {
      const [, langPrefix, kind, countryId] = profileData;
      const locale = langPrefix === 'en' ? 'en' : 'id';
      const { renderCountryCard, renderCountryBasics } = await import('./profile.mjs');
      const data = await (kind === 'basics' ? renderCountryBasics : renderCountryCard)(countryId, { locale });
      if (!data) response.writeHead(404).end();
      else writeJsonResponse(response, method, 200, JSON.stringify(data));
    } catch { response.writeHead(500).end(); }
    return true;
  }
  const dossierMatch = profileDossierPath.exec(pathname);
  const dossierId = dossierMatch?.[2];
  if (!dossierId) return false;
  const isEn = dossierMatch?.[1] === 'en';
  try {
    let body;
    if (isEn) {
      try {
        body = await readFile(new URL(`../assets/dossiers-en/${dossierId}.json`, import.meta.url));
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
    }
    if (!body) body = await readFile(new URL(`../assets/dossiers/${dossierId}.json`, import.meta.url));
    writeJsonResponse(response, method, 200, body);
  } catch (error) {
    if (error.code === 'ENOENT') writeJsonResponse(response, method, 404, JSON.stringify({ error: 'dossier tidak ditemukan', id: dossierId }));
    else response.writeHead(500).end();
  }
  return true;
}

function isCompressibleContentType(contentType) {
  return /^(?:text\/(?:css|javascript)|application\/(?:json|geo\+json|javascript)|image\/svg\+xml)/i.test(contentType);
}

function isCacheableBinaryAsset(contentType) {
  return /^(?:audio\/|image\/|font\/|model\/|application\/(?:wasm|octet-stream))/i.test(contentType);
}

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

let cachedSitemapXml = null;
async function buildSitemapXml(siteOrigin) {
  if (cachedSitemapXml && cachedSitemapXml.origin === siteOrigin) return cachedSitemapXml.xml;
  const { countrySlug } = await import('./profile/slug.mjs');
  const catalog = JSON.parse(await readFile(new URL('../assets/geo/country-catalog.json', import.meta.url), 'utf8'));
  const paths = [
    '/landing/',
    '/masuk',
    '/dashboard',
    ...catalog.countries.map(c => `/profil/${countrySlug(c.name)}`),
    '/profil/jepang/jelajah',
    '/profil/jepang/budaya',
    '/profil/jepang/bahasa',
  ];
  const entries = paths.map(p => `  <url><loc>${escapeXml(siteOrigin + p)}</loc></url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
  cachedSitemapXml = { origin: siteOrigin, xml };
  return xml;
}

function wantsHtmlNotFound(pathname, request) {
  if (!pathname || pathname.startsWith('/api/') || pathname.startsWith('/assets/') || pathname.startsWith('/landing/')) return false;
  if (/\.[a-z0-9]{1,8}$/i.test(pathname)) return false;
  const accept = String(request.headers.accept ?? '');
  return !accept || accept.includes('text/html') || accept.includes('*/*');
}

async function serveNotFoundHtml(method, request, response) {
  try {
    const { renderNotFoundPage } = await import('./profile.mjs');
    const html = renderNotFoundPage({ locale: resolveRequestLocale(request) });
    response.writeHead(404, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': Buffer.byteLength(html),
    });
    response.end(method === 'HEAD' ? undefined : html);
  } catch {
    response.writeHead(404).end();
  }
}

async function serveStaticPreviewRoute(pathname, request, response) {
  const photo = profilePhotoPath.exec(pathname)?.[1];
  const countryPhoto = countryPhotoPath.exec(pathname)?.[1];
  const audioClip = audioClipPath.exec(pathname)?.[1];
  const deskAsset = deskAssetPath.exec(pathname);
  const deskMimeMap = {
    glb: 'model/gltf-binary',
    gltf: 'model/gltf+json',
    bin: 'application/octet-stream',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
    png: 'image/png',
  };
  const deskMime = deskAsset ? (deskMimeMap[deskAsset[2].toLowerCase()] || 'application/octet-stream') : '';
  const mgAsset = minigameAssetPath.exec(pathname);
  const mgMime = mgAsset
    ? (mgAsset[2] === 'png'
      ? 'image/png'
      : (mgAsset[2] === 'webp'
        ? 'image/webp'
        : (mgAsset[2] === 'mp3'
          ? 'audio/mpeg'
          : (mgAsset[2] === 'json' ? 'application/json; charset=utf-8' : 'model/gltf-binary'))))
    : '';
  const gsFile = globeskipAssetPath.exec(pathname)?.[1] ?? '';
  const gsAsset = gsFile && !gsFile.includes('..') && !gsFile.includes('//')
    ? [gsFile, globeskipMimeTypes[gsFile.slice(gsFile.lastIndexOf('.') + 1)]]
    : null;
  const route = photo
    ? [photo, 'image/webp']
    : countryPhoto
      ? [countryPhoto, 'image/webp']
      : audioClip
        ? [audioClip, 'audio/mpeg']
        : pathname === audioManifestPath
          ? ['media/audio/manifest.json', 'application/json; charset=utf-8']
          : deskAsset
            ? [deskAsset[1], deskMime]
            : (mgAsset ? [mgAsset[1], mgMime] : (gsAsset ?? routes.get(pathname)));
  if (!route) {
    if (wantsHtmlNotFound(pathname, request)) { await serveNotFoundHtml(request.method, request, response); return; }
    response.writeHead(404).end();
    return;
  }
  const [file, contentType] = route;
  if (isCacheableBinaryAsset(contentType)) {
    response.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
  }
  const isStrictAtlas = pathname === '/assets/geo/asia-admin0.geojson';
  let encoding = 'identity';
  if (isStrictAtlas) {
    response.setHeader('Vary', 'Accept-Encoding');
    encoding = atlasEncoding(request.headers['accept-encoding']);
    if (!encoding) { response.writeHead(406).end(); return; }
  } else if (isCompressibleContentType(contentType)) {
    response.setHeader('Vary', 'Accept-Encoding');
    encoding = atlasEncoding(request.headers['accept-encoding']) === 'gzip' ? 'gzip' : 'identity';
  }
  try {
    const fileUrl = new URL(file, import.meta.url);
    const isStaticText = isCompressibleContentType(contentType) && !contentType.startsWith('text/html');
    const supportsEtag = isCacheableBinaryAsset(contentType) || isStrictAtlas || pathname === '/landing/world-elevation.json' || isStaticText;
    let fileEtag = '';
    if (supportsEtag && !request.headers.range) {
      const meta = await stat(fileUrl);
      fileEtag = `W/"${meta.size}-${Math.floor(meta.mtimeMs)}"`;
      response.setHeader('ETag', fileEtag);
      if (!isCacheableBinaryAsset(contentType) && !isStrictAtlas) response.setHeader('Cache-Control', 'no-cache');
      const inm = request.headers['if-none-match'];
      if (typeof inm === 'string' && inm.split(',').some(tag => tag.trim() === fileEtag)) {
        response.writeHead(304).end();
        return;
      }
    }
    const gzipKey = (encoding === 'gzip' && fileEtag) ? `${fileUrl.href}|${fileEtag}` : '';
    const cachedGz = gzipKey ? getCachedGzip(gzipKey) : null;
    let body;
    if (cachedGz) {
      body = cachedGz;
      response.setHeader('Content-Encoding', 'gzip');
    } else {
      body = await readFile(fileUrl);
      if (file === 'auth.html') {
        const googleClientId = await resolveGoogleClientId();
        if (googleClientId) body = Buffer.from(injectGoogleClientId(body.toString('utf8'), googleClientId), 'utf8');
      }
      if (encoding === 'gzip' && (isStrictAtlas || body.length >= 1024)) {
        const rawLen = body.length;
        body = await compress(body, { level: 4 });
        if (gzipKey && rawLen <= GZIP_CACHE_MAX_RAW_BYTES) setCachedGzip(gzipKey, body);
        response.setHeader('Content-Encoding', 'gzip');
      }
    }
    if (contentType === 'audio/mpeg') {
      response.setHeader('Accept-Ranges', 'bytes');
      const rangeHeader = request.headers.range;
      const rangeMatch = typeof rangeHeader === 'string' ? /^bytes=(\d*)-(\d*)$/.exec(rangeHeader) : null;
      if (rangeMatch && request.method === 'GET') {
        const start = rangeMatch[1] ? Number(rangeMatch[1]) : 0;
        const end = rangeMatch[2] ? Math.min(body.length - 1, Number(rangeMatch[2])) : body.length - 1;
        if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && start < body.length) {
          const slice = body.subarray(start, end + 1);
          response.writeHead(206, {
            'Content-Type': contentType,
            'Content-Range': `bytes ${start}-${end}/${body.length}`,
            'Content-Length': slice.length,
          });
          response.end(slice);
          return;
        }
        response.writeHead(416, { 'Content-Range': `bytes */${body.length}` }).end();
        return;
      }
    }
    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': body.length });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? (file === 'favicon.ico' ? 204 : 404) : 500).end();
  }
}

export async function startPreviewServer({
  port = 0,
  host: bindHost = host,
  tokenRouterKey,
  tokenHarborKey,
  naraProviderUrl = process.env.NARA_PROVIDER_URL,
  naraAiModel = process.env.NARA_AI_MODEL,
  geminiApiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
  geminiTtsModel = process.env.GEMINI_TTS_MODEL,
  authOptions = {},
} = {}) {
  const preferred = Number(port);
  if (!Number.isInteger(preferred) || preferred < 0 || preferred > 65535) {
    throw new RangeError('PORT harus berupa bilangan bulat antara 0 dan 65535.');
  }

  const resolvedAiKey = (
    tokenHarborKey !== undefined ? tokenHarborKey
      : tokenRouterKey !== undefined ? tokenRouterKey
        : (process.env.TOKENHARBOR_API_KEY || process.env.TOKENROUTER_API_KEY || '')
  ).trim();
  const naraStudy = createNaraStudyHandler({
    apiKey: resolvedAiKey,
    providerUrl: naraProviderUrl?.trim(),
    model: naraAiModel?.trim(),
  });
  const geminiVoice = createGeminiVoiceHandler({
    apiKey: geminiApiKey?.trim(),
    model: geminiTtsModel?.trim(),
  });
  const authHandler = createAuthHandler(authOptions);
  const adminHandler = createAdminHandler(authHandler.ctx, {
    naraStudyAi: Boolean(resolvedAiKey),
    geminiVoice: Boolean(geminiApiKey?.trim()),
  });
  const server = createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    if (request.headers['x-forwarded-proto'] === 'https' || request.socket?.encrypted) {
      response.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    const pathname = request.url?.split('?', 1)[0];
    const isAdminRoute = pathname === '/admin' || pathname?.startsWith('/admin/') || pathname?.startsWith('/api/admin/');
    const isAuthRoute = pathname?.startsWith('/api/auth/');
    if (isAdminRoute || pathname?.startsWith('/api/')) {
      response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      response.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    response.setHeader('Content-Security-Policy', isAdminRoute ? ADMIN_CSP : (isAuthRoute ? AUTH_CSP : APP_3D_CSP));
    if (pathname?.startsWith('/api/auth/')) { await authHandler(pathname, request, response); return; }
    if (pathname === '/api/site-banner' || pathname === '/api/reports' || pathname === '/api/reports/mine' || pathname?.startsWith('/api/admin/')) { await adminHandler(pathname, request, response); return; }
    if (pathname === '/api/capabilities') {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }
      const payload = JSON.stringify({
        naraStudyAi: Boolean(resolvedAiKey),
        geminiVoice: Boolean(geminiApiKey?.trim()),
      });
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(payload),
      });
      response.end(request.method === 'HEAD' ? undefined : payload);
      return;
    }
    if (pathname === '/api/nara-study') { await naraStudy(request, response); return; }
    if (pathname === '/api/gemini-voice') { await geminiVoice(request, response); return; }
    if (request.method !== 'GET' && request.method !== 'HEAD') { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    if (pathname === '/' || pathname === '/landing' || pathname === '/landing/index.html') { response.writeHead(302, { Location: '/landing/' }).end(); return; }
    if (pathname === '/sitemap.xml') {
      const configured = String(globalThis.process?.env?.SITE_URL ?? '').trim().replace(/\/+$/, '');
      const siteOrigin = /^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(configured)
        ? configured
        : `http://${bindHost}:${server.address().port}`;
      const xml = await buildSitemapXml(siteOrigin);
      response.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'Content-Length': Buffer.byteLength(xml) });
      response.end(request.method === 'HEAD' ? undefined : xml);
      return;
    }
    if (pathname === '/robots.txt') {
      const configured = String(globalThis.process?.env?.SITE_URL ?? '').trim().replace(/\/+$/, '');
      const siteOrigin = /^https?:\/\/[a-z0-9.-]+(?::\d{1,5})?$/i.test(configured)
        ? configured
        : `http://${bindHost}:${server.address().port}`;
      const robots = `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nSitemap: ${siteOrigin}/sitemap.xml\n`;
      response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(robots) });
      response.end(request.method === 'HEAD' ? undefined : robots);
      return;
    }
    if (pathname === '/profil' || pathname?.startsWith('/profil/')) { await serveProfilRoute(pathname, request, response); return; }
    if (await serveProfileJsonRoute(pathname, request.method, response)) return;
    await serveStaticPreviewRoute(pathname, request, response);
  });

  for (let portToTry = preferred; portToTry <= Math.min(preferred + 9, 65535); portToTry++) {
    try { await listen(server, portToTry, bindHost); break; } catch (error) { if (error.code !== 'EADDRINUSE') throw error; }
  }
  if (!server.listening) await listen(server, 0, bindHost);

  const url = 'http://' + bindHost + ':' + server.address().port + '/landing/';
  const close = () => new Promise((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
  return { server, url, close, authCtx: authHandler.ctx };
}

const cli = globalThis.process;
if (cli?.argv[1] && import.meta.url === pathToFileURL(cli.argv[1]).href) {
  let tokenHarborKey = (cli.env.TOKENHARBOR_API_KEY || cli.env.TOKENROUTER_API_KEY || '').trim();
  let naraProviderUrl = (cli.env.NARA_PROVIDER_URL || '').trim();
  let naraAiModel = (cli.env.NARA_AI_MODEL || '').trim();
  let geminiApiKey = (cli.env.GEMINI_API_KEY || cli.env.GOOGLE_API_KEY || '').trim();
  let geminiTtsModel = (cli.env.GEMINI_TTS_MODEL || '').trim();
  let googleClientId = (cli.env.GOOGLE_CLIENT_ID || '').trim();
  let smtpHost = (cli.env.SMTP_HOST || 'smtp.gmail.com').trim();
  let smtpPort = Number(cli.env.SMTP_PORT || 465);
  let smtpUser = (cli.env.SMTP_USER || '').trim();
  let smtpPass = (cli.env.SMTP_PASS || '').trim();
  let smtpFrom = (cli.env.SMTP_FROM || '').trim();
  let resendApiKey = (cli.env.RESEND_API_KEY || '').trim();
  let authSessionSecret = (cli.env.AUTH_SESSION_SECRET || '').trim();
  let authGmailOnly = cli.env.AUTH_GMAIL_ONLY !== '0';
  let adminEmail = (cli.env.ADMIN_EMAIL || '').trim();
  let adminPassword = (cli.env.ADMIN_PASSWORD || '').trim();
  let adminName = (cli.env.ADMIN_NAME || '').trim();
  let envPort = '';
  try {
    const dotEnv = await readFile(new URL('../.env', import.meta.url), 'utf8');
    if (!tokenHarborKey) tokenHarborKey = parseEnvValue(dotEnv, 'TOKENHARBOR_API_KEY') || parseEnvValue(dotEnv, 'TOKENROUTER_API_KEY');
    if (!naraProviderUrl) naraProviderUrl = parseEnvValue(dotEnv, 'NARA_PROVIDER_URL');
    if (!naraAiModel) naraAiModel = parseEnvValue(dotEnv, 'NARA_AI_MODEL');
    if (!geminiApiKey) geminiApiKey = parseEnvValue(dotEnv, 'GEMINI_API_KEY') || parseEnvValue(dotEnv, 'GOOGLE_API_KEY');
    if (!geminiTtsModel) geminiTtsModel = parseEnvValue(dotEnv, 'GEMINI_TTS_MODEL');
    if (!googleClientId) googleClientId = parseEnvValue(dotEnv, 'GOOGLE_CLIENT_ID');
    if (!cli.env.SMTP_HOST) smtpHost = parseEnvValue(dotEnv, 'SMTP_HOST') || smtpHost;
    if (!cli.env.SMTP_PORT) smtpPort = Number(parseEnvValue(dotEnv, 'SMTP_PORT') || smtpPort);
    if (!smtpUser) smtpUser = parseEnvValue(dotEnv, 'SMTP_USER');
    if (!smtpPass) smtpPass = parseEnvValue(dotEnv, 'SMTP_PASS');
    if (!smtpFrom) smtpFrom = parseEnvValue(dotEnv, 'SMTP_FROM');
    if (!resendApiKey) resendApiKey = parseEnvValue(dotEnv, 'RESEND_API_KEY');
    if (!authSessionSecret) authSessionSecret = parseEnvValue(dotEnv, 'AUTH_SESSION_SECRET');
    if (!adminEmail) adminEmail = parseEnvValue(dotEnv, 'ADMIN_EMAIL');
    if (!adminPassword) adminPassword = parseEnvValue(dotEnv, 'ADMIN_PASSWORD');
    if (!adminName) adminName = parseEnvValue(dotEnv, 'ADMIN_NAME');
    envPort = parseEnvValue(dotEnv, 'PORT');
    if (cli.env.AUTH_GMAIL_ONLY === undefined) {
      const envGmail = parseEnvValue(dotEnv, 'AUTH_GMAIL_ONLY');
      if (envGmail === '0') authGmailOnly = false;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') cli.stderr.write('Konfigurasi .env tidak dapat dibaca.\n');
  }
  const repoRoot = fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]+$/, '');
  const isCloudRuntime = Boolean(
    cli.env.K_SERVICE
    || cli.env.RAILWAY_ENVIRONMENT
    || cli.env.RENDER
    || cli.env.FLY_APP_NAME
    || cli.env.DYNO
  );
  const bindHost = cli.env.HOST?.trim() || (isCloudRuntime ? '0.0.0.0' : host);
  const { url, close } = await startPreviewServer({
    port: cli.env.PORT?.trim() || envPort || 3000,
    host: bindHost,
    tokenHarborKey,
    naraProviderUrl,
    naraAiModel,
    geminiApiKey,
    geminiTtsModel,
    authOptions: {
      storePath: join(repoRoot, '.local', 'auth-store.json'),
      auditLogPath: join(repoRoot, '.local', 'security-audit.log'),
      ...(authSessionSecret ? { sessionSecret: authSessionSecret } : {}),
      ...(adminEmail && adminPassword ? { ownerEmail: adminEmail, ownerPassword: adminPassword, ownerName: adminName || 'Owner Sapa Asia' } : {}),
      gmailOnly: authGmailOnly,
      googleClientId,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPass,
      smtpFrom,
      resendApiKey,
    },
  });
  const statePath = join(tmpdir(), 'sapa-asia-server.json');
  try {
    writeFileSync(statePath, JSON.stringify({ pid: cli.pid, url, root: repoRoot }), 'utf8');
  } catch { /* Non-fatal if temp state cannot be written */ }
  const cleanupState = () => {
    try {
      rmSync(statePath, { force: true });
    } catch { /* Ignore */ }
  };
  cli.once('exit', cleanupState);
  for (const sig of ['SIGINT', 'SIGTERM']) {
    cli.once(sig, () => {
      cleanupState();
      void close().finally(() => cli.exit(0));
    });
  }
  cli.stdout.write(url + '\n');
}
