import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import { countrySlug } from './profile/slug.mjs';
import { getNaraPose } from './nara-companion.mjs';
import { clearOpenedPostcards } from './expedition-collector.mjs';

const NOTES_STORAGE_PREFIX = 'sapa-asia.expedition-notes.v1.';
const STAMPS_STORAGE_PREFIX = 'sapa-asia.expedition-stamps.v1.';
export const REGIONS = ['Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];
export const QUICK_DESK_IDS = ['IDN', 'THA', 'KOR', 'JPN', 'SAU', 'IND'];

const SPEAKER_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;
const STAMP_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20h14M6 16h12v2H6v-2Zm4-2V9a2 2 0 1 1 4 0v5"/></svg>`;

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export function loadPersonalNotes(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_STORAGE_PREFIX + (userId || 'guest')) || '[]');
    return Array.isArray(raw) ? raw.filter(n => n && typeof n.text === 'string' && n.text.trim()) : [];
  } catch {
    return [];
  }
}

export function savePersonalNotes(userId, notes) {
  try {
    localStorage.setItem(NOTES_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify(notes.slice(0, 40)));
  } catch {
    // Ignore storage quota errors.
  }
}

export function loadDeskStamps(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(STAMPS_STORAGE_PREFIX + (userId || 'guest')) || '[]');
    return Array.isArray(raw) ? [...new Set(raw.filter(id => typeof id === 'string' && /^[A-Z]{3}$/.test(id)))] : [];
  } catch {
    return [];
  }
}

export function saveDeskStamps(userId, ids) {
  try {
    localStorage.setItem(STAMPS_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage quota errors.
  }
}

export function clearExpeditionNotes(userId) {
  try {
    localStorage.removeItem(NOTES_STORAGE_PREFIX + (userId || 'guest'));
    localStorage.removeItem(STAMPS_STORAGE_PREFIX + (userId || 'guest'));
    clearOpenedPostcards(userId);
  } catch {
    // Ignore storage errors.
  }
}

export function playWoodenStampSfx() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now + 0.36);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.5);
    thudGain.gain.setValueAtTime(0.001, now + 0.36);
    thudGain.gain.exponentialRampToValueAtTime(0.18, now + 0.38);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
    thud.connect(thudGain).connect(ctx.destination);
    thud.start(now + 0.36);
    thud.stop(now + 0.56);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(659.25, now + 0.44);
    chime.frequency.setValueAtTime(880, now + 0.54);
    chimeGain.gain.setValueAtTime(0.001, now + 0.44);
    chimeGain.gain.exponentialRampToValueAtTime(0.06, now + 0.46);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
    chime.connect(chimeGain).connect(ctx.destination);
    chime.start(now + 0.44);
    chime.stop(now + 0.8);
    window.setTimeout(() => { void ctx.close().catch(() => {}); }, 1000);
  } catch {
    // Audio playback is optional.
  }
}

export function cameraForArchive(tab) {
  if (!tab) return { pos: [0.05, 10.2, 9.5], look: [0.05, 0.05, 0.24] };
  if (tab === 'journal') return { pos: [-1.45, 5.2, 4.1], look: [-1.7, 0.14, 0.12] };
  if (tab === 'map') return { pos: [1.55, 5.2, 4.1], look: [1.35, 0.15, 0.05] };
  if (tab === 'postcards') return { pos: [1.35, 5.1, 6.0], look: [1.35, 0.08, 1.85] };
  return { pos: [5.05, 5.4, 5.1], look: [4.65, 0.15, 0.65] };
}

export function getCountryPhraseData(cid, dossier, exp) {
  const fact = ASIA_FACTS[cid];
  const dPhrase = dossier?.phrases?.[0] || null;
  return {
    script: dPhrase?.script || exp?.journal?.phraseScript || fact?.script || 'Halo',
    reading: dPhrase?.reading || exp?.journal?.phraseReading || fact?.reading || '',
    meaning: dPhrase?.meaning || exp?.journal?.phraseMeaning || fact?.meaning || '',
    lang: dPhrase?.lang || exp?.journal?.phraseLang || fact?.lang || 'id-ID',
    language: exp?.languageName || fact?.language || 'Bahasa Lokal',
  };
}

export function buildCountryStageStatus({ cid, visitedSet, savedSet, conqueredSet, deskStampSet, practicedSet }) {
  const hasLang = practicedSet.has(cid) || savedSet.has(cid);
  const hasQuest = conqueredSet.has(cid);
  const hasStamp = deskStampSet.has(cid) || hasQuest;
  const hasVisit = visitedSet.has(cid) || hasLang || hasQuest || hasStamp;
  return [
    { id: 'atlas', num: '01', label: 'Jelajah Atlas', done: hasVisit },
    { id: 'phrase', num: '02', label: 'Sapaan Lokal', done: hasLang },
    { id: 'quest', num: '03', label: 'Quest 10 Pos', done: hasQuest },
    { id: 'stamp', num: '04', label: 'Cap Paspor 3D', done: hasStamp },
  ];
}

export function computeRegionRows(catalog, visitedSet) {
  return REGIONS.map(region => {
    const list = catalog.filter(c => c.region === region);
    const done = list.filter(c => visitedSet.has(c.id)).length;
    return { region, total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
  });
}

export function buildCountrySelectOptions(catalog, focusId) {
  const byRegion = new Map(REGIONS.map(r => [r, []]));
  for (const item of catalog) {
    if (byRegion.has(item.region)) byRegion.get(item.region).push(item);
  }
  const groupsHtml = REGIONS.map(region => {
    const items = (byRegion.get(region) || []).sort((a, b) => a.name.localeCompare(b.name, 'id'));
    if (!items.length) return '';
    return `<optgroup label="${escapeHtml(region)}">${items.map(c =>
      `<option value="${escapeHtml(c.id)}"${focusId === c.id ? ' selected' : ''}>${escapeHtml(c.name)} (${escapeHtml(c.id)})</option>`
    ).join('')}</optgroup>`;
  }).join('');
  return `<option value=""${!focusId ? ' selected' : ''}>Semua 48 Negara Asia</option>${groupsHtml}`;
}

export function renderFocusStageRibbon({ focusCountry, stages, phrase, isStamped, isMobile }) {
  const doneCount = stages.filter(s => s.done).length;
  const cid = focusCountry.id;
  const hasLanguageCourse = expeditionCountriesById.has(cid);
  return `
    <div class="me-country-stage-card">
      <div class="me-country-stage-head">
        <div>
          <span class="me-kicker">Meja 3D Aktif · ${escapeHtml(focusCountry.region || 'Asia')}</span>
          <h3>${escapeHtml(focusCountry.name)} <small>(${escapeHtml(cid)})</small></h3>
        </div>
        <span class="me-stage-score">${doneCount}/4 tahap</span>
      </div>
      <div class="me-focus-greeting">
        <div>
          <strong>${escapeHtml(phrase.script)}</strong>
          <span>${escapeHtml(phrase.reading)}${phrase.meaning ? ` · “${escapeHtml(phrase.meaning)}”` : ''}</span>
        </div>
        <button type="button" class="me-audio-btn" data-speak-text="${escapeHtml(phrase.script)}" data-speak-lang="${escapeHtml(phrase.lang)}" aria-label="Dengar sapaan ${escapeHtml(focusCountry.name)}">${SPEAKER_ICON}</button>
      </div>
      <ol class="me-stage-list" aria-label="4 Tahap ekspedisi ${escapeHtml(focusCountry.name)}">
        ${stages.map(st => `<li data-done="${st.done ? 'true' : 'false'}"><span>${st.done ? '✓' : st.num}</span><strong>${escapeHtml(st.label)}</strong></li>`).join('')}
      </ol>
      <div class="me-stage-actions">
        <button type="button" class="me-btn-primary" id="me-stamp-focus-btn">${STAMP_ICON}<span>${isStamped ? `Cap Ulang ${escapeHtml(focusCountry.name)}` : `Cap Paspor ${escapeHtml(focusCountry.name)}`}</span></button>
        <button type="button" class="me-btn-secondary" data-open-quest-country="${escapeHtml(cid)}">Main Quest</button>
        ${hasLanguageCourse
          ? `<button type="button" class="me-btn-secondary" data-open-lang-from-stamp="${escapeHtml(cid)}">Ruang Bahasa</button>`
          : `<button type="button" class="me-btn-secondary" data-open-basics-country="${escapeHtml(cid)}">Bacaan Dasar</button>`}
        ${!isMobile ? `<button type="button" class="me-btn-ghost" data-open-atlas-country="${escapeHtml(cid)}">Lihat di Atlas</button>` : ''}
      </div>
    </div>`;
}

export function renderNaraCompanionHtml({ poseKey, title, copy, actionLabel = '', actionAttr = '' }) {
  const pose = getNaraPose(poseKey);
  return `
    <div class="me-nara-card" data-pose="${escapeHtml(poseKey)}">
      <img src="${escapeHtml(pose.src)}" alt="${escapeHtml(pose.alt)}" width="48" height="48">
      <div class="me-nara-copy">
        <strong>${escapeHtml(title)}</strong>
        <p>${escapeHtml(copy)}</p>
      </div>
      ${actionLabel ? `<button type="button" class="me-nara-action" ${actionAttr}>${escapeHtml(actionLabel)}</button>` : ''}
    </div>`;
}

export function buildNaraBannerConfig({ focusCtx, naraMood, stampNotice, mobile }) {
  if (!focusCtx) {
    return {
      poseKey: 'map',
      title: 'Nara · Meja 48 Negara Asia',
      copy: mobile
        ? 'Pilih 1 dari 48 negara di atas untuk melihat sapaan, tahapan misi, dan mengecap paspormu!'
        : 'Pilih salah satu dari 48 negara di atas: buku catatan, aksara, peta, dan paspor 3D ini ikut berubah seketika!',
      actionLabel: 'Acak 1 Negara',
      actionAttr: 'id="me-nara-random-country"',
    };
  }
  if (naraMood === 'stamp' || focusCtx.isStamped) {
    return {
      poseKey: 'stamp',
      title: `Nara · ${focusCtx.focusCountry.name} Tercap!`,
      copy: stampNotice || `Paspor ${focusCtx.focusCountry.name} sudah tercap! Coba pilih negara lain di atas untuk melanjutkan koleksi.`,
      actionLabel: 'Ganti negara acak',
      actionAttr: 'id="me-nara-random-country"',
    };
  }
  const reading = focusCtx.phrase.reading || focusCtx.phrase.script;
  const meaning = focusCtx.phrase.meaning || 'sapaan lokal';
  return {
    poseKey: 'wave',
    title: `Nara · ${focusCtx.focusCountry.name}`,
    copy: mobile
      ? `Sapaan ${focusCtx.focusCountry.name}: "${reading}" (${meaning}). Ketuk tombol untuk mengecap paspor!`
      : `Sapaan di buku 3D berubah ke "${reading}" (${meaning}). Klik stempel kayu untuk mengecap!`,
    actionLabel: mobile ? 'Cap Paspor' : 'Cap Paspor 3D',
    actionAttr: 'id="me-nara-stamp-now"',
  };
}

export function renderJournalTabHtml({ allPhrases, phraseFilter, notes, noteDraft, focusCtx, mobile }) {
  const filtered = phraseFilter === 'all' ? allPhrases : allPhrases.filter(p => p.source === phraseFilter);
  const focusPhraseHtml = focusCtx
    ? `<div class="me-focus-banner">${renderFocusStageRibbon({ ...focusCtx, isMobile: mobile })}</div>`
    : '';
  const phrasesHtml = filtered.length
    ? `<ul class="me-phrase-list">${filtered.map(item => `
        <li class="me-phrase-item">
          <div class="me-phrase-copy">
            <span class="me-phrase-meta">${escapeHtml(item.countryName)} · ${escapeHtml(item.sourceLabel)}</span>
            <strong>${escapeHtml(item.script)}</strong>
            <small>${escapeHtml(item.reading)}${item.reading && item.meaning ? ' · ' : ''}${item.meaning ? `“${escapeHtml(item.meaning)}”` : ''}</small>
          </div>
          <button type="button" class="me-audio-btn" data-speak-text="${escapeHtml(item.script)}" data-speak-lang="${escapeHtml(item.lang)}" aria-label="Dengar ${escapeHtml(item.reading || item.script)}">${SPEAKER_ICON}</button>
        </li>`).join('')}</ul>`
    : `<div class="me-empty-box"><strong>Belum ada frasa di daftar ini</strong><p>Pelajari topik di Ruang Bahasa atau simpan sapaan negara favoritmu di Atlas 3D.</p><div class="me-empty-actions"><button type="button" class="me-btn-primary" id="me-go-lang">Buka Ruang Bahasa</button><button type="button" class="me-btn-secondary" id="me-go-atlas-from-notes">Jelajah Atlas</button></div></div>`;
  const notesHtml = notes.length
    ? `<ul class="me-note-list">${notes.map(n => `<li class="me-note-item"><div><p>${escapeHtml(n.text)}</p><small>${escapeHtml(n.countryName ? `${n.countryName} · ` : '')}${escapeHtml(n.date || '')}</small></div><button type="button" class="me-note-del" data-del-note="${escapeHtml(n.id)}" aria-label="Hapus catatan">✕</button></li>`).join('')}</ul>`
    : `<p class="me-muted-line">Catatanmu ikut tertulis langsung di halaman kanan buku 3D.</p>`;

  return `
    ${focusPhraseHtml}
    <div class="me-panel-section">
      <div class="me-panel-head-copy"><span class="me-kicker">Arsip 01 · Buku Catatan 3D</span><h2>Catatan Frasa &amp; Jurnal</h2><p>Ganti negara di bilah atas untuk mengubah isi buku 3D, atau dengarkan koleksi frasamu di sini.</p></div>
      <div class="me-filter-row" role="group" aria-label="Saring koleksi frasa">
        <button type="button" class="me-filter-chip${phraseFilter === 'all' ? ' is-active' : ''}" data-phrase-filter="all">Semua (${allPhrases.length})</button>
        <button type="button" class="me-filter-chip${phraseFilter === 'learned' ? ' is-active' : ''}" data-phrase-filter="learned">Ruang Bahasa</button>
        <button type="button" class="me-filter-chip${phraseFilter === 'saved' ? ' is-active' : ''}" data-phrase-filter="saved">Tersimpan</button>
      </div>
      ${phrasesHtml}
    </div>
    <div class="me-panel-section me-notes-section">
      <div class="me-subhead"><h3>Catatan Perjalanan Pribadi</h3><span>${notes.length} catatan</span></div>
      <form class="me-note-form" id="me-note-form">
        <input type="text" id="me-note-input" class="me-note-input" maxlength="140" placeholder="Tulis catatanmu (langsung muncul di buku 3D)..." value="${escapeHtml(noteDraft)}" aria-label="Tulis catatan perjalanan pribadi">
        <button type="submit" class="me-btn-primary">Simpan</button>
      </form>
      ${notesHtml}
    </div>`;
}

export function renderMapTabHtml({ catalog, visitedSet, conqueredSet, counts, focusCtx, mobile }) {
  const regionRows = computeRegionRows(catalog, visitedSet);
  const visitedCountries = catalog.filter(c => visitedSet.has(c.id));
  return `
    ${focusCtx ? renderFocusStageRibbon({ ...focusCtx, isMobile: mobile }) : ''}
    <div class="me-panel-section">
      <div class="me-panel-head-copy"><span class="me-kicker">Arsip 02 · Peta 3D Dinamis</span><h2>Jejak 48 Negara Asia</h2><p>Peta di atas meja kayu menampilkan siluet asli negara yang kamu pilih, lengkap dengan 3 pin tahapan ekspedisi.</p></div>
      <div class="me-kpi-strip"><div><small>Negara dijelajahi</small><strong>${counts.visitedCount} / 48</strong></div><div><small>Ditaklukkan (Quest)</small><strong>${counts.questStampCount} / 48</strong></div></div>
      <div class="me-region-list">${regionRows.map(r => `<div class="me-region-row"><div class="me-region-meta"><span>${escapeHtml(r.region)}</span><strong>${r.done}/${r.total}</strong></div><div class="me-bar" aria-hidden="true"><i style="width:${r.pct}%"></i></div></div>`).join('')}</div>
    </div>
    <div class="me-panel-section">
      <div class="me-subhead"><h3>Negara dalam Jejakmu</h3><span>${visitedCountries.length} negara</span></div>
      ${visitedCountries.length
        ? `<div class="me-country-chips">${visitedCountries.map(c => `<button type="button" class="me-country-chip${conqueredSet.has(c.id) ? ' is-conquered' : ''}" data-focus-desk-country="${escapeHtml(c.id)}"><span>${conqueredSet.has(c.id) ? '★ ' : ''}${escapeHtml(c.name)}</span></button>`).join('')}</div>`
        : `<div class="me-empty-box"><strong>Belum ada jejak negara</strong><p>Pilih negara di bilah atas untuk langsung melihat peta 3D-nya, atau jelajahi Atlas 3D.</p></div>`}
      <div class="me-empty-actions"><button type="button" class="me-btn-primary" id="me-map-open-atlas">Buka Atlas 3D</button><button type="button" class="me-btn-secondary" id="me-map-open-quest">Main Quest</button></div>
    </div>`;
}

export function renderPassportTabHtml({ user, snap, progression, counts, legacy, catalogById, focusCtx, stampNotice }) {
  const initial = (user.name || 'P').trim().charAt(0).toUpperCase() || 'P';
  const totalXp = progression?.totalXp ?? ((snap.journey?.xp || 0) + (counts.langSummary.totalXp || 0));
  const level = progression?.level ?? (snap.journey?.level || 1);
  const levelName = progression?.levelName ?? (snap.journey?.levelName || 'Awal Ekspedisi');
  const focusName = focusCtx?.focusCountry?.name || '';
  return `
    <div class="me-panel-section">
      <div class="me-panel-head-copy"><span class="me-kicker">Arsip 03 · Paspor Sapa Asia</span><h2>Paspor &amp; Koleksi Stempel</h2><p>Setiap negara punya cap resmi sendiri. Pilih negara di bilah atas lalu tekan stempel kayu 3D!</p></div>
      <div class="me-passport-id">
        <span class="me-passport-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
        <div class="me-passport-id-copy"><strong>${escapeHtml(user.name || 'Penjelajah')}</strong><span>Lv. ${level} · ${escapeHtml(levelName)}</span><small>${totalXp} XP total · ${counts.totalStamps} cap terkumpul</small></div>
      </div>
      <div class="me-stamp-action-bar">
        <button type="button" class="me-btn-primary" id="me-press-3d-stamp">${STAMP_ICON}<span>${focusName ? `Cap Paspor ${escapeHtml(focusName)} 3D` : 'Tekan Stempel Kayu 3D'}</span></button>
        ${stampNotice ? `<span class="me-stamp-notice" role="status">${escapeHtml(stampNotice)}</span>` : ''}
      </div>
    </div>
    <div class="me-panel-section">
      <div class="me-subhead"><h3>Stempel Ruang Bahasa</h3><span>${counts.langStampCount} / ${expeditionCountries.length}</span></div>
      <div class="me-stamp-grid">${expeditionCountries.map(c => {
        const stamped = Boolean(legacy[c.id]?.stamped);
        return `<button type="button" class="me-stamp-slot${stamped ? ' is-inked' : ''}" data-open-lang-from-stamp="${escapeHtml(c.id)}"><span class="me-stamp-seal" aria-hidden="true">${escapeHtml(c.stampScript)}</span><strong>${escapeHtml(c.languageName.replace(/^Bahasa\s+/i, ''))}</strong><small>${stamped ? '✓ Tercap' : 'Lanjutkan →'}</small></button>`;
      }).join('')}</div>
    </div>
    <div class="me-panel-section">
      <div class="me-subhead"><h3>Stempel Negara Asia</h3><span>${counts.deskStampIds.length} / 48</span></div>
      ${counts.deskStampIds.length
        ? `<div class="me-country-chips">${counts.deskStampIds.map(id => { const c = catalogById.get(id); const name = c?.name || id; return `<a class="me-country-chip is-conquered" href="/profil/${escapeHtml(c?.slug || countrySlug(name))}">✓ ${escapeHtml(name)}</a>`; }).join('')}</div>`
        : `<div class="me-empty-box"><strong>Belum ada stempel negara</strong><p>Pilih negara mana saja di atas lalu tekan Stempel Kayu 3D, atau taklukkan Quest 10 posnya.</p><div class="me-empty-actions"><button type="button" class="me-btn-primary" id="me-stamp-open-quest">Mulai Quest</button></div></div>`}
    </div>`;
}

export function buildExpeditionShellHtml(mobile) {
  const quickChips = [
    { id: '', label: '48 Asia' },
    ...QUICK_DESK_IDS.map(id => ({ id, label: id })),
  ].map(item => `<button type="button" class="me-quick-chip" data-quick-desk="${escapeHtml(item.id)}" aria-pressed="false">${escapeHtml(item.label)}</button>`).join('');

  return `
    <div class="me-studio${mobile ? ' is-mobile' : ''}" data-open="${mobile ? 'true' : 'false'}" data-tab="${mobile ? 'journal' : 'overview'}" data-focus-country="ASIA">
      ${!mobile ? `<div class="me-canvas-host" id="me-desk-stage" data-desk-state="loading">
        <canvas id="me-desk-canvas" class="me-canvas" aria-label="Meja Ekspedisi 3D interaktif 48 negara"></canvas>
        <img class="me-poster" src="/landing/media/expedition-poster.webp" alt="Meja Ekspedisi Sapa Asia" width="1600" height="1000" decoding="async">
        <div class="me-scrim" aria-hidden="true"></div>
        <button type="button" class="desk-hotspot me-hotspot" data-hotspot="journal" data-open-archive="journal" hidden><span class="me-hotspot-label">Buku Catatan</span><span class="me-hotspot-badge" id="me-badge-journal">0 item</span></button>
        <button type="button" class="desk-hotspot me-hotspot" data-hotspot="mission" data-open-archive="map" hidden><span class="me-hotspot-label">Peta Misi</span><span class="me-hotspot-badge" id="me-badge-map">0/48</span></button>
        <button type="button" class="desk-hotspot me-hotspot" data-hotspot="passport" data-open-archive="passport" hidden><span class="me-hotspot-label">Paspor &amp; Cap</span><span class="me-hotspot-badge" id="me-badge-passport">0 cap</span></button>
      </div>` : ''}
      <div class="me-hud-top">
        <div class="me-hud-left">
          <button type="button" class="me-pill-btn is-light" id="me-back-atlas">&#8592; Peta</button>
          <span id="me-title-sub" class="sr-only">Semua 48 Asia</span>
          <div class="me-country-switcher" role="group" aria-label="Pilih negara pada Meja 3D">
            <select id="me-country-select" class="me-country-select" aria-label="Pilih negara untuk ditampilkan di Meja Ekspedisi 3D"></select>
            <div class="me-quick-chips">${quickChips}</div>
          </div>
        </div>
        <div class="me-hud-right">
          <span class="me-summary-pill" id="me-top-summary">Lv. 1 · 0 XP</span>
          <button type="button" class="atlas-guide-btn me-guide-btn" id="me-nara-guide" aria-label="Buka Panduan Nara untuk Meja Ekspedisi"><img src="/landing/media/nara-wave.webp" alt="" width="22" height="22" aria-hidden="true"><span>Panduan Nara</span></button>
        </div>
      </div>
      <div class="me-nara-bar" id="me-nara-bar" aria-live="polite"></div>
      ${!mobile ? `<div class="me-bottom-dock" id="me-bottom-dock" aria-label="Pilih objek 3D di atas meja">
        <button type="button" class="me-dock-card" data-open-archive="journal"><span class="me-dock-kicker">Objek 01 · Buku</span><strong id="me-dock-journal-title">Catatan &amp; Frasa</strong><small id="me-dock-journal-count">0 frasa · 0 catatan</small></button>
        <button type="button" class="me-dock-card" data-open-archive="map"><span class="me-dock-kicker">Objek 02 · Benang Emas</span><strong id="me-dock-map-title">Jejak 48 Negara</strong><small id="me-dock-map-count">0 dari 48 negara dijelajahi</small></button>
        <button type="button" class="me-dock-card" data-open-archive="passport"><span class="me-dock-kicker">Objek 03 · Medali &amp; Cap</span><strong>Paspor &amp; Medali</strong><small id="me-dock-passport-count">0 stempel terkumpul</small></button>
        <button type="button" class="me-dock-card is-exclusive" data-open-archive="postcards"><span class="me-dock-kicker">Eksklusif Meja 3D</span><strong>Kartu Pos Rahasia</strong><small id="me-dock-postcard-count">1/6 terbuka</small></button>
      </div>` : ''}
      <aside class="me-archive-drawer" id="me-archive-drawer" aria-label="Panel arsip Meja Ekspedisi">
        <header class="me-drawer-head">
          <nav class="me-drawer-tabs" role="tablist" aria-label="Pindah koleksi arsip">
            <button type="button" class="me-tab-btn" role="tab" data-me-tab="journal" aria-selected="false">Buku</button>
            <button type="button" class="me-tab-btn" role="tab" data-me-tab="map" aria-selected="false">Peta 48</button>
            <button type="button" class="me-tab-btn" role="tab" data-me-tab="passport" aria-selected="false">Paspor</button>
            <button type="button" class="me-tab-btn" role="tab" data-me-tab="postcards" aria-selected="false">Kartu Pos</button>
          </nav>
          ${!mobile ? `<button type="button" class="me-drawer-close" id="me-close-drawer" aria-label="Tutup panel dan lihat seluruh meja">✕</button>` : ''}
        </header>
        <div class="me-panel-body" id="me-panel-body"></div>
      </aside>
    </div>`;
}
