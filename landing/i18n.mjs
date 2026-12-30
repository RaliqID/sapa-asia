// Zero-dependency bilingual (ID / EN) engine with real inline SVG flags, reversible WeakMap restoration,
// cross-page localStorage persistence, and throttled MutationObserver for dynamic SPA tabs.

import { COUNTRY_NAME_EN, REGION_EN, UI_ATTR_EN, UI_REGEX_EN, UI_TEXT_EN } from './i18n-dict.mjs';

export const LOCALE_STORAGE_KEY = 'sapa-asia.locale.v1';

// Real vector flags (antislop R-04: zero emoji icons).
export const FLAG_ID_SVG = '<svg class="locale-flag" viewBox="0 0 24 16" width="18" height="12" aria-hidden="true"><rect width="24" height="8" fill="#CE1126"/><rect y="8" width="24" height="8" fill="#FFFFFF"/><rect x="0.4" y="0.4" width="23.2" height="15.2" rx="1.8" fill="none" stroke="rgba(18,38,31,0.28)" stroke-width="0.8"/></svg>';
export const FLAG_EN_SVG = '<svg class="locale-flag" viewBox="0 0 24 16" width="18" height="12" aria-hidden="true"><rect width="24" height="16" fill="#012169"/><path d="M0 0 24 16M24 0 0 16" stroke="#FFFFFF" stroke-width="3.2"/><path d="M0 0 24 16M24 0 0 16" stroke="#C8102E" stroke-width="1.5"/><path d="M12 0v16M0 8h24" stroke="#FFFFFF" stroke-width="5.2"/><path d="M12 0v16M0 8h24" stroke="#C8102E" stroke-width="3"/><rect x="0.4" y="0.4" width="23.2" height="15.2" rx="1.8" fill="none" stroke="rgba(18,38,31,0.22)" stroke-width="0.8"/></svg>';

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'SVG', 'NOSCRIPT']);
const SKIP_TEXT_TAGS = new Set(['TEXTAREA', 'INPUT']);
const TRANSLATABLE_ATTRS = ['placeholder', 'aria-label', 'title'];

const originalTextNodes = new WeakMap();
const originalAttrs = new WeakMap();
const listeners = new Set();

let currentLocale = 'id';
let observer = null;
let flushQueued = false;
let isApplying = false;
let contentDictEn = null;
let contentDictPromise = null;
const extraTextLayers = [];
const extraRegexLayers = [];

export function registerTranslationLayer(textMap = null, regexList = null) {
  if (textMap && typeof textMap === 'object' && !extraTextLayers.includes(textMap)) {
    extraTextLayers.push(textMap);
  }
  if (Array.isArray(regexList) && !extraRegexLayers.includes(regexList)) {
    extraRegexLayers.push(regexList);
  }
  if (currentLocale === 'en' && typeof document !== 'undefined' && document.body) {
    translateSubtree(document.body, 'en');
  }
}

function ensureContentDictEn() {
  if (contentDictEn || contentDictPromise || typeof fetch !== 'function') return;
  contentDictPromise = fetch('/landing/i18n-content-en.json')
    .then(r => (r.ok ? r.json() : null))
    .then(data => {
      if (data && typeof data === 'object') {
        contentDictEn = data;
        if (currentLocale === 'en' && typeof document !== 'undefined' && document.body) {
          translateSubtree(document.body, 'en');
        }
      }
    })
    .catch(() => { /* fallback gracefully to core UI dictionary */ })
    .finally(() => { contentDictPromise = null; });
}

export function normalizeLocale(raw) {
  return String(raw || '').toLowerCase().startsWith('en') ? 'en' : 'id';
}

export function readStoredLocale() {
  try {
    if (typeof window !== 'undefined' && window.location?.search) {
      const param = new URLSearchParams(window.location.search).get('lang');
      if (param === 'en' || param === 'id') {
        try { localStorage.setItem(LOCALE_STORAGE_KEY, param); } catch { /* ignore storage errors */ }
        writeLocaleCookie(param);
        return param;
      }
    }
    if (typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem(LOCALE_STORAGE_KEY);
      if (stored === 'en' || stored === 'id') return stored;
    }
    if (typeof document !== 'undefined' && document.cookie) {
      const m = /(?:^|;\s*)sapa_locale=(en|id)(?:;|$)/i.exec(document.cookie);
      if (m) return normalizeLocale(m[1]);
    }
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
      return normalizeLocale(document.documentElement.lang);
    }
    return 'id';
  } catch {
    return 'id';
  }
}

export function getLocale() {
  return currentLocale;
}

export function profileDataBase(locale = currentLocale) {
  return locale === 'en' ? '/landing/profile/en' : '/landing/profile';
}

function writeLocaleCookie(locale) {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = `sapa_locale=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  } catch { /* ignore cookie failures */ }
}

export function translateString(rawText, locale = currentLocale) {
  if (locale !== 'en') return rawText;
  const src = String(rawText ?? '');
  const trimmed = src.trim();
  if (!trimmed) return src;
  const lead = src.slice(0, src.indexOf(trimmed));
  const tail = src.slice(src.indexOf(trimmed) + trimmed.length);
  const collapsed = trimmed.replace(/\s+/g, ' ');
  let direct = UI_TEXT_EN[trimmed] || UI_TEXT_EN[collapsed]
    || UI_ATTR_EN[trimmed] || UI_ATTR_EN[collapsed]
    || REGION_EN[trimmed] || REGION_EN[collapsed]
    || COUNTRY_NAME_EN[trimmed] || COUNTRY_NAME_EN[collapsed]
    || contentDictEn?.[trimmed] || contentDictEn?.[collapsed];
  if (!direct && extraTextLayers.length) {
    for (const layer of extraTextLayers) {
      direct = layer[trimmed] || layer[collapsed];
      if (direct) break;
    }
  }
  if (direct) return `${lead}${direct}${tail}`;
  if (collapsed.startsWith('(') && collapsed.endsWith(')') && collapsed.length > 2) {
    const inner = collapsed.slice(1, -1).trim();
    const innerTr = translateString(inner, 'en');
    if (innerTr !== inner) return `${lead}(${innerTr})${tail}`;
  }
  // Compound greeting meta: `Reading — "Meaning" (Language)` or `Reading · “Meaning”`
  const greetDash = /^(.+?)\s*—\s*"([^"]+)"\s*\(([^)]+)\)$/.exec(collapsed);
  if (greetDash) {
    const [, reading, meaning, lang] = greetDash;
    const trMeaning = translateString(meaning, 'en');
    const trLang = translateString(lang, 'en');
    return `${lead}${reading} — "${trMeaning}" (${trLang})${tail}`;
  }
  const greetDot = /^(.+?)\s*·\s*“([^”]+)”$/.exec(collapsed);
  if (greetDot) {
    const [, reading, meaning] = greetDot;
    const trMeaning = translateString(meaning, 'en');
    if (trMeaning !== meaning) return `${lead}${reading} · “${trMeaning}”${tail}`;
  }
  const quoteWrap = /^“([^”]+)”$/.exec(collapsed);
  if (quoteWrap) {
    const innerTr = translateString(quoteWrap[1], 'en');
    if (innerTr !== quoteWrap[1]) return `${lead}“${innerTr}”${tail}`;
  }
  const straightQuoteWrap = /^"([^"]+)"$/.exec(collapsed);
  if (straightQuoteWrap) {
    const innerTr = translateString(straightQuoteWrap[1], 'en');
    if (innerTr !== straightQuoteWrap[1]) return `${lead}"${innerTr}"${tail}`;
  }
  for (const [pattern, replacement] of UI_REGEX_EN) {
    if (pattern.test(collapsed)) {
      const next = collapsed.replace(pattern, replacement);
      if (next !== collapsed) return `${lead}${next}${tail}`;
    }
  }
  for (const layer of extraRegexLayers) {
    for (const [pattern, replacement] of layer) {
      if (pattern.test(collapsed)) {
        const next = collapsed.replace(pattern, replacement);
        if (next !== collapsed) return `${lead}${next}${tail}`;
      }
    }
  }
  return src;
}

function shouldSkipElement(el) {
  if (!el || el.nodeType !== 1) return true;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.hasAttribute('data-i18n-skip') || el.closest?.('[data-i18n-skip]')) return true;
  if (el.hasAttribute('data-speak-text') && el.tagName !== 'BUTTON') return true;
  const lang = el.getAttribute?.('lang');
  if (lang && lang.toLowerCase() !== 'id') return true;
  return false;
}

function translateElementAttrs(el, locale) {
  if (shouldSkipElement(el)) return;
  let saved = originalAttrs.get(el);
  if (!saved) {
    saved = {};
    originalAttrs.set(el, saved);
  }
  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const curVal = el.getAttribute(attr);
    if (!Object.hasOwn(saved, attr)) {
      saved[attr] = curVal;
    } else if (locale === 'en' && curVal !== translateString(saved[attr], 'en')) {
      saved[attr] = curVal;
    }
    const baseVal = saved[attr];
    const targetVal = locale === 'en' ? translateString(baseVal, 'en') : baseVal;
    if (curVal !== targetVal) el.setAttribute(attr, targetVal);
  }
}

function translateSubtree(root, locale) {
  if (typeof document === 'undefined' || !root) return;
  isApplying = true;
  try {
    if (root.nodeType === 1) translateElementAttrs(root, locale);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (node.nodeType === 1) {
        translateElementAttrs(node, locale);
      } else if (node.nodeType === 3) {
        const parent = node.parentElement;
        if (parent && !SKIP_TEXT_TAGS.has(parent.tagName) && !shouldSkipElement(parent)) {
          const curVal = node.nodeValue || '';
          let baseVal = originalTextNodes.get(node);
          if (baseVal === undefined) {
            originalTextNodes.set(node, curVal);
            baseVal = curVal;
          } else if (locale === 'en' && curVal !== translateString(baseVal, 'en')) {
            originalTextNodes.set(node, curVal);
            baseVal = curVal;
          }
          const nextVal = locale === 'en' ? translateString(baseVal, 'en') : baseVal;
          if (curVal !== nextVal) node.nodeValue = nextVal;
        }
      }
      node = walker.nextNode();
    }
  } finally {
    isApplying = false;
  }
}

function syncEditorialNotice() {
  if (typeof document === 'undefined') return;
  document.getElementById('i18n-editorial-note')?.remove();
}

export function renderLocaleSwitchHtml({ variant = 'dark', compact = false } = {}) {
  const isId = currentLocale === 'id';
  const cls = `locale-switch locale-switch--${variant}${compact ? ' is-compact' : ''}`;
  return `<div class="${cls}" role="group" aria-label="Language / Bahasa" data-i18n-skip>
    <button type="button" class="locale-btn${isId ? ' is-active' : ''}" data-set-locale="id" aria-pressed="${isId ? 'true' : 'false'}" aria-label="Bahasa Indonesia" title="Bahasa Indonesia">${FLAG_ID_SVG}<span class="locale-code">ID</span></button>
    <button type="button" class="locale-btn${!isId ? ' is-active' : ''}" data-set-locale="en" aria-pressed="${!isId ? 'true' : 'false'}" aria-label="English" title="English">${FLAG_EN_SVG}<span class="locale-code">EN</span></button>
  </div>`;
}

function syncSwitchButtons() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-set-locale]').forEach(btn => {
    const active = btn.dataset.setLocale === currentLocale;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

export function mountLocaleSwitches(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  root.querySelectorAll('[data-locale-switch]').forEach(slot => {
    if (slot.dataset.localeMounted === '1') return;
    slot.dataset.localeMounted = '1';
    const variant = slot.dataset.localeVariant || 'dark';
    const compact = slot.dataset.localeCompact === 'true';
    slot.innerHTML = renderLocaleSwitchHtml({ variant, compact });
  });
  syncSwitchButtons();
}

export function applyLocale(nextLocale, { persist = true, animate = false } = {}) {
  const resolved = normalizeLocale(nextLocale);
  const changed = resolved !== currentLocale;
  currentLocale = resolved;
  if (persist) {
    try { localStorage.setItem(LOCALE_STORAGE_KEY, resolved); } catch { /* ignore storage errors */ }
    writeLocaleCookie(resolved);
  }
  if (typeof document !== 'undefined') {
    const docEl = document.documentElement;
    // On server-rendered /profil/<slug> pages, reload cleanly when user switches locale
    // so full localized editorial profiles & dossiers render natively from the server.
    if (changed && persist && typeof window !== 'undefined' && /^\/profil\/[a-z0-9-]+/i.test(window.location.pathname) && !window.location.pathname.startsWith('/profil/jepang/')) {
      window.location.reload();
      return resolved;
    }
    docEl.lang = resolved;
    docEl.dataset.locale = resolved;
    if (animate && changed && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      docEl.classList.add('is-locale-switching');
      window.setTimeout(() => docEl.classList.remove('is-locale-switching'), 190);
    }
    if (typeof document.title === 'string') {
      if (!docEl.dataset.origTitle) docEl.dataset.origTitle = document.title;
      document.title = resolved === 'en' ? translateString(docEl.dataset.origTitle, 'en') : docEl.dataset.origTitle;
    }
    if (resolved === 'en') ensureContentDictEn();
    translateSubtree(document.body, resolved);
    syncEditorialNotice(resolved);
    syncSwitchButtons();
    if (changed && typeof window !== 'undefined') {
      window.requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
  }
  if (changed) {
    for (const fn of listeners) {
      try { fn(resolved); } catch (err) { console.error(err); }
    }
  }
  return resolved;
}

export function onLocaleChange(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let clickBound = false;
export function initI18n() {
  if (typeof document === 'undefined') return 'id';
  currentLocale = readStoredLocale();
  writeLocaleCookie(currentLocale);
  if (typeof window !== 'undefined' && /^\/profil\/[a-z0-9-]+/i.test(window.location.pathname) && !window.location.pathname.startsWith('/profil/jepang/')) {
    const serverLang = normalizeLocale(document.documentElement.lang);
    if (serverLang !== currentLocale && !sessionStorage.getItem('sapa_prof_sync')) {
      try { sessionStorage.setItem('sapa_prof_sync', '1'); } catch { /* ignore */ }
      window.location.reload();
      return currentLocale;
    }
    try { sessionStorage.removeItem('sapa_prof_sync'); } catch { /* ignore */ }
  }
  mountLocaleSwitches(document);
  if (!clickBound) {
    clickBound = true;
    document.addEventListener('click', event => {
      const btn = event.target?.closest?.('[data-set-locale]');
      if (!btn) return;
      applyLocale(btn.dataset.setLocale, { persist: true, animate: true });
    });
    window.addEventListener('storage', event => {
      if (event.key === LOCALE_STORAGE_KEY) applyLocale(event.newValue || 'id', { persist: false, animate: false });
    });
  }
  applyLocale(currentLocale, { persist: false, animate: false });
  if (!observer && typeof MutationObserver !== 'undefined') {
    observer = new MutationObserver(() => {
      if (isApplying || currentLocale !== 'en' || flushQueued) return;
      flushQueued = true;
      queueMicrotask(() => {
        flushQueued = false;
        if (!isApplying && currentLocale === 'en') translateSubtree(document.body, 'en');
      });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  return currentLocale;
}
