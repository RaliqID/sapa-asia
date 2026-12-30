import { onLocaleChange, profileDataBase } from './i18n.mjs';
import {
  buildExpeditionFromDossier,
  expeditionCountries,
  expeditionCountriesById,
  registerDynamicExpedition,
} from './expedition-data.mjs';
import { ASIA_FACTS, getCountryPhoto } from './asia-facts.mjs';
import { countrySlug } from './profile/slug.mjs';
import {
  ensureProgressEntry,
  escapeHtml,
} from './dashboard-prefs.mjs';
import {
  PF_ICON,
  PF_UN_M49_URL,
  pfBuildFallbackHtml,
  pfBuildInspectorCardHtml,
  pfRenderPhraseCard,
  pfResolveDossierPhrases,
} from './dashboard-inspector-view.mjs';

function makeJsonFetcher(cache, pending, urlFor) {
  return countryId => {
    if (cache.has(countryId)) return Promise.resolve(cache.get(countryId));
    if (pending.has(countryId)) return pending.get(countryId);
    const request = fetch(urlFor(countryId))
      .then(response => (response.ok ? response.json() : null))
      .then(data => {
        if (data?.id !== countryId) return null;
        cache.set(countryId, data);
        return data;
      })
      .catch(() => null)
      .finally(() => pending.delete(countryId));
    pending.set(countryId, request);
    return request;
  };
}

function syncGalleryNavDom(atlasInspector) {
  const track = atlasInspector?.querySelector('#pf-gallery-track');
  if (!track) return;
  const prev = atlasInspector.querySelector('[data-pf-gallery-prev]');
  const next = atlasInspector.querySelector('[data-pf-gallery-next]');
  const max = track.scrollWidth - track.clientWidth;
  if (prev) prev.disabled = track.scrollLeft <= 2;
  if (next) next.disabled = track.scrollLeft >= max - 2;
}

function applyQuizStateDom({ atlasInspector, state, pfUi, countryId }) {
  const quizCard = atlasInspector?.querySelector('.pf-quiz');
  const cat = state.catalogById.get(countryId);
  if (!quizCard || !cat) return;
  const quiz = pfUi.quiz[countryId] || null;
  const region = cat.region;
  quizCard.dataset.quizState = quiz ? 'answered' : 'idle';
  quizCard.querySelectorAll('.pf-opt').forEach(btn => {
    const option = btn.dataset.quizOpt;
    btn.disabled = Boolean(quiz);
    btn.setAttribute('aria-pressed', quiz && quiz.picked === option ? 'true' : 'false');
    if (!quiz) btn.removeAttribute('data-result');
    else if (option === region) btn.setAttribute('data-result', 'correct');
    else if (option === quiz.picked) btn.setAttribute('data-result', 'wrong');
    else btn.removeAttribute('data-result');
  });
  const feedback = quizCard.querySelector('.pf-quiz-feedback');
  if (feedback) {
    feedback.innerHTML = !quiz ? '' : (quiz.picked === region
      ? `Tepat. ${escapeHtml(cat.name)} berada di ${escapeHtml(region)} menurut klasifikasi wilayah PBB. <a href="${PF_UN_M49_URL}" target="_blank" rel="noopener noreferrer">Klasifikasi wilayah PBB</a>`
      : `Belum tepat. ${escapeHtml(cat.name)} berada di ${escapeHtml(region)}.`);
  }
  const retry = quizCard.querySelector('#pf-quiz-retry');
  if (retry) retry.hidden = !quiz;
  const live = atlasInspector.querySelector('#pf-live');
  if (live && quiz) live.textContent = quiz.picked === region ? `Jawaban benar. ${cat.name} berada di ${region}.` : `Jawaban belum tepat. ${cat.name} berada di ${region}.`;
}

function runInspectorSpeak({ atlasInspector, state, pfUi, speak, btn }) {
  const phrase = pfUi.phrase;
  if (!phrase?.script) return;
  const name = state.catalogById.get(state.selectedMapId)?.name || 'negara ini';
  const label = btn.querySelector('[data-pf-label]');
  const live = atlasInspector.querySelector('#pf-live');
  if (typeof window !== 'undefined' && (('Audio' in window) || ('speechSynthesis' in window))) {
    btn.setAttribute('aria-label', `Sedang memutar frasa ${name}`);
    if (label) label.textContent = 'Memutar...';
    window.setTimeout(() => {
      if (!btn.isConnected) return;
      btn.setAttribute('aria-label', `Dengarkan frasa ${name}`);
      if (label) label.textContent = 'Dengar';
    }, 2800);
    speak(phrase.script, phrase.lang || 'id-ID', btn);
  } else if (live) {
    live.textContent = 'Audio tidak tersedia di perangkat ini.';
  }
}

function runInspectorCopy({ atlasInspector, pfUi, btn }) {
  const phrase = pfUi.phrase;
  if (!phrase?.script) return;
  const text = `${phrase.script}${phrase.reading ? ` (${phrase.reading})` : ''} = ${phrase.meaning}`;
  const label = btn.querySelector('[data-pf-label]');
  const live = atlasInspector.querySelector('#pf-live');
  const finish = ok => {
    if (label) label.textContent = ok ? 'Tersalin' : 'Gagal menyalin';
    btn.dataset.copied = ok ? '1' : '0';
    if (live) live.textContent = ok ? 'Frasa disalin ke papan klip' : 'Gagal menyalin frasa';
    window.setTimeout(() => {
      if (!btn.isConnected) return;
      if (label) label.textContent = 'Salin';
      btn.removeAttribute('data-copied');
    }, 1600);
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => finish(true)).catch(() => finish(false));
  else finish(false);
}

function runInspectorToggleSave({ atlasInspector, state, extras, persistExtras, renderTopStats, btn, countryId }) {
  const wasSaved = extras.savedPhrases.includes(countryId);
  extras.savedPhrases = wasSaved ? extras.savedPhrases.filter(id => id !== countryId) : [...extras.savedPhrases, countryId];
  persistExtras();
  renderTopStats();
  const saved = !wasSaved;
  const name = state.catalogById.get(countryId)?.name || 'negara ini';
  btn.setAttribute('aria-pressed', saved ? 'true' : 'false');
  btn.setAttribute('aria-label', saved ? `Hapus frasa ${name} dari papan frasa` : `Simpan frasa ${name} ke papan frasa`);
  const label = btn.querySelector('[data-pf-label]');
  if (label) label.textContent = saved ? 'Tersimpan' : 'Simpan';
  const live = atlasInspector.querySelector('#pf-live');
  if (live) live.textContent = saved ? `Frasa ${name} disimpan ke papan frasa` : `Frasa ${name} dihapus dari papan frasa`;
}

function dispatchInspectorClick(event, ctx) {
  const {
    atlasInspector, globalSearchInput, motion, state, extras, pfUi, caches,
    selectMapCountry, setInspectorSheet, activateTab, applyQuizState, openDiscover, openQuestCountry,
    renderAtlasInspector, stepPhrase, setView, openCountryDesk, onAskNara, speak, persistExtras, renderTopStats,
  } = ctx;
  const target = event.target instanceof Element ? event.target : null;
  const countryId = state.selectedMapId;
  if (!target || !countryId) return;
  if (target.closest('#insp-close-btn, #pf-sheet-close, #pf-empty-back')) { void selectMapCountry(null); return; }
  if (target.closest('#pf-empty-search')) { globalSearchInput?.focus(); return; }
  const minBtn = target.closest('#pf-sheet-min');
  if (minBtn) {
    const next = pfUi.sheet === 'full' ? 'half' : 'peek';
    const moveFocus = next === 'peek' && document.activeElement === minBtn;
    setInspectorSheet(next);
    if (moveFocus) atlasInspector.querySelector('#pf-sheet-toggle')?.focus();
    return;
  }
  if (target.closest('#pf-sheet-toggle') || (target.closest('.pf-sheet-head') && !target.closest('button'))) {
    if (pfUi.suppressHeadClick && !target.closest('#pf-sheet-toggle')) { pfUi.suppressHeadClick = false; return; }
    setInspectorSheet(pfUi.sheet === 'full' ? 'half' : (pfUi.sheet === 'peek' ? 'half' : 'full'));
    return;
  }
  const tabBtn = target.closest('.pf-tab');
  if (tabBtn) { activateTab(tabBtn.dataset.pfTab); return; }
  const optBtn = target.closest('.pf-opt');
  if (optBtn && !pfUi.quiz[countryId]) { pfUi.quiz[countryId] = { picked: optBtn.dataset.quizOpt }; applyQuizState(countryId); return; }
  if (target.closest('#pf-quiz-retry')) { delete pfUi.quiz[countryId]; applyQuizState(countryId); atlasInspector.querySelector('.pf-opt')?.focus(); return; }
  if (target.closest('#pf-quiz-more')) { openDiscover(countryId); return; }
  if (target.closest('#insp-play-country')) {
    if (openQuestCountry) openQuestCountry(countryId);
    else openDiscover(countryId);
    return;
  }
  if (target.closest('#pf-retry, [data-pf-retry]')) { caches.forEach(m => m.delete(countryId)); void renderAtlasInspector(); return; }
  if (target.closest('[data-pf-phrase-prev]')) { stepPhrase(countryId, -1); return; }
  if (target.closest('[data-pf-phrase-next]')) { stepPhrase(countryId, 1); return; }
  if (target.closest('#insp-read-basics')) { setView('basics', { mapId: countryId, focus: true }); return; }
  if (target.closest('#insp-open-desk')) { void openCountryDesk(countryId); return; }
  if (target.closest('#insp-ask-nara')) { onAskNara?.(countryId); return; }
  const speakBtn = target.closest('#insp-speak-btn');
  if (speakBtn) { runInspectorSpeak({ atlasInspector, state, pfUi, speak, btn: speakBtn }); return; }
  const copyBtn = target.closest('#insp-copy-phrase');
  if (copyBtn) { runInspectorCopy({ atlasInspector, pfUi, btn: copyBtn }); return; }
  const saveBtn = target.closest('#insp-save-phrase');
  if (saveBtn) { runInspectorToggleSave({ atlasInspector, state, extras, persistExtras, renderTopStats, btn: saveBtn, countryId }); return; }
  const stageBtn = target.closest('[data-pf-stage]');
  if (stageBtn) { void openCountryDesk(countryId, stageBtn.dataset.pfStage); return; }
  const topicBtn = target.closest('[data-pf-topic]');
  if (topicBtn) { setView('basics', { mapId: countryId, focus: true, topic: topicBtn.dataset.pfTopic }); return; }
  if (target.closest('[data-pf-gallery-prev], [data-pf-gallery-next]')) {
    const track = atlasInspector?.querySelector('#pf-gallery-track');
    if (track) {
      const first = track.querySelector('.pf-shot');
      const step = first ? first.getBoundingClientRect().width + 8 : Math.max(180, track.clientWidth * 0.6);
      track.scrollBy({ left: (target.closest('[data-pf-gallery-next]') ? 1 : -1) * step, behavior: motion.matches ? 'instant' : 'smooth' });
    }
    return;
  }
  const neighbor = target.closest('[data-jump-neighbor]');
  if (neighbor) void selectMapCountry(neighbor.dataset.jumpNeighbor);
}

function bindInspectorDomEvents(atlasInspector, activateTab, onClick, { pfUi, setInspectorSheet }) {
  if (!atlasInspector) return;
  let drag = null;
  const resetDrag = () => {
    if (!drag) return;
    const card = atlasInspector.querySelector('.pf-card');
    if (card) card.style.height = '';
    atlasInspector.classList.remove('is-sheet-dragging');
    drag = null;
  };
  atlasInspector.addEventListener('pointerdown', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.closest('.pf-sheet-head') || target.closest('button')) return;
    const card = atlasInspector.querySelector('.pf-card');
    if (!card) return;
    const maxH = Math.max(240, window.innerHeight - 136);
    drag = { id: event.pointerId, startY: event.clientY, startH: card.getBoundingClientRect().height, maxH, moved: false };
    try { target.setPointerCapture(event.pointerId); } catch { /* pointer capture optional */ }
  });
  atlasInspector.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.abs(dy) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      atlasInspector.classList.add('is-sheet-dragging');
    }
    const card = atlasInspector.querySelector('.pf-card');
    if (card) {
      const nextH = Math.max(70, Math.min(drag.maxH, drag.startH - dy));
      card.style.height = `${Math.round(nextH)}px`;
    }
  });
  const finishDrag = event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dy = event.clientY - drag.startY;
    const moved = drag.moved;
    resetDrag();
    if (!moved || Math.abs(dy) < 28) return;
    pfUi.suppressHeadClick = true;
    window.setTimeout(() => { pfUi.suppressHeadClick = false; }, 120);
    if (dy > 0) setInspectorSheet(pfUi.sheet === 'full' ? 'half' : 'peek');
    else setInspectorSheet(pfUi.sheet === 'peek' ? 'half' : 'full');
  };
  atlasInspector.addEventListener('pointerup', finishDrag);
  atlasInspector.addEventListener('pointercancel', resetDrag);
  atlasInspector.addEventListener('click', onClick);
  atlasInspector.addEventListener('keydown', event => {
    const tabBtn = event.target instanceof Element ? event.target.closest('.pf-tab') : null;
    if (!tabBtn) return;
    const tabs = [...atlasInspector.querySelectorAll('.pf-tab')];
    const index = tabs.indexOf(tabBtn);
    if (index < 0) return;
    const keyMap = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index - 1 + tabs.length) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(keyMap, event.key)) return;
    event.preventDefault();
    activateTab(tabs[keyMap[event.key]].dataset.pfTab, { focusTab: true });
  });
  atlasInspector.addEventListener('scroll', e => {
    if (e.target instanceof HTMLElement && e.target.id === 'pf-gallery-track') syncGalleryNavDom(atlasInspector);
  }, true);
  atlasInspector.addEventListener('error', event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.matches('[data-pf-hero-img]')) { img.closest('.pf-hero')?.classList.add('is-fallback'); img.hidden = true; return; }
    const shot = img.closest('.pf-shot');
    if (shot) shot.innerHTML = `<div class="pf-shot-fallback">${PF_ICON.image}<span>${escapeHtml(img.alt || 'Foto belum bisa dimuat')}</span></div>`;
  }, true);
}

function clearInspectorIdleDom(atlasInspector, pfUi, onSheetChange) {
  pfUi.countryId = null;
  pfUi.phrase = null;
  atlasInspector.removeAttribute('data-sheet');
  atlasInspector.hidden = true;
  atlasInspector.innerHTML = '';
  onSheetChange?.(null);
}

function applyInspectorSheetDom(atlasInspector, state, pfUi, sheet, onSheetChange) {
  if (!atlasInspector) return;
  pfUi.sheet = ['peek', 'half', 'full'].includes(sheet) ? sheet : 'half';
  atlasInspector.dataset.sheet = pfUi.sheet;
  const name = state.catalogById.get(state.selectedMapId)?.name || 'negara ini';
  const minBtn = atlasInspector.querySelector('#pf-sheet-min');
  if (minBtn) {
    minBtn.hidden = pfUi.sheet !== 'half';
    minBtn.setAttribute('aria-label', `Perkecil panel profil ${name}`);
  }
  const toggle = atlasInspector.querySelector('#pf-sheet-toggle');
  if (toggle) {
    toggle.setAttribute('aria-expanded', pfUi.sheet === 'peek' ? 'false' : 'true');
    toggle.setAttribute('aria-label', pfUi.sheet === 'full' ? `Perkecil panel profil ${name}` : `Perbesar panel profil ${name}`);
    toggle.classList.toggle('is-full', pfUi.sheet === 'full');
  }
  const peek = pfUi.sheet === 'peek';
  const scroll = atlasInspector.querySelector('.pf-scroll');
  const foot = atlasInspector.querySelector('.pf-foot');
  if (scroll) scroll.inert = peek;
  if (foot) foot.inert = peek;
  onSheetChange?.(pfUi.sheet);
}

function activateInspectorTabDom(atlasInspector, pfUi, tab, { focusTab = false } = {}) {
  if (!atlasInspector || !['tempat', 'budaya', 'etika', 'glosarium'].includes(tab)) return;
  pfUi.tab = tab;
  atlasInspector.querySelectorAll('.pf-tab').forEach(btn => {
    const active = btn.dataset.pfTab === tab;
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    btn.tabIndex = active ? 0 : -1;
    if (active && focusTab) btn.focus();
  });
  atlasInspector.querySelectorAll('.pf-tabpanel').forEach(panel => { panel.hidden = panel.id !== `pf-panel-${tab}`; });
}

function paintInspectorDom({ atlasInspector, state, prefs, extras, pfUi, getWorld3D, isConquered, setInspectorSheet, ctx }) {
  if (!atlasInspector) return;
  const { countryId, cat, fact, exp, entry, slugHref, cardData, basicsData, dossierData, phase, resetScroll } = ctx;
  const loading = phase === 'loading';
  const cardsFailed = !loading && !cardData;
  const basicsFailed = !loading && !basicsData;
  const bothFailed = cardsFailed && basicsFailed;
  const photos = Array.isArray(cardData?.photos) ? cardData.photos : [];
  const partial = !loading && !bothFailed && (cardsFailed || basicsFailed || cardData?.complete === false || basicsData?.complete === false || photos.length < 4 || (Array.isArray(basicsData?.subjects) && basicsData.subjects.length < 4));
  const pfState = loading ? 'loading' : (bothFailed ? 'error' : (partial ? 'partial' : 'ready'));
  const photo = cardData?.photo || null;
  const photoSrc = photo?.src || getCountryPhoto(countryId) || '';
  const dossierPhrases = pfResolveDossierPhrases(dossierData, basicsData, fact, exp);
  pfUi.phrases = dossierPhrases;
  if (pfUi.phraseIdx >= dossierPhrases.length) pfUi.phraseIdx = 0;

  const phraseBlock = pfRenderPhraseCard({
    cat, fact, slugHref, countryId, phrases: dossierPhrases, phraseIdx: pfUi.phraseIdx,
    saved: extras.savedPhrases.includes(countryId), onSelectPhrase: p => { pfUi.phrase = p; },
  });
  atlasInspector.innerHTML = pfBuildInspectorCardHtml({
    countryId, cat, fact, exp, entry, conquered: Boolean(isConquered?.(countryId)), slugHref, cardData, basicsData, dossierData,
    loading, bothFailed, pfState, photo, photoSrc, photoAlt: photo?.alt || `Pemandangan ikonik ${cat.name}`,
    silhouettePath: photoSrc ? '' : (getWorld3D()?.getCountrySilhouette?.(countryId) || ''),
    activeTab: pfUi.tab, quizState: pfUi.quiz[countryId] || null, phraseBlock,
    visitedCount: extras.visitedCountries.length, totalAtlas: state.catalog.length || 48,
    catalogById: state.catalogById, guided: prefs.guidance === 'guided',
  });
  if (resetScroll) { const sc = atlasInspector.querySelector('.pf-scroll'); if (sc) sc.scrollTop = 0; }
  setInspectorSheet(pfUi.sheet);
  requestAnimationFrame(() => { if (state.selectedMapId === countryId) syncGalleryNavDom(atlasInspector); });
}

export function createInspectorController(deps) {
  const {
    atlasInspector, globalSearchInput, inlineAtlas, motion,
    state, prefs, progress, extras,
    getWorld3D, isConquered, persistExtras, renderTopStats,
    selectMapCountry, setView, openDiscover, openQuestCountry, onAskNara, speak, onSheetChange,
  } = deps;

  const pendingCards = new Map();
  const pendingBasics = new Map();
  const pendingDossiers = new Map();
  const basicsCache = new Map();
  const dossierCache = new Map();
  const pfUi = { tab: 'tempat', quiz: {}, sheet: 'half', token: 0, countryId: null, returnFocus: null, phrase: null, phraseIdx: 0, phrases: [], suppressHeadClick: false };

  const getCountryCard = makeJsonFetcher(state.cardCache, pendingCards, id => `${profileDataBase()}/data/${id}.json`);
  const getCountryBasics = makeJsonFetcher(basicsCache, pendingBasics, id => `${profileDataBase()}/basics/${id}.json`);
  const getCountryDossier = makeJsonFetcher(dossierCache, pendingDossiers, id => `${profileDataBase()}/dossier/${id}.json`);

  onLocaleChange(() => {
    state.cardCache.clear();
    basicsCache.clear();
    dossierCache.clear();
    if (state.selectedMapId) void renderAtlasInspector();
  });

  async function ensureExpeditionForCountry(countryId) {
    if (!countryId) return expeditionCountries[0];
    if (expeditionCountriesById.has(countryId)) { ensureProgressEntry(progress, countryId); return expeditionCountriesById.get(countryId); }
    const cat = state.catalogById.get(countryId) || { id: countryId, name: countryId, region: 'Asia' };
    const [dossier, cardData, basicsData] = await Promise.all([getCountryDossier(countryId), getCountryCard(countryId), getCountryBasics(countryId)]);
    const built = dossier ? buildExpeditionFromDossier(cat, dossier, cardData, basicsData) : null;
    if (!built) return expeditionCountries[0];
    registerDynamicExpedition(built);
    ensureProgressEntry(progress, countryId);
    return built;
  }

  async function openCountryDesk(countryId, stageId = undefined) {
    if (!countryId) { setView('desk', { focus: true }); return; }
    const exp = await ensureExpeditionForCountry(countryId);
    setView('desk', { countryId: exp.id, stageId, focus: true });
  }

  const setInspectorSheet = sheet => applyInspectorSheetDom(atlasInspector, state, pfUi, sheet, onSheetChange);
  const activateTab = (tab, opts) => activateInspectorTabDom(atlasInspector, pfUi, tab, opts);
  const paintInspector = ctx => paintInspectorDom({ atlasInspector, state, prefs, extras, pfUi, getWorld3D, isConquered, setInspectorSheet, ctx });

  async function renderAtlasInspector({ focusDestination = false, focusReading = false } = {}) {
    if (!atlasInspector) return;
    const token = ++pfUi.token;
    const wasOpen = !atlasInspector.hidden && Boolean(pfUi.countryId);
    const hasCountry = Boolean(state.selectedMapId);
    atlasInspector.classList.toggle('is-country-open', hasCountry);
    if (!hasCountry) {
      atlasInspector.classList.remove('is-sheet-entering');
      clearInspectorIdleDom(atlasInspector, pfUi, onSheetChange);
      return;
    }
    atlasInspector.hidden = false;
    if (!wasOpen && !motion.matches) {
      atlasInspector.classList.add('is-sheet-entering');
      window.setTimeout(() => atlasInspector.classList.remove('is-sheet-entering'), 340);
    }
    const countryId = state.selectedMapId;
    const resetScroll = pfUi.countryId !== countryId;
    if (resetScroll) { pfUi.countryId = countryId; pfUi.tab = 'tempat'; pfUi.sheet = 'half'; pfUi.phraseIdx = 0; }
    const cat = state.catalogById.get(countryId);
    if (!cat) { atlasInspector.removeAttribute('data-sheet'); atlasInspector.innerHTML = pfBuildFallbackHtml(countryId, state.catalogStatus === 'loading'); return; }
    if (!extras.visitedCountries.includes(countryId)) { extras.visitedCountries = [...extras.visitedCountries, countryId]; persistExtras(); }
    const base = { countryId, cat, fact: ASIA_FACTS[countryId] || null, exp: expeditionCountriesById.get(countryId) || null, entry: progress[countryId] || null, slugHref: `/profil/${countrySlug(cat.name)}`, resetScroll };
    const [cCard, cBasics, cDossier] = [state.cardCache.get(countryId) || null, basicsCache.get(countryId) || null, dossierCache.get(countryId) || null];
    if (!cCard || !cBasics || !cDossier) paintInspector({ ...base, cardData: cCard, basicsData: cBasics, dossierData: cDossier, phase: 'loading' });
    const [cardData, basicsData, dossierData] = await Promise.all([getCountryCard(countryId), getCountryBasics(countryId), getCountryDossier(countryId)]);
    if (token !== pfUi.token || state.selectedMapId !== countryId) return;
    paintInspector({ ...base, cardData: cardData || null, basicsData: basicsData || null, dossierData: dossierData || null, phase: 'settled' });
    if (focusReading && state.view === 'atlas') requestAnimationFrame(() => { if (state.view === 'atlas' && state.selectedMapId === countryId) atlasInspector?.querySelector('#insp-read-basics')?.focus(); });
    else if (focusDestination && inlineAtlas.matches && state.view === 'atlas') { const t = atlasInspector?.querySelector('.pf-title'); t?.focus({ preventScroll: true }); t?.scrollIntoView({ block: 'center', behavior: 'instant' }); }
  }

  const stepPhrase = (countryId, dir) => {
    if (pfUi.phrases.length <= 1) return;
    pfUi.phraseIdx = (pfUi.phraseIdx + dir + pfUi.phrases.length) % pfUi.phrases.length;
    const cat = state.catalogById.get(countryId);
    const box = atlasInspector.querySelector('#pf-phrase-box');
    if (cat && box) box.outerHTML = pfRenderPhraseCard({ cat, fact: ASIA_FACTS[countryId] || null, slugHref: `/profil/${countrySlug(cat.name)}`, countryId, phrases: pfUi.phrases, phraseIdx: pfUi.phraseIdx, saved: extras.savedPhrases.includes(countryId), onSelectPhrase: p => { pfUi.phrase = p; } });
  };

  bindInspectorDomEvents(atlasInspector, activateTab, event => dispatchInspectorClick(event, {
    atlasInspector, globalSearchInput, motion, state, extras, pfUi,
    caches: [state.cardCache, basicsCache, dossierCache, pendingCards, pendingBasics, pendingDossiers],
    selectMapCountry, setInspectorSheet, activateTab,
    applyQuizState: id => applyQuizStateDom({ atlasInspector, state, pfUi, countryId: id }),
    openDiscover, openQuestCountry, renderAtlasInspector, stepPhrase, setView, openCountryDesk, onAskNara, speak, persistExtras, renderTopStats,
  }), { pfUi, setInspectorSheet });

  return { pfUi, dossierCache, getCountryCard, getCountryBasics, getCountryDossier, ensureExpeditionForCountry, openCountryDesk, renderAtlasInspector };
}
