import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { getPracticedLanguageTopics } from './dashboard-language.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import { countrySlug } from './profile/slug.mjs';

const NOTES_STORAGE_PREFIX = 'sapa-asia.expedition-notes.v1.';
const REGIONS = ['Asia Timur', 'Asia Tenggara', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];

const SPEAKER_ICON = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function loadPersonalNotes(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(NOTES_STORAGE_PREFIX + (userId || 'guest')) || '[]');
    return Array.isArray(raw) ? raw.filter(n => n && typeof n.text === 'string' && n.text.trim()) : [];
  } catch {
    return [];
  }
}

function savePersonalNotes(userId, notes) {
  try {
    localStorage.setItem(NOTES_STORAGE_PREFIX + (userId || 'guest'), JSON.stringify(notes.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearExpeditionNotes(userId) {
  try {
    localStorage.removeItem(NOTES_STORAGE_PREFIX + (userId || 'guest'));
  } catch {
    // Ignore storage errors
  }
}

function cameraForArchive(tab) {
  if (!tab) {
    return { pos: [0.22, 8.9, 8.0], look: [0.22, 0.06, 0.14] };
  }
  // Offset look.x slightly right so the focused 3D item sits cleanly on the left half beside the right drawer
  if (tab === 'journal') {
    return { pos: [-1.45, 5.2, 4.1], look: [-1.7, 0.14, 0.12] };
  }
  if (tab === 'map') {
    return { pos: [1.55, 5.2, 4.1], look: [1.35, 0.15, 0.05] };
  }
  return { pos: [5.55, 5.15, 4.35], look: [5.35, 0.18, 0.1] };
}

export function createExpeditionArchive({
  container,
  getUser,
  getPrefs,
  getCatalog,
  getVisitedIds,
  getSavedPhraseIds,
  getQuestConqueredIds,
  getActivitySnapshot,
  getLanguageSummary,
  getLanguageLegacyProgress,
  isMobile,
  speak,
  onNavigateAtlas,
  onOpenCountryInAtlas,
  onOpenLanguage,
  onOpenQuest,
  onStartTour,
}) {
  const state = {
    activeTab: null, // null (desktop overview) | 'journal' | 'map' | 'passport'
    phraseFilter: 'all', // 'all' | 'learned' | 'saved'
    noteDraft: '',
    stampNotice: '',
  };

  let deskView3D = null;
  let deskInitPromise = null;
  let deskActiveLighting = null;
  let deskRafId = 0;
  let lastDeskTime = 0;
  let hoveredTarget = null;
  const pointerAim = { x: 0, y: 0 };
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let shellMounted = false;

  function collectPhrases() {
    const practiced = getPracticedLanguageTopics(getUser()?.id);
    const savedIds = getSavedPhraseIds?.() || [];
    const catalog = getCatalog?.() || [];
    const catalogById = new Map(catalog.map(c => [c.id, c]));
    const items = [];
    const seen = new Set();

    // 1. Only topics actually practiced/completed in Ruang Bahasa
    for (const { country, topic } of practiced) {
      const m = topic.materi;
      const key = `lang:${country.id}:${topic.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        key,
        source: 'learned',
        sourceLabel: `Ruang Bahasa · ${topic.title}`,
        countryId: country.id,
        countryName: country.name,
        languageName: country.languageName,
        script: m.phraseScript,
        reading: m.phraseReading,
        meaning: m.phraseMeaning,
        lang: m.phraseLang,
      });
    }

    // 2. Saved phrases from Atlas
    for (const cid of savedIds) {
      const fact = ASIA_FACTS[cid];
      const exp = expeditionCountriesById.get(cid);
      const cat = catalogById.get(cid);
      const script = exp?.journal?.phraseScript || fact?.greeting?.script;
      if (!script) continue;
      const key = `saved:${cid}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        key,
        source: 'saved',
        sourceLabel: 'Disimpan dari Atlas',
        countryId: cid,
        countryName: cat?.name || exp?.name || cid,
        languageName: exp?.languageName || cat?.name || cid,
        script,
        reading: exp?.journal?.phraseReading || fact?.greeting?.reading || '',
        meaning: exp?.journal?.phraseMeaning || fact?.greeting?.meaning || '',
        lang: exp?.journal?.phraseLang || fact?.greeting?.lang || 'en-US',
      });
    }

    return items;
  }

  function getArchiveCounts() {
    const phrases = collectPhrases();
    const notes = loadPersonalNotes(getUser()?.id);
    const visited = new Set([
      ...(getVisitedIds?.() || []),
      ...(getQuestConqueredIds?.() || []),
      ...(getActivitySnapshot?.()?.journey?.stamps || []),
    ]);
    const langSummary = getLanguageSummary?.() || { masteredLanguages: 0, totalLanguages: 3, completedTopics: 0, totalTopics: 9, totalXp: 0 };
    const questStamps = (getQuestConqueredIds?.() || []).length;
    return {
      phraseCount: phrases.length,
      noteCount: notes.length,
      journalTotal: phrases.length + notes.length,
      visitedCount: visited.size,
      questStampCount: questStamps,
      langStampCount: langSummary.masteredLanguages || 0,
      totalStamps: (langSummary.masteredLanguages || 0) + questStamps,
      langSummary,
    };
  }

  function stop3D() {
    if (deskRafId) {
      cancelAnimationFrame(deskRafId);
      deskRafId = 0;
    }
    lastDeskTime = 0;
  }

  function destroy3D() {
    stop3D();
    deskInitPromise = null;
    if (deskView3D) {
      try { deskView3D.dispose(); } catch {}
      deskView3D = null;
    }
    deskActiveLighting = null;
  }

  function tick3D(now) {
    deskRafId = 0;
    if (!deskView3D || container.closest('[hidden]')) return;
    const dt = lastDeskTime ? Math.min(0.05, Math.max(0.004, (now - lastDeskTime) / 1000)) : 0.016;
    lastDeskTime = now;
    const keepGoing = deskView3D.step(dt, motion.matches, now / 1000);
    if (keepGoing || !motion.matches) deskRafId = requestAnimationFrame(tick3D);
  }

  function start3DLoop() {
    if (!deskView3D || container.closest('[hidden]') || deskRafId) return;
    lastDeskTime = 0;
    deskRafId = requestAnimationFrame(tick3D);
  }

  function sync3DTargets() {
    if (!deskView3D || isMobile?.()) return;
    const counts = getArchiveCounts();
    const activity = state.activeTab === 'map' ? 'mission' : (state.activeTab === 'passport' ? 'passport' : 'journal');
    const missionStep = counts.visitedCount >= 10 ? 2 : (counts.visitedCount >= 1 ? 1 : 0);
    deskView3D.setTargets({
      activity,
      missionStep,
      overview: !state.activeTab,
      hover: hoveredTarget,
      pointerAim,
      customCamera: cameraForArchive(state.activeTab),
    });
    start3DLoop();
  }

  async function ensure3D() {
    const stageHost = container.querySelector('#me-desk-stage');
    const canvas = container.querySelector('#me-desk-canvas');
    if (isMobile?.() || !stageHost || !canvas) {
      destroy3D();
      return;
    }
    const lighting = getPrefs?.()?.deskLighting || 'day';
    if (deskView3D && deskActiveLighting === lighting) {
      deskView3D.resize();
      sync3DTargets();
      return;
    }
    if (deskView3D && deskActiveLighting !== lighting) {
      destroy3D();
    }
    if (deskInitPromise) return deskInitPromise;
    deskInitPromise = (async () => {
      try {
        const { createExpeditionView } = await import('./expedition-table.mjs');
        if (isMobile?.() || !container.contains(canvas)) return;
        const view = await createExpeditionView(stageHost, canvas, { cinema: lighting === 'studio' });
        if (isMobile?.() || !container.contains(canvas)) {
          view.dispose();
          return;
        }
        deskView3D = view;
        deskActiveLighting = lighting;
        deskView3D.resize();
        stageHost.dataset.deskState = 'ready';
        sync3DTargets();
      } catch {
        if (stageHost) stageHost.dataset.deskState = 'poster';
      }
    })();
    return deskInitPromise;
  }

  function renderPanelBody() {
    const tab = state.activeTab || 'journal';
    const user = getUser?.() || { name: 'Penjelajah' };
    const snap = getActivitySnapshot?.() || { streak: 0, journey: { level: 1, levelName: 'Perintis Asia', xp: 0, stamps: [] } };
    const counts = getArchiveCounts();

    if (tab === 'journal') {
      const allPhrases = collectPhrases();
      const filtered = state.phraseFilter === 'all'
        ? allPhrases
        : allPhrases.filter(p => p.source === state.phraseFilter);
      const notes = loadPersonalNotes(user.id);

      return `
        <div class="me-panel-section">
          <div class="me-panel-head-copy">
            <span class="me-kicker">Arsip 01 · Buku Catatan</span>
            <h2>Catatan Frasa &amp; Jurnal</h2>
            <p>Semua frasa yang kamu pelajari di Ruang Bahasa atau simpan dari Atlas terkumpul di sini lengkap dengan audio.</p>
          </div>

          <div class="me-filter-row" role="group" aria-label="Saring koleksi frasa">
            <button type="button" class="me-filter-chip${state.phraseFilter === 'all' ? ' is-active' : ''}" data-phrase-filter="all">Semua (${allPhrases.length})</button>
            <button type="button" class="me-filter-chip${state.phraseFilter === 'learned' ? ' is-active' : ''}" data-phrase-filter="learned">Ruang Bahasa</button>
            <button type="button" class="me-filter-chip${state.phraseFilter === 'saved' ? ' is-active' : ''}" data-phrase-filter="saved">Tersimpan</button>
          </div>

          ${filtered.length ? `
            <ul class="me-phrase-list">
              ${filtered.map(item => `
                <li class="me-phrase-item">
                  <div class="me-phrase-copy">
                    <span class="me-phrase-meta">${escapeHtml(item.countryName)} · ${escapeHtml(item.sourceLabel)}</span>
                    <strong>${escapeHtml(item.script)}</strong>
                    <small>${escapeHtml(item.reading)}${item.reading && item.meaning ? ' · ' : ''}${item.meaning ? `“${escapeHtml(item.meaning)}”` : ''}</small>
                  </div>
                  <button type="button" class="me-audio-btn" data-speak-text="${escapeHtml(item.script)}" data-speak-lang="${escapeHtml(item.lang)}" aria-label="Dengar ${escapeHtml(item.reading || item.script)}">
                    ${SPEAKER_ICON}
                  </button>
                </li>
              `).join('')}
            </ul>
          ` : `
            <div class="me-empty-box">
              <strong>Belum ada frasa di daftar ini</strong>
              <p>Mulai pelajari topik di Ruang Bahasa atau simpan sapaan negara favoritmu saat menjelajah Atlas 3D.</p>
              <div class="me-empty-actions">
                <button type="button" class="me-btn-primary" id="me-go-lang">Buka Ruang Bahasa</button>
                <button type="button" class="me-btn-secondary" id="me-go-atlas-from-notes">Jelajah Atlas</button>
              </div>
            </div>
          `}
        </div>

        <div class="me-panel-section me-notes-section">
          <div class="me-subhead">
            <h3>Catatan Perjalanan Pribadi</h3>
            <span>${notes.length} catatan</span>
          </div>
          <form class="me-note-form" id="me-note-form">
            <input type="text" id="me-note-input" class="me-note-input" maxlength="140" placeholder="Tulis hal menarik yang baru kamu pelajari..." value="${escapeHtml(state.noteDraft)}" aria-label="Tulis catatan perjalanan pribadi">
            <button type="submit" class="me-btn-primary">Simpan</button>
          </form>
          ${notes.length ? `
            <ul class="me-note-list">
              ${notes.map(n => `
                <li class="me-note-item">
                  <div>
                    <p>${escapeHtml(n.text)}</p>
                    <small>${escapeHtml(n.date || '')}</small>
                  </div>
                  <button type="button" class="me-note-del" data-del-note="${escapeHtml(n.id)}" aria-label="Hapus catatan">✕</button>
                </li>
              `).join('')}
            </ul>
          ` : `<p class="me-muted-line">Catatan pribadimu tersimpan lokal khusus untuk akun ini.</p>`}
        </div>
      `;
    }

    if (tab === 'map') {
      const catalog = getCatalog?.() || [];
      const visitedSet = new Set([
        ...(getVisitedIds?.() || []),
        ...(getQuestConqueredIds?.() || []),
        ...(snap.journey?.stamps || []),
      ]);
      const conqueredSet = new Set(getQuestConqueredIds?.() || []);
      const regionRows = REGIONS.map(region => {
        const list = catalog.filter(c => c.region === region);
        const done = list.filter(c => visitedSet.has(c.id)).length;
        return { region, total: list.length, done, pct: list.length ? Math.round((done / list.length) * 100) : 0 };
      });
      const visitedCountries = catalog.filter(c => visitedSet.has(c.id));

      return `
        <div class="me-panel-section">
          <div class="me-panel-head-copy">
            <span class="me-kicker">Arsip 02 · Peta Perjalanan</span>
            <h2>Jejak 48 Negara Asia</h2>
            <p>Rekam jejak kawasan yang sudah kamu kunjungi di Atlas maupun taklukkan lewat Quest.</p>
          </div>

          <div class="me-kpi-strip">
            <div><small>Negara dijelajahi</small><strong>${counts.visitedCount} / 48</strong></div>
            <div><small>Ditaklukkan (Quest)</small><strong>${counts.questStampCount} / 48</strong></div>
          </div>

          <div class="me-region-list">
            ${regionRows.map(r => `
              <div class="me-region-row">
                <div class="me-region-meta">
                  <span>${escapeHtml(r.region)}</span>
                  <strong>${r.done}/${r.total}</strong>
                </div>
                <div class="me-bar" aria-hidden="true"><i style="width:${r.pct}%"></i></div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="me-panel-section">
          <div class="me-subhead">
            <h3>Negara dalam Jejakmu</h3>
            <span>${visitedCountries.length} negara</span>
          </div>
          ${visitedCountries.length ? `
            <div class="me-country-chips">
              ${visitedCountries.map(c => `
                <button type="button" class="me-country-chip${conqueredSet.has(c.id) ? ' is-conquered' : ''}" data-open-atlas-country="${escapeHtml(c.id)}">
                  <span>${conqueredSet.has(c.id) ? '★ ' : ''}${escapeHtml(c.name)}</span>
                </button>
              `).join('')}
            </div>
          ` : `
            <div class="me-empty-box">
              <strong>Belum ada jejak negara</strong>
              <p>Klik negara mana saja di Atlas 3D atau selesaikan Quest untuk mulai mengisi peta jejakmu.</p>
            </div>
          `}
          <div class="me-empty-actions">
            <button type="button" class="me-btn-primary" id="me-map-open-atlas">Buka Atlas 3D</button>
            <button type="button" class="me-btn-secondary" id="me-map-open-quest">Main Quest</button>
          </div>
        </div>
      `;
    }

    // Tab 3: Passport & Stamps
    const legacy = getLanguageLegacyProgress?.() || {};
    const conqueredIds = getQuestConqueredIds?.() || [];
    const catalog = getCatalog?.() || [];
    const catalogById = new Map(catalog.map(c => [c.id, c]));
    const initial = (user.name || 'P').trim().charAt(0).toUpperCase() || 'P';
    const totalXp = (snap.journey?.xp || 0) + (counts.langSummary.totalXp || 0);

    return `
      <div class="me-panel-section">
        <div class="me-panel-head-copy">
          <span class="me-kicker">Arsip 03 · Paspor Sapa Asia</span>
          <h2>Paspor &amp; Koleksi Stempel</h2>
          <p>Ringkasan identitas penjelajahmu beserta seluruh cap resmi dari Ruang Bahasa dan Quest.</p>
        </div>

        <div class="me-passport-id">
          <span class="me-passport-avatar" aria-hidden="true">${escapeHtml(initial)}</span>
          <div class="me-passport-id-copy">
            <strong>${escapeHtml(user.name || 'Penjelajah')}</strong>
            <span>Lv. ${snap.journey?.level || 1} · ${escapeHtml(snap.journey?.levelName || 'Perintis Asia')}</span>
            <small>${totalXp} XP total · ${snap.streak || 0} hari aktif</small>
          </div>
        </div>

        ${!isMobile?.() ? `
          <div class="me-stamp-action-bar">
            <button type="button" class="me-btn-primary" id="me-press-3d-stamp">Tekan Stempel Kayu 3D</button>
            ${state.stampNotice ? `<span class="me-stamp-notice" role="status">${escapeHtml(state.stampNotice)}</span>` : ''}
          </div>
        ` : ''}
      </div>

      <div class="me-panel-section">
        <div class="me-subhead">
          <h3>Stempel Ruang Bahasa</h3>
          <span>${counts.langStampCount} / ${expeditionCountries.length}</span>
        </div>
        <div class="me-stamp-grid">
          ${expeditionCountries.map(c => {
            const stamped = Boolean(legacy[c.id]?.stamped);
            return `
              <button type="button" class="me-stamp-slot${stamped ? ' is-inked' : ''}" data-open-lang-from-stamp="${escapeHtml(c.id)}">
                <span class="me-stamp-seal" aria-hidden="true">${escapeHtml(c.stampScript)}</span>
                <strong>${escapeHtml(c.languageName.replace(/^Bahasa\s+/i, ''))}</strong>
                <small>${stamped ? '✓ Tercap' : 'Lanjutkan →'}</small>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="me-panel-section">
        <div class="me-subhead">
          <h3>Stempel Quest Negara</h3>
          <span>${conqueredIds.length} / 48</span>
        </div>
        ${conqueredIds.length ? `
          <div class="me-country-chips">
            ${conqueredIds.map(id => {
              const c = catalogById.get(id);
              const name = c?.name || id;
              const slug = c?.slug || countrySlug(name);
              return `<a class="me-country-chip is-conquered" href="/profil/${escapeHtml(slug)}">✓ ${escapeHtml(name)}</a>`;
            }).join('')}
          </div>
        ` : `
          <div class="me-empty-box">
            <strong>Belum ada stempel Quest</strong>
            <p>Tuntaskan 5 pos di salah satu negara pada tab Quest untuk mengoleksi stempel negaranya.</p>
            <div class="me-empty-actions">
              <button type="button" class="me-btn-primary" id="me-stamp-open-quest">Mulai Quest</button>
            </div>
          </div>
        `}
      </div>
    `;
  }

  function updateUI() {
    const mobile = Boolean(isMobile?.());
    const counts = getArchiveCounts();
    const snap = getActivitySnapshot?.() || { journey: { level: 1, xp: 0 } };
    const totalXp = (snap.journey?.xp || 0) + (counts.langSummary.totalXp || 0);

    const rootEl = container.querySelector('.me-studio');
    if (rootEl) {
      rootEl.dataset.open = (state.activeTab || mobile) ? 'true' : 'false';
      rootEl.dataset.tab = state.activeTab || (mobile ? 'journal' : 'overview');
    }

    // Update live hotspot counts & dock badges
    const setText = (sel, text) => {
      const el = container.querySelector(sel);
      if (el) el.textContent = text;
    };
    setText('#me-badge-journal', `${counts.journalTotal} item`);
    setText('#me-badge-map', `${counts.visitedCount}/48`);
    setText('#me-badge-passport', `${counts.totalStamps} cap`);
    setText('#me-dock-journal-count', `${counts.phraseCount} frasa · ${counts.noteCount} catatan`);
    setText('#me-dock-map-count', `${counts.visitedCount} dari 48 negara dijelajahi`);
    setText('#me-dock-passport-count', `${counts.totalStamps} stempel terkumpul`);
    setText('#me-top-summary', `Lv. ${snap.journey?.level || 1} · ${totalXp} XP`);

    // Active states on panel tabs & hotspots
    const activeTab = state.activeTab || (mobile ? 'journal' : null);
    container.querySelectorAll('[data-me-tab]').forEach(btn => {
      const isAct = btn.dataset.meTab === activeTab;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
    });

    const panelBody = container.querySelector('#me-panel-body');
    if (panelBody && (state.activeTab || mobile)) {
      panelBody.innerHTML = renderPanelBody();
      bindPanelEvents(panelBody);
    }

    sync3DTargets();
  }

  function bindPanelEvents(panelBody) {
    panelBody.querySelectorAll('[data-speak-text]').forEach(btn => {
      btn.addEventListener('click', () => speak(btn.dataset.speakText, btn.dataset.speakLang, btn));
    });
    panelBody.querySelectorAll('[data-phrase-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.phraseFilter = btn.dataset.phraseFilter;
        updateUI();
      });
    });
    panelBody.querySelector('#me-go-lang')?.addEventListener('click', () => onOpenLanguage?.());
    panelBody.querySelector('#me-go-atlas-from-notes')?.addEventListener('click', () => onNavigateAtlas?.());
    panelBody.querySelector('#me-map-open-atlas')?.addEventListener('click', () => onNavigateAtlas?.());
    panelBody.querySelector('#me-map-open-quest')?.addEventListener('click', () => onOpenQuest?.());
    panelBody.querySelector('#me-stamp-open-quest')?.addEventListener('click', () => onOpenQuest?.());

    panelBody.querySelector('#me-note-input')?.addEventListener('input', event => {
      state.noteDraft = event.target.value;
    });
    panelBody.querySelector('#me-note-form')?.addEventListener('submit', event => {
      event.preventDefault();
      const text = state.noteDraft.trim();
      if (!text) return;
      const uid = getUser()?.id;
      const notes = loadPersonalNotes(uid);
      const dateStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      notes.unshift({ id: String(Date.now()), text, date: dateStr });
      savePersonalNotes(uid, notes);
      state.noteDraft = '';
      updateUI();
    });
    panelBody.querySelectorAll('[data-del-note]').forEach(btn => {
      btn.addEventListener('click', () => {
        const uid = getUser()?.id;
        const next = loadPersonalNotes(uid).filter(n => n.id !== btn.dataset.delNote);
        savePersonalNotes(uid, next);
        updateUI();
      });
    });

    panelBody.querySelectorAll('[data-open-atlas-country]').forEach(btn => {
      btn.addEventListener('click', () => onOpenCountryInAtlas?.(btn.dataset.openAtlasCountry));
    });
    panelBody.querySelectorAll('[data-open-lang-from-stamp]').forEach(btn => {
      btn.addEventListener('click', () => onOpenLanguage?.(btn.dataset.openLangFromStamp));
    });

    panelBody.querySelector('#me-press-3d-stamp')?.addEventListener('click', () => {
      deskView3D?.triggerStamp?.();
      start3DLoop();
      state.stampNotice = 'Stempel kayu 3D ditekan di atas paspor!';
      updateUI();
    });
  }

  function mountShell() {
    const mobile = Boolean(isMobile?.());
    container.innerHTML = `
      <div class="me-studio${mobile ? ' is-mobile' : ''}" data-open="${mobile ? 'true' : 'false'}" data-tab="${mobile ? 'journal' : 'overview'}">
        ${!mobile ? `
          <div class="me-canvas-host" id="me-desk-stage" data-desk-state="loading">
            <canvas id="me-desk-canvas" class="me-canvas" aria-label="Meja Ekspedisi 3D interaktif"></canvas>
            <img class="me-poster" src="/landing/media/expedition-poster.webp" alt="Meja Ekspedisi Sapa Asia" width="1600" height="1000" decoding="async">
            <div class="me-scrim" aria-hidden="true"></div>

            <button type="button" class="desk-hotspot me-hotspot" data-hotspot="journal" data-open-archive="journal" hidden>
              <span class="me-hotspot-label">Catatan Frasa</span>
              <span class="me-hotspot-badge" id="me-badge-journal">0 item</span>
            </button>
            <button type="button" class="desk-hotspot me-hotspot" data-hotspot="mission" data-open-archive="map" hidden>
              <span class="me-hotspot-label">Jejak 48 Negara</span>
              <span class="me-hotspot-badge" id="me-badge-map">0/48</span>
            </button>
            <button type="button" class="desk-hotspot me-hotspot" data-hotspot="passport" data-open-archive="passport" hidden>
              <span class="me-hotspot-label">Paspor &amp; Cap</span>
              <span class="me-hotspot-badge" id="me-badge-passport">0 cap</span>
            </button>
          </div>
        ` : ''}

        <div class="me-hud-top">
          <div class="me-hud-left">
            <button type="button" class="me-pill-btn is-light" id="me-back-atlas">&#8592; Kembali ke Peta 3D</button>
            <div class="me-title-pill" id="me-title-pill">
              <strong>Meja Ekspedisi</strong>
              <span>Arsip Penjelajah</span>
            </div>
          </div>
          <div class="me-hud-right">
            <span class="me-summary-pill" id="me-top-summary">Lv. 1 · 0 XP</span>
            <button type="button" class="atlas-guide-btn me-guide-btn" id="me-nara-guide" aria-label="Buka Panduan Nara untuk Meja Ekspedisi">
              <img src="/landing/media/nara-wave.webp" alt="" width="22" height="22" aria-hidden="true">
              <span>Panduan Nara</span>
            </button>
          </div>
        </div>

        ${!mobile ? `
          <div class="me-bottom-dock" id="me-bottom-dock" aria-label="Pilih arsip di atas meja">
            <button type="button" class="me-dock-card" data-open-archive="journal">
              <span class="me-dock-kicker">Buku di kiri</span>
              <strong>Catatan Frasa &amp; Jurnal</strong>
              <small id="me-dock-journal-count">0 frasa · 0 catatan</small>
            </button>
            <button type="button" class="me-dock-card" data-open-archive="map">
              <span class="me-dock-kicker">Peta di tengah</span>
              <strong>Jejak 48 Negara</strong>
              <small id="me-dock-map-count">0 dari 48 negara dijelajahi</small>
            </button>
            <button type="button" class="me-dock-card" data-open-archive="passport">
              <span class="me-dock-kicker">Paspor di kanan</span>
              <strong>Paspor &amp; Koleksi Stempel</strong>
              <small id="me-dock-passport-count">0 stempel terkumpul</small>
            </button>
          </div>
        ` : ''}

        <aside class="me-archive-drawer" id="me-archive-drawer" aria-label="Panel arsip Meja Ekspedisi">
          <header class="me-drawer-head">
            <nav class="me-drawer-tabs" role="tablist" aria-label="Pindah koleksi arsip">
              <button type="button" class="me-tab-btn" role="tab" data-me-tab="journal" aria-selected="false">Catatan</button>
              <button type="button" class="me-tab-btn" role="tab" data-me-tab="map" aria-selected="false">Jejak 48</button>
              <button type="button" class="me-tab-btn" role="tab" data-me-tab="passport" aria-selected="false">Paspor</button>
            </nav>
            ${!mobile ? `<button type="button" class="me-drawer-close" id="me-close-drawer" aria-label="Tutup panel dan lihat seluruh meja">✕</button>` : ''}
          </header>
          <div class="me-panel-body" id="me-panel-body"></div>
        </aside>
      </div>
    `;

    shellMounted = true;

    container.querySelector('#me-back-atlas')?.addEventListener('click', () => onNavigateAtlas?.());
    container.querySelector('#me-nara-guide')?.addEventListener('click', () => onStartTour?.());
    container.querySelector('#me-close-drawer')?.addEventListener('click', () => {
      state.activeTab = null;
      state.stampNotice = '';
      updateUI();
    });

    container.querySelectorAll('[data-open-archive]').forEach(btn => {
      btn.addEventListener('click', () => openTab(btn.dataset.openArchive));
    });
    container.querySelectorAll('[data-me-tab]').forEach(btn => {
      btn.addEventListener('click', () => openTab(btn.dataset.meTab));
    });

    const canvas = container.querySelector('#me-desk-canvas');
    if (canvas) {
      canvas.addEventListener('pointermove', event => {
        if (!deskView3D) return;
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          pointerAim.x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
          pointerAim.y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        }
        hoveredTarget = deskView3D.pickObject(event.clientX, event.clientY);
        canvas.classList.toggle('is-hovering', Boolean(hoveredTarget));
        sync3DTargets();
      });
      canvas.addEventListener('pointerleave', () => {
        pointerAim.x = 0;
        pointerAim.y = 0;
        hoveredTarget = null;
        canvas.classList.remove('is-hovering');
        sync3DTargets();
      });
      canvas.addEventListener('click', event => {
        if (!deskView3D) return;
        const hit = deskView3D.pickObject(event.clientX, event.clientY);
        if (!hit) return;
        if (hit === 'journal') openTab('journal');
        else if (hit === 'mission') openTab('map');
        else if (hit === 'passport' || hit === 'stamp') {
          openTab('passport');
          if (hit === 'stamp') {
            deskView3D.triggerStamp?.();
            start3DLoop();
          }
        }
      });
    }

    const stageHost = container.querySelector('#me-desk-stage');
    if (stageHost) {
      new ResizeObserver(() => {
        if (deskView3D && !container.closest('[hidden]')) {
          deskView3D.resize();
          sync3DTargets();
        }
      }).observe(stageHost);
    }
  }

  function openTab(tab) {
    if (!['journal', 'map', 'passport'].includes(tab)) return;
    state.activeTab = tab;
    state.stampNotice = '';
    if (!shellMounted) mountShell();
    updateUI();
  }

  function openOverview() {
    state.activeTab = isMobile?.() ? 'journal' : null;
    state.stampNotice = '';
    render();
  }

  function render({ forceRemount = false } = {}) {
    if (!container) return;
    const mobile = Boolean(isMobile?.());
    const mountedMobile = container.querySelector('.me-studio')?.classList.contains('is-mobile');
    if (!shellMounted || forceRemount || mountedMobile !== mobile) {
      destroy3D();
      mountShell();
    }
    if (mobile && !state.activeTab) state.activeTab = 'journal';
    updateUI();
    if (!mobile) requestAnimationFrame(() => void ensure3D());
  }

  function handleKeydown(event) {
    if (event.key === 'Escape' && state.activeTab && !isMobile?.()) {
      event.preventDefault();
      state.activeTab = null;
      updateUI();
      return true;
    }
    return false;
  }

  return {
    render,
    openOverview,
    openTab,
    stop3D,
    destroy3D,
    handleKeydown,
    getCounts: getArchiveCounts,
  };
}
