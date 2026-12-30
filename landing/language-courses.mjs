import { getLocale, onLocaleChange, profileDataBase } from './i18n.mjs';
import { ASIA_FACTS } from './asia-facts.mjs';
import {
  deskLanguageCatalog,
  expeditionCountries,
  expeditionCountriesById,
} from './expedition-data.mjs';
import { countrySlug } from './profile/slug.mjs';
import { getPureDialogue } from './language-dialogues.mjs';

export const DOSSIER_LANGUAGE_IDS = Object.freeze(
  deskLanguageCatalog.filter(item => !item.available).map(item => item.id),
);

const TOPIC_SLOTS = Object.freeze([
  { id: 'greetings', num: 1, title: 'Sapaan & Etika', subtitle: 'Membuka percakapan sopan bersama warga lokal' },
  { id: 'directions', num: 2, title: 'Tanya Arah & Situasi', subtitle: 'Menanyakan lokasi, petunjuk jalan, dan bantuan' },
  { id: 'ordering', num: 3, title: 'Belanja & Interaksi', subtitle: 'Bertanya harga, memesan, dan berterima kasih' },
]);

const courseCache = new Map();

function pickByIndex(list, idx) {
  if (!Array.isArray(list) || !list.length) return null;
  return list[idx % list.length];
}

function buildListenBlock(listenItem, fallbackPhrase, phrases) {
  if (listenItem?.options?.length) {
    const lang = listenItem.lang || fallbackPhrase.lang || 'en-US';
    return {
      prompt: listenItem.prompt || `Pilih ungkapan untuk “${fallbackPhrase.meaning}”`,
      options: listenItem.options.map(opt => {
        const correct = opt.id === listenItem.correctId;
        return {
          id: opt.id,
          script: opt.text,
          reading: opt.reading || opt.text,
          lang,
          correct,
          feedback: correct
            ? (listenItem.feedback || `Tepat! “${opt.reading || opt.text}” berarti ${listenItem.meaning || fallbackPhrase.meaning}.`)
            : `Belum tepat. Perhatikan kembali arti “${listenItem.meaning || fallbackPhrase.meaning}”.`,
        };
      }),
    };
  }
  const decoys = phrases.filter(p => p.script !== fallbackPhrase.script).slice(0, 2);
  return {
    prompt: `Manakah ungkapan untuk “${fallbackPhrase.meaning}”?`,
    options: [fallbackPhrase, ...decoys].map((ph, idx) => ({
      id: ph.id || `opt-${idx}`,
      script: ph.script,
      reading: ph.reading || ph.script,
      lang: ph.lang || 'en-US',
      correct: idx === 0,
      feedback: idx === 0
        ? `Tepat! “${ph.reading || ph.script}” berarti “${ph.meaning}”.`
        : `Itu berarti “${ph.meaning}”. Pilih ungkapan untuk “${fallbackPhrase.meaning}”.`,
    })),
  };
}

function buildSentenceBlock(buildItem, fallbackPhrase) {
  if (buildItem?.answerOrder?.length && buildItem?.tiles?.length) {
    return {
      prompt: `Ketuk ubin berurutan untuk menyusun “${buildItem.meaning}”`,
      meaning: buildItem.meaning,
      speakText: buildItem.speakText || buildItem.answerOrder.join(' '),
      speakLang: buildItem.speakLang || fallbackPhrase.lang || 'en-US',
      answerOrder: [...buildItem.answerOrder],
      tiles: buildItem.tiles.map(t => ({ id: t.id, text: t.text, gloss: t.gloss })),
    };
  }
  return {
    prompt: `Ketuk ubin untuk menyusun “${fallbackPhrase.meaning}”`,
    meaning: fallbackPhrase.meaning,
    speakText: fallbackPhrase.script,
    speakLang: fallbackPhrase.lang || 'en-US',
    answerOrder: [fallbackPhrase.script],
    tiles: [{ id: 'tile-0', text: fallbackPhrase.script, gloss: fallbackPhrase.meaning }],
  };
}

function buildDialogueBlock({ countryId, topicId, dlgItem, countryName, phrase, etiquette }) {
  const pure = getPureDialogue(countryId, topicId);
  if (pure?.turns?.length) {
    return pure;
  }
  if (dlgItem?.turns?.length) {
    return {
      lead: dlgItem.lead || `Praktikkan percakapan sopan di ${dlgItem.setting || countryName}.`,
      npcName: dlgItem.npcName || `Warga Lokal ${countryName}`,
      turns: dlgItem.turns.map(t => ({
        npcLine: t.npcLine,
        hint: t.hint || 'Pilih balasan paling sopan sesuai etika setempat.',
        choices: t.choices.map(c => ({
          label: c.label,
          correct: Boolean(c.correct),
          npcReply: c.npcReply,
        })),
      })),
    };
  }
  const spoken = phrase.reading || phrase.script;
  return {
    lead: `Latih percakapan sopan di kedai atau pasar lokal ${countryName}.`,
    npcName: `Pemilik Kedai ${countryName}`,
    turns: [
      {
        npcLine: `Selamat datang di kedai kami di ${countryName}! Ada yang sedang kamu cari?`,
        hint: `Gunakan ungkapan “${spoken}” (${phrase.meaning}) untuk membuka obrolan.`,
        choices: [
          { label: `“${spoken}!” sambil tersenyum ramah.`, correct: true, npcReply: 'Sapaan yang hangat! Silakan lihat-lihat pilihan kami.' },
          { label: 'Langsung menunjuk barang tanpa menyapa.', correct: false, npcReply: `Awali dengan “${spoken}” agar percakapan terasa sopan.` },
        ],
      },
      {
        npcLine: 'Saat transaksi selesai, etika mana yang paling tepat di sini?',
        hint: 'Ingat kebiasaan sopan santun setempat.',
        choices: [
          { label: etiquette?.do || 'Ucapkan terima kasih dengan ramah dan sopan.', correct: true, npcReply: 'Luar biasa! Kamu menghormati etika lokal dengan tepat.' },
          { label: etiquette?.dont || 'Pergi begitu saja tanpa merespons.', correct: false, npcReply: `Sebaiknya: ${etiquette?.do || 'tutup dengan ucapan terima kasih sopan.'}` },
        ],
      },
    ],
  };
}

function buildTopicFromDossier({ slot, idx, dossier, countryName, city, langCode }) {
  const phrases = Array.isArray(dossier?.phrases) ? dossier.phrases : [];
  const etiquettes = Array.isArray(dossier?.etiquette) ? dossier.etiquette : [];
  const listens = dossier?.exercises?.listen || [];
  const builds = dossier?.exercises?.build || [];
  const dialogues = dossier?.exercises?.dialogue || [];

  const phrase = pickByIndex(phrases, idx * 2) || phrases[0] || {
    script: countryName, reading: countryName, meaning: 'Sapaan lokal', lang: langCode, useWhen: '',
  };
  const nextPhrase = pickByIndex(phrases, idx * 2 + 1) || phrase;
  const etiquette = pickByIndex(etiquettes, idx) || etiquettes[0] || null;
  const listenItem = pickByIndex(listens, idx * 2);
  const buildItem = pickByIndex(builds, idx);
  const dlgItem = idx < dialogues.length ? dialogues[idx] : null;

  return {
    id: slot.id,
    num: slot.num,
    title: slot.title,
    subtitle: slot.subtitle,
    situation: dlgItem?.setting || `${city}, ${countryName}`,
    xp: 65,
    materi: {
      lead: phrase.useWhen || `Pelajari ungkapan sopan dan kebiasaan lokal yang berguna saat berkunjung ke ${countryName}.`,
      phraseScript: phrase.script,
      phraseReading: phrase.reading || phrase.script,
      phraseMeaning: phrase.meaning,
      phraseLang: phrase.lang || langCode,
      whenToUse: phrase.useWhen || `Digunakan saat berinteraksi dengan warga lokal di ${city}.`,
      pronunciationGuide: `Ucapkan perlahan mengikuti transkripsi: ${phrase.reading || phrase.script}.`,
      etiquetteTitle: etiquette?.category ? `Etika · ${etiquette.category}` : `Etika Lokal ${countryName}`,
      etiquetteBody: etiquette?.do || ASIA_FACTS[dossier.id]?.etiquette || 'Sapa dengan ramah dan hargai adat setempat.',
      exampleScript: nextPhrase.script,
      exampleReading: nextPhrase.reading || nextPhrase.script,
      exampleMeaning: nextPhrase.meaning,
    },
    listen: buildListenBlock(listenItem, phrase, phrases),
    build: buildSentenceBlock(buildItem, phrase),
    dialogue: buildDialogueBlock({
      countryId: dossier.id,
      topicId: slot.id,
      dlgItem,
      countryName,
      phrase,
      etiquette,
    }),
  };
}

export function buildLanguageCourseFromDossier(meta, dossier, cardData = null) {
  if (!meta?.id || !dossier?.phrases?.length) return null;
  const fact = ASIA_FACTS[meta.id] || {};
  const countryName = meta.countryName || cardData?.name || meta.id;
  const city = dossier.exercises?.stamp?.city || fact.capital || countryName;
  const langCode = dossier.phrases[0]?.lang || meta.preview?.lang || fact.lang || 'en-US';
  const topics = TOPIC_SLOTS.map((slot, idx) =>
    buildTopicFromDossier({ slot, idx, dossier, countryName, city, langCode }));
  const photo = cardData?.photo?.src || `/landing/media/countries/${meta.id}.webp`;
  const stamp = dossier.exercises?.stamp || {};

  return {
    id: meta.id,
    languageName: meta.languageName,
    languageNative: meta.nativeName || meta.languageName,
    name: countryName,
    city,
    badge: `${countryName} · ${meta.languageName}`,
    stampScript: stamp.script || meta.id,
    stampTitle: stamp.title || countryName,
    photo,
    photoAlt: cardData?.photo?.alt || `Pemandangan ikonik ${countryName}`,
    profileHref: `/profil/${countrySlug(countryName)}`,
    topics,
    fromDossier: true,
  };
}

export function registerLanguageCourse(course) {
  if (!course?.id || !Array.isArray(course.topics) || !course.topics.length) return null;
  const idx = expeditionCountries.findIndex(c => c.id === course.id);
  if (idx >= 0) expeditionCountries[idx] = course;
  else expeditionCountries.push(course);
  expeditionCountriesById.set(course.id, course);
  return course;
}

export function buildExtraCountryMeta(countryObj) {
  const id = String(countryObj?.id || '').toUpperCase();
  const fact = ASIA_FACTS[id];
  if (!id || !fact) return null;
  const languageLabel = fact.language || countryObj.name || id;
  return {
    id,
    languageName: languageLabel.startsWith('Bahasa ') ? languageLabel : `Bahasa ${languageLabel}`,
    nativeName: fact.script || languageLabel,
    countryName: countryObj.name || id,
    region: countryObj.region || '',
    available: false,
    extra: true,
    preview: {
      script: fact.script || '',
      reading: fact.reading || '',
      meaning: fact.meaning || 'Sapaan lokal',
      lang: fact.lang || 'en-US',
      context: fact.etiquette || '',
    },
  };
}

onLocaleChange(() => {
  courseCache.clear();
  for (let i = expeditionCountries.length - 1; i >= 0; i -= 1) {
    const c = expeditionCountries[i];
    if (c?.fromDossier) {
      expeditionCountriesById.delete(c.id);
      expeditionCountries.splice(i, 1);
    }
  }
});

export async function loadDossierLanguageCourse(countryId, extraMeta = null) {
  const id = String(countryId || '').toUpperCase();
  const locale = getLocale();
  const cacheKey = `${locale}:${id}`;
  const existing = expeditionCountriesById.get(id);
  if (existing && (!existing.fromDossier || existing.locale === locale)) return existing;
  if (courseCache.has(cacheKey)) return courseCache.get(cacheKey);
  const meta = deskLanguageCatalog.find(item => item.id === id) || extraMeta || buildExtraCountryMeta({ id, name: id });
  if (!meta) return null;

  const task = (async () => {
    const base = profileDataBase(locale);
    const [dossierRes, cardRes] = await Promise.all([
      fetch(`${base}/dossier/${encodeURIComponent(id)}.json`),
      fetch(`${base}/data/${encodeURIComponent(id)}.json`).catch(() => null),
    ]);
    if (!dossierRes.ok) throw new Error(`HTTP ${dossierRes.status}`);
    const dossier = await dossierRes.json();
    const cardData = cardRes?.ok ? await cardRes.json().catch(() => null) : null;
    const course = buildLanguageCourseFromDossier(meta, dossier, cardData);
    if (course) course.locale = locale;
    return course ? registerLanguageCourse(course) : null;
  })();

  courseCache.set(cacheKey, task);
  try {
    return await task;
  } catch (err) {
    courseCache.delete(cacheKey);
    throw err;
  }
}
