import { CORE_LANGUAGE_DIALOGUES } from './language-dialogues-core.mjs';
import { EXT_LANGUAGE_DIALOGUES } from './language-dialogues-ext.mjs';

export const PURE_LANGUAGE_DIALOGUES = Object.freeze({
  ...CORE_LANGUAGE_DIALOGUES,
  ...EXT_LANGUAGE_DIALOGUES,
});

const NON_LATIN_LANG_IDS = new Set(['JPN', 'KOR', 'CHN', 'THA', 'SAU', 'IND']);

export function hasNonLatinScript(countryId) {
  return NON_LATIN_LANG_IDS.has(String(countryId || '').toUpperCase());
}

export function isRtlLang(lang) {
  return /^ar\b/i.test(String(lang || ''));
}

export function normalizeDialogueLine(raw, fallbackLang = 'id-ID') {
  if (raw && typeof raw === 'object' && typeof raw.script === 'string') {
    return {
      script: raw.script,
      reading: typeof raw.reading === 'string' ? raw.reading : '',
      meaning: typeof raw.meaning === 'string' ? raw.meaning : '',
      lang: typeof raw.lang === 'string' && raw.lang ? raw.lang : fallbackLang,
    };
  }
  return {
    script: String(raw ?? ''),
    reading: '',
    meaning: '',
    lang: fallbackLang,
  };
}

export function getPureDialogue(countryId, topicId) {
  const id = String(countryId || '').toUpperCase();
  const tid = String(topicId || '');
  return PURE_LANGUAGE_DIALOGUES[id]?.[tid] || null;
}

export function getDialogueLangCode(dialogue, fallbackLang = 'id-ID') {
  const first = dialogue?.turns?.[0]?.npcLine;
  if (first && typeof first === 'object' && first.lang) return first.lang;
  return fallbackLang;
}
