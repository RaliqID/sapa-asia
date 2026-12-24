import { countrySlug } from './profile/slug.mjs';

const escapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, character => escapeMap[character]);
const topicIds = new Set(['geografi', 'tempat', 'budaya', 'frasa']);
const isSource = value => typeof value === 'string' && value.startsWith('https://') && URL.canParse(value);

function sourceLink(source, label) {
  return isSource(source?.url) ? `<a href="${escape(source.url)}">${escape(label ?? source.name)}</a>` : '';
}

function picture(photo, hero = false) {
  if (typeof photo?.src !== 'string' || !photo.src.startsWith('/landing/profile/') || !photo.alt) return '';
  return `<figure class="basics-photo${hero ? ' basics-photo--hero' : ''}">
    <img src="${escape(photo.src)}" alt="${escape(photo.alt)}" width="${escape(photo.width)}" height="${escape(photo.height)}"
      ${hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
    <figcaption>
      <span data-basics-photo-error hidden>Foto belum bisa dimuat.</span>
      <span>${escape(photo.caption)}</span>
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

function phraseCard(phrase) {
  if (!phrase?.script || !phrase.meaning) return '';
  return `<div class="basics-phrase">
    <p class="basics-script" dir="auto"${language(phrase.lang)}>${escape(phrase.script)}</p>
    <dl>
      ${phrase.reading && phrase.reading !== phrase.script
        ? `<div><dt>Cara baca</dt><dd dir="auto"${language(phrase.readingLang)}>${escape(phrase.reading)}</dd></div>` : ''}
      <div><dt>Arti</dt><dd>${escape(phrase.meaning)}</dd></div>
    </dl>
  </div>`;
}

function topicSection(topic, heroSource) {
  const facts = Array.isArray(topic.facts)
    ? topic.facts.filter(fact => typeof fact?.label === 'string' && typeof fact.value === 'string')
    : [];
  const location = topic.location;
  const photo = topic.photo?.src === heroSource ? '' : picture(topic.photo);
  return `<section class="basics-topic" data-basics-section="${topic.id}" aria-labelledby="basics-${topic.id}">
    <div class="basics-topic-text">
      <p class="basics-topic-label">${escape(topic.label)}</p>
      <h2 id="basics-${topic.id}" tabindex="-1">${escape(topic.title)}</h2>
      <p class="basics-goal">${escape(topic.goal)}</p>
      ${phraseCard(topic.phrase)}
      <p>${escape(topic.body)}</p>
      ${facts.length ? `<dl class="basics-facts">${facts.map(fact => `<div>
        <dt>${escape(fact.label)}</dt><dd>${escape(fact.value)}</dd>
        <dd>${sourceLink({ url: fact.sourceUrl }, `Sumber ${fact.label.toLocaleLowerCase('id')}`)}</dd>
      </div>`).join('')}</dl>` : ''}
      ${location ? `<p class="basics-location"><strong>Lokasi</strong>
        ${sourceLink({ name: location.name, url: location.sourceUrl })}
      </p>` : ''}
      <p class="basics-source">Rujukan · ${sourceLink(topic.source)}</p>
    </div>
    ${photo}
  </section>`;
}

function topLine(profileHref = '') {
  return `<div class="basics-return">
    <button type="button" class="cta-secondary" data-basics-back>Kembali ke Atlas</button>
    ${profileHref ? `<a class="cta-secondary" href="${escape(profileHref)}">Profil lengkap</a>` : ''}
  </div>`;
}

function isPackage(data, id, country) {
  return data?.id === id && data.version === 1 && typeof data.name === 'string' && data.name.trim()
    && typeof data.region === 'string' && data.region.trim()
    && (!country || (data.name === country.name && data.region === country.region))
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

export function createDashboardBasics({ container, getCountry, isGuided, goBack }) {
  let activeId;
  let activeRequest;
  const cache = new Map();

  function paint(body, state, focus = false) {
    container.innerHTML = `<article class="basics-reading" data-basics-state="${state}">${body}</article>`;
    if (focus) container.querySelector('h1')?.focus({ preventScroll: true });
  }

  function display(data, focus) {
    const complete = data.complete;
    paint(`
      ${topLine(data.profileHref)}
      <div class="basics-lead">
        <div class="basics-intro">
          <p class="basics-kicker">Dasar <span aria-hidden="true">·</span> ${escape(data.region)}</p>
          <h1 tabindex="-1">${escape(data.name)}</h1>
          ${data.summary ? `<p>${escape(data.summary)}</p>` : ''}
          ${isGuided() ? '<p class="basics-nara"><strong>Saran Nara</strong> Mulai dari Geografi untuk mengenal letaknya, lalu pilih topik yang menarik bagimu.</p>' : ''}
        </div>
        ${picture(data.photo, true)}
      </div>
      ${complete ? '' : `<div class="basics-notice">
        <p role="status">Sebagian materi Dasar belum tersedia. Kamu tetap bisa membaca topik di bawah.</p>
        <button type="button" class="cta-secondary" data-basics-retry>Coba lagi</button>
      </div>`}
      <div class="basics-layout">
        <nav class="basics-index" aria-label="Topik Dasar">
          <h2>Isi bacaan</h2>
          ${data.subjects.map(topic => `<button type="button" data-basics-jump="${topic.id}">${escape(topic.label)}</button>`).join('')}
        </nav>
        <div class="basics-topics">
          ${data.subjects.map(topic => topicSection(topic, data.photo?.src)).join('')}
          <footer class="basics-footer">${topLine(data.profileHref)}</footer>
        </div>
      </div>
    `, complete ? 'ready' : 'partial', focus);
  }

  async function open(countryId, { focus = false } = {}) {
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
    if (cache.has(countryId)) {
      display(cache.get(countryId), focus);
      return;
    }
    const request = new AbortController();
    activeRequest = request;
    paint(`${topLine(knownProfile)}<div class="basics-message">
      <h1 tabindex="-1">${escape(country?.name || 'Materi Dasar')}</h1>
      <p role="status">Memuat bacaan…</p>
    </div>`, 'loading', focus);
    try {
      const response = await fetch(`/landing/profile/basics/${countryId}.json`, { signal: request.signal });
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
      if (checked.complete) cache.set(countryId, checked);
      display(checked, focus && container.contains(document.activeElement));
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
    if (button.hasAttribute('data-basics-back')) goBack(activeId);
    if (button.hasAttribute('data-basics-retry')) void open(activeId, { focus: true });
    const topic = button.dataset.basicsJump;
    if (!topicIds.has(topic)) return;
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

  return { open, close: () => activeRequest?.abort() };
}
