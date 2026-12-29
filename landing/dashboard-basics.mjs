import { getLocale, onLocaleChange, profileDataBase, translateString } from './i18n.mjs';
import { countrySlug } from './profile/slug.mjs';

const escapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => escapeMap[character]);
const topicIds = new Set(['geografi', 'tempat', 'budaya', 'frasa']);
const isSource = value => typeof value === 'string' && value.startsWith('https://') && URL.canParse(value);

const ICON_SPEAKER = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICON_COPY = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
const ICON_BACK = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>';
const ICON_PIN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>';

const TOPIC_SUBTITLES = {
  geografi: 'Letak & identitas',
  tempat: 'Ruang & ikon',
  budaya: 'Tradisi & etika',
  frasa: 'Sapaan & glosarium',
};

function sourceLink(source, label) {
  return isSource(source?.url)
    ? `<a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(label ?? source.name)}</a>`
    : '';
}

function picture(photo, hero = false) {
  if (typeof photo?.src !== 'string' || !photo.src.startsWith('/landing/profile/') || !photo.alt) return '';
  return `<figure class="basics-photo${hero ? ' basics-photo--hero' : ''}">
    <div class="basics-photo-frame">
      <img src="${escape(photo.src)}" alt="${escape(photo.alt)}" width="${escape(photo.width)}" height="${escape(photo.height)}"
        ${hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    </div>
    <figcaption>
      <span data-basics-photo-error hidden>Foto belum bisa dimuat.</span>
      <strong>${escape(photo.caption)}</strong>
      <small>${sourceLink({ name: photo.author, url: photo.sourceUrl })} ·
        ${sourceLink({ name: photo.license, url: photo.licenseUrl })}
        ${photo.modification ? ` · ${escape(photo.modification)}` : ''}
      </small>
    </figcaption>
  </figure>`;
}

function language(value) {
  return typeof value === 'string' && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(value)
    ? ` lang="${escape(value)}"`
    : '';
}

function phraseCard(phrase, extraPhrases = []) {
  if (!phrase?.script || !phrase.meaning) return '';
  const reading = phrase.reading && phrase.reading !== phrase.script ? phrase.reading : '';
  const copyVal = `${phrase.script}${reading ? ` (${reading})` : ''} = ${phrase.meaning}`;
  const bankItems = extraPhrases.filter(p => p?.script && p?.meaning).slice(0, 6);
  const initialCtx = phrase.useWhen || phrase.context || bankItems[0]?.useWhen || bankItems[0]?.context || '';
  const bankHtml = bankItems.length > 1
    ? `<div class="basics-phrase-bank" role="group" aria-label="Pilih frasa lainnya">
        <span class="basics-phrase-bank-label">Frasa harian (${bankItems.length})</span>
        <div class="basics-phrase-chips">
          ${bankItems.map((item, idx) => `<button type="button" class="basics-phrase-chip${idx === 0 ? ' is-selected' : ''}"
            data-basics-pick-phrase="${idx}"
            data-script="${escape(item.script)}"
            data-reading="${escape(item.reading && item.reading !== item.script ? item.reading : '')}"
            data-meaning="${escape(item.meaning)}"
            data-lang="${escape(item.lang || phrase.lang || 'id-ID')}"
            data-context="${escape(item.useWhen || item.context || '')}">
            <span class="basics-chip-idx">${idx + 1}</span>
            <span>${escape(item.meaning)}</span>
          </button>`).join('')}
        </div>
      </div>`
    : '';
  return `<div class="basics-phrase" data-basics-phrase-stage>
    <div class="basics-phrase-top">
      <div class="basics-phrase-main">
        <p class="basics-script" dir="auto"${language(phrase.lang)} data-phrase-script>${escape(phrase.script)}</p>
        <dl>
          <div data-phrase-reading-row${reading ? '' : ' hidden'}><dt>Cara baca</dt><dd dir="auto"${language(phrase.readingLang)} data-phrase-reading>${escape(reading)}</dd></div>
          <div><dt>Arti</dt><dd data-phrase-meaning>${escape(phrase.meaning)}</dd></div>
        </dl>
        <p class="basics-phrase-ctx" data-phrase-context${initialCtx ? '' : ' hidden'}>${escape(initialCtx)}</p>
      </div>
      <div class="basics-phrase-actions">
        <button type="button" class="basics-phrase-btn is-solid" data-basics-speak="${escape(phrase.script)}" data-basics-lang="${escape(phrase.lang || 'id-ID')}">${ICON_SPEAKER}<span>Dengar</span></button>
        <button type="button" class="basics-phrase-btn" data-basics-copy="${escape(copyVal)}">${ICON_COPY}<span>Salin</span></button>
      </div>
    </div>
    ${bankHtml}
  </div>`;
}

function renderParagraphs(body) {
  const parts = String(body ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  if (!parts.length) return '';
  return parts.map(part => `<p>${escape(part)}</p>`).join('');
}

function renderEtiquetteStrip(dossier) {
  const list = Array.isArray(dossier?.etiquette) ? dossier.etiquette.slice(0, 3) : [];
  if (!list.length) return '';
  return `<div class="basics-etq-strip" aria-label="Panduan etika lokal">
    <p class="basics-substrip-kicker">Etika Lapangan · Lakukan &amp; Hindari</p>
    <div class="basics-etq-grid">
      ${list.map(item => `<article class="basics-etq-card">
        <span class="basics-etq-cat">${escape(item.category || 'etika')}</span>
        <h3>${escape(item.situation)}</h3>
        <p class="basics-etq-do"><strong>Lakukan</strong> ${escape(item.do)}</p>
        <p class="basics-etq-dont"><strong>Hindari</strong> ${escape(item.dont)}</p>
      </article>`).join('')}
    </div>
  </div>`;
}

function pickChapterGlossary(dossier, chapter, limit, usedTerms) {
  const all = Array.isArray(dossier?.glossary) ? dossier.glossary.filter(item => item?.term && item?.meaning) : [];
  if (!all.length) return [];
  const preferred = all.filter(item => item.chapter === chapter && !usedTerms.has(item.term));
  const fallback = all.filter(item => item.chapter !== chapter && !usedTerms.has(item.term));
  const picked = [...preferred, ...fallback].slice(0, limit);
  for (const item of picked) usedTerms.add(item.term);
  return picked;
}

function renderFieldNotes(items, kicker, variant = '') {
  if (!items.length) return '';
  const cls = variant ? ` basics-field-notes--${variant}` : '';
  return `<div class="basics-field-notes${cls}" aria-label="${escape(kicker)}">
    <p class="basics-field-kicker">${escape(kicker)}</p>
    <div class="basics-notes-grid">
      ${items.map(item => `<article class="basics-note-card">
        <div class="basics-note-head">
          <strong>${escape(item.term)}</strong>
          ${item.script && item.script !== item.term ? `<span dir="auto">${escape(item.script)}</span>` : ''}
        </div>
        <p class="basics-note-meaning">${escape(item.meaning)}</p>
        ${item.note ? `<p class="basics-note-sub">${escape(item.note)}</p>` : ''}
      </article>`).join('')}
    </div>
  </div>`;
}

function topicSection({ topic, heroSource, index, dossier, usedTerms, countryId = '', canOpenDesk = false, actionLabel = 'Mulai Quest Negara' }) {
  const facts = Array.isArray(topic.facts)
    ? topic.facts.filter(fact => typeof fact?.label === 'string' && typeof fact.value === 'string')
    : [];
  const location = topic.location;
  const photo = topic.photo?.src === heroSource ? '' : picture(topic.photo);
  const num = String(index + 1).padStart(2, '0');
  const dossierPhrases = topic.id === 'frasa' && Array.isArray(dossier?.phrases) ? dossier.phrases : [];
  const primaryPhrase = topic.phrase || dossierPhrases[0] || null;
  const variant = `basics-topic--${topic.id}`;

  if (topic.id === 'geografi') {
    return `<section class="basics-topic ${variant}" data-basics-section="${topic.id}" data-chapter-num="${num}" aria-labelledby="basics-${topic.id}">
      <div class="basics-topic-text">
        <p class="basics-topic-label"><span class="basics-topic-num">${num}</span>${escape(topic.label)}</p>
        <h2 id="basics-${topic.id}" tabindex="-1">${escape(topic.title)}</h2>
        <p class="basics-goal">${escape(topic.goal)}</p>
        ${renderParagraphs(topic.body)}
        <p class="basics-source">Rujukan · ${sourceLink(topic.source)}</p>
      </div>
      ${facts.length ? `<dl class="basics-facts basics-facts--mosaic" aria-label="Fakta utama negara">${facts.map((fact, idx) => `<div class="basics-fact-tile${idx === 0 ? ' is-featured' : (idx === 3 ? ' is-tinted' : '')}">
        <dt>${escape(fact.label)}</dt>
        <dd class="basics-fact-val">${escape(fact.value)}</dd>
        <dd class="basics-fact-src">${sourceLink({ url: fact.sourceUrl }, `Sumber ${fact.label.toLocaleLowerCase('id')}`)}</dd>
      </div>`).join('')}</dl>` : ''}
    </section>`;
  }

  const locationHtml = location
    ? `<p class="basics-location">${ICON_PIN}<span><strong>Lokasi cerita</strong> ${sourceLink({ name: location.name, url: location.sourceUrl })}</span></p>`
    : '';
  const visualNotes = topic.id === 'tempat'
    ? renderFieldNotes(pickChapterGlossary(dossier, 'tempat', 2, usedTerms), 'Catatan Lanskap & Situs')
    : topic.id === 'budaya'
      ? renderFieldNotes(pickChapterGlossary(dossier, 'budaya', 2, usedTerms), 'Kamus Adat Lokal', 'dark')
      : topic.id === 'frasa'
        ? renderFieldNotes(pickChapterGlossary(dossier, 'frasa', 6, usedTerms), 'Mini Glosarium Budaya', 'quad')
        : '';
  const deskCallout = topic.id === 'frasa' && canOpenDesk && countryId
    ? `<div class="basics-desk-callout">
        <div>
          <span class="basics-field-kicker">Langkah Berikutnya</span>
          <strong>Uji pemahaman &amp; praktikkan langsung materi ini</strong>
        </div>
        <button type="button" class="cta-primary" data-basics-desk="${escape(countryId)}">${escape(actionLabel)} &#8594;</button>
      </div>`
    : '';
  const locationInVisual = Boolean(photo && locationHtml && topic.id === 'tempat');
  const visualParts = [photo, locationInVisual ? locationHtml : '', visualNotes, deskCallout].filter(Boolean).join('');
  const hasVisual = Boolean(visualParts);
  const extraStrip = topic.id === 'budaya' ? renderEtiquetteStrip(dossier) : '';

  return `<section class="basics-topic ${variant}${hasVisual ? ' has-photo' : ''}" data-basics-section="${topic.id}" data-chapter-num="${num}" aria-labelledby="basics-${topic.id}">
    <div class="basics-topic-spread">
      <div class="basics-topic-text">
        <p class="basics-topic-label"><span class="basics-topic-num">${num}</span>${escape(topic.label)}</p>
        <h2 id="basics-${topic.id}" tabindex="-1">${escape(topic.title)}</h2>
        <p class="basics-goal">${escape(topic.goal)}</p>
        ${topic.id === 'frasa' ? phraseCard(primaryPhrase, dossierPhrases) : ''}
        ${renderParagraphs(topic.body)}
        ${locationInVisual ? '' : locationHtml}
        <p class="basics-source">Rujukan · ${sourceLink(topic.source)}</p>
      </div>
      ${hasVisual ? `<div class="basics-visual-col">${visualParts}</div>` : ''}
    </div>
    ${extraStrip}
  </section>`;
}

function renderCompanionRail({ data, dossier, activeTopic, peers, openDesk, actionLabel }) {
  const frasaSubject = data.subjects.find(s => s.id === 'frasa');
  const railPhrase = frasaSubject?.phrase || dossier?.phrases?.[0] || null;
  const railEtq = dossier?.etiquette?.[0] || null;
  const railPhraseHtml = railPhrase?.script
    ? `<div class="basics-rail-card basics-rail-phrase">
        <span class="basics-rail-kicker">Sapaan Kunci</span>
        <strong class="basics-rail-script" dir="auto"${language(railPhrase.lang)}>${escape(railPhrase.script)}</strong>
        ${railPhrase.reading && railPhrase.reading !== railPhrase.script ? `<span class="basics-rail-reading">${escape(railPhrase.reading)}</span>` : ''}
        <p class="basics-rail-meaning">“${escape(railPhrase.meaning)}”</p>
        <button type="button" class="basics-phrase-btn is-solid basics-rail-speak" data-basics-speak="${escape(railPhrase.script)}" data-basics-lang="${escape(railPhrase.lang || 'id-ID')}">${ICON_SPEAKER}<span>Dengar Sapaan</span></button>
      </div>`
    : '';
  const railEtqHtml = railEtq?.do
    ? `<div class="basics-rail-card basics-rail-tip">
        <span class="basics-rail-kicker">Catatan Etika</span>
        <strong>${escape(railEtq.situation)}</strong>
        <p>${escape(railEtq.do)}</p>
      </div>`
    : '';
  const peersHtml = peers.length
    ? `<div class="basics-rail-card basics-rail-peers">
        <span class="basics-rail-kicker">Tetangga ${escape(data.region)}</span>
        <div class="basics-peer-list">
          ${peers.map(peer => `<button type="button" class="basics-peer-chip" data-basics-peer="${escape(peer.id)}">${escape(peer.name)}</button>`).join('')}
        </div>
      </div>`
    : '';

  return `<aside class="basics-rail" aria-label="Navigasi dan pendamping bacaan">
    <nav class="basics-index" aria-label="Topik Dasar">
      <h2>Daftar topik</h2>
      ${data.subjects.map((item, idx) => `<button type="button" class="${activeTopic === item.id ? 'is-active' : ''}" data-basics-jump="${item.id}" ${activeTopic === item.id ? 'aria-current="location"' : ''}>
        <span class="basics-idx-num">${String(idx + 1).padStart(2, '0')}</span>
        <span class="basics-idx-copy"><strong>${escape(item.label)}</strong><small>${escape(TOPIC_SUBTITLES[item.id] || '')}</small></span>
      </button>`).join('')}
      ${openDesk ? `<button type="button" class="basics-index-desk" data-basics-desk="${escape(data.id)}">${escape(actionLabel)} &#8594;</button>` : ''}
    </nav>
    ${railPhraseHtml}
    ${railEtqHtml}
    ${peersHtml}
  </aside>`;
}

function topLine(profileHref = '', countryId = '', actionLabel = 'Mulai Quest Negara') {
  return `<div class="basics-return">
    <button type="button" class="cta-secondary" data-basics-back>${ICON_BACK}<span>Kembali ke Atlas</span></button>
    <div class="basics-return-right">
      ${countryId ? `<button type="button" class="cta-primary basics-desk-cta" data-basics-desk="${escape(countryId)}">${escape(actionLabel)} &#8594;</button>` : ''}
      ${profileHref ? `<a class="cta-secondary" href="${escape(profileHref)}">Profil lengkap<span aria-hidden="true"> &#8599;</span></a>` : ''}
    </div>
  </div>`;
}

function isPackage(data, id, country) {
  const validName = !country || data.name === country.name || data.name === translateString(country.name, 'en');
  const validRegion = !country || data.region === country.region || data.region === translateString(country.region, 'en');
  return data?.id === id && data.version === 1 && typeof data.name === 'string' && data.name.trim()
    && typeof data.region === 'string' && data.region.trim()
    && validName && validRegion
    && Array.isArray(data.subjects) && data.subjects.length > 0
    && new Set(data.subjects.map(topic => topic?.id)).size === data.subjects.length
    && data.subjects.every(topic => topicIds.has(topic?.id) && typeof topic.title === 'string'
      && typeof topic.body === 'string' && isSource(topic.source?.url));
}

function isCompletePackage(data, profileHref) {
  const geography = data.subjects.find(topic => topic.id === 'geografi');
  const place = data.subjects.find(topic => topic.id === 'tempat');
  const phrase = data.subjects.find(topic => topic.id === 'frasa')?.phrase;
  const photo = data.photo;
  return Boolean(data.complete === true && data.profileHref === profileHref && data.subjects.length === topicIds.size
    && data.summary?.trim() && geography?.facts?.length >= 3
    && geography.facts.every(fact => fact?.label && fact.value && isSource(fact.sourceUrl))
    && place?.location?.name && isSource(place.location.sourceUrl) && phrase?.script && phrase.meaning
    && photo?.src?.startsWith('/landing/profile/') && photo.alt && photo.author
    && isSource(photo.sourceUrl) && isSource(photo.licenseUrl));
}

export function createDashboardBasics({
  container,
  getCountry,
  getDossier = null,
  getRegionPeers = null,
  isGuided,
  goBack,
  openDesk = null,
  getActionLabel = null,
  openCountryBasics = null,
  speak = null,
}) {
  let activeId;
  let activeRequest;
  let activeTopic = 'geografi';
  let scrollObserver = null;
  const cache = new Map();

  function setActiveJump(topic) {
    if (!topicIds.has(topic)) return;
    activeTopic = topic;
    container.querySelectorAll('[data-basics-jump]').forEach(btn => {
      const isCur = btn.dataset.basicsJump === topic;
      btn.classList.toggle('is-active', isCur);
      if (isCur) btn.setAttribute('aria-current', 'location');
      else btn.removeAttribute('aria-current');
    });
  }

  function bindScrollSpy() {
    scrollObserver?.disconnect();
    scrollObserver = null;
    if (typeof IntersectionObserver !== 'function') return;
    const sections = [...container.querySelectorAll('[data-basics-section]')];
    if (!sections.length) return;
    scrollObserver = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      const id = visible[0]?.target?.dataset?.basicsSection;
      if (id && id !== activeTopic) setActiveJump(id);
    }, { rootMargin: '-14% 0px -62% 0px', threshold: 0.01 });
    for (const sec of sections) scrollObserver.observe(sec);
  }

  function paint(body, state, focus = false) {
    scrollObserver?.disconnect();
    scrollObserver = null;
    container.innerHTML = `<article class="basics-reading" data-basics-state="${state}">${body}</article>`;
    if (focus) container.querySelector('h1')?.focus({ preventScroll: true });
  }

  function display(data, dossier, focus, topic = '') {
    const complete = data.complete;
    activeTopic = topicIds.has(topic) ? topic : (data.subjects[0]?.id || 'geografi');
    const geoFacts = (data.subjects.find(s => s.id === 'geografi')?.facts || []).slice(0, 3);
    const heroFacts = geoFacts.length
      ? `<dl class="basics-hero-meta" aria-label="Ringkasan identitas ${escape(data.name)}">
          ${geoFacts.map(f => `<div><dt>${escape(f.label)}</dt><dd>${escape(f.value)}</dd></div>`).join('')}
        </dl>`
      : '';
    const peers = typeof getRegionPeers === 'function' ? (getRegionPeers(data.id) || []) : [];
    const actionLabel = typeof getActionLabel === 'function' ? getActionLabel(data.id) : 'Mulai Quest Negara';
    const usedTerms = new Set();

    paint(`
      ${topLine(data.profileHref, data.id, actionLabel)}
      <header class="basics-lead">
        <div class="basics-intro">
          <p class="basics-kicker">Bacaan Dasar <span aria-hidden="true">·</span> ${escape(data.region)}</p>
          <h1 tabindex="-1">${escape(data.name)}</h1>
          ${data.summary ? `<p class="basics-summary">${escape(data.summary)}</p>` : ''}
          ${heroFacts}
          ${isGuided() ? '<p class="basics-nara"><strong>Saran Nara</strong> Mulai dari Geografi untuk mengenal letaknya, lalu lanjutkan ke Tempat, Budaya, dan Frasa.</p>' : ''}
        </div>
        ${picture(data.photo, true)}
      </header>
      ${complete ? '' : `<div class="basics-notice">
        <p role="status">Sebagian materi Dasar belum tersedia. Kamu tetap bisa membaca topik di bawah.</p>
        <button type="button" class="cta-secondary" data-basics-retry>Coba lagi</button>
      </div>`}
      <div class="basics-layout">
        ${renderCompanionRail({ data, dossier, activeTopic, peers, openDesk, actionLabel })}
        <div class="basics-topics">
          ${data.subjects.map((item, idx) => topicSection({
            topic: item, heroSource: data.photo?.src, index: idx, dossier, usedTerms,
            countryId: data.id, canOpenDesk: Boolean(openDesk), actionLabel,
          })).join('')}
          <footer class="basics-footer">${topLine(data.profileHref, data.id, actionLabel)}</footer>
        </div>
      </div>
    `, complete ? 'ready' : 'partial', focus);

    bindScrollSpy();

    if (topicIds.has(topic)) {
      requestAnimationFrame(() => {
        const heading = container.querySelector(`#basics-${topic}`);
        heading?.focus({ preventScroll: true });
        heading?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'instant' });
      });
    }
  }

  async function open(countryId, { focus = false, topic = '' } = {}) {
    activeRequest?.abort();
    activeId = countryId;
    const country = getCountry(countryId);
    const knownProfile = country ? `/profil/${countrySlug(country.name)}` : '';
    if (!/^[A-Z]{3}$/.test(countryId ?? '')) {
      paint(`${topLine()}<div class="basics-message">
        <h1 tabindex="-1">Pilih negara untuk mulai membaca</h1>
        <p>Kamu bisa memilih tujuan lewat atlas atau pencarian negara.</p>
      </div>`, 'empty', focus);
      return;
    }
    const cacheKey = `${getLocale()}:${countryId}`;
    const dossierPromise = typeof getDossier === 'function'
      ? Promise.resolve(getDossier(countryId)).catch(() => null)
      : Promise.resolve(null);
    if (cache.has(cacheKey)) {
      const cached = cache.get(cacheKey);
      const dossier = await dossierPromise;
      if (activeId !== countryId) return;
      display(cached, dossier, focus, topic);
      return;
    }
    const request = new AbortController();
    activeRequest = request;
    paint(`${topLine(knownProfile)}<div class="basics-message">
      <h1 tabindex="-1">${escape(country?.name || 'Materi Dasar')}</h1>
      <p role="status">Memuat bacaan…</p>
    </div>`, 'loading', focus);
    try {
      const [response, dossier] = await Promise.all([
        fetch(`${profileDataBase()}/basics/${countryId}.json`, { signal: request.signal }),
        dossierPromise,
      ]);
      const data = response.ok ? await response.json() : null;
      if (request.signal.aborted) return;
      if (response.status === 404) {
        paint(`${topLine(knownProfile)}<div class="basics-message">
          <h1 tabindex="-1">Materi Dasar belum tersedia</h1>
          <p>Pilih negara lain di Atlas atau buka profil jika tersedia.</p>
        </div>`, 'empty', focus && container.contains(document.activeElement));
        return;
      }
      const selectedCountry = getCountry(countryId);
      if (!isPackage(data, countryId, selectedCountry)) throw new Error('Paket Dasar tidak bisa dibaca.');
      const profileHref = `/profil/${countrySlug(selectedCountry?.name ?? data.name)}`;
      const checked = { ...data, profileHref, complete: isCompletePackage(data, profileHref) };
      if (checked.complete) cache.set(cacheKey, checked);
      display(checked, dossier, focus && container.contains(document.activeElement), topic);
    } catch {
      if (request.signal.aborted) return;
      paint(`${topLine(knownProfile)}<div class="basics-message">
        <h1 tabindex="-1">Bacaan belum bisa dimuat</h1>
        <p role="status">Coba lagi untuk memuat materi dari negara ini.</p>
        <button type="button" class="cta-primary" data-basics-retry>Coba lagi</button>
      </div>`, 'error', focus && container.contains(document.activeElement));
    }
  }

  container.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-basics-back')) { goBack(activeId); return; }
    if (button.hasAttribute('data-basics-retry')) { void open(activeId, { focus: true }); return; }
    if (button.dataset.basicsDesk && openDesk) { openDesk(button.dataset.basicsDesk); return; }
    if (button.dataset.basicsPeer && openCountryBasics) { openCountryBasics(button.dataset.basicsPeer); return; }

    if (button.hasAttribute('data-basics-pick-phrase')) {
      const stage = button.closest('[data-basics-phrase-stage]');
      if (!stage) return;
      stage.querySelectorAll('[data-basics-pick-phrase]').forEach(chip => chip.classList.toggle('is-selected', chip === button));
      const { script = '', reading = '', meaning = '', lang = 'id-ID', context = '' } = button.dataset;
      const scriptEl = stage.querySelector('[data-phrase-script]');
      const readRow = stage.querySelector('[data-phrase-reading-row]');
      const readEl = stage.querySelector('[data-phrase-reading]');
      const meanEl = stage.querySelector('[data-phrase-meaning]');
      const ctxEl = stage.querySelector('[data-phrase-context]');
      const speakBtn = stage.querySelector('[data-basics-speak]');
      const copyBtn = stage.querySelector('[data-basics-copy]');
      if (scriptEl) { scriptEl.textContent = script; scriptEl.lang = lang; }
      if (readEl) readEl.textContent = reading;
      if (readRow) readRow.hidden = !reading;
      if (meanEl) meanEl.textContent = meaning;
      if (ctxEl) { ctxEl.textContent = context; ctxEl.hidden = !context; }
      if (speakBtn) { speakBtn.dataset.basicsSpeak = script; speakBtn.dataset.basicsLang = lang; }
      if (copyBtn) copyBtn.dataset.basicsCopy = `${script}${reading ? ` (${reading})` : ''} = ${meaning}`;
      return;
    }

    if (button.dataset.basicsSpeak) {
      const text = button.dataset.basicsSpeak;
      const lang = button.dataset.basicsLang || 'id-ID';
      if (speak) {
        speak(text, lang, button);
      } else if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(u);
      }
      return;
    }

    if (button.dataset.basicsCopy) {
      const span = button.querySelector('span');
      const finish = ok => {
        if (span) span.textContent = ok ? 'Tersalin' : 'Gagal';
        window.setTimeout(() => { if (span && button.isConnected) span.textContent = 'Salin'; }, 1500);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(button.dataset.basicsCopy).then(() => finish(true)).catch(() => finish(false));
      } else finish(false);
      return;
    }

    const topic = button.dataset.basicsJump;
    if (!topicIds.has(topic)) return;
    setActiveJump(topic);
    const heading = container.querySelector(`#basics-${topic}`);
    heading?.focus({ preventScroll: true });
    heading?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  container.addEventListener('error', event => {
    if (!(event.target instanceof HTMLImageElement)) return;
    event.target.hidden = true;
    const notice = event.target.closest('figure')?.querySelector('[data-basics-photo-error]');
    if (notice) notice.hidden = false;
  }, true);

  onLocaleChange(() => {
    cache.clear();
    if (activeId && !container.closest('[hidden]')) {
      void open(activeId, { topic: activeTopic, focus: false });
    }
  });

  return { open, close: () => { activeRequest?.abort(); scrollObserver?.disconnect(); scrollObserver = null; } };
}
