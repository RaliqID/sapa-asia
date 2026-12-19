// Dedicated SSR HTML renderer for Japan's 3 deep-dive rooms (Opsi B):
//   /profil/jepang/jelajah  (Route, Edo-Tokyo timeline, gallery)
//   /profil/jepang/budaya   (Omikuji ritual, Ojigi lab, Do's & Don'ts, culinary)
//   /profil/jepang/bahasa   (Scenario phrase studio, interactive roleplay, Goshuin)

export const JAPAN_TOPICS = ['jelajah', 'budaya', 'bahasa'];

const TOPIC_META = {
  jelajah: {
    key: 'jelajah',
    num: '01',
    kanji: '旅',
    watermark: '道',
    title: 'Jelajah Asakusa & Sejarah',
    pageTitle: 'Jelajah & Sejarah Jepang · Sapa Asia',
    description: 'Menyusuri rute jalan kaki Kaminarimon menuju Sungai Sumida dan lini masa sejarah Edo hingga Tokyo modern.',
    heroPhoto: '/landing/profile/asakusa.jpg',
    heroAlt: 'Gerbang Kaminarimon dengan lentera merah besar di Asakusa, Tokyo',
    heroCaption: 'Kaminarimon, titik mula perjalanan menuju Senso-ji',
    prev: { href: '/profil/jepang', label: 'Profil Jepang' },
    next: { href: '/profil/jepang/budaya', label: 'Budaya & Etika Lokal' },
  },
  budaya: {
    key: 'budaya',
    num: '02',
    kanji: '礼',
    watermark: '祈',
    title: 'Budaya, Ritual & Etika Lokal',
    pageTitle: 'Budaya & Etika Jepang · Sapa Asia',
    description: 'Ritual Omikuji Senso-ji, panduan sudut membungkuk Ojigi, etika harian di kuil dan kereta, serta kuliner Asakusa.',
    heroPhoto: '/landing/profile/photos/JPN/senso-ji.webp',
    heroAlt: 'Gerbang kayu merah menuju halaman utama kuil Senso-ji di Asakusa',
    heroCaption: 'Gerbang barat menuju pelataran suci Senso-ji',
    prev: { href: '/profil/jepang/jelajah', label: 'Jelajah & Sejarah' },
    next: { href: '/profil/jepang/bahasa', label: 'Studio Bahasa & Dialog' },
  },
  bahasa: {
    key: 'bahasa',
    num: '03',
    kanji: '言',
    watermark: '言',
    title: 'Studio Bahasa & Dialog Situasi',
    pageTitle: 'Studio Bahasa Jepang · Sapa Asia',
    description: 'Latihan pengucapan bahasa Jepang per skenario nyata dengan audio normal dan pelan, simulasi dialog singkat, dan segel Goshuin.',
    heroPhoto: '/landing/profile/photos/JPN/sumida.webp',
    heroAlt: 'Panorama Sungai Sumida dengan jembatan merah dan Tokyo Skytree di latar belakang',
    heroCaption: 'Sungai Sumida dilihat dari kawasan Asakusa',
    prev: { href: '/profil/jepang/budaya', label: 'Budaya & Etika Lokal' },
    next: { href: '/dashboard?negara=JPN', label: 'Uji di Meja Misi 3D' },
  },
};

function renderJelajahBody() {
  return `
    <section class="jpt-section" id="rute" data-jpt-node="一" data-jpt-label="Rute Asakusa">
      <div class="jpt-section-head">
        <span class="jpt-kicker">01 · Rute Jalan Kaki Interaktif</span>
        <h2>Empat Pos dari Gerbang Petir ke Tepi Sumida</h2>
        <p class="jpt-lead-copy">Klik setiap pos untuk melihat foto lokasi, estimasi waktu berjalan, dan catatan penting sebelum melangkah.</p>
      </div>
      <div class="jpt-walk-grid" id="jpt-walk-app"></div>
    </section>

    <section class="jpt-section" id="linimasa" data-jpt-node="二" data-jpt-label="Lini Masa Edo">
      <div class="jpt-section-head">
        <span class="jpt-kicker">02 · Lini Masa Sejarah</span>
        <h2>Dari Desa Nelayan ke Megapolitan Tokyo</h2>
      </div>
      <ol class="jpt-timeline">
        <li class="jpt-tl-item">
          <div class="jpt-tl-photo">
            <img src="/landing/profile/photos/JPN/senso-ji.webp" alt="Gerbang menuju kuil Senso-ji di Asakusa" loading="lazy">
            <span class="jpt-tl-year-badge">645 M</span>
          </div>
          <div class="jpt-tl-body">
            <h3>Berdirinya Kuil Senso-ji</h3>
            <p>Dua nelayan menemukan patung Kannon di Sungai Sumida, jauh sebelum Tokyo berdiri.</p>
          </div>
        </li>
        <li class="jpt-tl-item">
          <div class="jpt-tl-photo">
            <img src="/landing/profile/photos/JPN/nakamise.webp" alt="Lorong kios tradisional Nakamise-dori" loading="lazy">
            <span class="jpt-tl-year-badge">1603</span>
          </div>
          <div class="jpt-tl-body">
            <h3>Era Edo &amp; Lahirnya Nakamise</h3>
            <p>Warga sekitar kuil diberi hak membuka kios tradisional yang masih hidup sampai sekarang.</p>
          </div>
        </li>
        <li class="jpt-tl-item">
          <div class="jpt-tl-photo">
            <img src="/landing/profile/asakusa.jpg" alt="Gerbang Kaminarimon Asakusa di Tokyo" loading="lazy">
            <span class="jpt-tl-year-badge">1868</span>
          </div>
          <div class="jpt-tl-body">
            <h3>Edo Resmi Jadi Tokyo</h3>
            <p>Ibu kota kekaisaran pindah ke Edo, dan Asakusa tumbuh sebagai pusat seni rakyat.</p>
          </div>
        </li>
        <li class="jpt-tl-item">
          <div class="jpt-tl-photo">
            <img src="/landing/profile/photos/JPN/sumida.webp" alt="Sungai Sumida dan menara Tokyo Skytree" loading="lazy">
            <span class="jpt-tl-year-badge">2012</span>
          </div>
          <div class="jpt-tl-body">
            <h3>Tokyo Skytree (634 m)</h3>
            <p>Menara tertinggi Jepang berdiri di seberang sungai, memadukan Edo klasik dan masa depan.</p>
          </div>
        </li>
      </ol>
    </section>

    <section class="jpt-section" id="galeri" data-jpt-node="三" data-jpt-label="Arsip Foto">
      <div class="jpt-section-head">
        <span class="jpt-kicker">03 · Arsip Visual Asakusa</span>
        <h2>Empat Sudut Kota dalam Satu Hari</h2>
      </div>
      <div class="jpt-gallery-grid">
        <figure class="jpt-gal-card" data-lightbox-src="/landing/profile/asakusa.jpg" data-lightbox-cap="Kaminarimon, gerbang masuk Senso-ji dengan lentera merah 700 kg">
          <div class="jp-photo-frame"><img src="/landing/profile/asakusa.jpg" alt="Gerbang Kaminarimon di Asakusa" loading="lazy"></div>
          <figcaption><strong>Kaminarimon</strong><span>Pos 01 · Gerbang Masuk</span></figcaption>
        </figure>
        <figure class="jpt-gal-card" data-lightbox-src="/landing/profile/photos/JPN/nakamise.webp" data-lightbox-cap="Nakamise-dori, lorong pertokoan tradisional sepanjang 250 meter">
          <div class="jp-photo-frame"><img src="/landing/profile/photos/JPN/nakamise.webp" alt="Jalan pertokoan Nakamise-dori di Asakusa" loading="lazy"></div>
          <figcaption><strong>Nakamise-dori</strong><span>Pos 02 · Lorong Kios Edo</span></figcaption>
        </figure>
        <figure class="jpt-gal-card" data-lightbox-src="/landing/profile/photos/JPN/senso-ji.webp" data-lightbox-cap="Gerbang barat menuju aula utama Senso-ji">
          <div class="jp-photo-frame"><img src="/landing/profile/photos/JPN/senso-ji.webp" alt="Gerbang barat menuju aula Senso-ji" loading="lazy"></div>
          <figcaption><strong>Pelataran Senso-ji</strong><span>Pos 03 · Kawasan Suci</span></figcaption>
        </figure>
        <figure class="jpt-gal-card" data-lightbox-src="/landing/profile/photos/JPN/sumida.webp" data-lightbox-cap="Sungai Sumida dari Jembatan Komagata dengan Tokyo Skytree di latar">
          <div class="jp-photo-frame"><img src="/landing/profile/photos/JPN/sumida.webp" alt="Sungai Sumida dan Tokyo Skytree" loading="lazy"></div>
          <figcaption><strong>Sungai Sumida</strong><span>Pos 04 · Tepi Timur</span></figcaption>
        </figure>
      </div>
    </section>
  `;
}

function renderBudayaBody() {
  return `
    <section class="jpt-section" id="omikuji" data-jpt-node="一" data-jpt-label="Ritual Omikuji">
      <div class="jpt-section-head">
        <span class="jpt-kicker">01 · Tradisi Kuil Senso-ji</span>
        <h2>Tarik Kertas Ramalan Omikuji</h2>
        <p class="jpt-lead-copy">Di Senso-ji, pengunjung mengocok tabung kayu berisi stik bambu bernomor untuk mengambil selembar kertas ramalan. Jika mendapat hasil kurang baik (Kyo), kertas diikat di rak kuil agar nasib buruk tertinggal di sana.</p>
      </div>
      <div class="jpt-omikuji-stage" id="jpt-omikuji-app"></div>
    </section>

    <section class="jpt-section" id="ojigi" data-jpt-node="二" data-jpt-label="Lab Ojigi">
      <div class="jpt-section-head">
        <span class="jpt-kicker">02 · Bahasa Tubuh & Rasa Hormat</span>
        <h2>Tiga Sudut Membungkuk (Ojigi)</h2>
        <p class="jpt-lead-copy">Pilih derajat kemiringan untuk memahami kapan setiap bungkukan dipakai, arah pandangan mata, dan posisi tangan yang tepat.</p>
      </div>
      <div class="jpt-ojigi-lab" id="jpt-ojigi-app"></div>
    </section>

    <section class="jpt-section" id="etika" data-jpt-node="三" data-jpt-label="Etika Harian">
      <div class="jpt-section-head">
        <span class="jpt-kicker">03 · Panduan Lapangan Nyata</span>
        <h2>Lakukan & Hindari di Empat Situasi</h2>
      </div>
      <div class="jpt-etiquette-app" id="jpt-etiquette-app"></div>
    </section>

    <section class="jpt-section" id="kuliner" data-jpt-node="四" data-jpt-label="Kuliner Lokal">
      <div class="jpt-section-head">
        <span class="jpt-kicker">04 · Cita Rasa Asakusa</span>
        <h2>Empat Kudapan Tradisional di Sekitar Nakamise</h2>
      </div>
      <div class="jpt-food-grid">
        <article class="jpt-food-item">
          <div class="jpt-food-photo"><img src="/landing/profile/photos/JPN/ningyo-yaki.webp" alt="Kue Ningyo-yaki hangat isi kacang merah khas Asakusa" loading="lazy"></div>
          <div class="jpt-food-body">
            <span class="jpt-food-jp">人形焼</span>
            <h3>Ningyo-yaki</h3>
            <p>Kue panggang lembut berbentuk lentera berisi pasta kacang merah hangat dari cetakan besi.</p>
          </div>
        </article>
        <article class="jpt-food-item">
          <div class="jpt-food-photo"><img src="/landing/profile/photos/JPN/kibi-dango.webp" alt="Tusukan mochi Kibi-dango dengan taburan kinako" loading="lazy"></div>
          <div class="jpt-food-body">
            <span class="jpt-food-jp">きびだんご</span>
            <h3>Kibi-dango</h3>
            <p>Tusukan bola mochi kenyal berlapis bubuk kedelai panggang (kinako), cocok dengan teh hijau.</p>
          </div>
        </article>
        <article class="jpt-food-item">
          <div class="jpt-food-photo"><img src="/landing/profile/photos/JPN/agemanju.webp" alt="Agemanju goreng renyah isi matcha dan ubi ungu" loading="lazy"></div>
          <div class="jpt-food-body">
            <span class="jpt-food-jp">揚げまんじゅう</span>
            <h3>Agemanju</h3>
            <p>Manju goreng renyah di luar dengan isian lembut matcha, wijen hitam, atau ubi manis.</p>
          </div>
        </article>
        <article class="jpt-food-item">
          <div class="jpt-food-photo"><img src="/landing/profile/photos/JPN/matcha-asakusa.webp" alt="Semangkuk Matcha Uji asli dengan pengocok bambu chasen" loading="lazy"></div>
          <div class="jpt-food-body">
            <span class="jpt-food-jp">抹茶</span>
            <h3>Matcha Asakusa</h3>
            <p>Matcha Uji asli yang dikocok dengan chasen bambu untuk menyeimbangkan kudapan manis.</p>
          </div>
        </article>
      </div>
    </section>
  `;
}

function renderBahasaBody() {
  return `
    <section class="jpt-section" id="studio-frasa" data-jpt-node="一" data-jpt-label="Studio Frasa">
      <div class="jpt-section-head">
        <span class="jpt-kicker">01 · Pengucapan Per Situasi</span>
        <h2>Dengar & Latih Frasa Nyata di Tokyo</h2>
        <p class="jpt-lead-copy">Pilih lokasi perjalanan, lalu putar pengucapan kecepatan normal (1.0x) atau pelan (0.7x) untuk menangkap intonasi asli Jepang.</p>
      </div>
      <div class="jpt-phrase-studio" id="jpt-phrase-app"></div>
    </section>

    <section class="jpt-section" id="simulasi" data-jpt-node="二" data-jpt-label="Simulasi Dialog">
      <div class="jpt-section-head">
        <span class="jpt-kicker">02 · Latihan Respons Cepat</span>
        <h2>Simulasi Situasi di Asakusa</h2>
        <p class="jpt-lead-copy">Pilih respons yang paling sopan dan alami untuk tiga situasi yang sering ditemui pelancong di Tokyo.</p>
      </div>
      <div class="jpt-roleplay-app" id="jpt-roleplay-app"></div>
    </section>

    <section class="jpt-section" id="goshuin" data-jpt-node="三" data-jpt-label="Segel Goshuin">
      <div class="jpt-section-head">
        <span class="jpt-kicker">03 · Penutup Studi Jepang</span>
        <h2>Cetak Segel Kenangan Goshuin</h2>
      </div>
      <div class="jpt-goshuin-app" id="jpt-goshuin-app"></div>
    </section>
  `;
}

export function renderJapanTopicPage(rawTopic) {
  const topic = String(rawTopic ?? '').trim().toLowerCase();
  const meta = TOPIC_META[topic];
  if (!meta) return null;

  const bodyContent = topic === 'jelajah'
    ? renderJelajahBody()
    : (topic === 'budaya' ? renderBudayaBody() : renderBahasaBody());

  const navItems = JAPAN_TOPICS.map(key => {
    const t = TOPIC_META[key];
    const active = key === topic;
    return `<a href="/profil/jepang/${key}" class="jpt-room-link${active ? ' is-active' : ''}"${active ? ' aria-current="page"' : ''}><span>${t.kanji}</span> ${key === 'jelajah' ? 'Jelajah' : (key === 'budaya' ? 'Budaya' : 'Bahasa')}</a>`;
  }).join('');

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${meta.pageTitle}</title>
  <meta name="description" content="${meta.description}">
  <link rel="stylesheet" href="/landing/profile/profile.css">
  <link rel="stylesheet" href="/landing/profile/japan-world.css">
  <link rel="stylesheet" href="/landing/profile/japan-topic.css">
  <script type="module" src="/landing/profile/japan-topic-app.mjs"></script>
</head>
<body class="world-jpn world-jpn-topic" data-jp-mood="dusk" data-jp-topic="${meta.key}">
  <div class="jp-progress-line" aria-hidden="true"><div class="jp-progress-fill"></div></div>

  <nav class="jp-corner-nav jpt-corner-nav" aria-label="Navigasi ruang studi Jepang">
    <div class="jpt-left-cluster">
      <a class="jp-back-minimal" href="/profil/jepang">&#8592; Profil Jepang</a>
      <div class="jpt-room-switcher" role="navigation" aria-label="Pindah ruang studi Jepang">
        ${navItems}
      </div>
    </div>
    <div class="jp-atmo-bar" role="group" aria-label="Suasana waktu Tokyo">
      <button type="button" class="jp-atmo-btn" data-set-mood="morning">朝 <span>Pagi</span></button>
      <button type="button" class="jp-atmo-btn is-active" data-set-mood="dusk">夕 <span>Senja</span></button>
      <button type="button" class="jp-atmo-btn" data-set-mood="night">夜 <span>Malam</span></button>
      <span class="jp-atmo-sep" aria-hidden="true"></span>
      <button type="button" class="jp-atmo-btn" id="jp-sound-toggle" aria-pressed="false" title="Suara lonceng angin Furin dan hujan Tokyo">音 <span>Suara</span></button>
    </div>
  </nav>

  <main id="isi" class="jpt-main">
    <header class="jpt-hero">
      <div class="jpt-hero-media">
        <img src="${meta.heroPhoto}" alt="${meta.heroAlt}" fetchpriority="high">
        <div class="jp-hero-vignette" aria-hidden="true"></div>
      </div>
      <div class="jp-tategaki" aria-hidden="true">${meta.kanji}・日本</div>
      <div class="jpt-hero-copy">
        <div class="jp-meta-line">
          <span>JEPANG · RUANG STUDI ${meta.num}/03</span>
          <span aria-hidden="true">·</span>
          <span id="jp-tokyo-clock">Tokyo · JST</span>
        </div>
        <div class="jp-hero-heading-row">
          <h1 class="jpt-title">${meta.title}</h1>
          <span class="jp-hanko-seal" aria-hidden="true">${meta.kanji}</span>
        </div>
        <p class="jpt-hero-lead">${meta.description}</p>
      </div>
      <a class="jp-hero-scroll-cue" href="#jpt-content">
        <span>下へ · Mulai Dalami</span>
        <span class="jp-hero-scroll-stem" aria-hidden="true"></span>
      </a>
    </header>

    <div id="jpt-content" class="jpt-container">
      ${bodyContent}

      <nav class="jpt-pager" aria-label="Navigasi antar ruang Jepang">
        <a class="jpt-pager-link" href="${meta.prev.href}">
          <small>Sebelumnya</small>
          <strong>&#8592; ${meta.prev.label}</strong>
        </a>
        <a class="jpt-pager-link jpt-pager-link--next" href="${meta.next.href}">
          <small>Lanjutkan</small>
          <strong>${meta.next.label} &#8594;</strong>
        </a>
      </nav>
    </div>
  </main>

  <footer class="footer">
    <div class="page">
      <a href="/profil/jepang">Sapa Asia · Jepang</a>
      <span>Ruang Studi ${meta.num}/03 · ${meta.title}</span>
    </div>
  </footer>
</body>
</html>
`;

  return { status: 200, html };
}
