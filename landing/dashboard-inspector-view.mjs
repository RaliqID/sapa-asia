import {
  REGIONS,
  STAGES,
  countCountryDone,
  emptyProgressEntry,
  escapeHtml,
  firstUnfinishedStage,
} from './dashboard-prefs.mjs';
import { getLocale } from './i18n.mjs';

const PHRASE_CATEGORY_LABELS = {
  'terima-kasih': { id: 'terima kasih', en: 'thank you' },
  sapaan: { id: 'sapaan', en: 'greeting' },
  maaf: { id: 'maaf', en: 'apology' },
  arah: { id: 'arah', en: 'directions' },
  harga: { id: 'harga', en: 'price' },
  darurat: { id: 'darurat', en: 'emergency' },
  kecil: { id: 'percakapan ringan', en: 'small talk' },
  bantuan: { id: 'bantuan', en: 'help' },
  angka: { id: 'angka', en: 'numbers' },
};
const PHRASE_REGISTER_LABELS = {
  sopan: { id: 'sopan', en: 'polite' },
  netral: { id: 'netral', en: 'neutral' },
  akrab: { id: 'akrab', en: 'casual' },
};

export const PF_TOPICS = [
  { id: 'geografi', label: 'Geografi' },
  { id: 'tempat', label: 'Tempat' },
  { id: 'budaya', label: 'Budaya' },
  { id: 'frasa', label: 'Frasa' },
];

export const PF_MISSION_STAGES = STAGES.filter(stage => ['listen', 'build', 'dialogue', 'route'].includes(stage.id));
export const PF_UN_M49_URL = 'https://unstats.un.org/unsd/methodology/m49/';

export const PF_ICON = {
  back: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m11 18-6-6 6-6"/></svg>',
  pin: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4V4Z"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5v.5"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>',
  chevronDown: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  check: '<svg class="pf-step-check" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
  external: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
  desk: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h9M8.5 4v2m-3 0c0 4 2 7 6 9m-1-9c-1 3.5-3.5 6.5-6.5 8.5M14 19l3.5-9 3.5 9m-5.6-3h4.2"/></svg>',
  quiz: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V5l13 4-13 4"/></svg>',
  map: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z"/><path d="M9 4v14"/><path d="M15 6v14"/></svg>',
  image: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>',
};

export function pfSafeUrl(value) {
  return typeof value === 'string' && value.startsWith('https://') && URL.canParse(value) ? value : '';
}

export function pfHost(url) {
  if (!url) return '';
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

export function pfCoords(pair) {
  if (!Array.isArray(pair) || pair.length < 2) return '';
  const lng = Number(pair[0]);
  const lat = Number(pair[1]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return '';
  return `${Math.abs(lat).toFixed(1)}\u00b0 ${lat >= 0 ? 'LU' : 'LS'} \u00b7 ${Math.abs(lng).toFixed(1)}\u00b0 BT`;
}

function pfRotate(items, offset) {
  const index = offset % items.length;
  return [...items.slice(index), ...items.slice(0, index)];
}

export function pfQuizOptions(countryId, region) {
  const regions = REGIONS.slice(1);
  const seed = [...countryId].reduce((total, ch) => total * 31 + ch.charCodeAt(0), 0);
  const others = pfRotate(regions.filter(item => item !== region), seed).slice(0, 2);
  return pfRotate([region, ...others], seed);
}

export function pfCredit(photo) {
  const author = escapeHtml(photo?.author || '');
  const license = escapeHtml(photo?.license || '');
  const source = pfSafeUrl(photo?.sourceUrl);
  const licenseUrl = pfSafeUrl(photo?.licenseUrl);
  const authorPart = author ? (source ? `<a href="${escapeHtml(source)}" target="_blank" rel="noopener noreferrer">${author}</a>` : author) : '';
  const licensePart = license ? (licenseUrl ? `<a href="${escapeHtml(licenseUrl)}" target="_blank" rel="noopener noreferrer">${license}</a>` : license) : '';
  return [authorPart, licensePart].filter(Boolean).join(' &middot; ');
}

function pfSkeleton(lines = 3) {
  return `<div class="pf-skel-stack" aria-hidden="true">${['100%', '92%', '64%'].slice(0, lines).map(w => `<span class="pf-skel" style="width:${w}"></span>`).join('')}</div>`;
}

function pfInlinePhoto(photo) {
  const src = typeof photo?.src === 'string' && photo.src.startsWith('/landing/profile/') ? photo.src : '';
  if (!src) return '';
  const credit = pfCredit(photo);
  return `<figure class="pf-inline-photo"><img src="${escapeHtml(src)}" alt="${escapeHtml(photo.alt || photo.caption || '')}" width="${escapeHtml(photo.width || 960)}" height="${escapeHtml(photo.height || 640)}" loading="lazy" decoding="async"><figcaption>${escapeHtml(photo.caption || '')}${credit ? ` &middot; ${credit}` : ''}</figcaption></figure>`;
}

function pfLocation(location) {
  if (!location?.name) return '';
  const coords = pfCoords(location.coordinates);
  const url = pfSafeUrl(location.sourceUrl);
  const sourceLabel = escapeHtml(location.sourceName || pfHost(url) || 'sumber lokasi');
  return `<p class="pf-loc">${PF_ICON.pin}<span>Titik cerita: ${escapeHtml(location.name)}${coords ? ` &middot; ${escapeHtml(coords)}` : ''}</span>${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="Sumber lokasi: ${sourceLabel}">&#8599;</a>` : ''}</p>`;
}

function pfParagraphs(body) {
  return String(body ?? '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p class="pf-panel-body">${escapeHtml(p)}</p>`).join('');
}

function pfEtiquetteContent(vm) {
  const etqList = Array.isArray(vm.dossierData?.etiquette) ? vm.dossierData.etiquette : [];
  const srcMap = new Map((vm.dossierData?.sources || []).map(s => [s.id, s]));
  if (etqList.length) {
    return `<div class="pf-etq-list">${etqList.map(item => {
      const src = srcMap.get(item.sourceId);
      const url = pfSafeUrl(src?.url);
      return `<article class="pf-etq-card"><header class="pf-etq-head"><span class="pf-etq-cat">${escapeHtml(item.category || 'etika')}</span><strong>${escapeHtml(item.situation)}</strong></header><p class="pf-etq-do"><span>Lakukan</span>${escapeHtml(item.do)}</p><p class="pf-etq-dont"><span>Hindari</span>${escapeHtml(item.dont)}</p>${url ? `<a class="pf-etq-src" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(src.name || pfHost(url))} &#8599;</a>` : ''}</article>`;
    }).join('')}</div>`;
  }
  if (vm.etiquette) return `<blockquote class="pf-etiquette"><span class="pf-kicker">Etika lokal</span><p>${escapeHtml(vm.etiquette)}</p></blockquote>`;
  return `<p class="pf-missing">Catatan etika belum tersedia untuk negara ini. <a href="${escapeHtml(vm.slugHref)}">Buka profil lengkap &#8599;</a></p>`;
}

function pfGlossaryContent(vm) {
  const glossList = Array.isArray(vm.dossierData?.glossary) ? vm.dossierData.glossary : [];
  if (!glossList.length) return `<p class="pf-missing">Glosarium untuk ${escapeHtml(vm.cat.name)} sedang dimuat.</p>`;
  return `<div class="pf-gloss-list">${glossList.map(item => `
    <article class="pf-gloss-item">
      <div class="pf-gloss-top">
        <strong>${escapeHtml(item.term)}</strong>
        ${item.script && item.script !== item.term ? `<span class="pf-gloss-script" dir="auto">${escapeHtml(item.script)}</span>` : ''}
        <span class="pf-gloss-ch">${escapeHtml(item.chapter || '')}</span>
      </div>
      <p class="pf-gloss-meaning">${escapeHtml(item.meaning)}</p>
      ${item.note ? `<p class="pf-gloss-note">${escapeHtml(item.note)}</p>` : ''}
    </article>`).join('')}</div>`;
}

export function pfTabPanel(tab, vm, activeTab) {
  const hiddenAttr = activeTab === tab ? '' : ' hidden';
  let inner = '';
  if (vm.loading && !vm.basicsData && !vm.dossierData) {
    inner = pfSkeleton(3);
  } else if (vm.basicsFailed && !vm.dossierData) {
    const labels = { tempat: 'tempat', budaya: 'budaya', glosarium: 'glosarium', etika: 'etika' };
    inner = `<div class="pf-error pf-error--inline" role="alert"><h3 class="pf-error-title">Materi bacaan belum tersedia</h3><p>Cerita ${labels[tab] || 'etika'} ${escapeHtml(vm.cat.name)} gagal dimuat.</p><div class="pf-error-actions"><button type="button" class="pf-btn" data-pf-retry>Coba lagi</button><a class="pf-link" href="${escapeHtml(vm.slugHref)}">Buka profil lengkap &#8599;</a></div></div>`;
  } else if (tab === 'etika') {
    inner = pfEtiquetteContent(vm);
  } else if (tab === 'glosarium') {
    inner = pfGlossaryContent(vm);
  } else {
    const subject = vm.basicsData?.subjects?.find(item => item.id === tab);
    if (!subject?.title || !subject?.body) {
      inner = `<p class="pf-missing">Cerita ${tab === 'tempat' ? 'Tempat' : 'Budaya'} belum tersedia untuk negara ini. <a href="${escapeHtml(vm.slugHref)}">Buka profil lengkap &#8599;</a></p>`;
    } else {
      const sourceUrl = pfSafeUrl(subject.source?.url);
      inner = `<h3 class="pf-panel-title">${escapeHtml(subject.title)}</h3>${pfParagraphs(subject.body)}${pfInlinePhoto(subject.photo)}${tab === 'tempat' ? pfLocation(subject.location) : ''}${sourceUrl ? `<p class="pf-source"><a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener noreferrer">Sumber: ${escapeHtml(subject.source.name || pfHost(sourceUrl))} &#8599;</a></p>` : ''}`;
    }
  }
  return `<div class="pf-tabpanel" role="tabpanel" id="pf-panel-${tab}" aria-labelledby="pf-tab-${tab}" tabindex="0"${hiddenAttr}>${inner}</div>`;
}

export function pfGallery(vm) {
  const { loading, cardsFailed, photos, cat } = vm;
  const head = `<header class="pf-section-head"><h2 class="pf-section-title" id="pf-gallery-label">Catatan foto <span class="pf-count">${photos.length}</span></h2>${photos.length > 1 ? `<div class="pf-gallery-nav"><button type="button" class="pf-icon-btn" data-pf-gallery-prev aria-label="Foto sebelumnya" aria-controls="pf-gallery-track">${PF_ICON.prev}</button><button type="button" class="pf-icon-btn" data-pf-gallery-next aria-label="Foto berikutnya" aria-controls="pf-gallery-track">${PF_ICON.next}</button></div>` : ''}</header>`;
  if (loading && !photos.length) {
    return `<section class="pf-gallery" aria-labelledby="pf-gallery-label">${head}<ul class="pf-gallery-track pf-skel-gallery" aria-hidden="true">${[0, 1, 2, 3].map(() => '<li class="pf-shot"><span class="pf-skel pf-skel-shot"></span></li>').join('')}</ul></section>`;
  }
  if (cardsFailed && !photos.length) {
    return `<section class="pf-gallery" aria-labelledby="pf-gallery-label">${head}<p class="pf-missing">Catatan foto belum bisa dimuat. <button type="button" class="pf-link-btn" data-pf-retry>Coba lagi</button></p></section>`;
  }
  if (!photos.length) return `<section class="pf-gallery" aria-labelledby="pf-gallery-label">${head}<p class="pf-missing">Belum ada foto untuk negara ini.</p></section>`;
  const shots = photos.map(photo => `<li class="pf-shot"><figure><img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt || '')}" width="${escapeHtml(photo.width || 960)}" height="${escapeHtml(photo.height || 640)}" loading="lazy" decoding="async"><figcaption><strong title="${escapeHtml(photo.caption || '')}">${escapeHtml(photo.caption || '')}</strong><span>${pfCredit(photo)}${photo.modification ? ` &middot; ${escapeHtml(photo.modification)}` : ''}</span></figcaption></figure></li>`).join('');
  return `<section class="pf-gallery" aria-labelledby="pf-gallery-label">${head}<ul class="pf-gallery-track" id="pf-gallery-track" tabindex="0" aria-label="Galeri foto ${escapeHtml(cat.name)}, ${photos.length} foto. Geser atau pakai panah untuk melihat semua.">${shots}</ul></section>`;
}

export function pfQuiz(vm, quizState) {
  const { cat, countryId } = vm;
  const region = cat.region;
  const feedback = quizState
    ? (quizState.picked === region
      ? `Tepat. ${escapeHtml(cat.name)} berada di ${escapeHtml(region)} menurut klasifikasi wilayah PBB. <a href="${PF_UN_M49_URL}" target="_blank" rel="noopener noreferrer">Klasifikasi wilayah PBB</a>`
      : `Belum tepat. ${escapeHtml(cat.name)} berada di ${escapeHtml(region)}.`)
    : '';
  const options = pfQuizOptions(countryId, region).map(option => {
    const result = quizState ? (option === region ? ' data-result="correct"' : (option === quizState.picked ? ' data-result="wrong"' : '')) : '';
    return `<button type="button" class="pf-opt" data-quiz-opt="${escapeHtml(option)}" aria-pressed="${quizState && quizState.picked === option ? 'true' : 'false'}"${quizState ? ' disabled' : ''}${result}>${escapeHtml(option)}</button>`;
  }).join('');
  return `<section class="pf-quiz" aria-labelledby="pf-quiz-label" data-quiz-state="${quizState ? 'answered' : 'idle'}"><header class="pf-section-head"><h2 class="pf-section-title" id="pf-quiz-label">Cek pemahaman</h2><span class="pf-quiz-count">1 pertanyaan</span></header><p class="pf-quiz-q" id="pf-quiz-q">Di kawasan mana ${escapeHtml(cat.name)} berada?</p><div class="pf-quiz-opts" role="group" aria-labelledby="pf-quiz-q">${options}</div><p class="pf-quiz-feedback" role="status" aria-live="polite">${feedback}</p><div class="pf-quiz-foot"><button type="button" class="pf-link-btn" id="pf-quiz-retry"${quizState ? '' : ' hidden'}>Coba lagi</button><button type="button" class="pf-link-btn" id="pf-quiz-more">Uji 2 putaran lagi di Tantangan Negara &#8594;</button></div></section>`;
}

export function pfSteps(vm) {
  const { entry, exp, basicsData, loading, cat } = vm;
  const mission = Boolean(exp && entry);
  const activeEntry = entry || emptyProgressEntry();
  const items = mission
    ? PF_MISSION_STAGES.map((stage, index) => {
      const done = Boolean(activeEntry[stage.key]);
      const current = firstUnfinishedStage(activeEntry) === stage.id;
      const aria = `Tahap ${index + 1} ${stage.short}${done ? ', selesai' : (current ? ', lanjutkan' : '')}. Buka di Ruang Bahasa`;
      return `<li><button type="button" class="pf-step${done ? ' is-done' : ''}${current ? ' is-current' : ''}" data-pf-stage="${stage.id}" aria-label="${escapeHtml(aria)}"><span class="pf-step-num" aria-hidden="true">${index + 1}</span><span class="pf-step-label">${escapeHtml(stage.short)}</span>${done ? PF_ICON.check : ''}</button></li>`;
    })
    : PF_TOPICS.map((topic, index) => `<li><button type="button" class="pf-step" data-pf-topic="${topic.id}" aria-label="${escapeHtml(`Topik ${index + 1} ${topic.label}. Buka bacaan Dasar ${cat.name}`)}"><span class="pf-step-num" aria-hidden="true">${index + 1}</span><span class="pf-step-label">${escapeHtml(topic.label)}</span></button></li>`);
  const countLabel = mission
    ? `${countCountryDone(activeEntry)}/4 tahap`
    : (loading && !basicsData ? '4 topik bacaan' : (basicsData?.complete === false ? 'Topik terbatas' : '4 topik bacaan'));
  return `<section class="pf-steps" aria-labelledby="pf-steps-label" data-mode="${mission ? 'mission' : 'basics'}"><header class="pf-section-head"><h2 class="pf-section-title" id="pf-steps-label">Jalur belajar</h2><span class="pf-steps-count">${escapeHtml(countLabel)}</span></header><ol class="pf-step-list">${items.join('')}</ol></section>`;
}

export function pfRenderPhraseCard({ cat, fact, slugHref, phrases, phraseIdx, saved, onSelectPhrase }) {
  const name = cat.name;
  if (!phrases.length) {
    return `<section class="pf-phrase" aria-labelledby="pf-phrase-label"><header class="pf-phrase-head"><span class="pf-kicker" id="pf-phrase-label">Frasa harian</span></header><p class="pf-missing">Frasa belum tersedia untuk negara ini. <a href="${escapeHtml(slugHref)}">Buka profil lengkap &#8599;</a></p></section>`;
  }
  const idx = Math.max(0, Math.min(phrases.length - 1, phraseIdx || 0));
  const active = phrases[idx];
  onSelectPhrase?.({ script: active.script, reading: active.reading || '', meaning: active.meaning || '', lang: active.lang || 'id-ID' });
  const isEn = getLocale() === 'en';
  const catLabel = PHRASE_CATEGORY_LABELS[active.category]?.[isEn ? 'en' : 'id'] || active.category;
  const regLabel = PHRASE_REGISTER_LABELS[active.register]?.[isEn ? 'en' : 'id'] || active.register;
  const metaTag = [catLabel, regLabel].filter(Boolean).join(' · ');
  const kickerBase = isEn ? 'Daily phrase' : 'Frasa harian';
  return `<section class="pf-phrase" id="pf-phrase-box" aria-labelledby="pf-phrase-label">
    <header class="pf-phrase-head">
      <span class="pf-kicker" id="pf-phrase-label">${kickerBase}${metaTag ? ` · ${escapeHtml(metaTag)}` : ''}</span>
      ${phrases.length > 1 ? `<div class="pf-phrase-pager"><button type="button" class="pf-phrase-nav" data-pf-phrase-prev aria-label="Frasa sebelumnya">${PF_ICON.prev}</button><span class="pf-phrase-count">${idx + 1}/${phrases.length}</span><button type="button" class="pf-phrase-nav" data-pf-phrase-next aria-label="Frasa berikutnya">${PF_ICON.next}</button></div>` : `<span class="pf-phrase-lang">${escapeHtml(fact?.language || '')}</span>`}
    </header>
    <p class="pf-phrase-script"${active.lang ? ` lang="${escapeHtml(active.lang)}"` : ''} dir="auto">${escapeHtml(active.script)}</p>
    ${active.reading && active.reading !== active.script ? `<p class="pf-phrase-reading"${active.readingLang ? ` lang="${escapeHtml(active.readingLang)}"` : ''}>${escapeHtml(active.reading)}</p>` : ''}
    <p class="pf-phrase-meaning">${escapeHtml(active.meaning)}</p>
    ${active.useWhen ? `<p class="pf-phrase-note">${escapeHtml(active.useWhen)}</p>` : ''}
    <div class="pf-phrase-actions">
      <button type="button" class="pf-btn pf-btn--solid" id="insp-speak-btn" aria-label="Dengarkan frasa ${escapeHtml(name)}">${PF_ICON.speaker}<span data-pf-label>Dengar</span></button>
      <button type="button" class="pf-btn" id="insp-copy-phrase" aria-label="Salin frasa ${escapeHtml(name)} beserta artinya">${PF_ICON.copy}<span data-pf-label>Salin</span></button>
      <button type="button" class="pf-btn pf-btn--save" id="insp-save-phrase" aria-pressed="${saved ? 'true' : 'false'}" aria-label="${saved ? `Hapus frasa ${escapeHtml(name)} dari papan frasa` : `Simpan frasa ${escapeHtml(name)} ke papan frasa`}">${PF_ICON.bookmark}<span data-pf-label>${saved ? 'Tersimpan' : 'Simpan'}</span></button>
    </div>
  </section>`;
}

export function pfBuildFallbackHtml(countryId, isLoading) {
  if (isLoading) {
    return `<div class="inspector-card pf-card" data-pf-state="loading" data-country="${escapeHtml(countryId)}"><header class="pf-rail"><button type="button" class="pf-rail-btn pf-rail-back" id="insp-close-btn" aria-label="Tutup profil dan kembali ke peta">${PF_ICON.back}</button><nav class="pf-crumbs" aria-label="Lokasi di atlas"><span>Atlas</span><span class="pf-crumbs-sep" aria-hidden="true">/</span><span>Memuat katalog</span></nav><span class="pf-visited"><strong>0</strong>/48</span></header><div class="pf-scroll" aria-busy="true"><div class="pf-hero pf-skel-hero" aria-hidden="true"></div><div class="pf-skel-block" aria-hidden="true"><span class="pf-skel" style="width:90%"></span><span class="pf-skel" style="width:70%"></span><span class="pf-skel" style="width:100%;height:48px"></span></div><p class="pf-sr" role="status">Memuat negara di atlas</p></div></div>`;
  }
  return `<div class="inspector-card pf-card" data-pf-state="empty" data-country="${escapeHtml(countryId)}"><header class="pf-rail"><button type="button" class="pf-rail-btn pf-rail-back" id="insp-close-btn" aria-label="Tutup dan kembali ke peta">${PF_ICON.back}</button><nav class="pf-crumbs" aria-label="Lokasi di atlas"><span>Atlas</span><span class="pf-crumbs-sep" aria-hidden="true">/</span><strong aria-current="true">${escapeHtml(countryId)}</strong></nav></header><div class="pf-empty"><span class="pf-empty-icon" aria-hidden="true">${PF_ICON.map}</span><h2 class="pf-empty-title">Negara tidak ditemukan di atlas</h2><p class="pf-empty-body">ID negara ini tidak ada di katalog 48 negara Asia. Coba pilih dari peta atau pencarian.</p><div class="pf-empty-actions"><button type="button" class="cta-primary pf-primary" id="pf-empty-search">Cari negara</button><button type="button" class="cta-secondary" id="pf-empty-back">Kembali ke peta</button></div></div></div>`;
}

export function pfBuildHeroAndCaptionHtml({ name, countryId, photo, photoSrc, photoAlt, coords, silhouettePath, loading }) {
  const heroFallback = !photoSrc;
  const credit = photo ? pfCredit(photo) : '';
  const modification = photo?.modification ? ` &middot; ${escapeHtml(photo.modification)}` : '';
  const captionText = photo?.caption || (loading ? '' : photoAlt);
  const hero = `<figure class="pf-hero${heroFallback ? ' is-fallback' : ''}">${photoSrc ? `<img data-pf-hero-img src="${escapeHtml(photoSrc)}" alt="${escapeHtml(photoAlt)}" width="${escapeHtml(photo?.width || 960)}" height="${escapeHtml(photo?.height || 640)}" decoding="sync" fetchpriority="high">` : ''}<div class="pf-hero-scrim" aria-hidden="true"></div><div class="pf-hero-fallback" aria-hidden="true">${silhouettePath ? `<svg viewBox="0 0 160 100"><path d="${escapeHtml(silhouettePath)}"/></svg>` : `<span class="pf-hero-iso">${escapeHtml(countryId)}</span>`}</div><figcaption class="pf-hero-cap"><h1 class="inspector-title pf-title" tabindex="-1">${escapeHtml(name)}</h1>${coords ? `<p class="pf-coords">${PF_ICON.pin}<span>${escapeHtml(coords)}</span></p>` : ''}</figcaption></figure>`;
  const creditLine = credit
    ? `<p class="pf-caption-credit">Foto ${credit}${modification}</p>`
    : (loading ? '<p class="pf-caption-credit"><span class="pf-skel" style="width:160px;height:10px"></span></p>' : '<p class="pf-caption-credit">Kredit foto belum tersedia</p>');
  const caption = `<div class="pf-caption"><p class="pf-caption-text">${photo?.caption ? escapeHtml(photo.caption) : (loading ? '<span class="pf-skel" style="width:70%;height:12px"></span>' : escapeHtml(captionText))}</p>${creditLine}</div>`;
  return { hero, caption };
}

export function pfBuildFactsHtml({ name, region, fact, basicsData, loading }) {
  const geo = basicsData?.subjects?.find(s => s.id === 'geografi') || null;
  const geoFacts = Array.isArray(geo?.facts) ? geo.facts : [];
  const currency = geoFacts.find(item => item?.key === 'mata-uang' || /mata uang|currency/i.test(item?.label || ''))?.value || '';
  const factSourceUrl = pfSafeUrl(geoFacts[0]?.sourceUrl);
  const cell = (label, value) => `<div class="pf-fact"><dt>${label}</dt><dd${value ? '' : ' aria-label="Belum tersedia"'}>${escapeHtml(value || '-')}</dd></div>`;
  const currencyCell = loading && !basicsData
    ? '<div class="pf-fact"><dt>Mata uang</dt><dd><span class="pf-skel" style="width:48px;height:13px"></span></dd></div>'
    : cell('Mata uang', currency);
  return `<dl class="pf-facts" aria-label="Identitas ${escapeHtml(name)}">${cell('Ibu kota', fact?.capital || '')}${cell('Bahasa', fact?.language || '')}${currencyCell}${cell('Kawasan', region)}</dl>${factSourceUrl ? `<p class="pf-fact-src"><a href="${escapeHtml(factSourceUrl)}" target="_blank" rel="noopener noreferrer">Sumber fakta: ${escapeHtml(pfHost(factSourceUrl))} &#8599;</a></p>` : ''}`;
}

export function pfResolveDossierPhrases(dossierData, basicsData, fact, exp) {
  if (Array.isArray(dossierData?.phrases) && dossierData.phrases.length) return dossierData.phrases;
  const phrase = basicsData?.subjects?.find(s => s.id === 'frasa')?.phrase || null;
  if (!phrase?.script && !fact?.script) return [];
  return [{
    script: phrase?.script || fact?.script || '',
    reading: phrase?.reading || fact?.reading || '',
    meaning: phrase?.meaning || fact?.meaning || '',
    lang: phrase?.lang || fact?.lang || 'id-ID',
    readingLang: phrase?.readingLang || '',
    useWhen: exp?.journal?.phraseNote || phrase?.note || '',
  }];
}

export function pfBuildInspectorCardHtml({
  countryId, cat, fact, exp, entry, conquered, slugHref, cardData, basicsData, dossierData,
  loading, bothFailed, pfState, photo, photoSrc, photoAlt, silhouettePath,
  activeTab, quizState, phraseBlock, visitedCount, totalAtlas, catalogById, guided,
}) {
  const { name, region } = cat;
  const photos = Array.isArray(cardData?.photos) ? cardData.photos : [];
  const { hero, caption } = pfBuildHeroAndCaptionHtml({
    name, countryId, photo, photoSrc, photoAlt, coords: pfCoords(cat.labelCoordinates), silhouettePath, loading,
  });
  const vm = { loading, cardsFailed: !loading && !cardData, basicsFailed: !loading && !basicsData, basicsData, dossierData, photos, cat, countryId, slugHref, etiquette: dossierData?.etiquette?.[0]?.do || fact?.etiquette || '', exp, entry };
  const tabs = [{ id: 'tempat', label: 'Tempat' }, { id: 'budaya', label: 'Budaya' }, { id: 'etika', label: 'Etika' }, { id: 'glosarium', label: 'Glosarium' }];
  const tabButtons = tabs.map(t => `<button type="button" role="tab" class="pf-tab" id="pf-tab-${t.id}" aria-controls="pf-panel-${t.id}" aria-selected="${activeTab === t.id ? 'true' : 'false'}" tabindex="${activeTab === t.id ? '0' : '-1'}" data-pf-tab="${t.id}">${t.label}</button>`).join('');
  const storyArea = bothFailed
    ? `<div class="pf-error" role="alert"><h2 class="pf-error-title">Cerita dan foto ${escapeHtml(name)} gagal dimuat.</h2><p>Periksa koneksi, lalu coba lagi. Data dasar negara ini tetap bisa kamu baca di bawah.</p><div class="pf-error-actions"><button type="button" class="pf-btn pf-btn--solid" id="pf-retry">Coba lagi</button><a class="pf-link" href="${escapeHtml(slugHref)}">Profil lengkap ${escapeHtml(name)} &#8599;</a></div></div>`
    : `<section class="pf-tabs" aria-label="Cerita ${escapeHtml(name)}"><div class="pf-tablist" role="tablist" aria-label="Baca tentang ${escapeHtml(name)}">${tabButtons}</div>${tabs.map(t => pfTabPanel(t.id, vm, activeTab)).join('')}</section>${pfGallery(vm)}`;
  const neighborIds = (fact?.neighbors || []).filter(id => id !== countryId && catalogById.has(id)).slice(0, 3);
  const neighborBlock = neighborIds.length
    ? `<section class="pf-neighbors" aria-labelledby="pf-neighbors-label"><h2 class="pf-section-title" id="pf-neighbors-label">Jelajah sekitar</h2><div class="pf-neighbor-row">${neighborIds.map(nid => `<button type="button" class="neighbor-chip pf-chip" data-jump-neighbor="${nid}">${escapeHtml(catalogById.get(nid)?.name || nid)}${PF_ICON.arrow}</button>`).join('')}</div></section>`
    : '';
  const pct = Math.max(0, Math.min(100, Math.round((visitedCount / totalAtlas) * 100)));
  const conqueredBadge = conquered ? '<span class="pf-conquered-badge">Ditaklukkan</span>' : '';
  return `<div class="inspector-card pf-card" data-pf-state="${pfState}" data-country="${escapeHtml(countryId)}">
    <header class="pf-rail"><button type="button" class="pf-rail-btn pf-rail-back" id="insp-close-btn" aria-label="Tutup profil ${escapeHtml(name)} dan kembali ke peta">${PF_ICON.back}</button><nav class="pf-crumbs" aria-label="Lokasi di atlas"><span>Atlas</span><span class="pf-crumbs-sep" aria-hidden="true">/</span><span>${escapeHtml(region)}</span><span class="pf-crumbs-sep" aria-hidden="true">/</span><strong aria-current="true">${escapeHtml(name)}</strong></nav>${conqueredBadge}<span class="pf-visited" title="Negara yang sudah kamu buka di atlas"><strong>${visitedCount}</strong>/${totalAtlas}</span></header>
    <div class="pf-progressline" role="progressbar" aria-label="Negara yang sudah dikunjungi" aria-valuemin="1" aria-valuemax="${totalAtlas}" aria-valuenow="${Math.max(1, visitedCount)}"><span style="width:${pct}%"></span></div>
    <div class="pf-sheet-head" tabindex="-1"><span class="pf-sheet-grip" aria-hidden="true"></span><div class="pf-sheet-row"><button type="button" class="pf-rail-btn pf-sheet-close" id="pf-sheet-close" aria-label="Tutup profil ${escapeHtml(name)} dan kembali ke peta">${PF_ICON.back}</button><span class="pf-sheet-title"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(region)} &middot; ${visitedCount}/${totalAtlas}${conquered ? ' &middot; Ditaklukkan' : ''}</small></span><span class="pf-sheet-actions"><button type="button" class="pf-rail-btn pf-sheet-min" id="pf-sheet-min" aria-controls="pf-scroll" aria-label="Perkecil panel profil ${escapeHtml(name)}">${PF_ICON.chevronDown}</button><button type="button" class="pf-rail-btn pf-sheet-toggle" id="pf-sheet-toggle" aria-expanded="true" aria-controls="pf-scroll" aria-label="Perbesar panel profil ${escapeHtml(name)}">${PF_ICON.chevron}</button></span></div></div>
    <div class="pf-scroll" id="pf-scroll" tabindex="-1" aria-busy="${loading ? 'true' : 'false'}">
      <p class="pf-sr" id="pf-live" role="status" aria-live="polite">${escapeHtml(loading ? `Memuat profil ${name}` : (bothFailed ? `Cerita dan foto ${name} gagal dimuat.` : `Profil ${name} ditampilkan.`))}</p>
      ${hero}${caption}
      <p class="pf-lead">${escapeHtml(cardData?.summary || fact?.summary || `${name} berada di kawasan ${region}.`)}</p>
      ${guided ? '<p class="pf-nara" id="insp-nara-guidance"><img src="/landing/media/nara-wave.webp" alt="" width="18" height="18"><span><strong>Saran Nara</strong> Jelajahi 8 frasa kunci, etika lokal, dan glosarium di bawah sebelum mulai Quest atau Ruang Bahasa.</span></p>' : ''}
      ${pfState === 'partial' ? `<p class="pf-partial-note">${PF_ICON.info}<span>Profil ini masih tahap kurasi. Sebagian cerita atau foto belum tersedia. <a href="${escapeHtml(slugHref)}">Buka profil</a></span></p>` : ''}
      ${pfBuildFactsHtml({ name, region, fact, basicsData, loading })}
      ${phraseBlock}${storyArea}${pfQuiz(vm, quizState)}${pfSteps(vm)}${neighborBlock}
    </div>
    <footer class="pf-foot">
      <button type="button" class="cta-primary pf-primary" id="insp-read-basics">Baca Dasar</button>
      <button type="button" class="pf-icon-btn pf-foot-btn" id="insp-play-country" aria-label="${conquered ? `Ulangi Quest ${escapeHtml(name)}` : `Mulai Quest ${escapeHtml(name)}`}" title="${conquered ? `Ulangi Quest ${escapeHtml(name)}` : `Mulai Quest ${escapeHtml(name)}`}">${PF_ICON.quiz}</button>
      ${exp ? `<button type="button" class="pf-icon-btn pf-foot-btn" id="insp-open-desk" aria-label="Belajar di Ruang Bahasa ${escapeHtml(name)}" title="Ruang Bahasa">${PF_ICON.desk}</button>` : ''}
      <button type="button" class="pf-icon-btn pf-foot-btn" id="insp-ask-nara" aria-label="Tanya Nara tentang ${escapeHtml(name)}" title="Tanya Nara"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11h-9l-5 4v-4H4V5Z"/></svg></button>
      <a class="pf-icon-btn pf-foot-link" href="${escapeHtml(slugHref)}" aria-label="Buka profil lengkap ${escapeHtml(name)}" title="Profil lengkap">${PF_ICON.external}</a>
    </footer>
  </div>`;
}
