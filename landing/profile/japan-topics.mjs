// Dedicated SSR HTML renderer for Japan's 3 Full-Viewport (100svh) Interactive Stages:
//   1. /profil/jepang/jelajah -> Full-Screen Asakusa Camera Walk-Through + Hotspot Zoom + Era Drawer
//   2. /profil/jepang/budaya  -> Full-Screen Senso-ji Tactile Temple Stage (Omikuji Shaker, Ojigi Drag, Etiquette Choices, Omakase Food)
//   3. /profil/jepang/bahasa  -> Full-Screen First-Person Tokyo Conversation Stage + Live Voice + Goshuin Ceremony

export const JAPAN_TOPICS = ['jelajah', 'budaya', 'bahasa'];

const TOPIC_META = {
  jelajah: {
    key: 'jelajah',
    kanji: '旅',
    short: 'Susuri Asakusa',
    pageTitle: 'Susuri Asakusa · Tur Kamera Interaktif · Sapa Asia',
    description: 'Tur kamera layar penuh menyusuri Kaminarimon, Nakamise-dori, Senso-ji, hingga Sungai Sumida.',
  },
  budaya: {
    key: 'budaya',
    kanji: '礼',
    short: 'Kuil Senso-ji',
    pageTitle: 'Kuil Senso-ji · Ritual & Etika Interaktif · Sapa Asia',
    description: 'Panggung interaktif layar penuh: kocok tabung Omikuji, geser sudut Ojigi 0-45 derajat, uji etika nyata, dan cicip kuliner Asakusa.',
  },
  bahasa: {
    key: 'bahasa',
    kanji: '言',
    short: 'Dialog Tokyo',
    pageTitle: 'Dialog Tokyo · Simulasi Bahasa Orang Pertama · Sapa Asia',
    description: 'Berdiri langsung di kedai ramen, lorong Nakamise, stasiun Tokyo, dan kuil Senso-ji untuk membalas percakapan warga lokal.',
  },
};

export function renderJapanTopicPage(rawTopic) {
  const topic = String(rawTopic ?? '').trim().toLowerCase();
  const meta = TOPIC_META[topic];
  if (!meta) return null;

  const navItems = JAPAN_TOPICS.map((key, idx) => {
    const t = TOPIC_META[key];
    const active = key === topic;
    return `<a href="/profil/jepang/${key}" class="jps-nav-link${active ? ' is-active' : ''}"${active ? ' aria-current="page"' : ''}><span>0${idx + 1}</span> ${t.short}</a>`;
  }).join('');

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#17342b">
  <title>${meta.pageTitle}</title>
  <meta name="description" content="${meta.description}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Sapa Asia">
  <meta property="og:title" content="${meta.pageTitle}">
  <meta property="og:description" content="${meta.description}">
  <meta property="og:image" content="/landing/profile/asakusa.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${meta.pageTitle}">
  <meta name="twitter:description" content="${meta.description}">
  <meta name="twitter:image" content="/landing/profile/asakusa.jpg">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="icon" type="image/svg+xml" href="/landing/icon.svg">
  <link rel="stylesheet" href="/landing/profile/profile.css">
  <link rel="stylesheet" href="/landing/profile/japan-topic.css">
  <script type="module" src="/landing/profile/japan-topic-app.mjs"></script>
</head>
<body class="jps-body jps-mode-${meta.key}" data-jps-topic="${meta.key}">
  <header class="jps-hud-top">
    <a class="jps-back" href="/profil/jepang">&#8592; Profil Jepang</a>
    <nav class="jps-room-nav" aria-label="Pindah ruang pengalaman Jepang">
      ${navItems}
    </nav>
    <div class="jps-hud-right">
      <span class="jps-clock" id="jps-clock">Tokyo JST</span>
      <button type="button" class="jps-sound-btn" id="jps-sound" aria-pressed="false" title="Suara lonceng angin Furin Tokyo"><span aria-hidden="true">音</span> <span>Suara</span></button>
    </div>
  </header>

  <main id="jps-stage" class="jps-stage" aria-live="polite"></main>
</body>
</html>
`;

  return { status: 200, html };
}
