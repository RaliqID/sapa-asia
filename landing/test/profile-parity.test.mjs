import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { BLOCKS, RULES, evaluateCountry, summarize, summaryEntities } from '../profile/parity.mjs';

const CHAPTERS = ['tempat', 'budaya', 'frasa'];

function longBody(topic) {
  return [1, 2, 3]
    .map(part => Array.from({ length: 45 }, (_, index) => `${topic}${part}${index}`).join(' ') + '.')
    .join('\n\n');
}

function makePhoto(role, chapter) {
  const slug = chapter ?? 'lead';
  return {
    src: `/landing/profile/photos/JPN/${slug}.webp`,
    width: 960,
    height: 720,
    alt: `Gerbang dan jalan di kawasan ${slug} Tokyo`,
    caption: `Kawasan ${slug} di Tokyo`,
    author: 'Aranril',
    sourceUrl: `https://commons.wikimedia.org/wiki/File:${slug}.jpg`,
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    modification: 'Ukuran disesuaikan dan dikonversi ke WebP',
    role,
    ...(chapter ? { chapter } : {}),
  };
}

function makeProfile() {
  return {
    schemaVersion: 2,
    id: 'JPN',
    summary: 'Masuki Asakusa lewat Kaminarimon, ikuti jalan pertokoan Nakamise menuju aula Senso-ji. Dari tepi Sungai Sumida, Tokyo Skytree terlihat jelas saat cuaca cerah.',
    identity: {
      capital: { value: 'Tokyo', sourceId: 's1' },
      currency: { name: 'Yen', code: 'JPY', sourceId: 's1' },
      languages: [{ name: 'Jepang', code: 'ja', sourceId: 's1' }],
      coordinates: { lon: 138.4, lat: 36.2, sourceId: 's2' },
    },
    location: {
      name: 'Kaminarimon, Asakusa',
      coordinates: [139.79637, 35.71113],
      sourceUrl: 'https://mapcarta.com/W173154849',
      sourceName: 'Mapcarta / OpenStreetMap',
    },
    facts: [
      { key: 'ibu-kota', label: 'Ibu kota', value: 'Tokyo', sourceId: 's1', sourceName: 'Japan Government', sourceQuote: 'The capital of Japan is Tokyo.' },
      { key: 'mata-uang', label: 'Mata uang', value: 'Yen (JPY)', sourceId: 's1', sourceName: 'Japan Government', sourceQuote: 'The Japanese yen is the official currency.' },
      { key: 'bahasa', label: 'Bahasa resmi', value: 'Jepang', sourceId: 's1', sourceName: 'Japan Government', sourceQuote: 'Japanese is the national language.' },
      { key: 'warisan-dunia', label: 'Warisan dunia', value: '22 situs', sourceId: 's3', sourceName: 'UNESCO World Heritage Centre', sourceQuote: 'Japan has 22 World Heritage sites.' },
      { key: 'populasi', label: 'Populasi', value: '123,8 juta (2024)', sourceId: 's4', sourceName: 'Statistics Bureau of Japan', sourceQuote: 'Population of Japan in 2024.' },
    ],
    sections: [
      {
        id: 'tempat',
        title: 'Dari Kaminarimon ke Sungai Sumida',
        body: longBody('tempat'),
        sourceId: 's2',
        sourceName: 'Japan National Tourism Organization',
        sourceUrl: 'https://www.japan.travel/en/destinations/kanto/tokyo/asakusa-and-around/',
        sourceQuote: 'Asakusa is home to Senso-ji, Tokyo oldest temple.',
      },
      {
        id: 'budaya',
        title: 'Di aula utama Senso-ji',
        body: longBody('budaya'),
        sourceId: 's5',
        sourceName: 'Panduan resmi Senso-ji',
        sourceUrl: 'https://www.senso-ji.jp/english/',
        sourceQuote: 'Visitors may join their palms in prayer at the main hall.',
      },
      {
        id: 'frasa',
        title: 'Memulai percakapan dengan sopan',
        body: longBody('frasa'),
        sourceId: 's6',
        sourceName: 'Marugoto, The Japan Foundation',
        sourceUrl: 'https://marugoto.jpf.go.jp/',
        sourceQuote: 'Sumimasen is used to get attention politely.',
        phrase: {
          script: 'すみません',
          reading: 'Sumimasen',
          meaning: 'Permisi',
          useWhen: 'Menarik perhatian sebelum bertanya',
          lang: 'ja',
          readingLang: 'ja-Latn',
          register: 'sopan',
          category: 'sapaan',
          sourceId: 's6',
        },
      },
    ],
    photos: [
      makePhoto('lead', null),
      makePhoto('chapter', 'tempat'),
      makePhoto('chapter', 'budaya'),
      makePhoto('chapter', 'frasa'),
    ],
    neighbors: [
      { id: 'KOR', sourceId: 's7' },
      { id: 'CHN', sourceId: 's7' },
      { id: 'PHL', sourceId: 's7' },
    ],
    sources: [
      { id: 's1', name: 'Japan Government', url: 'https://www.japan.go.jp/japan/index.html', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 's2', name: 'Japan National Tourism Organization', url: 'https://www.japan.travel/en/', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 's3', name: 'UNESCO World Heritage Centre', url: 'https://whc.unesco.org/en/list/', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 's4', name: 'Statistics Bureau of Japan', url: 'https://www.stat.go.jp/english/', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 's5', name: 'Panduan resmi Senso-ji', url: 'https://www.senso-ji.jp/english/', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 's6', name: 'Marugoto, The Japan Foundation', url: 'https://marugoto.jpf.go.jp/', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 's7', name: 'Mapcarta', url: 'https://mapcarta.com/W173154849', kind: 'reference', accessedAt: '2026-12-20' },
    ],
  };
}

function makePhrase(index, overrides) {
  const fixtures = [
    { script: 'すみません', reading: 'Sumimasen', meaning: 'Permisi', category: 'sapaan', register: 'sopan' },
    { script: 'こんにちは', reading: 'Konnichiwa', meaning: 'Halo', category: 'sapaan', register: 'netral' },
    { script: 'ありがとうございます', reading: 'Arigatou gozaimasu', meaning: 'Terima kasih', category: 'terima-kasih', register: 'sopan' },
    { script: '助けてください', reading: 'Tasukete kudasai', meaning: 'Tolong bantu', category: 'bantuan', register: 'netral' },
    { script: 'いくらですか', reading: 'Ikura desu ka', meaning: 'Berapa harga', category: 'harga', register: 'netral' },
    { script: '病院はどこですか', reading: 'Byouin wa doko desu ka', meaning: 'Di mana rumah sakit', category: 'darurat', register: 'sopan' },
  ];
  return {
    id: `JPN-ja-0${index + 1}`,
    ...fixtures[index],
    useWhen: 'Dipakai saat berbicara dengan orang yang baru dikenal',
    lang: 'ja',
    readingLang: 'ja-Latn',
    sourceId: 'd1',
    sourceQuote: `Contoh pemakaian frasa ${fixtures[index].reading} di sumber.`,
    ...overrides,
  };
}

function makeTurn() {
  return {
    npcLine: 'Irasshaimase! Ada yang bisa saya bantu?',
    hint: 'Buka dengan sapaan sopan.',
    choices: [
      { label: 'Sumimasen, boleh saya lihat kipas lipat?', correct: true, npcReply: 'Tentu, silakan lihat.' },
      { label: 'Berapa harganya?', correct: false, npcReply: 'Maksud Anda barang yang mana?' },
    ],
  };
}

function makeReviewItems() {
  const items = [
    { itemId: 'JPN.rev.01', skill: 'recall', difficulty: 1, chapter: 'tempat', refId: 'tempat' },
    { itemId: 'JPN.rev.02', skill: 'production', difficulty: 2, chapter: 'tempat', refId: 'JPN-ja-01' },
    { itemId: 'JPN.rev.03', skill: 'recall', difficulty: 1, chapter: 'budaya', refId: 'omikuji' },
    { itemId: 'JPN.rev.04', skill: 'production', difficulty: 2, chapter: 'budaya', refId: 'JPN-ja-02' },
    { itemId: 'JPN.rev.05', skill: 'recall', difficulty: 1, chapter: 'frasa', refId: 'JPN-ja-01' },
    { itemId: 'JPN.rev.06', skill: 'production', difficulty: 3, chapter: 'frasa', refId: 'JPN-ja-03' },
  ];
  for (let index = 7; index <= 20; index++) {
    items.push({
      itemId: `JPN.rev.${String(index).padStart(2, '0')}`,
      skill: index % 2 ? 'recognition' : 'recall',
      difficulty: (index % 3) + 1,
      chapter: CHAPTERS[index % 3],
      refId: 'JPN-ja-01',
    });
  }
  return items;
}

function makeDossier() {
  const phrases = Array.from({ length: 6 }, (_, index) => makePhrase(index));
  const terms = ['omikuji', 'torii', 'matsuri', 'sensei', 'bento', 'ryokan', 'onsen', 'shinkansen', 'hanami', 'kimono'];
  return {
    schemaVersion: 1,
    id: 'JPN',
    tier: 'P0',
    sources: [
      { id: 'd1', name: 'Marugoto, The Japan Foundation', url: 'https://marugoto.jpf.go.jp/', kind: 'institutional', accessedAt: '2026-12-20' },
      { id: 'd2', name: 'Panduan resmi Senso-ji', url: 'https://www.senso-ji.jp/english/', kind: 'institutional', accessedAt: '2026-12-20' },
    ],
    phrases,
    etiquette: [
      { id: 'JPN.etq.01', situation: 'Berdoa di aula kuil', do: 'Rapatkan telapak tangan dan beri ruang', dont: 'Memotret jemaah yang sedang beribadah', category: 'ibadah', sourceId: 'd2', sourceQuote: 'Join your palms and respect worshippers.' },
      { id: 'JPN.etq.02', situation: 'Makan mi di warung', do: 'Hisap mi perlahan agar tidak panas', dont: 'Membuang sisa kuah ke lantai', category: 'meja-makan', sourceId: 'd2', sourceQuote: 'Slurping noodles is acceptable in Japan.' },
      { id: 'JPN.etq.03', situation: 'Bertemu tetangga', do: 'Bungkukkan badan sedikit saat menyapa', dont: 'Langsung bertanya hal pribadi', category: 'sapaan', sourceId: 'd2', sourceQuote: 'Bowing is a common greeting.' },
      { id: 'JPN.etq.04', situation: 'Masuk kuil', do: 'Lepas topi sebelum melangkah masuk', dont: 'Memakai alas kaki di ruang dalam', category: 'pakaian', sourceId: 'd2', sourceQuote: 'Remove hats when entering the hall.' },
      { id: 'JPN.etq.05', situation: 'Memotret orang', do: 'Minta izin sebelum memotret wajah', dont: 'Memotret tanpa persetujuan', category: 'foto', sourceId: 'd2', sourceQuote: 'Ask permission before taking portraits.' },
    ],
    glossary: terms.map((term, index) => ({
      term,
      script: term,
      reading: term,
      meaning: `Istilah budaya ${term}`,
      note: 'Muncul di bab terkait.',
      chapter: CHAPTERS[index % 3],
      sourceId: 'd2',
    })),
    exercises: {
      listen: phrases.map((phrase, index) => ({
        id: `JPN.listen.${String(index + 1).padStart(2, '0')}`,
        script: phrase.script,
        reading: phrase.reading,
        meaning: phrase.meaning,
        lang: 'ja-JP',
        prompt: `Ungkapan mana yang berarti ${phrase.meaning}?`,
        options: [
          { id: 'a', text: phrase.script, reading: phrase.reading },
          { id: 'b', text: 'はい', reading: 'Hai' },
        ],
        correctId: 'a',
        feedback: 'Cocok dengan frasa yang diminta.',
        sourceId: 'd1',
      })),
      build: [1, 2, 3].map(index => ({
        id: `JPN.build.0${index}`,
        meaning: 'Permisi, di mana stasiun?',
        speakText: 'すみません、えきはどこですか？',
        speakLang: 'ja-JP',
        answerOrder: ['すみません、', 'えきは', 'どこですか？'],
        tiles: [
          { id: `t${index}-1`, text: 'すみません、', gloss: 'Permisi,' },
          { id: `t${index}-2`, text: 'えきは', gloss: 'stasiun' },
          { id: `t${index}-3`, text: 'どこですか？', gloss: 'di mana?' },
        ],
      })),
      dialogue: [1, 2].map(index => ({
        id: `JPN.dlg.0${index}`,
        setting: 'Toko suvenir Nakamise',
        npcName: 'Penjaga Toko Nakamise',
        lead: 'Sapa penjaga toko dengan sopan.',
        turns: [makeTurn(), makeTurn(), makeTurn()],
      })),
      route: {
        checkpoints: ['Kaminarimon', 'Tanya arah', 'Stasiun Asakusa'],
        steps: [1, 2, 3, 4].map(index => ({
          id: `JPN.route.0${index}`,
          prompt: `Pos ${index}: pilih langkah yang tepat.`,
          choices: [
            { label: 'Amati papan petunjuk', correct: true, reply: 'Papan menunjukkan arah stasiun.' },
            { label: 'Ikuti kerumunan', correct: false, reply: 'Kerumunan tidak selalu menuju stasiun.' },
          ],
        })),
      },
      stamp: { script: '日本', title: 'Jepang', city: 'Asakusa, Tokyo', badge: 'Jepang · Asakusa' },
    },
    review: { items: makeReviewItems() },
  };
}

function failedRuleIds(result) {
  return new Set(result.failed.map(item => item.ruleId));
}

test('fixture lengkap lulus semua aturan P0', () => {
  const result = evaluateCountry('JPN', makeProfile(), makeDossier());
  assert.deepEqual(result.failed, []);
  assert.equal(result.status, 'LENGKAP');
  for (const block of BLOCKS) assert.equal(result.blocks[block.id], true, block.id);
});

test('registry memuat PR-01..PR-20 dan blok P0 hanya memakai aturan yang dievaluasi', () => {
  const ids = RULES.map(rule => rule.id);
  assert.equal(ids.length, 20);
  assert.equal(ids[0], 'PR-01');
  assert.equal(ids[19], 'PR-20');
  assert.equal(RULES.find(rule => rule.id === 'PR-20').evaluated, false);
  const blockRules = BLOCKS.flatMap(block => block.rules);
  assert.ok(blockRules.every(ruleId => ruleId !== 'PR-20'));
  assert.equal(new Set(blockRules).size, 19);
});

test('summarize memakai skor blok terlemah dan melaporkan per negara', () => {
  const pass = evaluateCountry('JPN', makeProfile(), makeDossier());
  const brokenProfile = makeProfile();
  brokenProfile.facts[0].sourceId = 'hilang';
  const fail = evaluateCountry('JPN', brokenProfile, makeDossier());
  const summary = summarize([pass, fail]);
  assert.equal(summary.total, 2);
  assert.equal(summary.perCountry.length, 2);
  assert.equal(Object.keys(summary.perBlock).length, BLOCKS.length);
  assert.equal(summary.perBlock.facts.score, 0.5);
  assert.equal(summary.parityScore, 0.5);
  assert.equal(summary.perBlock.summary.score, 1);
  assert.equal(fail.status, 'PARSIAL');
});

test('profil lama tanpa identity + dossier null menghasilkan PARSIAL, bukan crash', () => {
  const legacy = {
    id: 'JPN',
    summary: 'Ringkasan lama yang tetap ada.',
    facts: [{ label: 'Ibu kota', value: 'Tokyo', sourceUrl: 'https://www.japan.go.jp/japan/index.html' }],
    sections: [
      { id: 'tempat', title: 'Dari Kaminarimon', body: 'Pendek.', sourceName: 'JNTO', sourceUrl: 'https://www.japan.travel/' },
      { id: 'budaya', title: 'Senso-ji', body: 'Pendek.', sourceName: 'Senso-ji', sourceUrl: 'https://www.senso-ji.jp/english/' },
      { id: 'frasa', title: 'Sopan', body: 'Pendek.', sourceName: 'Marugoto', sourceUrl: 'https://marugoto.jpf.go.jp/', phrase: { script: 'すみません', meaning: 'Permisi' } },
    ],
    photos: [],
    location: null,
  };
  const result = evaluateCountry('JPN', legacy, null);
  assert.equal(result.status, 'PARSIAL');
  assert.ok(failedRuleIds(result).has('PR-01'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-01' && /dossier/.test(item.path)));
  assert.ok(failedRuleIds(result).has('PR-02'));
});

test('JSON rusak menghasilkan pelanggaran PR-01 tanpa melempar error', () => {
  const profile = evaluateCountry('JPN', '{tidak valid', makeDossier());
  assert.equal(profile.status, 'KOSONG');
  assert.ok(failedRuleIds(profile).has('PR-01'));
  const dossier = evaluateCountry('JPN', makeProfile(), '{tidak valid');
  assert.equal(dossier.status, 'PARSIAL');
  assert.ok(dossier.failed.some(item => item.ruleId === 'PR-01' && item.path === 'dossier'));
});

test('PR-01 menolak id profil yang tidak cocok dengan katalog', () => {
  const profile = makeProfile();
  profile.id = 'IDN';
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.equal(result.status, 'PARSIAL');
  assert.ok(failedRuleIds(result).has('PR-01'));
});

test('PR-03 menolak summary pendek', () => {
  const profile = makeProfile();
  profile.summary = 'Terlalu pendek.';
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.ok(failedRuleIds(result).has('PR-03'));
  assert.equal(result.status, 'PARSIAL');
});

test('PR-04 menolak fakta tanpa sourceId valid', () => {
  const profile = makeProfile();
  delete profile.facts[0].sourceId;
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.ok(failedRuleIds(result).has('PR-04'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-04' && item.path === 'facts[0].sourceId'));
});

test('PR-04 menolak label non-kanonik dan key duplikat', () => {
  const profile = makeProfile();
  profile.facts[1].label = 'Mata Uang';
  profile.facts[2].key = 'ibu-kota';
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.ok(result.failed.some(item => item.ruleId === 'PR-04' && item.path === 'facts[1].label'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-04' && item.path === 'facts[2].key'));
});

test('PR-05 menolak body bab terlalu pendek', () => {
  const profile = makeProfile();
  profile.sections[0].body = 'Satu paragraf pendek saja.';
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.ok(failedRuleIds(result).has('PR-05'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-05' && item.path === 'sections[0].body'));
});

test('PR-06 menolak frasa tanpa transliterasi (reading null)', () => {
  const dossier = makeDossier();
  dossier.phrases[1].reading = null;
  const result = evaluateCountry('JPN', makeProfile(), dossier);
  assert.ok(failedRuleIds(result).has('PR-06'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-06' && item.path === 'phrases[1].reading'));
});

test('PR-06 menolak kategori wajib yang tidak terpenuhi', () => {
  const dossier = makeDossier();
  dossier.phrases.forEach(phrase => { phrase.category = 'sapaan'; });
  const result = evaluateCountry('JPN', makeProfile(), dossier);
  assert.ok(result.failed.some(item => item.ruleId === 'PR-06' && /terima-kasih/.test(item.message)));
});

test('PR-07 menolak phrases[0] yang berbeda dari frasa bab', () => {
  const dossier = makeDossier();
  dossier.phrases[0].meaning = 'Maaf';
  const result = evaluateCountry('JPN', makeProfile(), dossier);
  assert.ok(failedRuleIds(result).has('PR-07'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-07' && item.path === 'phrases[0].meaning'));
});

test('PR-09 menolak lisensi di luar allowlist dan bab tanpa foto', () => {
  const licensed = makeProfile();
  licensed.photos[1].license = 'CC BY-NC 4.0';
  const licenseResult = evaluateCountry('JPN', licensed, makeDossier());
  assert.ok(licenseResult.failed.some(item => item.ruleId === 'PR-09' && item.path === 'photos[1].license'));

  const uncovered = makeProfile();
  delete uncovered.photos[2].chapter;
  const chapterResult = evaluateCountry('JPN', uncovered, makeDossier());
  assert.ok(chapterResult.failed.some(item => item.ruleId === 'PR-09' && /budaya/.test(item.message)));
});

test('PR-09 menolak foto tanpa role lead atau role chapter kurang', () => {
  const profile = makeProfile();
  profile.photos[0].role = 'gallery';
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.ok(result.failed.some(item => item.ruleId === 'PR-09' && /lead/.test(item.message)));
});

test('PR-12 menolak answerOrder yang bukan permutasi tiles[].text', () => {
  const dossier = makeDossier();
  dossier.exercises.build[0].answerOrder = ['すみません、', 'えきは', 'kata lain'];
  const result = evaluateCountry('JPN', makeProfile(), dossier);
  assert.ok(failedRuleIds(result).has('PR-12'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-12' && item.path === 'exercises.build[0].answerOrder'));
});

test('PR-17 menolak refId yang tidak valid', () => {
  const dossier = makeDossier();
  dossier.review.items[0].refId = 'tidak-ada';
  const result = evaluateCountry('JPN', makeProfile(), dossier);
  assert.ok(failedRuleIds(result).has('PR-17'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-17' && item.path === 'review.items[0].refId'));
});

test('PR-18 menolak tanpa sumber institutional dan sumberQuote kosong', () => {
  const profile = makeProfile();
  profile.sources.forEach(source => { source.kind = 'media'; });
  const dossier = makeDossier();
  dossier.sources.forEach(source => { source.kind = 'media'; });
  dossier.phrases[0].sourceQuote = '';
  const result = evaluateCountry('JPN', profile, dossier);
  assert.ok(result.failed.some(item => item.ruleId === 'PR-18' && /institutional/.test(item.message)));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-18' && item.path === 'phrases[0].sourceQuote'));
});

test('PR-19 menolak URL non-https', () => {
  const profile = makeProfile();
  profile.photos[1].licenseUrl = 'http://creativecommons.org/licenses/by-sa/4.0/';
  const result = evaluateCountry('JPN', profile, makeDossier());
  assert.ok(failedRuleIds(result).has('PR-19'));
  assert.ok(result.failed.some(item => item.ruleId === 'PR-19' && item.path === 'photos[1].licenseUrl'));
});

test('summaryEntities menarik kata bermakna dari judul bab', () => {
  const entities = summaryEntities(makeProfile());
  assert.ok(entities.includes('kaminarimon'));
  assert.ok(entities.includes('sumida'));
});

test('smoke: audit tidak crash pada data repo dan mengeluarkan JSON 48 negara', () => {
  const script = fileURLToPath(new URL('../../scripts/audit-profile-parity.mjs', import.meta.url));
  const run = spawnSync(process.execPath, [script, '--json'], { encoding: 'utf8', timeout: 60000 });
  assert.ok(run.status === 0 || run.status === 1, `exit ${run.status}: ${run.stderr}`);
  const report = JSON.parse(run.stdout);
  assert.equal(report.total, 48);
  assert.equal(report.perCountry.length, 48);
  assert.equal(typeof report.parityScore, 'number');
  assert.equal(Object.keys(report.perBlock).length, BLOCKS.length);
  assert.ok(report.generatedAt);
});
