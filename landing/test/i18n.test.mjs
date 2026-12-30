import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COUNTRY_NAME_EN, REGION_EN, UI_ATTR_EN, UI_TEXT_EN } from '../i18n-dict.mjs';
import {
  FLAG_EN_SVG,
  FLAG_ID_SVG,
  applyLocale,
  getLocale,
  normalizeLocale,
  profileDataBase,
  registerTranslationLayer,
  renderLocaleSwitchHtml,
  translateString,
} from '../i18n.mjs';
import { MG_REGEX_EN, MG_TEXT_EN } from '../minigames/mg-i18n-en.mjs';
import { formatExplorerCoachHint } from '../explorer-onboarding.mjs';
import { formatContextRibbonText } from '../nara-context-tracker.mjs';
import { renderCountryBasics, renderCountryProfile, renderNotFoundPage } from '../profile.mjs';
import { startPreviewServer } from '../preview.mjs';

test('i18n provides crisp inline SVG flags with zero emoji icons', () => {
  assert.match(FLAG_ID_SVG, /^<svg\b/);
  assert.match(FLAG_EN_SVG, /^<svg\b/);
  assert.equal(/[\u{1F1E6}-\u{1F1FF}]/u.test(FLAG_ID_SVG + FLAG_EN_SVG), false);
  const html = renderLocaleSwitchHtml({ variant: 'light' });
  assert.ok(html.indexOf('data-set-locale="id"') < html.indexOf('data-set-locale="en"'));
  assert.match(html, /locale-switch--light/);
});

test('i18n dictionary translates UI strings, attrs, regions, countries, and regex patterns cleanly', () => {
  assert.equal(normalizeLocale('en-US'), 'en');
  assert.equal(normalizeLocale('id-ID'), 'id');
  assert.equal(normalizeLocale(''), 'id');
  assert.equal(translateString('Cari negara', 'en'), 'Search countries');
  assert.equal(translateString('Cari negara', 'id'), 'Cari negara');
  assert.equal(translateString('Asia Tenggara', 'en'), 'Southeast Asia');
  assert.equal(translateString('Jepang', 'en'), 'Japan');
  assert.equal(translateString('Langkah 2 dari 4', 'en'), 'Step 2 of 4');
  assert.equal(translateString('Semua (48)', 'en'), 'All (48)');
  assert.equal(translateString('Lanjut: Quest Jepang →', 'en'), 'Next: Japan Quest →');
  assert.equal(translateString('Musik aktif: Market Day (klik untuk mematikan)', 'en'), 'Music on: Market Day (click to mute)');
  assert.equal(translateString('  Masuk  ', 'en'), '  Sign in  ');
  assert.equal(translateString('Pulau', 'en'), 'Island');
  assert.equal(translateString('Meja', 'en'), 'Desk');
  assert.equal(translateString('34° LU · 103° BT', 'en'), '34° N · 103° E');
  assert.equal(translateString('Markas Kolektor · Perunggu · Lv. 1 · 0 XP', 'en'), 'Collector Desk · Bronze · Lv. 1 · 0 XP');
  assert.equal(translateString('0 stempel · Perunggu', 'en'), '0 stamps · Bronze');
  assert.equal(translateString('Tier Perunggu · Tersinkron ke akun', 'en'), 'Bronze Tier · Synced to account');
  assert.equal(translateString('Lv. 1 · Awal Ekspedisi', 'en'), 'Lv. 1 · Expedition Start');
  assert.equal(translateString('0 / 100 XP menuju Lv. 2 (sisa 100 XP)', 'en'), '0 / 100 XP to Lv. 2 (100 XP left)');
  assert.equal(translateString('18–24 tahun · 10 menit / hari · Asia Tenggara', 'en'), '18–24 yrs · 10 min / day · Southeast Asia');
  assert.equal(translateString('Sesi ini · baru saja', 'en'), 'This session · just now');
  assert.equal(translateString('Kualitas 3D', 'en'), '3D Quality');
  assert.equal(translateString('Ringan menghemat GPU', 'en'), 'Lite saves GPU power');
  assert.equal(translateString('Otomatis', 'en'), 'Auto');
  assert.equal(translateString('Ringan', 'en'), 'Lite');

  for (const [k, v] of Object.entries({ ...UI_TEXT_EN, ...UI_ATTR_EN, ...REGION_EN, ...COUNTRY_NAME_EN })) {
    assert.ok(k.length > 0 && typeof v === 'string' && v.trim().length > 0, `Empty translation for ${k}`);
  }
  for (const [k, v] of Object.entries(REGION_EN)) {
    assert.equal(translateString(k, 'en'), v, `REGION_EN key "${k}" must not be shadowed in UI_TEXT_EN`);
  }
  for (const [k, v] of Object.entries(COUNTRY_NAME_EN)) {
    assert.equal(translateString(k, 'en'), v, `COUNTRY_NAME_EN key "${k}" must not be shadowed in UI_TEXT_EN`);
  }
  assert.ok(Object.keys(COUNTRY_NAME_EN).length >= 48);
  assert.equal(profileDataBase('en'), '/landing/profile/en');
  assert.equal(profileDataBase('id'), '/landing/profile');
  assert.equal(applyLocale('id', { persist: false }), 'id');
  assert.equal(getLocale(), 'id');
});

test('EN mode eliminates leaked Indonesian coach, ribbon, badge, region, and regex regressions', () => {
  assert.equal(translateString('Asia Timur', 'en'), 'East Asia');
  assert.equal(translateString('Asia Selatan', 'en'), 'South Asia');
  assert.equal(translateString('Asia Barat', 'en'), 'West Asia');
  assert.equal(translateString('Kartografer Budaya', 'en'), 'Culture Cartographer');
  assert.equal(translateString('Tahap 01: Jelajahi 48 negara di Atlas', 'en'), 'Stage 01: Explore 48 countries in Atlas');
  assert.equal(translateString('Dengar sapaan', 'en'), 'Play greeting');
  assert.equal(translateString('Dengar sapaan Bahasa Korea', 'en'), 'Play Korean greeting');
  assert.equal(translateString('Jepang (JPN)', 'en'), 'Japan (JPN)');
  assert.equal(translateString('Ramallah / Yerusalem Timur · Arabic', 'en'), 'Ramallah / East Jerusalem · Arabic');
  assert.equal(translateString('Temukan minimal 1 artefak Pulau 3D', 'en'), 'Find at least 1 artifact on Island 3D');
  assert.equal(translateString('1 kartu SRS siap diulas hari ini', 'en'), '1 SRS card ready to review today');
  assert.equal(translateString('Membuka China di Atlas 3D', 'en'), 'Opened China in 3D Atlas');
  assert.equal(translateString('Level 1 Awal Ekspedisi, 5 XP total. Buka kalender belajar.', 'en'), 'Level 1 Expedition Start, 5 total XP. Open study calendar.');
  assert.equal(translateString('Nyalakan musik latar (auto-pelan saat audio sapaan diputar)', 'en'), 'Turn on background music (auto-ducks during voice clips)');

  applyLocale('en', { persist: false });
  try {
    const hint = formatExplorerCoachHint({ goal: 'explore', archetype: 'Kartografer Budaya', startingRegion: 'Asia Timur', dailyMinutes: 10 });
    assert.equal(hint, 'As a Culture Cartographer, explore East Asia culture for your 10-min goal.');
    const ribbon = formatContextRibbonText({
      level: 5,
      negaraDibuka: 21,
      srsJatuhTempo: 1,
      catatanSalah: ['Salah Pos 01 Jepang: Etika'],
      aktivitasTerbaru: ['Membuka China di Atlas 3D'],
    });
    assert.equal(ribbon, 'Lv. 5 · 21/48 countries · 1 SRS card due · 1 mistake note · Latest: Opened China in 3D Atlas');
  } finally {
    applyLocale('id', { persist: false });
  }
});

test('registerTranslationLayer integrates minigame EN dictionary, straight quotes, and regex layers', () => {
  registerTranslationLayer(MG_TEXT_EN, MG_REGEX_EN);
  assert.equal(translateString('Nyalakan Pesta Puncak Festival!', 'en'), 'Light the Grand Festival Finale!');
  assert.equal(translateString('"Tugas Aktif"', 'en'), '"Active Quest"');
  assert.equal(translateString('Nyalakan Pesta Puncak Festival!', 'id'), 'Nyalakan Pesta Puncak Festival!');
  assert.ok(Object.keys(MG_TEXT_EN).length >= 1000);
});

test('localized English profiles, basics, and preview routes serve full English content while keeping native scripts', async () => {
  const basicsEn = await renderCountryBasics('CHN', { locale: 'en' });
  assert.ok(basicsEn);
  assert.equal(basicsEn.name, 'China');
  assert.equal(basicsEn.region, 'East Asia');
  assert.equal(basicsEn.complete, true);
  assert.equal(basicsEn.subjects[0].label, 'Geography');
  assert.match(basicsEn.summary, /Forbidden City/i);
  assert.equal(basicsEn.subjects.find(s => s.id === 'frasa')?.phrase?.script, '你好');

  const profileEn = await renderCountryProfile('china', { locale: 'en' });
  assert.equal(profileEn.status, 200);
  assert.match(profileEn.html, /<html lang="en">/);
  assert.match(profileEn.html, /Back to atlas/);
  assert.match(profileEn.html, /Forbidden City/i);
  assert.match(profileEn.html, />N<\/text>/);
  assert.match(profileEn.html, />Map<\/a>/);
  assert.match(profileEn.html, />Identity<\/a>/);
  assert.match(profileEn.html, />Same region<\/a>/);

  const notFoundEn = renderNotFoundPage({ locale: 'en' });
  assert.match(notFoundEn, /<html lang="en">/);
  assert.match(notFoundEn, /Page not found/);
  assert.match(notFoundEn, /Open 3D Atlas/);
  assert.match(notFoundEn, /Quick stops from 5 regions/);

  const preview = await startPreviewServer({ tokenRouterKey: '' });
  const origin = new URL(preview.url).origin;
  try {
    const enBasicsRes = await fetch(new URL('/landing/profile/en/basics/CHN.json', origin));
    assert.equal(enBasicsRes.status, 200);
    const enBasicsJson = await enBasicsRes.json();
    assert.equal(enBasicsJson.subjects[0].label, 'Geography');

    const enDossierRes = await fetch(new URL('/landing/profile/en/dossier/CHN.json', origin));
    assert.equal(enDossierRes.status, 200);
    const enDossierJson = await enDossierRes.json();
    assert.equal(enDossierJson.id, 'CHN');

    const enProfileRes = await fetch(new URL('/profil/china', origin), {
      headers: { Cookie: 'sapa_locale=en' },
    });
    assert.equal(enProfileRes.status, 200);
    const html = await enProfileRes.text();
    assert.match(html, /<html lang="en">/);
    assert.match(html, /Country identity/);
  } finally {
    await preview.close();
  }
});
